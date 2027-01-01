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
| `[ORION-ANCHOR: PROG-FEAT-SYNERGY]` | `src/cartridges/orion/database/progression/index.ts` | `doesPilotMeetFeatEquipmentRequirement()` classless hardware and canonical functional weapon name verifier (with zero weight/load-bracket gates on `MD-1.1..MD-6.5C`, `S-01..S-19B`, and `G-01..G-18`) for the `v2.2.0` 5-Tier Martial Spine & Historical Grandmaster Codices catalog (`152` Socketable Nodes + `S-19` / `S-19B` Legendary Overrides). |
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
│   ├── EQUIPMENT_AND_FEATS.md    # 139 registered weapons (72 Custom + 9 Field Legacy + 50 Magitech + 2 Bedivere Heirloom Uniques + 6 Legendary across 8 Classes), 65 bespoke weapon components (33 Crafted + 32 Looted), 99 hardware items (including 11 Core Reactors + 15 parallel 0G Reactor Sub-Systems), 15 Action Mods, 41 ITEM_REGISTRY items & v2.2.0 Master Feats & Martial Codices (152 socketable nodes + S-19/S-19B)
│   └── INERTIA_SYSTEM.md         # Inertia v0.2 physics, stability & live enemy inertia profile specification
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
│   │   ├── atlas_codex_chronicles.ts # World, region, zone & landmark chronicle prose for Satchel CODEX
│   │   ├── worldAudit.ts         # Startup world registry duplicate & cross-reference verifier (`WORLD_AUDIT_ISSUES`)
│   │   ├── global/               # Shared tile defaults, Volumetric Stair Prefab catalog & general biome tile folders
│   │   │   ├── templates.ts      # Canonical DEFAULT_BIOME_TILE_TYPES & DEFAULT_BIOME_ENEMY_SPAWN_TYPES
│   │   │   ├── volumetricStairPrefabs.ts # 21-piece Volumetric Stair Prefab catalog (`Ex. 1–3` Bog ridges & `T1–T5` mini-dungeon/crypt stair chambers) + room/corridor assembly & BFS door connectivity verifier
│   │   │   └── biomes/general/tiles/ # 30 tile, prop & atlas modules (`volumetric_stair.ts`, `prop_pack_atlas.ts` 16-sprite world-prop pack, `aether_event.ts`, `forge_anvil.ts`, `dungeon_ladder.ts`, `small_lantern.ts`, `town_torch.ts`, `pressure_plate.ts`, `bog_tileset_atlas.ts`, `doodads_atlas.ts`)
│   │   └── overworld/            # Self-Contained Authored Overworld Hierarchies (<world>/<region>/<area>/map_<sector>.ts)
│   │       ├── topology.ts       # Co-located Set-Path routes (KEY_NODE_ROUTES), Unified 62x50 Bog placements & corridor chunk aggregator
│   │       ├── aether_drift/     # Inter-world Aether Sea Expanse & procedural Aether Fog zones (shattered_wilds, drift_corridor)
│   │       ├── belldor/          # 1. Belldor (Camelot) — Arthurian, canon (outskirts/the_bog [dungeonRoomTemplates.ts, map_bog_mini_dungeons.ts, 6F/4F/2F map_sunken_crypt_dungeon.ts], camelot_heartland/{border_town [grouped under region_belldor_outskirts: map_cathedral.ts, 4F map_undercroft_dungeon.ts, 2F map_albion_prison.ts], camelot_interior})
│   │       └── tyrranus/         # 2. Tyrranus (Greek/Roman, non-canon · frontier/marble_gatehead)
│   ├── enemies/                  # [ORION-ANCHOR: ENEMY-GLOB-REGISTRY] 16 base enemy/boss/NPC archetypes (incl. dedicated `bedivere_knight`) + `bestiaryCatalog.ts` + `belldor/` (`bedivere_knight.ts`, `bedivereSpriteSheet.ts` 16-frame `dirAnimBase64Map`, `camelot_knight.ts`, `camelot_duelist_knight.ts`, `camelot_siege_knight.ts`, boss sprite sheets & `enemyLoadouts.ts`)
│   ├── items/                    # Consumables, 9 Gemstones, Currency & Quest Relics
│   ├── equipment/                # Slot-organized Weapons, Hardware, Frame Plating, Reactors & Utilities
│   ├── characters/               # 6 Classless Starting Loadout Kit profiles (Bastion, Fortress, Dawnforge, etc.)
│   └── progression/              # [ORION-ANCHOR: PROG-FEAT-SYNERGY] v2.2.0 5-Tier Martial Spine (Trees 0–5, MD-1.1..MD-6.5C, S-01..S-19B, G-01..G-18), Native Equipment Interactions, Dual-Wield Evaluation & Equipment Weight Gating
│       ├── index.ts              # Canonical feats, weapon/armor weight requirement gates, gemstone economy, Rule P-11 atomic replacement, and progression helpers
│       ├── canonical_feats.ts    # Canonical Trees 0–5 (91 nodes) & Domain I/II catalog aggregations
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
│   │   ├── energyShieldLogic.ts  # Class II Energy Shield Redux shared logic (Reactor-coupled absorption ratios, Break CDs, 0E power-trip/reboot & player/enemy parity)
│   │   ├── martialCodexCombatHooks.ts # v2.2.0 live combat multipliers & post-hit/parry procs for MD-1.1..MD-6.5C, MD-2.4 Gyro-Torque & G-01..G-18 Grandmaster Capstones
│   │   ├── projectileSystem.ts   # Projectile spawning, description-matched shapes (`bolt < pulse < wave`, `beam`, `arc`), homing & ray/crescent hits
│   │   ├── skillBehaviors.ts     # Enacted tactical skill movement, displacement (hook/bypass/shove), thrown/returning & lobbed mechanics
│   │   ├── skillExecution.ts     # [ORION-ANCHOR: COMBAT-ACTION-PAYLOAD] 5-action execution, 2H side-holstering & Back Launcher (`auxActive`) ownership
│   │   └── weaponDisplayFormatters.ts # Pure weapon identity/grip/damage/aux formatters, mod & gem indicator summaries, abbreviated New Game kit names & `[B]` action labels
│   ├── render/                   # Modular Render Subsystem
│   │   ├── spriteAtlasCache.ts   # Base64 image decoding, 1px outline baking, `'stealth:<hex>'` 8-neighbor bold perimeter outline + 36% translucent interior pass & directional transforms
│   │   ├── worldRenderer.ts      # [ORION-ANCHOR: RENDER-CLUSTER-BAKE] 3x3 cluster auto-tiler, reflections & shadows
│   │   ├── enemyEquipmentRenderer.ts # 2.5D enemy weapon & shield hardpoint overlays (including calibrated 24x24 boss-variant Knight mounts)
│   │   ├── entityRenderer.ts     # Depth-sorted 2.5D entities, props, coin/sprite/orb ground pickups, boss-defeat Blue Return Campfires (`DOODAD_CELLS.CAMPFIRE_UNLIT` + animated blue flame), live Codex enemy preview helper (`drawEnemyModelPreview`), tactical windup tell rings, enemy guard arcs & Class II shield bars, player mech rendering & stealth contour
│   │   └── effectsRenderer.ts    # [ORION-ANCHOR: RENDER-POST-PROCESS] Blade trails, description-matched projectile/beam/arc rendering, weather, Waygate & Æther Event light blooms, blue-tinted boss-flame Campfire lighting & dynamic lighting
│   ├── world/                    # Modular World Subsystem
│   │   ├── bossFlameQueries.ts   # Pure, zero-world-import viewport/proximity & boss-loot concealment helpers (`BOSS_ARENA_ROOM_COORDS`, `resolveBossArenaFlameKeyAtTile`, `isBossArenaLootHidden`, `getVisibleBossReturnFlames`, `findNearbyBossReturnFlame`)
│   │   ├── bossFlameSystem.ts    # Boss-defeat centered blue Return-to-Entrance campfires (`state.bossReturnFlames`) across all 28 boss arenas (incl. `bedivere_instance` at `(16,18)`) & Deep-Fog Dungeons (first & repeat kills), warping outside the entrance doorway
│   │   ├── chunkStreamingSystem.ts # Seamless 62×50-chunk (620×450-tile, 66-room) Belldor Outskirts Bog Expanse streaming, Open Interior Wilds vs. Wilds→Fog outer perimeter, walled mini-dungeon stamping, flush Row-0 Bog opening sequence (`-3,0`↔`1,-1`↔`0,0`), Bedivere `@`/`K→L` tile sync, full lantern-location mini-map stitching & full campfire enemy respawn
│   │   ├── dungeonProgressSystem.ts # Isolated per-dungeon state (`state.dungeonProgress`), Fixed-Depth Dungeons vs. Escalating Descents, full-location mini-map Lantern/Campfire reveal (`resolveLanternLocationBounds`, `stampLanternLocationExplored`), and stale-pin auto-pruning (`isValidWayfarerLanternTile`, `pruneStaleLanternPins`)
│   │   ├── roomLoader.ts         # [ORION-ANCHOR: WORLD-COMPOSER-INIT] & [ORION-ANCHOR: WORLD-KEY-ROUTES]
│   │   ├── shrineSystem.ts       # Local Shrine ('H') auto-kindling by Poe companion & safe inside-door area-scoped respawn lifecycle
│   │   ├── worldPersistence.ts   # Persistent caches, contextual loot pools & Cathedral Door evaluator
│   │   ├── worldTransitions.ts   # [ORION-ANCHOR: AETHER-FOG-TOPOLOGY] & [ORION-ANCHOR: WAYSTATION-WAYGATE-TRAVEL]
│   │   ├── tutorialSystem.ts     # Desync walls, 2nd-rest Bog Campfire Poe spawn, Inspect-driven descriptions + per-lootable 35% +1 bonus (`rollInspectedLootableBonusItem`), Forge Anvil interaction, environmental hazards, raids, bosses & world interactions
│   │   └── worldInit.ts          # Idempotent boot-time atlas registration & biome cluster baking (`initializeWorldAtlases()`), keeping `database/world/index.ts` free of `systems/` TDZ cycles
│   ├── stateStore.ts             # Shared live state/room store, inventory consolidation & transparent HUD pickup toast queue (`enqueuePickupToast`, `tickPickupToasts`)
│   ├── combatSystem.ts           # Combat orchestrator (`updateCombat`) & barrel re-export
│   ├── enemyHelpers.ts           # Corner-safe BFS grid pathfinding, Border Town raid targeting & sight detection helpers
│   ├── enemyTacticalAI.ts        # Deterministic lore/equipment/feat/player-action tactical AI engine for all Belldor enemies & bosses
│   ├── vendorEconomySystem.ts    # Vendor pricing, Bedivere's Ring surcharge, Master Crafter recipes & gemstone transmutation economy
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
    ├── OrionSaveImportConflictModal.tsx # Save-slot import collision resolver modal for `.save`/`.json` pilot payloads
    ├── OrionSatchel.tsx          # Consolidated 5-tab Tactical Menu (STATUS, LOADOUT [Slots/Armory/Inventory], FEATS [v2.2.0 Connected Tier I–V Tree with Left Category Rail, Pilot Skills & Active Codex views, Docked Inspector Sheet & Paired/Unpaired/Dual-Wield badges], MAP [Local Mini-Map], CODEX)
    ├── hud/                      # Modular HUD subcomponents (`HudTitleModal` with `titleMenuAssets.ts` letterboxed 690x294 art, top-left `ORION_BUILD_LABEL` [v2.2.6] below logo, Patch Notes view & `.save`/`.json` import/export; `NewGameKitSummary` abbreviated kit grid & live Build Summary; `HudDefenseBars` with live Custom weapon names & ESHD Standby WAIT/CHG/CD telemetry; `HudSkillDeck` with Spell & Tactical State Helper Bar; `OrionVendorModal` for the 4 stationed Cyclopean Dwarf Vendors & unified 4-tab Forge Anvil menu + pinned `VendorEquippedSlotBar` & full-width `VendorLoadoutItemRow` ledger with inline `PWR`/`WT` deltas across Buy and Sell equipment tabs; `CampfireGemExchangeModal`; persistent `hudFlipped` top-to-bottom layout inversion via Settings & Pause Menu)
    ├── satchel/                  # Modular Satchel subcomponents (LocalMiniMapCanvas, PlanetMapModalView, AetherCosmosCanvas, SatchelCanvases [drawFunctionalWeaponShape, WeaponShapeIconCanvas, CodexEntryArtCanvas with live 2.5D enemy models], SatchelWorldTab, SatchelStatusTab, SatchelLoadoutTab, LoadoutWeaponIndicators [mod boxes, gem sprite sockets, canonical vendor PWR], EquippedSwapSummary [3-line swap comparison strip], SatchelArmoryTab [portable field maintenance rig + Dev Craft Bypass], SatchelFeatsTab, featGraphModel, FeatTierTreeView, FeatSubViews, SatchelCodexTab)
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

