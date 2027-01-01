/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RoomDefinition } from '../../../../../../types';
import { assembleRoomFromStairPrefab } from '../../../../global/volumetricStairPrefabs';

// ─── 1. EASTERN ORC RAVINE APPROACH PATH (4 HANDCRAFTED L-SHAPE ROOMS) ────────

/**
 * Canonical database definition for `roomBogOrcPath1` (`East Ravine Overlook`, coord `"bog_orc_p1"`).
 * Revised `35x14` (`4x2`-chunk) northern rim approach descending across a chasm (`_`) via volumetric stairs (`//`)
 * into a stone ravine labyrinth hiding a lantern-lit cache (`lC`) and opening South (`cols 21..25`) into `East Ravine Stone Mire` (`bog_orc_p2`).
 */
export const roomBogOrcPath1: RoomDefinition = {
  id: 'room_bog_orc_p1_overlook',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_p1',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'East Ravine Overlook',
  bannerTitle: 'EAST RAVINE OVERLOOK · RAVINE APPROACH (1/4)',
  landmarkLabel: 'CHASM STAIR DESCENT & HIDDEN ALCOVE CACHE (SOUTH TO STONE MIRE)',
  cols: 35,
  rows: 14,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.64,
    playerVisionRadiusPx: 88,
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'n55_gladius', 'aegis_charge_buckler'],
    gemIds: ['hematite', 'spinel'],
    equipmentDropChance: 0.55,
  },
  routes: {
    N: { targetKeyCoord: 'bog_raid_camp', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_orc_p2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 10, ry: 0, startCx: 32, startCy: 35, chunksW: 4, chunksH: 2 },
  grid: [
    '...................................',
    '.......#.............#.........#..#',
    '......#__....._...//_#....__.......',
    '#____#____###___#//__####____######',
    '#_____________#//_____##_________##',
    '#..................................',
    '#;;;.....;;.....;;;;;......;;......',
    '#;;;;;;;#;;;#;#;#;;;#;###;;;;;;#;;#',
    '######;;#;;######;;########;#;;####',
    '#####;;#;;;####;;;;;;#######;;#####',
    '######;;;########;;;#######;;######',
    '######;;##########;;;;####;;#######',
    '######lC############;;;##;;########',
    '#####################;;;;;#########',
  ],
  cache: {
    scrap: 30,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'hematite', count: 1 },
    ],
    toast: 'LOOTED RAVINE OVERLOOK ALCOVE: +30 SCRAP, DEMANTOID FLASK & HEMATITE GEM',
  },
};

/**
 * Canonical database definition for `roomBogOrcPath2` (`East Ravine Stone Mire`, coord `"bog_orc_p2"`).
 * Revised `35x16` (`4x2`-chunk) orc-patrolled stone mire labyrinth housing the sole consolidated East Ravine
 * Wayfarer Lantern (`L` at `5,3`) and a twin-lantern Vault Chest (`l;;V;;l` at `27,14`), opening East into `East Ravine Mire Path` (`bog_orc_p3`).
 */
export const roomBogOrcPath2: RoomDefinition = {
  id: 'room_bog_orc_p2_stone_mire',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_p2',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'East Ravine Stone Mire',
  bannerTitle: 'EAST RAVINE STONE MIRE · WAYFARER LANTERN (2/4)',
  landmarkLabel: 'WAYFARER LANTERN SANCTUM, ORC PATROL & VAULT CHEST (EAST TO MIRE PATH)',
  cols: 35,
  rows: 16,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.48,
    cornerShadowIntensity: 0.68,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  lootPool: {
    equipmentIds: ['m300_hasta', 'aegis_charge_buckler', 's2_turbine_khopesh', 'sv12_viper'],
    gemIds: ['moonstone', 'spinel', 'hematite'],
    equipmentDropChance: 0.85,
  },
  routes: {
    N: { targetKeyCoord: 'bog_orc_p1', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_orc_p3', routeTotal: 0 },
  },
  chunkPlacement: { rx: 11, ry: 0, startCx: 32, startCy: 37, chunksW: 4, chunksH: 2 },
  grid: [
    '##########;;;;#######;;;;;#########',
    '###;;;;;;;;;##;;;;;;;;;;;;;;;;;;;;#',
    '#;;;....;;;..##;;###;;;;;;;;;;#####',
    '#;;..L...;....##;;##;;;;;;#########',
    '#;;.....;;;..;##;;l#;;;;;;;;o;;;#;#',
    '#;;;...;;;;;;;;;;;###s;;;;o;;;#;;;#',
    '##;;;;;;;....;;;;;##;;;;;#;s;#;;;;;',
    '###;;;;...;;;;;;;####;;;#;;;;;;#;;;',
    '####;;;;;;;;############;;;;###;;;;',
    '#####;;;;#;;;########;;;;;;#####;;;',
    '#####;;;;;;;;###########;;;######;;',
    '#######;;;;;############;;#########',
    '########;;;;;;;;;;;;;;;;;;;########',
    '##########;;;;;;;;;;;;;;;;;;;;#####',
    '########################l;;V;;l####',
    '###################################',
  ],
  cache: {
    scrap: 45,
    items: [
      { itemId: 'grail_water', count: 1 },
      { itemId: 'moonstone', count: 1 },
    ],
    toast: 'LOOTED STONE MIRE VAULT: +45 SCRAP, GRAIL WATER & MOONSTONE GEM',
  },
};

/**
 * Canonical database definition for `roomBogOrcPath3` (`East Ravine Mire Path`, coord `"bog_orc_p3"`).
 * Revised `29x20` (`3x3`-chunk) marsh approach transitioning from enclosed mire stone into corrosive water (`~`),
 * featuring an orc vanguard ambush in the southern trees and a concealed southwest lantern cache (`lC`), opening row-for-row East into `East Ravine Mire Pond` (`bog_orc_p4`).
 */
export const roomBogOrcPath3: RoomDefinition = {
  id: 'room_bog_orc_p3_mire_path',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_p3',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'East Ravine Mire Path',
  bannerTitle: 'EAST RAVINE MIRE PATH · RAVINE APPROACH (3/4)',
  landmarkLabel: 'CORROSIVE SHORELINE, ORC AMBUSH & HIDDEN CACHE (EAST TO MIRE POND)',
  cols: 29,
  rows: 20,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.5,
    cornerShadowIntensity: 0.7,
    playerVisionRadiusPx: 82,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  lootPool: {
    equipmentIds: ['sv12_viper', 'm300_hasta', 's2_turbine_khopesh'],
    gemIds: ['spinel', 'charoite'],
    equipmentDropChance: 0.65,
  },
  routes: {
    W: { targetKeyCoord: 'bog_orc_p2', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_orc_p4', routeTotal: 0 },
  },
  chunkPlacement: { rx: 12, ry: 0, startCx: 36, startCy: 37, chunksW: 3, chunksH: 3 },
  grid: [
    '#############################',
    '#######;;;;;;;;;;;;;;;;;;;;;;',
    '#####;;;;,,,,,,,,............',
    '####;;;,,,,,.........~~~~~~~~',
    '###;;;;;,,,........~~~~~~~~~~',
    '##;;;;;;;,,,,....~~~~~~~~#~~~',
    '#;;;;;;;;;;;;;....~~~~~~~~~~~',
    ';;;;;;;;;;;;;;..;;~~~~~~~~~~~',
    ';;;;;;;;;;;;;...;;;~~~~~~~#~~',
    ';;;;;;;;;;;;;.#.;;;~~~~~~~~~~',
    ';;;;;;;;;;;;;##;;;;;;~~~~~~~~',
    ';;;;;;;;;;;;###;;;;#;;;~~~~~~',
    '#;;;;;;;;;;;;;,,,,,..;;;;~~~~',
    '####..###;;;;##P,,...;;;;;~~~',
    '##.....###.....##,,...;;;;;;;',
    '#.......####.o...,o..,,,,..;;',
    '#.......###....#,o,,P,,P,,.;;',
    '#......####.s.##,,,s,,s,,,...',
    '##.lC.##########,P,,,,,,,,.##',
    '#############################',
  ],
  cache: {
    scrap: 35,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'spinel', count: 1 },
    ],
    toast: 'LOOTED MIRE PATH CACHE: +35 SCRAP, DEMANTOID FLASK & SPINEL GEM',
  },
};

/**
 * Canonical database definition for `roomBogOrcPath4` (`East Ravine Mire Pond`, coord `"bog_orc_p4"`).
 * Revised `29x20` (`3x3`-chunk) corrosive mire basin patrolled along its northern ledge by orc scouts,
 * centered on a Bog Wurm (`W`) guarding an island treasure cache (`C`), with a southern dry approach leading East into `Mire Clearing` (`bog_orc_mc1`).
 */
