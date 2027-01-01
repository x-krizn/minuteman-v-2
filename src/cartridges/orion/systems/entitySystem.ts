/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../engine/core/soundSystem';
import {
  CHUNK_COLS,
  CHUNK_ROWS,
  getEffectiveRoomCoord,
  getUnifiedBogRoomAtPx,
  getUnifiedBogRoomPlacement,
  GRAVITY,
  TILE_SIZE,
} from '../constants';
import {
  applyBedivereTierProfile,
  applyEnemyLoadoutAtSpawn,
  BEDIVERE_TIER_PROFILES,
  type BedivereTierId,
  getEnemyDefinition,
  getEnemyEquipmentLoadout,
  resolveEnemyBestiaryId,
} from '../database/enemies';
import { triggerBossPhase2Transition } from './enemyTacticalAI';
import { getItemDefinition } from '../database/items';
import { resolveRoomEnemyTypeAtChar } from '../database/world';
import {
  BORDER_TOWN_MANUAL_RAID_WARNING_SEC,
  BORDER_TOWN_RAID_INTERVAL_SEC,
  BORDER_TOWN_RAID_WARNING_SEC,
  isBorderTownAutoRaidDisabled,
} from '../database/world/global/biomes/general/tiles/town_torch';
import { parseBogDungeonRoomCoord } from '../database/world/overworld/topology';
import {
  BESPOKE_WEAPON_COMPONENT_BY_ID,
  doesPilotMeetFeatEquipmentRequirement,
  findHardwareItemByNameOrId,
  getWeaponGemCombatModifiers,
  normalizeCanonicalFeatId,
  syncPostTutorialFrameLevel,
  unlockEquipmentItem,
  unlockLevel2SecondaryWeapon,
} from '../database/progression';
import { getWeaponDefinition } from '../database/equipment/weapons';
import { EnemyEntity, OrionCombatContext, OrionExecutionContext, OrionState } from '../types';
import { restorePlayerLayer1Shield } from './combat/damageSystem';
import {
  computeEffectiveWeight,
  computeMomentumFraction,
  resolveEnemyInertiaProfile,
} from './inertiaSystem';
import {
  addOrionInventoryItem,
  moveEntityX,
  moveEntityY,
  notifyOrionStateChange,
  syncStateGates,
} from './playerSystem';
import { dispatchPickupToast, enqueueCombatFeed } from './stateStore';
import {
  checkAndUnlockClearedDeepFogDungeon,
  clearAetherFogOnBossDefeat,
  computeChunkFogMetrics,
  ENEMY_EQUIPMENT_DROP_POOLS,
  ensureDungeonProgress,
  getCanonicalRoomPersistenceKey,
  getDungeonCurrentDepth,
  getMaxAetherFogDepth,
  isChunkedExpanseRoom,
  markDungeonCompletionOnBossDefeat,
  ORION_ROOM_METADATA,
  resolveContextualEquipmentDrop,
  resolveContextualGemPool,
  spawnBossReturnFlame,
  syncActiveMiniDungeonGateLockdown,
  syncBedivereOverworldTiles,
  updateChunkedRoomStreaming,
} from './worldSystem';

// ─── 1. 2.5D PARTICLES ───────────────────────────────────────────────────────

/**
 * Spawns `count` visual combat or environmental particles at `(x, y)` in `px` with optional floating text. Mutates `state: OrionState`.
 */
export function spawnParticles(
  state: OrionState,
  x: number,
  y: number,
  z: number,
  count: number,
  color: string,
  label?: string
): void {
  if (label && label.trim().length > 0) {
    enqueueCombatFeed(state, label, color, 2.0);
  }
  const cLower = (color || '').toLowerCase();
  const isCombatBloodOrHit =
    cLower.includes('e879f9') ||
    cLower.includes('ef4444') ||
    cLower.includes('f43f5e') ||
    cLower.includes('fb7185') ||
    cLower.includes('dc2626') ||
    cLower.includes('991b1b') ||
    cLower.includes('f97316') ||
    cLower.includes('fb923c') ||
    cLower.includes('cbd5e1') ||
    cLower.includes('f8fafc');

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const isFastSpark = i % 3 === 0;
    const speed = isFastSpark ? 48 + Math.random() * 64 : 24 + Math.random() * 44;
    let pColor = color;
    if (isCombatBloodOrHit) {
      if (i % 4 === 0) {
        pColor = '#f59e0b'; // White-hot metal friction spark
      } else if (i % 4 === 1) {
        pColor = '#991b1b'; // Arterial crimson spatter
      } else if (i % 4 === 2) {
        pColor = '#450a0a'; // Dark clotted ichor / oil spatter
      } else {
        pColor = '#64748b'; // Gunmetal armor splinter
      }
    }

    const life = isFastSpark ? 0.18 + Math.random() * 0.14 : 0.24 + Math.random() * 0.18;
    state.particles.push({
      x,
      y,
      z,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      vz: isFastSpark ? 22 + Math.random() * 34 : 12 + Math.random() * 22,
      life,
      maxLife: life,
      color: pColor,
      size: isFastSpark ? 1.1 + Math.random() * 0.9 : 1.4 + Math.random() * 1.3,
      label: i === 0 ? label : undefined,
      fade: true,
    });
  }
}

/**
 * Advances all active `OrionParticle` positions and lifetimes by `dt` seconds and removes expired particles. Mutates `state: OrionState`.
 */
export function updateParticles(state: OrionState, dt: number): void {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.vz -= 120 * dt;

    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }
}

// ─── 2. ENEMY SPAWNING & AI ──────────────────────────────────────────────────

let nextEnemyId = 1;

/**
 * Instantiates an `EnemyEntity` of archetype `type` at world coordinates `(x, y)` in `px` using `ENEMY_REGISTRY`.
 */
export function spawnEnemyByType(
  state: OrionState,
  type: string,
  x: number,
  y: number,
  overrides?: Partial<EnemyEntity>
): EnemyEntity | null {
  const def = getEnemyDefinition(type);
  if (!def) return null;

  const entity: EnemyEntity = {
    id: nextEnemyId++,
    type,
    x,
    y,
    z: def.defaultZ ?? 0,
    vz: 0,
    shields: {
      ...def.shields,
      maxCapacity: def.shields.capacity,
      overloaded: false,
      overloadTimer: 0,
      rechargeDelay: 0,
      mode: def.shields.type === 'energy' ? 'advanced_energy' : 'basic_field',
      basicValue:
        def.shields.type === 'physical'
          ? Math.max(2, Math.round(def.shields.capacity * 0.25))
          : 0,
      basicOverloadLimit:
        def.shields.type === 'physical'
          ? Math.max(4, Math.round(def.shields.capacity * 0.5))
          : 0,
      basicBroken: false,
      energyPool: def.shields.type === 'energy' ? def.shields.capacity : 0,
      maxEnergyPool: def.shields.type === 'energy' ? def.shields.capacity : 0,
      energyPhase: 'active',
      cooldownTimer: 0,
      cooldownDuration: def.shields.type === 'energy' ? 2.5 : undefined,
      breakCooldownBaseSec: def.shields.type === 'energy' ? 2.5 : undefined,
      absorptionRatio: def.shields.type === 'energy' ? 0.95 : undefined,
      rebootEnergyRatio: def.shields.type === 'energy' ? 0.15 : undefined,
      absorbedHitHeatMult: def.shields.type === 'energy' ? 1.0 : undefined,
      physicalGuardValue:
        def.shields.type === 'physical'
          ? Math.max(2, Math.round(def.shields.capacity * 0.2))
          : 0,
    },
    ...(def.shields.type === 'energy'
      ? {
          energy: Math.max(1, def.shields.capacity),
          maxEnergy: Math.max(1, def.shields.capacity),
          energyRegenPerSec: Math.max(6, Math.round(def.shields.capacity * 0.1)),
          powerTripTimer: 0,
          heat: 0,
          maxHeat: 100,
        }
      : {}),
    armor: { ...def.armor, maxDurability: def.armor.durability },
    frame: {
      integrity: def.frameIntegrity,
      maxIntegrity: def.frameIntegrity,
      state: 'Operational',
    },
    dir: 'S',
    speed: def.speed,
    damage: def.damage,
    damageType: def.damageType,
    stun: 0,
    hurt: 0,
    t: Math.random() * 5,
    state: 'idle',
    stateTimer: 0,
    attackCd: 1.2,
    tellRadius: def.tellRadius ?? 26,
    isFlying: Boolean(def.isFlying),
    emissiveColor: def.emissiveColor || '#ffd27d',
    faction: def.faction || 'hostile',
    hitsLanded: 0,
    vx: 0,
    vy: 0,
    prevX: x,
    prevY: y,
    knockbackVx: 0,
    knockbackVy: 0,
    currentMu: 0,
    lastInertiaOutcome: 'none',
    lastInertiaOutcomeTimer: 0,
    visionRadiusTiles:
      overrides?.visionRadiusTiles ?? state.enemyBaseLight ?? def.visionRadiusTiles ?? 5,
    healCharges: overrides?.healCharges ?? (type === 'orc_scout' ? 1 : 0),
    healLockoutTimer: 0,
    isChannelingHeal: false,
    recentDamageTimer: 0,
    lastTrackedDefenseTotal:
      def.frameIntegrity + def.armor.durability + def.shields.capacity,
    ...overrides,
    name: overrides?.name || def.name,
  };

  applyEnemyLoadoutAtSpawn(entity);

  const inertiaProf = resolveEnemyInertiaProfile(entity);
  entity.baseWeight = inertiaProf.baseWeight;
  entity.stability = inertiaProf.stability;
  entity.effectiveWeight = inertiaProf.baseWeight;

  state.enemies.push(entity);
  return entity;
}

/**
 * Transitions a multi-bar boss (e.g. Sir Bedivere) from Bar 1 to Bar 2 upon Bar 1 depletion,
 * casting aside their physical shield (`-10 WT` Heater / `-18 WT` Aegis Scutum), restoring 2H stance,
 * and escalating movement/attack tempo to `1.40×`.
 */
function clearBossPhaseShieldDrop(e: EnemyEntity, state: OrionState): void {
  const dropWeightKg =
    e.type === 'bedivere_knight'
      ? (BEDIVERE_TIER_PROFILES[e.bossTier || 'norm']?.dropWeightKg ?? 10)
      : 0;
  if (e.type === 'bedivere_knight') {
    e.bossShieldDropped = true;
    if (e.equipmentLoadout) {
      e.equipmentLoadout = {
        ...e.equipmentLoadout,
        sideWeaponId: null,
      };
    }
    e.shields.physicalGuardValue = 0;
    if (typeof e.baseWeight === 'number' && dropWeightKg > 0) {
      e.baseWeight = Math.max(20, e.baseWeight - dropWeightKg);
      e.effectiveWeight = Math.max(20, (e.effectiveWeight ?? e.baseWeight) - dropWeightKg);
    }
    triggerBossPhase2Transition(
      state,
      e,
      e.bossTier === 'hard' ? '#38bdf8' : '#67e8f9',
      'PHASE II — SHIELD CAST ASIDE!',
      50
    );
    return;
  }
  triggerBossPhase2Transition(state, e, '#f87171', 'PHASE II!', Math.max(e.speed, 44));
}

/** Canonical named & alpha boss enemy types subject to one-time boss-drop rules. */
const NAMED_BOSS_ENEMY_TYPES = new Set<string>([
  'bedivere_knight',
  'percival_knight',
  'tristan_knight',
  'bors_knight',
  'lady_of_the_lake',
  'bog_wurm_queen',
  'bog_wurm_hivelord',
]);

