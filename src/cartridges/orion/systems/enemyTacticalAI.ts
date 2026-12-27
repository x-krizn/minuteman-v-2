/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DIR_VECTORS, TILE_SIZE } from '../constants';
import { applyEnemyLoadoutAtSpawn } from '../database/enemies/belldor/enemyLoadouts';
import {
  classifyWeaponCombatArchetype,
  getWeaponDefinition,
  isPhysicalShieldEquipment,
} from '../database/equipment/weapons';
import {
  EnemyEntity,
  EnemyEquipmentLoadout,
  EnemyTacticalManeuverId,
  OrionState,
} from '../types';

/**
 * Tactical reach classification band for an equipped weapon.
 */
export type WeaponReachBand =
  | 'short_melee'
  | 'standard_melee'
  | 'long_melee'
  | 'ranged';

/**
 * Derived spatial engagement envelope for a weapon (`px` in world space).
 */
export interface WeaponSpacingProfile {
  /** Weapon reach tier used for enemy spacing comparisons. */
  band: WeaponReachBand;
  /** Minimum comfortable distance (`px`); stepping closer cramps long weapons or exposes ranged units. */
  minReachPx: number;
  /** Sweet-spot distance (`px`) where the wielder prefers to footwork and strike. */
  idealReachPx: number;
  /** Outer effective threat radius (`px`) of primary strikes / projectiles. */
  maxReachPx: number;
  /** True when the weapon primarily engages at range (bow, bolter, caster, launcher). */
  isRanged: boolean;
}

/**
 * Derives a deterministic `WeaponSpacingProfile` from any weapon ID and optional grip mode (`1h` / `2h`).
 */
export function resolveWeaponSpacingProfile(
  weaponId?: string | null,
  gripMode?: '1h' | '2h'
): WeaponSpacingProfile {
  const id = (weaponId || '').toLowerCase();
  const wDef = weaponId ? getWeaponDefinition(weaponId) : undefined;
  const arch = classifyWeaponCombatArchetype(wDef, weaponId || '');
  const isTwoHand = gripMode === '2h' || wDef?.handing === '2-hand';
  const cat = (wDef?.category || '').toLowerCase();
  const cls = (wDef?.weaponClass || '').toLowerCase();

  const isExplicitRangedId =
    id.includes('bow') ||
    id.includes('caster') ||
    id.includes('blaster') ||
    id.includes('rifle') ||
    id.includes('pistol') ||
    id.includes('bolt') ||
    id.includes('gladius') ||
    id.includes('staff') ||
    id.includes('wand') ||
    id.includes('sling') ||
    id.includes('crossbow') ||
    id.includes('launcher') ||
    id.includes('cannon');

  const isRangedWeapon = wDef
    ? !arch.isMeleeOrShield || arch.isBow
    : isExplicitRangedId;

  if (isRangedWeapon) {
    const isLongRanged =
      arch.isBow ||
      cls.includes('greatbow') ||
      cls.includes('sniper') ||
      cls.includes('staff') ||
      cat.includes('bow') ||
      cat.includes('caster') ||
      id.includes('longbow') ||
      id.includes('greatbow');
    return {
      band: 'ranged',
      minReachPx: isLongRanged ? 52 : 44,
      idealReachPx: isLongRanged ? 88 : 74,
      maxReachPx: isLongRanged ? 122 : 104,
      isRanged: true,
    };
  }

  const basicMove =
    wDef?.moveset?.find((mv) => mv.slot === 0) || wDef?.moveset?.[0];
  const basicMoveRange = Number(basicMove?.range || 0);

  const isLongMelee =
    arch.isSpearOrPolearm ||
    arch.isLanceOrPike ||
    arch.isGreatsword ||
    cat.includes('spear') ||
    cat.includes('polearm') ||
    cls.includes('spear') ||
    cls.includes('halberd') ||
    cls.includes('glaive') ||
    cls.includes('pike') ||
    cls.includes('partisan') ||
    cls.includes('lance') ||
    cls.includes('poleaxe') ||
    cls.includes('greatsword') ||
    cls.includes('zweihander') ||
    cls.includes('greataxe') ||
    cls.includes('claymore') ||
    cls.includes('odachi') ||
    id.includes('spear') ||
    id.includes('halberd') ||
    id.includes('lance') ||
    id.includes('pike') ||
    id.includes('partisan') ||
    id.includes('zweihander') ||
    id.includes('balmung') ||
    id.includes('excalibur') ||
    basicMoveRange >= 34;

  if (isLongMelee) {
    const gripBonus = isTwoHand ? 4 : 0;
    return {
      band: 'long_melee',
      minReachPx: 22,
      idealReachPx: 33 + gripBonus,
      maxReachPx: Math.min(48, Math.max(38, basicMoveRange || 38) + gripBonus),
      isRanged: false,
    };
  }

  const isShortMelee =
    arch.isDaggerOrShortBlade ||
    arch.isShield ||
    cls.includes('dagger') ||
    cls.includes('knife') ||
    cls.includes('stiletto') ||
    cls.includes('cinquedea') ||
    cls.includes('wakizashi') ||
    cls.includes('khopesh') ||
    cls.includes('buckler') ||
    cls.includes('shortsword') ||
    cls.includes('claw') ||
    id.includes('dagger') ||
    id.includes('knife') ||
    id.includes('cinquedea') ||
    id.includes('wakizashi') ||
    id.includes('khopesh') ||
    id.includes('buckler') ||
    id.includes('fang') ||
    (wDef && isPhysicalShieldEquipment(wDef));

  if (isShortMelee) {
    return {
      band: 'short_melee',
      minReachPx: 12,
      idealReachPx: 20,
      maxReachPx: 26,
      isRanged: false,
    };
  }

  const gripBonus = isTwoHand ? 3 : 0;
  return {
    band: 'standard_melee',
    minReachPx: 16,
    idealReachPx: 25 + gripBonus,
    maxReachPx: Math.min(36, Math.max(28, basicMoveRange || 28) + gripBonus),
    isRanged: false,
  };
}

/**
 * Compact perception snapshot of the player's live combat posture, momentum, weapon reach, and defensive state.
 */
export interface PlayerCombatSnapshot {
  /** Player world X coordinate in `px`. */
  x: number;
  /** Player world Y coordinate in `px`. */
  y: number;
  /** Player velocity X in `px/s`. */
  vx: number;
  /** Player velocity Y in `px/s`. */
  vy: number;
  /** Player facing angle in radians. */
  facingAngle: number;
  /** True while holding frontal guard (`Action 4 Mode A`) or active block timer. */
  isBlocking: boolean;
  /** True during the opening Timed Parry / Perfect Block window. */
  isParryWindow: boolean;
  /** True when booster-dashing, continuous boosting, or charging with high momentum (`μ >= 0.55`). */
  isChargingOrDashing: boolean;
  /** True when drawing a bow or actively executing a ranged weapon skill. */
  isDrawingBowOrRanged: boolean;
  /** True during an active attack windup, strike follow-through, or recoil restriction window. */
  isAttackingOrRecovering: boolean;
  /** True when concealed by stealth/Dark Matter Shift and not currently revealed. */
  isStealthed: boolean;
  /** True when the player's Layer 1 Shield is currently broken/overloaded (`0E TRIP` / `cooldown`). */
  isShieldBroken: boolean;
  /** True when the player's Frame Integrity is at or below `45%`. */
  isLowHp: boolean;
  /** True when the player is currently staggered or knocked down. */
  isStaggeredOrDown: boolean;
  /** Canonical ID of the player's currently active weapon hardpoint. */
  activeWeaponId?: string;
  /** Derived reach band of the player's active weapon(s). */
  activeWeaponBand?: WeaponReachBand;
  /** Ideal spacing distance (`px`) of the player's active weapon(s). */
  activeWeaponIdealPx?: number;
  /** Maximum threat reach (`px`) of the player's active weapon(s). */
  activeWeaponReachPx?: number;
  /** True when the player's active loadout threatens at range (ranged main, aux launcher active, or bow draw). */
  playerUsesRanged?: boolean;
}

/**
 * Nearby allied unit summary used for faction-authentic screening and coordination.
 */
export interface NearbyAllyInfo {
  /** Ally world X coordinate in `px`. */
  x: number;
  /** Ally world Y coordinate in `px`. */
  y: number;
  /** Distance from this enemy to the ally in `px`. */
  dist: number;
  /** Ally archetype id (`'orc_scout'`, `'camelot_knight'`, etc.). */
  type: string;
  /** Ally remaining Frame Integrity ratio (`0..1`). */
  hpRatio: number;
}

/**
 * Complete pure input context for the enemy tactical AI decision engine.
 */
export interface EnemyTacticalContext {
  /** Enemy archetype id (`'bog_crawler'`, `'orc_warrior'`, `'tristan_knight'`, etc.). */
  enemyType: string;
  /** Enemy faction (`'hostile' | 'camelot' | 'orc' | 'npc' | 'poe'`). */
  faction: 'hostile' | 'camelot' | 'orc' | 'npc' | 'poe';
  /** Enemy spawnKey (used to distinguish regional bosses like `bog_relic_boss_3` Mire Chieftain Gorgath). */
  spawnKey?: string;
  /** Enemy world X coordinate in `px`. */
  x: number;
  /** Enemy world Y coordinate in `px`. */
  y: number;
  /** Enemy remaining Frame Integrity ratio (`0..1`). */
  hpRatio: number;
  /** Enemy remaining Layer 1 Shield ratio (`0..1`). */
  shieldRatio: number;
  /** True if enemy Layer 1 Shield is currently broken / overloaded. */
  shieldBroken: boolean;
  /** True if enemy has entered an enraged / overload phase (e.g. Sir Bors `<= 50%` HP). */
  enraged: boolean;
  /** True if enemy is currently submerged in bog water. */
  isSubmerged: boolean;
  /** True if enemy is standing on or immediately adjacent to water (`~` / `w`) tiles. */
  nearWaterTile: boolean;
  /** Canonical equipped loadout (main/side/aux weapons, hardware, feats, codex). */
  loadout?: EnemyEquipmentLoadout;
  /** True if equipped with a Class III Physical Shield (main or side hand). */
  hasPhysicalShield: boolean;
  /** True if equipped with a dorsal ranged carrier / launcher in `auxWeaponId`. */
  hasAuxRangedCarrier: boolean;
  /** True if primary weapon is melee or shield. */
  hasMainMelee: boolean;
  /** True if primary weapon is ranged (bow, caster, staff). */
  hasMainRanged: boolean;
  /** Active feat identifiers on this enemy's loadout. */
  activeFeats: string[];
  /** Active codex / discipline identifier on this enemy's loadout. */
  activeCodexId?: string;
  /** Remaining per-maneuver cooldowns in seconds. */
  cooldowns: Record<string, number>;
  /** Remaining primary attack cooldown in seconds. */
  attackCd: number;
  /** Preferred lateral strafe sign (`1` or `-1`). */
  strafeDir: 1 | -1;
  /** Closest wounded same-faction ally within coordination radius, if any. */
  woundedAlly: NearbyAllyInfo | null;
  /** Closest healthy same-faction vanguard ally (used by Orc Scouts to fall back behind Warriors). */
  vanguardAlly: NearbyAllyInfo | null;
  /** Number of living same-faction allies within `120px`. */
  allyCountNearby: number;
  /** Target position (player or raided NPC during Border Town raid). */
  targetX: number;
  /** Target Y coordinate in `px`. */
  targetY: number;
  /** True when the target is an NPC rather than the player. */
  targetIsNpc: boolean;
  /** Active boss combat phase (`1` default, `2` escalated overdrive). */
  bossPhase?: 1 | 2;
  /** True once boss has cast aside their physical shield (e.g. Sir Bedivere Phase 2). */
  bossShieldDropped?: boolean;
  /** Difficulty tier for multi-tier instance bosses (`discover` | `norm` | `hard` | `hell`). */
  bossTier?: 'discover' | 'norm' | 'hard' | 'hell';
  /** Pending Phase-2 chained follow-up maneuver queued by the previous boss strike. */
  comboChainPending?: EnemyTacticalManeuverId | null;
  /** Remaining cooldown in seconds before a boss may summon additional broodlings. */
  broodSummonCd?: number;
  /** Number of nearby hostile combatants currently winding up or executing a melee strike (attack-token gate). */
  activeAllyMeleeAttackers?: number;
  /** Number of nearby hostile combatants currently winding up or firing a ranged shot/volley. */
  activeAllyRangedAttackers?: number;
  /** Closest same-faction ally actively channeling a stationary Mend Flask (prioritized for Warrior screening). */
  channelingHealAlly?: NearbyAllyInfo | null;
  /** Remaining finite self-mend flask charges on this enemy (`1` for Orc Scouts; `0` once spent). */
  healCharges?: number;
  /** Remaining lockout seconds after hit/interrupt before another Mend Flask cast may begin. */
  healLockoutTimer?: number;
  /** Remaining seconds since this enemy last took damage (prevents mid-combo healing). */
  recentDamageTimer?: number;
  /** Enemy's own equipped weapon spacing band. */
  ownWeaponBand?: WeaponReachBand;
  /** Enemy's minimum comfortable engagement distance (`px`). */
  ownWeaponMinPx?: number;
  /** Enemy's ideal sweet-spot engagement distance (`px`). */
  ownWeaponIdealPx?: number;
  /** Enemy's effective outer weapon reach (`px`). */
  ownWeaponReachPx?: number;
}

/**
 * Planned telegraphed tactical maneuver selected by the decision engine.
 */
export interface EnemyTacticalManeuverPlan {
  /** Canonical maneuver identifier. */
  id: EnemyTacticalManeuverId;
  /** Readable telegraph windup duration in seconds (`Every Skill Has a Tell`). */
  tellDurationSec: number;
  /** Active attack window duration in seconds. */
  attackDurationSec: number;
  /** Post-attack recovery duration in seconds. */
  recoveryDurationSec: number;
  /** Cooldown applied to this specific maneuver after firing. */
  maneuverCooldownSec: number;
  /** Primary attack cooldown set after recovery. */
  attackCooldownSec: number;
  /** Damage multiplier for this maneuver. */
  damageMult: number;
  /** Inertia & guard-posture impulse multiplier for this maneuver. */
  impulseMult: number;
  /** Readable tell VFX color. */
  tellColor: string;
  /** Aim angle in radians. */
  angle: number;
  /** Optional brief floating telegraph callout on elite/boss counter-maneuvers. */
  tellLabel?: string;
  /** Optional Phase-2 follow-up maneuver queued automatically after this strike recovers. */
  chainNextManeuver?: EnemyTacticalManeuverId;
  /** True when this maneuver consumes `e.comboChainPending` so the chain terminates cleanly. */
  consumesComboChain?: boolean;
}

