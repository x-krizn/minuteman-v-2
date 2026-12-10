# Project Orion — Belldor Enemy Equipment & Feat Loadout Specification

*Canonical encounter loadouts for Belldor's three primary adversary factions—**Novarin Orc Warbands**, **Camelot Knights & Grail Champions**, and **Æther & Bog Creatures**—calibrated to their lore, defensive profiles, and the `v2.1.1` combat rules.*

---

## 1. Operational Overview & Defensive Profiles

| Enemy Faction | Cultural Origin & Lore | Dominant Defense Layer | Primary Reactor Family | Tactical Signature |
| :--- | :--- | :--- | :---: | :--- |
| **Novarin Orc Warbands** | Raiding warbands from **Novarin** (*Orc* world), fighting across The Bog (`1,0`, `2,-2`) and assaulting Camelot Border Town (`4,0`). | **High Layer 3 Frame HP** | **Ichor** (`Hematite` / `Spinel` / `Carnelian`) | Relentless high-impulse aggression (`Δv_eff`), curved cleave blades, bearded axes, and dorsal siege barrages. |
| **Camelot Knights & Grail Champions** | Desynchronized Arthurian defenders and corrupted Grail Knights guarding Belldor's keeps (`-1,-2`, `1,2`, `2,-2`, `8,-1`..`10,0`). | **High Layer 2 Armor** (`DUR` / `RTG` / `THR`) | **Mana** (`Moonstone` / `Titanite` / `Demantoid`) | High Stability (`S`), directional shield walls (`Mode A` / `Mode B`), lance charges, and radiant cleaves. |
| **Æther & Bog Creatures** | Desynchronized astral entities and drowned-ruin guardians (*The Lady of the Lake* `2,1`, *Bog/Reliquary Wurms*, *Questing Beast* `8,1`). | **High Layer 1 Shields** (`Class I` & `Class II` Aux Pools) | **Ether** (`Rubellite` / `Kyanite` / `Charoite`) | Orbiting Aux energy shields (`Mote`, `Disc`, `Corona`), optical camouflage, and `Pulse` / `Wave` / `Beam` artillery. |

---

## 2. Novarin Orc Warbands (High Layer 3 Frame HP)

Orc units prioritize massive structural **Layer 3 Frame Integrity**, heavy strike impulse (`J`), and sustained thermal overdrive rather than delicate energy shields.

### 2.1 Novarin Orc Outrider & Bog Scout (`1,0` Ravine & `4,0` Border Town Raid)
* **Tactical Role**: Fast flanking skirmisher and civilian hunter during `orc_raid_active`.
* **Exterior Armor (`Set 13: Novarin Steppe Outrider` — `forge_blueprint`)**:
  * **Core Frame (`plating`)**: `Novarin Outrider Lamellar Harness` (`plating_novarin_outrider`, `3G`: `Hematite + Spinel + Carnelian` → **Tier 3 Triad: Crucible of Ichor**)
  * **Head Dome (`head`)**: `Novarin Outrider Ridge-Cap` (`head_novarin_outrider`, `2G`: `Carnelian + Charoite` → **Tier 2 Pair: Dusk Striker**)
  * **Arm Aperture (`arms`)**: `Novarin Outrider Bow-Bracers` (`arms_novarin_outrider`, `2G`: `Spinel + Carnelian`)
* **Internal Chassis Sub-Systems (`Ichor` Family)**:
  * **Core Reactor (`reactor`)**: `PNSY Alchemic Turbine Core Mk.IV` (`2G`: `2× Spinel`)
  * **Parallel `0G` Sub-Systems**: `VX Low-Mass Micro-Cell` (`reactorStorage`), `PNSY Overcurrent Surge Relay` (`reactorDischarge`), `Synthesized Spinel Tempo Flywheel` (`reactorLoader`)
  * **Optics & Sensors**: `Crystal Dynamics EmberSight Suite` (`1G`: `Spinel`), `Federated T7 Sensor Array` (`0G`), `Federated EchoPulse Scanner` (`0G`)
  * **Actuators & Legs**: `Synthesized Assault Torque Servos` (`0G`), `BWI Gatecrasher Striders` (`0G`)
  * **Tactical Utility (`Action 6`)**: `PNSY D-0g Repair Drone` (`utility_ichor_surge`) + `Orc War Paint` (`orc_war_paint`)
