/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AreaWikiDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `m00TheBogArea` (`M00 THE BOG`, id `'m00_the_bog'`, scope `'local'`) —
 * Starting zone of Belldor featuring a maze of downed trees, temple/monastery ruins, corrosive bog water zones, Sir Bedivere’s corpse, The Poe, and the secret Lady of the Lake arena.
 */
export const m00TheBogArea: AreaWikiDefinition = {
  id: 'm00_the_bog',
  name: 'M00 THE BOG',
  title: 'Starting Zone (bog-v2.md · LOCKED)',
  scope: 'local',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  world: 'Belldor (Camelot)',
  recommendedLevels: 'Levels 1–2',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md',
  description:
    'Starting zone of Belldor featuring a maze of downed trees, temple/monastery ruins, corrosive bog water zones, Sir Bedivere’s corpse, The Poe, and the secret Lady of the Lake arena.',
  lore:
    'Following orbital drop-pod impact, the pilot mechs reinitialize in the toxic boglands outside Camelot. Rescuing The Poe triggers Level 2 and unlocks the eastern exit toward Camelot Border Town.',
  localMapIds: [
    'map_bog_drop_zone',
    'map_deep_bog_maze',
    'map_bog_chunked_expanse',
    'map_bog_sunken_crypts',
    'map_bog_linear_spire',
    'map_bog_roundhouse_catacombs',
  ],
  globalMapIds: ['global_wetland_expanse_map'],
  connectedAreaIds: ['camelot_border_town', 'm01_orc_encampment', 'global_shattered_wilds_area'],
  spawnAnchor: { room: '-3,0', x: 120, y: 88 },
  exitAnchor: { room: '3,0', x: 248, y: 104 },
  waystation: {
    id: 'ws_bog_first_campfire',
    name: 'Bog Outskirts Campfire',
    regionId: 'region_belldor_outskirts',
    areaId: 'm00_the_bog',
    mapId: 'map_bog_drop_zone',
    room: '0,0',
    x: 128,
    y: 88,
    lore: 'First sheltered campfire clearing along the dry stone causeway east of the Starting Clearing.',
  },
  lootPool: {
    equipmentIds: [
      's2_turbine_khopesh',
      'aegis_charge_buckler',
      'n55_gladius',
      'm300_hasta',
      'ls900_swordspear',
      'sv12_viper',
      'arc_conductor',
      'grace_edge',
    ],
    gemIds: ['spinel', 'hematite', 'moonstone', 'charoite', 'rubellite'],
    consumableIds: ['demantoid_flask', 'grail_water'],
    equipmentDropChance: 0.45,
  },
  zoneFeatures: [
    { name: 'Starting Clearing (SE Dry Stone Causeway)', status: 'LOCKED', coord: '-3,0' },
    { name: 'Sunken Bog Expanse (26x18 Seamless Chunks)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Downed trees trail', status: 'LOCKED', coord: '-2,0' },
    { name: 'First Campfire (Respawn & Transit)', status: 'LOCKED', coord: '0,0' },
    {
      name: 'The Poe & Poe Lantern (2-room branch)',
      detail: 'North of the First Campfire across the elevated bridge',
      status: 'LOCKED',
      coord: '0,-2',
    },
    {
      name: "Bedivere's corpse",
      detail: 'Northern camp above the First Orc Party; Rusted Iron Key & Knightly Register',
      status: 'LOCKED',
      coord: '1,-1',
    },
    { name: 'Main Bog Entrance & Corrosive Water', status: 'LOCKED', coord: '3,0' },
    {
      name: 'Bog Threshold Campfire & Sunken Dungeon Waygate',
      detail: 'Eastern Waystation Campfire & 3-Floor Looping Dungeon Waygate Portal',
      status: 'LOCKED',
      coord: '3,2',
    },
    {
      name: 'Sunken Bog Crypts (3-Floor Looping Dungeon)',
      detail: '12 interconnected chambers across 3 floors with escalating loop cycles',
      status: 'LOCKED',
      coord: 'dng_f1_r1',
    },
    {
      name: 'Lady of the Lake arena',
      detail: 'Secret boss, return trigger',
      status: 'LOCKED',
      coord: '2,1',
    },
  ],
};
