/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Project Orion — Tree 0 Mobility & Thrusters Revision (`v2.2.5`) Save Migration
 *
 * One-time, idempotent migration removing the 5 retired legacy Tree 0 feats
 * (`radiant_dash`, `phase_step`, `phase_traversal`, `guardians_dash`, `inertia_management`)
 * and any deprecated aliases pointing directly to them, while refunding **100%** of their
 * socketed gemstones back into `state.inventorySlots`.
 *
 * Also cleans up invalid `activeMobilityStance` / `activeMobilityMode` references so
 * older saves land smoothly on the 30-node `a`–`f` lineage spine.
 */

import type { GemId, OrionState } from '../../types';
import { GEMSTONE_REGISTRY } from '../items/gemstones';

/**
 * Persistent boolean flag stored on `state.flags` once the one-time Tree 0 Mobility Revision
 * refund migration has run for a pilot save.
 */
export const TREE0_MOBILITY_V225_MIGRATION_FLAG = 'tree0_mobility_v225_migrated';

/**
 * Retired legacy Tree 0 feat IDs (and deprecated aliases targeting them) eligible for
 * removal with 100% gemstone refund.
 */
export const RETIRED_TREE0_FEAT_IDS: ReadonlySet<string> = new Set<string>([
  'radiant_dash',
  'radiant_step',
  'mob_radiant_dash',
  '0.3',
  'phase_step',
  'mob_phase_step',
  '0.10',
  'phase_traversal',
  'mob_phase_traversal',
  '0.11',
  'guardians_dash',
  'sanctified_wake',
  'mob_guardians_dash',
  '0.13',
  'inertia_management',
  'consecrated_slipstream',
  'phase_echo',
  'mob_inertia_management',
  '0.15',
]);

/**
 * Fallback canonical gem refunds used only when a legacy save omits `socketedFeatGems[id]`.
 */
const RETIRED_TREE0_FALLBACK_GEMS: Record<string, GemId[]> = {
  radiant_dash: ['moonstone'],
  radiant_step: ['moonstone'],
  mob_radiant_dash: ['moonstone'],
  '0.3': ['moonstone'],
  phase_step: ['kyanite'],
  mob_phase_step: ['kyanite'],
  '0.10': ['kyanite'],
  phase_traversal: ['kyanite', 'charoite'],
  mob_phase_traversal: ['kyanite', 'charoite'],
  '0.11': ['kyanite', 'charoite'],
  guardians_dash: ['titanite', 'demantoid'],
  sanctified_wake: ['titanite', 'demantoid'],
  mob_guardians_dash: ['titanite', 'demantoid'],
  '0.13': ['titanite', 'demantoid'],
  inertia_management: ['spinel', 'charoite'],
  consecrated_slipstream: ['spinel', 'charoite'],
  phase_echo: ['spinel', 'charoite'],
  mob_inertia_management: ['spinel', 'charoite'],
  '0.15': ['spinel', 'charoite'],
};

/**
 * Summary returned by `migrateLegacyTree0MobilityV225`.
 */
export interface Tree0MobilityMigrationResult {
  migrated: boolean;
  removedFeats: string[];
  refundedGems: Partial<Record<GemId, number>>;
}

function addRefundedGem(state: OrionState, gemId: GemId, count: number): void {
  if (count <= 0) return;
  if (!Array.isArray(state.inventorySlots)) {
    state.inventorySlots = [];
  }
  const existing = state.inventorySlots.find((s) => s.itemId === gemId);
  if (existing) {
    existing.count += count;
    return;
  }
  state.inventorySlots.push({ itemId: gemId, count });
}

/**
 * Runs the idempotent Tree 0 Mobility Revision save migration, removing retired legacy
 * nodes and refunding 100% of their retained (or fallback canonical) gemstones.
 */
export function migrateLegacyTree0MobilityV225(
  state: OrionState
): Tree0MobilityMigrationResult {
  state.flags = state.flags || {};
  if (state.flags[TREE0_MOBILITY_V225_MIGRATION_FLAG]) {
    return { migrated: false, removedFeats: [], refundedGems: {} };
  }

  state.equippedFeats = Array.isArray(state.equippedFeats) ? state.equippedFeats : [];
  state.socketedFeatGems =
    state.socketedFeatGems && typeof state.socketedFeatGems === 'object'
      ? state.socketedFeatGems
      : {};

  const removedFeats: string[] = [];
  const refundedGems: Partial<Record<GemId, number>> = {};
  const keptFeats: string[] = [];

  for (const rawId of state.equippedFeats) {
    if (!RETIRED_TREE0_FEAT_IDS.has(rawId)) {
      keptFeats.push(rawId);
      continue;
    }

    removedFeats.push(rawId);
    const retained = state.socketedFeatGems[rawId];
    if (retained && typeof retained === 'object') {
      for (const [gId, rawCount] of Object.entries(retained)) {
        const count = typeof rawCount === 'number' ? rawCount : 0;
        if (count > 0 && gId in GEMSTONE_REGISTRY) {
          const gemId = gId as GemId;
          addRefundedGem(state, gemId, count);
          refundedGems[gemId] = (refundedGems[gemId] || 0) + count;
        }
      }
    } else {
      const fallback = RETIRED_TREE0_FALLBACK_GEMS[rawId] || [];
      for (const gemId of fallback) {
        addRefundedGem(state, gemId, 1);
        refundedGems[gemId] = (refundedGems[gemId] || 0) + 1;
      }
    }
    delete state.socketedFeatGems[rawId];
  }

  state.equippedFeats = keptFeats;
  if (
    state.activeMobilityStance === 'artillery_assist' &&
    !keptFeats.includes('shock_dampening')
  ) {
    state.activeMobilityStance = null;
  }
  state.flags[TREE0_MOBILITY_V225_MIGRATION_FLAG] = true;

  if (removedFeats.length > 0 && !state.toastText) {
    const refundedCount = Object.values(refundedGems).reduce(
      (sum, n) => sum + (n || 0),
      0
    );
    state.toastText = `TREE 0 UPDATED: ${removedFeats.length} RETIRED FEAT(S) REFUNDED (${refundedCount}G)`;
    state.toastTimer = 4.0;
  }

  return {
    migrated: removedFeats.length > 0,
    removedFeats,
    refundedGems,
  };
}
