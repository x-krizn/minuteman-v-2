/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OrionState, WeaponDefinition } from '../../types';
import {
  getWeaponDefinition,
  isLauncherEquipment,
  isPhysicalShieldEquipment,
  isTwoHandOnlyWeapon,
  resolveWeaponFunctionalType,
} from '../equipment/weapons';

/**
 * Equipment hardpoint slot key participating in Native Equipment Interactions (`v2.1.6`).
 */
export type NativeEquipmentSlotKey = 'slot1' | 'slot2' | 'slot3';

/**
 * Consumer weapon/shield hardpoint slot key resolved independently by the Native Equipment Interactions engine (`v2.1.6`).
 */
export type NativeConsumerSlotKey = 'slot1' | 'slot2';

/**
 * Logistics-only ergonomic payload granted by a matched native equipment pairing (`v2.1.6`).
 * Strictly excludes flat damage (`BCU`) multipliers, moveset overrides, and automatic extra-salvo procs.
 */
export interface NativeInteractionPayload {
  /** Canonical provider key (`Quiver`, `Yebira`, `Bandolier`, `Wakizashi`, `Physical Shield`, etc.). */
  providerKey: string;
  /** Cooldown multiplier applied to Action 3 (`[Y]` Tap) before `Rule P-08` `[0.70, 1.30]` clamping. */
  action3CooldownMult: number;
  /** Cooldown multiplier applied to Action 4 (`[Y]` Hold non-block/recovery) before `Rule P-08` clamping. */
  action4CooldownMult: number;
  /** Cooldown multiplier applied to Action 5 (`[R]` Tap) before `Rule P-08` clamping. */
  action5CooldownMult: number;
  /** Additive bonus charges applied to Action 3 (`[Y]` Tap) volley/throw/burst/ordnance skills. */
  action3BonusCharges: number;
  /** Additive bonus charges applied to Action 5 (`[R]` Tap) volley/throw/ordnance skills. */
  action5BonusCharges: number;
  /** Tactical reload / vent duration multiplier (`0.90` = `-10%` reload/vent time). */
  reloadTimeMult: number;
  /** Bow `[X]` hold draw & recovery time multiplier (`0.90` = `-10%` draw/recovery time). */
  bowDrawTimeMult: number;
  /** Weapon swap & post-finisher recovery cooldown multiplier (`0.90` = `-10%`). */
  swapRecoveryMult: number;
  /** Guard-raise, shield-bash, and clinch/grapple recovery cooldown multiplier (`0.90` = `-10%`). */
  guardRecoveryMult: number;
  /** Compact player-facing summary tag shown in `Satchel → LOADOUT → SLOTS` Ergonomic Link badges. */
  summaryTag: string;
}

/**
 * Canonical entry in `NATIVE_AFFINITY_MATRIX` mapping a provider `functionalType` to its qualifying consumer `functionalType`s.
 */
export interface NativeAffinityRule {
  /** Provider `functionalType` key (e.g. `'Quiver'`, `'Bandolier'`, `'Wakizashi'`, `'Buckler'`). */
  providerFunctionalType: string;
  /** Display label rendered inside Loadout Ergonomic Link badges (e.g. `'QUIVER'`, `'PHYSICAL SHIELD'`). */
  displayName: string;
  /** Qualifying consumer `functionalType` strings across Custom (`72`), Magitech (`37`), and Legendary (`6`) weapons. */
  consumerFunctionalTypes: readonly string[];
  /** Logistics-only ergonomic payload granted when paired. */
  payload: NativeInteractionPayload;
}

/**
 * Resolved native interaction state for a single consumer hardpoint (`slot1` or `slot2`).
 */
