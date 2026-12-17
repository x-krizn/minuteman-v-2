/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { drawBase64Sprite } from '../../../../../../systems/render/spriteAtlasCache';
import { OrionState, TileDefinition } from '../../../../../../types';

/**
 * Embedded 16x16 pixel-art PNG asset for the Local Respawn Shrine (`H`).
 */
export const POE_SHRINE_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAo0lEQVR4AeSR3QnDMAyEk07RPbx6J+kQGaIvrj6BjsMpgpLHGC4++X4MzmO7uG5QMD/Ha3bP1L5BhLf38fT8qWwt0I0Rnh5mpql2OFABQkA3VniMgS/heh7ERwXBFYZ7kJlCAHeoAHEN+QwHHoaroMTaEX9h1VXg5hnL545nQfhPv8dDq84M8GTBHovhH0Rkx58FEA4AvAMeUB4V1AFih/LV/gUAAP//XEmpIgAAAAZJREFUAwASKEohPNNU8wAAAABJRU5ErkJggg==';

/**
 * Checks whether a specific Local Respawn Shrine tile `(tx, ty)` is currently active.
 * Shrines stay lit ONLY while `state.activeShrineAnchor` points to that Shrine inside the pilot's current local area.
 */
export function isShrineTileActive(
  state: OrionState,
  tx: number,
  ty: number,
  effectiveRoomOverride?: string
): boolean {
  const anchor = state.activeShrineAnchor;
  if (!anchor) return false;
  if (anchor.tx !== tx || anchor.ty !== ty) return false;
  const roomKey = state.room || '-3,-1';
  const effRoom = effectiveRoomOverride || `${state.rx},${state.ry}`;
  return (
    anchor.room === roomKey ||
    anchor.effectiveRoom === effRoom ||
    anchor.effectiveRoom === roomKey
  );
}

/**
 * Canonical database definition for `poeShrineTile` (`Local Respawn Shrine`, id `'poe_shrine'`, ASCII token `'H'`).
 * Automatically kindled by the Poe companion when entering a mini-dungeon or boss arena; acts as a temporary
 * respawn-only anchor that extinguishes immediately upon leaving the local area.
 */
export const poeShrineTile: TileDefinition = {
  id: 'poe_shrine',
  char: 'H',
  name: 'Local Respawn Shrine',
  type: 'shrine',
  solid: true,
  blocksHeight: 1,
  blocksProjectiles: false,
  bakedTopColor: '#38bdf8',
  bakedFrontColor: '#475569',
  renderProp25D(g, tx, ty, sx, sy, state) {
    const isActive = isShrineTileActive(state, tx, ty);

    // Grounded elliptical shadow beneath the shrine plinth
    g.fillStyle = 'rgba(0, 0, 0, 0.38)';
    g.beginPath();
    g.ellipse(sx, sy + 1, 6.5, 2.6, 0, 0, Math.PI * 2);
    g.fill();

    // Base 16x16 pixel-art Shrine sprite
    drawBase64Sprite(
      g,
      {
        base64: POE_SHRINE_BASE64,
        cellWidth: 16,
        cellHeight: 16,
        col: 0,
        row: 0,
        renderWidth: 16,
        renderHeight: 16,
        anchor: 'bottom-center',
      },
      sx,
      ty * TILE_SIZE + 15,
      state.t
    );

    if (!isActive) return;

    // Spectral cyan-gold Poe spirit fire floating over the active Shrine basin
    const flicker = Math.sin(state.t * 9.6 + tx * 1.9 + ty * 1.3) * 0.6;
    const pulse = 0.72 + Math.sin(state.t * 4.6 + tx) * 0.24;
    const flameY = ty * TILE_SIZE + 4;

    g.save();
    // Soft outer spirit aura
    g.fillStyle = `rgba(56, 189, 248, ${(pulse * 0.36).toFixed(2)})`;
    g.beginPath();
    g.arc(sx, flameY, 6.2, 0, Math.PI * 2);
    g.fill();

    // Warm inner cyan-gold flame tongue
    g.fillStyle = '#38bdf8';
    g.fillRect(Math.round(sx - 2), Math.round(flameY - 2 + flicker * 0.5), 4, 4);
    g.fillStyle = '#fde68a';
    g.fillRect(Math.round(sx - 1), Math.round(flameY - 1), 2, 2);

    // Rising spirit motes signaling active local respawn attunement
    for (let i = 0; i < 2; i++) {
      const motePhase = (state.t * 1.25 + tx * 0.31 + i * 0.5) % 1;
      const moteX = sx + Math.sin(state.t * 3.8 + ty + i * 2.1) * 3.2;
      const moteY = flameY - 2 - motePhase * 8;
      g.fillStyle =
        i === 0
          ? `rgba(125, 211, 252, ${((1 - motePhase) * 0.85).toFixed(2)})`
          : `rgba(253, 230, 138, ${((1 - motePhase) * 0.75).toFixed(2)})`;
      g.fillRect(Math.round(moteX), Math.round(moteY), 1, 1);
    }
    g.restore();
  },
};
