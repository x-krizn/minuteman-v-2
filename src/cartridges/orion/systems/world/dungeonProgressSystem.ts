/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  CHUNK_COLS,
  CHUNK_ROWS,
  getRoomDimensions,
  getUnifiedBogRoomAtPx,
  isChunkedExpanseRoom,
  TILE_SIZE,
} from '../../constants';
import {
  ALL_DUNGEON_MAP_SPECS,
  getDungeonMapSpec,
  getDungeonRoomCoords,
  getUnifiedBogRoomPlacement,
  isBogSunkenCryptDungeonRoom,
} from '../../database/world/overworld/topology';
import {
  OrionCombatContext,
  OrionDungeonProgressEntry,
  OrionState,
} from '../../types';
import { notifyOrionStateChange } from '../stateStore';
import { ORION_ROOM_METADATA, ORION_TUTORIAL_ROOMS } from './roomLoader';

/**
 * Resolves the canonical overworld surface entrance coordinate for a multi-floor dungeon,
 * rejecting poisoned interior coordinates (such as the Lady of the Lake Arena `'2,1'` or any dungeon cell)
 * and self-healing legacy saves back to `spec.surfaceRoomCoord`.
 */
export function resolveCanonicalDungeonSurfaceCoord(
  dungeonId: string | undefined,
  candidate?: string | null
): string {
  const spec = getDungeonMapSpec(dungeonId);
  const canonical = spec.surfaceRoomCoord || '4,2';
  if (!candidate || typeof candidate !== 'string') {
    return canonical;
  }
  const trimmed = candidate.trim();
  if (
    !trimmed ||
    trimmed === '2,1' ||
    isBogSunkenCryptDungeonRoom(trimmed) ||
    trimmed !== canonical
  ) {
    return canonical;
  }
  return trimmed;
}

/**
 * Ensures an isolated `OrionDungeonProgressEntry` exists for `dungeonId` on `state.dungeonProgress`
 * and enforces Fixed-Depth Dungeon (`mode === 'dungeon'`, always Depth 1) versus Escalating Descent (`mode === 'descent'`) invariants.
 */
export function ensureDungeonProgress(
  state: OrionState,
  dungeonId: string
): OrionDungeonProgressEntry {
  const spec = getDungeonMapSpec(dungeonId);
  const id = spec.dungeonId;
  state.dungeonProgress = state.dungeonProgress || {};
  const existing = state.dungeonProgress[id];

  if (existing) {
    existing.mode = spec.mode;
    if (spec.mode === 'dungeon') {
      existing.currentDepth = 1;
      existing.maxUnlockedDepth = 1;
    } else {
      existing.maxUnlockedDepth = Math.max(1, Math.round(existing.maxUnlockedDepth || 1));
      existing.currentDepth = Math.max(
        1,
        Math.min(existing.maxUnlockedDepth, Math.round(existing.currentDepth || 1))
      );
    }
    existing.surfaceReturnRoom = resolveCanonicalDungeonSurfaceCoord(
      id,
      existing.surfaceReturnRoom
    );
    existing.clearedRooms = existing.clearedRooms || {};
    existing.unlockedGates = existing.unlockedGates || {};
    existing.switchFlags = existing.switchFlags || {};
    return existing;
  }

  const legacyDepth =
    spec.mode === 'descent'
      ? Math.max(1, Math.round(Number(state.flags?.[`dng_depth_${id}`] || 1)))
      : 1;
  const legacyFloor = Math.max(1, Math.round(Number(state.flags?.[`dng_floor_${id}`] || 1)));

  const created: OrionDungeonProgressEntry = {
    dungeonId: id,
    mode: spec.mode,
    currentFloor: legacyFloor,
    surfaceReturnRoom: spec.surfaceRoomCoord,
    completed: false,
    clearedRooms: {},
    unlockedGates: {},
    switchFlags: {},
    currentDepth: legacyDepth,
    maxUnlockedDepth: legacyDepth,
    highestCompletedDepth: legacyDepth > 1 ? legacyDepth - 1 : 0,
  };
  state.dungeonProgress[id] = created;
  return created;
}

