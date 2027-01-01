/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { buildMagitechWeapon } from './builder';

// ─── EXPANDED MAGITECH RANGED ARSENAL (6 NEW CASTERS · REUSES EXISTING SPRITES) ───

/**
 * Canonical database definition for `sr910LongshotWeapon` (`SR-910 Longshot`, id `'sr910_longshot'`, `16 WT`, `1` Open Slot: `REGULATION` + `1G`).
 * Anti-Materiel Kinetic Sniper (`Bolt Caster` — single heavy high-velocity bolt, `shotsPerChain: 6`).
 */
export const sr910LongshotWeapon = buildMagitechWeapon({
  id: 'sr910_longshot',
  code: 'SR-910',
  name: 'SR-910 Longshot',
  category: 'Casters',
  weaponClass: 'Bolt Caster',
  primaryDamageType: 'Pierce',
  weightClass: 'heavy',
  explicitEquipWeight: 16,
  gripMode: '2H',
  architectureTier: 'SEMI_SEALED_ASSEMBLY',
  openDomains: ['REGULATION'],
  sealedDomains: {
    CONTACT: 'Stabilized anti-materiel kinetic barrel',
    DELIVERY: 'Long-stroke magnetic sabot rail',
    REGULATION: null,
  },
  action1Signature: 'Anti-Materiel Kinetic Sniper: single heavy high-velocity bolt (shotsPerChain: 6).',
  puristResonance: {
    triggerType: 'CORE_FEAT_CHAIN',
    targetId: 'C-03',
    effectSummary: 'C-03 Stealth Sniper (Phantom Sniper): Stationary shots widen sweetspot range and amplify anti-materiel pierce.',
  },
  flavorText: 'Anti-Materiel Kinetic Sniper firing heavy high-velocity sabot bolts with piercing sonic wakes.',
  loadoutSlots: ['Weapon 3'],
  equipmentRole: 'ranged',
  handing: '2-hand',
  bladeTrailColor: '#f8fafc',
  identity: 'Semi-Sealed Assembly · Anti-Materiel Kinetic Sniper · Bolt Caster (16 WT · 1 Open Mount + 1G)',
  lore: 'Heavy anti-materiel bolt caster engineered to punch through thick frontline plating and layered shields from extreme range (16 WT, 1 open mount + 1G).',
  shotsPerChain: 6,
  damagePerShot: 12,
  chainDurationSec: 2.64,
  reloadDurationSec: 2.9,
  range: 152,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Anti-Materiel Bolt', desc: '6-round heavy high-velocity kinetic bolt magazine (0.44s cadence, strong pierce and wake).' },
    { name: 'Optics Lock', dmg: 35, cd: 5.0, heat: 15, desc: 'Brief paint shot widening sweetspot and adding +THR pierce.' },
    { name: 'Armor-Seam Piercer', dmg: 47, cd: 8.0, heat: 20, desc: 'Heavy sabot penetrator (+6 THR armor pierce).' },
    { name: 'Braced Disengage', dmg: 58, cd: 5.6, heat: 13, desc: 'Non-blocking recoil back-slide firing a stopping slug.' },
    { name: 'Over-Pressure Rail', dmg: 74, cd: 13.5, heat: 30, desc: 'Extreme-velocity rail bolt (pierceRemaining: 3+, high J knockback).' },
  ],
});

/**
 * Canonical database definition for `vx700GhostRailWeapon` (`VX-700 Ghost Rail`, id `'vx700_ghost_rail'`, `14 WT`, `1` Open Slot: `REGULATION` + `1G`).
 * Stealth / Phase Beam Sniper (`Beam Caster` — thin instant beam lance bypassing L1 shields, `shotsPerChain: 6`).
 */
