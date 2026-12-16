/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getDirFromVector, TILE_SIZE } from '../../../constants';
import {
  canEnemyDetectPlayer,
  findNearestWaterTilePx,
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
 * Canonical database definition for `bogWurmQueenEnemy` (`Bog Wurm Queen`, id `'bog_wurm_queen'`) —
 * An alpha brood-matriarch mini-boss commanding flooded reliquaries and mire shrines with predictive 3-glob acid fans, water-empowered surges, and capped Bog Crawler brood calls.
 */
export const bogWurmQueenEnemy: EnemyWikiDefinition = {
  type: 'bog_wurm_queen',
  name: 'Bog Wurm Queen',
  faction: 'hostile',
  emissiveColor: '#a855f7',
  tellRadius: 32,
  visionRadiusTiles: 6.5,
  description:
    'A towering brood-matriarch whose bioluminescent crest commands flooded reliquaries and mire shrines.',
  lore:
    'Larger, swifter, and far deadlier than common Bog Wurms. Submerges in corrosive pools to ambush careless pilots, fires predictive corrosive fans, and summons Bog Crawler broods when pressed.',
  shields: { type: 'energy', capacity: 65 },
  armor: { type: 'Layered', threshold: 8, rating: 5, durability: 80 },
  frameIntegrity: 185,
  speed: 30,
  damage: 30,
  damageType: 'Pulse',
  tellDurationSec: 0.72,
  attackCooldownSec: 2.15,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 45 },
    { itemId: 'corrupted_shard', chance: 1.0, count: 1 },
    { itemId: 'grail_water', chance: 0.65, count: 1 },
  ],
  render25D(g, e, state, ey, isHurt, isWindup) {
    if (e.isSubmerged) {
      g.strokeStyle = 'rgba(168, 85, 247, 0.55)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(e.x, e.y, 10 + Math.sin(state.t * 5) * 2.5, 4.5, 0, 0, Math.PI * 2);
      g.stroke();
      return true;
    }

    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isAttack = e.state === 'attack';
    const isPhase2 = (e.bossPhase || 1) >= 2;
    const rearUpY = isWindup ? -5 * windupPct : isAttack ? 2 : 0;
    const hoodFlare = isWindup ? Math.round(windupPct * 4) : isAttack ? 3 : 0;

    // Phase 2 bio-aura ring
    if (isPhase2) {
      g.strokeStyle = pal.gemPrimary;
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(e.x, e.y, 13 + Math.sin(state.t * 7) * 2, 5, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // Broad armored lower coil (Set 3 Shadowcraft dark olive-gold scales + 1px dark outline)
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.strokeStyle = '#05070a';
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(e.x, ey - 6, 10, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Rearing regal torso & flared brood hood (Set 3 Shadowcraft olive-gold plating)
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.beginPath();
    g.ellipse(e.x, ey - 13 + rearUpY, 7 + hoodFlare, 10, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Golden Shadowcraft crest ridges & Rubellite/Charoite bioluminescent brood crown
    g.fillStyle = isWindup && windupPct > 0.5 ? '#fde047' : pal.trim;
    g.fillRect(Math.round(e.x) - 6 - hoodFlare, Math.round(ey - 19 + rearUpY), 12 + hoodFlare * 2, 3);
    g.fillStyle = isPhase2 ? pal.gemPrimary : pal.visorGlow;
    g.fillRect(Math.round(e.x) - 4, Math.round(ey - 23 + rearUpY), 8, 4);
    g.fillStyle = isWindup || isAttack ? pal.gemCore : pal.gemSecondary;
    g.fillRect(Math.round(e.x) - 2, Math.round(ey - 15 + rearUpY), 4, 3);
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    const tx = Math.floor(e.x / TILE_SIZE);
    const ty = Math.floor(e.y / TILE_SIZE);
    const onWater = rooms[state.room]?.[ty]?.[tx] === '~';

    if (!onWater) {
      e.isSubmerged = false;
    }

    if (e.stun > 0) {
      e.isSubmerged = false;
      e.stun -= dt;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    // Phase-2 Brood Overdrive below 55% HP
    if (e.frame.integrity <= e.frame.maxIntegrity * 0.55 && (e.bossPhase || 1) < 2) {
      triggerBossPhase2Transition(state, e, '#34d399', 'BROOD FRENZY!', 34);
    }

    const lanternReveals = Boolean(
      state.flags?.poe_lantern_gift || state.flags?.poe_state === 'helped'
    );

    const dx = state.x - e.x;
    const dy = state.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (e.state === 'windup') {
      e.isSubmerged = false;
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.24;
        e.stateMaxTimer = 0.24;
        e.hasStruckThisAttack = false;
        const ang = e.attackAngle ?? Math.atan2(dy, dx);
        const mId = e.activeManeuverId;
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'brood_call') {
          // Brood Call pulse + spawn up to 2 capped Bog Crawler broodlings
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 2,
            radius: 34,
            style: 'shockwave',
            color: '#a855f7',
            coreColor: '#dcfce7',
            life: 0.3,
            maxLife: 0.3,
            isEnemy: true,
          });
          spawnBossBroodling(rooms, state, e, 2, 'bog_crawler', 'Queen Broodling');
          spawnBossBroodling(rooms, state, e, 2, 'bog_crawler', 'Queen Broodling');
          e.broodSummonCd = 14.0;
        } else if (mId === 'acid_barrage' || mId === 'corrosive_spit') {
          // Predictive 3-glob corrosive fan (tighter, faster in Phase 2)
          const isP2 = (e.bossPhase || 1) >= 2;
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.65,
            radius: 22,
            style: 'volley',
            color: '#34d399',
            coreColor: '#dcfce7',
            life: 0.22,
            maxLife: 0.22,
            isEnemy: true,
          });
          for (const offset of [-0.22, 0, 0.22]) {
            const pa = ang + offset;
            const projSpd = isP2 ? 104 : 94;
            state.projectiles.push({
              x: e.x + Math.cos(pa) * 10,
              y: e.y + Math.sin(pa) * 10,
              z: 7,
              vx: Math.cos(pa) * projSpd,
              vy: Math.sin(pa) * projSpd,
              vz: 0,
              damage: Math.max(8, Math.round(e.damage * (offset === 0 ? 0.92 : 0.78))),
              damageType: 'Pulse',
              isPlayer: false,
              life: 1.45,
              radius: 3.6,
              color: '#34d399',
              trailColor: '#7e22ce',
              lightRadius: 18,
              visualShape: 'nova_orb',
            });
          }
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
            arcSpan: mId === 'mire_surge' ? Math.PI * 1.0 : Math.PI * 0.82,
            radius: mId === 'mire_surge' ? 34 : 28,
            length: mId === 'mire_surge' ? 34 : 28,
            width: 16,
            style: 'claw_bite',
            color: '#a855f7',
            coreColor: '#dcfce7',
            life: 0.26,
            maxLife: 0.26,
            isEnemy: true,
          });
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 2,
            radius: mId === 'mire_surge' ? 32 : 26,
            style: 'shockwave',
            color: '#34d399',
            coreColor: '#f5d0fe',
            life: 0.26,
            maxLife: 0.26,
            isEnemy: true,
          });
        }
      }
      return;
    }

    if (e.state === 'attack') {
      e.isSubmerged = false;
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'recovery';
        const isP2 = (e.bossPhase || 1) >= 2;
        const chained = Boolean(e.comboChainPending);
        e.stateTimer = chained ? 0.22 : isP2 ? 0.44 : 0.56;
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
            ? this.attackCooldownSec * 0.78
            : this.attackCooldownSec;
        clearEnemyActiveManeuver(e);
        if (queued) {
          e.comboChainPending = queued;
        }
      }
      return;
    }

    const seekWaterToSubmerge = (speedMult: number = 1.0): boolean => {
      if (onWater) {
        e.isSubmerged = !e.isFogBoss && !lanternReveals;
        return true;
      }
      e.isSubmerged = false;
      const waterTarget = findNearestWaterTilePx(rooms, state, e.x, e.y, 10);
      if (waterTarget) {
        const wdx = waterTarget.x - e.x;
        const wdy = waterTarget.y - e.y;
        const wDist = Math.hypot(wdx, wdy) || 1;
        e.dir = getDirFromVector(wdx, wdy);
        stepEnemyWithCollision(
          rooms,
          state,
          e,
          (wdx / wDist) * e.speed * speedMult * dt,
          (wdy / wDist) * e.speed * speedMult * dt
        );
        const newTx = Math.floor(e.x / TILE_SIZE);
        const newTy = Math.floor(e.y / TILE_SIZE);
        if (rooms[state.room]?.[newTy]?.[newTx] === '~') {
          e.isSubmerged = !e.isFogBoss && !lanternReveals;
          return true;
        }
      }
      return false;
    };

    if (!canEnemyDetectPlayer(rooms, state, e, 118)) {
      if (!onWater) {
        if (!seekWaterToSubmerge(0.9)) {
          idlePatrolEnemy(rooms, state, e, dt, 8);
        }
      } else {
        e.isSubmerged = !e.isFogBoss && !lanternReveals;
        idlePatrolEnemy(rooms, state, e, dt, 7);
        const afterTx = Math.floor(e.x / TILE_SIZE);
        const afterTy = Math.floor(e.y / TILE_SIZE);
        if (rooms[state.room]?.[afterTy]?.[afterTx] !== '~') {
          e.isSubmerged = false;
        }
      }
      return;
    }

    e.dir = getDirFromVector(dx, dy);
    if (dist <= 62 || (e.bossPhase || 1) >= 2) {
      e.isSubmerged = false;
    } else if (onWater) {
      e.isSubmerged = !e.isFogBoss && !lanternReveals;
    }

    const playerSnap = capturePlayerCombatSnapshot(state);
    const tCtx = buildEnemyTacticalContext(rooms, state, e);
    const decision = evaluateEnemyTacticalDecision(tCtx, playerSnap);

    if (decision.maneuver) {
      e.isSubmerged = false;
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
    const finalTx = Math.floor(e.x / TILE_SIZE);
    const finalTy = Math.floor(e.y / TILE_SIZE);
    if (rooms[state.room]?.[finalTy]?.[finalTx] !== '~') {
      e.isSubmerged = false;
    }
  },
};
