# Project Orion — Native Equipment Interactions Revision (`v2.1.6` Proposal)

*Design specification for universal launcher hardpoint mounting, non-feat hardware logistics, independent per-slot affinity resolution, and zero-conflict ergonomic pairings.*

---

## 1. Design Philosophy: Hardware Logistics vs. Martial Training

In **Project Orion**, equipping complementary physical hardware—such as pairing a **Bow** with a **Quiver**, a **Javelin** with a **Sheaf**, or a **Bolt Caster** with a **Bandolier**—is an intuitive equipment choice rather than a specialized martial technique. 

To reward natural loadouts from **Level 1 (`0` Feats)** without colliding with the `104`-node Feat & Martial Codex architecture (`Rules P-01`–`P-12`), all native equipment interactions obey the **Logistics-Only Boundary**:

1. **Zero Feat Gates:** Native interactions activate automatically whenever compatible items are equipped and deployed, regardless of Pilot Level, Combat Discipline levels, or socketed Feats.
2. **Zero Moveset Overrides:** Native interactions never alter `Action 1`–`Action 5` animations, hitboxes, or `Action 4` (`[Y]`) block/parry behavior—preserving complete authority for base weapon movesets and **Specialist Martial Codices (`S-01`–`S-19`)**.
3. **Zero Flat Damage (`BCU`) Multipliers:** Native interactions never add `%` damage bonuses, preserving `Rule P-08`'s `+35%` sustained damage cap and keeping damage-scaling feats (`5.0 Anchored Focus`, `M-09 Radiant Barrage`) distinct.
4. **Zero Automatic Extra-Salvo Procs:** Native interactions never auto-fire off-hand or dorsal weapons on combo finishers—preserving `M-03 Sidearm Twin-Link`, `M-04 Main Weapon Twin-Link`, and `M-05 Salvo Link`.
5. **Scoped Ergonomic Payloads:** Benefits are strictly limited to physical readiness and handling ergonomics:
   - **Skill Cooldown Reduction (`-8%` to `-10%`)** on qualifying weapon/carrier actions.
   - **Bonus Skill Ammo / Charges (`+1` Charge)** on volley, throw, or burst skills (`Action 3` / `Action 5`).
   - **Reload, Draw, or Recovery Tempo (`-10%`)** on tactical reload/vent, bow draw, or guard/swap recovery.

> [!NOTE]
> **Zero-Sum Hardware Cost:** Because the pilot is already paying the **Equip Weight (`WT`)**, **Background Energy Upkeep (`E/s`)**, and **Hardpoint Opportunity Cost** of mounting a carrier or companion item instead of a shield or heavy weapon, native ergonomic pairings require no artificial secondary penalty.

---

## 2. Universal Launcher Mounting (`slot1`, `slot2`, & `slot3`)

Previously, **Launchers (`Carriers & Munitions`)**—including `Bandolier`, `Quiver`, `Yebira`, `Battery`, `Sheaf`, `Rack`, `Plumbata`, `Kaad`, and `Pangao` (alongside their `Magitech` counterparts)—were restricted to `slot2` (`SIDE HAND [L]`) and `slot3` (`AUXILIARY [BACK]`). Under this revision, **launchers may now be equipped in all three weapon hardpoints (`slot1`, `slot2`, and `slot3`)**:

