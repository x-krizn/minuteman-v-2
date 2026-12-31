/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../engine/core/soundSystem';
import type { GameInput } from '../../../types/input';
import {
  BOOSTER_DASH_COOLDOWN,
  BOOSTER_DASH_DURATION,
  BOOSTER_HEAT_COST,
  BOOSTER_SPEED,
  CHUNK_COLS,
  CHUNK_ROWS,
  convertBogRoomPosToUnifiedPx,
  DIR_VECTORS,
  getBogStartingClearingSpawnPx,
  getDirFromVector,
  getEffectiveRoomCoord,
  getRoomDimensions,
  getUnifiedBogRoomPlacement,
  GRAVITY,
  JUMP_VELOCITY,
  MUD_SPEED_PENALTY,
  SCREEN_H,
  SCREEN_W,
  SUNKEN_BOG_EXPANSE_ROOM_ID,
  TILE_SIZE,
  WALK_SPEED,
} from '../constants';
import { TRAIT_REGISTRY } from '../database/characters';
import {
  ACTION_MODIFICATION_CATALOG,
  computeEffectiveLoadCapacity,
  computeInterfaceFeatModifiers,
  computeLoadPenalty,
  computeUnlockedFeatTiers,
  createInitialEquipmentSlots,
  createInitialPilotSkills,
  createStarterFeatLoadout,
  createStarterGemPouch,
  doesPilotMeetFeatEquipmentRequirement,
  evaluateActiveSpecialistStance,
  findHardwareItemByNameOrId,
  GEMSTONE_REGISTRY,
  getActiveLegendaryEngineHooks,
  getLevelBand,
  getNativeInteractionForSlot,
  getWeaponGemCombatModifiers,
  getWeaponInstanceEquipWeight,
  isStandardProgressionUnlocked,
  migrateLegacyMartialLoadoutV220,
  migrateLegacyTree0MobilityV225,
  normalizeCanonicalFeatId,
  normalizePilotSkills,
  resolveEquippedHardwareStats,
  resolveMobilityKitProfile,
  STARTER_FEAT_LOADOUT_BY_KIT,
  syncPostTutorialFrameLevel,
  TREE0_MOBILITY_V225_MIGRATION_FLAG,
  unlockLevel2SecondaryWeapon,
  V220_MARTIAL_SPINE_MIGRATION_FLAG,
} from '../database/progression';
import {
  applyShadowStrideArmorRepair,
  applyShadowWalkStealthRecovery,
  computeWeightScaledMobilityRangePx,
  computeWeightScaledMobilityTiles,
  despawnAllMobilityDecoys,
  getEquippedShieldBlockValue,
  MIN_MOBILITY_RANGE_TILES,
  SHIELD_CRASH_COOLDOWN_SEC,
  SHIELD_CRASH_STUN_SEC,
  SIEGE_DAMPENING_UPKEEP_EPS,
  spawnAfterimageDecoy,
  spawnMobilityDecoy,
  updateMobilityDecoys,
  WAKE_FIELD_UPKEEP_EPS,
  WAKE_MODULATOR_UPKEEP_EPS,
} from './combat/tree0MobilityRuntime';
import {
  clampTempoMultiplier,
  classifyWeaponCombatArchetype,
  getWeaponDefinition,
  isAdvancedEnergyShieldEquipment,
  isLauncherEquipment,
  isPhysicalShieldEquipment,
  isTwoHandOnlyWeapon,
} from '../database/equipment/weapons';
import { getBiomeDefinition, getTileDefinition } from '../database/world';
import {
  OrionCapabilityGates,
  OrionCombatContext,
  OrionPilotStats,
  OrionSavedPilotEntry,
  OrionState,
  ReactorFamily,
  ReactorSystemState,
  TraitLine,
} from '../types';
import {
  activateAssignedBAction,
  applyDamageToLayers,
  BASE_ZERO_ENERGY_REBOOT_RATIO,
  computeShieldAbsorptionRatio,
  getBaseClassIIShieldSpec,
  getEffectiveBActionId,
  resolveEnergyShieldBreakCooldownSec,
  restorePlayerLayer1Shield,
  triggerEntityFlash,
  updateTargetLock,
  ZERO_ENERGY_HEAT_SPIKE,
  ZERO_ENERGY_POWER_TRIP_SEC,
} from './combatSystem';
import { spawnRoomEnemies, updateParticles } from './entitySystem';
import {
  hydrateLitCampfirePinsFromState,
  isValidWayfarerLanternTile,
  pruneStaleLanternPins,
  stampLanternLocationExplored,
} from './world/dungeonProgressSystem';
import {
  computePlayerWeightRecoveryProfile,
  stepPlayerGlideAnimation,
} from './playerSpriteSystem';
import {
  computeEffectiveWeight,
  computeMomentumFraction,
  INERTIAL_TELEMETRY_SENSORY_ID,
  resolvePlayerInertiaProfile,
} from './inertiaSystem';
import {
  addOrionInventoryItem,
  consolidateInventorySlots,
  getActiveRoomBounds,
  getOrionRoomsRef,
  getOrionStateRef,
  notifyOrionStateChange,
  setOrionRoomsRef,
  setOrionStateRef,
  subscribeOrionStateChange,
} from './stateStore';
import {
  ensureExpanseGridAllocated,
  evaluateCathedralDoorStatus,
  executeContextMenuOption,
  executeWorldInteraction,
  isActiveShrineValidForCurrentArea,
  rebootAtSpawnAnchor,
  rehydrateAetherFogRooms,
  syncLocalAreaShrineOnMove,
  syncRoomHierarchyState,
  updateCampfireRestSequence,
  updateChunkedRoomStreaming,
} from './worldSystem';
import { abortBorderTownRaidOnDefeat } from './entitySystem';

// ─── 1. REACTIVE STATE STORE & PERSISTENCE ───────────────────────────────────

const ORION_ACTIVE_SAVE_KEY = 'orion_save_slot_canonical';
const ORION_PILOT_ROSTER_KEY = 'orion_pilot_roster_v1';

export {
  addOrionInventoryItem,
  consolidateInventorySlots,
  getActiveRoomBounds,
  getOrionRoomsRef,
  getOrionStateRef,
  notifyOrionStateChange,
  setOrionRoomsRef,
  setOrionStateRef,
  subscribeOrionStateChange,
};

/**
 * Normalizes a persisted or partial `pilotStats` payload into a valid `OrionPilotStats` object.
 */
export function normalizePilotStats(raw: unknown): OrionPilotStats {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawKills =
    src.enemyKills && typeof src.enemyKills === 'object'
      ? (src.enemyKills as Record<string, unknown>)
      : {};
  const enemyKills: Record<string, number> = {};
  let sumKills = 0;
  for (const [k, v] of Object.entries(rawKills)) {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      const count = Math.floor(v);
      enemyKills[k] = count;
      sumKills += count;
    }
  }
  const playtimeSeconds =
    typeof src.playtimeSeconds === 'number' && Number.isFinite(src.playtimeSeconds) && src.playtimeSeconds >= 0
      ? src.playtimeSeconds
      : 0;
  const totalKillsRaw =
    typeof src.totalKills === 'number' && Number.isFinite(src.totalKills) && src.totalKills >= 0
      ? Math.floor(src.totalKills)
      : 0;
  const totalDeaths =
    typeof src.totalDeaths === 'number' && Number.isFinite(src.totalDeaths) && src.totalDeaths >= 0
      ? Math.floor(src.totalDeaths)
      : 0;
  return {
    playtimeSeconds,
    totalKills: Math.max(totalKillsRaw, sumKills),
    totalDeaths,
    enemyKills,
  };
}

/**
 * Ensures `state.pilotStats` is initialized with valid telemetry defaults and returns it.
 */
export function ensurePilotStats(state: OrionState): OrionPilotStats {
  if (!state.pilotStats || typeof state.pilotStats !== 'object') {
    state.pilotStats = {
      playtimeSeconds: 0,
      totalKills: 0,
      totalDeaths: 0,
      enemyKills: {},
    };
  } else {
    if (
      typeof state.pilotStats.playtimeSeconds !== 'number' ||
      !Number.isFinite(state.pilotStats.playtimeSeconds) ||
      state.pilotStats.playtimeSeconds < 0
    ) {
      state.pilotStats.playtimeSeconds = 0;
    }
    if (
      typeof state.pilotStats.totalKills !== 'number' ||
      !Number.isFinite(state.pilotStats.totalKills) ||
      state.pilotStats.totalKills < 0
    ) {
      state.pilotStats.totalKills = 0;
    }
    if (
      typeof state.pilotStats.totalDeaths !== 'number' ||
      !Number.isFinite(state.pilotStats.totalDeaths) ||
      state.pilotStats.totalDeaths < 0
    ) {
      state.pilotStats.totalDeaths = 0;
    }
    if (!state.pilotStats.enemyKills || typeof state.pilotStats.enemyKills !== 'object') {
      state.pilotStats.enemyKills = {};
    }
  }
  return state.pilotStats;
}

/**
 * Flushes elapsed loaded-session time into `state.pilotStats.playtimeSeconds` using wall-clock
 * checkpoints so gameplay and menu time (Satchel, Pause, Vendors) both accrue while a pilot is active,
 * while pausing cleanly whenever `state.atTitleMenu` is true.
 */
export function flushPilotPlaytime(state: OrionState, nowMs: number = Date.now()): number {
  const stats = ensurePilotStats(state);
  if (state.atTitleMenu) {
    state.lastPlaytimeCheckpointMs = undefined;
    return stats.playtimeSeconds;
  }
  if (
    typeof state.lastPlaytimeCheckpointMs === 'number' &&
    Number.isFinite(state.lastPlaytimeCheckpointMs)
  ) {
    const rawDeltaSec = (nowMs - state.lastPlaytimeCheckpointMs) / 1000;
    if (rawDeltaSec > 0) {
      // Clamp single un-ticked jump to 1 hour to guard against multi-day sleeping tabs
      stats.playtimeSeconds += Math.min(3600, rawDeltaSec);
    }
  }
  state.lastPlaytimeCheckpointMs = nowMs;
  return stats.playtimeSeconds;
}

/**
 * Resets the runtime playtime wall-clock anchor (`lastPlaytimeCheckpointMs`) without adding elapsed time.
 */
export function resetPilotPlaytimeClock(state: OrionState, nowMs: number = Date.now()): void {
  ensurePilotStats(state);
  state.lastPlaytimeCheckpointMs = state.atTitleMenu ? undefined : nowMs;
}

/**
 * Increments the pilot's lifetime death counter (`pilotStats.totalDeaths`) by 1.
 */
export function recordPlayerDeathInPilotStats(state: OrionState): void {
  const stats = ensurePilotStats(state);
  stats.totalDeaths += 1;
}

/**
 * Formats accumulated character playtime in seconds into `HH:MM:SS`.
 */
export function formatPilotPlaytime(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Formats a Unix epoch millisecond save timestamp as `YYYY-MM-DD HH:MM:SS` (local time),
 * or `'No timestamp'` when unavailable (legacy saves).
 */
export function formatSaveTimestamp(epochMs?: number | null): string {
  if (typeof epochMs !== 'number' || !Number.isFinite(epochMs) || epochMs <= 0) {
    return 'No timestamp';
  }
  const d = new Date(epochMs);
  if (Number.isNaN(d.getTime())) return 'No timestamp';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}:${ss}`;
}

function serializeOrionSaveData(state: OrionState, savedAtOverride?: number) {
  flushPilotPlaytime(state);
  const stats = ensurePilotStats(state);
  const savedAt =
    typeof savedAtOverride === 'number' && Number.isFinite(savedAtOverride) && savedAtOverride > 0
      ? savedAtOverride
      : Date.now();
  state.savedAt = savedAt;
  if (!state.pilotId) {
    state.pilotId = `pilot_${state.traitLine.toLowerCase()}_${state.pilotName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')}`;
  }
  return {
    pilotId: state.pilotId,
    pilotName: state.pilotName,
    savedAt,
    traitLine: state.traitLine,
    reactor: state.reactor,
    level: state.level,
    heat: state.heat,
    energy: state.energy,
    shields: state.shields,
    armor: state.armor,
    frame: state.frame,
    equippedWeapons: state.equippedWeapons,
    activeWeaponIndex: state.activeWeaponIndex,
    assignedActions: state.assignedActions,
    equippedFeats: state.equippedFeats,
    socketedFeatGems: state.socketedFeatGems || {},
    pilotSkills: state.pilotSkills,
    equipmentSlots: state.equipmentSlots,
    presence: state.presence,
    hasBoosterKit: state.hasBoosterKit,
    salvageScrap: state.salvageScrap,
    inventorySlots: state.inventorySlots,
    clearedRooms: state.clearedRooms,
    lootedCaches: state.lootedCaches,
    unlockedGates: state.unlockedGates,
    incursionEnabled: state.incursionEnabled,
    tutorialActive: state.tutorialActive,
    tutorialStep: state.tutorialStep,
    bypassProgressionGates: state.bypassProgressionGates,
    flags: state.flags,
    spawnAnchor: state.spawnAnchor,
    regionId: state.regionId,
    areaId: state.areaId,
    mapId: state.mapId,
    biomeId: state.biomeId,
    discoveredWaystations: state.discoveredWaystations,
    discoveredWaygates: state.discoveredWaygates,
    room: state.room,
    rx: state.rx,
    ry: state.ry,
    x: state.x,
    y: state.y,
    fogGraph: state.fogGraph,
    hibernatedChunkEnemies: state.hibernatedChunkEnemies || {},
    lastSafeChunkCoord: state.lastSafeChunkCoord,
    litChunkLanterns: state.litChunkLanterns || {},
    litLanternPins: state.litLanternPins || {},
    litCampfirePins: state.litCampfirePins || {},
    lanternAnchor: null,
    activeShrineAnchor: state.activeShrineAnchor ?? null,
    dungeonProgress: state.dungeonProgress || {},
    inspectedObjects: state.inspectedObjects || {},
    inspectedLootables: state.inspectedLootables || {},
    discoveredCodex: state.discoveredCodex || {},
    pilotStats: {
      playtimeSeconds: stats.playtimeSeconds,
      totalKills: stats.totalKills,
      totalDeaths: stats.totalDeaths,
      enemyKills: { ...stats.enemyKills },
    },
    clearedDeepFogDungeons: state.clearedDeepFogDungeons || {},
    baseLight: state.baseLight ?? 5,
    enemyBaseLight: state.enemyBaseLight ?? 5,
    exploredTiles: state.exploredTiles || {},
    preTrainingReturnAnchor: state.preTrainingReturnAnchor,
  };
}

function applySerializedSaveDataToState(
  state: OrionState,
  data: Partial<ReturnType<typeof serializeOrionSaveData>>
): void {
  state.pilotId = data.pilotId ?? state.pilotId;
  state.pilotName = data.pilotName ?? state.pilotName;
  state.traitLine = data.traitLine ?? state.traitLine;
  state.reactor = data.reactor ?? state.reactor;
  state.level = data.level ?? state.level;
  state.heat = data.heat ?? state.heat;
  state.energy = data.energy ?? state.energy;
  state.shields = data.shields ?? state.shields;
  state.armor = data.armor ?? state.armor;
  state.frame = data.frame ?? state.frame;
  state.equippedWeapons = data.equippedWeapons ?? state.equippedWeapons;
  state.activeWeaponIndex = data.activeWeaponIndex ?? state.activeWeaponIndex;
  if (data.assignedActions && typeof data.assignedActions === 'object') {
    const nextL =
      !data.assignedActions.L || data.assignedActions.L === 'weapon_skill_1'
        ? 'weapon_swap'
        : data.assignedActions.L;
    state.assignedActions = {
      ...state.assignedActions,
      ...data.assignedActions,
      L: nextL,
    };
  }
  if (Array.isArray(data.equippedFeats) && data.equippedFeats.length > 0) {
    state.equippedFeats = data.equippedFeats;
  } else {
    const starterFeats = createStarterFeatLoadout(state.traitLine);
    state.equippedFeats = starterFeats.equippedFeats;
    state.socketedFeatGems = {
      ...starterFeats.socketedFeatGems,
      ...(data.socketedFeatGems || {}),
    };
  }
  if (data.socketedFeatGems && typeof data.socketedFeatGems === 'object' && Object.keys(data.socketedFeatGems).length > 0) {
    state.socketedFeatGems = data.socketedFeatGems;
  } else {
    const starterFeats = createStarterFeatLoadout(state.traitLine);
    state.socketedFeatGems = {
      ...starterFeats.socketedFeatGems,
      ...(state.socketedFeatGems || {}),
    };
  }
  state.pilotSkills = normalizePilotSkills(
    data.pilotSkills ?? state.pilotSkills,
    state.traitLine
  );
  if (state.pilotSkills[state.traitLine] && state.pilotSkills[state.traitLine].level < 2) {
    state.pilotSkills[state.traitLine].level = 2;
    state.pilotSkills[state.traitLine].gemsInvested = Math.max(
      1,
      state.pilotSkills[state.traitLine].gemsInvested || 0
    );
  }
  if (data.equipmentSlots && typeof data.equipmentSlots === 'object') {
    const baseSlots = createInitialEquipmentSlots(state.traitLine);
    const mergedUnlocked = Array.from(
      new Set([
        ...(baseSlots.unlockedEquipment || []),
        ...(data.equipmentSlots.unlockedEquipment || []),
      ])
    );
    state.equipmentSlots = {
      ...baseSlots,
      ...data.equipmentSlots,
      reactorStorage: data.equipmentSlots.reactorStorage || baseSlots.reactorStorage,
      reactorDischarge: data.equipmentSlots.reactorDischarge || baseSlots.reactorDischarge,
      reactorLoader: data.equipmentSlots.reactorLoader || baseSlots.reactorLoader,
      unlockedEquipment: mergedUnlocked,
      installedWeaponComponentSlots:
        data.equipmentSlots.installedWeaponComponentSlots ||
        baseSlots.installedWeaponComponentSlots ||
        {},
      ownedLootedComponents:
        data.equipmentSlots.ownedLootedComponents &&
        Object.keys(data.equipmentSlots.ownedLootedComponents).length > 0
          ? data.equipmentSlots.ownedLootedComponents
          : baseSlots.ownedLootedComponents,
      installedLoreBoundRelics:
        data.equipmentSlots.installedLoreBoundRelics ||
        baseSlots.installedLoreBoundRelics ||
        {},
      ownedLoreBoundRelics:
        data.equipmentSlots.ownedLoreBoundRelics ||
        baseSlots.ownedLoreBoundRelics ||
        {},
    };
  }
  state.presence = data.presence ?? state.presence ?? 100;
  state.hasBoosterKit = data.hasBoosterKit ?? state.hasBoosterKit;
  state.salvageScrap =
    typeof data.salvageScrap === 'number' && data.salvageScrap > 0
      ? data.salvageScrap
      : Math.max(85, state.salvageScrap || 85);
  state.inventorySlots = consolidateInventorySlots(
    data.inventorySlots ?? state.inventorySlots
  );
  // Backfill starter Gem Pouch for legacy saves created prior to the Nine-Gemstone update
  const hasAnyInventoryGem = state.inventorySlots.some((s) => s.itemId in GEMSTONE_REGISTRY);
  const hasAnySocketedGem = Object.keys(state.socketedFeatGems || {}).length > 0;
  const hasAnyInvestedGem = Object.values(state.pilotSkills || {}).some(
    (sk) => (sk.gemsInvested || 0) > 0 || sk.level > 1
  );
  if (!hasAnyInventoryGem && !hasAnySocketedGem && !hasAnyInvestedGem) {
    state.inventorySlots = consolidateInventorySlots([
      ...state.inventorySlots,
      ...createStarterGemPouch(state.traitLine),
    ]);
  }
  state.clearedRooms = data.clearedRooms ?? state.clearedRooms;
  state.lootedCaches = data.lootedCaches ?? state.lootedCaches;
  state.unlockedGates = data.unlockedGates ?? state.unlockedGates;
  state.incursionEnabled = data.incursionEnabled ?? state.incursionEnabled;
  state.tutorialActive = data.tutorialActive ?? state.tutorialActive;
  state.tutorialStep = data.tutorialStep ?? state.tutorialStep;
  state.bypassProgressionGates =
    data.bypassProgressionGates ?? state.bypassProgressionGates;
  state.flags = data.flags ?? state.flags;
  state.spawnAnchor = data.spawnAnchor ?? state.spawnAnchor;
  state.regionId = data.regionId ?? state.regionId;
  state.areaId = data.areaId ?? state.areaId;
  state.mapId = data.mapId ?? state.mapId;
  state.biomeId = data.biomeId ?? state.biomeId;
  if (Array.isArray(data.discoveredWaystations)) {
    state.discoveredWaystations = data.discoveredWaystations.filter(
      (id: string) => id !== 'ws_bog_drop_pod'
    );
  }
  if (Array.isArray(data.discoveredWaygates)) {
    state.discoveredWaygates = data.discoveredWaygates;
  }
  state.room = data.room ?? state.room;
  state.rx = data.rx ?? state.rx;
  state.ry = data.ry ?? state.ry;
  state.x = data.x ?? state.x;
  state.y = data.y ?? state.y;

  // Migrate any legacy standalone M00 Bog room save directly onto the Unified Bog Grid
  const legacyBogPlacement = getUnifiedBogRoomPlacement(state.room);
  if (legacyBogPlacement) {
    const unifiedPos = convertBogRoomPosToUnifiedPx(
      legacyBogPlacement.roomCoord,
      state.x,
      state.y,
      legacyBogPlacement.roomCoord === '3,0' ? 20 : 16,
      legacyBogPlacement.roomCoord === '3,0' ? 15 : 12
    );
    state.room = SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.rx = legacyBogPlacement.rx;
    state.ry = legacyBogPlacement.ry;
    state.x = unifiedPos.x;
    state.y = unifiedPos.y;
  }
  state.camX = undefined;
  state.camY = undefined;
  state.camRoomId = undefined;
  state.activeChunkX = undefined;
  state.activeChunkY = undefined;
  state.generatedChunks = {};
  const loadedRoomsRef = getOrionRoomsRef();
  if (loadedRoomsRef) {
    ensureExpanseGridAllocated(loadedRoomsRef, SUNKEN_BOG_EXPANSE_ROOM_ID, true);
  }
  state.hibernatedChunkEnemies =
    data.hibernatedChunkEnemies && typeof data.hibernatedChunkEnemies === 'object'
      ? data.hibernatedChunkEnemies
      : {};
  state.lastSafeChunkCoord =
    data.lastSafeChunkCoord && typeof data.lastSafeChunkCoord === 'object'
      ? data.lastSafeChunkCoord
      : undefined;
  state.litChunkLanterns =
    data.litChunkLanterns && typeof data.litChunkLanterns === 'object'
      ? { ...data.litChunkLanterns }
      : {};
  state.litLanternPins =
    data.litLanternPins && typeof data.litLanternPins === 'object'
      ? { ...data.litLanternPins }
      : {};
  // Auto-prune stale legacy pins & chunk-lantern entries that no longer sit on an actual 'L' Wayfarer Lantern tile
  // (e.g. old Border Town 4,0 torch coords or removed duplicate inner mini-dungeon lanterns)
  pruneStaleLanternPins(state);
  // Hydrate missing litLanternPins from remaining verified legacy litChunkLanterns entries (`room:L:tx,ty`)
  for (const [litKey, isLit] of Object.entries(state.litChunkLanterns)) {
    if (!isLit) continue;
    const match = /^([^:]+):L:(-?\d+),(-?\d+)$/.exec(litKey);
    if (!match) continue;
    const roomStr = match[1];
    const txNum = Number(match[2]);
    const tyNum = Number(match[3]);
    if (!Number.isFinite(txNum) || !Number.isFinite(tyNum)) continue;
    if (!isValidWayfarerLanternTile(roomStr, roomStr, txNum, tyNum)) continue;
    const pinKey = `${roomStr}:L:${txNum},${tyNum}`;
    const legacyPinKey = `${roomStr}:${txNum},${tyNum}`;
    const expanseCanonicalKey = `${SUNKEN_BOG_EXPANSE_ROOM_ID}:L:${txNum},${tyNum}`;
    if (
      roomStr !== SUNKEN_BOG_EXPANSE_ROOM_ID &&
      (state.litLanternPins[expanseCanonicalKey] ||
        state.litChunkLanterns[expanseCanonicalKey])
    ) {
      continue;
    }
    if (!state.litLanternPins[pinKey] && !state.litLanternPins[legacyPinKey]) {
      state.litLanternPins[pinKey] = {
        room: roomStr,
        effectiveRoom: roomStr,
        tx: txNum,
        ty: tyNum,
        label: `Wayfarer Lantern [${roomStr}]`,
      };
    }
  }
  for (const pin of Object.values(state.litLanternPins)) {
    stampLanternLocationExplored(state, pin.room, pin.effectiveRoom, pin.tx, pin.ty);
  }
  state.litCampfirePins =
    data.litCampfirePins && typeof data.litCampfirePins === 'object'
      ? { ...data.litCampfirePins }
      : {};
  hydrateLitCampfirePinsFromState(state);
  state.lanternAnchor = null;
  state.activeShrineAnchor =
    data.activeShrineAnchor && typeof data.activeShrineAnchor === 'object'
      ? data.activeShrineAnchor
      : null;
  state.dungeonProgress =
    data.dungeonProgress && typeof data.dungeonProgress === 'object'
      ? { ...data.dungeonProgress }
      : {};
  // Migrate legacy flat depth flags (`dng_depth_<id>`) into isolated dungeonProgress entries for Descents
  const legacyDescentSurface: Record<string, string> = {
    dng_linear: '9,-1',
    dng_roundhouse: '8,1',
  };
  for (const [dngId, surfaceCoord] of Object.entries(legacyDescentSurface)) {
    const legacyDepth = Number(state.flags?.[`dng_depth_${dngId}`] || 1);
    if (!state.dungeonProgress[dngId] && legacyDepth > 1) {
      state.dungeonProgress[dngId] = {
        dungeonId: dngId,
        mode: 'descent',
        currentFloor: 1,
        surfaceReturnRoom: surfaceCoord,
        completed: true,
        clearedRooms: {},
        unlockedGates: {},
        switchFlags: {},
        currentDepth: legacyDepth,
        maxUnlockedDepth: legacyDepth,
        highestCompletedDepth: Math.max(0, legacyDepth - 1),
      };
    }
  }
  state.inspectedObjects =
    data.inspectedObjects && typeof data.inspectedObjects === 'object'
      ? data.inspectedObjects
      : {};
  state.inspectedLootables =
    data.inspectedLootables && typeof data.inspectedLootables === 'object'
      ? { ...data.inspectedLootables }
      : {};
  if (data.discoveredCodex && typeof data.discoveredCodex === 'object') {
    state.discoveredCodex = {
      enemies: { ...(data.discoveredCodex.enemies || {}) },
      weapons: { ...(data.discoveredCodex.weapons || {}) },
      items: { ...(data.discoveredCodex.items || {}) },
      lore: { ...(data.discoveredCodex.lore || {}) },
    };
  }
  state.discoveredCodex = state.discoveredCodex || {};
  state.discoveredCodex.items = state.discoveredCodex.items || {};
  for (const slot of state.inventorySlots) {
    if (slot.count > 0) {
      state.discoveredCodex.items[slot.itemId] = true;
    }
  }
  state.pilotStats = normalizePilotStats(data.pilotStats);
  state.savedAt =
    typeof data.savedAt === 'number' && Number.isFinite(data.savedAt) && data.savedAt > 0
      ? data.savedAt
      : undefined;
  state.lastPlaytimeCheckpointMs = Date.now();
  state.pickupToasts = [];
  state.bossReturnFlames = {};
  state.clearedDeepFogDungeons =
    data.clearedDeepFogDungeons && typeof data.clearedDeepFogDungeons === 'object'
      ? data.clearedDeepFogDungeons
      : {};
  state.baseLight =
    typeof data.baseLight === 'number' && data.baseLight >= 5
      ? data.baseLight
      : Math.max(5, state.baseLight ?? 5);
  state.enemyBaseLight =
    typeof data.enemyBaseLight === 'number' && data.enemyBaseLight >= 5
      ? data.enemyBaseLight
      : Math.max(5, state.enemyBaseLight ?? 5);
  state.exploredTiles =
    data.exploredTiles && typeof data.exploredTiles === 'object'
      ? data.exploredTiles
      : {};
  state.preTrainingReturnAnchor =
    data.preTrainingReturnAnchor && typeof data.preTrainingReturnAnchor === 'object'
      ? data.preTrainingReturnAnchor
      : undefined;
  if (state.flags?.poe_state === 'companion') {
    state.poeCompanion = {
      x: state.x - 10,
      y: state.y - 10,
      z: 8,
      hoveringObjective: false,
      pulsePhase: 0,
    };
  } else {
    state.poeCompanion = undefined;
  }
  state.contextMenu = null;
  if (data.fogGraph && typeof data.fogGraph === 'object') {
    state.fogGraph = data.fogGraph;
    const roomsRef = getOrionRoomsRef();
    if (roomsRef) {
      rehydrateAetherFogRooms(roomsRef, state);
    }
  }
  // Migrate retired pre-layout-revision Cathedral/Sub-Vault rooms to their canonical successors
  if (
    state.room === 'cath_boss' ||
    (typeof state.room === 'string' && state.room.startsWith('cath_d'))
  ) {
    state.room = '5,0';
    state.rx = 5;
    state.ry = 0;
    state.x = 12 * TILE_SIZE;
    state.y = 10 * TILE_SIZE;
  } else if (typeof state.room === 'string' && state.room.startsWith('wcath_d')) {
    state.room = 'und_f1_r1';
    state.rx = 11;
    state.ry = 1;
    state.x = 9 * TILE_SIZE;
    state.y = 7 * TILE_SIZE;
  }
  // One-time v2.2.0 legacy Bucket A/B martial spine migration with 100% gem refund
  migrateLegacyMartialLoadoutV220(state);
  // One-time v2.2.5 Tree 0 Mobility & Thrusters revision migration with 100% gem refund
  migrateLegacyTree0MobilityV225(state);
  // Strip deprecated Knight's Oath reward feat/item/flag from older saves
  if (Array.isArray(state.equippedFeats)) {
    state.equippedFeats = state.equippedFeats.filter((id) => id !== 'knights_oath');
  }
  if (state.socketedFeatGems && 'knights_oath' in state.socketedFeatGems) {
    delete state.socketedFeatGems.knights_oath;
  }
  if (Array.isArray(state.inventorySlots)) {
    state.inventorySlots = state.inventorySlots.filter((s) => s.itemId !== 'knights_oath');
  }
  if (state.flags && 'knights_oath_earned' in state.flags) {
    delete state.flags.knights_oath_earned;
  }
}

