/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  getWeaponDefinition,
  isLauncherEquipment,
} from '../../database/equipment/weapons';
import {
  evaluateSingleArmGyroTorqueStatus,
  getEffectiveMainGrip,
  getEquipmentDisplayName,
  getWeaponInstanceEquipWeight,
  resolveNativeEquipmentInteractions,
} from '../../database/progression';
import {
  formatWeaponDamageLine,
  getWeaponDisplayIdentity,
} from '../../systems/combat/weaponDisplayFormatters';
import { OrionState } from '../../types';
import { LoadoutWeaponIndicators } from '../satchel/LoadoutWeaponIndicators';
import { HighResEquipmentArtCanvas } from '../satchel/SatchelCanvases';

/**
 * Equipment hardpoint slot key selectable in the Vendor Menu comparison bar.
 */
export type VendorCompareSlotKey = 'slot1' | 'slot2' | 'slot3';

const SLOT_OPTIONS: Array<{
  key: VendorCompareSlotKey;
  toggleLabel: string;
  rowTitle: string;
  accentColor: string;
}> = [
  {
    key: 'slot1',
    toggleLabel: 'Main Hand',
    rowTitle: 'MAIN HAND [R]',
    accentColor: '#fde047',
  },
  {
    key: 'slot2',
    toggleLabel: 'Side Hand',
    rowTitle: 'SIDE HAND [L]',
    accentColor: '#38bdf8',
  },
  {
    key: 'slot3',
    toggleLabel: 'Aux',
    rowTitle: 'AUX [BACK]',
    accentColor: '#c084fc',
  },
];

interface VendorEquippedSlotBarProps {
  state: OrionState;
  selectedSlot: VendorCompareSlotKey;
  onSelectSlot: (slot: VendorCompareSlotKey) => void;
}

/**
 * Renders the Vendor Menu equipped comparison bar matching the full Satchel Loadout
 * 3-line hardpoint row format (artwork, identity/grip, mod boxes, live gemstone sprite
 * sockets, canonical vendor `PWR`, damage/shield/link readout, weight, and reserved `9px`
 * Ergonomic Link row), with a compact `Main Hand` / `Side Hand` / `Aux` toggle.
 *
 * Wiring: rendered at the top of equipment-browsing tabs in `OrionVendorModal.tsx`
 * (`renderRotatingStockPanel`, `sandbox_armory`, `purist_weapons`, `cyclopse_vendor_legendary`).
 * Removal: delete this file and remove `<VendorEquippedSlotBar />` + `compareSlot` state in `OrionVendorModal.tsx`.
 */
