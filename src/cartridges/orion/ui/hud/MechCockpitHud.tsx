/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { DIR_VECTORS, TILE_SIZE } from '../../constants';
import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  getActionPrimaryKeyBadge,
  subscribeControlBindings,
} from '../../../../engine/input/inputBindingsStore';
import { getWeaponDefinition } from '../../database/equipment/weapons';
import { getItemDefinition } from '../../database/items';
import {
  computeEffectivePlayerLightTiles,
  doesPilotMeetFeatEquipmentRequirement,
  GEMSTONE_CATALOG,
  getEffectiveMainGrip,
  getEquipmentDisplayName,
  getInventoryGemCount,
  normalizeCanonicalFeatId,
} from '../../database/progression';
import {
  activateResolvedCombatSkill,
  cycleTargetLock,
  firePrimarySalvoShot,
  formatOrionLoreLabel,
  getActiveChunkLandmarkLabel,
  getLockedTarget,
  getOrionGraphicsSettings,
  getResolvedCombatSkills,
  getRoomWorldInfo,
  PERFECT_BLOCK_WINDOW_SEC,
  performAuxiliarySwap,
  releaseHeldBlock,
  ResolvedCombatSkill,
  spawnParticles,
  startHoldingBlock,
  subscribeOrionGraphicsSettings,
} from '../../systems';
import { OrionState } from '../../types';
import { OUTLINED_TEXT, renderSkillGlyph } from './HudSkillDeck';

/**
 * Props for `MechCockpitHud`.
 */
export interface MechCockpitHudProps {
  state: OrionState;
  compactRetro?: boolean;
  devMode?: boolean;
  onOpenPilotModal: () => void;
}

/**
 * Builds an SVG circular arc path between `startDeg` and `endDeg` (0° = right, clockwise).
 */
function describeSvgArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  const sweepFlag = endDeg >= startDeg ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweepFlag} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/**
 * Computes a point on a circle at `deg` degrees (0° = right, clockwise).
 */
