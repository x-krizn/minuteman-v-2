/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getDirFromVector } from '../../../constants';
import {
  canEnemyDetectPlayer,
  idlePatrolEnemy,
  stepEnemyAlongGridPath,
  stepEnemyWithCollision,
} from '../../../systems/enemyHelpers';
import { drawBase64Sprite } from '../../../systems/render/spriteAtlasCache';
import { EnemyEntity, EnemyWikiDefinition, OrionState } from '../../../types';
import {
  CYCLOPEAN_VENDOR_SPRITE_CONFIGS,
  CyclopeanVendorId,
  isCyclopeanVendorRoleId,
} from './cyclopse_vendor_sprites';

interface BorderTownNpcPersona {
  roleId: string;
  name: string;
  aiClass: 'civilian_non_combat' | 'militant_guard';
  isLoyalist: boolean;
}

const CYCLOPEAN_VENDOR_PERSONAS: Record<CyclopeanVendorId, BorderTownNpcPersona> = {
  cyclopse_vendor_custom: {
    roleId: 'cyclopse_vendor_custom',
    name: 'Cyclopean Custom Outfitter (Ordnance & Field Kits)',
    aiClass: 'civilian_non_combat',
    isLoyalist: false,
  },
  cyclopse_vendor_crafting: {
    roleId: 'cyclopse_vendor_crafting',
    name: 'Cyclopean Master Crafter (Components, Sub-Systems & Armor Forge)',
    aiClass: 'civilian_non_combat',
    isLoyalist: false,
  },
  cyclopse_vendor_magitech: {
    roleId: 'cyclopse_vendor_magitech',
    name: 'Cyclopean Magitech Artificer (Purist Relics & 10:1 Gem Crucible)',
    aiClass: 'civilian_non_combat',
    isLoyalist: false,
  },
  cyclopse_vendor_legendary: {
    roleId: 'cyclopse_vendor_legendary',
    name: 'Cyclopean Relic Forgemaster (Legendary Companion Binding)',
    aiClass: 'civilian_non_combat',
    isLoyalist: false,
  },
};

const ARTISAN_BAILEY_VENDOR_ORDER: readonly CyclopeanVendorId[] = [
  'cyclopse_vendor_custom',
  'cyclopse_vendor_crafting',
  'cyclopse_vendor_magitech',
  'cyclopse_vendor_legendary',
];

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
 * Resolves the canonical Border Town (`4,0`) persona for a tile coordinate so each of the 4 Open-Front
 * Dwarf Forge stations and all 9 named/town NPCs always occupy their intended district and building.
 */