/**
 * Executes `loadPilotRoster` (load pilot roster) in `playerSystem.ts`.
 */
export function loadPilotRoster(): OrionSavedPilotEntry[] {
  try {
    const raw = localStorage.getItem(ORION_PILOT_ROSTER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      }
    }
    // Migrate single canonical slot into roster if present
    const legacyRaw = localStorage.getItem(ORION_ACTIVE_SAVE_KEY);
    if (legacyRaw) {
      const data = JSON.parse(legacyRaw);
      const trait = TRAIT_REGISTRY[(data.traitLine as TraitLine) || 'Warrior'] || TRAIT_REGISTRY.Warrior;
      const legacyStats = normalizePilotStats(data.pilotStats);
      const legacySavedAt =
        typeof data.savedAt === 'number' && Number.isFinite(data.savedAt) && data.savedAt > 0
          ? data.savedAt
          : Date.now();
      const entry: OrionSavedPilotEntry = {
        pilotId: data.pilotId || `pilot_${(data.traitLine || 'warrior').toLowerCase()}_default`,
        pilotName: data.pilotName || 'Pilot Vane',
        traitLine: data.traitLine || 'Warrior',
        frameModel: trait.frameModel || 'PNSY W416',
        reactor: data.reactor || trait.reactor,
        level: data.level || 1,
        areaId: data.areaId || 'm00_the_bog',
        room: data.room || '0,0',
        tutorialActive: Boolean(data.tutorialActive ?? true),
        updatedAt: legacySavedAt,
        playtimeSeconds: legacyStats.playtimeSeconds,
        totalKills: legacyStats.totalKills,
        totalDeaths: legacyStats.totalDeaths,
        savedDataJson: legacyRaw,
      };
      localStorage.setItem(ORION_PILOT_ROSTER_KEY, JSON.stringify([entry]));
      return [entry];
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Executes `saveOrionGame` (save orion game) in `playerSystem.ts`. Mutates `state: OrionState`.
 */
export function saveOrionGame(state: OrionState): boolean {
  try {
    const savedAt = Date.now();
    const saveData = serializeOrionSaveData(state, savedAt);
    const json = JSON.stringify(saveData);
    localStorage.setItem(ORION_ACTIVE_SAVE_KEY, json);

    // Also upsert into the §2.4 Pilot Character Roster
    const roster = loadPilotRoster();
    const trait = TRAIT_REGISTRY[state.traitLine] || TRAIT_REGISTRY.Warrior;
    const stats = ensurePilotStats(state);
    const entry: OrionSavedPilotEntry = {
      pilotId: saveData.pilotId,
      pilotName: state.pilotName,
      traitLine: state.traitLine,
      frameModel: trait.frameModel || 'PNSY W416',
      reactor: state.reactor,
      level: state.level,
      areaId: state.areaId,
      room: state.room,
      tutorialActive: state.tutorialActive,
      updatedAt: savedAt,
      playtimeSeconds: stats.playtimeSeconds,
      totalKills: stats.totalKills,
      totalDeaths: stats.totalDeaths,
      savedDataJson: json,
    };
    const nextRoster = [
      entry,
      ...roster.filter((r) => r.pilotId !== entry.pilotId),
    ].slice(0, 12);
    localStorage.setItem(ORION_PILOT_ROSTER_KEY, JSON.stringify(nextRoster));
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates a loaded pilot's coordinates when resuming inside Camelot Border Town (`4,0`).
 * If a legacy save overlaps a newly placed solid wall, pillar, cistern, or locked portcullis tile,
 * safely relocates the pilot onto the open Central Campfire Plaza (`312, 264`).
 */
export function ensureSafeBorderTownSpawn(
  state: OrionState,
  rooms?: Record<string, string[]> | null
): boolean {
  if (state.room !== '4,0') return false;
  const grid = rooms?.['4,0'];
  if (!grid || grid.length === 0) return false;
  const { cols, rows } = getRoomDimensions(grid);
  const tx = Math.floor(state.x / TILE_SIZE);
  const ty = Math.floor(state.y / TILE_SIZE);
  const outOfBounds = tx < 0 || tx >= cols || ty < 0 || ty >= rows;
  const ch = outOfBounds ? '#' : grid[ty]?.[tx] || '.';
  const tileDef = getTileDefinition(ch, state.biomeId);
  const isBlocked =
    outOfBounds ||
    ch === '~' ||
    (tileDef.checkSolid ? tileDef.checkSolid(state, '4,0', tx, ty) : Boolean(tileDef.solid));
  if (isBlocked) {
    state.x = 312;
    state.y = 264;
    if (state.poeCompanion) {
      state.poeCompanion.x = 302;
      state.poeCompanion.y = 254;
    }
    return true;
  }
  return false;
}

/**
 * Validates a loaded pilot's coordinates when resuming on the Unified Bog Grid (`-3,-1`).
 * If a legacy save lands on a solid obstacle, locked gate, or corrosive mire after the Belldor Outskirts
 * layout realignment, snaps to the nearest dry walkable tile or safely relocates to Central Spawn (`-3,0`).
 */
export function ensureSafeBogExpanseSpawn(
  state: OrionState,
  rooms?: Record<string, string[]> | null
): boolean {
  if (state.room !== SUNKEN_BOG_EXPANSE_ROOM_ID) return false;
  const grid = rooms?.[SUNKEN_BOG_EXPANSE_ROOM_ID];
  if (!grid || grid.length === 0) return false;
  const { cols, rows } = getRoomDimensions(grid);
  const tx = Math.floor(state.x / TILE_SIZE);
  const ty = Math.floor(state.y / TILE_SIZE);

  const isTileBlocked = (x: number, y: number): boolean => {
    if (x < 0 || x >= cols || y < 0 || y >= rows) return true;
    const ch = grid[y]?.[x] || '#';
    if (ch === '~' || ch === '#' || ch === 'G') return true;
    const tileDef = getTileDefinition(ch, state.biomeId);
    return tileDef.checkSolid
      ? tileDef.checkSolid(state, SUNKEN_BOG_EXPANSE_ROOM_ID, x, y)
      : Boolean(tileDef.solid);
  };

  if (!isTileBlocked(tx, ty)) return false;

  // Prefer a nearby dry walkable tile within 3 tiles before falling back to Central Spawn (-3,0)
  for (let radius = 1; radius <= 3; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
        const nx = tx + dx;
        const ny = ty + dy;
        if (!isTileBlocked(nx, ny)) {
          state.x = nx * TILE_SIZE + 8;
          state.y = ny * TILE_SIZE + 8;
          if (state.poeCompanion) {
            state.poeCompanion.x = state.x - 10;
            state.poeCompanion.y = state.y - 10;
          }
          return true;
        }
      }
    }
  }

  const safeSpawn = getBogStartingClearingSpawnPx();
  state.x = safeSpawn.x;
  state.y = safeSpawn.y;
  state.rx = safeSpawn.rx;
  state.ry = safeSpawn.ry;
  if (state.poeCompanion) {
    state.poeCompanion.x = state.x - 10;
    state.poeCompanion.y = state.y - 10;
  }
  return true;
}

/**
 * Executes `loadOrionGame` (load orion game) in `playerSystem.ts`.
 */
export function loadOrionGame(state: OrionState): boolean {
  try {
    const raw = localStorage.getItem(ORION_ACTIVE_SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    applySerializedSaveDataToState(state, data);
    state.atTitleMenu = false;
    syncRoomHierarchyState(state);
    const roomsRef = getOrionRoomsRef();
    ensureSafeBorderTownSpawn(state, roomsRef);
    if (roomsRef) {
      spawnRoomEnemies(roomsRef, state);
      if (ensureSafeBogExpanseSpawn(state, roomsRef)) {
        spawnRoomEnemies(roomsRef, state);
      }
    }
    syncStateGates(state);
    notifyOrionStateChange();
    return true;
  } catch {
    return false;
  }
}

/**
 * Executes `loadPilotFromRoster` (load pilot from roster) in `playerSystem.ts`.
 */
export function loadPilotFromRoster(state: OrionState, pilotId: string): boolean {
  try {
    const roster = loadPilotRoster();
    const target = roster.find((r) => r.pilotId === pilotId);
    if (!target) return false;
    const data = JSON.parse(target.savedDataJson);
    applySerializedSaveDataToState(state, data);
    state.atTitleMenu = false;
    localStorage.setItem(ORION_ACTIVE_SAVE_KEY, target.savedDataJson);
    syncRoomHierarchyState(state);
    const roomsRef = getOrionRoomsRef();
    ensureSafeBorderTownSpawn(state, roomsRef);
    if (roomsRef) {
      spawnRoomEnemies(roomsRef, state);
      if (ensureSafeBogExpanseSpawn(state, roomsRef)) {
        spawnRoomEnemies(roomsRef, state);
      }
    }
    syncStateGates(state);
    notifyOrionStateChange();
    return true;
  } catch {
    return false;
  }
}

/**
 * Executes `deletePilotFromRoster` (delete pilot from roster) in `playerSystem.ts`.
 */
export function deletePilotFromRoster(pilotId: string): OrionSavedPilotEntry[] {
  try {
    const roster = loadPilotRoster().filter((r) => r.pilotId !== pilotId);
    localStorage.setItem(ORION_PILOT_ROSTER_KEY, JSON.stringify(roster));
    return roster;
  } catch {
    return [];
  }
}

/**
 * Formats the canonical save filename `ORION_<Character_name>.save` for a pilot callsign.
 */
export function formatOrionSaveFilename(pilotName: string): string {
  const cleaned = (pilotName || 'Pilot')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `ORION_${cleaned || 'Pilot'}.save`;
}

/**
 * Parsed metadata preview extracted from an imported `.save` or `.json` file.
 */
export interface OrionSaveImportPreview {
  pilotId: string;
  pilotName: string;
  traitLine: TraitLine;
  frameModel: string;
  reactor: ReactorFamily;
  level: number;
  areaId: string;
  room: string;
  tutorialActive: boolean;
  /** Authoritative save timestamp in epoch ms, or `null` for legacy saves without a timestamp */
  savedAt: number | null;
  playtimeSeconds: number;
  totalKills: number;
  totalDeaths: number;
  normalizedSaveData: Record<string, unknown>;
}

/**
 * Conflict descriptor returned when an imported save shares a pilot name with an existing
 * roster entry without sharing its timestamp.
 */
export interface OrionSaveImportConflict {
  existingEntry: OrionSavedPilotEntry;
  incoming: OrionSaveImportPreview;
}

/**
 * User resolution action for a save-import name/timestamp conflict.
 */
export type OrionSaveImportResolution =
  | { mode: 'overwrite' }
  | { mode: 'create_new'; newPilotName: string };

/**
 * Outcome returned by `importOrionPilotSaveJson`.
 */
export interface OrionSaveImportResult {
  ok: boolean;
  entry?: OrionSavedPilotEntry;
  conflict?: OrionSaveImportConflict;
  overwroteIdentical?: boolean;
  error?: string;
}

function normalizePilotNameKey(name: string): string {
  return (name || '').trim().toLowerCase();
}

function extractEntrySavedAt(entry: OrionSavedPilotEntry): number | null {
  try {
    const parsed = JSON.parse(entry.savedDataJson);
    if (
      parsed &&
      typeof parsed.savedAt === 'number' &&
      Number.isFinite(parsed.savedAt) &&
      parsed.savedAt > 0
    ) {
      return parsed.savedAt;
    }
  } catch {
    // Fall back to roster updatedAt
  }
  return typeof entry.updatedAt === 'number' &&
    Number.isFinite(entry.updatedAt) &&
    entry.updatedAt > 0
    ? entry.updatedAt
    : null;
}

/**
 * Inspects a raw `.save` / `.json` file string without mutating localStorage, returning
 * normalized preview metadata and whether it conflicts with an existing roster entry.
 */
export function inspectOrionPilotSaveImport(rawText: string): {
  ok: boolean;
  preview?: OrionSaveImportPreview;
  conflict?: OrionSaveImportConflict;
  matchingIdenticalEntry?: OrionSavedPilotEntry;
  error?: string;
} {
  try {
    const trimmed = (rawText || '').trim();
    if (!trimmed) {
      return { ok: false, error: 'SAVE FILE IS EMPTY' };
    }
    const parsed = JSON.parse(trimmed);
    const candidate = Array.isArray(parsed) ? parsed[0] : parsed;
    if (!candidate || typeof candidate !== 'object') {
      return { ok: false, error: 'INVALID SAVE FORMAT' };
    }

    const saveDataRaw =
      typeof candidate.savedDataJson === 'string'
        ? JSON.parse(candidate.savedDataJson)
        : candidate;

    if (!saveDataRaw || typeof saveDataRaw !== 'object') {
      return { ok: false, error: 'UNRECOGNIZED SAVE PAYLOAD' };
    }

    const saveData: Record<string, unknown> = { ...(saveDataRaw as Record<string, unknown>) };
    const rawTrait = saveData.traitLine as TraitLine;
    const validTrait: TraitLine =
      rawTrait && rawTrait in TRAIT_REGISTRY ? rawTrait : 'Warrior';
    const trait = TRAIT_REGISTRY[validTrait] || TRAIT_REGISTRY.Warrior;
    const pilotName =
      typeof saveData.pilotName === 'string' && saveData.pilotName.trim()
        ? saveData.pilotName.trim().slice(0, 22)
        : `Pilot ${validTrait}`;
    const pilotId =
      typeof saveData.pilotId === 'string' && saveData.pilotId.trim()
        ? saveData.pilotId.trim()
        : `pilot_${validTrait.toLowerCase()}_${pilotName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString(36)}`;

    const incomingSavedAt: number | null =
      typeof saveData.savedAt === 'number' &&
      Number.isFinite(saveData.savedAt) &&
      saveData.savedAt > 0
        ? saveData.savedAt
        : typeof candidate.updatedAt === 'number' &&
            Number.isFinite(candidate.updatedAt) &&
            candidate.updatedAt > 0
          ? candidate.updatedAt
          : null;

    const stats = normalizePilotStats(saveData.pilotStats);
    saveData.pilotId = pilotId;
    saveData.pilotName = pilotName;
    saveData.traitLine = validTrait;
    saveData.pilotStats = stats;

    const preview: OrionSaveImportPreview = {
      pilotId,
      pilotName,
      traitLine: validTrait,
      frameModel: trait.frameModel || 'PNSY W416',
      reactor: (saveData.reactor as ReactorFamily) || trait.reactor,
      level: typeof saveData.level === 'number' ? Math.max(1, saveData.level) : 1,
      areaId: typeof saveData.areaId === 'string' && saveData.areaId ? saveData.areaId : 'm00_the_bog',
      room: typeof saveData.room === 'string' && saveData.room ? saveData.room : '0,0',
      tutorialActive: Boolean(saveData.tutorialActive ?? false),
      savedAt: incomingSavedAt,
      playtimeSeconds: stats.playtimeSeconds,
      totalKills: stats.totalKills,
      totalDeaths: stats.totalDeaths,
      normalizedSaveData: saveData,
    };

    const roster = loadPilotRoster();
    const targetNameKey = normalizePilotNameKey(pilotName);
    const existingByName = roster.find(
      (r) => normalizePilotNameKey(r.pilotName) === targetNameKey
    );

    if (existingByName) {
      const existingSavedAt = extractEntrySavedAt(existingByName);
      if (
        incomingSavedAt !== null &&
        existingSavedAt !== null &&
        incomingSavedAt === existingSavedAt
      ) {
        return {
          ok: true,
          preview,
          matchingIdenticalEntry: existingByName,
        };
      }
      return {
        ok: true,
        preview,
        conflict: {
          existingEntry: existingByName,
          incoming: preview,
        },
      };
    }

    return { ok: true, preview };
  } catch {
    return { ok: false, error: 'INVALID .SAVE / .JSON FILE' };
  }
}

/**
 * Exports either a saved roster entry (`OrionSavedPilotEntry`) or the live `OrionState`
 * as a JSON-formatted `.save` file named `ORION_<Character_name>.save`, preserving its
 * authoritative `savedAt` timestamp for round-trip conflict detection.
 */
export function exportOrionPilotSaveFile(
  target: OrionSavedPilotEntry | OrionState
): string | null {
  try {
    let pilotName = 'Pilot';
    let jsonPayload = '';

    if ('savedDataJson' in target && typeof target.savedDataJson === 'string') {
      pilotName = target.pilotName || 'Pilot';
      try {
        const parsed = JSON.parse(target.savedDataJson);
        pilotName = parsed.pilotName || pilotName;
        if (
          typeof parsed.savedAt !== 'number' ||
          !Number.isFinite(parsed.savedAt) ||
          parsed.savedAt <= 0
        ) {
          parsed.savedAt = target.updatedAt || Date.now();
        }
        jsonPayload = JSON.stringify(parsed, null, 2);
      } catch {
        jsonPayload = target.savedDataJson;
      }
    } else {
      const state = target as OrionState;
      saveOrionGame(state);
      const serialized = serializeOrionSaveData(state, state.savedAt);
      pilotName = serialized.pilotName || 'Pilot';
      jsonPayload = JSON.stringify(serialized, null, 2);
    }

    const filename = formatOrionSaveFilename(pilotName);
    if (typeof document !== 'undefined' && typeof Blob !== 'undefined') {
      const blob = new Blob([jsonPayload], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
    return filename;
  } catch {
    return null;
  }
}

/**
 * Imports a `.save` or `.json` save file (treating `.save` identically to `.json`),
 * validates and normalizes the pilot payload, and enforces name/timestamp conflict checks:
 * - Matching name + matching timestamp silently overwrites the existing roster entry.
 * - Matching name + different/missing timestamp returns `{ ok: false, conflict }` unless
 *   a `resolution` (`overwrite` or `create_new` with a unique `newPilotName`) is provided.
 */
export function importOrionPilotSaveJson(
  rawText: string,
  activeState?: OrionState | null,
  autoLoadIntoState: boolean = false,
  resolution?: OrionSaveImportResolution
): OrionSaveImportResult {
  const inspection = inspectOrionPilotSaveImport(rawText);
  if (!inspection.ok || !inspection.preview) {
    return { ok: false, error: inspection.error || 'INVALID .SAVE / .JSON FILE' };
  }

  const { preview, conflict, matchingIdenticalEntry } = inspection;

  if (conflict && !resolution) {
    return { ok: false, conflict };
  }

  try {
    const roster = loadPilotRoster();
    const saveData: Record<string, unknown> = { ...preview.normalizedSaveData };
    const effectiveSavedAt = preview.savedAt ?? Date.now();
    let finalPilotId = preview.pilotId;
    let finalPilotName = preview.pilotName;
    let replacePilotId: string | null = null;
    let overwroteIdentical = false;

    if (matchingIdenticalEntry && !resolution) {
      finalPilotId = matchingIdenticalEntry.pilotId;
      replacePilotId = matchingIdenticalEntry.pilotId;
      overwroteIdentical = true;
    } else if (conflict && resolution) {
      if (resolution.mode === 'overwrite') {
        finalPilotId = conflict.existingEntry.pilotId;
        replacePilotId = conflict.existingEntry.pilotId;
      } else {
        const cleanedNewName = (resolution.newPilotName || '').trim().slice(0, 22);
        if (!cleanedNewName) {
          return {
            ok: false,
            conflict,
            error: 'PLEASE ENTER A NEW PILOT NAME',
          };
        }
        const newNameKey = normalizePilotNameKey(cleanedNewName);
        if (roster.some((r) => normalizePilotNameKey(r.pilotName) === newNameKey)) {
          return {
            ok: false,
            conflict,
            error: `A SAVE NAMED "${cleanedNewName.toUpperCase()}" ALREADY EXISTS`,
          };
        }
        finalPilotName = cleanedNewName;
        finalPilotId = `pilot_${preview.traitLine.toLowerCase()}_${cleanedNewName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 6)}`;
      }
    }

    saveData.pilotId = finalPilotId;
    saveData.pilotName = finalPilotName;
    saveData.savedAt = effectiveSavedAt;

    const canonicalJson = JSON.stringify(saveData);
    const entry: OrionSavedPilotEntry = {
      pilotId: finalPilotId,
      pilotName: finalPilotName,
      traitLine: preview.traitLine,
      frameModel: preview.frameModel,
      reactor: preview.reactor,
      level: preview.level,
      areaId: preview.areaId,
      room: preview.room,
      tutorialActive: preview.tutorialActive,
      updatedAt: effectiveSavedAt,
      playtimeSeconds: preview.playtimeSeconds,
      totalKills: preview.totalKills,
      totalDeaths: preview.totalDeaths,
      savedDataJson: canonicalJson,
    };

    const nextRoster = [
      entry,
      ...roster.filter(
        (r) => r.pilotId !== entry.pilotId && (!replacePilotId || r.pilotId !== replacePilotId)
      ),
    ].slice(0, 16);
    localStorage.setItem(ORION_PILOT_ROSTER_KEY, JSON.stringify(nextRoster));
    localStorage.setItem(ORION_ACTIVE_SAVE_KEY, canonicalJson);

    if (autoLoadIntoState && activeState) {
      loadPilotFromRoster(activeState, entry.pilotId);
    }
    notifyOrionStateChange();
    return { ok: true, entry, overwroteIdentical };
  } catch {
    return { ok: false, error: 'INVALID .SAVE / .JSON FILE' };
  }
}

/**
 * §2.4 Pilot Creation (LOCKED):
 * Created at New Game: trait line selection, then pilot name, then start at Level 1
 * in the starting zone (M00 The Bog 0,0) with that trait line's default loadout.
 */
export function createNewPilotGame(
  state: OrionState,
  traitLine: TraitLine,
  pilotName: string
): void {
  const cleanName = pilotName.trim() || `Pilot ${traitLine}`;
  const fresh = createInitialOrionState(traitLine, cleanName);
  fresh.pilotId = `pilot_${traitLine.toLowerCase()}_${Date.now().toString(36)}`;
  fresh.atTitleMenu = false;
  fresh.poeCompanion = undefined;
  fresh.preTrainingReturnAnchor = undefined;

  Object.assign(state, fresh);
  state.poeCompanion = undefined;
  state.preTrainingReturnAnchor = undefined;
  state.camX = undefined;
  state.camY = undefined;
  state.camRoomId = undefined;
  state.activeChunkX = undefined;
  state.activeChunkY = undefined;
  state.generatedChunks = {};
  syncRoomHierarchyState(state);
  const roomsRef = getOrionRoomsRef();
  if (roomsRef) {
    ensureExpanseGridAllocated(roomsRef, SUNKEN_BOG_EXPANSE_ROOM_ID, true);
    updateChunkedRoomStreaming(roomsRef, state, true);
    spawnRoomEnemies(roomsRef, state);
  }
  syncStateGates(state);
  resetPilotPlaytimeClock(state);
  saveOrionGame(state);
  notifyOrionStateChange();
}

/**
 * Executes `createInitialOrionState` (create initial orion state) in `playerSystem.ts`.
 */
export function createInitialOrionState(
  traitLine: TraitLine = 'Warrior',
  pilotName: string = 'Pilot Vane'
): OrionState {
  const defaultTrait = TRAIT_REGISTRY[traitLine] || TRAIT_REGISTRY.Warrior;
  const startingWeapons =
    defaultTrait.startingWeapons?.length >= 2
      ? [...defaultTrait.startingWeapons]
      : ['gladius_boltcaster', 'khopesh'];
  const primaryWeaponDef = getWeaponDefinition(startingWeapons[0]);
  const startPos = getBogStartingClearingSpawnPx();
  const starterFeats = createStarterFeatLoadout(traitLine);
  return {
    pilotId: `pilot_${traitLine.toLowerCase()}_${pilotName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')}`,
    regionId: 'region_belldor_outskirts',
    areaId: 'm00_the_bog',
    mapId: 'map_bog_chunked_expanse',
    biomeId: 'belldor_bog',
    room: SUNKEN_BOG_EXPANSE_ROOM_ID,
    rx: -3,
    ry: 0,
    discoveredWaystations: [],
    discoveredWaygates: [],

    x: startPos.x,
    y: startPos.y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    onGround: true,
    dir: 'S',
    faceX: 0,
    faceY: 1,
    t: 0,
    glidePhase: 'idle',
    glideFrame: 0,
    glideStepIndex: 0,
    glideStepTimer: 0,
    glideRecoveryFrames: [],
    glideInertiaVx: 0,
    glideInertiaVy: 0,
    knockbackVx: 0,
    knockbackVy: 0,
    recoilRestrictionTimer: 0,
    recoilSpeedMult: 1,
    hitstopTimer: 0,
    spawnGraceTimer: 3.0,
    staggerRecoveryTimer: 0,
    currentMu: 0,
    baseWeight: 110,
    effectiveWeight: 110,
    stability: 48,
    lastInertiaOutcome: 'none',
    lastInertiaOutcomeTimer: 0,
    lastImpactDv: 0,
    lastImpactDvEff: 0,

    pilotName,
    traitLine,
    reactor: defaultTrait.reactor,

    level: defaultTrait.startingLevel || 1,
    heat: 0,
    maxHeat: 100,
    energy: 100,
    maxEnergy: 100,

    shields: {
      type: defaultTrait.baseShield.type,
      capacity: defaultTrait.baseShield.capacity,
      maxCapacity: defaultTrait.baseShield.capacity,
      overloaded: false,
      overloadTimer: 0,
      rechargeDelay: 0,
    },
    armor: {
      type: defaultTrait.baseArmor.type,
      threshold: defaultTrait.baseArmor.threshold,
      rating: defaultTrait.baseArmor.rating,
      durability: defaultTrait.baseArmor.durability,
      maxDurability: defaultTrait.baseArmor.durability,
    },
    frame: {
      integrity: 200,
      maxIntegrity: 200,
      state: 'Operational',
    },

    equippedWeapons: [startingWeapons[0]],
    activeWeaponIndex: 0,
    weaponSwapCooldown: 0,

    ammo: primaryWeaponDef?.shotsPerChain ?? 9,
    maxAmmo: primaryWeaponDef?.shotsPerChain ?? 9,
    isReloading: false,
    reloadTimer: 0,
    reloadDuration: primaryWeaponDef?.reloadDurationSec ?? 3.15,
    skillCooldowns: [0, 0, 0, 0, 0],

    activeSkillSlot: null,
    activeActionId: null,
    skillTellTimer: 0,
    skillActionTimer: 0,

    assignedActions: {
      L: 'weapon_swap',
      R: 'weapon_skill_2',
    },
    actionCooldowns: {},
    overdriveTimer: 0,
    opticMarkTimer: 0,

    lockedTargetId: null,

    hasBoosterKit: true,
    isBoosterDashing: false,
    isContinuousBoosting: false,
    bHoldTimer: 0,
    boosterTimer: 0,
    boosterCooldown: 0,
    boosterDirX: 0,
    boosterDirY: 1,
    activeMobilityStance: starterFeats.equippedFeats.includes('artillery_assist')
      ? 'artillery_assist'
      : starterFeats.equippedFeats.includes('shock_dampening')
        ? 'shock_dampening'
        : starterFeats.equippedFeats.includes('wake_stabilizer') &&
            !starterFeats.equippedFeats.includes('momentum_guard')
          ? 'wake_stabilizer'
          : null,
    activeMobilityMode: starterFeats.equippedFeats.includes('shock_dampening')
      ? 'siege'
      : starterFeats.equippedFeats.includes('momentum_guard')
        ? 'guard'
        : starterFeats.equippedFeats.includes('dynamic_engagement')
          ? 'aggressive'
          : starterFeats.equippedFeats.includes('shadow_step')
            ? 'stealth'
            : starterFeats.equippedFeats.includes('wake_stabilizer')
              ? 'wake'
              : starterFeats.equippedFeats.includes('backstep')
                ? 'backstep'
                : null,
    stationaryAnchorTimer: 0,
    outriggerMoveDelayTimer: 0,
    phaseEchoOrigin: null,
    sanctifiedWakeTimer: 0,
    dashIFrameTimer: 0,
    darkMatterConcealmentTimer: 0,
    pendingPhaseArrivalOverlapTimer: 0,
    postStealthAmbushTimer: 0,
    shadowStrideArmorRepaired: 0,
    shadowStrideExitHeatPending: false,
    shieldCrashCooldownTimer: 0,
    dashHitTargetIds: [],
    mobilityDecoys: [],
    nextMobilityDecoyId: 1,
    siegeShieldingActive: false,
    siegeDampeningActive: false,
    wakeAuraActive: false,
    momentumGuardPostDashTimer: 0,

    salvageScrap: 85,
    inventorySlots: consolidateInventorySlots([
      { itemId: 'demantoid_flask', count: 2 },
      { itemId: 'grail_water', count: 1 },
      { itemId: 'spinel_flask', count: 1 },
      { itemId: 'kyanite_flask', count: 1 },
      ...createStarterGemPouch(traitLine),
    ]),
    equippedFeats: starterFeats.equippedFeats,
    socketedFeatGems: starterFeats.socketedFeatGems,
    pilotSkills: createInitialPilotSkills(traitLine),
    equipmentSlots: createInitialEquipmentSlots(traitLine),
    presence: 100,

    clearedRooms: {},
    lootedCaches: {},
    unlockedGates: {},
    incursionEnabled: true,

    tutorialActive: true,
    tutorialStep: 'drop_pod_boot',
    bypassProgressionGates: false,
    baseLight: 5,
    enemyBaseLight: 5,
    exploredTiles: {},
    litChunkLanterns: {},
    litLanternPins: {},
    litCampfirePins: {},
    lanternAnchor: null,
    activeShrineAnchor: null,
    dungeonProgress: {},
    inspectedObjects: {},
    inspectedLootables: {},
    bossReturnFlames: {},
    discoveredCodex: {
      enemies: {},
      weapons: {
        [startingWeapons[0]]: true,
      },
      items: {
        demantoid_flask: true,
        grail_water: true,
        spinel_flask: true,
        kyanite_flask: true,
      },
      lore: {},
    },
    pilotStats: {
      playtimeSeconds: 0,
      totalKills: 0,
      totalDeaths: 0,
      enemyKills: {},
    },
    pickupToasts: [],
    contextMenu: null,
    flags: {
      [V220_MARTIAL_SPINE_MIGRATION_FLAG]: true,
      [TREE0_MOBILITY_V225_MIGRATION_FLAG]: true,
      poe_state: 'unmet',
      poe_lantern_gift: false,
      campfire_unlocked: false,
      first_campfire_lit: false,
      bog_exit_revealed: false,
      bedivere_ring_choice: 'unchosen',
      bedivere_list_collected: false,
      bedivere_list_items: 0,
      lady_of_the_lake_defeated: false,
      orc_raid_active: false,
      town_trust: 0,
      grail_fragments: 0,
      dungeon_switches: 0,
      knights_pulled_together: false,
      cathedral_door_open: false,
    },
    spawnAnchor: {
      areaId: 'm00_the_bog',
      room: SUNKEN_BOG_EXPANSE_ROOM_ID,
      x: startPos.x,
      y: startPos.y,
    },

    enemies: [],
    pickups: [],
    projectiles: [],
    particles: [],

    toastText: null,
    toastTimer: 0,
    promptText: null,
    flickerTimer: 0,
    useStandardResolutionHud: true,
    isFallingIntoPit: false,
    lastSafeLandingPos: {
      room: SUNKEN_BOG_EXPANSE_ROOM_ID,
      x: startPos.x,
      y: startPos.y,
    },
    dismissedPromptKey: null,
    atTitleMenu: true,
  };
}

// ─── 2. CAPABILITY GATES, FLAGS & TRAIT LINE PROFILES ────────────────────────

/**
 * Executes `computeCapabilityGates` (compute capability gates) in `playerSystem.ts`.
 */
export function computeCapabilityGates(state: OrionState): OrionCapabilityGates {
  const bypass = Boolean(state.bypassProgressionGates);
  const lvl = bypass ? 20 : Math.max(1, state.level);
  const levelBand = getLevelBand(lvl);
  const standardProgressionUnlocked = isStandardProgressionUnlocked(state);

  // §5 Level Sequence (LOCKED):
  // L1 (Enter Bog): Weapon Set 1 Action 1, Basic Dash, Belt Slots 1-2, Torso
  // L2 (Poe Interaction): Weapon Set 1 Action 2, Weapon Set 2 Action 1, Weapon Swap, Legs Slot, Belt Slots 3-4
  // L3 (Enter Border Town): Weapon Set 1 Actions 3-5, Weapon Set 2 Action 2, Head Slot
  // L4 (Border Town Midpoint): Generator Slot, Weapon Set 2 Actions 3-5, Aux Slots 1-2
  // L5 (Border Town Benchmark): Arms Slot, Aux Slots 3-4
  // L6 (Border Town Complete): Utility Slot active (Action 6) + Class Default Utility Item
  const set1UnlockedActions =
    lvl >= 3 || !state.tutorialActive ? [1, 2, 3, 4, 5] : lvl >= 2 ? [1, 2] : [1];
  const set2UnlockedActions =
    lvl >= 4 || !state.tutorialActive ? [1, 2, 3, 4, 5] : lvl >= 3 ? [1, 2] : lvl >= 2 ? [1] : [];

  const isWeaponSet2Active = state.activeWeaponIndex > 0;
  const activeSetActions = isWeaponSet2Active ? set2UnlockedActions : set1UnlockedActions;
  const unlockedSkillSlots = activeSetActions.map((a) => a - 1);

  const maxWeaponSlots = lvl >= 13 ? 4 : lvl >= 2 || !state.tutorialActive ? 2 : 1;
  const beltSlotsUnlocked = lvl >= 2 || bypass ? 4 : 2;
  const auxSlotsUnlocked = lvl >= 5 || bypass ? 4 : lvl >= 4 ? 2 : 0;

  const utilitySlotActive = lvl >= 6 || bypass;
  const legsSlotActive = lvl >= 2 || bypass || state.hasBoosterKit;
  const headSlotActive = lvl >= 3 || bypass;
  const generatorSlotActive = lvl >= 4 || bypass;
  const armsSlotActive = lvl >= 5 || bypass;

  // Basic Dash is online at Level 1 (Enter Bog); Legs slot unlocks at Level 2
  const canBoosterDash = true;
  const canWeaponSwap =
    (lvl >= 2 || !state.tutorialActive || bypass) &&
    Boolean(
      state.equipmentSlots?.slot2 ||
        state.equipmentSlots?.slot3 ||
        state.equippedWeapons.length > 1
    );
  const heatSystemActive = generatorSlotActive;
  const energySystemActive = generatorSlotActive;
  const opticsActive = headSlotActive;
  const armSidearmActive = armsSlotActive;
  const defensiveSlots = auxSlotsUnlocked;

  const unlockedFeatTiers = computeUnlockedFeatTiers(state.pilotSkills, bypass);
  const featSlots = Math.max(
    2,
    unlockedFeatTiers.length * 2,
    (state.equippedFeats || []).length
  );

  const presenceActive = lvl >= 11 || bypass;
  const coreSystemActive = lvl >= 17 || bypass;

  const effectiveLoadCapacity = computeEffectiveLoadCapacity(
    state.traitLine,
    state.equippedFeats || [],
    state
  );
  const currentWeaponId =
    state.equipmentSlots?.slot1 ||
    state.equippedWeapons[state.activeWeaponIndex] ||
    'gladius_boltcaster';
  const activeWeapon = getWeaponDefinition(currentWeaponId);
  const activeWeaponWeight = activeWeapon?.weightClass || 'medium';
  const loadPenalty = computeLoadPenalty(effectiveLoadCapacity, activeWeaponWeight, state);

  return {
    levelBand,
    standardProgressionUnlocked,
    maxWeaponSlots,
    unlockedSkillSlots,
    set1UnlockedActions,
    set2UnlockedActions,
    beltSlotsUnlocked,
    auxSlotsUnlocked,
    utilitySlotActive,
    legsSlotActive,
    headSlotActive,
    generatorSlotActive,
    armsSlotActive,
    canBoosterDash,
    canWeaponSwap,
    heatSystemActive,
    energySystemActive,
    opticsActive,
    armSidearmActive,
    defensiveSlots,
    featSlots,
    unlockedFeatTiers,
    presenceActive,
    coreSystemActive,
    effectiveLoadCapacity,
    activeWeaponWeight,
    loadPenalty,
  };
}

/**
 * Executes `syncStateGates` (sync state gates) in `playerSystem.ts`. Mutates `state: OrionState`.
 */
export function syncStateGates(state: OrionState): OrionCapabilityGates {
  if (!state.pilotSkills) {
    state.pilotSkills = createInitialPilotSkills(state.traitLine);
  }
  if (!state.equipmentSlots) {
    state.equipmentSlots = createInitialEquipmentSlots(state.traitLine);
  }
  const defaultSlots = createInitialEquipmentSlots(state.traitLine);
  if (!state.equipmentSlots.headOptics) {
    state.equipmentSlots.headOptics = defaultSlots.headOptics;
  }
  if (!state.equipmentSlots.armActuators) {
    state.equipmentSlots.armActuators = defaultSlots.armActuators;
  }
  state.equipmentSlots.unlockedEquipment = state.equipmentSlots.unlockedEquipment || [];
  for (const eqId of state.equippedWeapons || []) {
    if (eqId && !state.equipmentSlots.unlockedEquipment.includes(eqId)) {
      state.equipmentSlots.unlockedEquipment.push(eqId);
    }
  }
  if (!state.equipmentSlots.unlockedEquipment.includes('aether_catalyst')) {
    state.equipmentSlots.unlockedEquipment.push('aether_catalyst');
  }
  if (!state.equipmentSlots.unlockedEquipment.includes(INERTIAL_TELEMETRY_SENSORY_ID)) {
    state.equipmentSlots.unlockedEquipment.push(INERTIAL_TELEMETRY_SENSORY_ID);
  }
  state.equipmentSlots.unlockedMods = state.equipmentSlots.unlockedMods || [];
  if (!state.equipmentSlots.unlockedMods.includes('mod_inertial_gyro_telemetry')) {
    state.equipmentSlots.unlockedMods.push('mod_inertial_gyro_telemetry');
  }

  // Synchronize Character Level (1..20) as a direct 1:1 expression of active socketed Feats
  syncPostTutorialFrameLevel(state);

  if (
    (state.level >= 2 || !state.tutorialActive || state.bypassProgressionGates) &&
    state.equippedWeapons.length < 2
  ) {
    unlockLevel2SecondaryWeapon(state);
  }

  const profile = TRAIT_REGISTRY[state.traitLine] || TRAIT_REGISTRY.Warrior;

  state.equipmentSlots.slot1 =
    state.equipmentSlots.slot1 || state.equippedWeapons[0] || 'long_sword';
  if (state.equipmentSlots.slot2 === undefined) {
    const candidate2 = state.equippedWeapons[1] || null;
    state.equipmentSlots.slot2 =
      candidate2 && !isTwoHandOnlyWeapon(candidate2, state) ? candidate2 : null;
  }
  if (state.equipmentSlots.slot3 === undefined) {
    state.equipmentSlots.slot3 = null;
  }

  // v2.1 Auto-Migration: Any Advanced Energy Shield in slot1 or slot2 automatically migrates to slot3 (Aux [BACK])
  if (state.equipmentSlots.slot2 && isAdvancedEnergyShieldEquipment(state.equipmentSlots.slot2)) {
    state.equipmentSlots.slot3 = state.equipmentSlots.slot2;
    state.equipmentSlots.slot2 = 'shield_01_buckler';
    state.equipmentSlots.auxActive = false;
  }
  if (state.equipmentSlots.slot1 && isAdvancedEnergyShieldEquipment(state.equipmentSlots.slot1)) {
    state.equipmentSlots.slot3 = state.equipmentSlots.slot1;
    const fallbackMain =
      state.equippedWeapons.find((w) => !isAdvancedEnergyShieldEquipment(w)) || 'long_sword';
    state.equipmentSlots.slot1 = fallbackMain;
    state.equipmentSlots.auxActive = false;
  }

  // Enforce: Only Launchers/Carriers and Advanced Energy Shields may occupy `slot3` (`Aux [BACK]`)
  if (
    state.equipmentSlots.slot3 &&
    !isLauncherEquipment(state.equipmentSlots.slot3) &&
    !isAdvancedEnergyShieldEquipment(state.equipmentSlots.slot3)
  ) {
    if (
      !state.equipmentSlots.slot2 &&
      !isTwoHandOnlyWeapon(state.equipmentSlots.slot3, state)
    ) {
      state.equipmentSlots.slot2 = state.equipmentSlots.slot3;
    }
    state.equipmentSlots.slot3 = 'carrier_01_bandolier';
    state.equipmentSlots.auxActive = false;
  }
  if (!state.equipmentSlots.slot3 || isAdvancedEnergyShieldEquipment(state.equipmentSlots.slot3)) {
    state.equipmentSlots.auxActive = false;
  }
  if (isTwoHandOnlyWeapon(state.equipmentSlots.slot1, state)) {
    state.equipmentSlots.mainGrip = '2h';
    const slot1Def = getWeaponDefinition(state.equipmentSlots.slot1);
    if (slot1Def?.legendarySpec?.strictTwoHandedNoOffhand) {
      state.equipmentSlots.slot2 = null;
    }
  } else if (!state.equipmentSlots.mainGrip) {
    state.equipmentSlots.mainGrip = state.equipmentSlots.slot2 ? '1h' : '2h';
  }
  state.equipmentSlots.head =
    state.equipmentSlots.head || `${profile.frameModel || 'Mark-IV'} Sensor Visor`;
  state.equipmentSlots.arms =
    state.equipmentSlots.arms || `${profile.frameModel || 'Mark-IV'} Actuator Vambraces`;
  state.equipmentSlots.plating =
    state.equipmentSlots.plating ||
    `${profile.frameModel || 'Mark-IV'} ${profile.baseArmor.type} Plating`;
  state.equipmentSlots.utility = state.equipmentSlots.utility || 'utility_ichor_surge';

  state.equipmentSlots.weaponSet1 = [
    state.equipmentSlots.slot1 || 'gladius_boltcaster',
    state.equipmentSlots.weaponSet1?.[1] || null,
  ];
  state.equipmentSlots.weaponSet2 = [
    state.equipmentSlots.slot2 || '',
    state.equipmentSlots.weaponSet2?.[1] || null,
  ];

  // Resolve live stats from Equipped Coreplate, Reactor Core, Head & Aux 3/4 Hardware
  const hwStats = resolveEquippedHardwareStats(state);
  state.reactor = hwStats.reactorFamily;
  state.armor.type = hwStats.armorType;

  // Apply Static Budget Interface Feat Modifiers + v2.1 Three-Class Shield & Layer 2 Armor Resolution
  const featMods = computeInterfaceFeatModifiers(state.equippedFeats || []);
  const activeFeats = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);

  const handSlots = [state.equipmentSlots.slot1, state.equipmentSlots.slot2].filter(
    (id): id is string => Boolean(id)
  );
  const slot3Id = state.equipmentSlots.slot3;
  const allGear = [...handSlots, ...(slot3Id ? [slot3Id] : [])];

  let shieldArmorDurDelta = 0;
  let shieldArmorThrDelta = 0;
  let shieldArmorRtgDelta = 0;
  let componentStabilityDelta = 0;

  let legendaryArmorFloorDur = 0;
  let legendaryArmorFloorRtg = 0;
  let legendaryArmorFloorThr = 0;

  let physicalGuardValue = 0;
  let maxGuardPosture = 100;
  let hasPhysicalShield = false;
  let unbreakableGuard = false;
  let nonShieldGearBonus = 0;

  for (const wId of allGear) {
    const def = getWeaponDefinition(wId);
    const gemMod = getWeaponGemCombatModifiers(state, wId);
    const modProf = gemMod.modificationProfile;
    const isPhysShield = isPhysicalShieldEquipment(wId);
    const isAdvEnergy = isAdvancedEnergyShieldEquipment(wId);

    if (modProf) {
      shieldArmorDurDelta += modProf.shieldDurabilityDelta;
      shieldArmorThrDelta += modProf.armorThresholdDelta;
      shieldArmorRtgDelta += modProf.armorRatingDelta;
      componentStabilityDelta += modProf.stabilityDelta;
    }

    if (isPhysShield && def) {
      hasPhysicalShield = true;
      if (def.legendarySpec?.armorProfile) {
        legendaryArmorFloorDur = Math.max(
          legendaryArmorFloorDur,
          def.legendarySpec.armorProfile.durability
        );
        legendaryArmorFloorRtg = Math.max(
          legendaryArmorFloorRtg,
          def.legendarySpec.armorProfile.rating
        );
        legendaryArmorFloorThr = Math.max(
          legendaryArmorFloorThr,
          def.legendarySpec.armorProfile.threshold
        );
      } else if (def.armorProfile) {
        shieldArmorDurDelta += def.armorProfile.durability;
        shieldArmorRtgDelta += def.armorProfile.rating;
        shieldArmorThrDelta += def.armorProfile.threshold;
      }
      const thisGuardVal =
        (def.activeGuardDisruption || 0) + (modProf?.activeGuardDisruptionDelta || 0);
      physicalGuardValue = Math.max(physicalGuardValue, thisGuardVal);
      maxGuardPosture += (def.guardPostureBonus || 0) + (modProf?.guardPostureDelta || 0);
      if (
        wId.includes('leg_aegis') ||
        getActiveLegendaryEngineHooks(state, wId).has('UNBREAKABLE_DIRECTIONAL_GUARD')
      ) {
        unbreakableGuard = true;
      }
    } else if (!isAdvEnergy) {
      nonShieldGearBonus += (def?.passiveShieldBonus || 0) + gemMod.maxShieldBonus;
    }
  }

  if (hasPhysicalShield) {
    if (activeFeats.includes('stabilizer_pulse')) physicalGuardValue += 3;
    if (activeFeats.includes('siege_ward')) {
      physicalGuardValue += 4;
      maxGuardPosture += 25;
    }
    if (activeFeats.includes('unfaltering')) {
      physicalGuardValue += 6;
      maxGuardPosture += 40;
    }
    if (activeFeats.includes('hardening_light')) {
      physicalGuardValue += 4;
    }
  }

  state.armor.threshold = Math.max(
    1,
    legendaryArmorFloorThr,
    hwStats.armorThreshold + shieldArmorThrDelta
  );
  state.armor.rating = Math.max(
    1,
    legendaryArmorFloorRtg,
    hwStats.armorRating + shieldArmorRtgDelta
  );

  // Class I: Basic Aether Field value & overload limit (§2.1–§2.2)
  const totalHardwareShield =
    hwStats.baseShieldCapacity + hwStats.hardwareShieldBonus + nonShieldGearBonus;
  const clvl = Math.max(1, state.level || 1);
  const basicFeatBonus =
    (activeFeats.includes('stabilizer_pulse') ? 3 : 0) +
    (activeFeats.includes('empowered_ward') ? 4 : 0);
  const basicValue = clvl + Math.floor(totalHardwareShield / 20) + basicFeatBonus;
  const overloadMult =
    activeFeats.includes('unfaltering') || activeFeats.includes('hardening_light')
      ? 3.0
      : activeFeats.includes('siege_ward')
        ? 2.5
        : 2.0;
  const basicOverloadLimit = Math.floor(basicValue * overloadMult);

  state.shields.basicValue = basicValue;
  state.shields.basicOverloadLimit = basicOverloadLimit;
  state.shields.physicalGuardValue = physicalGuardValue;
  state.shields.maxGuardPosture = maxGuardPosture;
  state.shields.guardPosture = Math.min(
    maxGuardPosture,
    state.shields.guardPosture ?? maxGuardPosture
  );
  state.shields.unbreakableGuard = unbreakableGuard;

  // Class II: Advanced Energy Shield (strictly when slot3 has an Advanced Energy Shield)
  const hasAdvancedEnergyShield = Boolean(
    slot3Id && isAdvancedEnergyShieldEquipment(slot3Id)
  );
  const prevMode = state.shields.mode;

  if (hasAdvancedEnergyShield && slot3Id) {
    const eDef = getWeaponDefinition(slot3Id);
    const eGemMod = getWeaponGemCombatModifiers(state, slot3Id);
    const eModProf = eGemMod.modificationProfile;
    const baseSpec = getBaseClassIIShieldSpec(slot3Id);
    const baseRatio = eDef?.shieldAbsorptionRatio ?? baseSpec.absorptionRatio;
    const baseBreakCd = eDef?.shieldBreakCooldownSec ?? baseSpec.breakCooldownSec;

    let featRatioDelta = 0;
    if (activeFeats.includes('empowered_ward') || activeFeats.includes('overclocked_ward')) {
      featRatioDelta -= 0.05;
    }
    if (activeFeats.includes('stabilizer_pulse')) {
      featRatioDelta -= 0.03;
    }
    if (activeFeats.includes('hardening_light')) {
      featRatioDelta -= 0.06;
    }

    // Subtle hardware bonus: hardware shield capacity improves absorption efficiency slightly
    const hwRatioBonus = totalHardwareShield > 0 ? -Math.min(0.08, totalHardwareShield * 0.001) : 0;
    const absorptionRatio = computeShieldAbsorptionRatio(
      baseRatio,
      (eModProf?.shieldAbsorptionRatioDelta || 0) + featRatioDelta + hwRatioBonus
    );
    const cooldownDuration = resolveEnergyShieldBreakCooldownSec(
      baseBreakCd,
      eModProf?.breakCooldownSecDelta || 0,
      eModProf?.breakCooldownMultiplier ?? 1.0
    );
    const featRebootDelta =
      activeFeats.includes('unfaltering') || activeFeats.includes('hardening_light')
        ? 0.1
        : 0;
    const rebootEnergyRatio = Number(
      Math.max(
        0.1,
        Math.min(0.5, BASE_ZERO_ENERGY_REBOOT_RATIO + (eModProf?.rebootEnergyRatioDelta || 0) + featRebootDelta)
      ).toFixed(2)
    );
    const absorbedHitHeatMult = eModProf?.absorbedHitHeatMultiplier ?? 1.0;
    const breakShockwaveDamage = eModProf?.breakShockwaveDamage ?? 0;
    const breakShockwaveRadiusPx = eModProf?.breakShockwaveRadiusPx ?? 0;
    const maxE = Math.max(1, state.maxEnergy || 100);

    state.shields.mode = 'advanced_energy';
    state.shields.type = 'energy';
    state.shields.absorptionRatio = absorptionRatio;
    state.shields.breakCooldownBaseSec = baseBreakCd;
    state.shields.cooldownDuration = cooldownDuration;
    state.shields.rebootEnergyRatio = rebootEnergyRatio;
    state.shields.absorbedHitHeatMult = absorbedHitHeatMult;
    state.shields.breakShockwaveDamage = breakShockwaveDamage;
    state.shields.breakShockwaveRadiusPx = breakShockwaveRadiusPx;
    state.shields.noDamageRechargeDelaySec = 0;
    state.shields.rechargeDelay = 0;
    state.shields.maxEnergyPool = maxE;
    state.shields.maxCapacity = maxE;

    if (prevMode !== 'advanced_energy') {
      state.shields.energyPhase = 'active';
      state.shields.cooldownTimer = 0;
      state.shields.overloaded = false;
      state.shields.overloadTimer = 0;
      state.shields.capacity = state.energy ?? maxE;
      state.shields.energyPool = state.energy ?? maxE;
    } else if (state.shields.overloaded || state.shields.energyPhase === 'cooldown') {
      state.shields.capacity = 0;
      state.shields.energyPool = 0;
    } else {
      state.shields.energyPhase = 'active';
      state.shields.capacity = state.energy ?? maxE;
      state.shields.energyPool = state.energy ?? maxE;
    }
  } else {
    state.shields.mode = 'basic_field';
    state.shields.type = hasPhysicalShield ? 'physical' : 'energy';
    state.shields.maxEnergyPool = 0;
    state.shields.energyPool = 0;
    state.shields.absorptionRatio = undefined;
    state.shields.breakShockwaveDamage = 0;
    state.shields.breakShockwaveRadiusPx = 0;
    state.shields.maxCapacity = basicValue;
    if (prevMode === 'advanced_energy') {
      state.shields.basicBroken = false;
      state.shields.overloaded = false;
      state.shields.overloadTimer = 0;
      state.shields.capacity = basicValue;
    } else {
      state.shields.capacity = state.shields.basicBroken ? 0 : basicValue;
      state.shields.overloaded = Boolean(state.shields.basicBroken);
    }
  }

  const targetMaxArmor = Math.max(
    10,
    legendaryArmorFloorDur,
    hwStats.baseArmorDurability +
      hwStats.hardwareArmorBonus +
      featMods.armorDurabilityDelta +
      shieldArmorDurDelta
  );
  if (state.armor.maxDurability !== targetMaxArmor) {
    const armorDiff = targetMaxArmor - state.armor.maxDurability;
    state.armor.maxDurability = targetMaxArmor;
    if (armorDiff > 0) {
      state.armor.durability = Math.min(
        state.armor.maxDurability,
        state.armor.durability + armorDiff
      );
    } else {
      state.armor.durability = Math.min(state.armor.durability, state.armor.maxDurability);
    }
  }

  const gates = computeCapabilityGates(state);
  state.gates = gates;

  if (state.activeWeaponIndex >= state.equippedWeapons.length) {
    state.activeWeaponIndex = 0;
  }

  const activeWId =
    state.equipmentSlots.slot1 ||
    state.equippedWeapons[state.activeWeaponIndex] ||
    'gladius_boltcaster';
  const activeWDef = getWeaponDefinition(activeWId);
  if (activeWDef) {
    const activeGemMod = getWeaponGemCombatModifiers(state, activeWId);
    const activeModProf = activeGemMod.modificationProfile;
    const isMeleeNoReload =
      Boolean(activeWDef.moveset[0]?.noReload) ||
      activeWDef.equipmentRole === 'melee' ||
      activeWDef.equipmentRole === 'shield';
    if (isMeleeNoReload) {
      const baseComboLen =
        activeWDef.moveset[0]?.comboSequence?.length || activeWDef.shotsPerChain || 3;
      const comboLen = activeModProf?.comboStepCountOverride
        ? Math.min(baseComboLen, activeModProf.comboStepCountOverride)
        : baseComboLen;
      state.maxAmmo = comboLen;
      state.ammo = comboLen;
      state.isReloading = false;
      state.reloadTimer = 0;
      state.reloadDuration = 0;
    } else {
      const nativeSlot1Link = getNativeInteractionForSlot(state, 'slot1');
      const nativeReloadMult = nativeSlot1Link.active
        ? nativeSlot1Link.payload.reloadTimeMult
        : 1.0;
      const specEval = evaluateActiveSpecialistStance(state);
      const isBowSingleShot =
        (activeWDef.category === 'Bows' || Boolean(activeWDef.moveset[0]?.isChargeable)) &&
        activeModProf?.effectiveAction1Mode !== 'BURST_VOLLEY';
      const ammoMult = activeModProf?.ammoMultiplier ?? 1.0;
      const rawBaseShots = isBowSingleShot
        ? 1
        : Math.max(1, Math.round(activeWDef.shotsPerChain * ammoMult));
      const targetMaxAmmo = isBowSingleShot
        ? Math.max(1, Math.round(1 * ammoMult))
        : rawBaseShots + activeGemMod.bonusMaxAmmo;
      if (state.maxAmmo !== targetMaxAmmo) {
        state.maxAmmo = targetMaxAmmo;
        state.ammo = Math.min(state.ammo, state.maxAmmo);
      }
      const combinedReloadMult = clampTempoMultiplier(
        (activeModProf?.reloadTimeMultiplier ?? 1.0) *
          specEval.passiveModifiers.reloadDurationMult *
          nativeReloadMult
      );
      state.reloadDuration = Number(
        Math.max(0.45, activeWDef.reloadDurationSec * combinedReloadMult).toFixed(2)
      );
    }
  }

  const inertiaProfile = resolvePlayerInertiaProfile(state);
  state.baseWeight = inertiaProfile.totalBaseWeight;
  state.stability = Math.max(10, inertiaProfile.stability + componentStabilityDelta);
  state.effectiveWeight = computeEffectiveWeight(
    inertiaProfile.totalBaseWeight,
    state.currentMu || 0
  );

  syncPlayerReactorSystem(state);

  return gates;
}

/**
 * Active Reactor Loading Event types (`Energy System Overhaul Specification v2.1` §4.3 & §9).
 */
export type ActiveReactorLoadingEvent =
  | 'dash_start'
  | 'melee_combo_finisher'
  | 'melee_hit'
  | 'backstab_or_sweet_spot'
  | 'ranged_sweetspot_hit'
  | 'ranged_salvo_skill'
  | 'blink_through_enemy'
  | 'support_or_guard_block'
  | 'timed_parry'
  | 'weapon_swap';

/**
 * Resolves the `v2.1.1` §2.1 Core Reactor Equipment Efficiency Bias multiplier (`0.85` to `1.0`)
 * and `ARC-02 Capacitive Pulse Bank` storage bias for an energy-consuming action.
 */
export function resolveReactorEquipmentBiasEnergyMult(
  state: OrionState,
  options?: {
    weaponId?: string;
    actionSlot?: number;
    damageType?: string;
    isBurstDash?: boolean;
    isPhaseBlink?: boolean;
    isChannelOrBoost?: boolean;
    isCasterOrBeam?: boolean;
    isShieldGuardOrWard?: boolean;
    isBasicFieldHit?: boolean;
    isStealthAction?: boolean;
  }
): number {
  const reactorId =
    state.reactorSystem?.reactorEquipmentBiasId ||
    findHardwareItemByNameOrId(state.equipmentSlots?.reactorCore)?.id ||
    '';
  const storageId =
    findHardwareItemByNameOrId(state.equipmentSlots?.reactorStorage)?.id ||
    state.equipmentSlots?.reactorStorage ||
    '';

  const wpnId =
    options?.weaponId ||
    state.equipmentSlots?.slot1 ||
    state.equippedWeapons?.[state.activeWeaponIndex] ||
    '';
  const wDef = wpnId ? getWeaponDefinition(wpnId) : undefined;
  const role = wDef?.equipmentRole;
  const weightClass = wDef?.weightClass;
  const category = wDef?.category;
  const isLauncher = Boolean(wpnId && isLauncherEquipment(wpnId));
  const dmgType = options?.damageType || wDef?.moveset?.[0]?.damageType || 'Impact';
  const slot = options?.actionSlot;

  let mult = 1.0;

  switch (reactorId) {
    case 'reactor_pnsy_plasma_mk4':
      if (
        options?.isBurstDash ||
        (role === 'melee' && (dmgType === 'Impact' || dmgType === 'Pierce'))
      ) {
        mult *= 0.88;
      }
      break;
    case 'reactor_arc_capacitive_mk4':
      if (weightClass === 'heavy' || isLauncher || slot === 3 || slot === 5) {
        mult *= 0.88;
      }
      break;
    case 'reactor_ti_manaheart_mk4':
      if (
        options?.isBasicFieldHit ||
        options?.isShieldGuardOrWard ||
        slot === 4 ||
        role === 'shield'
      ) {
        mult *= 0.85;
      }
      break;
    case 'reactor_cl_lattice_mk4':
      if (
        role === 'ranged' ||
        category === 'Casters' ||
        category === 'Bows' ||
        options?.isCasterOrBeam
      ) {
        mult *= 0.88;
      }
      break;
    case 'reactor_rad_v8_turbine':
      if (
        options?.isBurstDash ||
        options?.isChannelOrBoost ||
        (role === 'melee' && (slot === 2 || slot === 3 || slot === 5))
      ) {
        mult *= 0.85;
      }
      break;
    case 'reactor_aes_bulwark_bank':
      if (
        weightClass === 'heavy' ||
        isLauncher ||
        state.activeMobilityStance === 'artillery_assist'
      ) {
        mult *= 0.85;
      }
      break;
    case 'reactor_sanc_gilded_well':
      if (
        options?.isCasterOrBeam ||
        options?.isShieldGuardOrWard ||
        dmgType === 'Beam' ||
        dmgType === 'Wave' ||
        dmgType === 'Pulse'
      ) {
        mult *= 0.85;
      }
      break;
    case 'reactor_vx_cryo_lattice':
      if (
        options?.isPhaseBlink ||
        options?.isStealthAction ||
        weightClass === 'light' ||
        (state.darkMatterConcealmentTimer || 0) > 0
      ) {
        mult *= 0.85;
      }
      break;
    case 'reactor_crafted_garnet_furnace':
      if (
        (role === 'melee' && weightClass === 'heavy') ||
        dmgType === 'Impact' ||
        dmgType === 'Blast'
      ) {
        mult *= 0.85;
      }
      break;
    case 'reactor_crafted_sapphire_accumulator':
      if (
        role === 'ranged' ||
        dmgType === 'Beam' ||
        dmgType === 'Pulse' ||
        slot === 3 ||
        slot === 5
      ) {
        mult *= 0.88;
      }
      break;
    case 'reactor_crafted_diamond_heart':
      mult *= 0.9;
      break;
  }

  // ARC-02 Capacitive Pulse Bank (rsub_arc_cap_bank): -10% Energy Cost on Heavy Weapons & Burst/Beam Actions
  if (
    storageId === 'rsub_arc_cap_bank' &&
    (weightClass === 'heavy' ||
      options?.isCasterOrBeam ||
      dmgType === 'Beam' ||
      dmgType === 'Blast' ||
      slot === 3 ||
      slot === 5)
  ) {
    mult *= 0.9;
  }

  return mult;
}

/**
 * Resolves and synchronizes `state.reactorSystem` from the pilot's equipped Core Reactor,
 * the 3 parallel `0G` Reactor Sub-Systems (`reactorStorage`, `reactorDischarge`, `reactorLoader`),
 * equipped weapon/shield/hardware constant upkeep demands, and active Feat contracts (`v2.1` §2–§9 & `v2.1.1` §2).
 */
export function syncPlayerReactorSystem(state: OrionState): ReactorSystemState {
  const hwStats = resolveEquippedHardwareStats(state);
  const activeFeats = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);

  const hasOverpressuredCore =
    activeFeats.includes('radiant_overflow') || activeFeats.includes('overcharge');
  const hasPlasmaConduit =
    activeFeats.includes('overclock_guard') || activeFeats.includes('energy_redistribution');
  const hasCoreOverclock = activeFeats.includes('core_overclock');
  const hasCapacitorBank =
    activeFeats.includes('convergence_field') || activeFeats.includes('font_of_power');
  const hasHeavyFrameRigging =
    activeFeats.includes('tree1_heavy_frame') || activeFeats.includes('tree1_superheavy_frame');
  const hasShieldHarmonics =
    activeFeats.includes('stabilizer_pulse') || activeFeats.includes('empowered_ward');
  const hasSiegeWard = activeFeats.includes('siege_ward');
  const hasDarkMatterShift =
    (activeFeats.includes('shadow_step') || activeFeats.includes('shadow_sanctuary')) &&
    ((state.darkMatterConcealmentTimer || 0) > 0 || (state.stealthDrTimer || 0) > 0);

  const prev = state.reactorSystem;

  // 1. Core Reactor Meta-Stats + Feat Contracts (§3.2 & §9)
  let energyPerCycle = hwStats.energyPerCycle;
  if (hasOverpressuredCore) {
    energyPerCycle = Math.round(energyPerCycle * 1.25);
  }
  let cycleIntervalSec = hwStats.cycleIntervalSec;
  if (hasCoreOverclock) {
    cycleIntervalSec = Math.max(0.28, Number((cycleIntervalSec / 1.15).toFixed(2)));
  }
  let thermalEfficiency = hwStats.thermalEfficiency;
  if (hasOverpressuredCore) {
    thermalEfficiency -= 0.1;
  }
  if (hasPlasmaConduit) {
    thermalEfficiency += 0.1;
  }
  thermalEfficiency = Math.max(0.4, Math.min(0.95, Number(thermalEfficiency.toFixed(2))));

  const passiveHeatVent = hwStats.passiveHeatVent;
  const maxEnergy = Math.max(
    40,
    hwStats.maxEnergy + (hasCapacitorBank ? 30 : 0)
  );
  const maxDischargePerSec = Math.max(
    18,
    hwStats.maxDischargePerSec + (hasCapacitorBank ? 10 : 0)
  );

  // 2. Constant Upkeep Drain (`E/s`) across Hardware + Weapons + Slot 3 Aux (§2.1, §2.2, §5.2, §6.3)
  let weaponAndAuxUpkeep = 0;
  const slot1Id = state.equipmentSlots?.slot1 || state.equippedWeapons?.[0] || null;
  const slot2Id = state.equipmentSlots?.slot2 || null;
  const slot3Id = state.equipmentSlots?.slot3 || null;
  const is2HGrip =
    state.equipmentSlots?.mainGrip === '2h' ||
    Boolean(slot1Id && isTwoHandOnlyWeapon(slot1Id, state));

  const computeWeaponUpkeep = (wpnId: string | null | undefined, isHolsteredSide: boolean): number => {
    if (!wpnId || isHolsteredSide) return 0;
    const def = getWeaponDefinition(wpnId);
    if (!def) return 0;
    // §6.3: When an Advanced Energy Shield enters its post-break cooldown phase, its constant upkeep drops to 0.0 E/s
    if (
      isAdvancedEnergyShieldEquipment(wpnId) &&
      (state.shields.energyPhase === 'cooldown' || state.shields.overloaded)
    ) {
      return 0;
    }
    const baseUpkeep = def.upkeepPerSec ?? 0;
    if (baseUpkeep <= 0) return 0;
    const modProf = getWeaponGemCombatModifiers(state, wpnId).modificationProfile;
    let mult = modProf?.upkeepMultiplier ?? 1.0;
    if (
      hasHeavyFrameRigging &&
      def.equipmentRole === 'melee' &&
      def.weightClass === 'heavy'
    ) {
      mult *= 0.8;
    }
    if (isAdvancedEnergyShieldEquipment(wpnId)) {
      if (hasShieldHarmonics) mult *= 0.75;
      const isStationary = Math.hypot(state.vx || 0, state.vy || 0) < 3.0;
      if (hasSiegeWard && isStationary) mult *= 0.6;
    }
    return baseUpkeep * mult;
  };

  weaponAndAuxUpkeep += computeWeaponUpkeep(slot1Id, false);
  if (slot2Id && slot2Id !== slot1Id) {
    // §5.2: A holstered 1H weapon in Slot 2 while mainGrip === '2h' is powered down and draws 0.0 E/s
    weaponAndAuxUpkeep += computeWeaponUpkeep(slot2Id, is2HGrip);
  }
  if (slot3Id && slot3Id !== slot1Id && slot3Id !== slot2Id) {
    weaponAndAuxUpkeep += computeWeaponUpkeep(slot3Id, false);
  }

  let hardwareUpkeep = hwStats.hardwareUpkeepPerSec;
  if (hasHeavyFrameRigging) {
    hardwareUpkeep *= 0.92;
  }

  const rawTotalUpkeep =
    (hardwareUpkeep + weaponAndAuxUpkeep) * Math.max(0.25, 1 + hwStats.upkeepMultDelta);
  const totalConstantUpkeep = Number(Math.max(0, rawTotalUpkeep).toFixed(2));

  // 3. Gross Generation & Net Energy Balance (`E/s`)
  const kyaniteActive = (prev?.kyaniteCadenceTimer || 0) > 0;
  const effectiveInterval = kyaniteActive ? cycleIntervalSec / 1.2 : cycleIntervalSec;
  const stealthShiftBonus = hasDarkMatterShift ? 3.0 : 0;
  const grossGenerationPerSec = Number(
    (energyPerCycle / Math.max(0.2, effectiveInterval) + stealthShiftBonus).toFixed(2)
  );
  const netEnergyBalancePerSec = Number(
    (grossGenerationPerSec - totalConstantUpkeep).toFixed(2)
  );

  state.maxEnergy = maxEnergy;
  if (typeof state.energy !== 'number' || Number.isNaN(state.energy)) {
    state.energy = maxEnergy;
  } else if (prev && prev.maxEnergy !== maxEnergy && maxEnergy > prev.maxEnergy) {
    state.energy = Math.min(maxEnergy, state.energy + (maxEnergy - prev.maxEnergy));
  } else {
    state.energy = Math.min(maxEnergy, Math.max(0, state.energy));
  }

  const nextSys: ReactorSystemState = {
    energyPerCycle,
    cycleIntervalSec,
    cycleTimer: prev ? Math.min(cycleIntervalSec, prev.cycleTimer) : 0,
    thermalEfficiency,
    passiveHeatVent,
    storedEnergy: state.energy,
    energy: state.energy,
    maxEnergy,
    maxDischargePerSec,
    maxDischargeRate: maxDischargePerSec,
    rollingDischargeUsed: prev?.rollingDischargeUsed ?? 0,
    rollingDischargeWindowSec: prev?.rollingDischargeWindowSec ?? 0,
    totalConstantUpkeep,
    constantUpkeepPerSec: totalConstantUpkeep,
    grossGenerationPerSec,
    grossEnergyPerSec: grossGenerationPerSec,
    netEnergyBalancePerSec,
    netEnergyPerSec: netEnergyBalancePerSec,
    powerTripTimer: prev?.powerTripTimer ?? 0,
    emergencyReserveCooldownTimer: prev?.emergencyReserveCooldownTimer ?? 0,
    spinelSwapIcdTimer: prev?.spinelSwapIcdTimer ?? 0,
    activeLoaderIcdTimer: prev?.activeLoaderIcdTimer ?? 0,
    kyaniteCadenceTimer: prev?.kyaniteCadenceTimer ?? 0,
    demantoidEfficiencyTimer: prev?.demantoidEfficiencyTimer ?? 0,
    overflowRoutingMode: hwStats.overflowRoutingMode,
    allowOvercurrentSurge: hwStats.allowOvercurrentSurge || hasCoreOverclock,
    overcurrentHeatPerExcessE:
      hwStats.overcurrentHeatPerExcessE > 0
        ? hwStats.overcurrentHeatPerExcessE
        : hasCoreOverclock
          ? 1.5
          : 0,
    shieldEmergencyShunt: hwStats.shieldEmergencyShunt,
    activeLoadingMode: hwStats.activeLoadingMode,
    emergencyReserveBuffer: hwStats.emergencyReserveBuffer,
    reactorEquipmentBiasId: hwStats.equippedReactorId,
  };

  state.reactorSystem = nextSys;
  return nextSys;
}

/**
 * Triggers Zero-Energy (`0 E`) Power-Trip Collapse (`Energy System Overhaul Specification v2.1` §6.2 & `v2.1.1` §1.1):
 * 1. If `emergencyReserveBuffer` (`ARC Well-Reservoir Expansion`) is ready (`20s` CD), injects `+18` Energy at `1 E` instead of tripping.
 * 2. Otherwise sets `storedEnergy = 0`, `powerTripTimer = 0.45`, interrupts active attacks/channels/boosts,
 *    and forces Layer 1 Shield collapse (`advanced_energy` enters break cooldown; `basic_field` sets `basicBroken = true` with `5.0s` `basicBreakTimer`).
 */
export function triggerZeroEnergyCollapse(
  state: OrionState,
  ctx?: OrionCombatContext
): boolean {
  const sys = state.reactorSystem || syncPlayerReactorSystem(state);

  if (sys.emergencyReserveBuffer && sys.emergencyReserveCooldownTimer <= 0) {
    sys.emergencyReserveCooldownTimer = 20.0;
    state.energy = Math.min(sys.maxEnergy, 19);
    sys.storedEnergy = state.energy;
    soundSystem.playPowerup();
    triggerEntityFlash(state, '#38bdf8', 0.16, 'shield');
    ctx?.spawnParticles(
      state.x,
      state.y,
      state.z + 10,
      10,
      '#38bdf8',
      'RESERVE BUFFER (+18 E)'
    );
    ctx?.say('ARC WELL-RESERVOIR EMERGENCY RESERVE TRIGGERED (+18 ENERGY · 20S CD)');
    notifyOrionStateChange();
    return false;
  }

  state.energy = 0;
  sys.storedEnergy = 0;
  sys.energy = 0;
  sys.powerTripTimer = Math.max(sys.powerTripTimer, ZERO_ENERGY_POWER_TRIP_SEC);
  state.heat = Math.min(state.maxHeat, state.heat + ZERO_ENERGY_HEAT_SPIKE);
  state.shields.pendingRebootEnergyRatio =
    state.shields.rebootEnergyRatio ?? BASE_ZERO_ENERGY_REBOOT_RATIO;

  // Interrupt active attack, channel, bow draw, or booster
  state.activeSkillSlot = null;
  state.activeActionId = null;
  state.activeSkillCooldownKey = null;
  state.activeActionHand = null;
  state.activeActionWeight = undefined;
  state.skillTellTimer = 0;
  state.skillActionTimer = 0;
  state.combatQueuedChainShot = false;
  state.isChargingBow = false;
  state.bowChargeTimer = 0;
  state.isBoosterDashing = false;
  state.isContinuousBoosting = false;
  state.bHoldTimer = 0;

  // Tree 0 F (`Juxtaposed`): Despawn all active decoys immediately on 0E Power Trip
  despawnAllMobilityDecoys(state, 'DECOYS TRIPPED (0E)', ctx);

  // Immediate Layer 1 Shield Collapse (§6.2.1 & Class II Energy Shield Redux)
  if (state.shields.mode === 'advanced_energy') {
    state.shields.capacity = 0;
    state.shields.energyPool = 0;
    state.shields.energyPhase = 'cooldown';
    state.shields.overloaded = true;
    const breakCd = state.shields.cooldownDuration ?? state.shields.breakCooldownBaseSec ?? 2.5;
    state.shields.cooldownTimer = Math.max(state.shields.cooldownTimer || 0, breakCd);
    state.shields.overloadTimer = state.shields.cooldownTimer;
  } else {
    state.shields.basicBroken = true;
    state.shields.overloaded = true;
    state.shields.capacity = 0;
    state.shields.basicBreakDuration = 5.0;
    state.shields.basicBreakTimer = Math.max(state.shields.basicBreakTimer || 0, 5.0);
    state.shields.overloadTimer = state.shields.basicBreakTimer;
    state.shields.basicReigniteTimer = 0;
  }

  soundSystem.playMenuBeep();
  triggerEntityFlash(state, '#f43f5e', 0.22, 'stagger');
  ctx?.spawnParticles(
    state.x,
    state.y,
    state.z + 10,
    12,
    '#f43f5e',
    '0-ENERGY POWER TRIP! (0.45S)'
  );
  ctx?.say('0-ENERGY POWER COLLAPSE — SHIELD OFFLINE & 0.45S POWER-TRIP LOCKOUT!');
  notifyOrionStateChange();
  return true;
}

/**
 * Applies Core Reactor Equipment Efficiency Bias and caster/beam feat discounts
 * to a raw discrete Energy cost. Shared between `consumePlayerEnergy` and decoy pre-checks.
 */
export function computeScaledActionEnergyCost(
  state: OrionState,
  rawAmount: number,
  options?: {
    weaponId?: string;
    actionSlot?: number;
    damageType?: string;
    isBurstDash?: boolean;
    isPhaseBlink?: boolean;
    isChannelOrBoost?: boolean;
    isCasterOrBeam?: boolean;
    isShieldGuardOrWard?: boolean;
    isBasicFieldHit?: boolean;
    isStealthAction?: boolean;
  }
): number {
  if (rawAmount <= 0) return 0;
  let amount = rawAmount * resolveReactorEquipmentBiasEnergyMult(state, options);
  if (options?.isCasterOrBeam) {
    const activeFeats = (state.equippedFeats || [])
      .map((fid) => normalizeCanonicalFeatId(fid))
      .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
    if (
      activeFeats.includes('overclock_guard') ||
      activeFeats.includes('energy_redistribution')
    ) {
      amount *= 0.9;
    }
  }
  return Number(Math.max(0, amount).toFixed(2));
}

/**
 * Computes the base Action 1 Heat cost before bow charge scaling, Load heat penalty,
 * and Feat heat-generation multipliers. Shared between manual Action 1 strikes and decoys.
 */
export function computeAction1BaseHeatCost(
  rawActionHeat: number,
  compStats: { heatPerActionDelta?: number; heatCostMultiplier?: number } | undefined,
  hasLightWpnFeat: boolean
): number {
  return Math.max(
    0,
    (rawActionHeat + (compStats?.heatPerActionDelta ?? 0)) *
      (compStats?.heatCostMultiplier ?? 1.0) *
      (hasLightWpnFeat ? 0.85 : 1.0)
  );
}

/**
 * Resolves the player's full scaled Main Hand Action 1 Energy and Heat costs (100% parity
 * with manual Action 1 attacks, including Weapon/Component mods, Light Weapon feat,
 * Load penalty heat multiplier, Feat heat-gen multiplier, and Reactor efficiency bias).
 */
export function resolveMainHandAction1ResourceCosts(
  state: OrionState,
  weaponId?: string
): {
  weaponId: string;
  damageType: string;
  isCasterOrBeam: boolean;
  gemScaledEnergy: number;
  finalEnergyCost: number;
  finalHeatCost: number;
} {
  const effectiveWeaponId =
    weaponId || state.equipmentSlots?.slot1 || state.equippedWeapons[0] || '';
  const weapon = effectiveWeaponId ? getWeaponDefinition(effectiveWeaponId) : undefined;
  const action = weapon?.moveset?.[0];
  const arch = classifyWeaponCombatArchetype(weapon, effectiveWeaponId);
  const gemCombatMods = getWeaponGemCombatModifiers(state, effectiveWeaponId);
  const modProfile = gemCombatMods.modificationProfile;
  const compStats = modProfile?.statModifiers;
  const damageType = modProfile?.effectiveDamageType || action?.damageType || 'Impact';
  const isCasterOrBeam = arch.category === 'Casters' || damageType === 'Beam';

  const activeFeats = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
  const featMods = computeInterfaceFeatModifiers(state.equippedFeats || [], state);
  const loadPenalty = state.gates?.loadPenalty;
  const currentWpnWt = effectiveWeaponId
    ? getWeaponInstanceEquipWeight(effectiveWeaponId, state)
    : 0;
  const hasLightWpnFeat =
    currentWpnWt <= 8 && activeFeats.includes('tree1_light_weapons');

  const rawActionEnergy = action?.actionEnergyCost ?? weapon?.actionEnergyCost ?? 0;
  const gemScaledEnergy =
    rawActionEnergy * (modProfile?.actionEnergyCostMultiplier ?? 1.0);
  const finalEnergyCost = computeScaledActionEnergyCost(state, gemScaledEnergy, {
    weaponId: effectiveWeaponId,
    actionSlot: 1,
    damageType,
    isCasterOrBeam,
  });

  const baseActionHeat = computeAction1BaseHeatCost(
    action?.heatCost ?? 0,
    compStats,
    hasLightWpnFeat
  );
  const finalHeatCost = Number(
    (baseActionHeat * (loadPenalty?.heatMult ?? 1.0) * featMods.heatGenMult).toFixed(2)
  );

  return {
    weaponId: effectiveWeaponId,
    damageType,
    isCasterOrBeam,
    gemScaledEnergy,
    finalEnergyCost,
    finalHeatCost,
  };
}

/**
 * Pays `100%` of the player's scaled Main Hand Action 1 Energy and Heat cost for an attacking
 * `Juxtaposed` decoy strike. Skips safely (returning `false` without forcing a `0E` Power Trip)
 * if the player is in Power Trip, Thermal Lockout, lacks Energy headroom, or would exceed the
 * rolling discharge bus ceiling without over-current surge support.
 */
export function tryConsumeDecoyMainHandActionCost(
  state: OrionState,
  weaponId?: string,
  ctx?: OrionCombatContext
): boolean {
  const sys = state.reactorSystem || syncPlayerReactorSystem(state);
  if (sys.powerTripTimer > 0) return false;
  if (isPlayerThermallyLocked(state) || state.heat >= state.maxHeat) return false;

  const costs = resolveMainHandAction1ResourceCosts(state, weaponId);
  if (costs.finalEnergyCost > 0) {
    // Strictly require > finalEnergyCost so an autonomous decoy never drains the pilot to 0E
    // and triggers an unintended Power Trip / decoy despawn.
    if ((state.energy ?? 0) <= costs.finalEnergyCost) return false;
    if (
      !sys.allowOvercurrentSurge &&
      sys.rollingDischargeUsed + costs.finalEnergyCost > sys.maxDischargePerSec
    ) {
      return false;
    }
    const spent = consumePlayerEnergy(state, costs.gemScaledEnergy, {
      weaponId: costs.weaponId,
      actionSlot: 1,
      damageType: costs.damageType,
      isCasterOrBeam: costs.isCasterOrBeam,
      ctx,
    });
    if (!spent) return false;
  }

  if (costs.finalHeatCost > 0) {
    state.heat = Math.min(state.maxHeat, state.heat + costs.finalHeatCost);
    state.heatDecayDelayTimer = Math.max(
      state.heatDecayDelayTimer || 0,
      HEAT_DECAY_DELAY_SEC
    );
    if (state.heat >= state.maxHeat) {
      triggerThermalLockout(state, ctx);
    }
  }
  return true;
}

/**
 * Consumes player Energy for discrete actions or continuous channels (`v2.1` §4.2, §6.2 & `v2.1.1` §2.1):
 * - Applies Core Reactor Equipment Efficiency Bias (`-10%` to `-15%`) when action matches the reactor's biased family.
 * - Enforces `powerTripTimer > 0` lockout.
 * - Checks `maxDischargePerSec` ceiling across the rolling 1.0s discharge window.
 */
export function consumePlayerEnergy(
  state: OrionState,
  rawAmount: number,
  options?: {
    weaponId?: string;
    actionSlot?: number;
    damageType?: string;
    isBurstDash?: boolean;
    isPhaseBlink?: boolean;
    isChannelOrBoost?: boolean;
    isCasterOrBeam?: boolean;
    isShieldGuardOrWard?: boolean;
    isBasicFieldHit?: boolean;
    isStealthAction?: boolean;
    ctx?: OrionCombatContext;
  }
): boolean {
  if (rawAmount <= 0) return true;
  const sys = state.reactorSystem || syncPlayerReactorSystem(state);

  if (sys.powerTripTimer > 0) {
    if (!options?.isChannelOrBoost && !options?.isBasicFieldHit) {
      soundSystem.playMenuBeep();
      options?.ctx?.say(
        `REACTOR POWER-TRIP LOCKOUT (${sys.powerTripTimer.toFixed(2)}S)`
      );
      notifyOrionStateChange();
    }
    return false;
  }

  const amount = computeScaledActionEnergyCost(state, rawAmount, options);
  if (amount <= 0) return true;

  // Check 1.0s rolling discharge ceiling for discrete actions
  if (!options?.isChannelOrBoost && !options?.isBasicFieldHit) {
    const projectedDischarge = sys.rollingDischargeUsed + amount;
    if (projectedDischarge > sys.maxDischargePerSec) {
      if (sys.allowOvercurrentSurge) {
        const excessE = projectedDischarge - sys.maxDischargePerSec;
        const surgeHeat = excessE * (sys.overcurrentHeatPerExcessE || 1.5);
        state.heat = Math.min(state.maxHeat, state.heat + surgeHeat);
        state.heatDecayDelayTimer = Math.max(
          state.heatDecayDelayTimer || 0,
          HEAT_DECAY_DELAY_SEC
        );
        if (state.heat >= state.maxHeat) {
          triggerThermalLockout(state, options?.ctx);
        }
        options?.ctx?.spawnParticles(
          state.x,
          state.y,
          state.z + 8,
          5,
          '#fb923c',
          `OVER-CURRENT (+${Math.round(surgeHeat)} HT)`
        );
      } else {
        soundSystem.playMenuBeep();
        options?.ctx?.say(
          `DISCHARGE BUS CAP REACHED (${Math.round(sys.maxDischargePerSec)} E/S MAX)`
        );
        notifyOrionStateChange();
        return false;
      }
    }
  }

  // TI Aegis Emergency Shunt: draw missing energy from active Layer 1 Energy Shield Pool at 1.25 Shield per 1 Energy
  let remainingCost = amount;
  if (
    sys.shieldEmergencyShunt &&
    state.energy < remainingCost &&
    state.shields.mode === 'advanced_energy' &&
    !state.shields.overloaded &&
    state.shields.capacity > 0
  ) {
    const deficitE = remainingCost - Math.max(1, state.energy - 1);
    if (deficitE > 0) {
      const requiredShield = Math.ceil(deficitE * 1.25);
      if (state.shields.capacity > requiredShield) {
        state.shields.capacity = Math.max(1, state.shields.capacity - requiredShield);
        state.shields.energyPool = state.shields.capacity;
        remainingCost = Math.max(0, remainingCost - deficitE);
        options?.ctx?.spawnParticles(
          state.x,
          state.y,
          state.z + 8,
          5,
          '#38bdf8',
          `AEGIS SHUNT (-${requiredShield} SHD)`
        );
      }
    }
  }

  sys.rollingDischargeUsed += amount;
  sys.rollingDischargeWindowSec = Math.max(sys.rollingDischargeWindowSec, 1.0);
  state.energy = Number((state.energy - remainingCost).toFixed(2));
  sys.storedEnergy = Math.max(0, state.energy);
  sys.energy = sys.storedEnergy;

  if (state.energy <= 0) {
    triggerZeroEnergyCollapse(state, options?.ctx);
    return !options?.isChannelOrBoost && !options?.isBasicFieldHit;
  }

  return true;
}

/**
 * Post-action cooling pause in seconds (`1.25s`) before passive thermal venting resumes.
 * Prevents Heat from automatically disappearing between consecutive normal swings or dashes.
 */
export const HEAT_DECAY_DELAY_SEC = 1.25;

/**
 * Forced Reactor Thermal Lockout duration in seconds (`2.6s`) when Heat reaches `100%`.
 */
export const THERMAL_LOCKOUT_DURATION_SEC = 2.6;

/**
 * Heat fraction (`35%`) that must be vented below before Thermal Lockout clears automatically.
 */
export const THERMAL_LOCKOUT_CLEAR_HEAT_PCT = 0.35;

/**
 * Returns `true` when the pilot's reactor is currently in Thermal Lockout (skills and boost locked, basic tempo slowed).
 */
export function isPlayerThermallyLocked(state: OrionState): boolean {
  return (state.thermalLockoutTimer || 0) > 0;
}

/**
 * Engages Reactor Thermal Lockout when Heat reaches `100%`, cutting continuous boost and locking skills/dashes until heat vents.
 * Mutates `state: OrionState`.
 */
export function triggerThermalLockout(
  state: OrionState,
  ctx?: OrionCombatContext
): void {
  const alreadyLocked = (state.thermalLockoutTimer || 0) > 0;
  state.heat = Math.min(state.maxHeat, Math.max(state.heat, state.maxHeat));
  const hwStats = resolveEquippedHardwareStats(state);
  const lockoutDuration = Number(
    (THERMAL_LOCKOUT_DURATION_SEC * hwStats.thermalLockoutDurationMult).toFixed(3)
  );
  state.thermalLockoutTimer = Math.max(
    state.thermalLockoutTimer || 0,
    lockoutDuration
  );
  state.isContinuousBoosting = false;
  state.isBoosterDashing = false;
  if (!alreadyLocked) {
    soundSystem.playMenuBeep();
    ctx?.spawnParticles(
      state.x,
      state.y,
      state.z + 10,
      12,
      '#ef4444',
      'THERMAL LOCKOUT!'
    );
    ctx?.say('THERMAL LOCKOUT — SKILLS & BOOST LOCKED UNTIL VENTED');
    notifyOrionStateChange();
  }
}

/**
 * Vents a burst of Reactor Heat on a Timed Parry and can break Thermal Lockout early as a high-skill defensive reward.
 * Mutates `state: OrionState`.
 */
export function applyParryThermalVent(
  state: OrionState,
  baseVentAmount: number,
  ctx?: OrionCombatContext
): boolean {
  const wasLocked = (state.thermalLockoutTimer || 0) > 0;
  const ventAmount = Math.max(8, baseVentAmount);
  state.heat = Math.max(0, state.heat - ventAmount);
  state.heatDecayDelayTimer = Math.min(state.heatDecayDelayTimer || 0, 0.25);

  if (wasLocked) {
    state.thermalLockoutTimer = Math.max(0, (state.thermalLockoutTimer || 0) - 1.5);
    if (
      state.thermalLockoutTimer <= 0 ||
      state.heat <= state.maxHeat * 0.6
    ) {
      state.thermalLockoutTimer = 0;
      ctx?.spawnParticles(
        state.x,
        state.y,
        state.z + 12,
        10,
        '#38bdf8',
        'PARRY THERMAL FLUSH!'
      );
      notifyOrionStateChange();
      return true;
    }
  }
  return false;
}

/**
 * Triggers Active Energy Loading (`v2.1` §4.3 & `v2.1.1` §2.2) with strict internal cooldowns (`0.90s–1.20s` ICD)
 * when the pilot executes the matching combat or mobility action.
 */
export function triggerActiveReactorLoading(
  state: OrionState,
  event: ActiveReactorLoadingEvent,
  ctx?: OrionCombatContext
): number {
  const sys = state.reactorSystem || syncPlayerReactorSystem(state);
  const mode = sys.activeLoadingMode;
  const activeFeats = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);

  const loaderReady = (sys.activeLoaderIcdTimer || 0) <= 0;
  let loaderIcdSec = 0;
  let energyGain = 0;
  let heatVent = 0;
  let triggerLabel = '';

  switch (event) {
    case 'dash_start':
      if (loaderReady && (mode === 'rad_dynamo' || mode === 'kinetic_dynamo')) {
        energyGain += 6;
        loaderIcdSec = 1.25;
        triggerLabel = 'KINETIC DYNAMO (+6 E)';
      } else if (loaderReady && mode === 'spinel_flywheel') {
        energyGain += 5;
        loaderIcdSec = 1.15;
        triggerLabel = 'SPINEL FLYWHEEL (+5 E)';
      }
      if (activeFeats.includes('wake_stabilizer') || activeFeats.includes('dynamic_engagement')) {
        energyGain += 3;
        if (!triggerLabel) triggerLabel = 'KINETIC SIPHON (+3 E)';
      }
      break;

    case 'melee_combo_finisher':
      if (loaderReady && (mode === 'rad_dynamo' || mode === 'kinetic_dynamo')) {
        energyGain += 7;
        loaderIcdSec = 1.15;
        triggerLabel = 'KINETIC DYNAMO (+7 E)';
      } else if (loaderReady && mode === 'hematite_turbine') {
        energyGain += 9;
        loaderIcdSec = 1.3;
        triggerLabel = 'HEMATITE TURBINE (+9 E)';
      }
      break;

    case 'melee_hit':
      if (
        activeFeats.includes('md_6_4a_cleave_counter_suppression') ||
        activeFeats.includes('md_6_4b_judgment_battery') ||
        activeFeats.includes('md_3_1_edge_alignment')
      ) {
        energyGain += 2;
      }
      break;

    case 'backstab_or_sweet_spot':
    case 'ranged_sweetspot_hit':
      if (loaderReady && (mode === 'vx_siphon' || mode === 'phase_siphon')) {
        energyGain += 7;
        heatVent += 4;
        loaderIcdSec = 1.15;
        triggerLabel = 'PHASE SIPHON (+7 E / -4 HT)';
      }
      break;

    case 'ranged_salvo_skill':
      if (loaderReady && mode === 'spinel_flywheel') {
        energyGain += 6;
        loaderIcdSec = 1.15;
        triggerLabel = 'SPINEL FLYWHEEL (+6 E)';
      }
      break;

    case 'blink_through_enemy':
      if (loaderReady && (mode === 'vx_siphon' || mode === 'phase_siphon')) {
        energyGain += 7;
        heatVent += 4;
        loaderIcdSec = 1.15;
        triggerLabel = 'PHASE SIPHON (+7 E / -4 HT)';
      }
      if (activeFeats.includes('blink') || activeFeats.includes('teleport')) {
        energyGain += 5;
        if (!triggerLabel) triggerLabel = 'PHASE BLINK (+5 E)';
      }
      break;

    case 'support_or_guard_block':
      if (
        loaderReady &&
        (mode === 'sanc_cycler' || mode === 'sanc_harmonic' || mode === 'harmonic_cycler')
      ) {
        energyGain += 6;
        heatVent += 3;
        loaderIcdSec = 1.1;
        triggerLabel = 'HARMONIC CYCLER (+6 E / -3 HT)';
      }
      break;

    case 'timed_parry':
      if (loaderReady && mode === 'spinel_flywheel') {
        energyGain += 7;
        loaderIcdSec = 1.0;
        triggerLabel = 'FLYWHEEL PARRY (+7 E)';
      } else if (
        loaderReady &&
        (mode === 'sanc_cycler' || mode === 'sanc_harmonic' || mode === 'harmonic_cycler')
      ) {
        energyGain += 8;
        heatVent += 4;
        loaderIcdSec = 1.0;
        triggerLabel = 'HARMONIC CYCLER (+8 E / -4 HT)';
      }
      if (
        activeFeats.includes('md_4_2_sidearm_twin_link') ||
        activeFeats.includes('guardians_interference')
      ) {
        energyGain += 10 + Math.round(sys.energyPerCycle * 0.5);
        triggerLabel = 'CHRONO-PARRY (+10 E + PULSE)';
      }
      break;

    case 'weapon_swap':
      // v2.1.1 §2.2: Generic weapon-swap free energy triggers removed to prevent passive spam
      break;
  }

  if (loaderIcdSec > 0) {
    sys.activeLoaderIcdTimer = Math.max(sys.activeLoaderIcdTimer || 0, loaderIcdSec);
  }

  if (heatVent > 0) {
    state.heat = Math.max(0, state.heat - heatVent);
  }

  if (energyGain > 0) {
    const before = state.energy;
    const rawTarget = before + energyGain;
    if (rawTarget > sys.maxEnergy) {
      if (sys.overflowRoutingMode === 'heat_vent') {
        state.heat = Math.max(0, state.heat - 4);
      } else if (
        sys.overflowRoutingMode === 'shield_pulse' ||
        sys.overflowRoutingMode === 'aegis_shunt'
      ) {
        restorePlayerLayer1Shield(state, 5);
      }
    }
    state.energy = Math.min(sys.maxEnergy, rawTarget);
    sys.storedEnergy = state.energy;
    sys.energy = state.energy;
    if (triggerLabel && ctx) {
      ctx.spawnParticles(state.x, state.y, state.z + 10, 5, '#38bdf8', triggerLabel);
    }
  }

  return energyGain;
}

/**
 * Per-frame Reactor Energy Bus & Discrete Pulse Engine (`Energy System Overhaul Specification v2.1` §6.1–§6.3 & `v2.1.1` §2–§3).
 */
export function updatePlayerEnergyBus(
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): void {
  const sys = syncPlayerReactorSystem(state);
  const hwStats = resolveEquippedHardwareStats(state);

  // 1. Decrement transient energy bus, active loader ICD, & Crowd Control DR timers
  if (sys.powerTripTimer > 0) {
    sys.powerTripTimer = Math.max(0, sys.powerTripTimer - dt);
    if (sys.powerTripTimer <= 0 && state.shields.pendingRebootEnergyRatio) {
      const rebootRatio = state.shields.pendingRebootEnergyRatio;
      state.shields.pendingRebootEnergyRatio = undefined;
      state.energy = Math.min(
        sys.maxEnergy,
        Math.max(1, Math.round(sys.maxEnergy * rebootRatio))
      );
      sys.storedEnergy = state.energy;
      sys.energy = state.energy;
      ctx.spawnParticles(
        state.x,
        state.y,
        state.z + 10,
        8,
        '#38bdf8',
        `EMERGENCY REBOOT (${Math.round(rebootRatio * 100)}% E)`
      );
    }
  }
  if (sys.emergencyReserveCooldownTimer > 0) {
    sys.emergencyReserveCooldownTimer = Math.max(
      0,
      sys.emergencyReserveCooldownTimer - dt
    );
  }
  if (sys.spinelSwapIcdTimer > 0) {
    sys.spinelSwapIcdTimer = Math.max(0, sys.spinelSwapIcdTimer - dt);
  }
  if (sys.activeLoaderIcdTimer > 0) {
    sys.activeLoaderIcdTimer = Math.max(0, sys.activeLoaderIcdTimer - dt);
  }
  if (sys.kyaniteCadenceTimer > 0) {
    sys.kyaniteCadenceTimer = Math.max(0, sys.kyaniteCadenceTimer - dt);
  }
  if (sys.demantoidEfficiencyTimer > 0) {
    sys.demantoidEfficiencyTimer = Math.max(0, sys.demantoidEfficiencyTimer - dt);
  }
  if (sys.rollingDischargeWindowSec > 0) {
    sys.rollingDischargeWindowSec = Math.max(0, sys.rollingDischargeWindowSec - dt);
    if (sys.rollingDischargeWindowSec <= 0) {
      sys.rollingDischargeUsed = 0;
    }
  } else {
    sys.rollingDischargeUsed = Math.max(0, sys.rollingDischargeUsed - sys.maxDischargePerSec * dt);
  }

  // Tick v2.1.1 §3 Global 6.0s Rolling Crowd Control Diminishing Returns & 3.0s Unstoppable Grace on Player & Enemies
  if ((state.unstoppableTimer || 0) > 0) {
    state.unstoppableTimer = Math.max(0, (state.unstoppableTimer || 0) - dt);
  }
  if ((state.ccDrWindowTimer || 0) > 0) {
    state.ccDrWindowTimer = Math.max(0, (state.ccDrWindowTimer || 0) - dt);
    if (state.ccDrWindowTimer <= 0) {
      state.ccDrCount = 0;
    }
  }
  for (const e of state.enemies) {
    if ((e.unstoppableTimer || 0) > 0) {
      e.unstoppableTimer = Math.max(0, (e.unstoppableTimer || 0) - dt);
    }
    if ((e.ccDrWindowTimer || 0) > 0) {
      e.ccDrWindowTimer = Math.max(0, (e.ccDrWindowTimer || 0) - dt);
      if (e.ccDrWindowTimer <= 0) {
        e.ccDrCount = 0;
      }
    }
  }

  // 2. Continuous Upkeep Drain (Per Frame)
  if (sys.totalConstantUpkeep > 0) {
    state.energy = Math.max(0, state.energy - sys.totalConstantUpkeep * dt);
  }

  const activeFeats = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
  if (
    (activeFeats.includes('shadow_step') || activeFeats.includes('shadow_sanctuary')) &&
    ((state.darkMatterConcealmentTimer || 0) > 0 || (state.stealthDrTimer || 0) > 0)
  ) {
    state.energy = Math.min(sys.maxEnergy, state.energy + 3.0 * dt);
  }

  // 3. Discrete Reactor Generation Pulse
  const cadenceMult = sys.kyaniteCadenceTimer > 0 ? 1.2 : 1.0;
  sys.cycleTimer += dt * cadenceMult;
  while (sys.cycleTimer >= sys.cycleIntervalSec) {
    sys.cycleTimer -= sys.cycleIntervalSec;

    // Hematite Reactor Socket bonus: +18% Energy per Cycle while Heat > 50%
    const reactorGems =
      findHardwareItemByNameOrId(state.equipmentSlots?.reactorCore)?.installedGems || [];
    const hematiteCount = reactorGems.filter((g: string | null) => g === 'hematite').length;
    const hematitePulseMult =
      hematiteCount > 0 && state.heat > state.maxHeat * 0.5
        ? 1 + 0.18 * hematiteCount
        : 1.0;
    const pulseEnergy = Math.round(sys.energyPerCycle * hematitePulseMult);

    const wasAtCap = state.energy >= sys.maxEnergy - 0.5;
    const nextEnergy = state.energy + pulseEnergy;
    if (wasAtCap || nextEnergy > sys.maxEnergy) {
      if (sys.overflowRoutingMode === 'heat_vent') {
        state.heat = Math.max(0, state.heat - 5);
      } else if (
        sys.overflowRoutingMode === 'shield_pulse' ||
        sys.overflowRoutingMode === 'aegis_shunt'
      ) {
        restorePlayerLayer1Shield(state, 6);
      }
    }
    state.energy = Math.min(sys.maxEnergy, nextEnergy);

    // Waste heat from conversion inefficiency: cycleWasteHeat = energyPerCycle * (1.0 - thermalEfficiency) * 0.45
    const effThermal =
      sys.demantoidEfficiencyTimer > 0
        ? Math.max(sys.thermalEfficiency, 0.95)
        : sys.thermalEfficiency;
    const cycleWasteHeat = pulseEnergy * (1.0 - effThermal) * 0.45;
    if (cycleWasteHeat > 0.05 && (sys.totalConstantUpkeep > 0 || state.energy < sys.maxEnergy)) {
      state.heat = Math.min(state.maxHeat, state.heat + cycleWasteHeat);
    }
  }

  // 4. Thermal Lockout & Passive Thermal Venting
  if (state.heat >= state.maxHeat && (state.thermalLockoutTimer || 0) <= 0) {
    triggerThermalLockout(state, ctx);
  }

  if ((state.thermalLockoutTimer || 0) > 0) {
    const featMods = computeInterfaceFeatModifiers(state.equippedFeats || [], state);
    const baseVentRate = sys.passiveHeatVent * hwStats.heatVentMult * featMods.heatVentMult;
    const purgeVentRate = Math.max(28, baseVentRate * 1.55);
    state.thermalLockoutTimer = Math.max(0, (state.thermalLockoutTimer || 0) - dt);
    state.heat = Math.max(0, state.heat - purgeVentRate * dt);
    if (
      state.heat <= state.maxHeat * (THERMAL_LOCKOUT_CLEAR_HEAT_PCT - 0.05) ||
      (state.thermalLockoutTimer <= 0 &&
        state.heat <= state.maxHeat * THERMAL_LOCKOUT_CLEAR_HEAT_PCT)
    ) {
      state.thermalLockoutTimer = 0;
      ctx.spawnParticles(state.x, state.y, state.z + 10, 6, '#38bdf8', 'THERMAL CLEAR');
      notifyOrionStateChange();
    }
  } else if ((state.heatDecayDelayTimer || 0) > 0) {
    state.heatDecayDelayTimer = Math.max(0, (state.heatDecayDelayTimer || 0) - dt);
  } else if (!state.isContinuousBoosting && state.heat > 0) {
    const featMods = computeInterfaceFeatModifiers(state.equippedFeats || [], state);
    const ventRate = sys.passiveHeatVent * hwStats.heatVentMult * featMods.heatVentMult * 0.82;
    state.heat = Math.max(0, state.heat - ventRate * dt);
  }

  sys.storedEnergy = Number(state.energy.toFixed(1));

  // 5. Zero-Energy Power Collapse Check (§6.2)
  if (state.energy <= 0 && sys.powerTripTimer <= 0) {
    triggerZeroEnergyCollapse(state, ctx);
  }
}

/**
 * Executes `setOrionFlag` (set orion flag) in `playerSystem.ts`. Mutates `state: OrionState`.
 */
export function setOrionFlag(
  state: OrionState,
  key: string,
  value: boolean | number | string
): void {
  if (!state.flags) {
    state.flags = {};
  }
  state.flags[key] = value;
  syncStateGates(state);
  notifyOrionStateChange();
}

/**
 * Executes `setTutorialStateActive` (set tutorial state active) in `playerSystem.ts`. Mutates `state: OrionState`.
 */
export function setTutorialStateActive(state: OrionState, active: boolean): void {
  state.tutorialActive = active;
  if (!active) {
    unlockLevel2SecondaryWeapon(state);
    state.hasBoosterKit = true;
  }
  syncStateGates(state);
  notifyOrionStateChange();
}

/**
 * Executes `applyTraitLineProfile` (apply trait line profile) in `playerSystem.ts`. Mutates `state: OrionState`.
 */
export function applyTraitLineProfile(state: OrionState, traitLine: TraitLine): void {
  const profile = TRAIT_REGISTRY[traitLine];
  if (!profile) return;

  const prevUnlockedMods = state.equipmentSlots?.unlockedMods || [];
  const prevInstalledMods = state.equipmentSlots?.installedMods || {};
  const prevWeaponGemMods = state.equipmentSlots?.weaponGemMods || {};
  const prevUnlockedEquip = state.equipmentSlots?.unlockedEquipment || [];
  const prevCompSlots = state.equipmentSlots?.installedWeaponComponentSlots || {};
  const prevOwnedLooted = state.equipmentSlots?.ownedLootedComponents || {};
  const prevInstalledLoreRelics = state.equipmentSlots?.installedLoreBoundRelics || {};
  const prevOwnedLoreRelics = state.equipmentSlots?.ownedLoreBoundRelics || {};
  const prevBelt = state.equipmentSlots?.belt;

  const prevTrait = state.traitLine;
  state.traitLine = profile.id;
  state.reactor = profile.reactor;

  // Ensure the new kit's 2 Tier I starter Feats, pre-socketed gems, and Lv 2 primary Pilot Skill are active
  const prevStarterIds = new Set<string>(
    Object.values(STARTER_FEAT_LOADOUT_BY_KIT).flat()
  );
  const customFeats = (state.equippedFeats || []).filter((id) => !prevStarterIds.has(id));
  const nextStarterFeats = createStarterFeatLoadout(profile.id);
  state.equippedFeats = Array.from(
    new Set([...nextStarterFeats.equippedFeats, ...customFeats])
  );
  const nextSocketed: NonNullable<OrionState['socketedFeatGems']> = {
    ...nextStarterFeats.socketedFeatGems,
  };
  for (const customId of customFeats) {
    if (state.socketedFeatGems?.[customId]) {
      nextSocketed[customId] = state.socketedFeatGems[customId];
    }
  }
  state.socketedFeatGems = nextSocketed;
  if (state.equippedFeats.includes('artillery_assist')) {
    state.activeMobilityStance = 'artillery_assist';
    state.activeMobilityMode = 'siege';
  } else if (state.equippedFeats.includes('shock_dampening')) {
    state.activeMobilityStance = 'shock_dampening';
    state.activeMobilityMode = 'siege';
  } else if (state.equippedFeats.includes('wake_stabilizer') && !state.equippedFeats.includes('momentum_guard')) {
    state.activeMobilityStance = 'wake_stabilizer';
    state.activeMobilityMode = 'wake';
  } else {
    state.activeMobilityStance = null;
    state.activeMobilityMode = state.equippedFeats.includes('momentum_guard')
      ? 'guard'
      : state.equippedFeats.includes('dynamic_engagement')
        ? 'aggressive'
        : state.equippedFeats.includes('shadow_step')
          ? 'stealth'
          : state.equippedFeats.includes('backstep')
            ? 'backstep'
            : null;
  }

  state.pilotSkills = normalizePilotSkills(state.pilotSkills, profile.id);
  if (
    prevTrait !== profile.id &&
    state.pilotSkills[prevTrait] &&
    state.pilotSkills[prevTrait].level === 2 &&
    (state.pilotSkills[prevTrait].gemsInvested || 0) <= 1
  ) {
    state.pilotSkills[prevTrait].level = 1;
    state.pilotSkills[prevTrait].gemsInvested = 0;
  }
  if (state.pilotSkills[profile.id] && state.pilotSkills[profile.id].level < 2) {
    state.pilotSkills[profile.id].level = 2;
    state.pilotSkills[profile.id].gemsInvested = Math.max(
      1,
      state.pilotSkills[profile.id].gemsInvested || 0
    );
  }

  const hasSet2 =
    state.level >= 2 || !state.tutorialActive || Boolean(state.bypassProgressionGates);
  if (profile.startingWeapons && profile.startingWeapons.length >= 2) {
    state.equippedWeapons = hasSet2
      ? [...profile.startingWeapons]
      : [profile.startingWeapons[0]];
    state.activeWeaponIndex = 0;
  }
  const mergedUnlockedEquip = Array.from(
    new Set([
      ...prevUnlockedEquip,
      ...state.equippedWeapons,
    ])
  );
  const freshSlots = createInitialEquipmentSlots(profile.id);
  state.equipmentSlots = {
    ...freshSlots,
    unlockedMods: [...prevUnlockedMods],
    installedMods: { ...prevInstalledMods },
    weaponGemMods: { ...prevWeaponGemMods },
    installedWeaponComponentSlots: { ...prevCompSlots },
    ownedLootedComponents: {
      ...(freshSlots.ownedLootedComponents || {}),
      ...prevOwnedLooted,
    },
    installedLoreBoundRelics: { ...prevInstalledLoreRelics },
    ownedLoreBoundRelics: {
      ...(freshSlots.ownedLoreBoundRelics || {}),
      ...prevOwnedLoreRelics,
    },
    unlockedEquipment: mergedUnlockedEquip,
    ...(prevBelt ? { belt: prevBelt } : {}),
  };

  state.shields = {
    type: profile.baseShield.type,
    capacity: profile.baseShield.capacity,
    maxCapacity: profile.baseShield.capacity,
    overloaded: false,
    overloadTimer: 0,
    rechargeDelay: 0,
  };

  state.armor = {
    type: profile.baseArmor.type,
    threshold: profile.baseArmor.threshold,
    rating: profile.baseArmor.rating,
    durability: profile.baseArmor.durability,
    maxDurability: profile.baseArmor.durability,
  };

  syncStateGates(state);
  notifyOrionStateChange();
}

// ─── 3. 2.5D ELEVATION & COLLISION PHYSICS ───────────────────────────────────

/**
 * Executes `isSolidAt` (is solid at) in `playerSystem.ts`.
 */
export function isSolidAt(
  rooms: Record<string, string[]>,
  state: OrionState,
  tx: number,
  ty: number,
  z: number = 0
): boolean {
  const currentRoom = rooms[state.room];
  const { cols, rows } = getRoomDimensions(currentRoom);

  // Room 0,0 Eastern Exit Barrier: blocked until the First Campfire is lit
  if (!state.flags?.first_campfire_lit && !state.bypassProgressionGates) {
    if (state.room === '0,0' && tx >= 15 && ty >= 4 && ty <= 7) {
      return true;
    }
    if (state.room === SUNKEN_BOG_EXPANSE_ROOM_ID) {
      const camp00 = getUnifiedBogRoomPlacement('0,0');
      if (camp00) {
        const barrierTx = (camp00.startCx + camp00.chunksW) * CHUNK_COLS - 1;
        const barrierMinTy = camp00.startCy * CHUNK_ROWS + 3;
        const barrierMaxTy = (camp00.startCy + camp00.chunksH) * CHUNK_ROWS - 4;
        if (tx === barrierTx && ty >= barrierMinTy && ty <= barrierMaxTy) {
          return true;
        }
      }
    }
  }

  if (tx >= 0 && tx < cols && ty >= 0 && ty < rows) {
    if (!currentRoom || !currentRoom[ty]) return true;

    const char = currentRoom[ty][tx] || '.';
    const tile = getTileDefinition(char, state.biomeId);
    if (tile.checkSolid) {
      return tile.checkSolid(state, state.room, tx, ty);
    }
    if (!tile.solid) return false;

    if (tile.isDesync && Math.floor(state.t / 3.5) % 2 !== 0) {
      return false;
    }

    if (tile.isChasm) {
      return false;
    }

    return z < tile.blocksHeight * 12;
  }

  const dx = tx < 0 ? -1 : tx >= cols ? 1 : 0;
  const dy = ty < 0 ? -1 : ty >= rows ? 1 : 0;

  if (dx !== 0 && dy !== 0) {
    return true;
  }

  // Borderless Aether Fog doorway rule: if the perimeter tile at the edge of the current room
  // is an open doorway (non-solid), stepping across the room boundary is passable and will
  // resolve or dynamically generate the connected Aether Fog node on transition.
  if (!currentRoom) return true;
  const edgeTx = Math.max(0, Math.min(cols - 1, tx));
  const edgeTy = Math.max(0, Math.min(rows - 1, ty));
  const edgeChar = currentRoom[edgeTy]?.[edgeTx] || '#';
  const edgeTile = getTileDefinition(edgeChar, state.biomeId);

  if (edgeTile.checkSolid) {
    return edgeTile.checkSolid(state, state.room, edgeTx, edgeTy);
  }
  if (!edgeTile.solid) return false;
  if (edgeTile.isDesync && Math.floor(state.t / 3.5) % 2 !== 0) return false;
  if (edgeTile.isChasm) return false;

  return z < edgeTile.blocksHeight * 12;
}

const NON_PROJECTILE_BLOCKING_CHARS = new Set([
  'L', // Poe Lantern
  'T', // Town Torch (atmospheric settlement torch)
  'l', // Small Dungeon Lantern
  'H', // Local Respawn Shrine
  '1', // Counterweight Switch 1
  '2', // Counterweight Switch 2
  '3', // Counterweight Switch 3
  '!', // Toggle Lever / Lake Shrine Pedestal
  'C', // Scavenger Cache
  'V', // Sunken Reliquary Chest
  'S', // Fallen Scout Remains
  'A', // Campfire Waystation Hearth
  'D', // Drop-Pod / Training Hatch
]);

const NON_PROJECTILE_BLOCKING_TYPES = new Set([
  'lantern',
  'town_torch',
  'small_lantern',
  'shrine',
  'switch',
  'cache',
  'chest',
  'scout',
  'waystation',
  'drop_pod',
]);

/**
 * Checks whether a tile at `(tx, ty)` blocks ranged projectiles at elevation `z`.
 * Only strictly environmental geometry (walls `#`, pillars/trees `P`, closed gates `G`/`M`,
 * active phase barriers `%`, and waygate rings `Q`) stops projectiles; interactable props
 * (lanterns, switches, caches, reliquaries, hearths, remains) let projectiles pass freely.
 */
export function isProjectileBlockedAt(
  rooms: Record<string, string[]>,
  state: OrionState,
  tx: number,
  ty: number,
  z: number = 0
): boolean {
  const currentRoom = rooms[state.room];
  const { cols, rows } = getRoomDimensions(currentRoom);
  if (tx >= 0 && tx < cols && ty >= 0 && ty < rows) {
    const char = currentRoom?.[ty]?.[tx] || '.';
    if (NON_PROJECTILE_BLOCKING_CHARS.has(char)) {
      return false;
    }
    const tile = getTileDefinition(char, state.biomeId);
    if (tile.blocksProjectiles === false || NON_PROJECTILE_BLOCKING_TYPES.has(tile.type)) {
      return false;
    }
  }
  return isSolidAt(rooms, state, tx, ty, z);
}

/**
 * Executes `moveEntityX` (move entity x) in `playerSystem.ts`. Mutates `state: OrionState`.
 */
export function moveEntityX(
  rooms: Record<string, string[]>,
  state: OrionState,
  x: number,
  y: number,
  z: number,
  dx: number,
  radius: number = 4
): number {
  if (dx === 0) return x;

  const { rows } = getRoomDimensions(rooms[state.room]);
  const targetX = x + dx;
  const sign = Math.sign(dx);
  const checkX = targetX + sign * radius;

  const topY = y - radius * 0.5;
  const bottomY = y + radius * 0.5;

  const tx = Math.floor(checkX / TILE_SIZE);
  const ty1 = Math.max(0, Math.min(rows - 1, Math.floor(topY / TILE_SIZE)));
  const ty2 = Math.max(0, Math.min(rows - 1, Math.floor(bottomY / TILE_SIZE)));

  if (
    isSolidAt(rooms, state, tx, ty1, z) ||
    isSolidAt(rooms, state, tx, ty2, z)
  ) {
    if (dx > 0) {
      return tx * TILE_SIZE - radius - 0.05;
    } else {
      return (tx + 1) * TILE_SIZE + radius + 0.05;
    }
  }

  return targetX;
}

/**
 * Executes `moveEntityY` (move entity y) in `playerSystem.ts`. Mutates `state: OrionState`.
 */
export function moveEntityY(
  rooms: Record<string, string[]>,
  state: OrionState,
  x: number,
  y: number,
  z: number,
  dy: number,
  radius: number = 4
): number {
  if (dy === 0) return y;

  const { cols } = getRoomDimensions(rooms[state.room]);
  const targetY = y + dy;
  const sign = Math.sign(dy);
  const checkY = targetY + sign * radius * 0.5;

  const leftX = x - radius;
  const rightX = x + radius;

  const ty = Math.floor(checkY / TILE_SIZE);
  const tx1 = Math.max(0, Math.min(cols - 1, Math.floor(leftX / TILE_SIZE)));
  const tx2 = Math.max(0, Math.min(cols - 1, Math.floor(rightX / TILE_SIZE)));

  if (
    isSolidAt(rooms, state, tx1, ty, z) ||
    isSolidAt(rooms, state, tx2, ty, z)
  ) {
    if (dy > 0) {
      return ty * TILE_SIZE - radius * 0.5 - 0.05;
    } else {
      return (ty + 1) * TILE_SIZE + radius * 0.5 + 0.05;
    }
  }

  return targetY;
}

/**
 * Checks whether tile `(tx, ty)` in the active room is a safe dry landing tile
 * (in-bounds, walkable, non-chasm, and non-corrosive/non-water).
 */
export function isSafeLandingTile(
  rooms: Record<string, string[]>,
  state: OrionState,
  tx: number,
  ty: number
): boolean {
  const currentRoom = rooms[state.room];
  if (!currentRoom) return false;
  const { cols, rows } = getRoomDimensions(currentRoom);
  if (tx < 0 || tx >= cols || ty < 0 || ty >= rows) return false;
  const char = currentRoom[ty]?.[tx];
  if (!char) return false;
  const tile = getTileDefinition(char, state.biomeId);
  if (tile.isChasm || tile.isWater || tile.isMud || tile.isCorrosive) return false;
  return !isSolidAt(rooms, state, tx, ty, 0);
}

/**
 * Resolves the nearest dry floor or volumetric stair landing in pixel coordinates
 * for non-lethal pitfall recovery. Prefers the pilot's last recorded safe landing
 * when still valid in the active room, falling back to a bounded BFS outward from the fall point.
 */
export function findNearestSafeLandingPx(
  rooms: Record<string, string[]>,
  state: OrionState,
  originX: number,
  originY: number
): { x: number; y: number } {
  const saved = state.lastSafeLandingPos;
  if (saved && saved.room === state.room) {
    const stx = Math.floor(saved.x / TILE_SIZE);
    const sty = Math.floor(saved.y / TILE_SIZE);
    if (isSafeLandingTile(rooms, state, stx, sty)) {
      return { x: saved.x, y: saved.y };
    }
  }

  const currentRoom = rooms[state.room];
  const { cols, rows } = getRoomDimensions(currentRoom);
  const startTx = Math.max(0, Math.min(cols - 1, Math.floor(originX / TILE_SIZE)));
  const startTy = Math.max(0, Math.min(rows - 1, Math.floor(originY / TILE_SIZE)));

  const visited = new Set<string>([`${startTx},${startTy}`]);
  const queue: Array<{ tx: number; ty: number; dist: number }> = [
    { tx: startTx, ty: startTy, dist: 0 },
  ];
  const dirs: Array<[number, number]> = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.dist > 0 && isSafeLandingTile(rooms, state, cur.tx, cur.ty)) {
      return {
        x: cur.tx * TILE_SIZE + TILE_SIZE * 0.5,
        y: cur.ty * TILE_SIZE + TILE_SIZE * 0.5,
      };
    }
    if (cur.dist >= 12) continue;
    for (const [dx, dy] of dirs) {
      const nx = cur.tx + dx;
      const ny = cur.ty + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push({ tx: nx, ty: ny, dist: cur.dist + 1 });
    }
  }

  if (state.spawnAnchor && state.spawnAnchor.room === state.room) {
    return {
      x: state.spawnAnchor.x,
      y: state.spawnAnchor.y,
    };
  }
  return { x: originX, y: originY };
}

