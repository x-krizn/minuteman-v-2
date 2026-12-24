# Project Orion — Volumetric Stair Prefabs

**Baseline Reference:** `AUTHORING_GUIDE (1).md` (`v2.2.4`)  
**Status:** Modular Connector Reference  
**Purpose:** Engine-ready ASCII stair transition prefabs for overworld and mini-dungeon room assembly. These pieces are **not fixed-order sequences** and **not fixed-scale**—stretch walkable rows/columns horizontally or vertically as needed while preserving doorway seam column alignment.

---

## 1. Canonical Engine Symbol Key

All prefabs use Project Orion's registered ASCII symbols from `[ORION-ANCHOR: ASCII-CHAR-REGISTRY]` plus one proposed stair token.

| Engine Symbol | Tile ID | Layer & Collision | Usage & Auto-Tiler Notes |
| :---: | :--- | :--- | :--- |
| `#` | `pylon_wall` | Layer 1 · Solid | Canonical wall token; triggers `bakeBiomeClusterTileset()` auto-tiling for Dark Stone (`;`), Ruins Brick (`:`), and Tree Canopy (`.`). |
| `.` | `floor` | Layer 0 · Walkable | Overworld dirt/peat floor. |
| `;` | `mire_floor` | Layer 0 · Walkable | Dark dungeon stone floor (swappable for `:` `ruins_floor` in pale stone ruins). |
| `_` | `chasm` | Layer 0 · Pitfall | Open pitfall/sinkhole (`isChasm: true`); requires Jump `[A]` or Booster Dash `[B]` across. |
| `/` *(proposed)* | `volumetric_stair` | Layer 0 · Walkable | Proposed stair token. Confirm unoccupied status via `getMasterAsciiCharacterRegistry()` before adding `tiles/volumetric_stair.ts`. |

---

## 2. Modular Connector Catalog (Seam Index)

Any open edge plugs directly into a standard room grid provided the doorway columns match the entry/exit seam below.

| Piece Group | Prefab | Entry Seam (Top) | Exit Seam (Bottom) | Connection Role |
| :--- | :--- | :---: | :---: | :--- |
| **Overworld** | Ex. 1 — Diagonal Stair | Right (`7–8`) | Left (`1–2`) | Diagonal shift (Right → Left) |
| **Overworld** | Ex. 2 — Mid-Landing Stair | Right (`7–8`) | Mid-Right (`4–5`) | Diagonal with mid-landing |
| **Overworld** | Ex. 3 — Fall-Hazard Stair | Right (`7–8`) | Left (`1–2`) | Diagonal shift + `_` pitfall hazard |
| **Mini-Dungeon T1** | `T1-a` | Open / Left (`1–2`) | Left (`1–2`) | Top funnel into left shaft |
| **Mini-Dungeon T1** | `T1-b` | Left (`1–2`) | Right (`11–12`) | Switchback shaft (Left → Right) |
| **Mini-Dungeon T1** | `T1-c` | Right (`11–12`) | Left (`1–2`) | Switchback shaft (Right → Left) |
| **Mini-Dungeon T1** | `T1-d` | Left (`1–2`) | Right (`11–12`) | Wide-chamber switchback (Left → Right) |
| **Mini-Dungeon T1** | `T1-e` | Open / Right (`11–12`) | Right (`11–12`) | Top funnel into right shaft |
| **Mini-Dungeon T1** | `T1-f` | Right (`11–12`) | Left (`1–2`) | Tight switchback (Right → Left) |
| **Mini-Dungeon T2** | `T2-a` | Open | Center (`4–5`) | Open room to center stair |
| **Mini-Dungeon T2** | `T2-b` | Center (`4–5`) | Dual (`1–2`, `7–8`) | Center-to-Twin split |
| **Mini-Dungeon T2** | `T2-c` | Dual (`1–2`, `7–8`) | Open | Twin stair rejoin to open room |
| **Mini-Dungeon T3** | `T3-b` | Left (`1–2`) | Right (`7–8`) | Compact S-bend ledge drop |
| **Mini-Dungeon T4** | `T4-b` | Dual (`1–2`, `13–14`) | Open | Wide gallery dual side-stair cap |
| **Mini-Dungeon T4** | `T4-c` | Center (`7–8`) | Open | Wide gallery center stair cap |
| **Mini-Dungeon T5** | `T5-a` | Open | Right (`11–12`) | Offset vault entry (right alcove) |
| **Mini-Dungeon T5** | `T5-b` | Right (`11–12`) | Left (`1–2`) | Double offset vault (Right → Left) |
| **Mini-Dungeon T5** | `T5-c` | Left (`1–2`) | Left (`1–2`) | Offset vault (left alcove, left exit) |
| **Mini-Dungeon T5** | `T5-d` | Right (`11–12`) | Right (`11–12`) | Offset vault (right alcove, right exit) |
| **Mini-Dungeon T5** | `T5-e` | Left (`1–2`) | Right (`11–12`) | Double offset vault (Left → Right) |
| **Mini-Dungeon T5** | `T5-f` | Open | Left (`1–2`) | Offset vault entry (left alcove) |