/**
 * Tactical intent and movement/guard/maneuver output produced for one enemy frame.
 */
export interface EnemyTacticalDecision {
  /** High-level behavioral intent for this frame. */
  intent:
    | 'engage'
    | 'flank'
    | 'kite'
    | 'screen_ally'
    | 'retreat_heal'
    | 'hold_guard'
    | 'seek_water'
    | 'attack';
  /** Normalized X movement vector (`-1..1`). */
  moveDirX: number;
  /** Normalized Y movement vector (`-1..1`). */
  moveDirY: number;
  /** Speed multiplier applied to `e.speed * dt`. */
  moveSpeedMult: number;
  /** True when the enemy should actively raise its equipped Physical Shield guard (`e.activeGuardTimer`). */
  raisePhysicalGuard: boolean;
  /** Optional telegraphed maneuver to begin immediately if ready. */
  maneuver?: EnemyTacticalManeuverPlan;
}

function isManeuverReady(cooldowns: Record<string, number>, key: string): boolean {
  return (cooldowns[key] || 0) <= 0;
}

function normalizeVec(x: number, y: number): { nx: number; ny: number } {
  const len = Math.hypot(x, y);
  if (len <= 0.0001) return { nx: 0, ny: 0 };
  return { nx: x / len, ny: y / len };
}

function isEnemyBehindPlayer(
  enemyX: number,
  enemyY: number,
  player: PlayerCombatSnapshot
): boolean {
  const toEnemyX = enemyX - player.x;
  const toEnemyY = enemyY - player.y;
  const len = Math.hypot(toEnemyX, toEnemyY) || 1;
  const dot =
    (toEnemyX / len) * Math.cos(player.facingAngle) +
    (toEnemyY / len) * Math.sin(player.facingAngle);
  return dot < -0.25;
}

function isPlayerMovingTowardEnemy(
  enemyX: number,
  enemyY: number,
  player: PlayerCombatSnapshot
): boolean {
  const pSpeed = Math.hypot(player.vx, player.vy);
  if (pSpeed < 12) return false;
  const toEnemyX = enemyX - player.x;
  const toEnemyY = enemyY - player.y;
  const dist = Math.hypot(toEnemyX, toEnemyY) || 1;
  const dot = (player.vx / pSpeed) * (toEnemyX / dist) + (player.vy / pSpeed) * (toEnemyY / dist);
  return dot > 0.45;
}

/**
 * Computes a velocity-led intercept aim angle for boss ranged volleys and closing lunges.
 */
function computeLedAimAngle(
  fromX: number,
  fromY: number,
  player: PlayerCombatSnapshot,
  projSpeedPxPerSec: number,
  maxLeadSec: number = 0.55
): number {
  const dx = player.x - fromX;
  const dy = player.y - fromY;
  const dist = Math.hypot(dx, dy);
  const pSpeed = Math.hypot(player.vx, player.vy);
  if (pSpeed < 6 || projSpeedPxPerSec <= 1 || dist < 6) {
    return Math.atan2(dy, dx);
  }
  const leadSec = Math.min(maxLeadSec, dist / projSpeedPxPerSec);
  const predX = player.x + player.vx * leadSec;
  const predY = player.y + player.vy * leadSec;
  return Math.atan2(predY - fromY, predX - fromX);
}

/**
 * Pure, deterministic tactical AI decision engine driven by enemy lore/faction doctrine,
 * equipped weapons/aux carriers, active feats/codices, terrain, nearby allies, and live player actions.
 */
