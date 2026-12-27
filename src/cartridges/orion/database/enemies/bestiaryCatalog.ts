/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EnemyEntity, EnemyWikiDefinition } from '../../types';

/**
 * Classification badge tier for Bestiary entries (base archetypes and field/fog/boss variants).
 */
export type BestiaryVariantTier =
  | 'Base'
  | 'Variant'
  | 'Summon'
  | 'Elite'
  | 'Mini-Boss'
  | 'Warden'
  | 'Fog Boss'
  | 'Boss';

/**
 * Specification for a named enemy variant derived from a canonical base `EnemyWikiDefinition`.
 */
export interface BestiaryVariantSpec {
  /** Stable canonical Bestiary ID (`${baseType}__${slug}`) */
  id: string;
  /** Base enemy archetype key in `ENEMY_REGISTRY` */
  baseType: string;
  /** Canonical display title shown in the Bestiary */
  name: string;
  /** Classification badge tier */
  tier: BestiaryVariantTier;
  /** Concise encounter habitat / spawn source note */
  habitat: string;
  /** Optional description override describing this variant's role */
  description: string;
  /** Optional accent emissive color */
  emissiveColor?: string;
  /** Approximate shield/armor/frame scaling multiplier relative to base archetype */
  statScale?: number;
  /** Approximate attack damage scaling multiplier relative to base archetype */
  damageScale?: number;
  /** Exact lowercase name prefixes or substrings that normalize to this variant */
  matchNames: string[];
}

/**
 * Unified Bestiary catalog entry representing either a base enemy archetype or a named variant.
 */
export interface BestiaryEntry {
  /** Canonical Bestiary ID (`type` for base archetypes, `${baseType}__${slug}` for variants) */
  id: string;
  /** Base enemy archetype key in `ENEMY_REGISTRY` */
  baseType: string;
  /** True when this entry is a variant of a base archetype */
  isVariant: boolean;
  /** Classification badge tier */
  tier: BestiaryVariantTier;
  /** Display name */
  name: string;
  /** Parent base archetype display name (set on variants) */
  parentName?: string;
  /** Encounter habitat or spawn source */
  habitat: string;
  /** Faction tag */
  faction: EnemyWikiDefinition['faction'];
  /** Weight class for display */
  weightClass?: EnemyWikiDefinition['weightClass'];
  /** Movement speed */
  speed: number;
  /** Effective display damage */
  damage: number;
  /** Primary damage type */
  damageType: EnemyWikiDefinition['damageType'];
  /** Effective shield preview */
  shields: EnemyWikiDefinition['shields'];
  /** Effective armor preview */
  armor: EnemyWikiDefinition['armor'];
  /** Effective frame integrity preview */
  frameIntegrity: number;
  /** Accent color for sprite preview and badges */
  emissiveColor?: string;
  /** Optional base64 sprite config from parent archetype */
  sprite?: EnemyWikiDefinition['sprite'];
  /** Field description */
  description: string;
  /** Lore quotation */
  lore: string;
  /** Inherited equipment loadout from parent archetype */
  equipmentLoadout?: EnemyWikiDefinition['equipmentLoadout'];
}

/**
 * Complete registry of all 47 named enemy variants spawned across Belldor landmarks,
 * off-path expanse chunks, Æther Fog loops, Relic Guardian arenas, multi-floor dungeons,
 * brood summons, and hostile town encounters.
 */
