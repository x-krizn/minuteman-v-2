/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { EnemyEntity, OrionState } from '../types';

/**
 * Selects the single active enemy to display in `SCREEN TOP` target health bar mode.
 * Priority: locked living target -> living boss -> most recently hit / damaged foe (closest tie-break).
 */
export function selectScreenTopTargetEnemy(
  state: Pick<OrionState, 'lockedTargetId' | 'enemies' | 'x' | 'y'>
): EnemyEntity | null {
  const enemies = state.enemies;
  if (!enemies || enemies.length === 0) return null;

  const isAlive = (e: EnemyEntity | undefined | null): e is EnemyEntity =>
    Boolean(e && (e.frame?.integrity ?? 0) > 0);

  if (state.lockedTargetId !== null && state.lockedTargetId !== undefined) {
    const locked = enemies.find((e) => e.id === state.lockedTargetId && isAlive(e));
    if (locked) return locked;
  }

  const boss = enemies.find((e) => isAlive(e) && e.isBoss);
  if (boss) return boss;

  const damaged = enemies.filter(
    (e) =>
      isAlive(e) &&
      ((e.flashTimer || 0) > 0 ||
        (e.frame?.integrity ?? 0) < (e.frame?.maxIntegrity || 1))
  );
  if (damaged.length === 0) return null;

  damaged.sort((a, b) => {
    const aFlash = (a.flashTimer || 0) > 0 ? 1 : 0;
    const bFlash = (b.flashTimer || 0) > 0 ? 1 : 0;
    if (aFlash !== bFlash) return bFlash - aFlash;
    const da = Math.hypot(a.x - state.x, a.y - state.y);
    const db = Math.hypot(b.x - state.x, b.y - state.y);
    return da - db;
  });
  return damaged[0];
}
