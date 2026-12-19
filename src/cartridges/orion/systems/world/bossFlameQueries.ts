/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { isChunkedExpanseRoom, SCREEN_H, SCREEN_W } from '../../constants';
import { OrionBossReturnFlame, OrionState } from '../../types';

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
