/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import { ORION_BUILD_LABEL } from '../../constants';

/**
 * Props for `OrionPatchNotesPanel`, providing an optional `onBack` callback for returning to the Title or Pause menu. Supports the React overlay HUD.
 */
export interface OrionPatchNotesPanelProps {
  onBack?: () => void;
}

type PatchNotesSectionId =
  | 'v226'
  | 'v225'
  | 'v224'
  | 'v223'
  | 'v222'
  | 'v221'
  | 'v220'
  | 'v216'
  | 'v215'
  | 'v214'
  | 'v213'
  | 'v212'
  | 'v211'
  | 'v21_systems'
  | 'tester_guide';

interface PatchBullet {
  title: string;
  summary: string;
  metricTag: string;
}

const V226_PATCH_ITEMS: PatchBullet[] = [
  {
    title: '36-Type Melee & 20-Relic Magitech Moveset Overhaul (BCU = 54)',
    metricTag: '36 BASE TYPES · 21 RELICS · BCU 56/62/70',
    summary:
      'Rebuilt every Action 1 combo chain and Actions 2–5 weapon skill across Blades: Curved (fluid combos & multi-hit flurries), Blades: Straight (repositioning + punishers like Half-Sword Thrust and Mordhau), Spears (unrivaled hard reach floor out-reaching Zweihander/Odachi/Mallet with softer <18px point-blank damage), and Impact & Axes (deliberate guard-breaks, stun, DUR shred, and hook-pulls). All values hold locked BCU = 54 parity (Action 1: 56/62/70; Tempo: 0.35s/0.45s/0.59s; Actions 2–5 Light 29/39/48/61, Med 31/42/52/66, Heavy 35/47/58/74).',
  },
  {
    title: 'Magitech Subtype Redefinitions, Renames & Decoupled Pairings',
    metricTag: 'SV-22 STILETTO · WZ-200 MANTICORE · S-2/S-9 TURBINES',
    summary:
      'Updated all 20 Magitech melee relics (plus BD-20 Bedivere’s Sword baseline) with donor martial archetype labels and pairing verdicts while preserving category and featArchetype links. SV-22 Stiletto Spatha is now SV-22 Stiletto (Rapier / Smallsword Fencer, standalone with allowNativePairing: false); WZ-200 Manacore Staff is now WZ-200 Manticore (Bo Staff / Spell-Polearm preserving A2 Resonance Detonation & A3 Area-Denial Flux Field); S-2 Turbine Khopesh decouples from Kaad clinch links; and S-2/S-9 operate as tethered roped-chain turbine blades.',
  },
  {
    title: 'Thin Curved Turbine Chains & Weight-Paced Multi-Hit Animations',
    metricTag: 'CURVED TETHER PATH · ACTIONS 2–5 MULTI-HIT',
    summary:
      'Thinned and curved turbine chains on S-2 Turbine Khopesh and S-9 Turbine Odachi so the tether smoothly trails the thrown blade path during both outbound whip-throws and return reels. Multi-hit melee and ranged weapon skills on Actions 2–5 now play each strike individually with distinct weight-paced pauses (e.g., 2-hit and 3-hit flurries, double-slashes, and multi-shaft volleys show every separate strike clearly).',
  },
  {
    title: 'Per-Hand Character Animation & Expressive Body Motion',
    metricTag: 'MAIN · SIDE · TWIN · DORSAL · GUARD',
    summary:
      'Audited all action sources so attacking with the side hand never swings the main hand, dorsal launches trigger their own silhouette, and idle hands hold a natural ready or guard pose. Pilot torso lean and recoil now scale distinctly per active hand and weapon weight across swings, thrusts, casts, and guards.',
  },
  {
    title: 'Top-to-Bottom UI Flip Toggle (Persistent HUD Layout)',
    metricTag: 'NORMAL / FLIPPED · SAVED IN GRAPHICS SETTINGS',
    summary:
      'Added a persistent HUD Position toggle (UI: NORMAL / UI: FLIPPED) inside Graphics Settings, Audio & HUD Settings, and the Pause Menu quick-toggle bar. Flipping the UI mirrors top and bottom HUD rails, cockpit bars, and feed scroll direction so pilots can choose their preferred viewport sightline.',
  },
];

const V225_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Path to Border Town Overhaul (3-Zone South Spine)',
    metricTag: '66 UNIFIED ROOMS · OLD CATHEDRAL PATH · RAID CAMP',
    summary:
      'Replaced the southern Dropsite spine with three new seamless areas: Old Cathedral Path (3,2 · 24×20) featuring a crossroads Wayfarer Lantern and ruined alcove cache, Border Town Gate Approach (3,0 · 35×27) carrying orc patrols, a fortified chasm house, and a backup Rusted Gate Key leading to the locked Border Town gate (4,0), and Forward Raid Camp (bog_raid_camp · 35×23) with a northern corrosive moat, 16 orc raiders, and a palisaded supply cache (dungeon_key) linking east to Mire Escarpment Overlook and south into East Ravine.',
  },
  {
    title: 'Sir Bedivere Cataphract Overhaul & 16-Frame Animated Sprites',
    metricTag: '2×200 HP · 1.40× PHASE 2 · 4-TIER INSTANCE',
    summary:
      'Rebuilt Sir Bedivere across overworld Bedivere’s Clearing (1,-1) and the isolated bedivere_instance trial arena as a true two-bar (200+200 HP) Camelot Cataphract wielding HL-310 Sarissa Pike, Knightly Heater Shield (upgraded to TI-400 Aegis Scutum on Hard Lv 25), and TI-350 Radiant Corona with 16-frame 4-facing walk/neutral animations. Exhausting Bar 1 drops his physical shield and escalates to a 1.40× tempo two-handed Phase 2; Hard Lv 25 adds full 25 feats, Over-Torque Heat (+30% DR vent), and 2.V1 Unfaltering. Campsite (0,0) supply cache C keeps its classic heirloom kit.',
  },
  {
    title: 'Starting Loadout Kits Upgraded (Lv 3–5) & Exact Custom Gear',
    metricTag: '6 KITS · Lv 3–5 · CUSTOM WEAPONS · PRE-SOCKETED FEATS',
    summary:
      'Updated all six starting loadout kits to spawn at their authored starting levels (Bastion Striker Lv 4 / 4G, Fortress Siege Lv 4 / 5G, Dawnforge Guardian Lv 3 / 3G, Phantom Recon Lv 3 / 4G, Arclight Artillery Lv 5 / 6G, and Sanctum Support Lv 3 / 3G) equipped with exact Custom weapons (plus Sanctum Æther Catalyst for Arclight Artillery) and pre-socketed starter feats. Pre-campfire leveling holds at each kit’s starting level until the first Campfire unlocks free leveling up to Level 20.',
  },
  {
    title: 'Knight’s Oath Retired (Legacy Save-Safe Cleanup)',
    metricTag: 'GRAIL FRAGMENTS KEPT · 134 FEATS · 41 ITEMS',
    summary:
      'Removed the deprecated Knight’s Oath reward feat and item from the Percival, Tristan, and Bors encounter rewards, catalogs, and combat multipliers while preserving the one-time Grail Fragment award and adding silent cleanup for older saves carrying knights_oath entries or flags.',
  },
  {
    title: 'Dead-Code Pruning, Doc Consolidation & v2.2.5 Verification Parity',
    metricTag: 'SAVE-SAFE PRUNE · 15 ACTION MODS · 73/73 TESTS',
    summary:
      'Pruned confirmed unused non-glob exports while preserving every backward-compatible save migration, legacy alias resolver, and import.meta.glob entity. Folded the standalone Bog Sequence & Bedivere spec into Orion’s canonical documentation, deprecated OPEN_DECISIONS in favor of Markdown TODO ledgers, documented all 15 Action Modifications, synchronized README, Field Manual, wiki index, and CODE_RULES baselines to v2.2.5, and verified 73/73 passing tests across all 7 test files (15 suites).',
  },
];