/**
 * Returns the active Depth tier for a given `dungeonId`.
 * Fixed-Depth Dungeons (`mode === 'dungeon'`) always return `1`.
 * Escalating Descents (`mode === 'descent'`) return their isolated `currentDepth` (`1..maxUnlockedDepth`).
 */
export function getDungeonCurrentDepth(state: OrionState, dungeonId: string): number {
  const spec = getDungeonMapSpec(dungeonId);
  if (spec.mode !== 'descent') {
    return 1;
  }
  return ensureDungeonProgress(state, spec.dungeonId).currentDepth;
}

/**
 * Resets cleared rooms, temporary gates, switches, and room grids strictly for a single `dungeonId`,
 * leaving every other dungeon's rooms, flags, and Descent depths completely untouched.
 * Preserves `completed`, `maxUnlockedDepth`, `highestCompletedDepth`, and (by default) already-opened treasure chests.
 */
export function resetSingleDungeonProgress(
  state: OrionState,
  rooms?: Record<string, string[]>,
  dungeonId: string = 'dng_looping',
  options?: { preserveLootedCaches?: boolean }
): void {
  const preserveLootedCaches = options?.preserveLootedCaches !== false;
  const spec = getDungeonMapSpec(dungeonId);
  const ownedCoords = new Set<string>(getDungeonRoomCoords(spec.dungeonId));
  const entry = ensureDungeonProgress(state, spec.dungeonId);

  const belongsToThisDungeon = (key: string): boolean => {
    if (ownedCoords.has(key)) return true;
    for (const coord of ownedCoords) {
      if (
        key.startsWith(`${coord}:`) ||
        key.startsWith(`switch:${coord}:`) ||
        key.endsWith(`:${coord}`) ||
        key.includes(`:${coord}:`)
      ) {
        return true;
      }
    }
    return false;
  };

  if (state.clearedRooms) {
    for (const key of Object.keys(state.clearedRooms)) {
      if (belongsToThisDungeon(key)) {
        delete state.clearedRooms[key];
      }
    }
  }

  if (state.unlockedGates) {
    for (const key of Object.keys(state.unlockedGates)) {
      if (belongsToThisDungeon(key)) {
        delete state.unlockedGates[key];
      }
    }
  }

  if (state.lootedCaches) {
    for (const key of Object.keys(state.lootedCaches)) {
      if (!belongsToThisDungeon(key)) continue;
      if (preserveLootedCaches) {
        if (key.startsWith('switch:')) {
          delete state.lootedCaches[key];
        }
      } else {
        delete state.lootedCaches[key];
      }
    }
  }

  if (state.flags) {
    if (spec.dungeonId === 'dng_looping') {
      delete state.flags.dng_loop_f4_boss_key;
      delete state.flags.dng_loop_f2_room_unlocked;
      delete state.flags.dng_loop_f3_puzzle_solved;
      delete state.flags.dng_f3_sw_1;
      delete state.flags.dng_f3_sw_2;
      delete state.flags.dng_f3_sw_3;
    }
    delete state.flags[`dng_floor_${spec.dungeonId}`];
    for (const flagKey of Object.keys(state.flags)) {
      if (
        (flagKey.startsWith('desync_lock:') ||
          flagKey.startsWith('switch_cache_revealed:')) &&
        belongsToThisDungeon(flagKey)
      ) {
        delete state.flags[flagKey];
      }
    }
  }

  if (rooms) {
    for (const coord of ownedCoords) {
      if (ORION_TUTORIAL_ROOMS[coord]) {
        rooms[coord] = [...ORION_TUTORIAL_ROOMS[coord]];
      }
    }
  }

  entry.currentFloor = 1;
  entry.clearedRooms = {};
  entry.unlockedGates = {};
  entry.switchFlags = {};
}

