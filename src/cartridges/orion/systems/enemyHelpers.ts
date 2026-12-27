/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE } from '../constants';
import {
  isBediverePoeVeilActive,
  isBediverePoeVeilTile,
  isPhaseBarrierSolid,
} from '../database/world/global/biomes/general/tiles/desync_wall';
import { EnemyEntity, OrionState } from '../types';
import { moveEntityX, moveEntityY } from './playerSystem';

/**
 * Checks whether a tile character blocks line-of-sight (solid wall '#', tree/pillar 'P',
 * solid-phase desync barrier '%', or sealed gate 'G'/'M').
 */
export function isTileBlockingSight(
  char: string | undefined,
  state: OrionState,
  tx?: number,
  ty?: number
): boolean {
  if (!char || char === ' ' || char === '#' || char === 'P') return true;
  if (char === '%') {
    if (isBediverePoeVeilTile(state, state.room, tx, ty)) {
      return isBediverePoeVeilActive(state);
    }
    return isPhaseBarrierSolid(state, state.room, tx, ty);
  }
  if (char === 'G') {
    const gateUnlocked = Boolean(
      state.unlockedGates?.[state.room] ||
        state.unlockedGates?.['3,0'] ||
        state.flags?.bog_exit_revealed
    );
    return !gateUnlocked;
  }
  if (char === 'M') {
    return !state.flags?.cathedral_door_open;
  }
  return false;
}

/**
 * Ray-marches across the tile grid from `(x0, y0)` to `(x1, y1)` and returns `false`
 * if any solid wall (`#`) or closed gate (`G`, `M`) blocks line-of-sight.
 */
export function hasTileLineOfSight(
  rooms: Record<string, string[]>,
  state: OrionState,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  const roomGrid = rooms[state.room];
  if (!roomGrid || roomGrid.length === 0) return false;

  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return true;

  const steps = Math.max(2, Math.ceil(dist / 6));
  const startTx = Math.floor(x0 / TILE_SIZE);
  const startTy = Math.floor(y0 / TILE_SIZE);

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const sx = x0 + dx * t;
    const sy = y0 + dy * t;
    const tx = Math.floor(sx / TILE_SIZE);
    const ty = Math.floor(sy / TILE_SIZE);

    if (tx === startTx && ty === startTy) continue;
    const ch = roomGrid[ty]?.[tx];
    if (isTileBlockingSight(ch, state, tx, ty)) {
      return false;
    }
  }
  return true;
}

/**
 * Evaluates whether an enemy `e` can currently detect and aggro onto the player:
 * - Respects the spawn/reboot grace timer (`state.spawnGraceTimer > 0`), unless the player damaged `e`.
 * - Uses the enemy's modifiable `Light` / vision radius (`(e.visionRadiusTiles ?? 5) * TILE_SIZE`, base 5 tiles = 80px)
 *   as its sight range (extended slightly if recently hurt or in boss/trial state).
 * - Requires unobstructed tile line-of-sight (`hasTileLineOfSight`), preventing aggro through `#` walls or across sealed rooms.
 */
