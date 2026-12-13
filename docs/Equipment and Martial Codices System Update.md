# Project Orion — Equipment & Martial Codices System Update (`v2.1.6` / `v2.2.0`)

*Cross-system redundancy audit and canonical specification integrating Universal Launcher Mounting, Native Equipment Interactions, and the 5-Tier Martial Disciplines & Historical Codices.*

---

## 1. Cross-System Redundancy & Conflict Audit

Before consolidating the revisions into the main specification, every proposed rule, ergonomic pairing, and martial node (`MD-1.1`–`G-18`) was audited against the **115 Canonical Weapons**, **65 Bespoke Weapon Components (`wmod_*`)**, **99 Chassis Hardware Modules**, and **71 System Tree Feats (`Trees 0–5`)**:

### 1.1 Redundancies Identified & Resolved

| Audit Domain | Conflict / Redundancy Detected | Resolution Applied |
| :--- | :--- | :--- |
| **Bucket A (`M-01`–`M-15`) vs. Foundational Martial Disciplines (`MD-1.x`–`MD-5.x`)** | Legacy nodes `M-01` (*Shield Charge*), `M-02` (*Guarded Fire*), `M-03` (*Sidearm Twin-Link*), `M-04` (*Main Weapon Twin-Link*), `M-12` (*Half-Sword Leverage*), `M-13` (*Pommel & Bind Crush*), and `M-15` (*Cantabrian Glide Draw*) overlapped directly with `MD-1.2`, `MD-4.3`, `MD-4.2`, `MD-5.4`, `MD-2.2`, `MD-3.2`, and `MD-5.2`. | **Folded & Upgraded:** Legacy `M-01`, `M-02`, `M-03`, `M-04`, `M-12`, `M-13`, and `M-15` are formally superseded by and mapped (`aliases`) onto their respective `Tier I–III` Foundational Martial Discipline nodes (`MD-1.2`, `MD-4.3`, `MD-4.2`, `MD-5.4`, `MD-2.2`, `MD-3.2`, `MD-5.2`). Meanwhile, the Radiant Wave & Phase-Blink techniques (`M-05`–`M-11`, `M-14`) remain intact as specialized **Arcane-Martial Synthesis** nodes (`MD-6.x` / `Trees 1–5` crossover). |
| **Tree 0 (`0.5`, `0.13`, `0.14`) vs. `MD-1.x`–`MD-4.x`** | `0.5 Off-Hand Deflection` (`+0.06s` parry window), `0.13 Sweetspot Rangefinder` (`+10%` sweetspot damage/impulse), and `0.14 Quick-Draw Magnetic Coupler` (`-35%` swap time) overlapped thematically with `MD-1.2`, `MD-2.1`, and `MD-4.1`. | **Differentiated by Role:** `Tree 0` (`0.5`, `0.13`, `0.14`) remains the **chassis/sensor-level universal baseline** (affecting *all* weapons including casters and carriers via targeting telemetry and magnetic couplings, and scaling sweetspot *damage*), whereas `MD-2.1` widens the *physical spatial sweetspot zone* (`+15%` arc/reach) and `MD-4.1` governs *melee off-hand follow-up tempo* (`+10%` strike speed after primary swing). |
| **Native Carrier Pairings vs. `wmod_*` & `M-10` / `S-13`–`S-17`** | Native pairings (`Quiver`, `Yebira`, `Sheaf`, `Bandolier`, `Battery`, `Rack`, `Pangao`, `Plumbata`, `Kaad`) grant `-8%` to `-10%` skill cooldowns and `+1` skill charge. If stacked with `wmod_carrier_quick_draw_latch` (`-20%` CD) and `Demantoid` (`-5%` CD), cooldown reduction could approach the `Rule P-08` `-30%` ceiling. | **Verified Clean:** Native pairings touch **only** skill cooldowns (`-8%` to `-10%`), tactical reload/vent (`-10%`), and `+1` skill charge. They add **zero** `%` BCU damage, **zero** moveset changes, and **zero** auto-fire procs—leaving full authority to `wmod_*` parts, `M-05`, `M-10`, and `S-13`–`S-17`, while `Rule P-08` safely clamps cumulative cooldown reduction at `0.70×` (`-30%`). |
| **`S-12 Cataphract` 1H Exception vs. `MD-2.4 Single-Arm Gyro-Torque`** | `S-12` previously contained a hardcoded one-off exception allowing 1H `Lance`/`Pike` + Physical Shield without prerequisites. | **Unified:** Removed the ad-hoc exception from `S-12` and elevated it into `MD-2.4 Single-Arm Gyro-Torque Mastery` (`Tier III Expert`), covering all torque-limited 2H melee weapons while explicitly excluding physically inoperable Bows and `Balmung`. |
| **Universal Launcher Mounting (`slot1`/`slot2`/`slot3`) vs. Class II Energy Shields** | Allowing `Carriers & Munitions` in `slot1` (`MAIN HAND`) could be misread as allowing `slot3` Class II Energy Shields (`Corona`, `Mote`, `Disc`, `Rhom`) in `slot1`/`slot2`. | **Explicit Separation:** Only **Launchers (`Carriers & Munitions`)** unlock `slot1`, `slot2`, and `slot3` mounting. **Class II Advanced Energy Shields** remain strictly `slot3`-only (`0` active weapon skills). |

