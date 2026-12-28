/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  formatWeaponDamageLine,
  getWeaponDisplayIdentity,
} from '../../systems/combat/weaponDisplayFormatters';
import { evaluateEquipmentPowerAndPrice } from '../../systems/vendorEconomySystem';
import { OrionState } from '../../types';

interface EquippedSwapSummaryProps {
  state: OrionState;
  equippedWeaponId: string | null | undefined;
}

/**
 * Renders the compact 3-line comparison summary of the currently equipped item for the active
 * target slot directly beneath the Weapon Class selector when swapping weapons.
 */
export const EquippedSwapSummary: React.FC<EquippedSwapSummaryProps> = ({
  state,
  equippedWeaponId,
}) => {
  const identity = getWeaponDisplayIdentity(equippedWeaponId, state);

  if (!equippedWeaponId || !identity) {
    return (
      <div className="px-2.5 py-1.5 bg-[#05070a] border border-[#1e293b] rounded-xs text-[9px] leading-snug shrink-0">
        <div className="font-bold text-[#94a3b8]">Equipped: None</div>
        <div className="text-[#64748b]">Damage: —</div>
        <div className="text-[#64748b]">Grip: —</div>
      </div>
    );
  }

  const damageLine = formatWeaponDamageLine(equippedWeaponId, state);
  const { powerScore } = evaluateEquipmentPowerAndPrice(equippedWeaponId, 1.0);

  return (
    <div className="px-2.5 py-1.5 bg-[#05070a] border border-[#334155] rounded-xs text-[9px] leading-snug shrink-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="font-bold text-[#e2e8f0] truncate">
          Equipped: {identity.identityLine}
        </span>
        <span className="font-mono tabular-nums font-bold text-[#7dd3fc] shrink-0">
          PWR {powerScore}
        </span>
      </div>
      <div className="text-[#cbd5e1] truncate">{damageLine}</div>
      <div className="text-[#94a3b8]">Grip: {identity.gripLabel}</div>
    </div>
  );
};
