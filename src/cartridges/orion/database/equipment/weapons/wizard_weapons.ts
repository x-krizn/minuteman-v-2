/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WeaponDefinition } from '../../../types';
import {
  AETHER_CATALYST_STRIP,
} from './base_sprites';
import { buildMagitechWeapon } from './builder';

// ─── WIZARD / ARCANUM LINEAGE MAGITECH PURIST RELICS (§3.3 & §4) ────────────

/**
 * Canonical database definition for `wz310AetherSpathaWeapon` (`WZ-310 Aether Spatha`, id `'wz310_aether_spatha'`, `8 WT`, `2` Open Slots: `DELIVERY`, `REGULATION` + `1G`).
 * Paired Specialist Stance: `Spellblade` (`battlemage_specialist`, Tier II).
 */
export const wz310AetherSpathaWeapon = buildMagitechWeapon({
  id: 'wz310_aether_spatha',
  code: 'WZ-310',
  name: 'WZ-310 Aether Spatha',
  category: 'Blades: Straight',
  weaponClass: 'Spatha',
  primaryDamageType: 'Pierce',
  weightClass: 'light',
  explicitEquipWeight: 8,
  gripMode: '1H',
  donorArchetypeLabel: 'Whip-Sword / Conduit Wand',
  pairingNote: 'Paired with Spellblade Conduit.',
  architectureTier: 'MODULAR_FRAME_RELIC',
  openDomains: ['DELIVERY', 'REGULATION'],
  sealedDomains: {
    CONTACT: 'Conduit-channeled blade whose 3rd combo step releases a short Pulse arc',
    DELIVERY: null,
    REGULATION: null,
  },
  action1Signature: 'Conduit Edge Siphon: extended-reach æther-arc lashes siphoning energy on outer-tip contact (3rd-step Pulse arc).',
  puristResonance: {
    triggerType: 'SPECIALIST_STANCE',
    targetId: 'battlemage_specialist',
    effectSummary: 'Aether-Conduit Edge: Off-hand caster hits charge the blade for +15% BCU.',
  },
  flavorText: 'Arcanum whip-sword conduit spatha whose æther-arc lashes siphon energy on outer-tip contact.',
  loadoutSlots: ['Weapon 1'],
  equipmentRole: 'melee',
  handing: '1-hand',
  canBlock: true,
  bladeTrailColor: '#38bdf8',
  identity: 'Modular-Frame Relic · Whip-Sword / Conduit Wand (8 WT · 2 Open Mounts + 1G)',
  lore: 'Conduit-channeled Arcanum spatha built like a whip-sword wand: stores off-hand caster charge and lashes a short Pulse arc on the third combo step.',
  shotsPerChain: 4,
  damagePerShot: 13,
  chainDurationSec: 0.9,
  reloadDurationSec: 0.45,
  range: 29,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Conduit Edge Siphon', desc: '4-step cavalry-line combo (slash → thrust → slash → thrust) releasing a Pulse arc on step 3.' },
    { name: 'Conduit Siphon Thrust', dmg: 31, cd: 4.0, heat: 11, dt: 'Pulse', desc: 'Linear stepping Pulse thrust discharging off-hand caster charge.' },
    { name: 'Arc-Lash Rising Cut', dmg: 42, cd: 4.5, heat: 11, desc: 'Extended outer-edge sweep destabilizing energy barriers.' },
    { name: 'Block', dmg: 52, cd: 0, heat: 2, isBlock: true, desc: 'Hold to project a balanced flat-side æther parry ward (0.34s Perfect Block window).' },
    { name: 'Battlemage Fulmination', dmg: 66, cd: 7.8, heat: 22, dt: 'Pulse', desc: 'Full-commit driving thrust detonating a chained Pulse burst with heavy impulse (J).' },
  ],
});

