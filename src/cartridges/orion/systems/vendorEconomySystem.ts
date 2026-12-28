/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { isCyclopeanVendorRoleId } from '../database/enemies/belldor/cyclopse_vendor_sprites';
import {
  getWeaponDefinition,
  WEAPON_REGISTRY,
} from '../database/equipment/weapons';
import {
  getOwnedWeaponCount,
  isEquipmentUnlocked,
  parseEquipmentInstanceId,
} from '../database/progression';
import {
  OrionState,
  OrionVendorModalId,
  OrionVendorStockEntry,
  WeaponDefinition,
} from '../types';

/**
 * Power rating and dynamic Scrap valuation for an equipment item.
 */
export interface EquipmentPowerValuation {
  /** Transparent composite combat power score (`PWR`). */
  powerScore: number;
  /** Unmodified Scrap purchase price derived from `powerScore`. */
  baseBuyPrice: number;
  /** Final Scrap purchase price after applying regional/faction markup multipliers. */
  buyPrice: number;
  /** Fair Scrap resale payout when selling this item at any vendor (`~50%` of base value). */
  sellPrice: number;
  /** Concise tier label (`ENTRY`, `STANDARD`, `ELITE`, `MAGITECH`, `LEGENDARY`). */
  powerTierLabel: string;
}

/**
 * Metadata descriptor for any Forge or Town/Field vendor modal.
 */
export interface OrionVendorProfile {
  id: OrionVendorModalId;
  shortTitle: string;
  fullTitle: string;
  subtitle: string;
  accentColor: string;
  borderClass: string;
  locationLabel: string;
  isForgeSpecialist: boolean;
  usesRandomizedEquipmentStock: boolean;
  consumableIds: readonly string[];
}

/**
 * Base Scrap prices for standard vendor field consumables and flasks.
 */
export const VENDOR_CONSUMABLE_CATALOG: readonly {
  id: string;
  baseScrapCost: number;
  categoryLabel: string;
}[] = [
  { id: 'grail_water', baseScrapCost: 22, categoryLabel: 'Moonstone / Grail Water Flask' },
  { id: 'demantoid_flask', baseScrapCost: 15, categoryLabel: 'Demantoid Repair Flask' },
  { id: 'spinel_flask', baseScrapCost: 16, categoryLabel: 'Spinel Velocity Flask' },
  { id: 'carnelian_flask', baseScrapCost: 16, categoryLabel: 'Carnelian Impact Flask' },
  { id: 'titanite_flask', baseScrapCost: 16, categoryLabel: 'Titanite Bulwark Flask' },
  { id: 'kyanite_flask', baseScrapCost: 16, categoryLabel: 'Kyanite Aether Flask' },
  { id: 'charoite_flask', baseScrapCost: 16, categoryLabel: 'Charoite Phase Flask' },
  { id: 'rubellite_flask', baseScrapCost: 18, categoryLabel: 'Rubellite Overclock Flask' },
  { id: 'hematite_flask', baseScrapCost: 18, categoryLabel: 'Hematite Mass Flask' },
  { id: 'orc_war_paint', baseScrapCost: 20, categoryLabel: 'Tactical Field Kit' },
  { id: 'booster_kit', baseScrapCost: 35, categoryLabel: 'Thruster Field Rig' },
];

/**
 * Canonical profile registry covering all 4 Cyclopean Forge Specialists and all Town/Field Merchants.
 */
