/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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
import { EnemyEntity, EnemyWikiDefinition, OrionState } from '../../../types';

/**
 * Canonical database definition for `camelotKnightEnemy` (`Camelot Knight-Errant`, id `'camelot_knight'`, spawnChar `'K'`) —
 * Generic armored Camelot vanguard patrolling Belldor garrisons and desynchronized ruins with a warded heater shield and broadsword cleave.
 *
 * Wiring: Auto-discovered by the enemy module scanner in `src/cartridges/orion/database/enemies/index.ts`
 * and resolved as the global fallback for `'K'` in `resolveRoomEnemyTypeAtChar` (`src/cartridges/orion/database/world/index.ts`).
 * Removal: Delete `src/cartridges/orion/database/enemies/belldor/camelot_knight.ts` and restore `spawnChar: 'K'` on `percivalKnightEnemy`.
 */
export const camelotKnightEnemy: EnemyWikiDefinition = {
  type: 'camelot_knight',
  name: 'Camelot Knight-Errant',
  spawnChar: 'K',
  faction: 'camelot',
  emissiveColor: '#93c5fd',
  tellRadius: 30,
  visionRadiusTiles: 5,
  description:
    'An armored Camelot garrison knight wielding a warded heater shield and broadsword cleave.',
  lore:
    'Standard line-knights of Camelot who still hold their patrol posts across Belldor while named Grail Knights command the inner sanctums.',
  shields: { type: 'physical', capacity: 65 },
  armor: { type: 'Hardened', threshold: 7, rating: 4, durability: 65 },
  frameIntegrity: 115,
  speed: 20,
  damage: 24,
  damageType: 'Impact',
  tellDurationSec: 0.8,
  attackCooldownSec: 2.5,
  weightClass: 'heavy',
  baseWeight: 155,
  baseStability: 64,
  attackWeight: 52,
  attackSpeed: 142,
  commitment: 0.9,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 16 },
    { itemId: 'demantoid_flask', chance: 0.4, count: 1 },
  ],
  render25D(g, e, state, ey, isHurt, isWindup) {
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isAttack = e.state === 'attack';
    const crouchY = isWindup ? Math.round(windupPct * 2) : 0;

    // Camelot Knight-Errant steel & royal-blue tabard chassis
    g.fillStyle = isHurt ? '#ffffff' : '#1e3a8a';
    g.fillRect(e.x - 6, ey - 17 + crouchY, 12, 17 - crouchY);
    g.fillStyle = isHurt ? '#ffffff' : '#64748b';
    g.fillRect(e.x - 4, ey - 15 + crouchY, 8, 9);

    // Warded Heater Shield on left arm
    const shieldX = isWindup ? e.x - 9 : e.x - 8;
    g.fillStyle = '#93c5fd';
    g.fillRect(shieldX, ey - 13 + crouchY, 4, 10);

    // Broadsword posture on right arm
    const ang = e.attackAngle ?? Math.atan2(state.y - e.y, state.x - e.x);
    const bladeY = isWindup
      ? ey - 16 - Math.round(windupPct * 5)
      : isAttack
        ? ey - 7
        : ey - 13;
    g.fillStyle = isWindup && windupPct > 0.55 ? '#fde047' : '#e2e8f0';
    g.fillRect(e.x + (Math.cos(ang) >= 0 ? 5 : -8), bladeY, 3, 6);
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
        e.stateTimer = 0.25;
        e.stateMaxTimer = 0.25;
        e.hasStruckThisAttack = false;
        const ang = e.attackAngle ?? Math.atan2(dy, dx);
        const mId = e.activeManeuverId;
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'aux_volley') {
          // Dorsal Plumbata darts fired behind Heater Shield against kiting pilots
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.45,
            radius: 16,
            style: 'volley',
            color: '#93c5fd',
            coreColor: '#e0f2fe',
            life: 0.18,
            maxLife: 0.18,
            isEnemy: true,
          });
          for (const offset of [-0.1, 0.1]) {
            const pa = ang + offset;
            state.projectiles.push({
              x: e.x + Math.cos(pa) * 9,
              y: e.y + Math.sin(pa) * 9,
              z: 7,
              vx: Math.cos(pa) * 96,
              vy: Math.sin(pa) * 96,
              vz: 0,
              damage: Math.max(6, Math.round(e.damage * 0.72)),
              damageType: 'Pierce',
              isPlayer: false,
              life: 1.25,
              radius: 2.5,
              color: '#93c5fd',
              trailColor: '#2563eb',
              lightRadius: 14,
              visualShape: 'arrow',
            });
          }
        } else {
          const lungeDist =
            mId === 'shield_charge' ? 26 : mId === 'counter_lunge' ? 22 : 18;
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
            arcSpan:
              mId === 'shield_charge'
                ? Math.PI * 0.65
                : mId === 'counter_lunge'
                  ? Math.PI * 0.42
                  : Math.PI * 0.75,
            radius:
              mId === 'shield_charge' ? 27 : mId === 'counter_lunge' ? 29 : 24,
            width:
              mId === 'shield_charge' ? 18 : mId === 'counter_lunge' ? 10 : 15,
            style:
              mId === 'shield_charge'
                ? 'bash'
                : mId === 'counter_lunge'
                  ? 'thrust'
                  : 'chop',
            color: mId === 'counter_lunge' ? '#93c5fd' : '#60a5fa',
            coreColor: '#e0f2fe',
            life: 0.25,
            maxLife: 0.25,
            isEnemy: true,
          });
        }
      }
      return;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'recovery';
        e.stateTimer =
          e.activeManeuverId === 'shield_charge'
            ? 0.82
            : e.activeManeuverId === 'counter_lunge'
              ? 0.78
              : e.activeManeuverId === 'aux_volley'
                ? 0.62
                : 0.72;
        e.stateMaxTimer = e.stateTimer;
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'idle';
        e.attackCd = this.attackCooldownSec;
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    if (!canEnemyDetectPlayer(rooms, state, e, 104)) {
      idlePatrolEnemy(rooms, state, e, dt, 6);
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
