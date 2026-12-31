/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { soundSystem } from '../../engine/core/soundSystem';
import type {
  Cartridge,
  CartridgeMenuMode,
  CartridgeOverlayProps,
  CartridgeSurface,
} from '../../types/cartridge';
import type { GameInput } from '../../types/input';
import { ORION_BUILD_VERSION } from './constants';
import { DEFAULT_CALLSIGNS, TRAIT_LIST } from './database';
import {
  applyTraitLineProfile,
  checkWorldInteractivePrompt,
  createInitialOrionState,
  createNewPilotGame,
  drawOrionGame,
  flushPilotPlaytime,
  handleCombatInput,
  handleWorldRoomTransition,
  initializeWorldAtlases,
  loadPilotFromRoster,
  loadPilotRoster,
  ORION_TUTORIAL_ROOMS,
  resetOrionCanvasResolution,
  resetPilotPlaytimeClock,
  setOrionRoomsRef,
  setOrionStateRef,
  spawnParticles,
  spawnRoomEnemies,
  syncRoomHierarchyState,
  syncStateGates,
  toggleTrainingSandboxRoom,
  updateBorderTownRaidCycle,
  updateChunkedRoomStreaming,
  updateCombat,
  updateEnemies,
  updateEnvironmentalHazards,
  updateParticles,
  updatePickups,
  updatePlayerSystem,
  updateProjectiles,
} from './systems';
import { updatePendingMultiHitSteps } from './systems/combat/projectileSystem';
import { tickPickupToasts } from './systems/stateStore';
import { OrionCombatContext, OrionState } from './types';
import { OrionGameMenu, OrionHud, OrionSatchel } from './ui';

/**
 * Instantiates the Project Orion cartridge (`160x144` `px` 2.5D tactical mech action RPG) and binds its frame loop and React overlay.
 */
