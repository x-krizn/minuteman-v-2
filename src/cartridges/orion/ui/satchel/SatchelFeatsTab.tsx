/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  BALMUNG_OVERDRIVE_CODEX_STANCE,
  computeEffectiveLoadCapacity,
  computeEffectivePlayerLightTiles,
  computeInterfaceFeatModifiers,
  countSocketedLevelFeats,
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
  getEligibleSpecialistStances,
  getEquippedFeatCountByTier,
  getInventoryGemCount,
  getMaxSocketedFeatsForLevel,
  isFeatNodeAvailable,
  isStandardProgressionUnlocked,
  MARTIAL_DISCIPLINE_PILLARS,
  normalizeCanonicalFeatId,
  normalizePilotSkills,
  resolveMobilityKitProfile,
  setActiveSpecialistStance,
  SPECIALIST_STANCE_BY_FEAT_ID,
  syncPostTutorialFrameLevel,
  toggleFeatNodeGemSocket,
  TWIN_SOUL_CODEX_STANCE,
} from '../../database/progression';
import {
  getOrionGraphicsSettings,
  notifyOrionStateChange,
  saveOrionGame,
  syncStateGates,
} from '../../systems';
import {
  FeatCatalogGroupId,
  GemId,
  OrionState,
  PilotSkillId,
} from '../../types';
import {
  buildFeatPrerequisiteGraph,
  computeFeatLineage,
  EnrichedFeatNode,
  FEAT_CATALOG_GROUPS,
  FEAT_TIER_SORT_RANK,
} from './featGraphModel';
import {
  FeatActiveCodexView,
  FeatInspectorSheet,
  FeatPilotSkillsView,
} from './FeatSubViews';
import { FeatCodicesFlowView, FeatTierTreeView } from './FeatTierTreeView';

/**
 * Props for `SatchelFeatsTab`, the redesigned v2.2.0 Feat Index, Connected Prerequisite Tree,
 * Breadcrumb History Navigator, Pilot Skills, and Active Martial Codex workspace.
 */
export interface SatchelFeatsTabProps {
  state: OrionState;
  isCheatMode?: boolean;
  initialFocusFeatId?: string | null;
  initialView?: 'index' | 'skills' | null;
  onClearFocusFeatId?: () => void;
  onClearInitialView?: () => void;
  setToast?: (msg: string) => void;
}

type FeatWorkspaceView = 'index' | 'skills' | 'codex';
type FeatStatusFilter = 'all' | 'ready' | 'socketed';
type MartialPillarIndex = 1 | 2 | 3 | 4 | 5 | 6;

interface FeatNavSnapshot {
  view: FeatWorkspaceView;
  groupId: FeatCatalogGroupId | null;
  pillar: MartialPillarIndex | null;
  featId: string | null;
}

const SYSTEM_TREE_IDS: FeatCatalogGroupId[] = [
  'tree_1',
  'tree_2',
  'tree_3',
  'tree_4',
  'tree_5',
];

function isSameSnapshot(a: FeatNavSnapshot, b: FeatNavSnapshot): boolean {
  return (
    a.view === b.view &&
    a.groupId === b.groupId &&
    a.pillar === b.pillar &&
    a.featId === b.featId
  );
}

/**
 * Renders the Pilot Satchel Feats Workspace (`[SHIFT]` -> `FEATS`) featuring:
 * - Left Category Rail with dedicated Pilot Skills & Active Codex sub-views
 * - Breadcrumb History bar (`Back`/`Forward` + clickable path segments)
 * - Index-style expandable menus opening into Connected Tier I–V SVG Prerequisite Trees
 * - Hover & selection lineage highlighting with clickable cross-tree prerequisite jumps
 */
