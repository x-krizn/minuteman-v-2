/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  getEffectiveRoomCoord,
  getUnifiedBogRoomAtPx,
  isChunkedExpanseRoom,
  TILE_SIZE,
} from '../../../../../../constants';
import { OrionState, TileDefinition } from '../../../../../../types';

/**
 * Returns `true` when Bedivere's corpse (`S`) at `(tx, ty)` inside Campsite (`0,0`)
 * is still concealed because the Campsite Reliquary (`V`) has not yet been opened.
 */
export function isCampsiteCorpseHidden(
  state: OrionState,
  roomKey: string,
  tx?: number,
  ty?: number
): boolean {
  const isCampsite =
    roomKey === '0,0' ||
    (isChunkedExpanseRoom(roomKey) &&
      getUnifiedBogRoomAtPx(
        tx !== undefined ? tx * TILE_SIZE + 8 : state.x,
        ty !== undefined ? ty * TILE_SIZE + 8 : state.y
      )?.roomCoord === '0,0');
  if (!isCampsite) return false;
  return !Boolean(state.flags?.bedivere_campsite_vault_opened);
}

/**
 * Canonical database definition for `fallenScoutTile` (`Bedivere / Fallen Knight (Setpiece)`, id `'fallen_scout'`, ASCII token `'S'`).
 */
export const fallenScoutTile: TileDefinition = {
  id: 'fallen_scout',
  char: 'S',
  name: 'Bedivere / Fallen Knight (Setpiece)',
  type: 'scout',
  solid: true,
  blocksHeight: 1,
  bakedTopColor: '#d946ef',
  bakedFrontColor: '#86198f',
  checkSolid(state, roomKey, tx, ty) {
    if (isCampsiteCorpseHidden(state, roomKey, tx, ty)) return false;
    return true;
  },
  renderProp25D(g, tx, ty, sx, sy, state) {
    if (isCampsiteCorpseHidden(state, state.room, tx, ty)) return;
    const effRoom = getEffectiveRoomCoord(state);
    const isLooted = Boolean(state.lootedCaches[`scout:${effRoom}`] || state.lootedCaches[`scout:${state.room}`]);
    g.fillStyle = 'rgba(0, 0, 0, 0.4)';
    g.beginPath();
    g.ellipse(sx, sy, 8, 4, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#d946ef';
    g.fillRect(sx - 6, sy - 8, 12, 7);

    g.fillStyle = '#fdf4ff';
    g.fillRect(sx - 3, sy - 10, 6, 2);

    if (!isLooted) {
      const glimmer = Math.sin(state.t * 6) * 2;
      g.fillStyle = '#77c7ff';
      g.fillRect(sx + 5, sy - 11 + glimmer, 3, 5);
    } else if (state.flags?.bedivere_ring_choice === 'pending') {
      g.fillStyle = '#fbbf24';
      g.fillRect(sx + 4, sy - 5, 3, 3);
    }
  },
};
