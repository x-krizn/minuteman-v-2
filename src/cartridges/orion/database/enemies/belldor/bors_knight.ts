/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../../engine/core/soundSystem';
import { getDirFromVector } from '../../../constants';
import {
  canEnemyDetectPlayer,
  idlePatrolEnemy,
  stepEnemyWithCollision,
} from '../../../systems/enemyHelpers';
import {
  beginEnemyManeuverWindup,
  buildEnemyTacticalContext,
  capturePlayerCombatSnapshot,
  clearEnemyActiveManeuver,
  evaluateEnemyTacticalDecision,
  tickEnemyTacticalTimers,
  triggerBossPhase2Transition,
} from '../../../systems/enemyTacticalAI';
import { resolveEnemyEquipmentPalette } from '../../../systems/render/enemyEquipmentRenderer';
import { addOrionInventoryItem, notifyOrionStateChange } from '../../../systems/stateStore';
import { EnemyEntity, EnemyWikiDefinition, OrionCombatContext, OrionState } from '../../../types';
import { BORS_SPRITE_CONFIG } from './borsSpriteSheet';

function handleGrailKnightDefeat(
  state: OrionState,
  e: EnemyEntity,
  ctx: OrionCombatContext
): void {
  state.flags = state.flags || {};
  if (!e.isFogBoss && !e.isDungeonGuardian && !e.isAbyssElite) {
    state.flags[`grail_knight_defeated:${e.type}`] = true;
  }
  const fragClaimKey = `grail_fragment_claimed:${e.type}`;
  const curFrags = Number(state.flags.grail_fragments || 0);
  const awardedFrag = !state.flags[fragClaimKey] && curFrags < 3;
  if (awardedFrag) {
    state.flags[fragClaimKey] = true;
    state.flags.grail_fragments = Math.min(3, curFrags + 1);
    addOrionInventoryItem(state, 'grail_fragment', 1);
  }

  const remainingKnights = (state.enemies || []).filter((rem) => rem && rem.faction === 'camelot');
  if (
    remainingKnights.length === 0 &&
    state.flags.knights_pulled_together &&
    !state.flags.knights_oath_earned
  ) {
    state.flags.knights_oath_earned = true;
    state.equippedFeats = state.equippedFeats || [];
    if (!state.equippedFeats.includes('knights_oath')) {
      state.equippedFeats.push('knights_oath');
      addOrionInventoryItem(state, 'knights_oath', 1);
    }
    soundSystem.playPowerup();
    ctx.say("3V1 VICTORY! FEAT EARNED: KNIGHT'S OATH (+25% VS CAMELOT)");
  } else if (awardedFrag) {
    ctx.say(`GRAIL FRAGMENT RECOVERED (${state.flags.grail_fragments}/3)`);
  }
  notifyOrionStateChange();
}

/**
 * Canonical database definition for `borsKnightEnemy` (`Sir Bors (Berserk Striker)`, id `'bors_knight'`) — A relentless brawler who grows stronger with every hit and enrages at half health..
 */