* **Weapons & Modifications**:
  * **Main Hand (`slot1`)**: `Kilij` (`Custom`, `Pierce`)
    * `CONTACT`: `Broadened Belly Grind` (`1G`: `Carnelian`)
    * `DELIVERY`: `Forward-Canted Duelling Hilt` (`2G`: `Spinel`, `Carnelian`)
    * `REGULATION`: `Hollow Resonance Core` (`3G`: `2× Carnelian`, `Spinel`)
  * **Side Hand (`slot2`)**: `M-300 Cantabrian Recurve` (`Magitech`, `Pierce`, `2S + 1G` — `DELIVERY`: `Pre-Stressed Sinew Cord` [`1G`: `Spinel`], `REGULATION`: `Weighted Center Riser` [`1G`: `Titanite`], Factory Socket: `Spinel`)
  * **Aux Back (`slot3`)**: `Yebira` (`Custom`, `Pierce`)
    * `DELIVERY`: `Dual-Feed Hopper` (`1G`: `Spinel`) & `Rotary Indexing Feed` (`2G`: `2× Spinel`)
    * `REGULATION`: `Counter-Balanced Frame` (`3G`: `3× Charoite`)
* **Socketed Feats & Active Stance (`Lv 8` · `8` Feats)**:
  * **Active Specialist Codex (`Rule P-11`)**: `S-14 Mounted Archer Specialist` (*Parthian Cantabrian* — Tier II, `1G`, non-blocking `Action 4` *Parthian Evasive Snap-Vault*)
  * **System & Martial Nodes**: `0.1 Dynamic Engagement` (I), `0.2 Momentum Guard` (I), `1.0 Suppression Chainfire` (I), `1.B1 Suppression Link` (II), `4.B1 Backstab Mastery` (II), `4.B2 Assassinate` (III), `M-15 Cantabrian Glide Draw` (II)

---

### 2.2 Novarin Keshig War-Chief (`1,0` Orc Ravine Mini-Boss)
* **Tactical Role**: Aggressive frontline vanguard commander pairing a bearded war-axe with a hooked sickle-blade.
* **Exterior Armor (`Set 14: Novarin Royal Keshig` — `forge_blueprint`)**:
  * **Core Frame (`plating`)**: `Novarin Keshig Scale Cuirass` (`plating_novarin_keshig`, `3G`: `Hematite + Spinel + Carnelian` → **Tier 3 Triad: Crucible of Ichor**)
  * **Head Dome (`head`)**: `Novarin Keshig Plumed Spangenhelm` (`head_novarin_keshig`, `2G`: `Hematite + Spinel` → **Tier 2 Pair: Tempered Crux**)
  * **Arm Aperture (`arms`)**: `Novarin Keshig Splint Vambraces` (`arms_novarin_keshig`, `2G`: `Hematite + Spinel` → **Tier 2 Pair: Tempered Crux**)
* **Internal Chassis Sub-Systems (`Ichor` Family)**:
  * **Core Reactor (`reactor`)**: `PNSY Alchemic Turbine Core Mk.IV` (`2G`: `Hematite`, `Spinel`)
  * **Parallel `0G` Sub-Systems**: `CD Lodestone Accumulator Bank` (`reactorStorage`), `PNSY Overcurrent Surge Relay` (`reactorDischarge`), `RAD Kinetic-Impact Dynamo` (`reactorLoader`)
  * **Optics & Sensors**: `Crystal Dynamics EmberSight Suite` (`1G`: `Carnelian`), `NDS ArcPulse Sensor Grid` (`0G`), `Federated EchoPulse Scanner` (`0G`)
  * **Actuators & Legs**: `Crystal Dynamics Striker Vambraces` (`0G`), `BWI Gatecrasher Striders` (`0G`)
  * **Tactical Utility (`Action 6`)**: `PNSY D-0g Repair Drone` (`utility_ichor_surge`)
* **Weapons & Modifications**:
  * **Main Hand (`slot1`)**: `Battle Axe` (`Custom`, `Impact`)
    * `CONTACT`: `Flanged Impact Crown` (`1G`: `Carnelian`)
    * `DELIVERY`: `Steel-Reinforced Langets` (`1G`: `Titanite`)
    * `REGULATION`: `Lead Ballast Butt-Cap` (`1G`: `Hematite`)
  * **Side Hand (`slot2`)**: `S-2 Turbine Khopesh` (`Magitech`, `Pierce`, `2S + 1G` — `DELIVERY`: `Forward-Canted Duelling Hilt` [`2G`: `2× Carnelian`], `REGULATION`: `Heavy Iron Guard Disc` [`1G`: `Titanite`], Factory Socket: `Spinel`)
  * **Aux Back (`slot3`)**: `Bandolier` (`Custom`, `Impact` — `Concussive Shock-Charge` [`2G`: `2× Carnelian`], `Quick-Draw Tension Latch` [`1G`: `Kyanite`], `Blast-Dampened Housing` [`1G`: `Titanite`])
* **Socketed Feats & Active Stance (`Lv 10` · `10` Feats)**:
  * **Active Specialist Codex (`Rule P-11`)**: `S-07 Viking Raider Specialist` (*Huscarl Skjaldborg* — Tier II, `1G`)
  * **System & Martial Nodes**: `0.1 Dynamic Engagement` (I), `0.2 Momentum Guard` (I), `0.6 Attrition Riposte` (II), `1.0 Suppression Chainfire` (I), `1.A1 Reactive Overload` (II), `1.B1 Suppression Link` (II), `M-03 Sidearm Twin-Link` (II), `M-13 Pommel & Bind Crush` (II), `4.B2 Assassinate` (III)

