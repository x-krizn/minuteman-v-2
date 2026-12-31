/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { DIR_VECTORS } from '../../constants';
import {
  getLockedTarget,
  getOrionGraphicsSettings,
  OrionTargetHealthBarMode,
  subscribeOrionGraphicsSettings,
} from '../../systems';
import { OrionState } from '../../types';
import {
  HudLeftStatsRail,
  HudRightSkillsRail,
  HudTopCenterHeader,
  HudTopLeftHeader,
} from './HudSideRails';

/**
 * Props for `MechCockpitHud`.
 */
export interface MechCockpitHudProps {
  state: OrionState;
  compactRetro?: boolean;
  devMode?: boolean;
  targetHealthBarMode?: OrionTargetHealthBarMode;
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
 * Diegetic Mech Cockpit Visor HUD driven exclusively by real `OrionState` telemetry.
 * Keeps the curved radial Defense (left arc) and Reactor/Thermal (right arc) reticle locked to
 * viewport center (scaled and faded by Graphics sliders) while all numeric stats dock cleanly
 * in the left rail and Skills 1–5 dock cleanly in the right rail.
 */
export const MechCockpitHud: React.FC<MechCockpitHudProps> = ({
  state,
  compactRetro = false,
  devMode = false,
  targetHealthBarMode,
  onOpenPilotModal,
}) => {
  const [hudScale, setHudScale] = useState<number>(() => getOrionGraphicsSettings().mechHudScale);
  const [hudOpacity, setHudOpacity] = useState<number>(
    () => getOrionGraphicsSettings().mechHudOpacity
  );
  const [storedTargetMode, setStoredTargetMode] = useState<OrionTargetHealthBarMode>(
    () => getOrionGraphicsSettings().targetHealthBarMode
  );
  const [hudFlipped, setHudFlipped] = useState<boolean>(
    () => getOrionGraphicsSettings().hudFlipped
  );

  useEffect(() => {
    return subscribeOrionGraphicsSettings((next) => {
      setHudScale(next.mechHudScale);
      setHudOpacity(next.mechHudOpacity);
      setStoredTargetMode(next.targetHealthBarMode);
      setHudFlipped(next.hudFlipped);
    });
  }, []);

  const effectiveTargetBarMode = targetHealthBarMode ?? storedTargetMode;

  // --- Defense Telemetry (for radial SVG arcs) ---
  const isAdvEnergy = state.shields.mode === 'advanced_energy';
  const isShieldOverloaded = state.shields.overloaded;
  const isBasicBroken = Boolean(state.shields.basicBroken || isShieldOverloaded);
  const basicCd = state.shields.basicBreakTimer ?? state.shields.overloadTimer ?? 0;
  const basicBreakMax = Math.max(0.5, state.shields.basicBreakDuration || 5.0);
  const isAdvBroken =
    isAdvEnergy && (isShieldOverloaded || state.shields.energyPhase === 'cooldown');
  const shieldPct = isAdvEnergy
    ? isAdvBroken
      ? 0
      : Math.max(
          0,
          Math.min(100, ((state.energy ?? 100) / Math.max(1, state.maxEnergy || 100)) * 100)
        )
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

  // --- Reactor Energy & Heat Telemetry (for radial SVG arcs) ---
  const energy = state.energy ?? 100;
  const maxEnergy = Math.max(1, state.maxEnergy || 100);
  const energyPct = Math.max(0, Math.min(100, (energy / maxEnergy) * 100));
  const rSys = state.reactorSystem;
  const cycleInterval = Math.max(0.1, rSys?.cycleIntervalSec || 1.2);
  const cycleTimer = Math.max(0, Math.min(cycleInterval, rSys?.cycleTimer || 0));
  const pulsePct = Math.max(0, Math.min(1, cycleTimer / cycleInterval));
  const isTripped = (rSys?.powerTripTimer || 0) > 0.01;
  const isLowEnergy = !isTripped && energyPct < 20;

  const heat = state.heat;
  const maxHeat = Math.max(1, state.maxHeat || 100);
  const heatPct = Math.max(0, Math.min(100, (heat / maxHeat) * 100));
  const isThermalLockout = (state.thermalLockoutTimer || 0) > 0.01;
  const isHeatCrit = !isThermalLockout && heatPct >= 85;
  const isHeatHot = !isThermalLockout && !isHeatCrit && heatPct >= 60;

  // --- Bearing Pips ---
  const lockedEnemy = getLockedTarget(state);
  const lockBearingDeg = lockedEnemy
    ? (Math.atan2(lockedEnemy.y - state.y, lockedEnemy.x - state.x) * 180) / Math.PI
    : null;
  const aimBearingDeg = ((DIR_VECTORS[state.dir]?.angle ?? Math.PI / 2) * 180) / Math.PI;

  const CX = 110;
  const CY = 110;
  const L_START = 134;
  const L_END = 226;
  const leftEndFor = (pct: number) =>
    L_START + ((L_END - L_START) * Math.max(0, Math.min(100, pct))) / 100;

  const R_START = 46;
  const R_END = -46;
  const rightEndFor = (pct: number) =>
    R_START + ((R_END - R_START) * Math.max(0, Math.min(100, pct))) / 100;
  const pulseTickPt = polarPoint(CX, CY, 76, rightEndFor(pulsePct * 100));
  const hotTickA = polarPoint(CX, CY, 63, rightEndFor(60));
  const hotTickB = polarPoint(CX, CY, 70, rightEndFor(60));
  const ventTickA = polarPoint(CX, CY, 63, rightEndFor(35));
  const ventTickB = polarPoint(CX, CY, 70, rightEndFor(35));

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

  const lockTip =
    lockBearingDeg !== null ? polarPoint(CX, CY, 90, lockBearingDeg) : null;
  const lockWingA =
    lockBearingDeg !== null ? polarPoint(CX, CY, 83, lockBearingDeg - 5) : null;
  const lockWingB =
    lockBearingDeg !== null ? polarPoint(CX, CY, 83, lockBearingDeg + 5) : null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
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

      {/* VIEWPORT-CENTERED DIEGETIC MECH RETICLE (pure peripheral arcs — no duplicate numeric clutter) */}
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
          <circle
            cx={CX}
            cy={CY}
            r="83"
            fill="none"
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="0.7"
            strokeDasharray="3 5"
          />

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
          <line x1={ventTickA.x} y1={ventTickA.y} x2={ventTickB.x} y2={ventTickB.y} stroke="#05070a" strokeWidth="1.1" />
          <line x1={hotTickA.x} y1={hotTickA.y} x2={hotTickB.x} y2={hotTickB.y} stroke="#fde047" strokeWidth="1.1" />

          {/* Live Facing / Aim Heading Chevron */}
          <polygon
            points={`${aimTip.x.toFixed(1)},${aimTip.y.toFixed(1)} ${aimLeft.x.toFixed(1)},${aimLeft.y.toFixed(1)} ${aimRight.x.toFixed(1)},${aimRight.y.toFixed(1)}`}
            fill="#e2e8f0"
            opacity="0.72"
          />

          {/* Live Target-Lock Bearing Caret */}
          {lockTip && lockWingA && lockWingB && (
            <polygon
              points={`${lockTip.x.toFixed(1)},${lockTip.y.toFixed(1)} ${lockWingA.x.toFixed(1)},${lockWingA.y.toFixed(1)} ${lockWingB.x.toFixed(1)},${lockWingB.y.toFixed(1)}`}
              fill="#fde047"
              stroke="#05070a"
              strokeWidth="0.6"
            />
          )}
        </svg>
      </div>

      {/* UNIFIED TOP-LEFT HEADER (Area, Pilot, Scrap, Gems) */}
      <HudTopLeftHeader
        state={state}
        hudStyle="classic"
        hudFlipped={hudFlipped}
        compactRetro={compactRetro}
        devMode={devMode}
        onOpenPilotModal={onOpenPilotModal}
      />

      {/* UNIFIED TOP HEADER (On-Target Lock Tag OR Screen-Top Target HP Bar) */}
      <HudTopCenterHeader
        state={state}
        hudStyle="classic"
        hudFlipped={hudFlipped}
        compactRetro={compactRetro}
        devMode={devMode}
        targetHealthBarMode={effectiveTargetBarMode}
      />

      {/* UNIFIED LEFT RAIL (Combat Vitals) */}
      <HudLeftStatsRail
        state={state}
        hudStyle="classic"
        hudFlipped={hudFlipped}
        compactRetro={compactRetro}
        devMode={devMode}
      />

      {/* UNIFIED RIGHT RAIL (Skills 1–5 with ammo/charge ratios & [xN] hit-count tags) */}
      <HudRightSkillsRail
        state={state}
        hudStyle="mech"
        hudFlipped={hudFlipped}
        compactRetro={compactRetro}
        devMode={devMode}
      />
    </div>
  );
};
