/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  getActionPrimaryKeyBadge,
  subscribeControlBindings,
} from '../../../../engine/input/inputBindingsStore';
import {
  classifyWeaponCombatArchetype,
  getWeaponDefinition,
} from '../../database/equipment/weapons';
import {
  doesPilotMeetFeatEquipmentRequirement,
  evaluateActiveSpecialistStance,
  getActiveLegendaryEngineHooks,
  normalizeCanonicalFeatId,
} from '../../database/progression';
import {
  activateResolvedCombatSkill,
  firePrimarySalvoShot,
  getResolvedCombatSkills,
  PERFECT_BLOCK_WINDOW_SEC,
  releaseHeldBlock,
  ResolvedCombatSkill,
  spawnParticles,
  startHoldingBlock,
} from '../../systems';
import { OrionState } from '../../types';

/**
 * Shared CSS `textShadow` style string producing a crisp `1px` dark pixel-art outline on React overlay HUD labels. Supports the React overlay HUD.
 */
export const OUTLINED_TEXT =
  '[text-shadow:_-1px_-1px_0_#020617,_1px_-1px_0_#020617,_-1px_1px_0_#020617,_1px_1px_0_#020617,_0_1px_3px_#020617]';

/**
 * Renders an inline SVG vector icon for a combat action or weapon slot on the skill deck. Supports the React overlay HUD.
 */
