/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WeaponDefinition } from '../../../types';
import {
  bow_composite,
  bow_compound,
  bow_flat,
  bow_great,
  bow_long,
  bow_recurve,
  bow_reflex,
  bow_self,
  bow_short,
  shield_buckler,
  shield_corona,
  shield_disc,
  shield_heater,
  shield_mote,
  shield_norman,
  shield_rhom,
  shield_scutum,
  shield_tower,
} from './base_sprites';
import { buildCustomizableWeapon } from './builder';

// ============================================================================
// CATEGORY 1: SHIELDS (01–09)
// ============================================================================

/**
 * 01. Buckler — Small round metal boss shield held in the fist for active parrying and hand protection.
 */
export const shield01BucklerWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'shield_01_buckler',
  name: 'Buckler',
  category: 'Shields',
  archetypeNumber: '01',
  description:
    'A compact, fist-held iron boss designed for active parrying, deflection, and close-quarters hand-to-hand binding.',
  equipmentRole: 'shield',
  handing: 'off-hand-only',
  weightClass: 'Light',
  primaryDamageType: 'Impact',
  range: 22,
  shotsPerChain: 3,
  damagePerShot: 12,
  chainDuration: 0.85,
  reloadDuration: 0.4,
  canBlock: true,
  passiveArmorBonus: 6,
  passiveShieldBonus: 18,
  spriteStripBase64: shield_buckler,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Boss Jab', description: 'Punch forward with the reinforced center boss to interrupt close combos.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Binding Rim Hook', description: 'Trap an incoming weapon along the buckler rim and twist off-line.', damageMultiplier: 1.35, rangeMultiplier: 1.05, cooldown: 3.5, energyCost: 10 },
    { slot: 3, name: 'Snap Counter-Bash', description: 'Explosive short-range knuckle-boss strike that staggers light frames.', damageMultiplier: 1.65, rangeMultiplier: 1.1, cooldown: 6.0, energyCost: 16 },
    { slot: 4, name: 'Active Fist Deflect', description: 'Project the buckler forward at arm’s length to close off attack cones.', damageMultiplier: 0.5, rangeMultiplier: 0.6, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Duelist Riposte Stance', description: 'Prime wrist actuators for an instant zero-lag counter-parry window.', damageMultiplier: 2.0, rangeMultiplier: 1.15, cooldown: 10.0, energyCost: 22 },
  ],
});

/**
 * 02. Heater — Classic flat-topped triangular shield tapering to a point, balancing torso coverage with maneuverability.
 */