- **`slot1` (`MAIN HAND [R]`):** Mounting a launcher in `slot1` grants direct primary trigger ownership (`[X]` / `[Y]` / `[R]`) over the launcher's full 5-action moveset without requiring an `[L]` long-press dorsal swap, while still serving as an active ergonomic provider for any compatible weapon equipped in `slot2`.
- **`slot2` (`SIDE HAND [L]`):** Functions as a side-mounted/dorsal launcher that provides ergonomic logistics to `slot1` (and vice versa when `slot1` holds a provider), and is **never hip-holstered** even if `slot1` holds a 2H weapon.
- **`slot3` (`AUXILIARY [BACK]`):** Functions as the dedicated dorsal back-mount launcher (`[L]` long-press toggle for Skills 4 & 5) and broadcasts ergonomic logistics to both `slot1` and `slot2`.
- **Symmetrical Cross-Slot Evaluation:** Because launchers can occupy `slot1`, `slot2`, or `slot3`, a launcher in **`slot1`** (e.g., `slot1: Rack`, `slot2: Blast Caster`) feeds `slot2` identically to how a launcher in `slot2` or `slot3` feeds `slot1`. *(Class II Advanced Energy Shields—`Corona`, `Mote`, `Disc`, `Rhom`—remain strictly `slot3`-only).*

---

## 3. Independent Per-Slot Resolution Engine

Rather than checking whether the mech possesses a single global carrier, the loadout engine resolves native affinities **independently for each deployed consumer slot (`slot1` and `slot2`)** against all candidate provider slots (`slot1`, `slot2`, `slot3`).

### 3.1 Deployment Gate (`isSlotDeployed`)
Before evaluating affinities, the engine verifies whether each equipped slot is actively deployed in combat:
- **`slot1` (`MAIN HAND [R]`):** Deployed (`true`) whenever an item is equipped (including launchers).
- **`slot2` (`SIDE HAND [L]`):** Deployed (`true`) whenever an item is equipped **AND** (`slot2` is a Launcher / `Carriers & Munitions` item, which always renders dorsally and is never stowed, **OR** `slot1` is empty, holds a Launcher, or is currently wielded in **1H Grip**). If `slot1` is wielded in **2H Grip**, any 1H weapon or Physical Shield in `slot2` is **hip-holstered** (`isSlotDeployed('slot2') === false`) and its active combat logistics are suspended until drawn.
- **`slot3` (`AUXILIARY [BACK]`):** Deployed (`true`) whenever an item is equipped.

### 3.2 Per-Consumer Resolution Algorithm
For each deployed weapon or physical shield in **`consumerSlot ∈ ['slot1', 'slot2']`**:
1. **Candidate Collection:** Gather all deployed slots `providerSlot ∈ ['slot1', 'slot2', 'slot3']` where `providerSlot !== consumerSlot` and `NATIVE_AFFINITY_MATRIX[provider.functionalType]` includes `consumer.functionalType`.
2. **Case A — `0` Matches:** `consumerSlot` receives no native interaction bonus.
3. **Case B — `1` Match:** `consumerSlot` receives that provider's native bonus unconditionally—**regardless of which slot (`slot1`, `slot2`, or `slot3`) holds the provider, and regardless of whether the third slot is empty, unmatched, or toggled active**.
4. **Case C — `2` Competing Matches for the Same Consumer:** When two different slots both supply the same consumer (e.g., `slot1: Bow` matched by both `slot2: Quiver` and `slot3: Yebira`), **only one provider applies** based on the active `[L]` dorsal toggle state:
   - If `activeDorsalSlot === 'slot3'` (`[L]` toggled to Back Mount), **`slot3` wins** and `slot2` yields (`0` bonus from `slot2`).
   - Otherwise (`activeDorsalSlot === 'slot2'` / default), **`slot2` wins** and `slot3` yields (`0` bonus from `slot3`).

---

## 4. Verified Loadout Scenarios & Edge Cases

