/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  CHUNK_COLS,
  CHUNK_ROWS,
  computeChunkFogMetrics,
  convertBogRoomPosToUnifiedPx,
  getEffectiveRoomCoord,
  getRoomDimensions,
  getUnifiedBogRoomPlacement,
  isChunkedExpanseRoom,
  SUNKEN_BOG_EXPANSE_ROOM_ID,
  TILE_SIZE,
} from '../../constants';
import { parseBogDungeonRoomCoord } from '../../database/world/overworld/topology';
import { OrionBossReturnFlame, OrionCombatContext, OrionState } from '../../types';
import { notifyOrionStateChange } from '../stateStore';
import {
  getBedivereOverworldAnchorTiles,
  getBogMiniDungeonComplexSpecs,
  updateChunkedRoomStreaming,
} from './chunkStreamingSystem';
import {
  ensureDungeonProgress,
  resolveCanonicalDungeonSurfaceCoord,
} from './dungeonProgressSystem';
import { ORION_ROOM_METADATA, ORION_TUTORIAL_ROOMS } from './roomLoader';
import { syncLocalAreaShrineOnMove } from './shrineSystem';
import { ensureAetherFogGraph, syncRoomHierarchyState } from './worldTransitions';

const WALKABLE_FLAME_TILES = new Set<string>([
  '.',
  ':',
  ';',
  ',',
  '=',
  '_',
  '-',
  'B',
  'o',
  's',
  'K',
  'W',
]);

/**
 * Finds the nearest walkable floor pixel center `(x, y)` inside `[minTx..maxTx, minTy..maxTy]`
 * starting from the geometric center `(centerTx, centerTy)`.
 */
function findNearestWalkableCenterPx(
  grid: string[] | undefined,
  centerTx: number,
  centerTy: number,
  minTx: number,
  maxTx: number,
  minTy: number,
  maxTy: number
): { x: number; y: number } {
  if (!grid || grid.length === 0) {
    return { x: centerTx * TILE_SIZE + 8, y: centerTy * TILE_SIZE + 8 };
  }
  const maxRadius = Math.max(maxTx - minTx, maxTy - minTy, 8);
  for (let r = 0; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const tx = centerTx + dx;
        const ty = centerTy + dy;
        if (tx < minTx || tx > maxTx || ty < minTy || ty > maxTy) continue;
        const ch = grid[ty]?.[tx];
        if (ch && WALKABLE_FLAME_TILES.has(ch)) {
          return { x: tx * TILE_SIZE + 8, y: ty * TILE_SIZE + 8 };
        }
      }
    }
  }
  return { x: centerTx * TILE_SIZE + 8, y: centerTy * TILE_SIZE + 8 };
}

/**
 * Finds a safe walkable landing spot beside an exterior Wayfarer Lantern (`'L'`) in a room grid,
 * or falls back to the room's walkable center.
 */
