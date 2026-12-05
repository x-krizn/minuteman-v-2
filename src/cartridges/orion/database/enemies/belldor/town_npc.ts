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
import { EnemyEntity, EnemyWikiDefinition, OrionState } from '../../../types';

interface BorderTownNpcPersona {
  roleId: string;
  name: string;
  aiClass: 'civilian_non_combat' | 'militant_guard';
  isLoyalist: boolean;
}

const BORDER_TOWN_NPC_ROSTER: readonly BorderTownNpcPersona[] = [
  {
    roleId: 'npc_garrick',
    name: 'Quartermaster Garrick (Militant Guard)',
    aiClass: 'militant_guard',
    isLoyalist: true,
  },
  {
    roleId: 'npc_aldous',
    name: 'Old Aldous, Town Archivist (Civilian)',
    aiClass: 'civilian_non_combat',
    isLoyalist: false,
  },
  {
    roleId: 'npc_mirella',
    name: 'Mirella, Bog Herbalist (Civilian)',
    aiClass: 'civilian_non_combat',
    isLoyalist: false,
  },
  {
    roleId: 'npc_oswin',
    name: 'Master Oswin, Apprentice Smith (Civilian)',
    aiClass: 'civilian_non_combat',
    isLoyalist: false,
  },
  {
    roleId: 'npc_guard',
    name: 'Border Town Guard (Militant)',
    aiClass: 'militant_guard',
    isLoyalist: true,
  },
  {
    roleId: 'npc_elspeth',
    name: 'Sister Elspeth (Cathedral Cleric)',
    aiClass: 'civilian_non_combat',
    isLoyalist: true,
  },
  {
    roleId: 'npc_caelum',
    name: 'Brother Caelum, Bell-Keeper (Civilian)',
    aiClass: 'civilian_non_combat',
    isLoyalist: false,
  },
  {
    roleId: 'npc_hale',
    name: 'Wounded Scout Hale (Militant Guard)',
    aiClass: 'militant_guard',
    isLoyalist: true,
  },
  {
    roleId: 'npc_civilian',
    name: 'Border Town Civilian (Non-Combative)',
    aiClass: 'civilian_non_combat',
    isLoyalist: false,
  },
];

/**
 * Canonical database definition for `townNpcEntity` (`Border Town Survivor`, id `'town_npc'`) —
 * Populates Border Town (`4,0`, `4,-1`, `5,0`) with named residents, non-combative civilians (who never initiate combat unless struck first by the player), and militant town guards (who actively fight orc raiders during the Border Town invasion).
 */