export const BESTIARY_VARIANT_SPECS: readonly BestiaryVariantSpec[] = [
  // ─── BOG CRAWLER VARIANTS ───────────────────────────────────────────────
  {
    id: 'bog_crawler__queen_broodling',
    baseType: 'bog_crawler',
    name: 'Queen Broodling',
    tier: 'Summon',
    habitat: 'Summoned by Bog Wurm Queen during Brood Call',
    description:
      'Freshly hatched chitinous crawler called from sunken mire clutches to flank distracted pilots during Queen encounters.',
    emissiveColor: '#a855f7',
    statScale: 0.75,
    damageScale: 0.85,
    matchNames: ['queen broodling'],
  },
  {
    id: 'bog_crawler__hive_swarmer',
    baseType: 'bog_crawler',
    name: 'Hive Swarmer',
    tier: 'Summon',
    habitat: 'Summoned by Bog Wurm Hivelord in Albion Prison Floor 2',
    description:
      'Aggressive brood-caste crawler deployed by the Hivelord to overwhelm frame stability and disrupt shield recharge windows.',
    emissiveColor: '#34d399',
    statScale: 0.8,
    damageScale: 0.9,
    matchNames: ['hive swarmer'],
  },
  {
    id: 'bog_crawler__reliquary_mire_stalker',
    baseType: 'bog_crawler',
    name: 'Reliquary Mire Stalker',
    tier: 'Variant',
    habitat: 'Drowned Reliquary Shrine (Off-Path Bog Landmark)',
    description:
      'Scavenging bog crawler adapted to the flooded stonework around the Drowned Reliquary Shrine, ambushing pilots alongside the resident Queen.',
    emissiveColor: '#38bdf8',
    statScale: 1.05,
    damageScale: 1.05,
    matchNames: ['reliquary mire stalker'],
  },
  {
    id: 'bog_crawler__hive_chitin_flanker',
    baseType: 'bog_crawler',
    name: 'Hive Chitin Flanker',
    tier: 'Variant',
    habitat: 'Sunken Brood Mire Nest (Deep Southwest Bog)',
    description:
      'Reinforced nest-guard crawler patrolling the perimeter of the Sunken Brood Mire Nest to box intruders into shallow mire channels.',
    emissiveColor: '#34d399',
    statScale: 1.1,
    damageScale: 1.05,
    matchNames: ['hive chitin flanker'],
  },
  {
    id: 'bog_crawler__hive_flanker',
    baseType: 'bog_crawler',
    name: 'Hive Flanker',
    tier: 'Variant',
    habitat: 'Æther Fog Loop Boss Encounters (Bog Biome)',
    description:
      'Fog-mutated crawler escort that pressures pilots at close range while a Fog Boss dominates the center of the loop clearing.',
    emissiveColor: '#c084fc',
    statScale: 1.25,
    damageScale: 1.15,
    matchNames: ['hive flanker'],
  },
  {
    id: 'bog_crawler__mire_brood_flanker',
    baseType: 'bog_crawler',
    name: 'Mire Brood Flanker',
    tier: 'Warden',
    habitat: 'Deep-Fog Dungeon Entrance Escort (Bog Expanse)',
    description:
      'Guardian-tier crawler bound to Deep-Fog dungeon thresholds, coordinating pincer lunges with an Abyssal Bog Wurm Queen.',
    emissiveColor: '#c084fc',
    statScale: 1.25,
    damageScale: 1.18,
    matchNames: ['mire brood flanker'],
  },
  {
    id: 'bog_crawler__abyssal_mire_stalker',
    baseType: 'bog_crawler',
    name: 'Abyssal Mire Stalker',
    tier: 'Elite',
    habitat: 'Deep Abyss Off-Path Bog Expanse (Distance ≥ 4)',
    description:
      'Crimson-veined apex crawler saturated by outer Æther Fog density; strikes faster and carries heightened armor-piercing impulse.',
    emissiveColor: '#f43f5e',
    statScale: 1.2,
    damageScale: 1.15,
    matchNames: ['abyssal mire stalker'],
  },

  // ─── BOG WURM VARIANTS ──────────────────────────────────────────────────
  {
    id: 'bog_wurm__fen_lurker',
    baseType: 'bog_wurm',
    name: 'Fen Lurker',
    tier: 'Variant',
    habitat: 'Æther Fog Side Branch Clearings (Bog Biome)',
    description:
      'Submerged bog wurm lurking in fog-veiled side branches, erupting to support Marauder patrols once targets step near water.',
    emissiveColor: '#c084fc',
    statScale: 1.05,
    damageScale: 1.05,
    matchNames: ['fen lurker'],
  },
  {
    id: 'bog_wurm__hive_brood_wurm',
    baseType: 'bog_wurm',
    name: 'Hive Brood Wurm',
    tier: 'Variant',
    habitat: 'Sunken Brood Mire Nest & Hivelord Phase-2 Summons',
    description:
      'Mature brood-guard wurm bonded to nest pheromones; saturates marsh approaches with corrosive bile while defending its matriarch.',
    emissiveColor: '#34d399',
    statScale: 1.1,
    damageScale: 1.1,
    matchNames: ['hive brood wurm'],
  },
  {
    id: 'bog_wurm__bog_wurm_attendant',
    baseType: 'bog_wurm',
    name: 'Bog Wurm Attendant',
    tier: 'Variant',
    habitat: 'Æther Fog Loop Boss Arenas (Bog Biome)',
    description:
      'Scaled loop-depth wurm acting as a ranged acid suppressor for Bog Biome Fog Bosses.',
    emissiveColor: '#c084fc',
    statScale: 1.25,
    damageScale: 1.15,
    matchNames: ['bog wurm attendant'],
  },
  {
    id: 'bog_wurm__fog_touched',
    baseType: 'bog_wurm',
    name: 'Fog-Touched Bog Wurm',
    tier: 'Elite',
    habitat: 'Deep Off-Path Bog Expanse (Distance ≥ 3)',
    description:
      'Æther-infused bog wurm whose translucent scales shimmer with violet-crimson mist, exhibiting fortified shells and corrosive pressure.',
    emissiveColor: '#c084fc',
    statScale: 1.2,
    damageScale: 1.15,
    matchNames: ['fog-touched bog wurm'],
  },

  // ─── BOG WURM QUEEN VARIANTS ────────────────────────────────────────────
  {
    id: 'bog_wurm_queen__mini_boss',
    baseType: 'bog_wurm_queen',
    name: 'Bog Wurm Queen (Mini-Boss)',
    tier: 'Mini-Boss',
    habitat: 'Æther Fog End-Node Boss Clearings',
    description:
      'Territorial brood matriarch guarding Æther Fog terminal nodes with heightened attack output and relentless brood surges.',
    emissiveColor: '#f43f5e',
    statScale: 1.15,
    damageScale: 1.2,
    matchNames: ['bog wurm queen (mini-boss)'],
  },
  {
    id: 'bog_wurm_queen__abyssal_brood_queen',
    baseType: 'bog_wurm_queen',
    name: 'Abyssal Brood Queen',
    tier: 'Elite',
    habitat: 'Sunken Brood Mire Nest (Deep Southwest Bog)',
    description:
      'Abyss-empowered sovereign of the Sunken Brood Mire Nest, guarded by Hive Brood Wurms and Chitin Flankers.',
    emissiveColor: '#a855f7',
    statScale: 1.25,
    damageScale: 1.2,
    matchNames: ['abyssal brood queen'],
  },
  {
    id: 'bog_wurm_queen__abyssal_queen',
    baseType: 'bog_wurm_queen',
    name: 'Abyssal Bog Wurm Queen',
    tier: 'Warden',
    habitat: 'Deep-Fog Dungeon Entrance Guardian (Bog Expanse)',
    description:
      'Dungeon-threshold guardian matriarch wreathed in abyssal fog; must be broken to claim the portal into deeper fog loops.',
    emissiveColor: '#f43f5e',
    statScale: 1.3,
    damageScale: 1.22,
    matchNames: ['abyssal bog wurm queen'],
  },
  {
    id: 'bog_wurm_queen__matriarch_fog_boss',
    baseType: 'bog_wurm_queen',
    name: 'Bog Wurm Matriarch (Fog Boss)',
    tier: 'Fog Boss',
    habitat: 'Max-Depth Æther Fog Loop Clearing (Bog Biome)',
    description:
      'Apex Æther Fog loop sovereign whose defeat collapses the surrounding mist distortion and opens the return passage to the set path.',
    emissiveColor: '#f43f5e',
    statScale: 1.6,
    damageScale: 1.45,
    matchNames: ['bog wurm matriarch'],
  },

  // ─── ORC SCOUT VARIANTS ─────────────────────────────────────────────────
  {
    id: 'orc_scout__aetheric_scout',
    baseType: 'orc_scout',
    name: 'Ætheric Scout',
    tier: 'Variant',
    habitat: 'Æther Fog General Transit Nodes',
    description:
      'Outrider scout attuned to Æther Fog drift patterns, harassing pilots crossing Waystation transit routes with ranged fire.',
    emissiveColor: '#38bdf8',
    statScale: 1.05,
    damageScale: 1.05,
    matchNames: ['ætheric scout', 'aetheric scout'],
  },
  {
    id: 'orc_scout__wilds_scout',
    baseType: 'orc_scout',
    name: 'Wilds Scout',
    tier: 'Variant',
    habitat: 'Æther Fog Side Branch Clearings (Non-Bog Biomes)',
    description:
      'Back-trail skirmisher working in tandem with Wilds Marauders to pin intruding frames across crossfire angles.',
    emissiveColor: '#c084fc',
    statScale: 1.05,
    damageScale: 1.05,
    matchNames: ['wilds scout'],
  },
  {
    id: 'orc_scout__mist_sniper',
    baseType: 'orc_scout',
    name: 'Mist Sniper',
    tier: 'Elite',
    habitat: 'Max-Depth Æther Fog Loop Skirmishes',
    description:
      'Deep-loop marksman firing precision bolts through dense mist cover while Elite Fog Vanguards lock down the frontline.',
    emissiveColor: '#fb7185',
    statScale: 1.35,
    damageScale: 1.25,
    matchNames: ['mist sniper'],
  },
  {
    id: 'orc_scout__warlord_vanguard',
    baseType: 'orc_scout',
    name: 'Warlord Vanguard',
    tier: 'Variant',
    habitat: 'Æther Fog Loop Boss Escort (Heartland / Wilds)',
    description:
      'Hardened skirmisher escorting Desynchronized Warlords and Drifting Captains in max-depth fog arenas.',
    emissiveColor: '#fb7185',
    statScale: 1.3,
    damageScale: 1.2,
    matchNames: ['warlord vanguard'],
  },
  {
    id: 'orc_scout__fog_overwatch_scout',
    baseType: 'orc_scout',
    name: 'Fog Overwatch Scout',
    tier: 'Warden',
    habitat: 'Deep-Fog Dungeon Entrance Escort (Bog Expanse)',
    description:
      'Overwatch spotter paired with Deep-Fog Warbringers at dungeon thresholds, maintaining punishing ranged pressure from cover.',
    emissiveColor: '#c084fc',
    statScale: 1.25,
    damageScale: 1.18,
    matchNames: ['fog overwatch scout'],
  },

  // ─── ORC WARRIOR VARIANTS ───────────────────────────────────────────────
  {
    id: 'orc_warrior__waystation_interceptor',
    baseType: 'orc_warrior',
    name: 'Waystation Interceptor',
    tier: 'Variant',
    habitat: 'Æther Fog General Transit Nodes',
    description:
      'Shock-raider assigned to ambush pilots along Waystation approach trails, advancing aggressively behind Ætheric Scout fire.',
    emissiveColor: '#f97316',
    statScale: 1.05,
    damageScale: 1.05,
    matchNames: ['waystation interceptor'],
  },
  {
    id: 'orc_warrior__wilds_marauder',
    baseType: 'orc_warrior',
    name: 'Wilds Marauder',
    tier: 'Variant',
    habitat: 'Æther Fog Side Branch Clearings',
    description:
      'Territorial off-trail raider guarding side-node salvage caches with relentless melee pressure.',
    emissiveColor: '#c084fc',
    statScale: 1.05,
    damageScale: 1.05,
    matchNames: ['wilds marauder'],
  },
  {
    id: 'orc_warrior__fog_touched',
    baseType: 'orc_warrior',
    name: 'Fog-Touched Orc Warrior',
    tier: 'Variant',
    habitat: 'Deep Off-Path Bog Expanse (Distance = 3)',
    description:
      'Raider hardened by sustained exposure to deep Æther Fog currents, carrying reinforced plating and heightened aggression.',
    emissiveColor: '#c084fc',
    statScale: 1.15,
    damageScale: 1.1,
    matchNames: ['fog-touched orc warrior'],
  },
  {
    id: 'orc_warrior__elite_fog_vanguard',
    baseType: 'orc_warrior',
    name: 'Elite Fog Vanguard',
    tier: 'Elite',
    habitat: 'Max-Depth Æther Fog Loop Skirmishes',
    description:
      'Heavy frontline breaker encountered at peak fog loop depth, forcing close-quarters posture checks under Mist Sniper fire.',
    emissiveColor: '#fb7185',
    statScale: 1.4,
    damageScale: 1.25,
    matchNames: ['elite fog vanguard'],
  },
  {
    id: 'orc_warrior__abyss_stalker_vanguard',
    baseType: 'orc_warrior',
    name: 'Abyss-Stalker Vanguard',
    tier: 'Elite',
    habitat: 'Deep Abyss Off-Path Bog Expanse (Distance ≥ 4)',
    description:
      'Crimson-glowing abyssal war-raider patrolling outer bog choke points with elevated shield, armor, and stagger resistance.',
    emissiveColor: '#f43f5e',
    statScale: 1.25,
    damageScale: 1.18,
    matchNames: ['abyss-stalker vanguard'],
  },
  {
    id: 'orc_warrior__fog_stalker_warbringer',
    baseType: 'orc_warrior',
    name: 'Fog-Stalker Warbringer (Mini-Boss)',
    tier: 'Mini-Boss',
    habitat: 'Æther Fog End-Node Boss Clearings',
    description:
      'Brutal raider champion holding terminal Æther Fog nodes with heavy guard-breaking cleaves and aggressive chase tempo.',
    emissiveColor: '#f43f5e',
    statScale: 1.2,
    damageScale: 1.25,
    matchNames: ['fog-stalker warbringer'],
  },
  {
    id: 'orc_warrior__deep_fog_warbringer',
    baseType: 'orc_warrior',
    name: 'Deep-Fog Warbringer (Elite)',
    tier: 'Warden',
    habitat: 'Deep-Fog Dungeon Entrance Guardian (Bog Expanse)',
    description:
      'Elite siege-raider stationed outside Abyssal Fog Loop Dungeons alongside a Fog Overwatch Scout.',
    emissiveColor: '#f43f5e',
    statScale: 1.35,
    damageScale: 1.25,
    matchNames: ['deep-fog warbringer'],
  },
  {
    id: 'orc_warrior__fog_bound_warlord',
    baseType: 'orc_warrior',
    name: 'Fog-Bound Warlord (Fog Boss)',
    tier: 'Fog Boss',
    habitat: 'Max-Depth Æther Fog Loop Clearing (Bog Biome)',
    description:
      'Massive mist-bound raider overlord commanding bog loop clearings; shattering its chassis disperses the local fog loop.',
    emissiveColor: '#f43f5e',
    statScale: 1.6,
    damageScale: 1.45,
    matchNames: ['fog-bound warlord'],
  },
  {
    id: 'orc_warrior__desynchronized_warlord',
    baseType: 'orc_warrior',
    name: 'Desynchronized Warlord (Fog Boss)',
    tier: 'Fog Boss',
    habitat: 'Max-Depth Æther Fog Loop Clearing (Heartland / Wilds)',
    description:
      'Temporal-drifted raider chieftain anchored at the heart of deep non-bog Æther Fog loops.',
    emissiveColor: '#f43f5e',
    statScale: 1.6,
    damageScale: 1.45,
    matchNames: ['desynchronized warlord'],
  },

  // ─── CAMELOT KNIGHT VARIANTS ────────────────────────────────────────────
  {
    id: 'camelot_knight__causeway_sentinel',
    baseType: 'camelot_knight',
    name: 'Camelot Causeway Sentinel',
    tier: 'Variant',
    habitat: 'Off-Path Ruined Causeways (Bog Expanse)',
    description:
      'Disciplined Camelot patrol knight holding sunken stone causeways across the outer bog marshes.',
    emissiveColor: '#38bdf8',
    statScale: 1.05,
    damageScale: 1.05,
    matchNames: ['camelot causeway sentinel'],
  },
  {
    id: 'camelot_knight__phalanx_sentry',
    baseType: 'camelot_knight',
    name: 'Camelot Phalanx Sentry',
    tier: 'Variant',
    habitat: 'Deep Off-Path Ruined Causeways (Distance ≥ 3)',
    description:
      'Shield-wall partner deployed alongside Causeway Sentinels and Fog-Bound Knights to lock narrow masonry lanes.',
    emissiveColor: '#c084fc',
    statScale: 1.1,
    damageScale: 1.05,
    matchNames: ['camelot phalanx sentry'],
  },
  {
    id: 'camelot_knight__munitions_sentry',
    baseType: 'camelot_knight',
    name: 'Camelot Munitions Sentry',
    tier: 'Variant',
    habitat: 'Overgrown Munitions Depot (Off-Path Landmark)',
    description:
      'Garrison knight still guarding rusted Camelot ordnance caches inside the Overgrown Munitions Depot.',
    emissiveColor: '#38bdf8',
    statScale: 1.05,
    damageScale: 1.05,
    matchNames: ['camelot munitions sentry'],
  },
  {
    id: 'camelot_knight__depot_warden',
    baseType: 'camelot_knight',
    name: 'Camelot Depot Warden',
    tier: 'Variant',
    habitat: 'Overgrown Munitions Depot (Off-Path Landmark)',
    description:
      'Senior garrison commander of the Overgrown Munitions Depot, directing disciplined shield charges around its supply vault.',
    emissiveColor: '#38bdf8',
    statScale: 1.15,
    damageScale: 1.1,
    matchNames: ['camelot depot warden'],
  },
  {
    id: 'camelot_knight__vault_guard',
    baseType: 'camelot_knight',
    name: 'Camelot Vault Guard',
    tier: 'Warden',
    habitat: 'Deep-Fog Dungeon Entrance Escort (Bog Expanse)',
    description:
      'Heavy-shielded escort knight holding Deep-Fog dungeon gates alongside an Abyssal Camelot Captain.',
    emissiveColor: '#c084fc',
    statScale: 1.25,
    damageScale: 1.18,
    matchNames: ['camelot vault guard'],
  },
  {
    id: 'camelot_knight__phantasm_knight',
    baseType: 'camelot_knight',
    name: 'Phantasm Camelot Knight',
    tier: 'Variant',
    habitat: 'Æther Fog Loop Boss Escort (Heartland / Wilds)',
    description:
      'Desynchronized knight apparition supporting Fog Bosses with synchronized frontal guard and counter-lunges.',
    emissiveColor: '#fb7185',
    statScale: 1.3,
    damageScale: 1.2,
    matchNames: ['phantasm camelot knight'],
  },
  {
    id: 'camelot_knight__fog_bound',
    baseType: 'camelot_knight',
    name: 'Fog-Bound Camelot Knight',
    tier: 'Elite',
    habitat: 'Deep Off-Path Ruined Causeways (Distance ≥ 3)',
    description:
      'Æther-saturated Camelot knight still executing ancient patrol orders in the deep fog; carries fortified armor and shields.',
    emissiveColor: '#c084fc',
    statScale: 1.2,
    damageScale: 1.15,
    matchNames: ['fog-bound camelot knight'],
  },
  {
    id: 'camelot_knight__aether_bound_captain',
    baseType: 'camelot_knight',
    name: 'Æther-Bound Camelot Captain (Mini-Boss)',
    tier: 'Mini-Boss',
    habitat: 'Æther Fog End-Node Boss Clearings',
    description:
      'Veteran knight-captain presiding over Æther Fog terminal nodes with relentless shield-charge and counter-lunge pressure.',
    emissiveColor: '#f43f5e',
    statScale: 1.25,
    damageScale: 1.25,
    matchNames: ['æther-bound camelot captain', 'aether-bound camelot captain'],
  },
  {
    id: 'camelot_knight__abyssal_captain',
    baseType: 'camelot_knight',
    name: 'Abyssal Camelot Captain (Elite)',
    tier: 'Warden',
    habitat: 'Deep-Fog Dungeon Entrance Guardian (Bog Expanse)',
    description:
      'Elite abyss-forged captain standing sentinel over hidden Deep-Fog Loop Dungeon entrances.',
    emissiveColor: '#f43f5e',
    statScale: 1.35,
    damageScale: 1.25,
    matchNames: ['abyssal camelot captain'],
  },
  {
    id: 'camelot_knight__sunken_vanguard',
    baseType: 'camelot_knight',
    name: 'Sunken Vanguard (Fog Boss)',
    tier: 'Fog Boss',
    habitat: 'Max-Depth Æther Fog Loop Clearing (Bog Biome)',
    description:
      'Drowned Camelot champion bound to deep bog mist loops; defeating this vanguard breaks the surrounding Æther Fog lock.',
    emissiveColor: '#f43f5e',
    statScale: 1.6,
    damageScale: 1.45,
    matchNames: ['sunken vanguard'],
  },
  {
    id: 'camelot_knight__drifting_captain',
    baseType: 'camelot_knight',
    name: 'Drifting Camelot Captain (Fog Boss)',
    tier: 'Fog Boss',
    habitat: 'Max-Depth Æther Fog Loop Clearing (Heartland / Wilds)',
    description:
      'High-tier temporal knight-captain anchored inside deep Æther Fog loops beyond the Belldor borderlands.',
    emissiveColor: '#f43f5e',
    statScale: 1.6,
    damageScale: 1.45,
    matchNames: ['drifting camelot captain'],
  },
  {
    id: 'camelot_knight__floor_warden',
    baseType: 'camelot_knight',
    name: 'Dungeon Floor Warden',
    tier: 'Warden',
    habitat: 'Multi-Floor Dungeon & Descent Boss Chambers (B1F–B3F)',
    description:
      'Escalating armored warden defending intermediate floor vaults across Sunken Crypts, Descents, and Undercroft chambers.',
    emissiveColor: '#38bdf8',
    statScale: 1.35,
    damageScale: 1.2,
    matchNames: ['floor warden'],
  },
  {
    id: 'camelot_knight__b4f_key_warden',
    baseType: 'camelot_knight',
    name: 'B4F Key-Warden Guardian',
    tier: 'Warden',
    habitat: 'Deep Dungeon B4F Vault Chamber',
    description:
      'Master vault guardian securing B4F progression keys deep inside Belldor subterranean descents.',
    emissiveColor: '#f59e0b',
    statScale: 1.55,
    damageScale: 1.35,
    matchNames: ['b4f key-warden guardian'],
  },
  {
    id: 'camelot_knight__abyssal_core_sovereign',
    baseType: 'camelot_knight',
    name: 'Abyssal Core Sovereign',
    tier: 'Boss',
    habitat: 'Final Floor Boss Chamber (Multi-Floor Dungeons & Descents)',
    description:
      'Apex subterranean sovereign presiding over the lowest core chamber of Belldor dungeons and escalating descents.',
    emissiveColor: '#f43f5e',
    statScale: 1.75,
    damageScale: 1.45,
    matchNames: ['abyssal core sovereign'],
  },

  // ─── RELIC GUARDIAN GRAIL KNIGHT VARIANTS ───────────────────────────────
  {
    id: 'percival_knight__relic_guardian_1',
    baseType: 'percival_knight',
    name: 'Sir Percival & Reliquary Wurm (Relic Guardian I)',
    tier: 'Boss',
    habitat: 'Bog Relic Sanctum I',
    description:
      'Relic-empowered iteration of Sir Percival defending the first Bog Relic Sanctum with reinforced Grail-plate defenses.',
    emissiveColor: '#f59e0b',
    statScale: 1.35,
    damageScale: 1.15,
    matchNames: ['relic guardian i)', 'sir percival & reliquary wurm'],
  },
  {
    id: 'tristan_knight__relic_guardian_2',
    baseType: 'tristan_knight',
    name: 'Sir Tristan & Chapel Warden (Relic Guardian II)',
    tier: 'Boss',
    habitat: 'Bog Relic Sanctum II',
    description:
      'Relic-empowered iteration of Sir Tristan holding the second Bog Relic Sanctum with amplified Dawnblade precision.',
    emissiveColor: '#38bdf8',
    statScale: 1.35,
    damageScale: 1.15,
    matchNames: ['relic guardian ii)', 'sir tristan & chapel warden'],
  },
  {
    id: 'bors_knight__relic_guardian_3',
    baseType: 'bors_knight',
    name: 'Sir Bors & Mire Chieftain (Relic Guardian III)',
    tier: 'Boss',
    habitat: 'Bog Relic Sanctum III',
    description:
      'Relic-empowered iteration of Sir Bors guarding the third Bog Relic Sanctum with escalated berserk force and resilience.',
    emissiveColor: '#a855f7',
    statScale: 1.4,
    damageScale: 1.2,
    matchNames: ['relic guardian iii)', 'sir bors & mire chieftain'],
  },

  // ─── TOWN HOSTILE VARIANT ───────────────────────────────────────────────
  {
    id: 'town_npc__hostile_loyalist',
    baseType: 'town_npc',
    name: 'Border Town Loyalist (Hostile)',
    tier: 'Variant',
    habitat: 'Camelot Border Town (When Loyalist Tensions Turn Hostile)',
    description:
      'Camelot Border Town resident who has taken up arms as a hostile loyalist against the pilot.',
    emissiveColor: '#ef4444',
    statScale: 1.0,
    damageScale: 1.0,
    matchNames: ['(hostile loyalist)'],
  },
];