export function evaluateEnemyTacticalDecision(
  ctx: EnemyTacticalContext,
  player: PlayerCombatSnapshot
): EnemyTacticalDecision {
  const dx = ctx.targetX - ctx.x;
  const dy = ctx.targetY - ctx.y;
  const dist = Math.hypot(dx, dy) || 1;
  const dirX = dx / dist;
  const dirY = dy / dist;
  const angle = Math.atan2(dy, dx);
  const perpX = -dirY * ctx.strafeDir;
  const perpY = dirX * ctx.strafeDir;

  const feats = new Set(ctx.activeFeats);
  const isGorgath = Boolean(ctx.spawnKey?.includes('bog_relic_boss_3'));
  const canAttack = ctx.attackCd <= 0;
  // Squad Attack-Token Coordinator: at most 1 standard melee striker at a time, and ranged fire staggers off-beat
  const hasMeleeAttackToken = (ctx.activeAllyMeleeAttackers ?? 0) < 1;
  const hasRangedAttackToken =
    (ctx.activeAllyRangedAttackers ?? 0) < 1 && (ctx.activeAllyMeleeAttackers ?? 0) < 1;
  const canMeleeAttack = canAttack && hasMeleeAttackToken;
  const canRangedAttack = canAttack && hasRangedAttackToken;
  const playerRushingUs =
    !ctx.targetIsNpc &&
    player.isChargingOrDashing &&
    isPlayerMovingTowardEnemy(ctx.x, ctx.y, player);
  const playerFacingAway = !ctx.targetIsNpc && isEnemyBehindPlayer(ctx.x, ctx.y, player);
  const playerVulnerable =
    !ctx.targetIsNpc &&
    (player.isShieldBroken || player.isStaggeredOrDown || player.isLowHp);

  // Dual-Sided Weapon Spacing Analysis (Enemy Own Reach vs Player Active Weapon Reach)
  const fallbackEnemySpacing = ctx.loadout?.mainWeaponId
    ? resolveWeaponSpacingProfile(ctx.loadout.mainWeaponId)
    : ctx.hasMainRanged
      ? { band: 'ranged' as WeaponReachBand, minReachPx: 46, idealReachPx: 78, maxReachPx: 108, isRanged: true }
      : ctx.enemyType === 'camelot_knight' ||
          ctx.enemyType === 'camelot_duelist_knight' ||
          ctx.enemyType === 'camelot_siege_knight' ||
          ctx.enemyType === 'percival_knight' ||
          ctx.enemyType === 'tristan_knight' ||
          ctx.enemyType === 'bors_knight' ||
          ctx.enemyType === 'bedivere_knight'
        ? { band: 'long_melee' as WeaponReachBand, minReachPx: 22, idealReachPx: 33, maxReachPx: 40, isRanged: false }
        : ctx.enemyType === 'bog_crawler'
          ? { band: 'short_melee' as WeaponReachBand, minReachPx: 12, idealReachPx: 21, maxReachPx: 27, isRanged: false }
          : { band: 'standard_melee' as WeaponReachBand, minReachPx: 16, idealReachPx: 26, maxReachPx: 33, isRanged: false };

  const ownBand = ctx.ownWeaponBand ?? fallbackEnemySpacing.band;
  const ownMinReach = ctx.ownWeaponMinPx ?? fallbackEnemySpacing.minReachPx;
  const ownIdealReach = ctx.ownWeaponIdealPx ?? fallbackEnemySpacing.idealReachPx;
  const ownMaxReach = ctx.ownWeaponReachPx ?? fallbackEnemySpacing.maxReachPx;
  const enemyIsRanged = ownBand === 'ranged' || ctx.hasMainRanged;

  const playerIsRanged = Boolean(
    !ctx.targetIsNpc &&
      (player.playerUsesRanged ||
        player.activeWeaponBand === 'ranged' ||
        player.isDrawingBowOrRanged)
  );
  const playerMaxReach = !ctx.targetIsNpc
    ? player.activeWeaponReachPx ?? (playerIsRanged ? 98 : 28)
    : 24;
  // Enemy is out-ranged when player's active weapon significantly exceeds enemy's own reach
  const enemyOutRangedByPlayer =
    !ctx.targetIsNpc && !enemyIsRanged && (playerIsRanged || playerMaxReach > ownMaxReach + 6);
  // Enemy holds reach advantage when its weapon comfortably out-reaches the player's active weapon
  const enemyOutReachesPlayer =
    !ctx.targetIsNpc && !playerIsRanged && ownMaxReach > playerMaxReach + 6;
  // Sweet-spot target distance: match ideal reach; if holding reach advantage, zone just outside player's tip
  const desiredMeleeSpacingPx = enemyOutReachesPlayer
    ? Math.min(ownMaxReach - 2, Math.max(ownIdealReach, playerMaxReach + 7))
    : ownIdealReach;
  // Ranged danger-close threshold expands when facing long-reach player melee weapons (spears/greatswords)
  const rangedDangerClosePx = Math.max(44, Math.min(68, playerMaxReach + 16));
  const rangedIdealMaxPx = Math.max(84, Math.min(ownMaxReach - 6, playerMaxReach + 52));

  // Determine whether shield-bearing enemies should raise frontal Physical Guard
  const raisePhysicalGuard =
    ctx.hasPhysicalShield &&
    !ctx.targetIsNpc &&
    (player.isDrawingBowOrRanged ||
      (enemyOutRangedByPlayer && playerIsRanged && dist > ownMaxReach && dist < 120) ||
      playerRushingUs ||
      (player.isAttackingOrRecovering && dist <= Math.max(46, playerMaxReach + 12)) ||
      (ctx.faction === 'camelot' && dist > 38 && dist < 110 && player.isDrawingBowOrRanged));

  // ─── 1. BOG CRAWLER (Æther Ambush Predator · Flanking + Aux Bandolier) ─────
  if (ctx.enemyType === 'bog_crawler') {
    if (canMeleeAttack) {
      // Ambush pounce when player turns away, draws bow, out-ranges crawler, heals/low HP, or breaks shield
      if (
        dist <= Math.max(46, ownMaxReach + 20) &&
        (playerFacingAway ||
          player.isDrawingBowOrRanged ||
          enemyOutRangedByPlayer ||
          playerVulnerable) &&
        isManeuverReady(ctx.cooldowns, 'flank_ambush')
      ) {
        return {
          intent: 'attack',
          moveDirX: dirX,
          moveDirY: dirY,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'flank_ambush',
            tellDurationSec: 0.62,
            attackDurationSec: 0.22,
            recoveryDurationSec: 0.72,
            maneuverCooldownSec: 5.2,
            attackCooldownSec: 2.25,
            damageMult: 1.2,
            impulseMult: 1.25,
            tellColor: '#fbbf24',
            angle,
          },
        };
      }
      // Standard mandible/khopesh lunge aligned to own weapon reach
      if (dist <= Math.max(28, ownMaxReach + 2)) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: 0.68,
            attackDurationSec: 0.2,
            recoveryDurationSec: 0.66,
            maneuverCooldownSec: 0,
            attackCooldownSec: 2.35,
            damageMult: 1.0,
            impulseMult: 1.0,
            tellColor: '#fbbf24',
            angle,
          },
        };
      }
    }

    // Mid-range rotary bandolier dart scatter when player kites (obeys ranged stagger token)
    if (
      canRangedAttack &&
      ctx.hasAuxRangedCarrier &&
      dist >= 46 &&
      dist <= 90 &&
      isManeuverReady(ctx.cooldowns, 'aux_volley')
    ) {
      return {
        intent: 'attack',
        moveDirX: 0,
        moveDirY: 0,
        moveSpeedMult: 0,
        raisePhysicalGuard: false,
        maneuver: {
          id: 'aux_volley',
          tellDurationSec: 0.66,
          attackDurationSec: 0.18,
          recoveryDurationSec: 0.62,
          maneuverCooldownSec: 5.8,
          attackCooldownSec: 2.3,
          damageMult: 0.72,
          impulseMult: 0.75,
          tellColor: '#f59e0b',
          angle,
        },
      };
    }

    // Waiting for squad melee token: orbit wide on the flank outside player weapon tip
    if (!hasMeleeAttackToken && dist < Math.max(56, playerMaxReach + 18)) {
      const holdBackDist = Math.max(38, Math.min(54, playerMaxReach + 10));
      const holdVec = normalizeVec(
        perpX * 0.92 + (dist < holdBackDist ? -dirX * 0.48 : dirX * 0.18),
        perpY * 0.92 + (dist < holdBackDist ? -dirY * 0.48 : dirY * 0.18)
      );
      return {
        intent: 'flank',
        moveDirX: holdVec.nx,
        moveDirY: holdVec.ny,
        moveSpeedMult: 0.96,
        raisePhysicalGuard: false,
      };
    }

    // Evade frontal high-momentum charges by skittering diagonally to flank
    if (playerRushingUs && dist < 58) {
      const ev = normalizeVec(perpX * 0.9 - dirX * 0.35, perpY * 0.9 - dirY * 0.35);
      return {
        intent: 'flank',
        moveDirX: ev.nx,
        moveDirY: ev.ny,
        moveSpeedMult: 1.28,
        raisePhysicalGuard: false,
      };
    }

    // Pressure out-ranged player: aggressively weave inward to jam bows, casters, and long polearms
    if (enemyOutRangedByPlayer && dist > ownIdealReach) {
      const rushVec = normalizeVec(
        dirX * 0.88 + perpX * (playerIsRanged ? 0.42 : 0.32),
        dirY * 0.88 + perpY * (playerIsRanged ? 0.42 : 0.32)
      );
      return {
        intent: 'engage',
        moveDirX: rushVec.nx,
        moveDirY: rushVec.ny,
        moveSpeedMult: player.isDrawingBowOrRanged || player.isAttackingOrRecovering ? 1.28 : 1.18,
        raisePhysicalGuard: false,
      };
    }

    // Approach along a predatory curving flank arc toward ideal weapon spacing
    const flankVec = normalizeVec(
      dirX * 0.78 + perpX * (dist < 48 ? 0.62 : 0.35),
      dirY * 0.78 + perpY * (dist < 48 ? 0.62 : 0.35)
    );
    return {
      intent: dist < 48 ? 'flank' : 'engage',
      moveDirX: dist > Math.max(17, ownMinReach) ? flankVec.nx : perpX,
      moveDirY: dist > Math.max(17, ownMinReach) ? flankVec.ny : perpY,
      moveSpeedMult: playerFacingAway ? 1.18 : 1.0,
      raisePhysicalGuard: false,
    };
  }

  // ─── 2. BOG WURM (Mire Water-Ambush Apex · Surge + Corrosive Spit) ────────
  if (ctx.enemyType === 'bog_wurm') {
    if (canMeleeAttack) {
      // Water-empowered mire surge when emerging or near water tiles
      if (
        dist <= 44 &&
        (ctx.nearWaterTile || ctx.isSubmerged || playerVulnerable) &&
        isManeuverReady(ctx.cooldowns, 'mire_surge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'mire_surge',
            tellDurationSec: 0.74,
            attackDurationSec: 0.25,
            recoveryDurationSec: 0.78,
            maneuverCooldownSec: 5.8,
            attackCooldownSec: 2.5,
            damageMult: 1.22,
            impulseMult: 1.38,
            tellColor: '#38bdf8',
            angle,
            tellLabel: 'MIRE SURGE',
          },
        };
      }
      if (dist <= 30) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: 0.76,
            attackDurationSec: 0.22,
            recoveryDurationSec: 0.72,
            maneuverCooldownSec: 0,
            attackCooldownSec: 2.55,
            damageMult: 1.0,
            impulseMult: 1.1,
            tellColor: '#38bdf8',
            angle,
          },
        };
      }
    }

    // Corrosive spit when player camps at range or holds frontal block (obeys ranged stagger token)
    if (
      canRangedAttack &&
      dist >= 38 &&
      dist <= 104 &&
      (player.isBlocking || player.isDrawingBowOrRanged || dist >= 48) &&
      isManeuverReady(ctx.cooldowns, 'corrosive_spit')
    ) {
      return {
        intent: 'attack',
        moveDirX: 0,
        moveDirY: 0,
        moveSpeedMult: 0,
        raisePhysicalGuard: false,
        maneuver: {
          id: 'corrosive_spit',
          tellDurationSec: 0.74,
          attackDurationSec: 0.2,
          recoveryDurationSec: 0.68,
          maneuverCooldownSec: 5.0,
          attackCooldownSec: 2.45,
          damageMult: 0.85,
          impulseMult: 0.85,
          tellColor: '#4ade80',
          angle,
        },
      };
    }

    // If an ally already holds the melee token, circle in water or hold mid-distance rather than stacking hitboxes
    if (!hasMeleeAttackToken && dist < 52) {
      return {
        intent: 'flank',
        moveDirX: perpX,
        moveDirY: perpY,
        moveSpeedMult: 0.82,
        raisePhysicalGuard: false,
      };
    }

    return {
      intent: ctx.nearWaterTile ? 'seek_water' : 'engage',
      moveDirX: dist > 20 ? dirX : perpX * 0.5,
      moveDirY: dist > 20 ? dirY : perpY * 0.5,
      moveSpeedMult: ctx.nearWaterTile ? 1.12 : 0.95,
      raisePhysicalGuard: false,
    };
  }

  // ─── 2B. BOG WURM QUEEN (Reliquary Brood-Matriarch Mini-Boss) ─────────────
  if (ctx.enemyType === 'bog_wurm_queen') {
    const isP2 = (ctx.bossPhase || 1) >= 2;
    const ledAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, isP2 ? 104 : 94, 0.5)
      : angle;
    const ledLungeAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, 135, 0.35)
      : angle;

    if (canAttack) {
      // Phase-2 chained follow-up: Mire Surge -> predictive 3-glob Acid Barrage
      if (ctx.comboChainPending === 'acid_barrage') {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'acid_barrage',
            tellDurationSec: 0.56,
            attackDurationSec: 0.24,
            recoveryDurationSec: 0.44,
            maneuverCooldownSec: 3.4,
            attackCooldownSec: 1.65,
            damageMult: 0.98,
            impulseMult: 0.95,
            tellColor: '#34d399',
            angle: ledAngle,
            tellLabel: 'BROOD BARRAGE!',
            consumesComboChain: true,
          },
        };
      }

      // Brood Call when below 72% HP and room brood cap not reached
      if (
        ctx.hpRatio <= 0.72 &&
        (ctx.broodSummonCd || 0) <= 0 &&
        ctx.allyCountNearby < 2 &&
        isManeuverReady(ctx.cooldowns, 'brood_call')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'brood_call',
            tellDurationSec: 0.78,
            attackDurationSec: 0.26,
            recoveryDurationSec: 0.48,
            maneuverCooldownSec: 14.0,
            attackCooldownSec: isP2 ? 1.65 : 2.0,
            damageMult: 0.9,
            impulseMult: 1.35,
            tellColor: '#a855f7',
            angle,
            tellLabel: 'BROOD CALL!',
          },
        };
      }

      // Parry-bait counter: refuse feeding basic melee into an active parry window; punish with ranged Acid Barrage
      if (
        !ctx.targetIsNpc &&
        player.isParryWindow &&
        dist <= 62 &&
        isManeuverReady(ctx.cooldowns, 'acid_barrage')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'acid_barrage',
            tellDurationSec: 0.58,
            attackDurationSec: 0.22,
            recoveryDurationSec: isP2 ? 0.42 : 0.52,
            maneuverCooldownSec: isP2 ? 3.4 : 4.2,
            attackCooldownSec: isP2 ? 1.65 : 2.05,
            damageMult: 0.95,
            impulseMult: 0.95,
            tellColor: '#34d399',
            angle: ledAngle,
            tellLabel: 'ACID FAN!',
          },
        };
      }

      // Water-empowered Mire Surge (chains into Acid Barrage in Phase 2)
      if (
        dist <= 54 &&
        (ctx.nearWaterTile || ctx.isSubmerged || playerVulnerable || isP2) &&
        isManeuverReady(ctx.cooldowns, 'mire_surge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'mire_surge',
            tellDurationSec: isP2 ? 0.58 : 0.64,
            attackDurationSec: 0.25,
            recoveryDurationSec: isP2 ? 0.42 : 0.54,
            maneuverCooldownSec: isP2 ? 3.8 : 4.6,
            attackCooldownSec: isP2 ? 1.65 : 2.05,
            damageMult: 1.22,
            impulseMult: 1.45,
            tellColor: '#a855f7',
            angle: ledLungeAngle,
            tellLabel: isP2 ? 'FRENZY SURGE!' : 'QUEEN SURGE!',
            chainNextManeuver: isP2 ? 'acid_barrage' : undefined,
          },
        };
      }

      // Predictive 3-glob Acid Barrage when player kites, blocks, or holds mid-range
      if (
        dist >= 34 &&
        dist <= 118 &&
        (player.isBlocking || player.isDrawingBowOrRanged || dist >= 44) &&
        isManeuverReady(ctx.cooldowns, 'acid_barrage')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'acid_barrage',
            tellDurationSec: isP2 ? 0.58 : 0.64,
            attackDurationSec: 0.22,
            recoveryDurationSec: isP2 ? 0.42 : 0.52,
            maneuverCooldownSec: isP2 ? 3.4 : 4.2,
            attackCooldownSec: isP2 ? 1.65 : 2.05,
            damageMult: 0.94,
            impulseMult: 0.95,
            tellColor: '#34d399',
            angle: ledAngle,
            tellLabel: 'ACID BARRAGE!',
          },
        };
      }

      if (dist <= 34 && !player.isParryWindow) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: isP2 ? 0.6 : 0.68,
            attackDurationSec: 0.24,
            recoveryDurationSec: isP2 ? 0.44 : 0.54,
            maneuverCooldownSec: 0,
            attackCooldownSec: isP2 ? 1.65 : 2.1,
            damageMult: 1.05,
            impulseMult: 1.2,
            tellColor: '#a855f7',
            angle: ledLungeAngle,
          },
        };
      }
    }

    // Evade frontal rushes or active parry windows along a swift flanking curve
    if (playerRushingUs || (!ctx.targetIsNpc && player.isParryWindow && dist < 48)) {
      const ev = normalizeVec(perpX * 0.9 - dirX * 0.25, perpY * 0.9 - dirY * 0.25);
      return {
        intent: 'flank',
        moveDirX: ev.nx,
        moveDirY: ev.ny,
        moveSpeedMult: isP2 ? 1.32 : 1.22,
        raisePhysicalGuard: false,
      };
    }

    const stalkVec = normalizeVec(
      dirX * (dist > 26 ? 0.78 : 0.2) + perpX * 0.56,
      dirY * (dist > 26 ? 0.78 : 0.2) + perpY * 0.56
    );
    return {
      intent: ctx.nearWaterTile ? 'seek_water' : 'flank',
      moveDirX: stalkVec.nx,
      moveDirY: stalkVec.ny,
      moveSpeedMult: isP2 ? 1.2 : 1.08,
      raisePhysicalGuard: false,
    };
  }

  // ─── 2C. BOG WURM HIVELORD (Deep Hive Apex Sovereign Boss) ────────────────
  if (ctx.enemyType === 'bog_wurm_hivelord') {
    const isP2 = (ctx.bossPhase || 1) >= 2;
    const ledAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, isP2 ? 114 : 102, 0.55)
      : angle;
    const ledLungeAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, 145, 0.38)
      : angle;

    if (canAttack) {
      // Phase-2 chained follow-up: Abyssal Slam -> 5-orb Acid Barrage
      if (ctx.comboChainPending === 'acid_barrage') {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'acid_barrage',
            tellDurationSec: 0.56,
            attackDurationSec: 0.26,
            recoveryDurationSec: 0.42,
            maneuverCooldownSec: 3.2,
            attackCooldownSec: 1.5,
            damageMult: 1.05,
            impulseMult: 1.1,
            tellColor: '#f43f5e',
            angle: ledAngle,
            tellLabel: 'HIVE BARRAGE!',
            consumesComboChain: true,
          },
        };
      }

      // Hive Swarm Call below 68% HP
      if (
        ctx.hpRatio <= 0.68 &&
        (ctx.broodSummonCd || 0) <= 0 &&
        ctx.allyCountNearby < 3 &&
        isManeuverReady(ctx.cooldowns, 'brood_call')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'brood_call',
            tellDurationSec: 0.8,
            attackDurationSec: 0.26,
            recoveryDurationSec: 0.46,
            maneuverCooldownSec: 16.0,
            attackCooldownSec: isP2 ? 1.5 : 1.85,
            damageMult: 1.0,
            impulseMult: 1.45,
            tellColor: '#f43f5e',
            angle,
            tellLabel: 'HIVE SWARM CALL!',
          },
        };
      }

      // Guard-crushing Abyssal Mire Slam when close, blocking, parrying, or vulnerable
      if (
        dist <= 62 &&
        (player.isBlocking || player.isParryWindow || playerVulnerable || dist <= 46 || isP2) &&
        isManeuverReady(ctx.cooldowns, 'abyssal_slam')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'abyssal_slam',
            tellDurationSec: isP2 ? 0.62 : 0.68,
            attackDurationSec: 0.26,
            recoveryDurationSec: isP2 ? 0.44 : 0.54,
            maneuverCooldownSec: isP2 ? 3.8 : 4.6,
            attackCooldownSec: isP2 ? 1.5 : 1.85,
            damageMult: 1.28,
            impulseMult: 1.65,
            tellColor: '#f43f5e',
            angle: ledLungeAngle,
            tellLabel: 'ABYSSAL SLAM!',
            chainNextManeuver: isP2 ? 'acid_barrage' : undefined,
          },
        };
      }

      // Velocity-led 5-orb Acid Barrage across mid/long range
      if (
        dist >= 36 &&
        dist <= 136 &&
        isManeuverReady(ctx.cooldowns, 'acid_barrage')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'acid_barrage',
            tellDurationSec: isP2 ? 0.58 : 0.64,
            attackDurationSec: 0.24,
            recoveryDurationSec: isP2 ? 0.42 : 0.52,
            maneuverCooldownSec: isP2 ? 3.2 : 4.0,
            attackCooldownSec: isP2 ? 1.5 : 1.85,
            damageMult: 1.0,
            impulseMult: 1.05,
            tellColor: '#38bdf8',
            angle: ledAngle,
            tellLabel: 'HIVE BARRAGE!',
          },
        };
      }

      if (dist <= 38) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: isP2 ? 0.58 : 0.66,
            attackDurationSec: 0.26,
            recoveryDurationSec: isP2 ? 0.42 : 0.52,
            maneuverCooldownSec: 0,
            attackCooldownSec: isP2 ? 1.5 : 1.85,
            damageMult: 1.1,
            impulseMult: 1.32,
            tellColor: '#38bdf8',
            angle: ledLungeAngle,
          },
        };
      }
    }

    // Relentless apex pressure with slight flanking weave
    const apexVec = normalizeVec(
      dirX * 0.85 + perpX * (dist < 48 ? 0.45 : 0.25),
      dirY * 0.85 + perpY * (dist < 48 ? 0.45 : 0.25)
    );
    return {
      intent: 'engage',
      moveDirX: dist > 22 ? apexVec.nx : perpX,
      moveDirY: dist > 22 ? apexVec.ny : perpY,
      moveSpeedMult: isP2 ? 1.24 : 1.1,
      raisePhysicalGuard: false,
    };
  }

  // ─── 3. ORC SCOUT (Novarin Skirmisher · Off-Beat Volley + 1-Use Stationary Mend Flask)
  if (ctx.enemyType === 'orc_scout') {
    const hasFlaskCharge = (ctx.healCharges ?? 0) > 0;
    const canStartFlask =
      hasFlaskCharge &&
      ctx.hpRatio < 0.55 &&
      (ctx.healLockoutTimer ?? 0) <= 0 &&
      (ctx.recentDamageTimer ?? 0) <= 0;

    // 1 finite stationary Mend Flask cast: NEVER heals while moving; must space out first, then commit stationary
    if (canStartFlask) {
      const behindVanguard =
        Boolean(ctx.vanguardAlly) &&
        ctx.vanguardAlly!.dist < 56 &&
        dist >= 34;
      if (dist >= 48 || behindVanguard) {
        return {
          intent: 'retreat_heal',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'flask_mend',
            tellDurationSec: 1.15,
            attackDurationSec: 0.14,
            recoveryDurationSec: 0.42,
            maneuverCooldownSec: 8.0,
            attackCooldownSec: 1.8,
            damageMult: 0,
            impulseMult: 0,
            tellColor: '#4ade80',
            angle,
            tellLabel: 'MEND FLASK',
          },
        };
      }

      // Too close to safely drink: disengage behind a living Orc Warrior or away from threat (0 HP healed while moving)
      if (ctx.vanguardAlly && ctx.vanguardAlly.dist < 110) {
        const behindAllyX = ctx.vanguardAlly.x - dirX * 26;
        const behindAllyY = ctx.vanguardAlly.y - dirY * 26;
        const ret = normalizeVec(behindAllyX - ctx.x, behindAllyY - ctx.y);
        return {
          intent: 'kite',
          moveDirX: ret.nx,
          moveDirY: ret.ny,
          moveSpeedMult: 1.12,
          raisePhysicalGuard: false,
        };
      }
      return {
        intent: 'kite',
        moveDirX: -dirX,
        moveDirY: -dirY,
        moveSpeedMult: 1.08,
        raisePhysicalGuard: false,
      };
    }

    // Close-quarters snap suppression burst when rushed point-blank (obeys ranged stagger token)
    if (
      canRangedAttack &&
      dist <= 40 &&
      isManeuverReady(ctx.cooldowns, 'suppression_burst')
    ) {
      return {
        intent: 'attack',
        moveDirX: 0,
        moveDirY: 0,
        moveSpeedMult: 0,
        raisePhysicalGuard: false,
        maneuver: {
          id: 'suppression_burst',
          tellDurationSec: 0.62,
          attackDurationSec: 0.18,
          recoveryDurationSec: 0.58,
          maneuverCooldownSec: 5.5,
          attackCooldownSec: 2.4,
          damageMult: 0.76,
          impulseMult: 0.82,
          tellColor: '#fb923c',
          angle,
        },
      };
    }

    // Trigger rapid 3-arrow suppression fan on off-beat when player draws bow, breaks shield, or charges
    if (
      canRangedAttack &&
      dist <= 104 &&
      (player.isDrawingBowOrRanged || playerVulnerable || playerRushingUs) &&
      (feats.has('suppression_chainfire') || feats.has('mounted_archer_specialist')) &&
      isManeuverReady(ctx.cooldowns, 'suppression_burst')
    ) {
      return {
        intent: 'attack',
        moveDirX: 0,
        moveDirY: 0,
        moveSpeedMult: 0,
        raisePhysicalGuard: false,
        maneuver: {
          id: 'suppression_burst',
          tellDurationSec: 0.68,
          attackDurationSec: 0.2,
          recoveryDurationSec: 0.62,
          maneuverCooldownSec: 5.4,
          attackCooldownSec: 2.6,
          damageMult: 0.78,
          impulseMult: 0.85,
          tellColor: '#f97316',
          angle,
        },
      };
    }

    // Disciplined aimed shot staggered off-beat from frontline Warrior swings
    if (canRangedAttack && dist <= 98) {
      return {
        intent: 'attack',
        moveDirX: 0,
        moveDirY: 0,
        moveSpeedMult: 0,
        raisePhysicalGuard: false,
        maneuver: {
          id: 'primary_strike',
          tellDurationSec: 0.68,
          attackDurationSec: 0.18,
          recoveryDurationSec: 0.58,
          maneuverCooldownSec: 0,
          attackCooldownSec: 2.6,
          damageMult: 1.0,
          impulseMult: 1.0,
          tellColor: '#fb923c',
          angle,
        },
      };
    }

    // Weapon-spacing kite: respect player's active melee weapon reach (extra buffer vs spears/greatswords)
    if ((playerRushingUs && dist < Math.max(64, rangedDangerClosePx + 14)) || dist < rangedDangerClosePx) {
      const kiteVec = normalizeVec(-dirX * 0.8 + perpX * 0.6, -dirY * 0.8 + perpY * 0.6);
      return {
        intent: 'kite',
        moveDirX: kiteVec.nx,
        moveDirY: kiteVec.ny,
        moveSpeedMult: playerRushingUs ? 1.2 : 0.96,
        raisePhysicalGuard: false,
      };
    }

    if (dist > rangedIdealMaxPx) {
      const adv = normalizeVec(dirX * 0.85 + perpX * 0.35, dirY * 0.85 + perpY * 0.35);
      return {
        intent: 'engage',
        moveDirX: adv.nx,
        moveDirY: adv.ny,
        moveSpeedMult: playerIsRanged ? 1.02 : 0.88,
        raisePhysicalGuard: false,
      };
    }

    return {
      intent: 'flank',
      moveDirX: perpX,
      moveDirY: perpY,
      moveSpeedMult: 0.78,
      raisePhysicalGuard: false,
    };
  }

  // ─── 4. ORC WARRIOR & MIRE CHIEFTAIN GORGATH (Ichor Raider / Iron Tarkhan) ─
  if (ctx.enemyType === 'orc_warrior') {
    const screenTarget = ctx.channelingHealAlly || ctx.woundedAlly;
    // Lore & Duo Role: Actively body-block between player and a channeling/wounded Orc Scout with shield raised
    if (
      screenTarget &&
      screenTarget.type === 'orc_scout' &&
      dist > 30
    ) {
      const midX = (screenTarget.x + ctx.targetX) * 0.5;
      const midY = (screenTarget.y + ctx.targetY) * 0.5;
      const toScreen = normalizeVec(midX - ctx.x, midY - ctx.y);
      if (Math.hypot(midX - ctx.x, midY - ctx.y) > 10) {
        return {
          intent: 'screen_ally',
          moveDirX: toScreen.nx,
          moveDirY: toScreen.ny,
          moveSpeedMult: ctx.channelingHealAlly ? 1.22 : 1.12,
          raisePhysicalGuard: true,
        };
      }
    }

    const warriorCanMelee = isGorgath ? canAttack : canMeleeAttack;
    const warriorCanRanged = isGorgath ? canAttack : canRangedAttack;

    if (warriorCanMelee) {
      // Gorgath signature feat: Avalanche Surge (rush + shockwave + ordnance)
      if (
        (isGorgath || feats.has('avalanche_surge')) &&
        dist <= 78 &&
        (playerVulnerable || ctx.hpRatio <= 0.65 || player.isBlocking) &&
        isManeuverReady(ctx.cooldowns, 'avalanche_surge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'avalanche_surge',
            tellDurationSec: 0.86,
            attackDurationSec: 0.28,
            recoveryDurationSec: 0.78,
            maneuverCooldownSec: 7.0,
            attackCooldownSec: 2.5,
            damageMult: 1.25,
            impulseMult: 1.6,
            tellColor: '#ef4444',
            angle,
            tellLabel: 'AVALANCHE SURGE!',
          },
        };
      }

      // Block-breaker heavy overhead chop with distinct crimson telegraph & generous punish window on whiff
      if (
        dist <= 40 &&
        !ctx.targetIsNpc &&
        (player.isBlocking || playerVulnerable) &&
        isManeuverReady(ctx.cooldowns, 'guard_break_slam')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'guard_break_slam',
            tellDurationSec: 0.88,
            attackDurationSec: 0.24,
            recoveryDurationSec: 0.82,
            maneuverCooldownSec: 5.4,
            attackCooldownSec: 2.55,
            damageMult: 1.2,
            impulseMult: 1.52,
            tellColor: '#ef4444',
            angle,
            tellLabel: 'GUARD CRUSH',
          },
        };
      }

      // Standard Skjaldborg axe cleave aligned to own weapon reach
      if (dist <= Math.max(32, ownMaxReach)) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: 0.76,
            attackDurationSec: 0.24,
            recoveryDurationSec: 0.7,
            maneuverCooldownSec: 0,
            attackCooldownSec: 2.5,
            damageMult: 1.0,
            impulseMult: 1.15,
            tellColor: '#f97316',
            angle,
          },
        };
      }
    }

    // Dorsal Carrier/Launcher volley when player kites at mid-range (obeys ranged stagger token)
    if (
      warriorCanRanged &&
      ctx.hasAuxRangedCarrier &&
      dist >= 48 &&
      dist <= 108 &&
      isManeuverReady(ctx.cooldowns, 'aux_volley')
    ) {
      return {
        intent: 'attack',
        moveDirX: 0,
        moveDirY: 0,
        moveSpeedMult: 0,
        raisePhysicalGuard: false,
        maneuver: {
          id: 'aux_volley',
          tellDurationSec: 0.78,
          attackDurationSec: 0.22,
          recoveryDurationSec: 0.64,
          maneuverCooldownSec: isGorgath ? 4.8 : 6.0,
          attackCooldownSec: 2.45,
          damageMult: isGorgath ? 0.92 : 0.78,
          impulseMult: 1.1,
          tellColor: '#fb923c',
          angle,
          tellLabel: isGorgath ? 'AVALANCHE SALVO' : undefined,
        },
      };
    }

    // If an ally holds the melee token, brace behind shield and hold outside player's tip
    if (!isGorgath && !hasMeleeAttackToken && dist < Math.max(52, playerMaxReach + 16)) {
      const braceVec = normalizeVec(
        perpX * 0.88 + (dist < playerMaxReach + 6 ? -dirX * 0.42 : 0),
        perpY * 0.88 + (dist < playerMaxReach + 6 ? -dirY * 0.42 : 0)
      );
      return {
        intent: 'hold_guard',
        moveDirX: braceVec.nx,
        moveDirY: braceVec.ny,
        moveSpeedMult: 0.72,
        raisePhysicalGuard: ctx.hasPhysicalShield,
      };
    }

    // Weapon-spacing pressure when out-ranged by player (bows/casters/spears): advance angled behind shield
    if (enemyOutRangedByPlayer && dist > ownIdealReach) {
      const pressVec = normalizeVec(dirX * 0.9 + perpX * 0.34, dirY * 0.9 + perpY * 0.34);
      return {
        intent: raisePhysicalGuard ? 'hold_guard' : 'engage',
        moveDirX: pressVec.nx,
        moveDirY: pressVec.ny,
        moveSpeedMult: raisePhysicalGuard ? 0.94 : 1.18,
        raisePhysicalGuard,
      };
    }

    // Match ideal sweet-spot reach when holding weapon reach advantage
    if (enemyOutReachesPlayer && dist < ownMinReach) {
      const spaceBack = normalizeVec(-dirX * 0.6 + perpX * 0.78, -dirY * 0.6 + perpY * 0.78);
      return {
        intent: 'flank',
        moveDirX: spaceBack.nx,
        moveDirY: spaceBack.ny,
        moveSpeedMult: 0.9,
        raisePhysicalGuard,
      };
    }

    return {
      intent: raisePhysicalGuard ? 'hold_guard' : 'engage',
      moveDirX: dist > desiredMeleeSpacingPx - 4 ? dirX : perpX * 0.65,
      moveDirY: dist > desiredMeleeSpacingPx - 4 ? dirY : perpY * 0.65,
      moveSpeedMult: raisePhysicalGuard ? 0.78 : playerVulnerable ? 1.14 : 1.0,
      raisePhysicalGuard,
    };
  }

  // ─── 5A. CAMELOT PHALANX KNIGHT (24x24 Percival Line · Scutum Charge + Corona Pulse + Pike Wave)
  if (ctx.enemyType === 'camelot_knight') {
    if (canMeleeAttack) {
      // Customizable Corona shockwave pulse when rushed up close
      if (
        dist <= 34 &&
        (playerRushingUs || player.isAttackingOrRecovering || ctx.shieldRatio < 0.4) &&
        isManeuverReady(ctx.cooldowns, 'corona_pulse')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'corona_pulse',
            tellDurationSec: 0.72,
            attackDurationSec: 0.24,
            recoveryDurationSec: 0.72,
            maneuverCooldownSec: 6.2,
            attackCooldownSec: 2.45,
            damageMult: 1.05,
            impulseMult: 1.35,
            tellColor: '#38bdf8',
            angle,
            tellLabel: 'CORONA PULSE',
          },
        };
      }

      // Scutum Shield Charge to punish passive blocking, ranged draws, or kiting
      if (
        dist >= 32 &&
        dist <= 78 &&
        (player.isBlocking ||
          player.isDrawingBowOrRanged ||
          enemyOutRangedByPlayer ||
          playerVulnerable) &&
        isManeuverReady(ctx.cooldowns, 'shield_charge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'shield_charge',
            tellDurationSec: 0.78,
            attackDurationSec: 0.26,
            recoveryDurationSec: 0.78,
            maneuverCooldownSec: 5.8,
            attackCooldownSec: 2.45,
            damageMult: 1.12,
            impulseMult: 1.48,
            tellColor: '#60a5fa',
            angle,
            tellLabel: 'SCUTUM CHARGE',
          },
        };
      }

      if (dist <= Math.max(36, ownMaxReach)) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: 0.78,
            attackDurationSec: 0.24,
            recoveryDurationSec: 0.68,
            maneuverCooldownSec: 0,
            attackCooldownSec: 2.45,
            damageMult: 1.0,
            impulseMult: 1.12,
            tellColor: '#60a5fa',
            angle,
          },
        };
      }
    }

    // Pike radiant wave when player kites beyond spear reach
    if (
      canRangedAttack &&
      dist >= 50 &&
      dist <= 108 &&
      isManeuverReady(ctx.cooldowns, 'radiant_cleave')
    ) {
      return {
        intent: 'attack',
        moveDirX: 0,
        moveDirY: 0,
        moveSpeedMult: 0,
        raisePhysicalGuard: true,
        maneuver: {
          id: 'radiant_cleave',
          tellDurationSec: 0.72,
          attackDurationSec: 0.22,
          recoveryDurationSec: 0.64,
          maneuverCooldownSec: 5.6,
          attackCooldownSec: 2.4,
          damageMult: 0.85,
          impulseMult: 0.9,
          tellColor: '#93c5fd',
          angle,
          tellLabel: 'PIKE WAVE',
        },
      };
    }

    if (!hasMeleeAttackToken && dist < Math.max(56, playerMaxReach + 16)) {
      const wallVec = normalizeVec(
        perpX * 0.88 + (dist < playerMaxReach + 8 ? -dirX * 0.45 : 0),
        perpY * 0.88 + (dist < playerMaxReach + 8 ? -dirY * 0.45 : 0)
      );
      return {
        intent: 'hold_guard',
        moveDirX: wallVec.nx,
        moveDirY: wallVec.ny,
        moveSpeedMult: 0.74,
        raisePhysicalGuard: true,
      };
    }

    if (enemyOutRangedByPlayer && dist > ownIdealReach) {
      const closeVec = normalizeVec(dirX * 0.92 + perpX * 0.3, dirY * 0.92 + perpY * 0.3);
      return {
        intent: raisePhysicalGuard ? 'hold_guard' : 'engage',
        moveDirX: closeVec.nx,
        moveDirY: closeVec.ny,
        moveSpeedMult: raisePhysicalGuard ? 0.92 : 1.15,
        raisePhysicalGuard,
      };
    }

    if (enemyOutReachesPlayer && dist < desiredMeleeSpacingPx - 6) {
      const footsiesVec = normalizeVec(-dirX * 0.68 + perpX * 0.72, -dirY * 0.68 + perpY * 0.72);
      return {
        intent: 'flank',
        moveDirX: footsiesVec.nx,
        moveDirY: footsiesVec.ny,
        moveSpeedMult: 0.88,
        raisePhysicalGuard,
      };
    }

    return {
      intent: raisePhysicalGuard ? 'hold_guard' : 'engage',
      moveDirX: dist > desiredMeleeSpacingPx - 3 ? dirX : perpX * 0.6,
      moveDirY: dist > desiredMeleeSpacingPx - 3 ? dirY : perpY * 0.6,
      moveSpeedMult: raisePhysicalGuard ? 0.78 : 1.0,
      raisePhysicalGuard,
    };
  }

  // ─── 5B. CAMELOT DUELIST KNIGHT (24x24 Tristan Line · Buckler Riposte + Radiant Cleave)
  if (ctx.enemyType === 'camelot_duelist_knight') {
    if (canMeleeAttack) {
      // Buckler-backed Counter-Lunge punishing player attacks, bow draws, or vulnerability
      if (
        dist <= 46 &&
        !ctx.targetIsNpc &&
        (player.isAttackingOrRecovering || playerVulnerable || playerRushingUs) &&
        isManeuverReady(ctx.cooldowns, 'counter_lunge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'counter_lunge',
            tellDurationSec: 0.6,
            attackDurationSec: 0.22,
            recoveryDurationSec: 0.52,
            maneuverCooldownSec: 4.8,
            attackCooldownSec: 1.85,
            damageMult: 1.12,
            impulseMult: 1.2,
            tellColor: '#fde047',
            angle,
            tellLabel: 'RIPOSTE LUNGE',
          },
        };
      }

      if (dist <= Math.max(33, ownMaxReach)) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: 0.66,
            attackDurationSec: 0.22,
            recoveryDurationSec: 0.56,
            maneuverCooldownSec: 0,
            attackCooldownSec: 2.1,
            damageMult: 1.0,
            impulseMult: 1.05,
            tellColor: '#fbbf24',
            angle,
          },
        };
      }
    }

    // Conduit-Vented Crossguard beam wave to punish kiting or defensive turtling
    if (
      canRangedAttack &&
      dist >= 46 &&
      dist <= 108 &&
      (player.isBlocking || enemyOutRangedByPlayer || !hasMeleeAttackToken) &&
      isManeuverReady(ctx.cooldowns, 'radiant_cleave')
    ) {
      return {
        intent: 'attack',
        moveDirX: 0,
        moveDirY: 0,
        moveSpeedMult: 0,
        raisePhysicalGuard: false,
        maneuver: {
          id: 'radiant_cleave',
          tellDurationSec: 0.66,
          attackDurationSec: 0.22,
          recoveryDurationSec: 0.58,
          maneuverCooldownSec: 5.0,
          attackCooldownSec: 2.1,
          damageMult: 0.9,
          impulseMult: 0.95,
          tellColor: '#fbbf24',
          angle,
          tellLabel: 'RADIANT CLEAVE',
        },
      };
    }

    // Agile duelist strafe when waiting on melee token or angling around shields
    if (!hasMeleeAttackToken || player.isBlocking) {
      const flankVec = normalizeVec(
        perpX * 0.92 + (dist > 54 ? dirX * 0.42 : dist < 32 ? -dirX * 0.35 : 0),
        perpY * 0.92 + (dist > 54 ? dirY * 0.42 : dist < 32 ? -dirY * 0.35 : 0)
      );
      return {
        intent: 'flank',
        moveDirX: flankVec.nx,
        moveDirY: flankVec.ny,
        moveSpeedMult: 1.05,
        raisePhysicalGuard: playerIsRanged,
      };
    }

    const pressVec = normalizeVec(dirX * 0.88 + perpX * 0.45, dirY * 0.88 + perpY * 0.45);
    return {
      intent: 'engage',
      moveDirX: dist > desiredMeleeSpacingPx - 4 ? pressVec.nx : perpX * 0.72,
      moveDirY: dist > desiredMeleeSpacingPx - 4 ? pressVec.ny : perpY * 0.72,
      moveSpeedMult: playerVulnerable ? 1.18 : 1.04,
      raisePhysicalGuard: raisePhysicalGuard && dist > 38,
    };
  }

  // ─── 5C. CAMELOT SIEGE KNIGHT (24x24 Bors Line · Guard-Break Slam + Tower Charge + Lunge)
  if (ctx.enemyType === 'camelot_siege_knight') {
    if (canMeleeAttack) {
      // Piercing Execution Lunge against staggered, shield-broken, or recovering pilots (no Phase 2)
      if (
        dist >= 24 &&
        dist <= 58 &&
        !ctx.targetIsNpc &&
        (playerVulnerable || player.isAttackingOrRecovering) &&
        isManeuverReady(ctx.cooldowns, 'execution_lunge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'execution_lunge',
            tellDurationSec: 0.76,
            attackDurationSec: 0.25,
            recoveryDurationSec: 0.76,
            maneuverCooldownSec: 6.2,
            attackCooldownSec: 2.4,
            damageMult: 1.18,
            impulseMult: 1.45,
            tellColor: '#c084fc',
            angle,
            tellLabel: 'SIEGE LUNGE',
          },
        };
      }

      // Tower Shield Charge against ranged or distant pilots
      if (
        dist >= 32 &&
        dist <= 76 &&
        (player.isDrawingBowOrRanged || enemyOutRangedByPlayer || player.isBlocking) &&
        isManeuverReady(ctx.cooldowns, 'shield_charge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'shield_charge',
            tellDurationSec: 0.8,
            attackDurationSec: 0.25,
            recoveryDurationSec: 0.78,
            maneuverCooldownSec: 5.8,
            attackCooldownSec: 2.4,
            damageMult: 1.12,
            impulseMult: 1.52,
            tellColor: '#b8a4ff',
            angle,
            tellLabel: 'TOWER CHARGE',
          },
        };
      }

      // Guard-Break Slam when pilot holds shield or presses close
      if (
        dist <= 34 &&
        (player.isBlocking || dist <= 26) &&
        isManeuverReady(ctx.cooldowns, 'guard_break_slam')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'guard_break_slam',
            tellDurationSec: 0.84,
            attackDurationSec: 0.25,
            recoveryDurationSec: 0.74,
            maneuverCooldownSec: 5.4,
            attackCooldownSec: 2.4,
            damageMult: 1.15,
            impulseMult: 1.55,
            tellColor: '#c084fc',
            angle,
            tellLabel: 'GUARD SLAM',
          },
        };
      }

      if (dist <= Math.max(32, ownMaxReach)) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: 0.8,
            attackDurationSec: 0.25,
            recoveryDurationSec: 0.7,
            maneuverCooldownSec: 0,
            attackCooldownSec: 2.4,
            damageMult: 1.0,
            impulseMult: 1.25,
            tellColor: '#b8a4ff',
            angle,
          },
        };
      }
    }

    if (!hasMeleeAttackToken && dist < Math.max(54, playerMaxReach + 14)) {
      const holdVec = normalizeVec(
        perpX * 0.82 + (dist < playerMaxReach + 8 ? -dirX * 0.42 : 0),
        perpY * 0.82 + (dist < playerMaxReach + 8 ? -dirY * 0.42 : 0)
      );
      return {
        intent: 'hold_guard',
        moveDirX: holdVec.nx,
        moveDirY: holdVec.ny,
        moveSpeedMult: 0.72,
        raisePhysicalGuard: true,
      };
    }

    return {
      intent: raisePhysicalGuard ? 'hold_guard' : 'engage',
      moveDirX: dist > desiredMeleeSpacingPx - 4 ? dirX : perpX * 0.55,
      moveDirY: dist > desiredMeleeSpacingPx - 4 ? dirY : perpY * 0.55,
      moveSpeedMult: raisePhysicalGuard ? 0.76 : playerVulnerable ? 1.12 : 0.98,
      raisePhysicalGuard: raisePhysicalGuard || playerIsRanged,
    };
  }

  // ─── 6. SIR PERCIVAL (Phalanx Guardian · Screen + Scutum Charge + Corona) ─
  if (ctx.enemyType === 'percival_knight') {
    const isP2 = (ctx.bossPhase || 1) >= 2;
    const ledChargeAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, 130, 0.38)
      : angle;
    const ledWaveAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, 108, 0.5)
      : angle;

    // Lore: Screen wounded Camelot comrades with Scutum wall
    if (ctx.woundedAlly && dist > 38) {
      const screenX = (ctx.woundedAlly.x + ctx.targetX) * 0.5;
      const screenY = (ctx.woundedAlly.y + ctx.targetY) * 0.5;
      if (Math.hypot(screenX - ctx.x, screenY - ctx.y) > 12) {
        const sc = normalizeVec(screenX - ctx.x, screenY - ctx.y);
        return {
          intent: 'screen_ally',
          moveDirX: sc.nx,
          moveDirY: sc.ny,
          moveSpeedMult: isP2 ? 1.28 : 1.2,
          raisePhysicalGuard: true,
        };
      }
    }

    if (canAttack) {
      // Phase-2 combo chain: Phalanx Charge -> Radiant Corona (if close) or Radiant Cleave (if player backed out)
      if (ctx.comboChainPending === 'corona_pulse') {
        if (dist <= 44) {
          return {
            intent: 'attack',
            moveDirX: 0,
            moveDirY: 0,
            moveSpeedMult: 0,
            raisePhysicalGuard: true,
            maneuver: {
              id: 'corona_pulse',
              tellDurationSec: 0.56,
              attackDurationSec: 0.26,
              recoveryDurationSec: 0.46,
              maneuverCooldownSec: 4.5,
              attackCooldownSec: 1.65,
              damageMult: 1.15,
              impulseMult: 1.55,
              tellColor: '#38bdf8',
              angle,
              tellLabel: 'CORONA FINISH!',
              consumesComboChain: true,
            },
          };
        }
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'radiant_cleave',
            tellDurationSec: 0.58,
            attackDurationSec: 0.24,
            recoveryDurationSec: 0.42,
            maneuverCooldownSec: 3.6,
            attackCooldownSec: 1.65,
            damageMult: 1.0,
            impulseMult: 1.1,
            tellColor: '#fde047',
            angle: ledWaveAngle,
            tellLabel: 'RADIANT PURSUIT!',
            consumesComboChain: true,
          },
        };
      }

      // TI-350 Radiant Corona close-range pulse counter against point-blank rushes or parry baiting
      if (
        dist <= 38 &&
        (playerRushingUs || player.isAttackingOrRecovering || player.isParryWindow) &&
        isManeuverReady(ctx.cooldowns, 'corona_pulse')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'corona_pulse',
            tellDurationSec: isP2 ? 0.58 : 0.64,
            attackDurationSec: 0.26,
            recoveryDurationSec: isP2 ? 0.44 : 0.52,
            maneuverCooldownSec: isP2 ? 4.4 : 5.2,
            attackCooldownSec: isP2 ? 1.65 : 2.05,
            damageMult: 1.12,
            impulseMult: 1.5,
            tellColor: '#38bdf8',
            angle,
            tellLabel: 'RADIANT CORONA!',
          },
        };
      }

      // Shield Charge to punish passive guard, mid-range bow draw, or vulnerable openings
      if (
        feats.has('md_1_2_shield_bash') &&
        dist >= 30 &&
        dist <= 92 &&
        (player.isBlocking || player.isDrawingBowOrRanged || playerVulnerable || isP2) &&
        isManeuverReady(ctx.cooldowns, 'shield_charge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'shield_charge',
            tellDurationSec: isP2 ? 0.64 : 0.72,
            attackDurationSec: 0.28,
            recoveryDurationSec: isP2 ? 0.46 : 0.56,
            maneuverCooldownSec: isP2 ? 4.0 : 4.8,
            attackCooldownSec: isP2 ? 0.55 : 2.1,
            damageMult: 1.24,
            impulseMult: 1.62,
            tellColor: '#93c5fd',
            angle: ledChargeAngle,
            tellLabel: isP2 ? 'OVERDRIVE CHARGE!' : 'PHALANX CHARGE!',
            chainNextManeuver: isP2 ? 'corona_pulse' : undefined,
          },
        };
      }

      // Radiant Cleave pike beam wave if player kites at range or holds parry window
      if (
        feats.has('md_6_3a_radiant_cleave') &&
        ((dist >= 46 && dist <= 132) || (player.isParryWindow && dist <= 56)) &&
        isManeuverReady(ctx.cooldowns, 'radiant_cleave')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'radiant_cleave',
            tellDurationSec: isP2 ? 0.6 : 0.68,
            attackDurationSec: 0.24,
            recoveryDurationSec: isP2 ? 0.4 : 0.5,
            maneuverCooldownSec: isP2 ? 3.5 : 4.2,
            attackCooldownSec: isP2 ? 1.65 : 2.05,
            damageMult: 0.98,
            impulseMult: 1.1,
            tellColor: '#fde047',
            angle: ledWaveAngle,
          },
        };
      }

      if (dist <= 38 && !player.isParryWindow) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: isP2 ? 0.64 : 0.72,
            attackDurationSec: 0.28,
            recoveryDurationSec: isP2 ? 0.48 : 0.58,
            maneuverCooldownSec: 0,
            attackCooldownSec: isP2 ? 1.65 : 2.15,
            damageMult: 1.05,
            impulseMult: 1.3,
            tellColor: '#93c5fd',
            angle: ledChargeAngle,
          },
        };
      }
    }

    // Hold shield guard and strafe if player is baiting a parry
    if (!ctx.targetIsNpc && player.isParryWindow && dist <= 46) {
      return {
        intent: 'hold_guard',
        moveDirX: perpX,
        moveDirY: perpY,
        moveSpeedMult: isP2 ? 1.12 : 0.95,
        raisePhysicalGuard: true,
      };
    }

    return {
      intent: raisePhysicalGuard ? 'hold_guard' : 'engage',
      moveDirX: dist > 22 ? dirX : perpX * 0.4,
      moveDirY: dist > 22 ? dirY : perpY * 0.4,
      moveSpeedMult: raisePhysicalGuard ? (isP2 ? 1.0 : 0.9) : isP2 ? 1.22 : 1.1,
      raisePhysicalGuard,
    };
  }

  // ─── 6B. SIR BEDIVERE (Camelot Vanguard & Cataphract · Sarissa Pike, Shield & Radiant Corona) ─
  if (ctx.enemyType === 'bedivere_knight') {
    const isP2 = (ctx.bossPhase || 1) >= 2;
    const isHard = ctx.bossTier === 'hard';
    const hasShield = !ctx.bossShieldDropped && !isP2;
    const ledThrustAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, isP2 ? 156 : 138, 0.34)
      : angle;
    const ledWaveAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, isHard ? 132 : 118, 0.42)
      : angle;

    if (canAttack) {
      // Queued combo follow-up steps (Phase 1: 3-5 hit disciplined thrust/bash; Phase 2: 3-7 hit charge/cleave)
      if (ctx.comboChainPending === 'shield_bash_strike' && hasShield) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'shield_bash_strike',
            tellDurationSec: 0.52,
            attackDurationSec: 0.22,
            recoveryDurationSec: 0.32,
            maneuverCooldownSec: 2.8,
            attackCooldownSec: 1.2,
            damageMult: 0.85,
            impulseMult: 1.25,
            tellColor: '#fbbf24',
            angle: ledThrustAngle,
            tellLabel: 'SHIELD BASH!',
            consumesComboChain: true,
          },
        };
      }

      if (ctx.comboChainPending === 'sarissa_charge') {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'sarissa_charge',
            tellDurationSec: isP2 ? 0.5 : 0.56,
            attackDurationSec: 0.22,
            recoveryDurationSec: isP2 ? 0.26 : 0.36,
            maneuverCooldownSec: isP2 ? 2.1 : 3.2,
            attackCooldownSec: isP2 ? 0.95 : 1.35,
            damageMult: isP2 ? 1.12 : 0.85,
            impulseMult: isP2 ? 1.25 : 1.05,
            tellColor: '#38bdf8',
            angle: ledThrustAngle,
            tellLabel: isP2 ? 'LANCER CHARGE!' : 'PIKE ADVANCE!',
            consumesComboChain: true,
          },
        };
      }

      if (ctx.comboChainPending === 'radiant_cleave' || ctx.comboChainPending === 'vigil_cleave') {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: isHard ? 'radiant_cleave' : 'vigil_cleave',
            tellDurationSec: 0.52,
            attackDurationSec: 0.22,
            recoveryDurationSec: 0.28,
            maneuverCooldownSec: 2.8,
            attackCooldownSec: 1.05,
            damageMult: isHard ? 1.1 : 1.0,
            impulseMult: 1.15,
            tellColor: '#38bdf8',
            angle: ledWaveAngle,
            tellLabel: 'RADIANT CLEAVE!',
            consumesComboChain: true,
          },
        };
      }

      if (ctx.comboChainPending === 'sarissa_thrust') {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: hasShield,
          maneuver: {
            id: 'sarissa_thrust',
            tellDurationSec: isP2 ? 0.5 : 0.58,
            attackDurationSec: 0.22,
            recoveryDurationSec: isP2 ? 0.28 : 0.36,
            maneuverCooldownSec: 1.2,
            attackCooldownSec: isP2 ? 1.0 : 1.35,
            damageMult: 1.0,
            impulseMult: isP2 ? 1.0 : 0.85,
            tellColor: '#a5f3fc',
            angle: ledThrustAngle,
            consumesComboChain: true,
          },
        };
      }

      // Action 4: Phase 1 Timed Parry (0.34s) or Phase 2 Reinforced Counter-Brace against close swings
      if (
        dist <= 52 &&
        player.isAttackingOrRecovering &&
        isManeuverReady(ctx.cooldowns, 'counter_brace')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: hasShield,
          maneuver: {
            id: 'counter_brace',
            tellDurationSec: isP2 ? 0.44 : 0.48,
            attackDurationSec: 0.2,
            recoveryDurationSec: isP2 ? 0.26 : 0.32,
            maneuverCooldownSec: isP2 ? 3.2 : 3.8,
            attackCooldownSec: isP2 ? 1.05 : 1.35,
            damageMult: isP2 ? 1.1 : 0.9,
            impulseMult: isP2 ? 1.25 : 1.05,
            tellColor: isP2 ? '#38bdf8' : '#a5f3fc',
            angle,
            tellLabel: isP2 ? 'COUNTER-BRACE!' : 'TIMED PARRY!',
          },
        };
      }

      // Phase 2 aggressive forward charge (or gap-closer against kiting ranged targets)
      if (
        dist > (isP2 ? 36 : 56) &&
        dist <= (isP2 ? 148 : 132) &&
        isManeuverReady(ctx.cooldowns, 'sarissa_charge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'sarissa_charge',
            tellDurationSec: isP2 ? 0.52 : 0.6,
            attackDurationSec: 0.24,
            recoveryDurationSec: isP2 ? 0.28 : 0.38,
            maneuverCooldownSec: isP2 ? 2.2 : 3.4,
            attackCooldownSec: isP2 ? 1.0 : 1.45,
            damageMult: isP2 ? 1.12 : 0.85,
            impulseMult: isP2 ? 1.25 : 1.05,
            tellColor: '#38bdf8',
            angle: ledThrustAngle,
            tellLabel: isP2 ? 'LANCER CHARGE!' : 'PIKE ADVANCE!',
          },
        };
      }

      // Hard (Lv 25) MD-6.3A Radiant Cleave or sweeping pike cleave at mid range
      if (
        dist <= 76 &&
        (isHard || isP2) &&
        isManeuverReady(ctx.cooldowns, isHard ? 'radiant_cleave' : 'vigil_cleave')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: isHard ? 'radiant_cleave' : 'vigil_cleave',
            tellDurationSec: isP2 ? 0.52 : 0.6,
            attackDurationSec: 0.22,
            recoveryDurationSec: isP2 ? 0.3 : 0.38,
            maneuverCooldownSec: isHard ? 2.8 : 3.5,
            attackCooldownSec: isP2 ? 1.05 : 1.4,
            damageMult: isHard ? 1.1 : 0.96,
            impulseMult: 1.12,
            tellColor: '#38bdf8',
            angle: ledWaveAngle,
            tellLabel: isHard ? 'RADIANT CLEAVE!' : 'SILVER SWEEP!',
          },
        };
      }

      // Phase 1 Shield Bash when player blocks or crowds inside close guard radius
      if (
        hasShield &&
        dist <= 34 &&
        (player.isBlocking || playerVulnerable) &&
        isManeuverReady(ctx.cooldowns, 'shield_bash_strike')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'shield_bash_strike',
            tellDurationSec: 0.54,
            attackDurationSec: 0.22,
            recoveryDurationSec: 0.34,
            maneuverCooldownSec: 3.0,
            attackCooldownSec: 1.35,
            damageMult: 0.85,
            impulseMult: 1.25,
            tellColor: '#fbbf24',
            angle: ledThrustAngle,
            tellLabel: 'SHIELD BASH!',
          },
        };
      }

      // Primary measured HL-310 Sarissa Pike Thrust (extended reach sweetspot)
      if (dist <= 48) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: hasShield,
          maneuver: {
            id: 'sarissa_thrust',
            tellDurationSec: isP2 ? 0.52 : 0.62,
            attackDurationSec: 0.22,
            recoveryDurationSec: isP2 ? 0.28 : 0.38,
            maneuverCooldownSec: 1.2,
            attackCooldownSec: isP2 ? 1.0 : 1.4,
            damageMult: 1.0,
            impulseMult: isP2 ? 1.0 : 0.85,
            tellColor: '#67e8f9',
            angle: ledThrustAngle,
          },
        };
      }
    }

    const raisePhysicalGuard =
      hasShield &&
      Boolean(player.isAttackingOrRecovering || player.isDrawingBowOrRanged || dist <= 56);
    return {
      intent: raisePhysicalGuard ? 'hold_guard' : 'engage',
      moveDirX: dist > 32 ? dirX : perpX * 0.45,
      moveDirY: dist > 32 ? dirY : perpY * 0.45,
      moveSpeedMult: raisePhysicalGuard ? 0.9 : isP2 ? 1.32 : 1.12,
      raisePhysicalGuard,
    };
  }

  // ─── 7. SIR TRISTAN (Dawnblade Duelist · Counter-Lunge + Radiant Cleave) ──
  if (ctx.enemyType === 'tristan_knight') {
    const isP2 = (ctx.bossPhase || 1) >= 2;
    const ledLungeAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, 148, 0.34)
      : angle;
    const ledWaveAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, 118, 0.48)
      : angle;

    if (canAttack) {
      // Phase-2 combo chain: Dawnblade Riposte -> immediate Radiant Cleave arc
      if (ctx.comboChainPending === 'radiant_cleave') {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'radiant_cleave',
            tellDurationSec: 0.54,
            attackDurationSec: 0.24,
            recoveryDurationSec: 0.36,
            maneuverCooldownSec: 3.2,
            attackCooldownSec: 1.45,
            damageMult: 1.0,
            impulseMult: 1.05,
            tellColor: '#fde047',
            angle: ledWaveAngle,
            tellLabel: 'TEMPEST ARC!',
            consumesComboChain: true,
          },
        };
      }

      // Parry-bait read: do not feed basic thrust into an active parry; fire ranged Radiant Cleave instead
      if (
        !ctx.targetIsNpc &&
        player.isParryWindow &&
        dist <= 64 &&
        isManeuverReady(ctx.cooldowns, 'radiant_cleave')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'radiant_cleave',
            tellDurationSec: 0.56,
            attackDurationSec: 0.24,
            recoveryDurationSec: isP2 ? 0.36 : 0.44,
            maneuverCooldownSec: isP2 ? 3.2 : 3.8,
            attackCooldownSec: isP2 ? 1.45 : 1.85,
            damageMult: 0.98,
            impulseMult: 1.0,
            tellColor: '#fbbf24',
            angle: ledWaveAngle,
            tellLabel: 'FEINT CLEAVE!',
          },
        };
      }

      // Fiore Counter-Lunge punishing player swings/recovery, broken shields, bow draws, or low HP
      if (
        dist <= 58 &&
        !player.isParryWindow &&
        (player.isAttackingOrRecovering ||
          playerVulnerable ||
          player.isDrawingBowOrRanged ||
          isP2) &&
        isManeuverReady(ctx.cooldowns, 'counter_lunge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'counter_lunge',
            tellDurationSec: isP2 ? 0.54 : 0.58,
            attackDurationSec: 0.24,
            recoveryDurationSec: isP2 ? 0.32 : 0.4,
            maneuverCooldownSec: isP2 ? 3.0 : 3.6,
            attackCooldownSec: isP2 ? 0.45 : 1.75,
            damageMult: 1.24,
            impulseMult: 1.32,
            tellColor: '#fde047',
            angle: ledLungeAngle,
            tellLabel: isP2 ? 'TEMPEST RIPOSTE!' : 'DAWNBLADE RIPOSTE!',
            chainNextManeuver: isP2 ? 'radiant_cleave' : undefined,
          },
        };
      }

      // Radiant Cleave golden beam wave when player kites or turtles from mid-range
      if (
        dist >= 42 &&
        dist <= 126 &&
        (dist >= 46 || player.isBlocking) &&
        isManeuverReady(ctx.cooldowns, 'radiant_cleave')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'radiant_cleave',
            tellDurationSec: isP2 ? 0.56 : 0.62,
            attackDurationSec: 0.24,
            recoveryDurationSec: isP2 ? 0.36 : 0.44,
            maneuverCooldownSec: isP2 ? 3.2 : 3.8,
            attackCooldownSec: isP2 ? 1.45 : 1.85,
            damageMult: 0.98,
            impulseMult: 1.0,
            tellColor: '#fbbf24',
            angle: ledWaveAngle,
          },
        };
      }

      if (dist <= 44 && !player.isParryWindow) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: isP2 ? 0.56 : 0.62,
            attackDurationSec: 0.24,
            recoveryDurationSec: isP2 ? 0.36 : 0.44,
            maneuverCooldownSec: 0,
            attackCooldownSec: isP2 ? 1.45 : 1.85,
            damageMult: 1.05,
            impulseMult: 1.12,
            tellColor: '#fbbf24',
            angle: ledLungeAngle,
          },
        };
      }
    }

    // High-speed duelist footwork: circle swiftly to flank behind Aegis Buckler on rush, swing, or parry bait
    if (
      playerRushingUs ||
      (player.isAttackingOrRecovering && dist < 48) ||
      (!ctx.targetIsNpc && player.isParryWindow && dist < 50)
    ) {
      const stepVec = normalizeVec(perpX * 0.94 + dirX * 0.25, perpY * 0.94 + dirY * 0.25);
      return {
        intent: 'flank',
        moveDirX: stepVec.nx,
        moveDirY: stepVec.ny,
        moveSpeedMult: isP2 ? 1.35 : 1.26,
        raisePhysicalGuard: true,
      };
    }

    const fenceVec = normalizeVec(
      dirX * (dist > 30 ? 0.85 : 0.22) + perpX * 0.56,
      dirY * (dist > 30 ? 0.85 : 0.22) + perpY * 0.56
    );
    return {
      intent: dist <= 36 ? 'flank' : 'engage',
      moveDirX: fenceVec.nx,
      moveDirY: fenceVec.ny,
      moveSpeedMult: isP2 ? 1.22 : 1.12,
      raisePhysicalGuard,
    };
  }

  // ─── 8. SIR BORS (Siege Bulwark / Grail Overload Executioner) ─────────────
  if (ctx.enemyType === 'bors_knight') {
    const isP2 = Boolean(ctx.enraged || (ctx.bossPhase || 1) >= 2);
    const ledLungeAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, 140, 0.38)
      : angle;

    if (canAttack) {
      // Phase-2 combo chain: Guard-Break Slam / Siege Charge -> Grail Execution Lunge
      if (ctx.comboChainPending === 'execution_lunge') {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'execution_lunge',
            tellDurationSec: 0.64,
            attackDurationSec: 0.26,
            recoveryDurationSec: 0.48,
            maneuverCooldownSec: 3.4,
            attackCooldownSec: 1.55,
            damageMult: 1.3,
            impulseMult: 1.68,
            tellColor: '#ef4444',
            angle: ledLungeAngle,
            tellLabel: 'EXECUTION FOLLOW-UP!',
            consumesComboChain: true,
          },
        };
      }

      // Enraged crimson execution lunge (Phase 2 <= 55% HP)
      if (
        isP2 &&
        dist <= 68 &&
        !player.isParryWindow &&
        isManeuverReady(ctx.cooldowns, 'execution_lunge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'execution_lunge',
            tellDurationSec: 0.66,
            attackDurationSec: 0.26,
            recoveryDurationSec: 0.48,
            maneuverCooldownSec: 3.6,
            attackCooldownSec: 1.55,
            damageMult: 1.28,
            impulseMult: 1.66,
            tellColor: '#ef4444',
            angle: ledLungeAngle,
            tellLabel: 'GRAIL EXECUTION!',
          },
        };
      }

      // Pavise Guard-Break Slam when player holds block OR attempts parry baiting
      if (
        dist <= 46 &&
        (player.isBlocking || player.isParryWindow) &&
        isManeuverReady(ctx.cooldowns, 'guard_break_slam')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'guard_break_slam',
            tellDurationSec: isP2 ? 0.66 : 0.74,
            attackDurationSec: 0.25,
            recoveryDurationSec: isP2 ? 0.5 : 0.6,
            maneuverCooldownSec: isP2 ? 3.8 : 4.4,
            attackCooldownSec: isP2 ? 0.55 : 2.1,
            damageMult: 1.24,
            impulseMult: 1.64,
            tellColor: '#c084fc',
            angle: ledLungeAngle,
            tellLabel: 'PAVISE CRUSH!',
            chainNextManeuver: isP2 ? 'execution_lunge' : undefined,
          },
        };
      }

      // Shield Charge to punish ranged kiting or close distance rapidly
      if (
        feats.has('md_1_2_shield_bash') &&
        dist >= 34 &&
        dist <= 92 &&
        (player.isDrawingBowOrRanged || playerVulnerable || isP2) &&
        isManeuverReady(ctx.cooldowns, 'shield_charge')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: true,
          maneuver: {
            id: 'shield_charge',
            tellDurationSec: isP2 ? 0.64 : 0.72,
            attackDurationSec: 0.26,
            recoveryDurationSec: isP2 ? 0.48 : 0.58,
            maneuverCooldownSec: isP2 ? 4.2 : 4.8,
            attackCooldownSec: isP2 ? 0.55 : 2.1,
            damageMult: 1.18,
            impulseMult: 1.6,
            tellColor: isP2 ? '#ef4444' : '#b8a4ff',
            angle: ledLungeAngle,
            tellLabel: 'SIEGE CHARGE!',
            chainNextManeuver: isP2 ? 'execution_lunge' : undefined,
          },
        };
      }

      if (dist <= (isP2 ? 46 : 36)) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'primary_strike',
            tellDurationSec: isP2 ? 0.68 : 0.76,
            attackDurationSec: 0.25,
            recoveryDurationSec: isP2 ? 0.48 : 0.6,
            maneuverCooldownSec: 0,
            attackCooldownSec: isP2 ? 1.55 : 2.15,
            damageMult: 1.06,
            impulseMult: isP2 ? 1.42 : 1.26,
            tellColor: isP2 ? '#ef4444' : '#b8a4ff',
            angle: ledLungeAngle,
          },
        };
      }
    }

    return {
      intent: raisePhysicalGuard && !isP2 ? 'hold_guard' : 'engage',
      moveDirX: dist > 20 ? dirX : perpX * 0.4,
      moveDirY: dist > 20 ? dirY : perpY * 0.4,
      moveSpeedMult: isP2 ? 1.24 : raisePhysicalGuard ? 0.92 : 1.12,
      raisePhysicalGuard: raisePhysicalGuard && !isP2,
    };
  }

  // ─── 9. THE LADY OF THE LAKE (Avalon Sovereign · Blink-Burst + Arcane Lance)
  if (ctx.enemyType === 'lady_of_the_lake') {
    const isP2 = (ctx.bossPhase || 1) >= 2;
    const ledLanceAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, 136, 0.55)
      : angle;
    const ledVolleyAngle = !ctx.targetIsNpc
      ? computeLedAimAngle(ctx.x, ctx.y, player, 96, 0.5)
      : angle;

    if (canAttack) {
      // Phase-2 combo chain: Radiant Blink -> immediate velocity-led Arcane Annihilation lance
      if (ctx.comboChainPending === 'arcane_lance') {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'arcane_lance',
            tellDurationSec: 0.64,
            attackDurationSec: 0.28,
            recoveryDurationSec: 0.5,
            maneuverCooldownSec: 3.8,
            attackCooldownSec: 1.6,
            damageMult: 1.24,
            impulseMult: 1.28,
            tellColor: '#38bdf8',
            angle: ledLanceAngle,
            tellLabel: 'AVALON ANNIHILATION!',
            consumesComboChain: true,
          },
        };
      }

      // Backstep / Radiant Dash evasive blink-burst when rushed in close quarters
      if (
        (dist <= 44 || (playerRushingUs && dist <= 64)) &&
        isManeuverReady(ctx.cooldowns, 'arcane_blink_burst')
      ) {
        return {
          intent: 'attack',
          moveDirX: -dirX,
          moveDirY: -dirY,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'arcane_blink_burst',
            tellDurationSec: isP2 ? 0.58 : 0.64,
            attackDurationSec: 0.26,
            recoveryDurationSec: isP2 ? 0.42 : 0.52,
            maneuverCooldownSec: isP2 ? 4.0 : 4.8,
            attackCooldownSec: isP2 ? 0.55 : 1.9,
            damageMult: 1.0,
            impulseMult: 1.38,
            tellColor: '#c084fc',
            angle: ledVolleyAngle,
            tellLabel: isP2 ? 'AVALON BLINK!' : 'RADIANT BLINK!',
            chainNextManeuver: isP2 ? 'arcane_lance' : undefined,
          },
        };
      }

      // Arcane Annihilation piercing lance against long-range camping, bow draw, or shield turtling
      if (
        (dist >= 72 || player.isBlocking || player.isDrawingBowOrRanged || player.isParryWindow) &&
        isManeuverReady(ctx.cooldowns, 'arcane_lance')
      ) {
        return {
          intent: 'attack',
          moveDirX: 0,
          moveDirY: 0,
          moveSpeedMult: 0,
          raisePhysicalGuard: false,
          maneuver: {
            id: 'arcane_lance',
            tellDurationSec: isP2 ? 0.68 : 0.76,
            attackDurationSec: 0.28,
            recoveryDurationSec: isP2 ? 0.48 : 0.58,
            maneuverCooldownSec: isP2 ? 3.8 : 4.4,
            attackCooldownSec: isP2 ? 1.6 : 2.05,
            damageMult: 1.22,
            impulseMult: 1.25,
            tellColor: '#38bdf8',
            angle: ledLanceAngle,
            tellLabel: 'ARCANE ANNIHILATION!',
          },
        };
      }

      // Canonical 5-orb Spectral Volley (velocity-led, accelerated punish when player is vulnerable)
      return {
        intent: 'attack',
        moveDirX: 0,
        moveDirY: 0,
        moveSpeedMult: 0,
        raisePhysicalGuard: false,
        maneuver: {
          id: 'primary_strike',
          tellDurationSec: isP2 ? 0.68 : playerVulnerable ? 0.72 : 0.8,
          attackDurationSec: 0.3,
          recoveryDurationSec: isP2 ? 0.5 : 0.62,
          maneuverCooldownSec: 0,
          attackCooldownSec: isP2 ? 1.6 : playerVulnerable ? 1.85 : 2.15,
          damageMult: 1.05,
          impulseMult: 1.08,
          tellColor: '#c084fc',
          angle: ledVolleyAngle,
        },
      };
    }

    // Maintain agile arcane casting orbit (60..98px), gliding back rapidly if pressed
    if (dist < 58) {
      const kiteVec = normalizeVec(-dirX * 0.75 + perpX * 0.65, -dirY * 0.75 + perpY * 0.65);
      return {
        intent: 'kite',
        moveDirX: kiteVec.nx,
        moveDirY: kiteVec.ny,
        moveSpeedMult: isP2 ? 1.28 : 1.16,
        raisePhysicalGuard: false,
      };
    }
    const orbitVec = normalizeVec(
      dirX * (dist > 98 ? 0.68 : 0.16) + perpX * 0.8,
      dirY * (dist > 98 ? 0.68 : 0.16) + perpY * 0.8
    );
    return {
      intent: 'flank',
      moveDirX: orbitVec.nx,
      moveDirY: orbitVec.ny,
      moveSpeedMult: isP2 ? 1.15 : 1.02,
      raisePhysicalGuard: false,
    };
  }

  // Fallback generic melee/ranged tactical behavior with weapon-spacing awareness
  if (canAttack && dist <= (enemyIsRanged ? Math.max(90, ownMaxReach) : Math.max(30, ownMaxReach))) {
    return {
      intent: 'attack',
      moveDirX: 0,
      moveDirY: 0,
      moveSpeedMult: 0,
      raisePhysicalGuard,
      maneuver: {
        id: 'primary_strike',
        tellDurationSec: 0.74,
        attackDurationSec: 0.22,
        recoveryDurationSec: 0.62,
        maneuverCooldownSec: 0,
        attackCooldownSec: 2.45,
        damageMult: 1.0,
        impulseMult: 1.0,
        tellColor: '#fbbf24',
        angle,
      },
    };
  }

  if (enemyIsRanged) {
    if (dist < rangedDangerClosePx) {
      const kiteVec = normalizeVec(-dirX * 0.78 + perpX * 0.62, -dirY * 0.78 + perpY * 0.62);
      return {
        intent: 'kite',
        moveDirX: kiteVec.nx,
        moveDirY: kiteVec.ny,
        moveSpeedMult: 0.98,
        raisePhysicalGuard: false,
      };
    }
    if (dist <= rangedIdealMaxPx) {
      return {
        intent: 'flank',
        moveDirX: perpX,
        moveDirY: perpY,
        moveSpeedMult: 0.82,
        raisePhysicalGuard: false,
      };
    }
  } else if (enemyOutRangedByPlayer && dist > ownIdealReach) {
    const pressVec = normalizeVec(dirX * 0.9 + perpX * 0.34, dirY * 0.9 + perpY * 0.34);
    return {
      intent: raisePhysicalGuard ? 'hold_guard' : 'engage',
      moveDirX: pressVec.nx,
      moveDirY: pressVec.ny,
      moveSpeedMult: raisePhysicalGuard ? 0.92 : 1.18,
      raisePhysicalGuard,
    };
  } else if (enemyOutReachesPlayer && dist < desiredMeleeSpacingPx - 5) {
    const zoneVec = normalizeVec(-dirX * 0.65 + perpX * 0.75, -dirY * 0.65 + perpY * 0.75);
    return {
      intent: 'flank',
      moveDirX: zoneVec.nx,
      moveDirY: zoneVec.ny,
      moveSpeedMult: 0.9,
      raisePhysicalGuard,
    };
  }

  return {
    intent: 'engage',
    moveDirX: dist > Math.max(18, desiredMeleeSpacingPx - 4) ? dirX : perpX * 0.5,
    moveDirY: dist > Math.max(18, desiredMeleeSpacingPx - 4) ? dirY : perpY * 0.5,
    moveSpeedMult: 1.0,
    raisePhysicalGuard,
  };
}