export function findExteriorDoorLandingPx(
  rooms: Record<string, string[]>,
  destCoord: string,
  preferSide?: 'W' | 'S' | 'N' | 'E'
): { exitRoom: string; exitX: number; exitY: number } {
  const bogPlacement = getUnifiedBogRoomPlacement(destCoord);
  if (bogPlacement) {
    const expanseGrid = rooms[SUNKEN_BOG_EXPANSE_ROOM_ID];
    const minTx = bogPlacement.startCx * CHUNK_COLS + 1;
    const maxTx = (bogPlacement.startCx + bogPlacement.chunksW) * CHUNK_COLS - 2;
    const minTy = bogPlacement.startCy * CHUNK_ROWS + 1;
    const maxTy = (bogPlacement.startCy + bogPlacement.chunksH) * CHUNK_ROWS - 2;
    if (expanseGrid) {
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (expanseGrid[ty]?.[tx] === 'L') {
            const safe = findNearestWalkableCenterPx(
              expanseGrid,
              tx,
              ty,
              minTx,
              maxTx,
              minTy,
              maxTy
            );
            return {
              exitRoom: SUNKEN_BOG_EXPANSE_ROOM_ID,
              exitX: safe.x,
              exitY: safe.y,
            };
          }
        }
      }
    }
    const center = convertBogRoomPosToUnifiedPx(destCoord, 128, 96, 16, 12);
    return {
      exitRoom: SUNKEN_BOG_EXPANSE_ROOM_ID,
      exitX: center.x,
      exitY: center.y,
    };
  }

  const destGrid = rooms[destCoord] || ORION_TUTORIAL_ROOMS[destCoord];
  const dims = getRoomDimensions(destGrid);
  if (destGrid) {
    // Prefer landing right next to the outside Wayfarer Lantern ('L') marking the dungeon doorway
    const lanternCandidates: Array<{ tx: number; ty: number }> = [];
    for (let ty = 1; ty < dims.rows - 1; ty++) {
      for (let tx = 1; tx < dims.cols - 1; tx++) {
        if (destGrid[ty]?.[tx] === 'L') {
          lanternCandidates.push({ tx, ty });
        }
      }
    }
    if (lanternCandidates.length > 0) {
      let chosen = lanternCandidates[0];
      if (preferSide === 'W') {
        chosen = lanternCandidates.reduce((best, cur) => (cur.tx < best.tx ? cur : best), chosen);
      } else if (preferSide === 'S') {
        chosen = lanternCandidates.reduce((best, cur) => (cur.ty > best.ty ? cur : best), chosen);
      } else if (preferSide === 'N') {
        chosen = lanternCandidates.reduce((best, cur) => (cur.ty < best.ty ? cur : best), chosen);
      } else if (preferSide === 'E') {
        chosen = lanternCandidates.reduce((best, cur) => (cur.tx > best.tx ? cur : best), chosen);
      }
      const safe = findNearestWalkableCenterPx(
        destGrid,
        chosen.tx,
        chosen.ty,
        1,
        dims.cols - 2,
        1,
        dims.rows - 2
      );
      return { exitRoom: destCoord, exitX: safe.x, exitY: safe.y };
    }
    const safeCenter = findNearestWalkableCenterPx(
      destGrid,
      Math.floor(dims.cols / 2),
      Math.floor(dims.rows / 2),
      1,
      dims.cols - 2,
      1,
      dims.rows - 2
    );
    return { exitRoom: destCoord, exitX: safeCenter.x, exitY: safeCenter.y };
  }

  return {
    exitRoom: destCoord,
    exitX: Math.round(dims.widthPx / 2),
    exitY: Math.round(dims.heightPx / 2),
  };
}

/**
 * Spawns an animated blue-flame "Return to Entrance" beacon centered in the defeated boss's arena.
 * Covers all boss encounters: walled Bog Mini-Dungeons & Relic Knights, Spoke Keeps, multi-floor
 * Dungeons & Descents, Lady of the Lake (`2,1`), and Deep-Fog Dungeons. Mutates `state: OrionState`.
 */