/**
 * Returns `true` when an enemy entity is a boss encounter (Fog boss, dungeon guardian, relic boss,
 * or named/alpha boss type) whose unique boss drops are restricted to a single lifetime claim.
 */
export function isBossEnemy(e: EnemyEntity): boolean {
  return Boolean(
    e.isFogBoss ||
      e.isDungeonGuardian ||
      e.spawnKey?.startsWith('relic_boss:') ||
      NAMED_BOSS_ENEMY_TYPES.has(e.type)
  );
}

/**
 * Resolves the permanent `state.flags` key recording whether a boss's one-time boss drops have been claimed.
 */
export function getBossDropClaimKey(e: EnemyEntity, roomCoord: string): string {
  if (e.spawnKey?.startsWith('relic_boss:')) {
    return `boss_drop_claimed:${e.spawnKey}`;
  }
  if (e.type === 'lady_of_the_lake') {
    return 'boss_drop_claimed:lady_of_the_lake';
  }
  if (e.isFogBoss) {
    return `boss_drop_claimed:fog_boss:${e.type}:${roomCoord}`;
  }
  if (NAMED_BOSS_ENEMY_TYPES.has(e.type)) {
    return `boss_drop_claimed:${e.type}:${roomCoord}`;
  }
  return `boss_drop_claimed:${e.spawnKey || `${roomCoord}:${e.type}`}`;
}

/**
 * Returns `true` if a boss encounter's one-time boss drops have already been awarded in `state.flags`.
 */
export function hasBossDropBeenClaimed(
  state: OrionState,
  e: EnemyEntity,
  roomCoord: string
): boolean {
  const flags = state.flags || {};
  if (flags[getBossDropClaimKey(e, roomCoord)]) {
    return true;
  }
  if (e.spawnKey?.startsWith('relic_boss:')) {
    const relicFlag = e.spawnKey.replace('relic_boss:', '');
    if (flags[relicFlag]) return true;
  }
  if (e.type === 'lady_of_the_lake' && flags.lady_of_the_lake_defeated) {
    return true;
  }
  return false;
}

// [ORION-ANCHOR: ENTITY-SPAWN-ROOM]
/**
 * Populates `state.enemies` and `state.picks` from the ASCII tokens in `rooms[state.room]` when entering a room. Mutates `state: OrionState`.
 */
export function spawnRoomEnemies(
  rooms: Record<string, string[]>,
  state: OrionState
): void {
  if (isChunkedExpanseRoom(state.room)) {
    state.lockedTargetId = null;
    updateChunkedRoomStreaming(rooms, state, true);
    return;
  }

  state.enemies = [];
  state.lockedTargetId = null;
  const room = rooms[state.room];
  if (!room) return;

  const repeatableBogRooms = new Set([
    '0,-1',
    '0,-2',
    '1,0',
    '2,0',
    '3,0',
    '3,-1',
    'bedivere_instance',
  ]);
  const isRepeatableBog = repeatableBogRooms.has(state.room);
  const canonicalRoomKey = getCanonicalRoomPersistenceKey(state, state.room);
  if (
    !isRepeatableBog &&
    (state.clearedRooms[state.room] || state.clearedRooms[canonicalRoomKey])
  ) {
    return;
  }

  const meta = ORION_ROOM_METADATA[state.room];
  const spawnCountsByChar: Record<string, number> = {};
  const spawnCountsByType: Record<string, number> = {};
  const bedivereTier =
    state.room === 'bedivere_instance'
      ? String(state.dungeonProgress?.['bedivere_instance']?.activeTier || 'norm')
      : 'norm';

  for (let y = 0; y < room.length; y++) {
    for (let x = 0; x < room[y].length; x++) {
      const char = room[y][x];
      // Overworld Bedivere Clearing ('1,-1') spawns Sir Bedivere strictly on '@' trigger confirmation
      if (state.room === '1,-1' && char === 'K') continue;
      // Bedivere Instance spawns secondary Sir Bedivere at row 17 strictly on Hell tier (2x Lv 20)
      if (state.room === 'bedivere_instance' && char === 'K' && y === 17 && bedivereTier !== 'hell') {
        continue;
      }
      const charOccurrence = spawnCountsByChar[char] || 0;
      const type = resolveRoomEnemyTypeAtChar(
        char,
        {
          room: state.room,
          mapId: meta?.mapId || state.mapId,
          areaId: meta?.areaId || state.areaId,
          biomeId: meta?.biomeId || state.biomeId,
          roomEnemySpawnTypes: meta?.enemySpawnTypes,
        },
        charOccurrence
      );
      if (!type) continue;
      spawnCountsByChar[char] = charOccurrence + 1;

      const def = getEnemyDefinition(type);
      if (!def) continue;

      if (
        def.shouldSkipSpawn?.(state) ||
        state.flags?.[`grail_knight_defeated:${type}`]
      ) {
        continue;
      }

      const RELIC_BOSS_BY_ROOM: Record<
        string,
        { flag: string; title: string; color: string; hpMult: number; dmgMult: number }
      > = {
        '-1,2': {
          flag: 'bog_relic_boss_1',
          title: 'Sir Percival & Reliquary Wurm (Relic Guardian I)',
          color: '#f59e0b',
          hpMult: 1.35,
          dmgMult: 1.15,
        },
        '1,2': {
          flag: 'bog_relic_boss_2',
          title: 'Sir Tristan & Chapel Warden (Relic Guardian II)',
          color: '#38bdf8',
          hpMult: 1.35,
          dmgMult: 1.15,
        },
        '2,-2': {
          flag: 'bog_relic_boss_3',
          title: 'Sir Bors & Mire Chieftain (Relic Guardian III)',
          color: '#a855f7',
          hpMult: 1.4,
          dmgMult: 1.2,
        },
      };
      const relicBossSpec = char === 'K' ? RELIC_BOSS_BY_ROOM[state.room] : undefined;

      const enemySpawnKey = relicBossSpec
        ? `relic_boss:${relicBossSpec.flag}`
        : `${canonicalRoomKey}:enemy:${x},${y}`;
      if (!isRepeatableBog && state.clearedRooms[enemySpawnKey]) {
        continue;
      }

      const px = x * TILE_SIZE + 8;
      const py = y * TILE_SIZE + 8;
      const countOfType = spawnCountsByType[type] || 0;
      spawnCountsByType[type] = countOfType + 1;

      const customOverrides = def.customSpawnSetup?.(state, px, py, countOfType);
      const spawned = spawnEnemyByType(state, type, px, py, {
        ...customOverrides,
        ...(relicBossSpec
          ? {
              name: relicBossSpec.title,
              emissiveColor: relicBossSpec.color,
              isDungeonGuardian: true,
            }
          : {}),
        spawnKey: enemySpawnKey,
      });

      if (spawned && state.room === 'bedivere_instance' && char === 'K') {
        const resolvedTier: BedivereTierId =
          bedivereTier === 'discover' ||
          bedivereTier === 'hard' ||
          bedivereTier === 'hell'
            ? bedivereTier
            : 'norm';
        spawned.isDungeonGuardian = true;
        applyBedivereTierProfile(spawned, resolvedTier);
      }

      if (spawned && relicBossSpec) {
        spawned.shields.maxCapacity = Math.round(
          spawned.shields.maxCapacity * relicBossSpec.hpMult
        );
        spawned.shields.capacity = spawned.shields.maxCapacity;
        spawned.armor.maxDurability = Math.round(
          spawned.armor.maxDurability * relicBossSpec.hpMult
        );
        spawned.armor.durability = spawned.armor.maxDurability;
        spawned.frame.maxIntegrity = Math.round(
          spawned.frame.maxIntegrity * relicBossSpec.hpMult
        );
        spawned.frame.integrity = spawned.frame.maxIntegrity;
        spawned.damage = Math.round(spawned.damage * relicBossSpec.dmgMult);
      }

      // Scale Multi-Floor Dungeon & Descent enemies by isolated per-dungeon Depth & Floor
      const dngCell = parseBogDungeonRoomCoord(state.room);
      if (spawned && dngCell) {
        const depthTier = getDungeonCurrentDepth(state, dngCell.dungeonId);
        const floorNum = dngCell.floor;
        const isBossRoom = Boolean(dngCell.isBossRoom);
        const hpScale =
          (1 + (depthTier - 1) * 0.35 + (floorNum - 1) * 0.15) *
          (isBossRoom && char === 'K' ? 1.25 : 1.0);
        const dmgScale = 1 + (depthTier - 1) * 0.22 + (floorNum - 1) * 0.1;
        spawned.shields.maxCapacity = Math.round(spawned.shields.maxCapacity * hpScale);
        spawned.shields.capacity = spawned.shields.maxCapacity;
        spawned.armor.maxDurability = Math.round(spawned.armor.maxDurability * hpScale);
        spawned.armor.durability = spawned.armor.maxDurability;
        spawned.frame.maxIntegrity = Math.round(spawned.frame.maxIntegrity * hpScale);
        spawned.frame.integrity = spawned.frame.maxIntegrity;
        spawned.damage = Math.round(spawned.damage * dmgScale);
        if (isBossRoom && char === 'K') {
          spawned.isDungeonGuardian = true;
          const depthLabel = dngCell.mode === 'descent' ? ` (Depth ${depthTier})` : '';
          if (dngCell.coord === 'dng_f4_r3') {
            spawned.name = `B4F Key-Warden Guardian${depthLabel}`;
          } else if (dngCell.isFinalRoom) {
            spawned.name = `Abyssal Core Sovereign${depthLabel}`;
          } else {
            spawned.name = `B${floorNum}F Floor Warden${depthLabel}`;
          }
        }
      }

      if (def.companionSpawnType) {
        // Safe: short-circuited by `def.companionSpawnChar &&` before the `.some()` callback
        const hasExplicitCompanion =
          def.companionSpawnChar && room.some((r) => r.includes(def.companionSpawnChar!));
        const companionSpawnKey = `${enemySpawnKey}:companion`;
        if (!hasExplicitCompanion && !state.clearedRooms[companionSpawnKey]) {
          const maxRoomX = (room[0]?.length || 10) * TILE_SIZE - 20;
          spawnEnemyByType(
            state,
            def.companionSpawnType,
            Math.min(maxRoomX, px + 18),
            Math.max(20, py - 12),
            { spawnKey: companionSpawnKey }
          );
        }
      }
    }
  }

  const camelotKnightTypes = new Set(
    state.enemies.filter((e) => e.faction === 'camelot').map((e) => e.type)
  );
  if (camelotKnightTypes.size >= 3) {
    state.flags = state.flags || {};
    state.flags.knights_pulled_together = true;
  }
}

/**
 * Cancels an active stationary enemy Mend Flask channel when struck by any player attack,
 * restoring `0` HP, applying brief punish stagger (`0.35s`), and starting a `3.5s` lockout cooldown.
 */
export function interruptEnemyHealChannel(
  state: OrionState,
  e: EnemyEntity,
  ctx?: OrionCombatContext
): boolean {
  if (!e.isChannelingHeal) return false;
  e.isChannelingHeal = false;
  e.activeManeuverId = undefined;
  e.tacticalTellColor = undefined;
  e.state = 'recovery';
  e.stateTimer = 0.45;
  e.stateMaxTimer = 0.45;
  e.stun = Math.max(e.stun || 0, 0.35);
  e.healLockoutTimer = Math.max(e.healLockoutTimer || 0, 3.5);
  e.recentDamageTimer = Math.max(e.recentDamageTimer || 0, 2.5);
  e.flashColor = '#4ade80';
  e.flashTimer = 0.22;
  e.flashMaxTimer = 0.22;
  e.flashKind = 'stagger';
  soundSystem.playHit();
  if (ctx?.spawnParticles) {
    ctx.spawnParticles(e.x, e.y, e.z + 10, 10, '#4ade80', 'BROKEN');
  } else {
    for (let p = 0; p < 8; p++) {
      const ang = (Math.PI * 2 * p) / 8;
      state.particles.push({
        x: e.x,
        y: e.y,
        z: e.z + 9,
        vx: Math.cos(ang) * 34,
        vy: Math.sin(ang) * 34,
        vz: 16,
        life: 0.32,
        maxLife: 0.32,
        color: '#4ade80',
        size: 2.5,
        fade: true,
      });
    }
  }
  return true;
}

