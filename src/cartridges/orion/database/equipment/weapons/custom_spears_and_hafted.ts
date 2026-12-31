/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WeaponDefinition } from '../../../types';
import {
  impact_axe_battle,
  impact_axe_cudgel,
  impact_axe_hammer,
  impact_axe_labrys,
  impact_axe_mace,
  impact_axe_mallet,
  impact_axe_parashu,
  impact_axe_spike,
  impact_axe_tomahawk,
  spear_boar,
  spear_broad,
  spear_javelin,
  spear_lance,
  spear_partisan,
  spear_pike,
  spear_short,
  spear_spetum,
  spear_winged,
} from './base_sprites';
import { buildCustomizableWeapon } from './builder';

// ============================================================================
// CATEGORY 4: SPEARS (01–09)
// ============================================================================

/**
 * 01. Short Spear — Manageable six-foot shaft tipped with a simple iron point, balanced for quick one-handed thrusts or two-handed skirmishing.
 */
export const spear01ShortWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'spear_01_short',
  name: 'Short Spear',
  category: 'Spears',
  archetypeNumber: '01',
  description:
    'A handy six-foot thrusting spear built for swift one-on-one skirmishing and close-quarters combat.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 40,
  shotsPerChain: 4,
  damagePerShot: 14,
  chainDuration: 0.78,
  reloadDuration: 0.35,
  canBlock: true,
  spriteStripBase64: spear_short,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Skirmish Thrust', description: 'Long (Floor+) 45° thrust-thrust-slash-thrust skirmish chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Snap Lunge', description: 'Quick stepping thrust (29 dmg) for shield-gap poking.', damageMultiplier: 1.35, rangeMultiplier: 1.1, cooldown: 3.5, energyCost: 11 },
    { slot: 3, name: 'Double Jab', description: 'Rapid 2-hit linear thrust (20 + 19 dmg) with tight tracking.', damageMultiplier: 1.7, rangeMultiplier: 1.15, cooldown: 6.2, energyCost: 16 },
    { slot: 4, name: 'Shaft Ward', description: 'Light angled haft-deflect (Mode B); quick counter thrust (48 dmg).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Viper Strike', description: 'Fast darting thrust (61 dmg) ignoring +4 THR at tip.', damageMultiplier: 2.1, rangeMultiplier: 1.35, cooldown: 10.5, energyCost: 22 },
  ],
});

/**
 * 02. Winged Spear — Thrusting spear featuring two prominent lugs at the base of the blade to prevent over-penetration and trap enemy weapons.
 */
