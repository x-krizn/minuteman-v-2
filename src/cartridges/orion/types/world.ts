/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Base64SpriteConfig, LightSourceConfig, WorldScope } from './common';
import type { OrionState } from './state';

/**
 * 2.5D World Tile.
 */
export type OrionTileType =
  | 'floor'
  | 'wall'
  | 'chasm'
  | 'mud'
  | 'water'
  | 'pylon'
  | 'crater'
  | 'reeds'
  | 'scout'
  | 'gate'
  | 'cache'
  | 'barricade'
  | 'desync_wall'
  | 'lantern'
  | 'shrine'
  | 'switch'
  | 'dungeon_door'
  | 'waystation'
  | 'waygate'
  | 'town_torch'
  | 'small_lantern'
  | 'aether_event'
  | 'forge_anvil'
  | 'dungeon_ladder'
  | 'pressure_plate'
  | 'volumetric_stair';

/**
 * Type contract for `BiomeWeatherType` (biome weather type) in `world.ts`.
 */
export type BiomeWeatherType = 'none' | 'rain' | 'ash' | 'aether_mist';

/**
 * Type contract for `BiomePostProcessConfig` (biome post process config) in `world.ts`.
 */
export interface BiomePostProcessConfig {
  /** Ambient darkness veil opacity 0..0.75 (carved out by dynamic lights) */
  ambientDarkness?: number;
  /** Additive radial bloom multiplier 0..1.0 */
  bloomIntensity?: number;
  /** Atmospheric weather effect layer */
  weather?: BiomeWeatherType;
  /** Weather particle density multiplier 0..1.0 */
  weatherIntensity?: number;
  /** Render planar flipped + ripple-sheared reflections on Corrosive Aether / Bog Water ('~') */
  liquidReflection?: boolean;
  /** Optional per-biome CRT scanline pass */
  scanlines?: boolean;
}

/**
 * Type contract for `BiomeTileRules` (biome tile rules) in `world.ts`.
 */
export interface BiomeTileRules {
  corrosiveWater: boolean;
  corrosiveDamagePerSec: number;
  mudSlowMultiplier: number;
  desyncPeriodSec: number;
  aetherMistDensity: number;
}

/**
 * Type contract for `BiomeTileAssets` (biome tile assets) in `world.ts`.
 */
export interface BiomeTileAssets {
  groundPrimary: string;
  groundSecondary: string;
  mudColor: string;
  waterColor: string;
  waterRippleColor: string;
  pylonTop: string;
  pylonFront: string;
  pylonTrim: string;
  shadow: string;
  lightColor: string;
}

// [ORION-ANCHOR: TYPES-WORLD-HIERARCHY]
/**
 * Type contract for `ClusterTerrainType` (cluster terrain type) in `world.ts`.
 */
export type ClusterTerrainType = 'dirt' | 'grass' | 'aether' | 'ruins' | 'mire';

/**
 * Type contract for `EnemySpawnOverride` (enemy spawn override) in `world.ts`.
 * Maps a conserved ASCII role symbol (`'E'`, `'W'`, `'p'`, `'K'`, `'o'`, `'s'`, `'N'`) to a single enemy type ID
 * or an ordered list of enemy type IDs resolved by reading-order occurrence index in a room grid.
 */
export type EnemySpawnOverride = string | string[];

/**
 * Type contract for `EnemySpawnMap` (enemy spawn map) in `world.ts`.
 * Contextual lookup table mapping ASCII role characters to enemy type IDs (`Room -> Map -> Area -> Biome -> Global`).
 */
export type EnemySpawnMap = Record<string, EnemySpawnOverride>;

/**
 * Type contract for `BiomeDefinition` (biome definition) in `world.ts`.
 */