/** Number of escalating waves per Border Town Orc Raid set (Wave 5 is always a Boss Wave). */
export const BORDER_TOWN_WAVES_PER_SET = 5;

/** Tactical intermission duration in seconds between cleared raid waves (and before starting a continued set). */
export const BORDER_TOWN_WAVE_INTERMISSION_SEC = 15;

/** Current phase of an active Border Town (`4,0`) Orc Raid. */
export type BorderTownRaidPhase = 'combat' | 'intermission' | 'decision';

/** Immediate reward bundle banked upon clearing a Border Town raid wave (plus Set-Clear Bonus on Wave 5). */
export interface BorderTownRaidWaveReward {
  scrap: number;
  setBonusScrap: number;
  items: Array<{ itemId: string; quantity: number; label: string }>;
}

/** Single raider spawn entry for a Border Town raid wave. */
export interface BorderTownRaidWaveSpawn {
  type: 'orc_scout' | 'orc_warrior';
  tx: number;
  ty: number;
  isBoss?: boolean;
  bossName?: string;
}

/** Complete wave blueprint (composition, difficulty multipliers, boss flag, and rewards) for Set `S`, Wave `W`. */
export interface BorderTownRaidWaveSpec {
  setNumber: number;
  waveNumber: number;
  isBossWave: boolean;
  statMultiplier: number;
  damageMultiplier: number;
  bossName?: string;
  spawns: BorderTownRaidWaveSpawn[];
  reward: BorderTownRaidWaveReward;
}

const BORDER_TOWN_WAVE_SPAWN_SLOTS: ReadonlyArray<{ tx: number; ty: number }> = [
  { tx: 19, ty: 2 },
  { tx: 20, ty: 3 },
  { tx: 2, ty: 14 },
  { tx: 37, ty: 14 },
  { tx: 5, ty: 2 },
  { tx: 3, ty: 15 },
  { tx: 36, ty: 15 },
  { tx: 20, ty: 2 },
];

const BORDER_TOWN_RAID_BOSS_TITLES: ReadonlyArray<string> = [
  'IRON TARKHAN VANGUARD',
  'SIEGEBREAKER WARLORD',
  'DREAD BANNER CHIEFTAIN',
  'ASHEN HORDE EXECUTOR',
];

/**
 * Computes escalating Scrap and supply flask rewards for Border Town raid Set `setNumber`, Wave `waveNumber` (`1..5`).
 */
export function getBorderTownRaidWaveReward(
  setNumber: number,
  waveNumber: number
): BorderTownRaidWaveReward {
  const safeSet = Math.max(1, Math.floor(setNumber || 1));
  const safeWave = Math.max(1, Math.min(BORDER_TOWN_WAVES_PER_SET, Math.floor(waveNumber || 1)));
  const baseWaveScrapByWave = [45, 65, 90, 120, 160];
  const setRewardScale = 1 + (safeSet - 1) * 0.45;
  const scrap = Math.round(baseWaveScrapByWave[safeWave - 1] * setRewardScale);
  const isBossWave = safeWave === BORDER_TOWN_WAVES_PER_SET;
  const setBonusScrap = isBossWave ? 150 * safeSet : 0;

  const items: Array<{ itemId: string; quantity: number; label: string }> = [];
  if (safeWave === 1) {
    items.push({ itemId: 'demantoid_flask', quantity: 1, label: 'Demantoid Repair Flask' });
  } else if (safeWave === 2) {
    items.push({ itemId: 'titanite_flask', quantity: 1, label: 'Titanite Bastion Phial' });
  } else if (safeWave === 3) {
    items.push({ itemId: 'demantoid_flask', quantity: 1, label: 'Demantoid Repair Flask' });
    items.push({ itemId: 'spinel_flask', quantity: 1, label: 'Spinel Fury Flask' });
  } else if (safeWave === 4) {
    items.push({ itemId: 'titanite_flask', quantity: 1, label: 'Titanite Bastion Phial' });
    items.push({ itemId: 'kyanite_flask', quantity: 1, label: 'Kyanite Arc Condensate' });
  } else {
    const bossTonicQty = Math.min(3, safeSet);
    items.push({
      itemId: 'demantoid_flask',
      quantity: bossTonicQty,
      label: 'Demantoid Repair Flask',
    });
    items.push({
      itemId: 'titanite_flask',
      quantity: bossTonicQty,
      label: 'Titanite Bastion Phial',
    });
    items.push({ itemId: 'rubellite_flask', quantity: 1, label: 'Rubellite Ether Tonic' });
    if (safeSet >= 2) {
      items.push({ itemId: 'carnelian_flask', quantity: 1, label: 'Carnelian Siege Draught' });
    }
  }

  return { scrap, setBonusScrap, items };
}

/**
 * Resolves enemy composition, difficulty multipliers, boss identity, and rewards for Border Town raid Set `setNumber`, Wave `waveNumber`.
 */
export function getBorderTownRaidWaveSpec(
  setNumber: number,
  waveNumber: number
): BorderTownRaidWaveSpec {
  const safeSet = Math.max(1, Math.floor(setNumber || 1));
  const safeWave = Math.max(1, Math.min(BORDER_TOWN_WAVES_PER_SET, Math.floor(waveNumber || 1)));
  const isBossWave = safeWave === BORDER_TOWN_WAVES_PER_SET;

  const waveStatFactors = [1.0, 1.12, 1.26, 1.42, 1.55];
  const setStatFactor = 1 + (safeSet - 1) * 0.3;
  const statMultiplier = Number((waveStatFactors[safeWave - 1] * setStatFactor).toFixed(2));
  const damageMultiplier = Number(
    ((1 + (safeWave - 1) * 0.09) * (1 + (safeSet - 1) * 0.22)).toFixed(2)
  );

  const spawns: BorderTownRaidWaveSpawn[] = [];
  let bossName: string | undefined;

  if (isBossWave) {
    const baseTitle =
      BORDER_TOWN_RAID_BOSS_TITLES[(safeSet - 1) % BORDER_TOWN_RAID_BOSS_TITLES.length];
    bossName = safeSet > BORDER_TOWN_RAID_BOSS_TITLES.length ? `${baseTitle} MK-${safeSet}` : baseTitle;
    spawns.push({
      type: 'orc_warrior',
      tx: 19,
      ty: 2,
      isBoss: true,
      bossName,
    });
    const escortTypes: Array<'orc_scout' | 'orc_warrior'> =
      safeSet >= 2
        ? ['orc_warrior', 'orc_warrior', 'orc_scout', 'orc_warrior']
        : ['orc_scout', 'orc_warrior', 'orc_scout', 'orc_warrior'];
    for (let idx = 0; idx < escortTypes.length; idx++) {
      const slot = BORDER_TOWN_WAVE_SPAWN_SLOTS[idx + 1];
      spawns.push({ type: escortTypes[idx], tx: slot.tx, ty: slot.ty });
    }
  } else {
    const waveCompositions: Record<number, Array<'orc_scout' | 'orc_warrior'>> = {
      1: ['orc_scout', 'orc_warrior', 'orc_scout', 'orc_scout'],
      2: ['orc_scout', 'orc_warrior', 'orc_scout', 'orc_warrior', 'orc_scout'],
      3: ['orc_scout', 'orc_warrior', 'orc_scout', 'orc_warrior', 'orc_scout', 'orc_warrior'],
      4: [
        'orc_warrior',
        'orc_warrior',
        'orc_scout',
        'orc_warrior',
        'orc_scout',
        'orc_warrior',
        'orc_scout',
      ],
    };
    const types = waveCompositions[safeWave] || waveCompositions[1];
    for (let idx = 0; idx < types.length; idx++) {
      const slot = BORDER_TOWN_WAVE_SPAWN_SLOTS[idx % BORDER_TOWN_WAVE_SPAWN_SLOTS.length];
      spawns.push({ type: types[idx], tx: slot.tx, ty: slot.ty });
    }
  }

  return {
    setNumber: safeSet,
    waveNumber: safeWave,
    isBossWave,
    statMultiplier,
    damageMultiplier,
    bossName,
    spawns,
    reward: getBorderTownRaidWaveReward(safeSet, safeWave),
  };
}

/**
 * Spawns all scaled raiders (and the Wave 5 Raid Boss) for Border Town raid Set `setNumber`, Wave `waveNumber`.
 */
export function spawnBorderTownRaidWave(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext,
  setNumber: number,
  waveNumber: number
): BorderTownRaidWaveSpec {
  state.flags = state.flags || {};
  const spec = getBorderTownRaidWaveSpec(setNumber, waveNumber);

  state.flags.orc_raid_active = true;
  state.flags.border_town_raid_manual_pending = false;
  state.flags.border_town_raid_warning_notified = false;
  state.flags.border_town_raid_countdown_sec = 0;
  state.flags.border_town_raid_set = spec.setNumber;
  state.flags.border_town_raid_wave = spec.waveNumber;
  state.flags.border_town_raid_phase = 'combat';
  state.flags.border_town_raid_intermission_sec = 0;

  // Ensure no stale raid Orcs remain before populating the new wave
  state.enemies = state.enemies.filter((e) => e.faction !== 'orc');

  if (rooms['4,0']) {
    for (const spawn of spec.spawns) {
      const px = spawn.tx * TILE_SIZE + 8;
      const py = spawn.ty * TILE_SIZE + 8;
      const spawned = spawnEnemyByType(state, spawn.type, px, py);
      if (!spawned) continue;

      const bossHpMult = spawn.isBoss ? 2.4 : 1.0;
      const bossShieldMult = spawn.isBoss ? 1.5 : 1.0;
      const bossDmgMult = spawn.isBoss ? 1.35 : 1.0;

      spawned.frame.maxIntegrity = Math.round(
        spawned.frame.maxIntegrity * spec.statMultiplier * bossHpMult
      );
      spawned.frame.integrity = spawned.frame.maxIntegrity;
      spawned.armor.maxDurability = Math.round(
        spawned.armor.maxDurability * spec.statMultiplier * bossHpMult
      );
      spawned.armor.durability = spawned.armor.maxDurability;
      spawned.shields.maxCapacity = Math.round(
        spawned.shields.maxCapacity * spec.statMultiplier * bossShieldMult
      );
      spawned.shields.capacity = spawned.shields.maxCapacity;
      spawned.damage = Math.max(
        1,
        Math.round(spawned.damage * spec.damageMultiplier * bossDmgMult)
      );

      if (spawn.isBoss) {
        spawned.isBoss = true;
        spawned.name = spawn.bossName || 'IRON TARKHAN VANGUARD';
        spawned.state = 'patrol';
      }
    }
  }

  soundSystem.playSelect();
  if (spec.isBossWave) {
    ctx.say(
      `SET ${spec.setNumber} · BOSS WAVE 5/5 — ${spec.bossName} BREACHES THE NORTH GATE!`
    );
  } else {
    ctx.say(
      `SET ${spec.setNumber} · WAVE ${spec.waveNumber}/${BORDER_TOWN_WAVES_PER_SET} — ${spec.spawns.length} NOVARIN RAIDERS ASSAULT BORDER TOWN!`
    );
  }
  notifyOrionStateChange();
  return spec;
}

