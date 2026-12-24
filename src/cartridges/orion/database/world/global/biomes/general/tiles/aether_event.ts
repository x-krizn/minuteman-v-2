/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { drawBase64Sprite } from '../../../../../../systems/render/spriteAtlasCache';
import { OrionState, TileDefinition } from '../../../../../../types';
import { parseBogDungeonRoomCoord } from '../../../../overworld/belldor/outskirts/the_bog/map_sunken_crypt_dungeon';
import { AETHER_EVENT_BASE64 } from './prop_pack_atlas';

const SURFACE_DUNGEON_ENTRANCE_ROOMS = new Set(['4,2', '9,-1', '8,1']);

/**
 * Returns `true` when tile character `ch` in `roomCoord` renders as an interactive Æther Event
 * conduit (reusable `'@'`, Lady of the Lake summoning node `'!'` in `'2,1'`, surface dungeon
 * entrances, or B1F/final-floor dungeon portals).
 */
export function isAetherEventTileInRoom(ch: string, roomCoord: string): boolean {
  if (ch === '@') return true;
  if (ch === '!' && roomCoord === '2,1') return true;
  if (ch === 'Q') {
    if (SURFACE_DUNGEON_ENTRANCE_ROOMS.has(roomCoord)) return true;
    const dngInfo = parseBogDungeonRoomCoord(roomCoord);
    if (dngInfo) {
      return Boolean(
        (dngInfo.floor === 1 && dngInfo.isEntryRoom) ||
          (dngInfo.isFinalRoom && !dngInfo.descendTargetCoord && !dngInfo.ascendTargetCoord)
      );
    }
  }
  return false;
}

/**
 * Returns `true` when a `'Q'` conduit tile in `roomCoord` represents an interior multi-floor
 * dungeon ladder rather than a Colossal Waygate or Æther Event portal.
 */
export function isDungeonLadderConduitInRoom(ch: string, roomCoord: string): boolean {
  if (ch !== 'Q') return false;
  if (SURFACE_DUNGEON_ENTRANCE_ROOMS.has(roomCoord)) return false;
  const dngInfo = parseBogDungeonRoomCoord(roomCoord);
  if (!dngInfo) return false;
  const isSurfacePortal =
    (dngInfo.floor === 1 && dngInfo.isEntryRoom) ||
    (dngInfo.isFinalRoom && !dngInfo.descendTargetCoord && !dngInfo.ascendTargetCoord);
  return !isSurfacePortal;
}

/**
 * Reusable 2.5D renderer for the `16x16` Æther Event sprite, layered with a Waygate-matched
 * cyan-violet radial aura, concentric ground ripples, rising Æther wisps, and orbiting motes.
 */
