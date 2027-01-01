/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  FeatChainPrerequisiteEvaluation,
  FeatConstellationNode,
} from '../../database/progression';
import { FeatCatalogGroupId, FeatTier } from '../../types';

/**
 * Semantic relationship kind for a directed prerequisite link between two feats.
 */
export type FeatEdgeKind = 'and' | 'or' | 'codex_pair';

/**
 * Directed prerequisite edge connecting an upstream feat to a downstream feat.
 */
export interface FeatGraphEdge {
  id: string;
  fromId: string;
  toId: string;
  kind: FeatEdgeKind;
}

/**
 * Enriched feat node model used across the Index, Tier Tree, and Inspector UI components.
 */
export interface EnrichedFeatNode extends FeatConstellationNode {
  catalogGroup: FeatCatalogGroupId;
  isEquipped: boolean;
  isDormant: boolean;
  chainEval: FeatChainPrerequisiteEvaluation;
  isAvailable: boolean;
  hwCheck: { met: boolean; reason: string };
  hasAllGems: boolean;
  isTierVFull: boolean;
  isCapBlocked: boolean;
  canSocketNow: boolean;
  isVisible: boolean;
}

/**
 * Precomputed directed prerequisite graph over the canonical feat catalog.
 */
export interface FeatPrerequisiteGraph {
  edges: FeatGraphEdge[];
  edgesByTarget: Map<string, FeatGraphEdge[]>;
  edgesBySource: Map<string, FeatGraphEdge[]>;
  parentsById: Map<string, string[]>;
  childrenById: Map<string, string[]>;
}

/**
 * Computed hover/selection lineage highlight set for a focused feat node.
 */
export interface FeatLineageSet {
  focusId: string | null;
  upstreamIds: Set<string>;
  downstreamIds: Set<string>;
  upstreamEdgeIds: Set<string>;
  downstreamEdgeIds: Set<string>;
}

/**
 * Metadata describing one top-level catalog group in the Feat Index and Left Rail.
 */
export interface FeatCatalogGroupMeta {
  id: FeatCatalogGroupId;
  shortTitle: string;
  title: string;
  subtitle: string;
  accentColor: string;
  borderClass: string;
  headerBgClass: string;
}

/**
 * Structured horizontal branch lane inside a Connected Tier Tree view.
 */
export interface FeatTreeLane {
  id: string;
  label: string;
  nodesByTier: Record<FeatTier, EnrichedFeatNode[]>;
}

/**
 * Canonical Tier ordering (`I` through `V`) for left-to-right tree columns.
 */
export const FEAT_TIER_ORDER: FeatTier[] = ['I', 'II', 'III', 'IV', 'V'];

/**
 * Numeric rank lookup for sorting feats by Tier.
 */
export const FEAT_TIER_SORT_RANK: Record<FeatTier, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
};

/**
 * Compact header subtitle for each Tier column inside Connected Tier Trees.
 */
export const FEAT_TIER_COLUMN_META: Record<
  FeatTier,
  { title: string; subtitle: string }
> = {
  I: { title: 'Tier I', subtitle: 'Lv 2 · 1G' },
  II: { title: 'Tier II', subtitle: 'Lv 5 · 1G' },
  III: { title: 'Tier III', subtitle: 'Lv 9 · 2G' },
  IV: { title: 'Tier IV', subtitle: 'Lv 14 · 2G' },
  V: { title: 'Tier V', subtitle: 'Lv 18 · 3G' },
};

/**
 * Canonical catalog groups displayed in the Feat Index and Left Category Rail.
 */
