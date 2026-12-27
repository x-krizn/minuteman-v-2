/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import { advanceVendorRestockEpoch } from '../vendorEconomySystem';
import {
  AETHER_PYRAMID_DEPTHS,
  CHUNK_H_PX,
  CHUNK_W_PX,
  convertBogRoomPosToUnifiedPx,
  deterministicAetherHash,
  getBogStartingClearingSpawnPx,
  getEffectiveRoomCoord,
  getKeyBorderBranchType,
  getRoomDimensions,
  getRoomDoorwayCenterPx,
  getUnifiedBogRoomPlacement,
  hasPoeLanternGuidance,
  isChunkedExpanseRoom,
  SUNKEN_BOG_EXPANSE_ROOM_ID,
  TILE_SIZE,
} from '../../constants';
import {
  countBrokenSovereignSeals,
  hasAllFourSovereignSeals,
  hasAllThreeBogKnightRelics,
} from '../../database/items/quest/belldor';
import {
  AREA_REGISTRY,
  getAreaDefinition,
  getBiomeDefinition,
  getMapDefinition,
  getRegionDefinition,
  GLOBAL_ROOM_REGISTRY,
  WAYGATE_REGISTRY,
  WAYSTATION_REGISTRY,
} from '../../database/world';
import { parseBogDungeonRoomCoord } from '../../database/world/overworld/topology';
import {
  AetherCardinalDir,
  AetherEndFeature,
  AetherFogGraphState,
  AetherGraphNode,
  AetherNodeType,
  OrionCombatContext,
  OrionState,
} from '../../types';
import {
  abortBorderTownRaidOnDefeat,
  spawnEnemyByType,
  spawnRoomEnemies,
} from '../entitySystem';
import { notifyOrionStateChange, syncStateGates } from '../playerSystem';
import {
  fastTravelFromDeepDungeonToSafeSpot,
  hibernateAllActiveExpanseEnemies,
  regenerateWorldEnemiesAndOffPathTiles,
  updateChunkedRoomStreaming,
} from './chunkStreamingSystem';
import {
  ALL_CARDINAL_DIRS,
  buildEndNodeCacheDefinition,
  buildLoopNodeCacheDefinition,
  decorateDynamicRoomGrid,
  getOppositeCardinalDir,
  getUndefinedZoneSealReason,
  KEY_NODE_ROUTES,
  ORION_CACHE_DEFINITIONS,
  ORION_ROOM_METADATA,
  ORION_TUTORIAL_ROOMS,
  ROOM_REGISTRY,
} from './roomLoader';
import { getCanonicalRoomPersistenceKey } from './worldPersistence';
import {
  clearActiveShrineAnchor,
  syncLocalAreaShrineOnMove,
} from './shrineSystem';
import {
  ensureDungeonProgress,
  getDungeonCurrentDepth,
  isValidWayfarerLanternTile,
  recordLitCampfirePin,
  resetAllMultiFloorDungeonsIndividually,
  resolveCanonicalDungeonSurfaceCoord,
} from './dungeonProgressSystem';

export {
  AETHER_PYRAMID_DEPTHS,
  getKeyBorderBranchType,
  getRoomDoorwayCenterPx,
  hasPoeLanternGuidance,
};

// [ORION-ANCHOR: AETHER-FOG-TOPOLOGY]
// ─── AETHER FOG 5-NODE GRAPH ENGINE & WORLD TRANSITIONS ──────────────────────

/**
 * Executes `getMaxAetherFogDepth` (get max aether fog depth) in `worldTransitions.ts`.
 */
export function getMaxAetherFogDepth(state: OrionState): number {
  return Math.max(2, (state.level || 1) + 1);
}

function parseCoordPair(coord: string | undefined): { rx: number; ry: number } {
  if (!coord || typeof coord !== 'string') return { rx: 0, ry: 0 };
  const [rxStr, ryStr] = coord.split(',');
  return {
    rx: Number.isFinite(Number(rxStr)) ? Number(rxStr) : 0,
    ry: Number.isFinite(Number(ryStr)) ? Number(ryStr) : 0,
  };
}

function stepMapCoords(
  rx: number,
  ry: number,
  dir: AetherCardinalDir
): { rx: number; ry: number } {
  switch (dir) {
    case 'E':
      return { rx: rx + 1, ry };
    case 'W':
      return { rx: rx - 1, ry };
    case 'S':
      return { rx, ry: ry + 1 };
    case 'N':
      return { rx, ry: ry - 1 };
  }
}

/**
 * Executes `ensureAetherFogGraph` (ensure aether fog graph) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function ensureAetherFogGraph(state: OrionState): AetherFogGraphState {
  if (!state.fogGraph || !state.fogGraph.nodes) {
    const nodes: Record<string, AetherGraphNode> = {};

    for (const [coord, meta] of Object.entries(ORION_ROOM_METADATA)) {
      if (coord.startsWith('fog:')) continue;
      const isEnd = meta.nodeType === 'end';
      const edges: Partial<Record<AetherCardinalDir, string>> = {};
      const parsed = parseCoordPair(coord);

      nodes[coord] = {
        id: coord,
        nodeType: isEnd ? 'end' : meta.nodeType === 'general' ? 'general' : 'key',
        coord,
        mapRx: parsed.rx,
        mapRy: parsed.ry,
        loopDepth: 0,
        loopStage: 0,
        loopMaxDepth: getMaxAetherFogDepth(state),
        title: meta.title,
        bannerTitle: meta.bannerTitle,
        regionId: meta.regionId,
        areaId: meta.areaId,
        mapId: meta.mapId,
        biomeId: meta.biomeId,
        trueExitDir: meta.trueExitDir,
        returnDir: isEnd ? 'S' : undefined,
        parentNodeId: undefined,
        edges,
        endFeature: meta.endFeature,
      };
    }

    state.fogGraph = {
      seed: 104729,
      nextCounter: 1,
      activeNodeId: state.room || '-3,0',
      loopDepth: 0,
      loopStage: 0,
      loopMaxDepth: getMaxAetherFogDepth(state),
      maxDepthNonBossStreak: 0,
      nodes,
    };
  }

  if (!state.fogGraph.nodes[state.room]) {
    const fallbackMeta = ORION_ROOM_METADATA[state.room] || ORION_ROOM_METADATA['-3,0'];
    const parsed = parseCoordPair(state.room);
    state.fogGraph.nodes[state.room] = {
      id: state.room,
      nodeType: fallbackMeta?.nodeType || 'key',
      coord: state.room,
      mapRx: parsed.rx,
      mapRy: parsed.ry,
      loopDepth: 0,
      loopStage: 0,
      loopMaxDepth: getMaxAetherFogDepth(state),
      title: fallbackMeta?.title || `Sector [${state.room}]`,
      bannerTitle: fallbackMeta?.bannerTitle || `SECTOR [${state.room}]`,
      regionId: fallbackMeta?.regionId || state.regionId || 'region_belldor_outskirts',
      areaId: fallbackMeta?.areaId || state.areaId || 'm00_the_bog',
      mapId: fallbackMeta?.mapId || state.mapId || 'map_bog_drop_zone',
      biomeId: fallbackMeta?.biomeId || state.biomeId || 'belldor_bog',
      trueExitDir: fallbackMeta?.trueExitDir || 'E',
      edges: {},
    };
  }

  state.fogGraph.activeNodeId = state.room;
  return state.fogGraph;
}

/**
 * Executes `getActiveAetherNode` (get active aether node) in `worldTransitions.ts`.
 */
export function getActiveAetherNode(state: OrionState): AetherGraphNode {
  const graph = ensureAetherFogGraph(state);
  return graph.nodes[state.room] || graph.nodes['-3,0'] || graph.nodes['0,0'];
}

/**
 * Executes `rehydrateAetherFogRooms` (rehydrate aether fog rooms) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function rehydrateAetherFogRooms(
  rooms: Record<string, string[]>,
  state: OrionState
): void {
  const graph = ensureAetherFogGraph(state);
  for (const [id, grid] of Object.entries(ORION_TUTORIAL_ROOMS)) {
    rooms[id] = grid;
  }
  for (const [id, node] of Object.entries(graph.nodes)) {
    if (id.startsWith('fog:') && node.grid && node.grid.length > 0) {
      rooms[id] = node.grid;
      ORION_ROOM_METADATA[id] = {
        title: node.title,
        bannerTitle: node.bannerTitle,
        regionId: node.regionId,
        areaId: node.areaId,
        mapId: node.mapId,
        biomeId: node.biomeId,
        scope: node.nodeType === 'key' ? 'local' : 'global',
        nodeType: node.nodeType,
        trueExitDir: node.trueExitDir,
        routeStep: node.routeStep,
        routeTotal: node.routeTotal,
        endFeature: node.endFeature,
      };
      if (node.nodeType === 'end' && node.endFeature && !ORION_CACHE_DEFINITIONS[id]) {
        ORION_CACHE_DEFINITIONS[id] = buildEndNodeCacheDefinition(node.endFeature);
      }
    }
  }
}

/**
 * Executes `resetAetherFogGraph` (reset aether fog graph) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function resetAetherFogGraph(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx?: OrionCombatContext
): void {
  const prevSeed = state.fogGraph?.seed || 104729;
  const prevCounter = state.fogGraph?.nextCounter || 1;

  for (const roomKey of Object.keys(rooms)) {
    if (roomKey.startsWith('fog:')) {
      delete rooms[roomKey];
      delete ORION_ROOM_METADATA[roomKey];
      delete ORION_CACHE_DEFINITIONS[roomKey];
    }
  }

  regenerateWorldEnemiesAndOffPathTiles(rooms, state, false);

  state.fogGraph = undefined;
  const freshGraph = ensureAetherFogGraph(state);
  freshGraph.seed = (prevSeed + 7919) % 9999991;
  freshGraph.nextCounter = prevCounter;
  freshGraph.loopDepth = 0;
  freshGraph.loopStage = 0;
  freshGraph.loopMaxDepth = getMaxAetherFogDepth(state);
  freshGraph.maxDepthNonBossStreak = 0;

  if (ctx) {
    ctx.say('ÆTHER FOG GRAPH RE-SYNCHRONIZED · DYNAMIC PATHS SHIFTED');
  }
  notifyOrionStateChange();
}

function pickTrueExitDir(
  entryFromParentDir: AetherCardinalDir,
  preferredDir: AetherCardinalDir | undefined,
  hashVal: number
): AetherCardinalDir {
  const returnDir = getOppositeCardinalDir(entryFromParentDir);
  const candidates = ALL_CARDINAL_DIRS.filter((d) => d !== returnDir);
  if (preferredDir && preferredDir !== returnDir && hashVal % 3 !== 0) {
    return preferredDir;
  }
  return candidates[hashVal % candidates.length] || entryFromParentDir;
}

function createDynamicAetherNode(
  rooms: Record<string, string[]>,
  state: OrionState,
  parentNode: AetherGraphNode,
  moveDir: AetherCardinalDir,
  nodeType: AetherNodeType,
  options?: {
    sourceKeyCoord?: string;
    targetKeyCoord?: string;
    routeStep?: number;
    routeTotal?: number;
    loopStage?: number;
    loopDepth?: number;
    loopMaxDepth?: number;
    mapRx?: number;
    mapRy?: number;
    anchorSafeNodeId?: string;
  }
): AetherGraphNode {
  const graph = ensureAetherFogGraph(state);
  const counter = graph.nextCounter++;
  const hashVal = deterministicAetherHash(graph.seed, counter, moveDir.charCodeAt(0));

  const id = `fog:${nodeType}:${counter}`;
  const returnDir = getOppositeCardinalDir(moveDir);

  const parentParsed = parseCoordPair(parentNode.coord);
  const baseRx = parentNode.mapRx ?? parentParsed.rx;
  const baseRy = parentNode.mapRy ?? parentParsed.ry;
  const steppedCoords = stepMapCoords(baseRx, baseRy, moveDir);
  const mapRx = options?.mapRx ?? steppedCoords.rx;
  const mapRy = options?.mapRy ?? steppedCoords.ry;

  const loopMaxDepth =
    nodeType === 'loop'
      ? Math.max(
          2,
          options?.loopMaxDepth ??
            parentNode.loopMaxDepth ??
            graph.loopMaxDepth ??
            getMaxAetherFogDepth(state)
        )
      : getMaxAetherFogDepth(state);

  const loopDepth =
    nodeType === 'loop'
      ? Math.max(1, Math.min(loopMaxDepth, options?.loopDepth ?? 1))
      : 0;
  const loopStage =
    nodeType === 'loop' ? Math.max(1, options?.loopStage ?? 1) : 0;

  const templates = Object.values(GLOBAL_ROOM_REGISTRY);
  const chosenTemplate =
    templates[hashVal % Math.max(1, templates.length)] || ROOM_REGISTRY['0,1'] || ROOM_REGISTRY['0,0'];

  const inheritedBiomeId =
    parentNode.biomeId || state.biomeId || chosenTemplate?.biomeId || 'belldor_bog';
  const resolvedBiome = getBiomeDefinition(inheritedBiomeId);
  const biomeHasCorrosiveWater = Boolean(resolvedBiome.tileRules?.corrosiveWater);

  let trueExitDir: AetherCardinalDir | undefined;
  let endFeature: AetherEndFeature | undefined;
  let openDirs: AetherCardinalDir[] = ALL_CARDINAL_DIRS;
  let title = chosenTemplate?.title || 'Drifting Sector';
  let bannerTitle = '';
  let hasFogBoss = false;

  if (nodeType === 'general') {
    trueExitDir = pickTrueExitDir(moveDir, moveDir, hashVal);
    title = chosenTemplate?.title || 'Æther Corridor';
    bannerTitle = title.toUpperCase();
  } else if (nodeType === 'side') {
    trueExitDir = pickTrueExitDir(moveDir, moveDir, hashVal + 1);
    title = chosenTemplate?.title || 'Drifting Wilds';
    bannerTitle = title.toUpperCase();
  } else if (nodeType === 'end') {
    openDirs = [returnDir];
    trueExitDir = returnDir;
    const features: AetherEndFeature[] = ['loot_cache', 'mini_boss', 'secret_switch', 'dead_end'];
    endFeature = features[hashVal % features.length];
    const featureLabels: Record<AetherEndFeature, string> = {
      loot_cache: 'Scavenger Supply Vault',
      mini_boss: 'Fog Mini-Boss Lair',
      secret_switch: 'Ancient Grail Shrine',
      dead_end: 'Calcified Mist Cul-de-Sac',
    };
    title = featureLabels[endFeature];
    bannerTitle = title.toUpperCase();
  } else if (nodeType === 'loop') {
    if (loopDepth >= loopMaxDepth) {
      const nonBossStreak = graph.maxDepthNonBossStreak || 0;
      const rolledBoss =
        hashVal % loopMaxDepth === 0 || nonBossStreak + 1 >= loopMaxDepth;
      if (rolledBoss) {
        hasFogBoss = true;
        graph.maxDepthNonBossStreak = 0;
      } else {
        hasFogBoss = false;
        graph.maxDepthNonBossStreak = nonBossStreak + 1;
      }
      title = hasFogBoss
        ? `Æther Fog [Max Depth ${loopDepth} · Boss]`
        : `Æther Fog [Max Depth ${loopDepth}]`;
      bannerTitle = hasFogBoss
        ? `MAX DEPTH ${loopDepth} · FOG BOSS LAIR`
        : `ÆTHER FOG · MAX DEPTH ${loopDepth}`;
    } else {
      trueExitDir = returnDir;
      title = `Æther Fog [Depth ${loopDepth} · ${loopStage}/${loopDepth}]`;
      bannerTitle = `ÆTHER FOG · DEPTH ${loopDepth} (${loopStage}/${loopDepth})`;
    }
  }

  const grid = decorateDynamicRoomGrid(
    chosenTemplate?.grid || ROOM_REGISTRY['0,0'].grid,
    nodeType,
    openDirs,
    trueExitDir,
    endFeature,
    hashVal,
    loopDepth,
    biomeHasCorrosiveWater
  );

  const anchorSafeNodeId =
    options?.anchorSafeNodeId ||
    (parentNode.nodeType === 'loop'
      ? parentNode.anchorSafeNodeId || parentNode.parentNodeId
      : parentNode.id);

  const edges: Partial<Record<AetherCardinalDir, string>> =
    nodeType === 'loop' && loopDepth >= loopMaxDepth
      ? {}
      : {
          [returnDir]: parentNode.id,
        };

  const newNode: AetherGraphNode = {
    id,
    nodeType,
    coord: `${mapRx},${mapRy}`,
    mapRx,
    mapRy,
    loopDepth,
    loopStage,
    loopMaxDepth,
    hasFogBoss,
    title,
    bannerTitle,
    regionId: parentNode.regionId || state.regionId || 'region_belldor_outskirts',
    areaId: parentNode.areaId || state.areaId || 'm00_the_bog',
    mapId: parentNode.mapId || state.mapId || 'map_bog_drop_zone',
    biomeId: resolvedBiome.id,
    sourceKeyCoord: options?.sourceKeyCoord ?? parentNode.sourceKeyCoord,
    targetKeyCoord: options?.targetKeyCoord ?? parentNode.targetKeyCoord,
    routeStep: options?.routeStep ?? parentNode.routeStep,
    routeTotal: options?.routeTotal ?? parentNode.routeTotal,
    trueExitDir,
    returnDir,
    parentNodeId: parentNode.id,
    anchorSafeNodeId,
    edges,
    endFeature,
    grid,
  };

  graph.nodes[id] = newNode;
  rooms[id] = grid;
  ORION_ROOM_METADATA[id] = {
    title: newNode.title,
    bannerTitle: newNode.bannerTitle,
    regionId: newNode.regionId,
    areaId: newNode.areaId,
    mapId: newNode.mapId,
    biomeId: newNode.biomeId,
    scope: 'global',
    nodeType: newNode.nodeType,
    trueExitDir: newNode.trueExitDir,
    routeStep: newNode.routeStep,
    routeTotal: newNode.routeTotal,
    endFeature: newNode.endFeature,
  };

  if (nodeType === 'end' && endFeature) {
    ORION_CACHE_DEFINITIONS[id] = buildEndNodeCacheDefinition(endFeature);
  } else if (nodeType === 'loop') {
    ORION_CACHE_DEFINITIONS[id] = buildLoopNodeCacheDefinition(
      loopDepth,
      loopMaxDepth,
      hasFogBoss
    );
  } else if (nodeType === 'general' || nodeType === 'side') {
    ORION_CACHE_DEFINITIONS[id] = {
      scrap: 15 + (options?.routeStep || 1) * 5,
      items: [{ itemId: 'demantoid_flask', count: 1 }],
      toast: `LOOTED SUPPLY CRATE: +${15 + (options?.routeStep || 1) * 5} SCRAP & DEMANTOID FLASK`,
    };
  }

  return newNode;
}

/**
 * Descriptor for a cardinal doorway transition, including target coordinate, safety tier, and whether it enters Æther Fog.
 */
