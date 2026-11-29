# Project Orion — Master Feats & Martial Codices Reference (`v2.0 Architecture`)

> **Catalog Summary (`104 Total Nodes + 1 Bespoke Legendary Override`):**
> - **Shared System Trees (`Trees 0–5` — `71 Nodes`):** Mech hardware, chassis physics, load capacity (`+WT`), barrier modulation, reactor thermal routing, optics/cloaking, and hardpoint bus wiring.
> - **Cross-Weapon Martial Techniques (`Bucket A` — `15 Nodes`):** Pilot combat maneuvers, directional parries, cleaves, and positional weapon geometry gated by basic weapon geometry (`no stance lock`).
> - **Folk-Hero Martial Codices (`Bucket B` — `18 Stances + 1 Bespoke Override`):** Weapon-family and historical-archetype combat stances (`[R2]` / `Action 2` posture overrides).

---

## Section 1 — Core Architectural Laws (`Rules P-01 through P-11`)

1. **Budget & Progression (`Rule P-01` & `Rule P-03`):**
   * Pilots earn **1 Feat Slot per level** up to a maximum of **20 socketed feats at Level 20**.
   * **Tier V Apex Cap (`Rule P-03`):** A single build may socket **at most 2 Tier V Apex nodes** across all trees and techniques combined.
   * **Typical Build Investment:** A complete Level 20 build invests in **1 Folk-Hero Martial Codex** (`1–2` feats) plus **3 to 5 Shared System Trees** (`4–6` feats each) to fill its 20-feat budget.
2. **Universal Unlock & Equip Law (`Rule P-09`):**
   * **Every feat and stance unlocks (via Combat Discipline Level + Gemstones) and sockets freely regardless of currently equipped gear.**
   * Hardware, load-bracket, and weapon-geometry gates govern **only when a feat's active or passive effect functions in the field**. Nodes whose hardware gate is not met remain socketed as `DORMANT`.
3. **Two Reference System Paradigms (`Rule P-10`):**
   * **Equipment Manipulation (`Tree 0` Paradigm):** Active state/event triggers modifying how equipped hardware (thrusters, shields, reactors, cloaks, phase modules, optics, gimbals) behaves under specific combat or telemetry conditions.
   * **Passive Structural / Bus Architecture (`Tree 1` Paradigm):** Permanent chassis load/bracing or hardpoint wiring modifications with **no activation trigger**—applying whenever the compatible frame or hardpoint state is present.
4. **Literal Functional Causality & No Stat Padding (`Rule P-11`):**
   * Every node performs the physical mechanism its name describes. Arbitrary flat stat bonuses (`+20% DR`, `+50% speed`, `+12 Shield`) are prohibited.
   * **No Compounding Equipment Drawbacks:** Running lighter armor or lighter weapons on a heavier frame already carries its own equipment trade-off (lower `DUR / RTG / THR` and lower impulse $J$), so retroactive handling nodes add **zero extra feat penalties**.
5. **Zero RNG Criticals & Deterministic Geometry (`Rule P-05` & `Rule P-08`):**
   * No probabilistic critical-hit rolls exist. Precision payoffs trigger strictly on deterministic spatial geometry (`tip/edge` sweetspot arcs, rear $120^\circ$ blind arcs, timed parry frames, or combo finisher windows).
   * Multiplicative damage/output ramps are strictly clamped to prevent exponential scaling (`Rule P-08`).
6. **Single Active Stance Rule (`Rule P-12`):**
   * A pilot may unlock multiple Folk-Hero Martial Codices, but **only one active Combat Stance (`[R2]` / `Action 2` posture override) can be engaged at a time** to prevent conflicting grip or block animations.

---

## Section 2 — Legacy Deprecation & Save-Migration Ledger

All legacy Core Feats (`Sections 8.1–8.5` of `README (8).md`) and `18 Selective Chains (C-01..C-18)` are superseded by this v2.0 architecture:

