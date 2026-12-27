/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CHUNK_COLS,
  CHUNK_ROWS,
  computeChunkFogMetrics,
  getUnifiedBogRoomAtPx,
  isChunkedExpanseRoom,
  SCREEN_H,
  SCREEN_W,
  TILE_SIZE,
} from '../../constants';
import { OrionBossReturnFlame, OrionState } from '../../types';

/**
 * Canonical set of all discrete and Bog Expanse boss arena room coordinates whose
 * reward caches (`C`) and reliquaries (`V`) remain concealed until the arena boss falls
 * and the centered blue return campfire ignites.
 */
export const BOSS_ARENA_ROOM_COORDS: ReadonlySet<string> = new Set([
  // Albion Spoke Keeps & Inner Citadel (6)
  '8,-1',
  '8,1',
  '8,2',
  '9,-1',
  '9,0',
  '10,0',
  // Lady of the Lake Sanctum (1)
  '2,1',
  // Walled Bog Mini-Dungeon Boss Arenas (4)
  '-1,2',
  '1,2',
  '2,-2',
  '1,0',
  // Albion Prison B1F & B2F Boss Arenas (2)
  'prison_f1_r4',
  'prison_f2_r4',
  // Cathedral Undercroft B1F–B3F Boss Arenas (3)
  'und_f1_r3',
  'und_f2_r3',
  'und_f3_r3',
  // Cathedral Crypts (Looping Dungeon) Boss Arenas (5)
  'dng_f1_r4',
  'dng_f4_r3',
  'dng_f4_r4',
  'dng_f5_r4',
  'dng_f6_r4',
  // Sunken Spire (Linear Descent) Boss Arenas (4)
  'dng_lin_f1_4',
  'dng_lin_f2_4',
  'dng_lin_f3_4',
  'dng_lin_f4_4',
  // Roundhouse Catacombs Boss Arenas (2)
  'dng_rnd_f1_e',
  'dng_rnd_f2_h',
  // Repeatable Sir Bedivere Instance Boss Arena (1)
  'bedivere_instance',
]);

/**
 * Resolves the canonical `state.bossReturnFlames` key governing tile `(tx, ty)` if that tile
 * lies inside any boss arena (discrete boss room, walled Bog Mini-Dungeon boss arena, or Deep-Fog
 * Dungeon chunk). Returns `null` for non-boss rooms and open wilderness tiles.
 */
export function resolveBossArenaFlameKeyAtTile(
  state: OrionState,
  tx: number,
  ty: number,
  explicitRoomKey?: string
): string | null {
  const roomKey = explicitRoomKey || state.room;
  if (BOSS_ARENA_ROOM_COORDS.has(roomKey)) {
    return roomKey;
  }
  if (isChunkedExpanseRoom(roomKey)) {
    const wx = tx * TILE_SIZE + 8;
    const wy = ty * TILE_SIZE + 8;
    const bogCoord = getUnifiedBogRoomAtPx(wx, wy)?.roomCoord;
    if (bogCoord && BOSS_ARENA_ROOM_COORDS.has(bogCoord)) {
      return bogCoord;
    }
    const cx = Math.floor(tx / CHUNK_COLS);
    const cy = Math.floor(ty / CHUNK_ROWS);
    const metrics = computeChunkFogMetrics(state, cx, cy);
    if (metrics.hasDeepDungeon) {
      return `deep_fog:${metrics.chunkKey}`;
    }
  }
  return null;
}

/**
 * Returns `true` when a cache (`C`) or reliquary (`V`) tile at `(tx, ty)` sits inside a boss arena
 * whose boss has not yet been defeated during the current run (i.e. its blue return campfire has not
 * yet ignited). Once the blue fire spawns, returns `false` so the chest/cache appears beside the fire
 * (showing opened if it was already looted on an earlier run).
 */
export function isBossArenaLootHidden(
  state: OrionState,
  tx: number,
  ty: number,
  explicitRoomKey?: string
): boolean {
  const flameKey = resolveBossArenaFlameKeyAtTile(state, tx, ty, explicitRoomKey);
  if (!flameKey) return false;
  return !Boolean(state.bossReturnFlames?.[flameKey]);
}

/**
 * Returns all active boss-defeat blue return flames currently residing in `state.room`
 * (filtered to the visible viewport/arena vicinity on chunked expanse maps).
 */
export function getVisibleBossReturnFlames(state: OrionState): OrionBossReturnFlame[] {
  const map = state.bossReturnFlames;
  if (!map) return [];
  const list: OrionBossReturnFlame[] = [];
  const camX = state.camX || 0;
  const camY = state.camY || 0;
  const isExpanse = isChunkedExpanseRoom(state.room);
  for (const flame of Object.values(map)) {
    if (flame.room !== state.room) continue;
    if (isExpanse) {
      if (
        flame.x < camX - 96 ||
        flame.x > camX + SCREEN_W + 96 ||
        flame.y < camY - 96 ||
        flame.y > camY + SCREEN_H + 96
      ) {
        continue;
      }
    }
    list.push(flame);
  }
  return list;
}

/**
 * Returns the nearest active boss-defeat blue flame within `maxDistPx` of the player in `state.room`, or `null`.
 */
export function findNearbyBossReturnFlame(
  state: OrionState,
  maxDistPx: number = 22
): OrionBossReturnFlame | null {
  const map = state.bossReturnFlames;
  if (!map) return null;
  let best: OrionBossReturnFlame | null = null;
  let bestDist = maxDistPx;
  for (const flame of Object.values(map)) {
    if (flame.room !== state.room) continue;
    const d = Math.hypot(state.x - flame.x, state.y - flame.y);
    if (d <= bestDist) {
      bestDist = d;
      best = flame;
    }
  }
  return best;
}