export interface BiomeDefinition {
  id: string;
  name: string;
  scope: WorldScope;
  world: string;
  description: string;
  /** Maps tile characters (e.g. '.', ',', '~', ':', '#') to TileDefinition IDs for rooms in this biome */
  tileTypes: Record<string, string>;
  /** Optional biome-scoped enemy spawn character overrides (maps ASCII role char -> enemy type ID or ordered ID list) */
  enemySpawnTypes?: EnemySpawnMap;
  /** Physics and environmental rules supplied by this biome to its rooms */
  tileRules: BiomeTileRules;
  /** Visual tile asset colors and lighting supplied by this biome to its rooms */
  tileAssets: BiomeTileAssets;
  /** Optional 4x5 (3x3-cluster, 192x240px) Base64 PNG or offscreen-baked biome tileset key for automatic 8-neighbor auto-tiling */
  clusterTileSheetBase64?: string;
  /** Default base terrain ('dirt' | 'grass' | 'aether' | 'ruins') when auto-tiling non-terrain cells */
  defaultClusterTerrain?: ClusterTerrainType;
  /** Optional post-processing, lighting, reflection, and weather layer configuration */
  postProcess?: BiomePostProcessConfig;
  lightColor: string;
}

/**
 * Type contract for `TileDefinition` (tile definition) in `world.ts`.
 */
export interface TileDefinition {
  id: string;
  char: string;
  name: string;
  type: OrionTileType;
  solid: boolean;
  isMud?: boolean;
  isWater?: boolean;
  isChasm?: boolean;
  isCorrosive?: boolean;
  isDesync?: boolean;
  isStair?: boolean;
  blocksHeight: number;
  /** True only for strictly environmental geometry that blocks ranged projectiles; false for interactable props (lanterns, switches, caches, reliquaries, hearths, remains) */
  blocksProjectiles?: boolean;
  bakedTopColor?: string;
  bakedFrontColor?: string;
  /** Optional cluster auto-tiler terrain role ('dirt' | 'grass' | 'aether' | 'ruins') */
  clusterTerrain?: ClusterTerrainType;
  /** Optional sub-tile rearrangement granularity ('4x4' 4px micro-blocks or '2x2' 8px quadrants) */
  subTileMode?: '4x4' | '2x2';
  /** Optional embedded 16x16px Base64 PNG seed tile used by the Sub-Tile Micro-Composer */
  baseTileBase64?: string;
  /** Optional dynamic light source emitted by this tile/prop in the post-processing pass */
  lightSource?: LightSourceConfig;
  /** Optional 1px pixel-art outline color for Layer 2 props */
  outlineColor?: string;
  /** Optional embedded Base64 PNG or grid tilemap slice for Layer 0 ground/liquid */
  layer0Sprite?: Base64SpriteConfig;
  /** Optional embedded Base64 PNG or grid tilemap slice for Layer 1 walls/barriers */
  layer1Sprite?: Base64SpriteConfig;
  /** Optional embedded Base64 PNG or grid spritesheet slice for Layer 2 2.5D props */
  propSprite?: Base64SpriteConfig;
  /** Optional dynamic solid check (e.g. for locked gates, doors, or unopened scavenger caches) */
  checkSolid?: (state: OrionState, roomKey: string, tx?: number, ty?: number) => boolean;
  renderLayer0?: (
    g: CanvasRenderingContext2D,
    tx: number,
    ty: number,
    sx: number,
    sy: number,
    state: OrionState
  ) => void;
  renderLayer1?: (
    g: CanvasRenderingContext2D,
    tx: number,
    ty: number,
    sx: number,
    sy: number,
    state: OrionState
  ) => void;
  renderProp25D?: (
    g: CanvasRenderingContext2D,
    tx: number,
    ty: number,
    sx: number,
    sy: number,
    state: OrionState
  ) => void;
}

/**
 * Type contract for `AetherNodeType` (aether node type) in `world.ts`.
 */
export type AetherNodeType = 'key' | 'general' | 'side' | 'loop' | 'end';
/**
 * Type contract for `AetherCardinalDir` (aether cardinal dir) in `world.ts`.
 */
export type AetherCardinalDir = 'N' | 'S' | 'E' | 'W';
/**
 * Type contract for `AetherEndFeature` (aether end feature) in `world.ts`.
 */
export type AetherEndFeature = 'loot_cache' | 'mini_boss' | 'secret_switch' | 'dead_end';

/**
 * Type contract for `AetherGraphNode` (aether graph node) in `world.ts`.
 */
