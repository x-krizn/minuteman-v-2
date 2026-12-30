/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { soundSystem } from '../../../engine/core/soundSystem';
import {
  formatPromptControlLabels,
  subscribeControlBindings,
} from '../../../engine/input/inputBindingsStore';
import {
  executeContextMenuOption,
  formatOrionLoreLabel,
  getOrionGraphicsSettings,
  getOrionRoomsRef,
  getOrionStateRef,
  spawnParticles,
  subscribeOrionGraphicsSettings,
  subscribeOrionStateChange,
  toggleOrionDevMode,
} from '../systems';
import { HudDefenseBars } from './hud/HudDefenseBars';
import {
  HudSkillDeck,
  OUTLINED_TEXT,
} from './hud/HudSkillDeck';
import { MechCockpitHud } from './hud/MechCockpitHud';
import { HudTitleModal } from './hud/HudTitleModal';
import { CampfireGemExchangeModal } from './hud/CampfireGemExchangeModal';
import { OrionVendorModal } from './hud/OrionVendorModal';
import { SatchelWorldTab } from './satchel/SatchelWorldTab';

/**
 * Synchronizes the visibility of the shell's floating corner buttons (`FULLSCREEN` and `PAD`)
 * inside `#screen-viewport` so they are hidden during standard play and revealed in Developer Mode.
 */
function syncViewportShellCornerControls(devMode: boolean): void {
  if (typeof document === 'undefined') return;
  const cornerButtons = document.querySelectorAll<HTMLElement>(
    '#screen-viewport button[title*="Fullscreen"], #screen-viewport button[title*="Virtual Gamepad Layout"]'
  );
  cornerButtons.forEach((btn) => {
    if (devMode) {
      btn.classList.remove('hidden');
    } else {
      btn.classList.add('hidden');
    }
  });
}

/**
 * Orchestrates the crisp retro-modern React HUD (both `Full Tactical` and `Compact Retro` modes),
 * the Title Menu modal (`atTitleMenu`), the Cosmic World Map modal (`worldMapModalMode`),
 * and the global Developer Mode keyboard shortcut (`F3` / `` ` ``).
 * Supports both HUD modes and mutates `state: OrionState` when opening/closing modals or executing context menu options.
 */
