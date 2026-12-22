/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import { ORION_BUILD_LABEL } from '../../constants';
import { DEFAULT_CALLSIGNS, TRAIT_LIST, TRAIT_REGISTRY } from '../../database/characters';
import { getClassUtilityDefinition } from '../../database/equipment';
import {
  GEMSTONE_REGISTRY,
  TRAIT_FUNDING_GEMS,
} from '../../database/progression';
import {
  applyTraitLineProfile,
  createNewPilotGame,
  deletePilotFromRoster,
  exportOrionPilotSaveFile,
  formatOrionLoreLabel,
  formatOrionSaveFilename,
  formatPilotPlaytime,
  formatSaveTimestamp,
  getOrionGraphicsSettings,
  getOrionRoomsRef,
  importOrionPilotSaveJson,
  loadPilotFromRoster,
  loadPilotRoster,
  notifyOrionStateChange,
  OrionSaveImportConflict,
  resetPilotPlaytimeClock,
  toggleTrainingSandboxRoom,
} from '../../systems';
import { OrionSavedPilotEntry, OrionState } from '../../types';
import { OrionSaveImportConflictModal } from '../OrionSaveImportConflictModal';
import { OrionPatchNotesPanel } from '../settings/OrionPatchNotesPanel';
import { OrionSettingsPanel } from '../settings/OrionSettingsPanel';
import { ORION_LOGO_BASE64, ORION_MENU_BG_BASE64 } from './titleMenuAssets';

/**
 * Subview identifier for the Project Orion Title Menu (`'root'` main stack, `'new'` pilot bonding,
 * `'load'` saved pilot roster, `'options'` display and vision radius settings, or `'patch_notes'`).
 */
export type TitleMenuView = 'root' | 'new' | 'load' | 'options' | 'patch_notes';

interface HudTitleModalProps {
  state: OrionState;
  setShowPilotModal: (show: boolean) => void;
  canResumeCockpit?: boolean;
  forceRerender: () => void;
}

const MAIN_MENU_ITEMS: Array<{
  id: 'new' | 'continue' | 'load' | 'training' | 'options' | 'patch_notes';
  label: string;
}> = [
  { id: 'new', label: 'New' },
  { id: 'continue', label: 'Continue' },
  { id: 'load', label: 'Load' },
  { id: 'training', label: 'Training' },
  { id: 'options', label: 'Options' },
  { id: 'patch_notes', label: 'Patch Notes' },
];

/**
 * Toggles the player into or out of the `"-4,0"` Training Sandbox room (`10 x 9` tiles),
 * saving and restoring `state.preTrainingReturnAnchor` when entering/leaving from the field.
 * Mutates `state: OrionState` in place.
 */
export function enterTrainingSandboxRoom(state: OrionState): void {
  const rooms = getOrionRoomsRef() || {};
  const wasAtTitle = Boolean(state.atTitleMenu);
  state.atTitleMenu = false;
  state.titleMenuSubView = 'root';
  if (wasAtTitle && state.room === '-4,0') {
    state.room = '-3,0';
  }
  toggleTrainingSandboxRoom(rooms, state);
}

/**
 * Renders the Project Orion Title & Pilot Menu modal (`New`, `Load`, `Training`, `Options`).
 * Supports both the React overlay HUD and pixel canvas HUD modes when `state.atTitleMenu` is active.
 * Mutates `state: OrionState` (`titleMenuCursor`, `titleMenuSubView`, `pilotName`, `baseLight`, etc.).
 */