export interface DoorwayAetherTransitionInfo {
  dir: AetherCardinalDir;
  currentDepth: number;
  currentStage: number;
  nextDepth: number;
  nextStage: number;
  maxDepth: number;
  isLoopEntrance: boolean;
  increasesDensity: boolean;
  isRetrace: boolean;
}

/**
 * Executes `getDoorwayAetherTransitionInfo` (get doorway aether transition info) in `worldTransitions.ts`.
 */
export function getDoorwayAetherTransitionInfo(
  state: OrionState,
  dir: AetherCardinalDir
): DoorwayAetherTransitionInfo {
  const graph = ensureAetherFogGraph(state);
  const currentNode = getActiveAetherNode(state);
  const maxDepth =
    currentNode.loopMaxDepth ?? graph.loopMaxDepth ?? getMaxAetherFogDepth(state);

  if (currentNode.nodeType === 'loop') {
    const currentDepth = Math.max(
      1,
      Math.min(maxDepth, currentNode.loopDepth ?? graph.loopDepth ?? 1)
    );
    const currentStage = Math.max(1, currentNode.loopStage ?? graph.loopStage ?? 1);

    if (currentDepth < maxDepth) {
      if (dir === currentNode.returnDir) {
        let nextDepth = currentDepth;
        let nextStage = currentStage - 1;
        if (currentStage > 1) {
          nextDepth = currentDepth;
          nextStage = currentStage - 1;
        } else if (currentDepth > 1) {
          nextDepth = currentDepth - 1;
          nextStage = currentDepth - 1;
        } else {
          nextDepth = 0;
          nextStage = 0;
        }
        return {
          dir,
          currentDepth,
          currentStage,
          nextDepth,
          nextStage,
          maxDepth,
          isLoopEntrance: false,
          increasesDensity: false,
          isRetrace: true,
        };
      }

      const advancesToNextTier = currentStage >= currentDepth;
      const nextDepth = advancesToNextTier
        ? Math.min(maxDepth, currentDepth + 1)
        : currentDepth;
      const nextStage = advancesToNextTier ? 1 : currentStage + 1;

      return {
        dir,
        currentDepth,
        currentStage,
        nextDepth,
        nextStage,
        maxDepth,
        isLoopEntrance: false,
        increasesDensity: true,
        isRetrace: false,
      };
    }

    return {
      dir,
      currentDepth: maxDepth,
      currentStage,
      nextDepth: maxDepth,
      nextStage: currentStage + 1,
      maxDepth,
      isLoopEntrance: false,
      increasesDensity: true,
      isRetrace: false,
    };
  }

  let isLoopEntrance = false;
  const existingTargetId = currentNode.edges[dir];
  if (existingTargetId && graph.nodes[existingTargetId]) {
    isLoopEntrance = graph.nodes[existingTargetId].nodeType === 'loop';
  } else if (currentNode.nodeType === 'end') {
    isLoopEntrance = false;
  } else if (currentNode.nodeType === 'key') {
    const keyCoord = currentNode.id.includes(',') ? currentNode.id : currentNode.coord;
    const route = KEY_NODE_ROUTES[keyCoord]?.[dir];
    if (route) {
      isLoopEntrance = Boolean(getUndefinedZoneSealReason(route.targetKeyCoord));
    } else {
      isLoopEntrance = getKeyBorderBranchType(graph.seed, keyCoord, dir) === 'loop';
    }
  } else if (currentNode.nodeType === 'general') {
    if (dir === currentNode.trueExitDir) {
      const step = currentNode.routeStep || 1;
      const total = currentNode.routeTotal || 1;
      if (step >= total && currentNode.targetKeyCoord) {
        isLoopEntrance = Boolean(getUndefinedZoneSealReason(currentNode.targetKeyCoord));
      }
    } else {
      isLoopEntrance = false;
    }
  } else if (currentNode.nodeType === 'side') {
    isLoopEntrance = dir !== currentNode.trueExitDir;
  }

  const nextStage = isLoopEntrance ? 1 : 0;
  const nextDepth = isLoopEntrance ? 1 : 0;

  return {
    dir,
    currentDepth: 0,
    currentStage: 0,
    nextDepth,
    nextStage,
    maxDepth,
    isLoopEntrance,
    increasesDensity: nextDepth > 0,
    isRetrace: false,
  };
}

function resolveSafeEmergenceNode(
  graph: AetherFogGraphState,
  currentNode: AetherGraphNode
): AetherGraphNode {
  const anchorId = currentNode.anchorSafeNodeId || currentNode.parentNodeId;
  if (anchorId && graph.nodes[anchorId]) {
    return graph.nodes[anchorId];
  }
  return graph.nodes['0,0'] || Object.values(graph.nodes)[0];
}

