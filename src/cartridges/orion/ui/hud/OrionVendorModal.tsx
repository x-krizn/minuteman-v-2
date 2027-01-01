/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import { dispatchPickupToast } from '../../systems/stateStore';
import {
  CYCLOPEAN_VENDOR_SPRITE_CONFIGS,
  isCyclopeanVendorRoleId,
} from '../../database/enemies/belldor/cyclopse_vendor_sprites';
import {
  canForgeExteriorArmorPiece,
  EXTERIOR_ARMOR_BY_ID,
  FORGE_RECIPES,
  forgeExteriorArmorPieceAtCyclopeanForge,
  formatStatDeltaBadges,
  isArmorBlueprintUnlocked,
} from '../../database/equipment/exterior_armor_harmonics';
import {
  getWeaponDefinition,
  WEAPON_REGISTRY,
} from '../../database/equipment/weapons';
import { getItemDefinition } from '../../database/items';
import { ARMOR_BLUEPRINTS } from '../../database/items/blueprints';
import {
  acquireAdditionalWeaponCopy,
  ACTION_MODIFICATION_CATALOG,
  CHASSIS_HARDWARE_CATALOG,
  craftWeaponComponentToInventory,
  equipActionModification,
  exchangeInventoryGemstones,
  GEMSTONE_CATALOG,
  GEMSTONE_REGISTRY,
  generateEquipmentModWithGems,
  getBespokeComponentsForWeaponClass,
  getEquipmentDisplayName,
  getEquipmentMaxModSlots,
  getHardwareBaseWeight,
  getInventoryGemCount,
  getOwnedCraftedComponentCount,
  getOwnedEquipmentInstances,
  getOwnedLootedComponentCount,
  getOwnedWeaponCount,
  getWeaponInstanceEquipWeight,
  installBespokeWeaponComponent,
  installLoreBoundRelicOnLegendary,
  isEquipmentUnlocked,
  isLoreBoundRelicUnlocked,
  parseEquipmentInstanceId,
  RECIPE_GEMSTONE_TO_ID,
  removeBespokeWeaponComponent,
  removeLoreBoundRelicFromLegendary,
  resolveWeaponModificationProfile,
  unequipActionModification,
  unlockEquipmentItem,
  validateWeaponComponentInstallation,
} from '../../database/progression';
import {
  addOrionInventoryItem,
  advanceVendorRestockEpoch,
  countEquippedCopiesOfWeapon,
  evaluateConsumablePrice,
  evaluateEquipmentPowerAndPrice,
  getOrionGraphicsSettings,
  getOrRollVendorEquipmentStock,
  notifyOrionStateChange,
  ORION_VENDOR_PROFILES,
  sellOwnedConsumableForScrap,
  sellOwnedEquipmentForScrap,
  syncStateGates,
  VENDOR_CONSUMABLE_CATALOG,
} from '../../systems';
import { drawBase64Sprite } from '../../systems/render/spriteAtlasCache';
import {
  GemId,
  ModDomain,
  OrionState,
  OrionVendorModalId,
  WEAPON_CATEGORIES,
  WeaponCategory,
} from '../../types';
import { ANVIL_BASE64 } from '../../database/world/global/biomes/general/tiles/prop_pack_atlas';
import { SpriteCanvasIcon } from '../satchel/SatchelCanvases';
import {
  VendorCompareSlotKey,
  VendorEquippedSlotBar,
} from './VendorEquippedSlotBar';
import {
  resolveVendorCompareBaseline,
  VendorLoadoutItemRow,
} from './VendorLoadoutItemRow';

const ANVIL_FORGE_TABS: ReadonlyArray<OrionVendorModalId> = [
  'cyclopse_vendor_custom',
  'cyclopse_vendor_crafting',
  'cyclopse_vendor_magitech',
  'cyclopse_vendor_legendary',
];

/**
 * Props for `OrionVendorModal`, supplying live `OrionState`, the interacted `OrionVendorModalId`, optional Anvil Forge tabbed mode, and modal close callback. Supports the React overlay HUD.
 */
export interface OrionVendorModalProps {
  state: OrionState;
  initialVendorId: OrionVendorModalId;
  isAnvilForgeMode?: boolean;
  onClose: () => void;
}

const TOWN_VENDOR_GLYPHS: Record<string, { sigil: string; tag: string }> = {
  vendor_oswin: { sigil: '⚒', tag: 'SMITH' },
  vendor_mirella: { sigil: '⚗', tag: 'HERB' },
  vendor_aldous: { sigil: '◈', tag: 'LORE' },
  vendor_caelum: { sigil: '✠', tag: 'BELL' },
  vendor_scavenger: { sigil: '⚙', tag: 'TRADE' },
};

/**
 * Renders an animated 4-frame `16×16` Cyclopean Dwarf Vendor portrait for Forge specialists,
 * or a crisp Forge-matched merchant sigil badge for Town and Field vendors.
 */
