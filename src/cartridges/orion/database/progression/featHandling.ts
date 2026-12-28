/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ConstellationUmbrellaId,
  FeatChainId,
  FeatTier,
  FrameFeatDefinition,
  OrionState,
  PilotSkillId,
  WeaponCategory,
  WeaponDefinition,
} from '../../types';
import { TRAIT_REGISTRY } from '../characters';
import {
  CanonicalHardwareItemDefinition,
  findHardwareItemByNameOrId,
} from '../equipment/chassis_hardware';
import { parseEquipmentInstanceId } from '../equipment/mod_naming';
import {
  getWeaponDefinition,
  isLauncherEquipment,
  isTwoHandWeapon,
  resolveWeaponFunctionalType,
} from '../equipment/weapons';
import {
  CANONICAL_FRAME_FEAT_CATALOG,
  FEAT_CHAIN_NAMES,
  LEGACY_CORE_FEAT_ID_MAP,
  normalizeCanonicalFeatId,
} from './canonical_feats';
import {
  evaluateActiveSpecialistStance,
  SPECIALIST_STANCE_BY_FEAT_ID,
  SPECIALIST_STANCE_LIST,
} from './specialistStances';

/**
 * Keyed lookup map of all `v2.2.0` canonical Frame Feats (`71` System Tree + `25` Martial Discipline + `18` Specialist + `18` Grandmaster + `2` Legendary Overrides),
 * plus legacy ID aliases for save compatibility.
 */
export const CANONICAL_FRAME_FEAT_REGISTRY: Record<string, FrameFeatDefinition> = (() => {
  const map: Record<string, FrameFeatDefinition> = Object.fromEntries(
    CANONICAL_FRAME_FEAT_CATALOG.map((feat) => [feat.id, feat])
  );
  for (const [legacyId, canonicalId] of Object.entries(LEGACY_CORE_FEAT_ID_MAP)) {
    if (map[canonicalId] && !map[legacyId]) {
      map[legacyId] = map[canonicalId];
    }
  }
  return map;
})();

/**
 * Re-exported canonical `v2.2.0` Frame Feat catalog and chain utilities.
 */
export { CANONICAL_FRAME_FEAT_CATALOG, FEAT_CHAIN_NAMES, normalizeCanonicalFeatId };

/**
 * Discipline arm metadata for the 6-Sector Hexagonal Feat Constellation (`N`, `NE`, `SE`, `S`, `SW`, `NW`).
 */
export interface DisciplineArmMeta {
  skillId: PilotSkillId;
  umbrella: ConstellationUmbrellaId;
  armIndex: number;
  compassCode: 'N' | 'NE' | 'SE' | 'S' | 'SW' | 'NW';
  shortLabel: string;
  fullLabel: string;
  angleDeg: number;
  color: string;
}

/**
 * Canonical 6 radial discipline sectors grouped into the 3 Macro-Umbrellas (`Fighter`, `Scholar`, `Rogue`).
 */
export const CONSTELLATION_DISCIPLINE_ARMS: DisciplineArmMeta[] = [
  {
    skillId: 'Warrior',
    umbrella: 'Fighter',
    armIndex: 0,
    compassCode: 'N',
    shortLabel: 'ASSAULT & TURBINE',
    fullLabel: 'N · FIGHTER: WARRIOR (ASSAULT & TURBINE)',
    angleDeg: -90,
    color: '#38bdf8',
  },
  {
    skillId: 'Guardian',
    umbrella: 'Fighter',
    armIndex: 1,
    compassCode: 'NE',
    shortLabel: 'AEGIS & VANGUARD',
    fullLabel: 'NE · FIGHTER: GUARDIAN (AEGIS & VANGUARD)',
    angleDeg: -30,
    color: '#a855f7',
  },
  {
    skillId: 'Wizard',
    umbrella: 'Scholar',
    armIndex: 2,
    compassCode: 'SE',
    shortLabel: 'BEAM & ARTILLERY',
    fullLabel: 'SE · SCHOLAR: WIZARD (BEAM & ARTILLERY)',
    angleDeg: 30,
    color: '#eab308',
  },
  {
    skillId: 'Cleric',
    umbrella: 'Scholar',
    armIndex: 3,
    compassCode: 'S',
    shortLabel: 'HARMONIC & TRIAGE',
    fullLabel: 'S · SCHOLAR: CLERIC (HARMONIC & TRIAGE)',
    angleDeg: 90,
    color: '#22c55e',
  },
  {
    skillId: 'Marauder',
    umbrella: 'Rogue',
    armIndex: 4,
    compassCode: 'SW',
    shortLabel: 'ORDNANCE & SIEGE',
    fullLabel: 'SW · ROGUE: MARAUDER (ORDNANCE & SIEGE)',
    angleDeg: 150,
    color: '#f97316',
  },
  {
    skillId: 'Rogue',
    umbrella: 'Rogue',
    armIndex: 5,
    compassCode: 'NW',
    shortLabel: 'RECON & STEALTH',
    fullLabel: 'NW · ROGUE: ROGUE (RECON & STEALTH)',
    angleDeg: -150,
    color: '#f43f5e',
  },
];

const CONSTELLATION_TIER_RADII: Record<FeatTier, number> = {
  I: 74,
  II: 132,
  III: 192,
  IV: 252,
  V: 312,
};

/**
 * Role of a Feat node in governing equipment prerequisites and handling proficiency.
 */
export type FeatEquipmentHandlingRole = 'prerequisite' | 'proficiency';

/**
 * Indexed metadata descriptor for each canonical `v2.2.0` feat node consumed by the Satchel `FEATS` tree and inspector.
 */
export interface FeatConstellationNode {
  index: number;
  feat: FrameFeatDefinition;
  umbrella: ConstellationUmbrellaId;
  skillId: PilotSkillId;
  tier: FeatTier;
  ringOrder: number;
  armIndex: number;
  armColor: string;
  compassCode: string;
  x: number;
  y: number;
  angleDeg: number;
  radiusPx: number;
  isCoreNode: boolean;
  handlingRole: FeatEquipmentHandlingRole;
  handlingSummary: string;
  targetEquipmentClasses: string[];
}

/**
 * Evaluation of a Feat's selective chain prerequisite under Golden Rules `P-02` and `P-04`.
 */
export interface FeatChainPrerequisiteEvaluation {
  /** True when the feat belongs to one of the 18 chains (`C-01..C-18`) */
  isChainFeat: boolean;
  /** True when the feat is a Step 1 Entry node, a Standalone Core Feat, a Specialist Stance, or a Reward Feat (requires 0 prerequisite feats) */
  isEntryOrStandalone: boolean;
  /** True when the pilot currently satisfies the chain prerequisite to socket this feat */
  met: boolean;
  /** Chain ID (`'C-01'..'C-18'`) if part of a chain */
  chainId?: FeatChainId;
  /** Human-readable chain name */
  chainName?: string;
  /** Step index (`1..5`) within the chain */
  chainStep?: number;
  /** All earlier feats (`step < feat.chainStep`) in this chain, any ONE of which unlocks this step (allowing tier-jumping) */
  earlierChainFeats: FrameFeatDefinition[];
  /** Subset of `earlierChainFeats` that are currently socketed by the pilot */
  activeEarlierFeats: FrameFeatDefinition[];
  /** All feats in this chain ordered from Step 1 to Step 5 */
  allFeatsInChain: FrameFeatDefinition[];
  /** Concise human-readable status summary for the UI inspector */
  summary: string;
  /** Alias for `summary` used by progression and inspector consumers */
  reason: string;
}

/**
 * Evaluates whether a feat's selective prerequisite (`Trees 0–5`, Domain I `MD-1.1..MD-6.5C`, and Domain II `S-01..S-18` / `G-01..G-18`) is satisfied (`Rule P-02` & `Rule P-04`):
 * - Entry nodes (`0.1..0.3`, `1.0`, `2.0`, `3.0`, `4.0`, `5.0`, `MD-1.1`, `MD-2.1`, `MD-3.1`, `MD-4.1`, `MD-5.1`, `MD-6.1`), Campaign Reward Feats, and intrinsic Legendary Codex overrides (`S-19`, `S-19B`) require **zero** prerequisite feats.
 * - Nodes with `prerequisiteFeatIds` (AND prerequisites, e.g. `2.A2 + 3.1` or `S-01` → `G-01`) require **all** listed parent feats to be socketed (or an earlier feat in the same `chainId` under `Rule P-02` tier-jumping when `prerequisiteFeatIds` is a single spine step).
 * - Nodes with `anyPrerequisiteFeatIds` (OR prerequisites, e.g. `2.A3 or 2.X1` or `MD-2.2 or MD-3.2`) require **any one** of the listed parent feats to be socketed, and compound `AND + (OR)` nodes (e.g. `MD-4.3`, `MD-4.4`, `MD-5.4`) require both checks to pass.
 */