Every character in an authored Room `grid` (dynamic dimensions ranging from `10×9` base fog chunks and `16×12` safe buffers to `20×15` halls, `24×18` combat chambers, `24×24` Dropsite, `20×30`/`25×30` Mire Clearing, `29×20`/`35×14..16` East Ravine, `28×24` boss arenas, and `40×30` town/arena hubs) resolves through two passes:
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
| `/` | `volumetric_stair` | `global/biomes/general/tiles/volumetric_stair.ts` | Layer 0 · Walkable | **Volumetric Stair** (`isStair: true`); auto-resolves via `resolveVolumetricStairTileSlice` to existing 4-way `bog_tileset` stair slices (stone `14_11/15_10/15_11/15_12` on `;`/`:`, overworld `14_14/15_13/15_14/15_15` on `.`/`,`) with forgiving diagonal corner-sliding (`moveEntityWithStairSlide`) across sawtooth `#` edges. Powers the 21-piece `volumetricStairPrefabs.ts` catalog (`Ex. 1–3` & `T1–T5`) and the `volumetric_stair` dungeon room variant. |
| `#` | `pylon_wall` | `global/biomes/general/tiles/pylon_wall.ts` | Layer 1 · **Solid** | Terrain-matched perimeter/interior wall (Tree Canopy on grass/dirt, Ruins Stone on `:`, Dark Stone on `;`). |
| `P` | `pylon_pillar` | `global/biomes/general/tiles/pylon_pillar.ts` | Layer 2 · **Solid** | 2.5D depth-sorted single pillar / tree trunk (`blocksHeight: 2`). |
| `_` | `chasm` | `global/biomes/general/tiles/chasm.ts` | Layer 0 · Pitfall | Open pitfall/sinkhole (`isChasm: true`); player must Jump `[A]` or Booster Dash `[B]` across. Falling deals `20%` Max Frame Integrity damage and recovers the pilot at the nearest dry landing (`lastSafeLandingPos` / BFS fallback via `findNearestSafeLandingPx`, triggering defeat only if Integrity reaches `0`). |
| `%` | `desync_wall` | `global/biomes/general/tiles/desync_wall.ts` | Layer 1 · **Dynamic** | Temporal barrier that phases between solid and passable every `biome.tileRules.desyncPeriodSec`. **Special Override (`1,-1` & `bedivere_instance`)**: Always passable (`isPhaseBarrierSolid === false`); renders as a Bog tree/pillar (`P`) and occludes vision/LOS (`isTileOpaqueToLight` / `isTileBlockingSight`) until The Poe accompanies the pilot, then dissolves visually into walkable floor (`.`) with clear sightlines (`isBediverePoeVeilTile` / `isBediverePoeVeilActive`). |
| `D` | `drop_pod` | `global/biomes/general/tiles/drop_pod.ts` | Layer 2 · **Solid** | Drop-Pod Spawn Anchor (Training Sandbox `-4,0` & drop-pod prop) & initial repair/attunement point. |
| `S` | `fallen_scout` | `global/biomes/general/tiles/fallen_scout.ts` | Layer 2 · **Solid** | Bedivere's Corpse (`0,0`, Campsite); hidden (invisible, non-solid, omitted from mini-map) until Campsite chest `V` is opened (`flags.bedivere_campsite_vault_opened`), then reveals for lore inspect and `"loot corpse?"` → `bedivere_ring`. |
| `C` | `cache` | `global/biomes/general/tiles/cache.ts` | Layer 2 · **Dynamic** | Lootable Supply Cache (`room.cache` rewards on `[A]`; supports `suppressBonusDrops: true` to award strictly explicit Scrap + items with zero bonus gems, gear, or inspect extras—used across Mire Clearing `bog_orc_mc1..mc3`); inside boss arenas, positioned beside the centered blue return campfire and hidden (invisible, non-solid, unprompted, omitted from mini-map) until the boss falls (`isBossArenaLootHidden`). |
| `V` | `chest` | `global/biomes/general/tiles/chest.ts` | Layer 2 · **Dynamic** | Interactive Treasure Chest / Reliquary (`doodads_01` sprite; rewards gemstones & equipment on `[A]`); inside boss arenas, positioned beside the centered blue return campfire and hidden until the boss falls, showing opened beside the fire if previously looted. |
| `G` | `rusted_gate` | `global/biomes/general/tiles/rusted_gate.ts` | Layer 1 · **Dynamic** | Locked perimeter gate; opens with `rusted_gate_key` or switch trigger. |
| `M` | `cathedral_door`| `global/biomes/general/tiles/cathedral_door.ts`| Layer 1 · **Dynamic** | Three-Way Cathedral Dungeon Entrance (opens via Key, 3 Grail Fragments, or 3 Hidden Switches). |
| `L` | `poe_lantern` | `global/biomes/general/tiles/poe_lantern.ts` | Layer 2 · **Solid** | Decoupled Layer 2 Wayfarer Lantern place-marker placed outside 3 Bog Mini-Dungeon exterior vestibules (`-1,1`, `0,2`, `bog_bors_d1` — East Ravine consolidates its sole lantern inside `bog_orc_p2` Stone Mire with `suppressVestibuleLantern: true` on `bog_orc_d1`) and overworld landmarks (manually lit with Poe companion, remains lit forever, permanently pins and reveals the **entire lantern location** on the Local Mini-Map via `state.litLanternPins` + `stampLanternLocationExplored`, auto-prunes legacy non-`'L'` pins via `pruneStaleLanternPins` / `isValidWayfarerLanternTile`, and supports **non-resting two-way beacon transit**: return to your last Campfire from any lit Lantern via `returnToLastCampfireViaLantern`, or warp to any lit Lantern from the **Lit Wayfarer Lanterns** section of the Campfire **Planet Map** travel menu via `travelToLitLanternFromCampfire` without healing or resetting enemies). |
| `T` | `town_torch` | `global/biomes/general/tiles/town_torch.ts` | Layer 2 · **Solid** | **Town Torch** (`prop_torch_lighted` / `prop_torch_extinguished` from `prop_pack_atlas.ts`); burns with a warm amber flame in calm settlement areas and snuffs out with rising smoke during pre-raid warnings (`60s` auto / `5s` manual), active raids, or Æther Fog intrusion (purely atmospheric, projectile pass-through — never a Wayfarer Lantern). |
| `l` | `small_lantern` | `global/biomes/general/tiles/small_lantern.ts` | Layer 2 · **Solid** | **Small Dungeon Lantern** (`prop_small_lantern`); compact warm lighting fixture for dungeons and mini-dungeons (projectile pass-through), visually distinct from interactive Poe Lantern Anchors (`L`). |
| `H` | `poe_shrine` | `global/biomes/general/tiles/poe_shrine.ts` | Layer 2 · **Solid** | **Local Shrine** (`26` total) placed strictly inside each multi-floor dungeon's safe **`B1F` floor-entry buffer** (`5`) and dedicated **`16×12` pre-boss Shrine buffers** (`21` across all 5 multi-floor Dungeons/Descents and all 4 Bog Mini-Dungeons; scrubbed from all hostile Bog gatehouses, `B2F+` entry buffers, Spoke Keeps, and boss arenas); auto-kindled by Poe companion once inside. |
| `A` | `aether_waystation`| `global/biomes/general/tiles/aether_waystation.ts`| Layer 2 · **Solid** | **Æther Waystation** (`doodads_01` campfire/monolith; attunes Area fast-travel & restores Frame/Armor on `[A]`, permanently pins and reveals its **entire Campfire location** as an amber Campfire marker on the Local Mini-Map via `state.litCampfirePins` + `recordLitCampfirePin` once lit, and opens the **Planet Map** travel menu covering both Kindled Campfires and Lit Wayfarer Lanterns; resting at Bog Campfire `0,0` a 2nd time spawns The Poe). |
| `Q` | `colossal_waygate`| `global/biomes/general/tiles/colossal_waygate.ts` | Layer 2 · **Solid** | **Colossal Waygate / Dungeon Conduit** (attunes Region/World signature fast-travel on `[A]`; surface dungeon entrances (`4,2`, `9,-1`, `8,1`) and B1F/final-floor portals render as **Æther Events**, while interior multi-floor transitions render as **Dungeon Ladders**). |
| `@` | `aether_event` | `global/biomes/general/tiles/aether_event.ts` | Layer 2 · **Solid** | **Æther Event** (`prop_aether_event`); reusable interactive portal/ritual conduit layered with Waygate-matched cyan-violet radial aura, concentric ground ripples, rising Æther wisps, orbiting motes, and dynamic light bloom (`effectsRenderer.ts`). Also renders on `'!'` in `2,1` (*Lady of the Lake* summoning) and surface/B1F/final dungeon `Q` portals (`isAetherEventTileInRoom`). |
| `=` | `dungeon_ladder` | `global/biomes/general/tiles/dungeon_ladder.ts` | Layer 2 · **Solid** | **Dungeon Ladder** (`prop_ladder`); vertical floor ascent/descent prop for multi-floor dungeon transitions (also rendered on interior multi-floor `Q` conduits via `isDungeonLadderConduitInRoom`). |
| `F` | `forge_anvil` | `global/biomes/general/tiles/forge_anvil.ts` | Layer 2 · **Solid** | **Cyclopean Forge Anvil** (`prop_anvil`); interactive smithing station in Border Town (`4,0`) and The Artisan Bailey (`6,-1`) that opens the unified **4-tab Cyclopean Forge menu** (`OrionVendorModal`) on `[A]`. |
| `^` | `pressure_plate` | `global/biomes/general/tiles/pressure_plate.ts` | Layer 1 · Walkable | **Stone Pressure Plate** (`prop_pressure_plate_a` / `prop_pressure_plate_b`); floor-flush dual-state puzzle tile (`isPressurePlatePressed`) staged for future dungeon puzzle mechanics. |
| `1` | `hidden_switch_1` | `global/biomes/general/tiles/hidden_switch.ts` | Layer 2 · Walkable | Secret exploration wall/floor switch #1 (`prop_wall_switch_a` / `prop_wall_switch_b`, `[A]` to toggle). |
| `2` | `hidden_switch_2` | `global/biomes/general/tiles/hidden_switch.ts` | Layer 2 · Walkable | Secret exploration wall/floor switch #2 (`prop_wall_switch_a` / `prop_wall_switch_b`, `[A]` to toggle). |
| `3` | `hidden_switch_3` | `global/biomes/general/tiles/hidden_switch.ts` | Layer 2 · Walkable | Secret exploration wall/floor switch #3 (`prop_wall_switch_a` / `prop_wall_switch_b`, `[A]` to toggle). |
| `!` | `toggle_switch` | `global/biomes/general/tiles/hidden_switch.ts` | Layer 2 · Walkable | Room mechanism / desync lock lever (`[A]` to toggle; renders as the **Æther Event** summoning conduit inside `2,1` *Lady of the Lake Arena*). |

