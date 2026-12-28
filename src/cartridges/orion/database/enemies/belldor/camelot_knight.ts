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
import { PERCIVAL_ELITE_24_SPRITE_CONFIG } from './percivalSpriteSheet';

/**
 * Canonical database definition for `camelotKnightEnemy` (`Camelot Phalanx Knight`, id `'camelot_knight'`, spawnChar `'K'`) —
 * `24x24` Percival-line Camelot phalanx guardian wielding the customizable Pike, Scutum, and Corona variants.
 */
export const camelotKnightEnemy: EnemyWikiDefinition = {
  type: 'camelot_knight',
  name: 'Camelot Phalanx Knight',
  spawnChar: 'K',
  faction: 'camelot',
  sprite: PERCIVAL_ELITE_24_SPRITE_CONFIG,
  emissiveColor: '#60a5fa',
  tellRadius: 31,
  visionRadiusTiles: 5,
  description:
    'A 24x24 Percival-line Camelot phalanx knight wielding customizable Pike, Scutum, and Corona gear with shield charges and corona shockwaves.',
  lore:
    'Trained in Sir Percival’s Cataphract & Phalanx doctrine, these line knights anchor Camelot garrisons and Sir Percival’s sunken ruins using custom-forged equivalents of his Magitech kit.',
  shields: { type: 'physical', capacity: 75 },
  armor: { type: 'Hardened', threshold: 8, rating: 4, durability: 72 },
  frameIntegrity: 120,
  speed: 22,
  damage: 25,
  damageType: 'Impact',
  tellDurationSec: 0.8,
  attackCooldownSec: 2.45,
  weightClass: 'heavy',
  baseWeight: 162,
  baseStability: 66,
  attackWeight: 54,
  attackSpeed: 146,
  commitment: 0.92,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 16 },
    { itemId: 'demantoid_flask', chance: 0.4, count: 1 },
  ],
  render25D(g, e, state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isChargingShield = Boolean(
      e.shields?.mode === 'advanced_energy' &&
        !e.shields?.overloaded &&
        e.shields?.energyPhase !== 'cooldown'
    );
    const crouchY = isWindup ? Math.round(windupPct * 2) : 0;
    const x = Math.round(e.x);
    const topY = Math.round(ey - 17 + crouchY);
    const bodyH = 17 - crouchY;

    g.fillStyle = '#05070a';
    g.fillRect(x - 7, topY - 1, 14, bodyH + 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - 6, topY + bodyH - 5, 12, 5);
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - 6, topY + 3, 12, Math.max(5, bodyH - 8));
    g.fillStyle = isHurt ? '#ffffff' : pal.helm;
    g.fillRect(x - 4, topY, 8, 4);
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(x - 3, topY - 1, 6, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.visorGlow;
    g.fillRect(x - 2, topY + 2, 4, 1);

    if (isChargingShield && Math.floor(state.t * 6) % 2 === 0) {
      g.strokeStyle = pal.visorGlow;
      g.lineWidth = 1;
      g.strokeRect(x - 8, topY - 2, 16, bodyH + 3);
    }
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
        e.stateTimer = 0.26;
        e.stateMaxTimer = 0.26;
        e.hasStruckThisAttack = false;
        const rawAng =
          typeof e.attackAngle === 'number' && Number.isFinite(e.attackAngle)
            ? e.attackAngle
            : Math.atan2(dy, dx);
        const ang = Number.isFinite(rawAng) ? rawAng : 0;
        const mId = e.activeManeuverId;
        state.bladeTrails = state.bladeTrails || [];
        state.projectiles = state.projectiles || [];

        if (mId === 'corona_pulse') {
          // Customizable Corona defensive shockwave pulse against close rushes
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 2,
            radius: 28,
            style: 'shockwave',
            color: '#38bdf8',
            coreColor: '#fef08a',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
        } else if (mId === 'radiant_cleave') {
          // Pike radiant wave arc against kiting pilots
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.68,
            radius: 24,
            style: 'slash',
            color: '#60a5fa',
            coreColor: '#e0f2fe',
            life: 0.22,
            maxLife: 0.22,
            isEnemy: true,
          });
          state.projectiles.push({
            x: e.x + Math.cos(ang) * 9,
            y: e.y + Math.sin(ang) * 9,
            z: 6,
            vx: Math.cos(ang) * 96,
            vy: Math.sin(ang) * 96,
            vz: 0,
            damage: Math.max(7, Math.round(e.damage * 0.8)),
            damageType: 'Beam',
            isPlayer: false,
            life: 0.82,
            radius: 3.6,
            color: '#93c5fd',
            trailColor: '#38bdf8',
            lightRadius: 16,
            visualShape: 'wave',
            waveSpanPx: 12,
            initialLife: 0.82,
          });
        } else {
          const lungeDist = mId === 'shield_charge' ? 24 : 18;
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
            arcSpan: mId === 'shield_charge' ? Math.PI * 0.68 : Math.PI * 0.52,
            radius: mId === 'shield_charge' ? 26 : 27,
            width: mId === 'shield_charge' ? 16 : 11,
            style: mId === 'shield_charge' ? 'bash' : 'thrust',
            color: '#60a5fa',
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
            ? 0.78
            : e.activeManeuverId === 'corona_pulse'
              ? 0.72
              : e.activeManeuverId === 'radiant_cleave'
                ? 0.64
                : 0.68;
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
      e.activeGuardTimer = Math.max(e.activeGuardTimer || 0, 0.38);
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
