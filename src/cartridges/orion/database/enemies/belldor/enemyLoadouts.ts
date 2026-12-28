/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DamageType, EnemyEntity, EnemyEquipmentLoadout, OrionState } from '../../../types';
import { getWeaponDefinition, isPhysicalShieldEquipment } from '../../equipment/weapons';
import { findHardwareItemByNameOrId } from '../../equipment/chassis_hardware';
import { BESPOKE_WEAPON_COMPONENT_BY_ID } from '../../progression/weaponComponentCatalog';
import { buildEnemyClassIIShieldConfig } from '../../../systems/combat/energyShieldLogic';

/**
 * Canonical Equipment, Weapon Component, Hardware, Gemstone, and Active Feat Loadouts
 * for all Belldor Enemy Archetypes, Named Grail Knights, Relic Guardians, and Regional Bosses.
 *
 * Architectural Law ("What You Fight Is What You Drop"):
 * 1. Every Belldor enemy's active combat stats, weapon moveset behavior, Layer 1/2/3 defenses,
 *    and active feat modifiers derive directly from their `EnemyEquipmentLoadout`.
 * 2. When defeated, `resolveContextualEquipmentDrop` and `resolveContextualGemPool` roll directly
 *    from the defeated enemy's equipped loadout items and socketed gemstones.
 */