export interface ResolvedSlotNativeInteraction {
  consumerSlot: NativeConsumerSlotKey;
  consumerWeaponId: string | null;
  consumerFunctionalType: string | null;
  deployed: boolean;
  /** True when `slot2` is hip-holstered under a 2H `slot1` weapon and would otherwise link to a deployed provider. */
  suspendedByHolster: boolean;
  active: boolean;
  providerSlot: NativeEquipmentSlotKey | null;
  providerWeaponId: string | null;
  providerLabel: string | null;
  /** Non-null when two competing deployed providers matched the same consumer and one yielded to `[L]` dorsal state. */
  suppressedProviderSlot: NativeEquipmentSlotKey | null;
  suppressedProviderLabel: string | null;
  payload: NativeInteractionPayload;
  /** Subtle Loadout Ergonomic Link badge text (e.g. `'LINKED: SHEAF (+1 CHARGE, -10% CD)'`), or `null` when inactive. */
  badgeLabel: string | null;
}

/**
 * Full per-slot Native Equipment Interactions evaluation snapshot for a pilot's current loadout (`v2.1.6`).
 */
export interface ResolvedNativeEquipmentInteractions {
  activeDorsalSlot: 'slot2' | 'slot3';
  deployedSlots: Record<NativeEquipmentSlotKey, boolean>;
  slot1: ResolvedSlotNativeInteraction;
  slot2: ResolvedSlotNativeInteraction;
}

/**
 * Neutral no-op native interaction payload used when a slot has no active ergonomic link.
 */
export const NEUTRAL_NATIVE_INTERACTION_PAYLOAD: NativeInteractionPayload = {
  providerKey: 'None',
  action3CooldownMult: 1.0,
  action4CooldownMult: 1.0,
  action5CooldownMult: 1.0,
  action3BonusCharges: 0,
  action5BonusCharges: 0,
  reloadTimeMult: 1.0,
  bowDrawTimeMult: 1.0,
  swapRecoveryMult: 1.0,
  guardRecoveryMult: 1.0,
  summaryTag: '',
};

const ALL_BOW_TYPES = [
  'Self Bow',
  'Short Bow',
  'Flat Bow',
  'Recurve Bow',
  'Reflex Bow',
  'Composite Bow',
  'Long Bow',
  'Compound Bow',
  'Great Bow',
] as const;

const COMPANION_BLADE_CONSUMERS = [
  'Katana',
  'Odachi',
  'Spatha',
  'Arming Sword',
  'Bastard Sword',
  'Khopesh',
  'Shotel',
  'Kilij',
  'Dao',
] as const;

const PHYSICAL_SHIELD_CONSUMERS = [
  'Short Spear',
  'Winged Spear',
  'Partisan',
  'Spatha',
  'Arming Sword',
  'Bastard Sword',
  'Mace',
  'Hammer',
  'Cudgel',
  'Battle Axe',
  'Tomahawk',
  'Parashu',
] as const;

const COMPANION_BLADE_PAYLOAD: NativeInteractionPayload = {
  providerKey: 'Companion Blade',
  action3CooldownMult: 1.0,
  action4CooldownMult: 1.0,
  action5CooldownMult: 0.9,
  action3BonusCharges: 0,
  action5BonusCharges: 0,
  reloadTimeMult: 1.0,
  bowDrawTimeMult: 1.0,
  swapRecoveryMult: 0.9,
  guardRecoveryMult: 1.0,
  summaryTag: '-10% SWAP & RECOVERY',
};

const PHYSICAL_SHIELD_PAYLOAD: NativeInteractionPayload = {
  providerKey: 'Physical Shield',
  action3CooldownMult: 0.9,
  action4CooldownMult: 0.9,
  action5CooldownMult: 1.0,
  action3BonusCharges: 0,
  action5BonusCharges: 0,
  reloadTimeMult: 1.0,
  bowDrawTimeMult: 1.0,
  swapRecoveryMult: 1.0,
  guardRecoveryMult: 0.9,
  summaryTag: '-10% GUARD & BASH CD',
};

/**
 * Canonical `v2.1.6` Native Affinity Matrix across all 8 Weapon Classes (`src/cartridges/orion/docs/EQUIPMENT_AND_FEATS.md` §1).
 * Keyed by provider `functionalType`; includes all 9 Launchers (`Carriers & Munitions`), 1H Companion Blades
 * (`Wakizashi`, `Cinquedea`), and all Class III Physical Shields (`Buckler`, `Heater`, `Norman`, `Scutum`, `Tower`, `Aegis`).
 */