---

## 2. Part I: Universal Launcher Mounting & Native Equipment Interactions (`v2.1.6`)

### 2.1 Universal Launcher Hardpoints (`slot1`, `slot2`, & `slot3`)
All **15 Launchers (`Carriers & Munitions`)**—`Bandolier`, `Quiver`, `Yebira`, `Battery`, `Sheaf`, `Rack`, `Plumbata`, `Kaad`, and `Pangao` (both `Custom` and `Magitech` variants)—may now be equipped in **any weapon hardpoint (`slot1`, `slot2`, or `slot3`)**:
- **`slot1` (`MAIN HAND [R]`):** Grants direct primary trigger ownership (`[X]` / `[Y]` / `[R]`) over the launcher's 5-action moveset without needing an `[L]` dorsal toggle, and acts as an active ergonomic provider for `slot2`.
- **`slot2` (`SIDE HAND [L]`):** Renders dorsally on the back, is **never hip-holstered** even when `slot1` holds a 2H weapon, and supplies ergonomic benefits to `slot1`.
- **`slot3` (`AUXILIARY [BACK]`):** Dedicated dorsal back-mount (`[L]` long-press toggle for Skills 4 & 5) capable of broadcasting ergonomic benefits to **both `slot1` and `slot2` simultaneously**.

### 2.2 Independent Per-Slot Affinity Resolution (`resolveNativeEquipmentInteractions`)
Native equipment interactions are **non-feat hardware logistics** active from **Level 1 (`0` Feats)**. They evaluate **independently per deployed consumer slot (`slot1` and `slot2`)**:

1. **Deployment Gate (`isSlotDeployed`):**
   - `slot1`: Always deployed (`true`) when occupied.
   - `slot2`: Deployed (`true`) when occupied **AND** (`slot2` is a Launcher **OR** `slot1` is empty, holds a Launcher, or is in **1H Grip**). If `slot1` is wielded in **2H Grip**, any 1H weapon or Physical Shield in `slot2` is **hip-holstered** (`isSlotDeployed('slot2') === false`) and its active combat logistics are suspended until drawn.
   - `slot3`: Always deployed (`true`) when occupied.
2. **Per-Consumer Match & Competing-Provider Tie-Break:**
   - For each deployed `consumerSlot ∈ ['slot1', 'slot2']`, collect all deployed `providerSlot !== consumerSlot` matching in `NATIVE_AFFINITY_MATRIX`.
   - **`0` Matches:** No native bonus on `consumerSlot`.
   - **`1` Match:** `consumerSlot` gains that provider's bonus unconditionally—even if `slot1` has no match while `slot2` matches `slot3`, and even if a third non-matching slot is toggled active.
   - **`2` Competing Matches for the Same Consumer** (e.g., `slot1: Bow`, `slot2: Quiver`, `slot3: Yebira`): Only the single provider matching the active `[L]` dorsal toggle state applies (`slot3` wins when `[L]` dorsal mode is active; `slot2` wins otherwise).