/**
 * Resets active run state across every registered multi-floor dungeon independently upon death,
 * preserving each dungeon's `completed` status, unlocked Descent depths, and opened chests.
 */
export function resetAllMultiFloorDungeonsIndividually(
  state: OrionState,
  rooms?: Record<string, string[]>
): void {
  for (const dungeonId of Object.keys(ALL_DUNGEON_MAP_SPECS)) {
    resetSingleDungeonProgress(state, rooms, dungeonId, {
      preserveLootedCaches: true,
    });
  }
  if (state.flags) {
    delete state.flags.bog_dungeon_floor;
  }
}

/**
 * Records final-boss completion for `dungeonId`:
 * - Fixed-Depth Dungeons (`mode === 'dungeon'`): marks `completed = true` at Depth 1 (never unlocks Depth 2).
 * - Escalating Descents (`mode === 'descent'`): records `highestCompletedDepth` and unlocks `currentDepth + 1` at higher difficulty.
 */
export function markDungeonCompletionOnBossDefeat(
  state: OrionState,
  dungeonId: string,
  ctx?: OrionCombatContext
): boolean {
  const spec = getDungeonMapSpec(dungeonId);
  const entry = ensureDungeonProgress(state, spec.dungeonId);

  if (spec.mode === 'dungeon') {
    const firstClear = !entry.completed;
    entry.completed = true;
    entry.highestCompletedDepth = 1;
    if (firstClear) {
      soundSystem.playPowerup();
      const msg = `${spec.name.toUpperCase()} COMPLETED — FIXED-DEPTH DUNGEON CLEARED!`;
      if (ctx) {
        ctx.say(msg);
      } else {
        state.toastText = msg;
        state.toastTimer = 3.2;
      }
      notifyOrionStateChange();
    }
    return firstClear;
  }

  const clearedDepth = Math.max(1, entry.currentDepth);
  const nextDepth = clearedDepth + 1;
  const unlockedNewDepth = nextDepth > entry.maxUnlockedDepth;
  entry.completed = true;
  entry.highestCompletedDepth = Math.max(entry.highestCompletedDepth || 0, clearedDepth);
  entry.maxUnlockedDepth = Math.max(entry.maxUnlockedDepth, nextDepth);

  if (unlockedNewDepth) {
    soundSystem.playPowerup();
    const msg = `${spec.name.toUpperCase()} DEPTH ${clearedDepth} CLEARED — DEPTH ${nextDepth} UNLOCKED AT HIGHER DIFFICULTY!`;
    if (ctx) {
      ctx.say(msg);
    } else {
      state.toastText = msg;
      state.toastTimer = 3.4;
    }
    notifyOrionStateChange();
  }
  return unlockedNewDepth;
}

/**
 * Tile and optional chunk bounds covering the entire location containing a lit Wayfarer Lantern.
 */
export interface LanternLocationBounds {
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
  minCx?: number;
  maxCx?: number;
  minCy?: number;
  maxCy?: number;
}

/**
 * Resolves the full tile (and chunk, when on a chunked expanse) bounds of the location containing
 * a Wayfarer Lantern `(roomKey, effectiveRoom, tx, ty)`:
 * - On the Unified Bog Expanse: the entire authored room placement footprint (or full `10×9` chunk if off-path).
 * - In discrete rooms (Cathedral, Border Town, Graveyard, dungeons, etc.): the entire room grid (`0..cols-1` × `0..rows-1`).
 */
