# Project Orion — Reactor & Energy System Overhaul (`v2.1` Design & Engineering Spec)

*A complete mechanical, mathematical, equipment, and feat specification replacing the legacy static `100 E` pool with the **Dynamic Energy Bus Architecture** (`Variable Component Demand`, `Reactor Generation Meta-Stats`, `Zero-Energy Shield-Break & Action Interrupt`, and `Three Parallel Reactor Sub-Systems`).*

---

## 📑 Table of Contents

1. **[Architectural Summary & Core Energy Laws](#1-architectural-summary--core-energy-laws)**
2. **[Component Energy Demand Profiles (`Constant Upkeep` vs. `Active Burst Draw`)](#2-component-energy-demand-profiles-constant-upkeep-vs-active-burst-draw)**
3. **[Reactor Generation Meta-Stats (`Output`, `Cadence`, `Efficiency` & `Net E/s`)](#3-reactor-generation-meta-stats-output-cadence-efficiency--net-es)**
4. **[Zero-Energy Collapse (`Energy = 0` Shield Break & Action Interrupt)](#4-zero-energy-collapse-energy--0-shield-break--action-interrupt)**
5. **[Three Parallel Reactor Sub-Systems (`Discharge`, `Storage`, `Active Loading`)](#5-three-parallel-reactor-sub-systems-discharge-storage-active-loading)**
6. **[Sub-System Hardware Catalogs (`Mech-Unique` & `Material-Crafted`, `0G` Baseline)](#6-sub-system-hardware-catalogs-mech-unique--material-crafted-0g-baseline)**
7. **[Cross-System Integration with Layer 1 Shields (`v2.1` Shield Overhaul)](#7-cross-system-integration-with-layer-1-shields-v21-shield-overhaul)**
8. **[Gemstones, Weapon/Armor Mods & Belt Flask Re-Alignment](#8-gemstones-weaponarmor-mods--belt-flask-re-alignment)**
9. **[Feat & Martial Codex Integration (`Rules P-01`–`P-12`)](#9-feat--martial-codex-integration-rules-p-01p-12)**
10. **[State Schema, Save Migration & `ORION_Nyx_v2.save.json` Verification](#10-state-schema-save-migration--orion_nyxv2savejson-verification)**

---

## 1. Architectural Summary & Core Energy Laws

In `Project Orion v2.0`, Energy functioned as a static `100`-point bar with flat passive recovery and uniform consumption. The **`v2.1` Energy System Overhaul** turns Energy into a live power-bus simulation connecting **Reactor Generation** directly to **Component Demand**:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    DYNAMIC REACTOR & ENERGY BUS (v2.1)                      │
├─────────────────────────────────────────────────────────────────────────────┤
│  [CORE REACTOR]                                                             │
│  • Output (energyPerCycle)   ──► Discrete energy pulse per cycle            │
│  • Cadence (cycleIntervalSec)──► Pulse frequency (e.g., 0.8s – 1.6s)        │
│  • Efficiency (thermalEff)   ──► Heat generated per unit of Energy produced │
├──────────────────────────────┬──────────────────────────────────────────────┤
│  PARALLEL SUB-SYSTEMS (0G)   │  EQUIPPED LOADOUT DEMAND                     │
│  1. Storage (reactorStorage) │  • Constant Upkeep (upkeepPerSec):           │
│     Max buffer & reserve     │    Continuous drain (Swords, Energy Shields, │
│  2. Discharge (reactorDisch) │    Optics, Sensors, Actuators)               │
│     Max burst rate & shunt   │  • Active Burst Draw (actionEnergyCost):     │
│  3. Active Loading (Loader)  │    Per-action spike (Casters, Bows, Guard    │
│     Combat energy injection  │    Blocks, Utilities, Booster Dash)          │
└──────────────────────────────┴──────────────────────────────────────────────┘
                                       │
                        If Stored Energy Hits 0 (E <= 0):
                        ├──► 1. Immediate Layer 1 Shield Break
                        └──► 2. Immediate Current Action Interrupt
```

### Core Design Laws
1. **Archetype-Logical Energy Demand**: Every equipped weapon, shield, and chassis module has a baseline energy demand split into **Constant Upkeep (`upkeepPerSec`)** and **Active Burst Draw (`actionEnergyCost`)**. Physical melee weapons draw higher constant energy to sustain edge-harmonization/servo fields with near-zero swing cost, while casters draw zero constant idle energy but consume large active bursts per discharge.
2. **Variable & Modifiable Demand**: Component energy demand is never hardcoded to a weapon class—each individual item has its own baseline values that can be raised or lowered by weapon parts (`wmod_*`), reactor sub-systems, gemstones, and feats.
3. **Zero-Energy Power Collapse (`Energy = 0`)**: Depleting stored energy to `0` immediately **breaks your active Layer 1 Shield** (forcing a Basic Aether Field into `broken` state or forcing an Advanced Energy Shield into its `floor(maxShieldPool / 50)` second cooldown) and **interrupts any in-progress action** (attack combo, bow draw, beam channel, utility pulse, or booster dash).
4. **Zero New Gem Slots Policy**: The three new parallel reactor sub-systems (**`Discharge`**, **`Storage`**, **`Active Loading`**) have **`0G` gemstone sockets** by default and do not add extra gem slots to the chassis unless an explicit modification grants one.

---

## 2. Component Energy Demand Profiles (`Constant Upkeep` vs. `Active Burst Draw`)

Every equipped item contributes to the mech's total **Constant Upkeep (`∑ upkeepPerSec`)** while active, and deducts **Active Burst Draw (`actionEnergyCost`)** when triggered.

### 2.1 Weapon & Shield Archetype Energy Profiles (`115` Canonical Items)
| Equipment Class | Constant Upkeep (`upkeepPerSec`) | Active Burst Draw (`actionEnergyCost`) | Mechanical Rationale & Archetype Variance |
| :--- | :---: | :---: | :--- |
| **Straight Blades** (`slot1` / `slot2`) | **`1.2 – 2.2 E/s`** | **`0 E` basic** (`3–5 E` heavy/skill) | Constant magnetic edge-containment & hilt gyro stabilization; free basic swings (`0 E`). |
| **Curved Blades** (`slot1` / `slot2`) | **`1.4 – 2.4 E/s`** | **`0 E` basic** (`3–6 E` iai/skill) | High-frequency harmonic edge oscillation (`S-8 Ghost Katana` = `1.6 E/s`); near-zero basic slash cost. |
| **Impact & Axes** (`slot1` / `slot2`) | **`1.0 – 2.0 E/s`** | **`0–1 E` basic** (`4–7 E` slam/skill) | Inertia-capacitor counterweight charging while drawn; kinetic momentum drives basic strikes. |
| **Spears & Polearms** (`slot1` / `slot2`) | **`0.8 – 1.6 E/s`** | **`1–2 E` basic** (`3–5 E` lunge/skill) | Moderate shaft balancer upkeep with minor thrust-assist impulse. |
| **Bows** (`slot1`) | **`0.4 – 0.8 E/s`** | **`3–7 E` per draw** (`1.5 E/s` hold) | Minimal idle draw; electromagnetic limb tensioners draw energy during draw & full-charge hold. |
| **Casters** (`slot1` / `slot2`) | **`0.0 – 0.3 E/s`** | **`6–18 E` per shot** (`8 E/s` beam) | **Zero constant idle draw** on standard casters (`0.3 E/s` on `Stellar`/`Meteoric` cores); high active burst draw per bolt, blast, or beam tick. |
| **Carriers & Munitions** (`slot3` `Aux`) | **`0.3 – 0.8 E/s`** | **`4–10 E` per salvo** | Low magazine indexing upkeep; active salvo launch consumes moderate burst energy. |
| **Physical Shields** (`slot2` / `slot1`) | **`0.5 – 1.0 E/s`** | **`2–5 E` per blocked hit** (`4 E` bash) | Low grip/rim upkeep; absorbing impacts while holding `Action 4` draws active stabilization energy (`0 E` on `Aegis` unbreakable hook). |
| **Advanced Energy Shields** (`slot3` `Aux`) | **`2.5 – 4.5 E/s`** *(active)*<br>**`0.0 E/s`** *(broken/CD)* | **`0 E` per hit** *(uses Shield HP)* | Continuous projector upkeep while online (`Mote`: `2.5 E/s`, `CL-150 Ward Mote`: `3.0 E/s`, `Corona`: `3.6 E/s`, `Rhom`: `4.5 E/s`). Drops to `0 E/s` while broken. |

### 2.2 Chassis Hardware Baseline Energy Demand (`84` Items)
| Chassis Slot | Constant Upkeep (`upkeepPerSec`) | Active Burst Draw (`actionEnergyCost`) | Notes |
| :--- | :---: | :---: | :--- |
| **Exterior Armor (`Coreplate`, `Head Dome`, `Arm Aperture`)** | **`0.0 – 1.2 E/s`** | `0 E` | `0.0 E/s` on Heavy/Ballistic plating (`BWI`, `Ironveil`, `Camelot Knight`); `0.6–1.2 E/s` on active-field sets (`Dawnforge`, `Arcanum`, `Sanctum`). |
| **Optics Suite (`Head Optics`)** | **`0.8 – 1.8 E/s`** | `0 E` | Scales with Bonus Light (`+1` to `+3` tiles) and lock-on telemetry range (`Veilsight` = `1.2 E/s`). |
| **Sensory A & B (`Head Sensory`)** | **`0.5 – 1.2 E/s` each** | `0 E` | Active radar/threat-grid ping upkeep (`VX Phantom Network Sensor` = `0.9 E/s`). |
| **Arm Actuators (`Arms Internal`)** | **`0.6 – 1.4 E/s`** | **`1–2 E` on melee finisher** | Servo-assisted strike velocity & recoil compensation (`ARC Prism Refractors` = `1.1 E/s`). |
| **Leg Striders (`Legs Internal`)** | **`0.5 – 1.2 E/s`** | **`4–8 E` on Booster Dash `[B]`** | Idle gyro-stabilization (`Carnelian Outriggers` = `0.8 E/s`) + burst thruster draw on `[B]`. |
| **Utility Module (`Action 6`)** | **`0.2 – 0.6 E/s`** | **`8–16 E` on activation** | Standby capacitor charge (`Phantom Shroud` = `0.4 E/s` idle, `12 E` active; returns `+30 E` on ambush hit). |

---

## 3. Reactor Generation Meta-Stats (`Output`, `Cadence`, `Efficiency` & `Net E/s`)

The **Core Reactor** (`reactorCore`) produces energy in discrete pulses rather than a flat constant, governed by three meta-stats modified by **Feats**, **Mods**, **Sub-Systems**, and **Gemstones**:

### 3.1 Core Reactor Meta-Stat Equations
1. **Output (`energyPerCycle`)**: Raw energy injected into the bus per reactor cycle.
   $$\text{Effective Output} = \text{Base Output} \times (1 + \sum \text{Output\%}_{\text{feats/mods/gems}})$$
2. **Cadence / Frequency (`cycleIntervalSec`)**: Seconds between reactor generation pulses (`clamped [0.50s, 2.50s]`).
   $$\text{Effective Cadence} = \frac{\text{Base Cadence}}{1 + \sum \text{Frequency\%}_{\text{feats/mods/gems}}}$$
3. **Thermal Conversion Efficiency (`thermalEfficiency`, `[0.40, 0.95]`)**: Fraction of generated energy converted cleanly without waste heat. Every generation pulse adds waste heat to the Reactor:
   $$\Delta \text{Heat}_{\text{cycle}} = \text{Effective Output} \times (1 - \text{thermalEfficiency})$$
   *(Higher `thermalEfficiency` = cooler operation per unit of energy produced; overclocked Ichor cores trade lower efficiency for massive `energyPerCycle` pulses).*
4. **Net Energy Balance (`Net E/s`)**:
   $$\text{Gross Generation (E/s)} = \frac{\text{Effective Output}}{\text{Effective Cadence}}$$
   $$\text{Net Balance (E/s)} = \text{Gross Generation (E/s)} - \sum \text{upkeepPerSec}_{\text{equipped}}$$

### 3.2 Canonical Core Reactor Meta-Stat Profiles (`11` Reactors)
| Reactor ID & Name | Family & Tier | Base Output (`energyPerCycle`) | Base Cadence (`cycleIntervalSec`) | Gross `E/s` | Thermal Efficiency | Passive Heat Vent |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `reactor_pnsy_turbine_mk4` — **PNSY Alchemic Turbine Mk.IV** | `Ichor` (`2G`) | **`24 E`** | `1.50s` | `16.0 E/s` | `0.72` (`+6.7 Heat/cycle`) | `10.0/s` |
| `reactor_rad_battleheart_mk5` — **RAD Battleheart Mk.V** | `Ichor` (`2G`) | **`28 E`** | `1.60s` | `17.5 E/s` | `0.68` (`+9.0 Heat/cycle`) | `11.5/s` |
| `reactor_ti_manaheart_mk4` — **TI Manaheart Mk.IV** | `Mana` (`2G`) | **`20 E`** | `1.25s` | `16.0 E/s` | **`0.86`** (`+2.8 Heat/cycle`) | `8.5/s` |
| `reactor_sanc_heartwell_mk4` — **SANC Heartwell Mk.IV** | `Mana` (`2G`) | **`19 E`** | `1.20s` | `15.8 E/s` | **`0.88`** (`+2.3 Heat/cycle`) | `8.0/s` |
| `reactor_vx_phantom_mk3` — **VX Phantom Mk.III** | `Ether` (`2G`) | **`15 E`** | **`0.90s`** | `16.7 E/s` | `0.82` (`+2.7 Heat/cycle`) | `7.5/s` |
| `reactor_arc_infinite_well_mk6` — **ARC Infinite Well Mk.VI** | `Ether` (`2G`) | **`18 E`** | **`0.85s`** | **`21.2 E/s`** | `0.78` (`+4.0 Heat/cycle`) | `9.0/s` |
| `reactor_crafted_hematite_furnace` — **Synthesized Hematite Furnace** | `Ichor` (`1G`) | **`22 E`** | `1.45s` | `15.2 E/s` | `0.70` (`+6.6 Heat/cycle`) | `9.5/s` |
| `reactor_crafted_moonstone_core` — **Synthesized Moonstone Core** | `Mana` (`1G`) | **`17 E`** | `1.20s` | `14.2 E/s` | **`0.85`** (`+2.6 Heat/cycle`) | `7.5/s` |
| `reactor_crafted_rubellite_cell` — **Synthesized Rubellite Cell** | `Ether` (`1G`) | **`14 E`** | **`0.95s`** | `14.7 E/s` | `0.80` (`+2.8 Heat/cycle`) | `7.0/s` |
| `storage_cd_erd_lodestone` — **Crystal Dynamics ERD Lodestone** | `Mana` (`1G` Legacy) | **`14 E`** | `1.25s` | `11.2 E/s` | `0.84` | `6.5/s` |
| `storage_vx_shadow_capacitor` — **VX Shadow Capacitor** | `Ether` (`1G` Legacy) | **`12 E`** | `1.00s` | `12.0 E/s` | `0.82` | `6.0/s` |

---

## 4. Zero-Energy Collapse (`Energy = 0` Shield Break & Action Interrupt)

Whenever continuous `upkeepPerSec * dt` or a burst `actionEnergyCost` drives `state.energy <= 0`:

```
  [STORED ENERGY HITS 0 (energy <= 0)]
        │
        ├──► 1. CLAMP & POWER-TRIP LOCKOUT
        │       • energy = 0
        │       • powerTripTimer = 0.45s (prevents immediate action re-trigger)
        │
        ├──► 2. IMMEDIATE CURRENT ACTION INTERRUPT
        │       • Cancels active melee swing windup / finisher
        │       • Cancels active bow draw / hold
        │       • Cancels active caster volley / continuous beam channel
        │       • Cancels active Booster Dash [B] / Action 6 Utility
        │       • Resets combo step to 0 and applies 0.45s stagger-flinch recovery
        │
        └──► 3. IMMEDIATE LAYER 1 SHIELD BREAK
                • If Basic Aether Field mode:
                  - basicBroken = true (0 disruption until restored by feat/mod/flask)
                • If Advanced Energy Shield mode (slot3):
                  - energyPool = 0
                  - energyPhase = 'cooldown'
                  - cooldownTimer = floor(maxEnergyPool / 50)
```

### Reference Deterministic Resolver (`consumeEnergy`)

```ts
export function consumeEnergy(state: MechCombatState, amount: number): boolean {
  if (amount <= 0) return true;
  state.energy = Math.max(0, state.energy - amount);

  if (state.energy === 0 && !state.powerCollapsedThisFrame) {
    state.powerCollapsedThisFrame = true;
    state.powerTripTimer = 0.45;
    interruptCurrentAction(state);          // Cancels active attack, channel, draw, or dash
    breakActiveLayer1Shield(state, 'zero_energy'); // Breaks Basic Field or triggers Energy Shield CD
    return false;
  }
  return true;
}
```

> **Telemetry Rule**: The `LOADOUT` and `STATUS` screens display **`Net E/s`** and **`Time-to-Empty`** in real time. If `Net E/s < 0` (for example, pairing a high-upkeep sword + Advanced Energy Shield on a low-output reactor), the HUD highlights the negative drain rate so the pilot knows their shield will collapse once stored energy empties.

---

## 5. Three Parallel Reactor Sub-Systems (`Discharge`, `Storage`, `Active Loading`)

Alongside the **Core Reactor (`reactorCore`)**, every mech chassis supports **three parallel sub-system mounts** (`0G` baseline; no new gem slots added):

### 5.1 Sub-System I: Storage (`reactorStorage`)
* **Primary Role**: Defines maximum Energy reserve (`maxEnergy`), passive retention floor, and emergency reserve buffer.
* **Key Stats**:
  * `maxEnergy`: Total energy reservoir capacity (`60 E` baseline with no Storage module installed; `90 E` to `180 E` with a Storage module).
  * `retentionRate`: Reduces out-of-combat capacitor bleed (`0–100%`).
  * `emergencyBuffer`: Once per `20s`, prevents a single passive upkeep tick from dropping `energy` below `5 E` (does **not** prevent active burst draws from hitting `0 E`).

### 5.2 Sub-System II: Discharge (`reactorDischarge`)
* **Primary Role**: Controls the maximum energy delivery rate (`maxDischargePerSec`), burst surge allowance for high-draw Casters/Utilities, and **Overflow Routing** when `energy === maxEnergy`.
* **Key Stats**:
  * `maxDischargePerSec`: Caps how much active burst energy can be drawn within a `1.0s` sliding window (`25 E/s` baseline without a Discharge busbar; `35–65 E/s` with a Discharge module). Attempts to fire a burst exceeding `maxDischargePerSec` are throttled (`+0.25s` charge delay) rather than crashing the reactor.
  * `overflowRouting`: When a Reactor generation pulse occurs while `energy === maxEnergy`, routes `50%–100%` of the excess energy into **Layer 1 Shield reinforcement**, **Heat Venting**, or **Weapon Overcharge** instead of wasting it.

### 5.3 Sub-System III: Active Loading (`reactorLoader`)
* **Primary Role**: Injects extra energy directly into Storage during combat actions—bridging the gap for negative-`Net E/s` melee builds or rapid-fire caster builds.
* **Key Stats**:
  * `triggerCondition`: Kinetic Impact (`incoming J`), Melee Sweetspot Hit, Timed Parry (`Action 4 Mode B`), Heat Venting, or `[L]` Weapon Swap.
  * `loadPulseEnergy`: Immediate `+E` injected on trigger (bypasses `cycleIntervalSec`, subject to `thermalEfficiency`).
  * `shieldChargeAssist`: Optional circuit that feeds stored Energy into an **Advanced Energy Shield** during its `heat_charging` phase (`30%` $\rightarrow$ `100%`), reducing the `4 Shield : 1 Heat` thermal burden.

---

## 6. Sub-System Hardware Catalogs (`Mech-Unique` & `Material-Crafted`, `0G` Baseline)

All `15` sub-system modules below have **`0G` gem sockets** by default (`no new gem slots`), keeping gemstone economy unchanged while offering deep mechanical customization.

### 6.1 Storage Sub-Systems (`5` Modules · `slot: 'reactorStorage'` · `0G`)
| ID & Name | Origin | Weight | Max Energy (`maxEnergy`) | Special Storage Trait |
| :--- | :---: | :---: | :---: | :--- |
| `rstore_vx_micro_cell` — **VX Micro-Phase Cell** | `MECH_UNIQUE` (`VX`) | `1 WT` | **`95 E`** | Ultralight stealth capacitor; `-15%` passive upkeep on `Utility` and `Optics`. |
| `rstore_cd_lodestone_bank` — **CD Lodestone Capacitor Bank** | `MECH_UNIQUE` (`CD`) | `3 WT` | **`125 E`** | `-8%` all weapon/utility cooldowns while stored energy `> 50%`. |
| `rstore_arc_well_reservoir` — **ARC Æther-Well Reservoir** | `MECH_UNIQUE` (`ARC`) | `4 WT` | **`155 E`** | Highest capacity; grants `+10%` Caster BCU when firing above `100 E`. |
| `rstore_crafted_kyanite_stack` — **Synthesized Kyanite Cell Stack** | `CRAFTED` (`22 Scrap + 1 Kyanite`) | `3 WT` | **`135 E`** | Increases Reactor `cycleIntervalSec` frequency by `+8%`. |
| `rstore_crafted_moonstone_tank` — **Synthesized Moonstone Buffer** | `CRAFTED` (`22 Scrap + 1 Moonstone`) | `4 WT` | **`120 E`** | Grants `Emergency Reserve Buffer` (`20s` CD) + `+10` Basic/Advanced Shield value. |

### 6.2 Discharge Sub-Systems (`5` Modules · `slot: 'reactorDischarge'` · `0G`)
| ID & Name | Origin | Weight | Max Discharge Rate | Special Discharge & Overflow Trait |
| :--- | :---: | :---: | :---: | :--- |
| `rdisch_arc_flux_busbar` — **ARC High-Flux Busbar** | `MECH_UNIQUE` (`ARC`) | `2 WT` | **`55 E/s`** | Reduces Caster & Beam `actionEnergyCost` by **`-15%`**; `100%`-energy overflow boosts next Beam/Pulse hit by `+12%`. |
| `rdisch_ti_aegis_shunt` — **TI Aegis Shunt Coupler** | `MECH_UNIQUE` (`TI`) | `3 WT` | **`40 E/s`** | Routes `100%`-energy overflow directly into **Advanced Energy Shield** (`+4 Shield` per `10 E` overflow) or restores a broken **Basic Aether Field** (`10s` ICD). |
| `rdisch_pnsy_overcurrent_relay` — **PNSY Over-Current Relay** | `MECH_UNIQUE` (`PNSY`) | `3 WT` | **`65 E/s`** | Allows bursts to exceed `maxDischargePerSec` without throttling (`+4` Heat per surge); `-15%` Melee constant upkeep. |
| `rdisch_crafted_rubellite_rail` — **Synthesized Rubellite Bus** | `CRAFTED` (`22 Scrap + 1 Rubellite`) | `2 WT` | **`48 E/s`** | `-10%` active burst cost on `Actions 1–3`; `+10%` projectile velocity on Casters & Bows. |
| `rdisch_crafted_demantoid_vent` — **Synthesized Demantoid Regulator** | `CRAFTED` (`22 Scrap + 1 Demantoid`) | `2 WT` | **`38 E/s`** | `100%`-energy overflow vents `-5` Reactor Heat per cycle and lowers all constant upkeep by `-8%`. |

### 6.3 Active Loading Sub-Systems (`5` Modules · `slot: 'reactorLoader'` · `0G`)
| ID & Name | Origin | Weight | Loading Trigger | Active Energy Injection & Shield Coupling |
| :--- | :---: | :---: | :---: | :--- |
| `rload_rad_kinetic_dynamo` — **RAD Kinetic Impact Dynamo** | `MECH_UNIQUE` (`RAD`) | `4 WT` | Taking Armor/Shield hit or landing Impact slam | Injects **`+8 E`** on taking a hit (`1.5s` ICD) and **`+6 E`** on heavy melee/slam hits; reduces Advanced Shield `4:1` heat trickle to **`4:0.75`**. |
| `rload_vx_phase_siphon` — **VX Phase-Siphon Injector** | `MECH_UNIQUE` (`VX`) | `1 WT` | Sweetspot strike, backstab, or Booster Dash `[B]` | Injects **`+7 E`** on sweetspot/backstab hits (`1.2s` ICD) and **`+5 E`** on timed `[B]` dash; ideal for `Ghost Katana` / `Rogue` builds. |
| `rload_sanc_harmonic_cycler` — **SANC Harmonic Cycle Loader** | `MECH_UNIQUE` (`SANC`) | `2 WT` | Heat venting or stationary anchor (`μ = 0`) | Boosts Reactor `cycleIntervalSec` frequency by **`+22%`** while `μ = 0` or Heat `< 30%`; routes `2 E/s` into Advanced Shield charging to cut heat cost in half. |
| `rload_crafted_hematite_turbine` — **Synthesized Hematite Bleed-Loader** | `CRAFTED` (`22 Scrap + 1 Hematite`) | `3 WT` | Reactor Heat `> 50%` | Converts excess thermal load into **`+4.5 E/s`** bonus generation while Heat `> 50%` (`Ichor` overdrive synergy). |
| `rload_crafted_spinel_flywheel` — **Synthesized Spinel Inertia Flywheel** | `CRAFTED` (`22 Scrap + 1 Spinel`) | `2 WT` | `[L]` Weapon Swap or `Action 4` Timed Parry | Injects **`+10 E`** on `Action 4` Timed Parry (`Mode B`) or Perfect Block (`Mode A`) and **`+5 E`** on `[L]` weapon swap (`3s` ICD). |

---

## 7. Cross-System Integration with Layer 1 Shields (`v2.1` Shield Overhaul)

The **Energy System Overhaul** and **Shield System Overhaul** interlock directly across all three shield classes:

| Layer 1 Shield Class | Energy Upkeep & Active Draw | Behavior on `Energy = 0` Collapse | Sub-System & Heat Synergy |
| :--- | :--- | :--- | :--- |
| **Basic Aether Field** (`Default`) | **`0.5 E/s`** constant upkeep (`0 E/s` while broken) | Immediately transitions to **`basicBroken = true`** (0 disruption until restored). | **TI Aegis Shunt (`Discharge`)** can re-ignite a broken Basic Field using overflow energy (`10s` ICD). |
| **Advanced Energy Shield** (`slot3` `Aux`) | **`2.5 – 4.5 E/s`** constant upkeep while online (`0 E/s` while broken/CD) | Immediately empties `energyPool = 0` and enters **`floor(maxShieldPool / 50)` second cooldown**. | During `heat_charging` (`30%` $\rightarrow$ `100%` at `4 Shield : 1 Heat`), **Active Loading** (`RAD Dynamo`, `SANC Cycler`) can substitute stored Energy to cut heat generation by `25%–50%`. |
| **Physical Shield** (`slot2` / `slot1`) | **`0.5 – 1.0 E/s`** constant + **`2–5 E`** per blocked hit (`Action 4`) | `0` Energy interrupts `Action 4` guard stance (`0.45s` power-trip) and exposes the pilot to unguarded hits, though the Physical Shield item itself never overloads. | **Spinel Inertia Flywheel (`Active Loading`)** injects `+10 E` on every `Action 4` Timed Parry / Perfect Block, making parry-heavy Physical Shield builds energy-positive. |

---

## 8. Gemstones, Weapon/Armor Mods & Belt Flask Re-Alignment

### 8.1 Gemstone Meta-Stat Bonuses (`GEMSTONE_CATALOG`)
Existing sockets on the **Core Reactor (`2G` / `1G`)**, **Exterior Armor**, and **Weapons** now modify Reactor meta-stats and Component Energy Demand without adding new gem slots:
* **Kyanite (`Blue` · `Ether`)**: Reactor socket: **`+12%` Reactor Cadence (frequency)**; Weapon socket: **`-10%` Active Burst Draw (`actionEnergyCost`)**.
* **Rubellite (`Pink` · `Ether`)**: Reactor socket: **`+15%` Reactor Output (`energyPerCycle`)**; Weapon socket: **`-12%` Caster/Beam Active Burst Draw**.
* **Demantoid (`Green` · `Mana`)**: Reactor socket: **`+6%` Thermal Conversion Efficiency** (`-20%` waste heat per cycle); Armor/Weapon socket: **`-10%` Constant Upkeep (`upkeepPerSec`)**.
* **Moonstone (`White` · `Mana`)**: Reactor socket: **`+25` Max Energy Storage (`maxEnergy`)** and **`+8%` Overflow Shunt Efficiency**.
* **Hematite (`Black` · `Ichor`)**: Reactor socket: **`+18%` Reactor Output (`energyPerCycle`)** while Heat `> 50%` (`-4%` Thermal Efficiency).
* **Spinel (`Red` · `Ichor`)**: Reactor socket: **`+10%` Active Loading pulse yield** and **`-12%` Booster Dash `[B]` active energy cost**.
* **Carnelian (`Orange` · `Ichor`)**: Weapon socket: **`-15%` Melee Constant Upkeep (`upkeepPerSec`)** on Straight/Curved/Impact weapons.

### 8.2 Weapon Modification Energy Adjustments (`BESPOKE_WEAPON_COMPONENT_CATALOG`)
* **Heatsink & Regulation Parts** (`wmod_caster_finned_heatsink`, `wmod_caster_magnetic_recoil_stock`): Reduce Caster `actionEnergyCost` by `-12%`.
* **Overclocked & Tri-Prism Parts** (`wmod_caster_overclocked_coil`, `wmod_caster_tri_prism_splitter`): Increase Caster `actionEnergyCost` by `+25%` in exchange for `+18%` BCU / multi-beam split.
* **Hilt & Grip Wraps** (`wmod_curved_silk_cord_wrap`, `wmod_straight_thermal_tang`): Reduce Melee constant `upkeepPerSec` by `-15%`.

### 8.3 Belt Consumable Re-Alignment (`CONSUMABLE_CATALOG`)
* **`kyanite_flask` (Kyanite Æther Phial)**: Immediately injects **`+60 E`** into Storage (clearing `powerTripTimer` if recovering from `0 E`) and boosts Reactor Cadence (`cycleIntervalSec`) by **`+20%` for `8.0s`**.
* **`demantoid_flask` (Demantoid Coolant Draught)**: Vents `-45` Heat and boosts **Thermal Conversion Efficiency** to **`0.95`** for `8.0s` so Reactor cycles generate near-zero waste heat.

---

## 9. Feat & Martial Codex Integration (`Rules P-01`–`P-12`)

Existing feats across **Trees 0–5** and **Bucket A** hook directly into Reactor Output, Cadence, Efficiency, Component Demand, and Zero-Energy recovery:

| Node Code & Name | Updated `v2.1` Energy System Contract |
| :--- | :--- |
| **`0.6` Attrition Riposte** (`Tier II`) | Timed Parries (`Mode B`) and Perfect Blocks (`Mode A`) inject **`+14 E`**, re-ignite a broken Basic Aether Field, and vent `-12` Heat. |
| **`0.8` Shared Resonance** (`Tier III`) | Reduces all equipped component **Constant Upkeep (`upkeepPerSec`) by `-12%`** and increases Reactor **Thermal Efficiency** by `+5%`. |
| **`1.0` Turbine Ignition** (`Tier I`) | Boosting `[B]` costs `-25%` less active energy (`actionEnergyCost`) and grants `+15%` Reactor Output while Heat `> 40%` / `+5` Heat. |
| **`1.V1` Core Overclock** (`Tier V` Apex) | Raises Reactor Output (`energyPerCycle`) by **`+35%`** and Cadence frequency by **`+20%`** while Heat `> 60%`, at `-10%` Thermal Efficiency. |
| **`2.0` Stabilizer Pulse** (`Tier I`) | Anchoring (`μ = 0` for `0.75s`) reduces all equipped Constant Upkeep by **`-20%`** and restores a broken Basic Aether Field (`10s` ICD). |
| **`2.A2` Protector's Aura** (`Tier III`) | Reserves `15%` of `maxEnergy` (raising the `0 E` collapse floor buffer) to bolster Layer 1 Shield capacity and disruption. |
| **`3.0` Radiant Overflow** (`Tier I`) | Triggers whenever stored Energy is **`> 70%` of `maxEnergy`**, emitting a `40px` harmonic aura and routing overflow energy into Shield recharge. |
| **`3.A2` Convergence Field** (`Tier III`) | Reduces Caster & Beam **Active Burst Draw (`actionEnergyCost`) by `-18%`** and increases `maxDischargePerSec` by `+15 E/s`. |
| **`3.V1` Infinite Wellspring** (`Tier V` Apex) | While stored Energy `> 25%` of `maxEnergy`, sustains a permanent `44px` harmonic aura, eliminates heat cost on Advanced Energy Shield charging, and prevents passive upkeep from triggering `Energy = 0` collapse. |
| **`4.0` Surgical Precision** (`Tier I`) | Sweetspot hits (`1.25×` Melee / `1.20×` Ranged) and backstabs inject **`+8 E`** directly into Storage and re-ignite a broken Basic Field (`8s` ICD). |
| **`5.X1` Font of Power** (`Tier III`) | Stationary charging (`μ = 0`) boosts Reactor **Output (`energyPerCycle`) by `+25%`** and **Cadence frequency by `+15%`**. |
| **`M-10` Judgment Battery** (`Tier III`) | Impact & Axe heavy finishers inject **`+12 E`** on hit and refund `50%` of active skill energy cost on stagger/knockdown. |

---

## 10. State Schema, Save Migration & `ORION_Nyx_v2.save.json` Verification

### 10.1 Canonical Save Schema Additions (`SaveState.reactorSystem` & `equipmentSlots`)
To persist Reactor meta-stats and the three new parallel sub-systems cleanly while remaining backward-compatible with `ORION_Nyx_v2.save.json`:

```json
"reactorSystem": {
  "energy": 100,
  "maxEnergy": 125,
  "energyPerCycle": 22,
  "cycleIntervalSec": 1.45,
  "cycleTimer": 0,
  "thermalEfficiency": 0.70,
  "maxDischargePerSec": 45,
  "totalConstantUpkeep": 6.4,
  "netEnergyPerSec": 8.77,
  "powerTripTimer": 0
},
"equipmentSlots": {
  "reactorCore": "reactor_crafted_hematite_furnace::spinel",
  "reactorStorage": "rstore_crafted_moonstone_tank",
  "reactorDischarge": "rdisch_pnsy_overcurrent_relay",
  "reactorLoader": "rload_vx_phase_siphon"
}
```

### 10.2 Backward-Compatible Migration Rules
When loading an existing `v2.0` save file (`ORION_Nyx_v2.save.json`):
1. Map `equipmentSlots.reactorCore` to its canonical `energyPerCycle`, `cycleIntervalSec`, and `thermalEfficiency` values.
2. If `reactorStorage`, `reactorDischarge`, or `reactorLoader` are `null`/absent, initialize default chassis bus baselines (`maxEnergy = 100`, `maxDischargePerSec = 35`, `activeLoader = null`) without adding any new gem sockets.
3. Sum `upkeepPerSec` across `slot1`, `slot2`, `slot3`, exterior armor, and internal modules, and compute `netEnergyPerSec = (energyPerCycle / cycleIntervalSec) - totalConstantUpkeep`.

### 10.3 Live Verification on `ORION_Nyx_v2.save.json`
Evaluating `Nyx`'s current loadout (`Level 20`, `reactor_crafted_hematite_furnace::spinel`, `S-8 Ghost Katana`, `SV-12 Viper`, `CL-150 Ward Mote`, `Veilsight Optics`, `VX Phantom Network Sensor`, `ARC Prism Refractors`, `Carnelian Outriggers`, `Phantom Shroud`):
* **Gross Reactor Generation**: `22 E / 1.45s` = **`+15.17 E/s`** (`+6.6` Heat per cycle at `0.70` Thermal Efficiency).
* **Total Constant Upkeep (`∑ upkeepPerSec`)**:
  * `S-8 Ghost Katana` (`1.6 E/s`) + `SV-12 Viper` (`0.2 E/s`) + `CL-150 Ward Mote` (`3.0 E/s`) + Internal Modules/Utility (`4.4 E/s`) = **`9.20 E/s`** constant upkeep.
* **Net Energy Balance (`Net E/s`)**: `+15.17 E/s - 9.20 E/s` = **`+5.97 E/s` positive surplus** while `CL-150 Ward Mote` is online (`+8.97 E/s` if `Ward Mote` breaks!).
* **Combat Flow**: `S-8 Ghost Katana` basic slashes cost **`0 E`**, allowing `Nyx` to build stored energy for high-burst `SV-12 Viper` volleys (`6 E` per shot). If `Nyx` over-fires `SV-12 Viper` down to **`0 E`**, the current volley immediately interrupts and `CL-150 Ward Mote` breaks into its `3s` cooldown—incentivizing `rload_vx_phase_siphon` (`+7 E` on Ghost Katana sweetspot/backstab hits) to keep the Viper fed continuously.