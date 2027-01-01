/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WeaponDefinition } from '../../../types';
import {
  caster_arc,
  caster_beam,
  caster_blast,
  caster_bolt,
  caster_meteoric,
  caster_nova,
  caster_pulse,
  caster_stellar,
  caster_wave,
  launcher_bandolier,
  launcher_battery,
  launcher_kaad,
  launcher_pangao,
  launcher_plumbata,
  launcher_quiver,
  launcher_rack,
  launcher_sheaf,
  launcher_yebira,
} from './base_sprites';
import { buildCustomizableWeapon } from './builder';

// ============================================================================
// CATEGORY 3: CASTERS (01–09)
// ============================================================================

/**
 * 01. Bolt Caster — Baseline precision repeater firing rapid condensed kinetic bolts.
 */
export const caster01BoltWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'caster_01_bolt',
  name: 'Bolt Caster',
  category: 'Casters',
  archetypeNumber: '01',
  description:
    'A baseline precision repeater built around a direct-channel focal barrel. Highest sustained fire rate and tightest wake with lowest heat per shot.',
  equipmentRole: 'ranged',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 94,
  shotsPerChain: 20,
  damagePerShot: 9,
  chainDuration: 5.2,
  reloadDuration: 2.2,
  canBlock: false,
  spriteStripBase64: caster_bolt,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Condensed Bolt Stream', description: '20-bolt rapid repeater stream (0.26s cadence). Lowest heat per shot; manual reload [X] double-tap.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Snap Burst', description: 'Rapid 3-bolt linear burst with tight recoil.', damageMultiplier: 1.03, rangeMultiplier: 1.05, cooldown: 3.8, energyCost: 12 },
    { slot: 3, name: 'Tri-Needle Fan', description: 'Spread of 3 fast bolts tuned for dodging foes.', damageMultiplier: 1.35, rangeMultiplier: 1.15, cooldown: 6.8, energyCost: 18 },
    { slot: 4, name: 'Slide-Fire', description: 'Non-blocking evasive lateral slip firing 2 tracking bolts.', damageMultiplier: 0.9, rangeMultiplier: 0.9, cooldown: 4.5, energyCost: 10 },
    { slot: 5, name: 'Mag-Dump Stream', description: 'Rapid 6-bolt stream with +4 THR armor pierce.', damageMultiplier: 2.1, rangeMultiplier: 1.2, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 02. Beam Caster — Line-piercing lance checking collision along full ray segments.
 */
export const caster02BeamWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'caster_02_beam',
  name: 'Beam Caster',
  category: 'Casters',
  archetypeNumber: '02',
  description:
    'A line-piercing collimated emitter sustaining coherent thermal lances. Rewards lining up corridors with full-ray penetration.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Beam',
  range: 120,
  shotsPerChain: 12,
  damagePerShot: 10,
  chainDuration: 4.08,
  reloadDuration: 2.5,
  canBlock: false,
  spriteStripBase64: caster_beam,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Collimated Ray', description: '12-charge piercing thermal beam lance (0.34s cadence). Checks collision along the full 30–46px ray.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Quick Lance', description: 'Instant thin piercing ray along a tight lane.', damageMultiplier: 1.0, rangeMultiplier: 1.1, cooldown: 4.4, energyCost: 13 },
    { slot: 3, name: 'Twin-Prism Sweep', description: 'Sweeping 2-pass line beam carving through aligned rows.', damageMultiplier: 1.35, rangeMultiplier: 1.25, cooldown: 7.4, energyCost: 19 },
    { slot: 4, name: 'Refracted Step', description: 'Non-blocking backstep leaving a short vertical light-burn strip.', damageMultiplier: 0.85, rangeMultiplier: 0.8, cooldown: 5.0, energyCost: 11 },
    { slot: 5, name: 'Collimated Ray Overcharge', description: 'High-energy sustained beam with pierceRemaining: 3.', damageMultiplier: 2.13, rangeMultiplier: 1.35, cooldown: 12.0, energyCost: 26 },
  ],
});