export const BELLDOR_ENEMY_EQUIPMENT_LOADOUTS: Record<string, EnemyEquipmentLoadout> = {
  // ─── 1. ÆTHER & BOG CREATURES (HIGH LAYER 1 SHIELDS · ETHER FAMILY) ─────────
  bog_crawler: {
    mainWeaponId: 's2_turbine_khopesh',
    sideWeaponId: 's4_whisper_wakizashi',
    auxWeaponId: 'n20_rotary_bandolier',
    variantWeaponIds: [
      'curved_03_khopesh',
      'curved_01_wakizashi',
      's3_viper_partisan',
      'arc_conductor',
      'n12_plumbata_pod',
    ],
    hardwareIds: [
      'sensory_a_mat_copper_capacitor',
      'sensory_b_inertial_gyro_telemetry',
      'optics_mat_quartz_vent_lens',
      'actuators_mat_torsion_counterweight',
      'legs_mat_baffled_radiator_strut',
    ],
    installedComponentIds: [
      'wmod_curved_serrated_sawback',
      'wmod_curved_canted_duelling_hilt',
      'wmod_carrier_rotary_indexing_feed',
    ],
    socketedGemIds: ['hematite', 'spinel', 'charoite'],
    activeFeatIds: [
      'dynamic_engagement',
      'deft_advance',
      'tree1_light_frame',
      'tree1_light_weapons',
      'md_3_3_guard_hook_drawn_edge',
    ],
    activeCodexId: 'daisho_specialist',
    doctrineTitle: 'Mire Ambush Skirmisher (S-09 Daisho / Hook-Lunge)',
    dropBaseChance: 0.22,
  },

  bog_wurm: {
    mainWeaponId: 'caster_03_arc',
    sideWeaponId: 'arc_conductor',
    auxWeaponId: 'vx10_eclipse_disc',
    variantWeaponIds: [
      'ls900_swordspear',
      'wz450_sparkstrike',
      'wz310_aether_spatha',
    ],
    hardwareIds: [
      'coreplate_shadowcraft_recon',
      'head_vx_veilsight_helm',
      'arms_shadowcraft_silencer',
      'reactor_vx_phantom_mk3',
      'rstore_crafted_kyanite_stack',
      'rdisch_crafted_rubellite_rail',
      'rload_vx_phase_siphon',
      'optics_veilsight',
      'sensory_a_vx_phantom_net',
      'sensory_b_vx_echonull',
      'arms_vx_whisperblade_gauntlets',
      'legs_crafted_charoite_featherstep',
    ],
    installedComponentIds: [
      'wmod_caster_concussive_pulse_barrel',
      'wmod_caster_cyclic_capacitor',
      'wmod_caster_finned_heatsink',
      'wmod_caster_wide_scatter_diffuser',
      'wmod_caster_overclocked_coil',
    ],
    socketedGemIds: ['rubellite', 'kyanite', 'charoite', 'moonstone'],
    activeFeatIds: [
      'shadow_step',
      'deft_advance',
      'backstep',
      'surgical_precision',
      'phantom_strike',
      'healing_shadow',
      'phase_beam',
      'void_strike',
      'sidearm_twin_link',
    ],
    activeCodexId: 'scepter_orb_specialist',
    doctrineTitle: 'Submerged Bog Wurm (Ether L1 · Set 3 Shadowcraft Recon · S-18 Scepter & Spellblade)',
    dropBaseChance: 0.35,
  },

  bog_wurm_queen: {
    mainWeaponId: 'caster_03_arc',
    sideWeaponId: 'arc_conductor',
    auxWeaponId: 'vx10_eclipse_disc',
    variantWeaponIds: ['ls900_swordspear', 'wz450_sparkstrike', 'wz310_aether_spatha'],
    hardwareIds: [
      'coreplate_shadowcraft_recon',
      'head_vx_veilsight_helm',
      'arms_shadowcraft_silencer',
      'reactor_vx_phantom_mk3',
      'rstore_crafted_kyanite_stack',
      'rdisch_crafted_rubellite_rail',
      'rload_vx_phase_siphon',
      'optics_veilsight',
      'sensory_a_vx_phantom_net',
      'sensory_b_vx_echonull',
      'arms_vx_whisperblade_gauntlets',
      'legs_crafted_charoite_featherstep',
    ],
    installedComponentIds: [
      'wmod_caster_concussive_pulse_barrel',
      'wmod_caster_cyclic_capacitor',
      'wmod_caster_finned_heatsink',
      'wmod_caster_wide_scatter_diffuser',
      'wmod_caster_overclocked_coil',
    ],
    socketedGemIds: ['rubellite', 'kyanite', 'charoite', 'moonstone'],
    activeFeatIds: [
      'shadow_step',
      'deft_advance',
      'backstep',
      'surgical_precision',
      'phantom_strike',
      'healing_shadow',
      'phase_beam',
      'void_strike',
      'sidearm_twin_link',
      'empowered_ward',
    ],
    activeCodexId: 'scepter_orb_specialist',
    doctrineTitle: 'Bog Wurm Queen — Reliquary Brood-Matriarch (Ether L1 · Set 3 Shadowcraft Recon · S-18 Scepter & Spellblade)',
    dropBaseChance: 0.9,
  },

  bog_wurm_hivelord: {
    mainWeaponId: 'wz800_arclight_cannon',
    sideWeaponId: 'wz650_prism_lance',
    auxWeaponId: 'vx10_eclipse_disc',
    variantWeaponIds: ['caster_03_arc', 'ls900_swordspear', 'wz450_sparkstrike'],
    hardwareIds: [
      'coreplate_arcanum_projector',
      'head_arc_omniscient_dome',
      'arms_arcanum_channeler',
      'reactor_arc_infinite_well_mk6',
      'rstore_arc_well_reservoir',
      'rdisch_arc_flux_busbar',
      'rload_vx_phase_siphon',
      'optics_crafted_kyanite_pinpoint',
      'sensory_a_arc_manaflow',
      'sensory_b_arc_convergence',
      'arms_arc_prism_refractors',
      'legs_arcanum_anchor',
    ],
    installedComponentIds: [
      'wmod_caster_concussive_pulse_barrel',
      'wmod_caster_cyclic_capacitor',
      'wmod_caster_finned_heatsink',
      'wmod_caster_wide_scatter_diffuser',
      'wmod_caster_overclocked_coil',
    ],
    socketedGemIds: ['rubellite', 'kyanite', 'charoite', 'moonstone', 'demantoid'],
    activeFeatIds: [
      'shadow_step',
      'deft_advance',
      'surgical_precision',
      'phantom_strike',
      'phase_beam',
      'void_strike',
      'empowered_ward',
      'unyielding_bulwark',
      'arcane_mastery',
      'spectral_volley',
    ],
    activeCodexId: 'scepter_orb_specialist',
    doctrineTitle: 'Bog Wurm Hivelord — Deep Hive Apex (Ether L1 · Set 4 Arcanum Heavy Projector · S-18 Scepter & Spellblade)',
    dropBaseChance: 1.0,
  },

  // ─── 2. NOVARIN ORC WARBANDS (HIGH LAYER 3 FRAME HP · ICHOR FAMILY) ─────────
  orc_scout: {
    mainWeaponId: 'curved_06_kilij',
    sideWeaponId: 'm300_cantabrian_recurve',
    auxWeaponId: 'carrier_03_yebira',
    variantWeaponIds: ['sv12_viper', 'vx15_ghost_yebira'],
    hardwareIds: [
      'plating_novarin_outrider',
      'head_novarin_outrider',
      'arms_novarin_outrider',
      'reactor_pnsy_turbine_mk4',
      'rstore_vx_micro_cell',
      'rdisch_pnsy_overcurrent_relay',
      'rload_crafted_spinel_flywheel',
      'optics_embersight',
      'sensory_a_federated_t7',
      'sensory_b_federated_echopulse',
      'actuators_crafted_spinel_overdrive',
      'legs_bwi_gatecrasher',
    ],
    installedComponentIds: [
      'wmod_curved_broadened_belly',
      'wmod_curved_canted_duelling_hilt',
      'wmod_curved_resonance_core',
      'wmod_bow_sinew_cord',
      'wmod_bow_weighted_riser',
      'wmod_carrier_dual_feed_hopper',
      'wmod_carrier_rotary_indexing_feed',
      'wmod_carrier_counter_balanced_frame',
    ],
    socketedGemIds: ['hematite', 'spinel', 'carnelian', 'charoite'],
    activeFeatIds: [
      'dynamic_engagement',
      'momentum_guard',
      'suppression_chainfire',
      'suppression_link',
      'md_5_1_sightline_nock',
      'md_5_2_cantabrian_glide',
      'md_5_3_heavy_draw_trajectory',
    ],
    activeCodexId: 'mounted_archer_specialist',
    blueprintDropId: 'bp_armor_novarin_outrider',
    doctrineTitle: 'Novarin Orc Outrider & Bog Scout (Ichor L3 · Set 13 Steppe Outrider · S-14 Mounted Archer)',
    dropBaseChance: 0.28,
  },

  orc_warrior: {
    mainWeaponId: 'hafted_09_battle',
    sideWeaponId: 's2_turbine_khopesh',
    auxWeaponId: 'carrier_01_bandolier',
    variantWeaponIds: ['b25_brushcutter', 'n20_rotary_bandolier'],
    hardwareIds: [
      'plating_novarin_keshig',
      'head_novarin_keshig',
      'arms_novarin_keshig',
      'reactor_pnsy_turbine_mk4',
      'rstore_cd_lodestone_bank',
      'rdisch_pnsy_overcurrent_relay',
      'rload_rad_kinetic_dynamo',
      'optics_embersight',
      'sensory_a_nds_arcpulse',
      'sensory_b_federated_echopulse',
      'arms_cd_striker_vambraces',
      'legs_bwi_gatecrasher',
    ],
    installedComponentIds: [
      'wmod_hafted_flanged_crown',
      'wmod_hafted_steel_langets',
      'wmod_hafted_lead_ballast_cap',
      'wmod_curved_canted_duelling_hilt',
      'wmod_curved_heavy_guard_disc',
      'wmod_carrier_concussive_shock_charge',
      'wmod_carrier_quick_draw_latch',
      'wmod_carrier_blast_dampened_housing',
    ],
    socketedGemIds: ['hematite', 'spinel', 'carnelian'],
    activeFeatIds: [
      'dynamic_engagement',
      'momentum_guard',
      'md_3_1_edge_alignment',
      'suppression_chainfire',
      'reactive_overload',
      'suppression_link',
      'sidearm_twin_link',
      'md_3_2_pommel_hook_arc',
      'md_3_3_guard_hook_drawn_edge',
    ],
    activeCodexId: 'viking_raider_specialist',
    blueprintDropId: 'bp_armor_novarin_keshig',
    doctrineTitle: 'Novarin Keshig War-Chief (Ichor L3 · Set 14 Royal Keshig · S-07 Viking Raider)',
    dropBaseChance: 0.34,
  },

  // Special Loadout Override for Mire Chieftain Gorgath (`2,-2` Relic Guardian III)
  bog_relic_boss_3: {
    mainWeaponId: 'b55_skjaldborg_axe',
    sideWeaponId: 'm350_mauler',
    auxWeaponId: 'ln1200_avalanche',
    variantWeaponIds: ['b80_doppelsoldner_greatsword', 'lg950_tomahawk'],
    hardwareIds: [
      'plating_novarin_tarkhan',
      'head_novarin_tarkhan',
      'arms_novarin_tarkhan',
      'reactor_rad_battleheart_mk5',
      'rstore_cd_lodestone_bank',
      'rdisch_arc_flux_busbar',
      'rload_crafted_hematite_turbine',
      'optics_be_foresight',
      'sensory_a_nds_arcpulse',
      'sensory_b_nds_echostorm',
      'actuators_crafted_carnelian_piston',
      'legs_crafted_carnelian_outriggers',
    ],
    installedComponentIds: [
      'wmod_hafted_ash_haft',
      'wmod_caster_wide_scatter_diffuser',
      'wmod_caster_magnetic_recoil_stock',
      'wmod_carrier_blast_dampened_housing',
    ],
    socketedGemIds: ['hematite', 'spinel', 'carnelian', 'titanite'],
    activeFeatIds: [
      'momentum_guard',
      'wake_stabilizer',
      'wake_modulator',
      'suppression_chainfire',
      'reactive_overload',
      'overclock_guard',
      'overclock_barrage',
      'suppression_link',
      'attrition_guard',
      'siege_ward',
      'main_weapon_twin_link',
      'avalanche_surge',
    ],
    activeCodexId: 'artillery_battery_specialist',
    blueprintDropId: 'bp_armor_novarin_tarkhan',
    doctrineTitle: 'Novarin Iron Tarkhan & Mire Chieftain Gorgath (Ichor L3 · Set 15 Iron Tarkhan · S-17 Siege Battery)',
    dropBaseChance: 1.0,
  },

  // ─── 3. CAMELOT KNIGHTS & CORRUPTED GRAIL CHAMPIONS (HIGH LAYER 2 ARMOR · MANA FAMILY) ───
  // 3A. Percival-Line Phalanx Knight (24x24 · Customizable variants of Sir Percival's Magitech kit)
  camelot_knight: {
    mainWeaponId: 'spear_07_pike',
    sideWeaponId: 'shield_05_scutum',
    auxWeaponId: 'shield_06_corona',
    variantWeaponIds: ['spear_09_lance', 'shield_02_heater', 'spear_01_short'],
    hardwareIds: [
      'coreplate_dawnforge_guardian',
      'head_aegis_halo_dome',
      'arms_solbright_cleaver',
      'reactor_ti_manaheart_mk4',
      'rstore_cd_lodestone_bank',
      'rdisch_ti_aegis_shunt',
      'rload_sanc_harmonic_cycler',
      'optics_aegis_radiant',
      'sensory_a_solbright_flux',
      'sensory_b_aegis_lightveil',
      'arms_aegis_radiant_vambraces',
      'legs_dawnforge_stabilizer',
    ],
    installedComponentIds: [
      'wmod_spear_boar_stop_crossbar',
      'wmod_spear_iron_shod_haft',
      'wmod_spear_bronze_sauroter',
      'wmod_shield_hardened_rim',
      'wmod_shield_forearm_straps',
      'wmod_shield_reactive_vent_lattice',
    ],
    socketedGemIds: ['moonstone', 'titanite', 'demantoid'],
    activeFeatIds: [
      'momentum_guard',
      'md_1_1_vanguard_guard',
      'stabilizer_pulse',
      'radiant_ward_flare',
      'siege_ward',
      'unyielding_bulwark',
      'md_1_2_shield_bash',
      'md_4_3_shield_wall_sync',
      'md_2_2_half_shaft_anchor',
    ],
    activeCodexId: 'cataphract_specialist',
    doctrineTitle:
      'Camelot Phalanx Knight — Percival Line (24x24 · Custom Pike, Scutum & Corona · S-12 Cataphract & Phalanx)',
    dropBaseChance: 0.38,
  },

  // 3B. Tristan-Line Duelist Knight (24x24 · Customizable variants of Sir Tristan's Magitech kit)
  camelot_duelist_knight: {
    mainWeaponId: 'straight_05_bastard',
    sideWeaponId: 'shield_01_buckler',
    auxWeaponId: null,
    variantWeaponIds: ['straight_04_arming', 'straight_02_spatha', 'shield_01_buckler'],
    hardwareIds: [
      'coreplate_dawnforge_guardian',
      'head_aegis_halo_dome',
      'arms_solbright_cleaver',
      'reactor_ti_manaheart_mk4',
      'rstore_cd_lodestone_bank',
      'rdisch_ti_aegis_shunt',
      'rload_sanc_harmonic_cycler',
      'optics_aegis_radiant',
      'sensory_a_solbright_flux',
      'sensory_b_aegis_lightveil',
      'arms_aegis_radiant_vambraces',
      'legs_dawnforge_stabilizer',
    ],
    installedComponentIds: [
      'wmod_straight_conduit_crossguard',
      'wmod_straight_thermal_tang',
      'wmod_shield_pivot_grip_boss',
    ],
    socketedGemIds: ['moonstone', 'titanite', 'demantoid'],
    activeFeatIds: [
      'momentum_guard',
      'md_4_2_sidearm_twin_link',
      'stabilizer_pulse',
      'radiant_ward_flare',
      'empowered_ward',
      'md_1_2_shield_bash',
      'md_6_3a_radiant_cleave',
      'md_2_3_versatile_grip',
    ],
    activeCodexId: 'knightly_bastard_specialist',
    doctrineTitle:
      'Camelot Duelist Knight — Tristan Line (24x24 · Custom Bastard Sword & Buckler · S-04 Knightly Bastard)',
    dropBaseChance: 0.38,
  },

  // 3C. Bors-Line Siege Knight (24x24 · Customizable variants of Sir Bors's Magitech kit)
  camelot_siege_knight: {
    mainWeaponId: 'straight_05_bastard',
    sideWeaponId: 'shield_03_tower',
    auxWeaponId: 'shield_07_mote',
    variantWeaponIds: ['straight_07_zweihander', 'shield_03_tower', 'shield_07_mote'],
    hardwareIds: [
      'coreplate_dawnforge_guardian',
      'head_aegis_halo_dome',
      'arms_solbright_cleaver',
      'reactor_ti_manaheart_mk4',
      'rstore_cd_lodestone_bank',
      'rdisch_ti_aegis_shunt',
      'rload_sanc_harmonic_cycler',
      'optics_aegis_radiant',
      'sensory_a_solbright_flux',
      'sensory_b_aegis_lightveil',
      'arms_aegis_radiant_vambraces',
      'legs_dawnforge_stabilizer',
    ],
    installedComponentIds: [
      'wmod_straight_bodkin_tip',
      'wmod_straight_parrying_lugs',
      'wmod_straight_wheel_pommel',
      'wmod_shield_hardened_rim',
      'wmod_shield_forearm_straps',
      'wmod_shield_reactive_vent_lattice',
    ],
    socketedGemIds: ['moonstone', 'titanite', 'demantoid'],
    activeFeatIds: [
      'momentum_guard',
      'md_1_1_vanguard_guard',
      'md_4_3_shield_wall_sync',
      'stabilizer_pulse',
      'radiant_ward_flare',
      'siege_ward',
      'unyielding_bulwark',
      'md_1_2_shield_bash',
    ],
    activeCodexId: 'knightly_bastard_specialist',
    doctrineTitle:
      'Camelot Siege Knight — Bors Line (24x24 · Custom Bastard Sword, Tower Shield & Ward Mote · S-04 Knightly Bastard)',
    dropBaseChance: 0.38,
  },

  percival_knight: {
    mainWeaponId: 'hl310_sarissa_pike',
    sideWeaponId: 'ti400_aegis_scutum',
    auxWeaponId: 'ti350_radiant_corona',
    variantWeaponIds: ['hl220_lightburst_lance', 'rs450_radiant_projector'],
    hardwareIds: [
      'plating_camelot_knight',
      'head_camelot_knight',
      'arms_camelot_knight',
      'reactor_ti_manaheart_mk4',
      'rstore_crafted_moonstone_tank',
      'rdisch_ti_aegis_shunt',
      'rload_sanc_harmonic_cycler',
      'optics_aegis_radiant',
      'sensory_a_solbright_flux',
      'sensory_b_crafted_titanite_gyro',
      'arms_aegis_radiant_vambraces',
      'legs_dawnforge_stabilizer',
    ],
    installedComponentIds: [
      'wmod_spear_boar_stop_crossbar',
      'wmod_shield_reactive_vent_lattice',
    ],
    socketedGemIds: ['moonstone', 'titanite', 'demantoid'],
    activeFeatIds: [
      'momentum_guard',
      'md_4_3_shield_wall_sync',
      'md_6_4a_cleave_counter_suppression',
      'stabilizer_pulse',
      'radiant_ward_flare',
      'empowered_ward',
      'siege_ward',
      'unyielding_bulwark',
      'unfaltering',
      'md_1_2_shield_bash',
      'md_6_3a_radiant_cleave',
      'md_2_2_half_shaft_anchor',
    ],
    activeCodexId: 'cataphract_specialist',
    blueprintDropId: 'bp_armor_camelot_knight',
    doctrineTitle: 'Sir Percival — Phalanx Guardian (Mana L2 · Set 12 Camelot Knight Errant · S-12 Cataphract & Phalanx)',
    dropBaseChance: 1.0,
  },

  tristan_knight: {
    mainWeaponId: 'hl110_dawnblade',
    sideWeaponId: 'ti110_aegis_buckler',
    auxWeaponId: null,
    variantWeaponIds: ['n75_praetorian_spatha'],
    hardwareIds: [
      'plating_camelot_knight',
      'head_camelot_knight',
      'arms_camelot_knight',
      'reactor_ti_manaheart_mk4',
      'rstore_crafted_moonstone_tank',
      'rdisch_ti_aegis_shunt',
      'rload_sanc_harmonic_cycler',
      'optics_aegis_radiant',
      'sensory_a_solbright_flux',
      'sensory_b_crafted_titanite_gyro',
      'arms_aegis_radiant_vambraces',
      'legs_dawnforge_stabilizer',
    ],
    installedComponentIds: [
      'wmod_straight_conduit_crossguard',
      'wmod_straight_thermal_tang',
      'wmod_shield_pivot_grip_boss',
    ],
    socketedGemIds: ['moonstone', 'titanite', 'demantoid'],
    activeFeatIds: [
      'momentum_guard',
      'md_4_2_sidearm_twin_link',
      'md_6_4a_cleave_counter_suppression',
      'stabilizer_pulse',
      'radiant_ward_flare',
      'empowered_ward',
      'siege_ward',
      'unyielding_bulwark',
      'unfaltering',
      'md_1_2_shield_bash',
      'md_6_3a_radiant_cleave',
      'md_2_3_versatile_grip',
    ],
    activeCodexId: 'knightly_bastard_specialist',
    blueprintDropId: 'bp_armor_camelot_knight',
    doctrineTitle: 'Sir Tristan — Dawnblade Duelist (Mana L2 · Set 12 Camelot Knight Errant · S-04 Knightly Bastard)',
    dropBaseChance: 1.0,
  },

  bors_knight: {
    mainWeaponId: 'straight_05_bastard',
    sideWeaponId: 'pavise_shield',
    auxWeaponId: 'cl150_ward_mote',
    variantWeaponIds: ['shield_03_tower'],
    hardwareIds: [
      'plating_camelot_knight',
      'head_camelot_knight',
      'arms_camelot_knight',
      'reactor_ti_manaheart_mk4',
      'rstore_crafted_moonstone_tank',
      'rdisch_ti_aegis_shunt',
      'rload_sanc_harmonic_cycler',
      'optics_aegis_radiant',
      'sensory_a_solbright_flux',
      'sensory_b_crafted_titanite_gyro',
      'arms_aegis_radiant_vambraces',
      'legs_dawnforge_stabilizer',
    ],
    installedComponentIds: [
      'wmod_straight_bodkin_tip',
      'wmod_straight_parrying_lugs',
      'wmod_straight_wheel_pommel',
      'wmod_shield_hardened_rim',
      'wmod_shield_forearm_straps',
      'wmod_shield_reactive_vent_lattice',
    ],
    socketedGemIds: ['moonstone', 'titanite', 'demantoid'],
    activeFeatIds: [
      'momentum_guard',
      'md_1_1_vanguard_guard',
      'md_4_3_shield_wall_sync',
      'stabilizer_pulse',
      'radiant_ward_flare',
      'empowered_ward',
      'siege_ward',
      'unyielding_bulwark',
      'unfaltering',
      'md_1_2_shield_bash',
      'md_6_3a_radiant_cleave',
      'md_6_4a_cleave_counter_suppression',
    ],
    activeCodexId: 'knightly_bastard_specialist',
    blueprintDropId: 'bp_armor_camelot_knight',
    doctrineTitle: 'Sir Bors — Siege Bulwark (Mana L2 · Set 12 Camelot Knight Errant · S-04 Knightly Bastard)',
    dropBaseChance: 1.0,
  },

  bedivere_knight: {
    mainWeaponId: 'hl310_sarissa_pike',
    sideWeaponId: 'heater_shield',
    auxWeaponId: 'ti350_radiant_corona',
    variantWeaponIds: ['ti400_aegis_scutum'],
    hardwareIds: [
      'plating_camelot_knight',
      'head_camelot_knight',
      'arms_camelot_knight',
      'reactor_ti_manaheart_mk4',
      'rstore_cd_lodestone_bank',
      'rdisch_ti_aegis_shunt',
      'rload_sanc_harmonic_cycler',
      'optics_aegis_radiant',
      'sensory_a_solbright_flux',
      'sensory_b_aegis_lightveil',
      'arms_aegis_radiant_vambraces',
      'legs_dawnforge_stabilizer',
    ],
    installedComponentIds: [
      'wmod_spear_iron_shod_haft',
      'wmod_shield_spiked_boss',
      'wmod_shield_forearm_straps',
      'wmod_shield_reactive_vent_lattice',
    ],
    socketedGemIds: ['moonstone', 'titanite', 'demantoid', 'spinel'],
    activeFeatIds: [
      'dynamic_engagement',
      'momentum_guard',
      'deft_advance',
      'dash_strike',
      'tree1_light_frame',
      'tree1_medium_frame',
      'tree1_heavy_frame',
      'stabilizer_pulse',
      'md_1_1_vanguard_guard',
      'md_1_2_shield_bash',
      'md_2_1_measured_reach',
      'md_2_2_half_shaft_anchor',
      'md_2_3_versatile_grip',
      'md_2_4_single_arm_gyro_torque',
      'md_4_3_shield_wall_sync',
      'attrition_guard',
      'siege_ward',
      'radiant_overflow',
      'cataphract_specialist',
      'gm_clibanarii_cataphract',
    ],
    activeCodexId: 'cataphract_specialist',
    blueprintDropId: 'bp_armor_camelot_knight',
    doctrineTitle:
      'Sir Bedivere — Camelot Vanguard & Cataphract (Lv 20 · HL-310 Sarissa Pike, Heater & TI-350 Radiant Corona)',
    dropBaseChance: 1.0,
  },

  // ─── 4. THE LADY OF THE LAKE (2,1 AVALON SANCTUM SECRET BOSS · ETHER FAMILY) ─
  lady_of_the_lake: {
    mainWeaponId: 'wz200_manacore_staff',
    sideWeaponId: 'cl500_absolution',
    auxWeaponId: 'shield_09_rhom',
    variantWeaponIds: ['wz800_arclight_cannon', 'wz650_prism_lance'],
    hardwareIds: [
      'coreplate_arcanum_projector',
      'head_arc_omniscient_dome',
      'arms_arcanum_channeler',
      'reactor_arc_infinite_well_mk6',
      'rstore_arc_well_reservoir',
      'rdisch_arc_flux_busbar',
      'rload_sanc_harmonic_cycler',
      'optics_crafted_kyanite_pinpoint',
      'sensory_a_arc_manaflow',
      'sensory_b_arc_convergence',
      'arms_arc_prism_refractors',
      'legs_arcanum_anchor',
    ],
    installedComponentIds: [
      'wmod_spear_telescoping_haft',
      'wmod_caster_finned_heatsink',
      'wmod_eshield_aether_prism',
      'wmod_eshield_flash_capacitor',
      'wmod_eshield_capacitance_coil',
    ],
    socketedGemIds: ['rubellite', 'kyanite', 'charoite', 'moonstone', 'demantoid'],
    activeFeatIds: [
      'dynamic_engagement',
      'deft_advance',
      'backstep',
      'radiant_overflow',
      'empowered_ward',
      'anchored_focus',
      'arcane_mastery',
      'font_of_power',
      'spectral_volley',
      'arcane_annihilation',
      'md_5_5_channeling_fulcrum',
    ],
    activeCodexId: 'manacore_staff_specialist',
    doctrineTitle: 'The Lady of the Lake — Avalon Sovereign (Ether L1 · Set 4 Arcanum Heavy Projector · S-16 Archmage Staff)',
    dropBaseChance: 1.0,
  },
};