/**
 * Opens the Wave 5 completion decision modal offering to continue into Set `setNumber + 1` or end the raid in victory.
 */
export function openBorderTownRaidDecisionModal(
  state: OrionState,
  setNumber: number,
  lastReward?: BorderTownRaidWaveReward
): void {
  state.flags = state.flags || {};
  state.flags.border_town_raid_phase = 'decision';
  const nextSet = Math.max(2, Math.floor(setNumber || 1) + 1);
  const nextSetBonus = 150 * nextSet;
  const totalWaves = Number(state.flags.border_town_raid_waves_cleared || setNumber * BORDER_TOWN_WAVES_PER_SET);
  const totalScrap = Number(state.flags.border_town_raid_total_scrap || 0);
  const bonusNote = lastReward
    ? `Banked +${lastReward.scrap} Scrap + ${lastReward.setBonusScrap} Set-Clear Bonus & supply flasks.`
    : `All wave loot and Set ${setNumber} Clear Bonus have been banked.`;

  state.contextMenu = {
    title: `RAID SET ${setNumber} CLEARED`,
    speakerRole: `Waves Cleared: ${totalWaves} · Total Scrap: ${totalScrap}`,
    dialogueText: `${bonusNote}\nAll earned loot stays yours even if you fall. Press on into Set ${nextSet} for tougher raiders and richer bonuses, or end the raid now to relight Border Town.`,
    accentColor: '#f59e0b',
    targetType: 'raid_decision',
    selectedIndex: 0,
    options: [
      {
        id: 'raid_continue_next_set',
        label: `Continue to Set ${nextSet} (Harder Waves · +${nextSetBonus} Set Bonus)`,
      },
      {
        id: 'raid_end_victory',
        label: 'End Raid & Relight Border Town',
      },
    ],
  };
}

/**
 * Banks the cleared wave's rewards immediately, then starts a 15-second intermission (Waves 1–4)
 * or awards the Set-Clear Bonus and prompts Continue / End Raid (Wave 5).
 */
export function handleBorderTownRaidWaveCleared(
  _rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext
): void {
  state.flags = state.flags || {};
  if (!state.flags.orc_raid_active) return;

  const currentSet = Math.max(1, Number(state.flags.border_town_raid_set || 1));
  const currentWave = Math.max(
    1,
    Math.min(BORDER_TOWN_WAVES_PER_SET, Number(state.flags.border_town_raid_wave || 1))
  );
  const reward = getBorderTownRaidWaveReward(currentSet, currentWave);
  const totalWaveScrap = reward.scrap + reward.setBonusScrap;

  state.salvageScrap = (state.salvageScrap || 0) + totalWaveScrap;
  for (const item of reward.items) {
    addOrionInventoryItem(state, item.itemId, item.quantity);
  }
  state.flags.border_town_raid_waves_cleared =
    Number(state.flags.border_town_raid_waves_cleared || 0) + 1;
  state.flags.border_town_raid_total_scrap =
    Number(state.flags.border_town_raid_total_scrap || 0) + totalWaveScrap;

  const itemSummary = reward.items
    .map((it) => `${it.quantity}x ${it.label}`)
    .join(', ');

  soundSystem.playPowerup();

  if (currentWave < BORDER_TOWN_WAVES_PER_SET) {
    state.flags.border_town_raid_wave = currentWave + 1;
    state.flags.border_town_raid_phase = 'intermission';
    state.flags.border_town_raid_intermission_sec = BORDER_TOWN_WAVE_INTERMISSION_SEC;
    ctx.say(
      `WAVE ${currentWave}/${BORDER_TOWN_WAVES_PER_SET} CLEARED! +${reward.scrap} SCRAP${itemSummary ? ` & ${itemSummary}` : ''} · NEXT WAVE IN ${BORDER_TOWN_WAVE_INTERMISSION_SEC}S (NO CAMPFIRE REST).`
    );
    notifyOrionStateChange();
    return;
  }

  // Wave 5 boss wave cleared: award Set-Clear Bonus and open Continue / End Raid choice modal
  openBorderTownRaidDecisionModal(state, currentSet, reward);
  ctx.say(
    `BOSS WAVE 5/5 CLEARED! +${totalWaveScrap} SCRAP (INCL. +${reward.setBonusScrap} SET BONUS) — CHOOSE TO CONTINUE OR END RAID!`
  );
  notifyOrionStateChange();
}

/**
 * Continues an active Border Town raid into the next 5-wave set after clearing Wave 5, beginning a 15-second intermission.
 */
export function continueBorderTownRaidNextSet(
  state: OrionState,
  ctx: OrionCombatContext
): boolean {
  state.flags = state.flags || {};
  if (!state.flags.orc_raid_active) return false;

  const nextSet = Math.max(1, Number(state.flags.border_town_raid_set || 1)) + 1;
  state.flags.border_town_raid_set = nextSet;
  state.flags.border_town_raid_wave = 1;
  state.flags.border_town_raid_phase = 'intermission';
  state.flags.border_town_raid_intermission_sec = BORDER_TOWN_WAVE_INTERMISSION_SEC;
  state.contextMenu = null;

  soundSystem.playSelect();
  ctx.say(
    `SET ${nextSet} ENGAGED! ${BORDER_TOWN_WAVE_INTERMISSION_SEC}S TO PREPARE — USE TONICS & LET SHIELDS RECHARGE.`
  );
  notifyOrionStateChange();
  return true;
}

/**
 * Concludes an active Border Town raid in victory, restores town calm, resets the peaceful countdown, and relights the amber Town Torches.
 */
export function concludeBorderTownRaidVictory(
  state: OrionState,
  ctx: OrionCombatContext
): boolean {
  state.flags = state.flags || {};
  const completedSets = Math.max(1, Number(state.flags.border_town_raid_set || 1));

  state.flags.orc_raid_active = false;
  state.flags.border_town_raid_manual_pending = false;
  state.flags.border_town_raid_victory = true;
  state.flags.border_town_raid_countdown_sec = BORDER_TOWN_RAID_INTERVAL_SEC;
  state.flags.border_town_raid_warning_notified = false;
  delete state.flags.border_town_raid_set;
  delete state.flags.border_town_raid_wave;
  delete state.flags.border_town_raid_phase;
  delete state.flags.border_town_raid_intermission_sec;
  state.contextMenu = null;

  state.enemies = state.enemies.filter((rem) => rem.faction !== 'orc');

  const survivors = Math.max(
    1,
    state.enemies.filter((rem) => rem.faction === 'npc').length
  );
  const trustGain =
    (state.flags.bedivere_ring_choice === 'taken' ? 1 : survivors) + (completedSets - 1);
  state.flags.town_trust = Number(state.flags.town_trust || 0) + trustGain;
  for (const rem of state.enemies) {
    if (
      rem.type === 'town_npc' &&
      (!rem.isLoyalist || state.flags.bedivere_ring_choice !== 'taken') &&
      !rem.provokedByPlayer
    ) {
      rem.npcDisposition = 'calm';
      rem.faction = 'npc';
    }
  }
  syncPostTutorialFrameLevel(state, ctx);
  syncStateGates(state);
  soundSystem.playPowerup();
  ctx.say(
    `ORC SIEGE REPELLED (${completedSets} SET${completedSets > 1 ? 'S' : ''} CLEARED)! BORDER TOWN TORCHES RELIGHT IN WARM AMBER!`
  );
  notifyOrionStateChange();
  return true;
}

/**
 * Cleanly aborts an active Border Town raid when the pilot falls in combat:
 * preserves all already-earned wave loot, clears remaining raiders, calms town NPCs,
 * resets the peaceful countdown, and automatically relights Border Town's amber Town Torches.
 */
export function abortBorderTownRaidOnDefeat(state: OrionState): boolean {
  state.flags = state.flags || {};
  const wasRaidActive = Boolean(state.flags.orc_raid_active);

  state.flags.orc_raid_active = false;
  state.flags.border_town_raid_manual_pending = false;
  state.flags.border_town_raid_countdown_sec = BORDER_TOWN_RAID_INTERVAL_SEC;
  state.flags.border_town_raid_warning_notified = false;
  delete state.flags.border_town_raid_set;
  delete state.flags.border_town_raid_wave;
  delete state.flags.border_town_raid_phase;
  delete state.flags.border_town_raid_intermission_sec;

  if (state.contextMenu?.targetType === 'raid_decision') {
    state.contextMenu = null;
  }

  if (Array.isArray(state.enemies)) {
    state.enemies = state.enemies.filter((rem) => rem.faction !== 'orc');
    for (const rem of state.enemies) {
      if (
        rem.type === 'town_npc' &&
        (!rem.isLoyalist || state.flags.bedivere_ring_choice !== 'taken') &&
        !rem.provokedByPlayer
      ) {
        rem.npcDisposition = 'calm';
        rem.faction = 'npc';
      }
    }
  }

  return wasRaidActive;
}

/**
 * Returns `true` when Border Town guards and Quartermaster Garrick are authorized to trigger a manual Orc Raid
 * (unlocked after winning at least one Border Town raid, or after defeating Mire Chieftain Gorgath).
 */
export function canTriggerManualBorderTownRaid(state: OrionState): boolean {
  return Boolean(state.flags?.border_town_raid_victory || state.flags?.bog_relic_boss_3);
}

/**
 * Manually triggers a Border Town Orc Raid via Quartermaster Garrick, Border Town Guard, or Wounded Scout Hale.
 * Immediately extinguishes the amber Town Torches with a 5-second warning countdown before Set 1, Wave 1 breaches.
 */
export function triggerManualBorderTownRaid(
  state: OrionState,
  ctx: OrionCombatContext
): boolean {
  state.flags = state.flags || {};
  if (state.room !== '4,0') return false;
  if (!canTriggerManualBorderTownRaid(state)) {
    soundSystem.playMenuBeep();
    ctx.say('REPEL AT LEAST ONE BORDER TOWN RAID BEFORE CALLING OUT THE WATCH HORN.');
    notifyOrionStateChange();
    return false;
  }
  if (state.flags.orc_raid_active || state.flags.border_town_raid_manual_pending) {
    soundSystem.playMenuBeep();
    ctx.say('THE WATCH HORN IS ALREADY SOUNDING — PREPARE FOR THE RAID!');
    notifyOrionStateChange();
    return false;
  }

  state.flags.border_town_raid_manual_pending = true;
  state.flags.border_town_raid_countdown_sec = BORDER_TOWN_MANUAL_RAID_WARNING_SEC;
  state.flags.border_town_raid_warning_notified = true;
  state.contextMenu = null;

  soundSystem.playMenuBeep();
  ctx.say(
    `WATCH HORN SOUNDED — TOWN TORCHES SNUFF OUT! ORC RAIDERS BREACH IN ${BORDER_TOWN_MANUAL_RAID_WARNING_SEC} SECONDS!`
  );
  notifyOrionStateChange();
  return true;
}

/**
 * Advances the periodic Border Town (`4,0`) Orc Raid countdown, manual 5-second watch-horn lead-in,
 * and active 5-wave raid intermission timers while in town.
 * Automatic raids stop permanently once manual raids are unlocked (`border_town_raid_victory`
 * or `bog_relic_boss_3`), while manual raids triggered through guards/quartermaster still run
 * their 5-second lead-in cleanly.
 */
