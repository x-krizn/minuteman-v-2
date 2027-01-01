# Project Orion — Pilot's Field Manual & Encyclopedia

*A player's guide to the Shattered Worlds, magitech mech combat, classless frame engineering, and the road through Belldor.*

---

## 📑 Master Index (Table of Contents)

1. **[The Short Version](#1-the-short-version)**
2. **[Controls, HUD & Pilot Satchel Guide](#2-controls-hud--pilot-satchel-guide)**
   - [2.1 Handheld, Keyboard & Gamepad Controls](#21-handheld-keyboard--gamepad-controls)
   - [2.2 Reading the Minimal HUD & Typography Scale](#22-reading-the-minimal-hud--typography-scale)
   - [2.3 The Pilot Satchel (5 Consolidated Tactical Tabs)](#23-the-pilot-satchel-5-consolidated-tactical-tabs)
3. **[Combat Mechanics: Three Defense Layers & Inertia Physics](#3-combat-mechanics-three-defense-layers--inertia-physics)**
   - [3.1 The Golden Rules of Combat](#31-the-golden-rules-of-combat)
   - [3.2 The Three Defense Layers (`Three-Class Shields v2.1.4 → Armor → Frame`)](#32-the-three-defense-layers-three-class-shields-v214--armor--frame)
   - [3.3 Weight, Momentum & Stability (`Inertia Physics`)](#33-weight-momentum--stability-inertia-physics)
   - [3.4 The Charge Triangle & Ranged Recoil](#34-the-charge-triangle--ranged-recoil)
4. **[Building Your Mech (`Pilot → Frame → Equipment`)](#4-building-your-mech-pilot--frame--equipment)**
   - [4.1 Six Starting Loadout Kits (Classless Architecture)](#41-six-starting-loadout-kits-classless-architecture)
   - [4.2 The Three Layers of a Build](#42-the-three-layers-of-a-build)
   - [4.3 Mech Doll (`LOADOUT`) vs. Modification Workbench (`ARMORY`)](#43-mech-doll-loadout-vs-modification-workbench-armory)
   - [4.4 The Nine Gemstones & Six Combat Disciplines](#44-the-nine-gemstones--six-combat-disciplines)
   - [4.5 Load Weight Brackets & Zero-Sum Trade-Offs](#45-load-weight-brackets--zero-sum-trade-offs)
   - [4.6 Pilot Level 1–20 Progression & Feat-Driven Leveling Law (`v2.2.1`)](#46-pilot-level-120-progression--feat-driven-leveling-law-v221)
5. **[The Shattered Worlds (`u00`), Three-Tier Maps & Æther Fog Navigation](#5-the-shattered-worlds-u00-three-tier-maps--æther-fog-navigation)**
   - [5.1 Lore: Waygates, Tuning Crystals & The Pilots](#51-lore-waygates-tuning-crystals--the-pilots)
   - [5.2 The 20 Worlds of the `u00` Cosmos](#52-the-20-worlds-of-the-u00-cosmos)
   - [5.3 Three-Tier Map Architecture (`Local Mini-Map`, `Campfire Planet Map`, `Waygate Æther Map`)](#53-three-tier-map-architecture-local-mini-map-campfire-planet-map-waygate-æther-map)
   - [5.4 Navigating the Æther Fog & Campfire Rest Lifecycle](#54-navigating-the-æther-fog--campfire-rest-lifecycle)
6. **[The Road Through Belldor (Campaign Field Guide)](#6-the-road-through-belldor-campaign-field-guide)**
   - [6.1 Stage 1: The Bog (Levels 1–2 · Expanded `62×50`-Chunk / 66-Room Belldor Outskirts Expanse)](#61-stage-1-the-bog-levels-12--expanded-6250-chunk--66-room-belldor-outskirts-expanse)
   - [6.2 Stage 2: Camelot Border Town (`40×30` 5-Gate Seamless Settlement), Civilian Survival AI & Victory Map Reveal (Levels 3–6)](#62-stage-2-camelot-border-town-4030-5-gate-seamless-settlement-civilian-survival-ai--victory-map-reveal-levels-36)
   - [6.3 Stage 3: Fixed-Depth Dungeons, Escalating Descents, Lady of the Lake & Boss Return Flames](#63-stage-3-fixed-depth-dungeons-escalating-descents-lady-of-the-lake--boss-return-flames)
   - [6.4 Stage 4: Albion Heartland Hub, Four Open Spoke Capitals & The Inner Citadel (Levels 6–10)](#64-stage-4-albion-heartland-hub-four-open-spoke-capitals--the-inner-citadel-levels-610)
7. **[Complete Equipment, Weapons, Hardware & Items Reference](#7-complete-equipment-weapons-hardware--items-reference)**
   - [7.1 All 133 Registered Weapons Across the 8 Weapon Classes (`72 Custom` + `9 Field Legacy` + `44 Magitech` + `2 Bedivere Heirloom Uniques` + `6 Legendary` + `3 Lore-Bound Relics`)](#71-all-133-registered-weapons-across-the-8-weapon-classes-72-custom--9-field-legacy--44-magitech--2-bedivere-heirloom-uniques--6-legendary--3-lore-bound-relics)
   - [7.2 All 65 Bespoke Weapon Modification Components (`33 Crafted` + `32 Looted`)](#72-all-65-bespoke-weapon-modification-components-33-crafted--32-looted)
   - [7.3 Core Frame Platings (`10 Coreplates`) & Cyclopean Dwarf Forge Armor Blueprints (`4 Blueprints` · `12 Recipes`)](#73-core-frame-platings-10-coreplates--cyclopean-dwarf-forge-armor-blueprints-4-blueprints--12-recipes)
   - [7.4 Core Systems, Reactors (`11 Modules`) & Parallel `0G` Reactor Sub-Systems (`15 Modules`)](#74-core-systems-reactors-11-modules--parallel-0g-reactor-sub-systems-15-modules)
   - [7.5 Tactical Utility (`Action 6`), Assignable Hardware/Reactor Trigger Modules & Mobility Kit `[B]` (`13 Modules` + Built-In Mobility Kit)](#75-tactical-utility-action-6-assignable-hardwarereactor-trigger-modules--mobility-kit-b-13-modules--built-in-mobility-kit)
   - [7.6 Head Dome Plates (`10`), Optics (`9`) & Battlefield Sensory Arrays (`16`)](#76-head-dome-plates-10-optics-9--battlefield-sensory-arrays-16)
   - [7.7 Arm Aperture Plates (`10`), Arm Actuators (`9`) & Leg Striders (`9`)](#77-arm-aperture-plates-10-arm-actuators-9--leg-striders-9)
   - [7.8 The 9 Canonical Gemstones (Per-Slot Harmonics & 3-Tier Combos), Belt Flasks, Consumables, Currencies & Quest/Relic Items](#78-the-9-canonical-gemstones-per-slot-harmonics--3-tier-combos-belt-flasks-consumables-currencies--questrelic-items)
8. **[Complete Canonical Feats & Martial Codices Catalog (`v2.2.0` 5-Tier Martial Spine)](#8-complete-canonical-feats--martial-codices-catalog-v220-5-tier-martial-spine)**
   - [8.0 Twelve Golden Rules (`P-01`–`P-12`), Two-Domain Taxonomy & Explicit Stealth / Non-Blocking Ranged Policies](#80-twelve-golden-rules-p-01p-12-two-domain-taxonomy--explicit-stealth--non-blocking-ranged-policies)
   - [8.1 Tree 0: Mobility & Thrusters (`MOBILITY KIT [B]` Spell-Focus · `15 Nodes` · `0.1`–`0.15`)](#81-tree-0-mobility--thrusters-mobility-kit-b-spell-focus--15-nodes--01015)
   - [8.2 Tree 1: Frame Loading & Equipment Clearance (`Passive Structural Mods · 12 Nodes` · `1.0`–`4.2`)](#82-tree-1-frame-loading--equipment-clearance-passive-structural-mods--12-nodes--1042)
   - [8.3 Tree 2: Structural & Barrier Systems (`11 Nodes` · `2.0`–`2.V2`)](#83-tree-2-structural--barrier-systems-11-nodes--202v2)
   - [8.4 Tree 3: Reactor Thermal & Output Regulation (`11 Nodes` · `3.0`–`3.V2`)](#84-tree-3-reactor-thermal--output-regulation-11-nodes--303v2)
   - [8.5 Tree 4: Optics, Telemetry & Signature Masking (`11 Nodes` · `4.0`–`4.V2`)](#85-tree-4-optics-telemetry--signature-masking-11-nodes--404v2)
   - [8.6 Tree 5: Hardpoint Bus & Fire-Control (`11 Nodes` · `5.0`–`5.V2`)](#86-tree-5-hardpoint-bus--fire-control-11-nodes--505v2)
   - [8.7 Domain I: Foundational Martial Disciplines (`25 Nodes` · `MD-1.1`–`MD-6.5C` & `MD-2.4` Gyro-Torque)](#87-domain-i-foundational-martial-disciplines-25-nodes--md-11md-65c--md-24-gyro-torque)
   - [8.8 Domain II: Historical Martial Codices (`18 Specialist IV → Grandmaster V Pairs` + `S-19` / `S-19B`) & Campaign Reward Feat](#88-domain-ii-historical-martial-codices-18-specialist-iv--grandmaster-v-pairs--s-19--s-19b--campaign-reward-feat)
   - [8.9 Emergent Historical Meta-Classes (`13 Archetypes`)](#89-emergent-historical-meta-classes-13-archetypes)
   - [8.10 Belldor Enemy Equipment, Tactical AI, Active Feats & Direct Salvage Drops](#810-belldor-enemy-equipment-tactical-ai-active-feats--direct-salvage-drops)

---

## 1. The Short Version

The worlds were once linked by waygates. Then something was taken that should have stayed, and the links began to drift. You are a **Pilot**: a being no world claims, immune to the corrosive æther between worlds, and able to bond with the war machines called **mechs**. Every faction wants you. None of them trust you.

In **Project Orion**, your mech does not walk—it glides across latent magic currents. Numbers on your pilot never inflate with level: a Level 1 mech and a Level 20 mech share the same `200` Frame Integrity and the same Base Combat Unit (`BCU = 54`) damage scale. Progression unlocks **new hardpoint slots, weapons, internal hardware, gemstone modifications, and feat synergies**—expanding *how* you fight rather than making your numbers bigger.

---

## 2. Controls, HUD & Pilot Satchel Guide

### 2.1 Handheld, Keyboard & Gamepad Controls

Project Orion can be played using the on-screen virtual handheld pad, keyboard, hardware gamepad, or mouse/touch inside menus.

| Input | Handheld Pad | Keyboard Key | Tactical Action |
| :--- | :--- | :--- | :--- |
| **Move / Aim** | 8-Way D-Pad / Stick | `WASD` / `Arrow Keys` | 8-directional Magic-Current glide movement and directional facing. |
| **A** | Face Button A | `Z` / `Space` | **Interact / Jump**: Context interaction at Waystations, Waygates, Caches, Switches, and NPCs; vertical jump over pitfalls and hazards when clear. |
| **X** | Face Button X | `J` / `C` | **Action 1 / Action 2**: **Ranged**: Tap/hold for primary salvo (`2×` magazine capacity) and double-tap for tactical reload/vent (Basic Attack is the *only* skill that reloads). **Bows**: Hold `[X]` to draw & charge a single high-velocity arrow (scaling damage, range, and heat), release `[X]` to fire. **Melee & Shields**: Never reload—tap/hold `[X]` to chain through fluid weapon-unique 2-to-5 step combo sequences (`1.25×` tip/edge sweetspot spacing). |
| **Y** | Face Button Y | `I` / `V` | **Action 3 / Action 4 (`Block` vs. `Parry` / Non-Blocking Ranged & Override)**: Tap for heavy tactical skill (`Action 3`); hold/press for `Action 4` governed by **`Rule P-10`** (`Mode A: Sustained Directional Block` vs. `Mode B: 0.34s Timed Parry` selected in `LOADOUT`, or Priority 1 *Balmung Gram Counter-Slash* / Priority 2 *Kaad Iron-Bind Grapple* & *Sanctified Palm*). **Pure Bows, Crossbows, and Casters never block on `Action 4`** (`isBlock: false`) and instead execute ranged or evasive counter-skills (*Flat-Limb Counter-Step*, *Stake-Line Backstep Volley*, *Cantabrian Snap-Vault*, *Pavise Bolt-Backstep*, *Astral Repulsion Pulse*, *Bombardier Blast-Backstep*). |
| **R** | Right Trigger | `E` / `U` | **Action 5 / Utility (`Action 6`)**: Tap to trigger off-hand, paired, or Heavy Finisher (`Action 5`); hold to trigger equipped Class Utility (`Action 6`). |
| **B** | Face Button B | `K` / `X` | **Booster Dash / Continuous Boost**: Tap for a high-impulse directional dash (`0.18s`); hold to sustain continuous boost (generates reactor heat). |
| **L** | Left Trigger | `Q` | **Target Lock (Tap) / Bound Action or Weapon Swap (Long-Press)**: Tap to lock/cycle hostile targets (double-tap to clear lock); **Long-Press (`0.26s`)** defaults to toggling active Back-Mounted Launcher (`slot3`) skill ownership / Weapon Swap, or executes any unlocked Weapon, Hardware, Reactor, or Utility action bound in `LOADOUT`. |
| **SELECT / SHIFT** | Pill Button | `Tab` / `Backspace` | **Pilot Satchel**: Opens the consolidated 5-tab single-focus tactical menu (`STATUS`, `LOADOUT`, `FEATS`, `MAP`, `CODEX`; `[L]` / `[R]` cycles tabs). |
| **START** | Pill Button | `Enter` | **System Menu**: Opens single-column Pause Menu, HUD Style toggle (`Full Tactical` vs. `Compact Retro`), Pilot Roster Save/Load (with **`ORION_<Character_name>.save` export** and **`.save` / `.json` import** on both the Title Load Game screen and Pause Pilot Roster), Local Mini-Map preview, and Options. |
| **DEV MODE** | Settings / Toggle | `F3` / `` ` `` | **Developer Mode Telemetry**: Toggles engine diagnostics, raw room/chunk coordinates (`[rx,ry]`, `CHK(x,y)`), numerical HP/Inertia gauges, and internal asset IDs. |

---

### 2.2 Reading the Minimal HUD & Typography Scale

```
┌─────────────────────────────────────────────────────────────────────────┐
│ [SHIELD BAR] ████████░░  (Layer 1: Three-Class Shield System v2.1)      │
│ [ARMOR BAR]  ███████░░░  (Layer 2: Physical Mitigation & Durability)    │
│ [FRAME HP]   ██████████  (Layer 3: 200 Fixed Structural Integrity)      │
│ [REACTOR]    ▓▓▓▓░░░░░░  (v2.1 Energy Bus, Pulse Tick, Net E/s & Heat)  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│      (Clean 160×144 Viewport · Transparent New-Item & Gem Toasts)       │
│                                                                         │
│                      [Slot 1] [Slot 2] [Slot 3] [Slot 4] [Slot 5]       │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Title Screen Build Stamp & Patch Notes (`v2.2.6`)**: The Title Screen displays the active build version (`v2.2.6`) directly beneath the Project Orion pixel logo in the top-left corner, and the **Patch Notes** menu (accessible from both the Title Screen and `[START]` Pause Menu) tracks every system update and tester guide.
- **Persistent Top-to-Bottom UI Flip Toggle (`UI: NORMAL / UI: FLIPPED`)**: Available in both **Settings (`AUDIO & HUD`)** and the **`[START]` Pause Menu**, flipping the combat HUD layout vertically so the defense/energy bars and skill deck swap between top and bottom edges to suit player preference (persisted in `orion_graphics_settings_v2`).
- **v2.2.6 Melee & Magitech Moveset Overhaul, Per-Hand Animations & Turbine Chains**: All 36 base melee functional types and 20 Magitech melee relics (plus `BD-20 Bedivere's Sword`) follow unified `BCU = 54` combo (`56/62/70`) and skill (`29/39/48/61`, `31/42/52/66`, `35/47/58/74`) budgets across four distinct class pillars (**Blades: Curved**, **Blades: Straight**, **Spears** with a hard reach floor and `< 18px` point-blank softener, and **Impact & Axes**). Multi-hit `Actions 2–5` play out with weight-paced pauses, attacking with one hand leaves the idle hand in a natural ready/guard pose with hand-specific torso lean and recoil, and turbine blades (`S-2`, `S-9`) trail thin curved chains during tethered throw-and-return strikes.
- **Minimal HUD by Design (Transparent New-Item & Gem Toasts Only)**: Room coordinates (`[rx,ry]`), chunk indices (`CHK(x,y)`), off-path distances, raw physics numbers, and generic pop-up banners are excluded from the live gameplay HUD so your view stays focused on enemy telegraphs, lighting, and terrain hazards. Crisp, **transparent-background** HUD notifications appear beneath the defense bars strictly for **first-time item/weapon/blueprint/relic discoveries** and **every gemstone pickup**. World object descriptions live inside the **`Inspect`** context menu option—and inspecting any unopened chest, cache, or fallen scout once grants a **35% chance for 1 bonus item** when opened. When equipping a Class II Energy Shield, the top-left `ESHD` bar displays live Standby wait (`WAIT`), Reactor Heat charging (`CHG`), and break reboot (`CD`) states; in combat, enemy windup tell rings, frontal physical guard arcs, and enemy Class II shield bars render directly in the arena.
- **Standardized 4-Tier `9px`–`13px` Typography Hierarchy**: Every menu, HUD readout, prompt, text input field, and Satchel tab uses a strict 4-tier pixel-aligned font scale (`9px` caption/badge floor, `10px` body/control copy, `11px` emphasized text and `<input>` fields, and `12px`–`13px` section/modal headers) with zero sub-`9px` micro-text or oversized headers.
- **Optional Physics & Developer Telemetry**: Installing the **Inertial Gyro-Telemetry Array** into your **Sensory B** slot inside the Armory enables live Inertia & Stability readouts on the HUD, while pressing **`[F3]`** (or Backquote **`` [`] ``**) toggles full Developer Mode diagnostics.

---

### 2.3 The Pilot Satchel (5 Consolidated Tactical Tabs)

Press **SELECT / SHIFT** (`Tab` / `Backspace`) at any time to open the Pilot Satchel. Use **`[L]`** and **`[R]`** (or click/tap the header tabs) to cycle across all five consolidated modules:

| Tab | Name | Purpose |
| :---: | :--- | :--- |
| **1** | **STATUS** | Full diagnostic readout of your **Emergent Historical Meta-Class** (`Paladin / Hospitaller`, `Knight`, `Samurai / Bushi`, `Inquisitor`, etc.), 3 Macro-Umbrella synthesis (`Fighter`, `Scholar`, `Rogue`), 3 Defense Layers, Load Weight Bracket (`Light / Medium / Heavy / Overloaded`), Reactor thermal output, active Specialist Stance, and Inertia/Stability physics breakdown. |
| **2** | **LOADOUT** | Consolidated single-focus equipment hub housing three quick-switch sub-views:<br>• **`SLOTS` (`Full-Width Hardpoint List & Mech Schematic Modal`)**: Scannable anatomical hardpoint list (`MAIN HAND [R]`, `SIDE HAND [L]`, `AUXILIARY [BACK]`, `L [Q] LONG-PRESS` bindable to Weapon Swap or any unlocked action, accurate live combat readouts for `X`, `Y`, `R`, and `B [Boost]`, and 9 Chassis Hardware slots) with shape-accurate weapon silhouettes across all 72 functional types, an on-demand **Mech Schematic** overlay, a **`Rule P-10` `Action 4 [Y]` Block vs. Parry Mutual-Exclusion Toggle** (`MODE A: BLOCK` vs. `MODE B: PARRY`, plus *Balmung* / *Kaad* priority overrides and optional *Reverse-Grip Dual Katana*), and a two-line **Active Stance Drop-Down Selector (`<select>`)**.<br>• **`ARMORY` (`Field Maintenance Rig`)**: Install, swap, or strip already-owned Weapon Component Parts (`3` slots on `Custom` weapons) and Internal Sub-Modules (`Optics`, `Sensory A/B`, `Actuators`, `Reactor Core`, `3 Parallel 0G Reactor Sub-Systems`, `Leg Actuators`), and socket or unsocket Gemstones (`100%` refund) in any slot order in the field (with a `[DEV CRAFT BYPASS]` when Dev Mode is enabled; heavy Scrap + Gemstone synthesis and blueprint forging are performed at in-world **Cyclopean Dwarf Vendors**).<br>• **`INVENTORY`**: Full-width filterable inventory list with shape-matched weapon artwork and pop-up item detail modal for Weapons, Hardware, Belt Flasks, Gemstones, Scrap currency, and Quest Relics. |
| **3** | **FEATS** | Interactive **Connected Tier I–V Feat Tree & Martial Codex Workspace** (**`132` canonical `v2.2.0` Socketable Nodes + `2` Intrinsic Bespoke Legendary Overrides `S-19` / `S-19B`** = `71` Shared System Tree Nodes across `Trees 0–5` + `25` Foundational Martial Disciplines `MD-1.1..MD-6.5C` + `18` Tier IV Specialist Codices `S-01..S-18` paired `1:1` with `18` Tier V Grandmaster Capstones `G-01..G-18`), navigable via a **Left Category Rail** (`Trees 0–5`, `Martial Spine [MD]`, `Codices [S/G]`, plus dedicated **Pilot Skills** and **Active Codex** workspaces), live `Tier V Apex x/2` tracking, explicit **Paired / Unpaired / Dual-Wield** badges, and a **Docked Inspector Sheet**. Enforces the **Twelve Golden Rules (`P-01`–`P-12`)** with `1 / 2 / 3` Gem socket costs by tier, `100%` gem refunds on unsocket, atomic `S-XX + G-XX` Specialist replacement, and **zero weight or load-bracket restrictions on Martial and Codex feats**. |
| **4** | **MAP** | **Progressive Local Mini-Map**. Draws a tile-accurate local map as you explore rooms and `10×10`-tile chunks—plotting terrain, corrosive water, walls, cardinal doorways, and landmark icons (Drop-Pod, Campfires, Waygates, Caches, Boss Sanctums, and **permanently pinned lit Wayfarer Lanterns that reveal their entire location on the mini-map**). *(Note: Planetary fast-travel opens at Campfires; Inter-world cosmic travel opens at Colossal Waygates).* |
| **5** | **CODEX** | Discovery-gated field encyclopedia with live search (`11px` input) and **guaranteed pixel-art illustrations for every entry** (world banners, **live 2.5D rendered enemy models** in both the Bestiary list and detail inspector, shape-accurate weapon silhouettes across all 72 functional types, hardware badges, and faction/lore emblems). Lore, schematics, and combat profiles unlock automatically as you encounter new worlds, areas, enemies, weapons, hardware, and relics. |

[↑ Back to Master Index](#-master-index-table-of-contents)

---

## 3. Combat Mechanics: Three Defense Layers & Inertia Physics

### 3.1 The Golden Rules of Combat

1. **Unified Rules & Rolling Crowd Control Diminishing Returns (`6.0s` Window)**: PvE and PvP share the exact same combat math, cooldowns, and crowd-control durations. Consecutive hard crowd-control effects (**Stun**, **Knockdown**, **Paralyze**, **Freeze**) landed within a rolling **`6.0s` window** scale as: **1st CC = `100%` duration**, **2nd CC = `50%` duration**, **3rd CC = `0%` (immune)** and triggers a **`3.0s` Unstoppable Grace Window** (`UNSTOPPABLE!`).
2. **Every Skill Has a Tell**: Every heavy attack, boss lunge, and artillery volley has a visible windup telegraph and audio cue before impact.
3. **Static Core Budget, Unified Damage Ceiling & Anti-One-Shot Caps (`v2.2.3`)**: Every mech has **`200` Frame Integrity** and scales around the **Base Combat Unit (`1× BCU = 54`)**. Outgoing damage multipliers resolve through a unified two-bucket cap (**`<= 1.95×`** combined passive/situational ceiling) alongside boss and elite per-hit integrity caps so endgame builds express tactical playstyle niches rather than one-shotting encounters.
4. **Balanced Combat Tempo & Class Cadences (`Medium = 1.00×`, `±30%` Band)**: Medium frames and weapons set the `1.00×` baseline tempo (`0.34s/shot` ranged basic, `0.45s/step` melee combo, `1.15s` full bow draw, `0.34s` Perfect Block window) while each weapon class carries a distinct attack cadence and recovery rhythm. Light setups run up to `+30%` faster and Heavy setups run up to `-30%` slower, while cumulative speed and skill cooldown modifiers are hard-clamped (`[0.70×, 1.30×]` tempo and **`0.70×` global skill cooldown floor**) to keep every duel readable and tactical.

---

### 3.2 The Three Defense Layers (`Three-Class Shields v2.1.4 → Armor → Frame`)

Incoming damage cascades sequentially through three distinct defensive layers, beginning with the **`v2.1.4` Three-Class Shield System**:

```
   INCOMING HIT
        │
        ▼
┌───────────────────────────────────────────────────────────────────┐
│ LAYER 1: THREE-CLASS SHIELD SYSTEM (v2.1.4)                       │
│ • Class I — Basic Aether Field (Default Chassis Field, Value X):  │
│   - Shaves flat -X disruption off EVERY incoming hit              │
│   - Energy Draw: consumes 2E per absorbed hit (< 2E triggers      │
│     0E power-trip collapse + 5.0s overload break)                 │
│   - Overload Break & Native Regen Parity: single hit > 2.0× X     │
│     shatters field for 5.0s base duration, recovering natively    │
│     scaled by Reactor Heat venting & Shield Regen Delay modifiers │
│ • Class II — Advanced Energy Shield (Strictly Slot 3 Aux, 0 Skills)│
│   - Corona, Mote, Disc, Rhom replace Basic Field with a true Pool │
│   - Unbroken Standby Rule (v2.1.4, Player & Enemy Parity): holds in │
│     Standby (0 regen) until broken UNLESS 10.0s pass with no damage │
│     (recharge-rate mods scale this 2.5s–20.0s wait); then charges   │
│     via 4:1 Reactor Heat (cancels to Standby on any hit).           │
│   - Break Cooldown = floor(MaxPool / 50)s -> 30% snap -> Heat Charge│
│ • Class III — Physical Shields (Main Slot 1 / Side Slot 2):       │
│   - Buckler, Heater, Tower, Norman, Scutum, Aegis keep your       │
│     Basic Field (or Aux Energy Pool) active, grant Layer 2 Armor, │
│     and add directional Active Guard Disruption (-X) + Stability  │
│     Guard Posture (45 + 1.2·S) & Guard-Break Stun (1.60 - 0.015·S)│
└───────┬───────────────────────────────────────────────────────────┘
        │ (Remaining damage after Layer 1 Field / Pool / Guard)
        ▼
┌───────────────────────────────────────────────────────────────────┐
│ LAYER 2: ARMOR (Physical Plating & Physical Shields)              │
│ • Governed by three values:                                       │
│   - Threshold (THR) : Flat damage ignored from light grazing hits │
│   - Rating (RTG)    : Percentage mitigation applied to the hit    │
│   - Durability (DUR): Degrades as armor absorbs strikes & acid    │
│ • Restored via Campfire Rest (fade-to-black), Drop-Pods, or Repair│
└───────┬───────────────────────────────────────────────────────────┘
        │ (Penetrating damage after Armor mitigation)
        ▼
┌───────────────────────────────────────────────────────────────────┐
│ LAYER 3: FRAME INTEGRITY (Fixed 200 HP)                           │
│ • Core structural health of your mech.                            │
│ • Reaching 0 Frame Integrity results in chassis destruction.      │
└───────────────────────────────────────────────────────────────────┘
```

#### The `v2.1.1` Dynamic Energy Bus, Equipment Efficiency Biases & `0-Energy` Collapse Law
- **Discrete Reactor Pulse Cycles (`+E / Cycle` at `Cycle Interval`) & Equipment Efficiency Biases (`-10%` to `-15%` Energy Cost)**: Your equipped Core Reactor (`slot: 'reactor'`) pulses discrete energy bursts (`+14E` to `+34E`) every `0.75s–1.40s` (`grossEnergyPerSec = energyPerCycle / cycleIntervalSec`), visualized by a live cycle tick progress bar beneath your HUD Energy gauge, and applies a lore-verified **Equipment Efficiency Bias** reducing action energy costs by `-10%` to `-15%` for its aligned weapon/combat domain.
- **Constant Upkeep (`E/s`) vs. Action Energy Demand (`E / Action`)**: Every equipped weapon and internal hardware piece draws continuous background power (`upkeepPerSec`), while active attacks, skills, Class I Basic Aether Field hit absorption (`2E / hit`), `[B]` thruster dashes (`12E` tap / `18 E/s` hold), and bow hold-to-charge (`8 E/s`) draw from your stored energy reservoir (`maxEnergy`, governed by your `0G` **Storage Sub-System**) up to your **Discharge Rate Cap** (`maxDischargeRate`, governed by your `0G` **Discharge Sub-System**). Whenever constant upkeep exceeds gross generation (`Net E/s < 0`), a high-contrast **`-X.X E/s`** drain warning appears on the HUD and Tactical State Bar.
- **`0-Energy` Power-Trip Collapse (`0.45s` Lockout)**: Depleting stored Energy to **`0`** (or absorbing a Class I field hit with `< 2E` stored) triggers an immediate system collapse (`0E TRIP`):
  1. **Active Channeled Abilities & Continuous Boost Terminate** immediately.
  2. **Layer 1 Shields Collapse**: Basic Aether Fields shatter into a `5.0s` base overload break (recovering natively scaled by Reactor Heat venting and Shield Regen Delay modifiers), and Advanced Energy Shield Pools drop to `0` and enter their full Break Cooldown (`floor(MaxPool / 50)` sec).
  3. **Weapon & Mobility Lockout (`0.45s`)**: All weapon firing, skill execution, and `[B]` dashes are locked out for `0.45s` while the reactor emergency-charges back to `15%` capacity (`+15` emergency Heat spike).
- **Active Loading Sub-Systems (`0G`, `0.90s–1.20s` ICD)**: Your equipped **Active Loader** (`slot: 'reactorLoader'`) siphons instant energy (`+10E` to `+16E`) and/or vents heat directly into your bus whenever you trigger its combat condition (`melee_hit`, `melee_combo_finisher`, `ranged_sweetspot_hit`, `ranged_salvo_skill`, `dash_activation`, `timed_parry`, `backstab_or_sweet_spot`, `support_or_guard_block`) subject to a `0.90s–1.20s` internal cooldown.
- **Thermal Economy, Running Hot (`>= 60%` Heat) & Thermal Lockout (`v2.2.3`)**: Reactor Heat is a deliberate spend-and-vent resource. Crossing **`60%` Heat** enters **Running Hot** (priming thermal synergies such as *Spinel* tempo/impulse surges while warning of approaching saturation). Reaching **`100%` Heat** triggers a **`2.6s` Thermal Lockout** (`OVERHEAT`) that blocks heat-generating skills until Heat vents down to **`<= 35%`**—or clears early via a **Timed Parry** thermal flush.

> [!WARNING]
> **Corrosive Bog Water**: Standing in bog water (`~`) corrodes **Layer 2 Armor Durability** over time on *both* you and your enemies. Lure heavily armored threats into the mire to strip their plating—or stay on dry ruins brick (`:`) to protect your own.

---

### 3.3 Weight, Momentum & Stability (`Inertia Physics`)

Project Orion does not use an arbitrary "poise bar." Instead, hit reactions (`none`, `flinch`, `stagger`, `knockback`, `knockdown`) are governed by **Weight vs. Weight** and **Stability (`S`)**:

| Property | What Controls It | How It Feels in Combat |
| :--- | :--- | :--- |
| **Weight (`m`)** | Frame Plating + Equipped Weapons & Hardware | Controls **displacement** (`Δv = J / m_eff`)—how far an impact or recoil pushes your mech across the floor. |
| **Directional Charge (`μ`)** | Gliding *into* the direction of an incoming hit | Increases your effective weight (`m_eff = m × (1 + μ)`). Charging head-on into an attack makes you much harder to push back. Moving sideways or retreating gives `μ = 0`. |
| **Stability (`S`)** | Frame Plating + Leg Stabilizers + Hardware + Feats | Controls your **shrug-off deadband** (ignoring small hits completely) and **recovery speed** (how quickly your mech regains control after being staggered or knocked back). |
| **Melee Impulse (`J_melee`)** | Attack Weight + Attacker Frame Weight × Charge (`μ`) × Speed | A heavy mech charging forward puts its own body mass behind a melee swing. |
| **Ranged Impulse (`J_ranged`)** | Projectile Weight × Projectile Speed *(only)* | Ranged hits push based purely on projectile mass/velocity, dampened while **Layer 1 Shields** hold (`0.35×` push) so targets are never pushed off screen before shields break. |
| **Grounded Knockdown** | Excess Impulse (`Δv_eff >= 72` or capped push speed) | When impact force exceeds the horizontal push cap (`105 px/s`), excess impulse converts into a grounded **Knockdown**, flooring the target in place for `0.65s–1.15s` instead of launching them off screen. |

---

### 3.4 The Charge Triangle & Ranged Recoil

You never need to read equations to master inertia—just remember the **Dynamic Rock-Paper-Scissors Triangle**:

```
                  ┌─────────────────────────────┐
                  │       CHARGING HEAVY        │
                  │ (High m_eff & Stability S)  │
                  │ Shrugs off light/medium fire│
                  └──────────────┬──────────────┘
                                 │
              Beats              │              Loses to
         (Closes distance)       │         (Overcomes charge)
                                 ▼
      ┌─────────────────────────────┐         ┌─────────────────────────────┐
      │     EVASION / SIDESTEP      │◄────────┤        BIG SLOW HIT         │
      │ (Drops off-axis charge μ=0) │  Beats  │  (High Impulse J telegraph) │
      │ Dodges readable windup tells│         │ Breaks through heavy charges│
      └─────────────────────────────┘         └─────────────────────────────┘
```

- **Ranged Recoil**: Firing heavy ballistic or blast weapons applies backward recoil impulse against your own frame weight and Stability (`S`). Heavier, more stable frames absorb recoil inside their deadband and suffer far less movement restriction while firing on the move.

[↑ Back to Master Index](#-master-index-table-of-contents)

---

## 4. Building Your Mech (`Pilot → Frame → Equipment`)

### 4.1 Six Starting Loadout Kits (Classless Architecture)

**Project Orion has no player-facing classes.** When you start a New Game, you choose one of six pre-configured **Starting Loadout Kits** so you enter the Bog at `Lv 3–5` with a coherent frame, reactor, `Custom` weapon set (`Main / Side / Aux`), and pre-socketed feats. None of these kits locks you in—any pilot can equip any weapon, coreplate, module, or feat as soon as they meet its hardware and gemstone requirements.

| Starting Kit (`Level / Gems`) | Frame Model · Reactor | Starting Weapons (`Main / Side / Aux`) | Live Load Bracket | Tactical Utility (`Action 6`) | Pre-Socketed Feats & Combat Identity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bastion Striker** (`Warrior`, `Lv 4 \| 4G`) | `PNSY W416` · Ichor | Arming Sword / Bolt Caster / Bandolier | Medium (`51%`, `71/138 WT`) | PNSY D-0g Repair Drone | `0.1` Dynamic Engagement, `0.7` Deft Advance, `MD-4.1` Ambidextrous Balance, `MD-3.1` Edge Alignment · Aggressive frontline striker. |
| **Fortress Siege** (`Marauder`, `Lv 4 \| 5G`) | `RAD HAU` · Ichor | Tomahawk / Tower / Rack | Heavy (`66%`, `140/212 WT`) | RAD R463 Fathomless System | `0.2` Momentum Guard, `2.0` Medium Frame, `3.0` Heavy Frame (`2G`), `3.A1` Overclock Guard · Heavy siege artillery; high stability. |
| **Dawnforge Guardian** (`Guardian`, `Lv 3 \| 3G`) | `Trinity DE-14` · Mana | Short Spear / Heater / Mote | Medium (`51%`, `93/182 WT`) | TI Lightwell Recovery System | `0.3` Radiant Dash, `0.9` Wake Stabilizer, `2.0` Medium Frame · Defensive vanguard; shields & radiant cleave. |
| **Phantom Recon** (`Rogue`, `Lv 3 \| 4G`) | `VX Phantom` · Ether | Self Bow / Wakizashi / Yebira | Light (`23%`, `40/172 WT`) | VX Smoke Dispersal System | `0.1` Dynamic Engagement, `0.4` Shadow Step, `4.0` Super-Heavy Frame (`2G`) · Agile stealth striker; ambush & burst. |
| **Arclight Artillery** (`Wizard`, `Lv 5 \| 6G`) | `ARC Arclight` · Ether | Arc Caster / Wave Caster / Sanctum Æther Catalyst | Medium (`39%`, `63/162 WT`) | ARC Rift Anchor | `3.0` Heavy Frame (`2G`), `0.1` Dynamic Engagement, `0.5` Artillery Assist, `5.0` Anchored Focus, `3.B1` Energy Redistribution · Sustained beam & wave artillery. |
| **Sanctum Support** (`Cleric`, `Lv 3 \| 3G`) | `SANC Sanctum` · Mana | Mace / Heater / Mote | Medium (`51%`, `81/160 WT`) | SANC Radiant Ward Projector | `2.0` Medium Frame, `2.A1` Attrition Guard, `2.B1` Radiant Ward Flare · Support anchor; barrier & ally triage. |

---

### 4.2 The Three Layers of a Build

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. PILOT LAYER (First-Campfire Unlock · 6 Combat Disciplines · Lv 1–20) │
│    • Locked at kit start (Lv 3–5) until discovering your first Campfire │
│      Waystation (first_campfire_found = true), then CLVL = socketed Feats.│
│    • Transmute any 10 Gemstones -> 1 chosen Gemstone at the Cyclopean   │
│      Magitech Artificer inside The Forge (4,0 or 6,-1).                 │
│    • Export any Pilot Save to ORION_<Character_name>.save and import    │
│      .save or .json files from Title Load Game or Pause Pilot Roster.   │
├─────────────────────────────────────────────────────────────────────────┤
│ 2. FRAME LAYER (v2.2.0 5-Tier Martial Spine · 132 Socketable Nodes)     │
│    • 71 Shared System Tree Nodes (Trees 0–5) + 25 Foundational Martial  │
│      Disciplines (MD-1.1..MD-6.5C incl. MD-2.4 Gyro-Torque) + 18 Tier IV│
│      Specialist Codices (S-01..S-18) -> 18 Tier V Grandmasters (G-01..18)│
│      + S-19 Twin-Soul & S-19B Balmung intrinsic 0G overrides.           │
│    • Rule P-01: Feat-Driven CLVL (1–20 = socketed feats, max 20 feats). │
│    • Rule P-03: Tier V Apex Ceiling Max 2; Rule P-11: Atomic 1 S-XX/G-XX│
├─────────────────────────────────────────────────────────────────────────┤
│ 3. EQUIPMENT LAYER (LOADOUT Mech Doll, Field ARMORY & Cyclopean Forges) │
│    • Exterior Plating & Shields -> Layer 2 Armor (DUR / RTG / THR).     │
│    • Internal Sub-Modules       -> Optics, Sensors, Actuators, Reactor. │
│    • Weapons & Auxiliaries      -> 5-Action Movesets & Utility Skills.  │
│    • 4 Co-Located Cyclopean Vendors inside The Forge (4,0 & 6,-1):      │
│      Custom Outfitter, Master Crafter, Magitech Artificer, Forgemaster. │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### 4.3 Mech Doll (`LOADOUT`) vs. Modification Workbench (`ARMORY`)

- **`LOADOUT` (`Mech Doll`)**: Organizes your equipped weapons and hardware around an anatomical diagram of your chassis (`Head Dome`, `Frame Plating`, `Arm Assembly`, `Leg Striders`, `Main Hand`, `Side Hand`, `Auxiliary Back Mount`, and `[L]`/`[R]` Trigger Binds). Includes a dedicated **Active Stance Drop-Down Selector (`<select>`)** below the Mech Doll canvas and in the weapon slot inspector (listing `Base Weapon Moveset` alongside all currently socketed and weapon-eligible Specialist Stances), plus quick actions to **Equip / Swap**, **Unequip**, **Toggle 1H / 2H Grip**, or jump directly to **Modify in Armory**.
  - **Nested 3-Tier Weapon Selector**: Organizes items into **8 Weapon Classes** ▸ **9 Shared Functional Weapon Types** ▸ **`Custom` / `Magitech` / `Legendary` Subtypes** (for example, `Blades: Curved` ▸ `Khopesh` ▸ `Khopesh (Custom)`, `S-2 Turbine Khopesh (Magitech)`, and `Knives of the Lake of Fire (Legendary)`).
  - **2H Hip-Holstering, Physical Shields (`slot1`/`slot2`), Advanced Energy Shields (`slot3` Only) & Universal Dorsal Launchers (`LOCKED v2.1.6`)**: **2H weapons** equip in the **Main Slot (`slot1`)** only unless overridden by a Feat, Unique counterbalanced trait, Legendary flag (except `Balmung`, which enforces `strictTwoHandedNoOffhand: true`), or versatile grip (`Bastard Sword`, `Excalibur`). When wielding a 2H weapon in `slot1` while a non-Launcher 1H weapon or Physical Shield is equipped in `slot2`, the **Side weapon stays in `slot2` and is rendered holstered at the hip**. **Physical Shields** (`Buckler`, `Heater`, `Tower`, `Norman`, `Scutum`, `Aegis`) equip in **Main (`slot1`)** or **Side (`slot2`)** and provide full 5-action martial movesets alongside directional `Active Guard Disruption (-X)` and Stability-scaled Guard Posture (`45 + 1.2·S`). **Advanced Energy Shields** (`Corona`, `Mote`, `Disc`, `Rhom` and their Magitech variants) equip **strictly in the Aux (`slot3`, Back Mount) slot**, carry **`0` active weapon skills**, and project a true Layer 1 Energy Shield Pool obeying the **`v2.1.4` Unbroken Standby Rule** (`0` passive recharge while damaged and unbroken until **`10.0s`** elapse without taking damage—scaled `2.5s–20.0s` by shield recharge-rate modifiers—then steady `4:1` Reactor Heat charging that cancels on any hit; `Break Cooldown = floor(MaxPool / 50)` sec with instant `30%` snap on recovery). **Carriers & Munitions** equip universally in **Main (`slot1`)**, **Side (`slot2`)**, or **Aux (`slot3`, Back Mount)** while *always* rendering dorsally on the back and never hip-holstering; pressing `[L]` toggles active Back Launcher ownership of **Skills 4 & 5** and switches priority between competing dorsal carriers.
  - **Native Equipment Interactions (`v2.1.6` — 0-Feat Ergonomic Links & Logistics-Only Boundary)**: Natural equipment pairings activate automatically from **Level 1 (`0` Feats)** across `Custom`, `Magitech`, and `Legendary` equivalents (including Legendary `Aegis` as a Class III Physical Shield provider) and evaluate independently per deployed slot (`slot1` and `slot2`) across 7 verified loadout scenarios (**One-to-Many Broadcast**, **Competing Carriers State A/B** switched via `[L]` Long-Press, **Non-Competing Retention**, **Independent Side-Hand Benefit**, **Primary-Slot `slot1` Launcher Provision**, and **2H Hip-Holster Suspension**). All links obey the **Logistics-Only Boundary** (`Rule P-08` `[0.70×, 1.30×]` clamped; zero feat gates, zero moveset or `Action 4` overrides, zero flat damage `BCU` multipliers, and zero automatic extra-salvo procs)—granting `+1` skill charge (`Quiver`, `Sheaf`, `Bandolier`, `Rack`), `-10%` reload/vent (`Bandolier`), `-10%` bow draw (`Yebira`), `-8%` to `-10%` skill cooldowns (`Quiver`, `Yebira`, `Sheaf`, `Battery`, `Pangao`, `Plumbata`), `-10%` swap & post-finisher recovery (`Wakizashi`/`Cinquedea`), or `-10%` guard/clinch recovery (`Kaad` & Physical Shields)—and appear as compact **Ergonomic Link badges** in `Satchel → LOADOUT → SLOTS`.
- **`ARMORY` (`Portable Field Maintenance Rig`) & The Four In-World Cyclopean Dwarf Vendors (`v2.1.2`)**:
  - **Portable Field Maintenance (`Satchel -> LOADOUT -> ARMORY`)**: In the field, your Satchel Armory operates as a portable maintenance rig. You can freely install, swap, or remove **already-owned** Weapon Component Parts and Internal Sub-Modules and socket or unsocket Gemstones (`100%` refund) in any slot order. Unowned crafted recipes and Legendary relic fusions display their required Cyclopean Vendor location badge (while testers with Developer Mode enabled can use the `[DEV CRAFT BYPASS]` directly in the field).
  - **Four Specialized Stationed Cyclopean Dwarf Vendors Inside The Forge (`4,0` & `6,-1`)**:
    1. **Cyclopean Custom Outfitter (`cyclopse_vendor_custom` — Border Town Forge `4,0` & Artisan Bailey Forge `6,-1`)**: Stocks all `72` canonical `Custom` weapons across the 8 Weapon Classes (`25` Light / `35` Medium / `45` Heavy Scrap) plus field consumables and repair kits. In Camelot Border Town (`4,0`), carrying Sir Bedivere's stolen Signet Ring without clearing the Orc Raid applies a `+25%` loyalist Scrap surcharge.
    2. **Cyclopean Master Crafter (`cyclopse_vendor_crafting` — Border Town Forge `4,0` & Artisan Bailey Forge `6,-1` · `v2.1.5`)**: Lets you select **any owned modifiable weapon** across `MAIN`, `SIDE`, `AUX`, and `INV` (excluding Legendaries and `0/0` sealed monoliths) to forge any of the `33` Crafted Weapon Components (`20–35` Scrap + `1` Gem) into inventory (`+ FORGE TO INV`) or mount directly (`⚒ FORGE & MOUNT` / `MOUNT OWNED` / `SWAP OWNED`) **in place** without minting duplicate weapon items—returning any stripped or replaced component (`CRAFTED` or `LOOTED`) and refunded gemstones to inventory for reuse. Also synthesizes all `17` Material-Crafted Internal Sub-Systems (`25–45` Scrap + `1–3` Gems, including the `6` crafted `0G` parallel reactor sub-systems), `12` Cyclopean Dwarf Forge Armor Blueprint pieces (`Sets 12–15`, once their Reliquary Blueprint is recovered), and **Action Modifications** (`+ SYNTH TO INV`, `⚒ SYNTH & MOUNT`, `MOUNT ON SLOT`, and `UNEQUIP` across `Arm Mod 2 · Melee`, `Arm Mod 3 · Ranged`, and `Frame Mod 3 · Mobility`).
    3. **Cyclopean Magitech Artificer (`cyclopse_vendor_magitech` — Border Town Forge `4,0` & Artisan Bailey Forge `6,-1`)**: Operates the **`10:1` Gemstone Transmutation Crucible** (transmuting any `10` gemstones into `1` chosen gemstone with `0` Scrap fee), requisitions the `44` Unique Magitech Purist Relics (`55–95` Scrap + `2` Gems), and supplies the `47` Proprietary Manufacturer Internal Sub-Systems (`mech_unique_tech`).
    4. **Cyclopean Relic Forgemaster (`cyclopse_vendor_legendary` — Border Town Forge `4,0` & Artisan Bailey Forge `6,-1`)**: Performs the `3` Lore-Bound Companion Relic Fusions (*The Scabbard of Avalon* onto *Excalibur*, *Juuchi Yosamu* onto *Yawarakai-Te*, and *Medusa's Head* onto *Aegis* for `50` Scrap + `2` Gems), replicates additional copies of *Knives of the Lake of Fire* (`maxObtainableCopies: 4`), and attunes *Balmung*.
  - **133 Registered Weapons Across 3 Subtype Tiers (`72 Custom` + `9 Field Legacy` + `44 Magitech` + `2 Bedivere Heirloom Uniques` + `6 Legendary`)**:
    - **`Custom` Subtype (`72` Archetypes across 8 Weapon Classes × 9 Functional Types + `9` Field Legacy Weapons = `81` Total)**: Feature **3 Non-Sequential Component Slots** (`CONTACT`, `DELIVERY`, `REGULATION`), allowing you to install any of the **65 Bespoke Weapon Components** (`33 Crafted` + `32 Looted`) and socket Gemstones into each component (`1G` on Crafted components, `1–3G` on Looted field salvage).
    - **`Magitech` & Heirloom Unique Subtype (`44` Unique Purist Relics + `2` Bedivere Heirloom Uniques = `46` Total)**: Share the same 8 Weapon Classes and 9 Functional Weapon Types per class while defining named manufacturer relics governed by **Four Hardware Architecture Tiers** (`0–3` open physical component mounts + `1G` dedicated Factory Resonance Gem Socket) and **Purist Resonance Passives** paired with the **`18` Tier IV Specialist Codices (`S-01..S-18`)** and **5 Core Feat Chains (`C-03`, `C-04`, `C-10`, `C-14`, `C-18`)**, plus Sir Bedivere's Campsite (`0,0`) heirloom uniques (`BD-20 Bedivere's Sword`, `TI-210 Bedivere's Heater`).
    - **`Legendary` Subtype (`6` Playable Folklore Artifacts across 5 World Entries + `3` Lore-Bound Companion Mounts)**: Reject standard physical components (`allowStandardMods: false`) and elemental gemstones (`maxGemSlots: 0`). Each carries a permanent rule-breaking **Engine Hook** (`LegendaryEngineHook`) tied to its origin world's folklore, and 3 of the 5 entries expose **1 Lore-Bound Companion Mount** (*The Scabbard of Avalon* on *Excalibur*, *Juuchi Yosamu* on *Yawarakai-Te*, and *Medusa's Head* on *Aegis*).
  - **Non-Sequential Slot Order & `CONTACT`-Only Damage Conversion**: Install, replace, or strip modifications in **any slot order** (`Slot 1`, `Slot 2`, or `Slot 3`). Only **`CONTACT`** domain components can convert a weapon's Action 1 `DamageType`.
  - **Physical Domain Separation (`30` Exterior Armor Pieces + `69` Internal Chassis Sub-Systems = `99` Total Chassis Hardware Items)**: Only exterior armor (**`10` Core Frame Platings**, **`10` Head Dome Plates**, **`10` Arm Aperture Plates**) and **Class III Physical Shields** grant Layer 2 Armor (`Durability`, `Rating`, `Threshold`). Internal sub-modules (**`11` Core Reactors & Primary Reservoirs**, **`15` Parallel `0G` Reactor Sub-Systems** across `Storage`/`Discharge`/`Active Loading`, **`9` Optics Suites**, **`16` Sensory A/B Arrays**, **`9` Arm Actuators**, **`9` Leg Striders**) and non-`Shields` weapon components strictly grant **`0` Armor** (`durability: 0, rating: 0, threshold: 0`) and instead tune energy bus parameters, vision radius, accuracy, tell duration, attack mass, stability, heat venting, cooldowns, mobility, and weight capacity.
  - **Internal Sub-Systems Taxonomy (`Mech-Unique Tech` vs. `Material-Type Components`) & Restricted `0G / 1G / 2G` Gem Socket Law**:
    - **`mech_unique_tech` (`47` Modules)**: Proprietary manufacturer assemblies (PNSY, RAD, Trinity, VX, Arcanum, Sanctum, Crystal Dynamics, Black Earth, Federated, NDS, Solbright) recovered from starting kits, Camelot post-boss chambers/caches, or requisitioned at the **Cyclopean Magitech Artificer** (including `9` `0G` parallel reactor sub-systems).
    - **`material_looted` (`5` Modules)**: Universal field-salvaged material sub-modules (*Quartz-Etched Thermal-Vent Lens*, *Copper-Braid Capacitor Grid*, *Inertial Gyro-Telemetry Array*, *Torsion-Spring Counterweight Joints*, *Baffled Radiator-Strut Legs*) dropped by enemies and field caches.
    - **`material_crafted` (`17` Modules)**: Synthesized at the **Cyclopean Master Crafter** (`6,-1`) using **`25–45` Scrap + `1–3` Gemstones** (`scrapCost` + `gemCosts`); never drop in random world loot (including `6` crafted `0G` parallel reactor sub-systems).
    - **Restricted Internal Gem Socket Law**: Only **`reactor`** (`2G` on the `6` Mech-Unique Reactors; `1G` on the `2` Energy Storage Reservoirs and `3` Material-Crafted Reactors; duplicate gems scale `[1.0, 0.7]`) and **`optics`** (`1G` on all `9` Optics Suites) accept socketed Gemstones. Pure mechanical, electronic, and parallel reactor sub-system slots (**`reactorStorage`**, **`reactorDischarge`**, **`reactorLoader`**, **`sensoryA`**, **`sensoryB`**, **`actuators`**, **`legs`**) are strictly **`0G`** (`maxGemSlots: 0`).
  - **Starter/Post-Boss Reliquaries (`Sets 0–5`) vs. Cyclopean Dwarf Forge Blueprints (`Sets 12–15`)**:
    - **`starter_post_boss` (`Sets 0–5` · `18` Pieces)**: The 6 Heritage Sets (`BWI Bastion`, `Fire & Ice Fortress`, `Dawnforge Guardian`, `Shadowcraft Recon`, `Arcanum Heavy Projector`, `Sanctum Support`) begin equipped on their respective Starting Loadout Kits and can be recovered from post-boss reliquary chambers (`!query.enemyType`—never dropped directly by normal enemies).
    - **`forge_blueprint` (`Sets 12–15` · `12` Pieces across `4` Blueprints)**: **Set 12 (`Camelot Knight Errant`)**, **Set 13 (`Novarin Steppe Outrider`)**, **Set 14 (`Novarin Royal Keshig`)**, and **Set 15 (`Novarin Iron Tarkhan`)** never drop as ready-to-wear gear. Pilots recover their **4 Armor Blueprints** (`bp_armor_camelot_knight`, `bp_armor_novarin_outrider`, `bp_armor_novarin_keshig`, `bp_armor_novarin_tarkhan`) from Reliquary Chests and forge each piece at the **Cyclopean Master Crafter** (`6,-1`) using **Scrap + Gemstones**.
  - **Per-Slot Gemstone Harmonics (`100% / 70% / 40%` Duplicate Scaling & 3-Tier Combos)**:
    - Every Gemstone delivers a distinct physical payload depending on whether it is socketed into **`plating`** (`3G`), **`head`** (`2G` standard / `3G` on `head_camelot_knight`), or **`arms`** (`2G` standard / `3G` on `arms_camelot_knight`).
    - **Diminishing Duplicate Curve (`[1.0, 0.7, 0.4]`) & Chassis-Wide 4th+ Taper (`0.85×`, `v2.2.3`)**: Socketing identical gems into the same exterior armor piece scales both positive gains and drawbacks at **`100%`** (1st copy), **`70%`** (2nd copy), and **`40%`** (3rd copy). Across all three exterior armor slots combined (`plating`, `head`, `arms`), any **4th+ total copy** of the same gemstone color receives an additional **`0.85×`** chassis-wide positive taper to encourage diverse harmonics.
    - **3-Tier Gemstone Resonance Combos & Live Tier 3 Combat Payoffs (`v2.2.3`)**:
      - **Tier 1 — Reactor Core Harmonic Resonance (`+20%`)**: Any gem matching your equipped Reactor Family (`Ichor`: `Hematite`/`Spinel`/`Carnelian`; `Mana`: `Moonstone`/`Titanite`/`Demantoid`; `Ether`: `Rubellite`/`Kyanite`/`Charoite`) gains **`+20%`** to its positive stats (drawbacks stay at `1.0×`).
      - **Tier 2 — 9 Named Two-Gem Pairs (`+25%` + Flat Bonus)**: Socketing two distinct paired gems on any `2G` or `3G` piece (when no Tier 3 Triad is active) boosts both paired gems' positive stats by **`+25%`** and grants a flat domain bonus (*Tempered Crux*, *Siege Bastion*, *Aegis Lattice*, *Sanctum Choir*, *Prism Conduit*, *Veil Specter*, *Forge Quench*, *Mirrored Glaze*, *Dusk Striker*).
      - **Tier 3 — 4 Named Three-Gem Triads (`+35% / +30%` + Live Combat Payoff)**: Socketing a 3-gem Triad on any `3G` piece (`plating`, `head_camelot_knight`, or `arms_camelot_knight`) grants **`+35%`** positive gem boost + flat apex bonus + a live combat mechanic for *Crucible of Ichor* (**`-15%` Thermal Lockout duration**), *Sanctuary of Mana* (**`+10` Shield on Timed Parry**), or *Astral Ether Lattice* (**`-15%` Dash Energy Cost**), or **`+30%`** positive gem boost + **Chassis-Wide Prismatic Universal Affinity (`+10%` positive gem stats on Head & Arms)** + **`+4` Energy on Timed Parry** for *Prismatic Core Triad* (`Hematite + Moonstone + Rubellite`).
  - **Semantic `Custom` Naming**: Modified gear automatically earns a `Custom` designation—**`Custom <BaseName>`** for traditional weapons/shields (e.g., `Custom Katana`, `Custom Buckler`) or **`<BaseName> Custom`** for manufacturer model codes and Magitech relics (e.g., `N-55 Gladius Custom`, `BWI Bastion Frame Plating Custom`), appending **`+II`** or **`+III`** when 2 or 3 modification slots are populated.

---

### 4.4 The Nine Gemstones & Six Combat Disciplines

Gemstones are a single unified resource with **three uses**:
1. **Skill Investment** (permanently spent to raise your 6 Combat Disciplines and unlock Feat Tiers I–V).
2. **Feat Socketing** (placed into Feat Nodes to activate them; **100% refunded** back to your inventory whenever you unsocket a feat).
3. **Armory Modifications** (spent to craft equipment mods or socketed directly into weapons and hardware—adapting their stat bonus to the physical domain of that slot and tinting your weapon VFX).

| Gemstone | Color | Assignment / Domain | Reactor Affinity | Funds Combat Disciplines |
| :--- | :--- | :--- | :--- | :--- |
| **Moonstone** | White | Mana Reactor Core · Precision, shields & barrier harmonics | Mana Core | `Guardian`, `Cleric` |
| **Spinel** | Red | Assault Ballistics & Turbine · Frontline kinetic output | Ichor (Heat) | `Warrior` |
| **Carnelian** | Orange | Heavy Ordnance & Siege · Blast ordnance & aggression | Ichor (Heat) | `Marauder` |
| **Titanite** | Yellow | Aegis Barrier & Vanguard · Shields, cleave & anchoring | Mana (Presence) | `Guardian` |
| **Demantoid** | Green | Harmonic Support & Restoration · Triage & heat venting | Mana (Energy) | `Cleric` |
| **Kyanite** | Blue | Beam & Wave Artillery · Sustained beams & prism focus | Ether (Energy) | `Wizard` |
| **Charoite** | Purple | Recon, Stealth & CQC · Low-emission cloak & burst | Ether (Energy) | `Rogue` |
| **Rubellite** | Magenta | Ether Reactor Core · High-capacity projectors & stealth cores | Ether Core | `Rogue`, `Wizard` |
| **Hematite** | Black | Ichor Reactor Core · Turbine & kinetic-recycling cores | Ichor Core | `Warrior`, `Marauder` |

> [!NOTE]
> - **Funding a Combat Discipline**: Each of the six disciplines accepts either its **Discipline Gem** or its paired **Reactor Core Gem** (for example, `Warrior` can be leveled with **Spinel** or **Hematite**; `Guardian` with **Titanite** or **Moonstone**).
> - **10:1 Magitech Artificer Gemstone Transmutation (`exchangeGemstonesAtCampfire`)**: At the **Cyclopean Magitech Artificer (`cyclopse_vendor_magitech`)** inside **The Forge** in **Camelot Border Town (`4,0`)** or **The Artisan Bailey (`6,-1`)**, pilots can transmute **any `10` gemstones** from their inventory (across any combination of types) into **`1` gemstone of a chosen target type** (`0` Scrap fee). Campfire Waystations (`A`) focus strictly on resting/repairing and planetary fast-travel.

---

### 4.5 Load Weight Brackets & Zero-Sum Trade-Offs

Every positive modification in Project Orion obeys the **Zero-Sum Trade-Off Law**: gaining raw power, stability, or armor always adds weight (`WT`) or draws from another stat. Your total equipped weight divided by your frame's Load Capacity determines your **Load Bracket**:

| Load Bracket | Capacity Ratio | Mobility Modifier | Reactor Heat | Weapon Swap Time | Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Light** | `0% – 30%` | **`+8%` Speed** | **`-10%` Heat** | **`-10%` Swap Time** | Ideal for stealth & ambush (*Phantom Recon starts at `23%`*). |
| **Medium** | `31% – 65%` | `1.0×` Baseline | `1.0×` Baseline | `1.0×` Baseline | Balanced combat posture (*Bastion, Dawnforge, Arclight, Sanctum*). |
| **Heavy** | `66% – 100%` | `-10%` Speed | `+12%` Heat | `+18%` Swap Time | High physical mass & recoil absorption (*Fortress Siege starts at `66%`*). |
| **Overloaded** | `> 100%` | **`-35%` Speed** | **`+35%` Heat** | **`+45%` Swap Time** | **Stealth broken**; severe handling penalty. Socket **System Feats** (`+22 WT` each) or leg actuators to raise capacity. |

---

### 4.6 Pilot Level 1–20 Progression & Feat-Driven Leveling Law (`v2.2.1`)

- **First-Campfire Unlock Gate (`first_campfire_found`)**: Upon planetfall in The Bog, your pilot's character level (`clvl`) holds at the selected kit's starting level (**Lv 3–5**) until you discover and interact with your **first Campfire / Æther Waystation (`A`)**, setting `state.flags.first_campfire_found = true`.
- **Feat-Driven Character Level (`Lv 1–20`)**: Once `first_campfire_found` is active, **Character Level directly equals your active socketed non-override Feats (`1–20`, max `20` Feats = Level `20`)** under **`Rule P-01`**. Socketing a new Feat increments Character Level by `+1` and unsocketing decrements it by `-1` with a `100%` Gemstone refund, while investing Gemstones into your 6 Combat Disciplines unlocks Feat Tiers `I–V` (`Lv 2 / 5 / 9 / 14 / 18`). Each Character Level unlocks its corresponding hardpoint and belt slots:

| Level | Band | Progression Gate | Subsystem & Hardpoint Unlocks | Tactical Focus |
| :---: | :--- | :--- | :--- | :--- |
| **1** | Base | Baseline Tier (`Pre-Campfire Floor`) | Weapon Set 1 (`Action 1`), Basic Dash `[B]`, Belt Slots 1–2, Frame Plating | Glide movement, dash timing & reaching your first Campfire |
| **2** | Feat-Driven | `first_campfire_found` (`2` Starter Feats) | Weapon Set 1 (`Action 2`), Weapon Set 2 (`Action 1`), Weapon Swap `[L]`, Legs Slot, Belt Slots 3–4 | Weapon switching, leg striders & **Feat Tier I** (`Discipline Lv 2`) |
| **3** | Feat-Driven | `3` Socketed Feats | Weapon Set 1 (`Actions 3–5`), Weapon Set 2 (`Action 2`), Head Slot | Full primary weapon moveset, directional guard & optics |
| **4** | Feat-Driven | `4` Socketed Feats | Reactor / Generator Slot, Weapon Set 2 (`Actions 3–5`), Aux Slots 1–2 | Reactor heat/energy management & full secondary weapon set |
| **5** | Feat-Driven | `5` Socketed Feats | Arms Slot, Aux Slots 3–4 *(All chassis hardware slots online)* | Full chassis hardware & **Feat Tier II** (`Discipline Lv 5`) |
| **6** | Feat-Driven | `6` Socketed Feats | **Tactical Utility Slot (`Action 6`)** | Self-sustain class utility & active hardware/reactor trigger synergy |
| **7–8** | Feat-Driven | `7–8` Socketed Feats | Action Modification Slot 1 & Armory Workbench synthesis | Crafting & slotting zero-sum equipment behavior mods |
| **9–11** | Feat-Driven | `9–11` Socketed Feats (`Discipline Lv 9`) | **Feat Tier III** access (`2G` cost) + Action Modification Slot 2 | Mid-tier frame specialization, parry/cleave counters & Specialist prerequisites |
| **12–14** | Feat-Driven | `12–14` Socketed Feats (`Discipline Lv 14`) | **Feat Tier IV** access (`2G` cost) + Dual-Wield / 2H Grip mastery | High-commitment frame configurations & Specialist Codices (`S-01..S-18`) |
| **15–17** | Feat-Driven | `15–17` Socketed Feats | Action Modification Slot 3 & Superheavy Load Capacity tuning | High-heat commit mastery & Reactor Core Harmonic Resonance |
| **18–20** | Feat-Driven | `18–20` Socketed Feats (`Discipline Lv 18`) | **Feat Tier V Apex Capstones** (`3G` cost, `Rule P-03` Max 2) & `20`-Feat Build Cap | Capstone System & Grandmaster Codices (`G-01..G-18`) across all Shattered Worlds |

[↑ Back to Master Index](#-master-index-table-of-contents)

---

## 5. The Shattered Worlds (`u00`), Three-Tier Maps & Æther Fog Navigation

### 5.1 Lore: Waygates, Tuning Crystals & The Pilots

- **The Waygates**: At the heart of every known world stands a colossal archway of stone, root, and mineral that looks more like a canyon mouth than a building. There are no controls and no inscriptions. You walk through, and the gate reads your ætheric signature and carries you on.
- **The Æther**: Between the worlds churns an active, hostile medium. Living tissue that touches it disintegrates instantly—on an interworld vessel, a single strand of an elven bride's hair crossed a flux-field breach and she died on the spot, sparking an eight-year clan war before the truth came out.
- **The Mining Operation & Desynchronization**: A dwarven civilization once mined rare **tuning crystals**—calibration structures that kept the worlds synchronized. Worlds did not break; **they drifted**. Landscapes shift without cause, ruins flicker between intact and destroyed, and the stars no longer match the records.
- **The Pilots**: Pilots appeared only after the catastrophe. No world claims them, and no record of them exists before it. They can walk through the æther unprotected and bond with mechs at once. Factions whisper that pilots are walking fractures in reality—and recruit them anyway.

---

### 5.2 The 20 Worlds of the `u00` Cosmos

Interact with any **Colossal Waygate (`Q`)** in the field to open the **Æther Map** and view the real-time **Living Æther Cosmos (`u00`)**, where 20 worlds orbit the underworld singularity **Sin**:

#### The Eight Major Worlds
| # | World | Culture / Theme | Heritage | Narrative Identity |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **Belldor (Camelot)** | Arthurian Knights & Grail Myth | Canon | Your starting road. Phasing ruins, grail sickness, and contested waygates. |
| **2** | **Tyrranus** | Greek & Roman | Folklore | Imperial marble colonnades and gladiatorial frontier outposts across the drift. |
| **3** | **Orion** | Dwarven | Canon | Subterranean forge-world of deep-crust reactors and heavy chassis smiths. |
| **4** | **Novarin** | Orc | Canon | Ancestral homeworld of the orc warbands raiding Belldor's borderlands. |
| **5** | **Chyme** | Draconic | Canon | Crucible spires, volcanic vents, and high-temperature Ichor traditions. |
| **6** | **Golem** | Desert | Folklore | Sun-bleached monoliths and ancient clay-automaton ruins. |
| **7** | **New Novarin** | Elven | Canon | Splintered astral arbors beyond Old Novarin; volatile Ether traditions. |
| **8** | **Sin** | Underworld Singularity | Canon | The chthonic gravitational vortex at the center of the `u00` cosmos. |

#### Minor & Unstable Worlds
- **Seven Minor Worlds**: **Sylvis**, **Vox**, **Victor**, **Jager**, **Ferrous**, **Ebony**, and **Ivory**.
- **Five Unstable (Drift) Worlds**: **Aurora**, **Rhyme**, **Siren**, **Lennus**, and **Malleus**—worlds in severe desynchronization where waygate links are intermittent and hazardous.

---

### 5.3 Three-Tier Map Architecture (`Local Mini-Map`, `Campfire Planet Map`, `Waygate Æther Map`)

Project Orion separates spatial navigation into three distinct map surfaces depending on whether you are checking your field satchel, resting at a campfire waystation, or standing before a colossal waygate:

```
┌───────────────────────────┐   ┌───────────────────────────┐   ┌───────────────────────────┐
│   1. LOCAL MINI-MAP       │   │  2. CAMPFIRE PLANET MAP   │   │   3. WAYGATE ÆTHER MAP    │
│   ([SELECT] -> MAP Tab)   │   │  (Waystation [A] Menu)    │   │   (Waygate [A] Menu)      │
├───────────────────────────┤   ├───────────────────────────┤   ├───────────────────────────┤
│ • Progressive fog-of-war  │   │ • Planetary region & area │   │ • 20-world u00 cosmic     │
│   cartography drawn tile  │   │   atlas for the current   │   │   atlas orbiting Sin      │
│   by tile as you explore  │   │   world (e.g., Belldor)   │   │ • Allows inter-world &    │
│ • Plots terrain, water,   │   │ • Fast-travel between     │   │   regional teleportation  │
│   walls, doors & landmark │   │   attuned Campfires /     │   │   between attuned         │
│   icons (view-only)       │   │   Waystations             │   │   Colossal Waygates       │
└───────────────────────────┘   └───────────────────────────┘   └───────────────────────────┘
```

| Map Surface | How to Open | Scope & Travel Authority |
| :--- | :--- | :--- |
| **Local Mini-Map** | Press **`[SELECT]`** ▸ **`MAP`** tab (or **`[START]`** ▸ **`MINI-MAP`**) | **Local Exploration Only (View-Only)**: Progressively draws visited rooms and `10×10`-tile chunks with tile-accurate terrain, corrosive water, walls, doorways, and landmark icons. Unvisited tiles remain hidden in fog of war. |
| **Planet Map** | Interact **`[A]`** at an **Æther Waystation (`A`, Campfire)** ▸ **`PLANET MAP`** | **Planetary Fast Travel**: Displays the planetary atlas of regions, areas, and attuned Campfire Waystations on your current world, allowing rapid deployment between discovered sanctuaries. |
| **Æther Map** | Interact **`[A]`** at a **Colossal Waygate (`Q`)** ▸ **`ÆTHER MAP`** | **Inter-World & Regional Fast Travel**: Opens the 20-world `u00` cosmic map for inter-world leaps and regional Waygate teleportation. |

---

### 5.4 Navigating the Æther Fog & Campfire Rest Lifecycle

Beyond authored settlements and sanctums, Belldor frays into **Æther Fog**: shifting stretches of ruined country that fold back on themselves. There is no artificial wall at the edge of the map—only deeper fog.

```
   [Key Place: Drop-Pod] ──► [Corridor 1/N..N/N] ──► [Key Place: Border Town]
                                     │
                                     ├──► [Side Pocket] ──► [Reward Cache / Switch / Mini-Boss]
                                     │
                                     └──► [Deep Fog Loop: Depth 1 .. Max]
                                                  │
                                                  ▼
                                        [Deepest Fog Boss]
                                 (Defeating it clears the fog &
                                  returns you to the main path)
```

- **Authored Places & Corridors**: Main roads connect key places (Drop-Pod, Towns, Boss Sanctums, Waystations, Waygates) through corridor rooms that advance your route progress.
- **Side Branches**: Stepping off the main route leads into side pockets holding supply caches, ambushes, or hidden mechanisms without advancing or resetting your main road progress.
- **Going Deeper**: Venturing into the deep fog increases **Fog Density** step by step—mist hangs thicker, vision tightens, and enemies grow more aggressive. At any depth *before* the bottom, you can turn around and retrace your steps safely. Reaching the deepest room triggers a **Fog Boss**; defeating it clears the local fog and returns you to your last anchor on the main path.
- **Campfire Rest Lifecycle (`Fade-to-Black Restoration, First-Campfire Level Unlock, Full Enemy Respawn & Story Hooks`)**:
  - Interacting `[A]` with an **Æther Waystation (`A`, Campfire)** permanently unlocks **Free Character Leveling (`Lv 1–20`, `first_campfire_found = true`)** and opens a dedicated in-world hearth menu separating **Rest at Campfire** and **Planet Map**. *(The `10:1` Gemstone Transmutation Crucible is operated exclusively by the **Cyclopean Magitech Artificer** inside **The Forge** at `4,0` and `6,-1`.)*
  - **Rest Never Forces Fast Travel**: Choosing **Rest at Campfire** keeps you at your current campfire and initiates an immersive `1.3s` **fade-to-black / full-black midpoint / fade-in sequence**.
  - **Full-Black Midpoint Refresh, Death Reset, Repeatable Bosses & One-Time Boss Drops**: At the full-black rest midpoint—and whenever your frame reboots after death—your mech's **Layer 1 Shields**, **Layer 2 Armor Durability**, and **Layer 3 Frame Integrity (`200 HP`)** are fully restored, Reactor Heat is vented, and **all hostile enemies and bosses across the world respawn** (standard patrols, elites, mini-dungeon garrisons, mini-bosses, relic bosses, Grail Knights, and Lady of the Lake re-summoning). On player death, **all dungeon-type areas** (Bog mini-dungeons, both Cathedral mini-dungeons, multi-floor Crypts/Keeps, and Æther Fog loops) and **all non-permanent switches** (local `!` levers, phase barriers, treasure-alcove triggers, and event triggers) reset completely while **major world progression gates** and **opened treasure chests/caches** remain preserved. Every boss can be fought repeatedly, while unique **boss drops** (relics, Forge blueprints, guaranteed boss gear, gemstones, Grail Fragments, Sovereign Seals, and keys) drop **strictly once**—repeat kills award Scrap only. Post-rest **Story Hooks** (`CAMPFIRE_REST_STORY_HOOKS`) evaluate upon waking.

[↑ Back to Master Index](#-master-index-table-of-contents)

---

## 6. The Road Through Belldor (Campaign Field Guide)

> **Belldor teaches you how to fight. Every other world tests whether you learned.**

### 6.1 Stage 1: The Bog (Levels 1–2 · Expanded `62×50`-Chunk / 66-Room Belldor Outskirts Expanse)

You make planetfall inside the flush `3×3`-chunk (`24×24`) **Dropsite (`-3,0`)** at the center of the **`62×50`-chunk (`620×450`-tile) Belldor Outskirts Unified Bog Grid** (`66` authored unified rooms plus the isolated, non-chunked `35×24` **`bedivere_instance`** repeatable boss arena).

- **Spatial Buffer & Boundary Rules (`Open Interior Wilds` vs. `Wilds → Fog` Outer Perimeter)**:
  - **Open Traversable Interior Wilds**: Unassigned space between authored landmarks, roads, and corridors inside the expanse is open, traversable **Wilds** (trees, ruins, marsh brush, and corrosive mire channels) so pilots can scout freely off-road without triggering false fog loops.
  - **Outer Perimeter (`Wilds → Fog`)**: Every outer edge of the unified expanse (`cx <= 3 || cx >= 58 || cy <= 2 || cy >= 46`) transitions through a distinct **Wilds** margin before reaching the deep **Æther Fog** boundary—no authored landmark sits directly against raw Fog.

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
                 |                                              [ OLD CATHEDRAL PATH (3,2) ]
                 |                                                   |
         [ GRAVEYARD PATH ]                              [ GATE APPROACH (3,0) ] --- [ FORWARD RAID CAMP ] --- [ OVERLOOK ]
                 |                                                   |                        |                    |
                 +----(Gate)----> [ TOWN (4,0) ] <----(Gate)---------+                 [ EAST RAVINE (1,0) ] <-----+
                                        |
                    +-------------------+-------------------+
                    |                   |                   |
                [ WILDS ]       [ PRISON (↓) ]        [ ALBION (6,0) ]
                                    (Gate)                (Gate)
                                        |
                                     [ FOG ]
```

- **Belldor Outskirts Landmarks & Structured Campaign Mini-Dungeons (`4-Room Approach → 6-Room Walled Complex w/ Safe Pre-Boss Shrine Buffer → 3×3 Boss Arena`)**: From central **Dropsite (`-3,0`)**, flush corridors run **East** through **Bedivere's Clearing (`1,-1`, optional two-bar Æther Event `@` unlocking the 4-tier repeatable `bedivere_instance`)** into the enclosed **Campsite (`0,0`, heirloom cache `C`, Bog Campfire `A`, locked vault `V`, and Bedivere's Corpse `S`)**; **West/North** to the **Flooded Cathedral Courtyard (`2,2`)** and **Cathedral (`5,0`)**; **North** through **Outskirts Supply Camp** toward the **Upper Corridor** (**Ruined Bell Tower**, **Upper Junction**, **Northwest Chapel `1,2`**, and **Northern Keep `2,-2`**); and **South** along the **v2.2.5 Path to Border Town** — flush into **Old Cathedral Path (`3,2`, `24×20`, crossroads Lantern `L` & alcove cache `C`)**, **Border Town Gate Approach (`3,0`, `35×27`, orc patrols, chasm house, backup `rusted_gate_key`, west link to `0,1` → `1,1`, locked south Rusted Gate to Border Town `4,0`)**, and flush east into **Forward Raid Camp (`bog_raid_camp`, `35×23`, northern corrosive moat, `16` orc raiders, `dungeon_key` cache)** feeding **Mire Escarpment Overlook** and **East Ravine (`1,0`)**. Each of the four Bog campaign sites opens via a **4-room approach path** into a **6-room walled mini-dungeon** (`oneWayEntry = true`, `bossGatedExit = true`, `resetOnLeaveBeforeBoss = true`, culminating in a **safe, enemy-free `16×12` pre-boss Shrine buffer room** with Poe Local Shrine `H`) before entering a large **`3×3`-chunk (`28×24`) boss arena** (`preserveLootedCaches = true`; all enemies and bosses respawn on Campfire Rest):
  1. **Southeast Orc Ravine (`1,0` — First Orc Party Mini-Dungeon)**: Reached south from **Forward Raid Camp (`bog_raid_camp`)** or **Mire Escarpment Overlook**, leading through 4 approach chambers and walled ravine rooms (pre-boss Shrine buffer `bog_orc_d4`) into the `3×3` boss arena guarded by the **Orc War-Chief & Scout Pair** (`first_orc_party_cleared`). Defeating them unseals **Albion Prison (`k`)** south of Border Town (`4,0`).
  2. **Far-East Sunken Reliquary (`-1,2` — Knight Relic I Mini-Dungeon)**: Branched east off the **Upper Corridor Junction (`bog_upper_junction`)**, leading through 4 approach rooms and 6 walled reliquary chambers (pre-boss Shrine buffer `bog_perc_d6`) into the `3×3` boss arena guarded by **Sir Percival & the Bog Wurm Queen** (`mini_dng_percival_cleared`), yielding **Knight Relic I: Tarnished Grail Chalice** (`bedivere_relic_chalice`).
  3. **Northwest Drowned Chapel (`1,2` — Knight Relic II Mini-Dungeon)**: Positioned at the northwest corner west of the **Ruined Bell Tower** (with a southern corridor toward the Cathedral Courtyard), leading through 4 cloister approach rooms and 6 flooded nave chambers (pre-boss Shrine buffer `bog_tris_d6`) into the `3×3` boss arena guarded by **Sir Tristan** (`mini_dng_tristan_cleared`), yielding **Knight Relic II: Broken Spur of Camlann** (`bedivere_relic_spur`).
  4. **Northern Keep / Sunken Watchtower (`2,-2` — Knight Relic III Mini-Dungeon)**: Anchoring the northern flank above the **Upper Corridor** (flanked by Wilds before the northern Fog margin), leading through 4 rampart approach rooms and 6 walled watchtower chambers (pre-boss Shrine buffer `bog_bors_d6`) into the `3×3` boss arena guarded by **Sir Bors & Mire Chieftain Gorgath** (`mini_dng_bors_cleared`), yielding **Knight Relic III: Vial of Avalon Dew** (`bedivere_relic_dew`) and ending automatic Border Town raids once Gorgath falls.
  5. **Flooded Cathedral Courtyard (`2,2`), 4-Floor Cathedral Undercroft (`5,0 → Lady of the Lake 2,1`), Graveyard Crypts (`4,2 → 6F`) & Abyssal Bog Wurm Hive Nest (`8,42`)**: The Cathedral Courtyard pairs directly with **Cathedral Main Floor (`5,0`)** on its west side (`5,0` descends West into the 4F Cathedral Undercroft and connects South to **Cathedral Graveyard `4,2`**, which descends into the **6F Sunken / Cathedral Crypts** and runs along the southwest Graveyard Path to Border Town's West Gate). Deep in the off-path southwest Wilds (`8,42`) lies the **Abyssal Bog Wurm Hive Nest**. Across the expanse, Bog mobs deploy in terrain-fit squads (Wurms in corrosive water basins, Orc Warriors at chokes, Orc Scouts & Bog Crawlers behind ruins).

> [!TIP]
> **Choices in the Mist (Spoiler-Free Hints)**:
> - **The First Campfire (`0,0`)**: Discovering and kindling your first Campfire Waystation unlocks free feat-driven character leveling from your kit's starting level (**Lv 3–5**) up to **Level 20** and restores your mech while respawning all world enemies and bosses on rest.
> - **The Poe (2nd Bog Campfire Rest)**: Resting at the Bog Campfire (`0,0`) a **second time** spawns the lantern-spirit **Poe**—guiding it earns a lasting companion that illuminates the dark, dissolves the Poe-veiled sightline in Bedivere's Clearing (`1,-1`), reveals submerged Bog Wurms, and auto-kindles interior **Poe Shrines (`H`)** inside safe entry and pre-boss buffer rooms.
> - **Wayfarer Lanterns (`L`) & Buffer Shrines (`H`)**: Lighting any exterior **Wayfarer Lantern** outside a dungeon or mini-dungeon entry door permanently pins its marker and reveals that entire location on your Local Mini-Map, while safe, enemy-free `16×12` buffer rooms house **Poe Shrines (`H`)** on B1F entry and immediately before every boss arena.
> - **Campsite & Bedivere's Clearing (`1,-1` → `0,0`)**: Kindling the Campfire unlocks the vault (`V`) with the **Rusted Gate Key** and reveals **Bedivere's Corpse (`S`)**—whether you take his **Signet Ring** determines how Camelot loyalists treat you in Border Town. Challenging `@` in `1,-1` pits you against Sir Bedivere's animated two-bar echo and unlocks the 4-tier repeatable **`bedivere_instance`** arena.

---

### 6.2 Stage 2: Camelot Border Town (`40×30` 5-Gate Seamless Settlement), Civilian Survival AI & Victory Map Reveal (Levels 3–6)

Unlocking the **Border Town North Bog Gate (`3,0` → `4,0`)** with the `rusted_gate_key` leads into a seamless `40×30` walled frontier settlement featuring **5 Active Gates** (`North Bog Gate` from `3,0`, `Northwest Cathedral Gate` into `5,0` Cathedral Main Floor, `West Graveyard Gate` into `4,2` Cathedral Graveyard & 6F Cathedral Crypts, `South-Central Albion Prison Gate` into `2F Albion Prison`, and `East Albion Gate` into `6,0` Albion Causeway Gate):

| Persona / AI Class | Role & Location | Behavior During Peace & Orc Invasion (`orc_raid_active`) |
| :--- | :--- | :--- |
| **Non-Combative Civilians** (`npcAiClass: 'civilian_non_combat'`) | **Quartermaster Garrick**, **Old Aldous**, **Mirella**, **Master Oswin**, **Sister Elspeth**, **Brother Caelum**, **Wounded Scout Hale** & **Townsfolk** | **Never initiate combat against the player** (`provokedByPlayer === false`) unless struck first by the pilot. During an Orc Raid (`orc_raid_active`), civilians flee toward walled interiors for shelter; sheltered indoor vendors are ignored by raiders unless exposed in open streets. |
| **Militant Guards** (`npcAiClass: 'militant_guard'`) | **Border Town Guards** & **Loyalist Sentries** | Actively engage Orc Raiders during invasions to defend civilians. Only turn hostile toward the pilot if attacked first or if a Camelot loyalist spots you carrying Bedivere's stolen Signet Ring (`bedivere_ring_choice === 'taken'`). After your first raid victory, guards and **Quartermaster Garrick** let you sound the war horn on demand to start a repeatable raid. |

- **Border Town Orc Raid Lifecycle & Raider AI (`v2.2.4`)**:
  - **Pre-Raid Warning & Repeatable Guard Triggers**: Automatic raids open with a `60`-second twilight/lamp-snuff warning before Wave 1 hits; after surviving your first raid, talking to **Border Town Guards** or **Quartermaster Garrick** offers a repeatable manual raid trigger (`5`-second lamp-snuff warning → Wave 1).
  - **Ending Automatic Raids**: Defeating **Mire Chieftain Gorgath** in the Northern Keep (`2,-2`) permanently halts automatic Border Town raids while keeping manual guard-triggered raids available whenever you want to defend the town again.
  - **Raider Target Priority & Wall-Safe Navigation**: Orc raiders strictly prioritize **Player first → Militant Guards second → open-street Civilians last** (ignoring vendors sheltered inside buildings), immediately lock onto the player whenever struck or stepped into combat range, and route cleanly around Border Town's walls and doorways using corner-safe BFS grid pathfinding so raiders never snag on building corners.
- **Victory in Border Town Defense (`border_town_raid_victory`)**: Repelling the Orc Invasion wave sets `border_town_raid_victory = true`, **reveals the safe northern perimeter route around The Bog to the `NW` Cathedral Courtyard breach (`3,0 → 2,-2 → 2,2`) on your Local Mini-Map (`MAP` tab)**, and unlocks gratitude dialogue from survivors directing you to the three Bog Knight Mini-Dungeons (`-1,2`, `1,2`, `2,-2`) and the Lady of the Lake Sanctum (`2,1`).

---

### 6.3 Stage 3: Fixed-Depth Dungeons, Escalating Descents, Lady of the Lake & Boss Return Flames

- **Expanded Dungeon Architecture (`24×18` Combat · `28×24` Boss Arenas · `16×12` Safe Buffers & Shrines)**: All five multi-floor delves (**Cathedral Undercroft `4F`**, **Albion Prison `2F`**, **Cathedral Crypts `6F`**, **Sunken Spire `4F`**, and **Cathedral Ring `2F`**) open every floor with a **safe, enemy-free `16×12` entry buffer room** (containing a Poe Shrine `H` on **B1F only**), expand combat and puzzle halls to **`24×18`**, place a **safe, enemy-free `16×12` pre-boss Shrine buffer room (`H`)** immediately before every boss chamber, and feature spacious **`28×24` boss arenas** (`40×30` for Lady of the Lake `2,1`) with zero Shrines inside the arenas themselves.
- **4-Floor Cathedral Undercroft (`5,0 → B1F–B4F → 2,1`) & Dynamic 3-Relic Pedestal**: Entering the Cathedral Undercroft West from the Cathedral Main Floor (`5,0`, reachable from `2,2` East, `4,2` South, and `4,0` NW Gate) leads through 4 fixed dungeon floors and B4F pre-boss Shrine buffer `und_f4_buf` into the `40×30` **Lady of the Lake Arena (`2,1`)**. Interacting with the **Sunken Avalon Pedestal (`^`)** checks for all **3 Bog Knight Relics** (`bedivere_relic_chalice` from `-1,2`, `bedivere_relic_spur` from `1,2`, and `bedivere_relic_dew` from `2,-2`). Offering all three awakens **The Lady of the Lake**, who drops **The Scabbard of Avalon** (`scabbard_of_avalon`) on your first victory (and Scrap on repeat kills).
- **Fixed-Depth Dungeons vs. Escalating Descents, Starting-Shrine Extraction & No Floor Healing (`v2.2.3`)**: Each multi-floor delve is tracked independently and entered strictly from its own world entrance. **Cathedral Undercroft (`4F`)**, **Cathedral Crypts (`6F`, `B1F–B6F` from `4,2`)**, and **Albion Prison (`2F`, from `4,0` South)** are **Fixed-Depth Dungeons**, while **Sunken Spire (`4F`, from `9,-1`)** and **Cathedral Ring (`2F`, from `8,1`)** are **Escalating Descents** that unlock higher-difficulty depths once the current depth is cleared. Selecting **`Extract to Surface`** at any dungeon floor conduit returns you to that dungeon's safe **`B1F` entry-buffer starting shrine** while preserving current floor progress until you rest or re-enter; transitioning between floors or extracting **never restores HP, armor, shields, energy, heat, ammo, or cooldowns**—only Campfires and respawns restore your frame.
- **Boss Arena Blue Return Campfire & Post-Defeat Reliquaries**: Defeating **any boss and its arena hostiles** (Mini-Dungeons, Bog Relic Knights, Spoke Keeps, Inner Citadel, multi-floor Dungeon/Descent bosses, Deep-Fog bosses, or Lady of the Lake)—including on repeat kills—ignites a centered **blue Campfire** (sharing the Campfire asset with animated cobalt-blue flame and blue-tinted room lighting) that warps you directly outside that dungeon or mini-dungeon entrance door on interaction. Boss-arena Reliquaries (`V`) and Caches (`C`) sit right beside the centered fire and stay hidden during combat until the boss falls, appearing beside the fire on defeat (or visibly opened if already looted on an earlier run). Local Shrines (`H`) appear strictly in safe entry buffers/vestibules and pre-boss Shrine buffer rooms (never inside boss arenas or hostile gatehouses). All dungeons and non-permanent switches reset on death while preserving opened treasure chests, lit Lantern reveals, and unlocked Descent depths.

---

### 6.4 Stage 4: Albion Heartland Hub, Four Open Spoke Capitals & The Inner Citadel (Levels 6–10)

Beyond Border Town's **East Albion Gate (`4,0` → `6,0`)** lies the **Albion Heartland Hub** and its four open radial **Spoke Capitals**:

| Zone & Coordinate | Guardian / Landmark | Sovereign Seal / Function |
| :--- | :--- | :--- |
| **Albion Causeway Gate (`6,0`)** | Central Waystation Hearth (`A`) | Primary entry into Albion Outer Wards from Border Town (`4,0`). |
| **The Artisan Bailey (`6,-1`)** | **Cyclopean Dwarf Forge** | Mastercraft Frame, Armor Blueprint (`Sets 12–15`), and Relic reforging sanctuary. |
| **The Tournament Lists (`6,1`)** | Royal Tilt-Yard Champions | Repeatable combat trials and knightly duels. |
| **Round Table Concourse (`8,0`)** | **Belldor Colossal Waygate (`Q`)** | Radial 4-Spoke nexus & **4-Seal Citadel Gate (`G`)** to the Inner Citadel (`9,0`). |
| **North Spoke: Carduel (`8,-1`)** | **Sir Gawain** (*The Green Chapel Hold*) | One-way boss-gated Keep; awards **Seal of the North March** (`seal_north_march`). |
| **West Spoke: Caer-Usk (`8,1`)** | **Sir Pellinore & Questing Beast** (*The Chapel Perilous*) | One-way boss-gated Keep; awards **Seal of the Legion** (`seal_legion`). |
| **Southwest Spoke: Tintagael (`8,2`)** | **Sir Gareth** (*Tower of the Red Launds*) | One-way boss-gated Keep; awards **Seal of the Tide** (`seal_tide`). |
| **East Spoke: Joyous Gard (`9,-1`)** | **Sir Lancelot** (*The Dolorous Tower*) | One-way boss-gated Keep; awards **Seal of the White Tower** (`seal_white_tower`). |
| **Albion Inner Citadel: Castle of Maidens (`9,0`)** | **Sir Galahad**, *The Pure Sentinel* | Requires all **4 Sovereign Seals** to unbar from `8,0`; guards the approach to Pendragon Keep. |
| **Albion Inner Citadel: High Keep of Pendragon (`10,0`)** | **King Arthur**, *Sovereign of the Broken Crown* | World Boss of Belldor (`arthur_defeated`); unseals inter-world Waygate alignment across `u00`. |

[↑ Back to Master Index](#-master-index-table-of-contents)

---

## 7. Complete Equipment, Weapons, Hardware & Items Reference

### 7.1 All 133 Registered Weapons Across the 8 Weapon Classes (`72 Custom` + `9 Field Legacy` + `44 Magitech` + `2 Bedivere Heirloom Uniques` + `6 Legendary` + `3 Lore-Bound Relics`)

Project Orion features **133 registered weapons** organized into **8 Weapon Classes**, each containing **9 shared Functional Weapon Types**, plus **3 Lore-Bound Legendary Companion Relics**:
- **`Custom` Subtype (`weaponTier: 'customizable'` · `72` Archetypes + `9` Starting-Kit Field Legacy = `81` Total)**: Feature **3 Non-Sequential Component Slots** (`3S`: `CONTACT`, `DELIVERY`, `REGULATION`) in the Armory Workbench for installing any of the **65 Bespoke Weapon Components** (`33 Crafted` with `1G` socket, `32 Looted` with `1–3G` sockets).
- **`Magitech` & Heirloom Unique Subtype (`weaponTier: 'unique'` · `44` Unique Purist Relics + `2` Bedivere Heirloom Uniques = `46` Total)**: Named manufacturer relics that share a functional weapon class with their customizable counterparts while preserving legacy epithets (*"the Siegebreaker"*, *"this hallowed scepter"*, *"Grace Edge"*, *"the Aegis Charge Buckler"*). Governed by **Four Hardware Architecture Tiers** (`0S + 1G` `SEALED_MONOLITH`, `1S + 1G` `SEMI_SEALED_ASSEMBLY`, `2S + 1G` `MODULAR_FRAME_RELIC`, and `3S + 1G` `REFERENCE_PLATFORM` on `N-55 Gladius` and `BD-20 Bedivere's Sword`) plus **Purist Resonance Passives** paired with the **`18` Tier IV Specialist Codices (`S-01..S-18`)** and **5 Core Feat Chains (`C-03`, `C-04`, `C-10`, `C-14`, `C-18`)**. Also includes Sir Bedivere's two Campsite (`0,0`) heirloom uniques (`BD-20 Bedivere's Sword`, `TI-210 Bedivere's Heater`).
- **`Legendary` Subtype (`weaponTier: 'legendary'` · `6` Playable Folklore Artifacts across `5` World Entries + `3` Lore-Bound Companion Mounts)**: Reject all 65 standard components (`allowStandardMods: false`) and elemental gemstones (`maxGemSlots: 0`). Each carries permanent rule-breaking **Engine Hooks** (`LegendaryEngineHook`) tied to its origin world's folklore, and 3 of the 5 entries expose **1 Lore-Bound Companion Mount** (*The Scabbard of Avalon* on *Excalibur*, *Juuchi Yosamu* on *Yawarakai-Te*, and *Medusa's Head* on *Aegis*).

#### 1. Shields (`9 Custom` + `5 Magitech` + `1 Legendary` = `15`)
| Subtype | Functional Class | Weapon Name (& Preserved Epithet) | Damage Type | Weight Class | Architecture / Slots | Combat Identity & Paired Doctrine / Hook |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `Custom` | `Buckler` | **Buckler** | Impact | Light (`5 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Compact, fist-held iron boss designed for active parrying, deflection, and close-quarters hand-to-hand binding |
| `Magitech` | `Buckler` | **TI-110 Aegis Buckler** (*"the Aegis Charge Buckler"*) | Impact | Light (`5 WT`) | `1S + 1G` (`DELIVERY`) | Guardian hard-light rimmed buckler; paired with `Spear & Buckler` (*Hard-Light Rim Deflection*) |
| `Custom` | `Heater` | **Heater** | Impact | Medium (`10 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Compact, triangular cavalry shield offering high torso coverage without impeding weapon clearance |
| `Custom` | `Tower` | **Tower** | Impact | Heavy (`22 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Heavy, slightly curved full-length pavis designed to establish a portable defensive wall against ranged volleys |
| `Custom` | `Norman` | **Norman** | Impact | Medium (`13 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Teardrop kite shield elongated at the base to protect a rider's flank and leg |
| `Custom` | `Scutum` | **Scutum** | Impact | Heavy (`19 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Semi-cylindrical curved rectangular shield engineered for overlapping frontline legion formations |
| `Magitech` | `Scutum` | **TI-400 Aegis Scutum** | Impact | Heavy (`18 WT`) | `1S + 1G` (`REGULATION`) | Guardian interlocking siege scutum; paired with `Legionary Specialist` (*Interlocking Testudo Wall*) |
| `Legendary` | `Scutum` | **Aegis** (→ **Aegis of the Gorgon**) | Impact | Medium (`14 WT`) | `1 Lore-Bound` (*Medusa's Head*) | Tyrranus divine shield (`165 DUR / 14 RTG / 10 THR`); `UNBREAKABLE_DIRECTIONAL_GUARD` + `BYPASS_BOSS_CC_IMMUNITY_PETRIFY` (*Gorgon's Gaze*) |
| `Custom` | `Corona` | **Corona** | Beam | Medium (`11 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Radiant magitech projection ring generating a localized solar flare field that incinerates incoming projectiles |
| `Magitech` | `Corona` | **TI-350 Radiant Corona** | Pulse | Medium (`11 WT`) | `0S + 1G` (`SEALED_MONOLITH`) | Guardian solar halo barrier; paired with `Knightly Bastard` (*Solar Flare Deflection*) |
| `Custom` | `Mote` | **Mote** | Pulse | Light (`6 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Swarm of orbiting micro-kinetic shields that dynamically drift to intercept incoming ballistics |
| `Magitech` | `Mote` | **CL-150 Ward Mote** | Pulse | Light (`6 WT`) | `0S + 1G` (`SEALED_MONOLITH`) | Cleric autonomous choir-ward array; paired with `Scepter & Ward` (*Autonomous Orbiting Ward*) |
| `Custom` | `Disc` | **Disc** | Wave | Light (`7 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Revolving hard-light barrier that rotates around the forearm to disperse ballistic momentum |
| `Magitech` | `Disc` | **VX-10 Eclipse Disc** | Pierce | Light (`6 WT`) | `0S + 1G` (`SEALED_MONOLITH`) | Rogue phase-chakram parry disc; paired with `Sword & Buckler` (*Phase-Skip Ricochet*) |
| `Custom` | `Rhom` | **Rhom** | Beam | Heavy (`18 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Asymmetric rhombus-phase energy lattice calibrated to shatter high-caliber kinetic munitions |

#### 2. Bows (`9 Custom` + `2 Magitech` = `11`)
| Subtype | Functional Class | Weapon Name | Damage Type | Weight Class | Architecture / Slots | Combat Identity & Paired Doctrine |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `Custom` | `Self Bow` | **Self Bow** | Pierce | Light (`5 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Primitive bow fashioned from a single continuous stave of conditioned hardwood |
| `Custom` | `Short Bow` | **Short Bow** | Pierce | Light (`6 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Lightweight, quick-drawing bow optimized for swift skirmishing and confined ambushes |
| `Custom` | `Flat Bow` | **Flat Bow** | Pierce | Medium (`9 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Broad-limbed stave engineered to distribute mechanical stress evenly; Action 4 (`[Y] Hold`) is non-blocking *Flat-Limb Counter-Step* (`isBlock: false`) |
| `Custom` | `Recurve Bow` | **Recurve Bow** | Pierce | Medium (`10 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Bow with outward-curving limb tips that accelerate arrow velocity |
| `Magitech` | `Recurve Bow` | **M-300 Cantabrian Recurve** | Pierce | Medium (`9 WT`) | `2S + 1G` (`CONTACT`, `REGULATION`) | Rogue gyro-stabilized outrider recurve (aliases legacy `M-300 Hasta`); paired with `Mounted Archer` (*Cantabrian Glide Draw*) |
| `Custom` | `Reflex Bow` | **Reflex Bow** | Pierce | Light (`7 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Aggressively pre-stressed limb profile delivering high-velocity snap-fire power |
| `Custom` | `Composite Bow` | **Composite Bow** | Pierce | Medium (`11 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Layered construct of horn, wood, and sinew bonded with alchemical resin |
| `Custom` | `Long Bow` | **Long Bow** | Pierce | Heavy (`16 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Tall, high-draw-weight war bow capable of driving heavy bodkin shafts through armor plating |
| `Custom` | `Compound Bow` | **Compound Bow** | Pierce | Medium (`13 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Engineered pulley-and-cam mechanical rig that reduces holding weight at full draw |
| `Custom` | `Great Bow` | **Great Bow** | Pierce | Heavy (`20 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Monstrous oversized war bow launching heavy harpoons capable of staggering constructs |
| `Magitech` | `Great Bow` | **M-450 Arbalest Greatbow** | Pierce | Heavy (`18 WT`) | `1S + 1G` (`CONTACT`) | Warrior magnetic-rail siege greatbow (aliases legacy `M-450 Pilum`); paired with `Yeoman Longbow` (*Magnetic Rail Overdraw*) |

#### 3. Casters (`9 Custom` + `11 Magitech` = `20`)
| Subtype | Functional Class | Weapon Name (& Preserved Epithet) | Damage Type | Weight Class | Architecture / Slots | Combat Identity & Paired Doctrine / Chain |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `Custom` | `Bolt Caster` | **Bolt Caster** | Pierce | Light (`6 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Direct-channel focal barrel condensing raw ether into high-velocity kinetic penetrators |
| `Magitech` | `Bolt Caster` | **N-55 Gladius** | Impact | Medium (`10 WT`) | `3S + 1G` (`REFERENCE_PLATFORM`) | Warrior BCU reference bolter (`all 3 domains open`); paired with `Repeating Arbalest` (*BCU Reference Stabilizer*) |
| `Magitech` | `Bolt Caster` | **SV-12 Viper** | Pierce | Light (`6 WT`) | `2S + 1G` (`CONTACT`, `REGULATION`) | Rogue high-fire-rate CQC submachine caster (aliases legacy `SV-18 Serpent`); paired with `Boarder Specialist` (*Point-Blank Viper Volley*) |
| `Magitech` | `Bolt Caster` | **SR-440 Shadowfang** | Pierce | Medium (`11 WT`) | `2S + 1G` (`DELIVERY`, `REGULATION`) | Rogue long-range marksman bolter; Apex Relic for Core Chain `C-03` (*Phantom Strike → Phantom Sniper*) |
| `Magitech` | `Bolt Caster` | **B-25 Brushcutter** | Pierce | Heavy (`18 WT`) | `1S + 1G` (`REGULATION`) | Marauder twin-rotor suppression cannon; Apex Relic for Core Chain `C-10` (*Suppression Chainfire → Avalanche Surge*) |
| `Custom` | `Beam Caster` | **Beam Caster** | Beam | Medium (`10 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Continuous collimated emitter sustaining a coherent lance of focused thermal energy |
| `Magitech` | `Beam Caster` | **RS-450 Radiant Projector** | Beam | Medium (`11 WT`) | `1S + 1G` (`REGULATION`) | Guardian barrier-harmonic beam projector; Apex Relic for Core Chain `C-14` (*Stabilizer Pulse → Radiant Convergence*) |
| `Magitech` | `Beam Caster` | **WZ-650 Prism Lance** | Beam | Medium (`12 WT`) | `1S + 1G` (`REGULATION`) | Wizard variable-intensity prism beam rifle (aliases legacy `CL-700 Sanctifier`); paired with `Archmage Staff` (*Prismatic Intensity Ramp*) |
| `Custom` | `Arc Caster` | **Arc Caster** | Pulse | Light (`7 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Conductively tuned emitter fork discharging cascading chain lightning across clustered targets |
| `Magitech` | `Arc Caster` | **WZ-450 Sparkstrike** | Pulse | Medium (`10 WT`) | `1S + 1G` (`REGULATION`) | Wizard rapid forked-lightning carbine; paired with `Spellblade Specialist` (*Forked Lightning Jump*) |
| `Custom` | `Pulse Caster` | **Pulse Caster** | Pulse | Medium (`10 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Cyclic resonance chamber firing rhythmic concussive soundwaves |
| `Magitech` | `Pulse Caster` | **ARC Conductor** | Pulse | Light (`6 WT`) | `2S + 1G` (`CONTACT`, `DELIVERY`) | Wizard lightweight emergency energy pistol (aliases legacy `CL-350 Litany`); paired with `Spellblade Specialist` (*Emergency Capacitor Tap*) |
| `Custom` | `Wave Caster` | **Wave Caster** | Wave | Medium (`12 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Wide-aperture diffuser unleashing rolling horizontal crests of force |
| `Magitech` | `Wave Caster` | **CL-500 Absolution** (*"Grace Edge"*) | Wave | Medium (`11 WT`) | `1S + 1G` (`REGULATION`) | Cleric area purification wave projector; Apex Relic for Core Chain `C-18` (*Radiant Overflow → Infinite Wellspring*) |
| `Custom` | `Blast Caster` | **Blast Caster** | Blast | Medium (`13 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | High-pressure compression nozzle delivering volatile shockwave detonations |
| `Magitech` | `Blast Caster` | **M-350 Mauler** | Blast | Medium (`13 WT`) | `2S + 1G` (`CONTACT`, `REGULATION`) | Marauder tri-barrel explosive breach cannon; paired with `Siege Battery` (*Tri-Barrel Breach Salvo*) |
| `Custom` | `Nova Caster` | **Nova Caster** | Wave | Heavy (`16 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Omnidirectional release matrix discharging an expanding radial burst of energy |
| `Custom` | `Meteoric Caster` | **Meteoric Caster** | Blast | Heavy (`18 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Atmospheric ionization channel commanding aerial bolide barrages |
| `Custom` | `Stellar Caster` | **Stellar Caster** | Beam | Heavy (`21 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Astrological focus drawing down hyper-dense fusion beams |
| `Magitech` | `Stellar Caster` | **WZ-800 Arclight Cannon** | Beam | Heavy (`22 WT`) | `0S + 1G` (`SEALED_MONOLITH`) | Wizard long-range singularity beam cannon; Apex Relic for Core Chain `C-04` (*Anchored Focus → Arcane Annihilation*) |

#### 4. Spears (`9 Custom` + `5 Magitech` = `14`)
| Subtype | Functional Class | Weapon Name | Damage Type | Weight Class | Architecture / Slots | Combat Identity & Paired Doctrine |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `Custom` | `Short Spear` | **Short Spear** | Pierce | Light (`7 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Handy six-foot thrusting spear built for swift one-on-one skirmishing |
| `Custom` | `Winged Spear` | **Winged Spear** | Pierce | Medium (`10 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Thrusting spear flanked by side lugs behind the head to entangle enemy weapon shafts |
| `Custom` | `Javelin` | **Javelin** | Pierce | Light (`6 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Light, front-weighted throwing shaft engineered for high-velocity ballistic piercing |
| `Custom` | `Spetum` | **Spetum** | Pierce | Medium (`12 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Long thrusting spear with crescent side blades designed to hook armor and parry strikes |
| `Magitech` | `Spetum` | **WZ-200 Manticore** *(formerly Manacore Staff)* | Wave | Heavy (`16 WT`) | `1S + 1G` (`DELIVERY`) | **Bo Staff / Spell-Polearm**: Wizard AoE mana-discharge fulcrum polearm retaining `Spetum` feats and preserved `A2`/`A3` lore spells; spinning base chain & `A4/A5` horizon waves. Pair solo or with `Mote`/`Battery` only. |
| `Custom` | `Broad Spear` | **Broad Spear** | Pierce | Medium (`13 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Wide, leaf-bladed spear optimized for deep cutting wounds and heavy thrusts |
| `Custom` | `Partisan` | **Partisan** | Pierce | Medium (`14 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Broad double-edged spear head mounted with sharp basal projections |
| `Magitech` | `Partisan` | **S-3 Viper Partisan** | Pierce | Light (`8 WT`) | `2S + 1G` (`DELIVERY`, `REGULATION`) | Guardian agile skirmish partisan; paired with `Spear & Buckler` (*Viper Skirmish Feed*) |
| `Magitech` | `Partisan` | **LS-900 Swordspear** | Wave | Medium (`14 WT`) | `1S + 1G` (`REGULATION`) | Guardian mana-channeling cleave polearm; paired with `Spear & Shield` (*Harmonic Crest Sweeper*) |
| `Custom` | `Pike` | **Pike** | Pierce | Heavy (`18 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Long-reach infantry polearm built to break charges in phalanx formations |
| `Magitech` | `Pike` | **HL-310 Sarissa Pike** | Pierce | Heavy (`20 WT`) | `1S + 1G` (`DELIVERY`) | Guardian counter-balanced 1H/2H magnetic sarissa; paired with `Phalanx Specialist` (*Magnetic Counter-Torque Grip*) |
| `Custom` | `Boar Spear` | **Boar Spear** | Pierce | Heavy (`16 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Thick-shafted spear fitted with a cross-bar to halt charging beasts and vanguards |
| `Custom` | `Lance` | **Lance** | Impact | Heavy (`21 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Heavy tapered cavalry spear with vamplate guard for high-momentum charges |
| `Magitech` | `Lance` | **HL-220 Lightburst Lance** | Beam | Heavy (`22 WT`) | `0S + 1G` (`SEALED_MONOLITH`) | Guardian reactor-linked judgment lance; paired with `Cataphract Specialist` (*Judgment Strike Overdrive*) |

#### 5. Impact & Axes (`9 Custom` + `2 Magitech` = `11`)
| Subtype | Functional Class | Weapon Name (& Preserved Epithet) | Damage Type | Weight Class | Architecture / Slots | Combat Identity & Paired Doctrine |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `Custom` | `Cudgel` | **Cudgel** | Impact | Light (`6 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Weighted hardwood club reinforced with metal studs |
| `Custom` | `Mace` | **Mace** | Impact | Medium (`11 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Flanged steel head mounted on an iron shaft to crush rigid plate |
| `Magitech` | `Mace` | **CL-210 Sanctum Mace** (*"this hallowed scepter"*) | Wave | Medium (`10 WT`) | `1S + 1G` (`DELIVERY`) | Cleric choir-bell hybrid mace & triage staff; paired with `Scepter & Ward` (*Choir Bell Triage*) |
| `Custom` | `Spike` | **Spike** | Pierce | Light (`8 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Dedicated armor-piercing war pick concentrating force onto a fine steel tooth |
| `Custom` | `Hammer` | **Hammer** | Impact | Medium (`14 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Compact war hammer with a flat striking face and an opposing armor-piercing beak |
| `Custom` | `Mallet` | **Mallet** | Impact | Heavy (`20 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Heavy two-handed maul built for devastating ground slams that shatter defenses |
| `Custom` | `Tomahawk` | **Tomahawk** | Pierce | Light (`7 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Light, nimble throwing axe equally lethal in close melee or spun from the hand |
| `Custom` | `Parashu` | **Parashu** | Pierce | Medium (`13 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Crescent-bladed war axe balanced for deep cleaving arc strikes |
| `Custom` | `Labrys` | **Labrys** | Impact | Heavy (`17 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Symmetrical double-bitted war axe dangerous on both forward and backswings |
| `Custom` | `Battle Axe` | **Battle Axe** | Impact | Heavy (`19 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Broad war axe perched on a long haft to sever limbs and split shields |
| `Magitech` | `Battle Axe` | **B-55 Skjaldborg Axe** (*"the Siegebreaker"*) | Impact | Medium (`13 WT`) | `1S + 1G` (`DELIVERY`) | Marauder thermal-vented bearded war axe; paired with `Viking Raider` (*Siegebreaker Exhaust Vent*) |

#### 6. Blades: Curved (`9 Custom` + `5 Magitech` + `3 Legendary` = `17`)
| Subtype | Functional Class | Weapon Name (& Transformed Title) | Damage Type | Weight Class | Architecture / Slots | Combat Identity & Paired Doctrine / Hook |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `Custom` | `Wakizashi` | **Wakizashi** | Pierce | Light (`5 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Traditional companion sidearm forged for rapid duels and close-quarters defense |
| `Magitech` | `Wakizashi` | **S-4 Whisper Wakizashi** | Pierce | Light (`5 WT`) | `1S + 1G` (`REGULATION`) | Rogue monomolecular companion blade (aliases legacy `S-4 Whisper Blade`); paired with `Daisho Specialist` (*Monomolecular Riposte*) |
| `Custom` | `Katana` | **Katana** | Pierce | Medium (`10 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Medium-length curved blade folded in master smithing traditions for slashing and piercing |
| `Magitech` | `Katana` | **S-8 Ghost Katana** | Pierce | Medium (`9 WT`) | `1S + 1G` (`DELIVERY`) | Rogue phase-edged iaijutsu katana; paired with `Daisho Specialist` (*Iaijutsu Phase Draw*) |
| `Legendary` | `Katana` | **Yawarakai-Te** (→ **Yawarakai-Te & Juuchi Yosamu**) | Pierce | Medium (`9 WT` / `16 WT` fused) | `1 Lore-Bound` (*Juuchi Yosamu*) | New Novarin Masamune katana (`~0.80×` solo BCU, `+20%` windup, `-20%` hit window); `DR_OUTSIDE_ACTIVE_HIT_FRAMES` (`20%` DR outside hit frames; fuses with *Juuchi Yosamu* for `2×` twin-blade strike execution & 100% all-phase `20%` DR) |
| `Legendary` | `Katana` | **Juuchi Yosamu** | Pierce | Medium (`9 WT`) | `0 Slots` (or mounts into `Yawarakai-Te`) | Novarin Muramasa katana (`~0.80×` solo BCU, `-20%` windup, `+20%` hit window); `DR_DURING_ACTIVE_HIT_FRAMES` (`20%` DR during active hit frames; wielded standalone or slotted into *Yawarakai-Te*) |
| `Custom` | `Khopesh` | **Khopesh** | Pierce | Light (`8 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Ancient sickle-sword with an outer-curved edge designed to hook shields |
| `Magitech` | `Khopesh` | **S-2 Turbine Khopesh** | Pierce | Light (`6 WT`) | `2S + 1G` (`DELIVERY`, `REGULATION`) | **Roped / Chained Hook-Blade**: Turbine-driven tethered sickle-sword (`A2` *Chain-Whip Lash*, `A3` *Turbine Reel-Pull* `2.25×` L1 strip + inward pull) trailing a thin curved chain; decoupled from `Kaad` clinch links. |
| `Legendary` | `Khopesh` | **Knives of the Lake of Fire** (`maxObtainableCopies: 4`) | Pierce | Light (`8 WT`) | `0 Slots` (True Dual-Wield `slot1 + slot2`) | Golem bronze flame-sickles; `PERMANENT_KILL_PREVENT_RESURRECT` (slain enemies cannot self-reassemble, death-split, or revive) + Action 3 *Glance of the Gatekeeper* frontal stun/blind cone (widened when dual-wielded) |
| `Custom` | `Shotel` | **Shotel** | Pierce | Light (`8 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Deeply curved sickle blade engineered to reach around shields and bypass guard |
| `Custom` | `Odachi` | **Odachi** | Pierce | Heavy (`17 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Immense two-handed battlefield sword deployed to sweep through vanguards |
| `Magitech` | `Odachi` | **S-9 Turbine Odachi** | Pierce | Heavy (`19 WT`) | `1S + 1G` (`REGULATION`) | **Weighted Chain / Meteor-Cleaver**: Centrifugal turbine great-katana (`A2` *Orbiting Spool Sweep*, `A5` *Tethered Great-Throw* with thin curved chain return); standalone pairing. |
| `Custom` | `Kilij` | **Kilij** | Pierce | Medium (`11 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Nomad cavalry sabre with a flared yelman tip that accelerates draw-cuts |
| `Custom` | `Falx` | **Falx** | Pierce | Heavy (`15 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Two-handed forward-curving war blade designed to hook over tower shields |
| `Magitech` | `Falx` | **B-40 Ripper Falx** | Pierce | Medium (`12 WT`) | `1S + 1G` (`REGULATION`) | Marauder motorized chain-toothed rhomphaia; paired with `Shield-Breaker Specialist` (*Chain-Ripper Guard Hook*) |
| `Custom` | `Dao` | **Dao** | Pierce | Medium (`12 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Single-edged broadsword with a flared slashing belly for rapid sweeping forms |
| `Custom` | `Dadao` | **Dadao** | Impact | Heavy (`18 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Heavy two-handed military cleaver built for brutal overhead chops |

#### 7. Blades: Straight (`9 Custom` + `8 Magitech` + `2 Legendary` = `19`)
| Subtype | Functional Class | Weapon Name (& Transformed Title) | Damage Type | Weight Class | Architecture / Slots | Combat Identity & Paired Doctrine / Hook |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `Custom` | `Cinquedea` | **Cinquedea** | Pierce | Light (`5 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Broad, five-finger-wide guild dagger tapering sharply to a thrusting point |
| `Magitech` | `Cinquedea` | **S-5 Whisper Cinquedea** | Pierce | Light (`5 WT`) | `1S + 1G` (`DELIVERY`) | Rogue parrying main-gauche dagger; paired with `Rapier & Dagger` (*Five-Finger Blade Catch*) |
| `Custom` | `Spatha` | **Spatha** | Pierce | Medium (`9 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Straight, medium-length double-edged cavalry sword for sweeping slashes |
| `Magitech` | `Spatha` | **N-60 Limitanei Spatha** | Pierce | Medium (`9 WT`) | `2S + 1G` (`CONTACT`, `REGULATION`) | Warrior frontier garrison spatha; paired with `Limitanei Specialist` (*Plumbata Breach Signal*) |
| `Magitech` | `Spatha` | **N-75 Praetorian Spatha** | Pierce | Medium (`10 WT`) | `1S + 1G` (`REGULATION`) | Guardian heavy formation spatha (aliases legacy `TIG Edge`); paired with `Legionary Specialist` (*Scutum Firing Port Lock*) |
| `Magitech` | `Spatha` | **SV-22 Stiletto** *(formerly Stiletto Spatha)* | Pierce | Light (`8 WT`) | `2S + 1G` (`DELIVERY`, `REGULATION`) | **Rapier / Smallsword Fencer**: Acoustic-damped dueling thrusting sword retaining `Spatha` feats only (`allowNativePairing: false`, disables automatic native `Spatha` pairings). |
| `Magitech` | `Spatha` | **WZ-310 Æther Spatha** | Beam | Light (`8 WT`) | `2S + 1G` (`DELIVERY`, `REGULATION`) | Wizard crystal-conduit spellblade; paired with `Spellblade Specialist` (*Conduit Edge Siphon*) |
| `Custom` | `Falchion` | **Falchion** | Pierce | Medium (`10 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Single-edged heavy blade combining sword balance with the bite of an axe |
| `Custom` | `Arming Sword` | **Arming Sword** | Pierce | Medium (`10 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Quintessential knightly one-handed cross-hilted sword |
| `Custom` | `Bastard Sword` | **Bastard Sword** | Pierce | Medium (`13 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Hand-and-a-half sword switching fluidly between 1H guard and 2H power |
| `Magitech` | `Bastard Sword` | **HL-110 Dawnblade** | Beam | Medium (`12 WT`) | `2S + 1G` (`DELIVERY`, `REGULATION`) | Guardian solar-forged hand-and-a-half sword; paired with `Knightly Bastard` (*Solar Half-Swording*) |
| `Legendary` | `Bastard Sword` | **Excalibur** (→ **Excalibur, Sheathed in Avalon**) | Pierce | Medium (`12 WT`) | `1 Lore-Bound` (*The Scabbard of Avalon*) | Belldor sovereign bastard sword (aliases `avalon_siege_lance`); `BYPASS_LAYER1_SHIELDS` (100% shield penetration) + `PREVENT_LETHAL_DOT` (DoTs clamp Frame HP at `1 HP` when sheathed in Avalon) |
| `Custom` | `Messer` | **Messer** | Pierce | Medium (`12 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Heavy single-edged knife-sword fitted with a Nagel guard lug |
| `Magitech` | `Messer` | **S-6 Phantom Messer** | Pierce | Light (`7 WT`) | `2S + 1G` (`CONTACT`, `REGULATION`) | Rogue thermal-coated stealth Kriegsmesser (aliases legacy `S-6 Phantom Edge`); paired with `Sword & Buckler` (*Thermal-Null Backswing*) |
| `Custom` | `Zweihander` | **Zweihander** | Impact | Heavy (`18 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Massive double-handed greatsword with flanged parrying lugs |
| `Magitech` | `Zweihander` | **B-80 Doppelsöldner Greatsword** | Impact | Heavy (`22 WT`) | `1S + 1G` (`DELIVERY`) | Marauder rocket-assisted pike-cleaving greatsword; paired with `Zweihander Specialist` (*Pike-Cleaver Ignition*) |
| `Legendary` | `Zweihander` | **Balmung** | Wave | Heavy (`20 WT`) | `0 Slots` (Strict `2H`, `slot2` locked) | Orion dwarven dragon-slayer greatsword; `ALWAYS_HYPER_ARMOR` + `ZERO_HIT_STOP` + `PERFECT_BLOCK_MELEE_AUTO_COUNTER` (*Gram Counter-Slash*) |
| `Custom` | `Flamberge` | **Flamberge** | Pierce | Heavy (`17 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Undulating wave-bladed greatsword that induces severe parry vibrations |
| `Custom` | `Executioner Sword` | **Executioner Sword** | Impact | Heavy (`21 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Flat-tipped two-handed blade balanced purely for decapitating downward chops |

#### 8. Carriers & Munitions (`9 Custom` + `6 Magitech` = `15`)
| Subtype | Functional Class | Weapon Name | Damage Type | Weight Class | Architecture / Slots | Combat Identity & Paired Doctrine |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| `Custom` | `Bandolier` | **Bandolier** | Impact | Light (`6 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Chest-slung webbing harness fitted with loops for cartridges, shells, and percussion darts |
| `Magitech` | `Bandolier` | **N-20 Rotary Bandolier** | Impact | Light (`7 WT`) | `1S + 1G` (`CONTACT`) | Warrior motorized chest-feed bandolier; paired with `Repeating Arbalest` (*Rotary Quick-Toss Feed*) |
| `Custom` | `Quiver` | **Quiver** | Pierce | Light (`5 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Reinforced container worn on the hip or dorsal mount for rapid arrow dispensing |
| `Magitech` | `Quiver` | **M-10 Bodkin Quiver** | Pierce | Light (`8 WT`) | `2S + 1G` (`CONTACT`, `DELIVERY`) | Warrior auto-indexing armor-piercing quiver; paired with `Yeoman Longbow` (*Auto-Indexer Nock Feed*) |
| `Custom` | `Yebira` | **Yebira** | Pierce | Light (`8 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Open-face eastern rig displaying medium shafts individually for rapid draw |
| `Magitech` | `Yebira` | **VX-15 Ghost Yebira** | Pierce | Light (`6 WT`) | `1S + 1G` (`CONTACT`) | Rogue phase-cased stealth arrow rig; paired with `Mounted Archer` (*Phase-Cased Nock Feed*) |
| `Custom` | `Battery` | **Battery** | Pulse | Medium (`13 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Multi-cell energy and micro-missile cluster rigged for synchronized salvo discharges |
| `Magitech` | `Battery` | **LG-950 Tomahawk** | Blast | Heavy (`18 WT`) | `0S + 1G` (`SEALED_MONOLITH`) | Marauder multi-target soft-lock cruise missile battery; paired with `Siege Battery` (*Multi-Target Soft-Lock*) |
| `Custom` | `Sheaf` | **Sheaf** | Pierce | Light (`7 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Tightly bound tactical bundle of standardized war arrows and javelins |
| `Custom` | `Rack` | **Rack** | Blast | Heavy (`14 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Open-frame dorsal rail assembly holding heavy rockets ready for automated feed cycles |
| `Magitech` | `Rack` | **LN-1200 Avalanche** | Blast | Heavy (`19 WT`) | `1S + 1G` (`REGULATION`) | Marauder long-range bombardment rocket pod with chaff screen; paired with `Siege Battery` (*Chaff-Screen Salvo*) |
| `Custom` | `Plumbata` | **Plumbata** | Pierce | Light (`6 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Lead-weighted war darts loosed in high plunging arcs behind shield walls |
| `Magitech` | `Plumbata` | **N-12 Plumbata Pod** | Pierce | Medium (`9 WT`) | `1S + 1G` (`CONTACT`) | Warrior dorsal pneumatic dart dispenser; paired with `Limitanei Specialist` (*Weighted Plunge Link*) |
| `Custom` | `Kaad` | **Kaad** | Wave | Light (`6 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Consecrated forearm wraps trailing weighted cords to bind strikes and whip mid-range targets |
| `Custom` | `Pangao` | **Pangao** | Blast | Medium (`11 WT`) | `3S` (`CONTACT`/`DELIVERY`/`REGULATION`) | Shock-dampened shoulder satchel engineered to deploy volatile bombs and powder charges |

#### 9. The 5 Canonical Legendary World Entries (`6` Playable Artifacts + `3` Lore-Bound Companion Relics)
| Origin World | Weapon ID & Name | Transformed Title (with Companion) | Lore-Bound Companion Relic | Acquisition & Sequence Gate | Rule-Breaking Engine Hooks (`LegendaryEngineHook`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Belldor** (`belldor`) | `leg_excalibur` — **Excalibur** *(aliases `avalon_siege_lance`)* | **Excalibur, Sheathed in Avalon** | **The Scabbard of Avalon** (`scabbard_of_avalon`) | Defeat **King Arthur** in Camelot's inner sanctum (`arthur_defeated`), gather the 3 branch-boss offerings on **Bedivere's Numbered List** (`-1,2` Sir Percival & the Bog Wurm Queen → *Tarnished Grail Chalice*, `1,2` Sir Tristan → *Broken Spur of Camlann*, `2,-2` Sir Bors & Mire Chieftain Gorgath → *Vial of Avalon Dew*), offer them at the **Sunken Avalon Pedestal (`^`)** on the center island of the `40×30` **Lady of the Lake Arena (`2,1`)**, and defeat **The Lady of the Lake** (`lady_of_the_lake_defeated`). | **`BYPASS_LAYER1_SHIELDS`**: Melee attacks bypass 100% of Layer 1 Energy Shields.<br>**`PREVENT_LETHAL_DOT`** *(with Scabbard)*: Periodic DoT ticks (bog acid, burn, bleed, poison) clamp Layer 3 Frame Integrity at `1 HP` and can never kill you. |
| **New Novarin & Novarin** (`new_novarin` / `novarin`) | `leg_yawarakai_te` — **Yawarakai-Te** *(Masamune)* | **Yawarakai-Te & Juuchi Yosamu** | **Juuchi Yosamu** (`leg_juuchi_yosamu`, *Muramasa*) | Claim *Yawarakai-Te* on New Novarin (`new_novarin_shrine_cleared`) and *Juuchi Yosamu* from the Novarin war-forges (`novarin_warlord_defeated`). Slot *Juuchi Yosamu* into *Yawarakai-Te* at the Armory Workbench. | **`DR_OUTSIDE_ACTIVE_HIT_FRAMES`** (*Yawarakai-Te*): `20%` Damage Reduction outside active hit frames.<br>**`DR_DURING_ACTIVE_HIT_FRAMES`** (*Juuchi Yosamu*): `20%` Damage Reduction during active hit frames.<br>**`TWIN_BLADE_DUAL_EXECUTION`** *(Fused `16 WT`)*: Unbroken 100% all-phase `20%` DR, `2×` twin-blade strike execution, and paired *Daisho* off-hand eligibility. |
| **Tyrranus** (`tyrranus`) | `leg_aegis` — **Aegis** | **Aegis of the Gorgon** | **Medusa's Head** (`medusas_head`) | Claim *Aegis* from the Pantheon Vault on Tyrranus (`tyrranus_pantheon_cleared`), defeat **Medusa** in the sunken marble labyrinth (`medusa_defeated`), and mount *Medusa's Head* at the Armory Workbench. | **`UNBREAKABLE_DIRECTIONAL_GUARD`**: Active frontal guard cannot be guard-broken or posture-collapsed.<br>**`BYPASS_BOSS_CC_IMMUNITY_PETRIFY`** *(with Medusa's Head, `14s` CD)*: Action 4 Perfect Block or Action 1 Shield Bash Finisher emits a `72px` frontal glare that petrifies enemies and bosses for `2.2s` (`+25%` Impact/Blast vulnerability, followed by `8s` *Stone-Hardened* immunity). |
| **Golem** (`golem`) | `leg_lake_of_fire_knife` — **Knives of the Lake of Fire** *(up to `4` copies)* | *Dual-Wield Pair (`slot1 + slot2`)* | *None (`0` Slots)* | Recover up to `4` bronze flame-sickles from the gatekeeper wardens of Golem's subterranean Lake of Fire (`golem_lake_of_fire_cleared`). | **`PERMANENT_KILL_PREVENT_RESURRECT`**: Slain targets are soul-severed (`preventResurrection = true`) and cannot self-reassemble, spawn death-splits, or revive. Action 3 *Glance of the Gatekeeper* projects a frontal stun/blind flash (`1.2s` Stun + `2.5s` Blind; widened to `1.55 rad` and `1.6s` Stun + `3.2s` Blind when dual-wielded). |
| **Orion** (`orion`) | `leg_balmung` — **Balmung** | *Strict Two-Handed (`slot2` locked)* | *None (`0` Slots; dorsal `slot3` allowed)* | Forged in the deep-crust dragon crucibles of Orion (`orion_dragon_crucible_cleared`). | **`ALWAYS_HYPER_ARMOR` + `ZERO_HIT_STOP` + `PERFECT_BLOCK_MELEE_AUTO_COUNTER`**: Uninterruptible hyper-armor during all swings, zero hit-stop frame pause through heavy armor, and an automatic `1.35×` *Gram Counter-Slash* (`Wave`) on any melee Perfect Block. |

#### 10. Starting-Kit, Field Legacy & Bedivere Heirloom Weapons (`9` Custom + `2` Unique = `11` Items)
| Weapon ID | Display Name | Weapon Class (`Functional Type`) | Damage / WT | Source & Role |
| :--- | :--- | :--- | :---: | :--- |
| `long_sword` | **Camelot Longsword** | Blades: Straight (`Arming Sword`) | Pierce · `10 WT` | Belldor knightly starting & field longsword (`3S` customizable) |
| `mace` | **Sanctum Flange Mace** | Impact & Axes (`Mace`) | Impact · `11 WT` | Sanctum starting & field flanged war mace (`3S` customizable) |
| `hand_axe` | **Marauder Hand Axe** | Impact & Axes (`Tomahawk`) | Pierce · `7 WT` | Borderland starting & field throwing/melee axe (`3S` customizable) |
| `heater_shield` | **Knightly Heater Shield** | Shields (`Heater`) | Impact · `10 WT` | Belldor vanguard starting & field heater shield (`3S` customizable) |
| `pavise_shield` | **Aegis Pavise Tower Shield** | Shields (`Tower`) | Impact · `22 WT` | Heavy siege pavise tower shield (`3S` customizable) |
| `short_spear` | **Camelot Short Spear** | Spears (`Short Spear`) | Pierce · `7 WT` | Garrison starting & field thrusting spear (`3S` customizable) |
| `bedivere_sword` | **Bedivere's Sword (`BD-20`)** | Blades: Straight (`Arming Sword`) | Pierce · `11 WT` | Campsite `0,0` heirloom (`weaponTier: 'unique'`, `3S + 1G` `REFERENCE_PLATFORM`) |
| `bedivere_heater` | **Bedivere's Heater (`TI-210`)** | Shields (`Heater`) | Impact · `10 WT` | Campsite `0,0` heirloom (`weaponTier: 'unique'`, `2S + 1G` `MODULAR_FRAME_RELIC`) |
| `great_bow` | **Arclight Great Bow** | Bows (`Great Bow`) | Pierce · `18 WT` | Frontier long-range war bow (`3S` customizable) |
| `quiver` | **Fletcher Munitions Quiver** | Carriers & Munitions (`Quiver`) | Pierce · `5 WT` | Field munitions quiver carrier (`3S` customizable) |
| `aether_catalyst` | **Sanctum Æther Catalyst** | Carriers & Munitions (`Battery`) | Wave · `11 WT` | Harmonic æther battery carrier (`3S` customizable) |

---

### 7.2 All 65 Bespoke Weapon Modification Components (`33 Crafted` + `32 Looted`)

Every `Custom` weapon (`3` open mounts) and every non-monolith `Magitech` Purist relic (`1–3` open mounts) can install bespoke physical components from `BESPOKE_WEAPON_COMPONENT_CATALOG` across three anatomical domains—**`CONTACT`**, **`DELIVERY`**, and **`REGULATION`**. **`CRAFTED`** blueprints (`33` total) are forged at the Cyclopean Master Crafter using **Scrap + 1 Gemstone** and expose **`1G` socket**. **`LOOTED`** field salvage parts (`32` total) are recovered from caches and enemy drops and expose **`1–3G` sockets**. Only **`CONTACT`** components with a `damageTypeOverride` can convert a weapon's Action 1 `DamageType`.

#### 1. Blades: Straight Components (`3 Crafted` + `5 Looted` = `8`)
| Component ID | Component Name | Domain | Origin & Sockets | Crafting Recipe / Damage Override | Effect Summary | Zero-Sum Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `wmod_straight_hollow_fuller` | **Hollow-Ground Fuller** | `CONTACT` | `CRAFTED` (`1G`) | `22 Scrap` + `1 Charoite` | `+10%` swing tempo, `-2 WT` | `-15%` Melee Impulse (`J`) |
| `wmod_straight_ribbed_cord_grip` | **Ribbed Cord Grip** | `DELIVERY` | `CRAFTED` (`1G`) | `18 Scrap` + `1 Titanite` | `+4` Stability (`S`) during combo chains | `+1 WT` |
| `wmod_straight_wheel_pommel` | **Wheel Counterweight Pommel** | `REGULATION` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Demantoid` | `-12%` post-swing recovery, `+10%` swap speed | `+3 WT` |
| `wmod_straight_bodkin_tip` | **Reinforced Bodkin Tip** | `CONTACT` | `LOOTED` (`2G`) | Overrides Action 1 to **`Pierce`** | Sets `damageType` to `Pierce` and ignores `+4` Armor `THR` on thrust steps | `-18%` horizontal cleave arc |
| `wmod_straight_executioner_grind` | **Flat-Tipped Executioner Grind** | `CONTACT` | `LOOTED` (`3G`) | Overrides Action 1 to **`Impact`** | Converts `damageType` to `Impact`, `+20%` BCU on finisher steps, `+20%` Impulse (`J`) | `-10%` swing tempo, `+2 WT`, `-3` `THR` pierce |
| `wmod_straight_parrying_lugs` | **Flanged Parrying Lugs** | `DELIVERY` | `LOOTED` (`2G`) | Field Salvage (`Titanite` affinity) | `+0.05s` Action 4 Perfect Parry window | `+2 WT`, `-6%` swap speed |
| `wmod_straight_conduit_crossguard` | **Conduit-Vented Crossguard** | `DELIVERY` | `LOOTED` (`3G`) | Behavioral Override (`Wave` arc) | Emits short-range `Wave` arc (`3.0m`, `0.35× BCU`) on Combo Step 3 / Finisher | `+3` Reactor Heat per wave, `+2 WT` |
| `wmod_straight_thermal_tang` | **Thermal-Vented Tang** | `REGULATION` | `LOOTED` (`2G`) | Field Salvage (`Hematite` affinity) | Vents `-3` Reactor Heat per hit | `-3` Stability (`S`) |

#### 2. Blades: Curved Components (`4 Crafted` + `3 Looted` = `7`)
| Component ID | Component Name | Domain | Origin & Sockets | Crafting Recipe / Behavioral Override | Effect Summary | Zero-Sum Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `wmod_curved_broadened_belly` | **Broadened Belly Grind** | `CONTACT` | `CRAFTED` (`1G`) | `22 Scrap` + `1 Carnelian` | `+15%` cleave arc width & `+10%` Layer 2 Armor `DUR` shred | `-8%` swing tempo |
| `wmod_curved_iaijutsu_profile` | **Lightweight Iaijutsu Profile** | `CONTACT` | `CRAFTED` (`1G`) | `28 Scrap` + `1 Charoite` (`3-Step Chain`) | Fast 3-step draw-cut chain (`+12%` step tempo) with `+15%` lunge on Step 1 | `-15%` Melee Impulse (`J`) |
| `wmod_curved_silk_cord_wrap` | **Tapered Silk-Cord Wrap** | `DELIVERY` | `CRAFTED` (`1G`) | `18 Scrap` + `1 Spinel` | `+8%` draw-cut BCU scaling on Step 1 | `-2` Stability (`S`) |
| `wmod_curved_heavy_guard_disc` | **Heavy Iron Guard Disc** | `REGULATION` | `CRAFTED` (`1G`) | `22 Scrap` + `1 Titanite` | `+5` Stability (`S`) on guard/parry | `+3 WT` |
| `wmod_curved_serrated_sawback` | **Serrated Spine Sawback** | `CONTACT` | `LOOTED` (`2G`) | Field Salvage (`Rubellite` affinity) | Inflicts `-15%` armor repair / shield regen for `3s` | `+2` Reactor Heat per combo |
| `wmod_curved_canted_duelling_hilt` | **Forward-Canted Duelling Hilt** | `DELIVERY` | `LOOTED` (`2G`) | Field Salvage (`Kyanite` affinity) | `+20%` forward lunge step distance | `-10%` guard mitigation (`RTG`) |
| `wmod_curved_resonance_core` | **Hollow Resonance Core** | `REGULATION` | `LOOTED` (`3G`) | Field Salvage (`Carnelian` affinity) | `+15%` Melee Impulse (`J`) on finisher steps | `+2 WT`, `-10%` swap speed |

#### 3. Impact & Axes Components (`3 Crafted` + `4 Looted` = `7`)
| Component ID | Component Name | Domain | Origin & Sockets | Crafting Recipe / Damage Override | Effect Summary | Zero-Sum Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `wmod_hafted_flanged_crown` | **Flanged Impact Crown** | `CONTACT` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Carnelian` (Sets **`Impact`**) | Sets `damageType` to `Impact` and adds `+20%` `DUR` shred | `-10%` swing tempo, `-3` `THR` pierce |
| `wmod_hafted_steel_langets` | **Steel-Reinforced Langets** | `DELIVERY` | `CRAFTED` (`1G`) | `20 Scrap` + `1 Titanite` | `+6` Stability (`S`) mid-swing | `+3 WT` |
| `wmod_hafted_lead_ballast_cap` | **Lead Ballast Butt-Cap** | `REGULATION` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Hematite` | `+20%` Melee Impulse (`J`) for grounded knockdowns | `+4 WT`, `-8%` tempo |
| `wmod_hafted_crows_beak` | **Armor-Piercing Crow's Beak** | `CONTACT` | `LOOTED` (`2G`) | Overrides Action 1 to **`Pierce`** | Converts `damageType` to `Pierce` and ignores `+6` `THR` | `-25%` cleave arc, `-20%` Impulse (`J`) |
| `wmod_hafted_seismic_anvil` | **Seismic Anvil Head** | `CONTACT` | `LOOTED` (`3G`) | Overrides to **`Impact`** + Finisher Slam | Converts `damageType` to `Impact`; final step triggers grounded shockwave slam (`+35%` Impulse `J`) | `-12%` swing tempo, `+4 WT` |
| `wmod_hafted_ash_haft` | **Shock-Absorbing Ash Haft** | `DELIVERY` | `LOOTED` (`2G`) | Field Salvage (`Demantoid` affinity) | `-35%` hit-stop recoil on blocked blows | `-10%` Melee Impulse (`J`) |
| `wmod_hafted_kinetic_vent_cap` | **Kinetic Heat-Vent Cap** | `REGULATION` | `LOOTED` (`2G`) | Field Salvage (`Hematite` affinity) | Vents `-5` Reactor Heat on heavy hits | `-4` Stability (`S`) |

#### 4. Spears Components (`5 Crafted` + `3 Looted` = `8`)
| Component ID | Component Name | Domain | Origin & Sockets | Crafting Recipe / Damage Override | Effect Summary | Zero-Sum Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `wmod_spear_narrow_bodkin` | **Narrow Bodkin Point** | `CONTACT` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Spinel` (Sets **`Pierce`**) | Sets `damageType` to `Pierce` and ignores `+5` Armor `THR` | `-20%` sweep/cleave damage |
| `wmod_spear_blunt_coronal` | **Blunt Coronal Tourney Head** | `CONTACT` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Carnelian` (Sets **`Impact`**) | Converts `damageType` to `Impact` with `+25%` Impulse (`J`) & `+15%` `DUR` shred | `-4` Armor `THR` penetration |
| `wmod_spear_fluted_ashwood` | **Fluted Ashwood Shaft** | `DELIVERY` | `CRAFTED` (`1G`) | `20 Scrap` + `1 Charoite` | `+12%` thrust tempo, `-2 WT` | `-4` Stability (`S`) |
| `wmod_spear_telescoping_haft` | **Telescoping Spring Haft** | `DELIVERY` | `CRAFTED` (`1G`) | `28 Scrap` + `1 Kyanite` (`+22%` Reach) | Extends Action 1 thrust reach by `+22%` on the final combo step | `-4` Stability (`S`) while extended |
| `wmod_spear_bronze_sauroter` | **Bronze Sauroter Spike** | `REGULATION` | `CRAFTED` (`1G`) | `20 Scrap` + `1 Titanite` | `+5` Stability (`S`) & `+15%` swap speed | `+3 WT` |
| `wmod_spear_crescent_lugs` | **Crescent Hook-Lugs** | `CONTACT` | `LOOTED` (`2G`) | Field Salvage (`Demantoid` affinity) | Strips `-20%` target directional charge (`μ`) on hit | `+2 WT`, `-6%` tempo |
| `wmod_spear_iron_shod_haft` | **Iron-Shod War Haft** | `DELIVERY` | `LOOTED` (`2G`) | Field Salvage (`Carnelian` affinity) | `+25%` Directional Charge (`μ`) bonus when gliding forward | `+4 WT` |
| `wmod_spear_boar_stop_crossbar` | **Boar-Stop Crossbar** | `REGULATION` | `LOOTED` (`3G`) | Field Salvage (`Titanite` affinity) | `+35%` Impulse (`J`) against charging enemies | `-12%` swap speed |

#### 5. Bows Components (`4 Crafted` + `4 Looted` = `8`)
| Component ID | Component Name | Domain | Origin & Sockets | Crafting Recipe / Damage Override | Effect Summary | Zero-Sum Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `wmod_bow_reflex_recurve_tips` | **Reflex Recurve Tips** | `CONTACT` | `CRAFTED` (`1G`) | `22 Scrap` + `1 Charoite` | `-15%` Action 1 draw time (faster snap-shots) | `-15%` max projectile range |
| `wmod_bow_blunt_stun_limbs` | **Blunt Stun-Shaft Limbs & Shelf** | `CONTACT` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Carnelian` (Sets **`Impact`**) | Converts `damageType` to `Impact` with `+30%` Ranged Impulse (`J_ranged`) | `-20%` max range, `-3` `THR` pierce |
| `wmod_bow_sinew_cord` | **Pre-Stressed Sinew Cord** | `DELIVERY` | `CRAFTED` (`1G`) | `20 Scrap` + `1 Spinel` | `+15%` projectile velocity & Ranged Impulse (`J_ranged`) | `+2` Reactor Heat per draw |
| `wmod_bow_weighted_riser` | **Weighted Center Riser** | `REGULATION` | `CRAFTED` (`1G`) | `20 Scrap` + `1 Titanite` | `-30%` ranged recoil, `+3` Stability (`S`) | `+3 WT` |
| `wmod_bow_heavy_laminate_limbs` | **Heavy Laminate War-Limbs** | `CONTACT` | `LOOTED` (`2G`) | Field Salvage (`Spinel` affinity) | `+6` Armor `THR` penetration at full draw | `+18%` draw time, `+3 WT` |
| `wmod_bow_twin_cam_pulley` | **Twin-Cam Pulley Rig** | `DELIVERY` | `LOOTED` (`2G`) | Field Salvage (`Demantoid` affinity) | `-60%` draw-hold energy/heat drain | `+2 WT`, `-10%` swap speed |
| `wmod_bow_gravity_repeating_box` | **Gravity-Feed Repeating Box** | `DELIVERY` | `LOOTED` (`3G`) | Behavioral Override (`BURST_VOLLEY`) | Turns Action 1 into a 3-arrow rapid burst on tap (replaces full-charge draw) | `-25%` per-arrow BCU & range, `+3 WT` |
| `wmod_bow_harmonic_dampener` | **Harmonic Dampener Rod** | `REGULATION` | `LOOTED` (`2G`) | Field Salvage (`Kyanite` affinity) | Eliminates aim sway while moving at full draw | `+2 WT` |

#### 6. Casters Components (`5 Crafted` + `4 Looted` = `9`)
| Component ID | Component Name | Domain | Origin & Sockets | Crafting Recipe / Damage Override | Effect Summary | Zero-Sum Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `wmod_caster_choke_collimator` | **Choke Collimator Nozzle** | `CONTACT` | `CRAFTED` (`1G`) | `22 Scrap` + `1 Kyanite` | `-30%` spread & `+15%` effective range | `-15%` AoE / beam width |
| `wmod_caster_concussive_pulse_barrel` | **Concussive Pulse Chamber-Barrel** | `CONTACT` | `CRAFTED` (`1G`) | `26 Scrap` + `1 Moonstone` (Sets **`Pulse`**) | Converts `damageType` to `Pulse` with `+20%` Layer 1 Shield damage | `-20%` effective range |
| `wmod_caster_extended_drum_mag` | **Extended Drum Magazine** | `DELIVERY` | `CRAFTED` (`1G`) | `28 Scrap` + `1 Rubellite` (`1.5×` Ammo) | Increases Action 1 `ammoCount` by `+50%` | `+3 WT`, `+20%` tactical reload/vent time |
| `wmod_caster_cyclic_capacitor` | **Cyclic Capacitor Chamber** | `DELIVERY` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Spinel` | `+12%` fire rate / tick tempo | `+15%` Reactor Heat per shot |
| `wmod_caster_finned_heatsink` | **Finned Heat-Sink Shroud** | `REGULATION` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Hematite` | `-20%` Reactor Heat generated per shot | `+3 WT` |
| `wmod_caster_wide_scatter_diffuser` | **Wide Scatter Diffuser** | `CONTACT` | `LOOTED` (`2G`) | Field Salvage (`Moonstone` affinity) | `+35%` projectile/wave width & `+15%` Shield damage | `-25%` effective range |
| `wmod_caster_tri_prism_splitter` | **Tri-Prism Splitter Nozzle** | `CONTACT` | `LOOTED` (`3G`) | Behavioral Override (`3-Bolt Fan`) | Splits single-bolt Action 1 into a 3-bolt horizontal fan (`3 × 0.45× BCU`) | `-25%` range, `+2` Reactor Heat per shot |
| `wmod_caster_overclocked_coil` | **Overclocked Induction Coil** | `DELIVERY` | `LOOTED` (`2G`) | Field Salvage (`Rubellite` affinity) | `+20%` BCU scaling & `+20%` Ranged Impulse (`J_ranged`) | `+25%` Reactor Heat, `-10%` tempo |
| `wmod_caster_magnetic_recoil_stock` | **Magnetic Recoil Stock** | `REGULATION` | `LOOTED` (`2G`) | Field Salvage (`Titanite` affinity) | `-45%` Ranged Recoil & `+4` Stability (`S`) | `+4 WT`, `+15%` swap time |

#### 7. Shields & Energy Projectors Components (`4 Crafted` + `7 Looted` = `11` · *Physical Shield Mods Modify Layer 2 Armor & Guard; Energy Projector Mods Tune Slot 3 Aux Energy Pools*)
| Component ID | Component Name | Domain | Origin & Sockets | Crafting Recipe / Damage Override | Effect Summary | Zero-Sum Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `wmod_shield_hardened_rim` | **Hardened Rim Band** | `CONTACT` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Titanite` | `+25` Shield Durability (`DUR`) & `+2` `THR` | `+3 WT` |
| `wmod_shield_forearm_straps` | **Forearm Enarme Straps** | `DELIVERY` | `CRAFTED` (`1G`) | `20 Scrap` + `1 Carnelian` | `+6` Stability (`S`) while guarding | `+15%` weapon swap time |
| `wmod_shield_lightened_core` | **Lightened Core Backing** | `REGULATION` | `CRAFTED` (`1G`) | `20 Scrap` + `1 Charoite` | `-3 WT` & `+10%` guard-raise speed | `-20` Shield Durability (`DUR`) |
| `wmod_shield_spiked_boss` | **Spiked Impact Boss** | `CONTACT` | `LOOTED` (`2G`) | Field Salvage (`Carnelian` affinity) | `+30%` Shield Bash/Charge BCU & Impulse (`J`) | `+2 WT` |
| `wmod_shield_capacitor_rim` | **Capacitor Rim Emitter** | `CONTACT` | `LOOTED` (`3G`) | Overrides to **`Pulse`** + Bash Pulse | Converts Action 1 Shield Bash to `Pulse` (`+20%` Shield damage & `2.2m` stun jolt) | `-15` Shield Durability (`DUR`) |
| `wmod_shield_pivot_grip_boss` | **Pivot Center-Grip Boss** | `DELIVERY` | `LOOTED` (`2G`) | Field Salvage (`Demantoid` affinity) | `+0.05s` Action 4 Perfect Block window | `-5` Stability (`S`) on heavy hits |
| `wmod_shield_reactive_vent_lattice` | **Reactive Vent Lattice** | `REGULATION` | `LOOTED` (`2G`) | Field Salvage (`Hematite` affinity) | Blocking vents `-4` Reactor Heat per hit | `-2` Armor Rating (`RTG`) |
| `wmod_eshield_focusing_lens` | **Collimated Focusing Lens** | `CONTACT` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Moonstone` | `+25` Energy Shield Pool Capacity (`slot3` Energy Projectors) | `+0.5s` Break Recovery Cooldown, `+2 WT` |
| `wmod_eshield_prism_diffuser` | **Harmonic Prism Diffuser** | `CONTACT` | `LOOTED` (`2G`) | Field Salvage (`Kyanite` affinity) | `+40` Energy Shield Pool Capacity (`slot3` Energy Projectors) | Longer no-damage wait (`-15%` wait speed), `+3 WT` |
| `wmod_eshield_snap_capacitor` | **Quick-Snap Recovery Capacitor** | `DELIVERY` | `LOOTED` (`2G`) | Field Salvage (`Demantoid` affinity) | `-1.0s` Break Cooldown & `+10%` Snap-Back Pool (`30% → 40%`) | `-20` Energy Shield Pool Capacity |
| `wmod_eshield_thermal_siphon_coil` | **Thermal-Siphon Induction Coil** | `REGULATION` | `LOOTED` (`3G`) | Field Salvage (`Hematite` affinity) | Boosts Reactor Heat-to-Shield charging efficiency (`4:1 → 5.5:1`) & `+20%` Wait Speed (shorter `10.0s` wait) | `+10%` Weapon Reactor Heat Generation |

#### 8. Carriers & Munitions Components (`4 Crafted` + `3 Looted` = `7`)
| Component ID | Component Name | Domain | Origin & Sockets | Crafting Recipe / Damage Override | Effect Summary | Zero-Sum Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `wmod_carrier_ap_sabot_pack` | **Armor-Piercing Sabot Pack** | `CONTACT` | `CRAFTED` (`1G`) | `24 Scrap` + `1 Spinel` (Sets **`Pierce`**) | Sets `damageType` to `Pierce` and ignores `+5` Armor `THR` | `-15%` blast/splash radius |
| `wmod_carrier_quick_draw_latch` | **Quick-Draw Tension Latch** | `DELIVERY` | `CRAFTED` (`1G`) | `20 Scrap` + `1 Kyanite` | `-20%` salvo reload/cycle cooldown | `+2` Reactor Heat per cycle |
| `wmod_carrier_dual_feed_hopper` | **Dual-Feed Hopper** | `DELIVERY` | `CRAFTED` (`1G`) | `28 Scrap` + `1 Rubellite` (`+1` Volley) | Increases Action 1 / basic munition volley count by `+1` projectile per burst | `+3 WT`, `+15%` cycle cooldown |
| `wmod_carrier_blast_dampened_housing` | **Blast-Dampened Housing** | `REGULATION` | `CRAFTED` (`1G`) | `20 Scrap` + `1 Titanite` | `-35%` salvo recoil & `+3` Stability (`S`) | `+3 WT` |
| `wmod_carrier_concussive_shock_charge` | **Concussive Shock-Charge** | `CONTACT` | `LOOTED` (`2G`) | Overrides Action 1 to **`Impact`** | Converts `damageType` to `Impact` with `+30%` Ranged Impulse (`J_ranged`) & `+15%` `DUR` shred | `-15%` projectile velocity |
| `wmod_carrier_rotary_indexing_feed` | **Rotary Indexing Feed** | `DELIVERY` | `LOOTED` (`2G`) | Field Salvage (`Spinel` affinity) | `+15%` salvo fire cadence | `+3 WT`, `+10%` heat |
| `wmod_carrier_counter_balanced_frame` | **Counter-Balanced Frame** | `REGULATION` | `LOOTED` (`3G`) | Field Salvage (`Charoite` affinity) | `-4 WT` effective load & `+12%` swap speed | `-1` internal ammo capacity |

---

#### 7.3 Core Frame Platings (`10 Coreplates`) & Cyclopean Dwarf Forge Armor Blueprints (`4 Blueprints` · `12 Recipes`)

#### 1. All 10 Canonical Core Frame Platings (`slot: 'plating'`, `3G` Gem Sockets Each)
The 6 deprecated core-only variant IDs (`hw_plating_reactive`, `hw_plating_hardened`, `hw_plating_layered`, `hw_plating_ablative`, `hw_plating_arcanum_conduit`, `hw_plating_sanctum_reliquary`) are retired from the active catalog (with backward-compatible save migration via `legacyNames`), leaving **10 complete 3-piece Exterior Armor Sets** (`Sets 0–5` `starter_post_boss` + `Sets 12–15` `forge_blueprint`):

| ID | Coreplate Name | Set (`Acquisition`) | Base Capacity | Weight | Armor (`DUR / RTG / THR`) | Shield | Gem Slots | Built-In Modifiers & Zero-Sum Trade-Off |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `coreplate_bwi_bastion` | **BWI Bastion Frame Plating** | Set 0 (`starter_post_boss`) | `90 WT` | `15 WT` | `140 / 9 / 5` | `+45` | `3G` | `+6` Stability, `+6%` Heat Venting / `-2%` Stride Speed |
| `coreplate_fire_ice_fortress` | **Fire & Ice Fortress Frame Plating** | Set 1 (`starter_post_boss`) | `112 WT` | `32 WT` | `180 / 12 / 8` | `+35` | `3G` | `+14` Stability / `-6%` Stride Speed |
| `coreplate_dawnforge_guardian` | **Dawnforge Guardian Frame Plating** | Set 2 (`starter_post_boss`) | `90 WT` | `17 WT` | `155 / 10 / 6` | `+75` | `3G` | `+8` Stability / `+4%` Cooldown Draw |
| `coreplate_shadowcraft_recon` | **Shadowcraft Recon Frame Plating** | Set 3 (`starter_post_boss`) | `84 WT` | `7 WT` | `105 / 5 / 3` | `+40` | `3G` | `+6%` Stride Speed, `-4%` Cooldowns / `-6` Stability |
| `coreplate_arcanum_projector` | **Arcanum Heavy Projector Frame Plating** | Set 4 (`starter_post_boss`) | `90 WT` | `15 WT` | `110 / 6 / 4` | `+65` | `3G` | `+8%` Heat Venting, `-4%` Cooldowns / `-4` Stability |
| `coreplate_sanctum_support` | **Sanctum Support Frame Plating** | Set 5 (`starter_post_boss`) | `90 WT` | `15 WT` | `130 / 8 / 4` | `+60` | `3G` | `-5%` Cooldowns, `+6%` Heat Venting / `-2%` Stride Speed |
| `plating_camelot_knight` | **Camelot Knight Frame Plating** | Set 12 (`forge_blueprint`) | `112 WT` | `31 WT` | `175 / 12 / 7` | `+50` | `3G` | `+14` Stability / `-5%` Stride Speed |
| `plating_novarin_outrider` | **Novarin Outrider Lamellar Harness** | Set 13 (`forge_blueprint`) | `84 WT` | `8 WT` | `110 / 6 / 3` | `+35` | `3G` | `+7%` Stride Speed, `+8%` Heat Venting / `-5` Stability |
| `plating_novarin_keshig` | **Novarin Keshig Scale Cuirass** | Set 14 (`forge_blueprint`) | `94 WT` | `18 WT` | `150 / 10 / 5` | `+40` | `3G` | `+10` Stability, `+8%` Heat Venting / `-3%` Stride Speed |
| `plating_novarin_tarkhan` | **Novarin Tarkhan Siege Barding** | Set 15 (`forge_blueprint`) | `116 WT` | `34 WT` | `190 / 13 / 8` | `+25` | `3G` | `+16` Stability, `+10%` Directional Charge Mass (`μ`) / `-7%` Stride Speed |

#### 2. Cyclopean Dwarf Forge Armor Blueprints (`4 Blueprints` · `12 Craftable Pieces`)
| Blueprint ID | Blueprint Name | World Origin | Unlocks Set | Core Frame Recipe (`plating`) | Head Dome Recipe (`head`) | Arm Aperture Recipe (`arms`) |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `bp_armor_camelot_knight` | **Blueprint: Camelot Knight Errant Harness** | Belldor (`Camelot Vaults`) | Set 12 | `plating_camelot_knight` (`70 Scrap` + `2 Titanite` + `1 Moonstone`) | `head_camelot_knight` (`45 Scrap` + `1 Titanite` + `1 Moonstone`) | `arms_camelot_knight` (`50 Scrap` + `1 Titanite` + `1 Spinel`) |
| `bp_armor_novarin_outrider` | **Blueprint: Novarin Steppe Outrider Harness** | Novarin (`Steppe Caches`) | Set 13 | `plating_novarin_outrider` (`50 Scrap` + `1 Charoite` + `1 Spinel`) | `head_novarin_outrider` (`30 Scrap` + `1 Charoite`) | `arms_novarin_outrider` (`35 Scrap` + `1 Spinel`) |
| `bp_armor_novarin_keshig` | **Blueprint: Novarin Royal Keshig Scale** | Novarin (`Royal Yurt Reliquary`) | Set 14 | `plating_novarin_keshig` (`65 Scrap` + `1 Hematite` + `1 Spinel`) | `head_novarin_keshig` (`40 Scrap` + `1 Hematite`) | `arms_novarin_keshig` (`45 Scrap` + `1 Spinel` + `1 Carnelian`) |
| `bp_armor_novarin_tarkhan` | **Blueprint: Novarin Iron Tarkhan Barding** | Novarin (`Siege Foundry Vault`) | Set 15 | `plating_novarin_tarkhan` (`75 Scrap` + `2 Carnelian` + `1 Hematite`) | `head_novarin_tarkhan` (`45 Scrap` + `1 Carnelian` + `1 Hematite`) | `arms_novarin_tarkhan` (`50 Scrap` + `2 Carnelian`) |

---

### 7.4 Core Systems, Reactors (`11 Modules`) & Parallel `0G` Reactor Sub-Systems (`15 Modules`)

#### 1. All 11 Core Reactors & Primary Reservoirs (`slot: 'reactor'`, `1G–2G`)
All 11 Frame Mod 1 (`slot: 'reactor'`) items—comprising **6 `mech_unique_tech` Heritage Reactors (`2G`)**, **2 `mech_unique_tech` Energy Storage Reservoirs (`1G`)**, and **3 `material_crafted` Reactor Sub-Modules (`1G`)**—with their canonical `v2.1.1` discrete pulse generation, thermal parameters, and lore-verified **Equipment Efficiency Biases**:

| ID | Reactor / Storage Name | Origin & Heritage / Recipe | Family | Pulse Cycle (`Gross E/s`) | Therm Eff / Vent | Cap / WT / Gems | Equipment Efficiency Bias & Domain Modifiers / Trade-Off |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `reactor_pnsy_turbine_mk4` | **PNSY Alchemic Turbine Core Mk.IV** | `mech_unique_tech` (`Warrior · PNSY`) | `Ichor` | `+16E / 0.80s` (`20.0 E/s`) | `1.05` · `10.5/s` | `+24` / `8 WT` / `2G` | **`-12%` Melee & Kinetic Caster Action Energy Cost**, `+12%` Heat Venting, `-4%` Cooldowns / `-3` Gyro Stability |
| `reactor_rad_battleheart_mk5` | **RAD Battleheart Ether Reactor Mk.V** | `mech_unique_tech` (`Marauder · RAD`) | `Ichor` | `+28E / 1.25s` (`22.4 E/s`) | `1.10` · `12.0/s` | `+26` / `14 WT` / `2G` | **`-15%` 2H Melee & Dorsal Carrier Action Energy Cost**, `+16%` Heat Venting, `+6` Shield, `+6` Stability / `-3%` Stride Speed |
| `reactor_ti_manaheart_mk4` | **TI Manaheart Reactor Mk.IV** | `mech_unique_tech` (`Guardian · Trinity`) | `Mana` | `+20E / 1.00s` (`20.0 E/s`) | `0.90` · `8.5/s` | `+24` / `8 WT` / `2G` | **`-15%` Physical Shield & Action 4 Guard/Parry Energy Cost**, `+14` Shield Capacity, `+8%` Heat Venting / `+3%` Swing Windup |
| `reactor_vx_phantom_mk3` | **VX Phantom Core Mk.III** | `mech_unique_tech` (`Rogue · VX`) | `Ether` | `+14E / 0.75s` (`18.7 E/s`) | `0.85` · `9.5/s` | `+28` / `4 WT` / `2G` | **`-15%` Booster Dash `[B]`, Stealth & 1H Blade/Bow Energy Cost**, `+14%` Heat Venting, `-6%` Cooldowns / `-4` Stability |
| `reactor_arc_infinite_well_mk6` | **ARC Infinite Well Reactor Mk.VI** | `mech_unique_tech` (`Wizard · Arcanum`) | `Ether` | `+26E / 1.10s` (`23.6 E/s`) | `0.95` · `10.0/s` | `+26` / `8 WT` / `2G` | **`-15%` Caster & Channeled Beam Action Energy Cost**, `+12` Shield Capacity, `+12%` Heat Venting, `-6%` Cooldowns / `-4` Stability |
| `reactor_sanc_heartwell_mk4` | **SANC Heartwell Reactor Mk.IV** | `mech_unique_tech` (`Cleric · Sanctum`) | `Mana` | `+21E / 0.95s` (`22.1 E/s`) | `0.88` · `9.0/s` | `+24` / `8 WT` / `2G` | **`-15%` Support/Ward (`Action 6`) & Blunt/Scepter Energy Cost**, `+12` Shield Capacity, `-6%` Cooldowns, `+8%` Heat Venting / `-3` Strike Mass |
| `storage_cd_erd_lodestone` | **Crystal Dynamics ERD Lodestone** | `mech_unique_tech` (`Warrior · Storage`) | `Ichor` | `+24E / 1.15s` (`20.9 E/s`) | `1.00` · `9.0/s` | `+24` / `8 WT` / `1G` | **`-12%` Action 3 & Action 5 Heavy Skill Energy Cost**, `+35` Max Energy, `-8%` Cooldowns, `+10%` Heat Venting / `-3` Stability |
| `storage_vx_shadow_capacitor` | **VX Shadow Capacitor** | `mech_unique_tech` (`Rogue · Storage`) | `Ether` | `+16E / 0.85s` (`18.8 E/s`) | `0.82` · `9.5/s` | `+28` / `4 WT` / `1G` | **`-12%` Dual-Wield (`slot1 + slot2`) & Ambush Energy Cost**, `+25` Max Energy, `-8%` Cooldowns, `+12%` Heat Venting / `-5` Stability |
| `reactor_crafted_hematite_furnace` | **Synthesized Ichor Overbore Core** | `material_crafted` (`40 Scrap + 2 Hematite + 1 Carnelian`) | `Ichor` | `+34E / 1.40s` (`24.3 E/s`) | `1.18` · `13.5/s` | `+28` / `18 WT` / `1G` | **`-15%` Impact & Blast Weapon Action Energy Cost**, `+18%` Heat Venting, `-6%` Cooldowns / `+18 WT` Heavy Boiler Mass |
| `reactor_crafted_moonstone_well` | **Synthesized Harmonic Mana Condenser** | `material_crafted` (`35 Scrap + 1 Moonstone + 1 Demantoid`) | `Mana` | `+22E / 1.05s` (`21.0 E/s`) | `0.85` · `9.5/s` | `+18` / `11 WT` / `1G` | **`-15%` Wave/Pulse & Shield Skill Energy Cost (`-20%` Slot 3 Aux Shield Upkeep)**, `+20` Shield Capacity, `+10%` Heat Venting / `+11 WT` & lower `+18 WT` Cap |
| `reactor_crafted_rubellite_well` | **Synthesized Ether Phase-Well Core** | `material_crafted` (`35 Scrap + 1 Rubellite + 1 Kyanite`) | `Ether` | `+20E / 0.90s` (`22.2 E/s`) | `0.92` · `10.0/s` | `+22` / `6 WT` / `1G` | **`-12%` Pierce & Beam Weapon Action Energy Cost**, `+14` Shield, `-8%` Cooldowns, `+10%` Heat Venting / `-5` Gyro Stability |

#### 2. All 15 Parallel `0G` Reactor Sub-Systems (`Storage`, `Discharge`, `Active Loading`)
Alongside the primary Core Reactor (`slot: 'reactor'`), every chassis mounts three `0G` parallel reactor sub-systems (`reactorStorage`, `reactorDischarge`, `reactorLoader`) that shape energy capacity, burst throughput, and combat kinetic/thermal siphoning:

| ID | Sub-System Name | Slot | Origin & Recipe / Heritage | WT | Energy Bus Payload & Zero-Sum Trade-Off |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `rstore_vx_micro_cell` | **VX Low-Mass Micro-Cell** | `reactorStorage` | `mech_unique_tech` (`Rogue · VX`) | `1 WT` | `+15` Max Energy, `-6%` Cycle Interval / `-10` E/s Max Discharge Cap |
| `rstore_cd_lodestone_bank` | **CD Lodestone Accumulator Bank** | `reactorStorage` | `mech_unique_tech` (`Warrior/Guardian · CD`) | `4 WT` | `+45` Max Energy, `+4` Stability / `+4 WT` Mass |
| `rstore_arc_well_reservoir` | **ARC Deep-Well Æther Reservoir** | `reactorStorage` | `mech_unique_tech` (`Wizard/Cleric/Marauder · ARC`) | `6 WT` | `+75` Max Energy, `+8` Shield / `+6%` Cycle Interval |
| `rstore_crafted_kyanite_stack` | **Synthesized Kyanite Condenser Stack** | `reactorStorage` | `material_crafted` (`30 Scrap + 1 Kyanite + 1 Rubellite`) | `5 WT` | `+60` Max Energy, `-5%` Thermal Efficiency (cooler) / `-3` Stability |
| `rstore_crafted_moonstone_tank` | **Synthesized Moonstone Buffer Tank** | `reactorStorage` | `material_crafted` (`30 Scrap + 1 Moonstone + 1 Titanite`) | `6 WT` | `+50` Max Energy, `+12` Shield Capacity / `+5%` Cycle Interval |
| `rdisch_arc_flux_busbar` | **ARC High-Flux Busbar** | `reactorDischarge` | `mech_unique_tech` (`Wizard/Marauder · ARC`) | `3 WT` | `+35` E/s Max Discharge Cap, `+6%` Damage / `+8%` Thermal Efficiency (hotter) |
| `rdisch_ti_aegis_shunt` | **TI Aegis Current Shunt** | `reactorDischarge` | `mech_unique_tech` (`Guardian/Cleric · Trinity`) | `3 WT` | `+15` E/s Max Discharge Cap, `-10%` Thermal Efficiency (cooler), `+8` Shield / `-4%` Stride Speed |
| `rdisch_pnsy_overcurrent_relay` | **PNSY Overcurrent Surge Relay** | `reactorDischarge` | `mech_unique_tech` (`Warrior/Rogue · PNSY`) | `2 WT` | `+25` E/s Max Discharge Cap, `-6%` Cooldowns / `-15` Max Energy |
| `rdisch_crafted_rubellite_rail` | **Synthesized Rubellite Surge Rail** | `reactorDischarge` | `material_crafted` (`30 Scrap + 1 Rubellite + 1 Spinel`) | `4 WT` | `+45` E/s Max Discharge Cap / `+12%` Thermal Efficiency (hotter), `-20` Max Energy |
| `rdisch_crafted_demantoid_vent` | **Synthesized Demantoid Cryo-Shunt** | `reactorDischarge` | `material_crafted` (`30 Scrap + 1 Demantoid + 1 Moonstone`) | `4 WT` | `+10` E/s Max Discharge, `-15%` Thermal Efficiency, `+2.5/s` Passive Heat Vent / `-5%` Cycle Cadence |
| `rload_rad_kinetic_dynamo` | **RAD Kinetic-Impact Dynamo** | `reactorLoader` | `mech_unique_tech` (`Warrior/Marauder · RAD`) | `3 WT` | Restores **`+11E`** (`1.00s` ICD) on `melee_hit` or `melee_combo_finisher` / `+3 WT` Mass |
| `rload_vx_phase_siphon` | **VX Phase-Slip Induction Siphon** | `reactorLoader` | `mech_unique_tech` (`Rogue · VX`) | `2 WT` | Restores **`+12E`** and vents **`-6 Heat`** (`1.00s` ICD) on `dash_activation`, `backstab_or_sweet_spot`, `ranged_sweetspot_hit`, or `timed_parry` / `-10` Max Energy |
| `rload_sanc_harmonic_cycler` | **SANC Harmonic Guard Cycler** | `reactorLoader` | `mech_unique_tech` (`Guardian/Cleric/Wizard · SANC`) | `3 WT` | Restores **`+11E`** and vents **`-5 Heat`** (`0.95s` ICD) on `support_or_guard_block`, `timed_parry`, or `ranged_salvo_skill` / `+4%` Cycle Interval |
| `rload_crafted_hematite_turbine` | **Synthesized Hematite Impact Turbine** | `reactorLoader` | `material_crafted` (`30 Scrap + 1 Hematite + 1 Carnelian`) | `5 WT` | Restores **`+16E`** (`1.20s` ICD) on `melee_combo_finisher`, `melee_hit`, or `ranged_salvo_skill` / `+8%` Thermal Efficiency |
| `rload_crafted_spinel_flywheel` | **Synthesized Spinel Tempo Flywheel** | `reactorLoader` | `material_crafted` (`25 Scrap + 1 Spinel + 1 Charoite`) | `2 WT` | Restores **`+10E`** (`0.90s` ICD) on `dash_activation`, `ranged_sweetspot_hit`, or `melee_hit` / `-15` Max Energy |

---

### 7.5 Tactical Utility (`Action 6`), Assignable Hardware/Reactor Trigger Modules & Mobility Kit `[B]` (`13 Modules` + Built-In Mobility Kit)

*(Note: Legacy passive `Aux 3` and `Aux 4` sub-modules have been retired; active defensive barriers, cloaks, and recovery fields are consolidated into the 6 Class Tactical Utility systems on `Action 6` (`[R] Hold`) and the 7 Assignable Hardware & Reactor Trigger Modules bindable to `[L]` Long-Press or Weapon/Utility slots).*

#### 1. Heritage Tactical Utility (`Action 6` · `[R] Hold` · Rebalanced `11–13s` CD `v2.2.3`) Systems (`6 Modules`)
| System Name | Action ID | Heritage | Slot | System Type | Tactical Function & Combat Profile |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **PNSY D-0g Repair Drone** | `utility_ichor_surge` | Warrior | `Utility` (`Action 6`) | Repair Drone | Restores `+30` Armor Durability, `+12` Shield, `+10` Energy, and engages `3.0s` Overdrive servos (`12.0s` CD, `+14` Heat) |
| **RAD R463 Fathomless System** | `utility_siege_brace` | Marauder | `Utility` (`Action 6`) | Self-Repair | Restores `+45` Armor Durability, `+10` Shield, and `+8` Energy (`13.0s` CD, `+10` Heat) |
| **TI Lightwell Recovery System** | `utility_aegis_pulse` | Guardian | `Utility` (`Action 6`) | Shield & Core Repair | Restores broken Basic Aether Field or `+42` Energy Shield Pool (ending break CD), refills Guard Posture, `+18` Armor, and `+12` Energy (`12.0s` CD, `+12` Heat) |
| **VX Smoke Dispersal System** | `utility_phantom_shroud` | Rogue | `Utility` (`Action 6`) | Thermal Masking | Vents `-16` Heat, restores `+18` Shield, `+16` Energy, `+10` Armor, and marks hostiles with Optic Telemetry for `4.5s` (`11.0s` CD) |
| **ARC Rift Anchor** | `utility_arclight_capacitor` | Wizard | `Utility` (`Action 6`) | Purge · Capacitor Vent | Vents `-22` Reactor Heat into `+20` Shield, `+20` Energy, and `2.5s` Overdrive output (`13.0s` CD) |
| **SANC Radiant Ward Projector** | `utility_sanctum_font` | Cleric | `Utility` (`Action 6`) | Barrier · Status Ward | Deployable barrier absorbing status effects; restores `+32` Shield, `+28` Armor Durability, and `+14` Energy (`12.5s` CD, `+10` Heat) |

#### 2. Assignable Hardware & Reactor Trigger Modules (`7 Active Modules`)
| Action ID | Module Name | Source Slot | Cooldown / Heat | Damage / Range | Active Tactical Effect |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `mod_head_optic_scan` | **Optic Target Painter** | Head (`Optics`) | `7.0s` CD · `+10` Heat | `0` (`Pulse` · `120px`) | Sweeps sector with targeting telemetry, revealing submerged threats and increasing enemy damage taken by `+25%` for `6s`. |
| `mod_torso_reactive_burst` | **Ablative Reactive Burst** | Torso (`Plating`) | `8.0s` CD · `+14` Heat | `14 Impact` (`36px`) | Detonates reactive counter-plates to restore `+22` Armor Durability and stagger nearby attackers. |
| `mod_arms_shock_grapple` | **Arc Tether Shot** | Arms (`Sidearm`) | `5.5s` CD · `+14` Heat | `20 Pulse` (`95px`) | Fires an electromagnetic tether bolt that overloads Energy Shields and stuns for `1.2s`. |
| `mod_legs_seismic_stomp` | **Seismic Thruster Slam** | Legs (`Booster`) | `6.0s` CD · `+16` Heat | `22 Impact` (`38px`) | Vector-pulses leg thrusters into the ground, dealing `22 Impact` damage and stunning enemies within `38px`. |
| `reactor_thermal_vent` | **Thermal Vent Purge** | Reactor (`Thermal`) | `6.5s` CD · `-45` Heat | `14 Wave` (`34px`) | Opens emergency radiator baffles to immediately purge `-45` Reactor Heat while scorching adjacent hostiles. |
| `reactor_overdrive` | **Reactor Overdrive** | Reactor (`Output`) | `10.0s` CD · `+20` Heat | Self Buff (`6.0s`) | Surges reactor output to grant `+30%` weapon and skill damage and rapid reload recovery for `6.0s`. |
| `reactor_aegis_pulse` | **Aegis Barrier Pulse** | Reactor (`Shields`) | `7.5s` CD · `+18` Heat | Self Restore | Channels reactor energy into Layer 1 Shields, restoring `+35` Shield Capacity and clearing Shield Overload. |

#### 3. Built-In `MOBILITY KIT [B]` Hardware Slot & Starting Kit Pre-Socketed Feats
- **`MOBILITY KIT [B]`**: Every Starting Loadout Kit begins with the **Basic Booster Kit** (`booster_kit`, `0 WT`, `0.18s` vector dash, `1.4s` cooldown, `+8` Reactor Heat on tap / continuous boost on hold) pre-installed and visible as a dedicated hardware row in the `LOADOUT` tab, ensuring all `[B]` dash-synergy feats function out of the gate:
  - **Bastion Striker**: `0.1 Dynamic Engagement` + `4.0 Surgical Precision`
  - **Fortress Siege**: `0.2 Momentum Guard` + `3.0 Radiant Overflow`
  - **Dawnforge Guardian**: `0.2 Momentum Guard` + `MD-1.1 Vanguard Guard`
  - **Phantom Recon**: `0.1 Dynamic Engagement` + `4.0 Surgical Precision`
  - **Arclight Artillery**: `0.3 Radiant Dash` + `5.0 Anchored Focus`
  - **Sanctum Support**: `0.3 Radiant Dash` + `2.0 Stabilizer Pulse`

---

### 7.6 Head Dome Plates (`10`), Optics (`9`) & Battlefield Sensory Arrays (`16`)

#### 1. Exterior Head Dome Plates (`10 Dome Plates` · Grant Layer 2 Armor)
| ID | Dome Plate Name | Set (`Acquisition`) | Armor (`DUR / RTG / THR`) | Shield | Weight | Gem Slots | Domain Modifiers & Trade-Off |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `head_cd_g341_murmillio` | **Crystal Dynamics G341 Murmillio** | Set 0 (`starter_post_boss`) | `20 / 1 / 1` | `+6` | `6 WT` | `2G` | `+4%` Heat Venting / `-2%` Lock Accuracy |
| `head_be_ironveil_dome` | **BE Ironveil Command Dome** | Set 1 (`starter_post_boss`) | `24 / 2 / 1` | `+8` | `12 WT` | `2G` | `+6` Stability / `+3%` Cooldowns |
| `head_aegis_halo_dome` | **Aegis Halo Command Dome** | Set 2 (`starter_post_boss`) | `18 / 2 / 1` | `+12` | `7 WT` | `2G` | `+4` Stability / `-3%` Heat Venting |
| `head_vx_veilsight_helm` | **VX Veilsight Command Helm** | Set 3 (`starter_post_boss`) | `10 / 1 / 0` | `+4` | `3 WT` | `2G` | `+0.5` Light, `+5%` Accuracy / `-3` Stability |
| `head_arc_omniscient_dome` | **ARC Omniscient Command Dome** | Set 4 (`starter_post_boss`) | `14 / 1 / 1` | `+10` | `6 WT` | `2G` | `+0.5` Light, `+6%` Accuracy / `-3` Stability |
| `head_sanc_providence_helm` | **SANC Providence Command Helm** | Set 5 (`starter_post_boss`) | `16 / 1 / 1` | `+10` | `6 WT` | `2G` | `-4%` Cooldowns / `+3%` Swing Windup |
| `head_camelot_knight` | **Camelot Knight Greathelm** | Set 12 (`forge_blueprint`) | `22 / 2 / 1` | `+10` | `13 WT` | `3G` | `+6` Stability, `+4%` Accuracy / `-4%` Heat Venting |
| `head_novarin_outrider` | **Novarin Outrider Ridge-Cap** | Set 13 (`forge_blueprint`) | `12 / 1 / 0` | `+5` | `3 WT` | `2G` | `+0.5` Light, `+6%` Accuracy / `-3` Stability |
| `head_novarin_keshig` | **Novarin Keshig Plumed Spangenhelm** | Set 14 (`forge_blueprint`) | `20 / 1 / 1` | `+5` | `7 WT` | `2G` | `+5` Stability, `+4%` Heat Venting / `-2%` Accuracy |
| `head_novarin_tarkhan` | **Novarin Tarkhan War-Mask** | Set 15 (`forge_blueprint`) | `24 / 2 / 1` | `+5` | `13 WT` | `2G` | `+8` Stability / `+4%` Cooldowns |

#### 2. Head Mod 1 — Optics Suites (`9 Modules` = `6 Mech-Unique` + `1 Material Salvage` + `2 Material Crafted` · `0` Armor · All `1G`)
| ID | Optics Module Name | Origin & Heritage / Recipe | Light Bonus | Weight | Gem Slots | Domain Modifiers & Zero-Sum Trade-Off |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `optics_embersight` | **Crystal Dynamics EmberSight Suite** | `mech_unique_tech` (`Warrior`) | `+0.5` | `2 WT` | `1G` | `+8%` Lock Accuracy, `+6%` Stagger Dmg / `-3%` Heat Venting |
| `optics_be_foresight` | **BE Foresight Targeting Array** | `mech_unique_tech` (`Marauder`) | `+1.0` | `5 WT` | `1G` | `+14%` Lock Accuracy, `+8%` Stagger Dmg / `+4%` Swing Windup |
| `optics_aegis_radiant` | **Aegis Radiant Targeting Array** | `mech_unique_tech` (`Guardian`) | `+0.5` | `2 WT` | `1G` | `+8` Shield, `+6%` Accuracy, `-5%` Cooldowns / `-3%` Heat Venting |
| `optics_veilsight` | **Veilsight Targeting Suite** | `mech_unique_tech` (`Rogue`) | `+1.0` | `1 WT` | `1G` | `+12%` Stagger Dmg, `+8%` Accuracy / `-3` Stability |
| `optics_arc_omniscient` | **ARC Omniscient Array** | `mech_unique_tech` (`Wizard`) | `+1.0` | `3 WT` | `1G` | `+12%` Accuracy, `+8%` Stagger Dmg, `+6` Shield / `-4%` Heat Venting |
| `optics_sanc_providence` | **SANC Providence Scanner** | `mech_unique_tech` (`Cleric`) | `+0.5` | `2 WT` | `1G` | `+8` Shield, `-8%` Cooldowns, `+6%` Accuracy / `-4%` Stagger Dmg |
| `optics_mat_quartz_vent_lens` | **Quartz-Etched Thermal-Vent Lens** | `material_looted` (`Universal Salvage`) | `+0.5` | `2 WT` | `1G` | `+8%` Heat Venting, `+0.5` Light / `-4%` Lock Accuracy |
| `optics_crafted_kyanite_pinpoint` | **Synthesized Arclight Pinpoint Lens** | `material_crafted` (`30 Scrap + 1 Kyanite + 1 Rubellite`) | `+1.0` | `3 WT` | `1G` | `+12%` Accuracy, `+8%` Stagger Dmg, `+4` Shield / `-4%` Heat Venting |
| `optics_crafted_charoite_nightglass` | **Synthesized Phantom Nightglass** | `material_crafted` (`25 Scrap + 1 Charoite`) | `+0.5` | `1 WT` | `1G` | `+10%` Stagger Dmg at ultralight `1 WT` / `-4` Stability |

#### 3. Head Mods 2 & 3 — Battlefield Sensory Arrays (`16 Modules` = `13 Mech-Unique` + `1 Material Salvage` + `2 Material Crafted` · `0` Armor · All `0G`)
| ID | Sensory Module Name | Internal Slot | Origin & Heritage / Recipe | Weight | Gem Slots | Sensor Function & Zero-Sum Trade-Off |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| `sensory_a_federated_t7` | **Federated T7 Sensor Array** | `Sensory A` | `mech_unique_tech` (`Warrior`) | `2 WT` | `0G` | `+0.5` Light, `+6%` Lock Accuracy / `+2%` Cooldowns |
| `sensory_a_nds_arcpulse` | **NDS ArcPulse Sensor Grid** | `Sensory A` | `mech_unique_tech` (`Marauder`) | `4 WT` | `0G` | `+8%` Stagger Dmg, `+6` Stability / `+3%` Swing Windup |
| `sensory_a_solbright_flux` | **Solbright Flux Sensor Grid** | `Sensory A` | `mech_unique_tech` (`Guardian`) | `2 WT` | `0G` | `+8` Shield, `+0.5` Light / `-3%` Heat Venting |
| `sensory_a_vx_phantom_net` | **VX Phantom Network Sensor** | `Sensory A` | `mech_unique_tech` (`Rogue`) | `1 WT` | `0G` | `+0.5` Light, `+8%` Stagger Dmg / `-3` Stability |
| `sensory_a_arc_manaflow` | **ARC Manaflow Analyzer** | `Sensory A` | `mech_unique_tech` (`Wizard`) | `2 WT` | `0G` | `-6%` Cooldowns, `+6%` Accuracy / `-3` Stability |
| `sensory_a_sanc_lifeline` | **SANC Lifeline Monitor** | `Sensory A` | `mech_unique_tech` (`Cleric`) | `2 WT` | `0G` | `+6` Shield, `-5%` Cooldowns / `-3%` Stagger Dmg |
| `sensory_a_mat_copper_capacitor` | **Copper-Braid Capacitor Grid** | `Sensory A` | `material_looted` (`Universal Salvage`) | `2 WT` | `0G` | `-6%` Cooldowns, `+4%` Heat Venting / `-3` Stability |
| `sensory_a_crafted_demantoid_pulse` | **Synthesized Harmonic Field Sensor** | `Sensory A` | `material_crafted` (`25 Scrap + 1 Demantoid`) | `4 WT` | `0G` | `+8` Shield, `+0.5` Light, `-6%` Cooldowns / `+4 WT` Draw |
| `sensory_b_federated_echopulse` | **Federated EchoPulse Scanner** | `Sensory B` | `mech_unique_tech` (`Warrior`) | `2 WT` | `0G` | `+6%` Lock Accuracy, `+5%` Stagger Dmg / `-2%` Heat Venting |
| `sensory_b_nds_echostorm` | **NDS EchoStorm Threat Analyzer** | `Sensory B` | `mech_unique_tech` (`Marauder`) | `4 WT` | `0G` | `+10%` Lock Accuracy, `+6` Stability / `+3%` Cooldowns |
| `sensory_b_aegis_lightveil` | **Aegis Lightveil Analyzer** | `Sensory B` | `mech_unique_tech` (`Guardian`) | `2 WT` | `0G` | `+6` Shield, `+8` Stability / `+3%` Swing Windup |
| `sensory_b_vx_echonull` | **VX Echo-Null Scanner** | `Sensory B` | `mech_unique_tech` (`Rogue`) | `1 WT` | `0G` | `+10%` Stagger Dmg, `-5%` Cooldowns / `-3` Stability |
| `sensory_b_arc_convergence` | **ARC Convergence Predictor** | `Sensory B` | `mech_unique_tech` (`Wizard`) | `2 WT` | `0G` | `+10%` Lock Accuracy, `+6%` Stagger Dmg / `-3%` Heat Venting |
| `sensory_b_sanc_blessing_grid` | **SANC Blessing Resonance Grid** | `Sensory B` | `mech_unique_tech` (`Cleric`) | `2 WT` | `0G` | `-7%` Cooldowns, `+6` Shield / `-3%` Lock Accuracy |
| `sensory_b_inertial_gyro_telemetry` | **Inertial Gyro-Telemetry Array** | `Sensory B` | `mech_unique_tech` (`Telemetry`) | `3 WT` | `0G` | Enables live HUD Inertia (`m_eff`, `μ`, `k1·S`) readout + `+12` Stability, `+4%` Acc / `+3%` CD |
| `sensory_b_crafted_titanite_gyro` | **Synthesized Aegis Gyro-Scanner** | `Sensory B` | `material_crafted` (`35 Scrap + 1 Titanite + 1 Moonstone`) | `6 WT` | `0G` | `+14` Gyro Stability, `+8` Shield, `+6%` Accuracy / `+6 WT` Housing |

---

### 7.7 Arm Aperture Plates (`10`), Arm Actuators (`9`) & Leg Striders (`9`)

#### 1. Exterior Arm Aperture Plates (`10 Aperture Plates` · Grant Layer 2 Armor)
| ID | Aperture Plate Name | Set (`Acquisition`) | Armor (`DUR / RTG / THR`) | Shield | Weight | Gem Slots | Domain Modifiers & Trade-Off |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `arms_bwi_twinstrike` | **BWI Twinstrike Gauntlets** | Set 0 (`starter_post_boss`) | `24 / 1 / 1` | `0` | `8 WT` | `2G` | `+6` Stability, `+4%` Accuracy / `+3%` Cooldowns |
| `arms_fire_ice_line_holder` | **Fire & Ice Line Holder** | Set 1 (`starter_post_boss`) | `34 / 2 / 1` | `0` | `16 WT` | `2G` | `+10` Stability, `+6` Strike Mass / `+5%` Swing Windup |
| `arms_solbright_cleaver` | **Solbright Cleaver Assemblies** | Set 2 (`starter_post_boss`) | `26 / 1 / 1` | `+10` | `9 WT` | `2G` | `+4` Strike Mass / `-3%` Heat Venting |
| `arms_shadowcraft_silencer` | **Shadowcraft Silencer Gauntlets** | Set 3 (`starter_post_boss`) | `14 / 1 / 0` | `0` | `4 WT` | `2G` | `-7%` Swing Windup, `+4%` Accuracy / `-4` Stability |
| `arms_arcanum_channeler` | **Arcanum Channeler Assemblies** | Set 4 (`starter_post_boss`) | `18 / 1 / 1` | `+12` | `8 WT` | `2G` | `+6%` Lock Accuracy / `-3` Stability |
| `arms_sanctum_benediction` | **Sanctum Benediction Assemblies** | Set 5 (`starter_post_boss`) | `22 / 1 / 1` | `+10` | `8 WT` | `2G` | `-4%` Cooldowns / `-3` Strike Mass |
| `arms_camelot_knight` | **Camelot Knight Gauntlets** | Set 12 (`forge_blueprint`) | `28 / 2 / 1` | `+10` | `17 WT` | `3G` | `+8` Stability, `+6` Strike Mass / `+4%` Swing Windup |
| `arms_novarin_outrider` | **Novarin Outrider Bow-Bracers** | Set 13 (`forge_blueprint`) | `16 / 1 / 0` | `0` | `4 WT` | `2G` | `-6%` Swing Windup, `+5%` Accuracy / `-3` Stability |
| `arms_novarin_keshig` | **Novarin KeshigSplint Vambraces** | Set 14 (`forge_blueprint`) | `26 / 2 / 1` | `0` | `10 WT` | `2G` | `+6` Stability, `+4` Strike Mass / `+3%` Cooldowns |
| `arms_novarin_tarkhan` | **Novarin Tarkhan Crusher Gauntlets** | Set 15 (`forge_blueprint`) | `34 / 2 / 1` | `0` | `18 WT` | `2G` | `+10` Stability, `+8` Strike Mass / `+6%` Swing Windup |

#### 2. Arms Mod 1 — Forearm & Shoulder Actuators (`9 Modules` = `6 Mech-Unique` + `1 Material Salvage` + `2 Material Crafted` · `0` Armor · All `0G`)
| ID | Actuator Module Name | Origin & Heritage / Recipe | Weight | Gem Slots | Domain Modifiers & Zero-Sum Trade-Off |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `arms_cd_striker_vambraces` | **Crystal Dynamics Striker Vambraces** | `mech_unique_tech` (`Warrior`) | `4 WT` | `0G` | `-12%` Swing Windup, `+6` Strike Mass, `-6%` Cooldowns / `-4%` Heat Venting |
| `arms_be_siegebreaker_pauldrons` | **BE Siegebreaker Stabilizer Servos** | `mech_unique_tech` (`Marauder`) | `8 WT` | `0G` | `+16` Recoil Stability, `+10` Strike Mass / `+5%` Swing Windup |
| `arms_aegis_radiant_vambraces` | **Aegis Radiant Coupler Actuators** | `mech_unique_tech` (`Guardian`) | `4 WT` | `0G` | `+10` Shield, `+10` Stability, `-6%` Cooldowns / `+3%` Swing Windup |
| `arms_vx_whisperblade_gauntlets` | **VX Whisperblade Micro-Gyros** | `mech_unique_tech` (`Rogue`) | `2 WT` | `0G` | `-15%` Swing Windup, `+8` Stability, `-5%` Cooldowns / `-4` Strike Mass |
| `arms_arc_prism_refractors` | **ARC Prism Refractor Servos** | `mech_unique_tech` (`Wizard`) | `4 WT` | `0G` | `+12` Shield, `+8%` Accuracy, `-6%` Cooldowns, `+0.5` Light / `-4` Stability |
| `arms_sanc_seraphic_pinions` | **SANC Seraphic Pinion Actuators** | `mech_unique_tech` (`Cleric`) | `4 WT` | `0G` | `+10` Shield, `-10%` Cooldowns, `+8` Stability / `-3` Strike Mass |
| `actuators_mat_torsion_counterweight` | **Torsion-Spring Counterweight Joints** | `material_looted` (`Universal Salvage`) | `5 WT` | `0G` | `+8` Stability, `-6%` Swing Windup / `-4` Strike Mass |
| `actuators_crafted_carnelian_piston` | **Synthesized Heavy Siege Pistons** | `material_crafted` (`30 Scrap + 1 Carnelian + 1 Hematite`) | `12 WT` | `0G` | `+14` Strike Mass, `+12` Stability / `+12 WT` & `+6%` Swing Windup |
| `actuators_crafted_spinel_overdrive` | **Synthesized Assault Torque Servos** | `material_crafted` (`25 Scrap + 1 Spinel`) | `5 WT` | `0G` | `-14%` Swing Windup, `+6` Strike Mass, `-7%` Cooldowns / `-5%` Heat Venting |

#### 3. Frame Mod 2 — Leg Striders & Actuators (`9 Modules` = `6 Mech-Unique` + `1 Material Salvage` + `2 Material Crafted` · `0` Armor · All `0G`)
| ID | Leg Strider Name | Origin & Heritage / Recipe | Capacity Bonus | Weight | Gem Slots | Domain Modifiers & Zero-Sum Trade-Off |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `legs_bwi_gatecrasher` | **BWI Gatecrasher Striders** | `mech_unique_tech` (`Warrior`) | `+24 WT` | `7 WT` | `0G` | `+4%` Stride Speed, `+6` Stability / `-3%` Heat Venting |
| `legs_fire_ice_outrigger` | **Fire & Ice Outrigger Striders** | `mech_unique_tech` (`Marauder`) | `+26 WT` | `14 WT` | `0G` | `+16` Grounding Stability / `-4%` Stride Speed |
| `legs_dawnforge_stabilizer` | **Dawnforge Stabilizer Striders** | `mech_unique_tech` (`Guardian`) | `+26 WT` | `7 WT` | `0G` | `+12` Grounding Stability / `-2%` Stride Speed |
| `legs_shadowcraft_ghost` | **Shadowcraft Ghost Striders** | `mech_unique_tech` (`Rogue`) | `+24 WT` | `3 WT` | `0G` | `+7%` Stride Speed at ultralight `3 WT` / `-4` Stability |
| `legs_arcanum_anchor` | **Arcanum Anchor Striders** | `mech_unique_tech` (`Wizard`) | `+24 WT` | `7 WT` | `0G` | `+10` Stability, `+6` Shield / `-2%` Stride Speed |
| `legs_sanctum_steadfast` | **Sanctum Steadfast Striders** | `mech_unique_tech` (`Cleric`) | `+26 WT` | `7 WT` | `0G` | `+10` Stability, `+3%` Stride Speed / `+2%` Cooldowns |
| `legs_mat_baffled_radiator_strut` | **Baffled Radiator-Strut Legs** | `material_looted` (`Universal Salvage`) | `+26 WT` | `8 WT` | `0G` | `+26` Load Cap, `+8%` Heat Venting, `+6` Stability / `-2%` Stride Speed |
| `legs_crafted_carnelian_outriggers` | **Synthesized Siege Load-Bearing Striders** | `material_crafted` (`45 Scrap + 2 Carnelian + 1 Titanite`) | `+32 WT` | `16 WT` | `0G` | `+32` Load Capacity, `+16` Stability / `+16 WT` & `-5%` Stride Speed |
| `legs_crafted_charoite_featherstep` | **Synthesized Phantom Featherstep Striders** | `material_crafted` (`30 Scrap + 1 Charoite + 1 Rubellite`) | `+12 WT` | `5 WT` | `0G` | `+8%` Stride Speed at `5 WT` / Lower `+12 WT` Cap & `-4` Stability |

---

### 7.8 The 9 Canonical Gemstones (Per-Slot Harmonics & 3-Tier Combos), Belt Flasks, Consumables, Currencies & Quest/Relic Items

#### 1. The 9 Canonical Gemstones (`GEMSTONE_CATALOG` · Per-Slot Armor Harmonics & `v2.2.3` Weapon Behavioral Matrix)
Duplicate gems socketed into the same exterior armor piece scale at **`100%` (1st) → `70%` (2nd) → `40%` (3rd)** (`DUPLICATE_CURVE = [1.0, 0.7, 0.4]`), with an additional **`0.85×` chassis-wide taper** on the **4th+ total matching copy** across Plating, Head, and Arms. On weapons (across all component & Factory Resonance sockets, with Magitech Resonance Gems counted once), duplicate gems follow **`[100%, 65%, 35%, 20%]`** (`WEAPON_GEM_DUPLICATE_CURVE`), while mixing **2 distinct gem colors** grants **Harmonic Pair** (`+1` Parry Vent, `+6%` Swap Speed) and **3+ distinct colors** upgrades to **Harmonic Triad** (`+1` Parry Vent, `+6%` Swap Speed, `+2` Stability). Armor gems matching your equipped Reactor Family (`Ichor`, `Mana`, `Ether`) gain **`+20%` Tier 1 Reactor Core Harmonic Resonance** to their positive stats:

| Gem ID | Name & Color | Core / Discipline | Core Frame Socket (`plating` · `3G`) | Head Dome Socket (`head` · `2G/3G`) | Arm Aperture Socket (`arms` · `2G/3G`) | Weapon Behavioral Perk (`v2.2.3` · `[100/65/35/20%]`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `moonstone` | **Moonstone** (`White`) | Mana Core (`Guardian`, `Cleric`) | `+14` Shield, `-5%` Shield Regen Delay / `+2 WT`, `-5` DUR | `+10` Shield, `+0.4` Light / `+1 WT`, `-3` DUR | `+8` Shield, `-4%` Guard/Skill Energy / `+1 WT`, `-2` Strike Mass | **Barrier Breaker**: `+14%` Layer 1 Shield Dmg & `2.5s` shield-regen suppression / `-3%` BCU |
| `spinel` | **Spinel** (`Red`) | Ichor (`Warrior`) | `+10` DUR, `+8%` Venting / `+3 WT`, `-4` Shield | `+6%` Lock Acc, `-3%` Skill CD / `+2 WT`, `-3%` Venting | `-5%` Swing Windup, `+3` Strike Mass / `+2 WT`, `+4%` Heat Cost | **Thermal Surge**: `+4%` BCU + when Running Hot (`>=60%` Heat) `+6%` Tempo & `+8%` Impulse / `+8%` Heat Cost |
| `carnelian` | **Carnelian** (`Orange`) | Ichor (`Marauder`) | `+18` DUR, `+1` THR, `+6` Load Cap / `+6 WT`, `-2%` Stride | `+10` DUR, `+5` Stability / `+4 WT`, `+2%` Windup | `+6` Strike Mass, `+6` Recoil Stability / `+4 WT`, `+4%` Windup | **Siege Sunder**: `+10%` Armor `DUR` Shred, `+10%` Impulse, `+10` Presence on hit (`-12%` melee upkeep) / `-5%` Tempo |
| `titanite` | **Titanite** (`Yellow`) | Mana (`Guardian`) | `+12` Shield, `+1` RTG, `+6` Stability / `+5 WT`, `-2%` Stride | `+8` Shield, `+1` RTG, `+4` Stability / `+3 WT`, `-2%` Venting | `+6` Shield, `+6` Guard Stability, `-5%` Block Cost / `+3 WT`, `+3%` Windup | **Aegis Anchor**: `+3` Stability (`S`), `+0.03s` Timed Parry window, `+3` Shield on skill hit / `-3%` Move Speed |
| `demantoid` | **Demantoid** (`Green`) | Mana (`Cleric`) | `+10` Shield, `+10` DUR, `+6%` Venting / `+3 WT`, `-2` Strike Mass | `-5%` Skill CD, `+6` Shield / `+2 WT`, `-3%` Stagger Dmg | `-5%` Skill CD, `+4%` Venting / `+2 WT`, `-2` Strike Mass | **Cryo Conduit**: `-8%` Heat Cost & `-12%` Upkeep / `-5%` Projectile Velocity, `-4%` Impulse |
| `kyanite` | **Kyanite** (`Blue`) | Ether (`Wizard`) | `+12` Shield, `-4%` Skill CD / `+2 WT`, `-4` DUR | `+0.6` Light, `+7%` Lock Acc / `+1 WT`, `-3` Stability | `+6%` Ranged Acc, `+5%` Proj Velocity / `+2 WT`, `-3` Stability | **Prism Accelerator**: `+12%` Proj Velocity, `+8%` Range, `-8%` Action Energy Cost / `+6%` Heat Cost |
| `charoite` | **Charoite** (`Purple`) | Ether (`Rogue`) | `-4 WT` Ultralight, `+6` Shield, `+3%` Stride / `-8` DUR, `-3` Stability | `-2 WT`, `+0.5` Light, `+6%` Stagger/Crit / `-4` DUR, `-2` Stability | `-2 WT`, `-6%` Swing Windup, `-8%` Swap CD / `-4` DUR, `-3` Strike Mass | **Opportunist Edge**: `+10%` Stagger-Punish Dmg, `+5%` Tempo, `-2 WT` / `-8%` Melee & `-6%` Ranged Impulse |
| `rubellite` | **Rubellite** (`Magenta`) | Ether Core (`Rogue`, `Wizard`) | `+12` Shield, `+10` DUR / `+3 WT`, `+3%` Heat Cost | `+8` Shield, `+5%` Stagger/Crit / `+2 WT`, `-3%` Venting | `+6` Shield, `-4%` Swing Windup, `+4%` Acc / `+2 WT`, `+4%` Heat Cost | **Aether Echo**: `+4%` BCU, `+1` Internal Ammo (1st copy), `+8%` Cleave/Arc (`-10%` Caster Energy) / `+8%` Heat Cost |
| `hematite` | **Hematite** (`Black`) | Ichor Core (`Warrior`, `Marauder`) | `+22` DUR, `+8%` Venting / `+5 WT`, `-6` Shield | `+12` DUR, `+5%` Venting / `+3 WT`, `-4` Shield | `+10` DUR, `+4` Strike Mass, `-5%` Heat Cost / `+3 WT`, `-4` Shield | **Thermal Siphon**: Vents `-1.5` Heat on hit & `+3` Armor mend on kill / `-4%` Tempo, `+5%` Skill CD |

#### 2. Exterior Armor Gemstone Resonance Combos (`Tier 2 Pairs` & `Tier 3 Triads` · Wired Live Combat Payoffs `v2.2.3`)
| Tier | Combo ID & Name | Required Gems (Unordered Set) | Eligible Armor Slots | Positive Gem Boost, Flat Resonance Bonus & Live Combat Payoff |
| :---: | :--- | :--- | :---: | :--- |
| **Tier 2 Pair** | `tempered_crux` — **Tempered Crux** | `Hematite + Spinel` | Any `2G` or `3G` Exterior Piece | **`+25%`** to paired gems' positive stats + **`+6%` Heat Venting** & **`-3%` Swing Windup** |
| **Tier 2 Pair** | `siege_bastion` — **Siege Bastion** | `Hematite + Carnelian` | Any `2G` or `3G` Exterior Piece | **`+25%`** to paired gems' positive stats + **`+8` Armor DUR** & **`+4` Charge Stability (`S`)** |
| **Tier 2 Pair** | `aegis_lattice` — **Aegis Lattice** | `Moonstone + Titanite` | Any `2G` or `3G` Exterior Piece | **`+25%`** to paired gems' positive stats + **`+8` Layer 1 Shield** & **`+4` Guard Stability** |
| **Tier 2 Pair** | `sanctum_choir` — **Sanctum Choir** | `Moonstone + Demantoid` | Any `2G` or `3G` Exterior Piece | **`+25%`** to paired gems' positive stats + **`-5%` Skill Cooldowns** & **`+6` Layer 1 Shield** |
| **Tier 2 Pair** | `prism_conduit` — **Prism Conduit** | `Rubellite + Kyanite` | Any `2G` or `3G` Exterior Piece | **`+25%`** to paired gems' positive stats + **`+6%` Ranged Accuracy** & **`+0.4` Light Radius** |
| **Tier 2 Pair** | `veil_specter` — **Veil Specter** | `Rubellite + Charoite` | Any `2G` or `3G` Exterior Piece | **`+25%`** to paired gems' positive stats + **`-2 WT` Equip Weight** & **`+3%` Stride Speed** |
| **Tier 2 Pair** | `forge_quench` — **Forge Quench** | `Spinel + Demantoid` | Any `2G` or `3G` Exterior Piece | **`+25%`** to paired gems' positive stats + **`+8%` Heat Venting** & **`+6` Armor DUR** |
| **Tier 2 Pair** | `mirrored_glaze` — **Mirrored Glaze** | `Titanite + Kyanite` | Any `2G` or `3G` Exterior Piece | **`+25%`** to paired gems' positive stats + **`+1` Armor Rating (`RTG`)** & **`+6` Shield** |
| **Tier 2 Pair** | `dusk_striker` — **Dusk Striker** | `Carnelian + Charoite` | Any `2G` or `3G` Exterior Piece | **`+25%`** to paired gems' positive stats + **`+4` Strike Mass** & **`-3%` Swing Windup** |
| **Tier 3 Triad** | `ichor_crucible` — **Crucible of Ichor** | `Hematite + Spinel + Carnelian` | Any `3G` Piece (`plating`, `head_camelot_knight`, `arms_camelot_knight`) | **`+35%`** positive boost + **`+12` Armor DUR**, **`+1` THR**, **`+10%` Heat Venting**, & **`-15%` Thermal Lockout duration** |
| **Tier 3 Triad** | `mana_sanctuary` — **Sanctuary of Mana** | `Moonstone + Titanite + Demantoid` | Any `3G` Piece (`plating`, `head_camelot_knight`, `arms_camelot_knight`) | **`+35%`** positive boost + **`+15` Shield**, **`+1` RTG**, **`-6%` Skill CD**, & **`+10` Shield on Timed Parry** |
| **Tier 3 Triad** | `ether_astral` — **Astral Ether Lattice** | `Rubellite + Kyanite + Charoite` | Any `3G` Piece (`plating`, `head_camelot_knight`, `arms_camelot_knight`) | **`+35%`** positive boost + **`-3 WT`**, **`+4%` Stride**, **`+0.6` Light**, & **`-15%` Dash Energy Cost** |
| **Tier 3 Triad** | `prismatic_core` — **Prismatic Core Triad** | `Hematite + Moonstone + Rubellite` | Any `3G` Piece (`plating`, `head_camelot_knight`, `arms_camelot_knight`) | **`+30%`** positive boost + **Chassis-Wide Prismatic Universal Affinity (`+10%` positive gem stats on Head & Arms)** & **`+4` Energy on Timed Parry** |

#### 2B. Internal Sub-System Gemstone Tuning (`Reactor 1G–2G` & `Optics 1G`)
Only **`reactor`** (`2G` on Mech-Unique Reactors with `[1.0, 0.7]` duplicate diminishing scaling; `1G` on Energy Storage and Material-Crafted Reactors) and **`optics`** (`1G` focal lens socket) accept socketed Gemstones (`sensoryA`, `sensoryB`, `actuators`, and `legs` are strictly `0G` pure mechanical/electronic hardware):

| Gem ID | Name (`Core`) | Reactor Core Socket (`reactor` · `1G–2G`) | Head Optics Socket (`optics` · `1G`) |
| :--- | :--- | :--- | :--- |
| `hematite` | **Hematite** (`Ichor Core`) | `+6%` Heat Venting, `+4` Load Cap / `-2` Stability | `+4%` Heat Venting, `+0.25` Light / `-2%` Lock Accuracy |
| `spinel` | **Spinel** (`Ichor / Warrior`) | `+5%` Heat Venting, `-3%` Skill CD / `+1 WT` | `+5%` Lock Accuracy, `-2%` Swing Windup / `-2%` Heat Venting |
| `carnelian` | **Carnelian** (`Ichor / Marauder`) | `+6` Load Cap, `+4` Stability / `-1%` Stride Speed | `+5%` Stagger Damage, `+3` Stability / `+2%` Swing Windup |
| `moonstone` | **Moonstone** (`Mana Core`) | `+10` Shield Capacity, `+3%` Heat Venting / `+1 WT` | `+6` Shield Capacity, `+0.3` Light / `-2%` Stagger Damage |
| `titanite` | **Titanite** (`Mana / Guardian`) | `+6` Shield Capacity, `+5` Stability / `+2%` Swing Windup | `+5` Stability, `+4` Shield Capacity / `+2%` Skill CD |
| `demantoid` | **Demantoid** (`Mana / Cleric`) | `-4%` Skill CD, `+4%` Heat Venting / `-2` Strike Mass | `-4%` Skill CD, `+4` Shield Capacity / `-2%` Lock Accuracy |
| `rubellite` | **Rubellite** (`Ether Core`) | `+8` Shield Capacity, `-3%` Skill CD / `-2` Stability | `+6%` Stagger Damage, `+4` Shield Capacity / `-2%` Heat Venting |
| `kyanite` | **Kyanite** (`Ether / Wizard`) | `+6` Shield Capacity, `-4%` Skill CD / `-2` Stability | `+0.5` Light, `+6%` Lock Accuracy / `-2` Stability |
| `charoite` | **Charoite** (`Ether / Rogue`) | `+4` Load Cap, `-3%` Skill CD / `-3` Stability | `+0.35` Light, `+6%` Stagger Damage / `-2` Stability |

#### 3. Gem-Infused Belt Flasks, Tactical Consumables & Field Kits (`11 Items`)
| Item ID | Item Name | Category | Buy / Sell | Tactical Effect on Activation / Equip |
| :--- | :--- | :---: | :---: | :--- |
| `grail_water` | **Moonstone Grail Flask** | `consumable` | `35g / 15g` | Basic Aether Field: immediately restores broken field and grants `3.0s` overload-break immunity. Advanced Energy Shield: restores `+45` Energy Shield Pool and ends active break cooldown. |
| `spinel_flask` | **Spinel Fury Flask** | `consumable` | `28g / 12g` | Grants **`+30%` Weapon Damage Overdrive** for `6.0s` and vents **`-30` Reactor Heat**. |
| `carnelian_flask` | **Carnelian Siege Draught** | `consumable` | `28g / 12g` | Restores **`+45` Layer 2 Armor Durability** and boosts Presence priority. |
| `titanite_flask` | **Titanite Bastion Phial** | `consumable` | `28g / 12g` | Basic Aether Field: restores broken field, refills Physical Shield Guard Posture to `100%`, and restores `+30` Armor DUR. Advanced Energy Shield: restores `+40` Energy Shield Pool and `+30` Armor DUR. |
| `demantoid_flask` | **Demantoid Repair Flask** | `consumable` | `20g / 8g` | Restores **`+50` Layer 2 Armor Durability**, vents **`-45` Reactor Heat**, and boosts Reactor Thermal Efficiency to `0.95` for `8.0s`. |
| `kyanite_flask` | **Kyanite Arc Condensate** | `consumable` | `30g / 14g` | Restores **`+60` Reactor Energy**, clears any `0-Energy` power-trip lockout, resets weapon cooldowns, and grants **`+20%` Reactor Cadence** for `8.0s`. |
| `charoite_flask` | **Charoite Phantom Vial** | `consumable` | `30g / 14g` | Marks all targets (**`+25%` Vulnerability** for `6.0s`) and resets Booster Dash & Weapon Swap cooldowns. |
| `rubellite_flask` | **Rubellite Ether Tonic** | `consumable` | `32g / 15g` | Instantly reloads active weapon chain to full and grants **`5.0s` Overdrive (`+30%` Damage)**. |
| `hematite_flask` | **Hematite Thermal Quench** | `consumable` | `26g / 12g` | Immediately purges **`-80` Reactor Heat** and reinforces **`+25` Armor Durability**. |
| `orc_war_paint` | **Orc War Paint** | `consumable` | `25g / 10g` | Applies ceremonial ochre pigment: **`+15%` Weapon Damage Overdrive** & **`+10%` Stagger Impact** for `8.0s` (`+10` Presence). |
| `booster_kit` | **Basic Booster Kit** | `equipment` | `100g / 45g` | `0 WT` passive thruster rig; enables **`[B]` Evasive Dash** (`0.18s` vector burst, `1.4s` CD, `+8` Heat). |

#### 4. Scrap & Coin Pickups (`3 Tiers`)
| Currency Tier | Value Range | Sprite Asset | Usage |
| :--- | :---: | :--- | :--- |
| **Small Coin** | `1 – 4 Scrap` | `SMALL_COIN_BASE64` (`16×16`) | Field salvage currency dropped by minor patrols; funds Armory Workbench component crafting and merchant trades. |
| **Large Coin** | `5 – 14 Scrap` | `LARGE_COIN_BASE64` (`16×16`) | Mid-tier salvage currency dropped by elite enemies and supply containers. |
| **Coin Bag** | `15+ Scrap` | `COIN_BAG_BASE64` (`16×16`) | High-value salvage pouch recovered from boss sanctums, hidden caches, and raid rewards. |

#### 5. Campaign Quest Items, Keys & Relics (`16` `key` Entries in `ITEM_REGISTRY`, plus `corrupted_shard` & Planned `medusas_head`)
| Item ID | Item Name | Category | Origin / World | Passive / Narrative Function |
| :--- | :--- | :---: | :--- | :--- |
| `bedivere_ring` | **Bedivere's Signet Ring** | `key` | Belldor (`M00 The Bog · 0,0`) | `0 WT` signet artifact (`+2` Light Resonance). Causes loyalist merchants in Border Town (`4,0`) to apply a `+25%` Scrap surcharge without raid victory. |
| `bedivere_list` | **Bedivere's Numbered List** | `key` | Belldor (`M00 The Bog · 0,0`) | Numbered parchment scroll listing the 3 sacred offerings guarded by Sir Percival (`-1,2`), Sir Tristan (`1,2`), and Sir Bors (`2,-2`). |
| `bedivere_note` | **Bedivere's Note** | `key` | Belldor (`M00 The Bog · 0,0`) | Lore note recovered from Campsite `0,0` Relic Chest `V` alongside Bedivere's List. |
| `bedivere_relic` | **Grail Amulet (Bedivere List Relic)** | `key` | Belldor (`ITEM_REGISTRY`) | Legacy Grail amulet key item. |
| `bedivere_relic_chalice` | **Tarnished Grail Chalice** *(Offering #1)* | `key` | Belldor (`Sunken Reliquary · -1,2`) | Dropped by **Sir Percival & the Bog Wurm Queen** in the Sunken Reliquary (`-1,2`). |
| `bedivere_relic_spur` | **Broken Spur of Camlann** *(Offering #2)* | `key` | Belldor (`Drowned Chapel · 1,2`) | Dropped by **Sir Tristan** in the Drowned Chapel (`1,2`). |
| `bedivere_relic_dew` | **Vial of Avalon Dew** *(Offering #3)* | `key` | Belldor (`Sunken Watchtower · 2,-2`) | Dropped by **Sir Bors & Mire Chieftain Gorgath** in the Sunken Watchtower (`2,-2`). |
| `rusted_gate_key` | **Rusted Gate Key** | `key` | Belldor (`M00 The Bog · 0,0 / 3,0`) | Heavy iron key unlocking the perimeter Rusted Gate (`G`) into Border Town (`4,0`). |
| `sanctum_lock` | **Sanctum Padlock Seal** | `key` | Belldor (`Border Town`) | Heavy iron warden padlock sealing sanctum chambers. |
| `grail_fragment` | **Grail Fragment** | `key` | Belldor (`Percival, Tristan, Bors`) | Resonant Grail shard carried by each of the Three Knights; collecting all `3` forces open the Cathedral Dungeon Door. |
| `dungeon_key` | **Camelot Waygate Key** | `key` | Belldor (`Forward Raid Camp / Crypts`) | Ancient Grail-stamped sanctum key unlocking the Deep Dungeon and Camelot Waygate. |
| `scabbard_of_avalon` | **The Scabbard of Avalon** | `key` | Belldor (`Lady of the Lake · 2,1`) | Mounts exclusively into **Excalibur** (`leg_excalibur`), transforming it into **Excalibur, Sheathed in Avalon** (`PREVENT_LETHAL_DOT`). |
| `seal_legion` | **Seal of the Legion** | `key` | Belldor (`Caer-Usk · 8,1`) | West Spoke Sovereign Seal. |
| `seal_tide` | **Seal of the Tide** | `key` | Belldor (`Tintagael · 8,2`) | Southwest Spoke Sovereign Seal. |
| `seal_north_march` | **Seal of the North-March** | `key` | Belldor (`Carduel · 8,-1`) | North Spoke Sovereign Seal. |
| `seal_white_tower` | **Seal of the White Tower** | `key` | Belldor (`Joyous Gard · 9,-1`) | East Spoke Sovereign Seal. |
| `corrupted_shard` | **Corrupted Shard** | `valuable` | Belldor (`Corrupted Knights`) | `0 WT` desynchronized chrono-crystal (`50g` buy / `25g` sell); emits a `-1` Light distortion field. |
| `medusas_head` *(planned)* | **Medusa's Head** (*Gorgoneion*) | *Not yet in `ITEM_REGISTRY`* | Tyrranus (`OD-EQ-02`) | Planned companion mount for **Aegis** (`leg_aegis`); no item definition exists yet. |

[↑ Back to Master Index](#-master-index-table-of-contents)

---

## 8. Complete Canonical Feats & Martial Codices Catalog (`v2.2.0` 5-Tier Martial Spine)

Feats are organized in the Satchel **`FEATS`** tab across **Shared System Trees `0–5`**, **Domain I: Foundational Martial Disciplines (`Martial Spine [MD]`, Pillars 1–6)**, and **Domain II: Historical Martial Codices (`Codices [S/G]`)** with live **`Tier V Apex x/2`** tracking and an **Active Stance Drop-Down Selector (`<select>`)** in the header bar, unlocked by leveling your **6 Combat Disciplines** (`Tier I` at `Lv 2`, `Tier II` at `Lv 5`, `Tier III` at `Lv 9`, `Tier IV` at `Lv 14`, `Tier V` at `Lv 18`) after discovering your first Campfire Waystation (`first_campfire_found = true`). The `v2.2.0` catalog comprises **`132` Socketable Nodes** (**`71` Shared System Tree Nodes** across `Trees 0–5`, **`25` Foundational Martial Disciplines `MD-1.1..MD-6.5C`** including **`MD-2.4 Single-Arm Gyro-Torque Mastery`**, **`18` Tier IV Specialist Codices `S-01..S-18`**, and **`18` Tier V Grandmaster Capstones `G-01..G-18`**) plus **`2` Intrinsic `0`-Slot Legendary Overrides (`S-19` *Masamune & Muramasa Twin-Soul* and `S-19B` *Balmung Over-Drive*)**. Pre-`v2.2.0` saves automatically migrate retired Bucket A/B feats once on load with `100%` gem refund.

### 8.0 Twelve Golden Rules (`P-01`–`P-12`), Two-Domain Taxonomy & Explicit Stealth / Non-Blocking Ranged Policies

| Rule ID | Rule Name | Mechanical Contract |
| :--- | :--- | :--- |
| **`Rule P-01`** | **Feat-Driven Character Level & Gem Socket Costs** | Once the first Campfire is attuned, **Character Level (`1–20`) directly equals the pilot's active socketed non-override Feats** up to a build cap of **`20` socketed feats (`Level 20`)**. Gem socket costs scale by tier: **Tier I & II = `1` Gem**, **Tier III & IV = `2` Gems**, **Tier V = `3` Gems** (`100%` refunded on unsocket). |
| **`Rule P-02`** | **Tiers Measure Customization Depth** | Tiers `I–V` represent customization depth, not rigid level gates. Tiers `I–IV` have **no per-tier slot caps**, and prerequisite chains support parent, `OR`-bridge, and compound `AND + (OR)` links (`MD-4.3`, `MD-4.4`, `MD-5.4`). |
| **`Rule P-03`** | **Tier V Apex Ceiling (`Max = 2`)** | At most **`2` Tier V Apex Capstones** (`0`, `1`, or `2`) may be socketed per build across all System Trees (`Trees 1–5`), Pillar 6 Arcane-Martial Apex nodes (`MD-6.5A..MD-6.5C`), and Tier V Grandmaster Capstones (`G-01..G-18`). |
| **`Rule P-04`** | **5-Tier Martial Spine & Specialist→Grandmaster Topology** | Domain I (`MD-1.1..MD-6.5C`) builds progressive weapon mastery across 6 Pillars; every Tier IV Specialist Codex (`S-01..S-18`, `2G`) requires a Tier III Expert `MD-*` node and unlocks its paired Tier V Grandmaster Capstone (`G-01..G-18`, `3G`). |
| **`Rule P-05`** | **Deterministic Event & Positional Geometry Triggers (Zero RNG)** | All feats trigger off **deterministic physical events and spatial geometry** (`μ = 0` stationary focus for `0.75s`, timed parries, melee cleaves, explicit stealth strikes, high-impulse slams, and tip/edge sweetspot spacing at `1.25×` Melee / `1.20×` Ranged) with **zero random critical rolls (`0% RNG`)**. |
| **`Rule P-06`** | **100% Free Respec & Gem Refund** | Feats can be socketed and unsocketed freely in the Satchel `FEATS` tab (`100%` of socketed Gemstones return immediately to inventory). |
| **`Rule P-07`** | **No Class Lock-In (`13` Emergent Historical Meta-Classes)** | Any pilot can socket any feat once its Discipline level, prerequisite, and Gem requirements are met; your active combination of Trees, Martial Disciplines, and Historical Codex automatically synthesizes one of **13 Emergent Historical Meta-Classes**. |
| **`Rule P-08`** | **`BCU = 54`, `35%` Non-Guard DR Cap & `±30%` Tempo Guardrails** | Cumulative sustained passive damage multipliers from feats are hard-capped at **`+35%` (`damageMult <= 1.35`)**, cumulative non-guard damage reduction from feats, stances, and buffs (`3.A1 Overclock Guard`, `3.B2 Martyr's Resolve`, `4.A1 Veil of Mercy`, `Consecrated Slipstream`, `Overdrive`) is hard-capped at **`35%` max reduction (`incomingDamageMult >= 0.65`)**, and cumulative attack cadence, skill cooldown, and glide speed multipliers are hard-clamped to **`[0.70×, 1.30×]` (`±30%`)**. |
| **`Rule P-09`** | **Mandatory Min-Max Trade-Offs & Zero Weight Gates on Martial/Codex Feats** | Every feat node pairs its tactical gain with an explicit **Min-Max Trade-Off** (`tradeOffDescription`). **Martial Disciplines (`MD-1.1..MD-6.5C`) and Historical Codices (`S-01..S-19B`, `G-01..G-18`) never enforce weight or load-bracket restrictions** and list the exact canonical functional weapon names they activate on. |
| **`Rule P-10`** | **`Action 4` (`[Y]`) Block vs. Parry Mutual-Exclusion Law & Legendary Precedence** | On `Action 4` (`[Y]`), **Sustained Directional Block (`Mode A`)** and **Timed Parry (`Mode B`, `0.34s` active deflection window)** are **strictly mutually exclusive** and toggled in `LOADOUT`. Pure Bows, Crossbows, and Casters never block on `Action 4` (`isBlock: false`). Overrides resolve in priority order: **Priority 1 (`Balmung` *Gram Counter-Slash*)** > **Priority 2 (`Kaad` *Iron-Bind Grapple* / *Sanctified Palm*)** > **Priority 3 (LOADOUT Block vs. Parry Toggle / Non-Blocking Ranged Action 4)**. |
| **`Rule P-11`** | **Single Active Specialist Codex & Atomic Pair Replacement (`S-01..S-18` + `G-01..G-18`)** | A pilot may socket **only `1` Tier IV Specialist Codex (`S-01..S-18`)** (and its paired Tier V Grandmaster Capstone `G-01..G-18`) at a time. Switching to a different Specialist Codex automatically unsockets and refunds **100% of gems for both the previous `S-XX` and `G-XX`**. `S-19 Twin-Soul` and `S-19B Balmung` are intrinsic `0G` Legendary overrides. |
| **`Rule P-12`** | **Explicit Stealth Trigger & Non-Blocking Ranged Law** | **Stealth never triggers accidentally** from generic dashes, inertia management (`0.15`), or standing still without an explicit stealth feat/utility: only explicit cloak utilities (`VX Smoke Dispersal System`) and dedicated Rogue stealth feats (**`0.4 Shadow Step`**, **`4.V1 Angel of Death`**, **`MD-6.5C Quantum Assassin`**, with **`4.X1 Shadow Sanctuary`** extending *already active* stealth on dash) engage optical camouflage. **Pure Bows, Crossbows, and Casters never block on `Action 4` (`[Y] Hold`)** across base movesets or Codices `S-13..S-17`. |

---

### 8.1 Tree 0: Mobility & Thrusters (`MOBILITY KIT [B]` Spell-Focus · `15 Nodes` · `0.1`–`0.15`)

| Node Code & ID | Feat Name | Tier & Cost | Prereq | Mechanical Contract & Min-Max Trade-Off |
| :--- | :--- | :---: | :--- | :--- |
| `0.1` (`dynamic_engagement`) | **Dynamic Engagement** | Tier I (`1G`) | — | Grants brief invulnerability frames (`0.28s` `i-frames`) during Booster Dash (`[B]`) / `+2` Reactor Heat per dash. |
| `0.2` (`momentum_guard`) | **Momentum Guard** | Tier I (`1G`) | — | Grants `-15%` stagger/hit-inertia resistance during and `1.0s` after Booster Dash (`[B]`) / `-10%` directional turn rate during boost. |
| `0.3` (`radiant_dash`) | **Radiant Dash** | Tier I (`1G`) | — | Booster Dash with a Mana Reactor leaves a hard-light wake (`+12` Shield buffer) and blinds adjacent enemies (`1.0s`) / `+4` Reactor Heat per dash. |
| `0.4` (`shadow_step`) | **Shadow Step** | Tier I (`1G`) | — | **Explicit Stealth Trigger**: Booster Dash triggers optical concealment (`1.5s`) and `+15%` post-dash ambush precision / Breaks immediately on attack input. |
| `0.5` (`artillery_assist`) | **Artillery Assist** | Tier II (`1G`) | — *(Excl. w/ `0.6`)* | Toggleable stance on Tap `[B]`. Pulses micro-thrusters to counter recoil, cut ranged wind-up (`-15%`), and allow **`[B]+[X]` Ranged Overlap** / `-18%` max boost speed while active. |
| `0.6` (`shock_dampening`) | **Shock Dampening** | Tier II (`1G`) | — *(Excl. w/ `0.5`)* | Toggleable stance on Tap `[B]`. Thruster counter-fire cuts incoming hit inertia (`-35%`), pushes attackers back on `[Y]`, and allows **`[B]+[Y]` Block/Parry Overlap** / `+12%` guard/parry reactor heat. |
| `0.7` (`deft_advance`) | **Deft Advance** | Tier II (`1G`) | `0.1` **OR** `0.2` | Target-seeking forward dash (`μ > 0`) preserves directional charge mass into melee and allows **`[B]+[X]` Melee Overlap** / `-25%` backward dash distance while locked. |
| `0.8` (`backstep`) | **Backstep** | Tier II (`1G`) | `0.1` **OR** `0.4` *(Excl. w/ `0.10`)* | Replaces dash with a `50%` distance reverse hop when target-locked and allows **`[B]+[X]` Ranged Overlap** / Shorter `i-frames` (`0.14s`). |
| `0.9` (`wake_stabilizer`) | **Wake Stabilizer** | Tier III (`2G`) | `0.3` **OR** `0.5` | Dash regenerates Layer 1 Shields based on distance traveled while target-locked and eliminates post-dash drift / `-15%` dash distance. |
| `0.10` (`phase_step`) | **Phase Step** | Tier III (`2G`) | `0.1` **OR** `0.4` *(Excl. w/ `0.8`)* | Replaces dash with short-range blink passing through enemies and zeroing arrival momentum (`μ = 0`) / `+25%` dash cooldown. |
| `0.11` (`phase_traversal`) | **Phase Traversal** | Tier III (`2G`) | `0.10` | Blink passes through thin terrain cover and enemy projectiles; grants **Ranged/Caster `[B]+[X]` Overlap** on arrival / `+12%` blink reactor heat. |
| `0.12` (`dash_strike`) | **Dash Strike** | Tier III (`2G`) | `0.7` | `Deft Advance` automatically executes a `50%` range, `50%` damage lunging melee strike at dash end (`[B]+[X]` Melee Overlap) / `+18%` dash reactor heat. |
| `0.13` (`guardians_dash`) | **Guardian's Dash** | Tier III (`2G`) | `0.6` **AND** `0.9` | Forward boost (`μ > 0`) projects a directional shock-cone granting `+25` Shield and staggering minor enemies on contact (`[B]+[Y]` Guard Overlap) / `+20%` boost heat drain. |
| `0.14` (`siege_outrigger`) | **Siege Outrigger** | Tier III (`2G`) | `0.5` | Remaining stationary (`μ = 0` for `0.75s`) in `Artillery Assist` deploys Siege Outriggers: eliminates recoil, prevents knockback, and improves ranged accuracy / `0.25s` movement delay on retraction. |
| `0.15` (`inertia_management`) | **Inertia Management / Slipstream Capstones** | Tier IV (`2G`) | `0.11` / `0.12` / `0.13` / `0.14` | Unlocks Tier IV Thruster Capstones (`Consecrated Slipstream` wake purge/DR, `Phase Echo` return blink within `1.5s`, `+35%` thruster mass in `Shock Dampening`; **never triggers stealth**) / `+25%` boost reactor heat. |

---

### 8.2 Tree 1: Frame Loading & Equipment Clearance (`Passive Structural Mods · 12 Nodes` · `1.0`–`4.2`)

*(Spine-Only Sub-Node Dependency: every `.1 Armor` and `.2 Weapons` clearance node depends strictly on its matching Frame Spine node `1.0 → 2.0 → 3.0 → 4.0`, never on earlier Armor/Weapon sub-nodes.)*

| Node Code & ID | Feat Name | Tier & Cost | Prereq (Spine-Only) | Mechanical Contract & Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- |
| `1.0` (`tree1_light_frame`) | **Light Frame** | Tier I (`1G`) | — | **`+12 WT`** Max Load Capacity; `+6%` base movement speed while in Light Load (`<= 45%`) / None (Root Load node). |
| `1.1` (`tree1_light_armor`) | **Light Armor** | Tier II (`1G`) | `1.0` only | `-20%` effective Light armor weight and `-15%` Shield Recharge Delay in full Light armor / `-5%` Armor `THR` on Heavy plates. |
| `1.2` (`tree1_light_weapons`) | **Light Weapons** | Tier II (`1G`) | `1.0` only | Optimizes Light Weapons (`<= 8 WT`): `+20%` handling & swap speed and `-15%` stamina/heat cost / No effect on weapons `> 8 WT`. |
| `2.0` (`tree1_medium_frame`) | **Medium Frame** | Tier II (`1G`) | `1.0` | **`+20 WT`** Max Load Capacity; `+10` Base Stability in Medium Load (`45%–75%`) / `-3%` peak sprint acceleration. |
| `2.1` (`tree1_medium_armor`) | **Medium Armor** | Tier III (`2G`) | `2.0` only | Clears Medium Armor & Shields (`0%` handling penalty): `+15%` poise & guard mitigation *(+10% Light WT efficiency)* / `+5%` shield recharge delay. |
| `2.2` (`tree1_medium_weapons`) | **Medium Weapons** | Tier III (`2G`) | `2.0` only | Clears Medium Weapons (`9–14 WT`, `0%` recoil/recovery penalty) and `+10%` sweetspot impulse *(+10% Light handling)* / `+4%` heat on Light weapons. |
| `3.0` (`tree1_heavy_frame`) | **Heavy Frame** | Tier III (`2G`) | `2.0` | **`+28 WT`** Max Load Capacity; halves Heavy Load (`75%–100%`) mobility/heat penalties (`+1` Load Step) / `-5%` base evade distance. |
| `3.1` (`tree1_heavy_armor`) | **Heavy Armor** | Tier IV (`2G`) | `3.0` only | Clears Heavy Armor & Tower/Pavise Shields: `-20%` stagger, `+4` THR, `+40` DUR *(retroactive `+8%/+4%` Medium/Light)* / `-8%` sprint turn rate. |
| `3.2` (`tree1_heavy_weapons`) | **Heavy Weapons** | Tier IV (`2G`) | `3.0` only | Clears Heavy Weapons (`15–18 WT`) & Dorsal Launchers: `+18%` Armor `DUR` shred *(retroactive `+8%/+4%` Medium/Light)* / `+10%` swap time to sidearms. |
| `4.0` (`tree1_superheavy_frame`) | **Super-Heavy Frame** | Tier IV (`2G`) | `3.0` | **`+36 WT`** Max Load Capacity; raises Overload ceiling to `115%` and grants `+25` Charge Mass (`+2` Load Steps) / Disables stealth concealment. |
| `4.1` (`tree1_superheavy_armor`) | **Super-Heavy Armor** *(Apex)* | Tier V (`3G`) | `4.0` only | **Apex (`Rule P-03`):** Clears Super-Heavy plating; `Unstoppable` poise during active attack frames while `<= 100%` load / `-10%` dash velocity. |
| `4.2` (`tree1_superheavy_weapons`) | **Super-Heavy Weapons** *(Apex)* | Tier V (`3G`) | `4.0` only | **Apex (`Rule P-03`):** Clears `2H` Siege Weapons (`>= 18 WT`) while walking (`μ > 0`) & unlocks Counterbalanced Grip / `+15%` heat on dual-heavy actions. |

---

### 8.3 Tree 2: Structural & Barrier Systems (`11 Nodes` · `2.0`–`2.V2`)

| Node Code & ID | Feat Name | Tier & Cost | Prereq | Mechanical Contract & Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- |
| `2.0` (`stabilizer_pulse`) | **Impact & Barrier Routing (Stabilizer Pulse)** | Tier I (`1G`) | — | `+12` Stability (`S`), `+15` Max Shield Capacity, `-20%` stagger recovery duration / None (Root Defense node). |
| `2.A1` (`attrition_guard`) | **Shock-Absorber Struts (Attrition Guard)** | Tier II (`1G`) | `2.0` | `-30%` Armor `DUR` dent loss from Kinetic/Impact hits; converts `15%` of blocked damage into Heat venting / `-5%` Shield Recharge Rate. |
| `2.A2` (`siege_ward`) | **Outrigger Ground-Locks (Siege Ward)** | Tier III (`2G`) | `2.A1` | While stationary (`μ = 0`), deploys magnetic ground-locks granting `+25%` Armor Rating and `+35` Knockback Resistance / `-15%` acceleration from rest. |
| `2.A3` (`selfless_sacrifice`) | **Sacrificial Plate Jettison (Selfless Sacrifice)** | Tier IV (`2G`) | `2.A2` | Intercepts lethal frame damage by blowing outer plates (`3.0s` total immunity, vents `50%` Heat, `60s` CD) / Sheds `25%` current Armor `DUR`. |
| `2.X1` (`unyielding_bulwark`) | **Hydraulic Brace-Lock (Unyielding Bulwark)** | Tier IV (`2G`) | `2.A2` **AND** `3.1` | Directional Guard (`[Y]`) in Heavy Armor grants `100%` frontal knockback immunity and reflects `35%` melee impact impulse / `+20%` guard heat drain. |
| `2.V1` (`unfaltering`) | **Unyielding Anchor (Unfaltering)** *(Apex)* | Tier V (`3G`) | `2.A3` **OR** `2.X1` | **Apex (`Rule P-03`):** Permanent Hyper-Armor during all melee and heavy ranged wind-ups while Armor `DUR > 0` / `-12%` dash distance; `+10%` repair cost. |
| `2.B1` (`radiant_ward_flare`) | **Frequency-Tuned Emitter (Radiant Ward Flare)** | Tier II (`1G`) | `2.0` | Heavy shield hit or shield break emits a blinding `3m` flash (`-35%` attacker accuracy for `3s`) / `+0.4s` shield recharge delay. |
| `2.B2` (`empowered_ward`) | **Capacitor Bypass Relay (Empowered Ward)** | Tier III (`2G`) | `2.B1` | `+35` Max Shield Capacity, `-25%` Shield Recharge Delay; Perfect Blocks restore `+18` Shield / `+8%` reactor heat from energy weapons. |
| `2.B3` (`barrier_network`) | **Projection Dome Coupler (Barrier Network)** | Tier IV (`2G`) | `2.B2` | While Shields `> 50%`, reduces incoming `Beam`/`Wave`/`Blast` damage by `25%` and blocks Armor bleed-through / `-10%` weapon swap speed. |
| `2.X2` (`overclocked_ward`) | **Thermal-to-Barrier Shunt (Overclocked Ward)** | Tier IV (`2G`) | `2.B2` **AND** `3.A2` | Venting Reactor Heat converts `60%` of vented heat into instant Layer 1 Overshield (up to `+50`) / Decays `5/sec` outside combat. |
| `2.V2` (`hardening_light`) | **Reactive Barrier Discharge (Hardening Light)** *(Apex)* | Tier V (`3G`) | `2.B3` **OR** `2.X2` | **Apex (`Rule P-03`):** Hits against active Shield reflect `40%` pre-mitigation damage as a piercing Light Wave and vent `6` Heat (`0.5s` ICD) / `+25%` shield rebuild delay on break. |

---

### 8.4 Tree 3: Reactor Thermal & Output Regulation (`11 Nodes` · `3.0`–`3.V2`)

| Node Code & ID | Feat Name | Tier & Cost | Prereq | Mechanical Contract & Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- |
| `3.0` (`radiant_overflow`) | **Thermal & Flux Manifold (Radiant Overflow)** | Tier I (`1G`) | — | `+15` Max Reactor Heat, `+10%` passive dissipation; skills triggered above `60%` Heat deal `+10%` bonus damage / None (Root Reactor node). |
| `3.A1` (`overclock_guard`) | **Emergency Louver Dump (Overclock Guard)** | Tier II (`1G`) | `3.0` | Crossing `85%` Heat auto-vents `25` Heat and grants `+30%` Damage Reduction for `2.5s` (`18s` CD) / Emits a thermal flare (breaks stealth). |
| `3.A2` (`reactive_overload`) | **Arc-Flash Feedback Bus (Reactive Overload)** | Tier III (`2G`) | `3.A1` | Taking melee damage or crossing `70%` Heat emits a `3.5m` Blast/Burn shockwave and vents `14` Heat / `-8%` Shield Capacity. |
| `3.A3` (`overclock_barrage`) | **Over-Torque Drive Relay (Overclock Barrage)** | Tier IV (`2G`) | `3.A2` | Between `50%–90%` Heat, grants `+22%` Attack Tempo, `+25%` Reload Speed, and `+18%` weapon damage / `+15%` heat generation. |
| `3.X1` (`overcharge`) | **Capacitor-Thermal Feedback (Overcharge)** | Tier IV (`2G`) | `3.A2` **AND** `3.B2` | Charged Attacks and Action 5 Finishers draw from Reactor Heat buffer for `+35%` BCU and `+40%` Armor `THR` pierce / Self-inflicts `+12` Heat. |
| `3.V1` (`core_overclock`) | **Controlled Meltdown Core (Core Overclock)** *(Apex)* | Tier V (`3G`) | `3.A3` **OR** `3.X1` | **Apex (`Rule P-03`):** Reaching `100%` Heat triggers `5.0s` Over-Drive (resets cooldowns, `+30%` BCU, `0` heat cost) then full vent (`45s` CD) / Drains `15%` Shield when Over-Drive ends. |
| `3.B1` (`energy_redistribution`) | **Surplus Flux Condenser (Energy Redistribution)** | Tier II (`1G`) | `3.0` | `-12%` skill cooldowns and refunds `6` Reactor Heat on enemy stagger or elimination / `-5%` peak single-hit burst damage. |
| `3.B2` (`convergence_field`) | **Conduit Grounding Field (Convergence Field)** | Tier III (`2G`) | `3.B1` | Action 3 or Action 5 deploys a `4m` grounding ring for `5s` (`+25%` Heat Dissipation, `+15%` Energy/Caster damage inside) / Stationary ring. |
| `3.B3` (`font_of_power`) | **Harmonic Resonance Link (Font of Power)** | Tier IV (`2G`) | `3.B2` | Below `50%` Heat, grants `+20%` Cooldown Recovery and restores `+4` Shield on hit / Deactivates above `50%` Heat. |
| `3.X2` (`martyrs_resolve`) | **Sacrificial Core Routing (Martyr's Resolve)** | Tier IV (`2G`) | `3.B2` **AND** `2.B2` | Taking Armor or Frame damage vents `20` Heat and grants `+30%` Shield & Armor Repair efficiency for `6s` / `+5%` incoming kinetic impulse. |
| `3.V2` (`infinite_wellspring`) | **Infinite Wellspring Manifold (Infinite Wellspring)** *(Apex)* | Tier V (`3G`) | `3.B3` **OR** `3.X2` | **Apex (`Rule P-03`):** Vents `8` Heat/s passively, restores `+6` Shield/s in combat, and cuts Caster/Support heat costs by `35%` / Caps Kinetic crit multiplier at `1.75×`. |

---

### 8.5 Tree 4: Optics, Telemetry & Signature Masking (`11 Nodes` · `4.0`–`4.V2`)

> [!IMPORTANT]
> **Explicit Stealth Trigger Policy (`Rule P-12`)**: Optical camouflage (Stealth) is **never** triggered accidentally by basic movement, standing still without a stealth feat, or universal inertia feats (`0.15 Inertia Management`). Stealth only activates from:
> 1. **`VX Smoke Dispersal System`** (`utility_phantom_shroud`, `Action 6`),
> 2. **`0.4 Shadow Step`** (`1.5s` dash-triggered cloak),
> 3. **`4.V1 Angel of Death`** (`3.5s` kill/stagger-break re-cloak), or
> 4. **`MD-6.5C Quantum Assassin`** (`2.0s` phase-blink ambush cloak),
> while **`4.X1 Shadow Sanctuary`** only *extends* an already active stealth window by `+2.0s` (up to `6.0s` cap) on dash.

| Node Code & ID | Feat Name | Tier & Cost | Prereq | Mechanical Contract & Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- |
| `4.0` (`surgical_precision`) | **Multispectral Sensor Bus (Surgical Precision)** | Tier I (`1G`) | — | `+1.5m` Optics & Light Radius, `+15%` Lock Acquisition Speed, `+12%` Weak-Point / Armor Seam precision / None (Root Optics node). |
| `4.A1` (`phantom_strike`) | **Low-Emission Baffle Shroud (Phantom Strike)** | Tier II (`1G`) | `4.0` | `-25%` passive detection radius; Stealth or unaware-cone strikes ignore `30%` of Armor `THR` / `-10%` frontal guard stability. |
| `4.A2` (`healing_shadow`) | **Suppressor Firing Gate (Healing Shadow)** | Tier III (`2G`) | `4.A1` | While concealed, restores `+12` Shield/s and `+4` Armor `DUR/s`; non-lethal attacks impose a reduced `0.35s` Revealed window / `-8%` projectile velocity. |
| `4.A3` (`shadow_siphon`) | **Scavenger Flux Siphon (Shadow Siphon)** | Tier IV (`2G`) | `4.A2` | Critical, flank, and stealth hits siphon `20%` of damage dealt as instant Shield & Armor restoration and vent `8` Heat / Cannot receive external support barrier links. |
| `4.X1` (`shadow_sanctuary`) | **Ghost-Step Thruster Link (Shadow Sanctuary)** | Tier III (`2G`) | `4.A1` **AND** `0.4` | Dashing while already concealed extends stealth by `+2.0s` (up to `6.0s` cap) and cleanses tracking locks and slow debuffs / `+3` Heat per extended dash. |
| `4.V1` (`angel_of_death`) | **Reaper's Shroud Protocol (Angel of Death)** *(Apex)* | Tier V (`3G`) | `4.A3` **OR** `4.X1` | **Apex (`Rule P-03` · Explicit Stealth Trigger):** Eliminating or staggering an enemy re-cloaks for `3.5s`, restores `35` Shield & `20` Armor `DUR`, and grants `+40%` BCU on next strike / `-15%` base Max Armor `DUR`. |
| `4.B1` (`phase_beam`) | **Phase-Tuned Bore Emitter (Phase Beam)** | Tier II (`1G`) | `4.0` | Ranged and Caster projectiles bypass `25%` of Layer 1 Shields and pierce thin cover without velocity loss / `+10%` projectile heat cost. |
| `4.B2` (`void_strike`) | **Refractive Afterimage Decoy (Void Strike)** | Tier III (`2G`) | `4.B1` | Dashing or triggering Action 5 projects a `2.5s` holographic decoy that draws fire and explodes for Wave damage when struck / `+15%` Action 5 cooldown. |
| `4.X2` (`arcane_mastery`) | **Dimensional Sight-Line (Arcane Mastery)** | Tier III (`2G`) | `4.B1` **AND** `0.10` | For `2.5s` after `0.10 Phase Step` blink arrival, ranged & caster attacks gain `+25%` BCU, zero recoil, and `100%` homing lock tracking / Requires blink arrival. |
| `4.B3` (`spectral_volley`) | **Spectral Volley Splitter (Spectral Volley)** | Tier IV (`2G`) | `4.B2` | Every 3rd ranged or caster attack splits into `2` additional phase-locked echo projectiles dealing `35%` BCU each / `-10%` primary projectile impulse. |
| `4.V2` (`arcane_annihilation`) | **Void-Piercing Ballistics (Arcane Annihilation)** *(Apex)* | Tier V (`3G`) | `4.B3` **OR** `4.X2` | **Apex (`Rule P-03`):** Stationary (`μ = 0`) charged/channeled ranged attacks pierce all targets in line, ignore `50%` Shield & `50%` Armor `THR`, and deal `+45%` BCU / Immobilizes during release; `+15` Heat. |

---

### 8.6 Tree 5: Hardpoint Bus & Fire-Control (`11 Nodes` · `5.0`–`5.V2`)

| Node Code & ID | Feat Name | Tier & Cost | Prereq | Mechanical Contract & Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- |
| `5.0` (`anchored_focus`) | **Hardpoint Bus Controller (Anchored Focus)** | Tier I (`1G`) | — | `+15%` Weapon Swap Speed, `-15%` Ranged Recoil & Spread, and synchronizes ammo/heat telemetry across Main, Side, and Dorsal slots / None (Root Fire-Control node). |
| `5.A1` (`sidearm_twin_link`) | **Off-Hand Parallel Relay (Sidearm Twin-Link)** | Tier II (`1G`) | `5.0` | **Unpaired Dual-Wield (`Slot 1` + different `1H` hand weapon in `Slot 2`):** Main Hand attacks auto-queue a synchronized off-hand assist strike at `40%` BCU (`2.5s` ICD) / `+4` Heat per assist. |
| `5.A2` (`main_weapon_twin_link`) | **Main-Mount Twin-Link Bus (Main Weapon Twin-Link)** | Tier III (`2G`) | `5.A1` | **Paired Dual-Wield (matching `functionalType` in `Slot 1 + Slot 2`, or canonical Twin Legendaries):** Parallel volley (`+22%` combined BCU) & shared reload/vent cycles / `-12%` single-weapon accuracy `> 12m`. |
| `5.A3` (`radiant_barrage`) | **Dorsal Salvo Trigger Bus (Radiant Barrage)** | Tier IV (`2G`) | `5.A2` | Dorsal Auxiliary Launchers (`Slot 3`) fire a concurrent micro-salvo during Main Hand Action 5 without `[L]` Hold swap (`10s` CD) / `+10` Heat per dorsal salvo. |
| `5.X1` (`salvo_link`) | **Heavy Actuator Synchronizer (Salvo Link)** | Tier IV (`2G`) | `5.A2` **AND** `3.2` | High-impulse strikes (`Δv_eff >= 72`) trigger a synchronized Dorsal/Off-Hand shock detonation (`+30%` Blast BCU) / `+15%` reload duration. |
| `5.V1` (`avalanche_surge`) | **Full-Alpha Salvo Bus (Avalanche Surge)** *(Apex)* | Tier V (`3G`) | `5.A3` **OR** `5.X1` | **Apex (`Rule P-03`):** Action 5 links `Slot 1`, `Slot 2`, and `Slot 3` into an alpha-strike barrage (`+40%` volley BCU, `+50%` Stagger, `20s` CD) / `+28` Reactor Heat. |
| `5.B1` (`suppression_link`) | **Stationary Gimbal Lock (Suppression Link)** | Tier II (`1G`) | `5.0` | Ranged hits inflict `Suppression` (`-20%` target move & turn speed for `2.5s`); `+15%` accuracy vs. suppressed targets / `-5%` fire rate while sprinting. |
| `5.B2` (`suppression_chainfire`) | **Suppression Lock-On Tracker (Suppression Chainfire)** | Tier III (`2G`) | `5.B1` | Consecutive hits on a Suppressed target stack up to `+25%` Armor `DUR` shred and `-30%` reload time / Resets on target switch. |
| `5.X2` (`guardians_interference`) | **Interference Chaff Emitter (Guardian's Interference)** | Tier III (`2G`) | `5.B1` **AND** `4.0` | Projects a `6m` ECM chaff field scrambling homing projectiles and cutting enemy ranged accuracy by `30%` / `-10%` own lock range beyond `16m`. |
| `5.B3` (`multi_lock_array`) | **Multi-Target Painting Array (Multi-Lock Array)** | Tier IV (`2G`) | `5.B2` | Bows, Casters, and Dorsal Ordnance paint up to `4` targets simultaneously, distributing salvo projectiles / `+0.2s` lock painting wind-up. |
| `5.V2` (`lightstorm_barrage`) | **Judgment Convergence Array (Lightstorm Barrage)** *(Apex)* | Tier V (`3G`) | `5.B3` **OR** `5.X2` | **Apex (`Rule P-03`):** Multi-target salvos call converging arclight sub-munitions (AoE Wave, heavy Suppression, `+15` Shield per target hit) / `+20%` ammo/flux cost. |

---

### 8.7 Domain I: Foundational Martial Disciplines (`25 Nodes` · `MD-1.1`–`MD-6.5C` & `MD-2.4` Gyro-Torque)

Domain I replaces legacy Bucket A (`M-01..M-15`) with a progressive **5-Tier Martial Spine** across 6 Pillars (`Tier I 1G → Tier II 1G → Tier III 2G → Tier IV 2G → Tier V 3G`). Every node enforces **zero weight or load-bracket restrictions (`Rule P-09`)**, and the **Tier III Expert nodes** serve as the canonical prerequisites for Domain II Historical Martial Codices (`S-01..S-18`).

| Pillar | Nodes (`Tier / Cost`) | Key Mechanics & Trade-Offs |
| :--- | :--- | :--- |
| **P1: Shield & Guard (`2`)** | `MD-1.1 Vanguard Guard & Footing` (`I/1G`) → `MD-1.2 Shield Bash & Deflection` (`II/1G`) | `+12` Stability (`S`) & `+10%` guarded glide speed → Action 3 *Shield Charge* (`+25%` Impact `J`, `1.2s` stun), `+0.05s` Timed Parry window & manual `Mode A/B` toggle. |
| **P2: Thrust & Reach (`4`)** | `MD-2.1 Measured Reach & Sweetspot` (`I/1G`) → `MD-2.2 Half-Shaft & Line-Anchor` (`II/1G`) → `MD-2.3 Versatile Grip & Counter-Bind` (`III/2G` · `MD-2.2 & MD-3.2`), **`MD-2.4 Single-Arm Gyro-Torque Mastery`** (`III/2G` · `MD-2.2 | MD-3.2`) | `+15%` sweetspot spacing → `+5` Armor `THR` pierce & `+25%` anti-charge impulse → instant `1H↔2H` combo bind → **`MD-2.4` unlocks 1H Grip (`slot1`) on 15 torque-limited 2H melee types** (`Lance`, `Pike`, `Boar`/`Broad Spear`, `Partisan`, `Spetum`, `Zweihander`, `Flamberge`, `Executioner Sword`, `Odachi`, `Dadao`, `Falx`, `Mallet`, `Labrys`, `Battle Axe`; strictly excludes all Bows & `Balmung`) at **`+12%` Windup/Recovery (`1.12×`) & `-15%` Melee Impulse (`0.85×`)**. |
| **P3: Edge & Cleave (`3`)** | `MD-3.1 Edge Alignment & Follow-Through` (`I/1G`) → `MD-3.2 Pommel, Hook & Heavy Arc` (`II/1G`) → `MD-3.3 Guard-Hook & Drawn-Edge Mastery` (`III/2G`) | `-10%` melee combo recovery & `+12%` Armor `DUR` shred → point-blank `0.8s` guard daze & `+20%` finisher Impulse → `-25%` enemy guard stability & `+20%` drawn 2H step-lunge. |
| **P4: Paired & Off-Hand (`4`)** | `MD-4.1 Ambidextrous Balance & Cadence` (`I/1G` · *Paired or Unpaired*), `MD-4.2 Sidearm Twin-Link` (`II/1G` · *Paired or Unpaired*), `MD-4.3 Shield-Wall & Line Sync` (`III/2G` · `MD-1.2 & (MD-2.2|MD-3.2)` · *Shield*), `MD-4.4 Hybrid Steel & Salvo Sync` (`III/2G` · `MD-4.2 & (MD-3.2|MD-5.2)` · *Unpaired*) | Dual-wield feats enforce explicit **Rule P-09** modes (hand weapons only; shields & dorsal launchers excluded): **Paired** (`5.A2`, `S-19`), **Unpaired** (`5.A1`, `MD-4.4`), or **Both** (`MD-4.1`, `MD-4.2`, `S-09`). `MD-4.3` enables **Guarded Strikes (`50%` frontal physical guard during attack frames)**. |
| **P5: Draw & Salvo (`5`)** | `MD-5.1 Sightline & Nock Discipline` (`I/1G`) → `MD-5.2 Cantabrian Glide & Rapid Cycle` (`II/1G`) → `MD-5.3 Heavy Draw & Trajectory` (`III/2G`), `MD-5.4 Cyclic Feed & Salvo Sync` (`III/2G` · `MD-5.2 & (MD-4.2|MD-5.1)`), `MD-5.5 Channeling & Fulcrum Reach` (`III/2G` · `MD-5.2 & MD-2.1`) | `+15%` ranged sweetspot & `-20%` recoil → `-50%` moving draw penalty & `+15%` reload speed → `+5` Armor `THR` pierce & non-blocking `A4` / `-0.5s` carrier CD on ranged hit / `+20%` sustained beam/wave width. |
| **P6: Arcane-Martial (`7`)** | `MD-6.3A Radiant Cleave` (`III/2G`), `MD-6.3B Radiant Barrage` (`III/2G`) → `MD-6.4A Cleave Counter & Suppression` (`IV/2G`), `MD-6.4B Judgment Battery` (`IV/2G`) → **`MD-6.5A Salvo Link` (`V/3G`)**, **`MD-6.5B Lightstorm Convergence` (`V/3G`)**, **`MD-6.5C Quantum Assassin` (`V/3G`)** | Crescent melee waves & melee-empowered salvos → free parry counter-cleave waves & `-0.5s` dorsal cooldown recharge on melee hits → **3 Tier V Apex Capstones** (`Rule P-03` Max 2; `MD-6.5C` is an **Explicit Stealth Trigger** granting `2.0s` cloak on kill). |

---

### 8.8 Domain II: Historical Martial Codices (`18 Specialist IV → Grandmaster V Pairs` + `S-19` / `S-19B`) & Campaign Reward Feat

All **18 Historical Martial Codices** progress in two tiers: a **Tier IV Specialist Codex (`S-01..S-18`, `2G`, gated by a Tier III Expert `MD-*` node)** that overrides `Action 2`, `Action 4`, and `Action 5`, followed by its paired **Tier V Grandmaster Capstone (`G-01..G-18`, `3G`, counts toward `Rule P-03` Max 2 Tier V Apex cap)**. Under **`Rule P-11`**, socketing a different Specialist Codex automatically unsockets and refunds `100%` of gems for both the old `S-XX` and its paired `G-XX`. Pure Bows and Casters (`S-13..S-17`) remain non-blocking on `Action 4` (`isBlock: false`).

| Pair | Tier IV Specialist (`2G` · Tier III Prereq) | Tier V Grandmaster Capstone (`3G` · `Rule P-03`) | Specialist `A2 / A4 / A5` Overrides & Grandmaster Elevation |
| :---: | :--- | :--- | :--- |
| **`01`** | `S-01` **Sword & Buckler Specialist** (`MD-4.3`) | `G-01` **I.33 Walpurgis Grandmaster** | *Over-Bind Thrust* · *I.33 First-Ward Bind* · *Walpurgis Riposte* → `A4` parry grants `+25%` thrust tempo & `100%` guard-piercing `A5`. |
| **`02`** | `S-02` **Spear & Buckler Specialist** (`MD-4.3`) | `G-02` **Viper Fang Grandmaster** | *Darting Viper Lunge* · *Buckler Rim-Deflect* · *Coiling Adder Sweep* → `A4` rim-deflect resets `A2` & turns `A5` into `360°` disarming wave. |
| **`03`** | `S-03` **Boarder Specialist** (`MD-4.4`) | `G-03` **Deck-Stormer Grandmaster** | *Cutlass Hook & Discharge* · *Basket-Hilt Guard* · *Broadside Volley* → `A2` vents `-10` Heat & doubles `A5` Gunwale Salvo spread. |
| **`04`** | `S-04` **Knightly Bastard Specialist** (`MD-2.3` / `MD-4.3`) | `G-04` **Armizare Master of Defense** | *Posta di Donna Cut* · *Half-Sword Ricasso Bind* · *Mordhau Execution* → `A4` master-parry chains free `A2` daze & radiant `A5` Zornhau. |
| **`05`** | `S-05` **Hoplite Phalanx Specialist** (`MD-4.3`) | `G-05` **Phalangite Lockstep Grandmaster** | *Dory Phalanx Thrust* · *Othismos Shield-Wall* (`Strict Mode A`) · *Sarissa Impale* → `A4` block resets `A5` & empowers `A2` `1.35×` shockwave. |
| **`06`** | `S-06` **Legionary Specialist** (`MD-4.3`) | `G-06` **Triarii Testudo Grandmaster** | *Scutum Boss Slam* · *Testudo Wall* (`Strict Mode A`) · *Triarii Pilum Volley* → `A4` Testudo deflects projectiles & `+15%` `A5` armor shred. |
| **`07`** | `S-07` **Viking Raider Specialist** (`MD-4.3`) | `G-07` **Skjaldborg Shield-Splitter** | *Bearded Axe Rim-Hook* · *Iron-Boss Bind* · *Huscarl Skull-Cleaver* → `A2` hook strips `-40%` Armor `DUR` & resets `A5` Split. |
| **`08`** | `S-08` **Shield-Breaker / Kaad Specialist** (`MD-3.3`) | `G-08` **Thracian Rim-Shatterer** | *Sok Ti Elbow Clinch* · *Iron-Bind Clinch* (`Priority 2`) · *Flying Knee Breaker* → `A2` bypasses guard & primes `A5` `1.4s` guard-break stun. |
| **`09`** | `S-09` **Daisho Specialist** (`MD-4.4`) | `G-09` **Two-Heavens Grandmaster** | *Twin-Stream Scissor Cut* · *Juji-Dome Parry* (`Strict Mode B`) · *Iai Flowing Flash* → `A4` reflects projectiles & doubles `A5` hits. |
| **`10`** | `S-10` **Odachi Specialist** (`MD-3.3`) | `G-10` **Tsubame Gaeshi Grandmaster** | *Kesagiri Draw-Cut* · *Mune-Uchi Deflection* · *Tsubame-Gaeshi Reversal* → `A4` vents `-14` Heat & turns `A5` into 3-arc vacuum slash. |
| **`11`** | `S-11` **Zweihander Specialist** (`MD-2.3`) | `G-11` **Doppelsöldner Vortex Grandmaster** | *Mordhau Point Thrust* · *Parierhaken Deflection* · *Gassenhauer Cyclone* → `A4` whirling guard deflects while moving & grants `A5` hyper-armor. |
| **`12`** | `S-12` **Cataphract & Phalanx Specialist** (`MD-2.4` / `MD-4.3`) | `G-12` **Clibanarii Cataphract Grandmaster** | *Bec-de-Corbin Spike* · *Reinforced Counter-Brace* · *Seismic Anvil Shatter* → Max charge `μ` `A2` & `A5` pierce lines & trigger knockdowns. |
| **`13`** | `S-13` **Yeoman Longbow Specialist** (`MD-5.3`) | `G-13` **Agincourt Storm-Bow Grandmaster** | *Kai Bodkin Release* · *Yugaeri Backstep* (`Non-Blocking`) · *Heki-Ryu Sky Volley* → `A4` plants `-40%` slow stake-field & charges `A5` `1.35×`. |
| **`14`** | `S-14` **Mounted Archer Specialist** (`MD-5.3`) | `G-14` **Parthian Whirlwind Grandmaster** | *Cantabrian Fan* · *Parthian Snap-Vault* (`Non-Blocking`) · *Steppe Whirlwind Volley* → `A4` resets `[B]` dash & adds homing `A5` arrows. |
| **`15`** | `S-15` **Repeating Arbalest Specialist** (`MD-5.4`) | `G-15` **Zhuge Repeater Grandmaster** | *Post-Dash Twin Shot* · *Pinning Crank-Shot* (`Non-Blocking`) · *Hopper-Dump Burst* → `A4` reloads `+50%` mag & links carriers into `A5`. |
| **`16`** | `S-16` **Archmage Staff Specialist** (`MD-5.5`) | `G-16` **Astral Convergence Grandmaster** | *Focal-Beam Lance* · *Harmonic Shock-Wave* (`Non-Blocking`) · *Singularity Purge* → `A4` repulsion vents `-16` Heat & `A5` pulls foes (`54px`). |
| **`17`** | `S-17` **Siege Battery Specialist** (`MD-5.4`) | `G-17` **Sovereign Bombardier Grandmaster** | *Cranequin Siege Bolt* · *Flechette Blast* (`Non-Blocking`) · *Dorsal Salvo Barrage* → `A4` applies `+25%` Optic Paint & links carriers for `A5`. |
| **`18`** | `S-18` **Scepter & Spellblade Specialist** (`MD-4.4`) | `G-18` **Hierophant Conduit Grandmaster** | *Consecrated Smite* · *Sanctuary Ward* · *Benediction Shockwave* → `A4` deflection restores `+20` Shield & empowers `A5` with a `48px` wave. |
| **`S-19`** | **Masamune & Muramasa Twin-Soul** (`Intrinsic 0G`) | *(Bespoke Dual-Relic Override)* | Paired `Yawarakai-Te` + `Juuchi Yosamu`: *Twin-Soul Cross-Draw* · *Serene-Fury Deflection* · *Twin Tempest* (`2×` strike execution & `20%` DR). |
| **`S-19B`** | **Balmung Over-Drive Codex** (`Intrinsic 0G`) | *(Bespoke Relic Override)* | Equipped `PNSY Balmung Greatsword` (Strict `2H`, excluded from `MD-2.4`): *Plasma Over-Drive Arc* · *Gram Auto-Counter* (`Priority 1`) · *Fafnir-Slayer Extinction Wave*. |

---

### 8.9 Emergent Historical Meta-Classes (`13 Archetypes`)

Without locking any pilot into a permanent class, the Satchel `STATUS` and `FEATS` tabs automatically recognize **13 Emergent Historical Meta-Classes** from your socketed System Trees (`0–5`), Foundational Martial Disciplines (`MD-1.1..MD-6.5C`), and active Historical Martial Codex (`S-01..S-19B` / `G-01..G-18`):

| Historical Class Title | Umbrella Synthesis | Defining Codex / Feat Combination (`v2.2.0` Codes) | Historical & Mechanical Fantasy |
| :--- | :--- | :--- | :--- |
| **Knight** | `Fighter` (`Warrior` + `Guardian`) | `S-04 Knightly Bastard` / `S-01 Sword & Buckler` + `MD-1.2`, `MD-2.3`, `MD-4.3`, `MD-6.4A` + `2.X1 Unyielding Bulwark` | Chivalric Armizare frontline duelist combining directional shield guard, half-sword plate thrusts, and parry ripostes. |
| **Paladin / Hospitaller** | `Fighter` + `Scholar` (`Guardian` + `Cleric`) | `S-18 Scepter & Spellblade` + `MD-6.3A Radiant Cleave`, `MD-6.4B Judgment Battery` + `2.B3 Barrier Network`, `3.B2 Convergence Field`, `3.X2 Martyr's Resolve` | Sanctified frontline hospitaller who anchors the battle line with consecrated barriers, radiant cleaves, and martyrdom absorption. |
| **Hoplite / Phalangite** | `Fighter` (`Guardian` + `Warrior`) | `S-05 Hoplite Phalanx`, `S-02 Spear & Buckler`, or `S-06 Legionary` + `MD-1.1`, `MD-2.2`, `MD-4.3` + `2.A2 Siege Ward`, `2.V1 Unfaltering` | Shield-wall phalangite locking down approach corridors with over-rim sarissa reach and anchored stability. |
| **Cataphract** | `Fighter` + `Rogue` (`Guardian` + `Marauder`) | `S-12 Cataphract & Phalanx` / `S-06 Legionary` + `MD-1.2 Shield Bash`, `MD-2.4 Gyro-Torque` + `0.6 Shock Dampening`, `0.15 Inertia Management` | Heavy shock-lancer converting full chassis mass and booster velocity into high-impulse couched overruns. |
| **Landsknecht / Berserker** | `Rogue` + `Fighter` (`Marauder` + `Warrior`) | `S-11 Zweihander` + `MD-3.2 Pommel & Hook Arc`, `MD-6.3A Radiant Cleave` + `0.12 Dash Strike`, `3.A2 Reactive Overload`, `3.A3 Overclock Barrage` | *Doppelsöldner* shock-trooper wielding two-handed great blades and axes through volatile reactor overclocks. |
| **Varangian / Huscarl** | `Rogue` + `Fighter` (`Marauder` + `Guardian`) | `S-07 Viking Raider` / `S-08 Shield-Breaker` + `MD-3.3 Guard-Hook`, `MD-4.3 Shield-Wall Sync`, `MD-6.4A Cleave Counter` + `2.A1 Attrition Guard` | Heavy axe-and-shield vanguard hooking enemy guards open to shred Layer 2 Armor durability while shrugging off counter-strikes. |
| **Samurai / Bushi** | `Fighter` + `Rogue` (`Warrior` + `Rogue`) | `S-09 Daisho`, `S-10 Odachi`, or `S-14 Mounted Archer` + `MD-4.2 Sidearm Twin-Link`, `MD-6.4A Cleave Counter` + `5.A1`, `5.A2`, `0.12 Dash Strike` | Versatile martial master blending *Niten Ichi-Ryu* paired blades, *Nodachi* draw-cuts, and mounted archery. |
| **Ninja / Shinobi** | `Rogue` + `Scholar` (`Rogue` + `Wizard`) | `S-09 Daisho` + `0.4 Shadow Step`, `0.10 Phase Step`, `0.11 Phase Traversal`, `4.A1 Phantom Strike`, `4.X1 Shadow Sanctuary`, `MD-6.5C Quantum Assassin` | Phase-shifting infiltrator chaining shadow-step ambushes, cover-piercing phase blinks, and Quantum Assassin executions. |
| **Parthian / Stradiot** | `Rogue` + `Fighter` (`Rogue` + `Warrior`) | `S-14 Mounted Archer`, `S-13 Yeoman Longbow`, or `S-15 Repeating Arbalest` + `MD-5.1..MD-5.3` + `0.8 Backstep`, `4.0 Surgical Precision` | High-mobility ranged skirmisher alternating between Cantabrian backstep volleys and heavy piercing precision draws. |
| **Witch-Hunter / Inquisitor** | `Rogue` + `Scholar` (`Rogue` + `Cleric`) | `S-03 Boarder` + `MD-4.4 Hybrid Steel & Salvo` + `0.4 Shadow Step`, `4.A2 Healing Shadow`, `4.A3 Shadow Siphon`, `4.V1 Angel of Death` | Self-sustaining shadow duelist and caster-hunter chaining explicit stealth cloaks, siphon recovery, and execution bursts. |
| **Warmage / Spellblade** | `Fighter` + `Scholar` (`Warrior` + `Wizard`) | `S-18 Scepter & Spellblade` + `MD-4.4 Hybrid Steel & Salvo`, `MD-6.3B Radiant Barrage` + `0.10 Phase Step`, `3.X1 Overcharge`, `4.X2 Arcane Mastery` | Hybrid blade-and-conduit tactician weaving close-quarters sword strikes into overcharged arclight beams and Radiant Barrages. |
| **Thaumaturge / Hermeticist** | `Scholar` (`Wizard` + `Cleric`) | `S-16 Archmage Staff` + `MD-5.5 Channeling Fulcrum` + `0.5 Artillery Assist`, `0.14 Siege Outrigger`, `3.B2 Convergence Field`, `3.V2 Infinite Wellspring` | Deep Scholar channeler mastering reactor overflow, barrier networks, and Arcane Annihilation convergence discharges. |
| **Bombardier / Janissary** | `Rogue` + `Fighter` (`Marauder` + `Warrior`) | `S-17 Siege Battery` / `S-15 Repeating Arbalest` + `MD-5.4 Cyclic Feed`, `MD-6.5A Salvo Link`, `MD-6.5B Lightstorm Convergence` + `5.B1..5.B3`, `5.V1 Avalanche Surge` | Combined-arms artillery officer saturating the battlefield with multi-lock dorsal racks, suppression chainfire, and Lightstorm Convergence. |

---

### 8.10 Belldor Enemy Equipment, Tactical AI, Active Feats & Direct Salvage Drops

Every Belldor enemy archetype and named boss carries a canonical **Equipment & Active Feat Loadout** (`BELLDOR_ENEMY_EQUIPMENT_LOADOUTS` in `database/enemies/belldor/enemyLoadouts.ts`, inspectable in the in-game `CODEX → BESTIARY` dossier) driven by the **Tactical Enemy AI Engine (`systems/enemyTacticalAI.ts`)**. Enemies read your live combat actions (blocking, parrying, charging, dashing, bow-drawing, stealth, broken shields, and recovery) and counter with faction-authentic, telegraphed weapon/feat maneuvers while obeying the exact same Class II Energy Shield `10.0s` no-damage standby rules (`systems/combat/energyShieldLogic.ts`), organized across Belldor's three adversary factions:

- **Novarin Orc Warbands (`Ichor` Family · High Layer 3 Frame HP):** Relentless high-impulse aggression (`Δv_eff`), guard-break slams against blocking players, dorsal siege barrages, scout suppression fans, and Warrior-screened retreat healing. Wear **Sets 13–15** (`forge_blueprint`) and drop their **Forge Armor Blueprints** (`bp_armor_novarin_outrider`, `bp_armor_novarin_keshig`, `bp_armor_novarin_tarkhan`) for crafting at the Cyclopean Master Crafter.
- **Camelot Knights & Grail Champions (`Mana` Family · High Layer 2 Armor):** High Stability (`S`), active directional physical shield walls (`Mode A` / `Mode B`), lance/shield charges, and Phase-2 boss escalations. Generic **Camelot Knights** (`camelot_knight`) patrol Border Town, Crypts, Spoke Capitals, and Aether Fog; named Grail Knights (**Sir Percival**, **Sir Tristan**, and **Sir Bors**) appear strictly as bosses in their authored Grail and Cathedral sanctums (`-1,2`, `1,2`, `2,-2`, `5,0`) with faster combat cadence, velocity-led aim, parry-bait counter-reads, and Phase-2 combo chains (`shield_charge → corona_pulse`, `counter_lunge → radiant_cleave`, `guard_break_slam → execution_lunge`). Grail Knights wear **Set 12: Camelot Knight Errant** (`forge_blueprint`) and drop **`bp_armor_camelot_knight`**.
- **Æther & Bog Creatures (`Ether` Family · High Layer 1 Shields):** Orbiting Class II Aux shield pools (`Mote`, `Disc`, `Corona`, `Rhom` under unified `10.0s` standby rules), Bog Crawler flank ambushes & rotary darts, the 3-tier Bog Wurm hierarchy (**Bog Wurm** wetland ambush mob, **Bog Wurm Queen** Reliquary/Crypt/Fog mini-boss, and **Bog Wurm Hivelord** deep-hive apex boss with `acid_barrage`, `abyssal_slam`, and `brood_call`), and the **Lady of the Lake**'s velocity-led `Arcane Blink-Burst → Arcane Lance` Phase-2 combos.

Defeating an enemy rolls drops directly from their equipped weapons, installed `LOOTED` weapon components (`wmod_*`), non-crafted hardware sub-systems, Forge Blueprints (`bp_armor_*` for Sets 12–15), and socketed gemstones:

| Enemy / Boss | Faction & Armor / Blueprint Drop | Equipped Weapons & Installed Components (`wmod_*`) | Active Codex & Key Combat Feats | Socketed Gems (`Drop Pool`) |
| :--- | :--- | :--- | :--- | :--- |
| **Bog Crawler** (`bog_crawler`) | **Æther/Bog** · Salvaged Mire Rig | `S-2 Turbine Khopesh`, `S-4 Whisper Wakizashi`, `N-20 Rotary Bandolier`, `Serrated Sawback`, `Forward-Canted Hilt`, `Rotary Indexing Feed` | `S-09 Daisho` · `Dynamic Engagement`, `Deft Advance`, `Light Frame`, `Guard-Hook & Drawn-Edge` | `Hematite`, `Spinel`, `Charoite` |
| **Bog Wurm** (`bog_wurm`) | **Æther/Bog (`Ether L1`)** · Set 3 *Shadowcraft Recon* | `Arc Caster`, `ARC Conductor`, `VX-10 Eclipse Disc`, `Concussive Pulse Barrel`, `Cyclic Capacitor`, `Wide Scatter Diffuser`, `Overclocked Coil` | `S-18 Scepter & Spellblade` · `Shadow Step`, `Surgical Precision`, `Healing Shadow`, `Phase Beam`, `Void Strike`, `Sidearm Twin-Link` | `Rubellite`, `Kyanite`, `Charoite`, `Moonstone` |
| **Bog Wurm Queen** (`bog_wurm_queen`) | **Æther/Bog (`Ether L1`)** · Set 3 *Shadowcraft Recon* (Mini-Boss) | `Arc Caster`, `ARC Conductor`, `VX-10 Eclipse Disc`, `Concussive Pulse Barrel`, `Cyclic Capacitor`, `Wide Scatter Diffuser`, `Overclocked Coil` | `S-18 Scepter & Spellblade` · `Shadow Step`, `Surgical Precision`, `Empowered Ward`, Phase-2 `Acid Barrage` & `Brood Call` | `Rubellite`, `Kyanite`, `Charoite`, `Moonstone` |
| **Bog Wurm Hivelord** (`bog_wurm_hivelord`) | **Æther/Bog (`Ether L1`)** · Set 4 *Arcanum Heavy Projector* (Apex Boss) | `WZ-800 Arclight Cannon`, `WZ-650 Prism Lance`, `VX-10 Eclipse Disc`, `Concussive Pulse Barrel`, `Cyclic Capacitor`, `Wide Scatter Diffuser`, `Overclocked Coil` | `S-18 Scepter & Spellblade` · `Empowered Ward`, `Unyielding Bulwark`, `Arcane Mastery`, `Spectral Volley`, Phase-2 `Abyssal Slam` & `Brood Call` | `Rubellite`, `Kyanite`, `Charoite`, `Moonstone`, `Demantoid` |
| **Novarin Orc Outrider / Scout** (`orc_scout`) | **Novarin Orc (`Ichor L3`)** · Set 13 → Drops **`bp_armor_novarin_outrider`** | `Kilij`, `M-300 Cantabrian Recurve`, `Yebira`, `Broadened Belly`, `Forward-Canted Hilt`, `Hollow Resonance Core`, `Sinew Cord`, `Dual-Feed Hopper`, `Counter-Balanced Frame` | `S-14 Mounted Archer` · `Dynamic Engagement`, `Suppression Chainfire`, `Suppression Link`, `Sightline & Nock`, `Cantabrian Glide`, `Heavy Draw & Trajectory` | `Hematite`, `Spinel`, `Carnelian`, `Charoite` |
| **Novarin Keshig War-Chief** (`orc_warrior`) | **Novarin Orc (`Ichor L3`)** · Set 14 → Drops **`bp_armor_novarin_keshig`** | `Battle Axe`, `S-2 Turbine Khopesh`, `Bandolier`, `Flanged Impact Crown`, `Steel Langets`, `Lead Ballast Cap`, `Concussive Shock-Charge` | `S-07 Viking Raider` · `Momentum Guard`, `Edge Alignment`, `Reactive Overload`, `Sidearm Twin-Link`, `Pommel & Hook Arc`, `Guard-Hook & Drawn-Edge` | `Hematite`, `Spinel`, `Carnelian` |
| **Novarin Iron Tarkhan / Chieftain Gorgath** (`bog_relic_boss_3`) | **Novarin Orc (`Ichor L3`)** · Set 15 → Drops **`bp_armor_novarin_tarkhan`** | `B-55 Skjaldborg Axe`, `M-350 Mauler`, `LN-1200 Avalanche`, `Shock-Absorbing Ash Haft`, `Wide Scatter Diffuser`, `Magnetic Recoil Stock`, `Blast-Dampened Housing` | `S-17 Siege Battery` · `Inertia Management`, `Overclock Guard`, `Overclock Barrage`, `Siege Ward`, `Main Weapon Twin-Link`, `Avalanche Surge` | `Hematite`, `Spinel`, `Carnelian`, `Titanite` |
| **Camelot Knight** (`camelot_knight`) | **Camelot (`Mana L2`)** · Set 2 *Dawnforge Guardian* | `Camelot Short Spear`, `Knightly Heater Shield`, `Plumbata`, `Narrow Bodkin`, `Iron-Shod Haft`, `Hardened Rim`, `Reactive Vent Lattice`, `AP Sabot Pack` | `S-05 Hoplite Phalanx` · `Vanguard Guard`, `Stabilizer Pulse`, `Radiant Ward Flare`, `Siege Ward`, `Unyielding Bulwark`, `Shield Bash`, `Shield-Wall Sync` | `Moonstone`, `Titanite`, `Demantoid` |
| **Sir Bedivere** (`bedivere_knight` · Boss Only `2×200` HP) | **Camelot (`Mana L2`)** · Two-Bar Echo (`1,-1` & 4-Tier `bedivere_instance`) | `HL-310 Sarissa Pike`, `Knightly Heater Shield` (*Hard Lv 25:* `TI-400 Aegis Scutum`), `TI-350 Radiant Corona`, `Iron-Shod Haft`, `Spiked Boss`, `Forearm Straps`, `Reactive Vent Lattice` | `S-12 Cataphract & Phalanx` + `G-12` · *Discover* (15 feats) / *Norm* (20 feats) / *Hard Lv 25* (25 feats, `2.V1 Unfaltering`, `3.A1–3.A3` Over-Torque Heat `+30%` DR, `MD-6.3A Radiant Cleave`) / *Hell* (`2×` Lv 20) · Phase 2 drops shield for `1.40×` 2H Pike | `Moonstone`, `Titanite`, `Demantoid`, `Spinel` |
| **Sir Percival** (`percival_knight` · Boss Only) | **Camelot (`Mana L2`)** · Set 12 → Drops **`bp_armor_camelot_knight`** | `HL-310 Sarissa Pike`, `TI-400 Aegis Scutum`, `TI-350 Radiant Corona`, `Boar-Stop Crossbar`, `Reactive Vent Lattice` | `S-12 Cataphract & Phalanx` · `Shield-Wall Sync`, `Shield Bash`, `Radiant Cleave`, `Cleave Counter`, `Half-Shaft Anchor`, `Unyielding Bulwark`, `Unfaltering` | `Moonstone`, `Titanite`, `Demantoid` |
| **Sir Tristan** (`tristan_knight` · Boss Only) | **Camelot (`Mana L2`)** · Set 12 → Drops **`bp_armor_camelot_knight`** | `HL-110 Dawnblade` (`Beam`), `TI-110 Aegis Buckler`, `Conduit-Vented Crossguard`, `Thermal-Vented Tang`, `Pivot Center-Grip Boss` | `S-04 Knightly Bastard` · *Dawnblade Duelist* (`Sidearm Twin-Link`, `Versatile Grip`, `Shield Bash`, `Radiant Cleave`, `Cleave Counter`, `Unfaltering`) | `Moonstone`, `Titanite`, `Demantoid` |
| **Sir Bors** (`bors_knight` · Boss Only) | **Camelot (`Mana L2`)** · Set 12 → Drops **`bp_armor_camelot_knight`** | `Bastard Sword`, `Aegis Pavise Tower Shield`, `CL-150 Ward Mote`, `Bodkin Tip`, `Parrying Lugs`, `Wheel Pommel`, `Hardened Rim`, `Reactive Vent Lattice` | `S-04 Knightly Bastard` · *Siege Bulwark* (`Vanguard Guard`, `Shield-Wall Sync`, `Shield Bash`, `Radiant Cleave`, `Cleave Counter`, `Unyielding Bulwark`, `Unfaltering`) | `Moonstone`, `Titanite`, `Demantoid` |
| **The Lady of the Lake** (`lady_of_the_lake`) | **Æther/Bog (`Ether L1`)** · Set 4 *Arcanum Heavy Projector* (+ `Scabbard of Avalon`) | `WZ-200 Manticore`, `CL-500 Absolution`, `Rhom`, `Telescoping Spring Haft`, `Finned Heat-Sink`, `Harmonic Prism Diffuser`, `Quick-Snap Capacitor`, `Thermal-Siphon Coil` | `S-16 Archmage Staff` · `Radiant Dash`, `Radiant Overflow`, `Anchored Focus`, `Arcane Mastery`, `Font of Power`, `Spectral Volley`, `Arcane Annihilation`, `Channeling & Fulcrum Reach` | `Rubellite`, `Kyanite`, `Charoite`, `Moonstone`, `Demantoid` |

*(Full sub-system details and reserved Inner Citadel Champions / Questing Beast reference specifications live in `src/cartridges/orion/docs/EQUIPMENT_AND_FEATS.md` §12.)*

[↑ Back to Master Index](#-master-index-table-of-contents)