### 2.3 Canonical Native Affinity Matrix

| Provider `functionalType` | Qualifying Consumer `functionalType`s | Native Logistics Payload (`0` Feats Required) |
| :--- | :--- | :--- |
| **`Quiver`** *(Quiver, M-10 Bodkin Quiver)* | All 9 **Bows** (`Self`, `Short`, `Flat`, `Recurve`, `Reflex`, `Composite`, `Long`, `Compound`, `Great`) | **`-10%` Bow Skill Cooldowns (`Action 3` & `Action 5`)** and **`+1` Skill Charge** on volley skills |
| **`Yebira`** *(Yebira, VX-15 Ghost Yebira)* | All 9 **Bows** (`Self`, `Short`, `Flat`, `Recurve`, `Reflex`, `Composite`, `Long`, `Compound`, `Great`) | **`-10%` Bow Draw & Recovery Time** (`[X]` hold draw) and **`-8%` Bow Skill Cooldowns** |
| **`Sheaf`** *(Sheaf)* | **`Javelin`** and War/Stave **Bows** (`Long Bow`, `Great Bow`, `Flat Bow`, `Self Bow`) | **`+1` Throw / Volley Skill Charge** and **`-10%` Throw / Volley Skill Cooldown** |
| **`Bandolier`** *(Bandolier, N-20 Rotary Bandolier)* | Direct-Fire **Casters** (`Bolt Caster`, `Pulse Caster`, `Arc Caster`, `Blast Caster`) | **`-10%` Tactical Reload/Vent Time** (`[X]` double-tap) and **`+1` Skill Charge** on `Action 3` |
| **`Battery`** *(Battery, LG-950 Tomahawk)* | Directed-Energy & Heavy **Casters** (`Beam Caster`, `Wave Caster`, `Nova Caster`, `Meteoric Caster`, `Stellar Caster`) | **`-10%` Caster Skill Cooldowns (`Action 3` & `Action 5`)** |
| **`Rack`** *(Rack, LN-1200 Avalanche)* | Heavy Ordnance **Casters** (`Blast Caster`, `Nova Caster`, `Meteoric Caster`, `Stellar Caster`) | **`+1` Ordnance Skill Charge** on `Action 3` / `Action 5` |
| **`Pangao`** *(Pangao)* | Explosive **Casters** & Throwing Axes: `Blast Caster`, `Meteoric Caster`, `Tomahawk` | **`-10%` Explosive / Munition Skill Cooldowns (`Action 3` & `Action 5`)** |
| **`Plumbata`** *(Plumbata, N-12 Plumbata Pod)* | Skirmish **Spears** & **Straight Swords**: `Short Spear`, `Winged Spear`, `Spatha`, `Arming Sword` | **`-10%` Skirmish Skill Cooldowns** (`Action 3` / `Action 5` gap-closers & `Plumbata` volleys) |
| **`Kaad`** *(Kaad)* | Close-Quarters **Curved Blades** & **Impact/Axes**: `Khopesh`, `Shotel`, `Falchion`, `Messer`, `Cudgel`, `Mace`, `Tomahawk`, `Parashu` | **`-10%` Clinch & Grapple Recovery Cooldown** (`Action 3` / `Action 4` bind recovery) |
| **`Wakizashi` / `Cinquedea`** *(1H Companion Blades)* | 1H **Curved** & **Straight Blades**: `Katana`, `Odachi` (1H), `Spatha`, `Arming Sword`, `Bastard Sword` (1H), `Khopesh`, `Shotel`, `Kilij`, `Dao` | **`-10%` Weapon Swap & Post-Finisher Recovery Cooldown** |
| **Class III Physical Shields** *(`Buckler`, `Heater`, `Norman`, `Scutum`, `Tower`)* | 1H **Spears**, **Straight/Curved Blades** & **Impact/Axes**: `Short Spear`, `Winged Spear`, `Partisan`, `Spatha`, `Arming Sword`, `Bastard Sword` (1H), `Mace`, `Hammer`, `Cudgel`, `Battle Axe`, `Tomahawk`, `Parashu` | **`-10%` Guard-Raise & Shield-Bash Recovery Cooldown** (`Action 3` / `Action 4`) |

