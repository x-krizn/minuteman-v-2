# Project Orion — Belldor Regional Atlas & Campaign Revision Plan

**Document Status**: Architectural Planning & Revision Spec (Standalone — Separate from `README (10).md`)  
**Target World**: `u00` ▸ `belldor` (*Belldor — The Arthurian Heartland*)  
**Scope**: Reconciles contradictory Arthurian map traditions into a cohesive `World → Region → Area → Map → Room` campaign progression anchored by **Albion** (the Heartland Castle-City), **four open satellite capitals**, **bespoke Knight Keep / Hold dungeons**, and a treacherous **Bog & Outskirts Environmental Storytelling Loop**.

---

## 1. Executive Summary & Design Goals

Arthurian legend preserves multiple contradictory locations for King Arthur's court—including Wessex/Cadbury, South Wales (*Caerleon-on-Usk*), Cornwall (*Tintagel*), Cumbria (*Carlisle/Carduel*), and the Northumbrian coast (*Bamburgh / Joyous Gard*). Rather than choosing a single tradition or creating geographic contradictions, Belldor reconciles all of them through **three spatial tiers**:

1. **The Outskirts (`Region 1` — Treacherous Bog, Resetting Mini-Dungeons & Town-Defense Loop)**:
   - **True Bog Navigation (`Dead Ends` & `Backward Loops`)**: Outside of revealed safe routes, the open Bog is intentionally disorienting—marsh trails frequently terminate in **corrosive dead ends** or **loop the player backward** into earlier sectors rather than forward, giving concrete value to **Poe's Æther Lantern**, **Border Town NPC directives**, and **Mini-Map reveals**.
   - **Progression Mini-Dungeons (`One-Way · Boss-Gated · Reset on Leave`)**: Every Bog sub-area that grants campaign progression uses a **one-way entrance** that seals behind the pilot, stays locked until its **Area Boss is defeated**, and **entirely resets** (enemies, boss HP, switches, and gates) if the player leaves for *any* reason before defeating the boss—**preserving only already-looted cache/chest states (`lootedCacheIds`)**.
   - **Act I (Initial Bog Crossing)**: Planetfall in the **Starting Clearing** (`SE` dry pad) → dry stone **East** to the **First Campfire** → **East of Campfire** into the **First Orc Party** mini-dungeon → **North** to **Bedivere's Corpse & Camp** (hidden cache containing the **Rusted Gate Key**) → **South Gate** into **Border Town**.
   - **Act II (Living Border Town & Orc Invasion Defense)**: A populated settlement of vendors, lore-givers, and guards governed by **Non-Combative Civilian Survival AI** (civilians never attack the player unless struck first, even during Grail-sickness tremors or Orc Raids). **Victory in the Border Town Defense** reveals on the player's **Local Mini-Map** the safe, least-water path around the Bog's northern perimeter to the **`NW` fence breach** of the **Flooded Cathedral Courtyard**.
   - **Act III (Town-Directed Bog Knight Hunt)**: Surviving Border Town NPCs direct the player back into **The Bog** to locate and clear the one-way **Knight Mini-Dungeons** stationed there, recovering their **Knight Relics**.
   - **Act IV (The `NW` Cathedral Breach & Secret Lady of the Lake Sanctum)**: Following the revealed northern route through the `NW` fence breach into the **Flooded Cathedral Courtyard** (past the `NE` Wurm Nest) leads to the **West Cathedral's Instanced Dungeon** and the optional secret **Lady of the Lake** sanctum—whose boss spawn dynamically checks the player's inventory for collected **Knight Relics** (scaling as more Knights are added to Camelot).
2. **Albion (`Region 2` — The Heartland Castle-City)**: The central walled citadel of Belldor. Its outer wards open immediately upon arrival, while its inner sanctum (**The High Keep of Pendragon**) is sealed behind **Four Sovereign Seals**.
3. **The Four Open Satellite Capitals & Knight Keeps (`Regions 3–6`)**: Four fortified gatehouses branch outward from Albion toward **Caer-Usk** (West), **Tintagael** (Southwest), **Carduel** (North), and **Joyous Gard** (East). All four branches are **open in any order**, and each routes the player through a contested capital into a unique **Knight Keep or Hold** dungeon whose guardian holds one of the Four Sovereign Seals.

---

## 2. Master Topology (`World → Region → Area`)

