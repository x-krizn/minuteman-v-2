/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Base64SpriteConfig, OrionDir } from '../../types';
import { getOrionGraphicsSettings } from '../graphicsSettingsStore';

// ─── 1. BASE64 ASSET LOADER & 1PX SILHOUETTE CACHE ───────────────────────────

/**
 * Type contract for `Base64AtlasDefinition` (base64 atlas definition) in `spriteAtlasCache.ts`.
 */
export interface Base64AtlasDefinition {
  id: string;
  name?: string;
  base64: string;
  cellWidth?: number;
  cellHeight?: number;
  /** Optional pre-baked offscreen HTMLCanvasElement (zero-latency startup cache) */
  canvas?: HTMLCanvasElement;
}

/**
 * Type contract for `CachedSpriteSource` (cached sprite source) in `spriteAtlasCache.ts`.
 */
export type CachedSpriteSource = HTMLImageElement | HTMLCanvasElement;

/**
 * Exported const `BASE64_ATLAS_REGISTRY` (base64 atlas registry) in `spriteAtlasCache.ts`.
 */
export const BASE64_ATLAS_REGISTRY: Record<string, Base64AtlasDefinition> = {};

/** Decoded sprite atlas image/canvas cache keyed by static `atlasId`; bounded by `BASE64_ATLAS_REGISTRY` entries and cleared via `clearSpriteAtlasCaches()`. */
const IMAGE_CACHE = new Map<string, CachedSpriteSource>();
/** 1px silhouette outline canvas cache keyed by `"atlasId:sx,sy,sw,sh:color"`; bounded by finite sprite regions and cleared via `clearSpriteAtlasCaches()`. */
const OUTLINE_CACHE = new Map<string, HTMLCanvasElement>();
/** Opaque-pixel white hit-flash silhouette cache keyed by `"atlasId:sx,sy,sw,sh"`; bounded by finite sprite regions and evicted alongside `OUTLINE_CACHE`. */
const HURT_SILHOUETTE_CACHE = new Map<string, HTMLCanvasElement>();
/** Active base64 sprite image load subscribers; entries are removed when their `subscribeToSpriteAtlasLoad` cleanup runs on unmount. */
const SPRITE_ATLAS_LOAD_LISTENERS = new Set<() => void>();

/**
 * Subscribes a React UI preview canvas to base64 sprite decode completions and returns an unsubscribe cleanup callback.
 */
export function subscribeToSpriteAtlasLoad(listener: () => void): () => void {
  SPRITE_ATLAS_LOAD_LISTENERS.add(listener);
  return () => {
    SPRITE_ATLAS_LOAD_LISTENERS.delete(listener);
  };
}

function getSourceDimensions(src: CachedSpriteSource): {
  width: number;
  height: number;
  ready: boolean;
} {
  if (typeof HTMLCanvasElement !== 'undefined' && src instanceof HTMLCanvasElement) {
    return { width: src.width, height: src.height, ready: src.width > 0 && src.height > 0 };
  }
  const img = src as HTMLImageElement;
  return {
    width: img.naturalWidth || img.width || 0,
    height: img.naturalHeight || img.height || 0,
    ready: Boolean(img.complete && (img.naturalWidth > 0 || img.width > 0)),
  };
}

/**
 * Executes `registerCanvasAtlas` (register canvas atlas) in `spriteAtlasCache.ts`.
 */
export function registerCanvasAtlas(
  id: string,
  canvas: HTMLCanvasElement,
  cellWidth?: number,
  cellHeight?: number,
  name?: string
): void {
  BASE64_ATLAS_REGISTRY[id] = {
    id,
    name: name || id,
    base64: id,
    cellWidth,
    cellHeight,
    canvas,
  };
  IMAGE_CACHE.set(id, canvas);
}

/**
 * Executes `registerBase64Atlas` (register base64 atlas) in `spriteAtlasCache.ts`.
 */