export const ORION_VENDOR_PROFILES: Record<OrionVendorModalId, OrionVendorProfile> = {
  cyclopse_vendor_custom: {
    id: 'cyclopse_vendor_custom',
    shortTitle: '1. CUSTOM OUTFITTER',
    fullTitle: 'CYCLOPEAN CUSTOM OUTFITTER',
    subtitle:
      'Rotating Limited 3S Custom Ordnance (4–6 In Stock · Power-Scaled) & Field Consumable Kits',
    accentColor: '#38bdf8',
    borderClass: 'border-[#38bdf8]/80',
    locationLabel: 'The Forge — Camelot Border Town & The Artisan Bailey',
    isForgeSpecialist: true,
    usesRandomizedEquipmentStock: true,
    consumableIds: VENDOR_CONSUMABLE_CATALOG.map((c) => c.id),
  },
  cyclopse_vendor_crafting: {
    id: 'cyclopse_vendor_crafting',
    shortTitle: '2. MASTER CRAFTER',
    fullTitle: 'CYCLOPEAN MASTER CRAFTER & DWARF FORGE',
    subtitle:
      'Crafted Weapon Components · Material-Crafted Sub-Systems · Dwarf Forge Armor Blueprints · Action Mods',
    accentColor: '#fb923c',
    borderClass: 'border-[#fb923c]/80',
    locationLabel: 'The Forge — Camelot Border Town & The Artisan Bailey',
    isForgeSpecialist: true,
    usesRandomizedEquipmentStock: false,
    consumableIds: ['demantoid_flask', 'titanite_flask', 'hematite_flask'],
  },
  cyclopse_vendor_magitech: {
    id: 'cyclopse_vendor_magitech',
    shortTitle: '3. MAGITECH ARTIFICER',
    fullTitle: 'CYCLOPEAN MAGITECH ARTIFICER & GEM CRUCIBLE',
    subtitle:
      '10:1 Gemstone Transmutation · Magitech Purist Relics (Power-Scaled) · Manufacturer Sub-Systems',
    accentColor: '#c084fc',
    borderClass: 'border-[#c084fc]/80',
    locationLabel: 'The Forge — Camelot Border Town & The Artisan Bailey',
    isForgeSpecialist: true,
    usesRandomizedEquipmentStock: false,
    consumableIds: ['kyanite_flask', 'charoite_flask', 'rubellite_flask'],
  },
  cyclopse_vendor_legendary: {
    id: 'cyclopse_vendor_legendary',
    shortTitle: '4. RELIC FORGEMASTER',
    fullTitle: 'CYCLOPEAN RELIC FORGEMASTER — INNER CRUCIBLE',
    subtitle:
      'Legendary Folklore Artifacts & Lore-Bound Companion Relic Fusions',
    accentColor: '#fde047',
    borderClass: 'border-[#fde047]/80',
    locationLabel: 'The Forge — Camelot Border Town & The Artisan Bailey',
    isForgeSpecialist: true,
    usesRandomizedEquipmentStock: false,
    consumableIds: ['grail_water'],
  },
  vendor_oswin: {
    id: 'vendor_oswin',
    shortTitle: 'OSWIN’S SMITHY',
    fullTitle: 'MASTER OSWIN — APPRENTICE SMITH',
    subtitle:
      'Limited Rotating Steel Blades, Polearms & Shields (4–6 In Stock · Power-Scaled) · Buy & Sell',
    accentColor: '#f59e0b',
    borderClass: 'border-[#f59e0b]/80',
    locationLabel: 'Camelot Border Town — Courtyard Anvil',
    isForgeSpecialist: false,
    usesRandomizedEquipmentStock: true,
    consumableIds: ['demantoid_flask', 'titanite_flask', 'carnelian_flask', 'hematite_flask'],
  },
  vendor_mirella: {
    id: 'vendor_mirella',
    shortTitle: 'MIRELLA’S APOTHECARY',
    fullTitle: 'MIRELLA — BOG HERBALIST & OUTFITTER',
    subtitle:
      'Limited Rotating Light Arms, Bows & Focuses (4–6 In Stock · Power-Scaled) & Tonic Flasks · Buy & Sell',
    accentColor: '#4ade80',
    borderClass: 'border-[#4ade80]/80',
    locationLabel: 'Camelot Border Town — Herbalist Stall',
    isForgeSpecialist: false,
    usesRandomizedEquipmentStock: true,
    consumableIds: [
      'demantoid_flask',
      'grail_water',
      'spinel_flask',
      'kyanite_flask',
      'charoite_flask',
      'rubellite_flask',
    ],
  },
  vendor_aldous: {
    id: 'vendor_aldous',
    shortTitle: 'ALDOUS’S ARCHIVE',
    fullTitle: 'OLD ALDOUS — TOWN ARCHIVIST & RELIC BROKER',
    subtitle:
      'Limited Rotating Casters, Dorsal Carriers & Rare Curios (4–6 In Stock · Power-Scaled) · Buy & Sell',
    accentColor: '#a78bfa',
    borderClass: 'border-[#a78bfa]/80',
    locationLabel: 'Camelot Border Town — Archive Alcove',
    isForgeSpecialist: false,
    usesRandomizedEquipmentStock: true,
    consumableIds: ['kyanite_flask', 'charoite_flask', 'grail_water', 'booster_kit'],
  },
  vendor_caelum: {
    id: 'vendor_caelum',
    shortTitle: 'CAELUM’S SANCTUARY',
    fullTitle: 'BROTHER CAELUM — BELL-KEEPER & QUARTERMASTER',
    subtitle:
      'Limited Rotating Sanctified Arms, Maces & Shields (4–6 In Stock · Power-Scaled) & Grail Tonics · Buy & Sell',
    accentColor: '#38bdf8',
    borderClass: 'border-[#38bdf8]/80',
    locationLabel: 'Cathedral District — Bell-Tower Vestibule',
    isForgeSpecialist: false,
    usesRandomizedEquipmentStock: true,
    consumableIds: ['grail_water', 'demantoid_flask', 'titanite_flask', 'kyanite_flask'],
  },
  vendor_scavenger: {
    id: 'vendor_scavenger',
    shortTitle: 'FIELD SALVAGER',
    fullTitle: 'BORDER TOWN SALVAGE MERCHANT',
    subtitle:
      'Limited Rotating Salvaged Field Armaments (4–6 In Stock · Power-Scaled) & Surplus Trade · Buy & Sell',
    accentColor: '#fbbf24',
    borderClass: 'border-[#fbbf24]/80',
    locationLabel: 'Camelot Border Town — Market Square',
    isForgeSpecialist: false,
    usesRandomizedEquipmentStock: true,
    consumableIds: ['demantoid_flask', 'spinel_flask', 'carnelian_flask', 'orc_war_paint'],
  },
};