export function canEnemyDetectPlayer(
  rooms: Record<string, string[]>,
  state: OrionState,
  e: EnemyEntity,
  baseAggroRadiusPx?: number
): boolean {
  const wasDamagedRecently = (e.hurt || 0) > 0;
  if ((state.spawnGraceTimer || 0) > 0 && !wasDamagedRecently) {
    return false;
  }

  const isPlayerStealthed =
    ((state.darkMatterConcealmentTimer || 0) > 0 ||
      (state.skillActiveTimers?.['util_cloak'] || 0) > 0) &&
    (state.revealedTimer || 0) <= 0;

  const visionTiles = Math.max(
    1,
    e.visionRadiusTiles ?? state.enemyBaseLight ?? 5
  );
  const visionRadiusPx = visionTiles * TILE_SIZE;
  const rawRadius =
    e.isFogBoss || state.flags?.knights_pulled_together
      ? Math.max(visionRadiusPx, baseAggroRadiusPx ?? visionRadiusPx)
      : visionRadiusPx;

  const hasPhantomStrike = Boolean(
    state.equippedFeats?.includes('phantom_strike') ||
      state.equippedFeats?.includes('feat_rogue_1')
  );
  const stealthRadiusMult = isPlayerStealthed ? 0.25 : hasPhantomStrike ? 0.75 : 1.0;

  const dist = Math.hypot(state.x - e.x, state.y - e.y);
  const effectiveRadius =
    (wasDamagedRecently && !isPlayerStealthed ? rawRadius * 1.45 : rawRadius) *
    stealthRadiusMult;

  if (dist > effectiveRadius) {
    return false;
  }

  return hasTileLineOfSight(rooms, state, e.x, e.y, state.x, state.y);
}

/**
 * Finds the pixel center `(x, y)` of the nearest corrosive water tile (`'~'`) within `maxSearchRadiusTiles`
 * of `(fromX, fromY)` in the active room grid. Used by Bog Wurms that must reach `'~'` before submerging.
 */
export function findNearestWaterTilePx(
  rooms: Record<string, string[]>,
  state: OrionState,
  fromX: number,
  fromY: number,
  maxSearchRadiusTiles: number = 9
): { x: number; y: number } | null {
  const roomGrid = rooms[state.room];
  if (!roomGrid || roomGrid.length === 0) return null;

  const centerTx = Math.floor(fromX / TILE_SIZE);
  const centerTy = Math.floor(fromY / TILE_SIZE);
  let bestDistSq = Infinity;
  let bestTarget: { x: number; y: number } | null = null;

  const minTy = Math.max(0, centerTy - maxSearchRadiusTiles);
  const maxTy = Math.min(roomGrid.length - 1, centerTy + maxSearchRadiusTiles);

  for (let ty = minTy; ty <= maxTy; ty++) {
    const row = roomGrid[ty];
    if (!row) continue;
    const minTx = Math.max(0, centerTx - maxSearchRadiusTiles);
    const maxTx = Math.min(row.length - 1, centerTx + maxSearchRadiusTiles);
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (row[tx] === '~') {
        const wx = tx * TILE_SIZE + 8;
        const wy = ty * TILE_SIZE + 8;
        const dSq = (wx - fromX) * (wx - fromX) + (wy - fromY) * (wy - fromY);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestTarget = { x: wx, y: wy };
        }
      }
    }
  }

  return bestTarget;
}

/**
 * Moves an enemy along X and Y using axis-separated tile collision (`moveEntityX` / `moveEntityY`)
 * so enemies cannot walk, kite, or lunge through solid `#` walls or closed gates.
 */
export function stepEnemyWithCollision(
  rooms: Record<string, string[]>,
  state: OrionState,
  e: EnemyEntity,
  dx: number,
  dy: number,
  radius: number = 4
): void {
  if (dx !== 0) {
    e.x = moveEntityX(rooms, state, e.x, e.y, e.z, dx, radius);
  }
  if (dy !== 0) {
    e.y = moveEntityY(rooms, state, e.x, e.y, e.z, dy, radius);
  }
}

/**
 * Checks whether grid cell `(tx, ty)` in the active room is walkable for ground-bound enemies
 * (treats `#` walls, `P` pillars/trees, `T` Town Torches, `~` water/pits, `C` caches, and sealed gates/barriers as impassable).
 */