/**
 * Resolves the canonical `EnemyEquipmentLoadout` for an enemy archetype (`enemyType`)
 * and optional `spawnKey` (such as `'relic_boss:bog_relic_boss_3'` for Mire Chieftain Gorgath).
 */
export function getEnemyEquipmentLoadout(
  enemyType: string,
  spawnKey?: string
): EnemyEquipmentLoadout | undefined {
  if (spawnKey && spawnKey.includes('bog_relic_boss_3')) {
    return BELLDOR_ENEMY_EQUIPMENT_LOADOUTS.bog_relic_boss_3;
  }
  return BELLDOR_ENEMY_EQUIPMENT_LOADOUTS[enemyType];
}

/**
 * Builds the ordered salvageable equipment drop pool directly from an enemy's canonical `EnemyEquipmentLoadout`:
 * 1. Forge Armor Blueprint (`blueprintDropId`, for Sets 12–15 enemies — unlocks Master Crafter recipe)
 * 2. Primary equipped weapons (`mainWeaponId`, `sideWeaponId`, `auxWeaponId`)
 * 3. Installed `LOOTED` Bespoke Weapon Components (`installedComponentIds`, e.g. `wmod_*`)
 * 4. Archetype variant weapons (`variantWeaponIds`)
 * 5. Droppable Chassis Hardware & Internal Sub-Systems (`hardwareIds`, excluding `forge_blueprint` and `material_crafted` items)
 */