---

### 2.3 Novarin Iron Tarkhan & Mire Chieftain Gorgath (`2,-2` / `4,-1` Watchtower Boss)
* **Tactical Role**: Superheavy siege juggernaut that uses high frame weight (`m`) and Stability (`S`) to shrug off light fire and floor pilots with grounded knockdowns.
* **Exterior Armor (`Set 15: Novarin Iron Tarkhan` — `forge_blueprint`)**:
  * **Core Frame (`plating`)**: `Novarin Tarkhan Siege Barding` (`plating_novarin_tarkhan`, `3G`: `Hematite + Spinel + Carnelian` → **Tier 3 Triad: Crucible of Ichor**)
  * **Head Dome (`head`)**: `Novarin Tarkhan War-Mask` (`head_novarin_tarkhan`, `2G`: `Hematite + Carnelian` → **Tier 2 Pair: Siege Bastion**)
  * **Arm Aperture (`arms`)**: `Novarin Tarkhan Crusher Gauntlets` (`arms_novarin_tarkhan`, `2G`: `Hematite + Carnelian` → **Tier 2 Pair: Siege Bastion**)
* **Internal Chassis Sub-Systems (`Ichor` Family)**:
  * **Core Reactor (`reactor`)**: `RAD Battleheart Ether Reactor Mk.V` (`2G`: `2× Hematite`)
  * **Parallel `0G` Sub-Systems**: `CD Lodestone Accumulator Bank` (`reactorStorage`), `ARC High-Flux Busbar` (`reactorDischarge`), `Synthesized Hematite Impact Turbine` (`reactorLoader`)
  * **Optics & Sensors**: `BE Foresight Targeting Array` (`1G`: `Carnelian`), `NDS ArcPulse Sensor Grid` (`0G`), `NDS EchoStorm Threat Analyzer` (`0G`)
  * **Actuators & Legs**: `Synthesized Heavy Siege Pistons` (`0G`), `Synthesized Siege Load-Bearing Striders` (`0G`)
  * **Tactical Utility (`Action 6`)**: `RAD R463 Fathomless System` (`utility_siege_brace`)
* **Weapons & Modifications**:
  * **Main Hand (`slot1`)**: `B-55 Skjaldborg Axe` (*"the Siegebreaker"*, `Magitech`, `Impact`, `1S + 1G` — `DELIVERY`: `Shock-Absorbing Ash Haft` [`2G`: `2× Carnelian`], Factory Socket: `Carnelian`)
  * **Side Hand (`slot2`)**: `M-350 Mauler` (`Magitech`, `Blast`, `2S + 1G` — `CONTACT`: `Wide Scatter Diffuser` [`2G`: `2× Moonstone`], `REGULATION`: `Magnetic Recoil Stock` [`2G`: `2× Titanite`], Factory Socket: `Carnelian`)
  * **Aux Back (`slot3`)**: `LN-1200 Avalanche` (`Magitech`, `Blast`, `1S + 1G` — `REGULATION`: `Blast-Dampened Housing` [`1G`: `Titanite`], Factory Socket: `Carnelian`)
* **Socketed Feats & Active Stance (`Lv 14` · `14` Feats)**:
  * **Active Specialist Codex (`Rule P-11`)**: `S-17 Siege Battery Specialist` (*Bombardier Fire-Mission* — Tier III, `2G`, non-blocking `Action 4` *Bombardier Blast-Backstep*)
  * **System & Martial Nodes**: `0.2 Momentum Guard` (I), `0.9 Load Servo Reinforcement I` (I), `0.10 Load Servo Reinforcement II` (II), `0.15 Inertia Management` (III), `1.0 Suppression Chainfire` (I), `1.A1 Reactive Overload` (II), `1.A2 Overclock Guard` (III), `1.A3 Overclock Barrage` (IV), `1.B1 Suppression Link` (II), `1.B2 Attrition Guard` (III), `2.B1 Siege Stability` (II), `M-04 Main Weapon Twin-Link` (IV), `1.V2 Avalanche Surge` (Tier V Apex — `3G`)

---

## 3. Camelot Knights & Corrupted Grail Champions (High Layer 2 Armor)

Camelot's loyalist sentries and corrupted Grail Knights maximize **Layer 2 Armor (`DUR / RTG / THR`)**, physical shield walls, and `Mana`-aligned radiant counter-strikes.