export function evaluateFeatChainPrerequisite(
  state: OrionState,
  feat: FrameFeatDefinition
): FeatChainPrerequisiteEvaluation {
  const equippedIds = (state.equippedFeats || []).map(normalizeCanonicalFeatId);
  const allFeatsInChain = feat.chainId
    ? CANONICAL_FRAME_FEAT_CATALOG.filter((f) => f.chainId === feat.chainId).sort(
        (a, b) => (a.chainStep || 1) - (b.chainStep || 1)
      )
    : [feat];

  // 0. Compound AND + (OR) prerequisites (e.g. MD-4.3 = MD-1.2 AND (MD-2.2 OR MD-3.2), MD-4.4, MD-5.4)
  if (
    feat.prerequisiteFeatIds &&
    feat.prerequisiteFeatIds.length > 0 &&
    feat.anyPrerequisiteFeatIds &&
    feat.anyPrerequisiteFeatIds.length > 0
  ) {
    const requiredAllFeats = feat.prerequisiteFeatIds
      .map((id) => CANONICAL_FRAME_FEAT_REGISTRY[normalizeCanonicalFeatId(id)])
      .filter((f): f is FrameFeatDefinition => Boolean(f));
    const anyBranchFeats = feat.anyPrerequisiteFeatIds
      .map((id) => CANONICAL_FRAME_FEAT_REGISTRY[normalizeCanonicalFeatId(id)])
      .filter((f): f is FrameFeatDefinition => Boolean(f));
    const earlierChainFeats = [...requiredAllFeats, ...anyBranchFeats];
    const activeAll = requiredAllFeats.filter((f) => equippedIds.includes(f.id));
    const activeAny = anyBranchFeats.filter((f) => equippedIds.includes(f.id));
    const activeEarlierFeats = [...activeAll, ...activeAny];
    const allMet = requiredAllFeats.every((f) => equippedIds.includes(f.id));
    const anyMet = activeAny.length > 0;
    const met = Boolean(state.bypassProgressionGates) || (allMet && anyMet);
    const reqLabel =
      feat.prerequisiteLabel ||
      `${requiredAllFeats.map((f) => f.nodeCode || f.name).join(' + ')} AND (${anyBranchFeats.map((f) => f.nodeCode || f.name).join(' OR ')})`;
    const summaryText = met
      ? `Linked via ${activeEarlierFeats.map((f) => `${f.nodeCode ? `[${f.nodeCode}] ` : ''}${f.name}`).join(' + ')}`
      : `Requires: ${reqLabel}`;
    return {
      isChainFeat: true,
      isEntryOrStandalone: false,
      met,
      chainId: feat.chainId,
      chainName: feat.chainId ? feat.chainName || FEAT_CHAIN_NAMES[feat.chainId] : feat.branchLabel,
      chainStep: feat.chainStep,
      earlierChainFeats,
      activeEarlierFeats,
      allFeatsInChain,
      summary: summaryText,
      reason: summaryText,
    };
  }

  // 1. Explicit OR prerequisites (`anyPrerequisiteFeatIds`, e.g. 2.V1 requires 2.A3 or 2.X1, MD-2.4, S-04, S-12)
  if (feat.anyPrerequisiteFeatIds && feat.anyPrerequisiteFeatIds.length > 0) {
    const earlierChainFeats = feat.anyPrerequisiteFeatIds
      .map((id) => CANONICAL_FRAME_FEAT_REGISTRY[normalizeCanonicalFeatId(id)])
      .filter((f): f is FrameFeatDefinition => Boolean(f));
    const activeEarlierFeats = earlierChainFeats.filter((f) => equippedIds.includes(f.id));
    const met = Boolean(state.bypassProgressionGates) || activeEarlierFeats.length > 0;
    const orLabel =
      feat.prerequisiteLabel ||
      earlierChainFeats.map((f) => `${f.nodeCode || ''} ${f.name}`.trim()).join(' or ');
    const summaryText = met
      ? `Linked via ${activeEarlierFeats.map((f) => `${f.nodeCode ? `[${f.nodeCode}] ` : ''}${f.name}`).join(' + ')}`
      : `Requires: ${orLabel}`;
    return {
      isChainFeat: true,
      isEntryOrStandalone: false,
      met,
      chainId: feat.chainId,
      chainName: feat.chainId ? feat.chainName || FEAT_CHAIN_NAMES[feat.chainId] : feat.branchLabel,
      chainStep: feat.chainStep,
      earlierChainFeats,
      activeEarlierFeats,
      allFeatsInChain,
      summary: summaryText,
      reason: summaryText,
    };
  }

  // 2. Explicit multi-node AND prerequisites (`prerequisiteFeatIds`, e.g. 2.X1 requires 2.A2 + 3.1)
  if (feat.prerequisiteFeatIds && feat.prerequisiteFeatIds.length > 0) {
    const earlierChainFeats = feat.prerequisiteFeatIds
      .map((id) => CANONICAL_FRAME_FEAT_REGISTRY[normalizeCanonicalFeatId(id)])
      .filter((f): f is FrameFeatDefinition => Boolean(f));
    const activeEarlierFeats = earlierChainFeats.filter((f) => equippedIds.includes(f.id));
    const met =
      Boolean(state.bypassProgressionGates) ||
      earlierChainFeats.every((f) => equippedIds.includes(f.id));
    const missingFeats = earlierChainFeats.filter((f) => !equippedIds.includes(f.id));
    const summaryText = met
      ? `Linked via ${activeEarlierFeats.map((f) => `${f.nodeCode ? `[${f.nodeCode}] ` : ''}${f.name}`).join(' + ')}`
      : `Requires: ${missingFeats.map((f) => `${f.nodeCode ? `[${f.nodeCode}] ` : ''}${f.name}`).join(' + ')}`;
    return {
      isChainFeat: true,
      isEntryOrStandalone: false,
      met,
      chainId: feat.chainId,
      chainName: feat.chainId ? feat.chainName || FEAT_CHAIN_NAMES[feat.chainId] : feat.branchLabel,
      chainStep: feat.chainStep,
      earlierChainFeats,
      activeEarlierFeats,
      allFeatsInChain,
      summary: summaryText,
      reason: summaryText,
    };
  }

  // 3. Explicit single parent prerequisite (`prerequisiteFeatId`, e.g. 2.A1 requires 2.0, or Tree 1 sub-nodes 1.1..4.2 requiring only their spine node 1.0..4.0)
  if (feat.prerequisiteFeatId) {
    const parentFeat =
      CANONICAL_FRAME_FEAT_REGISTRY[normalizeCanonicalFeatId(feat.prerequisiteFeatId)];
    const earlierChainFeats = parentFeat
      ? [parentFeat]
      : allFeatsInChain.filter((f) => (f.chainStep || 1) < (feat.chainStep || 1));
    const activeEarlierFeats = earlierChainFeats.filter((f) => equippedIds.includes(f.id));
    const met =
      Boolean(state.bypassProgressionGates) ||
      activeEarlierFeats.length > 0;
    const reqLabel =
      feat.prerequisiteLabel ||
      (parentFeat ? `${parentFeat.nodeCode ? `[${parentFeat.nodeCode}] ` : ''}${parentFeat.name}` : feat.prerequisiteFeatId);
    const summaryText = met
      ? `Linked via ${activeEarlierFeats.map((f) => `${f.nodeCode ? `[${f.nodeCode}] ` : ''}${f.name}`).join(' + ')}`
      : `Requires: ${reqLabel}`;
    return {
      isChainFeat: true,
      isEntryOrStandalone: false,
      met,
      chainId: feat.chainId,
      chainName: feat.chainId ? feat.chainName || FEAT_CHAIN_NAMES[feat.chainId] : feat.branchLabel,
      chainStep: feat.chainStep,
      earlierChainFeats,
      activeEarlierFeats,
      allFeatsInChain,
      summary: summaryText,
      reason: summaryText,
    };
  }

  // 4. Root / Standalone / Martial Codex nodes (0 prerequisite feats)
  const summaryText = feat.isBespokeOverride
    ? 'Intrinsic Legendary Weapon Codex (Active while PNSY Balmung Greatsword is equipped)'
    : feat.isSpecialistStance
      ? 'Standalone Martial Codex (Rule P-04: 0 Feat Prerequisites · Rule P-12: Max 1 Active Stance)'
      : feat.isRewardFeat
        ? 'Campaign Reward Feat (0 Feat Prerequisites)'
        : feat.nodeCode
          ? `[${feat.nodeCode}] Root / Entry Node (0 Feat Prerequisites)`
          : 'Standalone Feat (0 Feat Prerequisites)';

  return {
    isChainFeat: Boolean(feat.chainId),
    isEntryOrStandalone: true,
    met: true,
    chainId: feat.chainId,
    chainName: feat.chainId ? feat.chainName || FEAT_CHAIN_NAMES[feat.chainId] : feat.branchLabel,
    chainStep: feat.chainStep,
    earlierChainFeats: [],
    activeEarlierFeats: [],
    allFeatsInChain,
    summary: summaryText,
    reason: summaryText,
  };
}

/**
 * Checks if unsocketing a feat would orphan any currently socketed downstream feat.
 * Returns the list of downstream socketed feats whose prerequisites would no longer be met if `feat` were unsocketed.
 */
export function findDependentDownstreamChainFeats(
  state: OrionState,
  feat: FrameFeatDefinition
): FrameFeatDefinition[] {
  const remainingEquipped = (state.equippedFeats || [])
    .map(normalizeCanonicalFeatId)
    .filter((id) => id !== feat.id);

  const HypotheticalState: OrionState = {
    ...state,
    equippedFeats: remainingEquipped,
  };

  return remainingEquipped
    .map((id) => CANONICAL_FRAME_FEAT_REGISTRY[id])
    .filter((cand): cand is FrameFeatDefinition => {
      if (!cand) return false;
      const touchesRemovedFeat =
        cand.prerequisiteFeatId === feat.id ||
        cand.prerequisiteFeatIds?.includes(feat.id) ||
        cand.anyPrerequisiteFeatIds?.includes(feat.id);
      if (!touchesRemovedFeat) return false;
      return !evaluateFeatChainPrerequisite(HypotheticalState, cand).met;
    });
}

/**
 * Key prerequisite feats that gate heavy/specialty equipment classes or stances.
 */
export const PREREQUISITE_HANDLING_FEAT_MAP: Record<
  string,
  { summary: string; classes: string[] }