export const spear02WingedWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'spear_02_winged',
  name: 'Winged Spear',
  category: 'Spears',
  archetypeNumber: '02',
  description:
    'A thrusting spear flanked by side lugs behind the head to prevent over-penetration and entangle enemy weapon shafts.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 42,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 0.95,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: spear_winged,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Lugged Thrust', description: 'Long+ 45° thrust-thrust-chop chain stopping cleanly at the lugs.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Cross-Lug Drive', description: 'Forward thrust (31 dmg) pushing back light rushers.', damageMultiplier: 1.4, rangeMultiplier: 1.05, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Wing Hook-Sweep', description: 'Side-lug guard-opening hook (42 dmg) stripping enemy posture.', damageMultiplier: 1.75, rangeMultiplier: 1.15, cooldown: 7.0, energyCost: 18 },
    { slot: 4, name: 'Lug-Catch Brace', description: 'Balanced 2H shaft guard (Mode A/B; 52 counter thrust).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Pinning Skewer', description: 'Heavy tip-sweetspot thrust (66 dmg) with high J knockback.', damageMultiplier: 2.2, rangeMultiplier: 1.3, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 03. Javelin — Light, front-weighted spear tapered for aerodynamic flight, equally suited for rapid close-quarters stabs or hurling.
 */
export const spear03JavelinWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'spear_03_javelin',
  name: 'Javelin',
  category: 'Spears',
  archetypeNumber: '03',
  description:
    'A light, front-weighted throwing shaft weighted for maximum aerodynamic piercing upon ballistic impact.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 40,
  shotsPerChain: 3,
  damagePerShot: 19,
  chainDuration: 0.78,
  reloadDuration: 0.35,
  canBlock: true,
  spriteStripBase64: spear_javelin,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Dart-Thrust', description: 'Long (Floor+) 40° thrust-slash-thrust agile skirmish chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Skirmish Hurl', description: 'Quick thrown javelin projectile (29 dmg; short internal cycle).', damageMultiplier: 1.45, rangeMultiplier: 2.2, cooldown: 4.2, energyCost: 13 },
    { slot: 3, name: 'Vaulting Toss', description: 'Evasive backstep-hop (vz) throwing a piercing shaft (39 dmg).', damageMultiplier: 1.75, rangeMultiplier: 1.8, cooldown: 6.8, energyCost: 18 },
    { slot: 4, name: 'Parry-and-Slip', description: 'Light deflection into micro-backstep (48 counter poke).', damageMultiplier: 0.6, rangeMultiplier: 0.7, cooldown: 0.6, energyCost: 6 },
    { slot: 5, name: 'Piercing Volley', description: 'Rapid 2-shaft throw (30 + 31 dmg) with armor-piercing velocity.', damageMultiplier: 2.2, rangeMultiplier: 2.4, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 04. Spetum — Long polearm with a central thrusting spearhead flanked by two angled, crescent-shaped side blades for hooking and slashing.
 */
export const spear04SpetumWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'spear_04_spetum',
  name: 'Spetum',
  category: 'Spears',
  archetypeNumber: '04',
  description:
    'A long thrusting spear featuring two sharp, crescent-shaped side blades designed to hook armor and parry strikes.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 45,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 0.95,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: spear_spetum,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Forked Reach', description: 'Very long flared 60° thrust-chop-thrust control chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Trident Check', description: 'Wide forked thrust (31 dmg) catching dodging foes.', damageMultiplier: 1.45, rangeMultiplier: 1.1, cooldown: 4.2, energyCost: 13 },
    { slot: 3, name: 'Fluke Disarm-Pull', description: 'Side-blade guard-opening hook (42 dmg, 2.25x L1 strip).', damageMultiplier: 1.8, rangeMultiplier: 1.15, cooldown: 7.4, energyCost: 19 },
    { slot: 4, name: 'Forked Bind', description: 'Flared wing-guard (Mode B); binds weapons on timed block (52 counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.6, energyCost: 5 },
    { slot: 5, name: 'Raking Impale', description: 'Driving thrust into wrenching pull-out (26 + 40 dmg).', damageMultiplier: 2.25, rangeMultiplier: 1.3, cooldown: 11.5, energyCost: 25 },
  ],
});

/**
 * 05. Broad Spear — Heavy-duty spear sporting a wide, leaf-shaped blade capable of delivering deep, cleaving cuts as well as punctures.
 */
export const spear05BroadWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'spear_05_broad',
  name: 'Broad Spear',
  category: 'Spears',
  archetypeNumber: '05',
  description:
    'A wide, leaf-bladed spear optimized to deliver vicious cutting wounds alongside heavy forward thrusts.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 42,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 0.95,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: spear_broad,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Heavy Head', description: 'Long+ wide 65° thrust-slash-thrust leaf-blade chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Leaf-Edge Cut', description: 'Wide sweeping slash (31 dmg) punishing side-steps.', damageMultiplier: 1.45, rangeMultiplier: 1.1, cooldown: 4.3, energyCost: 13 },
    { slot: 3, name: 'Heavy Skewering Thrust', description: 'Broad-bladed thrust (42 dmg) with strong DUR shred.', damageMultiplier: 1.8, rangeMultiplier: 1.25, cooldown: 7.5, energyCost: 19 },
    { slot: 4, name: 'Half-Shaft Guard', description: 'Sturdy 2H haft brace (Mode A; 52 shove counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.6, energyCost: 5 },
    { slot: 5, name: 'War-Spear Cleave', description: 'Stepping broad slash -> thrust (26 + 40 dmg) clearing tight rooms.', damageMultiplier: 2.25, rangeMultiplier: 1.25, cooldown: 11.8, energyCost: 25 },
  ],
});