### 2.1 Retired Selective Chains (`C-01` through `C-18`)
| Legacy Chain | Legacy Archetype Focus | Disposition / Migration Target |
| :--- | :--- | :--- |
| **`C-01`** | *Guardian's Rush / Booster Evasion* | **Retired** $\rightarrow$ Migrated into **Tree 0 (`Mobility`)** (`Dynamic Engagement`, `Dash Strike`, `Guardian's Dash`). |
| **`C-02`** | *Shadow Siphon / Veil of Mercy* | **Retired** $\rightarrow$ Migrated into **Tree 4A (`Optics & Masking`)** + **`M-09 Backstab Mastery`**. |
| **`C-03`** | *Spectral Volley / Off-Hand Deflection* | **Retired** $\rightarrow$ Migrated into **Tree 4A/4B (`Optics & Masking`)** + **`M-03 Off-Hand Deflection`**. |
| **`C-04`** | *Arcane Annihilation / Anchored Focus* | **Retired** $\rightarrow$ Clamped (`Rule P-08`) and migrated into **Tree 5B (`Stationary Gimbal Lock` & `Judgment Convergence`)**. |
| **`C-05`** | *Martyrdom Transcendent* | **Retired** $\rightarrow$ Made solo-viable and migrated into **Tree 3B (`Sacrificial Core Routing`)**. |
| **`C-06`** | *Salvo Link / Twin-Link* | **Retired** $\rightarrow$ Migrated into **Tree 5A (`Hardpoint Bus Wiring`)** (`5.A1`, `5.A2`, `5.A3`). |
| **`C-07`** | *Core Overclock / Momentum Guard* | **Retired** $\rightarrow$ Split cleanly across **Tree 0 (`Mobility`)**, **Tree 3A (`High-Heat Overclock`)**, and **`M-01 Shield Charge`**. |
| **`C-08`** | *Hardening Light / Radiant Ward* | **Retired** $\rightarrow$ Migrated into **Tree 0 (`Radiant Dash`)**, **Tree 2B (`Barrier Modulation`)**, and **`M-06 Radiant Cleave`**. |
| **`C-09`** | *Unyielding Bulwark / Siege Stability* | **Retired** $\rightarrow$ Migrated into **Tree 1 (`Heavy Frame`)**, **Tree 2A (`Chassis Bracing`)**, and **`M-02 / M-04`**. |
| **`C-10`** | *Avalanche Surge / Suppression Chainfire* | **Retired** $\rightarrow$ Migrated into **Tree 5B (`Suppression Lock-On Tracker`)**. |
| **`C-11`** | *Multi-Lock Array / Disruption Field* | **Retired** $\rightarrow$ Orphan `"Interference launcher"` fixed; migrated into **Tree 5B (`Interference Chaff` & `Multi-Target Painting`)**. |
| **`C-12`** | *Cleave Suppression / Overload Cleave* | **Retired** $\rightarrow$ Extracted into **Martial Techniques (`M-05`, `M-07`, `M-08`)**. |
| **`C-13`** | *Judgment Battery / Radiant Barrage* | **Retired** $\rightarrow$ Migrated into **Tree 5B (`Multi-Target Painting` & `Judgment Convergence Array`)**. |
| **`C-14`** | *Siege Ward / Stabilizer Pulse* | **Retired** $\rightarrow$ Migrated into **Tree 2 (`Impact & Barrier Routing` & `Projection Dome Coupler`)**. |
| **`C-15`** | *Phantom Shroud / Shadow Step* | **Retired** $\rightarrow$ Migrated into **Tree 0 (`Shadow Step`, `Phase Step`)** + **`M-11 Perfect Ambush`**. |
| **`C-16`** | *Quantum Assassin / Vital Strike* | **Retired** $\rightarrow$ RNG crit removed; extracted into **Martial Techniques (`M-10`, `M-12`, `M-13`, `M-14`)**. |
| **`C-17`** | *Void Strike / Phase Shot* | **Retired** $\rightarrow$ Migrated into **Tree 4B (`Phase-Tuned Bore Emitter` & `Void-Piercing Ballistics`)** + **`M-15 Phantom Sniper`**. |
| **`C-18`** | *Infinite Wellspring / Radiant Overflow* | **Retired** $\rightarrow$ Migrated into **Tree 3B (`Cool-State Overflow & Conduit Loop`)**. |

### 2.2 Superseded Legacy Rules & Standalones
* **Generic `+22 WT` System Feat Rule (`Sections 4.5 & 4.6`):** Superseded by **Tree 1 (`1.0 Light +12 WT` $\rightarrow$ `2.0 Medium +20 WT` $\rightarrow$ `3.0 Heavy +28 WT` $\rightarrow$ `4.0 Super-Heavy +36 WT`)**.
* **`Unfaltering` (`Tier IV`):** Deprecated; arbitrary CC immunity replaced by **Tree 1 (`3.1 / 4.1` Stability `S`)** and **Tree 2A (`2.V1 Unyielding Anchor`)**.
* **`Surgical Precision` & `Mercy Strike` (`RNG Crit` nodes):** Deprecated per `Rule P-05`; replaced by **Tree 4 (`4.0 Multispectral Sensor Bus`)** and **`M-10 Assassinate` / `M-12 Vital Strike`**.

---

## Section 3 — Shared System Trees (`Trees 0–5` · `71 Nodes`)

### Tree 0 — Mobility & Thrusters (`Equipment Manipulation · 15 Nodes`)

> **Paradigm:** Equipment Manipulation (`Tree 0` Reference Standard). Nodes unlock/socket freely and modify equipped Mobility Kits / Thrusters in the field.

#### Tier I — Thruster & Maneuver Foundations
* **`0.1` Dynamic Engagement** (`1` Gem · Legacy `C-01`)
  * **Hardware Gate:** Any Mobility / Booster Kit.
  * **Effect:** Grants brief invulnerability frames (`i-frames`) during Booster Dash (`[B]`).
  * **Trade-Off:** `+2` Reactor Heat per dash.
* **`0.2` Momentum Guard** (`1` Gem · Legacy `C-07`)
  * **Hardware Gate:** Any Mobility / Booster Kit.
  * **Effect:** Grants stagger resistance while boosting (`[B]`).
  * **Trade-Off:** `-10%` directional turn rate during boost.
* **`0.3` Radiant Dash** (`1` Gem · Legacy `C-08`)
  * **Hardware Gate:** Mobility Kit + `Mana` Reactor.
  * **Effect:** Booster Dash leaves a radiant shimmer (`+Stagger Resistance`) and blinds adjacent enemies (`1.0s`).
  * **Trade-Off:** `+4` Reactor Heat per dash.
* **`0.4` Shadow Step** (`1` Gem · Legacy `C-15`)
  * **Hardware Gate:** Mobility Kit + `Cloak` Auxiliary (`VX Eclipse`).
  * **Effect:** Booster Dash triggers brief optical invisibility (capped at max stealth window).
  * **Trade-Off:** Breaks immediately if an attack or heavy weapon input is triggered.

#### Tier II — Thruster Vectoring & Tactical Evasion
* **`0.5` Artillery Assist** (`2` Gems)
  * **Hardware Gate:** Any Mobility / Booster Kit.
  * **Effect:** Pulses micro-thrusters during ranged firing to counter backward recoil impulse ($J_{\text{ranged}}$) while gliding.
  * **Trade-Off:** Generates `+2` Reactor Heat per volley.
* **`0.6` Shock Dampening** (`2` Gems)
  * **Hardware Gate:** Any Mobility / Booster Kit.
  * **Effect:** Thruster counter-fire reduces knockback displacement ($\Delta v$) and prevents grounded knockdown on moderate impacts.
  * **Trade-Off:** Consumes `+0.15s` Booster Dash recharge delay when triggered.
* **`0.7` Deft Advance** (`2` Gems)
  * **Hardware Gate:** Any Mobility / Booster Kit.
  * **Effect:** Dashing directly toward a locked target ($\mu > 0$) increases closing speed and preserves directional charge mass into your first melee strike.
  * **Trade-Off:** Off-axis lateral dashes ($\mu = 0$) cover `-12%` distance.
* **`0.8` Backstep** (`2` Gems)
  * **Hardware Gate:** Any Mobility / Booster Kit.
  * **Effect:** Tapping `[B]` with neutral or backward stick input executes a low-heat reverse hop (`0.14s`) that preserves forward facing and guard direction.
  * **Trade-Off:** Grants shorter `i-frames` (`0.08s`) than a full directional dash.

#### Tier III — Phase & Wake Manipulation
* **`0.9` Wake Stabilizer** (`2` Gems)
  * **Hardware Gate:** Any Mobility / Booster Kit.
  * **Effect:** Eliminates post-dash sliding drift (`zero inertia overshoot`), allowing instant directional reversal or stationary ($\mu = 0$) focus immediately out of a dash.
  * **Trade-Off:** Removes post-dash momentum carry into melee lunges.
* **`0.10` Phase Step** (`2` Gems · Legacy `C-15`)
  * **Hardware Gate:** Mobility Kit + `Phase` Auxiliary.
  * **Effect:** Dashing through an enemy attack during `i-frames` triggers `2.0s` of stealth and cleanses `1` active debuff.
  * **Trade-Off:** `+2.0s` cooldown penalty if dash is triggered while overheated ($\ge 75\%$ Heat).
* **`0.11` Phase Traversal** (`2` Gems)
  * **Hardware Gate:** Mobility Kit + `Phase` Auxiliary.
  * **Effect:** Booster Dash passes cleanly through hostile mech collision boxes and low terrain barriers without body-blocking.
  * **Trade-Off:** `+6` Reactor Heat per phase dash.
* **`0.12` Dash Strike** (`2` Gems)
  * **Hardware Gate:** Any Mobility / Booster Kit.
  * **Effect:** Inputting `Action 1` during a Booster Dash cancels remaining dash frames directly into a high-velocity lunging attack.
  * **Trade-Off:** Cancels remaining dash `i-frames` immediately upon attack input.

#### Tier IV / V Apex — Thruster Capstones (`Counts toward Rule P-03 Max 2 Apex Cap`)
* **`0.13` Guardian's Dash** (`2` Gems · Legacy `C-01`)
  * **Hardware Gate:** Mobility Kit + Layer 1 Energy Shield.
  * **Effect:** Boosting through enemies emits a shield pulse that stuns for `1.5s` and restores Layer 1 Shields (`10s` CD).
  * **Trade-Off:** `+10` Reactor Heat on pulse discharge.
* **`0.14` Siege Outrigger** (`3` Gems)
  * **Hardware Gate:** Mobility Kit + Heavy Load ($\ge 66\%$).
  * **Effect:** Downward thruster vectoring pins the chassis during stationary ($\mu = 0$) firing, preventing recoil pushback without retracting leg struts.
  * **Trade-Off:** Generates `+3` Reactor Heat/sec while thruster-pinned.
* **`0.15` Inertia Management / Slipstream Capstones** (`3` Gems · *Includes `Dark Matter Shift`, `Consecrated Slipstream`, and `Phase Echo` reactor variants*)
  * **Hardware Gate:** Mobility Kit (`+ Ether / Mana / Cloak` respectively).
  * **Effect:** Continuous boost (`Hold [B]`) vents `-4` Heat/sec at cruising speed (`Inertia Management`), pulls projectiles into a gravity wake (`Dark Matter Shift`), leaves a shield-regenerating trail (`Consecrated Slipstream`), or projects a `1.5s` holographic lock-decoy (`Phase Echo`).
  * **Trade-Off:** `+8` to `+12` upfront ignition Heat or `-10%` top continuous boost velocity.

---

### Tree 1 — Frame Loading & Equipment Clearance (`Passive Structural Mods · 12 Nodes`)

> **Paradigm:** Passive Structural Frame Modifications (`Tree 1` Reference Standard). No activation triggers. Any pilot can equip any weight class out of the box; the **Spine (`1.0–4.0`)** raises Max Equip Load (`+WT`), while **Optional Specialization Leaves (`.1 Armor`, `.2 Weapons`)** provide dedicated structural tuning (`1.00×` baseline) plus **diminishing-return handling improvements** on lighter weight classes (`100%` $\rightarrow$ `50%` $\rightarrow$ `25%`) with **zero compounding penalties** on lighter gear.

```text
1.0 Light Frame (Tier I Root · +12 WT Max Load)
├── 1.1 Light Armor (Tier II · Light Armor Articulation & Sub-Armor Weight Reduction)
└── 1.2 Light Weapons (Tier II · 5–8 WT Weapon Handling & Sub-Light Swap Zero)

