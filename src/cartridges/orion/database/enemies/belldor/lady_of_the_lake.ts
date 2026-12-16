/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../../engine/core/soundSystem';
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
  triggerBossPhase2Transition,
} from '../../../systems/enemyTacticalAI';
import { resolveEnemyEquipmentPalette } from '../../../systems/render/enemyEquipmentRenderer';
import { addOrionInventoryItem, notifyOrionStateChange } from '../../../systems/stateStore';
import { EnemyEntity, EnemyWikiDefinition, OrionState } from '../../../types';

/**
 * Canonical database definition for `ladyOfTheLakeEnemy` (`The Lady of the Lake`, id `'lady_of_the_lake'`) — Something half machine and half serpent, an old name twisted by the æther..
 */
export const ladyOfTheLakeEnemy: EnemyWikiDefinition = {
  type: 'lady_of_the_lake',
  name: 'The Lady of the Lake',
  faction: 'hostile',
  emissiveColor: '#c084fc',
  tellRadius: 38,
  visionRadiusTiles: 8,
  description: 'Something half machine and half serpent, an old name twisted by the æther.',
  lore:
    'Whoever collects all items on Bedivere’s numbered list and returns to the bog will find the water has been waiting.',
  shields: { type: 'energy', capacity: 130 },
  armor: { type: 'Reactive', threshold: 9, rating: 6, durability: 115 },
  frameIntegrity: 265,
  speed: 33,
  damage: 42,
  damageType: 'Wave',
  tellDurationSec: 0.82,
  attackCooldownSec: 2.15,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 100 },
    { itemId: 'corrupted_shard', chance: 1.0, count: 3 },
    { itemId: 'grail_water', chance: 1.0, count: 2 },
    { itemId: 'titanite', chance: 1.0, count: 1 },
    { itemId: 'moonstone', chance: 1.0, count: 1 },
  ],
  onDeath(state, _e, ctx) {
    state.flags = state.flags || {};
    state.clearedRooms = state.clearedRooms || {};
    state.unlockedGates = state.unlockedGates || {};
    state.clearedRooms['2,1:lady_of_the_lake'] = true;
    state.flags.mini_dng_west_cathedral_cleared = true;
    state.unlockedGates['2,1'] = true;
    const firstVictory = !state.flags.lady_of_the_lake_defeated;
    state.flags.lady_of_the_lake_defeated = true;
    if (firstVictory) {
      addOrionInventoryItem(state, 'scabbard_of_avalon', 1);
      if (state.equipmentSlots) {
        state.equipmentSlots.ownedLoreBoundRelics =
          state.equipmentSlots.ownedLoreBoundRelics || {};
        state.equipmentSlots.ownedLoreBoundRelics.scabbard_of_avalon =
          (state.equipmentSlots.ownedLoreBoundRelics.scabbard_of_avalon || 0) + 1;
      }
      ctx.say(
        'THE LADY OF THE LAKE VANQUISHED! · CLAIMED LORE-BOUND RELIC: THE SCABBARD OF AVALON!'
      );
    } else {
      ctx.say('THE LADY OF THE LAKE VANQUISHED ONCE MORE — WATERS CALM UNTIL NEXT REST.');
    }
    soundSystem.playPowerup();
    notifyOrionStateChange();
  },
  render25D(g, e, state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const riseY = isWindup ? -Math.round(windupPct * 4) : 0;
    const x = Math.round(e.x);
    const topY = Math.round(ey - 20 + riseY);
    const bodyH = 20 - riseY;

    // Resonant water-surface ripple halo
    g.strokeStyle = pal.visorGlow;
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(e.x, e.y, 12 + windupPct * 3, 5, 0, 0, Math.PI * 2);
    g.stroke();

    // 1px dark silhouette outline
    g.fillStyle = '#05070a';
    g.fillRect(x - 7, topY - 1, 14, bodyH + 2);

    // Lower Set 4 Arcanum emerald skirt/coil
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - 6, topY + bodyH - 7, 12, 7);

    // Emerald-jade prism mantle & armored corset (Set 4 Arcanum Projector)
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - 6, topY + 3, 12, Math.max(7, bodyH - 10));

    // Bright jade prism lattice & Omniscient dome crown
    g.fillStyle = isHurt ? '#ffffff' : pal.helm;
    g.fillRect(x - 4, topY, 8, 4);
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(x - 5, topY + 5, 10, 2);
    g.fillRect(x - 2, topY + 4, 4, 8);
    g.fillRect(x - 6, topY + 4, 2, 4);
    g.fillRect(x + 4, topY + 4, 2, 4);

    // Luminous cyan core & Rubellite/Charoite arcane diadem
    g.fillStyle = isHurt ? '#ffffff' : pal.gemPrimary;
    g.fillRect(x - 3, topY - 2, 6, 2);
    g.fillStyle = isHurt ? '#ffffff' : '#05070a';
    g.fillRect(x - 3, topY + 2, 6, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.visorGlow;
    g.fillRect(x - 2, topY + 2, 4, 1);
    g.fillRect(x - 1, topY + 8, 2, 3);

    // 5-orb arcane wave crown materializes during windup
    if (isWindup) {
      const orbCount = Math.max(1, Math.ceil(windupPct * 5));
      for (let i = 0; i < orbCount; i++) {
        const ang = -Math.PI * 0.8 + (i / 4) * Math.PI * 0.6 + state.t * 2;
        const ox = e.x + Math.cos(ang) * 9;
        const oy = ey - 16 + riseY + Math.sin(ang) * 5;
        g.fillStyle =
          windupPct > 0.65
            ? '#fde047'
            : i % 2 === 0
              ? pal.visorGlow
              : pal.gemPrimary;
        g.fillRect(Math.round(ox) - 1, Math.round(oy) - 1, 2, 2);
      }
    }
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    if ((e.bossPhase || 1) < 2 && e.frame.integrity <= e.frame.maxIntegrity * 0.55) {
      triggerBossPhase2Transition(state, e, '#c084fc', 'AVALON SURGE!', 38);
    }

    const dx = state.x - e.x;
    const dy = state.y - e.y;

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.3;
        e.stateMaxTimer = 0.3;
        e.hasStruckThisAttack = false;
        const baseAngle = e.attackAngle ?? Math.atan2(dy, dx);
        const mId = e.activeManeuverId;
        state.bladeTrails = state.bladeTrails || [];

        if (mId === 'arcane_blink_burst') {
          // Backstep / Radiant Dash shockwave pulse + evasive glide away + 3 trailing counter orbs
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 2,
            radius: 34,
            style: 'shockwave',
            color: '#c084fc',
            coreColor: '#f5d0fe',
            life: 0.28,
            maxLife: 0.28,
            isEnemy: true,
          });
          // Evasive phase-step backward
          stepEnemyWithCollision(
            rooms,
            state,
            e,
            -Math.cos(baseAngle) * 30,
            -Math.sin(baseAngle) * 30
          );
          for (const offset of [-0.32, 0, 0.32]) {
            const ang = baseAngle + offset;
            state.projectiles.push({
              x: e.x + Math.cos(ang) * 10,
              y: e.y + Math.sin(ang) * 10,
              z: 8,
              vx: Math.cos(ang) * 92,
              vy: Math.sin(ang) * 92,
              vz: 0,
              damage: Math.round(e.damage * 0.88),
              damageType: 'Wave',
              isPlayer: false,
              life: 1.4,
              radius: 3.5,
              color: '#e879f9',
              trailColor: '#7e22ce',
              lightRadius: 20,
              visualShape: 'nova_orb',
            });
          }
        } else if (mId === 'arcane_lance') {
          // Arcane Annihilation focused high-velocity piercing beam + twin converging flank waves
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 0.45,
            radius: 30,
            style: 'volley',
            color: '#38bdf8',
            coreColor: '#e0f2fe',
            life: 0.26,
            maxLife: 0.26,
            isEnemy: true,
          });
          state.projectiles.push({
            x: e.x + Math.cos(baseAngle) * 12,
            y: e.y + Math.sin(baseAngle) * 12,
            z: 8,
            vx: Math.cos(baseAngle) * 136,
            vy: Math.sin(baseAngle) * 136,
            vz: 0,
            damage: Math.round(e.damage * 1.2),
            damageType: 'Beam',
            isPlayer: false,
            life: 1.5,
            radius: 4.4,
            color: '#e0f2fe',
            trailColor: '#38bdf8',
            lightRadius: 26,
            visualShape: 'beam',
          });
          for (const offset of [-0.18, 0.18]) {
            const ang = baseAngle + offset;
            state.projectiles.push({
              x: e.x + Math.cos(ang) * 10,
              y: e.y + Math.sin(ang) * 10,
              z: 8,
              vx: Math.cos(ang) * 102,
              vy: Math.sin(ang) * 102,
              vz: 0,
              damage: Math.round(e.damage * 0.92),
              damageType: 'Wave',
              isPlayer: false,
              life: 1.5,
              radius: 3.4,
              color: '#38bdf8',
              trailColor: '#c084fc',
              lightRadius: 20,
              visualShape: 'wave',
            });
          }
        } else {
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 0.95,
            radius: 26,
            style: 'volley',
            color: '#c084fc',
            coreColor: '#f5d0fe',
            life: 0.26,
            maxLife: 0.26,
            isEnemy: true,
          });
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 2,
            radius: 28,
            style: 'shockwave',
            color: '#38bdf8',
            coreColor: '#e0f2fe',
            life: 0.28,
            maxLife: 0.28,
            isEnemy: true,
          });
          for (const offset of [-0.45, -0.22, 0, 0.22, 0.45]) {
            const ang = baseAngle + offset;
            const isCenterBeam = offset === 0;
            state.projectiles.push({
              x: e.x + Math.cos(ang) * 10,
              y: e.y + Math.sin(ang) * 10,
              z: 8,
              vx: Math.cos(ang) * (isCenterBeam ? 98 : 88),
              vy: Math.sin(ang) * (isCenterBeam ? 98 : 88),
              vz: 0,
              damage: Math.round(e.damage * (isCenterBeam ? 1.15 : 1.08)),
              damageType: 'Wave',
              isPlayer: false,
              life: 1.65,
              radius: isCenterBeam ? 4.0 : 3.5,
              color: isCenterBeam ? '#f5d0fe' : '#38bdf8',
              trailColor: '#c084fc',
              lightRadius: 24,
              visualShape: isCenterBeam ? 'beam' : 'wave',
            });
          }
        }
      }
      return;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const isP2 = (e.bossPhase || 1) >= 2;
        const chainsNext = isP2 && e.activeManeuverId === 'arcane_blink_burst' && !e.comboChainPending;
        e.state = 'recovery';
        e.stateTimer = chainsNext
          ? 0.24
          : e.activeManeuverId === 'arcane_blink_burst'
            ? isP2
              ? 0.38
              : 0.48
            : isP2
              ? 0.5
              : 0.62;
        e.stateMaxTimer = e.stateTimer;
        if (chainsNext) {
          e.comboChainPending = 'arcane_lance';
        }
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const isP2 = (e.bossPhase || 1) >= 2;
        const chained = Boolean(
          e.comboChainPending && e.activeManeuverId === 'arcane_blink_burst'
        );
        e.state = 'idle';
        e.attackCd = chained
          ? 0.16
          : isP2
            ? 1.6
            : e.activeManeuverId === 'arcane_blink_burst'
              ? 1.85
              : this.attackCooldownSec;
        if (!chained) {
          e.comboChainPending = null;
        }
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    if (!canEnemyDetectPlayer(rooms, state, e, 184)) {
      idlePatrolEnemy(rooms, state, e, dt, 10);
      return;
    }

    e.dir = getDirFromVector(dx, dy);
    e.t += dt;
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
  },
};