/**
 * Extracts a live `PlayerCombatSnapshot` from `OrionState` for enemy tactical perception.
 */
export function capturePlayerCombatSnapshot(state: OrionState): PlayerCombatSnapshot {
  const dirVec = DIR_VECTORS[state.dir] || { dx: 0, dy: 1, angle: Math.PI / 2 };
  const facingAngle =
    Math.hypot(state.faceX || 0, state.faceY || 0) > 0.05
      ? Math.atan2(state.faceY, state.faceX)
      : dirVec.angle;
  const mainWeaponId =
    state.equipmentSlots?.slot1 || state.equippedWeapons[state.activeWeaponIndex] || '';
  const sideWeaponId = state.equipmentSlots?.slot2 || null;
  const auxWeaponId = state.equipmentSlots?.slot3 || null;
  const isTwoHand = state.equipmentSlots?.mainGrip === '2h';
  const isAuxActive = Boolean(state.equipmentSlots?.auxActive && auxWeaponId);

  const mainProfile = resolveWeaponSpacingProfile(mainWeaponId, isTwoHand ? '2h' : '1h');
  const sideProfile =
    !isTwoHand && !isAuxActive && sideWeaponId
      ? resolveWeaponSpacingProfile(sideWeaponId, '1h')
      : null;
  const auxProfile = isAuxActive && auxWeaponId
    ? resolveWeaponSpacingProfile(auxWeaponId, '1h')
    : null;

  let activeProfile = mainProfile;
  let activeWeaponId = mainWeaponId;
  if (auxProfile && auxProfile.maxReachPx > activeProfile.maxReachPx) {
    activeProfile = auxProfile;
    activeWeaponId = auxWeaponId || mainWeaponId;
  }
  if (sideProfile && sideProfile.maxReachPx > activeProfile.maxReachPx) {
    activeProfile = sideProfile;
    activeWeaponId = sideWeaponId || mainWeaponId;
  }

  const wDef = getWeaponDefinition(mainWeaponId);
  const arch = classifyWeaponCombatArchetype(wDef, mainWeaponId);
  const isBlocking = Boolean(state.isHoldingBlock || (state.blockTimer || 0) > 0);
  const isStealthed = Boolean(
    ((state.darkMatterConcealmentTimer || 0) > 0 || (state.stealthDrTimer || 0) > 0) &&
      (state.revealedTimer || 0) <= 0
  );
  const playerUsesRanged = Boolean(
    activeProfile.isRanged ||
      state.isChargingBow ||
      (state.activeSkillSlot !== null && !arch.isMeleeOrShield)
  );

  return {
    x: state.x,
    y: state.y,
    vx: state.vx || 0,
    vy: state.vy || 0,
    facingAngle,
    isBlocking,
    isParryWindow: Boolean(isBlocking && (state.blockHoldTimer || 0) <= 0.34),
    isChargingOrDashing: Boolean(
      state.isBoosterDashing || state.isContinuousBoosting || (state.currentMu || 0) >= 0.55
    ),
    isDrawingBowOrRanged: Boolean(
      state.isChargingBow ||
        (state.activeSkillSlot !== null && !arch.isMeleeOrShield)
    ),
    isAttackingOrRecovering: Boolean(
      state.skillTellTimer > 0 ||
        state.skillActionTimer > 0 ||
        (state.recoilRestrictionTimer || 0) > 0
    ),
    isStealthed,
    isShieldBroken: Boolean(
      state.shields.overloaded ||
        state.shields.basicBroken ||
        state.shields.energyPhase === 'cooldown'
    ),
    isLowHp: state.frame.integrity <= state.frame.maxIntegrity * 0.45,
    isStaggeredOrDown: Boolean(
      (state.staggerRecoveryTimer || 0) > 0 || (state.knockdownTimer || 0) > 0
    ),
    activeWeaponId,
    activeWeaponBand: activeProfile.band,
    activeWeaponIdealPx: activeProfile.idealReachPx,
    activeWeaponReachPx: activeProfile.maxReachPx,
    playerUsesRanged,
  };
}

