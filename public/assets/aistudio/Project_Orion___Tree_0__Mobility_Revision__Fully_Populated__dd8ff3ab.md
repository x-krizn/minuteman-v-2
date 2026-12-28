# Project Orion — Tree 0: Mobility & Thrusters Revision (`30 Nodes` · `a`–`f` Lineage Spine)

> **Design Contract (`MOBILITY KIT [B]` Spell-Focus):**
> - Every Mobility Feat sockets into the permanent, built-in `0 WT` **`MOBILITY KIT [B]`** chassis hardpoint.
> - Gem socket costs follow **`Rule P-01`**: **Tier I & II = `1G`**, **Tier III & IV = `2G`** (`100%` refunded on unsocket).
> - Lineage tags (`a`, `a1`, `a3`, `b`, `c`, `d1`, `e`, `f2`) denote **prerequisite ancestry** across Tiers I → IV.
> - Cumulative tempo, cooldown, and damage-reduction values remain governed by **`Rule P-08`** (`[0.70×, 1.30×]` tempo clamp, `35%` max non-guard DR cap `>= 0.65×` incoming, and `<= 1.95×` unified outgoing cap).

---

## Lineage Overview

- **Line `a` — Dynamic Engagement (Aggressive / Blink):** `a` → `a1` → `a1` | `a2` | `a3` → `a3` → `a3`
- **Line `b` — Momentum Guard (Shield / Charge):** `b` → `b` → `b1` → `b1` | `b2`
- **Line `c` — Shock Dampening (Stance / Siege):** `c` → `c` → `c` → `c1` | `c2`
- **Line `d` — Shadow Step (Stealth / Ambush):** `d` → `d1` → `d1` → `d1` | `d2` → `d2`
- **Line `e` — Wake Stabilizer (Aura / Tempo Control):** `e` → `e` → `e` → `e`
- **Line `f` — Backstep (Evasion / Decoy):** `f` → `f` → `f1` | `f2` → `f2`

---

## Master Tree 0: Mobility Table (`30 Nodes`)

