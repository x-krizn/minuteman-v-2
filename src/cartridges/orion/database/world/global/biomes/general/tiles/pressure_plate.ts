/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { drawBase64Sprite } from '../../../../../../systems/render/spriteAtlasCache';
import { OrionState, TileDefinition } from '../../../../../../types';
import { PRESSURE_PLATE_A_BASE64, PRESSURE_PLATE_B_BASE64 } from './prop_pack_atlas';

/**
 * Returns `true` when a floor pressure plate at `(tx, ty)` is currently depressed
 * (either via a persistent room flag or because the pilot is standing directly on the plate).
 */
export function isPressurePlatePressed(state: OrionState, tx: number, ty: number): boolean {
  const flagKey = `plate:${state.room}:${tx},${ty}`;
  if (state.flags?.[flagKey]) return true;
  const ptx = Math.floor(state.x / TILE_SIZE);
  const pty = Math.floor(state.y / TILE_SIZE);
  return ptx === tx && pty === ty;
}

/**
 * Canonical database definition for `pressurePlateTile` (`Stone Pressure Plate`, id `'pressure_plate'`, ASCII token `'^'`).
 * Floor-flush dual-state puzzle tile (`pressure_plate_a` unpressed / `pressure_plate_b` depressed) staged for future dungeon puzzles.
 */
export const pressurePlateTile: TileDefinition = {
  id: 'pressure_plate',
  char: '^',
  name: 'Stone Pressure Plate',
  type: 'pressure_plate',
  solid: false,
  blocksHeight: 0,
  blocksProjectiles: false,
  bakedTopColor: '#94a3b8',
  bakedFrontColor: '#475569',
  renderLayer1(g, tx, ty, sx, sy, state) {
    const pressed = isPressurePlatePressed(state, tx, ty);
    drawBase64Sprite(
      g,
      {
        base64: pressed ? PRESSURE_PLATE_B_BASE64 : PRESSURE_PLATE_A_BASE64,
        cellWidth: 16,
        cellHeight: 16,
        col: 0,
        row: 0,
        renderWidth: TILE_SIZE,
        renderHeight: TILE_SIZE,
        anchor: 'top-left',
      },
      sx,
      sy,
      state.t || 0
    );
  },
};