2.0 Medium Frame (Tier II · Requires 1.0 · +20 WT Max Load · Retroactive Light Handling)
├── 2.1 Medium Armor (Tier III · Medium Plating Tuning & +2 Stability S on Light Armor)
└── 2.2 Medium Weapons (Tier III · 9–14 WT Weapon Tuning & -15% Recoil / +10% μ on Light Weapons)

3.0 Heavy Frame (Tier III · Requires 2.0 · +28 WT Max Load · Retroactive Medium/Light Handling)
├── 3.1 Heavy Armor (Tier IV · Heavy Plating Tuning & +4/+2 Stability S on Medium/Light Armor)
└── 3.2 Heavy Weapons (Tier IV · 15–19 WT Weapon Tuning & -15%/-8% Recovery / +12%/+6% J on Medium/Light)

4.0 Super-Heavy Frame (Tier IV Apex · Requires 3.0 · +36 WT Max Load · Retroactive Heavy/Medium/Light Handling)
├── 4.1 Super-Heavy Armor (Tier V Apex · Super-Heavy Threshold Tuning & +6/+3/+1.5 Stability S on Heavy/Med/Light)
└── 4.2 Super-Heavy Weapons (Tier V Apex · 20+ WT Weapon Tuning & -15%/-8%/-4% Recovery on Heavy/Med/Light)
```

| Node | Tier / Gems | Prerequisite | Max Load (`+WT`) | Structural Effect & Diminishing-Return Retroactive Handling | Structural Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **`1.0` Light Frame** | Tier I Root (`1` Gem) | None | **`+12 WT`** | Extends `Light` Load Bracket ceiling (`30%` $\rightarrow$ `35%`) at `1.00×` baseline. | `-2` base Stability (`S`) deadband from lightened struts. |
| **`1.1` Light Armor** | Tier II Leaf (`1` Gem) | `1.0` | — | Specializes joints for `Light` (`5–8 WT`) armor (`1.00×`); `-15%` effective WT on $\le 4\text{ WT}$ sub-armor. | *None* (lower `DUR/RTG/THR` is inherent). |
| **`1.2` Light Weapons** | Tier II Leaf (`1` Gem) | `1.0` | — | Specializes servos for `5–8 WT` weapons (`1.00×`); zero `[L]` swap delay on $\le 6\text{ WT}$ weapons. | *None* (lower impulse $J$ & range is inherent). |
| **`2.0` Medium Frame** | Tier II Spine (`1` Gem) | `1.0` | **`+20 WT`** *(+32 cum.)* | Carries `Medium` (`31%–65%`) loadouts at `1.00×`; **`Light` gear:** `-12%` effective WT & `-10%` swap delay. | `+2 WT` deadweight servo housing. |
| **`2.1` Medium Armor** | Tier III Leaf (`2` Gems) | `2.0` | — | Specializes mounts for `Medium` (`15–18 WT`) plating (`1.00×`); **`Light` armor:** `+2` Stability (`S`). | *None*. |
| **`2.2` Medium Weapons** | Tier III Leaf (`2` Gems) | `2.0` | — | Specializes servos for `9–14 WT` weapons (`1.00×`); **`Light` weapons:** `-15%` recoil & `+10%` charge $\mu$. | *None*. |
| **`3.0` Heavy Frame** | Tier III Spine (`2` Gems) | `2.0` | **`+28 WT`** *(+60 cum.)* | Carries `Heavy` (`66%–100%`) loadouts at `1.00×`; **`Medium`:** `-12%` WT & zero drag (**`Light`:** `-6%` WT). | Caps max Load Bracket speed bonus at `Medium`. |
| **`3.1` Heavy Armor** | Tier IV Leaf (`2` Gems) | `3.0` | — | Specializes struts for `Heavy` (`31–34 WT`) plating (`1.00×`); **`Medium`:** `+4` `S` (**`Light`:** `+2` `S`). | `+10%` Dash heat **only while wearing `Heavy` plating**. |
| **`3.2` Heavy Weapons** | Tier IV Leaf (`2` Gems) | `3.0` | — | Specializes actuators for `15–19 WT` weapons (`1.00×`); **`Medium`:** `-15%` recov / `+12%` $J$ (**`Light`:** `-8%` / `+6%`). | `+3` Heat per swing/salvo **only on `15–19 WT` weapons**. |
| **`4.0` Super-Heavy Frame** | Tier IV Apex (`2` Gems) | `3.0` | **`+36 WT`** *(+96 cum.)* | Carries `20+ WT` gear & `115%` load (`1.00×`); **`Heavy`:** cadence floor `-15%` & `-12%` WT (**`Med/Light`:** `-6%`/`-3%`). | Disables Stealth & `+12%` Dash heat **only when load $> 85\%$ or `20+ WT` equipped**. |
| **`4.1` Super-Heavy Armor** | Tier V Apex (`3` Gems) | `4.0` | — | Specializes superstructure for $\ge 75\%$ load (`1.00×`); **`Heavy`:** `+6` `S` (**`Med`:** `+3` `S`, **`Light`:** `+1.5` `S`). | `0.20s` brace exit lag **only while wearing `Heavy/Super-Heavy` plating**. |
| **`4.2` Super-Heavy Weapons** | Tier V Apex (`3` Gems) | `4.0` | — | Specializes mounts for `20+ WT` weapons (`1.00×`); **`Heavy`:** `-15%` recov / `+15%` $J$ (**`Med`:** `-8%`/`+8%`, **`Light`:** `-4%`/`+4%`). | Doubles `[L]` swap CD & `+5/+8` Heat **only on `20+ WT` weapons**. |

---

### Tree 2 — Structural & Barrier Systems (`Chassis Bracing & Layer 1 Shields · 11 Nodes`)

```text
2.0 Impact & Barrier Routing (Tier I Root · Layer 1 -> Layer 2 Overflow Fuse Delay)
├── Branch A: Physical Chassis Bracing (Tree 1 Paradigm · Passive Structural Mod)
│   ├── 2.A1 Shock-Absorber Struts (Tier II · Absorbs light grazing flinches mid-action)
│   ├── 2.A2 Outrigger Ground-Locks (Tier II · Stationary μ=0 anchor converts knockback to stagger)
│   │   └── 2.X1 Hydraulic Brace-Lock (Tier III Bridge · Requires 2.A2 OR Tree 1: 3.0 Heavy Frame)
│   │       └── 2.V1 Unyielding Anchor (Tier V Apex · Full displacement/knockdown immunity while anchored)
│   └── 2.A3 Sacrificial Plate Jettison (Tier II · Ejects ruined 0-DUR plating to purge corrosion & stagger)
└── Branch B: Barrier Field Modulation (Tree 0 Paradigm · Equipment Manipulation)
    ├── 2.B1 Frequency-Tuned Emitter (Tier II · Ricochets oblique energy fire > 45° off-center)
    ├── 2.B2 Capacitor Bypass Relay (Tier II · Removes post-break shield lockout; vents initiate recharge)
    │   └── 2.X2 Thermal-to-Barrier Shunt (Tier III Bridge · Requires 2.B2 OR Tree 3: 3.0 Reactor Root)
    └── 2.B3 Projection Dome Coupler (Tier II · Expands Layer 1 envelope into 3.5m ward field)
        └── 2.V2 Reactive Barrier Discharge (Tier V Apex · Shield shatter triggers 4.0m radial knockback pulse)
