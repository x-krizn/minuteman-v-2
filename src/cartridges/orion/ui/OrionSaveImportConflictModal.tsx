/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { soundSystem } from '../../../engine/core/soundSystem';
import { TRAIT_REGISTRY } from '../database/characters';
import {
  formatOrionLoreLabel,
  formatPilotPlaytime,
  formatSaveTimestamp,
  getOrionGraphicsSettings,
  OrionSaveImportConflict,
} from '../systems';

/**
 * Props for `OrionSaveImportConflictModal`, rendered when an imported save shares a pilot name
 * with an existing roster entry without sharing its timestamp.
 */
export interface OrionSaveImportConflictModalProps {
  conflict: OrionSaveImportConflict;
  errorMessage?: string | null;
  onOverwrite: () => void;
  onCreateNew: (newPilotName: string) => void;
  onCancel: () => void;
}

function resolveZoneDisplay(areaId: string, room: string, devMode: boolean): string {
  const raw =
    areaId === 'camelot_border_town'
      ? 'Camelot Border Town'
      : room === '-4,0'
        ? 'Training Sandbox [-4,0]'
        : 'The Bog';
  return formatOrionLoreLabel(raw, devMode);
}

/**
 * Prompts the pilot to either overwrite an existing save or create a new save (requiring a new
 * pilot name) when importing a `.save` / `.json` file whose name matches an existing save with
 * a different or missing timestamp.
 */