export const NATIVE_AFFINITY_MATRIX: Record<string, NativeAffinityRule> = {
  Quiver: {
    providerFunctionalType: 'Quiver',
    displayName: 'QUIVER',
    consumerFunctionalTypes: ALL_BOW_TYPES,
    payload: {
      providerKey: 'Quiver',
      action3CooldownMult: 0.9,
      action4CooldownMult: 1.0,
      action5CooldownMult: 0.9,
      action3BonusCharges: 1,
      action5BonusCharges: 1,
      reloadTimeMult: 1.0,
      bowDrawTimeMult: 1.0,
      swapRecoveryMult: 1.0,
      guardRecoveryMult: 1.0,
      summaryTag: '+1 CHARGE, -10% CD',
    },
  },
  Yebira: {
    providerFunctionalType: 'Yebira',
    displayName: 'YEBIRA',
    consumerFunctionalTypes: ALL_BOW_TYPES,
    payload: {
      providerKey: 'Yebira',
      action3CooldownMult: 0.92,
      action4CooldownMult: 1.0,
      action5CooldownMult: 0.92,
      action3BonusCharges: 0,
      action5BonusCharges: 0,
      reloadTimeMult: 1.0,
      bowDrawTimeMult: 0.9,
      swapRecoveryMult: 1.0,
      guardRecoveryMult: 1.0,
      summaryTag: '-10% DRAW, -8% CD',
    },
  },
  Sheaf: {
    providerFunctionalType: 'Sheaf',
    displayName: 'SHEAF',
    consumerFunctionalTypes: ['Javelin', 'Long Bow', 'Great Bow', 'Flat Bow', 'Self Bow'],
    payload: {
      providerKey: 'Sheaf',
      action3CooldownMult: 0.9,
      action4CooldownMult: 1.0,
      action5CooldownMult: 0.9,
      action3BonusCharges: 1,
      action5BonusCharges: 1,
      reloadTimeMult: 1.0,
      bowDrawTimeMult: 1.0,
      swapRecoveryMult: 1.0,
      guardRecoveryMult: 1.0,
      summaryTag: '+1 CHARGE, -10% CD',
    },
  },
  Bandolier: {
    providerFunctionalType: 'Bandolier',
    displayName: 'BANDOLIER',
    consumerFunctionalTypes: ['Bolt Caster', 'Pulse Caster', 'Arc Caster', 'Blast Caster'],
    payload: {
      providerKey: 'Bandolier',
      action3CooldownMult: 1.0,
      action4CooldownMult: 1.0,
      action5CooldownMult: 1.0,
      action3BonusCharges: 1,
      action5BonusCharges: 0,
      reloadTimeMult: 0.9,
      bowDrawTimeMult: 1.0,
      swapRecoveryMult: 1.0,
      guardRecoveryMult: 1.0,
      summaryTag: '-10% RELOAD, +1 A3 CHARGE',
    },
  },
  Battery: {
    providerFunctionalType: 'Battery',
    displayName: 'BATTERY',
    consumerFunctionalTypes: [
      'Beam Caster',
      'Wave Caster',
      'Nova Caster',
      'Meteoric Caster',
      'Stellar Caster',
    ],
    payload: {
      providerKey: 'Battery',
      action3CooldownMult: 0.9,
      action4CooldownMult: 1.0,
      action5CooldownMult: 0.9,
      action3BonusCharges: 0,
      action5BonusCharges: 0,
      reloadTimeMult: 1.0,
      bowDrawTimeMult: 1.0,
      swapRecoveryMult: 1.0,
      guardRecoveryMult: 1.0,
      summaryTag: '-10% CASTER CD',
    },
  },
  Rack: {
    providerFunctionalType: 'Rack',
    displayName: 'RACK',
    consumerFunctionalTypes: ['Blast Caster', 'Nova Caster', 'Meteoric Caster', 'Stellar Caster'],
    payload: {
      providerKey: 'Rack',
      action3CooldownMult: 1.0,
      action4CooldownMult: 1.0,
      action5CooldownMult: 1.0,
      action3BonusCharges: 1,
      action5BonusCharges: 1,
      reloadTimeMult: 1.0,
      bowDrawTimeMult: 1.0,
      swapRecoveryMult: 1.0,
      guardRecoveryMult: 1.0,
      summaryTag: '+1 ORDNANCE CHARGE',
    },
  },
  Pangao: {
    providerFunctionalType: 'Pangao',
    displayName: 'PANGAO',
    consumerFunctionalTypes: ['Blast Caster', 'Meteoric Caster', 'Tomahawk'],
    payload: {
      providerKey: 'Pangao',
      action3CooldownMult: 0.9,
      action4CooldownMult: 1.0,
      action5CooldownMult: 0.9,
      action3BonusCharges: 0,
      action5BonusCharges: 0,
      reloadTimeMult: 1.0,
      bowDrawTimeMult: 1.0,
      swapRecoveryMult: 1.0,
      guardRecoveryMult: 1.0,
      summaryTag: '-10% EXPLOSIVE CD',
    },
  },
  Plumbata: {
    providerFunctionalType: 'Plumbata',
    displayName: 'PLUMBATA',
    consumerFunctionalTypes: ['Short Spear', 'Winged Spear', 'Spatha', 'Arming Sword'],
    payload: {
      providerKey: 'Plumbata',
      action3CooldownMult: 0.9,
      action4CooldownMult: 1.0,
      action5CooldownMult: 0.9,
      action3BonusCharges: 0,
      action5BonusCharges: 0,
      reloadTimeMult: 1.0,
      bowDrawTimeMult: 1.0,
      swapRecoveryMult: 1.0,
      guardRecoveryMult: 1.0,
      summaryTag: '-10% SKIRMISH CD',
    },
  },
  Kaad: {
    providerFunctionalType: 'Kaad',
    displayName: 'KAAD',
    consumerFunctionalTypes: [
      'Khopesh',
      'Shotel',
      'Falchion',
      'Messer',
      'Cudgel',
      'Mace',
      'Tomahawk',
      'Parashu',
    ],
    payload: {
      providerKey: 'Kaad',
      action3CooldownMult: 0.9,
      action4CooldownMult: 0.9,
      action5CooldownMult: 1.0,
      action3BonusCharges: 0,
      action5BonusCharges: 0,
      reloadTimeMult: 1.0,
      bowDrawTimeMult: 1.0,
      swapRecoveryMult: 1.0,
      guardRecoveryMult: 0.9,
      summaryTag: '-10% CLINCH RECOVERY',
    },
  },
  Wakizashi: {
    providerFunctionalType: 'Wakizashi',
    displayName: 'WAKIZASHI',
    consumerFunctionalTypes: COMPANION_BLADE_CONSUMERS,
    payload: { ...COMPANION_BLADE_PAYLOAD, providerKey: 'Wakizashi' },
  },
  Cinquedea: {
    providerFunctionalType: 'Cinquedea',
    displayName: 'CINQUEDEA',
    consumerFunctionalTypes: COMPANION_BLADE_CONSUMERS,
    payload: { ...COMPANION_BLADE_PAYLOAD, providerKey: 'Cinquedea' },
  },
  Buckler: {
    providerFunctionalType: 'Buckler',
    displayName: 'BUCKLER',
    consumerFunctionalTypes: PHYSICAL_SHIELD_CONSUMERS,
    payload: { ...PHYSICAL_SHIELD_PAYLOAD, providerKey: 'Buckler' },
  },
  Heater: {
    providerFunctionalType: 'Heater',
    displayName: 'HEATER',
    consumerFunctionalTypes: PHYSICAL_SHIELD_CONSUMERS,
    payload: { ...PHYSICAL_SHIELD_PAYLOAD, providerKey: 'Heater' },
  },
  Norman: {
    providerFunctionalType: 'Norman',
    displayName: 'NORMAN',
    consumerFunctionalTypes: PHYSICAL_SHIELD_CONSUMERS,
    payload: { ...PHYSICAL_SHIELD_PAYLOAD, providerKey: 'Norman' },
  },
  Scutum: {
    providerFunctionalType: 'Scutum',
    displayName: 'SCUTUM',
    consumerFunctionalTypes: PHYSICAL_SHIELD_CONSUMERS,
    payload: { ...PHYSICAL_SHIELD_PAYLOAD, providerKey: 'Scutum' },
  },
  Tower: {
    providerFunctionalType: 'Tower',
    displayName: 'TOWER',
    consumerFunctionalTypes: PHYSICAL_SHIELD_CONSUMERS,
    payload: { ...PHYSICAL_SHIELD_PAYLOAD, providerKey: 'Tower' },
  },
  Aegis: {
    providerFunctionalType: 'Aegis',
    displayName: 'AEGIS',
    consumerFunctionalTypes: PHYSICAL_SHIELD_CONSUMERS,
    payload: { ...PHYSICAL_SHIELD_PAYLOAD, providerKey: 'Aegis' },
  },
};

