/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  exchangeInventoryGemstones,
  GEMSTONE_CATALOG,
  GEMSTONE_REGISTRY,
  getInventoryGemCount,
} from '../../database/progression';
import { notifyOrionStateChange, syncStateGates } from '../../systems';
import { GemId, OrionState } from '../../types';
import { SpriteCanvasIcon } from '../satchel/SatchelCanvases';

/**
 * Props for `CampfireGemExchangeModal`, the Waystation Hearth 10:1 Gemstone Exchange overlay.
 * Supports the React overlay HUD and mutates `state: OrionState` when transmuting gemstones.
 */
export interface CampfireGemExchangeModalProps {
  state: OrionState;
  onClose: () => void;
}

/**
 * Campfire-exclusive 10:1 Gemstone Exchange modal ("Hearth Gemstone Crucible").
 * Allows the pilot to input any 10 owned gemstones (single stack or mixed across all 9 types)
 * and receive 1 gemstone of the selected target type.
 */
export const CampfireGemExchangeModal: React.FC<CampfireGemExchangeModalProps> = ({
  state,
  onClose,
}) => {
  const [inputCounts, setInputCounts] = useState<Partial<Record<GemId, number>>>({});
  const [targetGemId, setTargetGemId] = useState<GemId>('moonstone');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [, setRefresh] = useState(0);

  const totalOwnedGems = GEMSTONE_CATALOG.reduce(
    (sum, g) => sum + getInventoryGemCount(state, g.id),
    0
  );

  const totalSelected = GEMSTONE_CATALOG.reduce(
    (sum, g) => sum + Math.max(0, Math.floor(Number(inputCounts[g.id]) || 0)),
    0
  );

  const remainingNeeded = Math.max(0, 10 - totalSelected);
  const targetGemDef = GEMSTONE_REGISTRY[targetGemId] || GEMSTONE_CATALOG[0];

  const adjustGemInput = (gemId: GemId, delta: number) => {
    const owned = getInventoryGemCount(state, gemId);
    const current = Math.max(0, Math.floor(Number(inputCounts[gemId]) || 0));
    const maxAllowedForGem = Math.min(owned, current + remainingNeeded);
    const next = Math.max(0, Math.min(maxAllowedForGem, current + delta));
    if (next === current) {
      soundSystem.playMenuBeep();
      return;
    }
    soundSystem.playSelect();
    setInputCounts((prev) => ({
      ...prev,
      [gemId]: next,
    }));
  };

  const handleAutoFillTen = () => {
    if (totalOwnedGems < 10) {
      soundSystem.playMenuBeep();
      setStatusMessage(
        `NEED AT LEAST 10 GEMSTONES IN SATCHEL TO TRANSMUTE (CURRENTLY HAVE ${totalOwnedGems})`
      );
      return;
    }

    // Prioritize gems other than the target output gem, sorted by largest stack first
    const sortedGems = [...GEMSTONE_CATALOG].sort((a, b) => {
      if (a.id === targetGemId && b.id !== targetGemId) return 1;
      if (b.id === targetGemId && a.id !== targetGemId) return -1;
      return getInventoryGemCount(state, b.id) - getInventoryGemCount(state, a.id);
    });

    const nextCounts: Partial<Record<GemId, number>> = {};
    let left = 10;
    for (const g of sortedGems) {
      if (left <= 0) break;
      const owned = getInventoryGemCount(state, g.id);
      if (owned <= 0) continue;
      const take = Math.min(owned, left);
      nextCounts[g.id] = take;
      left -= take;
    }

    soundSystem.playSelect();
    setInputCounts(nextCounts);
    setStatusMessage('AUTO-FILLED 10 GEMSTONES FOR TRANSMUTATION');
  };

  const handleClearSelection = () => {
    soundSystem.playMenuBeep();
    setInputCounts({});
    setStatusMessage(null);
  };

  const handleTransmute = () => {
    const ok = exchangeInventoryGemstones(state, inputCounts, targetGemId, {
      say: (txt) => {
        state.toastText = txt;
        state.toastTimer = 2.8;
        setStatusMessage(txt);
      },
    });
    if (ok) {
      soundSystem.playPowerup();
      syncStateGates(state);
      setInputCounts({});
      notifyOrionStateChange();
      setRefresh((r) => r + 1);
    } else {
      soundSystem.playMenuBeep();
    }
  };

  return (
    <aside
      data-universal-menu="true"
      aria-label="Campfire Hearth Gemstone Crucible (10:1 Exchange)"
      className="absolute inset-0 z-40 pointer-events-auto bg-[#05070a]/95 backdrop-blur-xs flex flex-col p-2.5 sm:p-3 overflow-hidden select-none font-mono text-[#e2e8f0]"
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 mb-2 border-b border-[#1e293b] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[12px] sm:text-[13px] font-black tracking-wider text-[#fde047] truncate">
            WAYSTATION HEARTH — GEMSTONE CRUCIBLE (10:1 EXCHANGE)
          </span>
          <span className="text-[10px] text-[#94a3b8] tabular-nums shrink-0">
            · Total Owned: <b className="text-[#f8fafc]">{totalOwnedGems}</b>
          </span>
        </div>
        <button
          type="button"
          data-menu-back="true"
          onClick={() => {
            soundSystem.playMenuBeep();
            onClose();
          }}
          className="px-2.5 py-0.5 bg-[#1e293b] hover:bg-[#334155] text-[#facc15] border border-[#475569] rounded-xs text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0"
        >
          Close [B]
        </button>
      </div>

      {/* Main Two-Column Exchange Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-2.5 overflow-y-auto pr-0.5">
        {/* Left Column: Step 1 — Input Any 10 Gemstones */}
        <div className="bg-[#090d16] border border-[#1e293b] rounded-xs p-2.5 flex flex-col justify-between gap-2">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-[#1e293b]">
              <div>
                <div className="text-[10px] font-bold text-[#38bdf8]">
                  01. Select Input Gemstones (Any 10 Gems)
                </div>
                <div className="text-[9px] text-[#94a3b8]">
                  Combine any 10 gemstones from your satchel into the hearth crucible.
                </div>
              </div>
              <span
                className={`text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-xs border ${
                  totalSelected === 10
                    ? 'bg-emerald-950/70 border-emerald-400/70 text-emerald-200'
                    : 'bg-[#05070a] border-[#334155] text-[#fde047]'
                }`}
              >
                {totalSelected} / 10 Selected
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={totalOwnedGems < 10}
                onClick={handleAutoFillTen}
                className={`px-2 py-1 rounded-xs text-[9px] font-bold border whitespace-nowrap ${
                  totalOwnedGems >= 10
                    ? 'bg-[#0f172a] hover:bg-[#1e293b] border-[#38bdf8]/60 text-[#7dd3fc] cursor-pointer'
                    : 'bg-[#05070a] border-[#1e293b] text-[#475569] cursor-not-allowed'
                }`}
              >
                Auto-Fill 10 Surplus
              </button>
              <button
                type="button"
                disabled={totalSelected === 0}
                onClick={handleClearSelection}
                className={`px-2 py-1 rounded-xs text-[9px] font-bold border whitespace-nowrap ${
                  totalSelected > 0
                    ? 'bg-[#0f172a] hover:bg-[#1e293b] border-[#475569] text-[#cbd5e1] cursor-pointer'
                    : 'bg-[#05070a] border-[#1e293b] text-[#475569] cursor-not-allowed'
                }`}
              >
                Reset Inputs
              </button>
            </div>

            <div className="space-y-1">
              {GEMSTONE_CATALOG.map((gem) => {
                const owned = getInventoryGemCount(state, gem.id);
                const selected = Math.max(0, Math.floor(Number(inputCounts[gem.id]) || 0));
                const canAdd = owned > selected && totalSelected < 10;
                const canRemove = selected > 0;

                return (
                  <div
                    key={`input-gem-${gem.id}`}
                    className={`px-2 py-1 rounded-xs border flex items-center justify-between gap-2 ${
                      selected > 0
                        ? 'bg-[#0f172a] border-[#fde047]/60'
                        : 'bg-[#05070a] border-[#1e293b]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <SpriteCanvasIcon base64={gem.iconBase64} sizeClass="w-3.5 h-3.5" />
                      <span
                        className="text-[10px] font-bold truncate"
                        style={{ color: gem.hexColor }}
                      >
                        {gem.name}
                      </span>
                      <span className="text-[9px] text-[#94a3b8] tabular-nums shrink-0">
                        · Owned: <b className="text-[#f8fafc]">{owned}</b>
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 tabular-nums">
                      <button
                        type="button"
                        disabled={!canRemove}
                        onClick={() => adjustGemInput(gem.id, -1)}
                        className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border ${
                          canRemove
                            ? 'bg-[#1e293b] hover:bg-[#334155] border-[#475569] text-[#f8fafc] cursor-pointer'
                            : 'bg-[#05070a] border-[#1e293b] text-[#475569] cursor-not-allowed'
                        }`}
                      >
                        -1
                      </button>
                      <span className="w-8 text-center text-[10px] font-bold text-[#fde047]">
                        {selected}
                      </span>
                      <button
                        type="button"
                        disabled={!canAdd}
                        onClick={() => adjustGemInput(gem.id, 1)}
                        className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border ${
                          canAdd
                            ? 'bg-[#1e293b] hover:bg-[#334155] border-[#475569] text-[#f8fafc] cursor-pointer'
                            : 'bg-[#05070a] border-[#1e293b] text-[#475569] cursor-not-allowed'
                        }`}
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        disabled={!canAdd}
                        onClick={() => adjustGemInput(gem.id, remainingNeeded)}
                        className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border whitespace-nowrap ${
                          canAdd
                            ? 'bg-amber-950/60 hover:bg-amber-900/60 border-amber-500/50 text-amber-200 cursor-pointer'
                            : 'bg-[#05070a] border-[#1e293b] text-[#475569] cursor-not-allowed'
                        }`}
                      >
                        +Fill
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Step 2 — Select Target Output Gemstone & Transmute */}
        <div className="bg-[#090d16] border border-[#1e293b] rounded-xs p-2.5 flex flex-col justify-between gap-2">
          <div className="space-y-2">
            <div className="pb-1.5 border-b border-[#1e293b]">
              <div className="text-[10px] font-bold text-[#fde047]">
                02. Select Output Gemstone (1 Gem Returned)
              </div>
              <div className="text-[9px] text-[#94a3b8]">
                Choose which gemstone to crystallize from the 10 input gems.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {GEMSTONE_CATALOG.map((gem) => {
                const isSelected = targetGemId === gem.id;
                const owned = getInventoryGemCount(state, gem.id);
                return (
                  <button
                    key={`target-gem-${gem.id}`}
                    type="button"
                    onClick={() => {
                      soundSystem.playSelect();
                      setTargetGemId(gem.id);
                    }}
                    className={`p-2 rounded-xs border text-left flex flex-col justify-between gap-1 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1e1b4b] border-[#fde047] text-[#fde047]'
                        : 'bg-[#05070a] hover:bg-[#0f172a] border-[#1e293b] text-[#e2e8f0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className="text-[10px] font-bold flex items-center gap-1.5 truncate"
                        style={{ color: gem.hexColor }}
                      >
                        <SpriteCanvasIcon base64={gem.iconBase64} sizeClass="w-3.5 h-3.5" />
                        {gem.name}
                      </span>
                      <span className="text-[9px] text-[#94a3b8] tabular-nums shrink-0">
                        Owned: <b className="text-[#f8fafc]">{owned}</b>
                      </span>
                    </div>
                    <div className="text-[9px] text-[#94a3b8] truncate">
                      {gem.assignment}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exchange Summary & Primary Action Button */}
          <div className="pt-2 border-t border-[#1e293b] space-y-2">
            {statusMessage && (
              <div className="px-2 py-1 rounded-xs bg-[#05070a] border border-[#334155] text-[9px] text-[#fde047]">
                {statusMessage}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#05070a] border border-[#1e293b] rounded-xs p-2">
              <div className="text-[10px] text-[#cbd5e1] tabular-nums">
                Exchange Rate: <b className="text-[#fde047]">10 Input Gems</b> →{' '}
                <b style={{ color: targetGemDef.hexColor }}>+1 {targetGemDef.name}</b>
              </div>
              <button
                type="button"
                disabled={totalSelected !== 10}
                onClick={handleTransmute}
                className={`px-3 py-1.5 rounded-xs text-[10px] font-bold border whitespace-nowrap transition-colors ${
                  totalSelected === 10
                    ? 'bg-emerald-900/80 hover:bg-emerald-800 border-emerald-400 text-emerald-100 cursor-pointer'
                    : 'bg-[#0f172a] border-[#1e293b] text-[#475569] cursor-not-allowed'
                }`}
              >
                Transmute 10 Gems → +1 {targetGemDef.name}
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
