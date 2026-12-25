/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { drawBase64Sprite } from '../../../../../../systems/render/spriteAtlasCache';
import { TileDefinition } from '../../../../../../types';
import { bogTiles_14_11 } from './bog_tileset_atlas';

/**
 * Canonical database definition for `volumetricStairTile` (`Volumetric Stair`, id `'volumetric_stair'`, ASCII token `'/'`).
 * Layer 0 walkable stair tile rendered from the embedded 4-way stair sprites of the Bog tileset atlas
 * (stone stair cluster `14_11/15_10/15_11/15_12` indoors and overworld stair cluster `14_14/15_13/15_14/15_15` outdoors).
 */
export const volumetricStairTile: TileDefinition = {
  id: 'volumetric_stair',
  char: '/',
  name: 'Volumetric Stair',
  type: 'volumetric_stair',
  solid: false,
  isStair: true,
  blocksHeight: 0,
  blocksProjectiles: false,
  bakedTopColor: '#64748b',
  bakedFrontColor: '#334155',
  renderLayer0(g, _tx, _ty, sx, sy, state) {
    const drew = drawBase64Sprite(
      g,
      {
        base64: bogTiles_14_11,
        cellWidth: TILE_SIZE,
        cellHeight: TILE_SIZE,
        col: 0,
        row: 0,
        renderWidth: TILE_SIZE,
        renderHeight: TILE_SIZE,
        anchor: 'top-left',
      },
      sx,
      sy,
      state.t
    );
    if (drew) return;

    g.fillStyle = '#475569';
    g.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    g.fillStyle = '#94a3b8';
    for (let stepY = 2; stepY < TILE_SIZE; stepY += 4) {
      g.fillRect(sx + 1, sy + stepY, TILE_SIZE - 2, 2);
    }
  },
};