export const OrionSaveImportConflictModal: React.FC<OrionSaveImportConflictModalProps> = ({
  conflict,
  errorMessage,
  onOverwrite,
  onCreateNew,
  onCancel,
}) => {
  const [mode, setMode] = useState<'choice' | 'rename'>('choice');
  const [newName, setNewName] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);
  const devMode = getOrionGraphicsSettings().devModeEnabled;

  const { existingEntry, incoming } = conflict;
  const existingKit = TRAIT_REGISTRY[existingEntry.traitLine];
  const incomingKit = TRAIT_REGISTRY[incoming.traitLine];

  const handleConfirmCreateNew = () => {
    const cleaned = newName.trim().slice(0, 22);
    if (!cleaned) {
      soundSystem.playMenuBeep();
      setLocalError('Please enter a new pilot name before creating a new save.');
      return;
    }
    if (cleaned.toLowerCase() === existingEntry.pilotName.trim().toLowerCase()) {
      soundSystem.playMenuBeep();
      setLocalError('New pilot name must be different from the existing save name.');
      return;
    }
    setLocalError(null);
    onCreateNew(cleaned);
  };

  const activeError = localError || errorMessage;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Save Import Conflict"
      className="absolute inset-0 z-50 bg-[#05070a]/92 backdrop-blur-xs flex items-center justify-center p-3 font-mono text-[#e2e8f0]"
    >
      <div className="w-full max-w-md bg-[#0b111e] border border-[#f59e0b]/80 rounded-xs shadow-xl p-3 space-y-2.5 text-[10px]">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#1e293b]">
          <span className="font-black text-[11px] text-[#fde047] tracking-wider">
            ⚠ SAVE NAME CONFLICT DETECTED
          </span>
          <button
            type="button"
            data-menu-back="true"
            onClick={() => {
              soundSystem.playMenuBeep();
              onCancel();
            }}
            className="px-2 py-0.5 bg-[#1e293b] hover:bg-[#334155] text-[#cbd5e1] border border-[#475569] rounded-xs text-[9px] font-bold cursor-pointer"
          >
            ✕ Cancel
          </button>
        </div>

        <p className="text-[10px] text-[#cbd5e1] leading-snug">
          A saved pilot named <b className="text-[#ffd27d]">{existingEntry.pilotName}</b> already
          exists with a different timestamp. Choose whether to overwrite the existing save or import
          this file under a new pilot name.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[9px]">
          <div className="p-2 bg-[#090d14] border border-[#334155] rounded-xs space-y-0.5">
            <div className="text-[8px] font-bold uppercase text-[#94a3b8]">Existing Roster Save</div>
            <div className="font-bold text-[#ffd27d] text-[10px] truncate">
              {existingEntry.pilotName}
            </div>
            <div className="text-[#7dd3fc]">
              Lv.{existingEntry.level} {(existingKit?.name || existingEntry.frameModel).toUpperCase()}
            </div>
            <div className="text-[#cbd5e1] truncate">
              Zone: {resolveZoneDisplay(existingEntry.areaId, existingEntry.room, devMode)}
            </div>
            <div className="text-[#94a3b8] tabular-nums">
              Playtime: {formatPilotPlaytime(existingEntry.playtimeSeconds ?? 0)}
            </div>
            <div className="text-[#fde68a] tabular-nums font-bold">
              Saved: {formatSaveTimestamp(existingEntry.updatedAt)}
            </div>
          </div>

          <div className="p-2 bg-[#090d14] border border-[#38bdf8]/60 rounded-xs space-y-0.5">
            <div className="text-[8px] font-bold uppercase text-[#38bdf8]">Imported Save File</div>
            <div className="font-bold text-[#ffd27d] text-[10px] truncate">{incoming.pilotName}</div>
            <div className="text-[#7dd3fc]">
              Lv.{incoming.level} {(incomingKit?.name || incoming.frameModel).toUpperCase()}
            </div>
            <div className="text-[#cbd5e1] truncate">
              Zone: {resolveZoneDisplay(incoming.areaId, incoming.room, devMode)}
            </div>
            <div className="text-[#94a3b8] tabular-nums">
              Playtime: {formatPilotPlaytime(incoming.playtimeSeconds)}
            </div>
            <div className="text-[#7dd3fc] tabular-nums font-bold">
              Saved:{' '}
              {incoming.savedAt !== null
                ? formatSaveTimestamp(incoming.savedAt)
                : 'No timestamp (Legacy)'}
            </div>
          </div>
        </div>

        {activeError && (
          <div className="px-2 py-1 bg-[#450a0a]/80 border border-[#ef4444]/70 text-[#fecaca] font-bold text-[9px] rounded-xs">
            {activeError}
          </div>
        )}

        {mode === 'choice' ? (
          <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1 border-t border-[#1e293b]">
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setLocalError(null);
                setMode('rename');
              }}
              className="px-3 py-1 bg-[#0284c7] hover:bg-[#0369a1] text-white border border-[#38bdf8] font-bold rounded-xs text-[10px] cursor-pointer"
            >
              + Create New Save
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                onOverwrite();
              }}
              className="px-3 py-1 bg-[#b45309] hover:bg-[#d97706] text-white border border-[#fbbf24] font-bold rounded-xs text-[10px] cursor-pointer"
            >
              Overwrite Existing Save
            </button>
          </div>
        ) : (
          <div className="space-y-1.5 pt-1 border-t border-[#1e293b]">
            <label className="block text-[9px] font-bold text-[#7dd3fc]">
              ENTER NEW PILOT NAME (REQUIRED · MAX 22 CHARS)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                maxLength={22}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (localError) setLocalError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirmCreateNew();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setMode('choice');
                  }
                }}
                placeholder="Enter unique pilot name..."
                className="flex-1 bg-[#020617] border border-[#38bdf8] focus:border-[#fde047] rounded-xs px-2.5 py-1 text-[11px] text-white font-mono outline-none"
              />
              <button
                type="button"
                onClick={handleConfirmCreateNew}
                className="px-3 py-1 bg-[#16a34a] hover:bg-[#15803d] text-white border border-[#4ade80] font-bold rounded-xs text-[10px] cursor-pointer shrink-0"
              >
                Create Save
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playMenuBeep();
                  setLocalError(null);
                  setMode('choice');
                }}
                className="px-2 py-1 bg-[#1e293b] hover:bg-[#334155] text-[#cbd5e1] border border-[#475569] font-bold rounded-xs text-[9px] cursor-pointer shrink-0"
              >
                Back
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