export function updateBorderTownRaidCycle(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): void {
  if (state.room !== '4,0' || dt <= 0) return;
  if (!state.flags) state.flags = {};

  if (state.flags.orc_raid_active) {
    const phase = (state.flags.border_town_raid_phase as BorderTownRaidPhase) || 'combat';
    const currentSet = Math.max(1, Number(state.flags.border_town_raid_set || 1));
    const currentWave = Math.max(
      1,
      Math.min(BORDER_TOWN_WAVES_PER_SET, Number(state.flags.border_town_raid_wave || 1))
    );

    if (phase === 'intermission') {
      const prevTimer = Number(state.flags.border_town_raid_intermission_sec ?? BORDER_TOWN_WAVE_INTERMISSION_SEC);
      const nextTimer = Math.max(0, prevTimer - dt);
      state.flags.border_town_raid_intermission_sec = nextTimer;
      if (nextTimer <= 0) {
        spawnBorderTownRaidWave(rooms, state, ctx, currentSet, currentWave);
      }
      return;
    }

    if (phase === 'decision') {
      if (!state.contextMenu || state.contextMenu.targetType !== 'raid_decision') {
        openBorderTownRaidDecisionModal(state, currentSet);
        notifyOrionStateChange();
      }
      return;
    }

    // Combat phase safety net: if active raid combat has zero Orcs left (e.g., environmental defeat), advance cleanly
    const remainingOrcs = state.enemies.filter((e) => e.faction === 'orc').length;
    if (remainingOrcs === 0) {
      handleBorderTownRaidWaveCleared(rooms, state, ctx);
    }
    return;
  }

  const isManualPending = Boolean(state.flags.border_town_raid_manual_pending);

  // Once manual raids are unlocked (first victory or Gorgath defeat), automatic raids stop permanently
  if (!isManualPending && isBorderTownAutoRaidDisabled(state)) {
    state.flags.border_town_raid_countdown_sec = BORDER_TOWN_RAID_INTERVAL_SEC;
    state.flags.border_town_raid_warning_notified = false;
    return;
  }

  const rawPrev = state.flags.border_town_raid_countdown_sec;
  const fallbackInterval = isManualPending
    ? BORDER_TOWN_MANUAL_RAID_WARNING_SEC
    : BORDER_TOWN_RAID_INTERVAL_SEC;
  const prev =
    typeof rawPrev === 'number' && Number.isFinite(rawPrev) && rawPrev >= 0
      ? rawPrev
      : fallbackInterval;

  const next = Math.max(0, prev - dt);
  state.flags.border_town_raid_countdown_sec = next;

  // Trigger the 60-second automatic pre-raid torch extinguish warning once per auto cycle
  if (
    !isManualPending &&
    next <= BORDER_TOWN_RAID_WARNING_SEC &&
    next > 0 &&
    (prev > BORDER_TOWN_RAID_WARNING_SEC || !state.flags.border_town_raid_warning_notified)
  ) {
    state.flags.border_town_raid_warning_notified = true;
    soundSystem.playMenuBeep();
    ctx.say('THE TOWN TORCHES SNUFF OUT — AN ORC RAIDING PARTY APPROACHES BORDER TOWN!');
    notifyOrionStateChange();
    return;
  }

  // Countdown reached 0: initiate Set 1, Wave 1 of the escalating 5-wave Orc Raid
  if (next <= 0) {
    state.flags.border_town_raid_manual_pending = false;
    state.flags.border_town_raid_waves_cleared = 0;
    state.flags.border_town_raid_total_scrap = 0;
    spawnBorderTownRaidWave(rooms, state, ctx, 1, 1);
  }
}

/**
 * Executes per-frame AI behavior, telegraph windups, movement, and defeat hooks for all active enemies in `state.enemies`. Mutates `state: OrionState`.
 */
