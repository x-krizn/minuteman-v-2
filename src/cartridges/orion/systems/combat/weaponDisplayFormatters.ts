/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  getWeaponDefinition,
  isAuxiliaryEquipment,
  parseEquipmentInstanceId,
} from '../../database/equipment';
import {
  BESPOKE_WEAPON_COMPONENT_BY_ID,
  getMagitechResonanceGem,
  getWeaponInstanceSlotRecords,
  getWeaponSubtypeInfo,
  NATIVE_AFFINITY_MATRIX,
} from '../../database/progression';
import { GemId, OrionState, TraitLine, WeaponDefinition } from '../../types';

/**
 * Abbreviated kit names used exclusively in the New Game starting-kit selection list.
 * Full kit names (e.g. `Bastion Striker`) remain canonical in Satchel presets and docs.
 */
export const ABBREVIATED_KIT_NAME_BY_TRAIT: Record<TraitLine, string> = {
  Cleric: 'Support Kit',
  Guardian: 'Guardian Kit',
  Marauder: 'Siege Kit',
  Rogue: 'Recon Kit',
  Warrior: 'Striker Kit',
  Wizard: 'Artillery Kit',
};

/**
 * Canonical weapon grip classification rendered in Loadout rows and Swap comparisons.
 */
export type WeaponGripLabel = '1H' | '2H' | '1H/2H';

/**
 * Formatted identity and subtype summary shared across Loadout hardpoint rows and `EquippedSwapSummary`.
 */
export interface WeaponDisplayIdentity {
  name: string;
  functionalType: string;
  variantSubtype: 'Custom' | 'Magitech' | 'Legendary';
  gripLabel: WeaponGripLabel;
  /** `<Name> - <FunctionalType> (<Subtype>)` */
  identityLine: string;
  /** `<Name> - <FunctionalType> (<Subtype>) • <Grip>` */
  identityWithGripLine: string;
}

/**
 * Live physical component mount boxes and gem socket entries for a weapon instance.
 */
export interface WeaponIndicatorSummary {
  totalModBoxes: number;
  filledModBoxes: number;
  /** `true` = installed physical component (`■`), `false` = open mount (`□`). */
  modBoxes: boolean[];
  /** Live gem socket array (filled `GemId` or `null` for open socket). */
  gemSockets: Array<GemId | null>;
  /** Human-readable slot breakdown tooltip for the mod indicator cluster. */
  modTooltip: string;
  /** Human-readable socket breakdown tooltip for the gem indicator cluster. */
  gemTooltip: string;
}

const BOW_FULL_DRAW_MULT = 1.85;
const NON_DAMAGING_AUX_FUNCTIONAL_TYPES = new Set<string>([
  'Mote',
  'Disc',
  'Corona',
  'Rhom',
  'Quiver',
  'Yebira',
  'Battery',
]);

const DELIVERY_PROPERTIES = new Set<string>([
  'Bolt',
  'Pulse',
  'Wave',
  'Beam',
  'Arc',
  'Blast',
]);

/**
 * Resolves the display grip label (`'1H'`, `'2H'`, or `'1H/2H'`) for a weapon definition.
 */
export function getWeaponGripLabel(
  wDef: WeaponDefinition | null | undefined
): WeaponGripLabel {
  if (!wDef) return '1H';
  if (wDef.gripMode === 'VERSATILE') return '1H/2H';
  if (wDef.allowOneHandGrip && wDef.handing === '2-hand') return '1H/2H';
  if (wDef.handing === '2-hand' || wDef.gripMode === '2H') return '2H';
  return '1H';
}

/**
 * Builds the canonical display identity line (`<Name> - <FunctionalType> (<Subtype>)`) and grip badge
 * for any equipped weapon or auxiliary item.
 */
export function getWeaponDisplayIdentity(
  weaponId: string | null | undefined,
  state?: OrionState
): WeaponDisplayIdentity | null {
  if (!weaponId) return null;
  const wDef = getWeaponDefinition(weaponId);
  if (!wDef) return null;

  const subtypeInfo = getWeaponSubtypeInfo(wDef.id);
  const name = wDef.name;
  void state;
  const functionalType = subtypeInfo.functionalType;
  const variantSubtype = subtypeInfo.variantSubtype;
  const gripLabel = getWeaponGripLabel(wDef);
  const identityLine = `${name} - ${functionalType} (${variantSubtype})`;
  return {
    name,
    functionalType,
    variantSubtype,
    gripLabel,
    identityLine,
    identityWithGripLine: `${identityLine} • ${gripLabel}`,
  };
}