const V224_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Belldor Outskirts Node-Graph Realignment & 4 New Bog Landmarks',
    metricTag: '62 UNIFIED ROOMS · 4 NEW CAMPS · WILDS -> FOG',
    summary:
      'Realigned the 62×50 Unified Bog Grid to the Belldor Outskirts node-graph: Central Spawn (-3,0) connects West to Cathedral Courtyard (2,2), East to Bog Campfire (0,0), North through the new Supply Camp to the Upper Corridor (Ruined Bell Tower, Bedivere’s Camp, Northwest Chapel [Sir Tristan], and Northern Keep [Sir Bors]), Far East to the Sunken Reliquary (Sir Percival), and South down the Bog Lane past the new Raid Camp and Overlook into the Southeast Ravine (Orc War Chief) and Border Town North Gate (3,0). All 4 relic mini-dungeons and gated links to Town, Cathedral, Graveyard (6F Sunken Crypt), Prison, and Albion remain intact.',
  },
  {
    title: 'Open Interior Wilds vs. Outer Aether Fog Perimeter',
    metricTag: 'CLEAR WILDS · OUTER FOG RING · BUFFERED',
    summary:
      'Separated open interior Wilds from Aether Fog: unassigned interior terrain between Outskirts roads and landmarks is now clear, traversable Wilds (zero fog drain or vision squeeze), while Aether Fog and Deep-Fog Sanctums wrap strictly around the outer perimeter behind a dedicated Wilds buffer ring so no authored landmark touches raw Fog.',
  },
  {
    title: 'Border Town Raid Progression Control & Repeatable Guard Triggers',
    metricTag: '5s TORCH-SNUFF · GUARD TRIGGERS · GORGATH STOP',
    summary:
      'After surviving your first Border Town raid, speaking with Town Guards or Quartermaster Garrick lets you manually trigger repeatable raids on demand (launching a 5-second torch-snuff warning before Wave 1). Defeating Mire Chieftain Gorgath stops Border Town raids from auto-triggering while keeping guard-initiated raids repeatable whenever you want combat or salvage.',
  },
  {
    title: 'Orc Raider Combat Priority & Corner-Safe Grid Pathfinding',
    metricTag: 'PLAYER FIRST · NO WALL STUCKS · BFS NAV',
    summary:
      'Rebuilt Border Town raid targeting so Orc raiders prioritize the Pilot first, defending Militant Guards second, and open-street civilians last—ignoring sheltered vendors indoors and locking immediately onto you whenever struck or engaged in melee range. Added corner-safe BFS grid pathfinding so Orcs and defending Guards route cleanly around buildings and through doorways without getting stuck on walls.',
  },
  {
    title: 'v2.2.4 Dead-Code Pruning, Save-Safe Bog Relocation & Documentation Parity',
    metricTag: 'DEAD-CODE PRUNE · SAVE SAFETY · AUDIT REFRESH',
    summary:
      'Pruned confirmed unused symbols and stale comments across Project Orion while preserving every backward-compatible save migration, legacy item/feat alias, and safe-ground load relocation (including legacy Bog saves after the Outskirts shift). Folded the Belldor Outskirts specification into the canonical Field Manual and Index, refreshed CODE_RULES audit baselines, and bumped Project Orion to v2.2.4.',
  },
];

