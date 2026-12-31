/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WeaponDefinition } from '../../../types';
import {
  blade_curved_dadao,
  blade_curved_dao,
  blade_curved_falx,
  blade_curved_katana,
  blade_curved_khopesh,
  blade_curved_kilij,
  blade_curved_odachi,
  blade_curved_shotel,
  blade_curved_wakizashi,
  blade_straight_arming,
  blade_straight_bastard,
  blade_straight_cinquedea,
  blade_straight_executioner,
  blade_straight_falchion,
  blade_straight_flamberge,
  blade_straight_messer,
  blade_straight_spatha,
  blade_straight_zweihander,
} from './base_sprites';
import { buildCustomizableWeapon } from './builder';

// ============================================================================
// CATEGORY 6: BLADES: CURVED (01–09)
// ============================================================================

/**
 * 01. Wakizashi — Short, single-edged companion blade with a slight curve, prized for lightning-fast draws and close-quarters precision.
 */
export const curved01WakizashiWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'curved_01_wakizashi',
  name: 'Wakizashi',
  category: 'Blades: Curved',
  archetypeNumber: '01',
  description:
    'A traditional companion sidearm forged by eastern guildsmiths for rapid duels and close-quarters defense.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 22,
  shotsPerChain: 5,
  damagePerShot: 11,
  chainDuration: 0.75,
  reloadDuration: 0.35,
  canBlock: true,
  spriteStripBase64: blade_curved_wakizashi,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '5-Step Flurry', description: 'Rapid flowing slash-thrust flurry across tight 65° arcs.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Fade Cut', description: 'Micro-backstep slash (29 dmg) creating spacing on hit.', damageMultiplier: 1.35, rangeMultiplier: 1.0, cooldown: 3.4, energyCost: 10 },
    { slot: 3, name: 'Double Tendon Stab', description: 'Rapid 2-hit thrust flurry (20 + 19 dmg); tight tracking.', damageMultiplier: 1.7, rangeMultiplier: 1.15, cooldown: 6.0, energyCost: 16 },
    { slot: 4, name: 'Deflecting Brace', description: 'Narrow Mode B parry focus; riposte counter (48 dmg).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.4, energyCost: 5 },
    { slot: 5, name: 'Crimson Cross', description: 'Forward blink-slash (61 dmg); bonus stagger from flank/rear.', damageMultiplier: 2.1, rangeMultiplier: 1.15, cooldown: 9.8, energyCost: 22 },
  ],
});

/**
 * 02. Katana — Slender, single-edged curved sword designed for fluid two-handed or one-handed drawing cuts that slice cleanly.
 */
export const curved02KatanaWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'curved_02_katana',
  name: 'Katana',
  category: 'Blades: Curved',
  archetypeNumber: '02',
  description:
    'A medium-length curved blade designed for slashing and piercing, folded in master smithing traditions, a deadly tool in skilled hands.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 28,
  shotsPerChain: 4,
  damagePerShot: 15,
  chainDuration: 0.9,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: blade_curved_katana,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Draw-Line', description: 'Fluid 4-step draw-to-cut chain with a strong Step 1 lunge.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Kesagiri Lunge', description: 'Rising diagonal gap-closer (31 dmg); rewards outer edge sweetspot.', damageMultiplier: 1.4, rangeMultiplier: 1.1, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Draw-Line Piercer', description: 'Fast repositioning linear thrust (42 dmg, +4 THR pierce).', damageMultiplier: 1.8, rangeMultiplier: 1.35, cooldown: 7.0, energyCost: 18 },
    { slot: 4, name: 'Mune-Uchi Ridge Guard', description: 'Balanced guard/parry; timed deflect counters (52 dmg).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Iaijutsu Flash', description: 'Sheathed pause into wide horizontal cleave (66 dmg) with high lunge.', damageMultiplier: 2.25, rangeMultiplier: 1.45, cooldown: 11.2, energyCost: 24 },
  ],
});

/**
 * 03. Khopesh — Hooked sickle-sword sharpened on the outer curve, engineered to catch shields and deliver axe-like chopping power.
 */