export const vx700GhostRailWeapon = buildMagitechWeapon({
  id: 'vx700_ghost_rail',
  code: 'VX-700',
  name: 'VX-700 Ghost Rail',
  category: 'Casters',
  weaponClass: 'Beam Caster',
  primaryDamageType: 'Beam',
  weightClass: 'medium',
  explicitEquipWeight: 14,
  gripMode: '2H',
  architectureTier: 'SEMI_SEALED_ASSEMBLY',
  openDomains: ['REGULATION'],
  sealedDomains: {
    CONTACT: 'Phase-collimated ghost aperture',
    DELIVERY: 'Thermal-null coherent railcore',
    REGULATION: null,
  },
  action1Signature: 'Stealth / Phase Beam Sniper: thin instant 44–46px beam lance (shotsPerChain: 6, bypasses L1 shields).',
  puristResonance: {
    triggerType: 'CORE_FEAT_CHAIN',
    targetId: 'C-03',
    effectSummary: 'C-03 Stealth Sniper (Phantom Sniper): Phase beams bypass Layer 1 shields and gain +20% ambush bonus from stealth.',
  },
  flavorText: 'Stealth phase beam sniper threading coherent 45px ghost lances straight through energy barriers.',
  loadoutSlots: ['Weapon 3'],
  equipmentRole: 'ranged',
  handing: '2-hand',
  bladeTrailColor: '#67e8f9',
  identity: 'Semi-Sealed Assembly · Stealth Phase Beam Sniper · Beam Caster (14 WT · 1 Open Mount + 1G)',
  lore: 'Experimental phase-collimated beam sniper whose thin instant ray slips past Layer 1 shields to strike armor and frame joints directly (14 WT, 1 open mount + 1G).',
  shotsPerChain: 6,
  damagePerShot: 10,
  chainDurationSec: 2.04,
  reloadDurationSec: 2.7,
  range: 150,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Ghost Beam Lance', desc: '6-charge thin instant 45px phase beam bypassing Layer 1 shields (0.34s cadence).' },
    { name: 'Phase Sight', dmg: 31, cd: 4.8, heat: 14, desc: 'Precision beam dealing bonus damage vs unaware or shielded targets.' },
    { name: 'Lance Through-Shot', dmg: 42, cd: 7.8, heat: 19, desc: 'Phase-tuned ray bypassing L1 shields and piercing cover.' },
    { name: 'Ghost Slide', dmg: 52, cd: 5.0, heat: 10, desc: 'Non-blocking thermal-null lateral/back slip.' },
    { name: 'Ghost Rail Execution', dmg: 66, cd: 12.6, heat: 27, desc: 'Full-lane weakpoint/ambush phase beam carving through shields.' },
  ],
});

/**
 * Canonical database definition for `m520SiegeMortarWeapon` (`M-520 Siege Mortar`, id `'m520_siege_mortar'`, `20 WT`, `1` Open Slot: `REGULATION` + `1G`).
 * Shoulder Howitzer (`Meteoric Caster` — high-arc cover-clearing bolides, airburst cluster & 3-shell creeping barrage).
 */
export const m520SiegeMortarWeapon = buildMagitechWeapon({
  id: 'm520_siege_mortar',
  code: 'M-520',
  name: 'M-520 Siege Mortar',
  category: 'Casters',
  weaponClass: 'Meteoric Caster',
  primaryDamageType: 'Blast',
  weightClass: 'heavy',
  explicitEquipWeight: 20,
  gripMode: '2H',
  architectureTier: 'SEMI_SEALED_ASSEMBLY',
  openDomains: ['REGULATION'],
  sealedDomains: {
    CONTACT: 'Reinforced shoulder-mounted howitzer barrel',
    DELIVERY: 'High-arc ballistic siege loader',
    REGULATION: null,
  },
  action1Signature: 'Shoulder Howitzer: high-arc cover-clearing bolide shells with instant blast impact.',
  puristResonance: {
    triggerType: 'SPECIALIST_STANCE',
    targetId: 'artillery_battery_specialist',
    effectSummary: 'Bombardier Fire-Mission: Direct mortar impacts paint zones for +15% dorsal ordnance lock speed.',
  },
  flavorText: 'Shoulder-mounted siege howitzer lobbing high-arc explosive bolides clean over shields and barricades.',
  loadoutSlots: ['Weapon 1', 'Weapon 2'],
  equipmentRole: 'ranged',
  handing: '2-hand',
  bladeTrailColor: '#f97316',
  identity: 'Semi-Sealed Assembly · Shoulder Howitzer · Meteoric Caster (20 WT · 1 Open Mount + 1G)',
  lore: 'Artillery-grade shoulder howitzer built to lob high-arc explosive shells over fortifications, featuring airburst cluster munitions and creeping barrages (20 WT, 1 open mount + 1G).',
  shotsPerChain: 8,
  damagePerShot: 12,
  chainDurationSec: 3.52,
  reloadDurationSec: 3.3,
  range: 142,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Howitzer Bolide', desc: '8-shell high-arc cover-clearing bolide magazine (0.44s cadence, instant blast impact).' },
    { name: 'Direct Mortar Shell', dmg: 35, cd: 5.4, heat: 17, desc: 'Heavy high-arc shell cratering entrenched squads.' },
    { name: 'Airburst Cluster', dmg: 47, cd: 8.6, heat: 23, desc: 'Splits overhead into 3 explosive sub-shells raining over cover.' },
    { name: 'Recoil Vent Hop', dmg: 58, cd: 5.8, heat: 14, desc: 'Non-blocking back-blast hop dropping a smoke/ember shell.' },
    { name: 'Creeping Artillery Barrage', dmg: 74, cd: 14.0, heat: 32, desc: '3-shell advancing line barrage shredding Layer 2 DUR.' },
  ],
});

