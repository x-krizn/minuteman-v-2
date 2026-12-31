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
 * Computes vertical offset (`translateY` px) and fade opacity for transient HUD notification feeds
 * (scrolling upward above bottom rails by default, or downward below top rails when flipped).
 */
export function computeFeedMotion(
  timer: number,
  duration: number,
  maxTravelPx: number = 26,
  direction: 'up' | 'down' = 'up'
): { opacity: number; translateY: number } {
  const safeDuration = Math.max(0.05, Number.isFinite(duration) ? duration : 2.0);
  const safeTimer = Number.isFinite(timer) ? timer : 0;
  const progress = 1 - Math.max(0, Math.min(1, safeTimer / safeDuration));
  const sign = direction === 'down' ? 1 : -1;
  const translateY = sign * progress * Math.max(0, maxTravelPx);
  const opacity =
    progress < 0.12
      ? 0.6 + (progress / 0.12) * 0.4
      : Math.max(0, 1 - Math.pow((progress - 0.12) / 0.88, 1.5));
  return {
    opacity: Number(opacity.toFixed(4)),
    translateY: Number(translateY.toFixed(2)),
  };
}

/**
 * Semantic color tone for a grouped equipment header above the bottom-right Skills 1–5 rows.
 */
export type SkillHeaderTone = 'primary' | 'side' | 'aux' | 'item' | 'none';

/**
 * Single rendered section inside the bottom-right combat display containing a header
 * (hidden when collapsed into the primary 2H/paired weapon or for inactive 1H rows) and its skill slots.
 */
export interface CombatSkillGroupSection {
  id: string;
  showHeader: boolean;
  label: string;
  fullLabel: string;
  tone: SkillHeaderTone;
  slots: Array<{ slotNum: 1 | 2 | 3 | 4 | 5; skill: ResolvedCombatSkill | null }>;
}

function cleanSourceLabelFromSkill(skill: ResolvedCombatSkill): string {
  return (skill.sourceSlotName || skill.name || '')
    .replace(
      /^(Power Stance \(2H\)|Paired|Side Shield|Side \(Unpaired\)|Side Consumable|Back Launcher):\s*/i,
      ''
    )
    .replace(/\s*\[Skill \d+\]\s*/gi, '')
    .replace(/\s*\(Side Holstered\)\s*/gi, '')
    .replace(/\s*\(×\d+\)\s*/g, '')
    .trim();
}

function classifySkillSource(
  skill: ResolvedCombatSkill | null,
  slot1Id: string,
  primaryName: string,
  resolveEquipmentName: (id: string) => string
): { key: string; label: string; tone: SkillHeaderTone } {
  if (!skill || skill.id === 'none') {
    return { key: 'none', label: '', tone: 'none' };
  }

  const cdKey = skill.cooldownKey || '';
  const parts = cdKey.split(':');
  const prefix = parts[0] || '';
  const rawId = parts[1] || '';

  if (prefix === 'item' || skill.sourceCategory === 'belt') {
    const itemId = skill.itemId || rawId;
    const itemLabel = (itemId ? resolveEquipmentName(itemId) : '') || cleanSourceLabelFromSkill(skill) || 'Item';
    return { key: `item:${itemId || itemLabel}`, label: itemLabel, tone: 'item' };
  }

  if (prefix === 'wpn_aux') {
    const auxLabel = (rawId ? resolveEquipmentName(rawId) : '') || cleanSourceLabelFromSkill(skill) || 'Launcher';
    return { key: `aux:${rawId || auxLabel}`, label: auxLabel, tone: 'aux' };
  }

  if (prefix === 'wpn_side') {
    const sideLabel = (rawId ? resolveEquipmentName(rawId) : '') || cleanSourceLabelFromSkill(skill) || 'Sidearm';
    return { key: `side:${rawId || sideLabel}`, label: sideLabel, tone: 'side' };
  }

  if (prefix === 'wpn_spec') {
    if (!rawId || rawId === slot1Id) {
      return { key: 'primary', label: primaryName, tone: 'primary' };
    }
    const specLabel = resolveEquipmentName(rawId) || cleanSourceLabelFromSkill(skill) || 'Offhand';
    return { key: `side:${rawId}`, label: specLabel, tone: 'side' };
  }

  if (prefix === 'wpn') {
    if (!rawId || rawId === slot1Id) {
      return { key: 'primary', label: primaryName, tone: 'primary' };
    }
    const sideLabel = resolveEquipmentName(rawId) || cleanSourceLabelFromSkill(skill) || 'Shield';
    return { key: `side:${rawId}`, label: sideLabel, tone: 'side' };
  }

  const fallback = cleanSourceLabelFromSkill(skill);
  if (!fallback || fallback.toLowerCase() === primaryName.toLowerCase()) {
    return { key: 'primary', label: primaryName, tone: 'primary' };
  }
  return { key: `side:${fallback}`, label: fallback, tone: 'side' };
}