| Scenario | `slot1` (`MAIN [R]`) | `slot2` (`SIDE [L]`) | `slot3` (`AUX [BACK]`) | Active `[L]` State | `slot1` Result | `slot2` Result |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **1. One-to-Many Broadcast** | **Bolt Caster** | **Pulse Caster** | **Bandolier** | 1H + 1H (`slot1` & `slot2` active) | **Gains `Bandolier`** (`-10%` reload/vent, `+1` `A3` charge) | **Gains `Bandolier`** (`-10%` reload/vent, `+1` `A3` charge) |
| **2. Competing Carriers (State A)** | **Bow** | **Quiver** | **Yebira** | `slot1 + slot2` active (default) | **Gains `Quiver`** (`Yebira` suppressed) | *Provider* |
| **3. Competing Carriers (State B)** | **Bow** | **Quiver** | **Yebira** | `slot1 + slot3` active (`[L]` toggled) | **Gains `Yebira`** (`Quiver` suppressed) | *Provider* |
| **4. Non-Competing Retention** | **Bow** | **Quiver** | **Bandolier** | `slot1 + slot3` active (`[L]` toggled) | **Retains `Quiver`** (`Bandolier` has no Bow affinity) | *Provider* |
| **5. Independent Side-Hand Benefit** | **Katana** | **Bolt Caster** | **Bandolier** | 1H + 1H (`slot1` & `slot2` active) | None (`Katana` has no affinity with `slot2`/`slot3`) | **Gains `Bandolier`** (`slot2` resolves independently of `slot1`) |
| **6. Primary-Slot Launcher (`slot1`)** | **Rack** *(Launcher)* | **Blast Caster** | *(Empty / Shield)* | `slot1` Launcher + `slot2` 1H | *Provider* (Full `slot1` moveset) | **Gains `Rack`** (`+1` Ordnance skill charge) |
| **7. 2H Hip-Holster Suspension** | **Zweihander** (`2H`) | **Bolt Caster** *(Holstered)* | **Bandolier** | `2H` Grip active | None | **Suspended while hip-holstered** (restores immediately on `1H` switch) |

---

## 5. Canonical Native Affinity Matrix (All 8 Weapon Classes)

All **`Custom` (`72`)**, **`Magitech` (`37`)**, and **`Legendary` (`6`)** weapons qualify automatically via their shared **`functionalType`** (for example, `Quiver` matches both `Recurve Bow (Custom)` and `M-300 Cantabrian Recurve (Magitech)`, while `M-10 Bodkin Quiver` and `Quiver (Custom)` share the `Quiver` provider type).

### 5.1 Launchers (`Carriers & Munitions` in `slot1`, `slot2`, or `slot3`) → Ranged, Thrown & Melee Consumers

| Provider `functionalType` | Qualifying Consumer `functionalType`s | Native Logistics Payload (`0` Feats Required) |
| :--- | :--- | :--- |
| **`Quiver`**<br>*(Quiver, M-10 Bodkin Quiver)* | All 9 **Bows**: `Self Bow`, `Short Bow`, `Flat Bow`, `Recurve Bow`, `Reflex Bow`, `Composite Bow`, `Long Bow`, `Compound Bow`, `Great Bow` | **`-10%` Bow Skill Cooldowns (`Action 3` & `Action 5`)** and **`+1` Skill Charge** on volley skills |
| **`Yebira`**<br>*(Yebira, VX-15 Ghost Yebira)* | All 9 **Bows**: `Self Bow`, `Short Bow`, `Flat Bow`, `Recurve Bow`, `Reflex Bow`, `Composite Bow`, `Long Bow`, `Compound Bow`, `Great Bow` | **`-10%` Bow Draw & Recovery Time** (`[X]` hold draw) and **`-8%` Bow Skill Cooldowns** |
| **`Sheaf`**<br>*(Sheaf)* | **`Javelin`** and War/Stave **Bows**: `Long Bow`, `Great Bow`, `Flat Bow`, `Self Bow` | **`+1` Throw / Volley Skill Charge** and **`-10%` Throw / Volley Skill Cooldown** |
| **`Bandolier`**<br>*(Bandolier, N-20 Rotary Bandolier)* | Direct-Fire **Casters**: `Bolt Caster`, `Pulse Caster`, `Arc Caster`, `Blast Caster` | **`-10%` Tactical Reload/Vent Time** (`[X]` double-tap) and **`+1` Skill Charge** on `Action 3` |
| **`Battery`**<br>*(Battery, LG-950 Tomahawk)* | Directed-Energy & Heavy **Casters**: `Beam Caster`, `Wave Caster`, `Nova Caster`, `Meteoric Caster`, `Stellar Caster` | **`-10%` Caster Skill Cooldowns (`Action 3` & `Action 5`)** |
| **`Rack`**<br>*(Rack, LN-1200 Avalanche)* | Heavy Ordnance **Casters**: `Blast Caster`, `Nova Caster`, `Meteoric Caster`, `Stellar Caster` | **`+1` Ordnance Skill Charge** on `Action 3` / `Action 5` |
| **`Pangao`**<br>*(Pangao)* | Explosive **Casters** & Throwing Axes: `Blast Caster`, `Meteoric Caster`, `Tomahawk` | **`-10%` Explosive / Munition Skill Cooldowns (`Action 3` & `Action 5`)** |
| **`Plumbata`**<br>*(Plumbata, N-12 Plumbata Pod)* | Skirmish **Spears** & **Straight Swords**: `Short Spear`, `Winged Spear`, `Spatha`, `Arming Sword` | **`-10%` Skirmish Skill Cooldowns** (`Action 3` / `Action 5` gap-closers & `Plumbata` volleys) |
| **`Kaad`**<br>*(Kaad)* | Close-Quarters **Curved Blades** & **Impact/Axes**: `Khopesh`, `Shotel`, `Falchion`, `Messer`, `Cudgel`, `Mace`, `Tomahawk`, `Parashu` | **`-10%` Clinch & Grapple Recovery Cooldown** (`Action 3` / `Action 4` bind recovery) |