export function isTileWalkableForEnemyPath(
  rooms: Record<string, string[]>,
  state: OrionState,
  tx: number,
  ty: number
): boolean {
  const roomGrid = rooms[state.room];
  if (!roomGrid || ty < 0 || ty >= roomGrid.length) return false;
  const row = roomGrid[ty];
  if (!row || tx < 0 || tx >= row.length) return false;
  const ch = row[tx];
  if (
    !ch ||
    ch === ' ' ||
    ch === '#' ||
    ch === 'P' ||
    ch === 'T' ||
    ch === 'l' ||
    ch === 'F' ||
    ch === '@' ||
    ch === '=' ||
    ch === '~' ||
    ch === 'C'
  ) {
    return false;
  }
  if (ch === '%') {
    return !isPhaseBarrierSolid(state, state.room, tx, ty);
  }
  if (ch === 'G') {
    if (state.flags?.orc_raid_active) return false;
    const gateUnlocked = Boolean(
      state.unlockedGates?.[state.room] ||
        state.unlockedGates?.['3,0'] ||
        state.flags?.bog_exit_revealed ||
        (state.room === '4,0' && state.flags?.first_orc_party_cleared)
    );
    return gateUnlocked;
  }
  if (ch === 'M') {
    return Boolean(state.flags?.cathedral_door_open);
  }
  return true;
}

/**
 * Ray-marches from `(x0, y0)` to `(x1, y1)` and returns `true` only when every traversed tile
 * is walkable for ground enemies (checks walls, pillars, Town Torches, water, and sealed gates).
 */
export function hasClearGroundRay(
  rooms: Record<string, string[]>,
  state: OrionState,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  const roomGrid = rooms[state.room];
  if (!roomGrid || roomGrid.length === 0) return false;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return true;

  const steps = Math.max(2, Math.ceil(dist / 5));
  const startTx = Math.floor(x0 / TILE_SIZE);
  const startTy = Math.floor(y0 / TILE_SIZE);

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const tx = Math.floor((x0 + dx * t) / TILE_SIZE);
    const ty = Math.floor((y0 + dy * t) / TILE_SIZE);
    if (tx === startTx && ty === startTy) continue;
    if (!isTileWalkableForEnemyPath(rooms, state, tx, ty)) {
      return false;
    }
  }
  return true;
}

const PATH_CARDINAL_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const PATH_DIAGONAL_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/**
 * Computes a corner-safe shortest walkable tile path via BFS from `(fromX, fromY)` to `(toX, toY)` on the active room grid.
 * Diagonal steps are allowed strictly when both adjacent cardinal neighbors are walkable so entities never snag on wall corners.
 */
export function computeGridPathWaypoints(
  rooms: Record<string, string[]>,
  state: OrionState,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  maxVisited: number = 1400
): Array<{ tx: number; ty: number }> | null {
  const roomGrid = rooms[state.room];
  if (!roomGrid || roomGrid.length === 0) return null;
  const rows = roomGrid.length;
  const cols = roomGrid[0]?.length || 0;
  if (cols === 0) return null;

  const startTx = Math.max(0, Math.min(cols - 1, Math.floor(fromX / TILE_SIZE)));
  const startTy = Math.max(0, Math.min(rows - 1, Math.floor(fromY / TILE_SIZE)));
  const goalTx = Math.max(0, Math.min(cols - 1, Math.floor(toX / TILE_SIZE)));
  const goalTy = Math.max(0, Math.min(rows - 1, Math.floor(toY / TILE_SIZE)));

  if (startTx === goalTx && startTy === goalTy) return [];

  const goalWalkable = isTileWalkableForEnemyPath(rooms, state, goalTx, goalTy);
  const startIdx = startTy * cols + startTx;
  const parent = new Int32Array(rows * cols);
  parent.fill(-1);
  const visited = new Uint8Array(rows * cols);
  visited[startIdx] = 1;

  const queue = new Int32Array(rows * cols);
  let head = 0;
  let tail = 0;
  queue[tail++] = startIdx;

  let foundIdx = -1;
  let visitedCount = 0;

  while (head < tail && visitedCount < maxVisited) {
    const cur = queue[head++];
    visitedCount++;
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);

    if (
      (cx === goalTx && cy === goalTy) ||
      (!goalWalkable && Math.abs(cx - goalTx) <= 1 && Math.abs(cy - goalTy) <= 1)
    ) {
      foundIdx = cur;
      break;
    }

    for (const [dx, dy] of PATH_CARDINAL_DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const nIdx = ny * cols + nx;
      if (visited[nIdx]) continue;
      if (!isTileWalkableForEnemyPath(rooms, state, nx, ny)) continue;
      visited[nIdx] = 1;
      parent[nIdx] = cur;
      queue[tail++] = nIdx;
    }

    for (const [dx, dy] of PATH_DIAGONAL_DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const nIdx = ny * cols + nx;
      if (visited[nIdx]) continue;
      if (
        !isTileWalkableForEnemyPath(rooms, state, nx, ny) ||
        !isTileWalkableForEnemyPath(rooms, state, cx + dx, cy) ||
        !isTileWalkableForEnemyPath(rooms, state, cx, cy + dy)
      ) {
        continue;
      }
      visited[nIdx] = 1;
      parent[nIdx] = cur;
      queue[tail++] = nIdx;
    }
  }

  if (foundIdx === -1) return null;

  const path: Array<{ tx: number; ty: number }> = [];
  let cursor = foundIdx;
  while (cursor !== -1 && cursor !== startIdx) {
    path.push({ tx: cursor % cols, ty: Math.floor(cursor / cols) });
    cursor = parent[cursor];
  }
  path.reverse();
  return path;
}