```

| Node | Tier / Paradigm | Hardware / State Gate | Literal Mechanical Behavior | Physical Trade-Off |
| :--- | :--- | :--- | :--- | :--- |
| **`2.0` Impact & Barrier Routing** | Tier I Root (`1` Gem) | Layer 1 Shields break from a single hit | Clips single-hit Layer 1 Shield spillover damage with a `0.15s` fuse delay instead of bleeding straight into Layer 2 Armor on the same frame. | Adds `0.15s` delay before Shield Overload recovery begins. |
| **`2.A1` Shock-Absorber Struts** | Tier II Passive (`1` Gem) | Wearing `Medium` or `Heavy` plating | Hydraulic limb dampers absorb light grazing impacts (`flinch` tier) so draws, reloads, and combo steps are not interrupted. | Slows post-dodge recovery by `+0.06s`. |
| **`2.A2` Outrigger Ground-Locks** | Tier II Passive (`1` Gem) | Stationary ($\mu = 0$ for `0.65s`) | Drives mechanical ground-locks into terrain, converting incoming `knockback` hits into stationary `stagger`. | Retracting ground-locks adds `0.20s` movement startup lag. |
| **`2.A3` Sacrificial Plate Jettison** | Tier II Passive (`1` Gem) | Layer 2 Armor reaches `0 DUR` | Explosive bolts jettison ruined exterior plating, immediately clearing active corrosion/acid DoTs and resetting stagger. | Leaves Layer 2 Armor at `0 DUR` until repaired. |
| **`2.X1` Hydraulic Brace-Lock** | Tier III Bridge (`2` Gems) | `2.A2` **OR** `Tree 1: 3.0`; stationary ($\mu = 0$) | Locks chassis joints into ground-locks while firing heavy ordnance or bracing a shield, eliminating backward recoil push. | Caps torso turn rate at `50%` speed while locked. |
| **`2.V1` Unyielding Anchor** | Tier V Apex (`3` Gems) | `2.X1`; active while ground-locked ($\mu = 0$) | Renders chassis completely immune to `knockback`, `knockdown`, and grapple/pull displacement from any source. | Thruster Dash (`[B]`) cannot trigger until breaking stance. |
| **`2.B1` Frequency-Tuned Emitter** | Tier II Equip Manip (`1` Gem) | Equipped Layer 1 Shield Emitter | Modulates shield envelope so incoming energy beams/pulses striking at oblique angles ($> 45^\circ$ off-center) ricochet off the barrier. | Direct frontal energy hits ($\le 45^\circ$) add `+3` Reactor Heat. |
| **`2.B2` Capacitor Bypass Relay** | Tier II Equip Manip (`1` Gem) | Equipped Layer 1 Shield Emitter | Eliminates mandatory post-shatter lockout; shield recharge initiates after `1.5s` without hits or immediately upon manual heat vent. | Shield recharge rate is halved while gliding at full speed. |
| **`2.B3` Projection Dome Coupler** | Tier II Equip Manip (`1` Gem) | Equipped Shield Emitter or `Ward` auxiliary | Expands Layer 1 barrier envelope into a `3.5m` spherical ward that intercepts projectiles aimed at flanking angles or nearby allies. | Wider surface area generates `+2` Heat/sec while projected. |
| **`2.X2` Thermal-to-Barrier Shunt** | Tier III Bridge (`2` Gems) | `2.B2` **OR** `Tree 3: 3.0`; shields $< 25\%$ | Opens an emergency thermal conduit that vents active Reactor Heat directly into rebuilding depleted Layer 1 Shields. | Cannot trigger if Reactor Heat is in critical overheat ($\ge 90\%$). |
| **`2.V2` Reactive Barrier Discharge** | Tier V Apex (`3` Gems) | `2.B1` **OR** `2.X2`; Layer 1 Shield shatter | Collapsing barrier discharges a `4.0m` radial shockwave that knocks back adjacent attackers and interrupts melee combos (`20s` reset). | Triggers an immediate `+15` Reactor Heat spike. |

---

### Tree 3 — Reactor Thermal & Output Regulation (`Overclock & Cool-State Conduits · 11 Nodes`)

```text
3.0 Thermal & Flux Manifold (Tier I Root · Expands High-Heat & Cool-State Control)
├── Branch A: High-Heat Overclock Loop (Tree 0 Paradigm · Heat >= 65% Band)
│   ├── 3.A1 Emergency Louver Dump (Tier II · Venting at >= 65% Heat blasts a 3.5m thermal stagger wave)
│   ├── 3.A2 Arc-Flash Feedback Bus (Tier II · High-heat attacks >= 65% infuse hits with Arc/Thermal bleed)
│   │   └── 3.X1 Capacitor-Thermal Feedback (Tier III Bridge · Requires 3.A2 OR Tree 2: 2.B2)
│   └── 3.A3 Over-Torque Drive Relay (Tier II · Sustains weapon cadence at 80%–99% Heat without throttling)
│       └── 3.V1 Controlled Meltdown Core (Tier V Apex · Delays Overheat shutdown by 3.0s at 100% Heat)
└── Branch B: Cool-State Overflow & Conduit Loop (Tree 0 Paradigm · Heat <= 25% Band)
    ├── 3.B1 Surplus Flux Condenser (Tier II · Venting below 25% Heat converts excess flux into Repair pulses)
    ├── 3.B2 Conduit Grounding Field (Tier II · Stationary venting projects a 4.0m status-purging ground field)
    │   └── 3.X2 Sacrificial Core Routing (Tier III Bridge · Redirects Layer 2 DUR integrity into emergency heat dump)
    └── 3.B3 Harmonic Resonance Link (Tier II · Extends restoration/ward pulses across linked chassis & allies)
        └── 3.V2 Infinite Wellspring Manifold (Tier V Apex · Zero heat generation for 4.0s after a full cool-down cycle)
