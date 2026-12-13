/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  formatDualWieldRequirementLabel,
  GEMSTONE_REGISTRY,
  GRANDMASTER_BY_SPECIALIST_FEAT_ID,
  SPECIALIST_STANCE_BY_FEAT_ID,
} from '../../database/progression';
import { FeatCatalogGroupId, FeatTier } from '../../types';
import {
  EnrichedFeatNode,
  FEAT_TIER_COLUMN_META,
  FEAT_TIER_ORDER,
  FeatEdgeKind,
  FeatLineageSet,
  FeatPrerequisiteGraph,
  groupNodesIntoLanes,
} from './featGraphModel';
import { SpriteCanvasIcon } from './SatchelCanvases';

interface MeasuredSvgEdge {
  id: string;
  fromId: string;
  toId: string;
  kind: FeatEdgeKind;
  path: string;
  midX: number;
  midY: number;
}

/**
 * Props for `FeatTierTreeView`, rendering a connected Tier I–V prerequisite tree with dynamic SVG links
 * and hover/selection lineage highlighting.
 */
export interface FeatTierTreeViewProps {
  groupId: FeatCatalogGroupId;
  nodes: EnrichedFeatNode[];
  allNodeById: Map<string, EnrichedFeatNode>;
  graph: FeatPrerequisiteGraph;
  lineage: FeatLineageSet;
  selectedFeatId: string | null;
  activeStanceFeatId: string | null;
  accentColor: string;
  onHoverFeat: (featId: string | null) => void;
  onSelectFeat: (featId: string) => void;
  onJumpToFeat: (featId: string) => void;
  onQuickToggleSocket: (featId: string) => void;
}

function getCompactNodeStatus(
  node: EnrichedFeatNode,
  activeStanceFeatId: string | null
): { label: string; badgeClass: string; canDirectToggle: boolean } {
  const isActiveCodex = activeStanceFeatId === node.feat.id;
  if (node.feat.isBespokeOverride) {
    return {
      label: isActiveCodex ? 'Intrinsic' : 'Legendary',
      badgeClass: isActiveCodex
        ? 'bg-amber-950/80 text-amber-200 border-amber-400/70'
        : 'bg-[#16130e] text-amber-300/80 border-amber-500/35',
      canDirectToggle: false,
    };
  }
  if (node.isEquipped) {
    if (node.isDormant) {
      return {
        label: 'Dormant',
        badgeClass: 'bg-amber-950/75 text-amber-200 border-amber-500/60 hover:bg-amber-900/70',
        canDirectToggle: true,
      };
    }
    if (node.feat.isGrandmasterCodex) {
      return {
        label: 'Master ✓',
        badgeClass: 'bg-amber-950/80 text-amber-200 border-amber-400/75 hover:bg-amber-900/70',
        canDirectToggle: true,
      };
    }
    return {
      label: isActiveCodex ? 'Codex ✓' : 'Active ✓',
      badgeClass: 'bg-emerald-950/75 text-emerald-200 border-emerald-500/60 hover:bg-emerald-900/70',
      canDirectToggle: true,
    };
  }
  if (node.canSocketNow) {
    return {
      label: 'Socket',
      badgeClass: 'bg-sky-950/75 text-sky-200 border-sky-400/70 hover:bg-sky-800/70',
      canDirectToggle: true,
    };
  }
  if (!node.chainEval.met) {
    return {
      label: 'Pre-req',
      badgeClass: 'bg-[#0f172a] text-[#94a3b8] border-[#1e293b]',
      canDirectToggle: false,
    };
  }
  if (!node.isAvailable) {
    return {
      label: `${node.skillId.slice(0, 3)} ${node.feat.requiredSkillLevel}`,
      badgeClass: 'bg-[#0f172a] text-[#94a3b8] border-[#1e293b]',
      canDirectToggle: false,
    };
  }
  if (!node.hasAllGems) {
    return {
      label: 'Gems',
      badgeClass: 'bg-rose-950/40 text-rose-300/90 border-rose-500/35',
      canDirectToggle: false,
    };
  }
  if (node.isTierVFull) {
    return {
      label: 'T-V Cap',
      badgeClass: 'bg-[#1a1326] text-purple-300/90 border-purple-500/40',
      canDirectToggle: false,
    };
  }
  return {
    label: 'Cap Full',
    badgeClass: 'bg-[#0f172a] text-amber-300/80 border-amber-500/30',
    canDirectToggle: false,
  };
}