export function registerBase64Atlas(
  id: string,
  base64: string,
  cellWidth?: number,
  cellHeight?: number,
  canvas?: HTMLCanvasElement
): void {
  if (canvas) {
    registerCanvasAtlas(id, canvas, cellWidth, cellHeight);
    return;
  }
  BASE64_ATLAS_REGISTRY[id] = { id, base64, cellWidth, cellHeight };
  getBase64Image(id);
}

/**
 * Executes `normalizeBase64DataUri` (normalize base64 data uri) in `spriteAtlasCache.ts`.
 */
export function normalizeBase64DataUri(base64OrKey: string): string {
  const trimmed = base64OrKey.trim();
  if (!trimmed) return '';
  const registered = BASE64_ATLAS_REGISTRY[trimmed];
  const raw = registered ? registered.base64.trim() : trimmed;
  if (!raw || (raw === trimmed && registered?.canvas)) return '';
  if (raw.startsWith('data:image/')) {
    return raw;
  }
  return `data:image/png;base64,${raw}`;
}

/**
 * Executes `getBase64Image` (get base64 image) in `spriteAtlasCache.ts`.
 */
export function getBase64Image(base64OrKey: string): CachedSpriteSource | null {
  if (!base64OrKey) return null;

  const cached = IMAGE_CACHE.get(base64OrKey);
  if (cached) {
    const dims = getSourceDimensions(cached);
    return dims.ready ? cached : null;
  }

  const registered = BASE64_ATLAS_REGISTRY[base64OrKey];
  if (registered?.canvas) {
    IMAGE_CACHE.set(base64OrKey, registered.canvas);
    return registered.canvas;
  }

  if (typeof Image === 'undefined') return null;

  const dataUri = normalizeBase64DataUri(base64OrKey);
  if (!dataUri) return null;

  const existingByUri = IMAGE_CACHE.get(dataUri);
  if (existingByUri) {
    IMAGE_CACHE.set(base64OrKey, existingByUri);
    const dims = getSourceDimensions(existingByUri);
    return dims.ready ? existingByUri : null;
  }

  const img = new Image();
  img.decoding = 'sync';
  img.onload = () => {
    for (const listener of SPRITE_ATLAS_LOAD_LISTENERS) {
      listener();
    }
  };
  img.src = dataUri;
  IMAGE_CACHE.set(base64OrKey, img);
  IMAGE_CACHE.set(dataUri, img);

  const dims = getSourceDimensions(img);
  return dims.ready ? img : null;
}

/**
 * Executes `getOutlinedSpriteCanvas` (get outlined sprite canvas) in `spriteAtlasCache.ts`.
 */
