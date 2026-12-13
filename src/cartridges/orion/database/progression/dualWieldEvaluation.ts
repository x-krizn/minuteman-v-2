/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Project Orion — Canonical Dual-Wield Loadout Evaluator (`Paired` / `Unpaired` / `Both`).
 *
 * Provides the single authoritative Rule P-09 evaluator determining whether a pilot's currently
 * deployed `slot1` + `slot2` weapons constitute:
 * - `'paired'`: two actively deployed hand weapons sharing the same canonical `functionalType`
 *   (e.g. two Katanas, two Bolt Casters, Custom + Magitech equivalent) OR a canonical twin
 *   Legendary pairing (`leg_yawarakai_te` Masamune + `leg_juuchi_yosamu` Muramasa).
 * - `'unpaired'`: two actively deployed hand weapons whose canonical `functionalType` differs
 *   (and are not a canonical twin Legendary pair — e.g. Arming Sword + Bolt Caster, Katana + Wakizashi).
 * - `'none'`: missing either hand weapon, Main Hand in 2H grip (hip-holstering Slot 2), or a
 *   Physical Shield / Energy Shield / Dorsal Launcher occupying Slot 1 or Slot 2.
 *
 * Wiring:
 * - `src/cartridges/orion/database/progression/index.ts` (Rule P-09 `doesPilotMeetFeatEquipmentRequirement` & re-export)
 * - `src/cartridges/orion/database/progression/martialDisciplines.ts` (`resolveActiveMartialDisciplineModifiers`)
 * - `src/cartridges/orion/systems/combat/projectileSystem.ts` & `skillExecution.ts` (live twin-link multipliers)
 * - `src/cartridges/orion/ui/satchel/FeatTierTreeView.tsx` & `FeatSubViews.tsx` (mode badges & live inspector)
 *
 * Removal:
 * - Delete this file and remove its imports from `database/progression/index.ts`,
 *   `martialDisciplines.ts`, `projectileSystem.ts`, `skillExecution.ts`, and satchel UI components.
 */

import { DualWieldRequirementMode, OrionState, WeaponDefinition } from '../../types';
import { parseEquipmentInstanceId } from '../equipment/mod_naming';
import {
  getWeaponDefinition,
  isAdvancedEnergyShieldEquipment,
  isLauncherEquipment,
  isPhysicalShieldEquipment,
  isTwoHandOnlyWeapon,
  resolveWeaponFunctionalType,
} from '../equipment/weapons';

/**
 * Live evaluated dual-wield state of a pilot's deployed `slot1` and `slot2` hands.
 */
export type DualWieldLoadoutMode = 'none' | 'paired' | 'unpaired';

/**
 * Detailed evaluation result returned by `evaluateDualWieldLoadoutState`.
 */
export interface DualWieldLoadoutEvaluation {
  /** True when both Slot 1 and Slot 2 hold actively deployed hand weapons (not hip-holstered, shields, or launchers). */
  isDualWielding: boolean;
  /** Classified dual-wield mode: `'paired'`, `'unpaired'`, or `'none'`. */
  mode: DualWieldLoadoutMode;
  /** Canonical functional weapon type of Slot 1 (when Slot 1 holds a valid hand weapon). */
  slot1FunctionalType: string | null;
  /** Canonical functional weapon type of Slot 2 (when Slot 2 holds a valid hand weapon). */
  slot2FunctionalType: string | null;
  /** True when Slot 1 and Slot 2 form a canonical twin Legendary pair (e.g. Masamune + Muramasa). */
  isCanonicalTwinPair: boolean;
  /** Human-readable explanation of the detected pairing or why dual-wielding is inactive. */
  reason: string;
}

/**
 * Result of checking a pilot's loadout against a feat's `DualWieldRequirementMode`.
 */
export interface DualWieldRequirementCheckResult {
  /** True when the pilot's active dual-wield loadout satisfies the required mode. */
  met: boolean;
  /** Full underlying dual-wield loadout evaluation. */
  evaluation: DualWieldLoadoutEvaluation;
  /** Human-readable Rule P-09 check summary. */
  reason: string;
}

/**
 * Canonical twin Legendary weapon pairings treated as `'paired'` dual-wielding regardless of
 * base weapon ID differences (order-insensitive across `slot1` and `slot2`).
 */
export const CANONICAL_TWIN_LEGENDARY_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['leg_yawarakai_te', 'leg_juuchi_yosamu'],
];

/**
 * Returns true if the two base weapon IDs form a canonical twin Legendary pair (order-insensitive).
 */