export const curved03KhopeshWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'curved_03_khopesh',
  name: 'Khopesh',
  category: 'Blades: Curved',
  archetypeNumber: '03',
  description:
    'An ancient sickle-sword featuring an outer-curved forward edge designed to hook shields and deliver sweeping slashes.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 25,
  shotsPerChain: 3,
  damagePerShot: 19,
  chainDuration: 0.85,
  reloadDuration: 0.35,
  canBlock: true,
  spriteStripBase64: blade_curved_khopesh,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Hook-Chop', description: 'Sickle-weighted chop-chop-slash chain hooked for guard disruption.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Hook Pull', description: 'Inward hook into quick follow-up nick (19 + 10 dmg) + 2.25x L1 shield strip & pull.', damageMultiplier: 1.4, rangeMultiplier: 1.05, cooldown: 3.8, energyCost: 12 },
    { slot: 3, name: 'Shield-Skirt Chop', description: '55% around-shield bypass chop (39 dmg) targeting Layer 2 DUR.', damageMultiplier: 1.75, rangeMultiplier: 1.2, cooldown: 6.8, energyCost: 18 },
    { slot: 4, name: 'Sickle Catch', description: 'Hook-parry guard; timed catch opens foe posture (48 counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Sun-Reap Rend', description: 'Heavy hook-yank into overhead chop (24 + 37 dmg) breaking Mode A blocks.', damageMultiplier: 2.2, rangeMultiplier: 1.25, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 04. Shotel — Deeply curved, nearly semicircular blade that can be used to hook and stab around an opponent's guard or shield.
 */
export const curved04ShotelWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'curved_04_shotel',
  name: 'Shotel',
  category: 'Blades: Curved',
  archetypeNumber: '04',
  description:
    'A deeply curved, sickle-like highlands blade engineered to reach around shields and bypass an opponent’s guard.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 26,
  shotsPerChain: 4,
  damagePerShot: 14,
  chainDuration: 0.85,
  reloadDuration: 0.35,
  canBlock: true,
  spriteStripBase64: blade_curved_shotel,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Crescent Reach', description: 'Deep 110° wrap-arc slash into inner-edge hook chops.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Crescent Feint', description: 'Evasive side-step outer slash (29 dmg) at 110° arc.', damageMultiplier: 1.4, rangeMultiplier: 1.1, cooldown: 3.9, energyCost: 12 },
    { slot: 3, name: 'Blind-Arc Hook', description: '2-hit wrap-in / rip-out (20 + 19 dmg, 55% bypass) ignoring frontal guard.', damageMultiplier: 1.75, rangeMultiplier: 1.15, cooldown: 6.8, energyCost: 18 },
    { slot: 4, name: 'Curve-Screen Ward', description: 'Angled deflect guard redirecting glances into a wrap cut (48 dmg).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Twin-Moon Reversal', description: 'Outer slash into reverse-edge hook rip (28 + 33 dmg) around shields.', damageMultiplier: 2.2, rangeMultiplier: 1.3, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 05. Odachi — Impossibly long, sweeping two-handed field sword built to cut down cavalry and cleave through multiple ranks in a single arc.
 */
export const curved05OdachiWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'curved_05_odachi',
  name: 'Odachi',
  category: 'Blades: Curved',
  archetypeNumber: '05',
  description:
    'An immense two-handed battlefield sword with a sweeping edge, deployed to sweep through mounted vanguards on open fields.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Pierce',
  range: 36,
  shotsPerChain: 3,
  damagePerShot: 23,
  chainDuration: 1.15,
  reloadDuration: 0.59,
  canBlock: true,
  spriteStripBase64: blade_curved_odachi,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Centrifugal Sweep', description: 'Long 130° sweeping slash-slash-chop chain with heavy step-in.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Advancing Draw', description: 'Heavy stepping horizontal slash (35 dmg) pushing through light stagger.', damageMultiplier: 1.5, rangeMultiplier: 1.15, cooldown: 5.0, energyCost: 15 },
    { slot: 3, name: 'Sweeping Trench', description: 'Wide 130° lane-control cleave (47 dmg) with high J impulse.', damageMultiplier: 1.9, rangeMultiplier: 1.25, cooldown: 8.4, energyCost: 22 },
    { slot: 4, name: 'Long-Ridge Deflect', description: 'Wide 2H blade block (Mode A/B); heavy recoil mitigation (58 counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Centrifugal Horizon', description: 'Full-commit sweeping arc (74 dmg) with heavy forward drift and knockback.', damageMultiplier: 2.4, rangeMultiplier: 1.4, cooldown: 13.0, energyCost: 28 },
  ],
});

