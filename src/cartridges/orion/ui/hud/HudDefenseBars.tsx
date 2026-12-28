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
import { getWeaponDefinition } from '../../database/equipment/weapons';
import { getItemDefinition } from '../../database/items';
import {
  computeEffectivePlayerLightTiles,
  GEMSTONE_CATALOG,
  getEffectiveMainGrip,
  getEquipmentDisplayName,
  getInventoryGemCount,
} from '../../database/progression';
import {
  computeChunkFogMetrics,
  cycleTargetLock,
  formatInertiaOutcomeLabel,
  formatOrionLoreLabel,
  getActiveChunkLandmarkLabel,
  getLockedTarget,
  getRoomWorldInfo,
  hasInertialTelemetryModEquipped,
  isChunkedExpanseRoom,
  performAuxiliarySwap,
  resolvePlayerInertiaProfile,
} from '../../systems';
import { OrionState } from '../../types';
import { OUTLINED_TEXT } from './HudSkillDeck';

/**
 * Props for `HudDefenseBars`.
 * Supports both Full Tactical and Compact Retro React HUD modes.
 */
export interface HudDefenseBarsProps {
  state: OrionState;
  onOpenPilotModal: () => void;
  compactRetro?: boolean;
  devMode?: boolean;
}

/**
 * Renders the top cockpit telemetry bar (Three Defense Layers on the left, Sector & Æther Depth Gauge
 * in the center, and Salvage/Light plus `Main Hand (Right)`, `Side Hand (Left)`, and `Aux (Back)` weapon
 * readouts on the right). Supports both Full Tactical and Compact Retro React HUD modes, gates engine
 * testing metadata behind `devMode`, and mutates `state: OrionState` when cycling target lock or swapping `Side ⇄ Aux`.
 */