export function createOrionCartridge(): Cartridge {
  const rooms: Record<string, string[]> = { ...ORION_TUTORIAL_ROOMS };
  const state: OrionState = createInitialOrionState();

  initializeWorldAtlases();
  syncRoomHierarchyState(state);
  syncStateGates(state);
  setOrionRoomsRef(rooms);
  setOrionStateRef(state);

  let currentMenuMode: CartridgeMenuMode = 'none';
  let titleMenuBootGuard = 0.35;

  const combatCtx: OrionCombatContext = {
    state,
    sound: soundSystem,
    spawnParticles: (x, y, z, count, color, label) => {
      spawnParticles(state, x, y, z, count, color, label);
    },
    say: (text: string) => {
      state.toastText = text;
      state.toastTimer = 2.5;
    },
  };

  return {
    id: 'orion',
    name: 'ORION: BELLDOR EXPEDITION',
    version: ORION_BUILD_VERSION,
    description:
      'A 2.5D action-adventure Metroid-Souls RPG with Golden Sun baked perspective, 8-way traversal, Three Defense Layers, and orbital drop-pod Belldor lore.',

    init(_surface: CartridgeSurface) {
      state.atTitleMenu = true;
      state.titleMenuCursor = 0;
      state.titleMenuSubView = 'root';
      state.spawnGraceTimer = 3.0;
      resetPilotPlaytimeClock(state);
      titleMenuBootGuard = 0.35;
      initializeWorldAtlases();
      syncRoomHierarchyState(state);
      syncStateGates(state);
      spawnRoomEnemies(rooms, state);
      setOrionRoomsRef(rooms);
      setOrionStateRef(state);
    },

    destroy() {
      flushPilotPlaytime(state);
      state.lastPlaytimeCheckpointMs = undefined;
      resetOrionCanvasResolution();
      currentMenuMode = 'none';
      state.isContinuousBoosting = false;
      state.bHoldTimer = 0;
      state.isHoldingBlock = false;
      state.blockTimer = 0;
      state.blockHoldTimer = 0;
      state.blockingWeaponId = null;
      state.combatActiveChain = false;
      state.combatQueuedChainShot = false;
      state.projectiles = [];
      state.pendingMultiHitSteps = [];
      state.activeActionHand = null;
      state.activeActionWeight = undefined;
      state.particles = [];
    },

    onMenuToggle(menuMode: CartridgeMenuMode) {
      flushPilotPlaytime(state);
      currentMenuMode = menuMode;
      state.isContinuousBoosting = false;
      state.bHoldTimer = 0;
      if (state.isHoldingBlock) {
        state.isHoldingBlock = false;
        state.blockTimer = 0;
        state.blockHoldTimer = 0;
        state.blockingWeaponId = null;
      }
      state.combatActiveChain = false;
      state.combatQueuedChainShot = false;
      if (state.combatHoldTimers) {
        state.combatHoldTimers = { x: 0, y: 0, r: 0, l: 0 };
      }
      if (state.combatHoldTriggered) {
        state.combatHoldTriggered = { x: false, y: false, r: false, l: false };
      }
      if (state.combatTapPending) {
        state.combatTapPending = { x: false, y: false, r: false, l: false };
      }
      if (state.combatDoubleTapPending) {
        state.combatDoubleTapPending = { x: false, y: false, r: false, l: false };
      }
    },

    update(input: GameInput, dtSeconds: number) {
      if (currentMenuMode !== 'none') return;

      const dt = Math.min(0.05, dtSeconds);

      // While on the boot Main Menu, handle navigation across Root Menu ('New', 'Load', 'Training', 'Options') and Subviews
      if (state.atTitleMenu) {
        state.lastPlaytimeCheckpointMs = undefined;
        updateParticles(state, dt);
        if (titleMenuBootGuard > 0) {
          titleMenuBootGuard = Math.max(0, titleMenuBootGuard - dt);
          return;
        }
        const isTypingInput =
          typeof document !== 'undefined' &&
          document.activeElement?.tagName === 'INPUT';
        if (!isTypingInput) {
          const p = input.pressed;
          const subView = state.titleMenuSubView || 'root';
          const cursor = Math.max(0, Math.min(5, state.titleMenuCursor ?? 0));

          if (subView === 'root') {
            if (p.up) {
              state.titleMenuCursor = (cursor + 5) % 6;
              soundSystem.playMenuBeep();
            } else if (p.down) {
              state.titleMenuCursor = (cursor + 1) % 6;
              soundSystem.playMenuBeep();
            } else if (p.a) {
              if (cursor === 0) {
                state.titleMenuSubView = 'new';
                soundSystem.playSelect();
              } else if (cursor === 1) {
                const roster = loadPilotRoster();
                if (roster.length > 0 && loadPilotFromRoster(state, roster[0].pilotId)) {
                  state.atTitleMenu = false;
                  state.titleMenuSubView = 'root';
                  state.spawnGraceTimer = 3.0;
                  soundSystem.playPowerup();
                } else {
                  state.titleMenuSubView = 'new';
                  soundSystem.playSelect();
                }
              } else if (cursor === 2) {
                state.titleMenuLoadCursor = 0;
                state.titleMenuSubView = 'load';
                soundSystem.playSelect();
              } else if (cursor === 3) {
                state.atTitleMenu = false;
                state.titleMenuSubView = 'root';
                if (state.room === '-4,0') {
                  state.room = '-3,0';
                }
                toggleTrainingSandboxRoom(rooms, state);
                state.toastText = 'TRAINING SANDBOX [-4,0] · ALL TERMINALS & SATCHEL UNLOCKED';
                state.toastTimer = 3.0;
              } else if (cursor === 4) {
                state.titleMenuOptionCursor = 0;
                state.titleMenuSubView = 'options';
                soundSystem.playSelect();
              } else if (cursor === 5) {
                state.titleMenuSubView = 'patch_notes';
                soundSystem.playSelect();
              }
            } else if (p.y) {
              const roster = loadPilotRoster();
              if (roster.length > 0 && loadPilotFromRoster(state, roster[0].pilotId)) {
                state.atTitleMenu = false;
                state.titleMenuSubView = 'root';
                state.spawnGraceTimer = 3.0;
                soundSystem.playPowerup();
              }
            }
          } else if (subView === 'new') {
            const traitIds = TRAIT_LIST.map((t) => t.id);
            const curIdx = Math.max(0, traitIds.indexOf(state.traitLine));
            if (p.b) {
              state.titleMenuSubView = 'root';
              soundSystem.playMenuBeep();
            } else if (p.left || p.up) {
              const nextTrait =
                traitIds[(curIdx + traitIds.length - 1) % traitIds.length];
              const isDefaultCallsign = Object.values(DEFAULT_CALLSIGNS).includes(
                state.pilotName
              );
              applyTraitLineProfile(state, nextTrait);
              if (isDefaultCallsign) {
                state.pilotName = DEFAULT_CALLSIGNS[nextTrait];
              }
              soundSystem.playMenuBeep();
            } else if (p.right || p.down) {
              const nextTrait = traitIds[(curIdx + 1) % traitIds.length];
              const isDefaultCallsign = Object.values(DEFAULT_CALLSIGNS).includes(
                state.pilotName
              );
              applyTraitLineProfile(state, nextTrait);
              if (isDefaultCallsign) {
                state.pilotName = DEFAULT_CALLSIGNS[nextTrait];
              }
              soundSystem.playMenuBeep();
            } else if (p.a) {
              createNewPilotGame(
                state,
                state.traitLine,
                state.pilotName || DEFAULT_CALLSIGNS[state.traitLine]
              );
              state.atTitleMenu = false;
              state.titleMenuSubView = 'root';
              state.spawnGraceTimer = 3.0;
              soundSystem.playPowerup();
            }
          } else if (subView === 'load') {
            const roster = loadPilotRoster();
            const loadIdx = Math.max(
              0,
              Math.min(Math.max(0, roster.length - 1), state.titleMenuLoadCursor ?? 0)
            );
            if (p.b) {
              state.titleMenuSubView = 'root';
              soundSystem.playMenuBeep();
            } else if (p.up && roster.length > 0) {
              state.titleMenuLoadCursor = (loadIdx + roster.length - 1) % roster.length;
              soundSystem.playMenuBeep();
            } else if (p.down && roster.length > 0) {
              state.titleMenuLoadCursor = (loadIdx + 1) % roster.length;
              soundSystem.playMenuBeep();
            } else if (p.a) {
              if (roster.length > 0 && loadPilotFromRoster(state, roster[loadIdx].pilotId)) {
                state.atTitleMenu = false;
                state.titleMenuSubView = 'root';
                state.spawnGraceTimer = 3.0;
                soundSystem.playPowerup();
              } else {
                soundSystem.playMenuBeep();
              }
            }
          } else if (subView === 'options' || subView === 'patch_notes') {
            if (p.b) {
              state.titleMenuSubView = 'root';
              soundSystem.playMenuBeep();
            }
          }
        }
        return;
      }

      flushPilotPlaytime(state);
      state.t += dt;

      if ((state.spawnGraceTimer || 0) > 0) {
        state.spawnGraceTimer = Math.max(0, (state.spawnGraceTimer || 0) - dt);
      }

      // 0. Hitstop Freeze-Frame Window (Inertia System `inertia-v0.md`)
      if ((state.hitstopTimer || 0) > 0) {
        state.hitstopTimer = Math.max(0, (state.hitstopTimer || 0) - dt);
        updateParticles(state, dt);
        return;
      }

      // 1. Player Controller, 2.5D Physics, Boosters, Jump/Interact, Tutorial & Defeat Reboot
      const canContinue = updatePlayerSystem(input, rooms, state, combatCtx, dt);
      if (!canContinue) return;

      // 2. Combat & Moveset Handling (X, Y, L, R)
      const p = input.pressed;
      const h = input.held;
      handleCombatInput(
        {
          pressed: {
            a: p.a,
            b: false,
            x: p.x,
            y: p.y,
            l: p.l,
            r: p.r,
            select: p.select,
          },
          held: {
            x: h.x,
            y: h.y,
            b: h.b,
            r: h.r,
            l: h.l,
          },
        },
        state,
        combatCtx,
        dt
      );
      updateCombat(state, combatCtx, dt);

      // 3. Environmental Hazards, Enemies, Projectiles, Pickups, Particles
      updateEnvironmentalHazards(rooms, state, combatCtx, dt);
      updateBorderTownRaidCycle(rooms, state, combatCtx, dt);
      updateEnemies(rooms, state, combatCtx, dt);
      updateProjectiles(rooms, state, combatCtx, dt);
      updatePendingMultiHitSteps(state, combatCtx, dt);
      updatePickups(state, combatCtx, dt);
      updateParticles(state, dt);

      // 4. Seamless World Room Transitions, Dynamic 10x10 Chunk Streaming & Contextual Prompts
      handleWorldRoomTransition(rooms, state, combatCtx);
      updateChunkedRoomStreaming(rooms, state);
      checkWorldInteractivePrompt(rooms, state);

      // 5. Decay transient internal status notice timers & transparent pickup toasts
      if (state.toastText) {
        if (!state.toastTimer || state.toastTimer <= 0) {
          state.toastTimer = 2.2;
        }
        state.toastTimer = Math.max(0, state.toastTimer - dt);
        if (state.toastTimer <= 0) {
          state.toastText = null;
        }
      }
      tickPickupToasts(state, dt);
    },

    draw(surface: CartridgeSurface) {
      drawOrionGame(surface.g, rooms, state);
    },

    renderOverlay(props: CartridgeOverlayProps) {
      if (props.menuMode === 'game-menu') {
        return React.createElement(OrionGameMenu, {
          soundEnabled: props.soundEnabled,
          scanlinesEnabled: props.scanlinesEnabled,
          onToggleSound: props.onToggleSound,
          onToggleScanlines: props.onToggleScanlines,
          onResume: props.onResume,
          onExitCartridge: props.onExitCartridge,
          isFullscreen: props.isFullscreen,
          onToggleFullscreen: props.onToggleFullscreen,
          connectedGamepads: props.connectedGamepads,
        });
      }

      if (props.menuMode === 'inventory') {
        return React.createElement(OrionSatchel, { onResume: props.onResume });
      }

      if (props.menuMode === 'none') {
        return React.createElement(OrionHud);
      }

      return null;
    },
  };
}
