/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ItemWikiDefinition, OrionExecutionContext, OrionState } from '../../../../types';

/** Row 3, Col 0: Moonstone Grail Flask 16x16 Base64 PNG */
export const FLASK_MOONSTONE_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAdklEQVR42sWS0Q3AIAhEmYUV2Imd2ImdbM6UhkSbgP3oJZeo8Z6gEm00XkQd3YERPOrq0+mpgmVclruP3bgFyD4CmNn0PwBcXACO/kCE2xCUq6rTEYx5qRVsEpEnFMZaGZBDGVYGMPNSAdbKr4G+Echuv0T1J14KIvCpSk2yhwAAAABJRU5ErkJggg==';

/**
 * Canonical database definition for `grailWaterItem` (`Moonstone Grail Flask`, id `'grail_water'`, slot `'consumable'`) — Restores +45 Shield Capacity and clears Shield Overload (Frame HP is only repairable at a Campfire or Waygate)....
 */
export const grailWaterItem: ItemWikiDefinition = {
  id: 'grail_water',
  name: 'Moonstone Grail Flask',
  category: 'consumable',
  description:
    'Basic Aether Field: Immediately restores broken field and grants 3.0s overload-break immunity. Advanced Energy Shield: Restores +45 Energy Shield Pool and ends active break cooldown.',
  lore: 'Luminescent Moonstone-distilled Grail water from Camelot desynchronization rifts.',
  buyPrice: 35,
  sellPrice: 15,
  iconColor: '#f8fafc',
  iconSprite: {
    base64: FLASK_MOONSTONE_BASE64,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
  onUse(state: OrionState, ctx: OrionExecutionContext) {
    state.shields.overloaded = false;
    state.shields.overloadTimer = 0;
    if (state.shields.mode === 'advanced_energy') {
      const maxPool = state.shields.maxEnergyPool || state.shields.maxCapacity || 100;
      const wasCooldown = state.shields.energyPhase === 'cooldown';
      const basePool = wasCooldown
        ? Math.floor(maxPool * (state.shields.snapRatio ?? 0.3))
        : state.shields.energyPool ?? state.shields.capacity;
      const nextPool = Math.min(maxPool, basePool + 45);
      state.shields.energyPool = nextPool;
      state.shields.capacity = nextPool;
      state.shields.cooldownTimer = 0;
      state.shields.energyPhase = nextPool >= maxPool ? 'active' : 'heat_charging';
      ctx.sound.playHeal();
      ctx.say('MOONSTONE FLASK: +45 ENERGY SHIELD & COOLDOWN CLEARED');
    } else {
      state.shields.basicBroken = false;
      state.shields.basicOverloadImmuneTimer = Math.max(
        state.shields.basicOverloadImmuneTimer || 0,
        3.0
      );
      state.shields.capacity = state.shields.maxCapacity;
      ctx.sound.playHeal();
      ctx.say('MOONSTONE FLASK: AETHER FIELD RESTORED (3.0S OVERLOAD IMMUNE)');
    }
    return true;
  },
};
