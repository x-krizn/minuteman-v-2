# Project Orion — Vendor & Cyclopean Forge Architecture Update (`v2.1.2`)

*Standalone architectural specification detailing the migration of weapon acquisition, blueprint crafting, Magitech tuning, and Legendary relic binding out of the global Pilot Satchel (`ARMORY`) and onto dedicated in-world Cyclopean Vendors.*

---

## 1. Architectural Shift: Field Maintenance vs. In-World Cyclopean Vendors

Previously, pilots could synthesize components, forge Armor Blueprints (`Sets 12–15`), and bind Legendary companion relics directly inside the **Satchel `ARMORY` Workbench** from anywhere in the field. Under **`v2.1.2`**, equipment management is split cleanly between **Field Maintenance** (portable Satchel) and **Heavy Forging & Trade** (in-world Cyclopean Vendors):

| Surface | Previous Location (`v2.1`) | New Location (`v2.1.2`) | Permitted Operations |
| :--- | :--- | :--- | :--- |
| **Pilot Satchel (`LOADOUT` → `ARMORY`)** | Global all-in-one crafting, forging, socket, and relic workbench. | **Portable Field Maintenance Rig Only** | • Install, swap, or remove already-owned Weapon Components (`CONTACT` / `DELIVERY` / `REGULATION`).<br>• Install, swap, or remove already-owned Internal Sub-Systems.<br>• Socket & unsocket Gemstones (`100%` free gem removal).<br>• Toggle `Action 4 [Y]` (`Mode A: Block` vs. `Mode B: Parry`) and Active Specialist Stance. |
| **Cyclopean Custom Outfitter**<br>(`cyclopse_vendor_custom`) | Scattered across generic town merchants (`Quartermaster Garrick`) & default unlocks. | **In-World Vendor Menu** (`Border Town 4,0` & `Artisan Bailey 6,-1`) | • Purchase base **`Custom` (`weaponTier: 'customizable'`) Weapons** across all 8 Weapon Classes (`72` archetypes + `9` field weapons).<br>• Purchase **Belt Flasks** (`grail_water`, `demantoid_flask`, etc.) and **Field Kits** (`booster_kit`). |
| **Cyclopean Master Crafter**<br>(`cyclopse_vendor_crafting`) | Embedded inside the Satchel `ARMORY` Workbench (`Blueprint` & `Craft` tabs). | **In-World Forge Menu** (`Artisan Bailey 6,-1` & Campfire Forge Enclaves) | • **Moved from `ARMORY`:** Synthesize all **`29` Crafted Weapon Components** (`Scrap + 1 Gem`).<br>• **Moved from `ARMORY`:** Synthesize all **`17` Material-Crafted Internal Sub-Systems** (`reactor_crafted_*`, `rstore_crafted_*`, `rdisch_crafted_*`, `rload_crafted_*`, `optics_crafted_*`, `sensory_*_crafted_*`, `actuators_crafted_*`, `legs_crafted_*`).<br>• **Moved from `ARMORY`:** Forge all **`4` Armor Blueprints (`Sets 12–15` · `12` Pieces)** at the Cyclopean Dwarf Forge. |
| **Cyclopean Magitech Artificer**<br>(`cyclopse_vendor_magitech`) | Embedded inside Satchel `ARMORY` & Campfire hearth menus. | **In-World Artificer Menu** (`Artisan Bailey 6,-1` & `Waygate Sanctums`) | • **Moved from `ARMORY`:** Requisition and calibrate **`Magitech` (`weaponTier: 'unique'`) Purist Relics** (`37` weapons, `0S–3S + 1G` Factory Resonance architectures) and **`mech_unique_tech` Modules** (`48` manufacturer sub-systems).<br>• **Moved from Campfire Hearth:** Execute **`10:1` Gemstone Transmutation** (`exchangeGemstonesAtCampfire` → `exchangeGemstonesAtArtificer`). |
| **Cyclopean Relic Forgemaster**<br>(`cyclopse_vendor_legendary`) | Embedded inside the Satchel `ARMORY` Workbench (`Relic Mount` slot). | **In-World Relic Anvil Menu** (`Artisan Bailey 6,-1` & `Orion Crucibles`) | • **Moved from `ARMORY`:** Bind and fuse **`Legendary` (`weaponTier: 'legendary'`) Artifacts** (`6` weapons) with their **`3` Lore-Bound Companion Relics** (*Excalibur + Scabbard of Avalon*, *Yawarakai-Te + Juuchi Yosamu*, *Aegis + Medusa's Head*). |

---

## 2. Canonical Vendor Registry & Sprite Asset Bindings

Each Cyclopean vendor uses a dedicated `64×16` (`4`-frame `16×16` animated sprite strip) asset and governs a distinct vertical slice of the equipment economy:

### 2.1 Vendor 1: Cyclopean Custom Outfitter (`cyclopse_vendor_custom`)
- **Sprite Constant:** `cyclopse_vendor_custom` (`64×16` strip)
- **Locations:** **Camelot Border Town (`4,0`)** *(alongside Quartermaster Garrick)* and **The Artisan Bailey (`6,-1`)**.
- **Menu Moved From:** Generic town merchant dialogue & implicit starting-kit unlocks.
- **Vendor Menu Scope:**
  1. **Base `Custom` Arsenal (`72` Archetypes + `9` Field Legacy Weapons):** Stocks customizable `3S` (`CONTACT` / `DELIVERY` / `REGULATION`) weapon frames across all 8 Weapon Classes (*Shields*, *Bows*, *Casters*, *Spears*, *Impact & Axes*, *Blades: Curved*, *Blades: Straight*, *Carriers & Munitions*) for **Scrap**.
  2. **Consumables & Field Kits (`11` Items):** Stocks all 9 Gem-Infused Belt Flasks (`grail_water`, `spinel_flask`, `carnelian_flask`, `titanite_flask`, `demantoid_flask`, `kyanite_flask`, `charoite_flask`, `rubellite_flask`, `hematite_flask`), `orc_war_paint`, and `booster_kit`.
- **Faction Reactivity:** In **Camelot Border Town (`4,0`)**, if `bedivere_ring_choice === 'taken'`, loyalist merchants raise Scrap prices by `+25%` until the pilot clears the Border Town Orc Raid (`border_town_raid_victory = true`).

---

### 2.2 Vendor 2: Cyclopean Master Crafter (`cyclopse_vendor_crafting`)
- **Sprite Constant:** `cyclopse_vendor_crafting` (`64×16` strip)
- **Locations:** **The Artisan Bailey (`6,-1` — Cyclopean Dwarf Forge)** and **Orion Deep-Crust Forges**.
- **Menu Moved From:** **Satchel `ARMORY` Workbench** (`Component Fabrication`, `Sub-System Synthesis`, and `Blueprint Forging` sub-panels).
- **Vendor Menu Scope:**
  1. **Bespoke Weapon Component Fabrication (`29` Recipes):** Consumes `18–28 Scrap + 1 Gemstone` to fabricate `1G` `CRAFTED` components across all 8 weapon domains (`wmod_straight_*`, `wmod_curved_*`, `wmod_hafted_*`, `wmod_spear_*`, `wmod_bow_*`, `wmod_caster_*`, `wmod_shield_*`, `wmod_eshield_*`, `wmod_carrier_*`).
  2. **Material-Crafted Chassis Sub-Systems (`17` Recipes):** Consumes `25–45 Scrap + 1–3 Gemstones` to synthesize `reactor_crafted_*` (`3`), `rstore_crafted_*` (`2`), `rdisch_crafted_*` (`2`), `rload_crafted_*` (`2`), `optics_crafted_*` (`2`), `sensory_a_crafted_*` (`1`), `sensory_b_crafted_*` (`1`), `actuators_crafted_*` (`2`), and `legs_crafted_*` (`2`).
  3. **Cyclopean Dwarf Forge Armor Blueprints (`4` Blueprints · `12` Exterior Pieces):** Once a pilot recovers `bp_armor_camelot_knight`, `bp_armor_novarin_outrider`, `bp_armor_novarin_keshig`, or `bp_armor_novarin_tarkhan`, this vendor's menu unlocks the `Scrap + Gemstone` recipes to forge **Sets 12–15** (`plating`, `head`, `arms`).

---

### 2.3 Vendor 3: Cyclopean Magitech Artificer (`cyclopse_vendor_magitech`)
- **Sprite Constant:** `cyclopse_vendor_magitech` (`64×16` strip)
- **Locations:** **The Artisan Bailey (`6,-1`)**, **Round Table Concourse (`8,0` Waygate Enclave)**, and **World Waygate Sanctums**.
- **Menu Moved From:** **Satchel `ARMORY` Workbench** (Magitech calibration) and **Campfire Waystation Hearth Menu** (`10:1 Gemstone Exchange`).
- **Vendor Menu Scope:**
  1. **Magitech Purist Relic Exchange & Calibration (`37` `weaponTier: 'unique'` Weapons):** Unlocks and requisitions manufacturer relics (`PNSY`, `RAD`, `Trinity`, `VX`, `Arcanum`, `Sanctum`, `Crystal Dynamics`, `Black Earth`, `Federated`, `NDS`, `Solbright`) across `SEALED_MONOLITH` (`0S + 1G`), `SEMI_SEALED_ASSEMBLY` (`1S + 1G`), `MODULAR_FRAME_RELIC` (`2S + 1G`), and `REFERENCE_PLATFORM` (`3S + 1G`) tiers.
  2. **Mech-Unique Tech Sub-Systems (`48` Modules):** Requisitions and exchanges proprietary manufacturer internals (`mech_unique_tech`) across `reactor`, `reactorStorage`, `reactorDischarge`, `reactorLoader`, `optics`, `sensoryA`, `sensoryB`, `actuators`, and `legs`.
  3. **`10:1` Gemstone Transmutation (`exchangeGemstonesAtArtificer`):** Replaces the Campfire hearth transmutation menu—pilots trade **any `10` gemstones** for **`1` chosen target gemstone** at the Artificer's tuning crucible.

---

### 2.4 Vendor 4: Cyclopean Relic Forgemaster (`cyclopse_vendor_legendary`)
- **Sprite Constant:** `cyclopse_vendor_legendary` (`64×16` strip)
- **Locations:** **The Artisan Bailey (`6,-1` — Inner Crucible)** and **Orion Dragon Crucible Sanctum**.
- **Menu Moved From:** **Satchel `ARMORY` Workbench** (`Lore-Bound Companion Mount` slot).
- **Vendor Menu Scope:**
  1. **Lore-Bound Companion Relic Binding (`3` Fusions):** Physically reforges and binds Legendary folklore weapons with their matching world-quest companion relics:
     - **Excalibur** (`leg_excalibur`) + **The Scabbard of Avalon** (`scabbard_of_avalon`) → **Excalibur, Sheathed in Avalon** (`BYPASS_LAYER1_SHIELDS` + `PREVENT_LETHAL_DOT`).
     - **Yawarakai-Te** (`leg_yawarakai_te`) + **Juuchi Yosamu** (`leg_juuchi_yosamu`) → **Yawarakai-Te & Juuchi Yosamu** (`16 WT`, `100%` all-phase `20%` DR + `TWIN_BLADE_DUAL_EXECUTION` + `S-19` Stance).
     - **Aegis** (`leg_aegis`) + **Medusa's Head** (`medusas_head`) → **Aegis of the Gorgon** (`UNBREAKABLE_DIRECTIONAL_GUARD` + `BYPASS_BOSS_CC_IMMUNITY_PETRIFY`).
  2. **Artifact Inspection & Awakening Verification:** Verifies world-boss clear flags (`arthur_defeated`, `lady_of_the_lake_defeated`, `new_novarin_shrine_cleared`, `novarin_warlord_defeated`, `tyrranus_pantheon_cleared`, `medusa_defeated`, `golem_lake_of_fire_cleared`, `orion_dragon_crucible_cleared`) and manages multi-copy pairing for **Knives of the Lake of Fire** (`leg_lake_of_fire_knife`, up to `4` copies) and strict `2H` calibration for **Balmung** (`leg_balmung`).

---

## 3. Updated Gameplay Loop & Satchel Streamlining

1. **In the Field (`Satchel → LOADOUT / ARMORY`):** Pilots swap already-crafted weapon parts, reconfigure internal sub-systems, and freely socket/unsocket Gemstones (`100%` refund) to adapt to enemy resistances on the fly.
2. **At Campfires (`Waystation [A]`):** Campfires now focus strictly on **Rest at Campfire** (`1.3s` fade-to-black restoration, enemy patrol respawn, and Post-Rest Story Hooks), **First-Campfire Free Leveling Unlock**, and **Planet Map** fast-travel.
3. **In Settlements & Forges (`Border Town 4,0` & `Artisan Bailey 6,-1`):** Pilots visit the **Custom Outfitter**, **Master Crafter**, **Magitech Artificer**, and **Relic Forgemaster** to buy new weapon frames, craft components/blueprints, transmute gemstones (`10:1`), and bind Legendary companion relics.