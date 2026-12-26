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
import { EnemyEntity, EnemyWikiDefinition, OrionCombatContext, OrionState } from '../../../types';
import { TRISTAN_SPRITE_CONFIG } from './tristanSpriteSheet';

function handleGrailKnightDefeat(
  state: OrionState,
  e: EnemyEntity,
  ctx: OrionCombatContext
): void {
  state.flags = state.flags || {};
  if (!e.isFogBoss && !e.isDungeonGuardian && !e.isAbyssElite) {
    state.flags[`grail_knight_defeated:${e.type}`] = true;
  }
  const fragClaimKey = `grail_fragment_claimed:${e.type}`;
  const curFrags = Number(state.flags.grail_fragments || 0);
  const awardedFrag = !state.flags[fragClaimKey] && curFrags < 3;
  if (awardedFrag) {
    state.flags[fragClaimKey] = true;
    state.flags.grail_fragments = Math.min(3, curFrags + 1);
    addOrionInventoryItem(state, 'grail_fragment', 1);
  }

  const remainingKnights = (state.enemies || []).filter((rem) => rem && rem.faction === 'camelot');
  if (
    remainingKnights.length === 0 &&
    state.flags.knights_pulled_together &&
    !state.flags.knights_oath_earned
  ) {
    state.flags.knights_oath_earned = true;
    state.equippedFeats = state.equippedFeats || [];
    if (!state.equippedFeats.includes('knights_oath')) {
      state.equippedFeats.push('knights_oath');
      addOrionInventoryItem(state, 'knights_oath', 1);
    }
    soundSystem.playPowerup();
    ctx.say("3V1 VICTORY! FEAT EARNED: KNIGHT'S OATH (+25% VS CAMELOT)");
  } else if (awardedFrag) {
    ctx.say(`GRAIL FRAGMENT RECOVERED (${state.flags.grail_fragments}/3)`);
  }
  notifyOrionStateChange();
}

/**
 * Canonical database definition for `tristanKnightEnemy` (`Sir Tristan (Dawnblade Duelist)`, id `'tristan_knight'`) — A relentless Camelot duelist wielding the HL-110 Dawnblade and TI-110 Aegis Buckler with counter-lunges and radiant cleave arcs.
 */
