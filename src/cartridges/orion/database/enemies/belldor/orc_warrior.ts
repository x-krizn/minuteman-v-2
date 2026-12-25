/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getDirFromVector } from '../../../constants';
import {
  canEnemyDetectPlayer,
  hasClearGroundRay,
  idlePatrolEnemy,
  resolveOrcRaidTarget,
  stepEnemyAlongGridPath,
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
 * Canonical database definition for `orcWarriorEnemy` (`Orc Warrior`, id `'orc_warrior'`, load `'heavy'`) — A heavy shield-bearing brawler who closes distance relentlessly and hits like a siege ram..
 */
export const orcWarriorEnemy: EnemyWikiDefinition = {
  type: 'orc_warrior',
  name: 'Orc Warrior',
  spawnChar: 'o',
  faction: 'orc',
  emissiveColor: '#fb923c',
  tellRadius: 28,
  visionRadiusTiles: 5,
  companionSpawnType: 'orc_scout',
  companionSpawnChar: 's',
  description: 'A heavy shield-bearing brawler who closes distance relentlessly and hits like a siege ram.',
  lore:
    'Orcs always patrol Belldor in pairs: a heavy Warrior and a Scout. The Warrior anchors the front line with heavy hardened plating and a high-impulse boarding axe while the Scout fires from cover.',
  shields: { type: 'physical', capacity: 60 },
  armor: { type: 'Hardened', threshold: 9, rating: 4, durability: 75 },
  frameIntegrity: 95,
  speed: 21,
  damage: 28,
  damageType: 'Impact',
  tellDurationSec: 0.76,
  attackCooldownSec: 2.5,
  weightClass: 'heavy',
  baseWeight: 185,
  baseStability: 72,
  attackWeight: 68,
  attackSpeed: 158,
  commitment: 1.0,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 10 },
    { itemId: 'orc_war_paint', chance: 0.42 },
  ],
  render25D(g, e, _state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const isRecovery = e.state === 'recovery';
    const braceCrouch = isWindup ? 1 : isRecovery ? 2 : 0;
    const x = Math.round(e.x);
    const halfW = pal.isGorgath ? 8 : 7;
    const fullH = pal.isGorgath ? 18 : 16;
    const topY = Math.round(ey - fullH + braceCrouch);
    const bodyH = fullH - braceCrouch;

    // 1px dark silhouette outline
    g.fillStyle = '#05070a';
    g.fillRect(x - halfW - 1, topY - 1, halfW * 2 + 2, bodyH + 2);

    // Heavy armored greaves (Set 14 bronze / Set 15 dark plum-iron for Gorgath)
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - halfW, topY + bodyH - 5, halfW * 2, 5);

    // Layered lamellar cuirass & broad pauldrons
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - halfW, topY + 3, halfW * 2, Math.max(5, bodyH - 8));

    // Armored helm dome & crest (heavy Iron Tarkhan crest for Gorgath)
    g.fillStyle = isHurt ? '#ffffff' : pal.helm;
    g.fillRect(x - halfW + 2, topY, halfW * 2 - 4, 4);
    g.fillStyle = isHurt ? '#ffffff' : pal.crest;
    g.fillRect(x - (pal.isGorgath ? 4 : 3), topY - (pal.isGorgath ? 2 : 1), pal.isGorgath ? 8 : 6, pal.isGorgath ? 3 : 2);

    // Lamellar chestplate trim & pauldron rims (Set 14 warm gold / Set 15 rose-magenta)
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(x - halfW, topY + 4, 3, 5);
    g.fillRect(x + halfW - 3, topY + 4, 3, 5);
    g.fillRect(x - halfW + 2, topY + 6, halfW * 2 - 4, 2);
    g.fillRect(x - halfW + 2, topY + 10, halfW * 2 - 4, 1);

    // Visor slit & reactor / gemstone chest core
    g.fillStyle = isHurt ? '#ffffff' : '#05070a';
    g.fillRect(x - 3, topY + 2, 6, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.visorGlow;
    g.fillRect(x - 2, topY + 2, 4, 1);
    g.fillRect(x - 2, topY + 8, 4, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.gemSecondary;
    g.fillRect(x - 1, topY + 8, 2, 1);
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    const target = resolveOrcRaidTarget(rooms, state, e, dt);
    const dx = target.x - e.x;
    const dy = target.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.24;
        e.stateMaxTimer = 0.24;
        e.hasStruckThisAttack = false;
        const ang = e.attackAngle ?? Math.atan2(dy, dx);
        const mId = e.activeManeuverId;
        const isGorgath = Boolean(e.spawnKey?.includes('bog_relic_boss_3'));
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'aux_volley') {
          // Dorsal Bandolier concussive burst (Warrior) or LN-1200 Avalanche rocket salvo (Gorgath)
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.65,
            radius: 18,
            style: 'volley',
            color: isGorgath ? '#ef4444' : '#fb923c',
            coreColor: '#fef3c7',
            life: 0.22,
            maxLife: 0.22,
            isEnemy: true,
          });
          const offsets = isGorgath ? [-0.26, 0, 0.26] : [-0.14, 0.14];
          for (const offset of offsets) {
            const pa = ang + offset;
            state.projectiles.push({
              x: e.x + Math.cos(pa) * 9,
              y: e.y + Math.sin(pa) * 9,
              z: 7,
              vx: Math.cos(pa) * (isGorgath ? 86 : 78),
              vy: Math.sin(pa) * (isGorgath ? 86 : 78),
              vz: 0,
              damage: Math.max(8, Math.round(e.damage * (isGorgath ? 0.85 : 0.72))),
              damageType: 'Blast',
              isPlayer: false,
              life: 1.3,
              radius: isGorgath ? 3.6 : 2.8,
              color: isGorgath ? '#ef4444' : '#fb923c',
              trailColor: '#b91c1c',
              lightRadius: isGorgath ? 20 : 14,
              visualShape: isGorgath ? 'rocket' : 'blast_shell',
            });
          }
        } else {
          const lungeDist =
            mId === 'avalanche_surge' ? 26 : mId === 'guard_break_slam' ? 19 : 15;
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
            arcSpan: mId === 'guard_break_slam' ? Math.PI * 0.92 : Math.PI * 0.85,
            radius: mId === 'avalanche_surge' ? 30 : 26,
            width: mId === 'guard_break_slam' ? 20 : 16,
            style: mId === 'guard_break_slam' || mId === 'avalanche_surge' ? 'slam' : 'chop',
            color: mId === 'avalanche_surge' ? '#ef4444' : '#fb923c',
            coreColor: '#ffedd5',
            life: 0.26,
            maxLife: 0.26,
            isEnemy: true,
          });
          if (mId === 'avalanche_surge') {
            state.bladeTrails.push({
              x: e.x,
              y: e.y,
              z: e.z,
              angle: ang,
              arcSpan: Math.PI * 2,
              radius: 30,
              style: 'shockwave',
              color: '#ef4444',
              coreColor: '#fecaca',
              life: 0.28,
              maxLife: 0.28,
              isEnemy: true,
            });
            for (const offset of [-0.35, 0.35]) {
              const pa = ang + offset;
              state.projectiles.push({
                x: e.x + Math.cos(pa) * 10,
                y: e.y + Math.sin(pa) * 10,
                z: 7,
                vx: Math.cos(pa) * 82,
                vy: Math.sin(pa) * 82,
                vz: 0,
                damage: Math.max(8, Math.round(e.damage * 0.75)),
                damageType: 'Blast',
                isPlayer: false,
                life: 1.1,
                radius: 3.2,
                color: '#ef4444',
                trailColor: '#991b1b',
                lightRadius: 18,
                visualShape: 'rocket',
              });
            }
          }
          if (target.isNpc && target.npcEntity && dist < 26) {
            target.npcEntity.frame.integrity = Math.max(
              0,
              target.npcEntity.frame.integrity - e.damage
            );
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
          e.activeManeuverId === 'guard_break_slam'
            ? 0.82
            : e.activeManeuverId === 'avalanche_surge'
              ? 0.78
              : e.activeManeuverId === 'aux_volley'
                ? 0.64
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

    if (
      !state.flags?.orc_raid_active &&
      !target.isNpc &&
      !canEnemyDetectPlayer(rooms, state, e, 96)
    ) {
      idlePatrolEnemy(rooms, state, e, dt, 8);
      return;
    }

    // If a building wall, pillar, or town torch blocks the path to the target, navigate around it instead of getting stuck or slamming walls
    const hasClearPath = hasClearGroundRay(rooms, state, e.x, e.y, target.x, target.y);
    if (!hasClearPath) {
      const prevX = e.x;
      const prevY = e.y;
      stepEnemyAlongGridPath(rooms, state, e, target.x, target.y, e.speed * dt, dt);
      const mdx = e.x - prevX;
      const mdy = e.y - prevY;
      e.dir = Math.hypot(mdx, mdy) > 0.05 ? getDirFromVector(mdx, mdy) : getDirFromVector(dx, dy);
      return;
    }

    e.dir = getDirFromVector(dx, dy);
    const playerSnap = capturePlayerCombatSnapshot(state);
    const tCtx = buildEnemyTacticalContext(rooms, state, e, target);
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
      const prevX = e.x;
      const prevY = e.y;
      stepEnemyWithCollision(
        rooms,
        state,
        e,
        decision.moveDirX * step,
        decision.moveDirY * step
      );
      const moved = Math.hypot(e.x - prevX, e.y - prevY);
      const advancingTowardTarget = decision.moveDirX * dx + decision.moveDirY * dy > 0;
      if (advancingTowardTarget && moved < step * 0.25) {
        stepEnemyAlongGridPath(rooms, state, e, target.x, target.y, step, dt);
      }
    }
  },
};