```

| Node | Tier / Paradigm | Hardware / State Gate | Literal Mechanical Behavior | Physical Trade-Off |
| :--- | :--- | :--- | :--- | :--- |
| **`3.0` Thermal & Flux Manifold** | Tier I Root (`1` Gem) | Equipped Reactor (`Ichor / Mana / Ether`) | Displays exact `Cool` ($\le 25\%$) and `Overclock` ($\ge 65\%$) thresholds and cuts manual vent startup delay by `-20%`. | Increases passive ambient heat retention by `+1` Heat/sec in hot biomes. |
| **`3.A1` Emergency Louver Dump** | Tier II Equip Manip (`1` Gem) | Manual vent while Reactor Heat $\ge 65\%$ | Opens lateral radiator louvers to dump `30` Heat instantaneously as a `3.5m` forward thermal blast that staggers close attackers. | Locks thruster boost for `0.60s` during louver purge. |
| **`3.A2` Arc-Flash Feedback Bus** | Tier II Equip Manip (`1` Gem) | Attacking while Reactor Heat $\ge 65\%$ | Routes excess reactor voltage into weapon bus rails, adding thermal/arc `DUR` bleed to hits without inflating raw base damage. | Adds `+2` extra Heat per attack while active. |
| **`3.A3` Over-Torque Drive Relay** | Tier II Equip Manip (`1` Gem) | Operating in `80%–99%` Heat band | Bypasses thermal safety governors so weapon swing cadence and thruster response suffer zero high-heat sluggishness. | Taking a heavy hit in `80%–99%` Heat triggers immediate Overheat. |
| **`3.X1` Capacitor-Thermal Feedback** | Tier III Bridge (`2` Gems) | `3.A2` **OR** `Tree 2: 2.B2`; vent at $\ge 65\%$ Heat | Converts `25%` of vented Reactor Heat directly into Layer 1 Shield capacity. | Halves shield regeneration while Reactor Heat is below `30%`. |
| **`3.V1` Controlled Meltdown Core** | Tier V Apex (`3` Gems) | `3.A1` **OR** `3.A3`; hits `100%` Overheat | Overrides emergency shutdown for `3.0s`, allowing zero-cost weapon/thruster operation before venting all heat in a `5.0m` shockwave. | Inflicts `12` self-`DUR` thermal scorch to Layer 2 Armor after `3.0s`. |
| **`3.B1` Surplus Flux Condenser** | Tier II Equip Manip (`1` Gem) | Vent or restoration while Heat $\le 25\%$ | Channels surplus cool-state reactor headroom into a targeted Layer 2 `DUR` repair pulse. | Temporarily raises Reactor Heat by `+18` upon discharge. |
| **`3.B2` Conduit Grounding Field** | Tier II Equip Manip (`1` Gem) | Stationary ($\mu = 0$) vent at $\le 25\%$ Heat | Grounds excess flux into a `4.0m` zone for `6.0s` that strips `Corrosion`, `Shock`, and `Thermal` debuffs and accelerates heat dissipation. | Requires a `0.50s` stationary grounding animation. |
| **`3.B3` Harmonic Resonance Link** | Tier II Equip Manip (`1` Gem) | Equipped `Scepter`, `Ward`, or `Sanctum` coreplate | Mirrors `40%` of self-targeted barrier or `DUR` repair pulses onto linked allies within `6.0m`. | Increases restoration heat cost by `+4` Heat per pulse. |
| **`3.X2` Sacrificial Core Routing** | Tier III Bridge (`2` Gems) | `3.B1` **OR** `Tree 2: 2.A3`; Layer 2 $\ge 20\text{ DUR}$ | Sacrifices `15` Layer 2 Armor `DUR` to immediately purge `50` Reactor Heat and grant an instant barrier pulse. | Cannot trigger if Layer 2 Armor is below `20 DUR`. |
| **`3.V2` Infinite Wellspring Manifold** | Tier V Apex (`3` Gems) | `3.B2` **OR** `3.B3`; vent $\ge 75\% \rightarrow \le 15\%$ | Locks Reactor Heat at `0` generation for `4.0s` (`18s` CD), enabling uninterrupted salvo or restoration output. | After the `4.0s` window, passive cooling is halved for `6.0s`. |

---

### Tree 4 — Optics, Telemetry & Signature Masking (`Cloak, Phase & Geometry · 11 Nodes`)

```text
4.0 Multispectral Sensor Bus (Tier I Root · Target Contour & Weak-Arc Telemetry)
├── Branch A: Thermal & Optical Signature Masking (Tree 0 Paradigm · Cloak Generators)
│   ├── 4.A1 Low-Emission Baffle Shroud (Tier II · Suppresses heat-plume break while gliding under Cloak)
│   ├── 4.A2 Suppressor Firing Gate (Tier II · Firing 1 silent/light attack keeps Cloak active for 0.8s)
│   │   └── 4.X1 Ghost-Step Thruster Link (Tier III Bridge · Requires 4.A2 OR Tree 0: Dark Matter Shift)
│   └── 4.A3 Scavenger Flux Siphon (Tier II · Downed targets within 5m vent heat & refresh Cloak capacitor)
│       └── 4.V1 Reaper's Shroud Protocol (Tier V Apex · Takedowns re-engage Optical Camo automatically)
└── Branch B: Phase-Shift & Trajectory Geometry (Tree 0 Paradigm · Phase Modules & Optics)
    ├── 4.B1 Phase-Tuned Bore Emitter (Tier II · Ranged shots pierce thin cover & partial shields)
    ├── 4.B2 Refractive Afterimage Decoy (Tier II · Breaking stealth leaves a stationary thermal decoy for 2.5s)
    │   └── 4.X2 Dimensional Sight-Line (Tier III Bridge · Highlights occluded targets through walls within 18m)
    └── 4.B3 Spectral Volley Splitter (Tier II · Splits single heavy ranged shots into phased multi-angle arcs)
        └── 4.V2 Void-Piercing Ballistics (Tier V Apex · Full-charge shots ignore target armor RTG deflection)