export const tristanKnightEnemy: EnemyWikiDefinition = {
  type: 'tristan_knight',
  name: 'Sir Tristan (Dawnblade Duelist)',
  faction: 'camelot',
  emissiveColor: '#fbbf24',
  sprite: TRISTAN_SPRITE_CONFIG,
  tellRadius: 36,
  visionRadiusTiles: 7,
  description:
    'A swift Grail Knight duelist wielding the HL-110 Dawnblade and TI-110 Aegis Buckler, pairing frontal buckler parries with radiant beam-cleave lunges.',
  lore:
    'Clad in Set 12 Camelot Knight Errant plate and drilled in S-04 Knightly Bastard-Sword, Tristan closes behind his buckler and punishes openings with Conduit-Vented Dawnblade arcs.',
  shields: { type: 'physical', capacity: 80 },
  armor: { type: 'Reactive', threshold: 7, rating: 5, durability: 95 },
  frameIntegrity: 195,
  speed: 35,
  damage: 35,
  damageType: 'Beam',
  tellDurationSec: 0.66,
  attackCooldownSec: 1.9,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 40 },
    { itemId: 'grail_fragment', chance: 1.0, count: 1 },
    { itemId: 'bedivere_relic', chance: 1.0, count: 1 },
  ],
  onDeath(state, e, ctx) {
    handleGrailKnightDefeat(state, e, ctx);
  },
  render25D(g, e, _state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const stanceDrop = isWindup ? Math.round(windupPct * 2) : 0;
    const x = Math.round(e.x);
    const topY = Math.round(ey - 18 + stanceDrop);
    const bodyH = 18 - stanceDrop;

    // 1px dark silhouette outline
    g.fillStyle = '#05070a';
    g.fillRect(x - 7, topY - 1, 14, bodyH + 2);

    // Agile Set 12 Camelot duelist greaves
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - 6, topY + bodyH - 5, 12, 5);

    // Polished Set 12 silver-steel duelist cuirass
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - 6, topY + 3, 12, Math.max(6, bodyH - 8));

    // Crisp white-silver pauldrons + Titanite radiant gold duelist plume & sash
    g.fillStyle = isHurt ? '#ffffff' : pal.helm;
    g.fillRect(x - 4, topY, 8, 4);
    g.fillStyle = isHurt ? '#ffffff' : pal.trim;
    g.fillRect(x - 6, topY + 4, 2, 5);
    g.fillRect(x + 4, topY + 4, 2, 5);
    g.fillRect(x - 3, topY + 6, 6, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.gemSecondary;
    g.fillRect(x - 3, topY - 2, 6, 2);
    g.fillRect(x - 4, topY + 9, 8, 2);

    // Visor optics slit & radiant core
    g.fillStyle = isHurt ? '#ffffff' : '#05070a';
    g.fillRect(x - 3, topY + 2, 6, 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.visorGlow;
    g.fillRect(x - 2, topY + 2, 4, 1);
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);
    if (e.stun > 0) {
      e.stun -= dt;
      e.comboChainPending = null;
      e.activeGuardTimer = 0;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    if ((e.bossPhase || 1) < 2 && e.frame.integrity <= e.frame.maxIntegrity * 0.55) {
      triggerBossPhase2Transition(state, e, '#fbbf24', 'DAWNBLADE TEMPEST!', 40);
    }

    const dx = state.x - e.x;
    const dy = state.y - e.y;

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.24;
        e.stateMaxTimer = 0.24;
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
          // Conduit-Vented Dawnblade ranged beam wave to punish kiting or turtling
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 0.88,
            radius: 26,
            length: 24,
            width: 12,
            style: 'slash',
            color: '#fbbf24',
            coreColor: '#fef9c3',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
          state.projectiles.push({
            x: e.x + Math.cos(baseAngle) * 10,
            y: e.y + Math.sin(baseAngle) * 10,
            z: 6,
            vx: Math.cos(baseAngle) * 116,
            vy: Math.sin(baseAngle) * 116,
            vz: 0,
            damage: Math.round(e.damage * 0.9),
            damageType: 'Beam',
            isPlayer: false,
            life: 0.95,
            radius: 4.2,
            color: '#fde047',
            trailColor: '#f59e0b',
            lightRadius: 22,
            visualShape: 'wave',
            waveSpanPx: 16,
            initialLife: 0.95,
          });
        } else {
          // Fiore Dawnblade counter-lunge step forward
          const lungeDist = mId === 'counter_lunge' ? 24 : 18;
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
            arcSpan: mId === 'counter_lunge' ? Math.PI * 0.55 : Math.PI * 0.82,
            radius: mId === 'counter_lunge' ? 30 : 26,
            length: mId === 'counter_lunge' ? 28 : 24,
            width: 12,
            style: mId === 'counter_lunge' ? 'thrust' : 'slash',
            color: mId === 'counter_lunge' ? '#fde047' : '#fbbf24',
            coreColor: '#fef9c3',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
          // Conduit-Vented Crossguard short golden wave pulse on melee follow-through
          state.projectiles.push({
            x: e.x + Math.cos(baseAngle) * 10,
            y: e.y + Math.sin(baseAngle) * 10,
            z: 6,
            vx: Math.cos(baseAngle) * 108,
            vy: Math.sin(baseAngle) * 108,
            vz: 0,
            damage: Math.round(e.damage * 0.8),
            damageType: 'Beam',
            isPlayer: false,
            life: 0.65,
            radius: 4,
            color: '#fde047',
            trailColor: '#f59e0b',
            lightRadius: 20,
            visualShape: 'wave',
            waveSpanPx: 14,
            initialLife: 0.65,
          });
        }
      }
      return;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const isP2 = (e.bossPhase || 1) >= 2;
        const chainsNext = isP2 && e.activeManeuverId === 'counter_lunge' && !e.comboChainPending;
        e.state = 'recovery';
        e.stateTimer = chainsNext
          ? 0.22
          : e.activeManeuverId === 'counter_lunge'
            ? isP2
              ? 0.3
              : 0.38
            : isP2
              ? 0.36
              : 0.44;
        e.stateMaxTimer = e.stateTimer;
        if (chainsNext) {
          e.comboChainPending = 'radiant_cleave';
        }
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const isP2 = (e.bossPhase || 1) >= 2;
        const chained = Boolean(e.comboChainPending && e.activeManeuverId === 'counter_lunge');
        e.state = 'idle';
        e.attackCd = chained
          ? 0.14
          : isP2
            ? 1.45
            : e.activeManeuverId === 'counter_lunge'
              ? 1.7
              : this.attackCooldownSec;
        if (!chained) {
          e.comboChainPending = null;
        }
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    const aggroRange = state.flags?.knights_pulled_together || e.isFogBoss ? 176 : 164;
    if (!canEnemyDetectPlayer(rooms, state, e, aggroRange)) {
      idlePatrolEnemy(rooms, state, e, dt, 9);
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