export const shield02HeaterWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'shield_02_heater',
  name: 'Heater',
  category: 'Shields',
  archetypeNumber: '02',
  description:
    'A compact, triangular cavalry shield offering high torso coverage without impeding weapon clearance enabling high mobility.',
  equipmentRole: 'shield',
  handing: 'off-hand-only',
  weightClass: 'Medium',
  primaryDamageType: 'Impact',
  range: 24,
  shotsPerChain: 3,
  damagePerShot: 13,
  chainDuration: 0.95,
  reloadDuration: 0.5,
  canBlock: true,
  passiveArmorBonus: 12,
  passiveShieldBonus: 28,
  spriteStripBase64: shield_heater,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Heater Bash', description: 'Drive the angled steel face forward to push back encroaching melee foes.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Point Wedge Thrust', description: 'Ram the tapered lower point into armor joints at close quarters.', damageMultiplier: 1.4, rangeMultiplier: 1.1, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Vanguard Shield Charge', description: 'Sprint behind the angled plate to bowl through a frontline blockade.', damageMultiplier: 1.75, rangeMultiplier: 1.35, cooldown: 7.0, energyCost: 18 },
    { slot: 4, name: 'Knightly High Guard', description: 'Lock the flat top edge below the visor line to absorb heavy strikes.', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.6, energyCost: 5 },
    { slot: 5, name: 'Counter-Slam', description: 'Release stored block tension in a concussive shoulder-driven check.', damageMultiplier: 2.1, rangeMultiplier: 1.2, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 03. Tower — Massive rectangular siege shield providing near-total body cover at the cost of mobility.
 */
export const shield03TowerWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'shield_03_tower',
  name: 'Tower',
  category: 'Shields',
  archetypeNumber: '03',
  description:
    'A heavy, slightly curved full-length pavis designed to establish a portable defensive wall against ranged volleys.',
  equipmentRole: 'shield',
  handing: 'off-hand-only',
  weightClass: 'Heavy',
  primaryDamageType: 'Impact',
  range: 22,
  shotsPerChain: 2,
  damagePerShot: 18,
  chainDuration: 1.15,
  reloadDuration: 0.65,
  canBlock: true,
  passiveArmorBonus: 20,
  passiveShieldBonus: 45,
  spriteStripBase64: shield_tower,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Wall Press', description: 'Heave the full-length steel bulkhead forward with hydraulic force.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Spiked Base Drop', description: 'Slam the reinforced bottom edge onto enemy foot actuators.', damageMultiplier: 1.5, rangeMultiplier: 1.05, cooldown: 5.0, energyCost: 14 },
    { slot: 3, name: 'Battering Ram', description: 'Unstoppable two-step bulwark charge that crushes enemy poise.', damageMultiplier: 1.9, rangeMultiplier: 1.25, cooldown: 8.5, energyCost: 22 },
    { slot: 4, name: 'Siege Pavise Brace', description: 'Plant the tower shield into the ground as an immovable bunker wall.', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.8, energyCost: 6 },
    { slot: 5, name: 'Fortress Shockwave', description: 'Detonate kinetic dampers along the shield face to knock back all nearby threats.', damageMultiplier: 2.3, rangeMultiplier: 1.35, cooldown: 13.0, energyCost: 28 },
  ],
});

/**
 * 04. Norman — Elongated teardrop-shaped kite shield designed to protect the lower body and legs during close-quarters combat.
 */
export const shield04NormanWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'shield_04_norman',
  name: 'Norman',
  category: 'Shields',
  archetypeNumber: '04',
  description:
    "A teardrop kite shield elongated at the base to protect a rider's flank and leg, tapering upward for upper-body warding.",
  equipmentRole: 'shield',
  handing: 'off-hand-only',
  weightClass: 'Medium',
  primaryDamageType: 'Impact',
  range: 25,
  shotsPerChain: 3,
  damagePerShot: 13,
  chainDuration: 1.0,
  reloadDuration: 0.5,
  canBlock: true,
  passiveArmorBonus: 14,
  passiveShieldBonus: 32,
  spriteStripBase64: shield_norman,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Kite Rim Sweep', description: 'Swing the elongated teardrop rim across the engagement lane.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Low Sweep Ward', description: 'Drive the tapered tail down to pin and crush low lunging attackers.', damageMultiplier: 1.4, rangeMultiplier: 1.1, cooldown: 4.2, energyCost: 12 },
    { slot: 3, name: 'Outrider Lance-Check', description: 'Angled glide-check that deflects incoming projectiles while advancing.', damageMultiplier: 1.75, rangeMultiplier: 1.3, cooldown: 7.2, energyCost: 18 },
    { slot: 4, name: 'Teardrop Full Guard', description: 'Cover torso and leg actuators behind the curved kite profile.', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.6, energyCost: 5 },
    { slot: 5, name: 'Cavalry Wedge Impact', description: 'High-momentum shoulder ram that splits enemy formations.', damageMultiplier: 2.15, rangeMultiplier: 1.35, cooldown: 11.5, energyCost: 24 },
  ],
});

/**
 * 05. Scutum — Curved semi-cylindrical rectangular shield engineered to deflect glancing blows and lock into defensive walls.
 */