export const SatchelFeatsTab: React.FC<SatchelFeatsTabProps> = ({
  state,
  isCheatMode: propCheatMode,
  initialFocusFeatId,
  initialView,
  onClearFocusFeatId,
  onClearInitialView,
  setToast,
}) => {
  const devMode = getOrionGraphicsSettings().devModeEnabled;
  const [, setTick] = useState(0);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);

  // Navigation History Stack (drives Breadcrumbs & Back/Forward)
  const [history, setHistory] = useState<FeatNavSnapshot[]>([
    { view: initialView || 'index', groupId: null, pillar: null, featId: null },
  ]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);

  const currentNav = history[historyIdx] || history[0];

  // Filter, Hover & Expandable Index UI State
  const [statusFilter, setStatusFilter] = useState<FeatStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredFeatId, setHoveredFeatId] = useState<string | null>(null);
  const [isInspectorExpanded, setIsInspectorExpanded] = useState<boolean>(true);
  const [isMobileRailOpen, setIsMobileRailOpen] = useState<boolean>(false);

  // Left Rail Expandable Tree Branches
  const [railSystemsOpen, setRailSystemsOpen] = useState<boolean>(true);
  const [railPillarsOpen, setRailPillarsOpen] = useState<boolean>(true);

  // Index-Style Expandable Accordion State (in Root Feat Index)
  const [expandedGroups, setExpandedGroups] = useState<
    Record<FeatCatalogGroupId, boolean>
  >({
    tree_0: true,
    tree_1: false,
    tree_2: false,
    tree_3: false,
    tree_4: false,
    tree_5: false,
    martial_techniques: true,
    martial_codices: false,
  });

  const [expandedPillars, setExpandedPillars] = useState<
    Record<MartialPillarIndex, boolean>
  >({
    1: true,
    2: false,
    3: false,
    4: false,
    5: false,
    6: false,
  });

  const forceRefresh = useCallback(() => {
    notifyOrionStateChange();
    setTick((t) => t + 1);
  }, []);

  const notifyToast = useCallback(
    (msg: string) => {
      state.toastText = msg;
      state.toastTimer = 2.6;
      setInlineNotice(msg);
      if (setToast) setToast(msg);
    },
    [setToast, state]
  );

  const sayCtx = useMemo(
    () => ({
      say: (msg: string) => {
        state.toastText = msg;
        state.toastTimer = 2.6;
        setInlineNotice(msg);
        if (setToast) setToast(msg);
      },
    }),
    [setToast, state]
  );

  // Navigation Helper (pushes to Breadcrumb History)
  const navigateTo = useCallback((next: FeatNavSnapshot) => {
    setHistory((prev) => {
      const cur = prev[historyIdx];
      if (cur && isSameSnapshot(cur, next)) return prev;
      const sliced = prev.slice(0, historyIdx + 1);
      const updated = [...sliced, next];
      // Cap history stack to 30 entries to stay lightweight
      if (updated.length > 30) {
        const trimmed = updated.slice(updated.length - 30);
        setHistoryIdx(trimmed.length - 1);
        return trimmed;
      }
      setHistoryIdx(updated.length - 1);
      return updated;
    });
    setIsMobileRailOpen(false);
  }, [historyIdx]);

  const canGoBack = historyIdx > 0;
  const canGoForward = historyIdx < history.length - 1;

  const handleHistoryStep = (delta: -1 | 1) => {
    const nextIdx = historyIdx + delta;
    if (nextIdx < 0 || nextIdx >= history.length) return;
    soundSystem.playMenuBeep();
    setHistoryIdx(nextIdx);
  };

  // Progression State Evaluation
  const progressionUnlocked = isStandardProgressionUnlocked(state);
  const isCheatMode =
    propCheatMode !== undefined
      ? propCheatMode
      : devMode &&
        (state.room === '-4,0' || Boolean(state.bypassProgressionGates));
  const skillsMap = normalizePilotSkills(state.pilotSkills, state.traitLine);
  const normalizedEquippedFeats = useMemo(
    () => (state.equippedFeats || []).map((id) => normalizeCanonicalFeatId(id)),
    [state.equippedFeats]
  );
  const socketedLevelFeatCount = useMemo(
    () => countSocketedLevelFeats(normalizedEquippedFeats),
    [normalizedEquippedFeats]
  );
  const maxFeatsForLevel = getMaxSocketedFeatsForLevel(
    state.level,
    Boolean(state.bypassProgressionGates)
  );
  const isLevelCapReached = socketedLevelFeatCount >= maxFeatsForLevel;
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

  const eligibleStances = useMemo(
    () => getEligibleSpecialistStances(state),
    [state, normalizedEquippedFeats, state.equipmentSlots]
  );
  const eligibleStanceFeatIds = useMemo(
    () => new Set(eligibleStances.map((s) => s.featId)),
    [eligibleStances]
  );
  const activeStanceEval = useMemo(
    () => evaluateActiveSpecialistStance(state),
    [state, normalizedEquippedFeats, state.equipmentSlots]
  );
  const activeStanceFeatId =
    activeStanceEval.active && activeStanceEval.stance
      ? activeStanceEval.stance.featId
      : null;

  // Enrich all feat nodes with rule state, dormancy, and visibility
  const enrichedNodes = useMemo<EnrichedFeatNode[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return FEAT_CONSTELLATION_NODES.map((node) => {
      const isBespokeActive =
        Boolean(node.feat.isBespokeOverride) &&
        activeStanceFeatId === node.feat.id;
      const isEquipped =
        normalizedEquippedFeats.includes(node.feat.id) || isBespokeActive;
      const chainEval = evaluateFeatChainPrerequisite(state, node.feat);
      const isAvailable = isFeatNodeAvailable(state, node.feat);
      const hwCheck = doesPilotMeetFeatEquipmentRequirement(state, node.feat);
      const isDormant =
        isEquipped && !hwCheck.met && !node.feat.isBespokeOverride;
      const hasAllGems = node.feat.gemSockets.every(
        (req) => getInventoryGemCount(state, req.gemId) >= req.count
      );
      const isTierVFull =
        !isEquipped && node.tier === 'V' && tierVUsed >= tierVCap;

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
        (node.feat.isSpecialistStance || node.feat.isGrandmasterCodex
          ? 'martial_codices'
          : node.feat.isMobilityFeat
            ? 'tree_0'
            : 'martial_techniques');

      let matchesStatus = true;
      if (statusFilter === 'socketed') {
        matchesStatus = isEquipped;
      } else if (statusFilter === 'ready') {
        matchesStatus = canSocketNow || isEquipped;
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
        isVisible: matchesStatus && matchesSearch,
      };
    }).sort((a, b) => {
      const tierDiff = FEAT_TIER_SORT_RANK[a.tier] - FEAT_TIER_SORT_RANK[b.tier];
      if (tierDiff !== 0) return tierDiff;
      return (a.feat.nodeCode || a.feat.id).localeCompare(
        b.feat.nodeCode || b.feat.id,
        undefined,
        { numeric: true }
      );
    });
  }, [
    state,
    normalizedEquippedFeats,
    state.pilotSkills,
    state.level,
    state.inventorySlots,
    progressionUnlocked,
    statusFilter,
    searchQuery,
    isLevelCapReached,
    tierVUsed,
    tierVCap,
    activeStanceFeatId,
  ]);

  const nodeById = useMemo(() => {
    const map = new Map<string, EnrichedFeatNode>();
    for (const n of enrichedNodes) {
      map.set(n.feat.id, n);
    }
    return map;
  }, [enrichedNodes]);

  const graph = useMemo(
    () => buildFeatPrerequisiteGraph(enrichedNodes),
    [enrichedNodes]
  );

  const selectedNode = currentNav.featId
    ? nodeById.get(currentNav.featId) || null
    : null;

  // Hover takes precedence for instant lineage tracing; falls back to selected node
  const lineageFocusId = hoveredFeatId || currentNav.featId;
  const lineage = useMemo(
    () => computeFeatLineage(graph, lineageFocusId),
    [graph, lineageFocusId]
  );

  const dependentDownstreamNodes = useMemo(
    () =>
      selectedNode
        ? findDependentDownstreamChainFeats(state, selectedNode.feat)
        : [],
    [state, normalizedEquippedFeats, selectedNode]
  );

  const scrollJumpTimerRef = useRef<number | null>(null);

  // Jump directly to any feat inside its canonical tree/pillar & log in Breadcrumb History
  const jumpToFeatInTree = useCallback(
    (featId: string) => {
      const norm = normalizeCanonicalFeatId(featId);
      const target = nodeById.get(norm);
      if (!target) return;

      const targetGroup = target.catalogGroup;
      const targetPillar =
        targetGroup === 'martial_techniques' && target.feat.martialPillar
          ? (target.feat.martialPillar as MartialPillarIndex)
          : null;

      setSearchQuery('');
      setStatusFilter('all');
      setExpandedGroups((prev) => ({ ...prev, [targetGroup]: true }));
      if (targetPillar) {
        setExpandedPillars((prev) => ({ ...prev, [targetPillar]: true }));
      }
      setIsInspectorExpanded(true);

      navigateTo({
        view: 'index',
        groupId: targetGroup,
        pillar: targetPillar,
        featId: target.feat.id,
      });

      if (scrollJumpTimerRef.current !== null) {
        window.clearTimeout(scrollJumpTimerRef.current);
      }
      scrollJumpTimerRef.current = window.setTimeout(() => {
        scrollJumpTimerRef.current = null;
        const el = document.querySelector(
          `[data-feat-card-id="${target.feat.id}"]`
        );
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
      }, 80);
    },
    [nodeById, navigateTo]
  );

  useEffect(() => {
    return () => {
      if (scrollJumpTimerRef.current !== null) {
        window.clearTimeout(scrollJumpTimerRef.current);
        scrollJumpTimerRef.current = null;
      }
    };
  }, []);

  // Select a feat in-place within the current view & record in Breadcrumb History
  const selectFeatInPlace = useCallback(
    (featId: string) => {
      setIsInspectorExpanded(true);
      navigateTo({
        view: 'index',
        groupId: currentNav.groupId,
        pillar: currentNav.pillar,
        featId,
      });
    },
    [currentNav.groupId, currentNav.pillar, navigateTo]
  );

  // Honor deep-link focus requests from Status / Loadout tabs
  useEffect(() => {
    if (!initialFocusFeatId) return;
    jumpToFeatInTree(initialFocusFeatId);
    if (onClearFocusFeatId) onClearFocusFeatId();
  }, [initialFocusFeatId, jumpToFeatInTree, onClearFocusFeatId]);

  useEffect(() => {
    if (!initialView) return;
    navigateTo({ view: initialView, groupId: null, pillar: null, featId: null });
    if (onClearInitialView) onClearInitialView();
  }, [initialView, navigateTo, onClearInitialView]);

  // Action Handlers
  const handleToggleFeatSocket = useCallback(
    (featId: string) => {
      const ok = toggleFeatNodeGemSocket(state, featId, sayCtx);
      if (ok) {
        syncStateGates(state);
        saveOrionGame(state);
        soundSystem.playSelect();
        forceRefresh();
      } else {
        soundSystem.playMenuBeep();
      }
    },
    [state, sayCtx, forceRefresh]
  );

  const handleFundSkillWithGem = useCallback(
    (skillId: PilotSkillId, gemId: GemId) => {
      const ok = fundPilotSkillWithGem(state, skillId, gemId, sayCtx);
      if (ok) {
        syncStateGates(state);
        saveOrionGame(state);
        soundSystem.playPowerup();
        forceRefresh();
      } else {
        soundSystem.playMenuBeep();
      }
    },
    [state, sayCtx, forceRefresh]
  );

  const handleAdjustCheatLevel = useCallback(
    (delta: number) => {
      const nextLevel = Math.max(1, Math.min(20, (state.level || 1) + delta));
      state.level = nextLevel;
      syncStateGates(state);
      soundSystem.playSelect();
      notifyToast(
        `CHEAT: PILOT LEVEL SET TO CLVL ${nextLevel}`
      );
      forceRefresh();
    },
    [state, notifyToast, forceRefresh]
  );

  const handleAdjustCheatSkillLevel = useCallback(
    (skillId: PilotSkillId, delta: number) => {
      state.pilotSkills = normalizePilotSkills(state.pilotSkills);
      const current = state.pilotSkills[skillId]?.level || 1;
      const next = Math.max(1, Math.min(20, current + delta));
      state.pilotSkills[skillId].level = next;
      syncPostTutorialFrameLevel(state);
      syncStateGates(state);
      soundSystem.playSelect();
      notifyToast(`CHEAT: ${skillId.toUpperCase()} SET TO LV ${next}`);
      forceRefresh();
    },
    [state, notifyToast, forceRefresh]
  );

  const handleSelectStance = useCallback(
    (val: string) => {
      if (val === 'base') {
        setActiveSpecialistStance(state, 'base', sayCtx);
        soundSystem.playPowerup();
        forceRefresh();
        return;
      }

      const stanceDef = SPECIALIST_STANCE_BY_FEAT_ID[val];
      if (!stanceDef) return;

      if (
        stanceDef.featId === BALMUNG_OVERDRIVE_CODEX_STANCE.featId ||
        stanceDef.featId === TWIN_SOUL_CODEX_STANCE.featId
      ) {
        soundSystem.playSelect();
        jumpToFeatInTree(stanceDef.featId);
        notifyToast(
          `${stanceDef.stanceName.toUpperCase()} ACTIVATES AUTOMATICALLY WHEN ${stanceDef.requiredEquipmentLabel.toUpperCase()} IS EQUIPPED`
        );
        forceRefresh();
        return;
      }

      const isAlreadySocketed = normalizedEquippedFeats.includes(
        stanceDef.featId
      );
      if (!isAlreadySocketed) {
        if (isCheatMode) {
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
          jumpToFeatInTree(stanceDef.featId);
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
        jumpToFeatInTree(stanceDef.featId);
        notifyToast(
          `${stanceDef.stanceName.toUpperCase()} DORMANT [RULE P-09] — REQUIRES: ${stanceDef.requiredEquipmentLabel.toUpperCase()}`
        );
        forceRefresh();
        return;
      }

      setActiveSpecialistStance(state, stanceDef.featId, sayCtx);
      soundSystem.playPowerup();
      forceRefresh();
    },
    [
      state,
      sayCtx,
      normalizedEquippedFeats,
      isCheatMode,
      jumpToFeatInTree,
      notifyToast,
      forceRefresh,
    ]
  );

  // Build Breadcrumb Segments from active navigation snapshot
  const breadcrumbItems = useMemo(() => {
    const items: Array<{ label: string; target: FeatNavSnapshot }> = [];

    if (currentNav.view === 'skills') {
      items.push({
        label: 'Feat Index',
        target: { view: 'index', groupId: null, pillar: null, featId: null },
      });
      items.push({
        label: 'Pilot Skills',
        target: { view: 'skills', groupId: null, pillar: null, featId: null },
      });
      return items;
    }

    if (currentNav.view === 'codex') {
      items.push({
        label: 'Feat Index',
        target: { view: 'index', groupId: null, pillar: null, featId: null },
      });
      items.push({
        label: 'Active Codex [P-11]',
        target: { view: 'codex', groupId: null, pillar: null, featId: null },
      });
      return items;
    }

    items.push({
      label: 'Feat Index',
      target: { view: 'index', groupId: null, pillar: null, featId: null },
    });

    if (currentNav.groupId) {
      const grp = FEAT_CATALOG_GROUPS.find((g) => g.id === currentNav.groupId);
      items.push({
        label: grp?.shortTitle || currentNav.groupId,
        target: {
          view: 'index',
          groupId: currentNav.groupId,
          pillar: null,
          featId: null,
        },
      });
    }

    if (currentNav.groupId === 'martial_techniques' && currentNav.pillar) {
      const pMeta = MARTIAL_DISCIPLINE_PILLARS.find(
        (p) => p.pillar === currentNav.pillar
      );
      items.push({
        label: pMeta
          ? `P${pMeta.pillar} · ${pMeta.shortLabel}`
          : `Pillar ${currentNav.pillar}`,
        target: {
          view: 'index',
          groupId: 'martial_techniques',
          pillar: currentNav.pillar,
          featId: null,
        },
      });
    }

    if (selectedNode) {
      items.push({
        label: `${selectedNode.feat.nodeCode ? `[${selectedNode.feat.nodeCode}] ` : ''}${selectedNode.feat.name}`,
        target: currentNav,
      });
    }

    return items;
  }, [currentNav, selectedNode]);

  const isSearching = searchQuery.trim().length > 0;
  const searchMatches = useMemo(
    () => (isSearching ? enrichedNodes.filter((n) => n.isVisible) : []),
    [isSearching, enrichedNodes]
  );

  // Reusable renderer for Martial Spine Pillars (expandable index inside Domain I)
  const renderMartialPillarsIndex = (isolatePillar: MartialPillarIndex | null) => {
    const martialNodes = enrichedNodes.filter(
      (n) => n.catalogGroup === 'martial_techniques'
    );
    const pillarsToRender = isolatePillar
      ? MARTIAL_DISCIPLINE_PILLARS.filter((p) => p.pillar === isolatePillar)
      : MARTIAL_DISCIPLINE_PILLARS;

    const rewardNodes = isolatePillar
      ? []
      : martialNodes.filter((n) => !n.feat.martialPillar);

    return (
      <div className="space-y-2.5 p-2.5">
        {pillarsToRender.map((pMeta) => {
          const allPillarNodes = martialNodes.filter(
            (n) => n.feat.martialPillar === pMeta.pillar
          );
          const visiblePillarNodes =
            statusFilter === 'all'
              ? allPillarNodes
              : allPillarNodes.filter((n) => n.isVisible);
          if (statusFilter !== 'all' && visiblePillarNodes.length === 0) {
            return null;
          }

          const activeCount = allPillarNodes.filter(
            (n) => n.isEquipped && !n.isDormant
          ).length;
          const readyCount = allPillarNodes.filter((n) => n.canSocketNow).length;
          const isOpen =
            isolatePillar !== null ||
            statusFilter !== 'all' ||
            expandedPillars[pMeta.pillar];

          return (
            <div
              key={`pillar-${pMeta.pillar}`}
              className="rounded-sm border border-[#1e293b] bg-[#070c14] overflow-hidden"
            >
              <div className="px-3 py-2 bg-[#0a1423] border-b border-[#1e293b] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundSystem.playSelect();
                    if (isolatePillar !== null) return;
                    setExpandedPillars((prev) => ({
                      ...prev,
                      [pMeta.pillar]: !prev[pMeta.pillar],
                    }));
                  }}
                  className="flex items-center gap-2 text-left cursor-pointer min-w-0 flex-1"
                >
                  <span className="text-[#38bdf8] text-[11px] font-mono">
                    {isOpen ? '▾' : '▸'}
                  </span>
                  <span className="text-[12px] font-bold text-[#f8fafc] truncate">
                    Pillar {pMeta.pillar}: {pMeta.title}
                  </span>
                  <span className="text-[11px] text-[#94a3b8] hidden md:inline truncate">
                    · {pMeta.summary}
                  </span>
                </button>

                <div className="flex items-center gap-2.5 shrink-0 text-[10px] font-mono tabular-nums text-[#94a3b8]">
                  <span className="text-emerald-300 font-semibold">
                    {activeCount} Active
                  </span>
                  <span>·</span>
                  <span className="text-sky-300">{readyCount} Ready</span>
                  {isolatePillar === null && (
                    <button
                      type="button"
                      onClick={() => {
                        soundSystem.playSelect();
                        navigateTo({
                          view: 'index',
                          groupId: 'martial_techniques',
                          pillar: pMeta.pillar,
                          featId: null,
                        });
                      }}
                      className="px-2 py-0.5 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[10px] font-sans font-semibold text-[#cbd5e1] cursor-pointer whitespace-nowrap"
                    >
                      Focus →
                    </button>
                  )}
                </div>
              </div>

              {isOpen && (
                <FeatTierTreeView
                  groupId="martial_techniques"
                  nodes={visiblePillarNodes}
                  allNodeById={nodeById}
                  graph={graph}
                  lineage={lineage}
                  selectedFeatId={currentNav.featId}
                  activeStanceFeatId={activeStanceFeatId}
                  accentColor={pMeta.accentColor || '#38bdf8'}
                  onHoverFeat={setHoveredFeatId}
                  onSelectFeat={selectFeatInPlace}
                  onJumpToFeat={jumpToFeatInTree}
                  onQuickToggleSocket={handleToggleFeatSocket}
                />
              )}
            </div>
          );
        })}

        {rewardNodes.length > 0 && (
          <div className="rounded-sm border border-[#1e293b] bg-[#070c14] overflow-hidden">
            <div className="px-3 py-2 bg-[#141109] border-b border-[#1e293b] text-[11px] font-bold text-amber-300">
              Campaign Reward Feats ({rewardNodes.length})
            </div>
            <FeatTierTreeView
              groupId="martial_techniques"
              nodes={
                statusFilter === 'all'
                  ? rewardNodes
                  : rewardNodes.filter((n) => n.isVisible)
              }
              allNodeById={nodeById}
              graph={graph}
              lineage={lineage}
              selectedFeatId={currentNav.featId}
              activeStanceFeatId={activeStanceFeatId}
              accentColor="#fde047"
              onHoverFeat={setHoveredFeatId}
              onSelectFeat={selectFeatInPlace}
              onJumpToFeat={jumpToFeatInTree}
              onQuickToggleSocket={handleToggleFeatSocket}
            />
          </div>
        )}
      </div>
    );
  };

  // Left Category Rail Content (shared between desktop sidebar and mobile slide-out drawer)
  const renderCategoryRailContent = () => (
    <div className="h-full flex flex-col justify-between bg-[#070b13] text-[#e2e8f0]">
      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-4">
        {/* Workspaces */}
        <div className="space-y-1">
          <div className="px-2 text-[10px] font-semibold text-[#64748b] tracking-wide">
            Workspaces
          </div>

          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setSearchQuery('');
              navigateTo({
                view: 'index',
                groupId: null,
                pillar: null,
                featId: null,
              });
            }}
            className={`w-full px-2.5 py-1.5 rounded-xs text-left text-[12px] font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              currentNav.view === 'index' && currentNav.groupId === null
                ? 'bg-[#172554] text-[#f8fafc] border border-[#38bdf8]/50'
                : 'text-[#cbd5e1] hover:bg-[#0f172a] border border-transparent'
            }`}
          >
            <span className="truncate">Feat Index</span>
            <span className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
              {enrichedNodes.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              navigateTo({
                view: 'skills',
                groupId: null,
                pillar: null,
                featId: null,
              });
            }}
            className={`w-full px-2.5 py-1.5 rounded-xs text-left text-[12px] font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              currentNav.view === 'skills'
                ? 'bg-[#201336] text-[#f8fafc] border border-[#c084fc]/60'
                : 'text-[#cbd5e1] hover:bg-[#0f172a] border border-transparent'
            }`}
          >
            <span className="truncate">Pilot Skills</span>
            <span className="text-[10px] font-mono text-[#c084fc] tabular-nums">
              Lv.{state.level}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              navigateTo({
                view: 'codex',
                groupId: null,
                pillar: null,
                featId: null,
              });
            }}
            className={`w-full px-2.5 py-1.5 rounded-xs text-left text-[12px] font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              currentNav.view === 'codex'
                ? 'bg-[#241b07] text-[#fde047] border border-[#eab308]/60'
                : 'text-[#cbd5e1] hover:bg-[#0f172a] border border-transparent'
            }`}
          >
            <span className="truncate">Active Codex</span>
            <span className="text-[10px] font-mono text-[#fde047] truncate max-w-[74px]">
              {activeStanceEval.active && activeStanceEval.stance
                ? activeStanceEval.stance.shortTag.split(' ')[0]
                : 'Base'}
            </span>
          </button>
        </div>

        {/* Expandable Index Jump Tree */}
        <div className="space-y-1 pt-2 border-t border-[#1e293b]">
          <div className="px-2 text-[10px] font-semibold text-[#64748b] tracking-wide">
            Catalog Index
          </div>

          {/* Tree 0: Mobility */}
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setSearchQuery('');
              navigateTo({
                view: 'index',
                groupId: 'tree_0',
                pillar: null,
                featId: null,
              });
            }}
            className={`w-full px-2.5 py-1.5 rounded-xs text-left text-[11.5px] font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              currentNav.view === 'index' && currentNav.groupId === 'tree_0'
                ? 'bg-[#092420] text-[#4ade80] border border-emerald-500/50'
                : 'text-[#cbd5e1] hover:bg-[#0f172a] border border-transparent'
            }`}
          >
            <span className="truncate">Tree 0 · Mobility [B]</span>
            <span className="text-[10px] font-mono text-[#64748b] tabular-nums">
              {enrichedNodes.filter((n) => n.catalogGroup === 'tree_0' && n.isEquipped).length}
            </span>
          </button>

          {/* Trees 1-5 Expandable Branch */}
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setRailSystemsOpen((v) => !v);
              }}
              className="w-full px-2.5 py-1.5 rounded-xs text-left text-[11.5px] font-semibold text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#0f172a] flex items-center justify-between gap-1 cursor-pointer"
            >
              <span className="truncate">
                {railSystemsOpen ? '▾' : '▸'} Trees 1–5 · Systems
              </span>
              <span className="text-[10px] font-mono text-[#64748b] tabular-nums">
                {
                  enrichedNodes.filter(
                    (n) =>
                      SYSTEM_TREE_IDS.includes(n.catalogGroup) && n.isEquipped
                  ).length
                }
              </span>
            </button>

            {railSystemsOpen && (
              <div className="pl-3 space-y-0.5">
                {SYSTEM_TREE_IDS.map((tId) => {
                  const gMeta = FEAT_CATALOG_GROUPS.find((g) => g.id === tId);
                  if (!gMeta) return null;
                  const activeCnt = enrichedNodes.filter(
                    (n) => n.catalogGroup === tId && n.isEquipped
                  ).length;
                  const isActiveItem =
                    currentNav.view === 'index' && currentNav.groupId === tId;
                  return (
                    <button
                      key={`rail-${tId}`}
                      type="button"
                      onClick={() => {
                        soundSystem.playSelect();
                        setSearchQuery('');
                        navigateTo({
                          view: 'index',
                          groupId: tId,
                          pillar: null,
                          featId: null,
                        });
                      }}
                      className={`w-full px-2 py-1 rounded-xs text-left text-[11px] flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                        isActiveItem
                          ? 'bg-[#122038] text-[#f8fafc] font-semibold border border-[#38bdf8]/45'
                          : 'text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#0f172a] border border-transparent'
                      }`}
                    >
                      <span className="truncate">{gMeta.shortTitle}</span>
                      {activeCnt > 0 && (
                        <span className="text-[10px] font-mono text-emerald-300 tabular-nums">
                          {activeCnt}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Martial Spine Pillars 1-6 Expandable Branch */}
          <div className="space-y-0.5">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setRailPillarsOpen((v) => !v);
                }}
                aria-label="Toggle Martial Pillars"
                className="px-1.5 py-1.5 text-[11px] text-[#94a3b8] hover:text-[#f8fafc] cursor-pointer"
              >
                {railPillarsOpen ? '▾' : '▸'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setSearchQuery('');
                  navigateTo({
                    view: 'index',
                    groupId: 'martial_techniques',
                    pillar: null,
                    featId: null,
                  });
                }}
                className={`flex-1 px-2 py-1.5 rounded-xs text-left text-[11.5px] font-semibold flex items-center justify-between gap-1.5 cursor-pointer transition-colors min-w-0 ${
                  currentNav.view === 'index' &&
                  currentNav.groupId === 'martial_techniques' &&
                  currentNav.pillar === null
                    ? 'bg-[#0b2236] text-[#38bdf8] border border-sky-500/45'
                    : 'text-[#cbd5e1] hover:bg-[#0f172a] border border-transparent'
                }`}
              >
                <span className="truncate">Martial Spine [MD]</span>
                <span className="text-[10px] font-mono text-[#64748b] tabular-nums">
                  {
                    enrichedNodes.filter(
                      (n) =>
                        n.catalogGroup === 'martial_techniques' && n.isEquipped
                    ).length
                  }
                </span>
              </button>
            </div>

            {railPillarsOpen && (
              <div className="pl-4 space-y-0.5">
                {MARTIAL_DISCIPLINE_PILLARS.map((pMeta) => {
                  const activeCnt = enrichedNodes.filter(
                    (n) =>
                      n.catalogGroup === 'martial_techniques' &&
                      n.feat.martialPillar === pMeta.pillar &&
                      n.isEquipped
                  ).length;
                  const isActivePillar =
                    currentNav.view === 'index' &&
                    currentNav.groupId === 'martial_techniques' &&
                    currentNav.pillar === pMeta.pillar;
                  return (
                    <button
                      key={`rail-p-${pMeta.pillar}`}
                      type="button"
                      onClick={() => {
                        soundSystem.playSelect();
                        setSearchQuery('');
                        navigateTo({
                          view: 'index',
                          groupId: 'martial_techniques',
                          pillar: pMeta.pillar,
                          featId: null,
                        });
                      }}
                      className={`w-full px-2 py-1 rounded-xs text-left text-[11px] flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                        isActivePillar
                          ? 'bg-[#10253b] text-[#38bdf8] font-semibold border border-[#38bdf8]/45'
                          : 'text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#0f172a] border border-transparent'
                      }`}
                    >
                      <span className="truncate">
                        P{pMeta.pillar} · {pMeta.shortLabel}
                      </span>
                      {activeCnt > 0 && (
                        <span className="text-[10px] font-mono text-emerald-300 tabular-nums">
                          {activeCnt}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Domain II: Codices */}
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setSearchQuery('');
              navigateTo({
                view: 'index',
                groupId: 'martial_codices',
                pillar: null,
                featId: null,
              });
            }}
            className={`w-full px-2.5 py-1.5 rounded-xs text-left text-[11.5px] font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              currentNav.view === 'index' &&
              currentNav.groupId === 'martial_codices'
                ? 'bg-[#241b07] text-[#fde047] border border-amber-500/50'
                : 'text-[#cbd5e1] hover:bg-[#0f172a] border border-transparent'
            }`}
          >
            <span className="truncate">Codices [S/G]</span>
            <span className="text-[10px] font-mono text-amber-300 tabular-nums">
              {
                enrichedNodes.filter(
                  (n) => n.catalogGroup === 'martial_codices' && n.isEquipped
                ).length
              }
            </span>
          </button>
        </div>
      </div>

      {/* Quiet Capacity Footer */}
      <div className="shrink-0 p-2.5 border-t border-[#1e293b] bg-[#05080f] space-y-1 text-[10px] font-mono tabular-nums">
        <div className="flex items-center justify-between text-[#94a3b8]">
          <span>Socketed Feats</span>
          <span className="text-[#38bdf8] font-bold">
            {socketedLevelFeatCount}/{maxFeatsForLevel}
          </span>
        </div>
        <div className="flex items-center justify-between text-[#94a3b8]">
          <span>Tier V Apex</span>
          <span className="text-[#c084fc] font-bold">
            {tierVUsed}/{tierVCap}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            soundSystem.playSelect();
            navigateTo({
              view: 'codex',
              groupId: null,
              pillar: null,
              featId: null,
            });
          }}
          className="w-full pt-1 border-t border-[#1e293b]/80 text-left text-[#fde047] hover:underline truncate cursor-pointer"
        >
          Codex:{' '}
          {activeStanceEval.active && activeStanceEval.stance
            ? activeStanceEval.stance.stanceName
            : 'Base Moveset'}
        </button>
      </div>
    </div>
  );

  // Groups visible in the current Index / Focus view
  const displayedGroups = useMemo(() => {
    if (currentNav.groupId) {
      return FEAT_CATALOG_GROUPS.filter((g) => g.id === currentNav.groupId);
    }
    return FEAT_CATALOG_GROUPS;
  }, [currentNav.groupId]);

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden rounded-xs border border-[#1e293b] bg-[#05070a] relative">
      {/* Desktop Persistent Left Category Rail */}
      <aside className="hidden md:block w-52 lg:w-56 shrink-0 border-r border-[#1e293b]">
        {renderCategoryRailContent()}
      </aside>

      {/* Mobile Collapsible Rail Drawer */}
      {isMobileRailOpen && (
        <div className="md:hidden absolute inset-0 z-40 flex">
          <div className="w-64 max-w-[82%] h-full border-r border-[#334155] shadow-xl">
            {renderCategoryRailContent()}
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setIsMobileRailOpen(false)}
            className="flex-1 bg-black/60 cursor-pointer"
          />
        </div>
      )}

      {/* Right Primary Workspace */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        {/* Clean Top Bar: Workspace Switcher + Breadcrumb History (Left) + Search & Status Filter (Right) */}
        <div className="shrink-0 px-3 py-2 bg-[#080d16] border-b border-[#1e293b] flex flex-wrap items-center justify-between gap-2">
          {/* Left: Mobile Menu Toggle + Always-Visible Workspace Switcher + Back/Forward + Breadcrumb Trail */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1 flex-wrap">
            <button
              type="button"
              onClick={() => {
                soundSystem.playSelect();
                setIsMobileRailOpen((v) => !v);
              }}
              className="md:hidden px-2 py-1 rounded-xs bg-[#0f172a] border border-[#334155] text-[11px] font-bold text-[#e2e8f0] cursor-pointer shrink-0 whitespace-nowrap"
            >
              Index
            </button>

            <div className="inline-flex items-center p-0.5 rounded-xs bg-[#05080f] border border-[#1e293b] shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  setSearchQuery('');
                  navigateTo({ view: 'index', groupId: null, pillar: null, featId: null });
                }}
                className={`px-2 py-0.5 rounded-xs text-[10.5px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  currentNav.view === 'index'
                    ? 'bg-[#1d4ed8] text-[#f8fafc]'
                    : 'text-[#94a3b8] hover:text-[#f8fafc]'
                }`}
              >
                Feats
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  navigateTo({ view: 'skills', groupId: null, pillar: null, featId: null });
                }}
                className={`px-2 py-0.5 rounded-xs text-[10.5px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  currentNav.view === 'skills'
                    ? 'bg-[#7e22ce] text-[#f8fafc]'
                    : 'text-[#d8b4fe] hover:text-[#f8fafc]'
                }`}
              >
                Pilot Skills · Lv.{state.level}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  navigateTo({ view: 'codex', groupId: null, pillar: null, featId: null });
                }}
                className={`px-2 py-0.5 rounded-xs text-[10.5px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  currentNav.view === 'codex'
                    ? 'bg-[#a16207] text-[#fefce8]'
                    : 'text-[#fde047] hover:text-[#fefce8]'
                }`}
              >
                Codex
              </button>
            </div>

            <div className="inline-flex items-center border border-[#1e293b] rounded-xs bg-[#05080f] shrink-0">
              <button
                type="button"
                disabled={!canGoBack}
                title="Back in feat history"
                onClick={() => handleHistoryStep(-1)}
                className={`px-2 py-1 text-[11px] font-bold transition-colors ${
                  canGoBack
                    ? 'text-[#e2e8f0] hover:bg-[#1e293b] cursor-pointer'
                    : 'text-[#475569] cursor-not-allowed'
                }`}
              >
                ←
              </button>
              <button
                type="button"
                disabled={!canGoForward}
                title="Forward in feat history"
                onClick={() => handleHistoryStep(1)}
                className={`px-2 py-1 text-[11px] font-bold border-l border-[#1e293b] transition-colors ${
                  canGoForward
                    ? 'text-[#e2e8f0] hover:bg-[#1e293b] cursor-pointer'
                    : 'text-[#475569] cursor-not-allowed'
                }`}
              >
                →
              </button>
            </div>

            <nav
              aria-label="Feat navigation breadcrumbs"
              className="flex items-center gap-1 min-w-0 overflow-x-auto text-[11px] whitespace-nowrap"
            >
              {breadcrumbItems.map((crumb, idx) => {
                const isLast = idx === breadcrumbItems.length - 1;
                return (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && (
                      <span className="text-[#475569] px-0.5" aria-hidden="true">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (isLast) return;
                        soundSystem.playSelect();
                        navigateTo(crumb.target);
                      }}
                      className={`truncate max-w-[200px] transition-colors ${
                        isLast
                          ? 'text-[#f8fafc] font-bold cursor-default'
                          : 'text-[#94a3b8] hover:text-[#38bdf8] cursor-pointer'
                      }`}
                    >
                      {crumb.label}
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          {/* Right: Search & Quick Status Segmented Filter (visible in Feat Index) */}
          {currentNav.view === 'index' && (
            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex items-center p-0.5 rounded-xs bg-[#05080f] border border-[#1e293b]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'ready', label: 'Ready' },
                    { id: 'socketed', label: 'Socketed' },
                  ] as Array<{ id: FeatStatusFilter; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundSystem.playSelect();
                      setStatusFilter(opt.id);
                    }}
                    className={`px-2 py-0.5 rounded-xs text-[10.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                      statusFilter === opt.id
                        ? 'bg-[#38bdf8] text-[#05070a]'
                        : 'text-[#94a3b8] hover:text-[#f8fafc]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="relative flex items-center w-36 sm:w-48">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search feat or code..."
                  className="w-full bg-[#05080f] border border-[#1e293b] focus:border-[#38bdf8] rounded-xs px-2.5 py-1 text-[11px] text-[#f8fafc] placeholder-[#64748b] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-1.5 text-[#94a3b8] hover:text-[#f8fafc] text-[12px] font-bold cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {inlineNotice && (
          <div className="shrink-0 px-3 py-1 bg-[#0b1322] border-b border-[#38bdf8]/40 flex items-center justify-between gap-2 text-[10px] font-mono text-[#e0f2fe]">
            <span className="truncate">{inlineNotice}</span>
            <button
              type="button"
              onClick={() => setInlineNotice(null)}
              aria-label="Dismiss notice"
              className="text-[#94a3b8] hover:text-[#f8fafc] font-bold px-1 cursor-pointer shrink-0"
            >
              ×
            </button>
          </div>
        )}

        {/* Main Viewport Content */}
        {currentNav.view === 'skills' ? (
          <FeatPilotSkillsView
            state={state}
            devMode={devMode}
            isCheatMode={isCheatMode}
            progressionUnlocked={progressionUnlocked}
            skillsMap={skillsMap}
            metaClassTitle={metaClassEval.title}
            effectiveLoad={effectiveLoad}
            effectiveLightTiles={effectiveLightTiles}
            equippedCount={socketedLevelFeatCount}
            maxFeatsForLevel={maxFeatsForLevel}
            tierVUsed={tierVUsed}
            tierVCap={tierVCap}
            featMods={featMods}
            onFundSkillWithGem={handleFundSkillWithGem}
            onAdjustCheatLevel={handleAdjustCheatLevel}
            onAdjustCheatSkillLevel={handleAdjustCheatSkillLevel}
          />
        ) : currentNav.view === 'codex' ? (
          <FeatActiveCodexView
            isCheatMode={isCheatMode}
            normalizedEquippedFeats={normalizedEquippedFeats}
            eligibleStanceFeatIds={eligibleStanceFeatIds}
            activeStanceEval={activeStanceEval}
            onSelectStance={handleSelectStance}
            onInspectInTree={jumpToFeatInTree}
          />
        ) : (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Scrollable Index & Connected Tier Tree Viewport */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
              {isSearching ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[#94a3b8] pb-1 border-b border-[#1e293b]">
                    <span>
                      Search results for{' '}
                      <span className="text-[#f8fafc] font-semibold">
                        &ldquo;{searchQuery.trim()}&rdquo;
                      </span>{' '}
                      ({searchMatches.length} matches)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      Clear search
                    </button>
                  </div>

                  {searchMatches.length === 0 ? (
                    <div className="p-6 text-center text-[12px] text-[#94a3b8] bg-[#080d16] border border-[#1e293b] rounded-sm">
                      No feats match that search query. Try a node code (e.g., MD-2.4, S-01, 2.A1) or mechanic name.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {searchMatches.map((node) => {
                        const grpMeta = FEAT_CATALOG_GROUPS.find(
                          (g) => g.id === node.catalogGroup
                        );
                        return (
                          <button
                            key={`search-${node.feat.id}`}
                            type="button"
                            onClick={() => {
                              soundSystem.playSelect();
                              jumpToFeatInTree(node.feat.id);
                            }}
                            className="p-3 rounded-sm border border-[#1e293b] bg-[#0a101b] hover:border-[#38bdf8]/60 text-left space-y-1 cursor-pointer transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                              <span className="text-[#38bdf8] font-bold">
                                {node.feat.nodeCode || `T-${node.tier}`} ·{' '}
                                {grpMeta?.shortTitle || node.catalogGroup}
                              </span>
                              <span
                                className={
                                  node.isEquipped
                                    ? 'text-emerald-300 font-bold'
                                    : node.canSocketNow
                                      ? 'text-sky-300 font-bold'
                                      : 'text-[#64748b]'
                                }
                              >
                                {node.isEquipped
                                  ? node.isDormant
                                    ? 'Dormant'
                                    : 'Active ✓'
                                  : node.canSocketNow
                                    ? 'Ready'
                                    : `Tier ${node.tier}`}
                              </span>
                            </div>
                            <div className="text-[12px] font-bold text-[#f8fafc]">
                              {node.feat.name}
                            </div>
                            <div className="text-[11px] text-[#cbd5e1] line-clamp-2">
                              {node.feat.gainDescription}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Legend Strip for Connected Tree Prerequisites */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xs bg-[#080d16] border border-[#1e293b] text-[10.5px] text-[#94a3b8]">
                    <span>
                      Hover any feat to trace its prerequisite chain and downstream unlocks. Click cross-tree chips to jump and use breadcrumbs to return.
                    </span>
                    <div className="flex items-center gap-3 font-mono text-[10px] shrink-0">
                      <span className="text-emerald-300">━━ Met</span>
                      <span className="text-amber-300">━━ Unmet</span>
                      <span className="text-sky-300">╌╌ OR Gate</span>
                    </div>
                  </div>

                  {/* Expandable Catalog Group Index Sections */}
                  {displayedGroups.map((groupMeta) => {
                    const groupNodes = enrichedNodes.filter(
                      (n) => n.catalogGroup === groupMeta.id
                    );
                    const visibleNodes =
                      statusFilter === 'all'
                        ? groupNodes
                        : groupNodes.filter((n) => n.isVisible);

                    if (
                      statusFilter !== 'all' &&
                      visibleNodes.length === 0 &&
                      currentNav.groupId === null
                    ) {
                      return null;
                    }

                    const activeCount = groupNodes.filter(
                      (n) => n.isEquipped && !n.isDormant
                    ).length;
                    const dormantCount = groupNodes.filter(
                      (n) => n.isDormant
                    ).length;
                    const readyCount = groupNodes.filter(
                      (n) => n.canSocketNow
                    ).length;

                    const isIsolated = currentNav.groupId === groupMeta.id;
                    const isOpen =
                      isIsolated ||
                      statusFilter !== 'all' ||
                      expandedGroups[groupMeta.id];

                    const mobilityProfile =
                      groupMeta.id === 'tree_0'
                        ? resolveMobilityKitProfile(state)
                        : null;

                    return (
                      <section
                        key={groupMeta.id}
                        className={`rounded-sm border ${groupMeta.borderClass} bg-[#080d16] overflow-hidden`}
                      >
                        {/* Expandable Index Header */}
                        <div
                          className={`px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] ${groupMeta.headerBgClass}`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (isIsolated) return;
                              soundSystem.playSelect();
                              setExpandedGroups((prev) => ({
                                ...prev,
                                [groupMeta.id]: !prev[groupMeta.id],
                              }));
                            }}
                            className="flex-1 min-w-0 text-left space-y-0.5 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              {!isIsolated && (
                                <span
                                  className="text-[11px] font-mono shrink-0"
                                  style={{ color: groupMeta.accentColor }}
                                >
                                  {isOpen ? '▾' : '▸'}
                                </span>
                              )}
                              <h3
                                className="text-[13px] font-bold truncate"
                                style={{ color: groupMeta.accentColor }}
                              >
                                {groupMeta.title}
                              </h3>
                            </div>
                            <div className="text-[11px] text-[#94a3b8] line-clamp-1">
                              {mobilityProfile
                                ? `Active Mobility Kit [B]: ${mobilityProfile.activeModeLabel}`
                                : groupMeta.subtitle}
                            </div>
                          </button>

                          <div className="flex items-center gap-2.5 shrink-0 text-[10.5px] font-mono tabular-nums text-[#94a3b8]">
                            <span className="text-emerald-300 font-semibold">
                              {activeCount} Active
                            </span>
                            {dormantCount > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-amber-300 font-semibold">
                                  {dormantCount} Dormant
                                </span>
                              </>
                            )}
                            <span>·</span>
                            <span className="text-sky-300">
                              {readyCount} Ready
                            </span>
                            {!isIsolated && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundSystem.playSelect();
                                  navigateTo({
                                    view: 'index',
                                    groupId: groupMeta.id,
                                    pillar: null,
                                    featId: null,
                                  });
                                }}
                                className="px-2 py-0.5 rounded-xs bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] text-[10px] font-sans font-semibold text-[#e2e8f0] cursor-pointer whitespace-nowrap"
                              >
                                Focus →
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Group Body: Connected Tier Tree, Pillar Index, or 3-Column Codex Flow */}
                        {isOpen &&
                          (groupMeta.id === 'martial_techniques' ? (
                            renderMartialPillarsIndex(
                              isIsolated ? currentNav.pillar : null
                            )
                          ) : groupMeta.id === 'martial_codices' ? (
                            <FeatCodicesFlowView
                              nodes={visibleNodes}
                              allNodeById={nodeById}
                              graph={graph}
                              lineage={lineage}
                              selectedFeatId={currentNav.featId}
                              activeStanceFeatId={activeStanceFeatId}
                              onHoverFeat={setHoveredFeatId}
                              onSelectFeat={selectFeatInPlace}
                              onJumpToFeat={jumpToFeatInTree}
                              onQuickToggleSocket={handleToggleFeatSocket}
                            />
                          ) : (
                            <FeatTierTreeView
                              groupId={groupMeta.id}
                              nodes={visibleNodes}
                              allNodeById={nodeById}
                              graph={graph}
                              lineage={lineage}
                              selectedFeatId={currentNav.featId}
                              activeStanceFeatId={activeStanceFeatId}
                              accentColor={groupMeta.accentColor}
                              onHoverFeat={setHoveredFeatId}
                              onSelectFeat={selectFeatInPlace}
                              onJumpToFeat={jumpToFeatInTree}
                              onQuickToggleSocket={handleToggleFeatSocket}
                            />
                          ))}
                      </section>
                    );
                  })}
                </>
              )}
            </div>

            {/* Collapsible Docked Feat Inspector Sheet */}
            {selectedNode && (
              <FeatInspectorSheet
                state={state}
                node={selectedNode}
                allNodeById={nodeById}
                graph={graph}
                dependentDownstreamNodes={dependentDownstreamNodes}
                devMode={devMode}
                progressionUnlocked={progressionUnlocked}
                skillsMap={skillsMap}
                normalizedEquippedFeats={normalizedEquippedFeats}
                maxFeatsForLevel={maxFeatsForLevel}
                tierVUsed={tierVUsed}
                tierVCap={tierVCap}
                isExpanded={isInspectorExpanded}
                onToggleExpanded={() => setIsInspectorExpanded((v) => !v)}
                onClose={() =>
                  navigateTo({
                    view: 'index',
                    groupId: currentNav.groupId,
                    pillar: currentNav.pillar,
                    featId: null,
                  })
                }
                onJumpToFeat={jumpToFeatInTree}
                onToggleSocket={handleToggleFeatSocket}
                onOpenPilotSkills={() =>
                  navigateTo({
                    view: 'skills',
                    groupId: null,
                    pillar: null,
                    featId: null,
                  })
                }
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