function resolveNextAetherNode(
  rooms: Record<string, string[]>,
  state: OrionState,
  currentNode: AetherGraphNode,
  dir: AetherCardinalDir
): { targetNode: AetherGraphNode; isLoopCycle: boolean; escapedLoop: boolean } {
  const graph = ensureAetherFogGraph(state);

  if (currentNode.nodeType === 'loop') {
    const transInfo = getDoorwayAetherTransitionInfo(state, dir);

    if (transInfo.nextDepth === 0) {
      const escapeTarget = resolveSafeEmergenceNode(graph, currentNode);
      currentNode.edges[dir] = escapeTarget.id;
      return { targetNode: escapeTarget, isLoopCycle: false, escapedLoop: true };
    }

    if (transInfo.currentDepth < transInfo.maxDepth) {
      const existingLoopTargetId = currentNode.edges[dir];
      if (
        existingLoopTargetId &&
        graph.nodes[existingLoopTargetId] &&
        rooms[existingLoopTargetId]
      ) {
        return {
          targetNode: graph.nodes[existingLoopTargetId],
          isLoopCycle: true,
          escapedLoop: false,
        };
      }
    }

    const nextLoopNode = createDynamicAetherNode(rooms, state, currentNode, dir, 'loop', {
      sourceKeyCoord: currentNode.sourceKeyCoord,
      targetKeyCoord: currentNode.targetKeyCoord,
      routeStep: currentNode.routeStep,
      routeTotal: currentNode.routeTotal,
      loopStage: transInfo.nextStage,
      loopDepth: transInfo.nextDepth,
      loopMaxDepth: transInfo.maxDepth,
      anchorSafeNodeId: currentNode.anchorSafeNodeId || currentNode.parentNodeId,
    });
    if (transInfo.currentDepth < transInfo.maxDepth) {
      currentNode.edges[dir] = nextLoopNode.id;
    }
    return { targetNode: nextLoopNode, isLoopCycle: true, escapedLoop: false };
  }

  const existingTargetId = currentNode.edges[dir];
  if (existingTargetId && graph.nodes[existingTargetId] && rooms[existingTargetId]) {
    const targetNode = graph.nodes[existingTargetId];
    return {
      targetNode,
      isLoopCycle: targetNode.nodeType === 'loop',
      escapedLoop: false,
    };
  }

  if (currentNode.nodeType === 'end') {
    const parentId = currentNode.parentNodeId || '0,0';
    const parentNode = graph.nodes[parentId] || graph.nodes['0,0'];
    currentNode.edges[dir] = parentNode.id;
    return { targetNode: parentNode, isLoopCycle: false, escapedLoop: false };
  }

  const maxDepth = getMaxAetherFogDepth(state);

  if (currentNode.nodeType === 'key') {
    const keyCoord = currentNode.id.includes(',') ? currentNode.id : currentNode.coord;
    const route = KEY_NODE_ROUTES[keyCoord]?.[dir];
    if (route) {
      const sealReason = getUndefinedZoneSealReason(route.targetKeyCoord);
      if (sealReason) {
        const sealedLoop = createDynamicAetherNode(rooms, state, currentNode, dir, 'loop', {
          sourceKeyCoord: keyCoord,
          targetKeyCoord: route.targetKeyCoord,
          loopStage: 1,
          loopDepth: 1,
          loopMaxDepth: maxDepth,
          anchorSafeNodeId: currentNode.id,
        });
        sealedLoop.bannerTitle = `SEALED BY ÆTHER FOG · ${sealReason.toUpperCase()}`;
        ORION_ROOM_METADATA[sealedLoop.id].bannerTitle = sealedLoop.bannerTitle;
        currentNode.edges[dir] = sealedLoop.id;
        return { targetNode: sealedLoop, isLoopCycle: true, escapedLoop: false };
      }

      if (route.isDirectEndNode || route.routeTotal <= 0) {
        const directTarget = graph.nodes[route.targetKeyCoord];
        if (directTarget) {
          currentNode.edges[dir] = directTarget.id;
          directTarget.edges[getOppositeCardinalDir(dir)] = currentNode.id;
          return { targetNode: directTarget, isLoopCycle: false, escapedLoop: false };
        }
      }

      const genNode = createDynamicAetherNode(rooms, state, currentNode, dir, 'general', {
        sourceKeyCoord: keyCoord,
        targetKeyCoord: route.targetKeyCoord,
        routeStep: 1,
        routeTotal: route.routeTotal,
      });
      currentNode.edges[dir] = genNode.id;
      return { targetNode: genNode, isLoopCycle: false, escapedLoop: false };
    }

    const branchType = getKeyBorderBranchType(graph.seed, keyCoord, dir);
    const branchNode = createDynamicAetherNode(rooms, state, currentNode, dir, branchType, {
      sourceKeyCoord: keyCoord,
      loopStage: branchType === 'loop' ? 1 : 0,
      loopDepth: branchType === 'loop' ? 1 : 0,
      loopMaxDepth: maxDepth,
      anchorSafeNodeId: currentNode.id,
    });
    currentNode.edges[dir] = branchNode.id;
    return {
      targetNode: branchNode,
      isLoopCycle: branchType === 'loop',
      escapedLoop: false,
    };
  }

  if (currentNode.nodeType === 'general') {
    if (dir === currentNode.trueExitDir) {
      const step = currentNode.routeStep || 1;
      const total = currentNode.routeTotal || 1;
      if (step >= total && currentNode.targetKeyCoord && graph.nodes[currentNode.targetKeyCoord]) {
        const sealReason = getUndefinedZoneSealReason(currentNode.targetKeyCoord);
        if (sealReason) {
          const sealedLoop = createDynamicAetherNode(rooms, state, currentNode, dir, 'loop', {
            sourceKeyCoord: currentNode.sourceKeyCoord,
            targetKeyCoord: currentNode.targetKeyCoord,
            loopStage: 1,
            loopDepth: 1,
            loopMaxDepth: maxDepth,
            anchorSafeNodeId: currentNode.id,
          });
          sealedLoop.bannerTitle = `SEALED BY ÆTHER FOG · ${sealReason.toUpperCase()}`;
          ORION_ROOM_METADATA[sealedLoop.id].bannerTitle = sealedLoop.bannerTitle;
          currentNode.edges[dir] = sealedLoop.id;
          return { targetNode: sealedLoop, isLoopCycle: true, escapedLoop: false };
        }

        const destKeyNode = graph.nodes[currentNode.targetKeyCoord];
        currentNode.edges[dir] = destKeyNode.id;
        destKeyNode.edges[getOppositeCardinalDir(dir)] = currentNode.id;
        return { targetNode: destKeyNode, isLoopCycle: false, escapedLoop: false };
      }

      const nextGenNode = createDynamicAetherNode(rooms, state, currentNode, dir, 'general', {
        sourceKeyCoord: currentNode.sourceKeyCoord,
        targetKeyCoord: currentNode.targetKeyCoord,
        routeStep: step + 1,
        routeTotal: total,
      });
      currentNode.edges[dir] = nextGenNode.id;
      return { targetNode: nextGenNode, isLoopCycle: false, escapedLoop: false };
    }

    const sideNode = createDynamicAetherNode(rooms, state, currentNode, dir, 'side', {
      sourceKeyCoord: currentNode.sourceKeyCoord,
      targetKeyCoord: currentNode.targetKeyCoord,
      routeStep: currentNode.routeStep,
      routeTotal: currentNode.routeTotal,
    });
    currentNode.edges[dir] = sideNode.id;
    return { targetNode: sideNode, isLoopCycle: false, escapedLoop: false };
  }

  const targetType: AetherNodeType = dir === currentNode.trueExitDir ? 'end' : 'loop';
  const childNode = createDynamicAetherNode(rooms, state, currentNode, dir, targetType, {
    sourceKeyCoord: currentNode.sourceKeyCoord,
    targetKeyCoord: currentNode.targetKeyCoord,
    routeStep: currentNode.routeStep,
    routeTotal: currentNode.routeTotal,
    loopStage: targetType === 'loop' ? 1 : 0,
    loopDepth: targetType === 'loop' ? 1 : 0,
    loopMaxDepth: maxDepth,
    anchorSafeNodeId: currentNode.id,
  });
  currentNode.edges[dir] = childNode.id;
  return {
    targetNode: childNode,
    isLoopCycle: targetType === 'loop',
    escapedLoop: false,
  };
}

function spawnDynamicNodeFeatures(
  rooms: Record<string, string[]>,
  state: OrionState,
  node: AetherGraphNode
): void {
  const canonicalKey = getCanonicalRoomPersistenceKey(state, node.id);
  const miniBossSpawnKey = `${canonicalKey}:mini_boss`;
  if (
    state.clearedRooms[node.id] ||
    state.clearedRooms[canonicalKey] ||
    (node.nodeType === 'end' && state.clearedRooms[miniBossSpawnKey])
  ) {
    return;
  }
  const { widthPx, heightPx } = getRoomDimensions(rooms[node.id]);

  if (node.nodeType === 'end' && node.endFeature === 'mini_boss') {
    const isBogBiome =
      node.biomeId === 'belldor_bog' || node.biomeId === 'global_toxic_wetlands';
    const fogKnightOrder = ['camelot_knight', 'camelot_duelist_knight', 'camelot_siege_knight'] as const;
    const fogMiniBossKnight = fogKnightOrder[node.id.length % fogKnightOrder.length];
    const bossPool = isBogBiome
      ? [
          { type: 'bog_wurm_queen', title: 'Bog Wurm Queen (Mini-Boss)' },
          { type: 'orc_warrior', title: 'Fog-Stalker Warbringer (Mini-Boss)' },
          { type: fogMiniBossKnight, title: 'Æther-Bound Camelot Captain (Mini-Boss)' },
        ]
      : [
          { type: fogMiniBossKnight, title: 'Æther-Bound Camelot Captain (Mini-Boss)' },
          { type: 'orc_warrior', title: 'Fog-Stalker Warbringer (Mini-Boss)' },
        ];
    const pick = bossPool[node.id.length % bossPool.length];
    spawnEnemyByType(state, pick.type, Math.round(widthPx * 0.5), Math.round(heightPx * 0.46), {
      name: pick.title,
      emissiveColor: '#f43f5e',
      damage: 28,
      spawnKey: miniBossSpawnKey,
    });
    return;
  }

  if (node.nodeType === 'general') {
    const step = node.routeStep || 1;
    if (step % 2 === 1) {
      spawnEnemyByType(
        state,
        'orc_scout',
        Math.round(widthPx * 0.65),
        Math.round(heightPx * 0.45),
        {
          name: 'Ætheric Scout',
          spawnKey: `${canonicalKey}:scout`,
          emissiveColor: '#38bdf8',
        }
      );
    } else {
      spawnEnemyByType(
        state,
        'orc_warrior',
        Math.round(widthPx * 0.35),
        Math.round(heightPx * 0.45),
        {
          name: 'Waystation Interceptor',
          spawnKey: `${canonicalKey}:warrior`,
          emissiveColor: '#f97316',
        }
      );
      spawnEnemyByType(
        state,
        'orc_scout',
        Math.round(widthPx * 0.70),
        Math.round(heightPx * 0.55),
        {
          name: 'Ætheric Scout',
          spawnKey: `${canonicalKey}:scout`,
          emissiveColor: '#38bdf8',
        }
      );
    }
    return;
  }

  if (node.nodeType === 'side') {
    const isBogBiome =
      node.biomeId === 'belldor_bog' || node.biomeId === 'global_toxic_wetlands';
    spawnEnemyByType(
      state,
      'orc_warrior',
      Math.round(widthPx * 0.38),
      Math.round(heightPx * 0.42),
      {
        name: 'Wilds Marauder',
        spawnKey: `${canonicalKey}:warrior`,
        emissiveColor: '#c084fc',
      }
    );
    spawnEnemyByType(
      state,
      isBogBiome ? 'bog_wurm' : 'orc_scout',
      Math.round(widthPx * 0.66),
      Math.round(heightPx * 0.55),
      {
        name: isBogBiome ? 'Fen Lurker' : 'Wilds Scout',
        spawnKey: `${canonicalKey}:add`,
        emissiveColor: '#c084fc',
      }
    );
    return;
  }

  if (node.nodeType === 'loop') {
    const maxDepth = node.loopMaxDepth ?? getMaxAetherFogDepth(state);
    const depth = Math.max(1, Math.min(maxDepth, node.loopDepth || 1));
    const statMult = 1 + depth * 0.22;
    const speedMult = 1 + Math.min(0.45, depth * 0.06);
    const isBogBiome =
      node.biomeId === 'belldor_bog' || node.biomeId === 'global_toxic_wetlands';

    const spawnScaledLoopEnemy = (
      type: string,
      px: number,
      py: number,
      idx: number,
      isBoss: boolean = false,
      bossTitle?: string
    ) => {
      const bossMult = isBoss ? 1.35 : 1.0;
      const e = spawnEnemyByType(state, type, px, py, {
        ...(bossTitle ? { name: bossTitle } : {}),
        spawnKey: `${canonicalKey}:loop_depth_${depth}:${idx}`,
        isFogBoss: isBoss,
        fogDepth: depth,
      });
      if (!e) return;
      e.shields.maxCapacity = Math.round(e.shields.maxCapacity * statMult * bossMult);
      e.shields.capacity = e.shields.maxCapacity;
      e.armor.maxDurability = Math.round(e.armor.maxDurability * statMult * bossMult);
      e.armor.durability = e.armor.maxDurability;
      e.frame.maxIntegrity = Math.round(e.frame.maxIntegrity * statMult * bossMult);
      e.frame.integrity = e.frame.maxIntegrity;
      e.damage = Math.round(e.damage * statMult * (isBoss ? 1.2 : 1.0));
      e.speed = Math.round(e.speed * speedMult);
      e.emissiveColor = isBoss
        ? '#f43f5e'
        : depth >= maxDepth
          ? '#fb7185'
          : depth >= 2
            ? '#c084fc'
            : '#38bdf8';
      if (type === 'bog_wurm' || type === 'bog_wurm_queen') {
        e.isSubmerged = isBoss ? false : !hasPoeLanternGuidance(state);
      }
    };

    const loopKnightOrder = ['camelot_knight', 'camelot_duelist_knight', 'camelot_siege_knight'] as const;
    const pickLoopKnight = (offset: number): string =>
      loopKnightOrder[(node.id.length + depth + offset) % loopKnightOrder.length];

    if (depth >= maxDepth && node.hasFogBoss) {
      const fogBossPool = isBogBiome
        ? [
            { type: 'bog_wurm_queen', title: `Bog Wurm Matriarch (Depth ${depth} Boss)` },
            { type: 'orc_warrior', title: `Fog-Bound Warlord (Depth ${depth} Boss)` },
            { type: pickLoopKnight(0), title: `Sunken Vanguard (Depth ${depth} Boss)` },
          ]
        : [
            { type: pickLoopKnight(0), title: `Drifting Camelot Captain (Depth ${depth} Boss)` },
            { type: 'orc_warrior', title: `Desynchronized Warlord (Depth ${depth} Boss)` },
          ];
      const pick = fogBossPool[node.id.length % fogBossPool.length];
      spawnScaledLoopEnemy(
        pick.type,
        Math.round(widthPx * 0.5),
        Math.round(heightPx * 0.45),
        0,
        true,
        pick.title
      );
      spawnScaledLoopEnemy(
        isBogBiome ? 'bog_crawler' : 'orc_scout',
        Math.round(widthPx * 0.28),
        Math.round(heightPx * 0.62),
        1,
        false,
        isBogBiome ? 'Hive Flanker' : 'Warlord Vanguard'
      );
      spawnScaledLoopEnemy(
        isBogBiome ? 'bog_wurm' : pickLoopKnight(1),
        Math.round(widthPx * 0.72),
        Math.round(heightPx * 0.62),
        2,
        false,
        isBogBiome ? 'Bog Wurm Attendant' : 'Phantasm Camelot Knight'
      );
      return;
    }

    if (depth >= maxDepth) {
      spawnScaledLoopEnemy(
        'orc_warrior',
        Math.round(widthPx * 0.32),
        Math.round(heightPx * 0.40),
        0,
        false,
        'Elite Fog Vanguard'
      );
      spawnScaledLoopEnemy(
        'orc_scout',
        Math.round(widthPx * 0.68),
        Math.round(heightPx * 0.40),
        1,
        false,
        'Mist Sniper'
      );
      const deepKnightType = pickLoopKnight(2);
      spawnScaledLoopEnemy(
        isBogBiome ? 'bog_wurm' : deepKnightType,
        Math.round(widthPx * 0.50),
        Math.round(heightPx * 0.64),
        2,
        false,
        isBogBiome
          ? 'Bog Wurm'
          : deepKnightType === 'camelot_duelist_knight'
            ? 'Camelot Duelist Knight'
            : deepKnightType === 'camelot_siege_knight'
              ? 'Camelot Siege Knight'
              : 'Camelot Phalanx Knight'
      );
      return;
    }

    if (depth === 1) {
      spawnScaledLoopEnemy(
        'orc_warrior',
        Math.round(widthPx * 0.34),
        Math.round(heightPx * 0.42),
        0
      );
      spawnScaledLoopEnemy(
        'orc_scout',
        Math.round(widthPx * 0.66),
        Math.round(heightPx * 0.58),
        1
      );
    } else if (depth === 2) {
      spawnScaledLoopEnemy(
        'orc_warrior',
        Math.round(widthPx * 0.32),
        Math.round(heightPx * 0.38),
        0
      );
      spawnScaledLoopEnemy(
        'orc_scout',
        Math.round(widthPx * 0.68),
        Math.round(heightPx * 0.62),
        1
      );
      spawnScaledLoopEnemy(
        isBogBiome ? 'bog_wurm' : pickLoopKnight(0),
        Math.round(widthPx * 0.5),
        Math.round(heightPx * 0.50),
        2
      );
    } else {
      spawnScaledLoopEnemy(
        'orc_warrior',
        Math.round(widthPx * 0.28),
        Math.round(heightPx * 0.36),
        0
      );
      spawnScaledLoopEnemy(
        'orc_scout',
        Math.round(widthPx * 0.72),
        Math.round(heightPx * 0.36),
        1
      );
      spawnScaledLoopEnemy(
        isBogBiome ? 'bog_wurm' : pickLoopKnight(1),
        Math.round(widthPx * 0.5),
        Math.round(heightPx * 0.65),
        2
      );
    }
  }
}