/**
 * Canonical database definition for `wz450SparkstrikeWeapon` (`WZ-450 Sparkstrike`, id `'wz450_sparkstrike'`, `10 WT`, `1` Open Slot: `REGULATION` + `1G`).
 * Paired Specialist Stance: `Spellblade` (`battlemage_specialist`, Tier II).
 */
export const wz450SparkstrikeWeapon = buildMagitechWeapon({
  id: 'wz450_sparkstrike',
  code: 'WZ-450',
  name: 'WZ-450 Sparkstrike',
  category: 'Casters',
  weaponClass: 'Arc Caster',
  primaryDamageType: 'Pulse',
  weightClass: 'medium',
  explicitEquipWeight: 10,
  gripMode: '1H',
  architectureTier: 'SEMI_SEALED_ASSEMBLY',
  openDomains: ['REGULATION'],
  sealedDomains: {
    CONTACT: 'Tesla coil emitter fork',
    DELIVERY: 'Rapid-cycling arc induction coil',
    REGULATION: null,
  },
  action1Signature: 'Tesla Coil Rifle: crackling zig-zag arcs (chainCount: 3–4).',
  puristResonance: {
    triggerType: 'SPECIALIST_STANCE',
    targetId: 'battlemage_specialist',
    effectSummary: 'Aether-Conduit Edge: Off-hand Sparkstrike hits charge the paired Spatha for +15% BCU.',
  },
  flavorText: 'Tesla Coil Rifle discharging crackling zig-zag arcs between clustered targets.',
  loadoutSlots: ['Weapon 3', 'Aux 2'],
  equipmentRole: 'ranged',
  handing: '1-hand',
  bladeTrailColor: '#22d3ee',
  identity: 'Semi-Sealed Assembly · Tesla Coil Rifle · Arc Caster (10 WT · 1 Open Mount + 1G)',
  lore: 'High-capacitance Tesla coil rifle built around a sealed rapid-cycling induction coil firing 14-charge chaining arc bursts.',
  shotsPerChain: 14,
  damagePerShot: 10,
  chainDurationSec: 4.76,
  reloadDurationSec: 2.4,
  range: 88,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Crackling Arc Coil', desc: '14-charge zig-zag lightning arc burst (chainCount: 3–4, 0.34s cadence).' },
    { name: 'Static Snap', dmg: 31, cd: 4.0, heat: 12, desc: 'Instant shield-disrupting jumping arc.' },
    { name: 'Forked Overload', dmg: 42, cd: 6.8, heat: 18, desc: 'Heavy L1-stripping arc leaping across clustered foes.' },
    { name: 'Polarity Vault', dmg: 52, cd: 4.8, heat: 10, dt: 'Wave', desc: 'Non-blocking evasive hop releasing a close shock ring.' },
    { name: 'Chain-Storm Volley', dmg: 66, cd: 11.2, heat: 25, desc: '3 simultaneous branching arcs saturating the room.' },
  ],
});

/**
 * Canonical database definition for `arcConductorWeapon` (`ARC Conductor`, id `'arc_conductor'`, `6 WT`, `2` Open Slots: `CONTACT`, `REGULATION` + `1G`).
 * Realigned to `Pulse Caster` — Capacitor Carbine.
 */
