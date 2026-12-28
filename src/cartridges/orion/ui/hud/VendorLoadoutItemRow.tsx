/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  getEquipmentDisplayName,
  getWeaponInstanceEquipWeight,
} from '../../database/progression';
import {
  formatWeaponDamageLine,
  getWeaponDisplayIdentity,
} from '../../systems/combat/weaponDisplayFormatters';
import { evaluateEquipmentPowerAndPrice } from '../../systems/vendorEconomySystem';
import { OrionState } from '../../types';
import { LoadoutWeaponIndicators } from '../satchel/LoadoutWeaponIndicators';
import { HighResEquipmentArtCanvas } from '../satchel/SatchelCanvases';
import type { VendorCompareSlotKey } from './VendorEquippedSlotBar';

/**
 * Resolved baseline metrics for the currently selected equipped comparison slot.
 */
export interface VendorCompareBaseline {
  slot: VendorCompareSlotKey;
  weaponId: string | null;
  hasBaseline: boolean;
  powerScore: number;
  weight: number;
}

/**
 * Computes canonical comparison baseline metrics (`PWR` at `1.0x` markup, Loadout-aligned `WT`)
 * for the selected equipped slot (`Main Hand`, `Side Hand`, or `Aux`).
 */
export function resolveVendorCompareBaseline(
  state: OrionState,
  slot: VendorCompareSlotKey
): VendorCompareBaseline {
  const eq = state.equipmentSlots;
  const slot1Id = eq?.slot1 || state.equippedWeapons?.[0] || null;
  const slot2Id = eq?.slot2 || null;
  const slot3Id = eq?.slot3 || null;

  const weaponId =
    slot === 'slot1' ? slot1Id : slot === 'slot2' ? slot2Id : slot3Id;

  if (!weaponId) {
    return {
      slot,
      weaponId: null,
      hasBaseline: false,
      powerScore: 0,
      weight: 0,
    };
  }

  const { powerScore } = evaluateEquipmentPowerAndPrice(weaponId, 1.0);
  const rawWeight = getWeaponInstanceEquipWeight(weaponId, state);
  const weight =
    slot === 'slot3' && weaponId !== slot1Id && weaponId !== slot2Id
      ? Math.round(rawWeight * 0.5)
      : slot === 'slot2' && weaponId === slot1Id
        ? 0
        : rawWeight;

  return {
    slot,
    weaponId,
    hasBaseline: true,
    powerScore,
    weight,
  };
}

/**
 * Props for `VendorLoadoutItemRow`.
 */
export interface VendorLoadoutItemRowProps {
  state: OrionState;
  weaponId: string;
  baseline: VendorCompareBaseline;
  prefixLabel?: string;
  prefixColor?: string;
  titleOverride?: string;
  statusTag?: string;
  statusTagClassName?: string;
  metaLine: React.ReactNode;
  actionNode: React.ReactNode;
  rowClassName?: string;
  dimmed?: boolean;
  footerNode?: React.ReactNode;
}

/**
 * Full-width Loadout-aligned vendor equipment row matching `VendorEquippedSlotBar`
 * column-for-column (40×40 artwork, identity/grip, mod boxes, live gem sprites,
 * canonical `PWR` + inline `ΔPWR`, damage/shield readout, weight + inline `ΔWT`,
 * action button slot, and unboxed `9px` Line 3 metadata).
 */