/**
 * 06. Kilij — Sabre that curves sharply toward a flared, double-edged tip (yelman), adding brutal weight and speed to the end of every slash.
 */
export const curved06KilijWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'curved_06_kilij',
  name: 'Kilij',
  category: 'Blades: Curved',
  archetypeNumber: '06',
  description:
    'A nomad cavalry sabre with a flared, double-edged tip that shifts kinetic mass forward to produce devastating draw-cuts.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 27,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 0.9,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: blade_curved_kilij,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Cavalry Curve', description: 'Rising 105° slash-chop-slash chain riding glide momentum.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Passing Slash', description: 'Glide-preserving curve cut (31 dmg) scaling with μ > 0.', damageMultiplier: 1.4, rangeMultiplier: 1.05, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Belly-Edge Cleave', description: 'Deep curved slash (42 dmg) with heightened Layer 2 DUR shred.', damageMultiplier: 1.8, rangeMultiplier: 1.25, cooldown: 7.2, energyCost: 19 },
    { slot: 4, name: 'Saber Parry', description: 'Fast lateral deflect (Mode B); smooth recovery into glide momentum (52 counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Cavalry Arc', description: '2-hit passing double-slash (32 + 34 dmg) preserving forward glide momentum.', damageMultiplier: 2.25, rangeMultiplier: 1.25, cooldown: 11.5, energyCost: 25 },
  ],
});

/**
 * 07. Falx — Ferocious two-handed blade that curves forward like a scythe, concentrating immense tearing force into its inward-facing point.
 */
export const curved07FalxWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'curved_07_falx',
  name: 'Falx',
  category: 'Blades: Curved',
  archetypeNumber: '07',
  description:
    'A fearsome two-handed forward-curving war blade designed to hook over tower shields and split helmets with a scythe-like chop.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 32,
  shotsPerChain: 2,
  damagePerShot: 31,
  chainDuration: 0.9,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: blade_curved_falx,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '2-Step Ripper Hook', description: 'High-pull forward-curving chop-chop chain built to hook over shields.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Beak Hook-Chop', description: 'Overhead downward point-pick chop (31 dmg) with 55% shield bypass.', damageMultiplier: 1.5, rangeMultiplier: 1.15, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Guard-Ripper Yank', description: 'Heavy downward hook (42 dmg) stripping shields (2.25x L1) and DUR.', damageMultiplier: 1.9, rangeMultiplier: 1.2, cooldown: 8.2, energyCost: 21 },
    { slot: 4, name: 'Haft-Catch Brace', description: 'Reinforced 2H guard brace absorbing heavy mass (52 shove counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Armor-Split Cleave', description: 'Slow, devastating overhead rip (66 dmg) with peak DUR shred & stagger.', damageMultiplier: 2.4, rangeMultiplier: 1.3, cooldown: 12.8, energyCost: 28 },
  ],
});

/**
 * 08. Dao — Sturdy, broad-bladed single-edged sabre with a gentle curve, favored for its durability and aggressive sweeping momentum.
 */
