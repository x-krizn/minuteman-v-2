# Project Orion — Index

*A field guide to the Shattered Worlds, the road through Belldor, and the canonical documentation index*

---

## Documentation Directory (`src/cartridges/orion/docs/`)

| Document | Scope & Contents |
| --- | --- |
| **`docs/INDEX.md`** *(this file)* | Narrative worldbuilding, the Shattered Worlds, Belldor campaign stages (`Belldor → Outskirts`: `M00 The Bog` `62×50`-chunk / `66`-room Belldor Outskirts Expanse, isolated `bedivere_instance`, & `Camelot Border Town`, `4F Cathedral Undercroft`, `6F Cathedral Crypts`, `2F Albion Prison`, plus `Albion Heartland`), starting loadout kits, `v2.2.1` Feat-Driven Character Level (`Lv 1–20 = socketed Feats`), `v2.2.3` Combat Economy & Thermal Lockout, Equipment Mods & Gemstone Expression Rebalance, `v2.2.4` Belldor Outskirts realignment & repeatable Border Town raids, and `v2.2.5` Path to Border Town 3-zone south spine + Sir Bedivere two-bar Cataphract overhaul. |
| **`docs/AUTHORING_GUIDE.md`** | Technical architecture, modular domain systems (`types/`, `systems/combat/`, `systems/render/`, `systems/world/`, `ui/hud/`, `ui/satchel/`), `24` verified `[ORION-ANCHOR]` jump tags, 5-tier world hierarchy, consolidated Opening Sequence & `bedivere_instance` spec, `16`-sprite world-prop atlas (`@` Æther Event, `F` Forge Anvil, `=` Dungeon Ladder, `l` Small Lantern, `T` Town Torch, `^` Pressure Plate), `24×24` boss-variant Camelot Knight triad, canonical `ORION_BUILD_VERSION` (`v2.2.5`) wiring, automated `npm test` regression suites, and Base64 asset recipes. |
| **`docs/EQUIPMENT_AND_FEATS.md`** | Full canonical catalog of `133` registered weapons (`72` Custom across 8 categories + `9` Starting-Kit Field Weapons + `44` Magitech Purist relics + `2` Bedivere Heirloom Uniques + `6` Legendary Folklore Artifacts, plus `3` Lore-Bound Companion Relics), `65` bespoke weapon components (`33` Crafted + `32` Looted), `v2.1.6` Universal Dorsal Launcher Mounting (`slot1`/`slot2`/`slot3`) & 0-Feat Native Equipment Interactions, `v2.1.2` / `v2.1.5` Vendor & Master Crafter In-Place Forge Architecture, `v2.1.1` / `v2.1.4` Three-Class Shield & Dynamic Energy Bus Architecture, `v2.2.3` Equipment Mod & Gemstone Expression Rebalance (9 behavioral weapon gem perks, `[100/65/35/20%]` diminishing returns, Harmonic Diversity, splinter Action Mod per-bolt scaling, `0.70×` global CD floor, `11–13s` Action 6 Tactical Utilities, chassis-wide 4th+ armor gem taper, and live Tier 3 Armor Triad combat payoffs), `99` chassis hardware & internal sub-module items, `15` Action Modifications, `4` Cyclopean Dwarf Forge armor blueprints (`12` craftable armor recipes), `13` active tactical utility & assignable trigger modules + built-in `MOBILITY KIT [B]`, `9` gemstones, `10` belt flasks/consumables, `16` campaign quest/key/relic items (`42` total `ITEM_REGISTRY` entries), `v2.1.4` Belldor Enemy Loadouts & Tactical AI, and the **Master Feats & Martial Codices `v2.2.0` Catalog** (`132` Socketable Nodes + `2` Intrinsic Legendary Overrides + `1` Campaign Reward Feat). |
| **`docs/INERTIA_SYSTEM.md`** | Working specification (`inertia-v0.md`) for the simplified classical mechanics Inertia & Stability model (`Δv = J / m_eff`, Stability `S`, directional charge `μ`, Physical Shield Guard Posture & Stability-scaled Guard-Break Stun, `v2.1.1` `6.0s` rolling Crowd Control Diminishing Returns, `v2.1.4` enemy tactical guard-breaks & windup tells, rock-paper-scissors triangle, and recoil). |

---

## The Short Version

The worlds were once linked by waygates. Then something was taken that should have stayed, and the links began to drift. You are a pilot: a being no world claims, immune to the æther between worlds, and able to bond with the war machines called mechs. Every faction wants you. None of them trust you.

This guide walks the road as it is currently planned, from your first step in the bog to the edge of what has been built. Past that point, the guide says **more to come**.

---

## Part I — The World

### The Waygates

At the heart of every known world stands a waygate, a colossal archway of stone, root and mineral that looks more like a canyon mouth than a building. There are no controls and no inscriptions. You walk through, and the gate reads your ætheric signature and carries you on. No one knows how it picks a destination. No one knows who built them. Scholars believe they were anchors that kept the worlds in alignment, and that belief fits what happened next.

### The Æther

Between the worlds lies the æther, an active and hostile medium. Living tissue that touches it disintegrates at once. The proof is infamous: on an interworld vessel, a single strand of an elven bride's hair crossed a flux-field breach, and she died instantly. Her death was taken for murder, and two elven clans fought an eight-year war before the truth came out.

Vessels can cross the æther only by holding a protective flux field around the hull. The æther can be resisted. It has never been tamed.

### The Mining Operation

A dwarven civilization once mined a rare crystal. Nothing happened at first. Then landscapes shifted without cause, ruins appeared where none had stood, and the stars stopped matching the records. The crystals were **tuning crystals**, calibration structures that kept the worlds synchronized.

> Worlds did not break. They drifted.

This drift is called **desynchronization**, and it is still happening.

### The Pilots

Pilots appeared only after the catastrophe. No world claims them, and no record of them exists before it. They can walk through the æther unprotected and bond with mechs at once. People say they are remnants of the catastrophe, or echoes, or walking fractures in reality. Nobody has proven anything. Factions recruit them anyway.

### The Fragmented Present

Distances between worlds now fluctuate. Some worlds drift closer, and others recede out of reach. The powers that thrive are the ones holding waygates, interworld vessels and strategic resources. The ones that struggle are cut off from their trade routes or stranded on drifting worlds. Some worlds have simply gone silent. War is constant.

---

## Part II — The Worlds

| World | Culture |
| --- | --- |
| **Belldor (Camelot)** | Arthurian knights and grail mythology |
| Tyrranus | Greek and Roman |
| Orion | Dwarven |
| Novarin | Orc |
| Chyme | Draconic |
| Golem | Desert |
| New Novarin | Elven |
| Sin | Underworld |

Seven **minor worlds** (Sylvis, Vox, Victor, Jager, Ferrous, Ebony, Ivory) and five **unstable worlds** (Aurora, Rhyme, Siren, Lennus, Malleus) also exist. The unstable worlds are in severe desynchronization, and reaching them may be intermittent or dangerous.

Your road begins on Belldor.

---

## Part III — Belldor

> **Belldor teaches you how to fight. Every other world tests whether you learned.**

Before the catastrophe, Camelot was a center of magic and governance with one of the largest waygates in the network. Now regions of it phase in and out of alignment, cities flicker between ruin and restoration, and its ruling authority is gone. Several factions fight over the waygate, and all of them recruit pilots.

The campaign on Belldor is built as a lesson. You are never handed a tool before the world gives you a reason to need it, and the numbers on your mech do not grow. Two pilots at the same stage are equally strong, and what separates them is what they choose to do.