export function updateEnemies(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): void {
  if (!Array.isArray(state.enemies) || !Number.isFinite(dt) || dt < 0) return;

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (!e || !e.frame || !e.armor || !e.shields) {
      state.enemies.splice(i, 1);
      continue;
    }

    // Defensive finite-coordinate & vector sanitization so an isolated bad value can never poison combat or rendering
    const fallbackX = Number.isFinite(state.x) ? state.x : 0;
    const fallbackY = Number.isFinite(state.y) ? state.y : 0;
    if (!Number.isFinite(e.x)) e.x = fallbackX;
    if (!Number.isFinite(e.y)) e.y = fallbackY;
    if (!Number.isFinite(e.z)) e.z = 0;
    if (!Number.isFinite(e.vx)) e.vx = 0;
    if (!Number.isFinite(e.vy)) e.vy = 0;
    if (!Number.isFinite(e.knockbackVx)) e.knockbackVx = 0;
    if (!Number.isFinite(e.knockbackVy)) e.knockbackVy = 0;
    if (e.attackAngle !== undefined && !Number.isFinite(e.attackAngle)) {
      e.attackAngle = Math.atan2(state.y - e.y, state.x - e.x);
      if (!Number.isFinite(e.attackAngle)) e.attackAngle = 0;
    }

    const def = getEnemyDefinition(e.type);

    // Lethal-Tick Safety Gate: if an enemy is already at 0 HP from player damage this frame,
    // skip AI/healing updates completely so no archetype can self-heal out of a killing blow.
    const alreadyDefeated = e.frame.integrity <= 0;
    if (alreadyDefeated) {
      e.comboChainPending = null;
      e.activeGuardTimer = 0;
      e.activeManeuverId = undefined;
    }

    if (!alreadyDefeated) {
      const currentDefenseTotal =
        e.frame.integrity + e.armor.durability + e.shields.capacity;
      const tookDamageSinceLastTick =
        e.hurt > 0 ||
        (typeof e.lastTrackedDefenseTotal === 'number' &&
          currentDefenseTotal < e.lastTrackedDefenseTotal - 0.01);

      if (tookDamageSinceLastTick) {
        e.recentDamageTimer = Math.max(e.recentDamageTimer || 0, 2.5);
        if (e.isChannelingHeal) {
          interruptEnemyHealChannel(state, e, ctx);
        }
      }

      if (e.hurt > 0) e.hurt -= dt;
      if ((e.healLockoutTimer || 0) > 0) {
        e.healLockoutTimer = Math.max(0, (e.healLockoutTimer || 0) - dt);
      }
      if ((e.recentDamageTimer || 0) > 0) {
        e.recentDamageTimer = Math.max(0, (e.recentDamageTimer || 0) - dt);
      }
      if ((e.lastInertiaOutcomeTimer || 0) > 0) {
        e.lastInertiaOutcomeTimer = Math.max(0, (e.lastInertiaOutcomeTimer || 0) - dt);
      }
      if ((e.petrifyImmunityTimer || 0) > 0) {
        e.petrifyImmunityTimer = Math.max(0, (e.petrifyImmunityTimer || 0) - dt);
      }
      if ((e.petrifiedTimer || 0) > 0) {
        const prevPet = e.petrifiedTimer || 0;
        e.petrifiedTimer = Math.max(0, prevPet - dt);
        e.stun = Math.max(e.stun, e.petrifiedTimer);
        e.knockbackVx = 0;
        e.knockbackVy = 0;
        e.comboChainPending = null;
        e.activeGuardTimer = 0;
        if (prevPet > 0 && e.petrifiedTimer <= 0) {
          // Stone-Hardened immunity for 8.0s after thawing from Gorgon's Gaze
          e.petrifyImmunityTimer = 8.0;
        }
      }
      if ((e.blindedTimer || 0) > 0) {
        e.blindedTimer = Math.max(0, (e.blindedTimer || 0) - dt);
      }
      if ((e.knockdownTimer || 0) > 0) {
        e.knockdownTimer = Math.max(0, (e.knockdownTimer || 0) - dt);
        e.stun = Math.max(e.stun, e.knockdownTimer);
        e.knockbackVx = (e.knockbackVx || 0) * 0.45;
        e.knockbackVy = (e.knockbackVy || 0) * 0.45;
        e.comboChainPending = null;
        e.activeGuardTimer = 0;
      }
      if (e.stun > 0 || e.state === 'stagger') {
        e.comboChainPending = null;
        e.activeGuardTimer = 0;
        e.activeManeuverId = undefined;
      }

      // Apply physical knockback displacement slide (`Δv = J / m_eff`, `inertia-v0.md`)
      const ekvx = e.knockbackVx || 0;
      const ekvy = e.knockbackVy || 0;
      if (Math.abs(ekvx) > 1.0 || Math.abs(ekvy) > 1.0) {
        const nextX = moveEntityX(rooms, state, e.x, e.y, e.z, ekvx * dt);
        const nextY = moveEntityY(rooms, state, e.x, e.y, e.z, ekvy * dt);
        if (Number.isFinite(nextX)) e.x = nextX;
        if (Number.isFinite(nextY)) e.y = nextY;
        const decay = Math.exp(-10.0 * dt);
        e.knockbackVx = ekvx * decay;
        e.knockbackVy = ekvy * decay;
      } else {
        e.knockbackVx = 0;
        e.knockbackVy = 0;
      }

      const beforeX = e.x;
      const beforeY = e.y;

      if (def) {
        let enemyUpdateDt = dt;
        const eqFeats = state.equippedFeats || [];
        const wakeAuraActive =
          eqFeats.includes('wake_stabilizer') &&
          eqFeats.includes('sanctified_wake') &&
          (state.isBoosterDashing || (state.sanctifiedWakeTimer || 0) > 0);
        if (
          wakeAuraActive &&
          (e.state === 'windup' || e.state === 'attack') &&
          Math.hypot(e.x - state.x, e.y - state.y) <=
            Math.max(36, 0.5 * ((state.baseLight || 5) + (state.lightBuffDelta || 0)) * 22)
        ) {
          // Sanctified Wake / Consecrated Slipstream: reduces incoming attack speed inside 50% light radius
          enemyUpdateDt = dt * 0.68;
        }
        def.update(rooms, state, e, enemyUpdateDt);
        // Post-update finite sanitization so a knight maneuver or custom AI can never emit NaN coords/angles
        if (!Number.isFinite(e.x)) e.x = beforeX;
        if (!Number.isFinite(e.y)) e.y = beforeY;
        if (!Number.isFinite(e.z)) e.z = 0;
        if (!Number.isFinite(e.vx)) e.vx = 0;
        if (!Number.isFinite(e.vy)) e.vy = 0;
        if (e.attackAngle !== undefined && !Number.isFinite(e.attackAngle)) {
          e.attackAngle = 0;
        }
        // Glance of the Gatekeeper Blind (-50% tracking accuracy during windup/chase)
        if ((e.blindedTimer || 0) > 0 && typeof e.attackAngle === 'number' && e.state === 'windup') {
          e.attackAngle += Math.sin(e.t * 11 + e.id) * 0.45 * dt;
        }
      }

      e.lastTrackedDefenseTotal =
        e.frame.integrity + e.armor.durability + e.shields.capacity;

      // Track enemy velocity (`vx`, `vy`), forward momentum fraction `μ`, and effective weight `m_eff`
      e.vx = dt > 0 ? (e.x - beforeX) / dt : 0;
      e.vy = dt > 0 ? (e.y - beforeY) / dt : 0;
      e.prevX = e.x;
      e.prevY = e.y;
      const eProf = resolveEnemyInertiaProfile(e);
      e.baseWeight = eProf.baseWeight;
      e.stability = eProf.stability;
      e.currentMu = computeMomentumFraction(e.vx, e.vy, state.x - e.x, state.y - e.y);
      e.effectiveWeight = computeEffectiveWeight(eProf.baseWeight, e.currentMu);
    }

    // Record enemy (including canonical variant ID) in Pilot Codex once sighted, locked-on, or damaged
    const bestiaryId = resolveEnemyBestiaryId(e);
    const distToPlayer = Math.hypot(e.x - state.x, e.y - state.y);
    if (
      (!e.isSubmerged && distToPlayer <= 78) ||
      e.hurt > 0 ||
      e.frame.integrity < e.frame.maxIntegrity ||
      state.lockedTargetId === e.id ||
      e.frame.integrity <= 0
    ) {
      state.discoveredCodex = state.discoveredCodex || {};
      state.discoveredCodex.enemies = state.discoveredCodex.enemies || {};
      state.discoveredCodex.enemies[bestiaryId] = true;
    }

    // True multi-bar boss transition (e.g. Sir Bedivere Bar 1 -> Bar 2, 200+200 HP)
    if (e.frame.integrity <= 0 && (e.bossPhaseBarsRemaining ?? 1) > 1) {
      e.bossPhaseBarsRemaining = (e.bossPhaseBarsRemaining ?? 2) - 1;
      e.frame.integrity = e.frame.maxIntegrity;
      e.frame.state = 'Operational';
      e.stun = 0;
      e.activeGuardTimer = 0;
      e.bossParryWindowTimer = 0;
      e.comboChainPending = null;
      e.bossComboStep = 0;
      e.state = 'idle';
      e.stateTimer = 0;
      e.attackCd = 0.45;
      clearBossPhaseShieldDrop(e, state);
      continue;
    }

    if (e.frame.integrity <= 0) {
      state.pilotStats = state.pilotStats || {
        playtimeSeconds: 0,
        totalKills: 0,
        totalDeaths: 0,
        enemyKills: {},
      };
      state.pilotStats.enemyKills = state.pilotStats.enemyKills || {};
      state.pilotStats.enemyKills[bestiaryId] =
        (state.pilotStats.enemyKills[bestiaryId] || 0) + 1;
      state.pilotStats.totalKills = (state.pilotStats.totalKills || 0) + 1;
      soundSystem.playExplosion();

      for (let p = 0; p < 10; p++) {
        const angle = (Math.PI * 2 * p) / 10;
        state.particles.push({
          x: e.x,
          y: e.y,
          z: e.z + 8,
          vx: Math.cos(angle) * 45,
          vy: Math.sin(angle) * 45,
          vz: 20,
          life: 0.4,
          maxLife: 0.4,
          color: e.emissiveColor || '#ffd27d',
          size: 3,
          fade: true,
        });
      }

      let pId = 1000 + Math.floor(Math.random() * 9000);
      const maxFogDepth = getMaxAetherFogDepth(state);
      const effDepth = Math.max(
        0,
        Math.min(maxFogDepth, e.fogDepth ?? state.fogGraph?.loopDepth ?? 0)
      );
      const effFogIntensity =
        e.fogIntensity ??
        (isChunkedExpanseRoom(state.room) ? computeChunkFogMetrics(state).fogIntensity : 0);
      const fogBonusTier = Math.max(effDepth, Math.round(effFogIntensity * 2.5));
      const defeatEffRoomCoord = getEffectiveRoomCoord(state);
      const bossEntity = isBossEnemy(e);
      const bossDropClaimKey = bossEntity
        ? getBossDropClaimKey(e, defeatEffRoomCoord)
        : null;
      const bossDropAlreadyClaimed =
        bossEntity && hasBossDropBeenClaimed(state, e, defeatEffRoomCoord);

      let spawnedBossRepeatScrap = false;
      if (def?.lootTable) {
        for (const drop of def.lootTable) {
          const isCurrency = drop.itemId === 'trade_coin';
          // Repeat boss defeats award Scrap only; skip all one-time item/relic/key lootTable entries
          if (bossDropAlreadyClaimed && !isCurrency) {
            continue;
          }
          const scaledChance = Math.min(
            1,
            drop.chance * (1 + effDepth * 0.2 + effFogIntensity * 0.35)
          );
          if (Math.random() <= scaledChance) {
            const baseCount = drop.count || 1;
            const count = isCurrency
              ? baseCount +
                fogBonusTier * 2 +
                (e.isFogBoss || e.isDungeonGuardian ? 6 : e.isAbyssElite ? 3 : 0)
              : baseCount + (fogBonusTier >= 3 && Math.random() < 0.38 ? 1 : 0);
            if (isCurrency && count > 0) {
              spawnedBossRepeatScrap = true;
            }
            const dropDef = getItemDefinition(drop.itemId);
            for (let c = 0; c < count; c++) {
              state.pickups.push({
                id: pId++,
                x: e.x + (Math.random() - 0.5) * 12,
                y: e.y + (Math.random() - 0.5) * 12,
                z: 6,
                vz: 30 + Math.random() * 20,
                kind: isCurrency ? 'scrap' : 'item',
                itemId: drop.itemId,
                value: 1,
                color: isCurrency ? '#ffd27d' : dropDef?.iconColor || '#77c7ff',
                t: Math.random() * 5,
              });
            }
          }
        }
      }

      // Guarantee modest scrap burst on repeat boss kills when lootTable lacks trade_coin
      if (bossDropAlreadyClaimed && !spawnedBossRepeatScrap) {
        for (let c = 0; c < 15; c++) {
          state.pickups.push({
            id: pId++,
            x: e.x + (Math.random() - 0.5) * 12,
            y: e.y + (Math.random() - 0.5) * 12,
            z: 6,
            vz: 30 + Math.random() * 20,
            kind: 'scrap',
            itemId: 'trade_coin',
            value: 1,
            color: '#ffd27d',
            t: Math.random() * 5,
          });
        }
      }

      // Canonical Gemstone Drop Table by Enemy / Area / Region (Skipped on repeat boss kills after 1st-kill boss drop claim)
      if (e.faction !== 'poe' && e.faction !== 'npc' && !bossDropAlreadyClaimed) {
        const dropChanceByEnemy: Record<string, number> = {
          bog_crawler: 0.22,
          orc_scout: 0.22,
          orc_warrior: 0.28,
          camelot_knight: 0.45,
          camelot_duelist_knight: 0.45,
          camelot_siege_knight: 0.45,
          bog_wurm: 0.38,
          bog_wurm_queen: 0.9,
          bog_wurm_hivelord: 1.0,
          bedivere_knight: 1.0,
          percival_knight: 1.0,
          tristan_knight: 1.0,
          bors_knight: 1.0,
          lady_of_the_lake: 1.0,
        };
        const baseChance =
          e.isFogBoss || e.isDungeonGuardian
            ? 1.0
            : e.isAbyssElite
              ? Math.max(0.65, dropChanceByEnemy[e.type] ?? 0.35)
              : dropChanceByEnemy[e.type] ?? 0.25;
        const dropChance = Math.min(
          1,
          baseChance * (1 + effDepth * 0.22 + effFogIntensity * 0.42)
        );
        const pool = resolveContextualGemPool(state, e.type, e.spawnKey);
        if (Math.random() <= dropChance) {
          const chosenGemId = pool[Math.floor(Math.random() * pool.length)];
          const gemDef = getItemDefinition(chosenGemId);
          state.pickups.push({
            id: pId++,
            x: e.x + (Math.random() - 0.5) * 10,
            y: e.y + (Math.random() - 0.5) * 10,
            z: 8,
            vz: 36,
            kind: 'item',
            itemId: chosenGemId,
            value: 1,
            color: gemDef?.iconColor || '#f8fafc',
            t: Math.random() * 5,
          });
        }
        // Bonus gemstone roll at deep fog tiers, high off-path fog intensity, or on first-kill boss/warden
        if (
          e.isFogBoss ||
          e.isDungeonGuardian ||
          (fogBonusTier >= 2 && Math.random() < 0.14 * fogBonusTier)
        ) {
          const bonusGemId = pool[Math.floor(Math.random() * pool.length)];
          const bonusGemDef = getItemDefinition(bonusGemId);
          state.pickups.push({
            id: pId++,
            x: e.x + (Math.random() - 0.5) * 12,
            y: e.y + (Math.random() - 0.5) * 12,
            z: 9,
            vz: 40,
            kind: 'item',
            itemId: bonusGemId,
            value: 1,
            color: bonusGemDef?.iconColor || '#f8fafc',
            t: Math.random() * 5,
          });
        }
      }

      // Hematite weapon modification bonus: +4 Armor Durability restored on enemy kill
      const gemCombatMods = getWeaponGemCombatModifiers(state);
      if (gemCombatMods.armorRestoreOnKill > 0 && e.faction !== 'poe' && e.faction !== 'npc') {
        state.armor.durability = Math.min(
          state.armor.maxDurability,
          state.armor.durability + gemCombatMods.armorRestoreOnKill
        );
      }

      // Active Feat On-Kill Triggers (4.V1 Angel of Death, M-14 Quantum Assassin, 3.X1 Thermal Equilibrium, 2.A1 Attrition Guard)
      if (e.faction !== 'poe' && e.faction !== 'npc') {
        const activeKillFeats = (state.equippedFeats || [])
          .map((fid) => normalizeCanonicalFeatId(fid))
          .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);

        if (activeKillFeats.includes('angel_of_death')) {
          state.darkMatterConcealmentTimer = Math.max(state.darkMatterConcealmentTimer || 0, 3.5);
          state.stealthDrTimer = Math.max(state.stealthDrTimer || 0, 3.5);
          state.revealedTimer = 0;
          restorePlayerLayer1Shield(state, 35, {
            canReigniteBrokenBasicField: true,
            endEnergyCooldown: true,
            restoreGuardPosture: true,
            postureAmount: 35,
          });
          state.armor.durability = Math.min(
            state.armor.maxDurability,
            state.armor.durability + 20
          );
          for (const other of state.enemies) {
            if (other.state === 'windup') {
              other.state = 'patrol';
            }
          }
          spawnParticles(
            state,
            state.x,
            state.y,
            state.z + 12,
            10,
            '#c084fc',
            'ANGEL OF DEATH · RE-CLOAK!'
          );
        } else if (activeKillFeats.includes('md_6_5c_quantum_assassin')) {
          state.darkMatterConcealmentTimer = Math.max(state.darkMatterConcealmentTimer || 0, 2.0);
          state.stealthDrTimer = Math.max(state.stealthDrTimer || 0, 2.0);
          state.revealedTimer = 0;
          state.boosterCooldown = 0;
          spawnParticles(
            state,
            state.x,
            state.y,
            state.z + 10,
            8,
            '#38bdf8',
            'QUANTUM ASSASSIN · RE-CLOAK!'
          );
        }

        if (
          activeKillFeats.includes('thermal_siphon') ||
          activeKillFeats.includes('thermal_equilibrium') ||
          activeKillFeats.includes('attrition_guard')
        ) {
          restorePlayerLayer1Shield(state, 10, {
            canReigniteBrokenBasicField: activeKillFeats.includes('thermal_siphon'),
            restoreGuardPosture: true,
            postureAmount: 10,
          });
          state.heat = Math.max(0, state.heat - 6);
        }
      }

      // Contextual Enemy Loadout -> Room -> Area -> Region Equipment, Blueprint & 2nd Copy Drop Roll
      // Bosses drop unique gear/blueprints strictly once; repeat boss kills award XP & Scrap only.
      if (e.faction !== 'poe' && e.faction !== 'npc' && !bossDropAlreadyClaimed) {
        const enemyLoadout = getEnemyEquipmentLoadout(e.type, e.spawnKey);
        const enemyEquipConfig = ENEMY_EQUIPMENT_DROP_POOLS[e.type];
        const baseEquipChance =
          e.isFogBoss || e.isDungeonGuardian
            ? 1.0
            : enemyLoadout?.dropBaseChance ??
              def?.equipmentDropChance ??
              enemyEquipConfig?.baseChance ??
              0.12;
        const scaledEquipChance = Math.min(
          1,
          baseEquipChance * (1 + effDepth * 0.25 + effFogIntensity * 0.45)
        );
        if (Math.random() <= scaledEquipChance) {
          const droppedEquipId = resolveContextualEquipmentDrop(state, {
            enemyType: e.type,
            spawnKey: e.spawnKey,
            roomCoord: state.room,
            areaId: state.areaId,
            regionId: state.regionId,
            allowSecondCopy: true,
          });
          if (droppedEquipId) {
            state.pickups.push({
              id: pId++,
              x: e.x + (Math.random() - 0.5) * 8,
              y: e.y + (Math.random() - 0.5) * 8,
              z: 10,
              vz: 42,
              kind: 'item',
              itemId: droppedEquipId,
              value: 1,
              color: '#38bdf8',
              t: Math.random() * 5,
            });
          }
        }
      }

      if (e.faction === 'poe') {
        unlockLevel2SecondaryWeapon(state);
      }

      const defeatedFaction = e.faction;
      const defeatedFogBoss = Boolean(e.isFogBoss);
      if (e.spawnKey && defeatedFaction !== 'poe' && defeatedFaction !== 'npc') {
        state.clearedRooms[e.spawnKey] = true;
      }
      state.enemies.splice(i, 1);
      state.flags = state.flags || {};

      if (e.spawnKey?.startsWith('relic_boss:')) {
        const relicFlag = e.spawnKey.replace('relic_boss:', '');
        // Always unbar the active mini-dungeon exit for this run (both first kill and rematches)
        if (relicFlag === 'bog_relic_boss_1') {
          state.flags.mini_dng_percival_cleared = true;
          state.unlockedGates['-1,2'] = true;
        } else if (relicFlag === 'bog_relic_boss_2') {
          state.flags.mini_dng_tristan_cleared = true;
          state.unlockedGates['1,2'] = true;
        } else {
          state.flags.mini_dng_bors_cleared = true;
          state.unlockedGates['2,-2'] = true;
        }
        // Only drop the unique Knight Relic on the first lifetime defeat
        if (!state.flags[relicFlag]) {
          state.flags[relicFlag] = true;
          const nextCount = Math.min(3, Number(state.flags.bedivere_list_items || 0) + 1);
          state.flags.bedivere_list_items = nextCount;
          addOrionInventoryItem(state, 'bedivere_relic', 1);
          if (relicFlag === 'bog_relic_boss_1') {
            addOrionInventoryItem(state, 'bedivere_relic_chalice', 1);
          } else if (relicFlag === 'bog_relic_boss_2') {
            addOrionInventoryItem(state, 'bedivere_relic_spur', 1);
          } else {
            addOrionInventoryItem(state, 'bedivere_relic_dew', 1);
          }
          spawnParticles(
            state,
            e.x,
            e.y,
            e.z + 12,
            14,
            '#fde047',
            `KNIGHT RELIC (${nextCount}/3)`
          );
          soundSystem.playPowerup();
          const relicMsg =
            relicFlag === 'bog_relic_boss_1'
              ? `SIR PERCIVAL VANQUISHED! · RECOVERED KNIGHT RELIC I: TARNISHED GRAIL CHALICE (${nextCount}/3)`
              : relicFlag === 'bog_relic_boss_2'
                ? `SIR TRISTAN VANQUISHED! · RECOVERED KNIGHT RELIC II: BROKEN SPUR OF CAMLANN (${nextCount}/3)`
                : `SIR BORS VANQUISHED! · RECOVERED KNIGHT RELIC III: VIAL OF AVALON DEW (${nextCount}/3)`;
          ctx.say(relicMsg);
          notifyOrionStateChange();
        }
      }

      def?.onDeath?.(state, e, ctx);
      if (bossEntity && bossDropClaimKey) {
        state.flags[bossDropClaimKey] = true;
      }

      syncPostTutorialFrameLevel(state, ctx);
      syncStateGates(state);

      if (
        state.flags.orc_raid_active &&
        (state.flags.border_town_raid_phase || 'combat') === 'combat'
      ) {
        const remainingOrcs = state.enemies.filter((rem) => rem.faction === 'orc');
        if (remainingOrcs.length === 0) {
          handleBorderTownRaidWaveCleared(rooms, state, ctx);
        }
      }

      const remainingHostiles = state.enemies.filter(
        (rem) => rem.faction !== 'npc' && rem.faction !== 'poe'
      );
      if (
        remainingHostiles.length === 0 &&
        defeatedFaction !== 'poe' &&
        !isChunkedExpanseRoom(state.room) &&
        state.room !== 'bedivere_instance'
      ) {
        state.clearedRooms[state.room] = true;
        state.clearedRooms[getCanonicalRoomPersistenceKey(state, state.room)] = true;
        const clearedDngCell = parseBogDungeonRoomCoord(state.room);
        if (clearedDngCell) {
          ensureDungeonProgress(state, clearedDngCell.dungeonId).clearedRooms[state.room] = true;
        }
      }

      const emitBossFlameRevealBurst = (flame: { x: number; y: number } | null): void => {
        if (!flame) return;
        spawnParticles(state, flame.x, flame.y, 10, 14, '#38bdf8');
        const activeGrid = rooms[state.room];
        if (!activeGrid) return;
        const ftx = Math.floor(flame.x / TILE_SIZE);
        const fty = Math.floor(flame.y / TILE_SIZE);
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const ch = activeGrid[fty + dy]?.[ftx + dx];
            if (ch === 'V' || ch === 'C') {
              spawnParticles(
                state,
                (ftx + dx) * TILE_SIZE + 8,
                (fty + dy) * TILE_SIZE + 8,
                8,
                10,
                '#fde047'
              );
            }
          }
        }
      };

      // Check progression Mini-Dungeon / Spoke Keep / Citadel / Bog Boss clear on room or Expanse chunk block
      const effRoomCoord = getEffectiveRoomCoord(state);
      const enemyBogRoomCoord = isChunkedExpanseRoom(state.room)
        ? (getUnifiedBogRoomAtPx(e.x, e.y)?.roomCoord ?? null)
        : null;
      const miniRoomKey = ORION_ROOM_METADATA[state.room]?.miniDungeonSpec
        ? state.room
        : enemyBogRoomCoord && ORION_ROOM_METADATA[enemyBogRoomCoord]?.miniDungeonSpec
          ? enemyBogRoomCoord
          : ORION_ROOM_METADATA[effRoomCoord]?.miniDungeonSpec
            ? effRoomCoord
            : null;
      const miniSpec = miniRoomKey ? ORION_ROOM_METADATA[miniRoomKey]?.miniDungeonSpec : undefined;
      let spawnedFlameThisKill = false;

      // Overworld Bedivere Clearing ('1,-1') first-visit Sir Bedivere defeat:
      // replace K (16,20) with Wayfarer Lantern L and restore @ (16,17) as the 4-tier bedivere_instance conduit.
      if (
        e.type === 'bedivere_knight' &&
        (state.room === '1,-1' || enemyBogRoomCoord === '1,-1' || effRoomCoord === '1,-1')
      ) {
        state.flags.bedivere_overworld_defeated = true;
        state.flags.bedivere_overworld_active = false;
        state.flags.bedivere_defeated = true;
        syncBedivereOverworldTiles(rooms, state);
        spawnParticles(state, e.x, e.y, 10, 16, '#67e8f9', 'LANTERN KINDLED');
        soundSystem.playPowerup();
        ctx.say(
          'SIR BEDIVERE VANQUISHED! WAYFARER LANTERN KINDLED & ÆTHER CONDUIT ATTUNED TO BEDIVERE INSTANCE.'
        );
        notifyOrionStateChange();
      }

      // Isolated Repeatable Bedivere Instance ('bedivere_instance') arena clear:
      // ignite blue Return-to-Entrance campfire at (16,18), reveal hidden Reliquary V at (17,18),
      // and grant repeatable Scrap + XP on subsequent clears after first-clear Reliquary claim.
      if (state.room === 'bedivere_instance' && remainingHostiles.length === 0) {
        const instProg = ensureDungeonProgress(state, 'bedivere_instance');
        instProg.completed = true;
        const activeTier = String(instProg.activeTier || 'norm');
        const flame = spawnBossReturnFlame(rooms, state, {
          arenaRoomCoord: 'bedivere_instance',
          bossLabel: 'Sir Bedivere',
        });
        emitBossFlameRevealBurst(flame);
        spawnedFlameThisKill = Boolean(flame);
        soundSystem.playPowerup();
        if (state.flags['boss_drop_claimed:bedivere_instance']) {
          const repeatScrap =
            activeTier === 'discover'
              ? 35
              : activeTier === 'hard'
                ? 95
                : activeTier === 'hell'
                  ? 150
                  : 60;
          state.salvageScrap = (state.salvageScrap || 0) + repeatScrap;
          ctx.say(
            `BEDIVERE INSTANCE (${activeTier.toUpperCase()}) CLEARED! +${repeatScrap} SCRAP · BLUE EXTRACT FLAME LIT.`
          );
        } else {
          ctx.say(
            `BEDIVERE INSTANCE (${activeTier.toUpperCase()}) CLEARED! BLUE RETURN FLAME & RELIQUARY REVEALED AT BASIN CENTER.`
          );
        }
        notifyOrionStateChange();
      }

      if (miniRoomKey && miniSpec && defeatedFaction !== 'poe') {
        const arenaPlacement = isChunkedExpanseRoom(state.room)
          ? getUnifiedBogRoomPlacement(miniRoomKey)
          : undefined;
        const localRemaining = isChunkedExpanseRoom(state.room)
          ? arenaPlacement
            ? remainingHostiles.filter((rem) => {
                const gx = Math.floor(rem.x / TILE_SIZE);
                const gy = Math.floor(rem.y / TILE_SIZE);
                return (
                  gx >= arenaPlacement.startCx * CHUNK_COLS &&
                  gx < (arenaPlacement.startCx + arenaPlacement.chunksW) * CHUNK_COLS &&
                  gy >= arenaPlacement.startCy * CHUNK_ROWS &&
                  gy < (arenaPlacement.startCy + arenaPlacement.chunksH) * CHUNK_ROWS
                );
              })
            : remainingHostiles.filter((rem) => Math.hypot(rem.x - e.x, rem.y - e.y) < 320)
          : remainingHostiles;
        if (localRemaining.length === 0) {
          const isFirstClear = !state.flags[miniSpec.bossClearFlag];
          if (isFirstClear) {
            state.flags[miniSpec.bossClearFlag] = true;
            state.unlockedGates[miniRoomKey] = true;
            state.unlockedGates[state.room] = true;
            if (!isChunkedExpanseRoom(state.room) && rooms[state.room]) {
              rooms[state.room] = rooms[state.room].map((r) => r.replace(/G/g, ':'));
            } else if (isChunkedExpanseRoom(state.room) && rooms[state.room]) {
              syncActiveMiniDungeonGateLockdown(rooms[state.room], state);
            }
            if (miniSpec.relicRewardItemId) {
              const rewardClaimKey = `boss_drop_claimed:mini_reward:${miniSpec.relicRewardItemId}`;
              const alreadyOwned =
                Boolean(state.flags[rewardClaimKey]) ||
                Boolean(state.flags[miniSpec.relicRewardItemId]) ||
                state.inventorySlots.some((s) => s.itemId === miniSpec.relicRewardItemId);
              if (!alreadyOwned) {
                state.flags[rewardClaimKey] = true;
                if (miniSpec.relicRewardItemId.startsWith('seal_')) {
                  state.flags[miniSpec.relicRewardItemId] = true;
                }
                addOrionInventoryItem(state, miniSpec.relicRewardItemId, 1);
              }
            }
            if (miniRoomKey === '2,1') {
              markDungeonCompletionOnBossDefeat(state, 'dng_undercroft', ctx);
            }
            if (miniSpec.bossClearFlag === 'first_orc_party_cleared') {
              ctx.say(
                'FIRST ORC PARTY DEFEATED! NORTHERN PASSAGE UNSEALED TO BEDIVERE’S CAMP [1,-1]!'
              );
            } else {
              ctx.say(
                `${(miniSpec.title || 'MINI-DUNGEON').toUpperCase()} CLEARED — SANCTUM GATES UNBARRED!`
              );
            }
          } else if (miniRoomKey === '2,1') {
            markDungeonCompletionOnBossDefeat(state, 'dng_undercroft', ctx);
          }

          // Ignite the centered blue return campfire & reveal flanking loot on BOTH first-time and repeat clears
          if (!state.bossReturnFlames?.[miniRoomKey]) {
            soundSystem.playPowerup();
            const spawned = spawnBossReturnFlame(rooms, state, {
              arenaRoomCoord: miniRoomKey,
              bossLabel: miniSpec.title || e.name,
            });
            emitBossFlameRevealBurst(spawned);
            spawnedFlameThisKill = Boolean(spawned);
            if (!isFirstClear) {
              ctx.say(
                `${(miniSpec.title || e.name).toUpperCase()} VANQUISHED — BLUE RETURN CAMPFIRE KINDLED!`
              );
            }
          }
          notifyOrionStateChange();
        }
      }

      // Looping Dungeon Task Step 1: Defeating the Floor 4 Boss in `dng_f4_r3` unlocks Floor 2 Room [e] (`dng_f2_r5`)
      // The floor-run unlock flag resets on death; the bonus physical key item drops strictly once.
      if (
        state.room === 'dng_f4_r3' &&
        (e.isDungeonGuardian || remainingHostiles.length === 0) &&
        !state.flags.dng_loop_f4_boss_key
      ) {
        state.flags.dng_loop_f4_boss_key = true;
        ensureDungeonProgress(state, 'dng_looping').switchFlags.dng_loop_f4_boss_key = true;
        if (!state.flags['boss_drop_claimed:dng_f4_r3_key']) {
          state.flags['boss_drop_claimed:dng_f4_r3_key'] = true;
          addOrionInventoryItem(state, 'rusted_gate_key', 1);
        }
        spawnParticles(state, e.x, e.y, e.z + 12, 16, '#fde047', 'B2F VAULT KEY');
        soundSystem.playPowerup();
        ctx.say(
          'FLOOR 4 KEY-WARDEN VANQUISHED! OBTAINED THE B2F VAULT KEY — ASCEND TO FLOOR 2 TO UNLOCK ROOM [e]!'
        );
        notifyOrionStateChange();
      }

      // Mark Fixed-Depth Dungeon completion or unlock next Escalating Descent Depth on final boss clear,
      // and spawn a blue Return-to-Entrance campfire centered in any cleared Dungeon/Descent boss arena
      const defeatedDngCell = parseBogDungeonRoomCoord(state.room);
      if (
        defeatedDngCell &&
        (defeatedDngCell.isBossRoom || defeatedDngCell.isFinalRoom) &&
        remainingHostiles.length === 0 &&
        defeatedFaction !== 'poe'
      ) {
        if (defeatedDngCell.isFinalRoom) {
          markDungeonCompletionOnBossDefeat(state, defeatedDngCell.dungeonId, ctx);
        }
        if (!state.bossReturnFlames?.[state.room]) {
          soundSystem.playPowerup();
          const spawned = spawnBossReturnFlame(rooms, state, {
            arenaRoomCoord: state.room,
            bossLabel: e.name,
          });
          emitBossFlameRevealBurst(spawned);
          spawnedFlameThisKill = Boolean(spawned);
        }
      } else if (
        state.room === '2,1' &&
        remainingHostiles.length === 0 &&
        defeatedFaction !== 'poe' &&
        !spawnedFlameThisKill
      ) {
        markDungeonCompletionOnBossDefeat(state, 'dng_undercroft', ctx);
        if (!state.bossReturnFlames?.['2,1']) {
          soundSystem.playPowerup();
          const spawned = spawnBossReturnFlame(rooms, state, {
            arenaRoomCoord: '2,1',
            bossLabel: 'Lady of the Lake',
          });
          emitBossFlameRevealBurst(spawned);
        }
      }

      // Check if defeating this enemy cleared a Deep-Fog Dungeon or Mini-Dungeon in the chunked expanse
      // (supports both first-time unlocks AND repeat clears after Campfire rest)
      if (isChunkedExpanseRoom(state.room) && defeatedFaction !== 'poe') {
        const enemyCx = Math.floor(e.x / (CHUNK_COLS * TILE_SIZE));
        const enemyCy = Math.floor(e.y / (CHUNK_ROWS * TILE_SIZE));
        const enemyFogMetrics = computeChunkFogMetrics(state, enemyCx, enemyCy);
        const activeFogMetrics = enemyFogMetrics.hasDeepDungeon
          ? enemyFogMetrics
          : computeChunkFogMetrics(state);
        if (activeFogMetrics.hasDeepDungeon) {
          const remainingInDeepChunk = remainingHostiles.filter((rem) => {
            const rcx = Math.floor(rem.x / (CHUNK_COLS * TILE_SIZE));
            const rcy = Math.floor(rem.y / (CHUNK_ROWS * TILE_SIZE));
            return rcx === activeFogMetrics.cx && rcy === activeFogMetrics.cy;
          });
          if (remainingInDeepChunk.length === 0) {
            checkAndUnlockClearedDeepFogDungeon(
              rooms,
              state,
              activeFogMetrics.cx,
              activeFogMetrics.cy
            );
            const deepFlameKey = `deep_fog:${activeFogMetrics.chunkKey}`;
            if (!state.bossReturnFlames?.[deepFlameKey]) {
              const spawned = spawnBossReturnFlame(rooms, state, {
                isDeepFogDungeon: true,
                chunkCx: activeFogMetrics.cx,
                chunkCy: activeFogMetrics.cy,
                bossLabel: e.name,
              });
              emitBossFlameRevealBurst(spawned);
            }
          }
        }
        if (rooms[state.room]) {
          syncActiveMiniDungeonGateLockdown(rooms[state.room], state);
        }
      }

      // Defeating a boss at max Æther fog depth clears the fog and returns the player to the main path
      if (defeatedFogBoss) {
        for (const p of state.pickups) {
          if (p.kind === 'scrap') {
            state.salvageScrap += p.value;
          } else if (p.itemId) {
            addOrionInventoryItem(state, p.itemId, p.value);
          }
        }
        state.pickups = [];
        clearAetherFogOnBossDefeat(rooms, state, ctx);
        break;
      }
    }
  }
}

