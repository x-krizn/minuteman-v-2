# Project Orion — World, Content & Base64 Asset Authoring Guide

Welcome to the **Project Orion** authoring manual. The cartridge is built around **recursive module auto-discovery** (`import.meta.glob`), a **five-tier nested spatial hierarchy** (`Biomes → Rooms → Maps → Areas → Regions`), a **globally classless, hardware-driven build architecture (`v0.8`)**, and a **unified classical-mechanics Inertia & Stability physics engine (`inertia-v0.md`)**.

> **The Golden Rule of Orion Authoring:**
> Unless new content requires a brand-new engine mechanic or a new route entry in `KEY_NODE_ROUTES`, **you never edit engine files or `index.ts` registries**. Dropping a new `.ts` file into the appropriate `database/` subfolder automatically registers it on boot.

---

## 0. Quick-Jump Code Anchor Map (`[ORION-ANCHOR: ID]`)

Every critical registry, world-composer boundary, and engine hook in the codebase is tagged with a standardized `// [ORION-ANCHOR: <ID>]` comment block. Search for any anchor ID below to jump directly to the exact block of code to inspect or edit:

| Anchor Tag | File Path | Purpose & When to Edit |
| :--- | :--- | :--- |
| `[ORION-ANCHOR: TYPES-WORLD-HIERARCHY]` | `src/cartridges/orion/types/world.ts` | `EnemySpawnOverride`, `EnemySpawnMap`, `BiomeDefinition` (`tileTypes`, `enemySpawnTypes`, `tileRules`, `tileAssets`), `TileDefinition`, `RoomDefinition`, `MapDefinition`, `AreaWikiDefinition`, and `RegionDefinition` schemas. |
| `[ORION-ANCHOR: U00-UNIVERSE-CATALOG]` | `src/cartridges/orion/database/world/universe.ts` | The 20-World `u00` Universe catalog (`8 Major`, `7 Minor`, `5 Unstable`) and `specStatus: 'LOCKED' \| 'UNDEFINED'` world status flags. |
| `[ORION-ANCHOR: WORLD-GLOB-REGISTRY]` | `src/cartridges/orion/database/world/index.ts` | Single polymorphic `import.meta.glob` scanner that auto-registers Regions, Areas, Maps, Rooms, Biomes, Tiles, Waystations, and Waygates. |
| `[ORION-ANCHOR: ASCII-CHAR-REGISTRY]` | `src/cartridges/orion/database/world/index.ts` | Centralized ASCII character resolver (`getTileDefinition`, 5-tier `resolveRoomEnemyTypeAtChar`) and `getMasterAsciiCharacterRegistry()` collision audit. |
| `[ORION-ANCHOR: ENEMY-GLOB-REGISTRY]` | `src/cartridges/orion/database/enemies/index.ts` | Recursive auto-discovery for all Enemy, Boss, and NPC modules (`ENEMY_REGISTRY`, `CHAR_TO_ENEMY_TYPE`, `ENEMY_SPAWN_COLLISIONS`). |
| `[ORION-ANCHOR: ENEMY-SPAWN-RESOLVER]` | `src/cartridges/orion/database/enemies/index.ts` | `resolveEnemySpawnOverride`, `resolveEnemyTypeForChar(char, biomeEnemyMap, occurrenceIndex)`, and `getEnemyBySpawnChar` supporting string or ordered array overrides. |
| `[ORION-ANCHOR: WORLD-KEY-ROUTES]` | `src/cartridges/orion/systems/world/roomLoader.ts` | Declarative `KEY_NODE_ROUTES` graph connecting authored `key` rooms (`"rx,ry"`) across cardinal directions with `routeTotal` general nodes. |
| `[ORION-ANCHOR: U00-ZONE-SEALS]` | `src/cartridges/orion/systems/world/roomLoader.ts` | `getUndefinedZoneSealReason` enforcing `specStatus: 'UNDEFINED'` Æther Fog seals until a zone's canonical spec is unlocked. |
| `[ORION-ANCHOR: WORLD-COMPOSER-INIT]` | `src/cartridges/orion/systems/world/roomLoader.ts` | `assembleNestedWorld()` 5-tier world composer (`Region → Area → Map → Room`) and automatic cardinal doorway carver. |
| `[ORION-ANCHOR: AETHER-FOG-TOPOLOGY]` | `src/cartridges/orion/systems/world/worldTransitions.ts` | 5-node Æther Fog graph engine (`key`, `general`, `side`, `loop`, `end`) and `maxDepth = clvl + 1` loop scaling. |
| `[ORION-ANCHOR: ROOM-TRANSITION-GATE]` | `src/cartridges/orion/systems/world/worldTransitions.ts` | `transitionViaAetherDoor()` handling room-to-room doorway alignment, area banners, and dynamic enemy/feature spawning. |
| `[ORION-ANCHOR: WAYSTATION-WAYGATE-TRAVEL]` | `src/cartridges/orion/systems/world/worldTransitions.ts` | `fastTravelToWaystation()` and Colossal Waygate inter-region / inter-world teleportation & armor repair. |
| `[ORION-ANCHOR: CONTEXTUAL-LOOT-TABLES]` | `src/cartridges/orion/systems/world/worldPersistence.ts` | `ENEMY_EQUIPMENT_DROP_POOLS` and `resolveContextualEquipmentDrop()` hierarchical loot table resolution (`Enemy → Room → Area → Region`). |
| `[ORION-ANCHOR: ENTITY-SPAWN-ROOM]` | `src/cartridges/orion/systems/entitySystem.ts` | `spawnRoomEnemies()` parsing variable-dimension (`10×9` base chunk up to `40×30` multi-chunk) room ASCII grids using 5-tier `resolveRoomEnemyTypeAtChar(char, context, occurrenceIndex)`. |
| `[ORION-ANCHOR: RENDER-CLUSTER-BAKE]` | `src/cartridges/orion/systems/render/worldRenderer.ts` | `bakeBiomeClusterTileset()` offscreen sub-tile micro-composer baking 20 separated `3×3` biome clusters (`ruins_tileset` & `bog_tileset`). |
| `[ORION-ANCHOR: RENDER-VISION-LIGHTING]` | `src/cartridges/orion/systems/render/effectsRenderer.ts` | `resolveRoomLightingProfile()` dynamic vision radius (`baseLight` tiles), raycast wall/tree shadow occlusion, and static campfire/lantern light anchors. |
| `[ORION-ANCHOR: RENDER-POST-PROCESS]` | `src/cartridges/orion/systems/render/effectsRenderer.ts` | `drawDynamicLightingAndBloomPass()` 2.5D lighting & darkness pass rendered above razor-sharp cold-steel blade cuts, friction sparks, shrapnel streaks, crimson/oil spatter, and weather particles. |
| `[ORION-ANCHOR: PROG-LEVEL-SEQUENCE]` | `src/cartridges/orion/database/progression/index.ts` | `LEVEL_UNLOCK_SEQUENCE` (`Levels 1–20`) onboarding & expression milestones. |
| `[ORION-ANCHOR: PROG-SKILL-SCALING]` | `src/cartridges/orion/database/progression/index.ts` | `PILOT_SKILL_DEFINITIONS` (`6 Combat Discipline Skills`, `Lv 1–20`, funded by Discipline + Reactor Gemstones). |
| `[ORION-ANCHOR: PROG-FEAT-SYNERGY]` | `src/cartridges/orion/database/progression/index.ts` | `doesPilotMeetFeatEquipmentRequirement()` classless hardware and canonical functional weapon name verifier (with zero weight/load-bracket gates on `MD-1.1..MD-6.5C`, `S-01..S-19B`, and `G-01..G-18`) for the `v2.2.0` 5-Tier Martial Spine & Historical Grandmaster Codices catalog (`132` Socketable Nodes + `S-19` / `S-19B` Legendary Overrides + `Knight's Oath`). |
| `[ORION-ANCHOR: PROG-SPECIALIST-STANCES]` | `src/cartridges/orion/database/progression/specialistStances.ts` | `SPECIALIST_FEAT_DEFINITIONS`, `evaluateActiveSpecialistStance()`, `getEligibleSpecialistStances()`, `setActiveSpecialistStance()`, and `buildActionDefinitionFromStanceOverride()` for all `18` Tier IV Specialist Codices (`S-01..S-18`) paired with `18` Tier V Grandmaster Capstones (`G-01..G-18`) plus `S-19 Twin-Soul` & `S-19B Balmung Over-Drive`. |
| `[ORION-ANCHOR: COMBAT-ACTION-PAYLOAD]` | `src/cartridges/orion/systems/combat/skillExecution.ts` | `executeActionPayload()` resolving multi-source `[L]`/`[R]` actions, weapon skills, adaptive damage types, and support pulses. |
| `[ORION-ANCHOR: COMBAT-DEFENSE-MATH]` | `src/cartridges/orion/systems/combat/damageSystem.ts` | `applyDamageToLayers()` Three Defense Layers resolution (`Layer 1 Three-Class Shields [v2.1 Basic Field / Advanced Energy Pool / Physical Guard] → Layer 2 Armor → Layer 3 200 Frame HP`). |
| `[ORION-ANCHOR: INERTIA-PHYSICS-ENGINE]` | `src/cartridges/orion/systems/inertiaSystem.ts` | `resolveHitInertiaReaction()` & `applyRangedRecoilImpulse()` implementing `Δv = J / m_eff`, Stability `S` deadband/recovery, directional charge `μ`, and recoil restriction. |