### Choosing Your Starting Loadout Kit (`v0.8` Classless Spec)

Your mech is a modular war machine, and **Project Orion has no player-facing classes**. Six pre-configured **Starting Loadout Kits** are available at Pilot Creation so you begin with a coherent frame, reactor, and weapon pairing—none of them locks you in. Any pilot can equip any weapon, coreplate, utility system, or feat as long as they meet the hardware and gemstone requirements. See `docs/EQUIPMENT_AND_FEATS.md` for the full catalog of `133` registered weapons (`72` Custom across 8 categories + `9` Starting-Kit Field Weapons + `44` Magitech Purist relics + `2` Bedivere Heirloom Uniques + `6` Legendary Folklore Artifacts, plus `3` Lore-Bound Companion Relics), `65` bespoke weapon components (`33` Crafted + `32` Looted), `99` chassis hardware & internal sub-module items (`30` exterior armor pieces across `10` sets + `69` internal chassis sub-systems), `15` Action Modifications, `4` Cyclopean Dwarf Forge armor blueprints (`12` craftable armor pieces), `13` active tactical utility & assignable trigger modules + built-in `MOBILITY KIT [B]`, `9` gemstones, `10` belt flasks/consumables, `16` campaign quest/key/relic items (`42` total `ITEM_REGISTRY` entries), and the **Master Feats & Martial Codices `v2.2.0` Catalog** (`132` Socketable Nodes + `2` Intrinsic Legendary Overrides `S-19` / `S-19B` + `1` Campaign Reward Feat).

| Starting Kit | Frame Model | Reactor | Starting Load Bracket (Live `v2.2.5`) | Lv.6 Tactical Utility (`Action 6`) | Starting Feats (`Tier I`) & Role |
| --- | --- | --- | --- | --- | --- |
| **Bastion Striker** | `PNSY W416` | Ichor | Medium (`57%`, `78/138 WT`) | PNSY D-0g Repair Drone | `[0.1] Dynamic Engagement` + `[4.0] Surgical Precision` · Frontline striker, aggressive, runs hot. |
| **Fortress Siege** | `RAD HAU` | Ichor | Heavy (`95%`, `155/164 WT`) | RAD R463 Fathomless System | `[0.2] Momentum Guard` + `[3.0] Radiant Overflow` · Heavy siege artillery, high stability. |
| **Dawnforge Guardian** | `Trinity DE-14` | Mana | Medium (`62%`, `101/162 WT`) | TI Lightwell Recovery System | `[0.2] Momentum Guard` + `[MD-1.1] Vanguard Guard` · Defensive anchor, shields & cleave. |
| **Phantom Recon** | `VX Phantom` | Ether | Medium (`32%`, `44/136 WT`) | VX Smoke Dispersal System | `[0.1] Dynamic Engagement` + `[4.0] Surgical Precision` · Agile stealth striker; ambush & burst *(see `OD-KIT-01`)*. |
| **Arclight Artillery** | `ARC Arclight` | Ether | Medium (`54%`, `72/134 WT`) | ARC Rift Anchor | `[0.3] Radiant Dash` + `[5.0] Anchored Focus` · Energy artillery, sustained beams. |
| **Sanctum Support** | `SANC Sanctum` | Mana | Medium (`57%`, `80/140 WT`) | SANC Radiant Ward Projector | `[0.3] Radiant Dash` + `[2.0] Stabilizer Pulse` · Support anchor, barrier triage. |