/**
 * Type guard verifying whether a string is a recognized `OrionVendorModalId`.
 */
export function isOrionVendorModalId(id?: string | null): id is OrionVendorModalId {
  return Boolean(id && id in ORION_VENDOR_PROFILES);
}

/**
 * Maps an NPC entity's `npcRoleId` (and loyalty flag) to its canonical full Forge-style `OrionVendorModalId`,
 * or returns `null` for non-vendor narrative/guard NPCs.
 */
export function resolveVendorModalIdForNpc(
  roleId?: string | null,
  isLoyalist?: boolean
): OrionVendorModalId | null {
  if (!roleId) {
    return isLoyalist ? null : 'vendor_scavenger';
  }
  if (isCyclopeanVendorRoleId(roleId)) {
    return roleId;
  }
  if (roleId === 'npc_oswin') return 'vendor_oswin';
  if (roleId === 'npc_mirella') return 'vendor_mirella';
  if (roleId === 'npc_aldous') return 'vendor_aldous';
  if (roleId === 'npc_caelum') return 'vendor_caelum';
  if (roleId === 'npc_civilian') return 'vendor_scavenger';
  if (!isLoyalist) return 'vendor_scavenger';
  return null;
}

/**
 * Computes a deterministic Item Power Score (`PWR`) and power-scaled Scrap Buy/Sell prices
 * for any weapon, shield, or dorsal carrier based on damage output, tier/rarity, mod sockets,
 * installed components/gems, and defensive ratings.
 */
