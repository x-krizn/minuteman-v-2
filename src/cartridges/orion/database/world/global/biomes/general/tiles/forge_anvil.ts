/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { drawBase64Sprite } from '../../../../../../systems/render/spriteAtlasCache';
import { TileDefinition } from '../../../../../../types';
import { ANVIL_BASE64 } from './prop_pack_atlas';

/**
 * Canonical database definition for `forgeAnvilTile` (`Cyclopean Forge Anvil`, id `'forge_anvil'`, ASCII token `'F'`).
 * Interactive smithing station placed in the Open-Front Dwarf Forge (`4,0`) and Artisan Bailey (`6,-1`)
 * that opens the unified 4-tab Cyclopean Forge menu.
 */
export const forgeAnvilTile: TileDefinition = {
  id: 'forge_anvil',
  char: 'F',
  name: 'Cyclopean Forge Anvil',
  type: 'forge_anvil',
  solid: true,
  blocksHeight: 1,
  blocksProjectiles: false,
  bakedTopColor: '#94a3b8',
  bakedFrontColor: '#334155',
  renderProp25D(g, tx, ty, sx, sy, state) {
    const t = state.t || 0;
    const baseY = ty * TILE_SIZE + 15;
    const pulse = 0.55 + Math.sin(t * 3.8 + tx * 0.7) * 0.25;

    // Ground contact shadow
    g.fillStyle = 'rgba(0, 0, 0, 0.42)';
    g.beginPath();
    g.ellipse(sx, sy + 1, 6.8, 2.6, 0, 0, Math.PI * 2);
    g.fill();

    // Subtle warm forge ember reflection under the anvil horn
    g.save();
    g.fillStyle = `rgba(251, 146, 60, ${(pulse * 0.22).toFixed(2)})`;
    g.beginPath();
    g.ellipse(sx, baseY - 4, 6.2, 3.0, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    drawBase64Sprite(
      g,
      {
        base64: ANVIL_BASE64,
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
