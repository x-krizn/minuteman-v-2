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
} from '../../../systems/enemyTacticalAI';
import { addOrionInventoryItem, notifyOrionStateChange } from '../../../systems/stateStore';
import { EnemyEntity, EnemyWikiDefinition, OrionCombatContext, OrionState } from '../../../types';

function handleGrailKnightDefeat(
  state: OrionState,
  e: EnemyEntity,
  ctx: OrionCombatContext
): void {
  state.flags = state.flags || {};
  if (!e.isFogBoss && !e.isDungeonGuardian && !e.isAbyssElite) {
    state.flags[`grail_knight_defeated:${e.type}`] = true;
  }
  const curFrags = Number(state.flags.grail_fragments || 0);
  if (curFrags < 3) {
    state.flags.grail_fragments = Math.min(3, curFrags + 1);
    addOrionInventoryItem(state, 'grail_fragment', 1);
  }

  const remainingKnights = state.enemies.filter((rem) => rem.faction === 'camelot');
  if (remainingKnights.length === 0 && state.flags.knights_pulled_together) {
    state.flags.knights_oath_earned = true;
    if (!state.equippedFeats.includes('knights_oath')) {
      state.equippedFeats.push('knights_oath');
      addOrionInventoryItem(state, 'knights_oath', 1);
    }
    soundSystem.playPowerup();
    ctx.say("3V1 VICTORY! FEAT EARNED: KNIGHT'S OATH (+25% VS CAMELOT)");
  } else if (curFrags < 3) {
    ctx.say(`GRAIL FRAGMENT RECOVERED (${state.flags.grail_fragments}/3)`);
  }
  notifyOrionStateChange();
}

/**
 * Canonical database definition for `tristanKnightEnemy` (`Sir Tristan (Dawnblade Duelist)`, id `'tristan_knight'`) — A relentless Camelot duelist wielding the HL-110 Dawnblade and TI-110 Aegis Buckler with counter-lunges and radiant cleave arcs.
 */