export const VendorLoadoutItemRow: React.FC<VendorLoadoutItemRowProps> = ({
  state,
  weaponId,
  baseline,
  prefixLabel,
  prefixColor = '#94a3b8',
  titleOverride,
  statusTag,
  statusTagClassName = 'text-[#94a3b8]',
  metaLine,
  actionNode,
  rowClassName = 'hover:bg-[#1e293b]/70',
  dimmed = false,
  footerNode,
}) => {
  const identity = getWeaponDisplayIdentity(weaponId, state);
  const displayName =
    titleOverride ||
    identity?.identityWithGripLine ||
    getEquipmentDisplayName(weaponId, state);
  const damageLine = formatWeaponDamageLine(weaponId, state);
  const { powerScore } = evaluateEquipmentPowerAndPrice(weaponId, 1.0);

  const rawWeight = getWeaponInstanceEquipWeight(weaponId, state);
  const candidateWeight =
    baseline.slot === 'slot3' ? Math.round(rawWeight * 0.5) : rawWeight;

  const pwrDelta = baseline.hasBaseline ? powerScore - baseline.powerScore : null;
  const wtDelta = baseline.hasBaseline ? candidateWeight - baseline.weight : null;

  const pwrDeltaLabel =
    pwrDelta === null
      ? ''
      : pwrDelta > 0
        ? `▲+${pwrDelta}`
        : pwrDelta < 0
          ? `▼${pwrDelta}`
          : '=0';
  const pwrDeltaColor =
    pwrDelta === null || pwrDelta === 0
      ? 'text-[#94a3b8]'
      : pwrDelta > 0
        ? 'text-[#86efac]'
        : 'text-[#fca5a5]';

  const wtDeltaLabel =
    wtDelta === null
      ? ''
      : wtDelta < 0
        ? `${wtDelta}`
        : wtDelta > 0
          ? `+${wtDelta}`
          : '=0';
  const wtDeltaColor =
    wtDelta === null || wtDelta === 0
      ? 'text-[#94a3b8]'
      : wtDelta < 0
        ? 'text-[#86efac]'
        : 'text-[#fca5a5]';

  return (
    <div
      className={`px-2.5 py-2 transition-colors duration-150 ${rowClassName} ${
        dimmed ? 'opacity-65' : ''
      }`}
    >
      <div className="flex items-center gap-2.5">
        <HighResEquipmentArtCanvas
          state={state}
          itemIdOrName={weaponId}
          slotHint={baseline.slot}
          sizeClass="w-10 h-10 shrink-0"
        />

        <div className="min-w-0 flex-1 space-y-0.5">
          {/* Line 1: Prefix + Identity/Grip + Status + Right-Aligned Mod Boxes, Gems, PWR & ΔPWR */}
          <div className="flex items-center justify-between gap-2 min-w-0 h-4">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {prefixLabel && (
                <span
                  className="text-[9px] font-bold tracking-wide shrink-0 whitespace-nowrap"
                  style={{ color: prefixColor }}
                >
                  {prefixLabel}
                </span>
              )}
              <span className="font-bold text-[11px] text-[#f8fafc] truncate">
                {displayName}
              </span>
              {statusTag && (
                <span
                  className={`text-[9px] font-mono font-bold shrink-0 whitespace-nowrap ${statusTagClassName}`}
                >
                  · {statusTag}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <LoadoutWeaponIndicators state={state} weaponId={weaponId} />
              <span
                className={`w-11 text-right text-[9px] font-mono tabular-nums font-bold shrink-0 whitespace-nowrap ${pwrDeltaColor}`}
                title={
                  pwrDelta === null
                    ? 'No equipped item in selected comparison slot'
                    : `Power delta vs equipped slot (${baseline.powerScore} → ${powerScore})`
                }
              >
                {pwrDeltaLabel}
              </span>
            </div>
          </div>

          {/* Line 2: Damage / Shield Readout + Right-Aligned WT, ΔWT & Action Control */}
          <div className="flex items-center justify-between gap-2 min-w-0 h-4">
            <span className="text-[9px] text-[#cbd5e1] truncate min-w-0 flex-1">
              {damageLine}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[9px] font-mono tabular-nums font-bold text-[#ffd27d] w-12 text-right whitespace-nowrap">
                {candidateWeight} WT
              </span>
              <span
                className={`w-9 text-right text-[9px] font-mono tabular-nums font-bold whitespace-nowrap ${wtDeltaColor}`}
                title={
                  wtDelta === null
                    ? 'No equipped item in selected comparison slot'
                    : `Weight delta vs equipped slot (${baseline.weight} → ${candidateWeight} WT${
                        baseline.slot === 'slot3' ? ', Aux 0.5× mount' : ''
                      })`
                }
              >
                {wtDeltaLabel}
              </span>
              <div className="w-[116px] flex items-center justify-end shrink-0">
                {actionNode}
              </div>
            </div>
          </div>

          {/* Line 3: Unboxed Vendor Metadata (Price / Stock / Owned / Resale / Resonance) */}
          <div className="min-h-[16px] flex items-center gap-1.5 min-w-0 text-[9px] text-[#94a3b8] tabular-nums">
            <div className="truncate min-w-0 flex-1">{metaLine}</div>
          </div>
        </div>
      </div>

      {footerNode && <div className="mt-1.5 ml-[50px]">{footerNode}</div>}
    </div>
  );
};