#### The Three Layers of a Build (`Pilot → Frame → Equipment`)
- **Pilot (`SKILLS & FEATS` · First-Campfire Free Leveling, `.save`/`.json` Export & Import, & 10:1 Magitech Artificer Gemstone Transmutation)**: Created at New Game (`Starting Kit → Pilot Callsign → Level 1 in M00 The Bog`) and listed on both the Title Screen Load Game menu and Pause Menu Pilot Roster. Any pilot slot can be exported as a portable `ORION_<Character_name>.save` file and re-imported from either `.save` or `.json` files (treated identically as JSON save payloads). Each starting kit begins with its primary **Combat Discipline** at `Lv 2` (`1` Gem invested) to unlock `Tier I` Feats. **Character level (`clvl`) is locked at Level 1 until the pilot discovers and interacts with their first Campfire (`first_campfire_found = true`)**. Once the first Campfire is attuned, **Character Level (`1–20`) is a direct 1:1 expression of active socketed Feats** (up to `20` socketed Feats = Level `20`), while investing Gemstones into the 6 Combat Disciplines unlocks Feat Tiers `I–V` (`Lv 2 / 5 / 9 / 14 / 18`). At the **Cyclopean Magitech Artificer** inside **The Forge** (`4,0` *Camelot Border Town* & `6,-1` *The Artisan Bailey*), pilots can use the **10:1 Gemstone Transmutation Crucible** to trade any `10` gemstones in their satchel for `1` gemstone of any chosen canonical type (`0` Scrap fee).
- **Frame (`SKILLS & FEATS` · `v2.2.0` 5-Tier Martial Spine & Historical Grandmaster Codices · Connected Tier `I → V` Tree)**: **`132` Socketable Nodes + `2` Intrinsic Bespoke Legendary Overrides + `1` Campaign Reward Feat** (`71` Shared System Tree nodes across `Trees 0–5`; **Domain I: `25` Foundational Martial Disciplines `MD-1.1..MD-6.5C`** across 6 progressive Pillars including `MD-2.4 Single-Arm Gyro-Torque Mastery` unlocking 1H grip on 15 torque-limited 2H melee weapon types at `+12%` windup/recovery & `-15%` Melee Impulse; and **Domain II: `18` Tier IV Specialist Codices `S-01..S-18` (`2G`, gated by Tier III Expert `MD-*`) paired `1:1` with `18` Tier V Grandmaster Capstones `G-01..G-18` (`3G`, `Rule P-03` Max 2)** + `S-19 Masamune & Muramasa Twin-Soul` & `S-19B Balmung Over-Drive` intrinsic `0`-slot Legendary Overrides) across Tiers I–V (`Rules P-01`–`P-12`). Browsed via the **`FEATS` Connected Tier Tree Workspace** featuring a **Left Category Rail** (`Trees 0–5`, `Martial Spine [MD]` with Pillar 1–6 sub-filter, `Codices [S/G]`, plus dedicated **Pilot Skills** and **Active Codex** workspaces), a **Docked Inspector Sheet**, live `Tier V Apex x/2` tracking, explicit **Paired / Unpaired / Dual-Wield** requirement badges (`Rule P-09`), **`ACTIVE` / `DORMANT (Rule P-09)`** status badges, and an **Active Codex Selector** enforcing `Rule P-11` (Single Active Specialist Codex with atomic `S-XX + G-XX` replacement refund). Pre-`v2.2.0` saves automatically migrate retired Bucket A/B feats once on load with `100%` gem refund. All Martial (`MD-*`) and Codex (`S-*`/`G-*`) feats enforce **zero weight or load-bracket restrictions** and list qualifying items by exact canonical functional weapon name. Gem socket costs follow `Rule P-01` (`Tier I/II = 1 Gem`, `Tier III/IV = 2 Gems`, `Tier V = 3 Gems`, `100%` refunded on unsocket).
- **Equipment (`LOADOUT`, `ARMORY`, `INVENTORY`, `CODEX` & `v2.1.2` Cyclopean Dwarf Vendors)**:
  - **`LOADOUT` (`Single-Focus Anatomical Hardpoint List & Mech Schematic Modal`)**: Organizes equipped hardware and ordnance in a full-width scannable list (`MAIN HAND [R]`, `SIDE HAND [L]`, `AUXILIARY [BACK]`, `L [Q] LONG-PRESS` bindable to Weapon Swap or any unlocked action, accurate live combat readouts for `X`, `Y`, `R`, and `B [Boost]`, and chassis hardware slots) with an on-demand **Mech Schematic** modal, shape-accurate vector weapon silhouettes (`drawFunctionalWeaponShape` across all 72 functional weapon types), subtle **Ergonomic Link badges** (`v2.1.6`) showing active 0-Feat native pairings on `MAIN`/`SIDE`/`AUX` rows, live **`MD-2.4` 1H Gyro-Torque** (`+12% Windup · -15% J`) and **`[G-XX]` Grandmaster** active telemetry, a **`Rule P-10` `Action 4 [Y]` Block vs. Parry Mutual-Exclusion Toggle** (`MODE A: BLOCK` vs. `MODE B: PARRY`, plus priority overrides for *Balmung* and *Kaad* and optional *Reverse-Grip Dual Katana*), and a two-line **Active Stance Drop-Down Selector (`<select>`)**. Pure **Bows, Crossbows, and Magitech Casters** never block on `Action 4 ([Y] Hold)`—across both base movesets (including `bow_03_flat` *Flat-Limb Counter-Step*) and Specialist Codices (`S-13..S-17`), `Action 4` executes non-blocking ranged or evasive counter-skills (`isBlock: false`). **2H weapons** equip in the **Main Slot (`slot1`)** only unless overridden by `MD-2.4 Single-Arm Gyro-Torque Mastery` (15 torque-limited 2H melee types; never Bows or `Balmung`), Unique counterbalanced traits, Legendary flags, or versatile grip; **1H weapons & Class III Physical Shields** (`Buckler`, `TI-110 Aegis Buckler`, `Heater`, `Norman`, `Scutum`, `TI-400 Aegis Scutum`, `Tower`, `Aegis`) equip in **Main (`slot1`)** or **Side (`slot2`)**; **Class II Advanced Energy Shields** (`Mote`, `CL-150 Ward Mote`, `Disc`, `VX-10 Eclipse Disc`, `Corona`, `TI-350 Radiant Corona`, `Rhom`) equip **strictly in `Aux` (`slot3`, Back Mount)** with **`0` active skills** (replacing the innate Class I Basic Aether Field with a `1:1` Energy Shield Pool); **Carriers & Munitions** equip universally in **Main (`slot1`)**, **Side (`slot2`)**, or **Aux (`slot3`, Back Mount)** while always rendering dorsally, never hip-holstering, and resolving competing dorsal links on `L [Q] Hold`.
  - **`ARMORY` (`Portable Field Maintenance Rig`), Cyclopean Forge Anvil (`F`) & Four Co-Located Cyclopean Dwarf Vendors (`4,0` & `6,-1` · `v2.1.5`)**: The portable Satchel `ARMORY` installs, swaps, or removes **already-owned** Crafted (`ownedCraftedComponents`) or Salvaged (`ownedLootedComponents`) Weapon Component Parts and Internal Sub-Modules and sockets/unsockets Gemstones (`100%` refund) in any slot order in the field (with a `[DEV CRAFT BYPASS]` when Developer Mode is enabled). Heavy forging and requisitioning are performed at the interactive **Cyclopean Forge Anvil (`F`)**—which opens the **unified 4-tab Cyclopean Forge menu**—or directly at the four stationed `64×16` (`4`-frame `16×16` @ `1.5 FPS`) Cyclopean Dwarf Vendors co-located inside **The Forge** shop in **Camelot Border Town (`4,0`)** and **The Artisan Bailey (`6,-1`)** via `[A]`: **`cyclopse_vendor_custom` (Custom Outfitter)** (with `+25%` Bedivere's Ring surcharge in `4,0`); **`cyclopse_vendor_crafting` (Master Crafter)** (selectable across all owned modifiable `MAIN`/`SIDE`/`AUX`/`INV` weapons, dual `+ FORGE TO INV` & `⚒ FORGE & MOUNT` / `MOUNT OWNED` actions, in-place weapon customization with component reuse on strip/swap, and direct Action Mod synthesis & chassis slot mounting); **`cyclopse_vendor_magitech` (Magitech Artificer & `10:1` Gemstone Crucible)**; and **`cyclopse_vendor_legendary` (Relic Forgemaster)**.
  - **`CODEX` (`Illustrated Field Encyclopedia` · `63` Bestiary Entries)**: Every entry across `Bestiary` (`16` base enemy/boss/NPC archetypes + `47` named field, dungeon, fog, and boss variants = `63` catalog entries), `Arsenal`, `Relics & Items`, and `Chronicles` (`Frame Chassis`, `Region`, `Zone`, `Landmark`) renders a crisp preview thumbnail in the list and a high-resolution specimen or shape-matched schematic in the Detail Inspector (`WeaponShapeIconCanvas`, `HighResEquipmentArtCanvas`, `CodexEntryArtCanvas`). Bestiary entries render each enemy's actual live 2.5D in-game model (`drawEnemyModelPreview`, complete with faction armor palette, held weapons, and floating shields) instead of placeholder silhouettes.
  - **Ground Pickup Visual Split, Transparent HUD Pickup Toasts & Inspectable World Objects**: On the battlefield, ground pickups follow a clear three-way visual contract (`prop_pack_atlas.ts` / `entityRenderer.ts`): **Scrap (`trade_coin`)** uses tiered coin sprites (`SMALL_COIN`, `LARGE_COIN`, `COIN_BAG`), **non-equipment items** (gemstones, flasks, blueprints, kits, quest relics) keep their bespoke item sprites, and **equipment drops** (weapons, shields, carriers, forged components, action mods) render as six tier-coded `16×16` orbs (**Green** Standard, **Orange** Mastercrafted/Components, **Blue** Magitech/Casters/Energy Shields, **Purple** Radiant Unique, **Yellow** Radiant Legendary, **Red** Radiant Blood/Cursed/Abyss). Gameplay HUD pickup toasts render with a fully transparent background (`bg-transparent`) and crisp outlined text strictly for **first-time item/equipment/relic/blueprint discoveries** and **every gemstone pickup**—suppressing general status chatter. World object descriptions live cleanly under the **`Inspect`** interaction option rather than upfront menu subtitles; inspecting any unopened lootable container (chest, supply cache, or fallen scout) once grants a **35% chance to recover 1 extra contextual bonus item** when opened.
  - **In-Place Customization & Semantic `Custom` Naming (`v2.1.5`)**: Weapon modifications mutate the existing weapon in place on its canonical base ID without creating duplicate items (legacy composite `::` saves auto-migrate on load), displaying **`Custom <BaseName>`** for standard weapon/armor nouns (e.g., `Custom Camelot Longsword`, `Custom Heater`) or **`<BaseName> Custom`** for model designations and manufacturer-coded hardware (e.g., `N-55 Gladius Custom`, `BWI Bastion Frame Plating Custom`) across the Master Crafter, Satchel, and HUD, appending **`+II`** or **`+III`** when 2 or 3 modification slots are populated.
  - **Physical Domain Separation + Zero-Sum Mods**: Only exterior plating (**Dome Plate**, **Aperture Plate**, **Frame Plating**) and **Class III Physical Shields** grant Armor Durability, Rating, and Threshold. Internal sub-modules grant `0` Armor and instead govern their physical domains. Crafted mod parts cost variable Gemstones and have at most `1` additional gem slot (`maxGemSlots: 1`), whereas looted standalone parts have `1–3` gem slots. Every positive stat gain carries an explicit zero-sum weight or stat trade-off (`0–30%` Light, `31–65%` Medium, `66–100%` Heavy, `>100%` Overloaded).
- **Inertia, Dynamic Energy Bus, `v2.2.3` Thermal Lockout & Damage Caps, Class II Shield Standby, Explicit Stealth Triggers & HUD State Helpers (`docs/INERTIA_SYSTEM.md`, `HudSkillDeck.tsx`, `HudDefenseBars.tsx`)**: Hit reactions (`none`, `flinch`, `stagger`, `knockback`), hitstop freeze frames, ranged recoil restriction, and `6.0s` rolling Crowd Control Diminishing Returns (`100% → 50% → 0% + 3.0s Unstoppable`) are governed by the unified impulse-momentum model (`Δv = J / m_eff`) and frame Stability (`S`). The `v2.1.1` Reactor Energy Bus ticks discrete generation pulses (`+E / cycle`), applies Core Reactor Equipment Efficiency Biases (`-10%` to `-15%` action energy cost), drains constant equipment upkeep (`E/s`), enforces per-action energy demand (`E / action` plus `2E` per Class I Basic Aether Field hit absorbed), and triggers a `0.45s` **`0E TRIP`** lockout + Layer 1 shield collapse if stored energy hits `0`. Under **`v2.2.3` Combat Economy**, Reactor Heat tracks a **Running Hot** threshold (`>= 60%` Heat) and enforces a **`2.6s` Thermal Lockout** at `100%` Heat (clearing at `<= 35%` Heat or early via a Timed Parry thermal flush), while outgoing damage multipliers obey a unified two-bucket ceiling (`<= 1.95×`) plus boss/elite per-hit integrity caps and a global `0.70×` skill cooldown floor. Broken Class I Basic Aether Fields natively recover over a `5.0s` base duration scaled dynamically by Reactor Heat venting and Shield Regen Delay modifiers. Under **`v2.1.4` Class II Energy Shield Standby Parity**, damaged unbroken Class II shields (`Mote`, `Disc`, `Corona`, `Rhom` on both player and enemies) hold in **`standby`** (`0` passive regen) until broken *unless* no damage is taken for **`10.0s`** (scaled `2.5s–20.0s` by shield recharge-rate modifiers), after which steady `4:1` Reactor Heat charging begins and cancels on any hit. Stealth never triggers accidentally from generic dashes or non-stealth nodes (`0.15 Inertia Management` does not grant stealth): Optical Camo / Stealth is entered strictly via explicit cloak utility skills (`VX Smoke Dispersal System`) and dedicated Rogue stealth feats (`0.4 Shadow Step` `1.5s` on dash, `4.V1 Angel of Death` `3.5s` on kill/stagger break, and `MD-6.5C Quantum Assassin` `2.0s` on kill, while `4.X1 Shadow Sanctuary` extends active concealment by `+2.0s` up to `6.0s` when dashing while already concealed). Entering Stealth renders the player mech with a bold 8-neighbor perimeter outline + `36%` translucent silhouette (`stealth:<hex>`), `-75%` enemy sight radius, and a `0.65s` ambush break window, while active buffs, stances, stealth countdowns, shield phases (`GUARD -X`, `ESHD WAIT`, `ESHD CHG`, `ESHD CD`, `AETH BRK`), energy alerts (`0E TRIP`, `NET -X.X E/s`), auras, and debuffs appear in the compact **Spell & Tactical State Helper Bar** directly above the 5-slot HUD Skill Deck.

### The Æther Fog

Belldor does not hold still. Beyond the places that were built, the land frays into **æther fog**: stretches of the same ruined country that shift, fold back on themselves and refuse to stay mapped. It is what desynchronization feels like from the ground. Nothing in it is fixed, and a pilot who has been through it once cannot be sure the same road will be there twice. The fog is also what makes the world larger than it looks. There is no wall at the edge of the map, only more fog.

**Density.** The fog gets thicker the farther in you go, and everything gets worse with it. Enemies grow more aggressive, the mist hangs heavier, and the ground becomes harder to cross. Pilots are immune to the æther itself, so the æther is not what hurts you. The danger is the environment it creates, and nothing in it is safe.

**The path.** The fog is built around authored places: towns, boss sanctums, waystations and waygates. Between them lie corridors that carry you from one place to the next, with branches off to side pockets that hold a reward, a fight or a hidden switch. The game nudges you along the path, but you never have to follow it. You can wander the fog all day if you want to.

**Going deeper.** Some branches lead into the fog proper, and each room is one step deeper than the last. Until you reach the deepest room, you can always turn around and retrace your steps, and every room back toward the path is as safe as it was when you passed through. The deepest room is different. It holds a boss that must be cleared, and clearing it returns you to the last place you stood on the main path. The depth where the boss waits is not the same everywhere. A shallow pocket may bottom out after two or three rooms, and a deep one after five or more.

**The Lantern.** The Poe's gift is the one tool that reads the fog. It shows where the fog deepens and what is waiting beneath the water, and it never points you toward the story.

---

## Part IV — The Road Through Belldor

### Stage 1: Belldor Outskirts — The Bog (`M00` `62×50`-Chunk / `66`-Room Expanse & Node-Graph Topology)

You arrive on the central dry dirt shoreline (`col 12, row 12`) inside the `3×3`-chunk (`24×24`) **Dropsite (`-3,0`, Node `a`)**—framed by flooded pillar-dotted bog ruins to the north (wadeable toward Supply Camp), open shoreline and grass clearings East and West, and a stone-walled gate to the south—at the center of the drowned `62×50`-chunk (`620×450`-tile, `66` authored unified rooms + `1` isolated `bedivere_instance` arena) **Belldor Outskirts Expanse** (`Belldor → Outskirts`). Every outer boundary transitions through a **Wilds → Fog** perimeter buffer (`cx <= 3 || cx >= 58 || cy <= 2 || cy >= 46`)—no authored landmark sits flush against raw Æther Fog—while unassigned interior deadspace between landmarks and roads is **open, traversable Wilds** (trees, ruins, brush, and mire) rather than a fog trap.

```text
                        [ FOG ]
                           |
                   ( Wilds -> Fog )
                        [ KEEP (2,-2) ]
                           |
 [ CHAPEL (1,2) ] --- [ BELL TOWER ] --- ( Upper Corridor ) --- [ UPPER JUNCTION ] --- [ FOG ]
       |                    |                    |                       |
       |                [ WILD ]          [ SUPPLY CAMP ]        [ RELIQUARY (-1,2) ]
       |                    |                    |                       |
       +---------+----------+                    |               [ LANTERN (0,-2) ]
                 |                               |
 [ FOG ] --- [ CATHEDRAL (5,0 ↓) ] -- [ COURTYARD (2,2) ] --- [ SPAWN (-3,0) ] == [ BEDIVERE (1,-1) ] == [ CAMPSITE (0,0) ]
                 |                                                   |                    | (4-Tier Instance)
                 |                                                [ WILD ]       [ bedivere_instance ]
         [ GRAVEYARD (4,2 ↓) ]                                       |
                 |                                              [ BOG (3,2) ] --- [ RAID CAMP ] --- [ OVERLOOK ]
                 |                                                   |                 |                 |
                 |                                                   |            [ WILD ] --- [ RAVINE (1,0) ]
                 |                                                   |
         [ GRAVEYARD PATH ]                                          |
                 |                                                   |
                 +----(Gate)----> [ TOWN (4,0) ] <----(Gate)---------+
                                        |
                    +-------------------+-------------------+
                    |                   |                   |
                [ WILDS ]       [ PRISON (↓) ]        [ ALBION (6,0) ]
                                    (Gate)                (Gate)
                                        |
                                     [ FOG ]
```

Four cardinal routes radiate from the central **Dropsite (`-3,0`, Node `a`)**:
- **East (`1,-1` → `0,0` Campsite)**: Directly east sits the flush `35×24` **Bedivere's Clearing (`1,-1`, Node `l`)**—housing the optional Sir Bedivere Æther Event (`@`) and Poe-veiled (`%`) sightlines—continuing seamlessly east into the enclosed `24×19` **Campsite (`0,0`, Node `n`)** containing Bedivere's Field Cache (`C`), the Bog Campfire (`A`), his locked Relic Chest (`V`, unsealed by kindling `A`), and Bedivere's hidden Corpse (`S`, revealed after opening `V`).
- **North (`Supply Camp` → `Upper Corridor` → `Bell Tower` / `e` / `d` / `c`)**: Heading north through **Outskirts Supply Camp** reaches the **Upper Corridor**, branching west via **Ruined Bell Tower** to **Northwest Drowned Chapel (`1,2`, Node `d`)**, north to **Northern Keep / Sunken Watchtower (`2,-2`, Node `e`)**, and east through **Upper Corridor Junction (`bog_upper_junction`)** to **Far-East Sunken Reliquary (`-1,2`, Node `c`)** and **Bog Path Lantern Clearing (`0,-2`)**.
- **West (`2,2` → `f` → `g` / `h`)**: West/north across the **Flooded Cathedral Courtyard (`2,2`)** directly into **Cathedral Main Floor (`5,0`, Node `f`)**, which descends West into the **4-Floor Cathedral Undercroft (`dng_undercroft`, Node `g` → `2,1` Lady of the Lake Arena)** and connects South to **Cathedral Graveyard (`4,2`, Node `h` → `6F` Sunken / Cathedral Crypts `dng_looping` & southwest Graveyard Path to Border Town West Gate)**.
- **South (`3,2` → `3,0` → `Forward Raid Camp` / `Overlook` / `East Ravine` / `Mire Clearing` / `b` / `j`)**: Flush south from Dropsite sits the `24×20` **Old Cathedral Path (`3,2`)**—with a crossroads Wayfarer Lantern `L` and a hidden southeast ruined alcove cache (`lCl`)—continuing flush south into the `35×27` **Border Town Gate Approach (`3,0`)** (west to Southern Mud Causeway `0,1` → Submerged Causeway `1,1`; locked south **Rusted Gate** into **Border Town Plaza `4,0`, Node `j`**; fortified southeast house with chasm pitfall `___` and lantern cache `lC`; northern clearing cache carrying a backup **Rusted Gate Key**). Branching flush east across rows `9–12` enters the `35×23` **Forward Raid Camp (`bog_raid_camp`)**, an orc stronghold with a northern corrosive moat (`___`), pitfall choke points, and a palisaded supply cache (`dungeon_key`), feeding east to **Mire Escarpment Overlook** and south straight into **East Ravine (`bog_orc_p1..p4`)** → **Mire Clearing (`bog_orc_mc1..mc3`)** → **Southeast Ravine (`1,0`, Node `b`, Orc War-Chief mini-dungeon that unseals Albion Prison `k`)**.

Many vertical Bog causeways, monastic approaches, and ravine descents traverse **Volumetric Stair Prefabs** (`/` terrain tiles mapped to the Bog tileset's 4-way overworld and stone stair sprites with forgiving diagonal corner-sliding): overworld corridor sets feature **one signature stair chunk per set** by default (with additional stair chunks reserved strictly for curated enemy ambushes or hidden `'C'` supply caches), while all four Bog Mini-Dungeons and the Cathedral/Sunken Crypts weave `T1–T5` tiered stair connectors and chasm flanks (`_`, dealing `20%` Frame Integrity damage and recovering the pilot at the nearest dry landing).

The air is thick with æther. The water is not the æther's doing, but it is dangerous in its own right: **bog water is corrosive**. It eats armor, and it does not care who is standing in it. That includes the things hunting you. The marsh lies inside Belldor's æther fog, so the two overlap here, but they are separate things. The bog is not æther, and not every stretch of fog holds bog water.

**Your First Campfire, Lanterns, Shrines, Boss Return Campfires, Death Reset & Full Enemy Respawn.** Pilot character leveling is locked at **Level 1** when your drop-pod touches down at the **Dropsite (`-3,0`)**. Following the causeway **East** to the **Bog Campfire (`0,0`, Node `n`)** and attuning it (`first_campfire_found = true`) unlocks feat-driven character leveling from **Level 1 to Level 20**—Character Level directly equals the pilot's active socketed Feats (`1–20`), while investing Gemstones into Pilot Disciplines unlocks Feat Tiers `I–V`. **Lighted Campfires (`A`)** and **Wayfarer Lanterns (`L`)** outside dungeon/mini-dungeon entry doors and overworld landmarks act as permanent cartographic anchors: once lit, both **permanently pin their landmark and preserve their entire room or Bog sector on the Local Mini-Map** across rests, deaths, and Æther Fog shifts (with amber Campfire markers and cyan Lantern markers strictly separated). Wayfarer Lanterns also form a **two-way non-resting beacon link** with Campfires: from any Campfire's **Planet Map** travel menu, a dedicated **Lit Wayfarer Lanterns** section beneath Kindled Campfires lets you warp directly beside any lit Lantern on the planet, and from any lit Lantern you may return to your last Campfire—relocating in place without healing, venting heat, or respawning enemies. **Local Shrines (`H`, `26` total)** sit strictly inside each multi-floor dungeon's safe **`B1F` floor-entry buffer** (`5` Shrines) and in the dedicated **safe, enemy-free `16×12` pre-boss Shrine buffer room** directly before every boss arena (`21` Shrines across all 5 multi-floor dungeons/descents and all 4 Bog Mini-Dungeons; scrubbed from all hostile gatehouses, `B2F+` entry buffers, Spoke Keeps, and boss arenas)—auto-kindling when you enter with the Poe companion so respawns place you safely in the sanctuary buffer before re-engaging (offering a choice between the Local Shrine or Last Campfire on death). Using **`Extract to Surface`** at any multi-floor dungeon conduit returns you directly to that dungeon's **`B1F` starting shrine** while preserving current floor progress until you rest or re-enter. Defeating **any boss and its arena hostiles** (Mini-Dungeons, Bog Relic Knights, Spoke Keeps, Inner Citadel, multi-floor Dungeon/Descent bosses, Deep-Fog Dungeon guardians, or the Lady of the Lake)—on **both first-time and repeat kills**—ignites a centered **blue Return-to-Entrance campfire** (sharing the Campfire stone-and-log asset with an animated cobalt-blue flame and blue-tinted room lighting) that warps you directly outside that dungeon's or mini-dungeon's entrance doorway. Boss-arena **Reliquary Chests (`V`) and Caches (`C`)** sit directly beside the centered blue campfire and remain completely hidden during combat until the boss falls, appearing beside the fire on defeat (and displaying in their opened state if already looted on an earlier run). Resting at any Campfire or rebooting after death restores all defense layers and vents heat while **respawning every hostile enemy and boss across the world** (extinguishing transient boss return campfires and re-hiding boss chests until the next kill); transitioning between dungeon floors or warping via Lanterns never restores HP, armor, shields, energy, or heat. On player death, **every dungeon** resets independently while **major world progression gates**, **unlocked Descent depths**, **lit Lantern & lighted Campfire pins**, and **opened treasure chests/caches** stay preserved. All bosses may be fought repeatedly, but unique **boss drops** (Knight Relics, Scabbard of Avalon, Grail Fragments, Knight's Oath, Forge blueprints, guaranteed boss gear, gemstones, Sovereign Seals, and boss keys) drop **strictly once**—repeat kills award Scrap only.

**What lives here**

- **Orc pairs.** Orcs deploy in terrain-fit Warrior + Scout squads across causeway chokes and ruined pillars. The Warrior holds the choke, shatters sustained blocks with crimson-telegraphed guard-break slams, and fires dorsal salvos when kited. The Scout takes cover behind ruins, fires suppression fans against charging or dashing targets, and retreats behind the Warrior to heal if hurt.
- **The Bog Wurm Brood (`Bog Wurm`, `Bog Wurm Queen`, `Bog Wurm Hivelord`).** Snake-like hybrids of machine and flesh with glowing ætheric veins running through their mechanical coils. Standard **Bog Wurms** ambush from corrosive water channels (`~`) with mire surges and anti-block corrosive spit; the armored **Bog Wurm Queen** presides as a mini-boss over the Sunken Reliquary (`-1,2`), mid-Crypt vaults, Bog Shrines, and off-path mire nests (`8,42`) with acid barrages and brood calls; and the colossal **Bog Wurm Hivelord** serves as the dedicated apex boss of **Albion Prison B2F (`prison_f2_r4`, Node `k`)** south of Border Town (`4,0`), commanding velocity-led barrages, abyssal slams, and Phase-2 brood escalations. All three tiers obey the unified `10.0s` no-damage Class II shield standby rule.
- **The Structured Bog Mini-Dungeons (`b`, `c`, `d`, `e`) & The Three `24×24` Camelot Knight Archetypes.** Each of the four Bog campaign sites (**Southeast Ravine Orc Outpost** at `1,0` [`b`], **Far-East Sunken Reliquary** at `-1,2` [`c`], **Northwest Drowned Chapel** at `1,2` [`d`], and **Northern Keep / Sunken Watchtower** at `2,-2` [`e`]) is reached via a dedicated approach gauntlet (4-room approaches for the three Knight sanctums; 4-room East Ravine + 3-room Mire Clearing for the Orc Outpost) leading into a **6-room walled mini-dungeon** (entered through an explicit walled gatehouse with a sealing gate `G`—no hostile-room Shrine—and concluding in a **safe, enemy-free `16×12` pre-boss Shrine buffer room** with `H` [`bog_orc_d4`, `bog_perc_d6`, `bog_tris_d6`, `bog_bors_d6`]) and finishes in a large **`3×3`-chunk (`28×24`) boss arena** (with no internal `H` tile). Named Grail Knights appear strictly as full-scale bosses inside their three Bog relic sanctums (`-1,2`, `1,2`, `2,-2`), while every non-boss knight encounter in Belldor deploys one of **three `24×24` boss-variant Camelot Knight archetypes** wielding custom variants of their boss's Magitech kit with elite stats and signature boss maneuvers (and **no Phase-2 enrage**): **Camelot Phalanx Knight (`camelot_knight`, Percival line — Pike, Scutum & Corona)** anchoring `bog_perc_*` and Border Town garrisons, **Camelot Duelist Knight (`camelot_duelist_knight`, Tristan line — Bastard Sword & Buckler)** guarding `bog_tris_*`, and **Camelot Siege Knight (`camelot_siege_knight`, Bors line — Bastard Sword, Tower Shield & Ward Mote)** guarding `bog_bors_*`, combining into mixed squads across Albion Prison, Undercroft, Sunken Crypts, Cathedral, Spoke Capitals, Waygate Depths, and Æther Fog. The three relic sanctums hold the bosses guarding Bedivere's list: **Sir Percival & the Bog Wurm Queen** at `-1,2` (`c`, drops *Tarnished Grail Chalice*), **Sir Tristan** at `1,2` (`d`, drops *Broken Spur of Camlann*), and **Sir Bors & Mire Chieftain Gorgath** at `2,-2` (`e`, drops *Vial of Avalon Dew*).

**The Poe.** Resting ("sleeping") at the **Bog Campfire (`0,0`, Node `n`) for a 2nd time** spawns **The Poe** (`bog_poe`), a small floating lantern-spirit drawn to the embers. Helping it earns its companionship: it automatically kindles **Local Shrines (`H`)** inside safe dungeon entry buffers and pre-boss Shrine buffers, enables lighting overworld **Wayfarer Lanterns (`L`)**, reveals what hides beneath the corrosive water, and reads the Æther Fog.

**Bedivere & the Enclosed Campsite (`1,-1` → `0,0` & `bedivere_instance`).** Immediately east of the Dropsite lies **Bedivere's Clearing (`1,-1`, Node `l`)**, where a dormant Æther Event (`@`) lets pilots challenge the animated two-bar (`200 + 200` HP) echo of **Sir Bedivere (`bedivere_knight`)**—a Camelot Vanguard & Cataphract wielding `HL-310 Sarissa Pike`, `Knightly Heater Shield` (upgraded to `TI-400 Aegis Scutum` on Hard Lv 25), and `TI-350 Radiant Corona`. Exhausting Bar 1 forces him to cast aside his physical shield and escalate to a two-handed `1.40×` tempo Phase 2; defeating him converts his arena anchor (`K`) into a permanent Wayfarer Lantern (`L`) and unlocks repeatable 4-tier trials (`Discover` Lv 15, `Norm` Lv 20, `Hard` Lv 25 with `25` feats & Over-Torque Heat, `Hell` `2×` Lv 20) inside the isolated **`bedivere_instance`** arena. Beyond Bedivere's Clearing sits the enclosed **Campsite (`0,0`, Node `n`)**: its field supply cache (`C`) retains Bedivere's classic heirloom kit (*Bedivere's Sword*, *Bolt Caster*, *Bedivere's Heater*, and *1× Demantoid Flask*); kindling the Bog Campfire (`A`) unseals the locked Relic Chest (`V`) granting the **Rusted Gate Key**, **Bedivere's List** of three offering relics (*Tarnished Grail Chalice*, *Broken Spur of Camlann*, and *Vial of Avalon Dew*), **Bedivere's Note**, and three Codex Dossiers—and reveals **Bedivere's Corpse (`S`)**, where choosing to loot his **signet ring** carries lasting consequences in Border Town.

### Stage 2: Belldor Outskirts — Border Town, Cathedral Complex & Albion Prison (Levels 3–6)

Border Town (`4,0`, Node `j`) and the Cathedral Complex (`5,0` / `4,2` / `dng_undercroft` / `dng_looping` / `dng_albion_prison`) form the southern and western half of **Belldor → Outskirts**, standing between the Bog and Albion's interior. No one governs it, and no part of it is safe.

**The sickness.** Everyone here suffers from **grail sickness**. Some people are calm enough to trade. Some will turn on you if you linger. Some are feral and attack on sight. Which is which is not always obvious.

**The ring.** Knights' loyalists in town see anyone carrying Bedivere's ring as a grave robber. If you took it, loyalist merchants will not deal with you, and some will attack outright. Non-loyalists don't care either way.

**The Outskirts Town, Cathedral & Multi-Floor Dungeon Network**

| Sector | What it is |
| --- | --- |
| **Border Town Plaza (`4,0`, `40×30`, Node `j`)** | Seamless multi-chunk town grid with five active gates: **North Bog Gate** from `3,0`, **Northwest Cathedral Gate** to `5,0`, **West Graveyard Gate** to `4,2`, **South-Central Prison Gate** into **2F Albion Prison (`prison_f1_r1`, Node `k`)** *(strictly gated by defeating the East Ravine Orc War Chief `first_orc_party_cleared`)*, and **East Albion Gate** to `6,0`, plus **The Forge** (interactive **Cyclopean Forge Anvil `F`** opening the unified 4-tab Forge menu + 4 stationed Cyclopean Dwarf Vendors), **Garrison Armory**, **Quartermaster Market Hall**, **Travellers' Cloister**, Town Torches (`T`), and central Campfire Waystation (`A`). |
| **Cathedral Main Floor (`5,0`, `20×15`, Node `f`)** | Open vaulted Cathedral crossroads connecting **East** to the Flooded Cathedral Courtyard (`2,2`), **South** to the Cathedral Graveyard (`4,2`) and Border Town NW Gate (`4,0`), and freely **West** into the **4-Floor Cathedral Undercroft (`und_f1_r1`)**. *(The legacy 3-Knight Cathedral Sanctum `cath_d1..cath_boss` has been retired.)* |
| **Cathedral Undercroft (`dng_undercroft`, 4F Fixed-Depth Dungeon · 15 Undercroft Rooms + `2,1` Arena = 16 Map Rooms, Node `g`)** | Four-floor fixed-depth subterranean Cathedral dungeon (`und_f1_r1..und_f4_buf`, `15` dungeon chambers + `2,1` Arena in `map_cathedral_undercroft`) entered freely West from `5,0` (outside Lantern `L`), built with **safe enemy-free `16×12` floor-entry buffers** (`H` on B1F only), **`24×18` combat & switch chambers**, **safe `16×12` pre-boss Shrine buffers (`H`)**, and **`28×24` boss arenas** (no internal `H`), terminating South from B4F pre-boss Shrine buffer (`und_f4_buf`) directly into the `40×30` **Lady of the Lake Arena (`2,1`)**. |
| **Cathedral Graveyard (`4,2`, `20×15`, Node `h`)** | Directly **South** of Cathedral `5,0` and **West** of Border Town `4,0`. Houses the Ossuary switch (`2`), outside Wayfarer Lantern (`L`), and the exclusive entrance conduit (`Q`) into the **6-Floor Cathedral Crypts (`dng_looping`, Node `i`)**. |
| **Cathedral Crypts (`dng_looping`, 6F Fixed-Depth Dungeon · 33 Rooms, Node `i`)** | Expanded 6-floor (`B1F–B6F`, `33` rooms) fixed-depth dark stone & mire dungeon descending exclusively beneath Cathedral Graveyard (`4,2`), featuring safe `16×12` floor-entry buffers on every floor (`H` on B1F only), `24×18` combat/vault/puzzle halls, safe `16×12` pre-boss Shrine buffers (`H`) before every boss, `28×24` boss arenas, isolated per-dungeon progress, and task-gated vaults. |
| **Albion Prison (`dng_albion_prison`, 2F Fixed-Depth Dungeon · 10 Rooms, Node `k`)** | Two-floor fixed-depth iron-barred subterranean prison (`prison_f1_r1..prison_f2_r4`, `10` rooms) entered South from Border Town (`4,0`, South Prison Portcullis) once the East Ravine Orc War Chief (`1,0`) is defeated; opens every floor with a safe `16×12` entry buffer (`H` on B1F only), expands combat cellblocks to `24×18`, places safe `16×12` pre-boss Shrine buffers (`prison_f1_buf`, `prison_f2_buf`) before both `28×24` boss arenas, and culminates in B2F against the **Bog Wurm Hivelord (`bog_wurm_hivelord`)**. |
| **Sunken Spire (`dng_linear`, 4F Descent · 20 Rooms) & Cathedral Ring (`dng_roundhouse`, 2F Descent · 22 Rooms)** | Escalating multi-floor **Descents** accessed strictly from their respective Spoke Keep conduits: **Sunken Spire** from **Joyous Gard (`9,-1`, Dolorous Spire Conduit)** and **Cathedral Ring** from **Caer-Usk (`8,1`, Chapel Perilous Conduit)**. Both feature safe `16×12` floor-entry buffers (`H` on B1F only), `24×18` combat/ring chambers, safe `16×12` pre-boss Shrine buffers (`H`), and `28×24` boss arenas, tracking unlocked Depth independently (`maxUnlockedDepth = 1` initially) with no healing between floors. |

**Orc raids (`v2.2.4`).** Automatic Border Town raids open with a `60`-second twilight/torch-snuff warning before the war horn sounds, the screen pulses red, and the exit back to the bog seals until the raid is repelled. After surviving your first raid, talking to **Border Town Guards** or **Quartermaster Garrick** lets you trigger repeatable manual raids (`5`-second torch-snuff warning → Wave 1); defeating **Mire Chieftain Gorgath** (`2,-2`) permanently halts automatic raids while keeping manual guard-triggered raids available. During raids, Orc raiders prioritize **Player first → Militant Guards second → open-street Civilians last** (ignoring sheltered indoor vendors), immediately lock onto the player when struck or in combat range, and navigate Border Town's walls and doorways via corner-safe BFS grid pathfinding while non-combative civilians flee indoors for shelter.

**The Three Bog Relic Knights (`c`, `d`, `e`)**

| Knight | Fights as | What to expect |
| --- | --- | --- |
| **Percival**, Phalanx Guardian (`-1,2`, Node `c`) | A guardian wielding `HL-310 Sarissa Pike`, `TI-400 Aegis Scutum`, and `TI-350 Radiant Corona`. A shield wall that has to be flanked or broken, with a gap-closing charge and radial `Corona Pulse`. | Guards the *Tarnished Grail Chalice* (`#1`) beside the Bog Wurm Queen in the Far-East Sunken Reliquary; his Class II Radiant Corona obeys the unified `10.0s` no-damage standby rule. |
| **Tristan**, Dawnblade Duelist (`1,2`, Node `d`) | A swift Camelot duelist wielding `HL-110 Dawnblade` and `TI-110 Aegis Buckler` in `S-04 Knightly Bastard` posture. Circles behind his frontal buckler guard and punishes swings with counter-lunges and radiant beam-cleaves. | Guards the *Broken Spur of Camlann* (`#2`) in the Northwest Drowned Chapel west of the Ruined Bell Tower. |
| **Bors**, Siege Bulwark (`2,-2`, Node `e`) | A relentless brawler wielding `Bastard Sword`, `Aegis Pavise Tower Shield`, and `CL-150 Ward Mote` who guards frontal volleys and shatters blocking targets with high-impulse guard-break slams. | Guards the *Vial of Avalon Dew* (`#3`) beside Mire Chieftain Gorgath in the Northern Keep above the Upper Corridor (defeating Gorgath also ends automatic Border Town raids). |

Defeating the corrupted Grail Knights drops their offering relics for **The Lady of the Lake** as well as the **Camelot Knight Errant Armor Blueprint** (`Set 12`) to craft at the Cyclopean Master Crafter inside The Forge.

### Stage 3: Albion Heartland Citadel & The Four Open Spoke Capitals (`Regions 2–6`)

Beyond the Crypt Descent and the East Albion Gate (`6,0`) lies **Albion**, the central heartland castle-city of Belldor, anchored by four open satellite capitals whose Knight Keeps guard the **Four Sovereign Seals** required to enter the **High Keep of Pendragon**:

| Region & Spoke | Capital & Knight Keep | Guardian Knight & Sovereign Seal |
| --- | --- | --- |
| **Albion Outer Wards (`belldor_albion_outer`)** | **The Causeway Gate**, **The Artisan Bailey** (Cyclopean Dwarf Forge), **The Tournament Lists**, and **The Round Table Concourse** (Belldor Colossal Waygate `Q`). | Open upon arrival from Border Town / Crypt Descent. |
| **West Spoke (`belldor_caer_usk`)** | **Caer-Usk** ▸ **The Chapel Perilous** *(Aqueduct Hold)* | **Sir Pellinore & The Questing Beast** · Grants **`seal_legion`** (`1/4` Sovereign Seals). |
| **Southwest Spoke (`belldor_tintagael`)** | **Tintagael** ▸ **Tower of the Red Launds** | **Sir Gareth** · Grants **`seal_tide`** (`2/4` Sovereign Seals). |
| **North Spoke (`belldor_carduel`)** | **Carduel** ▸ **The Green Chapel Hold** | **Sir Gawain** · Grants **`seal_north_march`** (`3/4` Sovereign Seals). |
| **East Spoke (`belldor_joyous_gard`)** | **Joyous Gard** ▸ **The Dolorous Tower** | **Sir Lancelot** · Grants **`seal_white_tower`** (`4/4` Sovereign Seals). |
| **Albion Inner Citadel (`belldor_albion_citadel`)** | **Castle of Maidens** ▸ **The High Keep of Pendragon** | Unlocks once all 4 Sovereign Seals are broken; guarded by **Sir Galahad** (`galahad_cleared`) and **King Arthur** (`arthur_defeated`). |

---

## Part V — Secrets

Some of what Belldor holds is not on the main road.

- **Bedivere's list & The Lady of the Lake (`5,0 → dng_undercroft → 2,1`).** The three offering relics on Bedivere's numbered vellum list drop once from the three boss-gated Belldor Outskirts sanctums: **Tarnished Grail Chalice (`#1`)** from **Sir Percival & the Bog Wurm Queen** (`-1,2` *Far-East Sunken Reliquary*, Node `c`), **Broken Spur of Camlann (`#2`)** from **Sir Tristan** (`1,2` *Northwest Drowned Chapel*, Node `d`), and **Vial of Avalon Dew (`#3`)** from **Sir Bors & Mire Chieftain Gorgath** (`2,-2` *Northern Keep / Sunken Watchtower*, Node `e`). Entering West from **Cathedral Main Floor (`5,0`, Node `f`)** descends through the **4-Floor Cathedral Undercroft (`und_f1_r1..und_f4_buf`, Node `g`)** directly into the `40×30` **Lady of the Lake Arena (`2,1`)**. Offering all three relics at the **Æther Event summoning conduit** (`@` / `2,1` ritual node, glowing with a Waygate-matched cyan-violet aura, ripples, and rising wisps) awakens **The Lady of the Lake**—who drops **The Scabbard of Avalon** for **Excalibur** on your first victory (and Scrap only on repeat kills).
- **Hidden caches** in the border town and bog offshoots hold blueprints, components, and gemstones, and every piece of gear in this game has to be found, crafted or earned.

---

## Part VI — After Belldor

By the time you are done here, you will have everything the game has to teach. Your frame, your weapons and your skills are all yours. From then on, progress is about **how** you fight and not how strong you are. A new weapon moves differently and does not hit harder, and different worlds ask different things of the same pilot.

**More to come:**

- **The Orc Encampment** where the raids begin.
- **The deep dungeon** beneath the border town, and the **Camelot waygate**.
- **Camelot's interior** beyond the gate.
- **The other worlds**: Tyrranus, Orion, Novarin, Chyme, Golem, New Novarin and Sin, plus the minor and unstable worlds.
- **Æther incursions.** Pilots can project their mechs across the æther into other pilots' worlds, as defenders or as attackers. The first incursion is an opt-in event somewhere after Belldor, and you can switch back out at any time with no penalty.
- **Queued 3v3 and 5v5 modes**, unlocked by exploration rather than level.
- **The truth about the pilots**, the waygates and the tuning crystals.

> The truth is not lost. It is unfolding.

---

## Master Design Gaps & `TODO` Ledger (`v2.2.5` Audit)

*Consolidated index of doc-vs-code design gaps tracked in Markdown (per `docs/CODE_RULES.md §1`, no `TODO` comments are placed in `.ts`/`.tsx` source files).*

| ID | Area / Doc | Status | Summary & Live Code Truth |
| --- | --- | --- | --- |
| `OD-KIT-01` | Starting Kits (`INDEX.md`, `README.md §4.1`) | `TODO` | **Phantom Recon (`Rogue`)** starts at `44/136 WT (32%, Medium)` rather than `Light (≤30%)`; **Fortress Siege (`Marauder`)** starts at `155/164 WT (95%, Heavy)`. Decide whether to trim starting weight / raise capacity or update kit role copy. |
| `OD-EQ-01` | `EQUIPMENT_AND_FEATS.md §13` | `TODO` | **`Knight's Oath`** item text says `+25%` vs. Camelot, feat `gainDescription` says `+10%` vs. Camelot, and runtime `modifiers` apply flat `{ damageMult: 1.06, heatVentMult: 1.08 }` with no faction check. |
| `OD-EQ-02` | `EQUIPMENT_AND_FEATS.md §13` | `TODO` | **`medusas_head`** companion relic for `leg_aegis` is not yet registered in `ITEM_REGISTRY` (awaiting Tyrranus Gorgon encounter). |
| `OD-EQ-03` | `EQUIPMENT_AND_FEATS.md §13` | `TODO` | **`ACTION_MODIFICATION_CATALOG` (`15` mods)** lacks a dedicated stat-sheet table separate from the `13` Action 6 Tactical Utilities in §4. |
| `OD-EQ-04` | `EQUIPMENT_AND_FEATS.md §13` | `TODO` | Retire any external design-sheet references to obsolete item IDs replaced by live `ITEM_REGISTRY` entries. |
| `OD-INR-08` | `INERTIA_SYSTEM.md §11` | `TODO` | Per-attack restitution (bounce) remains deferred/low-priority. |
| `OD-INR-11` | `INERTIA_SYSTEM.md §11` | `TODO` | Header comment on line 21 of `systems/inertiaSystem.ts` omits `knockdown` (runtime implements all 5 outcome bands). |
| `OD-DOC-01` | `docs/CODE_RULES.md §12` | `TODO` | Referenced standalone `docs/OPEN_DECISIONS.md` does not exist; decide whether to create it or keep cross-area decisions in `CODE_RULES.md §12`. |
| `OD-DOC-02` | `docs/CODE_RULES.md §12` | `TODO` | `8` Orion `database/` imports reference `systems/` outside the pure-catalog/actor allowlist (`exterior_armor_harmonics.ts`, 3 quest items, 2 progression files, `database/world/index.ts`). |
| `OD-DOC-03` | `docs/CODE_RULES.md §12` | `TODO` | `39` Orion source files exceed the 1,000-line guideline. |
| `OD-DOC-04` | `docs/CODE_RULES.md §12` | `TODO` | Pre-existing Minuteman → Orion import in `src/App.tsx` (`graphicsSettingsStore`). |

---

*Project Orion — Index (`src/cartridges/orion/docs/INDEX.md`)*