/**
 * Moves an entity by `(dx, dy)` with forgiving diagonal corner-sliding on `'/'` volumetric stairs.
 * When moving across sawtooth `#` edges bordering `'/'` stairs, gently guides the entity along the
 * open perpendicular axis toward the adjacent stair lane so diagonal climbs never snag.
 */
export function moveEntityWithStairSlide(
  rooms: Record<string, string[]>,
  state: OrionState,
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  radius: number = 4
): { x: number; y: number } {
  let nextX = moveEntityX(rooms, state, x, y, z, dx, radius);
  let nextY = moveEntityY(rooms, state, nextX, y, z, dy, radius);

  const currentRoom = rooms[state.room];
  if (!currentRoom) return { x: nextX, y: nextY };
  const { cols, rows } = getRoomDimensions(currentRoom);

  const curTx = Math.max(0, Math.min(cols - 1, Math.floor(nextX / TILE_SIZE)));
  const curTy = Math.max(0, Math.min(rows - 1, Math.floor(nextY / TILE_SIZE)));
  const curChar = currentRoom[curTy]?.[curTx];
  const isNearStair =
    curChar === '/' ||
    currentRoom[curTy - 1]?.[curTx] === '/' ||
    currentRoom[curTy + 1]?.[curTx] === '/' ||
    currentRoom[curTy]?.[curTx - 1] === '/' ||
    currentRoom[curTy]?.[curTx + 1] === '/';

  if (!isNearStair) {
    return { x: nextX, y: nextY };
  }

  // Vertical move snagged on sawtooth wall corner -> nudge horizontally toward diagonal '/' lane
  const remY = y + dy - nextY;
  if (Math.abs(dy) > 0.01 && Math.abs(remY) > 0.05) {
    const signY = Math.sign(dy);
    const aheadTy = Math.floor((y + dy + signY * radius * 0.5) / TILE_SIZE);
    if (aheadTy >= 0 && aheadTy < rows) {
      const txLeft = Math.max(0, Math.min(cols - 1, Math.floor((nextX - radius) / TILE_SIZE)));
      const txRight = Math.max(0, Math.min(cols - 1, Math.floor((nextX + radius) / TILE_SIZE)));
      const leftCornerBlocked = isSolidAt(rooms, state, txLeft, aheadTy, z);
      const rightCornerBlocked = isSolidAt(rooms, state, txRight, aheadTy, z);

      const leftTileOpen =
        curTx - 1 >= 0 &&
        !isSolidAt(rooms, state, curTx - 1, aheadTy, z) &&
        (currentRoom[aheadTy]?.[curTx - 1] === '/' || curChar === '/');
      const rightTileOpen =
        curTx + 1 < cols &&
        !isSolidAt(rooms, state, curTx + 1, aheadTy, z) &&
        (currentRoom[aheadTy]?.[curTx + 1] === '/' || curChar === '/');

      const slideMag = Math.min(Math.abs(dy) * 1.15, 3.2);
      if ((rightCornerBlocked && !leftCornerBlocked) || (leftTileOpen && !rightTileOpen)) {
        nextX = moveEntityX(rooms, state, nextX, nextY, z, -slideMag, radius);
        nextY = moveEntityY(rooms, state, nextX, nextY, z, remY * 0.9, radius);
      } else if ((leftCornerBlocked && !rightCornerBlocked) || (rightTileOpen && !leftTileOpen)) {
        nextX = moveEntityX(rooms, state, nextX, nextY, z, slideMag, radius);
        nextY = moveEntityY(rooms, state, nextX, nextY, z, remY * 0.9, radius);
      }
    }
  }

  // Horizontal move snagged on sawtooth wall corner -> nudge vertically toward diagonal '/' lane
  const remX = x + dx - nextX;
  if (Math.abs(dx) > 0.01 && Math.abs(remX) > 0.05) {
    const signX = Math.sign(dx);
    const aheadTx = Math.floor((x + dx + signX * radius) / TILE_SIZE);
    if (aheadTx >= 0 && aheadTx < cols) {
      const tyTop = Math.max(0, Math.min(rows - 1, Math.floor((nextY - radius * 0.5) / TILE_SIZE)));
      const tyBottom = Math.max(0, Math.min(rows - 1, Math.floor((nextY + radius * 0.5) / TILE_SIZE)));
      const topCornerBlocked = isSolidAt(rooms, state, aheadTx, tyTop, z);
      const bottomCornerBlocked = isSolidAt(rooms, state, aheadTx, tyBottom, z);

      const upTileOpen =
        curTy - 1 >= 0 &&
        !isSolidAt(rooms, state, aheadTx, curTy - 1, z) &&
        (currentRoom[curTy - 1]?.[aheadTx] === '/' || curChar === '/');
      const downTileOpen =
        curTy + 1 < rows &&
        !isSolidAt(rooms, state, aheadTx, curTy + 1, z) &&
        (currentRoom[curTy + 1]?.[aheadTx] === '/' || curChar === '/');

      const slideMag = Math.min(Math.abs(dx) * 1.15, 3.2);
      if ((bottomCornerBlocked && !topCornerBlocked) || (upTileOpen && !downTileOpen)) {
        nextY = moveEntityY(rooms, state, nextX, nextY, z, -slideMag, radius);
        nextX = moveEntityX(rooms, state, nextX, nextY, z, remX * 0.9, radius);
      } else if ((topCornerBlocked && !bottomCornerBlocked) || (downTileOpen && !upTileOpen)) {
        nextY = moveEntityY(rooms, state, nextX, nextY, z, slideMag, radius);
        nextX = moveEntityX(rooms, state, nextX, nextY, z, remX * 0.9, radius);
      }
    }
  }

  return { x: nextX, y: nextY };
}

