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
  const fragClaimKey = `grail_fragment_claimed:${e.type}`;
  const curFrags = Number(state.flags.grail_fragments || 0);
  const awardedFrag = !state.flags[fragClaimKey] && curFrags < 3;
  if (awardedFrag) {
    state.flags[fragClaimKey] = true;
    state.flags.grail_fragments = Math.min(3, curFrags + 1);
    addOrionInventoryItem(state, 'grail_fragment', 1);
  }

  const remainingKnights = state.enemies.filter((rem) => rem.faction === 'camelot');
  if (
    remainingKnights.length === 0 &&
    state.flags.knights_pulled_together &&
    !state.flags.knights_oath_earned
  ) {
    state.flags.knights_oath_earned = true;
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
 * Canonical database definition for `percivalKnightEnemy` (`Sir Percival (Grail Knight)`, id `'percival_knight'`) — A defensive Guardian anchor with a directional shield wall and closing charge..
 */
export const percivalKnightEnemy: EnemyWikiDefinition = {
  type: 'percival_knight',
  name: 'Sir Percival (Grail Knight)',
  faction: 'camelot',
  emissiveColor: '#60a5fa',
  tellRadius: 36,
  visionRadiusTiles: 7,
  description: 'A defensive Guardian anchor with a directional shield wall and closing charge.',
  lore:
    'Protects his comrades and recovers shields when badly hurt if not relentlessly pressured.',
  shields: { type: 'physical', capacity: 115 },
  armor: { type: 'Hardened', threshold: 10, rating: 6, durability: 115 },
  frameIntegrity: 220,
  speed: 27,
  damage: 36,
  damageType: 'Impact',
  tellDurationSec: 0.78,
  attackCooldownSec: 2.15,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 40 },
    { itemId: 'grail_fragment', chance: 1.0, count: 1 },
  ],
  onDeath(state, e, ctx) {
    handleGrailKnightDefeat(state, e, ctx);
  },
  render25D(g, e, state, ey, isHurt, isWindup) {
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isAttack = e.state === 'attack';
    const isChargingShield = e.shields.energyPhase === 'heat_charging';
    const isGuarding = (e.activeGuardTimer || 0) > 0;
    const crouchY = isWindup ? Math.round(windupPct * 2) : 0;

    // Heavy Camelot Guardian chassis
    g.fillStyle = isHurt ? '#ffffff' : '#1e3a8a';
    g.fillRect(e.x - 7, ey - 18 + crouchY, 14, 18 - crouchY);

    // Tower Shield posture: locked front-center when charging, guarding, or heat-charging his TI-350 Radiant Corona
    const shieldCentered = isWindup || isAttack || isGuarding || isChargingShield;
    const shieldX = shieldCentered ? e.x - 5 : e.x - 9;
    const shieldW = shieldCentered ? 10 : 5;
    g.fillStyle = isWindup && windupPct > 0.6 ? '#fde047' : '#7dd3fc';
    g.fillRect(shieldX, ey - 15 + crouchY, shieldW, 13);

    if (isChargingShield && Math.floor(state.t * 6) % 2 === 0) {
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 1;
      g.strokeRect(e.x - 8, ey - 19, 16, 19);
    }
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    if ((e.bossPhase || 1) < 2 && e.frame.integrity <= e.frame.maxIntegrity * 0.55) {
      triggerBossPhase2Transition(state, e, '#38bdf8', 'AEGIS OVERDRIVE!', 31);
    }

    const dx = state.x - e.x;
    const dy = state.y - e.y;

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.28;
        e.stateMaxTimer = 0.28;
        e.hasStruckThisAttack = false;
        const ang = e.attackAngle ?? Math.atan2(dy, dx);
        const mId = e.activeManeuverId;
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'corona_pulse') {
          // TI-350 Radiant Corona defensive shockwave pulse against close-range rushes
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 2,
            radius: 32,
            style: 'shockwave',
            color: '#38bdf8',
            coreColor: '#fef08a',
            life: 0.28,
            maxLife: 0.28,
            isEnemy: true,
          });
        } else if (mId === 'radiant_cleave') {
          // Sarissa Pike radiant beam wave against kiting pilots
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.72,
            radius: 26,
            style: 'slash',
            color: '#fde047',
            coreColor: '#fef9c3',
            life: 0.22,
            maxLife: 0.22,
            isEnemy: true,
          });
          state.projectiles.push({
            x: e.x + Math.cos(ang) * 10,
            y: e.y + Math.sin(ang) * 10,
            z: 6,
            vx: Math.cos(ang) * 104,
            vy: Math.sin(ang) * 104,
            vz: 0,
            damage: Math.max(8, Math.round(e.damage * 0.85)),
            damageType: 'Beam',
            isPlayer: false,
            life: 0.9,
            radius: 4,
            color: '#fde047',
            trailColor: '#38bdf8',
            lightRadius: 20,
            visualShape: 'wave',
            waveSpanPx: 14,
            initialLife: 0.9,
          });
        } else {
          const lungeDist = mId === 'shield_charge' ? 30 : 22;
          stepEnemyWithCollision(
            rooms,
            state,
            e,
            Math.cos(ang) * lungeDist,
            Math.sin(ang) * lungeDist
          );
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.72,
            radius: mId === 'shield_charge' ? 29 : 26,
            width: 18,
            style: 'bash',
            color: '#60a5fa',
            coreColor: '#e0f2fe',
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
        const isP2 = (e.bossPhase || 1) >= 2;
        const chainsNext = isP2 && e.activeManeuverId === 'shield_charge' && !e.comboChainPending;
        e.state = 'recovery';
        e.stateTimer = chainsNext
          ? 0.24
          : e.activeManeuverId === 'radiant_cleave'
            ? isP2
              ? 0.36
              : 0.48
            : isP2
              ? 0.46
              : 0.58;
        e.stateMaxTimer = e.stateTimer;
        if (chainsNext) {
          e.comboChainPending = 'corona_pulse';
        }
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const isP2 = (e.bossPhase || 1) >= 2;
        const chained = Boolean(e.comboChainPending && e.activeManeuverId === 'shield_charge');
        e.state = 'idle';
        e.attackCd = chained ? 0.16 : isP2 ? 1.65 : this.attackCooldownSec;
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
      e.activeGuardTimer = Math.max(e.activeGuardTimer || 0, 0.4);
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
