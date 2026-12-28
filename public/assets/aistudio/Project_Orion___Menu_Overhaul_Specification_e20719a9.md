# Project Orion — Menu Overhaul Specification

*Draft specification for the New Game Menu and Satchel Loadout Menu revisions, reusing the canonical vendor Power Score from `systems/vendorEconomySystem.ts`.*

**UI Layer:** React overlay HUD (`ui/satchel/` and New Game creation overlay).  
**Architectural Alignment:** `CODE_RULES.md` §8 (additive sibling modules, single wiring point, zero net growth on files `> 1,000` lines).

---

## 1. New Game Menu Revision

### 1.1 Selections List
Displays each starting kit with compact, scannable metadata:

- **Kit Name (Abbreviated):**
  - `Support Kit` *(Sanctum Support)*
  - `Guardian Kit` *(Dawnforge Guardian)*
  - `Siege Kit` *(Fortress Siege)*
  - `Recon Kit` *(Phantom Recon)*
  - `Striker Kit` *(Bastion Striker)*
  - `Artillery Kit` *(Arclight Artillery)*
- **Starting Level:** Computed dynamically from the kit's active socketed starting feats (`Rule P-01: clvl = socketedFeats.length`), never hardcoded.
- **Weight:** Total equipped weight, frame capacity, and load bracket (e.g., `44/136 WT (32%) · Light`).

### 1.2 Description Panel
Replaces dense stat blocks and feat-code walls with a focused build summary:

- **Short Build Description:** 1-line summary of the kit's combat identity.
- **Main Hand:** Canonical weapon name.
- **Side Hand:** Canonical weapon name (or `—`).
- **Aux:** Canonical dorsal mount name (or `—`).
- **`'B'` Action:** Active Mobility Kit `[B]` behavior / dash mode (e.g., `Shadow Step Dash`, `Artillery Assist Toggle`, `Shock Dampening`, `Radiant Dash`, `Momentum Guard`).
- **Feats:** Plain list of **feat names only** (no codes, tier tags, gem costs, or descriptions).

### 1.3 Locked Starting Kit Summary Reference

| Abbreviated Kit | Starting Level (`clvl`) | Main Hand | Side Hand | Aux | Pre-Socketed Feats (Names Only) |
| --- | :---: | --- | --- | --- | --- |
| **Striker Kit** | `Lv 4` | Arming Sword | Bolt Caster | Bandolier | Dynamic Engagement, Deft Advance, Ambidextrous Balance, Edge Alignment |
| **Siege Kit** | `Lv 4` | Tomahawk | Tower | Rack | Momentum Guard, Stabilizer Pulse, Radiant Overflow, Overclock Guard |
| **Guardian Kit** | `Lv 3` | Short Spear | Heater | Mote | Radiant Dash, Wake Stabilizer, Stabilizer Pulse |
| **Recon Kit** | `Lv 3` | Wakizashi | Self Bow | Yebira | Dynamic Engagement, Shadow Step, Surgical Precision |
| **Artillery Kit** | `Lv 5` | Arc Caster | Wave Caster | Sanctum Æther Catalyst | Radiant Overflow, Dynamic Engagement, Artillery Assist, Anchored Focus, Energy Redistribution |
| **Support Kit** | `Lv 3` | Mace | Heater | Mote | Stabilizer Pulse, Attrition Guard, Radiant Ward Flare |

> *Implementation note:* Verify `Guardian Kit`'s `Wake Stabilizer` tier requirement (`Tier III / 2G` in `EQUIPMENT_AND_FEATS.md §8.1`) and `Recon Kit`'s `Self Bow` slot (`slot2` vs. `2H Main` rule) before removing any compatibility guards.

---

## 2. Loadout Menu Revision

### 2.1 Equipped Hardpoint Rows (`Main Hand`, `Side Hand`, `Aux`)

Each equipped row renders in a fixed-height 3-line layout with right-aligned indicator clusters:

```text
Self Bow - Bow (Custom) • 2H               [■ ■ □]  [◆ ◇ ◇]  PWR 96
Damage: 34-63 (Charge, Pierce)
(link text reserved)
```

- **Line 1 (Identity & Grip):** `<Name> - <FunctionalType> (<Subtype>) • <Grip>`
  - `<Subtype>` values: `Custom`, `Magitech`, `Legendary`.
  - `<Grip>` values: `1H`, `2H`, `1H/2H`.
- **Line 2 (Combat Readout):** `Damage: <min>-<max> (<Property>, <DamageType>)`
  - For **Bows** (`isChargeable`): `<min>` = uncharged shot, `<max>` = full-draw (`1.85×`) shot (e.g., `34-63 (Charge, Pierce)`).
  - For **Melee / Shields**: `<min>` = Step 1 base, `<max>` = combo finisher / peak step (e.g., `12-24 (Combo, Pierce)`).
  - For **Casters / Carriers**: `<min>-<max>` per-shot or salvo range + delivery property (`Bolt`, `Pulse`, `Wave`, `Beam`, `Arc`, `Blast`).
  - For **Non-Damaging Aux Items** (`Mote`, `Disc`, `Corona`, `Rhom`, `Quiver`, `Yebira`, `Battery`): Reserve Line 2 for shield/link summary (e.g., `Shield: 110 Pool (Standby 10.0s)` or `Link: Draw -10%, CD -8%`).