export const HudTitleModal: React.FC<HudTitleModalProps> = ({
  state,
  setShowPilotModal,
  canResumeCockpit = false,
  forceRerender,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const saveImportInputRef = useRef<HTMLInputElement | null>(null);
  const saveFeedbackTimerRef = useRef<number | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [pendingImportConflict, setPendingImportConflict] = useState<{
    rawText: string;
    conflict: OrionSaveImportConflict;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (saveFeedbackTimerRef.current !== null) {
        window.clearTimeout(saveFeedbackTimerRef.current);
        saveFeedbackTimerRef.current = null;
      }
    };
  }, []);

  const subView: TitleMenuView = state.titleMenuSubView || 'root';
  const setSubView = (nextView: TitleMenuView) => {
    state.titleMenuSubView = nextView;
    forceRerender();
  };

  const roster = loadPilotRoster();
  const devMode = getOrionGraphicsSettings().devModeEnabled;
  const activeTrait = state.traitLine || 'Warrior';
  const traitProfile = TRAIT_REGISTRY[activeTrait] || TRAIT_REGISTRY.Warrior;
  const utilDef = getClassUtilityDefinition(undefined, activeTrait);
  const cursorIndex = Math.max(0, Math.min(MAIN_MENU_ITEMS.length - 1, state.titleMenuCursor ?? 0));
  const loadCursor = Math.max(
    0,
    Math.min(Math.max(0, roster.length - 1), state.titleMenuLoadCursor ?? 0)
  );

  const showSaveFeedback = (msg: string) => {
    setSaveFeedback(msg);
    if (saveFeedbackTimerRef.current !== null) {
      window.clearTimeout(saveFeedbackTimerRef.current);
    }
    saveFeedbackTimerRef.current = window.setTimeout(() => {
      saveFeedbackTimerRef.current = null;
      setSaveFeedback((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleExportPilotEntry = (entry: OrionSavedPilotEntry) => {
    soundSystem.playSelect();
    const filename = exportOrionPilotSaveFile(entry);
    if (filename) {
      showSaveFeedback(`EXPORTED ${filename}`);
    } else {
      showSaveFeedback('EXPORT FAILED');
    }
  };

  const handleImportSaveFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const res = importOrionPilotSaveJson(content, state, false);
      if (res.ok && res.entry) {
        soundSystem.playPowerup();
        state.titleMenuLoadCursor = 0;
        showSaveFeedback(
          res.overwroteIdentical
            ? `UPDATED IDENTICAL SAVE "${res.entry.pilotName.toUpperCase()}" (${formatSaveTimestamp(res.entry.updatedAt)})`
            : `IMPORTED "${res.entry.pilotName.toUpperCase()}" (${formatOrionSaveFilename(res.entry.pilotName)})`
        );
        forceRerender();
      } else if (res.conflict) {
        soundSystem.playSelect();
        setPendingImportConflict({
          rawText: content,
          conflict: res.conflict,
          error: null,
        });
      } else {
        soundSystem.playMenuBeep();
        showSaveFeedback(res.error || 'FAILED TO IMPORT .SAVE / .JSON FILE');
      }
    };
    reader.readAsText(file);
  };

  const handleResolveImportConflict = (
    resolution: { mode: 'overwrite' } | { mode: 'create_new'; newPilotName: string }
  ) => {
    if (!pendingImportConflict) return;
    const res = importOrionPilotSaveJson(pendingImportConflict.rawText, state, false, resolution);
    if (res.ok && res.entry) {
      soundSystem.playPowerup();
      state.titleMenuLoadCursor = 0;
      setPendingImportConflict(null);
      showSaveFeedback(
        resolution.mode === 'overwrite'
          ? `OVERWROTE "${res.entry.pilotName.toUpperCase()}" (${formatSaveTimestamp(res.entry.updatedAt)})`
          : `CREATED NEW SAVE "${res.entry.pilotName.toUpperCase()}"`
      );
      forceRerender();
    } else {
      soundSystem.playMenuBeep();
      setPendingImportConflict((prev) =>
        prev ? { ...prev, error: res.error || 'IMPORT RESOLUTION FAILED' } : null
      );
    }
  };

  // Paint the menu-example-001_6511d310.png backdrop onto a pixel canvas and seamlessly
  // reconstruct the dithered moonlit sky behind the static example text column (x: 21%..45%)
  // so only our interactive 4-item menu (New, Load, Training, Options — without Editor) is shown.
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const img = new Image();
    img.src = ORION_MENU_BG_BASE64;
    img.onload = () => {
      const w = img.naturalWidth || 690;
      const h = img.naturalHeight || 294;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, w, h);

      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;

      // Clean the baked left-edge logo (x: 0%..20%, y: 4%..42%) so it never clips when cropped to 10:9,
      // replacing it with the seamless dithered sky band so our standalone ORION_LOGO_BASE64 renders cleanly.
      const logoClearXEnd = Math.floor(w * 0.20);
      const logoClearYEnd = Math.floor(h * 0.42);
      const skyPatchX = Math.floor(w * 0.195);
      for (let y = Math.floor(h * 0.03); y < logoClearYEnd; y++) {
        for (let x = 0; x < logoClearXEnd; x++) {
          const idx = (y * w + x) * 4;
          const sX = Math.min(w - 1, skyPatchX + (x % 10));
          const sIdx = (y * w + sX) * 4;
          data[idx] = data[sIdx];
          data[idx + 1] = data[sIdx + 1];
          data[idx + 2] = data[sIdx + 2];
        }
      }

      // Clean the baked static menu text column (x: 21.5%..45.5%, y: 4%..98%)
      // by sampling the horizontal dithered sky/tree bands just outside the glyph strokes.
      const xStart = Math.floor(w * 0.215);
      const xEnd = Math.floor(w * 0.455);
      const leftAnchorX = Math.floor(w * 0.202);
      const rightAnchorX = Math.floor(w * 0.468);

      for (let y = Math.floor(h * 0.04); y < Math.floor(h * 0.98); y++) {
        for (let x = xStart; x <= xEnd; x++) {
          const idx = (y * w + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          const isRoyalBlueOutline = b > 140 && b - r > 45;
          const isBrightGlyphFill = r > 192 && g > 186 && b > 155;

          if (isRoyalBlueOutline || isBrightGlyphFill) {
            const t = (x - xStart) / Math.max(1, xEnd - xStart);
            const ditherOffset = ((x & 1) * 2 + (y & 1)) - 1;
            const sampleX =
              t < 0.42
                ? Math.max(0, leftAnchorX + (x & 3))
                : Math.min(w - 1, rightAnchorX - (x & 3));
            const sampleY = Math.max(0, Math.min(h - 1, y + ditherOffset));
            const sIdx = (sampleY * w + sampleX) * 4;
            data[idx] = data[sIdx];
            data[idx + 1] = data[sIdx + 1];
            data[idx + 2] = data[sIdx + 2];
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    };
  }, []);

  const handleSelectMenuItem = (
    id: 'new' | 'continue' | 'load' | 'training' | 'options' | 'patch_notes',
    idx: number
  ) => {
    state.titleMenuCursor = idx;
    if (id === 'new') {
      soundSystem.playSelect();
      setSubView('new');
    } else if (id === 'continue') {
      if (roster.length > 0 && loadPilotFromRoster(state, roster[0].pilotId)) {
        soundSystem.playPowerup();
        state.atTitleMenu = false;
        state.titleMenuSubView = 'root';
        resetPilotPlaytimeClock(state);
        setShowPilotModal(false);
        notifyOrionStateChange();
      } else {
        soundSystem.playSelect();
        setSubView('new');
      }
    } else if (id === 'load') {
      soundSystem.playSelect();
      state.titleMenuLoadCursor = 0;
      setSubView('load');
    } else if (id === 'training') {
      enterTrainingSandboxRoom(state);
      setShowPilotModal(false);
    } else if (id === 'options') {
      soundSystem.playSelect();
      state.titleMenuOptionCursor = 0;
      setSubView('options');
    } else if (id === 'patch_notes') {
      soundSystem.playSelect();
      setSubView('patch_notes');
    }
    forceRerender();
  };

  return (
    <aside
      data-universal-menu="true"
      aria-label="Project Orion Main Menu"
      className="absolute inset-0 z-40 pointer-events-auto bg-[#05070a] flex flex-col justify-between select-none font-mono text-[#e2e8f0] overflow-hidden"
    >
      {/* Hidden File Input for .save / .json Save Import */}
      <input
        ref={saveImportInputRef}
        type="file"
        accept=".save,.json,application/json"
        onChange={handleImportSaveFileChange}
        className="hidden"
      />

      {/* Dithered Moonlit Tree Backdrop — Fitted inside frame with letterbox bars */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center bg-[#05070a] pointer-events-none"
      >
        <canvas
          ref={bgCanvasRef}
          aria-hidden="true"
          className="w-full h-auto max-h-full aspect-[690/294] object-contain object-center pointer-events-none [image-rendering:pixelated] shadow-[0_0_24px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* Subtle dark vignette for legibility when in subviews */}
      {subView !== 'root' && (
        <div className="absolute inset-0 bg-[#07050c]/86 backdrop-blur-[1px] pointer-events-none" />
      )}

      {/* ROOT MAIN MENU VIEW */}
      {subView === 'root' ? (
        <div
          key="title-subview-root"
          data-menu-scope="true"
          className="relative z-10 flex-1 flex flex-col justify-between p-3 sm:p-4"
        >
          {/* Top Bar: Left Project Orion Pixel Logo & Build Version + Right Quick Resume Strip */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col items-start">
              <img
                src={ORION_LOGO_BASE64}
                alt="Project Orion"
                className="w-24 sm:w-28 md:w-32 aspect-[80/58] object-cover object-top pointer-events-none [image-rendering:pixelated] drop-shadow-[0_2px_0_rgba(18,11,24,0.85)]"
              />
              <span
                aria-label={`Build version ${ORION_BUILD_LABEL}`}
                className="mt-1 px-1.5 py-0.5 bg-[#090612]/90 border border-[#475569]/85 rounded-xs text-[9px] sm:text-[10px] font-mono font-bold tracking-wider leading-none text-[#f8fafc] pointer-events-none select-none shadow-[0_1px_0_rgba(0,0,0,0.85)]"
              >
                {ORION_BUILD_LABEL}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 flex-wrap">
              {canResumeCockpit && (
                <button
                  type="button"
                  data-menu-back="true"
                  data-menu-secondary="true"
                  onClick={() => {
                    soundSystem.playMenuBeep();
                    state.atTitleMenu = false;
                    state.titleMenuSubView = 'root';
                    resetPilotPlaytimeClock(state);
                    setShowPilotModal(false);
                    notifyOrionStateChange();
                    forceRerender();
                  }}
                  className="px-2 py-1 bg-[#1e1b2e]/90 hover:bg-[#332d4d] text-[#fde047] border border-[#6366f1]/60 rounded-xs text-[9px] font-bold cursor-pointer"
                >
                  ✕ RESUME COCKPIT
                </button>
              )}
            </div>
          </div>

          {/* Left-Center Vertical Menu Stack (New, Continue, Load, Training, Options) */}
          <nav
            aria-label="Primary Title Navigation"
            className="my-auto pl-[10%] sm:pl-[14%] flex flex-col items-start gap-1.5 sm:gap-2"
          >
            {MAIN_MENU_ITEMS.map((item, idx) => {
              const isSelected = cursorIndex === idx;
              const isContinueDisabled = item.id === 'continue' && roster.length === 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-menu-autofocus={idx === cursorIndex ? 'true' : undefined}
                  onFocus={() => {
                    if (state.titleMenuCursor !== idx) {
                      state.titleMenuCursor = idx;
                      soundSystem.playMenuBeep();
                      forceRerender();
                    }
                  }}
                  onMouseEnter={() => {
                    if (state.titleMenuCursor !== idx) {
                      state.titleMenuCursor = idx;
                      soundSystem.playMenuBeep();
                      forceRerender();
                    }
                  }}
                  onClick={() => handleSelectMenuItem(item.id, idx)}
                  className={`group relative text-left font-black tracking-wide text-[12px] sm:text-[13px] leading-none px-2 py-0.5 cursor-pointer transition-transform duration-75 ${
                    isSelected
                      ? 'text-white translate-x-1 [text-shadow:-2px_-2px_0_#1d4ed8,2px_-2px_0_#1d4ed8,-2px_2px_0_#1d4ed8,2px_2px_0_#1d4ed8,0_3px_0_#1e3a8a]'
                      : isContinueDisabled
                        ? 'text-[#94a3b8]/75 hover:text-[#cbd5e1] [text-shadow:-1px_-1px_0_#1e1624,2px_2px_0_#120b18]'
                        : 'text-[#d6ceb8] hover:text-white [text-shadow:-1px_-1px_0_#1e1624,2px_2px_0_#120b18]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'continue' &&
                    (roster.length > 0 ? (
                      <span className="ml-2 align-middle text-[9px] font-mono font-bold px-1.5 py-0.5 bg-[#0b1329]/95 text-[#93c5fd] border border-[#3b82f6]/70 rounded-xs [text-shadow:none]">
                        ▶ {roster[0].pilotName.toUpperCase()} (LV.{roster[0].level})
                      </span>
                    ) : (
                      <span className="ml-2 align-middle text-[9px] font-mono font-bold px-1.5 py-0.5 bg-[#1e1b2e]/75 text-[#64748b] border border-[#334155]/60 rounded-xs [text-shadow:none]">
                        NO SAVE
                      </span>
                    ))}
                  {item.id === 'load' && roster.length > 0 && (
                    <span className="ml-2 align-middle text-[9px] font-mono font-bold px-1.5 py-0.5 bg-[#1e1b2e]/90 text-[#93c5fd] border border-[#3b82f6]/50 rounded-xs [text-shadow:none]">
                      {roster.length}
                    </span>
                  )}
                  {item.id === 'training' && isSelected && (
                    <span className="ml-2 align-middle text-[9px] font-mono font-bold px-1.5 py-0.5 bg-[#1d4ed8]/90 text-white border border-[#93c5fd] rounded-xs [text-shadow:none]">
                      {devMode ? 'SANDBOX [-4,0]' : 'SANDBOX'}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bottom Control Legend */}
          <div className="flex items-center justify-between text-[9px] text-[#cbd5e1]/90 bg-[#090612]/75 border border-[#2e233d] px-2.5 py-1 rounded-xs">
            <span>[↑/↓] NAVIGATE · [A / CLICK] OPEN SELECTION</span>
            <span>{devMode ? 'BELLDOR EXPEDITION · u00 COSMOS' : 'BELLDOR EXPEDITION · COSMOS'}</span>
          </div>
        </div>
      ) : (
        /* SUBVIEWS: NEW PILOT / LOAD ROSTER / OPTIONS */
        <div
          key={`title-subview-${subView}`}
          data-menu-scope="true"
          className={`relative z-10 flex-1 min-h-0 flex flex-col justify-between p-2.5 sm:p-3.5 ${
            subView === 'options' || subView === 'patch_notes'
              ? 'overflow-hidden'
              : 'overflow-y-auto'
          }`}
        >
          {/* Subview Top Bar */}
          <div className="border-b border-[#334155] pb-2 mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-menu-back="true"
                onClick={() => {
                  soundSystem.playMenuBeep();
                  setSubView('root');
                }}
                className="px-2 py-0.5 bg-[#1e293b] hover:bg-[#334155] text-[#f8fafc] border border-[#475569] rounded-xs text-[10px] font-bold cursor-pointer"
              >
                ← MAIN MENU [B]
              </button>
              <span className="text-[12px] sm:text-[13px] font-black tracking-wider text-[#ffd27d]">
                {subView === 'new'
                  ? 'NEW GAME — PILOT & MECH FRAME BONDING'
                  : subView === 'load'
                    ? `LOAD GAME — SAVED PILOT ROSTER (${roster.length})`
                    : subView === 'patch_notes'
                      ? `PATCH NOTES — ${ORION_BUILD_LABEL} 5-TIER MARTIAL CODICES`
                      : 'SETTINGS — CONTROLS, GRAPHICS & AUDIO'}
              </span>
            </div>
            {subView === 'load' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundSystem.playSelect();
                    saveImportInputRef.current?.click();
                  }}
                  className="px-2.5 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#38bdf8] border border-[#38bdf8]/60 rounded-xs text-[10px] font-bold cursor-pointer"
                  title="Import an ORION_Character_name.save or .json file"
                >
                  📥 IMPORT .SAVE / .JSON
                </button>
              </div>
            )}
          </div>

          {subView === 'new' && (
            <div className="flex-1 flex flex-col justify-between space-y-2 text-[10px]">
              {/* Step 1: Starting Loadout Kit Selection */}
              <div>
                <div className="text-[9px] font-bold text-[#94a3b8] mb-1">
                  STEP 1 — SELECT STARTING LOADOUT KIT & MECH FRAME ([←/→] OR CLICK)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {TRAIT_LIST.map((t) => {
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
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#ffd27d] text-[10px]">{t.name}</span>
                          <span className="text-[9px] px-1 bg-[#0f172a] text-[#38bdf8] border border-[#1e293b] rounded-xs font-bold">
                            {t.reactor}
                          </span>
                        </div>
                        <div className="text-[9px] text-[#cbd5e1] mt-0.5 truncate">
                          {t.frameModel} · {(t.weightClass || 'medium').toUpperCase()}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Frame Specification Card */}
              <div className="p-2 bg-[#0b111e]/95 border border-[#334155] rounded-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#38bdf8] text-[10px]">
                    FRAME: {traitProfile.frameModel} — {traitProfile.name.toUpperCase()}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-[#1e293b] text-[#facc15] rounded-xs font-bold">
                    BASE LOAD: {(traitProfile.weightClass || 'medium').toUpperCase()}
                    {devMode ? ' · INTEGRITY: 200 HP' : ''}
                  </span>
                </div>
                <div className="text-[9px] text-[#cbd5e1] leading-snug">
                  {traitProfile.identity}
                </div>
                <div className="grid grid-cols-4 gap-1 pt-0.5 text-[9px]">
                  <div className="p-1 bg-[#090d16] border border-[#1e293b] rounded-xs">
                    <div className="text-[#94a3b8]">LAYER 1 SHIELD</div>
                    <div className="text-[#7dd3fc] font-bold">
                      {devMode
                        ? `${traitProfile.baseShield.capacity} (${traitProfile.baseShield.type.toUpperCase()})`
                        : traitProfile.baseShield.type.toUpperCase()}
                    </div>
                  </div>
                  <div className="p-1 bg-[#090d16] border border-[#1e293b] rounded-xs">
                    <div className="text-[#94a3b8]">LAYER 2 ARMOR</div>
                    <div className="text-[#fbbf24] font-bold">
                      {devMode
                        ? `${traitProfile.baseArmor.type} (${traitProfile.baseArmor.durability} DUR)`
                        : traitProfile.baseArmor.type}
                    </div>
                  </div>
                  <div className="p-1 bg-[#090d16] border border-[#1e293b] rounded-xs">
                    <div className="text-[#94a3b8]">LV.6 UTILITY [ACT 6]</div>
                    <div className="text-[#4ade80] font-bold truncate">{utilDef.shortLabel}</div>
                  </div>
                  <div className="p-1 bg-[#090d16] border border-[#1e293b] rounded-xs">
                    <div className="text-[#94a3b8]">STARTER GEM POUCH</div>
                    {(() => {
                      const [tGemId, rGemId] = TRAIT_FUNDING_GEMS[activeTrait] || [
                        'spinel',
                        'hematite',
                      ];
                      const tGem = GEMSTONE_REGISTRY[tGemId];
                      const rGem = GEMSTONE_REGISTRY[rGemId];
                      return (
                        <div className="font-bold text-[#f8fafc] truncate">
                          ◆ {tGem.name} + ◆ {rGem.name}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Step 2: Pilot Callsign & Deploy */}
              <div className="p-2 bg-[#0b111e]/95 border border-[#3b82f6]/60 rounded-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[9px] font-bold text-[#ffd27d]">
                    STEP 2 — ENTER PILOT CALLSIGN & DEPLOY ([A] TO LAUNCH)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      soundSystem.playMenuBeep();
                      state.pilotName = DEFAULT_CALLSIGNS[activeTrait];
                      notifyOrionStateChange();
                    }}
                    className="text-[9px] text-[#38bdf8] hover:underline cursor-pointer"
                  >
                    Reset Callsign ({DEFAULT_CALLSIGNS[activeTrait]})
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={22}
                    value={state.pilotName}
                    onChange={(e) => {
                      state.pilotName = e.target.value;
                      forceRerender();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === 'Escape') {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                    placeholder="Enter Pilot Name..."
                    className="flex-1 bg-[#020617] border border-[#475569] focus:border-[#3b82f6] rounded-xs px-2.5 py-1.5 text-[11px] text-white font-mono outline-none"
                  />
                  <button
                    type="button"
                    data-menu-autofocus="true"
                    onClick={() => {
                      const finalName =
                        state.pilotName.trim() || DEFAULT_CALLSIGNS[activeTrait];
                      createNewPilotGame(state, activeTrait, finalName);
                      state.atTitleMenu = false;
                      state.titleMenuSubView = 'root';
                      setShowPilotModal(false);
                      soundSystem.playPowerup();
                      notifyOrionStateChange();
                      forceRerender();
                    }}
                    className="px-3.5 py-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white border border-[#93c5fd] font-black text-[11px] rounded-xs shadow-md cursor-pointer shrink-0"
                  >
                    🚀 DEPLOY LV.1 (THE BOG)
                  </button>
                </div>
              </div>
            </div>
          )}

          {subView === 'load' && (
            <div className="flex-1 flex flex-col justify-between space-y-2 text-[10px]">
              <div className="space-y-1.5">
                {saveFeedback && (
                  <div className="py-1 px-2.5 bg-[#0f172a] border border-[#38bdf8] text-[#7dd3fc] text-center font-bold text-[10px] rounded-xs">
                    {saveFeedback}
                  </div>
                )}
                {roster.length === 0 ? (
                  <div className="p-6 bg-[#0b111e]/95 border border-[#1e293b] rounded-xs text-center space-y-2">
                    <div className="text-[#94a3b8]">
                      No saved pilots found in localStorage roster yet.
                    </div>
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <button
                        type="button"
                        data-menu-autofocus="true"
                        onClick={() => {
                          setSubView('new');
                        }}
                        className="px-3 py-1 bg-[#2563eb] text-white border border-[#93c5fd] font-bold rounded-xs text-[10px] cursor-pointer"
                      >
                        + CREATE YOUR FIRST PILOT
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundSystem.playSelect();
                          saveImportInputRef.current?.click();
                        }}
                        className="px-3 py-1 bg-[#0f172a] hover:bg-[#1e293b] text-[#38bdf8] border border-[#38bdf8]/60 font-bold rounded-xs text-[10px] cursor-pointer"
                      >
                        📥 IMPORT .SAVE / .JSON
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-1">
                    {roster.map((entry, idx) => {
                      const isRowSel = idx === loadCursor;
                      const rawZoneLabel =
                        entry.areaId === 'camelot_border_town'
                          ? 'Camelot Border Town'
                          : entry.room === '-4,0'
                            ? 'Training Sandbox [-4,0]'
                            : 'The Bog';
                      const zoneLabel = formatOrionLoreLabel(rawZoneLabel, devMode);
                      const kitProfile = TRAIT_REGISTRY[entry.traitLine];
                      const saveFileName = formatOrionSaveFilename(entry.pilotName);
                      return (
                        <div
                          key={entry.pilotId}
                          onClick={() => {
                            state.titleMenuLoadCursor = idx;
                            forceRerender();
                          }}
                          className={`p-2 rounded-xs flex items-center justify-between gap-2 border ${
                            isRowSel
                              ? 'bg-[#1e293b] border-[#3b82f6]'
                              : 'bg-[#0b111e]/95 border-[#334155]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-[11px] text-[#ffd27d] truncate">
                                {entry.pilotName}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.2 bg-[#090d16] text-[#38bdf8] border border-[#1e293b] rounded-xs font-bold">
                                LV.{entry.level} {(kitProfile?.name || entry.frameModel).toUpperCase()}
                              </span>
                              <span className="text-[9px] text-[#94a3b8]">
                                [{entry.frameModel} · {entry.reactor}]
                              </span>
                            </div>
                            <div className="text-[9px] text-[#94a3b8] mt-0.5 truncate">
                              Zone: <span className="text-[#cbd5e1]">{zoneLabel}</span>
                              {devMode ? ` (${entry.room})` : ''} · Saved:{' '}
                              <span className="text-[#fde68a] tabular-nums">
                                {formatSaveTimestamp(entry.updatedAt)}
                              </span>
                              {typeof entry.playtimeSeconds === 'number' && (
                                <>
                                  {' '}
                                  ·{' '}
                                  <span className="text-[#7dd3fc] tabular-nums">
                                    {formatPilotPlaytime(entry.playtimeSeconds)}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              data-menu-autofocus={isRowSel ? 'true' : undefined}
                              onFocus={() => {
                                if (state.titleMenuLoadCursor !== idx) {
                                  state.titleMenuLoadCursor = idx;
                                  forceRerender();
                                }
                              }}
                              onClick={() => {
                                if (loadPilotFromRoster(state, entry.pilotId)) {
                                  state.atTitleMenu = false;
                                  state.titleMenuSubView = 'root';
                                  setShowPilotModal(false);
                                  soundSystem.playPowerup();
                                  notifyOrionStateChange();
                                  forceRerender();
                                }
                              }}
                              className="px-2.5 py-1 bg-[#2563eb] hover:bg-[#1d4ed8] text-white border border-[#93c5fd] font-bold rounded-xs text-[10px] cursor-pointer"
                            >
                              ▶ LOAD [A]
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExportPilotEntry(entry);
                              }}
                              className="px-2 py-1 bg-[#0f172a] hover:bg-[#1e293b] text-[#4ade80] font-bold rounded-xs text-[9px] border border-[#22c55e]/50 cursor-pointer"
                              title={`Export ${saveFileName}`}
                            >
                              📤 .SAVE
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                soundSystem.playMenuBeep();
                                deletePilotFromRoster(entry.pilotId);
                                forceRerender();
                              }}
                              className="px-2 py-1 bg-[#1e293b] hover:bg-[#7f1d1d] text-[#fca5a5] font-bold rounded-xs text-[9px] border border-[#334155] cursor-pointer"
                              title="Delete Pilot from Roster"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {subView === 'options' && (
            <OrionSettingsPanel
              onNotifyToast={(msg) => {
                state.toastText = msg;
                state.toastTimer = 2.0;
                forceRerender();
              }}
            />
          )}

          {subView === 'patch_notes' && (
            <OrionPatchNotesPanel onBack={() => setSubView('root')} />
          )}
        </div>
      )}

      {pendingImportConflict && (
        <OrionSaveImportConflictModal
          conflict={pendingImportConflict.conflict}
          errorMessage={pendingImportConflict.error}
          onOverwrite={() => handleResolveImportConflict({ mode: 'overwrite' })}
          onCreateNew={(newPilotName) =>
            handleResolveImportConflict({ mode: 'create_new', newPilotName })
          }
          onCancel={() => setPendingImportConflict(null)}
        />
      )}
    </aside>
  );
};