/**
 * Lookup map of all `BestiaryVariantSpec` definitions keyed by canonical variant ID.
 */
export const BESTIARY_VARIANT_BY_ID: Record<string, BestiaryVariantSpec> = Object.fromEntries(
  BESTIARY_VARIANT_SPECS.map((spec) => [spec.id, spec])
);

const BASE_BOSS_TYPES = new Set<string>([
  'bog_wurm_queen',
  'bog_wurm_hivelord',
  'bedivere_knight',
  'percival_knight',
  'tristan_knight',
  'bors_knight',
  'lady_of_the_lake',
]);

/**
 * Resolves any live `EnemyEntity` (or minimal `{ type, name }` reference) to its canonical
 * Bestiary ID (`type` for base archetypes, or `${baseType}__${slug}` for named variants).
 * Normalizes dynamic suffixes like `(Depth 3 Boss)` and `B2F Floor Warden (Depth 2)`.
 */
export function resolveEnemyBestiaryId(
  entity: Pick<EnemyEntity, 'type' | 'name'>
): string {
  const baseType = entity.type;
  const rawName = (entity.name || '').trim().toLowerCase();
  if (!rawName) return baseType;

  for (const spec of BESTIARY_VARIANT_SPECS) {
    if (spec.baseType !== baseType) continue;
    for (const pattern of spec.matchNames) {
      if (rawName === pattern || rawName.includes(pattern)) {
        return spec.id;
      }
    }
  }

  return baseType;
}