> = {
  artillery_assist: {
    summary: 'Mobility Kit [B] [0.c+]: -100% Ranged Recoil & [B]+[X] Ranged Overlap (-15% Glide Spd)',
    classes: ['Carriers & Munitions', 'Casters', 'Bows', 'Mobility Kit [B]'],
  },
  dynamic_engagement: {
    summary: 'Mobility Kit [B] Root [0.a]: Dash I-Frames (0.28s base / 0.36s Light) & Unlocks Aggressive Dash Branch',
    classes: ['Blades: Straight', 'Blades: Curved', 'Bows', 'Mobility Kit [B]'],
  },
  momentum_guard: {
    summary: 'Mobility Kit [B] Root [0.b]: Block Frames & -15% Stagger During & 1.0s After Dash',
    classes: ['Shields', 'Spears', 'Impact & Axes', 'Mobility Kit [B]'],
  },
  shadow_step: {
    summary: 'Mobility Kit [B] Root [0.d]: 0.5s Optical Stealth Replacing Dash (+4H)',
    classes: ['Blades: Straight', 'Blades: Curved', 'Bows', 'Mobility Kit [B]'],
  },
  shock_dampening: {
    summary: 'Toggleable Mobility Stance [0.c]: -20% Recoil/Recovery/Hit-Stop, -25% Stagger (Disables Dash)',
    classes: ['Shields', 'Spears', 'Impact & Axes', 'Mobility Kit [B]'],
  },
  wake_stabilizer: {
    summary: 'Toggleable Mobility Stance [0.e]: 84px Aura Slowing Enemies/Projectiles (Disables Dash)',
    classes: ['Casters', 'Shields', 'Mobility Kit [B]'],
  },
  backstep: {
    summary: 'Mobility Kit [B] Root [0.f]: 0.18s I-Frame Retreat Scaled to 3–6 Tiles by Weight (+2H)',
    classes: ['Bows', 'Casters', 'Spears', 'Mobility Kit [B]'],
  },
  tree1_light_frame: {
    summary: 'Tree 1 Root [1.0]: +12 WT Load Capacity & +6% Light Load Move Speed',
    classes: ['Light Chassis', 'Light Weapons'],
  },
  tree1_light_armor: {
    summary: 'Tree 1 [1.1] (Req: 1.0 Light Frame only): -20% Light Armor WT & -15% Shield Recharge Delay',
    classes: ['Light Chassis', 'Shields'],
  },
  tree1_light_weapons: {
    summary: 'Tree 1 [1.2] (Req: 1.0 Light Frame only): +20% Light Weapon Handling/Draw & -15% Heat Cost',
    classes: ['Light Weapons', 'Blades: Straight', 'Blades: Curved', 'Bows'],
  },
  tree1_medium_frame: {
    summary: 'Tree 1 [2.0] (Req: 1.0 Light Frame): +20 WT Load Capacity & +10 Base Stability in Medium Load',
    classes: ['Medium Chassis', 'Medium Weapons'],
  },
  tree1_medium_armor: {
    summary: 'Tree 1 [2.1] (Req: 2.0 Medium Frame only): Clears Medium Armor (0% Penalty) & +15% Poise',
    classes: ['Medium Chassis', 'Shields'],
  },
  tree1_medium_weapons: {
    summary: 'Tree 1 [2.2] (Req: 2.0 Medium Frame only): Clears Medium Weapons (0% Recoil/Recovery Penalty)',
    classes: ['Medium Weapons', 'Blades: Straight', 'Spears', 'Casters'],
  },
  tree1_heavy_frame: {
    summary: 'Tree 1 [3.0] (Req: 2.0 Medium Frame): +28 WT Load Capacity & Halves Heavy Load Penalties (+1 Load Step)',
    classes: ['Heavy Chassis', 'Heavy Weapons'],
  },
  tree1_heavy_armor: {
    summary: 'Tree 1 [3.1] (Req: 3.0 Heavy Frame only): Clears Heavy Armor (0% Penalty), -20% Stagger & +40 DUR',
    classes: ['Heavy Chassis', 'Heavy Plating', 'Shields'],
  },
  tree1_heavy_weapons: {
    summary: 'Tree 1 [3.2] (Req: 3.0 Heavy Frame only): Clears Heavy Weapons (0% Wind-Up Penalty) & +18% DUR Shred',
    classes: ['Heavy Weapons', 'Impact & Axes', 'Carriers & Munitions', 'Spears'],
  },
  tree1_superheavy_frame: {
    summary: 'Tree 1 [4.0] (Req: 3.0 Heavy Frame): +36 WT Load Capacity, 115% Overload Ceiling & +25 Charge Mass (+2 Load Steps)',
    classes: ['Super-Heavy Chassis', 'Siege Weapons'],
  },
  tree1_superheavy_armor: {
    summary: 'Tree 1 Apex [4.1] (Req: 4.0 Super-Heavy Frame only): Clears Super-Heavy Plating & Unstoppable Poise',
    classes: ['Super-Heavy Chassis', 'Heavy Plating', 'Shields'],
  },
  tree1_superheavy_weapons: {
    summary: 'Tree 1 Apex [4.2] (Req: 4.0 Super-Heavy Frame only): Clears Super-Heavy Ordnance & 2H Siege Weapons',
    classes: ['Siege Weapons', 'Heavy Weapons', 'Impact & Axes', 'Carriers & Munitions'],
  },
  md_1_1_vanguard_guard: {
    summary: 'Martial Spine [MD-1.1]: +12 Stability & +10% Guarded Glide Speed During Mode A Guard',
    classes: ['Shields', 'Spears', 'Blades: Straight'],
  },
  md_1_2_shield_bash: {
    summary: 'Martial Spine [MD-1.2]: Unlocks Shield Charge on Action 3 (+25% Impulse J, 1.2s Stun) & +0.05s Parry Window',
    classes: ['Shields', 'Spears'],
  },
  md_2_4_single_arm_gyro_torque: {
    summary: 'Martial Spine [MD-2.4]: Unlocks 1H Grip for Torque-Limited 2H Melee Weapons (+12% Windup, -15% Impulse J)',
    classes: ['Spears', 'Blades: Straight', 'Blades: Curved', 'Impact & Axes'],
  },
  siege_outrigger: {
    summary: 'Tree 0 [0.c++]: 0.5s Stationary Root Grants -15% Windup/CD/Heat (0.25s Retract Delay)',
    classes: ['Carriers & Munitions', 'Casters', 'Heavy Legs'],
  },
  phantom_strike: {
    summary: 'Tree 4 [4.A1]: -25% Detection Radius & Stealth Attacks Ignore 30% THR',
    classes: ['Blades: Straight', 'Casters', 'Bows'],
  },
  anchored_focus: {
    summary: 'Tree 5 Root [5.0]: +15% Weapon Swap Speed & -15% Ranged Recoil/Spread',
    classes: ['Casters', 'Bows', 'Carriers & Munitions'],
  },
  sidearm_twin_link: {
    summary: 'Tree 5 [5.A1] (Unpaired Dual-Wield): Queues Synchronized Off-Hand Sidearm Assist Strike at 40% BCU',
    classes: ['Blades: Straight', 'Blades: Curved', 'Casters'],
  },
  suppression_link: {
    summary: 'Tree 5 [5.B1]: Ranged Hits Inflict Suppression (-20% Target Move/Turn Speed)',
    classes: ['Casters', 'Carriers & Munitions', 'Bows'],
  },
  suppression_chainfire: {
    summary: 'Tree 5 [5.B2]: Stacking +25% Armor DUR Shred & -30% Reload vs Suppressed Targets',
    classes: ['Carriers & Munitions', 'Casters'],
  },
  md_4_1_ambidextrous_balance: {
    summary: 'Martial Spine [MD-4.1] (Paired or Unpaired Dual-Wield): -30% Weapon Swap & +10% Follow-Up Tempo',
    classes: ['Blades: Straight', 'Blades: Curved', 'Casters'],
  },
  md_4_2_sidearm_twin_link: {
    summary: 'Martial Spine [MD-4.2] (Paired or Unpaired Dual-Wield): 0.45x Off-Hand Follow-Up & Manual Guard/Parry Toggle',
    classes: ['Blades: Straight', 'Blades: Curved', 'Casters'],
  },
  md_4_3_shield_wall_sync: {
    summary: 'Martial Spine [MD-4.3]: Guarded Strikes Maintain 50% Frontal Shield Mitigation During A1/A2 Attacks',
    classes: ['Shields', 'Spears', 'Blades: Straight', 'Impact & Axes'],
  },
  md_4_4_hybrid_steel_salvo: {
    summary: 'Martial Spine [MD-4.4] (Unpaired Dual-Wield): Melee Finisher Empowers Off-Hand Salvo (+20% BCU, -40% Heat)',
    classes: ['Blades: Straight', 'Blades: Curved', 'Casters'],
  },
  md_6_3a_radiant_cleave: {
    summary: 'Martial Spine [MD-6.3A]: 180° Crescent Arclight Wave (52px, 0.55x BCU Wave) on Melee Finishers & Action 5',
    classes: ['Spears', 'Blades: Straight', 'Impact & Axes'],
  },
  main_weapon_twin_link: {
    summary: 'Tree 5 [5.A2] (Paired Dual-Wield): Twin Same-Type 1H Weapons Fire/Strike in Parallel (+22% Volley BCU)',
    classes: ['Casters', 'Spears', 'Blades: Straight', 'Impact & Axes'],
  },
  unyielding_bulwark: {
    summary: 'Tree 2 [2.X1]: 100% Frontal Knockback Immunity & 35% Melee Impulse Reflection in Heavy Armor',
    classes: ['Shields', 'Heavy Plating', 'Spears'],
  },
  unfaltering: {
    summary: 'Tree 2 Capstone [2.V1]: Permanent Hyper-Armor During Wind-Ups While Armor DUR > 0',
    classes: ['Heavy Plating', 'Spears', 'Impact & Axes'],
  },
  salvo_link: {
    summary: 'Tree 5 [5.X1]: High-Impulse Strikes Trigger Synchronized Follow-Up Shock Detonation',
    classes: ['Carriers & Munitions', 'Casters', 'Impact & Axes'],
  },
  multi_lock_array: {
    summary: 'Tree 5 [5.B3]: Paint Up to 4 Targets Simultaneously with Bows, Casters & Dorsal Ordnance',
    classes: ['Carriers & Munitions', 'Bows', 'Casters'],
  },
};

function inferEquipmentClassesForFeat(feat: FrameFeatDefinition): {
  handlingRole: FeatEquipmentHandlingRole;
  handlingSummary: string;
  targetEquipmentClasses: string[];
} {
  const specialist = SPECIALIST_STANCE_BY_FEAT_ID[feat.id];
  if (specialist) {
    return {
      handlingRole: 'proficiency',
      handlingSummary: specialist.doctrineSummary,
      targetEquipmentClasses: Array.from(
        new Set([
          ...specialist.mainFunctionalTypes,
          ...(specialist.mainCategories || []),
          ...specialist.offhandFunctionalTypes,
        ])
      ).slice(0, 6),
    };
  }
  const explicit = PREREQUISITE_HANDLING_FEAT_MAP[feat.id];
  if (explicit) {
    return {
      handlingRole: 'prerequisite',
      handlingSummary: explicit.summary,
      targetEquipmentClasses: explicit.classes,
    };
  }
  if ((feat.loadStepUp && feat.loadStepUp > 0) || (feat.capacityBonusWt && feat.capacityBonusWt > 0)) {
    return {
      handlingRole: 'prerequisite',
      handlingSummary: `Tree 1 Frame Loading: +${feat.capacityBonusWt || (feat.loadStepUp || 1) * 20} WT Load Capacity`,
      targetEquipmentClasses: ['Heavy Weapons', 'Heavy Chassis'],
    };
  }

  const reqLower = (feat.requiredEquipment || '').toLowerCase();
  const classes: string[] = [];
  if (reqLower.includes('shield') || reqLower.includes('guard')) classes.push('Shields');
  if (
    reqLower.includes('beam') ||
    reqLower.includes('energy') ||
    reqLower.includes('ranged') ||
    reqLower.includes('stationary')
  ) {
    classes.push('Casters', 'Bows');
  }
  if (reqLower.includes('suppression') || reqLower.includes('intercept') || reqLower.includes('rapid')) {
    classes.push('Casters', 'Carriers & Munitions');
  }
  if (reqLower.includes('launcher') || reqLower.includes('artillery') || reqLower.includes('salvo')) {
    classes.push('Carriers & Munitions');
  }
  if (
    reqLower.includes('melee') ||
    reqLower.includes('parry') ||
    reqLower.includes('cleave') ||
    reqLower.includes('1h')
  ) {
    classes.push('Blades: Straight', 'Blades: Curved', 'Spears', 'Impact & Axes');
  }
  if (reqLower.includes('heavy')) {
    classes.push('Impact & Axes', 'Carriers & Munitions', 'Heavy Plating');
  }
  if (classes.length === 0) {
    switch (feat.requiredSkillId) {
      case 'Warrior':
        classes.push('Blades: Straight', 'Bows', 'Casters');
        break;
      case 'Marauder':
        classes.push('Impact & Axes', 'Carriers & Munitions');
        break;
      case 'Guardian':
        classes.push('Shields', 'Spears');
        break;
      case 'Cleric':
        classes.push('Impact & Axes', 'Casters');
        break;
      case 'Wizard':
        classes.push('Casters', 'Spears');
        break;
      case 'Rogue':
        classes.push('Blades: Curved', 'Blades: Straight', 'Bows');
        break;
    }
  }

  return {
    handlingRole: 'proficiency',
    handlingSummary: `Weapon-Agnostic Trigger (${classes.slice(0, 2).join(' / ')}): -10% Heat, +8% Stability, -10% Swap`,
    targetEquipmentClasses: Array.from(new Set(classes)),
  };
}