---

## 3. Part II: 5-Tier Martial Disciplines & Historical Codices (`v2.2.0`)

Replaces the legacy "Bucket A / Bucket B" labels with a progressive **5-Tier Mastery Spine** (**Initiate** `1G` → **Adept** `1G` → **Expert** `2G` → **Specialist** `2G` → **Grandmaster** `3G`) where every tier adds a distinct mechanical capability with zero filler nodes and zero weight gates (`Rule P-09`).

### 3.1 Updated Core Rules (`Rule P-04` & `Rule P-11`)
- **`Rule P-04` (Progressive Martial & System Topology):** `Tree 0` Foundational System nodes and `Tier I Initiate` Martial Disciplines are standalone (`0` prerequisite lines). **Foundational Martial Disciplines** progress from `Tier I Initiate` → `Tier II Adept` → `Tier III Expert`, and **Historical Martial Codices** (`Tier IV Specialist` & `Tier V Grandmaster`) require their qualifying `Tier III Expert` synthesis bridge.
- **`Rule P-11` (Single Active Historical Codex):** At most **one Historical Martial Codex (`S-01..S-19` / `G-01..G-18`)** (or `Base Weapon Moveset`) may be selected as the **Active Stance** at a time in `LOADOUT` / `FEATS`.

### 3.2 Domain I: Foundational Martial Disciplines (`Tiers I–III` · Replaces "Bucket A")

#### Pillar 1: Shield & Guard Craft (`MD-1.x`)
| Rank & Code | Discipline Node Name | Tier & Cost | Prereq | Mechanical Addition (Builds on Previous) | Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **Initiate** (`MD-1.1`) | **Vanguard Guard & Footing** | Tier I (`1G`) | — | Grants `+12` Stability (`S`) while holding `Action 4` directional guard (`Mode A`) and increases guarded glide speed by `+10%`. | `+3` Reactor Heat when absorbing heavy hits on guard. |
| **Adept** (`MD-1.2`) | **Shield Bash & Deflection** *(aliases `M-01`)* | Tier II (`1G`) | `MD-1.1` | Unlocks *Shield Charge* on `Action 3` (`+25%` Impact impulse `J`, `1.2s` stun) and widens `Mode B` Timed Parry deflection window by `+0.05s`. | `+6` Reactor Heat on Shield Charge. |

#### Pillar 2: Thrust, Reach & Haft Leverage (`MD-2.x`)
| Rank & Code | Discipline Node Name | Tier & Cost | Prereq | Mechanical Addition (Builds on Previous) | Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **Initiate** (`MD-2.1`) | **Measured Reach & Sweetspot** | Tier I (`1G`) | — | Widens tip/edge sweetspot spacing (`1.25×` BCU) by `+15%`, stabilizes chassis gyro-torque during long-lever windups (`+6` Stability `S` mid-swing), and preserves Directional Charge (`μ`) during forward thrust steps. | `-10%` point-blank sour-spot damage (`< 18px`). |
| **Adept** (`MD-2.2`) | **Half-Shaft & Line-Anchor** *(aliases `M-12`)* | Tier II (`1G`) | `MD-2.1` | Thrusts and `Action 3` strikes ignore `+5` Layer 2 Armor `THR` and deal `+25%` Melee Impulse (`J`) against charging foes (`μ > 0`). | `-10%` horizontal sweep arc width. |
| **Expert** (`MD-2.3`) | **Versatile Grip & Counter-Bind** | Tier III (`2G`) | `MD-2.2` **AND** `MD-3.2` | Allows instant mid-combo switching between 1H guard and 2H power on versatile/2H blades and polearms, granting `+15%` guard-break impulse on `Action 3` and deflecting enemy pikes/spears on `Action 4`. | `+5` Reactor Heat on `Action 3` heavy binds. |
| **Expert** (`MD-2.4`) | **Single-Arm Gyro-Torque Mastery** | Tier III (`2G`) | `MD-2.2` **OR** `MD-3.2` | Leverages mech forearm actuator servos and gyro-stabilizers to unlock **1H Grip (`slot1`)** for torque-limited 2H melee weapons (`Lance`, `Pike`, `Boar Spear`, `Broad Spear`, `Partisan`, `Spetum`, `Zweihander`, `Flamberge`, `Executioner Sword`, `Odachi`, `Dadao`, `Falx`, `Mallet`, `Labrys`, `Battle Axe`), freeing `slot2` for a Physical Shield or 1H sidearm. **Excludes Bows** (physically inoperable 1H, as drawing and nocking require two limbs) and `Balmung` (`strictTwoHandedNoOffhand`). | While toggled to 1H Grip: `+12%` swing windup/recovery time and `-15%` Melee Impulse (`J`) compared to 2H Grip (`Rule P-08` compliant). |

