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
  render25D(g, e, _state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const crouchY = isWindup ? Math.round(windupPct * 2) : 0;
    const x = Math.round(e.x);
    const topY = Math.round(ey - 17 + crouchY);
    const bodyH = 17 - crouchY;

    // 1px dark contrast silhouette outline
    g.fillStyle = '#05070a';
    g.fillRect(x - 7, topY - 1, 14, bodyH + 2);

    // Deep bronze greaves (Set 2 Aegis Solis Bulwark)
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - 6, topY + bodyH - 5, 12, 5);

    // Bronze-gold cuirass & pauldrons
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - 6, topY + 3, 12, Math.max(5, bodyH - 8));

    // Aegis Halo Dome helm & amber crest
    g.fillStyle = isHurt ? '#ffffff' : pal.helm;
    g.fillRect(x - 4, topY, 8, 4);
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(x - 3, topY - 1, 6, 2);
    g.fillRect(x - 6, topY + 4, 2, 5);
    g.fillRect(x + 4, topY + 4, 2, 5);
    g.fillRect(x - 4, topY + 6, 8, 2);

    // Visor slit + sapphire reactor & Moonstone heraldic chest jewel
    g.fillStyle = isHurt ? '#ffffff' : '#05070a';
    g.fillRect(x - 3, topY + 2, 6, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.visorGlow;
    g.fillRect(x - 2, topY + 2, 4, 1);
    g.fillRect(x - 2, topY + 9, 4, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.gemPrimary;
    g.fillRect(x - 1, topY + 9, 2, 1);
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
