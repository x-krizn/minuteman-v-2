/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  getChunkCoordsFromPx,
  getRoomDimensions,
  isChunkedExpanseRoom,
  makeChunkPersistenceKey,
  SCREEN_H,
  SCREEN_W,
} from '../constants';
import { getBiomeDefinition } from '../database/world';
import { OrionState } from '../types';
import { getOrionGraphicsSettings } from './graphicsSettingsStore';
import {
  drawBiomeWeatherLayer,
  drawDynamicLightingAndBloomPass,
  drawEnhancedProjectilesAndBladeTrails,
  drawLitOccluderAndEntitySpecularRims,
  drawParticlesPass,
} from './render/effectsRenderer';
import { renderDepthSortedEntitiesAndProps } from './render/entityRenderer';
import { drawEquipmentAndStatusEffectsPass } from './render/equipmentVfxRenderer';
import { renderWorldLayer0And1 } from './render/worldRenderer';
import {
  drawAetherFogWayfindingTells,
  drawOutlinedCanvasText,
} from './renderHudAndFogTells';
import { updateChunkedRoomStreaming } from './worldSystem';

export * from './render/spriteAtlasCache';
export * from './render/worldRenderer';
export * from './render/effectsRenderer';
export * from './render/entityRenderer';
export { drawAetherFogWayfindingTells, drawOutlinedCanvasText };

// ─── 1X PIXEL-ART BASE BUFFER FOR HYBRID ASPECT-LOCKED POST-FX UPSCALING ─────

let basePixelArtCanvas: HTMLCanvasElement | null = null;
let basePixelArtCtx: CanvasRenderingContext2D | null = null;
let lastBoundMainCanvas: HTMLCanvasElement | null = null;

function disableCanvasSmoothing(ctx: CanvasRenderingContext2D): void {
  ctx.imageSmoothingEnabled = false;
  const vendorCtx = ctx as unknown as Record<string, boolean>;
  if ('webkitImageSmoothingEnabled' in vendorCtx) vendorCtx.webkitImageSmoothingEnabled = false;
  if ('mozImageSmoothingEnabled' in vendorCtx) vendorCtx.mozImageSmoothingEnabled = false;
  if ('msImageSmoothingEnabled' in vendorCtx) vendorCtx.msImageSmoothingEnabled = false;
}

function getBasePixelArtContext(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  if (!basePixelArtCanvas) {
    basePixelArtCanvas = document.createElement('canvas');
    basePixelArtCanvas.width = SCREEN_W;
    basePixelArtCanvas.height = SCREEN_H;
    basePixelArtCtx = basePixelArtCanvas.getContext('2d', { alpha: false });
    if (basePixelArtCtx) {
      disableCanvasSmoothing(basePixelArtCtx);
    }
  }
  if (!basePixelArtCtx) return null;
  return { canvas: basePixelArtCanvas, ctx: basePixelArtCtx };
}

/**
 * Restores the shared display canvas back to native `160x144` resolution when exiting Project Orion.
 */
export function resetOrionCanvasResolution(g?: CanvasRenderingContext2D): void {
  const targetCanvas = g?.canvas ?? lastBoundMainCanvas;
  if (!targetCanvas) return;
  if (targetCanvas.width !== SCREEN_W || targetCanvas.height !== SCREEN_H) {
    targetCanvas.width = SCREEN_W;
    targetCanvas.height = SCREEN_H;
    const ctx = targetCanvas.getContext('2d');
    if (ctx) {
      disableCanvasSmoothing(ctx);
    }
  }
}

// ─── 2.5D DEPTH-SORTED SCENE RENDERER (`drawOrionGame`) ──────────────────────

/**
 * Top-level per-frame canvas render orchestrator for Project Orion (`10:9` `160:144` aspect-locked viewport).
 * Keeps world terrain, 2.5D sprites, entities, and pixel particles at authentic nearest-neighbor `1x` (`160x144`)
 * pixel art resolution while upscaling lighting, shadow cones, specular rim glints, blade trails, weather,
 * Bayer penumbra dithering, and gritty film grain to `1x–4x` (`160x144` up to `640x576`).
 */