const VendorHeaderPortrait: React.FC<{
  vendorId: OrionVendorModalId;
  accentColor: string;
  timeSec: number;
}> = ({ vendorId, accentColor, timeSec }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isCyclopean = isCyclopeanVendorRoleId(vendorId);

  useEffect(() => {
    if (!isCyclopean) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    const cfg = CYCLOPEAN_VENDOR_SPRITE_CONFIGS[vendorId];
    drawBase64Sprite(
      ctx,
      {
        ...cfg,
        renderWidth: 32,
        renderHeight: 32,
        anchor: 'center',
      },
      20,
      20,
      timeSec
    );
  }, [isCyclopean, vendorId, timeSec]);

  if (!isCyclopean) {
    const emblem = TOWN_VENDOR_GLYPHS[vendorId] || { sigil: '⚙', tag: 'SHOP' };
    return (
      <div
        className="w-10 h-10 rounded-xs bg-[#05070a] border flex flex-col items-center justify-center shrink-0"
        style={{ borderColor: accentColor }}
      >
        <span className="text-[15px] leading-none" style={{ color: accentColor }}>
          {emblem.sigil}
        </span>
        <span className="text-[7px] font-black tracking-wider text-[#94a3b8] mt-0.5">
          {emblem.tag}
        </span>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={40}
      height={40}
      className="w-10 h-10 rounded-xs bg-[#05070a] border border-[#334155] shrink-0"
    />
  );
};

/**
 * Dedicated in-world Cyclopean Vendor & Forge Modal (`Project Orion v2.1.2 Vendor & Forge Architecture Update`).
 * Supports keyboard, gamepad, virtual pad, and mouse/touch interaction across all four Cyclopean specialists.
 */
export const OrionVendorModal: React.FC<OrionVendorModalProps> = ({
  state,
  initialVendorId,
  isAnvilForgeMode = false,
  onClose,
}) => {
  const devMode = getOrionGraphicsSettings().devModeEnabled;
  const isCheatMode =
    state.room === '-4,0' || Boolean(state.bypassProgressionGates);

  const canonicalizeWeaponId = (id: string | null | undefined): string => {
    if (!id) return '';
    const { baseId } = parseEquipmentInstanceId(id);
    const wDef = getWeaponDefinition(baseId) || getWeaponDefinition(id);
    return wDef ? parseEquipmentInstanceId(wDef.id).baseId : baseId;
  };

  const [activeVendor, setActiveVendor] = useState<OrionVendorModalId>(initialVendorId);
  const [customSubTab, setCustomSubTab] = useState<
    'rotating' | 'consumables' | 'sell' | 'sandbox_armory'
  >('rotating');
  const [townSubTab, setTownSubTab] = useState<'rotating' | 'consumables' | 'sell'>('rotating');
  const [weaponClassFilter, setWeaponClassFilter] = useState<'ALL' | WeaponCategory>('ALL');
  const [compareSlot, setCompareSlot] = useState<VendorCompareSlotKey>('slot1');
  const compareBaseline = resolveVendorCompareBaseline(state, compareSlot);

  const [crafterSubTab, setCrafterSubTab] = useState<
    'weapon_components' | 'subsystems' | 'armor_forge' | 'action_mods'
  >('weapon_components');
  const [crafterDomainFilter, setCrafterDomainFilter] = useState<'ALL' | ModDomain>('ALL');
  const [crafterComponentView, setCrafterComponentView] = useState<'recipes' | 'stock'>(
    'recipes'
  );
  const [crafterActionModFilter, setCrafterActionModFilter] = useState<
    'all' | 'melee' | 'ranged' | 'mobility'
  >('all');
  const [crafterTargetWeaponId, setCrafterTargetWeaponId] = useState<string>(() =>
    canonicalizeWeaponId(
      state.equipmentSlots?.slot1 || state.equippedWeapons[0] || 'long_sword'
    )
  );
  const [crafterSlotFilter, setCrafterSlotFilter] = useState<string>('ALL');

  const [magitechSubTab, setMagitechSubTab] = useState<
    'gem_crucible' | 'purist_weapons' | 'manufacturer_modules'
  >('gem_crucible');
  const [gemInputCounts, setGemInputCounts] = useState<Partial<Record<GemId, number>>>({});
  const [targetGemId, setTargetGemId] = useState<GemId>('moonstone');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [, setRefresh] = useState(0);

  useEffect(() => {
    setActiveVendor(initialVendorId);
    setCustomSubTab('rotating');
    setTownSubTab('rotating');
  }, [initialVendorId]);

  const sayCtx = {
    say: (msg: string) => {
      state.toastText = msg;
      state.toastTimer = 2.8;
      setStatusBanner(msg);
    },
    onToast: (toast: Parameters<typeof dispatchPickupToast>[1]) => {
      dispatchPickupToast(state, toast);
    },
  };

  const isBorderTownDisfavor =
    state.room === '4,0' &&
    state.flags?.bedivere_ring_choice === 'taken' &&
    !state.flags?.border_town_raid_victory;
  const priceMarkupMult = isBorderTownDisfavor ? 1.25 : 1.0;

  const totalOwnedGems = GEMSTONE_CATALOG.reduce(
    (sum, g) => sum + getInventoryGemCount(state, g.id),
    0
  );

  const meta = ORION_VENDOR_PROFILES[activeVendor] || ORION_VENDOR_PROFILES.cyclopse_vendor_custom;
  const canSwitchAllVendorsInHub =
    Boolean(isAnvilForgeMode) ||
    (meta.isForgeSpecialist &&
      (state.room === '4,0' || state.room === '6,-1' || state.room === '-4,0' || devMode));

  const switchForgeTab = (nextId: OrionVendorModalId): void => {
    soundSystem.playSelect();
    setActiveVendor(nextId);
    state.activeVendorModal = nextId;
    setStatusBanner(null);
  };

  useEffect(() => {
    if (!canSwitchAllVendorsInHub) return;
    const onKeyDown = (ev: KeyboardEvent): void => {
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (ev.key === 'q' || ev.key === 'Q' || ev.key === '[') {
        const idx = ANVIL_FORGE_TABS.indexOf(activeVendor);
        if (idx >= 0) {
          ev.preventDefault();
          const prev =
            ANVIL_FORGE_TABS[(idx - 1 + ANVIL_FORGE_TABS.length) % ANVIL_FORGE_TABS.length];
          switchForgeTab(prev);
        }
      } else if (ev.key === 'e' || ev.key === 'E' || ev.key === ']') {
        const idx = ANVIL_FORGE_TABS.indexOf(activeVendor);
        if (idx >= 0) {
          ev.preventDefault();
          const next = ANVIL_FORGE_TABS[(idx + 1) % ANVIL_FORGE_TABS.length];
          switchForgeTab(next);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canSwitchAllVendorsInHub, activeVendor]);

  const equippedSlot1 = canonicalizeWeaponId(
    state.equipmentSlots?.slot1 || state.equippedWeapons[0]
  );
  const equippedSlot2 = canonicalizeWeaponId(
    state.equipmentSlots?.slot2 || state.equippedWeapons[1]
  );
  const equippedSlot3 = canonicalizeWeaponId(
    state.equipmentSlots?.slot3 || state.equippedWeapons[2]
  );

  const ownedWeaponList = Object.values(WEAPON_REGISTRY)
    .filter((w) => w.weaponTier !== 'legendary' && !w.isLegendary)
    .filter((w) => w.weaponTier !== 'unique' || (w.openDomains?.length ?? 0) > 0)
    .filter(
      (w) =>
        isCheatMode ||
        isEquipmentUnlocked(state, w.id) ||
        getOwnedEquipmentInstances(state, w.id).length > 0 ||
        w.id === equippedSlot1 ||
        w.id === equippedSlot2 ||
        w.id === equippedSlot3
    )
    .map((baseW) => {
      const slotBadge: 'MAIN' | 'SIDE' | 'AUX' | 'INV' =
        baseW.id === equippedSlot1
          ? 'MAIN'
          : baseW.id === equippedSlot2
            ? 'SIDE'
            : baseW.id === equippedSlot3
              ? 'AUX'
              : 'INV';
      const sortOrder =
        slotBadge === 'MAIN'
          ? 0
          : slotBadge === 'SIDE'
            ? 1
            : slotBadge === 'AUX'
              ? 2
              : 3;
      return { baseW, weaponId: baseW.id, slotBadge, sortOrder };
    })
    .sort((a, b) =>
      a.sortOrder !== b.sortOrder
        ? a.sortOrder - b.sortOrder
        : a.baseW.name.localeCompare(b.baseW.name)
    );

  const normalizedSelectedTargetId = canonicalizeWeaponId(crafterTargetWeaponId);
  const activeTargetWeaponEntry =
    ownedWeaponList.find((entry) => entry.weaponId === normalizedSelectedTargetId) ||
    ownedWeaponList[0] ||
    null;
  const activeTargetWeaponId =
    activeTargetWeaponEntry?.weaponId || normalizedSelectedTargetId || 'long_sword';
  const activeTargetWeaponDef =
    activeTargetWeaponEntry?.baseW ||
    getWeaponDefinition(activeTargetWeaponId) ||
    getWeaponDefinition(equippedSlot1 || 'long_sword');

  const activeRotatingStock = meta.usesRandomizedEquipmentStock
    ? getOrRollVendorEquipmentStock(state, activeVendor)
    : [];
  const availableRotatingCount = activeRotatingStock.filter((entry) => entry.stock > 0).length;

  const renderRotatingStockPanel = () => {
    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
        <VendorEquippedSlotBar
          state={state}
          selectedSlot={compareSlot}
          onSelectSlot={setCompareSlot}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xs bg-[#090d16] border border-[#1e293b] text-[9px] shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-black" style={{ color: meta.accentColor }}>
              LIMITED ROTATING STOCK · EPOCH #{state.vendorStockEpoch || 1}
            </span>
            <span className="text-[#e2e8f0] font-bold tabular-nums">
              · {availableRotatingCount}/{activeRotatingStock.length} IN STOCK
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[#94a3b8]">
              Restocks on Waystation rest or map change · Prices scale by PWR
            </span>
            {isCheatMode && (
              <button
                type="button"
                onClick={() => {
                  advanceVendorRestockEpoch(state);
                  soundSystem.playSelect();
                  sayCtx.say(`FORCED VENDOR RESTOCK (EPOCH #${state.vendorStockEpoch})`);
                  notifyOrionStateChange();
                  setRefresh((r) => r + 1);
                }}
                className="px-2 py-0.5 rounded-xs bg-[#1e1b4b] hover:bg-[#312e81] text-[#c4b5fd] border border-[#818cf8]/60 text-[9px] font-bold cursor-pointer whitespace-nowrap"
              >
                ↻ RESTOCK
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
          <div className="rounded-xs bg-[#090d14] border border-[#1e293b] divide-y divide-[#1e293b]">
            {activeRotatingStock.map((entry) => {
              const w = getWeaponDefinition(entry.weaponId);
              if (!w) return null;
              const ownedCount = getOwnedWeaponCount(state, w.id);
              const isOwned = isEquipmentUnlocked(state, w.id) || ownedCount > 0;
              const valuation = evaluateEquipmentPowerAndPrice(w.id, priceMarkupMult);
              const finalPrice = valuation.buyPrice;
              const isSoldOut = entry.stock <= 0;
              const canAfford = isCheatMode || (state.salvageScrap ?? 0) >= finalPrice;

              const actionNode = isSoldOut ? (
                <span className="text-[9px] font-black text-[#f87171] whitespace-nowrap">
                  SOLD OUT
                </span>
              ) : !isOwned ? (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    if (!canAfford) {
                      soundSystem.playMenuBeep();
                      return;
                    }
                    if (!isCheatMode) {
                      state.salvageScrap = Math.max(
                        0,
                        (state.salvageScrap ?? 0) - finalPrice
                      );
                    }
                    unlockEquipmentItem(state, w.id, sayCtx);
                    entry.stock = Math.max(0, entry.stock - 1);
                    soundSystem.playCoin();
                    sayCtx.say(
                      `PURCHASED ${w.name.toUpperCase()} (PWR ${valuation.powerScore}) FOR ${finalPrice} SCRAP`
                    );
                    notifyOrionStateChange();
                    setRefresh((r) => r + 1);
                  }}
                  className={`px-2.5 py-0.5 rounded-xs text-[9px] font-bold border whitespace-nowrap leading-none ${
                    canAfford
                      ? 'bg-[#052e16] hover:bg-[#14532d] text-[#86efac] border-[#22c55e]/60 cursor-pointer'
                      : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                  }`}
                >
                  BUY ITEM
                </button>
              ) : ownedCount < 2 ? (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    if (!canAfford) {
                      soundSystem.playMenuBeep();
                      return;
                    }
                    if (!isCheatMode) {
                      state.salvageScrap = Math.max(
                        0,
                        (state.salvageScrap ?? 0) - finalPrice
                      );
                    }
                    const ok = acquireAdditionalWeaponCopy(state, w.id, sayCtx);
                    if (ok) {
                      entry.stock = Math.max(0, entry.stock - 1);
                      soundSystem.playPowerup();
                      sayCtx.say(
                        `PURCHASED 2ND COPY OF ${w.name.toUpperCase()} FOR ${finalPrice} SCRAP`
                      );
                    } else {
                      soundSystem.playMenuBeep();
                    }
                    notifyOrionStateChange();
                    setRefresh((r) => r + 1);
                  }}
                  className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border whitespace-nowrap leading-none ${
                    canAfford
                      ? 'bg-[#082f49] hover:bg-[#0c4a6e] text-[#7dd3fc] border-[#38bdf8]/60 cursor-pointer'
                      : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                  }`}
                >
                  + 2ND COPY
                </button>
              ) : (
                <span className="text-[9px] font-bold text-[#86efac] whitespace-nowrap">
                  2/2 OWNED
                </span>
              );

              return (
                <VendorLoadoutItemRow
                  key={`${activeVendor}-${state.vendorStockEpoch || 1}-${entry.weaponId}`}
                  state={state}
                  weaponId={w.id}
                  baseline={compareBaseline}
                  statusTag={
                    isSoldOut
                      ? 'SOLD OUT'
                      : `${entry.stock}/${entry.maxStock} IN STOCK`
                  }
                  statusTagClassName={
                    isSoldOut ? 'text-[#f87171]' : 'text-[#86efac]'
                  }
                  dimmed={isSoldOut}
                  rowClassName={
                    isSoldOut
                      ? 'bg-[#05070a]/75'
                      : isOwned
                        ? 'bg-[#0f172a]/70 hover:bg-[#1e293b]/70'
                        : 'hover:bg-[#1e293b]/70'
                  }
                  metaLine={
                    <span>
                      <b className="text-[#ffd27d]">
                        {finalPrice} SCRAP{isBorderTownDisfavor ? ' (+25%)' : ''}
                      </b>
                      {' · '}
                      <span className="text-[#7dd3fc]">{valuation.powerTierLabel}</span>
                      {' · '}Owned: <b className="text-[#fde047]">{ownedCount}/2</b>
                      {' · '}Resale: {valuation.sellPrice}
                      {w.category ? ` · ${w.category}` : ''}
                    </span>
                  }
                  actionNode={actionNode}
                />
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderConsumablesPanel = (consumableIds: readonly string[]) => {
    const allowedSet = new Set(consumableIds);
    const items = VENDOR_CONSUMABLE_CATALOG.filter((entry) => allowedSet.has(entry.id));
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
        {items.map((entry) => {
          const itemDef = getItemDefinition(entry.id);
          const { buyPrice: finalPrice } = evaluateConsumablePrice(entry.id, priceMarkupMult);
          const canAfford = isCheatMode || (state.salvageScrap ?? 0) >= finalPrice;
          const invSlot = state.inventorySlots.find((s) => s.itemId === entry.id);
          const currentCount =
            entry.id === 'booster_kit'
              ? state.hasBoosterKit
                ? 1
                : 0
              : invSlot?.count || 0;

          return (
            <div
              key={entry.id}
              className="p-2.5 rounded-xs bg-[#090d16] border border-[#1e293b] flex flex-col justify-between gap-1.5"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-[#fde047]">
                    {itemDef?.name || entry.id}
                  </span>
                  <span className="text-[9px] text-[#94a3b8]">
                    Owned: <b className="text-[#f8fafc]">{currentCount}</b>
                  </span>
                </div>
                <div className="text-[9px] text-[#7dd3fc]">{entry.categoryLabel}</div>
                <div className="text-[9px] text-[#cbd5e1] mt-0.5">
                  {itemDef?.description || 'Field tactical supply.'}
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#1e293b]">
                <span className="text-[9px] font-bold text-[#ffd27d]">
                  {finalPrice} SCRAP
                  {isBorderTownDisfavor ? ' (+25%)' : ''}
                </span>
                <button
                  type="button"
                  disabled={
                    !canAfford ||
                    (entry.id === 'booster_kit' && Boolean(state.hasBoosterKit))
                  }
                  onClick={() => {
                    if (!canAfford) {
                      soundSystem.playMenuBeep();
                      return;
                    }
                    if (!isCheatMode) {
                      state.salvageScrap = Math.max(
                        0,
                        (state.salvageScrap ?? 0) - finalPrice
                      );
                    }
                    if (entry.id === 'booster_kit') {
                      state.hasBoosterKit = true;
                    }
                    addOrionInventoryItem(state, entry.id, 1);
                    soundSystem.playCoin();
                    sayCtx.say(
                      `PURCHASED ${(itemDef?.name || entry.id).toUpperCase()} FOR ${finalPrice} SCRAP`
                    );
                    notifyOrionStateChange();
                    setRefresh((r) => r + 1);
                  }}
                  className={`px-2.5 py-0.5 rounded-xs text-[9px] font-bold border ${
                    entry.id === 'booster_kit' && state.hasBoosterKit
                      ? 'bg-[#1e293b] text-[#fde047] border-[#475569] cursor-default'
                      : canAfford
                        ? 'bg-[#052e16] hover:bg-[#14532d] text-[#86efac] border-[#22c55e]/60 cursor-pointer'
                        : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                  }`}
                >
                  {entry.id === 'booster_kit' && state.hasBoosterKit
                    ? 'INSTALLED'
                    : 'PURCHASE ×1'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderSellPanel = () => {
    const ownedEquipment = Object.values(WEAPON_REGISTRY)
      .filter((w) => w.weaponTier !== 'legendary' && !w.isLegendary)
      .filter((w) => getOwnedWeaponCount(state, w.id) > 0 || isEquipmentUnlocked(state, w.id))
      .map((w) => {
        const ownedCount = Math.max(
          getOwnedWeaponCount(state, w.id),
          isEquipmentUnlocked(state, w.id) ? 1 : 0
        );
        const equippedCopies = countEquippedCopiesOfWeapon(state, w.id);
        const valuation = evaluateEquipmentPowerAndPrice(w.id, 1.0);
        return { w, ownedCount, equippedCopies, valuation };
      })
      .sort((a, b) => b.valuation.powerScore - a.valuation.powerScore);

    const sellableConsumables = state.inventorySlots.filter((slot) => {
      if (slot.count <= 0) return false;
      const def = getItemDefinition(slot.itemId);
      if (!def) return false;
      return def.category === 'consumable' || def.category === 'valuable';
    });

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
        <VendorEquippedSlotBar
          state={state}
          selectedSlot={compareSlot}
          onSelectSlot={setCompareSlot}
        />

        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <span className="text-[10px] font-black tracking-wider text-[#fde047]">
                SELL OWNED EQUIPMENT (POWER-SCALED SCRAP PAYOUT)
              </span>
              <span className="text-[9px] text-[#94a3b8]">
                Equipped copies are protected — unequip in Satchel to sell your last copy
              </span>
            </div>
            {ownedEquipment.length === 0 ? (
              <div className="p-3 rounded-xs bg-[#090d16] border border-[#1e293b] text-[10px] text-[#94a3b8]">
                No sellable equipment in your armory.
              </div>
            ) : (
              <div className="rounded-xs bg-[#090d14] border border-[#1e293b] divide-y divide-[#1e293b]">
                {ownedEquipment.map(({ w, ownedCount, equippedCopies, valuation }) => {
                  const canSell = ownedCount > equippedCopies;
                  return (
                    <VendorLoadoutItemRow
                      key={`sell-eq-${w.id}`}
                      state={state}
                      weaponId={w.id}
                      baseline={compareBaseline}
                      statusTag={
                        equippedCopies > 0
                          ? `${equippedCopies} EQUIPPED`
                          : undefined
                      }
                      statusTagClassName="text-[#38bdf8]"
                      rowClassName={
                        canSell
                          ? 'hover:bg-[#1e293b]/70'
                          : 'bg-[#05070a]/75 opacity-80'
                      }
                      metaLine={
                        <span>
                          <b className="text-[#86efac]">
                            RESALE +{valuation.sellPrice} SCRAP
                          </b>
                          {' · '}Owned: <b className="text-[#f8fafc]">{ownedCount}</b>
                          {w.category ? ` · ${w.category}` : ''}
                        </span>
                      }
                      actionNode={
                        <button
                          type="button"
                          disabled={!canSell}
                          onClick={() => {
                            const res = sellOwnedEquipmentForScrap(state, w.id);
                            if (res.sold) {
                              soundSystem.playCoin();
                              sayCtx.say(
                                `SOLD ${w.name.toUpperCase()} FOR +${res.scrapGained} SCRAP`
                              );
                              notifyOrionStateChange();
                              setRefresh((r) => r + 1);
                            } else {
                              soundSystem.playMenuBeep();
                              if (res.reason) sayCtx.say(res.reason.toUpperCase());
                            }
                          }}
                          className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border whitespace-nowrap leading-none ${
                            canSell
                              ? 'bg-[#451a03] hover:bg-[#78350f] text-[#fde047] border-[#f59e0b]/70 cursor-pointer'
                              : 'bg-[#05070a] text-[#64748b] border-[#1e293b] cursor-not-allowed'
                          }`}
                        >
                          {canSell ? `SELL (+${valuation.sellPrice})` : 'EQUIPPED'}
                        </button>
                      }
                    />
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <div className="text-[10px] font-black tracking-wider text-[#7dd3fc] mb-1.5">
              SELL FIELD CONSUMABLES &amp; SALVAGE ITEMS
            </div>
            {sellableConsumables.length === 0 ? (
              <div className="p-3 rounded-xs bg-[#090d16] border border-[#1e293b] text-[10px] text-[#94a3b8]">
                No surplus consumables or trade goods in satchel.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {sellableConsumables.map((slot) => {
                  const def = getItemDefinition(slot.itemId);
                  const { sellPrice } = evaluateConsumablePrice(slot.itemId, 1.0);
                  return (
                    <div
                      key={`sell-item-${slot.itemId}`}
                      className="p-2 rounded-xs bg-[#090d16] border border-[#1e293b] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-[#e2e8f0] truncate">
                          {def?.name || slot.itemId}
                        </div>
                        <div className="text-[9px] text-[#94a3b8]">
                          Qty: <b className="text-[#f8fafc]">{slot.count}</b> · +{sellPrice} SCRAP ea
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = sellOwnedConsumableForScrap(state, slot.itemId);
                          if (res.sold) {
                            soundSystem.playCoin();
                            sayCtx.say(
                              `SOLD ${(def?.name || slot.itemId).toUpperCase()} FOR +${res.scrapGained} SCRAP`
                            );
                            notifyOrionStateChange();
                            setRefresh((r) => r + 1);
                          } else {
                            soundSystem.playMenuBeep();
                          }
                        }}
                        className="px-2 py-0.5 rounded-xs text-[9px] font-bold border bg-[#451a03] hover:bg-[#78350f] text-[#fde047] border-[#f59e0b]/70 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        SELL ×1 (+{sellPrice})
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <aside
      data-universal-menu="true"
      aria-label={meta.fullTitle}
      className="absolute inset-0 z-40 pointer-events-auto bg-[#05070a]/96 backdrop-blur-xs flex flex-col p-2.5 sm:p-3 overflow-hidden select-none font-mono text-[#e2e8f0]"
    >
      {/* Top Vendor Header & Animated 64x16 Portrait / Anvil Emblem */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 p-2 ${canSwitchAllVendorsInHub ? 'mb-1.5' : 'mb-2'} rounded-xs bg-[#090d16] border ${meta.borderClass} shrink-0`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isAnvilForgeMode ? (
            <div className="w-10 h-10 rounded-xs bg-[#05070a] border border-[#f59e0b]/70 shrink-0 flex items-center justify-center">
              <img
                src={ANVIL_BASE64}
                alt="Forge Anvil"
                className="w-7 h-7 object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          ) : (
            <VendorHeaderPortrait
              vendorId={activeVendor}
              accentColor={meta.accentColor}
              timeSec={state.t || 0}
            />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-[12px]">
              <span
                className="font-black tracking-wider truncate"
                style={{ color: meta.accentColor }}
              >
                {isAnvilForgeMode ? `FORGE ANVIL · ${meta.fullTitle}` : meta.fullTitle}
              </span>
              <span className="text-[#475569]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#ffd27d] text-[10px] font-bold tabular-nums whitespace-nowrap">
                Scrap {isCheatMode ? '∞' : state.salvageScrap}
              </span>
              <span className="text-[#475569]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#e9d5ff] text-[10px] font-bold tabular-nums whitespace-nowrap">
                Gems {isCheatMode ? '∞' : totalOwnedGems}
              </span>
            </div>
            <div className="text-[9px] text-[#94a3b8] truncate">{meta.subtitle}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-menu-back="true"
            onClick={() => {
              soundSystem.playMenuBeep();
              onClose();
            }}
            className="px-2.5 py-1 bg-[#1e293b] hover:bg-[#334155] text-[#facc15] border border-[#475569] rounded-xs text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#facc15]"
          >
            ✕ CLOSE [B]
          </button>
        </div>
      </div>

      {/* Unified 4-Tab Cyclopean Forge Anvil Switcher Bar */}
      {canSwitchAllVendorsInHub && (
        <div
          role="tablist"
          aria-label="Cyclopean Forge Disciplines"
          className="flex items-center justify-between gap-2 p-1 mb-2 rounded-xs bg-[#090d16] border border-[#1e293b] shrink-0 overflow-x-auto"
        >
          <div className="flex items-center gap-1 min-w-0">
            {ANVIL_FORGE_TABS.map((vId) => {
              const isSelected = activeVendor === vId;
              const tabProfile = ORION_VENDOR_PROFILES[vId];
              return (
                <button
                  key={`forge-tab-${vId}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => switchForgeTab(vId)}
                  className={`px-2.5 py-1.5 rounded-xs text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f59e0b] ${
                    isSelected
                      ? 'bg-[#f59e0b] text-[#05070a]'
                      : 'bg-transparent text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#1e293b]/70'
                  }`}
                >
                  {tabProfile.shortTitle}
                </button>
              );
            })}
          </div>
          <span className="hidden md:inline text-[9px] text-[#64748b] whitespace-nowrap shrink-0 pr-1.5">
            Q / E Switch Tab
          </span>
        </div>
      )}

      {statusBanner && (
        <div className="px-2.5 py-1 mb-1.5 rounded-xs bg-[#0f172a] border border-[#fde047]/60 text-[10px] font-bold text-[#fde047] shrink-0">
          ✦ {statusBanner}
        </div>
      )}

      {/* ==========================================================================
          TOWN & FIELD VENDORS (Full Forge-Style Buy/Sell Menu + 4–6 Rotating Stock)
         ========================================================================== */}
      {!meta.isForgeSpecialist && (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          {isBorderTownDisfavor && (
            <div className="px-2.5 py-1 rounded-xs bg-[#450a0a] border border-[#ef4444]/70 text-[9px] font-bold text-[#fca5a5] shrink-0">
              ⚠ BORDER TOWN FACTION PENALTY (+25% SCRAP MARKUP): You took Sir Bedivere’s Signet Ring
              and have not yet resolved the Border Town Orc Invasion.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-1.5 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setTownSubTab('rotating');
                }}
                className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                  townSubTab === 'rotating'
                    ? 'bg-[#fde047] text-[#05070a] border-[#ffd27d]'
                    : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
                }`}
              >
                BUY · ROTATING GEAR ({availableRotatingCount}/{activeRotatingStock.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setTownSubTab('consumables');
                }}
                className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                  townSubTab === 'consumables'
                    ? 'bg-[#38bdf8] text-[#05070a] border-[#7dd3fc]'
                    : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
                }`}
              >
                BUY · FIELD SUPPLIES ({meta.consumableIds.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setTownSubTab('sell');
                }}
                className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                  townSubTab === 'sell'
                    ? 'bg-[#f59e0b] text-[#05070a] border-[#fbbf24]'
                    : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
                }`}
              >
                SELL GEAR &amp; ITEMS
              </button>
            </div>
            <span className="text-[9px] text-[#94a3b8] hidden md:inline">
              {meta.locationLabel}
            </span>
          </div>

          {townSubTab === 'consumables' ? (
            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              {renderConsumablesPanel(meta.consumableIds)}
            </div>
          ) : townSubTab === 'rotating' ? (
            renderRotatingStockPanel()
          ) : (
            renderSellPanel()
          )}
        </div>
      )}

      {/* ==========================================================================
          VENDOR 1: CYCLOPEAN CUSTOM OUTFITTER (cyclopse_vendor_custom)
         ========================================================================== */}
      {activeVendor === 'cyclopse_vendor_custom' && (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          {isBorderTownDisfavor && (
            <div className="px-2.5 py-1 rounded-xs bg-[#450a0a] border border-[#ef4444]/70 text-[9px] font-bold text-[#fca5a5] shrink-0">
              ⚠ BORDER TOWN FACTION PENALTY (+25% SCRAP MARKUP): You took Sir Bedivere’s Signet Ring
              and have not yet resolved the Border Town Orc Invasion.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-1.5 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setCustomSubTab('rotating');
                }}
                className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                  customSubTab === 'rotating'
                    ? 'bg-[#38bdf8] text-[#05070a] border-[#7dd3fc]'
                    : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
                }`}
              >
                BUY · ROTATING GEAR ({availableRotatingCount}/{activeRotatingStock.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setCustomSubTab('consumables');
                }}
                className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                  customSubTab === 'consumables'
                    ? 'bg-[#38bdf8] text-[#05070a] border-[#7dd3fc]'
                    : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
                }`}
              >
                BUY · FIELD KITS ({meta.consumableIds.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setCustomSubTab('sell');
                }}
                className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                  customSubTab === 'sell'
                    ? 'bg-[#f59e0b] text-[#05070a] border-[#fbbf24]'
                    : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
                }`}
              >
                SELL GEAR &amp; ITEMS
              </button>
              {isCheatMode && (
                <button
                  type="button"
                  onClick={() => {
                    soundSystem.playSelect();
                    setCustomSubTab('sandbox_armory');
                  }}
                  className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                    customSubTab === 'sandbox_armory'
                      ? 'bg-[#c084fc] text-[#05070a] border-[#e9d5ff]'
                      : 'bg-[#090d16] text-[#c4b5fd] border-[#312e81]'
                  }`}
                >
                  SANDBOX CATALOG (ALL 8 CLASSES)
                </button>
              )}
            </div>

            {customSubTab === 'sandbox_armory' && isCheatMode && (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setWeaponClassFilter('ALL')}
                  className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer ${
                    weaponClassFilter === 'ALL'
                      ? 'bg-[#fde047] text-[#05070a] border-[#ffd27d]'
                      : 'bg-[#05070a] text-[#94a3b8] border-[#1e293b]'
                  }`}
                >
                  ALL 8 CLASSES
                </button>
                {WEAPON_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      soundSystem.playSelect();
                      setWeaponClassFilter(cat);
                    }}
                    className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer ${
                      weaponClassFilter === cat
                        ? 'bg-[#fde047] text-[#05070a] border-[#ffd27d]'
                        : 'bg-[#05070a] text-[#94a3b8] border-[#1e293b]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {customSubTab === 'consumables' ? (
            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              {renderConsumablesPanel(meta.consumableIds)}
            </div>
          ) : customSubTab === 'rotating' ? (
            renderRotatingStockPanel()
          ) : customSubTab === 'sell' ? (
            renderSellPanel()
          ) : (
            <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
              <VendorEquippedSlotBar
                state={state}
                selectedSlot={compareSlot}
                onSelectSlot={setCompareSlot}
              />
              <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
                {(() => {
                  const filteredSandboxWeapons = Object.values(WEAPON_REGISTRY)
                    .filter((w) => w.weaponTier === 'customizable')
                    .filter(
                      (w) =>
                        weaponClassFilter === 'ALL' || w.category === weaponClassFilter
                    );
                  if (filteredSandboxWeapons.length === 0) {
                    return (
                      <div className="p-3 rounded-xs bg-[#090d16] border border-[#1e293b] text-[10px] text-[#94a3b8]">
                        No customizable equipment matches the selected class filter.
                      </div>
                    );
                  }
                  return (
                    <div className="rounded-xs bg-[#090d14] border border-[#1e293b] divide-y divide-[#1e293b]">
                      {filteredSandboxWeapons.map((w) => {
                        const ownedCount = getOwnedWeaponCount(state, w.id);
                        const isOwned =
                          isEquipmentUnlocked(state, w.id) || ownedCount > 0;
                        const valuation = evaluateEquipmentPowerAndPrice(
                          w.id,
                          priceMarkupMult
                        );
                        const finalPrice = valuation.buyPrice;

                        return (
                          <VendorLoadoutItemRow
                            key={w.id}
                            state={state}
                            weaponId={w.id}
                            baseline={compareBaseline}
                            rowClassName={
                              isOwned
                                ? 'bg-[#0f172a]/70 hover:bg-[#1e293b]/70'
                                : 'hover:bg-[#1e293b]/70'
                            }
                            metaLine={
                              <span>
                                <b className="text-[#ffd27d]">
                                  {finalPrice} SCRAP
                                </b>
                                {' · '}Owned:{' '}
                                <b className="text-[#fde047]">{ownedCount}/2</b>
                                {w.category ? ` · ${w.category}` : ''}
                                {w.description ? ` · ${w.description}` : ''}
                              </span>
                            }
                            actionNode={
                              !isOwned ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    unlockEquipmentItem(state, w.id, sayCtx);
                                    soundSystem.playCoin();
                                    sayCtx.say(
                                      `UNLOCKED ${w.name.toUpperCase()} (SANDBOX)`
                                    );
                                    notifyOrionStateChange();
                                    setRefresh((r) => r + 1);
                                  }}
                                  className="px-2 py-0.5 rounded-xs text-[9px] font-bold border bg-[#052e16] hover:bg-[#14532d] text-[#86efac] border-[#22c55e]/60 cursor-pointer whitespace-nowrap leading-none"
                                >
                                  UNLOCK FRAME
                                </button>
                              ) : ownedCount < 2 ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const ok = acquireAdditionalWeaponCopy(
                                      state,
                                      w.id,
                                      sayCtx
                                    );
                                    if (ok) soundSystem.playPowerup();
                                    else soundSystem.playMenuBeep();
                                    notifyOrionStateChange();
                                    setRefresh((r) => r + 1);
                                  }}
                                  className="px-2 py-0.5 rounded-xs text-[9px] font-bold border bg-[#082f49] hover:bg-[#0c4a6e] text-[#7dd3fc] border-[#38bdf8]/60 cursor-pointer whitespace-nowrap leading-none"
                                >
                                  + 2ND COPY
                                </button>
                              ) : (
                                <span className="text-[9px] font-bold text-[#86efac] whitespace-nowrap">
                                  2/2 OWNED
                                </span>
                              )
                            }
                          />
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==========================================================================
          VENDOR 2: CYCLOPEAN MASTER CRAFTER (cyclopse_vendor_crafting)
         ========================================================================== */}
      {activeVendor === 'cyclopse_vendor_crafting' && (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setCrafterSubTab('weapon_components');
              }}
              className={`px-2 py-1 rounded-xs text-[9px] sm:text-[10px] font-bold border cursor-pointer truncate ${
                crafterSubTab === 'weapon_components'
                  ? 'bg-[#fb923c] text-[#05070a] border-[#fdba74]'
                  : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
              }`}
            >
              WEAPON COMPONENTS (29)
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setCrafterSubTab('subsystems');
              }}
              className={`px-2 py-1 rounded-xs text-[9px] sm:text-[10px] font-bold border cursor-pointer truncate ${
                crafterSubTab === 'subsystems'
                  ? 'bg-[#fb923c] text-[#05070a] border-[#fdba74]'
                  : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
              }`}
            >
              CHASSIS SUB-SYSTEMS (17)
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setCrafterSubTab('armor_forge');
              }}
              className={`px-2 py-1 rounded-xs text-[9px] sm:text-[10px] font-bold border cursor-pointer truncate ${
                crafterSubTab === 'armor_forge'
                  ? 'bg-[#fb923c] text-[#05070a] border-[#fdba74]'
                  : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
              }`}
            >
              ARMOR FORGE (12)
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setCrafterSubTab('action_mods');
              }}
              className={`px-2 py-1 rounded-xs text-[9px] sm:text-[10px] font-bold border cursor-pointer truncate ${
                crafterSubTab === 'action_mods'
                  ? 'bg-[#fb923c] text-[#05070a] border-[#fdba74]'
                  : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
              }`}
            >
              ACTION MODS
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            {crafterSubTab === 'weapon_components' &&
              (() => {
                const activeProfile = activeTargetWeaponDef
                  ? resolveWeaponModificationProfile(state, activeTargetWeaponId)
                  : null;
                const activeWeight = activeTargetWeaponDef
                  ? getWeaponInstanceEquipWeight(activeTargetWeaponId, state)
                  : 0;
                const maxOpenSlots = activeProfile
                  ? activeProfile.openDomains.length
                  : 3;
                const installedCount = activeProfile
                  ? activeProfile.slots.filter((s) => Boolean(s.component)).length
                  : 0;

                const allClassParts = activeTargetWeaponDef
                  ? getBespokeComponentsForWeaponClass(
                      activeTargetWeaponDef.category || 'Blades: Straight'
                    )
                  : [];

                const visibleParts = allClassParts
                  .filter((p) => {
                    if (crafterComponentView === 'recipes') {
                      return p.acquisitionSource === 'CRAFTED';
                    }
                    const ownedStock =
                      p.acquisitionSource === 'LOOTED'
                        ? getOwnedLootedComponentCount(state, p.id)
                        : getOwnedCraftedComponentCount(state, p.id);
                    const installedOnTarget = Boolean(
                      activeProfile?.slots.some((s) => s.component?.id === p.id)
                    );
                    return ownedStock > 0 || installedOnTarget;
                  })
                  .filter(
                    (p) =>
                      crafterDomainFilter === 'ALL' || p.domain === crafterDomainFilter
                  );

                return (
                  <div className="space-y-2">
                    <div className="p-2 rounded-xs bg-[#090d16] border border-[#334155] space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[9px] font-bold text-[#fde047]">
                          SELECT OWNED WEAPON TO MODIFY IN PLACE ({ownedWeaponList.length} OWNED):
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          <div className="flex gap-0.5 mr-1">
                            <button
                              type="button"
                              onClick={() => {
                                soundSystem.playSelect();
                                setCrafterComponentView('recipes');
                              }}
                              className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer ${
                                crafterComponentView === 'recipes'
                                  ? 'bg-[#fb923c] text-[#05070a] border-[#fdba74]'
                                  : 'bg-[#05070a] text-[#94a3b8] border-[#1e293b]'
                              }`}
                            >
                              FORGE RECIPES
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundSystem.playSelect();
                                setCrafterComponentView('stock');
                              }}
                              className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer ${
                                crafterComponentView === 'stock'
                                  ? 'bg-[#22c55e] text-[#05070a] border-[#86efac]'
                                  : 'bg-[#05070a] text-[#94a3b8] border-[#1e293b]'
                              }`}
                            >
                              OWNED STOCK
                            </button>
                          </div>
                          {(['ALL', 'CONTACT', 'DELIVERY', 'REGULATION'] as const).map(
                            (dom) => (
                              <button
                                key={dom}
                                type="button"
                                onClick={() => setCrafterDomainFilter(dom)}
                                className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer ${
                                  crafterDomainFilter === dom
                                    ? 'bg-[#38bdf8] text-[#05070a] border-[#7dd3fc]'
                                    : 'bg-[#05070a] text-[#94a3b8] border-[#1e293b]'
                                }`}
                              >
                                {dom}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      {ownedWeaponList.length === 0 ? (
                        <div className="text-[9px] text-[#94a3b8] py-1">
                          No modifiable owned weapons available. Requisition a Custom or open-domain Magitech weapon first.
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                          {ownedWeaponList.map(({ weaponId, slotBadge }) => {
                            const isSel = activeTargetWeaponId === weaponId;
                            const wProfile = resolveWeaponModificationProfile(
                              state,
                              weaponId
                            );
                            const wModCount = wProfile.slots.filter((s) =>
                              Boolean(s.component)
                            ).length;
                            const wMaxSlots = wProfile.openDomains.length;
                            const badgeColor =
                              slotBadge === 'MAIN'
                                ? 'bg-[#422006] text-[#fde047] border-[#facc15]/50'
                                : slotBadge === 'SIDE'
                                  ? 'bg-[#082f49] text-[#7dd3fc] border-[#38bdf8]/50'
                                  : slotBadge === 'AUX'
                                    ? 'bg-[#2e1065] text-[#d8b4fe] border-[#a855f7]/50'
                                    : 'bg-[#1e293b] text-[#94a3b8] border-[#334155]';
                            return (
                              <button
                                key={weaponId}
                                type="button"
                                onClick={() => {
                                  soundSystem.playSelect();
                                  setCrafterTargetWeaponId(weaponId);
                                }}
                                className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer flex items-center gap-1 ${
                                  isSel
                                    ? 'bg-[#172554] text-[#fde047] border-[#fde047]'
                                    : 'bg-[#05070a] text-[#cbd5e1] border-[#1e293b] hover:border-[#475569]'
                                }`}
                              >
                                <span
                                  className={`px-1 rounded-[2px] text-[8px] font-black border ${badgeColor}`}
                                >
                                  {slotBadge}
                                </span>
                                <span>
                                  {getEquipmentDisplayName(weaponId, state)}
                                </span>
                                {wModCount > 0 && (
                                  <span className="text-[8px] text-[#86efac]">
                                    [{wModCount}/{wMaxSlots}]
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {activeTargetWeaponDef && activeProfile && (
                      <div className="p-2 rounded-xs bg-[#0b1120] border border-[#38bdf8]/50 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-black text-[#f8fafc]">
                              {activeProfile.semanticDisplayName}
                            </span>
                            <span
                              className={`px-1.5 py-0.2 rounded-[2px] text-[8px] font-black border ${
                                installedCount > 0
                                  ? 'bg-[#052e16] text-[#86efac] border-[#22c55e]/60'
                                  : 'bg-[#1e293b] text-[#94a3b8] border-[#334155]'
                              }`}
                            >
                              {installedCount > 0
                                ? `MODIFIED IN PLACE (${installedCount}/${maxOpenSlots})`
                                : `FACTORY STOCK (0/${maxOpenSlots})`}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-bold">
                            <span className="text-[#7dd3fc]">
                              {activeTargetWeaponDef.category}
                            </span>
                            <span className="text-[#64748b]">·</span>
                            <span className="text-[#ffd27d]">{activeWeight} WT</span>
                            <span className="text-[#64748b]">·</span>
                            <span className="text-[#e9d5ff] uppercase">
                              {activeProfile.effectiveDamageType}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                          {([0, 1, 2] as const).map((slotIdx) => {
                            const slotState = activeProfile.slots[slotIdx];
                            const canonicalDom: ModDomain =
                              slotIdx === 0
                                ? 'CONTACT'
                                : slotIdx === 1
                                  ? 'DELIVERY'
                                  : 'REGULATION';
                            const isSealed =
                              activeTargetWeaponDef.weaponTier === 'unique' &&
                              !activeProfile.openDomains.includes(canonicalDom);
                            const installedComp = slotState?.component || null;

                            return (
                              <div
                                key={slotIdx}
                                className={`px-2 py-1 rounded-xs border flex items-center justify-between gap-1 ${
                                  installedComp
                                    ? 'bg-[#172554]/70 border-[#fde047]/60'
                                    : isSealed
                                      ? 'bg-[#05070a]/60 border-[#1e293b] opacity-60'
                                      : 'bg-[#05070a] border-[#1e293b]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-[8px] font-bold text-[#94a3b8]">
                                    SLOT {slotIdx + 1} · {installedComp ? installedComp.domain : canonicalDom}
                                  </div>
                                  <div className="text-[9px] font-bold text-[#e2e8f0] truncate">
                                    {installedComp
                                      ? installedComp.name
                                      : isSealed
                                        ? 'SEALED BY FACTORY'
                                        : 'Empty Open Mount'}
                                  </div>
                                </div>
                                {installedComp && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = removeBespokeWeaponComponent(
                                        state,
                                        activeTargetWeaponId,
                                        slotIdx,
                                        sayCtx
                                      );
                                      if (res) {
                                        soundSystem.playSelect();
                                        syncStateGates(state);
                                        setCrafterTargetWeaponId(res);
                                        notifyOrionStateChange();
                                        setRefresh((r) => r + 1);
                                      } else {
                                        soundSystem.playMenuBeep();
                                      }
                                    }}
                                    className="px-1.5 py-0.5 rounded-xs text-[8px] font-black border bg-[#450a0a] hover:bg-[#7f1d1d] text-[#fca5a5] border-[#ef4444]/60 cursor-pointer shrink-0"
                                  >
                                    STRIP
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {activeTargetWeaponDef && activeProfile && (
                      visibleParts.length === 0 ? (
                        <div className="p-3 rounded-xs bg-[#090d16] border border-[#1e293b] text-[10px] text-[#94a3b8]">
                          No forged or salvaged components in stock for{' '}
                          <b className="text-[#e2e8f0]">{activeTargetWeaponDef.category}</b>.
                          Switch to <b className="text-[#fb923c]">FORGE RECIPES</b> to craft one
                          into inventory or mount directly.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {visibleParts.map((part) => {
                            const canonicalSlot = (
                              part.domain === 'CONTACT'
                                ? 0
                                : part.domain === 'DELIVERY'
                                  ? 1
                                  : 2
                            ) as 0 | 1 | 2;
                            const existingSlot = activeProfile.slots.find(
                              (s) => s.component?.domain === part.domain
                            );
                            const targetSlot = existingSlot
                              ? existingSlot.slotIndex
                              : canonicalSlot;
                            const validation = validateWeaponComponentInstallation(
                              state,
                              activeTargetWeaponId,
                              targetSlot,
                              part.id
                            );
                            const isInstalled = activeProfile.slots.some(
                              (s) => s.component?.id === part.id
                            );
                            const recipe = part.recipe;
                            const isCrafted =
                              part.acquisitionSource === 'CRAFTED' &&
                              Boolean(recipe);
                            const ownedStockCount = isCrafted
                              ? getOwnedCraftedComponentCount(state, part.id)
                              : getOwnedLootedComponentCount(state, part.id);
                            const hasStock = ownedStockCount > 0;
                            const gemId = recipe
                              ? RECIPE_GEMSTONE_TO_ID[recipe.gemstoneType]
                              : null;
                            const ownedGemCount = gemId
                              ? getInventoryGemCount(state, gemId)
                              : 0;
                            const hasScrap =
                              isCheatMode ||
                              !recipe ||
                              (state.salvageScrap || 0) >= recipe.scrapCost;
                            const hasGems =
                              isCheatMode ||
                              !recipe ||
                              ownedGemCount >= recipe.gemstoneCount;
                            const canAffordForge = isCrafted && hasScrap && hasGems;
                            const canMount =
                              !isInstalled &&
                              validation.valid &&
                              (isCheatMode || hasStock || canAffordForge);

                            const blockedReason = isInstalled
                              ? null
                              : !validation.valid
                                ? validation.reason
                                : !hasStock && isCrafted && recipe && !hasScrap
                                  ? `Need ${recipe.scrapCost} Scrap (have ${state.salvageScrap || 0})`
                                  : !hasStock && isCrafted && recipe && !hasGems
                                    ? `Need ${recipe.gemstoneCount}× ${recipe.gemstoneType} (have ${ownedGemCount})`
                                    : !hasStock && !isCrafted
                                      ? 'No salvaged copy in inventory'
                                      : null;

                            return (
                              <div
                                key={part.id}
                                className={`p-2 rounded-xs border flex flex-col justify-between gap-1.5 ${
                                  isInstalled
                                    ? 'bg-[#172554]/60 border-[#fde047]'
                                    : hasStock
                                      ? 'bg-[#09121a] border-[#22c55e]/50'
                                      : 'bg-[#090d16] border-[#1e293b]'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[10px] font-bold text-[#e2e8f0] truncate">
                                      {part.name}
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {hasStock && (
                                        <span className="text-[8px] px-1 py-0.2 rounded-[2px] bg-[#052e16] text-[#86efac] border border-[#22c55e]/50 font-black">
                                          STOCK {isCheatMode ? '∞' : `×${ownedStockCount}`}
                                        </span>
                                      )}
                                      <span
                                        className={`text-[8px] px-1.5 py-0.2 rounded-[2px] font-bold ${
                                          isCrafted
                                            ? 'bg-[#3b0764] text-[#e9d5ff]'
                                            : 'bg-[#052e16] text-[#86efac]'
                                        }`}
                                      >
                                        {part.domain} · {part.maxGemSlots}G
                                      </span>
                                    </div>
                                  </div>
                                  <div className="text-[9px] text-[#86efac] mt-0.5">
                                    + {part.effectSummary}
                                    {part.damageTypeOverride ? (
                                      <span className="ml-1 px-1 rounded-[2px] bg-[#450a0a] text-[#fde047] font-bold text-[8px]">
                                        → {part.damageTypeOverride.toUpperCase()}
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="text-[9px] text-[#f87171]">
                                    − {part.tradeOffSummary}
                                  </div>
                                  {blockedReason && (
                                    <div className="text-[8px] text-[#fbbf24] mt-0.5 font-bold">
                                      ⚠ {blockedReason}
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-[#1e293b]">
                                  <span className="text-[9px] text-[#ffd27d]">
                                    {isCrafted && recipe
                                      ? `${recipe.scrapCost} Scrap + ${recipe.gemstoneCount}× ${recipe.gemstoneType} (${isCheatMode ? '∞' : ownedGemCount})`
                                      : `Field Salvage (${isCheatMode ? '∞' : `×${ownedStockCount}`})`}
                                  </span>

                                  <div className="flex items-center gap-1 shrink-0">
                                    {isCrafted && (
                                      <button
                                        type="button"
                                        disabled={!canAffordForge}
                                        onClick={() => {
                                          const ok = craftWeaponComponentToInventory(
                                            state,
                                            part.id,
                                            sayCtx
                                          );
                                          if (ok) {
                                            soundSystem.playPowerup();
                                            notifyOrionStateChange();
                                            setRefresh((r) => r + 1);
                                          } else {
                                            soundSystem.playMenuBeep();
                                          }
                                        }}
                                        className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border ${
                                          canAffordForge
                                            ? 'bg-[#082f49] hover:bg-[#0c4a6e] text-[#7dd3fc] border-[#38bdf8]/60 cursor-pointer'
                                            : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                                        }`}
                                      >
                                        + FORGE TO INV
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      disabled={!canMount}
                                      onClick={() => {
                                        const nextId = installBespokeWeaponComponent(
                                          state,
                                          activeTargetWeaponId,
                                          targetSlot,
                                          part.id,
                                          sayCtx,
                                          { autoReplaceConflictingDomain: true }
                                        );
                                        if (nextId) {
                                          soundSystem.playPowerup();
                                          syncStateGates(state);
                                          setCrafterTargetWeaponId(nextId);
                                          notifyOrionStateChange();
                                          setRefresh((r) => r + 1);
                                        } else {
                                          soundSystem.playMenuBeep();
                                        }
                                      }}
                                      className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border ${
                                        isInstalled
                                          ? 'bg-[#1e293b] text-[#fde047] border-[#fde047]/50 cursor-default'
                                          : canMount
                                            ? hasStock
                                              ? 'bg-[#052e16] hover:bg-[#14532d] text-[#86efac] border-[#22c55e]/60 cursor-pointer'
                                              : 'bg-[#431407] hover:bg-[#7c2d12] text-[#fdba74] border-[#f97316]/60 cursor-pointer'
                                            : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                                      }`}
                                    >
                                      {isInstalled
                                        ? 'INSTALLED'
                                        : hasStock
                                          ? existingSlot
                                            ? 'SWAP OWNED'
                                            : 'MOUNT OWNED'
                                          : existingSlot
                                            ? '⚒ FORGE & SWAP'
                                            : '⚒ FORGE & MOUNT'}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )
                    )}
                  </div>
                );
              })()}

            {crafterSubTab === 'subsystems' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1">
                  {[
                    { id: 'ALL', label: 'ALL 17 CRAFTED SUB-SYSTEMS' },
                    { id: 'reactor', label: 'Reactor Core (1–2G)' },
                    { id: 'reactorStorage', label: 'Storage (0G)' },
                    { id: 'reactorDischarge', label: 'Discharge (0G)' },
                    { id: 'reactorLoader', label: 'Active Loader (0G)' },
                    { id: 'optics', label: 'Head Optics (1G)' },
                    { id: 'sensoryA', label: 'Sensory A (0G)' },
                    { id: 'sensoryB', label: 'Sensory B (0G)' },
                    { id: 'actuators', label: 'Arm Actuators (0G)' },
                    { id: 'legs', label: 'Leg Striders (0G)' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCrafterSlotFilter(f.id)}
                      className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer ${
                        crafterSlotFilter === f.id
                          ? 'bg-[#fde047] text-[#05070a] border-[#ffd27d]'
                          : 'bg-[#05070a] text-[#94a3b8] border-[#1e293b]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {CHASSIS_HARDWARE_CATALOG.filter(
                    (hw) =>
                      hw.subSystemOrigin === 'material_crafted' ||
                      (hw.origin === 'crafted' && (hw.gemCost?.length || 0) > 0)
                  )
                    .filter(
                      (hw) => crafterSlotFilter === 'ALL' || hw.slot === crafterSlotFilter
                    )
                    .map((hw) => {
                      const unlocked = isCheatMode || isEquipmentUnlocked(state, hw.id);
                      const reqScrap = hw.scrapCost ?? 25;
                      const hasScrap = isCheatMode || (state.salvageScrap ?? 0) >= reqScrap;
                      const hasGems =
                        isCheatMode ||
                        (hw.gemCost || []).every(
                          (r) => getInventoryGemCount(state, r.gemId) >= r.count
                        );
                      const canCraft = !unlocked && hasScrap && hasGems;
                      const gemLabel = (hw.gemCost || [])
                        .map(
                          (r) =>
                            `${r.count}× ${GEMSTONE_REGISTRY[r.gemId]?.name || r.gemId} (${
                              isCheatMode ? '∞' : getInventoryGemCount(state, r.gemId)
                            })`
                        )
                        .join(' + ');

                      return (
                        <div
                          key={hw.id}
                          className={`p-2 rounded-xs border flex flex-col justify-between gap-1 ${
                            unlocked
                              ? 'bg-[#0f172a] border-[#22c55e]/50'
                              : 'bg-[#090d16] border-[#1e293b]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-bold text-[#e2e8f0]">
                                {hw.name}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.2 rounded-[2px] bg-[#1e293b] text-[#7dd3fc] font-bold">
                                {hw.canonicalSlotLabel} · {getHardwareBaseWeight(hw)} WT ·{' '}
                                {getEquipmentMaxModSlots(hw.id)}G
                              </span>
                            </div>
                            <div className="text-[9px] text-[#cbd5e1] mt-0.5">
                              {hw.description}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#1e293b]">
                            <span className="text-[9px] text-[#ffd27d]">
                              {reqScrap} Scrap + {gemLabel}
                            </span>
                            <button
                              type="button"
                              disabled={unlocked || !canCraft}
                              onClick={() => {
                                if (!canCraft) {
                                  soundSystem.playMenuBeep();
                                  return;
                                }
                                if (!isCheatMode) {
                                  state.salvageScrap = Math.max(
                                    0,
                                    (state.salvageScrap ?? 0) - reqScrap
                                  );
                                  for (const req of hw.gemCost || []) {
                                    const slot = state.inventorySlots.find(
                                      (s) => s.itemId === req.gemId
                                    );
                                    if (slot) slot.count -= req.count;
                                  }
                                  state.inventorySlots = state.inventorySlots.filter(
                                    (s) => s.count > 0
                                  );
                                }
                                unlockEquipmentItem(state, hw.id, sayCtx);
                                soundSystem.playPowerup();
                                sayCtx.say(
                                  `SYNTHESIZED ${hw.name.toUpperCase()} — READY TO INSTALL IN SATCHEL ARMORY`
                                );
                                notifyOrionStateChange();
                                setRefresh((r) => r + 1);
                              }}
                              className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border ${
                                unlocked
                                  ? 'bg-[#052e16] text-[#86efac] border-[#22c55e]/50 cursor-default'
                                  : canCraft
                                    ? 'bg-[#431407] hover:bg-[#7c2d12] text-[#fdba74] border-[#f97316]/60 cursor-pointer'
                                    : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                              }`}
                            >
                              {unlocked ? 'FABRICATED (OWNED)' : '⚒ SYNTHESIZE SUB-SYSTEM'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {crafterSubTab === 'armor_forge' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {FORGE_RECIPES.map((recipe) => {
                  const piece = EXTERIOR_ARMOR_BY_ID[recipe.outputArmorId];
                  if (!piece) return null;
                  const bpDef = ARMOR_BLUEPRINTS.find((b) => b.id === recipe.blueprintId);
                  const bpUnlocked =
                    isCheatMode || isArmorBlueprintUnlocked(state, recipe.blueprintId);
                  const alreadyOwned = isCheatMode || isEquipmentUnlocked(state, piece.id);
                  const forgeCheck = canForgeExteriorArmorPiece(state, recipe.outputArmorId);
                  const gemCostLabel = recipe.gemCosts
                    .map((gc) => {
                      const gName = GEMSTONE_REGISTRY[gc.gemId]?.name || gc.gemId;
                      const owned = isCheatMode ? '∞' : getInventoryGemCount(state, gc.gemId);
                      return `${gc.count}× ${gName} (${owned})`;
                    })
                    .join(' + ');

                  return (
                    <div
                      key={recipe.outputArmorId}
                      className={`p-2 rounded-xs border flex flex-col justify-between gap-1 ${
                        alreadyOwned
                          ? 'bg-[#0f172a] border-[#22c55e]/50'
                          : bpUnlocked
                            ? 'bg-[#090d16] border-[#fb923c]/50'
                            : 'bg-[#05070a]/70 border-[#1e293b] opacity-80'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-[#fde047]">
                            {piece.name}
                          </span>
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded-[2px] font-bold ${
                              bpUnlocked
                                ? 'bg-[#052e16] text-[#86efac]'
                                : 'bg-[#450a0a] text-[#fca5a5]'
                            }`}
                          >
                            {bpUnlocked ? 'BLUEPRINT UNLOCKED' : 'BLUEPRINT LOCKED'}
                          </span>
                        </div>
                        <div className="text-[9px] text-[#7dd3fc] font-bold">
                          Set {piece.setId} · [{piece.slot.toUpperCase()}] · {piece.weight} WT ·{' '}
                          {piece.armor.durability} DUR / {piece.armor.rating} RTG /{' '}
                          {piece.armor.threshold} THR · {piece.gemSockets}G
                        </div>
                        <div className="text-[9px] text-[#cbd5e1] mt-0.5">
                          {formatStatDeltaBadges(piece.baseModifiers).join(' · ')}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#1e293b]">
                        <div className="text-[9px] text-[#ffd27d]">
                          <div>BP: {bpDef?.name || recipe.blueprintId}</div>
                          <div>
                            {recipe.scrapCost} Scrap + {gemCostLabel}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyOwned || !forgeCheck.canForge}
                          onClick={() => {
                            const ok = forgeExteriorArmorPieceAtCyclopeanForge(
                              state,
                              piece.id,
                              sayCtx
                            );
                            if (ok) {
                              soundSystem.playPowerup();
                              notifyOrionStateChange();
                              setRefresh((r) => r + 1);
                            } else {
                              soundSystem.playMenuBeep();
                            }
                          }}
                          className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border ${
                            alreadyOwned
                              ? 'bg-[#052e16] text-[#86efac] border-[#22c55e]/50 cursor-default'
                              : forgeCheck.canForge
                                ? 'bg-[#431407] hover:bg-[#7c2d12] text-[#fdba74] border-[#f97316]/60 cursor-pointer'
                                : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                          }`}
                        >
                          {alreadyOwned ? 'FORGED (OWNED)' : '⚒ FORGE ARMOR PIECE'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {crafterSubTab === 'action_mods' &&
              (() => {
                const slotCards: Array<{
                  slotKey: 'melee' | 'ranged' | 'mobility';
                  label: string;
                  installedId: string | null;
                }> = [
                  {
                    slotKey: 'melee',
                    label: 'ARM MOD 2 · MELEE',
                    installedId:
                      state.equipmentSlots?.installedMods?.melee || null,
                  },
                  {
                    slotKey: 'ranged',
                    label: 'ARM MOD 3 · RANGED',
                    installedId:
                      state.equipmentSlots?.installedMods?.ranged || null,
                  },
                  {
                    slotKey: 'mobility',
                    label: 'FRAME MOD 3 · MOBILITY',
                    installedId:
                      state.equipmentSlots?.installedMods?.mobility || null,
                  },
                ];

                const unlockedSet = new Set(
                  state.equipmentSlots?.unlockedMods || []
                );
                const visibleActionMods = ACTION_MODIFICATION_CATALOG.filter(
                  (m) => m.origin !== 'looted' || unlockedSet.has(m.id)
                ).filter((m) => {
                  if (crafterActionModFilter === 'all') return true;
                  const mappedSlot =
                    m.targetCategory === 'melee'
                      ? 'melee'
                      : m.targetCategory === 'mobility'
                        ? 'mobility'
                        : 'ranged';
                  return mappedSlot === crafterActionModFilter;
                });

                return (
                  <div className="space-y-2">
                    <div className="p-2 rounded-xs bg-[#0b1120] border border-[#c084fc]/50 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-[9px] font-bold text-[#e9d5ff]">
                          ACTIVE CHASSIS ACTION MOD SLOTS:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {(
                            [
                              { id: 'all', label: 'ALL SLOTS' },
                              { id: 'melee', label: 'Arm Mod 2 · Melee' },
                              { id: 'ranged', label: 'Arm Mod 3 · Ranged' },
                              { id: 'mobility', label: 'Frame Mod 3 · Mobility' },
                            ] as const
                          ).map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                soundSystem.playSelect();
                                setCrafterActionModFilter(f.id);
                              }}
                              className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer ${
                                crafterActionModFilter === f.id
                                  ? 'bg-[#c084fc] text-[#05070a] border-[#e9d5ff]'
                                  : 'bg-[#05070a] text-[#94a3b8] border-[#1e293b]'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                        {slotCards.map((slot) => {
                          const mountedMod = slot.installedId
                            ? ACTION_MODIFICATION_CATALOG.find(
                                (m) => m.id === slot.installedId
                              )
                            : null;
                          return (
                            <div
                              key={slot.slotKey}
                              className={`px-2 py-1 rounded-xs border flex items-center justify-between gap-1 ${
                                mountedMod
                                  ? 'bg-[#2e1065]/60 border-[#c084fc]'
                                  : 'bg-[#05070a] border-[#1e293b]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-[8px] font-bold text-[#c4b5fd]">
                                  {slot.label}
                                </div>
                                <div className="text-[9px] font-bold text-[#f8fafc] truncate">
                                  {mountedMod ? mountedMod.name : 'Empty Slot'}
                                </div>
                              </div>
                              {mountedMod && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const ok = unequipActionModification(
                                      state,
                                      slot.slotKey,
                                      sayCtx
                                    );
                                    if (ok) {
                                      soundSystem.playSelect();
                                      syncStateGates(state);
                                      notifyOrionStateChange();
                                      setRefresh((r) => r + 1);
                                    }
                                  }}
                                  className="px-1.5 py-0.5 rounded-xs text-[8px] font-black border bg-[#450a0a] hover:bg-[#7f1d1d] text-[#fca5a5] border-[#ef4444]/60 cursor-pointer shrink-0"
                                >
                                  UNEQUIP
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {visibleActionMods.map((mod) => {
                        const isUnlocked =
                          isCheatMode || unlockedSet.has(mod.id);
                        const slotKey: 'melee' | 'ranged' | 'mobility' =
                          mod.targetCategory === 'melee'
                            ? 'melee'
                            : mod.targetCategory === 'mobility'
                              ? 'mobility'
                              : 'ranged';
                        const isMounted =
                          state.equipmentSlots?.installedMods?.[slotKey] ===
                          mod.id;
                        const missingGems = mod.gemCost.filter(
                          (r) => getInventoryGemCount(state, r.gemId) < r.count
                        );
                        const canGenerate =
                          !isUnlocked && (isCheatMode || missingGems.length === 0);
                        const costLabel = mod.gemCost
                          .map(
                            (r) =>
                              `${r.count}× ${GEMSTONE_REGISTRY[r.gemId]?.name || r.gemId} (${
                                isCheatMode
                                  ? '∞'
                                  : getInventoryGemCount(state, r.gemId)
                              })`
                          )
                          .join(' + ');
                        const slotBadgeLabel =
                          slotKey === 'melee'
                            ? 'Arm Mod 2 · Melee'
                            : slotKey === 'mobility'
                              ? 'Frame Mod 3 · Mobility'
                              : 'Arm Mod 3 · Ranged';

                        return (
                          <div
                            key={mod.id}
                            className={`p-2 rounded-xs border flex flex-col justify-between gap-1.5 ${
                              isMounted
                                ? 'bg-[#2e1065]/60 border-[#fde047]'
                                : isUnlocked
                                  ? 'bg-[#0f172a] border-[#22c55e]/50'
                                  : 'bg-[#090d16] border-[#1e293b]'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-bold text-[#e2e8f0] truncate">
                                  {mod.name}
                                </span>
                                <span className="text-[8px] px-1.5 py-0.2 rounded-[2px] bg-[#1e1b4b] text-[#c4b5fd] font-bold shrink-0">
                                  {slotBadgeLabel}
                                </span>
                              </div>
                              <div className="text-[9px] text-[#86efac] mt-0.5">
                                + {mod.gainDescription}
                              </div>
                              <div className="text-[9px] text-[#f87171]">
                                − {mod.drawbackDescription}
                              </div>
                              {!isUnlocked && !canGenerate && (
                                <div className="text-[8px] text-[#fbbf24] mt-0.5 font-bold">
                                  ⚠ Missing:{' '}
                                  {missingGems
                                    .map(
                                      (r) =>
                                        `${r.count}× ${GEMSTONE_REGISTRY[r.gemId]?.name || r.gemId}`
                                    )
                                    .join(', ')}
                                </div>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-[#1e293b]">
                              <span className="text-[9px] text-[#ffd27d]">
                                {isUnlocked ? 'OWNED (RETAINED)' : costLabel}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {!isUnlocked ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={!canGenerate}
                                      onClick={() => {
                                        const ok = generateEquipmentModWithGems(
                                          state,
                                          mod.id,
                                          sayCtx,
                                          {
                                            bypassCampfireGate: true,
                                            autoEquip: false,
                                          }
                                        );
                                        if (ok) {
                                          soundSystem.playPowerup();
                                          syncStateGates(state);
                                          notifyOrionStateChange();
                                          setRefresh((r) => r + 1);
                                        } else {
                                          soundSystem.playMenuBeep();
                                        }
                                      }}
                                      className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border ${
                                        canGenerate
                                          ? 'bg-[#082f49] hover:bg-[#0c4a6e] text-[#7dd3fc] border-[#38bdf8]/60 cursor-pointer'
                                          : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                                      }`}
                                    >
                                      + SYNTH TO INV
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!canGenerate}
                                      onClick={() => {
                                        const ok = generateEquipmentModWithGems(
                                          state,
                                          mod.id,
                                          sayCtx,
                                          {
                                            bypassCampfireGate: true,
                                            autoEquip: true,
                                          }
                                        );
                                        if (ok) {
                                          soundSystem.playPowerup();
                                          syncStateGates(state);
                                          notifyOrionStateChange();
                                          setRefresh((r) => r + 1);
                                        } else {
                                          soundSystem.playMenuBeep();
                                        }
                                      }}
                                      className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border ${
                                        canGenerate
                                          ? 'bg-[#3b0764] hover:bg-[#581c87] text-[#e9d5ff] border-[#c084fc] cursor-pointer'
                                          : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                                      }`}
                                    >
                                      ⚒ SYNTH &amp; MOUNT
                                    </button>
                                  </>
                                ) : isMounted ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const ok = unequipActionModification(
                                        state,
                                        mod.targetCategory,
                                        sayCtx
                                      );
                                      if (ok) {
                                        soundSystem.playSelect();
                                        syncStateGates(state);
                                        notifyOrionStateChange();
                                        setRefresh((r) => r + 1);
                                      }
                                    }}
                                    className="px-2 py-0.5 rounded-xs text-[9px] font-bold border bg-[#450a0a] hover:bg-[#7f1d1d] text-[#fca5a5] border-[#ef4444]/60 cursor-pointer"
                                  >
                                    MOUNTED · UNEQUIP
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const ok = equipActionModification(
                                        state,
                                        mod.id,
                                        sayCtx
                                      );
                                      if (ok) {
                                        soundSystem.playPowerup();
                                        syncStateGates(state);
                                        notifyOrionStateChange();
                                        setRefresh((r) => r + 1);
                                      } else {
                                        soundSystem.playMenuBeep();
                                      }
                                    }}
                                    className="px-2 py-0.5 rounded-xs text-[9px] font-bold border bg-[#052e16] hover:bg-[#14532d] text-[#86efac] border-[#22c55e]/60 cursor-pointer"
                                  >
                                    MOUNT ON SLOT
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
          </div>
        </div>
      )}

      {/* ==========================================================================
          VENDOR 3: CYCLOPEAN MAGITECH ARTIFICER (cyclopse_vendor_magitech)
         ========================================================================== */}
      {activeVendor === 'cyclopse_vendor_magitech' && (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setMagitechSubTab('gem_crucible');
              }}
              className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                magitechSubTab === 'gem_crucible'
                  ? 'bg-[#c084fc] text-[#05070a] border-[#e9d5ff]'
                  : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
              }`}
            >
              10:1 GEMSTONE TRANSMUTATION CRUCIBLE
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setMagitechSubTab('purist_weapons');
              }}
              className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                magitechSubTab === 'purist_weapons'
                  ? 'bg-[#c084fc] text-[#05070a] border-[#e9d5ff]'
                  : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
              }`}
            >
              MAGITECH PURIST RELICS (43 WEAPONS · 0S–3S + 1G)
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setMagitechSubTab('manufacturer_modules');
              }}
              className={`px-2.5 py-1 rounded-xs text-[10px] font-bold border cursor-pointer ${
                magitechSubTab === 'manufacturer_modules'
                  ? 'bg-[#c084fc] text-[#05070a] border-[#e9d5ff]'
                  : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b]'
              }`}
            >
              MANUFACTURER SUB-SYSTEMS (48 MODULES)
            </button>
          </div>

          <div
            className={`flex-1 min-h-0 ${
              magitechSubTab === 'purist_weapons'
                ? 'flex flex-col overflow-hidden'
                : 'overflow-y-auto pr-1'
            }`}
          >
            {magitechSubTab === 'gem_crucible' &&
              (() => {
                const totalSelected = GEMSTONE_CATALOG.reduce(
                  (sum, g) =>
                    sum + Math.max(0, Math.floor(Number(gemInputCounts[g.id]) || 0)),
                  0
                );
                const remainingNeeded = Math.max(0, 10 - totalSelected);
                const targetGemDef = GEMSTONE_REGISTRY[targetGemId] || GEMSTONE_CATALOG[0];

                const adjustGemInput = (gemId: GemId, delta: number) => {
                  const owned = getInventoryGemCount(state, gemId);
                  const current = Math.max(
                    0,
                    Math.floor(Number(gemInputCounts[gemId]) || 0)
                  );
                  const maxAllowed = Math.min(owned, current + remainingNeeded);
                  const next = Math.max(0, Math.min(maxAllowed, current + delta));
                  if (next === current) {
                    soundSystem.playMenuBeep();
                    return;
                  }
                  soundSystem.playSelect();
                  setGemInputCounts((prev) => ({ ...prev, [gemId]: next }));
                };

                const handleAutoFillTen = () => {
                  if (totalOwnedGems < 10) {
                    soundSystem.playMenuBeep();
                    sayCtx.say(
                      `NEED AT LEAST 10 GEMSTONES IN SATCHEL TO TRANSMUTE (CURRENTLY HAVE ${totalOwnedGems})`
                    );
                    return;
                  }
                  const sortedGems = [...GEMSTONE_CATALOG].sort((a, b) => {
                    if (a.id === targetGemId && b.id !== targetGemId) return 1;
                    if (b.id === targetGemId && a.id !== targetGemId) return -1;
                    return (
                      getInventoryGemCount(state, b.id) -
                      getInventoryGemCount(state, a.id)
                    );
                  });
                  const nextCounts: Partial<Record<GemId, number>> = {};
                  let left = 10;
                  for (const g of sortedGems) {
                    if (left <= 0) break;
                    const owned = getInventoryGemCount(state, g.id);
                    if (owned <= 0) continue;
                    const take = Math.min(owned, left);
                    nextCounts[g.id] = take;
                    left -= take;
                  }
                  soundSystem.playSelect();
                  setGemInputCounts(nextCounts);
                };

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-xs bg-[#090d16] border border-[#1e293b] space-y-2">
                      <div className="flex items-center justify-between border-b border-[#1e293b] pb-1.5">
                        <div>
                          <div className="text-[10px] font-bold text-[#c084fc]">
                            01. INPUT ANY 10 GEMSTONES INTO ARTIFICER CRUCIBLE
                          </div>
                          <div className="text-[9px] text-[#94a3b8]">
                            Combine any 10 owned gemstones across all 9 canonical types.
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-xs bg-[#05070a] border border-[#c084fc]/60 text-[10px] font-bold text-[#fde047]">
                          {totalSelected} / 10
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={totalOwnedGems < 10}
                          onClick={handleAutoFillTen}
                          className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border ${
                            totalOwnedGems >= 10
                              ? 'bg-[#1e1b4b] hover:bg-[#312e81] text-[#e9d5ff] border-[#c084fc]/60 cursor-pointer'
                              : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                          }`}
                        >
                          AUTO-FILL 10 SURPLUS GEMS
                        </button>
                        <button
                          type="button"
                          disabled={totalSelected === 0}
                          onClick={() => setGemInputCounts({})}
                          className="px-2 py-0.5 rounded-xs text-[9px] font-bold border bg-[#0f172a] text-[#cbd5e1] border-[#334155] cursor-pointer"
                        >
                          RESET
                        </button>
                      </div>

                      <div className="space-y-1">
                        {GEMSTONE_CATALOG.map((gem) => {
                          const owned = getInventoryGemCount(state, gem.id);
                          const selected = Math.max(
                            0,
                            Math.floor(Number(gemInputCounts[gem.id]) || 0)
                          );
                          const canAdd = owned > selected && totalSelected < 10;
                          const canRemove = selected > 0;
                          return (
                            <div
                              key={gem.id}
                              className="px-2 py-1 rounded-xs bg-[#05070a] border border-[#1e293b] flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <SpriteCanvasIcon
                                  base64={gem.iconBase64}
                                  sizeClass="w-3.5 h-3.5"
                                />
                                <span
                                  className="text-[10px] font-bold truncate"
                                  style={{ color: gem.hexColor }}
                                >
                                  {gem.name}
                                </span>
                                <span className="text-[9px] text-[#94a3b8]">
                                  (Owned: {owned})
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={!canRemove}
                                  onClick={() => adjustGemInput(gem.id, -1)}
                                  className="px-1.5 py-0.5 rounded-xs bg-[#1e293b] text-[9px] font-bold cursor-pointer"
                                >
                                  -1
                                </button>
                                <span className="w-6 text-center text-[10px] font-bold text-[#fde047]">
                                  {selected}
                                </span>
                                <button
                                  type="button"
                                  disabled={!canAdd}
                                  onClick={() => adjustGemInput(gem.id, 1)}
                                  className="px-1.5 py-0.5 rounded-xs bg-[#1e293b] text-[9px] font-bold cursor-pointer"
                                >
                                  +1
                                </button>
                                <button
                                  type="button"
                                  disabled={!canAdd}
                                  onClick={() => adjustGemInput(gem.id, remainingNeeded)}
                                  className="px-1.5 py-0.5 rounded-xs bg-[#3b0764] text-[#e9d5ff] text-[9px] font-bold cursor-pointer"
                                >
                                  +Fill
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xs bg-[#090d16] border border-[#1e293b] flex flex-col justify-between gap-2">
                      <div className="space-y-2">
                        <div className="border-b border-[#1e293b] pb-1.5">
                          <div className="text-[10px] font-bold text-[#fde047]">
                            02. SELECT TARGET OUTPUT GEMSTONE (+1 GEM)
                          </div>
                          <div className="text-[9px] text-[#94a3b8]">
                            Crystallize 1 target gemstone from the 10 input gemstones.
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {GEMSTONE_CATALOG.map((gem) => {
                            const isSel = targetGemId === gem.id;
                            return (
                              <button
                                key={gem.id}
                                type="button"
                                onClick={() => {
                                  soundSystem.playSelect();
                                  setTargetGemId(gem.id);
                                }}
                                className={`p-2 rounded-xs border text-left cursor-pointer ${
                                  isSel
                                    ? 'bg-[#2e1065] border-[#fde047]'
                                    : 'bg-[#05070a] border-[#1e293b]'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span
                                    className="text-[10px] font-bold flex items-center gap-1"
                                    style={{ color: gem.hexColor }}
                                  >
                                    <SpriteCanvasIcon
                                      base64={gem.iconBase64}
                                      sizeClass="w-3.5 h-3.5"
                                    />
                                    {gem.name}
                                  </span>
                                  <span className="text-[9px] text-[#94a3b8]">
                                    ×{getInventoryGemCount(state, gem.id)}
                                  </span>
                                </div>
                                <div className="text-[8px] text-[#cbd5e1] truncate mt-0.5">
                                  {gem.assignment}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#1e293b] flex items-center justify-between gap-2">
                        <div className="text-[10px] text-[#cbd5e1]">
                          10 Input Gems →{' '}
                          <b style={{ color: targetGemDef.hexColor }}>
                            +1 {targetGemDef.name}
                          </b>
                        </div>
                        <button
                          type="button"
                          disabled={totalSelected !== 10}
                          onClick={() => {
                            const ok = exchangeInventoryGemstones(
                              state,
                              gemInputCounts,
                              targetGemId,
                              sayCtx
                            );
                            if (ok) {
                              soundSystem.playPowerup();
                              syncStateGates(state);
                              setGemInputCounts({});
                              notifyOrionStateChange();
                              setRefresh((r) => r + 1);
                            } else {
                              soundSystem.playMenuBeep();
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xs text-[10px] font-bold border ${
                            totalSelected === 10
                              ? 'bg-[#052e16] hover:bg-[#14532d] text-[#86efac] border-[#22c55e] cursor-pointer'
                              : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                          }`}
                        >
                          TRANSMUTE 10 GEMS → +1 {targetGemDef.name.toUpperCase()}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

            {magitechSubTab === 'purist_weapons' && (
              <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
                <VendorEquippedSlotBar
                  state={state}
                  selectedSlot={compareSlot}
                  onSelectSlot={setCompareSlot}
                />
                <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
                  <div className="rounded-xs bg-[#090d14] border border-[#1e293b] divide-y divide-[#1e293b]">
                    {Object.values(WEAPON_REGISTRY)
                      .filter((w) => w.weaponTier === 'unique')
                      .map((w) => {
                        const isOwned =
                          isCheatMode || isEquipmentUnlocked(state, w.id);
                        const ownedCount = getOwnedWeaponCount(state, w.id);
                        const modProfile = resolveWeaponModificationProfile(
                          state,
                          w.id
                        );
                        const valuation = evaluateEquipmentPowerAndPrice(
                          w.id,
                          priceMarkupMult
                        );
                        const scrapCost = valuation.buyPrice;
                        const canAfford =
                          isCheatMode || (state.salvageScrap ?? 0) >= scrapCost;

                        return (
                          <VendorLoadoutItemRow
                            key={w.id}
                            state={state}
                            weaponId={w.id}
                            baseline={compareBaseline}
                            prefixLabel={w.code ? `[${w.code}]` : undefined}
                            prefixColor="#c4b5fd"
                            statusTag={`${modProfile.openDomains.length}S + 1G`}
                            statusTagClassName="text-[#c4b5fd]"
                            rowClassName={
                              isOwned
                                ? 'bg-[#1e1b4b]/45 hover:bg-[#1e293b]/70'
                                : 'hover:bg-[#1e293b]/70'
                            }
                            metaLine={
                              <span>
                                <b className="text-[#ffd27d]">
                                  {scrapCost} SCRAP
                                  {isBorderTownDisfavor ? ' (+25%)' : ''}
                                </b>
                                {' · '}Owned:{' '}
                                <b className="text-[#fde047]">{ownedCount}/2</b>
                                {modProfile.puristResonance && (
                                  <span className="text-[#86efac]">
                                    {' · '}✦ {modProfile.puristResonance.title}:{' '}
                                    {modProfile.puristResonance.effectSummary}
                                  </span>
                                )}
                              </span>
                            }
                            actionNode={
                              !isOwned ? (
                                <button
                                  type="button"
                                  disabled={!canAfford}
                                  onClick={() => {
                                    if (!canAfford) {
                                      soundSystem.playMenuBeep();
                                      return;
                                    }
                                    if (!isCheatMode) {
                                      state.salvageScrap = Math.max(
                                        0,
                                        (state.salvageScrap ?? 0) - scrapCost
                                      );
                                    }
                                    unlockEquipmentItem(state, w.id, sayCtx);
                                    soundSystem.playPowerup();
                                    sayCtx.say(
                                      `REQUISITIONED MAGITECH RELIC ${w.name.toUpperCase()}`
                                    );
                                    notifyOrionStateChange();
                                    setRefresh((r) => r + 1);
                                  }}
                                  className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border whitespace-nowrap leading-none ${
                                    canAfford
                                      ? 'bg-[#3b0764] hover:bg-[#581c87] text-[#e9d5ff] border-[#c084fc] cursor-pointer'
                                      : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                                  }`}
                                >
                                  REQUISITION
                                </button>
                              ) : ownedCount < 2 ? (
                                <button
                                  type="button"
                                  disabled={!canAfford}
                                  onClick={() => {
                                    if (!canAfford) {
                                      soundSystem.playMenuBeep();
                                      return;
                                    }
                                    if (!isCheatMode) {
                                      state.salvageScrap = Math.max(
                                        0,
                                        (state.salvageScrap ?? 0) - scrapCost
                                      );
                                    }
                                    acquireAdditionalWeaponCopy(
                                      state,
                                      w.id,
                                      sayCtx
                                    );
                                    soundSystem.playPowerup();
                                    notifyOrionStateChange();
                                    setRefresh((r) => r + 1);
                                  }}
                                  className="px-2 py-0.5 rounded-xs text-[9px] font-bold border bg-[#1e1b4b] hover:bg-[#312e81] text-[#c4b5fd] border-[#818cf8] cursor-pointer whitespace-nowrap leading-none"
                                >
                                  + 2ND COPY
                                </button>
                              ) : (
                                <span className="text-[9px] font-bold text-[#86efac] whitespace-nowrap">
                                  2/2 OWNED
                                </span>
                              )
                            }
                          />
                        );
                      })}
                  </div>
                </div>
              </div>
            )}

            {magitechSubTab === 'manufacturer_modules' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {CHASSIS_HARDWARE_CATALOG.filter(
                  (hw) => hw.subSystemOrigin === 'mech_unique_tech'
                ).map((hw) => {
                  const isOwned = isCheatMode || isEquipmentUnlocked(state, hw.id);
                  const scrapCost = hw.scrapCost ?? 34;
                  const canAfford = isCheatMode || (state.salvageScrap ?? 0) >= scrapCost;

                  return (
                    <div
                      key={hw.id}
                      className={`p-2 rounded-xs border flex flex-col justify-between gap-1 ${
                        isOwned
                          ? 'bg-[#1e1b4b]/50 border-[#818cf8]'
                          : 'bg-[#090d16] border-[#1e293b]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-[#e2e8f0] truncate">
                            {hw.name}
                          </span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded-[2px] bg-[#1e1b4b] text-[#c4b5fd] font-bold shrink-0">
                            {hw.canonicalSlotLabel} · {getHardwareBaseWeight(hw)} WT
                          </span>
                        </div>
                        <div className="text-[9px] text-[#cbd5e1] mt-0.5">{hw.description}</div>
                      </div>

                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#1e293b]">
                        <span className="text-[9px] font-bold text-[#ffd27d]">
                          {scrapCost} SCRAP · {hw.heritageOrMaterial || 'Manufacturer Tech'}
                        </span>
                        <button
                          type="button"
                          disabled={isOwned || !canAfford}
                          onClick={() => {
                            if (!canAfford) {
                              soundSystem.playMenuBeep();
                              return;
                            }
                            if (!isCheatMode) {
                              state.salvageScrap = Math.max(
                                0,
                                (state.salvageScrap ?? 0) - scrapCost
                              );
                            }
                            unlockEquipmentItem(state, hw.id, sayCtx);
                            soundSystem.playPowerup();
                            sayCtx.say(`REQUISITIONED ${hw.name.toUpperCase()}`);
                            notifyOrionStateChange();
                            setRefresh((r) => r + 1);
                          }}
                          className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border ${
                            isOwned
                              ? 'bg-[#052e16] text-[#86efac] border-[#22c55e]/50 cursor-default'
                              : canAfford
                                ? 'bg-[#3b0764] hover:bg-[#581c87] text-[#e9d5ff] border-[#c084fc] cursor-pointer'
                                : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                          }`}
                        >
                          {isOwned ? 'OWNED' : 'REQUISITION MODULE'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==========================================================================
          VENDOR 4: CYCLOPEAN RELIC FORGEMASTER (cyclopse_vendor_legendary)
         ========================================================================== */}
      {activeVendor === 'cyclopse_vendor_legendary' && (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <div className="p-2 rounded-xs bg-[#090d16] border border-[#fde047]/50 text-[9px] text-[#cbd5e1] shrink-0">
            <b className="text-[#fde047]">CYCLOPEAN RELIC ANVIL DOCTRINE:</b> Legendary Folklore
            Artifacts reject all standard weapon components and gemstones (`0S · 0G`). Only the
            Relic Forgemaster’s Inner Crucible can bind or unbind the{' '}
            <b className="text-[#86efac]">3 Lore-Bound Companion Relics</b> (
            <i>Excalibur + Scabbard of Avalon</i>, <i>Yawarakai-Te + Juuchi Yosamu</i>, and{' '}
            <i>Aegis + Medusa’s Head</i>) or calibrate multi-copy pairing for{' '}
            <b>Knives of the Lake of Fire</b> (`up to 4 copies`) and strict `2H` <b>Balmung</b>.
          </div>

          <VendorEquippedSlotBar
            state={state}
            selectedSlot={compareSlot}
            onSelectSlot={setCompareSlot}
          />

          <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
            <div className="rounded-xs bg-[#090d14] border border-[#1e293b] divide-y divide-[#1e293b]">
              {Object.values(WEAPON_REGISTRY)
                .filter((w) => w.weaponTier === 'legendary' && w.legendarySpec)
                .map((w) => {
                  const legSpec = w.legendarySpec!;
                  const isWeaponOwned =
                    isCheatMode || isEquipmentUnlocked(state, w.id);
                  const instances = getOwnedEquipmentInstances(state, w.id);
                  const targetInstanceId = instances[0] || w.id;
                  const modProfile = resolveWeaponModificationProfile(
                    state,
                    targetInstanceId
                  );
                  const boundRelicSlot = legSpec.boundRelicSlots[0] || null;
                  const installedRelic = modProfile.installedLoreBoundRelic;
                  const isRelicUnlocked = boundRelicSlot
                    ? isCheatMode ||
                      isLoreBoundRelicUnlocked(state, boundRelicSlot.id)
                    : false;
                  const ownedCopies = getOwnedWeaponCount(state, w.id);
                  const maxCopies = legSpec.maxObtainableCopies ?? 1;

                  const primaryActionNode = boundRelicSlot ? (
                    installedRelic ? (
                      <button
                        type="button"
                        onClick={() => {
                          const ok = removeLoreBoundRelicFromLegendary(
                            state,
                            targetInstanceId,
                            sayCtx
                          );
                          if (ok) {
                            soundSystem.playSelect();
                            syncStateGates(state);
                            notifyOrionStateChange();
                            setRefresh((r) => r + 1);
                          } else {
                            soundSystem.playMenuBeep();
                          }
                        }}
                        className="px-2 py-0.5 rounded-xs bg-[#450a0a] hover:bg-[#7f1d1d] text-[#fca5a5] border border-[#ef4444]/60 text-[9px] font-bold cursor-pointer whitespace-nowrap leading-none"
                      >
                        UNBIND RELIC
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!isWeaponOwned || !isRelicUnlocked}
                        onClick={() => {
                          const ok = installLoreBoundRelicOnLegendary(
                            state,
                            targetInstanceId,
                            boundRelicSlot.id,
                            sayCtx
                          );
                          if (ok) {
                            soundSystem.playPowerup();
                            syncStateGates(state);
                            notifyOrionStateChange();
                            setRefresh((r) => r + 1);
                          } else {
                            soundSystem.playMenuBeep();
                          }
                        }}
                        className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border whitespace-nowrap leading-none ${
                          isWeaponOwned && isRelicUnlocked
                            ? 'bg-[#052e16] hover:bg-[#14532d] text-[#86efac] border-[#22c55e]/60 cursor-pointer'
                            : 'bg-[#05070a] text-[#475569] border-[#1e293b] cursor-not-allowed'
                        }`}
                      >
                        {isWeaponOwned && isRelicUnlocked
                          ? '⚒ FUSE RELIC'
                          : 'LOCKED'}
                      </button>
                    )
                  ) : maxCopies > 1 && isWeaponOwned && ownedCopies < maxCopies ? (
                    <button
                      type="button"
                      onClick={() => {
                        const ok = acquireAdditionalWeaponCopy(
                          state,
                          targetInstanceId,
                          sayCtx
                        );
                        if (ok) soundSystem.playPowerup();
                        else soundSystem.playMenuBeep();
                        notifyOrionStateChange();
                        setRefresh((r) => r + 1);
                      }}
                      className="px-2 py-0.5 rounded-xs bg-[#082f49] hover:bg-[#0c4a6e] text-[#7dd3fc] border border-[#38bdf8]/60 text-[9px] font-bold cursor-pointer whitespace-nowrap leading-none"
                    >
                      + BIND COPY
                    </button>
                  ) : (
                    <span className="text-[9px] font-bold text-[#94a3b8] whitespace-nowrap">
                      {isWeaponOwned ? 'BOUND' : 'UNOWNED'}
                    </span>
                  );

                  return (
                    <VendorLoadoutItemRow
                      key={w.id}
                      state={state}
                      weaponId={targetInstanceId}
                      baseline={compareBaseline}
                      prefixLabel="★"
                      prefixColor="#fde047"
                      titleOverride={
                        installedRelic?.transformedWeaponTitle || w.name
                      }
                      statusTag={legSpec.originWorldId
                        .replace(/_/g, ' ')
                        .toUpperCase()}
                      statusTagClassName="text-[#fde047]"
                      rowClassName={
                        installedRelic
                          ? 'bg-[#172554]/60 hover:bg-[#1e293b]/70'
                          : isWeaponOwned
                            ? 'bg-[#090d16] hover:bg-[#1e293b]/70'
                            : 'bg-[#05070a]/75 hover:bg-[#1e293b]/50'
                      }
                      metaLine={
                        <span>
                          <span className="text-[#86efac]">
                            {legSpec.innateMechanicSummary}
                          </span>
                          {' · '}
                          <span className="text-[#7dd3fc] font-mono">
                            {modProfile.activeLegendaryHooks.join(' · ')}
                          </span>
                        </span>
                      }
                      actionNode={primaryActionNode}
                      footerNode={
                        boundRelicSlot ? (
                          <div className="px-2 py-1.5 rounded-xs bg-[#05070a] border border-[#1e293b] text-[9px] space-y-0.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-[#c084fc]">
                                COMPANION: {boundRelicSlot.name.toUpperCase()}
                              </span>
                              <span
                                className={`font-bold ${
                                  installedRelic
                                    ? 'text-[#86efac]'
                                    : isRelicUnlocked
                                      ? 'text-[#fde047]'
                                      : 'text-[#94a3b8]'
                                }`}
                              >
                                {installedRelic
                                  ? 'FUSED ON ANVIL'
                                  : isRelicUnlocked
                                    ? 'RELIC READY'
                                    : 'LOCKED IN CAMPAIGN'}
                              </span>
                            </div>
                            <div className="text-[#cbd5e1]">
                              {boundRelicSlot.mechanicSummary}
                            </div>
                            <div className="text-[#94a3b8]">
                              Source: {boundRelicSlot.acquisitionSource}
                            </div>
                          </div>
                        ) : (
                          <div className="text-[9px] text-[#94a3b8]">
                            {w.id === 'leg_juuchi_yosamu'
                              ? 'Companion Katana: Can be wielded standalone (10 WT) or fused into Yawarakai-Te’s Companion slot on this anvil.'
                              : w.id === 'leg_lake_of_fire_knife'
                                ? `Multi-Copy Pairing: Up to ${maxCopies} Knives of the Lake of Fire can be bound for Main + Off-Hand dual-wielding (Owned: ${ownedCopies}/${maxCopies}).`
                                : 'Strict Two-Handed Singularity Zweihander (20 WT): Locks Side Hand (Slot 2) while leaving Aux (Slot 3) free.'}
                          </div>
                        )
                      }
                    />
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
