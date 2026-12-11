/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  BALMUNG_OVERDRIVE_CODEX_STANCE,
  computeEffectiveLoadCapacity,
  computeEffectivePlayerLightTiles,
  computeInterfaceFeatModifiers,
  CONSTELLATION_DISCIPLINE_ARMS,
  doesLoadoutMatchSpecialistStance,
  doesPilotMeetFeatEquipmentRequirement,
  evaluateActiveSpecialistStance,
  evaluateEmergentMetaClass,
  evaluateFeatChainPrerequisite,
  FEAT_CONSTELLATION_NODES,
  FEAT_TIER_MAX_SLOTS,
  findDependentDownstreamChainFeats,
  FRAME_FEAT_CATALOG,
  fundPilotSkillWithGem,
  GEMSTONE_REGISTRY,
  getEligibleSpecialistStances,
  getEquippedFeatCountByTier,
  getInventoryGemCount,
  getMaxSocketedFeatsForLevel,
  isFeatNodeAvailable,
  isStandardProgressionUnlocked,
  normalizeCanonicalFeatId,
  normalizePilotSkills,
  PILOT_SKILL_DEFINITIONS,
  resolveMobilityKitProfile,
  setActiveSpecialistStance,
  SPECIALIST_STANCE_BY_FEAT_ID,
  SPECIALIST_STANCE_LIST,
  syncPostTutorialFrameLevel,
  toggleFeatNodeGemSocket,
} from '../../database/progression';
import {
  getOrionGraphicsSettings,
  notifyOrionStateChange,
  syncStateGates,
} from '../../systems';
import {
  FeatCatalogGroupId,
  FeatTier,
  GemId,
  OrionState,
  PilotSkillId,
} from '../../types';
import { ORION_HEX_BLUEPRINT_BASE64 } from '../hud/titleMenuAssets';
import { SpriteCanvasIcon } from './SatchelCanvases';

const FEAT_TIER_ORDER: FeatTier[] = ['I', 'II', 'III', 'IV', 'V'];

const FEAT_TIER_SORT_RANK: Record<FeatTier, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
};

const FEAT_TIER_SECTION_LABELS: Record<FeatTier, string> = {
  I: 'Tier I — Foundation (Skill Lv 2 · 1 Gem)',
  II: 'Tier II — Doctrine (Skill Lv 5 · 1 Gem)',
  III: 'Tier III — Specialization (Skill Lv 9 · 2 Gems)',
  IV: 'Tier IV — High-Commitment (Skill Lv 14 · 2 Gems)',
  V: 'Tier V — Apex Capstone (Skill Lv 18 · 3 Gems · Max 2 Total)',
};

/**
 * Props for `SatchelFeatsTab`, the interactive 104-Node + 1 Bespoke Override Feat Navigator & Stance Selector.
 * Supports the React overlay HUD and mutates `state: OrionState` when funding skills, socketing feats, or switching stances.
 */
export interface SatchelFeatsTabProps {
  state: OrionState;
  isCheatMode?: boolean;
  initialFocusFeatId?: string | null;
  onClearFocusFeatId?: () => void;
  setToast?: (msg: string) => void;
}

type FeatListFilterMode =
  | 'all'
  | 'tree_0'
  | 'trees_1_5'
  | 'martial_techniques'
  | 'martial_codices'
  | 'socketed'
  | 'available';

interface CatalogGroupMeta {
  id: FeatCatalogGroupId;
  title: string;
  subtitle: string;
  accentColor: string;
  borderClass: string;
  headerBgClass: string;
}

const CATALOG_GROUPS: CatalogGroupMeta[] = [
  {
    id: 'tree_0',
    title: 'Tree 0: Mobility & Thrusters (MOBILITY KIT [B])',
    subtitle:
      'Built-in Spell-Focus socket governing Dash i-frames, Blink, Toggleable Stances (Artillery Assist / Shock Dampening), and [B] + [X]/[Y] Overlaps.',
    accentColor: '#4ade80',
    borderClass: 'border-emerald-500/45',
    headerBgClass: 'bg-[#091e26] hover:bg-[#0d2933]',
  },
  {
    id: 'tree_1',
    title: 'Tree 1: Frame Load & Handling',
    subtitle:
      'Spine-Only Sub-Node Tree (12 Nodes): Frame Spine 1.0 → 4.0 (+12 to +36 WT Capacity) + Sub-Nodes 1.1..4.2 (Armor & Weapon Clearance dependent only on their Frame Spine node).',
    accentColor: '#38bdf8',
    borderClass: 'border-sky-500/35',
    headerBgClass: 'bg-[#0b1626] hover:bg-[#102036]',
  },
  {
    id: 'tree_2',
    title: 'Tree 2: Barrier & Structure',
    subtitle:
      'Anchor 2.0 Stabilizer Pulse → Branch A (2.A1..2.A4 Barrier & Aegis Ward) & Branch B (2.B1..2.B4 Hull Plating & Attrition) → Dual Tier V Capstones.',
    accentColor: '#60a5fa',
    borderClass: 'border-blue-500/35',
    headerBgClass: 'bg-[#0b1528] hover:bg-[#11203a]',
  },
  {
    id: 'tree_3',
    title: 'Tree 3: Reactor & Flux',
    subtitle:
      'Anchor 3.0 Radiant Overflow → Branch A (3.A1..3.A4 Thermal & Overheat Mastery) & Branch B (3.B1..3.B4 Flux Pool & Spell Efficiency) → Dual Tier V Capstones.',
    accentColor: '#c084fc',
    borderClass: 'border-purple-500/35',
    headerBgClass: 'bg-[#140e26] hover:bg-[#1c1436]',
  },
  {
    id: 'tree_4',
    title: 'Tree 4: Optics, Stealth & Targeting',
    subtitle:
      'Anchor 4.0 Surgical Precision → Branch A (4.A1..4.A4 Telemetry, Lock-On & Weak-Point Crit) & Branch B (4.B1..4.B4 Veil Concealment & Ambush) → Dual Tier V Capstones.',
    accentColor: '#2dd4bf',
    borderClass: 'border-teal-500/35',
    headerBgClass: 'bg-[#091c22] hover:bg-[#0e2830]',
  },
  {
    id: 'tree_5',
    title: 'Tree 5: Fire-Control & Ordnance',
    subtitle:
      'Anchor 5.0 Anchored Focus → Branch A (5.A1..5.A4 Ballistics, Rapid-Fire & Point-Defense) & Branch B (5.B1..5.B4 Ordnance, Salvo & Demolition) → Dual Tier V Capstones.',
    accentColor: '#fb923c',
    borderClass: 'border-orange-500/35',
    headerBgClass: 'bg-[#1f120b] hover:bg-[#2b1910]',
  },
  {
    id: 'martial_techniques',
    title: 'Bucket A: Cross-Weapon Martial Techniques (M-01..M-15)',
    subtitle:
      'Stackable combat mechanics & Action 4 [Y] defensive unlocks. Multiple Bucket A techniques can be active simultaneously; Dormant when gear is unequipped (Rule P-09).',
    accentColor: '#38bdf8',
    borderClass: 'border-cyan-500/40',
    headerBgClass: 'bg-[#091929] hover:bg-[#0e243b]',
  },
  {
    id: 'martial_codices',
    title: 'Bucket B: Specialist Martial Codices (S-01..S-18 + S-19 Bespoke)',
    subtitle:
      'Full moveset-override doctrines (Actions 1–5). Rule P-12: Max 1 Socketed Bucket B Codex at a time. S-19 Balmung Over-Drive Codex is an intrinsic 0-slot Legendary override.',
    accentColor: '#fde047',
    borderClass: 'border-amber-500/45',
    headerBgClass: 'bg-[#1f1708] hover:bg-[#2b200b]',
  },
];

/**
 * Renders the Master Feats & Martial Codices v2.0 Navigator (`[SHIFT]` -> `FEATS`):
 * Organized by Shared System Trees (`Trees 0–5`), Cross-Weapon Martial Techniques (`Bucket A: M-01..M-15`),
 * and Specialist Martial Codices (`Bucket B: S-01..S-19`).
 */
