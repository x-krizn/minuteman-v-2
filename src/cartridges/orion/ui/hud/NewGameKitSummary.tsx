/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import { DEFAULT_CALLSIGNS, TRAIT_LIST } from '../../database/characters';
import { getWeaponDefinition } from '../../database/equipment';
import {
  computePlayerLoadMetrics,
  FRAME_FEAT_CATALOG,
  normalizeCanonicalFeatId,
} from '../../database/progression';
import {
  ABBREVIATED_KIT_NAME_BY_TRAIT,
  formatMobilityBActionLabel,
} from '../../systems/combat/weaponDisplayFormatters';
import {
  applyTraitLineProfile,
  createInitialOrionState,
  notifyOrionStateChange,
} from '../../systems';
import { OrionState, TraitLine, TraitLineWikiDefinition } from '../../types';

/**
 * Live computed summary snapshot for one starting kit shown in the New Game menu.
 */
export interface StartingKitPreviewSummary {
  trait: TraitLineWikiDefinition;
  abbreviatedName: string;
  startingLevel: number;
  equippedWeight: number;
  maxCapacity: number;
  loadPct: number;
  loadBracketLabel: string;
  mainHandName: string;
  sideHandName: string;
  auxName: string;
  bActionLabel: string;
  featNames: string[];
}

function formatBracketLabel(bracket: string): string {
  if (!bracket) return 'Medium';
  return bracket.charAt(0).toUpperCase() + bracket.slice(1).toLowerCase();
}

function resolveWeaponName(id: string | null | undefined): string {
  if (!id) return '—';
  const def = getWeaponDefinition(id);
  return def?.name || '—';
}

function resolveFeatName(rawId: string): string {
  const norm = normalizeCanonicalFeatId(rawId);
  const found =
    FRAME_FEAT_CATALOG.find((f) => f.id === rawId) ||
    FRAME_FEAT_CATALOG.find((f) => f.id === norm);
  return found?.name || rawId;
}

/**
 * Computes live starting kit metadata (`Rule P-01: clvl = socketedFeats.length`, real load weight,
 * canonical equipped weapons, `'B'` Action behavior, and plain feat names) without mutating live game state.
 */
export function buildStartingKitPreviewMap(): Record<TraitLine, StartingKitPreviewSummary> {
  const map = {} as Record<TraitLine, StartingKitPreviewSummary>;
  for (const trait of TRAIT_LIST) {
    const previewState = createInitialOrionState(trait.id, DEFAULT_CALLSIGNS[trait.id]);
    const equippedFeats = previewState.equippedFeats || [];
    const load = computePlayerLoadMetrics(previewState);
    const eq = previewState.equipmentSlots;
    const slot1Id = eq?.slot1 || previewState.equippedWeapons?.[0] || null;
    const slot2Id = eq?.slot2 || null;
    const slot3Id = eq?.slot3 || null;

    map[trait.id] = {
      trait,
      abbreviatedName: ABBREVIATED_KIT_NAME_BY_TRAIT[trait.id] || trait.name,
      startingLevel: Math.max(1, equippedFeats.length),
      equippedWeight: load.equippedWeight,
      maxCapacity: load.maxCapacity,
      loadPct: load.loadPct,
      loadBracketLabel: formatBracketLabel(load.loadBracket),
      mainHandName: resolveWeaponName(slot1Id),
      sideHandName: resolveWeaponName(slot2Id),
      auxName: resolveWeaponName(slot3Id),
      bActionLabel: formatMobilityBActionLabel(
        equippedFeats,
        previewState.activeMobilityStance
      ),
      featNames: equippedFeats.map(resolveFeatName),
    };
  }
  return map;
}

interface NewGameKitSummaryProps {
  state: OrionState;
  activeTrait: TraitLine;
}

/**
 * Renders the streamlined New Game Step 1 kit selector grid and focused Build Summary panel:
 * - Selection cards show abbreviated kit names, dynamic starting level, and live weight readout.
 * - Build Summary displays a 1-line description, Main/Side/Aux names, `'B'` Action, and plain feat names.
 */