#### Pillar 3: Edge, Cleave & Impact Momentum (`MD-3.x`)
| Rank & Code | Discipline Node Name | Tier & Cost | Prereq | Mechanical Addition (Builds on Previous) | Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **Initiate** (`MD-3.1`) | **Edge Alignment & Follow-Through** | Tier I (`1G`) | — | Reduces post-swing recovery delay on melee combo steps by `-10%` and adds `+12%` Layer 2 Armor `DUR` shred on clean edge/impact hits. | `+2` Reactor Heat per completed combo chain. |
| **Adept** (`MD-3.2`) | **Pommel, Hook & Heavy Arc** *(aliases `M-13`)* | Tier II (`1G`) | `MD-3.1` | Point-blank strikes (`< 24px`) inflict a `0.8s` daze through guard, while wide finishers gain `+20%` Melee Impulse (`J`) and `+15%` cleave arc. | `-6%` swing windup tempo on heavy finishers. |
| **Expert** (`MD-3.3`) | **Guard-Hook & Drawn-Edge Mastery** | Tier III (`2G`) | `MD-3.2` | Curved/hooked blades strip `-25%` enemy guard stability on `Action 2`/`Action 3`, while drawn two-handed blades (`Odachi`, `Dadao`, `Falx`) gain `+20%` step-lunge distance on Step 1. | `-8%` sustained directional block mitigation (`Mode A`). |

#### Pillar 4: Paired & Off-Hand Coordination (`MD-4.x`)
| Rank & Code | Discipline Node Name | Tier & Cost | Prereq | Mechanical Addition (Builds on Previous) | Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **Initiate** (`MD-4.1`) | **Ambidextrous Balance & Cadence** | Tier I (`1G`) | — | Reduces `[L]` Weapon Swap / Dorsal Toggle time by `-30%` and grants `+10%` off-hand/follow-up strike tempo for `1.2s` after any primary action. | `-4` Stability (`S`) when dual-wielding without a shield. |
| **Adept** (`MD-4.2`) | **Sidearm Twin-Link** *(aliases `M-03`)* | Tier II (`1G`) | `MD-4.1` | `Action 1` combo finishers and `Action 2` strikes trigger a synchronized off-hand follow-up hit (`0.45× BCU`). | `+5` Reactor Heat per twin-link proc. |
| **Expert** (`MD-4.3`) | **Shield-Wall & Line Synchronization** *(aliases `M-02`)* | Tier III (`2G`) | `MD-1.2` **AND** (`MD-2.2` **OR** `MD-3.2`) | Enables **Guarded Strikes**—execute `Action 1` and `Action 2` attacks with a 1H Spear, Blade, or Axe while maintaining `50%` frontal directional guard mitigation from an equipped Physical Shield. | `-10%` glide speed while attacking behind guard. |
| **Expert** (`MD-4.4`) | **Hybrid Steel & Salvo Synchronization** | Tier III (`2G`) | `MD-4.2` **AND** (`MD-3.2` **OR** `MD-5.2`) | Links `slot1` and `slot2`/`slot3` so landing a melee finisher empowers your next off-hand caster/carrier shot (`+20%` BCU, `-40%` heat), and dual-blade `Action 4` parries deflect with both blades simultaneously. | `+8` Reactor Heat on linked discharge. |

