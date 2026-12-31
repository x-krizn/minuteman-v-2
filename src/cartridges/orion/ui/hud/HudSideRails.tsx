/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TILE_SIZE } from '../../constants';
import { soundSystem } from '../../../../engine/core/soundSystem';
import { getActionPrimaryKeyBadge } from '../../../../engine/input/inputBindingsStore';
import { getWeaponDefinition } from '../../database/equipment/weapons';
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
  getResolvedCombatSkills,
  getRoomWorldInfo,
  OrionHudStyle,
  OrionTargetHealthBarMode,
  releaseHeldBlock,
  ResolvedCombatSkill,
  spawnParticles,
  startHoldingBlock,
} from '../../systems';
import { OrionState } from '../../types';
import { OUTLINED_TEXT } from './HudSkillDeck';
import {
  computeFeedMotion,
  resolveSkillTelemetryRow,
  resolveSkillWeaponHeaderGroups,
  selectScreenTopTargetEnemy,
  SkillHeaderTone,
} from './hudTelemetryHelpers';

/**
 * Shared props for the corner HUD displays (`HudTopLeftHeader`, `HudTopCenterHeader`,
 * `HudLeftStatsRail`, and `HudRightSkillsRail`).
 */
export interface SharedHudProps {
  state: OrionState;
  hudStyle: OrionHudStyle;
  hudTransparent?: boolean;
  hudFlipped?: boolean;
  compactRetro?: boolean;
  devMode?: boolean;
}

const PANEL_SURFACE_CLASS =
  'bg-[#05070a]/84 border border-[#334155]/90 rounded-xs shadow-[1px_1px_0_#020617]';
const CLEAR_SURFACE_CLASS = 'bg-transparent border border-transparent shadow-none';

/**
 * Two-line top-left display:
 * - Line 1: Area / room landmark title (plus subtle `DEV` indicator in Developer Mode).
 * - Line 2: Pilot name & level (clickable to open the Pilot menu), salvage scrap, and gem total.
 */
export const HudTopLeftHeader: React.FC<
  SharedHudProps & {
    onOpenPilotModal: () => void;
  }
