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
    'Following orbital drop-pod impact, the pilot mechs reinitialize in the toxic boglands outside Camelot. Rescuing The Poe and exploring the Bog unlocks the southern exit toward Camelot Border Town.',
  localMapIds: [
    'map_bog_drop_zone',
    'map_deep_bog_maze',
    'map_bog_chunked_expanse',
    'map_bog_linear_spire',
    'map_bog_roundhouse_catacombs',
  ],
  globalMapIds: ['global_wetland_expanse_map'],
  connectedAreaIds: ['camelot_border_town', 'global_shattered_wilds_area'],
  spawnAnchor: { room: '-3,0', x: 200, y: 200 },
  exitAnchor: { room: '3,0', x: 128, y: 176 },
  waystation: {
    id: 'ws_bog_first_campfire',
    name: 'Bog Outskirts Campfire',
    regionId: 'region_belldor_outskirts',
    areaId: 'm00_the_bog',
    mapId: 'map_bog_drop_zone',
    room: '0,0',
    x: 184,
    y: 248,
    lore: 'First sheltered campfire clearing directly East of the Dropsite; resting here a second time draws The Poe into the firelight.',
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
    { name: 'Dropsite (Central 3x3 Clearing · 24x24 Shoreline Spawn)', status: 'LOCKED', coord: '-3,0' },
    { name: 'Sunken Bog Expanse (62x50 Seamless Chunks)', status: 'LOCKED', coord: '-3,-1' },
    {
      name: 'Bog Campfire (East of Dropsite · 2nd Rest Spawns Poe)',
      status: 'LOCKED',
      coord: '0,0',
    },
    {
      name: 'East Ravine Orc Outpost (Unseals Albion Prison)',
      detail: 'Southeast via East Ravine & Mire Clearing; led by the Orc War Chief',
      status: 'LOCKED',
      coord: '1,0',
    },
    {
      name: "Bedivere's Camp (North Bog Path Spine)",
      detail: 'Between Upper Corridor (W) and Sunken Reliquary / Campfire spine (S); holds Bedivere’s List & Ring',
      status: 'LOCKED',
      coord: '1,-1',
    },
    {
      name: 'Sunken Reliquary (Sir Percival · Relic #1)',
      status: 'LOCKED',
      coord: '-1,2',
    },
    {
      name: 'Drowned Chapel (Sir Tristan · Relic #2)',
      status: 'LOCKED',
      coord: '1,2',
    },
    {
      name: 'Sunken Watchtower (Sir Bors & Gorgath · Relic #3)',
      status: 'LOCKED',
      coord: '2,-2',
    },
    {
      name: 'South Bog Path -> Border Town North Gate',
      status: 'LOCKED',
      coord: '3,0',
    },
  ],
};
