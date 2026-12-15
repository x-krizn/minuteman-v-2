/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  BALMUNG_OVERDRIVE_CODEX_STANCE,
  CONSTELLATION_DISCIPLINE_ARMS,
  evaluateDualWieldLoadoutState,
  FEAT_TIER_MAX_SLOTS,
  formatDualWieldRequirementLabel,
  GEMSTONE_REGISTRY,
  getEquippedFeatCountByTier,
  getInventoryGemCount,
  GRANDMASTER_BY_SPECIALIST_FEAT_ID,
  PILOT_SKILL_DEFINITIONS,
  SPECIALIST_STANCE_LIST,
  TWIN_SOUL_CODEX_STANCE,
} from '../../database/progression';
import {
  FrameFeatDefinition,
  GemId,
  OrionState,
  PilotSkillId,
} from '../../types';
import { ORION_HEX_BLUEPRINT_BASE64 } from '../hud/titleMenuAssets';
import { EnrichedFeatNode, FeatPrerequisiteGraph } from './featGraphModel';
import { SpriteCanvasIcon } from './SatchelCanvases';

/**
 * Props for `FeatPilotSkillsView`, the dedicated Left Rail sub-view for Pilot Disciplines,
 * gemstone funding, Emergent Meta-Class, Build Resonance, and Hex Blueprint reference.
 */
export interface FeatPilotSkillsViewProps {
  state: OrionState;
  devMode: boolean;
  isCheatMode: boolean;
  progressionUnlocked: boolean;
  skillsMap: Record<PilotSkillId, { level: number }>;
  metaClassTitle: string;
  effectiveLoad: string;
  effectiveLightTiles: number;
  equippedCount: number;
  maxFeatsForLevel: number;
  tierVUsed: number;
  tierVCap: number;
  featMods: {
    damageMult: number;
    heatGenMult: number;
    shieldCapDelta: number;
    armorDurabilityDelta: number;
    moveSpeedMult: number;
    cooldownMult: number;
  };
  onFundSkillWithGem: (skillId: PilotSkillId, gemId: GemId) => void;
  onAdjustCheatLevel: (delta: number) => void;
  onAdjustCheatSkillLevel: (skillId: PilotSkillId, delta: number) => void;
}

/**
 * Dedicated Pilot Skills workspace keeping gem-based discipline leveling and build telemetry
 * cleanly separated from the Feat Tree Navigator.
 */