export interface AetherGraphNode {
  id: string;
  nodeType: AetherNodeType;
  coord: string;
  title: string;
  bannerTitle: string;
  regionId: string;
  areaId: string;
  mapId: string;
  biomeId: string;
  /** Source and target key node coordinates when on a connecting route */
  sourceKeyCoord?: string;
  targetKeyCoord?: string;
  /** Current and total general-node steps along a route (side & loop nodes do not advance step) */
  routeStep?: number;
  routeTotal?: number;
  /** The doorway direction that advances the true general path or escapes a loop/side/end node */
  trueExitDir?: AetherCardinalDir;
  /** Entry doorway direction used to step back into the parent node */
  returnDir?: AetherCardinalDir;
  /** Parent node ID for side, loop, and end nodes (points to previous room when retracing steps) */
  parentNodeId?: string;
  /** Safe main-path room ID where the pilot entered the Æther Fog pocket (returned to when a max-depth boss is defeated) */
  anchorSafeNodeId?: string;
  /** Map-relative X/Y coordinates for mini-map and relative Aether loop positioning */
  mapRx?: number;
  mapRy?: number;
  /** Current Æther fog depth (0 = safe, 1 .. clvl + 1) */
  loopDepth?: number;
  /** Room step within current depth tier (1 .. loopDepth when loopDepth < loopMaxDepth, or room index at max depth) */
  loopStage?: number;
  /** Maximum Æther fog depth for the pocket (clvl + 1) */
  loopMaxDepth?: number;
  /** True if this max-depth room rolled a Fog Boss spawn (frequency = 1 / (clvl + 1)) */
  hasFogBoss?: boolean;
  /** In descending loop rooms (stage 4 or 5), doorway direction that pulls back into deeper Aether density */
  relapseDir?: AetherCardinalDir;
  /** Resolved cardinal doorway transitions persisted until Waystation rest */
  edges: Partial<Record<AetherCardinalDir, string>>;
  /** Rolled reward/encounter feature when nodeType === 'end' */
  endFeature?: AetherEndFeature;
  /** Optional generated grid for dynamic chunks so save/load restores them cleanly */
  grid?: string[];
}

/**
 * Type contract for `AetherFogGraphState` (aether fog graph state) in `world.ts`.
 */
export interface AetherFogGraphState {
  seed: number;
  nextCounter: number;
  activeNodeId: string;
  loopDepth: number;
  loopStage?: number;
  loopMaxDepth?: number;
  maxDepthNonBossStreak?: number;
  nodes: Record<string, AetherGraphNode>;
}

/**
 * Type contract for `RoomSafetyTier` (room safety tier) in `world.ts`.
 */
export type RoomSafetyTier = 'sanctuary' | 'trail' | 'hazard' | 'abyss';

/**
 * Type contract for `RoomLightingProfile` (room lighting profile) in `world.ts`.
 */
export interface RoomLightingProfile {
  safetyTier?: RoomSafetyTier;
  /** Ambient darkness veil 0..0.85 (lower in safe sanctuaries, higher in hazard/abyss rooms) */
  ambientDarkness?: number;
  /** Corner ambient occlusion intensity 0..0.95 */
  cornerShadowIntensity?: number;
  /** Base player vision & threat awareness radius in pixels before Optics/Lantern bonuses */
  playerVisionRadiusPx?: number;
  /** Optional warm/cool ambient tint color for safe sanctuaries or deep hazards */
  ambientTintColor?: string;
}

/**
 * Type contract for `ContextualLootPool` (contextual loot pool) in `world.ts`.
 */
export interface ContextualLootPool {
  /** Canonical weapon / shield / hardware IDs dropped or salvaged in this context */
  equipmentIds?: string[];
  /** Gemstone IDs favored in this context */
  gemIds?: string[];
  /** Consumable or key item IDs favored in this context */
  consumableIds?: string[];
  /** Base probability (0..1) of rolling an equipment drop on enemy kill or cache open */
  equipmentDropChance?: number;
}

/**
 * Type contract for `KeyNodeRouteDescriptor` (key node route descriptor) in `world.ts`.
 * Route metadata describing a canonical Set Path cardinal doorway connection (`targetKeyCoord`, `routeTotal`, `isDirectEndNode`).
 */
export interface KeyNodeRouteDescriptor {
  targetKeyCoord: string;
  routeTotal: number;
  isDirectEndNode?: boolean;
}