/**
 * 06. Partisan — Aristocratic double-edged spear with symmetrical basal wings, balanced for nimble parrying and sweeping slashes.
 */
export const spear06PartisanWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'spear_06_partisan',
  name: 'Partisan',
  category: 'Spears',
  archetypeNumber: '06',
  description:
    'A broad double-edged spear head mounted with sharp basal projections, serving both as an officer’s insignia and a lethal thrusting tool.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 43,
  shotsPerChain: 4,
  damagePerShot: 15,
  chainDuration: 0.95,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: spear_partisan,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Sweeping Guard', description: 'Long+ 75° thrust-slash-thrust-slash steady glide chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Winged Slash', description: 'Advancing slash (31 dmg) using wide base-flanges to punish side-steps.', damageMultiplier: 1.45, rangeMultiplier: 1.1, cooldown: 4.2, energyCost: 13 },
    { slot: 3, name: 'Swordspear Sweep', description: 'Arcing 75° slash (42 dmg) punishing flanking mobs.', damageMultiplier: 1.8, rangeMultiplier: 1.2, cooldown: 7.2, energyCost: 19 },
    { slot: 4, name: 'Flange-Lock Parry', description: 'Balanced guard/parry (Mode A/B) using broad base lugs (52 counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Partisan Flurry', description: 'Advancing thrust -> slash combo (26 + 40 dmg) at outer reach.', damageMultiplier: 2.3, rangeMultiplier: 1.35, cooldown: 11.5, energyCost: 25 },
  ],
});

/**
 * 07. Pike — Extremely long infantry polearm designed for formation warfare, keeping threats at a massive distance.
 */
export const spear07PikeWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'spear_07_pike',
  name: 'Pike',
  category: 'Spears',
  archetypeNumber: '07',
  description:
    'An impressively reaching pole topped with a compact steel point, built to break cavalry charges in massive phalanxes.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Pierce',
  range: 49,
  shotsPerChain: 2,
  damagePerShot: 35,
  chainDuration: 1.18,
  reloadDuration: 0.59,
  canBlock: true,
  spriteStripBase64: spear_pike,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '2-Step Formation Pike', description: 'Extreme-reach 30° thrust-thrust grounded brace (zero slashes).', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Hedge Set', description: 'Braced long-reach thrust (35 dmg) interrupting forward chargers (μ > 0).', damageMultiplier: 1.5, rangeMultiplier: 1.15, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Deep-Lane Impale', description: 'High-precision narrow thrust (47 dmg) piercing multiple targets.', damageMultiplier: 1.85, rangeMultiplier: 1.1, cooldown: 8.2, energyCost: 21 },
    { slot: 4, name: 'Phalanx Anchor', description: 'Grounded Mode A line-hold (58 counter thrust).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Sarissa Skewer', description: 'Full-commit ultra-long thrust (74 dmg) with peak J knockback.', damageMultiplier: 2.35, rangeMultiplier: 1.3, cooldown: 12.5, energyCost: 28 },
  ],
});

/**
 * 08. Boar Spear — Thick-shafted hunting spear reinforced with a heavy cross-guard behind the head to hold back charging beasts.
 */
export const spear08BoarWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'spear_08_boar',
  name: 'Boar Spear',
  category: 'Spears',
  archetypeNumber: '08',
  description:
    'A thick-shafted spear fitted with a sturdy cross-bar designed to halt charging beasts and armored vanguards dead in their tracks.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 42,
  shotsPerChain: 2,
  damagePerShot: 31,
  chainDuration: 0.95,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: spear_boar,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '2-Step Stop-Cross', description: 'Long+ 50° thrust-chop chain with high-impulse push.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Cross-Stop Thrust', description: 'Driving thrust (31 dmg) halting charging momentum on hit.', damageMultiplier: 1.5, rangeMultiplier: 1.1, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Bar-Shove Check', description: 'Heavy crossbar shove (42 dmg) with boosted J impulse & stagger.', damageMultiplier: 1.9, rangeMultiplier: 1.15, cooldown: 8.0, energyCost: 21 },
    { slot: 4, name: 'Stop-Bar Brace', description: 'Reinforced Mode A guard brace holding heavy mass (52 shove).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Tusk-Breaker Impale', description: 'Grounded high-impulse thrust (66 dmg) pinning targets back.', damageMultiplier: 2.4, rangeMultiplier: 1.25, cooldown: 12.5, energyCost: 28 },
  ],
});