---

## 1. Where to Start & Codebase Hierarchy Overview

All game data lives inside `src/cartridges/orion/database/`, domain types live in `src/cartridges/orion/types/`, and runtime systems and UI are cleanly modularized by responsibility:

```
src/cartridges/orion/
├── docs/                         # Consolidated Canonical Design & Authoring Docs
│   ├── INDEX.md                  # Narrative worldbuilding, Belldor stages & doc index
│   ├── AUTHORING_GUIDE.md        # Technical architecture & content authoring manual
│   ├── EQUIPMENT_AND_FEATS.md    # 131 registered weapons (72 Custom + 9 Field Legacy + 44 Magitech + 6 Legendary across 8 Classes), 65 bespoke weapon components (33 Crafted + 32 Looted), 99 hardware items (including 11 Core Reactors + 15 parallel 0G Reactor Sub-Systems) & v2.2.0 Master Feats & Martial Codices (132 socketable nodes + S-19/S-19B + Knight's Oath)
│   └── INERTIA_SYSTEM.md         # Inertia v0.1 physics & stability specification
│
├── types/                        # Domain-Organized TypeScript Schemas
│   ├── common.ts                 # Shared primitives, Base64SpriteConfig & PostProcessConfig
│   ├── combat.ts                 # DamageType, Three Defense Layers, Projectiles & Inertia
│   ├── equipment.ts              # Weapons, Chassis Hardware, Gemstones, Skills & Feats
│   ├── entities.ts               # Enemies, NPCs, Pickups, Particles & Floating Texts
│   ├── world.ts                  # [ORION-ANCHOR: TYPES-WORLD-HIERARCHY] 5-Tier World & Aether Fog
│   ├── state.ts                  # OrionState & OrionSaveSlot
│   └── index.ts                  # Barrel export re-exported by ../types.ts
│
├── database/                     # Strictly Self-Contained Content & Asset Entry Files
│   ├── world/                    # Spatial World -> Region -> Area -> Map (+ Rooms) Hierarchy
│   │   ├── index.ts              # [ORION-ANCHOR: WORLD-GLOB-REGISTRY] & [ORION-ANCHOR: ASCII-CHAR-REGISTRY]
│   │   ├── universe.ts           # [ORION-ANCHOR: U00-UNIVERSE-CATALOG] 20-World Catalog (8 Major, 7 Minor, 5 Unstable)
│   │   ├── worldAudit.ts         # Startup world registry duplicate & cross-reference verifier (`WORLD_AUDIT_ISSUES`)
│   │   ├── global/               # Shared tile defaults & general biome tile folders
│   │   │   ├── templates.ts      # Canonical DEFAULT_BIOME_TILE_TYPES & DEFAULT_BIOME_ENEMY_SPAWN_TYPES
│   │   │   └── biomes/general/tiles/ # Shared tile & 2.5D prop definitions + embedded 16x16 base tiles & atlases
│   │   └── overworld/            # Self-Contained Authored Overworld Hierarchies (<world>/<region>/<area>/map_<sector>.ts)
│   │       ├── topology.ts       # Co-located Set-Path routes (KEY_NODE_ROUTES), Unified 62x50 Bog placements & corridor chunk aggregator
│   │       ├── aether_drift/     # Inter-world Aether Sea Expanse & procedural Aether Fog zones (shattered_wilds, drift_corridor)
│   │       ├── belldor/          # 1. Belldor (Camelot) — Arthurian, canon (outskirts/the_bog [dungeonRoomTemplates.ts, map_bog_mini_dungeons.ts, 6F/4F/2F map_sunken_crypt_dungeon.ts], camelot_heartland/{border_town [grouped under region_belldor_outskirts: map_cathedral.ts, 4F map_undercroft_dungeon.ts, 2F map_albion_prison.ts], camelot_interior})
│   │       └── tyrranus/         # 2. Tyrranus (Greek/Roman, non-canon · frontier/marble_gatehead)
│   ├── enemies/                  # [ORION-ANCHOR: ENEMY-GLOB-REGISTRY] Self-contained Enemy, Boss & NPC modules
│   ├── items/                    # Consumables, 9 Gemstones, Currency & Quest Relics
│   ├── equipment/                # Slot-organized Weapons, Hardware, Frame Plating, Reactors & Utilities
│   ├── characters/               # 6 Classless Starting Loadout Kit profiles (Bastion, Fortress, Dawnforge, etc.)
│   └── progression/              # [ORION-ANCHOR: PROG-FEAT-SYNERGY] v2.2.0 5-Tier Martial Spine (Trees 0–5, MD-1.1..MD-6.5C, S-01..S-19B, G-01..G-18), Native Equipment Interactions, Dual-Wield Evaluation & Equipment Weight Gating
│       ├── index.ts              # Canonical feats, weapon/armor weight requirement gates, gemstone economy, Rule P-11 atomic replacement, and progression helpers
│       ├── canonical_feats.ts    # Canonical Trees 0–5 (71 nodes), Domain I/II catalog aggregation & Knight's Oath reward feat
│       ├── dualWieldEvaluation.ts # Explicit Paired / Unpaired / Both dual-wield evaluator for hand-held Slot 1 + Slot 2 weapons (excluding shields & dorsal launchers)
│       ├── martialDisciplines.ts # v2.2.0 Domain I: 25 Foundational Martial Disciplines (MD-1.1..MD-6.5C across 6 Pillars), MD-2.4 Single-Arm Gyro-Torque Mastery & legacy M-01..M-15 save aliases
│       ├── grandmasterCodices.ts # v2.2.0 Domain II: 18 Tier V Grandmaster Capstones (G-01..G-18), S-01..S-18 Tier IV prereq bridges, S-19 Twin-Soul & action upgrade hooks
│       ├── martialSpineMigration.ts # v2.2.0 one-time idempotent save migration resetting retired Bucket A/B feats with 100% gem refund
│       ├── nativeEquipmentInteractions.ts # v2.1.6 0-Feat Native Equipment Interactions matrix (11 provider families incl. Aegis, independent slot1/slot2 evaluation, Rule P-08 logistics payloads)
│       ├── specialistStances.ts  # [ORION-ANCHOR: PROG-SPECIALIST-STANCES] 18 Tier IV Specialist Codices (S-01..S-18) + S-19/S-19B Overrides + paired Tier V Grandmaster evaluation
│       ├── featHandling.ts       # v2.2.0 progression metadata (Trees 0–5, Domain I Martial Spine, Domain II Codices), Emergent Meta-Classes & compound AND+(OR) prerequisite/handling evaluator
│       ├── weaponComponentCatalog.ts # 65 bespoke weapon components (33 Crafted + 32 Looted) across Frame, Contact, Regulation, Delivery & Action Mod slots
│       └── weaponComponentMods.ts # Component modifier aggregation & custom weapon stat/action synthesis
│
├── systems/                      # Modular Domain Engine Systems
│   ├── combat/                   # Modular Combat Subsystem
│   │   ├── combatHelpers.ts      # Aiming, target resolution, cooldowns & stance helpers
│   │   ├── damageSystem.ts       # [ORION-ANCHOR: COMBAT-DEFENSE-MATH] 3 Defense Layers, tactical maneuver hitboxes + Inertia hit reaction
│   │   ├── energyShieldLogic.ts  # Unified Class II Energy Shield state machine (10.0s no-damage standby window, heat charging & player/enemy parity)
│   │   ├── martialCodexCombatHooks.ts # v2.2.0 live combat multipliers & post-hit/parry procs for MD-1.1..MD-6.5C, MD-2.4 Gyro-Torque & G-01..G-18 Grandmaster Capstones
│   │   ├── projectileSystem.ts   # Projectile spawning, description-matched shapes (`bolt < pulse < wave`, `beam`, `arc`), homing & ray/crescent hits
│   │   ├── skillBehaviors.ts     # Enacted tactical skill movement, displacement (hook/bypass/shove), thrown/returning & lobbed mechanics
│   │   └── skillExecution.ts     # [ORION-ANCHOR: COMBAT-ACTION-PAYLOAD] 5-action execution, 2H side-holstering & Back Launcher (`auxActive`) ownership
│   ├── render/                   # Modular Render Subsystem
│   │   ├── spriteAtlasCache.ts   # Base64 image decoding, 1px outline baking, `'stealth:<hex>'` 8-neighbor bold perimeter outline + 36% translucent interior pass & directional transforms
│   │   ├── worldRenderer.ts      # [ORION-ANCHOR: RENDER-CLUSTER-BAKE] 3x3 cluster auto-tiler, reflections & shadows
│   │   ├── entityRenderer.ts     # Depth-sorted 2.5D entities, props, boss-defeat Blue Return Campfires (`DOODAD_CELLS.CAMPFIRE_UNLIT` + animated blue flame), live Codex enemy preview helper (`drawEnemyModelPreview`), tactical windup tell rings, enemy guard arcs & Class II shield bars, player mech rendering & stealth contour
│   │   └── effectsRenderer.ts    # [ORION-ANCHOR: RENDER-POST-PROCESS] Blade trails, description-matched projectile/beam/arc rendering, weather, blue-tinted boss-flame Campfire lighting & dynamic lighting
│   ├── world/                    # Modular World Subsystem
│   │   ├── bossFlameQueries.ts   # Pure, zero-world-import viewport/proximity & boss-loot concealment helpers (`BOSS_ARENA_ROOM_COORDS`, `resolveBossArenaFlameKeyAtTile`, `isBossArenaLootHidden`, `getVisibleBossReturnFlames`, `findNearbyBossReturnFlame`)
│   │   ├── bossFlameSystem.ts    # Boss-defeat centered blue Return-to-Entrance campfires (`state.bossReturnFlames`) across all 27 boss arenas & Deep-Fog Dungeons (first & repeat kills), warping outside the entrance doorway
│   │   ├── chunkStreamingSystem.ts # Seamless 62×50-chunk (620×450-tile, 62-room) Belldor Outskirts Bog Expanse streaming, Open Interior Wilds vs. Wilds→Fog outer perimeter, walled mini-dungeon stamping, full lamp-location mini-map stitching & full campfire enemy respawn
│   │   ├── dungeonProgressSystem.ts # Isolated per-dungeon state (`state.dungeonProgress`), Fixed-Depth Dungeons vs. Escalating Descents & full-location mini-map Lantern reveal (`resolveLanternLocationBounds`, `stampLanternLocationExplored`)
│   │   ├── roomLoader.ts         # [ORION-ANCHOR: WORLD-COMPOSER-INIT] & [ORION-ANCHOR: WORLD-KEY-ROUTES]
│   │   ├── shrineSystem.ts       # Local Shrine ('H') auto-kindling by Poe companion & safe inside-door area-scoped respawn lifecycle
│   │   ├── worldPersistence.ts   # Persistent caches, contextual loot pools & Cathedral Door evaluator
│   │   ├── worldTransitions.ts   # [ORION-ANCHOR: AETHER-FOG-TOPOLOGY] & [ORION-ANCHOR: WAYSTATION-WAYGATE-TRAVEL]
│   │   └── tutorialSystem.ts     # Desync walls, 2nd-rest Bog Campfire Poe spawn, Inspect-driven descriptions + per-lootable 35% +1 bonus (`rollInspectedLootableBonusItem`), environmental hazards, raids, bosses & world interactions
│   ├── stateStore.ts             # Shared live state/room store, inventory consolidation & transparent HUD pickup toast queue (`enqueuePickupToast`, `tickPickupToasts`)
│   ├── combatSystem.ts           # Combat orchestrator (`updateCombat`) & barrel re-export
│   ├── enemyTacticalAI.ts        # Deterministic lore/equipment/feat/player-action tactical AI engine for all Belldor enemies & bosses
│   ├── renderSystem.ts           # Render orchestrator (`drawOrionGame`) & barrel re-export
│   ├── renderHudAndFogTells.ts   # In-world Aether Fog wayfinding tells (`drawAetherFogWayfindingTells`)
│   ├── playerSpriteSystem.ts     # 3-pass anatomical Mech & Weapon layerer, class-tailored 2.5D N/S perspective projection & hip-holster/gauntlet overlays
│   ├── worldSystem.ts            # World barrel re-export
│   ├── playerSystem.ts           # State store, save/load, ORION_<Character_name>.save (.save/.json) export/import, 2.5D physics, player controller & state gates
│   ├── graphicsSettingsStore.ts  # Persistent Graphics, HUD & Developer Mode settings store (`devModeEnabled`, `toggleOrionDevMode`, `formatOrionLoreLabel`)
│   ├── inertiaSystem.ts          # [ORION-ANCHOR: INERTIA-PHYSICS-ENGINE] Inertia v0.2 physics & stability engine
│   └── entitySystem.ts           # [ORION-ANCHOR: ENTITY-SPAWN-ROOM] Enemy spawning/AI, boss blue flame triggers, pickups & particles
│
└── ui/                           # React HUD, Satchel & Menu overlays (operable via Keyboard, Gamepad, Virtual Controls & Mouse/Touch via UniversalMenuNavigator)
    ├── OrionHud.tsx              # Retro-Modern React HUD orchestrator (`Full Tactical` & `Compact Retro`), transparent pickup toasts (`state.pickupToasts`), `[F3 / `]` Dev Mode hotkey & Planet/Æther Map modals
    ├── OrionGameMenu.tsx         # [START] Pause Menu & Pilot Roster (.save/.json export & import)/Mini-Map/Options/Patch Notes subviews
    ├── OrionSatchel.tsx          # Consolidated 5-tab Tactical Menu (STATUS, LOADOUT [Slots/Armory/Inventory], FEATS [v2.2.0 Connected Tier I–V Tree with Left Category Rail, Pilot Skills & Active Codex views, Docked Inspector Sheet & Paired/Unpaired/Dual-Wield badges], MAP [Local Mini-Map], CODEX)
    ├── hud/                      # Modular HUD subcomponents (HudTitleModal with letterboxed 690x294 art, top-left ORION_BUILD_LABEL [v2.2.4] below logo, Patch Notes view & .save/.json import/export; HudDefenseBars with live Custom weapon names & ESHD Standby WAIT/CHG/CD telemetry; HudSkillDeck with Spell & Tactical State Helper Bar; OrionVendorModal for the 4 in-world Cyclopean Dwarf Vendors)
    ├── satchel/                  # Modular Satchel subcomponents (LocalMiniMapCanvas, PlanetMapModalView, AetherCosmosCanvas, SatchelCanvases [drawFunctionalWeaponShape, WeaponShapeIconCanvas, CodexEntryArtCanvas with live 2.5D enemy models], SatchelWorldTab, SatchelStatusTab, SatchelLoadoutTab, SatchelArmoryTab [portable field maintenance rig + Dev Craft Bypass], SatchelFeatsTab, featGraphModel, FeatTierTreeView, FeatSubViews, SatchelCodexTab)
    └── settings/                 # Unified Controls, Graphics & Audio settings panel (OrionSettingsPanel) and player-facing Patch Notes panel (OrionPatchNotesPanel synced to ORION_BUILD_LABEL)
```

---

## 2. Authoring the 5-Tier World Hierarchy & Aether Fog Topology

### 2A. Uniform Overworld Directory Layout & Co-Located Topology (`overworld/topology.ts`)
All authored overworld content lives inside `src/cartridges/orion/database/world/overworld/` under a uniform four-level naming convention without redundant parent prefixes:
- `overworld/<world>/biomes.ts`: Canonical `BiomeDefinition` records for `<world>`, spreading `DEFAULT_BIOME_TILE_TYPES` and `DEFAULT_BIOME_ENEMY_SPAWN_TYPES` from `../../global/templates`.
- `overworld/<world>/<region>/region.ts`: Single `RegionDefinition` and optional regional `WaygateNode`.
- `overworld/<world>/<region>/<area>/area.ts`: Single `AreaWikiDefinition` and optional area `WaystationNode`.
- `overworld/<world>/<region>/<area>/map_<sector>.ts`: Single `MapDefinition` (plus optional `corridorChunks` for seamless chunked maps) followed by its co-located `RoomDefinition` exports (each carrying optional `routes` and `chunkPlacement` fields aggregated by `overworld/topology.ts` into `KEY_NODE_ROUTES`, `UNIFIED_BOG_ROOM_PLACEMENTS`, and `SET_PATH_CORRIDOR_CHUNKS`).

### 2B. Aether Fog 5-Node Topology & Depth Progression (`[ORION-ANCHOR: AETHER-FOG-TOPOLOGY]`)
No outer room in Orion has a literal solid map border. Instead, `systems/world/worldTransitions.ts` routes cardinal doorways (`N`, `S`, `E`, `W`) through a dynamic 5-node Æther Fog graph with real-time HUD depth gauge and in-world environmental tells:
- **`key` Nodes**: Authored Points of Interest (Drop-Pod, Towns, Boss Sanctums, Waystations, Waygates) registered via `RoomDefinition` files with co-located `routes` (aggregated into `KEY_NODE_ROUTES` by `overworld/topology.ts` and consumed at `[ORION-ANCHOR: WORLD-KEY-ROUTES]`).
- **`general` Nodes**: Dynamically generated corridor chunks that advance route progress (`1/N .. N/N`) between connected `key` nodes when `routeTotal > 0` in `KEY_NODE_ROUTES`.
- **`side` Nodes**: Off-path branches extending from `general` or `key` nodes; they do **not** advance route progress and lead either to an `end` node or a `loop` node.
- **`end` Nodes**: Terminal single-exit pockets featuring rolled rewards (`loot_cache`, `mini_boss`, `secret_switch`, or `dead_end`).
- **`loop` Nodes (Depth `1 .. clvl + 1`)**: Going deeper into the Æther fog scales up to `maxDepth = clvl + 1`. Defeating a boss at `maxDepth` clears the fog (`clearAetherFogOnBossDefeat`) and returns the player to their anchor node on the main path.

---

### 2C. Master ASCII Tile, Doodad & Enemy Spawn Character Registry (`[ORION-ANCHOR: ASCII-CHAR-REGISTRY]`)

Every character in an authored Room `grid` (dynamic dimensions ranging from `10×9` base fog chunks and `16×12` safe buffers to `20×15` halls, `24×18` combat chambers, `26×22` Dropsite, `28×24` boss arenas, and `40×30` town/arena hubs) resolves through two passes:
1. **Terrain / Wall / Doodad Pass (`getTileDefinition(char, biomeId)`)**: Looks up `biome.tileTypes[char]` first, then falls back to global `TILE_REGISTRY[char]`, then defaults to `.` (`floor`) so enemy spawn characters automatically sit on walkable floor tiles.
2. **Enemy / NPC Spawn Pass (`resolveRoomEnemyTypeAtChar(char, context, occurrenceIndex)` at `[ORION-ANCHOR: ENTITY-SPAWN-ROOM]`)**: Conserves ASCII symbols by treating room characters as role tokens (`E`, `W`, `p`, `K`, `o`, `s`, `N`) and resolving them across the 5-tier spatial hierarchy in priority order:
   `Room.enemySpawnTypes -> Map.enemySpawnTypes -> Area.enemySpawnTypes -> Biome.enemySpawnTypes -> Global CHAR_TO_ENEMY_TYPE[char]`.
   An override value may be either a single enemy type ID (`string`) or an ordered array (`string[]`) indexed by the character's reading-order occurrence in the room grid (`occurrenceIndex % list.length`).

#### Table 1: Reserved Global Terrain, Wall & Interactive Doodad Characters (`database/world/global/biomes/general/tiles/`)
| Char | Tile ID | Entry File | Layer & Collision | Behavior & Auto-Tiler Rules |
| :---: | :--- | :--- | :--- | :--- |
| `.` | `floor` | `global/biomes/general/tiles/floor.ts` | Layer 0 · Walkable | **Brown Peat / Dirt** (`07_01..09_03` in `bog_tileset`); default fallback floor under enemy spawns. |
| `,` | `grass` | `global/biomes/general/tiles/grass.ts` | Layer 0 · Walkable | **Moss Grass** (`04_01..06_03` in `bog_tileset`); tree canopy walls connect to grass before dirt. |
| `~` | `mud` | `global/biomes/general/tiles/mud.ts` | Layer 0 · Walkable Hazard | **Corrosive Bog Water / Aether** (`13_01..15_03`); slows movement and corrodes Layer 2 Armor when `biome.tileRules.corrosiveWater = true`. |
| `:` | `ruins_floor` | `global/biomes/general/tiles/ruins_floor.ts` | Layer 0 · Walkable | **Pale Ruins Brick** (`10_01..12_03`); renders raised platform/bridge retaining walls when north of `~`. |
| `;` | `mire_floor` | `global/biomes/general/tiles/mire_floor.ts` | Layer 0 · Walkable | **Dark Dungeon Stone / Mire** (`01_01..03_03`); pairs with dark stone walls. |
| `#` | `pylon_wall` | `global/biomes/general/tiles/pylon_wall.ts` | Layer 1 · **Solid** | Terrain-matched perimeter/interior wall (Tree Canopy on grass/dirt, Ruins Stone on `:`, Dark Stone on `;`). |
| `P` | `pylon_pillar` | `global/biomes/general/tiles/pylon_pillar.ts` | Layer 2 · **Solid** | 2.5D depth-sorted single pillar / tree trunk (`blocksHeight: 2`). |
| `_` | `chasm` | `global/biomes/general/tiles/chasm.ts` | Layer 0 · Pitfall | Open pitfall/sinkhole (`isChasm: true`); player must Jump `[A]` or Booster Dash `[B]` across. |
| `%` | `desync_wall` | `global/biomes/general/tiles/desync_wall.ts` | Layer 1 · **Dynamic** | Temporal barrier that phases between solid and passable every `biome.tileRules.desyncPeriodSec`. |
| `D` | `drop_pod` | `global/biomes/general/tiles/drop_pod.ts` | Layer 2 · **Solid** | Drop-Pod Spawn Anchor (`-3,0` Starting Clearing dry stone pad) & initial repair/attunement point. |
| `S` | `fallen_scout` | `global/biomes/general/tiles/fallen_scout.ts` | Layer 2 · **Solid** | Bedivere's Fallen Scout Wreckage (`1,-1`, Node `l`); interactive lore/loot object on `[A]`. |
| `C` | `cache` | `global/biomes/general/tiles/cache.ts` | Layer 2 · **Dynamic** | Lootable Supply Cache (`room.cache` rewards on `[A]`); inside boss arenas, positioned beside the centered blue return campfire and hidden (invisible, non-solid, unprompted, omitted from mini-map) until the boss falls (`isBossArenaLootHidden`). |
| `V` | `chest` | `global/biomes/general/tiles/chest.ts` | Layer 2 · **Dynamic** | Interactive Treasure Chest / Reliquary (`doodads_01` sprite; rewards gemstones & equipment on `[A]`); inside boss arenas, positioned beside the centered blue return campfire and hidden until the boss falls, showing opened beside the fire if previously looted. |
| `G` | `rusted_gate` | `global/biomes/general/tiles/rusted_gate.ts` | Layer 1 · **Dynamic** | Locked perimeter gate; opens with `rusted_gate_key` or switch trigger. |
| `M` | `cathedral_door`| `global/biomes/general/tiles/cathedral_door.ts`| Layer 1 · **Dynamic** | Three-Way Cathedral Dungeon Entrance (opens via Key, 3 Grail Fragments, or 3 Hidden Switches). |
| `L` | `poe_lantern` | `global/biomes/general/tiles/poe_lantern.ts` | Layer 2 · **Solid** | Decoupled Layer 2 Wayfarer Lantern place-marker placed outside dungeon/mini-dungeon entry doors and overworld landmarks (manually lit with Poe companion, remains lit forever, permanently pins and reveals the **entire lamp location** on the Local Mini-Map via `state.litLanternPins` + `stampLanternLocationExplored`, and offers one-way return to last Campfire; cannot be traveled to). |
| `H` | `poe_shrine` | `global/biomes/general/tiles/poe_shrine.ts` | Layer 2 · **Solid** | **Local Shrine** (`26` total) placed strictly inside each multi-floor dungeon's safe **`B1F` floor-entry buffer** (`5`) and dedicated **`16×12` pre-boss Shrine buffers** (`21` across all 5 multi-floor Dungeons/Descents and all 4 Bog Mini-Dungeons; scrubbed from all hostile Bog gatehouses, `B2F+` entry buffers, Spoke Keeps, and boss arenas); auto-kindled by Poe companion once inside. |
| `A` | `aether_waystation`| `global/biomes/general/tiles/aether_waystation.ts`| Layer 2 · **Solid** | **Æther Waystation** (`doodads_01` campfire/monolith; attunes Area fast-travel & restores Frame/Armor on `[A]`; resting at Bog Campfire `0,0` a 2nd time spawns The Poe). |
| `Q` | `colossal_waygate`| `global/biomes/general/tiles/colossal_waygate.ts` | Layer 2 · **Solid** | **Colossal Waygate / Dungeon Conduit** (attunes Region/World signature fast-travel or multi-floor dungeon floor/depth transit on `[A]`). |
| `1` | `hidden_switch_1` | `global/biomes/general/tiles/hidden_switch.ts` | Layer 2 · Walkable | Secret exploration floor/wall switch #1 (`[A]` to toggle). |
| `2` | `hidden_switch_2` | `global/biomes/general/tiles/hidden_switch.ts` | Layer 2 · Walkable | Secret exploration floor/wall switch #2 (`[A]` to toggle). |
| `3` | `hidden_switch_3` | `global/biomes/general/tiles/hidden_switch.ts` | Layer 2 · Walkable | Secret exploration floor/wall switch #3 (`[A]` to toggle). |
| `!` | `toggle_switch` | `global/biomes/general/tiles/hidden_switch.ts` | Layer 2 · Walkable | Room mechanism / desync lock lever (`[A]` to toggle). |
| `^` | `avalon_pedestal` | `global/biomes/general/tiles/avalon_pedestal.ts` | Layer 2 · **Solid** | **Sunken Avalon Pedestal** on the center island of `2,1` (*Lady of the Lake Arena*, reached via `5,0 → 4F dng_undercroft`); offering Bedivere's 3 Relics on `[A]` awakens **The Lady of the Lake**. |

#### Table 2: Conserved Role-Based Enemy & NPC Spawn Characters (`database/enemies/belldor/`)
| Char | Default Enemy Type ID | Entry File | Faction | Conserved Role & Contextual Override Rules |
| :---: | :--- | :--- | :--- | :--- |
| `E` | `bog_crawler` | `enemies/belldor/bog_crawler.ts` | `hostile` | **Generic Hostile Enemy** (defaults to `bog_crawler`). |
| `W` | `bog_wurm` | `enemies/belldor/bog_wurm.ts` | `hostile` | **Bog Wurm (Standard Wetland Ambush Mob)** — submerged bio-machine mire serpent anchored inside corrosive water basins (`~`) across `M00 The Bog` and mini-dungeons; overridden on `W` in boss sanctums/crypts to spawn `bog_wurm_queen` or `bog_wurm_hivelord`. |
| *(Override `W`)* | `bog_wurm_queen` | `enemies/belldor/bog_wurm_queen.ts` | `hostile` | **Bog Wurm Queen (Reliquary / Crypt / Mire Mini-Boss)** — armoured brood-matriarch presiding over the Sunken Reliquary (`-1,2`), Cathedral Crypts (`B1F–B6F`), Sunken Brood Mire Nest (`8,42`), Bog Shrine (`4,6`), and Aether Fog mini-boss pockets; executes Phase-2 `acid_barrage` combos and `brood_call` summons. |
| *(Override `W`)* | `bog_wurm_hivelord` | `enemies/belldor/bog_wurm_hivelord.ts` | `hostile` | **Bog Wurm Hivelord (Albion Prison Apex Boss)** — colossal deep-hive leviathan commanding **Albion Prison B2F (`prison_f2_r4`, Node `k`)** south of Border Town (`4,0`, gated by East Ravine `first_orc_party_cleared`); wields velocity-led `acid_barrage`, `abyssal_slam`, and Phase-2 `brood_call` escalations. |
| `p` | `bog_poe` | `enemies/belldor/bog_poe.ts` | `poe` | **Floating Lantern Spirit (The Poe)** — dynamically spawned beside the pilot upon resting at the Bog Campfire (`0,0`, Node `n`) for a 2nd time (`bog_campfire_rest_count >= 2`); uppercase `P` remains `pylon_pillar`. |
| `K` | `camelot_knight` | `enemies/belldor/camelot_knight.ts` | `camelot` | **Camelot Knight (Standard Knight Encounter)** — every non-boss knight encounter across Border Town (`4,0`, `4,2`), Undercroft, Crypts, Albion Prison, Spoke Capitals, and Aether Fog spawns `camelot_knight`. Named Grail Knights are restricted exclusively to their three Bog relic sanctums below. |
| `o` | `orc_warrior` | `enemies/belldor/orc_warrior.ts` | `orc` | **Heavy Raider / Brawler** (frontline Orc boarding-axe & shield raider, including `1,0` East Ravine War Chief and `2,-2` Mire Chieftain Gorgath; pairs with `s`). |
| `s` | `orc_scout` | `enemies/belldor/orc_scout.ts` | `orc` | **Ranged Scout / Skirmisher** (ranged Orc boltcaster skirmisher; pairs with `o`). |
| `N` | `town_npc` | `enemies/belldor/town_npc.ts` | `npc` | **Settlement NPC / Citizen & Stationed Cyclopean Dwarf Vendors** (Border Town Survivors and the 4 `64×16` 4-frame `@ 1.5 FPS` stationed Cyclopean Vendors in `cyclopse_vendor_sprites.ts`: `cyclopse_vendor_custom`, `cyclopse_vendor_crafting`, `cyclopse_vendor_magitech`, and `cyclopse_vendor_legendary` co-located inside The Forge at `4,0` & `6,-1`). |
| *(Boss Only `K`)* | `percival_knight` | `enemies/belldor/percival_knight.ts` | `camelot` | **Sir Percival (Phalanx Guardian — Boss Only)** — restricted strictly to his authored boss sanctum in Sunken Reliquary (`-1,2`, Node `c`, east of Bedivere's Camp `1,-1`). |
| *(Boss Only `K`)* | `tristan_knight` | `enemies/belldor/tristan_knight.ts` | `camelot` | **Sir Tristan (Dawnblade Duelist — Boss Only)** — restricted strictly to his authored boss sanctum in Drowned Chapel (`1,2`, Node `d`, west spur off `0,-1`). |
| *(Boss Only `K`)* | `bors_knight` | `enemies/belldor/bors_knight.ts` | `camelot` | **Sir Bors (Siege Bulwark — Boss Only)** — restricted strictly to his authored boss sanctum in Sunken Watchtower (`2,-2`, Node `e`, NW of Bedivere's Camp `1,-1`). |
| *(Event)*| `lady_of_the_lake`| `enemies/belldor/lady_of_the_lake.ts`| `hostile` | Awakened via `awakenLadyOfTheLake()` at the Sunken Avalon Pedestal (`^`) in the `40×30` Lady of the Lake Arena (`2,1`, reached South from the B4F pre-boss Shrine buffer `und_f4_buf` of the **4-Floor Cathedral Undercroft** `dng_undercroft`, entered freely West from `5,0` Cathedral Main Floor) when offering Bedivere's 3 branch-boss relics (`bedivere_relic_chalice` from `-1,2`, `bedivere_relic_spur` from `1,2`, `bedivere_relic_dew` from `2,-2`). |

> **Canonical Enemy Equipment, Tactical Combat AI, Boss Intelligence & One-Time Boss Drops (`database/enemies/belldor/enemyLoadouts.ts`, `systems/enemyTacticalAI.ts`, `systems/entitySystem.ts`, `systems/combat/energyShieldLogic.ts`)**: Every Belldor enemy archetype and boss above is registered in `BELLDOR_ENEMY_EQUIPMENT_LOADOUTS` with an explicit `EnemyEquipmentLoadout` (`mainWeaponId`, `sideWeaponId`, `auxWeaponId`, `installedComponentIds`, `hardwareIds`, `socketedGemIds`, `activeCodexId`, `activeFeatIds`, and optional `blueprintDropId`). At spawn (`applyEnemyLoadoutAtSpawn`), enemies inherit their loadout's primary weapon damage type, Class III physical shield guard value, and Class II Aux shield pool with unified `noDamageRechargeDelaySec` (`10.0s` base standby rule); in combat (`evaluateEnemyTacticalDecision` in `enemyTacticalAI.ts` and `resolveEnemyLoadoutCombatProfile` in `damageSystem.ts` & `projectileSystem.ts`), they read live player actions (block, parry, charge, dash, bow draw, stealth, shield break, stagger) and execute faction-authentic, telegraphed weapon/feat maneuvers (`guard_break_slam`, `shield_charge`, `aux_volley`, `avalanche_surge`, `corona_pulse`, `counter_lunge`, `radiant_cleave`, `execution_lunge`, `arcane_blink_burst`, `arcane_lance`, `flank_ambush`, `mire_surge`, `corrosive_spit`, `acid_barrage`, `abyssal_slam`, `brood_call`, `feint_step`, `suppression_burst`). All bosses (`percival_knight`, `tristan_knight`, `bors_knight`, `lady_of_the_lake`, `bog_wurm_queen`, `bog_wurm_hivelord`) scale above normal mobs in stats, speed, vision, velocity-led aim, parry-bait counter-reads, and **Phase-2 combo escalations (`<= 55%` HP)** while preserving readable windup tells (`>= 0.52s`). All bosses respawn on Campfire Rest and player death, while unique **boss drops** (relics, blueprints, guaranteed boss equipment, gemstones, Grail Fragments, Sovereign Seals, keys, and `Knight's Oath`) are gated by permanent one-time claim flags (`boss_drop_claimed:*`, `bog_relic_boss_*`, `lady_of_the_lake_defeated`, `seal_*`) so repeat kills award Scrap + XP only while still unsealing active mini-dungeon exit gates.

---

### 2D. Startup World Registry Audit (`database/world/worldAudit.ts`)
Immediately after `database/world/index.ts` finishes scanning `./**/*.ts`, it invokes `auditWorldRegistries(...)` from `database/world/worldAudit.ts` and exports the diagnostic array `WORLD_AUDIT_ISSUES: string[]` (also surfaced in `getMasterAsciiCharacterRegistry().collisions` alongside `TILE_CHAR_COLLISIONS` and `ENEMY_SPAWN_COLLISIONS`):
- **Duplicate Detection**: Flags duplicate IDs or coordinates across `RegionDefinition`, `AreaWikiDefinition`, `MapDefinition`, `RoomDefinition` (`local` coord, `local` ID, `global` ID), `BiomeDefinition`, `TileDefinition`, `WaygateNode`, `WaystationNode`, and `globalRoomSlots`.
- **Cross-Reference Verification**: Verifies that every referenced `regionId`, `areaId`, `mapId`, `biomeId`, `tileId`, `globalRoomId`, and room coordinate across `U00_UNIVERSE_CATALOG`, `REGION_REGISTRY`, `AREA_REGISTRY`, `MAP_REGISTRY`, `LOCAL_ROOM_REGISTRY`, `GLOBAL_ROOM_REGISTRY`, and `BIOME_REGISTRY` resolves to a registered definition without silent fallback.
- **Additive & Removable**: Wired at a single call site in `database/world/index.ts`; deleting `worldAudit.ts` and its single call in `database/world/index.ts` leaves all runtime registries untouched.

---

## 3. Inertia & Stability Physics System (`docs/INERTIA_SYSTEM.md`)

Project Orion uses a **weight-vs-weight classical mechanics Inertia & Stability model** (`src/cartridges/orion/systems/inertiaSystem.ts`) instead of a static poise pool:
- **Weight (`m`) & Directional Charge (`μ`)**: Controls physical displacement (`Δv = J / m_eff`, where `m_eff = m_defender × (1 + μ_defender)` and `μ` only applies when moving into the incoming hit).
- **Stability (`S`)**: Derived from frame weight + armor + leg stabilizers + feats; controls the shrug-off deadband (`k1·S`) and hit recovery speed (`Δv_eff / (k2·S)`).
- **Melee vs. Ranged Impulse (`J`)**: Melee impulse combines attack weight + attacker body weight × `μ_attacker` × commitment factor; Ranged impulse is strictly `projectile_weight × projectile_speed` (independent of shooter weight).
- **Ranged Recoil (`§7`)**: Uses the exact same impulse equation (`Δv_recoil = J_recoil / m_shooter_frame`) with deadband `k1·S`, so heavier and more stable frames suffer less movement restriction while firing heavy weapons.
- **No HUD Clutter by Default**: Inertia and Stability numbers are never shown on the default HUD; full physics telemetry is available in the `MECH STATUS` Satchel tab, and live HUD readouts only appear when the **Inertial Gyro-Telemetry Array** equipment mod is installed in Sensory B (configured in `ARMORY`) or when **Developer Mode** (`devModeEnabled`) is enabled.

---

## 4. Controls Remapping, Graphics Settings & Responsive Virtual Gamepad

### 4A. Isolated In-Game Control Remapping & Live Key Badges (`src/engine/input/`)
- **Menu vs. In-Game Isolation (`keyboardMapper.ts` & `inputBindingsStore.ts`)**: Custom keyboard and physical controller bindings (`localStorage` key `orion_control_bindings_v1`) apply strictly to **in-game gameplay actions** (`up`, `down`, `left`, `right`, `a`, `b`, `x`, `y`, `l`, `r`, `start`, `select`). Universal menu navigation (`UniversalMenuNavigator.ts`) always uses fixed menu keys (`Arrow` / `WASD`, `Enter`, `Escape`, `Q`/`E`, `Tab`) so remapping in-game controls can never lock the player out of menus.
- **Release-Gated Capture Modal (`OrionSettingsPanel.tsx`)**: Interactive key and controller button capture sessions set `isInputCaptureActive() = true`, flush held input states (`keyboardMapper.releaseAll()`, `gamepadStore.resetAll()`), preview the detected physical key or W3C button while held, and commit the binding only on key/button release (`keyup` / button release) so the captured input never leaks into the active menu.
- **Live Key & Prompt Display Synchronization**: All HUD skill slots (`HudSkillDeck.tsx`, `renderHudAndFogTells.ts`), defense bar quick-triggers (`HudDefenseBars.tsx`), world interaction prompts (`formatPromptControlLabels`), Virtual Gamepad buttons (`VirtualGamepad.tsx`, `ActionButtons.tsx`, `DPad.tsx`, `SystemButtons.tsx`), and How-To guides (`shellStateMachine.ts`, `KnightGameMenu.tsx`) subscribe to `inputBindingsStore` and display the active primary key badge (`getActionPrimaryKeyBadge`) and live physical key press pop-up (`gamepadStore.activeKeyLabels`).

### 4B. Responsive Landscape-Split Virtual Gamepad (`src/components/gamepad/`)
- **Layout Modes (`VirtualGamepadLayoutMode`)**: Stored in `inputBindingsStore` (`virtualPadLayout: 'auto' | 'bottom' | 'hidden'`) and toggled via the header bar or `OrionSettingsPanel`:
  - **`auto` (Split Wide in Landscape)**: Automatically splits the Virtual Gamepad into left (`L` shoulder, D-Pad, `SELECT`) and right (`R` shoulder, `X`/`Y`/`A`/`B` diamond, `START`) side docks flanking the 10:9 game screen whenever the viewport is in landscape (`width > height && width >= 640px`) on both PC and mobile, maximizing vertical screen height. Falls back to the bottom deck in portrait viewports.
  - **`bottom` (Classic Bottom Deck)**: Docks the unified handheld controller deck below the screen viewport.
  - **`hidden` (Hide Pad)**: Hides the on-screen virtual gamepad for dedicated keyboard or physical controller play while keeping the top bar quick-toggle accessible.

### 4C. Real-Time Graphics, Retro-Modern React HUD & Developer Mode Store (`systems/graphicsSettingsStore.ts`)
- **Persistent Settings (`orion_graphics_settings_v2`)**: `OrionSettingsPanel.tsx` (`GRAPHICS` & `AUDIO & HUD` tabs) and `effectsRenderer.ts` synchronize real-time visual presets (`low`, `medium`, `high`, `retro`, `custom`), dynamic raycast lighting & darkness depth, additive radial bloom, biome weather/miasma particle density, water reflections, 1px tactical sprite outlines, CRT scanlines, screen shake scale, HUD style (`hudResolution`), and Developer Mode (`devModeEnabled`).
- **Modernized Retro React HUD, Transparent Pickup Toasts & Codex Live Enemy Models (`ui/OrionHud.tsx`, `systems/stateStore.ts`, `systems/render/entityRenderer.ts`, `ui/satchel/SatchelCanvases.tsx`)**: Both HUD style modes (`hires` -> **Full Tactical Retro**, `pixel` -> **Compact Retro**) render crisp, high-DPI retro-styled React HUD panels (`OrionHud.tsx`, `HudDefenseBars.tsx`, `HudSkillDeck.tsx`) over the `160 × 144` pixel canvas. Transparent-background HUD pickup toasts (`state.pickupToasts`, `bg-transparent` with crisp 1px outlined typography) fire strictly on **first-time item/equipment/relic/blueprint discoveries** and **every gemstone pickup** (`enqueuePickupToast` / `tickPickupToasts`). In the Satchel **CODEX → Bestiary**, `CodexEntryArtCanvas` invokes `drawEnemyModelPreview` from `entityRenderer.ts` to draw each enemy's live 2.5D in-game model (sprite sheet, `def.render25D`, and `drawEnemyEquipmentMounts25D`) across both list rows and the Detail Inspector.
- **Inspect-Driven Object Descriptions, 35% Lootable Bonus, Campfire-Asset Blue Return Fires & Post-Defeat Boss Loot (`systems/world/tutorialSystem.ts`, `systems/world/bossFlameSystem.ts`, `systems/world/bossFlameQueries.ts`, `systems/render/entityRenderer.ts`, `systems/render/effectsRenderer.ts`)**: World object context menus omit upfront descriptive subtitles and surface descriptions cleanly inside an in-menu `Inspect` view. Inspecting an unopened lootable container (`chest`, `cache`, or fallen `scout`) once marks `state.inspectedLootables[targetKey] = true` and grants a **35% chance (`INSPECT_LOOTABLE_BONUS_CHANCE`)** via `rollInspectedLootableBonusItem` to award `1` extra contextual item when opened. Defeating any boss and its arena hostiles across all 27 boss arenas or Deep-Fog Dungeons—on **both first-time and repeat kills**—ignites a centered **blue Return-to-Entrance campfire** (`spawnBossReturnFlame` → `state.bossReturnFlames`) rendered using the exact Campfire sprite (`DOODAD_CELLS.CAMPFIRE_UNLIT` + soot ring) topped with animated blue flame (`#0284c7` / `#38bdf8` / `#bae6fd`) and blue-tinted dynamic Campfire lighting (`effectsRenderer.ts`), allowing `[A] RETURN TO ENTRANCE` to warp outside the entrance doorway. All boss-arena Reliquaries (`V`) and Caches (`C`) sit right beside the centered fire and stay concealed (`isBossArenaLootHidden`: invisible, walkable, unprompted, omitted from the mini-map) until the blue fire ignites, appearing beside the fire upon defeat (or visibly opened if already looted on an earlier run).
- **Developer Mode (`devModeEnabled`, Hotkey `[F3]` / `` [`] ``)**: Off by default so player-facing UI presents clean lore names (`formatOrionLoreLabel`) and segmented gauge bars with zero coordinate metadata on the gameplay HUD. When toggled on via `OrionSettingsPanel`, `OrionGameMenu`, `OrionSatchel`, or the `[F3]` / Backquote `` [`] `` shortcut, all engine testing telemetry is revealed: floating viewport `FULLSCREEN`/`PAD` controls, lantern & Poe status (`LANTERN LIT`, `☀5`, `POE LANTERN +1.0`), Æther Fog depth/loot gauges & 5-node topology diagnostics, set-path/off-path status (`SET PATH · SAFE`, `OFF-PATH · DIST`), numerical Shield/Armor/Frame/Heat/Enemy HP readouts, raw map/item/weapon/hardware/feat file IDs & internal prefixes (`M00`, `M01`, `u00`), and room/chunk/world coordinates (`[rx,ry]`, `CHK(x,y)`).

### 4D. Three-Tier Map Architecture, First-Campfire Level Unlock & In-World Cyclopean Vendor Modals
- **Progressive Local Mini-Map & Persistent Lit Lantern Pins (`[SELECT] -> MAP`, `ui/satchel/LocalMiniMapCanvas.tsx`, `systems/world/dungeonProgressSystem.ts`)**: The Satchel `MAP` tab renders a tile-accurate progressive local mini-map drawn from rooms and `10×10`-tile chunks visited by the pilot (`exploredTiles`), dynamically sizing per-floor dungeon strides for mixed **`16×12` buffer**, **`24×18` combat**, and **`28×24` boss** chambers, plus permanent pins that reveal the **entire location** (`resolveLanternLocationBounds` / `stampLanternLocationExplored` / `stitchLitLanternLocationsIntoExpanseGrid` — the full Bog Expanse room placement or full discrete room) for every lit Wayfarer Lantern stored in `state.litLanternPins` (surviving Campfire rests, death resets, and Æther Fog regeneration). Dungeon cartography distinguishes **Fixed-Depth Dungeons** (`dng_undercroft` at `5,0`, `dng_looping` at `4,2`, `dng_albion_prison` at `4,0`) from **Escalating Descents** (`dng_linear` at `9,-1`, `dng_roundhouse` at `8,1`), each accessible strictly from its own respective entrance.
- **Campfire Hearth Menu, First-Campfire Free Leveling (`Lv 1–20`) & Cyclopean Vendor Modals (`ui/OrionHud.tsx`, `ui/hud/OrionVendorModal.tsx`, `ui/satchel/PlanetMapModalView.tsx`)**:
  - Discovering or interacting with an **Æther Waystation (`A`, Campfire)** for the first time sets `flags.first_campfire_found = true`, unlocking **feat-driven character leveling from Level 1 to Level 20**—Character Level directly equals active socketed Feats (`1–20`), while Gemstone discipline investment unlocks Feat Tiers `I–V`.
  - Interacting with an **Æther Waystation (`A`, Campfire)** opens the Campfire Hearth context menu providing **Rest at Campfire** and **Planet Map** (`worldMapModalMode = 'campfire'`), which displays the planetary region/area atlas and allows fast travel between attuned Waystations on the current world.
  - Interacting with any of the four in-world **Cyclopean Dwarf Vendors** (`[A]`) opens `OrionVendorModal.tsx` (`state.activeVendorModal`), providing Custom Outfitter requisitioning (`cyclopse_vendor_custom`), Master Crafter in-place weapon customization, component forge-to-inventory/reuse, and Action Mod slot mounting (`cyclopse_vendor_crafting`, covered by `npm test` via `scripts/test-master-crafter.mjs`), Magitech Artificer requisitioning & the **`10:1` Gemstone Transmutation Crucible** (`cyclopse_vendor_magitech`), and Relic Forgemaster companion binding (`cyclopse_vendor_legendary`).
  - Interacting with a **Colossal Waygate (`Q`)** opens the **Æther Map** (`worldMapModalMode = 'waygate'`), displaying the 20-world `u00` cosmic orb for inter-world and regional teleportation.
- **Campfire Rest, Isolated Per-Dungeon Progress, Starting-Shrine Extraction, No Floor Healing & Death Reset Lifecycle (`systems/world/tutorialSystem.ts`, `systems/world/worldTransitions.ts`, `systems/world/dungeonProgressSystem.ts`, `systems/world/chunkStreamingSystem.ts`, `systems/world/shrineSystem.ts`)**: Selecting **Rest at Campfire** initiates a `1.6s` fade-to-black / full-black hold / fade-in sequence (`startCampfireRestSequence`, `updateCampfireRestSequence`, `drawCampfireRestFadeOverlay`) that restores all Three Defense Layers, vents Reactor Heat, respawns all enemies and bosses across the world, preserves `litLanternPins`, and evaluates `CAMPFIRE_REST_STORY_HOOKS` (including spawning **The Poe** upon the 2nd rest at the Bog Campfire `0,0`). Multi-floor dungeons and descents are tracked independently in `state.dungeonProgress[dungeonId]` (`mode: 'dungeon' | 'descent'`); selecting **`Extract to Surface`** at a floor conduit returns the pilot to that dungeon's safe **`B1F` entry-buffer starting shrine** while preserving current floor progress until rest or re-entry (boss-defeat blue return flames still warp outside the dungeon entrance). Entering a dungeon, moving between floors, or extracting via conduit **never restores HP, armor, shields, energy, heat, ammo, or cooldowns** (healing occurs strictly at Campfires or on respawn). **Fixed-Depth Dungeons** (`dng_undercroft`, `dng_looping`, `dng_albion_prison`) remain at Depth 1 and mark `completed: true` on final boss defeat, while **Escalating Descents** (`dng_linear`, `dng_roundhouse`) unlock `Depth + 1` at higher difficulty independently after clearing the current Depth. On player death (`rebootAtSpawnAnchor`), if an area-local Shrine (`H`) is active, the pilot chooses between respawning safely inside the doorway at the **Local Shrine** or returning to the **Last Campfire**; `resetNonPermanentSwitchesOnDeath` and `resetAllDungeonsOnDeath` reset non-permanent switches and each dungeon independently while preserving major world gates (`isPermanentWorldGateKey`), `litLanternPins`, unlocked Descent depths, and opened treasure chests (`lootedCaches`).

### 4E. Unified 4-Tier `9px`–`13px` UI Typography & Clean HUD Surface (`ui/`)
- **Strict 4-Tier Pixel-Aligned Font Scale**: All React overlay files under `src/cartridges/orion/ui/` enforce a bounded `9px`–`13px` typography hierarchy with zero sub-`9px` micro-text and zero oversized display classes:
  - **Tier 1 (`text-[9px]`)**: Caption, badge, keycap, and compact telemetry floor.
  - **Tier 2 (`text-[10px]`)**: Standard body copy, button labels, and list row descriptions.
  - **Tier 3 (`text-[11px]`)**: Emphasized labels and interactive text `<input>` fields (Callsign, Pilot Name, Codex Search).
  - **Tier 4 (`text-[12px]`–`text-[13px]`)**: Section titles and modal header ceiling.
- **Transparent Pickup Toasts Only (`OrionHud.tsx`, `stateStore.ts`)**: Generic floating toast banners remain omitted from the live gameplay HUD, while a crisp, transparent-background (`bg-transparent`, zero box/card/pill) pickup readout renders beneath `HudDefenseBars` strictly for first-time item/weapon/blueprint/relic discoveries (`NEW ITEM: ...`) and every gemstone pickup (`+N <GEM>`). Contextual `[A]` prompts, Inspect context menus, dialogue modals, and the compact Spell & Tactical State Helper Bar carry all other feedback.
- **Player Stealth Silhouette, Explicit Stealth Triggers & HUD Spell State Helpers (`spriteAtlasCache.ts`, `playerSpriteSystem.ts`, `entityRenderer.ts`, `HudSkillDeck.tsx`)**:
  - **Explicit Stealth Trigger Policy**: Stealth never triggers accidentally from generic dashes or non-stealth nodes (`0.15 Inertia Management` does not grant stealth). Concealment is entered strictly via explicit cloak utility skills (`VX Smoke Dispersal System`) and dedicated Rogue stealth feats (`0.4 Shadow Step` `1.5s` on dash, `4.V1 Angel of Death` `3.5s` on kill/stagger break, and `MD-6.5C Quantum Assassin` `2.0s` on kill, while `4.X1 Shadow Sanctuary` extends active concealment by `+2.0s` up to `6.0s` when dashing while already concealed).
  - **Stealth Silhouette (`'stealth:<hex>'`)**: When `darkMatterShadowCloakTimer > 0` or `darkMatterShadowStepTimer > 0`, `getOutlinedSpriteCanvas` renders the player mech and equipped weapons with a bold 8-neighbor opaque perimeter outline (`#c084fc` violet for Dark Matter cloak, `#38bdf8` cyan for Phase/Aether stealth) over a `36%` translucent sprite interior, accompanied by a pulsed ground phase-ring, overhead stealth timer gauge, `-75%` enemy sight detection radius (`enemyHelpers.ts`), and a `0.65s` ambush strike window on attack break.
  - **Title Screen Build Version & Cartridge Manifest Parity (`constants.ts`, `orionCartridge.ts`, `HudTitleModal.tsx`, `OrionGameMenu.tsx`, `OrionPatchNotesPanel.tsx`)**: A single canonical semantic version (`ORION_BUILD_VERSION = '2.2.4'`) and formatted label (`ORION_BUILD_LABEL = 'v2.2.4'`) in `constants.ts` drive `Cartridge.version`, the top-left Title Screen build stamp directly beneath `ORION_LOGO_BASE64`, the Title/Pause Patch Notes headings, and the Patch Notes footer. Automated regression verification (`npm test`) runs all 6 Orion suites (`test-native-equipment-interactions.mjs`, `test-martial-codices-v220.mjs`, `test-master-crafter.mjs`, `test-bestiary-telemetry-saves.mjs`, `test-border-town.mjs`, and `test-belldor-outskirts.mjs`).
- **Skill Bar Spell & Tactical State Helper Bar (`HudSkillDeck.tsx`, `HudDefenseBars.tsx`)**: Directly above the 5-slot skill deck, a compact `text-[9px]` tactical state strip displays up to 8 active buffs, stances/toggles (`[B] ARTILLERY`, `[B] DAMPEN`, `[B] OUTRIGGER`, `[Y] GUARD`, `[L] AUX`), stealth timers (`CLOAK`, `PHASE`), Class II shield states (`ESHD WAIT`, `ESHD CHG`, `ESHD CD`), energy bus alerts (`0E TRIP`, `NET -X.X E/s`), auras (`SLIPSTREAM`, `ECHO`, `RIFT`, `WARD`), and debuffs/hazards (`BOG ACID`, `OVERHEAT`, `DOWNED`, `STAGGER`, `RECOIL`) with live countdowns or stack indicators.
