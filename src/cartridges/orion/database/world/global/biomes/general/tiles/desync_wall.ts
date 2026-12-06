/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { OrionState, TileDefinition } from '../../../../../../types';

/**
 * Evaluates whether a Phase Barrier (`%`) at `(tx, ty)` in `roomKey` is currently solid or permanently lowered by a local switch (`!`, `1`, `2`, `3`).
 */
export function isPhaseBarrierSolid(
  state: OrionState,
  roomKey: string,
  tx?: number,
  ty?: number
): boolean {
  const flags = state.flags || {};
  const effRoom = `${state.rx},${state.ry}`;
  if (flags[`desync_lock:${roomKey}`] || flags[`desync_lock:${effRoom}`]) {
    return false;
  }
  if (roomKey === '-3,-1' && tx !== undefined && ty !== undefined) {
    const cx = Math.floor(tx / 10);
    const cy = Math.floor(ty / 9);
    if (flags[`desync_lock:chunk:${cx},${cy}`]) {
      return false;
    }
  }
  return true;
}

/**
 * Canonical database definition for `desyncWallTile` (`Desynchronizing Wall`, id `'desync_wall'`, ASCII token `'%'`).
 */
export const desyncWallTile: TileDefinition = {
  id: 'desync_wall',
  char: '%',
  name: 'Phase Barrier',
  type: 'desync_wall',
  solid: true,
  isDesync: true,
  blocksHeight: 2,
  blocksProjectiles: true,
  bakedTopColor: '#475569',
  bakedFrontColor: '#1e293b',
  checkSolid(state, roomKey, tx, ty) {
    return isPhaseBarrierSolid(state, roomKey, tx, ty);
  },
  renderLayer1(g, tx, ty, sx, sy, state) {
    const isSolidPhase = isPhaseBarrierSolid(state, state.room, tx, ty);
    if (isSolidPhase) {
      g.fillStyle = '#475569';
      g.fillRect(sx, sy, TILE_SIZE, 5);
      g.fillStyle = '#1e293b';
      g.fillRect(sx, sy + 5, TILE_SIZE, 11);
      g.fillStyle = '#38bdf8';
      g.fillRect(sx + 2, sy + 7, TILE_SIZE - 4, 2);
    } else {
      g.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      g.lineWidth = 1;
      g.strokeRect(sx + 1.5, sy + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
    }
  },
};