export function spawnBossReturnFlame(
  rooms: Record<string, string[]>,
  state: OrionState,
  options?: {
    arenaRoomCoord?: string;
    bossLabel?: string;
    isDeepFogDungeon?: boolean;
    chunkCx?: number;
    chunkCy?: number;
  }
): OrionBossReturnFlame | null {
  const effectiveRoom = options?.arenaRoomCoord || getEffectiveRoomCoord(state);
  const roomGrid = rooms[state.room] || ORION_TUTORIAL_ROOMS[state.room];

  // 0. Isolated Repeatable Sir Bedivere Instance ('bedivere_instance'):
  // Ignite blue Return-to-Entrance campfire at exact tile (16, 18) directly beside hidden Reliquary V (17, 18)
  if (state.room === 'bedivere_instance' || effectiveRoom === 'bedivere_instance') {
    const { conduit } = getBedivereOverworldAnchorTiles();
    const flame: OrionBossReturnFlame = {
      room: 'bedivere_instance',
      effectiveRoom: 'bedivere_instance',
      x: 16 * TILE_SIZE + 8,
      y: 18 * TILE_SIZE + 8,
      exitRoom: SUNKEN_BOG_EXPANSE_ROOM_ID,
      exitX: conduit.gx * TILE_SIZE + 8,
      exitY: (conduit.gy - 1) * TILE_SIZE + 8,
      exitLabel: 'Bedivere Clearing (@ Conduit)',
      bossLabel: options?.bossLabel || 'Sir Bedivere',
      spawnedAt: state.t || 0,
    };
    state.bossReturnFlames = state.bossReturnFlames || {};
    state.bossReturnFlames['bedivere_instance'] = flame;
    notifyOrionStateChange();
    return flame;
  }

  // 1. Walled Bog Expanse Mini-Dungeon Complexes (Percival, Tristan, Bors, First Orc Party)
  if (isChunkedExpanseRoom(state.room) && !options?.isDeepFogDungeon) {
    const complex = getBogMiniDungeonComplexSpecs().find(
      (c) => c.bossRoomCoord === effectiveRoom || c.roomCoords.includes(effectiveRoom)
    );
    if (complex) {
      const bossPlacement = getUnifiedBogRoomPlacement(complex.bossRoomCoord);
      const minTx = bossPlacement
        ? bossPlacement.startCx * CHUNK_COLS + 1
        : Math.max(1, Math.floor(state.x / TILE_SIZE) - 6);
      const maxTx = bossPlacement
        ? (bossPlacement.startCx + bossPlacement.chunksW) * CHUNK_COLS - 2
        : Math.floor(state.x / TILE_SIZE) + 6;
      const minTy = bossPlacement
        ? bossPlacement.startCy * CHUNK_ROWS + 1
        : Math.max(1, Math.floor(state.y / TILE_SIZE) - 5);
      const maxTy = bossPlacement
        ? (bossPlacement.startCy + bossPlacement.chunksH) * CHUNK_ROWS - 2
        : Math.floor(state.y / TILE_SIZE) + 5;
      let centerTx = Math.floor((minTx + maxTx) / 2);
      let centerTy = Math.floor((minTy + maxTy) / 2);
      if (bossPlacement) {
        const rawBossGrid = ORION_TUTORIAL_ROOMS[complex.bossRoomCoord];
        const blockCols = bossPlacement.chunksW * CHUNK_COLS;
        const blockRows = bossPlacement.chunksH * CHUNK_ROWS;
        const rawRows = rawBossGrid?.length ?? blockRows;
        const rawCols = rawBossGrid
          ? Math.max(1, ...rawBossGrid.map((r) => (r ? r.length : 0)))
          : blockCols;
        const offsetCol = Math.max(0, Math.floor((blockCols - rawCols) / 2));
        const offsetRow = Math.max(0, Math.floor((blockRows - rawRows) / 2));
        centerTx = bossPlacement.startCx * CHUNK_COLS + offsetCol + Math.floor(rawCols / 2);
        centerTy = bossPlacement.startCy * CHUNK_ROWS + offsetRow + Math.floor(rawRows / 2);
      }
      const centerPx = findNearestWalkableCenterPx(
        roomGrid,
        centerTx,
        centerTy,
        minTx,
        maxTx,
        minTy,
        maxTy
      );

      // Place exit right outside the entrance gate beside its paired outside Lantern
      const exitX =
        complex.entryDir === 'N'
          ? (complex.gateSpanStart + 1) * TILE_SIZE
          : (complex.gateFixedCoord - 1) * TILE_SIZE + 8;
      const exitY =
        complex.entryDir === 'N'
          ? (complex.gateFixedCoord - 1) * TILE_SIZE + 8
          : (complex.gateSpanStart + 1) * TILE_SIZE;

      const flame: OrionBossReturnFlame = {
        room: SUNKEN_BOG_EXPANSE_ROOM_ID,
        effectiveRoom: complex.bossRoomCoord,
        x: centerPx.x,
        y: centerPx.y,
        exitRoom: SUNKEN_BOG_EXPANSE_ROOM_ID,
        exitX,
        exitY,
        exitLabel: `${complex.title} Entrance`,
        bossLabel: options?.bossLabel || complex.title,
        spawnedAt: state.t || 0,
      };
      state.bossReturnFlames = state.bossReturnFlames || {};
      state.bossReturnFlames[complex.bossRoomCoord] = flame;
      notifyOrionStateChange();
      return flame;
    }
  }

  // 2. Deep-Fog Dungeon Chunk Bosses
  if (isChunkedExpanseRoom(state.room) && options?.isDeepFogDungeon) {
    const metrics = computeChunkFogMetrics(state, options?.chunkCx, options?.chunkCy);
    const minTx = metrics.cx * CHUNK_COLS + 1;
    const maxTx = (metrics.cx + 1) * CHUNK_COLS - 2;
    const minTy = metrics.cy * CHUNK_ROWS + 1;
    const maxTy = (metrics.cy + 1) * CHUNK_ROWS - 2;
    const centerPx = findNearestWalkableCenterPx(
      roomGrid,
      Math.floor((minTx + maxTx) / 2),
      Math.floor((minTy + maxTy) / 2),
      minTx,
      maxTx,
      minTy,
      maxTy
    );
    const outsideGateTx = Math.max(1, metrics.cx * CHUNK_COLS - 1);
    const outsideGateTy = metrics.cy * CHUNK_ROWS + Math.floor(CHUNK_ROWS / 2);
    const exitPx = findNearestWalkableCenterPx(
      roomGrid,
      outsideGateTx,
      outsideGateTy,
      Math.max(1, outsideGateTx - 2),
      outsideGateTx + 1,
      Math.max(1, outsideGateTy - 2),
      outsideGateTy + 2
    );
    const flameKey = `deep_fog:${metrics.chunkKey}`;
    const flame: OrionBossReturnFlame = {
      room: SUNKEN_BOG_EXPANSE_ROOM_ID,
      effectiveRoom: flameKey,
      x: centerPx.x,
      y: centerPx.y,
      exitRoom: SUNKEN_BOG_EXPANSE_ROOM_ID,
      exitX: exitPx.x,
      exitY: exitPx.y,
      exitLabel: 'Deep-Fog Sanctum Entrance',
      bossLabel: options?.bossLabel || 'Deep-Fog Sanctum Guardian',
      spawnedAt: state.t || 0,
    };
    state.bossReturnFlames = state.bossReturnFlames || {};
    state.bossReturnFlames[flameKey] = flame;
    notifyOrionStateChange();
    return flame;
  }

  // 3. Multi-Floor Dungeons & Escalating Descents (`dng_undercroft`, `dng_looping`, `dng_albion_prison`, `dng_linear`, `dng_roundhouse`)
  const dngCell = parseBogDungeonRoomCoord(state.room) || parseBogDungeonRoomCoord(effectiveRoom);
  if (dngCell) {
    const dims = getRoomDimensions(roomGrid);
    const centerPx = findNearestWalkableCenterPx(
      roomGrid,
      Math.floor(dims.cols / 2),
      Math.floor(dims.rows / 2),
      1,
      dims.cols - 2,
      1,
      dims.rows - 2
    );
    const entry = ensureDungeonProgress(state, dngCell.dungeonId);
    const surfaceCoord = resolveCanonicalDungeonSurfaceCoord(
      dngCell.dungeonId,
      entry.surfaceReturnRoom || dngCell.surfaceRoomCoord
    );
    const preferSide =
      dngCell.dungeonId === 'dng_undercroft'
        ? 'W'
        : dngCell.dungeonId === 'dng_albion_prison'
          ? 'S'
          : undefined;
    const landing = findExteriorDoorLandingPx(rooms, surfaceCoord, preferSide);
    const flame: OrionBossReturnFlame = {
      room: state.room,
      effectiveRoom: state.room,
      x: centerPx.x,
      y: centerPx.y,
      exitRoom: landing.exitRoom,
      exitX: landing.exitX,
      exitY: landing.exitY,
      exitLabel: `${dngCell.dungeonName} Entrance [${surfaceCoord}]`,
      bossLabel: options?.bossLabel || `${dngCell.dungeonName} B${dngCell.floor}F Guardian`,
      spawnedAt: state.t || 0,
    };
    state.bossReturnFlames = state.bossReturnFlames || {};
    state.bossReturnFlames[state.room] = flame;
    notifyOrionStateChange();
    return flame;
  }

  // 4. Lady of the Lake Boss Arena (`2,1`) -> Outside Cathedral Undercroft Entrance (`5,0`)
  if (state.room === '2,1' || effectiveRoom === '2,1') {
    const dims = getRoomDimensions(roomGrid);
    const centerPx = findNearestWalkableCenterPx(
      roomGrid,
      Math.floor(dims.cols / 2),
      Math.floor(dims.rows / 2),
      1,
      dims.cols - 2,
      1,
      dims.rows - 2
    );
    const landing = findExteriorDoorLandingPx(rooms, '5,0', 'W');
    const flame: OrionBossReturnFlame = {
      room: '2,1',
      effectiveRoom: '2,1',
      x: centerPx.x,
      y: centerPx.y,
      exitRoom: landing.exitRoom,
      exitX: landing.exitX,
      exitY: landing.exitY,
      exitLabel: 'Cathedral Undercroft Entrance [5,0]',
      bossLabel: options?.bossLabel || 'Lady of the Lake',
      spawnedAt: state.t || 0,
    };
    state.bossReturnFlames = state.bossReturnFlames || {};
    state.bossReturnFlames['2,1'] = flame;
    notifyOrionStateChange();
    return flame;
  }

  // 5. Standalone Spoke Keeps & Discrete Mini-Dungeons (`8,-1`, `8,1`, `8,2`, `9,-1`, `2,-1`, etc.)
  const miniSpec =
    ORION_ROOM_METADATA[state.room]?.miniDungeonSpec ||
    ORION_ROOM_METADATA[effectiveRoom]?.miniDungeonSpec;
  if (miniSpec) {
    const dims = getRoomDimensions(roomGrid);
    const centerPx = findNearestWalkableCenterPx(
      roomGrid,
      Math.floor(dims.cols / 2),
      Math.floor(dims.rows / 2),
      1,
      dims.cols - 2,
      1,
      dims.rows - 2
    );
    const entryCoord = miniSpec.entryCoord || '8,0';
    const landing = findExteriorDoorLandingPx(rooms, entryCoord);
    const flame: OrionBossReturnFlame = {
      room: state.room,
      effectiveRoom,
      x: centerPx.x,
      y: centerPx.y,
      exitRoom: landing.exitRoom,
      exitX: landing.exitX,
      exitY: landing.exitY,
      exitLabel: `${miniSpec.title || 'Sanctum'} Entrance [${entryCoord}]`,
      bossLabel: options?.bossLabel || miniSpec.title || 'Sanctum Guardian',
      spawnedAt: state.t || 0,
    };
    state.bossReturnFlames = state.bossReturnFlames || {};
    state.bossReturnFlames[state.room] = flame;
    notifyOrionStateChange();
    return flame;
  }

  return null;
}