export function getEnemyLoadoutDropPool(
  enemyType: string,
  spawnKey?: string
): string[] {
  const loadout = getEnemyEquipmentLoadout(enemyType, spawnKey);
  if (!loadout) return [];

  const droppableComponents = loadout.installedComponentIds.filter((compId) => {
    const comp = BESPOKE_WEAPON_COMPONENT_BY_ID[compId];
    return Boolean(comp && comp.acquisitionSource === 'LOOTED');
  });

  const droppableHardware = loadout.hardwareIds.filter((hwId) => {
    const hw = findHardwareItemByNameOrId(hwId);
    if (!hw) return false;
    return (
      hw.acquisition !== 'forge_blueprint' &&
      hw.subSystemOrigin !== 'material_crafted' &&
      hw.origin !== 'crafted'
    );
  });

  const orderedIds: string[] = [
    ...(loadout.blueprintDropId ? [loadout.blueprintDropId] : []),
    loadout.mainWeaponId,
    ...(loadout.sideWeaponId ? [loadout.sideWeaponId] : []),
    ...(loadout.auxWeaponId ? [loadout.auxWeaponId] : []),
    ...droppableComponents,
    ...(loadout.variantWeaponIds || []),
    ...droppableHardware,
  ].filter(Boolean);

  return Array.from(new Set(orderedIds));
}