/**
 * Deterministic indexed catalog of all `v2.2.0` Frame Feats (`71` System Tree + `25` Martial Disciplines + `18` Specialists + `18` Grandmasters + `2` Legendary Overrides)
 * with discipline colors, equipment handling classifications, and target equipment classes.
 */
export const FEAT_CONSTELLATION_NODES: FeatConstellationNode[] = (() => {
  const nodes: FeatConstellationNode[] = [];
  const tierOrderMap: Record<FeatTier, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5 };

  // Group feats by (skillId, tier), sorting chain nodes consistently so chains align radially
  for (const arm of CONSTELLATION_DISCIPLINE_ARMS) {
    for (const tier of ['I', 'II', 'III', 'IV', 'V'] as FeatTier[]) {
      const armTierFeats = CANONICAL_FRAME_FEAT_CATALOG.filter(
        (f) => f.requiredSkillId === arm.skillId && f.tier === tier
      ).sort((a, b) => {
        const aType = a.chainId ? 0 : a.isSpecialistStance ? 2 : 1;
        const bType = b.chainId ? 0 : b.isSpecialistStance ? 2 : 1;
        if (aType !== bType) return aType - bType;
        if (a.chainId && b.chainId && a.chainId !== b.chainId) {
          return a.chainId.localeCompare(b.chainId);
        }
        return (a.nodeCode || a.name).localeCompare(b.nodeCode || b.name);
      });

      const count = armTierFeats.length;
      if (count === 0) continue;

      const baseRadius = CONSTELLATION_TIER_RADII[tier];
      const maxSpreadDeg =
        count <= 2 ? 22 : count === 3 ? 36 : count <= 5 ? 48 : 54;

      armTierFeats.forEach((feat, localIdx) => {
        const t = count === 1 ? 0 : localIdx / (count - 1) - 0.5;
        const offsetDeg = t * maxSpreadDeg;
        const angleDeg = arm.angleDeg + offsetDeg;
        const angleRad = (angleDeg * Math.PI) / 180;
        let radialBandOffset = 0;
        if (count >= 5) {
          const band = localIdx % 3;
          radialBandOffset = band === 0 ? -13 : band === 1 ? 0 : 13;
        } else if (count >= 3) {
          radialBandOffset = localIdx % 2 === 0 ? -7 : 7;
        }
        const staggerR = baseRadius + radialBandOffset;
        const x = Number((Math.cos(angleRad) * staggerR).toFixed(1));
        const y = Number((Math.sin(angleRad) * staggerR).toFixed(1));
        const handlingInfo = inferEquipmentClassesForFeat(feat);

        nodes.push({
          index: nodes.length,
          feat,
          umbrella: feat.umbrella || arm.umbrella,
          skillId: arm.skillId,
          tier,
          ringOrder: tierOrderMap[tier],
          armIndex: arm.armIndex,
          armColor: arm.color,
          compassCode: arm.compassCode,
          x,
          y,
          angleDeg,
          radiusPx: staggerR,
          isCoreNode: false,
          handlingRole: handlingInfo.handlingRole,
          handlingSummary: handlingInfo.handlingSummary,
          targetEquipmentClasses: handlingInfo.targetEquipmentClasses,
        });
      });
    }
  }

  return nodes;
})();

// ─── EMERGENT HISTORICAL META-CLASSES (BOTTOM-UP BUILD SYNTHESIS) ───────────

/**
 * Definition of one of the 13 Emergent Historical Meta-Classes synthesized from socketed `v2.2.0` feats and gear.
 */
export interface EmergentMetaClassDefinition {
  id: string;
  title: string;
  umbrellaSynthesis: string;
  primaryUmbrellas: ConstellationUmbrellaId[];
  typicalLoadAndGear: string;
  historicalDoctrine: string;
  signatureFeatIds: string[];
  preferredWeaponTypes: string[];
}

/**
 * Canonical 13 Emergent Historical Meta-Classes recognized by the `STATUS` and `FEATS` screens.
 */
export const EMERGENT_META_CLASS_CATALOG: EmergentMetaClassDefinition[] = [
  {
    id: 'knight',
    title: 'Knight',
    umbrellaSynthesis: 'Fighter (Warrior + Guardian)',
    primaryUmbrellas: ['Fighter'],
    typicalLoadAndGear: 'Medium / Heavy · Bastard/Arming Sword + Heater/Norman Shield',
    historicalDoctrine:
      'Chivalric Armizare frontline duelist combining directional shield guard, half-sword plate thrusts, and parry ripostes.',
    signatureFeatIds: [
      'knightly_bastard_specialist',
      'sword_buckler_specialist',
      'md_1_2_shield_bash',
      'md_2_3_versatile_grip',
      'md_4_3_shield_wall_sync',
      'md_6_4a_cleave_counter_suppression',
      'unyielding_bulwark',
      'hardening_light',
    ],
    preferredWeaponTypes: ['Bastard Sword', 'Arming Sword', 'Spatha', 'Heater', 'Norman'],
  },
  {
    id: 'paladin_hospitaller',
    title: 'Paladin / Hospitaller',
    umbrellaSynthesis: 'Fighter + Scholar (Guardian + Cleric)',
    primaryUmbrellas: ['Fighter', 'Scholar'],
    typicalLoadAndGear: 'Heavy · Mace/Sword + Shield/Ward + Support Reactor',
    historicalDoctrine:
      'Sanctified frontline hospitaller who anchors the battle line with consecrated barriers, radiant cleaves, and martyrdom absorption.',
    signatureFeatIds: [
      'scepter_orb_specialist',
      'wake_stabilizer',
      'wake_modulator',
      'wake_field_system',
      'md_6_3a_radiant_cleave',
      'md_6_4b_judgment_battery',
      'convergence_field',
      'barrier_network',
      'selfless_sacrifice',
      'martyrs_resolve',
      'radiant_ward_flare',
    ],
    preferredWeaponTypes: ['Mace', 'Hammer', 'Cudgel', 'Corona', 'Heater'],
  },
  {
    id: 'hoplite_phalangite',
    title: 'Hoplite / Phalangite',
    umbrellaSynthesis: 'Fighter (Guardian + Warrior)',
    primaryUmbrellas: ['Fighter'],
    typicalLoadAndGear: 'Medium / Heavy · Pike/Spear + Scutum/Tower Shield',
    historicalDoctrine:
      'Macedonian & Hellenic shield-wall phalangite locking down approach corridors with over-rim sarissa reach and anchored stability.',
    signatureFeatIds: [
      'phalanx_specialist',
      'spear_buckler_specialist',
      'legionary_specialist',
      'md_1_1_vanguard_guard',
      'md_2_2_half_shaft_anchor',
      'md_4_3_shield_wall_sync',
      'shock_dampening',
      'stabilizer_pulse',
      'siege_ward',
      'unfaltering',
      'hardening_light',
    ],
    preferredWeaponTypes: ['Pike', 'Short Spear', 'Winged Spear', 'Broad Spear', 'Scutum', 'Tower'],
  },
  {
    id: 'cataphract',
    title: 'Cataphract',
    umbrellaSynthesis: 'Fighter + Rogue (Guardian + Marauder)',
    primaryUmbrellas: ['Fighter', 'Rogue'],
    typicalLoadAndGear: 'Heavy · Lance/Mace + Heavy Shield + Mobility Kit [B]',
    historicalDoctrine:
      'Clibanarii heavy shock-lancer converting full chassis mass and booster velocity into high-impulse couched overruns.',
    signatureFeatIds: [
      'cataphract_specialist',
      'legionary_specialist',
      'md_1_2_shield_bash',
      'md_2_4_single_arm_gyro_torque',
      'shock_dampening',
      'siege_shielding',
      'overclock_guard',
      'salvo_link',
      'core_overclock',
    ],
    preferredWeaponTypes: ['Lance', 'Boar Spear', 'Mace', 'Hammer', 'Scutum', 'Tower'],
  },
  {
    id: 'landsknecht_berserker',
    title: 'Landsknecht / Berserker',
    umbrellaSynthesis: 'Rogue + Fighter (Marauder + Warrior)',
    primaryUmbrellas: ['Rogue', 'Fighter'],
    typicalLoadAndGear: 'Heavy · Zweihander / Flamberge / Battle Axe (2H Grip)',
    historicalDoctrine:
      'Doppelsöldner shock-trooper wielding two-handed great blades and axes through volatile reactor overclocks and high-impulse cleaves.',
    signatureFeatIds: [
      'zweihander_specialist',
      'landsknecht_doppelsoldner_specialist',
      'md_3_2_pommel_hook_arc',
      'md_6_3a_radiant_cleave',
      'deft_advance',
      'dash_strike',
      'reactive_overload',
      'overclock_barrage',
      'core_overclock',
      'salvo_link',
    ],
    preferredWeaponTypes: ['Zweihander', 'Flamberge', 'Executioner Sword', 'Labrys', 'Falx'],
  },
  {
    id: 'varangian_huscarl',
    title: 'Varangian / Huscarl',
    umbrellaSynthesis: 'Rogue + Fighter (Marauder + Guardian)',
    primaryUmbrellas: ['Rogue', 'Fighter'],
    typicalLoadAndGear: 'Medium / Heavy · Battle Axe + Norman/Heater Shield',
    historicalDoctrine:
      'Heavy axe-and-shield vanguard hooking enemy guards open to shred Layer 2 Armor durability while shrugging off counter-strikes.',
    signatureFeatIds: [
      'viking_raider_specialist',
      'kaad_chuek_specialist',
      'md_3_3_guard_hook_drawn_edge',
      'md_4_3_shield_wall_sync',
      'md_6_4a_cleave_counter_suppression',
      'shock_dampening',
      'attrition_guard',
      'unyielding_bulwark',
      'salvo_link',
    ],
    preferredWeaponTypes: ['Battle Axe', 'Tomahawk', 'Parashu', 'Labrys', 'Norman', 'Heater'],
  },
  {
    id: 'samurai_bushi',
    title: 'Samurai / Bushi',
    umbrellaSynthesis: 'Fighter + Rogue (Warrior + Rogue)',
    primaryUmbrellas: ['Fighter', 'Rogue'],
    typicalLoadAndGear: 'Light / Medium · Katana + Wakizashi / Odachi + Bow',
    historicalDoctrine:
      'Versatile martial weapons master blending Niten Ichi-Ryu paired blades, Nodachi draw-cuts, and mounted archery without relying on Tier V capstones.',
    signatureFeatIds: [
      'daisho_specialist',
      'odachi_specialist',
      'mounted_archer_specialist',
      'dynamic_engagement',
      'deft_advance',
      'dash_strike',
      'sidearm_twin_link',
      'md_4_2_sidearm_twin_link',
      'md_6_4a_cleave_counter_suppression',
      'main_weapon_twin_link',
    ],
    preferredWeaponTypes: ['Katana', 'Odachi', 'Wakizashi', 'Long Bow', 'Recurve Bow'],
  },
  {
    id: 'ninja_shinobi',
    title: 'Ninja / Shinobi',
    umbrellaSynthesis: 'Rogue + Scholar (Rogue + Wizard)',
    primaryUmbrellas: ['Rogue', 'Scholar'],
    typicalLoadAndGear: 'Light · Wakizashi / Cinquedea + Mobility Kit [B] Phase/Concealment',
    historicalDoctrine:
      'Phase-shifting infiltrator chaining shadow-step ambushes, cover-piercing phase blinks, and Quantum Assassin executions.',
    signatureFeatIds: [
      'daisho_specialist',
      'dynamic_engagement',
      'shadow_step',
      'shadow_sanctuary',
      'shadow_walk',
      'shadow_stride',
      'blink',
      'phantom_strike',
      'phase_beam',
      'void_strike',
      'md_6_5c_quantum_assassin',
      'spectral_volley',
    ],
    preferredWeaponTypes: ['Wakizashi', 'Cinquedea', 'Katana', 'Short Bow'],
  },
  {
    id: 'parthian_stradiot',
    title: 'Parthian / Stradiot',
    umbrellaSynthesis: 'Rogue + Fighter (Rogue + Warrior)',
    primaryUmbrellas: ['Rogue', 'Fighter'],
    typicalLoadAndGear: 'Light / Medium · Recurve/Long Bow + Quiver/Yebira',
    historicalDoctrine:
      'High-mobility ranged skirmisher alternating between Cantabrian backstep volleys and heavy piercing precision draws.',
    signatureFeatIds: [
      'mounted_archer_specialist',
      'longbow_specialist',
      'repeating_arbalest_specialist',
      'dynamic_engagement',
      'backstep',
      'shadow_step',
      'md_5_1_sightline_nock',
      'md_5_2_cantabrian_glide',
      'md_5_3_heavy_draw_trajectory',
      'surgical_precision',
    ],
    preferredWeaponTypes: ['Recurve Bow', 'Reflex Bow', 'Composite Bow', 'Long Bow', 'Quiver', 'Yebira'],
  },
  {
    id: 'witch_hunter_inquisitor',
    title: 'Witch-Hunter / Inquisitor',
    umbrellaSynthesis: 'Rogue + Scholar (Rogue + Cleric)',
    primaryUmbrellas: ['Rogue', 'Scholar'],
    typicalLoadAndGear: 'Light / Medium · Spatha + Cinquedea / Bolt Caster',
    historicalDoctrine:
      'Self-sustaining duelist and caster-hunter utilizing the Greedy Siphon (C-02) personal shroud chain and critical execution bursts.',
    signatureFeatIds: [
      'pistol_cutlass_specialist',
      'rapier_dagger_specialist',
      'md_4_4_hybrid_steel_salvo',
      'shadow_step',
      'healing_shadow',
      'shadow_siphon',
      'shadow_sanctuary',
      'angel_of_death',
    ],
    preferredWeaponTypes: ['Spatha', 'Cinquedea', 'Falchion', 'Bolt Caster', 'Crossbow'],
  },
  {
    id: 'warmage_spellblade',
    title: 'Warmage / Spellblade',
    umbrellaSynthesis: 'Fighter + Scholar (Warrior + Wizard)',
    primaryUmbrellas: ['Fighter', 'Scholar'],
    typicalLoadAndGear: 'Light / Medium · Arming Sword/Katana + Arc/Beam Caster',
    historicalDoctrine:
      'Hybrid blade-and-conduit tactician weaving close-quarters sword strikes into overcharged arclight beams and Radiant Barrages.',
    signatureFeatIds: [
      'battlemage_specialist',
      'md_4_4_hybrid_steel_salvo',
      'md_6_3b_radiant_barrage',
      'fade',
      'blink',
      'anchored_focus',
      'overcharge',
      'arcane_mastery',
      'arcane_annihilation',
      'infinite_wellspring',
    ],
    preferredWeaponTypes: ['Arming Sword', 'Bastard Sword', 'Katana', 'Beam Caster', 'Arc Caster'],
  },
  {
    id: 'thaumaturge_hermeticist',
    title: 'Thaumaturge / Hermeticist',
    umbrellaSynthesis: 'Scholar (Wizard + Cleric)',
    primaryUmbrellas: ['Scholar'],
    typicalLoadAndGear: 'Light / Medium · Partisan/Stellar Caster + Mote/Corona',
    historicalDoctrine:
      'Deep Scholar channeler mastering reactor overflow, barrier networks, and Arcane Annihilation convergence discharges.',
    signatureFeatIds: [
      'manacore_staff_specialist',
      'md_5_5_channeling_fulcrum',
      'artillery_assist',
      'siege_outrigger',
      'anchored_focus',
      'convergence_field',
      'font_of_power',
      'barrier_network',
      'energy_redistribution',
      'arcane_annihilation',
      'infinite_wellspring',
    ],
    preferredWeaponTypes: ['Stellar Caster', 'Beam Caster', 'Wave Caster', 'Spetum', 'Partisan', 'Mote'],
  },
  {
    id: 'bombardier_janissary',
    title: 'Bombardier / Janissary',
    umbrellaSynthesis: 'Rogue + Fighter (Marauder + Warrior)',
    primaryUmbrellas: ['Rogue', 'Fighter'],
    typicalLoadAndGear: 'Heavy · Blast/Meteoric Caster + Rack/Battery',
    historicalDoctrine:
      'Combined-arms artillery officer saturating the battlefield with multi-lock dorsal racks, suppression chainfire, and Lightstorm Convergence.',
    signatureFeatIds: [
      'artillery_battery_specialist',
      'repeating_arbalest_specialist',
      'md_5_4_cyclic_feed_salvo',
      'md_6_5a_salvo_link',
      'md_6_5b_lightstorm_convergence',
      'artillery_assist',
      'siege_outrigger',
      'suppression_link',
      'suppression_chainfire',
      'guardians_interference',
      'radiant_barrage',
      'multi_lock_array',
      'avalanche_surge',
      'lightstorm_barrage',
    ],
    preferredWeaponTypes: ['Blast Caster', 'Meteoric Caster', 'Nova Caster', 'Rack', 'Battery', 'Bandolier'],
  },
];