/**
 * Resolves a smooth normalized steering vector from enemy `e` toward `(targetX, targetY)`,
 * switching automatically to cached corner-safe BFS grid waypoints whenever a wall, building, or Town Torch blocks direct movement.
 */
export function getEnemyPathSteerDirection(
  rooms: Record<string, string[]>,
  state: OrionState,
  e: EnemyEntity,
  targetX: number,
  targetY: number,
  dt: number
): { dirX: number; dirY: number; usingPath: boolean; reachable: boolean } {
  const dx = targetX - e.x;
  const dy = targetY - e.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) {
    return { dirX: 0, dirY: 0, usingPath: false, reachable: true };
  }

  if (hasClearGroundRay(rooms, state, e.x, e.y, targetX, targetY)) {
    e.cachedPathWaypoints = undefined;
    e.cachedPathTargetKey = undefined;
    e.cachedPathTimer = 0;
    return { dirX: dx / dist, dirY: dy / dist, usingPath: false, reachable: true };
  }

  const goalTx = Math.floor(targetX / TILE_SIZE);
  const goalTy = Math.floor(targetY / TILE_SIZE);
  const targetKey = `${state.room}:${goalTx},${goalTy}`;

  e.cachedPathTimer = Math.max(0, (e.cachedPathTimer || 0) - dt);
  const needsRecompute =
    !e.cachedPathWaypoints ||
    e.cachedPathWaypoints.length === 0 ||
    e.cachedPathTargetKey !== targetKey ||
    e.cachedPathTimer <= 0;

  if (needsRecompute) {
    const computed = computeGridPathWaypoints(rooms, state, e.x, e.y, targetX, targetY);
    e.cachedPathTargetKey = targetKey;
    e.cachedPathTimer = 0.25;
    if (!computed) {
      e.cachedPathWaypoints = undefined;
      return { dirX: dx / dist, dirY: dy / dist, usingPath: false, reachable: false };
    }
    e.cachedPathWaypoints = computed;
  }

  const waypoints = e.cachedPathWaypoints;
  while (waypoints && waypoints.length > 0) {
    const wp = waypoints[0];
    const wx = wp.tx * TILE_SIZE + 8;
    const wy = wp.ty * TILE_SIZE + 8;
    if (Math.hypot(wx - e.x, wy - e.y) <= 5.5) {
      waypoints.shift();
    } else {
      break;
    }
  }

  if (waypoints && waypoints.length > 0) {
    const wp = waypoints[0];
    const wx = wp.tx * TILE_SIZE + 8;
    const wy = wp.ty * TILE_SIZE + 8;
    const wdx = wx - e.x;
    const wdy = wy - e.y;
    const wdist = Math.hypot(wdx, wdy) || 1;
    return { dirX: wdx / wdist, dirY: wdy / wdist, usingPath: true, reachable: true };
  }

  return { dirX: dx / dist, dirY: dy / dist, usingPath: false, reachable: true };
}

