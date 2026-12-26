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
import { TRISTAN_ELITE_24_SPRITE_CONFIG } from './tristanSpriteSheet';

/**
 * Canonical database definition for `camelotDuelistKnightEnemy` (`Camelot Duelist Knight`, id `'camelot_duelist_knight'`) —
 * `24x24` Tristan-line Camelot duelist wielding the customizable Bastard Sword (conduit-vented) and Buckler variants.
 */
export const camelotDuelistKnightEnemy: EnemyWikiDefinition = {
  type: 'camelot_duelist_knight',
  name: 'Camelot Duelist Knight',
  faction: 'camelot',
  sprite: TRISTAN_ELITE_24_SPRITE_CONFIG,
  emissiveColor: '#fbbf24',
  tellRadius: 31,
  visionRadiusTiles: 6,
  description:
    'A swift 24x24 Tristan-line Camelot duelist pairing a conduit-vented customizable Bastard Sword with a Buckler for riposte lunges and radiant cleave arcs.',
  lore:
    'Drilled in Sir Tristan’s S-04 Knightly Bastard-Sword manual, these duelists patrol the Drowned Chapel, Cathedral aisles, and Albion Prison using custom-forged equivalents of his Magitech kit.',
  shields: { type: 'physical', capacity: 55 },
  armor: { type: 'Reactive', threshold: 6, rating: 4, durability: 62 },
  frameIntegrity: 108,
  speed: 28,
  damage: 24,
  damageType: 'Beam',
  tellDurationSec: 0.68,
  attackCooldownSec: 2.1,
  weightClass: 'medium',
  baseWeight: 138,
  baseStability: 58,
  attackWeight: 48,
  attackSpeed: 162,
  commitment: 0.85,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 16 },
    { itemId: 'demantoid_flask', chance: 0.35, count: 1 },
  ],
  render25D(g, e, _state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const stanceDrop = isWindup ? Math.round(windupPct * 2) : 0;
    const x = Math.round(e.x);
    const topY = Math.round(ey - 16 + stanceDrop);
    const bodyH = 16 - stanceDrop;

    g.fillStyle = '#05070a';
    g.fillRect(x - 6, topY - 1, 12, bodyH + 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - 5, topY + bodyH - 4, 10, 4);
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - 5, topY + 3, 10, Math.max(5, bodyH - 7));
    g.fillStyle = isHurt ? '#ffffff' : pal.helm;
    g.fillRect(x - 3, topY, 6, 3);
    g.fillStyle = isHurt ? '#ffffff' : pal.gemSecondary;
    g.fillRect(x - 2, topY - 1, 4, 1);
    g.fillStyle = isHurt ? '#ffffff' : pal.visorGlow;
    g.fillRect(x - 2, topY + 1, 4, 1);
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
        e.stateTimer = 0.22;
        e.stateMaxTimer = 0.22;
        e.hasStruckThisAttack = false;
        const rawAngle =
          typeof e.attackAngle === 'number' && Number.isFinite(e.attackAngle)
            ? e.attackAngle
            : Math.atan2(dy, dx);
        const baseAngle = Number.isFinite(rawAngle) ? rawAngle : 0;
        const mId = e.activeManeuverId;
        state.bladeTrails = state.bladeTrails || [];
        state.projectiles = state.projectiles || [];

        if (mId === 'radiant_cleave') {
          // Conduit-Vented Crossguard beam wave against kiting or turtling pilots
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 0.82,
            radius: 24,
            length: 22,
            width: 11,
            style: 'slash',
            color: '#fbbf24',
            coreColor: '#fef9c3',
            life: 0.22,
            maxLife: 0.22,
            isEnemy: true,
          });
          state.projectiles.push({
            x: e.x + Math.cos(baseAngle) * 9,
            y: e.y + Math.sin(baseAngle) * 9,
            z: 6,
            vx: Math.cos(baseAngle) * 106,
            vy: Math.sin(baseAngle) * 106,
            vz: 0,
            damage: Math.max(7, Math.round(e.damage * 0.82)),
            damageType: 'Beam',
            isPlayer: false,
            life: 0.84,
            radius: 3.8,
            color: '#fde047',
            trailColor: '#f59e0b',
            lightRadius: 18,
            visualShape: 'wave',
            waveSpanPx: 14,
            initialLife: 0.84,
          });
        } else {
          const lungeDist = mId === 'counter_lunge' ? 21 : 15;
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
            arcSpan: mId === 'counter_lunge' ? Math.PI * 0.5 : Math.PI * 0.78,
            radius: mId === 'counter_lunge' ? 27 : 24,
            length: mId === 'counter_lunge' ? 25 : 22,
            width: 11,
            style: mId === 'counter_lunge' ? 'thrust' : 'slash',
            color: mId === 'counter_lunge' ? '#fde047' : '#fbbf24',
            coreColor: '#fef9c3',
            life: 0.22,
            maxLife: 0.22,
            isEnemy: true,
          });
          if (mId === 'counter_lunge') {
            // Short crossguard follow-through pulse on riposte lunges
            state.projectiles.push({
              x: e.x + Math.cos(baseAngle) * 9,
              y: e.y + Math.sin(baseAngle) * 9,
              z: 6,
              vx: Math.cos(baseAngle) * 98,
              vy: Math.sin(baseAngle) * 98,
              vz: 0,
              damage: Math.max(6, Math.round(e.damage * 0.72)),
              damageType: 'Beam',
              isPlayer: false,
              life: 0.52,
              radius: 3.5,
              color: '#fde047',
              trailColor: '#f59e0b',
              lightRadius: 16,
              visualShape: 'wave',
              waveSpanPx: 12,
              initialLife: 0.52,
            });
          }
        }
      }
      return;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'recovery';
        e.stateTimer =
          e.activeManeuverId === 'counter_lunge'
            ? 0.52
            : e.activeManeuverId === 'radiant_cleave'
              ? 0.58
              : 0.56;
        e.stateMaxTimer = e.stateTimer;
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'idle';
        e.attackCd =
          e.activeManeuverId === 'counter_lunge' ? 1.85 : this.attackCooldownSec;
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    if (!canEnemyDetectPlayer(rooms, state, e, 118)) {
      idlePatrolEnemy(rooms, state, e, dt, 7);
      return;
    }

    e.dir = getDirFromVector(dx, dy);
    const playerSnap = capturePlayerCombatSnapshot(state);
    const tCtx = buildEnemyTacticalContext(rooms, state, e);
    const decision = evaluateEnemyTacticalDecision(tCtx, playerSnap);

    if (decision.raisePhysicalGuard) {
      e.activeGuardTimer = Math.max(e.activeGuardTimer || 0, 0.34);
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