export {
  BOSS_ARENA_ROOM_COORDS,
  findNearbyBossReturnFlame,
  getVisibleBossReturnFlames,
  isBossArenaLootHidden,
  resolveBossArenaFlameKeyAtTile,
} from './bossFlameQueries';

/**
 * Warps the pilot via an active boss-defeat blue flame to just outside the dungeon or mini-dungeon entrance door.
 * Preserves combat resources (no free heal outside Campfires). Mutates `state: OrionState`.
 */
export function returnToEntranceViaBossFlame(
  rooms: Record<string, string[]>,
  state: OrionState,
  flame: OrionBossReturnFlame,
  ctx: OrionCombatContext,
  spawnRoomEnemiesFn: (rooms: Record<string, string[]>, state: OrionState) => void
): boolean {
  const destRoom = flame.exitRoom;
  if (!isChunkedExpanseRoom(destRoom) && !rooms[destRoom] && ORION_TUTORIAL_ROOMS[destRoom]) {
    rooms[destRoom] = [...ORION_TUTORIAL_ROOMS[destRoom]];
  }

  state.room = destRoom;
  state.x = flame.exitX;
  state.y = flame.exitY;
  state.z = 0;
  state.vz = 0;
  state.vx = 0;
  state.vy = 0;
  state.projectiles = [];
  state.pickups = [];
  state.lockedTargetId = null;
  state.contextMenu = null;
  state.promptText = null;
  state.dismissedPromptKey = null;
  state.camX = undefined;
  state.camY = undefined;
  state.camRoomId = undefined;

  if (!isChunkedExpanseRoom(destRoom) && destRoom.includes(',')) {
    const [rxStr, ryStr] = destRoom.split(',');
    state.rx = Number(rxStr) || 0;
    state.ry = Number(ryStr) || 0;
  }

  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
    state.poeCompanion.z = 8;
  }

  const graph = ensureAetherFogGraph(state);
  graph.activeNodeId = destRoom;
  graph.loopStage = 0;
  graph.loopDepth = 0;

  syncRoomHierarchyState(state);
  if (isChunkedExpanseRoom(destRoom)) {
    updateChunkedRoomStreaming(rooms, state, true);
  } else {
    spawnRoomEnemiesFn(rooms, state);
  }
  syncLocalAreaShrineOnMove(rooms, state);
  ctx.spawnParticles(state.x, state.y, 10, 14, '#38bdf8');
  soundSystem.playPowerup();
  ctx.say(`RETURNED TO ${flame.exitLabel.toUpperCase()}.`);
  notifyOrionStateChange();
  return true;
}