export const curved08DaoWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'curved_08_dao',
  name: 'Dao',
  category: 'Blades: Curved',
  archetypeNumber: '08',
  description:
    'A single-edged broadsword from the eastern manufacturing clans featuring a flared slashing belly, balanced for rapid sweeping forms.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 27,
  shotsPerChain: 4,
  damagePerShot: 15,
  chainDuration: 0.9,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: blade_curved_dao,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Broad Cleave', description: 'Steady-march 115° slash-chop-slash-whirlwind broadsword chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Marching Cut', description: 'Advancing broad slash (31 dmg) with modest hyper-armor during step.', damageMultiplier: 1.45, rangeMultiplier: 1.1, cooldown: 4.1, energyCost: 13 },
    { slot: 3, name: 'Twin-Chop Advance', description: 'Two-step crowd-breaker (21 + 21 dmg) clearing frontal pressure.', damageMultiplier: 1.8, rangeMultiplier: 1.25, cooldown: 7.2, energyCost: 19 },
    { slot: 4, name: 'Broad-Flat Guard', description: 'Reliable Mode A shield-replacement block (52 push counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Tempest Ring', description: '360° advancing whirlwind (66 dmg) for multi-enemy rooms.', damageMultiplier: 2.25, rangeMultiplier: 1.25, cooldown: 11.5, energyCost: 25 },
  ],
});

/**
 * 09. Dadao — Heavy, cleaver-like war-blade with a long handle and a massive, top-heavy head built for brutal, armor-shearing chops.
 */
export const curved09DadaoWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'curved_09_dadao',
  name: 'Dadao',
  category: 'Blades: Curved',
  archetypeNumber: '09',
  description:
    'A heavy, two-handed military cleaver built with a broad tip, designed for brutal overhead chops through frontline armor lines.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Impact',
  range: 31,
  shotsPerChain: 2,
  damagePerShot: 35,
  chainDuration: 1.18,
  reloadDuration: 0.59,
  canBlock: true,
  spriteStripBase64: blade_curved_dadao,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '2-Step Execution Chop', description: 'Grounded 125° chop-whirlwind cleaver chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Pressing Cleave', description: 'Grounded step-in chop (35 dmg) resisting light interruption.', damageMultiplier: 1.5, rangeMultiplier: 1.0, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Shoulder-Check Chop', description: 'Heavy shove into broad cut (15 + 32 dmg) with high J impulse.', damageMultiplier: 1.9, rangeMultiplier: 1.2, cooldown: 8.4, energyCost: 22 },
    { slot: 4, name: 'Cleaver Wall', description: 'Heavy braced Mode A guard; slow raise, high stability (58 slam counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Execution Spin', description: 'Slow, high-commit 360° cleaver finish (74 dmg) with grounded knockdown.', damageMultiplier: 2.45, rangeMultiplier: 1.3, cooldown: 13.0, energyCost: 29 },
  ],
});

// ============================================================================
// CATEGORY 7: BLADES: STRAIGHT (01–09)
// ============================================================================

/**
 * 01. Cinquedea — Heavy, civilian short-sword with a broad, five-finger-wide base that tapers steeply to a sharp thrusting point.
 */
export const straight01CinquedeaWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'straight_01_cinquedea',
  name: 'Cinquedea',
  category: 'Blades: Straight',
  archetypeNumber: '01',
  description:
    'A broad, five-finger-wide guild dagger tapering sharply to a thrusting point, lethal in crowded alley ambushes.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 22,
  shotsPerChain: 5,
  damagePerShot: 11,
  chainDuration: 0.75,
  reloadDuration: 0.35,
  canBlock: true,
  spriteStripBase64: blade_straight_cinquedea,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '5-Step Flurry', description: 'Tight 60° thrust-slash flurry stepping inside enemy reach.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Five-Finger Lunge', description: 'Tight stepping thrust (29 dmg) aimed at armor gaps.', damageMultiplier: 1.35, rangeMultiplier: 1.05, cooldown: 3.4, energyCost: 10 },
    { slot: 3, name: 'Double Seam-Rip', description: 'Fast 2-hit thrust -> slash (20 + 19 dmg) with +4 THR pierce.', damageMultiplier: 1.7, rangeMultiplier: 1.1, cooldown: 6.0, energyCost: 16 },
    { slot: 4, name: 'Cross-Flat Catch', description: 'Narrow Mode B parry; timed catch opens riposte (48 dmg).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.4, energyCost: 5 },
    { slot: 5, name: 'Heart-Seeker Flurry', description: 'Short forward blink into triple-stab (18 + 18 + 25 dmg).', damageMultiplier: 2.1, rangeMultiplier: 1.15, cooldown: 9.8, energyCost: 22 },
  ],
});