/**
 * 09. Lance — Heavy, tapered cavalry polearm fitted with a flared hand-guard (vamplate), engineered to channel forward momentum into a single point.
 */
export const spear09LanceWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'spear_09_lance',
  name: 'Lance',
  category: 'Spears',
  archetypeNumber: '09',
  description:
    'A heavy, tapered cavalry spear fitted with a vamplate guard, designed to deliver the crushing momentum of a charge.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Impact',
  range: 50,
  shotsPerChain: 2,
  damagePerShot: 35,
  chainDuration: 1.18,
  reloadDuration: 0.59,
  canBlock: true,
  spriteStripBase64: spear_lance,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '2-Step Couched Drive', description: 'Extreme-reach 30° thrust-thrust charge drift (zero slashes).', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Couched Gliding Thrust', description: 'Forward-drifting thrust (35 dmg) scaling with glide (μ > 0).', damageMultiplier: 1.55, rangeMultiplier: 1.2, cooldown: 5.2, energyCost: 16 },
    { slot: 3, name: 'Shock Run', description: 'Heavy charging linear thrust (47 dmg) blasting through light poise.', damageMultiplier: 1.95, rangeMultiplier: 1.45, cooldown: 8.8, energyCost: 23 },
    { slot: 4, name: 'Vamplate Guard', description: 'Heavy frontal deflect using conical hand-guard (58 counter drive).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Full-Tilt Charge', description: 'Peak-commit linear charge thrust (74 dmg) with massive J overrun.', damageMultiplier: 2.5, rangeMultiplier: 1.55, cooldown: 13.5, energyCost: 30 },
  ],
});

// ============================================================================
// CATEGORY 5: IMPACT & AXES (01–09)
// ============================================================================

/**
 * 01. Cudgel — Simple, heavy-headed club of banded hardwood or iron, relying on raw, unrefined leverage to bruise and stagger.
 */
export const hafted01CudgelWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'hafted_01_cudgel',
  name: 'Cudgel',
  category: 'Impact & Axes',
  archetypeNumber: '01',
  description:
    'A weighted hardwood club reinforced with metal studs, delivering blunt concussive force through brute leverage.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Impact',
  range: 24,
  shotsPerChain: 4,
  damagePerShot: 14,
  chainDuration: 0.85,
  reloadDuration: 0.35,
  canBlock: true,
  spriteStripBase64: impact_axe_cudgel,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Batter', description: 'Tight 75° bash-chop-bash-chop stagger batter.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Rattling Blow', description: 'Snapping bash (29 dmg) adding extra stagger buildup.', damageMultiplier: 1.35, rangeMultiplier: 1.0, cooldown: 3.5, energyCost: 11 },
    { slot: 3, name: 'Flurry Club', description: 'Rapid 2-hit chop -> bash (20 + 19 dmg) pressuring light guard.', damageMultiplier: 1.7, rangeMultiplier: 1.05, cooldown: 6.2, energyCost: 16 },
    { slot: 4, name: 'Haft-Check Guard', description: 'Light angled ward (Mode B; 48 shove counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Skull-Tapper', description: 'Hopping overhead chop (61 dmg) with boosted knockdown J.', damageMultiplier: 2.1, rangeMultiplier: 1.15, cooldown: 10.0, energyCost: 22 },
  ],
});

/**
 * 02. Mace — Balanced metal shaft crowned with a flanged or knobbed head, engineered to dent plate and transfer shockwaves.
 */
