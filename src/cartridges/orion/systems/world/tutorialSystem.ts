/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  CHUNK_COLS,
  CHUNK_ROWS,
  convertBogRoomPosToUnifiedPx,
  DIR_VECTORS,
  getBogStartingClearingSpawnPx,
  getEffectiveRoomCoord,
  getRoomDimensions,
  getUnifiedBogRoomPlacement,
  isCheatModeActive,
  TILE_SIZE,
} from '../../constants';
import {
  isArmorBlueprintUnlocked,
  unlockArmorBlueprint,
} from '../../database/equipment/exterior_armor_harmonics';
import {
  getWeaponDefinition,
  WEAPON_REGISTRY,
} from '../../database/equipment/weapons';
import { isCyclopeanVendorRoleId } from '../../database/enemies/belldor/cyclopse_vendor_sprites';
import { ARMOR_BLUEPRINTS } from '../../database/items/blueprints';
import {
  countBrokenSovereignSeals,
  countRecoveredBogKnightRelics,
  hasAllFourSovereignSeals,
} from '../../database/items/quest/belldor/atlas_relics_and_seals';
import {
  ACTION_MODIFICATION_CATALOG,
  CANONICAL_HARDWARE_CATALOG,
  findHardwareItemByNameOrId,
  GEMSTONE_CATALOG,
  getActiveLegendaryEngineHooks,
  LOOTED_WEAPON_COMPONENT_POOL,
  refundInventoryGem,
  resolveFrameDamageWithLegendaryHooks,
  unlockEquipmentItem,
  unlockLevel2SecondaryWeapon,
} from '../../database/progression';
import {
  getAreaDefinition,
  getBiomeDefinition,
  getTileDefinition,
  WAYGATE_REGISTRY,
} from '../../database/world';
import { OrionCombatContext, OrionState } from '../../types';
import { spawnEnemyByType, spawnRoomEnemies } from '../entitySystem';
import {
  addOrionInventoryItem,
  notifyOrionStateChange,
  saveOrionGame,
  setOrionFlag,
  syncStateGates,
} from '../playerSystem';
import {
  advanceVendorRestockEpoch,
  isOrionVendorModalId,
  ORION_VENDOR_PROFILES,
  resolveVendorModalIdForNpc,
} from '../vendorEconomySystem';
import { isLanternTileLit } from '../../database/world/global/biomes/general/tiles/poe_lantern';
import { isShrineTileActive } from '../../database/world/global/biomes/general/tiles/poe_shrine';
import {
  ORION_CACHE_DEFINITIONS,
  ORION_TUTORIAL_ROOMS,
} from './roomLoader';
import {
  evaluateCathedralDoorStatus,
  isRoomCacheLooted,
  markRoomCacheLooted,
  resolveContextualEquipmentDrop,
} from './worldPersistence';
import {
  ensureAetherFogGraph,
  fastTravelViaWaygate,
  rebootAtSpawnAnchor,
  resetAetherFogGraph,
  returnToLastCampfireViaLantern,
  syncRoomHierarchyState,
} from './worldTransitions';
import {
  clearActiveShrineAnchor,
  hasPoeCompanionActive,
  syncLocalAreaShrineOnMove,
} from './shrineSystem';
import {
  getDungeonMapSpec,
  isBogSunkenCryptDungeonRoom,
  parseBogDungeonRoomCoord,
} from '../../database/world/overworld/topology';
import {
  computeChunkFogMetrics,
  fastTravelFromDeepDungeonToSafeSpot,
  getBogMiniDungeonComplexSpecs,
  hibernateAllActiveExpanseEnemies,
  isChunkedExpanseRoom,
  SUNKEN_BOG_EXPANSE_ROOM_ID,
  updateChunkedRoomStreaming,
} from './chunkStreamingSystem';

function hasPoeCompanionForLantern(state: OrionState): boolean {
  return hasPoeCompanionActive(state);
}

/**
 * Extensible hook for future inspection-quality feats that grant greater rewards or deeper insights
 * upon first-time inspection of an object type. Returns null until inspection feats are authored.
 */
export function evaluateInspectionFeatBonus(
  _state: OrionState,
  _targetType: string
): string | null {
  return null;
}

function filterContextMenuInspectOption(
  state: OrionState,
  targetType: string,
  options: Array<{ id: string; label: string }>
): Array<{ id: string; label: string }> {
  if (state.inspectedObjects?.[targetType]) {
    return options.filter((opt) => opt.id !== 'inspect');
  }
  return options;
}

/**
 * Permanently lowers local phase barriers ('%') in the active room and chunk, unbars any local
 * mechanism gates, or reveals a hidden cache alcove so every switch has a tangible local effect.
 */
function activateLocalRoomSwitchMechanisms(
  rooms: Record<string, string[]>,
  state: OrionState,
  effectiveRoom: string,
  sx: number,
  sy: number
): { loweredBarriers: boolean; unbarredGate: boolean; revealedCache: boolean } {
  state.flags = state.flags || {};
  state.flags[`desync_lock:${state.room}`] = true;
  state.flags[`desync_lock:${effectiveRoom}`] = true;

  const roomData = rooms[state.room];
  let loweredBarriers = false;
  let unbarredGate = false;
  let revealedCache = false;

  if (isChunkedExpanseRoom(state.room)) {
    const cx = Math.floor(sx / 10);
    const cy = Math.floor(sy / 9);
    state.flags[`desync_lock:chunk:${cx},${cy}`] = true;
    const placement = getUnifiedBogRoomPlacement(effectiveRoom);
    if (placement) {
      for (let dy = 0; dy < placement.chunksH; dy++) {
        for (let dx = 0; dx < placement.chunksW; dx++) {
          state.flags[`desync_lock:chunk:${placement.startCx + dx},${placement.startCy + dy}`] =
            true;
        }
      }
    }
    if (roomData) {
      const minX = placement ? placement.startCx * 10 : cx * 10;
      const maxX = placement ? (placement.startCx + placement.chunksW) * 10 : (cx + 1) * 10;
      const minY = placement ? placement.startCy * 9 : cy * 9;
      const maxY = placement ? (placement.startCy + placement.chunksH) * 9 : (cy + 1) * 9;
      for (let ry = minY; ry < maxY && ry < roomData.length; ry++) {
        const row = roomData[ry];
        if (!row) continue;
        for (let rx = minX; rx < maxX && rx < row.length; rx++) {
          if (row[rx] === '%') {
            loweredBarriers = true;
          }
        }
      }
    }
  } else if (roomData) {
    for (const row of roomData) {
      if (row.includes('%')) {
        loweredBarriers = true;
        break;
      }
    }
  }

  const protectedGateRooms = new Set(['3,0', '1,0', '8,0']);
  const dngInfo =
    parseBogDungeonRoomCoord(effectiveRoom) || parseBogDungeonRoomCoord(state.room);
  if (
    roomData &&
    !isChunkedExpanseRoom(state.room) &&
    !protectedGateRooms.has(effectiveRoom) &&
    !dngInfo?.requiredGateFlag
  ) {
    if (roomData.some((r) => r.includes('G'))) {
      rooms[state.room] = roomData.map((r) => r.replace(/G/g, ':'));
      state.unlockedGates[effectiveRoom] = true;
      state.unlockedGates[state.room] = true;
      unbarredGate = true;
    }
  }

  const cacheRevealKey = `switch_cache_revealed:${effectiveRoom}:${sx},${sy}`;
  if (!loweredBarriers && !unbarredGate && roomData && !state.flags[cacheRevealKey]) {
    let hasNearbyCache = false;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const ch = roomData[sy + dy]?.[sx + dx];
        if (ch === 'C' || ch === 'V') {
          hasNearbyCache = true;
          break;
        }
      }
    }
    if (!hasNearbyCache) {
      const candidateOffsets = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [2, 0],
        [-2, 0],
      ];
      for (const [ox, oy] of candidateOffsets) {
        const tx = sx + ox;
        const ty = sy + oy;
        const row = roomData[ty];
        if (row && (row[tx] === '.' || row[tx] === ':' || row[tx] === ';')) {
          const chars = row.split('');
          chars[tx] = 'C';
          roomData[ty] = chars.join('');
          state.flags[cacheRevealKey] = true;
          revealedCache = true;
          break;
        }
      }
    }
  }

  return { loweredBarriers, unbarredGate, revealedCache };
}

/**
 * Clears room clear flags, gate unlocks, and multi-floor puzzle flags for multi-floor dungeon rooms.
 * When `preserveLootedCaches` is `true` (e.g. on player death), opened treasure chests remain looted while switches, doors, and enemies reset.
 */
export function resetBogSunkenCryptDungeonProgress(
  state: OrionState,
  rooms?: Record<string, string[]>,
  options?: { preserveLootedCaches?: boolean }
): void {
  const preserveLootedCaches = Boolean(options?.preserveLootedCaches);
  if (state.clearedRooms) {
    for (const key of Object.keys(state.clearedRooms)) {
      if (key.startsWith('dng_')) {
        delete state.clearedRooms[key];
      }
    }
  }
  if (state.lootedCaches) {
    for (const key of Object.keys(state.lootedCaches)) {
      if (preserveLootedCaches) {
        if (key.startsWith('switch:dng_')) {
          delete state.lootedCaches[key];
        }
      } else if (key.startsWith('dng_') || key.includes(':dng_')) {
        delete state.lootedCaches[key];
      }
    }
  }
  if (state.unlockedGates) {
    for (const key of Object.keys(state.unlockedGates)) {
      if (key.startsWith('dng_')) {
        delete state.unlockedGates[key];
      }
    }
  }
  if (state.flags) {
    delete state.flags.dng_loop_f4_boss_key;
    delete state.flags.dng_loop_f2_room_unlocked;
    delete state.flags.dng_loop_f3_puzzle_solved;
    delete state.flags.dng_f3_sw_1;
    delete state.flags.dng_f3_sw_2;
    delete state.flags.dng_f3_sw_3;
    for (const flagKey of Object.keys(state.flags)) {
      if (
        flagKey.startsWith('desync_lock:dng_') ||
        flagKey.startsWith('switch_cache_revealed:dng_')
      ) {
        delete state.flags[flagKey];
      }
    }
  }
  if (rooms) {
    for (const key of Object.keys(ORION_TUTORIAL_ROOMS)) {
      if (key.startsWith('dng_')) {
        rooms[key] = [...ORION_TUTORIAL_ROOMS[key]];
      }
    }
  }
}

/**
 * Enters or transitions to a specific dungeon room coordinate across Looping (`dng_looping`), Linear (`dng_linear`), or Roundhouse (`dng_roundhouse`) dungeons.
 * Preserves floor progress when traversing two-way floor conduits (`resetFloors = false`), and resets floors on a fresh dive or `Depth + 1` (`resetFloors = true`).
 */
export function enterDungeonRoomByCoord(
  rooms: Record<string, string[]>,
  state: OrionState,
  targetRoomCoord: string,
  depthCycle: number,
  resetFloors: boolean,
  ctx?: OrionCombatContext
): boolean {
  if (isChunkedExpanseRoom(state.room)) {
    hibernateAllActiveExpanseEnemies(state);
  }
  state.flags = state.flags || {};
  const dngCell = parseBogDungeonRoomCoord(targetRoomCoord);
  const dungeonId = dngCell?.dungeonId || 'dng_looping';
  const targetFloor = dngCell?.floor || 1;
  const clampedDepth = Math.max(1, Math.round(depthCycle));

  state.flags.dng_active_id = dungeonId;
  state.flags[`dng_depth_${dungeonId}`] = clampedDepth;
  state.flags[`dng_floor_${dungeonId}`] = targetFloor;
  state.flags.bog_dungeon_loop = clampedDepth;
  const currentEff = getEffectiveRoomCoord(state);
  if (!isBogSunkenCryptDungeonRoom(currentEff)) {
    state.flags.dungeon_surface_return_room = currentEff;
  }
  state.flags.bog_dungeon_floor = targetFloor;
  const prevMaxLoop = Number(state.flags.bog_dungeon_max_loop || 1);
  if (clampedDepth > prevMaxLoop) {
    state.flags.bog_dungeon_max_loop = clampedDepth;
  }

  if (resetFloors) {
    resetBogSunkenCryptDungeonProgress(state, rooms);
  }

  if (!rooms[targetRoomCoord] && ORION_TUTORIAL_ROOMS[targetRoomCoord]) {
    rooms[targetRoomCoord] = [...ORION_TUTORIAL_ROOMS[targetRoomCoord]];
  }

  state.frame.integrity = state.frame.maxIntegrity || 200;
  state.frame.state = 'Operational';
  state.armor.durability = state.armor.maxDurability;
  state.shields.capacity = state.shields.maxCapacity;
  state.shields.overloaded = false;
  state.heat = 0;

  state.room = targetRoomCoord;
  state.rx = 10 + targetFloor;
  state.ry = (dngCell?.floorRow || 0) + 1;
  state.x = 88;
  state.y = 88;
  state.z = 0;
  state.vz = 0;
  state.vx = 0;
  state.vy = 0;
  state.projectiles = [];
  state.pickups = [];
  state.enemies = [];
  state.flickerTimer = 0.55;
  state.spawnGraceTimer = 2.5;
  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
    state.poeCompanion.hoveringObjective = false;
  }

  syncRoomHierarchyState(state);
  spawnRoomEnemies(rooms, state);
  syncLocalAreaShrineOnMove(rooms, state, ctx);
  soundSystem.playPowerup();

  const dngSpec = getDungeonMapSpec(dungeonId);
  const floorDef = dngSpec.floors.find((f) => f.floor === targetFloor);
  const floorTitle = floorDef?.title.toUpperCase() || `B${targetFloor}F`;
  const msg =
    resetFloors && clampedDepth > 1
      ? `DUNGEON DEPTH ${clampedDepth} ENGAGED -> ${dngSpec.name.toUpperCase()} · ${floorTitle}`
      : `${dngSpec.name.toUpperCase()} -> ${floorTitle} · ROOM [${(dngCell?.cellLabel || '1').toUpperCase()}] [DEPTH ${clampedDepth}]`;
  if (ctx) {
    ctx.say(msg);
  } else {
    state.toastText = msg;
    state.toastTimer = 3.0;
  }
  notifyOrionStateChange();
  return true;
}

/**
 * Extracts the pilot from the Sunken Bog Crypts Looping Dungeon back to the surface conduit they entered from (defaulting to `'3,2'`).
 */
export function extractFromBogSunkenCryptToCampfire(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx?: OrionCombatContext
): boolean {
  const returnCoord = String(state.flags?.dungeon_surface_return_room || '3,2');
  const placement = getUnifiedBogRoomPlacement(returnCoord);
  const targetGrid = ORION_TUTORIAL_ROOMS[returnCoord] || rooms[returnCoord];
  const { cols, rows, widthPx, heightPx } = getRoomDimensions(targetGrid);
  const localX = Math.round((widthPx || 160) * 0.5);
  const localY = Math.round((heightPx || 144) * 0.5);
  const unifiedPos = convertBogRoomPosToUnifiedPx(returnCoord, localX, localY, cols, rows);

  state.frame.integrity = state.frame.maxIntegrity || 200;
  state.frame.state = 'Operational';
  state.armor.durability = state.armor.maxDurability;
  state.shields.capacity = state.shields.maxCapacity;
  state.shields.overloaded = false;
  state.heat = 0;

  if (placement) {
    state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.rx = placement.rx;
    state.ry = placement.ry;
    state.x = unifiedPos.x;
    state.y = unifiedPos.y;
  } else {
    const [rxStr, ryStr] = returnCoord.split(',');
    state.room = returnCoord;
    state.rx = Number(rxStr) || 3;
    state.ry = Number(ryStr) || 2;
    state.x = localX;
    state.y = localY;
  }
  state.z = 0;
  state.vz = 0;
  state.vx = 0;
  state.vy = 0;
  state.projectiles = [];
  state.pickups = [];
  state.enemies = [];
  state.flickerTimer = 0.5;
  state.spawnGraceTimer = 3.0;
  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
    state.poeCompanion.hoveringObjective = false;
  }

  clearActiveShrineAnchor(state);
  syncRoomHierarchyState(state);
  if (isChunkedExpanseRoom(state.room)) {
    updateChunkedRoomStreaming(rooms, state, true);
  } else {
    spawnRoomEnemies(rooms, state);
  }
  soundSystem.playPowerup();
  const loopCycle = Math.max(1, Number(state.flags?.bog_dungeon_loop || 1));
  const msg = `EXTRACTED VIA CONDUIT -> [${returnCoord}] (DEPTH ${loopCycle} SPOILS SECURED)`;
  if (ctx) {
    ctx.say(msg);
  } else {
    state.toastText = msg;
    state.toastTimer = 3.0;
  }
  notifyOrionStateChange();
  return true;
}

// ─── ENVIRONMENTAL HAZARDS, ORC RAIDS, TRIALS & INTERACTIVE PROMPTS ──────────

let corrosionParticleTimer = 0;

/**
 * Executes `updateEnvironmentalHazards` (update environmental hazards) in `tutorialSystem.ts`. Mutates `state: OrionState`.
 */