/**
 * 03. Arc Caster — Crowd-jumping coil discharging zig-zag chain lightning.
 */
export const caster03ArcWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'caster_03_arc',
  name: 'Arc Caster',
  category: 'Casters',
  archetypeNumber: '03',
  description:
    'A crowd-jumping conductive coil firing zig-zag lightning that leaps between clustered hostiles and destabilizes energy shields.',
  equipmentRole: 'ranged',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pulse',
  range: 88,
  shotsPerChain: 14,
  damagePerShot: 10,
  chainDuration: 4.76,
  reloadDuration: 2.4,
  canBlock: false,
  spriteStripBase64: caster_arc,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Forked Arc Discharge', description: '14-charge chain-jumping lightning coil (0.34s cadence, chainCount: 2..4 across clustered foes).', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Static Snap', description: 'Fast jumping arc (chainCount: 3) disrupting energy shields.', damageMultiplier: 1.0, rangeMultiplier: 1.1, cooldown: 4.0, energyCost: 13 },
    { slot: 3, name: 'Forked Overload', description: 'Heavy lightning bolt (chainCount: 4) stripping Layer 1 shields.', damageMultiplier: 1.35, rangeMultiplier: 1.15, cooldown: 7.0, energyCost: 18 },
    { slot: 4, name: 'Polarity Hop', description: 'Non-blocking micro-backstep zapping nearby rushers with an arc ring.', damageMultiplier: 0.9, rangeMultiplier: 0.8, cooldown: 4.5, energyCost: 10 },
    { slot: 5, name: 'Tempest Conduit', description: 'High-voltage 3-arc chain barrage jumping across rooms.', damageMultiplier: 2.13, rangeMultiplier: 1.25, cooldown: 11.5, energyCost: 25 },
  ],
});

/**
 * 04. Pulse Caster — Shield-tuned acoustic resonator firing concentric rings.
 */
export const caster04PulseWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'caster_04_pulse',
  name: 'Pulse Caster',
  category: 'Casters',
  archetypeNumber: '04',
  description:
    'A shield-tuned resonator firing concentric acoustic rings designed for Layer 1 shield pressure and nimble glide-casting.',
  equipmentRole: 'ranged',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pulse',
  range: 90,
  shotsPerChain: 16,
  damagePerShot: 9,
  chainDuration: 4.16,
  reloadDuration: 2.3,
  canBlock: false,
  spriteStripBase64: caster_pulse,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Staccato Pulse', description: '16-charge concentric acoustic ring emitter (0.26s cadence). Built for Layer 1 shield pressure.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Harmonic Ping', description: 'Crisp medium ring dealing elevated Layer 1 shield damage.', damageMultiplier: 1.03, rangeMultiplier: 1.1, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Echo Doublet', description: 'Paired concentric rings expanding slightly in flight.', damageMultiplier: 1.35, rangeMultiplier: 1.15, cooldown: 6.8, energyCost: 18 },
    { slot: 4, name: 'Concussive Repulse', description: 'Non-blocking close 360° acoustic push wave venting -6 Heat.', damageMultiplier: 0.9, rangeMultiplier: 0.8, cooldown: 4.8, energyCost: 11 },
    { slot: 5, name: 'Resonance Cascade', description: '3-ring rapid escalation shattering Layer 1 shields.', damageMultiplier: 2.1, rangeMultiplier: 1.25, cooldown: 11.2, energyCost: 24 },
  ],
});

/**
 * 05. Wave Caster — Lane-sweeping crescent crest projector pushing back squads.
 */