const V223_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Combat Economy Overhaul, Thermal Lockout & Anti-One-Shot Damage Caps',
    metricTag: '2.6s LOCKOUT · <=1.95× CAP · CLASS TEMPOS',
    summary:
      'Turned Energy and Reactor Heat into a deliberate spend-and-vent economy with a Running Hot warning (>=60% Heat) and a 2.6s Thermal Lockout at 100% Heat (clearing at <=35% Heat or early via a Timed Parry flush). Replaced global buff stacking and one-shot endgame skills with a unified two-bucket damage multiplier cap (<=1.95×), boss and elite per-hit integrity caps, distinct weapon class tempos, and save-safe playstyle pivots across progression trees.',
  },
  {
    title: 'Equipment Mods & Gemstone Expression Rebalance + Live Armor Triad Payoffs',
    metricTag: '9 GEM PERKS · 100/65/35/20% · 4 TRIADS',
    summary:
      'Gave all 9 weapon gemstones distinct behavioral perks with duplicate diminishing returns [100%, 65%, 35%, 20%], Weapon Harmonic Diversity bonuses (2 colors: +1 Parry Vent & +6% Swap; 3+ colors: +2 Stability), and fixed Magitech Resonance Gem double-dipping. Rebalanced weapon components, splinter Action Mods (~0.60× per bolt on 1->2 split, <=1.2× ceiling, +4 Heat), the 0.70× skill cooldown floor, and 11–13s Action 6 Tactical Utilities. Added a 0.85× chassis-wide taper on 4th+ matching armor gems and wired all four Tier 3 Armor Triads and Exterior Armor harmonics directly into live combat.',
  },
  {
    title: 'Multi-Floor Dungeon Extraction to B1F Starting Shrine',
    metricTag: 'EXTRACT -> B1F SHRINE · PRESERVED PROGRESS',
    summary:
      'Updated the Extract to Surface conduit action across all 5 multi-floor dungeons and descents (Undercroft, Crypts, Albion Prison, Sunken Spire, and Cathedral Ring) to return you to that dungeon’s safe B1F entry-buffer starting shrine while preserving floor progress until you rest or re-enter. Boss-defeat blue return campfires continue to warp you outside the dungeon entrance doorway.',
  },
  {
    title: 'v2.2.3 Dead-Code Cleanup & Full Documentation Parity',
    metricTag: 'ZERO-CALLER PRUNE · SAVE MIGRATIONS INTACT',
    summary:
      'Pruned unused legacy helpers, empty retired room exports, and orphaned retired plating sprites across Project Orion while preserving every active save migration and legacy alias. Synchronized all project documentation, codebase audit baselines, and in-game version badges to v2.2.3.',
  },
];

const V222_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Belldor Outskirts Nodegraph Revision, 6F Cathedral Crypts & Poe Campfire Encounter',
    metricTag: 'BOG KNIGHTS (c/d/e) · 6F CRYPTS · 2ND REST POE',
    summary:
      'Refined the Belldor Outskirts progression graph so Sir Percival (Sunken Reliquary), Sir Tristan (Drowned Chapel), and Sir Bors (Sunken Watchtower) drop the three Grail Offering relics directly in their Bog mini-dungeons (retiring the old Cathedral 3-Knight Sanctum), expanded the Cathedral Crypts to 6 floors (B1F–B6F), and tied the Poe lantern-spirit companion encounter to resting at the Bog Campfire a second time.',
  },
  {
    title: 'Persistent Lantern Mini-Map Reveals, Buffer-Only Poe Shrines & Expanded Dungeons',
    metricTag: 'FULL-AREA LANTERN PINS · 16×12 BUFFERS · 24×18 / 28×24',
    summary:
      'Lighting a Wayfarer Lantern now permanently pins its icon and reveals the entire room/area on the Local Mini-Map. Multi-floor dungeons and descents now open every floor with a safe 16×12 entry buffer (Poe Shrine on B1F only), expand combat rooms to 24×18 and boss arenas to 28×24, and place a safe, enemy-free 16×12 pre-boss Shrine buffer directly before every boss arena (including Bog Mini-Dungeons), scrubbing Shrines from all hostile rooms, Spoke Keeps, and boss arenas. Multi-floor progression is tracked independently per dungeon—Undercroft (4F), Crypts (6F), and Albion Prison (2F) are fixed-depth Dungeons while Spire and Ring are escalating Descents—and inter-floor transitions preserve all combat resources without free heals.',
  },
  {
    title: 'Live 2.5D Codex Enemy Models & Transparent Pickup Toasts (New Items + Gems)',
    metricTag: 'CODEX 2.5D MODELS · TRANSPARENT HUD TOASTS',
    summary:
      'Upgraded the Pilot Codex Bestiary list and detail inspector to render each enemy’s live 2.5D in-game model instead of colored circles. Restored crisp, transparent-background HUD notifications exclusively for first-time item, weapon, blueprint, and relic discoveries plus every gemstone pickup—keeping the viewport unobstructed.',
  },
  {
    title: 'Inspect-Gated Object Descriptions (+35% Bonus Loot), Blue Return Campfires & Hidden Boss Chests',
    metricTag: 'INSPECT +35% BONUS · BLUE CAMPFIRE · POST-DEFEAT LOOT',
    summary:
      'Moved world object descriptions into the Inspect context menu action; inspecting any unopened chest, cache, or fallen scout once grants a 35% chance to roll 1 extra contextual bonus item when opened. Defeating any boss and its arena hostiles (on both first-time and repeat kills) now ignites a centered blue Return-to-Entrance campfire (reusing the Campfire stone-and-log asset with an animated blue flame and blue-tinted room lighting) that warps you outside that dungeon or mini-dungeon entrance door. Boss-arena reliquaries and caches remain hidden beside the fire until the boss falls, then appear beside it (showing opened if previously looted).',
  },
];

const V221_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Feat-Driven Character Level (Direct 1:1 Expression of Socketed Feats)',
    metricTag: 'CLVL 1–20 = SOCKETED FEATS · MAX 20',
    summary:
      'Simplified character leveling so Character Level directly equals your active socketed Feats (1–20) once you reach your first Campfire Waystation. Socket up to 20 non-override Feats freely—each new Feat raises your level by +1 and unsocketing lowers it by -1 with a 100% Gemstone refund—while investing Gemstones into Pilot Disciplines unlocks Feat Tiers I–V (Lv 2 / 5 / 9 / 14 / 18).',
  },
  {
    title: 'Terrain-Fit Bog Squads, 3-Tier Bog Wurm Brood & Sanctum-Only Named Knights',
    metricTag: 'BOG WURM · QUEEN · HIVELORD · BOSS AI',
    summary:
      'Rebalanced Bog Expanse encounters with terrain-fit squads (Bog Wurms in corrosive water channels, Orc Warriors on causeway chokes, Orc Scouts & Bog Crawlers behind ruins). Split Bog Wurms into three tiers—Bog Wurm (mob), Bog Wurm Queen (Sunken Reliquary mini-boss), and Bog Wurm Hivelord (deep southwest hive boss). Named Grail Knights (Sir Percival, Sir Tristan, Sir Bors) now appear strictly as bosses in authored Grail and Cathedral sanctums while field knights are Camelot Knights, and all bosses scale higher in combat speed, strength, counter-reads, and phase combos.',
  },
  {
    title: 'Death Dungeon & Switch Resets + Repeatable Bosses with One-Time Boss Drops',
    metricTag: 'FULL RESET ON DEATH · UNIQUE DROPS ONCE',
    summary:
      'On death, all dungeon-type areas (Bog mini-dungeons, both Cathedral mini-dungeons, multi-floor Crypts/Keeps, and Æther Fog loops) and all non-permanent switches (local levers, barrier locks, treasure-alcove and event triggers) reset cleanly, while major world progression gates and opened treasure chests stay preserved. All bosses respawn and may be fought repeatedly, dropping unique boss rewards (relics, blueprints, boss gear, keys, and seals) strictly once and Scrap on repeat victories.',
  },
  {
    title: 'Dual Cathedral Bog-Style Mini-Dungeons & Unobstructed HUD',
    metricTag: '5,0 CATHEDRAL · 2,1 SUB-VAULT · CLEAN HUD',
    summary:
      'Rebuilt both Border Town Cathedral (5,0 → cath_d1..cath_boss) and the West Cathedral Sub-Vault (2,2 → wcath_d1..wcath_d4 → 2,1 Lady of the Lake Arena) using the Bog-style walled vestibule → enemy chambers → dedicated boss arena architecture. Removed the floating HUD pop-up notification banner to keep the 160×144 viewport clear, and added an always-visible Feats/Pilot Skills/Codex workspace switcher and inline notice strip inside the Satchel.',
  },
];

