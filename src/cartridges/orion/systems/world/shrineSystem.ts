/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  CHUNK_COLS,
  CHUNK_ROWS,
  getEffectiveRoomCoord,
  getUnifiedBogRoomAtPx,
  isChunkedExpanseRoom,
  TILE_SIZE,
} from '../../constants';
import { getTileDefinition } from '../../database/world';
import { parseBogDungeonRoomCoord } from '../../database/world/overworld/belldor/outskirts/the_bog/map_sunken_crypt_dungeon';
import {
  MiniDungeonRuleSpec,
  OrionCombatContext,
  OrionShrineAnchor,
  OrionState,
} from '../../types';
import { notifyOrionStateChange } from '../stateStore';
import { getBogMiniDungeonComplexSpecs } from './chunkStreamingSystem';
import { ORION_ROOM_METADATA, ROOM_REGISTRY } from './roomLoader';

/**
 * Returns `true` when the Poe companion is actively traveling beside the pilot.
 * Shrines stay dormant/unlit when the pilot enters an area without the Poe companion.
 */
export function hasPoeCompanionActive(state: OrionState): boolean {
  return (
    state.flags?.poe_state === 'companion' ||
    state.flags?.poe_state === 'helped'
  );
}

/**
 * Resolves the `MiniDungeonRuleSpec` owning a given room coordinate (direct boss room or member room in `roomCoords`).
 */
export function findMiniDungeonSpecForCoord(
  roomCoord: string
): MiniDungeonRuleSpec | undefined {
  if (!roomCoord) return undefined;
  const direct = ROOM_REGISTRY[roomCoord]?.miniDungeonSpec;
  if (direct) return direct;
  for (const rm of Object.values(ROOM_REGISTRY)) {
    const spec = rm.miniDungeonSpec;
    if (spec?.roomCoords?.includes(roomCoord)) {
      return spec;
    }
  }
  return undefined;
}

/**
 * Computes the canonical local-area scope key governing Shrine persistence for the pilot's current position:
 * - Inside any multi-room or single-room `miniDungeonSpec` (including internal Unified Bog walled corridors):
 *   returns `mini:<miniDungeonId>` so the entrance Shrine remains active across the entire mini-dungeon and boss room,
 *   and extinguishes the instant the pilot exits back to the overworld.
 * - Outside a `miniDungeonSpec` (e.g. standalone boss chamber in a multi-floor dungeon):
 *   returns `room:<effectiveRoom>` so the Shrine stays active strictly while inside that local room.
 */
export function resolveLocalShrineScopeKey(
  state: OrionState,
  effectiveRoomOverride?: string
): string {
  const effRoom = effectiveRoomOverride || getEffectiveRoomCoord(state);

  const specByEff =
    findMiniDungeonSpecForCoord(effRoom) ||
    findMiniDungeonSpecForCoord(state.room);
  if (specByEff) {
    const id =
      specByEff.miniDungeonId ||
      specByEff.id ||
      specByEff.bossClearFlag ||
      effRoom;
    return `mini:${id}`;
  }

  // On the Unified Bog expanse, also keep the mini-dungeon scope alive while walking through internal walled corridors
  if (isChunkedExpanseRoom(state.room)) {
    const gx = Math.floor(state.x / TILE_SIZE);
    const gy = Math.floor(state.y / TILE_SIZE);
    const complexes = getBogMiniDungeonComplexSpecs();
    for (const complex of complexes) {
      const b = complex.unbarBounds;
      if (gx >= b.minGx && gx <= b.maxGx && gy >= b.minGy && gy <= b.maxGy) {
        const bossSpec = findMiniDungeonSpecForCoord(complex.bossRoomCoord);
        const id =
          bossSpec?.miniDungeonId ||
          bossSpec?.id ||
          bossSpec?.bossClearFlag ||
          complex.complexId;
        return `mini:${id}`;
      }
    }
  }

  const dngCell =
    parseBogDungeonRoomCoord(effRoom) || parseBogDungeonRoomCoord(state.room);
  if (dngCell) {
    return `dungeon:${dngCell.dungeonId}:f${dngCell.floor}`;
  }

  return `room:${effRoom}`;
}