export function resolveBorderTownNpcPersona(
  tileX: number,
  tileY: number,
  spawnCountOfType: number = 0
): BorderTownNpcPersona {
  // Open-Front Dwarf Forge (cols 8..16, rows 2..8): 4 clearly spaced Cyclopean Forge specialists
  if (tileX >= 8 && tileX <= 16 && tileY >= 2 && tileY <= 8) {
    const forgeVendorIndex =
      tileY <= 5 ? (tileX < 12 ? 0 : 1) : tileX < 12 ? 2 : 3;
    const vendorId = ARTISAN_BAILEY_VENDOR_ORDER[forgeVendorIndex];
    return CYCLOPEAN_VENDOR_PERSONAS[vendorId];
  }
  // North Gatehouse Watchpost — Quartermaster Garrick
  if (tileY <= 8 && tileX >= 18 && tileX <= 24) {
    return BORDER_TOWN_NPC_ROSTER[0]; // npc_garrick
  }
  // Northeast Archive & Curio Hall — Old Aldous
  if (tileY <= 8 && tileX >= 26) {
    return BORDER_TOWN_NPC_ROSTER[1]; // npc_aldous
  }
  // Northeast Garrison Crossroads — Border Town Guard
  if (tileY >= 8 && tileY <= 10 && tileX >= 23 && tileX <= 28) {
    return BORDER_TOWN_NPC_ROSTER[4]; // npc_guard
  }
  // East Town Well Commons — Border Town Civilian (Scavenger Vendor)
  if (tileY >= 10 && tileY <= 13 && tileX >= 30) {
    return BORDER_TOWN_NPC_ROSTER[8]; // npc_civilian
  }
  // Southwest Marsh Apothecary — Mirella, Bog Herbalist
  if (tileY >= 19 && tileX <= 8) {
    return BORDER_TOWN_NPC_ROSTER[2]; // npc_mirella
  }
  // Southwest Armory Storefront — Master Oswin
  if (tileY >= 19 && tileX >= 10 && tileX <= 16) {
    return BORDER_TOWN_NPC_ROSTER[3]; // npc_oswin
  }
  // South Prison Gatehouse Watch — Wounded Scout Hale
  if (tileY >= 20 && tileX >= 17 && tileX <= 23) {
    return BORDER_TOWN_NPC_ROSTER[7]; // npc_hale
  }
  // Southeast Bell-Tower Vestry — Brother Caelum
  if (tileY >= 19 && tileX >= 24 && tileX <= 31) {
    return BORDER_TOWN_NPC_ROSTER[6]; // npc_caelum
  }
  // Southeast Cloister Garden — Sister Elspeth
  if (tileY >= 19 && tileX >= 32) {
    return BORDER_TOWN_NPC_ROSTER[5]; // npc_elspeth
  }
  return BORDER_TOWN_NPC_ROSTER[spawnCountOfType % BORDER_TOWN_NPC_ROSTER.length];
}