### 5.2 Companion Weapons & Physical Shields → 1H Primary/Side Consumers

| Provider `functionalType` | Qualifying Consumer `functionalType`s | Native Logistics Payload (`0` Feats Required) |
| :--- | :--- | :--- |
| **`Wakizashi` / `Cinquedea`**<br>*(1H Companion Blades)* | 1H **Curved** & **Straight Blades**: `Katana`, `Odachi` (1H), `Spatha`, `Arming Sword`, `Bastard Sword` (1H), `Khopesh`, `Shotel`, `Kilij`, `Dao` | **`-10%` Weapon Swap & Post-Finisher Recovery Cooldown** |
| **Class III Physical Shields**<br>*(`Buckler`, `Heater`, `Norman`, `Scutum`, `Tower`)* | 1H **Spears**, **Straight/Curved Blades** & **Impact/Axes**: `Short Spear`, `Winged Spear`, `Partisan`, `Spatha`, `Arming Sword`, `Bastard Sword` (1H), `Mace`, `Hammer`, `Cudgel`, `Battle Axe`, `Tomahawk`, `Parashu` | **`-10%` Guard-Raise & Shield-Bash Recovery Cooldown** (`Action 3` / `Action 4`) |

---

## 6. `Rule P-08` Stacking & Feat Compatibility Verification

- **Tempo & Cooldown Ceiling (`[0.70×, 1.30×]`):** Native cooldown reductions (`-8%` to `-10%`) multiply into the standard `skillCooldownMult` pipeline and obey `Rule P-08`'s hard `0.70×` (`-30%`) floor, leaving `20%` headroom for weapon components (`Quick-Draw Tension Latch`, `-20%`) and Gemstones (`Demantoid`, `-5%`).
- **Additive Skill Charges (`+1` Charge):** Bonus skill charges from `Quiver`, `Sheaf`, `Bandolier`, and `Rack` add `+1` to `Action 3` / `Action 5` max charges before `Dual-Feed Hopper` (`+1` burst projectile) or `Extended Drum Magazine` (`+50%` `Action 1` magazine), ensuring zero overflow or infinite-ammo loops.
- **UI & HUD Readout:** Active native pairings display a subtle **Ergonomic Link badge** (e.g., `LINKED: SHEAF (+1 CHARGE, -10% CD)`) on the qualifying weapon row inside `Satchel → LOADOUT → SLOTS` so pilots immediately see why their loadout is rewarded without adding HUD clutter.