export const arcConductorWeapon = buildMagitechWeapon({
  id: 'arc_conductor',
  code: 'ARC-01',
  name: 'ARC Conductor',
  category: 'Casters',
  weaponClass: 'Pulse Caster',
  primaryDamageType: 'Pulse',
  weightClass: 'light',
  explicitEquipWeight: 6,
  gripMode: '1H',
  architectureTier: 'MODULAR_FRAME_RELIC',
  openDomains: ['CONTACT', 'REGULATION'],
  sealedDomains: {
    CONTACT: null,
    DELIVERY: 'Capacitor double-ring resonance core',
    REGULATION: null,
  },
  action1Signature: 'Capacitor Carbine: medium double-ring pulses tuned for Layer 1 shield pressure.',
  puristResonance: {
    triggerType: 'SPECIALIST_STANCE',
    targetId: 'battlemage_specialist',
    effectSummary: 'Aether-Conduit Edge: Light 6 WT off-hand pulse rings charge the paired Spatha for +15% BCU.',
  },
  flavorText: 'Compact Capacitor Carbine Pulse Caster firing double-ring acoustic pulses.',
  loadoutSlots: ['Aux 1', 'Aux 2'],
  equipmentRole: 'ranged',
  handing: '1-hand',
  bladeTrailColor: '#38bdf8',
  identity: 'Modular-Frame Relic · Capacitor Carbine · Pulse Caster (6 WT · 2 Open Mounts + 1G)',
  lore: 'Compact capacitor carbine firing shield-tuned double-ring acoustic pulses (6 WT, 2 open mounts + 1G Resonance socket).',
  shotsPerChain: 16,
  damagePerShot: 9,
  chainDurationSec: 4.16,
  reloadDurationSec: 2.1,
  range: 84,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Double-Ring Pulse', desc: '16-charge medium double-ring pulse stream (0.26s cadence).' },
    { name: 'Harmonic Tap', dmg: 29, cd: 3.8, heat: 10, desc: 'Shield-stripping acoustic ring.' },
    { name: 'Dual-Phase Echo', dmg: 39, cd: 6.5, heat: 16, desc: '2 expanding concentric rings cracking Layer 1 shields.' },
    { name: 'Discharge Hop', dmg: 48, cd: 4.5, heat: -6, dt: 'Wave', desc: 'Non-blocking backstep + 360° acoustic push ring venting -6 Heat.' },
    { name: 'Capacitor Dump', dmg: 61, cd: 10.8, heat: 22, desc: '3-ring rapid resonance cascade.' },
  ],
});

/**
 * Canonical database definition for `wz200ManacoreStaffWeapon` (`WZ-200 Manticore`, internal id `'wz200_manacore_staff'`, `14 WT`, `1` Open Slot: `REGULATION` + `1G`).
 * Retains `featArchetype: 'Spetum'` and preserves its lore spells on Action 2 (Resonance Detonation) and Action 3 (Area-Denial Flux Field).
 * Paired strictly with `Mote` / `Battery` (not melee shields).
 */
export const wz200ManacoreStaffWeapon = buildMagitechWeapon({
  id: 'wz200_manacore_staff',
  code: 'WZ-200',
  name: 'WZ-200 Manticore',
  category: 'Spears',
  weaponClass: 'Spetum',
  featArchetype: 'Spetum',
  allowedNativePairingTypes: ['Mote', 'Battery'],
  primaryDamageType: 'Wave',
  weightClass: 'medium',
  explicitEquipWeight: 14,
  gripMode: '2H',
  donorArchetypeLabel: 'Bo Staff / Spell-Polearm',
  pairingNote: 'Solo 2H or pair strictly with Mote/Battery (not melee shields).',
  architectureTier: 'SEMI_SEALED_ASSEMBLY',
  openDomains: ['REGULATION'],
  sealedDomains: {
    CONTACT: 'Forked spell-polearm head & resonant Manticore Manacore crown',
    DELIVERY: 'Continuous crystal conduit shaft',
    REGULATION: null,
  },
  action1Signature: 'Spinning forked spetum polearm base chain projecting Mana wave pulses; preserves lore spells on A2 & A3.',
  puristResonance: {
    triggerType: 'SPECIALIST_STANCE',
    targetId: 'manacore_staff_specialist',
    effectSummary: 'Astral Fulcrum: Stationary casting (μ = 0) widens wave radius by +20%. Pairs strictly with Mote/Battery.',
  },
  flavorText: 'Bo-staff conduit spetum crowned with a sealed Manticore Manacore sphere; preserves Resonance Detonation (A2) & Flux Field (A3).',
  loadoutSlots: ['Weapon 4'],
  equipmentRole: 'melee',
  handing: '2-hand',
  canBlock: true,
  bladeTrailColor: '#60a5fa',
  identity: 'Semi-Sealed Assembly · Bo Staff / Spell-Polearm (14 WT · 1 Open Mount + 1G · Spetum)',
  lore: 'Spinning forked spetum spell-polearm (formerly Manacore Staff) with a factory-sealed Manticore crown. Preserves lore spells on Action 2 & Action 3; pairs strictly with Mote or Battery.',
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDurationSec: 1.2,
  reloadDurationSec: 0.45,
  range: 42,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Manticore Spetum Chain', desc: '3-step forked spell-polearm combo (thrust → chop → thrust, 16/20/26 dmg) projecting Wave (Mana) pulses at spear reach.' },
    { name: 'Resonance Detonation', dmg: 31, cd: 5.0, heat: 18, desc: 'Preserved lore spell: radial AoE Mana discharge that clears surrounding space.' },
    { name: 'Area-Denial Flux Field', dmg: 42, cd: 6.0, heat: 20, desc: 'Preserved lore spell: plants a lingering Mana shock-ring that damages and slows intruders.' },
    { name: 'Block', dmg: 52, cd: 0, heat: 3, isBlock: true, desc: 'Hold for flared Mode B Forked Bind repulsion ward (0.34s Perfect Block window).' },
    { name: 'Singularity Collapse', dmg: 66, cd: 9.5, heat: 32, desc: 'Implodes the staff’s Manacore field in a massive Wave horizon blast.' },
  ],
});