/**
 * Type contract for `RoomChunkPlacementSpec` (room chunk placement spec) in `world.ts`.
 * Chunk footprint placement (`rx`, `ry`, `startCx`, `startCy`, `chunksW`, `chunksH`) anchoring an authored room or slot onto a chunked expanse grid.
 */
export interface RoomChunkPlacementSpec {
  rx: number;
  ry: number;
  startCx: number;
  startCy: number;
  chunksW: number;
  chunksH: number;
  title?: string;
}

/**
 * Canonical identifier for a modular Volumetric Stair Prefab (`Ex. 1–3` overworld diagonal runs & `T1–T5` mini-dungeon connectors).
 */
export type VolumetricStairPrefabId =
  | 'ex1_diagonal'
  | 'ex2_mid_landing'
  | 'ex3_fall_hazard'
  | 't1_a'
  | 't1_b'
  | 't1_c'
  | 't1_d'
  | 't1_e'
  | 't1_f'
  | 't2_a'
  | 't2_b'
  | 't2_c'
  | 't3_b'
  | 't4_b'
  | 't4_c'
  | 't5_a'
  | 't5_b'
  | 't5_c'
  | 't5_d'
  | 't5_e'
  | 't5_f';

/**
 * Type contract for `SetPathCorridorSpec` (set path corridor spec) in `world.ts`.
 * Specification for a Set Path corridor chunk (`cx`, `cy`, `title`, `orientation`) connecting room nodes on a chunked expanse grid.
 */
export interface SetPathCorridorSpec {
  cx: number;
  cy: number;
  title: string;
  orientation: 'H' | 'V' | 'CROSS';
  /** Optional corridor sides sealed with solid '#' walls (e.g., for walled mini-dungeon interior passages) */
  walledSides?: Array<'N' | 'S' | 'E' | 'W'>;
  /** Optional flag marking a corrosive bog-water mire channel instead of a dry stone causeway */
  isCorrosiveChannel?: boolean;
  /** Optional Volumetric Stair Prefab stamped into this corridor chunk (e.g., `ex1_diagonal`, `ex2_mid_landing`, `ex3_fall_hazard`) */
  stairPrefab?: VolumetricStairPrefabId;
  /** Optional floor token override (`'.'`, `';'`, or `':'`) when stamping a Volumetric Stair Prefab */
  stairFloorChar?: '.' | ';' | ':';
  /** Optional horizontal mirror flag for alternating diagonal stair slopes */
  stairMirrorX?: boolean;
  /** Optional logical corridor set identifier grouping multi-chunk corridor spans for stair-budget validation */
  corridorSetId?: string;
  /** Optional guaranteed enemy encounter hosted on an extra Volumetric Stair chunk landing */
  stairEnemySpawn?: {
    type: string;
    name: string;
  };
  /** Optional hidden loot container (`'C'` cache or `'V'` chest) placed on a verified dry landing of an extra Volumetric Stair chunk */
  stairHiddenLoot?: 'C' | 'V';
}

/**
 * Type contract for `RoomDefinition` (room definition) in `world.ts`.
 */
export interface RoomDefinition {
  id?: string;
  scope?: WorldScope;
  nodeType?: AetherNodeType;
  coord: string;
  mapId?: string;
  areaId: string;
  regionId?: string;
  biomeId?: string;
  title: string;
  bannerTitle: string;
  /** Optional environmental storytelling landmark subtitle */
  landmarkLabel?: string;
  /** Optional room-level lighting, corner shadow, and player vision profile */
  lighting?: RoomLightingProfile;
  /** Optional room-specific contextual loot pool override */
  lootPool?: ContextualLootPool;
  /** Optional room-scoped enemy spawn character overrides (`Room -> Map -> Area -> Biome -> Global`) */
  enemySpawnTypes?: EnemySpawnMap;
  /** Optional cardinal Set-Path route connections originating from this key room */
  routes?: Partial<Record<AetherCardinalDir, KeyNodeRouteDescriptor>>;
  /** Optional chunk footprint placement on the Unified Bog Grid */
  chunkPlacement?: RoomChunkPlacementSpec;
  /** Optional flag marking this room as a walled mini-dungeon / gatehouse complex on the Unified Bog Grid */
  isWalledComplex?: boolean;
  /** Optional explicit grid column/row dimensions (derived automatically from grid if omitted) */
  cols?: number;
  rows?: number;
  /** True if this room uses dynamic chunk streaming */
  isChunkedExpanse?: boolean;
  grid: string[];
  /** Allowed doorway directions for global procedural template rooms */
  doorDirs?: Array<'N' | 'S' | 'E' | 'W'>;
  /** Optional one-way, boss-gated, reset-on-early-leave mini-dungeon rule contract */
  miniDungeonSpec?: MiniDungeonRuleSpec;
  cache?: {
    scrap: number;
    items: Array<{ itemId: string; count: number }>;
    toast: string;
    /** When true, looting this cache grants only its explicit scrap and items (no bonus gems, gear, or inspect bonuses). */
    suppressBonusDrops?: boolean;
  };
}

