# Project Orion — Combat & Systems Balance Update (`v2.1.1`)

*Standalone mechanical specification covering Shield Energy Draw, Reactor & Active Loader Equipment Bias, Global CC Diminishing Returns, Damage Reduction Caps, and Class II Energy Shield Slot Alignment.*

---

## Summary of Changes

| System | Previous Behavior (`v2.1`) | New Specification (`v2.1.1`) | Primary Design Goal |
| :--- | :--- | :--- | :--- |
| **1. Class I Basic Aether Field** | Flat `-X` damage reduction per hit with zero energy draw; breaks on single hit `> 2.0× X`. | Draws **`2E` per absorbed hit** (`0E` collapse collapses the field); retains `-X` flat shave and `> 2.0× X` shatter. Includes **Engine Note** to implement native regeneration parity with Class II shields. | Prevent infinite zero-cost negation of rapid light attacks while keeping the `0-Energy` bus interactive. |
| **2. Reactor & Active Loader Equipment Bias** | Generic `melee_hit` / `weapon_swap` ICDs (`0.35s–0.55s`) out-produced core reactors (`25.7–29.1 E/s`). | Tightened Active Loader ICDs (`0.90s–1.25s`) and introduced explicit **Melee vs. Ranged/Mobility Equipment Bias** verified against each reactor's manufacturer lore. | Ensure Core Reactors remain the primary energy engine while loaders reward playstyle-matched weapon kits. |
| **3. Crowd Control Diminishing Returns** | No global diminishing returns on sequential stuns/knockdowns (`4.5s+` stun-lock chains possible). | Global **`100% → 50% → 3.0s Unstoppable`** CC Diminishing Returns on a `6.0s` rolling window. | Preserve high-impact stagger/stun windows while eliminating deterministic stun-locks in PvE and PvP. |
| **4. Non-Guard Damage Reduction Cap** | Uncapped multiplicative DR stacking (`S-19` + `3.B2` + `4.A1` + Heavy `RTG` = `410+` EHP). | Hard cap of **`35%` total non-guard Damage Reduction** from feats, stances, and relics (`Rule P-08`). | Protect the `200` Frame Integrity lethality curve across all weight brackets. |
| **5. Class II Shield Slot Alignment** | `Corona`, `Mote`, `Disc`, and `Rhom` appeared in `slot2` off-hand lists in `M-01..M-13` and `S-01..S-18`. | Restricted Class II Energy Projectors strictly to **`slot3` (Aux Back Mount)** across all weapon, feat, and codex tables. | Eliminate slot contradictions between Section 3.2/4.3 and Sections 7.1/8.7/8.8. |

---

## 1. Layer 1 Defense: Class I Basic Aether Field Energy Draw & Native Regen Note

### 1.1 Per-Hit Energy Draw (`2E / Absorbed Hit`)
To prevent the default chassis **Class I Basic Aether Field** (`Value X`) from indefinitely negating rapid multi-hit attacks (`SV-12 Viper`, light combo chains, or micro-darts) at zero resource cost:
- **Absorption Cost:** Whenever the Class I Basic Aether Field shaves damage off an incoming hit (`Damage Shaved > 0`), it draws **`2E`** from the mech's stored Reactor Energy reservoir.
- **Insufficient Energy Fallback:**
  - If stored Energy is `< 2E` when a hit lands, the field absorbs up to the available ratio (`1E = 50%` of flat `-X` shave) and immediately triggers a **`0-Energy` Power-Trip Collapse (`0.45s` lockout)**, shattering the Basic Aether Field into its **`5.0s` overload break**.
  - Single hits exceeding **`2.0× X`** still shatter the field immediately for **`5.0s`** regardless of remaining energy.

### 1.2 Engineering Roadmap Note — Native Shield Regeneration Parity
> [!IMPORTANT]
> **Implementation Note (`Shield Regen Parity`)**: Class I Basic Aether Fields currently rely on static flat-shave thresholds (`X`) and binary `5.0s` break timers without a continuous recovery curve. **Next Pass Action Item:** Implement **native regeneration** on Class I Basic Aether Fields so that partial field integrity / overload recovery scales dynamically with chassis Reactor Heat venting and Shield Regen Delay modifiers—bringing Class I recovery mechanics into full parity with Class II Advanced Energy Shields (`Corona`, `Mote`, `Disc`, `Rhom`).

---

## 2. Reactor & Parallel `0G` Sub-System Equipment Bias (Verified Against Descriptions)