export const caster05WaveWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'caster_05_wave',
  name: 'Wave Caster',
  category: 'Casters',
  archetypeNumber: '05',
  description:
    'A wide-aperture diffuser unleashing horizontal crescent waves that pierce and shove entire infantry corridors backward.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Wave',
  range: 98,
  shotsPerChain: 12,
  damagePerShot: 10,
  chainDuration: 4.08,
  reloadDuration: 2.5,
  canBlock: false,
  spriteStripBase64: caster_wave,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Horizon Crest', description: '12-charge wide horizontal crescent wave (0.34s cadence, pierce 1..4) sweeping corridors.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Tidal Slice', description: 'Wide crescent wave clearing tight corridors.', damageMultiplier: 1.0, rangeMultiplier: 1.1, cooldown: 4.4, energyCost: 13 },
    { slot: 3, name: 'Double Crest', description: 'Back-to-back horizontal waves with pierce: 3.', damageMultiplier: 1.35, rangeMultiplier: 1.2, cooldown: 7.5, energyCost: 20 },
    { slot: 4, name: 'Undertow Backstep', description: 'Non-blocking evasive hop pushing a low repulsion wave forward.', damageMultiplier: 0.85, rangeMultiplier: 0.85, cooldown: 5.0, energyCost: 12 },
    { slot: 5, name: 'Sovereign Surge', description: 'Massive expanding 26px crescent wave with high J knockback.', damageMultiplier: 2.13, rangeMultiplier: 1.3, cooldown: 12.2, energyCost: 27 },
  ],
});

/**
 * 06. Blast Caster — Concussive grenadier firing pressurized explosive canisters.
 */
export const caster06BlastWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'caster_06_blast',
  name: 'Blast Caster',
  category: 'Casters',
  archetypeNumber: '06',
  description:
    'A concussive grenadier nozzle firing pressurized blast shells with compact splash craters and heavy Layer 2 DUR shred.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Blast',
  range: 86,
  shotsPerChain: 10,
  damagePerShot: 11,
  chainDuration: 3.4,
  reloadDuration: 2.7,
  canBlock: false,
  spriteStripBase64: caster_blast,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Compression Shell', description: '10-round pressurized blast canister magazine (0.34s cadence). Splash craters shred Layer 2 DUR.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Pop Shell', description: 'Quick low-arc canister with crisp knockback.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 4.6, energyCost: 14 },
    { slot: 3, name: 'Breach Canister', description: 'High-DUR-shred explosive shell cracking shields.', damageMultiplier: 1.35, rangeMultiplier: 1.15, cooldown: 7.8, energyCost: 20 },
    { slot: 4, name: 'Blast-Jump Retreat', description: 'Non-blocking recoil back-hop detonating a shell at your feet.', damageMultiplier: 1.0, rangeMultiplier: 0.75, cooldown: 5.0, energyCost: 12 },
    { slot: 5, name: 'Cluster Mortar', description: 'Primary shell splitting into 3 explosive micro-blasts.', damageMultiplier: 2.13, rangeMultiplier: 1.25, cooldown: 12.5, energyCost: 28 },
  ],
});

/**
 * 07. Nova Caster — Orbital detonator firing slow spheres that expand into 360° rings.
 */
export const caster07NovaWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'caster_07_nova',
  name: 'Nova Caster',
  category: 'Casters',
  archetypeNumber: '07',
  description:
    'An orbital detonator matrix firing slow, ringed plasma spheres that pull nearby foes and erupt into radial 360° pressure rings.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Wave',
  range: 78,
  shotsPerChain: 10,
  damagePerShot: 11,
  chainDuration: 4.4,
  reloadDuration: 3.0,
  canBlock: false,
  spriteStripBase64: caster_nova,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Radial Core Pulse', description: '10-charge ringed nova sphere emitter (0.44s cadence) expanding into 360° pressure rings.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Orbiting Sphere', description: 'Slow-traveling ringed orb pulsing once mid-flight.', damageMultiplier: 0.97, rangeMultiplier: 1.1, cooldown: 5.0, energyCost: 15 },
    { slot: 3, name: 'Implosion Orb', description: 'Gravity-tugging nova sphere pulling nearby foes inward.', damageMultiplier: 1.31, rangeMultiplier: 1.15, cooldown: 8.4, energyCost: 22 },
    { slot: 4, name: 'Phase-Nova Vent', description: 'Non-blocking stationary 360° radial pulse venting -12 Heat.', damageMultiplier: 0.7, rangeMultiplier: 0.7, cooldown: 5.5, energyCost: 12 },
    { slot: 5, name: 'Supernova Core', description: 'Heavy slow orb detonating in a massive 360° crater ring.', damageMultiplier: 2.06, rangeMultiplier: 1.35, cooldown: 13.5, energyCost: 30 },
  ],
});