### 3.1 Border Town Loyalist Sentry & Garrison Spear-Guard (`4,0` & `5,0`)
* **Tactical Role**: Disciplined formation defender guarding Camelot Border Town and the Cathedral Sanctum.
* **Exterior Armor (`Set 2: Dawnforge Guardian` — `starter_post_boss`)**:
  * **Core Frame (`plating`)**: `Dawnforge Guardian Frame Plating` (`coreplate_dawnforge_guardian`, `3G`: `Moonstone + Titanite + Demantoid` → **Tier 3 Triad: Sanctuary of Mana**)
  * **Head Dome (`head`)**: `Aegis Halo Command Dome` (`head_aegis_halo_dome`, `2G`: `Moonstone + Titanite` → **Tier 2 Pair: Aegis Lattice**)
  * **Arm Aperture (`arms`)**: `Solbright Cleaver Assemblies` (`arms_solbright_cleaver`, `2G`: `Moonstone + Titanite` → **Tier 2 Pair: Aegis Lattice**)
* **Internal Chassis Sub-Systems (`Mana` Family)**:
  * **Core Reactor (`reactor`)**: `TI Manaheart Reactor Mk.IV` (`2G`: `2× Titanite`)
  * **Parallel `0G` Sub-Systems**: `CD Lodestone Accumulator Bank` (`reactorStorage`), `TI Aegis Current Shunt` (`reactorDischarge`), `SANC Harmonic Guard Cycler` (`reactorLoader`)
  * **Optics & Sensors**: `Aegis Radiant Targeting Array` (`1G`: `Titanite`), `Solbright Flux Sensor Grid` (`0G`), `Aegis Lightveil Analyzer` (`0G`)
  * **Actuators & Legs**: `Aegis Radiant Coupler Actuators` (`0G`), `Dawnforge Stabilizer Striders` (`0G`)
  * **Tactical Utility (`Action 6`)**: `TI Lightwell Recovery System` (`utility_aegis_pulse`)
* **Weapons & Modifications**:
  * **Main Hand (`slot1`)**: `Camelot Short Spear` (`short_spear`, `Custom`, `Pierce`)
    * `CONTACT`: `Narrow Bodkin Point` (`1G`: `Spinel`)
    * `DELIVERY`: `Iron-Shod War Haft` (`2G`: `2× Titanite`)
    * `REGULATION`: `Bronze Sauroter Spike` (`1G`: `Titanite`)
  * **Side Hand (`slot2`)**: `Knightly Heater Shield` (`heater_shield`, `Custom`, `Impact`)
    * `CONTACT`: `Hardened Rim Band` (`1G`: `Titanite`)
    * `DELIVERY`: `Forearm Enarme Straps` (`1G`: `Carnelian`)
    * `REGULATION`: `Reactive Vent Lattice` (`2G`: `2× Hematite`)
  * **Aux Back (`slot3`)**: `Plumbata` (`Custom`, `Pierce` — `Armor-Piercing Sabot Pack` [`1G`: `Spinel`], `Quick-Draw Tension Latch` [`1G`: `Kyanite`], `Blast-Dampened Housing` [`1G`: `Titanite`])
* **Socketed Feats & Active Stance (`Lv 9` · `9` Feats)**:
  * **Active Specialist Codex (`Rule P-11`)**: `S-05 Spear & Shield Specialist` (*Hoplite Othismos* — Tier II, `1G`)
  * **System & Martial Nodes**: `0.2 Momentum Guard` (I), `0.5 Off-Hand Deflection` (II), `2.0 Stabilizer Pulse` (I), `2.A1 Radiant Ward Flare` (II), `2.B1 Siege Stability` (II), `2.B2 Anchored Action` (III), `M-01 Shield Charge` (I), `M-02 Guarded Fire` (II)

---

### 3.2 Corrupted Bog Grail Knights (`Sir Percival` `-1,-2`, `Sir Tristan` `1,2`, `Sir Bors` `2,-2`)
* **Tactical Role**: Reliquary mini-dungeon bosses guarding the three offerings on *Bedivere's Numbered List* and the *Grail Fragments*.
* **Exterior Armor (`Set 12: Camelot Knight Errant` — `forge_blueprint`)**:
  * **Core Frame (`plating`)**: `Camelot Knight Frame Plating` (`plating_camelot_knight`, `3G`: `Moonstone + Titanite + Demantoid` → **Tier 3 Triad: Sanctuary of Mana**)
  * **Head Dome (`head`)**: `Camelot Knight Greathelm` (`head_camelot_knight`, `3G`: `Moonstone + Titanite + Demantoid` → **Tier 3 Triad: Sanctuary of Mana**)
  * **Arm Aperture (`arms`)**: `Camelot Knight Gauntlets` (`arms_camelot_knight`, `3G`: `Moonstone + Titanite + Spinel`)