export const hafted02MaceWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'hafted_02_mace',
  name: 'Mace',
  category: 'Impact & Axes',
  archetypeNumber: '02',
  description:
    'A flanged steel head mounted on an iron shaft, engineered specifically to crush rigid plate and cause trauma beneath armor.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Impact',
  range: 25,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 1.0,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: impact_axe_mace,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Flanged Swing', description: 'Firm 85° chop-bash-chop denting plate armor.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Flanged Smash', description: 'Stepping chop (31 dmg) ignoring partial armor glance.', damageMultiplier: 1.45, rangeMultiplier: 1.05, cooldown: 4.2, energyCost: 13 },
    { slot: 3, name: 'Armor-Dent Sweep', description: 'Heavy lateral bash (42 dmg) with high Layer 2 DUR shred.', damageMultiplier: 1.8, rangeMultiplier: 1.1, cooldown: 7.4, energyCost: 19 },
    { slot: 4, name: 'Boss-Bell Brace', description: 'Sturdy 1H haft guard (Mode A/B; 52 concussive counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.6, energyCost: 5 },
    { slot: 5, name: 'Choir Bell Slam', description: 'Grounded overhead chop (66 dmg) emitting a tight impact shock ring.', damageMultiplier: 2.25, rangeMultiplier: 1.2, cooldown: 11.5, energyCost: 25 },
  ],
});

/**
 * 03. Spike — Focused hafted weapon featuring a single heavy, curved steel pick designed to punch directly through thick plating.
 */
export const hafted03SpikeWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'hafted_03_spike',
  name: 'Spike',
  category: 'Impact & Axes',
  archetypeNumber: '03',
  description:
    'A dedicated armor-piercing war pick designed to concentrate striking force onto a fine steel tooth.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 24,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 0.95,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: impact_axe_spike,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Pick Drive', description: 'Narrow 60° chop-chop-thrust armor-seam pick chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Beak Hook', description: 'Downward piercing chop (31 dmg) bypassing light shield rims.', damageMultiplier: 1.4, rangeMultiplier: 1.05, cooldown: 3.8, energyCost: 12 },
    { slot: 3, name: 'Bec-de-Corbin', description: 'Slow, high-THR-pierce punch (42 dmg, +5 THR) punishing opened guards.', damageMultiplier: 1.8, rangeMultiplier: 1.1, cooldown: 6.8, energyCost: 18 },
    { slot: 4, name: 'Spike-Hook Catch', description: 'Angled weapon-catch Mode B parry (52 counter pick).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Plate-Seam Impale', description: 'Driving thrust into wrenching yank (26 + 40 dmg).', damageMultiplier: 2.2, rangeMultiplier: 1.15, cooldown: 11.0, energyCost: 24 },
  ],
});

/**
 * 04. Hammer — Compact, utilitarian war-hammer with a flat striking face and a rear counterweight, built for crisp, bone-breaking blows.
 */
export const hafted04HammerWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'hafted_04_hammer',
  name: 'Hammer',
  category: 'Impact & Axes',
  archetypeNumber: '04',
  description:
    'A compact war hammer featuring a flat striking face for crushing bone and an opposing beak for puncturing helmets.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Impact',
  range: 25,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 1.0,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: impact_axe_hammer,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step War-Hammer', description: 'Grounded 80° chop-bash-chop chain delivering concussive poise break.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Driving Blow', description: 'Forward-leaning chop (31 dmg) with strong J impulse.', damageMultiplier: 1.45, rangeMultiplier: 1.05, cooldown: 4.2, energyCost: 13 },
    { slot: 3, name: 'Ringing Concussion', description: 'Heavy horizontal bash (42 dmg) draining target stability.', damageMultiplier: 1.85, rangeMultiplier: 1.1, cooldown: 7.5, energyCost: 19 },
    { slot: 4, name: 'Square-Face Brace', description: 'Balanced two-surface Mode A block (52 shove counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.6, energyCost: 5 },
    { slot: 5, name: 'Anvil Drop', description: 'Heavy overhead slam (66 dmg) dealing peak Layer 2 DUR shred.', damageMultiplier: 2.3, rangeMultiplier: 1.2, cooldown: 11.8, energyCost: 26 },
  ],
});

/**
 * 05. Mallet — Enormous two-handed maul with an oversized block head of wood, lead, or stone, meant to flatten targets through sheer mass.
 */