function polarPoint(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/**
 * Player-Centered Diegetic Mech Cockpit Visor HUD driven exclusively by real `OrionState` telemetry.
 * Projects the curved radial Defense (left arc) and Reactor/Thermal (right arc) reticle directly
 * around the player's live top-down screen position while keeping the inner ring open and unobstructed,
 * paired with a compact heading rail at top and angled hardpoint weapon bay along the bottom rim.
 */
export const MechCockpitHud: React.FC<MechCockpitHudProps> = ({
  state,
  compactRetro = false,
  devMode = false,
  onOpenPilotModal,
}) => {
  const [, setBindingsTick] = useState(0);
  const [hudScale, setHudScale] = useState<number>(() => getOrionGraphicsSettings().mechHudScale);
  const [hudOpacity, setHudOpacity] = useState<number>(() => getOrionGraphicsSettings().mechHudOpacity);
  useEffect(() => {
    const unsubBindings = subscribeControlBindings(() => {
      setBindingsTick((t) => (t + 1) % 1000);
    });
    const unsubGfx = subscribeOrionGraphicsSettings((next) => {
      setHudScale(next.mechHudScale);
      setHudOpacity(next.mechHudOpacity);
    });
    return () => {
      unsubBindings();
      unsubGfx();
    };
  }, []);

  const xKey = getActionPrimaryKeyBadge('x');
  const yKey = getActionPrimaryKeyBadge('y');
  const rKey = getActionPrimaryKeyBadge('r');
  const lKeyBadge = getActionPrimaryKeyBadge('l');
  const slotKeyBadges = [xKey, yKey, rKey, `${yKey}+`, `${rKey}+`] as const;

  // --- Defense Telemetry ---
  const isAdvEnergy = state.shields.mode === 'advanced_energy';
  const isShieldOverloaded = state.shields.overloaded;
  const shieldMax = state.shields.maxCapacity || 100;
  const basicVal = state.shields.basicValue || shieldMax;
  const isBasicBroken = Boolean(state.shields.basicBroken || isShieldOverloaded);
  const basicCd = state.shields.basicBreakTimer ?? state.shields.overloadTimer ?? 0;
  const basicBreakMax = Math.max(0.5, state.shields.basicBreakDuration || 5.0);
  const isAdvBroken = isAdvEnergy && (isShieldOverloaded || state.shields.energyPhase === 'cooldown');
  const advCd = Math.max(0, state.shields.cooldownTimer ?? state.shields.overloadTimer ?? 0);
  const shieldPct = isAdvEnergy
    ? isAdvBroken
      ? 0
      : Math.max(0, Math.min(100, ((state.energy ?? 100) / Math.max(1, state.maxEnergy || 100)) * 100))
    : isBasicBroken
      ? Math.max(0, Math.min(100, ((basicBreakMax - basicCd) / basicBreakMax) * 100))
      : 100;

  const armorDur = state.armor.durability;
  const armorMax = Math.max(1, state.armor.maxDurability || 80);
  const armorPct = Math.max(0, Math.min(100, (armorDur / armorMax) * 100));

  const frameHP = state.frame.integrity;
  const frameMax = Math.max(1, state.frame.maxIntegrity || 200);
  const framePct = Math.max(0, Math.min(100, (frameHP / frameMax) * 100));
  const isFrameCrit = frameHP <= frameMax * 0.22;

  const guardVal = state.shields.physicalGuardValue || 0;
  const maxPosture = Math.max(1, state.shields.maxGuardPosture || 100);
  const curPosture = state.shields.guardPosture ?? maxPosture;
  const posturePct = Math.max(0, Math.min(100, (curPosture / maxPosture) * 100));
  const isGuarding = Boolean(state.isHoldingBlock || (state.blockTimer || 0) > 0);
  const showGuard = guardVal > 0 && (isGuarding || curPosture < maxPosture || devMode);

  // --- Reactor Energy, Heat & Load Telemetry ---
  const energy = state.energy ?? 100;
  const maxEnergy = Math.max(1, state.maxEnergy || 100);
  const energyPct = Math.max(0, Math.min(100, (energy / maxEnergy) * 100));
  const rSys = state.reactorSystem;
  const cycleInterval = Math.max(0.1, rSys?.cycleIntervalSec || 1.2);
  const cycleTimer = Math.max(0, Math.min(cycleInterval, rSys?.cycleTimer || 0));
  const pulsePct = Math.max(0, Math.min(1, cycleTimer / cycleInterval));
  const tripTimer = rSys?.powerTripTimer || 0;
  const isTripped = tripTimer > 0.01;
  const isLowEnergy = !isTripped && energyPct < 20;
  const netBalance = rSys?.netEnergyBalancePerSec ?? 0;

  const heat = state.heat;
  const maxHeat = Math.max(1, state.maxHeat || 100);
  const heatPct = Math.max(0, Math.min(100, (heat / maxHeat) * 100));
  const thermalLockoutTimer = state.thermalLockoutTimer || 0;
  const isThermalLockout = thermalLockoutTimer > 0.01;
  const isHeatCrit = !isThermalLockout && heatPct >= 85;
  const isHeatHot = !isThermalLockout && !isHeatCrit && heatPct >= 60;

  // --- World, Room & Target Lock ---
  const worldInfo = getRoomWorldInfo(state);
  const cleanRoomTitle = formatOrionLoreLabel(
    getActiveChunkLandmarkLabel(state) || worldInfo.roomTitle,
    devMode
  );
  const lockedEnemy = getLockedTarget(state);
  const lockDistTiles = lockedEnemy
    ? Math.hypot(lockedEnemy.x - state.x, lockedEnemy.y - state.y) / TILE_SIZE
    : 0;
  const lockHpPct = lockedEnemy
    ? Math.max(0, Math.min(100, (lockedEnemy.frame.integrity / Math.max(1, lockedEnemy.frame.maxIntegrity || 1)) * 100))
    : 0;
  const lockShdPct =
    lockedEnemy && (lockedEnemy.shields?.maxCapacity || 0) > 0
      ? Math.max(0, Math.min(100, ((lockedEnemy.shields.capacity || 0) / Math.max(1, lockedEnemy.shields.maxCapacity)) * 100))
      : 0;
  const lockBearingDeg = lockedEnemy
    ? (Math.atan2(lockedEnemy.y - state.y, lockedEnemy.x - state.x) * 180) / Math.PI
    : null;
  const aimBearingDeg = ((DIR_VECTORS[state.dir]?.angle ?? Math.PI / 2) * 180) / Math.PI;

  // --- Hardpoint Weapon Loadout ---
  const slot1Id = state.equipmentSlots?.slot1 || state.equippedWeapons[0] || 'gladius_boltcaster';
  const slot2Id =
    state.equipmentSlots !== undefined ? state.equipmentSlots.slot2 : state.equippedWeapons[1] || null;
  const slot3Id = state.equipmentSlots?.slot3 || state.equippedWeapons[2] || null;
  const mainGrip = getEffectiveMainGrip(state);
  const isAuxActive = Boolean(state.equipmentSlots?.auxActive && slot3Id);
  const isSideActive = Boolean(slot2Id && mainGrip !== '2h' && !isAuxActive);
  const activeWeapon = getWeaponDefinition(slot1Id);
  const mainShortName = getEquipmentDisplayName(slot1Id, state) || activeWeapon?.name || 'Main';
  const sideShortName = slot2Id
    ? getWeaponDefinition(slot2Id)
      ? getEquipmentDisplayName(slot2Id, state)
      : getItemDefinition(slot2Id)?.name || getEquipmentDisplayName(slot2Id, state)
    : mainGrip === '2h'
      ? '2H LOCK'
      : 'EMPTY';
  const auxShortName = slot3Id
    ? getWeaponDefinition(slot3Id)
      ? getEquipmentDisplayName(slot3Id, state)
      : getItemDefinition(slot3Id)?.name || getEquipmentDisplayName(slot3Id, state)
    : 'EMPTY';
  const gemTotal = GEMSTONE_CATALOG.reduce((sum, g) => sum + getInventoryGemCount(state, g.id), 0);
  const isKhopesh = slot1Id === 'khopesh';
  const ammo = state.ammo;
  const maxAmmo = state.maxAmmo || activeWeapon?.shotsPerChain || 9;

  // --- Load Bracket ---
  const loadPctDisplay = Math.round(state.gates?.loadPenalty?.loadPct ?? 0);
  const isOverloaded = state.gates?.loadPenalty?.loadBracket === 'overloaded';

  // --- Active Tactical Chips ---
  const activeFeats = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);

  const visorChips: Array<{ id: string; text: string; tone: string }> = [];
  if (isTripped) {
    visorChips.push({ id: 'trip', text: `0E TRIP ${tripTimer.toFixed(1)}s`, tone: 'text-[#fca5a5] border-[#ef4444]' });
  }
  if (isThermalLockout) {
    visorChips.push({ id: 'lock', text: `LOCKOUT ${thermalLockoutTimer.toFixed(1)}s`, tone: 'text-[#fca5a5] border-[#ef4444]' });
  }
  const stealthSec = Math.max(state.darkMatterConcealmentTimer || 0, state.skillActiveTimers?.['util_cloak'] || 0);
  if (stealthSec > 0.05) {
    visorChips.push({ id: 'stl', text: `CLOAK ${stealthSec.toFixed(1)}s`, tone: 'text-[#e9d5ff] border-[#a855f7]' });
  }
  if ((state.overdriveTimer || 0) > 0.05) {
    visorChips.push({ id: 'od', text: `OVERDRIVE ${(state.overdriveTimer || 0).toFixed(1)}s`, tone: 'text-[#fed7aa] border-[#f97316]' });
  }
  if ((state.phaseEchoOrigin?.timer || 0) > 0.05) {
    visorChips.push({ id: 'echo', text: `ECHO ${(state.phaseEchoOrigin?.timer || 0).toFixed(1)}s`, tone: 'text-[#bae6fd] border-[#38bdf8]' });
  }
  const activeDecoys = (state.mobilityDecoys || []).filter((d) => d.hp > 0 && d.remainingSec > 0);
  if (activeDecoys.length > 0) {
    const maxDecoys = activeFeats.includes('juxtaposed') ? 3 : 1;
    visorChips.push({ id: 'dec', text: `DECOY ${activeDecoys.length}/${maxDecoys}`, tone: 'text-[#fbcfe8] border-[#f472b6]' });
  }
  if (state.activeMobilityStance === 'artillery_assist' && activeFeats.includes('artillery_assist')) {
    visorChips.push({ id: 'art', text: 'ANCHOR', tone: 'text-[#fde68a] border-[#f59e0b]' });
  } else if (state.activeMobilityStance === 'shock_dampening' && activeFeats.includes('shock_dampening')) {
    visorChips.push({ id: 'shk', text: 'SIEGE DAMP', tone: 'text-[#bae6fd] border-[#38bdf8]' });
  } else if (state.activeMobilityStance === 'wake_stabilizer' && activeFeats.includes('wake_stabilizer')) {
    visorChips.push({ id: 'wak', text: 'WAKE FIELD', tone: 'text-[#99f6e4] border-[#2dd4bf]' });
  }
  if ((state.knockdownTimer || 0) > 0.05) {
    visorChips.push({ id: 'kd', text: `DOWN ${(state.knockdownTimer || 0).toFixed(1)}s`, tone: 'text-[#fda4af] border-[#f43f5e]' });
  } else if ((state.staggerRecoveryTimer || 0) > 0.05) {
    visorChips.push({ id: 'st', text: `STAG ${(state.staggerRecoveryTimer || 0).toFixed(1)}s`, tone: 'text-[#fecdd3] border-[#fb7185]' });
  }

  // --- Skill Deck ---
  const combatSkills = getResolvedCombatSkills(state);
  const skillSlots: Array<ResolvedCombatSkill | null> = [
    combatSkills.skill1,
    combatSkills.skill2,
    combatSkills.skill3,
    combatSkills.skill4,
    combatSkills.skill5,
  ];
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

  // --- Centered Reticle Arc Geometry (220×220 viewBox centered at 110, 110) ---
  const CX = 110;
  const CY = 110;
  // Left defense arcs: sweep bottom-left (134°) UP through left (180°) to top-left (226°)
  const L_START = 134;
  const L_END = 226;
  const leftEndFor = (pct: number) => L_START + ((L_END - L_START) * Math.max(0, Math.min(100, pct))) / 100;

  // Right reactor/heat arcs: sweep bottom-right (46°) UP through right (0°) to top-right (-46°)
  const R_START = 46;
  const R_END = -46;
  const rightEndFor = (pct: number) => R_START + ((R_END - R_START) * Math.max(0, Math.min(100, pct))) / 100;
  const pulseTickPt = polarPoint(CX, CY, 76, rightEndFor(pulsePct * 100));
  const hotTickA = polarPoint(CX, CY, 63, rightEndFor(60));
  const hotTickB = polarPoint(CX, CY, 70, rightEndFor(60));
  const ventTickA = polarPoint(CX, CY, 63, rightEndFor(35));
  const ventTickB = polarPoint(CX, CY, 70, rightEndFor(35));

  // Heading / Aim pip along faint outer ring (r=83)
  const aimRad = (aimBearingDeg * Math.PI) / 180;
  const aimTip = { x: CX + Math.cos(aimRad) * 86, y: CY + Math.sin(aimRad) * 86 };
  const aimLeft = {
    x: CX + Math.cos(aimRad - 0.055) * 81,
    y: CY + Math.sin(aimRad - 0.055) * 81,
  };
  const aimRight = {
    x: CX + Math.cos(aimRad + 0.055) * 81,
    y: CY + Math.sin(aimRad + 0.055) * 81,
  };

  // Target lock bearing caret along outer ring (r=88)
  const lockTip =
    lockBearingDeg !== null
      ? polarPoint(CX, CY, 90, lockBearingDeg)
      : null;
  const lockWingA =
    lockBearingDeg !== null
      ? polarPoint(CX, CY, 83, lockBearingDeg - 5)
      : null;
  const lockWingB =
    lockBearingDeg !== null
      ? polarPoint(CX, CY, 83, lockBearingDeg + 5)
      : null;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-1 sm:p-1.5 overflow-hidden">
      {/* SUBTLE PERIMETER VISOR CORNERS */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
        style={{ opacity: Number((0.45 * hudOpacity).toFixed(2)) }}
      >
        <path d="M 8 44 L 8 18 L 22 8 L 64 8" fill="none" stroke="#38bdf8" strokeWidth="1.2" opacity="0.55" />
        <path d="M 992 44 L 992 18 L 978 8 L 936 8" fill="none" stroke="#f59e0b" strokeWidth="1.2" opacity="0.5" />
        <path d="M 8 556 L 8 582 L 22 592 L 64 592" fill="none" stroke="#475569" strokeWidth="1.2" opacity="0.6" />
        <path d="M 992 556 L 992 582 L 978 592 L 936 592" fill="none" stroke="#475569" strokeWidth="1.2" opacity="0.6" />
      </svg>

      {/* VIEWPORT-CENTERED DIEGETIC MECH RETICLE HUD (fixed to viewport center to prevent camera-lag jitter) */}
      <div
        aria-label="Viewport-Centered Mech Telemetry Ring"
        className="pointer-events-none absolute z-10 flex items-center justify-center"
        style={{
          left: '50%',
          top: '50%',
          transform: `translate(-50%, -50%) scale(${hudScale})`,
          opacity: hudOpacity,
          width: compactRetro ? '176px' : '220px',
          height: compactRetro ? '176px' : '220px',
        }}
      >
        <svg viewBox="0 0 220 220" className="w-full h-full overflow-visible">
          {/* Very subtle outer optical horizon ring (leaves inner playfield wide open) */}
          <circle
            cx={CX}
            cy={CY}
            r="83"
            fill="none"
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="0.7"
            strokeDasharray="3 5"
          />

          {/* Faint compass cardinal ticks */}
          {[0, 90, 180, 270].map((deg) => {
            const p0 = polarPoint(CX, CY, 80, deg);
            const p1 = polarPoint(CX, CY, 85, deg);
            return (
              <line
                key={deg}
                x1={p0.x}
                y1={p0.y}
                x2={p1.x}
                y2={p1.y}
                stroke="rgba(148,163,184,0.34)"
                strokeWidth="0.85"
              />
            );
          })}

          {/* LEFT ARC CLUSTER: Shield (outer), Armor (mid), Frame (inner) */}
          <path d={describeSvgArc(CX, CY, 76, L_START, L_END)} fill="none" stroke="rgba(5,7,10,0.62)" strokeWidth="4.4" />
          <path d={describeSvgArc(CX, CY, 68.5, L_START, L_END)} fill="none" stroke="rgba(5,7,10,0.62)" strokeWidth="4.2" />
          <path d={describeSvgArc(CX, CY, 61, L_START, L_END)} fill="none" stroke="rgba(5,7,10,0.62)" strokeWidth="4.2" />

          {shieldPct > 0.5 && (
            <path
              d={describeSvgArc(CX, CY, 76, L_START, leftEndFor(shieldPct))}
              fill="none"
              stroke={
                isBasicBroken || isAdvBroken
                  ? '#ef4444'
                  : isAdvEnergy
                    ? '#22d3ee'
                    : '#38bdf8'
              }
              strokeWidth="2.8"
              strokeLinecap="butt"
              opacity="0.92"
            />
          )}
          {[25, 50, 75].map((pct) => {
            const a = polarPoint(CX, CY, 73.8, leftEndFor(pct));
            const b = polarPoint(CX, CY, 78.2, leftEndFor(pct));
            return <line key={pct} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#05070a" strokeWidth="1" />;
          })}

          {armorPct > 0.5 && (
            <path
              d={describeSvgArc(CX, CY, 68.5, L_START, leftEndFor(armorPct))}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="2.6"
              strokeLinecap="butt"
              opacity="0.9"
            />
          )}

          {framePct > 0.5 && (
            <path
              d={describeSvgArc(CX, CY, 61, L_START, leftEndFor(framePct))}
              fill="none"
              stroke={isFrameCrit ? '#ef4444' : '#4ade80'}
              strokeWidth="2.6"
              strokeLinecap="butt"
              opacity="0.94"
            />
          )}

          {/* Optional bottom-left Guard Posture micro-arc */}
          {showGuard && (
            <>
              <path d={describeSvgArc(CX, CY, 53.5, 148, 212)} fill="none" stroke="rgba(5,7,10,0.6)" strokeWidth="3.2" />
              <path
                d={describeSvgArc(CX, CY, 53.5, 148, 148 + (64 * posturePct) / 100)}
                fill="none"
                stroke={isGuarding ? '#60a5fa' : '#38bdf8'}
                strokeWidth="2"
              />
            </>
          )}

          {/* RIGHT ARC CLUSTER: Reactor Energy (outer) & Thermal Heat (inner) */}
          <path d={describeSvgArc(CX, CY, 76, R_START, R_END)} fill="none" stroke="rgba(5,7,10,0.62)" strokeWidth="4.4" />
          <path d={describeSvgArc(CX, CY, 66.5, R_START, R_END)} fill="none" stroke="rgba(5,7,10,0.62)" strokeWidth="4.2" />

          <path
            d={describeSvgArc(CX, CY, 76, R_START, rightEndFor(isTripped ? 100 : energyPct))}
            fill="none"
            stroke={isTripped ? '#ef4444' : isLowEnergy ? '#f59e0b' : '#a855f7'}
            strokeWidth="2.8"
            strokeLinecap="butt"
            opacity="0.92"
          />
          {!isTripped && (
            <circle
              cx={pulseTickPt.x}
              cy={pulseTickPt.y}
              r="1.9"
              fill="#38bdf8"
              stroke="#05070a"
              strokeWidth="0.6"
            />
          )}

          {heatPct > 0.5 && (
            <path
              d={describeSvgArc(CX, CY, 66.5, R_START, rightEndFor(heatPct))}
              fill="none"
              stroke={
                isThermalLockout
                  ? '#ef4444'
                  : isHeatCrit
                    ? '#f97316'
                    : isHeatHot
                      ? '#f59e0b'
                      : '#fb923c'
              }
              strokeWidth="2.6"
              strokeLinecap="butt"
              opacity="0.92"
            />
          )}
          {/* 35% vent threshold & 60% hot redline ticks */}
          <line x1={ventTickA.x} y1={ventTickA.y} x2={ventTickB.x} y2={ventTickB.y} stroke="#05070a" strokeWidth="1.1" />
          <line x1={hotTickA.x} y1={hotTickA.y} x2={hotTickB.x} y2={hotTickB.y} stroke="#fde047" strokeWidth="1.1" />

          {/* Live Facing / Aim Heading Chevron */}
          <polygon
            points={`${aimTip.x.toFixed(1)},${aimTip.y.toFixed(1)} ${aimLeft.x.toFixed(1)},${aimLeft.y.toFixed(1)} ${aimRight.x.toFixed(1)},${aimRight.y.toFixed(1)}`}
            fill="#e2e8f0"
            opacity="0.72"
          />

          {/* Live Target-Lock Bearing Caret (points straight toward locked enemy) */}
          {lockTip && lockWingA && lockWingB && (
            <polygon
              points={`${lockTip.x.toFixed(1)},${lockTip.y.toFixed(1)} ${lockWingA.x.toFixed(1)},${lockWingA.y.toFixed(1)} ${lockWingB.x.toFixed(1)},${lockWingB.y.toFixed(1)}`}
              fill="#fde047"
              stroke="#05070a"
              strokeWidth="0.6"
            />
          )}
        </svg>

        {/* Subtle Left Numeric Callouts hugging outside Left Defense Arc */}
        {!compactRetro && (
          <div
            className={`absolute right-[calc(100%-16px)] top-1/2 -translate-y-1/2 flex flex-col items-end gap-0.5 text-[8px] font-black leading-none tabular-nums whitespace-nowrap ${OUTLINED_TEXT}`}
          >
            <span className={isBasicBroken || isAdvBroken ? 'text-[#ef4444] animate-pulse' : 'text-[#7dd3fc]'}>
              {isAdvEnergy
                ? isAdvBroken
                  ? `BRK ${advCd.toFixed(1)}s`
                  : `ESHD`
                : isBasicBroken
                  ? `${basicCd.toFixed(1)}s`
                  : `SHD -${basicVal}`}
            </span>
            <span className="text-[#fde68a]">
              ARM {Math.round(armorDur)}
            </span>
            <span className={isFrameCrit ? 'text-[#ef4444] animate-pulse' : 'text-[#86efac]'}>
              FRM {frameHP}
            </span>
          </div>
        )}

        {/* Subtle Right Numeric Callouts hugging outside Right Reactor/Heat Arc */}
        {!compactRetro && (
          <div
            className={`absolute left-[calc(100%-16px)] top-1/2 -translate-y-1/2 flex flex-col items-start gap-0.5 text-[8px] font-black leading-none tabular-nums whitespace-nowrap ${OUTLINED_TEXT}`}
          >
            <span className={isTripped ? 'text-[#ef4444] animate-pulse' : isLowEnergy ? 'text-[#fde68a]' : 'text-[#e9d5ff]'}>
              {isTripped ? `0E ${tripTimer.toFixed(1)}s` : `ENR ${Math.round(energy)}`}
            </span>
            <span className={isThermalLockout ? 'text-[#ef4444] animate-pulse' : isHeatCrit ? 'text-[#fb923c]' : 'text-[#fdba74]'}>
              {isThermalLockout ? `LCK ${thermalLockoutTimer.toFixed(1)}s` : `TMP ${Math.round(heat)}`}
            </span>
            <span className={state.isReloading ? 'text-[#f59e0b] animate-pulse' : isKhopesh ? 'text-[#e879f9]' : 'text-[#7dd3fc]'}>
              {state.isReloading ? `RLD ${state.reloadTimer.toFixed(1)}s` : `${ammo}/${maxAmmo}`}
            </span>
            {netBalance < -0.05 && (
              <span className="text-[#fb923c]">{netBalance.toFixed(1)}E/s</span>
            )}
          </div>
        )}
      </div>

      {/* SLIM TOP VISOR HEADER: Pilot tag · Compass Room Title · Salvage/Load · Target Lock Nameplate */}
      <header className="relative w-full flex flex-col items-center gap-0.5 pt-2 sm:pt-0.5 z-20">
        <div className="w-full flex items-center justify-between gap-2 px-1.5">
          {/* Top-Left Minimal Pilot Trigger */}
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              onOpenPilotModal();
            }}
            title="Open Pilot Menu"
            className={`pointer-events-auto flex items-center gap-1 px-1.5 py-0.5 bg-[#05070a]/72 border-l-2 border-[#38bdf8] hover:border-[#fde047] text-[9px] font-black uppercase tracking-wider text-[#e2e8f0] cursor-pointer ${OUTLINED_TEXT}`}
          >
            <span className="text-[#7dd3fc] truncate max-w-[74px]">{state.pilotName}</span>
            <span className="text-[#fde047] tabular-nums">L{state.level}</span>
          </button>

          {/* Top-Center Slim Heading Rail */}
          <div className={`flex flex-col items-center min-w-0 max-w-[48%] ${OUTLINED_TEXT}`}>
            <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-black tracking-[0.14em] uppercase text-[#e2e8f0] whitespace-nowrap truncate max-w-full">
              <span className="text-[#38bdf8]" aria-hidden="true">▾</span>
              <span className="truncate">{cleanRoomTitle}</span>
              {devMode && (
                <span className="text-[#fbbf24] text-[8px] border border-[#f59e0b]/70 px-1">
                  DEV
                </span>
              )}
            </div>
            <svg viewBox="0 0 160 4" className="w-28 sm:w-36 h-1 opacity-75">
              <line x1="0" y1="2" x2="160" y2="2" stroke="#475569" strokeWidth="0.9" />
              {[0, 40, 80, 120, 160].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1={x === 80 ? 0 : 1}
                  x2={x}
                  y2={x === 80 ? 4 : 3}
                  stroke={x === 80 ? '#fde047' : '#94a3b8'}
                  strokeWidth={x === 80 ? 1.4 : 0.8}
                />
              ))}
            </svg>
          </div>

          {/* Top-Right Compact Resources & Load % */}
          <div className={`flex items-center gap-1.5 px-1.5 py-0.5 bg-[#05070a]/72 border-r-2 border-[#f59e0b] text-[8px] sm:text-[9px] font-black tabular-nums whitespace-nowrap ${OUTLINED_TEXT}`}>
            <span className={isOverloaded ? 'text-[#ef4444]' : 'text-[#cbd5e1]'}>
              {loadPctDisplay}%WT
            </span>
            <span className="text-[#fef08a]">⚙{state.salvageScrap}</span>
            <span className="text-[#7dd3fc]">◆{gemTotal}</span>
            {devMode && (
              <span className="text-[#fde047]">☀{computeEffectivePlayerLightTiles(state)}</span>
            )}
          </div>
        </div>

        {/* Locked Target Nameplate & Range Bracket */}
        {lockedEnemy && (
          <button
            type="button"
            onClick={() => cycleTargetLock(state)}
            title="Click to cycle Target Lock"
            className={`pointer-events-auto px-2.5 py-0.5 bg-[#05070a]/78 border-x-2 border-[#fde047]/85 text-[9px] font-black tracking-wider uppercase flex flex-col items-center gap-0.5 cursor-pointer hover:bg-[#0f172a]/85 transition-colors ${OUTLINED_TEXT}`}
          >
            <div className="flex items-center gap-1.5 whitespace-nowrap tabular-nums">
              <span className="text-[#fde047]">◎</span>
              <span className="text-[#f8fafc] truncate max-w-[120px]">
                {lockedEnemy.name || lockedEnemy.type}
              </span>
              <span className="text-[#38bdf8] text-[8px]">{lockDistTiles.toFixed(1)}t</span>
            </div>
            <div className="w-full min-w-[92px] h-[3px] bg-[#0f172a] relative overflow-hidden">
              <div className="h-full bg-[#ef4444]" style={{ width: `${lockHpPct}%` }} />
              {lockShdPct > 0 && (
                <div
                  className="absolute inset-x-0 top-0 h-[1.5px] bg-[#38bdf8]"
                  style={{ width: `${lockShdPct}%` }}
                />
              )}
            </div>
          </button>
        )}
      </header>

      {/* BOTTOM VISOR RIM: Status Chips · Hardpoint Tabs · Angled Weapon Hardpoint Bay */}
      <footer className="relative w-full flex flex-col items-center gap-1 pb-0.5 z-20">
        {visorChips.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-1 px-2">
            {visorChips.slice(0, 6).map((chip) => (
              <span
                key={chip.id}
                className={`px-1.5 py-[1px] bg-[#05070a]/78 border-x border-y-0 text-[8px] sm:text-[9px] font-black tracking-wider uppercase tabular-nums ${chip.tone} ${OUTLINED_TEXT}`}
              >
                {chip.text}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-end justify-center gap-2 sm:gap-3 w-full px-2">
          {!compactRetro && (
            <div
              className={`hidden sm:flex items-center gap-1 px-2 py-0.5 bg-[#05070a]/72 border-l-2 border-[#fde047] text-[8px] font-black tracking-wider uppercase text-[#fef08a] max-w-[130px] ${OUTLINED_TEXT}`}
            >
              <span className="truncate">{mainShortName}</span>
            </div>
          )}

          {/* Angled Mech Hardpoint Bay with Radial Cooldown Sweeps */}
          <div
            aria-label="Mech Weapon Hardpoints"
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 bg-[#05070a]/74 border-t border-[#38bdf8]/40"
            style={{
              clipPath: 'polygon(10px 0, calc(100% - 10px) 0, 100% 100%, 0 100%)',
            }}
          >
            {skillSlots.map((skill, idx) => {
              const slotNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
              const isBasicNoReload = Boolean(idx === 0 && skill?.noReload);
              const isBasicBowCharge = Boolean(idx === 0 && skill?.isChargeable);
              const isSkillReloading = Boolean(idx === 0 && state.isReloading && !isBasicNoReload);
              const rawCd = isSkillReloading ? state.reloadTimer : skill?.currentCooldown || 0;
              const maxCd = Math.max(
                0.25,
                isSkillReloading ? activeWeapon?.reloadDurationSec || 1.2 : skill?.cooldownSec || 1.0
              );
              const onCooldown = rawCd > 0.05;
              const cdPct = onCooldown ? Math.max(0, Math.min(100, (rawCd / maxCd) * 100)) : 0;
              const activeRem = skill?.activeRemaining || 0;
              const isDurationActive = activeRem > 0.05;
              const isAvailable = Boolean(skill && skill.available && skill.id !== 'none');
              const isHeldBlockSlot = Boolean(skill?.isBlock && state.isHoldingBlock);
              const isPerfectBlockActive = Boolean(
                isHeldBlockSlot && (state.blockHoldTimer || 0) <= PERFECT_BLOCK_WINDOW_SEC
              );
              const circumference = 2 * Math.PI * 13;
              const dashOffset = circumference * (1 - cdPct / 100);

              const accentHex = !isAvailable
                ? '#334155'
                : isPerfectBlockActive
                  ? '#38bdf8'
                  : isDurationActive
                    ? '#4ade80'
                    : isSkillReloading
                      ? '#f59e0b'
                      : idx >= 3 && isAuxActive
                        ? '#c084fc'
                        : idx >= 3 && isSideActive
                          ? '#38bdf8'
                          : idx === 0
                            ? '#fde047'
                            : '#94a3b8';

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
                    if (skill?.isBlock && state.isHoldingBlock) releaseHeldBlock(state);
                  }}
                  onPointerCancel={() => {
                    if (skill?.isBlock && state.isHoldingBlock) releaseHeldBlock(state);
                  }}
                  onClick={() => {
                    if (skill?.isBlock || (idx === 0 && isBasicBowCharge)) return;
                    if (idx === 0) {
                      firePrimarySalvoShot(state, hudCombatCtx, false);
                    } else {
                      activateResolvedCombatSkill(state, hudCombatCtx, slotNum);
                    }
                  }}
                  title={skill ? `${skill.name} [${slotKeyBadges[idx]}]` : `Hardpoint ${slotNum}`}
                  className={`pointer-events-auto relative w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center cursor-pointer transition-transform ${
                    isAvailable ? 'hover:scale-105' : 'opacity-40'
                  }`}
                >
                  <svg viewBox="0 0 32 32" className="absolute inset-0 w-full h-full">
                    <circle
                      cx="16"
                      cy="16"
                      r="13"
                      fill="rgba(5,7,10,0.82)"
                      stroke="rgba(51,65,85,0.75)"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx="16"
                      cy="16"
                      r="13"
                      fill="none"
                      stroke={accentHex}
                      strokeWidth="1.6"
                      strokeDasharray={onCooldown ? `${circumference}` : isDurationActive ? '4 2' : 'none'}
                      strokeDashoffset={onCooldown ? `${dashOffset}` : '0'}
                      transform="rotate(-90 16 16)"
                    />
                  </svg>

                  <span className={`relative z-10 ${onCooldown ? 'opacity-30' : 'opacity-95'}`}>
                    {renderSkillGlyph(skill, idx)}
                  </span>

                  <span
                    className={`absolute -top-0.5 -left-0.5 z-20 px-0.5 bg-[#05070a]/90 text-[8px] font-black leading-none text-[#e2e8f0] ${OUTLINED_TEXT}`}
                  >
                    {slotKeyBadges[idx]}
                  </span>

                  {isTripped ? (
                    <span
                      className={`absolute inset-0 z-20 flex items-center justify-center text-[8px] font-black text-[#ef4444] ${OUTLINED_TEXT}`}
                    >
                      0E
                    </span>
                  ) : isHeldBlockSlot ? (
                    <span
                      className={`absolute inset-0 z-20 flex items-center justify-center text-[7px] font-black ${
                        isPerfectBlockActive ? 'text-[#38bdf8]' : 'text-[#bae6fd]'
                      } ${OUTLINED_TEXT}`}
                    >
                      {isPerfectBlockActive ? 'PERF' : 'GRD'}
                    </span>
                  ) : isDurationActive ? (
                    <span
                      className={`absolute inset-0 z-20 flex items-center justify-center text-[8px] font-black text-[#4ade80] tabular-nums ${OUTLINED_TEXT}`}
                    >
                      {activeRem.toFixed(1)}
                    </span>
                  ) : onCooldown ? (
                    <span
                      className={`absolute inset-0 z-20 flex items-center justify-center text-[8px] font-black ${
                        isSkillReloading ? 'text-[#fbbf24]' : 'text-[#f8fafc]'
                      } tabular-nums ${OUTLINED_TEXT}`}
                    >
                      {rawCd.toFixed(1)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {!compactRetro && (
            <button
              type="button"
              onClick={() => {
                performAuxiliarySwap(state, {
                  say: (txt) => {
                    state.toastText = txt;
                    state.toastTimer = 2.2;
                  },
                });
              }}
              title={`Click or Hold [${lKeyBadge}] to swap Side ⇄ Aux`}
              className={`pointer-events-auto hidden sm:flex items-center gap-1 px-2 py-0.5 bg-[#05070a]/72 border-r-2 text-[8px] font-black tracking-wider uppercase cursor-pointer max-w-[135px] transition-colors ${
                isAuxActive
                  ? 'border-[#c084fc] text-[#e9d5ff] hover:border-[#e879f9]'
                  : 'border-[#38bdf8] text-[#bae6fd] hover:border-[#7dd3fc]'
              } ${OUTLINED_TEXT}`}
            >
              <span className="truncate">
                {isAuxActive ? `AUX·${auxShortName}` : `SIDE·${sideShortName}`}
              </span>
              <span className="text-[#94a3b8] shrink-0">[{lKeyBadge}]</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