```
[STAGE 1: THE OUTSKIRTS — BOG MAZE, RESETTING MINI-DUNGEONS & TOWN DEFENSE]
  [NORTH: FLOODED CATHEDRAL COURTYARD]
   • Surrounded by impassable fence; ONLY entry is the NW Breach
   • NE Corner (Inside Fence): Wurm Nest
   • Least-water hazardous path from NW Breach ──► West Cathedral Door
   • West Cathedral ──► Instanced Dungeon (One-Way / Reset on Leave)
                        └──► SECRET: Lady of the Lake
                             (Not required for progression; spawn checks
                              inventory for dynamic count of Knight Relics)
        ▲
        │ (Path around Bog to NW Cathedral Entry revealed on Local Mini-Map
        │  upon VICTORY IN BORDER TOWN DEFENSE)
        │
  [STARTING CLEARING] (SE Dry Island; Corrosive Bog Water to North & West)
   ├──► EAST: First Campfire Waystation (first_campfire_found = true)
   │     └──► EAST OF CAMPFIRE: First Orc Party [Mini-Dungeon: One-Way/Boss-Gated]
   │           └──► NORTH OF ORCS: Bedivere's Corpse & Camp
   │                 └──► Hidden Cache: Rusted Gate Key, Signet Ring & List
   ├──► WEST & OUTER MIRE: Dead Ends, Backward Loops & One-Way Knight Mini-Dungeons
   └──► SOUTH: Border Town Gate (Unlocks with Rusted Gate Key)
              │
              ▼
  [BORDER TOWN — FIVE-GATE SEAMLESS SETTLEMENT (`4,0`, `40×30`, Lv 3–6)]
   • North Gate: Primary entrance from the Bog (`3,0`)
   • Northwest Gate: Connects to the Cathedral District (`5,0`), which bridges Bog North Courtyard (`2,2`) and South Graveyard (`4,2`)
   • West Gate: Leads to South Cathedral Courtyard Graveyard (`4,2`) & Walled Crypt Dungeon Entrance Vestibule
   • South Gate: Leads to the Southern Wilderness (`4,1`) & endless Æther Fog
   • East Gate: Leads to Albion Outer Wards (`6,0`)
   • Embedded Walled Buildings: The Forge, Garrison Armory, Quartermaster Market Hall & Travellers' Cloister
   • Civilian NPCs / Vendors: Non-combative survival AI (only fight if attacked first)
   • Guards / Militants: Active town defense against Orc Invasions
   • VICTORY IN BORDER TOWN DEFENSE ──► Reveals Northern Bog Path to Cathedral on Map
              │
              ▼
===========================================================================
[STAGE 2: ALBION — CENTRAL HEARTLAND CASTLE-CITY HUB]
===========================================================================
  M04 Albion Outer Wards (OPEN ON ARRIVAL)
       ├── The Causeway Gate (Entry & Campfire Waystation)
       ├── The Artisan Bailey (Cyclopean Forge & Merchants)
       ├── The Tournament Lists (Proving Grounds & Sparring)
       └── The Round Table Concourse (Belldor Colossal Waygate [Q])
       │
       ├──► [WEST SPOKE: CAER-USK] ─────────► The Chapel Perilous (Sir Pellinore)
       ├──► [SOUTHWEST SPOKE: TINTAGAEL] ───► Tower of the Red Launds (Sir Gareth)
       ├──► [NORTH SPOKE: CARDUEL] ─────────► The Green Chapel Hold (Sir Gawain)
       ├──► [EAST SPOKE: JOYOUS GARD] ──────► The Dolorous Tower (Sir Lancelot)
       │
       ▼ (Requires All 4 Sovereign Seals Broken)
  M09 Albion Inner Citadel (LOCKED UNTIL 4 SEALS BROKEN)
       ├── Castle of Maidens (Inner Sanctum Gate — Sir Galahad)
       └── The High Keep of Pendragon (Throne Sanctum — King Arthur)
```

---

## 3. Outskirts Topography, Bog Hazards & Mini-Dungeon Architecture