/**
 * Checks whether an enemy is standing on or immediately adjacent to water (`~` or `w`) tiles.
 */
export function isEnemyNearWaterTile(
  rooms: Record<string, string[]>,
  state: OrionState,
  x: number,
  y: number
): boolean {
  const room = rooms[state.room];
  if (!room || room.length === 0) return false;
  const cx = Math.floor(x / TILE_SIZE);
  const cy = Math.floor(y / TILE_SIZE);
  for (let dy = -1; dy <= 1; dy++) {
    const row = room[cy + dy];
    if (!row) continue;
    for (let dx = -1; dx <= 1; dx++) {
      const ch = row[cx + dx];
      if (ch === '~' || ch === 'w') return true;
    }
  }
  return false;
}

/**
 * Builds a complete `EnemyTacticalContext` from live room, state, and `EnemyEntity` data.
 */
export function buildEnemyTacticalContext(
  rooms: Record<string, string[]>,
  state: OrionState,
  e: EnemyEntity,
  targetOverride?: { x: number; y: number; isNpc: boolean }
): EnemyTacticalContext {
  const loadout = e.equipmentLoadout;
  const mainWpn = loadout ? getWeaponDefinition(loadout.mainWeaponId) : undefined;
  const sideWpn = loadout?.sideWeaponId ? getWeaponDefinition(loadout.sideWeaponId) : undefined;
  const auxWpn = loadout?.auxWeaponId ? getWeaponDefinition(loadout.auxWeaponId) : undefined;
  const mainArch = mainWpn
    ? classifyWeaponCombatArchetype(mainWpn, loadout?.mainWeaponId || '')
    : { isMeleeOrShield: e.type !== 'orc_scout' && e.type !== 'lady_of_the_lake' };

  const hasPhysicalShield = Boolean(
    (sideWpn && isPhysicalShieldEquipment(sideWpn)) ||
      (mainWpn && isPhysicalShieldEquipment(mainWpn)) ||
      (e.shields.physicalGuardValue || 0) > 0
  );
  const hasAuxRangedCarrier = Boolean(
    auxWpn && auxWpn.shieldClass !== 'advanced_energy' && !isPhysicalShieldEquipment(auxWpn)
  );

  let woundedAlly: NearbyAllyInfo | null = null;
  let vanguardAlly: NearbyAllyInfo | null = null;
  let channelingHealAlly: NearbyAllyInfo | null = null;
  let allyCountNearby = 0;
  let activeAllyMeleeAttackers = 0;
  let activeAllyRangedAttackers = 0;

  for (const other of state.enemies) {
    if (other.id === e.id || other.frame.integrity <= 0) continue;
    if (other.faction === 'npc' || other.faction === 'poe') continue;
    const d = Math.hypot(other.x - e.x, other.y - e.y);

    // Squad attack-token telemetry spans all nearby hostile combatants so mixed groups never overlap swings
    if (d <= 175 && (other.state === 'windup' || other.state === 'attack')) {
      const mId = other.activeManeuverId;
      if (mId !== 'flask_mend') {
        const isRangedAction =
          mId === 'aux_volley' ||
          mId === 'suppression_burst' ||
          mId === 'corrosive_spit' ||
          mId === 'acid_barrage' ||
          mId === 'arcane_lance' ||
          (other.type === 'orc_scout' && mId === 'primary_strike');
        if (isRangedAction) {
          activeAllyRangedAttackers++;
        } else if (d <= 155) {
          activeAllyMeleeAttackers++;
        }
      }
    }

    if (other.faction !== e.faction || d > 140) continue;
    allyCountNearby++;
    const hpRatio = other.frame.integrity / Math.max(1, other.frame.maxIntegrity);
    if (other.isChannelingHeal && (!channelingHealAlly || d < channelingHealAlly.dist)) {
      channelingHealAlly = { x: other.x, y: other.y, dist: d, type: other.type, hpRatio };
    }
    if (hpRatio < 0.72 && (!woundedAlly || d < woundedAlly.dist)) {
      woundedAlly = { x: other.x, y: other.y, dist: d, type: other.type, hpRatio };
    }
    if (
      (other.type === 'orc_warrior' ||
        other.type === 'percival_knight' ||
        other.type === 'camelot_knight' ||
        other.type === 'camelot_siege_knight') &&
      hpRatio >= 0.35 &&
      (!vanguardAlly || d < vanguardAlly.dist)
    ) {
      vanguardAlly = { x: other.x, y: other.y, dist: d, type: other.type, hpRatio };
    }
  }

  const ownSpacing = loadout?.mainWeaponId
    ? resolveWeaponSpacingProfile(loadout.mainWeaponId)
    : mainArch.isMeleeOrShield
      ? resolveWeaponSpacingProfile(
          e.type === 'camelot_knight' ||
            e.type === 'camelot_duelist_knight' ||
            e.type === 'camelot_siege_knight' ||
            e.type === 'percival_knight' ||
            e.type === 'tristan_knight' ||
            e.type === 'bors_knight' ||
            e.type === 'bedivere_knight'
            ? 'spear'
            : e.type === 'bog_crawler'
              ? 'dagger'
              : 'long_sword'
        )
      : resolveWeaponSpacingProfile('short_bow');

  return {
    enemyType: e.type,
    faction: e.faction || 'hostile',
    spawnKey: e.spawnKey,
    x: e.x,
    y: e.y,
    hpRatio: e.frame.integrity / Math.max(1, e.frame.maxIntegrity),
    shieldRatio:
      e.shields.maxCapacity > 0 ? e.shields.capacity / e.shields.maxCapacity : 0,
    shieldBroken: Boolean(
      e.shields.overloaded || e.shields.energyPhase === 'cooldown'
    ),
    enraged: Boolean(e.enraged),
    isSubmerged: Boolean(e.isSubmerged),
    nearWaterTile: isEnemyNearWaterTile(rooms, state, e.x, e.y),
    loadout,
    hasPhysicalShield,
    hasAuxRangedCarrier,
    hasMainMelee: mainArch.isMeleeOrShield,
    hasMainRanged: !mainArch.isMeleeOrShield,
    ownWeaponBand: ownSpacing.band,
    ownWeaponMinPx: ownSpacing.minReachPx,
    ownWeaponIdealPx: ownSpacing.idealReachPx,
    ownWeaponReachPx: ownSpacing.maxReachPx,
    activeFeats: loadout?.activeFeatIds || [],
    activeCodexId: loadout?.activeCodexId ?? undefined,
    cooldowns: e.tacticalCooldowns || {},
    attackCd: e.attackCd,
    strafeDir: e.tacticalStrafeDir || 1,
    woundedAlly,
    vanguardAlly,
    channelingHealAlly,
    allyCountNearby,
    activeAllyMeleeAttackers,
    activeAllyRangedAttackers,
    healCharges: e.healCharges ?? 0,
    healLockoutTimer: e.healLockoutTimer ?? 0,
    recentDamageTimer: e.recentDamageTimer ?? 0,
    targetX: targetOverride ? targetOverride.x : state.x,
    targetY: targetOverride ? targetOverride.y : state.y,
    targetIsNpc: Boolean(targetOverride?.isNpc),
    bossPhase: e.bossPhase || 1,
    bossShieldDropped: Boolean(e.bossShieldDropped),
    bossTier: e.bossTier,
    comboChainPending: e.comboChainPending ?? null,
    broodSummonCd: e.broodSummonCd ?? 0,
  };
}