export const NewGameKitSummary: React.FC<NewGameKitSummaryProps> = ({
  state,
  activeTrait,
}) => {
  const kitPreviews = useMemo(() => buildStartingKitPreviewMap(), []);
  const activePreview = kitPreviews[activeTrait] || kitPreviews.Warrior;

  return (
    <div className="space-y-2">
      {/* Step 1: Starting Loadout Kit Selection */}
      <div>
        <div className="text-[9px] font-bold text-[#94a3b8] mb-1">
          STEP 1 — SELECT STARTING LOADOUT KIT ([←/→] OR CLICK)
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {TRAIT_LIST.map((t) => {
            const p = kitPreviews[t.id];
            const isSel = activeTrait === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  const isDefault =
                    Object.values(DEFAULT_CALLSIGNS).includes(state.pilotName) ||
                    !state.pilotName.trim();
                  applyTraitLineProfile(state, t.id);
                  if (isDefault) {
                    state.pilotName = DEFAULT_CALLSIGNS[t.id];
                  }
                  notifyOrionStateChange();
                }}
                className={`p-1.5 rounded-xs border text-left cursor-pointer transition-colors ${
                  isSel
                    ? 'bg-[#1e293b] border-[#3b82f6] shadow-[0_0_8px_rgba(59,130,246,0.35)]'
                    : 'bg-[#090d16]/90 border-[#1e293b] hover:border-[#475569]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-[#ffd27d] text-[10px] truncate">
                    {p.abbreviatedName}
                  </span>
                  <span className="text-[9px] px-1 bg-[#0f172a] text-[#38bdf8] border border-[#1e293b] rounded-xs font-bold font-mono shrink-0">
                    Lv {p.startingLevel}
                  </span>
                </div>
                <div className="text-[9px] text-[#cbd5e1] mt-0.5 font-mono truncate">
                  {p.equippedWeight}/{p.maxCapacity} WT ({p.loadPct}%) · {p.loadBracketLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Focused Build Summary Panel */}
      <div className="p-2 bg-[#0b111e]/95 border border-[#334155] rounded-xs space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[#38bdf8] text-[10px] truncate">
            {activePreview.abbreviatedName.toUpperCase()} — LV {activePreview.startingLevel}
          </span>
          <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#1e293b] text-[#facc15] rounded-xs font-mono font-bold shrink-0">
            {activePreview.equippedWeight}/{activePreview.maxCapacity} WT ({activePreview.loadPct}%) ·{' '}
            {activePreview.loadBracketLabel}
          </span>
        </div>

        <div className="text-[10px] text-[#cbd5e1] leading-snug line-clamp-1">
          {activePreview.trait.identity}
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-[9px]">
          <div className="px-1.5 py-1 bg-[#090d16] border border-[#1e293b] rounded-xs min-w-0">
            <div className="text-[#94a3b8]">MAIN HAND</div>
            <div className="text-[#f8fafc] font-bold truncate">
              {activePreview.mainHandName}
            </div>
          </div>
          <div className="px-1.5 py-1 bg-[#090d16] border border-[#1e293b] rounded-xs min-w-0">
            <div className="text-[#94a3b8]">SIDE HAND</div>
            <div className="text-[#f8fafc] font-bold truncate">
              {activePreview.sideHandName}
            </div>
          </div>
          <div className="px-1.5 py-1 bg-[#090d16] border border-[#1e293b] rounded-xs min-w-0">
            <div className="text-[#94a3b8]">AUX</div>
            <div className="text-[#f8fafc] font-bold truncate">
              {activePreview.auxName}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 pt-0.5 text-[9px]">
          <span className="text-[#94a3b8] font-bold">&apos;B&apos; ACTION:</span>
          <span className="text-[#4ade80] font-bold truncate">
            {activePreview.bActionLabel}
          </span>
          <span className="text-[#94a3b8] font-bold">FEATS:</span>
          <span className="text-[#e2e8f0] leading-snug">
            {activePreview.featNames.join(', ')}
          </span>
        </div>
      </div>
    </div>
  );
};