/**
 * Executes `updateElevationPhysics` (update elevation physics) in `playerSystem.ts`. Mutates `state: OrionState`.
 */
export function updateElevationPhysics(
  rooms: Record<string, string[]>,
  state: OrionState,
  dt: number
): void {
  if (state.isFallingIntoPit) {
    state.vz -= GRAVITY * dt * 1.5;
    state.z += state.vz * dt;
    state.onGround = false;
    return;
  }

  const tx = Math.floor(state.x / TILE_SIZE);
  const ty = Math.floor(state.y / TILE_SIZE);
  const currentRoom = rooms[state.room];
  const char = currentRoom?.[ty]?.[tx] || '.';
  const tile = getTileDefinition(char, state.biomeId);

  if (state.z > 0 || state.vz !== 0) {
    state.z += state.vz * dt;
    state.vz -= GRAVITY * dt;

    if (state.z <= 0) {
      if (tile.isChasm) {
        state.isFallingIntoPit = true;
        state.onGround = false;
        state.vz = Math.min(state.vz, -35);
      } else {
        state.z = 0;
        state.vz = 0;
        state.onGround = true;

        for (let i = 0; i < 4; i++) {
          state.particles.push({
            x: state.x + (Math.random() - 0.5) * 8,
            y: state.y + (Math.random() - 0.5) * 4,
            z: 0,
            vx: (Math.random() - 0.5) * 25,
            vy: (Math.random() - 0.5) * 15,
            vz: 8,
            life: 0.25,
            maxLife: 0.25,
            color: '#e2d4b7',
            size: 2,
            fade: true,
          });
        }
      }
    } else {
      state.onGround = false;
    }
  } else {
    if (tile.isChasm) {
      state.isFallingIntoPit = true;
      state.onGround = false;
      state.vz = -35;
    } else {
      state.z = 0;
      state.vz = 0;
      state.onGround = true;
    }
  }

  // Record last safe dry landing whenever grounded safely away from chasm overhangs
  if (state.onGround && state.z === 0 && !state.isFallingIntoPit) {
    const safeCenter = isSafeLandingTile(rooms, state, tx, ty);
    const safeFootprint =
      safeCenter &&
      isSafeLandingTile(rooms, state, Math.floor((state.x - 3) / TILE_SIZE), ty) &&
      isSafeLandingTile(rooms, state, Math.floor((state.x + 3) / TILE_SIZE), ty) &&
      isSafeLandingTile(rooms, state, tx, Math.floor((state.y - 2) / TILE_SIZE)) &&
      isSafeLandingTile(rooms, state, tx, Math.floor((state.y + 2) / TILE_SIZE));
    if (safeFootprint) {
      state.lastSafeLandingPos = {
        room: state.room,
        x: state.x,
        y: state.y,
      };
    }
  }
}