export const tristanKnightEnemy: EnemyWikiDefinition = {
  type: 'tristan_knight',
  name: 'Sir Tristan (Dawnblade Duelist)',
  faction: 'camelot',
  emissiveColor: '#fbbf24',
  tellRadius: 34,
  visionRadiusTiles: 5,
  description:
    'A swift Grail Knight duelist wielding the HL-110 Dawnblade and TI-110 Aegis Buckler, pairing frontal buckler parries with radiant beam-cleave lunges.',
  lore:
    'Clad in Set 12 Camelot Knight Errant plate and drilled in S-04 Knightly Bastard-Sword, Tristan closes behind his buckler and punishes openings with Conduit-Vented Dawnblade arcs.',
  shields: { type: 'physical', capacity: 55 },
  armor: { type: 'Reactive', threshold: 6, rating: 4, durability: 75 },
  frameIntegrity: 135,
  speed: 27,
  damage: 28,
  damageType: 'Beam',
  tellDurationSec: 0.72,
  attackCooldownSec: 2.35,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 40 },
    { itemId: 'grail_fragment', chance: 1.0, count: 1 },
    { itemId: 'bedivere_relic', chance: 1.0, count: 1 },
  ],
  onDeath(state, e, ctx) {
    handleGrailKnightDefeat(state, e, ctx);
  },
  render25D(g, e, state, ey, isHurt, isWindup) {
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isAttack = e.state === 'attack';
    const stanceDrop = isWindup ? Math.round(windupPct * 2) : 0;

    // Camelot Knight Errant duelist armor + golden mantle trim
    g.fillStyle = isHurt ? '#ffffff' : '#1e293b';
    g.fillRect(e.x - 6, ey - 18 + stanceDrop, 12, 18 - stanceDrop);
    g.fillStyle = isHurt ? '#ffffff' : '#0f766e';
    g.fillRect(e.x - 5, ey - 16 + stanceDrop, 10, 10);
    g.fillStyle = '#fbbf24';
    g.fillRect(e.x - 4, ey - 18 + stanceDrop, 8, 2);

    const ang = e.attackAngle ?? Math.atan2(state.y - e.y, state.x - e.x);
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const perpX = -sin;
    const perpY = cos;

    // Off-hand TI-110 Aegis Buckler held forward in guard posture
    const bucklerX = Math.round(e.x + cos * 6 + perpX * 4);
    const bucklerY = Math.round(ey - 10 + stanceDrop + sin * 4 + perpY * 2);
    g.fillStyle = isWindup ? '#fef08a' : '#38bdf8';
    g.fillRect(bucklerX - 2, bucklerY - 3, 4, 6);
    g.fillStyle = '#e0f2fe';
    g.fillRect(bucklerX - 1, bucklerY - 2, 2, 4);

    // Main-hand HL-110 Dawnblade raised in Fiore Posta di Donna during windup, sweeping forward on attack
    const bladeReach = isAttack ? 11 : isWindup ? 3 - windupPct * 2 : 6;
    const bladeX = Math.round(e.x + cos * bladeReach - perpX * 4);
    const bladeY = Math.round(
      ey - (isWindup ? 19 + windupPct * 5 : isAttack ? 9 : 13) + sin * (bladeReach * 0.4)
    );
    g.fillStyle = isWindup && windupPct > 0.55 ? '#ffffff' : '#fde047';
    g.fillRect(bladeX - 1, bladeY - 6, 3, 10);
    g.fillStyle = '#f59e0b';
    g.fillRect(bladeX - 2, bladeY + 2, 5, 2);
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    const dx = state.x - e.x;
    const dy = state.y - e.y;

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.24;
        e.stateMaxTimer = 0.24;
        e.hasStruckThisAttack = false;
        const baseAngle = e.attackAngle ?? Math.atan2(dy, dx);
        const mId = e.activeManeuverId;
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'radiant_cleave') {
          // Conduit-Vented Dawnblade ranged beam wave to punish kiting or turtling
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 0.88,
            radius: 26,
            length: 24,
            width: 12,
            style: 'slash',
            color: '#fbbf24',
            coreColor: '#fef9c3',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
          state.projectiles.push({
            x: e.x + Math.cos(baseAngle) * 10,
            y: e.y + Math.sin(baseAngle) * 10,
            z: 6,
            vx: Math.cos(baseAngle) * 116,
            vy: Math.sin(baseAngle) * 116,
            vz: 0,
            damage: Math.round(e.damage * 0.9),
            damageType: 'Beam',
            isPlayer: false,
            life: 0.95,
            radius: 4.2,
            color: '#fde047',
            trailColor: '#f59e0b',
            lightRadius: 22,
            visualShape: 'wave',
            waveSpanPx: 16,
            initialLife: 0.95,
          });
        } else {
          // Fiore Dawnblade counter-lunge step forward
          const lungeDist = mId === 'counter_lunge' ? 24 : 18;
          stepEnemyWithCollision(
            rooms,
            state,
            e,
            Math.cos(baseAngle) * lungeDist,
            Math.sin(baseAngle) * lungeDist
          );
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: mId === 'counter_lunge' ? Math.PI * 0.55 : Math.PI * 0.82,
            radius: mId === 'counter_lunge' ? 30 : 26,
            length: mId === 'counter_lunge' ? 28 : 24,
            width: 12,
            style: mId === 'counter_lunge' ? 'thrust' : 'slash',
            color: mId === 'counter_lunge' ? '#fde047' : '#fbbf24',
            coreColor: '#fef9c3',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
          // Conduit-Vented Crossguard short golden wave pulse on melee follow-through
          state.projectiles.push({
            x: e.x + Math.cos(baseAngle) * 10,
            y: e.y + Math.sin(baseAngle) * 10,
            z: 6,
            vx: Math.cos(baseAngle) * 108,
            vy: Math.sin(baseAngle) * 108,
            vz: 0,
            damage: Math.round(e.damage * 0.8),
            damageType: 'Beam',
            isPlayer: false,
            life: 0.65,
            radius: 4,
            color: '#fde047',
            trailColor: '#f59e0b',
            lightRadius: 20,
            visualShape: 'wave',
            waveSpanPx: 14,
            initialLife: 0.65,
          });
        }
      }
      return;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'recovery';
        e.stateTimer = e.activeManeuverId === 'counter_lunge' ? 0.46 : 0.52;
        e.stateMaxTimer = e.stateTimer;
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'idle';
        e.attackCd =
          e.activeManeuverId === 'counter_lunge' ? 2.15 : this.attackCooldownSec;
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    const aggroRange = state.flags?.knights_pulled_together || e.isFogBoss ? 132 : 112;
    if (!canEnemyDetectPlayer(rooms, state, e, aggroRange)) {
      idlePatrolEnemy(rooms, state, e, dt, 7);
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
