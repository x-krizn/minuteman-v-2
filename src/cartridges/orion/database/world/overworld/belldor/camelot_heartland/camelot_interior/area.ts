/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AreaWikiDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `camelotInteriorArea` (`CAMELOT INTERIOR`, id `'camelot_interior'`, scope `'local'`) —
 * Next major zone of Belldor accessed via the Camelot Waygate beneath the Deep Dungeon (`OD-BT-01`). Currently `UNDEFINED` in zone documentation and sealed behind Waygate/Æther Fog locks.
 */
export const camelotInteriorArea: AreaWikiDefinition = {
  id: 'camelot_interior',
  name: 'ALBION HUB & FOUR SPOKE CAPITALS',
  title: 'Albion Outer Wards, Four Spoke Capitals & Inner Citadel (LOCKED)',
  scope: 'local',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  world: 'Belldor (Camelot)',
  recommendedLevels: 'Levels 5–10',
  specStatus: 'LOCKED',
  docRef: 'Belldor Regional Atlas & Revision Plan §Phase 3 · worlds.md §1',
  description:
    'The central hub of Belldor: Albion Outer Wards (Causeway Gate, Artisan Bailey with the Cyclopean Dwarf Forge, Tournament Lists, and Round Table Concourse), four open radial Spoke Capitals (Carduel, Caer-Usk, Tintagael, Joyous Gard), and the 4-Seal-Gated Albion Inner Citadel (Castle of Maidens & High Keep of Pendragon).',
  lore:
    'At the heart of Belldor stands the Round Table Concourse and its Colossal Waygate. Four radial spoke roads extend to the outer capitals, while the Inner Citadel remains sealed behind the Four Sovereign Seals of the Round Table.',
  localMapIds: ['map_camelot_waygate_depths', 'map_belldor_spoke_capitals'],
  globalMapIds: ['global_aether_drift_bridge_map'],
  connectedAreaIds: [
    'camelot_border_town',
    'tyrranus_marble_gatehead',
    'global_aether_drift_corridor_area',
  ],
  spawnAnchor: { room: '6,0', x: 32, y: 96 },
  exitAnchor: { room: '6,0', x: 136, y: 96 },
  waystation: {
    id: 'ws_camelot_waygate_sanctum',
    name: 'Albion Causeway Gate Waystation Hearth',
    regionId: 'region_belldor_camelot_heartland',
    areaId: 'camelot_interior',
    mapId: 'map_camelot_waygate_depths',
    room: '6,0',
    x: 48,
    y: 40,
    lore: 'Primary calibration plinth and Waystation Hearth at the Albion Causeway Gate.',
  },
  zoneFeatures: [
    {
      name: 'Albion Causeway Gate & Waystation Hearth',
      detail: 'Central entry from Border Town Cathedral (`5,0`)',
      status: 'LOCKED',
      coord: '6,0',
    },
    {
      name: 'The Artisan Bailey & Cyclopean Dwarf Forge',
      detail: 'Mastercraft Frame & Weapon Reforging Sanctuary',
      status: 'LOCKED',
      coord: '6,-1',
    },
    {
      name: 'The Tournament Lists',
      detail: 'Repeatable Combat Trials & Knight Challenges',
      status: 'LOCKED',
      coord: '6,1',
    },
    {
      name: 'The Round Table Concourse & Colossal Waygate',
      detail: 'Radial Hub to 4 Spoke Capitals & 4-Seal Citadel Gate',
      status: 'LOCKED',
      coord: '8,0',
    },
    {
      name: 'North Spoke: Carduel & The Green Chapel Hold',
      detail: 'Sir Gawain → Seal of the North March (`seal_north_march`)',
      status: 'LOCKED',
      coord: '8,-1',
    },
    {
      name: 'West Spoke: Caer-Usk & The Chapel Perilous',
      detail: 'Sir Pellinore & Questing Beast → Seal of the Legion (`seal_legion`)',
      status: 'LOCKED',
      coord: '8,1',
    },
    {
      name: 'Southwest Spoke: Tintagael & Tower of the Red Launds',
      detail: 'Sir Gareth → Seal of the Tide (`seal_tide`)',
      status: 'LOCKED',
      coord: '8,2',
    },
    {
      name: 'East Spoke: Joyous Gard & The Dolorous Tower',
      detail: 'Sir Lancelot → Seal of the White Tower (`seal_white_tower`)',
      status: 'LOCKED',
      coord: '9,-1',
    },
    {
      name: 'Albion Inner Citadel: Castle of Maidens & High Keep of Pendragon',
      detail: 'Sir Galahad (`9,0`) & King Arthur (`10,0`) behind 4 Sovereign Seals',
      status: 'LOCKED',
      coord: '9,0',
    },
  ],
};