### 2.1 Core Reactor Family & Lore-Verified Equipment Bias (`slot: 'reactor'`)
Each Core Reactor's lore description defines a specific thermal or kinetic engineering philosophy. Under `v2.1.1`, each reactor grants an explicit **Equipment Efficiency Bias** (`-12%` Action Energy Cost or `+15%` Cycle Cadence) when executing skills from its matching weapon domain:

| Reactor ID & Name | Lore Description & Heritage | Verified Equipment Bias | Mechanical Bonus (`v2.1.1`) |
| :--- | :--- | :---: | :--- |
| `reactor_pnsy_turbine_mk4`<br>**PNSY Alchemic Turbine Core Mk.IV** | *Warrior · PNSY* — High-RPM alchemic kinetic turbine built for relentless frontline skirmishing. | **Melee & Physical Shield Bias** | **`-12%` Energy Cost** on Melee combos (`Actions 1–5`), Shield Bashes, and `[B]` Dash activations. |
| `reactor_rad_battleheart_mk5`<br>**RAD Battleheart Ether Reactor Mk.V** | *Marauder · RAD* — Heavy siege battleheart tuned for recoil absorption and high-caliber ordnance. | **Heavy Ordnance & Two-Handed Bias** | **`-12%` Energy Cost** on Heavy (`>= 15 WT`) Melee, Heavy Bows (`Long`/`Great`), and `Blast`/`Meteoric` Casters & Carriers. |
| `reactor_ti_manaheart_mk4`<br>**TI Manaheart Reactor Mk.IV** | *Guardian · Trinity* — Harmonic barrier core engineered to sustain defensive wards and shield lines. | **Shield Guard & Ward Bias** | **`-15%` Energy Cost** on `Action 4` Guard/Parry, Class I/II Shield absorption, and `Action 6` Utility wards. |
| `reactor_vx_phantom_mk3`<br>**VX Phantom Core Mk.III** | *Rogue · VX* — Ultralight low-emission core built for rapid bursts, stealth maneuvers, and snap-draws. | **Light Weapon & Mobility Bias** | **`-12%` Energy Cost** on Light (`<= 8 WT`) Weapons, Short/Recurve/Reflex Bows, and Stealth/Dash skills. |
| `reactor_arc_infinite_well_mk6`<br>**ARC Infinite Well Reactor Mk.VI** | *Wizard · Arcanum* — High-capacitance astral well calibrated for sustained beams and long-range projection. | **Caster & Beam/Wave Bias** | **`-12%` Energy Cost** on all `Beam`, `Wave`, `Arc`, `Pulse`, and `Stellar` Caster skills and sustained channels. |
| `reactor_sanc_heartwell_mk4`<br>**SANC Heartwell Reactor Mk.IV** | *Cleric · Sanctum* — Resonant choir-well core balancing harmonic wave projection with triage recovery. | **Harmonic Wave, Mace & Utility Bias** | **`-12%` Energy Cost** on `Wave`/`Pulse` skills, `Impact & Axes` weapons, and `Action 6` Triage Utilities. |
| `storage_cd_erd_lodestone`<br>**Crystal Dynamics ERD Lodestone** | *Warrior · Storage* — Kinetic-inductive lodestone reservoir that recycles close-quarters momentum. | **Melee & Mid-Range Ballistic Bias** | **`-10%` Energy Cost** on Melee strikes and `Bolt Caster` salvos. |
| `storage_vx_shadow_capacitor`<br>**VX Shadow Capacitor** | *Rogue · Storage* — High-discharge phase capacitor tailored for rapid ambush volleys and dash-cancels. | **Light Ranged & Ambush Bias** | **`-10%` Energy Cost** on Light Casters/Bows and post-dash attacks. |
| `reactor_crafted_hematite_furnace`<br>**Synthesized Ichor Overbore Core** | *Crafted (`Hematite + Carnelian`)* — High-output thermal boiler built for sustained heavy suppression. | **Melee & Heavy Suppression Bias** | **`-12%` Energy Cost** on Melee finishers and `Bolt`/`Blast` sustained fire. |
| `reactor_crafted_moonstone_well`<br>**Synthesized Harmonic Mana Condenser** | *Crafted (`Moonstone + Demantoid`)* — Stabilized harmonic condenser built for barrier integrity and cooldown cycling. | **Shield & Cooldown Utility Bias** | **`-12%` Energy Cost** on Shield skills and `Action 3`/`5`/`6` active abilities. |
| `reactor_crafted_rubellite_well`<br>**Synthesized Ether Phase-Well Core** | *Crafted (`Rubellite + Kyanite`)* — High-frequency phase-well tuned for precision ranged and beam bursts. | **Precision Ranged & Beam Bias** | **`-12%` Energy Cost** on Bows, `Beam`/`Arc` Casters, and sweetspot hits. |