/**
 * Canonical database definition for `cl850TempestWeapon` (`CL-850 Tempest`, id `'cl850_tempest'`, `19 WT`, `1` Open Slot: `REGULATION` + `1G`).
 * Area-Denial Storm Projector (`Meteoric Caster` — storm-pod slag/static clouds, slow/DoT squall, drifting wall, Eye of the Tempest pull).
 */
export const cl850TempestWeapon = buildMagitechWeapon({
  id: 'cl850_tempest',
  code: 'CL-850',
  name: 'CL-850 Tempest',
  category: 'Casters',
  weaponClass: 'Meteoric Caster',
  primaryDamageType: 'Pulse',
  weightClass: 'heavy',
  explicitEquipWeight: 19,
  gripMode: '2H',
  architectureTier: 'SEMI_SEALED_ASSEMBLY',
  openDomains: ['REGULATION'],
  sealedDomains: {
    CONTACT: 'Atmospheric ionizer storm bell',
    DELIVERY: 'Condensed squall-pod chamber',
    REGULATION: null,
  },
  action1Signature: 'Area-Denial Storm Projector: high-arc bolide storm-pod (~2.0s slag/static cloud).',
  puristResonance: {
    triggerType: 'CORE_FEAT_CHAIN',
    targetId: 'C-18',
    effectSummary: 'C-18 Harmonic Triage: Standing near friendly storm clouds disrupts enemy shield regen inside the squall.',
  },
  flavorText: 'Area-denial storm projector seeding lingering static squall clouds and inward-pulling tempests.',
  loadoutSlots: ['Weapon 2'],
  equipmentRole: 'ranged',
  handing: '2-hand',
  bladeTrailColor: '#818cf8',
  identity: 'Semi-Sealed Assembly · Area-Denial Storm Projector · Meteoric Caster (19 WT · 1 Open Mount + 1G)',
  lore: 'Atmospheric storm projector launching condensed ionization pods that burst into crackling area-denial clouds and drifting squall lines (19 WT, 1 open mount + 1G).',
  shotsPerChain: 8,
  damagePerShot: 12,
  chainDurationSec: 3.52,
  reloadDurationSec: 3.3,
  range: 136,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Tempest Storm Pod', desc: '8-pod high-arc storm projector (0.44s cadence) leaving a ~2.0s static/slag hazard cloud.' },
    { name: 'Squall Seed', dmg: 35, cd: 5.5, heat: 16, desc: 'Seeds a ~4.0s slowing static DoT ring denying key lanes.' },
    { name: 'Stormfront Line', dmg: 47, cd: 8.8, heat: 23, desc: '2 pods bridging into a drifting wall of crackling static.' },
    { name: 'Updraft Disengage', dmg: 58, cd: 5.6, heat: 13, desc: 'Non-blocking hop leaving a static veil cloud behind.' },
    { name: 'Eye of the Tempest', dmg: 74, cd: 14.2, heat: 32, desc: 'Large ~6.0s lingering storm cloud pulling enemies inward while dealing DoT.' },
  ],
});

/**
 * Canonical database definition for `arc900NovaHowitzerWeapon` (`ARC-900 Nova Howitzer`, id `'arc900_nova_howitzer'`, `21 WT`, `0` Open Slots: `SEALED_MONOLITH` + `1G`).
 * Plasma Artillery Cannon (`Nova Caster` — slow heavy nova orbs that pull/implode enemies inward before 360° crater detonation).
 */