export const FEAT_CATALOG_GROUPS: FeatCatalogGroupMeta[] = [
  {
    id: 'tree_0',
    shortTitle: 'Tree 0 · Mobility',
    title: 'Tree 0: Mobility & Thrusters (Mobility Kit [B] · 32 Nodes)',
    subtitle:
      'Six lineages (A Dash · B Guard · C Siege · D Stealth · E Wake · F Backstep/Decoys). Socket multiple; pick active [B] mode in Loadout.',
    accentColor: '#4ade80',
    borderClass: 'border-emerald-500/35',
    headerBgClass: 'bg-[#091b20] hover:bg-[#0e262d]',
  },
  {
    id: 'tree_1',
    shortTitle: 'Tree 1 · Frame Load',
    title: 'Tree 1: Frame Load & Handling',
    subtitle:
      'Spine-only hierarchy: Frame Spine 1.0 → 4.0 (+12 to +36 WT Capacity) branching into Armor & Weapon Clearance.',
    accentColor: '#38bdf8',
    borderClass: 'border-sky-500/35',
    headerBgClass: 'bg-[#0a1626] hover:bg-[#0f2036]',
  },
  {
    id: 'tree_2',
    shortTitle: 'Tree 2 · Barrier',
    title: 'Tree 2: Barrier & Structure',
    subtitle:
      'Anchor 2.0 Stabilizer Pulse branching into Structural Bracing (A) and Shield Emitter Projection (B).',
    accentColor: '#60a5fa',
    borderClass: 'border-blue-500/35',
    headerBgClass: 'bg-[#0b1528] hover:bg-[#11203a]',
  },
  {
    id: 'tree_3',
    shortTitle: 'Tree 3 · Reactor',
    title: 'Tree 3: Reactor & Flux',
    subtitle:
      'Anchor 3.0 Radiant Overflow branching into Thermal Overclock (A) and Flux Condenser Sustain (B).',
    accentColor: '#c084fc',
    borderClass: 'border-purple-500/35',
    headerBgClass: 'bg-[#140e26] hover:bg-[#1c1436]',
  },
  {
    id: 'tree_4',
    shortTitle: 'Tree 4 · Optics',
    title: 'Tree 4: Optics, Stealth & Targeting',
    subtitle:
      'Anchor 4.0 Surgical Precision branching into Signature Masking (A) and Phase Optics Ballistics (B).',
    accentColor: '#2dd4bf',
    borderClass: 'border-teal-500/35',
    headerBgClass: 'bg-[#091c22] hover:bg-[#0e2830]',
  },
  {
    id: 'tree_5',
    shortTitle: 'Tree 5 · Fire-Control',
    title: 'Tree 5: Fire-Control & Ordnance',
    subtitle:
      'Anchor 5.0 Anchored Focus branching into Twin-Link Salvos (A), Lock-On Convergence (B), and Indirect Guidance (C).',
    accentColor: '#fb923c',
    borderClass: 'border-orange-500/35',
    headerBgClass: 'bg-[#1d120b] hover:bg-[#291910]',
  },
  {
    id: 'martial_techniques',
    shortTitle: 'Martial Spine [MD]',
    title: 'Domain I: Foundational Martial Disciplines (MD-1.1..MD-6.5C)',
    subtitle:
      '25 stackable weapon mechanics across 6 Pillars (Tiers I–V), including MD-2.4 Gyro-Torque and Pillar 6 Apexes.',
    accentColor: '#38bdf8',
    borderClass: 'border-cyan-500/35',
    headerBgClass: 'bg-[#091928] hover:bg-[#0e2438]',
  },
  {
    id: 'martial_codices',
    shortTitle: 'Codices [S/G]',
    title: 'Domain II: Historical Martial Codices (S-01..S-18 → G-01..G-18 + S-19)',
    subtitle:
      '18 paired Specialist (Tier IV · 2G · Rule P-11) → Grandmaster Capstone (Tier V · 3G · Rule P-03) doctrines.',
    accentColor: '#fde047',
    borderClass: 'border-amber-500/35',
    headerBgClass: 'bg-[#1c1608] hover:bg-[#281f0b]',
  },
];

/**
 * Extracts all canonical directed prerequisite edges from the enriched feat catalog.
 */
