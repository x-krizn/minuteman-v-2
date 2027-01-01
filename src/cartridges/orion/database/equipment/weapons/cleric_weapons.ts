/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { buildMagitechWeapon } from './builder';

// ─── CLERIC / SANCTUM LINEAGE MAGITECH PURIST RELICS (§3.3 & §4) ────────────

/**
 * Canonical database definition for `cl210SanctumMaceWeapon` (`CL-210 Sanctum Mace`, id `'cl210_sanctum_mace'`, `11 WT`, `1` Open Slot: `DELIVERY` + `1G`).
 * Preserved Legacy Epithet: `"this hallowed scepter"`.
 * Paired Specialist Stance: `Scepter & Ward` (`scepter_orb_specialist`, Tier II).
 */
export const cl210SanctumMaceWeapon = buildMagitechWeapon({
  id: 'cl210_sanctum_mace',
  code: 'CL-210',
  name: 'CL-210 Sanctum Mace',
  legacyEpithet: 'this hallowed scepter',
  category: 'Impact & Axes',
  weaponClass: 'Mace',
  primaryDamageType: 'Wave',
  adaptiveDamageTypes: ['Wave', 'Impact'],
  weightClass: 'medium',
  explicitEquipWeight: 11,
  gripMode: '1H',
  donorArchetypeLabel: 'Censer-Flail / Bell-Scepter',
  pairingNote: 'Paired with CL-150 Ward Mote.',
  allowOneHandGrip: true,
  architectureTier: 'SEMI_SEALED_ASSEMBLY',
  openDomains: ['DELIVERY'],
  sealedDomains: {
    CONTACT: 'Consecrated emitter crown',
    DELIVERY: null,
    REGULATION: 'Sealed reliquary harmonic core',
  },
  action1Signature: 'Choir Bell Triage: sweeping resonant chimes pulsing triage/healing waves on combo steps.',
  puristResonance: {
    triggerType: 'SPECIALIST_STANCE',
    targetId: 'scepter_orb_specialist',
    effectSummary: 'Scepter & Ward: Finisher sweeps pulse minor shield restoration while orbiting Ward Motes intercept fire.',
  },
  flavorText: 'Pilots revere this hallowed scepter — a censer-flail bell-mace pulsing resonant triage waves.',
  loadoutSlots: ['Weapon 1', 'Weapon 4'],
  equipmentRole: 'melee',
  handing: '1-hand',
  canBlock: true,
  supportPulseOnHit: { shieldRestore: 4, armorRestore: 3 },
  bladeTrailColor: '#a7f3d0',
  identity: 'Semi-Sealed Assembly · Censer-Flail / Bell-Scepter (11 WT · 1 Open Mount + 1G)',
  lore: 'Consecrated reliquary mace ringing sweeping resonant chimes that pulse triage and shield restoration on combo steps. Pilots revere "this hallowed scepter" of the border cathedrals.',
  shotsPerChain: 3,
  damagePerShot: 13,
  chainDurationSec: 1.05,
  reloadDurationSec: 0.55,
  range: 32,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Choir Bell Triage', desc: '3-step flanged swing combo (chop → bash → chop, 17/19/26 dmg) pulsing resonant triage waves on finisher.' },
    { name: 'Flanged Smash', dmg: 31, cd: 4.5, heat: 13, dt: 'Impact', desc: 'Stepping chop ignoring partial armor glance while releasing a shield-mending wave.' },
    { name: 'Armor-Dent Sweep', dmg: 42, cd: 5.0, heat: 14, dt: 'Wave', desc: 'Heavy lateral bell-chime sweep shredding Layer 2 DUR and mending +12 Shield.' },
    { name: 'Block', dmg: 52, cd: 0, heat: 3, isBlock: true, desc: 'Hold for sturdy 1H Boss-Bell Brace guard (0.34s Perfect Block window).' },
    { name: 'Choir Bell Slam', dmg: 66, cd: 8.5, heat: 22, desc: 'Grounded overhead slam emitting a tight impact shock ring (+22 Shield & +15 Armor).' },
  ],
});

/**
 * Canonical database definition for `cl150WardMoteWeapon` (`CL-150 Ward Mote`, id `'cl150_ward_mote'`, `6 WT`, `0` Open Slots: `SEALED_MONOLITH` + `1G`).
 * Paired Specialist Stance: `Scepter & Ward` (`scepter_orb_specialist`, Tier II).
 */