/**
 * 02. Spatha — Straight, parallel-edged cavalry sword of medium length, designed for reliable, disciplined slashing and thrusting in formation.
 */
export const straight02SpathaWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'straight_02_spatha',
  name: 'Spatha',
  category: 'Blades: Straight',
  archetypeNumber: '02',
  description:
    'A straight, medium-length double-edged cavalry sword engineered by frontier garrisons for sweeping mounted slashes.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 28,
  shotsPerChain: 4,
  damagePerShot: 15,
  chainDuration: 0.9,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: blade_straight_spatha,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Cavalry Line', description: 'Balanced 85° slash-thrust-slash-thrust glide lunge chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Limitanei Thrust', description: 'Linear stepping thrust (31 dmg) preserving forward glide (μ > 0).', damageMultiplier: 1.4, rangeMultiplier: 1.1, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Praetorian Cut', description: 'Wide rising slash (42 dmg) tuned for outer-edge sweetspot.', damageMultiplier: 1.75, rangeMultiplier: 1.25, cooldown: 7.0, energyCost: 18 },
    { slot: 4, name: 'Flat-Side Ward', description: 'Balanced guard/parry (Mode A/B); crisp 52 counter cut.', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Cavalry Skewering', description: 'Full-commit charging thrust (66 dmg) with heavy impulse (J).', damageMultiplier: 2.2, rangeMultiplier: 1.3, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 03. Falchion — Single-edged straight sword that widens dramatically toward the tip, combining the handling of a sword with the cleaving weight of an axe.
 */
export const straight03FalchionWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'straight_03_falchion',
  name: 'Falchion',
  category: 'Blades: Straight',
  archetypeNumber: '03',
  description:
    'A single-edged heavy blade combining the balance of a sword with the forward weight and cutting bite of an axe.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 26,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 0.9,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: blade_straight_falchion,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Cleaver', description: 'Forward-leaning 95° chop-slash-chop cleaver chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Hewing Step', description: 'Angled side-step into chop (31 dmg) with bonus DUR shred & stagger.', damageMultiplier: 1.4, rangeMultiplier: 1.05, cooldown: 4.1, energyCost: 13 },
    { slot: 3, name: 'Clip-Point Split', description: 'Overhead chop (42 dmg) bypassing light frontal guard edges.', damageMultiplier: 1.8, rangeMultiplier: 1.15, cooldown: 7.2, energyCost: 19 },
    { slot: 4, name: 'Broad-Back Parry', description: 'Sturdy flat-blade Mode A block (52 shove counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Meat-Cleaver Drop', description: 'Heavy two-stage slash -> chop (26 + 40 dmg) shattering poise.', damageMultiplier: 2.25, rangeMultiplier: 1.2, cooldown: 11.5, energyCost: 25 },
  ],
});

/**
 * 04. Arming Sword — Quintessential knightly sidearm featuring a cruciform hilt and a double-edged blade balanced for one-handed use with a shield.
 */
export const straight04ArmingWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'straight_04_arming',
  name: 'Arming Sword',
  category: 'Blades: Straight',
  archetypeNumber: '04',
  description:
    'The quintessential knightly one-handed cross-hilted sword, balanced for agile thrusts, cuts, and paired shield maneuvers.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 28,
  shotsPerChain: 4,
  damagePerShot: 15,
  chainDuration: 0.9,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: blade_straight_arming,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Knightly Drill', description: 'Steady 85° slash-thrust-slash-chop cruciform swordplay.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Zornhau Cut', description: 'Descending diagonal slash (31 dmg) with clean recovery.', damageMultiplier: 1.4, rangeMultiplier: 1.0, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Half-Sword Thrust', description: 'Shortened-grip armor-piercing thrust (42 dmg, +5 THR).', damageMultiplier: 1.8, rangeMultiplier: 1.25, cooldown: 7.0, energyCost: 18 },
    { slot: 4, name: 'First-Ward Bind', description: 'Balanced Mode A/B crossguard deflect (52 counter thrust).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Pommel-to-Point', description: 'Pommel daze (18 dmg) into driving thrust finisher (48 dmg).', damageMultiplier: 2.25, rangeMultiplier: 1.3, cooldown: 11.2, energyCost: 24 },
  ],
});