### 3.1 True Bog Disorientation (`Dead Ends` & `Backward Loops`)
* **Hostile Mire Terrain**: Outside of authored stone causeways, **The Bog** is designed to feel like an oppressive, shifting wetland where unguided wandering carries real risk:
  * **Corrosive Dead Ends**: Side trails through the mire frequently narrow into ruined cul-de-sacs surrounded by corrosive bog water (`~`) that strips Layer 2 Armor Durability (`DUR`), forcing pilots to manage repair flasks or backtrack carefully.
  * **Backward-Looping Trails**: Several unmarked marsh paths curve back into previously cleared rooms or drop the player back near the **Starting Clearing** rather than advancing forward—making **Border Town NPC landmarks**, **Poe's Æther Lantern**, and the **Border Town Victory Mini-Map reveal** essential navigational rewards.

### 3.2 Progression Mini-Dungeons (`One-Way · Boss-Gated · Full Reset on Leave`)
Every sub-area within The Bog that grants progression, key items, or Knight Relics is structured as a self-contained **Mini-Dungeon** governed by three strict engine rules:
1. **One-Way Entrance (`oneWayEntry = true`)**: Crossing the threshold into a progression mini-dungeon seals the entrance behind the player; retreat back through the entry door is blocked.
2. **Boss-Gated Ungating (`bossGatedExit = true`)**: The mini-dungeon's exit and progression gate remain sealed until the player **defeats that area's Boss**.
3. **Full Reset on Early Exit (`resetOnLeaveBeforeBoss = true`, `preserveLootedCaches = true`)**: If the player leaves the mini-dungeon for *any* reason before defeating its boss (retreat, death/respawn, or teleport), the **entire mini-dungeon resets**—respawning all enemies, resetting boss health, and re-locking switches and gates—**with the sole exception of already-looted cache/chest locations**, which remain empty so players never duplicate unique items or lose already-claimed salvage.

| Bog Mini-Dungeon | Entry & One-Way Lock | Gating Boss | Progression / Relic Unlock | Reset Behavior on Early Leave |
| :--- | :--- | :--- | :--- | :--- |
| **1. Eastern Orc Ravine & Bedivere's Hollow (`1,0` → `1,-1`)** | Walled vestibule east of the First Campfire (`0,0`); marsh drop-off seals retreat | **Orc War-Chief & Scout Pair** | Unlocks the northern ridge to **Bedivere's Corpse & Hidden Cache** (`rusted_gate_key`, `bedivere_ring`, `bedivere_numbered_list`) | Patrol resets to full strength; opened supply caches stay looted |
| **2. Sunken Reliquary (`-1,-2`)** | Walled vestibule gate north of the Poe Shrine (`0,-2`); slams shut on entry | **Reliquary Wurm / Bog Knight Warden** | Unseals exit + drops **Knight Relic / Tarnished Grail Chalice** (`bedivere_relic_chalice`) | Wurm/Knight and mire hazards reset completely; opened side caches stay looted |
| **3. Drowned Cloister Sanctum (`1,2`)** | Walled vestibule gate in the southern marsh (`0,2`); one-way portcullis | **Corrupted Chapel Warden / Bog Knight** | Unseals exit + drops **Knight Relic / Broken Spur of Camlann** (`bedivere_relic_spur`) | Warden, bells, and traps reset completely; opened side caches stay looted |
| **4. Mist-Fen Leviathan Basin (`2,-2`)** | Walled vestibule gate in the northern fen (`3,-2`); gate locks behind pilot | **Mire Chieftain Gorgath / Bog Knight** | Unseals exit + drops **Knight Relic / Vial of Avalon Dew** (`bedivere_relic_dew`) | Chieftain and guard waves reset completely; opened side caches stay looted |
| **5. West Cathedral Sub-Vault (`2,2` → `2,1`)** | **Walled West Cathedral Vestibule** inside the fenced courtyard (`2,2`); one-way sanctum descent | **Cathedral Guardian / Secret: Lady of the Lake** *(if relic threshold met)* | Unseals sanctum exit + awards **The Scabbard of Avalon** (when relic check passes) | Entire instanced dungeon resets if left before boss defeat; looted chests stay empty |