/**
 * Live evaluation result for the pilot's synthesized Emergent Historical Meta-Class (§6).
 */
export interface EmergentMetaClassEvaluation {
  /** Matched Emergent Historical Meta-Class definition */
  metaClass: EmergentMetaClassDefinition;
  /** Display title (e.g., `'Paladin / Hospitaller'` or `'Knight'`) */
  title: string;
  /** Umbrella synthesis label (e.g., `'Fighter + Scholar (Guardian + Cleric)'`) */
  umbrellaSynthesis: string;
  /** Alias for `umbrellaSynthesis` used by Satchel UI readouts */
  umbrellaCombination: string;
  /** Historical doctrine summary */
  historicalDoctrine: string;
  /** Alias for `historicalDoctrine` used by Satchel UI readouts */
  historicalFantasy: string;
  /** Signature feat names from this meta-class that the pilot currently has socketed */
  matchedSignatureFeatNames: string[];
  /** Alias for `matchedSignatureFeatNames` used by Satchel UI readouts */
  matchedFeats: string[];
  /** Active Specialist Martial Stance name if one is currently active */
  activeSpecialistStanceName: string | null;
  /** Count of socketed feats by macro-umbrella (`Fighter`, `Scholar`, `Rogue`) */
  umbrellaCounts: Record<ConstellationUmbrellaId, number>;
  /** Count of socketed Tier V Apex capstones (`0..2`) */
  tierVCount: number;
}

/**
 * Evaluates the pilot's currently illuminated Constellation nodes (`state.equippedFeats`) and equipped hardware
 * to synthesize their bottom-up **Emergent Historical Meta-Class** (`Project Orion — Feat System & Constellation Overhaul.md` §6).
 * Does not mutate `state: OrionState`.
 */
export function evaluateEmergentMetaClass(state: OrionState): EmergentMetaClassEvaluation {
  const equippedIds = (state.equippedFeats || []).map(normalizeCanonicalFeatId);
  const umbrellaCounts: Record<ConstellationUmbrellaId, number> = {
    Fighter: 0,
    Scholar: 0,
    Rogue: 0,
  };
  let tierVCount = 0;

  for (const id of equippedIds) {
    const feat = CANONICAL_FRAME_FEAT_REGISTRY[id];
    if (!feat) continue;
    const umb = feat.umbrella || 'Fighter';
    umbrellaCounts[umb] = (umbrellaCounts[umb] || 0) + 1;
    if (feat.tier === 'V') tierVCount += 1;
  }

  const activeStanceEval = evaluateActiveSpecialistStance(state);
  const activeStanceFeatId = activeStanceEval.stance?.featId || null;
  const activeSpecialistStanceName =
    activeStanceEval.active && activeStanceEval.stance
      ? activeStanceEval.stance.stanceName
      : null;

  const eq = state.equipmentSlots;
  const equippedWeaponTypes = [eq?.slot1, eq?.slot2, eq?.slot3, ...(state.equippedWeapons || [])]
    .filter(Boolean)
    .map((id) => {
      const w = getWeaponDefinition(id!);
      if (!w) return '';
      return resolveWeaponFunctionalType(w.id, w.category || 'Blades: Straight', w.weaponClass, w.name);
    })
    .filter(Boolean);

  let bestMeta = EMERGENT_META_CLASS_CATALOG[0];
  let bestScore = -1;
  let bestMatchedNames: string[] = [];

  for (const cand of EMERGENT_META_CLASS_CATALOG) {
    let score = 0;
    const matchedNames: string[] = [];

    for (const sigId of cand.signatureFeatIds) {
      if (equippedIds.includes(sigId)) {
        const f = CANONICAL_FRAME_FEAT_REGISTRY[sigId];
        // Specialist Stance feats carry higher weight for historical class identity
        score += f?.isSpecialistStance ? 4 : 2.5;
        if (f) matchedNames.push(f.name);
      }
      if (activeStanceFeatId && sigId === activeStanceFeatId) {
        score += 3.5;
      }
    }

    for (const wType of equippedWeaponTypes) {
      if (
        cand.preferredWeaponTypes.some(
          (pref) => pref.toLowerCase() === wType.toLowerCase()
        )
      ) {
        score += 1.5;
      }
    }

    for (const umb of cand.primaryUmbrellas) {
      score += (umbrellaCounts[umb] || 0) * 0.6;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMeta = cand;
      bestMatchedNames = matchedNames;
    }
  }

  return {
    metaClass: bestMeta,
    title: bestMeta.title,
    umbrellaSynthesis: bestMeta.umbrellaSynthesis,
    umbrellaCombination: bestMeta.umbrellaSynthesis,
    historicalDoctrine: bestMeta.historicalDoctrine,
    historicalFantasy: bestMeta.historicalDoctrine,
    matchedSignatureFeatNames: bestMatchedNames,
    matchedFeats: bestMatchedNames,
    activeSpecialistStanceName,
    umbrellaCounts,
    tierVCount,
  };
}

/**
 * Proficiency tier for an equipment piece based on socketed Feats in the Feat Constellation.
 */
export type EquipmentProficiencyTier = 'locked' | 'baseline' | 'proficient' | 'mastered';

/**
 * Complete evaluation of how the pilot's socketed Feats affect a specific Weapon, Auxiliary, or Hardware item.
 */