export const shield05ScutumWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'shield_05_scutum',
  name: 'Scutum',
  category: 'Shields',
  archetypeNumber: '05',
  description:
    'A semi-cylindrical curved rectangular shield engineered for overlapping frontline legion formations and devastating forward shield-punches.',
  equipmentRole: 'shield',
  handing: 'off-hand-only',
  weightClass: 'Heavy',
  primaryDamageType: 'Impact',
  range: 24,
  shotsPerChain: 3,
  damagePerShot: 15,
  chainDuration: 1.05,
  reloadDuration: 0.55,
  canBlock: true,
  passiveArmorBonus: 18,
  passiveShieldBonus: 38,
  spriteStripBase64: shield_scutum,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Umbo Punch', description: 'Horizontal fist-grip punch using the iron spindle boss.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Legion Rim Lift', description: 'Uppercut with the top bronze-bound rim to expose the target’s throat.', damageMultiplier: 1.45, rangeMultiplier: 1.05, cooldown: 4.5, energyCost: 13 },
    { slot: 3, name: 'Testudo Advance', description: 'Lock the curved cylinder into a relentless forward march.', damageMultiplier: 1.85, rangeMultiplier: 1.25, cooldown: 8.0, energyCost: 20 },
    { slot: 4, name: 'Cylindrical Deflection', description: 'Angle the curved face so heavy kinetic impacts glance harmlessly aside.', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Phalanx Breaker', description: 'Crushing two-stage shield slam that knocks an entire line off balance.', damageMultiplier: 2.25, rangeMultiplier: 1.3, cooldown: 12.0, energyCost: 26 },
  ],
});

/**
 * 06. Corona — Radiant halo-like energy emitter that projects a blazing ring of thermal light to incinerate incoming projectiles.
 */
export const shield06CoronaWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'shield_06_corona',
  name: 'Corona',
  category: 'Shields',
  archetypeNumber: '06',
  description:
    'A radiant magitech projection ring generating a localized solar flare field that incinerates incoming projectiles on impact.',
  equipmentRole: 'shield',
  handing: 'off-hand-only',
  weightClass: 'Medium',
  primaryDamageType: 'Beam',
  range: 28,
  shotsPerChain: 3,
  damagePerShot: 13,
  chainDuration: 0.95,
  reloadDuration: 0.5,
  canBlock: true,
  passiveArmorBonus: 4,
  passiveShieldBonus: 34,
  passiveLightBonus: 0.5,
  spriteStripBase64: shield_corona,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Solar Rim Sear', description: 'Slash with the superheated plasma halo to scorch nearby enemies.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Prominence Flare', description: 'Pulse a blinding thermal corona that melts incoming ordinance.', damageMultiplier: 1.45, rangeMultiplier: 1.2, cooldown: 4.5, energyCost: 14 },
    { slot: 3, name: 'Photosphere Vent', description: 'Eject a searing radial ring of Beam energy around the frame.', damageMultiplier: 1.8, rangeMultiplier: 1.35, cooldown: 7.5, energyCost: 20 },
    { slot: 4, name: 'Radiant Aegis Field', description: 'Project the full thermal ring to vaporize ballistic fire on contact.', damageMultiplier: 0.5, rangeMultiplier: 0.6, cooldown: 0.6, energyCost: 6 },
    { slot: 5, name: 'Supernova Riposte', description: 'Discharge absorbed block heat as a concentrated solar lance.', damageMultiplier: 2.25, rangeMultiplier: 1.5, cooldown: 11.5, energyCost: 26 },
  ],
});

/**
 * 07. Mote — Swarm of free-floating, reactive micro-plates that orbit the user and dynamically drift to intercept strikes.
 */