/**
 * Moves an enemy along its corner-safe BFS grid path (or direct vector when clear),
 * applying gentle perpendicular corner nudges if bounding-box collision stalls progress on a doorframe.
 */
export function stepEnemyAlongGridPath(
  rooms: Record<string, string[]>,
  state: OrionState,
  e: EnemyEntity,
  targetX: number,
  targetY: number,
  stepDistance: number,
  dt: number,
  radius: number = 4
): { usingPath: boolean; reachable: boolean; movedDist: number } {
  const steer = getEnemyPathSteerDirection(rooms, state, e, targetX, targetY, dt);
  if (stepDistance <= 0) {
    return { usingPath: steer.usingPath, reachable: steer.reachable, movedDist: 0 };
  }

  const startX = e.x;
  const startY = e.y;
  stepEnemyWithCollision(
    rooms,
    state,
    e,
    steer.dirX * stepDistance,
    steer.dirY * stepDistance,
    radius
  );
  let movedDist = Math.hypot(e.x - startX, e.y - startY);

  // Corner-slide escape nudge if a doorframe lip pinched diagonal progress
  if (movedDist < stepDistance * 0.25) {
    const perpX = -steer.dirY;
    const perpY = steer.dirX;
    const altSign = e.tacticalStrafeDir ?? 1;
    const tx1 = e.x;
    const ty1 = e.y;
    stepEnemyWithCollision(
      rooms,
      state,
      e,
      perpX * altSign * stepDistance * 0.8,
      perpY * altSign * stepDistance * 0.8,
      radius
    );
    movedDist = Math.hypot(e.x - startX, e.y - startY);
    if (Math.hypot(e.x - tx1, e.y - ty1) < stepDistance * 0.2) {
      stepEnemyWithCollision(
        rooms,
        state,
        e,
        -perpX * altSign * stepDistance * 0.8,
        -perpY * altSign * stepDistance * 0.8,
        radius
      );
      movedDist = Math.hypot(e.x - startX, e.y - startY);
    }
  }

  return { usingPath: steer.usingPath, reachable: steer.reachable, movedDist };
}

const BORDER_TOWN_SHELTERED_VENDOR_ROLES = new Set([
  'npc_oswin',
  'npc_mirella',
  'npc_aldous',
  'npc_caelum',
  'npc_elspeth',
]);

/**
 * Returns `true` for Border Town Forge specialists and indoor shopkeepers that Orc raiders
 * must ignore instead of getting stuck chasing them against building walls.
 */
export function isShelteredBorderTownVendor(npc: EnemyEntity): boolean {
  const roleId = npc.npcRoleId || '';
  if (roleId.startsWith('cyclopse_vendor_')) return true;
  if (BORDER_TOWN_SHELTERED_VENDOR_ROLES.has(roleId)) return true;
  return false;
}

/**
 * Resolves the active combat target for an Orc Scout or Orc Warrior using strict raid priority:
 * 1. Immediate lock-on to the **Player** when struck, already player-locked, or within combat proximity.
 * 2. Intercepting **Militant Town Guard** up close only if the player is distant and the Orc was not struck.
 * 3. **Player** across Border Town whenever alive (default raid hunter target).
 * 4. Fallback to Militant Guards, then open-street civilians last (sheltered Forge/shop vendors are NEVER targeted).
 */
