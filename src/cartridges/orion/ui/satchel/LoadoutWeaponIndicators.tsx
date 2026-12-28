/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { GEMSTONE_REGISTRY } from '../../database/progression';
import { getWeaponModAndGemIndicatorSummary } from '../../systems/combat/weaponDisplayFormatters';
import { evaluateEquipmentPowerAndPrice } from '../../systems/vendorEconomySystem';
import { OrionState } from '../../types';
import { SpriteCanvasIcon } from './SatchelCanvases';

interface LoadoutWeaponIndicatorsProps {
  state: OrionState;
  weaponId: string | null | undefined;
}

/**
 * Renders the right-aligned Satchel Loadout indicator cluster for an equipped weapon row:
 * - Physical component mount boxes (`■` installed / `□` open) matching open mount count
 * - Live gemstone sprite sockets (component sockets + Magitech Factory Resonance Socket)
 * - Dynamic canonical `PWR` badge from `evaluateEquipmentPowerAndPrice(weaponId, 1.0)`
 */
export const LoadoutWeaponIndicators: React.FC<LoadoutWeaponIndicatorsProps> = ({
  state,
  weaponId,
}) => {
  if (!weaponId) return null;

  const indicators = getWeaponModAndGemIndicatorSummary(state, weaponId);
  const { powerScore } = evaluateEquipmentPowerAndPrice(weaponId, 1.0);

  return (
    <div className="flex items-center gap-2 shrink-0">
      {indicators.totalModBoxes > 0 && (
        <div
          className="flex items-center gap-0.5"
          title={indicators.modTooltip}
          aria-label={indicators.modTooltip}
        >
          {indicators.modBoxes.map((filled, idx) => (
            <span
              key={`mod-${idx}`}
              className={`w-2 h-2 border inline-block rounded-[1px] ${
                filled
                  ? 'bg-[#fb923c] border-[#fdba74]'
                  : 'bg-[#090d14] border-[#475569]'
              }`}
            />
          ))}
        </div>
      )}

      {indicators.gemSockets.length > 0 && (
        <div
          className="flex items-center gap-0.5"
          title={indicators.gemTooltip}
          aria-label={indicators.gemTooltip}
        >
          {indicators.gemSockets.map((gemId, idx) => {
            const gemDef = gemId ? GEMSTONE_REGISTRY[gemId] : null;
            if (gemDef?.iconBase64) {
              return (
                <span
                  key={`gem-${idx}`}
                  title={`Socket ${idx + 1}: ${gemDef.name}`}
                  className="inline-flex items-center justify-center w-3 h-3 rounded-[1px] bg-[#05070a] border border-[#ffffff55]"
                >
                  <SpriteCanvasIcon base64={gemDef.iconBase64} sizeClass="w-2.5 h-2.5" />
                </span>
              );
            }
            if (gemDef) {
              return (
                <span
                  key={`gem-${idx}`}
                  title={`Socket ${idx + 1}: ${gemDef.name}`}
                  className="w-2.5 h-2.5 rotate-45 border inline-block"
                  style={{
                    backgroundColor: gemDef.hexColor,
                    borderColor: '#ffffffaa',
                  }}
                />
              );
            }
            return (
              <span
                key={`gem-${idx}`}
                title={`Socket ${idx + 1}: Empty`}
                className="w-2 h-2 rotate-45 border border-[#64748b] bg-[#090d14] inline-block mx-[1px]"
              />
            );
          })}
        </div>
      )}

      <span className="text-[9px] font-mono tabular-nums font-bold px-1.5 py-0.5 rounded-xs bg-[#0f172a] border border-[#334155] text-[#7dd3fc] shrink-0">
        PWR {powerScore}
      </span>
    </div>
  );
};