const V220_PATCH_ITEMS: PatchBullet[] = [
  {
    title: '5-Tier Martial Progression Spine & 6 Martial Pillars (Domain I)',
    metricTag: '25 FOUNDATIONAL NODES · MD-1.1..MD-6.5C',
    summary:
      'Replaced legacy Bucket A melee/guard feats with a unified 5-Tier Martial Spine across 6 Martial Pillars: Pillar 1 (Shield & Vanguard), Pillar 2 (Reach, Polearms & Gyro-Torque), Pillar 3 (Edge, Impact & Heavy Arcs), Pillar 4 (Paired & Off-Hand Coordination), Pillar 5 (Draw, Trajectory & Salvo), and Pillar 6 (Arcane-Martial Synthesis, including Tier V Apex capstones Salvo Link, Lightstorm Convergence, and Quantum Assassin).',
  },
  {
    title: '18 Historical Specialist (Tier IV) → Grandmaster (Tier V) Codex Pairs',
    metricTag: 'S-01..S-18 (2G) → G-01..G-18 (3G) · S-19 TWIN-SOUL',
    summary:
      'All 18 Historical Martial Codices are now Tier IV Specialist stances gated by Tier III Martial Disciplines (Rule P-11: Max 1 Active Specialist Codex), each unlocking a paired Tier V Grandmaster Capstone (G-01..G-18, Rule P-03: Max 2 Tier V Capstones) that supercharges Actions 2, 4, and 5. Added S-01 Sword & Buckler, S-02 Spear & Buckler, S-06 Legionary, S-14 Mounted Archer, and the intrinsic 0-slot Legendary S-19 Masamune & Muramasa Twin-Soul (alongside preserved S-19B Balmung Over-Drive).',
  },
  {
    title: 'MD-2.4 Single-Arm Gyro-Torque Mastery (Universal 1H 2H-Melee Grip)',
    metricTag: '15 TORQUE-LIMITED 2H CLASSES · +12% WINDUP · -15% J',
    summary:
      'Replaced the ad-hoc Phalanx 1H lance exception with Tier III MD-2.4 Single-Arm Gyro-Torque Mastery. Socket MD-2.4 to wield any of the 15 torque-limited 2H melee classes (Greatsword, Zweihander, Odachi, Poleaxe, Halberd, Lance, Pike, War Hammer, etc.) in 1H Grip alongside a Shield or Sidearm with transparent trade-offs (+12% swing windup/recovery, -15% Melee Impulse). Bows and Legendary Balmung remain strictly 2H.',
  },
  {
    title: 'One-Time Legacy Martial Spine Migration & 100% Gem Refund',
    metricTag: 'AUTOMATIC ON LOAD · TREES 0–5 PRESERVED',
    summary:
      'Existing pilot saves holding pre-v2.2.0 Bucket A feats or standalone Specialist Codices are automatically migrated once on load, refunding 100% of their retained gemstones into your inventory so you can immediately rebuild along the new 5-Tier Martial Spine. Trees 0–5, hardware, and v2.1.6 Native Equipment Links remain untouched.',
  },
];

const V216_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Universal Dorsal Launcher Mounting (Slot 1, Slot 2 & Slot 3)',
    metricTag: 'MAIN · SIDE · AUX · NEVER HIP-HOLSTERS',
    summary:
      'Launchers and Carriers (Quiver, Yebira, Sheaf, Bandolier, Battery, Rack, Plumbata, Kaad, Pangao, and their Magitech variants) can now be equipped in Main Hand (Slot 1), Side Hand (Slot 2), or Auxiliary Back (Slot 3). Dorsal Launchers never hip-holster under 2H weapons and never force a Side Hand weapon to holster when mounted in Slot 1, while Class II Energy Shields remain strictly Slot 3.',
  },
  {
    title: 'Independent Per-Slot Native Equipment Affinity Matrix (0-Feat Logistics)',
    metricTag: '11 PROVIDER FAMILIES · 8 WEAPON CLASSES · LEVEL 1',
    summary:
      'Natural historical and ergonomic weapon pairings now activate automatically from Level 1 with zero Feat gates across Custom, Magitech, and Legendary variants (including Legendary Aegis as a Class III Physical Shield provider). Each deployed weapon in Slot 1 and Slot 2 evaluates independently—supporting One-to-Many Broadcasts, competing dorsal carrier switching via [L] Long-Press, and 2H hip-holster suspension.',
  },
  {
    title: 'Scoped Logistics Payloads (Rule P-08 Compliant, Zero Damage Inflation)',
    metricTag: '+1 SKILL CHARGE · -8% TO -10% CD & RECOVERY',
    summary:
      'Native Equipment Interactions grant strictly ergonomic logistics—such as +1 skill charge (Quiver, Sheaf, Bandolier, Rack), -10% tactical reload/vent (Bandolier), -10% bow draw (Yebira), -8% to -10% skill cooldowns (Quiver, Yebira, Sheaf, Battery, Pangao, Plumbata), -10% swap & post-finisher recovery (Wakizashi/Cinquedea), and -10% guard/clinch recovery (Kaad & Physical Shields)—with zero flat damage multipliers, zero Action 4 overrides, and full Rule P-08 0.70× tempo clamping.',
  },
  {
    title: 'Subtle Ergonomic Link Badges in Pilot Satchel Loadout',
    metricTag: 'SATCHEL → LOADOUT → SLOTS',
    summary:
      'Active Native Equipment Links now display compact, high-legibility Ergonomic Link badges directly on the Main, Side, and Aux hardpoint rows in Satchel → LOADOUT → SLOTS, including live dorsal mount tags and clear suspension notices when a Side weapon is hip-holstered in 2H grip.',
  },
];

