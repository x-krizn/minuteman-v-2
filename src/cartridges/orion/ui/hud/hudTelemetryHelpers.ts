/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ResolvedCombatSkill } from '../../systems';
import { PERFECT_BLOCK_WINDOW_SEC } from '../../constants';
export { selectScreenTopTargetEnemy } from '../../systems/targetHudSelection';

/**
 * Pure derived telemetry row for the right-side Skills 1–5 HUD rail.
 */
export interface SkillTelemetryRow {
  slotNum: 1 | 2 | 3 | 4 | 5;
  keyBadge: string;
  label: string;
  ammoText: string;
  hitCountText: string | null;
  cooldownText: string | null;
  cooldownPct: number;
  onCooldown: boolean;
  isReloading: boolean;
  isDurationActive: boolean;
  activeRemainingSec: number;
  isHeldBlock: boolean;
  isPerfectBlock: boolean;
  isAvailable: boolean;
  isTripped: boolean;
  accentHex: string;
}

/**
 * Computes the compact ammo/charge ratio, `[xN]` hit-count tag, cooldown sweep, and status tone
 * for a single skill slot (`1..5`) so both Classic and Mech Visor HUDs share identical readouts.
 */
export function resolveSkillTelemetryRow(opts: {
  slotNum: 1 | 2 | 3 | 4 | 5;
  keyBadge: string;
  skill: ResolvedCombatSkill | null;
  ammo: number;
  maxAmmo: number;
  isReloading: boolean;
  reloadTimer: number;
  reloadDurationSec?: number;
  isHoldingBlock: boolean;
  blockHoldTimer?: number;
  isTripped: boolean;
  isAuxActive?: boolean;
  isSideActive?: boolean;
}): SkillTelemetryRow {
  const {
    slotNum,
    keyBadge,
    skill,
    ammo,
    maxAmmo,
    isReloading,
    reloadTimer,
    reloadDurationSec = 1.2,
    isHoldingBlock,
    blockHoldTimer = 0,
    isTripped,
    isAuxActive = false,
    isSideActive = false,
  } = opts;

  const isSlot1 = slotNum === 1;
  const isBasicNoReload = Boolean(isSlot1 && skill?.noReload);
  const isSkillReloading = Boolean(isSlot1 && isReloading && !isBasicNoReload);
  const rawCd = isSkillReloading ? Math.max(0, reloadTimer) : Math.max(0, skill?.currentCooldown || 0);
  const maxCd = Math.max(
    0.25,
    isSkillReloading ? Math.max(0.25, reloadDurationSec) : Math.max(0.25, skill?.cooldownSec || 1.0)
  );
  const onCooldown = rawCd > 0.05;
  const cooldownPct = onCooldown ? Math.max(0, Math.min(100, (rawCd / maxCd) * 100)) : 0;
  const activeRem = Math.max(0, skill?.activeRemaining || 0);
  const isDurationActive = activeRem > 0.05;
  const isAvailable = Boolean(skill && skill.available && skill.id !== 'none');
  const isHeldBlock = Boolean(skill?.isBlock && isHoldingBlock);
  const isPerfectBlock = Boolean(isHeldBlock && blockHoldTimer <= PERFECT_BLOCK_WINDOW_SEC);

  // Compact human label
  const rawLabel = skill?.shortLabel || skill?.name || 'Empty';
  const label = rawLabel.length > 10 ? `${rawLabel.slice(0, 9)}…` : rawLabel;

  // Ammo / charge ratio readout
  let ammoText = '--';
  if (!isAvailable || !skill) {
    ammoText = '--';
  } else if (isTripped) {
    ammoText = '0E';
  } else if (isSkillReloading) {
    ammoText = `RLD ${rawCd.toFixed(1)}s`;
  } else if (isSlot1) {
    if (isBasicNoReload) {
      ammoText = '∞';
    } else {
      const safeMax = Math.max(1, maxAmmo);
      const safeCur = Math.max(0, Math.min(safeMax, ammo));
      ammoText = `${safeCur}/${safeMax}`;
    }
  } else if (skill.isBlock) {
    ammoText = isHeldBlock ? (isPerfectBlock ? 'PERF' : 'GRD') : 'RDY';
  } else if (typeof skill.internalCharges === 'number' && skill.internalCharges > 1) {
    const cur = Math.max(0, skill.remainingCharges ?? skill.internalCharges);
    ammoText = `${cur}/${skill.internalCharges}`;
  } else if (skill.sourceCategory === 'belt' && typeof skill.itemCount === 'number') {
    ammoText = `x${Math.max(0, skill.itemCount)}`;
  } else if ((skill.cooldownSec || 0) > 0.05) {
    ammoText = onCooldown ? '0/1' : '1/1';
  } else {
    ammoText = 'RDY';
  }

  // Hit-count / salvo tag (`[x1]`, `[x5]`, `[BLK]`, `[BUF]`)
  let hitCountText: string | null = null;
  if (isAvailable && skill) {
    if (skill.isBlock) {
      hitCountText = '[BLK]';
    } else if (skill.sourceCategory === 'utility' && !skill.damage) {
      hitCountText = '[BUF]';
    } else if (typeof skill.ammoCount === 'number' && skill.ammoCount >= 1) {
      hitCountText = `[x${Math.max(1, Math.round(skill.ammoCount))}]`;
    } else if ((skill.damage || 0) > 0 || isSlot1) {
      hitCountText = '[x1]';
    } else if (skill.sourceCategory === 'belt') {
      hitCountText = '[USE]';
    } else {
      hitCountText = '[BUF]';
    }
  }

  // Inline cooldown / active duration timer
  let cooldownText: string | null = null;
  if (isDurationActive) {
    cooldownText = `${activeRem.toFixed(1)}s`;
  } else if (onCooldown && !isSkillReloading) {
    cooldownText = `${rawCd.toFixed(1)}s`;
  }

  const accentHex = !isAvailable
    ? '#334155'
    : isTripped
      ? '#ef4444'
      : isPerfectBlock
        ? '#38bdf8'
        : isDurationActive
          ? '#4ade80'
          : isSkillReloading
            ? '#f59e0b'
            : slotNum >= 4 && isAuxActive
              ? '#c084fc'
              : slotNum >= 4 && isSideActive
                ? '#38bdf8'
                : isSlot1
                  ? '#fde047'
                  : '#94a3b8';

  return {
    slotNum,
    keyBadge,
    label,
    ammoText,
    hitCountText,
    cooldownText,
    cooldownPct,
    onCooldown,
    isReloading: isSkillReloading,
    isDurationActive,
    activeRemainingSec: activeRem,
    isHeldBlock,
    isPerfectBlock,
    isAvailable,
    isTripped,
    accentHex,
  };
}

/**
 * Computes upward-scrolling vertical offset (`translateY` px) and fade opacity
 * for transient HUD notification feeds (toasts above bottom-left stats, combat callouts above bottom-right skills).
 */
export function computeFeedMotion(
  timer: number,
  duration: number,
  maxTravelPx: number = 26
): { opacity: number; translateY: number } {
  const safeDuration = Math.max(0.05, Number.isFinite(duration) ? duration : 2.0);
  const safeTimer = Number.isFinite(timer) ? timer : 0;
  const progress = 1 - Math.max(0, Math.min(1, safeTimer / safeDuration));
  const translateY = -(progress * Math.max(0, maxTravelPx));
  const opacity =
    progress < 0.12
      ? 0.6 + (progress / 0.12) * 0.4
      : Math.max(0, 1 - Math.pow((progress - 0.12) / 0.88, 1.5));
  return {
    opacity: Number(opacity.toFixed(4)),
    translateY: Number(translateY.toFixed(2)),
  };
}

