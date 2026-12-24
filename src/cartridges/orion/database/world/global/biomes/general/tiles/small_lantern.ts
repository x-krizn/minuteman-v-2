/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { drawBase64Sprite } from '../../../../../../systems/render/spriteAtlasCache';
import { TileDefinition } from '../../../../../../types';
import { SMALL_LANTERN_BASE64 } from './prop_pack_atlas';

/**
 * Canonical database definition for `smallLanternTile` (`Small Dungeon Lantern`, id `'small_lantern'`, ASCII token `'l'`).
 * Atmospheric lighting fixture for dungeons and mini-dungeons; visually distinct from interactive Poe Lantern Anchors (`'L'`).
 */
export const smallLanternTile: TileDefinition = {
  id: 'small_lantern',
  char: 'l',
  name: 'Small Dungeon Lantern',
  type: 'small_lantern',
  solid: true,
  blocksHeight: 1,
  blocksProjectiles: false,
  bakedTopColor: '#f59e0b',
  bakedFrontColor: '#78350f',
  renderProp25D(g, tx, ty, sx, sy, state) {
    const t = state.t || 0;
    const baseY = ty * TILE_SIZE + 15;
    const glowY = ty * TILE_SIZE + 8;
    const pulse = 0.72 + Math.sin(t * 4.6 + tx * 1.7 + ty * 0.9) * 0.22;

    // Ground contact shadow
    g.fillStyle = 'rgba(0, 0, 0, 0.34)';
    g.beginPath();
    g.ellipse(sx, sy + 1, 4.8, 2.0, 0, 0, Math.PI * 2);
    g.fill();

    // Compact warm dungeon lantern aura
    g.save();
    g.fillStyle = `rgba(245, 158, 11, ${(pulse * 0.34).toFixed(2)})`;
    g.beginPath();
    g.arc(sx, glowY, 5.4, 0, Math.PI * 2);
    g.fill();
    g.restore();

    drawBase64Sprite(
      g,
      {
        base64: SMALL_LANTERN_BASE64,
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
      t
    );
  },
};
