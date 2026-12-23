# Belldor Outskirts — Layout & Node-Graph Specification

**Document Status:** Standalone Spec (Non-Code)  
**Target Region:** `Belldor → Outskirts`  
**Representation:** Logical Node Graph (Not to Scale)

---

## 1. Spatial Buffer & Boundary Rules

* **Outer Boundaries (`Wilds → Fog`):** Every outer edge of the map transitions through a **Wilds** buffer zone before reaching the **Fog** boundary. No authored landmark sits directly against raw Fog without a Wilds margin.
* **Internal Deadspace (`Wilds`):** Unassigned interior space between authored locations, roads, and corridors is treated as **Wilds** (trees, ruins, brush, or rough terrain).
* **Distinct Buffer Separation:** Distinct buffer zones separate adjacent points of interest so landmarks remain visually and spatially isolated rather than packed edge-to-edge.

---

## 2. Unified Spatial Node Graph (Not to Scale)

> **Spatial Note:** The diagram below shows **logical node connectivity, gated transitions, and dungeon descents**—not physical dimensions, tile counts, or travel distances. All unassigned margins between nodes follow the **Wilds** / **Wilds → Fog** rules above.

```text
                        [ FOG ]
                           |
                   ( Wilds -> Fog )
                        [ KEEP ]
                           |
    [ CHAPEL ] --- [ BELL TOWER ] --- ( Upper Corridor ) --- [ BEDIVERE ] --- [ FOG ]
        |                 |                    |                   |
        |             [ WILD ]          [ SUPPLY CAMP ]       [ RELIQUARY ]
        |                 |                    |                   |
        +---------+-------+                    +--------+----------+
                  |                                     |
 [ FOG ] --- [ CATHEDRAL (↓) ] -- [ COURTYARD ] --- [ WILD ] --- [ CAMPFIRE ] --- [ FOG ]
                  |                     |               |               |
                  |                     +--- [ SPAWN ] -+               |
                  |                              |                      |
             [ GRAVEYARD (↓) ]              [ WILD ]              [ OVERLOOK ]
                  |                              |                      |
                  |                         [ BOG ] --- [ RAID CAMP ]   |
                  |                              |           |          |
                  |                              |      [ WILD ] --- [ RAVINE ]
                  |                              |
          [ GRAVEYARD PATH ]                     |
                  |                              |
                  +----(Gate)---> [ TOWN ] <---(Gate)----+
                                     |
                     +---------------+---------------+
                     |               |               |
                 [ WILDS ]     [ PRISON (↓) ]   [ ALBION ]
                                  (Gate)          (Gate)
                                     |
                                  [ FOG ]
```

---

## 3. Complete Node & Connection Matrix

| Node | Role / Markers | Direct Connections |
| :--- | :--- | :--- |
| **FOG** | Outer perimeter boundary | Borders all four edges beyond the **Wilds** buffer |
| **KEEP** | Northern landmark | South → Upper Corridor (flanked by Wilds and tree/obstacle cover) |
| **CHAPEL** | Northwest corner | East → Bell Tower; South → western corridor to Cathedral / Courtyard |
| **BELL TOWER** | North-left landmark | West → Chapel; East → Upper Corridor; South → Wild |
| **BEDIVERE** | North-right landmark | West → Upper Corridor; South → corridor to Reliquary & Campfire |
| **RELIQUARY** | Far east branch | West → corridor between Bedivere & Campfire |
| **SUPPLY CAMP** | Central-north camp | North → Wild / Upper Corridor; South → central Wild |
| **CATHEDRAL** | West-center · Descent (`↓`) | East → Courtyard; South → Graveyard |
| **COURTYARD** | Paired with Cathedral | West → Cathedral; North/East → Wild; South → Spawn |
| **SPAWN** | Central anchor | North → Courtyard / Wild; East → Campfire; South → Bog |
| **CAMPFIRE** | East-center hub | North → Bedivere / Reliquary corridor; West → Spawn / Wild; South → Overlook / Wild |
| **GRAVEYARD** | West-lower · Descent (`↓`) | North → Cathedral; South → Graveyard Path |
| **GRAVEYARD PATH** | Southwest approach | North → Graveyard; East → Town *(gate)* |
| **BOG** | Tall vertical south lane | North → Spawn; East → Raid Camp; South → Town *(gate)* |
| **RAID CAMP** | Lower-middle camp | West → Bog; South → Wild |
| **OVERLOOK** | East-lower landmark | North → Campfire; South → Ravine corridor |
| **RAVINE** | Southeast large zone | North/West → Overlook & Wild / Raid Camp corridor |
| **TOWN** | Southern hub | North → Bog *(gate)*; West → Graveyard Path *(gate)*; East → Albion *(gate)*; South → Wilds & Prison |
| **ALBION** | East of Town | West → Town *(gate)* |
| **PRISON** | South-right of Town · Descent (`↓`) | North → Town *(gate)* |
| **WILDS** | South-left of Town / Buffer | North → Town (also serves as internal deadspace and outer Fog buffer) |

---

## 4. Key Transitions & Dungeon Descents

* **Dungeon Descents (`↓`):**
  * **Cathedral** — leads downward from the western wing adjacent to Courtyard
  * **Graveyard** — leads downward south of Cathedral
  * **Prison** — leads downward south-right of Town
* **Gated Transitions:**
  * **Graveyard Path ↔ Town** (West Town gate)
  * **Bog ↔ Town** (North Town gate)
  * **Town ↔ Albion** (East Town gate)
  * **Town ↔ Prison** (South Town gate)