export const shield07MoteWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'shield_07_mote',
  name: 'Mote',
  category: 'Shields',
  archetypeNumber: '07',
  description:
    'A swarm of orbiting micro-kinetic shields that dynamically drift to intercept incoming ballistics and dispersed spell fire.',
  equipmentRole: 'shield',
  handing: 'off-hand-only',
  weightClass: 'Light',
  primaryDamageType: 'Pulse',
  range: 36,
  shotsPerChain: 4,
  damagePerShot: 10,
  chainDuration: 0.85,
  reloadDuration: 0.45,
  canBlock: true,
  passiveArmorBonus: 4,
  passiveShieldBonus: 26,
  passiveLightBonus: 0.25,
  spriteStripBase64: shield_mote,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Mote Dart Volley', description: 'Flick orbiting micro-plates outward to pepper close targets.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Intercept Orbit', description: 'Command the swarm to converge on a target and disrupt their aim.', damageMultiplier: 1.35, rangeMultiplier: 1.25, cooldown: 3.8, energyCost: 12 },
    { slot: 3, name: 'Kinetic Cloud Shred', description: 'Spin the micro-plates into a localized buzzsaw vortex.', damageMultiplier: 1.7, rangeMultiplier: 1.2, cooldown: 6.5, energyCost: 18 },
    { slot: 4, name: 'Reactive Swarm Guard', description: 'Condense all orbiting motes along the active threat vector.', damageMultiplier: 0.5, rangeMultiplier: 0.6, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Scatter-Lock Burst', description: 'Detonate the swarm’s magnetic tether to stun surrounding foes before reforming.', damageMultiplier: 2.1, rangeMultiplier: 1.4, cooldown: 10.5, energyCost: 24 },
  ],
});

/**
 * 08. Disc — Sleek forearm-mounted projector that generates a flat, revolving circular barrier of hard-light to disperse momentum.
 */
export const shield08DiscWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'shield_08_disc',
  name: 'Disc',
  category: 'Shields',
  archetypeNumber: '08',
  description:
    'A revolving hard-light barrier that rotates around the forearm to disperse ballistic momentum through centrifugal force.',
  equipmentRole: 'shield',
  handing: 'off-hand-only',
  weightClass: 'Light',
  primaryDamageType: 'Wave',
  range: 30,
  shotsPerChain: 4,
  damagePerShot: 11,
  chainDuration: 0.9,
  reloadDuration: 0.45,
  canBlock: true,
  passiveArmorBonus: 5,
  passiveShieldBonus: 30,
  passiveLightBonus: 0.25,
  spriteStripBase64: shield_disc,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Gyro-Rim Slice', description: 'Clip targets with the high-RPM hard-light disc edge.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Ricochet Throw', description: 'Sling the revolving hard-light disc out and recall it to the forearm mount.', damageMultiplier: 1.4, rangeMultiplier: 1.45, cooldown: 4.2, energyCost: 13 },
    { slot: 3, name: 'Centrifugal Dispersal', description: 'Spin the barrier to over-speed, flinging nearby threats sideways.', damageMultiplier: 1.75, rangeMultiplier: 1.2, cooldown: 7.0, energyCost: 18 },
    { slot: 4, name: 'Rotary Phase Guard', description: 'Engage gyroscopic spin to deflect projectiles at shallow angles.', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Harmonic Wave Shatter', description: 'Release rotational energy as a sweeping concussive Wave crest.', damageMultiplier: 2.15, rangeMultiplier: 1.4, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 09. Rhom — Angular geometric force-field generator that projects an asymmetrical diamond lattice designed to shatter impacts.
 */
export const shield09RhomWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'shield_09_rhom',
  name: 'Rhom',
  category: 'Shields',
  archetypeNumber: '09',
  description:
    'An asymmetric rhombus-phase energy lattice calibrated to shatter high-caliber kinetic munitions and thermal lances.',
  equipmentRole: 'shield',
  handing: 'off-hand-only',
  weightClass: 'Heavy',
  primaryDamageType: 'Beam',
  range: 28,
  shotsPerChain: 2,
  damagePerShot: 19,
  chainDuration: 1.1,
  reloadDuration: 0.6,
  canBlock: true,
  passiveArmorBonus: 8,
  passiveShieldBonus: 48,
  passiveLightBonus: 0.5,
  spriteStripBase64: shield_rhom,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Lattice Wedge Strike', description: 'Drive the crystalline diamond apex into the target’s guard.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Refraction Prism Shear', description: 'Split incoming energy along the rhombus facets into twin counter-beams.', damageMultiplier: 1.5, rangeMultiplier: 1.3, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Geometric Lock-Wall', description: 'Expand the diamond lattice into an interlocking hard-light bastion.', damageMultiplier: 1.9, rangeMultiplier: 1.25, cooldown: 8.2, energyCost: 22 },
    { slot: 4, name: 'Asymmetric Phase Brace', description: 'Align the steepest lattice facet to shatter heavy artillery and lances.', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Crystalline Lattice Collapse', description: 'Implode and re-project the rhombus barrier, firing fractal shards forward.', damageMultiplier: 2.35, rangeMultiplier: 1.45, cooldown: 12.5, energyCost: 28 },
  ],
});