export interface EquipmentFeatHandlingEvaluation {
  /** Whether the pilot meets the Feat prerequisite to equip this item in Loadout. */
  canEquip: boolean;
  /** Whether this item is an advanced/heavy piece that requires a Feat prerequisite (outside starter kit). */
  isFeatGatedItem: boolean;
  /** Current handling proficiency tier (`'locked'` | `'baseline'` | `'proficient'` | `'mastered'`). */
  proficiencyTier: EquipmentProficiencyTier;
  /** Short badge text for UI display (`"MASTERED"`, `"PROFICIENT"`, `"BASELINE"`, or `"REQUIRES FEAT"`). */
  badgeLabel: string;
  /** Concise human-readable explanation of current handling status and active bonuses or lock reason. */
  statusSummary: string;
  /** Recommended or required Feat definitions in the Feat Grid for this equipment piece. */
  relevantFeats: FrameFeatDefinition[];
  /** Subset of `relevantFeats` that are currently socketed by the pilot. */
  activeMatchingFeats: FrameFeatDefinition[];
  /** Primary Feat ID to focus when the player clicks `"Locate in Feat Grid"`. */
  recommendedFeatId: string;
  /** Handling combat modifiers granted by active matching feats. */
  handlingModifiers: {
    heatGenMult: number;
    stabilityBonus: number;
    swapTimeMult: number;
  };
}

function getRelevantFeatIdsForWeapon(w: WeaponDefinition): string[] {
  const cat: WeaponCategory = w.category || 'Blades: Straight';
  const ids: string[] = [];
  const fnType = resolveWeaponFunctionalType(w.id, cat, w.weaponClass, w.name);

  for (const stance of SPECIALIST_STANCE_LIST) {
    if (
      stance.mainFunctionalTypes.includes(fnType) ||
      stance.offhandFunctionalTypes.includes(fnType)
    ) {
      ids.push(stance.featId);
    }
  }

  if (w.weightClass === 'light') {
    ids.push('tree1_light_weapons', 'tree1_light_frame');
  } else if (w.weightClass === 'medium') {
    ids.push('tree1_medium_weapons', 'tree1_medium_frame');
  } else if (w.weightClass === 'heavy') {
    ids.push(
      'tree1_heavy_weapons',
      'tree1_heavy_frame',
      'tree1_superheavy_weapons',
      'tree1_superheavy_frame',
      'artillery_assist',
      'siege_outrigger',
      'suppression_chainfire',
      'unyielding_bulwark',
      'unfaltering'
    );
  }
  if (isTwoHandWeapon(w)) {
    ids.push(
      'tree1_superheavy_weapons',
      'md_2_4_single_arm_gyro_torque',
      'md_6_3a_radiant_cleave',
      'salvo_link'
    );
  }

  switch (cat) {
    case 'Shields':
      ids.push(
        'shock_dampening',
        'md_1_1_vanguard_guard',
        'md_1_2_shield_bash',
        'md_4_3_shield_wall_sync',
        'stabilizer_pulse',
        'radiant_ward_flare',
        'barrier_network',
        'hardening_light'
      );
      break;
    case 'Bows':
      ids.push(
        'dynamic_engagement',
        'backstep',
        'surgical_precision',
        'anchored_focus',
        'md_5_1_sightline_nock',
        'md_5_2_cantabrian_glide',
        'md_5_3_heavy_draw_trajectory'
      );
      break;
    case 'Casters':
      ids.push(
        'artillery_assist',
        'siege_outrigger',
        'anchored_focus',
        'md_5_1_sightline_nock',
        'md_5_5_channeling_fulcrum',
        'suppression_link',
        'phase_beam',
        'overcharge',
        'arcane_mastery',
        'convergence_field'
      );
      break;
    case 'Spears':
      ids.push(
        'shock_dampening',
        'deft_advance',
        'md_2_1_measured_reach',
        'md_2_2_half_shaft_anchor',
        'md_2_3_versatile_grip',
        'md_4_3_shield_wall_sync',
        'md_6_3a_radiant_cleave',
        'md_6_4a_cleave_counter_suppression'
      );
      break;
    case 'Impact & Axes':
      ids.push(
        'artillery_assist',
        'shock_dampening',
        'md_3_1_edge_alignment',
        'md_3_2_pommel_hook_arc',
        'md_3_3_guard_hook_drawn_edge',
        'md_6_3a_radiant_cleave',
        'overclock_guard'
      );
      break;
    case 'Blades: Curved':
      ids.push(
        'dynamic_engagement',
        'shadow_step',
        'deft_advance',
        'sidearm_twin_link',
        'md_3_3_guard_hook_drawn_edge',
        'md_4_1_ambidextrous_balance',
        'md_4_2_sidearm_twin_link',
        'md_4_4_hybrid_steel_salvo'
      );
      break;
    case 'Blades: Straight':
      ids.push(
        'dynamic_engagement',
        'deft_advance',
        'dash_strike',
        'phantom_strike',
        'sidearm_twin_link',
        'md_2_3_versatile_grip',
        'md_4_2_sidearm_twin_link',
        'md_6_4a_cleave_counter_suppression'
      );
      break;
    case 'Carriers & Munitions':
      ids.push(
        'artillery_assist',
        'siege_outrigger',
        'md_5_4_cyclic_feed_salvo',
        'md_6_5a_salvo_link',
        'md_6_5b_lightstorm_convergence',
        'suppression_chainfire',
        'guardians_interference',
        'salvo_link',
        'multi_lock_array'
      );
      break;
  }

  return Array.from(new Set(ids));
}

function getRelevantFeatIdsForHardware(hw: CanonicalHardwareItemDefinition): string[] {
  const ids: string[] = [];
  if (hw.baseLoadCapacity === 'light') {
    ids.push('tree1_light_armor', 'tree1_light_frame');
  } else if (hw.baseLoadCapacity === 'medium') {
    ids.push('tree1_medium_armor', 'tree1_medium_frame');
  } else if (hw.baseLoadCapacity === 'heavy') {
    ids.push(
      'tree1_heavy_armor',
      'tree1_heavy_frame',
      'tree1_superheavy_armor',
      'tree1_superheavy_frame',
      'artillery_assist',
      'siege_outrigger',
      'unyielding_bulwark',
      'unfaltering'
    );
  } else if (hw.baseLoadCapacity === 'superheavy') {
    ids.push(
      'tree1_superheavy_armor',
      'tree1_superheavy_frame',
      'tree1_heavy_armor',
      'tree1_heavy_frame',
      'artillery_assist',
      'siege_outrigger',
      'unyielding_bulwark',
      'unfaltering'
    );
  }
  if (hw.armorType === 'Hardened' || hw.armorType === 'Layered') {
    ids.push(
      'tree1_heavy_armor',
      'tree1_superheavy_armor',
      'shock_dampening',
      'attrition_guard',
      'overclock_guard',
      'barrier_network'
    );
  }
  if (hw.reactorFamily === 'Mana') {
    ids.push(
      'wake_stabilizer',
      'wake_modulator',
      'barrier_network',
      'convergence_field',
      'radiant_overflow'
    );
  } else if (hw.reactorFamily === 'Ether') {
    ids.push('blink', 'shadow_step', 'anchored_focus', 'overcharge', 'phantom_strike');
  } else if (hw.reactorFamily === 'Ichor') {
    ids.push('dynamic_engagement', 'artillery_assist', 'overclock_guard', 'core_overclock');
  }
  if (hw.slot === 'legs') {
    ids.push('dynamic_engagement', 'shadow_step', 'siege_outrigger');
  }
  if (hw.slot === 'optics' || hw.slot === 'sensoryA' || hw.slot === 'sensoryB') {
    ids.push('surgical_precision', 'anchored_focus', 'multi_lock_array');
  }
  if (ids.length === 0) {
    ids.push('dynamic_engagement', 'shock_dampening', 'md_1_1_vanguard_guard');
  }
  return Array.from(new Set(ids));
}

/**
 * Evaluates hybrid equipment prerequisites and handling proficiency for any Weapon, Auxiliary, or Chassis Hardware item.
 */
export function evaluateEquipmentFeatHandling(
  state: OrionState,
  itemIdOrName: string | null | undefined
): EquipmentFeatHandlingEvaluation {
  const fallbackFeat = CANONICAL_FRAME_FEAT_CATALOG[0];
  if (!itemIdOrName) {
    return {
      canEquip: true,
      isFeatGatedItem: false,
      proficiencyTier: 'baseline',
      badgeLabel: 'BASELINE',
      statusSummary: 'Standard equipment handling.',
      relevantFeats: [fallbackFeat],
      activeMatchingFeats: [],
      recommendedFeatId: fallbackFeat.id,
      handlingModifiers: { heatGenMult: 1.0, stabilityBonus: 0, swapTimeMult: 1.0 },
    };
  }

  const baseId = parseEquipmentInstanceId(itemIdOrName).baseId;
  const wDef = getWeaponDefinition(itemIdOrName);
  const hwDef = !wDef ? findHardwareItemByNameOrId(itemIdOrName) : undefined;
  const equippedFeats = (state.equippedFeats || []).map(normalizeCanonicalFeatId);
  const isCheat = state.room === '-4,0' || Boolean(state.bypassProgressionGates);

  const kit = TRAIT_REGISTRY[state.traitLine] || TRAIT_REGISTRY.Warrior;
  const isStarterItem =
    (kit.startingWeapons || []).includes(baseId) ||
    state.equipmentSlots?.slot1 === itemIdOrName ||
    state.equipmentSlots?.slot2 === itemIdOrName ||
    state.equipmentSlots?.slot3 === itemIdOrName ||
    state.equipmentSlots?.plating === itemIdOrName ||
    state.equipmentSlots?.head === itemIdOrName ||
    state.equipmentSlots?.arms === itemIdOrName ||
    state.equipmentSlots?.legs === itemIdOrName;

  const relevantIds = wDef
    ? getRelevantFeatIdsForWeapon(wDef)
    : hwDef
      ? getRelevantFeatIdsForHardware(hwDef)
      : ['dynamic_engagement'];

  const relevantFeats = relevantIds
    .map((id) => CANONICAL_FRAME_FEAT_REGISTRY[id])
    .filter((f): f is FrameFeatDefinition => Boolean(f));

  const activeMatchingFeats = relevantFeats.filter((f) => equippedFeats.includes(f.id));
  const recommendedFeat =
    relevantFeats.find((f) => !equippedFeats.includes(f.id)) ||
    relevantFeats[0] ||
    fallbackFeat;

  const isHeavyWeapon = Boolean(
    wDef &&
      (wDef.weightClass === 'heavy' ||
        (isLauncherEquipment(wDef) && wDef.weightClass !== 'light'))
  );
  const isHeavyHardware = Boolean(
    hwDef && (hwDef.baseLoadCapacity === 'heavy' || hwDef.baseLoadCapacity === 'superheavy')
  );
  const isFeatGatedItem = isHeavyWeapon || isHeavyHardware;

  if (isFeatGatedItem && activeMatchingFeats.length === 0 && !isStarterItem && !isCheat) {
    const reqNames = relevantFeats
      .slice(0, 2)
      .map((f) => f.name)
      .join(' or ');
    return {
      canEquip: false,
      isFeatGatedItem: true,
      proficiencyTier: 'locked',
      badgeLabel: 'FEAT PREREQ REQUIRED',
      statusSummary: `Requires Feat Prerequisite (${reqNames}) in the Feat Grid to handle this heavy equipment.`,
      relevantFeats,
      activeMatchingFeats,
      recommendedFeatId: recommendedFeat.id,
      handlingModifiers: { heatGenMult: 1.15, stabilityBonus: -6, swapTimeMult: 1.2 },
    };
  }

  if (activeMatchingFeats.length >= 2) {
    return {
      canEquip: true,
      isFeatGatedItem,
      proficiencyTier: 'mastered',
      badgeLabel: 'MASTERED HANDLING',
      statusSummary: `Mastered via ${activeMatchingFeats.map((f) => f.name).join(' + ')} (-16% Heat, +12 Stability, -15% Swap).`,
      relevantFeats,
      activeMatchingFeats,
      recommendedFeatId: recommendedFeat.id,
      handlingModifiers: { heatGenMult: 0.84, stabilityBonus: 12, swapTimeMult: 0.85 },
    };
  }

  if (activeMatchingFeats.length === 1) {
    return {
      canEquip: true,
      isFeatGatedItem,
      proficiencyTier: 'proficient',
      badgeLabel: 'PROFICIENT HANDLING',
      statusSummary: `Proficient via ${activeMatchingFeats[0].name} (-10% Heat, +8 Stability, -10% Swap). Socket ${recommendedFeat.name} for Mastery.`,
      relevantFeats,
      activeMatchingFeats,
      recommendedFeatId: recommendedFeat.id,
      handlingModifiers: { heatGenMult: 0.9, stabilityBonus: 8, swapTimeMult: 0.9 },
    };
  }

  return {
    canEquip: true,
    isFeatGatedItem,
    proficiencyTier: 'baseline',
    badgeLabel: 'BASELINE HANDLING',
    statusSummary: `Unproficient baseline handling. Socket ${recommendedFeat.name} in the Feat Grid for -10% Heat & +8 Stability.`,
    relevantFeats,
    activeMatchingFeats,
    recommendedFeatId: recommendedFeat.id,
    handlingModifiers: { heatGenMult: 1.0, stabilityBonus: 0, swapTimeMult: 1.0 },
  };
}