/**
 * Advances per-maneuver cooldowns, active shield guard timers, brood summon timers, and strafe cadence on `e`.
 */
export function tickEnemyTacticalTimers(e: EnemyEntity, dt: number): void {
  if (!e.tacticalStrafeDir) {
    e.tacticalStrafeDir = e.id % 2 === 0 ? 1 : -1;
  }
  e.tacticalStrafeTimer = (e.tacticalStrafeTimer ?? 2.2) - dt;
  if (e.tacticalStrafeTimer <= 0) {
    e.tacticalStrafeDir = e.tacticalStrafeDir === 1 ? -1 : 1;
    e.tacticalStrafeTimer = 1.9 + (e.id % 3) * 0.55;
  }
  if (e.tacticalCooldowns) {
    for (const k of Object.keys(e.tacticalCooldowns)) {
      if (e.tacticalCooldowns[k] > 0) {
        e.tacticalCooldowns[k] = Math.max(0, e.tacticalCooldowns[k] - dt);
      }
    }
  }
  if ((e.activeGuardTimer || 0) > 0) {
    e.activeGuardTimer = Math.max(0, (e.activeGuardTimer || 0) - dt);
  }
  if ((e.broodSummonCd || 0) > 0) {
    e.broodSummonCd = Math.max(0, (e.broodSummonCd || 0) - dt);
  }
}