> **World-Prop 16-Sprite Atlas & Ground Pickup Visual Split (`prop_pack_atlas.ts`, `entityRenderer.ts`)**: `registerPropPackAtlases()` registers 16 native `16×16` Base64 sprites covering wall switches (`a`/`b`), floor pressure plates (`a`/`b`), lighted & extinguished town torches, dungeon ladders, the Forge Anvil, small dungeon lanterns, the Æther Event conduit, and six color-coded pickup orbs (`red`, `blue`, `yellow`, `orange`, `green`, `purple`). On the ground, **Scrap (`trade_coin`)** always renders with tiered coin sprites (`SMALL_COIN`, `LARGE_COIN`, `COIN_BAG`), **non-equipment drops** (gemstones, flasks, blueprints, kits, quest relics) keep their bespoke item sprites, and **equipment drops** (`isEquipmentPickup` → `resolvePickupOrbVisual`: weapons, shields, carriers, forged components, action mods) render as **tier-coded orbs**: **Green** (Standard customizable weapons/shields/carriers), **Orange** (Mastercrafted/forged hardware components & action mods), **Blue** (Magitech Purist relics, Casters & Advanced Energy Shields), **Purple** *(Radiant)* (Unique-tier equipment & high-tier artifacts), **Yellow** *(Radiant)* (Legendary relics), and **Red** *(Radiant)* (Blood-attuned, Cursed, or Abyss-forged gear such as *Balmung*).

#### Table 2: Conserved Role-Based Enemy & NPC Spawn Characters (`database/enemies/belldor/` — `16` Base Archetypes + Named Bestiary Variants)
| Char | Default Enemy Type ID | Entry File | Faction | Conserved Role & Contextual Override Rules |
| :---: | :--- | :--- | :--- | :--- |
| `E` | `bog_crawler` | `enemies/belldor/bog_crawler.ts` | `hostile` | **Generic Hostile Enemy** (defaults to `bog_crawler`). |
| `W` | `bog_wurm` | `enemies/belldor/bog_wurm.ts` | `hostile` | **Bog Wurm (Standard Wetland Ambush Mob)** — submerged bio-machine mire serpent anchored inside corrosive water basins (`~`) across `M00 The Bog` and mini-dungeons; overridden on `W` in boss sanctums/crypts to spawn `bog_wurm_queen` or `bog_wurm_hivelord`. |
| *(Override `W`)* | `bog_wurm_queen` | `enemies/belldor/bog_wurm_queen.ts` | `hostile` | **Bog Wurm Queen (Reliquary / Crypt / Mire Mini-Boss)** — armoured brood-matriarch presiding over the Sunken Reliquary (`-1,2`), Cathedral Crypts (`B1F–B6F`), Sunken Brood Mire Nest (`8,42`), Bog Shrine (`4,6`), and Aether Fog mini-boss pockets; executes Phase-2 `acid_barrage` combos and `brood_call` summons. |
| *(Override `W`)* | `bog_wurm_hivelord` | `enemies/belldor/bog_wurm_hivelord.ts` | `hostile` | **Bog Wurm Hivelord (Albion Prison Apex Boss)** — colossal deep-hive leviathan commanding **Albion Prison B2F (`prison_f2_r4`, Node `k`)** south of Border Town (`4,0`, gated by East Ravine `first_orc_party_cleared`); wields velocity-led `acid_barrage`, `abyssal_slam`, and Phase-2 `brood_call` escalations. |
| `p` | `bog_poe` | `enemies/belldor/bog_poe.ts` | `poe` | **Floating Lantern Spirit (The Poe)** — dynamically spawned beside the pilot upon resting at the Bog Campfire (`0,0`, Node `n`) for a 2nd time (`bog_campfire_rest_count >= 2`); uppercase `P` remains `pylon_pillar`. |
| `K` | `camelot_knight` | `enemies/belldor/camelot_knight.ts` | `camelot` | **Camelot Phalanx Knight (`24×24` Percival Line — Default `K`)** — scaled-down elite phalanx knight wielding custom variants of Sir Percival's Magitech kit (*Pike*, *Scutum*, *Corona*; `percivalSpriteSheet.ts` `24×24` config + `enemyEquipmentRenderer.ts` mounts) with signature shield-wall/phalanx maneuvers and **no Phase-2 enrage**. Anchors Percival's Sunken Reliquary mini-dungeon (`bog_perc_*`), Border Town garrisons (`4,0`, `4,2`), and mixed squads. |
| *(Override `K`)* | `camelot_duelist_knight` | `enemies/belldor/camelot_duelist_knight.ts` | `camelot` | **Camelot Duelist Knight (`24×24` Tristan Line)** — scaled-down elite duelist knight wielding custom variants of Sir Tristan's Magitech kit (*Bastard Sword*, *Buckler*; `tristanSpriteSheet.ts` `24×24` config) with signature counter-lunge/radiant-cleave maneuvers and **no Phase-2 enrage**. Guards Tristan's Drowned Chapel mini-dungeon (`bog_tris_*`) and deploys in mixed squads across Undercroft, Crypts, Albion Prison, Cathedral, Spoke Capitals, Waygate Depths, and Æther Fog. |
| *(Override `K`)* | `camelot_siege_knight` | `enemies/belldor/camelot_siege_knight.ts` | `camelot` | **Camelot Siege Knight (`24×24` Bors Line)** — scaled-down elite bulwark knight wielding custom variants of Sir Bors's Magitech kit (*Bastard Sword*, *Tower Shield*, *Ward Mote*; `borsSpriteSheet.ts` `24×24` config) with signature guard-break slam/shield-charge maneuvers and **no Phase-2 enrage**. Guards Bors's Sunken Watchtower mini-dungeon (`bog_bors_*`) and deploys in mixed squads across Undercroft, Crypts, Albion Prison, Cathedral, Spoke Capitals, Waygate Depths, and Æther Fog. |
| `o` | `orc_warrior` | `enemies/belldor/orc_warrior.ts` | `orc` | **Heavy Raider / Brawler** (frontline Orc boarding-axe & shield raider, including `1,0` East Ravine War Chief and `2,-2` Mire Chieftain Gorgath; pairs with `s`). |
| `s` | `orc_scout` | `enemies/belldor/orc_scout.ts` | `orc` | **Ranged Scout / Skirmisher** (ranged Orc boltcaster skirmisher; pairs with `o`). |
| `N` | `town_npc` | `enemies/belldor/town_npc.ts` | `npc` | **Settlement NPC / Citizen & Stationed Cyclopean Dwarf Vendors** (Border Town Survivors and the 4 `64×16` 4-frame `@ 1.5 FPS` stationed Cyclopean Vendors in `cyclopse_vendor_sprites.ts`: `cyclopse_vendor_custom`, `cyclopse_vendor_crafting`, `cyclopse_vendor_magitech`, and `cyclopse_vendor_legendary` co-located inside The Forge at `4,0` & `6,-1` beside the Forge Anvil `F`). |
| *(Boss Only `K`)* | `bedivere_knight` | `enemies/belldor/bedivere_knight.ts` | `camelot` | **Sir Bedivere (Camelot Cataphract — Boss Only)** — animated 16-frame (`4` facings × `neutral` + `3` walk frames via `dirAnimBase64Map` in `bedivereSpriteSheet.ts`) silver-cyan two-bar boss (`2 × 200 = 400` Frame HP everywhere) wielding *HL-310 Sarissa Pike* (`hl310_sarissa_pike`), *Knightly Heater Shield* (`heater_shield`, upgraded to *TI-400 Aegis Scutum* `ti400_aegis_scutum` on Hard Lv 25), and *TI-350 Radiant Corona* (`ti350_radiant_corona`). Bar 1 (`1H` + Shield via `MD-2.4`, `1.25×` tempo) transitions immediately into Phase 2 on Bar 1 depletion—casting aside his physical shield (`-10/-18 WT`), switching to `2H` Sarissa Pike at `1.40×` tempo with charge-and-knockdown chains (`μ > 0`), and activating `3.A1`–`3.A3` Over-Torque Heat (`+22%` tempo / `+18%` dmg, `30%` DR vent) + `MD-6.3A Radiant Cleave` + `2.V1 Unfaltering` on Hard Lv 25. Triggered manually via overworld `1,-1` `@` (`"investigate aether event? (Boss Warning)."`)—converting `K` at `(16,20)` to Wayfarer Lantern `L` upon first defeat—and fought repeatably across 4 tiers (`discover` Lv 15 / 15 feats, `norm` Lv 20 / 20 feats, `hard` Lv 25 / 25 feats, `hell` `2×` Lv 20) inside isolated `bedivere_instance`. *(Campsite `0,0` supply cache `C` remains unchanged: Bedivere's Sword, Bolt Caster, Bedivere's Heater, and `1×` Demantoid Flask.)* |
| *(Boss Only `K`)* | `percival_knight` | `enemies/belldor/percival_knight.ts` | `camelot` | **Sir Percival (Phalanx Guardian — Boss Only)** — restricted strictly to his authored boss sanctum in Sunken Reliquary (`-1,2`, Node `c`, east of Upper Corridor Junction `bog_upper_junction`). |
| *(Boss Only `K`)* | `tristan_knight` | `enemies/belldor/tristan_knight.ts` | `camelot` | **Sir Tristan (Dawnblade Duelist — Boss Only)** — restricted strictly to his authored boss sanctum in Drowned Chapel (`1,2`, Node `d`, west spur off `bog_bell_tower`). |
| *(Boss Only `K`)* | `bors_knight` | `enemies/belldor/bors_knight.ts` | `camelot` | **Sir Bors (Siege Bulwark — Boss Only)** — restricted strictly to his authored boss sanctum in Sunken Watchtower (`2,-2`, Node `e`, north of Upper Corridor). |
| *(Event)*| `lady_of_the_lake`| `enemies/belldor/lady_of_the_lake.ts`| `hostile` | Awakened via `awakenLadyOfTheLake()` at the **Æther Event summoning conduit** (`'!'` in `2,1`, rendered via `aether_event.ts`) in the `40×30` Lady of the Lake Arena (`2,1`, reached South from the B4F pre-boss Shrine buffer `und_f4_buf` of the **4-Floor Cathedral Undercroft** `dng_undercroft`, entered freely West from `5,0` Cathedral Main Floor) when offering Bedivere's 3 branch-boss relics (`bedivere_relic_chalice` from `-1,2`, `bedivere_relic_spur` from `1,2`, `bedivere_relic_dew` from `2,-2`). |