export function updateEnvironmentalHazards(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): void {
  const roomData = rooms[state.room];
  if (!roomData) return;

  const biome = getBiomeDefinition(state.biomeId);
  const loopDepth = state.fogGraph?.loopDepth || 0;
  const isBiomeCorrosive = Boolean(biome.tileRules?.corrosiveWater);
  const baseCorrosionRate = biome.tileRules?.corrosiveDamagePerSec ?? 5.0;
  const corrosionRate = baseCorrosionRate * (1 + loopDepth * 0.25);

  corrosionParticleTimer -= dt;
  let spawnedCorrosionParticle = false;

  if (isBiomeCorrosive && state.z <= 0 && !state.isFallingIntoPit) {
    const ptx = Math.floor(state.x / TILE_SIZE);
    const pty = Math.floor(state.y / TILE_SIZE);
    const pChar = roomData[pty]?.[ptx] || '.';
    const pTile = getTileDefinition(pChar, state.biomeId);

    if (pTile.isCorrosive) {
      if (state.armor.durability > 0) {
        state.armor.durability = Math.max(0, state.armor.durability - corrosionRate * dt);
        if (corrosionParticleTimer <= 0) {
          ctx.spawnParticles(state.x, state.y, 4, 2, '#84cc16', 'CORROSION');
          spawnedCorrosionParticle = true;
        }
      } else if (state.frame.integrity > 0) {
        const activeHooks = getActiveLegendaryEngineHooks(state);
        const isInHitFrames =
          state.activeSkillSlot !== null &&
          (state.skillTellTimer || 0) <= 0 &&
          (state.skillActionTimer || 0) > 0;
        const dotTick = corrosionRate * 0.45 * dt;
        const nextHp = resolveFrameDamageWithLegendaryHooks(
          state.frame.integrity,
          dotTick,
          true,
          isInHitFrames,
          0.8,
          activeHooks
        );
        state.frame.integrity = nextHp;
        if (corrosionParticleTimer <= 0) {
          ctx.spawnParticles(
            state.x,
            state.y,
            4,
            2,
            activeHooks.has('PREVENT_LETHAL_DOT') && nextHp === 1 ? '#fde047' : '#84cc16',
            activeHooks.has('PREVENT_LETHAL_DOT') && nextHp === 1
              ? 'AVALON IMMORTALITY (1 HP)'
              : 'MIRE DECAY'
          );
          spawnedCorrosionParticle = true;
        }
      }
    }
  }

  if (isBiomeCorrosive) {
    for (const e of state.enemies) {
      if (e.z > 2 || e.isFlying) continue;
      if (
        e.type === 'bog_wurm' ||
        e.type === 'bog_wurm_queen' ||
        e.type === 'bog_wurm_hivelord' ||
        e.type === 'lady_of_the_lake'
      ) {
        continue;
      }

      const etx = Math.floor(e.x / TILE_SIZE);
      const ety = Math.floor(e.y / TILE_SIZE);
      const eChar = roomData[ety]?.[etx] || '.';
      const eTile = getTileDefinition(eChar, state.biomeId);

      if (eTile.isCorrosive && e.armor.durability > 0) {
        e.armor.durability = Math.max(0, e.armor.durability - (corrosionRate + 1.5) * dt);
        if (corrosionParticleTimer <= 0) {
          ctx.spawnParticles(e.x, e.y, 4, 2, '#a3e635', 'ARMOR CORRODED');
          spawnedCorrosionParticle = true;
        }
      }
    }
  }

  if (spawnedCorrosionParticle) {
    corrosionParticleTimer = 0.75;
  }
}

/**
 * Executes `awakenLadyOfTheLake` (awaken lady of the lake) in `tutorialSystem.ts`. Mutates `state: OrionState`.
 */
export function awakenLadyOfTheLake(state: OrionState, ctx?: OrionCombatContext): boolean {
  state.flags = state.flags || {};
  const effRoom = getEffectiveRoomCoord(state);
  if (effRoom !== '2,1' && state.room !== '2,1') {
    return false;
  }
  const existing = state.enemies.some((e) => e.type === 'lady_of_the_lake');
  if (existing || state.clearedRooms?.['2,1:lady_of_the_lake']) return false;

  const relicCount = countRecoveredBogKnightRelics(state.inventorySlots, state.flags);
  if (relicCount < 3 && !state.bypassProgressionGates) {
    const hasChalice =
      Boolean(state.flags.bog_relic_boss_1 || state.flags.mini_dng_percival_cleared) ||
      state.inventorySlots.some((s) => s.itemId === 'bedivere_relic_chalice' && s.count > 0);
    const hasSpur =
      Boolean(state.flags.bog_relic_boss_2 || state.flags.mini_dng_tristan_cleared) ||
      state.inventorySlots.some((s) => s.itemId === 'bedivere_relic_spur' && s.count > 0);
    const hasDew =
      Boolean(state.flags.bog_relic_boss_3 || state.flags.mini_dng_bors_cleared) ||
      state.inventorySlots.some((s) => s.itemId === 'bedivere_relic_dew' && s.count > 0);
    const missing: string[] = [];
    if (!hasChalice) missing.push('[-1,2] SIR PERCIVAL (GRAIL CHALICE)');
    if (!hasSpur) missing.push('[1,2] SIR TRISTAN (SPUR OF CAMLANN)');
    if (!hasDew) missing.push('[2,-2] SIR BORS (AVALON DEW)');
    const missingText = missing.length > 0 ? ` · REMAINING: ${missing.join(', ')}` : '';
    const msg = `THE LAKE SHRINE HAS THREE RECESSES (${relicCount}/3 BOG KNIGHT RELICS RECOVERED)${missingText}`;
    soundSystem.playMenuBeep();
    if (ctx) {
      ctx.say(msg);
    } else {
      state.toastText = msg;
      state.toastTimer = 3.5;
    }
    notifyOrionStateChange();
    return true;
  }

  // Spawn Lady of the Lake in the deep water just north of the 6x4 dry center island (320, 168 in the 640x480 arena)
  const { widthPx, heightPx } = getRoomDimensions(ORION_TUTORIAL_ROOMS['2,1']);
  const spawnX = Math.round((widthPx || 640) * 0.5);
  const spawnY = Math.round((heightPx || 480) * 0.34);
  spawnEnemyByType(state, 'lady_of_the_lake', spawnX, spawnY);

  soundSystem.playPowerup();
  const msg =
    'THE THREE BOG KNIGHT RELICS RESONATE ON THE ISLAND SHRINE — THE LADY OF THE LAKE RISES FROM THE SURROUNDING WATERS!';
  if (ctx) {
    ctx.say(msg);
  } else {
    state.toastText = msg;
    state.toastTimer = 3.4;
  }
  notifyOrionStateChange();
  return true;
}

/**
 * Executes `checkWorldInteractivePrompt` (check world interactive prompt) in `tutorialSystem.ts`.
 */
export function checkWorldInteractivePrompt(
  rooms: Record<string, string[]>,
  state: OrionState
): void {
  state.flags = state.flags || {};
  if (state.contextMenu) {
    state.promptText = null;
    return;
  }

  const tx = Math.floor(state.x / TILE_SIZE);
  const ty = Math.floor(state.y / TILE_SIZE);

  const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
  const ax = Math.floor((state.x + dirInfo.dx * 12) / TILE_SIZE);
  const ay = Math.floor((state.y + dirInfo.dy * 12) / TILE_SIZE);

  const roomData = rooms[state.room];
  if (!roomData) {
    state.promptText = null;
    return;
  }

  const currentTile = roomData[ty]?.[tx] || '.';
  const facingTile = roomData[ay]?.[ax] || '.';
  const effectiveRoom = getEffectiveRoomCoord(state);

  const nearScout = currentTile === 'S' || facingTile === 'S';
  const scoutKey = `scout:${effectiveRoom}`;
  if (
    !nearScout &&
    state.lootedCaches[scoutKey] &&
    state.flags.bedivere_ring_choice === 'pending'
  ) {
    state.flags.bedivere_ring_choice = 'left';
    notifyOrionStateChange();
  }

  let candidateKey: string | null = null;
  let candidateText: string | null = null;
  const isFacingTargetTile = (ch: string) => facingTile === ch;
  let candidateWx: number = state.x;
  let candidateWy: number = state.y;

  const nearbyPoe = state.enemies.find(
    (e) => e.type === 'bog_poe' && Math.hypot(e.x - state.x, e.y - state.y) < 26
  );
  const nearbyCalmNpc = state.enemies.find(
    (e) =>
      e.type === 'town_npc' &&
      e.npcDisposition !== 'feral' &&
      Math.hypot(e.x - state.x, e.y - state.y) < 24
  );

  if (nearbyPoe) {
    candidateKey = `${effectiveRoom}:poe:${state.flags.poe_state || 'unmet'}`;
    candidateText = '[A] SPEAK';
    candidateWx = nearbyPoe.x;
    candidateWy = nearbyPoe.y;
  } else if (facingTile === 'L' || currentTile === 'L') {
    const lTx = isFacingTargetTile('L') ? ax : tx;
    const lTy = isFacingTargetTile('L') ? ay : ty;
    candidateWx = lTx * TILE_SIZE + 8;
    candidateWy = lTy * TILE_SIZE + 8;
    const isLit = isLanternTileLit(state, lTx, lTy, effectiveRoom);
    const hasPoe = hasPoeCompanionForLantern(state);
    candidateKey = `${effectiveRoom}:lantern:${lTx},${lTy}:${isLit ? 'lit' : 'unlit'}:${hasPoe ? 'poe' : 'nopoe'}`;
    if (isLit) {
      candidateText = '[A] LANTERN (RETURN)';
    } else if (hasPoe) {
      candidateText = '[A] LIGHT LANTERN';
    } else {
      candidateText = '[A] EXAMINE LANTERN';
    }
  } else if (facingTile === 'H' || currentTile === 'H') {
    const hTx = isFacingTargetTile('H') ? ax : tx;
    const hTy = isFacingTargetTile('H') ? ay : ty;
    candidateWx = hTx * TILE_SIZE + 8;
    candidateWy = hTy * TILE_SIZE + 8;
    const isActive = isShrineTileActive(state, hTx, hTy, effectiveRoom);
    candidateKey = `${effectiveRoom}:shrine:${hTx},${hTy}:${isActive ? 'active' : 'dormant'}`;
    candidateText = isActive ? '[A] ACTIVE SHRINE' : '[A] DORMANT SHRINE';
  } else if (nearbyCalmNpc) {
    candidateKey = `${effectiveRoom}:npc:${nearbyCalmNpc.id}`;
    const npcVendorId = resolveVendorModalIdForNpc(
      nearbyCalmNpc.npcRoleId,
      nearbyCalmNpc.isLoyalist
    );
    if (npcVendorId) {
      candidateText = `[A] ${ORION_VENDOR_PROFILES[npcVendorId].shortTitle}`;
    } else {
      candidateText = '[A] SPEAK';
    }
    candidateWx = nearbyCalmNpc.x;
    candidateWy = nearbyCalmNpc.y;
  } else if ((currentTile === 'D' || facingTile === 'D') && state.room === '-4,0') {
    const dTx = isFacingTargetTile('D') ? ax : tx;
    const dTy = isFacingTargetTile('D') ? ay : ty;
    candidateWx = dTx * TILE_SIZE + 8;
    candidateWy = dTy * TILE_SIZE + 8;
    candidateKey = `${state.room}:D`;
    candidateText = '[A] RETURN TO WORLD';
  } else if (currentTile === 'A' || facingTile === 'A') {
    const aTx = isFacingTargetTile('A') ? ax : tx;
    const aTy = isFacingTargetTile('A') ? ay : ty;
    candidateWx = aTx * TILE_SIZE + 8;
    candidateWy = aTy * TILE_SIZE + 8;
    const isFirstLit = Boolean(state.flags.first_campfire_lit);
    candidateKey = `${effectiveRoom}:A:${isFirstLit ? 'lit' : 'unlit'}`;
    if (effectiveRoom === '0,0' && !isFirstLit) {
      candidateText = '[A] KINDLE HEARTH';
    } else {
      candidateText = '[A] REST';
    }
  } else if (currentTile === 'Q' || facingTile === 'Q') {
    const qTx = isFacingTargetTile('Q') ? ax : tx;
    const qTy = isFacingTargetTile('Q') ? ay : ty;
    candidateWx = qTx * TILE_SIZE + 8;
    candidateWy = qTy * TILE_SIZE + 8;
    candidateKey = `${effectiveRoom}:Q`;
    const dngInfo = parseBogDungeonRoomCoord(effectiveRoom);
    if (effectiveRoom === '3,2' || effectiveRoom === '4,2') {
      candidateText =
        effectiveRoom === '4,2' ? '[A] CRYPT DUNGEON CONDUIT' : '[A] DUNGEON CONDUIT';
    } else if (dngInfo) {
      if (dngInfo.isFinalRoom) {
        candidateText = '[A] DEPTH / EXTRACT CONDUIT';
      } else if (dngInfo.descendTargetCoord && dngInfo.ascendTargetCoord) {
        candidateText = '[A] FLOOR CONDUIT (UP / DOWN)';
      } else if (dngInfo.descendTargetCoord) {
        candidateText = `[A] DESCEND TO B${dngInfo.floor + 1}F`;
      } else if (dngInfo.ascendTargetCoord) {
        const upFloor = parseBogDungeonRoomCoord(dngInfo.ascendTargetCoord)?.floor || dngInfo.floor - 1;
        candidateText = `[A] ASCEND TO B${upFloor}F`;
      } else {
        candidateText = '[A] EXTRACT CONDUIT';
      }
    } else {
      candidateText = '[A] WAYGATE';
    }
  } else if (nearScout) {
    const sTx = isFacingTargetTile('S') ? ax : tx;
    const sTy = isFacingTargetTile('S') ? ay : ty;
    candidateWx = sTx * TILE_SIZE + 8;
    candidateWy = sTy * TILE_SIZE + 8;
    candidateKey = `${effectiveRoom}:${scoutKey}:${state.flags.bedivere_ring_choice || 'none'}`;
    if (!state.lootedCaches[scoutKey]) {
      candidateText = '[A] EXAMINE';
    } else if (
      !state.flags.bedivere_ring_choice ||
      state.flags.bedivere_ring_choice === 'pending'
    ) {
      candidateText = '[A] EXAMINE RING';
    } else {
      candidateText = null;
    }
  } else if (
    facingTile === 'C' ||
    facingTile === 'V' ||
    currentTile === 'C' ||
    currentTile === 'V'
  ) {
    const isFacingCache = facingTile === 'C' || facingTile === 'V';
    const cx = isFacingCache ? ax : tx;
    const cy = isFacingCache ? ay : ty;
    candidateWx = cx * TILE_SIZE + 8;
    candidateWy = cy * TILE_SIZE + 8;
    const tileChar = isFacingCache ? facingTile : currentTile;
    const isChest = tileChar === 'V';
    const looted = isRoomCacheLooted(state, cx, cy);
    candidateKey = `${state.room}:cache:${cx},${cy}:${looted ? 'empty' : 'full'}`;
    if (!looted) {
      candidateText = isChest ? '[A] OPEN' : '[A] SEARCH';
    } else {
      candidateText = null;
    }
  } else if (facingTile === '1' || facingTile === '2' || facingTile === '3') {
    candidateWx = ax * TILE_SIZE + 8;
    candidateWy = ay * TILE_SIZE + 8;
    if (state.room === '-4,0') {
      candidateKey = `cheat_term:${facingTile}`;
      candidateText =
        facingTile === '1'
          ? `[A] TERMINAL 1: CHEAT MODE (${state.bypassProgressionGates ? 'ON' : 'OFF'})`
          : facingTile === '2'
            ? '[A] TERMINAL 2: UNLOCK ARMORY'
            : '[A] TERMINAL 3: GRANT GEMS & SCRAP';
    } else {
      const switchKey = `switch:${effectiveRoom}:${facingTile}`;
      candidateKey = switchKey;
      candidateText = state.lootedCaches[switchKey] ? null : '[A] PULL LEVER';
    }
  } else if (facingTile === '!' || currentTile === '!') {
    const lx = facingTile === '!' ? ax : tx;
    const ly = facingTile === '!' ? ay : ty;
    candidateWx = lx * TILE_SIZE + 8;
    candidateWy = ly * TILE_SIZE + 8;
    if (state.room === '-4,0') {
      candidateKey = 'cheat_term:warp';
      candidateText = '[A] TERMINAL 4: WARP';
    } else if (effectiveRoom === '2,1' || state.room === '2,1') {
      if (
        !state.clearedRooms?.['2,1:lady_of_the_lake'] &&
        !state.enemies.some((e) => e.type === 'lady_of_the_lake')
      ) {
        const relicCount = countRecoveredBogKnightRelics(state.inventorySlots, state.flags);
        candidateKey = `2,1:lake_shrine:${relicCount}`;
        candidateText =
          relicCount >= 3 || state.bypassProgressionGates
            ? '[A] OFFER RELICS (SUMMON LADY OF THE LAKE)'
            : `[A] EXAMINE LAKE SHRINE (${relicCount}/3 RELICS)`;
      }
    } else {
      const toggleKey = `switch:${state.room}:toggle:${lx},${ly}`;
      candidateKey = `${toggleKey}:${state.lootedCaches[toggleKey] ? 'on' : 'off'}`;
      candidateText = state.lootedCaches[toggleKey] ? null : '[A] PULL LEVER';
    }
  } else if (facingTile === 'G' || currentTile === 'G') {
    const gTx = isFacingTargetTile('G') ? ax : tx;
    const gTy = isFacingTargetTile('G') ? ay : ty;
    candidateWx = gTx * TILE_SIZE + 8;
    candidateWy = gTy * TILE_SIZE + 8;
    if (isChunkedExpanseRoom(state.room)) {
      const matchedSpec = getBogMiniDungeonComplexSpecs().find(
        (spec) =>
          gTx >= spec.vestibuleMinGx &&
          gTx <= spec.vestibuleMaxGx + 2 &&
          gTy >= spec.vestibuleMinGy &&
          gTy <= spec.vestibuleMaxGy + 2
      );
      if (matchedSpec) {
        const isInside =
          matchedSpec.entryDir === 'N'
            ? ty > matchedSpec.gateFixedCoord
            : tx > matchedSpec.gateFixedCoord;
        candidateKey = `vestibule:${matchedSpec.complexId}:${isInside ? 'in' : 'out'}`;
        candidateText = isInside ? matchedSpec.sealedPrompt : matchedSpec.enterPrompt;
      } else {
        const orcArena = getUnifiedBogRoomPlacement('1,0');
        if (
          orcArena &&
          gTx >= orcArena.startCx * CHUNK_COLS &&
          gTx < (orcArena.startCx + orcArena.chunksW) * CHUNK_COLS &&
          gTy >= orcArena.startCy * CHUNK_ROWS &&
          gTy <= orcArena.startCy * CHUNK_ROWS + 2
        ) {
          candidateKey = 'vestibule:orc_ravine_north_gate';
          candidateText = 'DEFEAT ORC PARTY TO UNBAR';
        }
      }
    }
    if (!candidateKey) {
      if (effectiveRoom === 'cath_d1' || state.room === 'cath_d1') {
        const isCleared = Boolean(
          state.flags?.mini_dng_cathedral_cleared || state.unlockedGates?.['cath_boss']
        );
        if (!isCleared) {
          const isInside = tx < gTx;
          candidateKey = `cath_d1:vestibule:${isInside ? 'sealed' : 'enter'}`;
          candidateText = isInside
            ? 'SEALED UNTIL GRAIL KNIGHTS DEFEATED'
            : '[A] ENTER CATHEDRAL SANCTUM';
        }
      } else if (effectiveRoom === 'wcath_d1' || state.room === 'wcath_d1') {
        const hasAllRelics = countRecoveredBogKnightRelics(state.inventorySlots, state.flags) >= 3;
        const isCleared = Boolean(
          state.flags?.mini_dng_west_cathedral_cleared || state.unlockedGates?.['2,1']
        );
        if (!isCleared) {
          const isInside = ty > gTy;
          candidateKey = `wcath_d1:vestibule:${isInside && hasAllRelics ? 'sealed' : 'enter'}`;
          candidateText =
            isInside && hasAllRelics
              ? 'SEALED UNTIL LADY OF THE LAKE DEFEATED'
              : '[A] CROSS SUB-VAULT VESTIBULE';
        }
      } else if (state.flags.orc_raid_active) {
        candidateKey = `${effectiveRoom}:gate:raid`;
        candidateText = 'GATE BARRED';
      } else if (!state.unlockedGates[effectiveRoom] && !state.unlockedGates[state.room]) {
        candidateKey = `${effectiveRoom}:gate`;
        const hasKey = state.inventorySlots.some((s) => s.itemId === 'rusted_gate_key');
        const poeResolved = Boolean(state.flags.bog_exit_revealed);
        candidateText = hasKey || poeResolved ? '[A] UNSEAL GATE' : '[A] EXAMINE GATE';
      }
    }
  } else if (facingTile === 'M' || currentTile === 'M') {
    const mTx = isFacingTargetTile('M') ? ax : tx;
    const mTy = isFacingTargetTile('M') ? ay : ty;
    candidateWx = mTx * TILE_SIZE + 8;
    candidateWy = mTy * TILE_SIZE + 8;
    if (effectiveRoom === '3,2' || effectiveRoom === '4,2') {
      candidateKey = `${effectiveRoom}:dungeon_vestibule_door`;
      candidateText =
        effectiveRoom === '4,2'
          ? '[A] ENTER CRYPT DUNGEON VESTIBULE'
          : '[A] ENTER DUNGEON VESTIBULE';
    } else if (effectiveRoom === '2,2' && isChunkedExpanseRoom(state.room)) {
      candidateKey = '2,2:cathedral_north_nave_door';
      candidateText = '[A] ENTER CATHEDRAL NAVE';
    } else if (
      effectiveRoom === '8,-1' ||
      effectiveRoom === '8,1' ||
      effectiveRoom === '8,2' ||
      effectiveRoom === '9,-1' ||
      effectiveRoom === '9,0' ||
      effectiveRoom === '10,0'
    ) {
      candidateKey = `${effectiveRoom}:sanctum_vestibule_door:${mTx},${mTy}`;
      candidateText = '[A] ENTER SANCTUM ARENA';
    } else if (!state.flags.cathedral_door_open) {
      candidateKey = `${state.room}:cathedral_door`;
      const status = evaluateCathedralDoorStatus(state);
      candidateText = status.canOpen ? '[A] OPEN CATHEDRAL PORTAL' : '[A] EXAMINE CATHEDRAL SEAL';
    }
  }

  if (candidateKey && candidateText) {
    const cleanPrompt = candidateText.replace(/^\[A\]\s*/i, '');
    if (state.dismissedPromptKey === candidateKey) {
      state.promptText = null;
      return;
    }
    const prevKey = state.flags.__active_prompt_key;
    if (prevKey !== candidateKey) {
      state.flags.__active_prompt_key = candidateKey;
      state.flags.__active_prompt_t = state.t;
    }
    state.flags.__active_prompt_wx = candidateWx;
    state.flags.__active_prompt_wy = candidateWy;
    const elapsed = state.t - Number(state.flags.__active_prompt_t || state.t);
    if (elapsed > 2.6) {
      state.promptText = null;
    } else {
      state.promptText = cleanPrompt;
    }
  } else {
    state.promptText = null;
    state.dismissedPromptKey = null;
    if (state.flags.__active_prompt_key) {
      state.flags.__active_prompt_key = '';
    }
  }
}

