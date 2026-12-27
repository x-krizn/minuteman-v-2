/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ItemWikiDefinition } from '../../../../types';
import { SCROLL_ICON_BASE64 } from './bedivere_list';

/**
 * Canonical database definition for `bedivereNoteItem` (`Bedivere's Note`, id `'bedivere_note'`, slot `'key'`) — A weathered field dispatch left inside Sir Bedivere's campsite chest warning of the Æther anomaly pulsing just west of the clearing.
 */
export const bedivereNoteItem: ItemWikiDefinition = {
  id: 'bedivere_note',
  name: "Bedivere's Note",
  category: 'key',
  description:
    'A weathered dispatch sealed inside Sir Bedivere’s campsite chest, pointing back west toward the pulsing Æther Event.',
  lore:
    'Written in a hurried, steady hand: "The hearth still holds, though my frame fails. Something echoes in the clearing west of camp—an Æther resonance wearing my own stance. Do not step into the clearing unprepared; take my blade, heater, and bolt caster from the pack, then investigate the event."',
  buyPrice: 0,
  sellPrice: 0,
  iconColor: '#67e8f9',
  iconSprite: {
    base64: SCROLL_ICON_BASE64,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
};