/**
 * Returns `true` when `state.activeShrineAnchor` is valid and belongs to the pilot's current local area.
 */
export function isActiveShrineValidForCurrentArea(state: OrionState): boolean {
  const anchor = state.activeShrineAnchor;
  if (!anchor || !anchor.room) return false;
  if (anchor.areaId !== state.areaId) return false;
  return anchor.localAreaScopeKey === resolveLocalShrineScopeKey(state);
}

/**
 * Clears the temporary local Shrine respawn anchor (and any legacy `lanternAnchor`).
 */
export function clearActiveShrineAnchor(state: OrionState): void {
  state.activeShrineAnchor = null;
  state.lanternAnchor = null;
}

function findSafeRespawnPxNearShrine(
  roomGrid: string[],
  tx: number,
  ty: number,
  state: OrionState
): { x: number; y: number } {
  const offsets: Array<[number, number]> = [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  for (const [dx, dy] of offsets) {
    const nx = tx + dx;
    const ny = ty + dy;
    const ch = roomGrid[ny]?.[nx];
    if (!ch) continue;
    const def = getTileDefinition(ch, state.biomeId);
    if (!def.solid && !def.isChasm && !def.isWater && !def.isMud) {
      return {
        x: nx * TILE_SIZE + 8,
        y: ny * TILE_SIZE + 8,
      };
    }
  }
  return {
    x: Math.round(state.x),
    y: Math.round(state.y),
  };
}

function findLocalShrineTileInCurrentRoom(
  roomGrid: string[] | undefined,
  state: OrionState
): { tx: number; ty: number } | null {
  if (!roomGrid || roomGrid.length === 0) return null;

  let minTx = 0;
  let maxTx = (roomGrid[0]?.length || 1) - 1;
  let minTy = 0;
  let maxTy = roomGrid.length - 1;

  if (isChunkedExpanseRoom(state.room)) {
    const placement = getUnifiedBogRoomAtPx(state.x, state.y);
    if (!placement) return null;
    minTx = Math.max(0, placement.startCx * CHUNK_COLS);
    maxTx = Math.min(
      (roomGrid[0]?.length || 1) - 1,
      (placement.startCx + placement.chunksW) * CHUNK_COLS - 1
    );
    minTy = Math.max(0, placement.startCy * CHUNK_ROWS);
    maxTy = Math.min(
      roomGrid.length - 1,
      (placement.startCy + placement.chunksH) * CHUNK_ROWS - 1
    );
  }

  let best: { tx: number; ty: number; dist: number } | null = null;
  for (let ty = minTy; ty <= maxTy; ty++) {
    const row = roomGrid[ty];
    if (!row) continue;
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (row[tx] === 'H') {
        const d = Math.hypot(
          tx * TILE_SIZE + 8 - state.x,
          ty * TILE_SIZE + 8 - state.y
        );
        if (!best || d < best.dist) {
          best = { tx, ty, dist: d };
        }
      }
    }
  }

  return best ? { tx: best.tx, ty: best.ty } : null;
}

/**
 * Synchronizes the local-area Shrine lifecycle whenever the pilot enters or leaves a room/chunk/mini-dungeon:
 * 1. Immediately extinguishes `state.activeShrineAnchor` upon leaving its `localAreaScopeKey`.
 * 2. If the pilot enters an area containing a Shrine (`'H'`) while accompanied by the Poe companion,
 *    the Poe automatically darts over and kindles the Shrine as a local-area respawn anchor.
 * 3. Without the Poe companion, the Shrine remains dormant/unlit.
 */