export function evaluateEquipmentPowerAndPrice(
  weaponId: string,
  priceMarkupMult: number = 1.0
): EquipmentPowerValuation {
  const wDef: WeaponDefinition | undefined = getWeaponDefinition(weaponId);
  const parsed = parseEquipmentInstanceId(weaponId);
  const installedBonusCount = parsed.populatedSlotCount + parsed.installedGems.length;

  if (!wDef) {
    const baseBuy = 24;
    return {
      powerScore: 18,
      baseBuyPrice: baseBuy,
      buyPrice: Math.ceil(baseBuy * priceMarkupMult),
      sellPrice: Math.max(8, Math.floor(baseBuy * 0.5)),
      powerTierLabel: 'STANDARD',
    };
  }

  // 1. Offensive potency from moveset damage, multi-hit cadence, and reach
  const moves = wDef.moveset || [];
  const isPassiveEnergyShield = wDef.shieldClass === 'advanced_energy';
  let offensiveScore = 0;
  if (moves.length > 0 && !isPassiveEnergyShield) {
    let sum = 0;
    let peak = 0;
    for (const mv of moves) {
      const dmg = Math.max(8, Number(mv.damage || 16));
      const salvoMult =
        mv.ammoCount && mv.ammoCount > 1
          ? 1 + Math.min(0.65, (mv.ammoCount - 1) * 0.14)
          : 1;
      const rangeBonus = Math.min(14, Math.max(0, Number(mv.range || 24) - 20) * 0.25);
      const score = dmg * salvoMult + rangeBonus;
      sum += score;
      if (score > peak) peak = score;
    }
    const peakMovePower = peak;
    const avgMovePower = sum / moves.length;
    offensiveScore = avgMovePower * 0.55 + peakMovePower * 0.45;
  }

  // 2. Defensive / utility hardware ratings (shields, absorption efficiency, guard disruption, posture, armor)
  const efficiencyBonus = isPassiveEnergyShield
    ? Math.max(0, (1.25 - (wDef.shieldAbsorptionRatio ?? 0.95)) * 60)
    : 0;
  const defensiveScore =
    (wDef.activeGuardDisruption || 0) * 1.8 +
    (wDef.guardPostureBonus || 0) * 0.22 +
    efficiencyBonus +
    (isPassiveEnergyShield ? 0 : (wDef.passiveShieldBonus || 0) * 0.45) +
    (wDef.armorProfile ? wDef.armorProfile.durability * 0.28 + wDef.armorProfile.rating * 3.0 : 0);

  // 3. Tier, rarity, and customization socket headroom
  const tierBonus =
    wDef.weaponTier === 'legendary' || wDef.isLegendary
      ? 58
      : wDef.weaponTier === 'unique'
        ? 30
        : 10;
  const openDomainCount = wDef.openDomains?.length ?? (wDef.weaponTier === 'customizable' ? 3 : 1);
  const socketScore = openDomainCount * 4 + installedBonusCount * 9;

  // 4. Weight & handing scaling (heavy 2H ordnance carries higher raw frame impact)
  const weightBonus =
    wDef.weightClass === 'heavy' ? 10 : wDef.weightClass === 'medium' ? 5 : 2;
  const handingBonus = wDef.handing === '2-hand' ? 5 : 0;

  const powerScore = Math.max(
    12,
    Math.round(offensiveScore + defensiveScore + tierBonus + socketScore + weightBonus + handingBonus)
  );

  // Smooth power-scaled Scrap buy pricing so weak starter gear is affordable and high-PWR gear commands a premium
  const baseBuyPrice = Math.max(16, Math.round(12 + powerScore * 0.68));
  const buyPrice = Math.ceil(baseBuyPrice * Math.max(0.5, priceMarkupMult));
  const sellPrice = Math.max(8, Math.floor(baseBuyPrice * 0.5));

  const powerTierLabel =
    wDef.weaponTier === 'legendary' || wDef.isLegendary
      ? 'LEGENDARY'
      : wDef.weaponTier === 'unique'
        ? 'MAGITECH'
        : powerScore >= 64
          ? 'HEAVY SPEC'
          : powerScore >= 46
            ? 'STANDARD'
            : 'LIGHT SPEC';

  return {
    powerScore,
    baseBuyPrice,
    buyPrice,
    sellPrice,
    powerTierLabel,
  };
}

/**
 * Computes Buy and Sell Scrap prices for a consumable item.
 */
export function evaluateConsumablePrice(
  itemId: string,
  priceMarkupMult: number = 1.0
): { buyPrice: number; sellPrice: number; baseBuyPrice: number } {
  const entry = VENDOR_CONSUMABLE_CATALOG.find((c) => c.id === itemId);
  const baseBuyPrice = entry?.baseScrapCost ?? 14;
  return {
    baseBuyPrice,
    buyPrice: Math.ceil(baseBuyPrice * Math.max(0.5, priceMarkupMult)),
    sellPrice: Math.max(5, Math.floor(baseBuyPrice * 0.5)),
  };
}

/**
 * Deterministic 32-bit FNV-1a hash + xorshift PRNG for reproducible rotating vendor stocks per epoch.
 */
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function nextSeededFloat(seedRef: { value: number }): number {
  let x = seedRef.value || 123456789;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  seedRef.value = x >>> 0;
  return (seedRef.value % 100000) / 100000;
}

/**
 * Advances the global vendor restock epoch and clears stale cached stock tables.
 * Called on Waystation / Campfire rest and on map/area transitions.
 */