/**
 * Initiates a telegraphed windup for a selected `EnemyTacticalManeuverPlan` with clear visual cues.
 */
export function beginEnemyManeuverWindup(
  state: OrionState,
  e: EnemyEntity,
  plan: EnemyTacticalManeuverPlan
): void {
  e.state = 'windup';
  e.stateTimer = plan.tellDurationSec;
  e.stateMaxTimer = plan.tellDurationSec;
  e.attackAngle = Number.isFinite(plan.angle) ? plan.angle : 0;
  e.hasStruckThisAttack = false;
  e.activeManeuverId = plan.id;
  e.tacticalTellColor = plan.tellColor;
  e.activeManeuverDamageMult = plan.damageMult;
  e.activeManeuverImpulseMult = plan.impulseMult;
  e.isChannelingHeal = plan.id === 'flask_mend';

  if (plan.consumesComboChain) {
    e.comboChainPending = null;
  } else if (plan.chainNextManeuver) {
    e.comboChainPending = plan.chainNextManeuver;
  }

  if (plan.maneuverCooldownSec > 0) {
    e.tacticalCooldowns = e.tacticalCooldowns || {};
    e.tacticalCooldowns[plan.id] = plan.maneuverCooldownSec;
  }

  // Emit a crisp, readable tell glint (and optional boss/elite label) at windup onset
  state.particles = state.particles || [];
  state.particles.push({
    x: e.x,
    y: e.y - 4,
    z: e.z + 10,
    vx: 0,
    vy: -6,
    vz: 14,
    life: 0.32,
    maxLife: 0.32,
    color: plan.tellColor,
    size: 2.5,
    label: plan.tellLabel,
    fade: true,
  });
}