function resolveSlotFunctionalType(def: WeaponDefinition | undefined): string | null {
  if (!def) return null;
  if (isPhysicalShieldEquipment(def) && (def.id === 'leg_aegis' || def.name === 'Aegis')) {
    return 'Aegis';
  }
  return resolveWeaponFunctionalType(
    def.id,
    def.category || 'Blades: Straight',
    def.weaponClass,
    def.name
  );
}

function resolveProviderRuleForWeapon(def: WeaponDefinition | undefined): NativeAffinityRule | null {
  if (!def) return null;
  const ft = resolveSlotFunctionalType(def);
  if (ft && NATIVE_AFFINITY_MATRIX[ft]) {
    return NATIVE_AFFINITY_MATRIX[ft];
  }
  if (isPhysicalShieldEquipment(def)) {
    return NATIVE_AFFINITY_MATRIX.Scutum;
  }
  return null;
}

function resolveEffectiveGripForDeployment(state: OrionState): '1h' | '2h' {
  const slot1 = state.equipmentSlots?.slot1 || state.equippedWeapons?.[0] || null;
  if (!slot1) return '1h';
  if (isLauncherEquipment(slot1)) return '1h';
  if (isTwoHandOnlyWeapon(slot1, state)) return '2h';
  const slot2 = state.equipmentSlots?.slot2 || null;
  if (!slot2) return '2h';
  return state.equipmentSlots?.mainGrip === '2h' ? '2h' : '1h';
}

