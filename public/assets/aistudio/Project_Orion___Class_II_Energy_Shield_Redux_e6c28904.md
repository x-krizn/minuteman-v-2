# Project Orion — Class II Energy Shield Redux

*Specification retiring the standalone Class II Energy Shield HP pool and coupling Layer 1 absorption directly to the mech's **Reactor Energy Pool**.*

**Affected Systems:** `systems/combat/energyShieldLogic.ts`, `systems/vendorEconomySystem.ts`, `ui/hud/HudDefenseBars.tsx`, `database/progression/weaponComponentCatalog.ts`.  
**Architectural Alignment:** `CODE_RULES.md` §2 & §8 (pure math helpers, zero net growth on oversized files, shared PvE/PvP parity per §11.4).

---

## 1. Core Mechanical Rules

1. **No Separate Shield HP Pool**
   - `baseEnergyShieldPool` is retired for Class II Energy Shields (`Mote`, `CL-150 Ward Mote`, `Disc`, `VX-10 Eclipse Disc`, `Corona`, `TI-350 Radiant Corona`, `Rhom`).
   - While active in `slot3` (Auxiliary Back Mount, `0` active skills), the shield intercepts Layer 1 damage directly against the mech's **stored Reactor Energy**.

2. **Direct Damage-to-Energy Absorption**
   - Every point of incoming damage absorbed by Layer 1 drains stored Energy via a dynamic ratio:

   $$\text{energyLost} = \text{incomingDamage} \times \text{shieldAbsorptionRatio}$$

   - **Lower ratio = higher efficiency** (less Energy drained per point of damage).
   - `shieldAbsorptionRatio` is clamped to a safe floor/ceiling (`[0.35, 1.50]`) and computed dynamically from:
     - Base Class II shield model (§2).
     - Installed `wmod_eshield_*` components and socketed gemstones.
     - Reactor stats (`thermalEfficiency`, `reactorDischarge` busbars) and active barrier Feats (`Tree 2`: `2.0`, `2.B2`, `2.B3`, etc.).

3. **Reactor Priority Over Shield Restoration**
   - Because the shield *is* the Reactor Energy Pool, discrete generation pulses (`+E / cycle`) and `reactorLoader` siphon/dynamo procs **always prioritize restoring Reactor Energy**.
   - The legacy `standby` (`10.0s` wait) and separate `4:1` `heat_charging` pool loop are retired for Class II shields.

4. **Shield Break & Energy Depletion**
   - When `energyLost` drains stored Reactor Energy to **`0`**, the Class II Energy Shield **breaks**:
     - Triggers the standard **`0-Energy` power-trip collapse** (`0.45s` lockout + `+15` Heat spike + emergency reboot to `15%` Energy).
     - Enters the shield's **Break Cooldown**, leaving the pilot exposed on Layer 2 Armor / Layer 3 Frame until the cooldown finishes and the shield re-engages against whatever Energy is currently stored.
   - Existing break-trigger hooks (e.g., `wmod_eshield_aether_prism` shockwave, `2.B1` flash) fire unchanged.

---

## 2. Base `shieldAbsorptionRatio` Ranges by Model

| Class II Model | Role / Weight Class | Base Ratio (`energyLost / dmg`) | Effective Energy per `100` Dmg | Notes |
| --- | --- | :---: | :---: | --- |
| **`Mote`** *(incl. `CL-150 Ward Mote`)* | Light / Autonomous Ward | **`0.95×`** | `95E` | Lowest weight & upkeep; baseline conversion efficiency. |
| **`Disc`** *(incl. `VX-10 Eclipse Disc`)* | Skirmish / Phase Interceptor | **`0.85×`** | `85E` | Stronger efficiency on flank/burst engagements; tighter break CD. |
| **`Corona`** *(incl. `TI-350 Radiant Corona`)* | Mid-Heavy / Solar Deflector | **`0.72×`** | `72E` | High absorption efficiency built for sustained frontline pressure. |
| **`Rhom`** | Heavy / Anchor Bastion | **`0.62×`** | `62E` | Best base damage-to-energy efficiency; highest constant upkeep. |