export function buildFeatPrerequisiteGraph(
  nodes: EnrichedFeatNode[]
): FeatPrerequisiteGraph {
  const validIds = new Set(nodes.map((n) => n.feat.id));
  const edges: FeatGraphEdge[] = [];
  const seenEdgeKeys = new Set<string>();

  const pushEdge = (fromId: string, toId: string, kind: FeatEdgeKind) => {
    if (!validIds.has(fromId) || !validIds.has(toId) || fromId === toId) return;
    const key = `${fromId}->${toId}:${kind}`;
    if (seenEdgeKeys.has(key)) return;
    seenEdgeKeys.add(key);
    edges.push({ id: key, fromId, toId, kind });
  };

  for (const node of nodes) {
    const f = node.feat;

    if (f.isGrandmasterCodex && f.pairedSpecialistFeatId) {
      pushEdge(f.pairedSpecialistFeatId, f.id, 'codex_pair');
    }

    if (f.prerequisiteFeatId) {
      pushEdge(
        f.prerequisiteFeatId,
        f.id,
        f.isGrandmasterCodex && f.prerequisiteFeatId === f.pairedSpecialistFeatId
          ? 'codex_pair'
          : 'and'
      );
    }

    if (f.prerequisiteFeatIds && f.prerequisiteFeatIds.length > 0) {
      for (const reqId of f.prerequisiteFeatIds) {
        pushEdge(reqId, f.id, 'and');
      }
    }

    if (f.anyPrerequisiteFeatIds && f.anyPrerequisiteFeatIds.length > 0) {
      for (const optId of f.anyPrerequisiteFeatIds) {
        pushEdge(optId, f.id, 'or');
      }
    }
  }

  const edgesByTarget = new Map<string, FeatGraphEdge[]>();
  const edgesBySource = new Map<string, FeatGraphEdge[]>();
  const parentsById = new Map<string, string[]>();
  const childrenById = new Map<string, string[]>();

  for (const edge of edges) {
    const targetList = edgesByTarget.get(edge.toId) || [];
    targetList.push(edge);
    edgesByTarget.set(edge.toId, targetList);

    const sourceList = edgesBySource.get(edge.fromId) || [];
    sourceList.push(edge);
    edgesBySource.set(edge.fromId, sourceList);

    const pList = parentsById.get(edge.toId) || [];
    if (!pList.includes(edge.fromId)) {
      pList.push(edge.fromId);
      parentsById.set(edge.toId, pList);
    }

    const cList = childrenById.get(edge.fromId) || [];
    if (!cList.includes(edge.toId)) {
      cList.push(edge.toId);
      childrenById.set(edge.fromId, cList);
    }
  }

  return {
    edges,
    edgesByTarget,
    edgesBySource,
    parentsById,
    childrenById,
  };
}

/**
 * Computes full transitive upstream prerequisite and downstream unlock sets for a focused feat node.
 */
export function computeFeatLineage(
  graph: FeatPrerequisiteGraph,
  focusId: string | null
): FeatLineageSet {
  const upstreamIds = new Set<string>();
  const downstreamIds = new Set<string>();
  const upstreamEdgeIds = new Set<string>();
  const downstreamEdgeIds = new Set<string>();

  if (!focusId) {
    return {
      focusId: null,
      upstreamIds,
      downstreamIds,
      upstreamEdgeIds,
      downstreamEdgeIds,
    };
  }

  const upQueue: string[] = [focusId];
  const visitedUp = new Set<string>([focusId]);
  while (upQueue.length > 0) {
    const cur = upQueue.shift();
    if (!cur) continue;
    const incoming = graph.edgesByTarget.get(cur) || [];
    for (const edge of incoming) {
      upstreamEdgeIds.add(edge.id);
      if (!visitedUp.has(edge.fromId)) {
        visitedUp.add(edge.fromId);
        upstreamIds.add(edge.fromId);
        upQueue.push(edge.fromId);
      }
    }
  }

  const downQueue: string[] = [focusId];
  const visitedDown = new Set<string>([focusId]);
  while (downQueue.length > 0) {
    const cur = downQueue.shift();
    if (!cur) continue;
    const outgoing = graph.edgesBySource.get(cur) || [];
    for (const edge of outgoing) {
      downstreamEdgeIds.add(edge.id);
      if (!visitedDown.has(edge.toId)) {
        visitedDown.add(edge.toId);
        downstreamIds.add(edge.toId);
        downQueue.push(edge.toId);
      }
    }
  }

  return {
    focusId,
    upstreamIds,
    downstreamIds,
    upstreamEdgeIds,
    downstreamEdgeIds,
  };
}

function createEmptyTierRecord(): Record<FeatTier, EnrichedFeatNode[]> {
  return { I: [], II: [], III: [], IV: [], V: [] };
}

/**
 * Organizes a set of nodes within a Tree or Martial Pillar into structured visual branch lanes
 * so Tier I–V columns align horizontally and SVG prerequisite paths stay untangled.
 */