/**
 * Canonical database definition for `wz650PrismLanceWeapon` (`WZ-650 Prism Lance`, id `'wz650_prism_lance'`, `12 WT`, `1` Open Slot: `REGULATION` + `1G`).
 * Paired Specialist Stance: `Archmage Staff` (`manacore_staff_specialist`, Tier III).
 */
export const wz650PrismLanceWeapon = buildMagitechWeapon({
  id: 'wz650_prism_lance',
  code: 'WZ-650',
  name: 'WZ-650 Prism Lance',
  category: 'Casters',
  weaponClass: 'Beam Caster',
  primaryDamageType: 'Beam',
  weightClass: 'medium',
  explicitEquipWeight: 12,
  gripMode: 'VERSATILE',
  allowOneHandGrip: true,
  architectureTier: 'SEMI_SEALED_ASSEMBLY',
  openDomains: ['REGULATION'],
  sealedDomains: {
    CONTACT: 'Monolithic focusing-crystal barrel',
    DELIVERY: 'Variable-aperture optical train',
    REGULATION: null,
  },
  action1Signature: 'Heavy Beam Rifle: piercing crystal-focus beam lance.',
  puristResonance: {
    triggerType: 'SPECIALIST_STANCE',
    targetId: 'manacore_staff_specialist',
    effectSummary: 'Astral Fulcrum: Stationary focus (μ = 0) amplifies variable prism beam coherence and wave radius by +20%.',
  },
  flavorText: 'Heavy Beam Rifle grown from a synthetic sapphire optical lattice with an open regulation port.',
  loadoutSlots: ['Weapon 2'],
  equipmentRole: 'ranged',
  handing: '2-hand',
  bladeTrailColor: '#7dd3fc',
  identity: 'Semi-Sealed Assembly · Heavy Beam Rifle · Beam Caster (12 WT · 1 Open Mount + 1G)',
  lore: 'Monolithic crystal-focus heavy beam rifle delivering 12-charge piercing optical lances (12 WT, 1 open mount + 1G Resonance socket).',
  shotsPerChain: 12,
  damagePerShot: 10,
  chainDurationSec: 4.08,
  reloadDurationSec: 2.5,
  range: 122,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Prism Beam Lance', desc: '12-charge piercing crystal-focus beam lance (0.34s cadence).' },
    { name: 'Quick Prism', dmg: 31, cd: 4.4, heat: 14, desc: 'Fast narrow ray piercing aligned foes.' },
    { name: 'Sweeping Cut', dmg: 42, cd: 7.4, heat: 20, desc: 'Horizontal beam arc carving across a lane.' },
    { name: 'Refracted Step', dmg: 52, cd: 5.0, heat: 11, desc: 'Non-blocking backstep leaving a vertical light-burn line.' },
    { name: 'Prismatic Ramp', dmg: 66, cd: 12.0, heat: 28, desc: 'Sustained escalating-damage beam with pierceRemaining: 3.' },
  ],
});