// ============================================================================
// CATEGORY 2: BOWS (01–09)
// ============================================================================

/**
 * 01. Self Bow — Traditional bow carved from a single stave of seasoned wood; simple, reliable, and steady in the hand.
 */
export const bow01SelfWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'bow_01_self',
  name: 'Self Bow',
  category: 'Bows',
  archetypeNumber: '01',
  description:
    'A baseline snap-archer bow fashioned from a single continuous stave of conditioned hardwood. Fastest forgiving recovery and lowest movement penalty while drawing.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 100,
  shotsPerChain: 1,
  damagePerShot: 28,
  chainDuration: 0.85,
  reloadDuration: 1.6,
  canBlock: false,
  spriteStripBase64: bow_self,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Draw & Loose', description: 'Hold-to-charge (0.85s full draw): scales damage 28→52, velocity and sweetspot 1.0×→1.45× with forgiving recovery.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Snap Release', description: 'Fast half-draw arrow with zero movement slowdown.', damageMultiplier: 1.04, rangeMultiplier: 1.05, cooldown: 3.8, energyCost: 10 },
    { slot: 3, name: 'Double Nock', description: 'Quick 2-arrow fan for close-in pressure.', damageMultiplier: 1.39, rangeMultiplier: 1.15, cooldown: 6.5, energyCost: 16 },
    { slot: 4, name: 'Slip-Step Nock', description: 'Non-blocking short backstep-hop firing a light spacing arrow.', damageMultiplier: 1.0, rangeMultiplier: 0.9, cooldown: 4.5, energyCost: 10 },
    { slot: 5, name: 'Heart-Pin Shot', description: 'High-velocity arrow with bonus stagger on unaware foes.', damageMultiplier: 2.18, rangeMultiplier: 1.25, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 02. Short Bow — Compact, lightweight bow built for quick drawing and firing on the move or from tight cover.
 */
export const bow02ShortWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'bow_02_short',
  name: 'Short Bow',
  category: 'Bows',
  archetypeNumber: '02',
  description:
    'A skirmisher’s pocket bow with the fastest draw cycle (0.80s). Built for quick snap-shots mid-glide and rapid nock cycles in confined ambushes.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 92,
  shotsPerChain: 1,
  damagePerShot: 28,
  chainDuration: 0.80,
  reloadDuration: 1.5,
  canBlock: false,
  spriteStripBase64: bow_short,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Skirmish Draw', description: 'Hold-to-charge (0.80s full draw): scales damage 28→52 with tight close-mid snap velocity for mobile kiting.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Quick-Draw Dart', description: 'Rapid low-heat shot ideal while gliding.', damageMultiplier: 1.04, rangeMultiplier: 0.95, cooldown: 3.4, energyCost: 9 },
    { slot: 3, name: 'Tri-Spread Volley', description: 'Wide 3-arrow close-range fan punishing flankers.', damageMultiplier: 1.39, rangeMultiplier: 1.05, cooldown: 6.0, energyCost: 15 },
    { slot: 4, name: 'Tumble Release', description: 'Non-blocking evasive side-roll snapping a loose shot mid-exit.', damageMultiplier: 1.0, rangeMultiplier: 0.85, cooldown: 4.0, energyCost: 10 },
    { slot: 5, name: 'Point-Blank Flurry', description: 'Rapid 3-shot burst punishing aggressive rushers.', damageMultiplier: 2.18, rangeMultiplier: 1.15, cooldown: 10.0, energyCost: 22 },
  ],
});