export function renderSkillGlyph(
  skill: ResolvedCombatSkill | null,
  index: number
): React.ReactNode {
  if (!skill || !skill.available || skill.id === 'none') {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#475569]" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="5" strokeDasharray="2 2" />
      </svg>
    );
  }

  if (skill.sourceCategory === 'belt') {
    if (skill.itemId === 'demantoid_flask') {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#4ade80]" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          <rect x="4" y="4" width="16" height="16" rx="3" strokeWidth="1.6" />
        </svg>
      );
    }
    if (skill.itemId === 'grail_water') {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#38bdf8]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3c-4 5-6 8-6 11a6 6 0 0012 0c0-3-2-6-6-11z" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#fbbf24]" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="7" y="4" width="10" height="16" rx="4" />
        <path d="M7 12h10" />
      </svg>
    );
  }

  const wId = skill.weaponId || '';
  const arch = classifyWeaponCombatArchetype(getWeaponDefinition(wId), wId);
  const isShield = arch.isShield;
  const isCatalyst = arch.isCatalystOrBattery;
  const isBowOrQuiver = arch.isBow || arch.isQuiverOrBandolier;
  const isSpearOrLance = arch.isSpearOrPolearm;
  const isMace = arch.isBluntOrStaff;
  const isAxe = arch.isAxe;
  const isSwordOrKhopesh = arch.isBlade;

  if (isCatalyst) {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#e879f9]" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="12,2 19,9 12,22 5,9" strokeLinejoin="round" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    );
  }

  if (index === 0) {
    if (isShield) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#38bdf8]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z" />
        </svg>
      );
    }
    if (isBowOrQuiver) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#4ade80]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 19L19 5M19 5h-6M19 5v6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 8c5 0 8 3 8 8" strokeLinecap="round" />
        </svg>
      );
    }
    if (isSpearOrLance) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#7dd3fc]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 20L20 4M14 4h6v6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    if (isMace) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#fbbf24]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 19l9-9" strokeLinecap="round" />
          <polygon points="14,4 20,4 20,10 14,10" />
        </svg>
      );
    }
    if (isAxe) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#fb923c]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 19L17 7" strokeLinecap="round" />
          <path d="M13 4c4 0 7 3 7 7-3 1-5 0-7-2" strokeLinejoin="round" />
        </svg>
      );
    }
    if (isSwordOrKhopesh) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#e879f9]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 20L19 5M14 5h5v5M7 13l4 4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#38bdf8]" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="6" />
        <path d="M12 3v4M12 17v4M3 12h4M17 12h4" strokeLinecap="round" />
      </svg>
    );
  }

  if (index === 1) {
    if (isShield || isSwordOrKhopesh) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#fbbf24]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z" />
          <path d="M9 12h6M12 9v6" strokeLinecap="round" />
        </svg>
      );
    }
    if (isBowOrQuiver) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#fde047]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 19V5M6 17L4 7M18 17l2-10" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#fbbf24]" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="12,3 14.8,8.8 21,9.5 16.5,14 17.8,20.2 12,17 6.2,20.2 7.5,14 3,9.5 9.2,8.8" />
      </svg>
    );
  }

  if (index === 2) {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#c084fc]" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M13 3L5 14h6l-1 7 9-11h-6l1-7z" strokeLinejoin="round" />
      </svg>
    );
  }

  if (index === 3 || skill.isBlock) {
    if (skill.isBlock) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#38bdf8]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z" />
          <path d="M12 7v9M8.5 11h7" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#38bdf8]" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="12,3 21,12 12,21 3,12" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#f472b6]" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2l2.4 7.2H22l-6 4.8 2.4 7.2L12 16.4 5.6 21.2 8 14 2 9.2h7.6L12 2z" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Props for `HudSkillDeck`.
 * Supports both Full Tactical and Compact Retro React HUD modes.
 */
export interface HudSkillDeckProps {
  state: OrionState;
  compactRetro?: boolean;
  devMode?: boolean;
}

/**
 * Renders the bottom tactical skill deck (`A`, `B`, `X`, `Y`, `L`, `R`), context interaction prompts, and dialogue banners. Supports both Full Tactical and Compact Retro React HUD modes.
 */
export const HudSkillDeck: React.FC<HudSkillDeckProps> = ({
  state,
  compactRetro = false,
  devMode = false,
}) => {
  const [, setBindingsTick] = useState(0);
  useEffect(() => {
    return subscribeControlBindings(() => {
      setBindingsTick((t) => (t + 1) % 1000);
    });
  }, []);

  const xKey = getActionPrimaryKeyBadge('x');
  const yKey = getActionPrimaryKeyBadge('y');
  const rKey = getActionPrimaryKeyBadge('r');
  const slotKeyBadges = [xKey, yKey, rKey, `${yKey}+`, `${rKey}+`] as const;

  const combatSkills = getResolvedCombatSkills(state);
  const skillSlots: Array<ResolvedCombatSkill | null> = [
    combatSkills.skill1,
    combatSkills.skill2,
    combatSkills.skill3,
    combatSkills.skill4,
    combatSkills.skill5,
  ];
  const isReloading = state.isReloading;
  const reloadTimer = state.reloadTimer;

  const hudCombatCtx = {
    state,
    sound: soundSystem,
    spawnParticles: (x: number, y: number, z: number, count: number, color: string, label?: string) => {
      spawnParticles(state, x, y, z, count, color, label);
    },
    say: (txt: string) => {
      state.toastText = txt;
      state.toastTimer = 2.2;
    },
  };

  // Build active Spell, Stance, Aura, Buff, and Debuff Helper Chips for the Skill Bar
  const activeFeats = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
  const specEval = evaluateActiveSpecialistStance(state);
  const activeHooks = getActiveLegendaryEngineHooks(state);

  interface SpellStateHelperChip {
    id: string;
    kind: 'buff' | 'stance' | 'aura' | 'debuff';
    label: string;
    detail?: string;
    title: string;
    colorClass: string;
  }

  const spellHelpers: SpellStateHelperChip[] = [];

  // 1. Stealth & Ambush Windows
  const stealthSec = Math.max(
    state.darkMatterConcealmentTimer || 0,
    state.skillActiveTimers?.['util_cloak'] || 0
  );
  if (stealthSec > 0.05) {
    spellHelpers.push({
      id: 'stealth',
      kind: 'buff',
      label: 'STEALTH',
      detail: `${stealthSec.toFixed(1)}s`,
      title: 'Stealth Concealment Active (-75% enemy detection · Ambush feats primed)',
      colorClass: 'border-[#c084fc] bg-[#2e1065]/90 text-[#e9d5ff]',
    });
  } else if ((state.stealthDrTimer || 0) > 0.05) {
    spellHelpers.push({
      id: 'ambush_proc',
      kind: 'buff',
      label: 'AMBUSH',
      detail: `${(state.stealthDrTimer || 0).toFixed(1)}s`,
      title: 'Stealth Ambush Window Active',
      colorClass: 'border-[#e879f9] bg-[#4a044e]/85 text-[#f5d0fe]',
    });
  }

  if ((state.phaseEchoOrigin?.timer || 0) > 0.05) {
    spellHelpers.push({
      id: 'phase_echo',
      kind: 'buff',
      label: 'ECHO',
      detail: `${(state.phaseEchoOrigin?.timer || 0).toFixed(1)}s`,
      title: 'Phase Echo Return Window Active ([B] to snap back to origin)',
      colorClass: 'border-[#38bdf8] bg-[#0c4a6e]/90 text-[#bae6fd]',
    });
  }

  // 2. Active Mobility Stances & Ground Anchors
  if (
    state.activeMobilityStance === 'artillery_assist' &&
    activeFeats.includes('artillery_assist')
  ) {
    const anchorSec = state.stationaryAnchorTimer || 0;
    const hasOutrigger = activeFeats.includes('siege_outrigger') && anchorSec >= 0.75;
    const hasAnchor =
      (activeFeats.includes('recoil_anchor') || activeFeats.includes('siege_outrigger')) &&
      anchorSec >= 0.5;
    spellHelpers.push({
      id: 'stance_artillery',
      kind: 'stance',
      label: hasOutrigger ? 'OUTRIGGER' : hasAnchor ? 'ANCHOR' : 'ARTILLERY',
      detail: hasOutrigger ? 'LOCK' : hasAnchor ? '0-REC' : 'ON',
      title: hasOutrigger
        ? 'Siege Outrigger Deployed (0 Recoil + Knockback Immunity)'
        : hasAnchor
          ? 'Recoil Anchor Deployed (0 Ranged Recoil + Faster Heavy Wind-Up)'
          : 'Artillery Assist Active (-35% Ranged Recoil & Wind-Up Stabilization)',
      colorClass: hasOutrigger
        ? 'border-[#fde047] bg-[#422006]/90 text-[#fef08a]'
        : 'border-[#fbbf24] bg-[#451a03]/85 text-[#fde68a]',
    });
  } else if (
    state.activeMobilityStance === 'shock_dampening' &&
    activeFeats.includes('shock_dampening')
  ) {
    spellHelpers.push({
      id: 'stance_shock',
      kind: 'stance',
      label: state.siegeDampeningActive
        ? 'SIEGE FIELD'
        : state.siegeShieldingActive
          ? 'SIEGE SHD'
          : 'SHOCK DAMP',
      detail: state.siegeDampeningActive ? '-30%' : state.siegeShieldingActive ? '-25%' : 'ON',
      title: state.siegeDampeningActive
        ? 'Siege Dampening Active (96px -30% Enemy/Proj Slow · +4E/s)'
        : state.siegeShieldingActive
          ? 'Siege Shielding Active (-25% Incoming DR capped at 35%)'
          : 'Shock Dampening Active (-20% Recoil/Recovery · -25% Stagger)',
      colorClass: 'border-[#38bdf8] bg-[#082f49]/90 text-[#bae6fd]',
    });
  } else if (
    state.activeMobilityStance === 'wake_stabilizer' &&
    activeFeats.includes('wake_stabilizer')
  ) {
    spellHelpers.push({
      id: 'stance_wake',
      kind: 'stance',
      label: activeFeats.includes('wake_field_system') ? 'WAKE FIELD' : 'WAKE AURA',
      detail: '84px',
      title: 'Wake Stabilizer Active (84px Aura · -15% Enemy Spd / -20% Proj Spd)',
      colorClass: 'border-[#2dd4bf] bg-[#042f2e]/90 text-[#99f6e4]',
    });
  }
  const activeDecoys = (state.mobilityDecoys || []).filter(
    (d) => d.hp > 0 && d.remainingSec > 0
  );
  if (activeDecoys.length > 0) {
    const maxDecoys = activeFeats.includes('juxtaposed') ? 3 : 1;
    spellHelpers.push({
      id: 'mobility_decoys',
      kind: 'buff',
      label: 'DECOY',
      detail: `${activeDecoys.length}/${maxDecoys}`,
      title: activeFeats.includes('juxtaposed')
        ? `Juxtaposed Decoys Active (${activeDecoys.length}/3 · 0.5× Attacks · 100% Upkeep ea · 100% Action E/H)`
        : 'Juxtaposition Aggro Decoy Active',
      colorClass: 'border-[#f472b6] bg-[#500724]/90 text-[#fbcfe8]',
    });
  }

  // 3. Active Martial Codex (S-01..S-19)
  if (specEval.active && specEval.stance) {
    spellHelpers.push({
      id: `codex_${specEval.stance.featId}`,
      kind: 'stance',
      label: specEval.stance.nodeCode,
      detail: specEval.stance.shortTag.slice(0, 6),
      title: `${specEval.stance.nodeCode} ${specEval.stance.stanceName} Active`,
      colorClass: 'border-[#facc15] bg-[#3f2e05]/90 text-[#fef08a]',
    });
  }

  // 4. Timed Active Spells & Buffs (Overdrive, Class Utilities, Optic Lock, Lumina, Charge μ)
  if ((state.overdriveTimer || 0) > 0.05) {
    spellHelpers.push({
      id: 'overdrive',
      kind: 'buff',
      label: 'OVERDRIVE',
      detail: `${(state.overdriveTimer || 0).toFixed(1)}s`,
      title: 'Reactor Overdrive Active (+30% Damage & Tempo)',
      colorClass: 'border-[#fb923c] bg-[#431407]/90 text-[#fed7aa]',
    });
  }
  const phaseSightSec = state.skillActiveTimers?.['util_phase_sight'] || 0;
  if (phaseSightSec > 0.05) {
    spellHelpers.push({
      id: 'phase_sight',
      kind: 'buff',
      label: 'PHASE SIGHT',
      detail: `${phaseSightSec.toFixed(1)}s`,
      title: 'Phase Sight Active',
      colorClass: 'border-[#38bdf8] bg-[#0c4a6e]/90 text-[#bae6fd]',
    });
  }
  const thermalSurgeSec = state.skillActiveTimers?.['util_thermal_surge'] || 0;
  if (thermalSurgeSec > 0.05) {
    spellHelpers.push({
      id: 'thermal_surge',
      kind: 'buff',
      label: 'THERMAL',
      detail: `${thermalSurgeSec.toFixed(1)}s`,
      title: 'Thermal Surge Active',
      colorClass: 'border-[#f97316] bg-[#431407]/90 text-[#fed7aa]',
    });
  }
  const fontSec = state.skillActiveTimers?.['util_font_of_power'] || 0;
  if (fontSec > 0.05) {
    spellHelpers.push({
      id: 'font_of_power',
      kind: 'buff',
      label: 'FONT',
      detail: `${fontSec.toFixed(1)}s`,
      title: 'Font of Power Active',
      colorClass: 'border-[#e879f9] bg-[#4a044e]/90 text-[#f5d0fe]',
    });
  }
  const domeSec = state.skillActiveTimers?.['util_barrier_dome'] || 0;
  if (domeSec > 0.05) {
    spellHelpers.push({
      id: 'barrier_dome',
      kind: 'aura',
      label: 'DOME',
      detail: `${domeSec.toFixed(1)}s`,
      title: 'Aegis Barrier Dome Active',
      colorClass: 'border-[#4ade80] bg-[#052e16]/90 text-[#bbf7d0]',
    });
  }
  if ((state.opticMarkTimer || 0) > 0.05) {
    spellHelpers.push({
      id: 'optic_mark',
      kind: 'buff',
      label: 'OPTIC',
      detail: `${(state.opticMarkTimer || 0).toFixed(1)}s`,
      title: 'Target Optic Mark (+25% Damage)',
      colorClass: 'border-[#fde047] bg-[#422006]/90 text-[#fef08a]',
    });
  }
  if ((state.lightBuffTimer || 0) > 0.05) {
    spellHelpers.push({
      id: 'light_buff',
      kind: 'aura',
      label: 'LUMINA',
      detail: `${(state.lightBuffTimer || 0).toFixed(0)}s`,
      title: `Expanded Light Radius (+${state.lightBuffDelta || 2})`,
      colorClass: 'border-[#fef08a] bg-[#3f2e05]/85 text-[#fef9c3]',
    });
  }
  if ((state.dashIFrameTimer || 0) > 0.02) {
    spellHelpers.push({
      id: 'iframe',
      kind: 'buff',
      label: 'I-FRAME',
      detail: `${(state.dashIFrameTimer || 0).toFixed(1)}s`,
      title: 'Dynamic Engagement Evasion Invulnerability',
      colorClass: 'border-[#38bdf8] bg-[#082f49]/95 text-[#e0f2fe]',
    });
  }
  if ((state.currentMu || 0) >= 0.55 && (state.staggerRecoveryTimer || 0) <= 0) {
    spellHelpers.push({
      id: 'charge_mu',
      kind: 'buff',
      label: 'CHARGE',
      detail: `${Math.round((state.currentMu || 0) * 100)}%`,
      title: 'Directional Charge Momentum Active (Amplifies Melee & Shield Impact Mass)',
      colorClass: 'border-[#38bdf8] bg-[#0c4a6e]/90 text-[#7dd3fc]',
    });
  }

  // 5. Active Auras & Persistent Feat States (Sanctified Wake, Wellspring, Hyper-Armor, Martyr)
  if (
    activeFeats.includes('sanctified_wake') &&
    (state.isBoosterDashing || (state.sanctifiedWakeTimer || 0) > 0.05)
  ) {
    spellHelpers.push({
      id: 'sanctified_wake',
      kind: 'aura',
      label: 'WAKE AURA',
      detail:
        (state.sanctifiedWakeTimer || 0) > 0.05
          ? `${(state.sanctifiedWakeTimer || 0).toFixed(1)}s`
          : 'ON',
      title: 'Sanctified Wake Aura Active (-32% Incoming Projectile Speed in 50% Light Radius)',
      colorClass: 'border-[#a855f7] bg-[#3b0764]/90 text-[#e9d5ff]',
    });
  }
  if (activeFeats.includes('infinite_wellspring')) {
    spellHelpers.push({
      id: 'wellspring',
      kind: 'aura',
      label: 'WELLSPRING',
      detail: 'AURA',
      title: '3.V2 Infinite Wellspring Active (+8 Heat/s Vent & +6 Shield/s Regen)',
      colorClass: 'border-[#2dd4bf] bg-[#042f2e]/90 text-[#99f6e4]',
    });
  }
  if (
    (activeFeats.includes('unfaltering') && state.armor.durability > 0) ||
    activeFeats.includes('unyielding_bulwark') ||
    activeHooks.has('ALWAYS_HYPER_ARMOR')
  ) {
    spellHelpers.push({
      id: 'hyper_armor',
      kind: 'buff',
      label: 'HYPER-ARM',
      detail: 'ON',
      title: 'Stagger & Knockback Immunity Active',
      colorClass: 'border-[#94a3b8] bg-[#1e293b]/90 text-[#f1f5f9]',
    });
  }
  if (activeFeats.includes('martyrs_resolve') && state.frame.integrity <= 80) {
    spellHelpers.push({
      id: 'martyr',
      kind: 'buff',
      label: 'MARTYR',
      detail: '+25%',
      title: "3.X2 Martyr's Resolve Active (+25% Damage & -20% Damage Taken at Low Integrity)",
      colorClass: 'border-[#f43f5e] bg-[#4c0519]/90 text-[#fecdd3]',
    });
  }

  // 6. Debuffs, Lockouts & Warnings (0E Trip, Negative Net E/s, Revealed, Overheat, Overloaded, Shield Break, Stagger/Down, Recoil)
  if ((state.reactorSystem?.powerTripTimer || 0) > 0.01) {
    spellHelpers.push({
      id: 'zero_energy_trip',
      kind: 'debuff',
      label: '0E TRIP',
      detail: `${(state.reactorSystem?.powerTripTimer || 0).toFixed(2)}s`,
      title: '0-Energy Power Collapse — Active Channels Cut & 0.45s Action Lockout',
      colorClass: 'border-[#ef4444] bg-[#450a0a]/95 text-[#fca5a5] animate-pulse',
    });
  } else if ((state.energy ?? 100) < (state.maxEnergy || 100) * 0.2) {
    spellHelpers.push({
      id: 'low_energy',
      kind: 'debuff',
      label: 'LOW ENR',
      detail: `${Math.round(state.energy ?? 0)}E`,
      title: 'Reactor Energy Reserve Critical (< 20%) — Avoid 0E Power Collapse',
      colorClass: 'border-[#f59e0b] bg-[#451a03]/90 text-[#fde68a]',
    });
  } else if ((state.reactorSystem?.netEnergyBalancePerSec ?? 0) < -0.05) {
    const netE = state.reactorSystem?.netEnergyBalancePerSec ?? 0;
    spellHelpers.push({
      id: 'negative_net_energy',
      kind: 'debuff',
      label: 'NET DRAIN',
      detail: `${netE.toFixed(1)} E/s`,
      title: `Negative Net Energy Balance (Gross ${state.reactorSystem?.grossEnergyPerSec.toFixed(1)} E/s < Upkeep ${state.reactorSystem?.constantUpkeepPerSec.toFixed(1)} E/s)`,
      colorClass: 'border-[#fb923c] bg-[#431407]/90 text-[#fdba74]',
    });
  }
  if ((state.revealedTimer || 0) > 0.05) {
    spellHelpers.push({
      id: 'revealed',
      kind: 'debuff',
      label: 'REVEALED',
      detail: `${(state.revealedTimer || 0).toFixed(1)}s`,
      title: 'Stealth Broken — Concealment Lockout Active',
      colorClass: 'border-[#fb923c] bg-[#431407]/90 text-[#fdba74]',
    });
  }
  if ((state.thermalLockoutTimer || 0) > 0.01) {
    spellHelpers.push({
      id: 'thermal_lockout',
      kind: 'debuff',
      label: 'LOCKOUT',
      detail: `${(state.thermalLockoutTimer || 0).toFixed(1)}s`,
      title:
        'Reactor Thermal Lockout — Skills & Boost Locked, Basic Tempo -35% (Timed Parry Flushes Heat)',
      colorClass: 'border-[#ef4444] bg-[#450a0a]/95 text-[#fca5a5] animate-pulse',
    });
  } else if (state.heat >= state.maxHeat * 0.85) {
    spellHelpers.push({
      id: 'high_heat',
      kind: 'debuff',
      label: 'HEAT CRIT',
      detail: `${Math.round((state.heat / Math.max(1, state.maxHeat)) * 100)}%`,
      title: 'Reactor Heat Critical (>= 85%) — Pause or Parry Before Thermal Lockout',
      colorClass: 'border-[#f97316] bg-[#431407]/90 text-[#fdba74]',
    });
  } else if (state.heat >= state.maxHeat * 0.6) {
    spellHelpers.push({
      id: 'running_hot',
      kind: 'debuff',
      label: 'HOT',
      detail: `${Math.round((state.heat / Math.max(1, state.maxHeat)) * 100)}%`,
      title: 'Running Hot (60%–84% Heat) — Pace Skills to Avoid Lockout',
      colorClass: 'border-[#f59e0b] bg-[#451a03]/85 text-[#fde68a]',
    });
  }
  if (state.gates?.loadPenalty?.loadBracket === 'overloaded') {
    spellHelpers.push({
      id: 'overloaded',
      kind: 'debuff',
      label: 'OVERLOAD',
      detail: 'WT!',
      title: 'Chassis Overloaded (>100% WT · Stealth Disabled & Speed Reduced)',
      colorClass: 'border-[#ef4444] bg-[#450a0a]/95 text-[#fca5a5]',
    });
  }
  if (
    (state.isHoldingBlock || (state.blockTimer || 0) > 0) &&
    (state.shields.physicalGuardValue || 0) > 0
  ) {
    const maxP = state.shields.maxGuardPosture || 100;
    const curP = state.shields.guardPosture ?? maxP;
    const pct = Math.round((curP / Math.max(1, maxP)) * 100);
    spellHelpers.push({
      id: 'physical_guard',
      kind: 'stance',
      label: `GUARD -${state.shields.physicalGuardValue}`,
      detail: state.shields.unbreakableGuard ? '∞' : `${pct}%`,
      title: `Physical Shield Directional Guard Active (-${state.shields.physicalGuardValue} flat damage · Posture ${Math.round(curP)}/${maxP})`,
      colorClass: 'border-[#60a5fa] bg-[#1e3a8a]/90 text-[#dbeafe]',
    });
  }
  if (state.shields.overloaded || state.shields.basicBroken) {
    const isAdvEnergy = state.shields.mode === 'advanced_energy';
    const cdSec = Math.max(
      0.1,
      state.shields.cooldownTimer ?? state.shields.overloadTimer ?? 0
    );
    spellHelpers.push({
      id: 'shield_break',
      kind: 'debuff',
      label: isAdvEnergy ? 'ESHD BRK' : 'AETH BRK',
      detail: isAdvEnergy ? `${cdSec.toFixed(1)}s` : 'OFF',
      title: isAdvEnergy
        ? 'Class II Energy Shield Break Cooldown — Re-engages on Reactor Energy when ready'
        : 'Basic Aether Field Overloaded — Restore via Parry, Aegis Pulse, Bash, or Rest',
      colorClass: 'border-[#e879f9] bg-[#4a044e]/90 text-[#f5d0fe]',
    });
  }
  if ((state.knockdownTimer || 0) > 0.05) {
    spellHelpers.push({
      id: 'knockdown',
      kind: 'debuff',
      label: 'DOWNED',
      detail: `${(state.knockdownTimer || 0).toFixed(1)}s`,
      title: 'Chassis Knocked Down',
      colorClass: 'border-[#f43f5e] bg-[#4c0519]/95 text-[#fda4af]',
    });
  } else if ((state.staggerRecoveryTimer || 0) > 0.05) {
    spellHelpers.push({
      id: 'stagger',
      kind: 'debuff',
      label: 'STAGGER',
      detail: `${(state.staggerRecoveryTimer || 0).toFixed(1)}s`,
      title: 'Inertia Stagger Recovery',
      colorClass: 'border-[#fb7185] bg-[#4c0519]/90 text-[#fecdd3]',
    });
  }
  if ((state.recoilRestrictionTimer || 0) > 0.08) {
    spellHelpers.push({
      id: 'recoil',
      kind: 'debuff',
      label: 'RECOIL',
      detail: `${(state.recoilRestrictionTimer || 0).toFixed(1)}s`,
      title: 'Weapon Recoil Movement Restriction',
      colorClass: 'border-[#f59e0b] bg-[#451a03]/85 text-[#fde68a]',
    });
  }

  return (
    <footer className="w-full flex flex-col items-center justify-center gap-0.5 pb-0.5 bg-transparent">
      {/* Spell & Tactical State Helper Bar (Buffs, Stances, Auras, Debuffs) */}
      {spellHelpers.length > 0 && (
        <div
          aria-label="Spell State Helpers"
          className="flex flex-wrap items-center justify-center gap-1 px-1 max-w-[96vw]"
        >
          {spellHelpers.slice(0, 8).map((chip) => (
            <div
              key={chip.id}
              title={chip.title}
              className={`pointer-events-auto flex items-center gap-1 px-1 py-0.5 rounded-[1px] border text-[9px] font-black leading-none tracking-tight shadow-[1px_1px_0_#020617] ${chip.colorClass} ${OUTLINED_TEXT}`}
            >
              <span>{chip.label}</span>
              {chip.detail && (
                <span className="opacity-90 font-mono text-[9px]">{chip.detail}</span>
              )}
            </div>
          ))}
        </div>
      )}
      <div
        aria-label="Combat Skill Icons"
        className={`flex items-center ${
          compactRetro ? 'gap-1' : 'gap-1.5 sm:gap-2'
        } bg-[#05070a]/75 border border-[#1e293b]/85 px-1.5 py-1 rounded-[1px] shadow-[2px_2px_0_#020617]`}
      >
        {skillSlots.map((skill, idx) => {
          const slotNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
          const isBasicNoReload = Boolean(idx === 0 && skill?.noReload);
          const isBasicBowCharge = Boolean(idx === 0 && skill?.isChargeable);
          const rawCd =
            idx === 0 && isReloading && !isBasicNoReload
              ? reloadTimer
              : skill?.currentCooldown || 0;
          const activeRem = skill?.activeRemaining || 0;
          const isDurationActive = activeRem > 0.05;
          const onCooldown = rawCd > 0.05;
          // Reload function is strictly restricted to Basic Attack (Slot 1) on non-melee weapons
          const isSkillReloading = Boolean(idx === 0 && isReloading && !isBasicNoReload);
          const isAvailable = Boolean(skill && skill.available && skill.id !== 'none');
          const isActiveSlot =
            (idx === 0 && (state.combatActiveChain || state.isChargingBow)) ||
            isDurationActive ||
            Boolean(
              skill?.cooldownKey &&
                state.activeSkillCooldownKey === skill.cooldownKey &&
                state.skillActionTimer > 0
            );

          const isHeldBlockSlot = Boolean(skill?.isBlock && state.isHoldingBlock);
          const isPerfectBlockActive = Boolean(
            isHeldBlockSlot && (state.blockHoldTimer || 0) <= PERFECT_BLOCK_WINDOW_SEC
          );

          const bowDrawPct =
            isBasicBowCharge && state.isChargingBow
              ? Math.round(
                  Math.min(
                    1,
                    (state.bowChargeTimer || 0) / Math.max(0.25, state.bowMaxChargeSec || 0.78)
                  ) * 100
                )
              : 0;

          const borderColorClass = !isAvailable
            ? 'border-[#334155]/45 opacity-40'
            : isPerfectBlockActive
              ? 'border-[#38bdf8] scale-110'
              : isHeldBlockSlot
                ? 'border-[#93c5fd] scale-105'
                : isBasicBowCharge && state.isChargingBow
                  ? 'border-[#fde047] scale-110'
                  : isDurationActive
                    ? 'border-[#4ade80] scale-105'
                    : isActiveSlot
                      ? 'border-white scale-105'
                      : isSkillReloading
                        ? 'border-[#f59e0b]/90'
                        : onCooldown
                          ? 'border-[#64748b]/80'
                          : idx === 0
                            ? 'border-[#38bdf8]/85 hover:border-[#7dd3fc]'
                            : idx === 1
                              ? 'border-[#fbbf24]/85 hover:border-[#fde047]'
                              : idx === 2
                                ? 'border-[#c084fc]/85 hover:border-[#e9d5ff]'
                                : idx === 3
                                  ? 'border-[#38bdf8]/75 hover:border-[#7dd3fc]'
                                  : 'border-[#f472b6]/80 hover:border-[#fbcfe8]';

          return (
            <button
              key={slotNum}
              type="button"
              onPointerDown={() => {
                if (skill?.isBlock) {
                  startHoldingBlock(state, hudCombatCtx);
                } else if (idx === 0 && isBasicBowCharge && !state.isReloading && state.ammo > 0) {
                  state.isChargingBow = true;
                  state.bowChargeTimer = 0;
                  state.bowMaxChargeSec = skill?.maxChargeSec || 0.78;
                }
              }}
              onPointerUp={() => {
                if (skill?.isBlock) {
                  releaseHeldBlock(state);
                } else if (idx === 0 && isBasicBowCharge && state.isChargingBow) {
                  const ratio = Math.min(
                    1,
                    (state.bowChargeTimer || 0) / Math.max(0.25, state.bowMaxChargeSec || 0.78)
                  );
                  state.isChargingBow = false;
                  state.bowChargeTimer = 0;
                  state.pendingBowChargeRatio = ratio;
                  firePrimarySalvoShot(state, hudCombatCtx, false);
                }
              }}
              onPointerLeave={() => {
                if (skill?.isBlock && state.isHoldingBlock) {
                  releaseHeldBlock(state);
                }
              }}
              onPointerCancel={() => {
                if (skill?.isBlock && state.isHoldingBlock) {
                  releaseHeldBlock(state);
                }
              }}
              onClick={() => {
                if (skill?.isBlock || (idx === 0 && isBasicBowCharge)) return;
                if (idx === 0) {
                  firePrimarySalvoShot(state, hudCombatCtx, false);
                } else {
                  activateResolvedCombatSkill(state, hudCombatCtx, slotNum);
                }
              }}
              title={
                skill
                  ? `${skill.name}${devMode ? ` (${skill.id}${skill.weaponId ? ` · ${skill.weaponId}` : ''})` : ''} [${slotKeyBadges[idx]}]${
                      skill.actionEnergyCost
                        ? ` · ${skill.actionEnergyCost}E`
                        : skill.channelEnergyPerSec
                          ? ` · ${skill.channelEnergyPerSec}E/s`
                          : ''
                    }${typeof skill.heatCost === 'number' && skill.heatCost > 0 ? ` · ${skill.heatCost}HT` : ''}${
                      skill.isBlock
                        ? ' [Hold: 0.34s Perfect Block Window · No Cooldown]'
                        : isBasicBowCharge
                          ? ` [Hold ${xKey} to Charge Single Shot · Release to Fire]`
                          : isBasicNoReload
                            ? ` [Fluid ${skill.comboSequence?.length || 3}-Step Melee Combo · No Reload]`
                            : isDurationActive
                              ? ` [ACTIVE ${activeRem.toFixed(1)}s]`
                              : isSkillReloading
                                ? ` [RELOAD ${rawCd.toFixed(1)}s]`
                                : onCooldown
                                  ? ` (${rawCd.toFixed(1)}s)`
                                  : ''
                    }`
                  : `Skill ${slotNum} [${slotKeyBadges[idx]}]`
              }
              className={`pointer-events-auto relative ${
                compactRetro ? 'w-6.5 h-6.5 sm:w-7 sm:h-7' : 'w-7 h-7 sm:w-8 sm:h-8'
              } rounded-[1px] border bg-[#090d16]/90 shadow-[1px_1px_0_#020617] flex items-center justify-center transition-transform cursor-pointer ${borderColorClass}`}
            >
              {/* Active Weapon Hand Indicator Strip (Amber = Main, Cyan = Side, Violet = Aux) */}
              {isAvailable && skill?.sourceCategory !== 'belt' && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-0 inset-x-0 h-[2px] ${
                    Boolean(state.equipmentSlots?.auxActive && state.equipmentSlots?.slot3 && idx >= 3)
                      ? 'bg-[#c084fc]'
                      : idx >= 3 &&
                          state.equipmentSlots?.slot2 &&
                          state.equipmentSlots?.mainGrip !== '2h'
                        ? 'bg-[#38bdf8]'
                        : 'bg-[#fde047]'
                  }`}
                />
              )}

              {/* Remapped Trigger Keycap Badge */}
              <span
                className={`absolute top-0 left-0.5 text-[9px] font-black leading-none text-[#cbd5e1] ${OUTLINED_TEXT}`}
              >
                {slotKeyBadges[idx]}
              </span>

              {/* Skill Icon SVG */}
              <span className={onCooldown ? 'opacity-35' : 'opacity-95'}>
                {renderSkillGlyph(skill, idx)}
              </span>

              {/* Basic Attack (Slot 1) Badge: Bow Charge %, Melee Combo Step, or Ranged Ammo */}
              {idx === 0 && isAvailable && !onCooldown && (
                <span
                  className={`absolute bottom-0 right-0.5 text-[9px] font-black leading-none ${
                    isBasicBowCharge
                      ? state.isChargingBow
                        ? 'text-[#fde047]'
                        : 'text-[#4ade80]'
                      : isBasicNoReload
                        ? 'text-[#f472b6]'
                        : 'text-[#7dd3fc]'
                  } ${OUTLINED_TEXT}`}
                >
                  {isBasicBowCharge
                    ? state.isChargingBow
                      ? `${bowDrawPct}%`
                      : '1/1'
                    : isBasicNoReload
                      ? `S${((state.meleeComboStep || 0) % (skill?.comboSequence?.length || 3)) + 1}`
                      : `${state.ammo}`}
                </span>
              )}

              {/* Ranged Skill (Slots 2-5) Ammo Salvo or Internal Charges Badge */}
              {idx > 0 &&
                skill?.sourceCategory !== 'belt' &&
                !skill?.isBlock &&
                !onCooldown &&
                (typeof skill?.remainingCharges === 'number' &&
                typeof skill?.internalCharges === 'number' &&
                skill.internalCharges > 1 ? (
                  <span
                    className={`absolute bottom-0 right-0.5 text-[9px] font-black text-[#38bdf8] leading-none ${OUTLINED_TEXT}`}
                  >
                    {skill.remainingCharges}/{skill.internalCharges}
                  </span>
                ) : typeof skill?.ammoCount === 'number' && skill.ammoCount > 1 ? (
                  <span
                    className={`absolute bottom-0 right-0.5 text-[9px] font-black text-[#fde047] leading-none ${OUTLINED_TEXT}`}
                  >
                    ×{skill.ammoCount}
                  </span>
                ) : null)}

              {/* Consumable Stack Count */}
              {skill?.sourceCategory === 'belt' &&
                typeof skill.itemCount === 'number' &&
                !onCooldown && (
                  <span
                    className={`absolute bottom-0 right-0.5 text-[9px] font-black text-[#fef08a] leading-none ${OUTLINED_TEXT}`}
                  >
                    {skill.itemCount}
                  </span>
                )}

              {/* Action Energy Cost Corner Pill (when > 0 and ready) */}
              {!onCooldown &&
                !isDurationActive &&
                !isHeldBlockSlot &&
                (skill?.actionEnergyCost || 0) > 0 && (
                  <span
                    className={`absolute top-0 right-0.5 text-[9px] font-black leading-none text-[#c084fc] tabular-nums ${OUTLINED_TEXT}`}
                  >
                    {Math.round(skill?.actionEnergyCost || 0)}E
                  </span>
                )}

              {/* Overlaid Held Block / Perfect Window, Active Duration, 0E Trip, or Cooldown/Reload Timer */}
              {(state.reactorSystem?.powerTripTimer || 0) > 0.01 ? (
                <span
                  className={`absolute inset-0 flex items-center justify-center text-[9px] font-black text-[#ef4444] tracking-tighter ${OUTLINED_TEXT}`}
                >
                  0E
                </span>
              ) : isHeldBlockSlot ? (
                <span
                  className={`absolute inset-0 flex items-center justify-center text-[9px] font-black ${
                    isPerfectBlockActive ? 'text-[#38bdf8]' : 'text-[#bae6fd]'
                  } tracking-tighter ${OUTLINED_TEXT}`}
                >
                  {isPerfectBlockActive ? 'PERF' : 'HOLD'}
                </span>
              ) : isDurationActive ? (
                <span
                  className={`absolute inset-0 flex items-center justify-center text-[9px] sm:text-[10px] font-black text-[#4ade80] tracking-tighter ${OUTLINED_TEXT}`}
                >
                  {activeRem.toFixed(1)}
                </span>
              ) : onCooldown ? (
                <span
                  className={`absolute inset-0 flex items-center justify-center text-[9px] sm:text-[10px] font-black ${
                    isSkillReloading ? 'text-[#fbbf24]' : 'text-white'
                  } tracking-tighter ${OUTLINED_TEXT}`}
                >
                  {rawCd.toFixed(1)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </footer>
  );
};