const V215_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'In-Place Custom Weapon Modification (Zero Duplicate Items)',
    metricTag: 'MODIFY IN PLACE · LIVE CUSTOM TAG & BADGES',
    summary:
      'Customizing a weapon now updates the existing weapon directly on its canonical base ID instead of minting separate duplicate weapon items. Modified weapons display live Custom naming (Custom <Name> or <Name> Custom) and active mod slot badges across the Master Crafter Forge, Pilot Satchel, and gameplay HUD, and legacy composite saves auto-migrate cleanly on load.',
  },
  {
    title: 'Select Any Owned Modifiable Weapon at the Master Crafter',
    metricTag: 'MAIN · SIDE · AUX · INV TARGET SELECTOR',
    summary:
      'The Cyclopean Master Crafter (4,0 Border Town & 6,-1 Artisan Bailey) is no longer restricted to your primary weapon slot. Pick any owned Custom weapon or open-domain Magitech relic across your Main, Side, Aux, or Inventory slots with live slot badges, workbench slot readouts, and one-click Strip controls (excluding sealed 0/0 monoliths and Legendaries).',
  },
  {
    title: 'Dual Forge Actions & Full Component Reuse on Strip or Swap',
    metricTag: 'FORGE TO INV · FORGE & MOUNT · FULL REUSE',
    summary:
      'Crafted weapon components now support both + FORGE TO INV (storing parts in your crafted inventory stock for later field mounting in the Satchel Armory) and ⚒ FORGE & MOUNT / MOUNT OWNED / SWAP OWNED (consuming owned stock at zero extra Scrap or Gem cost). Stripping or replacing any crafted or salvaged component returns the removed part and any socketed gemstones to inventory for reuse.',
  },
  {
    title: 'Master Crafter Action Mod Synthesis & Direct Chassis Slot Mounting',
    metricTag: 'ARM MOD 2 MELEE · ARM MOD 3 RANGED · FRAME MOD 3 MOBILITY',
    summary:
      'The Master Crafter Action Mods bench now lets you inspect all three active chassis Action Mod slots, synthesize mods directly to inventory (+ SYNTH TO INV) or mount immediately (⚒ SYNTH & MOUNT), mount any retained Action Mod (MOUNT ON SLOT), and unequip mounted mods cleanly while retaining them for later swaps.',
  },
];

const V214_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Lore, Equipment, Feat & Player-Action Driven Belldor Enemy AI',
    metricTag: 'ALL 9 ARCHETYPES · READABLE TELEGRAPHS',
    summary:
      'Every Belldor enemy, elite, Grail Knight, and boss now evaluates your live combat state—blocking, parrying, charging, dashing, bow-drawing, stealth, broken shields, and stagger recovery—and responds with faction-authentic maneuvers driven by their equipped weapons and active feats (Bog Crawler flanking & rotary darts, Bog Wurm water ambushes & corrosive anti-block spit, Orc Scout suppression fans & Warrior-screened healing, Orc Warrior & Gorgath guard-break slams and dorsal salvos, Camelot Knight shield walls, Sir Percival corona pulses, Sir Tristan buckler counter-lunges, Sir Bors enraged execution lunges, and Lady of the Lake blink-bursts & piercing lances).',
  },
  {
    title: 'Readable Windup Tell Rings, Enemy Guard Arcs & Energy Shield Bars',
    metricTag: 'EVERY SKILL HAS A TELL',
    summary:
      'Tactical enemy maneuvers now telegraph with color-coded tightening ground rings before impact (crimson for guard-breaks/execution lunges, amber for charges/salvos, cyan/violet for energy pulses and arcane lances), active enemy physical shield blocks render a frontal steel-blue guard arc, and Class II shielded enemies display a live Layer 1 shield bar.',
  },
  {
    title: 'Class II Energy Shield No-Damage Standby Window (Player & Enemy Parity)',
    metricTag: '10.0S BASE WAIT · HEAT CHARGING · UNIFIED',
    summary:
      'Unbroken Class II Advanced Energy Shields (Mote, Disc, Corona, Rhom) no longer constantly regenerate while taking pressure. Damaged unbroken shields enter Standby and hold without recharging until broken UNLESS no damage is taken for 10.0 seconds, after which steady Reactor Heat charging begins and immediately cancels on any incoming hit. Both players and Class II shielded enemies follow this exact rule.',
  },
  {
    title: 'Shield Recharge Rate Modifiers Now Tune the 10.0s No-Damage Wait',
    metricTag: 'CLAMPED 2.5S – 20.0S · NATIVE CHARGE RATE',
    summary:
      'All existing shield recharge rate modifiers—weapon components, exterior armor harmonics, Overclocked/Empowered Ward, and hot Thermal Siphon—now shorten or lengthen the 10.0s no-damage wait timer (clamped between 2.5s and 20.0s) rather than inflating native per-second recharge rates. Your HUD ESHD gauge and Satchel Status tab now show the live Standby countdown.',
  },
];