/**
 * Groups resolved Skills 1–5 beneath their real equipment/source headers:
 * - Skills 1–3 always sit under the primary weapon header.
 * - On 2H Power Stance / Paired single-weapon loadouts, Skills 4–5 fold into the primary group (no second header).
 * - On dual-source loadouts (side shield, side weapon, back launcher), Skills 4–5 share one secondary header.
 * - On split loadouts (e.g., back launcher on 4 + consumable item on 5), each gets its own header.
 * - On inactive empty 1H slots (`id === 'none'`), no bogus header is emitted.
 */
export function resolveSkillWeaponHeaderGroups(opts: {
  slot1Id: string;
  primaryName: string;
  skillSlots: Array<ResolvedCombatSkill | null>;
  resolveEquipmentName: (id: string) => string;
}): CombatSkillGroupSection[] {
  const { slot1Id, primaryName, skillSlots, resolveEquipmentName } = opts;
  const resolvedPrimary = (primaryName || resolveEquipmentName(slot1Id) || 'Primary').trim();

  const primarySection: CombatSkillGroupSection = {
    id: 'primary',
    showHeader: true,
    label: resolvedPrimary,
    fullLabel: resolvedPrimary,
    tone: 'primary',
    slots: [
      { slotNum: 1, skill: skillSlots[0] ?? null },
      { slotNum: 2, skill: skillSlots[1] ?? null },
      { slotNum: 3, skill: skillSlots[2] ?? null },
    ],
  };

  const s4 = skillSlots[3] ?? null;
  const s5 = skillSlots[4] ?? null;
  const c4 = classifySkillSource(s4, slot1Id, resolvedPrimary, resolveEquipmentName);
  const c5 = classifySkillSource(s5, slot1Id, resolvedPrimary, resolveEquipmentName);

  const sections: CombatSkillGroupSection[] = [primarySection];

  if (c4.key === 'primary' && c5.key === 'primary') {
    primarySection.slots.push({ slotNum: 4, skill: s4 }, { slotNum: 5, skill: s5 });
    return sections;
  }

  if (c4.key === 'primary') {
    primarySection.slots.push({ slotNum: 4, skill: s4 });
    sections.push({
      id: `s5_${c5.key}`,
      showHeader: c5.tone !== 'none',
      label: c5.label,
      fullLabel: c5.label,
      tone: c5.tone,
      slots: [{ slotNum: 5, skill: s5 }],
    });
    return sections;
  }

  if (c5.key === 'primary') {
    primarySection.slots.push({ slotNum: 5, skill: s5 });
    sections.push({
      id: `s4_${c4.key}`,
      showHeader: c4.tone !== 'none',
      label: c4.label,
      fullLabel: c4.label,
      tone: c4.tone,
      slots: [{ slotNum: 4, skill: s4 }],
    });
    return sections;
  }

  if (c4.key === c5.key) {
    sections.push({
      id: `sec_${c4.key}`,
      showHeader: c4.tone !== 'none',
      label: c4.label,
      fullLabel: c4.label,
      tone: c4.tone,
      slots: [
        { slotNum: 4, skill: s4 },
        { slotNum: 5, skill: s5 },
      ],
    });
    return sections;
  }

  sections.push({
    id: `s4_${c4.key}`,
    showHeader: c4.tone !== 'none',
    label: c4.label,
    fullLabel: c4.label,
    tone: c4.tone,
    slots: [{ slotNum: 4, skill: s4 }],
  });
  sections.push({
    id: `s5_${c5.key}`,
    showHeader: c5.tone !== 'none',
    label: c5.label,
    fullLabel: c5.label,
    tone: c5.tone,
    slots: [{ slotNum: 5, skill: s5 }],
  });

  return sections;
}