export const hafted05MalletWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'hafted_05_mallet',
  name: 'Mallet',
  category: 'Impact & Axes',
  archetypeNumber: '05',
  description:
    'A heavy two-handed lead or iron head built for devastating, unbalanced blows that shatter defenses and stagger frames.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Impact',
  range: 28,
  shotsPerChain: 2,
  damagePerShot: 35,
  chainDuration: 1.18,
  reloadDuration: 0.59,
  canBlock: true,
  spriteStripBase64: impact_axe_mallet,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '2-Step Maul Slam', description: 'Heavy-commit 95° bash-chop siege maul chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Pressing Shove', description: 'Heavy haft-check bash (35 dmg) pushing back charging foes.', damageMultiplier: 1.55, rangeMultiplier: 1.1, cooldown: 5.5, energyCost: 16 },
    { slot: 3, name: 'Seismic Arc', description: 'Wide low-sweep chop (47 dmg) breaking poise lines.', damageMultiplier: 1.95, rangeMultiplier: 1.2, cooldown: 8.8, energyCost: 23 },
    { slot: 4, name: 'Maul Wall', description: 'Slow, massive-stability Mode A block (58 slam counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.8, energyCost: 6 },
    { slot: 5, name: 'Crater Breaker', description: 'Peak-commit overhead slam (74 dmg) with grounded AoE shockwave & knockdown.', damageMultiplier: 2.5, rangeMultiplier: 1.35, cooldown: 14.0, energyCost: 30 },
  ],
});

/**
 * 06. Tomahawk — Light, straight-hafted axe with a narrow bit, balanced for fast, aggressive hacking in close quarters or spinning throws.
 */
export const hafted06TomahawkWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'hafted_06_tomahawk',
  name: 'Tomahawk',
  category: 'Impact & Axes',
  archetypeNumber: '06',
  description:
    'A light, nimble throwing axe balanced with a straight haft, equally lethal in close melee or spun from the hand.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Light',
  primaryDamageType: 'Pierce',
  range: 24,
  shotsPerChain: 4,
  damagePerShot: 14,
  chainDuration: 0.85,
  reloadDuration: 0.35,
  canBlock: true,
  spriteStripBase64: impact_axe_tomahawk,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '4-Step Hatchet Flurry', description: 'Snappy forward-hop 85° chop-slash-chop-chop chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Skirmish Hurl', description: 'Thrown javelin/chakram axe (29 dmg) acting as a ranged interrupt / opening creator.', damageMultiplier: 1.35, rangeMultiplier: 2.0, cooldown: 3.5, energyCost: 11 },
    { slot: 3, name: 'Beard-Hook Pull', description: 'Inward hook (39 dmg) stripping shields (2.25x L1).', damageMultiplier: 1.75, rangeMultiplier: 1.05, cooldown: 6.5, energyCost: 17 },
    { slot: 4, name: 'Hatchet Slip-Parry', description: 'Fast 1H Mode B deflect (48 counter chop).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: "Raider's Leap", description: 'Aerial vault (vz) overhead chop (61 dmg) breaking Mode A blocks.', damageMultiplier: 2.15, rangeMultiplier: 1.2, cooldown: 10.5, energyCost: 23 },
  ],
});

/**
 * 07. Parashu — Broad, crescent-bladed war-axe weighted toward the tip to deliver deep, shearing cuts through limbs and shields.
 */
export const hafted07ParashuWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'hafted_07_parashu',
  name: 'Parashu',
  category: 'Impact & Axes',
  archetypeNumber: '07',
  description:
    'An ancient, crescent-bladed war axe from the southern mountain traditions, balanced for deep cleaving arc strikes.',
  equipmentRole: 'melee',
  handing: '1-hand',
  weightClass: 'Medium',
  primaryDamageType: 'Pierce',
  range: 27,
  shotsPerChain: 3,
  damagePerShot: 21,
  chainDuration: 0.95,
  reloadDuration: 0.45,
  canBlock: true,
  spriteStripBase64: impact_axe_parashu,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Crescent Hew', description: 'Sweeping 105° chop-slash-chop crescent axe chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Crescent Hew', description: 'Advancing curved chop (31 dmg) hooking guards open.', damageMultiplier: 1.4, rangeMultiplier: 1.15, cooldown: 4.0, energyCost: 12 },
    { slot: 3, name: 'Rim-Hook Rend', description: 'Deep curved chop (42 dmg) targeting Layer 2 DUR.', damageMultiplier: 1.8, rangeMultiplier: 1.1, cooldown: 7.2, energyCost: 19 },
    { slot: 4, name: 'Long-Beard Ward', description: 'Balanced haft-and-blade Mode A/B parry (52 counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.5, energyCost: 5 },
    { slot: 5, name: 'Sacred Cleave', description: 'Heavy stepping crescent slash -> chop (26 + 40 dmg).', damageMultiplier: 2.25, rangeMultiplier: 1.25, cooldown: 11.5, energyCost: 25 },
  ],
});