export const roomBogOrcPath4: RoomDefinition = {
  id: 'room_bog_orc_p4_mire_pond',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_p4',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'East Ravine Mire Pond',
  bannerTitle: 'EAST RAVINE MIRE POND · RAVINE APPROACH (4/4)',
  landmarkLabel: 'BOG WURM ISLAND CACHE & MIRE CLEARING APPROACH (EAST TO MIRE CLEARING)',
  cols: 29,
  rows: 20,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.72,
    playerVisionRadiusPx: 82,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout', W: 'bog_wurm' },
  lootPool: {
    equipmentIds: ['ls900_swordspear', 'm350_mauler', 'aegis_charge_buckler', 'tig_edge'],
    gemIds: ['kyanite', 'titanite', 'moonstone'],
    equipmentDropChance: 0.85,
  },
  routes: {
    W: { targetKeyCoord: 'bog_orc_p3', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_orc_mc1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 13, ry: 0, startCx: 39, startCy: 37, chunksW: 3, chunksH: 3 },
  grid: [
    '#############################',
    ';;;;;;;;;;o;;s;;;;;##########',
    ';;;;;;;;;;;;;;;;;;;;;########',
    '~~~~~~~~~~~~~~~;;;;;;;;######',
    '~~~~~~~~~~~~~~~~~~~~;;;######',
    '~~~~~~~~~~~~~~~~~~~~~~~~#####',
    '~~~~~~~~~~~~~~~~~~~~~~~######',
    '~~~~~~~~~~~#~~~~~~~~~;;;#####',
    '~~~~~~~~~~#~~~~~~~~~~~#######',
    '~~~~~~~~~##~~~~~~~~##########',
    '~~~~~~~.###.~W~~~~~~~~~~;####',
    '~~~~~~..,##,.~~~~~~~~~~######',
    '~~~~~~~.,C,.~~~~~~~~~~~~~~;;;',
    '~~~~~~~~.,..~~~~~~~~~~~~~~~~~',
    ';;~~~~~~~..~~~~~~~~~~~~~~~~~;',
    ';;;;~~~~~~~~~~~~~~~~~~~~~~~;;',
    '...;;;~~~~~~~~~~~~~~~~~~;;;;;',
    '....;;;;;;;;;;;;;;;;;;;;;;...',
    '#............................',
    '#############################',
  ],
  cache: {
    scrap: 50,
    items: [
      { itemId: 'grail_water', count: 1 },
      { itemId: 'kyanite', count: 1 },
    ],
    toast: 'LOOTED MIRE POND ISLAND CACHE: +50 SCRAP, GRAIL WATER & KYANITE GEM',
  },
};

// ─── 1B. MIRE CLEARING APPROACH (3 SEAMLESS ROOMS: POND -> CLEARING -> VESTIBULE) ─

/**
 * Canonical database definition for `roomBogMireClearingExit` (`Mire Clearing`, coord `"bog_orc_mc1"`).
 * Authored `20×30` southern Mire Clearing chamber stitched flush east of `bog_orc_p4` and south of `bog_orc_mc2`.
 */
export const roomBogMireClearingExit: RoomDefinition = {
  id: 'room_bog_orc_mc1_mire_clearing_exit',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_mc1',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Mire Clearing',
  bannerTitle: 'MIRE CLEARING',
  landmarkLabel: 'MIRE CLEARING',
  cols: 20,
  rows: 30,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.5,
    cornerShadowIntensity: 0.7,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    W: { targetKeyCoord: 'bog_orc_p4', routeTotal: 0 },
    N: { targetKeyCoord: 'bog_orc_mc2', routeTotal: 0 },
  },
  chunkPlacement: {
    rx: 13,
    ry: 1,
    startCx: 42,
    startCy: 36,
    chunksW: 2,
    chunksH: 4,
    title: 'Mire Clearing',
  },
  grid: [
    '#,,,..,,,,,#########',
    ',,,,...,,,,,########',
    '#,,,,..,,,,,,,######',
    '##,,,,...,,,,,,,,###',
    '###,,...,,,,,,,,####',
    '####,,,..,,,,,,,,,##',
    ',,,,,......,,,,,,,,,',
    '....................',
    '.............,P,....',
    ',,,,,,,,...,P,,,,,,,',
    '#,,,P,,,,..,P,,,,###',
    '##,,,PP,,...,P,,,PPP',
    '##;;,PP,,o..,,P,s,,P',
    '#;;;#P,,,..,P,,,,PPP',
    '#;C##;;,,...,P,s,,PP',
    '####;;;;....,,PP,,PP',
    '##;;;#;;...,,,P,,,,P',
    '###;;;#;;...,P,,,.,P',
    '#####;#;;..,P,...,,P',
    '#####;;#;...,P,,..,P',
    '###;;;;##;...,#,...P',
    '###########...,...PP',
    ';;;;;;C#####......##',
    ';;;;;;;;##....######',
    ';;;;;..........#####',
    ';;;.............####',
    ';..................#',
    '....................',
    '....................',
    '####################',
  ],
  cache: {
    scrap: 25,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED MIRE CLEARING CACHE: +25 SCRAP & DEMANTOID FLASK',
    suppressBonusDrops: true,
  },
};

/**
 * Canonical database definition for `roomBogMireClearingEast` (`Mire Clearing`, coord `"bog_orc_mc2"`).
 * Authored `20×30` northwest Mire Clearing chamber north of `bog_orc_mc1`,
 * with its 2-tile northern opening extending into the surrounding Bog Wilds and east seam joining `bog_orc_mc3`.
 */
export const roomBogMireClearingEast: RoomDefinition = {
  id: 'room_bog_orc_mc2_mire_clearing_west',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_mc2',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Mire Clearing',
  bannerTitle: 'MIRE CLEARING',
  landmarkLabel: 'MIRE CLEARING',
  cols: 20,
  rows: 30,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.48,
    cornerShadowIntensity: 0.68,
    playerVisionRadiusPx: 86,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    S: { targetKeyCoord: 'bog_orc_mc1', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_orc_mc3', routeTotal: 0 },
  },
  chunkPlacement: {
    rx: 13,
    ry: -1,
    startCx: 42,
    startCy: 32,
    chunksW: 2,
    chunksH: 4,
    title: 'Mire Clearing',
  },
  grid: [
    '#########,,#########',
    '##,,,,,,,,,,,,,,,,,,',
    '#######,,,,,,,,,,,,,',
    '##,,,######,,,,,,,,,',
    '##,,,,,,####,,,,,,,,',
    '#,,#C#,,,##,,,,,,,,,',
    '#,,###,#####,,,,....',
    ',,,,,,,,s,##,,,,,...',
    '##,,,,,,###,,,.#....',
    '###,,o,,##,,,.......',
    '####,,,,##,,,.##....',
    '##,,,,,,##,,,###....',
    '#,,,,,,,,##,,,.#....',
    '##,,,....,,#,,.##...',
    '####,,......,,##,...',
    '#l,#######,,,##,....',
    '#,,....####,,.......',
    '#...s...####,,,.....',
    '#.s...s.####,,,.....',
    '#...o....####,,.....',
    '#.......####,,,.....',
    '#.....####,,,......,',
    '#...####,,,.......,,',
    '#..###,,.........,,,',
    ',,,,,,..........,###',
    '#,,,,.....,,,,###,,,',
    '#,,,,,....,####,,,,,',
    '#,,,,,,,,,#,,,,,,,,,',
    '#,,,,,,.,##,,,,,,,,,',
    '#,,,...,,,,,,,######',
  ],
  cache: {
    scrap: 30,
    items: [{ itemId: 'grail_water', count: 1 }],
    toast: 'LOOTED MIRE CLEARING CACHE: +30 SCRAP & GRAIL WATER',
    suppressBonusDrops: true,
  },
};

/**
 * Canonical database definition for `roomBogMireClearingWest` (`Mire Clearing`, coord `"bog_orc_mc3"`).
 * Authored `25×30` eastern Mire Clearing chamber stitched flush east of `bog_orc_mc2`,
 * leading via its upper-east stone road straight into the Orc Ravine Gatehouse (`bog_orc_d1`).
 */
export const roomBogMireClearingWest: RoomDefinition = {
  id: 'room_bog_orc_mc3_mire_clearing_east',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_mc3',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Mire Clearing',
  bannerTitle: 'MIRE CLEARING',
  landmarkLabel: 'MIRE CLEARING',
  cols: 25,
  rows: 30,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.5,
    cornerShadowIntensity: 0.7,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    W: { targetKeyCoord: 'bog_orc_mc2', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_orc_d1', routeTotal: 0 },
  },
  chunkPlacement: {
    rx: 14,
    ry: -1,
    startCx: 44,
    startCy: 32,
    chunksW: 3,
    chunksH: 4,
    title: 'Mire Clearing',
  },
  grid: [
    '#########################',
    ',,,,,,,,..............C##',
    '..........#PPP..#########',
    '........,,,,,P,,,,,,#####',
    '......,,,,,,,,,,,,,,,,###',
    '......P....,,,,,,,,,:::::',
    '..,,,,P,,..,,,:::::::::::',
    '.,,,,###,,..,,,,:::::::::',
    '..,,,,,#,,,...,,,,,,:::::',
    '..,,,,,##,,,..,,o,,,,,###',
    '...,,,,####,,...,,,,,,,##',
    '....,P,,,###,..,,,,,s,,,#',
    '....,,,,,###,,..P,,,,,,,#',
    '...,,,,,####,,...,,PP,,,#',
    '..,P,,,####,,,....,,P,,,#',
    '...,,,,,####,,,,.,..,.,,#',
    '..,,P,,####,,,..,,.,,.,,#',
    '..,,,,##,,,,.....,s..,,##',
    '.,,,,####,,,,.o....,,,###',
    '..,,,##,,,,.....,P,.,,###',
    '...,,,,,,###,,,....,,,,##',
    ',,,,#######,,.....,P,,,##',
    ',,#######,,,,....,,,,,###',
    ',,,###,,,,,,,o,,,,,######',
    ',,#####,,,,,,,,,,,,######',
    ',,,###,,,,s,,,s,,,#######',
    ',,,,##,,,,,,,,,,,,#######',
    ',,,,###,,,,,,,,,#########',
    ',,,#####,,lC,,###########',
    '#########################',
  ],
  cache: {
    scrap: 30,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED MIRE CLEARING CACHE: +30 SCRAP, DEMANTOID FLASK & GRAIL WATER',
    suppressBonusDrops: true,
  },
};

// ─── 2. EASTERN ORC RAVINE MINI-DUNGEON INTERIOR (6 ROOMS + BOSS 1,0) ────────

/**
 * Canonical database definition for `roomBogOrcDng1` (`Orc Ravine Gatehouse`, coord `"bog_orc_d1"`).
 */
export const roomBogOrcDng1: RoomDefinition = {
  id: 'room_bog_orc_d1_gatehouse',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_d1',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Orc Ravine Gatehouse',
  bannerTitle: 'EASTERN ORC RAVINE · WALLED GATEHOUSE VESTIBULE',
  landmarkLabel: 'ONE-WAY ORC RAVINE VESTIBULE (EAST TO PALISADE · SOUTH TO KENNEL)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 82,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    W: { targetKeyCoord: 'bog_orc_mc3', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_orc_d2', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_orc_d3', routeTotal: 0 },
  },
  chunkPlacement: { rx: 14, ry: 0, startCx: 47, startCy: 32, chunksW: 2, chunksH: 2 },
  grid: [
    '################',
    '#,,,l..::..l,,,#',
    '#,,..::::::..o,#',
    '####~::P:::~~,,#',
    ':::G:.::::::..:#',
    ':::G::::::::::::',
    ':::G::::::::::::',
    '####;..::::..;;#',
    '#,,s..:P::::..,#',
    '#,,,P..::..P,,,#',
    '#,,,,,::::,,,,,#',
    '######::::######',
  ],
};