---

## 3. Overworld Stair Prefabs

### Ex. 1 — Long Diagonal Stair (`10×7`)
*Seam: Top Right (`7–8`) → Bottom Left (`1–2`)*
```text
#######//#
######//##
#####//###
####//####
###//#####
##//######
#//#######
```

### Ex. 2 — Diagonal Stair with Mid-Landing (`10×7`)
*Seam: Top Right (`7–8`) → Bottom Mid-Right (`4–5`)*
```text
#######//#
#....#//##
#....//###
#//#######
##//######
###//#####
####//####
```

### Ex. 3 — Diagonal Stair with Fall Hazard (`10×7`)
*Seam: Top Right (`7–8`) → Bottom Left (`1–2`) · Adjacent `_` (`chasm`) turns Inertia knockback (`Δv = J / m_eff`) into an environmental hazard.*
```text
#######//#
######//_#
#####//__#
####//___#
###//____#
##//_____#
#//#######
```

---

## 4. Mini-Dungeon Stair Prefabs

### Type 1 — Switchback Side-Run Connectors (`14×7–8`)

#### `T1-a` (Top Funnel → Left Shaft)
```text
##############
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#//;;;;;;;;;;#
#//;;;;;;;;;;#
#//#;;;;;;;;;#
#//#;;;;;;;;;#
#//###########
```

#### `T1-b` (Left Shaft → Right Shaft)
```text
#//###########
#//#;;;;;;;;;#
#//#;;;;;;;;;#
#//;;;;;;;;//#
#//;;;;;;;;//#
#;;;;;;;;;#//#
#;;;;;;;;;#//#
###########//#
```

#### `T1-c` (Right Shaft → Left Shaft)
```text
###########//#
#;;;;;;;;;#//#
#;;;;;;;;;#//#
#;;;;;;;;;;//#
#;;;;;;;;;;//#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#//###########
```

#### `T1-d` (Left Shaft → Right Shaft, Wide Chamber)
```text
#//###########
#//#;;;;;;;;;#
#//;;;;;;;;;;#
#//;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
###########//#
```

#### `T1-e` (Top Funnel → Right Shaft)
```text
##############
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;//#
#;;;;;;;;;;//#
#;;;;;;;;;#//#
#;;;;;;;;;#//#
###########//#
```

#### `T1-f` (Right Shaft → Left Shaft, Tight Switchback)
```text
###########//#
#;;;;;;;;;#//#
#;;;;;;;;;#//#
#//;;;;;;;;//#
#//;;;;;;;;//#
#//#;;;;;;;;;#
#//#;;;;;;;;;#
#//###########
```

---

### Type 2 — Center-to-Twin Split Connectors (`10×6–8`)

#### `T2-a` (Open → Center Stair)
```text
##########
#;;;;;;;;#
#;;;;;;;;#
#;;;;;;;;#
#;;#//#;;#
#;;#//#;;#
####//####
```