export function getOutlinedSpriteCanvas(
  sourceKey: string,
  src: CachedSpriteSource,
  srcX: number,
  srcY: number,
  cellW: number,
  cellH: number,
  outlineColor: string
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const srcDims = getSourceDimensions(src);
  if (
    !srcDims.ready ||
    !Number.isFinite(srcX) ||
    !Number.isFinite(srcY) ||
    !Number.isFinite(cellW) ||
    !Number.isFinite(cellH) ||
    cellW <= 0 ||
    cellH <= 0
  ) {
    return null;
  }
  const safeSrcX = Math.max(0, Math.min(Math.max(0, srcDims.width - 1), Math.floor(srcX)));
  const safeSrcY = Math.max(0, Math.min(Math.max(0, srcDims.height - 1), Math.floor(srcY)));
  const safeCellW = Math.min(Math.floor(cellW), srcDims.width - safeSrcX);
  const safeCellH = Math.min(Math.floor(cellH), srcDims.height - safeSrcY);
  if (safeCellW <= 0 || safeCellH <= 0) return null;

  const useOutline = getOrionGraphicsSettings().outlinePass && outlineColor !== 'none';
  const effectiveOutlineKey = useOutline ? outlineColor : 'raw';
  const cacheKey = `${sourceKey}:${safeSrcX},${safeSrcY},${safeCellW},${safeCellH}:${effectiveOutlineKey}`;
  const existing = OUTLINE_CACHE.get(cacheKey);
  if (existing) return existing;

  const outW = safeCellW + 2;
  const outH = safeCellH + 2;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const isStealthOutline = outlineColor.startsWith('stealth:');
  const resolvedOutlineColor = isStealthOutline ? outlineColor.slice(8) : outlineColor;

  if (useOutline) {
    const sil = document.createElement('canvas');
    sil.width = safeCellW;
    sil.height = safeCellH;
    const sctx = sil.getContext('2d');
    if (sctx) {
      sctx.imageSmoothingEnabled = false;
      sctx.drawImage(src, safeSrcX, safeSrcY, safeCellW, safeCellH, 0, 0, safeCellW, safeCellH);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = resolvedOutlineColor;
      sctx.fillRect(0, 0, safeCellW, safeCellH);

      ctx.drawImage(sil, 0, 1);
      ctx.drawImage(sil, 2, 1);
      ctx.drawImage(sil, 1, 0);
      ctx.drawImage(sil, 1, 2);
      if (isStealthOutline) {
        // Bold 8-neighbor perimeter outline for high-contrast stealth silhouette
        ctx.drawImage(sil, 0, 0);
        ctx.drawImage(sil, 2, 0);
        ctx.drawImage(sil, 0, 2);
        ctx.drawImage(sil, 2, 2);
        // Punch out interior so the sprite body renders at translucent stealth alpha while the border stays 100% opaque
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(sil, 1, 1);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }

  if (isStealthOutline) {
    ctx.globalAlpha = 0.36;
  }
  ctx.drawImage(src, safeSrcX, safeSrcY, safeCellW, safeCellH, 1, 1, safeCellW, safeCellH);
  ctx.globalAlpha = 1.0;
  OUTLINE_CACHE.set(cacheKey, canvas);
  return canvas;
}

function getHurtSilhouetteCanvas(
  sourceKey: string,
  src: CachedSpriteSource,
  srcX: number,
  srcY: number,
  cellW: number,
  cellH: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const srcDims = getSourceDimensions(src);
  if (
    !srcDims.ready ||
    !Number.isFinite(srcX) ||
    !Number.isFinite(srcY) ||
    !Number.isFinite(cellW) ||
    !Number.isFinite(cellH) ||
    cellW <= 0 ||
    cellH <= 0
  ) {
    return null;
  }
  const safeSrcX = Math.max(0, Math.min(Math.max(0, srcDims.width - 1), Math.floor(srcX)));
  const safeSrcY = Math.max(0, Math.min(Math.max(0, srcDims.height - 1), Math.floor(srcY)));
  const safeCellW = Math.min(Math.floor(cellW), srcDims.width - safeSrcX);
  const safeCellH = Math.min(Math.floor(cellH), srcDims.height - safeSrcY);
  if (safeCellW <= 0 || safeCellH <= 0) return null;

  const cacheKey = `${sourceKey}:${safeSrcX},${safeSrcY},${safeCellW},${safeCellH}`;
  const existing = HURT_SILHOUETTE_CACHE.get(cacheKey);
  if (existing) return existing;

  const sil = document.createElement('canvas');
  sil.width = safeCellW;
  sil.height = safeCellH;
  const sctx = sil.getContext('2d');
  if (!sctx) return null;
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(src, safeSrcX, safeSrcY, safeCellW, safeCellH, 0, 0, safeCellW, safeCellH);
  sctx.globalCompositeOperation = 'source-in';
  sctx.fillStyle = '#ffffff';
  sctx.fillRect(0, 0, safeCellW, safeCellH);
  HURT_SILHOUETTE_CACHE.set(cacheKey, sil);
  return sil;
}

/**
 * Type contract for `DrawBase64SpriteOptions` (draw base64 sprite options) in `spriteAtlasCache.ts`.
 */
export interface DrawBase64SpriteOptions {
  dir?: OrionDir;
  stateName?: string;
  isHurt?: boolean;
  outlineColor?: string;
  /** Optional dynamic outline color override taking precedence over `config.outlineColor` (e.g. Phase 2 crimson enrage glow) */
  overrideOutlineColor?: string;
  defaultAnchor?: 'top-left' | 'center' | 'bottom-center';
  defaultWidth?: number;
  defaultHeight?: number;
  /** If true, transforms a sprite authored facing East ('E') to match `dir` */
  transformFromEast?: boolean;
  /** Additional rotation offset in radians */
  extraRotationRad?: number;
  /** When true, cycles `dirAnimBase64Map` walk frames instead of holding static `dirBase64Map` neutral */
  isMoving?: boolean;
  /** Optional playback speed multiplier applied to `config.fps` when cycling `dirAnimBase64Map` */
  animSpeedMult?: number;
}

/**
 * Computes 2D canvas scale & rotation transforms for sprites authored with the character facing East ('E').
 * - East ('E'): identity (scaleX = 1, scaleY = 1, rot = 0)
 * - West ('W'): horizontal flip (scaleX = -1, scaleY = 1, rot = 0)
 * - South ('S'): +90 deg clockwise rotation (scaleX = 1, scaleY = 1, rot = +PI/2)
 * - North ('N'): -90 deg counter-clockwise rotation (scaleX = 1, scaleY = 1, rot = -PI/2)
 * - Intercardinals ('NE', 'SE', 'NW', 'SW'): East or West-mirrored with +/-45 deg rotation
 */
export function getEastDirectionalTransform(dir: OrionDir = 'E'): {
  scaleX: number;
  scaleY: number;
  rotationRad: number;
} {
  switch (dir) {
    case 'E':
      return { scaleX: 1, scaleY: 1, rotationRad: 0 };
    case 'W':
      return { scaleX: -1, scaleY: 1, rotationRad: 0 };
    case 'S':
      return { scaleX: 1, scaleY: 1, rotationRad: Math.PI / 2 };
    case 'N':
      return { scaleX: 1, scaleY: 1, rotationRad: -Math.PI / 2 };
    case 'SE':
      return { scaleX: 1, scaleY: 1, rotationRad: Math.PI / 4 };
    case 'NE':
      return { scaleX: 1, scaleY: 1, rotationRad: -Math.PI / 4 };
    case 'SW':
      return { scaleX: -1, scaleY: 1, rotationRad: -Math.PI / 4 };
    case 'NW':
      return { scaleX: -1, scaleY: 1, rotationRad: Math.PI / 4 };
    default:
      return { scaleX: 1, scaleY: 1, rotationRad: 0 };
  }
}

/**
 * Maps canonical 9-column gemstone indices (`0..8`) to the vertical row (`0..12`)
 * in `16x224` vertical carrier/launcher sprite strips (`launcher__*`).
 */
const VERTICAL_STRIP_GEM_ROW_MAP: readonly number[] = [
  0, // col 0: Unmodified / Moonstone (White #ffffff) -> Row 0
  2, // col 1: Spinel (Red #ef4444) -> Row 2 (#fa4b4b)
  3, // col 2: Carnelian (Orange #f97316) -> Row 3 (#ffcc00 / #ff9900)
  4, // col 3: Titanite (Yellow #facc15) -> Row 4 (#fafa4b)
  5, // col 4: Demantoid (Green #22c55e) -> Row 5 (#50c850)
  6, // col 5: Kyanite (Blue #38bdf8) -> Row 6 (#8282be / #c8c8f0)
  7, // col 6: Charoite (Purple #a855f7) -> Row 7 (#a078dc)
  1, // col 7: Rubellite (Magenta #ec4899) -> Row 1 (#be5096)
  11, // col 8: Hematite (Dark Steel #64748b) -> Row 11 (#666666)
];

/**
 * Resolves the source pixel coordinates `(srcX, srcY)` for both horizontal weapon strips (`144x16`)
 * and vertical carrier/launcher strips (`16x224`).
 */
export function resolveSpriteStripSliceCoords(
  imgWidth: number,
  imgHeight: number,
  col: number,
  row: number,
  cellWidth: number = 16,
  cellHeight: number = 16
): { srcX: number; srcY: number } {
  if (imgWidth > 0 && imgWidth <= cellWidth && imgHeight > cellHeight) {
    const maxRow = Math.max(0, Math.floor(imgHeight / cellHeight) - 1);
    const resolvedRow =
      col > 0
        ? (VERTICAL_STRIP_GEM_ROW_MAP[col] ?? Math.min(col, maxRow))
        : row > 0
          ? Math.min(row, maxRow)
          : 0;
    return {
      srcX: 0,
      srcY: Math.max(0, Math.min(maxRow, resolvedRow)) * cellHeight,
    };
  }
  const maxCol = imgWidth > 0 ? Math.max(0, Math.floor(imgWidth / cellWidth) - 1) : Math.max(0, col);
  const maxRow = imgHeight > 0 ? Math.max(0, Math.floor(imgHeight / cellHeight) - 1) : Math.max(0, row);
  return {
    srcX: Math.max(0, Math.min(maxCol, col)) * cellWidth,
    srcY: Math.max(0, Math.min(maxRow, row)) * cellHeight,
  };
}

/**
 * Executes `drawBase64Sprite` (draw base64 sprite) in `spriteAtlasCache.ts`.
 */
export function drawBase64Sprite(
  g: CanvasRenderingContext2D,
  config: Base64SpriteConfig | undefined,
  sx: number,
  sy: number,
  timeSec: number = 0,
  options?: DrawBase64SpriteOptions
): boolean {
  if (!config) return false;
  if (config.dirBase64Map) {
    for (const dirSrc of Object.values(config.dirBase64Map)) {
      if (dirSrc && !IMAGE_CACHE.has(dirSrc)) {
        getBase64Image(dirSrc);
      }
    }
  }
  if (config.dirAnimBase64Map) {
    for (const frames of Object.values(config.dirAnimBase64Map)) {
      if (!frames) continue;
      for (const frameSrc of frames) {
        if (frameSrc && !IMAGE_CACHE.has(frameSrc)) {
          getBase64Image(frameSrc);
        }
      }
    }
  }
  const animFrames = options?.dir ? config.dirAnimBase64Map?.[options.dir] : undefined;
  let activeBase64 = (options?.dir && config.dirBase64Map?.[options.dir]) || config.base64;
  if (animFrames && animFrames.length > 0 && options?.isMoving) {
    const fps = Math.max(1, (config.fps ?? 6) * (options.animSpeedMult ?? 1));
    const idx = Math.floor(Math.max(0, timeSec) * fps) % animFrames.length;
    activeBase64 = animFrames[idx] || activeBase64;
  }
  if (!activeBase64) return false;
  const src = getBase64Image(activeBase64);
  if (!src) return false;

  const dims = getSourceDimensions(src);
  if (!dims.ready) return false;

  const atlasDef = BASE64_ATLAS_REGISTRY[activeBase64];
  const cellW = config.cellWidth || atlasDef?.cellWidth || dims.width;
  const cellH = config.cellHeight || atlasDef?.cellHeight || dims.height;
  if (cellW <= 0 || cellH <= 0) return false;

  const baseCol = config.col ?? 0;
  const frameCount = Math.max(1, config.frameCount ?? 1);
  const fps = Math.max(1, config.fps ?? 6);
  const animOffset = frameCount > 1 ? Math.floor(timeSec * fps) % frameCount : 0;
  const col = baseCol + animOffset;

  let row = config.row ?? 0;
  if (
    options?.stateName &&
    config.stateRowMap &&
    config.stateRowMap[options.stateName] !== undefined
  ) {
    row = config.stateRowMap[options.stateName];
  } else if (options?.dir && config.dirRowMap && config.dirRowMap[options.dir] !== undefined) {
    row = config.dirRowMap[options.dir]!;
  }

  const { srcX, srcY } = resolveSpriteStripSliceCoords(
    dims.width,
    dims.height,
    col,
    row,
    cellW,
    cellH
  );

  const scale = config.scale ?? 1;
  const destW = (config.renderWidth ?? options?.defaultWidth ?? cellW) * scale;
  const destH = (config.renderHeight ?? options?.defaultHeight ?? cellH) * scale;
  if (
    !Number.isFinite(sx) ||
    !Number.isFinite(sy) ||
    !Number.isFinite(destW) ||
    !Number.isFinite(destH) ||
    destW <= 0 ||
    destH <= 0
  ) {
    return false;
  }

  const anchor = config.anchor ?? options?.defaultAnchor ?? 'top-left';
  const pivotX = sx + (config.offsetX ?? 0);
  const pivotY = sy + (config.offsetY ?? 0);

  const useEastTransform = Boolean(
    (config.orientFromEast || options?.transformFromEast) && options?.dir
  );
  const eastTransform = useEastTransform
    ? // Safe: `useEastTransform` is true only when `options?.dir` is truthy on line 356
      getEastDirectionalTransform(options!.dir!)
    : { scaleX: 1, scaleY: 1, rotationRad: 0 };
  const rawTotalRotation = eastTransform.rotationRad + (options?.extraRotationRad ?? 0);
  const totalRotation = Number.isFinite(rawTotalRotation) ? rawTotalRotation : 0;
  const hasTransform =
    eastTransform.scaleX !== 1 || eastTransform.scaleY !== 1 || totalRotation !== 0;

  let drawX = hasTransform ? 0 : pivotX;
  let drawY = hasTransform ? 0 : pivotY;

  if (anchor === 'center') {
    drawX -= destW / 2;
    drawY -= destH / 2;
  } else if (anchor === 'bottom-center') {
    drawX -= destW / 2;
    drawY -= destH;
  }

  const prevSmoothing = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;

  if (hasTransform) {
    g.save();
    g.translate(Math.round(pivotX), Math.round(pivotY));
    if (eastTransform.scaleX !== 1 || eastTransform.scaleY !== 1) {
      g.scale(eastTransform.scaleX, eastTransform.scaleY);
    }
    if (totalRotation !== 0) {
      g.rotate(totalRotation);
    }
  }

  const activeOutline =
    options?.overrideOutlineColor || config.outlineColor || options?.outlineColor;
  if (activeOutline) {
    const outlined = getOutlinedSpriteCanvas(
      activeBase64,
      src,
      srcX,
      srcY,
      cellW,
      cellH,
      activeOutline
    );
    if (outlined) {
      g.drawImage(
        outlined,
        0,
        0,
        outlined.width,
        outlined.height,
        Math.round(drawX - scale),
        Math.round(drawY - scale),
        destW + scale * 2,
        destH + scale * 2
      );
    } else {
      g.drawImage(
        src,
        srcX,
        srcY,
        cellW,
        cellH,
        Math.round(drawX),
        Math.round(drawY),
        destW,
        destH
      );
    }
  } else {
    g.drawImage(
      src,
      srcX,
      srcY,
      cellW,
      cellH,
      Math.round(drawX),
      Math.round(drawY),
      destW,
      destH
    );
  }

  if (options?.isHurt) {
    const hurtSil = getHurtSilhouetteCanvas(activeBase64, src, srcX, srcY, cellW, cellH);
    if (hurtSil) {
      const prevAlpha = g.globalAlpha;
      g.globalAlpha = prevAlpha * 0.65;
      g.drawImage(hurtSil, 0, 0, cellW, cellH, Math.round(drawX), Math.round(drawY), destW, destH);
      g.globalAlpha = prevAlpha;
    } else {
      g.fillStyle = 'rgba(255, 255, 255, 0.55)';
      g.fillRect(Math.round(drawX), Math.round(drawY), destW, destH);
    }
  }

  if (hasTransform) {
    g.restore();
  }

  g.imageSmoothingEnabled = prevSmoothing;
  return true;
}