// ─── 4. TUTORIAL ONBOARDING PROGRESSION (§5 LEVEL SEQUENCE 1–6) ──────────────

/**
 * Type contract for `TutorialStepId` (tutorial step id) in `playerSystem.ts`.
 */
export type TutorialStepId =
  | 'drop_pod_boot'
  | 'locate_fallen_scout'
  | 'traverse_sinkhole'
  | 'marsh_combat_trial'
  | 'unlock_perimeter_gate'
  | 'tutorial_complete';

/**
 * Type contract for `TutorialStepDescriptor` (tutorial step descriptor) in `playerSystem.ts`.
 */
export interface TutorialStepDescriptor {
  id: TutorialStepId;
  title: string;
  objective: string;
  targetLevel: number;
}

/**
 * Canonical database definition for `TUTORIAL_STEP_DESCRIPTORS` (`LV 1 (ENTER BOG): SET 1 ACTION 1, BASIC DASH [B], BELT 1–2, TORSO`, id `'drop_pod_boot'`).
 */
export const TUTORIAL_STEP_DESCRIPTORS: Record<TutorialStepId, TutorialStepDescriptor> = {
  drop_pod_boot: {
    id: 'drop_pod_boot',
    title: 'LV 1 (ENTER BOG): SET 1 ACTION 1, BASIC DASH [B], BELT 1–2, TORSO',
    objective: 'Test Basic Dash [B] and Set 1 Action 1 [X], then locate Bedivere [S] or The Poe [3,0].',
    targetLevel: 1,
  },
  locate_fallen_scout: {
    id: 'locate_fallen_scout',
    title: 'LV 2 (POE / SCOUT): SET 1 ACTION 2, SET 2 ACTION 1, SWAP [Y], LEGS, BELT 3–4',
    objective: 'Interact with The Poe [3,0] or Bedivere [S] to unlock Weapon Swap [Y], Legs Slot & Belt 3–4.',
    targetLevel: 2,
  },
  traverse_sinkhole: {
    id: 'traverse_sinkhole',
    title: 'LV 3 (ENTER BORDER TOWN): SET 1 ACTIONS 3–5, SET 2 ACTION 2, HEAD SLOT',
    objective: 'Unseal the Bog Exit [G] and enter Camelot Border Town [4,0] to bring Head Slot & Set 1 Actions 3–5 online.',
    targetLevel: 3,
  },
  marsh_combat_trial: {
    id: 'marsh_combat_trial',
    title: 'LV 4 (BORDER TOWN MIDPOINT): GENERATOR, SET 2 ACTIONS 3–5, AUX 1–2',
    objective: 'Clear a Border Town sector, activate a Grail Switch, or survive the Orc Raid for Generator & Aux 1–2.',
    targetLevel: 4,
  },
  unlock_perimeter_gate: {
    id: 'unlock_perimeter_gate',
    title: 'LV 5 (BORDER TOWN BENCHMARK): ARMS SLOT & AUX SLOTS 3–4',
    objective: 'Engage the Knights or gather 2 Grail Fragments / Switches / Trust for Arms Slot & Aux 3–4.',
    targetLevel: 5,
  },
  tutorial_complete: {
    id: 'tutorial_complete',
    title: 'LV 6 (BORDER TOWN COMPLETE): UTILITY SLOT (ACTION 6) & GEM PROGRESSION ONLINE',
    objective: 'Lesson band complete. Spend Gems to level Pilot Skills, socket Feat Nodes & craft Equipment Mods.',
    targetLevel: 6,
  },
};

