# Belldor Outskirts — World Layout Revision Specification

**Document Status:** Stand-Alone Revision Draft (Non-Code)  
**Target Region:** `Belldor → Outskirts`  
**Baseline Reference:** Project Orion `AUTHORING_GUIDE.md` (`v2.2.1`)

---

## 1. Proposed Hierarchy Overview

* **Outskirts**
  * **Bog Main**
    * **Dropsite Path**
      * **Bedivere's Camp** — *Bedivere's List*, *Bedivere's Ring*
    * **Bog Campfire**
    * **East Ravine (Orc Outpost)** — *Orc War Chief*
    * **Sunken Reliquary** — *Sir Percival*
    * **Drowned Chapel** — *Sir Tristan*
    * **Sunken Watchtower** — *Sir Bors*, *Gorgath (Orc)*
  * **Cathedral**
    * **Main Floor** — *Courtyard*, *Entrance Hall*
    * **Undercroft (4-Floor Dungeon)** — *Lady of the Lake*
    * **Cathedral Graveyard**
      * **Cathedral Crypts (6-Floor Dungeon)**
  * **Border Town**
    * *Dwarf Forge*
    * *Equipment Vendors*
    * *Campaign Dialogue*
    * *Gate to Albion*
    * *Gate to South Wilderness*
    * **Albion Prison (2-Floor Dungeon)** — *Bog Wurm Hivelord*

---

## 2. Logical Node-Graph Map (Not to Scale)

### 2.1 9×13 Schematic Grid

> **Important Spatial Note:** The grid below is a **logical node graph**, not a physical or to-scale topographic representation. Cell counts (such as `3×3` blocks vs. `1×1` cells) are used strictly for visual clarity and to show **relative cardinal positioning and adjacency** between zones—not final playable room dimensions, tile counts, or travel distances.

```text
     0 1 2 3 4 5 6 7 8
 0:  0 0 0 0 0 0 0 0 0
 1:  0 e e e 0 0 0 0 0
 2:  0 e e e m 0 0 0 0
 3:  0 e e e l c c c 0
 4:  0 d d d m c c c 0
 5:  0 f f f m c c c 0
 6:  0 g f f n 0 0 0 0
 7:  0 f f f a b b b 0
 8:  0 h h h m b b b 0
 9:  0 i h h m b b b 0
10:  0 h h h j 0 0 0 0
11:  0 0 0 0 k 0 0 0 0
12:  0 0 0 0 0 0 0 0 0
```

### 2.2 Node Legend

| Token | Node / Location | Role & Key Contents |
| :---: | :--- | :--- |
| **`0`** | *Empty / Void* | Unassigned boundary space in the schematic |
| **`a`** | **Dropsite** | Player starting anchor; connects north to `n`, south to `m`, east to `b`, west to `f` |
| **`b`** | **East Ravine** | Orc Outpost — *Orc War Chief* (gates **Albion Prison `k`**) |
| **`c`** | **Sunken Reliquary** | Branch Boss Sanctum — *Sir Percival* |
| **`d`** | **Drowned Chapel** | Branch Boss Sanctum — *Sir Tristan* |
| **`e`** | **Sunken Watchtower** | Branch Boss Sanctum — *Sir Bors*, *Gorgath (Orc)* |
| **`f`** | **Cathedral** | Main Floor (*Courtyard*, *Entrance Hall*) |
| **`g`** | **Undercroft** | 4-Floor Dungeon entered via the west flank of Cathedral (`f`) — *Lady of the Lake* |
| **`h`** | **Cathedral Graveyard** | Exterior buffer south of Cathedral (`f`), connected directly to Border Town (`j`) and wrapping Crypts (`i`) |
| **`i`** | **Cathedral Crypts** | 6-Floor Dungeon entered from Cathedral Graveyard (`h`) |
| **`j`** | **Border Town** | Settlement hub (*Dwarf Forge*, *Equipment Vendors*, *Campaign Dialogue*, *Gate to Albion*, *Gate to South Wilderness*) |
| **`k`** | **Albion Prison** | 2-Floor Dungeon south of Border Town (`j`) — *Bog Wurm Hivelord* (gated by **East Ravine `b`**) |
| **`l`** | **Bedivere's Camp** | Story & loot anchor (*Bedivere's List*, *Bedivere's Ring*) between `e` and `c` |
| **`m`** | **Bog Path** | Central north–south navigation spine connecting Outskirts hubs and branches |
| **`n`** | **Bog Campfire** | Early Æther Waystation / rest & leveling anchor directly north of Dropsite (`a`) |

---

## 3. Structural Deltas vs. `AUTHORING_GUIDE.md` (`v2.2.1`)

| Area / Feature | Baseline (`v2.2.1`) | New Revision | Notes |
| :--- | :--- | :--- | :--- |
| **Bedivere's Camp (`l`)** | Fallen Scout wreckage (`S`) at `-1,0` | Dedicated camp node on the north spine holding *Bedivere's List* and *Bedivere's Ring* | Clarify whether the three boss relics still drop from `c`, `d`, `e` alongside the camp items |
| **East Ravine (`b`)** | Not listed as a distinct outpost node | Dedicated Orc Outpost east of Dropsite (`a`) led by *Orc War Chief* | Uses `o` / `s` spawn tokens with an override for the War Chief; gates **Albion Prison (`k`)** |
| **Cathedral & Undercroft (`f`, `g`)** | Flooded Courtyard (`2,2`) + 4-room sub-vault (`wcath_d1..wcath_d4`) leading to `2,1` | Main Floor (*Courtyard*, *Entrance Hall*) + 4-Floor *Undercroft* (`g`) | *Lady of the Lake* remains the apex encounter of the 4-floor dungeon |
| **Cathedral Graveyard & Crypts (`h`, `i`)** | Not explicitly broken out as a 6-floor Outskirts chain | Contiguous Graveyard south of Cathedral leading to 6-floor *Cathedral Crypts* | Good fit for dark stone/mire tiles (`;`) and mid-dungeon mini-bosses |
| **Border Town (`j`)** | Nested under `camelot_heartland/border_town/` | Conceptually grouped under **Outskirts** | Keeps existing Cyclopean vendors, Forge, and transition gates intact; connects directly to **Cathedral Graveyard (`h`)** |
| **Albion Prison (`k`)** | *Bog Wurm Hivelord* assigned to Abyssal Hive Nest (`8,42`) | 2-Floor Prison Dungeon south of Border Town (`j`) hosting *Bog Wurm Hivelord* | Re-homes the Hivelord apex fight into a structured 2-floor dungeon, gated by **East Ravine (`b`)** |

---

## 4. Confirmed Progression Gates & Connectivity

1. **Undercroft / Lady of the Lake (`g`) — Boss Trigger:** *Sir Percival* (`c`), *Sir Tristan* (`d`), and *Sir Bors* (`e`) do not block entry to the **Cathedral Main Floor (`f`)** or the **Undercroft (`g`)** dungeon itself. Instead, defeating the three knights strictly gates the **Lady of the Lake** boss trigger at Floor 4 of the Undercroft (`g`).
2. **Graveyard ↔ Border Town (`h` ↔ `j`) — Connected:** **Cathedral Graveyard (`h`)** connects directly to **Border Town (`j`)**, forming an active loop linking **Border Town (`j`)**, **Cathedral Graveyard (`h`)**, **Cathedral (`f`)**, and the **Cathedral Crypts (`i`)**.
3. **Albion Prison (`k`) — Gated by East Ravine (`b`):** Access to **Albion Prison (`k`)** (south of **Border Town (`j`)**) is gated by **East Ravine (`b`)** and its *Orc War Chief* encounter.