```

| Node | Tier / Paradigm | Hardware / State Gate | Literal Mechanical Behavior | Physical Trade-Off |
| :--- | :--- | :--- | :--- | :--- |
| **`4.0` Multispectral Sensor Bus** | Tier I Root (`1` Gem) | Equipped `Head` Optics (`Recon / Tactical / Sensory`) | Highlights exact weapon sweetspot arcs (`tip/edge` geometry) and target Armor `RTG` weak zones on HUD telemetry. | Adds `+1` passive Reactor Heat/sec while high-gain HUD overlay is active. |
| **`4.A1` Low-Emission Baffle Shroud** | Tier II Equip Manip (`1` Gem) | Equipped `Cloak` auxiliary (`VX Eclipse`) | Masks thruster exhaust plumes so full-speed gliding ($v > 0$) no longer reveals shimmer contours while cloaked. | Reduces maximum Cloak duration by `-15%` due to internal heat trapping. |
| **`4.A2` Suppressor Firing Gate** | Tier II Equip Manip (`1` Gem) | Firing a `Light` ($\le 8\text{ WT}$) weapon or `Bow` while cloaked | Delays Cloak disengagement by `0.80s` after firing a single shot, preventing immediate enemy lock-on. | Adds `+6` Reactor Heat to the cloaked shot. |
| **`4.A3` Scavenger Flux Siphon** | Tier II Equip Manip (`1` Gem) | Takedown within `5.0m` with `Cloak` + `Sensory/Recon` optics | Harvests residual capacitor charge from downed frames to vent `15` Heat and restore `25%` Cloak charge. | Requires `Sensory` or `Recon` head optics to lock onto residual capacitors. |
| **`4.X1` Ghost-Step Thruster Link** | Tier III Bridge (`2` Gems) | `4.A2` **OR** `Tree 0: Dark Matter Shift`; dash while cloaked | Suppresses thruster wake trail and preserves stealth across the dash distance. | Increases Dash Reactor Heat cost by `+4`. |
| **`4.V1` Reaper's Shroud Protocol** | Tier V Apex (`3` Gems) | `4.A1` **OR** `4.A3`; melee or close-range takedown | Automatically engages Optical Camo for `3.0s` upon scoring a takedown (`15s` internal capacitor cooldown). | Locks Layer 1 Shield regeneration while the emergency shroud is active. |
| **`4.B1` Phase-Tuned Bore Emitter** | Tier II Equip Manip (`1` Gem) | Equipped `Phase` auxiliary or `Arcanum` coreplate | Shifts projectile phase frequency so ranged shots pass cleanly through soft cover and thin terrain obstacles. | Reduces projectile kinetic impulse ($J$) by `-20%`. |
| **`4.B2` Refractive Afterimage Decoy** | Tier II Equip Manip (`1` Gem) | Optical Camo breaks or Phase-Shift ends | Projects a stationary holographic/thermal decoy at your break point for `2.5s` that draws automated turret and lock-on fire. | Adds `+2.0s` cooldown to Cloak/Phase reactivation. |
| **`4.X2` Dimensional Sight-Line** | Tier III Bridge (`2` Gems) | `4.B1` **OR** `4.B2`; stationary ($\mu = 0$) `0.50s` + `Optics` | Resolves thermal silhouettes through solid walls within `18m`, enabling accurate `Phase-Tuned` shots through cover. | Narrows peripheral FOV cone while active. |
| **`4.B3` Spectral Volley Splitter** | Tier II Equip Manip (`1` Gem) | Full-charge `Bow` or `Caster` while stationary or cloaked | Splits the outgoing projectile through a phase prism into 3 converging trajectories that bypass single-point directional shields. | Generates `+5` Reactor Heat per split volley. |
| **`4.V2` Void-Piercing Ballistics** | Tier V Apex (`3` Gems) | `4.B1` **OR** `4.B3`; full-charge ranged shot | Phase-shifts the projectile core on impact to bypass target Layer 2 Armor `RTG` mitigation directly. | Doubles shot heat cost and requires `0.25s` longer charge draw. |

---

### Tree 5 — Hardpoint Bus & Fire-Control (`Twin-Link Wiring & Gimbal Telemetry · 11 Nodes`)

```text
5.0 Hardpoint Bus Controller (Tier I Root · Synchronizes Multi-Mount Firing Telemetry)
├── Branch A: Hardpoint Bus Wiring (Tree 1 Paradigm · Passive Chassis Bus Architecture)
│   ├── 5.A1 Off-Hand Parallel Relay (Tier II · Fires slot2 Light/Medium sidearm simultaneously with slot1)
│   ├── 5.A2 Main-Mount Twin-Link Bus (Tier II · Synchronizes dual-mounted slot1 + slot2 main weapons)
│   │   └── 5.X1 Heavy Actuator Synchronizer (Tier III Bridge · Requires 5.A2 OR Tree 1: 3.2 Heavy Weapons)
│   └── 5.A3 Dorsal Salvo Trigger Bus (Tier II · Links dorsal slot3 launcher/battery to main trigger)
│       └── 5.V1 Full-Alpha Salvo Bus (Tier V Apex · Fires slot1 + slot2 + dorsal slot3 in one unified burst)
└── Branch B: Fire-Control & Multi-Lock Telemetry (Tree 0 Paradigm · Optics & Gimbal Manipulation)
    ├── 5.B1 Stationary Gimbal Lock (Tier II · Maintaining μ=0 tightens reticle dispersion & cadence)
    ├── 5.B2 Suppression Lock-On Tracker (Tier II · Continuous fire builds stagger-lock & slows target dash)
    │   └── 5.X2 Interference Chaff Emitter (Tier III Bridge · Disrupts enemy missile/optics locks within 6m)
    └── 5.B3 Multi-Target Painting Array (Tier II · Paints up to 4 targets for dorsal slot3 micro-salvos)
        └── 5.V2 Judgment Convergence Array (Tier V Apex · Focuses all painted locks onto 1 priority target)