export const cl150WardMoteWeapon = buildMagitechWeapon({
  id: 'cl150_ward_mote',
  code: 'CL-150',
  name: 'CL-150 Ward Mote',
  category: 'Carriers & Munitions',
  weaponClass: 'Mote',
  primaryDamageType: 'Pulse',
  weightClass: 'light',
  explicitEquipWeight: 6,
  gripMode: 'DORSAL_CARRIER',
  architectureTier: 'SEALED_MONOLITH',
  openDomains: [],
  sealedDomains: {
    CONTACT: 'Hermetically sealed orbiting harmonic micro-shield motes',
    DELIVERY: 'Hermetically sealed grav-tether suspension array',
    REGULATION: 'Hermetically sealed sanctum resonance governor',
  },
  action1Signature: 'Orbiting harmonic micro-shields intercepting dispersed spell fire.',
  puristResonance: {
    triggerType: 'SPECIALIST_STANCE',
    targetId: 'scepter_orb_specialist',
    effectSummary: 'Scepter & Ward: Orbiting harmonic micro-shields intercept dispersed spell fire and restore barrier stability.',
  },
  flavorText: 'Hermetically sealed orbiting harmonic micro-shields (1G only) that intercept dispersed spell fire.',
  loadoutSlots: ['Aux 1', 'Aux 2'],
  equipmentRole: 'catalyst',
  handing: 'off-hand-only',
  passiveShieldBonus: 20,
  supportPulseOnHit: { shieldRestore: 10, armorRestore: 6 },
  bladeTrailColor: '#4ade80',
  identity: 'Hermetically Sealed Monolith · Scepter & Ward Mote (6 WT · 0 Open Mounts + 1G)',
  lore: 'Sanctum orbiting harmonic mote array sealed inside an unbroken crystal lattice (6 WT, 0 component slots + 1G Resonance socket).',
  shotsPerChain: 4,
  damagePerShot: 10,
  chainDurationSec: 0.95,
  reloadDurationSec: 1.5,
  range: 72,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Orbiting Micro-Shield Intercept', desc: 'Orbiting harmonic motes intercept dispersed spell fire and pulse 10 Pulse damage.' },
    { name: 'Sanctum Cleanse Mote', dmg: 16, cd: 4.5, heat: 8, desc: 'Purifies hazard buildup and restores +18 Shield.' },
    { name: 'Harmonic Triage Orbit', dmg: 18, cd: 5.0, heat: 10, desc: 'Mends +16 Armor Durability via tethered ward motes.' },
    { name: 'Aegis Triage Wave', dmg: 18, cd: 6.0, heat: 10, dt: 'Wave', desc: 'Emits a harmonic restoration wave (+20 Shield & +16 Armor) while pushing back foes.' },
    { name: 'Sanctum Renewal Chorus', dmg: 28, cd: 8.5, heat: 18, dt: 'Wave', desc: 'Full-field mote burst restoring +30 Shield & +24 Armor and staggering nearby threats.' },
  ],
});

/**
 * Canonical database definition for `cl500AbsolutionWeapon` (`CL-500 Absolution`, id `'cl500_absolution'`, `11 WT`, `1` Open Slot: `REGULATION` + `1G`).
 * Realigned to `Wave Caster` — Wave-Emitter Shotgun / Rifle.
 */
export const cl500AbsolutionWeapon = buildMagitechWeapon({
  id: 'cl500_absolution',
  code: 'CL-500',
  name: 'CL-500 Absolution',
  legacyEpithet: 'Grace Edge',
  category: 'Casters',
  weaponClass: 'Wave Caster',
  primaryDamageType: 'Wave',
  weightClass: 'medium',
  explicitEquipWeight: 11,
  gripMode: '2H',
  architectureTier: 'SEMI_SEALED_ASSEMBLY',
  openDomains: ['REGULATION'],
  sealedDomains: {
    CONTACT: 'Consecrated purification wave diffuser (Grace Edge core)',
    DELIVERY: 'Sealed heartwell harmonic focus chamber',
    REGULATION: null,
  },
  action1Signature: 'Wave-Emitter Shotgun / Rifle: horizontal crescent wave crests restoring ally/self shields.',
  puristResonance: {
    triggerType: 'CORE_FEAT_CHAIN',
    targetId: 'C-18',
    effectSummary: 'C-18 Harmonic Triage (Mass Restoration): Crescent waves restore ally and self shields along their sweep.',
  },
  flavorText: 'Wave-Emitter rifle carrying the consecrated Grace Edge diffuser core.',
  loadoutSlots: ['Weapon 2'],
  equipmentRole: 'ranged',
  handing: '2-hand',
  bladeTrailColor: '#86efac',
  identity: 'Semi-Sealed Assembly · Wave-Emitter Rifle · Wave Caster (11 WT · 1 Open Mount + 1G)',
  lore: 'Sanctum wave-emitter rifle housing the consecrated "Grace Edge" diffuser core. Fires horizontal crescent waves that push back foes and mend shields.',
  shotsPerChain: 12,
  damagePerShot: 10,
  chainDurationSec: 4.08,
  reloadDurationSec: 2.5,
  range: 98,
  supportPulseOnHit: { shieldRestore: 4, heatVent: 2 },
  isPlaceholderAsset: false,
  skills: [
    { name: 'Sanctified Crescent Wave', desc: '12-charge horizontal crescent wave crest (0.34s cadence, +4 Shield / -2 Heat per hit).' },
    { name: 'Sanctified Slice', dmg: 31, cd: 4.4, heat: 12, dt: 'Wave', desc: 'Corridor-clearing crescent crest restoring 14 Shield.' },
    { name: 'Double-Crest Push', dmg: 42, cd: 7.4, heat: 18, dt: 'Wave', desc: '2 knockback horizontal waves stabilizing shield harmonics.' },
    { name: 'Undertow Step', dmg: 52, cd: 5.0, heat: 11, dt: 'Wave', desc: 'Non-blocking backstep pushing a low repulsion wave forward.' },
    { name: 'Absolution Surge', dmg: 66, cd: 12.0, heat: 26, dt: 'Wave', desc: 'Massive 26px wavefront sweeping the entire corridor.' },
  ],
});