export function advanceVendorRestockEpoch(state: OrionState): number {
  const nextEpoch = Math.max(1, (state.vendorStockEpoch || 1) + 1);
  state.vendorStockEpoch = nextEpoch;
  state.vendorStocks = {};
  return nextEpoch;
}

/**
 * Selects the eligible weapon pool tailored to a randomized gear vendor's identity.
 */
function getEligiblePoolForVendor(vendorId: OrionVendorModalId): WeaponDefinition[] {
  const allNonLegendary = Object.values(WEAPON_REGISTRY).filter(
    (w) => w.weaponTier !== 'legendary' && !w.isLegendary
  );
  const customOnly = allNonLegendary.filter((w) => w.weaponTier === 'customizable');

  if (vendorId === 'cyclopse_vendor_custom') {
    return customOnly;
  }
  if (vendorId === 'vendor_oswin') {
    const smithPool = customOnly.filter(
      (w) =>
        w.category === 'Blades: Straight' ||
        w.category === 'Impact & Axes' ||
        w.category === 'Spears' ||
        w.category === 'Shields'
    );
    return smithPool.length >= 6 ? smithPool : customOnly;
  }
  if (vendorId === 'vendor_mirella') {
    const herbalistPool = allNonLegendary.filter(
      (w) =>
        w.category === 'Bows' ||
        w.category === 'Casters' ||
        w.category === 'Blades: Curved' ||
        w.weightClass === 'light'
    );
    return herbalistPool.length >= 6 ? herbalistPool : customOnly;
  }
  if (vendorId === 'vendor_aldous') {
    const archivePool = allNonLegendary.filter(
      (w) =>
        w.category === 'Casters' ||
        w.category === 'Carriers & Munitions' ||
        w.weaponTier === 'unique'
    );
    return archivePool.length >= 6 ? archivePool : allNonLegendary;
  }
  if (vendorId === 'vendor_caelum') {
    const sanctumPool = allNonLegendary.filter(
      (w) =>
        w.category === 'Shields' ||
        w.category === 'Impact & Axes' ||
        w.category === 'Spears' ||
        w.category === 'Casters'
    );
    return sanctumPool.length >= 6 ? sanctumPool : customOnly;
  }
  // Scavenger & generic field traders: broad mix of custom arms + rare salvaged Magitech finds
  return allNonLegendary;
}

/**
 * Retrieves or deterministically rolls a vendor's persistent limited rotating stock (`4..6` unique items)
 * for the current `vendorStockEpoch`. Stock persists until purchased or refreshed by Waystation rest / map change.
 */
export function getOrRollVendorEquipmentStock(
  state: OrionState,
  vendorId: OrionVendorModalId
): OrionVendorStockEntry[] {
  const epoch = Math.max(1, state.vendorStockEpoch || 1);
  if (!state.vendorStockEpoch) {
    state.vendorStockEpoch = epoch;
  }
  state.vendorStocks = state.vendorStocks || {};
  const stockKey = `${vendorId}@${epoch}`;
  const existing = state.vendorStocks[stockKey];
  if (existing && existing.length > 0) {
    return existing;
  }

  const pool = getEligiblePoolForVendor(vendorId);
  const seedRef = {
    value: hashSeed(`${vendorId}|${epoch}|${state.areaId || 'belldor'}|${state.room || '0,0'}`),
  };

  // Pick 4 to 6 rotating items (Cyclopean Outfitter always stocks 6; town/field vendors roll 4..6)
  const targetCount =
    vendorId === 'cyclopse_vendor_custom'
      ? Math.min(6, pool.length)
      : Math.min(pool.length, 4 + (seedRef.value % 3));

  const remaining = [...pool];
  const rolled: OrionVendorStockEntry[] = [];
  const usedCategories = new Set<string>();

  while (rolled.length < targetCount && remaining.length > 0) {
    // Prefer category variety on the first few slots so every restock feels curated and distinct
    const diverseCandidates =
      rolled.length < 4
        ? remaining.filter((w) => !usedCategories.has(w.category || ''))
        : remaining;
    const pickPool = diverseCandidates.length > 0 ? diverseCandidates : remaining;
    const idx = Math.floor(nextSeededFloat(seedRef) * pickPool.length);
    const chosen = pickPool[Math.min(idx, pickPool.length - 1)];
    const remIdx = remaining.findIndex((w) => w.id === chosen.id);
    if (remIdx >= 0) remaining.splice(remIdx, 1);

    if (chosen.category) usedCategories.add(chosen.category);
    const valuation = evaluateEquipmentPowerAndPrice(chosen.id, 1.0);
    rolled.push({
      weaponId: chosen.id,
      stock: 1,
      maxStock: 1,
      powerScore: valuation.powerScore,
      basePrice: valuation.baseBuyPrice,
    });
  }

  // Sort cleanly by ascending Power Score so players can scan from affordable to high-tier gear
  rolled.sort((a, b) => a.powerScore - b.powerScore);
  state.vendorStocks[stockKey] = rolled;
  return rolled;
}