#### `T2-b` (Center Stair → Twin Split)
```text
####//####
#;;#//#;;#
#;;#//#;;#
#;;;;;;;;#
#;;;;;;;;#
#//#;;#//#
#//#;;#//#
#//####//#
```

#### `T2-c` (Twin Split → Open)
```text
#//####//#
#//#;;#//#
#//#;;#//#
#;;;;;;;;#
#;;;;;;;;#
##########
```

---

### Type 3 — Compact S-Bend Ledge Connector (`10×6`)

#### `T3-b` (Left → Right S-Bend)
```text
#//#;;;;;#
#//#######
#;;;;;;;;#
#;;;;;;;;#
#######//#
#;;;;;#//#
```

---

### Type 4 — Wide Gallery Cap Connectors (`16×3`)

#### `T4-b` (Dual Side Stairs → Open Gallery)
```text
#//##########//#
#//;;;;;;;;;;//#
#;;;;;;;;;;;;;;#
```

#### `T4-c` (Center Stair → Open Gallery)
```text
#######//#######
#;;;;;;//;;;;;;#
#;;;;;;;;;;;;;;#
```

---

### Type 5 — Offset Citadel Vault Connectors (`14×11–20`)

#### `T5-a` (Open → Right Vault Exit)
```text
##############
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;#######
#;;;;;;#;;;;;#
#;;;;;;#;;;;;#
#;;;;;;#//#//#
#;;;;;;#//#//#
#;;;;;;;;;#//#
#;;;;;;;;;#//#
###########//#
```

#### `T5-b` (Right Vault → Left Vault)
```text
###########//#
#;;;;;;;;;#//#
#;;;;;;;;;#//#
#;;;;;;#//#//#
#;;;;;;#//#//#
#;;;;;;#;;;;;#
#;;;;;;#;;;;;#
#;;;;;;#######
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#######;;;;;;#
#;;;;;#;;;;;;#
#;;;;;#;;;;;;#
#//#//#;;;;;;#
#//#//#;;;;;;#
#//#;;;;;;;;;#
#//#;;;;;;;;;#
#//###########
```

#### `T5-c` (Left Vault → Left Exit)
```text
#//###########
#//#;;;;;;;;;#
#//#;;;;;;;;;#
#//#//#;;;;;;#
#//#//#;;;;;;#
#;;;;;#;;;;;;#
#;;;;;#;;;;;;#
#######;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;###########
```

#### `T5-d` (Right Vault → Right Exit)
```text
###########//#
#;;;;;;;;;#//#
#;;;;;;;;;#//#
#;;;;;;#//#//#
#;;;;;;#//#//#
#;;;;;;#;;;;;#
#;;;;;;#;;;;;#
#;;;;;;#######
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
###########;;#
```

#### `T5-e` (Left Vault → Right Vault)
```text
#//###########
#//#;;;;;;;;;#
#//#;;;;;;;;;#
#//#//#;;;;;;#
#//#//#;;;;;;#
#;;;;;#;;;;;;#
#;;;;;#;;;;;;#
#######;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;#######
#;;;;;;#;;;;;#
#;;;;;;#;;;;;#
#;;;;;;#//#//#
#;;;;;;#//#//#
#;;;;;;;;;#//#
#;;;;;;;;;#//#
###########//#
```

#### `T5-f` (Open → Left Vault Exit)
```text
##############
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#;;;;;;;;;;;;#
#######;;;;;;#
#;;;;;#;;;;;;#
#;;;;;#;;;;;;#
#//#//#;;;;;;#
#//#//#;;;;;;#
#//#;;;;;;;;;#
#//#;;;;;;;;;#
#//###########
```

---

## 5. Authoring Checklist
* Confirm `/` (or preferred unused character) is collision-free via `getMasterAsciiCharacterRegistry()` before creating `src/cartridges/orion/database/world/global/biomes/general/tiles/volumetric_stair.ts`.
* For **Ex. 3**, define pitfall (`_`) recovery behavior (damage + respawn at nearest landing vs. instant death).
* For **Ex. 1–3** diagonal runs, apply forgiving corner-sliding on `/` tiles so the pilot mech moves smoothly across sawtooth `#` edges.