> = ({ state, hudTransparent = false, hudFlipped = false, devMode = false, onOpenPilotModal }) => {
  const worldInfo = getRoomWorldInfo(state);
  const cleanRoomTitle = formatOrionLoreLabel(
    getActiveChunkLandmarkLabel(state) || worldInfo.roomTitle,
    devMode
  );
  const gemTotal = GEMSTONE_CATALOG.reduce((sum, g) => sum + getInventoryGemCount(state, g.id), 0);
  const surfaceClass = hudTransparent
    ? `${CLEAR_SURFACE_CLASS} px-0.5 py-0.5`
    : `${PANEL_SURFACE_CLASS} px-2 py-1`;

  return (
    <header
      aria-label="Area, Pilot, and Resources"
      className={`pointer-events-none absolute ${
        hudFlipped ? 'bottom-1.5 sm:bottom-2' : 'top-1.5 sm:top-2'
      } left-1.5 sm:left-2 z-20 flex flex-col items-start gap-0.5 max-w-[54%] min-w-0 ${surfaceClass} ${OUTLINED_TEXT}`}
    >
      {/* Line 1: Area information */}
      <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-black tracking-[0.1em] uppercase text-[#e2e8f0] whitespace-nowrap truncate max-w-full leading-tight">
        <span className="text-[#fde047]" aria-hidden="true">
          ▾
        </span>
        <span className="truncate">{cleanRoomTitle}</span>
        {devMode && (
          <span className="text-[#fbbf24] text-[8px] font-bold tracking-wider shrink-0">
            DEV
          </span>
        )}
      </div>

      {/* Line 2: Pilot name/level + scrap + gems */}
      <div className="flex items-center gap-1.5 text-[8px] sm:text-[9px] font-black leading-tight tabular-nums whitespace-nowrap max-w-full">
        <button
          type="button"
          onClick={() => {
            soundSystem.playSelect();
            onOpenPilotModal();
          }}
          title="Open Pilot Menu"
          className="pointer-events-auto flex items-center gap-1 uppercase tracking-wider text-[#7dd3fc] hover:text-[#fde047] cursor-pointer min-w-0"
        >
          <span className="truncate max-w-[96px] sm:max-w-[130px]">{state.pilotName}</span>
          <span className="text-[#fde047] shrink-0">L{state.level}</span>
        </button>
        <span aria-hidden="true" className="text-[#64748b]">
          ·
        </span>
        <span className="text-[#fef08a] shrink-0">⚙{state.salvageScrap}</span>
        <span aria-hidden="true" className="text-[#64748b]">
          ·
        </span>
        <span className="text-[#7dd3fc] shrink-0">◆{gemTotal}</span>
        {devMode && (
          <>
            <span aria-hidden="true" className="text-[#64748b]">
              ·
            </span>
            <span className="text-[#fde047] shrink-0">
              ☀{computeEffectivePlayerLightTiles(state)}
            </span>
          </>
        )}
      </div>
    </header>
  );
};

/**
 * Slim top-center target indicator rendering either a wide enemy health bar (`SCREEN TOP` mode)
 * or a minimal target lock tag (`ON TARGET` mode). Room/pilot info now lives at top-left.
 */
export const HudTopCenterHeader: React.FC<
  SharedHudProps & {
    targetHealthBarMode: OrionTargetHealthBarMode;
  }
> = ({ state, hudTransparent = false, hudFlipped = false, targetHealthBarMode }) => {
  const lockedEnemy = getLockedTarget(state);
  const topTarget =
    targetHealthBarMode === 'screen_top'
      ? selectScreenTopTargetEnemy(state)
      : lockedEnemy;

  if (!topTarget) return null;

  const distTiles = Math.hypot(topTarget.x - state.x, topTarget.y - state.y) / TILE_SIZE;
  const hpPct = Math.max(
    0,
    Math.min(
      100,
      (topTarget.frame.integrity / Math.max(1, topTarget.frame.maxIntegrity || 1)) * 100
    )
  );
  const hasShield = Boolean(
    (topTarget.shields?.maxCapacity ?? 0) > 0 && topTarget.type !== 'bog_poe'
  );
  const shdPct = hasShield
    ? Math.max(
        0,
        Math.min(
          100,
          ((topTarget.shields?.capacity ?? 0) / Math.max(1, topTarget.shields.maxCapacity)) * 100
        )
      )
    : 0;
  const isShieldBroken = Boolean(
    topTarget.shields?.overloaded || topTarget.shields?.energyPhase === 'cooldown'
  );
  const maxPhaseBars = topTarget.bossPhaseMaxBars || 1;
  const remPhaseBars = Math.max(
    0,
    Math.min(maxPhaseBars, topTarget.bossPhaseBarsRemaining ?? maxPhaseBars)
  );

  const barSurfaceClass = hudTransparent
    ? CLEAR_SURFACE_CLASS
    : 'bg-[#05070a]/88 border border-[#475569] hover:border-[#fde047] rounded-xs shadow-[1px_1px_0_#020617]';

  return (
    <div
      className={`pointer-events-none absolute ${
        hudFlipped ? 'bottom-1.5 sm:bottom-2' : 'top-1.5 sm:top-2'
      } left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[42%]`}
    >
      {targetHealthBarMode === 'screen_top' ? (
        <button
          type="button"
          onClick={() => cycleTargetLock(state)}
          title="Click to cycle Target Lock"
          className={`pointer-events-auto w-[180px] sm:w-[250px] px-2 py-1 flex flex-col gap-0.5 cursor-pointer transition-colors ${barSurfaceClass} ${OUTLINED_TEXT}`}
        >
          <div className="flex items-center justify-between gap-2 text-[8px] sm:text-[9px] font-black tracking-wider uppercase tabular-nums">
            <div className="flex items-center gap-1 min-w-0">
              <span className={lockedEnemy?.id === topTarget.id ? 'text-[#fde047]' : 'text-[#94a3b8]'}>
                ◎
              </span>
              <span className="text-[#f8fafc] truncate">
                {topTarget.name || topTarget.type}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {maxPhaseBars > 1 && (
                <div className="flex items-center gap-0.5" aria-label={`Phase ${remPhaseBars}/${maxPhaseBars}`}>
                  {Array.from({ length: maxPhaseBars }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-1.5 h-1.5 inline-block ${
                        idx < remPhaseBars ? 'bg-[#67e8f9]' : 'bg-[#334155]'
                      }`}
                    />
                  ))}
                </div>
              )}
              <span className="text-[#e2e8f0]">
                {Math.max(0, Math.round(topTarget.frame.integrity))}/{Math.round(topTarget.frame.maxIntegrity || 1)}
              </span>
              <span className="text-[#38bdf8] text-[8px]">{distTiles.toFixed(1)}t</span>
            </div>
          </div>

          <div className="w-full h-[5px] bg-[#0f172a] relative overflow-hidden">
            <div
              className="h-full bg-[#ef4444] transition-[width] duration-75"
              style={{ width: `${hpPct}%` }}
            />
          </div>
          {hasShield && (
            <div className="w-full h-[2.5px] bg-[#0f172a] relative overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  isShieldBroken ? 'bg-[#ef4444]' : 'bg-[#38bdf8]'
                }`}
                style={{ width: `${shdPct}%` }}
              />
            </div>
          )}
        </button>
      ) : lockedEnemy ? (
        <button
          type="button"
          onClick={() => cycleTargetLock(state)}
          title="Click to cycle Target Lock"
          className={`pointer-events-auto px-2 py-0.5 text-[8px] font-black tracking-wider uppercase flex items-center gap-1.5 cursor-pointer whitespace-nowrap tabular-nums ${barSurfaceClass} ${OUTLINED_TEXT}`}
        >
          <span className="text-[#fde047]">◎</span>
          <span className="text-[#f8fafc] truncate max-w-[110px]">
            {lockedEnemy.name || lockedEnemy.type}
          </span>
          <span className="text-[#38bdf8]">{distTiles.toFixed(1)}t</span>
        </button>
      ) : null}
    </div>
  );
};

/**
 * Bottom-left combat vitals rail containing only defense, reactor, thermal, and active status telemetry.
 * Pilot identity, salvage, gems, weapon/ammo, and load weight have been moved out of this panel.
 */
export const HudLeftStatsRail: React.FC<SharedHudProps> = ({
  state,
  hudTransparent = false,
  hudFlipped = false,
  compactRetro = false,
  devMode = false,
}) => {
  // Defense telemetry
  const isAdvEnergy = state.shields.mode === 'advanced_energy';
  const isShieldOverloaded = state.shields.overloaded;
  const shieldMax = state.shields.maxCapacity || 100;
  const basicVal = state.shields.basicValue || shieldMax;
  const isBasicBroken = Boolean(state.shields.basicBroken || isShieldOverloaded);
  const basicCd = state.shields.basicBreakTimer ?? state.shields.overloadTimer ?? 0;
  const basicBreakMax = Math.max(0.5, state.shields.basicBreakDuration || 5.0);
  const isAdvBroken =
    isAdvEnergy && (isShieldOverloaded || state.shields.energyPhase === 'cooldown');
  const advCd = Math.max(0, state.shields.cooldownTimer ?? state.shields.overloadTimer ?? 0);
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
  const showGuard =
    guardVal > 0 &&
    (Boolean(state.isHoldingBlock || (state.blockTimer || 0) > 0) ||
      curPosture < maxPosture ||
      devMode);

  // Reactor & Thermal telemetry
  const energy = state.energy ?? 100;
  const maxEnergy = Math.max(1, state.maxEnergy || 100);
  const energyPct = Math.max(0, Math.min(100, (energy / maxEnergy) * 100));
  const tripTimer = state.reactorSystem?.powerTripTimer || 0;
  const isTripped = tripTimer > 0.01;
  const isLowEnergy = !isTripped && energyPct < 20;
  const netBalance = state.reactorSystem?.netEnergyBalancePerSec ?? 0;

  const heat = state.heat;
  const maxHeat = Math.max(1, state.maxHeat || 100);
  const heatPct = Math.max(0, Math.min(100, (heat / maxHeat) * 100));
  const thermalLockoutTimer = state.thermalLockoutTimer || 0;
  const isThermalLockout = thermalLockoutTimer > 0.01;
  const isHeatCrit = !isThermalLockout && heatPct >= 85;
  const isHeatHot = !isThermalLockout && !isHeatCrit && heatPct >= 60;

  // Active status chips
  const activeFeats = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);

  const statusChips: Array<{ id: string; text: string; tone: string }> = [];
  if (isTripped) {
    statusChips.push({
      id: 'trip',
      text: `0E ${tripTimer.toFixed(1)}s`,
      tone: 'text-[#fca5a5]',
    });
  }
  if (isThermalLockout) {
    statusChips.push({
      id: 'lock',
      text: `LOCK ${thermalLockoutTimer.toFixed(1)}s`,
      tone: 'text-[#fca5a5]',
    });
  }
  const stealthSec = Math.max(
    state.darkMatterConcealmentTimer || 0,
    state.skillActiveTimers?.['util_cloak'] || 0
  );
  if (stealthSec > 0.05) {
    statusChips.push({
      id: 'stl',
      text: `CLOAK ${stealthSec.toFixed(1)}s`,
      tone: 'text-[#e9d5ff]',
    });
  }
  if ((state.overdriveTimer || 0) > 0.05) {
    statusChips.push({
      id: 'od',
      text: `OVR ${(state.overdriveTimer || 0).toFixed(1)}s`,
      tone: 'text-[#fed7aa]',
    });
  }
  if ((state.phaseEchoOrigin?.timer || 0) > 0.05) {
    statusChips.push({
      id: 'echo',
      text: `ECHO ${(state.phaseEchoOrigin?.timer || 0).toFixed(1)}s`,
      tone: 'text-[#bae6fd]',
    });
  }
  const activeDecoys = (state.mobilityDecoys || []).filter(
    (d) => d.hp > 0 && d.remainingSec > 0
  );
  if (activeDecoys.length > 0) {
    const maxDecoys = activeFeats.includes('juxtaposed') ? 3 : 1;
    statusChips.push({
      id: 'dec',
      text: `DEC ${activeDecoys.length}/${maxDecoys}`,
      tone: 'text-[#fbcfe8]',
    });
  }
  if (state.activeMobilityStance === 'artillery_assist' && activeFeats.includes('artillery_assist')) {
    statusChips.push({ id: 'art', text: 'ANCHOR', tone: 'text-[#fde68a]' });
  } else if (state.activeMobilityStance === 'shock_dampening' && activeFeats.includes('shock_dampening')) {
    statusChips.push({ id: 'shk', text: 'SIEGE', tone: 'text-[#bae6fd]' });
  } else if (state.activeMobilityStance === 'wake_stabilizer' && activeFeats.includes('wake_stabilizer')) {
    statusChips.push({ id: 'wak', text: 'WAKE', tone: 'text-[#99f6e4]' });
  }
  if ((state.knockdownTimer || 0) > 0.05) {
    statusChips.push({
      id: 'kd',
      text: `DOWN ${(state.knockdownTimer || 0).toFixed(1)}s`,
      tone: 'text-[#fda4af]',
    });
  } else if ((state.staggerRecoveryTimer || 0) > 0.05) {
    statusChips.push({
      id: 'st',
      text: `STAG ${(state.staggerRecoveryTimer || 0).toFixed(1)}s`,
      tone: 'text-[#fecdd3]',
    });
  }

  const railSurface = hudTransparent
    ? `${CLEAR_SURFACE_CLASS} px-0.5 py-0.5`
    : `${PANEL_SURFACE_CLASS} px-2 py-1.5`;

  const rowClass =
    'flex items-center justify-between gap-2 text-[8px] sm:text-[9px] font-black leading-none tabular-nums whitespace-nowrap';

  // Combined pickup + system toast feed scrolling upward directly above bottom-left vitals
  const toastFeedItems = [
    ...(state.pickupToasts || []).map((t) => ({
      id: t.id,
      prefix: t.kind === 'gem' ? '◆ ' : '★ ',
      label: t.label,
      accentColor: t.accentColor,
      timer: t.timer,
      duration: t.duration,
    })),
    ...(state.systemToasts || []).map((t) => ({
      id: t.id,
      prefix: '',
      label: t.label,
      accentColor: t.accentColor,
      timer: t.timer,
      duration: t.duration,
    })),
  ];

  return (
    <div
      className={`pointer-events-none absolute ${
        hudFlipped ? 'top-1.5 sm:top-2 flex-col-reverse' : 'bottom-1.5 sm:bottom-2 flex-col'
      } left-1.5 sm:left-2 z-20 flex items-start gap-1`}
    >
      {toastFeedItems.length > 0 && (
        <div
          aria-live="polite"
          aria-label="Toast Notifications"
          className={`pointer-events-none flex ${
            hudFlipped ? 'flex-col-reverse' : 'flex-col'
          } items-start gap-0.5 max-w-[230px] sm:max-w-[290px] px-0.5 bg-transparent`}
        >
          {toastFeedItems.map((toast) => {
            const { opacity, translateY } = computeFeedMotion(
              toast.timer,
              toast.duration,
              26,
              hudFlipped ? 'down' : 'up'
            );
            return (
              <div
                key={toast.id}
                className={`bg-transparent text-[9px] sm:text-[10px] font-black tracking-wider uppercase text-left leading-tight whitespace-nowrap truncate max-w-full ${OUTLINED_TEXT}`}
                style={{
                  color: toast.accentColor,
                  opacity,
                  transform: `translateY(${translateY}px)`,
                }}
              >
                {toast.prefix}
                {formatOrionLoreLabel(toast.label, devMode)}
              </div>
            );
          })}
        </div>
      )}

      <section
        aria-label="Combat Vitals"
        className={`pointer-events-none flex flex-col gap-1 ${
          compactRetro ? 'w-[104px]' : 'w-[120px] sm:w-[136px]'
        } ${railSurface} ${OUTLINED_TEXT}`}
      >
        {/* Defense Layer: Shield, Armor, Frame, optional Guard Posture */}
        <div className="flex flex-col gap-1">
          <div className="flex flex-col gap-[2px]">
            <div className={rowClass}>
              <span className={isBasicBroken || isAdvBroken ? 'text-[#ef4444] animate-pulse' : 'text-[#7dd3fc]'}>
                {isAdvEnergy ? (isAdvBroken ? 'ESHD BRK' : 'ESHD') : isBasicBroken ? 'SHD BRK' : 'SHD'}
              </span>
              <span className={isBasicBroken || isAdvBroken ? 'text-[#fca5a5]' : 'text-[#e0f2fe]'}>
                {isAdvEnergy
                  ? isAdvBroken
                    ? `${advCd.toFixed(1)}s`
                    : `${(state.shields.absorptionRatio ?? 0.95).toFixed(2)}×`
                  : isBasicBroken
                    ? `${basicCd.toFixed(1)}s`
                    : `-${basicVal}`}
              </span>
            </div>
            <div className="w-full h-[3px] bg-[#0f172a] overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  isBasicBroken || isAdvBroken ? 'bg-[#ef4444]' : 'bg-[#38bdf8]'
                }`}
                style={{ width: `${shieldPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-[2px]">
            <div className={rowClass}>
              <span className="text-[#fde68a]">ARM ({state.armor.type?.[0] || 'M'})</span>
              <span className="text-[#fef3c7]">
                {Math.round(armorDur)}/{Math.round(armorMax)}
              </span>
            </div>
            <div className="w-full h-[3px] bg-[#0f172a] overflow-hidden">
              <div
                className="h-full bg-[#fbbf24] transition-[width] duration-75"
                style={{ width: `${armorPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-[2px]">
            <div className={rowClass}>
              <span className={isFrameCrit ? 'text-[#ef4444] animate-pulse' : 'text-[#86efac]'}>
                FRM
              </span>
              <span className={isFrameCrit ? 'text-[#fca5a5]' : 'text-[#dcfce7]'}>
                {Math.round(frameHP)}/{Math.round(frameMax)}
              </span>
            </div>
            <div className="w-full h-[4px] bg-[#0f172a] overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  isFrameCrit ? 'bg-[#ef4444]' : 'bg-[#4ade80]'
                }`}
                style={{ width: `${framePct}%` }}
              />
            </div>
          </div>

          {showGuard && (
            <div className="flex flex-col gap-[2px]">
              <div className={rowClass}>
                <span className="text-[#93c5fd]">GRD</span>
                <span className="text-[#dbeafe]">{Math.round(curPosture)}</span>
              </div>
              <div className="w-full h-[2.5px] bg-[#0f172a] overflow-hidden">
                <div
                  className="h-full bg-[#60a5fa] transition-[width] duration-75"
                  style={{ width: `${posturePct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Reactor & Thermal Layer */}
        <div
          className={`flex flex-col gap-1 pt-1 ${
            hudTransparent ? '' : 'border-t border-[#1e293b]/90'
          }`}
        >
          <div className="flex flex-col gap-[2px]">
            <div className={rowClass}>
              <span className={isTripped ? 'text-[#ef4444] animate-pulse' : isLowEnergy ? 'text-[#fde047]' : 'text-[#e9d5ff]'}>
                {isTripped ? '0E TRIP' : netBalance < -0.05 ? `ENR ${netBalance.toFixed(1)}` : 'ENR'}
              </span>
              <span className={isTripped ? 'text-[#fca5a5]' : 'text-[#f3e8ff]'}>
                {isTripped ? `${tripTimer.toFixed(1)}s` : `${Math.round(energy)}/${Math.round(maxEnergy)}`}
              </span>
            </div>
            <div className="w-full h-[3px] bg-[#0f172a] overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  isTripped ? 'bg-[#ef4444]' : isLowEnergy ? 'bg-[#fde047]' : 'bg-[#c084fc]'
                }`}
                style={{ width: `${energyPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-[2px]">
            <div className={rowClass}>
              <span
                className={
                  isThermalLockout
                    ? 'text-[#ef4444] animate-pulse'
                    : isHeatCrit
                      ? 'text-[#fb923c]'
                      : 'text-[#fdba74]'
                }
              >
                {isThermalLockout ? 'LOCKOUT' : isHeatCrit ? 'HEAT!' : 'TMP'}
              </span>
              <span className={isThermalLockout ? 'text-[#fca5a5]' : 'text-[#ffedd5]'}>
                {isThermalLockout
                  ? `${thermalLockoutTimer.toFixed(1)}s`
                  : `${Math.round(heat)}/${Math.round(maxHeat)}`}
              </span>
            </div>
            <div className="w-full h-[3px] bg-[#0f172a] overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  isThermalLockout
                    ? 'bg-[#ef4444]'
                    : isHeatCrit
                      ? 'bg-[#f97316]'
                      : isHeatHot
                        ? 'bg-[#fbbf24]'
                        : 'bg-[#fb923c]/80'
                }`}
                style={{ width: `${heatPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Active Tactical Status Readouts (unboxed clean text) */}
        {statusChips.length > 0 && (
          <div
            className={`flex flex-wrap gap-x-2 gap-y-0.5 pt-1 text-[7px] sm:text-[8px] font-black tracking-wider uppercase tabular-nums ${
              hudTransparent ? '' : 'border-t border-[#1e293b]/90'
            }`}
          >
            {statusChips.slice(0, 6).map((chip) => (
              <span key={chip.id} className={chip.tone}>
                {chip.text}
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/**
 * Compact bottom-right Skills 1–5 display showing only slot number, key badge,
 * ammo/charge ratio, `[xN]` hit-count tag, and inline cooldown progress/timer.
 * Full skill names remain available via native hover tooltip.
 */
export const HudRightSkillsRail: React.FC<SharedHudProps> = ({
  state,
  hudTransparent = false,
  hudFlipped = false,
  compactRetro = false,
  devMode = false,
}) => {
  const xKey = getActionPrimaryKeyBadge('x');
  const yKey = getActionPrimaryKeyBadge('y');
  const rKey = getActionPrimaryKeyBadge('r');
  const slotKeyBadges = [xKey, yKey, rKey, `${yKey}+`, `${rKey}+`] as const;

  const slot1Id = state.equipmentSlots?.slot1 || state.equippedWeapons[0] || 'gladius_boltcaster';
  const slot2Id =
    state.equipmentSlots !== undefined ? state.equipmentSlots.slot2 : state.equippedWeapons[1] || null;
  const slot3Id = state.equipmentSlots?.slot3 || state.equippedWeapons[2] || null;
  const mainGrip = getEffectiveMainGrip(state);
  const isAuxActive = Boolean(state.equipmentSlots?.auxActive && slot3Id);
  const isSideActive = Boolean(slot2Id && mainGrip !== '2h' && !isAuxActive);
  const activeWeapon = getWeaponDefinition(slot1Id);
  const maxAmmo = state.maxAmmo || activeWeapon?.shotsPerChain || 9;
  const isTripped = (state.reactorSystem?.powerTripTimer || 0) > 0.01;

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
    spawnParticles: (
      x: number,
      y: number,
      z: number,
      count: number,
      color: string,
      label?: string
    ) => {
      spawnParticles(state, x, y, z, count, color, label);
    },
    say: (txt: string) => {
      state.toastText = txt;
      state.toastTimer = 2.2;
    },
  };

  const combatFeedItems = state.combatFeed || [];
  const resolveGearName = (id: string) => {
    const found = getEquipmentDisplayName(id, state);
    if (found) return found;
    return getWeaponDefinition(id)?.name || id.replace(/_/g, ' ');
  };
  const primaryWeaponName = resolveGearName(slot1Id) || activeWeapon?.name || 'Primary';
  const skillSections = resolveSkillWeaponHeaderGroups({
    slot1Id,
    primaryName: primaryWeaponName,
    skillSlots,
    resolveEquipmentName: resolveGearName,
  });

  const headerToneClass = (tone: SkillHeaderTone): string => {
    switch (tone) {
      case 'primary':
        return 'text-[#fde047]';
      case 'aux':
        return 'text-[#d8b4fe]';
      case 'item':
        return 'text-[#fdba74]';
      case 'side':
      default:
        return 'text-[#7dd3fc]';
    }
  };

  return (
    <div
      className={`pointer-events-none absolute ${
        hudFlipped ? 'top-1.5 sm:top-2 flex-col-reverse' : 'bottom-1.5 sm:bottom-2 flex-col'
      } right-1.5 sm:right-2 z-20 flex items-end gap-1`}
    >
      {combatFeedItems.length > 0 && (
        <div
          aria-live="polite"
          aria-label="Combat Notifications"
          className={`pointer-events-none flex ${
            hudFlipped ? 'flex-col-reverse' : 'flex-col'
          } items-end gap-0.5 max-w-[210px] sm:max-w-[260px] px-0.5 bg-transparent`}
        >
          {combatFeedItems.map((entry) => {
            const { opacity, translateY } = computeFeedMotion(
              entry.timer,
              entry.duration,
              26,
              hudFlipped ? 'down' : 'up'
            );
            return (
              <div
                key={entry.id}
                className={`bg-transparent text-[9px] sm:text-[10px] font-black tracking-wider uppercase text-right leading-tight whitespace-nowrap truncate max-w-full ${OUTLINED_TEXT}`}
                style={{
                  color: entry.accentColor,
                  opacity,
                  transform: `translateY(${translateY}px)`,
                }}
              >
                {formatOrionLoreLabel(entry.label, devMode)}
              </div>
            );
          })}
        </div>
      )}

      <section
        aria-label="Skills 1 through 5"
        className={`pointer-events-none flex flex-col ${
          hudTransparent ? 'gap-0.5' : 'gap-1'
        } ${compactRetro ? 'w-[122px]' : 'w-[146px] sm:w-[162px]'}`}
      >
        {skillSections.map((section, sectionIdx) => (
          <div
            key={section.id}
            className={`flex flex-col ${hudTransparent ? 'gap-0.5' : 'gap-1'} ${
              sectionIdx > 0 && section.showHeader ? 'pt-1' : ''
            }`}
          >
            {section.showHeader && (
              <div
                title={section.fullLabel}
                className={`pointer-events-auto cursor-default px-0.5 text-[8px] sm:text-[9px] font-black tracking-wider uppercase leading-tight text-left truncate whitespace-nowrap max-w-full ${headerToneClass(
                  section.tone
                )} ${OUTLINED_TEXT}`}
              >
                {section.label}
              </div>
            )}
            {section.slots.map(({ slotNum, skill }) => {
              const idx = slotNum - 1;
              const isBasicBowCharge = Boolean(idx === 0 && skill?.isChargeable);
              const row = resolveSkillTelemetryRow({
                slotNum,
                keyBadge: slotKeyBadges[idx],
                skill,
                ammo: state.ammo,
                maxAmmo,
                isReloading: Boolean(state.isReloading),
                reloadTimer: state.reloadTimer || 0,
                reloadDurationSec: activeWeapon?.reloadDurationSec || 1.2,
                isHoldingBlock: Boolean(state.isHoldingBlock),
                blockHoldTimer: state.blockHoldTimer || 0,
                isTripped,
                isAuxActive,
                isSideActive,
              });

              const rowSurfaceClass = hudTransparent
                ? `${CLEAR_SURFACE_CLASS} px-1 py-0.5 hover:bg-[#0f172a]/35`
                : `${PANEL_SURFACE_CLASS} px-1.5 py-1 hover:bg-[#0f172a]/90`;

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
                  title={skill ? `${skill.name} [${row.keyBadge}]` : `Skill ${slotNum}`}
                  aria-label={
                    skill
                      ? `Skill ${slotNum} ${skill.name}, key ${row.keyBadge}, ${row.ammoText}`
                      : `Skill ${slotNum} empty`
                  }
                  className={`pointer-events-auto relative overflow-hidden flex items-center justify-between gap-1.5 text-[9px] font-black leading-none tabular-nums whitespace-nowrap cursor-pointer transition-colors ${rowSurfaceClass} ${
                    row.isAvailable ? '' : 'opacity-40'
                  } ${OUTLINED_TEXT}`}
                >
                  {/* Inline cooldown sweep (panel mode) + crisp 2px bottom bar (always readable) */}
                  {!hudTransparent && row.onCooldown && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 bg-[#f59e0b]/20 transition-[width] duration-75"
                      style={{ width: `${row.cooldownPct}%` }}
                    />
                  )}
                  {!hudTransparent && row.isDurationActive && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[#4ade80]/14"
                    />
                  )}
                  {row.onCooldown && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[#fbbf24] transition-[width] duration-75"
                      style={{ width: `${row.cooldownPct}%` }}
                    />
                  )}

                  {/* Left: Slot Number + Key Badge */}
                  <div className="relative z-10 flex items-center gap-1 shrink-0">
                    <span className="w-[10px] text-center" style={{ color: row.accentHex }}>
                      {slotNum}
                    </span>
                    <span
                      className={`text-[8px] font-black tracking-wide uppercase ${
                        hudTransparent
                          ? 'text-[#cbd5e1]'
                          : 'px-1 py-[1px] bg-[#020617]/90 border border-[#334155] text-[#cbd5e1]'
                      }`}
                    >
                      {row.keyBadge}
                    </span>
                  </div>

                  {/* Right: Ammo/Charge Ratio + [xN] Hit Tag + Optional Cooldown Timer */}
                  <div className="relative z-10 flex items-center justify-end gap-1.5 min-w-0">
                    <span
                      className={
                        row.isTripped
                          ? 'text-[#ef4444]'
                          : row.isReloading
                            ? 'text-[#f59e0b] animate-pulse'
                            : row.isPerfectBlock
                              ? 'text-[#38bdf8]'
                              : row.onCooldown
                                ? 'text-[#94a3b8]'
                                : 'text-[#e2e8f0]'
                      }
                    >
                      {row.ammoText}
                    </span>
                    {row.hitCountText && (
                      <span
                        className={
                          row.hitCountText === '[BLK]'
                            ? 'text-[#7dd3fc]'
                            : row.hitCountText === '[BUF]' || row.hitCountText === '[USE]'
                              ? 'text-[#c084fc]'
                              : 'text-[#fde047]'
                        }
                      >
                        {row.hitCountText}
                      </span>
                    )}
                    {row.cooldownText && (
                      <span
                        className={`text-[8px] ${
                          row.isDurationActive ? 'text-[#4ade80]' : 'text-[#fbbf24]'
                        }`}
                      >
                        {row.cooldownText}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </section>
    </div>
  );
};