export function drawOrionGame(
  g: CanvasRenderingContext2D,
  rooms: Record<string, string[]>,
  state: OrionState
): void {
  const gfx = getOrionGraphicsSettings();
  const scale = gfx.effectsScale || 1;
  const outW = SCREEN_W * scale; // 160, 320, 480, or 640
  const outH = SCREEN_H * scale; // 144, 288, 432, or 576 (strict 10:9 aspect lock)

  if (g.canvas) {
    lastBoundMainCanvas = g.canvas;
    if (g.canvas.width !== outW || g.canvas.height !== outH) {
      g.canvas.width = outW;
      g.canvas.height = outH;
    }
  }
  disableCanvasSmoothing(g);

  if (isChunkedExpanseRoom(state.room)) {
    const { cx, cy } = getChunkCoordsFromPx(state.x, state.y);
    const chunkKey = makeChunkPersistenceKey(state.room, cx, cy);
    if (!state.generatedChunks?.[chunkKey] || !rooms[state.room]) {
      updateChunkedRoomStreaming(rooms, state, true);
    }
  }

  const room = rooms[state.room];
  const { widthPx, heightPx } = getRoomDimensions(room);
  const activeBiome = getBiomeDefinition(state.biomeId);

  // Compute smooth clamped camera (centered if room dimension is smaller than SCREEN_W / SCREEN_H)
  const targetCamX =
    widthPx <= SCREEN_W
      ? -Math.floor((SCREEN_W - widthPx) / 2)
      : Math.max(0, Math.min(widthPx - SCREEN_W, state.x - SCREEN_W / 2));
  const targetCamY =
    heightPx <= SCREEN_H
      ? -Math.floor((SCREEN_H - heightPx) / 2)
      : Math.max(0, Math.min(heightPx - SCREEN_H, state.y - SCREEN_H / 2));

  if (
    state.camRoomId !== state.room ||
    state.camX === undefined ||
    state.camY === undefined
  ) {
    state.camX = targetCamX;
    state.camY = targetCamY;
    state.camRoomId = state.room;
  } else {
    state.camX += (targetCamX - state.camX) * 0.22;
    state.camY += (targetCamY - state.camY) * 0.22;
  }

  let shakeOffsetX = 0;
  let shakeOffsetY = 0;
  if (
    gfx.screenShakeScale > 0 &&
    ((state.hitstopTimer || 0) > 0 || (state.flickerTimer || 0) > 0.15)
  ) {
    const amp = ((state.hitstopTimer || 0) > 0 ? 1.8 : 1.1) * gfx.screenShakeScale;
    shakeOffsetX = Math.round(Math.sin((state.t || 0) * 140) * amp);
    shakeOffsetY = Math.round(Math.cos((state.t || 0) * 115) * amp);
  }

  const camX = Math.round(state.camX) + shakeOffsetX;
  const camY = Math.round(state.camY) + shakeOffsetY;

  // PASS A: Crisp 1x Pixel-Art World, Entities, Props & Pixel Particles (160x144 Native Texel Grid)
  const baseBuffer = scale > 1 ? getBasePixelArtContext() : null;
  const pixelCtx = baseBuffer ? baseBuffer.ctx : g;

  pixelCtx.save();
  pixelCtx.setTransform(1, 0, 0, 1, 0, 0);
  disableCanvasSmoothing(pixelCtx);
  pixelCtx.fillStyle = '#030309';
  pixelCtx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  pixelCtx.translate(-camX, -camY);

  // 1 & 2. LAYER 0 & 1: Ground, Water Reflections, Shadows, Landmarks & Walls (Crisp 1x Pixel Art)
  renderWorldLayer0And1(pixelCtx, room, activeBiome, state);

  // 3. LAYER 2: Collect & Depth-Sort Entities, Pickups, Props & Player Mech (Crisp 1x Pixel Art)
  renderDepthSortedEntitiesAndProps(pixelCtx, room, activeBiome, state);
  pixelCtx.restore();

  if (baseBuffer) {
    // Integer nearest-neighbor blit of the 160x144 pixel-art base buffer onto the (160*scale x 144*scale) main surface
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    disableCanvasSmoothing(g);
    g.drawImage(baseBuffer.canvas, 0, 0, SCREEN_W, SCREEN_H, 0, 0, outW, outH);
    g.restore();
  }

  // PASS B: Aspect-Locked Upscaled World FX, Specular Rims, Weather & Gritty S-Curve Lighting
  g.save();
  g.setTransform(scale, 0, 0, scale, 0, 0);

  // 4A. LAYER 2.8: Directional Specular Rim Highlights on Lit Masonry Walls, Trees & Entities
  drawLitOccluderAndEntitySpecularRims(g, room, state, camX, camY);

  // 4B. LAYER 3: Equipment/Status Effects, Weapon Blade Cuts, Projectiles & Directional Spark/Spatter Particles (Below Lighting Layer)
  g.save();
  g.translate(-camX, -camY);
  drawEquipmentAndStatusEffectsPass(g, state);
  drawEnhancedProjectilesAndBladeTrails(g, state);
  drawParticlesPass(g, state);
  g.restore();

  // 4C. LAYER 3.5: Aether Fog Threshold Environmental Tells & Poe Lantern Resonance (Below Lighting Layer)
  drawAetherFogWayfindingTells(g, state, room, camX, camY);

  // 5. LAYER 4: Biome Atmospheric Weather & Cursed-Bog Miasma/Spore Pass (Below Lighting Layer)
  drawBiomeWeatherLayer(g, activeBiome, state, room);

  // 6. LAYER 5: Gritty S-Curve Dynamic Lighting, Harsh Shadow Cones, Bayer Dither, Film Grain & Bloom
  drawDynamicLightingAndBloomPass(g, room, activeBiome, state, camX, camY);

  // 7. LAYER 6: Campfire Rest Fade-Out / Full-Black Midpoint / Fade-In Immersion Curtain
  drawCampfireRestFadeOverlay(g, state, camX, camY);

  g.restore();
}

