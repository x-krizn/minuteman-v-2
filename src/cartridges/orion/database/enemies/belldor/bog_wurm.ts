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
  tickEnemyTacticalTimers,
} from '../../../systems/enemyTacticalAI';
import { resolveEnemyEquipmentPalette } from '../../../systems/render/enemyEquipmentRenderer';
import { EnemyEntity, EnemyWikiDefinition, OrionState } from '../../../types';

/**
 * Canonical database definition for `bogWurmEnemy` (`Bog Wurm`, id `'bog_wurm'`) — A wetland ambush hybrid of machine and flesh with glowing ætheric veins that hunts from corrosive water basins.
 */
export const bogWurmEnemy: EnemyWikiDefinition = {
  type: 'bog_wurm',
  name: 'Bog Wurm',
  spawnChar: 'W',
  faction: 'hostile',
  emissiveColor: '#38bdf8',
  tellRadius: 24,
  visionRadiusTiles: 5,
  description: 'A snake-like wetland ambusher of machine and flesh with glowing ætheric veins.',
  lore:
    'Can only submerge in corrosive bog water (~). When on dry ground and seeking stealth or regeneration, it slithers toward the nearest water pool first. Helping the Poe reveals its submerged form.',
  shields: { type: 'energy', capacity: 25 },
  armor: { type: 'Layered', threshold: 5, rating: 3, durability: 45 },
  frameIntegrity: 85,
  speed: 25,
  damage: 22,
  damageType: 'Pulse',
  tellDurationSec: 0.78,
  attackCooldownSec: 2.6,
  lootTable: [
    { itemId: 'corrupted_shard', chance: 0.65, count: 1 },
    { itemId: 'trade_coin', chance: 0.8, count: 8 },
  ],
  render25D(g, e, state, ey, isHurt, isWindup) {
    if (e.isSubmerged) {
      g.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(e.x, e.y, 7 + Math.sin(state.t * 4) * 2, 3, 0, 0, Math.PI * 2);
      g.stroke();
      return true; // Skip standard shadow/bar while submerged
    }
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isAttack = e.state === 'attack';
    const rearUpY = isWindup ? -4 * windupPct : isAttack ? 2 : 0;
    const hoodFlare = isWindup ? Math.round(windupPct * 3) : isAttack ? 2 : 0;

    // Lower serpentine coil (Set 3 Shadowcraft dark olive-gold scales + 1px dark outline)
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.strokeStyle = '#05070a';
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(e.x, ey - 5, 8, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Rearing upper body + flared Shadowcraft recon hood
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.beginPath();
    g.ellipse(e.x, ey - 10 + rearUpY, 6 + hoodFlare, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Golden Shadowcraft crest ridge & glowing Rubellite / Charoite ætheric spine veins
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(Math.round(e.x) - 4 - hoodFlare, Math.round(ey - 16 + rearUpY), 8 + hoodFlare * 2, 2);
    g.fillStyle = isWindup && windupPct > 0.5 ? '#fde047' : pal.gemPrimary;
    g.fillRect(Math.round(e.x) - 3 - hoodFlare, Math.round(ey - 14 + rearUpY), 6 + hoodFlare * 2, 3);
    g.fillStyle = isWindup || isAttack ? pal.gemCore : pal.visorGlow;
    g.fillRect(Math.round(e.x) - 2, Math.round(ey - 12 + rearUpY), 4, 2);
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    const tx = Math.floor(e.x / TILE_SIZE);
    const ty = Math.floor(e.y / TILE_SIZE);
    const onWater = rooms[state.room]?.[ty]?.[tx] === '~';

    // Strict rule: Bog Wurm can ONLY be submerged while standing on '~'
    if (!onWater) {
      e.isSubmerged = false;
    }

    if (e.stun > 0) {
      e.isSubmerged = false;
      e.stun -= dt;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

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
        e.stateTimer = 0.25;
        e.stateMaxTimer = 0.25;
        e.hasStruckThisAttack = false;
        const ang = e.attackAngle ?? Math.atan2(dy, dx);
        const mId = e.activeManeuverId;
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'corrosive_spit') {
          // Twin bio-corrosive mire globs to punish kiting or passive guard turtling
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 0.5,
            radius: 18,
            style: 'volley',
            color: '#4ade80',
            coreColor: '#dcfce7',
            life: 0.2,
            maxLife: 0.2,
            isEnemy: true,
          });
          for (const offset of [-0.14, 0.14]) {
            const pa = ang + offset;
            state.projectiles.push({
              x: e.x + Math.cos(pa) * 9,
              y: e.y + Math.sin(pa) * 9,
              z: 7,
              vx: Math.cos(pa) * 84,
              vy: Math.sin(pa) * 84,
              vz: 0,
              damage: Math.max(6, Math.round(e.damage * 0.78)),
              damageType: 'Pulse',
              isPlayer: false,
              life: 1.3,
              radius: 3.2,
              color: '#4ade80',
              trailColor: '#15803d',
              lightRadius: 16,
              visualShape: 'nova_orb',
            });
          }
        } else {
          const lungeDist = mId === 'mire_surge' ? 25 : 18;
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
            arcSpan: mId === 'mire_surge' ? Math.PI * 0.9 : Math.PI * 0.75,
            radius: mId === 'mire_surge' ? 30 : 26,
            length: mId === 'mire_surge' ? 30 : 26,
            width: 14,
            style: 'claw_bite',
            color: mId === 'mire_surge' ? '#34d399' : '#38bdf8',
            coreColor: '#e0f2fe',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: Math.PI * 2,
            radius: mId === 'mire_surge' ? 30 : 24,
            style: 'shockwave',
            color: mId === 'mire_surge' ? '#34d399' : '#38bdf8',
            coreColor: '#bae6fd',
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
        e.stateTimer =
          e.activeManeuverId === 'mire_surge'
            ? 0.78
            : e.activeManeuverId === 'corrosive_spit'
              ? 0.68
              : 0.72;
        e.stateMaxTimer = e.stateTimer;
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'idle';
        e.attackCd =
          e.activeManeuverId === 'corrosive_spit' ? 2.35 : this.attackCooldownSec;
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    // Helper: seek nearest '~' tile when the wurm wants to submerge and is not currently on '~'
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

    // Retreating to regenerate at < 60% HP: requires > 0 HP, uninterrupted out-of-hit window, and standing on '~'
    if (
      e.frame.integrity > 0 &&
      e.frame.integrity < e.frame.maxIntegrity * 0.6 &&
      e.attackCd > 0.4 &&
      e.hurt <= 0 &&
      (e.recentDamageTimer || 0) <= 0
    ) {
      if (seekWaterToSubmerge(1.1)) {
        if (e.frame.integrity > 0) {
          e.frame.integrity = Math.min(e.frame.maxIntegrity, e.frame.integrity + 6 * dt);
        }
        e.t += dt * 3;
        const driftX = Math.cos(e.t) * e.speed * 0.45 * dt;
        const driftY = Math.sin(e.t) * e.speed * 0.45 * dt;
        const nextTx = Math.floor((e.x + driftX) / TILE_SIZE);
        const nextTy = Math.floor((e.y + driftY) / TILE_SIZE);
        if (rooms[state.room]?.[nextTy]?.[nextTx] === '~') {
          stepEnemyWithCollision(rooms, state, e, driftX, driftY);
        }
      }
      return;
    }

    if (!canEnemyDetectPlayer(rooms, state, e, e.isFogBoss ? 115 : 80)) {
      if (!onWater) {
        if (!seekWaterToSubmerge(0.85)) {
          idlePatrolEnemy(rooms, state, e, dt, 7);
        }
      } else {
        e.isSubmerged = e.isFogBoss ? false : !lanternReveals;
        idlePatrolEnemy(rooms, state, e, dt, 6);
        const afterTx = Math.floor(e.x / TILE_SIZE);
        const afterTy = Math.floor(e.y / TILE_SIZE);
        if (rooms[state.room]?.[afterTy]?.[afterTx] !== '~') {
          e.isSubmerged = false;
        }
      }
      return;
    }

    e.dir = getDirFromVector(dx, dy);

    if (e.isFogBoss) {
      e.isSubmerged = false;
    } else if (dist <= 52) {
      // Breaches to ambush when player is within striking range
      e.isSubmerged = false;
    } else if (!onWater) {
      // Wants to stalk submerged outside 52px but is not on '~' -> seek '~' first
      if (seekWaterToSubmerge(1.0)) {
        return;
      }
    } else {
      e.isSubmerged = !lanternReveals;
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