/** Immutable 4-item set of restorative consumable IDs checked during tutorial belt prompts (no runtime growth). */
const HEALTH_CONSUMABLE_IDS = new Set([
  'demantoid_flask',
  'grail_water',
  'spinel_flask',
  'kyanite_flask',
]);

/**
 * Executes `performDirectWorldInteraction` (perform direct world interaction) in `tutorialSystem.ts`. Mutates `state: OrionState`.
 */
export function performDirectWorldInteraction(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext,
  targetOverride?: { tx?: number; ty?: number }
): boolean {
  state.flags = state.flags || {};
  const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
  const ax =
    targetOverride?.tx !== undefined
      ? targetOverride.tx
      : Math.floor((state.x + dirInfo.dx * 12) / TILE_SIZE);
  const ay =
    targetOverride?.ty !== undefined
      ? targetOverride.ty
      : Math.floor((state.y + dirInfo.dy * 12) / TILE_SIZE);
  const tx = Math.floor(state.x / TILE_SIZE);
  const ty = Math.floor(state.y / TILE_SIZE);

  const roomData = rooms[state.room];
  if (!roomData) return false;

  const currentTile = roomData[ty]?.[tx] || '.';
  const facingTile = roomData[ay]?.[ax] || '.';
  const effectiveRoom = getEffectiveRoomCoord(state);

  const nearbyPoe = state.enemies.find(
    (e) => e.type === 'bog_poe' && Math.hypot(e.x - state.x, e.y - state.y) < 26
  );

  if (nearbyPoe) {
    soundSystem.playSelect();
    executeWorldInteraction(rooms, state, ctx);
    notifyOrionStateChange();
    return true;
  }

  if (facingTile === 'L' || currentTile === 'L') {
    const lx = targetOverride?.tx !== undefined ? targetOverride.tx : facingTile === 'L' ? ax : tx;
    const ly = targetOverride?.ty !== undefined ? targetOverride.ty : facingTile === 'L' ? ay : ty;
    const alreadyLit = isLanternTileLit(state, lx, ly, effectiveRoom);
    if (alreadyLit) {
      return returnToLastCampfireViaLantern(rooms, state, ctx);
    }
    const hasPoe = hasPoeCompanionForLantern(state);
    if (!hasPoe && !isCheatModeActive(state)) {
      soundSystem.playMenuBeep();
      ctx.say(
        'THIS WAYFARER LANTERN IS COLD AND DARK. ONLY A POE COMPANION CAN KINDLE ITS PERMANENT PLACE-MARKER FLAME.'
      );
      notifyOrionStateChange();
      return true;
    }
    if (!hasPoe && isCheatModeActive(state)) {
      state.flags.poe_state = 'companion';
      state.flags.poe_lantern_gift = true;
      state.flags.campfire_unlocked = true;
      state.flags.bog_exit_revealed = true;
      state.poeCompanion = {
        x: state.x - 10,
        y: state.y - 10,
        z: 10,
        vx: 0,
        vy: 0,
        hoveringObjective: false,
      };
      unlockLevel2SecondaryWeapon(state);
      syncStateGates(state);
    }
    state.litChunkLanterns = state.litChunkLanterns || {};
    state.litChunkLanterns[`${state.room}:L:${lx},${ly}`] = true;
    state.litChunkLanterns[`${effectiveRoom}:L:${lx},${ly}`] = true;
    if (isChunkedExpanseRoom(state.room)) {
      const lcx = Math.floor(lx / 10);
      const lcy = Math.floor(ly / 9);
      state.litChunkLanterns[`${lcx},${lcy}`] = true;
    }
    // Lanterns are permanent exploration place-markers only — never respawn anchors
    state.lanternAnchor = null;
    soundSystem.playPowerup();
    ctx.say(
      'POE KINDLED THE LANTERN — LOCATION PERMANENTLY MARKED. INTERACT AGAIN TO RETURN TO YOUR LAST CAMPFIRE.'
    );
    saveOrionGame(state);
    notifyOrionStateChange();
    return true;
  }

  if (facingTile === 'H' || currentTile === 'H') {
    const hx = targetOverride?.tx !== undefined ? targetOverride.tx : facingTile === 'H' ? ax : tx;
    const hy = targetOverride?.ty !== undefined ? targetOverride.ty : facingTile === 'H' ? ay : ty;
    if (!isShrineTileActive(state, hx, hy, effectiveRoom) && hasPoeCompanionActive(state)) {
      if (syncLocalAreaShrineOnMove(rooms, state, ctx)) {
        return true;
      }
    }
    const isActive = isShrineTileActive(state, hx, hy, effectiveRoom);
    soundSystem.playSelect();
    ctx.say(
      isActive
        ? 'ACTIVE LOCAL SHRINE — YOUR POE’S FLAME HOLDS THIS RESPAWN POINT WHILE YOU REMAIN IN THIS AREA.'
        : 'A DORMANT STONE SHRINE. IT REMAINS UNLIT UNTIL A POE COMPANION TRAVELS WITH YOU INTO THIS AREA.'
    );
    notifyOrionStateChange();
    return true;
  }

  const nearbyCalmNpc = state.enemies.find(
    (e) =>
      e.type === 'town_npc' &&
      e.npcDisposition !== 'feral' &&
      Math.hypot(e.x - state.x, e.y - state.y) < 24
  );
  if (nearbyCalmNpc) {
    soundSystem.playSelect();
    executeWorldInteraction(rooms, state, ctx);
    notifyOrionStateChange();
    return true;
  }

  if ((currentTile === 'D' || facingTile === 'D') && state.room === '-4,0') {
    if (state.room === '-4,0') {
      const savedAnchor = state.preTrainingReturnAnchor;
      if (savedAnchor) {
        state.room = savedAnchor.room;
        state.rx = savedAnchor.rx;
        state.ry = savedAnchor.ry;
        state.x = savedAnchor.x;
        state.y = savedAnchor.y;
        state.areaId = savedAnchor.areaId;
        if (savedAnchor.mapId) state.mapId = savedAnchor.mapId;
        if (savedAnchor.biomeId) state.biomeId = savedAnchor.biomeId;
        if (savedAnchor.bypassProgressionGates !== undefined) {
          state.bypassProgressionGates = savedAnchor.bypassProgressionGates;
        }
        state.preTrainingReturnAnchor = undefined;
      } else {
        const craterPos = getBogStartingClearingSpawnPx();
        state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
        state.rx = -3;
        state.ry = 0;
        state.x = craterPos.x;
        state.y = craterPos.y;
      }
      state.z = 0;
      state.vz = 0;
      state.projectiles = [];
      state.pickups = [];
      syncRoomHierarchyState(state);
      syncStateGates(state);
      if (isChunkedExpanseRoom(state.room)) {
        updateChunkedRoomStreaming(rooms, state, true);
      } else {
        spawnRoomEnemies(rooms, state);
      }
      soundSystem.playSelect();
      notifyOrionStateChange();
      return true;
    } else {
      state.preTrainingReturnAnchor = {
        room: state.room,
        rx: state.rx,
        ry: state.ry,
        x: state.x,
        y: state.y,
        areaId: state.areaId,
        mapId: state.mapId,
        biomeId: state.biomeId,
        bypassProgressionGates: state.bypassProgressionGates,
      };
      if (isChunkedExpanseRoom(state.room)) {
        hibernateAllActiveExpanseEnemies(state);
      }
      state.room = '-4,0';
      state.rx = -4;
      state.ry = 0;
      state.x = 96;
      state.y = 120;
      state.z = 0;
      state.vz = 0;
      state.projectiles = [];
      state.pickups = [];
      state.enemies = [];
      syncRoomHierarchyState(state);
      soundSystem.playPowerup();
      notifyOrionStateChange();
      return true;
    }
  }

  if (currentTile === 'A' || facingTile === 'A') {
    const wasFirstCampfireUnlit = !state.flags.first_campfire_lit;
    const isFacingCampfire = facingTile === 'A';
    const cTx = isFacingCampfire ? ax : tx;
    const cTy = isFacingCampfire ? ay : ty;
    startCampfireRestSequence(
      state,
      effectiveRoom,
      wasFirstCampfireUnlit,
      cTx * TILE_SIZE + 8,
      cTy * TILE_SIZE + 8
    );
    return true;
  }

  if (currentTile === 'Q' || facingTile === 'Q') {
    if (effectiveRoom === '3,2' || effectiveRoom === '4,2') {
      const currentLoop = Math.max(1, Number(state.flags?.bog_dungeon_loop || 1));
      return enterDungeonRoomByCoord(rooms, state, 'dng_f1_r1', currentLoop, true, ctx);
    }

    const dngInfo = parseBogDungeonRoomCoord(effectiveRoom);
    if (dngInfo) {
      const currentDepth = Math.max(
        1,
        Number(
          state.flags?.[`dng_depth_${dngInfo.dungeonId}`] ||
            state.flags?.bog_dungeon_loop ||
            1
        )
      );
      const hostileRemaining = state.enemies.some(
        (e) => e.faction !== 'poe' && e.faction !== 'npc'
      );
      if (dngInfo.isBossRoom && hostileRemaining) {
        soundSystem.playMenuBeep();
        ctx.say(
          'THE FLOOR GUARDIAN’S ÆTHER SIGNATURE LOCKS THE CONDUIT — DEFEAT THE GUARDIAN FIRST!'
        );
        notifyOrionStateChange();
        return true;
      }
      if (dngInfo.isFinalRoom) {
        const firstRoom =
          getDungeonMapSpec(dngInfo.dungeonId).floors[0]?.rooms[0]?.coord || 'dng_f1_r1';
        return enterDungeonRoomByCoord(
          rooms,
          state,
          firstRoom,
          currentDepth + 1,
          true,
          ctx
        );
      }
      if (dngInfo.descendTargetCoord) {
        return enterDungeonRoomByCoord(
          rooms,
          state,
          dngInfo.descendTargetCoord,
          currentDepth,
          false,
          ctx
        );
      }
      if (dngInfo.ascendTargetCoord) {
        return enterDungeonRoomByCoord(
          rooms,
          state,
          dngInfo.ascendTargetCoord,
          currentDepth,
          false,
          ctx
        );
      }
      return extractFromBogSunkenCryptToCampfire(rooms, state, ctx);
    }

    if (state.room === '-3,0' || state.room === '-4,0') {
      resetAetherFogGraph(rooms, state);
      state.frame.integrity = state.frame.maxIntegrity || 200;
      state.frame.state = 'Operational';
      state.armor.durability = state.armor.maxDurability;
      state.shields.capacity = state.shields.maxCapacity;
      state.shields.overloaded = false;
      state.heat = 0;

      const craterPos = getBogStartingClearingSpawnPx();
      state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
      state.rx = -3;
      state.ry = 0;
      state.x = craterPos.x;
      state.y = craterPos.y;
      state.z = 0;
      state.vz = 0;
      state.vx = 0;
      state.vy = 0;
      state.projectiles = [];
      state.pickups = [];
      state.enemies = [];
      state.flickerTimer = 0.6;
      state.spawnGraceTimer = 3.0;

      syncRoomHierarchyState(state);
      updateChunkedRoomStreaming(rooms, state, true);
      soundSystem.playPowerup();
      ctx.say('WAYGATE TRANSIT -> UNIFIED BOG GRID (62×50 CHUNKS · SET-PATH SPINE)');
      notifyOrionStateChange();
      return true;
    }

    if (state.room === SUNKEN_BOG_EXPANSE_ROOM_ID) {
      const fogMetrics = computeChunkFogMetrics(state);
      if (fogMetrics.hasDeepDungeon && fogMetrics.isDeepDungeonCleared) {
        return fastTravelFromDeepDungeonToSafeSpot(rooms, state, ctx);
      }

      const bogWaygateStops = [
        { room: '0,0', localX: 128, localY: 88, label: 'FIRST CAMPFIRE SANCTUARY [0,0]' },
        { room: '0,-2', localX: 128, localY: 88, label: 'POE LANTERN CLEARING [0,-2]' },
        { room: '3,0', localX: 120, localY: 96, label: 'MAIN BOG EXIT GATE [3,0]' },
        { room: '3,2', localX: 128, localY: 88, label: 'BOG THRESHOLD CAMPFIRE & DUNGEON [3,2]' },
        { room: '-3,0', localX: 136, localY: 84, label: 'DROP-POD IMPACT CRATER [-3,0]' },
      ];
      const nextStopIdx = Number(state.flags.bog_waygate_idx || 0) % bogWaygateStops.length;
      state.flags.bog_waygate_idx = nextStopIdx + 1;
      const stop = bogWaygateStops[nextStopIdx];
      const placement = getUnifiedBogRoomPlacement(stop.room)!;
      const unifiedPos = convertBogRoomPosToUnifiedPx(
        stop.room,
        stop.localX,
        stop.localY,
        stop.room === '3,0' ? 20 : stop.room === '3,2' ? 18 : 16,
        stop.room === '3,0' ? 15 : stop.room === '3,2' ? 13 : 12
      );

      resetAetherFogGraph(rooms, state);
      state.frame.integrity = state.frame.maxIntegrity || 200;
      state.frame.state = 'Operational';
      state.armor.durability = state.armor.maxDurability;
      state.shields.capacity = state.shields.maxCapacity;
      state.shields.overloaded = false;
      state.heat = 0;

      state.rx = placement.rx;
      state.ry = placement.ry;
      state.x = unifiedPos.x;
      state.y = unifiedPos.y;
      state.z = 0;
      state.vz = 0;
      state.vx = 0;
      state.vy = 0;
      state.projectiles = [];
      state.pickups = [];
      state.flickerTimer = 0.5;
      state.spawnGraceTimer = 3.0;

      syncRoomHierarchyState(state);
      updateChunkedRoomStreaming(rooms, state, true);
      soundSystem.playPowerup();
      ctx.say(`WAYGATE TRANSIT -> ${stop.label}`);
      notifyOrionStateChange();
      return true;
    }

    syncRoomHierarchyState(state);
    const allWaygates = Object.values(WAYGATE_REGISTRY);
    for (const wg of allWaygates) {
      if (!state.discoveredWaygates?.includes(wg.id)) {
        state.discoveredWaygates = [...(state.discoveredWaygates || []), wg.id];
      }
    }
    const targetWaygateId =
      state.regionId === 'region_tyrranus_frontier'
        ? 'wg_camelot_sanctum'
        : 'wg_tyrranus_colonnade';
    return fastTravelViaWaygate(rooms, state, targetWaygateId, ctx);
  }

  if (facingTile === 'S' || currentTile === 'S') {
    const scoutKey = `scout:${effectiveRoom}`;
    if (!state.lootedCaches[scoutKey]) {
      state.lootedCaches[scoutKey] = true;
      state.hasBoosterKit = true;
      unlockLevel2SecondaryWeapon(state);
      unlockEquipmentItem(state, 'khopesh');
      addOrionInventoryItem(state, 'rusted_gate_key', 1);
      addOrionInventoryItem(state, 'bedivere_list', 1);
      addOrionInventoryItem(state, 'bedivere_numbered_list', 1);
      addOrionInventoryItem(state, 'demantoid_flask', 1);
      setOrionFlag(state, 'scout_salvaged', true);
      state.flags.bedivere_list_collected = true;
      state.flags.bedivere_ring_choice = 'pending';
      if (state.tutorialActive) {
        state.tutorialStep = 'traverse_sinkhole';
      }
      syncStateGates(state);
      soundSystem.playPowerup();
      ctx.say(
        'FROM BEDIVERE’S CORPSE YOU RECOVER THE RUSTED GATE KEY, A CURVED BLADE, AND A NUMBERED VELLUM LIST OF THREE BOG KNIGHT RELICS.'
      );
      notifyOrionStateChange();
      return true;
    } else if (state.flags.bedivere_ring_choice === 'pending') {
      state.flags.bedivere_ring_choice = 'taken';
      addOrionInventoryItem(state, 'bedivere_ring', 1);
      soundSystem.playCoin();
      ctx.say('YOU PRY SIR BEDIVERE’S SILVER SIGNET RING FROM THE COLD IRON GAUNTLET.');
      notifyOrionStateChange();
      return true;
    }
  }

  if (
    facingTile === 'C' ||
    facingTile === 'V' ||
    currentTile === 'C' ||
    currentTile === 'V'
  ) {
    const isFacingCache = facingTile === 'C' || facingTile === 'V';
    const cx = targetOverride?.tx !== undefined ? targetOverride.tx : isFacingCache ? ax : tx;
    const cy = targetOverride?.ty !== undefined ? targetOverride.ty : isFacingCache ? ay : ty;
    const targetChar = roomData[cy]?.[cx] || (isFacingCache ? facingTile : currentTile);
    const isChest = targetChar === 'V';

    if (!isRoomCacheLooted(state, cx, cy)) {
      markRoomCacheLooted(state, cx, cy);
      soundSystem.playPowerup();

      const cacheDef =
        ORION_CACHE_DEFINITIONS[effectiveRoom] ||
        ORION_CACHE_DEFINITIONS[state.room] ||
        ORION_CACHE_DEFINITIONS.default;
      const fogMetrics = isChunkedExpanseRoom(state.room)
        ? computeChunkFogMetrics(state)
        : null;
      const dngLoopMult = isBogSunkenCryptDungeonRoom(effectiveRoom)
        ? 1 + (Math.max(1, Number(state.flags?.bog_dungeon_loop || 1)) - 1) * 0.35
        : 1;
      const lootMult = (fogMetrics ? fogMetrics.lootMultiplier : 1) * dngLoopMult;
      const earnedScrap = Math.round(cacheDef.scrap * lootMult);
      state.salvageScrap += earnedScrap;

      // Chests ('V') never drop health/repair flasks; only Caches ('C') drop consumable flasks
      for (const item of cacheDef.items) {
        if (isChest && HEALTH_CONSUMABLE_IDS.has(item.itemId)) {
          continue;
        }
        addOrionInventoryItem(state, item.itemId, item.count);
      }

      const traitGemByLine: Record<string, [string, string]> = {
        Warrior: ['spinel', 'hematite'],
        Marauder: ['carnelian', 'hematite'],
        Guardian: ['titanite', 'moonstone'],
        Cleric: ['demantoid', 'moonstone'],
        Wizard: ['kyanite', 'rubellite'],
        Rogue: ['charoite', 'rubellite'],
      };
      const [traitGem, reactorGem] = traitGemByLine[state.traitLine] || ['spinel', 'hematite'];
      addOrionInventoryItem(state, traitGem, isChest ? 2 : 1);
      addOrionInventoryItem(state, reactorGem, 1);
      if (fogMetrics && fogMetrics.fogIntensity >= 0.5) {
        addOrionInventoryItem(state, traitGem, 1);
      }

      const unlockedGearId = resolveContextualEquipmentDrop(state, {
        areaId: state.areaId,
        regionId: state.regionId,
        roomCoord: effectiveRoom,
        allowSecondCopy: true,
      });
      let gearSuffix = '';
      if (unlockedGearId) {
        unlockEquipmentItem(state, unlockedGearId);
        const gearName =
          getWeaponDefinition(unlockedGearId)?.name ||
          findHardwareItemByNameOrId(unlockedGearId)?.name ||
          unlockedGearId;
        gearSuffix = ` · ${gearName.toUpperCase()}`;
      }

      if (isChest) {
        const nextBlueprint = ARMOR_BLUEPRINTS.find(
          (bp) => !isArmorBlueprintUnlocked(state, bp.id)
        );
        if (nextBlueprint) {
          unlockArmorBlueprint(state, nextBlueprint.id);
          addOrionInventoryItem(state, nextBlueprint.id, 1);
          gearSuffix += ` · ${nextBlueprint.name.toUpperCase()}`;
        }
      }

      const baseToast = isChest
        ? `RELIQUARY OPENED: +${earnedScrap} SCRAP & ${traitGem.toUpperCase()}`
        : `FOUND +${earnedScrap} SCRAP & SUPPLIES`;
      ctx.say(`${baseToast}${gearSuffix}`);
      notifyOrionStateChange();
      return true;
    }
  }

  if (facingTile === '1' || facingTile === '2' || facingTile === '3') {
    if (state.room === '-4,0') {
      if (facingTile === '1') {
        state.bypassProgressionGates = !state.bypassProgressionGates;
        if (state.bypassProgressionGates) {
          state.hasBoosterKit = true;
          unlockLevel2SecondaryWeapon(state);
        }
        syncStateGates(state);
        soundSystem.playPowerup();
        ctx.say(
          state.bypassProgressionGates
            ? 'TRAINING ROOM: CHEAT MODE ENABLED'
            : 'TRAINING ROOM: STRICT PROGRESSION RESTORED'
        );
        notifyOrionStateChange();
        return true;
      }
      if (facingTile === '2') {
        for (const w of Object.values(WEAPON_REGISTRY)) {
          unlockEquipmentItem(state, w.id);
        }
        for (const hw of CANONICAL_HARDWARE_CATALOG) {
          unlockEquipmentItem(state, hw.id);
        }
        for (const bp of ARMOR_BLUEPRINTS) {
          unlockArmorBlueprint(state, bp.id);
          addOrionInventoryItem(state, bp.id, 1);
        }
        for (const part of LOOTED_WEAPON_COMPONENT_POOL) {
          unlockEquipmentItem(state, part.id);
          unlockEquipmentItem(state, part.id);
        }
        if (state.equipmentSlots) {
          state.equipmentSlots.unlockedMods = ACTION_MODIFICATION_CATALOG.map((m) => m.id);
        }
        syncStateGates(state);
        soundSystem.playPowerup();
        ctx.say('UNLOCKED ALL WEAPONS, AUXILIARIES, HARDWARE, BLUEPRINTS, LOOTED COMPONENTS & ACTION MODS');
        notifyOrionStateChange();
        return true;
      }
      if (facingTile === '3') {
        for (const g of GEMSTONE_CATALOG) {
          refundInventoryGem(state, g.id, 15);
        }
        state.salvageScrap += 200;
        state.flags.poe_lantern_gift = true;
        state.flags.bedivere_list_items = 3;
        addOrionInventoryItem(state, 'bedivere_relic', 3);
        for (const id of [
          'demantoid_flask',
          'grail_water',
          'rusted_gate_key',
          'bedivere_list',
          'bedivere_ring',
        ]) {
          addOrionInventoryItem(state, id, 1);
        }
        soundSystem.playPowerup();
        ctx.say('GRANTED +15 ALL GEMSTONES, +200 SCRAP, 3 BEDIVERE RELICS & RELIC KEYS');
        notifyOrionStateChange();
        return true;
      }
    }

    // Looping Dungeon Task Step 3: Floor 3 Room [4] (`dng_f3_r4`) 3-Switch Counterweight Puzzle
    if (effectiveRoom === 'dng_f3_r4' || state.room === 'dng_f3_r4') {
      const swFlag = `dng_f3_sw_${facingTile}`;
      const switchKey = `switch:${effectiveRoom}:${facingTile}`;
      state.lootedCaches[switchKey] = true;
      state.lootedCaches[`switch:${state.room}:${facingTile}`] = true;
      state.flags[swFlag] = true;
      state.flags[`${switchKey}:anim_t`] = state.t;
      state.flags[`${switchKey}:anim_dir`] = '123';
      state.flags[`switch:${state.room}:${facingTile}:anim_t`] = state.t;
      state.flags[`switch:${state.room}:${facingTile}:anim_dir`] = '123';
      activateLocalRoomSwitchMechanisms(rooms, state, effectiveRoom, ax, ay);
      const solvedCount =
        (state.flags.dng_f3_sw_1 ? 1 : 0) +
        (state.flags.dng_f3_sw_2 ? 1 : 0) +
        (state.flags.dng_f3_sw_3 ? 1 : 0);
      if (solvedCount >= 3) {
        state.flags.dng_loop_f3_puzzle_solved = true;
        state.unlockedGates['dng_f4_r3'] = true;
        state.unlockedGates['dng_f4_r4'] = true;
        soundSystem.playPowerup();
        ctx.say(
          'B3F TRI-COUNTERWEIGHT PUZZLE SOLVED (3/3)! THE PATH TO THE FINAL ROOM [4] ON FLOOR 4 IS UNLOCKED!'
        );
      } else {
        soundSystem.playSelect();
        ctx.say(
          `B3F PUZZLE COUNTERWEIGHT #${facingTile} ENGAGED (${solvedCount}/3) — ENGAGE ALL 3 LEVERS TO UNLOCK FLOOR 4 FINAL ROOM!`
        );
      }
      notifyOrionStateChange();
      return true;
    }

    const switchKey = `switch:${effectiveRoom}:${facingTile}`;
    if (!state.lootedCaches[switchKey]) {
      state.lootedCaches[switchKey] = true;
      state.lootedCaches[`switch:${state.room}:${facingTile}`] = true;
      state.flags[`${switchKey}:anim_t`] = state.t;
      state.flags[`${switchKey}:anim_dir`] = '123';
      state.flags[`switch:${state.room}:${facingTile}:anim_t`] = state.t;
      state.flags[`switch:${state.room}:${facingTile}:anim_dir`] = '123';
      const localRes = activateLocalRoomSwitchMechanisms(
        rooms,
        state,
        effectiveRoom,
        ax,
        ay
      );
      const curSwitches = Math.min(3, Number(state.flags.dungeon_switches || 0) + 1);
      state.flags.dungeon_switches = curSwitches;
      soundSystem.playPowerup();
      const barrierSuffix = localRes.loweredBarriers
        ? ' · LOCAL PHASE BARRIER LOWERED!'
        : localRes.revealedCache
          ? ' · HIDDEN ALCOVE CACHE UNSEALED!'
          : '';
      ctx.say(
        curSwitches >= 3
          ? `THE THIRD IRON COUNTERWEIGHT LOCKS IN PLACE; A DEEP RUMBLE ECHOES FROM THE CATHEDRAL${barrierSuffix}`
          : `HEAVY CHAINS GRIND BENEATH THE FLAGSTONES AS THE COUNTERWEIGHT ENGAGES${barrierSuffix}`
      );
      notifyOrionStateChange();
      return true;
    }
  }

  if (facingTile === '!' || currentTile === '!') {
    if (state.room === '-4,0') {
      const warpTargets = [
        { room: '0,0', x: 128, y: 88, label: 'FIRST CAMPFIRE SANCTUARY' },
        { room: '0,-2', x: 128, y: 88, label: 'POE LANTERN CLEARING' },
        { room: '2,1', x: 320, y: 248, label: 'LADY OF THE LAKE ARENA (40x30)' },
        { room: '3,0', x: 120, y: 96, label: 'MAIN BOG GATEHOUSE' },
        { room: '3,2', x: 128, y: 88, label: 'BOG THRESHOLD CAMPFIRE & DUNGEON' },
        { room: '4,0', x: 72, y: 72, label: 'CAMELOT BORDER TOWN' },
      ];
      const nextIdx = Number(state.flags.cheat_warp_idx || 0) % warpTargets.length;
      state.flags.cheat_warp_idx = nextIdx + 1;
      const dest = warpTargets[nextIdx];
      const bogPlacement = getUnifiedBogRoomPlacement(dest.room);
      if (bogPlacement) {
        const unifiedPos = convertBogRoomPosToUnifiedPx(
          dest.room,
          dest.x,
          dest.y,
          dest.room === '3,0' ? 20 : dest.room === '3,2' ? 18 : 16,
          dest.room === '3,0' ? 15 : dest.room === '3,2' ? 13 : 12
        );
        state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
        state.rx = bogPlacement.rx;
        state.ry = bogPlacement.ry;
        state.x = unifiedPos.x;
        state.y = unifiedPos.y;
        state.z = 0;
        state.vz = 0;
        syncRoomHierarchyState(state);
        updateChunkedRoomStreaming(rooms, state, true);
      } else {
        const [rxStr, ryStr] = dest.room.split(',');
        state.room = dest.room;
        state.rx = Number(rxStr) || 0;
        state.ry = Number(ryStr) || 0;
        state.x = dest.x;
        state.y = dest.y;
        state.z = 0;
        state.vz = 0;
        syncRoomHierarchyState(state);
        spawnRoomEnemies(rooms, state);
      }
      soundSystem.playPowerup();
      ctx.say(`WARPED TO ${dest.label}`);
      notifyOrionStateChange();
      return true;
    }

    if (effectiveRoom === '2,1' || state.room === '2,1') {
      return awakenLadyOfTheLake(state, ctx);
    }

    // Looping Dungeon Task Step 2: Inside Floor 2 Locked Room [e] (`dng_f2_r5`), activating lever `!` unlocks access to the Floor 3 Puzzle Room (`dng_f3_r4`)
    if (effectiveRoom === 'dng_f2_r5' || state.room === 'dng_f2_r5') {
      const lx = facingTile === '!' ? ax : tx;
      const ly = facingTile === '!' ? ay : ty;
      const toggleKey = `switch:${state.room}:toggle:${lx},${ly}`;
      state.lootedCaches[toggleKey] = true;
      state.flags[`${toggleKey}:anim_t`] = state.t;
      state.flags[`${toggleKey}:anim_dir`] = '123';
      state.flags.dng_loop_f2_room_unlocked = true;
      state.unlockedGates['dng_f3_r3'] = true;
      state.unlockedGates['dng_f3_r4'] = true;
      activateLocalRoomSwitchMechanisms(rooms, state, effectiveRoom, lx, ly);
      soundSystem.playPowerup();
      ctx.say(
        'B2F SIGIL VAULT MECHANISM ENGAGED! ACCESS TO THE B3F COUNTERWEIGHT PUZZLE CHAMBER [4] IS NOW UNLOCKED!'
      );
      notifyOrionStateChange();
      return true;
    }

    const lx = facingTile === '!' ? ax : tx;
    const ly = facingTile === '!' ? ay : ty;
    const toggleKey = `switch:${state.room}:toggle:${lx},${ly}`;
    state.lootedCaches[toggleKey] = true;
    state.lootedCaches[`switch:${state.room}:!`] = true;
    state.flags[`${toggleKey}:anim_t`] = state.t;
    state.flags[`${toggleKey}:anim_dir`] = '123';
    state.flags[`switch:${state.room}:!:anim_t`] = state.t;
    state.flags[`switch:${state.room}:!:anim_dir`] = '123';
    const localRes = activateLocalRoomSwitchMechanisms(
      rooms,
      state,
      effectiveRoom,
      lx,
      ly
    );
    soundSystem.playPowerup();
    ctx.say(
      localRes.loweredBarriers
        ? 'THE ANCIENT MECHANISM LOCKS IN PLACE — PHASE BARRIERS PERMANENTLY LOWERED!'
        : localRes.unbarredGate
          ? 'THE ANCIENT MECHANISM LOCKS IN PLACE — LOCAL GATE UNBARRED!'
          : 'THE ANCIENT MECHANISM LOCKS IN PLACE — HIDDEN CACHE ALCOVE UNSEALED!'
    );
    notifyOrionStateChange();
    return true;
  }

  if (facingTile === 'G' || currentTile === 'G') {
    const gTx = facingTile === 'G' ? ax : tx;
    const gTy = facingTile === 'G' ? ay : ty;
    if (isChunkedExpanseRoom(state.room)) {
      const matchedSpec = getBogMiniDungeonComplexSpecs().find(
        (spec) =>
          gTx >= spec.vestibuleMinGx &&
          gTx <= spec.vestibuleMaxGx + 2 &&
          gTy >= spec.vestibuleMinGy &&
          gTy <= spec.vestibuleMaxGy + 2
      );
      if (matchedSpec) {
        const isInside =
          matchedSpec.entryDir === 'N'
            ? ty > matchedSpec.gateFixedCoord
            : tx > matchedSpec.gateFixedCoord;
        if (isInside) {
          soundSystem.playMenuBeep();
          ctx.say(matchedSpec.sealedToast);
          return true;
        }
        state.x = matchedSpec.enterX;
        state.y = matchedSpec.enterY;
        if (state.poeCompanion) {
          state.poeCompanion.x = state.x - 10;
          state.poeCompanion.y = state.y - 10;
        }
        updateChunkedRoomStreaming(rooms, state, true);
        soundSystem.playPowerup();
        ctx.say(matchedSpec.enterToast);
        notifyOrionStateChange();
        return true;
      }
      const orcArena = getUnifiedBogRoomPlacement('1,0');
      if (
        orcArena &&
        gTx >= orcArena.startCx * CHUNK_COLS &&
        gTx < (orcArena.startCx + orcArena.chunksW) * CHUNK_COLS &&
        gTy >= orcArena.startCy * CHUNK_ROWS &&
        gTy <= orcArena.startCy * CHUNK_ROWS + 2
      ) {
        soundSystem.playMenuBeep();
        ctx.say(
          "DEFEAT THE FIRST ORC PARTY IN THE RAVINE TO UNBAR THE NORTHERN RIDGE GATE TO SIR BEDIVERE'S CAMP!"
        );
        return true;
      }
    }

    if (effectiveRoom === 'cath_d1' || state.room === 'cath_d1') {
      const isCleared = Boolean(
        state.flags?.mini_dng_cathedral_cleared || state.unlockedGates?.['cath_boss']
      );
      if (isCleared) {
        state.unlockedGates['cath_d1'] = true;
        const curRoom = rooms[state.room];
        if (curRoom) rooms[state.room] = curRoom.map((r) => r.replace(/G/g, ':'));
        soundSystem.playPowerup();
        notifyOrionStateChange();
        return true;
      }
      const isInside = tx < gTx;
      if (isInside) {
        soundSystem.playMenuBeep();
        return true;
      }
      state.x = (gTx - 2) * TILE_SIZE + 8;
      state.y = gTy * TILE_SIZE + 8;
      if (state.poeCompanion) {
        state.poeCompanion.x = state.x - 10;
        state.poeCompanion.y = state.y - 10;
      }
      soundSystem.playPowerup();
      notifyOrionStateChange();
      return true;
    }

    if (effectiveRoom === 'wcath_d1' || state.room === 'wcath_d1') {
      const hasAllRelics = countRecoveredBogKnightRelics(state.inventorySlots, state.flags) >= 3;
      const isCleared = Boolean(
        state.flags?.mini_dng_west_cathedral_cleared || state.unlockedGates?.['2,1']
      );
      const isInside = ty > gTy;
      if (isCleared || !hasAllRelics) {
        state.x = 8 * TILE_SIZE;
        state.y = (isInside ? gTy - 2 : gTy + 2) * TILE_SIZE + 8;
        if (state.poeCompanion) {
          state.poeCompanion.x = state.x - 10;
          state.poeCompanion.y = state.y - 10;
        }
        soundSystem.playPowerup();
        notifyOrionStateChange();
        return true;
      }
      if (isInside) {
        soundSystem.playMenuBeep();
        return true;
      }
      state.x = 8 * TILE_SIZE;
      state.y = (gTy + 2) * TILE_SIZE + 8;
      if (state.poeCompanion) {
        state.poeCompanion.x = state.x - 10;
        state.poeCompanion.y = state.y - 10;
      }
      soundSystem.playPowerup();
      notifyOrionStateChange();
      return true;
    }

    if (state.flags.orc_raid_active) {
      soundSystem.playMenuBeep();
      ctx.say('THE IRON BARS TREMBLE UNDER THE CLASH OF STEEL IN THE STREETS.');
      return true;
    }

    const dngInfo = parseBogDungeonRoomCoord(effectiveRoom) || parseBogDungeonRoomCoord(state.room);
    if (dngInfo) {
      if (
        (dngInfo.requiredGateFlag && state.flags[dngInfo.requiredGateFlag]) ||
        state.unlockedGates[effectiveRoom] ||
        state.unlockedGates[state.room]
      ) {
        state.unlockedGates[effectiveRoom] = true;
        state.unlockedGates[state.room] = true;
        const curRoom = rooms[state.room];
        if (curRoom) {
          rooms[state.room] = curRoom.map((r) => r.replace(/G/g, ':'));
        }
        soundSystem.playPowerup();
        if (dngInfo.requiredGateFlag === 'dng_loop_f4_boss_key') {
          state.unlockedGates['dng_f2_r4'] = true;
          state.unlockedGates['dng_f2_r5'] = true;
          state.unlockedGates['dng_f2_r6'] = true;
          ctx.say('USED B4F BOSS KEY — B2F SEALED VAULT ROOM [e] UNBARRED!');
        } else if (dngInfo.requiredGateFlag === 'dng_loop_f2_room_unlocked') {
          state.unlockedGates['dng_f3_r3'] = true;
          state.unlockedGates['dng_f3_r4'] = true;
          ctx.say('B2F SIGIL RESONANCE VERIFIED — B3F PUZZLE CHAMBER [4] UNBARRED!');
        } else if (dngInfo.requiredGateFlag === 'dng_loop_f3_puzzle_solved') {
          state.unlockedGates['dng_f4_r3'] = true;
          state.unlockedGates['dng_f4_r4'] = true;
          ctx.say('B3F COUNTERWEIGHT SEAL RELEASED — B4F FINAL ROOM [4] UNBARRED!');
        } else {
          ctx.say('THE DUNGEON SEAL PARTED.');
        }
        notifyOrionStateChange();
        return true;
      }
      soundSystem.playMenuBeep();
      ctx.say(
        dngInfo.requiredGateHint ||
          'THIS DUNGEON GATE IS SEALED BY AN UNCOMPLETED FLOOR TASK.'
      );
      return true;
    }

    if (effectiveRoom === '8,0' || state.room === '8,0') {
      const sealCount = countBrokenSovereignSeals(state.inventorySlots, state.flags);
      if (
        hasAllFourSovereignSeals(state.inventorySlots, state.flags) ||
        state.bypassProgressionGates
      ) {
        state.unlockedGates['8,0'] = true;
        state.clearedRooms['8,0'] = true;
        const curRoom = rooms[state.room];
        if (curRoom) {
          rooms[state.room] = curRoom.map((r) => r.replace(/G/g, ':'));
        }
        soundSystem.playPowerup();
        ctx.say(
          'THE FOUR SOVEREIGN SEALS OF THE ROUND TABLE RESONATE — THE ALBION INNER CITADEL & CASTLE OF MAIDENS [9,0] UNSEALS!'
        );
        notifyOrionStateChange();
        return true;
      }
      soundSystem.playMenuBeep();
      ctx.say(
        `THE ALBION INNER CITADEL GATE IS SEALED BY FOUR ROYAL CRESTS (${sealCount}/4 SOVEREIGN SEALS BROKEN: CARDUEL [8,-1], CAER-USK [8,1], TINTAGAEL [8,2] & JOYOUS GARD [9,-1]).`
      );
      return true;
    }

    if (state.unlockedGates[effectiveRoom] || state.unlockedGates[state.room]) return false;

    const keySlotIndex = state.inventorySlots.findIndex((s) => s.itemId === 'rusted_gate_key');
    const poeResolved = Boolean(state.flags.bog_exit_revealed);

    if (keySlotIndex >= 0 || poeResolved) {
      if (keySlotIndex >= 0) {
        state.inventorySlots[keySlotIndex].count -= 1;
        if (state.inventorySlots[keySlotIndex].count <= 0) {
          state.inventorySlots.splice(keySlotIndex, 1);
        }
      }
      state.unlockedGates[effectiveRoom] = true;
      state.unlockedGates[state.room] = true;
      state.clearedRooms[effectiveRoom] = true;
      state.clearedRooms[state.room] = true;

      const curRoom = rooms[state.room];
      if (curRoom) {
        rooms[state.room] = curRoom.map((r) => r.replace(/G/g, ':'));
      }

      soundSystem.playPowerup();
      ctx.say('THE HEAVY IRON PERIMETER BARS GRIND OPEN TOWARD BORDER TOWN’S NORTH GATE.');
      notifyOrionStateChange();
      return true;
    } else {
      soundSystem.playMenuBeep();
      ctx.say('THE GATE IS SEALED FAST BY CORRODED TUMBLERS AND PALE LANTERN-RUNES.');
      return true;
    }
  }

  if (facingTile === 'M' || currentTile === 'M') {
    const mTx = facingTile === 'M' ? ax : tx;
    const mTy = facingTile === 'M' ? ay : ty;
    if (effectiveRoom === '3,2' || effectiveRoom === '4,2') {
      state.flags.bog_dungeon_open = true;
      state.unlockedGates[`${effectiveRoom}:M`] = true;
      state.unlockedGates[effectiveRoom] = true;
      state.clearedRooms[effectiveRoom] = true;
      const curRoom = rooms[state.room];
      if (curRoom) {
        if (isChunkedExpanseRoom(state.room)) {
          updateChunkedRoomStreaming(rooms, state, true);
        } else {
          rooms[state.room] = curRoom.map((r) => r.replace(/M/g, ':'));
        }
      }
      soundSystem.playPowerup();
      ctx.say(
        effectiveRoom === '4,2'
          ? 'THE CRYPT DUNGEON VESTIBULE ARCHWAY UNSEALS — STEP INSIDE TO ACCESS THE CONDUIT.'
          : 'THE SUNKEN DUNGEON VESTIBULE ARCHWAY UNSEALS — STEP INSIDE TO ACCESS THE CONDUIT.'
      );
      notifyOrionStateChange();
      return true;
    }
    if (effectiveRoom === '2,2' && isChunkedExpanseRoom(state.room)) {
      hibernateAllActiveExpanseEnemies(state);
      if (!rooms['5,0'] && ORION_TUTORIAL_ROOMS['5,0']) {
        rooms['5,0'] = [...ORION_TUTORIAL_ROOMS['5,0']];
      }
      const graph = ensureAetherFogGraph(state);
      state.room = '5,0';
      state.rx = 5;
      state.ry = 0;
      state.x = 10 * TILE_SIZE;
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
      graph.activeNodeId = '5,0';
      graph.loopStage = 0;
      graph.loopDepth = 0;
      syncRoomHierarchyState(state);
      spawnRoomEnemies(rooms, state);
      soundSystem.playPowerup();
      ctx.say('STEPPED THROUGH THE NORTH CATHEDRAL ARCHWAY INTO THE CATHEDRAL DISTRICT [5,0].');
      notifyOrionStateChange();
      return true;
    }
    if (effectiveRoom === '2,1' || state.room === '2,1') {
      const enteringSanctum = state.y < 3.5 * TILE_SIZE;
      state.x = 20 * TILE_SIZE;
      state.y = enteringSanctum ? 5 * TILE_SIZE : 2 * TILE_SIZE;
      if (state.poeCompanion) {
        state.poeCompanion.x = state.x - 10;
        state.poeCompanion.y = state.y - 10;
      }
      soundSystem.playPowerup();
      ctx.say(
        enteringSanctum
          ? 'ENTERED THE FLOODED AMPHITHEATER OF THE LADY OF THE LAKE.'
          : 'RETURNED TO THE WEST CATHEDRAL SUB-VAULT VESTIBULE.'
      );
      notifyOrionStateChange();
      return true;
    }
    if (
      effectiveRoom === '8,-1' ||
      effectiveRoom === '8,1' ||
      effectiveRoom === '8,2' ||
      effectiveRoom === '9,-1' ||
      effectiveRoom === '9,0' ||
      effectiveRoom === '10,0'
    ) {
      const hasHostiles = state.enemies.some(
        (e) => e.faction !== 'npc' && e.faction !== 'poe'
      );
      if (!hasHostiles) {
        const curRoom = rooms[state.room];
        if (curRoom) {
          rooms[state.room] = curRoom.map((r) => r.replace(/M/g, ':'));
        }
        state.unlockedGates[`${state.room}:M`] = true;
        soundSystem.playPowerup();
        ctx.say('THE SANCTUM VESTIBULE DOORS UNSEAL PERMANENTLY.');
        notifyOrionStateChange();
        return true;
      }
      const stepDx = Math.sign(mTx - tx);
      const stepDy = Math.sign(mTy - ty);
      const targetTx = mTx + (stepDx !== 0 ? stepDx : dirInfo.dx);
      const targetTy = mTy + (stepDy !== 0 ? stepDy : dirInfo.dy);
      state.x = targetTx * TILE_SIZE + 8;
      state.y = targetTy * TILE_SIZE + 8;
      if (state.poeCompanion) {
        state.poeCompanion.x = state.x - 10;
        state.poeCompanion.y = state.y - 10;
      }
      soundSystem.playPowerup();
      ctx.say(
        'STEPPED ACROSS THE VESTIBULE THRESHOLD — SANCTUM DOORS SEALED UNTIL THE GUARDIANS ARE DEFEATED!'
      );
      notifyOrionStateChange();
      return true;
    }
    const status = evaluateCathedralDoorStatus(state);
    if (status.canOpen) {
      state.flags.cathedral_door_open = true;
      state.unlockedGates[`${state.room}:M`] = true;
      addOrionInventoryItem(state, 'dungeon_key', 1);
      const curRoom = rooms[state.room];
      if (curRoom) {
        rooms[state.room] = curRoom.map((r) => r.replace(/M/g, '.'));
      }
      soundSystem.playPowerup();
      ctx.say(
        'THE ANCIENT CATHEDRAL DOORS PART WITH A LOW STONE GROAN, REVEALING A SANCTUM KEY.'
      );
      notifyOrionStateChange();
      return true;
    } else {
      soundSystem.playMenuBeep();
      ctx.say(
        'THE CATHEDRAL DOORS REMAIN SEALED. RELIEFS OF LEVERS, FALLEN KNIGHTS, AND TOWNSFOLK LINE THE ARCH.'
      );
      return true;
    }
  }

  return false;
}