/**
 * 08. Labrys — Heavy, symmetrical double-bitted axe that uses its considerable rotational momentum to chain follow-up swings.
 */
export const hafted08LabrysWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'hafted_08_labrys',
  name: 'Labrys',
  category: 'Impact & Axes',
  archetypeNumber: '08',
  description:
    'A classical symmetrical double-bitted war axe representing divine balance and royal execution, dangerous on both forward and backswings.',
  equipmentRole: 'melee',
  handing: '2-hand',
  weightClass: 'Heavy',
  primaryDamageType: 'Impact',
  range: 30,
  shotsPerChain: 3,
  damagePerShot: 23,
  chainDuration: 1.18,
  reloadDuration: 0.59,
  canBlock: true,
  spriteStripBase64: impact_axe_labrys,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '3-Step Double-Bit Arc', description: 'Wide 125° chop-slash-whirlwind symmetrical twin-bit chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Alternating Sweep', description: 'Wide front slash (35 dmg) using the leading bit.', damageMultiplier: 1.5, rangeMultiplier: 1.1, cooldown: 4.8, energyCost: 15 },
    { slot: 3, name: 'Twin-Bit Reversal', description: 'Back-and-forth chop -> slash (22 + 25 dmg) covering both flanks.', damageMultiplier: 1.9, rangeMultiplier: 1.2, cooldown: 8.2, energyCost: 21 },
    { slot: 4, name: 'Double-Face Guard', description: 'Broad haft/flat Mode A brace (58 sweeping counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Cyclone Bit', description: 'Full-commit 360° advancing whirlwind (74 dmg) with high J.', damageMultiplier: 2.4, rangeMultiplier: 1.25, cooldown: 12.8, energyCost: 28 },
  ],
});

/**
 * 09. Battle Axe — Long-hafted, two-handed military axe with a wide, flared edge built to cleave through heavy infantry lines.
 */
export const hafted09BattleWeapon: WeaponDefinition = buildCustomizableWeapon({
  id: 'hafted_09_battle',
  name: 'Battle Axe',
  category: 'Impact & Axes',
  archetypeNumber: '09',
  description:
    'A purpose-built broad axe perched on a long haft, designed to sever limbs and split weak shields.',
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
  spriteStripBase64: impact_axe_battle,
  isPlaceholderAsset: false,
  actions: [
    { slot: 1, name: '2-Step Shield-Split', description: 'Heavy forward-commit 105° chop-chop shield-splitting chain.', damageMultiplier: 1.0, rangeMultiplier: 1.0, cooldown: 0, energyCost: 0 },
    { slot: 2, name: 'Bearded Step', description: 'Advancing chop (35 dmg) hooking light guards open.', damageMultiplier: 1.5, rangeMultiplier: 1.15, cooldown: 5.0, energyCost: 15 },
    { slot: 3, name: 'Shield-Splitter', description: 'Heavy downward chop (47 dmg) with peak DUR shred & 2.25x L1 strip.', damageMultiplier: 1.95, rangeMultiplier: 1.2, cooldown: 8.5, energyCost: 22 },
    { slot: 4, name: 'Huscarl Brace', description: 'Heavy 2H shaft Mode A guard (58 push counter).', damageMultiplier: 0.5, rangeMultiplier: 0.5, cooldown: 0.7, energyCost: 6 },
    { slot: 5, name: 'Overhead Execution', description: 'Slow, devastating chop (74 dmg) with massive J knockdown.', damageMultiplier: 2.45, rangeMultiplier: 1.3, cooldown: 13.0, energyCost: 29 },
  ],
});