/**
 * Canonical database definition for `wz800ArclightCannonWeapon` (`WZ-800 Arclight Cannon`, id `'wz800_arclight_cannon'`, `22 WT`, `0` Open Slots: `SEALED_MONOLITH` + `1G`).
 * Realigned to `Stellar Caster` — Heavy Siege Railcannon.
 */
export const wz800ArclightCannonWeapon = buildMagitechWeapon({
  id: 'wz800_arclight_cannon',
  code: 'WZ-800',
  name: 'WZ-800 Arclight Cannon',
  category: 'Casters',
  weaponClass: 'Stellar Caster',
  primaryDamageType: 'Beam',
  weightClass: 'heavy',
  explicitEquipWeight: 22,
  gripMode: '2H',
  architectureTier: 'SEALED_MONOLITH',
  openDomains: [],
  sealedDomains: {
    CONTACT: 'Hermetically sealed colossal railcannon focusing array',
    DELIVERY: 'Hermetically sealed arclight fusion capacitor monolith',
    REGULATION: 'Hermetically sealed thermal-null siege jacket',
  },
  action1Signature: 'Heavy Siege Railcannon: colossal horizontal starlight rail (+20% Armor DUR scour).',
  puristResonance: {
    triggerType: 'CORE_FEAT_CHAIN',
    targetId: 'C-04',
    effectSummary: 'C-04 Beam Artillery (Arcane Annihilation): While Anchored Focus is active, beam heat buildup is reduced by -15%.',
  },
  flavorText: 'Hermetically sealed Heavy Siege Railcannon (Stellar Caster, 0 open mounts + 1G).',
  loadoutSlots: ['Weapon 1'],
  equipmentRole: 'ranged',
  handing: '2-hand',
  bladeTrailColor: '#38bdf8',
  identity: 'Hermetically Sealed Monolith · Heavy Siege Railcannon · Stellar Caster (22 WT · 0 Open Mounts + 1G)',
  lore: 'Colossal hermetically sealed Stellar Caster railcannon delivering full-lane thermal fusion lances (+20% Armor DUR scour).',
  shotsPerChain: 8,
  damagePerShot: 12,
  chainDurationSec: 3.52,
  reloadDurationSec: 3.4,
  range: 152,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Colossal Railcannon Beam', desc: '8-charge colossal horizontal starlight rail (0.44s cadence, +20% Armor DUR scour).' },
    { name: 'Anchored Bore', dmg: 35, cd: 5.5, heat: 18, desc: 'High-THR piercing rail lance rewarding stationary firing.' },
    { name: 'Shock-Line Sweep', dmg: 47, cd: 8.8, heat: 24, desc: 'Linear blast-backed beam knocking back the entire corridor.' },
    { name: 'Braced Back-Blast', dmg: 58, cd: 6.0, heat: -10, dt: 'Pulse', desc: 'Non-blocking recoil vent slide discharging waste heat.' },
    { name: 'Singularity Bore', dmg: 74, cd: 14.5, heat: 36, desc: 'Peak-commit full-lane colossal beam boring through all targets.' },
  ],
});

// ─── BASE CUSTOMIZABLE CATALYST ─────────────────────────────────────────────

/**
 * Canonical database definition for `aetherCatalystWeapon` (`Sanctum Æther Catalyst`, id `'aether_catalyst'`, load `'light'`) — Resonant Grail-lattice catalyst auxiliary that channels reactor energy into Skill 4 & Skill 5 harmonic waves.
 */