export const FeatPilotSkillsView: React.FC<FeatPilotSkillsViewProps> = ({
  state,
  devMode,
  isCheatMode,
  progressionUnlocked,
  skillsMap,
  metaClassTitle,
  effectiveLoad,
  effectiveLightTiles,
  equippedCount,
  maxFeatsForLevel,
  tierVUsed,
  tierVCap,
  featMods,
  onFundSkillWithGem,
  onAdjustCheatLevel,
  onAdjustCheatSkillLevel,
}) => {
  const [showBlueprint, setShowBlueprint] = useState(false);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-4">
      {/* Header & Build Summary */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#1e293b]">
        <div className="space-y-1.5 flex-1 min-w-[220px]">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-[14px] font-bold text-[#f8fafc]">
              Pilot Disciplines &amp; Feat Tiers
            </h2>
            <span className="px-2 py-0.5 rounded-xs bg-[#201336] border border-[#c084fc]/60 text-[10.5px] font-mono font-bold text-[#fde047] tabular-nums">
              CLVL {state.level}/20
            </span>
          </div>
          <div className="text-[11px] text-[#94a3b8] tabular-nums">
            Emergent Class:{' '}
            <span className="text-[#fde047] font-semibold">{metaClassTitle}</span>
            {' · '}Feats{' '}
            <span className="text-[#38bdf8] font-semibold">
              {equippedCount}/{maxFeatsForLevel}
            </span>
            {' · '}Tier V Apex{' '}
            <span className="text-[#c084fc] font-semibold">
              {tierVUsed}/{tierVCap}
            </span>
            {' · '}Load Bracket{' '}
            <span className="text-[#4ade80] font-semibold uppercase">
              {effectiveLoad}
            </span>
            {devMode ? ` · Light ${effectiveLightTiles}T` : ''}
          </div>
          <div className="text-[10px] text-[#94a3b8] max-w-xl">
            Character Level equals your active socketed Feats (1–20). Spend Gemstones on Pilot Disciplines below to unlock Feat Tiers I–V (Lv 2 / 5 / 9 / 14 / 18), then socket Feats to advance your level.
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isCheatMode && (
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xs bg-amber-950/40 border border-amber-500/40 text-[11px] text-amber-200 font-mono tabular-nums">
              <span>CLVL {state.level}</span>
              <button
                type="button"
                onClick={() => onAdjustCheatLevel(-1)}
                className="px-1.5 py-0.5 bg-amber-950/70 border border-amber-500/50 rounded-xs cursor-pointer hover:bg-amber-900/70"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => onAdjustCheatLevel(1)}
                className="px-1.5 py-0.5 bg-amber-950/70 border border-amber-500/50 rounded-xs cursor-pointer hover:bg-amber-900/70"
              >
                +
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setShowBlueprint((v) => !v);
            }}
            className="px-2.5 py-1 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[11px] font-semibold text-[#e2e8f0] cursor-pointer whitespace-nowrap"
          >
            {showBlueprint ? 'Back to Disciplines' : 'Hex Blueprint'}
          </button>
        </div>
      </div>

      {!progressionUnlocked && (
        <div className="px-3 py-2 rounded-xs bg-amber-950/40 border border-amber-500/50 text-[11px] text-amber-200 font-semibold">
          Character level is locked at Lv.1 until you reach your first Campfire Hearth.
        </div>
      )}

      {showBlueprint ? (
        <div className="flex flex-col items-center justify-center p-3 bg-[#080d16] border border-[#1e293b] rounded-sm">
          <img
            src={ORION_HEX_BLUEPRINT_BASE64}
            alt="6-Sector Hexagonal Feat Grid Blueprint"
            referrerPolicy="no-referrer"
            className="max-h-[420px] max-w-full object-contain rounded border border-[#1e293b] bg-white/95 p-1"
          />
        </div>
      ) : (
        <>
          {/* 6 Discipline Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {PILOT_SKILL_DEFINITIONS.map((skill) => {
              const currentLv = skillsMap[skill.id]?.level || 1;
              const armMeta = CONSTELLATION_DISCIPLINE_ARMS.find(
                (a) => a.skillId === skill.id
              );
              const pct = Math.min(100, Math.round((currentLv / 20) * 100));

              return (
                <div
                  key={skill.id}
                  className="p-3 rounded-sm bg-[#0a101b] border border-[#1e293b] flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div
                          className="text-[12px] font-bold"
                          style={{ color: armMeta?.color || '#38bdf8' }}
                        >
                          {skill.id}
                        </div>
                        <div className="text-[10px] text-[#94a3b8]">
                          {armMeta?.umbrella} · {armMeta?.shortLabel}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 font-mono tabular-nums text-[12px] font-bold text-[#f8fafc]">
                        <span>Lv {currentLv}/20</span>
                        {isCheatMode && (
                          <span className="ml-1 inline-flex gap-0.5 text-[10px]">
                            <button
                              type="button"
                              onClick={() =>
                                onAdjustCheatSkillLevel(skill.id, -1)
                              }
                              className="px-1.5 py-0.5 bg-amber-950/60 border border-amber-500/40 text-amber-200 rounded-xs cursor-pointer"
                            >
                              −
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onAdjustCheatSkillLevel(skill.id, 1)
                              }
                              className="px-1.5 py-0.5 bg-amber-950/60 border border-amber-500/40 text-amber-200 rounded-xs cursor-pointer"
                            >
                              +
                            </button>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Subtle Progress Track */}
                    <div className="h-1.5 w-full rounded-full bg-[#1e293b] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-150"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: armMeta?.color || '#38bdf8',
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-[#1e293b]/80">
                    <span className="text-[10px] text-[#94a3b8]">Fund +1 Lv</span>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {skill.fundingGems.map((gemId) => {
                        const gDef = GEMSTONE_REGISTRY[gemId];
                        const have = getInventoryGemCount(state, gemId);
                        const canSpend =
                          progressionUnlocked && currentLv < 20 && have > 0;
                        return (
                          <button
                            key={`${skill.id}-fund-${gemId}`}
                            type="button"
                            disabled={!canSpend}
                            onClick={() => onFundSkillWithGem(skill.id, gemId)}
                            className={`px-2 py-1 rounded-xs text-[10px] font-bold inline-flex items-center gap-1 border tabular-nums ${
                              canSpend
                                ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200 hover:bg-emerald-900/70 cursor-pointer'
                                : 'bg-[#080d16] border-[#1e293b] text-[#475569] cursor-not-allowed'
                            }`}
                          >
                            {gDef?.iconBase64 && (
                              <SpriteCanvasIcon
                                base64={gDef.iconBase64}
                                sizeClass="w-3 h-3"
                              />
                            )}
                            {gDef?.name || gemId} ({have})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Build Resonance Telemetry */}
          <div className="p-3 rounded-sm bg-[#080d16] border border-[#1e293b] space-y-2">
            <div className="text-[11px] font-bold text-[#e2e8f0]">
              Active Build Resonance Modifiers
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-[11px] font-mono tabular-nums">
              <div className="px-2.5 py-1.5 bg-[#05080f] border border-[#1e293b] rounded-xs">
                <div className="text-[10px] text-[#64748b]">Damage</div>
                <div className="text-[#f8fafc] font-bold">
                  {(featMods.damageMult * 100).toFixed(0)}%
                </div>
              </div>
              <div className="px-2.5 py-1.5 bg-[#05080f] border border-[#1e293b] rounded-xs">
                <div className="text-[10px] text-[#64748b]">Heat Gen</div>
                <div className="text-[#f8fafc] font-bold">
                  {(featMods.heatGenMult * 100).toFixed(0)}%
                </div>
              </div>
              <div className="px-2.5 py-1.5 bg-[#05080f] border border-[#1e293b] rounded-xs">
                <div className="text-[10px] text-[#64748b]">Shield Cap</div>
                <div className="text-[#f8fafc] font-bold">
                  {featMods.shieldCapDelta >= 0
                    ? `+${featMods.shieldCapDelta}`
                    : featMods.shieldCapDelta}
                </div>
              </div>
              <div className="px-2.5 py-1.5 bg-[#05080f] border border-[#1e293b] rounded-xs">
                <div className="text-[10px] text-[#64748b]">Armor Dur</div>
                <div className="text-[#f8fafc] font-bold">
                  {featMods.armorDurabilityDelta >= 0
                    ? `+${featMods.armorDurabilityDelta}`
                    : featMods.armorDurabilityDelta}
                </div>
              </div>
              <div className="px-2.5 py-1.5 bg-[#05080f] border border-[#1e293b] rounded-xs">
                <div className="text-[10px] text-[#64748b]">Move Speed</div>
                <div className="text-[#f8fafc] font-bold">
                  {(featMods.moveSpeedMult * 100).toFixed(0)}%
                </div>
              </div>
              <div className="px-2.5 py-1.5 bg-[#05080f] border border-[#1e293b] rounded-xs">
                <div className="text-[10px] text-[#64748b]">Cooldown</div>
                <div className="text-[#f8fafc] font-bold">
                  {(featMods.cooldownMult * 100).toFixed(0)}%
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

/**
 * Props for `FeatActiveCodexView`, the dedicated Left Rail sub-view for Rule P-11 Martial Codex
 * doctrine activation, paired Tier V Grandmaster status, and Legendary overrides.
 */
export interface FeatActiveCodexViewProps {
  isCheatMode: boolean;
  normalizedEquippedFeats: string[];
  eligibleStanceFeatIds: Set<string>;
  activeStanceEval: {
    active: boolean;
    stance?: {
      featId: string;
      stanceName: string;
      shortTag: string;
      requiredEquipmentLabel: string;
    } | null;
    activeGrandmaster?: {
      featId: string;
      nodeCode: string;
      name: string;
      effectSummary: string;
    } | null;
  };
  onSelectStance: (featIdOrBase: string) => void;
  onInspectInTree: (featId: string) => void;
}

/**
 * Dedicated Active Martial Codex (`Rule P-11`) selector sub-view, freeing the main Feat Index
 * from multi-row stance dropdowns.
 */
export const FeatActiveCodexView: React.FC<FeatActiveCodexViewProps> = ({
  isCheatMode,
  normalizedEquippedFeats,
  eligibleStanceFeatIds,
  activeStanceEval,
  onSelectStance,
  onInspectInTree,
}) => {
  const [disciplineFilter, setDisciplineFilter] = useState<'ALL' | PilotSkillId>(
    'ALL'
  );

  const activeFeatId =
    activeStanceEval.active && activeStanceEval.stance
      ? activeStanceEval.stance.featId
      : 'base';

  const filteredList = SPECIALIST_STANCE_LIST.filter(
    (st) => disciplineFilter === 'ALL' || st.skillId === disciplineFilter
  );

  const readyStances = filteredList.filter((st) =>
    eligibleStanceFeatIds.has(st.featId)
  );
  const dormantStances = filteredList.filter(
    (st) =>
      normalizedEquippedFeats.includes(st.featId) &&
      !eligibleStanceFeatIds.has(st.featId)
  );
  const catalogStances = filteredList.filter(
    (st) => !normalizedEquippedFeats.includes(st.featId)
  );

  const renderStanceCard = (
    stance: (typeof SPECIALIST_STANCE_LIST)[number],
    statusMode: 'ready' | 'dormant' | 'catalog'
  ) => {
    const isActive = activeFeatId === stance.featId;
    const pairedGm = GRANDMASTER_BY_SPECIALIST_FEAT_ID[stance.featId];
    const isGmEquipped = Boolean(
      pairedGm && normalizedEquippedFeats.includes(pairedGm.featId)
    );

    return (
      <div
        key={stance.featId}
        className={`p-3 rounded-sm border flex flex-col justify-between gap-2 ${
          isActive
            ? 'bg-[#1a1608] border-[#fde047]'
            : statusMode === 'ready'
              ? 'bg-[#071f17] border-emerald-500/45'
              : statusMode === 'dormant'
                ? 'bg-[#1c1509] border-amber-500/45'
                : 'bg-[#0a101b] border-[#1e293b]'
        }`}
      >
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold text-[#fde047]">
              {stance.shortTag} · {stance.skillId}
            </span>
            <span
              className={`text-[10px] font-bold ${
                isActive
                  ? 'text-[#fde047]'
                  : statusMode === 'ready'
                    ? 'text-emerald-300'
                    : statusMode === 'dormant'
                      ? 'text-amber-300'
                      : 'text-[#64748b]'
              }`}
            >
              {isActive
                ? 'Active Doctrine'
                : statusMode === 'ready'
                  ? 'Gear Met'
                  : statusMode === 'dormant'
                    ? 'Dormant [P-09]'
                    : 'Unsocketed'}
            </span>
          </div>

          <div className="text-[12px] font-bold text-[#f8fafc]">
            {stance.stanceName}
          </div>

          <div className="text-[11px] text-[#94a3b8]">
            Required Loadout:{' '}
            <span className="text-[#e2e8f0]">{stance.requiredEquipmentLabel}</span>
          </div>

          {pairedGm && (
            <div className="text-[10px] text-[#c084fc]">
              Tier V Pair: [{pairedGm.nodeCode}] {pairedGm.name}{' '}
              {isGmEquipped ? '(Socketed ✓)' : '(Unsocketed)'}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#1e293b]/80">
          <button
            type="button"
            onClick={() => onInspectInTree(stance.featId)}
            className="px-2.5 py-1 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[10px] font-semibold text-[#cbd5e1] cursor-pointer whitespace-nowrap"
          >
            View in Tree
          </button>
          <button
            type="button"
            onClick={() => onSelectStance(stance.featId)}
            className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-[#fde047] text-[#05070a] border-[#fde047]'
                : statusMode === 'ready' || isCheatMode
                  ? 'bg-emerald-950/70 text-emerald-200 border-emerald-400/60 hover:bg-emerald-900/70'
                  : 'bg-[#172554] text-[#7dd3fc] border-[#38bdf8]/40 hover:bg-[#1e3a8a]'
            }`}
          >
            {isActive
              ? 'Active'
              : statusMode === 'ready'
                ? 'Activate'
                : isCheatMode
                  ? 'Sandbox Activate'
                  : 'Inspect'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-4">
      {/* Active Doctrine Banner */}
      <div className="p-3 rounded-sm bg-[#0a101b] border border-[#eab308]/45 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[10px] font-mono font-bold text-[#fde047]">
            RULE P-11 ACTIVE MARTIAL CODEX
          </div>
          <div className="text-[14px] font-bold text-[#f8fafc]">
            {activeStanceEval.active && activeStanceEval.stance
              ? activeStanceEval.stance.stanceName
              : 'Base Weapon Moveset (Standard Weapon Skills 1–5)'}
          </div>
          {activeStanceEval.active && activeStanceEval.activeGrandmaster ? (
            <div className="text-[11px] text-amber-300">
              Grandmaster Upgrade Active: [{activeStanceEval.activeGrandmaster.nodeCode}]{' '}
              {activeStanceEval.activeGrandmaster.name} —{' '}
              {activeStanceEval.activeGrandmaster.effectSummary}
            </div>
          ) : (
            <div className="text-[11px] text-[#94a3b8]">
              Only one Tier IV Specialist Codex may be active at a time. Switching automatically refunds the previous Codex and its paired Tier V Grandmaster.
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectStance('base')}
            className={`px-3 py-1.5 rounded-xs text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
              activeFeatId === 'base'
                ? 'bg-[#fde047] text-[#05070a] border-[#fde047]'
                : 'bg-[#0f172a] text-[#cbd5e1] border-[#334155] hover:bg-[#1e293b]'
            }`}
          >
            Base Moveset
          </button>
          {activeFeatId !== 'base' && (
            <button
              type="button"
              onClick={() => onInspectInTree(activeFeatId)}
              className="px-3 py-1.5 rounded-xs bg-[#172554] hover:bg-[#1e3a8a] text-[#7dd3fc] border border-[#38bdf8]/50 text-[11px] font-bold cursor-pointer whitespace-nowrap"
            >
              Inspect in Tree
            </button>
          )}
        </div>
      </div>

      {/* Discipline Filter Strip */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-semibold text-[#94a3b8] mr-1">
          Discipline:
        </span>
        {(
          ['ALL', 'Warrior', 'Guardian', 'Marauder', 'Rogue', 'Wizard', 'Cleric'] as const
        ).map((disc) => (
          <button
            key={disc}
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setDisciplineFilter(disc);
            }}
            className={`px-2.5 py-1 rounded-xs text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              disciplineFilter === disc
                ? 'bg-[#fde047] text-[#05070a]'
                : 'bg-[#0a101b] text-[#94a3b8] border border-[#1e293b] hover:text-[#f8fafc]'
            }`}
          >
            {disc === 'ALL' ? 'All Disciplines' : disc}
          </button>
        ))}
      </div>

      {/* Intrinsic Legendary Overrides */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-amber-300">
          Priority 1 · Intrinsic Legendary Weapon Overrides (0 Feat Slots)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {[TWIN_SOUL_CODEX_STANCE, BALMUNG_OVERDRIVE_CODEX_STANCE].map(
            (legStance) => {
              const isIntrinsicActive = activeFeatId === legStance.featId;
              return (
                <div
                  key={legStance.featId}
                  className={`p-3 rounded-sm border flex items-center justify-between gap-3 ${
                    isIntrinsicActive
                      ? 'bg-[#1f1808] border-[#fde047]'
                      : 'bg-[#0a101b] border-amber-500/30'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-bold text-amber-200 truncate">
                      {legStance.stanceName}
                    </div>
                    <div className="text-[11px] text-[#94a3b8] truncate">
                      Equip {legStance.requiredEquipmentLabel} to activate automatically
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectInTree(legStance.featId)}
                    className="px-2.5 py-1 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[10px] font-semibold text-[#e2e8f0] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isIntrinsicActive ? 'Intrinsic ✓' : 'Inspect'}
                  </button>
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Ready & Gear Met */}
      {readyStances.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-emerald-300">
            Ready & Gear Met ({readyStances.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {readyStances.map((st) => renderStanceCard(st, 'ready'))}
          </div>
        </div>
      )}

      {/* Socketed — Dormant */}
      {dormantStances.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-amber-300">
            Socketed — Dormant Under Rule P-09 ({dormantStances.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {dormantStances.map((st) => renderStanceCard(st, 'dormant'))}
          </div>
        </div>
      )}

      {/* Catalog */}
      {catalogStances.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-[#94a3b8]">
            Unsocketed Martial Codices ({catalogStances.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {catalogStances.map((st) => renderStanceCard(st, 'catalog'))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Props for `FeatInspectorSheet`, the collapsible bottom detail sheet synced with Breadcrumb History.
 */
export interface FeatInspectorSheetProps {
  state: OrionState;
  node: EnrichedFeatNode;
  allNodeById: Map<string, EnrichedFeatNode>;
  graph: FeatPrerequisiteGraph;
  dependentDownstreamNodes: FrameFeatDefinition[];
  devMode: boolean;
  progressionUnlocked: boolean;
  skillsMap: Record<PilotSkillId, { level: number }>;
  normalizedEquippedFeats: string[];
  maxFeatsForLevel: number;
  tierVUsed: number;
  tierVCap: number;
  isExpanded: boolean;
  onToggleExpanded: () => void;
  onClose: () => void;
  onJumpToFeat: (featId: string) => void;
  onToggleSocket: (featId: string) => void;
  onOpenPilotSkills?: () => void;
}

/**
 * Collapsible docked Feat Inspector Sheet showing clear Gain / Cost / Trade-Off prose,
 * clickable Upstream Prerequisite & Downstream Unlock jump chips, Rule P-09 gear check,
 * gemstone costs, and direct Socket / Unsocket CTA without hiding the Tier Tree above.
 */
export const FeatInspectorSheet: React.FC<FeatInspectorSheetProps> = ({
  state,
  node,
  allNodeById,
  graph,
  dependentDownstreamNodes,
  devMode,
  progressionUnlocked,
  skillsMap,
  normalizedEquippedFeats,
  maxFeatsForLevel,
  tierVUsed,
  tierVCap,
  isExpanded,
  onToggleExpanded,
  onClose,
  onJumpToFeat,
  onToggleSocket,
  onOpenPilotSkills,
}) => {
  const selectedSkillDef = PILOT_SKILL_DEFINITIONS.find(
    (s) => s.id === node.feat.requiredSkillId
  );
  const selectedSkillLevel = skillsMap[node.feat.requiredSkillId]?.level || 1;
  const selectedTierUsed = getEquippedFeatCountByTier(state, node.tier);

  const incomingEdges = graph.edgesByTarget.get(node.feat.id) || [];
  const outgoingEdges = graph.edgesBySource.get(node.feat.id) || [];

  const isActionDisabled = node.isEquipped
    ? !state.bypassProgressionGates && dependentDownstreamNodes.length > 0
    : !progressionUnlocked ||
      !node.chainEval.met ||
      !node.isAvailable ||
      !node.hasAllGems ||
      node.isCapBlocked;

  const ctaLabel = node.isEquipped
    ? dependentDownstreamNodes.length > 0 && !state.bypassProgressionGates
      ? `Required by ${dependentDownstreamNodes[0].name}`
      : 'Unsocket Feat (Refund Gems)'
    : node.isTierVFull
      ? `Tier V Apex Full (${tierVUsed}/${tierVCap})`
      : node.isCapBlocked
        ? `Build Cap Reached (${normalizedEquippedFeats.length}/${maxFeatsForLevel})`
        : !progressionUnlocked
          ? 'Unlocks at Campfire'
          : !node.chainEval.met
            ? `Needs ${node.feat.prerequisiteLabel || 'Prerequisite'}`
            : !node.isAvailable
              ? `Needs ${node.skillId} Lv ${node.feat.requiredSkillLevel}`
              : !node.hasAllGems
                ? 'Missing Gemstones'
                : node.feat.isGrandmasterCodex
                  ? 'Socket Grandmaster Capstone'
                  : node.feat.isSpecialistStance
                    ? 'Socket Martial Codex [P-11]'
                    : 'Socket Feat';

  return (
    <div className="shrink-0 bg-[#080d16] border-t border-[#38bdf8]/40 flex flex-col max-h-[46%]">
      {/* Compact Always-Visible Inspector Header Strip */}
      <div className="px-3 py-2 flex items-center justify-between gap-2 border-b border-[#1e293b] bg-[#0b1322]">
        <div className="min-w-0 flex items-center gap-2 flex-wrap">
          {node.feat.nodeCode && (
            <span className="text-[11px] font-mono font-bold text-[#38bdf8] shrink-0">
              [{node.feat.nodeCode}]
            </span>
          )}
          <span className="text-[13px] font-bold text-[#f8fafc] truncate">
            {node.feat.name}
          </span>
          {devMode && (
            <span className="text-[10px] font-mono text-[#64748b]">
              ({node.feat.id})
            </span>
          )}
          <span className="text-[11px] text-[#94a3b8] hidden sm:inline">
            · Tier {node.tier}
            {node.tier === 'V'
              ? ` (${selectedTierUsed}/${FEAT_TIER_MAX_SLOTS.V} Apex)`
              : ''}{' '}
            ·{' '}
            <span
              className={
                selectedSkillLevel >= node.feat.requiredSkillLevel
                  ? 'text-emerald-300 font-semibold'
                  : 'text-amber-300 font-semibold'
              }
            >
              {selectedSkillDef?.name || node.skillId} Lv{' '}
              {node.feat.requiredSkillLevel} (You: {selectedSkillLevel})
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!node.feat.isBespokeOverride && !isExpanded && (
            <button
              type="button"
              disabled={isActionDisabled}
              onClick={() => onToggleSocket(node.feat.id)}
              className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border whitespace-nowrap ${
                isActionDisabled
                  ? 'bg-[#1e293b] text-[#64748b] border-[#334155] cursor-not-allowed'
                  : node.isEquipped
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 hover:bg-amber-500/30 cursor-pointer'
                    : 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200 hover:bg-emerald-500/35 cursor-pointer'
              }`}
            >
              {ctaLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              onToggleExpanded();
            }}
            className="px-2 py-1 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[10px] font-semibold text-[#cbd5e1] cursor-pointer whitespace-nowrap"
          >
            {isExpanded ? 'Minimize' : 'Details'}
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playMenuBeep();
              onClose();
            }}
            aria-label="Close inspector"
            className="px-2 py-1 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[10px] font-bold text-[#94a3b8] hover:text-[#f8fafc] cursor-pointer"
          >
            ×
          </button>
        </div>
      </div>

      {/* Expandable Detail Body */}
      {isExpanded && (
        <div className="overflow-y-auto p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 text-[11px]">
          {/* Left Column (7 cols): Effects + Lineage Jump Links */}
          <div className="lg:col-span-7 space-y-2.5">
            <div className="space-y-1">
              <div className="text-emerald-300 leading-relaxed">
                <span className="font-bold mr-1">+</span>
                {node.feat.gainDescription}
              </div>
              <div className="text-amber-200/90 leading-relaxed">
                <span className="font-bold mr-1">−</span>
                {node.feat.costDescription}
              </div>
              {node.feat.tradeOffDescription && (
                <div className="text-[#7dd3fc] text-[10.5px] leading-relaxed pt-1 border-t border-[#1e293b]/80">
                  Trade-Off: {node.feat.tradeOffDescription}
                </div>
              )}
            </div>

            {/* Interactive Prerequisite Lineage Links */}
            <div className="pt-2 border-t border-[#1e293b] flex flex-wrap gap-x-5 gap-y-2">
              <div className="space-y-1">
                <div className="text-[10px] font-bold text-[#94a3b8]">
                  Prerequisites ({node.chainEval.met ? 'Met ✓' : 'Locked'})
                </div>
                {incomingEdges.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {incomingEdges.map((edge) => {
                      const parent = allNodeById.get(edge.fromId);
                      if (!parent) return null;
                      return (
                        <button
                          key={`ins-up-${edge.id}`}
                          type="button"
                          onClick={() => {
                            soundSystem.playSelect();
                            onJumpToFeat(parent.feat.id);
                          }}
                          className={`px-2 py-0.5 rounded-xs text-[10px] font-semibold border cursor-pointer transition-colors ${
                            parent.isEquipped
                              ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200 hover:bg-emerald-900/70'
                              : 'bg-amber-950/45 border-amber-500/50 text-amber-200 hover:bg-amber-900/60'
                          }`}
                        >
                          ← {edge.kind === 'or' ? 'OR ' : ''}
                          {parent.feat.nodeCode ? `[${parent.feat.nodeCode}] ` : ''}
                          {parent.feat.name}
                          {parent.isEquipped ? ' ✓' : ''}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[10.5px] text-[#64748b]">
                    Root node — no prior feat required
                  </div>
                )}
              </div>

              {outgoingEdges.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-[#94a3b8]">
                    Unlocks Downstream ({outgoingEdges.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {outgoingEdges.map((edge) => {
                      const child = allNodeById.get(edge.toId);
                      if (!child) return null;
                      return (
                        <button
                          key={`ins-dn-${edge.id}`}
                          type="button"
                          onClick={() => {
                            soundSystem.playSelect();
                            onJumpToFeat(child.feat.id);
                          }}
                          className={`px-2 py-0.5 rounded-xs text-[10px] font-semibold border cursor-pointer transition-colors ${
                            child.isEquipped
                              ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200 hover:bg-emerald-900/60'
                              : 'bg-[#0f172a] border-[#334155] text-[#cbd5e1] hover:border-[#38bdf8] hover:text-white'
                          }`}
                        >
                          {child.feat.nodeCode ? `[${child.feat.nodeCode}] ` : ''}
                          {child.feat.name} →
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column (5 cols): Rule P-09 Gear Check + Gem Cost + Primary CTA */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-2.5 lg:border-l lg:border-[#1e293b] lg:pl-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-bold text-[#fde047]">
                  Equipment Check (Rule P-09)
                </span>
                <span
                  className={
                    node.hwCheck.met
                      ? 'text-emerald-300 font-bold'
                      : 'text-amber-300 font-bold'
                  }
                >
                  {node.hwCheck.met ? 'Active · Gear Met' : 'Dormant · Gear Unmet'}
                </span>
              </div>
              <div className="text-[10.5px] text-[#cbd5e1] leading-snug">
                {node.handlingSummary}
              </div>
              <div className="text-[10px] text-[#94a3b8]">
                Requires: {node.feat.requiredEquipment} · {node.hwCheck.reason}
              </div>
              {node.feat.dualWieldRequirement && (
                <div className="pt-1 border-t border-[#1e293b]/80 space-y-0.5 text-[10px]">
                  <div className="text-[#cbd5e1]">
                    Dual-Wield Mode:{' '}
                    <span
                      className={`font-semibold ${
                        node.feat.dualWieldRequirement === 'paired'
                          ? 'text-cyan-300'
                          : node.feat.dualWieldRequirement === 'unpaired'
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                      }`}
                    >
                      {formatDualWieldRequirementLabel(node.feat.dualWieldRequirement)}
                    </span>
                  </div>
                  <div
                    className={
                      node.hwCheck.met ? 'text-emerald-300' : 'text-amber-300'
                    }
                  >
                    Detected Loadout: {evaluateDualWieldLoadoutState(state).reason}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#1e293b] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {node.feat.gemSockets.length === 0 ? (
                  <span className="text-[10.5px] font-semibold text-amber-300">
                    0 Gems · Intrinsic Legendary Override
                  </span>
                ) : (
                  node.feat.gemSockets.map((req, idx) => {
                    const gDef = GEMSTONE_REGISTRY[req.gemId];
                    const have = getInventoryGemCount(state, req.gemId);
                    const enough = node.isEquipped || have >= req.count;
                    return (
                      <span
                        key={`${node.feat.id}-ins-gem-${idx}`}
                        className={`inline-flex items-center gap-1 text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-xs border ${
                          node.isEquipped
                            ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-200'
                            : enough
                              ? 'border-sky-500/45 bg-sky-950/30 text-sky-200'
                              : 'border-rose-500/45 bg-rose-950/30 text-rose-300'
                        }`}
                      >
                        {gDef?.iconBase64 && (
                          <SpriteCanvasIcon
                            base64={gDef.iconBase64}
                            sizeClass="w-3 h-3 shrink-0"
                          />
                        )}
                        {req.count}× {gDef?.name || req.gemId}
                        {!node.isEquipped && ` (${have})`}
                      </span>
                    );
                  })
                )}
              </div>

              {!node.feat.isBespokeOverride && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {!node.isEquipped && progressionUnlocked && !node.isAvailable && onOpenPilotSkills && (
                    <button
                      type="button"
                      onClick={() => {
                        soundSystem.playSelect();
                        onOpenPilotSkills();
                      }}
                      className="px-2.5 py-1.5 rounded-xs text-[10.5px] font-bold border bg-[#201336] border-[#c084fc]/70 text-[#e9d5ff] hover:bg-[#311c52] cursor-pointer whitespace-nowrap"
                    >
                      Fund {selectedSkillDef?.name || node.skillId} Skill →
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isActionDisabled}
                    onClick={() => onToggleSocket(node.feat.id)}
                    className={`px-3 py-1.5 rounded-xs text-[11px] font-bold border transition-colors whitespace-nowrap ${
                      isActionDisabled
                        ? 'bg-[#1e293b] text-[#64748b] border-[#334155] cursor-not-allowed'
                        : node.isEquipped
                          ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 hover:bg-amber-500/30 cursor-pointer'
                          : 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200 hover:bg-emerald-500/35 cursor-pointer'
                    }`}
                  >
                    {ctaLabel}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