/**
 * 08. Meteoric Caster — Parabolic siege mortar lobbing molten bolides over shields.
 */
export const caster08MeteoricWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'caster_08_meteoric',
  name: 'Meteoric Caster',
  category: 'Casters',
  archetypeNumber: '08',
  description:
    'A parabolic siege mortar lobbing high-arc molten bolides (lobVz: 24) that soar cleanly over shields and cover to crater on impact.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Blast',
  range: 132,
  shotsPerChain: 8,
  damagePerShot: 12,
  chainDuration: 3.52,
  reloadDuration: 3.2,
  canBlock: false,
  spriteStripBase64: caster_meteoric,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Molten Bolide', description: '8-shell high-arc molten bolide launcher (0.44s cadence, lobVz: 24) soaring over shields.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Lobbed Cinder', description: 'Single high-arc bolide clearing low cover and shield walls.', damageMultiplier: 0.97, rangeMultiplier: 1.15, cooldown: 5.4, energyCost: 16 },
    { slot: 3, name: 'Scorch Crater', description: 'Heavy molten shell leaving a brief shockwave hazard on impact.', damageMultiplier: 1.31, rangeMultiplier: 1.25, cooldown: 8.8, energyCost: 23 },
    { slot: 4, name: 'Flare Hop', description: 'Non-blocking evasive back-hop dropping a blinding ember puff.', damageMultiplier: 0.85, rangeMultiplier: 0.7, cooldown: 5.5, energyCost: 12 },
    { slot: 5, name: 'Starfall Barrage', description: 'High-arc 3-bolide mortar rain crushing clustered targets.', damageMultiplier: 2.06, rangeMultiplier: 1.4, cooldown: 14.0, energyCost: 30 },
  ],
});

/**
 * 09. Stellar Caster — Hyper-heavy focal cannon delivering peak single-shot penetration.
 */
export const caster09StellarWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'caster_09_stellar',
  name: 'Stellar Caster',
  category: 'Casters',
  archetypeNumber: '09',
  description:
    'A hyper-heavy focal cannon drawing down starlight fusion lances with peak single-shot penetration, slowest cadence, and highest heat draw.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Beam',
  range: 148,
  shotsPerChain: 8,
  damagePerShot: 12,
  chainDuration: 3.52,
  reloadDuration: 3.4,
  canBlock: false,
  spriteStripBase64: caster_stellar,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Star-Fire Lance', description: '8-charge heavy starlight lance (0.44s cadence). Peak single-shot penetration and full-lane pierce.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Focal Lance', description: 'Narrow high-velocity starlight beam with +6 THR pierce.', damageMultiplier: 0.97, rangeMultiplier: 1.25, cooldown: 5.6, energyCost: 17 },
    { slot: 3, name: 'Prismatic Bore', description: 'Wide piercing heavy ray melting Layer 1 and Layer 2.', damageMultiplier: 1.31, rangeMultiplier: 1.3, cooldown: 9.2, energyCost: 24 },
    { slot: 4, name: 'Recoil Disengage', description: 'Non-blocking braced back-slide firing a compact flare lance.', damageMultiplier: 0.8, rangeMultiplier: 0.8, cooldown: 6.0, energyCost: 14 },
    { slot: 5, name: 'Arclight Singularity', description: 'Peak-commit extreme-range colossal beam piercing the full lane.', damageMultiplier: 2.06, rangeMultiplier: 1.5, cooldown: 14.5, energyCost: 32 },
  ],
});

// ============================================================================
// CATEGORY 8: CARRIERS & MUNITIONS (01–09)
// ============================================================================