/**
 * Executes `getTutorialPromptOverride` (get tutorial prompt override) in `playerSystem.ts`.
 */
export function getTutorialPromptOverride(
  state: OrionState,
  tileChar: string
): string | null {
  if (!state.tutorialActive) return null;

  if (tileChar === 'S') {
    const scoutKey = `scout:${getEffectiveRoomCoord(state)}`;
    if (!state.lootedCaches[scoutKey]) {
      return '[A] EXAMINE FALLEN KNIGHT';
    }
  }

  return null;
}

/**
 * Executes `updateTutorialSystem` (update tutorial system) in `playerSystem.ts`. Mutates `state: OrionState`.
 */
export function updateTutorialSystem(
  state: OrionState,
  _ctx: OrionCombatContext,
  _dt: number
): void {
  if (!state.tutorialActive) return;

  syncStateGates(state);

  const effRoom = getEffectiveRoomCoord(state);
  if (state.tutorialStep === 'drop_pod_boot' && effRoom !== '-3,0') {
    state.tutorialStep = 'locate_fallen_scout';
    notifyOrionStateChange();
  }

  // Finding the first campfire room ('0,0' or '3,2') unlocks character leveling freely from Lv 1..20
  if (
    (effRoom === '0,0' || effRoom === '3,2') &&
    !state.flags?.campfire_unlocked
  ) {
    state.flags = state.flags || {};
    state.flags.campfire_unlocked = true;
    state.flags.first_campfire_found = true;
    syncStateGates(state);
    soundSystem.playPowerup();
    _ctx.say(
      'FIRST CAMPFIRE SANCTUARY DISCOVERED — CHARACTER LEVELING & GEMSTONE ATTUNEMENT UNLOCKED!'
    );
    notifyOrionStateChange();
  }

  // Poe Interaction or Fallen Scout salvage grants Booster Kit & Secondary Weapon (without forcing character level)
  const poeResolved = Boolean(state.flags?.poe_state && state.flags.poe_state !== 'unmet');
  const scoutSalvaged = Boolean(state.flags?.scout_salvaged);
  if (
    (poeResolved || scoutSalvaged) &&
    state.tutorialStep !== 'traverse_sinkhole' &&
    state.tutorialStep !== 'marsh_combat_trial' &&
    state.tutorialStep !== 'unlock_perimeter_gate' &&
    state.tutorialStep !== 'tutorial_complete'
  ) {
    state.hasBoosterKit = true;
    unlockLevel2SecondaryWeapon(state);
    state.tutorialStep = 'traverse_sinkhole';
    syncStateGates(state);
    notifyOrionStateChange();
  }

  // Enter Border Town (or unseal Bog Gate) advances tutorial step
  const enteredBorderTown =
    state.areaId === 'camelot_border_town' || Object.keys(state.unlockedGates).length > 0;
  if (
    enteredBorderTown &&
    (state.tutorialStep === 'drop_pod_boot' ||
      state.tutorialStep === 'locate_fallen_scout' ||
      state.tutorialStep === 'traverse_sinkhole')
  ) {
    state.tutorialStep = 'marsh_combat_trial';
    syncStateGates(state);
    notifyOrionStateChange();
  }

  // Border Town Complete (Cathedral Door Open) completes tutorial step
  if (
    Boolean(state.flags?.cathedral_door_open) &&
    state.tutorialStep !== 'tutorial_complete'
  ) {
    state.tutorialStep = 'tutorial_complete';
    syncStateGates(state);
    soundSystem.playPowerup();
    notifyOrionStateChange();
  }
}

/**
 * Updates the Companion Poe orb physics when `state.flags.poe_state === 'companion'`.
 * Trails smoothly behind the pilot's shoulder by default, and detaches to hover in a tight
 * orbit over important active quest objectives when they enter the visible viewport.
 */
export function updateCompanionPoe(
  rooms: Record<string, string[]>,
  state: OrionState,
  dt: number
): void {
  if (state.flags?.poe_state !== 'companion') {
    state.poeCompanion = undefined;
    return;
  }

  if (!state.poeCompanion) {
    state.poeCompanion = {
      x: state.x - 10,
      y: state.y - 10,
      z: 8,
      hoveringObjective: false,
      pulsePhase: 0,
    };
  }

  const comp = state.poeCompanion;
  if (!comp) return;
  comp.pulsePhase = (comp.pulsePhase || 0) + dt * 3.4;

  // Snap companion if it fell too far behind (e.g. after teleporting)
  if (Math.hypot(comp.x - state.x, comp.y - state.y) > 220) {
    comp.x = state.x - 10;
    comp.y = state.y - 10;
  }

  const roomGrid = rooms[state.room];
  const effRoom = getEffectiveRoomCoord(state);
  const camX = state.camX ?? Math.max(0, state.x - SCREEN_W * 0.5);
  const camY = state.camY ?? Math.max(0, state.y - SCREEN_H * 0.5);

  let bestObjX: number | undefined;
  let bestObjY: number | undefined;
  let bestObjDist = Infinity;

  // Brief choreographed flight over a newly auto-kindled Local Respawn Shrine
  if (
    comp.shrineKindleTimer &&
    comp.shrineKindleTimer > 0 &&
    comp.shrineKindleX !== undefined &&
    comp.shrineKindleY !== undefined
  ) {
    comp.shrineKindleTimer = Math.max(0, comp.shrineKindleTimer - dt);
    bestObjX = comp.shrineKindleX;
    bestObjY = comp.shrineKindleY;
    bestObjDist = 0;
  }

  if (bestObjX === undefined && roomGrid && roomGrid.length > 0) {
    const minTx = Math.max(0, Math.floor((camX + 8) / TILE_SIZE));
    const maxTx = Math.min(
      (roomGrid[0]?.length || 1) - 1,
      Math.floor((camX + SCREEN_W - 8) / TILE_SIZE)
    );
    const minTy = Math.max(0, Math.floor((camY + 8) / TILE_SIZE));
    const maxTy = Math.min(
      roomGrid.length - 1,
      Math.floor((camY + SCREEN_H - 8) / TILE_SIZE)
    );

    const canSummonLady =
      effRoom === '2,1' &&
      Number(state.flags?.bedivere_list_items || 0) >= 3 &&
      !state.flags?.lady_of_the_lake_defeated;
    const isGateSealed =
      effRoom === '3,0' &&
      !state.unlockedGates['3,0'] &&
      !state.unlockedGates[state.room];
    const canOpenCathedral =
      !state.flags?.cathedral_door_open && evaluateCathedralDoorStatus(state).canOpen;

    for (let ty = minTy; ty <= maxTy; ty++) {
      const row = roomGrid[ty];
      if (!row) continue;
      for (let tx = minTx; tx <= maxTx; tx++) {
        const ch = row[tx];
        if (!ch || ch === '.' || ch === '#' || ch === 'P') continue;

        let isQuestTarget = false;
        if (ch === 'A' && effRoom === '0,0' && !state.flags?.first_campfire_lit) {
          isQuestTarget = true;
        } else if (
          ch === 'V' &&
          effRoom === '0,0' &&
          state.flags?.first_campfire_lit &&
          !state.flags?.bedivere_campsite_vault_opened
        ) {
          isQuestTarget = true;
        } else if (
          ch === 'S' &&
          !state.lootedCaches[`scout:${effRoom}`] &&
          !(effRoom === '0,0' && !state.flags?.bedivere_campsite_vault_opened)
        ) {
          isQuestTarget = true;
        } else if (ch === '!' && canSummonLady) {
          isQuestTarget = true;
        } else if (ch === 'G' && isGateSealed) {
          isQuestTarget = true;
        } else if (
          (ch === '1' || ch === '2' || ch === '3') &&
          !state.lootedCaches[`switch:${effRoom}:${ch}`]
        ) {
          isQuestTarget = true;
        } else if (ch === 'M' && canOpenCathedral) {
          isQuestTarget = true;
        }

        if (isQuestTarget) {
          const wx = tx * TILE_SIZE + 8;
          const wy = ty * TILE_SIZE + 8;
          const d = Math.hypot(wx - state.x, wy - state.y);
          if (d < bestObjDist) {
            bestObjDist = d;
            bestObjX = wx;
            bestObjY = wy;
          }
        }
      }
    }
  }

  const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
  if (bestObjX !== undefined && bestObjY !== undefined) {
    comp.hoveringObjective = true;
    comp.objectiveX = bestObjX;
    comp.objectiveY = bestObjY;
    const orbitX = bestObjX + Math.cos(state.t * 3.4) * 8;
    const orbitY = bestObjY - 4 + Math.sin(state.t * 3.4) * 5;
    const lerp = Math.min(1, dt * 6.5);
    comp.x += (orbitX - comp.x) * lerp;
    comp.y += (orbitY - comp.y) * lerp;
    comp.z = 11 + Math.sin(state.t * 5.2) * 2.5;
  } else {
    comp.hoveringObjective = false;
    comp.objectiveX = undefined;
    comp.objectiveY = undefined;
    const perpX = -dirInfo.dy;
    const perpY = dirInfo.dx;
    const trailX =
      state.x - dirInfo.dx * 11 + perpX * 6 + Math.cos(state.t * 2.3) * 3.5;
    const trailY =
      state.y - dirInfo.dy * 11 + perpY * 5 + Math.sin(state.t * 2.3) * 2.5;
    const lerp = Math.min(1, dt * 5.2);
    comp.x += (trailX - comp.x) * lerp;
    comp.y += (trailY - comp.y) * lerp;
    comp.z = Math.max(6, state.z + 8 + Math.sin(state.t * 3.6) * 1.8);
  }
}

// ─── 5. PLAYER MOVEMENT, DUAL-MODE BOOSTER & INPUT CONTROLLER ────────────────

const B_HOLD_CONTINUOUS_THRESHOLD_SEC = 0.16;
const CONTINUOUS_BOOST_HEAT_PER_SEC = 38;

/**
 * Step player movement, pit-fall recovery, [Y] Lock-On/Weapon Swap, [B] Tap/Hold Booster,
 * [A] Jump/Interact, and Tutorial onboarding.
 * Returns `false` if the frame should early-return (e.g., plummeting into a sinkhole or rebooting).
 */