* **Internal Chassis Sub-Systems (`Mana` Family)**:
  * **Core Reactor (`reactor`)**: `TI Manaheart Reactor Mk.IV` (`2G`: `Titanite`, `Moonstone`)
  * **Parallel `0G` Sub-Systems**: `Synthesized Moonstone Buffer Tank` (`reactorStorage`), `TI Aegis Current Shunt` (`reactorDischarge`), `SANC Harmonic Guard Cycler` (`reactorLoader`)
  * **Optics & Sensors**: `Aegis Radiant Targeting Array` (`1G`: `Titanite`), `Solbright Flux Sensor Grid` (`0G`), `Synthesized Aegis Gyro-Scanner` (`0G`)
  * **Actuators & Legs**: `Aegis Radiant Coupler Actuators` (`0G`), `Dawnforge Stabilizer Striders` (`0G`)
  * **Tactical Utility (`Action 6`)**: `TI Lightwell Recovery System` (`utility_aegis_pulse`)
* **Weapons & Modifications (Archetype Variants)**:
  * **Sir Percival (`-1,-2` Sunken Reliquary — Phalanx Guardian)**: `HL-310 Sarissa Pike` (`Magitech`, `Pierce`, `1S + 1G` — `DELIVERY`: `Boar-Stop Crossbar` [`3G`: `3× Titanite`], Factory Socket: `Titanite`) + `TI-400 Aegis Scutum` (`Magitech`, `Impact`, `1S + 1G` — `REGULATION`: `Reactive Vent Lattice` [`2G`: `2× Hematite`], Factory Socket: `Moonstone`) + `TI-350 Radiant Corona` (`slot3`, `0S + 1G`: `Moonstone`).
  * **Sir Tristan (`1,2` Drowned Chapel — Dawnblade Duelist)**: `HL-110 Dawnblade` (`Magitech`, `Beam`, `2S + 1G` — `DELIVERY`: `Conduit-Vented Crossguard` [`3G`: `2× Titanite`, `Hematite`], `REGULATION`: `Thermal-Vented Tang` [`2G`: `2× Hematite`], Factory Socket: `Moonstone`) + `TI-110 Aegis Buckler` (`Magitech`, `Impact`, `1S + 1G` — `DELIVERY`: `Pivot Center-Grip Boss` [`2G`: `2× Demantoid`], Factory Socket: `Titanite`).
  * **Sir Bors (`2,-2` Sunken Watchtower — Siege Bulwark)**: `Bastard Sword` (`Custom`, `Pierce` — `Reinforced Bodkin Tip` + `Flanged Parrying Lugs` + `Wheel Counterweight Pommel`) + `Aegis Pavise Tower Shield` (`tower_shield`, `Custom`, `Impact` — `Hardened Rim Band` + `Forearm Enarme Straps` + `Reactive Vent Lattice`) + `CL-150 Ward Mote` (`slot3`, `0S + 1G`: `Moonstone`).
* **Socketed Feats & Active Stance (`Lv 13` · `13` Feats)**:
  * **Active Specialist Codex (`Rule P-11`)**: `S-04 Knightly Bastard Specialist` (*Fiore Posta di Donna* — Tier II, `1G`) *or* `S-12 Cataphract & Phalanx Specialist` (*Contus & Sarissa* — Tier III, `2G`, for Sir Percival)
  * **System & Martial Nodes**: `0.2 Momentum Guard` (I), `0.5 Off-Hand Deflection` (II), `0.6 Attrition Riposte` (II), `2.0 Stabilizer Pulse` (I), `2.A1 Radiant Ward Flare` (II), `2.A2 Protector's Aura` (III), `2.B1 Siege Stability` (II), `2.B2 Anchored Action` (III), `2.B3 Unyielding Bulwark` (IV), `M-01 Shield Charge` (I), `M-06 Radiant Cleave` (III), `M-12 Half-Sword Leverage` (II)

---

### 3.3 Inner Citadel Champions (`Sir Lancelot`, `Sir Galahad`) & `King Arthur` (`9,0`–`10,0`)
* **Tactical Role**: End-of-Belldor sovereign bosses combining maximum Layer 2 Armor plating with unbreakable guard postures and radiant wave finishers.
* **Exterior Armor (`Set 12: Camelot Knight Errant` + `Set 1: Fire & Ice Fortress` Heavy Plate)**:
  * **Core Frame (`plating`)**: `Camelot Knight Frame Plating` (`3G`: `Moonstone + Titanite + Demantoid` → **Sanctuary of Mana**)
  * **Head Dome (`head`)**: `Camelot Knight Greathelm` (`3G`: `Moonstone + Titanite + Demantoid` → **Sanctuary of Mana**)
  * **Arm Aperture (`arms`)**: `Camelot Knight Gauntlets` (`3G`: `Moonstone + Titanite + Spinel`)
* **Internal Chassis Sub-Systems (`Mana` Family)**:
  * **Core Reactor (`reactor`)**: `Synthesized Harmonic Mana Condenser` (`1G`: `Moonstone`) or `TI Manaheart Reactor Mk.IV` (`2G`: `2× Titanite`)
  * **Parallel `0G` Sub-Systems**: `Synthesized Moonstone Buffer Tank` (`reactorStorage`), `TI Aegis Current Shunt` (`reactorDischarge`), `SANC Harmonic Guard Cycler` (`reactorLoader`)
  * **Tactical Utility (`Action 6`)**: `SANC Radiant Ward Projector` (`utility_sanctum_font`)