export const aetherCatalystWeapon: WeaponDefinition = {
  id: 'aether_catalyst',
  name: 'Sanctum Æther Catalyst',
  category: 'Carriers & Munitions',
  weaponTier: 'customizable',
  class: 'Auxiliary Catalyst (Skill 4 & 5)',
  weaponClass: 'Catalyst',
  loadoutSlots: ['Aux 1', 'Aux 2'],
  equipmentRole: 'catalyst',
  handing: 'off-hand-only',
  weightClass: 'light',
  passiveShieldBonus: 10,
  bladeTrailColor: '#c084fc',
  description:
    'Resonant Grail-lattice catalyst auxiliary that channels reactor energy into Skill 4 & Skill 5 harmonic waves.',
  lore:
    'Carried by Sanctum Clerics and Wizards in the Side Hand or Auxiliary slot. Auxiliaries provide only Skill 4 and Skill 5, replacing those slots when active.',
  shotsPerChain: 4,
  damagePerShot: 10,
  chainDurationSec: 1.0,
  reloadDurationSec: 1.6,
  primaryDamageType: 'Wave',
  variantStripBase64: AETHER_CATALYST_STRIP,
  hardpointSprite: {
    base64: AETHER_CATALYST_STRIP,
    cellWidth: 16,
    cellHeight: 16,
    col: 0,
    row: 0,
    renderWidth: 12,
    renderHeight: 12,
    anchor: 'center',
    orientFromEast: true,
  },
  iconSprite: {
    base64: AETHER_CATALYST_STRIP,
    cellWidth: 16,
    cellHeight: 16,
    col: 0,
    row: 0,
    anchor: 'center',
  },
  isPlaceholderAsset: false,
  moveset: [
    {
      slot: 0,
      name: 'Catalyst Pulse',
      damageType: 'Wave',
      damageFamily: 'Energy',
      damage: 10,
      tellDurationSec: 0.08,
      actionDurationSec: 0.25,
      cooldownSec: 0,
      heatCost: 2,
      range: 80,
      description: 'Auxiliary focus node (Auxiliaries only expose Skill 4 and Skill 5).',
    },
    {
      slot: 1,
      name: 'Resonance Channel',
      damageType: 'Wave',
      damageFamily: 'Energy',
      damage: 12,
      tellDurationSec: 0.1,
      actionDurationSec: 0.28,
      cooldownSec: 2.0,
      heatCost: 4,
      range: 85,
      description: 'Auxiliary focus node (Auxiliaries only expose Skill 4 and Skill 5).',
    },
    {
      slot: 2,
      name: 'Harmonic Attune',
      damageType: 'Wave',
      damageFamily: 'Energy',
      damage: 14,
      tellDurationSec: 0.12,
      actionDurationSec: 0.3,
      cooldownSec: 3.0,
      heatCost: 6,
      range: 90,
      description: 'Auxiliary focus node (Auxiliaries only expose Skill 4 and Skill 5).',
    },
    {
      slot: 3,
      name: 'Aether Disruption Wave',
      damageType: 'Wave',
      damageFamily: 'Energy',
      damage: 22,
      tellDurationSec: 0.18,
      actionDurationSec: 0.35,
      cooldownSec: 4.5,
      heatCost: 12,
      range: 85,
      description: 'Channels reactor wave energy to bleed directly through shields, hitting frame durability.',
    },
    {
      slot: 4,
      name: 'Catalytic Overcharge',
      damageType: 'Wave',
      damageFamily: 'Energy',
      damage: 30,
      tellDurationSec: 0.3,
      actionDurationSec: 0.55,
      cooldownSec: 7.0,
      heatCost: 20,
      range: 95,
      description: 'Supercharges the catalyst lattice to release a wide-angle wave pulse that destabilizes barriers.',
    },
  ],
};