- **Line 3 (Link Text Reserved):** Fixed vertical height reserved for native **Ergonomic Link** badges (`v2.1.6`) so rows never shift vertically when links activate or suspend.
- **Mod Indicators (Small Boxes):**
  - Filled box (`■`) per installed physical component (`CONTACT`, `DELIVERY`, `REGULATION`).
  - Empty box (`□`) per open unoccupied mount.
  - Total boxes match the weapon's open mount count (`3` on `Custom`, `0–3` on `Magitech`, `0` on `Legendary`).
- **Gem Socket Indicators (Gem Images):**
  - Dynamically renders **exact available socket count** using gemstone image icons (filled gem sprite matching the socketed gem's color/ID, empty socket outline for open slots).
  - Recalculates live when components are swapped (`1G` per Crafted component, `1–3G` per Looted component, `+1G` Factory Resonance Socket on `Magitech`, `0G` on `Legendary`).
- **Dynamic Power Score (`PWR`):** Reuses the canonical vendor score from `evaluateEquipmentPowerAndPrice(weaponId, 1.0).powerScore` (see §3).

### 2.2 Swapping Equipped (Comparison Strip Under Class Select)

When selecting a replacement weapon, render a compact 3-line summary of the **currently equipped item for that target slot** directly beneath the Weapon Class selector:

```text
Equipped: Self Bow - Bow (Custom)
Damage: 34-63 (Charge, Pierce)
Grip: 2H
```

- **Line 1:** Equipped name line (`<Name> - <FunctionalType> (<Subtype>)`)
- **Line 2:** Equipped damage line (`Damage: <min>-<max> (<Property>, <DamageType>)`)
- **Line 3:** Equipped grip types (`1H`, `2H`, or `1H/2H`)

---

## 3. Canonical Power Score Source (`evaluateEquipmentPowerAndPrice`)

To guarantee **zero drift or conflict** between the **Cyclopean Vendors / Forge**, **Satchel → Loadout**, and **Swap Comparisons**, the Loadout Menu **does not** introduce a second Power Score formula. All views call the existing pure evaluator in `src/cartridges/orion/systems/vendorEconomySystem.ts`:

```ts
const { powerScore } = evaluateEquipmentPowerAndPrice(weaponId, 1.0);
```

### 3.1 Existing Vendor Formula Reference

```ts
powerScore = Math.max(
  12,
  Math.round(
    offensiveScore +   // avgMovePower * 0.55 + peakMovePower * 0.45 (damage * salvoMult + rangeBonus)
    defensiveScore +   // activeGuardDisruption * 1.8 + guardPostureBonus * 0.22 + baseEnergyShieldPool * 0.35 + passiveShieldBonus * 0.45 + armorProfile (durability * 0.28 + rating * 3.0)
    tierBonus +        // legendary: 58 | unique: 30 | customizable: 10
    socketScore +      // openDomainCount * 4 + (populatedSlotCount + installedGems.length) * 9
    weightBonus +      // heavy: 10 | medium: 5 | light: 2
    handingBonus       // 2-hand: 5 | else: 0
  )
);
```

- **Dynamic Mod & Gem Updates:** Installing a component or socketing a gem increments `parsed.populatedSlotCount + parsed.installedGems.length` (`+9 PWR` each), updating the Loadout `PWR` badge identically to vendor pricing.
- **Future Tuning Note:** If per-mod or per-gem stat deltas are ever desired beyond the flat `+9` rule, update `evaluateEquipmentPowerAndPrice` directly in `vendorEconomySystem.ts` so vendors and the Loadout Menu stay 1:1.

---

## 4. Additive Implementation Plan (`CODE_RULES.md §8`)

- **Reuse existing evaluator (no new calculator module needed):**
  - Import `evaluateEquipmentPowerAndPrice` from `src/cartridges/orion/systems/vendorEconomySystem.ts` directly inside `ui/satchel/` (allowed `ui/` → `systems/` direction).
- **New compact UI subcomponents:**
  - `src/cartridges/orion/ui/satchel/LoadoutWeaponIndicators.tsx` — renders mod boxes (`■`/`□`), dynamic gem image sockets, and the `PWR` badge.
  - `src/cartridges/orion/ui/satchel/EquippedSwapSummary.tsx` — renders the 3-line equipped comparison strip under the class selector.
- **New pure formatter helper (optional):**
  - `src/cartridges/orion/systems/combat/weaponDisplayFormatters.ts` — exports `formatWeaponDamageLine(...)` so both Loadout rows and `EquippedSwapSummary` share identical damage/property formatting.
- **Single wiring point per view:** Wire into the existing Loadout row renderer and New Game kit creation screen without growing oversized files.