### 2.2 Rebalanced `0G` Active Loading Sub-Systems (`slot: 'reactorLoader'`)
To ensure Active Loaders supplement Core Reactors (`18.7–24.3 Gross E/s`) by `~35%–55%` rather than replacing them via `0.35s` basic-attack or weapon-swap spam, ICDs are normalized to **`0.90s–1.25s`** and aligned to **Melee vs. Ranged/Tactical** triggers:

| ID & Sub-System Name | Equipment Bias | Updated Trigger & ICD (`v2.1.1`) | Energy & Thermal Payload |
| :--- | :---: | :--- | :--- |
| `rload_rad_kinetic_dynamo`<br>**RAD Kinetic-Impact Dynamo** | **Melee Bias** | `melee_combo_finisher` or `melee_hit` (**`1.00s` ICD**, up from `0.45s`) | Restores **`+11E`** (`11.0 E/s` max ceiling) / `+3 WT` Mass. |
| `rload_vx_phase_siphon`<br>**VX Phase-Slip Induction Siphon** | **Ranged & Mobility Bias** | `dash_activation`, `backstab_or_sweet_spot` (ranged/melee), or `timed_parry` (**`1.00s` ICD**, up from `0.60s`) | Restores **`+12E`** and vents **`-6 Heat`** (`12.0 E/s` max ceiling) / `-10` Max Energy. |
| `rload_sanc_harmonic_cycler`<br>**SANC Harmonic Guard Cycler** | **Shield & Caster Bias** | `support_or_guard_block`, `timed_parry`, or `ranged_sweetspot_hit` (**`0.95s` ICD**, up from `0.50s`; *removed generic `weapon_swap` trigger*) | Restores **`+11E`** and vents **`-5 Heat`** (`11.6 E/s` max ceiling) / `+4%` Cycle Interval. |
| `rload_crafted_hematite_turbine`<br>**Synthesized Hematite Impact Turbine** | **Heavy Melee Bias** | `melee_combo_finisher` or heavy slam (**`1.20s` ICD**, up from `0.55s`; *requires combo finisher or heavy strike*) | Restores **`+16E`** (`13.3 E/s` max ceiling) / `+8%` Thermal Efficiency. |
| `rload_crafted_spinel_flywheel`<br>**Synthesized Spinel Tempo Flywheel** | **Ranged Salvo & Dash Bias** | `dash_activation` or ranged `Action 3`/`Action 5` salvo (**`0.90s` ICD**, up from `0.35s`; *removed generic `weapon_swap` trigger*) | Restores **`+10E`** (`11.1 E/s` max ceiling) / `-15` Max Energy. |

---

## 3. Global Crowd Control Diminishing Returns (`Section 3.1` Addition)

To prevent deterministic stun-locks when chaining `M-01 Shield Charge` (`1.4s`), `2.X1 Guardian's Dash` (`1.2s`), `mod_arms_shock_grapple` (`1.2s`), and `mod_legs_seismic_stomp` in PvE or PvP, all **Hard Crowd Control** effects (**Stun**, **Grounded Knockdown**, and **Petrify**) obey a universal **`6.0s` Rolling Diminishing Returns Window**:

| Application Count (within `6.0s` of prior CC end) | Effective CC Duration | Target State After CC Expires |
| :---: | :---: | :--- |
| **1st Hard CC** | **`100%`** Full Duration (`1.0×`) | Opens `6.0s` DR tracking window. |
| **2nd Hard CC** | **`50%`** Duration (`0.5×`) | Refreshes `6.0s` DR tracking window. |
| **3rd Hard CC** | **`0%` (Immune)** | Target enters **`3.0s` Unstoppable Grace** (full immunity to Stun, Knockdown, and Stagger; DR window resets cleanly after `3.0s`). |

- **Exception (`Aegis of the Gorgon`)**: *Medusa's Head* (`BYPASS_BOSS_CC_IMMUNITY_PETRIFY`) still penetrates innate boss CC immunity on its first application, and then applies its own `8.0s` *Stone-Hardened* immunity alongside the global DR tracker.

---