/**
 * Draws the Campfire Rest fade-to-black and fade-in immersion curtain over the `160×144` viewport.
 */
export function drawCampfireRestFadeOverlay(
  g: CanvasRenderingContext2D,
  state: OrionState,
  camX: number,
  camY: number
): void {
  const seq = state.restSequence;
  if (!seq) return;

  const progress = Math.max(0, Math.min(1, seq.elapsed / Math.max(0.1, seq.duration)));
  let curtainAlpha = 0;
  if (progress < 0.42) {
    curtainAlpha = progress / 0.42;
  } else if (progress <= 0.62) {
    curtainAlpha = 1.0;
  } else {
    curtainAlpha = Math.max(0, 1 - (progress - 0.62) / 0.38);
  }

  if (curtainAlpha <= 0.01) return;

  g.save();
  g.fillStyle = `rgba(3, 3, 9, ${curtainAlpha.toFixed(3)})`;
  g.fillRect(0, 0, SCREEN_W, SCREEN_H);

  // Soft dying/rekindling ember glow around the hearth during the fade transition
  const emberVisibility = Math.max(0, 1 - Math.abs(progress - 0.5) * 1.4) * (1 - curtainAlpha * 0.72);
  if (emberVisibility > 0.02) {
    const sx = Math.max(16, Math.min(SCREEN_W - 16, seq.campfireX - camX));
    const sy = Math.max(16, Math.min(SCREEN_H - 16, seq.campfireY - camY));
    const grad = g.createRadialGradient(sx, sy, 2, sx, sy, 36);
    grad.addColorStop(0, `rgba(245, 158, 11, ${(emberVisibility * 0.45).toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(217, 119, 6, ${(emberVisibility * 0.2).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, SCREEN_W, SCREEN_H);
  }

  // Centered compact hearth banner & status cue during the full-black midpoint hold
  if (curtainAlpha > 0.72) {
    const textAlpha = Math.min(1, (curtainAlpha - 0.72) / 0.28);
    const centerX = Math.floor(SCREEN_W * 0.5);
    const centerY = Math.floor(SCREEN_H * 0.5);
    const label = seq.midpointTriggered ? 'HEARTH RESTORED' : 'RESTING BY THE FIRE';

    g.globalAlpha = textAlpha * 0.94;
    // Compact obsidian plaque behind the centered hearth caption
    const plaqueW = 96;
    const plaqueH = 14;
    g.fillStyle = 'rgba(7, 10, 18, 0.88)';
    g.fillRect(centerX - plaqueW / 2, centerY - plaqueH / 2, plaqueW, plaqueH);
    g.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    g.lineWidth = 0.75;
    g.strokeRect(
      centerX - plaqueW / 2 + 0.5,
      centerY - plaqueH / 2 + 0.5,
      plaqueW - 1,
      plaqueH - 1
    );

    g.font = '5px "orion-font", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    drawOutlinedCanvasText(
      g,
      label,
      centerX,
      centerY,
      seq.midpointTriggered ? '#fef08a' : '#fde68a',
      '#020617',
      'center'
    );
  }

  g.restore();
}
