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
 * Canonical database definition for `bogCrawlerEnemy` (`Bog Crawler`, id `'bog_crawler'`) — An aggressive armored arthropod dwelling in the deep mud of M00..
 */
export const bogCrawlerEnemy: EnemyWikiDefinition = {
  type: 'bog_crawler',
  name: 'Bog Crawler',
  spawnChar: 'E',
  faction: 'hostile',
  emissiveColor: '#ffd27d',
  tellRadius: 26,
  visionRadiusTiles: 5,
  description: 'An aggressive armored arthropod dwelling in the deep mud of M00.',
  lore:
    'Native to the toxic marshes of Belldor, it burrows beneath floating reeds and ambushes passing drop-pod pilots with sudden impact lunges.',
  shields: { type: 'energy', capacity: 0 },
  armor: { type: 'Hardened', threshold: 5, rating: 2, durability: 35 },
  frameIntegrity: 48,
  speed: 22,
  damage: 18,
  damageType: 'Impact',
  tellDurationSec: 0.68,
  attackCooldownSec: 2.4,
  lootTable: [
    { itemId: 'trade_coin', chance: 0.75, count: 6 },
    { itemId: 'demantoid_flask', chance: 0.45 },
    { itemId: 'rusted_gate_key', chance: 0.25 },
  ],
  render25D(g, e, state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isAttack = e.state === 'attack';
    const isRecovery = e.state === 'recovery';
    const ang = e.attackAngle ?? Math.atan2(state.y - e.y, state.x - e.x);
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);

    // Multi-frame posture: crouch low & coil back during windup, lunge forward during attack
    const coilOffset = isWindup ? -2.5 * windupPct : isAttack ? 3.5 : isRecovery ? -1.0 : 0;
    const crouchY = isWindup ? 1.5 * windupPct : 0;
    const bx = e.x + cos * coilOffset;
    const by = ey + sin * coilOffset * 0.5 + crouchY;

    // Segmented hematite chitin carapace with 1px dark contrast outline
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.strokeStyle = '#05070a';
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(bx, by - 5, isWindup ? 8 : 7, isWindup ? 4 : 5, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Armored dorsal chitin plates & copper capacitor trim
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(Math.round(bx) - 5, Math.round(by) - 8, 10, 4);
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(Math.round(bx) - 4, Math.round(by) - 9, 8, 2);

    // Spinel crimson & Charoite violet socketed carapace nodes
    g.fillStyle = isHurt ? '#ffffff' : pal.gemSecondary;
    g.fillRect(Math.round(bx) - 3, Math.round(by) - 7, 2, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.gemTertiary;
    g.fillRect(Math.round(bx) + 1, Math.round(by) - 7, 2, 2);

    // Articulated mandibles: spread wide during windup, snap shut on attack
    const spread = isWindup ? 3 + windupPct * 2.5 : isAttack ? 1.2 : 2.2;
    const reach = isWindup ? 5 + windupPct * 2 : isAttack ? 8 : 5;
    const px = -sin;
    const py = cos;
    const leftMx = bx + cos * reach + px * spread;
    const leftMy = by - 5 + sin * reach * 0.6 + py * spread * 0.6;
    const rightMx = bx + cos * reach - px * spread;
    const rightMy = by - 5 + sin * reach * 0.6 - py * spread * 0.6;

    g.fillStyle = isWindup ? '#fbbf24' : isAttack ? '#fef08a' : pal.cuff;
    g.fillRect(Math.round(leftMx) - 1, Math.round(leftMy) - 2, 3, 3);
    g.fillRect(Math.round(rightMx) - 1, Math.round(rightMy) - 2, 3, 3);

    // Sweet-spot mandible tip glint right before strike
    if (isWindup && windupPct > 0.55) {
      g.fillStyle = '#ffffff';
      g.fillRect(Math.round(leftMx), Math.round(leftMy) - 1, 2, 2);
      g.fillRect(Math.round(rightMx), Math.round(rightMy) - 1, 2, 2);
    }
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }

    const dx = state.x - e.x;
    const dy = state.y - e.y;
    if (e.attackCd > 0) e.attackCd -= dt;

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.2;
        e.stateMaxTimer = 0.2;
        e.hasStruckThisAttack = false;
        const ang = e.attackAngle ?? Math.atan2(dy, dx);
        const ldx = Math.cos(ang);
        const ldy = Math.sin(ang);
        const mId = e.activeManeuverId;
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'aux_volley') {
          // Dorsal Rotary Bandolier dart scatter when player kites at mid-range
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.5,
            radius: 16,
            style: 'volley',
            color: '#f59e0b',
            coreColor: '#fef3c7',
            life: 0.18,
            maxLife: 0.18,
            isEnemy: true,
          });
          for (const spread of [-0.18, 0, 0.18]) {
            const pa = ang + spread;
            state.projectiles.push({
              x: e.x + Math.cos(pa) * 8,
              y: e.y + Math.sin(pa) * 8,
              z: 6,
              vx: Math.cos(pa) * 86,
              vy: Math.sin(pa) * 86,
              vz: 0,
              damage: Math.max(4, Math.round(e.damage * 0.65)),
              damageType: 'Pierce',
              isPlayer: false,
              life: 1.05,
              radius: 2.2,
              color: '#fbbf24',
              trailColor: '#d97706',
              lightRadius: 12,
              visualShape: 'arrow',
            });
          }
        } else {
          const lungeDist = mId === 'flank_ambush' ? 22 : 14;
          stepEnemyWithCollision(rooms, state, e, ldx * lungeDist, ldy * lungeDist);
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: mId === 'flank_ambush' ? Math.PI * 0.72 : Math.PI * 0.55,
            radius: mId === 'flank_ambush' ? 24 : 20,
            length: mId === 'flank_ambush' ? 26 : 22,
            width: 12,
            style: 'claw_bite',
            color: mId === 'flank_ambush' ? '#f59e0b' : '#fbbf24',
            coreColor: '#fef08a',
            life: 0.22,
            maxLife: 0.22,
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
          e.activeManeuverId === 'flank_ambush'
            ? 0.72
            : e.activeManeuverId === 'aux_volley'
              ? 0.62
              : 0.66;
        e.stateMaxTimer = e.stateTimer;
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'idle';
        e.attackCd =
          e.activeManeuverId === 'flank_ambush' ? 2.25 : this.attackCooldownSec;
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    if (canEnemyDetectPlayer(rooms, state, e, 84)) {
      e.dir = getDirFromVector(dx, dy);
      const playerSnap = capturePlayerCombatSnapshot(state);
      const tCtx = buildEnemyTacticalContext(rooms, state, e);
      const decision = evaluateEnemyTacticalDecision(tCtx, playerSnap);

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
    } else {
      idlePatrolEnemy(rooms, state, e, dt, 8);
    }
  },
};