function getWeaponStandbyDelaySec(wDef: WeaponDefinition): number {
  const pool = wDef.baseEnergyShieldPool ?? wDef.passiveShieldBonus ?? 0;
  const rate = wDef.energyChargeRatePerSec ?? 16;
  if (pool <= 0 || rate <= 0) return 10.0;
  return Math.max(4.0, Math.min(12.0, Number((pool / Math.max(11, rate * 0.7)).toFixed(1))));
}

function formatLinkSummaryForAux(functionalType: string): string | null {
  const rule = NATIVE_AFFINITY_MATRIX[functionalType];
  if (!rule) return null;
  const parts: string[] = [];
  if (rule.payload.bowDrawTimeMult < 1) {
    parts.push(`Draw -${Math.round((1 - rule.payload.bowDrawTimeMult) * 100)}%`);
  }
  if (rule.payload.reloadTimeMult < 1) {
    parts.push(`Reload -${Math.round((1 - rule.payload.reloadTimeMult) * 100)}%`);
  }
  const cdMult = Math.min(
    rule.payload.action3CooldownMult,
    rule.payload.action4CooldownMult,
    rule.payload.action5CooldownMult
  );
  if (cdMult < 1) {
    parts.push(`CD -${Math.round((1 - cdMult) * 100)}%`);
  }
  const bonusCharges = Math.max(
    rule.payload.action3BonusCharges,
    rule.payload.action5BonusCharges
  );
  if (bonusCharges > 0) {
    parts.push(`+${bonusCharges} Charge`);
  }
  if (parts.length > 0) {
    return `Link: ${parts.join(', ')}`;
  }
  if (rule.payload.summaryTag) {
    const clean = rule.payload.summaryTag.replace(/[()]/g, '').trim();
    return `Link: ${clean}`;
  }
  return null;
}

/**
 * Formats the canonical Line 2 combat readout shared by Satchel Loadout hardpoint rows
 * and `EquippedSwapSummary` comparison banners:
 * - Bows: `Damage: <min>-<max> (Charge, <DamageType>)` using `1.85×` full-draw multiplier.
 * - Non-damaging Aux (`Mote`, `Disc`, `Corona`, `Rhom`, `Quiver`, `Yebira`, `Battery`):
 *   `Shield: <pool> Pool (Standby <sec>s)` or `Link: <ergonomic summary>`.
 * - Melee / Shields: `Damage: <min>-<max> (Combo, <DamageType>)` from Step 1 to peak combo step.
 * - Casters / Carriers: `Damage: <min>-<max> (<Delivery>, <DamageType>)` from per-shot/salvo range.
 */