/**
 * Evaluates the `v2.1.6` Deployment Gate (`src/cartridges/orion/docs/EQUIPMENT_AND_FEATS.md` §1):
 * - `slot1` (`MAIN HAND [R]`): deployed whenever an item is equipped (including launchers).
 * - `slot2` (`SIDE HAND [L]`): deployed whenever an item is equipped AND (`slot2` is a Launcher,
 *   which always renders dorsally and is never hip-holstered, OR `slot1` is empty, holds a Launcher,
 *   or is wielded in `1H` grip).
 * - `slot3` (`AUXILIARY [BACK]`): deployed whenever an item is equipped.
 */
export function isEquipmentSlotDeployed(
  state: OrionState,
  slot: NativeEquipmentSlotKey
): boolean {
  const eq = state.equipmentSlots;
  const slot1Id = eq?.slot1 || state.equippedWeapons?.[0] || null;
  const slot2Id = eq?.slot2 || null;
  const slot3Id = eq?.slot3 || null;

  if (slot === 'slot1') {
    return Boolean(slot1Id && getWeaponDefinition(slot1Id));
  }
  if (slot === 'slot3') {
    return Boolean(slot3Id && getWeaponDefinition(slot3Id));
  }
  // slot === 'slot2'
  if (!slot2Id) return false;
  const w2 = getWeaponDefinition(slot2Id);
  if (!w2) return false;
  if (isLauncherEquipment(w2)) return true;
  if (!slot1Id || isLauncherEquipment(slot1Id)) return true;
  return resolveEffectiveGripForDeployment(state) === '1h';
}