export function groupNodesIntoLanes(
  groupId: FeatCatalogGroupId,
  nodes: EnrichedFeatNode[]
): FeatTreeLane[] {
  if (groupId === 'tree_1') {
    const spine: FeatTreeLane = {
      id: 'spine',
      label: 'Frame Spine (Capacity)',
      nodesByTier: createEmptyTierRecord(),
    };
    const armor: FeatTreeLane = {
      id: 'armor',
      label: 'Sub-Nodes · Armor Clearance',
      nodesByTier: createEmptyTierRecord(),
    };
    const weapon: FeatTreeLane = {
      id: 'weapon',
      label: 'Sub-Nodes · Weapon Clearance',
      nodesByTier: createEmptyTierRecord(),
    };

    for (const n of nodes) {
      const code = n.feat.nodeCode || '';
      if (code.endsWith('.0')) {
        spine.nodesByTier[n.tier].push(n);
      } else if (code.endsWith('.1')) {
        armor.nodesByTier[n.tier].push(n);
      } else {
        weapon.nodesByTier[n.tier].push(n);
      }
    }

    return [spine, armor, weapon].filter((lane) =>
      FEAT_TIER_ORDER.some((t) => lane.nodesByTier[t].length > 0)
    );
  }

  if (
    groupId === 'tree_2' ||
    groupId === 'tree_3' ||
    groupId === 'tree_4' ||
    groupId === 'tree_5'
  ) {
    const branchALabel =
      nodes.find((n) => (n.feat.branchLabel || '').includes('Branch A'))?.feat
        .branchLabel || 'Branch A';
    const branchBLabel =
      nodes.find((n) => (n.feat.branchLabel || '').includes('Branch B'))?.feat
        .branchLabel || 'Branch B';
    const branchCLabel =
      nodes.find((n) => (n.feat.branchLabel || '').includes('Branch C'))?.feat
        .branchLabel || 'Branch C';

    const rootLane: FeatTreeLane = {
      id: 'root',
      label: 'Root Anchor',
      nodesByTier: createEmptyTierRecord(),
    };
    const laneA: FeatTreeLane = {
      id: 'branch_a',
      label: branchALabel,
      nodesByTier: createEmptyTierRecord(),
    };
    const laneB: FeatTreeLane = {
      id: 'branch_b',
      label: branchBLabel,
      nodesByTier: createEmptyTierRecord(),
    };
    const laneC: FeatTreeLane = {
      id: 'branch_c',
      label: branchCLabel,
      nodesByTier: createEmptyTierRecord(),
    };

    for (const n of nodes) {
      const code = n.feat.nodeCode || '';
      const branch = n.feat.branchLabel || '';
      if (branch.includes('Branch A') || code.includes('.A') || code.endsWith('.V1')) {
        laneA.nodesByTier[n.tier].push(n);
      } else if (
        branch.includes('Branch B') ||
        code.includes('.B') ||
        code.endsWith('.V2')
      ) {
        laneB.nodesByTier[n.tier].push(n);
      } else if (branch.includes('Branch C') || code.includes('.C')) {
        laneC.nodesByTier[n.tier].push(n);
      } else {
        rootLane.nodesByTier[n.tier].push(n);
      }
    }

    return [rootLane, laneA, laneB, laneC].filter((lane) =>
      FEAT_TIER_ORDER.some((t) => lane.nodesByTier[t].length > 0)
    );
  }

  if (groupId === 'tree_0') {
    const laneDefs: Array<{ id: string; prefix: string; label: string }> = [
      { id: 'mob_a', prefix: '0.a', label: 'A · Aggressive Dash' },
      { id: 'mob_b', prefix: '0.b', label: 'B · Guard & Shield' },
      { id: 'mob_c', prefix: '0.c', label: 'C · Siege & Anchor' },
      { id: 'mob_d', prefix: '0.d', label: 'D · Stealth & Ambush' },
      { id: 'mob_e', prefix: '0.e', label: 'E · Wake Aura' },
      { id: 'mob_f', prefix: '0.f', label: 'F · Backstep & Decoys' },
    ];
    const lanes: FeatTreeLane[] = laneDefs.map((d) => ({
      id: d.id,
      label: d.label,
      nodesByTier: createEmptyTierRecord(),
    }));
    const otherLane: FeatTreeLane = {
      id: 'mob_other',
      label: 'Mobility Kit [B] Progression',
      nodesByTier: createEmptyTierRecord(),
    };

    for (const n of nodes) {
      const code = (n.feat.nodeCode || '').toLowerCase();
      const idx = laneDefs.findIndex((d) => code.startsWith(d.prefix));
      if (idx >= 0) {
        lanes[idx].nodesByTier[n.tier].push(n);
      } else {
        otherLane.nodesByTier[n.tier].push(n);
      }
    }

    return [...lanes, otherLane].filter((lane) =>
      FEAT_TIER_ORDER.some((t) => lane.nodesByTier[t].length > 0)
    );
  }

  // Martial Pillars: compact unified Tier I–V flow lane
  const mainLane: FeatTreeLane = {
    id: 'primary',
    label: 'Discipline Progression',
    nodesByTier: createEmptyTierRecord(),
  };

  for (const n of nodes) {
    mainLane.nodesByTier[n.tier].push(n);
  }

  return [mainLane];
}