export const borsKnightEnemy: EnemyWikiDefinition = {
  type: 'bors_knight',
  name: 'Sir Bors (Berserk Striker)',
  faction: 'camelot',
  sprite: BORS_SPRITE_CONFIG,
  emissiveColor: '#b8a4ff',
  tellRadius: 36,
  visionRadiusTiles: 7,
  description: 'A relentless brawler who grows stronger with every hit and enrages in Grail Overload.',
  lore:
    'Gains +10% damage per strike landed; below 55% HP enters Grail Overload with a deadly telegraphed execution lunge combo.',
  shields: { type: 'physical', capacity: 85 },
  armor: { type: 'Reactive', threshold: 9, rating: 6, durability: 105 },
  frameIntegrity: 235,
  speed: 29,
  damage: 40,
  damageType: 'Impact',
  tellDurationSec: 0.78,
  attackCooldownSec: 2.15,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 50 },
    { itemId: 'grail_fragment', chance: 1.0, count: 1 },
    { itemId: 'rusted_gate_key', chance: 1.0, count: 1 },
    { itemId: 'corrupted_shard', chance: 1.0, count: 1 },
  ],
  onDeath(state, e, ctx) {
    handleGrailKnightDefeat(state, e, ctx);
  },
  render25D(g, e, _state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const crouchY = isWindup && e.enraged ? Math.round(windupPct * 3) : isWindup ? 1 : 0;
    const x = Math.round(e.x);
    const topY = Math.round(ey - 20 + crouchY);
    const bodyH = 20 - crouchY;
    const coreColor = e.enraged
      ? '#ef4444'
      : (e.hitsLanded || 0) > 0
        ? '#f43f5e'
        : pal.gemTertiary;

    // 1px dark contrast silhouette outline
    g.fillStyle = '#05070a';
    g.fillRect(x - 9, topY - 1, 18, bodyH + 2);

    // Heavy Set 12 Camelot Knight steel greaves
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - 8, topY + bodyH - 6, 16, 6);

    // Broad heavy steel cuirass & fortress pauldrons
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - 8, topY + 3, 16, Math.max(7, bodyH - 9));

    // Heavy helm & crisp silver-white Knight Errant trim
    g.fillStyle = isHurt ? '#ffffff' : pal.helm;
    g.fillRect(x - 5, topY, 10, 4);
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(x - 4, topY - 2, 8, 2);
    g.fillRect(x - 8, topY + 4, 3, 6);
    g.fillRect(x + 5, topY + 4, 3, 6);
    g.fillRect(x - 5, topY + 6, 10, 2);

    // Visor slit & reactor core (shifts into crimson Grail Overload vents when enraged)
    g.fillStyle = isHurt ? '#ffffff' : '#05070a';
    g.fillRect(x - 4, topY + 2, 8, 2);
    g.fillStyle = isHurt ? '#ffffff' : e.enraged ? '#ef4444' : pal.visorGlow;
    g.fillRect(x - 3, topY + 2, 6, 1);
    g.fillStyle = isHurt ? '#ffffff' : coreColor;
    g.fillRect(x - 3, topY + 9, 6, 3);
    if (e.enraged) {
      g.fillStyle = '#fca5a5';
      g.fillRect(x - 7, topY + 11, 14, 1);
    }
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    if (e.stun > 0) {
      e.stun -= dt;
      e.comboChainPending = null;
      e.activeGuardTimer = 0;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    if (e.frame.integrity <= e.frame.maxIntegrity * 0.55 && !e.enraged) {
      e.enraged = true;
      e.emissiveColor = '#ef4444';
      triggerBossPhase2Transition(state, e, '#ef4444', 'GRAIL OVERLOAD!', 36);
    }

    // Continuous crimson reactor steam while enraged
    if (e.enraged && Math.random() < 0.22) {
      state.particles = state.particles || [];
      state.particles.push({
        x: e.x + (Math.random() - 0.5) * 8,
        y: e.y + (Math.random() - 0.5) * 6,
        z: 10,
        vx: 0,
        vy: -10,
        vz: 12,
        life: 0.22,
        maxLife: 0.22,
        color: '#f87171',
        size: 2,
        fade: true,
      });
    }

    const dx = state.x - e.x;
    const dy = state.y - e.y;

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.25;
        e.stateMaxTimer = 0.25;
        e.hasStruckThisAttack = false;
        const rawAng =
          typeof e.attackAngle === 'number' && Number.isFinite(e.attackAngle)
            ? e.attackAngle
            : Math.atan2(dy, dx);
        const ang = Number.isFinite(rawAng) ? rawAng : 0;
        const mId = e.activeManeuverId;
        const lungeDist =
          mId === 'execution_lunge' || e.enraged
            ? 28
            : mId === 'shield_charge'
              ? 25
              : mId === 'guard_break_slam'
                ? 18
                : 14;
        stepEnemyWithCollision(
          rooms,
          state,
          e,
          Math.cos(ang) * lungeDist,
          Math.sin(ang) * lungeDist
        );
        state.bladeTrails = state.bladeTrails || [];
        if (mId === 'execution_lunge' || e.enraged) {
          state.bladeTrails.push({
            x: e.x - Math.cos(ang) * 8,
            y: e.y - Math.sin(ang) * 8,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.35,
            radius: 36,
            length: 38,
            width: 14,
            style: 'thrust',
            color: '#ef4444',
            coreColor: '#fecaca',
            life: 0.26,
            maxLife: 0.26,
            isEnemy: true,
          });
        } else if (mId === 'shield_charge') {
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.72,
            radius: 28,
            width: 20,
            style: 'bash',
            color: '#b8a4ff',
            coreColor: '#f3e8ff',
            life: 0.26,
            maxLife: 0.26,
            isEnemy: true,
          });
        } else {
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: mId === 'guard_break_slam' ? Math.PI * 0.9 : Math.PI * 0.7,
            radius: mId === 'guard_break_slam' ? 26 : 22,
            length: 16,
            width: mId === 'guard_break_slam' ? 22 : 18,
            style: 'slam',
            color: mId === 'guard_break_slam' ? '#c084fc' : '#b8a4ff',
            coreColor: '#f3e8ff',
            life: 0.26,
            maxLife: 0.26,
            isEnemy: true,
          });
        }
      }
      return;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const isP2 = Boolean(e.enraged || (e.bossPhase || 1) >= 2);
        const chainsNext =
          isP2 &&
          (e.activeManeuverId === 'guard_break_slam' || e.activeManeuverId === 'shield_charge') &&
          !e.comboChainPending;
        e.state = 'recovery';
        const recSec = chainsNext ? 0.24 : isP2 ? 0.48 : 0.6;
        e.stateTimer = recSec;
        e.stateMaxTimer = recSec;
        if (chainsNext) {
          e.comboChainPending = 'execution_lunge';
        }
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const isP2 = Boolean(e.enraged || (e.bossPhase || 1) >= 2);
        const chained = Boolean(
          e.comboChainPending &&
            (e.activeManeuverId === 'guard_break_slam' || e.activeManeuverId === 'shield_charge')
        );
        e.state = 'idle';
        e.attackCd = chained ? 0.16 : isP2 ? 1.55 : this.attackCooldownSec;
        if (!chained) {
          e.comboChainPending = null;
        }
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    const aggroRange = state.flags?.knights_pulled_together || e.isFogBoss ? 176 : 160;
    if (!canEnemyDetectPlayer(rooms, state, e, aggroRange)) {
      idlePatrolEnemy(rooms, state, e, dt, 8);
      return;
    }

    e.dir = getDirFromVector(dx, dy);
    const playerSnap = capturePlayerCombatSnapshot(state);
    const tCtx = buildEnemyTacticalContext(rooms, state, e);
    const decision = evaluateEnemyTacticalDecision(tCtx, playerSnap);

    if (decision.raisePhysicalGuard) {
      e.activeGuardTimer = Math.max(e.activeGuardTimer || 0, 0.35);
    }

    if (decision.maneuver) {
      beginEnemyManeuverWindup(state, e, decision.maneuver);
      return;
    }

    if (decision.moveSpeedMult > 0) {
      const step = e.speed * decision.moveSpeedMult * dt;
      stepEnemyWithCollision(
        rooms,
        state,
        e,
        decision.moveDirX * step,
        decision.moveDirY * step
      );
    }
  },
};