/**
 * Returns the canonical Gemstone drop pool directly from an enemy's socketed gemstones.
 */
export function getEnemyLoadoutGemPool(
  enemyType: string,
  spawnKey?: string
): string[] | undefined {
  const loadout = getEnemyEquipmentLoadout(enemyType, spawnKey);
  if (!loadout || loadout.socketedGemIds.length === 0) return undefined;
  return loadout.socketedGemIds;
}

/**
 * Resolved live combat modifiers from an enemy's equipped weapon, components, hardware,
 * socketed gemstones, and active feats.
 */
export interface EnemyLoadoutCombatProfile {
  /** Primary weapon definition equipped in `mainWeaponId` */
  mainWeaponName: string;
  /** Primary damage type enacted by main weapon + installed `CONTACT` component override */
  effectiveDamageType: DamageType;
  /** Outgoing damage multiplier from active feats, stances, and socketed gems (hard-capped at `1.35x` per `Rule P-08`) */
  outgoingDamageMult: number;
  /** Flat Layer 2 Armor Threshold (`THR`) penetration bonus */
  thrPierceDelta: number;
  /** Layer 2 Armor Durability (`DUR`) shred multiplier */
  durShredMultiplier: number;
  /** Layer 1 Shield damage multiplier */
  shieldDamageMultiplier: number;
  /** Melee / Ranged Inertia Impulse (`J`) multiplier */
  impulseMultiplier: number;
  /** Incoming non-guard Damage Reduction multiplier when the player strikes this enemy (`>= 0.65` per `Rule P-08`) */
  incomingDamageMult: number;
  /** True when the enemy has an active frontal Class III Physical Shield guard facing the incoming attack */
  activeFrontalPhysicalGuard: boolean;
  /** Flat physical guard mitigation value from equipped Class III Physical Shield */
  physicalGuardValue: number;
  /** True when the enemy has `2.V1 Unfaltering` or `2.X1 Unyielding Bulwark` hyper-armor during windup/attack */
  hasHyperArmorDuringAttack: boolean;
  /** True when `MD-6.3A Radiant Cleave` or `wmod_straight_conduit_crossguard` emits a bonus Wave arc on melee swings */
  emitsRadiantWaveArc: boolean;
  /** True when `MD-2.2 Half-Shaft & Line-Anchor` or `wmod_curved_serrated_sawback` inflicts flux/bleed pressure on sweet-spot hits */
  inflictsVitalBleed: boolean;
  /** True when `5.B1 Suppression Link` or `MD-6.4A Cleave Counter & Suppression` inflicts concussive slow on hit */
  inflictsSuppression: boolean;
  /** True when `2.B3 Barrier Network` is active (`-25%` Beam/Wave/Blast while shields > 50%) */
  hasBarrierNetwork: boolean;
}

function absAngleDiff(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return Math.PI;
  const twoPi = Math.PI * 2;
  let diff = Math.abs((a - b) % twoPi);
  if (diff > Math.PI) diff = twoPi - diff;
  return diff;
}

/**
 * Computes the live combat modifiers enacted by `e.equipmentLoadout` during enemy attacks
 * and when resolving player attacks against `e`.
 */