export type MobilityLineageMode =
  | 'aggressive'
  | 'guard'
  | 'siege'
  | 'stealth'
  | 'wake'
  | 'backstep';

export interface MobilityModeOption {
  id: MobilityLineageMode;
  label: string;
  shortLabel: string;
  rootFeatId: string;
  isToggle: boolean;
}

export interface MobilityKitSpellFocusProfile {
  /** Installed Mobility Kit hardware title (e.g., `'Orion Mk-I Mobility Spell-Focus'`) */
  installedKitTitle: string;
  /** Installed Mobility Kit mod ID from `equipmentSlots.installedMods.mobility` */
  installedKitId: string;
  /** All currently socketed `# Mobility Feats` (`isMobilityFeat === true`) */
  socketedMobilityFeats: FrameFeatDefinition[];
  /** Currently active `[B]` lineage mode */
  activeMobilityMode: MobilityLineageMode | null;
  /** All unlocked `[B]` lineage modes that can be toggled in Loadout */
  availableMobilityModes: MobilityModeOption[];
  /** Primary Tap `[B]` behavior label */
  tapModeLabel: string;
  /** Primary Hold `[B]` behavior label */
  holdModeLabel: string;
  /** Whether a `'Toggleable'` Mobility Stance feat (`Shock Dampening`, `Artillery Assist`, or `Wake Stabilizer`) is socketed */
  hasToggleableStanceFeat: boolean;
  /** Which `'Toggleable'` Mobility Stance feat is active/available */
  socketedToggleStance: 'artillery_assist' | 'shock_dampening' | 'wake_stabilizer' | null;
  /** Whether the socketed `'Toggleable'` Mobility Stance is currently toggled ON in combat */
  isStanceActive: boolean;
  /** Whether `Siege Outrigger` is currently deployed (`stationary >= 0.5s`) */
  isRecoilAnchorDeployed: boolean;
  /** Whether `Siege Shielding` / `Siege Dampening` anchor is deployed (`stationary >= 0.75s`) */
  isSiegeOutriggerDeployed: boolean;
  /** Whether `Siege Shielding` DR is active */
  isSiegeShieldingActive: boolean;
  /** Whether `Siege Dampening` slow field is active */
  isSiegeDampeningActive: boolean;
  /** Whether `Wake Stabilizer` aura is active */
  isWakeAuraActive: boolean;
  /** Concurrent `[B]` + `[X]` Ranged/Caster overlap permission */
  canOverlapRanged: boolean;
  /** Concurrent `[B]` + `[X]` Melee overlap permission */
  canOverlapMelee: boolean;
  /** Concurrent `[B]` + `[Y]` Action 4 Block/Parry/Counter overlap permission */
  canOverlapGuardParry: boolean;
  /** Human-readable badges summarizing active `[B]` + `[X]` / `[Y]` input overlaps */
  overlapBadges: string[];
  /** Concise tactical summary of the current `MOBILITY KIT [B]` Spell-Focus configuration */
  summary: string;
  /** Combined Tap & Hold `[B]` active mode label */
  activeModeLabel: string;
  /** Concise tactical summary alias for UI readouts */
  activeSummary: string;
  /** Alias for `hasToggleableStanceFeat` */
  isToggleStance: boolean;
  /** Alias for `socketedToggleStance` */
  toggleStanceId: 'artillery_assist' | 'shock_dampening' | 'wake_stabilizer' | null;
  /** Structured `[B]` + `[X]` / `[Y]` overlap permission flags */
  overlaps: {
    ranged: boolean;
    melee: boolean;
    guardParry: boolean;
  };
}

/**
 * Resolves the live `MOBILITY KIT [B]` Spell-Focus profile from `state: OrionState`,
 * covering all 6 Tree 0 lineages (`A` Aggressive Dash, `B` Guard, `C` Siege, `D` Stealth,
 * `E` Wake Aura, `F` Backstep & Decoys) and concurrent `[B]` + `[X]` / `[Y]` overlaps.
 */