* **Weapons & Legendary Relics**:
  * **Main Hand (`slot1`)**: `Excalibur, Sheathed in Avalon` (`leg_excalibur` + `scabbard_of_avalon`, `Legendary`, `Pierce` — `BYPASS_LAYER1_SHIELDS` + `PREVENT_LETHAL_DOT`) *or* `HL-220 Lightburst Lance` (`Magitech`, `Beam`, `0S + 1G`: `Moonstone`)
  * **Side Hand (`slot2`)**: `Aegis Pavise Tower Shield` (`tower_shield`, `Custom`, `Impact` — `Hardened Rim Band` + `Spiked Impact Boss` + `Reactive Vent Lattice`)
  * **Aux Back (`slot3`)**: `TI-350 Radiant Corona` (`Magitech`, `0S + 1G`: `Moonstone`)
* **Socketed Feats & Active Stance (`Lv 18` · `18` Feats)**:
  * **Active Specialist Codex (`Rule P-11`)**: `S-04 Knightly Bastard Specialist` (*Fiore Posta di Donna* — Tier II, `1G`)
  * **System & Martial Nodes**: `0.2 Momentum Guard` (I), `0.5 Off-Hand Deflection` (II), `0.6 Attrition Riposte` (II), `0.9 Load Servo Reinforcement I` (I), `0.15 Inertia Management` (III), `2.0 Stabilizer Pulse` (I), `2.A1 Radiant Ward Flare` (II), `2.A2 Protector's Aura` (III), `2.A3 Overclocked Ward` (IV), `2.B1 Siege Stability` (II), `2.B2 Anchored Action` (III), `2.B3 Unyielding Bulwark` (IV), `2.X2 Siege Ward Dome` (IV), `M-01 Shield Charge` (I), `M-06 Radiant Cleave` (III), `M-07 Cleave Counter` (III), `2.V2 Radiant Convergence` (Tier V Apex — `3G`)

---

## 4. Æther & Bog Creatures (High Layer 1 Shields)

Æther and Bog entities rely on regenerated **Layer 1 Shields** (`Class I` Basic Field boosted by `Ether` harmonies plus `Class II` Auxiliary Energy Projectors in `slot3`), optical stealth, and `Pulse` / `Wave` / `Beam` attacks.

### 4.1 Submerged Bog Wurm & Reliquary Wurm (`-1,-2` & `2,2` Cathedral Courtyard)
* **Tactical Role**: Ambush predator lurking beneath corrosive bog water (`~`), surfacing with high Layer 1 Shield absorption and rapid `Pulse`/`Wave` bursts.
* **Exterior Armor (`Set 3: Shadowcraft Recon` — `starter_post_boss`)**:
  * **Core Frame (`plating`)**: `Shadowcraft Recon Frame Plating` (`coreplate_shadowcraft_recon`, `3G`: `Rubellite + Kyanite + Charoite` → **Tier 3 Triad: Astral Ether Lattice**)
  * **Head Dome (`head`)**: `VX Veilsight Command Helm` (`head_vx_veilsight_helm`, `2G`: `Rubellite + Charoite` → **Tier 2 Pair: Veil Specter**)
  * **Arm Aperture (`arms`)**: `Shadowcraft Silencer Gauntlets` (`arms_shadowcraft_silencer`, `2G`: `Rubellite + Charoite` → **Tier 2 Pair: Veil Specter**)
* **Internal Chassis Sub-Systems (`Ether` Family)**:
  * **Core Reactor (`reactor`)**: `VX Phantom Core Mk.III` (`2G`: `2× Rubellite`)
  * **Parallel `0G` Sub-Systems**: `Synthesized Kyanite Condenser Stack` (`reactorStorage`), `Synthesized Rubellite Surge Rail` (`reactorDischarge`), `VX Phase-Slip Induction Siphon` (`reactorLoader`)
  * **Optics & Sensors**: `Veilsight Targeting Suite` (`1G`: `Charoite`), `VX Phantom Network Sensor` (`0G`), `VX Echo-Null Scanner` (`0G`)
  * **Actuators & Legs**: `VX Whisperblade Micro-Gyros` (`0G`), `Synthesized Phantom Featherstep Striders` (`0G`)
  * **Tactical Utility (`Action 6`)**: `VX Smoke Dispersal System` (`utility_phantom_shroud`)
