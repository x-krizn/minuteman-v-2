/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  CHUNK_COLS,
  CHUNK_ROWS,
  convertBogRoomPosToUnifiedPx,
  getRoomDimensions,
  getUnifiedBogRoomAtPx,
  isChunkedExpanseRoom,
  SUNKEN_BOG_EXPANSE_ROOM_ID,
  TILE_SIZE,
} from '../../constants';
import { WAYSTATION_REGISTRY } from '../../database/world';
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
  OrionLitLanternPin,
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
  state.dungeonProgress = state.dungeonProgress || {};
  if (dungeonId === 'bedivere_instance') {
    const existing = state.dungeonProgress['bedivere_instance'];
    if (existing) {
      existing.clearedRooms = existing.clearedRooms || {};
      existing.unlockedGates = existing.unlockedGates || {};
      existing.switchFlags = existing.switchFlags || {};
      return existing;
    }
    const created: OrionDungeonProgressEntry = {
      dungeonId: 'bedivere_instance',
      mode: 'dungeon',
      currentFloor: 1,
      surfaceReturnRoom: '1,-1',
      completed: false,
      clearedRooms: {},
      unlockedGates: {},
      switchFlags: {},
      currentDepth: 1,
      maxUnlockedDepth: 1,
      highestCompletedDepth: 0,
    };
    state.dungeonProgress['bedivere_instance'] = created;
    return created;
  }
  const spec = getDungeonMapSpec(dungeonId);
  const id = spec.dungeonId;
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
 * Canonical entry-room coordinates and doorway orientations for the 3 walled M00 Bog Mini-Dungeon Complexes
 * whose exterior vestibules each hold a single Wayfarer Lantern (`'L'`).
 * (Eastern Orc Ravine's approach Wayfarer Lantern lives inside `bog_orc_p2` East Ravine Stone Mire instead of a duplicate `bog_orc_d1` vestibule lantern.)
 */
export const BOG_MINI_DUNGEON_VESTIBULE_ENTRIES: ReadonlyArray<{
  entryRoomCoord: string;
  entryDir: 'N' | 'W';
}> = [
  { entryRoomCoord: '-1,1', entryDir: 'N' },
  { entryRoomCoord: '0,2', entryDir: 'N' },
  { entryRoomCoord: 'bog_bors_d1', entryDir: 'W' },
];

/**
 * Computes the canonical Unified Bog Expanse tile coordinates `(lanternGx, lanternGy)` for each of the
 * 3 walled M00 Bog Mini-Dungeon exterior vestibule Wayfarer Lanterns (`'L'`).
 */
export function getBogMiniDungeonVestibuleLanternCoords(): Array<{
  entryRoomCoord: string;
  lanternGx: number;
  lanternGy: number;
}> {
  const result: Array<{ entryRoomCoord: string; lanternGx: number; lanternGy: number }> = [];
  for (const spec of BOG_MINI_DUNGEON_VESTIBULE_ENTRIES) {
    const entry = getUnifiedBogRoomPlacement(spec.entryRoomCoord);
    if (!entry) continue;
    const baseGx = entry.startCx * CHUNK_COLS;
    const baseGy = entry.startCy * CHUNK_ROWS;
    if (spec.entryDir === 'N') {
      result.push({
        entryRoomCoord: spec.entryRoomCoord,
        lanternGx: baseGx + 8,
        lanternGy: baseGy + 2,
      });
    } else {
      result.push({
        entryRoomCoord: spec.entryRoomCoord,
        lanternGx: baseGx + 2,
        lanternGy: baseGy + 7,
      });
    }
  }
  return result;
}

/**
 * Validates whether a saved or candidate Wayfarer Lantern coordinate `(roomKey, effectiveRoom, tx, ty)`
 * actually sits on a Wayfarer Lantern (`'L'`) tile in the canonical or live room grid.
 * Rejects Border Town (`4,0`) Town Torches (`'T'`), Campfires (`'A'`), removed duplicate inner mini-dungeon
 * lanterns, and any stale coordinate that is no longer an `'L'` tile.
 */
export function isValidWayfarerLanternTile(
  roomKey: string,
  effectiveRoom: string,
  tx: number,
  ty: number,
  liveRooms?: Record<string, string[]>
): boolean {
  if (!roomKey || !Number.isFinite(tx) || !Number.isFinite(ty) || tx < 0 || ty < 0) {
    return false;
  }

  const checkExpanseCoord = (): boolean => {
    // 1. Canonical exterior vestibule Wayfarer Lanterns on the 3 Bog Mini-Dungeon entrances (East Ravine uses Stone Mire bog_orc_p2)
    for (const vest of getBogMiniDungeonVestibuleLanternCoords()) {
      if (vest.lanternGx === tx && vest.lanternGy === ty) {
        return true;
      }
    }

    // 2. Authored Bog room placement mapped onto Unified Bog Expanse coordinates
    const placementByPx = getUnifiedBogRoomAtPx(tx * TILE_SIZE + 8, ty * TILE_SIZE + 8);
    const placementById = getUnifiedBogRoomPlacement(effectiveRoom);
    const placement =
      placementByPx ||
      (placementById &&
      tx >= placementById.startCx * CHUNK_COLS &&
      tx < (placementById.startCx + placementById.chunksW) * CHUNK_COLS &&
      ty >= placementById.startCy * CHUNK_ROWS &&
      ty < (placementById.startCy + placementById.chunksH) * CHUNK_ROWS
        ? placementById
        : undefined);

    if (placement) {
      const rawGrid = ORION_TUTORIAL_ROOMS[placement.roomCoord];
      if (!rawGrid || rawGrid.length === 0) return false;
      const blockCols = placement.chunksW * CHUNK_COLS;
      const blockRows = placement.chunksH * CHUNK_ROWS;
      const rawRows = rawGrid.length;
      const rawCols = Math.max(1, ...rawGrid.map((r) => (r ? r.length : 0)));
      const offsetCol = Math.max(0, Math.floor((blockCols - rawCols) / 2));
      const offsetRow = Math.max(0, Math.floor((blockRows - rawRows) / 2));
      const localTx = tx - (placement.startCx * CHUNK_COLS + offsetCol);
      const localTy = ty - (placement.startCy * CHUNK_ROWS + offsetRow);
      if (localTy < 0 || localTy >= rawRows || localTx < 0 || localTx >= rawCols) {
        return false;
      }
      return rawGrid[localTy]?.[localTx] === 'L';
    }

    // 3. Fallback to materialized live expanse grid if populated
    const liveChar = liveRooms?.[SUNKEN_BOG_EXPANSE_ROOM_ID]?.[ty]?.[tx];
    return liveChar === 'L';
  };

  if (isChunkedExpanseRoom(roomKey)) {
    return checkExpanseCoord();
  }

  // Legacy `litChunkLanterns` keys sometimes recorded Unified Bog Expanse tile coords under the Bog room coord
  const bogPlacement = getUnifiedBogRoomPlacement(roomKey);
  if (bogPlacement) {
    const discreteGrid = ORION_TUTORIAL_ROOMS[roomKey];
    const dims = getRoomDimensions(discreteGrid);
    if (tx >= dims.cols || ty >= dims.rows) {
      return checkExpanseCoord();
    }
    return Boolean(discreteGrid && discreteGrid[ty]?.[tx] === 'L');
  }

  const grid =
    liveRooms?.[roomKey] || ORION_TUTORIAL_ROOMS[roomKey] || ORION_TUTORIAL_ROOMS[effectiveRoom];
  if (!grid || grid.length === 0) {
    return false;
  }
  return grid[ty]?.[tx] === 'L';
}

/**
 * Automatically prunes stale or legacy Wayfarer Lantern records from `state.litLanternPins` and
 * `state.litChunkLanterns` whose coordinates do not correspond to an actual Wayfarer Lantern (`'L'`) tile
 * (such as old Border Town `4,0` pins or removed duplicate inner mini-dungeon lanterns).
 * Returns the total number of stale entries removed.
 */
export function pruneStaleLanternPins(
  state: OrionState,
  liveRooms?: Record<string, string[]>
): number {
  let pruned = 0;

  if (state.litLanternPins && typeof state.litLanternPins === 'object') {
    for (const [pinKey, pin] of Object.entries(state.litLanternPins)) {
      if (
        !pin ||
        !isValidWayfarerLanternTile(pin.room, pin.effectiveRoom || pin.room, pin.tx, pin.ty, liveRooms)
      ) {
        delete state.litLanternPins[pinKey];
        pruned++;
      }
    }
  }

  if (state.litChunkLanterns && typeof state.litChunkLanterns === 'object') {
    for (const [litKey, isLit] of Object.entries(state.litChunkLanterns)) {
      if (!isLit) continue;
      const match = /^([^:]+):L:(-?\d+),(-?\d+)$/.exec(litKey);
      if (!match) continue;
      const roomStr = match[1];
      const txNum = Number(match[2]);
      const tyNum = Number(match[3]);
      if (!isValidWayfarerLanternTile(roomStr, roomStr, txNum, tyNum, liveRooms)) {
        delete state.litChunkLanterns[litKey];
        pruned++;
      }
    }
  }

  return pruned;
}

/**
 * Permanently pins a lit Wayfarer Lantern (`'L'`) into `state.litLanternPins` and stamps its entire location
 * into `state.exploredTiles` so the full lantern location persists on the Local Mini-Map forever.
 * Non-`'L'` coordinates (such as Border Town `'T'` Town Torches) are ignored.
 */
export function recordLitLanternPin(
  state: OrionState,
  roomKey: string,
  effectiveRoom: string,
  tx: number,
  ty: number,
  liveRooms?: Record<string, string[]>
): void {
  if (!isValidWayfarerLanternTile(roomKey, effectiveRoom, tx, ty, liveRooms)) {
    return;
  }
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

/**
 * Permanently pins a lighted Campfire Waystation (`'A'`) into `state.litCampfirePins` and stamps its entire location
 * (full Bog Expanse room placement or full discrete room) into `state.exploredTiles` so it persists on the Local Mini-Map
 * across Campfire rests, death resets, and Æther Fog regeneration.
 */
export function recordLitCampfirePin(
  state: OrionState,
  roomKey: string,
  effectiveRoom: string,
  tx: number,
  ty: number
): void {
  state.litCampfirePins = state.litCampfirePins || {};
  const pinKey = `${roomKey}:A:${tx},${ty}`;
  const roomTitle =
    ORION_ROOM_METADATA[effectiveRoom]?.title ||
    ORION_ROOM_METADATA[roomKey]?.title ||
    `Waystation Hearth [${effectiveRoom}]`;
  state.litCampfirePins[pinKey] = {
    room: roomKey,
    effectiveRoom,
    tx,
    ty,
    label: `Campfire · ${roomTitle}`,
  };
  stampLanternLocationExplored(state, roomKey, effectiveRoom, tx, ty);
}

/**
 * Hydrates `state.litCampfirePins` for saves that already kindled the Bog Campfire (`first_campfire_lit`)
 * or discovered Waystation hearths (`discoveredWaystations`), stamping every lighted Campfire location into `exploredTiles`.
 */
export function hydrateLitCampfirePinsFromState(state: OrionState): void {
  state.litCampfirePins = state.litCampfirePins || {};
  const waystationIds = new Set<string>(state.discoveredWaystations || []);
  if (state.flags?.first_campfire_lit) {
    waystationIds.add('ws_bog_first_campfire');
  }

  for (const wsId of waystationIds) {
    if (wsId === 'ws_bog_drop_pod') continue;
    const ws =
      WAYSTATION_REGISTRY[wsId] ||
      Object.values(WAYSTATION_REGISTRY).find((candidate) => candidate.room === wsId);
    if (!ws || !ws.room) continue;
    const bogPlacement = getUnifiedBogRoomPlacement(ws.room);
    if (bogPlacement) {
      const authoredGrid = ORION_TUTORIAL_ROOMS[bogPlacement.roomCoord];
      const dims = getRoomDimensions(authoredGrid);
      let localTx = Math.floor(ws.x / TILE_SIZE);
      let localTy = Math.floor(ws.y / TILE_SIZE);
      if (authoredGrid) {
        outer: for (let r = 0; r < authoredGrid.length; r++) {
          const c = authoredGrid[r].indexOf('A');
          if (c !== -1) {
            localTx = c;
            localTy = r;
            break outer;
          }
        }
      }
      const unifiedPx = convertBogRoomPosToUnifiedPx(
        bogPlacement.roomCoord,
        localTx * TILE_SIZE + 8,
        localTy * TILE_SIZE + 8,
        dims.cols,
        dims.rows
      );
      const tx = Math.floor(unifiedPx.x / TILE_SIZE);
      const ty = Math.floor(unifiedPx.y / TILE_SIZE);
      const pinKey = `${SUNKEN_BOG_EXPANSE_ROOM_ID}:A:${tx},${ty}`;
      if (!state.litCampfirePins[pinKey]) {
        recordLitCampfirePin(
          state,
          SUNKEN_BOG_EXPANSE_ROOM_ID,
          bogPlacement.roomCoord,
          tx,
          ty
        );
      }
    } else {
      const grid = ORION_TUTORIAL_ROOMS[ws.room];
      let tx = Math.floor(ws.x / TILE_SIZE);
      let ty = Math.floor(ws.y / TILE_SIZE);
      if (grid) {
        outer: for (let r = 0; r < grid.length; r++) {
          const c = grid[r].indexOf('A');
          if (c !== -1) {
            tx = c;
            ty = r;
            break outer;
          }
        }
      }
      const pinKey = `${ws.room}:A:${tx},${ty}`;
      if (!state.litCampfirePins[pinKey]) {
        recordLitCampfirePin(state, ws.room, ws.room, tx, ty);
      }
    }
  }

  for (const pin of Object.values(state.litCampfirePins)) {
    stampLanternLocationExplored(state, pin.room, pin.effectiveRoom, pin.tx, pin.ty);
  }
}

/**
 * Returns every permanently preserved mini-map location pin (both verified lit Wayfarer Lanterns and lighted Campfires).
 */
export function getAllPreservedLocationPins(
  state: OrionState,
  liveRooms?: Record<string, string[]>
): OrionLitLanternPin[] {
  const validLanternPins = Object.values(state.litLanternPins || {}).filter(
    (pin) =>
      Boolean(pin) &&
      isValidWayfarerLanternTile(pin.room, pin.effectiveRoom || pin.room, pin.tx, pin.ty, liveRooms)
  );
  return [...validLanternPins, ...Object.values(state.litCampfirePins || {})];
}