export function formatWeaponDamageLine(
  weaponId: string | null | undefined,
  state?: OrionState
): string {
  if (!weaponId) return '—';
  const wDef = getWeaponDefinition(weaponId);
  if (!wDef) return '—';

  const { baseId } = parseEquipmentInstanceId(weaponId);
  const subtypeInfo = getWeaponSubtypeInfo(baseId);
  const ft = subtypeInfo.functionalType;
  const isNonDamagingAux =
    NON_DAMAGING_AUX_FUNCTIONAL_TYPES.has(ft) ||
    wDef.shieldClass === 'advanced_energy' ||
    (isAuxiliaryEquipment(wDef) && (wDef.damagePerShot ?? 0) <= 0);

  if (isNonDamagingAux && (wDef.shieldAbsorptionRatio || wDef.baseEnergyShieldPool || wDef.shieldClass === 'advanced_energy' || NON_DAMAGING_AUX_FUNCTIONAL_TYPES.has(ft))) {
    if (ft === 'Mote' || ft === 'Disc' || ft === 'Corona' || ft === 'Rhom' || wDef.shieldClass === 'advanced_energy') {
      const ratio = wDef.shieldAbsorptionRatio ?? 0.95;
      const cd = wDef.shieldBreakCooldownSec ?? 2.5;
      return `Shield: ${ratio.toFixed(2)}× Ratio (CD ${cd.toFixed(1)}s)`;
    }
    const linkSummary = formatLinkSummaryForAux(ft);
    if (linkSummary) {
      return linkSummary;
    }
    const shieldPool = wDef.baseEnergyShieldPool ?? wDef.passiveShieldBonus ?? 0;
    if (shieldPool > 0) {
      const standby = getWeaponStandbyDelaySec(wDef).toFixed(1);
      return `Shield: ${Math.round(shieldPool)} Pool (Standby ${standby}s)`;
    }
    if (wDef.passiveArmorBonus && wDef.passiveArmorBonus > 0) {
      return `Support: +${Math.round(wDef.passiveArmorBonus)} Armor`;
    }
  }

  // Keep reference to state-aware naming safe without changing base math
  void state;

  const slot0 = wDef.moveset?.[0];
  const dmgType = wDef.primaryDamageType || slot0?.damageType || 'Kinetic';
  const baseDmg = Math.max(
    1,
    Math.round(slot0?.damage ?? wDef.damagePerShot ?? 10)
  );

  // 1. Bows (hold-to-charge 1.85× full draw)
  if (slot0?.isChargeable || wDef.category === 'Bows') {
    const maxDmg = Math.max(baseDmg, Math.round(baseDmg * BOW_FULL_DRAW_MULT));
    return `Damage: ${baseDmg}-${maxDmg} (Charge, ${dmgType})`;
  }

  // 2. Melee & Physical Shields (Step 1 to peak combo step)
  const isMeleeStyle =
    wDef.equipmentRole === 'melee' ||
    wDef.equipmentRole === 'shield' ||
    Boolean(slot0?.comboSequence && slot0.comboSequence.length > 0);
  if (isMeleeStyle && wDef.category !== 'Casters' && wDef.category !== 'Carriers & Munitions') {
    let minDmg = baseDmg;
    let maxDmg = baseDmg;
    if (slot0?.comboSequence && slot0.comboSequence.length > 0) {
      const steps = slot0.comboSequence.map((s) =>
        Math.max(1, Math.round(baseDmg * (s.damageMult ?? 1)))
      );
      minDmg = Math.min(...steps);
      maxDmg = Math.max(...steps);
    } else if (wDef.moveset && wDef.moveset.length > 0) {
      const attackMoves = wDef.moveset.filter((m) => !m.isBlock && m.damage > 0);
      if (attackMoves.length > 0) {
        minDmg = Math.min(...attackMoves.map((m) => Math.round(m.damage)));
        maxDmg = Math.max(...attackMoves.map((m) => Math.round(m.damage)));
      }
    }
    return `Damage: ${minDmg}-${maxDmg} (Combo, ${dmgType})`;
  }

  // 3. Casters / Carriers / Ranged ordnance
  const attackMoves = (wDef.moveset || []).filter((m) => !m.isBlock && m.damage > 0);
  let minDmg = baseDmg;
  let maxDmg = baseDmg;
  let maxSalvo = 1;
  if (attackMoves.length > 0) {
    const perHitVals = attackMoves.map((m) => Math.round(m.damage));
    minDmg = Math.min(...perHitVals);
    maxDmg = Math.max(...perHitVals);
    maxSalvo = Math.max(1, ...attackMoves.map((m) => m.ammoCount ?? 1));
    if (maxSalvo > 1 && maxDmg === minDmg) {
      maxDmg = Math.round(baseDmg * Math.min(2.5, maxSalvo));
    }
  }
  const deliveryProp = DELIVERY_PROPERTIES.has(dmgType)
    ? dmgType
    : maxSalvo > 1
      ? 'Blast'
      : 'Bolt';
  return `Damage: ${minDmg}-${maxDmg} (${deliveryProp}, ${dmgType})`;
}

/**
 * Dynamically computes physical component mount boxes (`■`/`□`) and live gem socket sprites
 * for a weapon instance, factoring in installed component sockets (`1G` Crafted, `1–3G` Looted)
 * and the `+1G` Factory Resonance Socket on `Magitech` weapons (`0` on `Legendary`).
 */
