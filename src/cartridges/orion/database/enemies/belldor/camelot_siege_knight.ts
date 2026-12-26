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
import { resolveEnemyEquipmentPalette } from '../../../systems/render/enemyEquipmentRenderer';
import { EnemyEntity, EnemyWikiDefinition, OrionState } from '../../../types';
import { BORS_ELITE_24_SPRITE_CONFIG } from './borsSpriteSheet';

/**
 * Canonical database definition for `camelotSiegeKnightEnemy` (`Camelot Siege Knight`, id `'camelot_siege_knight'`) —
 * `24x24` Bors-line heavy siege knight wielding the customizable Bastard Sword, Tower Shield, and Ward Mote variants.
 */
export const camelotSiegeKnightEnemy: EnemyWikiDefinition = {
  type: 'camelot_siege_knight',
  name: 'Camelot Siege Knight',
  faction: 'camelot',
  sprite: BORS_ELITE_24_SPRITE_CONFIG,
  emissiveColor: '#b8a4ff',
  tellRadius: 32,
  visionRadiusTiles: 5,
  description:
    'A heavy 24x24 Bors-line Camelot siege knight wielding customizable Bastard Sword, Tower Shield, and Ward Mote gear for guard-breaking slams and battering shield charges.',
  lore:
    'Vanguard shock-troopers of Sir Bors’s northern watchtower garrisons who advance behind custom Tower Shields and hovering Ward Motes to shatter fortified lines.',
  shields: { type: 'physical', capacity: 62 },
  armor: { type: 'Reactive', threshold: 8, rating: 5, durability: 78 },
  frameIntegrity: 132,
  speed: 21,
  damage: 28,
  damageType: 'Impact',
  tellDurationSec: 0.82,
  attackCooldownSec: 2.4,
  weightClass: 'heavy',
  baseWeight: 168,
  baseStability: 68,
  attackWeight: 60,
  attackSpeed: 148,
  commitment: 0.95,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 18 },
    { itemId: 'demantoid_flask', chance: 0.4, count: 1 },
  ],
  render25D(g, e, _state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const crouchY = isWindup ? Math.round(windupPct * 2) : 0;
    const x = Math.round(e.x);
    const topY = Math.round(ey - 18 + crouchY);
    const bodyH = 18 - crouchY;

    g.fillStyle = '#05070a';
    g.fillRect(x - 7, topY - 1, 14, bodyH + 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - 6, topY + bodyH - 5, 12, 5);
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - 6, topY + 3, 12, Math.max(6, bodyH - 8));
    g.fillStyle = isHurt ? '#ffffff' : pal.helm;
    g.fillRect(x - 4, topY, 8, 4);
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(x - 3, topY - 1, 6, 1);
    g.fillStyle = isHurt ? '#ffffff' : pal.visorGlow;
    g.fillRect(x - 2, topY + 2, 4, 1);
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    if (e.stun > 0) {
      e.stun -= dt;
      e.activeGuardTimer = 0;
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
        const rawAng =
          typeof e.attackAngle === 'number' && Number.isFinite(e.attackAngle)
            ? e.attackAngle
            : Math.atan2(dy, dx);
        const ang = Number.isFinite(rawAng) ? rawAng : 0;
        const mId = e.activeManeuverId;
        const lungeDist =
          mId === 'execution_lunge'
            ? 23
            : mId === 'shield_charge'
              ? 22
              : mId === 'guard_break_slam'
                ? 16
                : 14;
        stepEnemyWithCollision(
          rooms,
          state,
          e,
          Math.cos(ang) * lungeDist,
          Math.sin(ang) * lungeDist
        );
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'execution_lunge') {
          state.bladeTrails.push({
            x: e.x - Math.cos(ang) * 6,
            y: e.y - Math.sin(ang) * 6,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.36,
            radius: 30,
            length: 32,
            width: 12,
            style: 'thrust',
            color: '#c084fc',
            coreColor: '#f3e8ff',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
        } else if (mId === 'shield_charge') {
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.7,
            radius: 26,
            width: 18,
            style: 'bash',
            color: '#b8a4ff',
            coreColor: '#f3e8ff',
            life: 0.25,
            maxLife: 0.25,
            isEnemy: true,
          });
        } else {
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: mId === 'guard_break_slam' ? Math.PI * 0.86 : Math.PI * 0.68,
            radius: mId === 'guard_break_slam' ? 24 : 21,
            length: 14,
            width: mId === 'guard_break_slam' ? 20 : 16,
            style: 'slam',
            color: mId === 'guard_break_slam' ? '#c084fc' : '#b8a4ff',
            coreColor: '#f3e8ff',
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
          e.activeManeuverId === 'execution_lunge'
            ? 0.76
            : e.activeManeuverId === 'shield_charge'
              ? 0.78
              : 0.7;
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

    if (!canEnemyDetectPlayer(rooms, state, e, 112)) {
      idlePatrolEnemy(rooms, state, e, dt, 6);
      return;
    }

    e.dir = getDirFromVector(dx, dy);
    const playerSnap = capturePlayerCombatSnapshot(state);
    const tCtx = buildEnemyTacticalContext(rooms, state, e);
    const decision = evaluateEnemyTacticalDecision(tCtx, playerSnap);

    if (decision.raisePhysicalGuard) {
      e.activeGuardTimer = Math.max(e.activeGuardTimer || 0, 0.36);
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