export function updatePlayerSystem(
  input: GameInput,
  rooms: Record<string, string[]>,
  state: OrionState,
  combatCtx: OrionCombatContext,
  dt: number
): boolean {
  // 0. Abyssal Sinkhole / Pit Falling & Death
  if (state.isFallingIntoPit) {
    state.isBoosterDashing = false;
    state.isContinuousBoosting = false;
    updateElevationPhysics(rooms, state, dt);

    if (Math.random() < 0.6) {
      state.particles.push({
        x: state.x + (Math.random() - 0.5) * 8,
        y: state.y + (Math.random() - 0.5) * 6,
        z: state.z,
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        vz: -15,
        life: 0.3,
        maxLife: 0.3,
        color: '#090d14',
        size: 2,
        fade: true,
      });
    }

    if (state.z <= -35) {
      state.isFallingIntoPit = false;
      state.z = 0;
      state.vz = 0;
      state.onGround = true;
      state.vx = 0;
      state.vy = 0;
      state.glideInertiaVx = 0;
      state.glideInertiaVy = 0;
      state.knockbackVx = 0;
      state.knockbackVy = 0;

      const pitDamage = Math.max(1, Math.round((state.frame.maxIntegrity || 100) * 0.2));
      state.frame.integrity = Math.max(0, state.frame.integrity - pitDamage);
      soundSystem.playHit();
      state.flickerTimer = Math.max(state.flickerTimer || 0, 0.45);
      state.dashIFrameTimer = Math.max(state.dashIFrameTimer || 0, 1.1);

      if (state.frame.integrity > 0) {
        const landing = findNearestSafeLandingPx(rooms, state, state.x, state.y);
        state.x = landing.x;
        state.y = landing.y;
        combatCtx.spawnParticles(
          landing.x,
          landing.y,
          8,
          10,
          '#f59e0b',
          `PITFALL -${pitDamage}`
        );
        state.toastText = `PITFALL RECOVERY: -${pitDamage} FRAME INTEGRITY`;
        state.toastTimer = 2.4;
        updateParticles(state, dt);
        return false;
      }
    } else {
      updateParticles(state, dt);
      return false;
    }
  }

  // Check player defeat: Frame Integrity collapses -> Choose Respawn at Active Local Shrine or Last Campfire (or reboot directly at Campfire if no local Shrine is active)
  if (state.frame.integrity <= 0) {
    const fellDuringBorderTownRaid = Boolean(state.flags?.orc_raid_active);
    if (fellDuringBorderTownRaid) {
      abortBorderTownRaidOnDefeat(state);
    }
    if (isActiveShrineValidForCurrentArea(state) && state.activeShrineAnchor) {
      if (state.contextMenu?.targetType !== 'respawn_choice') {
        recordPlayerDeathInPilotStats(state);
        soundSystem.playExplosion();
        state.flickerTimer = 0.6;
        state.vx = 0;
        state.vy = 0;
        state.glideInertiaVx = 0;
        state.glideInertiaVy = 0;
        state.isBoosterDashing = false;
        state.isContinuousBoosting = false;
        state.isHoldingBlock = false;
        state.isChargingBow = false;
        state.projectiles = [];
        const shrineLabel =
          state.activeShrineAnchor.label || 'Active Local Shrine';
        state.contextMenu = {
          title: 'FRAME INTEGRITY DESTROYED',
          subtitle: 'Choose where to reboot your frame:',
          targetType: 'respawn_choice',
          selectedIndex: 0,
          options: [
            {
              id: 'respawn_shrine',
              label: `Respawn at Active Local Shrine (${shrineLabel})`,
            },
            {
              id: 'respawn_campfire',
              label: 'Respawn at Last Campfire Waystation',
            },
          ],
        };
        notifyOrionStateChange();
      } else {
        const p = input.pressed;
        const optCount = state.contextMenu.options.length;
        if (p.up) {
          state.contextMenu.selectedIndex =
            (state.contextMenu.selectedIndex - 1 + optCount) % optCount;
          soundSystem.playSelect();
          notifyOrionStateChange();
        } else if (p.down) {
          state.contextMenu.selectedIndex =
            (state.contextMenu.selectedIndex + 1) % optCount;
          soundSystem.playSelect();
          notifyOrionStateChange();
        } else if (p.a) {
          executeContextMenuOption(rooms, state, combatCtx);
          notifyOrionStateChange();
        }
      }
      updateParticles(state, dt);
      return false;
    }
    recordPlayerDeathInPilotStats(state);
    soundSystem.playExplosion();
    state.flickerTimer = 0.6;
    rebootAtSpawnAnchor(
      rooms,
      state,
      combatCtx,
      fellDuringBorderTownRaid
        ? 'FRAME DESTROYED · RAID ENDED — EARNED LOOT KEPT & TOWN TORCHES RELIT'
        : 'FRAME DESTROYED · PILOT REBOOTED AT LAST CAMPFIRE WAYSTATION'
    );
    return false;
  }

  // Advance active Campfire Rest fade-out / midpoint refresh / fade-in sequence
  if (updateCampfireRestSequence(rooms, state, combatCtx, dt)) {
    updateCompanionPoe(rooms, state, dt);
    updateParticles(state, dt);
    return false;
  }

  const gates = syncStateGates(state);
  const featMods = computeInterfaceFeatModifiers(state.equippedFeats || [], state);
  const gemCombatMods = getWeaponGemCombatModifiers(state);

  // Tick Inertia System timers (recoil restriction, stagger recovery, last outcome display)
  if ((state.recoilRestrictionTimer || 0) > 0) {
    state.recoilRestrictionTimer = Math.max(0, (state.recoilRestrictionTimer || 0) - dt);
    if (state.recoilRestrictionTimer <= 0) {
      state.recoilSpeedMult = 1.0;
    }
  } else {
    state.recoilSpeedMult = 1.0;
  }
  if ((state.staggerRecoveryTimer || 0) > 0) {
    state.staggerRecoveryTimer = Math.max(0, (state.staggerRecoveryTimer || 0) - dt);
  }
  if ((state.knockdownTimer || 0) > 0) {
    state.knockdownTimer = Math.max(0, (state.knockdownTimer || 0) - dt);
    state.knockbackVx = (state.knockbackVx || 0) * 0.5;
    state.knockbackVy = (state.knockbackVy || 0) * 0.5;
  }
  if ((state.lastInertiaOutcomeTimer || 0) > 0) {
    state.lastInertiaOutcomeTimer = Math.max(0, (state.lastInertiaOutcomeTimer || 0) - dt);
  }
  if ((state.lightBuffTimer || 0) > 0) {
    state.lightBuffTimer = Math.max(0, (state.lightBuffTimer || 0) - dt);
    if (state.lightBuffTimer <= 0) {
      state.lightBuffDelta = 0;
    }
  }
  if ((state.gorgonGazeCooldownTimer || 0) > 0) {
    state.gorgonGazeCooldownTimer = Math.max(0, (state.gorgonGazeCooldownTimer || 0) - dt);
  }
  if ((state.dashIFrameTimer || 0) > 0) {
    state.dashIFrameTimer = Math.max(0, (state.dashIFrameTimer || 0) - dt);
  }
  if ((state.pendingPhaseArrivalOverlapTimer || 0) > 0) {
    state.pendingPhaseArrivalOverlapTimer = Math.max(
      0,
      (state.pendingPhaseArrivalOverlapTimer || 0) - dt
    );
  }
  if ((state.sanctifiedWakeTimer || 0) > 0) {
    state.sanctifiedWakeTimer = Math.max(0, (state.sanctifiedWakeTimer || 0) - dt);
  }
  if (state.phaseEchoOrigin) {
    state.phaseEchoOrigin.timer = Math.max(0, state.phaseEchoOrigin.timer - dt);
    if (state.phaseEchoOrigin.timer <= 0 || state.phaseEchoOrigin.room !== state.room) {
      state.phaseEchoOrigin = null;
    }
  }
  if ((state.sidearmTwinLinkCd || 0) > 0) {
    state.sidearmTwinLinkCd = Math.max(0, (state.sidearmTwinLinkCd || 0) - dt);
  }
  if ((state.radiantBarrageCd || 0) > 0) {
    state.radiantBarrageCd = Math.max(0, (state.radiantBarrageCd || 0) - dt);
  }
  if ((state.offhandSwingTimer || 0) > 0) {
    state.offhandSwingTimer = Math.max(0, (state.offhandSwingTimer || 0) - dt);
  }
  if ((state.dorsalSalvoRecoilTimer || 0) > 0) {
    state.dorsalSalvoRecoilTimer = Math.max(0, (state.dorsalSalvoRecoilTimer || 0) - dt);
  }
  if (state.phaseEchoGhost) {
    state.phaseEchoGhost.life = Math.max(0, state.phaseEchoGhost.life - dt);
    if (state.phaseEchoGhost.life <= 0) {
      state.phaseEchoGhost = null;
    }
  }
  if ((state.darkMatterConcealmentTimer || 0) > 0) {
    if (gates.loadPenalty.loadBracket === 'overloaded' || gates.loadPenalty.stealthBroken) {
      state.darkMatterConcealmentTimer = 0;
      state.stealthDrTimer = 0;
    } else {
      state.darkMatterConcealmentTimer = Math.max(
        0,
        (state.darkMatterConcealmentTimer || 0) - dt
      );
      state.stealthDrTimer = Math.max(
        state.stealthDrTimer || 0,
        state.darkMatterConcealmentTimer
      );
    }
  }

  if ((state.postStealthAmbushTimer || 0) > 0) {
    state.postStealthAmbushTimer = Math.max(0, (state.postStealthAmbushTimer || 0) - dt);
  }
  if ((state.shieldCrashCooldownTimer || 0) > 0) {
    state.shieldCrashCooldownTimer = Math.max(0, (state.shieldCrashCooldownTimer || 0) - dt);
  }
  if ((state.momentumGuardPostDashTimer || 0) > 0) {
    state.momentumGuardPostDashTimer = Math.max(
      0,
      (state.momentumGuardPostDashTimer || 0) - dt
    );
  }

  const equipped = (state.equippedFeats || []).map((id) => normalizeCanonicalFeatId(id));
  const mobProfile = resolveMobilityKitProfile(state);
  const isArtilleryAssistActive =
    equipped.includes('artillery_assist') &&
    state.activeMobilityStance === 'artillery_assist';
  const isShockDampeningActive =
    equipped.includes('shock_dampening') &&
    (state.activeMobilityStance === 'shock_dampening' ||
      state.activeMobilityStance === 'artillery_assist');
  const isWakeAuraActive =
    equipped.includes('wake_stabilizer') &&
    state.activeMobilityStance === 'wake_stabilizer';
  state.wakeAuraActive = isWakeAuraActive;
  state.siegeShieldingActive =
    isShockDampeningActive &&
    equipped.includes('siege_shielding') &&
    (state.stationaryAnchorTimer || 0) >= 0.75;
  state.siegeDampeningActive =
    isShockDampeningActive &&
    equipped.includes('siege_dampening') &&
    (state.stationaryAnchorTimer || 0) >= 0.75;

  // Line C (`Siege Dampening`) & Line E (`Wake Modulator` / `Wake Field`) upkeep drains
  const extraFieldUpkeep =
    (state.siegeDampeningActive ? SIEGE_DAMPENING_UPKEEP_EPS : 0) +
    (isWakeAuraActive && equipped.includes('wake_field_system')
      ? WAKE_FIELD_UPKEEP_EPS
      : isWakeAuraActive && equipped.includes('wake_modulator')
        ? WAKE_MODULATOR_UPKEEP_EPS
        : 0);
  if (extraFieldUpkeep > 0) {
    state.energy = Math.max(0, (state.energy ?? 0) - extraFieldUpkeep * dt);
    if (state.reactorSystem) {
      state.reactorSystem.energy = state.energy;
      state.reactorSystem.storedEnergy = state.energy;
    }
  }

  // Line D (`Shadow Walk` +8 Shield/E per s skipping Break CD, `Shadow Stride` +6 DUR/s capped at 30/cycle)
  const inStealthNow = (state.darkMatterConcealmentTimer || 0) > 0;
  let shadowWalkRecovering = false;
  if (inStealthNow) {
    if (equipped.includes('shadow_walk')) {
      shadowWalkRecovering = applyShadowWalkStealthRecovery(state, dt);
    }
    if (equipped.includes('shadow_stride')) {
      applyShadowStrideArmorRepair(state, dt);
    }
  } else if (state.shadowStrideExitHeatPending) {
    state.shadowStrideExitHeatPending = false;
    state.shadowStrideArmorRepaired = 0;
    state.heat = Math.min(state.maxHeat, state.heat + 6);
    state.heatDecayDelayTimer = Math.max(
      state.heatDecayDelayTimer || 0,
      HEAT_DECAY_DELAY_SEC
    );
  }

  // Update Line F (`Juxtaposition` / `Juxtaposed`) active decoys
  updateMobilityDecoys(state, dt, combatCtx, {
    tryConsumeActionCost: tryConsumeDecoyMainHandActionCost,
  });

  const recoilMult =
    (state.recoilRestrictionTimer || 0) > 0 ? (state.recoilSpeedMult ?? 0.8) : 1.0;
  const knockdownMult = (state.knockdownTimer || 0) > 0 ? 0.16 : 1.0;
  const staggerMult = (state.staggerRecoveryTimer || 0) > 0 ? 0.38 : 1.0;
  const bowDrawSlowMult = state.isChargingBow
    ? isArtilleryAssistActive
      ? 0.85
      : 0.45
    : 1.0;
  const shadowWalkMoveMult = shadowWalkRecovering ? 0.9 : 1.0;

  // Heavy movement commitment during melee swings, ranged fire, reloading, and held guard
  const activeWeaponId =
    state.equipmentSlots?.slot1 ||
    state.equippedWeapons[state.activeWeaponIndex] ||
    'gladius_boltcaster';
  const activeWeaponDef = getWeaponDefinition(activeWeaponId);
  const activeArch = classifyWeaponCombatArchetype(activeWeaponDef, activeWeaponId);
  const wClass = activeArch.weightClass;
  const isAttackingOrWindingUp =
    (state.skillTellTimer || 0) > 0 || (state.skillActionTimer || 0) > 0;
  const specEval = evaluateActiveSpecialistStance(state);
  let attackCommitmentMult = 1.0;
  if (isAttackingOrWindingUp) {
    if (activeArch.isMeleeOrShield) {
      if ((state.skillTellTimer || 0) > 0) {
        attackCommitmentMult = wClass === 'light' ? 0.36 : wClass === 'heavy' ? 0.26 : 0.32;
      } else {
        attackCommitmentMult = wClass === 'light' ? 0.32 : wClass === 'heavy' ? 0.2 : 0.25;
      }
    } else {
      attackCommitmentMult = wClass === 'light' ? 0.48 : wClass === 'heavy' ? 0.32 : 0.4;
      // Artillery Assist reduces movement restrictions while walking and firing ranged/caster weapons
      if (isArtilleryAssistActive) {
        attackCommitmentMult = Math.max(attackCommitmentMult, 0.82);
      }
    }
    attackCommitmentMult = Math.max(
      attackCommitmentMult,
      specEval.passiveModifiers.attackMoveSpeedFloor
    );
  } else if (state.isReloading && (state.reloadTimer || 0) > 0) {
    attackCommitmentMult = Math.max(
      isArtilleryAssistActive ? 0.82 : 0.68,
      specEval.passiveModifiers.attackMoveSpeedFloor
    );
  }
  if (state.isHoldingBlock) {
    const guardFloor = Math.max(
      isShockDampeningActive ? 0.72 : 0.55,
      specEval.passiveModifiers.guardMoveSpeedFloor
    );
    attackCommitmentMult = Math.min(attackCommitmentMult, guardFloor);
  }

  // §3.5 Critical Frame State (LOCKED): <= 40 HP (<= 20%) imposes -30% movement speed
  const criticalSpeedMult = state.frame.integrity <= 40 ? 0.7 : 1.0;
  const hwStats = resolveEquippedHardwareStats(state);
  const passiveMobilityMult = clampTempoMultiplier(
    gates.loadPenalty.mobilityMult *
      featMods.moveSpeedMult *
      gemCombatMods.moveSpeedMult *
      hwStats.moveSpeedMult
  );
  const totalMobilityMult =
    passiveMobilityMult *
    criticalSpeedMult *
    recoilMult *
    knockdownMult *
    staggerMult *
    bowDrawSlowMult *
    attackCommitmentMult;

  const installedMobilityModId = state.equipmentSlots?.installedMods?.mobility;
  const mobilityMod = ACTION_MODIFICATION_CATALOG.find((m) => m.id === installedMobilityModId);
  const extraDashSec = mobilityMod?.modifiers.extraDashDurationSec || 0;
  const extraDashHeat = mobilityMod?.modifiers.heatCostDelta || 0;

  // 1. Directional Movement & Input
  const p = input.pressed;
  const h = input.held;
  const stick = input.stick;

  // Intercept input if an in-world Cyclopean Vendor & Forge modal is currently open
  if (state.activeVendorModal) {
    if (p.b) {
      state.activeVendorModal = null;
      state.activeVendorModalScope = null;
      soundSystem.playMenuBeep();
      notifyOrionStateChange();
    }
    updateParticles(state, dt);
    return true;
  }

  // Intercept input if the Campfire Gemstone Exchange modal is currently open
  if (state.campfireGemExchangeOpen) {
    if (p.b) {
      state.campfireGemExchangeOpen = false;
      soundSystem.playMenuBeep();
      notifyOrionStateChange();
    }
    updateParticles(state, dt);
    return true;
  }

  // Intercept input if the Cosmic World Map modal is currently open
  if (state.worldMapModalMode && state.worldMapModalMode !== 'none') {
    if (p.b) {
      state.worldMapModalMode = 'none';
      soundSystem.playMenuBeep();
      notifyOrionStateChange();
    }
    updateParticles(state, dt);
    return true;
  }

  // Intercept input if an Interactable Context Menu is currently open
  if (state.contextMenu && state.contextMenu.options.length > 0) {
    const optCount = state.contextMenu.options.length;
    if (p.up) {
      state.contextMenu.selectedIndex =
        (state.contextMenu.selectedIndex - 1 + optCount) % optCount;
      soundSystem.playSelect();
      notifyOrionStateChange();
    } else if (p.down) {
      state.contextMenu.selectedIndex =
        (state.contextMenu.selectedIndex + 1) % optCount;
      soundSystem.playSelect();
      notifyOrionStateChange();
    } else if (p.a) {
      executeContextMenuOption(rooms, state, combatCtx);
      notifyOrionStateChange();
    } else if (p.b) {
      if (state.contextMenu.targetType === 'raid_decision') {
        soundSystem.playMenuBeep();
      } else {
        state.contextMenu = null;
        soundSystem.playMenuBeep();
        notifyOrionStateChange();
      }
    }
    updateParticles(state, dt);
    return true;
  }

  let moveDx = 0;
  let moveDy = 0;

  if (h.left || stick.x < -0.2) moveDx -= 1;
  if (h.right || stick.x > 0.2) moveDx += 1;
  if (h.up || stick.y < -0.2) moveDy -= 1;
  if (h.down || stick.y > 0.2) moveDy += 1;

  const rawHasMoveInput = moveDx !== 0 || moveDy !== 0;

  // Track Stationary Recoil Anchor (0.5s μ = 0) & Siege Outrigger (0.75s μ = 0 + 0.25s movement break delay)
  if ((state.outriggerMoveDelayTimer || 0) > 0) {
    state.outriggerMoveDelayTimer = Math.max(0, (state.outriggerMoveDelayTimer || 0) - dt);
    moveDx = 0;
    moveDy = 0;
  } else if (isShockDampeningActive || isArtilleryAssistActive) {
    const isStationaryNow =
      !rawHasMoveInput &&
      !state.isBoosterDashing &&
      !state.isContinuousBoosting &&
      Math.hypot(state.vx || 0, state.vy || 0) < 2.5;
    if (isStationaryNow) {
      const prevAnchorTimer = state.stationaryAnchorTimer || 0;
      const nextAnchorTimer = prevAnchorTimer + dt;
      state.stationaryAnchorTimer = nextAnchorTimer;
      if (
        (equipped.includes('recoil_anchor') || equipped.includes('siege_outrigger')) &&
        prevAnchorTimer < 0.5 &&
        nextAnchorTimer >= 0.5
      ) {
        triggerEntityFlash(state, '#fbbf24', 0.1, 'ready');
        combatCtx.spawnParticles(
          state.x,
          state.y,
          state.z + 4,
          6,
          '#fbbf24',
          'RECOIL ANCHOR'
        );
      }
      if (
        equipped.includes('siege_outrigger') &&
        prevAnchorTimer < 0.75 &&
        nextAnchorTimer >= 0.75
      ) {
        triggerEntityFlash(state, '#fde047', 0.14, 'shield');
        combatCtx.spawnParticles(
          state.x,
          state.y,
          state.z + 6,
          8,
          '#fde047',
          'SIEGE OUTRIGGER LOCKED'
        );
      }
    } else if (rawHasMoveInput || state.isBoosterDashing) {
      if (
        equipped.includes('siege_outrigger') &&
        (state.stationaryAnchorTimer || 0) >= 0.75
      ) {
        state.outriggerMoveDelayTimer = 0.25;
        moveDx = 0;
        moveDy = 0;
        combatCtx.spawnParticles(
          state.x,
          state.y,
          state.z + 4,
          5,
          '#94a3b8',
          'RETRACTING OUTRIGGERS (0.25S)'
        );
      }
      state.stationaryAnchorTimer = 0;
    }
  } else {
    state.stationaryAnchorTimer = 0;
  }

  const hasMoveInput = moveDx !== 0 || moveDy !== 0;
  const moveNorm = Math.hypot(moveDx, moveDy) || 1;
  const normMoveX = hasMoveInput ? moveDx / moveNorm : 0;
  const normMoveY = hasMoveInput ? moveDy / moveNorm : 0;

  if (hasMoveInput && state.lockedTargetId === null) {
    state.faceX = normMoveX;
    state.faceY = normMoveY;
    state.dir = getDirFromVector(moveDx, moveDy);
  }

  updateTargetLock(state);

      // Non-blocking [B] Overlap Check: determine whether [B] can execute concurrently with active [X] or [Y] actions
  const canOverlapActiveAttack = !isAttackingOrWindingUp && !state.isChargingBow
    ? true
    : activeArch.isMeleeOrShield
      ? mobProfile.canOverlapMelee ||
        (equipped.includes('md_6_5c_quantum_assassin') &&
          (state.darkMatterConcealmentTimer || 0) > 0)
      : mobProfile.canOverlapRanged || (state.pendingPhaseArrivalOverlapTimer || 0) > 0;
  const canOverlapActiveBlock =
    !state.isHoldingBlock && (state.blockTimer || 0) <= 0
      ? true
      : mobProfile.canOverlapGuardParry;
  const canExecuteNonBlockingB = canOverlapActiveAttack && canOverlapActiveBlock;

  // 2. [B] Button Dual-Mode Mobility Kit Spell-Focus (Tap Dash/Blink/Backstep/Stance Toggle + Hold Continuous Boost)
  const bBoundActionId = getEffectiveBActionId(state);
  const isDefaultBoosterDash = bBoundActionId === 'booster_dash';
  if (p.b) {
    if (!isDefaultBoosterDash) {
      state.bHoldTimer = 0;
      activateAssignedBAction(state, combatCtx);
    } else if (!gates.canBoosterDash) {
      state.bHoldTimer = 0;
      soundSystem.playMenuBeep();
      combatCtx.say('MOBILITY KIT [B] OFFLINE');
      notifyOrionStateChange();
    } else if (mobProfile.isToggleStance && mobProfile.toggleStanceId) {
      // Toggleable Mobility Stance (Artillery Assist / Shock Dampening):
      // Tap [B] (< 0.16s) toggles stance on/off; Hold [B] (>= 0.16s) glides with stance active.
      state.bHoldTimer = 0.001;
    } else if (!canExecuteNonBlockingB) {
      state.bHoldTimer = 0;
    } else if ((state.reactorSystem?.powerTripTimer || 0) > 0) {
      state.bHoldTimer = 0;
      soundSystem.playMenuBeep();
      combatCtx.say(
        `REACTOR POWER-TRIP LOCKOUT (${(state.reactorSystem?.powerTripTimer || 0).toFixed(2)}S)`
      );
      notifyOrionStateChange();
    } else if (isPlayerThermallyLocked(state) || state.heat >= state.maxHeat) {
      if (state.heat >= state.maxHeat && !isPlayerThermallyLocked(state)) {
        triggerThermalLockout(state, combatCtx);
      } else {
        soundSystem.playMenuBeep();
        combatCtx.say(
          `THERMAL LOCKOUT (${(state.thermalLockoutTimer || 0).toFixed(1)}S) — VENT HEAT BEFORE BOOSTING`
        );
        notifyOrionStateChange();
      }
      state.bHoldTimer = 0;
    } else if (
      (equipped.includes('phase_echo') ||
        (equipped.includes('phase_step') && equipped.includes('inertia_management'))) &&
      state.phaseEchoOrigin &&
      state.phaseEchoOrigin.timer > 0 &&
      state.phaseEchoOrigin.room === state.room
    ) {
      // IV. Phase Echo: Pressing 'dash' again within 1.5s returns to the 'blink' origin point with μ = 0 preserved (2x blink heat)
      const hasThrusterEff =
        equipped.includes('dynamic_engagement') || equipped.includes('momentum_guard');
      const echoEnergyCost = Math.round(10 * (hasThrusterEff ? 0.75 : 1.0));
      if (
        !consumePlayerEnergy(state, echoEnergyCost, {
          isBurstDash: true,
          isPhaseBlink: true,
          ctx: combatCtx,
        })
      ) {
        state.bHoldTimer = 0;
      } else {
        state.bHoldTimer = 0;
        const echoOrigin = state.phaseEchoOrigin;
        state.phaseEchoOrigin = null;
        state.phaseEchoGhost = {
          x: state.x,
          y: state.y,
          z: state.z || 0,
          facingAngle: Math.atan2(state.faceY || 1, state.faceX || 0),
          life: 0.45,
          maxLife: 0.45,
        };
        state.x = echoOrigin.x;
        state.y = echoOrigin.y;
        state.vx = 0;
        state.vy = 0;
        state.glideInertiaVx = 0;
        state.glideInertiaVy = 0;
        state.currentMu = 0;
        state.isBoosterDashing = false;
        state.isContinuousBoosting = false;
        state.boosterCooldown = BOOSTER_DASH_COOLDOWN * 1.25;
        const echoDashIFrame =
          (equipped.includes('dynamic_engagement') ? 0.24 : 0) +
          hwStats.dashIFrameBonusSec;
        if (echoDashIFrame > 0) {
          state.dashIFrameTimer = Math.max(state.dashIFrameTimer || 0, echoDashIFrame);
        }
        if (equipped.includes('phase_traversal')) {
          state.pendingPhaseArrivalOverlapTimer = 0.65;
        }
        const baseBlinkHeat = BOOSTER_HEAT_COST + extraDashHeat;
        const echoReturnHeat =
          baseBlinkHeat * 2 * gates.loadPenalty.heatMult * featMods.heatGenMult;
        state.heat = Math.min(state.maxHeat, state.heat + echoReturnHeat);
        state.heatDecayDelayTimer = Math.max(
          state.heatDecayDelayTimer || 0,
          HEAT_DECAY_DELAY_SEC
        );
        if (state.heat >= state.maxHeat) {
          triggerThermalLockout(state, combatCtx);
        }
        triggerActiveReactorLoading(state, 'dash_start', combatCtx);
        soundSystem.playDash();
        triggerEntityFlash(state, '#a855f7', 0.16, 'ready');
        combatCtx.spawnParticles(
          state.x,
          state.y,
          state.z + 8,
          12,
          '#c084fc',
          'PHASE ECHO RETURN (μ = 0)'
        );
        notifyOrionStateChange();
      }
    } else if (state.boosterCooldown <= 0) {
      const hasThrusterEff =
        equipped.includes('dynamic_engagement') || equipped.includes('momentum_guard');
      const activeMode = mobProfile.activeMobilityMode;
      const isStealthMode = activeMode === 'stealth';
      const isBackstepMode = activeMode === 'backstep';
      const isGuardMode = activeMode === 'guard';
      const hasFade = activeMode === 'aggressive' && equipped.includes('fade');
      const hasBlink = activeMode === 'aggressive' && equipped.includes('blink');
      const hasTeleport = activeMode === 'aggressive' && equipped.includes('teleport');
      const hasJuke = isBackstepMode && equipped.includes('juke');
      const hasJuxtaposition = isBackstepMode && equipped.includes('juxtaposition');
      const hasJuxtaposed = isBackstepMode && equipped.includes('juxtaposed');
      const hasForwardAssault =
        activeMode === 'aggressive' && equipped.includes('forward_assault');
      const energyCostMult = hasForwardAssault ? 2.0 : hasThrusterEff ? 0.75 : 1.0;
      const dashEnergyCost = Math.round(10 * energyCostMult);
      if (
        !consumePlayerEnergy(state, dashEnergyCost, {
          isBurstDash: true,
          isPhaseBlink: hasBlink || hasTeleport || hasJuke,
          isStealthAction: isStealthMode,
          ctx: combatCtx,
        })
      ) {
        state.bHoldTimer = 0;
      } else {
        state.bHoldTimer = 0;
        state.dashHitTargetIds = [];
        triggerActiveReactorLoading(state, 'dash_start', combatCtx);

        // Compute extra reactor heat from socketed Tree 0 Mobility Feats
        let featHeatDelta = 0;
        if (isStealthMode) featHeatDelta += 4;
        if (isBackstepMode) featHeatDelta += 2;
        if (isBackstepMode && equipped.includes('fade_away')) featHeatDelta += 3;
        if (hasJuxtaposition) featHeatDelta += 6;
        if (hasFade) featHeatDelta += 4;
        if (hasBlink) featHeatDelta += 6;
        if (isGuardMode && equipped.includes('shield_bash')) featHeatDelta += 6;
        if (isGuardMode && equipped.includes('shield_crash')) featHeatDelta += 10;

        const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
        let resolvedDirX = hasMoveInput ? normMoveX : state.faceX || dirInfo.dx;
        let resolvedDirY = hasMoveInput ? normMoveY : state.faceY || dirInfo.dy;

        const lockedEnemy =
          state.lockedTargetId !== null
            ? state.enemies.find(
                (en) => en.id === state.lockedTargetId && en.frame.integrity > 0
              )
            : undefined;
        const hasDeftAdvance =
          activeMode === 'aggressive' && equipped.includes('deft_advance');
        const hasShieldCrash = isGuardMode && equipped.includes('shield_crash');

        let isBackstepDash = isBackstepMode;
        let isRetreatWhileLocked = false;
        if (isBackstepMode) {
          if (lockedEnemy) {
            const dxToTarget = lockedEnemy.x - state.x;
            const dyToTarget = lockedEnemy.y - state.y;
            const distToTarget = Math.hypot(dxToTarget, dyToTarget) || 1;
            resolvedDirX = -dxToTarget / distToTarget;
            resolvedDirY = -dyToTarget / distToTarget;
          } else {
            resolvedDirX = -(state.faceX || dirInfo.dx);
            resolvedDirY = -(state.faceY || dirInfo.dy);
          }
        } else if (lockedEnemy && (hasDeftAdvance || hasShieldCrash)) {
          const dxToTarget = lockedEnemy.x - state.x;
          const dyToTarget = lockedEnemy.y - state.y;
          const distToTarget = Math.hypot(dxToTarget, dyToTarget) || 1;
          const toTargetX = dxToTarget / distToTarget;
          const toTargetY = dyToTarget / distToTarget;
          const inputDot = hasMoveInput
            ? normMoveX * toTargetX + normMoveY * toTargetY
            : 0;
          if (hasDeftAdvance && hasMoveInput && inputDot < -0.25) {
            isRetreatWhileLocked = true;
            resolvedDirX = normMoveX;
            resolvedDirY = normMoveY;
          } else {
            resolvedDirX = toTargetX;
            resolvedDirY = toTargetY;
          }
        } else if (hasDeftAdvance || hasShieldCrash) {
          let bestEnemy: (typeof state.enemies)[number] | undefined;
          let bestDist = 96;
          for (const cand of state.enemies) {
            if (cand.frame.integrity <= 0 || cand.isSubmerged) continue;
            if (cand.type === 'town_npc' && cand.npcDisposition !== 'feral') continue;
            const cdx = cand.x - state.x;
            const cdy = cand.y - state.y;
            const cDist = Math.hypot(cdx, cdy);
            if (cDist > 4 && cDist < bestDist) {
              const dot = (cdx / cDist) * resolvedDirX + (cdy / cDist) * resolvedDirY;
              if (dot >= 0.35) {
                bestDist = cDist;
                bestEnemy = cand;
              }
            }
          }
          if (bestEnemy) {
            const bDist = Math.hypot(bestEnemy.x - state.x, bestEnemy.y - state.y) || 1;
            resolvedDirX = (bestEnemy.x - state.x) / bDist;
            resolvedDirY = (bestEnemy.y - state.y) / bDist;
          }
        }

        const baseHeatMult =
          (hasForwardAssault ? 2.0 : 1.0) * (hasTeleport ? 1.12 : 1.0);
        const dashHeat =
          (BOOSTER_HEAT_COST + extraDashHeat + featHeatDelta) *
          baseHeatMult *
          gates.loadPenalty.heatMult *
          featMods.heatGenMult;
        state.heat = Math.min(state.maxHeat, state.heat + dashHeat);
        state.heatDecayDelayTimer = Math.max(
          state.heatDecayDelayTimer || 0,
          HEAT_DECAY_DELAY_SEC
        );
        if (state.heat >= state.maxHeat) {
          triggerThermalLockout(state, combatCtx);
        }

        // Line F (`Juxtaposition` / `Juxtaposed`): Spawn decoy at departure origin before moving
        if (hasJuxtaposition || hasJuxtaposed) {
          spawnMobilityDecoy(state, state.x, state.y, hasJuxtaposed, combatCtx);
        } else if (equipped.includes('void_strike')) {
          // 4.B2 Refractive Afterimage Decoy: dashing/blinking projects a 2.5s explosive holographic decoy
          spawnAfterimageDecoy(state, state.x, state.y, combatCtx);
        }

        if (isStealthMode) {
          // Line D: Shadow Step replaces dash with optical stealth (0.5s + 1.0s Shadow Walk + 1.5s Shadow Stride)
          const stealthDur =
            0.5 +
            (equipped.includes('shadow_walk') ? 1.0 : 0) +
            (equipped.includes('shadow_stride') ? 1.5 : 0);
          if (
            gates.loadPenalty.loadBracket !== 'overloaded' &&
            !gates.loadPenalty.stealthBroken &&
            (state.revealedTimer || 0) <= 0
          ) {
            state.darkMatterConcealmentTimer = Math.max(
              state.darkMatterConcealmentTimer || 0,
              stealthDur
            );
            state.stealthDrTimer = Math.max(
              state.stealthDrTimer || 0,
              stealthDur
            );
            state.shadowStrideArmorRepaired = 0;
            state.shadowStrideExitHeatPending = equipped.includes('shadow_stride');
            for (const e of state.enemies) {
              if (e.frame.integrity > 0 && (e.state === 'windup' || e.state === 'patrol')) {
                e.state = 'idle';
                e.stateTimer = 0.4;
              }
            }
            combatCtx.spawnParticles(
              state.x,
              state.y,
              state.z + 10,
              6,
              '#c084fc',
              `SHADOW STEP (${stealthDur.toFixed(1)}S)`
            );
          }
          state.boosterCooldown = BOOSTER_DASH_COOLDOWN;
          state.isBoosterDashing = false;
          state.boosterTimer = 0;
          soundSystem.playDash();
          notifyOrionStateChange();
        } else if (hasBlink || hasTeleport || hasJuke) {
          // Line A (`Blink` / `Teleport`) & Line F (`Juke` tracking-breaking blink): 3–6 tiles scaled by weight
          const startX = state.x;
          const startY = state.y;
          const maxBlinkDist = computeWeightScaledMobilityRangePx(state);
          const roomGrid = rooms[state.room];
          const { cols, rows } = getRoomDimensions(roomGrid);
          let destX = startX;
          let destY = startY;

          for (let stepPx = 4; stepPx <= maxBlinkDist; stepPx += 4) {
            const testX = startX + resolvedDirX * stepPx;
            const testY = startY + resolvedDirY * stepPx;
            const tx = Math.floor(testX / TILE_SIZE);
            const ty = Math.floor(testY / TILE_SIZE);
            if (tx < 0 || tx >= cols || ty < 0 || ty >= rows) break;
            const char = roomGrid?.[ty]?.[tx] || '.';
            const tile = getTileDefinition(char, state.biomeId);
            if (tile.isChasm) break;
            const solidHere = isSolidAt(rooms, state, tx, ty, state.z);
            if (!solidHere) {
              destX = testX;
              destY = testY;
            } else if (hasTeleport && char !== '#') {
              // Teleport passes non-wall obstacles (stops at true perimeter/solid '#' walls)
              continue;
            } else {
              break;
            }
          }

          if (hasJuke) {
            // Break enemy tracking on Juke
            for (const e of state.enemies) {
              if (e.frame.integrity > 0 && e.state === 'windup') {
                e.state = 'idle';
                e.stateTimer = 0.3;
              }
            }
          }
          if (hasTeleport) {
            state.pendingPhaseArrivalOverlapTimer = 0.65;
          }

          const blinkTraveledPx = Math.hypot(destX - startX, destY - startY);
          const blinkedThroughEnemy = state.enemies.some((en) => {
            if (en.frame.integrity <= 0 || en.isSubmerged) return false;
            if (en.type === 'town_npc' && en.npcDisposition !== 'feral') return false;
            const dStart = Math.hypot(en.x - startX, en.y - startY);
            const dEnd = Math.hypot(en.x - destX, en.y - destY);
            return dStart + dEnd <= blinkTraveledPx + 24;
          });
          if (blinkedThroughEnemy) {
            triggerActiveReactorLoading(state, 'blink_through_enemy', combatCtx);
          }
          state.x = destX;
          state.y = destY;
          state.vx = 0;
          state.vy = 0;
          state.glideInertiaVx = 0;
          state.glideInertiaVy = 0;
          state.currentMu = 0;
          state.isBoosterDashing = false;
          state.boosterBurstSpeed = undefined;
          state.boosterTimer = 0;
          const cdMult = hasJuke ? 1.15 : 1.25;
          state.boosterCooldown = BOOSTER_DASH_COOLDOWN * cdMult;
          const isLightLoad = gates.loadPenalty.loadBracket === 'light';
          const blinkDashIFrame =
            (hasJuke
              ? 0.18
              : equipped.includes('dynamic_engagement')
                ? isLightLoad
                  ? 0.36
                  : 0.28
                : 0) + hwStats.dashIFrameBonusSec;
          if (blinkDashIFrame > 0) {
            state.dashIFrameTimer = Math.max(state.dashIFrameTimer || 0, blinkDashIFrame);
          }
          soundSystem.playDash();
          triggerEntityFlash(state, '#a855f7', 0.14, 'ready');
          combatCtx.spawnParticles(
            startX,
            startY,
            state.z + 6,
            6,
            '#c084fc',
            hasTeleport ? 'TELEPORT' : hasJuke ? 'JUKE BLINK' : 'BLINK'
          );
          combatCtx.spawnParticles(destX, destY, state.z + 6, 8, '#38bdf8', '');
          notifyOrionStateChange();
        } else {
          // Standard Dash / Fade (+24px initial hop) / Deft Advance / Guard / Backstep (0.75× persistent Light Radius)
          if (hasFade) {
            const hopPos = moveEntityWithStairSlide(
              rooms,
              state,
              state.x,
              state.y,
              state.z,
              resolvedDirX * 24,
              resolvedDirY * 24
            );
            state.x = hopPos.x;
            state.y = hopPos.y;
            combatCtx.spawnParticles(state.x, state.y, state.z + 6, 6, '#c084fc', 'FADE HOP');
          }

          // Dash / Fade (+24px initial hop) / Deft Advance / Guard / Backstep: 3–6 tiles scaled by weight
          const baseRangeTiles = computeWeightScaledMobilityTiles(state);
          const baseRangePx = Math.round(baseRangeTiles * TILE_SIZE);
          const baseBurstDur = Number(
            (
              BOOSTER_DASH_DURATION +
              (baseRangeTiles - MIN_MOBILITY_RANGE_TILES) * 0.02
            ).toFixed(3)
          );
          let dashDurationMult = 1.0;
          if (!isBackstepDash) {
            if (isRetreatWhileLocked) {
              dashDurationMult *= 0.75; // Deft Advance -25% retreat distance
            }
            if (equipped.includes('shadow_sanctuary')) {
              dashDurationMult *= 1.15;
            }
          }
          state.boosterBurstSpeed = baseRangePx / Math.max(0.05, baseBurstDur);
          state.boosterTimer =
            (baseBurstDur + (isBackstepDash ? 0 : extraDashSec)) * dashDurationMult;

          state.isBoosterDashing = true;
          state.boosterCooldown = BOOSTER_DASH_COOLDOWN * (hasFade ? 1.1 : 1.0);
          const isLightLoad = gates.loadPenalty.loadBracket === 'light';
          const standardDashIFrame =
            (isBackstepDash
              ? 0.18
              : equipped.includes('dynamic_engagement')
                ? isLightLoad
                  ? 0.36
                  : 0.28
                : 0) + hwStats.dashIFrameBonusSec;
          if (standardDashIFrame > 0) {
            state.dashIFrameTimer = Math.max(
              state.dashIFrameTimer || 0,
              standardDashIFrame
            );
          }

          // Line B (`Momentum Guard`): block frames + 1.0s post-dash stagger resistance
          if (isGuardMode || equipped.includes('momentum_guard')) {
            state.blockTimer = Math.max(state.blockTimer || 0, state.boosterTimer);
            state.momentumGuardPostDashTimer = 1.0;
            if (equipped.includes('shield_charge')) {
              state.blockHoldTimer = 0; // Tap triggers perfect block window
            }
          }

          // Line A (`Forward Assault`): 0s-windup mimic strike at 2× Heat/Energy
          if (hasForwardAssault) {
            state.pendingPhaseArrivalOverlapTimer = Math.max(
              state.pendingPhaseArrivalOverlapTimer || 0,
              0.45
            );
          }

          state.boosterDirX = resolvedDirX;
          state.boosterDirY = resolvedDirY;
          soundSystem.playDash();

          for (let i = 0; i < 4; i++) {
            state.particles.push({
              x: state.x - state.boosterDirX * 6 + (Math.random() - 0.5) * 4,
              y: state.y - state.boosterDirY * 6 + (Math.random() - 0.5) * 4,
              z: state.z + 4,
              vx: -state.boosterDirX * 30 + (Math.random() - 0.5) * 10,
              vy: -state.boosterDirY * 30 + (Math.random() - 0.5) * 10,
              vz: 4,
              life: 0.25,
              maxLife: 0.25,
              color: isBackstepDash
                ? '#fde047'
                : hasFade
                  ? '#c084fc'
                  : isGuardMode
                    ? '#60a5fa'
                    : '#77c7ff',
              size: 2,
              fade: true,
            });
          }
        }
      }
    }
  }

  if (
    isDefaultBoosterDash &&
    h.b &&
    gates.legsSlotActive &&
    canExecuteNonBlockingB &&
    (state.reactorSystem?.powerTripTimer || 0) <= 0
  ) {
    state.bHoldTimer = (state.bHoldTimer || 0) + dt;
    if (
      state.bHoldTimer >= B_HOLD_CONTINUOUS_THRESHOLD_SEC &&
      !isPlayerThermallyLocked(state) &&
      state.heat < state.maxHeat
    ) {
      const hasThrusterEff =
        equipped.includes('dynamic_engagement') || equipped.includes('momentum_guard');
      const continuousBoostDrain = 8.0 * (hasThrusterEff ? 0.75 : 1.0) * dt;
      if (
        !consumePlayerEnergy(state, continuousBoostDrain, {
          isChannelOrBoost: true,
          ctx: combatCtx,
        })
      ) {
        state.isContinuousBoosting = false;
        state.isBoosterDashing = false;
      } else {
        if (mobProfile.isToggleStance && mobProfile.toggleStanceId) {
          state.activeMobilityStance = mobProfile.toggleStanceId;
        }
        state.isContinuousBoosting = true;
        state.isBoosterDashing = true;
        const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
        state.boosterDirX = hasMoveInput ? normMoveX : state.boosterDirX || dirInfo.dx;
        state.boosterDirY = hasMoveInput ? normMoveY : state.boosterDirY || dirInfo.dy;

        const cavalryHeatMult =
          mobProfile.activeMobilityMode === 'guard' && equipped.includes('cavalry_charge')
            ? 1.15
            : 1.0;
        const contHeat =
          CONTINUOUS_BOOST_HEAT_PER_SEC *
          cavalryHeatMult *
          gates.loadPenalty.heatMult *
          featMods.heatGenMult *
          dt;
        state.heat = Math.min(state.maxHeat, state.heat + contHeat);
        state.heatDecayDelayTimer = Math.max(
          state.heatDecayDelayTimer || 0,
          HEAT_DECAY_DELAY_SEC
        );

        if (Math.random() < 0.75) {
          state.particles.push({
            x: state.x - state.boosterDirX * 6 + (Math.random() - 0.5) * 4,
            y: state.y - state.boosterDirY * 6 + (Math.random() - 0.5) * 4,
            z: state.z + 4,
            vx: -state.boosterDirX * 35 + (Math.random() - 0.5) * 12,
            vy: -state.boosterDirY * 35 + (Math.random() - 0.5) * 12,
            vz: 3,
            life: 0.2,
            maxLife: 0.2,
            color: state.heat > 80 ? '#f97316' : '#38bdf8',
            size: 2,
            fade: true,
          });
        }

        if (state.heat >= state.maxHeat) {
          state.isContinuousBoosting = false;
          state.isBoosterDashing = false;
          state.boosterCooldown = 1.05;
          triggerThermalLockout(state, combatCtx);
        }
      }
    }
  } else {
    if (
      isDefaultBoosterDash &&
      mobProfile.isToggleStance &&
      mobProfile.toggleStanceId &&
      (state.bHoldTimer || 0) > 0 &&
      (state.bHoldTimer || 0) < B_HOLD_CONTINUOUS_THRESHOLD_SEC
    ) {
      const targetStance = mobProfile.toggleStanceId;
      state.activeMobilityStance =
        state.activeMobilityStance === targetStance ? null : targetStance;
      state.stationaryAnchorTimer = 0;
      const stanceTitle =
        targetStance === 'artillery_assist'
          ? 'ARTILLERY ASSIST'
          : targetStance === 'wake_stabilizer'
            ? 'WAKE STABILIZER'
            : 'SHOCK DAMPENING';
      soundSystem.playSelect();
      triggerEntityFlash(
        state,
        state.activeMobilityStance ? '#fde047' : '#94a3b8',
        0.12,
        'ready'
      );
      combatCtx.say(
        state.activeMobilityStance
          ? `${stanceTitle} STANCE ACTIVE`
          : `${stanceTitle} STANCE STANDBY`
      );
      notifyOrionStateChange();
    }
    if (state.isContinuousBoosting) {
      state.isContinuousBoosting = false;
      state.isBoosterDashing = false;
    }
    state.bHoldTimer = 0;
  }

  // Execute Magic-Current Glide Movement & Weight-Scaled Stopping Inertia
  const prevX = state.x;
  const prevY = state.y;
  const weightProfile = computePlayerWeightRecoveryProfile(state);

  if (state.isBoosterDashing) {
    const wasBurstDash = !state.isContinuousBoosting;
    const prevBoosterTimer = state.boosterTimer;
    if (wasBurstDash) {
      state.boosterTimer -= dt;
      if (state.boosterTimer <= 0) {
        state.isBoosterDashing = false;
        state.boosterBurstSpeed = undefined;
        // III. Dash Strike: If a melee weapon is equipped in any slot, Deft Advance triggers a 50% range & 50% damage basic melee attack at the end of the dash
        if (equipped.includes('deft_advance') && equipped.includes('dash_strike')) {
          const allSlotIds = [
            state.equipmentSlots?.slot1 || state.equippedWeapons[0],
            state.equipmentSlots?.slot2,
            state.equipmentSlots?.slot3,
          ].filter((id): id is string => Boolean(id));
          const meleeWpnId = allSlotIds.find((id) => {
            const def = getWeaponDefinition(id);
            return def?.equipmentRole === 'melee';
          });
          if (meleeWpnId) {
            const mDef = getWeaponDefinition(meleeWpnId);
            const baseMeleeDmg = mDef?.moveset[0]?.damage ?? 16;
            const dashStrikeDmg = Math.max(4, Math.round(baseMeleeDmg * 0.5));
            const dashStrikeReach = 18;
            const dashAng = Math.atan2(state.boosterDirY, state.boosterDirX);
            state.bladeTrails = state.bladeTrails || [];
            state.bladeTrails.push({
              x: state.x,
              y: state.y,
              z: state.z,
              angle: dashAng,
              arcSpan: Math.PI * 0.65,
              radius: dashStrikeReach,
              width: 10,
              style: 'slash',
              color: mDef?.bladeTrailColor || '#f43f5e',
              coreColor: '#ffffff',
              life: 0.18,
              maxLife: 0.18,
            });
            soundSystem.playSword();
            for (const e of state.enemies) {
              if (e.frame.integrity <= 0 || e.isSubmerged) continue;
              if (e.type === 'town_npc' && e.npcDisposition !== 'feral') continue;
              if (Math.hypot(e.x - state.x, e.y - state.y) <= dashStrikeReach + 4) {
                e.hurt = 0.18;
                e.stun = Math.max(e.stun, 0.25);
                applyDamageToLayers(
                  e.shields,
                  e.armor,
                  e.frame,
                  dashStrikeDmg,
                  mDef?.moveset[0]?.damageType || 'Impact',
                  (cnt, col) =>
                    combatCtx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, 'DASH STRIKE!')
                );
              }
            }
          }
        }
      }
    }
    // Artillery Assist reduces max boost speed by 18% to reflect continuous stabilization
    const stanceBoostMult = isArtilleryAssistActive ? 0.82 : 1.0;
    const baseBoostSpeed = state.isContinuousBoosting
      ? BOOSTER_SPEED * 0.84 * totalMobilityMult
      : state.boosterBurstSpeed || BOOSTER_SPEED * totalMobilityMult;
    const boostSpeed = baseBoostSpeed * stanceBoostMult;
    const moveDt = wasBurstDash ? Math.max(0, Math.min(dt, prevBoosterTimer)) : dt;
    const totalStep = boostSpeed * moveDt;
    const maxStepPx = TILE_SIZE * 0.4;
    const subSteps =
      wasBurstDash && totalStep > maxStepPx ? Math.ceil(totalStep / maxStepPx) : 1;
    const subStep = totalStep / subSteps;
    for (let i = 0; i < subSteps; i++) {
      const boostedPos = moveEntityWithStairSlide(
        rooms,
        state,
        state.x,
        state.y,
        state.z,
        state.boosterDirX * subStep,
        state.boosterDirY * subStep
      );
      state.x = boostedPos.x;
      state.y = boostedPos.y;
    }
    // Line B (`Shield Bash` 0.b+ / `Shield Crash` 0.b2): 1× hit per target during Guard dash
    if (
      mobProfile.activeMobilityMode === 'guard' &&
      (equipped.includes('shield_bash') || equipped.includes('shield_crash'))
    ) {
      const hitSet = new Set(state.dashHitTargetIds || []);
      const shieldBlockVal = getEquippedShieldBlockValue(state);
      for (const e of state.enemies) {
        if (e.frame.integrity <= 0 || e.isSubmerged) continue;
        if (e.type === 'town_npc' && e.npcDisposition !== 'feral') continue;
        if (hitSet.has(e.id)) continue;
        if (Math.hypot(e.x - state.x, e.y - state.y) <= 18) {
          hitSet.add(e.id);
          if (
            equipped.includes('shield_crash') &&
            (state.shieldCrashCooldownTimer || 0) <= 0
          ) {
            state.shieldCrashCooldownTimer = SHIELD_CRASH_COOLDOWN_SEC;
            const bossStunMult = e.isBoss ? 0.4 : 1.0;
            e.stun = Math.max(e.stun, SHIELD_CRASH_STUN_SEC * bossStunMult);
            e.state = 'stagger';
            e.stateTimer = e.stun;
            e.stateMaxTimer = e.stun;
            triggerEntityFlash(e, '#60a5fa', 0.2, 'stagger');
            combatCtx.spawnParticles(e.x, e.y, e.z + 10, 8, '#60a5fa', 'SHIELD CRASH!');
          } else {
            e.knockbackVx = state.boosterDirX * (shieldBlockVal * 2.5);
            e.knockbackVy = state.boosterDirY * (shieldBlockVal * 2.5);
            if (state.shields.guardPosture !== undefined) {
              state.shields.guardPosture = Math.max(0, state.shields.guardPosture - 10);
            }
            combatCtx.spawnParticles(e.x, e.y, e.z + 10, 6, '#93c5fd', 'SHIELD BASH!');
          }
          soundSystem.playHit();
        }
      }
      state.dashHitTargetIds = Array.from(hitSet);
    }

    // Line B (`Cavalry Charge` 0.b1+): +25% Impulse overrun during continuous boost
    if (
      state.isContinuousBoosting &&
      mobProfile.activeMobilityMode === 'guard' &&
      equipped.includes('cavalry_charge') &&
      (state.currentMu || 0) > 0.15
    ) {
      for (const e of state.enemies) {
        if (e.frame.integrity <= 0 || e.isSubmerged) continue;
        if (e.type === 'town_npc' && e.npcDisposition !== 'feral') continue;
        const dist = Math.hypot(e.x - state.x, e.y - state.y);
        if (dist <= 16 && e.stun <= 0.1) {
          e.stun = Math.max(e.stun, 0.75);
          e.state = 'stagger';
          e.stateTimer = 0.75;
          e.stateMaxTimer = 0.75;
          e.knockbackVx = state.boosterDirX * 106;
          e.knockbackVy = state.boosterDirY * 106;
          triggerEntityFlash(e, '#38bdf8', 0.18, 'stagger');
          combatCtx.spawnParticles(e.x, e.y, e.z + 10, 6, '#38bdf8', 'CAVALRY CHARGE!');
          soundSystem.playHit();
        }
      }
    }
    state.vx = dt > 0 ? (state.x - prevX) / dt : state.boosterDirX * boostSpeed;
    state.vy = dt > 0 ? (state.y - prevY) / dt : state.boosterDirY * boostSpeed;
    state.glideInertiaVx = state.vx * weightProfile.inertiaCarryMult;
    state.glideInertiaVy = state.vy * weightProfile.inertiaCarryMult;
  } else if (hasMoveInput) {
    const tx = Math.floor(state.x / TILE_SIZE);
    const ty = Math.floor(state.y / TILE_SIZE);
    const curChar = rooms[state.room]?.[ty]?.[tx] || '.';
    const inMud = (curChar === '~' || curChar === ',') && state.z <= 0;
    const biomeMudMult =
      getBiomeDefinition(state.biomeId).tileRules?.mudSlowMultiplier ?? MUD_SPEED_PENALTY;
    const loopDepth = state.fogGraph?.loopDepth || 0;
    const aetherDepthDrag =
      loopDepth >= 3 ? 0.76 : loopDepth === 2 ? 0.85 : loopDepth === 1 ? 0.92 : 1.0;
    const speed =
      WALK_SPEED *
      (inMud ? biomeMudMult : 1.0) *
      aetherDepthDrag *
      shadowWalkMoveMult *
      totalMobilityMult;

    const stepX = normMoveX * speed * dt;
    const stepY = normMoveY * speed * dt;

    const walkedPos = moveEntityWithStairSlide(
      rooms,
      state,
      state.x,
      state.y,
      state.z,
      stepX,
      stepY
    );
    state.x = walkedPos.x;
    state.y = walkedPos.y;
    state.vx = normMoveX * speed;
    state.vy = normMoveY * speed;
    state.glideInertiaVx = state.vx * weightProfile.inertiaCarryMult;
    state.glideInertiaVy = state.vy * weightProfile.inertiaCarryMult;
  }

  // Advance Magic-Current Glide state machine (Idle [1] -> Windup [2,3,4] -> Glide [3 <-> 2] / Boost [4] -> Wind-Down [3,2,1])
  stepPlayerGlideAnimation(
    state,
    dt,
    hasMoveInput,
    state.isBoosterDashing || Boolean(state.isContinuousBoosting)
  );

  if (!state.isBoosterDashing && !hasMoveInput) {
    const ivx = state.glideInertiaVx || 0;
    const ivy = state.glideInertiaVy || 0;
    if (
      state.glidePhase === 'winddown' &&
      (Math.abs(ivx) > 0.8 || Math.abs(ivy) > 0.8)
    ) {
      const decay = Math.exp(-weightProfile.inertiaDecayRate * dt);
      const nextIvx = ivx * decay;
      const nextIvy = ivy * decay;
      const glidePos = moveEntityWithStairSlide(
        rooms,
        state,
        state.x,
        state.y,
        state.z,
        nextIvx * dt,
        nextIvy * dt
      );
      state.x = glidePos.x;
      state.y = glidePos.y;
      state.glideInertiaVx = nextIvx;
      state.glideInertiaVy = nextIvy;
      state.vx = nextIvx;
      state.vy = nextIvy;
    } else {
      state.glideInertiaVx = 0;
      state.glideInertiaVy = 0;
      state.vx = 0;
      state.vy = 0;
    }
  }

  // Apply physical knockback displacement velocity (`Δv = J / m_eff`, `inertia-v0.md` §4 & §5)
  const kbVx = state.knockbackVx || 0;
  const kbVy = state.knockbackVy || 0;
  if (Math.abs(kbVx) > 1.0 || Math.abs(kbVy) > 1.0) {
    state.x = moveEntityX(rooms, state, state.x, state.y, state.z, kbVx * dt);
    state.y = moveEntityY(rooms, state, state.x, state.y, state.z, kbVy * dt);
    const kbDecay = Math.exp(-10.5 * dt);
    state.knockbackVx = kbVx * kbDecay;
    state.knockbackVy = kbVy * kbDecay;
  } else {
    state.knockbackVx = 0;
    state.knockbackVy = 0;
  }

  // Update player forward momentum fraction `μ` and effective weight `m_eff = m × (1 + μ)`
  const inertiaProfile = resolvePlayerInertiaProfile(state);
  state.baseWeight = inertiaProfile.totalBaseWeight;
  state.stability = inertiaProfile.stability;
  const lockedForMu = state.enemies.find((en) => en.id === state.lockedTargetId);
  const refDirX = lockedForMu ? lockedForMu.x - state.x : state.faceX || 0;
  const refDirY = lockedForMu ? lockedForMu.y - state.y : state.faceY || 1;
  const rawMu =
    computeMomentumFraction(state.vx, state.vy, refDirX, refDirY) *
    specEval.passiveModifiers.chargeMuMultiplier;
  const hasKineticCompMass =
    (isShockDampeningActive ||
      equipped.includes('momentum_guard') ||
      equipped.includes('kinetic_compensation')) &&
    (state.isBoosterDashing || state.isContinuousBoosting) &&
    rawMu > 0;
  state.currentMu = hasKineticCompMass ? rawMu * 2 : rawMu;
  state.effectiveWeight = computeEffectiveWeight(state.baseWeight, state.currentMu);

  // Update 2.5D vertical height z physics
  updateElevationPhysics(rooms, state, dt);

  if (state.isFallingIntoPit) {
    state.isBoosterDashing = false;
    return false;
  }

  // 3. Jump (A button) or Execute Interactive World Anchor
  if (p.a && !state.isBoosterDashing) {
    const tx = Math.floor(state.x / TILE_SIZE);
    const ty = Math.floor(state.y / TILE_SIZE);
    const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
    const ax = Math.floor((state.x + dirInfo.dx * 12) / TILE_SIZE);
    const ay = Math.floor((state.y + dirInfo.dy * 12) / TILE_SIZE);
    const roomData = rooms[state.room];
    const facingTile = roomData?.[ay]?.[ax] || '.';
    const currentTileKey = `${state.room}:${tx},${ty}:${facingTile}`;

    const didInteract = executeWorldInteraction(rooms, state, combatCtx);
    if (didInteract) {
      state.dismissedPromptKey = currentTileKey;
      soundSystem.playSelect();
      notifyOrionStateChange();
    } else if (state.onGround) {
      state.vz = JUMP_VELOCITY;
      state.onGround = false;
      soundSystem.playJump();
    }
  }

  syncLocalAreaShrineOnMove(rooms, state, combatCtx);
  updateCompanionPoe(rooms, state, dt);
  updateTutorialSystem(state, combatCtx, dt);
  return true;
}