/**
 * Canonical database definition for `townNpcEntity` (`Border Town Survivor`, id `'town_npc'`) —
 * Populates Border Town (`4,0`, `4,2`, `5,0`), The Artisan Bailey (`6,-1`), and Round Table Concourse (`8,0`)
 * with Cyclopean Dwarf Vendors, named residents, non-combative civilians, and militant town guards.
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
    'Cyclopean Dwarf Forge Specialists, named residents, non-combative civilians, and militant guards of Camelot.',
  lore:
    'All four specialized Cyclopean Dwarf vendors occupy the Open-Front Dwarf Forge in Camelot Border Town (4,0) and The Artisan Bailey (6,-1), while shopkeepers, clerics, and Militant Guards hold the outer town quarters.',
  shields: { type: 'physical', capacity: 25 },
  armor: { type: 'Hardened', threshold: 4, rating: 2, durability: 35 },
  frameIntegrity: 65,
  speed: 20,
  damage: 18,
  damageType: 'Impact',
  tellDurationSec: 0.68,
  attackCooldownSec: 2.2,
  lootTable: [{ itemId: 'trade_coin', chance: 0.8, count: 5 }],
  customSpawnSetup(state, px, py, spawnCountOfType) {
    let persona: BorderTownNpcPersona | undefined;
    const tileX = Math.floor(px / 16);
    const tileY = Math.floor(py / 16);

    if (state.room === '6,-1') {
      const baileyVendorIndex =
        tileY <= 5 ? (tileX < 6 ? 0 : 1) : tileX < 6 ? 2 : 3;
      const vendorId = ARTISAN_BAILEY_VENDOR_ORDER[baileyVendorIndex];
      persona = CYCLOPEAN_VENDOR_PERSONAS[vendorId];
    } else if (state.room === '4,0') {
      persona = resolveBorderTownNpcPersona(tileX, tileY, spawnCountOfType);
    } else if (state.room === '5,0') {
      const rosterIndex = 5 + (spawnCountOfType % 2); // Sister Elspeth & Brother Caelum at Cathedral
      persona = BORDER_TOWN_NPC_ROSTER[rosterIndex];
    } else {
      const rosterIndex = spawnCountOfType % BORDER_TOWN_NPC_ROSTER.length;
      persona = BORDER_TOWN_NPC_ROSTER[rosterIndex];
    }
    const resolved = persona || BORDER_TOWN_NPC_ROSTER[0];
    return {
      npcRoleId: resolved.roleId,
      npcAiClass: resolved.aiClass,
      npcDisposition: 'calm',
      isLoyalist: resolved.isLoyalist,
      provokedByPlayer: false,
      faction: 'npc',
      name: resolved.name,
    };
  },
  render25D(g, e, state, ey, isHurt, isWindup) {
    if (isCyclopeanVendorRoleId(e.npcRoleId)) {
      const cfg = CYCLOPEAN_VENDOR_SPRITE_CONFIGS[e.npcRoleId];
      const drew = drawBase64Sprite(g, cfg, e.x, ey, state.t, {
        isHurt,
        defaultAnchor: 'bottom-center',
      });
      // Subtle vendor specialty aura marker above Cyclopean Vendor head
      const badgeColor =
        e.npcRoleId === 'cyclopse_vendor_custom'
          ? '#38bdf8'
          : e.npcRoleId === 'cyclopse_vendor_crafting'
            ? '#fb923c'
            : e.npcRoleId === 'cyclopse_vendor_magitech'
              ? '#c084fc'
              : '#fde047';
      g.fillStyle = badgeColor;
      g.fillRect(e.x - 2, ey - 19, 4, 2);
      if (drew) return;
    }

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

    // Self-heal any already-spawned Forge vendor entities so each of the 4 stations always holds its unique specialist
    // (Never overwrite Militant Guards or named residents walking through the open-front Forge during a raid!)
    const tileX = Math.floor(e.x / 16);
    const tileY = Math.floor(e.y / 16);
    const isForgeVendorCandidate =
      e.npcAiClass !== 'militant_guard' &&
      (!e.npcRoleId || e.npcRoleId === 'npc_civilian' || isCyclopeanVendorRoleId(e.npcRoleId));
    if (
      isForgeVendorCandidate &&
      state.room === '4,0' &&
      tileX >= 8 &&
      tileX <= 16 &&
      tileY >= 2 &&
      tileY <= 8
    ) {
      const forgeVendorIndex =
        tileY <= 5 ? (tileX < 12 ? 0 : 1) : tileX < 12 ? 2 : 3;
      const expectedId = ARTISAN_BAILEY_VENDOR_ORDER[forgeVendorIndex];
      const expectedPersona = CYCLOPEAN_VENDOR_PERSONAS[expectedId];
      if (e.npcRoleId !== expectedPersona.roleId) {
        e.npcRoleId = expectedPersona.roleId;
        e.name = expectedPersona.name;
      }
    } else if (isForgeVendorCandidate && state.room === '6,-1') {
      const baileyVendorIndex =
        tileY <= 5 ? (tileX < 6 ? 0 : 1) : tileX < 6 ? 2 : 3;
      const expectedId = ARTISAN_BAILEY_VENDOR_ORDER[baileyVendorIndex];
      const expectedPersona = CYCLOPEAN_VENDOR_PERSONAS[expectedId];
      if (e.npcRoleId !== expectedPersona.roleId) {
        e.npcRoleId = expectedPersona.roleId;
        e.name = expectedPersona.name;
      }
    }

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

    // Cyclopean Dwarf Vendors remain stationed at their forge posts unless directly provoked
    if (isCyclopeanVendorRoleId(e.npcRoleId) && !e.provokedByPlayer) {
      e.vx = 0;
      e.vy = 0;
      return;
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
          const prevX = e.x;
          const prevY = e.y;
          stepEnemyAlongGridPath(
            rooms,
            state,
            e,
            nearestOrc.x,
            nearestOrc.y,
            e.speed * dt,
            dt
          );
          const mdx = e.x - prevX;
          const mdy = e.y - prevY;
          if (Math.hypot(mdx, mdy) > 0.05) {
            e.dir = getDirFromVector(mdx, mdy);
          }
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