/**
 * Executes `clearAetherFogOnBossDefeat` (clear aether fog on boss defeat) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function clearAetherFogOnBossDefeat(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx?: OrionCombatContext
): void {
  const graph = ensureAetherFogGraph(state);
  const currentNode = getActiveAetherNode(state);
  const safeTarget = resolveSafeEmergenceNode(graph, currentNode);

  for (const [nodeId, n] of Object.entries(graph.nodes)) {
    if (nodeId.startsWith('fog:loop:') || n.nodeType === 'loop') {
      delete graph.nodes[nodeId];
      delete rooms[nodeId];
      delete ORION_ROOM_METADATA[nodeId];
      delete ORION_CACHE_DEFINITIONS[nodeId];
    }
  }

  if (state.clearedRooms) {
    for (const key of Object.keys(state.clearedRooms)) {
      if (
        key.startsWith('fog:') ||
        key.startsWith('fog_slot:loop') ||
        key.startsWith('fog_slot:side') ||
        key.startsWith('fog_slot:end')
      ) {
        delete state.clearedRooms[key];
      }
    }
  }
  for (const n of Object.values(graph.nodes)) {
    for (const d of ALL_CARDINAL_DIRS) {
      const targetId = n.edges[d];
      if (targetId && !graph.nodes[targetId]) {
        delete n.edges[d];
      }
    }
  }

  graph.loopDepth = 0;
  graph.loopStage = 0;
  graph.loopMaxDepth = getMaxAetherFogDepth(state);
  graph.maxDepthNonBossStreak = 0;

  // If this Fog Loop was an Off-Path Deep-Fog Dungeon from the Unified Bog Grid, mark it cleared and fast-travel to last safe spot!
  const activeDungeonChunkKey = state.flags?.__active_fog_dungeon_chunk;
  if (activeDungeonChunkKey && typeof activeDungeonChunkKey === 'string') {
    state.clearedDeepFogDungeons = state.clearedDeepFogDungeons || {};
    state.clearedDeepFogDungeons[activeDungeonChunkKey] = true;
    delete state.flags.__active_fog_dungeon_chunk;
    delete state.flags.__active_fog_dungeon_cx;
    delete state.flags.__active_fog_dungeon_cy;
    graph.activeNodeId = SUNKEN_BOG_EXPANSE_ROOM_ID;
    fastTravelFromDeepDungeonToSafeSpot(rooms, state, ctx, activeDungeonChunkKey);
    return;
  }

  const bogPlacement = getUnifiedBogRoomPlacement(safeTarget.id);
  if (safeTarget.id === SUNKEN_BOG_EXPANSE_ROOM_ID || bogPlacement) {
    state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
    graph.activeNodeId = SUNKEN_BOG_EXPANSE_ROOM_ID;
    if (bogPlacement) {
      const unifiedPos = convertBogRoomPosToUnifiedPx(bogPlacement.roomCoord, 128, 96);
      state.x = unifiedPos.x;
      state.y = unifiedPos.y;
      state.rx = bogPlacement.rx;
      state.ry = bogPlacement.ry;
    } else if (state.lastSafeChunkCoord) {
      state.x = state.lastSafeChunkCoord.x;
      state.y = state.lastSafeChunkCoord.y;
    }
    state.projectiles = [];
    state.pickups = [];
    syncRoomHierarchyState(state);
    updateChunkedRoomStreaming(rooms, state, true);
    soundSystem.playPowerup();
    const info = getRoomWorldInfo(state);
    const msg = `FOG BOSS DEFEATED · ÆTHER FOG CLEARED -> ${info.roomTitle.toUpperCase()}`;
    if (ctx) ctx.say(msg);
    else {
      state.toastText = msg;
      state.toastTimer = 2.8;
    }
    notifyOrionStateChange();
    return;
  }

  const targetGrid = rooms[safeTarget.id] || ORION_TUTORIAL_ROOMS[safeTarget.id];
  if (targetGrid) {
    rooms[safeTarget.id] = targetGrid;
    const dim = getRoomDimensions(targetGrid);
    state.x = Math.round(dim.widthPx * 0.5);
    state.y = Math.round(dim.heightPx * 0.52);
  }

  const parsed = parseCoordPair(safeTarget.coord);
  state.rx = safeTarget.mapRx ?? parsed.rx;
  state.ry = safeTarget.mapRy ?? parsed.ry;
  state.room = safeTarget.id;

  graph.activeNodeId = safeTarget.id;
  state.projectiles = [];
  state.pickups = [];

  syncRoomHierarchyState(state);
  spawnRoomEnemies(rooms, state);

  soundSystem.playPowerup();
  const info = getRoomWorldInfo(state);
  const msg = `FOG BOSS DEFEATED · ÆTHER FOG CLEARED -> ${info.roomTitle.toUpperCase()}`;
  if (ctx) {
    ctx.say(msg);
  } else {
    state.toastText = msg;
    state.toastTimer = 2.8;
  }
  notifyOrionStateChange();
}

/** Permanent world-progression gates that remain unbarred across player death. */
const PERMANENT_WORLD_GATE_KEYS = new Set<string>([
  '3,0',
  '3,2',
  '3,2:M',
  '4,2',
  '4,2:M',
  '8,0',
]);

/**
 * Returns `true` if a `state.unlockedGates` key represents a permanent world-progression gate
 * (such as the Bog Perimeter Gate, Crypt Entrance, Albion Citadel Seal, or unsealed Cathedral master gate).
 */
export function isPermanentWorldGateKey(state: OrionState, gateKey: string): boolean {
  if (PERMANENT_WORLD_GATE_KEYS.has(gateKey)) return true;
  if (
    gateKey === SUNKEN_BOG_EXPANSE_ROOM_ID &&
    Boolean(state.flags?.bog_exit_revealed || state.unlockedGates?.['3,0'])
  ) {
    return true;
  }
  if (gateKey === '5,0:M' && Boolean(state.flags?.cathedral_door_open)) {
    return true;
  }
  return false;
}

/**
 * Returns `true` if a `state.lootedCaches` switch key corresponds to one of the permanent
 * 3-counterweight overworld Cathedral seal levers (`1`, `2`, `3` outside multi-floor dungeons).
 */
function isPermanentCathedralMasterSwitchKey(cacheKey: string): boolean {
  if (!cacheKey.startsWith('switch:')) return false;
  if (cacheKey.startsWith('switch:dng_')) return false;
  return /:([123])$/.test(cacheKey);
}

/**
 * Resets all non-permanent switches, event triggers, phase/desync barriers, treasure-alcove reveals,
 * and local non-permanent room gates upon player death, while preserving major world-progression gates
 * and previously looted treasure chests.
 */
export function resetNonPermanentSwitchesOnDeath(
  state: OrionState,
  rooms: Record<string, string[]>
): void {
  state.flags = state.flags || {};

  // 1. Reset non-permanent switch & barrier flags (desync phase walls, revealed treasure alcoves, event triggers)
  for (const flagKey of Object.keys(state.flags)) {
    if (
      flagKey.startsWith('desync_lock:') ||
      flagKey.startsWith('switch_cache_revealed:')
    ) {
      delete state.flags[flagKey];
      continue;
    }
    if (flagKey.endsWith(':anim_t') || flagKey.endsWith(':anim_dir')) {
      const baseKey = flagKey.replace(/:anim_(t|dir)$/, '');
      if (!isPermanentCathedralMasterSwitchKey(baseKey)) {
        delete state.flags[flagKey];
      }
    }
  }

  // Event triggers that reset on death
  delete state.flags.knights_pulled_together;
  abortBorderTownRaidOnDefeat(state);
  if (state.clearedRooms) {
    delete state.clearedRooms['2,1:lady_of_the_lake'];
  }

  // 2. Reset non-permanent switch states in lootedCaches (preserve opened chests/caches & permanent 1/2/3 master levers)
  if (state.lootedCaches) {
    for (const cacheKey of Object.keys(state.lootedCaches)) {
      if (!cacheKey.startsWith('switch:')) continue;
      if (isPermanentCathedralMasterSwitchKey(cacheKey)) continue;
      delete state.lootedCaches[cacheKey];
    }
  }

  // 3. Reset non-permanent local gates while keeping major world-progression gates unlocked
  if (state.unlockedGates) {
    for (const gateKey of Object.keys(state.unlockedGates)) {
      if (!isPermanentWorldGateKey(state, gateKey)) {
        delete state.unlockedGates[gateKey];
      }
    }
  }

  // 4. Restore modified room templates (re-sealing local gates/revealed alcoves) while re-applying permanent world gates
  for (const [roomCoord, canonicalGrid] of Object.entries(ORION_TUTORIAL_ROOMS)) {
    if (isChunkedExpanseRoom(roomCoord) || !rooms[roomCoord]) continue;
    let restored = [...canonicalGrid];
    if (isPermanentWorldGateKey(state, roomCoord) && state.unlockedGates?.[roomCoord]) {
      restored = restored.map((row) => row.replace(/G/g, ':'));
    }
    if (
      isPermanentWorldGateKey(state, `${roomCoord}:M`) &&
      state.unlockedGates?.[`${roomCoord}:M`]
    ) {
      restored = restored.map((row) => row.replace(/M/g, ':'));
    }
    rooms[roomCoord] = restored;
  }
}

/**
 * Resets ALL dungeon-type areas upon player death (every mini-dungeon whether previously cleared or not,
 * both Cathedral mini-dungeons, all multi-floor Sunken Crypt/Spire/Catacombs dungeons, Æther Fog loops,
 * Deep-Fog dungeons, and Camelot Keep boss sanctums) and respawns all enemies and bosses while preserving
 * already-looted treasure chests and permanent boss-drop/relic/seal claims.
 */
export function resetAllDungeonsOnDeath(
  state: OrionState,
  rooms: Record<string, string[]>
): void {
  state.flags = state.flags || {};

  // 1. Reset every progression mini-dungeon (Bog boss complexes, Cathedral mini-dungeons, Spoke Keeps, Citadels)
  for (const [roomCoord, roomDef] of Object.entries(ROOM_REGISTRY)) {
    const spec = roomDef?.miniDungeonSpec;
    if (!spec) continue;

    // Reset active instance clear flag (permanent relic/seal/boss_drop_claimed flags stay intact)
    if (spec.bossClearFlag && spec.bossClearFlag !== 'lady_of_the_lake_defeated') {
      delete state.flags[spec.bossClearFlag];
    }

    const complexCoords = new Set<string>([roomCoord, ...(spec.roomCoords || [])]);
    for (const coord of complexCoords) {
      if (state.clearedRooms) {
        delete state.clearedRooms[coord];
        for (const key of Object.keys(state.clearedRooms)) {
          if (key.startsWith(`${coord}:`)) {
            delete state.clearedRooms[key];
          }
        }
      }
      if (state.unlockedGates) {
        if (!isPermanentWorldGateKey(state, coord)) {
          delete state.unlockedGates[coord];
        }
        if (!isPermanentWorldGateKey(state, `${coord}:M`)) {
          delete state.unlockedGates[`${coord}:M`];
        }
      }
      if (state.lootedCaches) {
        for (const key of Object.keys(state.lootedCaches)) {
          if (key.startsWith(`switch:${coord}:`) && !isPermanentCathedralMasterSwitchKey(key)) {
            delete state.lootedCaches[key];
          }
        }
      }
      if (ORION_TUTORIAL_ROOMS[coord]) {
        rooms[coord] = [...ORION_TUTORIAL_ROOMS[coord]];
      }
    }
  }

  // 2. Reset every multi-floor dungeon independently (Cathedral Crypts, Linear Spire, Roundhouse, Cathedral Undercroft, Albion Prison) while preserving opened chests & unlocked Descent depths
  resetAllMultiFloorDungeonsIndividually(state, rooms);

  // 3. Reset Æther Fog loops, Deep-Fog dungeons, and respawn all world/boss enemies (keeping lit lanterns & mini-map lantern pins)
  delete state.flags.__active_fog_dungeon_chunk;
  delete state.flags.__active_fog_dungeon_cx;
  delete state.flags.__active_fog_dungeon_cy;
  const savedLitLanterns = state.litChunkLanterns ? { ...state.litChunkLanterns } : {};
  const savedLitLanternPins = state.litLanternPins ? { ...state.litLanternPins } : {};
  const savedLitCampfirePins = state.litCampfirePins ? { ...state.litCampfirePins } : {};
  regenerateWorldEnemiesAndOffPathTiles(rooms, state, false);
  state.litChunkLanterns = savedLitLanterns;
  state.litLanternPins = savedLitLanternPins;
  state.litCampfirePins = savedLitCampfirePins;
  resetAetherFogGraph(rooms, state);
}