/**
 * 03. Flat Bow — Wide, flat-limbed bow that distributes tension evenly across its stave for smooth, consistent accuracy.
 */
export const bow03FlatWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'bow_03_flat',
  name: 'Flat Bow',
  category: 'Bows',
  archetypeNumber: '03',
  description:
    'A balanced hunter’s bow with broad flat limbs that distribute tension evenly for steady snap stability and clean counter-step spacing.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 108,
  shotsPerChain: 1,
  damagePerShot: 28,
  chainDuration: 0.90,
  reloadDuration: 1.7,
  canBlock: false,
  spriteStripBase64: bow_flat,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Broad-Limb Draw', description: 'Hold-to-charge (0.90s full draw): scales damage 28→52 with a wide belly sweetspot and steady trajectory.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Measured Draw', description: 'Flat-trajectory arrow with steady recoil.', damageMultiplier: 1.04, rangeMultiplier: 1.1, cooldown: 4.0, energyCost: 11 },
    { slot: 3, name: 'Limb-Whip Check', description: 'Close-quarters bow-limb shove into an immediate snap-shot.', damageMultiplier: 1.39, rangeMultiplier: 1.15, cooldown: 6.8, energyCost: 16 },
    { slot: 4, name: 'Flat-Limb Counter-Step', description: 'Non-blocking evasive back-step counter-shot creating instant spacing.', damageMultiplier: 0.85, rangeMultiplier: 0.85, cooldown: 4.5, energyCost: 10 },
    { slot: 5, name: 'Broadhead Cleave', description: 'Heavy piercing broadhead arrow with extra DUR shred.', damageMultiplier: 2.18, rangeMultiplier: 1.3, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 04. Recurve Bow — Graceful bow with tips that curve away from the archer, imparting high velocity without requiring a massive frame.
 */
export const bow04RecurveWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'bow_04_recurve',
  name: 'Recurve Bow',
  category: 'Bows',
  archetypeNumber: '04',
  description:
    'A fluid glide-archer’s bow whose curved limb tips store extra snap energy (+10% velocity), excelling while circling or retreating.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 115,
  shotsPerChain: 1,
  damagePerShot: 31,
  chainDuration: 1.10,
  reloadDuration: 1.9,
  canBlock: false,
  spriteStripBase64: bow_recurve,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Recurve Draw', description: 'Hold-to-charge (1.10s full draw): scales damage 31→57 with crisp mid-range +10% velocity snap.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Cantabrian Shot', description: 'Glide-preserving snap arrow tuned for continuous circling.', damageMultiplier: 1.0, rangeMultiplier: 1.1, cooldown: 4.2, energyCost: 12 },
    { slot: 3, name: 'Dual-Arc Volley', description: 'Sweeping 2-arrow horizontal fan converging at mid-range.', damageMultiplier: 1.35, rangeMultiplier: 1.2, cooldown: 7.2, energyCost: 18 },
    { slot: 4, name: 'Parthian Hop', description: 'Non-blocking aerial back-vault firing backward mid-air.', damageMultiplier: 1.1, rangeMultiplier: 1.0, cooldown: 5.0, energyCost: 12 },
    { slot: 5, name: 'Whirlwind Release', description: 'Rapid 3-arrow fanning burst covering wide horizontal arcs.', damageMultiplier: 2.13, rangeMultiplier: 1.3, cooldown: 12.0, energyCost: 26 },
  ],
});

/**
 * 05. Reflex Bow — High-tension bow whose entire limbs curve forward when unstrung, demanding heavy draw strength for explosive speed.
 */