/**
 * 01. Bandolier — Fast skirmish belt feeding percussion darts and supporting Casters.
 */
export const carrier01BandolierWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'carrier_01_bandolier',
  name: 'Bandolier',
  category: 'Carriers & Munitions',
  archetypeNumber: '01',
  description:
    'A dorsal fast-skirmish belt feeding quick-toss percussion darts. Native Link: Bolt/Pulse/Arc/Blast Casters (-10% reload/vent, +1 A3 charge).',
  equipmentRole: 'quiver',
  handing: 'buff-accessory',
  weightClass: 'Light',
  primaryDamageType: 'Impact',
  range: 80,
  shotsPerChain: 16,
  damagePerShot: 9,
  chainDuration: 4.16,
  reloadDuration: 2.8,
  spriteStripBase64: launcher_bandolier,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Quick-Toss Dart', description: '16-dart dorsal skirmish stream (0.26s cadence). Press [L] to swap A4–A5 ownership.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Quick-Toss Fan', description: '3 rapid percussion darts tossed mid-glide.', damageMultiplier: 1.03, rangeMultiplier: 1.1, cooldown: 3.8, energyCost: 11 },
    { slot: 3, name: 'Pinning Belt', description: 'Narrow 4-dart burst slowing aggressive rushers.', damageMultiplier: 1.39, rangeMultiplier: 1.15, cooldown: 6.5, energyCost: 17 },
    { slot: 4, name: 'Scatter-Back', description: 'Backstep toss of 3 staggering darts clearing close pressure.', damageMultiplier: 1.25, rangeMultiplier: 1.0, cooldown: 4.5, energyCost: 11 },
    { slot: 5, name: 'Rotary Dump', description: 'Full 6-dart sweep with crisp recovery.', damageMultiplier: 2.1, rangeMultiplier: 1.25, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 02. Quiver — Standard archer’s dorsal carrier feeding balanced arrows.
 */
export const carrier02QuiverWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'carrier_02_quiver',
  name: 'Quiver',
  category: 'Carriers & Munitions',
  archetypeNumber: '02',
  description:
    'A standard dorsal arrow carrier offering balanced feed and emergency draws. Native Link: all 9 Bows (-10% A3/A5 CD, +1 volley charge).',
  equipmentRole: 'quiver',
  handing: 'buff-accessory',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 88,
  shotsPerChain: 12,
  damagePerShot: 9,
  chainDuration: 3.12,
  reloadDuration: 2.9,
  spriteStripBase64: launcher_quiver,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Rapid Shaft Feed', description: '12-arrow dorsal carrier stream (0.26s cadence) with clean bodkin delivery.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Snap Arrow', description: 'Fast point-blank arrow release.', damageMultiplier: 1.03, rangeMultiplier: 1.1, cooldown: 3.8, energyCost: 10 },
    { slot: 3, name: 'Twin-Bodkin', description: 'Paired piercing arrows with +4 THR penetration.', damageMultiplier: 1.35, rangeMultiplier: 1.15, cooldown: 6.5, energyCost: 15 },
    { slot: 4, name: 'Back-Draw Hop', description: 'Short evasive hop firing a spacing shaft.', damageMultiplier: 1.2, rangeMultiplier: 1.05, cooldown: 4.5, energyCost: 11 },
    { slot: 5, name: 'Volley Fan', description: 'Wide 5-arrow arc covering an entire lane.', damageMultiplier: 2.1, rangeMultiplier: 1.2, cooldown: 10.5, energyCost: 22 },
  ],
});

/**
 * 03. Yebira — Quick-draw eastern box quiver built for mobile bow play.
 */
