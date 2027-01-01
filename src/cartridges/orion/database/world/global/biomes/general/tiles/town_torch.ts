/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { drawBase64Sprite } from '../../../../../../systems/render/spriteAtlasCache';
import { OrionState, TileDefinition } from '../../../../../../types';
import { TORCH_EXTINGUISHED_BASE64, TORCH_LIGHTED_BASE64 } from './prop_pack_atlas';

/** Default peaceful interval (in seconds) between periodic Border Town Orc raids. */
export const BORDER_TOWN_RAID_INTERVAL_SEC = 240;

/** Lead window (in seconds) before an automatic Border Town raid when all Town Torches snuff out as a warning. */
export const BORDER_TOWN_RAID_WARNING_SEC = 60;

/** Lead window (in seconds) before a guard/quartermaster manually triggered Border Town raid begins. */
export const BORDER_TOWN_MANUAL_RAID_WARNING_SEC = 5;

/**
 * Returns `true` once Border Town raids can be manually triggered (after winning at least one
 * Border Town raid or defeating Mire Chieftain Gorgath), permanently disabling automatic periodic
 * raids while keeping manual guard-triggered raids available.
 */
export function isBorderTownAutoRaidDisabled(state: OrionState): boolean {
  return Boolean(state.flags?.border_town_raid_victory || state.flags?.bog_relic_boss_3);
}

/**
 * Returns `true` when Border Town is under an active Orc raid, inside a manual 5-second guard-triggered lead-in,
 * or within the 60-second automatic pre-raid warning window (while automatic raids are still enabled).
 */
export function isBorderTownRaidImminent(state: OrionState): boolean {
  if (state.flags?.orc_raid_active) return true;
  if (state.flags?.border_town_raid_manual_pending) return true;
  if (isBorderTownAutoRaidDisabled(state)) return false;
  const raw = state.flags?.border_town_raid_countdown_sec;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw <= BORDER_TOWN_RAID_WARNING_SEC;
  }
  return false;
}

/**
 * Returns `true` when town torches (`'T'`) are burning with a warm amber flame.
 * Town torches burn in calm, safe settlement areas and extinguish during pre-raid warnings, active raids, or Æther Fog intrusion.
 */
export function isTownTorchLit(state: OrionState): boolean {
  if (state.room?.startsWith('fog:')) return false;
  if (state.flags?.aether_fog_active) return false;
  return !isBorderTownRaidImminent(state);
}

/**
 * Canonical database definition for `townTorchTile` (`Town Torch`, id `'town_torch'`, ASCII token `'T'`).
 * Purely an atmospheric settlement torch with lighted and extinguished sprite states — never a Wayfarer Lantern and never triggers lantern warp/kindle prompts.
 */
export const townTorchTile: TileDefinition = {
  id: 'town_torch',
  char: 'T',
  name: 'Town Torch',
  type: 'town_torch',
  solid: true,
  blocksHeight: 1,
  blocksProjectiles: false,
  bakedTopColor: '#f59e0b',
  bakedFrontColor: '#78350f',
  renderProp25D(g, tx, ty, sx, sy, state) {
    const lit = isTownTorchLit(state);
    const t = state.t || 0;
    const baseY = ty * TILE_SIZE + 15;
    const flameY = ty * TILE_SIZE + 5;

    // Ground contact shadow
    g.fillStyle = 'rgba(0, 0, 0, 0.36)';
    g.beginPath();
    g.ellipse(sx, sy + 1, 5.2, 2.1, 0, 0, Math.PI * 2);
    g.fill();

    // Soft flickering warm halo behind lighted torch
    if (lit) {
      const pulse = 0.72 + Math.sin(t * 5.2 + tx * 0.9 + ty * 0.5) * 0.22;
      g.save();
      g.fillStyle = `rgba(245, 158, 11, ${(pulse * 0.36).toFixed(2)})`;
      g.beginPath();
      g.arc(sx, flameY, 6.2, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    drawBase64Sprite(
      g,
      {
        base64: lit ? TORCH_LIGHTED_BASE64 : TORCH_EXTINGUISHED_BASE64,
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

    g.save();
    if (lit) {
      // Subtle rising warm amber ember above the lit torch flame
      const emberPhase = (t * 1.15 + tx * 0.41 + ty * 0.19) % 1;
      const emberX = sx + Math.sin(t * 3.1 + tx) * 1.8;
      const emberY = flameY - 3 - emberPhase * 5;
      g.fillStyle = `rgba(251, 191, 36, ${((1 - emberPhase) * 0.78).toFixed(2)})`;
      g.fillRect(Math.round(emberX), Math.round(emberY), 1, 1);
    } else {
      // Faint rising smoke wisps during pre-raid warnings, raids, or Æther Fog
      for (let i = 0; i < 2; i++) {
        const smokePhase = (t * 0.55 + i * 0.5 + tx * 0.29 + ty * 0.17) % 1;
        const smokeX = sx + Math.sin(t * 2.1 + i * 2.4 + tx) * (1.1 + smokePhase * 2.1);
        const smokeY = flameY - 2 - smokePhase * 8;
        const alpha = Math.max(0, (1 - smokePhase) * 0.42);
        g.fillStyle = `rgba(148, 163, 184, ${alpha.toFixed(2)})`;
        g.fillRect(Math.round(smokeX - 0.5), Math.round(smokeY), 2, 2);
      }
    }
    g.restore();
  },
};
