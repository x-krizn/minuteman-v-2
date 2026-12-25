/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { getEnemyDefinition } from '../../database/enemies';
import { getWeaponDefinition } from '../../database/equipment/weapons';
import {
  avalon as AVALON_SPRITE_BASE64,
  gorgon_aegis as GORGON_AEGIS_SPRITE_BASE64,
} from '../../database/equipment/weapons/base_sprites';
import {
  findHardwareItemByNameOrId,
  GEMSTONE_REGISTRY,
  getEquipmentMaxModSlots,
  getWeaponComponentSlots,
  getWeaponGemVisuals,
  getWeaponSubtypeInfo,
  parseEquipmentInstanceId,
} from '../../database/progression';
import { LOCAL_ROOM_REGISTRY } from '../../database/world';
import {
  DOODAD_CELLS,
  DOODADS_01_BASE64,
} from '../../database/world/global/biomes/general/tiles/doodads_atlas';
import {
  computePlayerWeightRecoveryProfile,
  drawCompositePlayerMech,
  drawEnemyModelPreview,
  drawHardwarePartSpritePreview,
  resolveSpriteStripSliceCoords,
  subscribeToMechSpriteLoad,
  subscribeToSpriteAtlasLoad,
} from '../../systems';
import { GemId, OrionDir, OrionGlidePhase, OrionState, TraitLine } from '../../types';

const satchelSpriteImageCache = new Map<string, HTMLImageElement>();

function getOrLoadSatchelSpriteImage(
  base64: string,
  onReady: (img: HTMLImageElement) => void,
  onError?: () => void
): void {
  const dataUri = base64.startsWith('data:image/')
    ? base64
    : `data:image/png;base64,${base64}`;
  const cached = satchelSpriteImageCache.get(dataUri);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    onReady(cached);
    return;
  }
  const img = new Image();
  img.onload = () => {
    satchelSpriteImageCache.set(dataUri, img);
    onReady(img);
  };
  if (onError) {
    img.onerror = onError;
  }
  img.src = dataUri;
}

/** Ordered list of all 6 Starting Loadout Kit trait identifiers (`v0.8`). */
export const ALL_TRAIT_LINES: TraitLine[] = [
  'Warrior',
  'Marauder',
  'Guardian',
  'Rogue',
  'Wizard',
  'Cleric',
];

/** Equipment and action-binding slot keys editable inside the Pilot Satchel (`[SELECT]`). */
export type EditableLoadoutSlot =
  | 'slot1'
  | 'slot2'
  | 'slot3'
  | 'head'
  | 'optics'
  | 'sensoryA'
  | 'sensoryB'
  | 'arms'
  | 'actuators'
  | 'legs'
  | 'plating'
  | 'reactor'
  | 'reactorStorage'
  | 'reactorDischarge'
  | 'reactorLoader'
  | 'mod_ranged'
  | 'mod_melee'
  | 'mod_mobility'
  | 'bind_l'
  | 'bind_r'
  | 'bind_b';

/** Category filter tabs for the Pilot Satchel equipment & consumable inventory view. */
export type EquipmentInventoryCategory =
  | 'all'
  | 'weapon'
  | 'auxiliary'
  | 'hardware'
  | 'mod'
  | 'consumable';

/**
 * Renders a `16x16` pixel-art icon sliced from a Base64 sprite sheet at `(col, row)`.
 * Supports both HUD modes inside the React Pilot Satchel overlay.
 */
export const SpriteCanvasIcon: React.FC<{
  base64?: string;
  col?: number;
  row?: number;
  cellWidth?: number;
  cellHeight?: number;
  sizeClass?: string;
}> = ({ base64, col = 0, row = 0, cellWidth = 16, cellHeight = 16, sizeClass = 'w-4 h-4' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs || !base64) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 16, 16);
    const dataUri = base64.startsWith('data:image/')
      ? base64
      : `data:image/png;base64,${base64}`;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, 16, 16);
      ctx.imageSmoothingEnabled = false;
      const { srcX, srcY } = resolveSpriteStripSliceCoords(
        img.naturalWidth || img.width,
        img.naturalHeight || img.height,
        col,
        row,
        cellWidth,
        cellHeight
      );
      ctx.drawImage(
        img,
        srcX,
        srcY,
        cellWidth,
        cellHeight,
        0,
        0,
        16,
        16
      );
    };
    img.src = dataUri;
  }, [base64, col, row, cellWidth, cellHeight]);

  if (!base64) return null;
  return (
    <canvas
      ref={canvasRef}
      width={16}
      height={16}
      className={`${sizeClass} shrink-0 [image-rendering:pixelated]`}
    />
  );
};

interface ShowcaseKeyframe {
  phase: OrionGlidePhase;
  frame: 0 | 1 | 2 | 3;
  durationSec: number;
}

function buildGlideShowcaseTimeline(
  recoveryFrames: Array<0 | 1 | 2 | 3>,
  winddownStepSec: number
): ShowcaseKeyframe[] {
  return [
    // 1. Grounded Idle (Frame 1 / Col 0)
    { phase: 'idle', frame: 0, durationSec: 0.55 },
    // 2. Magic-Current Glide Windup (Frames 2 -> 3 -> 4 / Cols 1 -> 2 -> 3)
    { phase: 'windup', frame: 1, durationSec: 0.11 },
    { phase: 'windup', frame: 2, durationSec: 0.11 },
    { phase: 'windup', frame: 3, durationSec: 0.11 },
    // 3. Sustained Glide: return to Frame 3 (Col 2) with off-count shifts to Frame 2 (Col 1)
    { phase: 'glide', frame: 2, durationSec: 0.18 },
    { phase: 'glide', frame: 2, durationSec: 0.15 },
    { phase: 'glide', frame: 1, durationSec: 0.11 },
    { phase: 'glide', frame: 2, durationSec: 0.20 },
    { phase: 'glide', frame: 1, durationSec: 0.10 },
    { phase: 'glide', frame: 2, durationSec: 0.18 },
    // 4. Boost Surge (Frame 4 / Col 3) -> Return to Frame 3 (Col 2)
    { phase: 'boost', frame: 3, durationSec: 0.28 },
    { phase: 'glide', frame: 2, durationSec: 0.18 },
    // 5. Weight-Scaled Wind-Down Recovery (Frames 3 -> 2 -> 1)
    ...recoveryFrames.map((col) => ({
      phase: 'winddown' as OrionGlidePhase,
      frame: col,
      durationSec: winddownStepSec * 1.15,
    })),
  ];
}

const PREVIEW_DIRS: OrionDir[] = ['S', 'E', 'N', 'W'];

/**
 * High-resolution (`128x128` internal canvas) equipment schematic & artwork renderer.
 * Draws high-resolution vector technical schematics, upscaled sprite artwork, anatomical mod slot
 * callout markers, and socketed gemstone indicators for any weapon, auxiliary, or hardware piece.
 * Supports both HUD modes inside the Pilot Satchel (`LOADOUT` Mech Doll & `ARMORY` Workbench).
 */