| Lineage | Code | Name | Tier / Gems | Prerequisite | Hardware / State Gate | Stats & Literal Mechanical Effect | Trade-Off / Engine Clamp |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A: Aggressive** | `a` | **Dynamic Engagement** | Tier I (`1G`) | None | `MOBILITY KIT [B]` | Adds **`0.28s` `i-frames`** to Booster Dash (`[B]`). | `+2` Reactor Heat per dash. |
| **A: Aggressive** | `a1` | **Dash Strike** | Tier II (`1G`) | `a` (T1) | `MOBILITY KIT [B]` + Equipped Weapon | Intersecting targets take a single base-damage hit (melee strike or ranged shot, `1×` per target per dash) during dash `i-frames`; increases dash `i-frames` to **`0.36s`**. | `+5` Reactor Heat per dash. |
| **A: Aggressive** | `a2` | **Deft Advance** | Tier II (`1G`) | `a` (T1) | `MOBILITY KIT [B]` | Replaces legacy `Deft Advance`: target-seeking forward dash (`μ > 0`) that preserves directional charge mass (`m_eff`) into melee and enables **`[B]+[X]` Melee Overlap**. | `-25%` backward/retreat dash distance while locked; `+3` Heat. |
| **A: Aggressive** | `a3` | **Fade** | Tier II (`1G`) | `a` (T1) | `MOBILITY KIT [B]` | Dashing teleports a short initial distance (`24px`) before completing the dash step, breaking point-blank melee tracking. | `+4` Reactor Heat per dash; `+10%` dash cooldown. |
| **A: Aggressive** | `a1` | **Forward Assault** | Tier III (`2G`) | `a1` (T2) | `MOBILITY KIT [B]` + Equipped Weapon | `Dash Strike` now **mimics any skill input used while dashing with `0s` windup**. | **`2×` Heat cost** and **`2×` Energy cost** for the mimicked attack. |
| **A: Aggressive** | `a3` | **Blink** | Tier III (`2G`) | `a3` (T2) | `MOBILITY KIT [B]` | Replaces dash with a short-range teleport (`64px`); zeroes arrival momentum (`μ = 0`). **Cannot move through obstacles.** | `+25%` dash cooldown; `+6` Reactor Heat. |
| **A: Aggressive** | `a3` | **Teleport** | Tier IV (`2G`) | `a3` (T3) | `MOBILITY KIT [B]` | Upgrades `Blink` (`80px` range) to **move through non-wall obstacles** (enemies, destructibles, low cover, projectiles). | `+12%` blink Reactor Heat; cannot pass solid walls. |
| **B: Guard** | `b` | **Momentum Guard** | Tier I (`1G`) | None | `MOBILITY KIT [B]` | Adds **block frames** to Booster Dash (`[B]`) and grants `-15%` stagger/hit-inertia resistance during and `1.0s` after dash. | `-10%` directional turn rate during boost. |
| **B: Guard** | `b` | **Shield Bash** | Tier II (`1G`) | `b` (T1) | `MOBILITY KIT [B]` + Shield or Blocking Weapon | Dashing with a Physical Shield or blocking weapon deals **Impact damage equal to the block amount granted** when intersecting targets (`1×` per target per dash). | `+6` Reactor Heat per dash-bash; consumes Guard Posture on hit. |
| **B: Guard** | `b1` | **Shield Charge** | Tier III (`2G`) | `b` (T2) | `MOBILITY KIT [B]` + Shield or Blocking Weapon | **Dash (`[B]` Tap)** becomes **perfect block frames**; **Boost (`[B]` Hold)** becomes **directional block frames** covering only the **front `25%` (`90°` cone)**; `Shield Bash` contact damage applies. | Blocking during Boost is **half effect (`0.5×`)**; rear/flank `75%` remains exposed; `+4` Heat/blocked hit. |
| **B: Guard** | `b2` | **Shield Crash** | Tier III (`2G`) | `b` (T2) | `MOBILITY KIT [B]` + Shield or Blocking Weapon | Dashes directly to locked target, striking them with the shield to deal block-scaled Impact damage and inflict a **`1.2s` Stun**. | `+10` Reactor Heat; `6.0s` internal CD; standard boss CC diminishing returns apply. |
| **B: Guard** | `b1` | **Cavalry Charge** | Tier IV (`2G`) | `b1` (T3) | `MOBILITY KIT [B]` + Melee + Shield | Combines melee thrust/cleave with `Shield Charge` during boost, converting directional charge mass (`μ`) into high-impulse overrun damage (`+25%` Impulse `J`). | `+15%` boost heat drain; rear/flank `75%` remains exposed while charging. |
| **C: Siege** | `c` | **Shock Dampening** | Tier I (`1G`) | None | `MOBILITY KIT [B]` | **Toggle Stance (replaces Dash):** reduces ranged recoil & recovery frames (`-20%`), reduces melee hit-stop & recovery frames (`-20%`), and reduces stagger effects (`-25%`). | Disables Booster Dash while stance is active. |
| **C: Siege** | `c` | **Artillery Assist** | Tier II (`1G`) | `c` (T1) | `MOBILITY KIT [B]` (`Shock Dampening`) | **Removes `100%` of recoil** from all ranged weapons while `Shock Dampening` is active and enables `[B]+[X]` Ranged Overlap. | `-15%` glide speed while firing ranged weapons. |
| **C: Siege** | `c` | **Siege Outrigger** | Tier III (`2G`) | `c` (T2) | `MOBILITY KIT [B]` (`μ = 0` for `0.5s`) | Remaining stationary for **`0.5s`** deploys ground outriggers: reduces **windup (`-15%`)**, **cooldowns (`-15%`)**, and **heat cost (`-15%`)**. | Roots mech (`μ = 0`); `0.25s` retract delay before moving again; clamped by `Rule P-08`. |
| **C: Siege** | `c1` | **Siege Shielding** | Tier IV (`2G`) | `c` (T3) | `MOBILITY KIT [B]` (`Siege Outrigger` `>= 0.75s`) | After **`0.75s`** rooted in `Siege Outrigger`, grants **`-25%` incoming damage** (`0.75×` incoming, respects `Rule P-08` `35%` non-guard DR cap). | Deactivates immediately upon retracting outriggers. |
| **C: Siege** | `c2` | **Siege Dampening** | Tier IV (`2G`) | `c` (T3) | `MOBILITY KIT [B]` (`Siege Outrigger` `>= 0.75s`) | After **`0.75s`** rooted in `Siege Outrigger`, emits a dampening field (`96px` radius) that **slows nearby enemies and projectiles by `-30%`**. | Deactivates immediately upon retracting outriggers; `+4 E/s` field upkeep. |
| **D: Stealth** | `d` | **Shadow Step** | Tier I (`1G`) | None | `MOBILITY KIT [B]` | **Replaces Dash with explicit Optical Stealth (`0.5s` base, modifiable)**, dropping enemy lock-on while active. | Breaks immediately on attack input; `+4` Heat. |
| **D: Stealth** | `d1` | **Ambush** | Tier II (`1G`) | `d` (T1) | Active Stealth / Post-Stealth (`0.5s`) | Attacking from stealth triggers an **Ambush bonus** (`+20%` BCU, ignores `25%` Layer 2 Armor `THR`). | Exits stealth immediately on release. |
| **D: Stealth** | `d2` | **Shadow Walk** | Tier II (`1G`) | `d` (T1) | Active Stealth | **Extends stealth duration (`+1.0s`, to `1.5s` base)** and **recovers Layer 1 Shield** while in stealth (`+8` Shield/s; bypasses Class II unbroken standby delay). | `-10%` move speed while recovering shields in stealth. |
| **D: Stealth** | `d1` | **Sneak Attack** | Tier III (`2G`) | `d1` (T2) | Active Stealth (`Ambush`) | Adds **`1` bonus hit** (`0.45×` BCU) to every `Ambush` attack triggered from stealth. | Subject to `Rule P-08` `<= 1.95×` unified outgoing cap; `+5` Heat. |
| **D: Stealth** | `d2` | **Shadow Stride** | Tier III (`2G`) | `d2` (T2) | Active Stealth | **Extends stealth duration (`+1.5s`, to `3.0s` total)** and **repairs Layer 2 Armor** while in stealth (`+6 DUR/s`, capped at `30 DUR` per stealth cycle). | `+6` Reactor Heat on stealth exit. |
| **D: Stealth** | `d1` | **Sneak Attack +** | Tier IV (`2G`) | `d1` (T3) | Active Stealth (`Sneak Attack`) | Adds **another bonus hit** (`+1` hit at `0.35×` BCU) to `Ambush` attacks (`3` total hits on the opener). | Subject to `Rule P-08` `<= 1.95×` cap & boss anti-one-shot cap; `+8` Heat. |
| **E: Wake** | `e` | **Wake Stabilizer** | Tier I (`1G`) | None | `MOBILITY KIT [B]` | **Toggle Aura (replaces Dash, `84px` radius):** decreases enemy **attack momentum (`-15%`)**, **projectile speed (`-20%`)**, and **move speed (`-15%`)**. | Disables Booster Dash while aura is active. |
| **E: Wake** | `e` | **Wake Modulator** | Tier II (`1G`) | `e` (T1) | `MOBILITY KIT [B]` (`Wake Stabilizer`) | Inside aura, **increases enemy windup (`+15%`)**, **recovery (`+15%`)**, and **effective weight (`+20%`)**. | `+2.5 E/s` aura upkeep. |
| **E: Wake** | `e` | **Wake Preloading** | Tier III (`2G`) | `e` (T2) | `MOBILITY KIT [B]` (`Wake Modulator`) | **Reduces the previous tier's (`Wake Modulator`) enemy-restriction penalties** on self/allies and bolsters **ally speed (`+15%` glide/action tempo)**. | Clamped to `Rule P-08` `[0.70×, 1.30×]` tempo band. |
| **E: Wake** | `e` | **Wake Field System** | Tier IV (`2G`) | `e` (T3) | `MOBILITY KIT [B]` (`Wake Preloading`) | Grants ally actions **`25%` priority** over enemy actions: the **last `25%` of windup frames (`0.75 → 1.00`) gain hyper armor** and **`+25%` momentum/inertia**. | `+4.0 E/s` sustained aura upkeep. |
| **F: Backstep** | `f` | **Backstep** | Tier I (`1G`) | None | `MOBILITY KIT [B]` | Evasive **`i-frame` hop (`0.18s`)** away from locked target; **distance = `75%` of the `Light Radius` stat**. | `Light Radius` is a persistent stat—**blind/darkness does not remove or zero it**; `+2` Heat. |
| **F: Backstep** | `f` | **Fade Away** | Tier II (`1G`) | `f` (T1) | `MOBILITY KIT [B]` (`Backstep`) | Allows firing or swinging an **attack mid-`Backstep`** without canceling the evade hop. | `+3` Reactor Heat on mid-backstep attack. |
| **F: Backstep** | `f1` | **Juke** | Tier III (`2G`) | `f` (T2) | `MOBILITY KIT [B]` (`Backstep`) | Upgrades `Backstep` into an **instant blink** (breaks projectile tracking and leaves no travel path). | `+15%` Backstep cooldown. |
| **F: Backstep** | `f2` | **Juxtaposition** | Tier III (`2G`) | `f` (T2) | `MOBILITY KIT [B]` (`Backstep`) | `Backstep` leaves behind a **stationary decoy for `10s`** (`max 1` active decoy) that draws enemy aggro. | `+6` Reactor Heat on decoy spawn. |
| **F: Backstep** | `f2` | **Juxtaposed** | Tier IV (`2G`) | `f2` (T3) | `MOBILITY KIT [B]` (`Juxtaposition`) | Reduces decoy duration to **`7s`**; decoys now **attack and take damage** (`max 3` active decoys). | **Constant drain = `100%` of cumulative upkeep of all equipped gear *per active decoy*** (`4×` total upkeep at `3` decoys). |