export function syncLocalAreaShrineOnMove(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx?: OrionCombatContext
): boolean {
  // Always retire legacy Lantern respawn anchors so Lanterns strictly act as place-markers
  if (state.lanternAnchor) {
    state.lanternAnchor = null;
  }

  const effRoom = getEffectiveRoomCoord(state);
  const currentScopeKey = resolveLocalShrineScopeKey(state, effRoom);

  // 1. Extinguish any active Shrine once the pilot leaves its local area
  if (
    state.activeShrineAnchor &&
    (state.activeShrineAnchor.areaId !== state.areaId ||
      state.activeShrineAnchor.localAreaScopeKey !== currentScopeKey)
  ) {
    state.activeShrineAnchor = null;
  }

  // 2. Without the Poe companion traveling with the pilot, Shrines stay dormant/unlit
  if (!hasPoeCompanionActive(state)) {
    return false;
  }

  const roomGrid = rooms[state.room];
  const shrineTile = findLocalShrineTileInCurrentRoom(roomGrid, state);
  if (!shrineTile || !roomGrid) {
    return false;
  }

  // Already active for this exact Shrine inside this local area
  if (
    state.activeShrineAnchor &&
    state.activeShrineAnchor.room === state.room &&
    state.activeShrineAnchor.tx === shrineTile.tx &&
    state.activeShrineAnchor.ty === shrineTile.ty &&
    state.activeShrineAnchor.localAreaScopeKey === currentScopeKey
  ) {
    return false;
  }

  // 3. Auto-kindle the local Shrine via the Poe companion
  const spawnPos = findSafeRespawnPxNearShrine(
    roomGrid,
    shrineTile.tx,
    shrineTile.ty,
    state
  );
  const miniSpec =
    findMiniDungeonSpecForCoord(effRoom) ||
    findMiniDungeonSpecForCoord(state.room);
  const roomMeta =
    ORION_ROOM_METADATA[effRoom] || ORION_ROOM_METADATA[state.room];
  const label =
    miniSpec?.title ||
    roomMeta?.title ||
    `Local Shrine [${effRoom}]`;

  const anchor: OrionShrineAnchor = {
    areaId: state.areaId,
    room: state.room,
    effectiveRoom: effRoom,
    x: spawnPos.x,
    y: spawnPos.y,
    tx: shrineTile.tx,
    ty: shrineTile.ty,
    localAreaScopeKey: currentScopeKey,
    label,
  };
  state.activeShrineAnchor = anchor;

  // Trigger Poe companion dart-over choreography & spirit-flame burst particles
  const shrineWx = shrineTile.tx * TILE_SIZE + 8;
  const shrineWy = shrineTile.ty * TILE_SIZE + 8;
  if (state.poeCompanion) {
    state.poeCompanion.shrineKindleTimer = 1.35;
    state.poeCompanion.shrineKindleX = shrineWx;
    state.poeCompanion.shrineKindleY = shrineWy;
    state.poeCompanion.hoveringObjective = true;
    state.poeCompanion.objectiveX = shrineWx;
    state.poeCompanion.objectiveY = shrineWy;
  }

  state.particles = state.particles || [];
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const spd = 16 + (i % 3) * 9;
    state.particles.push({
      x: shrineWx,
      y: shrineWy - 2,
      z: 6 + (i % 2) * 3,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd * 0.75,
      vz: 14 + (i % 3) * 6,
      life: 0.45 + (i % 3) * 0.12,
      maxLife: 0.7,
      color: i % 2 === 0 ? '#38bdf8' : '#fde68a',
      size: 2,
      fade: true,
    });
  }

  soundSystem.playPowerup();
  const toast = `POE KINDLED LOCAL SHRINE (${label.toUpperCase()}) — RESPAWN ACTIVE WHILE IN THIS AREA`;
  if (ctx) {
    ctx.say(toast);
  } else {
    state.toastText = toast;
    state.toastTimer = 3.0;
  }
  notifyOrionStateChange();
  return true;
}