export function isCanonicalTwinLegendaryPair(
  slot1Id?: string | null,
  slot2Id?: string | null
): boolean {
  if (!slot1Id || !slot2Id) return false;
  const base1 = parseEquipmentInstanceId(slot1Id).baseId;
  const base2 = parseEquipmentInstanceId(slot2Id).baseId;
  return CANONICAL_TWIN_LEGENDARY_PAIRS.some(
    ([a, b]) => (base1 === a && base2 === b) || (base1 === b && base2 === a)
  );
}

/**
 * Returns true if a weapon definition qualifies as a hand-held dual-wielding weapon.
 * Strictly excludes Physical Shields, Advanced Energy Shields, and Dorsal Launchers/Carriers.
 */
export function isDualWieldEligibleHandWeapon(def?: WeaponDefinition | null): boolean {
  if (!def) return false;
  if (isPhysicalShieldEquipment(def)) return false;
  if (isAdvancedEnergyShieldEquipment(def)) return false;
  if (isLauncherEquipment(def)) return false;
  if (def.category === 'Shields' || def.equipmentRole === 'shield') return false;
  return true;
}

/**
 * Evaluates whether the pilot's currently equipped `slot1` + `slot2` loadout is actively
 * dual-wielding hand weapons and classifies it as `'paired'`, `'unpaired'`, or `'none'`.
 *
 * Rules enforced:
 * 1. Both `slot1` and `slot2` must hold valid hand weapons (Physical Shields, Advanced Energy
 *    Shields, and Dorsal Launchers/Carriers are strictly excluded).
 * 2. Both hands must be actively deployed (`mainGrip !== '2h'`, neither hand locked to 2H-only
 *    without a valid bypass such as `MD-2.4 Single-Arm Gyro-Torque Mastery`).
 * 3. Identical canonical `functionalType` OR a canonical twin Legendary pairing resolves to
 *    `'paired'`; distinct canonical `functionalType` resolves to `'unpaired'`.
 */
export function evaluateDualWieldLoadoutState(
  state?: OrionState
): DualWieldLoadoutEvaluation {
  const eq = state?.equipmentSlots;
  const slot1Raw = eq?.slot1 || state?.equippedWeapons?.[0] || null;
  const slot2Raw = eq?.slot2 || null;

  if (!slot1Raw || !slot2Raw) {
    return {
      isDualWielding: false,
      mode: 'none',
      slot1FunctionalType: null,
      slot2FunctionalType: null,
      isCanonicalTwinPair: false,
      reason: 'Not Dual-Wielding (Requires hand weapons in both Slot 1 and Slot 2)',
    };
  }

  const w1 = getWeaponDefinition(slot1Raw);
  const w2 = getWeaponDefinition(slot2Raw);

  if (!w1 || !w2) {
    return {
      isDualWielding: false,
      mode: 'none',
      slot1FunctionalType: null,
      slot2FunctionalType: null,
      isCanonicalTwinPair: false,
      reason: 'Not Dual-Wielding (Slot 1 or Slot 2 weapon definition unresolved)',
    };
  }

  if (!isDualWieldEligibleHandWeapon(w1)) {
    return {
      isDualWielding: false,
      mode: 'none',
      slot1FunctionalType: null,
      slot2FunctionalType: null,
      isCanonicalTwinPair: false,
      reason: `Not Dual-Wielding (Slot 1 ${w1.name} is a Shield or Dorsal Launcher, not a hand weapon)`,
    };
  }

  if (!isDualWieldEligibleHandWeapon(w2)) {
    return {
      isDualWielding: false,
      mode: 'none',
      slot1FunctionalType: null,
      slot2FunctionalType: null,
      isCanonicalTwinPair: false,
      reason: `Not Dual-Wielding (Slot 2 ${w2.name} is a Shield or Dorsal Launcher; hand weapons only)`,
    };
  }

  const fn1 = resolveWeaponFunctionalType(w1.id, w1.category || 'Blades: Straight', w1.weaponClass, w1.name);
  const fn2 = resolveWeaponFunctionalType(w2.id, w2.category || 'Blades: Straight', w2.weaponClass, w2.name);

  if (w1.legendarySpec?.strictTwoHandedNoOffhand || w2.legendarySpec?.strictTwoHandedNoOffhand) {
    return {
      isDualWielding: false,
      mode: 'none',
      slot1FunctionalType: fn1,
      slot2FunctionalType: fn2,
      isCanonicalTwinPair: false,
      reason: 'Not Dual-Wielding (Strict Two-Handed Legendary locks off-hand deployment)',
    };
  }

  if (isTwoHandOnlyWeapon(w1, state)) {
    return {
      isDualWielding: false,
      mode: 'none',
      slot1FunctionalType: fn1,
      slot2FunctionalType: fn2,
      isCanonicalTwinPair: false,
      reason: `Not Dual-Wielding (Slot 1 ${fn1} requires 2H grip; Slot 2 is hip-holstered)`,
    };
  }

  if (isTwoHandOnlyWeapon(w2, state)) {
    return {
      isDualWielding: false,
      mode: 'none',
      slot1FunctionalType: fn1,
      slot2FunctionalType: fn2,
      isCanonicalTwinPair: false,
      reason: `Not Dual-Wielding (Slot 2 ${fn2} requires 2H grip and cannot deploy off-hand)`,
    };
  }

  if (eq?.mainGrip === '2h') {
    return {
      isDualWielding: false,
      mode: 'none',
      slot1FunctionalType: fn1,
      slot2FunctionalType: fn2,
      isCanonicalTwinPair: false,
      reason: 'Not Dual-Wielding (Main Hand is in 2H grip; switch to 1H grip to deploy Slot 2)',
    };
  }

  const isTwinPair = isCanonicalTwinLegendaryPair(slot1Raw, slot2Raw);
  if (isTwinPair || fn1 === fn2) {
    const pairDetail = isTwinPair
      ? `Canonical Twin Legendaries (${w1.name} + ${w2.name})`
      : `${fn1} + ${fn2}`;
    return {
      isDualWielding: true,
      mode: 'paired',
      slot1FunctionalType: fn1,
      slot2FunctionalType: fn2,
      isCanonicalTwinPair: isTwinPair,
      reason: `Paired Dual-Wielding (${pairDetail})`,
    };
  }

  return {
    isDualWielding: true,
    mode: 'unpaired',
    slot1FunctionalType: fn1,
    slot2FunctionalType: fn2,
    isCanonicalTwinPair: false,
    reason: `Unpaired Dual-Wielding (${fn1} + ${fn2})`,
  };
}