export const arc900NovaHowitzerWeapon = buildMagitechWeapon({
  id: 'arc900_nova_howitzer',
  code: 'ARC-900',
  name: 'ARC-900 Nova Howitzer',
  category: 'Casters',
  weaponClass: 'Nova Caster',
  primaryDamageType: 'Wave',
  weightClass: 'heavy',
  explicitEquipWeight: 21,
  gripMode: '2H',
  architectureTier: 'SEALED_MONOLITH',
  openDomains: [],
  sealedDomains: {
    CONTACT: 'Hermetically sealed implosion plasma ring muzzle',
    DELIVERY: 'Hermetically sealed gravity-well orb accelerator',
    REGULATION: 'Hermetically sealed nova containment monolith',
  },
  action1Signature: 'Plasma Artillery Cannon: slow heavy nova_orb pulling enemies inward before a 360° crater ring.',
  puristResonance: {
    triggerType: 'CORE_FEAT_CHAIN',
    targetId: 'C-04',
    effectSummary: 'C-04 Beam Artillery: Stationary shots enlarge the implosion pull radius and crater detonation wave.',
  },
  flavorText: 'Hermetically sealed plasma artillery cannon firing slow gravity-tugging nova orbs (0 open mounts + 1G).',
  loadoutSlots: ['Weapon 1'],
  equipmentRole: 'ranged',
  handing: '2-hand',
  bladeTrailColor: '#c084fc',
  identity: 'Hermetically Sealed Monolith · Plasma Artillery Cannon · Nova Caster (21 WT · 0 Open Mounts + 1G)',
  lore: 'Heavy monolithic nova artillery cannon launching slow ringed plasma spheres that yank enemies inward before detonating in a massive 360° crater ring.',
  shotsPerChain: 10,
  damagePerShot: 11,
  chainDurationSec: 4.4,
  reloadDurationSec: 3.3,
  range: 104,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Implosion Nova Orb', desc: '10-charge slow heavy nova_orb pulling nearby foes inward before a 360° detonation.' },
    { name: 'Gravity Tether Sphere', dmg: 35, cd: 5.4, heat: 16, desc: 'Slow sphere dragging targets tightly toward its flight path.' },
    { name: 'Collapse Well', dmg: 47, cd: 8.6, heat: 23, desc: 'Heavy implosion orb erupting into a wide crater shock ring.' },
    { name: 'Phase-Nova Vent', dmg: 58, cd: 6.0, heat: -12, dt: 'Wave', desc: 'Non-blocking radial pulse venting -12 Heat while clearing close range.' },
    { name: 'Supernova Howitzer', dmg: 74, cd: 14.0, heat: 33, desc: 'Massive gravity-pull orb detonating in an oversized 360° plasma crater.' },
  ],
});

/**
 * Canonical database definition for `arc950StarfallWeapon` (`ARC-950 Starfall`, id `'arc950_starfall'`, `22 WT`, `0` Open Slots: `SEALED_MONOLITH` + `1G`).
 * Orbital Meteor Designator (`Stellar Caster` — ground-paint ping calling delayed compact sky-bolides with ~0.5s telegraph).
 */
export const arc950StarfallWeapon = buildMagitechWeapon({
  id: 'arc950_starfall',
  code: 'ARC-950',
  name: 'ARC-950 Starfall',
  category: 'Casters',
  weaponClass: 'Stellar Caster',
  primaryDamageType: 'Beam',
  weightClass: 'heavy',
  explicitEquipWeight: 22,
  gripMode: '2H',
  architectureTier: 'SEALED_MONOLITH',
  openDomains: [],
  sealedDomains: {
    CONTACT: 'Hermetically sealed orbital telemetry laser designator',
    DELIVERY: 'Hermetically sealed sky-bolide beacon relay',
    REGULATION: 'Hermetically sealed stellar capacitor core',
  },
  action1Signature: 'Orbital Meteor Designator: ground-paint ping calling delayed compact sky-bolide (~0.5s telegraph).',
  puristResonance: {
    triggerType: 'CORE_FEAT_CHAIN',
    targetId: 'C-04',
    effectSummary: 'C-04 Beam Artillery: Stationary target painting tightens telegraph delay and amplifies meteor stagger.',
  },
  flavorText: 'Hermetically sealed Orbital Meteor Designator painting delayed sky-bolide strikes (0 open mounts + 1G).',
  loadoutSlots: ['Weapon 1'],
  equipmentRole: 'ranged',
  handing: '2-hand',
  bladeTrailColor: '#fde047',
  identity: 'Hermetically Sealed Monolith · Orbital Meteor Designator · Stellar Caster (22 WT · 0 Open Mounts + 1G)',
  lore: 'Ancient orbital telemetry designator painting ground reticles to summon delayed sky-bolides and devastating multi-meteor showers (22 WT, 0 open mounts + 1G).',
  shotsPerChain: 8,
  damagePerShot: 12,
  chainDurationSec: 3.52,
  reloadDurationSec: 3.5,
  range: 156,
  isPlaceholderAsset: false,
  skills: [
    { name: 'Orbital Designator Ping', desc: '8-charge ground-paint ping calling a delayed compact sky-bolide (~0.5s telegraph).' },
    { name: 'Falling Star', dmg: 35, cd: 5.5, heat: 18, desc: 'Single vertical meteor strike with heavy DUR shred.' },
    { name: 'Twin-Comet Bracket', dmg: 47, cd: 8.8, heat: 24, desc: '2 staggered orbital drop zones bracketing moving targets.' },
    { name: 'Flare-Step', dmg: 58, cd: 6.0, heat: 13, desc: 'Non-blocking recoil back-slide dropping an orbital warning ring.' },
    { name: 'Meteor Shower', dmg: 74, cd: 14.5, heat: 36, desc: 'Calls 4–5 delayed heavy meteors with wide J stagger.' },
  ],
});