/**
 * Builds the complete flat list of all Bestiary entries (every base enemy archetype in
 * `enemyRegistry` plus every named variant in `BESTIARY_VARIANT_SPECS`).
 */
export function buildBestiaryCatalog(
  enemyRegistry: Record<string, EnemyWikiDefinition>
): BestiaryEntry[] {
  const entries: BestiaryEntry[] = [];

  for (const def of Object.values(enemyRegistry)) {
    const tier: BestiaryVariantTier = BASE_BOSS_TYPES.has(def.type) ? 'Boss' : 'Base';
    entries.push({
      id: def.type,
      baseType: def.type,
      isVariant: false,
      tier,
      name: def.name,
      habitat:
        def.type === 'town_npc'
          ? 'Camelot Border Town'
          : def.type === 'bog_poe'
            ? 'M00 The Bog Drop Zone'
            : BASE_BOSS_TYPES.has(def.type)
              ? 'Belldor Named Boss Arena'
              : 'Belldor Standard Encounter',
      faction: def.faction,
      weightClass: def.weightClass,
      speed: def.speed,
      damage: def.damage,
      damageType: def.damageType,
      shields: { ...def.shields },
      armor: { ...def.armor },
      frameIntegrity: def.frameIntegrity,
      emissiveColor: def.emissiveColor,
      sprite: def.sprite,
      description: def.description,
      lore: def.lore,
      equipmentLoadout: def.equipmentLoadout,
    });
  }

  for (const spec of BESTIARY_VARIANT_SPECS) {
    const parent = enemyRegistry[spec.baseType];
    if (!parent) continue;
    const statScale = spec.statScale ?? 1.0;
    const damageScale = spec.damageScale ?? 1.0;

    entries.push({
      id: spec.id,
      baseType: spec.baseType,
      isVariant: true,
      tier: spec.tier,
      name: spec.name,
      parentName: parent.name,
      habitat: spec.habitat,
      faction: spec.id === 'town_npc__hostile_loyalist' ? 'camelot' : parent.faction,
      weightClass: parent.weightClass,
      speed: parent.speed,
      damage: Math.max(1, Math.round(parent.damage * damageScale)),
      damageType: parent.damageType,
      shields: {
        type: parent.shields.type,
        capacity: Math.round(parent.shields.capacity * statScale),
      },
      armor: {
        ...parent.armor,
        durability: Math.round(parent.armor.durability * statScale),
      },
      frameIntegrity: Math.max(1, Math.round(parent.frameIntegrity * statScale)),
      emissiveColor: spec.emissiveColor || parent.emissiveColor,
      sprite: parent.sprite,
      description: spec.description,
      lore: parent.lore,
      equipmentLoadout: parent.equipmentLoadout,
    });
  }

  return entries;
}