export const bow05ReflexWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'bow_05_reflex',
  name: 'Reflex Bow',
  category: 'Bows',
  archetypeNumber: '05',
  description:
    'A high-tension ambusher’s bow with aggressively forward-curved limbs, yielding +15% release velocity and sharp armor punch.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 118,
  shotsPerChain: 1,
  damagePerShot: 31,
  chainDuration: 1.05,
  reloadDuration: 1.9,
  canBlock: false,
  spriteStripBase64: bow_reflex,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Reflex Draw', description: 'Hold-to-charge (1.05s full draw): scales damage 31→57 with +15% punchy velocity and sharper draw heat.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Tension Snap', description: 'High-velocity punch shot ignoring partial wind drift.', damageMultiplier: 1.0, rangeMultiplier: 1.05, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Bodkin Seeker', description: 'Armor-piercing arrow with +4 THR penetration.', damageMultiplier: 1.35, rangeMultiplier: 1.2, cooldown: 7.0, energyCost: 18 },
    { slot: 4, name: 'Spring Backstep', description: 'Non-blocking crisp retreat hop with instant draw reset.', damageMultiplier: 1.05, rangeMultiplier: 0.9, cooldown: 4.5, energyCost: 11 },
    { slot: 5, name: 'Recoil Overdraw', description: 'Heavy over-tensioned shaft with boosted J knockback impulse.', damageMultiplier: 2.13, rangeMultiplier: 1.25, cooldown: 11.5, energyCost: 25 },
  ],
});

/**
 * 06. Composite Bow — Laminated bow crafted from horn, wood, and sinew to pack heavy stopping power into a compact frame.
 */
export const bow06CompositeWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'bow_06_composite',
  name: 'Composite Bow',
  category: 'Bows',
  archetypeNumber: '06',
  description:
    'A precision mounted bow laminated from horn, wood, and sinew. Delivers +20% velocity with flattened arrow drop for crisp long-lane hits.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 124,
  shotsPerChain: 1,
  damagePerShot: 31,
  chainDuration: 1.15,
  reloadDuration: 2.0,
  canBlock: false,
  spriteStripBase64: bow_composite,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Horn-Belly Draw', description: 'Hold-to-charge (1.15s full draw): scales damage 31→57 with +20% velocity and tight long-lane sweetspot.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Horseman’s Loose', description: 'Zero-penalty moving shot preserving glide momentum.', damageMultiplier: 1.0, rangeMultiplier: 1.1, cooldown: 4.2, energyCost: 12 },
    { slot: 3, name: 'Twin-Bodkin', description: 'Tight 2-arrow linear burst aimed at single armored targets.', damageMultiplier: 1.35, rangeMultiplier: 1.2, cooldown: 7.4, energyCost: 19 },
    { slot: 4, name: 'Evasive Re-Nock', description: 'Non-blocking lateral slip-step resetting nock cadence.', damageMultiplier: 1.15, rangeMultiplier: 1.0, cooldown: 4.8, energyCost: 12 },
    { slot: 5, name: 'Sky-Arc Barrage', description: 'Parabolic high-arc 3-arrow rain clearing frontal cover.', damageMultiplier: 2.13, rangeMultiplier: 1.3, cooldown: 11.8, energyCost: 26 },
  ],
});

/**
 * 07. Long Bow — Tall stave reaching nearly the height of its user, built for long-range volleys and deep armor penetration.
 */
export const bow07LongWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'bow_07_long',
  name: 'Long Bow',
  category: 'Bows',
  archetypeNumber: '07',
  description:
    'A tall war-bow built for stationary root artillery, driving heavy bodkin shafts through reinforced plating across very long sightlines.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Pierce',
  range: 142,
  shotsPerChain: 1,
  damagePerShot: 36,
  chainDuration: 1.45,
  reloadDuration: 2.3,
  canBlock: false,
  spriteStripBase64: bow_long,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'War-Shaft Draw', description: 'Hold-to-charge (1.45s full draw): scales damage 36→66 with high arc and piercing THR punch.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Heavy Bodkin', description: 'Slow, flat armor-piercing arrow with +5 THR penetration.', damageMultiplier: 0.97, rangeMultiplier: 1.2, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Pinning Shaft', description: 'High-impulse javelin-weight arrow slowing hit targets.', damageMultiplier: 1.31, rangeMultiplier: 1.3, cooldown: 8.0, energyCost: 21 },
    { slot: 4, name: 'Yugaeri Step', description: 'Non-blocking grounded backstep snap-release creating breathing room.', damageMultiplier: 0.9, rangeMultiplier: 0.85, cooldown: 5.0, energyCost: 11 },
    { slot: 5, name: 'Agincourt Volley', description: 'High-arc 3-arrow sky barrage shredding entrenched lines.', damageMultiplier: 2.06, rangeMultiplier: 1.4, cooldown: 13.0, energyCost: 28 },
  ],
});