export const SatchelFeatsTab: React.FC<SatchelFeatsTabProps> = ({
  state,
  isCheatMode: propCheatMode,
  initialFocusFeatId,
  onClearFocusFeatId,
  setToast,
}) => {
  const devMode = getOrionGraphicsSettings().devModeEnabled;
  const [, setTick] = useState(0);
  const [selectedFeatId, setSelectedFeatId] = useState<string>(() => {
    if (initialFocusFeatId) {
      const norm = normalizeCanonicalFeatId(initialFocusFeatId);
      if (FRAME_FEAT_CATALOG.some((f) => f.id === norm)) {
        return norm;
      }
    }
    const firstEquipped = state.equippedFeats?.[0]
      ? normalizeCanonicalFeatId(state.equippedFeats[0])
      : 'dynamic_engagement';
    return FRAME_FEAT_CATALOG.some((f) => f.id === firstEquipped)
      ? firstEquipped
      : 'dynamic_engagement';
  });

  const [listFilter, setListFilter] = useState<FeatListFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [stanceDisciplineFilter, setStanceDisciplineFilter] = useState<'ALL' | PilotSkillId>(
    'ALL'
  );
  const [showSkillsDrawer, setShowSkillsDrawer] = useState<boolean>(false);
  const [showBlueprintModal, setShowBlueprintModal] = useState<boolean>(false);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(
    Boolean(initialFocusFeatId)
  );

  const [expandedGroups, setExpandedGroups] = useState<
    Record<FeatCatalogGroupId, boolean>
  >({
    tree_0: true,
    tree_1: true,
    tree_2: false,
    tree_3: false,
    tree_4: false,
    tree_5: false,
    martial_techniques: true,
    martial_codices: true,
  });

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const forceRefresh = () => {
    notifyOrionStateChange();
    setTick((t) => t + 1);
  };

  const notifyToast = (msg: string) => {
    state.toastText = msg;
    state.toastTimer = 2.6;
    if (setToast) setToast(msg);
  };

  const sayCtx = useMemo(
    () => ({
      say: (msg: string) => {
        state.toastText = msg;
        state.toastTimer = 2.6;
        if (setToast) setToast(msg);
      },
    }),
    [setToast, state]
  );

  const progressionUnlocked = isStandardProgressionUnlocked(state);
  const isCheatMode =
    propCheatMode !== undefined
      ? propCheatMode
      : devMode &&
        (state.room === '-4,0' || Boolean(state.bypassProgressionGates));
  const skillsMap = normalizePilotSkills(state.pilotSkills);
  const normalizedEquippedFeats = useMemo(
    () => (state.equippedFeats || []).map((id) => normalizeCanonicalFeatId(id)),
    [state.equippedFeats]
  );
  const maxFeatsForLevel = getMaxSocketedFeatsForLevel(
    state.level,
    Boolean(state.bypassProgressionGates)
  );
  const isLevelCapReached = normalizedEquippedFeats.length >= maxFeatsForLevel;
  const tierVUsed = getEquippedFeatCountByTier(state, 'V');
  const tierVCap = FEAT_TIER_MAX_SLOTS.V;

  const effectiveLoad = computeEffectiveLoadCapacity(
    state.traitLine,
    normalizedEquippedFeats,
    state
  );
  const featMods = computeInterfaceFeatModifiers(normalizedEquippedFeats, state);
  const effectiveLightTiles = computeEffectivePlayerLightTiles(state);
  const metaClassEval = useMemo(
    () => evaluateEmergentMetaClass(state),
    [state, normalizedEquippedFeats, state.equipmentSlots]
  );

  // Evaluate eligible & active Specialist Stances for the Stance Selector
  const eligibleStances = useMemo(
    () => getEligibleSpecialistStances(state),
    [state, normalizedEquippedFeats, state.equipmentSlots]
  );
  const eligibleStanceFeatIds = useMemo(
    () => new Set(eligibleStances.map((s) => s.featId)),
    [eligibleStances]
  );
  const socketedUnmetStances = useMemo(
    () =>
      SPECIALIST_STANCE_LIST.filter(
        (st) =>
          normalizedEquippedFeats.includes(st.featId) &&
          !eligibleStanceFeatIds.has(st.featId)
      ),
    [normalizedEquippedFeats, eligibleStanceFeatIds]
  );
  const catalogUnsocketedStances = useMemo(
    () =>
      SPECIALIST_STANCE_LIST.filter(
        (st) => !normalizedEquippedFeats.includes(st.featId)
      ),
    [normalizedEquippedFeats]
  );
  const sortStanceByTier = (
    a: (typeof SPECIALIST_STANCE_LIST)[number],
    b: (typeof SPECIALIST_STANCE_LIST)[number]
  ) => {
    const featA = FRAME_FEAT_CATALOG.find((f) => f.id === a.featId);
    const featB = FRAME_FEAT_CATALOG.find((f) => f.id === b.featId);
    const rankA = featA ? FEAT_TIER_SORT_RANK[featA.tier] : 99;
    const rankB = featB ? FEAT_TIER_SORT_RANK[featB.tier] : 99;
    if (rankA !== rankB) return rankA - rankB;
    return (featA?.nodeCode || a.featId).localeCompare(featB?.nodeCode || b.featId, undefined, {
      numeric: true,
    });
  };

  const filteredReadyStances = useMemo(
    () =>
      eligibleStances
        .filter(
          (st) =>
            stanceDisciplineFilter === 'ALL' ||
            st.skillId === stanceDisciplineFilter
        )
        .slice()
        .sort(sortStanceByTier),
    [eligibleStances, stanceDisciplineFilter]
  );
  const filteredSocketedUnmetStances = useMemo(
    () =>
      socketedUnmetStances
        .filter(
          (st) =>
            stanceDisciplineFilter === 'ALL' ||
            st.skillId === stanceDisciplineFilter
        )
        .slice()
        .sort(sortStanceByTier),
    [socketedUnmetStances, stanceDisciplineFilter]
  );
  const filteredCatalogUnsocketedStances = useMemo(
    () =>
      catalogUnsocketedStances
        .filter(
          (st) =>
            stanceDisciplineFilter === 'ALL' ||
            st.skillId === stanceDisciplineFilter
        )
        .slice()
        .sort(sortStanceByTier),
    [catalogUnsocketedStances, stanceDisciplineFilter]
  );
  const activeStanceEval = useMemo(
    () => evaluateActiveSpecialistStance(state),
    [state, normalizedEquippedFeats, state.equipmentSlots]
  );
  const activeStanceDropdownValue =
    activeStanceEval.active && activeStanceEval.stance
      ? activeStanceEval.stance.featId
      : 'base';

  // Enrich all nodes with socket, prerequisite, dormancy (Rule P-09), and filter state
  const enrichedNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FEAT_CONSTELLATION_NODES.map((node) => {
      const isBespokeActive =
        Boolean(node.feat.isBespokeOverride) &&
        activeStanceEval.active &&
        activeStanceEval.stance?.featId === node.feat.id;
      const isEquipped =
        normalizedEquippedFeats.includes(node.feat.id) || isBespokeActive;
      const chainEval = evaluateFeatChainPrerequisite(state, node.feat);
      const isAvailable = isFeatNodeAvailable(state, node.feat);
      const hwCheck = doesPilotMeetFeatEquipmentRequirement(state, node.feat);
      const isDormant = isEquipped && !hwCheck.met && !node.feat.isBespokeOverride;
      const hasAllGems = node.feat.gemSockets.every(
        (req) => getInventoryGemCount(state, req.gemId) >= req.count
      );
      const isTierVFull =
        !isEquipped && node.tier === 'V' && tierVUsed >= tierVCap;

      // Rule P-12: If socketing a Bucket B Martial Codex while another Bucket B Codex is socketed, it replaces 1:1
      const hasAnotherSocketedStance =
        Boolean(node.feat.isSpecialistStance && !node.feat.isBespokeOverride) &&
        normalizedEquippedFeats.some((eqId) => {
          const eqFeat = FRAME_FEAT_CATALOG.find((f) => f.id === eqId);
          return Boolean(
            eqFeat?.isSpecialistStance &&
              !eqFeat.isBespokeOverride &&
              eqFeat.id !== node.feat.id
          );
        });
      const isCapBlocked =
        !isEquipped &&
        ((isLevelCapReached && !hasAnotherSocketedStance) || isTierVFull);
      const canSocketNow =
        !isEquipped &&
        !node.feat.isBespokeOverride &&
        progressionUnlocked &&
        isAvailable &&
        chainEval.met &&
        hasAllGems &&
        !isCapBlocked;

      const group: FeatCatalogGroupId =
        node.feat.catalogGroup ||
        (node.feat.isSpecialistStance
          ? 'martial_codices'
          : node.feat.isMobilityFeat
            ? 'tree_0'
            : 'martial_techniques');

      let matchesMode = true;
      if (listFilter === 'tree_0') {
        matchesMode = group === 'tree_0';
      } else if (listFilter === 'trees_1_5') {
        matchesMode =
          group === 'tree_1' ||
          group === 'tree_2' ||
          group === 'tree_3' ||
          group === 'tree_4' ||
          group === 'tree_5';
      } else if (listFilter === 'martial_techniques') {
        matchesMode = group === 'martial_techniques';
      } else if (listFilter === 'martial_codices') {
        matchesMode = group === 'martial_codices';
      } else if (listFilter === 'socketed') {
        matchesMode = isEquipped;
      } else if (listFilter === 'available') {
        matchesMode = canSocketNow || isEquipped;
      }

      let matchesSearch = true;
      if (q.length > 0) {
        const hay = [
          node.feat.nodeCode || '',
          node.feat.name,
          node.feat.id,
          node.feat.branchLabel || '',
          node.feat.prerequisiteLabel || '',
          node.feat.gainDescription,
          node.feat.costDescription,
          node.handlingSummary,
          node.skillId,
          node.umbrella,
          ...node.targetEquipmentClasses,
        ]
          .join(' ')
          .toLowerCase();
        matchesSearch = hay.includes(q);
      }

      return {
        ...node,
        catalogGroup: group,
        isEquipped,
        isDormant,
        chainEval,
        isAvailable,
        hwCheck,
        hasAllGems,
        isTierVFull,
        isCapBlocked,
        canSocketNow,
        isVisible: matchesMode && matchesSearch,
      };
    }).sort((a, b) => {
      const tierDiff = FEAT_TIER_SORT_RANK[a.tier] - FEAT_TIER_SORT_RANK[b.tier];
      if (tierDiff !== 0) return tierDiff;
      const codeA = a.feat.nodeCode || a.feat.id;
      const codeB = b.feat.nodeCode || b.feat.id;
      return codeA.localeCompare(codeB, undefined, { numeric: true });
    });
  }, [
    state,
    normalizedEquippedFeats,
    state.pilotSkills,
    state.level,
    state.inventorySlots,
    progressionUnlocked,
    listFilter,
    searchQuery,
    isLevelCapReached,
    tierVUsed,
    tierVCap,
    activeStanceEval,
  ]);

  const nodeById = useMemo(() => {
    const map = new Map<string, (typeof enrichedNodes)[number]>();
    for (const n of enrichedNodes) {
      map.set(n.feat.id, n);
    }
    return map;
  }, [enrichedNodes]);

  const selectedNode = nodeById.get(selectedFeatId) || enrichedNodes[0];

  // Auto-expand and open inspector when navigating from Loadout / Status
  useEffect(() => {
    if (!initialFocusFeatId) return;
    const normId = normalizeCanonicalFeatId(initialFocusFeatId);
    const targetNode = nodeById.get(normId);
    if (!targetNode) return;
    setSelectedFeatId(targetNode.feat.id);
    setIsInspectorOpen(true);
    setExpandedGroups((prev) => ({
      ...prev,
      [targetNode.catalogGroup]: true,
    }));
    const scrollTimerId = window.setTimeout(() => {
      rowRefs.current[targetNode.feat.id]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 60);
    if (onClearFocusFeatId) onClearFocusFeatId();
    return () => {
      window.clearTimeout(scrollTimerId);
    };
  }, [initialFocusFeatId, nodeById, onClearFocusFeatId]);

  const dependentDownstreamNodes = useMemo(
    () => findDependentDownstreamChainFeats(state, selectedNode.feat),
    [state, normalizedEquippedFeats, selectedNode.feat]
  );

  const visibleNodes = useMemo(() => {
    const list = enrichedNodes.filter((n) => n.isVisible);
    return list.length > 0 ? list : enrichedNodes;
  }, [enrichedNodes]);

  const handleCycleNode = (delta: number) => {
    soundSystem.playMenuBeep();
    const curIdx = visibleNodes.findIndex(
      (n) => n.feat.id === selectedNode.feat.id
    );
    const nextIdx =
      curIdx < 0
        ? 0
        : (curIdx + delta + visibleNodes.length) % visibleNodes.length;
    const nextNode = visibleNodes[nextIdx];
    if (nextNode) {
      setSelectedFeatId(nextNode.feat.id);
      setExpandedGroups((prev) => ({
        ...prev,
        [nextNode.catalogGroup]: true,
      }));
    }
  };

  const handleExpandOrCollapseAll = (expand: boolean) => {
    soundSystem.playSelect();
    setExpandedGroups({
      tree_0: expand,
      tree_1: expand,
      tree_2: expand,
      tree_3: expand,
      tree_4: expand,
      tree_5: expand,
      martial_techniques: expand,
      martial_codices: expand,
    });
  };

  const handleAdjustCheatLevel = (delta: number) => {
    const nextLevel = Math.max(1, Math.min(20, (state.level || 1) + delta));
    state.level = nextLevel;
    syncStateGates(state);
    soundSystem.playSelect();
    notifyToast(
      `CHEAT: PILOT LEVEL SET TO CLVL ${nextLevel} (RULE P-01 FEAT CAP: ${nextLevel})`
    );
    forceRefresh();
  };

  const handleAdjustCheatSkillLevel = (skillId: PilotSkillId, delta: number) => {
    state.pilotSkills = normalizePilotSkills(state.pilotSkills);
    const current = state.pilotSkills[skillId]?.level || 1;
    const next = Math.max(1, Math.min(20, current + delta));
    state.pilotSkills[skillId].level = next;
    syncPostTutorialFrameLevel(state);
    syncStateGates(state);
    soundSystem.playSelect();
    notifyToast(`CHEAT: ${skillId.toUpperCase()} SET TO LV ${next}`);
    forceRefresh();
  };

  const handleFundSkillWithGem = (skillId: PilotSkillId, gemId: GemId) => {
    const ok = fundPilotSkillWithGem(state, skillId, gemId, sayCtx);
    if (ok) {
      syncStateGates(state);
      soundSystem.playPowerup();
      forceRefresh();
    } else {
      soundSystem.playMenuBeep();
    }
  };

  const handleToggleFeatSocket = (featId: string) => {
    const ok = toggleFeatNodeGemSocket(state, featId, sayCtx);
    if (ok) {
      syncStateGates(state);
      soundSystem.playSelect();
      forceRefresh();
    } else {
      soundSystem.playMenuBeep();
    }
  };

  const handleSelectStanceFromDropdown = (val: string) => {
    if (val === 'base') {
      setActiveSpecialistStance(state, 'base', sayCtx);
      soundSystem.playPowerup();
      forceRefresh();
      return;
    }

    const stanceDef = SPECIALIST_STANCE_BY_FEAT_ID[val];
    if (!stanceDef) return;

    if (stanceDef.featId === BALMUNG_OVERDRIVE_CODEX_STANCE.featId) {
      soundSystem.playSelect();
      setSelectedFeatId(stanceDef.featId);
      setIsInspectorOpen(true);
      notifyToast(
        'S-19 BALMUNG OVER-DRIVE CODEX ACTIVATES AUTOMATICALLY WHEN PNSY BALMUNG GREATSWORD IS EQUIPPED'
      );
      forceRefresh();
      return;
    }

    const isAlreadySocketed = normalizedEquippedFeats.includes(stanceDef.featId);
    if (!isAlreadySocketed) {
      if (isCheatMode) {
        // Rule P-12: Replace any existing socketed Bucket B stance in cheat mode
        const filtered = (state.equippedFeats || []).filter((id) => {
          const norm = normalizeCanonicalFeatId(id);
          const f = FRAME_FEAT_CATALOG.find((x) => x.id === norm);
          return !f?.isSpecialistStance;
        });
        state.equippedFeats = [...filtered, stanceDef.featId];
        if (state.equipmentSlots) {
          state.equipmentSlots.selectedSpecialistStanceId = stanceDef.featId;
        }
        syncStateGates(state);
      } else {
        soundSystem.playSelect();
        setSelectedFeatId(stanceDef.featId);
        setIsInspectorOpen(true);
        notifyToast(
          `INSPECTING ${stanceDef.stanceName.toUpperCase()} — SOCKET FEAT & EQUIP ${stanceDef.requiredEquipmentLabel.toUpperCase()} TO ACTIVATE`
        );
        forceRefresh();
        return;
      }
    }

    const gearCheck = doesLoadoutMatchSpecialistStance(state, stanceDef);
    if (!gearCheck.matched) {
      soundSystem.playMenuBeep();
      setSelectedFeatId(stanceDef.featId);
      setIsInspectorOpen(true);
      notifyToast(
        `${stanceDef.stanceName.toUpperCase()} DORMANT [RULE P-09] — REQUIRES: ${stanceDef.requiredEquipmentLabel.toUpperCase()}`
      );
      forceRefresh();
      return;
    }

    setActiveSpecialistStance(state, stanceDef.featId, sayCtx);
    setSelectedFeatId(stanceDef.featId);
    soundSystem.playPowerup();
    forceRefresh();
  };

  const selectedSkillDef = PILOT_SKILL_DEFINITIONS.find(
    (s) => s.id === selectedNode.feat.requiredSkillId
  );
  const selectedSkillLevel =
    skillsMap[selectedNode.feat.requiredSkillId]?.level || 1;
  const selectedTierUsed = getEquippedFeatCountByTier(state, selectedNode.tier);

  const isFilteringActive =
    listFilter !== 'all' || searchQuery.trim().length > 0;

  // Compact 1-Line Feat Row (Node Code + Name + Prerequisite/Equipment Status + Direct Socket CTA)
  const renderFeatRow = (
    node: (typeof enrichedNodes)[number],
    contextTag?: string
  ) => {
    const isSelected = selectedNode.feat.id === node.feat.id;
    const stanceDef = SPECIALIST_STANCE_BY_FEAT_ID[node.feat.id];
    const isThisStanceActive =
      Boolean(stanceDef) &&
      activeStanceEval.active &&
      activeStanceEval.stance?.featId === node.feat.id;

    let statusText = 'Locked';
    let statusClass = 'bg-[#0f172a] text-[#64748b] border-[#1e293b]';

    if (node.feat.isBespokeOverride) {
      statusText = isThisStanceActive ? 'Intrinsic Active' : 'Need Balmung';
      statusClass = isThisStanceActive
        ? 'bg-amber-950/80 text-amber-200 border-amber-400/80'
        : 'bg-[#1e1b18] text-amber-300/70 border-amber-500/40';
    } else if (node.isEquipped) {
      if (node.isDormant) {
        statusText = 'Dormant [P-09]';
        statusClass = 'bg-amber-950/70 text-amber-300 border-amber-500/60';
      } else if (isThisStanceActive) {
        statusText = 'Active Codex';
        statusClass = 'bg-amber-950/70 text-amber-200 border-amber-400/70';
      } else {
        statusText = 'Active ✓';
        statusClass = 'bg-emerald-950/70 text-emerald-300 border-emerald-500/60';
      }
    } else if (node.canSocketNow) {
      statusText = 'Socket';
      statusClass =
        'bg-cyan-950/60 text-cyan-200 border-cyan-400/60 hover:bg-cyan-900/70';
    } else if (!node.chainEval.met) {
      statusText = node.feat.prerequisiteLabel
        ? `Need ${node.feat.prerequisiteLabel}`
        : 'Pre-req Locked';
    } else if (!node.isAvailable) {
      statusText = `${node.skillId} Lv ${node.feat.requiredSkillLevel}`;
    } else if (!node.hasAllGems) {
      statusText = 'No Gem';
    } else if (node.isTierVFull) {
      statusText = 'T-V Cap';
    } else if (node.isCapBlocked) {
      statusText = 'Cap Full';
    }

    return (
      <div
        key={`${contextTag || 'row'}-${node.feat.id}`}
        ref={(el) => {
          if (!contextTag || !rowRefs.current[node.feat.id]) {
            rowRefs.current[node.feat.id] = el;
          }
        }}
        onClick={() => {
          soundSystem.playSelect();
          setSelectedFeatId(node.feat.id);
          setIsInspectorOpen(true);
        }}
        className={`px-2.5 py-1.5 rounded-xs border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
          isSelected && isInspectorOpen
            ? 'bg-[#172554] border-[#fde047] text-[#f8fafc]'
            : node.isEquipped
              ? node.isDormant
                ? 'bg-[#231a08]/70 border-amber-500/45 text-[#fde68a] hover:bg-[#2e220a]'
                : 'bg-[#062419]/65 border-emerald-500/40 text-[#e2e8f0] hover:bg-[#062e20]'
              : node.canSocketNow
                ? 'bg-[#081c29]/65 border-cyan-500/35 text-[#e2e8f0] hover:bg-[#0c2738]'
                : 'bg-[#05080f] border-[#1e293b]/80 text-[#94a3b8] hover:bg-[#0b111e] hover:text-[#cbd5e1]'
        }`}
      >
        {/* Left: Node Code + Primary Name + Unboxed Metadata Summary */}
        <div className="min-w-0 flex-1 flex items-center gap-2">
          {node.feat.nodeCode && (
            <span className="text-[9px] font-mono font-bold text-[#38bdf8] shrink-0">
              [{node.feat.nodeCode}]
            </span>
          )}
          <span
            className="text-[10px] font-bold truncate shrink-0"
            style={{
              color: node.isEquipped
                ? node.isDormant
                  ? '#fcd34d'
                  : '#86efac'
                : '#f8fafc',
            }}
          >
            {node.feat.name}
          </span>
          <span className="text-[9px] text-[#94a3b8] truncate">
            Tier {node.tier} · {node.skillId}
            {node.feat.branchLabel ? ` · ${node.feat.branchLabel}` : ''}
            {node.feat.prerequisiteLabel && node.feat.prerequisiteLabel !== 'None'
              ? ` · Pre-req: ${node.feat.prerequisiteLabel}`
              : ''}
            {node.feat.isSpecialistStance
              ? ` · Codex (${node.hwCheck.met ? 'Gear Met' : 'Dormant: Gear Unmet'})`
              : !node.hwCheck.met
                ? ` · Dormant (Need: ${node.feat.requiredEquipment})`
                : ''}
            {node.feat.overlapPermissions &&
            node.feat.overlapPermissions.length > 0
              ? ` · [B] Overlap: ${node.feat.overlapPermissions.join('/').toUpperCase()}`
              : ''}
            {' · '}
            <span className="text-[#cbd5e1]">
              {stanceDef
                ? `${stanceDef.requiredEquipmentLabel} — ${node.feat.gainDescription}`
                : node.feat.gainDescription}
            </span>
          </span>
        </div>

        {/* Right: Quiet Gem Cost + Quick Socket / Inspect Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {node.feat.gemSockets.length > 0 ? (
            <div className="flex items-center gap-1 text-[9px] text-[#cbd5e1] tabular-nums">
              {node.feat.gemSockets.map((req, gIdx) => {
                const gDef = GEMSTONE_REGISTRY[req.gemId];
                return (
                  <span
                    key={`${node.feat.id}-g-${gIdx}`}
                    title={`${req.count}× ${gDef?.name || req.gemId}`}
                    className="inline-flex items-center gap-0.5"
                  >
                    {gDef?.iconBase64 && (
                      <SpriteCanvasIcon
                        base64={gDef.iconBase64}
                        sizeClass="w-2.5 h-2.5"
                      />
                    )}
                    {req.count}
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-[9px] font-mono text-amber-300/80">
              0 Slots
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedFeatId(node.feat.id);
              if (
                !node.feat.isBespokeOverride &&
                (node.isEquipped || node.canSocketNow)
              ) {
                handleToggleFeatSocket(node.feat.id);
              } else {
                setIsInspectorOpen(true);
                soundSystem.playSelect();
              }
            }}
            className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border tabular-nums cursor-pointer whitespace-nowrap ${statusClass}`}
          >
            {statusText}
          </button>
        </div>
      </div>
    );
  };

  const allGroupsExpanded = Object.values(expandedGroups).every(Boolean);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden text-[10px] relative">
      {/* Structured 2-Row Toolbar: Row 1 (Catalog Group Filters + Search + View Controls) & Row 2 (Active Martial Codex Selector) */}
      <div className="shrink-0 bg-[#080d16] border border-[#1e293b] rounded-xs px-2 py-1.5 space-y-1.5">
        {/* Toolbar Row 1: Filter Buttons + Search Input + Discipline Levels & Expand/Collapse */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'all', label: `All (${enrichedNodes.length})` },
                {
                  id: 'tree_0',
                  label: `Tree 0: Mobility [B] (${enrichedNodes.filter((n) => n.catalogGroup === 'tree_0').length})`,
                },
                {
                  id: 'trees_1_5',
                  label: `Trees 1–5: Systems (${enrichedNodes.filter((n) => ['tree_1', 'tree_2', 'tree_3', 'tree_4', 'tree_5'].includes(n.catalogGroup)).length})`,
                },
                {
                  id: 'martial_techniques',
                  label: `Martial Tech [M] (${enrichedNodes.filter((n) => n.catalogGroup === 'martial_techniques').length})`,
                },
                {
                  id: 'martial_codices',
                  label: `Martial Codices [S] (${enrichedNodes.filter((n) => n.catalogGroup === 'martial_codices').length})`,
                },
                {
                  id: 'socketed',
                  label: `Socketed (${normalizedEquippedFeats.length}/${maxFeatsForLevel})`,
                },
                { id: 'available', label: 'Ready' },
              ] as Array<{ id: FeatListFilterMode; label: string }>
            ).map((fOpt) => (
              <button
                key={fOpt.id}
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setListFilter(fOpt.id);
                }}
                className={`px-2 py-0.5 rounded-xs text-[9px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  listFilter === fOpt.id
                    ? 'bg-[#38bdf8] text-[#05070a]'
                    : 'bg-[#05080f] text-[#94a3b8] hover:text-[#f8fafc] border border-[#1e293b]'
                }`}
              >
                {fOpt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 w-36 sm:w-44">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search code or feat..."
                className="w-full bg-[#05080f] border border-[#1e293b] focus:border-[#38bdf8] rounded-xs px-2 py-0.5 text-[11px] text-[#f8fafc] placeholder-[#64748b] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-1.5 py-0.5 rounded-xs bg-[#1e293b] text-[#cbd5e1] text-[9px] font-bold cursor-pointer whitespace-nowrap"
                >
                  ×
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setShowSkillsDrawer((v) => !v);
              }}
              className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
                showSkillsDrawer
                  ? 'bg-[#c084fc] text-[#05070a] border-[#e9d5ff]'
                  : 'bg-[#0f172a] text-[#e9d5ff] border-[#c084fc]/50 hover:bg-[#1e293b]'
              }`}
            >
              {showSkillsDrawer ? 'Hide Skills' : 'Skills'}
            </button>

            <button
              type="button"
              onClick={() => handleExpandOrCollapseAll(!allGroupsExpanded)}
              className="px-2 py-0.5 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[9px] font-bold text-[#94a3b8] cursor-pointer whitespace-nowrap"
            >
              {allGroupsExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          </div>
        </div>

        {/* Toolbar Row 2 & 3: Two-Line Martial Codex Doctrine Selector (Rule P-12 Single Active Stance) */}
        <div className="pt-1 border-t border-[#1e293b]/80 space-y-1">
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <label
                htmlFor="feats-tab-stance-discipline"
                className="text-[9px] font-bold text-[#fde047] whitespace-nowrap shrink-0"
              >
                Codex Discipline:
              </label>
              <select
                id="feats-tab-stance-discipline"
                aria-label="Filter Martial Codices by Discipline"
                value={stanceDisciplineFilter}
                onChange={(e) => {
                  soundSystem.playSelect();
                  setStanceDisciplineFilter(
                    e.target.value as 'ALL' | PilotSkillId
                  );
                }}
                className="bg-[#05080f] text-[#cbd5e1] border border-[#334155] rounded-xs px-2 py-0.5 text-[11px] font-bold cursor-pointer focus:outline-none focus:border-[#38bdf8]"
              >
                <option value="ALL">All 6 Disciplines (S-01..S-19)</option>
                <option value="Warrior">Warrior (S-01..S-03 + S-19)</option>
                <option value="Guardian">Guardian (S-04..S-06)</option>
                <option value="Marauder">Marauder (S-07..S-09)</option>
                <option value="Rogue">Rogue (S-10..S-12)</option>
                <option value="Wizard">Wizard (S-13..S-15)</option>
                <option value="Cleric">Cleric (S-16..S-18)</option>
              </select>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectStanceFromDropdown('base')}
                className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer whitespace-nowrap ${
                  activeStanceDropdownValue === 'base'
                    ? 'bg-[#fde047] text-[#05070a] border-[#fde047]'
                    : 'bg-[#05080f] text-[#94a3b8] border-[#334155] hover:text-[#f8fafc]'
                }`}
              >
                Base Moveset
              </button>
              {activeStanceDropdownValue !== 'base' && (
                <button
                  type="button"
                  onClick={() => {
                    soundSystem.playSelect();
                    setSelectedFeatId(activeStanceDropdownValue);
                    setIsInspectorOpen(true);
                  }}
                  className="px-2 py-0.5 rounded-xs bg-[#172554] hover:bg-[#1e3a8a] text-[#7dd3fc] border border-[#38bdf8]/50 text-[9px] font-bold cursor-pointer whitespace-nowrap"
                >
                  Inspect Codex
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <label
              htmlFor="feats-tab-stance-select"
              className="text-[9px] font-bold text-[#94a3b8] whitespace-nowrap shrink-0"
            >
              Active Codex [P-12]:
            </label>
            <select
              id="feats-tab-stance-select"
              aria-label="Select Active Martial Codex Doctrine"
              value={activeStanceDropdownValue}
              onChange={(e) => handleSelectStanceFromDropdown(e.target.value)}
              className="w-full min-w-0 bg-[#05080f] text-[#fde047] border border-[#eab308]/60 rounded-xs px-2 py-0.5 text-[11px] font-bold cursor-pointer focus:outline-none focus:border-[#fde047]"
            >
              <option value="base">
                Base Weapon Moveset (Standard Weapon Skills 1–5)
              </option>
              {activeStanceEval.active &&
                activeStanceEval.stance?.featId ===
                  BALMUNG_OVERDRIVE_CODEX_STANCE.featId && (
                <optgroup label="Priority 1: Intrinsic Legendary Override (0 Feat Slots)">
                  <option value={BALMUNG_OVERDRIVE_CODEX_STANCE.featId}>
                    [S-19] {BALMUNG_OVERDRIVE_CODEX_STANCE.stanceName} · Intrinsic Active
                  </option>
                </optgroup>
              )}
              {filteredReadyStances.length > 0 && (
                <optgroup label="Active & Gear Met (Rule P-09 Active)">
                  {filteredReadyStances.map((stance) => (
                    <option key={stance.featId} value={stance.featId}>
                      {stance.stanceName} · {stance.skillId} ({stance.shortTag})
                    </option>
                  ))}
                </optgroup>
              )}
              {filteredSocketedUnmetStances.length > 0 && (
                <optgroup label="Socketed — Dormant (Rule P-09 Gear Unmet)">
                  {filteredSocketedUnmetStances.map((stance) => (
                    <option key={stance.featId} value={stance.featId}>
                      {stance.stanceName} · {stance.skillId} (Dormant — Need:{' '}
                      {stance.requiredEquipmentLabel})
                    </option>
                  ))}
                </optgroup>
              )}
              {filteredCatalogUnsocketedStances.length > 0 && (
                <optgroup
                  label={
                    isCheatMode
                      ? 'Sandbox Catalog (Select to Auto-Socket via Rule P-12)'
                      : 'Unsocketed Martial Codices (Select to Inspect)'
                  }
                >
                  {filteredCatalogUnsocketedStances.map((stance) => (
                    <option key={stance.featId} value={stance.featId}>
                      {stance.stanceName} · {stance.skillId} (
                      {stance.requiredEquipmentLabel})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Collapsible Pilot Skills & Build Overview Drawer */}
      {showSkillsDrawer && (
        <div className="shrink-0 bg-[#080d16] border border-[#1e293b] rounded-xs p-2 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] text-[#94a3b8] pb-1 border-b border-[#1e293b]">
            <span>
              Emergent Class:{' '}
              <b className="text-[#fde047]">{metaClassEval.title}</b> · Feats:{' '}
              <b className="text-[#38bdf8]">
                {normalizedEquippedFeats.length}/{maxFeatsForLevel}
              </b>{' '}
              · Apex Tier V:{' '}
              <b className="text-[#c084fc]">
                {tierVUsed}/{tierVCap}
              </b>{' '}
              · Load Bracket:{' '}
              <b className="text-[#4ade80] uppercase">{effectiveLoad}</b>
              {devMode ? ` · Light: ${effectiveLightTiles}T` : ''}
            </span>
            <div className="flex items-center gap-1.5">
              {isCheatMode && (
                <span className="inline-flex items-center gap-1 text-amber-300">
                  CLVL {state.level}
                  <button
                    type="button"
                    onClick={() => handleAdjustCheatLevel(-1)}
                    className="px-1 bg-amber-950/60 border border-amber-500/40 rounded-xs cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjustCheatLevel(1)}
                    className="px-1 bg-amber-950/60 border border-amber-500/40 rounded-xs cursor-pointer"
                  >
                    +
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setShowBlueprintModal((v) => !v);
                }}
                className="px-1.5 py-0.5 rounded-xs bg-[#0f172a] border border-[#334155] text-[#cbd5e1] font-bold cursor-pointer whitespace-nowrap"
              >
                {showBlueprintModal ? 'Hide Diagram' : 'Hex Diagram'}
              </button>
            </div>
          </div>

          {!progressionUnlocked && (
            <div className="px-2 py-1 rounded-xs bg-amber-950/50 border border-amber-500/50 text-[9px] text-amber-200 font-bold">
              CHARACTER LEVEL LOCKED AT CLVL 1 — FIND YOUR FIRST CAMPFIRE HEARTH TO UNLOCK FREE LEVELING
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {PILOT_SKILL_DEFINITIONS.map((skill) => {
              const currentLv = skillsMap[skill.id]?.level || 1;
              const armMeta = CONSTELLATION_DISCIPLINE_ARMS.find(
                (a) => a.skillId === skill.id
              );
              return (
                <div
                  key={skill.id}
                  className="p-1.5 rounded-xs bg-[#05080f] border border-[#1e293b] flex items-center justify-between gap-1.5"
                >
                  <div className="min-w-0">
                    <div
                      className="text-[9px] font-bold truncate"
                      style={{ color: armMeta?.color || '#38bdf8' }}
                    >
                      {skill.id} ({armMeta?.umbrella})
                    </div>
                    <div className="text-[9px] text-[#f8fafc] font-mono tabular-nums">
                      Lv {currentLv}/20
                      {isCheatMode && (
                        <span className="ml-1 inline-flex gap-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleAdjustCheatSkillLevel(skill.id, -1)
                            }
                            className="px-1 bg-amber-950/60 border border-amber-500/40 text-amber-200 rounded-xs cursor-pointer"
                          >
                            -
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleAdjustCheatSkillLevel(skill.id, 1)
                            }
                            className="px-1 bg-amber-950/60 border border-amber-500/40 text-amber-200 rounded-xs cursor-pointer"
                          >
                            +
                          </button>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {skill.fundingGems.map((gemId) => {
                      const gDef = GEMSTONE_REGISTRY[gemId];
                      const have = getInventoryGemCount(state, gemId);
                      const canSpend =
                        progressionUnlocked && currentLv < 20 && have > 0;
                      return (
                        <button
                          key={`${skill.id}-fund-${gemId}`}
                          type="button"
                          disabled={!canSpend}
                          onClick={() =>
                            handleFundSkillWithGem(skill.id, gemId)
                          }
                          className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold inline-flex items-center gap-0.5 border ${
                            canSpend
                              ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200 hover:bg-emerald-900/60 cursor-pointer'
                              : 'bg-[#080d16] border-[#1e293b] text-[#475569] cursor-not-allowed'
                          }`}
                        >
                          {gDef?.iconBase64 && (
                            <SpriteCanvasIcon
                              base64={gDef.iconBase64}
                              sizeClass="w-2.5 h-2.5"
                            />
                          )}
                          +1 ({have})
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Catalog Accordion Navigator: Trees 0–5, Bucket A (M-01..M-15), Bucket B (S-01..S-19) */}
      <div className="flex-1 min-h-0 flex flex-col bg-[#05080f] border border-[#1e293b] rounded-xs overflow-hidden">
        {showBlueprintModal ? (
          <div className="flex-1 flex flex-col items-center justify-center p-3 bg-[#05080f] overflow-auto">
            <img
              src={ORION_HEX_BLUEPRINT_BASE64}
              alt="6-Sector Hexagonal Feat Grid Blueprint"
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain rounded border border-[#1e293b] bg-white/95 p-1"
            />
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-2">
            {CATALOG_GROUPS.map((groupMeta) => {
              const groupNodes = enrichedNodes.filter(
                (n) => n.catalogGroup === groupMeta.id
              );
              const visibleGroupNodes = groupNodes.filter((n) => n.isVisible);
              if (isFilteringActive && visibleGroupNodes.length === 0) {
                return null;
              }

              const socketedGroupNodes = groupNodes.filter((n) => n.isEquipped);
              const dormantGroupCount = socketedGroupNodes.filter(
                (n) => n.isDormant
              ).length;
              const readyGroupCount = groupNodes.filter(
                (n) => n.canSocketNow
              ).length;
              const isGroupOpen =
                isFilteringActive || expandedGroups[groupMeta.id];
              const mobilityProfile =
                groupMeta.id === 'tree_0'
                  ? resolveMobilityKitProfile(state)
                  : null;

              const activeGroupList = isFilteringActive
                ? visibleGroupNodes
                : groupNodes;

              const tiersInGroup = FEAT_TIER_ORDER.filter((tierKey) =>
                activeGroupList.some((n) => n.tier === tierKey)
              );

              return (
                <div
                  key={groupMeta.id}
                  className={`rounded-xs border ${groupMeta.borderClass} bg-[#080d16] overflow-hidden`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      soundSystem.playSelect();
                      setExpandedGroups((prev) => ({
                        ...prev,
                        [groupMeta.id]: !prev[groupMeta.id],
                      }));
                    }}
                    className={`w-full px-2.5 py-1.5 flex flex-col gap-0.5 text-left ${groupMeta.headerBgClass} border-b border-[#1e293b] cursor-pointer transition-colors`}
                  >
                    <div className="w-full flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: groupMeta.accentColor }}
                      >
                        {isGroupOpen ? '▾' : '▸'} {groupMeta.title} (
                        {groupNodes.length} Nodes)
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0 text-[9px] font-mono tabular-nums text-[#94a3b8]">
                        <span className="text-emerald-300 font-bold">
                          {socketedGroupNodes.length - dormantGroupCount} Active
                        </span>
                        {dormantGroupCount > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-amber-300 font-bold">
                              {dormantGroupCount} Dormant
                            </span>
                          </>
                        )}
                        <span>·</span>
                        <span className="text-cyan-300">
                          {readyGroupCount} Ready
                        </span>
                        <span>·</span>
                        <span>
                          {visibleGroupNodes.length}/{groupNodes.length}
                        </span>
                      </div>
                    </div>

                    <div className="w-full flex items-center justify-between gap-2 text-[9px] text-[#94a3b8]">
                      <span className="truncate">
                        {mobilityProfile
                          ? `Spell-Focus [B]: ${mobilityProfile.activeModeLabel}`
                          : groupMeta.subtitle}
                      </span>
                      {socketedGroupNodes.length > 0 && (
                        <span className="text-emerald-300/90 truncate max-w-[46%] shrink-0">
                          Socketed:{' '}
                          {socketedGroupNodes
                            .map(
                              (n) =>
                                `${n.feat.nodeCode ? `[${n.feat.nodeCode}] ` : ''}${n.feat.name}${n.isDormant ? ' (Dormant)' : ''}`
                            )
                            .join(' + ')}
                        </span>
                      )}
                    </div>
                  </button>

                  {isGroupOpen && (
                    <div className="p-2 space-y-2">
                      {tiersInGroup.map((tierKey) => {
                        const tierNodes = activeGroupList.filter(
                          (n) => n.tier === tierKey
                        );
                        if (tierNodes.length === 0) return null;
                        const activeTierCount = tierNodes.filter(
                          (n) => n.isEquipped
                        ).length;

                        return (
                          <div
                            key={`${groupMeta.id}-tier-${tierKey}`}
                            className="rounded-xs border border-[#1e293b] bg-[#05080f] p-2 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 text-[9px] px-0.5">
                              <span
                                className="font-bold"
                                style={{ color: groupMeta.accentColor }}
                              >
                                {FEAT_TIER_SECTION_LABELS[tierKey]}
                              </span>
                              <span className="font-mono tabular-nums text-[#94a3b8]">
                                {activeTierCount}/{tierNodes.length} Socketed
                              </span>
                            </div>
                            <div className="space-y-1">
                              {tierNodes.map((tNode) => renderFeatRow(tNode))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pop-Up / Slide-Over Feat Detail Inspector Overlay */}
      {isInspectorOpen && selectedNode && (
        <div className="absolute inset-0 z-30 bg-[#05070a]/95 backdrop-blur-xs flex flex-col p-3 overflow-y-auto space-y-2.5 border border-[#38bdf8]/40 rounded-xs">
          {/* Inspector Top Bar: Back Button + Prev/Next Stepper */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1e293b] shrink-0">
            <button
              type="button"
              onClick={() => {
                soundSystem.playMenuBeep();
                setIsInspectorOpen(false);
              }}
              className="px-2.5 py-1 rounded-xs bg-[#1e293b] hover:bg-[#334155] text-[#f8fafc] text-[10px] font-bold border border-[#475569] cursor-pointer whitespace-nowrap"
            >
              ← Back to Feat Catalog
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCycleNode(-1)}
                className="px-2 py-0.5 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[9px] font-bold text-[#38bdf8] cursor-pointer"
              >
                ◀ Prev
              </button>
              <span className="text-[9px] text-[#94a3b8] tabular-nums">
                #{selectedNode.index + 1}/{enrichedNodes.length}
              </span>
              <button
                type="button"
                onClick={() => handleCycleNode(1)}
                className="px-2 py-0.5 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[9px] font-bold text-[#38bdf8] cursor-pointer"
              >
                Next ▶
              </button>
            </div>
          </div>

          {/* Selected Feat Title & Unboxed Metadata */}
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[12px] font-bold text-[#f8fafc]">
                {selectedNode.feat.nodeCode
                  ? `[${selectedNode.feat.nodeCode}] `
                  : ''}
                {selectedNode.feat.name}
                {devMode ? ` (${selectedNode.feat.id})` : ''}
              </span>
              <span
                className={`text-[9px] font-bold px-2 py-0.5 rounded-xs ${
                  selectedNode.isEquipped
                    ? selectedNode.isDormant
                      ? 'bg-amber-950/70 text-amber-300 border border-amber-500/60'
                      : 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/50'
                    : selectedNode.canSocketNow
                      ? 'bg-cyan-950/60 text-cyan-200 border border-cyan-500/50'
                      : 'bg-[#0f172a] text-[#94a3b8] border border-[#1e293b]'
                }`}
              >
                {selectedNode.feat.isBespokeOverride
                  ? selectedNode.isEquipped
                    ? 'Intrinsic Legendary Override (Active)'
                    : 'Intrinsic Legendary Override (Equip Balmung)'
                  : selectedNode.isEquipped
                    ? selectedNode.isDormant
                      ? 'Socketed · DORMANT (Rule P-09 Gear Unmet)'
                      : 'Socketed & ACTIVE'
                    : selectedNode.canSocketNow
                      ? 'Ready to Socket'
                      : 'Locked / Unsocketed'}
              </span>
            </div>

            <div className="text-[9px] text-[#94a3b8]">
              <span
                style={{ color: selectedNode.armColor }}
                className="font-bold"
              >
                {selectedNode.umbrella} · {selectedNode.skillId}
              </span>
              {' · '}
              <span>
                Tier {selectedNode.tier}
                {selectedNode.tier === 'V'
                  ? ` (${selectedTierUsed}/${FEAT_TIER_MAX_SLOTS.V} Apex)`
                  : ''}
              </span>
              {selectedNode.feat.branchLabel && (
                <>
                  {' · '}
                  <span className="text-[#cbd5e1]">
                    {selectedNode.feat.branchLabel}
                  </span>
                </>
              )}
              {' · '}
              <span
                className={
                  selectedSkillLevel >= selectedNode.feat.requiredSkillLevel
                    ? 'text-emerald-300 font-bold'
                    : 'text-amber-300 font-bold'
                }
              >
                Requires {selectedSkillDef?.name || selectedNode.skillId} Lv{' '}
                {selectedNode.feat.requiredSkillLevel} (Current Lv{' '}
                {selectedSkillLevel})
              </span>
            </div>
          </div>

          {/* Combat Effect & Trade-Off */}
          <div className="p-2.5 rounded-xs bg-[#080d16] border border-[#1e293b] space-y-1">
            <div className="text-[10px] text-emerald-300 leading-snug">
              + {selectedNode.feat.gainDescription}
            </div>
            <div className="text-[10px] text-amber-300/90 leading-snug">
              − {selectedNode.feat.costDescription}
            </div>
            {selectedNode.feat.tradeOffDescription && (
              <div className="text-[9px] text-[#7dd3fc] leading-snug pt-0.5 border-t border-[#1e293b]/80">
                ⚖ Trade-Off / Rule P-09 Note:{' '}
                {selectedNode.feat.tradeOffDescription}
              </div>
            )}
          </div>

          {/* Prerequisite & Equipment Dormancy (Rule P-09) Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="p-2 rounded-xs bg-[#080d16] border border-[#1e293b] space-y-1">
              <div className="flex items-center justify-between gap-1 text-[9px]">
                <span className="font-bold text-[#38bdf8]">
                  Tree / Node Prerequisite (
                  {selectedNode.feat.prerequisiteLabel || 'None'})
                </span>
                <span
                  className={
                    selectedNode.chainEval.met
                      ? 'text-emerald-300 font-bold'
                      : 'text-amber-300 font-bold'
                  }
                >
                  {selectedNode.chainEval.met ? 'Met' : 'Locked'}
                </span>
              </div>
              <div className="text-[9px] text-[#cbd5e1] leading-snug">
                {selectedNode.chainEval.reason}
              </div>
              {selectedNode.chainEval.earlierChainFeats.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {selectedNode.chainEval.earlierChainFeats.map((anc) => {
                    const ancEquipped = normalizedEquippedFeats.includes(
                      anc.id
                    );
                    return (
                      <button
                        key={anc.id}
                        type="button"
                        onClick={() => {
                          soundSystem.playSelect();
                          setSelectedFeatId(anc.id);
                        }}
                        className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer ${
                          ancEquipped
                            ? 'bg-emerald-950/50 border-emerald-400/60 text-emerald-200'
                            : 'bg-[#0f172a] border-[#334155] text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        {ancEquipped ? '✓ ' : ''}
                        {anc.nodeCode ? `[${anc.nodeCode}] ` : ''}
                        {anc.name} (T-{anc.tier})
                      </button>
                    );
                  })}
                </div>
              )}
              {dependentDownstreamNodes.length > 0 && (
                <div className="pt-1 text-[9px] text-amber-300">
                  Required by active downstream feat:{' '}
                  <b>
                    {dependentDownstreamNodes
                      .map(
                        (d) =>
                          `${d.nodeCode ? `[${d.nodeCode}] ` : ''}${d.name} (T-${d.tier})`
                      )
                      .join(', ')}
                  </b>
                </div>
              )}
            </div>

            <div className="p-2 rounded-xs bg-[#080d16] border border-[#1e293b] space-y-1">
              <div className="flex items-center justify-between gap-1 text-[9px]">
                <span className="font-bold text-[#fde047]">
                  Rule P-09 Equipment & Dormancy Check
                </span>
                <span
                  className={
                    selectedNode.hwCheck.met
                      ? 'text-emerald-300 font-bold'
                      : 'text-amber-300 font-bold'
                  }
                >
                  {selectedNode.hwCheck.met
                    ? 'ACTIVE (Gear Met)'
                    : 'DORMANT (Gear Unmet)'}
                </span>
              </div>
              <div className="text-[9px] text-[#e2e8f0] leading-snug">
                {selectedNode.handlingSummary}
              </div>
              <div className="text-[9px] text-[#94a3b8]">
                Required Loadout: {selectedNode.feat.requiredEquipment} ·{' '}
                {selectedNode.hwCheck.reason}
              </div>
            </div>
          </div>

          {/* Gemstone Socket Requirements & Primary Action CTA */}
          <div className="p-2 rounded-xs bg-[#080d16] border border-[#1e293b] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[9px] font-bold text-[#94a3b8]">
                Gem Cost (Refunded on Unsocket):
              </span>
              {selectedNode.feat.gemSockets.length === 0 ? (
                <span className="text-[9px] text-amber-300 font-bold">
                  0 Feat Slots / 0 Gems (Intrinsic Legendary Weapon Override)
                </span>
              ) : (
                selectedNode.feat.gemSockets.map((req, idx) => {
                  const gDef = GEMSTONE_REGISTRY[req.gemId];
                  const have = getInventoryGemCount(state, req.gemId);
                  const enough = selectedNode.isEquipped || have >= req.count;
                  return (
                    <span
                      key={`${selectedNode.feat.id}-sock-${idx}`}
                      className={`inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-xs border tabular-nums ${
                        selectedNode.isEquipped
                          ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                          : enough
                            ? 'border-cyan-500/40 bg-cyan-950/25 text-cyan-200'
                            : 'border-rose-500/40 bg-rose-950/25 text-rose-300'
                      }`}
                    >
                      {gDef?.iconBase64 && (
                        <SpriteCanvasIcon
                          base64={gDef.iconBase64}
                          sizeClass="w-3 h-3 shrink-0"
                        />
                      )}
                      {req.count}× {gDef?.name || req.gemId}
                      {!selectedNode.isEquipped && ` (Have ${have})`}
                    </span>
                  );
                })
              )}
            </div>

            {!selectedNode.feat.isBespokeOverride && (
              <button
                type="button"
                disabled={
                  selectedNode.isEquipped
                    ? !state.bypassProgressionGates &&
                      dependentDownstreamNodes.length > 0
                    : !progressionUnlocked ||
                      !selectedNode.chainEval.met ||
                      !selectedNode.isAvailable ||
                      !selectedNode.hasAllGems ||
                      selectedNode.isCapBlocked
                }
                onClick={() => handleToggleFeatSocket(selectedNode.feat.id)}
                className={`px-3 py-1.5 rounded-xs text-[10px] font-bold transition-colors shrink-0 ${
                  selectedNode.isEquipped
                    ? dependentDownstreamNodes.length > 0 &&
                      !state.bypassProgressionGates
                      ? 'bg-[#1e293b] text-amber-300/80 border border-amber-500/40 cursor-not-allowed'
                      : 'bg-amber-500/20 border border-amber-400/70 text-amber-200 hover:bg-amber-500/30 cursor-pointer'
                    : selectedNode.isCapBlocked
                      ? 'bg-[#1e293b] text-amber-400/70 border border-amber-500/30 cursor-not-allowed'
                      : selectedNode.canSocketNow
                        ? 'bg-emerald-500/25 border border-emerald-400/70 text-emerald-200 hover:bg-emerald-500/35 cursor-pointer'
                        : 'bg-[#1e293b] text-[#64748b] border border-[#334155] cursor-not-allowed'
                }`}
              >
                {selectedNode.isEquipped
                  ? dependentDownstreamNodes.length > 0 &&
                    !state.bypassProgressionGates
                    ? `Locked by ${dependentDownstreamNodes[0].name}`
                    : 'Unsocket Feat (Refund Gems)'
                  : selectedNode.isTierVFull
                    ? `Tier V Apex Full (${tierVUsed}/${tierVCap})`
                    : selectedNode.isCapBlocked
                      ? `Level Cap Reached (${normalizedEquippedFeats.length}/${maxFeatsForLevel})`
                      : !progressionUnlocked
                        ? 'Unlocks at Level 6'
                        : !selectedNode.chainEval.met
                          ? `Requires ${selectedNode.feat.prerequisiteLabel || 'Prerequisite'}`
                          : !selectedNode.isAvailable
                            ? `Requires ${selectedNode.skillId} Lv ${selectedNode.feat.requiredSkillLevel}`
                            : !selectedNode.hasAllGems
                              ? 'Missing Required Gemstones'
                              : selectedNode.feat.isSpecialistStance
                                ? 'Socket Martial Codex (Rule P-12)'
                                : 'Socket Feat Node'}
              </button>
            )}
          </div>

          {/* Active Build Resonance Summary */}
          <div className="pt-1 border-t border-[#1e293b] text-[9px] text-[#94a3b8] flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>
              Active Build Resonance ({normalizedEquippedFeats.length}/
              {maxFeatsForLevel} Feats · {metaClassEval.title}):
            </span>
            <span>
              DMG {(featMods.damageMult * 100).toFixed(0)}% · HEAT{' '}
              {(featMods.heatGenMult * 100).toFixed(0)}% · SHD{' '}
              {featMods.shieldCapDelta >= 0
                ? `+${featMods.shieldCapDelta}`
                : featMods.shieldCapDelta}{' '}
              · ARM{' '}
              {featMods.armorDurabilityDelta >= 0
                ? `+${featMods.armorDurabilityDelta}`
                : featMods.armorDurabilityDelta}{' '}
              · SPD {(featMods.moveSpeedMult * 100).toFixed(0)}% · CD{' '}
              {(featMods.cooldownMult * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