/**
 * Independently resolves `v2.1.6` Native Equipment Interactions for `slot1` and `slot2`
 * against all deployed provider slots (`slot1`, `slot2`, `slot3`) with `[L]` dorsal tie-breaking
 * (`src/cartridges/orion/docs/EQUIPMENT_AND_FEATS.md` §1). Pure function; does not mutate `state`.
 */
export function resolveNativeEquipmentInteractions(
  state: OrionState
): ResolvedNativeEquipmentInteractions {
  const eq = state.equipmentSlots;
  const slotIds: Record<NativeEquipmentSlotKey, string | null> = {
    slot1: eq?.slot1 || state.equippedWeapons?.[0] || null,
    slot2: eq?.slot2 || null,
    slot3: eq?.slot3 || null,
  };
  const slotDefs: Record<NativeEquipmentSlotKey, WeaponDefinition | undefined> = {
    slot1: slotIds.slot1 ? getWeaponDefinition(slotIds.slot1) : undefined,
    slot2: slotIds.slot2 ? getWeaponDefinition(slotIds.slot2) : undefined,
    slot3: slotIds.slot3 ? getWeaponDefinition(slotIds.slot3) : undefined,
  };

  const deployedSlots: Record<NativeEquipmentSlotKey, boolean> = {
    slot1: isEquipmentSlotDeployed(state, 'slot1'),
    slot2: isEquipmentSlotDeployed(state, 'slot2'),
    slot3: isEquipmentSlotDeployed(state, 'slot3'),
  };

  const activeDorsalSlot: 'slot2' | 'slot3' = eq?.auxActive ? 'slot3' : 'slot2';
  const allSlots: readonly NativeEquipmentSlotKey[] = ['slot1', 'slot2', 'slot3'];

  const resolveForConsumer = (
    consumerSlot: NativeConsumerSlotKey
  ): ResolvedSlotNativeInteraction => {
    const consumerId = slotIds[consumerSlot];
    const consumerDef = slotDefs[consumerSlot];
    const consumerFt = resolveSlotFunctionalType(consumerDef);
    const deployed = deployedSlots[consumerSlot];

    const emptyResult = (suspendedByHolster: boolean): ResolvedSlotNativeInteraction => ({
      consumerSlot,
      consumerWeaponId: consumerId,
      consumerFunctionalType: consumerFt,
      deployed,
      suspendedByHolster,
      active: false,
      providerSlot: null,
      providerWeaponId: null,
      providerLabel: null,
      suppressedProviderSlot: null,
      suppressedProviderLabel: null,
      payload: NEUTRAL_NATIVE_INTERACTION_PAYLOAD,
      badgeLabel: null,
    });

    if (!consumerId || !consumerDef || !consumerFt) {
      return emptyResult(false);
    }

    // Explicit standalone relic override (e.g., SV-22 Stiletto keeps featArchetype: 'Spatha' for feats,
    // while disabling automatic native Spatha pairings).
    if (consumerDef.allowNativePairing === false) {
      return emptyResult(false);
    }

    const candidates: Array<{
      slot: NativeEquipmentSlotKey;
      weaponId: string;
      rule: NativeAffinityRule;
    }> = [];

    for (const providerSlot of allSlots) {
      if (providerSlot === consumerSlot) continue;
      if (!deployedSlots[providerSlot]) continue;
      const pId = slotIds[providerSlot];
      const pDef = slotDefs[providerSlot];
      if (!pId || !pDef) continue;
      if (pDef.allowNativePairing === false) continue;
      const rule = resolveProviderRuleForWeapon(pDef);
      if (!rule) continue;
      // Decouple S-2 Turbine Khopesh from Kaad clinch links (turbine chain blade acts independently)
      if (rule.providerFunctionalType === 'Kaad' && consumerId === 's2_turbine_khopesh') {
        continue;
      }
      // Restrict WZ-200 Manticore (and any weapon specifying allowedNativePairingTypes) strictly to allowed types
      if (
        consumerDef.allowedNativePairingTypes &&
        consumerDef.allowedNativePairingTypes.length > 0 &&
        !consumerDef.allowedNativePairingTypes.includes(rule.providerFunctionalType)
      ) {
        continue;
      }
      if (rule.consumerFunctionalTypes.includes(consumerFt)) {
        candidates.push({ slot: providerSlot, weaponId: pId, rule });
      }
    }

    if (!deployed) {
      const isHolsteredSide =
        consumerSlot === 'slot2' &&
        Boolean(consumerId) &&
        !isLauncherEquipment(consumerDef) &&
        candidates.length > 0;
      return emptyResult(isHolsteredSide);
    }

    if (candidates.length === 0) {
      return emptyResult(false);
    }

    let winner = candidates[0];
    let suppressed: (typeof candidates)[number] | null = null;

    if (candidates.length >= 2) {
      // Competing providers (e.g. slot2 Quiver vs. slot3 Yebira for slot1 Bow):
      // Active `[L]` dorsal toggle selects slot3 when `auxActive` is true, else slot2.
      const preferred = candidates.find((c) => c.slot === activeDorsalSlot);
      if (preferred) {
        winner = preferred;
        suppressed = candidates.find((c) => c.slot !== winner.slot) || null;
      } else {
        suppressed = candidates[1];
      }
    }

    return {
      consumerSlot,
      consumerWeaponId: consumerId,
      consumerFunctionalType: consumerFt,
      deployed: true,
      suspendedByHolster: false,
      active: true,
      providerSlot: winner.slot,
      providerWeaponId: winner.weaponId,
      providerLabel: winner.rule.displayName,
      suppressedProviderSlot: suppressed ? suppressed.slot : null,
      suppressedProviderLabel: suppressed ? suppressed.rule.displayName : null,
      payload: winner.rule.payload,
      badgeLabel: `LINKED: ${winner.rule.displayName} (${winner.rule.payload.summaryTag})`,
    };
  };

  return {
    activeDorsalSlot,
    deployedSlots,
    slot1: resolveForConsumer('slot1'),
    slot2: resolveForConsumer('slot2'),
  };
}