export const carrier03YebiraWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'carrier_03_yebira',
  name: 'Yebira',
  category: 'Carriers & Munitions',
  archetypeNumber: '03',
  description:
    'A quick-draw eastern box quiver displaying boxed flat-arc arrows. Native Link: all 9 Bows (-10% draw time, -8% A3/A5 CD).',
  equipmentRole: 'quiver',
  handing: 'buff-accessory',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 94,
  shotsPerChain: 12,
  damagePerShot: 9,
  chainDuration: 3.12,
  reloadDuration: 2.8,
  spriteStripBase64: launcher_yebira,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Side-Slip Draw', description: '12-arrow boxed flat-arc feed (0.26s cadence) built for fast mobile bow play.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Thumb-Draw Dart', description: 'Zero-slowdown moving arrow shot.', damageMultiplier: 1.03, rangeMultiplier: 1.15, cooldown: 4.0, energyCost: 11 },
    { slot: 3, name: 'Homing Feint', description: 'Curved-flight 2-arrow burst skirting guard edges.', damageMultiplier: 1.35, rangeMultiplier: 1.2, cooldown: 7.0, energyCost: 17 },
    { slot: 4, name: 'Parting Shot', description: 'Crisp side-slip snapping a fast shaft backward.', damageMultiplier: 1.25, rangeMultiplier: 1.1, cooldown: 4.8, energyCost: 12 },
    { slot: 5, name: 'Box-Empty Flurry', description: 'Rapid 5-shot straight-line burst.', damageMultiplier: 2.1, rangeMultiplier: 1.3, cooldown: 11.2, energyCost: 24 },
  ],
});

/**
 * 04. Battery — Homing energy pod feeding heavy casters and firing soft-lock bolts.
 */
export const carrier04BatteryWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'carrier_04_battery',
  name: 'Battery',
  category: 'Carriers & Munitions',
  archetypeNumber: '04',
  description:
    'A dorsal homing energy pod firing steady soft-lock pulses/bolts. Native Link: Beam/Wave/Nova/Meteoric/Stellar Casters (-10% A3/A5 CD).',
  equipmentRole: 'catalyst',
  handing: 'off-hand-only',
  weightClass: 'Medium',
  primaryDamageType: 'Pulse',
  range: 94,
  shotsPerChain: 14,
  damagePerShot: 10,
  chainDuration: 4.76,
  reloadDuration: 2.9,
  passiveLightBonus: 0.25,
  spriteStripBase64: launcher_battery,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Cell Salvo', description: '14-cell soft-lock homing pulse/bolt stream (0.34s cadence).', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Lock-Ping', description: 'Fires 2 soft-lock homing bolts painting targets.', damageMultiplier: 1.0, rangeMultiplier: 1.15, cooldown: 4.4, energyCost: 13 },
    { slot: 3, name: 'Tracking Pod', description: '3-missile homing arc wrapping around pillars.', damageMultiplier: 1.35, rangeMultiplier: 1.25, cooldown: 7.4, energyCost: 19 },
    { slot: 4, name: 'Pulse Flare', description: 'Short-range knockback pulse clearing melee pressure.', damageMultiplier: 1.2, rangeMultiplier: 0.9, cooldown: 5.0, energyCost: 12 },
    { slot: 5, name: 'Convergence Salvo', description: '4 homing micro-rockets converging on target.', damageMultiplier: 2.13, rangeMultiplier: 1.3, cooldown: 12.0, energyCost: 26 },
  ],
});

/**
 * 05. Sheaf — Armor-piercing javelin bundle for heavy line-piercing throws.
 */
