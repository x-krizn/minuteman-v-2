# Project Orion — New Bog Sequence & Bedivere Instance Spec

This specification documents the revised **`dropsite → bedivere → campsite`** opening sequence (`West → East`, shared `Row 0` baseline), the isolated **`bedivere_instance`** repeatable boss arena, all interactive trigger rules, and the nodegraph conflict audit against `AUTHORING_GUIDE (2).md`.

---

## 1. Sequence Overview (`West → East`, Shared `Row 0`)

1. **`dropsite` (`24×24`)** — Starting spawn clearing; funnels the player East via `Rows 6–7`, `Row 9`, and `Rows 11–13`.
2. **`bedivere` (`35×24`)** — Boss pass-through chamber; the player walks past `@` along the wide-open upper shelf (`Rows 2–5`) directly toward the campfire, with the Poe-gated `%` veil and volumetric stair (`/`) teasing the upper route.
3. **`campsite` (`24×19`)** — First Æther Waystation (`A`); unlocks the codex vault (`V`) and Bedivere's corpse (`S`), which redirects the player West back into `bedivere` to investigate `@`.
4. **`bedivere_instance` (`35×24`, isolated)** — Non-chunked dungeon instance entered via overworld `bedivere`'s `@` `(16, 17)` after the first defeat, supporting repeatable boss fights across all 4 difficulty tiers plus the post-defeat blue extract campfire (`A`) and hidden Reliquary (`V`).

---

## 2. Mechanics & Trigger Rules

### Overworld `bedivere` (`35×24`)
* **`%` (Desync Veil Override):**
  * **Without Poe:** Renders as `P`, **blocks vision**, **passable**.
  * **With Poe:** Renders as `.`, **does not block vision**, **passable**.
  * *Engine Note:* Requires overriding `desync_wall` / `resolveRoomLightingProfile` so `%` remains passable rather than phasing solid/passable on `desyncPeriodSec`.
* **`@` → `K` → `L` (First-Visit Boss Loop):**
  * Context menu on `@` `(16, 17)`: `"investigate aether event? (Boss Warning)."`
  * On investigate: replace `@` with `.` and spawn Bedivere at `K` `(16, 20)`.
  * On defeat: replace `K` with `L` (Wayfarer Lantern); `@` switches to launching the isolated `bedivere_instance` for repeatable fights.

### `bedivere_instance` (`35×24` — Repeatable Boss Arena)
* **Entry:** Interacting with overworld `bedivere`'s `@` `(16, 17)` **after** the first defeat (`K → L`).
* **Difficulty Matrix (All tiers: true `2 × 200 = 400` Frame HP two-bar boss with Phase 2 shield drop at `1.40×` tempo & 16-frame 4-facing animated sprites):**
  * **`discover`:** `1×` Lv 15 Bedivere at `(16, 20)` — `15` feats (`0/2` Apex), `Knightly Heater Shield`, `225` Armor `DUR`, `115` Shield Pool; `(16, 16)` renders as `.`
  * **`norm`:** `1×` Lv 20 Bedivere at `(16, 20)` — `20` feats (`1/2` Apex: `S-12` + `G-12`), `Knightly Heater Shield`, `295` Armor `DUR`, `155` Shield Pool; `(16, 16)` renders as `.`
  * **`hard`:** `1×` Lv 25 Bedivere at `(16, 20)` — `25` feats (`2/2` Apex: `G-12` + `2.V1 Unfaltering`), upgraded `TI-400 Aegis Scutum` (`18 WT`) + `4.0 Super-Heavy Frame`, `365` Armor `DUR`, `205` Shield Pool, `3.A1`–`3.A3` Over-Torque Heat engine (`+30%` DR vent), `MD-6.3A Radiant Cleave`; `(16, 16)` renders as `.`
  * **`hell`:** `2×` Lv 20 Bedivere — primary at `(16, 20)` + secondary at `(16, 16)` (each transitions independently through Bar 1 → Bar 2)