/**
 * Executes `executeWorldInteraction` (execute world interaction) in `tutorialSystem.ts`. Mutates `state: OrionState`.
 */
export function executeWorldInteraction(
  rooms: Record<string, string[]>,
  state: OrionState,
  _ctx: OrionCombatContext
): boolean {
  state.flags = state.flags || {};
  const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
  const ax = Math.floor((state.x + dirInfo.dx * 12) / TILE_SIZE);
  const ay = Math.floor((state.y + dirInfo.dy * 12) / TILE_SIZE);
  const tx = Math.floor(state.x / TILE_SIZE);
  const ty = Math.floor(state.y / TILE_SIZE);

  const roomData = rooms[state.room];
  if (!roomData) return false;

  const currentTile = roomData[ty]?.[tx] || '.';
  const facingTile = roomData[ay]?.[ax] || '.';
  const effectiveRoom = getEffectiveRoomCoord(state);

  const openFilteredContextMenu = (
    menu: NonNullable<OrionState['contextMenu']>
  ): boolean => {
    state.contextMenu = {
      ...menu,
      options: filterContextMenuInspectOption(state, menu.targetType, menu.options),
    };
    return true;
  };

  const nearbyPoe = state.enemies.find(
    (e) => e.type === 'bog_poe' && Math.hypot(e.x - state.x, e.y - state.y) < 26
  );
  if (nearbyPoe) {
    const wasDeclined = state.flags?.poe_state === 'declined';
    const poeDialogue = wasDeclined
      ? state.flags?.first_campfire_lit
        ? 'The small pale flame watches quietly from the reeds as the hearth crackles nearby. It waits in case you change your mind.'
        : 'The small pale flame bobs gently among the reeds, glancing toward the cold charred stones in the clearing.'
      : 'A trembling pale flame hovers before your visor, its warmth answering the steady hum inside your chest. It drifts closer as if offering to walk beside you.';
    return openFilteredContextMenu({
      title: 'WANDERING POE SPIRIT',
      speakerRole: 'Æther Wisp · Bog Clearing',
      dialogueText: poeDialogue,
      accentColor: '#67e8f9',
      targetType: 'poe',
      targetKey: `${effectiveRoom}:poe`,
      x: nearbyPoe.x,
      y: nearbyPoe.y,
      entityId: nearbyPoe.id,
      selectedIndex: 0,
      options: [
        {
          id: 'poe_accept',
          label: 'Accept Companion ("Walk with me")',
        },
        ...(wasDeclined
          ? []
          : [
              {
                id: 'poe_decline',
                label: 'Decline ("I will walk alone")',
              },
            ]),
        {
          id: 'poe_attack',
          label: 'Strike the Spirit',
        },
        { id: 'inspect', label: 'Inspect' },
        { id: 'leave', label: 'Step Back' },
      ],
    });
  }

  if (facingTile === 'L' || currentTile === 'L') {
    const lx = facingTile === 'L' ? ax : tx;
    const ly = facingTile === 'L' ? ay : ty;
    const isLit = isLanternTileLit(state, lx, ly, effectiveRoom);
    const hasPoe = hasPoeCompanionForLantern(state);
    return openFilteredContextMenu({
      title: isLit ? 'LIT WAYFARER LANTERN' : 'UNLIT WAYFARER LANTERN',
      subtitle: isLit
        ? 'Permanent place-marker ("I have been here before"). Cannot be traveled to, but can return you to the last Campfire visited.'
        : hasPoe
          ? 'Your Poe companion hovers near the cold wick, ready to kindle a permanent place-marker and return beacon.'
          : 'An unlit iron lantern cage. Only the living flame of a Poe companion can kindle its wick.',
      targetType: 'lantern',
      targetKey: `${effectiveRoom}:L:${lx},${ly}`,
      tx: lx,
      ty: ly,
      x: lx * TILE_SIZE + 8,
      y: ly * TILE_SIZE + 8,
      selectedIndex: 0,
      options: isLit
        ? [
            {
              id: 'lantern_return_campfire',
              label: 'Return to Last Campfire',
            },
            { id: 'inspect', label: 'Inspect' },
            { id: 'leave', label: 'Step Back' },
          ]
        : [
            {
              id: 'primary',
              label: hasPoe
                ? 'Light Lantern with Poe Flame (Mark Location)'
                : isCheatModeActive(state)
                  ? 'Attune Poe & Light Lantern (Sandbox)'
                  : 'Touch Cold Iron Lantern',
            },
            { id: 'inspect', label: 'Inspect' },
            { id: 'leave', label: 'Step Back' },
          ],
    });
  }

  if (facingTile === 'H' || currentTile === 'H') {
    const hx = facingTile === 'H' ? ax : tx;
    const hy = facingTile === 'H' ? ay : ty;
    const isActive = isShrineTileActive(state, hx, hy, effectiveRoom);
    return openFilteredContextMenu({
      title: isActive ? 'ACTIVE LOCAL SHRINE' : 'DORMANT SHRINE',
      subtitle: isActive
        ? 'Automatically kindled by your Poe companion. Respawn point only — remains active strictly while you stay in this local area.'
        : 'A cold stone Shrine. Remains unlit until your Poe companion travels with you into this area.',
      targetType: 'shrine',
      targetKey: `${effectiveRoom}:H:${hx},${hy}`,
      tx: hx,
      ty: hy,
      x: hx * TILE_SIZE + 8,
      y: hy * TILE_SIZE + 8,
      selectedIndex: 0,
      options: [
        { id: 'inspect', label: 'Inspect' },
        { id: 'leave', label: 'Step Back' },
      ],
    });
  }

  const nearbyCalmNpc = state.enemies.find(
    (e) =>
      e.type === 'town_npc' &&
      e.npcDisposition !== 'feral' &&
      Math.hypot(e.x - state.x, e.y - state.y) < 24
  );
  if (nearbyCalmNpc) {
    const vRole = nearbyCalmNpc.npcRoleId || '';
    const vendorId = resolveVendorModalIdForNpc(vRole, nearbyCalmNpc.isLoyalist);
    const vendorProfile = vendorId ? ORION_VENDOR_PROFILES[vendorId] : null;
    const displayName = nearbyCalmNpc.name.split(' (')[0];

    const npcGreeting =
      vRole === 'cyclopse_vendor_custom'
        ? '"Fresh ordnance off the rack, pilot. I rotate a tight bench of 3S custom frames every hearth-rest or sector haul—price matches the steel’s true power. Need gear or looking to offload surplus?"'
        : vRole === 'cyclopse_vendor_crafting'
          ? '"Bring me salvaged components, blueprints, or spare scrap. My anvil tunes weapon hardware, chassis sub-systems, and Dwarf Forge plate to your frame’s weight."'
          : vRole === 'cyclopse_vendor_magitech'
            ? '"Ten shards into one pure cut, or a factory-tuned Magitech relic calibrated for your reactor. Mind the resonance balance—power always asks its price."'
            : vRole === 'cyclopse_vendor_legendary'
              ? '"Only folklore relics and their true companion artifacts belong on this inner crucible. Bring both halves and we will wake their sleeping oaths."'
              : vRole === 'npc_oswin'
                ? '"Master Oswin here. I keep a small rotating rack of forged blades, spears, and shields ready between raids. Rest at a hearth or travel sectors and I’ll have fresh pieces hammered out."'
                : vRole === 'npc_mirella'
                  ? '"Mirella of the Bog. Keep your frame sealed against the rot—I’ve brewed restorative tonics and set aside a handful of light arms I pulled from the marsh."'
                  : vRole === 'npc_aldous'
                    ? '"Old Aldous, Archivist. I catalogue curios, casters, and dorsal rigs recovered from fallen outriders. Look over today’s ledger, or sell me any spare hardware you don’t field."'
                    : vRole === 'npc_caelum'
                      ? '"Peace upon your hull, traveler. The bell-tower holds sanctified arms and Grail tonics for those who stand against the fog. Browse the vestry stores if you have need."'
                      : vRole === 'npc_elspeth'
                        ? '"May the bell’s vigil steady you, Iron Knight. The West Cathedral Sanctum answers only one who bears the three Bog Knight Relics."'
                        : vRole === 'npc_garrick' || vRole === 'npc_guard' || vRole === 'npc_hale'
                          ? state.flags?.bedivere_ring_choice === 'taken'
                            ? '"Hold right there, Iron Frame... what is that silver signet gleaming in your gauntlet?"'
                            : state.flags?.border_town_raid_victory
                              ? '"Border Town still stands because of your steel. Ask if you need the northern bog route to the Cathedral breach."'
                              : '"Keep your weapon raised, pilot. Orc raiding bands still probe the outer palisade."'
                          : '"Rough times out in the mire, pilot. I’ve got a few salvaged weapons and flasks laid out if you want to browse—or sell me what you’ve outgrown."';

    const menuOptions: Array<{ id: string; label: string }> = [];
    if (vendorProfile && vendorId) {
      menuOptions.push({
        id: `vendor_open:${vendorId}`,
        label: vendorProfile.isForgeSpecialist
          ? `Open ${vendorProfile.shortTitle.replace(/^\d+\.\s*/, '')} Menu`
          : 'Open Vendor Menu (Buy & Sell)',
      });
    }
    menuOptions.push({
      id: `npc_talk:${nearbyCalmNpc.id}`,
      label:
        nearbyCalmNpc.isLoyalist &&
        state.flags?.bedivere_ring_choice !== 'taken' &&
        !state.lootedCaches[`npc_gift:${nearbyCalmNpc.id}`]
          ? 'Speak & Receive Quartermaster Aid'
          : 'Speak / Ask for News',
    });
    menuOptions.push({ id: 'inspect', label: 'Inspect' });
    menuOptions.push({ id: 'leave', label: 'Step Back' });

    return openFilteredContextMenu({
      title: vendorProfile ? vendorProfile.fullTitle : displayName.toUpperCase(),
      speakerRole: vendorProfile
        ? vendorProfile.locationLabel
        : nearbyCalmNpc.isLoyalist
          ? 'Camelot Loyalist Watch'
          : 'Border Town Resident',
      dialogueText: npcGreeting,
      accentColor: vendorProfile?.accentColor || (nearbyCalmNpc.isLoyalist ? '#7dd3fc' : '#fbbf24'),
      targetType: 'npc',
      targetKey: `${effectiveRoom}:npc:${nearbyCalmNpc.id}`,
      x: nearbyCalmNpc.x,
      y: nearbyCalmNpc.y,
      entityId: nearbyCalmNpc.id,
      selectedIndex: 0,
      options: menuOptions,
    });
  }

  if ((currentTile === 'D' || facingTile === 'D') && state.room === '-4,0') {
    const dx = facingTile === 'D' ? ax : tx;
    const dy = facingTile === 'D' ? ay : ty;
    return openFilteredContextMenu({
      title: 'TRAINING BAY HATCH',
      targetType: 'drop_pod',
      targetKey: `${state.room}:D:${dx},${dy}`,
      tx: dx,
      ty: dy,
      x: dx * TILE_SIZE + 8,
      y: dy * TILE_SIZE + 8,
      selectedIndex: 0,
      options: [
        {
          id: 'primary',
          label: state.room === '-4,0' ? 'Return to World' : 'Enter Training Room',
        },
        { id: 'inspect', label: 'Inspect' },
        { id: 'leave', label: 'Step Back' },
      ],
    });
  }

  if (currentTile === 'A' || facingTile === 'A') {
    const cx = facingTile === 'A' ? ax : tx;
    const cy = facingTile === 'A' ? ay : ty;
    state.flags.campfire_unlocked = true;
    state.flags.first_campfire_found = true;
    syncStateGates(state);
    const isLit = Boolean(state.flags.first_campfire_lit);
    const options = [
      {
        id: 'primary',
        label:
          effectiveRoom === '0,0' && !isLit
            ? 'Kindle the Hearth'
            : 'Rest by the Fire',
      },
      {
        id: 'world_map_campfire',
        label: 'Open Planet Map (Travel)',
      },
      { id: 'inspect', label: 'Inspect' },
      { id: 'leave', label: 'Step Back' },
    ];
    return openFilteredContextMenu({
      title:
        effectiveRoom === '0,0' && !isLit
          ? 'ASHEN STONE RING'
          : 'WAYSTATION HEARTH',
      targetType: 'campfire',
      targetKey: `${effectiveRoom}:A:${cx},${cy}`,
      tx: cx,
      ty: cy,
      x: cx * TILE_SIZE + 8,
      y: cy * TILE_SIZE + 8,
      selectedIndex: 0,
      options,
    });
  }

  if (currentTile === 'Q' || facingTile === 'Q') {
    const qx = facingTile === 'Q' ? ax : tx;
    const qy = facingTile === 'Q' ? ay : ty;
    const dngInfo = parseBogDungeonRoomCoord(effectiveRoom);

    if (
      effectiveRoom === '3,2' ||
      effectiveRoom === '4,2' ||
      effectiveRoom === '2,1' ||
      effectiveRoom === '8,-1' ||
      effectiveRoom === '8,1' ||
      effectiveRoom === '8,2' ||
      effectiveRoom === '9,-1'
    ) {
      const loopDepth = Math.max(
        1,
        Number(state.flags?.dng_depth_dng_looping || state.flags?.bog_dungeon_loop || 1)
      );
      const linDepth = Math.max(1, Number(state.flags?.dng_depth_dng_linear || 1));
      const rndDepth = Math.max(1, Number(state.flags?.dng_depth_dng_roundhouse || 1));
      return openFilteredContextMenu({
        title: `MULTI-FLOOR KEEP & CRYPT CONDUIT [${effectiveRoom}]`,
        subtitle:
          'Select a multi-floor dungeon layout to dive into, or open the Æther Map for world transit.',
        targetType: 'waygate',
        targetKey: `${effectiveRoom}:Q:${qx},${qy}`,
        tx: qx,
        ty: qy,
        x: qx * TILE_SIZE + 8,
        y: qy * TILE_SIZE + 8,
        selectedIndex: 0,
        options: [
          {
            id: 'dungeon_enter:dng_looping',
            label: `Enter Looping Dungeon (Sunken Crypts · 4F Hybrid + Task Gates · Depth ${loopDepth})`,
          },
          {
            id: 'dungeon_enter:dng_linear',
            label: `Enter Linear Dungeon (Sunken Spire · 4F Linear 1234/4321 · Depth ${linDepth})`,
          },
          {
            id: 'dungeon_enter:dng_roundhouse',
            label: `Enter Roundhouse Dungeon (Cathedral Ring · 2F 3×3 & 4×4 Rings · Depth ${rndDepth})`,
          },
          {
            id: 'world_map_waygate',
            label: 'Open Æther Map (World Transit)',
          },
          { id: 'leave', label: 'Step Back' },
        ],
      });
    }

    if (dngInfo) {
      const currentDepth = Math.max(
        1,
        Number(
          state.flags?.[`dng_depth_${dngInfo.dungeonId}`] ||
            state.flags?.bog_dungeon_loop ||
            1
        )
      );
      const hostileRemaining = state.enemies.some(
        (e) => e.faction !== 'poe' && e.faction !== 'npc'
      );
      if (dngInfo.isBossRoom && hostileRemaining) {
        soundSystem.playMenuBeep();
        _ctx.say(
          'THE FLOOR GUARDIAN’S ÆTHER SIGNATURE LOCKS THE CONDUIT — DEFEAT THE GUARDIAN FIRST!'
        );
        notifyOrionStateChange();
        return true;
      }

      const conduitOptions: Array<{ id: string; label: string }> = [];
      if (dngInfo.isFinalRoom) {
        conduitOptions.push({
          id: `dungeon_advance_depth:${dngInfo.dungeonId}`,
          label: `Advance to Depth ${currentDepth + 1} (Reset & Escalate Dungeon)`,
        });
      }
      if (dngInfo.descendTargetCoord) {
        const downCell = parseBogDungeonRoomCoord(dngInfo.descendTargetCoord);
        conduitOptions.push({
          id: `dungeon_transit:${dngInfo.descendTargetCoord}`,
          label: `Descend to B${downCell?.floor || dngInfo.floor + 1}F (Room [${(downCell?.cellLabel || '1').toUpperCase()}])`,
        });
      }
      if (dngInfo.ascendTargetCoord) {
        const upCell = parseBogDungeonRoomCoord(dngInfo.ascendTargetCoord);
        conduitOptions.push({
          id: `dungeon_transit:${dngInfo.ascendTargetCoord}`,
          label: `Ascend to B${upCell?.floor || dngInfo.floor - 1}F (Room [${(upCell?.cellLabel || '1').toUpperCase()}])`,
        });
      }
      conduitOptions.push({
        id: 'dungeon_extract',
        label: 'Extract to Surface Campfire [3,2]',
      });
      conduitOptions.push({ id: 'leave', label: 'Step Back' });

      return openFilteredContextMenu({
        title: `${dngInfo.dungeonName.toUpperCase()} · B${dngInfo.floor}F CONDUIT (DEPTH ${currentDepth})`,
        targetType: 'waygate',
        targetKey: `${effectiveRoom}:Q:${qx},${qy}`,
        tx: qx,
        ty: qy,
        x: qx * TILE_SIZE + 8,
        y: qy * TILE_SIZE + 8,
        selectedIndex: 0,
        options: conduitOptions,
      });
    }

    return openFilteredContextMenu({
      title: 'COLOSSAL WAYGATE',
      targetType: 'waygate',
      targetKey: `${effectiveRoom}:Q:${qx},${qy}`,
      tx: qx,
      ty: qy,
      x: qx * TILE_SIZE + 8,
      y: qy * TILE_SIZE + 8,
      selectedIndex: 0,
      options: [
        {
          id: 'world_map_waygate',
          label: 'Open Æther Map (World Transit)',
        },
        { id: 'primary', label: 'Step Through Conduit' },
        { id: 'inspect', label: 'Inspect' },
        { id: 'leave', label: 'Step Back' },
      ],
    });
  }

  if (facingTile === 'S' || currentTile === 'S') {
    const sx = facingTile === 'S' ? ax : tx;
    const sy = facingTile === 'S' ? ay : ty;
    const scoutKey = `scout:${effectiveRoom}`;
    if (
      !state.lootedCaches[scoutKey] ||
      !state.flags.bedivere_ring_choice ||
      state.flags.bedivere_ring_choice === 'pending'
    ) {
      return openFilteredContextMenu({
        title: 'FALLEN SILVER GIANT',
        targetType: 'scout',
        targetKey: `${effectiveRoom}:S:${sx},${sy}`,
        tx: sx,
        ty: sy,
        x: sx * TILE_SIZE + 8,
        y: sy * TILE_SIZE + 8,
        selectedIndex: 0,
        options: [
          {
            id: 'primary',
            label: !state.lootedCaches[scoutKey]
              ? 'Search the Remains'
              : 'Take the Signet Ring',
          },
          { id: 'inspect', label: 'Inspect' },
          { id: 'leave', label: 'Step Back' },
        ],
      });
    }
  }

  if (
    facingTile === 'C' ||
    facingTile === 'V' ||
    currentTile === 'C' ||
    currentTile === 'V'
  ) {
    const isFacingCache = facingTile === 'C' || facingTile === 'V';
    const cx = isFacingCache ? ax : tx;
    const cy = isFacingCache ? ay : ty;
    const tileChar = isFacingCache ? facingTile : currentTile;
    const isChest = tileChar === 'V';
    if (!isRoomCacheLooted(state, cx, cy)) {
      return openFilteredContextMenu({
        title: isChest ? 'SUNKEN RELIQUARY' : 'MIRE CACHE',
        targetType: isChest ? 'chest' : 'cache',
        targetKey: `${state.room}:cache:${cx},${cy}`,
        tx: cx,
        ty: cy,
        x: cx * TILE_SIZE + 8,
        y: cy * TILE_SIZE + 8,
        selectedIndex: 0,
        options: [
          {
            id: 'primary',
            label: isChest ? 'Open Reliquary' : 'Search Cache',
          },
          {
            id: 'inspect',
            label: 'Inspect',
          },
          { id: 'leave', label: 'Step Back' },
        ],
      });
    }
  }

  if (
    facingTile === '1' ||
    facingTile === '2' ||
    facingTile === '3' ||
    facingTile === '!' ||
    currentTile === '!'
  ) {
    const sx =
      facingTile === '1' || facingTile === '2' || facingTile === '3' || facingTile === '!'
        ? ax
        : tx;
    const sy =
      facingTile === '1' || facingTile === '2' || facingTile === '3' || facingTile === '!'
        ? ay
        : ty;
    if ((facingTile === '!' || currentTile === '!') && (effectiveRoom === '2,1' || state.room === '2,1')) {
      const relicCount = countRecoveredBogKnightRelics(state.inventorySlots, state.flags);
      return openFilteredContextMenu({
        title: 'LAKE SHRINE PEDESTAL',
        targetType: 'water',
        targetKey: '2,1:lady_of_the_lake_pedestal',
        tx: sx,
        ty: sy,
        x: sx * TILE_SIZE + 8,
        y: sy * TILE_SIZE + 8,
        selectedIndex: 0,
        options: [
          {
            id: 'primary',
            label:
              relicCount >= 3
                ? 'Offer the Three Relics (Summon Lady of the Lake)'
                : `Examine Relic Recesses (${relicCount}/3 Bog Knight Relics)`,
          },
          { id: 'inspect', label: 'Inspect' },
          { id: 'leave', label: 'Step Back' },
        ],
      });
    }
    return openFilteredContextMenu({
      title: state.room === '-4,0' ? 'DIAGNOSTIC TERMINAL' : 'IRON COUNTERWEIGHT',
      targetType: 'switch',
      targetKey: `${state.room}:switch:${sx},${sy}`,
      tx: sx,
      ty: sy,
      x: sx * TILE_SIZE + 8,
      y: sy * TILE_SIZE + 8,
      selectedIndex: 0,
      options: [
        {
          id: 'primary',
          label: state.room === '-4,0' ? 'Activate Terminal' : 'Pull Lever',
        },
        { id: 'inspect', label: 'Inspect' },
        { id: 'leave', label: 'Step Back' },
      ],
    });
  }

  if (facingTile === 'G' || currentTile === 'G' || facingTile === 'M' || currentTile === 'M') {
    const gx = facingTile === 'G' || facingTile === 'M' ? ax : tx;
    const gy = facingTile === 'G' || facingTile === 'M' ? ay : ty;
    const isCathedral = facingTile === 'M' || currentTile === 'M';
    let menuTitle = isCathedral ? 'VESTIBULE THRESHOLD SEAL' : 'IRON PERIMETER GATE';
    let primaryLabel = isCathedral ? 'Cross Vestibule Threshold' : 'Unbar the Gate';

    if (isChunkedExpanseRoom(state.room) && !isCathedral) {
      if (gx >= 67 && gx <= 72 && gy >= 108 && gy <= 113) {
        menuTitle = 'SUNKEN RELIQUARY VESTIBULE (SIR PERCIVAL)';
        primaryLabel =
          ty >= 112
            ? 'Gate Sealed Until Sir Percival Is Defeated'
            : 'Enter Sunken Reliquary Mini-Dungeon (Seals Behind You)';
      } else if (gx >= 127 && gx <= 132 && gy >= 135 && gy <= 140) {
        menuTitle = 'DROWNED CHAPEL VESTIBULE (SIR TRISTAN)';
        primaryLabel =
          ty >= 139
            ? 'Gate Sealed Until Sir Tristan Is Defeated'
            : 'Enter Drowned Chapel Mini-Dungeon (Seals Behind You)';
      } else if (gx >= 140 && gx <= 145 && gy >= 33 && gy <= 38) {
        menuTitle = 'SUNKEN WATCHTOWER VESTIBULE (SIR BORS)';
        primaryLabel =
          tx >= 144
            ? 'Gate Sealed Until Sir Bors Is Defeated'
            : 'Enter Sunken Watchtower Mini-Dungeon (Seals Behind You)';
      } else if (gx >= 150 && gx <= 155 && gy >= 87 && gy <= 92) {
        menuTitle = 'EASTERN ORC RAVINE VESTIBULE';
        primaryLabel =
          tx >= 154
            ? 'Gate Sealed Until First Orc Party Is Defeated'
            : 'Enter Eastern Orc Ravine Mini-Dungeon (Seals Behind You)';
      }
    } else if (!isCathedral && (effectiveRoom === 'cath_d1' || state.room === 'cath_d1')) {
      menuTitle = 'CATHEDRAL SANCTUM VESTIBULE (GRAIL KNIGHTS)';
      primaryLabel =
        tx < gx
          ? 'Gate Sealed Until Grail Knights Are Defeated'
          : 'Enter Cathedral Sanctum Mini-Dungeon (Seals Behind You)';
    } else if (!isCathedral && (effectiveRoom === 'wcath_d1' || state.room === 'wcath_d1')) {
      const hasAllRelics = countRecoveredBogKnightRelics(state.inventorySlots, state.flags) >= 3;
      menuTitle = 'WEST CATHEDRAL SUB-VAULT VESTIBULE (LADY OF THE LAKE)';
      primaryLabel =
        ty > gy && hasAllRelics
          ? 'Gate Sealed Until Lady of the Lake Is Defeated'
          : 'Cross Sub-Vault Vestibule Threshold';
    } else if (isCathedral) {
      if (effectiveRoom === '2,2') {
        menuTitle = 'NORTH CATHEDRAL ARCHWAY';
        primaryLabel = 'Enter Cathedral District [5,0]';
      } else if (effectiveRoom === '4,2' || effectiveRoom === '3,2') {
        menuTitle = 'CRYPT DUNGEON VESTIBULE';
        primaryLabel = 'Unseal Dungeon Vestibule Archway';
      } else if (effectiveRoom === '5,0') {
        const status = evaluateCathedralDoorStatus(state);
        menuTitle = 'CATHEDRAL SANCTUM PORTAL';
        primaryLabel = status.canOpen
          ? 'Unseal Cathedral Sanctum Portal'
          : 'Examine Cathedral Master Seal';
      }
    }

    return openFilteredContextMenu({
      title: menuTitle,
      targetType: isCathedral ? 'cathedral_gate' : 'gate',
      targetKey: `${effectiveRoom}:gate:${gx},${gy}`,
      tx: gx,
      ty: gy,
      x: gx * TILE_SIZE + 8,
      y: gy * TILE_SIZE + 8,
      selectedIndex: 0,
      options: [
        {
          id: 'primary',
          label: primaryLabel,
        },
        { id: 'inspect', label: 'Inspect' },
        { id: 'leave', label: 'Step Back' },
      ],
    });
  }

  return false;
}

