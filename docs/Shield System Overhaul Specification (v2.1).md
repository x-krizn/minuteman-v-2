# Project Orion — Layer 1 Shield System Overhaul (`v2.1` Design & Engineering Spec)

*A complete mechanical, mathematical, equipment, and feat specification replacing the legacy single-pool Layer 1 barrier with the **Three-Class Shield Architecture** (`Basic Aether Field`, `Advanced Energy Shields`, and `Physical Shields`).*

---

## 📑 Table of Contents

1. **[Architectural Summary & Design Pillars](#1-architectural-summary--design-pillars)**
2. **[Layer 1 Damage Pipeline & Order of Operations](#2-layer-1-damage-pipeline--order-of-operations)**
3. **[Class I: The Basic Aether Field (`Default Innate Layer`)](#3-class-i-the-basic-aether-field-default-innate-layer)**
4. **[Class II: Advanced Energy Shields (`Aux / slot3` Projectors)](#4-class-ii-advanced-energy-shields-aux--slot3-projectors)**
5. **[Class III: Physical Shields (`Side Hand / slot2` Active Guard)](#5-class-iii-physical-shields-side-hand--slot2-active-guard)**
6. **[Catalog Split: Physical Shields vs. Advanced Energy Shields (`15` Items)](#6-catalog-split-physical-shields-vs-advanced-energy-shields-15-items)**
7. **[Hardware `+Shield` Routing & Bespoke Shield Modifications](#7-hardware-shield-routing--bespoke-shield-modifications)**
8. **[Gemstone Harmonics & Belt Flask Re-Alignment](#8-gemstone-harmonics--belt-flask-re-alignment)**
9. **[Feat & Martial Codex Integration (`Rules P-01`–`P-12`)](#9-feat--martial-codex-integration-rules-p-01p-12)**
10. **[State Schema, Save Migration & `ORION_Nyx.save.json` Impact](#10-state-schema-save-migration--orion_nyxsavejson-impact)**

---

## 1. Architectural Summary & Design Pillars

In `Project Orion v2.0`, Layer 1 Shields functioned as a single regenerating HP bar regardless of whether a pilot carried a steel heater shield, an orbiting ward mote, or no shield at all. The **`v2.1` Shield System Overhaul** splits Layer 1 defense into **three mechanically distinct classes** with zero-sum trade-offs:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     LAYER 1 SHIELD ARCHITECTURE (v2.1)                  │
├───────────────────────────┬───────────────────────────┬─────────────────┤
│ 1. BASIC AETHER FIELD     │ 2. ADVANCED ENERGY SHIELD │ 3. PHYSICAL     │
│ (Default Innate Field)    │ (Aux / slot3 Projector)   │ (Hand Weapon)   │
├───────────────────────────┼───────────────────────────┼─────────────────┤
│ • Active when slot3 holds │ • Replaces Basic Field    │ • Equipped in     │
│   a Carrier/Munition or   │   with a traditional HP   │   slot2 / slot1   │
│   is empty                │   pool (maxShieldPool)    │ • Grants Actions  │
│ • Flat per-hit disruption │ • Grants 0 Actions        │   (Actions 1–5)   │
│   = clvl (1–20)           │ • Breaks at 0 HP ->       │ • Flat disruption │
│ • Breaks if single hit    │   CD = floor(Pool / 50)s  │   ONLY while      │
│   > 2 × clvl (after hit   │ • Snaps to 30% on CD end, │   blocking (A4)   │
│   is reduced by 1 × clvl) │   then charges 70% at     │ • Never overloads │
│ • No passive auto-regen   │   4 Shield : 1 Heat       │ • Guard-break ->  │
│   when broken             │                           │   Stability Stun  │
└───────────────────────────┴───────────────────────────┴─────────────────┘
```

### Core Design Laws
1. **Post-Modifier Flat Disruption**: Both the **Basic Aether Field** and **Physical Shields (while blocking)** subtract a flat disruption value from incoming damage **after** attacker/defender damage multipliers have been calculated.
2. **Breaking Hit Mitigation**: When a single hit exceeds the Basic Aether Field's overload limit (`> 2 × clvl`), the breaking hit is **still reduced by `1 × clvl`**, and the remaining carryover passes into Layer 2 Armor (`THR` $\rightarrow$ `RTG`). All subsequent hits deal full unreduced damage until the Basic Field is restored.
3. **Aux Slot Zero-Sum Choice (`slot3`)**: Equipping an **Advanced Energy Shield** consumes the dorsal `Aux` (`slot3`) hardpoint and grants **zero active skills**, forcing a deliberate build choice between dorsal offensive/munitions carriers (`Quiver`, `Rack`, `Battery`, `Pangao`, `Plumbata`) and a high-capacity energy shield pool.
4. **No Overloading on Physical Shields**: Hand-held Physical Shields (`Buckler`, `Heater`, `Norman`, `Scutum`, `Tower`, `Aegis`) never overload or enter a recharge cooldown. Instead, absorbing heavy impacts while guarding drains **Guard Posture**, triggering a **Stability-scaled Stun window** if posture collapses.

---

## 2. Layer 1 Damage Pipeline & Order of Operations

Every incoming strike resolves through the following deterministic pipeline before touching Layer 2 Armor (`Durability`, `Rating`, `Threshold`) or Layer 3 Frame Integrity (`200 HP`):

```
   INCOMING HIT (Raw BCU × Attack/Feat/Sweetspot Modifiers = D_post)
        │
        ▼
┌───────────────────────────────────────────────────────────────────┐
│ STEP 1: LAYER 1 BYPASS CHECK                                      │
│ • If attacker has BYPASS_LAYER1_SHIELDS (e.g., Excalibur) or      │
│   partial shield penetration (e.g., 4.X3 Void Strike 40%):        │
│   - Bypassed portion skips Layer 1 directly into Layer 2 Armor.   │
└───────┬───────────────────────────────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────────────────────────────────────┐
│ STEP 2: DETERMINE ACTIVE LAYER 1 MODE                             │
│ • Has Advanced Energy Shield in slot3?                            │
│   ├── YES -> Branch A: Advanced Energy Pool                       │
│   └── NO  -> Branch B: Basic Aether Field + Optional Physical Guard│
└───────┬───────────────────────────────────────────────────────────┘
        │
        ├──► [BRANCH A: ADVANCED ENERGY SHIELD POOL]
        │    • If state === 'cooldown' (broken): Carryover = D_post.
        │    • Else:
        │      - Absorbed = min(energyPool, D_post)
        │      - energyPool -= Absorbed
        │      - Carryover = D_post - Absorbed
        │      - If energyPool <= 0:
        │        state = 'cooldown'
        │        cooldownTimer = floor(maxShieldPool / 50)
        │
        └──► [BRANCH B: BASIC AETHER FIELD + PHYSICAL GUARD]
             • basicDisrupt = basicBroken ? 0 : (clvl + basicBonus)
             • physDisrupt  = isBlockingAction4 ? physGuardBlock : 0
             • totalDisrupt = basicDisrupt + physDisrupt
             • Overload Check (Basic Field only):
               If (!basicBroken && D_post > 2 * (clvl + basicBonus)):
                 basicBroken = true  // Applies AFTER this hit's reduction
             • Carryover = max(0, D_post - totalDisrupt)
             • If isBlockingAction4:
               Evaluate Guard Posture drain vs. Stability (S).
        │
        ▼
┌───────────────────────────────────────────────────────────────────┐
│ STEP 3: LAYER 2 ARMOR (THR -> RTG -> DUR) -> LAYER 3 FRAME HP     │
└───────────────────────────────────────────────────────────────────┘
```

### Reference Deterministic Resolver (`resolveLayer1ShieldHit`)

```ts
export type ShieldSystemMode = 'basic_field' | 'advanced_energy';
export type AdvancedShieldPhase = 'active' | 'cooldown' | 'heat_charging';

export interface Layer1ShieldState {
  mode: ShieldSystemMode;
  // Class I: Basic Aether Field
  basicValue: number;           // clvl + floor(hardwareShield / 20) + feat/mod bonuses
  basicOverloadLimit: number;   // default 2 * basicValue (can be raised to 2.5x by feats)
  basicBroken: boolean;
  // Class II: Advanced Energy Shield (when equipped in slot3)
  energyPool: number;
  maxEnergyPool: number;
  energyPhase: AdvancedShieldPhase;
  cooldownTimer: number;        // floor(maxEnergyPool / 50) on break
  // Class III: Physical Shield Active Guard (when blocking with slot2/slot1 shield)
  physicalGuardValue: number;   // 0 unless holding Action 4 Mode A with a Physical Shield
  guardPosture: number;
  maxGuardPosture: number;
}
```

---

## 3. Class I: The Basic Aether Field (`Default Innate Layer`)

Every mech projects an innate aether field around its chassis whenever no **Advanced Energy Shield** is occupying `Aux` (`slot3`).

### 3.1 Core Math & Break Rules
* **Flat Disruption Value**: Equal to **`clvl`** (`1` at Level 1 up to `20` at Level 20), plus minor chassis/feat harmonics (`+1` per `20` total Hardware Shield).
* **Post-Modifier Subtraction**: Applied *after* all offensive and defensive damage multipliers (`D_post`).
  * *Example (Standard Hit)*: `D_post = 15`, `Basic Field = 10` $\rightarrow$ `15 - 10 = 5` damage carries over to Layer 2 Armor. Basic Field remains intact.
  * *Example (Grazing Multi-Hit)*: `D_post = 8`, `Basic Field = 10` $\rightarrow$ `0` carryover (`8 <= 10`). Basic Field remains intact.
* **Overload Break (`> 2 × Capacity`)**: If a single post-modifier hit exceeds **`2 × Basic Field Capacity`**:
  1. The breaking hit is **still reduced by `1 × Basic Field Capacity`**.
  2. The Basic Field immediately transitions to **`basicBroken = true`**.
  3. All subsequent hits deal `100%` unreduced damage (`0` Layer 1 disruption) until the field is manually restored.
  * *Example (Breaking Hit)*: `D_post = 21`, `Basic Field = 10` (`Overload Limit = 20`) $\rightarrow$ `21 > 20`, so `21 - 10 = 11` damage carries over to Layer 2 Armor, and the Basic Field is now **BROKEN** (`0` disruption on the next hit).

### 3.2 Restoring a Broken Basic Aether Field
A broken Basic Aether Field **never regenerates passively over time**. Pilots restore it through explicit active or build-crafted triggers:
1. **Campfire Rest / Waygate Attunement**: Full restoration at the fade-to-black midpoint.
2. **Belt Consumables**:
   * **Moonstone Grail Flask (`grail_water`)**: Immediately restores a broken Basic Aether Field and grants `3.0s` of overload immunity.
   * **Titanite Bastion Phial (`titanite_flask`)**: Restores a broken Basic Aether Field and mends `+30` Armor Durability.
3. **Active Utility & Reactor Trigger Modules**:
   * **TI Lightwell Recovery System (`utility_aegis_pulse`, `Action 6`)**: Restores a broken Basic Field and mends `+30` Armor Durability.
   * **Aegis Barrier Pulse (`reactor_aegis_pulse`, `[L]` Bindable)**: Channels `+18` Reactor Heat to re-ignite a broken Basic Field.
4. **Socketed Feats & Armor Mods**:
   * **`2.0 Stabilizer Pulse`**, **`3.0 Radiant Overflow`**, **`4.0 Surgical Precision`**, and **`Moonstone` / `Titanite` Coreplate Harmonics** provide deterministic in-combat restoration triggers (see [Section 8](#8-gemstone-harmonics--belt-flask-re-alignment) & [Section 9](#9-feat--martial-codex-integration-rules-p-01p-12)).

---

## 4. Class II: Advanced Energy Shields (`Aux / slot3` Projectors)

Equipping an **Advanced Energy Shield** in **`Aux` (`slot3`)** overrides the innate Basic Aether Field with a traditional high-capacity energy barrier pool.

### 4.1 Slot Economy & Trade-Off
* **Consumes `Aux` (`slot3`)**: Prevents equipping dorsal `Carriers & Munitions` (`Quiver`, `Bandolier`, `Yebira`, `Sheaf`, `Battery`, `Rack`, `Plumbata`, `Kaad`, `Pangao`).
* **Zero Active Actions**: Advanced Energy Shields grant **no weapon skills (`Actions 1–5`)** and do not use `[L]` launcher toggling; your offensive moveset relies entirely on `Main Hand` (`slot1`), `Side Hand` (`slot2`), and `Action 6` Utility.

### 4.2 Break Cooldown & `4:1` Heat Recharge Lifecycle

```
  [ACTIVE POOL: 100%] ──(Takes hits until Pool = 0)──► [BROKEN / COOLDOWN]
         ▲                                                    │
         │                                     Duration = floor(MaxPool / 50)s
         │                                     (e.g., 155 Pool -> 3s; 250 -> 5s)
         │                                                    │
         │                                                    ▼
  [HEAT CHARGING: 30% -> 100%] ◄──(Instant 30% Snap)── [COOLDOWN COMPLETE]
  • Charges at 15 Shield/s (base)
  • Consumes 1 Reactor Heat per 4 Shield points (4:1 ratio)
  • Pauses automatically if Reactor enters Overheat lockout
```

1. **Absorbing Damage**: Incoming post-modifier damage deducts `1:1` from `energyPool` until `energyPool` hits `0` (excess damage on the breaking hit carries over to Layer 2 Armor).
2. **Recharge Cooldown (`floor(MaxPool / 50)`)**:
   * When `energyPool` reaches `0`, the shield breaks and enters **`cooldown`** for:
     $$\text{Cooldown (seconds)} = \left\lfloor \frac{\text{maxEnergyPool}}{50} \right\rfloor$$
   * *Examples*:
     * `90` Pool (`Mote`) $\rightarrow$ `floor(90 / 50)` = **`1s`** cooldown.
     * `140` Pool (`Corona`) $\rightarrow$ `floor(140 / 50)` = **`2s`** cooldown.
     * `155` Pool (`TI-350 Radiant Corona`) $\rightarrow$ `floor(155 / 50)` = **`3s`** cooldown.
     * `250` Pool (`Rhom` + heavy guardian plating) $\rightarrow$ `floor(250 / 50)` = **`5s`** cooldown.
3. **Instant `30%` Snap**: The instant `cooldownTimer` reaches `0`, the projector flashes back online at **`30%` of `maxEnergyPool`** (`Math.floor(maxEnergyPool * 0.30)`) with **zero heat cost**.
4. **`4:1` Heat Trickle (`30%` $\rightarrow$ `100%`)**:
   * After the `30%` snap, the shield charges the remaining **`70%`** over time (`15` Shield/s baseline).
   * Charging consumes reactor thermal headroom at a **`4 Shield : 1 Heat`** ratio (`+0.25` Reactor Heat per `1` Shield restored).
   * *Thermal Safety Valve*: If Reactor Heat reaches `100%` (Overheat lockout), shield heat-charging pauses until heat vents below `80%`, preventing a broken shield from trapping the pilot in an infinite overheat loop.
   * *Ichor Synergy*: Reactors and feats that thrive at high heat (such as **`1.A2 Overclock Guard`** above `50%` Heat or **`3.0 Radiant Overflow`**) actively benefit from the heat generated while recharging an Advanced Energy Shield.

---

## 5. Class III: Physical Shields (`Side Hand / slot2` Active Guard)

Physical Shields are solid, forged defensive armaments (`Buckler`, `Heater`, `Norman`, `Scutum`, `Tower`, and `Aegis`) wielded in the hand (`slot2` or `slot1`).

### 5.1 Active-Guard-Only Disruption & Moveset Retention
* **Full Action Moveset**: Unlike Advanced Energy Shields, Physical Shields provide complete `Action 1–5` combat skills (shield bashes, rim-punches, `Shield Charge`, `Testudo` bracing, and `Action 4` directional block/parry) as well as Layer 2 Armor (`DUR` / `RTG` / `THR`).
* **Conditional Layer 1 Shielding**: Physical Shields grant **zero passive Layer 1 shielding** while idle or attacking. Their flat disruption value applies **only while actively holding `Action 4` (`Mode A: Sustained Directional Block`)** within the frontal guard cone (`120°`–`160°`).
* **Stacking with Basic Aether Field**: If you wield a Physical Shield in `slot2` and have **no** Advanced Energy Shield in `slot3`, holding `Action 4` stacks your Physical Shield's flat disruption on top of your intact Basic Aether Field (`totalDisrupt = basicDisrupt + physDisrupt`).
* **No Overload / No Cooldown**: Physical Shields **cannot overload or break**, regardless of how large a single hit is.

### 5.2 Guard-Break Posture & Stability-Scaled Stun Window
Instead of overloading, blocking attacks with a Physical Shield drains **Guard Posture** based on incoming impact impulse (`J`) minus your mech's **Stability (`S`)**:
* **Guard Posture Capacity**: `maxGuardPosture = 45 + (Stability * 1.2) + shieldPostureBonus` (regenerates at `22/s` after `1.0s` of not blocking).
* **Guard-Break Stun Formula**: If cumulative blocked impact depletes `guardPosture` to `0`, the pilot's guard is blasted open, inflicting a **Stun window inversely scaled to Stability (`S`)**:
  $$\text{guardBreakStunSec} = \text{clamp}\left(1.60 - (0.015 \times S),\ 0.45,\ 1.60\right)$$

| Pilot Frame & Stability (`S`) | Guard-Break Stun Duration | Tactical Outcome |
| :--- | :---: | :--- |
| **Ultralight Recon (`S = 15`)** | **`1.38s` Stun** | High risk if holding sustained block with a light buckler; favors `Mode B` Timed Parry instead. |
| **Medium Vanguard (`S = 40`)** | **`1.00s` Stun** | Standard recovery; outrigger/actuator tuning reduces vulnerability window. |
| **Heavy Cataphract (`S = 70`)** | **`0.55s` Stun** | Shrugs off guard breaks rapidly; nearly impossible to punish before recovery. |
| **Legendary `Aegis` (`Tyrranus`)** | **`0.00s` (Immune)** | `UNBREAKABLE_DIRECTIONAL_GUARD` Engine Hook prevents guard-break posture collapse entirely. |

---

## 6. Catalog Split: Physical Shields vs. Advanced Energy Shields (`15` Items)

The `15` canonical shields from `v2.0` are cleanly partitioned into **`8` Physical Shields (`slot2` / `slot1`)** and **`7` Advanced Energy Shields (`slot3` `Aux`)**:

### 6.1 Physical Shields (`8` Hand-Held Weapons · `slot2` / `slot1`)
| Subtype | ID & Name | Weight | Layer 2 Armor (`DUR / RTG / THR`) | Active Guard Disruption (`Action 4`) | Guard Posture Bonus | Actions & Tactical Identity |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `Custom` | `shield_01_buckler` — **Buckler** | `5 WT` | `35 / 2 / 1` | **`+8` Flat** | `+10` | `3S` · High-speed parry & rim-punch (`+0.04s` Mode B parry window) |
| `Magitech` | `ti110_aegis_buckler` — **TI-110 Aegis Buckler** | `5 WT` | `42 / 3 / 2` | **`+10` Flat** | `+15` | `1S + 1G` · Hard-light rim deflection; paired with `S-02 Spear & Buckler` |
| `Custom` | `shield_02_heater` — **Heater** | `10 WT` | `65 / 4 / 3` | **`+11` Flat** | `+22` | `3S` · Balanced cavalry shield; high weapon clearance |
| `Custom` | `shield_04_norman` — **Norman** | `13 WT` | `80 / 5 / 3` | **`+12` Flat** | `+28` | `3S` · Elongated kite shield; `+15°` wider guard cone |
| `Custom` | `shield_05_scutum` — **Scutum** | `19 WT` | `115 / 7 / 5` | **`+15` Flat** | `+40` | `3S` · Curved legion shield; unlocks `M-02 Guarded Fire` synergy |
| `Magitech` | `ti400_aegis_scutum` — **TI-400 Aegis Scutum** | `18 WT` | `130 / 8 / 6` | **`+16` Flat** | `+48` | `1S + 1G` · Interlocking testudo wall; paired with `S-06 Legionary` |
| `Custom` | `shield_03_tower` — **Tower** | `22 WT` | `145 / 9 / 6` | **`+18` Flat** | `+55` | `3S` · Full-body portable pavis wall against heavy artillery |
| `Legendary` | `leg_aegis` — **Aegis** (→ **Aegis of the Gorgon**) | `14 WT` | `165 / 14 / 10` | **`+16` Flat** | **Infinite** | `1 Lore-Bound` (*Medusa's Head*) · Immune to guard-break stun; emits *Gorgon's Gaze* petrify on Perfect Block |

### 6.2 Advanced Energy Shields (`7` Dorsal Projectors · `slot3` `Aux` · `0` Actions)
| Subtype | ID & Name | Weight | Base Shield Pool | Break Cooldown (`floor(Pool / 50)`) | Instant `30%` Snap | Charge Rate (`4:1` Heat) | Special Projector Trait |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `Custom` | `shield_07_mote` — **Mote** | `6 WT` | **`90 HP`** | **`1s`** | `27 HP` | `18/s` | `3S` · Fast-cycling micro-drone swarm; `1s` break recovery |
| `Magitech` | `cl150_ward_mote` — **CL-150 Ward Mote** | `6 WT` | **`105 HP`** | **`2s`** | `31 HP` | `20/s` | `0S + 1G` · Choir-ward array; cleanses `1` DoT on `30%` snap |
| `Custom` | `shield_08_disc` — **Disc** | `7 WT` | **`110 HP`** | **`2s`** | `33 HP` | `16/s` | `3S` · Kinetic dispersion ring; `-15%` ballistic impulse while active |
| `Magitech` | `vx10_eclipse_disc` — **VX-10 Eclipse Disc** | `6 WT` | **`120 HP`** | **`2s`** | `36 HP` | `18/s` | `0S + 1G` · Low-emission phase disc; `5:1` heat-charge efficiency |
| `Custom` | `shield_06_corona` — **Corona** | `11 WT` | **`140 HP`** | **`2s`** | `42 HP` | `15/s` | `3S` · Solar flare projector; deals `8 Wave` burn to melee attackers on hit |
| `Magitech` | `ti350_radiant_corona` — **TI-350 Radiant Corona** | `11 WT` | **`155 HP`** | **`3s`** | `46 HP` | `16/s` | `0S + 1G` · Blinds attackers within `36px` (`1.0s`) when shield breaks |
| `Custom` | `shield_09_rhom` — **Rhom** | `18 WT` | **`185 HP`** | **`3s`** | `55 HP` | `14/s` | `3S` · Heavy rhombus lattice; `-20%` incoming Blast/Beam damage to shield |

---

## 7. Hardware `+Shield` Routing & Bespoke Shield Modifications

### 7.1 Chassis Hardware `+Shield` Routing (`Coreplates`, `Head Domes`, `Arms`, `Reactors`, `Optics`, `Sensory`)
Every exterior armor piece and internal module with a `+Shield` stat (`+4` to `+75`) dynamically feeds whichever Layer 1 system is active:
* **With an Advanced Energy Shield in `slot3`**: Hardware `+Shield` adds **`1:1`** directly to `maxEnergyPool` (and scales `cooldownTimer = floor(maxEnergyPool / 50)` and the `30%` snap accordingly).
* **With the Basic Aether Field (`slot3` empty or holding a Carrier/Munition)**: Every **`+20` total Hardware Shield** across your chassis grants **`+1` flat Basic Field disruption** (`Math.floor(totalHardwareShield / 20)`) and **`+2` to your overload break threshold**, ensuring Guardian/Cleric frames (`Dawnforge`, `Arcanum`, `Sanctum`) retain superior innate fields even when running dorsal launchers.

### 7.2 Bespoke Shield Modification Components (`7` Physical Mods + `4` Energy Projector Mods)
The `7` existing Shield components in `BESPOKE_WEAPON_COMPONENT_CATALOG` are tuned for **Physical Shields**, joined by **`4` Bespoke Energy Projector Components** for `Custom` and open-slot `Magitech` Advanced Energy Shields:

| Component ID & Name | Target Class | Domain | Origin & Sockets | Effect & Zero-Sum Trade-Off |
| :--- | :---: | :---: | :---: | :--- |
| `wmod_shield_hardened_rim` — **Hardened Rim Band** | Physical | `CONTACT` | `CRAFTED` (`1G`: `24 Scrap + 1 Titanite`) | **`+3` Active Guard Disruption**, `+25` Shield `DUR`, `+2` `THR` / `+3 WT` |
| `wmod_shield_forearm_straps` — **Forearm Enarme Straps** | Physical | `DELIVERY` | `CRAFTED` (`1G`: `20 Scrap + 1 Carnelian`) | **`+18` Guard Posture**, `+6` Stability (`S`) while blocking / `+15%` swap time |
| `wmod_shield_lightened_core` — **Lightened Core Backing** | Physical | `REGULATION` | `CRAFTED` (`1G`: `20 Scrap + 1 Charoite`) | `-3 WT`, `+10%` guard-raise speed, **`-15%` Guard-Break Stun** / `-20` Shield `DUR` |
| `wmod_shield_spiked_boss` — **Spiked Impact Boss** | Physical | `CONTACT` | `LOOTED` (`2G`) | `+30%` Shield Bash/Charge BCU & Impulse (`J`) / `+2 WT` |
| `wmod_shield_capacitor_rim` — **Capacitor Rim Emitter** | Physical | `CONTACT` | `LOOTED` (`3G`) | **`+2` Active Guard Disruption**; Action 1 Bash deals `Pulse` & restores broken Basic Field (`12s` CD) / `-15` Shield `DUR` |
| `wmod_shield_pivot_grip_boss` — **Pivot Center-Grip Boss** | Physical | `DELIVERY` | `LOOTED` (`2G`) | `+0.05s` Action 4 Perfect Block window / `-5` Stability (`S`) on heavy hits |
| `wmod_shield_reactive_vent_lattice` — **Reactive Vent Lattice** | Physical | `REGULATION` | `LOOTED` (`2G`) | Blocking vents `-4` Reactor Heat per hit / `-2` Armor `RTG` |
| `wmod_eshield_capacitance_coil` — **High-Capacitance Emitter Ring** | Energy (`slot3`) | `CONTACT` | `CRAFTED` (`1G`: `26 Scrap + 1 Moonstone`) | **`+30` Energy Shield Pool**, `+5%` post-cooldown snap (`35%`) / `+2 WT`, `+1s` break CD |
| `wmod_eshield_cryo_baffle` — **Cryo-Regulated Heat Exchanger** | Energy (`slot3`) | `REGULATION` | `CRAFTED` (`1G`: `24 Scrap + 1 Hematite`) | Improves heat recharge ratio from **`4:1` to `6:1`** (`6` Shield per `1` Heat) / `-15%` charge speed |
| `wmod_eshield_flash_capacitor` — **Flash-Reignition Capacitor** | Energy (`slot3`) | `DELIVERY` | `LOOTED` (`2G`) | Reduces break cooldown by **`-1s`** (min `1s`) and boosts charge speed by `+20%` / `-15` max pool |
| `wmod_eshield_aether_prism` — **Aether Refraction Lattice** | Energy (`slot3`) | `CONTACT` | `LOOTED` (`3G`) | Adds **`+4` flat damage reduction** on top of Energy Shield pool absorption / `+3 WT`, `+1` Heat per hit absorbed |

---

## 8. Gemstone Harmonics & Belt Flask Re-Alignment

### 8.1 Updated Gemstone Shield Effects (`GEMSTONE_CATALOG`)
* **Moonstone (`White`)**:
  * *Core Frame / Head / Arms Socket*: `+14 / +10 / +8` Shield Pool (`+1` Basic Field disruption per `20` total Shield); **re-ignites a broken Basic Aether Field after `6.0s` out of combat** (`4.5s` with Mana Core Harmonic Resonance).
  * *Shield / Projector Socket*: Physical Shield: **`+2` Active Guard Disruption**; Energy Shield: **`+20` Max Pool**.
* **Titanite (`Yellow`)**:
  * *Core Frame / Head / Arms Socket*: `+12 / +8 / +6` Shield Pool, `+1` `RTG`, `+6 / +4 / +6` Stability (`S`) — directly reducing **Physical Shield Guard-Break Stun duration**.
  * *Shield / Projector Socket*: Physical Shield: **`+15` Guard Posture** & `-12%` guard-break stun; Energy Shield: **`+5%` Instant Post-Cooldown Snap** (`30%` $\rightarrow$ `35%`).
* **Demantoid (`Green`)**:
  * *Shield / Projector Socket*: Physical Shield: Vents `-2` Heat on block; Energy Shield: Improves recharge ratio by **`+1` Shield per Heat** (`4:1` $\rightarrow$ `5:1`).
* **Hematite (`Black`)**:
  * *Shield / Projector Socket*: Physical Shield: Vents `-4` Heat when absorbing hits; Energy Shield: Reduces heat generated during `heat_charging` by **`-25%`**.
* **Kyanite (`Blue`)**:
  * *Shield / Projector Socket*: Energy Shield: Increases `heat_charging` rate by **`+20%`**.

### 8.2 Updated Belt Flasks (`CONSUMABLE_CATALOG`)
* **`grail_water` (Moonstone Grail Flask)**:
  * *Basic Field Mode*: Immediately **restores a broken Basic Aether Field** and prevents overload breaking for `3.0s`.
  * *Advanced Energy Mode*: Immediately restores **`+45` Energy Shield Pool** (and ends `cooldown` phase immediately if broken).
* **`titanite_flask` (Titanite Bastion Phial)**:
  * *Basic Field Mode*: Immediately **restores a broken Basic Aether Field**, restores full `Guard Posture`, and mends `+30` Armor `DUR`.
  * *Advanced Energy Mode*: Immediately snaps broken Energy Shield to **`30%`**, restores `+40` Shield Pool, and mends `+30` Armor `DUR`.

---

## 9. Feat & Martial Codex Integration (`Rules P-01`–`P-12`)

To honor **`Rule P-01`–`Rule P-12`** without inflating node counts beyond the `104`-node `v2.0` architecture, existing shield-oriented feats in **Tree 0**, **Tree 2**, **Tree 3**, **Tree 4**, and **Bucket A** are updated with explicit **Three-Class Shield Clauses**:

| Node Code & Name | Updated `v2.1` Three-Class Shield Contract (`Basic Field` / `Advanced Energy` / `Physical Guard`) |
| :--- | :--- |
| **`0.2` Momentum Guard** (`Tier I`) | Grants `+18` Stability (`S`) while boosting or charging forward (`μ > 0`), reducing **Physical Shield Guard-Break Stun** by `-0.27s` / `+3` Heat on impact. |
| **`0.6` Attrition Riposte** (`Tier II`) | Successful `Action 4` Timed Parries (`Mode B`) or Perfect Blocks (`Mode A`) **re-ignite a broken Basic Aether Field**, restore `+12` Guard Posture, and vent `-12` Heat. |
| **`2.0` Stabilizer Pulse** (`Tier I`) | Raising guard (`Action 4`) or anchoring (`μ = 0` for `0.75s`) **restores a broken Basic Aether Field** (`10s` ICD) and grants **`+2` Basic Field / Active Guard disruption** (`+20` Energy Shield Pool if `slot3` projector equipped) / `+4` Energy draw. |
| **`2.A1` Radiant Ward Flare** (`Tier II`) | Timed Parries (`Mode B`) or Perfect Blocks (`Mode A`) emit a `42px` solar flare (`1.2s` Blind, `0.45× BCU` Wave) and **re-ignite a broken Basic Aether Field** / `+5` Heat. |
| **`2.A2` Protector's Aura** (`Tier III`) | Reserves `15%` Reactor Energy to bolster Layer 1:<br>• *Basic Field*: **`+3` flat disruption** and raises overload threshold from **`2.0×` to `2.5×`**.<br>• *Advanced Energy*: **`+35` Max Pool** and **`-1s` break cooldown**.<br>• *Physical Guard*: **`+3` Active Guard disruption** and `+20` Guard Posture. |
| **`2.A3` Overclocked Ward** (`Tier IV`) | • *Basic Field*: While intact, gain Flinch immunity; breaking triggers a `36px` knockback shockwave.<br>• *Advanced Energy*: Above `50%` pool, gain Flinch/Stagger immunity and **`6:1` heat-charge efficiency**.<br>• *Physical Guard*: Reduces Guard-Break Stun duration by **`-35%`**. |
| **`2.B1` Siege Stability** (`Tier II`) | Heavy frames (`>= 66%` load) or Physical Shield bearers gain `+22` Stability (`S`) (`-0.33s` Guard-Break Stun) and `+25` Guard Posture / `-5%` glide speed. |
| **`2.B3` Unyielding Bulwark** (`Tier IV`) | Active directional block (`Action 4 Mode A`) grants Knockback & Knockdown immunity, adds **`+3` Physical Shield Guard disruption**, and halves Guard-Break Stun (`0.5×`) / `+12%` block heat cost. |
| **`2.X1` Guardian's Dash** (`Tier III`) | Boosting `[B]` through an enemy (`8.0s` CD) stuns (`1.2s`) and **re-ignites a broken Basic Aether Field** (or restores `+25` Energy Shield Pool) / `+8` Heat. |
| **`2.V1` Hardening Light** (`Tier V` Apex) | • *Basic Field*: Raises overload break threshold to **`3.0×`** and reflects `30%` of disrupted damage as `Beam` energy.<br>• *Advanced Energy*: Raises post-cooldown snap from **`30%` to `50%`**, eliminates heat cost on charging (`0` Heat), and reflects `30%` absorbed damage as `Beam` / `-10` base Armor `DUR`. |
| **`3.0` Radiant Overflow** (`Tier I`) | Venting heat or spending energy above `70%` capacity emits a `40px` harmonic aura that **re-ignites a broken Basic Aether Field** (`12s` ICD) or restores `+6` Energy Shield/s (heat-free) for `3.0s` / `+4` Heat floor. |
| **`3.A1` Reactive Triage Pulse** (`Tier II`) | Dropping below `35%` Frame HP or suffering a Shield Break (`Basic`, `Energy`, or `Guard-Break`) triggers a triage pulse (`18s` CD) restoring `+20` Armor `DUR` and **re-igniting a broken Basic Field** (or granting `+35` Energy Shield Pool) / `+10` Heat. |
| **`3.V1` Infinite Wellspring** (`Tier V` Apex) | Sustains a permanent `44px` harmonic aura while Reactor Energy `> 25%` that **auto-restores a broken Basic Aether Field every `4.0s`**, charges Energy Shields at **`0` Heat cost**, and vents `-6` Heat/s / `-12%` max weapon ammo capacity. |
| **`4.0` Surgical Precision** (`Tier I`) | Tip/edge sweetspot hits (`1.25×` Melee / `1.20×` Ranged) and backstabs **re-ignite a broken Basic Aether Field** (`8s` ICD) or restore `+10` Energy Shield Pool / `-5` base Armor `DUR`. |
| **`M-01` Shield Charge** (`Tier I`) | Requires a **Physical Shield** (`Buckler`, `Heater`, `Norman`, `Scutum`, `Tower`, or `Aegis`). Sprinting/boosting into `Action 3` bashes for `+25%` Impact (`J`), `1.4s` Stun, and **`+3` Active Guard disruption** for `3.0s` / `+6` Heat. |
| **`M-02` Guarded Fire** (`Tier II`) | Requires a **Physical Shield** + 1H weapon. Fires/thrusts while maintaining **`50%` of your Physical Shield's flat disruption** and posture guard / `-10%` move speed while firing. |

---

## 10. State Schema, Save Migration & `ORION_Nyx.save.json` Impact

### 10.1 Canonical Save Schema Additions (`SaveState.shields`)
To support deterministic persistence across save/load cycles without breaking legacy saves:

```json
"shields": {
  "mode": "advanced_energy",
  "basicValue": 24,
  "basicOverloadLimit": 48,
  "basicBroken": false,
  "energyPool": 199,
  "maxEnergyPool": 199,
  "energyPhase": "active",
  "cooldownTimer": 0,
  "physicalGuardValue": 0,
  "guardPosture": 85,
  "maxGuardPosture": 85
}
```

* **Backward-Compatible Save Migration**:
  * On loading any pre-`v2.1` save file:
    1. Inspect `equipmentSlots.slot3`. If `slot3` holds an Advanced Energy Shield (`Mote`, `Disc`, `Corona`, `Rhom`, `CL-150`, `VX-10`, `TI-350`), set `shields.mode = "advanced_energy"`, compute `maxEnergyPool = baseShieldPool + totalHardwareShield`, and clamp `energyPool`.
    2. Otherwise, set `shields.mode = "basic_field"`, compute `basicValue = clvl + Math.floor(totalHardwareShield / 20)`, `basicOverloadLimit = basicValue * 2`, and `basicBroken = false`.
    3. Inspect `equipmentSlots.slot2` (and `slot1`). If a Physical Shield (`Buckler`, `Heater`, `Norman`, `Scutum`, `Tower`, `Aegis`, `TI-110`, `TI-400`) is equipped, populate `physicalGuardValue` and `maxGuardPosture` from Stability (`S`).

### 10.2 Live Verification on `ORION_Nyx.save.json`
Applying the `v2.1` Shield System Overhaul directly to `Nyx`'s current save state (`Level 20`, `+94` Hardware Shield, `cl150_ward_mote` in `slot3`, `s8_ghost_katana` in `slot1`, `sv12_viper` in `slot2`):
1. **Current Equipped Loadout (`cl150_ward_mote` in `slot3`)**:
   * **Active Mode**: `advanced_energy` (`0` active skills on `slot3`).
   * **Total Energy Shield Pool**: `105` (`CL-150 Ward Mote`) + `94` (Hardware Shield) = **`199 HP`**.
   * **Break Cooldown**: `Math.floor(199 / 50)` = **`3 seconds`**.
   * **Instant Snap on Cooldown Expiry**: `Math.floor(199 * 0.30)` = **`59 HP`**, followed by `4:1` heat charging (`+35` total Reactor Heat to top off the remaining `140 HP`, feeding `Nyx`'s `1.A2 Overclock Guard` `>50%` heat threshold).
2. **If `Nyx` Swaps `slot3` to a Dorsal Carrier (e.g., `quiver::demantoid+moonstone+kyanite`)**:
   * **Active Mode**: `basic_field` (dorsal quiver actions unlocked on `[L]` / `Actions 4–5`).
   * **Basic Field Disruption**: `20` (`clvl 20`) + `Math.floor(94 / 20)` (`+4`) = **`24` flat per-hit disruption**.
   * **Overload Break Threshold**: Single post-modifier hit **`> 48`** (`2 × 24`) reduces that hit by `24` and breaks the Basic Field until `Nyx` triggers `grail_water`, `0.6 Attrition Riposte`, or `3.0 Radiant Overflow`.