* **Weapons & Modifications**:
  * **Main Hand (`slot1`)**: `Arc Caster` (`Custom`, `Pulse`)
    * `CONTACT`: `Concussive Pulse Chamber-Barrel` (`1G`: `Moonstone`)
    * `DELIVERY`: `Cyclic Capacitor Chamber` (`1G`: `Spinel`)
    * `REGULATION`: `Finned Heat-Sink Shroud` (`1G`: `Hematite`)
  * **Side Hand (`slot2`)**: `ARC Conductor` (`Magitech`, `Pulse`, `2S + 1G` — `CONTACT`: `Wide Scatter Diffuser` [`2G`: `2× Moonstone`], `DELIVERY`: `Overclocked Induction Coil` [`2G`: `2× Rubellite`], Factory Socket: `Moonstone`)
  * **Aux Back (`slot3`)**: `VX-10 Eclipse Disc` (`Magitech`, `0S + 1G` — Factory Socket: `Moonstone`)
* **Socketed Feats & Active Stance (`Lv 10` · `10` Feats)**:
  * **Active Specialist Codex (`Rule P-11`)**: `S-18 Scepter & Spellblade Specialist` (*Hierophant & Conduit* — Tier II, `1G`)
  * **System & Martial Nodes**: `0.4 Shadow Step` (I), `0.7 Harmonic Extension` (I), `0.8 Shared Resonance` (II), `4.0 Surgical Precision` (I), `4.A1 Veil of Mercy` (II), `4.A2 Healing Shadow` (III), `4.X2 Phase Shot` (III), `4.X3 Void Strike` (IV), `M-03 Sidearm Twin-Link` (II)

---

### 4.2 The Questing Beast (`8,1` Caer-Usk — Chapel Perilous)
* **Tactical Role**: Hyper-mobile astral hound accompanied by Sir Pellinore, cycling phase-dashes, optical cloaks, and wave bursts.
* **Exterior Armor (`Set 3: Shadowcraft Recon` + `Set 5: Sanctum Support` Hybrid)**:
  * **Core Frame (`plating`)**: `Shadowcraft Recon Frame Plating` (`coreplate_shadowcraft_recon`, `3G`: `Rubellite + Kyanite + Charoite` → **Tier 3 Triad: Astral Ether Lattice**)
  * **Head Dome (`head`)**: `SANC Providence Command Helm` (`head_sanc_providence_helm`, `2G`: `Moonstone + Demantoid` → **Tier 2 Pair: Sanctum Choir**)
  * **Arm Aperture (`arms`)**: `Shadowcraft Silencer Gauntlets` (`arms_shadowcraft_silencer`, `2G`: `Rubellite + Charoite` → **Tier 2 Pair: Veil Specter**)
* **Internal Chassis Sub-Systems (`Ether` Family)**:
  * **Core Reactor (`reactor`)**: `Synthesized Ether Phase-Well Core` (`1G`: `Rubellite`)
  * **Parallel `0G` Sub-Systems**: `Synthesized Kyanite Condenser Stack` (`reactorStorage`), `PNSY Overcurrent Surge Relay` (`reactorDischarge`), `VX Phase-Slip Induction Siphon` (`reactorLoader`)
  * **Optics & Sensors**: `Synthesized Phantom Nightglass` (`1G`: `Charoite`), `VX Phantom Network Sensor` (`0G`), `VX Echo-Null Scanner` (`0G`)
  * **Actuators & Legs**: `VX Whisperblade Micro-Gyros` (`0G`), `Shadowcraft Ghost Striders` (`0G`)
  * **Tactical Utility (`Action 6`)**: `VX Smoke Dispersal System` (`utility_phantom_shroud`)
* **Weapons & Modifications**:
  * **Main Hand (`slot1`)**: `WZ-310 Æther Spatha` (`Magitech`, `Beam`, `2S + 1G` — `DELIVERY`: `Conduit-Vented Crossguard` [`3G`: `2× Moonstone`, `Rubellite`], `REGULATION`: `Thermal-Vented Tang` [`2G`: `2× Hematite`], Factory Socket: `Rubellite`)
  * **Side Hand (`slot2`)**: `Wave Caster` (`Custom`, `Wave` — `Wide Scatter Diffuser` [`2G`: `2× Moonstone`], `Overclocked Induction Coil` [`2G`: `2× Rubellite`], `Finned Heat-Sink Shroud` [`1G`: `Hematite`])
  * **Aux Back (`slot3`)**: `Mote` (`Custom`, `0` Weapon Skills — `Collimated Focusing Lens` [`1G`: `Moonstone`], `Quick-Snap Recovery Capacitor` [`2G`: `2× Demantoid`], `Thermal-Siphon Induction Coil` [`3G`: `3× Hematite`])