const V213_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Expanded 62×50 Unified Sunken Bog Expanse & Refined Causeways',
    metricTag: '620×450 TILES · 58 AUTHORED ROOMS',
    summary:
      'The Unified Sunken Bog Expanse has expanded from 26×18 chunks to 62×50 chunks (620×450 tiles across 58 authored rooms) with refined dry stone causeways, walled channels, and cleaner sightlines connecting all major landmarks.',
  },
  {
    title: 'Expanded Dry-Ground Starting Clearing [-3,0]',
    metricTag: '3×3 CHUNKS (26×22) · DRY SANCTUARY PAD',
    summary:
      'The Starting Clearing (-3,0) has been enlarged to a 3×3-chunk sanctuary centered on a broad dry-stone landing pad so new pilots always deploy solidly on dry ground free of corrosive bog water.',
  },
  {
    title: 'Four Structured Campaign Mini-Dungeons & Dedicated 3×3 Boss Arenas',
    metricTag: '4-ROOM APPROACH · 6-ROOM COMPLEX · 28×24 ARENA',
    summary:
      'Eastern Orc Ravine (1,0), Sunken Reliquary (-1,2), Drowned Chapel (1,2), and Sunken Watchtower (2,-2) now each feature a 4-room approach path leading into a 6-room walled enemy-populated mini-dungeon and culminate in a dedicated 3×3-chunk (28×24) boss arena.',
  },
  {
    title: 'Full Campfire Enemy & Boss Respawning',
    metricTag: 'ALL FOES & BOSSES RESPAWN · SAFE PROGRESSION',
    summary:
      'Resting at any Campfire Waystation now respawns all enemies across the world—including regular patrols, elites, mini-dungeon garrisons, mini-bosses, relic guardians, Grail Knights, and Lady of the Lake pedestal re-summoning—while preserving story flags, opened gates, and unique quest relics without duplication.',
  },
];

const V212_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Portable Satchel Armory Field Maintenance vs. Heavy Town Forging',
    metricTag: 'OWNED GEAR & GEMS IN FIELD',
    summary:
      'The portable Satchel [LOADOUT → ARMORY] workbench now operates as a dedicated Field Maintenance Rig: you can freely install, swap, or strip already-owned weapon components and internal sub-systems and socket/unsocket Gemstones (100% refund) anywhere in the field, while heavy Scrap + Gemstone synthesis and blueprint forging move to in-world Cyclopean Dwarf Vendors (with a Dev Mode field-craft bypass for testers).',
  },
  {
    title: 'Four Cyclopean Dwarf Vendors Co-Located Inside the Forge Shop',
    metricTag: 'BORDER TOWN FORGE [4,0] · ARTISAN BAILEY [6,-1]',
    summary:
      'All four specialized Cyclopean Vendors—the Custom Outfitter, Master Crafter, Magitech Artificer, and Relic Forgemaster—stand stationed together at their posts inside The Forge in Camelot Border Town (4,0) and The Artisan Bailey (6,-1). Interact with any vendor using [A] to open their dedicated forge & trade modal.',
  },
  {
    title: 'Custom Outfitter & Bedivere’s Signet Ring Surcharge',
    metricTag: '72 CUSTOM WEAPONS · +25% RING PENALTY AT [4,0]',
    summary:
      'The Cyclopean Custom Outfitter stocks all 72 canonical Custom weapon archetypes across the 8 weapon classes (25 Light / 35 Medium / 45 Heavy Scrap) plus field flasks and repair kits. In Camelot Border Town (4,0), carrying Sir Bedivere’s stolen Signet Ring without clearing the Orc Raid applies a +25% loyalist Scrap surcharge.',
  },
  {
    title: 'Master Crafter, Magitech Artificer & Relic Forgemaster',
    metricTag: 'BLUEPRINTS · 10:1 GEM CRUCIBLE · RELIC FUSION',
    summary:
      'The Master Crafter synthesizes all 33 Crafted Weapon Components, 17 Crafted Internal Sub-Systems, and 12 Cyclopean Armor Blueprint pieces (Sets 12–15). The Magitech Artificer hosts the 10:1 Gemstone Transmutation Crucible (moved exclusively from Campfires), 44 Magitech Relics, and 47 manufacturer sub-systems. The Relic Forgemaster binds Lore-Bound Companions (Scabbard of Avalon, Juuchi Yosamu, Medusa’s Head) and honors Lake of Fire Knives and Balmung.',
  },
  {
    title: 'Three-Faction Belldor Enemy Equipment, Active Feats & Forge Blueprint Drops',
    metricTag: 'ICHOR L3 · MANA L2 · ETHER L1 · SETS 12–15 BLUEPRINTS',
    summary:
      'All Belldor enemies and bosses now deploy their exact three-faction kits—Novarin Orc Warbands (Ichor / High Layer 3 Frame HP), Camelot Knights & Grail Champions (Mana / High Layer 2 Armor), and Æther & Bog Creatures (Ether / High Layer 1 Shields). Defeating enemies rolls drops directly from their equipped weapons, looted weapon components (wmod_*), non-crafted hardware, and socketed gemstones, while Novarin Orcs and Grail Knights wearing Sets 12–15 drop their Forge Armor Blueprints (bp_armor_*) to craft at the Cyclopean Master Crafter (inspectable in CODEX → BESTIARY).',
  },
  {
    title: 'Sir Tristan Reworked into Canonical Dawnblade Duelist',
    metricTag: 'HL-110 DAWNBLADE · TI-110 AEGIS BUCKLER · SET 12',
    summary:
      'Sir Tristan has been rebuilt from a kiting archer into his canonical Grail Knight Dawnblade Duelist doctrine: clad in Set 12 Camelot Knight Errant plate and S-04 Knightly Bastard-Sword posture, he advances behind his TI-110 Aegis Buckler frontal guard and unleashes HL-110 Dawnblade melee counter-lunges paired with Conduit-Vented golden beam-cleave waves.',
  },
];