> **Canonical Enemy Equipment, Tactical Combat AI, Knight Combat Hardening & One-Time Boss Drops (`database/enemies/belldor/enemyLoadouts.ts`, `systems/enemyTacticalAI.ts`, `systems/entitySystem.ts`, `systems/combat/energyShieldLogic.ts`, `scripts/test-knight-combat.mjs`)**: Every Belldor enemy archetype and boss above is registered in `BELLDOR_ENEMY_EQUIPMENT_LOADOUTS` with an explicit `EnemyEquipmentLoadout` (`mainWeaponId`, `sideWeaponId`, `auxWeaponId`, `installedComponentIds`, `hardwareIds`, `socketedGemIds`, `activeCodexId`, `activeFeatIds`, and optional `blueprintDropId`). At spawn (`applyEnemyLoadoutAtSpawn`), enemies inherit their loadout's primary weapon damage type, Class III physical shield guard value, and Class II Aux shield Redux profile (`absorptionRatio`, `cooldownDuration`, `rebootEnergyRatio`, `breakShockwaveDamage`, and Reactor `energy` / `maxEnergy`); in combat (`evaluateEnemyTacticalDecision` in `enemyTacticalAI.ts` and `resolveEnemyLoadoutCombatProfile` in `damageSystem.ts` & `projectileSystem.ts`), they read live player actions (block, parry, charge, dash, bow draw, stealth, shield break, stagger) and execute faction-authentic, telegraphed weapon/feat maneuvers (`guard_break_slam`, `shield_charge`, `aux_volley`, `avalanche_surge`, `corona_pulse`, `counter_lunge`, `radiant_cleave`, `execution_lunge`, `arcane_blink_burst`, `arcane_lance`, `flank_ambush`, `mire_surge`, `corrosive_spit`, `acid_barrage`, `abyssal_slam`, `brood_call`, `feint_step`, `suppression_burst`, `sarissa_thrust`, `sarissa_charge`, `shield_bash_strike`, `counter_brace`, `vigil_cleave`). All 7 Camelot Knight archetypes (`camelot_knight`, `camelot_duelist_knight`, `camelot_siege_knight`, `bedivere_knight`, `percival_knight`, `tristan_knight`, `bors_knight`) and their signature maneuvers are strictly hardened against non-finite/negative Canvas2D geometry, `NaN` physics/aim vectors, and mid-maneuver defeat/respawn transitions (verified under strict canvas assertions in `scripts/test-knight-combat.mjs`). All bosses (`bedivere_knight`, `percival_knight`, `tristan_knight`, `bors_knight`, `lady_of_the_lake`, `bog_wurm_queen`, `bog_wurm_hivelord`) scale above normal mobs in stats, speed, vision, velocity-led aim, parry-bait counter-reads, and Phase-2 escalations (**true 2-bar `200 + 200` HP transition with shield drop** on `bedivere_knight`; **`<= 55%` HP** combo escalations on the remaining bosses) while preserving readable windup tells (`>= 0.50s`–`0.52s`). All bosses respawn on Campfire Rest and player death, while unique **boss drops** (relics, blueprints, guaranteed boss equipment, gemstones, Grail Fragments, Sovereign Seals, and keys) are gated by permanent one-time claim flags (`boss_drop_claimed:*`, `bog_relic_boss_*`, `lady_of_the_lake_defeated`, `seal_*`) so repeat kills award Scrap + XP only while still unsealing active mini-dungeon exit gates.

---

### 2D. Startup World Registry Audit (`database/world/worldAudit.ts`)
Immediately after `database/world/index.ts` finishes scanning `./**/*.ts`, it invokes `auditWorldRegistries(...)` from `database/world/worldAudit.ts` and exports the diagnostic array `WORLD_AUDIT_ISSUES: string[]` (also surfaced in `getMasterAsciiCharacterRegistry().collisions` alongside `TILE_CHAR_COLLISIONS` and `ENEMY_SPAWN_COLLISIONS`):
- **Duplicate Detection**: Flags duplicate IDs or coordinates across `RegionDefinition`, `AreaWikiDefinition`, `MapDefinition`, `RoomDefinition` (`local` coord, `local` ID, `global` ID), `BiomeDefinition`, `TileDefinition`, `WaygateNode`, `WaystationNode`, and `globalRoomSlots`.
- **Cross-Reference Verification**: Verifies that every referenced `regionId`, `areaId`, `mapId`, `biomeId`, `tileId`, `globalRoomId`, and room coordinate across `U00_UNIVERSE_CATALOG`, `REGION_REGISTRY`, `AREA_REGISTRY`, `MAP_REGISTRY`, `LOCAL_ROOM_REGISTRY`, `GLOBAL_ROOM_REGISTRY`, and `BIOME_REGISTRY` resolves to a registered definition without silent fallback.
- **Additive & Removable**: Wired at a single call site in `database/world/index.ts`; deleting `worldAudit.ts` and its single call in `database/world/index.ts` leaves all runtime registries untouched.

---

### 2E. Belldor Outskirts Room-Scale Node Graph & Spec Tables (`128` Outskirts Authored Rooms · `181` Total Repo Rooms)

All of **Belldor → Outskirts** (`M00 The Bog`, `Border Town`, `Cathedral Complex`, its three fixed-depth multi-floor dungeons, and the isolated `bedivere_instance` arena) comprises **`128` authored rooms** (`LOCAL_ROOM_BY_ID_REGISTRY`): **`66` rooms** across the three Bog maps (`map_bog_drop_zone`: `36` incl. `-4,0` & `bedivere_instance`, `map_deep_bog_maze`: `29`, `map_bog_chunked_expanse`: `1`), **`3` surface rooms** (`map_border_town_market`: `1` at `4,0`; `map_border_town_cathedral`: `2` at `5,0` & `4,2`), and **`59` multi-floor dungeon/sanctum rooms** (`map_cathedral_undercroft`: `16` = `15` interior rooms + `2,1` Arena, `map_bog_sunken_crypts`: `33`, and `map_albion_prison`: `10`). Across the full repository (`13` maps total), there are **`181` authored rooms** including `map_belldor_spoke_capitals` (`4`), `map_camelot_waygate_depths` (`6`), `map_bog_linear_spire` (`20`), `map_bog_roundhouse_catacombs` (`22`), and `map_tyrranus_gatehead` (`1`).

#### Macro Outskirts Hub & Dungeon Interconnection Graph

```text
                      ┌───────────────────────────────────────────────┐
                      │         NORTHERN KEEP [2,-2 · Sir Bors]       │
                      └───────────────────────▲───────────────────────┘
                                              │ (6-room complex)
  ┌─────────────────────┐    ┌────────────────┴──────────────────┐    ┌──────────────────────┐
  │ NW DROWNED CHAPEL   │◄──►│  UPPER CORRIDOR [Bell Tower,      │◄──►│ UPPER CORRIDOR JCT   │
  │ [1,2 · Sir Tristan] │    │  bog_bors_p1..p4, Supply Camp]    │    │ [bog_upper_junction] │
  └──────────▲──────────┘    └────────────────▲──────────────────┘    └──────────┬───────────┘
             │ (3,-2)                         │ (Supply Trail)                   ├─► N: [2,-1]
             │                                │                                  └─► S: [0,-1] ─► Far-East Reliquary [-1,2 · Sir Percival]
  ┌──────────┴──────────┐    ┌────────────────┴──────────────────┐                    └─► S: [0,-2 · L]
  │ CATHEDRAL COURTYARD │◄──►│   DROPSITE CLEARING [-3,0 · 24×24]│◄══(flush)══►┌──────────────────────────┐◄══(flush)══►┌───────────────────────────┐
  │ [2,2 · W to 5,0]    │    │   (Shoreline Spawn 12,12)         │             │ BEDIVERE CLEARING [1,-1] │             │ CAMPSITE [0,0 · 24×19]    │
  └──────────▲──────────┘    └────────────────┬──────────────────┘             │ (35×24 · @ / K→L · %Poe) │             │ (Enclosed N/E/S · A,C,V,S)│
             │                                │ (Bog Lane)                     └──────────┬───────────────┘             └───────────────────────────┘
  ┌──────────┴──────────┐    ┌────────────────▼──────────────────┐                        ▼ (@ post-defeat conduit · 4 tiers)
  │ CATHEDRAL MAIN [5,0]│    │ OLD CATHEDRAL PATH [3,2 · L]     │             ┌──────────────────────────┐
  │  ├─ W: 4F Undercroft│    │  (24×20 · flush S · lCl cache)    │             │ BEDIVERE INSTANCE        │
  │  │     └─► Lady[2,1]│    └────────────────┬──────────────────┘             │ [bedivere_instance·35×24]│
  │  └─ S: Graveyard    │    ┌────────────────▼──────────────────┐             │ (Isolated · @ · A(b) · V)│
  │        [4,2 · Q]    │    │ GATE APPROACH [3,0 · 35×27]       │             └──────────────────────────┘
  │         └─►6F Crypts│    │  ├─ E: Forward Raid Camp [35×23]  │
  └──────────┬──────────┘    │  │       │                │       │
             │ (E to 4,0)    │  │   Overlook ◄───────────┘       │
             │               │  │       ▼                        │
             │               │  │ EAST RAVINE [p1..p4] → MC →1,0 │
             ▼               ▼  │                                │
  ┌─────────────────────────────┴───────────────────────────┐
  │ BORDER TOWN [4,0 · 40×30 · Campfire A · Forge F]        │◄── S (Rusted Gate G)
  │  ├─ S (gated by 1,0): 2F Albion Prison [prison_f1..f2]  │
  │  └─ E (gated): Waygate Sanctum [6,0 · Albion Heartland] │
  └─────────────────────────────────────────────────────────┘
```

#### Bog Wing 1: Central Opening Sequence (`-3,0` → `1,-1` → `0,0`), Bog Lane & Upper Corridor Spine (`17` Unified Rooms + `1` Isolated Instance)