export function resolveEnemyLoadoutCombatProfile(
  e: EnemyEntity,
  state: OrionState,
  options?: {
    incomingFromX?: number;
    incomingFromY?: number;
    incomingDamageType?: DamageType;
  }
): EnemyLoadoutCombatProfile {
  const loadout = e.equipmentLoadout || getEnemyEquipmentLoadout(e.type, e.spawnKey);
  if (!loadout) {
    return {
      mainWeaponName: e.name,
      effectiveDamageType: e.damageType,
      outgoingDamageMult: 1.0,
      thrPierceDelta: 0,
      durShredMultiplier: 1.0,
      shieldDamageMultiplier: 1.0,
      impulseMultiplier: 1.0,
      incomingDamageMult: 1.0,
      activeFrontalPhysicalGuard: false,
      physicalGuardValue: e.shields?.physicalGuardValue || 0,
      hasHyperArmorDuringAttack: false,
      emitsRadiantWaveArc: false,
      inflictsVitalBleed: false,
      inflictsSuppression: false,
      hasBarrierNetwork: false,
    };
  }

  const mainWpn = getWeaponDefinition(loadout.mainWeaponId);
  const sideWpn = loadout.sideWeaponId ? getWeaponDefinition(loadout.sideWeaponId) : undefined;
  const installedComponentIds = Array.isArray(loadout.installedComponentIds)
    ? loadout.installedComponentIds
    : [];
  const feats = new Set(Array.isArray(loadout.activeFeatIds) ? loadout.activeFeatIds : []);
  const codex = loadout.activeCodexId || null;
  const gems = new Set(Array.isArray(loadout.socketedGemIds) ? loadout.socketedGemIds : []);

  let effectiveDamageType: DamageType = mainWpn?.primaryDamageType || e.damageType;
  let outgoingDamageMult = 1.0;
  let thrPierceDelta = 0;
  let durShredMultiplier = 1.0;
  let shieldDamageMultiplier = 1.0;
  let impulseMultiplier = 1.0;

  // 1. Installed Bespoke Weapon Components (`wmod_*`)
  for (const compId of installedComponentIds) {
    const comp = BESPOKE_WEAPON_COMPONENT_BY_ID[compId];
    if (!comp) continue;
    if (comp.domain === 'CONTACT' && comp.damageTypeOverride) {
      effectiveDamageType = comp.damageTypeOverride;
    }
    if (comp.statModifiers.thrPierceDelta) {
      thrPierceDelta += comp.statModifiers.thrPierceDelta;
    }
    if (comp.statModifiers.durShredMultDelta) {
      durShredMultiplier += comp.statModifiers.durShredMultDelta;
    }
    if (comp.statModifiers.shieldDmgMultDelta) {
      shieldDamageMultiplier += comp.statModifiers.shieldDmgMultDelta;
    }
    if (comp.statModifiers.impulseMultDelta) {
      impulseMultiplier += comp.statModifiers.impulseMultDelta;
    }
    if (comp.statModifiers.rangedImpulseMultDelta) {
      impulseMultiplier += comp.statModifiers.rangedImpulseMultDelta;
    }
  }

  // 2. Socketed Gemstones
  if (gems.has('hematite')) thrPierceDelta += 2;
  if (gems.has('carnelian')) {
    durShredMultiplier *= 1.1;
    impulseMultiplier *= 1.12;
  }
  if (gems.has('moonstone')) shieldDamageMultiplier *= 1.12;
  if (gems.has('rubellite')) {
    shieldDamageMultiplier *= 1.1;
    outgoingDamageMult *= 1.06;
  }
  if (gems.has('spinel')) outgoingDamageMult *= 1.05;

  // 3. Active Offensive Feats & Stances
  // MD-3.3 Guard-Hook & Drawn-Edge Mastery: +18% damage & +2 THR pierce when striking player from rear/flank arc
  if (feats.has('md_3_3_guard_hook_drawn_edge')) {
    const playerFacingAng =
      state.dir === 'E'
        ? 0
        : state.dir === 'S'
          ? Math.PI * 0.5
          : state.dir === 'W'
            ? Math.PI
            : -Math.PI * 0.5;
    const attackDirToPlayer = Math.atan2(state.y - e.y, state.x - e.x);
    const diff = absAngleDiff(attackDirToPlayer, playerFacingAng);
    // If enemy attacks along the same direction the player faces (striking player's back)
    if (diff < Math.PI * 0.45) {
      outgoingDamageMult *= 1.18;
      thrPierceDelta += 2;
    }
  }

  // MD-6.5C Quantum Assassin / MD-5.3 Heavy Draw opening ambush pressure against targets above 80% HP
  if (
    (feats.has('md_6_5c_quantum_assassin') || feats.has('md_5_3_heavy_draw_trajectory')) &&
    state.frame.integrity >= state.frame.maxIntegrity * 0.8
  ) {
    outgoingDamageMult *= 1.12;
    shieldDamageMultiplier *= 1.25;
  }

  // 3.A3 Overclock Barrage / MD-6.4A Cleave Counter & Suppression (active when enraged or below 65% HP)
  if (
    (feats.has('overclock_barrage') || feats.has('md_6_4a_cleave_counter_suppression')) &&
    (e.enraged || e.frame.integrity <= e.frame.maxIntegrity * 0.65)
  ) {
    outgoingDamageMult *= 1.15;
    durShredMultiplier *= 1.2;
  }

  // Tree 1 Weapon Clearances
  if (feats.has('tree1_heavy_weapons') || feats.has('tree1_superheavy_weapons')) {
    durShredMultiplier *= 1.15;
  }
  if (feats.has('tree1_medium_weapons')) {
    impulseMultiplier *= 1.1;
  }
  if (feats.has('md_1_2_shield_bash') && e.state === 'attack') {
    impulseMultiplier *= 1.25;
  }
  if (codex === 'zweihander_specialist' || feats.has('phantom_strike')) {
    thrPierceDelta += 2;
  }

  // Rule P-08: Hard-cap cumulative passive damage multiplier at 1.35x
  outgoingDamageMult = Math.min(1.35, outgoingDamageMult);

  // 4. Active Defensive Feats & Physical Shield Frontal Guard
  let incomingDamageMult = 1.0;
  const incomingType = options?.incomingDamageType || 'Impact';
  const isStationary = Math.hypot(e.vx || 0, e.vy || 0) < 6;

  if (
    feats.has('siege_ward') &&
    (incomingType === 'Impact' || incomingType === 'Blast') &&
    isStationary
  ) {
    incomingDamageMult *= 0.82;
  }
  const shieldCapacity = e.shields?.capacity ?? 0;
  const shieldMaxCapacity = e.shields?.maxCapacity ?? 0;
  if (shieldCapacity > 0) {
    if (feats.has('hardening_light')) {
      incomingDamageMult *= 0.82;
    } else if (feats.has('empowered_ward')) {
      incomingDamageMult *= 0.9;
    }
  }
  if (
    feats.has('martyrs_resolve') &&
    (e.frame?.integrity ?? 0) <= (e.frame?.maxIntegrity ?? 0) * 0.5
  ) {
    incomingDamageMult *= 0.82;
  }
  if (feats.has('attrition_guard') && incomingType === 'Impact') {
    incomingDamageMult *= 0.88;
  }

  // Rule P-08: Hard-cap non-guard Damage Reduction at 35% (multiplier >= 0.65)
  incomingDamageMult = Math.max(0.65, incomingDamageMult);

  // Check if enemy has a Class III Physical Shield equipped and is facing the attacker
  const hasPhysShield =
    (mainWpn && isPhysicalShieldEquipment(mainWpn)) ||
    (sideWpn && isPhysicalShieldEquipment(sideWpn));
  let activeFrontalPhysicalGuard = false;
  if (
    hasPhysShield &&
    (e.stun || 0) <= 0 &&
    (e.knockdownTimer || 0) <= 0 &&
    e.state !== 'recovery' &&
    e.state !== 'stagger'
  ) {
    const canGuardWhileAttacking =
      feats.has('md_4_3_shield_wall_sync') ||
      codex === 'phalanx_specialist' ||
      e.state !== 'attack';
    if (canGuardWhileAttacking) {
      const fromX = options?.incomingFromX ?? state.x;
      const fromY = options?.incomingFromY ?? state.y;
      const angleToAttacker = Math.atan2(fromY - e.y, fromX - e.x);
      const rawAttackAngle =
        typeof e.attackAngle === 'number' && Number.isFinite(e.attackAngle)
          ? e.attackAngle
          : undefined;
      const enemyFacingAngle =
        rawAttackAngle ??
        (e.dir === 'E'
          ? 0
          : e.dir === 'S'
            ? Math.PI * 0.5
            : e.dir === 'W'
              ? Math.PI
              : -Math.PI * 0.5);
      const angleDiff = absAngleDiff(angleToAttacker, enemyFacingAngle);
      if (angleDiff <= Math.PI * 0.52) {
        activeFrontalPhysicalGuard = true;
      }
    }
  }

  const physicalGuardValue =
    sideWpn?.activeGuardDisruption ||
    mainWpn?.activeGuardDisruption ||
    e.shields?.physicalGuardValue ||
    (hasPhysShield ? 10 : 0);

  const hasHyperArmorDuringAttack =
    (feats.has('unfaltering') ||
      feats.has('unyielding_bulwark') ||
      feats.has('tree1_superheavy_armor') ||
      codex === 'landsknecht_doppelsoldner_specialist') &&
    (e.armor?.durability ?? 0) > 0 &&
    (e.state === 'windup' || e.state === 'attack');

  const emitsRadiantWaveArc =
    feats.has('md_6_3a_radiant_cleave') ||
    installedComponentIds.includes('wmod_straight_conduit_crossguard');

  const inflictsVitalBleed =
    feats.has('md_2_2_half_shaft_anchor') ||
    installedComponentIds.includes('wmod_curved_serrated_sawback');

  const inflictsSuppression =
    feats.has('suppression_link') || feats.has('md_6_4a_cleave_counter_suppression');

  const hasBarrierNetwork =
    feats.has('barrier_network') &&
    shieldMaxCapacity > 0 &&
    shieldCapacity > shieldMaxCapacity * 0.5;

  return {
    mainWeaponName: mainWpn?.name || e.name,
    effectiveDamageType,
    outgoingDamageMult,
    thrPierceDelta,
    durShredMultiplier,
    shieldDamageMultiplier,
    impulseMultiplier,
    incomingDamageMult,
    activeFrontalPhysicalGuard,
    physicalGuardValue,
    hasHyperArmorDuringAttack,
    emitsRadiantWaveArc,
    inflictsVitalBleed,
    inflictsSuppression,
    hasBarrierNetwork,
  };
}