/**
 * Type contract for `MiniDungeonRuleSpec` (mini-dungeon rule spec) in `world.ts`.
 * Governs progression sub-areas in Belldor Outskirts & Cathedral Sub-Vault (`oneWayEntry`, `bossGatedExit`, `resetOnLeaveBeforeBoss`, `preserveLootedCaches`).
 */
export interface MiniDungeonRuleSpec {
  id?: string;
  miniDungeonId?: string;
  title?: string;
  entryRoomCoord?: string;
  entryCoord?: string;
  roomCoords?: string[];
  /** Seals the entry doorway behind the pilot until `bossClearFlag` is set */
  oneWayEntry: boolean;
  /** Keeps the exit / progression gate sealed until the area boss is defeated */
  bossGatedExit: boolean;
  /** Resets all enemies, boss HP, switches, and gates if the pilot leaves for any reason before boss defeat */
  resetOnLeaveBeforeBoss: boolean;
  /** Preserves `state.lootedCaches` across resets so opened chests remain empty */
  preserveLootedCaches: boolean;
  /** Flag set in `state.flags` when the gating boss of this mini-dungeon is defeated */
  bossClearFlag: string;
  /** Cardinal direction blocked by the one-way entry lock while `bossClearFlag` is false */
  lockedRetreatDir?: AetherCardinalDir;
  /** Optional Knight Relic or progression item awarded upon clearing the gating boss */
  relicRewardItemId?: string;
  /** Optional Knight Guardian or boss display name */
  guardianName?: string;
  guardianLabel?: string;
}

/**
 * Type contract for `MapProceduralRoomSlot` (map procedural room slot) in `world.ts`.
 */
export interface MapProceduralRoomSlot {
  coord: string;
  globalRoomId?: string;
  biomeId?: string;
  title?: string;
  bannerTitle?: string;
  /** Optional slot-scoped enemy spawn character overrides */
  enemySpawnTypes?: EnemySpawnMap;
  /** Optional 2x2 chunk footprint placement on the Unified Bog Grid */
  chunkPlacement?: RoomChunkPlacementSpec;
}

/**
 * Type contract for `UniverseWorldTier` (universe world tier) in `world.ts`.
 */
export type UniverseWorldTier = 'major' | 'minor' | 'unstable';
/**
 * Type contract for `UniverseCanonOrigin` (universe canon origin) in `world.ts`.
 */
export type UniverseCanonOrigin = 'canon' | 'non-canon';
/**
 * Type contract for `DesignSpecStatus` (design spec status) in `world.ts`.
 */
export type DesignSpecStatus = 'LOCKED' | 'UNDEFINED';

/**
 * Type contract for `ZoneFeatureSpec` (zone feature spec) in `world.ts`.
 */
export interface ZoneFeatureSpec {
  name: string;
  detail?: string;
  status: DesignSpecStatus;
  openDesignId?: string;
  coord?: string;
}

/**
 * Type contract for `DungeonLayoutType` (dungeon layout type) in `world.ts`.
 */
export type DungeonLayoutType = 'linear' | 'roundhouse' | 'looping';

/**
 * Type contract for `DungeonProgressionMode` (dungeon progression mode) in `world.ts`.
 * Distinguishes fixed-depth story/regional Dungeons (`'dungeon'`) from depth-escalating Descents (`'descent'`).
 */
export type DungeonProgressionMode = 'dungeon' | 'descent';

/**
 * Type contract for `DungeonRoomCellSpec` (dungeon room cell spec) in `world.ts`.
 * Positions a dungeon room within a coherent floor grid (`floorCol`, `floorRow`) with an explicit cell label (`'1'..'4'`, `'a'..'l'`).
 */