export function renderAetherEventSprite25D(
  g: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  sx: number,
  sy: number,
  state: OrionState,
  intensity: number = 1
): void {
  const t = state.t || 0;
  const baseY = ty * TILE_SIZE + 15;
  const bob = Math.sin(t * 3.2 + tx * 0.7 + ty * 0.4) * 1.6;
  const pulse = 0.65 + Math.sin(t * 4.0 + tx * 0.6) * 0.3;
  const ringPhase = (t * 0.85 + tx * 0.17 + ty * 0.23) % 1;
  const orbCenterY = baseY - 8 + bob;

  // 1. Ground contact shadow + concentric pulsing cyan/violet Æther ripple rings
  g.save();
  g.fillStyle = 'rgba(0, 0, 0, 0.46)';
  g.beginPath();
  g.ellipse(sx, sy + 1.5, 7.6, 3.0, 0, 0, Math.PI * 2);
  g.fill();

  // Inner violet grounding pool (matches Colossal Waygate base glow)
  g.fillStyle = `rgba(192, 132, 252, ${(pulse * 0.3 * intensity).toFixed(2)})`;
  g.beginPath();
  g.ellipse(sx, baseY - 2, 6.2, 2.4, 0, 0, Math.PI * 2);
  g.fill();

  // Expanding cyan ground-plane harmonic ring
  const ringRx = 4.2 + ringPhase * 5.2;
  const ringRy = 1.6 + ringPhase * 2.1;
  g.strokeStyle = `rgba(103, 232, 249, ${((1 - ringPhase) * 0.55 * intensity).toFixed(2)})`;
  g.lineWidth = 1;
  g.beginPath();
  g.ellipse(sx, baseY - 1.5, ringRx, ringRy, 0, 0, Math.PI * 2);
  g.stroke();

  // 2. Layered Waygate-matched cyan-violet radial glow aura behind the sprite
  const auraR = (10.5 + pulse * 2.4) * Math.min(1.2, intensity);
  const grad = g.createRadialGradient(sx, orbCenterY, 1.2, sx, orbCenterY, auraR);
  grad.addColorStop(0, `rgba(165, 243, 252, ${(0.38 * pulse * intensity).toFixed(2)})`);
  grad.addColorStop(0.42, `rgba(34, 211, 238, ${(0.28 * pulse * intensity).toFixed(2)})`);
  grad.addColorStop(0.76, `rgba(192, 132, 252, ${(0.18 * pulse * intensity).toFixed(2)})`);
  grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(sx, orbCenterY, auraR, 0, Math.PI * 2);
  g.fill();

  // 3. Soft vertical rising Æther wisps behind the sprite
  for (let i = 0; i < 3; i++) {
    const wispPhase = (t * 0.95 + i * 0.33 + tx * 0.13) % 1;
    const wispX = sx + Math.sin(t * 2.6 + i * 2.1 + tx) * 3.8;
    const wispBottomY = baseY - 2 - wispPhase * 13;
    const wispH = 4 + Math.sin(wispPhase * Math.PI) * 3;
    g.fillStyle = i % 2 === 0 ? '#67e8f9' : '#c084fc';
    g.globalAlpha = Math.sin(wispPhase * Math.PI) * 0.34 * intensity;
    g.fillRect(Math.round(wispX - 0.5), Math.round(wispBottomY - wispH), 1.4, wispH);
  }
  g.restore();

  // 4. Native 16x16 Æther Event sprite
  drawBase64Sprite(
    g,
    {
      base64: AETHER_EVENT_BASE64,
      cellWidth: 16,
      cellHeight: 16,
      col: 0,
      row: 0,
      renderWidth: 16,
      renderHeight: 16,
      anchor: 'bottom-center',
    },
    sx,
    Math.round(baseY + bob),
    t
  );

  // 5. Orbiting dual-tone Waygate Æther motes spiraling upward around the sprite
  g.save();
  for (let i = 0; i < 4; i++) {
    const phase = (t * 1.25 + i * 0.25 + tx * 0.19) % 1;
    const orbitAngle = t * 3.8 + i * (Math.PI * 0.5) + tx;
    const orbitR = 5.4 - phase * 1.4;
    const mx = sx + Math.cos(orbitAngle) * orbitR;
    const my = baseY - 2.5 - phase * 15.5 + Math.sin(orbitAngle) * 1.2;
    g.fillStyle = i % 2 === 0 ? '#67e8f9' : '#e879f9';
    g.globalAlpha = Math.sin(phase * Math.PI) * 0.9 * Math.min(1.1, intensity);
    const sz = i % 2 === 0 ? 1.5 : 1.3;
    g.fillRect(Math.round(mx - sz * 0.5), Math.round(my - sz * 0.5), sz, sz);
  }
  g.restore();
}

/**
 * Canonical database definition for `aetherEventTile` (`Æther Event`, id `'aether_event'`, ASCII token `'@'`).
 * Reusable interactive Ætheric event/portal node for summoning rituals, dungeon thresholds, and future locations.
 */
export const aetherEventTile: TileDefinition = {
  id: 'aether_event',
  char: '@',
  name: 'Æther Event',
  type: 'aether_event',
  solid: true,
  blocksHeight: 1,
  blocksProjectiles: false,
  bakedTopColor: '#38bdf8',
  bakedFrontColor: '#4c1d95',
  renderProp25D(g, tx, ty, sx, sy, state) {
    renderAetherEventSprite25D(g, tx, ty, sx, sy, state, 1);
  },
};
