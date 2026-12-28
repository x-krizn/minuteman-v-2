/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TraitLineWikiDefinition } from '../../types';

/**
 * Canonical database definition for `guardianTrait` (`Dawnforge Guardian Kit`, id `'Guardian'`, load `'medium'`) — Dawnforge Guardian Coreplate & TI Manaheart Reactor Mk.IV (Medium Load) — physical barrier & layered anchor ki....
 */
export const guardianTrait: TraitLineWikiDefinition = {
  id: 'Guardian',
  name: 'Dawnforge Guardian Kit',
  frameModel: 'Trinity DE-14',
  weightClass: 'medium',
  defaultUtilityItem: 'TI Lightwell Recovery System',
  reactor: 'Mana',
  defaultDamageStyle: 'Pierce',
  identity: 'Dawnforge Guardian Coreplate & TI Manaheart Reactor Mk.IV (Medium Load) — physical barrier & layered anchor kit.',
  lore: 'Equipped with stabilizer anchors, shield emitters, and heavy physical barriers that draw focus via Presence.',
  baseShield: { type: 'physical', capacity: 100 },
  baseArmor: { type: 'Layered', threshold: 7, rating: 5, durability: 100 },
  startingLevel: 3,
  startingWeapons: ['spear_01_short', 'shield_02_heater'],
  startingAuxWeapon: 'shield_07_mote',
};