export const OrionHud: React.FC = () => {
  const [, setTick] = useState(0);
  const [showPilotModal, setShowPilotModal] = useState(false);
  const [devMode, setDevMode] = useState<boolean>(
    () => getOrionGraphicsSettings().devModeEnabled
  );
  const [hudStyle, setHudStyle] = useState<'classic' | 'mech'>(
    () => getOrionGraphicsSettings().hudStyle
  );

  useEffect(() => {
    let animId = 0;
    let cancelled = false;
    let lastTime = 0;
    const unsubState = subscribeOrionStateChange(() => {
      if (!cancelled) {
        setTick((prev) => (prev + 1) % 10000);
      }
    });
    const unsubBindings = subscribeControlBindings(() => {
      if (!cancelled) {
        setTick((prev) => (prev + 1) % 10000);
      }
    });
    const unsubGfx = subscribeOrionGraphicsSettings((next) => {
      if (!cancelled) {
        setDevMode(next.devModeEnabled);
        setHudStyle(next.hudStyle);
        syncViewportShellCornerControls(next.devModeEnabled);
        setTick((prev) => (prev + 1) % 10000);
      }
    });

    syncViewportShellCornerControls(getOrionGraphicsSettings().devModeEnabled);

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isTyping =
        activeEl?.tagName === 'TEXTAREA' ||
        (activeEl instanceof HTMLInputElement &&
          ['text', 'search', 'password', 'email', 'url', 'tel', 'number'].includes(
            (activeEl.type || 'text').toLowerCase()
          ));
      if (isTyping) return;

      if (e.code === 'F3' || e.code === 'Backquote') {
        e.preventDefault();
        const nextDev = toggleOrionDevMode();
        soundSystem.playSelect();
        const st = getOrionStateRef();
        if (st) {
          st.toastText = nextDev
            ? 'DEV TELEMETRY: ENABLED [F3 / `]'
            : 'DEV TELEMETRY: HIDDEN [F3 / `]';
          st.toastTimer = 2.0;
        }
        setTick((prev) => (prev + 1) % 10000);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    const scheduleNextFrame = () => {
      if (!cancelled) {
        animId = requestAnimationFrame(loop);
      }
    };
    const loop = (t: number) => {
      if (cancelled) return;
      if (t - lastTime >= 32) {
        lastTime = t;
        setTick((prev) => (prev + 1) % 10000);
      }
      scheduleNextFrame();
    };
    scheduleNextFrame();
    return () => {
      cancelled = true;
      unsubState();
      unsubBindings();
      unsubGfx();
      window.removeEventListener('keydown', handleKeyDown);
      syncViewportShellCornerControls(true);
      cancelAnimationFrame(animId);
    };
  }, []);

  const state = getOrionStateRef();
  if (!state) return null;

  const isTitleMenuOpen = Boolean(state.atTitleMenu) || showPilotModal;

  if (isTitleMenuOpen) {
    return (
      <HudTitleModal
        state={state}
        setShowPilotModal={setShowPilotModal}
        canResumeCockpit={showPilotModal}
        forceRerender={() => setTick((t) => t + 1)}
      />
    );
  }

  if (state.activeVendorModal) {
    return (
      <OrionVendorModal
        state={state}
        initialVendorId={state.activeVendorModal}
        isAnvilForgeMode={state.activeVendorModalScope === 'anvil_forge'}
        onClose={() => {
          state.activeVendorModal = null;
          state.activeVendorModalScope = null;
          setTick((t) => t + 1);
        }}
      />
    );
  }

  if (state.campfireGemExchangeOpen) {
    return (
      <CampfireGemExchangeModal
        state={state}
        onClose={() => {
          state.campfireGemExchangeOpen = false;
          setTick((t) => t + 1);
        }}
      />
    );
  }

  // If the Planet Map ('campfire') or Æther Map ('waygate') modal was opened via in-world interaction
  if (state.worldMapModalMode && state.worldMapModalMode !== 'none') {
    const isCheatMode =
      devMode && (state.room === '-4,0' || Boolean(state.bypassProgressionGates));
    const modalHeaderTitle =
      state.worldMapModalMode === 'campfire'
        ? 'PLANET MAP — CAMPFIRE TRAVEL NETWORK'
        : state.worldMapModalMode === 'waygate'
          ? 'ÆTHER MAP — COLOSSAL WAYGATE NETWORK'
          : 'LOCAL MINI-MAP — EXPLORATION CARTOGRAPHY';
    return (
      <aside
        data-universal-menu="true"
        aria-label={modalHeaderTitle}
        className="absolute inset-0 z-40 pointer-events-auto bg-[#05070a]/95 backdrop-blur-xs flex flex-col p-2.5 sm:p-3 overflow-hidden select-none font-mono text-[#e2e8f0]"
      >
        <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[#1e293b]">
          <div className="flex items-center gap-2">
            <span
              className={`text-[12px] sm:text-[13px] font-black tracking-wider ${
                state.worldMapModalMode === 'campfire'
                  ? 'text-[#fde047]'
                  : state.worldMapModalMode === 'waygate'
                    ? 'text-[#e9d5ff]'
                    : 'text-[#7dd3fc]'
              }`}
            >
              {formatOrionLoreLabel(modalHeaderTitle, devMode)}
            </span>
          </div>
          <button
            type="button"
            data-menu-back="true"
            onClick={() => {
              state.worldMapModalMode = 'none';
              soundSystem.playMenuBeep();
              setTick((t) => t + 1);
            }}
            className="px-2 py-0.5 bg-[#1e293b] hover:bg-[#334155] text-[#facc15] border border-[#475569] rounded-xs text-[10px] font-bold cursor-pointer shadow-[1px_1px_0_#020617]"
          >
            ✕ CLOSE MAP [B]
          </button>
        </div>

        <SatchelWorldTab
          state={state}
          isCheatMode={isCheatMode}
          accessMode={state.worldMapModalMode}
          onResume={() => {
            state.worldMapModalMode = 'none';
            setTick((t) => t + 1);
          }}
        />
      </aside>
    );
  }

  const isCompactRetro = state.useStandardResolutionHud === false;
  const promptPositionClass = 'bottom-12 left-1/2 -translate-x-1/2 text-center';

  const contextMenu = state.contextMenu;
  const isBorderTownManualWarningActive =
    state.room === '4,0' &&
    Boolean(state.flags?.border_town_raid_manual_pending) &&
    !state.flags?.orc_raid_active;
  const isBorderTownRaidHudActive =
    state.room === '4,0' &&
    (Boolean(state.flags?.orc_raid_active) || isBorderTownManualWarningActive);
  const manualWarningSec = Math.max(
    1,
    Math.ceil(Number(state.flags?.border_town_raid_countdown_sec || 0))
  );
  const raidSet = Math.max(1, Number(state.flags?.border_town_raid_set || 1));
  const raidWave = Math.max(1, Math.min(5, Number(state.flags?.border_town_raid_wave || 1)));
  const raidPhase = String(state.flags?.border_town_raid_phase || 'combat');
  const raidIntermissionSec = Math.max(
    0,
    Math.ceil(Number(state.flags?.border_town_raid_intermission_sec || 0))
  );
  const raidFoes = Boolean(state.flags?.orc_raid_active)
    ? state.enemies.filter((e) => e.faction === 'orc')
    : [];
  const activeRaidBoss = raidFoes.find((e) => e.isBoss);
  const isBossWaveActive =
    !isBorderTownManualWarningActive &&
    raidPhase === 'combat' &&
    (raidWave === 5 || Boolean(activeRaidBoss));
  const isMandatoryContextMenu =
    contextMenu?.targetType === 'raid_decision' ||
    contextMenu?.targetType === 'respawn_choice';

  return (
    <aside
      aria-label="Pilot Mech Cockpit Telemetry"
      className="absolute inset-0 pointer-events-none flex flex-col justify-between p-1.5 sm:p-2 z-20 select-none font-mono text-[#e2e8f0] bg-transparent"
    >
      {/* 1. CLASSIC STACKED HUD OR DIEGETIC MECH COCKPIT VISOR HUD */}
      {hudStyle === 'mech' ? (
        <MechCockpitHud
          state={state}
          compactRetro={isCompactRetro}
          devMode={devMode}
          onOpenPilotModal={() => {
            state.atTitleMenu = true;
            state.titleMenuSubView = 'root';
            setShowPilotModal(true);
          }}
        />
      ) : (
        <HudDefenseBars
          state={state}
          compactRetro={isCompactRetro}
          devMode={devMode}
          onOpenPilotModal={() => {
            state.atTitleMenu = true;
            state.titleMenuSubView = 'root';
            setShowPilotModal(true);
          }}
        />
      )}

      {/* 1A. COMPACT TOP BORDER TOWN RAID BANNER */}
      {isBorderTownRaidHudActive && (
        <div
          aria-live="polite"
          aria-label="Border Town Raid Status"
          className="pointer-events-none absolute top-11 sm:top-12 left-1/2 -translate-x-1/2 z-30 flex items-center justify-center max-w-[94%]"
        >
          <div
            className={`px-2.5 py-1 rounded-xs bg-[#090d16]/90 border shadow-[2px_2px_0_#020617] flex items-center gap-2 text-[9px] sm:text-[10px] font-bold tracking-wider uppercase whitespace-nowrap tabular-nums ${
              isBorderTownManualWarningActive ||
              raidPhase === 'intermission' ||
              raidPhase === 'decision'
                ? 'border-[#f59e0b]/75 text-[#fde68a]'
                : isBossWaveActive
                  ? 'border-[#ef4444]/85 text-[#fecaca]'
                  : 'border-[#dc2626]/70 text-[#f1f5f9]'
            }`}
          >
            {isBorderTownManualWarningActive ? (
              <>
                <span className="text-[#f59e0b] font-black">RAID WARNING</span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span className="text-[#e2e8f0]">WATCH HORN SOUNDED</span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span>BREACH IN {manualWarningSec}s</span>
              </>
            ) : raidPhase === 'intermission' ? (
              <>
                <span className="text-[#f59e0b] font-black">RAID INTERMISSION</span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span className="text-[#e2e8f0]">SET {raidSet}</span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span>NEXT WAVE {raidWave}/5 IN {raidIntermissionSec}s</span>
              </>
            ) : raidPhase === 'decision' ? (
              <>
                <span className="text-[#f59e0b] font-black">SET {raidSet} CLEARED</span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span className="text-[#e2e8f0]">CHOOSE CONTINUE OR END RAID</span>
              </>
            ) : (
              <>
                <span className={isBossWaveActive ? 'text-[#f87171] font-black' : 'text-[#fca5a5] font-black'}>
                  {isBossWaveActive ? 'BOSS WAVE' : 'ORC RAID'}
                </span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span>SET {raidSet}</span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span>WAVE {raidWave}/5</span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span className="text-[#fef08a]">FOES: {raidFoes.length}</span>
                {activeRaidBoss?.name && (
                  <>
                    <span aria-hidden="true" className="hidden sm:inline text-[#475569]">·</span>
                    <span className="hidden sm:inline text-[#f87171] truncate max-w-[160px]">
                      {activeRaidBoss.name}
                    </span>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* 1B. TRANSPARENT PICKUP TOASTS (First-time item discoveries & gemstone pickups ONLY) */}
      {state.pickupToasts && state.pickupToasts.length > 0 && (
        <div
          aria-live="polite"
          className={`pointer-events-none absolute ${
            isBorderTownRaidHudActive ? 'top-18 sm:top-20' : 'top-11 sm:top-12'
          } left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-0.5 bg-transparent`}
        >
          {state.pickupToasts.map((toast) => {
            const fadeRatio = toast.timer < 0.45 ? Math.max(0, toast.timer / 0.45) : 1;
            return (
              <div
                key={toast.id}
                className={`bg-transparent text-[10px] sm:text-[11px] font-black tracking-wider uppercase whitespace-nowrap ${OUTLINED_TEXT}`}
                style={{
                  color: toast.accentColor,
                  opacity: fadeRatio,
                }}
              >
                {toast.kind === 'gem' ? '◆ ' : '★ '}
                {formatOrionLoreLabel(toast.label, devMode)}
              </div>
            );
          })}
        </div>
      )}

      {/* 2. INTERACTABLE CONTEXT MENU & UNIFIED NPC DIALOGUE OVERLAY */}
      {contextMenu && contextMenu.options.length > 0 && (
        <div
          role="dialog"
          data-universal-menu="true"
          aria-label={contextMenu.title}
          className="pointer-events-auto absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-40 min-w-[230px] sm:min-w-[300px] max-w-[92%] sm:max-w-[440px] bg-[#090d16]/96 border-2 rounded-xs p-2.5 shadow-[3px_3px_0_#020617] flex flex-col gap-2"
          style={{ borderColor: contextMenu.accentColor || '#38bdf8' }}
        >
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#1e293b]">
            <div className="flex flex-col min-w-0">
              <span
                className="text-[11px] font-black tracking-wider uppercase truncate"
                style={{ color: contextMenu.accentColor || '#38bdf8' }}
              >
                {formatOrionLoreLabel(contextMenu.title, devMode)}
              </span>
              {contextMenu.speakerRole && (
                <span className="text-[9px] font-bold tracking-wider uppercase text-[#94a3b8] truncate">
                  {formatOrionLoreLabel(contextMenu.speakerRole, devMode)}
                </span>
              )}
            </div>
            {!isMandatoryContextMenu && (
              <button
                type="button"
                data-menu-back="true"
                onClick={() => {
                  state.contextMenu = null;
                  soundSystem.playMenuBeep();
                  setTick((t) => t + 1);
                }}
                className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#475569] text-[#94a3b8] hover:text-white rounded-xs cursor-pointer shrink-0"
              >
                [B] ESC
              </button>
            )}
          </div>

          {(contextMenu.dialogueText || contextMenu.subtitle) && (
            <div className="px-2.5 py-2 rounded-xs bg-[#05070a]/90 border border-[#1e293b] text-[10px] sm:text-[11px] leading-relaxed text-[#e2e8f0] font-normal whitespace-pre-wrap">
              {formatOrionLoreLabel(
                contextMenu.dialogueText || contextMenu.subtitle || '',
                devMode
              )}
            </div>
          )}

          <div className="flex flex-col gap-1">
            {contextMenu.options.map((opt, idx) => {
              const isSelected = idx === contextMenu.selectedIndex;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-menu-autofocus={isSelected ? 'true' : undefined}
                  onFocus={() => {
                    if (contextMenu.selectedIndex !== idx) {
                      contextMenu.selectedIndex = idx;
                      setTick((t) => t + 1);
                    }
                  }}
                  onMouseEnter={() => {
                    contextMenu.selectedIndex = idx;
                    setTick((t) => t + 1);
                  }}
                  onClick={() => {
                    const roomsRef = getOrionRoomsRef() || {};
                    executeContextMenuOption(
                      roomsRef,
                      state,
                      {
                        state,
                        sound: soundSystem,
                        say: (msg: string) => {
                          state.toastText = msg;
                          state.toastTimer = 2.6;
                        },
                        spawnParticles: (x, y, z, count, color, label) =>
                          spawnParticles(state, x, y, z, count, color, label),
                      },
                      idx
                    );
                    setTick((t) => t + 1);
                  }}
                  className={`w-full text-left px-2 py-1 rounded-xs text-[10px] font-bold tracking-wider uppercase flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#0284c7]/35 border border-[#38bdf8] text-[#fef08a] shadow-[1px_1px_0_#020617]'
                      : 'bg-[#0f172a]/70 border border-transparent text-[#cbd5e1] hover:border-[#475569]'
                  }`}
                >
                  <span>
                    {isSelected ? '▸ ' : '  '}
                    {formatOrionLoreLabel(opt.label, devMode)}
                  </span>
                  {isSelected && (
                    <span className="text-[9px] text-[#7dd3fc] font-extrabold">[A]</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-0.5 text-[9px] text-[#94a3b8] font-bold tracking-wider uppercase flex justify-between">
            <span>[↑/↓] SELECT</span>
            <span>[A] CONFIRM · [B] CANCEL</span>
          </div>
        </div>
      )}

      {/* 3. CONTEXTUAL INTERACTION PROMPT */}
      {!contextMenu && state.promptText && (
        <div
          aria-live="polite"
          className={`pointer-events-none absolute z-30 px-2.5 py-0.5 bg-[#05070a]/92 border border-[#f59e0b]/90 text-[#fef08a] rounded-xs text-[10px] font-extrabold tracking-wider uppercase whitespace-nowrap shadow-[2px_2px_0_#020617] ${OUTLINED_TEXT} ${promptPositionClass}`}
        >
          [A] {formatOrionLoreLabel(formatPromptControlLabels(state.promptText), devMode)}
        </div>
      )}

      {/* 4. BOTTOM 5-SKILL ICON BAR (Classic HUD only; Mech Visor renders its own angled Hardpoint Bay) */}
      {hudStyle !== 'mech' && (
        <HudSkillDeck state={state} compactRetro={isCompactRetro} devMode={devMode} />
      )}
    </aside>
  );
};