/**
 * 05. Bastard Sword — Versatile hand-and-a-half sword with an extended grip, allowing the wielder to switch seamlessly between one- and two-handed leverage.
 */
export const straight05BastardWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'straight_05_bastard',
  name: 'Bastard Sword',
  category: 'Blades: Straight',
  archetypeNumber: '05',
  description:
    'A hand-and-a-half sword featuring an extended grip, allowing the wielder to switch fluidly between one-handed guard and two-handed power.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 30,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 0.9,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: blade_straight_bastard,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Versatile', description: 'Strong step-in 95° slash-thrust-chop chain usable 1H or 2H.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Posta di Donna', description: 'High-guard stepping chop (31 dmg) usable in 1H or 2H grip.', damageMultiplier: 1.45, rangeMultiplier: 1.1, cooldown: 4.2, energyCost: 13 },
    { slot: 3, name: 'Ricasso Leverage Thrust', description: 'Extended 2H thrust (42 dmg) with high guard-break J.', damageMultiplier: 1.85, rangeMultiplier: 1.2, cooldown: 7.4, energyCost: 19 },
    { slot: 4, name: 'Half-Sword Brace', description: 'Strong 2H ricasso deflect (Mode A/B; 52 counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Mordhau Murder-Stroke', description: 'Inverted crossguard strike (66 dmg) dealing heavy Impact DUR shred.', damageMultiplier: 2.3, rangeMultiplier: 1.3, cooldown: 11.8, energyCost: 25 },
  ],
});

/**
 * 06. Messer — Rugged, single-edged blade constructed like a massive knife, featuring a distinctive side-nail guard (nagel) to protect the knuckles.
 */
export const straight06MesserWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'straight_06_messer',
  name: 'Messer',
  category: 'Blades: Straight',
  archetypeNumber: '06',
  description:
    'A heavy, single-edged knife-sword fitted with a distinct guard lug, favored by frontline skirmishers and duelists.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 27,
  shotsPerChain: 4,
  damagePerShot: 14,
  chainDuration: 0.85,
  reloadDuration: 0.35,
  canBlock: true,
  spriteStripBase64: blade_straight_messer,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Knuckle-Guard', description: 'Aggressive forward-pushing 90° slash-chop-thrust-slash chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Nagel-Check', description: 'Pivot/slip step with knuckle-guard bash into quick slash (12 + 17 dmg).', damageMultiplier: 1.45, rangeMultiplier: 1.05, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'False-Edge Snap', description: 'Quick back-edge whip chop (39 dmg) punishing late blocks.', damageMultiplier: 1.8, rangeMultiplier: 1.15, cooldown: 7.0, energyCost: 18 },
    { slot: 4, name: 'Nagel Catch Parry', description: 'Reinforced side-lug Mode B parry (48 counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Entwining Riposte', description: 'Short hook-bind into overhead chop (24 + 37 dmg).', damageMultiplier: 2.25, rangeMultiplier: 1.2, cooldown: 11.2, energyCost: 24 },
  ],
});

/**
 * 07. Zweihander — Colossal two-handed greatsword sporting secondary parrying lugs above the ricasso, swung in wide figure-eights to break pike lines.
 */