* **Boss Loadout:** *HL-310 Sarissa Pike* (`hl310_sarissa_pike`), *Knightly Heater Shield* (`heater_shield`, or *TI-400 Aegis Scutum* `ti400_aegis_scutum` on `hard`), and *TI-350 Radiant Corona* (`ti350_radiant_corona`). Phase 1 fights 1H + Shield (`1.25×` tempo, Timed Parry, Shield Bash); depleting Bar 1 casts aside the shield (`-10/-18 WT`), refills Bar 2 to `200`, and switches to 2H Sarissa Pike (`1.40×` tempo, forward `μ > 0` charge knockdowns, Reinforced Counter-Brace).
* **Manual Exit / Restart Conduit (`@` at `26, 7`):** Replaced overworld `C`; lets the pilot extract back to overworld `bedivere` `(16, 17)` or restart the instance.
* **Post-Defeat Blue Extract Campfire (`A` at `16, 18`):** Hidden during combat. On defeat of all active Bedivere hostiles (first and repeat kills), `spawnBossReturnFlame` ignites the centered **blue Return-to-Entrance campfire** (`DOODAD_CELLS.CAMPFIRE_UNLIT` + animated blue flame and blue-tinted dynamic lighting) with `[A] RETURN TO ENTRANCE` back outside overworld `bedivere`'s `@`.
* **Hidden Reliquary (`V` at `17, 18`):** Seated directly beside the blue extract campfire. Concealed during combat (`isBossArenaLootHidden = true`: invisible, walkable, unprompted, omitted from mini-map). Revealed upon boss defeat; if already looted on an earlier run, it appears visibly **opened** beside the blue fire.
  * **Target Loot Payload:** Weapon/hardware mods and gemstones drawn from Bedivere's canonical loadout in `enemyLoadouts.ts` (`wmod_spear_iron_shod_haft`, `wmod_shield_spiked_boss`, `wmod_shield_forearm_straps`, `wmod_shield_reactive_vent_lattice`, `moonstone`, `titanite`, `demantoid`, `spinel`).
  * **One-Time Claim Gate:** Unique mods/gems are gated behind `boss_drop_claimed:bedivere_instance`; repeat kills award Scrap + XP.

### `campsite` (`24×19`)
* **`C` (Default Cache — unchanged classic heirloom kit):** Bedivere's Sword (*Longsword, Magitech*), Bolt Caster (*Custom*), Heater (*Magitech*), `1×` Demantoid Flask.
* **`A` (Æther Waystation):** Lighting `A` unlocks `V`.
* **`V` (Chest — unlocks after `A` is lit):** Bedivere codex entry, Bedivere's List codex entry, Bedivere's Note codex entry.
* **`S` (Fallen Scout / Corpse — hidden until `V` is opened):**
  * Initial context: `"the long-dead corpse of bedivere."` (`Inspect` / `Back away`)
  * On inspect: `"a shrunken, decaying, corroded pile of remains in the faint shape of a man, the only thing seemingly valuable is a signet ring."`
  * Adds context option: `"loot corpse?"` (grants Signet Ring).

---

## 3. Final ASCII Grids

### 3A. `dropsite` (`24×24`)
```text
~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~P~~P~~~~~PP~~~~~
~~~~~PPP~~~~P~~~P~~~~~~~
~~~~P~~~~~PP~~~PPP~~~~~P
~~~PP~~~~P~~P~~~P~~~PPPP
~~~PP~~~~P~~~P~~PP~~~PPP
~~~~P~~~PP~~~P~~~P~~PP,,
~P~~~P~~P~~~~~P~~P~~Pl,,
~PP~~~~~P~~~~PP~~P~~PC,,
PP...~~~PP~~PP~~~P~~~P,,
P.....~~~~~PPPP~~~...~PP
P.......~~~~~~~.........
P..,,,..................
P,,,,,,,,,.......,,,,,,,
P,,,P,,P,,,,,..,,,,,PP,,
P,,PP,,,P,,,,,,,,,PP,,,P
,,,,P,,PPP,,,,,P,,P,,PP,
,,,PP,,,P,,..,,,P..,PlC,
,,,,PP,,PP...,...P.,,PP,
,P,,,,,,P,,,...,,,P,,PP#
PPP,,,,PP,,,..,,,PP,,PP#
#PPP,,,PPP,....,,,PP,,,#
#PPPPPPP,,.......,,PP,,#
########,,....,,########
```

### 3B. `bedivere` (`35×24` — Overworld)
```text
~~,PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP
~~,PPPPPPP,,,,,,,PPPPPP,,,,PPP,,,PP
,PPP,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,P
P,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,
,,,,,,,,,,,,,,,,,,,,%%PPPPPPPPP,,,,
,,,,,,,,.....l%%%%%%l,,,,,,PPPPP,,,
,,,,PP,,,,,PPPP////PPPPP,,,,,,,PPPP
,,,PP,,,.PPPPPPP//PPPP,,,,C,l,,,PPP
PPPP,,,,PP,,,,,,,,,,PPP,,,,,,,,PPPP
...,,,PP,,.........,,,PPPPPPPPPPPPP
.,,,PPP,,.............,,,,PPPPPPPPP
,,PPP,...............,,,,,,,,,,,,,P
,,P,,...........................,,P
,,PPP,........................,,,##
##P,,........................,,,###
#P,,........................,,,,###
#,,.........................,,,####
#,,.............@..........,,,#####
##,,,,,..................,,,,######
#####,,,,............,,,,,,,#######
#######,,,......K...,,,,,##########
#########,,,,,....,,,,,,###########
############,,,,,,,,###############
###################################
```