export const VendorEquippedSlotBar: React.FC<VendorEquippedSlotBarProps> = ({
  state,
  selectedSlot,
  onSelectSlot,
}) => {
  const eq = state.equipmentSlots;
  const slot1Id = eq?.slot1 || state.equippedWeapons?.[0] || null;
  const slot2Id = eq?.slot2 || null;
  const slot3Id = eq?.slot3 || null;

  const mainWeapon = slot1Id ? getWeaponDefinition(slot1Id) : null;
  const sideWeapon = slot2Id ? getWeaponDefinition(slot2Id) : null;
  const auxWeapon = slot3Id ? getWeaponDefinition(slot3Id) : null;
  const mainGrip = getEffectiveMainGrip(state);

  const nativeLinks = resolveNativeEquipmentInteractions(state);
  const gyroStatus = evaluateSingleArmGyroTorqueStatus(state);
  const mainIsLauncher = Boolean(mainWeapon && isLauncherEquipment(mainWeapon));
  const sideIsLauncher = Boolean(sideWeapon && isLauncherEquipment(sideWeapon));

  const slot3FeedsMain =
    nativeLinks.slot1.active && nativeLinks.slot1.providerSlot === 'slot3';
  const slot3FeedsSide =
    nativeLinks.slot2.active && nativeLinks.slot2.providerSlot === 'slot3';
  const slot3FeedLabel =
    slot3FeedsMain && slot3FeedsSide
      ? 'PROVIDING ERGONOMIC LINK → MAIN & SIDE'
      : slot3FeedsMain
        ? 'PROVIDING ERGONOMIC LINK → MAIN'
        : slot3FeedsSide
          ? 'PROVIDING ERGONOMIC LINK → SIDE'
          : null;
  const mainLinkBadge = gyroStatus.activeIn1HGrip
    ? nativeLinks.slot1.badgeLabel
      ? `${nativeLinks.slot1.badgeLabel} · ${gyroStatus.badgeLabel}`
      : gyroStatus.badgeLabel
    : nativeLinks.slot1.badgeLabel;

  const activeMeta =
    SLOT_OPTIONS.find((opt) => opt.key === selectedSlot) || SLOT_OPTIONS[0];

  let itemId: string | null = slot1Id;
  let itemName = '';
  let damageLine = '';
  let wtLabel = '0 WT';
  let badgeText: string | undefined;
  let linkBadgeText: string | null = null;
  let linkSuspendedText: string | null = null;

  if (selectedSlot === 'slot1') {
    itemId = slot1Id;
    const identity = getWeaponDisplayIdentity(slot1Id, state);
    itemName = identity
      ? identity.identityWithGripLine
      : slot1Id
        ? getEquipmentDisplayName(slot1Id, state)
        : 'Empty Main Hand';
    damageLine = slot1Id ? formatWeaponDamageLine(slot1Id, state) : 'Primary Weapon';
    wtLabel = slot1Id ? `${getWeaponInstanceEquipWeight(slot1Id, state)} WT` : '0 WT';
    badgeText = mainIsLauncher
      ? 'DORSAL'
      : gyroStatus.activeIn1HGrip
        ? '1H [MD-2.4]'
        : undefined;
    linkBadgeText = mainLinkBadge;
  } else if (selectedSlot === 'slot2') {
    itemId = slot2Id;
    const identity = getWeaponDisplayIdentity(slot2Id, state);
    itemName = identity
      ? identity.identityWithGripLine
      : mainGrip === '2h' && slot1Id
        ? `${getEquipmentDisplayName(slot1Id, state)} (2H Grip)`
        : 'Empty Off-Hand';
    damageLine = sideWeapon
      ? formatWeaponDamageLine(slot2Id, state)
      : mainGrip === '2h'
        ? 'Two-Handing Main Weapon'
        : '—';
    wtLabel =
      slot2Id && slot2Id !== slot1Id
        ? `${getWeaponInstanceEquipWeight(slot2Id, state)} WT`
        : '0 WT';
    badgeText = sideWeapon
      ? sideIsLauncher
        ? 'DORSAL'
        : mainGrip === '2h'
          ? 'HOLSTERED'
          : undefined
      : '2H';
    linkBadgeText = nativeLinks.slot2.badgeLabel;
    linkSuspendedText = nativeLinks.slot2.suspendedByHolster
      ? 'LINK SUSPENDED (HOLSTERED WHILE 2H)'
      : null;
  } else {
    itemId = slot3Id;
    const identity = getWeaponDisplayIdentity(slot3Id, state);
    itemName = identity
      ? identity.identityWithGripLine
      : auxWeapon
        ? auxWeapon.name
        : 'Empty Back Mount';
    damageLine = auxWeapon
      ? formatWeaponDamageLine(slot3Id, state)
      : 'Carrier / Launcher / Catalyst';
    wtLabel =
      slot3Id && slot3Id !== slot1Id && slot3Id !== slot2Id
        ? `${Math.round(getWeaponInstanceEquipWeight(slot3Id, state) * 0.5)} WT`
        : '0 WT';
    badgeText = eq?.auxActive ? 'ACTIVE' : undefined;
    linkBadgeText = slot3FeedLabel;
  }

  return (
    <div className="rounded-xs bg-[#05070a] border border-[#334155] overflow-hidden shrink-0">
      <div className="px-2.5 py-1 bg-[#090d16] border-b border-[#1e293b] flex items-center justify-between gap-2">
        <span className="text-[9px] font-bold tracking-wide text-[#94a3b8]">
          EQUIPPED COMPARISON
        </span>
        <div className="flex items-center gap-1" role="tablist" aria-label="Compare equipped slot">
          {SLOT_OPTIONS.map((opt) => {
            const isActive = opt.key === selectedSlot;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  soundSystem.playSelect();
                  onSelectSlot(opt.key);
                }}
                className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#1e293b] text-[#fde047] border-[#fde047]/70'
                    : 'bg-[#05070a] text-[#94a3b8] border-[#1e293b] hover:border-[#475569] hover:text-[#e2e8f0]'
                }`}
              >
                {opt.toggleLabel}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-2.5 py-2 flex items-center gap-2.5 bg-[#090d14]/90">
        <HighResEquipmentArtCanvas
          state={state}
          itemIdOrName={itemId}
          slotHint={selectedSlot}
          sizeClass="w-10 h-10 shrink-0"
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          {/* Line 1: Slot Title + Identity/Grip + Right-Aligned Mod Boxes, Gem Sockets, PWR */}
          <div className="flex items-center justify-between gap-2 min-w-0 h-4">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span
                className="text-[9px] font-bold tracking-wide shrink-0"
                style={{ color: activeMeta.accentColor }}
              >
                {activeMeta.rowTitle}
              </span>
              <span className="font-bold text-[11px] text-[#f8fafc] truncate">
                {itemName}
              </span>
              {badgeText && (
                <span className="text-[9px] text-[#fde047] font-mono shrink-0">
                  · {badgeText}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <LoadoutWeaponIndicators state={state} weaponId={itemId} />
              <span className="w-11 text-right text-[9px] font-mono font-bold text-[#64748b] shrink-0 whitespace-nowrap">
                {itemId ? 'BASE' : ''}
              </span>
            </div>
          </div>

          {/* Line 2: Damage / Shield / Link Readout + Right-Aligned WT */}
          <div className="flex items-center justify-between gap-2 min-w-0 h-4">
            <span className="text-[9px] text-[#cbd5e1] truncate min-w-0 flex-1">
              {damageLine}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[9px] font-mono tabular-nums font-bold text-[#ffd27d] w-12 text-right whitespace-nowrap">
                {wtLabel}
              </span>
              <span className="w-9 text-right text-[9px] font-mono text-[#64748b] whitespace-nowrap">
                {itemId ? '—' : ''}
              </span>
              <span className="w-[116px] text-right text-[9px] font-mono font-bold text-[#64748b] shrink-0 whitespace-nowrap">
                EQUIPPED
              </span>
            </div>
          </div>

          {/* Line 3: Fixed Reserved Height for Native Ergonomic Link Badges */}
          <div className="h-4 flex items-center gap-1 min-w-0">
            {linkBadgeText ? (
              <span className="inline-block max-w-full truncate px-1.5 py-px rounded-xs bg-[#042f2e]/90 border border-[#14b8a6]/60 text-[9px] font-mono font-bold tracking-wide text-[#5eead4] leading-tight">
                {linkBadgeText}
              </span>
            ) : linkSuspendedText ? (
              <span className="inline-block max-w-full truncate px-1.5 py-px rounded-xs bg-[#0f172a] border border-[#334155] text-[9px] font-mono font-semibold text-[#94a3b8] leading-tight">
                {linkSuspendedText}
              </span>
            ) : (
              <span className="text-[9px] text-transparent select-none" aria-hidden="true">
                &nbsp;
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