export function resolveOrcRaidTarget(
  rooms: Record<string, string[]>,
  state: OrionState,
  self: EnemyEntity,
  dt: number = 0
): { x: number; y: number; isNpc: boolean; npcEntity?: EnemyEntity } {
  if (!state.flags?.orc_raid_active) {
    return { x: state.x, y: state.y, isNpc: false };
  }

  if (dt > 0 && (self.raidPlayerAggroTimer || 0) > 0) {
    self.raidPlayerAggroTimer = Math.max(0, (self.raidPlayerAggroTimer || 0) - dt);
  }

  const playerAlive = (state.frame?.integrity ?? 1) > 0;
  const playerDist = Math.hypot(state.x - self.x, state.y - self.y);

  // Classify Border Town friendly NPCs into Militant Guards vs Open-Street Civilians (skipping all sheltered vendors)
  let closestGuard: EnemyEntity | undefined;
  let closestGuardDist = Infinity;
  let closestOpenCivilian: EnemyEntity | undefined;
  let closestOpenCivilianDist = Infinity;

  for (const other of state.enemies) {
    if (other.id === self.id || other.faction !== 'npc' || other.frame.integrity <= 0) {
      continue;
    }
    if (isShelteredBorderTownVendor(other)) {
      continue;
    }
    const d = Math.hypot(other.x - self.x, other.y - self.y);
    if (other.npcAiClass === 'militant_guard') {
      if (d < closestGuardDist) {
        closestGuardDist = d;
        closestGuard = other;
      }
    } else if (d < closestOpenCivilianDist) {
      closestOpenCivilianDist = d;
      closestOpenCivilian = other;
    }
  }

  const struckByPlayer =
    (self.recentDamageTimer || 0) > 0 ||
    ((self.hurt || 0) > 0 && (!closestGuard || closestGuardDist > 28));

  // Priority 0: Immediate self-defense lock-on when struck by the player or within combat range
  if (playerAlive) {
    if (struckByPlayer) {
      self.raidPlayerAggroTimer = 6.0;
      return { x: state.x, y: state.y, isNpc: false };
    }
    const hasPlayerSight =
      playerDist <= 168 && hasTileLineOfSight(rooms, state, self.x, self.y, state.x, state.y);
    if (playerDist <= 128 || hasPlayerSight) {
      self.raidPlayerAggroTimer = Math.max(self.raidPlayerAggroTimer || 0, 4.0);
      return { x: state.x, y: state.y, isNpc: false };
    }
    if ((self.raidPlayerAggroTimer || 0) > 0) {
      return { x: state.x, y: state.y, isNpc: false };
    }
  }

  // Priority 2 intercept: only engage an intercepting Militant Guard up close while the player is far away
  if (
    closestGuard &&
    closestGuardDist <= 56 &&
    (!playerAlive || closestGuardDist < playerDist * 0.65)
  ) {
    return { x: closestGuard.x, y: closestGuard.y, isNpc: true, npcEntity: closestGuard };
  }

  // Priority 1 default: hunt the alive player across Border Town
  if (playerAlive) {
    return { x: state.x, y: state.y, isNpc: false };
  }

  // Fallbacks if player is down: Militant Guards second, Open-Street Civilians last
  if (closestGuard) {
    return { x: closestGuard.x, y: closestGuard.y, isNpc: true, npcEntity: closestGuard };
  }
  if (closestOpenCivilian) {
    return {
      x: closestOpenCivilian.x,
      y: closestOpenCivilian.y,
      isNpc: true,
      npcEntity: closestOpenCivilian,
    };
  }
  return { x: state.x, y: state.y, isNpc: false };
}

/**
 * Gently patrols an un-aggroed enemy in place while respecting wall and pillar collisions.
 */
export function idlePatrolEnemy(
  rooms: Record<string, string[]>,
  state: OrionState,
  e: EnemyEntity,
  dt: number,
  speed: number = 8
): void {
  e.t += dt;
  const dx = Math.cos(e.t * 1.4) * speed * dt;
  const dy = Math.sin(e.t * 1.4) * speed * dt;
  stepEnemyWithCollision(rooms, state, e, dx, dy);
}
