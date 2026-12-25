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
 * Canonical database definition for `orcScoutEnemy` (`Orc Scout`, id `'orc_scout'`) — Ranged skirmisher that stays back, shoots from range, and slips away to heal if hurt..
 */
export const orcScoutEnemy: EnemyWikiDefinition = {
  type: 'orc_scout',
  name: 'Orc Scout',
  spawnChar: 's',
  faction: 'orc',
  emissiveColor: '#fdba74',
  tellRadius: 26,
  visionRadiusTiles: 5,
  companionSpawnType: 'orc_warrior',
  companionSpawnChar: 'o',
  description:
    'Ranged skirmisher that fires staggered volleys from cover and carries one interruptible Mend Flask.',
  lore:
    'Orcs patrol Belldor in tight Warrior-and-Scout duos. The Scout staggers its shots off-beat from the Warrior and carries a single Demantoid Flask—strike it during its stationary cast to shatter the heal.',
  shields: { type: 'energy', capacity: 18 },
  armor: { type: 'Ablative', threshold: 3, rating: 1, durability: 28 },
  frameIntegrity: 46,
  speed: 27,
  damage: 17,
  damageType: 'Pierce',
  tellDurationSec: 0.68,
  attackCooldownSec: 2.6,
  lootTable: [
    { itemId: 'trade_coin', chance: 0.85, count: 6 },
    { itemId: 'demantoid_flask', chance: 0.55 },
  ],
  render25D(g, e, _state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isChannelingFlask = Boolean(e.isChannelingHeal && isWindup);
    const isRecovery = e.state === 'recovery';
    const kneelDrop = isWindup && !isChannelingFlask ? 2 : isRecovery ? 1 : 0;
    const x = Math.round(e.x);
    const topY = Math.round(ey - 13 + kneelDrop);
    const bodyH = 13 - kneelDrop;

    // 1px dark contrast silhouette outline
    g.fillStyle = '#05070a';
    g.fillRect(x - 5, topY - 1, 10, bodyH + 2);

    // Lower greaves (Set 13 Steppe Outrider dark slate-green)
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - 4, topY + bodyH - 4, 8, 4);

    // Sleek brigandine cuirass & hood (Set 13 sage plating)
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - 4, topY, 8, Math.max(4, bodyH - 4));

    // Outrider mint trim across shoulders and chest clasp
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(x - 4, topY + 4, 8, 2);
    g.fillRect(x - 2, topY, 4, 1);

    // Visor optics slit + Spinel/Charoite socketed chest gem node
    g.fillStyle = isHurt ? '#ffffff' : '#05070a';
    g.fillRect(x - 3, topY + 2, 6, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.visorGlow;
    g.fillRect(x - 2, topY + 2, 4, 1);
    g.fillStyle = isHurt ? '#ffffff' : pal.gemSecondary;
    g.fillRect(x - 1, topY + 6, 2, 2);

    if (isChannelingFlask) {
      // Stationary glowing emerald Demantoid Flask raised overhead during interruptible channel
      const liftY = Math.round(windupPct * 3);
      g.fillStyle = '#05070a';
      g.fillRect(x - 3, ey - 17 - liftY, 6, 6);
      g.fillStyle = '#4ade80';
      g.fillRect(x - 2, ey - 16 - liftY, 4, 4);
      g.fillStyle = '#dcfce7';
      g.fillRect(x - 1, ey - 15 - liftY, 2, 2);
    }
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    if (e.frame.integrity <= 0) return;

    if (e.stun > 0) {
      e.isChannelingHeal = false;
      e.stun -= dt;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    const target = resolveOrcRaidTarget(rooms, state, e, dt);
    const dx = target.x - e.x;
    const dy = target.y - e.y;

    if (e.state === 'windup') {
      const mId = e.activeManeuverId;
      // Stationary interruptible Mend Flask cast: emits rising emerald motes; zero movement
      if (mId === 'flask_mend') {
        if (!e.isChannelingHeal || (e.healCharges ?? 0) <= 0) {
          e.state = 'idle';
          clearEnemyActiveManeuver(e);
          return;
        }
        e.stateTimer -= dt;
        if (Math.random() < 0.35) {
          state.particles.push({
            x: e.x + (Math.random() - 0.5) * 7,
            y: e.y + (Math.random() - 0.5) * 4,
            z: 6,
            vx: 0,
            vy: -9,
            vz: 12,
            life: 0.28,
            maxLife: 0.28,
            color: '#4ade80',
            size: 2,
            fade: true,
          });
        }
        if (e.stateTimer <= 0) {
          // Consume the single finite flask charge and apply one clean burst heal
          e.healCharges = Math.max(0, (e.healCharges ?? 1) - 1);
          e.isChannelingHeal = false;
          const healAmt = Math.max(12, Math.round(e.frame.maxIntegrity * 0.45));
          e.frame.integrity = Math.min(e.frame.maxIntegrity, e.frame.integrity + healAmt);
          e.frame.state = e.frame.integrity <= 40 ? 'Critical' : 'Operational';
          e.state = 'recovery';
          e.stateTimer = 0.42;
          e.stateMaxTimer = 0.42;
          for (let p = 0; p < 8; p++) {
            const ang = (Math.PI * 2 * p) / 8;
            state.particles.push({
              x: e.x,
              y: e.y,
              z: 8,
              vx: Math.cos(ang) * 24,
              vy: Math.sin(ang) * 24,
              vz: 14,
              life: 0.34,
              maxLife: 0.34,
              color: '#4ade80',
              size: 2.5,
              fade: true,
            });
          }
        }
        return;
      }

      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.18;
        e.stateMaxTimer = 0.18;
        const ang = e.attackAngle ?? Math.atan2(dy, dx);
        state.bladeTrails = state.bladeTrails || [];
        state.bladeTrails.push({
          x: e.x,
          y: e.y,
          z: e.z,
          angle: ang,
          arcSpan: mId === 'suppression_burst' ? Math.PI * 0.62 : Math.PI * 0.42,
          radius: 15,
          style: 'volley',
          color: mId === 'suppression_burst' ? '#f97316' : '#fb923c',
          coreColor: '#ffedd5',
          life: 0.18,
          maxLife: 0.18,
          isEnemy: true,
        });

        const offsets = mId === 'suppression_burst' ? [-0.18, 0, 0.18] : [0];
        const dmgScale = mId === 'suppression_burst' ? 0.72 : 1.0;
        const speedPx = mId === 'suppression_burst' ? 94 : 88;
        for (const offset of offsets) {
          const pa = ang + offset;
          state.projectiles.push({
            x: e.x + Math.cos(pa) * 8,
            y: e.y + Math.sin(pa) * 8,
            z: 6,
            vx: Math.cos(pa) * speedPx,
            vy: Math.sin(pa) * speedPx,
            vz: 0,
            damage: Math.max(5, Math.round(e.damage * dmgScale)),
            damageType: 'Pierce',
            isPlayer: false,
            life: 1.45,
            radius: 2.5,
            color: mId === 'suppression_burst' ? '#f97316' : '#fb923c',
            trailColor: '#ea580c',
            lightRadius: 14,
            visualShape: 'arrow',
          });
        }
      }
      return;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'recovery';
        e.stateTimer = e.activeManeuverId === 'suppression_burst' ? 0.62 : 0.58;
        e.stateMaxTimer = e.stateTimer;
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'idle';
        e.attackCd =
          e.activeManeuverId === 'flask_mend' ? 1.8 : this.attackCooldownSec;
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    if (
      !state.flags?.orc_raid_active &&
      !target.isNpc &&
      !canEnemyDetectPlayer(rooms, state, e, 102)
    ) {
      idlePatrolEnemy(rooms, state, e, dt, 8);
      return;
    }

    // If a building wall, pillar, or town torch blocks the path to the target, navigate around it instead of stalling or shooting into walls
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
