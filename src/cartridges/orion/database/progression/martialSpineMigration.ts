/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Project Orion — v2.2.0 Legacy Martial Spine & Codex Save Migration
 *
 * Performs a one-time, idempotent migration on pre-`v2.2.0` pilot saves that still hold retired
 * Bucket A melee/guard feats (`M-01..M-15`) or pre-`v2.2.0` Bucket B Specialist Codices
 * (`S-01..S-18`) without their new Tier I–III Martial Discipline prerequisites.
 * All removed feats refund 100% of their retained gems back into `state.inventorySlots`
 * while leaving Trees 0–5, `Knight's Oath`, and native equipment untouched.
 *
 * Wiring:
 * - Re-exported via `src/cartridges/orion/database/progression/index.ts`.
 * - Invoked once per loaded save in `src/cartridges/orion/systems/playerSystem.ts`
 *   (`applySerializedSaveDataToState`), and flagged on newly created pilots in
 *   `createInitialOrionState`.
 *
 * Removal:
 * - Delete this file, remove its re-export from `database/progression/index.ts`, and remove
 *   the single call in `systems/playerSystem.ts`.
 */

import type { GemId, OrionState } from '../../types';
import { GEMSTONE_REGISTRY } from '../items/gemstones';
import { CANONICAL_FRAME_FEAT_CATALOG, normalizeCanonicalFeatId } from './canonical_feats';
import { LEGACY_BUCKET_A_FEAT_IDS } from './martialDisciplines';
import { LEGACY_SPECIALIST_FEAT_ID_MAP, SPECIALIST_STANCE_BY_FEAT_ID } from './specialistStances';

/**
 * Persistent boolean flag stored on `state.flags` once the one-time `v2.2.0` martial spine
 * respec and gem refund has run for a pilot save.
 */
export const V220_MARTIAL_SPINE_MIGRATION_FLAG = 'martial_spine_v220_migrated';

/**
 * Summary returned by `migrateLegacyMartialLoadoutV220`.
 */
export interface MartialSpineMigrationResult {
  migrated: boolean;
  removedFeats: string[];
  refundedGems: Partial<Record<GemId, number>>;
}

function addRefundedGemToInventory(state: OrionState, gemId: GemId, count: number): void {
  if (count <= 0) return;
  if (!Array.isArray(state.inventorySlots)) {
    state.inventorySlots = [];
  }
  const existing = state.inventorySlots.find((slot) => slot.itemId === gemId);
  if (existing) {
    existing.count += count;
    return;
  }
  state.inventorySlots.push({ itemId: gemId, count });
}

function isLegacyBucketAOrPreV220SpecialistFeat(rawFeatId: string): boolean {
  if (!rawFeatId) return false;
  if (LEGACY_BUCKET_A_FEAT_IDS.has(rawFeatId)) return true;
  if (rawFeatId in LEGACY_SPECIALIST_FEAT_ID_MAP) return true;
  if (rawFeatId in SPECIALIST_STANCE_BY_FEAT_ID) return true;
  const normalized = normalizeCanonicalFeatId(rawFeatId);
  if (normalized in SPECIALIST_STANCE_BY_FEAT_ID) return true;
  return false;
}

/**
 * One-time idempotent `v2.2.0` save migration: resets retired Bucket A (`M-01..M-15`) and
 * pre-`v2.2.0` standalone Specialist Codex (`S-01..S-18`) feats while refunding 100% of their
 * retained gems back into `state.inventorySlots`.
 *
 * Mutates `state: OrionState`.
 */
export function migrateLegacyMartialLoadoutV220(
  state: OrionState
): MartialSpineMigrationResult {
  state.flags = state.flags || {};
  if (state.flags[V220_MARTIAL_SPINE_MIGRATION_FLAG]) {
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
    if (!isLegacyBucketAOrPreV220SpecialistFeat(rawId)) {
      keptFeats.push(rawId);
      continue;
    }

    removedFeats.push(rawId);
    const normalized = normalizeCanonicalFeatId(rawId);
    const retained =
      state.socketedFeatGems[rawId] || state.socketedFeatGems[normalized];

    if (retained && typeof retained === 'object') {
      for (const [gId, rawCount] of Object.entries(retained)) {
        const count = typeof rawCount === 'number' ? rawCount : 0;
        if (count > 0 && gId in GEMSTONE_REGISTRY) {
          const gemId = gId as GemId;
          addRefundedGemToInventory(state, gemId, count);
          refundedGems[gemId] = (refundedGems[gemId] || 0) + count;
        }
      }
    } else {
      // Fallback refund using canonical feat gem cost if save lacked socketedFeatGems record
      const canonicalFeat = CANONICAL_FRAME_FEAT_CATALOG.find(
        (f) => f.id === rawId || f.id === normalized
      );
      if (canonicalFeat && !canonicalFeat.isBespokeOverride) {
        for (const req of canonicalFeat.gemSockets) {
          addRefundedGemToInventory(state, req.gemId, req.count);
          refundedGems[req.gemId] = (refundedGems[req.gemId] || 0) + req.count;
        }
      }
    }

    delete state.socketedFeatGems[rawId];
    delete state.socketedFeatGems[normalized];
  }

  // Also clear any orphaned legacy socketedFeatGems records not listed in equippedFeats
  for (const rawKey of Object.keys(state.socketedFeatGems)) {
    if (!isLegacyBucketAOrPreV220SpecialistFeat(rawKey)) continue;
    const retained = state.socketedFeatGems[rawKey];
    if (retained && typeof retained === 'object') {
      for (const [gId, rawCount] of Object.entries(retained)) {
        const count = typeof rawCount === 'number' ? rawCount : 0;
        if (count > 0 && gId in GEMSTONE_REGISTRY) {
          const gemId = gId as GemId;
          addRefundedGemToInventory(state, gemId, count);
          refundedGems[gemId] = (refundedGems[gemId] || 0) + count;
        }
      }
    }
    delete state.socketedFeatGems[rawKey];
  }

  state.equippedFeats = keptFeats;

  if (
    state.equipmentSlots?.selectedSpecialistStanceId &&
    !keptFeats.includes(state.equipmentSlots.selectedSpecialistStanceId)
  ) {
    state.equipmentSlots.selectedSpecialistStanceId = undefined;
  }

  state.flags[V220_MARTIAL_SPINE_MIGRATION_FLAG] = true;

  if (removedFeats.length > 0) {
    const totalGems = Object.values(refundedGems).reduce(
      (sum, c) => sum + (typeof c === 'number' ? c : 0),
      0
    );
    state.toastText = `v2.2.0 MARTIAL SPINE RESET: ${removedFeats.length} LEGACY FEAT${removedFeats.length === 1 ? '' : 'S'} CLEARED · ${totalGems} GEM${totalGems === 1 ? '' : 'S'} REFUNDED`;
    state.toastTimer = 6.0;
  }

  return {
    migrated: removedFeats.length > 0,
    removedFeats,
    refundedGems,
  };
}