const V211_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Class I Basic Aether Field Energy Draw & Dynamic Recovery',
    metricTag: '2 E / HIT · 5.0S BASE REBOOT',
    summary:
      'Default chassis Class I Aether Fields now draw 2 Energy from your Reactor reservoir whenever they shave damage off an incoming hit. If a hit lands with less than 2 Energy remaining, the field absorbs what it can and triggers a 0.45s 0-Energy Power-Trip Collapse, breaking the field. Broken Class I fields now natively reboot with dynamic recovery scaling from your Reactor Heat venting and Shield Regen Delay modifiers.',
  },
  {
    title: 'Core Reactor Equipment Efficiency Biases',
    metricTag: '-10% TO -15% ACTION ENERGY',
    summary:
      'Every Core Reactor now grants a dedicated Equipment Efficiency Bias tied to its manufacturer doctrine—reducing Action Energy Cost by 10% to 15% when using matching weapon families (such as Melee & Physical Shields on PNSY Turbine, Heavy Ordnance on RAD Battleheart, Guard & Wards on Trinity Manaheart, Light & Stealth on VX Phantom, Beam/Wave Casters on Arcanum Infinite Well, or Impact & Harmonic Wave on Sanctum Heartwell).',
  },
  {
    title: '0G Active Loader Internal Cooldowns & Playstyle Triggers',
    metricTag: '0.90S – 1.20S ICD',
    summary:
      'Parallel 0G Active Loading sub-systems have been tuned to supplement Core Reactors rather than replace them via rapid swap or light-attack spam. Internal cooldowns now range from 0.90s to 1.20s with distinct Melee Finisher, Dash/Parry, Guard/Sweetspot, Heavy Slam, and Ranged Salvo triggers.',
  },
  {
    title: 'Global Crowd Control Diminishing Returns',
    metricTag: '100% → 50% → 3.0S UNSTOPPABLE',
    summary:
      'Sequential Hard Crowd Control effects (Stun, Grounded Knockdown, and Petrify) now track a rolling 6.0s Diminishing Returns window. The 1st CC applies 100% duration, the 2nd within 6.0s applies 50% duration, and a 3rd attempt grants the target 3.0s of Unstoppable Grace (immune to Stun, Knockdown, and Stagger).',
  },
  {
    title: 'Non-Guard Damage Reduction Cap (Rule P-08)',
    metricTag: '35% MAX NON-GUARD DR',
    summary:
      'Passive and active non-guard Damage Reduction sources from feats, stances, and relics (such as Martyr’s Resolve, Veil of Mercy, and fused Yawarakai-Te) now combine multiplicatively up to a hard cap of 35% total Damage Reduction before Layer 2 Armor Rating and directional Guard mitigation are applied.',
  },
  {
    title: 'Class II Energy Shield Projector Slot Alignment',
    metricTag: 'SLOT 3 AUX BACK MOUNT ONLY',
    summary:
      'Class II Advanced Energy Shield Projectors (Corona, Mote, Disc, and Rhom) equip strictly in the dorsal Slot 3 Auxiliary Back Mount, while Class III Physical Shields (Buckler, Heater, Norman, Scutum, Tower, and Aegis) occupy Main/Side hand slots and qualify for Shield Charge and Guarded Fire.',
  },
];

const V21_OVERHAUL_ITEMS: PatchBullet[] = [
  {
    title: 'Three-Class Layer 1 Shield Architecture',
    metricTag: 'CLASS I / CLASS II / CLASS III',
    summary:
      'Layer 1 defense is divided into three distinct classes: Class I Basic Aether Field (built-in chassis flat damage shave), Class II Advanced Energy Shields (Slot 3 Aux dorsal projectors with a true 1:1 shield pool that enters Standby when damaged and charges via Reactor Heat only after a break reboot or 10.0s with no damage taken), and Class III Physical Shields (hand-held shields with directional Active Guard mitigation and a regenerating Guard Posture bar).',
  },
  {
    title: 'Discrete-Cycle Reactor Energy Bus & 0-Energy Collapse',
    metricTag: 'PULSE CYCLES · UPKEEP · DISCHARGE CAP',
    summary:
      'Reactors generate Energy in discrete cycle pulses (e.g., +28 E every 1.25s) while equipped hardware deducts Constant Upkeep (E/s). Every reactor also enforces a Discharge Cap (max E/s spend rate). Depleting stored Energy to 0 triggers a 0.45s Power-Trip Collapse that temporarily drops your Layer 1 field.',
  },
  {
    title: 'Three 0G Parallel Reactor Sub-System Slots',
    metricTag: 'STORAGE · DISCHARGE · ACTIVE LOADER',
    summary:
      'Your mech frame features three 0-Weight (0G) parallel sub-system slots alongside the Core Reactor: Energy Storage Capacitors (reservoir & upkeep tuning), Discharge Bus Regulators (peak E/s throughput & thermal efficiency), and Active Loading Dynamos (combat-triggered energy & heat recovery).',
  },
];

const TESTER_GUIDE_ITEMS: PatchBullet[] = [
  {
    title: 'First Campfire & Feat-Driven Leveling (CLVL 1–20)',
    metricTag: 'KIT START Lv 3–5 → FIRST CAMPFIRE → MAX 20',
    summary:
      'New pilots spawn at their selected kit’s starting level (Lv 3–5) in The Bog until interacting with the First Campfire (0,0). After attuning your first campfire, Character Level equals your active socketed Feats (1–20): spend Gemstones in Satchel → FEATS → Pilot Skills to unlock Feat Tiers I–V, then socket Feats (100% gem refund on unsocket) to advance directly up to Level 20.',
  },
  {
    title: 'Training Sandbox & All-Equipment Testing [-4,0]',
    metricTag: 'MAIN MENU → TRAINING',
    summary:
      'Select Training from the Main Menu or Pause Menu to enter the [-4,0] Sandbox at any time. All weapon racks, armor sets, Class II/III shields, Core Reactors, 0G sub-systems, and sparring dummies are unlocked for immediate build testing.',
  },
  {
    title: 'Reading the Clean Cockpit HUD & Defense Gauges',
    metricTag: 'AETH / ESHD · GRD · ENR · HEAT · NEW ITEM & GEM TOASTS',
    summary:
      'Top-left gauges display Layer 1 (AETH flat shave or ESHD pool with live Standby WAIT countdown, CHG heat-charging state, and CD break reboot), GRD (Class III Physical Shield Guard Posture when blocking), Layer 2 ARM durability, Layer 3 FRAME integrity, ENR (stored Energy + blue pulse cycle progress tick along the bottom edge), and HEAT. Transparent-background HUD notifications appear only for first-time item discoveries and every gemstone pickup, while contextual prompts and the Spell & Tactical State Helper Bar carry active combat feedback.',
  },
  {
    title: 'Developer Telemetry & Field Craft Bypass (Dev Mode)',
    metricTag: 'F3 / BACKTICK OR PAUSE MENU',
    summary:
      'Testers can toggle Developer Mode in the [START] Pause Menu or Settings (or press [F3] / [`]) to inspect exact BCU damage values, inertia Δv / stability deadbands, equipment IDs, and room coordinates, and to unlock the [DEV CRAFT BYPASS] inside the portable Satchel Armory.',
  },
];