* **Socketed Feats & Active Stance (`Lv 14` · `14` Feats)**:
  * **Active Specialist Codex (`Rule P-11`)**: `S-18 Scepter & Spellblade Specialist` (*Hierophant & Conduit* — Tier II, `1G`)
  * **System & Martial Nodes**: `0.1 Dynamic Engagement` (I), `0.4 Shadow Step` (I), `0.8 Shared Resonance` (II), `4.0 Surgical Precision` (I), `4.A1 Veil of Mercy` (II), `4.A2 Healing Shadow` (III), `4.A3 Shadow Siphon` (IV), `4.B1 Backstab Mastery` (II), `4.X1 Shadow Sanctuary` (III), `4.X2 Phase Shot` (III), `4.X3 Void Strike` (IV), `M-14 Quantum Assassin` (Tier V Apex — `3G`), `4.V1 Angel of Death` (Tier V Apex — `3G`)

---

### 4.3 The Lady of the Lake (`2,1` Sunken Avalon Sanctum Secret Boss)
* **Tactical Role**: Secret end-game Æther boss awakened at the Sunken Avalon Pedestal (`^`); projects an immense **Layer 1 Energy Shield Pool**, refracted horizon beams, and harmonic ward regeneration.
* **Exterior Armor (`Set 4: Arcanum Heavy Projector` — `starter_post_boss`)**:
  * **Core Frame (`plating`)**: `Arcanum Heavy Projector Frame Plating` (`coreplate_arcanum_projector`, `3G`: `Rubellite + Kyanite + Charoite` → **Tier 3 Triad: Astral Ether Lattice**)
  * **Head Dome (`head`)**: `ARC Omniscient Command Dome` (`head_arc_omniscient_dome`, `2G`: `Rubellite + Kyanite` → **Tier 2 Pair: Prism Conduit**)
  * **Arm Aperture (`arms`)**: `Arcanum Channeler Assemblies` (`arms_arcanum_channeler`, `2G`: `Rubellite + Kyanite` → **Tier 2 Pair: Prism Conduit**)
* **Internal Chassis Sub-Systems (`Ether` Family)**:
  * **Core Reactor (`reactor`)**: `ARC Infinite Well Reactor Mk.VI` (`2G`: `2× Rubellite`)
  * **Parallel `0G` Sub-Systems**: `ARC Deep-Well Æther Reservoir` (`reactorStorage`), `ARC High-Flux Busbar` (`reactorDischarge`), `SANC Harmonic Guard Cycler` (`reactorLoader`)
  * **Optics & Sensors**: `Synthesized Arclight Pinpoint Lens` (`1G`: `Kyanite`), `ARC Manaflow Analyzer` (`0G`), `ARC Convergence Predictor` (`0G`)
  * **Actuators & Legs**: `ARC Prism Refractor Servos` (`0G`), `Arcanum Anchor Striders` (`0G`)
  * **Tactical Utility (`Action 6`)**: `ARC Rift Anchor` (`utility_arclight_capacitor`)
* **Weapons & Modifications**:
  * **Main Hand (`slot1`)**: `WZ-200 Manacore Staff` (`Magitech`, `Spetum`, `Wave`, `1S + 1G` — `DELIVERY`: `Telescoping Spring Haft` [`1G`: `Kyanite`], Factory Socket: `Moonstone`)
  * **Side Hand (`slot2`)**: `CL-500 Absolution` (*"Grace Edge"*, `Magitech`, `Wave Caster`, `1S + 1G` — `REGULATION`: `Finned Heat-Sink Shroud` [`1G`: `Hematite`], Factory Socket: `Moonstone`)
  * **Aux Back (`slot3`)**: `Rhom` (`Custom`, `0` Weapon Skills — `Harmonic Prism Diffuser` [`2G`: `2× Kyanite`], `Quick-Snap Recovery Capacitor` [`2G`: `2× Demantoid`], `Thermal-Siphon Induction Coil` [`3G`: `3× Hematite`])
* **Socketed Feats & Active Stance (`Lv 20` · `20` Feats)**:
  * **Active Specialist Codex (`Rule P-11`)**: `S-16 Archmage Staff Specialist` (*Astral Fulcrum* — Tier III, `2G`, non-blocking `Action 4` *Astral Repulsion Pulse*)
  * **System & Martial Nodes**: `0.3 Radiant Dash` (I), `0.7 Harmonic Extension` (I), `0.8 Shared Resonance` (II), `0.12 Thermal Baffle Tuning` (II), `0.13 Sweetspot Rangefinder` (II), `3.0 Radiant Overflow` (I), `3.A1 Reactive Triage Pulse` (II), `3.X1 Empowered Ward` (III), `5.0 Anchored Focus` (I), `5.A1 Sustained Channeling` (II), `5.A2 Overcharge Capacitor` (III), `5.A3 Arcane Penetration` (IV), `5.B1 Telemetry Lock Strike` (II), `5.B2 Focus Volley` (III), `5.B3 Zero-Heat Salvo` (IV), `5.X1 Font of Power` (III), `5.X2 Prism Refraction Volley` (IV), `M-15 Cantabrian Glide Draw` (II), `5.V1 Arcane Annihilation` (Tier V Apex — `3G`)