export const townNpcEntity: EnemyWikiDefinition = {
  type: 'town_npc',
  name: 'Border Town Survivor',
  spawnChar: 'N',
  faction: 'npc',
  emissiveColor: '#94a3b8',
  tellRadius: 24,
  visionRadiusTiles: 5,
  description:
    'Named residents, non-combative civilians, and militant guards of the Camelot Border Town.',
  lore:
    'Civilians are non-combative and never initiate combat unless struck first by the player, seeking cover during the Orc Invasion while Militant Guards clash with orc raiders and challenge anyone carrying Bedivere’s Signet Ring.',
  shields: { type: 'physical', capacity: 25 },
  armor: { type: 'Hardened', threshold: 4, rating: 2, durability: 35 },
  frameIntegrity: 65,
  speed: 20,
  damage: 18,
  damageType: 'Impact',
  tellDurationSec: 0.68,
  attackCooldownSec: 2.2,
  lootTable: [{ itemId: 'trade_coin', chance: 0.8, count: 5 }],
  customSpawnSetup(state, _px, _py, spawnCountOfType) {
    let rosterIndex = spawnCountOfType % BORDER_TOWN_NPC_ROSTER.length;
    if (state.room === '5,0') {
      rosterIndex = 5 + (spawnCountOfType % 2); // Sister Elspeth & Brother Caelum at Cathedral
    } else if (state.room === '4,-1') {
      rosterIndex = spawnCountOfType % 2 === 0 ? 0 : 7; // Quartermaster Garrick & Wounded Scout Hale at Barracks
    }
    const persona = BORDER_TOWN_NPC_ROSTER[rosterIndex] || BORDER_TOWN_NPC_ROSTER[0];
    return {
      npcRoleId: persona.roleId,
      npcAiClass: persona.aiClass,
      npcDisposition: 'calm',
      isLoyalist: persona.isLoyalist,
      provokedByPlayer: false,
      faction: 'npc',
      name: persona.name,
    };
  },
  render25D(g, e, _state, ey, isHurt, isWindup) {
    const maxT = Math.max(0.05, e.stateMaxTimer || this.tellDurationSec);
    const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
    const isMilitant = e.npcAiClass === 'militant_guard';

    const dispColor =
      e.npcDisposition === 'feral'
        ? '#dc2626'
        : isMilitant
          ? '#1e40af'
          : '#475569';
    g.fillStyle = isHurt ? '#ffffff' : dispColor;
    g.fillRect(e.x - 4, ey - 13, 8, 13);
    g.fillStyle = isMilitant ? '#93c5fd' : e.isLoyalist ? '#bae6fd' : '#cbd5e1';
    g.fillRect(e.x - 3, ey - 15, 6, 3);

    // Militant guard shield or raised weapon posture
    if (isMilitant || e.npcDisposition === 'feral') {
      const armY = isWindup ? ey - 14 - Math.round(windupPct * 4) : ey - 10;
      g.fillStyle = isWindup && windupPct > 0.55 ? '#fde047' : '#e2e8f0';
      g.fillRect(e.x + 4, armY, 3, 5);
    }
  },
  update(rooms, state: OrionState, e: EnemyEntity, dt: number) {
    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }
    if (e.attackCd > 0) e.attackCd -= dt;

    const isMilitant = e.npcAiClass === 'militant_guard';

    // Non-combative civilians & guards turn hostile to the player ONLY if struck first by the player
    if ((e.hurt || 0) > 0 && !e.provokedByPlayer) {
      e.provokedByPlayer = true;
      e.npcDisposition = 'feral';
      e.faction = 'hostile';
      e.flashColor = '#ef4444';
      e.flashTimer = 0.22;
      e.flashMaxTimer = 0.22;
      e.flashKind = 'stagger';
    }

    // Militant Loyalist Guards also turn hostile to the player if the player robbed Bedivere's Signet Ring
    if (
      isMilitant &&
      e.isLoyalist &&
      state.flags?.bedivere_ring_choice === 'taken' &&
      e.npcDisposition !== 'feral'
    ) {
      e.provokedByPlayer = true;
      e.npcDisposition = 'feral';
      e.faction = 'hostile';
      e.name = `${e.name.split(' (')[0]} (Hostile Loyalist)`;
      e.flashColor = '#ef4444';
      e.flashTimer = 0.2;
      e.flashMaxTimer = 0.2;
      e.flashKind = 'stagger';
    }

    // During an active Orc Invasion in Border Town:
    // - Non-Combative Civilians NEVER attack the player; they retreat away from the nearest orc raider.
    // - Militant Guards actively engage and strike the nearest orc raider to defend the town!
    if (state.flags?.orc_raid_active && !e.provokedByPlayer) {
      e.npcDisposition = 'calm';
      e.faction = 'npc';
      const nearestOrc = state.enemies
        .filter((other) => other.faction === 'orc' && other.frame.integrity > 0)
        .sort(
          (a, b) =>
            Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)
        )[0];

      if (nearestOrc) {
        const odx = nearestOrc.x - e.x;
        const ody = nearestOrc.y - e.y;
        const odist = Math.hypot(odx, ody) || 1;
        if (!isMilitant) {
          // Non-combative civilian retreats to cover away from orc raiders
          if (odist < 68) {
            e.dir = getDirFromVector(-odx, -ody);
            stepEnemyWithCollision(
              rooms,
              state,
              e,
              (-odx / odist) * e.speed * 0.9 * dt,
              (-ody / odist) * e.speed * 0.9 * dt
            );
          } else {
            idlePatrolEnemy(rooms, state, e, dt, 3);
          }
          return;
        }

        // Militant guard actively fights orc raiders
        e.dir = getDirFromVector(odx, ody);
        if (odist <= 22 && e.attackCd <= 0) {
          e.attackCd = 1.6;
          nearestOrc.frame.integrity = Math.max(0, nearestOrc.frame.integrity - 14);
          nearestOrc.hurt = 0.16;
          state.bladeTrails = state.bladeTrails || [];
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: Math.atan2(ody, odx),
            arcSpan: Math.PI * 0.7,
            radius: 20,
            style: 'slash',
            color: '#93c5fd',
            coreColor: '#ffffff',
            life: 0.18,
            maxLife: 0.18,
            isEnemy: false,
          });
        } else if (odist > 16) {
          stepEnemyWithCollision(
            rooms,
            state,
            e,
            (odx / odist) * e.speed * dt,
            (ody / odist) * e.speed * dt
          );
        }
        return;
      }
    }

    const dx = state.x - e.x;
    const dy = state.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (e.npcDisposition === 'feral' && e.provokedByPlayer) {
      if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.2;
          e.stateMaxTimer = 0.2;
          e.hasStruckThisAttack = false;
          const ang = e.attackAngle ?? Math.atan2(dy, dx);
          stepEnemyWithCollision(rooms, state, e, Math.cos(ang) * 10, Math.sin(ang) * 10);
          state.bladeTrails = state.bladeTrails || [];
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z,
            angle: ang,
            arcSpan: isMilitant ? Math.PI * 0.85 : Math.PI * 0.6,
            radius: isMilitant ? 22 : 20,
            style: isMilitant ? 'slash' : 'chop',
            color: isMilitant ? '#93c5fd' : '#f87171',
            coreColor: '#ffffff',
            life: 0.2,
            maxLife: 0.2,
            isEnemy: true,
          });
        }
        return;
      }
      if (e.state === 'attack') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recovery';
          e.stateTimer = 0.55;
          e.stateMaxTimer = 0.55;
        }
        return;
      }
      if (e.state === 'recovery') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'idle';
          e.attackCd = this.attackCooldownSec;
        }
        return;
      }
      if (!canEnemyDetectPlayer(rooms, state, e, 84)) {
        idlePatrolEnemy(rooms, state, e, dt, 5);
        return;
      }
      e.dir = getDirFromVector(dx, dy);
      if (dist <= 24 && e.attackCd <= 0) {
        e.state = 'windup';
        e.stateTimer = this.tellDurationSec;
        e.stateMaxTimer = this.tellDurationSec;
        e.attackAngle = Math.atan2(dy, dx);
        e.hasStruckThisAttack = false;
        return;
      }
      if (dist > 16) {
        stepEnemyWithCollision(
          rooms,
          state,
          e,
          (dx / dist) * e.speed * dt,
          (dy / dist) * e.speed * dt
        );
      }
    } else {
      idlePatrolEnemy(rooms, state, e, dt, 5);
    }
  },
};