```text
                                                                     [2,-1] Reed Hollow
                                                                            │
  [bog_bell_tower] ◄── [bog_bors_p3] ◄── [bog_bors_p2] ◄── [bog_bors_p1] ◄─┼─► [bog_upper_junction]
   (W→Chapel p1)         (N→Keep p4)           │                                      │
                                               ▼                                      ▼
                                     [bog_supply_camp] (L,C)                [0,-1] Overgrown Ruin
                                               │                               (E→Reliquary -2,0)
  [3,-2] Fen Watch-Bridge                      │                                      │
   (W→Chapel p4)                               ▼                                      ▼
         │                 ┌───────► [-3,0] DROPSITE (24×24) ◄══flush══► [1,-1] BEDIVERE (35×24) ◄══flush══► [0,0] CAMPSITE (24×19)
         ▼                 │            (Spawn 12,12)                     (@ / K→L · % Poe veil)              (Enclosed N/E/S · A,C,V,S)
  [2,2] Courtyard (L) ─────┘                     │                                 │ (@ 4-tier portal)
   (W→Cathedral 5,0)                             │                                 ▼
                                                 ▼                        [bedivere_instance] (35×24 · isolated)
                                        [3,2] Old Cathedral Path
                                         (24×20 · L, lCl)
                                                 │
                                                 ▼
      [0,1] Mud Pocket ◄─ [3,0] Gate Approach (35×27) ◄══flush══► [bog_raid_camp] (35×23) ◄──► [bog_overlook]
       └─S─► [1,1]         (C×2, o, s×2, ___, G)                   (o×7, s×9, l×2, C, ___)       │
                                 │                                           │                   │
                                 ▼                                           └─────────┬─────────┘
                        Border Town [4,0]                                              ▼
                                                                              [bog_orc_p1] (Wing 4)
                                                                              [0,-2] Lantern Clearing (L)
                                                                               (N→0,-1; dead-end S spur)
```

| Coord | Title | Size | Chunk Block (`cx,cy · w×h`) | Type | Key Tiles | Cardinal Links |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `-3,0` | Dropsite Clearing | `24×24` | `(27,25) 3×3` | Open (Flush E) | — | `N:bog_supply_camp` `S:3,2` `E:1,-1` `W:2,2` |
| `1,-1` | Bedivere's Clearing | `35×24` | `(30,25) 4×3` | Open (Flush W/E) | `@, K→L, %` | `W:-3,0` `E:0,0` (`@` → `bedivere_instance`) |
| `0,0` | Campsite (Bog Campfire) | `24×19` | `(34,25) 3×3` | Enclosed N/E/S (Flush W) | `A, C, V, S` | `W:1,-1` *(enclosed N/E/S)* |
| `bedivere_instance` | Bedivere's Clearing (Aether Echo) | `35×24` | *(Isolated · non-chunked)* | Isolated Instance | `@, K, %, A(blue), V` | *(No routes; entered via `1,-1` `@`, exits via blue flame `A` or `@`)* |
| `bog_upper_junction` | Upper Corridor Junction | `16×12` | `(38,12) 2×2` | Open | — | `N:2,-1` `S:0,-1` `W:bog_bors_p1` |
| `0,-2` | Bog Path Lantern Clearing | `16×12` | `(38,20) 2×2` | Open | `L` | `N:0,-1` |
| `0,-1` | Overgrown Ruin Approach | `16×13` | `(38,16) 2×2` | Open | — | `N:bog_upper_junction` `S:0,-2` `E:-2,0` |
| `2,-1` | Northern Reed Hollow | `16×12` | `(38,8) 2×2` | Open | — | `S:bog_upper_junction` |
| `bog_supply_camp` | Outskirts Supply Camp | `16×12` | `(28,16) 2×2` | Open | `L, C` | `N:bog_bors_p2` `S:-3,0` |
| `bog_bell_tower` | Ruined Bell Tower | `16×12` | `(20,12) 2×2` | Open | `C` | `E:bog_bors_p3` `W:bog_tris_p1` |
| `2,2` | Cathedral Courtyard | `18×13` | `(16,25) 2×2` | Walled | `L` | `N:3,-2` `E:-3,0` `W:5,0` |
| `3,-2` | Fen Watch-Bridge | `16×12` | `(16,21) 2×2` | Open | — | `S:2,2` `W:bog_tris_p4` |
| `3,2` | Old Cathedral Path | `24×20` | `(27,28) 3×3` | Open (Flush N/S) | `L, l, C` | `N:-3,0` `S:3,0` |
| `0,1` | Southern Mud Causeway (West Pocket) | `16×12` | `(23,32) 2×2` | Open | — | `E:3,0` `S:1,1` (corridor) |
| `3,0` | Border Town Gate Approach | `35×27` | `(27,31) 4×3` | Open (Flush N/E) | `Cx2, o, sx2, _, G` | `N:3,2` `S:4,0` `E:bog_raid_camp` `W:0,1` |
| `1,1` | Submerged Causeway (South Pocket) | `16×11` | `(23,36) 2×2` | Open | — | `N:0,1` (corridor) |
| `bog_raid_camp` | Forward Raid Camp | `35×23` | `(31,31) 4×3` | Open (Flush W) | `ox7, sx9, lx2, C, _` | `W:3,0` `E:bog_overlook` `S:bog_orc_p1` |
| `bog_overlook` | Mire Escarpment Overlook | `16×12` | `(38,30) 2×2` | Open | `C` | `W:bog_raid_camp` `S:bog_orc_p1` |

#### Opening Sequence (`-3,0` → `1,-1` → `0,0`) & Isolated `bedivere_instance` Spec *(Consolidated)*

- **Shared `Row 0` Flush Sequence**: `-3,0` **Dropsite (`24×24`)** funnels East into `1,-1` **Bedivere's Clearing (`35×24`)**, continuing flush East into enclosed `0,0` **Campsite (`24×19`)** (`0` `H` Shrine tiles across all four rooms including `bedivere_instance`).
- **`%` Desync Veil Override (`1,-1` & `bedivere_instance`)**: Always passable (`isPhaseBarrierSolid === false`). Without The Poe, renders as `P` and blocks vision/LOS; with The Poe accompanying the pilot, renders as `.` and clears sightlines.
- **Overworld `1,-1` Trigger Flow (`@` at `(16,17)`)**:
  - First visit context prompt: `"investigate aether event? (Boss Warning)."` — replaces `@` with `.` and spawns Sir Bedivere at `K` `(16,20)`.
  - On first defeat: replaces `K` with a permanent **Wayfarer Lantern (`L`)** at `(16,20)` and switches `@` to launching the isolated, non-chunked **`bedivere_instance`** (`state.dungeonProgress['bedivere_instance']`, no `chunkPlacement`, no cardinal `routes`, excluded from `UNIFIED_BOG_ROOM_PLACEMENTS` & `KEY_NODE_ROUTES`).
- **Isolated `bedivere_instance` (`35×24`) 4-Tier Difficulty Matrix** *(true `2 × 200 = 400` Frame HP two-bar Cataphract boss on every tier; Phase 2 drops the physical shield and switches to 2H `HL-310 Sarissa Pike` at `1.40×` tempo)*:
  - **`discover`**: `1×` Lv 15 Bedivere at `(16,20)` — `15` feats (`0/2` Apex), *Knightly Heater Shield*, `225` Armor `DUR`, `115` Shield Pool (`(16,16)` renders as `.`).
  - **`norm`**: `1×` Lv 20 Bedivere at `(16,20)` — `20` feats (`1/2` Apex: `S-12` + `G-12`), *Knightly Heater Shield*, `295` Armor `DUR`, `155` Shield Pool (`(16,16)` renders as `.`).
  - **`hard`**: `1×` Lv 25 Bedivere at `(16,20)` — `25` feats (`2/2` Apex: `G-12` + `2.V1 Unfaltering`), upgraded *TI-400 Aegis Scutum* (`18 WT`) + `4.0 Super-Heavy Frame`, `365` Armor `DUR`, `205` Shield Pool, `3.A1`–`3.A3` Over-Torque Heat engine (`+30%` DR vent), `MD-6.3A Radiant Cleave` (`(16,16)` renders as `.`).
  - **`hell`**: `2×` Lv 20 Bedivere — primary at `(16,20)` + secondary at `(16,16)` (each transitions independently Bar 1 → Bar 2).
- **Instance Conduit, Blue Return Flame & Hidden Reliquary**:
  - Manual exit/restart conduit **`@` at `(26,7)`** extracts back to overworld `1,-1` `(16,17)` or restarts the trial.
  - Defeating all active Bedivere hostiles ignites the centered **blue Return-to-Entrance campfire (`A` at `(16,18)`)** (`[A] RETURN TO ENTRANCE` → overworld `1,-1`) and reveals hidden **Reliquary `V` at `(17,18)`** (invisible, walkable, omitted from mini-map while combat is active; renders open on repeat runs).
  - **One-Time Loot Payload (`boss_drop_claimed:bedivere_instance`)**: `wmod_spear_iron_shod_haft`, `wmod_shield_spiked_boss`, `wmod_shield_forearm_straps`, `wmod_shield_reactive_vent_lattice`, `moonstone`, `titanite`, `demantoid`, `spinel` (repeat kills award Scrap + XP only).