export const HudDefenseBars: React.FC<HudDefenseBarsProps> = ({
  state,
  onOpenPilotModal,
  compactRetro = false,
  devMode = false,
}) => {
  const [, setBindingsTick] = useState(0);
  useEffect(() => {
    return subscribeControlBindings(() => {
      setBindingsTick((t) => (t + 1) % 1000);
    });
  }, []);
  const lKeyBadge = getActionPrimaryKeyBadge('l');
  // The Three Defense Layers
  const shieldMax = state.shields.maxCapacity || 100;
  const isShieldOverloaded = state.shields.overloaded;

  const armorDur = state.armor.durability;
  const armorMax = state.armor.maxDurability || 80;
  const armorPct = Math.max(0, Math.min(100, (armorDur / armorMax) * 100));

  const frameHP = state.frame.integrity;
  const frameMax = state.frame.maxIntegrity || 200;
  const framePct = Math.max(0, Math.min(100, (frameHP / frameMax) * 100));
  const isFrameCritical = frameHP <= 40;

  const heat = state.heat;
  const maxHeat = state.maxHeat || 100;
  const heatPct = Math.max(0, Math.min(100, (heat / maxHeat) * 100));
  const thermalLockoutTimer = state.thermalLockoutTimer || 0;
  const isThermalLockout = thermalLockoutTimer > 0.01;
  const isHeatCritical = !isThermalLockout && heatPct >= 85;
  const isRunningHot = !isThermalLockout && !isHeatCritical && heatPct >= 60;

  // Generic World & Sector Metadata via worldSystem
  const worldInfo = getRoomWorldInfo(state);
  const isCheatMode = state.room === '-4,0' || Boolean(state.bypassProgressionGates);

  // Active Weapon & Equipment Slots: Main Hand (Right), Side Hand (Left), and Aux (Back)
  const slot1Id = state.equipmentSlots?.slot1 || state.equippedWeapons[0] || 'gladius_boltcaster';
  const slot2Id =
    state.equipmentSlots !== undefined
      ? state.equipmentSlots.slot2
      : state.equippedWeapons[1] || null;
  const slot3Id = state.equipmentSlots?.slot3 || state.equippedWeapons[2] || null;
  const mainGrip = getEffectiveMainGrip(state);

  const activeWeapon = getWeaponDefinition(slot1Id);
  const activeWeaponName = `${getEquipmentDisplayName(slot1Id, state) || activeWeapon?.name || 'Gladius Boltcaster'}${mainGrip === '2h' ? ' (2H)' : ' (1H)'}${devMode ? ` [${slot1Id}]` : ''}`;
  const sideDisplayName = slot2Id
    ? `${
        getWeaponDefinition(slot2Id)
          ? getEquipmentDisplayName(slot2Id, state)
          : getItemDefinition(slot2Id)?.name || getEquipmentDisplayName(slot2Id, state)
      }${mainGrip === '2h' && slot2Id === slot1Id ? ' (2H)' : ''}${devMode ? ` [${slot2Id}]` : ''}`
    : mainGrip === '2h'
      ? '2H Grip'
      : 'Empty';
  const auxDisplayName = slot3Id
    ? `${
        getWeaponDefinition(slot3Id)
          ? getEquipmentDisplayName(slot3Id, state)
          : getItemDefinition(slot3Id)?.name || getEquipmentDisplayName(slot3Id, state)
      }${devMode ? ` [${slot3Id}]` : ''}`
    : 'Empty';

  const isKhopesh = slot1Id === 'khopesh';
  const ammo = state.ammo;
  const maxAmmo = state.maxAmmo || activeWeapon?.shotsPerChain || 9;
  const isReloading = state.isReloading;
  const reloadTimer = state.reloadTimer;
  const lockedEnemy = getLockedTarget(state);
  const cleanRoomTitle = formatOrionLoreLabel(
    getActiveChunkLandmarkLabel(state) || worldInfo.roomTitle,
    devMode
  );

  return (
    <header className="w-full flex items-start justify-between gap-2 pt-5 sm:pt-1 bg-transparent">
      {/* LEFT CLUSTER: Pilot Profile & The Three Defense Layers */}
      <section
        aria-label="Defense Gauges"
        className={`flex flex-col gap-0.5 ${
          compactRetro ? 'w-[116px] sm:w-[132px]' : 'w-[134px] sm:w-[154px]'
        } bg-[#05070a]/80 border border-[#1e293b]/90 px-1.5 py-1 rounded-[1px] shadow-[2px_2px_0_#020617] ${OUTLINED_TEXT}`}
      >
        <div className="flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              onOpenPilotModal();
            }}
            className="pointer-events-auto flex items-center gap-1 text-[9px] sm:text-[10px] tracking-wider text-[#cbd5e1] font-bold hover:text-white cursor-pointer text-left bg-transparent"
          >
            <span className="text-[#38bdf8] uppercase truncate max-w-[74px]">
              {state.pilotName}
            </span>
            <span className="text-[#64748b]">·</span>
            <span className="text-[#fde047] text-[9px] font-extrabold">
              LV.{state.level}
            </span>
          </button>
          {devMode && (
            <span
              title="Developer Mode Active (Press F3 or ` to toggle)"
              className="px-1 py-0.1 rounded-[1px] bg-[#451a03] border border-[#f59e0b]/80 text-[#fde047] text-[9px] font-black tracking-wider"
            >
              DEV
            </span>
          )}
        </div>

        {/* Crisp Retro-Modern Segmented Defense Gauges Stack */}
        <div className="flex flex-col gap-0.5 bg-transparent">
          {/* Layer 1: v2.1.1 Shield (Basic Aether Field with 2E draw & dynamic reboot; Class II Redux renders directly on Energy Bar) */}
          {(() => {
            const isAdvEnergy = state.shields.mode === 'advanced_energy';
            if (isAdvEnergy) return null;
            const basicVal = state.shields.basicValue || shieldMax;
            const isBroken = Boolean(state.shields.basicBroken || isShieldOverloaded);
            const isCharging = false;
            const isStandby = false;
            const cdTimer = state.shields.basicBreakTimer ?? state.shields.overloadTimer ?? 0;
            const basicBreakMax = Math.max(0.5, state.shields.basicBreakDuration || 5.0);
            const basicRebootProgressPct = isBroken
              ? Math.max(0, Math.min(100, ((basicBreakMax - cdTimer) / basicBreakMax) * 100))
              : 100;

            return (
              <div className="flex flex-col">
                <div className="flex justify-between items-center text-[9px] font-bold leading-none">
                  <span className="text-[#38bdf8] tracking-wider">AETH</span>
                  <span
                    className={
                      isBroken
                        ? 'text-[#ef4444] animate-pulse font-black tabular-nums'
                        : 'text-[#7dd3fc] tabular-nums'
                    }
                  >
                    {isBroken
                      ? cdTimer > 0
                        ? `REBOOT ${cdTimer.toFixed(1)}s`
                        : 'BROKEN'
                      : `-${basicVal}${
                          devMode ? ` (2E · ≤${state.shields.basicOverloadLimit || basicVal * 2})` : ''
                        }`}
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 4"
                  preserveAspectRatio="none"
                  className="w-full h-1.5 mt-0.5 overflow-visible"
                >
                  <rect
                    x="0"
                    y="0"
                    width="100"
                    height="4"
                    fill="#090d16"
                    stroke="#020617"
                    strokeWidth="1.2"
                  />
                  <rect
                    x="0"
                    y="0"
                    width={isBroken ? basicRebootProgressPct : 100}
                    height="4"
                    fill={
                      isBroken
                        ? '#ef4444'
                        : isCharging
                          ? '#0ea5e9'
                          : isStandby
                            ? '#64748b'
                            : '#38bdf8'
                    }
                  />
                  <line x1="25" y1="0" x2="25" y2="4" stroke="#020617" strokeWidth="0.8" />
                  <line x1="50" y1="0" x2="50" y2="4" stroke="#020617" strokeWidth="0.8" />
                  <line x1="75" y1="0" x2="75" y2="4" stroke="#020617" strokeWidth="0.8" />
                </svg>
              </div>
            );
          })()}

          {/* Class III Physical Shield Active Guard & Guard Posture Bar (shown when guarding or Posture < 100%) */}
          {(() => {
            const guardVal = state.shields.physicalGuardValue || 0;
            const maxPosture = state.shields.maxGuardPosture || 100;
            const curPosture = state.shields.guardPosture ?? maxPosture;
            const posturePct = Math.max(0, Math.min(100, (curPosture / maxPosture) * 100));
            const isGuarding = Boolean(state.isHoldingBlock || (state.blockTimer || 0) > 0);
            if (guardVal <= 0 || (!isGuarding && curPosture >= maxPosture && !devMode)) {
              return null;
            }
            return (
              <div className="flex flex-col">
                <div className="flex justify-between items-center text-[9px] font-bold leading-none">
                  <span className="text-[#93c5fd] tracking-wider">
                    GRD (-{guardVal})
                  </span>
                  <span className="text-[#bae6fd] tabular-nums">
                    {state.shields.unbreakableGuard
                      ? 'AEGIS ∞'
                      : `${Math.round(curPosture)}/${maxPosture}`}
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 3"
                  preserveAspectRatio="none"
                  className="w-full h-1 mt-0.5 overflow-visible"
                >
                  <rect
                    x="0"
                    y="0"
                    width="100"
                    height="3"
                    fill="#090d16"
                    stroke="#020617"
                    strokeWidth="1.2"
                  />
                  <rect
                    x="0"
                    y="0"
                    width={state.shields.unbreakableGuard ? 100 : posturePct}
                    height="3"
                    fill={isGuarding ? '#60a5fa' : '#38bdf8'}
                  />
                </svg>
              </div>
            );
          })()}

          {/* Layer 2: Armor */}
          <div className="flex flex-col">
            <div className="flex justify-between items-center text-[9px] font-bold leading-none">
              <span className="text-[#fbbf24] tracking-wider">ARM ({state.armor.type[0]})</span>
              {devMode && (
                <span className="text-[#fde68a] tabular-nums">
                  {Math.round(armorDur)}/{armorMax}
                </span>
              )}
            </div>
            <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="w-full h-1.5 mt-0.5 overflow-visible">
              <rect x="0" y="0" width="100" height="4" fill="#090d16" stroke="#020617" strokeWidth="1.2" />
              <rect x="0" y="0" width={armorPct} height="4" fill="#fbbf24" />
              <line x1="25" y1="0" x2="25" y2="4" stroke="#020617" strokeWidth="0.8" />
              <line x1="50" y1="0" x2="50" y2="4" stroke="#020617" strokeWidth="0.8" />
              <line x1="75" y1="0" x2="75" y2="4" stroke="#020617" strokeWidth="0.8" />
            </svg>
          </div>

          {/* Layer 3: Frame Integrity */}
          <div className="flex flex-col">
            <div className="flex justify-between items-center text-[9px] font-bold leading-none">
              <span className={isFrameCritical ? 'text-[#ef4444] animate-pulse font-black tracking-wider' : 'text-[#4ade80] tracking-wider'}>
                FRAME {isFrameCritical ? 'CRIT' : ''}
              </span>
              {devMode && (
                <span className={isFrameCritical ? 'text-[#ef4444] font-black tabular-nums' : 'text-[#86efac] tabular-nums'}>
                  {frameHP}/{frameMax}
                </span>
              )}
            </div>
            <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="w-full h-1.5 mt-0.5 overflow-visible">
              <rect x="0" y="0" width="100" height="4" fill="#090d16" stroke="#020617" strokeWidth="1.2" />
              <rect
                x="0"
                y="0"
                width={framePct}
                height="4"
                fill={isFrameCritical ? '#ef4444' : '#4ade80'}
              />
              <line x1="25" y1="0" x2="25" y2="4" stroke="#020617" strokeWidth="0.8" />
              <line x1="50" y1="0" x2="50" y2="4" stroke="#020617" strokeWidth="0.8" />
              <line x1="75" y1="0" x2="75" y2="4" stroke="#020617" strokeWidth="0.8" />
            </svg>
          </div>

          {/* v2.1 Reactor Energy Bus: Stored Energy, Discrete Pulse Cycle Tick, Negative Net E/s Alert & 0E Trip Badge */}
          {(() => {
            const energy = state.energy ?? 100;
            const maxEnergy = Math.max(1, state.maxEnergy || 100);
            const energyPct = Math.max(0, Math.min(100, (energy / maxEnergy) * 100));
            const rSys = state.reactorSystem;
            const cycleInterval = Math.max(0.1, rSys?.cycleIntervalSec || 1.2);
            const cycleTimer = Math.max(0, Math.min(cycleInterval, rSys?.cycleTimer || 0));
            const pulsePct = Math.max(0, Math.min(100, (cycleTimer / cycleInterval) * 100));
            const netBalance = rSys?.netEnergyBalancePerSec ?? 0;
            const isNegativeNet = netBalance < -0.05;
            const tripTimer = rSys?.powerTripTimer || 0;
            const isTripped = tripTimer > 0.01;
            const isLowEnergy = !isTripped && energyPct < 20;
            const isAdvEnergy = state.shields.mode === 'advanced_energy';
            const isAdvBroken =
              isAdvEnergy && (isShieldOverloaded || state.shields.energyPhase === 'cooldown');
            const advCdTimer = Math.max(
              0,
              state.shields.cooldownTimer ?? state.shields.overloadTimer ?? 0
            );
            const advRatio = state.shields.absorptionRatio ?? 0.95;

            return (
              <div className="flex flex-col">
                <div className="flex justify-between items-center gap-1 text-[9px] font-bold leading-none">
                  <div className="flex items-center gap-1 min-w-0">
                    <span
                      className={
                        isTripped
                          ? 'text-[#ef4444] animate-pulse font-black tracking-wider'
                          : isLowEnergy
                            ? 'text-[#f59e0b] animate-pulse font-black tracking-wider'
                            : isNegativeNet
                              ? 'text-[#fb923c] tracking-wider'
                              : 'text-[#a855f7] tracking-wider'
                      }
                    >
                      {isTripped
                        ? `0E TRIP ${tripTimer.toFixed(2)}s`
                        : isLowEnergy
                          ? 'LOW ENR'
                          : isNegativeNet
                            ? `ENR (${netBalance.toFixed(1)}/s)`
                            : 'ENR'}
                    </span>
                    {isAdvEnergy && (
                      <span
                        title={
                          isAdvBroken
                            ? `Class II Energy Shield broken (${advCdTimer.toFixed(1)}s Break CD remaining)`
                            : `Class II Energy Shield active — drains ${advRatio.toFixed(2)}× Reactor Energy per incoming damage`
                        }
                        className={
                          isAdvBroken
                            ? 'px-1 py-[1px] rounded-[1px] border border-[#ef4444]/80 bg-[#450a0a]/90 text-[#fca5a5] text-[9px] font-black leading-none tracking-wider animate-pulse tabular-nums'
                            : 'px-1 py-[1px] rounded-[1px] border border-[#38bdf8]/75 bg-[#082f49]/90 text-[#7dd3fc] text-[9px] font-bold leading-none tracking-wider tabular-nums'
                        }
                      >
                        {isAdvBroken
                          ? `ESHD BRK ${advCdTimer.toFixed(1)}s`
                          : `ESHD ${advRatio.toFixed(2)}×`}
                      </span>
                    )}
                  </div>
                  <span
                    className={
                      isTripped
                        ? 'text-[#ef4444] font-black tabular-nums'
                        : isLowEnergy
                          ? 'text-[#fde68a] font-black tabular-nums'
                          : isNegativeNet
                            ? 'text-[#fdba74] tabular-nums'
                            : 'text-[#e9d5ff] tabular-nums'
                    }
                  >
                    {Math.round(energy)}/{maxEnergy}
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 5"
                  preserveAspectRatio="none"
                  className="w-full h-1.5 mt-0.5 overflow-visible"
                >
                  <rect
                    x="0"
                    y="0"
                    width="100"
                    height="3.5"
                    fill="#090d16"
                    stroke="#020617"
                    strokeWidth="1.2"
                  />
                  <rect
                    x="0"
                    y="0"
                    width={isTripped ? 100 : energyPct}
                    height="3.5"
                    fill={
                      isTripped
                        ? '#ef4444'
                        : isLowEnergy
                          ? '#f59e0b'
                          : isNegativeNet
                            ? '#f97316'
                            : '#a855f7'
                    }
                  />
                  {/* Discrete reactor pulse tick progress bar along bottom edge */}
                  <rect
                    x="0"
                    y="3.8"
                    width={isTripped ? 0 : pulsePct}
                    height="1.2"
                    fill="#38bdf8"
                  />
                  <line x1="25" y1="0" x2="25" y2="3.5" stroke="#020617" strokeWidth="0.8" />
                  <line x1="50" y1="0" x2="50" y2="3.5" stroke="#020617" strokeWidth="0.8" />
                  <line x1="75" y1="0" x2="75" y2="3.5" stroke="#020617" strokeWidth="0.8" />
                </svg>
              </div>
            );
          })()}

          {/* Reactor Heat Gauge */}
          <div className="flex flex-col">
            <div className="flex justify-between items-center text-[9px] font-bold leading-none">
              <span
                className={
                  isThermalLockout
                    ? 'text-[#ef4444] animate-pulse font-black tracking-wider'
                    : isHeatCritical
                      ? 'text-[#fb923c] animate-pulse font-black tracking-wider'
                      : isRunningHot
                        ? 'text-[#f59e0b] font-bold tracking-wider'
                        : 'text-[#f97316] tracking-wider'
                }
              >
                {isThermalLockout
                  ? `LOCKOUT ${thermalLockoutTimer.toFixed(1)}s`
                  : isHeatCritical
                    ? 'HEAT CRIT'
                    : isRunningHot
                      ? 'HEAT HOT'
                      : 'HEAT'}
              </span>
              <span
                className={
                  isThermalLockout
                    ? 'text-[#ef4444] font-black tabular-nums'
                    : isHeatCritical || isRunningHot
                      ? 'text-[#fde68a] font-bold tabular-nums'
                      : 'text-[#fdba74] tabular-nums'
                }
              >
                {Math.round(heat)}/{maxHeat}
              </span>
            </div>
            <svg
              viewBox="0 0 100 3"
              preserveAspectRatio="none"
              className="w-full h-1 mt-0.5 overflow-visible"
            >
              <rect
                x="0"
                y="0"
                width="100"
                height="3"
                fill="#090d16"
                stroke="#020617"
                strokeWidth="1.2"
              />
              <rect
                x="0"
                y="0"
                width={heatPct}
                height="3"
                fill={
                  isThermalLockout
                    ? '#ef4444'
                    : isHeatCritical
                      ? '#f97316'
                      : isRunningHot
                        ? '#f59e0b'
                        : '#fb923c'
                }
              />
              {/* 35% Thermal Lockout vent threshold tick & 60% Running Hot warning tick */}
              <line x1="35" y1="0" x2="35" y2="3" stroke="#020617" strokeWidth="0.9" />
              <line x1="60" y1="0" x2="60" y2="3" stroke="#020617" strokeWidth="0.9" />
            </svg>
          </div>

          {/* Conditional HUD Inertia Telemetry (rendered when Inertial Gyro-Telemetry Mod is equipped or Dev Mode is on) */}
          {(hasInertialTelemetryModEquipped(state) || devMode) &&
            (() => {
              const iProf = resolvePlayerInertiaProfile(state);
              const muPct = Math.round((state.currentMu || 0) * 100);
              const mEff = Math.round(state.effectiveWeight || iProf.totalBaseWeight);
              const hasRecentOutcome =
                (state.lastInertiaOutcomeTimer || 0) > 0 && state.lastInertiaOutcome;
              const outInfo = hasRecentOutcome
                ? // Safe: `hasRecentOutcome` checks `Boolean(state.lastInertiaOutcome)` on the line above
                  formatInertiaOutcomeLabel(state.lastInertiaOutcome!)
                : null;
              return (
                <div className="mt-0.5 pt-0.5 border-t border-[#1e293b]/70 flex flex-col gap-0.2 text-[9px] font-bold leading-tight">
                  <div className="flex justify-between items-center text-[#7dd3fc]">
                    <span>
                      m_eff {mEff} {muPct >= 55 ? `⚡CHG ${muPct}%` : `(${muPct}% μ)`}
                    </span>
                    <span className="text-[#4ade80]">
                      S:{iProf.stability} (≤{iProf.shrugOffDeadbandDv})
                    </span>
                  </div>
                  {outInfo ? (
                    <div className="flex justify-between items-center text-[#fbbf24]">
                      <span>IMP: {outInfo.label}</span>
                      <span>
                        Δv:{Math.round(state.lastImpactDv || 0)}→
                        {Math.round(state.lastImpactDvEff || 0)}
                      </span>
                    </div>
                  ) : (state.recoilRestrictionTimer || 0) > 0 ? (
                    <div className="text-[#c084fc]">
                      RECOIL DAMPING ({Math.round((state.recoilSpeedMult ?? 1) * 100)}% SPD)
                    </div>
                  ) : null}
                </div>
              );
            })()}
        </div>
      </section>

      {/* CENTER CLUSTER: Room Title & Optional Developer Mode Telemetry (No Coordinates on HUD) */}
      <section
        aria-label="Sector Info & Æther Gauge"
        className={`flex flex-col items-center gap-0.5 bg-transparent ${OUTLINED_TEXT}`}
      >
        <div className="px-2 py-0.5 bg-[#05070a]/80 border border-[#1e293b]/90 rounded-[1px] shadow-[2px_2px_0_#020617] text-[9px] sm:text-[10px] text-[#e2e8f0] tracking-wider uppercase font-bold flex items-center gap-1">
          <span>{cleanRoomTitle}</span>
          {devMode && isCheatMode && (
            <>
              <span className="text-[#64748b]">·</span>
              <span className="text-[#fbbf24]">
                {worldInfo.nodeType.toUpperCase()}
              </span>
            </>
          )}
        </div>

        {/* Æther Fog Depth Gauge, Path Status & Lantern Status (Gated behind Developer Mode) */}
        {devMode &&
          (() => {
            if (isChunkedExpanseRoom(state.room)) {
              const fog = computeChunkFogMetrics(state);
              const isSetPath = fog.distFromSetPath === 0;
              const isOpenWilds = !isSetPath && fog.fogIntensity === 0;
              const fogPct = Math.round(fog.fogIntensity * 100);

              return (
                <div className="flex flex-wrap items-center justify-center gap-1 text-[9px] tracking-tighter font-bold bg-transparent">
                  <span
                    className={`px-1 rounded-[1px] border bg-[#05070a]/80 ${
                      isSetPath
                        ? 'text-[#4ade80] border-[#4ade80]/85 font-black'
                        : isOpenWilds
                          ? 'text-[#86efac] border-[#22c55e]/75 font-black'
                          : fog.isSoftCapAbyss
                            ? 'text-[#f43f5e] border-[#f43f5e]/85 font-black animate-pulse'
                            : 'text-[#c084fc] border-[#c084fc]/85 font-black'
                    }`}
                  >
                    {isSetPath
                      ? 'SET PATH · SAFE'
                      : isOpenWilds
                        ? 'WILDS · CLEAR'
                        : fog.isSoftCapAbyss
                          ? `ABYSS FOG · DEPTH ${fog.outerFogDepth} (SAFE ≤${fog.safeDepth})`
                          : `OUTER FOG · DEPTH ${fog.outerFogDepth}/${fog.safeDepth}`}
                  </span>
                  {fog.fogIntensity > 0 && (
                    <span
                      className={`px-1 rounded-[1px] border bg-[#05070a]/80 ${
                        fog.isSoftCapAbyss
                          ? 'border-[#f43f5e]/80 text-[#fda4af]'
                          : 'border-[#38bdf8]/75 text-[#7dd3fc]'
                      }`}
                    >
                      FOG {fogPct}% · LOOT ×{fog.lootMultiplier}
                    </span>
                  )}
                  {fog.isLanternLit && (
                    <span className="px-1 rounded-[1px] border border-[#22d3ee]/85 bg-[#05070a]/80 text-[#67e8f9] font-black">
                      LANTERN LIT
                    </span>
                  )}
                  {fog.hasDeepDungeon && (
                    <span
                      className={`px-1 rounded-[1px] border bg-[#05070a]/80 font-black ${
                        fog.isDeepDungeonCleared
                          ? 'border-[#4ade80]/85 text-[#86efac]'
                          : 'border-[#fbbf24]/85 text-[#fde047]'
                      }`}
                    >
                      {fog.isDeepDungeonCleared
                        ? 'RUIN SANCTUM CLEARED'
                        : 'SUNKEN RUIN SANCTUM'}
                    </span>
                  )}
                </div>
              );
            }

            const curStage = worldInfo.loopStage || 0;
            const curDepth = worldInfo.loopDepth || 0;
            const maxDepth = Math.max(2, worldInfo.loopMaxDepth || (state.level || 1) + 1);
            const inLoop = worldInfo.nodeType === 'loop' || curDepth > 0;

            const depthSteps: Array<{ label: string; depth: number }> = [
              { label: 'SAFE', depth: 0 },
              ...Array.from({ length: maxDepth }, (_, idx) => ({
                label: String(idx + 1),
                depth: idx + 1,
              })),
            ];

            return (
              <div className="flex items-center gap-0.5 text-[9px] tracking-tighter font-bold bg-[#05070a]/80 px-1 py-0.5 rounded-[1px] border border-[#1e293b]/80">
                {depthSteps.map((step, i) => {
                  const isActiveStep = inLoop
                    ? curDepth === step.depth
                    : step.depth === 0;
                  const activeColor =
                    step.depth >= maxDepth
                      ? 'text-[#f43f5e] border-[#f43f5e]/85'
                      : step.depth >= 2
                        ? 'text-[#c084fc] border-[#c084fc]/85'
                        : step.depth === 1
                          ? 'text-[#22d3ee] border-[#22d3ee]/85'
                          : 'text-[#4ade80] border-[#4ade80]/80';

                  return (
                    <React.Fragment key={step.depth}>
                      <span
                        className={`px-1 rounded-[1px] border ${
                          isActiveStep
                            ? `${activeColor} font-black`
                            : 'border-transparent text-[#64748b]'
                        }`}
                      >
                        {step.label}
                      </span>
                      {i < depthSteps.length - 1 && (
                        <span className="text-[#475569]">·</span>
                      )}
                    </React.Fragment>
                  );
                })}
                {inLoop && (
                  <span
                    className={`ml-0.5 px-1 rounded-[1px] border ${
                      curDepth >= maxDepth
                        ? 'border-[#f43f5e]/80 text-[#fda4af]'
                        : 'border-[#a855f7]/60 text-[#d8b4fe]'
                    }`}
                  >
                    {curDepth >= maxDepth
                      ? worldInfo.hasFogBoss
                        ? 'MAX·BOSS'
                        : `MAX·1/${maxDepth}`
                      : `RM ${Math.max(1, curStage)}/${curDepth}`}
                  </span>
                )}
              </div>
            );
          })()}

        {lockedEnemy && (
          <button
            type="button"
            onClick={() => cycleTargetLock(state)}
            className="pointer-events-auto mt-0.5 px-1.5 py-0.5 bg-[#05070a]/85 border border-[#38bdf8]/80 rounded-[1px] shadow-[1px_1px_0_#020617] text-[9px] text-[#7dd3fc] font-bold tracking-wider uppercase flex items-center gap-1 cursor-pointer"
          >
            <span className="text-[#fbbf24]">◎</span>
            <span>
              {lockedEnemy.name || lockedEnemy.type}
              {devMode ? ` (${lockedEnemy.frame.integrity} HP)` : ''}
            </span>
          </button>
        )}
      </section>

      {/* RIGHT CLUSTER: Munitions, Salvage & 3-Slot Weapon Readout (Main [R], Side [L], Aux [Back]) */}
      <section
        aria-label="Munitions & Salvage"
        className={`flex flex-col items-end gap-0.5 ${
          compactRetro ? 'max-w-[132px]' : 'max-w-[162px]'
        } bg-[#05070a]/80 border border-[#1e293b]/90 px-1.5 py-1 rounded-[1px] shadow-[2px_2px_0_#020617] ${OUTLINED_TEXT}`}
      >
        {/* Salvage Scrap, Gemstone Counter & Dev-Mode Player Light Stat */}
        <div className="flex items-center gap-1 text-[9px] font-bold bg-transparent tabular-nums">
          <span className="text-[#fef08a]">⚙ {state.salvageScrap}</span>
          <span className="text-[#475569]">·</span>
          <span className="text-[#7dd3fc]">
            ◆ {GEMSTONE_CATALOG.reduce((sum, g) => sum + getInventoryGemCount(state, g.id), 0)}
          </span>
          {devMode && (
            <>
              <span className="text-[#475569]">·</span>
              <span
                className="text-[#fde047]"
                title="Light Stat (Base 5 tiles; modified by feats, items, hardware, skills, and spells)"
              >
                ☀{computeEffectivePlayerLightTiles(state)}
              </span>
            </>
          )}
        </div>

        {/* Main Hand (Right), Side Hand (Left), and Aux (Back) Readouts + Segmented Ammo Pips */}
        {(() => {
          const isAuxActive = Boolean(state.equipmentSlots?.auxActive && slot3Id);
          const isMainActive = Boolean(slot1Id);
          const isSideActive = Boolean(slot2Id && mainGrip !== '2h' && !isAuxActive);
          const isActingNow =
            state.skillTellTimer > 0 || state.skillActionTimer > 0 || Boolean(state.isChargingBow);
          const activeSlot = state.activeSkillSlot;
          const isGuardingNow = Boolean(state.isHoldingBlock || (state.blockTimer || 0) > 0);
          const isMainFiring =
            isMainActive &&
            isActingNow &&
            (activeSlot === null || activeSlot <= 2 || mainGrip === '2h');
          const isSideFiring =
            isSideActive &&
            (isGuardingNow || (isActingNow && activeSlot !== null && activeSlot >= 3));
          const isAuxFiring =
            isAuxActive && isActingNow && activeSlot !== null && activeSlot >= 3;

          return (
            <div className="flex flex-col items-end bg-transparent w-full gap-0.5">
              {/* 1. MAIN HAND (RIGHT) */}
              <div
                title={`Active Main Hand (${mainGrip === '2h' ? '2-Handed Grip' : '1-Handed Grip'})`}
                className={`w-full flex items-center justify-between gap-1 px-1 py-0.5 rounded-[1px] border text-[9px] font-bold leading-none transition-all ${
                  isMainFiring
                    ? 'bg-[#422006]/95 border-[#fde047] border-l-2 border-l-[#fef08a] text-[#ffffff] shadow-[0_0_8px_rgba(253,224,71,0.55)]'
                    : isMainActive
                      ? 'bg-[#1c1917]/92 border-[#facc15]/80 border-l-2 border-l-[#fde047] text-[#fef9c3] shadow-[0_0_5px_rgba(250,204,21,0.28)]'
                      : 'bg-[#05070a]/55 border-[#1e293b]/70 text-[#64748b] opacity-70'
                }`}
              >
                <span className="flex items-center gap-0.5 shrink-0">
                  <span className="text-[#fde047]">▸</span>
                  {!compactRetro && <span className="text-[#fde047]">R·MAIN</span>}
                </span>
                <span className="truncate text-right">{activeWeaponName}</span>
              </div>

              {!compactRetro && (
                <>
                  {/* 2. SIDE HAND (LEFT) */}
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
                    title={`Side Hand (Left) · ${isSideActive ? 'ACTIVE' : mainGrip === '2h' ? 'LOCKED (2H GRIP)' : 'STOWED'} · Click or Hold [L · ${lKeyBadge}] to swap Side ⇄ Aux`}
                    className={`pointer-events-auto w-full flex items-center justify-between gap-1 px-1 py-0.5 rounded-[1px] border text-[9px] font-bold leading-none cursor-pointer transition-all ${
                      isSideFiring
                        ? 'bg-[#0c4a6e]/95 border-[#7dd3fc] border-l-2 border-l-[#e0f2fe] text-[#ffffff] shadow-[0_0_8px_rgba(56,189,248,0.6)]'
                        : isSideActive
                          ? 'bg-[#082f49]/85 border-[#38bdf8]/80 border-l-2 border-l-[#38bdf8] text-[#e0f2fe] shadow-[0_0_5px_rgba(56,189,248,0.28)] hover:border-[#7dd3fc]'
                          : 'bg-[#05070a]/55 border-[#1e293b]/70 text-[#64748b] opacity-65 hover:opacity-90 hover:border-[#475569]'
                    }`}
                  >
                    <span className="flex items-center gap-0.5 shrink-0">
                      <span className={isSideActive ? 'text-[#38bdf8]' : 'text-[#475569]'}>
                        {isSideActive ? '▸' : '·'}
                      </span>
                      <span className={isSideActive ? 'text-[#7dd3fc]' : 'text-[#64748b]'}>
                        L·SIDE
                      </span>
                    </span>
                    <span className="truncate text-right">{sideDisplayName}</span>
                  </button>

                  {/* 3. AUXILIARY (BACK) */}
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
                    title={`Auxiliary (Back) · ${isAuxActive ? 'ACTIVE' : 'STOWED'} · Click or Hold [L · ${lKeyBadge}] to swap Side ⇄ Aux`}
                    className={`pointer-events-auto w-full flex items-center justify-between gap-1 px-1 py-0.5 rounded-[1px] border text-[9px] font-bold leading-none cursor-pointer transition-all ${
                      isAuxFiring
                        ? 'bg-[#581c87]/95 border-[#e879f9] border-l-2 border-l-[#fae8ff] text-[#ffffff] shadow-[0_0_8px_rgba(192,132,252,0.6)]'
                        : isAuxActive
                          ? 'bg-[#2e1065]/85 border-[#c084fc]/85 border-l-2 border-l-[#c084fc] text-[#f3e8ff] shadow-[0_0_5px_rgba(192,132,252,0.32)] hover:border-[#e879f9]'
                          : 'bg-[#05070a]/55 border-[#1e293b]/70 text-[#64748b] opacity-65 hover:opacity-90 hover:border-[#475569]'
                    }`}
                  >
                    <span className="flex items-center gap-0.5 shrink-0">
                      <span className={isAuxActive ? 'text-[#c084fc]' : 'text-[#475569]'}>
                        {isAuxActive ? '▸' : '·'}
                      </span>
                      <span className={isAuxActive ? 'text-[#d8b4fe]' : 'text-[#64748b]'}>
                        B·AUX
                      </span>
                    </span>
                    <span className="truncate text-right">{auxDisplayName}</span>
                  </button>
                </>
              )}

              {isReloading ? (
                <div className="text-[9px] text-[#f59e0b] font-black tracking-wider animate-pulse mt-0.5">
                  {isKhopesh ? 'STANCE' : 'RELOAD'} {reloadTimer.toFixed(1)}s
                </div>
              ) : (
                <div className="flex items-center gap-0.5 mt-0.5">
                  {Array.from({ length: maxAmmo }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-[1px] border transition-colors ${
                        isKhopesh ? 'w-2.5' : 'w-1.5'
                      } ${
                        i < ammo
                          ? isKhopesh
                            ? 'bg-[#e879f9] border-[#020617]'
                            : 'bg-[#38bdf8] border-[#020617]'
                          : 'bg-[#090d16] border-[#475569]/80'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </section>
    </header>
  );
};