/**
 * Derives baseline Layer 1 Shield, Layer 2 Armor, and Inertia Weight/Stability enhancements
 * from an enemy's `EnemyEquipmentLoadout` at spawn time (`spawnEnemyByType`).
 */
export function applyEnemyLoadoutAtSpawn(e: EnemyEntity): void {
  const loadout = e.equipmentLoadout || getEnemyEquipmentLoadout(e.type, e.spawnKey);
  if (!loadout) return;
  e.equipmentLoadout = loadout;

  const mainWpn = getWeaponDefinition(loadout.mainWeaponId);
  const sideWpn = loadout.sideWeaponId ? getWeaponDefinition(loadout.sideWeaponId) : undefined;
  const auxWpn = loadout.auxWeaponId ? getWeaponDefinition(loadout.auxWeaponId) : undefined;

  if (mainWpn?.primaryDamageType) {
    e.damageType = mainWpn.primaryDamageType;
  }
  for (const compId of Array.isArray(loadout.installedComponentIds)
    ? loadout.installedComponentIds
    : []) {
    const comp = BESPOKE_WEAPON_COMPONENT_BY_ID[compId];
    if (comp?.domain === 'CONTACT' && comp.damageTypeOverride) {
      e.damageType = comp.damageTypeOverride;
    }
  }

  // Apply physical shield guard value if carrying a Class III Physical Shield in Main or Side slot
  const physShieldWpn =
    sideWpn && isPhysicalShieldEquipment(sideWpn)
      ? sideWpn
      : mainWpn && isPhysicalShieldEquipment(mainWpn)
        ? mainWpn
        : undefined;
  if (physShieldWpn) {
    e.shields.physicalGuardValue = Math.max(
      e.shields.physicalGuardValue || 0,
      physShieldWpn.activeGuardDisruption || 10
    );
  }

  // If carrying a Class II Energy Shield in Aux (`slot3`), configure Redux Reactor-coupled shield parity
  if (auxWpn && auxWpn.shieldClass === 'advanced_energy') {
    const cfg = buildEnemyClassIIShieldConfig(auxWpn.id, loadout);
    const maxE = Math.max(60, e.maxEnergy ?? e.shields.maxCapacity ?? 100);
    e.shields.mode = 'advanced_energy';
    e.shields.type = 'energy';
    e.shields.absorptionRatio = cfg.absorptionRatio;
    e.shields.breakCooldownBaseSec = cfg.breakCooldownBaseSec;
    e.shields.cooldownDuration = cfg.cooldownDuration;
    e.shields.rebootEnergyRatio = cfg.rebootEnergyRatio;
    e.shields.absorbedHitHeatMult = cfg.absorbedHitHeatMult;
    e.shields.breakShockwaveDamage = cfg.breakShockwaveDamage;
    e.shields.breakShockwaveRadiusPx = cfg.breakShockwaveRadiusPx;
    e.shields.noDamageRechargeDelaySec = 0;
    e.shields.rechargeDelay = 0;
    e.shields.maxCapacity = maxE;
    e.shields.capacity = maxE;
    e.shields.maxEnergyPool = maxE;
    e.shields.energyPool = maxE;
    e.shields.energyPhase = 'active';
    e.energy = maxE;
    e.maxEnergy = maxE;
    e.energyRegenPerSec = Math.max(8, Math.round(maxE * 0.1));
    e.powerTripTimer = 0;
    e.heat = e.heat ?? 0;
    e.maxHeat = e.maxHeat ?? 100;
  }

  // Apply Tree 2 & hardware stability/shield bonuses
  const feats = new Set(loadout.activeFeatIds);
  if (feats.has('stabilizer_pulse')) {
    e.stability = (e.stability || 48) + 8;
  }
  if (feats.has('tree1_heavy_armor') || feats.has('tree1_superheavy_armor')) {
    e.armor.threshold += 1;
  }

  // Ensure any hardware items in loadout are valid canonical references
  for (const hwId of loadout.hardwareIds) {
    const hw = findHardwareItemByNameOrId(hwId);
    if (hw?.stabilityBonus && hw.stabilityBonus > 0) {
      e.stability = (e.stability || 48) + Math.round(hw.stabilityBonus * 0.35);
    }
  }
}

/**
 * Canonical Sir Bedivere difficulty tier identifiers across overworld `1,-1` and `bedivere_instance`.
 */
export type BedivereTierId = 'discover' | 'norm' | 'hard' | 'hell';

const BEDIVERE_BASE_15_FEATS: string[] = [
  'dynamic_engagement',
  'momentum_guard',
  'deft_advance',
  'dash_strike',
  'tree1_light_frame',
  'tree1_medium_frame',
  'tree1_heavy_frame',
  'stabilizer_pulse',
  'md_1_1_vanguard_guard',
  'md_1_2_shield_bash',
  'md_2_1_measured_reach',
  'md_2_2_half_shaft_anchor',
  'md_2_3_versatile_grip',
  'md_2_4_single_arm_gyro_torque',
  'md_4_3_shield_wall_sync',
];