/**
 * Executes `executeContextMenuOption` (execute context menu option) in `tutorialSystem.ts`. Mutates `state: OrionState`.
 */
export function executeContextMenuOption(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext,
  optionIndexOverride?: number
): boolean {
  const menu = state.contextMenu;
  if (!menu) return false;

  const idx =
    optionIndexOverride !== undefined ? optionIndexOverride : menu.selectedIndex;
  const chosen = menu.options[idx] || menu.options[0];
  state.contextMenu = null;

  if (!chosen || chosen.id === 'leave') {
    soundSystem.playMenuBeep();
    notifyOrionStateChange();
    return false;
  }

  if (chosen.id === 'lantern_return_campfire') {
    return returnToLastCampfireViaLantern(rooms, state, ctx);
  }

  if (chosen.id === 'respawn_shrine') {
    const anchor = state.activeShrineAnchor || state.spawnAnchor;
    const roomLabel =
      state.activeShrineAnchor?.label ||
      state.activeShrineAnchor?.effectiveRoom ||
      anchor.room;
    rebootAtSpawnAnchor(
      rooms,
      state,
      ctx,
      `RECONSTRUCTED AT ACTIVE LOCAL SHRINE — ${String(roomLabel).toUpperCase()}.`,
      anchor,
      Boolean(state.activeShrineAnchor)
    );
    return true;
  }

  if (chosen.id === 'respawn_campfire' || chosen.id === 'respawn_lantern') {
    clearActiveShrineAnchor(state);
    rebootAtSpawnAnchor(
      rooms,
      state,
      ctx,
      'CRITICAL INTEGRITY FAILURE — RECONSTRUCTED AT LAST CAMPFIRE WAYSTATION.',
      state.spawnAnchor,
      false
    );
    return true;
  }

  // Poe Companion Choice Handlers: Accept, Decline, or Attack
  if (chosen.id === 'poe_accept') {
    state.flags = state.flags || {};
    state.flags.poe_state = 'companion';
    state.flags.poe_lantern_gift = true;
    state.flags.campfire_unlocked = true;
    state.flags.bog_exit_revealed = true;
    state.poeCompanion = {
      x: menu.x ?? state.x,
      y: menu.y ?? state.y - 10,
      z: 10,
      vx: 0,
      vy: 0,
      hoveringObjective: false,
    };
    state.enemies = state.enemies.filter((e) => e.type !== 'bog_poe');
    if (state.hibernatedChunkEnemies) {
      for (const k of Object.keys(state.hibernatedChunkEnemies)) {
        state.hibernatedChunkEnemies[k] = state.hibernatedChunkEnemies[k].filter(
          (e) => e.type !== 'bog_poe'
        );
      }
    }
    unlockLevel2SecondaryWeapon(state);
    for (const e of state.enemies) {
      if (
        e.type === 'bog_wurm' ||
        e.type === 'bog_wurm_queen' ||
        e.type === 'bog_wurm_hivelord'
      ) {
        e.isSubmerged = false;
      }
    }
    syncStateGates(state);
    soundSystem.playPowerup();
    state.contextMenu = {
      title: 'WANDERING POE SPIRIT',
      speakerRole: 'Companion Bonded',
      dialogueText:
        'The little flame bobs eagerly and drifts to your shoulder, its warmth answering the hum in your chest. It casts a pale cyan spark toward the cold hearth stones.',
      accentColor: '#67e8f9',
      targetType: 'poe',
      selectedIndex: 0,
      options: [{ id: 'leave', label: 'Continue' }],
    };
    notifyOrionStateChange();
    return true;
  }

  if (chosen.id === 'poe_decline') {
    state.flags = state.flags || {};
    state.flags.poe_state = 'declined';
    state.flags.poe_lantern_gift = false;
    state.flags.campfire_unlocked = true;
    state.flags.bog_exit_revealed = true;
    state.poeCompanion = undefined;
    unlockLevel2SecondaryWeapon(state);
    for (const e of state.enemies) {
      if (
        e.type === 'bog_wurm' ||
        e.type === 'bog_wurm_queen' ||
        e.type === 'bog_wurm_hivelord'
      ) {
        e.isSubmerged = false;
      }
    }
    syncStateGates(state);
    soundSystem.playSelect();
    state.contextMenu = {
      title: 'WANDERING POE SPIRIT',
      speakerRole: 'Æther Wisp · Bog Clearing',
      dialogueText:
        'The spirit dims in quiet understanding, gesturing once toward the cold hearth stones before settling softly back among the reeds.',
      accentColor: '#67e8f9',
      targetType: 'poe',
      selectedIndex: 0,
      options: [{ id: 'leave', label: 'Continue' }],
    };
    notifyOrionStateChange();
    return true;
  }

  if (chosen.id === 'poe_attack') {
    state.flags = state.flags || {};
    const targetPoe = state.enemies.find(
      (e) => e.type === 'bog_poe' && (menu.entityId === undefined || e.id === menu.entityId)
    );
    if (targetPoe) {
      targetPoe.frame.integrity = 0;
      targetPoe.hurt = 0.3;
    } else {
      state.flags.poe_state = 'killed';
      state.flags.campfire_unlocked = true;
      state.flags.bog_exit_revealed = true;
      state.poeCompanion = undefined;
      addOrionInventoryItem(state, 'corrupted_shard', 1);
      state.contextMenu = {
        title: 'SHATTERED WISP',
        speakerRole: 'Bog Clearing',
        dialogueText:
          'The fragile flame shatters into cold ash, leaving a crystalline Corrupted Shard resting in the mire.',
        accentColor: '#f87171',
        targetType: 'poe',
        selectedIndex: 0,
        options: [{ id: 'leave', label: 'Continue' }],
      };
    }
    unlockLevel2SecondaryWeapon(state);
    syncStateGates(state);
    soundSystem.playExplosion();
    notifyOrionStateChange();
    return true;
  }

  if (chosen.id.startsWith('npc_talk:')) {
    const targetId = Number(chosen.id.slice('npc_talk:'.length));
    const npc =
      state.enemies.find((e) => e.id === targetId) ||
      state.enemies.find(
        (e) =>
          e.type === 'town_npc' &&
          e.npcDisposition !== 'feral' &&
          Math.hypot(e.x - state.x, e.y - state.y) < 32
      );
    if (npc) {
      const roleId = npc.npcRoleId || '';
      const vendorId = resolveVendorModalIdForNpc(roleId, npc.isLoyalist);
      const vendorProfile = vendorId ? ORION_VENDOR_PROFILES[vendorId] : null;
      const speakerName = npc.name.split(' (')[0].toUpperCase();
      let dialogueLine = '';
      let accent = vendorProfile?.accentColor || (npc.isLoyalist ? '#7dd3fc' : '#fbbf24');

      if (npc.isLoyalist) {
        if (state.flags.bedivere_ring_choice === 'taken') {
          npc.provokedByPlayer = true;
          npc.npcDisposition = 'feral';
          npc.faction = 'hostile';
          soundSystem.playMenuBeep();
          accent = '#ef4444';
          dialogueLine =
            '"That’s Sir Bedivere’s signet ring in your iron grip! You robbed a fallen knight’s corpse—draw your weapon!"';
        } else if (!state.lootedCaches[`npc_gift:${npc.id}`]) {
          state.lootedCaches[`npc_gift:${npc.id}`] = true;
          addOrionInventoryItem(state, 'demantoid_flask', 1);
          const giftedHeater = unlockEquipmentItem(state, 'heater_shield');
          soundSystem.playPowerup();
          dialogueLine = giftedHeater
            ? '"Word reached us that you left Sir Bedivere’s ring in peace. Honor is rare out in the fog—take this Heater Shield and a Demantoid Repair Flask for the road ahead."'
            : '"Word reached us that you left Sir Bedivere’s ring in peace. Take this Demantoid Repair Flask for the road ahead."';
        } else if (state.flags.border_town_raid_victory) {
          soundSystem.playSelect();
          dialogueLine =
            '"We charted the safe northern bog route to the NW Cathedral Courtyard Breach [2,2]. Claim the three Bog Knight Relics held by Sir Percival [-1,2], Sir Tristan [1,2], and Sir Bors [2,-2] to unseal the West Cathedral Sanctum."';
        } else if (roleId === 'npc_elspeth') {
          soundSystem.playSelect();
          dialogueLine =
            '"The West Cathedral Sanctum [2,1] only answers one who bears the three Bog Knight Relics. Listen for the bell when the mist thickens."';
        } else {
          soundSystem.playSelect();
          dialogueLine =
            '"Defend Border Town from the Orc raiding party and our scouts will chart the safe northern bog trail straight to the NW Cathedral Courtyard Breach [2,2]."';
        }
      } else if (isCyclopeanVendorRoleId(roleId)) {
        soundSystem.playSelect();
        dialogueLine =
          roleId === 'cyclopse_vendor_custom'
            ? '"My rotating rack refreshes whenever you rest by a Waystation Hearth or travel to a new sector. Stronger frames and heavier ordnance cost more Scrap, and I’ll buy back any spare gear you’ve outgrown."'
            : roleId === 'cyclopse_vendor_crafting'
              ? '"Bring Dwarf Forge armor blueprints from the bog bosses and components from your expeditions. Properly tuned parts matter more than raw bulk."'
              : roleId === 'cyclopse_vendor_magitech'
                ? '"Ten raw gemstones transmute into one precision stone of your choosing. Pair your Magitech weapon with a resonance gem that fits your reactor."'
                : '"Excalibur seeks Avalon’s scabbard, Yawarakai-Te answers Juuchi Yosamu, and Aegis remembers Medusa’s gaze. Bring them here when you are ready."';
      } else if (state.flags.border_town_raid_victory) {
        soundSystem.playSelect();
        dialogueLine =
          '"Thank you for holding the palisade against those raiders! Follow the northern bog perimeter [3,-2 -> 2,-2] toward the NW Courtyard Breach [2,2]—and check my rotating wares whenever you return from a haul."';
      } else {
        soundSystem.playSelect();
        dialogueLine =
          roleId === 'npc_oswin'
            ? '"I hammer out 4 to 6 pieces each rest cycle from whatever alloy reaches town. Higher-power blades cost more Scrap, but I’ll always pay fair coin for spare weapons you bring back."'
            : roleId === 'npc_mirella'
              ? '"The mire eats careless iron. Keep a Demantoid or Grail flask on your belt, and check back after resting at a Waystation when my fresh stock arrives."'
              : roleId === 'npc_aldous'
                ? '"Every relic carries an imprint of its maker’s power. Rest at a Waystation or cross into another sector and my couriers will bring new curios to the table."'
                : roleId === 'npc_caelum'
                  ? '"Even in this fog, good steel and clean tonics keep the dark at bay. Browse the vestry stores anytime you pass through."'
                  : '"Every time you rest at a Waystation or change sectors I turn over my salvage table with 4 to 6 fresh pieces. Open my shop if you want to buy or sell."';
      }

      const replyOptions: Array<{ id: string; label: string }> = [];
      if (vendorId && npc.npcDisposition !== 'feral') {
        replyOptions.push({
          id: `vendor_open:${vendorId}`,
          label: 'Open Vendor Menu (Buy & Sell)',
        });
      }
      replyOptions.push({ id: 'leave', label: 'Close Dialogue' });

      state.contextMenu = {
        title: vendorProfile ? vendorProfile.fullTitle : speakerName,
        speakerRole: vendorProfile
          ? vendorProfile.locationLabel
          : npc.isLoyalist
            ? 'Camelot Loyalist Watch'
            : 'Border Town Resident',
        dialogueText: dialogueLine,
        accentColor: accent,
        targetType: 'npc',
        entityId: npc.id,
        selectedIndex: 0,
        options: replyOptions,
      };
      notifyOrionStateChange();
      return true;
    }
  }

  if (chosen.id.startsWith('vendor_open:')) {
    const vendorRole = chosen.id.slice('vendor_open:'.length);
    if (isOrionVendorModalId(vendorRole)) {
      state.activeVendorModal = vendorRole;
      soundSystem.playSelect();
      notifyOrionStateChange();
      return true;
    }
  }

  if (chosen.id === 'campfire_gem_exchange') {
    state.activeVendorModal = 'cyclopse_vendor_magitech';
    soundSystem.playSelect();
    notifyOrionStateChange();
    return true;
  }

  if (chosen.id === 'world_map_campfire') {
    state.flags = state.flags || {};
    state.flags.campfire_unlocked = true;
    state.flags.first_campfire_lit = true;
    syncRoomHierarchyState(state);
    const areaDef = getAreaDefinition(state.areaId);
    const currentWsId = areaDef.waystation?.id;
    state.discoveredWaystations = (state.discoveredWaystations || []).filter(
      (id) => id !== 'ws_bog_drop_pod'
    );
    if (currentWsId && !state.discoveredWaystations.includes(currentWsId)) {
      state.discoveredWaystations.push(currentWsId);
    }
    state.worldMapModalMode = 'campfire';
    soundSystem.playSelect();
    notifyOrionStateChange();
    return true;
  }

  if (chosen.id === 'dungeon_enter' || chosen.id.startsWith('dungeon_enter:')) {
    const targetDngId = chosen.id.includes(':')
      ? chosen.id.split(':')[1]
      : 'dng_looping';
    const spec = getDungeonMapSpec(targetDngId);
    const firstRoomCoord = spec.floors[0]?.rooms[0]?.coord || 'dng_f1_r1';
    const currentDepth = Math.max(
      1,
      Number(
        state.flags?.[`dng_depth_${spec.dungeonId}`] ||
          state.flags?.bog_dungeon_loop ||
          1
      )
    );
    return enterDungeonRoomByCoord(
      rooms,
      state,
      firstRoomCoord,
      currentDepth,
      true,
      ctx
    );
  }

  if (chosen.id.startsWith('dungeon_transit:')) {
    const targetRoomCoord = chosen.id.slice('dungeon_transit:'.length);
    const targetCell = parseBogDungeonRoomCoord(targetRoomCoord);
    const currentDepth = Math.max(
      1,
      Number(
        (targetCell && state.flags?.[`dng_depth_${targetCell.dungeonId}`]) ||
          state.flags?.bog_dungeon_loop ||
          1
      )
    );
    return enterDungeonRoomByCoord(
      rooms,
      state,
      targetRoomCoord,
      currentDepth,
      false,
      ctx
    );
  }

  if (chosen.id.startsWith('dungeon_advance_depth:') || chosen.id === 'dungeon_loop_deeper') {
    const targetDngId = chosen.id.includes(':')
      ? chosen.id.split(':')[1]
      : parseBogDungeonRoomCoord(getEffectiveRoomCoord(state))?.dungeonId || 'dng_looping';
    const spec = getDungeonMapSpec(targetDngId);
    const firstRoomCoord = spec.floors[0]?.rooms[0]?.coord || 'dng_f1_r1';
    const currentDepth = Math.max(
      1,
      Number(
        state.flags?.[`dng_depth_${spec.dungeonId}`] ||
          state.flags?.bog_dungeon_loop ||
          1
      )
    );
    return enterDungeonRoomByCoord(
      rooms,
      state,
      firstRoomCoord,
      currentDepth + 1,
      true,
      ctx
    );
  }

  if (chosen.id === 'dungeon_next_floor') {
    const dngInfo = parseBogDungeonRoomCoord(getEffectiveRoomCoord(state));
    const targetCoord = dngInfo?.descendTargetCoord || 'dng_f2_r1';
    const currentDepth = Math.max(
      1,
      Number(
        (dngInfo && state.flags?.[`dng_depth_${dngInfo.dungeonId}`]) ||
          state.flags?.bog_dungeon_loop ||
          1
      )
    );
    return enterDungeonRoomByCoord(rooms, state, targetCoord, currentDepth, false, ctx);
  }

  if (chosen.id === 'dungeon_extract') {
    return extractFromBogSunkenCryptToCampfire(rooms, state, ctx);
  }

  if (chosen.id === 'world_map_waygate') {
    syncRoomHierarchyState(state);
    for (const wg of Object.values(WAYGATE_REGISTRY)) {
      if (!state.discoveredWaygates?.includes(wg.id)) {
        state.discoveredWaygates = [...(state.discoveredWaygates || []), wg.id];
      }
    }
    state.frame.integrity = state.frame.maxIntegrity || 200;
    state.frame.state = 'Operational';
    state.armor.durability = state.armor.maxDurability;
    state.shields.capacity = state.shields.maxCapacity;
    state.shields.overloaded = false;
    state.heat = 0;
    state.worldMapModalMode = 'waygate';
    soundSystem.playSelect();
    notifyOrionStateChange();
    return true;
  }

  if (chosen.id === 'inspect') {
    soundSystem.playSelect();
    state.inspectedObjects = state.inspectedObjects || {};
    state.inspectedObjects[menu.targetType] = true;
    const inspectMessages: Record<string, string> = {
      chest:
        'AN IRON-BOUND RELIQUARY HALF-SWALLOWED BY PEAT AND ROOTS. SOMETHING CRYSTALLINE HUMS FAINTLY INSIDE.',
      cache:
        'A WATERLOGGED CANVAS SATCHEL WEDGED BENEATH TANGLED CYPRESS ROOTS AND MOSSY STONE.',
      campfire:
        getEffectiveRoomCoord(state) === '0,0' && !state.flags?.first_campfire_lit
          ? 'CHARRED FLAGSTONES COLD TO THE TOUCH. FAINT BLUE EMBERS LINGER WHERE THE REED-SPIRIT GAZES.'
          : 'A STEADY GOLDEN FLAME DANCES OVER THE STONES. STANDING NEAR IT CALMS THE STRANGE HUM DEEP IN YOUR CHEST.',
      poe:
        'A TREMBLING WISP OF LIVING ÆTHER. IT WARMS THE HEAVY IRON OF YOUR FINGERS AND GLANCES TOWARD THE ASHEN HEARTH.',
      lantern:
        'A WROUGHT-IRON WAYFARER LANTERN. ONCE KINDLED BY A POE COMPANION IT BURNS FOREVER TO MARK EXPLORED GROUND AND CAN WARP YOU BACK TO YOUR LAST CAMPFIRE.',
      shrine:
        'A CARVED SANCTUM SHRINE. YOUR POE COMPANION AUTOMATICALLY LIGHTS IT UPON ENTERING A MINI-DUNGEON OR BOSS ARENA TO HOLD A TEMPORARY LOCAL RESPAWN POINT.',
      waygate:
        'A TOWERING RING OF ANCIENT STONE THRUMMING WITH LIVING ÆTHER CURRENTS.',
      scout:
        'A HULKING SHELL OF RIVEN SILVER PLATE KNEELING IN THE MIRE—SHAPED STRANGELY LIKE YOUR OWN HEAVY LIMBS. VELLUM NOTES MARK THREE RELICS LOST NEAR THE SOUTHERN WATERS.',
      gate:
        'TOWERING IRON BARS CHOKED WITH BOG VINES. A CORRODED KEYWAY AND FAINT LANTERN-RUNES MARK THE LOCK.',
      cathedral_gate:
        'GREAT CATHEDRAL DOORS CARVED WITH THREE COUNTERWEIGHT LEVERS, FOUR KNIGHTS’ CRESTS, AND THE TOWNSFOLK’S VIGIL.',
      switch:
        'A TARNISHED BRASS COUNTERWEIGHT LEVER; HEAVY CHAINS RUN BENEATH THE FLAGSTONES TOWARD THE CATHEDRAL AND LOCAL PHASE BARRIERS.',
      water:
        'THE DARK BOG WATERS SHIMMER WITH SILVER RIPPLES, ANSWERING THE THREE RELICS YOU CARRY.',
      npc:
        'A WEATHER-WORN SURVIVOR HUDDLED AGAINST THE MIST, WATCHING YOUR TOWERING IRON SILHOUETTE WITH AWE AND CAUTION.',
      drop_pod:
        'THE TRAINING SANDBOX HATCH LEADING BACK TO WHERE YOU STOOD IN THE WORLD.',
    };
    const baseMsg = inspectMessages[menu.targetType] || `${menu.title} — QUIET IN THE MIST.`;
    const featBonusMsg = evaluateInspectionFeatBonus(state, menu.targetType);
    const fullInspectText = featBonusMsg ? `${baseMsg}\n\n${featBonusMsg}` : baseMsg;
    if (menu.targetType === 'npc' || menu.targetType === 'poe') {
      state.contextMenu = {
        title: menu.title,
        speakerRole: menu.speakerRole || 'Observation',
        dialogueText: fullInspectText,
        accentColor: menu.accentColor || '#38bdf8',
        targetType: menu.targetType,
        entityId: menu.entityId,
        selectedIndex: 0,
        options: [{ id: 'leave', label: 'Close' }],
      };
    } else {
      ctx.say(featBonusMsg ? `${baseMsg} · ${featBonusMsg}` : baseMsg);
    }
    saveOrionGame(state);
    notifyOrionStateChange();
    return true;
  }

  return performDirectWorldInteraction(rooms, state, ctx, {
    tx: menu.tx,
    ty: menu.ty,
  });
}