export const carrier05SheafWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'carrier_05_sheaf',
  name: 'Sheaf',
  category: 'Carriers & Munitions',
  archetypeNumber: '05',
  description:
    'A dorsal armor-piercing bundle feeding heavy thrown javelins. Native Link: Javelin, Long/Great/Flat/Self Bows (+1 throw/volley charge, -10% CD).',
  equipmentRole: 'quiver',
  handing: 'buff-accessory',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 96,
  shotsPerChain: 10,
  damagePerShot: 10,
  chainDuration: 3.4,
  reloadDuration: 3.1,
  spriteStripBase64: launcher_sheaf,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Pitch-Shaft Draw', description: '10-javelin armor-piercing bundle (0.34s cadence) with strong THR punch.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Skirmish Lance', description: 'Single heavy piercing javelin throw.', damageMultiplier: 1.0, rangeMultiplier: 1.15, cooldown: 4.2, energyCost: 12 },
    { slot: 3, name: 'Double Impale', description: 'Twin piercing javelins with +5 THR armor pierce.', damageMultiplier: 1.35, rangeMultiplier: 1.2, cooldown: 7.2, energyCost: 18 },
    { slot: 4, name: 'Braced Counter-Hurl', description: 'Backstep throw pushing back charging foes.', damageMultiplier: 1.25, rangeMultiplier: 1.05, cooldown: 5.0, energyCost: 13 },
    { slot: 5, name: 'Broadside Bundle', description: 'Wide 3-javelin fan carving through enemy lines.', damageMultiplier: 2.13, rangeMultiplier: 1.3, cooldown: 11.5, energyCost: 24 },
  ],
});

/**
 * 06. Rack — Dorsal missile pod firing explosive finned rockets.
 */
export const carrier06RackWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'carrier_06_rack',
  name: 'Rack',
  category: 'Carriers & Munitions',
  archetypeNumber: '06',
  description:
    'A heavy dorsal missile pod firing explosive exhaust rockets. Native Link: Blast/Nova/Meteoric/Stellar Casters (+1 ordnance charge on A3/A5).',
  equipmentRole: 'quiver',
  handing: 'off-hand-only',
  weightClass: 'Heavy',
  primaryDamageType: 'Blast',
  range: 106,
  shotsPerChain: 12,
  damagePerShot: 11,
  chainDuration: 5.28,
  reloadDuration: 3.3,
  spriteStripBase64: launcher_rack,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Rail Rocket Release', description: '12-rocket dorsal salvo pod (0.44s cadence) for explosive saturation.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Rangefinder Rocket', description: 'Fast single dumbfire rocket with splash ring.', damageMultiplier: 0.97, rangeMultiplier: 1.15, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Twin-Tube Salvo', description: '2 explosive rockets shredding Layer 2 DUR.', damageMultiplier: 1.31, rangeMultiplier: 1.2, cooldown: 8.0, energyCost: 20 },
    { slot: 4, name: 'Chaff-Back Blast', description: 'Short recoil-boost backstep dropping a smoke/blast puff.', damageMultiplier: 1.2, rangeMultiplier: 1.0, cooldown: 5.5, energyCost: 14 },
    { slot: 5, name: 'Avalanche Barrage', description: '4-rocket parabolic saturation salvo.', damageMultiplier: 2.06, rangeMultiplier: 1.35, cooldown: 13.0, energyCost: 28 },
  ],
});

/**
 * 07. Plumbata — Plunging skirmish pod dropping weighted darts over shields.
 */
export const carrier07PlumbataWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'carrier_07_plumbata',
  name: 'Plumbata',
  category: 'Carriers & Munitions',
  archetypeNumber: '07',
  description:
    'A dorsal plunging skirmish pod dropping lead-weighted darts over shields (lobVz: 18). Native Link: Short/Winged Spear, Spatha, Arming Sword (-10% A3/A5 CD).',
  equipmentRole: 'quiver',
  handing: 'off-hand-only',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 86,
  shotsPerChain: 16,
  damagePerShot: 9,
  chainDuration: 4.16,
  reloadDuration: 2.7,
  spriteStripBase64: launcher_plumbata,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Underhand Dart Pitch', description: '16-dart high-arc plunging volley (0.26s cadence, lobVz: 18) bypassing shields.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Arc Dart', description: 'High-arc plunging dart bypassing low cover.', damageMultiplier: 1.03, rangeMultiplier: 1.15, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Weighted Rain', description: '3-dart steep drop hitting behind raised shields.', damageMultiplier: 1.35, rangeMultiplier: 1.2, cooldown: 6.8, energyCost: 18 },
    { slot: 4, name: 'Slip-Drop', description: 'Backstep tossing 2 plunging darts at your previous tile.', damageMultiplier: 1.2, rangeMultiplier: 1.0, cooldown: 4.5, energyCost: 11 },
    { slot: 5, name: 'Lead-Storm Pod', description: '5-dart plunging barrage suppressing a tight zone.', damageMultiplier: 2.1, rangeMultiplier: 1.3, cooldown: 11.2, energyCost: 24 },
  ],
});