### 3C. `campsite` (`24×19`)
```text
PPPPPPPPPPPPPPPPPPPPPPPP
PPPPPPP~~~~~~~~~~~~~~~~~
PPPPP~~~~~~~~~~~~~~~~~~~
,,,,;;;;,P##############
,,,,,;;;,,P#############
,,,,,,,;;,,P############
P,,,,,,,,,,,,P##########
PP,,,,..,,,,,,,PP#######
PPP,,.....,,,,,,PCl#####
PPP,,,......,,,,P,,,P###
PPPP,,.......,,,,,,,P###
PPP,,..........,,,,,,P##
PP,..............,,,,P##
P,..............,,,,,P##
P,,,,......A......,,,,P#
P,,,,..............,,,,P
P,,S,,,...........,,,,,P
P,,,,,,,,l,V,l,,,,,,,,,P
PPPPPPPPPPPPPPPPPPPPPPPP
```

### 3D. `bedivere_instance` (`35×24` — Isolated Repeatable Boss Arena)
```text
~~,PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP
~~,PPPPPPP,,,,,,,PPPPPP,,,,PPP,,,PP
,PPP,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,P
P,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,
,,,,,,,,,,,,,,,,,,,,%%PPPPPPPPP,,,,
,,,,,,,,.....l%%%%%%l,,,,,,PPPPP,,,
,,,,PP,,,,,PPPP////PPPPP,,,,,,,PPPP
,,,PP,,,.PPPPPPP//PPPP,,,,@,l,,,PPP
PPPP,,,,PP,,,,,,,,,,PPP,,,,,,,,PPPP
...,,,PP,,.........,,,PPPPPPPPPPPPP
.,,,PPP,,.............,,,,PPPPPPPPP
,,PPP,...............,,,,,,,,,,,,,P
,,P,,...........................,,P
,,PPP,........................,,,##
##P,,........................,,,###
#P,,........................,,,,###
#,,.........................,,,####
#,,.............K..........,,,#####
##,,,,,.........AV.......,,,,######
#####,,,,............,,,,,,,#######
#######,,,......K...,,,,,##########
#########,,,,,....,,,,,,###########
############,,,,,,,,###############
###################################
```

---

## 4. Existing Nodegraph Conflict Audit

| Nodegraph Element | Existing `AUTHORING_GUIDE` Definition | New `bedivere` Sequence Status | Conflict? | Resolution |
| :--- | :--- | :--- | :---: | :--- |
| **Overworld `bedivere` (`1,-1`)** | `16×12` at chunk `(38,12) 2×2` (`N:2,-1` `S:0,-1` `W:bog_bors_p1`) | `35×24` (`W:dropsite` `E:campsite`) | **Yes (size & links)** | Replace the central axis (`-3,0` → `1,-1` → `0,0`) in `topology.ts` / `map_chunked_expanse.ts` rather than adding alongside the old rooms |
| **Coord & Room ID** | `1,-1` = Bedivere's Camp; `0,0` = Bog Campfire; `-3,0` = Dropsite | Shared `dropsite → bedivere → campsite` line | **No (if isolated ID)** | Give the instance a discrete, non-chunked ID (`bedivere_instance`) with **no `chunkPlacement`** and **no cardinal `routes`** |
| **Unified `62×50` Bog Expanse** | Outer fog border at `cx <= 3 \|\| cx >= 58 \|\| cy <= 2 \|\| cy >= 46` | `bedivere_instance` entered solely via `@` | **No** | Do **not** register `bedivere_instance` in `UNIFIED_BOG_ROOM_PLACEMENTS` or `KEY_NODE_ROUTES` |
| **Wayfarer Lantern (`L`)** | Single `L` per sector; auto-pruned if invalid tile | Overworld `bedivere` spawns `L` at `(16, 20)` on first defeat | **No** | Keep `L` **only** in overworld `bedivere`; `bedivere_instance` uses `@` `(26, 7)` and the post-defeat blue extract campfire `A` `(16, 18)` |
| **Local Shrine (`H`) Rule** | Restricted strictly to `B1F` entries & `16×12` pre-boss buffers | Zero `H` tiles across all 4 rooms | **No** | Fully compliant with the Shrine placement rule |

---

## 5. Implementation Checklist
* **Edge Seams (`Row 0 = Row 0`):** Verify `dropsite` East (`col 23`) ↔ `bedivere` West (`col 0`) and `bedivere` East (`col 34`) ↔ `campsite` West (`col 0`) with no `offsetRow` needed.
* **Custom `%` Override:** Update `desync_wall` / `resolveRoomLightingProfile` for Poe-aware visibility (`P` without Poe, `.` with Poe, always passable).
* **Instance State Isolation:** Track `bedivere_instance` via `state.dungeonProgress['bedivere_instance']` so overworld `bedivere`'s lit `L` and map state remain untouched.
* **Loot Table Hookup:** Fill in exact `installedComponentIds`, `hardwareIds`, and `socketedGemIds` from `enemyLoadouts.ts` for `V` at `(17, 18)`.
* **Verification:** Run `npm test`, `npm run build`, and `npm run lint` after wiring the TypeScript `RoomDefinition` files.