// [ORION-ANCHOR: ROOM-TRANSITION-GATE]
/**
 * Resets enemies, temporary gates, and puzzle levers for any un-cleared progression Mini-Dungeon (`miniDungeonSpec.resetOnLeaveBeforeBoss = true`)
 * while preserving opened chests and salvage caches (`miniDungeonSpec.preserveLootedCaches = true`).
 */
export function resetUnclearedMiniDungeons(
  state: OrionState,
  rooms: Record<string, string[]>,
  onlyRoomCoord?: string
): void {
  for (const [roomCoord, roomDef] of Object.entries(ROOM_REGISTRY)) {
    if (onlyRoomCoord && roomCoord !== onlyRoomCoord) continue;
    const spec = roomDef?.miniDungeonSpec;
    if (!spec || !spec.resetOnLeaveBeforeBoss) continue;
    if (state.flags?.[spec.bossClearFlag]) continue;

    const complexCoords = new Set<string>([roomCoord, ...(spec.roomCoords || [])]);
    for (const coord of complexCoords) {
      if (state.clearedRooms) {
        delete state.clearedRooms[coord];
        for (const key of Object.keys(state.clearedRooms)) {
          if (key.startsWith(`${coord}:`)) {
            delete state.clearedRooms[key];
          }
        }
      }
      if (state.unlockedGates) {
        if (!isPermanentWorldGateKey(state, coord)) {
          delete state.unlockedGates[coord];
        }
        if (!isPermanentWorldGateKey(state, `${coord}:M`)) {
          delete state.unlockedGates[`${coord}:M`];
        }
      }
      if (state.flags) {
        delete state.flags[`desync_lock:${coord}`];
        for (const flagKey of Object.keys(state.flags)) {
          if (flagKey.startsWith(`switch_cache_revealed:${coord}:`)) {
            delete state.flags[flagKey];
          }
        }
      }
      if (state.lootedCaches) {
        for (const key of Object.keys(state.lootedCaches)) {
          if (key.startsWith(`switch:${coord}:`) && !isPermanentCathedralMasterSwitchKey(key)) {
            delete state.lootedCaches[key];
          }
        }
      }
      if (ORION_TUTORIAL_ROOMS[coord]) {
        rooms[coord] = [...ORION_TUTORIAL_ROOMS[coord]];
      }
    }
  }
}

/**
 * Executes `transitionViaAetherDoor` (transition via aether door) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function transitionViaAetherDoor(
  rooms: Record<string, string[]>,
  state: OrionState,
  dir: AetherCardinalDir,
  ctx?: OrionCombatContext
): boolean {
  const graph = ensureAetherFogGraph(state);
  const currentNode = getActiveAetherNode(state);
  const prevRoomGrid = rooms[state.room];
  const prevDim = getRoomDimensions(prevRoomGrid);
  const currentEffCoord = getEffectiveRoomCoord(state);
  if (
    (currentEffCoord === '8,0' || state.room === '8,0') &&
    dir === 'E' &&
    !hasAllFourSovereignSeals(state.inventorySlots, state.flags) &&
    !state.unlockedGates?.['8,0'] &&
    !state.bypassProgressionGates
  ) {
    state.x = prevDim.widthPx - 12;
    const sealCount = countBrokenSovereignSeals(state.inventorySlots, state.flags);
    soundSystem.playMenuBeep();
    const msg = `ALBION INNER CITADEL SEALED (${sealCount}/4 SOVEREIGN SEALS BROKEN) — DEFEAT THE FOUR SPOKE KNIGHTS AT CARDUEL [8,-1], CAER-USK [8,1], TINTAGAEL [8,2] & JOYOUS GARD [9,-1]!`;
    if (ctx) ctx.say(msg);
    else {
      state.toastText = msg;
      state.toastTimer = 3.2;
    }
    notifyOrionStateChange();
    return false;
  }

  const activeMiniSpec =
    ROOM_REGISTRY[currentEffCoord]?.miniDungeonSpec ||
    ROOM_REGISTRY[state.room]?.miniDungeonSpec ||
    Object.values(ROOM_REGISTRY).find((rm) =>
      rm.miniDungeonSpec?.roomCoords?.includes(currentEffCoord) ||
      rm.miniDungeonSpec?.roomCoords?.includes(state.room)
    )?.miniDungeonSpec;

  const isWestCathedralEarlyExplorer =
    activeMiniSpec?.miniDungeonId === 'mini_dng_west_cathedral_lady_of_the_lake' &&
    !hasAllThreeBogKnightRelics(state.inventorySlots, state.flags) &&
    !state.enemies.some((e) => e.type === 'lady_of_the_lake');

  if (
    activeMiniSpec &&
    !state.flags?.[activeMiniSpec.bossClearFlag] &&
    !state.bypassProgressionGates &&
    !isWestCathedralEarlyExplorer
  ) {
    const hasHostiles = state.enemies.some(
      (e) => e.faction !== 'npc' && e.faction !== 'poe'
    );
    const isAtComplexEntry =
      !activeMiniSpec.entryRoomCoord ||
      currentEffCoord === activeMiniSpec.entryRoomCoord ||
      state.room === activeMiniSpec.entryRoomCoord;
    const isAtBossRoom = Boolean(
      ROOM_REGISTRY[currentEffCoord]?.miniDungeonSpec || ROOM_REGISTRY[state.room]?.miniDungeonSpec
    );
    const blockedRetreat =
      activeMiniSpec.oneWayEntry &&
      isAtComplexEntry &&
      activeMiniSpec.lockedRetreatDir === dir;
    const blockedBossGate =
      activeMiniSpec.bossGatedExit &&
      hasHostiles &&
      (isAtBossRoom ? dir === activeMiniSpec.lockedRetreatDir : isAtComplexEntry && dir === activeMiniSpec.lockedRetreatDir);
    if (blockedRetreat || blockedBossGate) {
      if (dir === 'E') state.x = prevDim.widthPx - 12;
      else if (dir === 'W') state.x = 12;
      else if (dir === 'N') state.y = 12;
      else if (dir === 'S') state.y = prevDim.heightPx - 12;
      soundSystem.playMenuBeep();
      const msg = blockedRetreat
        ? 'ONE-WAY MINI-DUNGEON SEALED BEHIND YOU — DEFEAT THE GUARDIAN TO UNSEAL THE EXIT!'
        : 'MINI-DUNGEON EXIT BARRED — DEFEAT THE GUARDIAN TO UNSEAL THE GATE!';
      if (ctx) ctx.say(msg);
      else {
        state.toastText = msg;
        state.toastTimer = 2.8;
      }
      notifyOrionStateChange();
      return false;
    }
    if (activeMiniSpec.resetOnLeaveBeforeBoss) {
      resetUnclearedMiniDungeons(state, rooms, currentEffCoord);
    }
  }

  const departureDoor = getRoomDoorwayCenterPx(prevRoomGrid, dir);

  const { targetNode, escapedLoop } = resolveNextAetherNode(
    rooms,
    state,
    currentNode,
    dir
  );

  // If retracing out of an Off-Path Fog Loop Dungeon (3 -> 2 -> 1 -> 0), award dungeon clear & fast-travel to last safe spot!
  const activeDungeonChunkKey = state.flags?.__active_fog_dungeon_chunk;
  if (escapedLoop && activeDungeonChunkKey && typeof activeDungeonChunkKey === 'string') {
    state.clearedDeepFogDungeons = state.clearedDeepFogDungeons || {};
    state.clearedDeepFogDungeons[activeDungeonChunkKey] = true;
    delete state.flags.__active_fog_dungeon_chunk;
    delete state.flags.__active_fog_dungeon_cx;
    delete state.flags.__active_fog_dungeon_cy;
    graph.loopStage = 0;
    graph.loopDepth = 0;
    graph.loopMaxDepth = getMaxAetherFogDepth(state);
    graph.maxDepthNonBossStreak = 0;
    graph.activeNodeId = SUNKEN_BOG_EXPANSE_ROOM_ID;
    return fastTravelFromDeepDungeonToSafeSpot(rooms, state, ctx, activeDungeonChunkKey);
  }

  // If transitioning into an authored M00 Bog Room node (e.g. walking North from '4,0' Border Town into '3,0' or North from '5,0' Cathedral into '2,2'),
  // place the pilot directly onto the Unified Bog Grid at that RoomDefinition's coordinates!
  const targetBogPlacement = getUnifiedBogRoomPlacement(targetNode.id);
  if (targetBogPlacement || targetNode.id === SUNKEN_BOG_EXPANSE_ROOM_ID) {
    if (
      !targetBogPlacement &&
      targetNode.id === SUNKEN_BOG_EXPANSE_ROOM_ID &&
      typeof state.flags?.__last_expanse_exit_x === 'number' &&
      typeof state.flags?.__last_expanse_exit_y === 'number'
    ) {
      state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
      state.x = Number(state.flags.__last_expanse_exit_x);
      state.y = Number(state.flags.__last_expanse_exit_y);
      delete state.flags.__last_expanse_exit_x;
      delete state.flags.__last_expanse_exit_y;
    } else {
      const placement =
        targetBogPlacement ||
        getUnifiedBogRoomPlacement('3,0') ||
        getUnifiedBogRoomPlacement('3,2')!;
      const authoredGrid =
        ROOM_REGISTRY[placement.roomCoord]?.grid || ORION_TUTORIAL_ROOMS[placement.roomCoord];
      const nextDim = getRoomDimensions(authoredGrid);
      const returningFromCathedralToCourtyard =
        currentNode.id === '5,0' && placement.roomCoord === '2,2';
      const localX = returningFromCathedralToCourtyard
        ? 36
        : dir === 'E'
          ? 20
          : dir === 'W'
            ? nextDim.widthPx - 20
            : Math.round(nextDim.widthPx * 0.5);
      const localY = returningFromCathedralToCourtyard
        ? 6 * TILE_SIZE
        : dir === 'S'
          ? 20
          : dir === 'N'
            ? nextDim.heightPx - 26
            : Math.round(nextDim.heightPx * 0.5);
      const unifiedPos = convertBogRoomPosToUnifiedPx(
        placement.roomCoord,
        localX,
        localY,
        nextDim.cols,
        nextDim.rows
      );

      state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
      state.rx = placement.rx;
      state.ry = placement.ry;
      state.x = unifiedPos.x;
      state.y = unifiedPos.y;
    }

    if (state.poeCompanion) {
      state.poeCompanion.x = state.x - 10;
      state.poeCompanion.y = state.y - 10;
      state.poeCompanion.hoveringObjective = false;
    }
    state.projectiles = [];
    state.pickups = [];
    state.enemies = [];

    graph.activeNodeId = SUNKEN_BOG_EXPANSE_ROOM_ID;
    graph.loopStage = 0;
    graph.loopDepth = 0;
    graph.loopMaxDepth = getMaxAetherFogDepth(state);
    graph.maxDepthNonBossStreak = 0;

    syncRoomHierarchyState(state);
    updateChunkedRoomStreaming(rooms, state, true);
    syncLocalAreaShrineOnMove(rooms, state, ctx);
    soundSystem.playSelect();
    notifyOrionStateChange();
    return true;
  }

  const targetRoomGrid = rooms[targetNode.id];
  if (!targetRoomGrid) return false;

  const nextDim = getRoomDimensions(targetRoomGrid);
  const arrivalEdge = getOppositeCardinalDir(dir);
  const arrivalDoor = getRoomDoorwayCenterPx(targetRoomGrid, arrivalEdge);

  if (targetNode.id === '4,0' && currentNode.id === '5,0') {
    // Arriving at Border Town's Northwest Gate (cols 4..7, row 0) from the Cathedral (5,0)
    state.x = 6 * TILE_SIZE;
    state.y = 20;
  } else if (targetNode.id === '4,0' && currentNode.id === 'prison_f1_r1') {
    // Returning North from Albion Prison into Border Town's fortified South Gatehouse courtyard (north of row 28 portcullis)
    state.x = 20 * TILE_SIZE;
    state.y = 26 * TILE_SIZE;
  } else if (targetNode.id === '4,0' && currentNode.id === '4,1') {
    // Legacy save fallback: land safely in the open Central Campfire Plaza
    state.x = 312;
    state.y = 264;
  } else if (
    targetNode.id === '4,0' &&
    (currentNode.id === '3,0' || currentNode.id === '3,2' || dir === 'S')
  ) {
    // Arriving at Border Town's North Gate (Primary Entrance from the Bog, cols 18..21, row 0)
    state.x = 20 * TILE_SIZE;
    state.y = 20;
  } else if (dir === 'E' || dir === 'W') {
    const depSpan = Math.max(1, departureDoor.maxPx - departureDoor.minPx);
    const tNorm = Math.max(0, Math.min(1, (state.y - departureDoor.minPx) / depSpan));
    const alignedY =
      arrivalDoor.minPx + tNorm * Math.max(0, arrivalDoor.maxPx - arrivalDoor.minPx);
    state.x = dir === 'E' ? 10 : nextDim.widthPx - 10;
    state.y = Math.max(arrivalDoor.minPx, Math.min(arrivalDoor.maxPx, alignedY));
  } else {
    const depSpan = Math.max(1, departureDoor.maxPx - departureDoor.minPx);
    const tNorm = Math.max(0, Math.min(1, (state.x - departureDoor.minPx) / depSpan));
    const alignedX =
      arrivalDoor.minPx + tNorm * Math.max(0, arrivalDoor.maxPx - arrivalDoor.minPx);
    state.y = dir === 'S' ? 10 : nextDim.heightPx - 10;
    state.x = Math.max(arrivalDoor.minPx, Math.min(arrivalDoor.maxPx, alignedX));
  }

  const targetDngCell = parseBogDungeonRoomCoord(targetNode.id);
  if (targetDngCell) {
    state.flags = state.flags || {};
    const entry = ensureDungeonProgress(state, targetDngCell.dungeonId);
    entry.currentFloor = targetDngCell.floor;
    if (!parseBogDungeonRoomCoord(currentNode.id) && currentNode.id !== '2,1') {
      const canonicalSurface = resolveCanonicalDungeonSurfaceCoord(
        targetDngCell.dungeonId,
        currentNode.id
      );
      entry.surfaceReturnRoom = canonicalSurface;
      state.flags.dungeon_surface_return_room = canonicalSurface;
    }
    state.flags.dng_active_id = targetDngCell.dungeonId;
    state.flags[`dng_floor_${targetDngCell.dungeonId}`] = targetDngCell.floor;
  }

  const parsedCoord = parseCoordPair(targetNode.coord);
  state.rx = targetNode.mapRx ?? parsedCoord.rx;
  state.ry = targetNode.mapRy ?? parsedCoord.ry;

  state.room = targetNode.id;
  graph.activeNodeId = targetNode.id;

  if (targetNode.nodeType === 'loop') {
    graph.loopStage = targetNode.loopStage ?? 1;
    graph.loopDepth = targetNode.loopDepth ?? 1;
    graph.loopMaxDepth = targetNode.loopMaxDepth ?? getMaxAetherFogDepth(state);
    state.flickerTimer = 0.22 + Math.min(0.45, graph.loopDepth * 0.08);
  } else {
    graph.loopStage = 0;
    graph.loopDepth = 0;
    graph.loopMaxDepth = getMaxAetherFogDepth(state);
    graph.maxDepthNonBossStreak = 0;
  }

  state.projectiles = [];
  state.pickups = [];
  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
    state.poeCompanion.hoveringObjective = false;
  }

  syncRoomHierarchyState(state);

  spawnRoomEnemies(rooms, state);
  spawnDynamicNodeFeatures(rooms, state, targetNode);
  syncLocalAreaShrineOnMove(rooms, state, ctx);

  soundSystem.playSelect();
  notifyOrionStateChange();
  return true;
}

/**
 * Executes `syncRoomHierarchyState` (sync room hierarchy state) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function syncRoomHierarchyState(state: OrionState): void {
  ensureAetherFogGraph(state);
  const effRoom = getEffectiveRoomCoord(state);
  const meta = ORION_ROOM_METADATA[effRoom] || ORION_ROOM_METADATA[state.room];
  const areaId = meta?.areaId || state.areaId || 'm00_the_bog';
  const areaDef = getAreaDefinition(areaId);
  const regionId = meta?.regionId || areaDef.regionId || 'region_belldor_outskirts';
  const regionDef = getRegionDefinition(regionId);
  const mapId = meta?.mapId || areaDef.localMapIds[0] || 'map_bog_drop_zone';
  const mapDef = getMapDefinition(mapId);
  const biomeId =
    meta?.biomeId ||
    mapDef?.biomeId ||
    areaDef.biomeId ||
    regionDef.defaultBiomeId ||
    'belldor_bog';

  const prevAreaId = state.areaId;
  const prevMapId = state.mapId;
  const nextAreaId = areaDef.id;
  const nextMapId = mapDef?.id || mapId;

  state.regionId = regionDef.id;
  state.areaId = nextAreaId;
  state.mapId = nextMapId;
  state.biomeId = getBiomeDefinition(biomeId).id;

  // Restock randomized gear vendors whenever the player changes map or area
  if (
    (prevMapId && prevMapId !== nextMapId) ||
    (prevAreaId && prevAreaId !== nextAreaId)
  ) {
    advanceVendorRestockEpoch(state);
  }

  state.discoveredWaystations = (state.discoveredWaystations || []).filter(
    (id) => id !== 'ws_bog_drop_pod'
  );
  state.discoveredWaygates = state.discoveredWaygates || [];

  if (
    regionDef.waygate &&
    (regionDef.waygate.room === state.room || regionDef.waygate.room === effRoom) &&
    !state.discoveredWaygates.includes(regionDef.waygate.id)
  ) {
    state.discoveredWaygates.push(regionDef.waygate.id);
  }
}

function stripParentAreaDesignator(raw: string): string {
  return raw
    .replace(
      /^(?:M0\d\s+THE\s+BOG|M0\d\s+SECRET\s+ARENA|M0\d\s+ORC\s+ENCAMPMENT|CAMELOT\s+BORDER\s+TOWN|CATHEDRAL\s+DISTRICT|DROP-POD\s+BAY|(?:GENERAL|SIDE|END|LOOP)\s+NODE(?:\s*\(\d+\/\d+\))?)\s*[·—-]\s*/i,
      ''
    )
    .replace(
      /^(?:Æther\s+Path\s*\(\d+\/\d+\)|Off-Path\s+Branch|Fog\s+Cul-de-Sac)\s*[·—-]\s*/i,
      ''
    )
    .trim();
}