export const HighResEquipmentArtCanvas: React.FC<{
  state: OrionState;
  itemIdOrName: string | null | undefined;
  slotHint?: EditableLoadoutSlot;
  sizeClass?: string;
  highlightedModSlotIndex?: number | null;
}> = ({
  state,
  itemIdOrName,
  slotHint,
  sizeClass = 'w-20 h-20',
  highlightedModSlotIndex = null,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const W = 128;
    const H = 128;
    ctx.clearRect(0, 0, W, H);

    // 1. High-resolution blueprint background & grid
    const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 8, W / 2, H / 2, 72);
    bgGrad.addColorStop(0, '#0c192c');
    bgGrad.addColorStop(1, '#040811');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.lineWidth = 1;
    for (let x = 16; x < W; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 16; y < H; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Corner framing ticks
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = 1.5;
    const cLen = 10;
    for (const [cx, cy, dx, dy] of [
      [4, 4, 1, 1],
      [W - 4, 4, -1, 1],
      [4, H - 4, 1, -1],
      [W - 4, H - 4, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * cLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * cLen, cy);
      ctx.stroke();
    }

    if (!itemIdOrName) {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(28, 28, 72, 72);
      ctx.setLineDash([]);
      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('EMPTY HARDPOINT', W / 2, H / 2 + 3);
      return;
    }

    const { baseId, slotGems, installedGems } = parseEquipmentInstanceId(itemIdOrName);
    const wDef = getWeaponDefinition(itemIdOrName);
    const hwDef = !wDef ? findHardwareItemByNameOrId(itemIdOrName) : undefined;
    const maxSlots = getEquipmentMaxModSlots(itemIdOrName);
    const primaryGem: GemId | null = installedGems[0] || null;
    const primaryGemColor = primaryGem ? GEMSTONE_REGISTRY[primaryGem]?.hexColor : null;

    // Helper to draw socketed gem nodes & component callouts
    const drawModSlotNodes = (slotLabels: string[]) => {
      const nodePositions: Array<[number, number]> =
        maxSlots === 1
          ? [[64, 108]]
          : maxSlots === 2
            ? [
                [42, 108],
                [86, 108],
              ]
            : [
                [28, 108],
                [64, 108],
                [100, 108],
              ];

      for (let i = 0; i < maxSlots; i++) {
        const [nx, ny] = nodePositions[i] || [64, 108];
        const gemId = slotGems[i] || null;
        const gemInfo = gemId ? GEMSTONE_REGISTRY[gemId] : null;
        const isHighlighted = highlightedModSlotIndex === i;

        // Callout line to schematic center
        ctx.strokeStyle = gemInfo
          ? `${gemInfo.hexColor}88`
          : isHighlighted
            ? '#fde047aa'
            : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = isHighlighted ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(nx, ny - 8);
        ctx.lineTo(44 + i * 20, 66);
        ctx.stroke();

        // Slot pill box
        ctx.fillStyle = gemInfo ? '#0f172a' : '#090d14';
        ctx.strokeStyle = isHighlighted
          ? '#fde047'
          : gemInfo
            ? gemInfo.hexColor
            : 'rgba(100, 116, 139, 0.5)';
        ctx.lineWidth = isHighlighted ? 1.75 : 1.2;
        ctx.beginPath();
        ctx.roundRect(nx - 15, ny - 8, 30, 14, 2);
        ctx.fill();
        ctx.stroke();

        // Gem diamond pip + slot label
        ctx.fillStyle = gemInfo ? gemInfo.hexColor : '#64748b';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        const shortSlot = (slotLabels[i] || `S${i + 1}`).slice(0, 4).toUpperCase();
        ctx.fillText(gemInfo ? `◆${shortSlot}` : `◇${shortSlot}`, nx, ny + 1.5);
      }
    };

    if (wDef) {
      const gemVis = getWeaponGemVisuals(state, itemIdOrName);
      const stInfo = getWeaponSubtypeInfo(baseId);
      const installedRelic =
        state.equipmentSlots?.installedLoreBoundRelics?.[baseId] ||
        state.equipmentSlots?.installedLoreBoundRelics?.[itemIdOrName];
      const isGorgonAegis = baseId === 'leg_aegis' && installedRelic === 'medusas_head';
      const isExcaliburAvalon =
        baseId === 'leg_excalibur' && installedRelic === 'scabbard_of_avalon';
      const isFlameBlade = baseId === 'leg_lake_of_fire_knife';
      const accentColor = isGorgonAegis
        ? '#22c55e'
        : isExcaliburAvalon
          ? '#fbbf24'
          : primaryGemColor || gemVis.color || '#38bdf8';
      const compSlots = getWeaponComponentSlots(baseId);
      const strip = isGorgonAegis
        ? GORGON_AEGIS_SPRITE_BASE64
        : wDef.variantStripBase64 ||
          wDef.hardpointSprite?.base64 ||
          wDef.iconSprite?.base64;

      const drawChromeAndNodes = () => {
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 7.5px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(stInfo.functionalType.toUpperCase().slice(0, 18), 8, 13);
        drawModSlotNodes(compSlots);
      };

      const drawVectorPreRenderFallback = () => {
        ctx.save();
        ctx.translate(W / 2, 52);
        drawFunctionalWeaponShape(
          ctx,
          stInfo.category,
          stInfo.functionalType,
          accentColor,
          stInfo.variantSubtype
        );
        ctx.restore();
        drawChromeAndNodes();
      };

      if (strip) {
        getOrLoadSatchelSpriteImage(
          strip,
          (img) => {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.shadowColor = isFlameBlade ? '#020203' : accentColor;
            ctx.shadowBlur = isExcaliburAvalon || isGorgonAegis ? 16 : 10;
            const cellW = wDef.hardpointSprite?.cellWidth || 16;
            const cellH = wDef.hardpointSprite?.cellHeight || 16;
            const defaultRow = !gemVis.gemId ? (wDef.hardpointSprite?.row ?? 0) : 0;
            const { srcX, srcY } = resolveSpriteStripSliceCoords(
              img.naturalWidth || img.width,
              img.naturalHeight || img.height,
              gemVis.colIndex,
              defaultRow,
              cellW,
              cellH
            );
            if (isFlameBlade) {
              // Near-black silhouette outline + crimson ember halo
              for (const [ox, oy] of [
                [-2, 0],
                [2, 0],
                [0, -2],
                [0, 2],
              ]) {
                ctx.drawImage(img, srcX, srcY, cellW, cellH, W / 2 - 32 + ox, 20 + oy, 64, 64);
              }
              ctx.shadowColor = '#dc2626';
              ctx.shadowBlur = 12;
            }
            // Render actual pixel-art weapon asset centered at 4x crisp scale (64x64)
            ctx.drawImage(img, srcX, srcY, cellW, cellH, W / 2 - 32, 20, 64, 64);

            if (isExcaliburAvalon) {
              // Golden emissive particles + Avalon scabbard companion preview
              ctx.fillStyle = '#fef08a';
              for (const [px, py] of [
                [34, 28],
                [92, 34],
                [38, 72],
                [88, 68],
              ]) {
                ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
              }
              getOrLoadSatchelSpriteImage(AVALON_SPRITE_BASE64, (avImg) => {
                ctx.save();
                ctx.imageSmoothingEnabled = false;
                ctx.shadowColor = '#fbbf24';
                ctx.shadowBlur = 8;
                ctx.drawImage(avImg, 0, 0, 16, 16, W - 36, 54, 28, 28);
                ctx.restore();
              });
            }
            ctx.restore();
            drawChromeAndNodes();
          },
          drawVectorPreRenderFallback
        );
      } else {
        drawVectorPreRenderFallback();
      }
      return;
    }

    if (hwDef) {
      const slot = hwDef.slot || slotHint || 'plating';
      const accentColor =
        primaryGemColor ||
        hwDef.spriteTheme?.reactorGlowColor ||
        hwDef.spriteTheme?.visorColor ||
        hwDef.spriteTheme?.trimColor ||
        (hwDef.reactorFamily === 'Ichor'
          ? '#fb7185'
          : hwDef.reactorFamily === 'Mana'
            ? '#38bdf8'
            : hwDef.reactorFamily === 'Ether'
              ? '#c084fc'
              : '#38bdf8');
      const baseColor =
        hwDef.spriteTheme?.baseArmorColor ||
        hwDef.spriteTheme?.helmColor ||
        hwDef.spriteTheme?.armColor ||
        hwDef.spriteTheme?.legColor ||
        '#334155';

      // Tier 1: Render actual in-game 16x16 pixel-art part asset first (Head, Frame Plating, Arms, Legs)
      const drewActualHardwareSprite = drawHardwarePartSpritePreview(
        ctx,
        slot,
        hwDef,
        W / 2 - 32,
        22,
        64,
        64
      );

      // Tier 2 (Fallback): Pre-rendered vector technical schematic when no pixel-art part sprite applies
      if (!drewActualHardwareSprite) {
        ctx.save();
        ctx.translate(W / 2, 54);
        ctx.fillStyle = `${baseColor}88`;
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2;

        if (slot === 'head') {
          ctx.beginPath();
          ctx.moveTo(-24, 16);
          ctx.lineTo(-26, -6);
          ctx.quadraticCurveTo(-24, -28, 0, -30);
          ctx.quadraticCurveTo(24, -28, 26, -6);
          ctx.lineTo(24, 16);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = accentColor;
          ctx.fillRect(-16, -6, 32, 7);
          ctx.beginPath();
          ctx.moveTo(0, -34);
          ctx.lineTo(-5, -18);
          ctx.lineTo(5, -18);
          ctx.closePath();
          ctx.fill();
        } else if (slot === 'plating') {
          ctx.beginPath();
          ctx.moveTo(-32, -22);
          ctx.lineTo(32, -22);
          ctx.lineTo(26, 24);
          ctx.lineTo(0, 30);
          ctx.lineTo(-26, 24);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(0, -2, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `${accentColor}aa`;
          ctx.beginPath();
          ctx.arc(0, -2, 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (slot === 'arms') {
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.roundRect(dir * 18 - 11, -24, 22, 46, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = accentColor;
            ctx.fillRect(dir * 18 - 7, -4, 14, 5);
            ctx.fillStyle = `${baseColor}88`;
          }
        } else if (slot === 'legs') {
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.roundRect(dir * 15 - 9, -24, 18, 48, 3);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = accentColor;
            ctx.fillRect(dir * 15 - 6, -6, 12, 4);
            ctx.fillStyle = `${baseColor}88`;
          }
        } else if (slot === 'reactor') {
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = accentColor;
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (slot === 'actuators') {
          ctx.beginPath();
          ctx.arc(-12, -6, 14, 0, Math.PI * 2);
          ctx.arc(12, 8, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(-12, -6);
          ctx.lineTo(12, 8);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.roundRect(-28, -18, 56, 36, 8);
          ctx.fill();
          ctx.stroke();
          for (const lx of [-14, 0, 14]) {
            ctx.fillStyle = accentColor;
            ctx.beginPath();
            ctx.arc(lx, 0, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 7.5px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(hwDef.canonicalSlotLabel.toUpperCase().slice(0, 22), 8, 13);

      const gemSlotLabels = Array.from({ length: maxSlots }, (_, i) => `G${i + 1}`);
      drawModSlotNodes(gemSlotLabels);
    }
  }, [state, itemIdOrName, slotHint, highlightedModSlotIndex]);

  return (
    <div
      className={`relative ${sizeClass} shrink-0 bg-[#040811] border border-[#38bdf8]/40 rounded-xs overflow-hidden shadow-inner`}
    >
      <canvas ref={canvasRef} width={128} height={128} className="w-full h-full block" />
    </div>
  );
};

/**
 * Interactive high-resolution central Mech Doll canvas (`160x180` internal resolution)
 * for the `LOADOUT` screen. Renders the composite mech at high magnification with anatomical
 * hardpoint callout rings (`Head`, `Torso`, `Arms`, `Legs`, `Main Hand`, `Side Hand`, `Aux`)
 * and directional/frame inspection controls.
 */
export const HighResMechDollCanvas: React.FC<{
  state: OrionState;
  selectedSlot: EditableLoadoutSlot | null;
  hoveredSlot: EditableLoadoutSlot | null;
  onSelectSlot?: (slot: EditableLoadoutSlot) => void;
}> = ({ state, selectedSlot, hoveredSlot }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewDirIdx, setPreviewDirIdx] = useState<number>(0);
  const [pausedFrame, setPausedFrame] = useState<0 | 1 | 2 | 3 | null>(0);

  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    const weightProfile = computePlayerWeightRecoveryProfile(state);
    const timeline = buildGlideShowcaseTimeline(
      weightProfile.recoveryFrames,
      weightProfile.winddownStepSec
    );
    const totalCycleSec = timeline.reduce((acc, k) => acc + k.durationSec, 0);
    const activeDir = PREVIEW_DIRS[previewDirIdx % PREVIEW_DIRS.length] || 'S';

    const resolveShowcaseStep = (tSec: number): ShowcaseKeyframe => {
      if (pausedFrame !== null) {
        const pausedPhase: OrionGlidePhase =
          pausedFrame === 0
            ? 'idle'
            : pausedFrame === 1
              ? 'windup'
              : pausedFrame === 2
                ? 'glide'
                : 'boost';
        return { phase: pausedPhase, frame: pausedFrame, durationSec: 1 };
      }
      let cursor = tSec % totalCycleSec;
      for (const kf of timeline) {
        if (cursor < kf.durationSec) return kf;
        cursor -= kf.durationSec;
      }
      return timeline[0];
    };

    const renderDoll = (nowMs?: number) => {
      const cvs = canvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      const W = 160;
      const H = 180;
      const tSec =
        typeof nowMs === 'number'
          ? nowMs / 1000
          : typeof performance !== 'undefined'
            ? performance.now() / 1000
            : state.t || 0;

      ctx.clearRect(0, 0, W, H);

      // 1. Hangar gantry background & radial schematic grid
      const bgGrad = ctx.createRadialGradient(W / 2, H / 2 - 6, 10, W / 2, H / 2, 95);
      bgGrad.addColorStop(0, '#0f233f');
      bgGrad.addColorStop(0.65, '#071120');
      bgGrad.addColorStop(1, '#030710');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 20; x < W; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 20; y < H; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Pedestal platform rings
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(W / 2, 138, 52, 16, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(W / 2, 138, 36, 10, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 2. Render 32x32 mech onto offscreen canvas and scale 3.5x (112x112) crisp pixelated
      const step = resolveShowcaseStep(tSec);
      const off = document.createElement('canvas');
      off.width = 32;
      off.height = 32;
      const offCtx = off.getContext('2d');
      if (offCtx) {
        offCtx.imageSmoothingEnabled = false;
        drawCompositePlayerMech(offCtx, state, 16, 26, tSec, {
          dir: activeDir,
          overrideFrame: step.frame,
        });
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, 32, 32, W / 2 - 56, 28, 112, 112);
        ctx.restore();
      }

      // 3. Highlight active/hovered anatomical zone on the Mech Doll
      const focusSlot = hoveredSlot || selectedSlot;
      if (focusSlot) {
        const zoneCoords: Record<string, { x: number; y: number; r: number; color: string; label: string }> = {
          head: { x: W / 2, y: 58, r: 18, color: '#38bdf8', label: 'DOME / HEAD' },
          optics: { x: W / 2, y: 58, r: 16, color: '#38bdf8', label: 'HEAD OPTICS' },
          sensoryA: { x: W / 2, y: 58, r: 16, color: '#38bdf8', label: 'SENSORY A' },
          sensoryB: { x: W / 2, y: 58, r: 16, color: '#38bdf8', label: 'SENSORY B' },
          plating: { x: W / 2, y: 86, r: 22, color: '#a855f7', label: 'FRAME PLATING' },
          reactor: { x: W / 2, y: 86, r: 16, color: '#c084fc', label: 'REACTOR CORE' },
          arms: { x: W / 2 - 22, y: 84, r: 18, color: '#fb923c', label: 'ARMS / APERTURE' },
          actuators: { x: W / 2 - 22, y: 84, r: 16, color: '#fb923c', label: 'ACTUATORS' },
          legs: { x: W / 2, y: 116, r: 20, color: '#4ade80', label: 'LEGS / STRIDERS' },
          slot1: { x: W / 2 + 26, y: 86, r: 20, color: '#fde047', label: 'MAIN HAND [R]' },
          slot2: { x: W / 2 - 26, y: 88, r: 20, color: '#38bdf8', label: 'SIDE HAND [L]' },
          slot3: { x: W / 2 + 18, y: 62, r: 18, color: '#c084fc', label: 'AUXILIARY [BACK]' },
          bind_l: { x: W / 2 + 26, y: 86, r: 16, color: '#fde047', label: 'L [Q] LONG-PRESS' },
          bind_r: { x: W / 2 - 26, y: 88, r: 16, color: '#38bdf8', label: 'R [E] SHOULDER' },
        };
        const z = zoneCoords[focusSlot];
        if (z) {
          ctx.save();
          ctx.strokeStyle = z.color;
          ctx.lineWidth = 1.75;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
          ctx.fillRect(8, 6, W - 16, 14);
          ctx.fillStyle = z.color;
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`TARGET HARDPOINT: ${z.label}`, W / 2, 15.5);
          ctx.restore();
        }
      }

      // Bottom status strip
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.fillRect(0, H - 18, W, 18);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 7.5px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`FACING: ${activeDir}`, 8, H - 6.5);
      ctx.textAlign = 'right';
      ctx.fillStyle = pausedFrame !== null ? '#fde047' : '#86efac';
      ctx.fillText(
        pausedFrame !== null ? `POSE F${pausedFrame + 1}` : `LIVE GLIDE`,
        W - 8,
        H - 6.5
      );
    };

    const scheduleNextTick = () => {
      if (!cancelled && pausedFrame === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = (nowMs: number) => {
      if (cancelled) return;
      renderDoll(nowMs);
      scheduleNextTick();
    };

    renderDoll();
    scheduleNextTick();
    const unsubscribe = subscribeToMechSpriteLoad(() => renderDoll());

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      unsubscribe();
    };
  }, [state, state.equipmentSlots, selectedSlot, hoveredSlot, previewDirIdx, pausedFrame]);

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative w-40 h-44 sm:w-44 sm:h-48 bg-[#030710] border border-[#38bdf8]/50 rounded-xs overflow-hidden shadow-lg">
        <canvas ref={canvasRef} width={160} height={180} className="w-full h-full block" />
      </div>
      <div className="flex items-center gap-1 mt-1">
        <button
          type="button"
          onClick={() => setPreviewDirIdx((prev) => (prev + 1) % PREVIEW_DIRS.length)}
          className="px-2 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#7dd3fc] border border-[#38bdf8]/40 rounded-xs text-[9px] font-bold cursor-pointer"
        >
          ↻ ROTATE VIEW ({PREVIEW_DIRS[previewDirIdx % PREVIEW_DIRS.length]})
        </button>
        <button
          type="button"
          onClick={() =>
            setPausedFrame((prev) =>
              prev === null ? 0 : prev === 3 ? null : ((prev + 1) as 0 | 1 | 2 | 3)
            )
          }
          className="px-2 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#fde047] border border-[#fde047]/40 rounded-xs text-[9px] font-bold cursor-pointer"
        >
          {pausedFrame !== null ? `▶ POSE F${pausedFrame + 1} (STEP / ANIMATE)` : '⏸ PAUSE POSE'}
        </button>
      </div>
    </div>
  );
};

/**
 * Draws a distinct, shape-accurate vector weapon silhouette centered at (0, 0) within a ~76x76 coordinate space
 * for all 72 canonical functional weapon types across the 8 weapon categories.
 */
export function drawFunctionalWeaponShape(
  ctx: CanvasRenderingContext2D,
  category: string,
  functionalType: string,
  accentColor: string,
  variantSubtype: string = 'Custom'
): void {
  const ft = functionalType.trim().toLowerCase();
  const cat = category.trim().toLowerCase();
  const isLegendary = variantSubtype === 'Legendary';
  const isMagitech = variantSubtype === 'Magitech';
  const edgeColor = isLegendary ? '#fde047' : '#e2e8f0';
  const steelFill = `${accentColor}38`;
  const haftColor = '#94a3b8';

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = accentColor;
  ctx.fillStyle = steelFill;
  ctx.lineWidth = 2;

  if (isLegendary || isMagitech) {
    ctx.save();
    ctx.strokeStyle = isLegendary ? 'rgba(253, 224, 71, 0.28)' : `${accentColor}44`;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 1. SHIELDS (Buckler, Heater, Tower, Norman, Scutum, Corona, Mote, Disc, Rhom)
  // =========================================================================
  if (cat.includes('shield')) {
    if (ft === 'buckler') {
      // Compact round dueling buckler with raised central umbo boss
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'tower') {
      // Tall rectangular heavy siege pavise / tower shield
      ctx.beginPath();
      ctx.roundRect(-20, -30, 40, 60, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-14, -24, 28, 48);
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(0, 24);
      ctx.moveTo(-14, -6);
      ctx.lineTo(14, -6);
      ctx.stroke();
    } else if (ft === 'norman') {
      // Elongated teardrop kite shield
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.quadraticCurveTo(22, -30, 20, -10);
      ctx.quadraticCurveTo(16, 14, 0, 32);
      ctx.quadraticCurveTo(-16, 14, -20, -10);
      ctx.quadraticCurveTo(-22, -30, 0, -30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(0, 24);
      ctx.moveTo(-13, -10);
      ctx.lineTo(13, -10);
      ctx.stroke();
    } else if (ft === 'scutum') {
      // Curved Roman rectangular legionary scutum with winged central boss
      ctx.beginPath();
      ctx.moveTo(-21, -26);
      ctx.quadraticCurveTo(0, -31, 21, -26);
      ctx.lineTo(21, 26);
      ctx.quadraticCurveTo(0, 31, -21, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.moveTo(-15, -12);
      ctx.lineTo(-6, -3);
      ctx.moveTo(15, -12);
      ctx.lineTo(6, -3);
      ctx.moveTo(-15, 12);
      ctx.lineTo(-6, 3);
      ctx.moveTo(15, 12);
      ctx.lineTo(6, 3);
      ctx.stroke();
    } else if (ft === 'corona') {
      // Radiant halo ring emitter shield with solar vanes
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
        ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
        ctx.stroke();
      }
    } else if (ft === 'mote') {
      // Floating arcane ward focus with orbiting diamond satellites
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      for (const [ox, oy] of [
        [0, -26],
        [24, 0],
        [0, 26],
        [-24, 0],
      ]) {
        ctx.beginPath();
        ctx.arc(ox, oy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (ft === 'disc') {
      // Bladed chakram-rimmed circular targe disc
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ft === 'rhom') {
      // Angular rhomboid prismatic lattice barrier
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(24, 0);
      ctx.lineTo(0, 30);
      ctx.lineTo(-24, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 18);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.stroke();
    } else {
      // Classic Heater crest shield
      ctx.beginPath();
      ctx.moveTo(-22, -24);
      ctx.lineTo(22, -24);
      ctx.lineTo(20, 2);
      ctx.quadraticCurveTo(14, 22, 0, 30);
      ctx.quadraticCurveTo(-14, 22, -20, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 22);
      ctx.moveTo(-14, -4);
      ctx.lineTo(14, -4);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 2. BOWS (Self, Short, Flat, Recurve, Reflex, Composite, Long, Compound, Great Bow)
  // =========================================================================
  if (cat.includes('bow')) {
    const drawArrow = (len: number) => {
      ctx.save();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      // Arrowhead
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(len + 6, 0);
      ctx.lineTo(len - 3, -4);
      ctx.lineTo(len - 3, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    if (ft === 'short bow') {
      ctx.beginPath();
      ctx.moveTo(-6, -21);
      ctx.quadraticCurveTo(14, 0, -6, 21);
      ctx.stroke();
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-6, -21);
      ctx.lineTo(-6, 21);
      ctx.stroke();
      drawArrow(18);
    } else if (ft === 'flat bow') {
      // Wide-limb flatbow
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-8, -28);
      ctx.quadraticCurveTo(15, 0, -8, 28);
      ctx.stroke();
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, -28);
      ctx.lineTo(-8, 28);
      ctx.stroke();
      drawArrow(22);
    } else if (ft === 'recurve bow' || ft === 'reflex bow' || ft === 'composite bow') {
      const deep = ft === 'reflex bow' ? 22 : 16;
      ctx.beginPath();
      ctx.moveTo(-10, -28);
      ctx.quadraticCurveTo(-18, -24, -4, -14);
      ctx.quadraticCurveTo(deep, 0, -4, 14);
      ctx.quadraticCurveTo(-18, 24, -10, 28);
      ctx.stroke();
      if (ft === 'composite bow') {
        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(3, -7);
        ctx.lineTo(3, 7);
        ctx.stroke();
      }
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-10, -28);
      ctx.lineTo(-10, 28);
      ctx.stroke();
      drawArrow(23);
    } else if (ft === 'compound bow') {
      // Eccentric pulley cams + twin cables
      ctx.beginPath();
      ctx.moveTo(-6, -26);
      ctx.lineTo(10, -14);
      ctx.lineTo(10, 14);
      ctx.lineTo(-6, 26);
      ctx.stroke();
      ctx.fillStyle = edgeColor;
      ctx.beginPath();
      ctx.arc(-6, -26, 4, 0, Math.PI * 2);
      ctx.arc(-6, 26, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.lineTo(-8, 26);
      ctx.moveTo(-4, -26);
      ctx.lineTo(6, 14);
      ctx.moveTo(-4, 26);
      ctx.lineTo(6, -14);
      ctx.stroke();
      drawArrow(24);
    } else if (ft === 'great bow') {
      // Massive siege greatbow with heavy stabilizer fins
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, -34);
      ctx.quadraticCurveTo(22, 0, -12, 34);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(6, -16);
      ctx.lineTo(18, -22);
      ctx.moveTo(6, 16);
      ctx.lineTo(18, 22);
      ctx.stroke();
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-12, -34);
      ctx.lineTo(-12, 34);
      ctx.stroke();
      drawArrow(28);
    } else if (ft === 'long bow') {
      // Tall 2H warbow
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-10, -33);
      ctx.quadraticCurveTo(18, 0, -10, 33);
      ctx.stroke();
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-10, -33);
      ctx.lineTo(-10, 33);
      ctx.stroke();
      drawArrow(25);
    } else {
      // Self Bow simple D-stave
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.quadraticCurveTo(14, 0, -8, 26);
      ctx.stroke();
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.lineTo(-8, 26);
      ctx.stroke();
      drawArrow(20);
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 3. CASTERS (Bolt, Beam, Arc, Pulse, Wave, Blast, Nova, Meteoric, Stellar Caster)
  // =========================================================================
  if (cat.includes('caster')) {
    if (ft === 'bolt caster') {
      // Compact 1H repeating crossbow/bolter pistol with prod arms
      ctx.beginPath();
      ctx.roundRect(-22, -6, 32, 10, 2);
      ctx.fill();
      ctx.stroke();
      // Grip
      ctx.beginPath();
      ctx.moveTo(-12, 4);
      ctx.lineTo(-18, 18);
      ctx.lineTo(-10, 18);
      ctx.lineTo(-6, 4);
      ctx.fill();
      ctx.stroke();
      // Crossbow prod fins at muzzle
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(8, -18);
      ctx.quadraticCurveTo(18, 0, 8, 18);
      ctx.moveTo(10, -2);
      ctx.lineTo(24, -2);
      ctx.stroke();
    } else if (ft === 'beam caster') {
      // Long precision collimated focal-lens rifle
      ctx.beginPath();
      ctx.roundRect(-34, -5, 38, 10, 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.lineTo(34, -2);
      ctx.moveTo(4, 2);
      ctx.lineTo(34, 2);
      ctx.stroke();
      // Focusing lens rings along barrel
      ctx.strokeStyle = edgeColor;
      for (const rx of [12, 20, 28]) {
        ctx.beginPath();
        ctx.moveTo(rx, -7);
        ctx.lineTo(rx, 7);
        ctx.stroke();
      }
      // Scope & grip
      ctx.strokeRect(-18, -11, 16, 4);
      ctx.beginPath();
      ctx.moveTo(-20, 5);
      ctx.lineTo(-26, 17);
      ctx.stroke();
    } else if (ft === 'arc caster') {
      // Twin-prong Tesla fork lightning projector
      ctx.beginPath();
      ctx.roundRect(-28, -7, 32, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4, -6);
      ctx.lineTo(28, -11);
      ctx.moveTo(4, 6);
      ctx.lineTo(28, 11);
      ctx.stroke();
      // Arcing bolt between prongs
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(24, -9);
      ctx.lineTo(19, -2);
      ctx.lineTo(26, 2);
      ctx.lineTo(24, 9);
      ctx.stroke();
    } else if (ft === 'pulse caster') {
      // Compact bullpup carbine with under-slung drum resonator
      ctx.beginPath();
      ctx.roundRect(-26, -7, 42, 11, 2);
      ctx.fill();
      ctx.stroke();
      // Drum chamber
      ctx.fillStyle = `${edgeColor}33`;
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.arc(-2, 10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Short muzzle shroud
      ctx.beginPath();
      ctx.rect(16, -5, 10, 7);
      ctx.stroke();
    } else if (ft === 'wave caster') {
      // Wide crescent acoustic/aether wave dish emitter
      ctx.beginPath();
      ctx.roundRect(-28, -6, 34, 12, 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(8, 0, 14, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(15, 0, 18, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();
    } else if (ft === 'blast caster') {
      // Heavy large-bore breach mortar / scatter-cannon
      ctx.beginPath();
      ctx.roundRect(-30, -9, 34, 18, 3);
      ctx.fill();
      ctx.stroke();
      // Wide flared bombard barrel
      ctx.beginPath();
      ctx.moveTo(4, -7);
      ctx.lineTo(28, -12);
      ctx.lineTo(28, 12);
      ctx.lineTo(4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(-16, 9);
      ctx.lineTo(-22, 22);
      ctx.stroke();
    } else if (ft === 'nova caster') {
      // Multi-barrel rotary star-core projector
      ctx.beginPath();
      ctx.roundRect(-30, -8, 32, 16, 3);
      ctx.fill();
      ctx.stroke();
      // Star core + tri-barrel cluster
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.arc(-8, 0, 6, 0, Math.PI * 2);
      ctx.moveTo(2, -6);
      ctx.lineTo(28, -6);
      ctx.moveTo(2, 0);
      ctx.lineTo(32, 0);
      ctx.moveTo(2, 6);
      ctx.lineTo(28, 6);
      ctx.stroke();
    } else if (ft === 'meteoric caster') {
      // Massive shoulder-mounted siege bombard artillery cannon
      ctx.beginPath();
      ctx.roundRect(-34, -12, 46, 22, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(12, -10, 22, 18);
      // Vent slots
      ctx.lineWidth = 1.3;
      for (const vx of [-22, -12, -2]) {
        ctx.beginPath();
        ctx.moveTo(vx, -7);
        ctx.lineTo(vx, 5);
        ctx.stroke();
      }
    } else {
      // Stellar Caster: Long astral lance-staff caster with floating gimbal rings
      ctx.rotate(-Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(20, 0);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.arc(24, 0, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(24, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 4. SPEARS (Short Spear, Winged Spear, Javelin, Spetum, Broad Spear, Partisan, Pike, Boar Spear, Lance)
  // =========================================================================
  if (cat.includes('spear')) {
    ctx.rotate(-Math.PI / 4);
    if (ft === 'lance') {
      // Fluted heavy cavalry jousting lance with conical hand-vamplate
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(-14, 0);
      ctx.stroke();
      // Vamplate guard cone
      ctx.strokeStyle = edgeColor;
      ctx.fillStyle = steelFill;
      ctx.beginPath();
      ctx.moveTo(-14, -11);
      ctx.lineTo(-6, -4);
      ctx.lineTo(-6, 4);
      ctx.lineTo(-14, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Long tapered lance cone
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(36, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'javelin') {
      // Slender throwing pilum with long thin iron shank and pyramidal tip
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-32, 0);
      ctx.lineTo(4, 0);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(26, 0);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(22, -4);
      ctx.lineTo(34, 0);
      ctx.lineTo(22, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'winged spear' || ft === 'boar spear') {
      // Spear with prominent cross-lugs behind a leaf/barbed head
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      // Cross lugs
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(11, -11);
      ctx.lineTo(15, 0);
      ctx.lineTo(11, 11);
      ctx.stroke();
      // Spearhead
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      const w = ft === 'boar spear' ? 8 : 5.5;
      ctx.beginPath();
      ctx.moveTo(14, -w);
      ctx.lineTo(35, 0);
      ctx.lineTo(14, w);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'spetum' || ft === 'partisan') {
      // Long central blade with sweeping side-flukes / wings
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
      // Swept side wings
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(14, -14, 22, -12);
      ctx.lineTo(16, -3);
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(14, 14, 22, 12);
      ctx.lineTo(16, 3);
      ctx.stroke();
      // Central blade
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(10, -5);
      ctx.lineTo(36, 0);
      ctx.lineTo(10, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'broad spear') {
      // Heavy wide-bladed swordspear / hewing spear
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(6, -9);
      ctx.quadraticCurveTo(22, -8, 36, 0);
      ctx.quadraticCurveTo(22, 8, 6, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'pike') {
      // Extra-long infantry pike shaft with compact diamond bodkin tip and butt-spike
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-38, 0);
      ctx.lineTo(24, 0);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(22, -4);
      ctx.lineTo(38, 0);
      ctx.lineTo(22, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Short Spear: balanced shaft + classic leaf head
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-32, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(14, -6);
      ctx.lineTo(32, 0);
      ctx.lineTo(14, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 5. IMPACT & AXES (Cudgel, Mace, Spike, Hammer, Mallet, Tomahawk, Parashu, Labrys, Battle Axe)
  // =========================================================================
  if (cat.includes('impact') || cat.includes('axe')) {
    ctx.rotate(-Math.PI / 4);
    // Shaft
    ctx.strokeStyle = haftColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.fillStyle = steelFill;
    ctx.lineWidth = 2;

    if (ft === 'cudgel') {
      // Heavy tapered studded club / kanabo
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.lineTo(28, -8);
      ctx.quadraticCurveTo(34, 0, 28, 8);
      ctx.lineTo(-8, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = edgeColor;
      for (const sx of [4, 14, 23]) {
        ctx.beginPath();
        ctx.arc(sx, -7, 1.6, 0, Math.PI * 2);
        ctx.arc(sx, 7, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ft === 'mace') {
      // Flanged radial mace head with top finial spike
      ctx.beginPath();
      ctx.arc(18, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      for (const ang of [-Math.PI / 2, -Math.PI / 4, 0, Math.PI / 4, Math.PI / 2]) {
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(18 + Math.cos(ang) * 14, Math.sin(ang) * 14);
        ctx.stroke();
      }
    } else if (ft === 'spike') {
      // Crow's-beak armor-piercing war pick (bec de corbin)
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.quadraticCurveTo(18, -22, 6, -24);
      ctx.quadraticCurveTo(12, -10, 10, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Small counter-hammer poll + top spike
      ctx.strokeRect(10, 3, 7, 7);
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(34, 0);
      ctx.stroke();
    } else if (ft === 'hammer') {
      // Warhammer: square striking poll on one side + curved armor beak on the other
      ctx.beginPath();
      ctx.roundRect(10, -16, 12, 13, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(12, 3);
      ctx.quadraticCurveTo(16, 18, 6, 20);
      ctx.lineTo(18, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Top thrusting spike
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(33, 0);
      ctx.stroke();
    } else if (ft === 'mallet') {
      // Massive two-handed siege maul / cylindrical block mallet
      ctx.beginPath();
      ctx.roundRect(6, -20, 18, 40, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(6, -13);
      ctx.lineTo(24, -13);
      ctx.moveTo(6, 13);
      ctx.lineTo(24, 13);
      ctx.stroke();
    } else if (ft === 'tomahawk') {
      // Compact 1H bearded throwing axe head
      ctx.beginPath();
      ctx.moveTo(12, -3);
      ctx.lineTo(22, -16);
      ctx.quadraticCurveTo(26, -8, 12, -18);
      ctx.closePath();
      ctx.beginPath();
      ctx.moveTo(12, -2);
      ctx.lineTo(22, -16);
      ctx.quadraticCurveTo(18, -22, 6, -18);
      ctx.lineTo(10, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'parashu') {
      // Broad crescent ritual war-axe with top spike
      ctx.beginPath();
      ctx.moveTo(10, -3);
      ctx.quadraticCurveTo(28, -24, 28, -2);
      ctx.quadraticCurveTo(24, -14, 4, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(34, 0);
      ctx.stroke();
    } else if (ft === 'labrys') {
      // Symmetrical double-bitted Minoan great-axe
      ctx.beginPath();
      ctx.moveTo(8, -18);
      ctx.quadraticCurveTo(28, -22, 24, 0);
      ctx.quadraticCurveTo(28, 22, 8, 18);
      ctx.quadraticCurveTo(14, 0, 8, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Battle Axe: broad single-bit bearded Dane/Huscarl axe head
      ctx.beginPath();
      ctx.moveTo(12, -3);
      ctx.lineTo(24, -20);
      ctx.quadraticCurveTo(12, -26, 2, -16);
      ctx.lineTo(10, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 6. BLADES: CURVED (Wakizashi, Katana, Khopesh, Shotel, Odachi, Kilij, Falx, Dao, Dadao)
  // =========================================================================
  if (cat.includes('curved')) {
    ctx.rotate(-Math.PI / 4);
    if (ft === 'khopesh') {
      // Egyptian sickle-sword: straight base then dramatic crescent hook
      ctx.strokeStyle = haftColor;
      ctx.beginPath();
      ctx.moveTo(-32, 0);
      ctx.lineTo(-16, 0);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(-16, -7);
      ctx.lineTo(-16, 7);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(0, 0);
      ctx.quadraticCurveTo(18, -18, 32, 0);
      ctx.quadraticCurveTo(18, -8, 0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'shotel') {
      // Deep semicircular shield-hook sickle blade
      ctx.strokeStyle = haftColor;
      ctx.beginPath();
      ctx.moveTo(-30, 6);
      ctx.lineTo(-16, 6);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-16, 6);
      ctx.quadraticCurveTo(8, -24, 30, 8);
      ctx.quadraticCurveTo(8, -14, -16, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'falx') {
      // Dacian 2H pole-hilted forward-curving reaper blade
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-36, 2);
      ctx.lineTo(-8, 2);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.quadraticCurveTo(18, 2, 34, -14);
      ctx.quadraticCurveTo(20, 8, -8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'dadao' || ft === 'dao' || ft === 'kilij') {
      // Heavy clipped/flared-tip war cleaver or yelman sabre with ring pommel
      ctx.strokeStyle = haftColor;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(-16, 0);
      ctx.stroke();
      if (ft === 'dadao') {
        ctx.strokeStyle = edgeColor;
        ctx.beginPath();
        ctx.arc(-33, 0, 3.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      // S-guard
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(-16, -9);
      ctx.lineTo(-16, 9);
      ctx.stroke();
      // Broad flared curved blade
      const flare = ft === 'dadao' ? -13 : -9;
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-15, -3);
      ctx.quadraticCurveTo(10, -4, 24, flare);
      ctx.lineTo(34, -2);
      ctx.quadraticCurveTo(12, 5, -15, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Wakizashi (compact), Katana (balanced), Odachi (extra-long sweeping curve)
      const len = ft === 'wakizashi' ? 20 : ft === 'odachi' ? 38 : 31;
      const hiltStart = ft === 'odachi' ? -38 : -30;
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hiltStart, 2);
      ctx.lineTo(-14, 0);
      ctx.stroke();
      // Circular Tsuba guard
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.lineTo(-14, 7);
      ctx.stroke();
      // Graceful curved single-edge katana/odachi blade
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-13, -2.5);
      ctx.quadraticCurveTo(len * 0.4, -7, len, -4);
      ctx.lineTo(len - 3, 1);
      ctx.quadraticCurveTo(len * 0.4, -2, -13, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 7. BLADES: STRAIGHT (Cinquedea, Spatha, Falchion, Arming Sword, Bastard Sword, Messer, Zweihander, Flamberge, Executioner Sword)
  // =========================================================================
  if (cat.includes('straight') || cat.includes('blade')) {
    ctx.rotate(-Math.PI / 4);
    if (ft === 'cinquedea') {
      // Short wide-base triangular Italian five-finger dagger with arched guard
      ctx.strokeStyle = haftColor;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(-14, 0);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.arc(-11, 0, 9, Math.PI * 0.6, Math.PI * 1.4);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-12, -9);
      ctx.lineTo(22, 0);
      ctx.lineTo(-12, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'flamberge') {
      // Undulating flame-wave greatsword with ricasso parrying lugs
      ctx.strokeStyle = haftColor;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(-18, 0);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(-18, -13);
      ctx.lineTo(-18, 13);
      ctx.moveTo(-8, -7);
      ctx.lineTo(-8, 7);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-17, -3);
      ctx.lineTo(-4, -5);
      ctx.lineTo(6, -2);
      ctx.lineTo(16, -6);
      ctx.lineTo(26, -2);
      ctx.lineTo(37, 0);
      ctx.lineTo(26, 2);
      ctx.lineTo(16, 6);
      ctx.lineTo(6, 2);
      ctx.lineTo(-4, 5);
      ctx.lineTo(-17, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'zweihander') {
      // Massive 2H greatsword with wide swept quillons and ricasso parrying hooks
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-38, 0);
      ctx.lineTo(-18, 0);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, -14);
      ctx.lineTo(-15, 0);
      ctx.lineTo(-18, 14);
      // Parrying lugs ahead of ricasso
      ctx.moveTo(-6, -7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-6, 7);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-16, -3.5);
      ctx.lineTo(30, -3.5);
      ctx.lineTo(38, 0);
      ctx.lineTo(30, 3.5);
      ctx.lineTo(-16, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ft === 'executioner sword') {
      // Heavy wide flat-tipped square/blunt decapitation greatsword (no thrusting point)
      ctx.strokeStyle = haftColor;
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(-16, 0);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(-16, -11);
      ctx.lineTo(-16, 11);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.rect(-15, -6, 48, 12);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(26, 0);
      ctx.stroke();
    } else if (ft === 'falchion' || ft === 'messer') {
      // Single-edged cleaving blade with clipped point (and Nagel side-lug for Messer)
      ctx.strokeStyle = haftColor;
      ctx.beginPath();
      ctx.moveTo(-32, 0);
      ctx.lineTo(-16, 0);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(-16, -10);
      ctx.lineTo(-16, 10);
      if (ft === 'messer') {
        ctx.moveTo(-16, 0);
        ctx.lineTo(-11, -7);
      }
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-15, -3);
      ctx.lineTo(24, -8);
      ctx.lineTo(34, 2);
      ctx.lineTo(-15, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Spatha, Arming Sword, Bastard Sword
      const hiltStart = ft === 'bastard sword' ? -35 : -29;
      const bladeEnd = ft === 'bastard sword' ? 35 : 30;
      ctx.strokeStyle = haftColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hiltStart, 0);
      ctx.lineTo(-16, 0);
      ctx.stroke();
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, -11);
      ctx.lineTo(-16, 11);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-15, -4.5);
      ctx.lineTo(bladeEnd - 7, -3.5);
      ctx.lineTo(bladeEnd, 0);
      ctx.lineTo(bladeEnd - 7, 3.5);
      ctx.lineTo(-15, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Fuller line
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(bladeEnd - 10, 0);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 8. CARRIERS & MUNITIONS (Bandolier, Quiver, Yebira, Battery, Sheaf, Rack, Plumbata, Kaad, Pangao)
  // =========================================================================
  if (ft === 'bandolier') {
    // Diagonal cross-chest ammunition / charge-cell belt
    ctx.beginPath();
    ctx.moveTo(-24, -24);
    ctx.lineTo(24, 24);
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = edgeColor;
    for (const t of [-14, -5, 5, 14]) {
      ctx.save();
      ctx.translate(t, t);
      ctx.rotate(-Math.PI / 4);
      ctx.fillRect(-3, -6, 6, 12);
      ctx.strokeRect(-3, -6, 6, 12);
      ctx.restore();
    }
  } else if (ft === 'quiver' || ft === 'yebira') {
    // Cylindrical quiver or open-frame Japanese Yebira arrow box with fletched shafts
    ctx.save();
    ctx.rotate(-Math.PI / 7);
    ctx.beginPath();
    if (ft === 'yebira') {
      ctx.rect(-10, -8, 20, 32);
    } else {
      ctx.roundRect(-9, -6, 18, 30, 4);
    }
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = edgeColor;
    for (const ax of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(ax, -6);
      ctx.lineTo(ax, -26);
      ctx.moveTo(ax - 3, -22);
      ctx.lineTo(ax, -26);
      ctx.lineTo(ax + 3, -22);
      ctx.stroke();
    }
    ctx.restore();
  } else if (ft === 'battery') {
    // Armored dorsal reactor capacitor cell pack with glowing coils
    ctx.beginPath();
    ctx.roundRect(-18, -24, 36, 48, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = edgeColor;
    for (const cy of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.roundRect(-11, cy - 3.5, 22, 7, 2);
      ctx.stroke();
    }
  } else if (ft === 'sheaf' || ft === 'plumbata') {
    // Bundled throwing javelins (Sheaf) or lead-weighted war-darts (Plumbata)
    for (const [ang, offset] of [
      [-0.35, -6],
      [0, 0],
      [0.35, 6],
    ]) {
      ctx.save();
      ctx.translate(offset * 0.4, 0);
      ctx.rotate(ang);
      ctx.strokeStyle = haftColor;
      ctx.beginPath();
      ctx.moveTo(0, 24);
      ctx.lineTo(0, -18);
      ctx.stroke();
      if (ft === 'plumbata') {
        ctx.fillStyle = edgeColor;
        ctx.beginPath();
        ctx.ellipse(0, -8, 3.5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-4, -16);
      ctx.lineTo(0, -28);
      ctx.lineTo(4, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (ft === 'rack') {
    // Dorsal multi-tube micro-missile / ordnance pod rack
    ctx.beginPath();
    ctx.roundRect(-22, -20, 44, 40, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = edgeColor;
    for (const rx of [-11, 0, 11]) {
      for (const ry of [-9, 9]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (ft === 'kaad' || ft === 'pangao') {
    // Hemp-bound Muay Boran striking knuckle wraps (Kaad) or armored talon cestus (Pangao)
    ctx.beginPath();
    ctx.roundRect(-16, -18, 32, 34, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = edgeColor;
    if (ft === 'pangao') {
      // Striking claws at top knuckles
      for (const kx of [-10, -3, 4, 11]) {
        ctx.beginPath();
        ctx.moveTo(kx, -18);
        ctx.lineTo(kx, -28);
        ctx.stroke();
      }
    } else {
      // Crossed hemp bindings
      ctx.beginPath();
      ctx.moveTo(-14, -10);
      ctx.lineTo(14, 4);
      ctx.moveTo(-14, 4);
      ctx.lineTo(14, -10);
      ctx.moveTo(-14, 12);
      ctx.lineTo(14, 12);
      ctx.stroke();
    }
  } else {
    // Fallback auxiliary carrier pod
    ctx.beginPath();
    ctx.roundRect(-20, -24, 40, 48, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Compact weapon icon canvas (default 28x28 / w-7 h-7) for weapon lists in Codex, Loadout, and Armory.
 * Renders the actual in-game `16x16` pixel-art sprite slice first, with `drawFunctionalWeaponShape` as fallback.
 */
export const WeaponShapeIconCanvas: React.FC<{
  weaponId: string;
  state?: OrionState;
  sizeClass?: string;
}> = ({ weaponId, state, sizeClass = 'w-6 h-6' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 40;
    const H = 40;
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, W, H);

    const { baseId } = parseEquipmentInstanceId(weaponId);
    const wDef = getWeaponDefinition(weaponId);
    const stInfo = getWeaponSubtypeInfo(baseId);
    const gemVis = state ? getWeaponGemVisuals(state, weaponId) : null;
    const accentColor =
      gemVis?.color ||
      (stInfo.variantSubtype === 'Legendary'
        ? '#fde047'
        : stInfo.variantSubtype === 'Magitech'
          ? '#c084fc'
          : '#38bdf8');

    ctx.strokeStyle = `${accentColor}55`;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, W - 1, H - 1);

    const drawVectorPreRenderFallback = () => {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(0.5, 0.5);
      drawFunctionalWeaponShape(
        ctx,
        stInfo.category,
        stInfo.functionalType,
        accentColor,
        stInfo.variantSubtype
      );
      ctx.restore();
    };

    const strip =
      wDef?.variantStripBase64 ||
      wDef?.hardpointSprite?.base64 ||
      wDef?.iconSprite?.base64;

    if (strip) {
      getOrLoadSatchelSpriteImage(
        strip,
        (img) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const cellW = wDef?.hardpointSprite?.cellWidth || 16;
          const cellH = wDef?.hardpointSprite?.cellHeight || 16;
          const col = gemVis ? gemVis.colIndex : (wDef?.hardpointSprite?.col ?? 0);
          const row = !gemVis?.gemId ? (wDef?.hardpointSprite?.row ?? 0) : 0;
          const { srcX, srcY } = resolveSpriteStripSliceCoords(
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            col,
            row,
            cellW,
            cellH
          );
          ctx.drawImage(img, srcX, srcY, cellW, cellH, 4, 4, 32, 32);
          ctx.restore();
        },
        drawVectorPreRenderFallback
      );
    } else {
      drawVectorPreRenderFallback();
    }
  }, [weaponId, state]);

  return (
    <canvas
      ref={canvasRef}
      width={40}
      height={40}
      className={`${sizeClass} inline-block rounded-xs shrink-0 [image-rendering:pixelated]`}
    />
  );
};

/**
 * Renders the actual in-game sprite asset for any Codex entry
 * (`Bestiary`, `Relics & Items`, or `Chronicles` Frame Chassis / Region / Zone / Landmark),
 * using the procedural vector pre-render strictly as a fallback when no pixel-art asset is available.
 */
export const CodexEntryArtCanvas: React.FC<{
  kind: 'enemy' | 'item' | 'chronicle';
  title: string;
  accentColor?: string;
  spriteBase64?: string;
  spriteCol?: number;
  spriteRow?: number;
  spriteCellWidth?: number;
  spriteCellHeight?: number;
  subKind?: string;
  enemyType?: string;
  chronicleEntryId?: string;
  state?: OrionState;
  sizeClass?: string;
}> = ({
  kind,
  title,
  accentColor = '#38bdf8',
  spriteBase64,
  spriteCol = 0,
  spriteRow = 0,
  spriteCellWidth = 16,
  spriteCellHeight = 16,
  subKind = '',
  enemyType = '',
  chronicleEntryId = '',
  state,
  sizeClass = 'w-12 h-12',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spriteAtlasTick, setSpriteAtlasTick] = useState(0);

  useEffect(() => {
    if (kind !== 'enemy') return;
    return subscribeToSpriteAtlasLoad(() => {
      setSpriteAtlasTick((n) => n + 1);
    });
  }, [kind]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 64;
    const H = 64;
    ctx.clearRect(0, 0, W, H);

    const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, 42);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#04070d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 16; x < W; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 16; y < H; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Outer frame
    ctx.strokeStyle = `${accentColor}66`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, W - 2, H - 2);

    const drawVectorFallback = () => {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.strokeStyle = accentColor;
      ctx.fillStyle = `${accentColor}30`;
      ctx.lineWidth = 2;

      const sk = subKind.toLowerCase();
      if (kind === 'chronicle') {
        if (sk.includes('chassis') || sk.includes('frame')) {
          ctx.beginPath();
          ctx.moveTo(-18, 16);
          ctx.lineTo(-20, -2);
          ctx.lineTo(-10, -14);
          ctx.lineTo(10, -14);
          ctx.lineTo(20, -2);
          ctx.lineTo(18, 16);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-8, -6, 16, 4);
        } else if (sk.includes('region')) {
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -22);
          ctx.lineTo(5, -5);
          ctx.lineTo(22, 0);
          ctx.lineTo(5, 5);
          ctx.lineTo(0, 22);
          ctx.lineTo(-5, 5);
          ctx.lineTo(-22, 0);
          ctx.lineTo(-5, -5);
          ctx.closePath();
          ctx.stroke();
        } else if (sk.includes('zone')) {
          for (const r of [19, 11]) {
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const a = (i * Math.PI) / 3 - Math.PI / 6;
              const px = Math.cos(a) * r;
              const py = Math.sin(a) * r;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            if (r === 19) ctx.fill();
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.moveTo(-12, 20);
          ctx.lineTo(-6, -16);
          ctx.lineTo(0, -22);
          ctx.lineTo(6, -16);
          ctx.lineTo(12, 20);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(0, -10, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === 'enemy') {
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(11, 2);
        ctx.lineTo(6, 13);
        ctx.lineTo(-6, 13);
        ctx.lineTo(-11, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(16, -4);
        ctx.lineTo(10, 18);
        ctx.lineTo(-10, 18);
        ctx.lineTo(-16, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    // Tier 1A: Live composite player mech sprite for Frame Chassis chronicles
    if (
      kind === 'chronicle' &&
      (subKind.toLowerCase().includes('chassis') || chronicleEntryId.startsWith('frame:')) &&
      state
    ) {
      const off = document.createElement('canvas');
      off.width = 32;
      off.height = 32;
      const offCtx = off.getContext('2d');
      if (offCtx) {
        offCtx.imageSmoothingEnabled = false;
        drawCompositePlayerMech(offCtx, state, 16, 26, state.t || 0, {
          dir: 'S',
          overrideFrame: 0,
        });
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, 32, 32, 8, 8, 48, 48);
        ctx.restore();
        return;
      }
    }

    // Tier 1A-Enemy: Live rendered in-game 2.5D enemy model (including equipment mounts, palette, and sprite/render25D)
    if (kind === 'enemy' && enemyType) {
      const enemyDef = getEnemyDefinition(enemyType);
      const enemySpriteH = enemyDef?.sprite
        ? (enemyDef.sprite.renderHeight ?? enemyDef.sprite.cellHeight ?? 20) *
          (enemyDef.sprite.scale ?? 1)
        : 20;
      const isTallEnemy = enemySpriteH >= 28;
      const offSize = isTallEnemy ? 44 : 36;
      const offCx = Math.round(offSize / 2);
      const offCy = isTallEnemy ? 39 : 30;
      const off = document.createElement('canvas');
      off.width = offSize;
      off.height = offSize;
      const offCtx = off.getContext('2d');
      if (offCtx) {
        offCtx.imageSmoothingEnabled = false;
        const drewModel = drawEnemyModelPreview(
          offCtx,
          enemyType,
          offCx,
          offCy,
          state?.t || 0,
          state
        );
        if (drewModel) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(off, 0, 0, offSize, offSize, 4, 4, 56, 56);
          ctx.restore();
          return;
        }
      }
    }

    // Tier 1B: Live in-game room tile & doodad atlas sprite for Region, Zone, and Landmark chronicles
    if (kind === 'chronicle' && !spriteBase64) {
      const sk = subKind.toLowerCase();
      let doodadCell: { col: number; row: number } = DOODAD_CELLS.WAYGATE_TOP;
      let floorColor = '#14261c';
      let brickColor = '#334155';

      if (sk.includes('region')) {
        doodadCell = DOODAD_CELLS.WAYGATE_TOP;
        floorColor = '#1b1429';
        brickColor = '#4c1d95';
      } else if (sk.includes('zone')) {
        doodadCell = DOODAD_CELLS.CAMPFIRE_UNLIT;
        floorColor = '#112218';
        brickColor = '#1e3a2f';
      } else if (chronicleEntryId.startsWith('room:')) {
        const roomCoord = chronicleEntryId.slice(5);
        const rm = LOCAL_ROOM_REGISTRY[roomCoord];
        const mapStr = rm ? (rm.grid || []).join('') : '';
        if (mapStr.includes('Q')) {
          doodadCell = DOODAD_CELLS.WAYGATE_BASE;
        } else if (mapStr.includes('A')) {
          doodadCell = DOODAD_CELLS.CAMPFIRE_UNLIT;
        } else if (mapStr.includes('L')) {
          doodadCell = DOODAD_CELLS.POE_LANTERN_UNLIT;
        } else if (
          mapStr.includes('!') ||
          mapStr.includes('1') ||
          mapStr.includes('2') ||
          mapStr.includes('3')
        ) {
          doodadCell = DOODAD_CELLS.LEVER_POS_2_NEUTRAL;
        } else {
          doodadCell = DOODAD_CELLS.CHEST_CLOSED;
        }
        if (mapStr.includes('~')) {
          floorColor = '#132a1e';
          brickColor = '#1e3a2a';
        }
      }

      getOrLoadSatchelSpriteImage(
        DOODADS_01_BASE64,
        (img) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          // Draw crisp pixel-art 3x3 tile floor vignette behind the in-game doodad sprite
          ctx.fillStyle = floorColor;
          ctx.fillRect(8, 8, 48, 48);
          ctx.fillStyle = brickColor;
          ctx.fillRect(12, 12, 18, 18);
          ctx.fillRect(34, 12, 18, 18);
          ctx.fillRect(12, 34, 18, 18);
          ctx.fillRect(34, 34, 18, 18);

          const { srcX, srcY } = resolveSpriteStripSliceCoords(
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            doodadCell.col,
            doodadCell.row,
            16,
            16
          );
          ctx.drawImage(img, srcX, srcY, 16, 16, 12, 12, 40, 40);
          ctx.restore();
        },
        drawVectorFallback
      );
      return;
    }

    // Tier 1C: Actual enemy sprite sheet or item icon sprite sheet
    if (spriteBase64) {
      getOrLoadSatchelSpriteImage(
        spriteBase64,
        (img) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.shadowColor = accentColor;
          ctx.shadowBlur = 8;
          const { srcX, srcY } = resolveSpriteStripSliceCoords(
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            spriteCol,
            spriteRow,
            spriteCellWidth,
            spriteCellHeight
          );
          ctx.drawImage(
            img,
            srcX,
            srcY,
            spriteCellWidth,
            spriteCellHeight,
            10,
            10,
            44,
            44
          );
          ctx.restore();
        },
        drawVectorFallback
      );
    } else {
      drawVectorFallback();
    }
  }, [
    kind,
    title,
    accentColor,
    spriteBase64,
    spriteCol,
    spriteRow,
    spriteCellWidth,
    spriteCellHeight,
    subKind,
    enemyType,
    chronicleEntryId,
    state,
    spriteAtlasTick,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={64}
      height={64}
      className={`${sizeClass} inline-block rounded-xs shrink-0 [image-rendering:pixelated]`}
    />
  );
};