/**
 * Renders the player-facing Patch Notes & Tester Briefing panel inside the Title Menu and Pause Menu. Supports the React overlay HUD.
 */
export const OrionPatchNotesPanel: React.FC<OrionPatchNotesPanelProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<PatchNotesSectionId>('v226');

  const items =
    activeTab === 'v226'
      ? V226_PATCH_ITEMS
      : activeTab === 'v225'
        ? V225_PATCH_ITEMS
      : activeTab === 'v224'
        ? V224_PATCH_ITEMS
        : activeTab === 'v223'
        ? V223_PATCH_ITEMS
        : activeTab === 'v222'
          ? V222_PATCH_ITEMS
          : activeTab === 'v221'
            ? V221_PATCH_ITEMS
            : activeTab === 'v220'
              ? V220_PATCH_ITEMS
              : activeTab === 'v216'
                ? V216_PATCH_ITEMS
                : activeTab === 'v215'
                  ? V215_PATCH_ITEMS
                  : activeTab === 'v214'
                    ? V214_PATCH_ITEMS
                    : activeTab === 'v213'
                      ? V213_PATCH_ITEMS
                      : activeTab === 'v212'
                        ? V212_PATCH_ITEMS
                        : activeTab === 'v211'
                          ? V211_PATCH_ITEMS
                          : activeTab === 'v21_systems'
                            ? V21_OVERHAUL_ITEMS
                            : TESTER_GUIDE_ITEMS;

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 text-[10px] font-mono text-[#e2e8f0] overflow-hidden">
      {/* Header & Section Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#334155] shrink-0">
        <div>
          <div className="text-[11px] sm:text-[12px] font-black tracking-wider text-[#ffd27d]">
            PROJECT ORION — PATCH NOTES &amp; TESTER BRIEFING
          </div>
          <div className="text-[9px] text-[#94a3b8]">
            Build {ORION_BUILD_LABEL} Melee &amp; Magitech Movesets, Per-Hand Combat Motion &amp; Flippable HUD · Player-Facing Overview
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v226');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'v226'
                ? 'bg-[#3b0764] text-[#e9d5ff] border-[#a855f7]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.2.6 Movesets &amp; HUD
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v225');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'v225'
                ? 'bg-[#78350f] text-[#fde68a] border-[#f59e0b]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.2.5 Path &amp; Bedivere
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v224');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'v224'
                ? 'bg-[#064e3b] text-[#6ee7b7] border-[#10b981]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.2.4 Outskirts &amp; Raids
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v223');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'v223'
                ? 'bg-[#14532d] text-[#86efac] border-[#22c55e]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.2.3 Balance &amp; Cleanup
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v222');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'v222'
                ? 'bg-[#082f49] text-[#7dd3fc] border-[#38bdf8]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.2.2 Outskirts &amp; QoL
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v221');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'v221'
                ? 'bg-[#172554] text-[#93c5fd] border-[#60a5fa]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.2.1 Leveling &amp; Bosses
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v220');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'v220'
                ? 'bg-[#2b200b] text-[#fde047] border-[#eab308]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.2.0 Martial Codices
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v216');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'v216'
                ? 'bg-[#042f2e] text-[#5eead4] border-[#14b8a6]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.1.6 Native Links
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v215');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'v215'
                ? 'bg-[#1e293b] text-[#fdba74] border-[#f97316]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.1.5 Master Crafter
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v214');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'v214'
                ? 'bg-[#1e293b] text-[#f9a8d4] border-[#ec4899]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.1.4 Tactical AI &amp; Shields
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v213');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'v213'
                ? 'bg-[#1e293b] text-[#5eead4] border-[#14b8a6]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.1.3 Bog &amp; Respawn
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v212');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'v212'
                ? 'bg-[#1e293b] text-[#ffd27d] border-[#f59e0b]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.1.2 Vendors &amp; Forge
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v211');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'v211'
                ? 'bg-[#1e293b] text-[#fde047] border-[#facc15]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.1.1 Balance Patch
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v21_systems');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'v21_systems'
                ? 'bg-[#1e293b] text-[#7dd3fc] border-[#38bdf8]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.1 Shield &amp; Energy Core
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('tester_guide');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'tester_guide'
                ? 'bg-[#1e293b] text-[#86efac] border-[#4ade80]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            Tester Quick Guide
          </button>
        </div>
      </div>

      {/* Scrollable Patch Notes List */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
        {items.map((item) => (
          <article
            key={item.title}
            className="p-2 bg-[#0b111e]/95 border border-[#1e293b] rounded-xs space-y-1"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[10px] sm:text-[11px] font-bold text-[#f8fafc]">
                {item.title}
              </h3>
              <span className="text-[9px] font-mono font-bold text-[#38bdf8] tabular-nums">
                {item.metricTag}
              </span>
            </div>
            <p className="text-[9px] sm:text-[10px] text-[#cbd5e1] leading-relaxed">
              {item.summary}
            </p>
          </article>
        ))}
      </div>

      {/* Footer Bar */}
      <div className="pt-1.5 border-t border-[#1e293b] flex items-center justify-between text-[9px] text-[#94a3b8] shrink-0">
        <span>ACTIVE BUILD: {ORION_BUILD_LABEL} · BELLDOR EXPEDITION</span>
        {onBack && (
          <button
            type="button"
            onClick={() => {
              soundSystem.playMenuBeep();
              onBack();
            }}
            className="px-2.5 py-0.5 bg-[#1e293b] hover:bg-[#334155] text-[#f8fafc] border border-[#475569] rounded-xs text-[9px] font-bold cursor-pointer"
          >
            ← Back [B]
          </button>
        )}
      </div>
    </div>
  );
};