export interface DungeonRoomCellSpec {
  coord: string;
  dungeonId: string;
  floor: number;
  cellLabel: string;
  floorCol: number;
  floorRow: number;
  title: string;
  isEntryRoom?: boolean;
  isBossRoom?: boolean;
  isFinalRoom?: boolean;
  isKeyLockedRoom?: boolean;
  isPuzzleRoom?: boolean;
  ascendTargetCoord?: string;
  descendTargetCoord?: string;
  requiredGateFlag?: string;
  requiredGateHint?: string;
}

/**
 * Type contract for `DungeonFloorDefinition` (dungeon floor definition) in `world.ts`.
 * Represents a coherent set of rooms on a single dungeon floor bounded by a defined outer border.
 */
export interface DungeonFloorDefinition {
  floor: number;
  title: string;
  floorLayout: 'linear_h_lr' | 'linear_v_bt' | 'linear_h_rl' | 'roundhouse_3x3' | 'roundhouse_4x4';
  gridCols: number;
  gridRows: number;
  rooms: DungeonRoomCellSpec[];
}

/**
 * Type contract for `DungeonMapSpec` (dungeon map spec) in `world.ts`.
 */
export interface DungeonMapSpec {
  dungeonId: string;
  name: string;
  mode: DungeonProgressionMode;
  layout: DungeonLayoutType;
  surfaceRoomCoord: string;
  floors: DungeonFloorDefinition[];
}

/**
 * Type contract for `MapDefinition` (map definition) in `world.ts`.
 */
export interface MapDefinition {
  id: string;
  name: string;
  title: string;
  scope: WorldScope;
  areaId: string;
  biomeId: string;
  description: string;
  /** Optional map-scoped enemy spawn character overrides (`Room -> Map -> Area -> Biome -> Global`) */
  enemySpawnTypes?: EnemySpawnMap;
  /** Canonical coordinates of bespoke local rooms assembled into this map */
  localRoomCoords: string[];
  /** Coordinates filled by global rooms (procedural generation / hybrid stitching) */
  globalRoomSlots: MapProceduralRoomSlot[];
  /** Connected neighboring Map IDs for continuous on-foot traversal */
  connectedMapIds: string[];
  /** Optional authored Set-Path corridor chunks when this map hosts a chunked expanse */
  corridorChunks?: SetPathCorridorSpec[];
  /** Optional multi-floor dungeon layout specification (`Rooms -> Floors -> Depths`) */
  dungeonSpec?: DungeonMapSpec;
  /** Optional one-way, boss-gated, reset-on-early-leave mini-dungeon specification */
  miniDungeonSpec?: MiniDungeonRuleSpec;
  /** Design specification status (LOCKED vs UNDEFINED) */
  specStatus?: DesignSpecStatus;
  /** Source design document reference (e.g., bog-v2.md, border-town-v1.md, mapping-v0.md) */
  docRef?: string;
  /** Open design issue identifier if UNDEFINED (e.g., OD-BOG-01, OD-BT-01) */
  openDesignId?: string;
  /** Documented sub-features or sub-zones within this map/zone */
  zoneFeatures?: ZoneFeatureSpec[];
}

/**
 * Type contract for `WorldMapAccessMode` (world map access mode) in `world.ts`.
 */
export type WorldMapAccessMode = 'none' | 'menu' | 'campfire' | 'waygate';

/**
 * Type contract for `WorldMapNodeCoord` (world map node coord) in `world.ts`.
 */
export interface WorldMapNodeCoord {
  /** Normalized X percentage (0..100) on the cosmic World Map orb */
  xPct: number;
  /** Normalized Y percentage (0..100) on the cosmic World Map orb */
  yPct: number;
  /** Coordinate index code shown on map-v0 (e.g. '1'..'8' major, '1'..'7' minor, '1'..'10' unstable) */
  mapCode: string;
  /** Visual node scale matching map-v0_84bf584d.png */
  nodeSize: UniverseWorldTier;
  /** Optional secondary node label */
  label?: string;
}

/**
 * Type contract for `UniverseWorldDefinition` (universe world definition) in `world.ts`.
 */