/**
 * Renders a single scannable feat node card inside a Connected Tier Tree or Codex Flow.
 */
const FeatTreeNodeCard: React.FC<{
  node: EnrichedFeatNode;
  allNodeById: Map<string, EnrichedFeatNode>;
  externalIncomingEdges: Array<{ fromId: string; kind: FeatEdgeKind }>;
  isSelected: boolean;
  lineage: FeatLineageSet;
  activeStanceFeatId: string | null;
  registerCardRef: (featId: string, el: HTMLDivElement | null) => void;
  onHoverFeat: (featId: string | null) => void;
  onSelectFeat: (featId: string) => void;
  onJumpToFeat: (featId: string) => void;
  onQuickToggleSocket: (featId: string) => void;
}> = ({
  node,
  allNodeById,
  externalIncomingEdges,
  isSelected,
  lineage,
  activeStanceFeatId,
  registerCardRef,
  onHoverFeat,
  onSelectFeat,
  onJumpToFeat,
  onQuickToggleSocket,
}) => {
  const status = getCompactNodeStatus(node, activeStanceFeatId);
  const hasLineageFocus = lineage.focusId !== null;
  const isFocus = lineage.focusId === node.feat.id;
  const isUpstream = lineage.upstreamIds.has(node.feat.id);
  const isDownstream = lineage.downstreamIds.has(node.feat.id);
  const isDimmed = hasLineageFocus && !isFocus && !isUpstream && !isDownstream;

  const surfaceClass = isSelected || isFocus
    ? 'bg-[#13203d] border-[#fde047] shadow-[0_0_0_1px_rgba(253,224,71,0.35)]'
    : isUpstream
      ? node.isEquipped
        ? 'bg-[#08241b] border-emerald-400/80'
        : 'bg-[#241b09] border-amber-400/80'
      : isDownstream
        ? 'bg-[#0a1d30] border-sky-400/75'
        : node.isEquipped
          ? node.isDormant
            ? 'bg-[#1d1609] border-amber-500/50 hover:border-amber-400/80'
            : 'bg-[#071f17] border-emerald-500/45 hover:border-emerald-400/80'
          : node.canSocketNow
            ? 'bg-[#081a28] border-sky-500/45 hover:border-sky-400/80'
            : 'bg-[#0a101b] border-[#1e293b] hover:border-[#334155]';

  return (
    <div
      ref={(el) => registerCardRef(node.feat.id, el)}
      data-feat-card-id={node.feat.id}
      onMouseEnter={() => onHoverFeat(node.feat.id)}
      onMouseLeave={() => onHoverFeat(null)}
      onClick={() => {
        soundSystem.playSelect();
        onSelectFeat(node.feat.id);
      }}
      className={`relative z-10 w-full rounded-sm border p-2.5 flex flex-col gap-1.5 cursor-pointer transition-opacity transition-colors duration-150 ${surfaceClass} ${
        isDimmed ? 'opacity-30' : 'opacity-100'
      }`}
    >
      {/* External Cross-Tree / Cross-Pillar Prerequisite Origin Chips */}
      {externalIncomingEdges.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 pb-1 border-b border-[#1e293b]/80">
          {externalIncomingEdges.map((edge) => {
            const parentNode = allNodeById.get(edge.fromId);
            if (!parentNode) return null;
            return (
              <button
                key={`${node.feat.id}-ext-${edge.fromId}-${edge.kind}`}
                type="button"
                title={`Jump to prerequisite ${parentNode.feat.nodeCode || parentNode.feat.id}: ${parentNode.feat.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  soundSystem.playSelect();
                  onJumpToFeat(parentNode.feat.id);
                }}
                className={`px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-semibold border cursor-pointer transition-colors whitespace-nowrap ${
                  parentNode.isEquipped
                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200 hover:bg-emerald-900/70'
                    : 'bg-amber-950/50 border-amber-500/45 text-amber-200 hover:bg-amber-900/60'
                }`}
              >
                ← {edge.kind === 'or' ? 'OR ' : ''}
                {parentNode.feat.nodeCode || parentNode.feat.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Row 1: Node Code (+ Dual-Wield Mode Cue) + Status / Quick Action */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-[10px] font-mono font-bold text-[#38bdf8] tabular-nums whitespace-nowrap">
            {node.feat.nodeCode || `T-${node.tier}`}
          </span>
          {node.feat.dualWieldRequirement && (
            <span
              title={`Rule P-09 Dual-Wield Mode: ${formatDualWieldRequirementLabel(node.feat.dualWieldRequirement)}`}
              className={`text-[9.5px] font-mono font-semibold truncate ${
                node.feat.dualWieldRequirement === 'paired'
                  ? 'text-cyan-300'
                  : node.feat.dualWieldRequirement === 'unpaired'
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              · {formatDualWieldRequirementLabel(node.feat.dualWieldRequirement, true)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (status.canDirectToggle) {
              onQuickToggleSocket(node.feat.id);
            } else {
              soundSystem.playSelect();
              onSelectFeat(node.feat.id);
            }
          }}
          className={`px-1.5 py-0.5 rounded-xs text-[10px] font-bold border tabular-nums cursor-pointer whitespace-nowrap transition-colors ${status.badgeClass}`}
        >
          {status.label}
        </button>
      </div>

      {/* Row 2: Crisp Feat Title */}
      <div
        className={`text-[12px] font-bold leading-snug ${
          node.isEquipped
            ? node.isDormant
              ? 'text-amber-200'
              : 'text-emerald-200'
            : 'text-[#f8fafc]'
        }`}
      >
        {node.feat.name}
      </div>

      {/* Row 3: Concise 2-Line Gain Preview */}
      <div className="text-[11px] text-[#cbd5e1] leading-snug line-clamp-2">
        {node.feat.gainDescription}
      </div>

      {/* Row 4: Quiet Unboxed Footer Metadata (Skill + Gem Cost) */}
      <div className="pt-1 border-t border-[#1e293b]/70 flex items-center justify-between gap-2 text-[10px] text-[#94a3b8] tabular-nums">
        <span className="truncate">
          {node.skillId} Lv {node.feat.requiredSkillLevel}
        </span>

        {node.feat.gemSockets.length > 0 ? (
          <div className="flex items-center gap-1.5 shrink-0 text-[#e2e8f0]">
            {node.feat.gemSockets.map((req, idx) => {
              const gDef = GEMSTONE_REGISTRY[req.gemId];
              return (
                <span
                  key={`${node.feat.id}-gem-${idx}`}
                  title={`${req.count}× ${gDef?.name || req.gemId}`}
                  className="inline-flex items-center gap-0.5 font-mono"
                >
                  {gDef?.iconBase64 && (
                    <SpriteCanvasIcon
                      base64={gDef.iconBase64}
                      sizeClass="w-3 h-3"
                    />
                  )}
                  {req.count}
                </span>
              );
            })}
          </div>
        ) : (
          <span className="font-mono text-amber-300/90 shrink-0">0G</span>
        )}
      </div>
    </div>
  );
};

/**
 * Connected Tier I–V Prerequisite Tree with dynamically measured SVG cubic Bézier connectors
 * and hover/selection lineage highlighting.
 */
export const FeatTierTreeView: React.FC<FeatTierTreeViewProps> = ({
  groupId,
  nodes,
  allNodeById,
  graph,
  lineage,
  selectedFeatId,
  activeStanceFeatId,
  accentColor,
  onHoverFeat,
  onSelectFeat,
  onJumpToFeat,
  onQuickToggleSocket,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [svgMetrics, setSvgMetrics] = useState<{
    width: number;
    height: number;
    edges: MeasuredSvgEdge[];
  }>({ width: 0, height: 0, edges: [] });

  const localNodeIds = useMemo(
    () => new Set(nodes.map((n) => n.feat.id)),
    [nodes]
  );

  const activeTiers = useMemo<FeatTier[]>(
    () => FEAT_TIER_ORDER.filter((t) => nodes.some((n) => n.tier === t)),
    [nodes]
  );

  const lanes = useMemo(
    () => groupNodesIntoLanes(groupId, nodes),
    [groupId, nodes]
  );

  const internalEdges = useMemo(
    () =>
      graph.edges.filter(
        (e) => localNodeIds.has(e.fromId) && localNodeIds.has(e.toId)
      ),
    [graph.edges, localNodeIds]
  );

  const externalIncomingByNode = useMemo(() => {
    const map = new Map<string, Array<{ fromId: string; kind: FeatEdgeKind }>>();
    for (const node of nodes) {
      const incoming = graph.edgesByTarget.get(node.feat.id) || [];
      const ext = incoming
        .filter((e) => !localNodeIds.has(e.fromId))
        .map((e) => ({ fromId: e.fromId, kind: e.kind }));
      if (ext.length > 0) {
        map.set(node.feat.id, ext);
      }
    }
    return map;
  }, [nodes, graph.edgesByTarget, localNodeIds]);

  const registerCardRef = useCallback(
    (featId: string, el: HTMLDivElement | null) => {
      if (el) {
        cardRefs.current.set(featId, el);
      } else {
        cardRefs.current.delete(featId);
      }
    },
    []
  );

  const recomputeSvgEdges = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const width = container.scrollWidth;
    const height = container.scrollHeight;
    if (width === 0 || height === 0) return;

    const measured: MeasuredSvgEdge[] = [];
    for (const edge of internalEdges) {
      const fromEl = cardRefs.current.get(edge.fromId);
      const toEl = cardRefs.current.get(edge.toId);
      if (!fromEl || !toEl) continue;

      const fRect = fromEl.getBoundingClientRect();
      const tRect = toEl.getBoundingClientRect();

      const fromX = fRect.right - cRect.left + container.scrollLeft;
      const fromY = fRect.top - cRect.top + container.scrollTop + fRect.height / 2;
      const toX = tRect.left - cRect.left + container.scrollLeft;
      const toY = tRect.top - cRect.top + container.scrollTop + tRect.height / 2;

      let path: string;
      let midX: number;
      let midY: number;

      if (toX > fromX + 8) {
        const dx = Math.max(24, (toX - fromX) * 0.48);
        path = `M ${fromX} ${fromY} C ${fromX + dx} ${fromY}, ${toX - dx} ${toY}, ${toX} ${toY}`;
        midX = (fromX + toX) / 2;
        midY = (fromY + toY) / 2;
      } else {
        // Same-column vertical edge fallback
        const vFromX = fRect.left - cRect.left + container.scrollLeft + fRect.width / 2;
        const vFromY = fRect.bottom - cRect.top + container.scrollTop;
        const vToX = tRect.left - cRect.left + container.scrollLeft + tRect.width / 2;
        const vToY = tRect.top - cRect.top + container.scrollTop;
        const dy = Math.max(14, Math.abs(vToY - vFromY) * 0.45);
        path = `M ${vFromX} ${vFromY} C ${vFromX} ${vFromY + dy}, ${vToX} ${vToY - dy}, ${vToX} ${vToY}`;
        midX = (vFromX + vToX) / 2;
        midY = (vFromY + vToY) / 2;
      }

      measured.push({
        id: edge.id,
        fromId: edge.fromId,
        toId: edge.toId,
        kind: edge.kind,
        path,
        midX,
        midY,
      });
    }

    setSvgMetrics({ width, height, edges: measured });
  }, [internalEdges]);

  useLayoutEffect(() => {
    recomputeSvgEdges();
  }, [recomputeSvgEdges, nodes, lanes]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => {
      recomputeSvgEdges();
    });
    ro.observe(container);
    const timer = window.setTimeout(recomputeSvgEdges, 80);
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
    };
  }, [recomputeSvgEdges]);

  if (nodes.length === 0) {
    return (
      <div className="p-4 text-[12px] text-[#94a3b8]">
        No feat nodes match the current filter in this section.
      </div>
    );
  }

  const hasLineageFocus = lineage.focusId !== null;
  const minTrackWidth = Math.max(activeTiers.length * 212, 320);

  return (
    <div className="overflow-x-auto pb-1">
      <div
        ref={containerRef}
        className="relative px-3 py-3 space-y-3"
        style={{ minWidth: `${minTrackWidth}px` }}
      >
        {/* Dynamic SVG Prerequisite Connector Layer */}
        {svgMetrics.width > 0 && svgMetrics.height > 0 && (
          <svg
            aria-hidden="true"
            width={svgMetrics.width}
            height={svgMetrics.height}
            className="absolute inset-0 pointer-events-none z-0 overflow-visible"
          >
            {svgMetrics.edges.map((edge) => {
              const fromNode = allNodeById.get(edge.fromId);
              const toNode = allNodeById.get(edge.toId);
              const isUp = lineage.upstreamEdgeIds.has(edge.id);
              const isDown = lineage.downstreamEdgeIds.has(edge.id);
              const bothEquipped = Boolean(
                fromNode?.isEquipped && toNode?.isEquipped
              );

              let stroke = '#334155';
              let strokeWidth = 1.6;
              let opacity = hasLineageFocus ? 0.16 : 0.72;

              if (isUp) {
                stroke = fromNode?.isEquipped ? '#4ade80' : '#fbbf24';
                strokeWidth = 2.4;
                opacity = 1;
              } else if (isDown) {
                stroke = edge.kind === 'codex_pair' ? '#fde047' : '#38bdf8';
                strokeWidth = 2.2;
                opacity = 0.95;
              } else if (!hasLineageFocus) {
                if (bothEquipped) {
                  stroke = '#22c55e';
                  strokeWidth = 2;
                  opacity = 0.75;
                } else if (edge.kind === 'codex_pair') {
                  stroke = '#eab308';
                  opacity = 0.55;
                }
              }

              return (
                <g key={edge.id} style={{ opacity, transition: 'opacity 150ms ease' }}>
                  <path
                    d={edge.path}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                    strokeDasharray={edge.kind === 'or' ? '5 4' : undefined}
                    strokeLinecap="round"
                  />
                  {edge.kind === 'or' && (
                    <g transform={`translate(${edge.midX}, ${edge.midY})`}>
                      <rect
                        x={-12}
                        y={-7}
                        width={24}
                        height={14}
                        rx={2}
                        fill="#080d16"
                        stroke={stroke}
                        strokeWidth={1}
                      />
                      <text
                        x={0}
                        y={3.5}
                        textAnchor="middle"
                        fill={stroke}
                        fontSize={8}
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        OR
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        )}

        {/* Tier Column Header Row */}
        <div
          className="relative z-10 grid gap-5 pb-1.5 border-b border-[#1e293b]/90"
          style={{
            gridTemplateColumns: `repeat(${activeTiers.length}, minmax(185px, 1fr))`,
          }}
        >
          {activeTiers.map((tier) => (
            <div key={`hdr-${tier}`} className="flex items-baseline justify-between px-1">
              <span
                className="text-[11px] font-bold tracking-wide"
                style={{ color: accentColor }}
              >
                {FEAT_TIER_COLUMN_META[tier].title}
              </span>
              <span className="text-[10px] font-mono text-[#64748b] tabular-nums">
                {FEAT_TIER_COLUMN_META[tier].subtitle}
              </span>
            </div>
          ))}
        </div>

        {/* Branch Lanes */}
        <div className="relative z-10 space-y-4">
          {lanes.map((lane) => (
            <div key={lane.id} className="space-y-1.5">
              {lanes.length > 1 && (
                <div className="text-[10px] font-semibold text-[#94a3b8] px-1">
                  {lane.label}
                </div>
              )}
              <div
                className="grid gap-5 items-center"
                style={{
                  gridTemplateColumns: `repeat(${activeTiers.length}, minmax(185px, 1fr))`,
                }}
              >
                {activeTiers.map((tier) => {
                  const cellNodes = lane.nodesByTier[tier];
                  return (
                    <div
                      key={`${lane.id}-${tier}`}
                      className="flex flex-col justify-center gap-2.5 min-h-[24px]"
                    >
                      {cellNodes.map((node) => (
                        <FeatTreeNodeCard
                          key={node.feat.id}
                          node={node}
                          allNodeById={allNodeById}
                          externalIncomingEdges={
                            externalIncomingByNode.get(node.feat.id) || []
                          }
                          isSelected={selectedFeatId === node.feat.id}
                          lineage={lineage}
                          activeStanceFeatId={activeStanceFeatId}
                          registerCardRef={registerCardRef}
                          onHoverFeat={onHoverFeat}
                          onSelectFeat={onSelectFeat}
                          onJumpToFeat={onJumpToFeat}
                          onQuickToggleSocket={onQuickToggleSocket}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Props for `FeatCodicesFlowView`, rendering the 18 paired Specialist (Tier IV) → Grandmaster (Tier V)
 * Historical Martial Codices plus 0-slot Legendary Overrides (`S-19` & `S-19B`).
 */
export interface FeatCodicesFlowViewProps {
  nodes: EnrichedFeatNode[];
  allNodeById: Map<string, EnrichedFeatNode>;
  graph: FeatPrerequisiteGraph;
  lineage: FeatLineageSet;
  selectedFeatId: string | null;
  activeStanceFeatId: string | null;
  onHoverFeat: (featId: string | null) => void;
  onSelectFeat: (featId: string) => void;
  onJumpToFeat: (featId: string) => void;
  onQuickToggleSocket: (featId: string) => void;
}

/**
 * Dedicated 3-column connected flow view for Domain II Historical Martial Codices:
 * `Tier III Martial Gate ──▶ Tier IV Specialist [S-01..S-18] ──▶ Tier V Grandmaster [G-01..G-18]`.
 */
export const FeatCodicesFlowView: React.FC<FeatCodicesFlowViewProps> = ({
  nodes,
  allNodeById,
  graph,
  lineage,
  selectedFeatId,
  activeStanceFeatId,
  onHoverFeat,
  onSelectFeat,
  onJumpToFeat,
  onQuickToggleSocket,
}) => {
  const noopRef = useCallback(() => {}, []);

  const { pairedRows, legendaryOverrides } = useMemo(() => {
    const specialists = nodes
      .filter((n) => n.feat.isSpecialistStance && !n.feat.isBespokeOverride)
      .sort((a, b) =>
        (a.feat.nodeCode || a.feat.id).localeCompare(
          b.feat.nodeCode || b.feat.id,
          undefined,
          { numeric: true }
        )
      );

    const paired = specialists.map((spec) => {
      const gmMeta = GRANDMASTER_BY_SPECIALIST_FEAT_ID[spec.feat.id];
      const gmNode = gmMeta ? allNodeById.get(gmMeta.featId) || null : null;
      const incoming = graph.edgesByTarget.get(spec.feat.id) || [];
      const prereqNodes = incoming
        .map((e) => ({ node: allNodeById.get(e.fromId), kind: e.kind }))
        .filter(
          (entry): entry is { node: EnrichedFeatNode; kind: FeatEdgeKind } =>
            Boolean(entry.node)
        );
      return { spec, gmNode, prereqNodes };
    });

    const bespoke = nodes.filter((n) => Boolean(n.feat.isBespokeOverride));
    return { pairedRows: paired, legendaryOverrides: bespoke };
  }, [nodes, allNodeById, graph.edgesByTarget]);

  const hasFocus = lineage.focusId !== null;

  return (
    <div className="p-3 space-y-3 overflow-x-auto">
      {/* Column Header */}
      <div className="min-w-[660px] grid grid-cols-[175px_24px_1fr_24px_1fr] items-center gap-1 pb-1.5 border-b border-[#1e293b] text-[11px] font-bold">
        <span className="text-[#38bdf8]">Tier III Martial Gate</span>
        <span />
        <span className="text-[#fde047]">
          Tier IV Specialist Codex · 2G (Rule P-11: Max 1)
        </span>
        <span />
        <span className="text-[#c084fc]">
          Tier V Grandmaster Capstone · 3G (Rule P-03: Max 2)
        </span>
      </div>

      {/* 18 Paired Doctrine Flows */}
      <div className="min-w-[660px] space-y-2">
        {pairedRows.map(({ spec, gmNode, prereqNodes }) => {
          const isRowFocused =
            !hasFocus ||
            lineage.focusId === spec.feat.id ||
            (gmNode && lineage.focusId === gmNode.feat.id) ||
            lineage.upstreamIds.has(spec.feat.id) ||
            lineage.downstreamIds.has(spec.feat.id) ||
            (gmNode &&
              (lineage.upstreamIds.has(gmNode.feat.id) ||
                lineage.downstreamIds.has(gmNode.feat.id)));

          const stanceMeta = SPECIALIST_STANCE_BY_FEAT_ID[spec.feat.id];
          const link1Color = spec.chainEval.met ? '#4ade80' : '#fbbf24';
          const link2Color = spec.isEquipped
            ? gmNode?.isEquipped
              ? '#fde047'
              : '#38bdf8'
            : '#475569';

          return (
            <div
              key={spec.feat.id}
              className={`grid grid-cols-[175px_24px_1fr_24px_1fr] items-center gap-1 transition-opacity duration-150 ${
                isRowFocused ? 'opacity-100' : 'opacity-30'
              }`}
            >
              {/* Column 1: Clickable Tier III Martial Gate */}
              <div className="flex flex-col gap-1">
                {prereqNodes.length > 0 ? (
                  prereqNodes.map(({ node: pNode, kind }) => (
                    <button
                      key={`${spec.feat.id}-gate-${pNode.feat.id}`}
                      type="button"
                      onMouseEnter={() => onHoverFeat(pNode.feat.id)}
                      onMouseLeave={() => onHoverFeat(null)}
                      onClick={() => {
                        soundSystem.playSelect();
                        onJumpToFeat(pNode.feat.id);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-sm border cursor-pointer transition-colors ${
                        pNode.isEquipped
                          ? 'bg-[#071f17] border-emerald-500/50 text-emerald-200 hover:border-emerald-400'
                          : 'bg-[#171208] border-amber-500/40 text-amber-200 hover:border-amber-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-mono font-bold">
                        <span>
                          {kind === 'or' ? 'OR ' : ''}
                          {pNode.feat.nodeCode}
                        </span>
                        <span>{pNode.isEquipped ? '✓ Met' : 'Jump ↗'}</span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#f1f5f9] truncate mt-0.5">
                        {pNode.feat.name}
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="px-2.5 py-2 rounded-sm border border-[#1e293b] bg-[#080d16] text-[10px] text-[#94a3b8]">
                    <div className="font-mono font-bold text-[#cbd5e1]">Direct Tier IV</div>
                    <div className="truncate mt-0.5">
                      {stanceMeta?.requiredEquipmentLabel || spec.feat.requiredEquipment}
                    </div>
                  </div>
                )}
              </div>

              {/* Arrow 1: Tier III -> Tier IV */}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 16"
                className="w-6 h-4 shrink-0"
              >
                <line
                  x1="0"
                  y1="8"
                  x2="18"
                  y2="8"
                  stroke={link1Color}
                  strokeWidth="2"
                />
                <polyline
                  points="14,4 20,8 14,12"
                  fill="none"
                  stroke={link1Color}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {/* Column 2: Tier IV Specialist Codex Card */}
              <FeatTreeNodeCard
                node={spec}
                allNodeById={allNodeById}
                externalIncomingEdges={[]}
                isSelected={selectedFeatId === spec.feat.id}
                lineage={lineage}
                activeStanceFeatId={activeStanceFeatId}
                registerCardRef={noopRef}
                onHoverFeat={onHoverFeat}
                onSelectFeat={onSelectFeat}
                onJumpToFeat={onJumpToFeat}
                onQuickToggleSocket={onQuickToggleSocket}
              />

              {/* Arrow 2: Tier IV -> Tier V Grandmaster */}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 16"
                className="w-6 h-4 shrink-0"
              >
                <line
                  x1="0"
                  y1="8"
                  x2="18"
                  y2="8"
                  stroke={link2Color}
                  strokeWidth="2"
                />
                <polyline
                  points="14,4 20,8 14,12"
                  fill="none"
                  stroke={link2Color}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {/* Column 3: Tier V Grandmaster Capstone Card */}
              {gmNode ? (
                <FeatTreeNodeCard
                  node={gmNode}
                  allNodeById={allNodeById}
                  externalIncomingEdges={[]}
                  isSelected={selectedFeatId === gmNode.feat.id}
                  lineage={lineage}
                  activeStanceFeatId={activeStanceFeatId}
                  registerCardRef={noopRef}
                  onHoverFeat={onHoverFeat}
                  onSelectFeat={onSelectFeat}
                  onJumpToFeat={onJumpToFeat}
                  onQuickToggleSocket={onQuickToggleSocket}
                />
              ) : (
                <div className="px-3 py-2 rounded-sm border border-[#1e293b] text-[11px] text-[#64748b]">
                  Standalone Specialist
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 0-Slot Legendary Weapon Overrides */}
      {legendaryOverrides.length > 0 && (
        <div className="min-w-[660px] pt-3 border-t border-[#1e293b] space-y-2">
          <div className="text-[11px] font-bold text-amber-300">
            Intrinsic Legendary Overrides (0 Feat Slots · 0 Gems · Equip Weapon to Activate)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {legendaryOverrides.map((legNode) => (
              <FeatTreeNodeCard
                key={legNode.feat.id}
                node={legNode}
                allNodeById={allNodeById}
                externalIncomingEdges={[]}
                isSelected={selectedFeatId === legNode.feat.id}
                lineage={lineage}
                activeStanceFeatId={activeStanceFeatId}
                registerCardRef={noopRef}
                onHoverFeat={onHoverFeat}
                onSelectFeat={onSelectFeat}
                onJumpToFeat={onJumpToFeat}
                onQuickToggleSocket={onQuickToggleSocket}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