> *Tuning check:* With `0.62×`–`0.95×` base ratios, heavy frames can still mount a Class II shield, but absorbing repeated frontline volleys directly competes with heavy weapon swings, dorsal racks, and booster dashes—preserving a clean identity split vs. **Class III Physical Shields** (`0 E/s` upkeep, Stability-scaled Guard Posture).

---

## 3. Remapped `wmod_eshield_*` Components (`EQUIPMENT_AND_FEATS.md §1F.7`)

| Component ID | Component Name | Legacy Effect (Retired) | Redux Effect (Reactor-Coupled) | Zero-Sum Trade-Off |
| --- | --- | --- | --- | --- |
| `wmod_eshield_capacitance_coil` | **High-Density Capacitance Coil** | `+35` Max Energy Pool | **`-0.08×` `shieldAbsorptionRatio`** (or `+25` `maxEnergy` on Reactor Storage bus) | `+2 WT`, `+1.0s` Break Cooldown |
| `wmod_eshield_cryo_baffle` | **Cryo-Dampened Core Baffle** | `-30%` Heat during `heat_charging` | **`-30%` Reactor Heat generated on absorbed hits** | `+0.06×` `shieldAbsorptionRatio` |
| `wmod_eshield_flash_capacitor` | **Flash-Ignition Capacitor** | Post-CD snap `30% → 45%` | **Increases `0E` emergency reboot from `15% → 25%` Energy** & **`-15%` Break Cooldown** | `+2 WT` |
| `wmod_eshield_aether_prism` | **Prismatic Overload Lens** | `36px` `Pulse` shockwave on break | **Unchanged** (`36px` `Pulse`, `18 BCU` on break) | `+2 WT`, `+0.05×` `shieldAbsorptionRatio` |

---

## 4. Vendor & Loadout `PWR` Scoring Fix (`systems/vendorEconomySystem.ts`)

Updating `evaluateEquipmentPowerAndPrice` resolves both the `150+ PWR` outlier issue and inflated vendor Scrap pricing while keeping **Cyclopean Vendors** and **Satchel → Loadout** 1:1:

1. **Zero phantom offense:** Set `offensiveScore = 0` when `moves.length === 0` (removes `+17.1` phantom PWR from Class II shields and passive carriers).
2. **Replace `baseEnergyShieldPool * 0.35` with ratio-efficiency scoring:**

```ts
// Lower absorption ratio = higher efficiency = higher PWR
const efficiencyBonus = Math.max(0, (1.25 - shieldAbsorptionRatio) * 60);
```

- Expected unmodified Class II `PWR` range:
  - `Mote` (`0.95×`): `~18` efficiency + tier/socket/weight → **`~30–55 PWR`**
  - `Disc` (`0.85×`): `~24` efficiency + tier/socket/weight → **`~40–65 PWR`**
  - `Corona` (`0.72×`): `~32` efficiency + tier/socket/weight → **`~50–75 PWR`**
  - `Rhom` (`0.62×`): `~38` efficiency + tier/socket/weight → **`~55–80 PWR`**

---

## 5. HUD & Enemy Parity Contract

- **HUD (`HudDefenseBars.tsx`):** Remove the separate Energy Shield HP bar when a Class II shield is equipped. Overlay a compact status pill directly on or beside the **Energy Bar**:
  - Active: `ESHD 0.85×`
  - Broken: `ESHD BRK 3.2s`
- **Enemy Parity (`CODE_RULES.md §11.4`):** Enemies carrying Class II shields (`Bog Wurm`, `Bog Wurm Queen`, `Bog Wurm Hivelord`, `Sir Percival`, `The Lady of the Lake`) run the exact same `shieldAbsorptionRatio` and `0-Energy` power-trip break logic against their Energy Pool.