/**
 * Toggles the pilot into or out of the `[-4,0]` Training Room (which houses the Drop-Pod and Waygate),
 * preserving and restoring their exact world coordinates and progression gate state when returning.
 */
export function toggleTrainingSandboxRoom(
  rooms: Record<string, string[]>,
  state: OrionState
): boolean {
  if (!state) return false;
  if (!rooms['-4,0'] && ORION_TUTORIAL_ROOMS['-4,0']) {
    rooms['-4,0'] = ORION_TUTORIAL_ROOMS['-4,0'];
  }
  if (state.room === '-4,0') {
    const saved = state.preTrainingReturnAnchor;
    if (saved && saved.room !== '-4,0') {
      state.room = saved.room;
      state.rx = saved.rx;
      state.ry = saved.ry;
      state.x = saved.x;
      state.y = saved.y;
      state.areaId = saved.areaId;
      if (saved.mapId) state.mapId = saved.mapId;
      if (saved.biomeId) state.biomeId = saved.biomeId;
      if (saved.bypassProgressionGates !== undefined) {
        state.bypassProgressionGates = saved.bypassProgressionGates;
      }
      state.preTrainingReturnAnchor = undefined;
    } else {
      const startPos = getBogStartingClearingSpawnPx();
      state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
      state.rx = -3;
      state.ry = 0;
      state.x = startPos.x;
      state.y = startPos.y;
      state.preTrainingReturnAnchor = undefined;
    }
    state.z = 0;
    state.vz = 0;
    state.vx = 0;
    state.vy = 0;
    state.camX = undefined;
    state.camY = undefined;
    state.camRoomId = undefined;
    state.contextMenu = null;
    state.projectiles = [];
    state.pickups = [];
    state.spawnGraceTimer = 3.0;
    syncRoomHierarchyState(state);
    syncStateGates(state);
    if (isChunkedExpanseRoom(state.room)) {
      updateChunkedRoomStreaming(rooms, state, true);
    } else {
      spawnRoomEnemies(rooms, state);
    }
    soundSystem.playSelect();
    notifyOrionStateChange();
    return false;
  } else {
    state.preTrainingReturnAnchor = {
      room: state.room,
      rx: state.rx,
      ry: state.ry,
      x: state.x,
      y: state.y,
      areaId: state.areaId,
      mapId: state.mapId,
      biomeId: state.biomeId,
      bypassProgressionGates: state.bypassProgressionGates,
    };
    if (isChunkedExpanseRoom(state.room)) {
      hibernateAllActiveExpanseEnemies(state);
    }
    state.room = '-4,0';
    state.rx = -4;
    state.ry = 0;
    state.x = 96;
    state.y = 120;
    state.z = 0;
    state.vz = 0;
    state.vx = 0;
    state.vy = 0;
    state.camX = undefined;
    state.camY = undefined;
    state.camRoomId = undefined;
    state.contextMenu = null;
    state.projectiles = [];
    state.pickups = [];
    state.enemies = [];
    state.bypassProgressionGates = true;
    state.hasBoosterKit = true;
    state.spawnGraceTimer = 3.0;
    syncRoomHierarchyState(state);
    syncStateGates(state);
    spawnRoomEnemies(rooms, state);
    soundSystem.playPowerup();
    notifyOrionStateChange();
    return true;
  }
}