const BEDIVERE_LV20_FEATS: string[] = [
  ...BEDIVERE_BASE_15_FEATS,
  'attrition_guard',
  'siege_ward',
  'radiant_overflow',
  'cataphract_specialist',
  'gm_clibanarii_cataphract',
];

const BEDIVERE_LV25_HARD_FEATS: string[] = [
  ...BEDIVERE_LV20_FEATS.map((id) =>
    id === 'tree1_heavy_frame' ? 'tree1_superheavy_frame' : id
  ),
  'overclock_guard',
  'reactive_overload',
  'overclock_barrage',
  'md_6_3a_radiant_cleave',
  'unfaltering',
];

/**
 * Canonical Sir Bedivere tier configuration table (`discover` Lv 15, `norm` Lv 20, `hard` Lv 25, `hell` 2× Lv 20).
 * All tiers keep a true two-bar `200 + 200 = 400` Frame HP structure.
 */
export const BEDIVERE_TIER_PROFILES: Record<
  BedivereTierId,
  {
    level: number;
    label: string;
    sideWeaponId: string;
    armorDurability: number;
    armorThreshold: number;
    shieldPool: number;
    dmgMult: number;
    featIds: string[];
    activeCodexId: string;
    heatMax: number;
    dropWeightKg: number;
  }
> = {
  discover: {
    level: 15,
    label: 'Sir Bedivere (Discover · Lv 15)',
    sideWeaponId: 'heater_shield',
    armorDurability: 225,
    armorThreshold: 7,
    shieldPool: 115,
    dmgMult: 0.78,
    featIds: BEDIVERE_BASE_15_FEATS,
    activeCodexId: 'cataphract_specialist',
    heatMax: 100,
    dropWeightKg: 10,
  },
  norm: {
    level: 20,
    label: 'Sir Bedivere (Norm · Lv 20)',
    sideWeaponId: 'heater_shield',
    armorDurability: 295,
    armorThreshold: 9,
    shieldPool: 155,
    dmgMult: 1.0,
    featIds: BEDIVERE_LV20_FEATS,
    activeCodexId: 'cataphract_specialist',
    heatMax: 100,
    dropWeightKg: 10,
  },
  hard: {
    level: 25,
    label: 'Sir Bedivere (Hard · Lv 25)',
    sideWeaponId: 'ti400_aegis_scutum',
    armorDurability: 365,
    armorThreshold: 12,
    shieldPool: 205,
    dmgMult: 1.28,
    featIds: BEDIVERE_LV25_HARD_FEATS,
    activeCodexId: 'gm_clibanarii_cataphract',
    heatMax: 115,
    dropWeightKg: 18,
  },
  hell: {
    level: 20,
    label: 'Sir Bedivere — Twin Echo (Hell · Lv 20)',
    sideWeaponId: 'heater_shield',
    armorDurability: 295,
    armorThreshold: 9,
    shieldPool: 155,
    dmgMult: 1.0,
    featIds: BEDIVERE_LV20_FEATS,
    activeCodexId: 'cataphract_specialist',
    heatMax: 100,
    dropWeightKg: 10,
  },
};

/**
 * Applies a Sir Bedivere tier profile (`discover` Lv 15, `norm` Lv 20, `hard` Lv 25, or `hell` 2× Lv 20)
 * onto a spawned `bedivere_knight` entity while enforcing a true two-bar `200 + 200 = 400` Frame HP fight.
 */
export function applyBedivereTierProfile(
  e: EnemyEntity,
  tier: BedivereTierId,
  customLabel?: string
): void {
  const spec = BEDIVERE_TIER_PROFILES[tier] || BEDIVERE_TIER_PROFILES.norm;
  const baseLoadout = BELLDOR_ENEMY_EQUIPMENT_LOADOUTS.bedivere_knight;
  const tierLoadout: EnemyEquipmentLoadout = {
    ...baseLoadout,
    sideWeaponId: spec.sideWeaponId,
    activeFeatIds: [...spec.featIds],
    activeCodexId: spec.activeCodexId,
  };

  e.bossTier = tier;
  e.bossPhase = 1;
  e.bossPhaseMaxBars = 2;
  e.bossPhaseBarsRemaining = 2;
  e.bossShieldDropped = false;
  e.bossHeat = 0;
  e.bossHeatMax = spec.heatMax;
  e.bossOverclockDrTimer = 0;
  e.bossHeatVentCd = 0;
  e.bossLightwellUsed = false;
  e.bossComboStep = 0;
  e.bossParryWindowTimer = 0;
  e.equipmentLoadout = tierLoadout;
  e.name = customLabel || spec.label;

  // True 2-bar Frame Integrity: 200 HP in Phase 1 + 200 HP in Phase 2 = 400 total
  e.frame.maxIntegrity = 200;
  e.frame.integrity = 200;

  // Tier-scaled armor durability and Class II Radiant Corona Redux Reactor-coupled shield
  e.armor.maxDurability = spec.armorDurability;
  e.armor.durability = spec.armorDurability;
  e.armor.threshold = spec.armorThreshold;
  const bedivereCfg = buildEnemyClassIIShieldConfig(tierLoadout.auxWeaponId || 'ti350_radiant_corona', tierLoadout);
  const bedivereMaxE = Math.max(100, spec.shieldPool);
  e.shields.mode = 'advanced_energy';
  e.shields.type = 'energy';
  e.shields.absorptionRatio = bedivereCfg.absorptionRatio;
  e.shields.breakCooldownBaseSec = bedivereCfg.breakCooldownBaseSec;
  e.shields.cooldownDuration = bedivereCfg.cooldownDuration;
  e.shields.rebootEnergyRatio = tier === 'hard' ? Math.max(0.25, bedivereCfg.rebootEnergyRatio) : bedivereCfg.rebootEnergyRatio;
  e.shields.absorbedHitHeatMult = bedivereCfg.absorbedHitHeatMult;
  e.shields.breakShockwaveDamage = bedivereCfg.breakShockwaveDamage;
  e.shields.breakShockwaveRadiusPx = bedivereCfg.breakShockwaveRadiusPx;
  e.shields.noDamageRechargeDelaySec = 0;
  e.shields.rechargeDelay = 0;
  e.shields.maxCapacity = bedivereMaxE;
  e.shields.capacity = bedivereMaxE;
  e.shields.maxEnergyPool = bedivereMaxE;
  e.shields.energyPool = bedivereMaxE;
  e.shields.energyPhase = 'active';
  e.energy = bedivereMaxE;
  e.maxEnergy = bedivereMaxE;
  e.energyRegenPerSec = tier === 'hard' ? 16 : 12;
  e.powerTripTimer = 0;
  e.heat = 0;
  e.maxHeat = spec.heatMax;

  const physShieldWpn = getWeaponDefinition(spec.sideWeaponId);
  if (physShieldWpn && isPhysicalShieldEquipment(physShieldWpn)) {
    e.shields.physicalGuardValue = Math.max(
      e.shields.physicalGuardValue || 0,
      physShieldWpn.activeGuardDisruption || 10
    );
  }
  e.damage = Math.max(12, Math.round(32 * spec.dmgMult));
  e.damageType = 'Pierce';
  e.stability = (tier === 'hard' ? 76 : 62);
}

