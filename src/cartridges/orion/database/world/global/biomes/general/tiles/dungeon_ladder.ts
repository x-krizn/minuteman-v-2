/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { drawBase64Sprite } from '../../../../../../systems/render/spriteAtlasCache';
import { OrionState, TileDefinition } from '../../../../../../types';
import { LADDER_BASE64 } from './prop_pack_atlas';

/**
 * Reusable 2.5D renderer for the `16x16` Dungeon Ladder sprite used on interior dungeon floor ascent/descent points.
 */
export function renderDungeonLadderSprite25D(
  g: CanvasRenderingContext2D,
  _tx: number,
  ty: number,
  sx: number,
  sy: number,
  state: OrionState
): void {
  const baseY = ty * TILE_SIZE + 15;

  // Recessed floor hatch shadow beneath the ladder rails
  g.save();
  g.fillStyle = 'rgba(0, 0, 0, 0.46)';
  g.beginPath();
  g.ellipse(sx, sy + 1, 6.4, 2.6, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  drawBase64Sprite(
    g,
    {
      base64: LADDER_BASE64,
      cellWidth: 16,
      cellHeight: 16,
      col: 0,
      row: 0,
      renderWidth: 16,
      renderHeight: 16,
      anchor: 'bottom-center',
    },
    sx,
    baseY,
    state.t || 0
  );
}

/**
 * Canonical database definition for `dungeonLadderTile` (`Dungeon Ladder`, id `'dungeon_ladder'`, ASCII token `'='`).
 * Vertical floor ascent/descent prop for multi-floor dungeon transitions.
 */
export const dungeonLadderTile: TileDefinition = {
  id: 'dungeon_ladder',
  char: '=',
  name: 'Dungeon Ladder',
  type: 'dungeon_ladder',
  solid: true,
  blocksHeight: 1,
  blocksProjectiles: false,
  bakedTopColor: '#d97706',
  bakedFrontColor: '#78350f',
  renderProp25D(g, tx, ty, sx, sy, state) {
    renderDungeonLadderSprite25D(g, tx, ty, sx, sy, state);
  },
};