#### Pillar 5: Draw, Trajectory & Salvo Mechanics (`MD-5.x`)
| Rank & Code | Discipline Node Name | Tier & Cost | Prereq | Mechanical Addition (Builds on Previous) | Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **Initiate** (`MD-5.1`) | **Sightline & Nock Discipline** | Tier I (`1G`) | — | Widens optimal ranged sweetspot window (`1.20×` BCU) by `+15%` and reduces ranged recoil impulse by `-20%`. | `-10%` hip-fire accuracy while boosting (`[B]`). |
| **Adept** (`MD-5.2`) | **Cantabrian Glide & Rapid Cycle** *(aliases `M-15`)* | Tier II (`1G`) | `MD-5.1` | Cuts movement speed penalty while drawing a Bow or channeling a Caster by `-50%` and speeds tactical reload/vent (`[X]` double-tap) by `+15%`. | `+3` Reactor Heat per moving salvo. |
| **Expert** (`MD-5.3`) | **Heavy Draw & Trajectory Mastery** | Tier III (`2G`) | `MD-5.2` | Full-draw arrows and ranged shots ignore `+5` Armor `THR` and gain `+20%` projectile velocity; unlocks `Action 4` non-blocking evasive counter-step (`isBlock: false`). | `+10%` stamina/energy draw during full-draw hold. |
| **Expert** (`MD-5.4`) | **Cyclic Feed & Salvo Synchronization** *(aliases `M-04`)* | Tier III (`2G`) | `MD-5.2` **AND** (`MD-4.2` **OR** `MD-5.1`) | Links `Action 3` and `Action 5` across primary casters and dorsal carriers (`Rack`, `Pod`, `Battery`, `Bandolier`, `Pangao`), reducing carrier cooldowns by `-0.5s` on ranged hits and adding `+15%` blast/wave stagger impulse. | `+10` Reactor Heat on synchronized salvo. |
| **Expert** (`MD-5.5`) | **Channeling & Fulcrum Reach** | Tier III (`2G`) | `MD-5.2` **AND** `MD-2.1` | Sustained beams and wave projections expand in width (`+20%`) over continuous fire and gain `+15%` knockback/repulsion control at close range. | `-8%` stride speed while channeling beams. |

#### Pillar 6: Arcane-Martial Synthesis (`MD-6.x` · Preserved Radiant & Phase Techniques)
*Preserves the remaining specialized arcane-martial nodes from legacy Bucket A (`M-05`–`M-11`, `M-14`) cleanly integrated into the 5-Tier Spine:*

| Rank & Code | Discipline Node Name | Tier & Cost | Prereq | Mechanical Addition | Min-Max Trade-Off |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **Expert** (`MD-6.3A`) | **Radiant Cleave** *(aliases `M-06`)* | Tier III (`2G`) | `MD-3.2` **OR** `MD-2.2` | Melee combo finishers and `Action 5` project a `180°` crescent energy wave (`52px` reach, `0.55× BCU` Wave). | `+7` Energy/Heat per wave. |
| **Expert** (`MD-6.3B`) | **Radiant Barrage** *(aliases `M-09`)* | Tier III (`2G`) | `MD-4.2` **OR** `MD-5.2` | Landing a melee combo finisher empowers your next ranged or dorsal salvo within `4.0s` (`+25%` BCU, `-50%` heat). | `+4` Reactor Heat on empower proc. |
| **Specialist** (`MD-6.4A`) | **Cleave Counter & Suppression** *(consolidates `M-07` & `M-08`)* | Tier IV (`2G`) | `MD-6.3A` | Timed Parries / Perfect Blocks retaliate with a free Radiant Cleave wave, and Radiant Cleave waves inflict `2` stacks of Suppression (`-8%` tempo) + `-12` Shield. | `+5` Heat on counter wave. |
| **Specialist** (`MD-6.4B`) | **Judgment Battery** *(aliases `M-10`)* | Tier IV (`2G`) | `MD-6.3B` | Melee hits recharge dorsal carrier cooldowns by `-0.5s` per hit and restore `+6` Reactor Energy. | `-10%` passive out-of-combat energy regen. |
| **Grandmaster** (`MD-6.5A`) | **Salvo Link** *(aliases `M-05` · Apex)* | Tier V (`3G`) | `MD-5.4` | `Action 5` Finisher triggers an automatic dorsal carrier bombardment (`3` munitions at `0.45× BCU` each) on locked targets (`Rule P-03` Max 2). | `+20` Reactor Heat. |
| **Grandmaster** (`MD-6.5B`) | **Lightstorm Convergence** *(aliases `M-11` · Apex)* | Tier V (`3G`) | `MD-6.4B` | Dorsal salvos and `Action 5` finishers detonate a `48px` Radiant Shockwave (`0.75× BCU` Wave + `2` Suppression stacks) (`Rule P-03` Max 2). | `+18` Reactor Heat. |
| **Grandmaster** (`MD-6.5C`) | **Quantum Assassin** *(aliases `M-14` · Apex)* | Tier V (`3G`) | `MD-4.4` | `Action 5` phase-blinks across up to `3` targets within `84px` (`0.75× BCU` per jump) and engages explicit Stealth for `2.0s` (`16s` ICD) (`Rule P-03` Max 2). | `+20` Reactor Heat. |

