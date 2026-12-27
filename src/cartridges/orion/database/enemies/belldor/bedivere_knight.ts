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
import { notifyOrionStateChange } from '../../../systems/stateStore';
import { EnemyEntity, EnemyWikiDefinition, OrionCombatContext, OrionState } from '../../../types';
import { BEDIVERE_SPRITE_CONFIG } from './bedivereSpriteSheet';

/**
 * Adds simulated Reactor Heat on Sir Bedivere's Lv 25 Hard (`3.A1`–`3.A3`) Over-Torque engine,
 * automatically firing `3.A2 Reactive Overload` at `>= 70%` Heat and `3.A1 Overclock Guard` at `>= 85%` Heat.
 */
function addBedivereHardHeat(state: OrionState, e: EnemyEntity, amount: number): void {
  if (e.bossTier !== 'hard') return;
  const maxHeat = e.bossHeatMax || 115;
  const prevHeat = e.bossHeat || 0;
  let nextHeat = Math.min(maxHeat, prevHeat + amount * 1.15);

  if (prevHeat < maxHeat * 0.7 && nextHeat >= maxHeat * 0.7) {
    // 3.A2 Reactive Overload thermal shockwave pulse
    nextHeat = Math.max(0, nextHeat - 14);
    state.bladeTrails = state.bladeTrails || [];
    state.bladeTrails.push({
      x: e.x,
      y: e.y,
      z: e.z,
      angle: 0,
      arcSpan: Math.PI * 2,
      radius: 44,
      style: 'shockwave',
      color: '#f97316',
      coreColor: '#fef08a',
      life: 0.3,
      maxLife: 0.3,
      isEnemy: true,
    });
    state.particles = state.particles || [];
    state.particles.push({
      x: e.x,
      y: e.y,
      z: 14,
      vx: 0,
      vy: 0,
      vz: 16,
      life: 0.48,
      maxLife: 0.48,
      color: '#fb923c',
      size: 2.5,
      label: 'REACTIVE OVERLOAD!',
      fade: true,
    });
  }

  if (nextHeat >= maxHeat * 0.85 && (e.bossHeatVentCd || 0) <= 0) {
    // 3.A1 Overclock Guard emergency louver dump (+30% DR for 2.5s, 18s CD)
    nextHeat = Math.max(0, nextHeat - 25);
    e.bossOverclockDrTimer = 2.5;
    e.bossHeatVentCd = 18;
    state.particles = state.particles || [];
    state.particles.push({
      x: e.x,
      y: e.y,
      z: 18,
      vx: 0,
      vy: 0,
      vz: 18,
      life: 0.52,
      maxLife: 0.52,
      color: '#38bdf8',
      size: 2.8,
      label: 'OVERCLOCK VENT (+30% DR)',
      fade: true,
    });
  }

  e.bossHeat = nextHeat;
}

/**
 * Returns Sir Bedivere's active Over-Torque Heat bonuses (`3.A3 Overclock Barrage`) when Heat is `50%..90%`.
 */
function getBedivereHeatBonuses(e: EnemyEntity): { tempoMult: number; dmgMult: number } {
  if (e.bossTier !== 'hard') return { tempoMult: 1.0, dmgMult: 1.0 };
  const maxHeat = Math.max(1, e.bossHeatMax || 115);
  const pct = (e.bossHeat || 0) / maxHeat;
  if (pct >= 0.5 && pct <= 0.9) {
    return { tempoMult: 1.22, dmgMult: 1.18 };
  }
  return { tempoMult: 1.0, dmgMult: 1.0 };
}

/**
 * Canonical database definition for `bedivereKnightEnemy` (`Sir Bedivere (Camelot Cataphract)`, id `'bedivere_knight'`) —
 * True two-bar (`200 + 200 = 400` HP) silver-cyan Camelot Vanguard & Cataphract boss wielding
 * `HL-310 Sarissa Pike`, `Knightly Heater Shield` (`TI-400 Aegis Scutum` on Lv 25 Hard), and `TI-350 Radiant Corona`.
 */