## 4. Non-Guard Damage Reduction Cap (`Rule P-08` Amendment)

Under **`Rule P-08` (`BCU = 54` & Tempo Guardrails)**, external non-guard Damage Reduction sources—including **Yawarakai-Te & Juuchi Yosamu** (`20%` DR), **`3.B2 Martyr's Resolve`** (`+20%` DR), and **`4.A1 Veil of Mercy`** (`18%` DR)—combine **multiplicatively** and are **hard-capped at `35%` total Damage Reduction (`drTotal <= 0.35`)** before Layer 2 Armor Rating (`RTG`) is evaluated:

$$\text{DR}_{\text{non-guard}} = \min\!\Big(0.35,\; 1 - \prod_{i}(1 - \text{dr}_i)\Big)$$

- **Design Impact:** A pilot combining *Yawarakai-Te & Juuchi Yosamu* (`20%`) with *Martyr's Resolve* (`20%`) reaches `1 - (0.80 × 0.80) = 36%`, which clamps cleanly to **`35%`**, preserving the tactical value of `200` Frame Integrity and active directional guarding (`Mode A` / `Mode B`).

---

## 5. Class II Advanced Energy Shield (`slot3` Aux) Documentation Alignment

In accordance with **Section 3.2** and **Section 4.3**, **Class II Advanced Energy Shields** (`Corona`, `Mote`, `Disc`, `Rhom` and their Magitech variants `TI-350 Radiant Corona`, `CL-150 Ward Mote`, `VX-10 Eclipse Disc`) equip **strictly in the `slot3` (Auxiliary Back Mount) slot**, carry **`0` active weapon skills**, and project a regenerating Layer 1 Energy Shield Pool (`Break Cooldown = floor(MaxPool / 50)` sec).

### 5.1 Section 7.1 Table Split (`Class III Physical Shields` vs. `Class II Energy Shield Projectors`)
- **Class III Physical Shields (`slot1` Main Hand / `slot2` Side Hand · Full 5-Action Movesets):** `Buckler`, `TI-110 Aegis Buckler`, `Heater`, `Tower`, `Norman`, `Scutum`, `TI-400 Aegis Scutum`, and `Aegis` (*Aegis of the Gorgon*).
- **Class II Energy Shield Projectors (`slot3` Aux Back Mount Only · `0` Active Skills · True Layer 1 Pool):** `Corona`, `TI-350 Radiant Corona`, `Mote`, `CL-150 Ward Mote`, `Disc`, `VX-10 Eclipse Disc`, and `Rhom`.

### 5.2 Updated Qualifying Weapon Lists in Sections 8.7 & 8.8
`Corona`, `Mote`, `Disc`, and `Rhom` are removed from all `slot2` off-hand shield lists in Bucket A and Bucket B, while remaining valid **dorsal `slot3` Auxiliary companions** where appropriate:
- **`M-01 Shield Charge` & `M-02 Guarded Fire`:** Qualify with **Class III Physical Shields** (`Buckler`, `Heater Shield`, `Norman Shield`, `Scutum`, `Tower Shield`) in `slot2` (while optionally running a Class II Energy Projector in `slot3`).
- **`M-13 Pommel & Bind Crush`:** Qualifies with Straight Blades, Curved Blades, Polearms, Blunt/Cleavers, `Kaad`, and **Class III Physical Shields** (`Buckler`, `Heater Shield`, `Norman Shield`, `Scutum`, `Tower Shield`).
- **`S-01 Sword & Buckler` & `S-02 Spear & Buckler`:** Require `Buckler` in `slot2` (compatible with any Class II Projector mounted in `slot3`).
- **`S-04 Knightly Bastard`, `S-05 Spear & Shield`, `S-07 Viking Raider`, & `S-12 Cataphract`:** Qualify with 1H/2H grips or **Class III Physical Shields** (`Buckler`, `Heater Shield`, `Norman Shield`, `Scutum`, `Tower Shield`) in `slot2`.
- **`S-18 Scepter & Spellblade Specialist`:** Qualifies with `Mace`, `Hammer`, `Cudgel`, `Club`, `Arming Sword`, `Spatha`, `Bastard Sword`, `Katana`, `Falchion`, or `Messer` paired with a `slot2` Physical Shield (`Heater Shield`, `Buckler`) or 1H Caster (`Pulse Caster`, `Arc Caster`, `Beam Caster`, `Wave Caster`), plus an optional `slot3` Class II Projector (`Corona`, `Mote`, `Rhom`, `Disc`).