### 3.3 Domain II: Historical Martial Codices (`Tiers IV–V` · Specialist → Grandmaster)

| Codex Pair | Tier IV: Specialist (`2G`) | Required Tier III `Expert` Prereq | Tier V: Grandmaster Capstone (`3G` · `Rule P-03` Max 2) |
| :--- | :--- | :---: | :--- |
| **01 · Sword & Buckler** (*I.33 Ward & Bind*) | **`S-01` Sword & Buckler Specialist** | `MD-4.3` **Shield-Wall & Line Synchronization** | **`G-01` I.33 Walpurgis Grandmaster** (`A4` parry grants `+25%` thrust tempo & `100%` guard-piercing `A5` riposte) |
| **02 · Spear & Buckler** (*Darting Viper*) | **`S-02` Spear & Buckler Specialist** | `MD-4.3` **Shield-Wall & Line Synchronization** | **`G-02` Viper Fang Grandmaster** (`A4` rim-deflect resets `A2` lunge & turns `A5` into a `360°` disarming wave) |
| **03 · Boarder** (*Brace & Cutlass*) | **`S-03` Boarder Specialist** | `MD-4.4` **Hybrid Steel & Salvo Synchronization** | **`G-03` Deck-Stormer Grandmaster** (`A2` point-blank shot vents `-10` Heat & doubles `A5` Gunwale Salvo spread) |
| **04 · Knightly Bastard** (*Fiore Posta di Donna*) | **`S-04` Knightly Bastard Specialist** | `MD-2.3` **Versatile Grip & Counter-Bind** *(or `MD-4.3`)* | **`G-04` Armizare Master of Defense** (`A4` master-parry chains free `A2` pommel daze & radiant `A5` Zornhau) |
| **05 · Hoplite Phalanx** (*Spear & Shield*) | **`S-05` Hoplite Phalanx Specialist** | `MD-4.3` **Shield-Wall & Line Synchronization** | **`G-05` Phalangite Lockstep Grandmaster** (`A4` Othismos block resets `A5` Ground-Pin & empowers `A2` `1.35×` shockwave) |
| **06 · Legionary** (*Pilum & Scutum*) | **`S-06` Legionary Specialist** | `MD-4.3` **Shield-Wall & Line Synchronization** | **`G-06` Triarii Testudo Grandmaster** (`A4` Testudo deflects projectiles & adds `+15%` `A5` armor shred) |
| **07 · Viking Raider** (*Huscarl Skjaldborg*) | **`S-07` Viking Raider Specialist** | `MD-4.3` **Shield-Wall & Line Synchronization** | **`G-07` Skjaldborg Shield-Splitter** (`A2` hook strips `-40%` Armor `DUR` & resets `A5` Blood-Eagle Split) |
| **08 · Shield-Breaker** (*Thracian Rhomphaia*) | **`S-08` Shield-Breaker / Kaad Specialist** | `MD-3.3` **Guard-Hook & Drawn-Edge Mastery** | **`G-08` Thracian Rim-Shatterer** (`A2` hook bypasses guard & primes `A5` Rim-Shatter instant guard-break stun) |
| **09 · Daisho** (*Niten Ichi-Ryu*) | **`S-09` Daisho Specialist** | `MD-4.4` **Hybrid Steel & Salvo Synchronization** | **`G-09` Two-Heavens Grandmaster** (`A4` Juji-Dome reflects projectiles & doubles `A5` Niten Double-Cut hits) |
| **10 · Odachi** (*Nodachi Battojutsu*) | **`S-10` Odachi Specialist** | `MD-3.3` **Guard-Hook & Drawn-Edge Mastery** | **`G-10` Tsubame Gaeshi Grandmaster** (`A4` Mizu-Nagare vents `-14` Heat & turns `A5` into a 3-arc vacuum slash) |
| **11 · Zweihander** (*Doppelsöldner*) | **`S-11` Zweihander Specialist** | `MD-2.3` **Versatile Grip & Counter-Bind** | **`G-11` Doppelsöldner Vortex Grandmaster** (`A4` whirling guard deflects while moving & grants `A5` hyper-armor) |
| **12 · Cataphract** (*Contus & Sarissa*) | **`S-12` Cataphract & Phalanx Specialist** | `MD-2.4` **Single-Arm Gyro-Torque Mastery** *(or `MD-4.3`)* | **`G-12` Clibanarii Cataphract Grandmaster** (Max charge `μ` `A2` & `A5` pierce lines & trigger grounded knockdowns) |
| **13 · Yeoman Longbow** (*Agincourt Stake-Line*) | **`S-13` Yeoman Longbow Specialist** | `MD-5.3` **Heavy Draw & Trajectory Mastery** | **`G-13` Agincourt Storm-Bow Grandmaster** (`A4` non-blocking backstep plants `-40%` slow stake-field & charges `A5` `1.35×`) |
| **14 · Mounted Archer** (*Parthian Cantabrian*) | **`S-14` Mounted Archer Specialist** | `MD-5.3` **Heavy Draw & Trajectory Mastery** | **`G-14` Parthian Whirlwind Grandmaster** (`A4` non-blocking snap-vault resets `[B]` dash & adds homing `A5` arrows) |
| **15 · Repeating Arbalest** (*Chu-Ko-Nu Volley*) | **`S-15` Repeating Arbalest Specialist** | `MD-5.4` **Cyclic Feed & Salvo Synchronization** | **`G-15` Zhuge Repeater Grandmaster** (`A4` non-blocking backstep reloads `+50%` mag & links carriers into `A5`) |
| **16 · Archmage Staff** (*Astral Fulcrum*) | **`S-16` Archmage Staff Specialist** | `MD-5.5` **Channeling & Fulcrum Reach** | **`G-16` Astral Convergence Grandmaster** (`A4` non-blocking repulsion vents `-16` Heat & `A5` singularity pulls foes inward) |
| **17 · Siege Battery** (*Bombardier Fire-Mission*) | **`S-17` Siege Battery Specialist** | `MD-5.4` **Cyclic Feed & Salvo Synchronization** | **`G-17` Sovereign Bombardier Grandmaster** (`A4` non-blocking blast-backstep applies `+25%` Optic Paint for `A5` barrage) |
| **18 · Scepter & Spellblade** (*Hierophant & Conduit*) | **`S-18` Scepter & Spellblade Specialist** | `MD-4.4` **Hybrid Steel & Salvo Synchronization** | **`G-18` Hierophant Conduit Grandmaster** (`A4` deflection restores `+20` Shield & empowers `A5` with a `48px` wave) |
| **19 · Twin-Soul Stance** (*Bespoke Legendary*) | **`S-19` Masamune & Muramasa Twin-Soul** | *Intrinsic (`Yawarakai-Te` + `Juuchi Yosamu`)* | *Inherits `TWIN_BLADE_DUAL_EXECUTION` (`2×` strike execution & 100% all-phase `20%` DR).* |