/**
 * Checks whether a weapon ID is currently equipped in Main (`slot1`), Side (`slot2`), or Aux (`slot3`),
 * and counts how many equipped slots are actively using that canonical base weapon ID.
 */
export function countEquippedCopiesOfWeapon(state: OrionState, weaponId: string): number {
  const baseTarget = parseEquipmentInstanceId(weaponId).baseId;
  const slots = [
    state.equipmentSlots?.slot1 || state.equippedWeapons[0],
    state.equipmentSlots?.slot2 || state.equippedWeapons[1],
    state.equipmentSlots?.slot3 || state.equippedWeapons[2],
  ];
  let count = 0;
  for (const s of slots) {
    if (!s) continue;
    if (parseEquipmentInstanceId(s).baseId === baseTarget) {
      count++;
    }
  }
  return count;
}

/**
 * Sells one surplus owned copy of a weapon/shield/carrier for its power-scaled Scrap resale value.
 * Protects currently equipped copies from accidental sale.
 */
export function sellOwnedEquipmentForScrap(
  state: OrionState,
  weaponId: string
): { sold: boolean; scrapGained: number; reason?: string } {
  const baseId = parseEquipmentInstanceId(weaponId).baseId;
  const ownedCount = getOwnedWeaponCount(state, baseId);
  const equippedCopies = countEquippedCopiesOfWeapon(state, baseId);

  if (ownedCount <= 0 && !isEquipmentUnlocked(state, baseId)) {
    return { sold: false, scrapGained: 0, reason: 'Item not owned.' };
  }
  if (ownedCount <= equippedCopies) {
    return {
      sold: false,
      scrapGained: 0,
      reason: 'Unequip this weapon before selling your last copy.',
    };
  }

  const valuation = evaluateEquipmentPowerAndPrice(weaponId, 1.0);
  state.equipmentSlots = state.equipmentSlots || {
    slot1: state.equippedWeapons[0] || 'n55_gladius',
    slot2: state.equippedWeapons[1] || null,
    slot3: state.equippedWeapons[2] || null,
    head: null,
    arms: null,
    plating: null,
    utility: null,
    installedMods: {},
  };
  state.equipmentSlots.ownedWeaponCounts = state.equipmentSlots.ownedWeaponCounts || {};
  const nextCount = Math.max(0, ownedCount - 1);
  state.equipmentSlots.ownedWeaponCounts[baseId] = nextCount;

  if (nextCount === 0 && Array.isArray(state.equipmentSlots.unlockedEquipment)) {
    state.equipmentSlots.unlockedEquipment = state.equipmentSlots.unlockedEquipment.filter(
      (id) => parseEquipmentInstanceId(id).baseId !== baseId
    );
  }

  state.salvageScrap = (state.salvageScrap ?? 0) + valuation.sellPrice;
  return { sold: true, scrapGained: valuation.sellPrice };
}

/**
 * Sells one unit of a consumable inventory item for its Scrap resale value.
 */
export function sellOwnedConsumableForScrap(
  state: OrionState,
  itemId: string
): { sold: boolean; scrapGained: number; reason?: string } {
  const slot = state.inventorySlots.find((s) => s.itemId === itemId && s.count > 0);
  if (!slot) {
    return { sold: false, scrapGained: 0, reason: 'No units in satchel.' };
  }
  const { sellPrice } = evaluateConsumablePrice(itemId, 1.0);
  slot.count = Math.max(0, slot.count - 1);
  if (slot.count === 0) {
    state.inventorySlots = state.inventorySlots.filter((s) => s.count > 0);
  }
  state.salvageScrap = (state.salvageScrap ?? 0) + sellPrice;
  return { sold: true, scrapGained: sellPrice };
}