/**
 * Executes `getRoomWorldInfo` (get room world info) in `worldTransitions.ts`.
 */
export function getRoomWorldInfo(state: OrionState): {
  roomTitle: string;
  roomScope: 'global' | 'local';
  nodeType: AetherNodeType;
  trueExitDir?: AetherCardinalDir;
  routeStep?: number;
  routeTotal?: number;
  loopDepth: number;
  loopStage: number;
  loopMaxDepth: number;
  hasFogBoss: boolean;
  endFeature?: AetherEndFeature;
  bannerTitle: string;
  mapName: string;
  mapScope: 'global' | 'local';
  areaName: string;
  areaScope: 'global' | 'local';
  regionName: string;
  regionScope: 'global' | 'local';
  biomeName: string;
  biomeScope: 'global' | 'local';
  worldName: string;
} {
  const graph = ensureAetherFogGraph(state);
  const effRoom = getEffectiveRoomCoord(state);
  const activeNode =
    isChunkedExpanseRoom(state.room) && effRoom !== state.room && graph.nodes[effRoom]
      ? graph.nodes[effRoom]
      : getActiveAetherNode(state);
  const meta = ORION_ROOM_METADATA[effRoom] || ORION_ROOM_METADATA[state.room];
  const areaId = meta?.areaId || state.areaId || 'm00_the_bog';
  const areaDef = AREA_REGISTRY[areaId] || getAreaDefinition('m00_the_bog');
  const regionDef = getRegionDefinition(meta?.regionId || state.regionId || areaDef.regionId);
  const mapDef = getMapDefinition(meta?.mapId || state.mapId || areaDef.localMapIds[0]);
  const biomeDef = getBiomeDefinition(
    meta?.biomeId || state.biomeId || mapDef?.biomeId || areaDef.biomeId
  );

  const rawRoomTitle =
    activeNode?.title || meta?.title || `Sector [${state.rx}, ${state.ry}]`;
  const cleanRoomTitle = stripParentAreaDesignator(rawRoomTitle) || rawRoomTitle;
  const rawBannerTitle =
    activeNode?.bannerTitle || meta?.bannerTitle || cleanRoomTitle.toUpperCase();
  const baseBannerTitle =
    stripParentAreaDesignator(rawBannerTitle) || cleanRoomTitle.toUpperCase();
  const dngCell =
    parseBogDungeonRoomCoord(effRoom) || parseBogDungeonRoomCoord(state.room);
  const isDescent = Boolean(dngCell && dngCell.mode === 'descent');
  const activeDepth = dngCell ? getDungeonCurrentDepth(state, dngCell.dungeonId) : 1;
  const cleanBannerTitle = isDescent
    ? `${baseBannerTitle} · DEPTH ${activeDepth}`
    : baseBannerTitle;

  return {
    roomTitle: isDescent
      ? `${cleanRoomTitle} [Depth ${activeDepth}]`
      : cleanRoomTitle,
    roomScope: meta?.scope || 'local',
    nodeType: activeNode?.nodeType || meta?.nodeType || 'key',
    trueExitDir: activeNode?.trueExitDir || meta?.trueExitDir,
    routeStep: activeNode?.routeStep ?? meta?.routeStep,
    routeTotal: activeNode?.routeTotal ?? meta?.routeTotal,
    loopDepth: graph.loopDepth || 0,
    loopStage: graph.loopStage || 0,
    loopMaxDepth:
      activeNode?.loopMaxDepth || graph.loopMaxDepth || getMaxAetherFogDepth(state),
    hasFogBoss: Boolean(activeNode?.hasFogBoss),
    endFeature: activeNode?.endFeature || meta?.endFeature,
    bannerTitle: cleanBannerTitle,
    mapName: mapDef?.name || 'Bog Sector',
    mapScope: mapDef?.scope || 'local',
    areaName: areaDef.name.replace(/^M0\d\s+/i, ''),
    areaScope: areaDef.scope,
    regionName: regionDef.name,
    regionScope: regionDef.scope,
    biomeName: biomeDef.name,
    biomeScope: biomeDef.scope,
    worldName: regionDef.world || areaDef.world,
  };
}

