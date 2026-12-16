/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getDirFromVector, TILE_SIZE } from '../../../constants';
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
  spawnBossBroodling,
  tickEnemyTacticalTimers,
  triggerBossPhase2Transition,
} from '../../../systems/enemyTacticalAI';
import { resolveEnemyEquipmentPalette } from '../../../systems/render/enemyEquipmentRenderer';
import { EnemyEntity, EnemyWikiDefinition, OrionState } from '../../../types';

/**
 * Canonical database definition for `bogWurmHivelordEnemy` (`Bog Wurm Hivelord`, id `'bog_wurm_hivelord'`) —
 * Apex deep-hive sovereign of Belldor's Bog, combining towering bio-chitin armor, velocity-led 5-orb acid barrages, high-impulse Abyssal Mire Slams, and Phase-2 Hive Overdrive combos.
 */
export const bogWurmHivelordEnemy: EnemyWikiDefinition = {
  type: 'bog_wurm_hivelord',
  name: 'Bog Wurm Hivelord',
  faction: 'hostile',
  emissiveColor: '#f43f5e',
  tellRadius: 38,
  visionRadiusTiles: 7.5,
  description:
    'A colossal chitin-plated apex sovereign that rules the deepest flooded hives and abyssal crypt cores of Belldor.',
  lore:
    'Wreathed in twin crimson-cyan ætheric conduits, the Hivelord reads enemy movement vectors, shatters passive guards with Abyssal Mire Slams, and chains devastating Phase-2 barrages while summoning hive drones.',
  shields: { type: 'energy', capacity: 110 },
  armor: { type: 'Layered', threshold: 10, rating: 6, durability: 115 },
  frameIntegrity: 280,
  speed: 33,
  damage: 38,
  damageType: 'Pulse',
  tellDurationSec: 0.7,
  attackCooldownSec: 1.9,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 95 },
    { itemId: 'corrupted_shard', chance: 1.0, count: 2 },
    { itemId: 'grail_water', chance: 1.0, count: 2 },
    { itemId: 'kyanite', chance: 1.0, count: 1 },
  ],
  render25D(g, e, state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isAttack = e.state === 'attack';
    const isPhase2 = (e.bossPhase || 1) >= 2;
    const rearUpY = isWindup ? -6 * windupPct : isAttack ? 3 : 0;
    const hoodFlare = isWindup ? Math.round(windupPct * 5) : isAttack ? 4 : 0;

    // Ground sovereign pulse ring
    g.strokeStyle = isPhase2 ? pal.gemPrimary : pal.visorGlow;
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(e.x, e.y, 15 + Math.sin(state.t * 6) * 2.5, 6, 0, 0, Math.PI * 2);
    g.stroke();

    // Massive Set 4 Arcanum deep-emerald armored base coil + 1px dark outline
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.strokeStyle = '#05070a';
    g.lineWidth = 1.3;
    g.beginPath();
    g.ellipse(e.x, ey - 7, 13, 7, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Towering Arcanum emerald-prism bio-chitin column
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.beginPath();
    g.ellipse(e.x, ey - 16 + rearUpY, 9 + hoodFlare, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Bright jade Arcanum horn-crests & twin cyan-rubellite ætheric spine conduits
    g.fillStyle = isWindup && windupPct > 0.5 ? '#fde047' : pal.trim;
    g.fillRect(Math.round(e.x) - 8 - hoodFlare, Math.round(ey - 23 + rearUpY), 16 + hoodFlare * 2, 3);
    g.fillStyle = isPhase2 ? pal.gemPrimary : pal.visorGlow;
    g.fillRect(Math.round(e.x) - 5, Math.round(ey - 27 + rearUpY), 10, 4);
    g.fillStyle = isPhase2 ? pal.visorGlow : pal.gemPrimary;
    g.fillRect(Math.round(e.x) - 3, Math.round(ey - 19 + rearUpY), 6, 5);
    g.fillStyle = pal.gemCore;
    g.fillRect(Math.round(e.x) - 2, Math.round(ey - 29 + rearUpY), 4, 2);
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    e.isSubmerged = false;

    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    // Phase-2 Hive Overdrive below 55% HP
    if (e.frame.integrity <= e.frame.maxIntegrity * 0.55 && (e.bossPhase || 1) < 2) {
      triggerBossPhase2Transition(state, e, '#f43f5e', 'HIVE OVERDRIVE!', 39);
      e.enraged = true;
    }

    const dx = state.x - e.x;
    const dy = state.y - e.y;

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.26;
        e.stateMaxTimer = 0.26;
        e.hasStruckThisAttack = false;
        const ang = e.attackAngle ?? Math.atan2(dy, dx);
        const mId = e.activeManeuverId;
        const isP2 = (e.bossPhase || 1) >= 2;
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'brood_call') {
          // Hive Swarm Call: radial shockwave + up to 3 capped hive minions (Crawler + Bog Wurm)
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 2,
            radius: 38,
            style: 'shockwave',
            color: '#f43f5e',
            coreColor: '#bae6fd',
            life: 0.32,
            maxLife: 0.32,
            isEnemy: true,
          });
          spawnBossBroodling(rooms, state, e, 3, 'bog_crawler', 'Hive Swarmer');
          spawnBossBroodling(rooms, state, e, 3, isP2 ? 'bog_wurm' : 'bog_crawler', isP2 ? 'Hive Brood Wurm' : 'Hive Swarmer');
          e.broodSummonCd = 16.0;
        } else if (mId === 'acid_barrage') {
          // Predictive 5-orb corrosive barrage fan (tighter + higher velocity in Phase 2)
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.9,
            radius: 26,
            style: 'volley',
            color: '#f43f5e',
            coreColor: '#dcfce7',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
          const offsets = isP2 ? [-0.4, -0.2, 0, 0.2, 0.4] : [-0.36, -0.18, 0, 0.18, 0.36];
          for (const offset of offsets) {
            const pa = ang + offset;
            const isCenter = offset === 0;
            const projSpd = isCenter ? (isP2 ? 122 : 110) : isP2 ? 104 : 94;
            state.projectiles.push({
              x: e.x + Math.cos(pa) * 11,
              y: e.y + Math.sin(pa) * 11,
              z: 8,
              vx: Math.cos(pa) * projSpd,
              vy: Math.sin(pa) * projSpd,
              vz: 0,
              damage: Math.max(10, Math.round(e.damage * (isCenter ? 1.05 : 0.8))),
              damageType: isCenter ? 'Beam' : 'Pulse',
              isPlayer: false,
              life: 1.6,
              radius: isCenter ? 4.2 : 3.5,
              color: isCenter ? '#fda4af' : '#34d399',
              trailColor: isCenter ? '#f43f5e' : '#0891b2',
              lightRadius: 22,
              visualShape: isCenter ? 'beam' : 'nova_orb',
            });
          }
        } else if (mId === 'abyssal_slam') {
          // Long-reach Abyssal Mire Slam: explosive breach lunge + 36px radial shockwave
          const lungeDist = isP2 ? 34 : 28;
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
            arcSpan: Math.PI * 1.1,
            radius: 36,
            length: 36,
            width: 20,
            style: 'slam',
            color: '#f43f5e',
            coreColor: '#fef08a',
            life: 0.28,
            maxLife: 0.28,
            isEnemy: true,
          });
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 2,
            radius: 38,
            style: 'shockwave',
            color: '#38bdf8',
            coreColor: '#fda4af',
            life: 0.3,
            maxLife: 0.3,
            isEnemy: true,
          });
        } else {
          const lungeDist = mId === 'mire_surge' ? 30 : 22;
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
            arcSpan: Math.PI * 0.9,
            radius: 34,
            length: 34,
            width: 18,
            style: 'claw_bite',
            color: '#38bdf8',
            coreColor: '#fecdd3',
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
        e.state = 'recovery';
        const isP2 = (e.bossPhase || 1) >= 2;
        const chained = Boolean(e.comboChainPending);
        e.stateTimer = chained ? 0.2 : isP2 ? 0.42 : 0.54;
        e.stateMaxTimer = e.stateTimer;
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const queued = e.comboChainPending;
        e.state = 'idle';
        e.attackCd = queued
          ? 0.05
          : (e.bossPhase || 1) >= 2
            ? this.attackCooldownSec * 0.76
            : this.attackCooldownSec;
        clearEnemyActiveManeuver(e);
        if (queued) {
          e.comboChainPending = queued;
        }
      }
      return;
    }

    if (!canEnemyDetectPlayer(rooms, state, e, 136)) {
      idlePatrolEnemy(rooms, state, e, dt, 8);
      return;
    }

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

    // Keep Hivelord grounded on valid room coordinates
    const tx = Math.floor(e.x / TILE_SIZE);
    const ty = Math.floor(e.y / TILE_SIZE);
    if (!rooms[state.room]?.[ty]?.[tx]) {
      e.isSubmerged = false;
    }
  },
};