export const bedivereKnightEnemy: EnemyWikiDefinition = {
  type: 'bedivere_knight',
  name: 'Sir Bedivere (Camelot Cataphract)',
  faction: 'camelot',
  sprite: BEDIVERE_SPRITE_CONFIG,
  emissiveColor: '#67e8f9',
  tellRadius: 38,
  visionRadiusTiles: 9,
  description:
    'A disciplined two-phase silver-cyan Camelot Cataphract wielding the HL-310 Sarissa Pike, a physical shield, and the TI-350 Radiant Corona. Casts his shield aside on Bar 2 to fight two-handed at 1.40× tempo.',
  lore:
    'An Æther resonance imprinted in the bog clearing west of Sir Bedivere’s final camp. Phase 1 opens as the Honorable Duelist behind shield and measured pike reach; shattering Bar 1 drops his guard forever for Phase 2, the Relentless Lancer.',
  shields: { type: 'energy', capacity: 155 },
  armor: { type: 'Reactive', threshold: 9, rating: 6, durability: 295 },
  frameIntegrity: 200,
  speed: 36,
  damage: 32,
  damageType: 'Pierce',
  tellDurationSec: 0.62,
  attackCooldownSec: 1.55,
  lootTable: [
    { itemId: 'trade_coin', chance: 1.0, count: 45 },
    { itemId: 'moonstone', chance: 0.65, count: 1 },
  ],
  customSpawnSetup(_state: OrionState) {
    return {
      bossPhase: 1 as const,
      bossPhaseMaxBars: 2,
      bossPhaseBarsRemaining: 2,
      bossTier: 'norm' as const,
      bossShieldDropped: false,
      bossHeat: 0,
      bossHeatMax: 100,
      bossOverclockDrTimer: 0,
      bossHeatVentCd: 0,
      bossLightwellUsed: false,
      bossComboStep: 0,
      bossParryWindowTimer: 0,
    };
  },
  onDeath(state: OrionState, _e: EnemyEntity, _ctx: OrionCombatContext) {
    state.flags = state.flags || {};
    state.flags.bedivere_defeated = true;
    const codex = (state.discoveredCodex = state.discoveredCodex || {});
    codex.enemies = codex.enemies || {};
    codex.enemies.bedivere_knight = true;
    notifyOrionStateChange();
  },
  render25D(g, e, _state, ey, isHurt, isWindup) {
    const pal = resolveEnemyEquipmentPalette(e);
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const stanceDrop = isWindup ? Math.round(windupPct * 2) : 0;
    const x = Math.round(e.x);
    const topY = Math.round(ey - 22 + stanceDrop);
    const bodyH = 22 - stanceDrop;

    g.fillStyle = '#05070a';
    g.fillRect(x - 8, topY - 1, 16, bodyH + 2);
    g.fillStyle = isHurt ? '#ffffff' : pal.legs;
    g.fillRect(x - 6, topY + bodyH - 6, 12, 6);
    g.fillStyle = isHurt ? '#ffffff' : pal.baseArmor;
    g.fillRect(x - 7, topY + 4, 14, Math.max(6, bodyH - 10));
    g.fillStyle = isHurt ? '#ffffff' : pal.helm;
    g.fillRect(x - 5, topY, 10, 5);
    g.fillStyle = isHurt ? '#ffffff' : pal.visorGlow;
    g.fillRect(x - 3, topY + 2, 6, 1);
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    tickEnemyTacticalTimers(e, dt);

    // Tick Hard (Lv 25) Heat engine & defensive timers
    if ((e.bossOverclockDrTimer || 0) > 0) {
      e.bossOverclockDrTimer = Math.max(0, (e.bossOverclockDrTimer || 0) - dt);
      const currentTotal =
        (e.shields?.capacity || 0) + (e.armor?.durability || 0) + (e.frame?.integrity || 0);
      const prevTotal = e.lastTrackedDefenseTotal ?? currentTotal;
      if (currentTotal < prevTotal && e.frame.integrity > 0) {
        const refund = Math.round((prevTotal - currentTotal) * 0.3);
        if (refund > 0) {
          if (e.shields.maxCapacity > 0 && e.shields.capacity < e.shields.maxCapacity && e.shields.capacity > 0) {
            e.shields.capacity = Math.min(e.shields.maxCapacity, e.shields.capacity + refund);
          } else {
            e.frame.integrity = Math.min(e.frame.maxIntegrity, e.frame.integrity + refund);
          }
        }
      }
      e.lastTrackedDefenseTotal =
        (e.shields?.capacity || 0) + (e.armor?.durability || 0) + (e.frame?.integrity || 0);
    } else {
      e.lastTrackedDefenseTotal =
        (e.shields?.capacity || 0) + (e.armor?.durability || 0) + (e.frame?.integrity || 0);
    }
    if ((e.bossHeatVentCd || 0) > 0) {
      e.bossHeatVentCd = Math.max(0, (e.bossHeatVentCd || 0) - dt);
    }
    if ((e.bossParryWindowTimer || 0) > 0) {
      e.bossParryWindowTimer = Math.max(0, (e.bossParryWindowTimer || 0) - dt);
    }
    if (e.bossTier === 'hard' && (e.bossHeat || 0) > 0) {
      e.bossHeat = Math.max(0, (e.bossHeat || 0) - 6.5 * dt);
    }

    // Ensure Phase 2 drops shield & locks speed at 1.40x override if already in Phase 2
    const isP2 = (e.bossPhase || 1) >= 2;
    if (isP2 && !e.bossShieldDropped) {
      e.bossShieldDropped = true;
    }

    // 2.V1 Unfaltering Hyper-Armor on Hard (Lv 25) during windups while Armor DUR > 0
    const hasHyperArmor =
      e.bossTier === 'hard' &&
      (e.armor?.durability || 0) > 0 &&
      (e.state === 'windup' || e.state === 'attack');

    if (e.stun > 0) {
      if (hasHyperArmor) {
        e.stun = 0;
      } else {
        e.stun -= dt;
        e.comboChainPending = null;
        e.activeGuardTimer = 0;
        e.bossParryWindowTimer = 0;
        return;
      }
    }

    const heatBonus = getBedivereHeatBonuses(e);
    const phaseTempoMult = (isP2 ? 1.4 : 1.25) * heatBonus.tempoMult;

    if (e.attackCd > 0) {
      e.attackCd -= dt * (phaseTempoMult / 1.25);
    }

    const dx = state.x - e.x;
    const dy = state.y - e.y;

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const mId = e.activeManeuverId;
        const rawAngle =
          typeof e.attackAngle === 'number' && Number.isFinite(e.attackAngle)
            ? e.attackAngle
            : Math.atan2(dy, dx);
        const baseAngle = Number.isFinite(rawAngle) ? rawAngle : 0;

        // Action 6: TI Lightwell Recovery System (stationary emerald/cyan channel)
        if (e.isChannelingHeal && mId === 'flask_mend') {
          e.bossLightwellUsed = true;
          e.isChannelingHeal = false;
          e.frame.integrity = Math.min(e.frame.maxIntegrity, e.frame.integrity + 55);
          e.shields.capacity = Math.min(e.shields.maxCapacity, e.shields.capacity + 40);
          e.state = 'recovery';
          e.stateTimer = 0.28;
          e.stateMaxTimer = 0.28;
          state.particles = state.particles || [];
          state.particles.push({
            x: e.x,
            y: e.y,
            z: 16,
            vx: 0,
            vy: 0,
            vz: 14,
            life: 0.52,
            maxLife: 0.52,
            color: '#34d399',
            size: 2.8,
            label: 'LIGHTWELL RESTORED!',
            fade: true,
          });
          return;
        }

        e.state = 'attack';
        e.stateTimer = isP2 ? 0.2 : 0.24;
        e.stateMaxTimer = e.stateTimer;
        e.hasStruckThisAttack = false;
        state.bladeTrails = state.bladeTrails || [];
        state.projectiles = state.projectiles || [];

        const isHard = e.bossTier === 'hard';
        const isComboFinisher = (e.bossComboStep || 0) >= (isP2 ? 3 : 2);

        if (mId === 'counter_brace') {
          // Action 4: Phase 1 Timed Parry (0.34s) or Phase 2 Reinforced Counter-Brace
          e.activeGuardTimer = isP2 ? 0.48 : 0.34;
          e.bossParryWindowTimer = isP2 ? 0.36 : 0.34;
          e.activeManeuverDamageMult = isP2 ? 1.1 : 0.9;
          e.activeManeuverImpulseMult = isP2 ? 1.25 : 1.05;
          stepEnemyWithCollision(
            rooms,
            state,
            e,
            Math.cos(baseAngle) * 10,
            Math.sin(baseAngle) * 10
          );
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 0.72,
            radius: 26,
            length: 22,
            width: 10,
            style: 'shockwave',
            color: isP2 ? '#38bdf8' : '#a5f3fc',
            coreColor: '#f8fafc',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
          addBedivereHardHeat(state, e, 10);
        } else if (mId === 'shield_bash_strike' && !e.bossShieldDropped) {
          // Phase 1 Heater / Aegis Scutum Shield Bash (+25% stun pressure)
          e.activeGuardTimer = 0.35;
          e.activeManeuverDamageMult = 0.85 * 0.85 * heatBonus.dmgMult;
          e.activeManeuverImpulseMult = 1.25;
          stepEnemyWithCollision(
            rooms,
            state,
            e,
            Math.cos(baseAngle) * 18,
            Math.sin(baseAngle) * 18
          );
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 0.65,
            radius: 24,
            length: 20,
            width: 14,
            style: 'shockwave',
            color: '#fbbf24',
            coreColor: '#fef9c3',
            life: 0.22,
            maxLife: 0.22,
            isEnemy: true,
          });
          addBedivereHardHeat(state, e, 12);
        } else if (mId === 'sarissa_charge') {
          // Phase 2 (or closing gap) forward μ > 0 Sarissa Pike Charge (+25% Iron-Shod War Haft knockdown)
          const lungeDist = isP2 ? 36 : 24;
          stepEnemyWithCollision(
            rooms,
            state,
            e,
            Math.cos(baseAngle) * lungeDist,
            Math.sin(baseAngle) * lungeDist
          );
          e.vx = Math.cos(baseAngle) * (isP2 ? 115 : 88);
          e.vy = Math.sin(baseAngle) * (isP2 ? 115 : 88);
          e.activeManeuverDamageMult = (isP2 ? 1.12 : 0.85) * heatBonus.dmgMult;
          e.activeManeuverImpulseMult = isP2 ? 1.25 : 1.05;
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 0.42,
            radius: 38,
            length: 36,
            width: 12,
            style: 'thrust',
            color: isP2 ? '#38bdf8' : '#67e8f9',
            coreColor: '#ecfeff',
            life: 0.26,
            maxLife: 0.26,
            isEnemy: true,
          });
          addBedivereHardHeat(state, e, 18);
        } else if (mId === 'vigil_cleave' || mId === 'radiant_cleave' || (isHard && isComboFinisher)) {
          // MD-6.3A Radiant Cleave (180° crescent energy wave) or sweeping pike cleave
          e.activeManeuverDamageMult = (isP2 ? 1.06 : 0.92) * heatBonus.dmgMult;
          e.activeManeuverImpulseMult = isP2 ? 1.18 : 1.0;
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 1.0,
            radius: 36,
            length: 32,
            width: 13,
            style: 'slash',
            color: isHard ? '#38bdf8' : '#67e8f9',
            coreColor: '#ecfeff',
            life: 0.24,
            maxLife: 0.24,
            isEnemy: true,
          });
          state.projectiles.push({
            x: e.x + Math.cos(baseAngle) * 12,
            y: e.y + Math.sin(baseAngle) * 12,
            z: 6,
            vx: Math.cos(baseAngle) * (isHard ? 132 : 118),
            vy: Math.sin(baseAngle) * (isHard ? 132 : 118),
            vz: 0,
            damage: Math.round(e.damage * (isHard ? 0.72 : 0.55) * heatBonus.dmgMult),
            damageType: 'Beam',
            isPlayer: false,
            life: 0.78,
            radius: 4.4,
            color: isHard ? '#38bdf8' : '#67e8f9',
            trailColor: '#22d3ee',
            lightRadius: 22,
            visualShape: 'wave',
            waveSpanPx: isHard ? 24 : 18,
            initialLife: 0.78,
          });
          addBedivereHardHeat(state, e, 16);
        } else {
          // Measured HL-310 Sarissa Pike Thrust (1.25× tip sweetspot; MD-2.4 -15% impulse in Phase 1)
          const tipBonus = Math.hypot(dx, dy) >= 24 && Math.hypot(dx, dy) <= 44 ? 1.25 : 1.0;
          const phase1MeleeMult = isP2 ? 1.0 : 0.85;
          e.activeManeuverDamageMult = tipBonus * heatBonus.dmgMult;
          e.activeManeuverImpulseMult = phase1MeleeMult;
          stepEnemyWithCollision(
            rooms,
            state,
            e,
            Math.cos(baseAngle) * (isP2 ? 18 : 13),
            Math.sin(baseAngle) * (isP2 ? 18 : 13)
          );
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: baseAngle,
            arcSpan: Math.PI * 0.36,
            radius: 36,
            length: 34,
            width: 10,
            style: 'thrust',
            color: '#a5f3fc',
            coreColor: '#f8fafc',
            life: 0.22,
            maxLife: 0.22,
            isEnemy: true,
          });
          addBedivereHardHeat(state, e, 12);
        }

        e.bossComboStep = (e.bossComboStep || 0) + 1;
      }
      return;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const comboMax = isP2 ? 4 : 3;
        const canChain =
          (e.bossComboStep || 0) < comboMax &&
          Math.hypot(dx, dy) <= (isP2 ? 78 : 54) &&
          e.activeManeuverId !== 'counter_brace';
        e.state = 'recovery';
        e.stateTimer = canChain ? (isP2 ? 0.16 : 0.24) : isP2 ? 0.28 : 0.38;
        e.stateMaxTimer = e.stateTimer;
        if (canChain) {
          if (isP2) {
            e.comboChainPending =
              e.activeManeuverId === 'sarissa_charge'
                ? e.bossTier === 'hard'
                  ? 'radiant_cleave'
                  : 'sarissa_thrust'
                : 'sarissa_charge';
          } else {
            e.comboChainPending =
              e.activeManeuverId === 'sarissa_thrust' && !e.bossShieldDropped
                ? 'shield_bash_strike'
                : 'sarissa_thrust';
          }
        }
      }
      return;
    }

    if (e.state === 'recovery') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const chained = Boolean(e.comboChainPending);
        e.state = 'idle';
        if (chained) {
          e.attackCd = isP2 ? 0.08 : 0.14;
        } else {
          e.bossComboStep = 0;
          e.attackCd = (isP2 ? 1.05 : 1.48) / heatBonus.tempoMult;
        }
        clearEnemyActiveManeuver(e);
      }
      return;
    }

    const aggroRange = state.room === 'bedivere_instance' ? 260 : 195;
    if (!canEnemyDetectPlayer(rooms, state, e, aggroRange)) {
      idlePatrolEnemy(rooms, state, e, dt, 8);
      return;
    }

    e.dir = getDirFromVector(dx, dy);

    // One-time TI Lightwell Recovery System (Action 6) during Phase 2 when HP < 45%
    if (
      isP2 &&
      !e.bossLightwellUsed &&
      e.frame.integrity <= e.frame.maxIntegrity * 0.45 &&
      e.attackCd <= 0
    ) {
      e.isChannelingHeal = true;
      beginEnemyManeuverWindup(state, e, {
        id: 'flask_mend',
        tellDurationSec: 0.78,
        attackDurationSec: 0.15,
        recoveryDurationSec: 0.25,
        maneuverCooldownSec: 99,
        attackCooldownSec: 1.0,
        damageMult: 0,
        impulseMult: 0,
        tellColor: '#34d399',
        angle: Math.atan2(dy, dx),
        tellLabel: 'LIGHTWELL!',
      });
      return;
    }

    const playerSnap = capturePlayerCombatSnapshot(state);
    const tCtx = buildEnemyTacticalContext(rooms, state, e);
    const decision = evaluateEnemyTacticalDecision(tCtx, playerSnap);

    if (decision.raisePhysicalGuard && !e.bossShieldDropped) {
      e.activeGuardTimer = Math.max(e.activeGuardTimer || 0, 0.36);
    }

    if (decision.maneuver) {
      beginEnemyManeuverWindup(state, e, decision.maneuver);
      return;
    }

    if (decision.moveSpeedMult > 0) {
      const effectiveSpeed = isP2 ? Math.max(e.speed, 50) : e.speed;
      const step = effectiveSpeed * decision.moveSpeedMult * heatBonus.tempoMult * dt;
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