// [ORION-ANCHOR: WAYSTATION-WAYGATE-TRAVEL]
/**
 * Executes `fastTravelToWaystation` (fast travel to waystation) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function fastTravelToWaystation(
  rooms: Record<string, string[]>,
  state: OrionState,
  waystationId: string,
  ctx?: OrionCombatContext
): boolean {
  if (state.flags?.orc_raid_active) {
    const msg = 'WAYSTATION LOCKED: DEAL WITH ACTIVE ORC RAID FIRST!';
    if (ctx) ctx.say(msg);
    else {
      state.toastText = msg;
      state.toastTimer = 2.5;
    }
    soundSystem.playMenuBeep();
    return false;
  }

  const ws = WAYSTATION_REGISTRY[waystationId];
  if (!ws || !rooms[ws.room]) return false;

  const targetArea = AREA_REGISTRY[ws.areaId];
  if (targetArea?.specStatus === 'UNDEFINED') {
    const tag = targetArea.openDesignId || targetArea.docRef || 'UNDEFINED';
    const msg = `SEALED BY ÆTHER FOG · ${targetArea.name} [UNDEFINED: ${tag}]`;
    if (ctx) ctx.say(msg);
    else {
      state.toastText = msg;
      state.toastTimer = 2.8;
    }
    soundSystem.playMenuBeep();
    return false;
  }

  if (isChunkedExpanseRoom(state.room)) {
    hibernateAllActiveExpanseEnemies(state);
  }
  clearActiveShrineAnchor(state);
  resetUnclearedMiniDungeons(state, rooms);
  resetAetherFogGraph(rooms, state);

  const bogPlacement = getUnifiedBogRoomPlacement(ws.room);
  if (bogPlacement) {
    const authoredGrid =
      ROOM_REGISTRY[bogPlacement.roomCoord]?.grid ||
      ORION_TUTORIAL_ROOMS[bogPlacement.roomCoord];
    const dim = getRoomDimensions(authoredGrid);
    const unifiedPos = convertBogRoomPosToUnifiedPx(
      bogPlacement.roomCoord,
      ws.x,
      ws.y,
      dim.cols,
      dim.rows
    );
    state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.rx = bogPlacement.rx;
    state.ry = bogPlacement.ry;
    state.x = unifiedPos.x;
    state.y = unifiedPos.y;
  } else {
    const [rxStr, ryStr] = String(ws.room ?? '0,0').split(',');
    state.room = ws.room;
    state.rx = Number(rxStr) || 0;
    state.ry = Number(ryStr) || 0;
    state.x = ws.x;
    state.y = ws.y;
  }

  state.z = 0;
  state.vz = 0;
  state.vx = 0;
  state.vy = 0;
  state.glidePhase = 'idle';
  state.glideFrame = 0;
  state.glideStepIndex = 0;
  state.glideStepTimer = 0;
  state.glideInertiaVx = 0;
  state.glideInertiaVy = 0;
  state.projectiles = [];
  state.pickups = [];
  state.spawnGraceTimer = 3.0;
  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
    state.poeCompanion.hoveringObjective = false;
  }

  syncRoomHierarchyState(state);
  state.spawnAnchor = {
    areaId: state.areaId,
    room: state.room,
    x: state.x,
    y: state.y,
  };
  state.frame.integrity = state.frame.maxIntegrity || 200;
  state.frame.state = 'Operational';
  state.armor.durability = state.armor.maxDurability;
  state.shields.capacity = state.shields.maxCapacity;
  state.shields.overloaded = false;
  state.heat = 0;

  if (isChunkedExpanseRoom(state.room)) {
    updateChunkedRoomStreaming(rooms, state, true);
  } else {
    spawnRoomEnemies(rooms, state);
  }
  let pinTx = Math.floor(state.x / TILE_SIZE);
  let pinTy = Math.floor(state.y / TILE_SIZE);
  if (bogPlacement) {
    const authoredGrid =
      ROOM_REGISTRY[bogPlacement.roomCoord]?.grid ||
      ORION_TUTORIAL_ROOMS[bogPlacement.roomCoord];
    if (authoredGrid) {
      const dim = getRoomDimensions(authoredGrid);
      outer: for (let r = 0; r < authoredGrid.length; r++) {
        const c = authoredGrid[r].indexOf('A');
        if (c !== -1) {
          const hearthPx = convertBogRoomPosToUnifiedPx(
            bogPlacement.roomCoord,
            c * TILE_SIZE + 8,
            r * TILE_SIZE + 8,
            dim.cols,
            dim.rows
          );
          pinTx = Math.floor(hearthPx.x / TILE_SIZE);
          pinTy = Math.floor(hearthPx.y / TILE_SIZE);
          break outer;
        }
      }
    }
  }
  recordLitCampfirePin(
    state,
    state.room,
    bogPlacement ? bogPlacement.roomCoord : state.room,
    pinTx,
    pinTy
  );
  soundSystem.playPowerup();
  const msg = `ÆTHER WAYSTATION TRANSIT -> ${ws.name.toUpperCase()} · FRAME REPAIRED`;
  if (ctx) ctx.say(msg);
  else {
    state.toastText = msg;
    state.toastTimer = 2.8;
  }
  notifyOrionStateChange();
  return true;
}

/**
 * Executes `fastTravelViaWaygate` (fast travel via waygate) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function fastTravelViaWaygate(
  rooms: Record<string, string[]>,
  state: OrionState,
  waygateId: string,
  ctx?: OrionCombatContext
): boolean {
  const wg = WAYGATE_REGISTRY[waygateId];
  if (!wg || !rooms[wg.room]) return false;

  state.frame.integrity = state.frame.maxIntegrity || 200;
  state.frame.state = 'Operational';
  state.armor.durability = state.armor.maxDurability;
  state.shields.capacity = state.shields.maxCapacity;
  state.shields.overloaded = false;
  state.heat = 0;

  const targetArea = AREA_REGISTRY[wg.areaId];
  if (targetArea?.specStatus === 'UNDEFINED') {
    const tag = targetArea.openDesignId || targetArea.docRef || 'worlds.md §1';
    const msg = `WAYGATE SEALED · FRAME REPAIRED · ${targetArea.name} / ${wg.world.toUpperCase()} [UNDEFINED: ${tag}]`;
    if (ctx) ctx.say(msg);
    else {
      state.toastText = msg;
      state.toastTimer = 3.2;
    }
    soundSystem.playHeal();
    notifyOrionStateChange();
    return false;
  }

  clearActiveShrineAnchor(state);
  resetAetherFogGraph(rooms, state);

  const [rxStr, ryStr] = String(wg.room ?? '0,0').split(',');
  state.room = wg.room;
  state.rx = Number(rxStr) || 0;
  state.ry = Number(ryStr) || 0;
  state.x = wg.x;
  state.y = wg.y + 18;
  state.z = 0;
  state.vz = 0;
  state.vx = 0;
  state.vy = 0;
  state.glidePhase = 'idle';
  state.glideFrame = 0;
  state.glideStepIndex = 0;
  state.glideStepTimer = 0;
  state.glideInertiaVx = 0;
  state.glideInertiaVy = 0;
  state.projectiles = [];
  state.pickups = [];
  state.flickerTimer = 0.8;
  state.spawnGraceTimer = 3.0;
  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
    state.poeCompanion.hoveringObjective = false;
  }

  syncRoomHierarchyState(state);
  if (!state.discoveredWaygates?.includes(wg.id)) {
    state.discoveredWaygates = [...(state.discoveredWaygates || []), wg.id];
  }

  spawnRoomEnemies(rooms, state);
  soundSystem.playPowerup();
  const msg = `WAYGATE READS ÆTHERIC SIGNATURE -> ${wg.world.toUpperCase()} (${wg.name.toUpperCase()}) · FRAME REPAIRED`;
  if (ctx) ctx.say(msg);
  else {
    state.toastText = msg;
    state.toastTimer = 3.2;
  }
  notifyOrionStateChange();
  return true;
}

/**
 * Executes `rebootAtSpawnAnchor` (reboot at spawn anchor) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function rebootAtSpawnAnchor(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext,
  reasonToast: string,
  anchorOverride?: { areaId: string; room: string; x: number; y: number } | null,
  preserveActiveShrine: boolean = false
): void {
  state.contextMenu = null;
  if (!preserveActiveShrine) {
    clearActiveShrineAnchor(state);
  } else {
    state.lanternAnchor = null;
  }
  state.frame.integrity = state.frame.maxIntegrity || 200;
  state.frame.state = 'Operational';
  state.armor.durability = state.armor.maxDurability;
  state.shields.capacity = state.shields.maxCapacity;
  state.shields.overloaded = false;
  state.heat = 0;
  state.energy = state.maxEnergy;
  state.ammo = state.maxAmmo;
  state.isReloading = false;
  state.isFallingIntoPit = false;
  state.isBoosterDashing = false;
  state.isContinuousBoosting = false;
  state.onGround = true;
  state.vx = 0;
  state.vy = 0;
  state.glidePhase = 'idle';
  state.glideFrame = 0;
  state.glideStepIndex = 0;
  state.glideStepTimer = 0;
  state.glideInertiaVx = 0;
  state.glideInertiaVy = 0;

  const wasBorderTownRaid = Boolean(state.flags?.orc_raid_active);
  if (isChunkedExpanseRoom(state.room)) {
    hibernateAllActiveExpanseEnemies(state);
  }
  resetNonPermanentSwitchesOnDeath(state, rooms);
  resetAllDungeonsOnDeath(state, rooms);
  if (wasBorderTownRaid) {
    reasonToast = `${reasonToast} · RAID ENDED — EARNED LOOT KEPT & TOWN TORCHES RELIT`;
  }

  const defaultPos = getBogStartingClearingSpawnPx();
  const anchor = anchorOverride || state.spawnAnchor || {
    areaId: 'm00_the_bog',
    room: SUNKEN_BOG_EXPANSE_ROOM_ID,
    x: defaultPos.x,
    y: defaultPos.y,
  };

  const bogPlacement = getUnifiedBogRoomPlacement(anchor.room);
  if (bogPlacement) {
    const authoredGrid =
      ROOM_REGISTRY[bogPlacement.roomCoord]?.grid ||
      ORION_TUTORIAL_ROOMS[bogPlacement.roomCoord];
    const dim = getRoomDimensions(authoredGrid);
    const unifiedPos = convertBogRoomPosToUnifiedPx(
      bogPlacement.roomCoord,
      anchor.x,
      anchor.y,
      dim.cols,
      dim.rows
    );
    state.areaId = anchor.areaId;
    state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.rx = bogPlacement.rx;
    state.ry = bogPlacement.ry;
    state.x = unifiedPos.x;
    state.y = unifiedPos.y;
  } else {
    const [rxStr, ryStr] = String(anchor.room ?? '0,0').split(',');
    state.areaId = anchor.areaId;
    state.room = anchor.room;
    state.rx = Number(rxStr) || 0;
    state.ry = Number(ryStr) || 0;
    state.x = anchor.x;
    state.y = anchor.y;
  }

  state.z = 0;
  state.vz = 0;
  state.spawnGraceTimer = 3.0;
  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
    state.poeCompanion.hoveringObjective = false;
  }

  syncRoomHierarchyState(state);
  ctx.say(reasonToast);
  if (isChunkedExpanseRoom(state.room)) {
    updateChunkedRoomStreaming(rooms, state, true);
  } else {
    spawnRoomEnemies(rooms, state);
  }
  syncLocalAreaShrineOnMove(rooms, state, ctx);
  syncStateGates(state);
  notifyOrionStateChange();
}

function findSafeLandingNearTilePx(
  grid: string[] | undefined,
  tx: number,
  ty: number
): { x: number; y: number } {
  if (!grid || grid.length === 0) {
    return { x: tx * TILE_SIZE + 8, y: (ty + 1) * TILE_SIZE + 8 };
  }
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  const isWalkable = (c: number, r: number): boolean => {
    if (c < 0 || c >= cols || r < 0 || r >= rows) return false;
    const ch = grid[r]?.[c];
    return (
      ch === '.' ||
      ch === ',' ||
      ch === ':' ||
      ch === ';' ||
      ch === '/' ||
      ch === '^'
    );
  };
  const offsets: Array<[number, number]> = [
    [0, 1],
    [0, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
    [0, 2],
    [0, -2],
    [-2, 0],
    [2, 0],
  ];
  for (const [dx, dy] of offsets) {
    const nx = tx + dx;
    const ny = ty + dy;
    if (isWalkable(nx, ny)) {
      return { x: nx * TILE_SIZE + 8, y: ny * TILE_SIZE + 8 };
    }
  }
  return {
    x: Math.max(8, Math.min((cols - 1) * TILE_SIZE + 8, tx * TILE_SIZE + 8)),
    y: Math.max(8, Math.min((rows - 1) * TILE_SIZE + 8, (ty + 1) * TILE_SIZE + 8)),
  };
}

/**
 * Non-resting beacon transit triggered from any Campfire Waystation (`'A'`) context menu,
 * warping the pilot directly beside any permanently lit Wayfarer Lantern (`state.litLanternPins[pinKey]`)
 * without healing, venting heat, or resetting world enemies.
 */
export function travelToLitLanternFromCampfire(
  rooms: Record<string, string[]>,
  state: OrionState,
  pinKey: string,
  ctx?: OrionCombatContext
): boolean {
  if (state.flags?.orc_raid_active) {
    const msg = 'LANTERN TRANSIT LOCKED: DEAL WITH THE ACTIVE ORC RAID FIRST!';
    if (ctx) ctx.say(msg);
    else {
      state.toastText = msg;
      state.toastTimer = 2.6;
    }
    soundSystem.playMenuBeep();
    return false;
  }

  const pin = state.litLanternPins?.[pinKey];
  if (!pin) return false;
  if (!isValidWayfarerLanternTile(pin.room, pin.effectiveRoom || pin.room, pin.tx, pin.ty, rooms)) {
    delete state.litLanternPins?.[pinKey];
    return false;
  }

  // Preserve the departed Campfire as the active last-Campfire return anchor
  state.spawnAnchor = {
    areaId: state.areaId,
    room: state.room,
    x: Math.round(state.x),
    y: Math.round(state.y),
  };

  const prevRoom = state.room;
  if (isChunkedExpanseRoom(prevRoom)) {
    hibernateAllActiveExpanseEnemies(state);
  }

  if (isChunkedExpanseRoom(pin.room)) {
    const bogPlacement = getUnifiedBogRoomPlacement(pin.effectiveRoom);
    const parsed = parseCoordPair(pin.effectiveRoom);
    state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.rx = bogPlacement?.rx ?? parsed.rx;
    state.ry = bogPlacement?.ry ?? parsed.ry;
    state.x = pin.tx * TILE_SIZE + 8;
    state.y = pin.ty * TILE_SIZE + 8;
    // Stream chunks around the target lantern first so terrain tiles are populated for safe landing placement
    updateChunkedRoomStreaming(rooms, state, true);
    const landing = findSafeLandingNearTilePx(rooms[state.room], pin.tx, pin.ty);
    state.x = landing.x;
    state.y = landing.y;
  } else {
    if (!rooms[pin.room] && ORION_TUTORIAL_ROOMS[pin.room]) {
      rooms[pin.room] = [...ORION_TUTORIAL_ROOMS[pin.room]];
    }
    const parsed = parseCoordPair(pin.room);
    state.room = pin.room;
    state.rx = parsed.rx;
    state.ry = parsed.ry;
    const landing = findSafeLandingNearTilePx(rooms[pin.room], pin.tx, pin.ty);
    state.x = landing.x;
    state.y = landing.y;
  }

  state.z = 0;
  state.vz = 0;
  state.vx = 0;
  state.vy = 0;
  state.glidePhase = 'idle';
  state.glideFrame = 0;
  state.glideStepIndex = 0;
  state.glideStepTimer = 0;
  state.glideInertiaVx = 0;
  state.glideInertiaVy = 0;
  state.projectiles = [];
  state.contextMenu = null;
  state.flickerTimer = 0.45;
  state.spawnGraceTimer = 2.0;
  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
    state.poeCompanion.hoveringObjective = false;
  }

  syncRoomHierarchyState(state);
  if (isChunkedExpanseRoom(state.room)) {
    updateChunkedRoomStreaming(rooms, state, true);
  } else if (prevRoom !== state.room) {
    spawnRoomEnemies(rooms, state);
  }
  syncLocalAreaShrineOnMove(rooms, state, ctx);
  soundSystem.playPowerup();
  const msg = `LANTERN BEACON TRANSIT -> ${pin.label.toUpperCase()}`;
  if (ctx) ctx.say(msg);
  else {
    state.toastText = msg;
    state.toastTimer = 2.8;
  }
  notifyOrionStateChange();
  return true;
}

/**
 * Non-resting return warp triggered from any lit Wayfarer Lantern (`'L'`), returning the pilot cleanly to
 * the last Campfire Waystation visited (`state.spawnAnchor`) without healing, venting heat, or resetting world enemies.
 */