export function resolveMobilityKitProfile(state: OrionState): MobilityKitSpellFocusProfile {
  const equippedIds = (state.equippedFeats || []).map(normalizeCanonicalFeatId);
  const hasFeat = (id: string) => equippedIds.includes(id);

  const socketedMobilityFeats = equippedIds
    .map((id) => CANONICAL_FRAME_FEAT_REGISTRY[id])
    .filter((f): f is FrameFeatDefinition => Boolean(f && f.isMobilityFeat));

  const installedKitId =
    state.equipmentSlots?.installedMods?.mobility || 'mod_mob_booster_igniter';
  const kitNameMap: Record<string, string> = {
    mod_mob_booster_igniter: 'Orion Mk-I Mobility Spell-Focus',
    mod_mob_vector_thrusters: 'PNSY UF-9 Vector Spell-Focus',
    mod_mob_blink_capacitor: 'VX Phase-Capacitor Spell-Focus',
    mod_mob_stabilizer_gyros: 'Bastion Gyro-Stabilizer Spell-Focus',
  };
  const installedKitTitle =
    kitNameMap[installedKitId] ||
    installedKitId
      .replace(/^mod_mob_/, '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()) + ' Spell-Focus';

  const hasDynamic = hasFeat('dynamic_engagement');
  const hasDashStrike = hasFeat('dash_strike');
  const hasDeftAdvance = hasFeat('deft_advance');
  const hasForwardAssault = hasFeat('forward_assault');
  const hasFade = hasFeat('fade');
  const hasBlink = hasFeat('blink');
  const hasTeleport = hasFeat('teleport');

  const hasMomentumGuard = hasFeat('momentum_guard');
  const hasShieldBash = hasFeat('shield_bash');
  const hasShieldCharge = hasFeat('shield_charge');
  const hasShieldCrash = hasFeat('shield_crash');
  const hasCavalryCharge = hasFeat('cavalry_charge');

  const hasShockDampening = hasFeat('shock_dampening');
  const hasArtilleryAssist = hasFeat('artillery_assist');
  const hasSiegeOutrigger = hasFeat('siege_outrigger');
  const hasSiegeShielding = hasFeat('siege_shielding');
  const hasSiegeDampening = hasFeat('siege_dampening');

  const hasShadowStep = hasFeat('shadow_step');
  const hasAmbush = hasFeat('ambush');
  const hasShadowWalk = hasFeat('shadow_walk');
  const hasSneakAttack = hasFeat('sneak_attack');
  const hasShadowStride = hasFeat('shadow_stride');
  const hasSneakAttackPlus = hasFeat('sneak_attack_plus');

  const hasWakeStabilizer = hasFeat('wake_stabilizer');
  const hasWakeModulator = hasFeat('wake_modulator');
  const hasWakePreloading = hasFeat('wake_preloading');
  const hasWakeFieldSystem = hasFeat('wake_field_system');

  const hasBackstep = hasFeat('backstep');
  const hasFadeAway = hasFeat('fade_away');
  const hasJuke = hasFeat('juke');
  const hasJuxtaposition = hasFeat('juxtaposition');
  const hasJuxtaposed = hasFeat('juxtaposed');

  const availableMobilityModes: MobilityModeOption[] = [];
  if (hasDynamic) {
    availableMobilityModes.push({
      id: 'aggressive',
      label: hasTeleport ? 'Teleport [0.a3++]' : hasBlink ? 'Blink [0.a3+]' : 'Dynamic Dash [0.a]',
      shortLabel: hasTeleport ? 'TELEPORT' : hasBlink ? 'BLINK' : 'DASH',
      rootFeatId: 'dynamic_engagement',
      isToggle: false,
    });
  }
  if (hasMomentumGuard) {
    availableMobilityModes.push({
      id: 'guard',
      label: hasCavalryCharge
        ? 'Cavalry Charge [0.b1+]'
        : hasShieldCrash
          ? 'Shield Crash [0.b2]'
          : hasShieldCharge
            ? 'Shield Charge [0.b1]'
            : 'Momentum Guard [0.b]',
      shortLabel: hasShieldCharge ? 'SHD CHG' : 'GUARD',
      rootFeatId: 'momentum_guard',
      isToggle: false,
    });
  }
  if (hasShockDampening) {
    availableMobilityModes.push({
      id: 'siege',
      label: hasArtilleryAssist ? 'Artillery Assist [0.c+]' : 'Shock Dampening [0.c]',
      shortLabel: hasArtilleryAssist ? 'ARTY' : 'SIEGE',
      rootFeatId: hasArtilleryAssist ? 'artillery_assist' : 'shock_dampening',
      isToggle: true,
    });
  }
  if (hasShadowStep) {
    availableMobilityModes.push({
      id: 'stealth',
      label: hasShadowStride ? 'Shadow Stride [0.d2+]' : 'Shadow Step [0.d]',
      shortLabel: 'STEALTH',
      rootFeatId: 'shadow_step',
      isToggle: false,
    });
  }
  if (hasWakeStabilizer) {
    availableMobilityModes.push({
      id: 'wake',
      label: hasWakeFieldSystem ? 'Wake Field [0.e+++]' : 'Wake Stabilizer [0.e]',
      shortLabel: 'WAKE',
      rootFeatId: 'wake_stabilizer',
      isToggle: true,
    });
  }
  if (hasBackstep) {
    availableMobilityModes.push({
      id: 'backstep',
      label: hasJuxtaposed ? 'Juxtaposed [0.f2+]' : hasJuke ? 'Juke [0.f1]' : 'Backstep [0.f]',
      shortLabel: hasJuxtaposition ? 'DECOY' : hasJuke ? 'JUKE' : 'BACKSTEP',
      rootFeatId: 'backstep',
      isToggle: false,
    });
  }

  let activeMobilityMode: MobilityLineageMode | null = null;
  if (
    state.activeMobilityMode &&
    availableMobilityModes.some((m) => m.id === state.activeMobilityMode)
  ) {
    activeMobilityMode = state.activeMobilityMode;
  } else if (state.activeMobilityStance === 'artillery_assist' && hasShockDampening) {
    activeMobilityMode = 'siege';
  } else if (state.activeMobilityStance === 'shock_dampening' && hasShockDampening) {
    activeMobilityMode = 'siege';
  } else if (state.activeMobilityStance === 'wake_stabilizer' && hasWakeStabilizer) {
    activeMobilityMode = 'wake';
  } else if (availableMobilityModes.length > 0) {
    activeMobilityMode = availableMobilityModes[0].id;
  }

  const socketedToggleStance: 'artillery_assist' | 'shock_dampening' | 'wake_stabilizer' | null =
    activeMobilityMode === 'wake' && hasWakeStabilizer
      ? 'wake_stabilizer'
      : activeMobilityMode === 'siege' && hasShockDampening
        ? hasArtilleryAssist
          ? 'artillery_assist'
          : 'shock_dampening'
        : hasArtilleryAssist
          ? 'artillery_assist'
          : hasShockDampening
            ? 'shock_dampening'
            : hasWakeStabilizer
              ? 'wake_stabilizer'
              : null;

  const isStanceActive =
    (activeMobilityMode === 'siege' &&
      (state.activeMobilityStance === 'artillery_assist' ||
        state.activeMobilityStance === 'shock_dampening')) ||
    (activeMobilityMode === 'wake' && state.activeMobilityStance === 'wake_stabilizer');

  const stationarySec = state.stationaryAnchorTimer || 0;
  const isRecoilAnchorDeployed =
    activeMobilityMode === 'siege' &&
    isStanceActive &&
    hasSiegeOutrigger &&
    stationarySec >= 0.5;
  const isSiegeOutriggerDeployed =
    activeMobilityMode === 'siege' &&
    isStanceActive &&
    (hasSiegeShielding || hasSiegeDampening) &&
    stationarySec >= 0.75;
  const isSiegeShieldingActive =
    Boolean(state.siegeShieldingActive) || (isSiegeOutriggerDeployed && hasSiegeShielding);
  const isSiegeDampeningActive =
    Boolean(state.siegeDampeningActive) || (isSiegeOutriggerDeployed && hasSiegeDampening);
  const isWakeAuraActive =
    Boolean(state.wakeAuraActive) || (hasWakeStabilizer && state.activeMobilityStance === 'wake_stabilizer');

  let tapModeLabel = 'DASH (EVASIVE BURST)';
  let holdModeLabel = 'CONTINUOUS BOOST';

  if (activeMobilityMode === 'siege') {
    const labelBase = hasArtilleryAssist ? 'ARTILLERY ASSIST' : 'SHOCK DAMPENING';
    tapModeLabel = isStanceActive
      ? isSiegeOutriggerDeployed
        ? `TAP [B]: ${labelBase} + ${hasSiegeDampening ? 'SIEGE FIELD' : 'SIEGE SHIELD'} [DEPLOYED]`
        : isRecoilAnchorDeployed
          ? `TAP [B]: ${labelBase} + OUTRIGGER [LOCKED]`
          : `TAP [B]: ${labelBase} [ACTIVE]`
      : `TAP [B]: TOGGLE ${labelBase} [OFF]`;
    holdModeLabel = hasArtilleryAssist
      ? 'HOLD [B]: STABILIZED GLIDE (-15% SPD · NO RECOIL)'
      : 'HOLD [B]: DAMPENED STANCE (-25% STAGGER · NO DASH)';
  } else if (activeMobilityMode === 'wake') {
    tapModeLabel = isStanceActive
      ? hasWakeFieldSystem
        ? 'TAP [B]: WAKE FIELD SYSTEM [ACTIVE]'
        : hasWakeModulator
          ? 'TAP [B]: WAKE MODULATOR [ACTIVE]'
          : 'TAP [B]: WAKE STABILIZER [ACTIVE]'
      : 'TAP [B]: TOGGLE WAKE STABILIZER [OFF]';
    holdModeLabel = hasWakePreloading
      ? 'HOLD [B]: TEMPO FIELD (+15% ALLY / -15% ENEMY)'
      : 'HOLD [B]: 84px SLOW AURA (-20% PROJ SPD · NO DASH)';
  } else if (activeMobilityMode === 'stealth') {
    const dur = 0.5 + (hasShadowWalk ? 1.0 : 0) + (hasShadowStride ? 1.5 : 0);
    const perks = [
      hasAmbush ? 'AMBUSH' : '',
      hasSneakAttackPlus ? '3×HIT' : hasSneakAttack ? '2×HIT' : '',
      hasShadowWalk ? '+8/s' : '',
      hasShadowStride ? '+DUR' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    tapModeLabel = `TAP [B]: SHADOW STEP (${dur.toFixed(1)}s STEALTH${perks ? ` · ${perks}` : ''})`;
    holdModeLabel = hasShadowWalk ? 'HOLD [B]: STEALTH RECOVERY (-10% SPD)' : 'HOLD [B]: STEALTH GLIDE';
  } else if (activeMobilityMode === 'backstep') {
    tapModeLabel = hasJuxtaposed
      ? 'TAP [B]: BACKSTEP + JUXTAPOSED (UP TO 3 DECOYS)'
      : hasJuxtaposition
        ? 'TAP [B]: BACKSTEP + DECOY (10s AGGRO)'
        : hasJuke
          ? 'TAP [B]: JUKE BLINK (BREAKS TRACKING)'
          : hasFadeAway
            ? 'TAP [B]: FADE AWAY (3–6T · FIRE MID-HOP)'
            : 'TAP [B]: BACKSTEP (3–6T BY WEIGHT)';
    holdModeLabel = hasJuxtaposed ? 'HOLD [B]: DECOYS (100% UPKEEP + E/H)' : 'HOLD [B]: EVASIVE BOOST';
  } else if (activeMobilityMode === 'guard') {
    tapModeLabel = hasShieldCrash
      ? 'TAP [B]: SHIELD CRASH (1.2s STUN · 6s CD)'
      : hasShieldCharge
        ? 'TAP [B]: SHIELD CHARGE (PERFECT BLOCK TAP)'
        : hasShieldBash
          ? 'TAP [B]: SHIELD BASH (BLOCK = IMPACT)'
          : 'TAP [B]: MOMENTUM GUARD (BLOCK FRAMES)';
    holdModeLabel = hasCavalryCharge
      ? 'HOLD [B]: CAVALRY CHARGE (+25% IMPULSE)'
      : hasShieldCharge
        ? 'HOLD [B]: 90° FRONT GUARD (0.5× BLOCK)'
        : 'HOLD [B]: GUARDED BOOST (-15% STAGGER)';
  } else if (activeMobilityMode === 'aggressive') {
    if (hasTeleport) {
      tapModeLabel = 'TAP [B]: TELEPORT (3–6T · OBSTACLE PIERCE)';
    } else if (hasBlink) {
      tapModeLabel = 'TAP [B]: BLINK (3–6T · μ=0 ARRIVAL)';
    } else if (hasFade) {
      tapModeLabel = 'TAP [B]: FADE (24px PHASE HOP + DASH)';
    } else if (hasForwardAssault) {
      tapModeLabel = 'TAP [B]: FORWARD ASSAULT (0s MIMIC · 2× COST)';
    } else if (hasDeftAdvance) {
      tapModeLabel = hasDashStrike
        ? 'TAP [B]: DEFT ADVANCE + DASH STRIKE'
        : 'TAP [B]: DEFT ADVANCE (TARGET-SEEKING)';
    } else {
      tapModeLabel = 'TAP [B]: DYNAMIC ENGAGEMENT (I-FRAME DASH)';
    }
  }

  const canOverlapRanged =
    (activeMobilityMode === 'siege' && hasArtilleryAssist && isStanceActive) ||
    (activeMobilityMode === 'backstep' && hasFadeAway) ||
    hasTeleport;

  const canOverlapMelee =
    (activeMobilityMode === 'aggressive' && (hasDeftAdvance || hasDashStrike || hasForwardAssault)) ||
    (activeMobilityMode === 'backstep' && hasFadeAway);

  const canOverlapGuardParry =
    activeMobilityMode === 'guard' ||
    (activeMobilityMode === 'siege' && hasShockDampening && isStanceActive);

  const overlapBadges: string[] = [];
  if (canOverlapRanged) overlapBadges.push('[B]+[X] RANGED OVERLAP');
  if (canOverlapMelee) overlapBadges.push('[B]+[X] MELEE OVERLAP');
  if (canOverlapGuardParry) overlapBadges.push('[B]+[Y] BLOCK/PARRY OVERLAP');

  const featNames =
    socketedMobilityFeats.length > 0
      ? socketedMobilityFeats.map((f) => `${f.nodeCode ? `[${f.nodeCode}] ` : ''}${f.name}`).join(' · ')
      : 'No Mobility Feats Socketed (Baseline Dash + Continuous Boost)';

  const activeModeLabel = `${tapModeLabel} · ${holdModeLabel}`;
  const summary = `${activeModeLabel} · Socketed: ${featNames}`;

  return {
    installedKitTitle,
    installedKitId,
    socketedMobilityFeats,
    activeMobilityMode,
    availableMobilityModes,
    tapModeLabel,
    holdModeLabel,
    hasToggleableStanceFeat: socketedToggleStance !== null,
    socketedToggleStance,
    isStanceActive,
    isRecoilAnchorDeployed,
    isSiegeOutriggerDeployed,
    isSiegeShieldingActive,
    isSiegeDampeningActive,
    isWakeAuraActive,
    canOverlapRanged,
    canOverlapMelee,
    canOverlapGuardParry,
    overlapBadges,
    summary,
    activeModeLabel,
    activeSummary: summary,
    isToggleStance: socketedToggleStance !== null,
    toggleStanceId: socketedToggleStance,
    overlaps: {
      ranged: canOverlapRanged,
      melee: canOverlapMelee,
      guardParry: canOverlapGuardParry,
    },
  };
}