### 3.3 Starting Clearing & First-Campfire Chain (No Quest Markers)
* **Starting Clearing (`Drop-Pod`)**:
  * The pilot spawns on a dry ruins-brick pad in the southeastern corner of a large clearing dominated by corrosive bog water (`~`) to the **North** and **West**.
  * **East Exit**: An unbroken causeway of dry stone leads **East** toward the warm flicker of the **First Campfire Waystation**. Stepping into the northern or western bog water immediately corrodes Layer 2 Armor Durability (`DUR`), naturally swaying a fresh Level 1 mech toward the dry eastern causeway without text tutorials.
  * **South Exit**: A cobbled road runs **South** to the **Border Town Gate**, showing the player the town walls behind a locked iron portcullis (`rusted_gate_key`).
  * **North & West Exits**: Remain physically open from minute one (`North` leads to the Flooded Cathedral Courtyard's south perimeter; `West` enters deep western mire).
* **East of the Campfire → First Orc Party**:
  * After kindling the **First Campfire** (`first_campfire_found = true`, unlocking `Lv 1–20` leveling and the `10:1` Gemstone Exchange), pushing **East** enters the first one-way **Orc Skirmish** mini-dungeon (a shield-bearing Orc Warrior paired with a ranged Scout).
* **North of the First Orc Encounter → Bedivere's Corpse & Hidden Cache**:
  * Defeating the orc patrol unseals the northern ridge leading to **Sir Bedivere's corpse and abandoned camp**. Searching the camp uncovers a **hidden supply cache** concealed by Bedivere before his death, containing the **Rusted Gate Key** (`rusted_gate_key`), **Bedivere's Signet Ring** (`bedivere_ring`), and **Bedivere's Numbered List** (`bedivere_numbered_list`).

### 3.4 The Flooded Cathedral Courtyard & Secret Lady of the Lake Sanctum
* **Perimeter Layout & Single Entry Breach**:
  * The **Flooded Cathedral Courtyard** is a large multi-exit zone (`North`, `East`, `South` perimeter paths; **West** Cathedral) surrounded by an impassable iron-and-stone fence.
  * The **only entry** through the fence is a collapsed breach at the **Northwest (`NW`) corner**.
  * A narrow, half-submerged stone walkway runs along the **outer southeast edge** connecting the **South** and **East** perimeter paths outside the fence.
  * Once inside the **NW breach**, the northern path to the **West Cathedral** has the *least* standing water inside the yard, though it remains hazardous with corrosive puddles and ruined stonework.
  * In the **Northeast (`NE`) corner** inside the fence sits a **Wurm Nest**—creating an organic risk/reward choice between hugging the western wall straight to the Cathedral door or veering east to fight the Wurm.
* **Secret Boss Rule (`The Lady of the Lake`)**:
  * Entering the **West Cathedral Door** transitions into a one-way **instanced subterranean dungeon** (which resets completely if exited prior to boss victory, preserving only looted chests), beyond which lies the **Lady of the Lake's Sanctum**.
  * **Completely Optional**: The Lady of the Lake is a **secret boss** and is **never required** for Bog or main campaign progression.
  * **Dynamic Knight-Relic Inventory Check**: Stepping onto her sanctum threshold checks the player's inventory for **Knight Relics** collected from Camelot's Knights. Her spawn threshold scales dynamically as additional Knights are added to Camelot, rewarding players who explore, heed town rumors, and defeat Knights across Belldor before returning.

---

## 4. Populated Border Town, AI Rules & Victory Map Reveal

### 4.1 NPC AI Laws (`Civilian Non-Combat Survival` vs. `Militant Guards`)
1. **Non-Combative Civilian Survival Priority**:
   - All non-militant townsfolk, vendors, artisans, and lore-givers (**Mirella**, **Master Oswin**, **Sister Elspeth**, **Brother Caelum**, **Old Aldous**, and civilian residents) **will only engage the player in combat if the player engages them first**.
   - Even when afflicted by Grail-sickness tremors or caught in an **Orc Invasion**, their AI strictly prioritizes **non-combative survival** (fleeing, taking cover inside intact phasing stalls, and avoiding crossfire) rather than attacking the player.
2. **Militant & Guard AI**:
   - Town guards, gate sentries, and militant defenders (**Quartermaster Garrick**, **Border Town Guards**, **Wounded Scout Hale**) actively engage orc raiders and hostile intruders on sight, and only turn hostile toward the player if attacked first or provoked by loyalist triggers (such as carrying **Bedivere's Signet Ring** in front of strict Camelot loyalists).

### 4.2 Border Town Population Roster (Vendors, Lore Givers & Bog Knight Directives)
| NPC Name & Role | District & Station | Function & Knight Directives | AI Class & Combat Trigger |
| :--- | :--- | :--- | :--- |
| **Quartermaster Garrick** | Outer Perimeter (`Gatehouse`) | Sells field flasks, repair kits, and salvage; directs pilots to the **Knights stationed in The Bog**. | **Militant / Guard** (Defends town; hostile if attacked or if loyalist Ring trigger fires). |
| **Old Aldous** | Outer Perimeter (`Burnt Waystation`) | Lore-giver detailing **Albion**, the **Four Spoke Capitals**, and the **Knight Relics** tied to the sunken Cathedral sanctum. | **Civilian Lore-Giver** (Non-combative survival; only fights if attacked first). |
| **Mirella**, *Tinker* | Market District (`Phasing Stall N`) | Sells `Crafted` weapon components, `1G` Gemstones, and armor blueprint rumors (`bp_armor_camelot_knight`). | **Civilian Vendor** (Non-combative survival; only fights if attacked first). |
| **Master Oswin**, *Smith* | Market District (`Ruined Forge S`) | Restores **Layer 2 Armor Durability (`DUR`)** for Scrap and sells `Material Salvage` sub-modules when intact. | **Civilian Artisan** (Non-combative survival; only fights if attacked first). |
| **Sister Elspeth** | Market District (`Dispensary`) | Sells Gem-Infused Belt Flasks; key survivor during Orc Invasions for unlocking town trust. | **Civilian Vendor** (Non-combative survival; only fights if attacked first). |
| **Brother Caelum** | Cathedral District (`Belfry`) | Lore-giver explaining **Grail Sickness**, the desynchronized bells, and the **Cathedral Dungeon Door**. | **Civilian Lore-Giver** (Non-combative survival; only fights if attacked first). |
| **Wounded Scout Hale** | Barracks Quarter (`Watchtower`) | Tracks the positions of the **Knights in The Bog** and Border Town's garrison; grants flank intel if Bedivere's Ring was left behind. | **Militant Scout** (Engages orc raiders; only fights player if attacked first or provoked). |
| **Town Guards & Civilians** | All Districts | Guards patrol choke points and defend civilians during raids; civilians scatter and hide when war horns sound. | **Guards**: Militant Defense · **Civilians**: Non-Combative Survival. |

### 4.3 Victory in Border Town Defense → Local Mini-Map Path Reveal
* **The Orc Invasion Event**: Southern war horns sound, the sky pulses crimson, and orc raiders breach the perimeter—prioritizing town buildings and fleeing civilians until intercepted by the player and town guards.
* **Victory Reward (Mini-Map Path Reveal)**: Achieving **victory in the Border Town defense** immediately **reveals on the player's Local Mini-Map (`MAP` tab) the safe, least-water path around The Bog to the northern entry (`NW` fence breach) of the Flooded Cathedral Courtyard**, pairing with the NPCs' directives to hunt down the **Knights in The Bog** and unlock the path to the secret **Lady of the Lake** sanctum.

---

## 5. Albion & The Four Open Spoke Capitals (`Regions 2–6`)

### 5.1 Albion — The Heartland Castle-City (`Region 2`)
* **Outer Wards (`belldor_albion_outer` — Open on Arrival)**:
  * **The Causeway Gate**: Southern entry from the Deep Dungeon approach; houses a central **Campfire Waystation (`A`)**.
  * **The Artisan Bailey**: Guild quarter hosting armorers, scrap merchants, and a **Cyclopean Dwarf Forge** terminal for crafting Sets 12–15 (`bp_armor_camelot_knight`, etc.).
  * **The Tournament Lists**: Open courtyard for testing weapon setups and inertial charge mechanics.
  * **The Round Table Concourse**: Grand ruined rotunda housing the **Belldor Colossal Waygate (`Q`)** and the **Four Spoke Gatehouses** (West, Southwest, North, East).
* **Inner Citadel (`belldor_albion_citadel` — Locked behind 4 Sovereign Seals)**:
  * **Castle of Maidens (`Sanctum Gate`)**: Sanctified inner ward guarded by **Sir Galahad**.
  * **The High Keep of Pendragon**: Throne sanctum of **King Arthur** (`arthur_defeated`).

### 5.2 Regions 3–6: The Four Open Spoke Capitals & Knight Keeps
All four spoke gatehouses in Albion's Round Table Concourse are **open in any order**. Each routes the player through a contested regional capital into a unique **Knight Keep or Hold** dungeon whose guardian holds one of the **Four Sovereign Seals**:

| Spoke & Region ID | Capital Name & Lore Tradition | Regional Terrain & Enemy Profile | Knight Keep / Hold Dungeon | Dungeon Mechanic & Guardian Boss | Sovereign Seal & Unlocks |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **West Spoke**<br>`belldor_caer_usk` | **Caer-Usk**<br>*(Reconciles Caerleon-on-Usk Roman/Welsh capital)* | Flooded white-marble Roman aqueducts, sunken amphitheater tiers, and bridgehead barricades; **Legionary Shield & Pike** patrols. | **The Chapel Perilous**<br>*(Aqueduct Hold)* | **Stalker Labyrinth**: Mist-choked aqueduct vaults where **Sir Pellinore** and the **Questing Beast** stalk the player before a combined final stand. | **Seal of the Legion**<br>Unlocks Legionary weapon/shield components & breaks Albion's West Seal. |
| **Southwest Spoke**<br>`belldor_tintagael` | **Tintagael**<br>*(Reconciles Tintagel & drowned Lyonnesse)* | Storm-lashed basalt sea-crags, narrow causeways over corrosive Æther surf, and phasing drowned ruins; high **Knockback / Wind** hazards. | **Tower of the Red Launds** | **Four-Gate Trial**: Four vertical spire chambers locked by damage-type conduits (`Impact`, `Pierce`, `Pulse`, `Beam`) leading to **Sir Gareth**. | **Seal of the Tide**<br>Unlocks Tide/Avalon lore clues & breaks Albion's Southwest Seal. |
| **North Spoke**<br>`belldor_carduel` | **Carduel**<br>*(Reconciles Carlisle / Cumbria northern Grail capital)* | Mist-shrouded highland moors, volcanic basalt curtain walls, and cold-iron border keeps; **Orc / Fomorian** siege raiders and dense fog. | **The Green Chapel Hold** | **Solar Noon Cycle**: Periodic light-surge cycles empower enemy strikes and traps; two-phase heavy axe duel against **Sir Gawain** rewarding `Mode B` Timed Parries. | **Seal of the North-March**<br>Unlocks Heavy Bastion/Axe schematics & breaks Albion's North Seal. |
| **East Spoke**<br>`belldor_joyous_gard` | **Joyous Gard**<br>*(Reconciles Bamburgh / Lancelot's coastal island stronghold)* | Tidal fen-island causeways surrounded by black-water marshes, siege trenches, and automated ballista towers; rebel Camelot knights. | **The Dolorous Tower** | **Mirror-Duel Bridges**: Phasing drawbridges isolate 1v1 combat arenas that punish over-commitment; guarded at the keep by **Sir Lancelot**. | **Seal of the White Tower**<br>Unlocks Duelling/Daisho & Straight-Blade mods & breaks Albion's East Seal. |

---

## 6. Complete Master Knight & Keep Directory

| # | Knight | Zone / Spoke | Exact Location & Keep / Hold | Role, Relic & Progression Impact |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Sir Bedivere** *(Fallen)* | The Bog (`Outskirts`) | **North of First Orc Party** (*Bedivere's Corpse & Camp*) | Hidden camp cache yields `rusted_gate_key`, `bedivere_ring`, and `bedivere_numbered_list`. |
| **2** | **Sir Percival** | The Bog / Outskirts | **Bog Western Reliquary Mini-Dungeon** *(Directed by Border Town NPCs)* | One-way boss-gated mini-dungeon; drops **Knight Relic** & Grail Shard. |
| **3** | **Sir Tristan** | The Bog / Outskirts | **Bog Drowned Chapel Mini-Dungeon** *(Directed by Border Town NPCs)* | One-way boss-gated mini-dungeon; drops **Knight Relic** & Grail Shard. |
| **4** | **Sir Bors** | The Bog / Outskirts | **Bog Sunken Watchtower Mini-Dungeon** *(Directed by Border Town NPCs)* | One-way boss-gated mini-dungeon; drops **Knight Relic** & Grail Shard (`knights_oath` if challenged together). |
| **5** | **Sir Pellinore** *(+ Questing Beast)* | West Spoke (`Caer-Usk`) | **The Chapel Perilous** *(Aqueduct Hold)* | Drops **Knight Relic** & grants **`seal_legion`** (`1/4` Albion Citadel Seals). |
| **6** | **Sir Gareth** | Southwest Spoke (`Tintagael`) | **Tower of the Red Launds** | Drops **Knight Relic** & grants **`seal_tide`** (`2/4` Albion Citadel Seals). |
| **7** | **Sir Gawain** | North Spoke (`Carduel`) | **The Green Chapel Hold** | Drops **Knight Relic** & grants **`seal_north_march`** (`3/4` Albion Citadel Seals). |
| **8** | **Sir Lancelot** | East Spoke (`Joyous Gard`) | **The Dolorous Tower** | Drops **Knight Relic** & grants **`seal_white_tower`** (`4/4` Albion Citadel Seals). |
| **9** | **Sir Galahad** | Albion Citadel | **Castle of Maidens** *(Inner Sanctum Gate)* | Sets `galahad_cleared`; opens the throne doors to Pendragon's Keep. |
| **10** | **King Arthur** | Albion Citadel | **The High Keep of Pendragon** | Sets `arthur_defeated`; final sovereign boss of Belldor. |
| **★** | **The Lady of the Lake** *(Secret)* | The Bog (`West Cathedral`) | **Instanced Cathedral Dungeon ▸ Sunken Sanctum** | **Optional Secret Boss**: Checks player inventory for dynamic count of **Knight Relics** before manifesting. |

---

## 7. Implementation & Revision Checklist

### Phase 1: Bog Maze, Resetting Mini-Dungeons & Secret Sanctum
- [x] Populate the open Bog with **corrosive dead ends**, **backward-looping marsh trails**, and **open outer wilds edges** that transition seamlessly into endless Æther Fog.
- [x] Implement the **Progression Mini-Dungeon State Machine** (`oneWayEntry = true`, `bossGatedExit = true`, `resetOnLeaveBeforeBoss = true`, `preserveLootedCaches = true`) and **Walled Vestibule Foyers** (`#` + `G`/`M` + `1` Poe Lantern `L`) for all Bog progression sub-areas and dungeon entrances.
- [x] Configure **Starting Clearing** exits (`North` → Flooded Cathedral Courtyard approach, `East` → First Campfire, `South` → Border Town Gate, `West` → Western Mire) with dry brick (`:`) leading East/South and corrosive water (`~`) to North/West.
- [x] Place **First Orc Party** east of the First Campfire, and **Bedivere's Corpse & Camp** north of that encounter with a lootable hidden cache containing `rusted_gate_key`, `bedivere_ring`, and `bedivere_numbered_list`.
- [x] Build **Flooded Cathedral Courtyard (`2,2`)** with impassable perimeter fence (`#`), single **Northwest (`NW`) breach**, outer southeast rim path (`South ↔ East`), `NE` Wurm Nest inside the fence, and walled vestibule to the **West Cathedral Door** (`Lady of the Lake Sanctum` `2,1`) and **Cathedral District (`5,0`)**.
- [x] Implement dynamic `knightRelicsRequired` inventory check on the **Lady of the Lake** sanctum trigger so the required relic count scales automatically as Knights are added to Camelot.

### Phase 2: Populated Five-Gate Seamless Border Town & Victory Map Reveal
- [x] Redraw **Border Town (`4,0`)** as a `40×30` five-gate seamless town grid (`North` Bog Gate, `Northwest` Cathedral Gate, `West` Graveyard Gate, `South` Wilderness Gate, `East` Albion Gate) with embedded walled buildings (**The Forge**, **Garrison Armory**, **Quartermaster Market Hall**, **Travellers' Cloister**) and **South Cathedral Courtyard Graveyard (`4,2`)** with an explicit walled Crypt Dungeon Entrance Vestibule.
- [x] Populate **Border Town** with named vendors, lore-givers, guards, and civilians using **Non-Combative Civilian Survival AI** (civilians never initiate combat unless attacked first) vs. **Militant Guard AI**.
- [x] Hook **Victory in Border Town Defense** (`border_town_raid_victory = true`) to reveal the safe northern perimeter path around The Bog to the **`NW` Cathedral entry** on the **Local Mini-Map (`MAP` tab)**.

### Phase 3: Albion Hub & Four Open Spoke Capitals
- [x] Register **Albion** (`belldor_albion_outer`, `belldor_albion_citadel`) and the four open spoke regions (`belldor_caer_usk`, `belldor_tintagael`, `belldor_carduel`, `belldor_joyous_gard`) with walled keep vestibule entrances and Four Sovereign Seals (`seal_legion`, `seal_tide`, `seal_north_march`, `seal_white_tower`).
- [x] Synchronize `docs/INDEX.md`, `docs/AUTHORING_GUIDE.md`, and the Satchel **Codex** with the finalized Belldor atlas.