export function returnToLastCampfireViaLantern(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx?: OrionCombatContext
): boolean {
  if (state.flags?.orc_raid_active) {
    const msg = 'LANTERN RETURN BLOCKED: DEAL WITH THE ACTIVE ORC RAID FIRST!';
    if (ctx) ctx.say(msg);
    else {
      state.toastText = msg;
      state.toastTimer = 2.6;
    }
    soundSystem.playMenuBeep();
    return false;
  }

  const prevRoom = state.room;
  if (isChunkedExpanseRoom(prevRoom)) {
    hibernateAllActiveExpanseEnemies(state);
  }
  clearActiveShrineAnchor(state);

  const defaultPos = getBogStartingClearingSpawnPx();
  const anchor = state.spawnAnchor || {
    areaId: 'm00_the_bog',
    room: SUNKEN_BOG_EXPANSE_ROOM_ID,
    x: defaultPos.x,
    y: defaultPos.y,
  };

  const bogPlacement = getUnifiedBogRoomPlacement(anchor.room);
  if (bogPlacement) {
    const authoredGrid =
      ROOM_REGISTRY[bogPlacement.roomCoord]?.grid ||
      ORION_TUTORIAL_ROOMS[bogPlacement.roomCoord];
    const dim = getRoomDimensions(authoredGrid);
    const unifiedPos = convertBogRoomPosToUnifiedPx(
      bogPlacement.roomCoord,
      anchor.x,
      anchor.y,
      dim.cols,
      dim.rows
    );
    state.areaId = anchor.areaId;
    state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.rx = bogPlacement.rx;
    state.ry = bogPlacement.ry;
    state.x = unifiedPos.x;
    state.y = unifiedPos.y;
  } else {
    if (!rooms[anchor.room] && ORION_TUTORIAL_ROOMS[anchor.room]) {
      rooms[anchor.room] = [...ORION_TUTORIAL_ROOMS[anchor.room]];
    }
    const [rxStr, ryStr] = String(anchor.room ?? '0,0').split(',');
    state.areaId = anchor.areaId;
    state.room = anchor.room;
    state.rx = Number(rxStr) || 0;
    state.ry = Number(ryStr) || 0;
    state.x = anchor.x;
    state.y = anchor.y;
  }

  state.z = 0;
  state.vz = 0;
  state.vx = 0;
  state.vy = 0;
  state.glidePhase = 'idle';
  state.glideFrame = 0;
  state.glideStepIndex = 0;
  state.glideStepTimer = 0;
  state.glideInertiaVx = 0;
  state.glideInertiaVy = 0;
  state.projectiles = [];
  state.contextMenu = null;
  state.flickerTimer = 0.45;
  state.spawnGraceTimer = 2.0;
  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
    state.poeCompanion.hoveringObjective = false;
  }

  syncRoomHierarchyState(state);
  if (isChunkedExpanseRoom(state.room)) {
    updateChunkedRoomStreaming(rooms, state, true);
  } else if (prevRoom !== state.room) {
    spawnRoomEnemies(rooms, state);
  }
  syncLocalAreaShrineOnMove(rooms, state, ctx);
  soundSystem.playPowerup();
  const destInfo = getRoomWorldInfo(state);
  const destName =
    getAreaDefinition(state.areaId)?.waystation?.name ||
    destInfo.roomTitle ||
    'Last Campfire';
  const msg = `LANTERN BEACON RETURN -> ${destName.toUpperCase()}`;
  if (ctx) ctx.say(msg);
  else {
    state.toastText = msg;
    state.toastTimer = 2.8;
  }
  notifyOrionStateChange();
  return true;
}

/**
 * Executes `handleWorldRoomTransition` (handle world room transition) in `worldTransitions.ts`. Mutates `state: OrionState`.
 */
export function handleWorldRoomTransition(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext
): void {
  // On the Unified Bog Grid, walking South out of '3,0' (South Bog Gate) transitions directly into '4,0' (Border Town North Gate),
  // and walking West out of '2,2' (Flooded Cathedral Courtyard) transitions directly into '5,0' (Cathedral Main Floor East doorway).
  if (isChunkedExpanseRoom(state.room)) {
    const gatePlacement = getUnifiedBogRoomPlacement('3,0');
    const isExitingGateSouth = gatePlacement
      ? state.x >= gatePlacement.startCx * CHUNK_W_PX + 24 &&
        state.x < (gatePlacement.startCx + gatePlacement.chunksW) * CHUNK_W_PX - 24 &&
        state.y >= (gatePlacement.startCy + gatePlacement.chunksH) * CHUNK_H_PX - 18 &&
        state.y < (gatePlacement.startCy + gatePlacement.chunksH) * CHUNK_H_PX + 24
      : false;

    if (!state.flags?.orc_raid_active && isExitingGateSouth) {
      hibernateAllActiveExpanseEnemies(state);
      if (!rooms['4,0'] && ORION_TUTORIAL_ROOMS['4,0']) {
        rooms['4,0'] = [...ORION_TUTORIAL_ROOMS['4,0']];
      }
      const graph = ensureAetherFogGraph(state);
      state.room = '4,0';
      state.rx = 4;
      state.ry = 0;
      state.x = 20 * TILE_SIZE;
      state.y = 22;
      state.z = 0;
      state.vz = 0;
      if (state.poeCompanion) {
        state.poeCompanion.x = state.x - 10;
        state.poeCompanion.y = state.y - 10;
        state.poeCompanion.hoveringObjective = false;
      }
      state.projectiles = [];
      state.pickups = [];
      state.enemies = [];
      graph.activeNodeId = '4,0';
      graph.loopStage = 0;
      graph.loopDepth = 0;
      syncRoomHierarchyState(state);
      spawnRoomEnemies(rooms, state);
      syncLocalAreaShrineOnMove(rooms, state, ctx);
      soundSystem.playSelect();
      notifyOrionStateChange();
      return;
    }

    // Walking West through the Cathedral Archway on the western edge of '2,2' (Flooded Cathedral Courtyard)
    // transitions directly into '5,0' (Cathedral Main Floor, East doorway)!
    const courtyardPlacement = getUnifiedBogRoomPlacement('2,2');
    const courtyardWestMinX = courtyardPlacement ? courtyardPlacement.startCx * CHUNK_W_PX : -9999;
    const courtyardWestX = courtyardWestMinX + 20;
    if (
      courtyardPlacement &&
      state.x >= courtyardWestMinX - 16 &&
      state.x <= courtyardWestX &&
      state.y >= courtyardPlacement.startCy * CHUNK_H_PX + 32 &&
      state.y < (courtyardPlacement.startCy + courtyardPlacement.chunksH) * CHUNK_H_PX - 32
    ) {
      hibernateAllActiveExpanseEnemies(state);
      if (!rooms['5,0'] && ORION_TUTORIAL_ROOMS['5,0']) {
        rooms['5,0'] = [...ORION_TUTORIAL_ROOMS['5,0']];
      }
      const cathDim = getRoomDimensions(rooms['5,0']);
      const cathEastDoor = getRoomDoorwayCenterPx(rooms['5,0'], 'E');
      const graph = ensureAetherFogGraph(state);
      state.room = '5,0';
      state.rx = 5;
      state.ry = 0;
      state.x = Math.max(24, cathDim.widthPx - 24);
      state.y = cathEastDoor.y;
      state.z = 0;
      state.vz = 0;
      if (state.poeCompanion) {
        state.poeCompanion.x = state.x - 10;
        state.poeCompanion.y = state.y - 10;
        state.poeCompanion.hoveringObjective = false;
      }
      state.projectiles = [];
      state.pickups = [];
      state.enemies = [];
      graph.activeNodeId = '5,0';
      graph.loopStage = 0;
      graph.loopDepth = 0;
      syncRoomHierarchyState(state);
      spawnRoomEnemies(rooms, state);
      syncLocalAreaShrineOnMove(rooms, state, ctx);
      soundSystem.playSelect();
      notifyOrionStateChange();
      return;
    }
  }

  const { widthPx: roomW, heightPx: roomH } = getRoomDimensions(rooms[state.room]);

  // Border Town ('4,0') has TWO northern gates on row 0:
  // - Northwest Gate (cols 4..7, x < 12 * TILE_SIZE) leads directly to the Cathedral ('5,0')
  // - North Gate (cols 18..21, x >= 12 * TILE_SIZE) is the primary entrance to/from the Bog ('3,0')
  if (state.room === '4,0' && state.y < 0 && state.x < 12 * TILE_SIZE) {
    if (!rooms['5,0'] && ORION_TUTORIAL_ROOMS['5,0']) {
      rooms['5,0'] = [...ORION_TUTORIAL_ROOMS['5,0']];
    }
    const cathDim = getRoomDimensions(rooms['5,0']);
    const cathSouthDoor = getRoomDoorwayCenterPx(rooms['5,0'], 'S');
    const graph = ensureAetherFogGraph(state);
    state.room = '5,0';
    state.rx = 5;
    state.ry = 0;
    state.x = cathSouthDoor.x;
    state.y = Math.max(24, cathDim.heightPx - 26);
    state.z = 0;
    state.vz = 0;
    if (state.poeCompanion) {
      state.poeCompanion.x = state.x - 10;
      state.poeCompanion.y = state.y - 10;
      state.poeCompanion.hoveringObjective = false;
    }
    state.projectiles = [];
    state.pickups = [];
    state.enemies = [];
    graph.activeNodeId = '5,0';
    graph.loopStage = 0;
    graph.loopDepth = 0;
    syncRoomHierarchyState(state);
    spawnRoomEnemies(rooms, state);
    syncLocalAreaShrineOnMove(rooms, state, ctx);
    soundSystem.playSelect();
    notifyOrionStateChange();
    return;
  }

  // Border Town ('4,0') has a single fortified South Prison Gate (cols 18..21, row 28 portcullis -> row 29 exit)
  // leading directly into 2-Floor Albion Prison ('prison_f1_r1'), gated by defeating the East Ravine Orc War Chief
  // ('first_orc_party_cleared') and barred during active Orc raids.
  if (state.room === '4,0' && state.y >= roomH) {
    const prisonUnlocked =
      !state.flags?.orc_raid_active &&
      Boolean(
        state.flags?.first_orc_party_cleared ||
          state.unlockedGates?.['1,0'] ||
          state.unlockedGates?.['4,0'] ||
          state.bypassProgressionGates
      );
    if (!prisonUnlocked) {
      state.y = 26 * TILE_SIZE;
      soundSystem.playMenuBeep();
      const msg = state.flags?.orc_raid_active
        ? 'SOUTH PRISON PORTCULLIS BARRED — REPEL THE ACTIVE ORC RAID FIRST!'
        : 'ALBION PRISON SEALED — DEFEAT THE ORC WAR CHIEF IN EAST RAVINE [1,0] TO UNSEAL THE PRISON GATE!';
      if (ctx) ctx.say(msg);
      else {
        state.toastText = msg;
        state.toastTimer = 3.2;
      }
      notifyOrionStateChange();
      return;
    }

    if (!rooms['prison_f1_r1'] && ORION_TUTORIAL_ROOMS['prison_f1_r1']) {
      rooms['prison_f1_r1'] = [...ORION_TUTORIAL_ROOMS['prison_f1_r1']];
    }
    const graph = ensureAetherFogGraph(state);
    state.flags = state.flags || {};
    const prisonEntry = ensureDungeonProgress(state, 'dng_albion_prison');
    prisonEntry.surfaceReturnRoom = '4,0';
    prisonEntry.currentFloor = 1;
    state.flags.dungeon_surface_return_room = '4,0';
    state.flags.dng_active_id = 'dng_albion_prison';
    state.flags.dng_floor_dng_albion_prison = 1;
    const prisonNorthDoor = getRoomDoorwayCenterPx(rooms['prison_f1_r1'], 'N');
    state.room = 'prison_f1_r1';
    state.rx = 11;
    state.ry = 1;
    state.x = prisonNorthDoor.x;
    state.y = 22;
    state.z = 0;
    state.vz = 0;
    if (state.poeCompanion) {
      state.poeCompanion.x = state.x - 10;
      state.poeCompanion.y = state.y - 10;
      state.poeCompanion.hoveringObjective = false;
    }
    state.projectiles = [];
    state.pickups = [];
    state.enemies = [];
    graph.activeNodeId = 'prison_f1_r1';
    graph.loopStage = 0;
    graph.loopDepth = 0;
    syncRoomHierarchyState(state);
    spawnRoomEnemies(rooms, state);
    syncLocalAreaShrineOnMove(rooms, state, ctx);
    soundSystem.playSelect();
    notifyOrionStateChange();
    return;
  }

  if (
    state.x >= roomW ||
    state.x < 0 ||
    state.y < 0 ||
    state.y >= roomH
  ) {
    if (isChunkedExpanseRoom(state.room)) {
      hibernateAllActiveExpanseEnemies(state);
      state.flags = state.flags || {};
      state.flags.__last_expanse_exit_x = Math.max(
        20,
        Math.min(roomW - 20, state.x)
      );
      state.flags.__last_expanse_exit_y = Math.max(
        20,
        Math.min(roomH - 20, state.y)
      );
      const graph = ensureAetherFogGraph(state);
      graph.activeNodeId = SUNKEN_BOG_EXPANSE_ROOM_ID;
    }
    if (state.x >= roomW) {
      transitionViaAetherDoor(rooms, state, 'E', ctx);
    } else if (state.x < 0) {
      transitionViaAetherDoor(rooms, state, 'W', ctx);
    } else if (state.y < 0) {
      transitionViaAetherDoor(rooms, state, 'N', ctx);
    } else if (state.y >= roomH) {
      transitionViaAetherDoor(rooms, state, 'S', ctx);
    }
  }
}