/**
 * 08. Compound Bow — Mechanically assisted bow utilizing pulleys and cables to maximize projectile force while reducing hold fatigue.
 */
export const bow08CompoundWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'bow_08_compound',
  name: 'Compound Bow',
  category: 'Bows',
  archetypeNumber: '08',
  description:
    'A cam-assisted sniper bow using pulleys and cables (+25% velocity, widest sweetspot) with cam let-off reducing hold heat at full draw.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Pierce',
  range: 138,
  shotsPerChain: 1,
  damagePerShot: 36,
  chainDuration: 1.35,
  reloadDuration: 2.2,
  canBlock: false,
  spriteStripBase64: bow_compound,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Cam-Lock Draw', description: 'Hold-to-charge (1.35s full draw): scales damage 36→66 with +25% velocity and cam let-off efficiency.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Let-Off Sight', description: 'Zero-sway precision shot with reduced heat cost.', damageMultiplier: 0.97, rangeMultiplier: 1.2, cooldown: 4.5, energyCost: 13 },
    { slot: 3, name: 'Piercing Broadhead', description: 'High-velocity bolt-like arrow with +6 THR penetration.', damageMultiplier: 1.31, rangeMultiplier: 1.3, cooldown: 7.8, energyCost: 20 },
    { slot: 4, name: 'Counter-Slide', description: 'Non-blocking low-profile back-slide firing a stabilizing shot.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 4.8, energyCost: 12 },
    { slot: 5, name: 'Over-Cam Rail', description: 'Peak-velocity hyper-piercing shaft hitting multiple targets in a line.', damageMultiplier: 2.06, rangeMultiplier: 1.4, cooldown: 12.5, energyCost: 27 },
  ],
});

/**
 * 09. Great Bow — Monstrous oversized war-bow that must be anchored to the ground to launch javelin-sized shafts.
 */
export const bow09GreatWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'bow_09_great',
  name: 'Great Bow',
  category: 'Bows',
  archetypeNumber: '09',
  description:
    'A siege rail-bow firing heavy javelin-caliber shafts with extreme knockback and DUR shred across the longest bow sightlines.',
  equipmentRole: 'ranged',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Pierce',
  range: 152,
  shotsPerChain: 1,
  damagePerShot: 36,
  chainDuration: 1.60,
  reloadDuration: 2.6,
  canBlock: false,
  spriteStripBase64: bow_great,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: 'Siege Shaft Draw', description: 'Hold-to-charge (1.60s full draw): scales damage 36→66 launching heavy javelin shafts with high knockback.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Siege Spike', description: 'Heavy javelin shaft with strong DUR shred.', damageMultiplier: 0.97, rangeMultiplier: 1.25, cooldown: 5.2, energyCost: 16 },
    { slot: 3, name: 'Rampart Breaker', description: 'Massive knockback shot blasting targets off ledges.', damageMultiplier: 1.31, rangeMultiplier: 1.35, cooldown: 8.8, energyCost: 23 },
    { slot: 4, name: 'Anchored Back-Blast', description: 'Non-blocking braced recoil step pushing melee attackers away.', damageMultiplier: 0.9, rangeMultiplier: 0.8, cooldown: 5.5, energyCost: 12 },
    { slot: 5, name: 'Arbalest Lance', description: 'Extreme-commit piercing great-arrow carving through an entire lane.', damageMultiplier: 2.06, rangeMultiplier: 1.5, cooldown: 14.0, energyCost: 30 },
  ],
});