/**
 * Evaluates whether a pilot's loadout satisfies a feat's `DualWieldRequirementMode`
 * (`'paired'`, `'unpaired'`, or `'both'`).
 */
export function doesLoadoutMeetDualWieldRequirement(
  state: OrionState | undefined,
  required: DualWieldRequirementMode
): DualWieldRequirementCheckResult {
  const evaluation = evaluateDualWieldLoadoutState(state);

  if (required === 'paired') {
    if (evaluation.mode === 'paired') {
      return { met: true, evaluation, reason: evaluation.reason };
    }
    return {
      met: false,
      evaluation,
      reason:
        evaluation.mode === 'unpaired'
          ? `Requires Paired Dual-Wield (matching weapon type in Slot 1 + Slot 2); currently ${evaluation.reason}`
          : `Requires Paired Dual-Wield (matching 1H hand weapon type in Slot 1 + Slot 2) — ${evaluation.reason}`,
    };
  }

  if (required === 'unpaired') {
    if (evaluation.mode === 'unpaired') {
      return { met: true, evaluation, reason: evaluation.reason };
    }
    return {
      met: false,
      evaluation,
      reason:
        evaluation.mode === 'paired'
          ? `Requires Unpaired Dual-Wield (two different hand weapon types); currently ${evaluation.reason}`
          : `Requires Unpaired Dual-Wield (two different 1H hand weapon types in Slot 1 + Slot 2) — ${evaluation.reason}`,
    };
  }

  // required === 'both'
  if (evaluation.isDualWielding) {
    return { met: true, evaluation, reason: evaluation.reason };
  }
  return {
    met: false,
    evaluation,
    reason: `Requires Dual-Wield (Paired or Unpaired hand weapons in Slot 1 + Slot 2) — ${evaluation.reason}`,
  };
}

/**
 * Formats a canonical human-readable label for a feat's `DualWieldRequirementMode`.
 */
export function formatDualWieldRequirementLabel(
  mode: DualWieldRequirementMode,
  compact = false
): string {
  if (mode === 'paired') {
    return compact ? 'Paired DW' : 'Paired Dual-Wield';
  }
  if (mode === 'unpaired') {
    return compact ? 'Unpaired DW' : 'Unpaired Dual-Wield';
  }
  return compact ? 'Paired / Unpaired DW' : 'Dual-Wield (Paired or Unpaired)';
}