export interface UniverseWorldDefinition {
  id: string;
  index?: number;
  name: string;
  subtitle?: string;
  theme: string;
  tier: UniverseWorldTier;
  /** 'canon' = original story; 'non-canon' = derived of folklore, mythology, etc. */
  origin: UniverseCanonOrigin;
  specStatus: DesignSpecStatus;
  docRef?: string;
  hasZoneDocs: boolean;
  regionIds: string[];
  lore: string;
  /** Primary coordinate node on the Cosmic World Map orb (worldMap_77ef03c9.png / map-v0_84bf584d.png) */
  mapCoord: WorldMapNodeCoord;
  /** Optional secondary satellite / drift nodes sharing this world's index on map-v0 */
  driftCoords?: WorldMapNodeCoord[];
}

/**
 * Type contract for `WaystationNode` (waystation node) in `world.ts`.
 */
export interface WaystationNode {
  id: string;
  name: string;
  regionId: string;
  areaId: string;
  mapId: string;
  room: string;
  x: number;
  y: number;
  lore: string;
}

/**
 * Type contract for `WaygateNode` (waygate node) in `world.ts`.
 */
export interface WaygateNode {
  id: string;
  name: string;
  world: string;
  regionId: string;
  areaId: string;
  mapId: string;
  room: string;
  x: number;
  y: number;
  desyncStatus: 'Synchronized' | 'Drifting' | 'Severe Desync';
  lore: string;
}

/**
 * Type contract for `AreaWikiDefinition` (area wiki definition) in `world.ts`.
 */
export interface AreaWikiDefinition {
  id: string;
  name: string;
  title: string;
  scope: WorldScope;
  regionId: string;
  biomeId: string;
  world: string;
  recommendedLevels: string;
  description: string;
  lore: string;
  /** Optional area-scoped enemy spawn character overrides (`Room -> Map -> Area -> Biome -> Global`) */
  enemySpawnTypes?: EnemySpawnMap;
  /** Local maps unique to this area */
  localMapIds: string[];
  /** Global maps used in procedural generation within this area */
  globalMapIds: string[];
  /** Connected neighboring Area IDs for continuous on-foot traversal */
  connectedAreaIds: string[];
  spawnAnchor: { room: string; x: number; y: number };
  exitAnchor: { room: string; x: number; y: number };
  waystation?: WaystationNode;
  /** Design specification status (LOCKED vs UNDEFINED) */
  specStatus?: DesignSpecStatus;
  /** Source design document reference (e.g., bog-v2.md, border-town-v1.md, mapping-v0.md) */
  docRef?: string;
  /** Open design issue identifier if UNDEFINED (e.g., OD-BOG-01, OD-BT-01) */
  openDesignId?: string;
  /** Documented sub-features or sub-zones within this area */
  zoneFeatures?: ZoneFeatureSpec[];
  /** Area-specific equipment, gemstone, and consumable loot table */
  lootPool?: ContextualLootPool;
}

/**
 * Type contract for `RegionDefinition` (region definition) in `world.ts`.
 */
export interface RegionDefinition {
  id: string;
  name: string;
  title: string;
  scope: WorldScope;
  world: string;
  culture: string;
  defaultBiomeId: string;
  desyncStatus: 'Synchronized' | 'Drifting' | 'Severe Desync';
  description: string;
  lore: string;
  /** Local areas unique to this region */
  localAreaIds: string[];
  /** Global areas used in procedural generation within this region */
  globalAreaIds: string[];
  /** Connected neighboring Region IDs for continuous on-foot traversal */
  connectedRegionIds: string[];
  waygate?: WaygateNode;
  /** Region-wide fallback equipment, gemstone, and consumable loot table */
  lootPool?: ContextualLootPool;
}

/**
 * Pure Base64 payloads for the four primary terrain tiles used to bake biome cluster tilesets.
 */
export interface BasicFourTilesInput {
  dirt01: string;
  grass01: string;
  aether01: string;
  ruins01: string;
}

/**
 * Pure descriptor for an embedded `16x16` base tile atlas registered during world bootstrap (`systems/world/worldInit.ts`).
 */
export interface EmbeddedTileAtlasSpec {
  id: string;
  base64: string;
  cellWidth: number;
  cellHeight: number;
}