export function getWeaponModAndGemIndicatorSummary(
  state: OrionState | undefined,
  weaponId: string | null | undefined
): WeaponIndicatorSummary {
  if (!weaponId) {
    return {
      totalModBoxes: 0,
      filledModBoxes: 0,
      modBoxes: [],
      gemSockets: [],
      modTooltip: 'No mounts',
      gemTooltip: 'No gem sockets',
    };
  }
  const wDef = getWeaponDefinition(weaponId);
  if (!wDef) {
    return {
      totalModBoxes: 0,
      filledModBoxes: 0,
      modBoxes: [],
      gemSockets: [],
      modTooltip: 'No mounts',
      gemTooltip: 'No gem sockets',
    };
  }

  const isLegendary = wDef.weaponTier === 'legendary' || Boolean(wDef.isLegendary);
  const isMagitech = !isLegendary && wDef.weaponTier === 'unique';
  const totalModBoxes = isLegendary
    ? 0
    : isMagitech
      ? Math.min(3, Math.max(0, wDef.openDomains?.length ?? 0))
      : 3;

  const slotRecords = getWeaponInstanceSlotRecords(state, weaponId);
  const modBoxes: boolean[] = [];
  const gemSockets: Array<GemId | null> = [];
  let filledModBoxes = 0;

  for (let i = 0; i < totalModBoxes; i++) {
    const rec = slotRecords[i as 0 | 1 | 2];
    const hasPart = Boolean(rec?.partId && BESPOKE_WEAPON_COMPONENT_BY_ID[rec.partId]);
    modBoxes.push(hasPart);
    if (hasPart && rec) {
      filledModBoxes += 1;
      const partDef = BESPOKE_WEAPON_COMPONENT_BY_ID[rec.partId];
      const maxSlots = Math.max(1, partDef?.maxGemSlots ?? 1);
      for (let g = 0; g < maxSlots; g++) {
        gemSockets.push(rec.socketedGems?.[g] ?? null);
      }
    }
  }

  if (isMagitech) {
    const resonanceGem = getMagitechResonanceGem(state, weaponId);
    gemSockets.push(resonanceGem ?? null);
  }

  const filledGems = gemSockets.filter(Boolean).length;
  const modTooltip =
    totalModBoxes === 0
      ? isLegendary
        ? 'Legendary Relic — Sealed Frame (0 mounts)'
        : 'Sealed Frame (0 mounts)'
      : `Components: ${filledModBoxes}/${totalModBoxes} installed`;
  const gemTooltip =
    gemSockets.length === 0
      ? isLegendary
        ? 'Legendary Relic — 0 gem sockets'
        : 'Install a component to unlock gem sockets'
      : `Gem Sockets: ${filledGems}/${gemSockets.length} filled`;

  return {
    totalModBoxes,
    filledModBoxes,
    modBoxes,
    gemSockets,
    modTooltip,
    gemTooltip,
  };
}

/**
 * Formats the active Mobility Kit `[B]` action label for a pilot's starting or equipped feats.
 */
export function formatMobilityBActionLabel(
  equippedFeats: string[],
  activeMobilityStance?: string | null
): string {
  const feats = new Set(equippedFeats);
  if (activeMobilityStance === 'artillery_assist' || (!activeMobilityStance && feats.has('artillery_assist'))) {
    return 'Artillery Assist Toggle';
  }
  if (activeMobilityStance === 'shock_dampening' || feats.has('shock_dampening')) {
    return 'Shock Dampening';
  }
  if (
    activeMobilityStance === 'wake_stabilizer' ||
    (!activeMobilityStance && feats.has('wake_stabilizer') && !feats.has('momentum_guard'))
  ) {
    return 'Wake Stabilizer Aura';
  }
  if (feats.has('shadow_step')) {
    return 'Shadow Step (Stealth)';
  }
  if (feats.has('backstep')) {
    return 'Backstep (Light Radius)';
  }
  if (feats.has('momentum_guard')) {
    return feats.has('wake_stabilizer')
      ? 'Momentum Guard / Wake'
      : 'Momentum Guard';
  }
  if (feats.has('dynamic_engagement')) {
    return 'Dynamic Engagement Dash';
  }
  return 'Standard Thruster Dash';
}