/**
 * Resets transient tactical maneuver multipliers when an enemy transitions back to idle.
 */
export function clearEnemyActiveManeuver(e: EnemyEntity): void {
  e.activeManeuverId = undefined;
  e.tacticalTellColor = undefined;
  e.activeManeuverDamageMult = 1.0;
  e.activeManeuverImpulseMult = 1.0;
  e.isChannelingHeal = false;
}

/**
 * Transitions a boss enemy into Phase 2 (`<= 55%` HP) with a speed boost, flash frame, radial aura burst, and floating callout.
 */
export function triggerBossPhase2Transition(
  state: OrionState,
  e: EnemyEntity,
  accentColor: string,
  calloutLabel: string,
  phase2Speed: number
): void {
  e.bossPhase = 2;
  e.speed = Math.max(e.speed, phase2Speed);
  e.flashColor = accentColor;
  e.flashTimer = 0.28;
  e.flashMaxTimer = 0.28;
  e.flashKind = 'stagger';
  state.bladeTrails = state.bladeTrails || [];
  state.bladeTrails.push({
    x: e.x,
    y: e.y,
    z: e.z,
    angle: 0,
    arcSpan: Math.PI * 2,
    radius: 36,
    style: 'shockwave',
    color: accentColor,
    coreColor: '#ffffff',
    life: 0.34,
    maxLife: 0.34,
    isEnemy: true,
  });
  state.particles = state.particles || [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    state.particles.push({
      x: e.x + Math.cos(a) * 6,
      y: e.y + Math.sin(a) * 5,
      z: 8,
      vx: Math.cos(a) * 28,
      vy: Math.sin(a) * 24,
      vz: 18,
      life: 0.42,
      maxLife: 0.42,
      color: accentColor,
      size: 3,
      label: i === 0 ? calloutLabel : undefined,
      fade: true,
    });
  }
}

/**
 * Spawns a capped brood minion (`'bog_crawler'` or `'bog_wurm'`) near a boss summoner on a valid open tile without circular entity-system imports.
 */
export function spawnBossBroodling(
  rooms: Record<string, string[]>,
  state: OrionState,
  summoner: EnemyEntity,
  maxBrood: number,
  broodType: 'bog_crawler' | 'bog_wurm',
  label: string
): boolean {
  const prefix = `brood:${summoner.id}:`;
  const livingBrood = state.enemies.filter(
    (other) => other.spawnKey?.startsWith(prefix) && other.frame.integrity > 0
  ).length;
  if (livingBrood >= maxBrood) return false;

  const grid = rooms[state.room];
  if (!grid || grid.length === 0) return false;
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  const baseTx = Math.floor(summoner.x / TILE_SIZE);
  const baseTy = Math.floor(summoner.y / TILE_SIZE);

  const offsets: Array<[number, number]> = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
  ];
  const solidTiles = new Set(['#', 'W', 'T', 'P', 'R', 'D', 'G', 'F', 'B', 'M']);
  let spawnTx = baseTx;
  let spawnTy = baseTy;
  let foundPreferred = false;

  for (const [ox, oy] of offsets) {
    const tx = baseTx + ox;
    const ty = baseTy + oy;
    if (tx <= 0 || ty <= 0 || tx >= cols - 1 || ty >= rows - 1) continue;
    const ch = grid[ty]?.[tx];
    if (!ch || solidTiles.has(ch)) continue;
    if (broodType === 'bog_wurm' && ch === '~') {
      spawnTx = tx;
      spawnTy = ty;
      foundPreferred = true;
      break;
    }
    if (!foundPreferred) {
      spawnTx = tx;
      spawnTy = ty;
      foundPreferred = true;
      if (broodType !== 'bog_wurm') break;
    }
  }
  if (!foundPreferred) return false;

  const maxId = state.enemies.reduce((m, en) => Math.max(m, en.id), 100);
  const isWurm = broodType === 'bog_wurm';
  const sx = spawnTx * TILE_SIZE + TILE_SIZE / 2;
  const sy = spawnTy * TILE_SIZE + TILE_SIZE / 2;

  const brood: EnemyEntity = {
    id: maxId + 1,
    type: broodType,
    name: label,
    x: sx,
    y: sy,
    z: 0,
    vz: 0,
    shields: {
      type: 'energy',
      capacity: isWurm ? 20 : 12,
      maxCapacity: isWurm ? 20 : 12,
      overloaded: false,
      overloadTimer: 0,
      rechargeDelay: 10,
    },
    armor: {
      type: 'Layered',
      threshold: isWurm ? 4 : 3,
      rating: isWurm ? 3 : 2,
      durability: isWurm ? 35 : 25,
      maxDurability: isWurm ? 35 : 25,
    },
    frame: {
      integrity: isWurm ? 68 : 42,
      maxIntegrity: isWurm ? 68 : 42,
      state: 'Operational',
    },
    dir: summoner.dir,
    speed: isWurm ? 25 : 24,
    damage: isWurm ? 18 : 14,
    damageType: isWurm ? 'Pulse' : 'Impact',
    stun: 0.35,
    hurt: 0,
    t: 0,
    state: 'idle',
    stateTimer: 0,
    attackCd: 1.2,
    tellRadius: isWurm ? 22 : 18,
    emissiveColor: isWurm ? '#34d399' : '#f59e0b',
    faction: 'hostile',
    isSubmerged: false,
    spawnKey: `${prefix}${maxId + 1}`,
  };
  applyEnemyLoadoutAtSpawn(brood);
  state.enemies.push(brood);

  for (let i = 0; i < 6; i++) {
    state.particles.push({
      x: sx + (Math.random() - 0.5) * 8,
      y: sy + (Math.random() - 0.5) * 8,
      z: 6,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 18,
      vz: 14,
      life: 0.32,
      maxLife: 0.32,
      color: isWurm ? '#34d399' : '#a855f7',
      size: 2.5,
      fade: true,
    });
  }
  return true;
}