- **Campsite `0,0` (`24×19`) Sequence**: Supply cache **`C`** retains the classic heirloom kit (*Bedivere's Sword*, *Bolt Caster*, *Bedivere's Heater*, `1×` *Demantoid Flask*); lighting Campfire **`A`** unseals vault **`V`** (Bedivere, Bedivere's List, and Bedivere's Note codex entries + `rusted_gate_key`), which reveals fallen corpse **`S`** (`"the long-dead corpse of bedivere."` → Inspect: `"a shrunken, decaying, corroded pile of remains in the faint shape of a man, the only thing seemingly valuable is a signet ring."` → unlocks `"loot corpse?"` for *Bedivere's Signet Ring*).
- *(Reference grids live verbatim in `database/world/overworld/belldor/outskirts/the_bog/map_drop_zone.ts` and `map_deep_maze.ts`; the former standalone `/docs/Project Orion - Bog Sequence & Bedivere Instance Spec.md` duplicate has been folded here and retired.)*

#### Bog Wing 2: Northwest Drowned Chapel (`Sir Tristan`) & Northern Keep (`Sir Bors`) (`22` Rooms)

```text
  NORTHERN KEEP (Sir Bors · 11 Rooms)
  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌────────────────────┐
  │ bog_bors_d4  │◄─►│ bog_bors_d5  │◄─►│ bog_bors_d6  │◄─►│ 2,-2 BOSS ARENA    │
  │ Battlement   │   │ War Hall     │   │ Shrine (H)   │   │ Sir Bors & Gorgath │
  └──────▲───────┘   └──────▲───────┘   └──────▲───────┘   │ (28×24 · V)        │
         │                  │                  │           └────────────────────┘
  ┌──────┴───────┐   ┌──────┴───────┐   ┌──────┴───────┐
  │ bog_bors_p4  │──►│ bog_bors_d1  │◄─►│ bog_bors_d2  │◄─► [bog_bors_d3 (C)]
  │ Outer Rampart│   │ Gatehouse    │   │ Barracks     │        ▲
  └──────▲───────┘   │ (Gx3,L vest) │   └──────────────┘        │ (links up to d6)
         │           └──────────────┘
  [bog_bell_tower] ◄─► [bog_bors_p3] ◄─► [bog_bors_p2] ◄─► [bog_bors_p1] ◄─► [bog_upper_junction]
         │                                     │
         ▼ (W)                                 ▼ (S to Supply Camp)
  NW DROWNED CHAPEL (Sir Tristan · 11 Rooms)
  [bog_tris_p4] ◄─► [bog_tris_p3] ◄─► [bog_tris_p2] ◄─► [bog_tris_p1] ◄─► [bog_bell_tower]
    │ (W:3,-2)
    ▼ (S)
  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
  │ 0,2 Gatehouse│◄─►│ bog_tris_d2  │◄─►│ bog_tris_d3  │
  │ (Gx2,L vest) │   │ Flooded Nave │   │ Sacristy (C) │
  └──────▲───────┘   └──────▲───────┘   └──────▲───────┘
         │                  │                  │           ┌────────────────────┐
  ┌──────┴───────┐   ┌──────┴───────┐   ┌──────┴───────┐   │ 1,2 BOSS ARENA     │
  │ bog_tris_d4  │◄─►│ bog_tris_d5  │◄─►│ bog_tris_d6  │◄─►│ Sir Tristan        │
  │ Baptistery   │   │ Chancel      │   │ Shrine (H)   │   │ (28×24 · V)        │
  └──────────────┘   └──────────────┘   └──────────────┘   └────────────────────┘
```

| Coord | Title | Size | Chunk Block (`cx,cy · w×h`) | Type | Key Tiles | Cardinal Links |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `bog_tris_p1` | Submerged Cloister Road | `16×12` | `(17,12) 2×2` | Open | — | `E:bog_bell_tower` `W:bog_tris_p2` |
| `bog_tris_p2` | Sunken Gargoyle Causeway | `16×12` | `(14,12) 2×2` | Open | — | `E:bog_tris_p1` `W:bog_tris_p3` |
| `bog_tris_p3` | Bell-Mire Pilgrim Steps | `16×12` | `(11,12) 2×2` | Open | — | `E:bog_tris_p2` `W:bog_tris_p4` |
| `bog_tris_p4` | Drowned Narthex Threshold | `16×12` | `(8,12) 2×2` | Open | — | `S:0,2` `E:bog_tris_p3` `W:3,-2` |
| `0,2` | Drowned Chapel Antechamber | `16×12` | `(8,15) 2×2` | Walled | `Gx2, L(vest)` | `N:bog_tris_p4` `S:bog_tris_d4` `E:bog_tris_d2` |
| `bog_tris_d2` | Flooded Nave Colonnade | `16×12` | `(11,15) 2×2` | Walled | — | `S:bog_tris_d5` `E:bog_tris_d3` `W:0,2` |
| `bog_tris_d3` | Sunken Sacristy Vault | `16×12` | `(14,15) 2×2` | Walled | `C` | `S:bog_tris_d6` `W:bog_tris_d2` |
| `bog_tris_d4` | Submerged Baptistery | `16×12` | `(8,18) 2×2` | Walled | — | `N:0,2` `E:bog_tris_d5` |
| `bog_tris_d5` | Broken Chancel Crossing | `16×12` | `(11,18) 2×2` | Walled | — | `N:bog_tris_d2` `E:bog_tris_d6` `W:bog_tris_d4` |
| `bog_tris_d6` | Choir-Stall Shrine Antechamber | `16×12` | `(14,18) 2×2` | Walled | `H` | `N:bog_tris_d3` `E:1,2` `W:bog_tris_d5` |
| `1,2` | Drowned Chapel Boss Arena (Sir Tristan) | `28×24` | `(17,17) 3×3` | Walled | `V` | `W:bog_tris_d6` |
| `bog_bors_p1` | Lantern Mist-Fen Causeway | `16×12` | `(34,12) 2×2` | Open | — | `E:bog_upper_junction` `W:bog_bors_p2` |
| `bog_bors_p2` | Sunken Signal-Cairn | `16×12` | `(28,12) 2×2` | Open | — | `S:bog_supply_camp` `E:bog_bors_p1` `W:bog_bors_p3` |
| `bog_bors_p3` | Mist-Bound Garrison Causeway | `16×12` | `(23,12) 2×2` | Open | — | `N:bog_bors_p4` `E:bog_bors_p2` `W:bog_bell_tower` |
| `bog_bors_p4` | Watchtower Outer Rampart | `16×12` | `(23,8) 2×2` | Open | — | `S:bog_bors_p3` `E:bog_bors_d1` |
| `bog_bors_d1` | Watchtower Outer Gatehouse | `16×12` | `(26,8) 2×2` | Walled | `Gx3, L(vest)` | `N:bog_bors_d4` `E:bog_bors_d2` `W:bog_bors_p4` |
| `bog_bors_d2` | Flooded Armory Barracks | `16×12` | `(29,8) 2×2` | Walled | — | `N:bog_bors_d5` `E:bog_bors_d3` `W:bog_bors_d1` |
| `bog_bors_d3` | Siege Munitions Vault | `16×12` | `(32,8) 2×2` | Walled | `C` | `N:bog_bors_d6` `W:bog_bors_d2` |
| `bog_bors_d4` | Collapsed Battlement Walk | `16×12` | `(26,5) 2×2` | Walled | — | `S:bog_bors_d1` `E:bog_bors_d5` |
| `bog_bors_d5` | Iron-Tarkhan War Hall | `16×12` | `(29,5) 2×2` | Walled | — | `S:bog_bors_d2` `E:bog_bors_d6` `W:bog_bors_d4` |
| `bog_bors_d6` | Watchtower Shrine Antechamber | `16×12` | `(32,5) 2×2` | Walled | `H` | `S:bog_bors_d3` `E:2,-2` `W:bog_bors_d5` |
| `2,-2` | Sunken Watchtower Boss Arena (Sir Bors) | `28×24` | `(35,5) 3×3` | Walled | `V` | `W:bog_bors_d6` |

#### Bog Wing 3: Far-East Sunken Reliquary (`Sir Percival` · `11` Rooms)

```text
  [0,-1 Ruin] ◄─► [-2,0] ◄─► [-1,0] ◄─► [bog_perc_p3] ◄─► [bog_perc_p4]
                                                                │ (S)
                                                                ▼
  ┌──────────────┐     ┌──────────────┐     ┌──────────────────────────────┐
  │ bog_perc_d4  │◄───►│ -2,1 West    │◄───►│ -1,1 Reliquary Antechamber   │
  │ Choir (C)    │     │ Vault        │     │ (Entry Gate · Gx2, L vest)   │
  └──────▲───────┘     └──────▲───────┘     └──────────────▲───────────────┘
         │                    │                            │
  ┌──────┴───────┐     ┌──────┴───────┐     ┌──────────────┴───────────────┐
  │ bog_perc_d5  │◄───►│ bog_perc_d6  │◄───►│ bog_perc_d3                  │
  │ Crypt        │     │ Shrine (H)   │     │ Flooded Ossuary Hall         │
  └──────────────┘     └──────┬───────┘     └──────────────────────────────┘
                              ▼ (S)
                     ┌────────────────────┐
                     │ -1,2 BOSS ARENA    │
                     │ Sir Percival &     │
                     │ Bog Wurm Queen (V) │
                     └────────────────────┘
```

| Coord | Title | Size | Chunk Block (`cx,cy · w×h`) | Type | Key Tiles | Cardinal Links |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `-2,0` | Downed Trees West | `16×12` | `(41,16) 2×2` | Open | — | `E:-1,0` `W:0,-1` |
| `-1,0` | Far Western Mire Trail | `16×12` | `(44,16) 2×2` | Open | — | `E:bog_perc_p3` `W:-2,0` |
| `bog_perc_p3` | Sunken Root-Causeway | `16×12` | `(47,16) 2×2` | Open | — | `E:bog_perc_p4` `W:-1,0` |
| `bog_perc_p4` | Reliquary Causeway Arch | `16×12` | `(51,16) 2×2` | Open | — | `S:-1,1` `W:bog_perc_p3` |
| `-1,1` | Sunken Reliquary Antechamber | `16×12` | `(51,19) 2×2` | Walled | `Gx2, L(vest)` | `N:bog_perc_p4` `S:bog_perc_d3` `W:-2,1` |
| `-2,1` | Sunken Reliquary West Vault | `16×12` | `(48,19) 2×2` | Walled | — | `S:bog_perc_d6` `E:-1,1` `W:bog_perc_d4` |
| `bog_perc_d3` | Flooded Ossuary Hall | `16×12` | `(51,22) 2×2` | Walled | — | `N:-1,1` `W:bog_perc_d6` |
| `bog_perc_d4` | Drowned Choir Gallery | `16×12` | `(45,19) 2×2` | Walled | `C` | `S:bog_perc_d5` `E:-2,1` |
| `bog_perc_d5` | Collapsed Reliquary Crypt | `16×12` | `(45,22) 2×2` | Walled | — | `N:bog_perc_d4` `E:bog_perc_d6` |
| `bog_perc_d6` | Sanctum Culvert Shrine Buffer | `16×12` | `(48,22) 2×2` | Walled | `H` | `N:-2,1` `S:-1,2` `E:bog_perc_d3` `W:bog_perc_d5` |
| `-1,2` | Sunken Reliquary Boss Arena (Sir Percival) | `28×24` | `(48,25) 3×3` | Walled | `V` | `N:bog_perc_d6` |

#### Bog Wing 4: East Ravine → Mire Clearing → Orc Outpost (`1,0`) → Marsh Trail (`16` Rooms)

```text
  [bog_raid_camp] & [bog_overlook]                  (Open 2-tile breach → Bog Wilds)
                 │ (S)                                       ▲
                 ▼                                           │
  ┌──────────────────────────┐             ┌──────────────┐  │  ┌──────────────┐
  │ bog_orc_p1 (35×14 · 4×2) │             │ bog_orc_mc2  │◄─┼─►│ bog_orc_mc3  │
  │ East Ravine Overlook (C) │             │ Mire Clearing│     │ Mire Clearing│
  └──────────────┬───────────┘             │ (20×30 · C)  │     │ (25×30 · Cx2)│
                 ▼ (flush S)               └──────▲───────┘     └──────┬───────┘
  ┌──────────────────────────┐                    │ (flush N)          │ (E road)
  │ bog_orc_p2 (35×16 · 4×2) │  ┌─────────────┐  ┌┴─────────────┐      ▼
  │ Stone Mire (L*, V)       │─►│ bog_orc_p3  │─►│ bog_orc_p4   │──►┌────────────┐
  └──────────────────────────┘  │ Mire Path(C)│  │ Mire Pond(C) │   │ bog_orc_mc1│
   *Sole East Ravine Lantern    │ (29×20 ·3×3)│  │ (29×20 ·3×3) │   │ Mire Clr.  │
                                └─────────────┘  └──────────────┘   │ (20×30·Cx2)│
                                                                    └────────────┘
  ORC RAVINE MINI-DUNGEON (entered E from bog_orc_mc3; no duplicate vestibule L)
  ┌──────────────┐   ┌──────────────┐
  │ bog_orc_d1   │◄─►│ bog_orc_d2   │
  │ Gatehouse    │   │ Palisade     │
  │ (Gx3 · no L) │   │ Courtyard    │
  └──────▲───────┘   └──────▲───────┘
         │                  │            ┌──────────────────────┐
  ┌──────┴───────┐   ┌──────┴───────┐    │ 1,0 BOSS ARENA       │
  │ bog_orc_d3   │◄─►│ bog_orc_d4   │◄──►│ Orc War Chief        │
  │ Forager Knnl │   │ Shrine (H)   │    │ (28×24 · V, Gx22)    │
  └──────▲───────┘   └──────▲───────┘    └──────────┬───────────┘
         │                  │                       ▼ (S unbarred on clear)
  ┌──────┴───────┐   ┌──────┴───────┐        [2,0] Corrosive Marsh Trail
  │ bog_orc_d5   │◄─►│ bog_orc_d6   │               │ (S)
  │ Supply (C)   │   │ Blood-Bridge │               ▼
  └──────────────┘   │ (V)          │        [3,-1] Northern Bog Hollow
                     └──────────────┘
```

| Coord | Player-Facing Title | Size | Chunk Block (`cx,cy · w×h`) | Type | Key Tiles | Cardinal Links |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `bog_orc_p1` | East Ravine Overlook | `35×14` | `(32,35) 4×2` | Open | `C`, `_`, `/` | `N:bog_raid_camp` `S:bog_orc_p2` |
| `bog_orc_p2` | East Ravine Stone Mire | `35×16` | `(32,37) 4×2` | Open | `L`, `V` | `N:bog_orc_p1` `E:bog_orc_p3` |
| `bog_orc_p3` | East Ravine Mire Path | `29×20` | `(36,37) 3×3` | Open | `C` | `W:bog_orc_p2` `E:bog_orc_p4` |
| `bog_orc_p4` | East Ravine Mire Pond | `29×20` | `(39,37) 3×3` | Open | `C` | `W:bog_orc_p3` `E:bog_orc_mc1` |
| `bog_orc_mc1` | Mire Clearing | `20×30` | `(42,36) 2×4` | Open | `Cx2`* | `W:bog_orc_p4` `N:bog_orc_mc2` |
| `bog_orc_mc2` | Mire Clearing | `20×30` | `(42,32) 2×4` | Open | `C`* | `S:bog_orc_mc1` `E:bog_orc_mc3` (`N`→Wilds) |
| `bog_orc_mc3` | Mire Clearing | `25×30` | `(44,32) 3×4` | Open | `Cx2`* | `W:bog_orc_mc2` `E:bog_orc_d1` |
| `bog_orc_d1` | Orc Ravine Gatehouse | `16×12` | `(47,32) 2×2` | Walled | `Gx3` | `W:bog_orc_mc3` `E:bog_orc_d2` `S:bog_orc_d3` |
| `bog_orc_d2` | Raider Palisade Courtyard | `16×12` | `(50,32) 2×2` | Walled | — | `W:bog_orc_d1` `S:bog_orc_d4` |
| `bog_orc_d3` | Flooded Forager Kennel | `16×12` | `(47,35) 2×2` | Walled | — | `N:bog_orc_d1` `E:bog_orc_d4` `S:bog_orc_d5` |
| `bog_orc_d4` | War-Drum Shrine Antechamber | `16×12` | `(50,35) 2×2` | Walled | `H` | `N:bog_orc_d2` `S:bog_orc_d6` `W:bog_orc_d3` `E:1,0` |
| `bog_orc_d5` | Plundered Supply Dugout | `16×12` | `(47,38) 2×2` | Walled | `C` | `N:bog_orc_d3` `E:bog_orc_d6` |
| `bog_orc_d6` | Chieftain's Blood-Bridge | `16×12` | `(50,38) 2×2` | Walled | `V` | `N:bog_orc_d4` `W:bog_orc_d5` |
| `1,0` | East Ravine Boss Arena (Orc Outpost) | `28×24` | `(53,34) 3×3` | Walled | `V, Gx22` | `W:bog_orc_d4` `S:2,0` |
| `2,0` | Corrosive Marsh Trail | `18×13` | `(54,38) 2×2` | Open | — | `N:1,0` `S:3,-1` |
| `3,-1` | Northern Bog Hollow | `16×12` | `(54,41) 2×2` | Open | — | `N:2,0` |

*\*All 5 Mire Clearing caches set `suppressBonusDrops: true` (Scrap + healing flask only).*

#### Outskirts Settlement, Cathedral Complex & Multi-Floor Fixed-Depth Dungeons (`63` Rooms)

```text
  SURFACE HUBS & SANDBOX (5 Rooms)
  [-4,0 Sandbox (12×10 · !,C,V,D,Q)]
  [2,2 Bog] ◄─E─ [5,0 Cathedral Main (20×15 · C,L)] ─W─► 4F Undercroft (und_f1_r1)
                         │ (S)
                         ▼
                 [4,2 Cathedral Graveyard (20×15 · C,Q,L)] ─Q─► 6F Cathedral Crypts (dng_f1_r1)
                         │ (E)
                         ▼
  [3,0 Bog] ◄─N─ [4,0 Border Town Plaza (40×30 · A,F,C,Gx4)] ─E─► [6,0 Waygate Sanctum]
                         │ (S · gated by 1,0)
                         ▼
                 2F Albion Prison (prison_f1_r1)

  4F CATHEDRAL UNDERCROFT (dng_undercroft · 15 Interior + 2,1 Lady of the Lake)
   B1F: [5,0] ◄─ [und_f1_r1 (H,Q)] ◄─ [und_f1_r2] ◄─ [und_f1_buf (H)] ◄─ [und_f1_r3 (C,V,Q)]
   B2F: [und_f2_r1 (Q)] ─S─► [und_f2_r2 (C,!)] ─S─► [und_f2_buf (H)] ─S─► [und_f2_r3 (V,Q)]
   B3F: [und_f3_r1 (Q)] ─W─► [und_f3_r2]       ─W─► [und_f3_buf (H)] ─W─► [und_f3_r3 (C,V,Q)]
   B4F: [und_f4_r1 (Q)] ─S─► [und_f4_r2]       ─S─► [und_f4_buf (H)] ─S─► [2,1 Lady of the Lake (!,V)]

  6F CATHEDRAL / SUNKEN CRYPTS (dng_looping · 33 Rooms · Surface 4,2)
   B1F: [dng_f1_r1 (H,Q)] ─E─► [r2] ─E─► [r3 (C)] ─E─► [buf (H)] ─E─► [r4 (V,Q)]
   B2F (8-Room Loop): [r1 (Q)] ─E─► [r2] ─E─► [r3 (C)] ─S─► [r4 (Q,Gx4)]
                         ▲                                        │ (S)
                         └─N─ [r8] ◄─N─ [r7 (C)] ◄─W─ [r6 (Gx4)] ◄─W─ [r5 (Gx8,C,!)]
   B3F: [dng_f3_r1 (Q)] ─E─► [r2] ─E─► [r3 (Q,Gx4)] ─E─► [r4 Puzzle Sanctum (C,Gx4)]
   B4F: [dng_f4_r1 (Q)] ─W─► [r2] ─W─► [buf1 (H)] ─W─► [r3 Key-Warden (V,Q,Gx4)]
                                                          └─W─► [buf2 (H,Gx4)] ─W─► [r4 Core (V,Q)]
   B5F: [dng_f5_r1 (Q)] ─E─► [r2] ─E─► [r3 (C,!)] ─E─► [buf (H)] ─E─► [r4 (V,Q)]
   B6F: [dng_f6_r1 (Q)] ─W─► [r2] ─W─► [r3 (C)]   ─W─► [buf (H)] ─W─► [r4 Final Sanctum (V,Q)]

  2F ALBION PRISON (dng_albion_prison · 10 Rooms · Surface 4,0)
   B1F: [4,0] ◄─N─ [prison_f1_r1 (H,Q)] ─E─► [prison_f1_r2 (C)] ─S─┐
                          │ (S)                                     ▼
                   [prison_f1_r3 (C,!)] ──────────E────────► [prison_f1_buf (H)] ─E─► [r4 (V,Q)]
   B2F: [prison_f2_r1 (Q)] ─E─► [r2] ─E─► [r3 (C)] ─E─► [buf (H)] ─E─► [r4 Hivelord Arena (V,Q)]
```

| Group / Dungeon | Rooms & Sizes | Safe Shrines (`H`) | Key Tiles & Progression Notes |
| :--- | :--- | :---: | :--- |
| **Discrete Hubs** (`-4,0`, `4,0`, `5,0`, `4,2`, `2,1`) | `-4,0` `12×10`; `5,0`/`4,2` `20×15`; `4,0`/`2,1` `40×30` | — | `4,0` holds Campfire `A`, Forge Anvil `F`, 4 Cyclopean Vendors, South Prison gate `G`, East Albion gate `G`; `5,0`/`4,2` hold Wayfarer Lanterns `L`; `2,1` holds Lady of the Lake conduit `!` + `V`. |
| **4F Undercroft** (`dng_undercroft` · `und_f1..f4`) | Per floor: `r1` `16×12`, `r2` `24×18`, `buf` `16×12`, `r3` `28×24` (`B4F` ends at `2,1` `40×30`) | `5` (`f1_r1`, `f1..f4_buf`) | Entered freely West from `5,0`; `Extract to Surface` returns to `und_f1_r1`. |
| **6F Cathedral Crypts** (`dng_looping` · `dng_f1..f6`) | Entry/buffers `16×12`; combat/loop rooms `24×18`; bosses (`f1_r4`, `f4_r3`, `f4_r4`, `f5_r4`, `f6_r4`) `28×24` | `6` (`f1_r1`, `f1_buf`, `f4_buf1/2`, `f5_buf`, `f6_buf`) | Entered via `Q` in `4,2`; B2F forms an 8-room ring (`r1..r8`); B3F houses the Tri-Counterweight gate puzzle; B4F chains two back-to-back boss arenas. |
| **2F Albion Prison** (`dng_albion_prison` · `prison_f1..f2`) | Entry/buffers `16×12`; cellblock/vault/sewer/gallery `24×18`; bosses (`f1_r4`, `f2_r4`) `28×24` | `3` (`f1_r1`, `f1_buf`, `f2_buf`) | Entered South from `4,0` once `first_orc_party_cleared` (`1,0`); B1F branches into a 2-path loop converging on `f1_buf`; B2F culminates in the Bog Wurm Hivelord (`prison_f2_r4`). |

---

### 2F. Bog Room Authoring & Replacement Workflow

Follow this checklist whenever adding, resizing, or replacing rooms on the `62×50` Unified Bog Expanse:

1. **Author the `RoomDefinition`**: Set `coord`, `id`, `cols`, `rows`, exact rectangular `grid`, `routes`, `chunkPlacement` (`startCx`, `startCy`, `chunksW`, `chunksH`), and `isWalledComplex` (`true` for sealed mini-dungeon chambers/gatehouses, `false`/omitted for open trail/marsh rooms). To group multiple rooms under one player-facing zone name (as in **Mire Clearing** `bog_orc_mc1..mc3`), set identical `title`, `bannerTitle`, `landmarkLabel`, and `chunkPlacement.title`. For Scrap-and-flask-only caches, set `cache.suppressBonusDrops = true`.
2. **Wire Topology & Prune Old Corridors**: Export new rooms through `BOG_MINI_DUNGEON_EXTENSION_ROOMS` (or `AUTHORED_OVERWORLD_ROOMS` in `database/world/overworld/topology.ts`). Update `corridorChunks` in `map_chunked_expanse.ts` so no corridor chunk overlaps a new room's chunk rectangle, and verify no chunk bleeds into the outer Æther Fog border (`cx <= 3 || cx >= 58 || cy <= 2 || cy >= 46`).
3. **Configure Seam Alignment & Perimeter Projection (`systems/world/chunkStreamingSystem.ts`)**:
   - Standard open rooms pad with `,` and walled rooms pad with `#`.
   - Bespoke flush-stitched gauntlets (`-3,0`, `1,-1`, `0,0`, `bog_orc_p1..p4`, `bog_orc_mc1..mc3`) project perimeter tiles verbatim through chunk padding inside `stampAuthoredRoomToChunk10x9` so cliffs stay sealed, multi-room openings align 1:1 (including the shared Row-0 Bog opening sequence `-3,0` ↔ `1,-1` ↔ `0,0` with `offsetRow = 1` on `0,0` and sealed East cove water), and intentional openings (like `bog_orc_mc2`'s 2-tile north gap) flow directly into Open Interior Wilds.
   - When non-square room heights must line up with an adjacent room's doorway across a chunk seam, override `offsetRow` explicitly (e.g. `offsetRow = 1` on `0,0` Campsite and `offsetRow = 2` on `bog_orc_mc1..mc3`).
4. **Enforce Lantern, Shrine & Save-Safety Rules**:
   - Keep Wayfarer Lanterns (`L`) deduplicated: if an authored approach room holds the sector's `L` (like `bog_orc_p2`), set `suppressVestibuleLantern: true` on the mini-dungeon spec in `chunkStreamingSystem.ts` and omit that entry room from `BOG_MINI_DUNGEON_VESTIBULE_ENTRIES` in `dungeonProgressSystem.ts`. Legacy saved pins are automatically pruned by `pruneStaleLanternPins` / `isValidWayfarerLanternTile`.
   - Never place a Local Shrine (`H`) inside a hostile gatehouse, `B2F+` landing, or boss arena—only in safe `B1F` entries and enemy-free `16×12` pre-boss Shrine buffers.
   - Update `area.ts` (`spawnAnchor`), `constants.ts` (`BOG_SPAWN_LOCAL_*` if editing `-3,0`), and `atlas_codex_chronicles.ts` whenever landmarks move, while keeping `ensureSafeBogExpanseSpawn` intact for older saves.
5. **Verify End-to-End**: Run `npm test` (validates world audit, room seam continuity, lantern bounds, boss arenas, and combat hardening), `npm run build` (strict wiki index + Vite bundle), and `npm run lint` (`tsc --noEmit`).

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
- **Progressive Local Mini-Map & Persistent Lit Lantern + Lighted Campfire Pins (`[SELECT] -> MAP`, `ui/satchel/LocalMiniMapCanvas.tsx`, `systems/world/dungeonProgressSystem.ts`)**: The Satchel `MAP` tab renders a tile-accurate progressive local mini-map drawn from rooms and `10×10`-tile chunks visited by the pilot (`exploredTiles`), dynamically sizing per-floor dungeon strides for mixed **`16×12` buffer**, **`24×18` combat**, and **`28×24` boss** chambers, plus permanent pins that reveal the **entire location** (`resolveLanternLocationBounds` / `stampLanternLocationExplored` / `stitchLitLanternLocationsIntoExpanseGrid` / `getAllPreservedLocationPins` — the full Bog Expanse room placement or full discrete room) for every lit Wayfarer Lantern (`state.litLanternPins`) and every lighted Campfire (`state.litCampfirePins`, recorded via `recordLitCampfirePin` and retroactively hydrated from existing saves via `hydrateLitCampfirePinsFromState`), surviving Campfire rests, death resets, and Æther Fog regeneration. Dungeon cartography distinguishes **Fixed-Depth Dungeons** (`dng_undercroft` at `5,0`, `dng_looping` at `4,2`, `dng_albion_prison` at `4,0`) from **Escalating Descents** (`dng_linear` at `9,-1`, `dng_roundhouse` at `8,1`), each accessible strictly from its own respective entrance.
- **Campfire Hearth Menu, Non-Resting Lantern Transit, First-Campfire Free Leveling (`Lv 1–20`) & Cyclopean Vendor Modals (`ui/OrionHud.tsx`, `ui/hud/OrionVendorModal.tsx`, `ui/satchel/PlanetMapModalView.tsx`)**:
  - Discovering or interacting with an **Æther Waystation (`A`, Campfire)** for the first time sets `flags.first_campfire_found = true`, unlocking **feat-driven character leveling from the kit's starting level (`Lv 3–5`) up to Level 20**—Character Level directly equals active socketed Feats (`1–20`), while Gemstone discipline investment unlocks Feat Tiers `I–V`.
  - Interacting with an **Æther Waystation (`A`, Campfire)** opens the Campfire Hearth context menu providing **Rest by the Fire** and **Open Planet Map (Travel)** (`worldMapModalMode = 'campfire'`, rendered by `PlanetMapModalView.tsx`). Inside the Planet Map's right-hand travel panel, **Kindled Campfires** enable within-planet hearth fast-travel while a dedicated **Lit Wayfarer Lanterns** section directly beneath lists every lit Lantern on the active planet and invokes `travelToLitLanternFromCampfire` to warp beside the target Lantern **in place without healing or resetting enemies** (pinning and preserving the departed Campfire as `spawnAnchor` so any lit Lantern's `Return to Last Campfire` warps right back without resting).
  - Interacting with the **Cyclopean Forge Anvil (`F`)** in Border Town (`4,0`) or The Artisan Bailey (`6,-1`) opens the unified **4-tab Cyclopean Forge menu** (`OrionVendorModal.tsx` with tab switching across all four specialists), while interacting with any of the four stationed **Cyclopean Dwarf Vendors** (`[A]`) opens their dedicated tab directly (`cyclopse_vendor_custom` Custom Outfitter, `cyclopse_vendor_crafting` Master Crafter covered by `scripts/test-master-crafter.mjs`, `cyclopse_vendor_magitech` Magitech Artificer & **`10:1` Gemstone Transmutation Crucible**, and `cyclopse_vendor_legendary` Relic Forgemaster). Campfires also surface `CampfireGemExchangeModal.tsx` when gem exchange is invoked.
  - Interacting with a **Colossal Waygate (`Q`)** opens the **Æther Map** (`worldMapModalMode = 'waygate'`), displaying the 20-world `u00` cosmic orb for inter-world and regional teleportation.
- **Campfire Rest, Isolated Per-Dungeon Progress, Starting-Shrine Extraction, No Floor Healing & Death Reset Lifecycle (`systems/world/tutorialSystem.ts`, `systems/world/worldTransitions.ts`, `systems/world/dungeonProgressSystem.ts`, `systems/world/chunkStreamingSystem.ts`, `systems/world/shrineSystem.ts`)**: Selecting **Rest at Campfire** initiates a `1.6s` fade-to-black / full-black hold / fade-in sequence (`startCampfireRestSequence`, `updateCampfireRestSequence`, `drawCampfireRestFadeOverlay`) that restores all Three Defense Layers, vents Reactor Heat, respawns all enemies and bosses across the world, preserves both `litLanternPins` and `litCampfirePins`, and evaluates `CAMPFIRE_REST_STORY_HOOKS` (including spawning **The Poe** upon the 2nd rest at the Bog Campfire `0,0`). Multi-floor dungeons and descents are tracked independently in `state.dungeonProgress[dungeonId]` (`mode: 'dungeon' | 'descent'`); selecting **`Extract to Surface`** at a floor conduit returns the pilot to that dungeon's safe **`B1F` entry-buffer starting shrine** while preserving current floor progress until rest or re-entry (boss-defeat blue return flames still warp outside the dungeon entrance). Entering a dungeon, moving between floors, warping between a Campfire and a lit Lantern, or extracting via conduit **never restores HP, armor, shields, energy, heat, ammo, or cooldowns** (healing occurs strictly at Campfires or on respawn). **Fixed-Depth Dungeons** (`dng_undercroft`, `dng_looping`, `dng_albion_prison`) remain at Depth 1 and mark `completed: true` on final boss defeat, while **Escalating Descents** (`dng_linear`, `dng_roundhouse`) unlock `Depth + 1` at higher difficulty independently after clearing the current Depth. On player death (`rebootAtSpawnAnchor`), if an area-local Shrine (`H`) is active, the pilot chooses between respawning safely inside the doorway at the **Local Shrine** or returning to the **Last Campfire**; `resetNonPermanentSwitchesOnDeath` and `resetAllDungeonsOnDeath` reset non-permanent switches and each dungeon independently while preserving major world gates (`isPermanentWorldGateKey`), `litLanternPins`, `litCampfirePins`, unlocked Descent depths, and opened treasure chests (`lootedCaches`).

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
  - **Title Screen Build Version & Cartridge Manifest Parity (`constants.ts`, `orionCartridge.ts`, `HudTitleModal.tsx`, `OrionGameMenu.tsx`, `OrionPatchNotesPanel.tsx`)**: A single canonical semantic version (`ORION_BUILD_VERSION = '2.2.6'`) and formatted label (`ORION_BUILD_LABEL = 'v2.2.6'`) in `constants.ts` drive `Cartridge.version`, the top-left Title Screen build stamp directly beneath `ORION_LOGO_BASE64`, the Title/Pause Patch Notes headings, and the Patch Notes footer. Magitech relics carry optional `donorArchetypeLabel` and `pairingNote` fields rendered in Satchel `LOADOUT`, `ARMORY`, and `CODEX` while keeping `category` and `featArchetype` intact, and `graphicsSettingsStore.ts` persists `hudFlipped` (`UI: NORMAL / UI: FLIPPED` top-to-bottom layout inversion). Automated regression verification (`npm test`) runs Orion's test suites including `test-master-crafter.mjs`, `test-native-equipment-interactions.mjs`, `test-class2-energy-shield-redux.mjs`, `test-martial-codices-v220.mjs`, `test-bestiary-telemetry-saves.mjs`, `test-border-town.mjs`, `test-belldor-outskirts.mjs`, and `test-knight-combat.mjs`, alongside `test-per-hand-animations.mjs`, `test-turbine-and-multihit.mjs`, `test-melee-magitech-movesets.mjs`, `test-weapon-action-choreography.mjs`, `test-bonus-action-visuals.mjs`, and `test-hud-rails-and-target-bar.mjs`.
- **Skill Bar Spell & Tactical State Helper Bar (`HudSkillDeck.tsx`, `HudDefenseBars.tsx`)**: Directly above the 5-slot skill deck, a compact `text-[9px]` tactical state strip displays up to 8 active buffs, stances/toggles (`[B] ARTILLERY`, `[B] DAMPEN`, `[B] OUTRIGGER`, `[Y] GUARD`, `[L] AUX`), stealth timers (`CLOAK`, `PHASE`), Class II shield break status (`ESHD BRK`; active `ESHD 0.85×` / `ESHD BRK 3.2s` status pills sit directly beside the Energy Bar), energy bus alerts (`0E TRIP`, `NET -X.X E/s`), auras (`SLIPSTREAM`, `ECHO`, `RIFT`, `WARD`), and debuffs/hazards (`BOG ACID`, `OVERHEAT`, `DOWNED`, `STAGGER`, `RECOIL`) with live countdowns or stack indicators.