// ─── CAMPFIRE REST FADE-TO-BLACK SEQUENCE & POST-REST STORY HOOKS ────────────

/**
 * Type contract for `CampfireRestStoryHook` (campfire rest story hook) in `tutorialSystem.ts`.
 */
export interface CampfireRestStoryHook {
  id: string;
  onceFlag?: string;
  condition: (
    state: OrionState,
    effectiveRoom: string,
    wasFirstKindle: boolean
  ) => boolean;
  execute: (
    rooms: Record<string, string[]>,
    state: OrionState,
    ctx: OrionCombatContext
  ) => string | void;
}

/**
 * Location-and-flag-keyed registry of post-rest story hooks evaluated at the full-black midpoint of a Campfire Rest sequence.
 */
export const CAMPFIRE_REST_STORY_HOOKS: CampfireRestStoryHook[] = [
  {
    id: 'first_hearth_kindled',
    condition: (_state, effectiveRoom, wasFirstKindle) =>
      effectiveRoom === '0,0' && wasFirstKindle,
    execute: (_rooms, state) => {
      state.flags = state.flags || {};
      state.flags.first_hearth_story_seen = true;
      return 'WARM EMBER LIGHT CATCHES ON THE STONES, PARTING THE EASTERN MIST.';
    },
  },
  {
    id: 'unmet_poe_curious_approach',
    onceFlag: 'story_rest_poe_approached_hearth',
    condition: (state, effectiveRoom) =>
      effectiveRoom === '0,0' &&
      (!state.flags?.poe_state || state.flags.poe_state === 'unmet'),
    execute: (_rooms, state) => {
      const existingPoe = state.enemies.find((e) => e.type === 'bog_poe');
      const targetX = Math.round(state.x);
      const targetY = Math.max(32, Math.round(state.y - 22));
      if (existingPoe) {
        existingPoe.x = targetX;
        existingPoe.y = targetY;
      } else {
        spawnEnemyByType(state, 'bog_poe', targetX, targetY);
      }
      return 'AS THE EMBERS SETTLE, A CURIOUS PALE FLAME DRIFTS TO THE EDGE OF THE FIRELIGHT.';
    },
  },
  {
    id: 'bedivere_three_relics_resonance',
    onceFlag: 'story_rest_lady_water_called',
    condition: (state) =>
      state.areaId === 'm00_the_bog' &&
      Number(state.flags?.bedivere_list_items || 0) >= 3 &&
      !state.flags?.lady_of_the_lake_defeated,
    execute: (_rooms, state) => {
      state.flags = state.flags || {};
      state.flags.lady_water_resonance_heard = true;
      return 'IN THE STILLNESS OF REST, THE THREE RELICS HUM—A SILVER RIPPLE CALLS FROM THE SOUTHERN WATERS.';
    },
  },
  {
    id: 'camelot_border_town_vigil',
    onceFlag: 'story_rest_border_town_vigil',
    condition: (state) =>
      state.areaId === 'camelot_border_town' && !state.flags?.cathedral_door_open,
    execute: () => {
      return 'DISTANT BELLS ECHO BEYOND THE SEALED CATHEDRAL AS THE WATCH-FIRES BURN LOW.';
    },
  },
];