export const straight07ZweihanderWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'straight_07_zweihander',
  name: 'Zweihander',
  category: 'Blades: Straight',
  archetypeNumber: '07',
  description:
    'A massive double-handed sword with flanged parrying lugs, wielded by frontline shock infantry to break spear lines.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Impact',
  range: 36,
  shotsPerChain: 3,
  damagePerShot: 23,
  chainDuration: 1.18,
  reloadDuration: 0.59,
  canBlock: true,
  spriteStripBase64: blade_straight_zweihander,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Pike-Breaker', description: 'Long 135° slash-thrust-whirlwind chain sweeping corridors.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Parierhaken Lunge', description: 'Forward point-drive thrust (35 dmg) pushing back chargers.', damageMultiplier: 1.5, rangeMultiplier: 1.15, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Half-Sword Pike-Sweep', description: 'Long 2H clearing slash (47 dmg) with wide J.', damageMultiplier: 1.9, rangeMultiplier: 1.25, cooldown: 8.5, energyCost: 22 },
    { slot: 4, name: 'Parry-Lug Deflect', description: 'Wide braced Mode A/B guard intercepting pikes (58 counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Gassenhauer Cyclone', description: 'Full-commit 360° alley-clearing whirlwind (74 dmg).', damageMultiplier: 2.45, rangeMultiplier: 1.35, cooldown: 13.0, energyCost: 29 },
  ],
});

/**
 * 08. Flamberge — Undulating, wave-bladed greatsword designed to transmit jarring vibrations into parrying weapons and saw through wounds.
 */
export const straight08FlambergeWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'straight_08_flamberge',
  name: 'Flamberge',
  category: 'Blades: Straight',
  archetypeNumber: '08',
  description:
    'A greatsword with an undulating, wave-shaped blade designed to induce heavy blade vibrations on parry and tear ragged cuts.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Pierce',
  range: 35,
  shotsPerChain: 3,
  damagePerShot: 23,
  chainDuration: 1.18,
  reloadDuration: 0.59,
  canBlock: true,
  spriteStripBase64: blade_straight_flamberge,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Undulating Saw', description: 'Long 125° slash-slash-chop wave-edge chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Wave-Edge Bind', description: 'Long undulating slash (35 dmg) with heightened 55% bypass pressure.', damageMultiplier: 1.5, rangeMultiplier: 1.1, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Sawing Draw-Cut', description: 'Dragging slash (47 dmg) inflicting high Layer 2 DUR shred.', damageMultiplier: 1.9, rangeMultiplier: 1.25, cooldown: 8.4, energyCost: 22 },
    { slot: 4, name: 'Rippling Lug Ward', description: '2H undulating parry brace (58 counter cleave).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Serrated Horizon', description: 'Heavy sweeping 125° arc (74 dmg) tearing through shields & plate.', damageMultiplier: 2.4, rangeMultiplier: 1.35, cooldown: 12.8, energyCost: 28 },
  ],
});

/**
 * 09. Executioner — Heavy, flat-tipped greatsword devoid of a thrusting point, concentrating all its mass into a wide, guillotine-like chopping blade.
 */
export const straight09ExecutionerWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'straight_09_executioner',
  name: 'Executioner',
  category: 'Blades: Straight',
  archetypeNumber: '09',
  description:
    'A heavy, flat-tipped two-handed blade balanced purely for forward momentum and decapitating downward chops.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Impact',
  range: 32,
  shotsPerChain: 2,
  damagePerShot: 35,
  chainDuration: 1.18,
  reloadDuration: 0.59,
  canBlock: true,
  spriteStripBase64: blade_straight_executioner,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '2-Step Flat-Tip Behead', description: 'Grounded high-commit chop-chop chain (zero thrusts).', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Measured Advance', description: 'Heavy step-in punish chop (35 dmg) catching enemy recovery frames.', damageMultiplier: 1.55, rangeMultiplier: 1.1, cooldown: 5.5, energyCost: 16 },
    { slot: 3, name: 'Shoulder-Check Hew', description: 'Heavy brace shove into downward chop (16 + 31 dmg).', damageMultiplier: 1.95, rangeMultiplier: 1.15, cooldown: 8.8, energyCost: 23 },
    { slot: 4, name: 'Broad-Flat Wall', description: 'Slow, massive-stability Mode A block (58 flat-slam counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.8, energyCost: 6 },
    { slot: 5, name: "Headsman's Fall", description: 'Slow, peak-commit overhead chop (74 dmg) with massive DUR shred & knockdown.', damageMultiplier: 2.55, rangeMultiplier: 1.25, cooldown: 14.0, energyCost: 30 },
  ],
});