/**
 * Canonical database definition for `roomBogOrcDng2` (`Raider Palisade Courtyard`, coord `"bog_orc_d2"`).
 */
export const roomBogOrcDng2: RoomDefinition = {
  id: 'room_bog_orc_d2_palisade_courtyard',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_d2',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Raider Palisade Courtyard',
  bannerTitle: 'EASTERN ORC RAVINE · RAIDER PALISADE COURTYARD',
  landmarkLabel: 'FORTIFIED ORC STOCKADE & FLANKING PILLARS',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 82,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    W: { targetKeyCoord: 'bog_orc_d1', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_orc_d4', routeTotal: 0 },
  },
  chunkPlacement: { rx: 15, ry: 0, startCx: 50, startCy: 32, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t1_a', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['W', 'S'],
    addCornerLanterns: true,
    placements: [
      { char: 'o', x: 6, y: 2 },
      { char: 's', x: 10, y: 8 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogOrcDng3` (`Flooded Forager Kennel`, coord `"bog_orc_d3"`).
 */
export const roomBogOrcDng3: RoomDefinition = {
  id: 'room_bog_orc_d3_forager_kennel',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_d3',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Flooded Forager Kennel',
  bannerTitle: 'EASTERN ORC RAVINE · FLOODED FORAGER KENNEL',
  landmarkLabel: 'SUNKEN RAIDER PITS & ACIDIC TRENCHES',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 82,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    N: { targetKeyCoord: 'bog_orc_d1', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_orc_d4', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_orc_d5', routeTotal: 0 },
  },
  chunkPlacement: { rx: 14, ry: 1, startCx: 47, startCy: 35, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t1_b', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['N', 'E', 'S'],
    addCornerLanterns: true,
    placements: [
      { char: 's', x: 6, y: 3 },
      { char: 'o', x: 9, y: 8 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogOrcDng4` (`War-Drum Garrison Pit`, coord `"bog_orc_d4"`).
 */
export const roomBogOrcDng4: RoomDefinition = {
  id: 'room_bog_orc_d4_wardrum_pit',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_d4',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'War-Drum Shrine Antechamber',
  bannerTitle: 'EASTERN ORC RAVINE · PRE-BOSS SHRINE BUFFER',
  landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · EAST TO ORC WAR CHIEF ARENA',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.64,
    playerVisionRadiusPx: 88,
    ambientTintColor: '#f59e0b',
  },
  routes: {
    N: { targetKeyCoord: 'bog_orc_d2', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_orc_d3', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_orc_d6', routeTotal: 0 },
    E: { targetKeyCoord: '1,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: 15, ry: 1, startCx: 50, startCy: 35, chunksW: 2, chunksH: 2 },
  grid: [
    '######::::######',
    '#,,l..::::..l,,#',
    '#,....::::....,#',
    '#,..::P::P::..,#',
    '#,..:H::::::..,#',
    '::::::::::::::::',
    '::::::::::::::::',
    '#,..::P::P::..,#',
    '#,....::::....,#',
    '#,,P..::::..P,,#',
    '#,,,,.::::.,,,,#',
    '######::::######',
  ],
};

/**
 * Canonical database definition for `roomBogOrcDng5` (`Plundered Supply Dugout`, coord `"bog_orc_d5"`).
 */
export const roomBogOrcDng5: RoomDefinition = {
  id: 'room_bog_orc_d5_supply_dugout',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_d5',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Plundered Supply Dugout',
  bannerTitle: 'EASTERN ORC RAVINE · PLUNDERED SUPPLY DUGOUT',
  landmarkLabel: 'STOLEN CAMELOT PROVISIONS & ORC AMBUSHERS',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.55,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 82,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    N: { targetKeyCoord: 'bog_orc_d3', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_orc_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: 14, ry: 2, startCx: 47, startCy: 38, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t3_b', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['N', 'E'],
    addCornerLanterns: true,
    placements: [
      { char: 'C', x: 11, y: 2 },
      { char: 's', x: 12, y: 5 },
      { char: 'o', x: 5, y: 6 },
      { char: 'o', x: 11, y: 9 },
    ],
  }),
  cache: {
    scrap: 28,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED ORC SUPPLY DUGOUT: +28 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomBogOrcDng6` (`Chieftain's Blood-Bridge`, coord `"bog_orc_d6"`).
 */
export const roomBogOrcDng6: RoomDefinition = {
  id: 'room_bog_orc_d6_blood_bridge',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_orc_d6',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: "Chieftain's Blood-Bridge",
  bannerTitle: "EASTERN ORC RAVINE · CHIEFTAIN'S BLOOD-BRIDGE",
  landmarkLabel: 'SOUTHERN FLANK VAULT & HEAVY ORC GUARD',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 82,
  },
  enemySpawnTypes: { o: 'orc_warrior', W: 'bog_wurm', s: 'orc_scout' },
  routes: {
    N: { targetKeyCoord: 'bog_orc_d4', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_orc_d5', routeTotal: 0 },
  },
  chunkPlacement: { rx: 15, ry: 2, startCx: 50, startCy: 38, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t1_f', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['N', 'W'],
    addCornerLanterns: true,
    placements: [
      { char: 'o', x: 6, y: 2 },
      { char: 's', x: 5, y: 8 },
      { char: 'V', x: 11, y: 9 },
      { char: 'W', x: 9, y: 9 },
    ],
  }),
  cache: {
    scrap: 32,
    items: [{ itemId: 'grail_water', count: 1 }],
    toast: 'LOOTED RAVINE WAR-CHEST: +32 SCRAP & GRAIL WATER',
  },
};

// ─── 3. SUNKEN RELIQUARY APPROACH PATH (ROOMS 3 & 4 WEST OF -1,0) ────────────

/**
 * Canonical database definition for `roomBogPercPath3` (`Sunken Root-Causeway`, coord `"bog_perc_p3"`).
 * Expanded `30×18` (`3×2`-chunk) tangled root causeway flush West into `-1,0` (rows `7..10`)
 * and connecting East to `hSpan(50, 50, 16)` (rows `3..5` & `12..14`).
 */
export const roomBogPercPath3: RoomDefinition = {
  id: 'room_bog_perc_p3_root_causeway',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_perc_p3',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Sunken Root-Causeway',
  bannerTitle: 'SUNKEN ROOT-CAUSEWAY · RELIQUARY APPROACH (3/4)',
  landmarkLabel: 'TANGLED BOG ROOTS, CHASM BRIDGE & CORROSIVE FEN POOLS',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.48,
    cornerShadowIntensity: 0.7,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout', W: 'bog_wurm' },
  routes: {
    W: { targetKeyCoord: '-1,0', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_perc_p4', routeTotal: 0 },
  },
  chunkPlacement: { rx: -10, ry: 0, startCx: 47, startCy: 16, chunksW: 3, chunksH: 2 },
  grid: [
    '#####PP,,,~~~~~~~~~,,,PP######',
    '###,,P,~~~,,,~~~~,,,~~,,lC####',
    '##,,~~~~..###....###..~..;;###',
    '#,,~~~~..o;;;;//;;;;..:::::::#',
    '#,P,~~,,..;;;;//;;;;..::::::::',
    ',,,~~,,..:::P::::P:::..:::::::',
    ',,..,,..:::::::::::::::..~~~,,',
    '::::..:::::::l:::::::::..~~~,,',
    ':::::::::::::_//_:::::::::::::',
    '::::..:::::::_//_::::::..~~~,,',
    ',,..,,..:::P::::P:::..~~~,,P,#',
    ',,,~~,,..;;;..s..;;;..~~~..,,#',
    '#,P,~~,,..~~~....~~~..::::::::',
    '#,,~~~,,..~~W~~~~~~~..::::::::',
    '##,,~~~~,,P,~~~~~,P,,...::::.#',
    '###,,,~~~~~,,,,,,~~~,,P,,,####',
    '#####PP,,,~~~~~~~~~,,,PP######',
    '##############################',
  ],
  cache: {
    scrap: 28,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'hematite', count: 1 },
    ],
    toast: 'LOOTED ROOT-CAUSEWAY CACHE: +28 SCRAP, DEMANTOID FLASK & HEMATITE',
  },
};

/**
 * Canonical database definition for `roomBogPercPath4` (`Reliquary Causeway Arch`, coord `"bog_perc_p4"`).
 * Expanded `30×18` (`3×2`-chunk) weathered archway descending via volumetric stairs south into Sunken Reliquary (`-1,1`, cols `3..6` & `13..16`).
 */
export const roomBogPercPath4: RoomDefinition = {
  id: 'room_bog_perc_p4_reliquary_arch',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_perc_p4',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Reliquary Causeway Arch',
  bannerTitle: 'RELIQUARY CAUSEWAY ARCH · RELIQUARY APPROACH (4/4)',
  landmarkLabel: 'WEATHERED RELIQUARY ARCHWAY (SOUTH TO SUNKEN RELIQUARY MINI-DUNGEON)',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    W: { targetKeyCoord: 'bog_perc_p3', routeTotal: 0 },
    S: { targetKeyCoord: '-1,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: -11, ry: 0, startCx: 51, startCy: 16, chunksW: 3, chunksH: 2 },
  grid: [
    '#####PP,,,~~~~~~~~~,,,PP######',
    '###,,P,~~~,,,____,,,~~~,,P####',
    '##,,~~~~..###____###..~~~,lC##',
    ':::::::..;;;;::::;;;;..;;//;;#',
    ':::::::..s;;::P:P::;;o..;;;;.#',
    '::::..:::::::;;l;;::::::..;;,#',
    ',,..::::::P:::::::::P::..~~,,#',
    '##,,::..::::::://::::::..~~,,#',
    '##P,::..::::::://::::::..~~~,#',
    '##,,::..:::::::;;::::::..~~~,#',
    ',,..::..;;..:::;;:::..~~,,P,,#',
    ',,..::..;;..:::;;:::..~~~~,,##',
    ':::::::;;..s.::::::..~~~~,,###',
    ':::::::~~~..:::::::..~~~,,####',
    '::::...~~~..:::::::..P,,,#####',
    '#,,::::..~..:::::::.,PP#######',
    '#,,::::..P#P::::::P,##########',
    '###::::#####::::##############',
  ],
  cache: {
    scrap: 30,
    items: [
      { itemId: 'grail_water', count: 1 },
      { itemId: 'spinel', count: 1 },
    ],
    toast: 'LOOTED RELIQUARY ARCH PACK: +30 SCRAP, GRAIL WATER & SPINEL',
  },
};

// ─── 4. SUNKEN RELIQUARY MINI-DUNGEON INTERIOR (ROOMS 3-6 + -1,1 + -2,1 + BOSS -1,2) ─

/**
 * Canonical database definition for `roomBogPercDng3` (`Flooded Ossuary Hall`, coord `"bog_perc_d3"`).
 */
export const roomBogPercDng3: RoomDefinition = {
  id: 'room_bog_perc_d3_ossuary_hall',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_perc_d3',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Flooded Ossuary Hall',
  bannerTitle: 'SUNKEN RELIQUARY · FLOODED OSSUARY HALL',
  landmarkLabel: 'SUBMERGED MONASTIC RELIEFS & MIRE WURM AMBUSH',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  routes: {
    N: { targetKeyCoord: '-1,1', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_perc_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: -11, ry: 2, startCx: 51, startCy: 22, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t2_a', {
    cols: 16,
    rows: 12,
    floorChar: ':',
    openDirs: ['N', 'W'],
    addCornerLanterns: true,
    placements: [
      { char: 's', x: 5, y: 3 },
      { char: 'W', x: 11, y: 3 },
      { char: 's', x: 11, y: 8 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogPercDng4` (`Drowned Choir Gallery`, coord `"bog_perc_d4"`).
 */
export const roomBogPercDng4: RoomDefinition = {
  id: 'room_bog_perc_d4_choir_gallery',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_perc_d4',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Drowned Choir Gallery',
  bannerTitle: 'SUNKEN RELIQUARY · DROWNED CHOIR GALLERY',
  landmarkLabel: 'COLLAPSED CHOIR ARCHES & SEALED CACHE',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  enemySpawnTypes: {
    K: 'camelot_knight',
    s: 'bog_crawler',
  },
  routes: {
    E: { targetKeyCoord: '-2,1', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_perc_d5', routeTotal: 0 },
  },
  chunkPlacement: { rx: -13, ry: 1, startCx: 45, startCy: 19, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t2_b', {
    cols: 16,
    rows: 12,
    floorChar: ':',
    openDirs: ['E', 'S'],
    addCornerLanterns: true,
    placements: [
      { char: 'C', x: 3, y: 2 },
      { char: 'K', x: 11, y: 4 },
      { char: 's', x: 5, y: 7 },
      { char: 's', x: 11, y: 8 },
    ],
  }),
  cache: {
    scrap: 30,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED CHOIR GALLERY: +30 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomBogPercDng5` (`Collapsed Reliquary Crypt`, coord `"bog_perc_d5"`).
 */
export const roomBogPercDng5: RoomDefinition = {
  id: 'room_bog_perc_d5_reliquary_crypt',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_perc_d5',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Collapsed Reliquary Crypt',
  bannerTitle: 'SUNKEN RELIQUARY · COLLAPSED RELIQUARY CRYPT',
  landmarkLabel: 'ACID-CARVED CRYPT PILLARS & WURM DEN',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  enemySpawnTypes: {
    K: 'camelot_knight',
    o: 'orc_warrior',
    W: 'bog_wurm',
  },
  routes: {
    N: { targetKeyCoord: 'bog_perc_d4', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_perc_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: -13, ry: 2, startCx: 45, startCy: 22, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t2_c', {
    cols: 16,
    rows: 12,
    floorChar: ':',
    openDirs: ['N', 'E'],
    addCornerLanterns: true,
    placements: [
      { char: 'K', x: 6, y: 5 },
      { char: 'W', x: 12, y: 5 },
      { char: 'o', x: 10, y: 9 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogPercDng6` (`Sanctum Culvert Antechamber`, coord `"bog_perc_d6"`).
 */
export const roomBogPercDng6: RoomDefinition = {
  id: 'room_bog_perc_d6_culvert_antechamber',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_perc_d6',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Sanctum Culvert Shrine Buffer',
  bannerTitle: 'SUNKEN RELIQUARY · PRE-BOSS SHRINE BUFFER',
  landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · SOUTH TO SIR PERCIVAL ARENA',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.64,
    playerVisionRadiusPx: 88,
    ambientTintColor: '#38bdf8',
  },
  routes: {
    N: { targetKeyCoord: '-2,1', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_perc_d5', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_perc_d3', routeTotal: 0 },
    S: { targetKeyCoord: '-1,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: -12, ry: 2, startCx: 48, startCy: 22, chunksW: 2, chunksH: 2 },
  grid: [
    '######::::######',
    '#,,l..::::..l,,#',
    '#,....::::....,#',
    '#,..::P::P::..,#',
    '#,..:H::::::..,#',
    '::::::::::::::::',
    '::::::::::::::::',
    '#,..::P::P::..,#',
    '#,....::::....,#',
    '#,,P..::::..P,,#',
    '#,,,,.::::.,,,,#',
    '######::::######',
  ],
};

// ─── 5. DROWNED CHAPEL APPROACH PATH (4 ROOMS SOUTH OF 3,2) ──────────────────

/**
 * Canonical database definition for `roomBogTrisPath1` (`Submerged Cloister Road`, coord `"bog_tris_p1"`).
 * Expanded `30×18` (`3×2`-chunk) monastic causeway flush between `bog_tris_p2` (West) and `bog_bell_tower` (East) on rows `7..10`.
 */
export const roomBogTrisPath1: RoomDefinition = {
  id: 'room_bog_tris_p1_cloister_road',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_tris_p1',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Submerged Cloister Road',
  bannerTitle: 'SUBMERGED CLOISTER ROAD · DROWNED CHAPEL TRAIL (1/4)',
  landmarkLabel: 'SUNKEN MONASTIC ROAD, RUINED ARCHES & BOG SKITTERERS',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.48,
    cornerShadowIntensity: 0.68,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    E: { targetKeyCoord: 'bog_bell_tower', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_tris_p2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 10, startCx: 17, startCy: 12, chunksW: 3, chunksH: 2 },
  grid: [
    '#####PP,,,~~~~~~~~~,,,PP######',
    '###,,P,~~~,,,~~~~,,,~~~,,P####',
    '##,,~~~~..###....###..~~~,,###',
    '#,,~~~~..s;;;l//;;;;..~~,,P,,#',
    '#,P,~~,,..;;;;//;;;;..,,,~~~,#',
    ',,,~~,,..:::P::::P:::..,,,~~,#',
    ',,..,,..:::::::::::::::..~~~,,',
    '::::..:::::::::::::::::..:::::',
    ':::::::::::::l::::::::::::::::',
    '::::..:::::::::::::::::..:::::',
    ',,..,,..:::P::::P:::..,,,~~,,#',
    ',,,~~,,..;;;..s..;;;..,,,~~,,#',
    '#,P,~~,,..~~~....~~~..~~,,P,##',
    '#,,~~~,,..~~,,,,,~~~..~~~,,###',
    '##,,~~~~,,P,~~~~~,P,,~~~,,####',
    '###,,,~~~~~,,,,,,~~~~~,,,#####',
    '#####PP,,,~~~~~~~~~,,,PP######',
    '##############################',
  ],
};

/**
 * Canonical database definition for `roomBogTrisPath2` (`Sunken Gargoyle Causeway`, coord `"bog_tris_p2"`).
 * Expanded `30×18` (`3×2`-chunk) statuary gallery flush between `bog_tris_p3` (West) and `bog_tris_p1` (East) on rows `7..10`.
 */
export const roomBogTrisPath2: RoomDefinition = {
  id: 'room_bog_tris_p2_gargoyle_causeway',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_tris_p2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Sunken Gargoyle Causeway',
  bannerTitle: 'SUNKEN GARGOYLE CAUSEWAY · DROWNED CHAPEL TRAIL (2/4)',
  landmarkLabel: 'BROKEN STATUARY, CHASM DRAIN & GARGOYLE ALCOVE',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.5,
    cornerShadowIntensity: 0.72,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    E: { targetKeyCoord: 'bog_tris_p1', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_tris_p3', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 11, startCx: 14, startCy: 12, chunksW: 3, chunksH: 2 },
  grid: [
    '####PP,,,,~~~~~~~~,,,,PP######',
    '###,P,~~~,,,____,,,~~~,,lC####',
    '##,,~~~~..##____##..~~~..;;###',
    '#,,~~~~..o;;::P:;;...~..;;..##',
    '#,P,~~,,..;;;_//_;;..,,,//,,,#',
    ',,,~~,,..:::P_//_P:::..,,,//,,',
    ',,..,,..:::::::::::::::..,,,..',
    '::::..:::::::l:::::::::..:::::',
    '::::::::::::::::::::::::::::::',
    '::::..:::::::::::::::::..:::::',
    ',,..,,..:::P::::P:::..,,,::..:',
    ',,,~~,,..;;;s::..;;;..~~,,..,,',
    '#,P,~~,,..##;;;;##..~~~,,P,,##',
    '#,,~~~,,..~~~,,~~~..~~~,,#####',
    '##,,~~~~,,P,~~~~~,P,~~~,,#####',
    '###,,,~~~~~,,,,,,~~~~~,,######',
    '####PP,,,,~~~~~~~~,,,,PP######',
    '##############################',
  ],
  cache: {
    scrap: 26,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'charoite', count: 1 },
    ],
    toast: 'LOOTED GARGOYLE ALCOVE: +26 SCRAP, DEMANTOID FLASK & CHAROITE',
  },
};

/**
 * Canonical database definition for `roomBogTrisPath3` (`Bell-Mire Pilgrim Steps`, coord `"bog_tris_p3"`).
 * Expanded `30×18` (`3×2`-chunk) tiered pilgrim descent flush between `bog_tris_p4` (West) and `bog_tris_p2` (East) on rows `7..10`.
 */
export const roomBogTrisPath3: RoomDefinition = {
  id: 'room_bog_tris_p3_pilgrim_steps',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_tris_p3',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Bell-Mire Pilgrim Steps',
  bannerTitle: 'BELL-MIRE PILGRIM STEPS · DROWNED CHAPEL TRAIL (3/4)',
  landmarkLabel: 'SUBMERGED PILGRIM STAIRS, CHASM RUN & WURM CHANNEL',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout', W: 'bog_wurm' },
  routes: {
    E: { targetKeyCoord: 'bog_tris_p2', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_tris_p4', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 12, startCx: 11, startCy: 12, chunksW: 3, chunksH: 2 },
  grid: [
    '#####PP,,,~~~~~~~~~,,,PP######',
    '###,,P,~~~,,,~~~~,,,~~~,,P####',
    '##,,~~~~..~~W~~~~..~~~,,..####',
    '#,,~~~~..;;.._//_..;;..~,,P,,#',
    '#,P,~~,,..;;;_//_;;;..,,,~~,,#',
    ',,,~~,,..:::P::::P:::..,,,~~,,',
    ',,..,,..::::::l::::::::..~~~,,',
    '::::..::::::::::::::o..:::::::',
    '::::::::::::://:::::::::::::::',
    '::::..::::::://:::::::::::::::',
    ',,..,,..:::P::::P:::..,,,~~,,#',
    ',,,~~,,..;;;.._//_..;;;..~~~,#',
    '#,P,~~,,..~~.._//_..~~~,,P,,##',
    '#,,~~~,,..~~~~____~~~~..~~,###',
    '##,,~~~~,,P,~~~~~~,P,,~~~,####',
    '###,,,~~~~~,,,,,,,,~~~~,,#####',
    '#####PP,,,~~~~~~~~~,,,PP######',
    '##############################',
  ],
};

/**
 * Canonical database definition for `roomBogTrisPath4` (`Drowned Narthex Threshold`, coord `"bog_tris_p4"`).
 * Expanded `30×18` (`3×2`-chunk) chapel threshold flush East into `bog_tris_p3` (rows `7..10`),
 * West into the Western Chapel-to-Courtyard Corridor (rows `3..5` & `12..14`), and South into `0,2` (cols `3..6` & `13..16`).
 */
export const roomBogTrisPath4: RoomDefinition = {
  id: 'room_bog_tris_p4_narthex_threshold',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_tris_p4',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Drowned Narthex Threshold',
  bannerTitle: 'DROWNED NARTHEX THRESHOLD · DROWNED CHAPEL TRAIL (4/4)',
  landmarkLabel: 'CHAPEL COURTYARD APPROACH (SOUTH TO DROWNED CHAPEL MINI-DUNGEON)',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    E: { targetKeyCoord: 'bog_tris_p3', routeTotal: 0 },
    W: { targetKeyCoord: '3,-2', routeTotal: 0 },
    S: { targetKeyCoord: '0,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 13, startCx: 8, startCy: 12, chunksW: 3, chunksH: 2 },
  grid: [
    '####PP,,,,~~~~~~~~,,,,PP######',
    '###,P,~~~,,,____,,,~~~,,P,####',
    '##,,~~~~..##____##..~~~,,..###',
    ':::::::..;;;;//;;;;..~~,,P,,##',
    ':::::::..o;;::::;;s..~~~,,..##',
    '::::..:::::::l::::::::..;;,,##',
    ',,..::::::P::::::P::::..;;..##',
    '##,,::..::::::::::::::::::::::',
    '##P,::..::::::::::l:::::::::::',
    '##,,::..::::::::::::::::::::::',
    ',,..::..;;..::::::..;;..~~,,##',
    ',,..::..;;..::::::..;;..~~~,##',
    ':::::::;;..s.::::..~~..~~~,,##',
    ':::::::~~~..::::::..~~..~~,###',
    '::::...~~~..::::::..P,,~~~~###',
    '#,,::::..~..::::::.,,P,~~~~###',
    '#,,::::..P#P::::::P,PP########',
    '###::::#####::::##############',
  ],
};

// ─── 6. DROWNED CHAPEL MINI-DUNGEON INTERIOR (ROOMS 2-6 + 0,2 + BOSS 1,2) ────

/**
 * Canonical database definition for `roomBogTrisDng2` (`Flooded Nave Colonnade`, coord `"bog_tris_d2"`).
 */
export const roomBogTrisDng2: RoomDefinition = {
  id: 'room_bog_tris_d2_nave_colonnade',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_tris_d2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Flooded Nave Colonnade',
  bannerTitle: 'DROWNED CHAPEL · FLOODED NAVE COLONNADE',
  landmarkLabel: 'SUNKEN CHAPEL NAVE & STONE ARCHES',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  enemySpawnTypes: {
    K: 'camelot_duelist_knight',
    s: 'bog_crawler',
  },
  routes: {
    W: { targetKeyCoord: '0,2', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_tris_d3', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_tris_d5', routeTotal: 0 },
  },
  chunkPlacement: { rx: 1, ry: 14, startCx: 11, startCy: 15, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t4_b', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['W', 'E', 'S'],
    addCornerLanterns: true,
    placements: [
      { char: 'K', x: 6, y: 4 },
      { char: 's', x: 10, y: 8 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogTrisDng3` (`Sunken Sacristy Vault`, coord `"bog_tris_d3"`).
 */
export const roomBogTrisDng3: RoomDefinition = {
  id: 'room_bog_tris_d3_sacristy_vault',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_tris_d3',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Sunken Sacristy Vault',
  bannerTitle: 'DROWNED CHAPEL · SUNKEN SACRISTY VAULT',
  landmarkLabel: 'WATERLOGGED SACRISTY & VESTMENT CACHE',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  routes: {
    W: { targetKeyCoord: 'bog_tris_d2', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_tris_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: 14, startCx: 14, startCy: 15, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t1_e', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['W', 'S'],
    addCornerLanterns: true,
    placements: [
      { char: 'W', x: 6, y: 2 },
      { char: 'C', x: 11, y: 2 },
      { char: 'o', x: 5, y: 8 },
      { char: 's', x: 10, y: 8 },
    ],
  }),
  cache: {
    scrap: 34,
    items: [{ itemId: 'grail_water', count: 1 }],
    toast: 'LOOTED SACRISTY VAULT: +34 SCRAP & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `roomBogTrisDng4` (`Submerged Baptistery`, coord `"bog_tris_d4"`).
 */
export const roomBogTrisDng4: RoomDefinition = {
  id: 'room_bog_tris_d4_baptistery',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_tris_d4',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Submerged Baptistery',
  bannerTitle: 'DROWNED CHAPEL · SUBMERGED BAPTISTERY',
  landmarkLabel: 'CORROSIVE FONT BASIN & WURM LAIR',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  routes: {
    N: { targetKeyCoord: '0,2', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_tris_d5', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 15, startCx: 8, startCy: 18, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t3_b', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['N', 'E'],
    addCornerLanterns: true,
    placements: [
      { char: 's', x: 6, y: 5 },
      { char: 'W', x: 11, y: 3 },
      { char: 's', x: 10, y: 8 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogTrisDng5` (`Broken Chancel Crossing`, coord `"bog_tris_d5"`).
 */
export const roomBogTrisDng5: RoomDefinition = {
  id: 'room_bog_tris_d5_chancel_crossing',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_tris_d5',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Broken Chancel Crossing',
  bannerTitle: 'DROWNED CHAPEL · BROKEN CHANCEL CROSSING',
  landmarkLabel: 'CENTRAL CHAPEL CROSSING & GUARD PATROL',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  enemySpawnTypes: {
    K: 'camelot_duelist_knight',
    o: 'orc_warrior',
    s: 'bog_crawler',
  },
  routes: {
    N: { targetKeyCoord: 'bog_tris_d2', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_tris_d4', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_tris_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: 1, ry: 15, startCx: 11, startCy: 18, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t4_c', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['N', 'W', 'E'],
    addCornerLanterns: true,
    placements: [
      { char: 'K', x: 5, y: 4 },
      { char: 'o', x: 11, y: 4 },
      { char: 's', x: 7, y: 8 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogTrisDng6` (`Choir-Stall Ambush Hall`, coord `"bog_tris_d6"`).
 */
export const roomBogTrisDng6: RoomDefinition = {
  id: 'room_bog_tris_d6_choir_ambush',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_tris_d6',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Choir-Stall Shrine Antechamber',
  bannerTitle: 'DROWNED CHAPEL · PRE-BOSS SHRINE BUFFER',
  landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · EAST TO SIR TRISTAN ARENA',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.64,
    playerVisionRadiusPx: 88,
    ambientTintColor: '#38bdf8',
  },
  routes: {
    N: { targetKeyCoord: 'bog_tris_d3', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_tris_d5', routeTotal: 0 },
    E: { targetKeyCoord: '1,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: 15, startCx: 14, startCy: 18, chunksW: 2, chunksH: 2 },
  grid: [
    '######::::######',
    '#,,l..::::..l,,#',
    '#,....::::....,#',
    '#,..::P::P::..,#',
    '#,..:H::::::..,#',
    '::::::::::::::::',
    '::::::::::::::::',
    '#,..::P::P::..,#',
    '#,....::::....,#',
    '#,,P..::::..P,,#',
    '#,,,,......,,,,#',
    '################',
  ],
};

// ─── 7. SUNKEN WATCHTOWER APPROACH PATH (4 ROOMS EAST/NORTH OF 0,-2) ─────────

/**
 * Canonical database definition for `roomBogBorsPath1` (`Lantern Mist-Fen Causeway`, coord `"bog_bors_p1"`).
 * Expanded `30×18` (`3×2`-chunk) mist-drenched causeway connecting `hSpan(31..33, 12)` (West)
 * and `hSpan(37, 12)` (East) -> `bog_upper_junction`.
 */
export const roomBogBorsPath1: RoomDefinition = {
  id: 'room_bog_bors_p1_mist_fen',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_p1',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Lantern Mist-Fen Causeway',
  bannerTitle: 'LANTERN MIST-FEN CAUSEWAY · WATCHTOWER TRAIL (1/4)',
  landmarkLabel: 'MIST-DRENCHED STONE ROAD, LANTERN POSTS & CHASM SLUICE',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.72,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout', W: 'bog_wurm' },
  routes: {
    E: { targetKeyCoord: 'bog_upper_junction', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_bors_p2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 10, ry: -10, startCx: 34, startCy: 12, chunksW: 3, chunksH: 2 },
  grid: [
    '#####PP,,,~~~~~~~~~,,,PP######',
    '###,,P,~~~,,,~~~~,,,~~~,,P####',
    '##,,~~~~..###....###..~~~,,###',
    ':::::::..s;;;l//;;;;..::::::::',
    ':::::::..;;;;;//;;;;..::::::::',
    '::::..:::::P::::::P::::..:::::',
    ',,..,,..:::::::::::::::..~~~,,',
    ',,..,,..::::::l::::::::..~~~,,',
    '##,,::..:::::_//_::::::..~~~,,',
    '##,,::..:::::_//_::::::..~~~,,',
    ',,..,,..:::P::::::P:::..~~,,##',
    ',,..,,..;;;..o...;;;..~~~,,###',
    ':::::::..~~~....~~~..:::::::::',
    ':::::::..~~W~~~~~,,..:::::::::',
    '::::..,,,P,~~~~~,P,,...::::..#',
    '###,,,~~~~~,,,,,,~~~,,P,,,####',
    '#####PP,,,~~~~~~~~~,,,PP######',
    '##############################',
  ],
};

/**
 * Canonical database definition for `roomBogBorsPath2` (`Sunken Signal-Cairn`, coord `"bog_bors_p2"`).
 * Expanded `30×18` (`3×2`-chunk) beacon crossroads linking `hSpan(26..27, 12)` (West), `hSpan(31..33, 12)` (East),
 * and `Upper Corridor Supply Spur` (`vSpan(28, 14..15)` South, cols `3..6` & `13..16`).
 */
export const roomBogBorsPath2: RoomDefinition = {
  id: 'room_bog_bors_p2_signal_cairn',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_p2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Sunken Signal-Cairn',
  bannerTitle: 'SUNKEN SIGNAL-CAIRN · WATCHTOWER TRAIL (2/4)',
  landmarkLabel: 'RUINED BEACON CAIRN, LANTERN ALCOVE & SUPPLY SPUR',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    E: { targetKeyCoord: 'bog_bors_p1', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_bors_p3', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_supply_camp', routeTotal: 0 },
  },
  chunkPlacement: { rx: 11, ry: -10, startCx: 28, startCy: 12, chunksW: 3, chunksH: 2 },
  grid: [
    '####PP,,,,~~~~~~~~,,,,PP######',
    '###,P,~~~,,,____,,,~~~,,lC####',
    '##,,~~~~..##____##..~~~..;;###',
    ':::::::..;;;;//;;;;..:::::::::',
    ':::::::..o;;::::;;s..:::::::::',
    '::::..:::::::l::::::::..::::::',
    ',,..::::::P::::::P::::..~~,,##',
    '##,,::..::::::::::::::..~~,,##',
    '##P,::..:::::;;:::::::..~~~,##',
    '##,,::..:::::;;:::::::..~~~,##',
    ',,..::..;;..::::::..;;..~~~,##',
    ',,..::..;;..::::::..;;..~~,,##',
    ':::::::;;..s.::::..~~..:::::::',
    ':::::::~~~..::::::..~~.:::::::',
    '::::...~~~..::::::..P..::::..#',
    '#,,::::..~..::::::.,,PP,,,####',
    '#,,::::..P#P::::::P,##########',
    '###::::#####::::##############',
  ],
  cache: {
    scrap: 28,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'spinel', count: 1 },
    ],
    toast: 'LOOTED SIGNAL-CAIRN CACHE: +28 SCRAP, DEMANTOID FLASK & SPINEL',
  },
};

/**
 * Canonical database definition for `roomBogBorsPath3` (`Mist-Bound Garrison Causeway`, coord `"bog_bors_p3"`).
 * Expanded `30×18` (`3×2`-chunk) sentry bridge flush West into `bog_bell_tower` (rows `7..10`),
 * connecting East to `hSpan(26..27, 12)` (rows `3..5` & `12..14`) and North to `Northern Keep Ascent` (cols `3..6` & `13..16`).
 */
export const roomBogBorsPath3: RoomDefinition = {
  id: 'room_bog_bors_p3_garrison_causeway',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_p3',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Mist-Bound Garrison Causeway',
  bannerTitle: 'MIST-BOUND GARRISON CAUSEWAY · WATCHTOWER TRAIL (3/4)',
  landmarkLabel: 'FLOODED SENTRY BRIDGE (TURNS NORTH TOWARD WATCHTOWER)',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    E: { targetKeyCoord: 'bog_bors_p2', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_bell_tower', routeTotal: 0 },
    N: { targetKeyCoord: 'bog_bors_p4', routeTotal: 0 },
  },
  chunkPlacement: { rx: 11, ry: -11, startCx: 23, startCy: 12, chunksW: 3, chunksH: 2 },
  grid: [
    '##P::::,,P##P::::P,,PP###PP###',
    '#,,::::..,,..::::..,,,~~~,,###',
    '#,,::::..~~..::::..,,,~~~,,###',
    '#,,::::P~~~~:::::::..;;//;;:::',
    '#,,::::..;;..::::..;;;..;;::::',
    '#,P,:::P:::::P::::P::::::..:::',
    ',,..:::::::::::::::::::..~~~,,',
    '::::..:::::::l:::::::::..~~~,,',
    ':::::::::::::::::::::::..~~~,,',
    '::::..:::::::P::::P::::..~~~,,',
    ',,..::..;;.._//_..;;..~~~,,###',
    ',,..::..;;.._//_..;;..~~~,,###',
    '##,,::..s;..::::..~~..::::::::',
    '##P,::..~~~.::::..~~..::::::::',
    '##,,::..~~~.::::..~~..::::..##',
    '###,,~~..~~..o..~~..,,,PP#####',
    '####PP,,,~~~~~~~~,,,PP########',
    '##############################',
  ],
};

/**
 * Canonical database definition for `roomBogBorsPath4` (`Watchtower Outer Rampart`, coord `"bog_bors_p4"`).
 * Expanded `20×18` (`2×2`-chunk) rampart bastion above `Northern Keep Ascent` (South cols `3..6` & `13..16`)
 * opening East into `Keep Gatehouse Approach` (rows `3..5` & `12..14`).
 */
export const roomBogBorsPath4: RoomDefinition = {
  id: 'room_bog_bors_p4_outer_rampart',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_p4',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Watchtower Outer Rampart',
  bannerTitle: 'WATCHTOWER OUTER RAMPART · WATCHTOWER TRAIL (4/4)',
  landmarkLabel: 'GARRISON GATE APPROACH (EAST TO SUNKEN WATCHTOWER MINI-DUNGEON)',
  cols: 20,
  rows: 18,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    S: { targetKeyCoord: 'bog_bors_p3', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_bors_d1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 11, ry: -12, startCx: 23, startCy: 8, chunksW: 2, chunksH: 2 },
  grid: [
    '####PP,,~~~~,,PP####',
    '##,,P,~~~__~~~,lC###',
    '#,,~~~.##__##..;;.##',
    '#,P,~~.#;;;;#..:::::',
    '#,..;;.#;o;;#..:::::',
    '#,..;;..::::..::::::',
    '#,..::P::::::P:..~,#',
    '#,..:::::::::::..~,#',
    '#,..:::::l:::::..~,#',
    '#,..::::_//_:::..~,#',
    '#,..;;.._//_..;..~,#',
    '#,..;;..::::..;..~,#',
    '#,P,::..s::::..:::::',
    '#,,::::..~~..:::::::',
    '#,,::::..~~..::::..#',
    '#,,::::..~~..::::,,#',
    '##,::::,,##,,::::,##',
    '###::::######::::###',
  ],
  cache: {
    scrap: 32,
    items: [
      { itemId: 'grail_water', count: 1 },
      { itemId: 'titanite', count: 1 },
    ],
    toast: 'LOOTED RAMPART CACHE: +32 SCRAP, GRAIL WATER & TITANITE',
  },
};

// ─── 8. SUNKEN WATCHTOWER MINI-DUNGEON INTERIOR (6 ROOMS + BOSS 2,-2) ────────

/**
 * Canonical database definition for `roomBogBorsDng1` (`Watchtower Outer Gatehouse`, coord `"bog_bors_d1"`).
 */
export const roomBogBorsDng1: RoomDefinition = {
  id: 'room_bog_bors_d1_gatehouse',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_d1',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Watchtower Outer Gatehouse',
  bannerTitle: 'SUNKEN WATCHTOWER · WALLED GATEHOUSE VESTIBULE',
  landmarkLabel: 'ONE-WAY WATCHTOWER VESTIBULE (EAST TO BARRACKS · NORTH TO BATTLEMENT)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  routes: {
    W: { targetKeyCoord: 'bog_bors_p4', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_bors_d2', routeTotal: 0 },
    N: { targetKeyCoord: 'bog_bors_d4', routeTotal: 0 },
  },
  chunkPlacement: { rx: 12, ry: -12, startCx: 26, startCy: 8, chunksW: 2, chunksH: 2 },
  grid: [
    '######::::######',
    '#,,l..::::..l,,#',
    '#,..o::::::s..,#',
    '####~::P:::~~,,#',
    ':::G:.::::::..:#',
    ':::G::::::::::::',
    ':::G::::::::::::',
    '####;..::::..;;#',
    '#,,s..:P::::..,#',
    '#,,P~~~~~~~~P,,#',
    '#,,,,......,,,,#',
    '################',
  ],
};

/**
 * Canonical database definition for `roomBogBorsDng2` (`Flooded Armory Barracks`, coord `"bog_bors_d2"`).
 */
export const roomBogBorsDng2: RoomDefinition = {
  id: 'room_bog_bors_d2_armory_barracks',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_d2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Flooded Armory Barracks',
  bannerTitle: 'SUNKEN WATCHTOWER · FLOODED ARMORY BARRACKS',
  landmarkLabel: 'SUNKEN GARRISON QUARTERS & HEAVY WARRIORS',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  enemySpawnTypes: {
    K: 'camelot_siege_knight',
    s: 'bog_crawler',
    W: 'bog_wurm',
  },
  routes: {
    W: { targetKeyCoord: 'bog_bors_d1', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_bors_d3', routeTotal: 0 },
    N: { targetKeyCoord: 'bog_bors_d5', routeTotal: 0 },
  },
  chunkPlacement: { rx: 13, ry: -12, startCx: 29, startCy: 8, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t5_a', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['W', 'E', 'N'],
    addCornerLanterns: true,
    placements: [
      { char: 'K', x: 5, y: 3 },
      { char: 's', x: 5, y: 8 },
      { char: 'W', x: 10, y: 9 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogBorsDng3` (`Siege Munitions Vault`, coord `"bog_bors_d3"`).
 */
export const roomBogBorsDng3: RoomDefinition = {
  id: 'room_bog_bors_d3_munitions_vault',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_d3',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Siege Munitions Vault',
  bannerTitle: 'SUNKEN WATCHTOWER · SIEGE MUNITIONS VAULT',
  landmarkLabel: 'FORTIFIED POWDER MAGAZINE & SIDE CACHE',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  routes: {
    W: { targetKeyCoord: 'bog_bors_d2', routeTotal: 0 },
    N: { targetKeyCoord: 'bog_bors_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: 14, ry: -12, startCx: 32, startCy: 8, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t5_d', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['W', 'N'],
    addCornerLanterns: true,
    placements: [
      { char: 'o', x: 5, y: 3 },
      { char: 's', x: 10, y: 3 },
      { char: 's', x: 5, y: 8 },
      { char: 'C', x: 11, y: 9 },
    ],
  }),
  cache: {
    scrap: 38,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED SIEGE MUNITIONS VAULT: +38 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomBogBorsDng4` (`Collapsed Battlement Walk`, coord `"bog_bors_d4"`).
 */
export const roomBogBorsDng4: RoomDefinition = {
  id: 'room_bog_bors_d4_battlement_walk',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_d4',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Collapsed Battlement Walk',
  bannerTitle: 'SUNKEN WATCHTOWER · COLLAPSED BATTLEMENT WALK',
  landmarkLabel: 'CRUMBLED PARAPET & CORROSIVE MOAT',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  routes: {
    S: { targetKeyCoord: 'bog_bors_d1', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_bors_d5', routeTotal: 0 },
  },
  chunkPlacement: { rx: 12, ry: -13, startCx: 26, startCy: 5, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t5_f', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['S', 'E'],
    addCornerLanterns: true,
    placements: [
      { char: 's', x: 5, y: 2 },
      { char: 'W', x: 11, y: 3 },
      { char: 'o', x: 10, y: 8 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogBorsDng5` (`Iron-Tarkhan War Hall`, coord `"bog_bors_d5"`).
 */
export const roomBogBorsDng5: RoomDefinition = {
  id: 'room_bog_bors_d5_war_hall',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_d5',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Iron-Tarkhan War Hall',
  bannerTitle: 'SUNKEN WATCHTOWER · IRON-TARKHAN WAR HALL',
  landmarkLabel: 'SIEGE GARRISON HALL & ELITE VANGUARD',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.82,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  enemySpawnTypes: {
    K: 'camelot_siege_knight',
    o: 'orc_warrior',
    s: 'bog_crawler',
  },
  routes: {
    S: { targetKeyCoord: 'bog_bors_d2', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_bors_d4', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_bors_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: 13, ry: -13, startCx: 29, startCy: 5, chunksW: 2, chunksH: 2 },
  grid: assembleRoomFromStairPrefab('t5_b', {
    cols: 16,
    rows: 12,
    floorChar: ';',
    openDirs: ['S', 'W', 'E'],
    addCornerLanterns: true,
    placements: [
      { char: 'K', x: 5, y: 5 },
      { char: 'o', x: 11, y: 5 },
      { char: 's', x: 8, y: 8 },
    ],
  }),
};

/**
 * Canonical database definition for `roomBogBorsDng6` (`Watchtower Command Antechamber`, coord `"bog_bors_d6"`).
 */
export const roomBogBorsDng6: RoomDefinition = {
  id: 'room_bog_bors_d6_command_antechamber',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bors_d6',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Watchtower Shrine Antechamber',
  bannerTitle: 'SUNKEN WATCHTOWER · PRE-BOSS SHRINE BUFFER',
  landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · EAST TO SIR BORS ARENA',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.64,
    playerVisionRadiusPx: 88,
    ambientTintColor: '#a855f7',
  },
  routes: {
    S: { targetKeyCoord: 'bog_bors_d3', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_bors_d5', routeTotal: 0 },
    E: { targetKeyCoord: '2,-2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 14, ry: -13, startCx: 32, startCy: 5, chunksW: 2, chunksH: 2 },
  grid: [
    '################',
    '#,,l..::::..l,,#',
    '#,....::::....,#',
    '#,..::P::P::..,#',
    '#,..:H::::::..,#',
    '::::::::::::::::',
    '::::::::::::::::',
    '#,..::P::P::..,#',
    '#,....::::....,#',
    '#,,P..::::..P,,#',
    '#,,,,.::::.,,,,#',
    '######::::######',
  ],
};

// ─── 9. BELLDOR OUTSKIRTS LANDMARKS (BELL TOWER · SUPPLY CAMP · RAID CAMP · OVERLOOK) ─

/**
 * Canonical database definition for `roomBogBellTower` (`Ruined Bell Tower`, coord `"bog_bell_tower"`).
 * Expanded `30×18` (`3×2`-chunk) crumbled belfry hub flush between `bog_tris_p1` (West) and `bog_bors_p3` (East) on rows `7..10`.
 */
export const roomBogBellTower: RoomDefinition = {
  id: 'room_bog_bell_tower',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_bell_tower',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Ruined Bell Tower',
  bannerTitle: 'RUINED BELL TOWER · UPPER CORRIDOR WATCH',
  landmarkLabel: 'CRUMBLED BELFRY, HIDDEN CACHE & SENTRY ARCH (WEST TO CHAPEL · EAST TO KEEP)',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.64,
    playerVisionRadiusPx: 92,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  routes: {
    W: { targetKeyCoord: 'bog_tris_p1', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_bors_p3', routeTotal: 0 },
  },
  chunkPlacement: { rx: 5, ry: -10, startCx: 20, startCy: 12, chunksW: 3, chunksH: 2 },
  grid: [
    '#####PP,,,########,,,PP#######',
    '###,,P,~~~#..lC..#~~~,,P,#####',
    '##,,~~~~..#;;//;;#..~~~,,#####',
    '#,,~~~~..#;;::::;;#..~~,,P,,##',
    '#,P,~~,,..;;P::P;;..,,,~~~,,##',
    ',,,~~,,..:::://::::..,,,~~,,##',
    ',,..,,..:::::::::::::::..~~~,,',
    '::::..:::::::l:::::::::..:::::',
    ':::::::::::::s::::::::::::::::',
    '::::..::::::P::P:::::::..:::::',
    ',,..,,..:::P::::P:::..,,,~~,,#',
    ',,,~~,,..;;;..o..;;;..,,,~~,,#',
    '#,P,~~,,..~~_//_~~..~~~,,P,,##',
    '#,,~~~,,..~~_//_~~..~~~,,#####',
    '##,,~~~~,,P,____,P,,~~~,,#####',
    '###,,,~~~~~,,,,,,~~~~~,,######',
    '#####PP,,,~~~~~~~~~,,,PP######',
    '##############################',
  ],
  cache: {
    scrap: 28,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED BELL TOWER BELFRY: +28 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomBogSupplyCamp` (`Outskirts Supply Camp`, coord `"bog_supply_camp"`).
 * Expanded `30×18` (`3×2`-chunk) fortified Camelot waystation along the central wilds trail
 * with N/S doors aligned to `vSpan(28, 14..15)` and `vSpan(28, 18..24)` (cols `3..6` & `13..16`).
 */
export const roomBogSupplyCamp: RoomDefinition = {
  id: 'room_bog_supply_camp',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_supply_camp',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Outskirts Supply Camp',
  bannerTitle: 'OUTSKIRTS SUPPLY CAMP · CENTRAL WILDS WAYSTATION',
  landmarkLabel: 'CAMELOT FIELD PROVISIONS & LANTERN POST (NORTH TO UPPER CORRIDOR · SOUTH TO SPAWN)',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.34,
    cornerShadowIntensity: 0.5,
    playerVisionRadiusPx: 98,
    ambientTintColor: '#f59e0b',
  },
  routes: {
    N: { targetKeyCoord: 'bog_bors_p2', routeTotal: 0 },
    S: { targetKeyCoord: '-3,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: -4, startCx: 28, startCy: 16, chunksW: 3, chunksH: 2 },
  grid: [
    '##P::::,,P##P::::P,,PP###PP###',
    '#,,::::..,,..::::..,,,~~~,,###',
    '#,,::::..~~..::::..,,~~..~~,##',
    '#,P::::..##;;;;;;##..~..lC.~,#',
    '#,..:::..#;;::::;;#..~..;;.~,#',
    '#,..::::::;;P::P;;::::..//..##',
    '#,,..:::::::://::::::::..,,,##',
    '#,,..::::::L:::::::::::..~~~,#',
    '#,,..:::::::l::l:::::::..~~~,#',
    '#,,..:::::::P::P:::::::..~~,,#',
    '#,..::::::;;::::;;::::..~~,,##',
    '#,..:::..#;;::::;;#..~~~~,,###',
    '#,P::::..##..::..##..~~~,,####',
    '#,,::::..~~..::..~~..~~,,#####',
    '#,,::::..~~..::..~~..P,,######',
    '#,,::::..P..::::..P,,PP#######',
    '#,,::::,,##,::::,#############',
    '##P::::#####::::##############',
  ],
  cache: {
    scrap: 24,
    items: [
      { itemId: 'grail_water', count: 1 },
      { itemId: 'moonstone', count: 1 },
    ],
    toast: 'LOOTED SUPPLY CAMP CRATE: +24 SCRAP, GRAIL WATER & MOONSTONE',
  },
};

/**
 * Canonical database definition for `roomBogRaidCamp` (`Forward Raid Camp`, coord `"bog_raid_camp"`).
 * Flush `35×23` (`4×3` chunk) fortified orc raid camp directly East of Border Town Gate Approach (`3,0`) on shared top row `offsetRow = 0`.
 * Links West (rows `9–12`) to `3,0`, East (rows `9–11`) to Mire Escarpment Overlook (`bog_overlook`), and South (`;;;;` rows `22`, cols `3–6`) to East Ravine Overlook (`bog_orc_p1`).
 */
export const roomBogRaidCamp: RoomDefinition = {
  id: 'room_bog_raid_camp',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_raid_camp',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Forward Raid Camp',
  bannerTitle: 'FORWARD RAID CAMP · ORC STRONGHOLD',
  landmarkLabel: 'W: BORDER TOWN GATE APPROACH · E: OVERLOOK · S: EAST RAVINE OVERLOOK',
  cols: 35,
  rows: 23,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.5,
    cornerShadowIntensity: 0.72,
    playerVisionRadiusPx: 84,
  },
  enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
  lootPool: {
    equipmentIds: ['m350_mauler', 's2_turbine_khopesh', 'aegis_charge_buckler', 'sv12_viper'],
    gemIds: ['hematite', 'spinel', 'titanite'],
    equipmentDropChance: 0.8,
  },
  routes: {
    W: { targetKeyCoord: '3,0', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_overlook', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_orc_p1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 4, ry: 4, startCx: 31, startCy: 31, chunksW: 4, chunksH: 3 },
  grid: [
    '######################;;;;~~~;;;;##',
    '#;;;;;;;;;s;;;;;;;o;;;;;;~~~~~;;;##',
    '#;;;PPPPPPPPP;;;s;;;;;~~~~~~;;;;;##',
    '#;;s;;;;;;lPP;;;;;;;~~~~~~;;;;;;;##',
    '#;;;;;;;;;;PP;;;;;;#~~~~~#;;;;;;;##',
    '#;;;PP;;;;;;P;;;;;;;#___#;;;;;;;;##',
    '#;o;PP;;;;;;P;;;;;;;;###;;;;;;;;;##',
    '#;;;P;;;o;;;;;;;;s;;;;;;;;;;;;;,,##',
    '#;;;PP;;;;;;PPP;;;;;;;;;;;;;;,,,,##',
    '..;,_P;;;;;;PP;;;;;;;;;;;;;;;......',
    '.;;,_P;;;;;;P;;;;;;;;;;;;;.........',
    '..,,PP;;;o;;;;;;s;;;;;;;;;;;;,,,,##',
    ',,;,P;;;;;;;;;;;;;;;;;#;;;;;;;,,,##',
    '#,..PP;;;;;PPP;;;;;;;;;;;;;#;,,,,##',
    '#.;;PP;;;;;;lP;;;;;;;;;;;;;,,,,,,##',
    '#;;;P;;;;;;;PP;;;;;#;;,,s,,,P,,,,##',
    '#;o;PP;;;;;PP;;;;;;;;;,,,,,,,,,,,##',
    '#;;;;;;;;;;PP;;;;;;;;,,,,,,s,,P,,##',
    '#;;s;;;;;;PPC;;;,,,,,,,P,,,,,,,,,##',
    '#;;;PPPPPPPPP;;;;,,s,,,,,,,,,,,,,##',
    '#;;;;;;o;;;;;;;,,,,,P,,,,,,,P,,,,##',
    '#;;;;;;;;o;;;,,,,,,,,,,,,,,,,,,####',
    '###;;;;############################',
  ],
  cache: {
    scrap: 38,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'dungeon_key', count: 1 },
      { itemId: 'orc_war_paint', count: 1 },
    ],
    toast: 'LOOTED FORWARD RAID CAMP: +38 SCRAP, DEMANTOID FLASK, CAMP KEY & ORC WAR PAINT',
  },
};

/**
 * Canonical database definition for `roomBogOverlook` (`Mire Escarpment Overlook`, coord `"bog_overlook"`).
 * Expanded `30×18` (`3×2`-chunk) high cliff ridge overlooking East Ravine.
 * West door aligns to `hSpan(35..37, 31)` on rows `12..14` (`y=31`); South door aligns to `vSpan(38, 32..34)` on cols `3..6` & `13..16`.
 */
export const roomBogOverlook: RoomDefinition = {
  id: 'room_bog_overlook',
  scope: 'local',
  nodeType: 'key',
  coord: 'bog_overlook',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Mire Escarpment Overlook',
  bannerTitle: 'MIRE ESCARPMENT OVERLOOK · SOUTHEAST RIDGE',
  landmarkLabel: 'HIGH BOG OVERLOOK, CHASM BLUFF & SCOUT BLIND (WEST TO RAID CAMP · SOUTH TO RAVINE)',
  cols: 30,
  rows: 18,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.45,
    cornerShadowIntensity: 0.64,
    playerVisionRadiusPx: 92,
  },
  enemySpawnTypes: { s: 'orc_scout', o: 'orc_warrior' },
  routes: {
    W: { targetKeyCoord: 'bog_raid_camp', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_orc_p1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 8, ry: 3, startCx: 38, startCy: 30, chunksW: 3, chunksH: 2 },
  grid: [
    '#####PP,,,____,,,~~~,,PP######',
    '###,,P,~~~____~~~,,P,,,lC#####',
    '##,,~~~,,..//..,,~~~,,..;;####',
    '#,,~~~~,,.;;;;s..,,~~~..;;..##',
    '#,P,~~,,..;;;;..,,,~~,,..//,,#',
    '#,,~~,,..:::P:::P:::..,,,//,,#',
    '#,,..,,,:::::::::::::::..,,,.#',
    '#,,..,,,::::::l::::::::..~~~,#',
    '#,,..,,,::::::s:::::o::..~~~,#',
    '#,,..,,,:::::P::P::::::..~~,,#',
    '#,,..:::..;;.._//_..;;..~~,,##',
    ',,..::::..;;.._//_..;;..~~,,##',
    ':::::::..;;;..::::..;;..~~~,##',
    ':::::::..~~~..::::..~~..~~~,##',
    '::::...~~~~..::::..~~~..P,,###',
    '#,,::::..~~..::::..~~,,PP#####',
    '#,,::::,,##,:::::,P,,,########',
    '###::::#####::::##############',
  ],
  cache: {
    scrap: 28,
    items: [
      { itemId: 'grail_water', count: 1 },
      { itemId: 'hematite', count: 1 },
    ],
    toast: 'LOOTED OVERLOOK SCOUT PACK: +28 SCRAP, GRAIL WATER & HEMATITE',
  },
};

/**
 * Aggregated list of all expanded Bog approach-path, mini-dungeon interior, and Outskirts landmark rooms.
 */
export const BOG_MINI_DUNGEON_EXTENSION_ROOMS: RoomDefinition[] = [
  roomBogOrcPath1,
  roomBogOrcPath2,
  roomBogOrcPath3,
  roomBogOrcPath4,
  roomBogMireClearingExit,
  roomBogMireClearingEast,
  roomBogMireClearingWest,
  roomBogOrcDng1,
  roomBogOrcDng2,
  roomBogOrcDng3,
  roomBogOrcDng4,
  roomBogOrcDng5,
  roomBogOrcDng6,
  roomBogPercPath3,
  roomBogPercPath4,
  roomBogPercDng3,
  roomBogPercDng4,
  roomBogPercDng5,
  roomBogPercDng6,
  roomBogTrisPath1,
  roomBogTrisPath2,
  roomBogTrisPath3,
  roomBogTrisPath4,
  roomBogTrisDng2,
  roomBogTrisDng3,
  roomBogTrisDng4,
  roomBogTrisDng5,
  roomBogTrisDng6,
  roomBogBorsPath1,
  roomBogBorsPath2,
  roomBogBorsPath3,
  roomBogBorsPath4,
  roomBogBorsDng1,
  roomBogBorsDng2,
  roomBogBorsDng3,
  roomBogBorsDng4,
  roomBogBorsDng5,
  roomBogBorsDng6,
  roomBogBellTower,
  roomBogSupplyCamp,
  roomBogRaidCamp,
  roomBogOverlook,
];

/**
 * Room coordinates added to `map_bog_drop_zone` for Eastern Orc Ravine, Sunken Reliquary, and Outskirts camp extensions.
 */
export const BOG_DROP_ZONE_EXTENSION_COORDS: string[] = [
  'bog_orc_p1',
  'bog_orc_p2',
  'bog_orc_p3',
  'bog_orc_p4',
  'bog_orc_mc1',
  'bog_orc_mc2',
  'bog_orc_mc3',
  'bog_orc_d1',
  'bog_orc_d2',
  'bog_orc_d3',
  'bog_orc_d4',
  'bog_orc_d5',
  'bog_orc_d6',
  'bog_perc_p3',
  'bog_perc_p4',
  'bog_perc_d3',
  'bog_perc_d4',
  'bog_perc_d5',
  'bog_perc_d6',
  'bog_supply_camp',
  'bog_raid_camp',
  'bog_overlook',
];

/**
 * Room coordinates added to `map_deep_bog_maze` for Drowned Chapel, Northern Keep, and Bell Tower extensions.
 */
export const BOG_DEEP_MAZE_EXTENSION_COORDS: string[] = [
  'bog_tris_p1',
  'bog_tris_p2',
  'bog_tris_p3',
  'bog_tris_p4',
  'bog_tris_d2',
  'bog_tris_d3',
  'bog_tris_d4',
  'bog_tris_d5',
  'bog_tris_d6',
  'bog_bors_p1',
  'bog_bors_p2',
  'bog_bors_p3',
  'bog_bors_p4',
  'bog_bors_d1',
  'bog_bors_d2',
  'bog_bors_d3',
  'bog_bors_d4',
  'bog_bors_d5',
  'bog_bors_d6',
  'bog_bell_tower',
];