/**
 * Initiates an immersive Campfire Rest fade-out / full-black midpoint refresh / fade-in sequence without fast traveling.
 * Mutates `state: OrionState`.
 */
export function startCampfireRestSequence(
  state: OrionState,
  effectiveRoom: string,
  wasFirstKindle: boolean,
  campfireX: number,
  campfireY: number
): void {
  state.flags = state.flags || {};
  state.flags.campfire_unlocked = true;
  state.flags.first_campfire_found = true;
  state.flags.first_campfire_lit = true;
  syncStateGates(state);

  state.vx = 0;
  state.vy = 0;
  state.glideInertiaVx = 0;
  state.glideInertiaVy = 0;
  state.isBoosterDashing = false;
  state.isContinuousBoosting = false;
  state.isHoldingBlock = false;
  state.isChargingBow = false;

  state.restSequence = {
    elapsed: 0,
    duration: 1.6,
    midpointTriggered: false,
    effectiveRoom,
    wasFirstKindle,
    campfireX,
    campfireY,
    caption:
      wasFirstKindle && effectiveRoom === '0,0'
        ? 'KINDLING HEARTH...'
        : 'RESTING BY THE EMBERS...',
  };

  soundSystem.playSelect();
  notifyOrionStateChange();
}

/**
 * Advances the active Campfire Rest fade-to-black sequence.
 * At the full-black midpoint (`elapsed >= duration * 0.5`), restores Frame, Armor, Shields, Heat, Energy, Ammo, and Cooldowns,
 * sets the spawn anchor, refreshes/respawns world enemies and Æther Fog, and evaluates post-rest story hooks.
 * Returns `true` while the rest sequence is active so normal player movement and combat input are paused.
 */
export function updateCampfireRestSequence(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): boolean {
  const seq = state.restSequence;
  if (!seq) return false;

  seq.elapsed += dt;

  if (Math.random() < 0.45) {
    state.particles.push({
      x: seq.campfireX + (Math.random() - 0.5) * 12,
      y: seq.campfireY + (Math.random() - 0.5) * 8,
      z: 2,
      vx: (Math.random() - 0.5) * 8,
      vy: -6 - Math.random() * 10,
      vz: 10 + Math.random() * 12,
      life: 0.45,
      maxLife: 0.45,
      color: Math.random() < 0.5 ? '#f59e0b' : '#fde047',
      size: 2,
      fade: true,
    });
  }

  if (!seq.midpointTriggered && seq.elapsed >= seq.duration * 0.5) {
    seq.midpointTriggered = true;
    state.flags = state.flags || {};

    syncRoomHierarchyState(state);
    const areaDef = getAreaDefinition(state.areaId);
    const currentWsId = areaDef.waystation?.id;
    state.discoveredWaystations = (state.discoveredWaystations || []).filter(
      (id) => id !== 'ws_bog_drop_pod'
    );
    if (currentWsId && !state.discoveredWaystations.includes(currentWsId)) {
      state.discoveredWaystations.push(currentWsId);
    }

    state.spawnAnchor = {
      areaId: state.areaId,
      room: state.room,
      x: Math.round(state.x),
      y: Math.round(state.y),
    };
    clearActiveShrineAnchor(state);

    // Restore Frame, Armor, Shields, Heat, Energy, Ammo, and Cooldowns at full black
    state.frame.integrity = state.frame.maxIntegrity || 200;
    state.frame.state = 'Operational';
    state.armor.durability = state.armor.maxDurability;
    state.shields.capacity = state.shields.maxCapacity;
    state.shields.overloaded = false;
    state.heat = 0;
    state.energy = state.maxEnergy;
    state.ammo = state.maxAmmo;
    state.isReloading = false;
    state.reloadTimer = 0;
    if (Array.isArray(state.skillCooldowns)) {
      state.skillCooldowns = state.skillCooldowns.map(() => 0);
    }
    state.actionCooldowns = {};

    // Clear transient projectiles & pickups, refresh world entities, and restock randomized gear vendors
    state.projectiles = [];
    state.pickups = [];
    advanceVendorRestockEpoch(state);
    resetAetherFogGraph(rooms, state);
    state.spawnGraceTimer = 3.0;
    if (isChunkedExpanseRoom(state.room)) {
      updateChunkedRoomStreaming(rooms, state, true);
    } else {
      spawnRoomEnemies(rooms, state);
    }

    // Evaluate Post-Rest Story Hooks while the screen is pitch black
    let storyMessage: string | undefined;
    for (const hook of CAMPFIRE_REST_STORY_HOOKS) {
      if (hook.onceFlag && state.flags[hook.onceFlag]) {
        continue;
      }
      if (hook.condition(state, seq.effectiveRoom, seq.wasFirstKindle)) {
        if (hook.onceFlag) {
          state.flags[hook.onceFlag] = true;
        }
        const hookResult = hook.execute(rooms, state, ctx);
        if (typeof hookResult === 'string' && hookResult.length > 0) {
          storyMessage = hookResult;
        }
        break;
      }
    }

    const wakeMessage =
      storyMessage ||
      'YOU REST BESIDE THE CRACKLING EMBERS AS THE HUM IN YOUR CHEST STEADIES.';
    seq.caption = wakeMessage;
    soundSystem.playHeal();
    ctx.say(wakeMessage);
    saveOrionGame(state);
    notifyOrionStateChange();
  }

  if (seq.elapsed >= seq.duration) {
    state.restSequence = null;
    notifyOrionStateChange();
  }

  return true;
}