export function resolveLanternLocationBounds(
  roomKey: string,
  effectiveRoom: string,
  tx: number,
  ty: number,
  fallbackCols?: number,
  fallbackRows?: number
): LanternLocationBounds {
  if (isChunkedExpanseRoom(roomKey)) {
    const placement =
      getUnifiedBogRoomPlacement(effectiveRoom) ||
      getUnifiedBogRoomAtPx(tx * TILE_SIZE + 8, ty * TILE_SIZE + 8);
    if (placement) {
      const minCx = placement.startCx;
      const maxCx = placement.startCx + placement.chunksW - 1;
      const minCy = placement.startCy;
      const maxCy = placement.startCy + placement.chunksH - 1;
      return {
        minTx: minCx * CHUNK_COLS,
        maxTx: (maxCx + 1) * CHUNK_COLS - 1,
        minTy: minCy * CHUNK_ROWS,
        maxTy: (maxCy + 1) * CHUNK_ROWS - 1,
        minCx,
        maxCx,
        minCy,
        maxCy,
      };
    }
    const cx = Math.max(0, Math.floor(tx / CHUNK_COLS));
    const cy = Math.max(0, Math.floor(ty / CHUNK_ROWS));
    return {
      minTx: cx * CHUNK_COLS,
      maxTx: (cx + 1) * CHUNK_COLS - 1,
      minTy: cy * CHUNK_ROWS,
      maxTy: (cy + 1) * CHUNK_ROWS - 1,
      minCx: cx,
      maxCx: cx,
      minCy: cy,
      maxCy: cy,
    };
  }

  const grid = ORION_TUTORIAL_ROOMS[roomKey] || ORION_TUTORIAL_ROOMS[effectiveRoom];
  const dims = grid
    ? getRoomDimensions(grid)
    : {
        cols: Math.max(1, fallbackCols || 20),
        rows: Math.max(1, fallbackRows || 15),
      };
  return {
    minTx: 0,
    maxTx: Math.max(0, dims.cols - 1),
    minTy: 0,
    maxTy: Math.max(0, dims.rows - 1),
  };
}

/**
 * Stamps the entire location containing a lit Wayfarer Lantern into `state.exploredTiles[roomKey]`
 * so the full room/sector remains revealed on the Local Mini-Map across Campfire rests and death resets.
 */
export function stampLanternLocationExplored(
  state: OrionState,
  roomKey: string,
  effectiveRoom: string,
  tx: number,
  ty: number
): LanternLocationBounds {
  state.exploredTiles = state.exploredTiles || {};
  const roomExplored = (state.exploredTiles[roomKey] = state.exploredTiles[roomKey] || {});
  const bounds = resolveLanternLocationBounds(roomKey, effectiveRoom, tx, ty);
  for (let ny = bounds.minTy; ny <= bounds.maxTy; ny++) {
    for (let nx = bounds.minTx; nx <= bounds.maxTx; nx++) {
      if (nx >= 0 && ny >= 0) {
        roomExplored[`${nx},${ny}`] = true;
      }
    }
  }
  return bounds;
}

/**
 * Back-compatible helper that reveals the entire lamp location into `state.exploredTiles[roomKey]`.
 */
export function stampLanternExploredHalo(
  state: OrionState,
  roomKey: string,
  tx: number,
  ty: number,
  _radius: number = 3,
  effectiveRoom?: string
): void {
  stampLanternLocationExplored(state, roomKey, effectiveRoom || roomKey, tx, ty);
}

/**
 * Permanently pins a lit Wayfarer Lantern (`'L'`) into `state.litLanternPins` and stamps its entire location
 * into `state.exploredTiles` so the full lamp location persists on the Local Mini-Map forever.
 */
export function recordLitLanternPin(
  state: OrionState,
  roomKey: string,
  effectiveRoom: string,
  tx: number,
  ty: number
): void {
  state.litLanternPins = state.litLanternPins || {};
  const pinKey = `${roomKey}:L:${tx},${ty}`;
  const roomTitle =
    ORION_ROOM_METADATA[effectiveRoom]?.title ||
    ORION_ROOM_METADATA[roomKey]?.title ||
    `Wayfarer Lantern [${effectiveRoom}]`;
  state.litLanternPins[pinKey] = {
    room: roomKey,
    effectiveRoom,
    tx,
    ty,
    label: `Wayfarer Lantern · ${roomTitle}`,
  };
  stampLanternLocationExplored(state, roomKey, effectiveRoom, tx, ty);
}