// ─── 3. PROJECTILES ──────────────────────────────────────────────────────────

export { updateProjectiles } from './combat/projectileSystem';

// ─── 4. LOOT PICKUPS ─────────────────────────────────────────────────────────

/**
 * Checks proximity collection and magnet pull for world `PickupEntity` drops in `state.picks`. Mutates `state: OrionState`.
 */
export function updatePickups(
  state: OrionState,
  ctx: OrionExecutionContext,
  dt: number
): void {
  if (!Array.isArray(state.pickups) || !Number.isFinite(dt) || dt < 0) return;

  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const p = state.pickups[i];
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) {
      state.pickups.splice(i, 1);
      continue;
    }
    p.t += dt;

    if (p.z > 0 || p.vz !== 0) {
      p.z += p.vz * dt;
      p.vz -= GRAVITY * dt;
      if (p.z <= 0) {
        p.z = 0;
        p.vz = 0;
      }
    }

    const dist = Math.hypot(state.x - p.x, state.y - p.y);

    if (dist > 0.001 && dist < 32) {
      const pullSpeed = Math.min(dist, 90 * dt);
      p.x += ((state.x - p.x) / dist) * pullSpeed;
      p.y += ((state.y - p.y) / dist) * pullSpeed;
    }

    if (dist < 10) {
      soundSystem.playCoin();

      if (p.kind === 'scrap' || p.itemId === 'trade_coin') {
        state.salvageScrap += p.value || 1;
        state.discoveredCodex = state.discoveredCodex || {};
        state.discoveredCodex.items = state.discoveredCodex.items || {};
        state.discoveredCodex.items.trade_coin = true;
        ctx.say(`+${p.value || 1} TRADE COINS`);
      } else if (p.itemId) {
        const weaponDef = getWeaponDefinition(p.itemId);
        const hwDef = !weaponDef ? findHardwareItemByNameOrId(p.itemId) : undefined;
        const bespokeMod =
          !weaponDef && !hwDef ? BESPOKE_WEAPON_COMPONENT_BY_ID[p.itemId] : undefined;
        const onToast = (t: Parameters<typeof dispatchPickupToast>[1]) =>
          dispatchPickupToast(state, t);
        if (weaponDef) {
          state.discoveredCodex = state.discoveredCodex || {};
          state.discoveredCodex.weapons = state.discoveredCodex.weapons || {};
          state.discoveredCodex.weapons[weaponDef.id] = true;
          const wasFirstCopy = unlockEquipmentItem(state, weaponDef.id, {
            say: () => {},
            onToast,
          });
          soundSystem.playPowerup();
          ctx.say(
            wasFirstCopy
              ? `SALVAGED ARMAMENT: ${weaponDef.name.toUpperCase()} UNLOCKED!`
              : `SALVAGED 2ND COPY: ${weaponDef.name.toUpperCase()} (PAIRED STANCE)!`
          );
          notifyOrionStateChange();
        } else if (hwDef) {
          const wasFirstCopy = unlockEquipmentItem(state, hwDef.id, {
            say: () => {},
            onToast,
          });
          soundSystem.playPowerup();
          ctx.say(
            wasFirstCopy
              ? `SALVAGED CHASSIS HARDWARE: ${hwDef.name.toUpperCase()} UNLOCKED!`
              : `SALVAGED EXTRA COPY: ${hwDef.name.toUpperCase()}!`
          );
          notifyOrionStateChange();
        } else if (bespokeMod) {
          const wasFirstCopy = unlockEquipmentItem(state, bespokeMod.id, {
            say: () => {},
            onToast,
          });
          soundSystem.playPowerup();
          ctx.say(
            wasFirstCopy
              ? `SALVAGED WEAPON COMPONENT: ${bespokeMod.name.toUpperCase()} UNLOCKED!`
              : `SALVAGED EXTRA COMPONENT: ${bespokeMod.name.toUpperCase()}!`
          );
          notifyOrionStateChange();
        } else {
          const itemDef = getItemDefinition(p.itemId);
          if (itemDef?.onCollect) {
            const collectResult = itemDef.onCollect(state, { ...ctx, onToast });
            if (collectResult?.grantItemId) {
              addOrionInventoryItem(
                state,
                collectResult.grantItemId,
                collectResult.grantCount ?? 1,
                collectResult.grantName ?? itemDef.name
              );
            }
            if (collectResult?.toasts) {
              for (const toast of collectResult.toasts) {
                dispatchPickupToast(state, toast);
              }
            }
            state.discoveredCodex = state.discoveredCodex || {};
            state.discoveredCodex.items = state.discoveredCodex.items || {};
            state.discoveredCodex.items[p.itemId] = true;
          } else {
            addOrionInventoryItem(state, p.itemId, 1, itemDef?.name);
            ctx.say(`SALVAGED: ${itemDef?.name || p.itemId}`);
          }
        }
      }

      state.pickups.splice(i, 1);
    }
  }
}