```

| Node | Tier / Paradigm | Hardware / State Gate | Literal Mechanical Behavior | Physical Trade-Off |
| :--- | :--- | :--- | :--- | :--- |
| **`5.0` Hardpoint Bus Controller** | Tier I Root (`1` Gem) | Passive Chassis Bus Architecture | Upgrades main hardpoint fire-control bus, eliminating trigger-input latency when alternating `slot1`, `slot2`, and dorsal `slot3`. | Adds `+1 WT` fire-control wiring harness weight. |
| **`5.A1` Off-Hand Parallel Relay** | Tier II Passive Bus (`1` Gem) | `slot2` holds `Light` or `Medium` ($\le 14\text{ WT}$) weapon | Allows `slot2` sidearm/caster to fire in parallel during `slot1` attack steps without interrupting main cadence. | Both weapons generate their full individual Heat simultaneously. |
| **`5.A2` Main-Mount Twin-Link Bus** | Tier II Passive Bus (`1` Gem) | `slot1` and `slot2` hold matching-class mounts | Links `slot1` and `slot2` into a synchronized twin-link firing bus (`1` unified trigger input fires both mounts simultaneously). | Increases combined twin-link recoil impulse ($J_{\text{ranged}}$) by `+20%`. |
| **`5.A3` Dorsal Salvo Trigger Bus** | Tier II Passive Bus (`1` Gem) | Dorsal `slot3` holds `Rack / Battery / Quiver / Launcher` | Slaves dorsal `slot3` ordnance to fire automatically on `Action 1` finishers or full-charge shots without manual swap. | Dorsal `slot3` reloads `20%` slower when slaved to the main trigger. |
| **`5.X1` Heavy Actuator Synchronizer** | Tier III Bridge (`2` Gems) | `5.A2` **OR** `Tree 1: 3.2`; twin-linking `Med/Heavy` | Eliminates dual-wield cadence penalties when twin-linking `Medium` or `Heavy` weapons across `slot1 + slot2`. | Doubles `[L]` swap cooldown while the twin-link bus is engaged. |
| **`5.V1` Full-Alpha Salvo Bus** | Tier V Apex (`3` Gems) | `5.A2` **AND** `5.A3`; all 3 slots armed | Fires `slot1`, `slot2`, and dorsal `slot3` in a single synchronized alpha-strike volley. | Immediately locks all three mounts into a `2.5s` cooling cycle (`+25` Heat spike). |
| **`5.B1` Stationary Gimbal Lock** | Tier II Equip Manip (`1` Gem) | Equipped `Head` Optics; stationary ($\mu = 0$ `0.50s`) | Locks shoulder/arm gimbals to eliminate reticle bloom and tighten continuous beam/volley convergence (`+15%` max ramp, clamped per `Rule P-08`). | Moving ($v > 0$) resets gimbal convergence immediately. |
| **`5.B2` Suppression Lock-On Tracker** | Tier II Equip Manip (`1` Gem) | 3+ consecutive hits on same target within `2.0s` | Tags target telemetry with a Suppression Lock that delays enemy thruster dash startup by `+0.15s` and increases incoming stagger (`+10%` $J$). | Breaking line-of-sight for `1.5s` clears the Suppression Lock. |
| **`5.X2` Interference Chaff Emitter** | Tier III Bridge (`2` Gems) | `5.B2` **OR** equipped `Smoke / Vapor / Interference` aux | Emits active radar/optics interference within `6.0m`, breaking incoming enemy target locks and scrambling homing projectiles. | Also scrambles your own multi-lock painting beyond `10m` while active. |
| **`5.B3` Multi-Target Painting Array** | Tier II Equip Manip (`1` Gem) | `Sensory/Tactical` Optics + dorsal `slot3` launcher/caster | Paints up to `4` targets in forward FOV (`0.35s` lock per target), distributing dorsal `slot3` micro-salvos across all painted locks. | Reduces individual warhead/bolt impulse ($J$) by `-15%` when split. |
| **`5.V2` Judgment Convergence Array** | Tier V Apex (`3` Gems) | `5.B1` **OR** `5.B3`; stationary ($\mu = 0$) | Concentrates all `4` multi-lock painting channels onto a single locked target, directing dorsal `slot3` and `slot1/slot2` fire onto one weak point. | Generates `+18` Reactor Heat and holds the chassis stationary for `0.60s`. |

---

## Section 4 — Cross-Weapon Martial Techniques (`Bucket A` · `15 Nodes`)

> **Design Rule:** Require **no Stance lock**. Function whenever the pilot holds the qualifying weapon geometry.

| ID | Technique Name | Tier / Gems | Weapon Geometry Gate | Literal Mechanical Behavior | Physical Trade-Off |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **`M-01`** | **Shield Charge** | Tier I (`1` Gem) | Any `Shield` in `slot1` or `slot2` | Forward Thruster Dash ($\mu > 0$) while holding `[R2]` Shield guard turns the shield face into a kinetic ram imparting full frame impulse ($J$) on contact. | `+8` extra Dash Heat; locks `[R2]` guard for `0.25s` on whiff. |
| **`M-02`** | **Guarded Fire** | Tier I (`1` Gem) | Off-hand `Shield` + `1H` / `Sidearm` ranged | Fires `1H` ranged mount without lowering active off-hand Shield guard (`[R2]`), bracing along the shield's firing notch. | Restricts firing arc to forward $90^\circ$ cone; `+2` Heat per shot. |
| **`M-03`** | **Off-Hand Deflection** | Tier I (`1` Gem) | Off-hand `Light` ($\le 8\text{ WT}$) melee in `slot2` | Grants `[R2]` an active timed directional parry window capable of deflecting melee strikes without a shield. | Missed parry timing leaves guard open for `0.35s` recovery. |
| **`M-04`** | **Attrition Riposte** | Tier II (`2` Gems) | Melee weapon + `[R2]` parry or shield guard *(Req: `M-01` or `M-03`)* | Landing a timed directional parry (`[R2]`) chains immediately into an uninterruptible fast-frame counter-thrust (`Action 1`). | Counter-thrust cannot be Thruster Dash-canceled until hit or whiff. |
| **`M-05`** | **Cleave Counter** | Tier II (`2` Gems) | `Med/Heavy/Super-Heavy` sweeping melee *(Req: `M-01` or `2.A1`)* | Absorbing a hit on guard (`[R2]`) or hyper-armor converts the impact into a wide $180^\circ$ horizontal cleave (`Action 2`). | Wide follow-through incurs `+0.18s` post-swing recovery lag. |
| **`M-06`** | **Radiant Cleave** | Tier II (`2` Gems) | Sweeping melee + `Mana` or `Ether` Reactor | Heavy sweeping finishers (`Action 2` Step 3) discharge a `3.0m` forward arc wave along the blade edge plane. | Generates `+4` Reactor Heat per arc discharge. |
| **`M-07`** | **Overload Cleave** | Tier III (`2` Gems) | Sweeping melee at Heat $\ge 65\%$ *(Req: `M-05` or `M-06`)* | Sweeping finishers at $\ge 65\%$ Heat vent `12` Heat along the blade edge to scorch target Layer 2 Armor `DUR`. | Limited to once per `4.0s` thermal cycle. |
| **`M-08`** | **Cleave Suppression** | Tier IV (`2` Gems) | `Heavy/Super-Heavy` ($\ge 15\text{ WT}$) sweeping melee *(Req: `M-05` or `M-07`)* | Landing a `tip/edge` sweetspot hit imparts high rotational impulse ($J$), knocking `Light/Medium` frames off-axis and resetting combos. | Narrows `tip/edge` sweetspot active window by `-2` frames. |
| **`M-09`** | **Backstab Mastery** | Tier I (`1` Gem) | `Light/Medium` ($\le 14\text{ WT}$) thrust weapon | Striking within target's rear $120^\circ$ blind arc bypasses directional Layer 1 shields and triggers a pinned stagger animation. | Commits attacker to a `0.45s` blade-extraction recovery. |
| **`M-10`** | **Assassinate** | Tier II (`2` Gems) | `Light/Medium` melee vs. `Unaware` / `Guard-Broken` *(Req: `M-09`)* | Channels full weapon impulse directly into structural seams, inflicting $2.0\times$ Layer 2 Armor `DUR` shred. | Zero bonus effect against aware, un-staggered targets. |
| **`M-11`** | **Perfect Ambush** | Tier III (`2` Gems) | Any weapon within `0.50s` of breaking Cloak *(Req: `M-09` or `4.A2`)* | First strike within `0.50s` of exiting Optical Camo treats the entire blade or projectile arc as a guaranteed `tip/edge` sweetspot hit. | Immediately vents `+10` Reactor Heat upon strike discharge. |
| **`M-12`** | **Vital Strike** | Tier III (`2` Gems) | Any weapon with `tip/edge` sweetspot geometry *(Req: `M-09` or `4.0`)* | Landing a literal `tip/edge` sweetspot hit at optimal spacing ($\pm 0.15\text{m}$) inflicts `+15%` Layer 2 `DUR` penetration and interrupts windups. | Grazing (`non-sweetspot`) hits deal `-15%` kinetic impulse ($J$). |
| **`M-13`** | **Dimensional Strike** | Tier IV (`2` Gems) | Melee `Action 1` within `0.30s` of `Phase Step / Shift` *(Req: `M-12` or `0.10`)* | Carries residual phase momentum directly into the weapon thrust, extending forward lunge reach by `+1.5m`. | Adds `+4` Reactor Heat to the phase-lunge strike. |
| **`M-14`** | **Quantum Assassin** | Tier V Apex (`3` Gems) | `Light/Medium` ($\le 14\text{ WT}$) precision melee *(Req: `M-12` or `M-13`)* | Landing `3` consecutive `tip/edge` sweetspot hits without missing or taking damage primes a zero-latency finisher ignoring Armor `RTG`. | Missing any swing or taking damage resets the `3`-hit chain to `0`. |
| **`M-15`** | **Phantom Sniper** | Tier V Apex (`3` Gems) | `Bow` or precision `Caster` at $\ge 25\text{m}$, $\mu = 0$, undetected *(Req: `M-11` or `4.B1`)* | Full-charge shots travel with zero ballistic drop and pierce cleanly through `1` target along the trajectory line. | Firing reveals exact firing vector via ionized tracer line for `2.0s`. |

---

## Section 5 — Folk-Hero Martial Codices & Stances (`Bucket B` · `18 Stances + 1 Bespoke Override`)

> **Single Active Stance Rule (`Rule P-12`):** Only **one Combat Stance (`[R2]` / `Action 2` posture override)** may be engaged at a time.

### 5.1 Blade, Greatblade & Polearm Codices (`7 Stances`)
* **`S-01` Daisho Reverse-Grip Codex** *(Twin `Katana / Wakizashi` or dual curved blades)*: `[R2]` transitions both blades into an inverted **reverse-grip forearm guard**—replacing wide sweeps with compact, wall-safe slashes (`-20%` swing radius) and converting `[R2]` into a close forearm cross-parry (`-0.35m` melee reach).
* **`S-02` Zweihander Half-Swording Codex** *(`2H` Heavy/Super-Heavy Greatblades)*: `[R2]` grips the blade mid-shaft in a **half-swording brace**—replacing wide sweeps with rapid seam-piercing thrusts (`+2` Armor `THR` penetration) and converting `[R2]` into a crossguard bind shove (eliminates wide crowd-control cleave arcs).
* **`S-03` Odachi Draw-Cut Codex** *(`Odachi` / `Long Katana`)*: `[R2]` locks the blade in a **stationary scabbard draw-rail ($\mu = 0$)**; releasing `Action 1` executes an instantaneous `+2.0m` draw-cut lunge whose entire arc counts as a `tip/edge` sweetspot (requires `0.40s` stationary windup).
* **`S-04` Landsknecht Doppelsöldner Codex** *(`B-80 Doppelsöldner` / `Flamberge`)*: `[R2]` enters a **momentum figure-eight whirl**, chaining consecutive horizontal cleaves (`Action 1` $\rightarrow$ `Action 2`) with continuous hyper-armor against light flinches (`+3` Heat per chained swing; `-15%` turn rate).
* **`S-05` Knightly Bastard-Sword Codex** *(`Longsword` / `Bastard Sword` `1H/2H`)*: `[R2]` toggles seamlessly between `1H` grip (leaving `slot2` open for off-hand parry/caster) and `2H` grip (adding `+15%` impulse $J$ and guard stability) mid-combo (`0.15s` grip-shift recovery).
* **`S-06` Hoplite Phalanx Codex** *(`1H` Spear/Pike + `Medium/Heavy Shield`)*: `[R2]` locks shield rim forward with spear braced over-hand in a **phalanx wall**, allowing continuous over-hand thrusts while guarding and stopping incoming directional charges ($\mu > 0$) (`-35%` turn rate while held).
* **`S-07` Halberdier / Naginata Hook-Sweep Codex** *(`Halberd`, `Naginata`, `Glaive`, `Bardiche`)*: `[R2]` engages a **haft-brace sweep**, widening `Action 2` horizontal trips to knock charging targets prone (`knockdown`) and hooking shields open (`+0.16s` recovery on whiff).

### 5.2 Impact, Axe & Close-Quarters Codices (`5 Stances`)
* **`S-08` Kaad Chuek Grapple-Striker Codex** *(`Kaad` bound-fist wraps or `Cestus / Gauntlets`)*: Replaces standard block (`[R2]`) with a **Clinch Catch**—timing `[R2]` against a melee swing traps the attacker's weapon arm and chains into an uninterruptible knee/elbow strike (`Action 2`) imparting high vertical knockdown impulse ($J$) (`<= 1.2m` reach; zero projectile block).
* **`S-09` Huscarl Shield-Breaker Codex** *(`Battle Axe`, `Labrys`, `Hand Axe`)*: `[R2]` hooks the axe beard over an enemy's shield rim or weapon guard, yanking their guard open (`Guard-Break` state) for a follow-up `Action 1` overhead chop (`0.30s` hook windup; vulnerable if dodged).
* **`S-10` Warhammer / Mallet Armor-Crusher Codex** *(`Warhammer`, `Mallet`, `Mace`)*: `[R2]` channels a **concussive dead-blow strike** (`Action 2`) that transfers full kinetic shockwave through Layer 2 Armor `RTG` without bouncing (`+20%` `DUR` shred; `+0.20s` recovery lag).
* **`S-11` Corsair Boarder Codex** *(`1H` Sword in `slot1` + `Light` Ranged/Thrown in `slot2`)*: Inputting `Action 2` immediately after any `Action 1` slash fires a point-blank off-hand shot ($\le 4.0\text{m}$) that staggers the target and resets combo step `1` without recovery lag (extreme dispersion beyond `5.0m`).
* **`S-12` Rapier & Main-Gauche Duelist Codex** *(`Rapier / Estoc` + `Main-Gauche / Cinquedea`)*: `[R2]` enters a **linear lunge-and-parry posture**, extending forward thrust reach by `+0.50m` and automating an off-hand parry check during lunge recovery (`-25%` lateral strafe speed while posed).

### 5.3 Ranged, Launcher & Caster Codices (`6 Stances`)
* **`S-13` Kyujutsu Yumi Codex** *(`Bow` class)*: `[R2]` enters an **over-draw cantilever posture** along the shoulder frame, eliminating draw-hold heat/stamina decay while stationary ($\mu = 0$) or gliding straight and extending the full-draw sweetspot release window by `+0.25s` (`+20%` velocity; cancels on sharp turns or dash).
* **`S-14` Outlaw Snap-Volley Codex** *(`Short Bow`, `Recurve`, `Bolt Caster`)*: `[R2]` switches to a **hip-level rapid-nock posture**, cutting consecutive shot cadence by `-20%` while gliding at full speed ($v > 0$) (`-20%` effective range and zero zoom).
* **`S-15` Siege Battery Codex** *(`Heavy/Super-Heavy Caster`, `Launcher`, or dorsal `Rack`)*: `[R2]` deploys shoulder recoil struts into an **elevated arc-fire trajectory posture**, converting direct-fire ordnance into high-angle plunging arcs that clear low cover and strike top-deck Armor `RTG` seams (locks chassis stationary $\mu = 0$; `0.30s` fold-down delay).
* **`S-16` Spellblade Conduit-Strike Codex** *(`1H` Melee in `slot1` + `Caster` in `slot2`)*: `[R2]` channels `slot2` caster discharge directly through `slot1` blade contact frames, releasing a point-blank spell burst on melee hit-confirm (`+4` extra Heat per imbued swing).
* **`S-17` Archmage Focal-Beam Codex** *(`Staff` / `2H Caster`)*: `[R2]` anchors the caster stave in a **two-handed focal brace**, extending continuous beam/channel range by `+30%` and tightening beam convergence (`+2` Heat/sec while braced; locks movement).
* **`S-18` Hierophant Ward-Scepter Codex** *(`Scepter` / `Ward` Auxiliary)*: `[R2]` plants the scepter into a **harmonic beacon posture**, converting single-target barrier/repair pulses into a `5.0m` radial aura around the user (locks scepter offensive fire while beacon is planted).

### 5.4 Bespoke Weapon-Bound Overrides (`Legendary Armaments`)
* **`S-19` Balmung Over-Drive Codex** *(Bespoke `Balmung` `20+ WT` Super-Heavy Greatsword)*: `[R2]` unlocks Balmung's dorsal thermal-venting spine, consuming `20` Reactor Heat to project a `4.5m` plasma-sheathed blade arc across the next `2` swings that cleaves through Layer 1 Shields and Layer 2 Armor simultaneously (cannot activate above `80%` Heat; locks blade cooling for `2.0s` afterward).