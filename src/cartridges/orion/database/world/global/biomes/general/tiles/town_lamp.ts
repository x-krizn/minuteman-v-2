/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../../../../../../constants';
import { OrionState, TileDefinition } from '../../../../../../types';

/** Default peaceful interval (in seconds) between periodic Border Town Orc raids. */
export const BORDER_TOWN_RAID_INTERVAL_SEC = 240;

/** Lead window (in seconds) before an automatic Border Town raid when all Town Lamps snuff out as a warning. */
export const BORDER_TOWN_RAID_WARNING_SEC = 60;

/** Lead window (in seconds) before a guard/quartermaster manually triggered Border Town raid begins. */
export const BORDER_TOWN_MANUAL_RAID_WARNING_SEC = 5;

/**
 * Returns `true` once Mire Chieftain Gorgath (Bog Relic Boss 3) has been defeated,
 * permanently disabling automatic periodic Border Town raids while keeping manual guard-triggered raids available.
 */
export function isBorderTownAutoRaidDisabled(state: OrionState): boolean {
  return Boolean(state.flags?.bog_relic_boss_3);
}

/**
 * Returns `true` when Border Town is under an active Orc raid, inside a manual 5-second guard-triggered lead-in,
 * or within the 60-second automatic pre-raid warning window (when Mire Chieftain Gorgath is still undefeated).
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
 * Returns `true` when non-Poe Border Town street lamps (`'T'`) are burning with their warm amber flame.
 * Town lamps burn peacefully during calm intervals and extinguish during pre-raid warnings and active raids.
 */
export function isTownLampLit(state: OrionState): boolean {
  return !isBorderTownRaidImminent(state);
}

/**
 * Canonical database definition for `townLampTile` (`Border Town Street Lamp`, id `'town_lamp'`, ASCII token `'T'`).
 * Purely an atmospheric settlement lamp with a warm amber flame — not a Poe Lantern Anchor and never triggers Poe warp/kindle prompts.
 */
export const townLampTile: TileDefinition = {
  id: 'town_lamp',
  char: 'T',
  name: 'Border Town Street Lamp',
  type: 'town_lamp',
  solid: true,
  blocksHeight: 1,
  blocksProjectiles: false,
  bakedTopColor: '#f59e0b',
  bakedFrontColor: '#78350f',
  renderProp25D(g, tx, ty, sx, sy, state) {
    const lit = isTownLampLit(state);
    const t = state.t || 0;
    const baseY = ty * TILE_SIZE + 15;
    const lampCenterY = ty * TILE_SIZE + 5;

    // Ground contact shadow
    g.fillStyle = 'rgba(0, 0, 0, 0.36)';
    g.beginPath();
    g.ellipse(sx, sy + 1, 5.5, 2.2, 0, 0, Math.PI * 2);
    g.fill();

    // Stone plinth & wrought-iron streetlamp post
    g.fillStyle = '#475569';
    g.fillRect(Math.round(sx - 3), baseY - 3, 6, 3);
    g.fillStyle = '#1e293b';
    g.fillRect(Math.round(sx - 1), lampCenterY + 2, 2, baseY - lampCenterY - 4);
    g.fillStyle = '#334155';
    g.fillRect(Math.round(sx - 1), lampCenterY + 3, 1, baseY - lampCenterY - 6);

    // Iron lamp cage hood & base collar
    g.fillStyle = '#0f172a';
    g.fillRect(Math.round(sx - 3), lampCenterY - 4, 6, 2);
    g.fillRect(Math.round(sx - 2), lampCenterY - 5, 4, 1);
    g.fillRect(Math.round(sx - 3), lampCenterY + 2, 6, 1);

    // Lamp glass housing frame
    g.fillStyle = lit ? '#451a03' : '#1e293b';
    g.fillRect(Math.round(sx - 2), lampCenterY - 2, 4, 4);
    g.fillStyle = '#334155';
    g.fillRect(Math.round(sx - 3), lampCenterY - 2, 1, 4);
    g.fillRect(Math.round(sx + 2), lampCenterY - 2, 1, 4);

    g.save();
    if (lit) {
      // Warm flickering amber flame & gentle rising spark
      const flicker = Math.sin(t * 10.5 + tx * 2.3 + ty * 1.1) * 0.6;
      const pulse = 0.72 + Math.sin(t * 5.2 + tx * 0.9) * 0.22;

      g.fillStyle = `rgba(245, 158, 11, ${(pulse * 0.44).toFixed(2)})`;
      g.beginPath();
      g.arc(sx, lampCenterY, 5.8, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = '#ea580c';
      g.fillRect(Math.round(sx - 1.5), Math.round(lampCenterY - 2 + flicker * 0.4), 3, 4);
      g.fillStyle = '#fbbf24';
      g.fillRect(Math.round(sx - 1), Math.round(lampCenterY - 2 + flicker * 0.3), 2, 3);
      g.fillStyle = '#fef08a';
      g.fillRect(Math.round(sx - 0.5), Math.round(lampCenterY - 1), 1, 2);

      // Subtle rising warm amber ember above the chimney cap
      const emberPhase = (t * 1.1 + tx * 0.41 + ty * 0.19) % 1;
      const emberX = sx + Math.sin(t * 3.1 + tx) * 1.8;
      const emberY = lampCenterY - 5 - emberPhase * 5;
      g.fillStyle = `rgba(251, 191, 36, ${((1 - emberPhase) * 0.75).toFixed(2)})`;
      g.fillRect(Math.round(emberX), Math.round(emberY), 1, 1);
    } else {
      // Extinguished dark glass & faint rising smoke wisps during the 60s pre-raid warning and active raid
      g.fillStyle = '#0f172a';
      g.fillRect(Math.round(sx - 1), Math.round(lampCenterY - 1), 2, 2);

      for (let i = 0; i < 2; i++) {
        const smokePhase = (t * 0.55 + i * 0.5 + tx * 0.29 + ty * 0.17) % 1;
        const smokeX = sx + Math.sin(t * 2.1 + i * 2.4 + tx) * (1.2 + smokePhase * 2.2);
        const smokeY = lampCenterY - 5 - smokePhase * 9;
        const alpha = Math.max(0, (1 - smokePhase) * 0.42);
        g.fillStyle = `rgba(148, 163, 184, ${alpha.toFixed(2)})`;
        g.fillRect(Math.round(smokeX - 0.5), Math.round(smokeY), 2, 2);
      }
    }
    g.restore();
  },
};