/**
 * Returns the resolved native interaction record for the given consumer slot (`'slot1'` or `'slot2'`).
 */
export function getNativeInteractionForSlot(
  state: OrionState,
  consumerSlot: NativeConsumerSlotKey
): ResolvedSlotNativeInteraction {
  const resolved = resolveNativeEquipmentInteractions(state);
  return consumerSlot === 'slot2' ? resolved.slot2 : resolved.slot1;
}

/**
 * Returns the resolved native interaction cooldown multiplier (`<= 1.0`) for a combat skill slot (`1..5`)
 * sourced from `consumerSlot` (`'slot1'` or `'slot2'`). Pure helper; callers clamp via `clampTempoMultiplier` (`Rule P-08`).
 */
export function getNativeSkillCooldownMultiplier(
  state: OrionState,
  consumerSlot: NativeConsumerSlotKey | 'slot3',
  actionSlotIndex: 1 | 2 | 3 | 4 | 5
): number {
  if (consumerSlot === 'slot3') return 1.0;
  const link = getNativeInteractionForSlot(state, consumerSlot);
  if (!link.active) return 1.0;
  if (actionSlotIndex === 3) return link.payload.action3CooldownMult;
  if (actionSlotIndex === 4) return link.payload.action4CooldownMult;
  if (actionSlotIndex === 5) return link.payload.action5CooldownMult;
  return 1.0;
}

/**
 * Returns the additive native bonus charge count (`0` or `1`) for a combat skill slot (`1..5`)
 * sourced from `consumerSlot` (`'slot1'` or `'slot2'`).
 */
export function getNativeSkillBonusCharges(
  state: OrionState,
  consumerSlot: NativeConsumerSlotKey | 'slot3',
  actionSlotIndex: 1 | 2 | 3 | 4 | 5
): number {
  if (consumerSlot === 'slot3') return 0;
  const link = getNativeInteractionForSlot(state, consumerSlot);
  if (!link.active) return 0;
  if (actionSlotIndex === 3) return link.payload.action3BonusCharges;
  if (actionSlotIndex === 5) return link.payload.action5BonusCharges;
  return 0;
}