/**
 * 08. Kaad — Clinch & grapple rig with rope-wraps stripping shields.
 */
export const carrier08KaadWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'carrier_08_kaad',
  name: 'Kaad',
  category: 'Carriers & Munitions',
  archetypeNumber: '08',
  description:
    'A close-quarters clinch & grapple rig whipping rope-wraps to pry guards open. Native Link: Khopesh, Shotel, Falchion, Messer, Cudgel, Mace, Tomahawk, Parashu.',
  equipmentRole: 'catalyst',
  handing: 'off-hand-only',
  weightClass: 'Light',
  primaryDamageType: 'Wave',
  range: 56,
  shotsPerChain: 16,
  damagePerShot: 9,
  chainDuration: 4.16,
  reloadDuration: 2.2,
  canBlock: true,
  passiveArmorBonus: 6,
  passiveShieldBonus: 16,
  passiveLightBonus: 0.25,
  spriteStripBase64: launcher_kaad,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Weighted Cord Lash', description: '16-strike close-quarters rope-wrap whip (0.26s cadence) opening guards.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Snap Wrap', description: 'Close-quarters rope-wrap whip pulling shields wide.', damageMultiplier: 1.03, rangeMultiplier: 1.1, cooldown: 3.8, energyCost: 12 },
    { slot: 3, name: 'Clinch Bind', description: 'Inward hook-yank with 2.25× L1 shield strip and posture dent.', damageMultiplier: 1.35, rangeMultiplier: 1.2, cooldown: 6.5, energyCost: 18 },
    { slot: 4, name: 'Rope-Catch Parry', description: 'Clinch-deflect counter; timed catch opens a stun window.', damageMultiplier: 0.9, rangeMultiplier: 0.65, cooldown: 0.6, energyCost: 5 },
    { slot: 5, name: 'Breaker’s Knot', description: 'Heavy multi-hit clinch flurry ending in a shove.', damageMultiplier: 2.1, rangeMultiplier: 1.35, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 09. Pangao — Heavy siege rucksack launching explosive canisters.
 */
export const carrier09PangaoWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'carrier_09_pangao',
  name: 'Pangao',
  category: 'Carriers & Munitions',
  archetypeNumber: '09',
  description:
    'A heavy dorsal siege rucksack carrying volatile explosive canisters. Native Link: Blast/Meteoric Casters, Tomahawk (-10% A3/A5 CD).',
  equipmentRole: 'quiver',
  handing: 'off-hand-only',
  weightClass: 'Heavy',
  primaryDamageType: 'Blast',
  range: 82,
  shotsPerChain: 8,
  damagePerShot: 12,
  chainDuration: 3.52,
  reloadDuration: 3.2,
  spriteStripBase64: launcher_pangao,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Powder Flask Pitch', description: '8-canister explosive blast payload (0.44s cadence) cracking clusters and DUR.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Satchel Toss', description: 'Lobbed explosive canister with knockback crater.', damageMultiplier: 0.97, rangeMultiplier: 1.1, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Breach Charge', description: 'High-DUR-shred heavy shell blasting open shield walls.', damageMultiplier: 1.31, rangeMultiplier: 1.2, cooldown: 8.0, energyCost: 21 },
    { slot: 4, name: 'Recoil Hop', description: 'Heavy back-blast jump leaving an explosive charge.', damageMultiplier: 1.15, rangeMultiplier: 0.9, cooldown: 5.2, energyCost: 12 },
    { slot: 5, name: 'Siege Rucksack', description: 'Massive high-arc cluster shell with wide AoE knockdown.', damageMultiplier: 2.06, rangeMultiplier: 1.3, cooldown: 12.8, energyCost: 28 },
  ],
});
