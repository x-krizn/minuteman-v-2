/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RegionDefinition } from '../../../../../types';

/**
 * Canonical database definition for `regionBelldorCamelotHeartland` (`Belldor — Camelot Border Town & Interior`, id `'region_belldor_camelot_heartland'`, scope `'local'`) —
 * The contested gateway settlement of Camelot Border Town (`border-town-v1.md`, `LOCKED`) and the sealed Deep Dungeon / Camelot Interior Waygate (`UNDEFINED`, `OD-BT-01`).
 */
export const regionBelldorCamelotHeartland: RegionDefinition = {
  id: 'region_belldor_camelot_heartland',
  name: 'Belldor — Camelot Border Town, Albion & Spoke Capitals',
  title: 'Camelot Border Town, Albion Hub & Four Spoke Capitals (LOCKED)',
  scope: 'local',
  world: 'Belldor (Camelot)',
  culture: 'Arthurian (Canon Original Story)',
  defaultBiomeId: 'camelot_border_town',
  desyncStatus: 'Drifting',
  description:
    'The contested gateway settlement of Camelot Border Town, the Albion Outer Wards & Waygate Concourse, the Four Open Spoke Capitals (Caer-Usk, Tintagael, Carduel, Joyous Gard), and the 4-Seal-Gated Albion Inner Citadel.',
  lore:
    'Before the catastrophe, Albion (Camelot) was a center of magic and governance with one of the largest waygates in the network. Four radial causeways link the Round Table Concourse to the outer Spoke Capitals and their Knight Keeps.',
  localAreaIds: ['camelot_border_town', 'camelot_interior'],
  globalAreaIds: ['global_shattered_wilds_area', 'global_aether_drift_corridor_area'],
  connectedRegionIds: [
    'region_belldor_outskirts',
    'region_tyrranus_frontier',
    'global_aether_sea_expanse',
  ],
  waygate: {
    id: 'wg_camelot_sanctum',
    name: 'Albion Round Table Colossal Waygate',
    world: 'Belldor (Camelot)',
    regionId: 'region_belldor_camelot_heartland',
    areaId: 'camelot_interior',
    mapId: 'map_camelot_waygate_depths',
    room: '6,0',
    x: 104,
    y: 72,
    desyncStatus: 'Drifting',
    lore: 'Colossal archway of stone, root, and mineral at the heart of Albion linking the four Spoke Capitals and the wider u00 Universe.',
  },
};
