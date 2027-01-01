/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Z_SCALE } from '../../constants';
import {
  BladeTrailEffect,
  OrionParticle,
  OrionProjectile,
  OrionState,
  ProjectileVisualShape,
} from '../../types';
import {
  clampTacticalProjectileLightRadius,
  inferDamageTypeFromContext,
  inferVfxWeaponCategory,
  resolveTacticalVfxProfile,
} from './tacticalVfxRenderer';
import {
  getBonusSourcePalette,
  resolveAuthoritativeTrailStyle,
  shouldUseRangedReleaseGraphic,
} from '../combat/actionChoreography';
import { drawThinCurvedTurbineChain } from './turbineChainRenderer';

// ─── METAL SLUG / SNK WARM-INDUSTRIAL PALETTE ─────────────────────────────────
const RM_FLASH = '#fff7d6';
const RM_YELLOW = '#fde047';
const RM_ORANGE = '#f97316';
const RM_RUST = '#c2410c';
const RM_CRIMSON = '#991b1b';
const RM_SMOKE_HI = '#a8a29e';
const RM_SMOKE_MID = '#57534e';
const RM_SMOKE_DARK = '#292524';
const RM_SOOT = '#1c1917';
const RM_OUTLINE = '#140e0b';
const RM_STEEL_HI = '#f8fafc';
const RM_STEEL_MID = '#94a3b8';
const RM_STEEL_DARK = '#475569';
const RM_BRASS_HI = '#fde047';
const RM_BRASS_LO = '#a16207';

/**
 * Stepped animation frame stage for multi-frame SNK/Neo Geo pixel explosions.
 */
export type RetroModernExplosionPhase =
  | 'flash'
  | 'fireball'
  | 'cauliflower'
  | 'smoke'
  | 'scorch';

/**
 * Quantizes normalized animation progress `[0, 1]` into a discrete cel index `[0, totalFrames - 1]`
 * for crisp arcade stepped timing without slowing underlying physics.
 */
export function quantizeArcadeFrame(progress: number, totalFrames: number): number {
  const safeFrames = Number.isFinite(totalFrames) ? Math.max(1, Math.floor(totalFrames)) : 1;
  const safeProgress = Number.isFinite(progress) ? progress : 0;
  const clamped = Math.max(0, Math.min(0.9999, safeProgress));
  return Math.floor(clamped * safeFrames);
}

/**
 * Resolves the active 5-frame Metal Slug explosion cel phase and expansion ratio.
 */
export function computeRetroModernExplosionPhase(progress: number): {
  frame: number;
  phase: RetroModernExplosionPhase;
  radiusScale: number;
} {
  const frame = quantizeArcadeFrame(progress, 5);
  const phases: RetroModernExplosionPhase[] = [
    'flash',
    'fireball',
    'cauliflower',
    'smoke',
    'scorch',
  ];
  const scales = [0.46, 0.72, 0.92, 1.0, 1.06];
  return {
    frame,
    phase: phases[frame] || 'scorch',
    radiusScale: scales[frame] ?? 1.0,
  };
}

/**
 * Clamps projectile dynamic light radius under Retro-Modern mode so beam glints remain tight
 * while blasts emit a warm amber arcade pop.
 */
export function clampRetroModernProjectileLightRadius(
  projectile: Pick<OrionProjectile, 'lightRadius' | 'visualShape' | 'damageType'>
): number {
  const base = clampTacticalProjectileLightRadius(projectile);
  if (projectile.visualShape === 'rocket' || projectile.visualShape === 'blast_shell' || projectile.damageType === 'Blast') {
    return Math.min(26, Math.max(base, (projectile.lightRadius || 0) * 0.74));
  }
  return base;
}

// ─── 1× INTEGER PIXEL-ART PRIMITIVES ─────────────────────────────────────────

function plotPx(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string
): void {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function plotBresenhamLine(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  ditherMod: number = 0,
  skipMask: number = 0
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  let step = 0;

  g.fillStyle = color;
  for (let guard = 0; guard < 128; guard++) {
    if (ditherMod <= 0 || ((ix0 + iy0) & ditherMod) === skipMask) {
      g.fillRect(ix0, iy0, 1, 1);
    }
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
    step++;
    if (step > 128) break;
  }
}

/**
 * Draws a crisp integer-snapped disc with optional top-left warm cel highlight,
 * checkerboard dither dissolution, and 1px espresso edge accents.
 */
function plotPixelDisc(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fillColor: string,
  opts?: {
    highlightColor?: string;
    outlineColor?: string;
    dither?: 'none' | 'half' | 'sparse';
    ySquash?: number;
  }
): void {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const r = Math.max(0.8, radius);
  const rx = Math.ceil(r);
  const ySq = opts?.ySquash ?? 1.0;
  const ry = Math.ceil(r * ySq);
  const rSq = r * r;
  const outRSq = (r + 0.95) * (r + 0.95);
  const dither = opts?.dither ?? 'none';

  for (let dy = -ry - 1; dy <= ry + 1; dy++) {
    const ny = dy / ySq;
    for (let dx = -rx - 1; dx <= rx + 1; dx++) {
      const distSq = dx * dx + ny * ny;
      const px = icx + dx;
      const py = icy + dy;

      if (distSq <= rSq) {
        if (dither === 'half' && ((px + py) & 1) !== 0) continue;
        if (dither === 'sparse' && (((px & 1) !== 0) || ((py & 1) !== 0))) continue;
        // Top-left cel highlight crescent
        if (opts?.highlightColor && dx + ny < -r * 0.25 && distSq > rSq * 0.18) {
          g.fillStyle = opts.highlightColor;
        } else {
          g.fillStyle = fillColor;
        }
        g.fillRect(px, py, 1, 1);
      } else if (
        opts?.outlineColor &&
        dither === 'none' &&
        distSq <= outRSq &&
        ((px + py) & 1) === 0
      ) {
        // Subtle dotted 1px dark rim (authentic Metal Slug contour without chunky vector stroke)
        g.fillStyle = opts.outlineColor;
        g.fillRect(px, py, 1, 1);
      }
    }
  }
}

/**
 * Draws a sharp 4-point SNK/Neo Geo impact cross star on integer pixel coordinates.
 */
function plotStar4(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  armLen: number,
  armColor: string,
  coreColor: string = RM_FLASH
): void {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const len = Math.max(1, Math.round(armLen));

  g.fillStyle = armColor;
  for (let d = 1; d <= len; d++) {
    g.fillRect(ix + d, iy, 1, 1);
    g.fillRect(ix - d, iy, 1, 1);
    g.fillRect(ix, iy + d, 1, 1);
    g.fillRect(ix, iy - d, 1, 1);
  }
  g.fillStyle = coreColor;
  g.fillRect(ix, iy, 1, 1);
}

/**
 * Draws a tiny tumbling brass casing fleck flying out from ballistic shots.
 */
function plotBrassCasing(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  spinFrame: number
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if ((spinFrame & 1) === 0) {
    g.fillStyle = RM_BRASS_HI;
    g.fillRect(ix, iy, 1, 1);
    g.fillStyle = RM_BRASS_LO;
    g.fillRect(ix + 1, iy, 1, 1);
  } else {
    g.fillStyle = RM_BRASS_HI;
    g.fillRect(ix, iy, 1, 1);
    g.fillStyle = RM_BRASS_LO;
    g.fillRect(ix, iy + 1, 1, 1);
  }
}

/**
 * Plots an integer-snapped crescent weapon smear arc with bright leading edge and 1px dither tail.
 */
function plotDitheredCrescentArc(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAng: number,
  endAng: number,
  thickness: number,
  edgeColor: string,
  bodyColor: string,
  fadeStage: number
): void {
  const steps = Math.max(14, Math.round(radius * Math.abs(endAng - startAng) * 1.6));
  const placed = new Set<string>();

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = startAng + (endAng - startAng) * t;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);

    // Taper from sharp tail to thick leading edge
    const band = Math.max(0.6, thickness * Math.sin(Math.PI * Math.pow(t, 0.72)));
    const layers = Math.max(1, Math.round(band));

    for (let l = 0; l < layers; l++) {
      const rOff = radius - l * 0.9;
      const px = Math.round(cx + cos * rOff);
      const py = Math.round(cy + sin * rOff);
      const key = `${px},${py}`;
      if (placed.has(key)) continue;

      // Tail & fade-stage checkerboard dissolution
      const isTail = t < 0.34 + fadeStage * 0.22;
      if (fadeStage >= 2 && isTail && ((px + py) & 1) !== 0) continue;
      if (fadeStage >= 3 && ((px & 1) !== 0 || (py & 1) !== 0)) continue;
      if (l >= 1 && isTail && ((px + py) & 1) !== 0) continue;

      placed.add(key);
      g.fillStyle = l === 0 && t > 0.32 ? edgeColor : bodyColor;
      g.fillRect(px, py, 1, 1);
    }
  }
}

// ─── MULTI-FRAME METAL SLUG EXPLOSION ────────────────────────────────────────

function drawRetroModernExplosion(
  g: CanvasRenderingContext2D,
  ix: number,
  iy: number,
  maxR: number,
  progress: number,
  seed: number
): void {
  const { frame, phase, radiusScale } = computeRetroModernExplosionPhase(progress);
  const r = Math.max(5, Math.min(20, maxR * 0.56)) * radiusScale;

  // Deterministic lobe offsets resembling hand-pixeled cauliflower explosion clouds
  const lobes = [
    { dx: 0, dy: -r * 0.16, sr: r * 0.62 },
    { dx: -r * 0.45, dy: -r * 0.08, sr: r * 0.48 },
    { dx: r * 0.44, dy: -r * 0.04, sr: r * 0.46 },
    { dx: -r * 0.18, dy: -r * 0.46, sr: r * 0.42 },
    { dx: r * 0.22, dy: r * 0.2, sr: r * 0.38 },
  ];

  if (phase === 'flash') {
    // Frame 0: crisp white-cream hitstop flash star + tight yellow core
    plotPixelDisc(g, ix, iy, r * 0.85, RM_YELLOW, { highlightColor: RM_FLASH, ySquash: 0.72 });
    plotStar4(g, ix, iy, r * 1.55, RM_YELLOW, RM_FLASH);
    plotStar4(g, ix + 1, iy - 1, r * 0.8, RM_FLASH, RM_FLASH);
    return;
  }

  if (phase === 'fireball') {
    // Frame 1: bright yellow-orange billowing lobes with cream highlights
    for (let i = 0; i < lobes.length; i++) {
      const lb = lobes[i];
      plotPixelDisc(g, ix + lb.dx, iy + lb.dy * 0.72, lb.sr, RM_ORANGE, {
        highlightColor: RM_YELLOW,
        outlineColor: RM_OUTLINE,
      });
    }
    plotPixelDisc(g, ix, iy - 1, r * 0.44, RM_FLASH, { highlightColor: RM_FLASH });
    plotStar4(g, ix + ((seed % 3) - 1) * 2, iy - 2, 3, RM_FLASH, RM_FLASH);
    return;
  }

  if (phase === 'cauliflower') {
    // Frame 2: tangerine/rust expanding cauliflower cloud with ember sparks
    for (let i = 0; i < lobes.length; i++) {
      const lb = lobes[i];
      const lift = (i % 2 === 0 ? -1.5 : -0.6);
      plotPixelDisc(g, ix + lb.dx * 1.08, iy + lb.dy * 0.76 + lift, lb.sr * 1.05, RM_RUST, {
        highlightColor: RM_ORANGE,
        outlineColor: RM_OUTLINE,
      });
    }
    plotPixelDisc(g, ix - 1, iy - 2, r * 0.36, RM_YELLOW, { dither: 'half' });
    // Flying pixel shrapnel ticks
    for (let s = 0; s < 4; s++) {
      const ang = seed * 0.7 + s * (Math.PI / 2) + 0.4;
      plotPx(g, ix + Math.cos(ang) * (r + 3), iy + Math.sin(ang) * (r + 2) * 0.7, s % 2 === 0 ? RM_YELLOW : RM_ORANGE);
    }
    return;
  }

  if (phase === 'smoke') {
    // Frame 3: warm grey-charcoal rising smoke puffs with lingering rust under-glow
    for (let i = 0; i < lobes.length; i++) {
      const lb = lobes[i];
      plotPixelDisc(g, ix + lb.dx * 1.15, iy + lb.dy * 0.75 - 3, lb.sr * 0.96, RM_SMOKE_MID, {
        highlightColor: RM_SMOKE_HI,
        outlineColor: RM_SMOKE_DARK,
        dither: i === 4 ? 'half' : 'none',
      });
    }
    // Fading ember pixel core
    plotPixelDisc(g, ix, iy - 2, Math.max(1.5, r * 0.25), RM_RUST, { dither: 'half' });
    // Pixel scorch ellipse on ground
    plotPixelDisc(g, ix, iy + 2, r * 0.72, RM_SOOT, { dither: 'half', ySquash: 0.48 });
    return;
  }

  // Frame 4: sparse dithering smoke wisps & scorch marks
  for (let i = 0; i < 3; i++) {
    const lb = lobes[i];
    plotPixelDisc(g, ix + lb.dx * 1.25, iy + lb.dy * 0.75 - 5 - frame * 0.2, lb.sr * 0.72, RM_SMOKE_MID, {
      dither: 'sparse',
    });
  }
  plotPixelDisc(g, ix, iy + 2, r * 0.6, RM_SOOT, { dither: 'sparse', ySquash: 0.45 });
}

// ─── WEAPON × DAMAGE TRAILS & ARCS ───────────────────────────────────────────

function drawRetroModernTrail(
  g: CanvasRenderingContext2D,
  trail: BladeTrailEffect,
  state: OrionState
): void {
  const progress = 1 - Math.max(0, trail.life / Math.max(0.01, trail.maxLife));
  const frame4 = quantizeArcadeFrame(progress, 4);
  if (progress >= 0.98) return;

  const style = trail.style || 'slash';
  const activeWeaponId =
    trail.weaponId ||
    (!trail.isEnemy ? state.equipmentSlots?.slot1 || state.equippedWeapons?.[0] : undefined);
  const dmgType = inferDamageTypeFromContext({
    explicitDamageType: trail.damageType,
    trailStyle: style,
  });
  const wpnCat = inferVfxWeaponCategory({
    explicitCategory: trail.weaponCategory,
    weaponId: activeWeaponId,
    trailStyle: style,
    damageType: dmgType,
    isEnemy: trail.isEnemy,
  });
  const prof = resolveTacticalVfxProfile(wpnCat, dmgType, trail.color, trail.coreColor);
  const resolvedStyle = resolveAuthoritativeTrailStyle(trail.style, prof.trailArchetype);

  const cy = trail.y - trail.z * Z_SCALE - 6;
  const cos = Math.cos(trail.angle);
  const sin = Math.sin(trail.angle);
  const px = -sin;
  const py = cos;
  const seed = Math.abs(Math.round(trail.x * 3 + trail.y * 7));

  g.save();

  // 1. MULTI-FRAME EXPLOSIONS (Slam with overhead drop streak vs radial Shockwave)
  if (resolvedStyle === 'slam' || resolvedStyle === 'shockwave') {
    const isDirectSlam = resolvedStyle === 'slam';
    const offset = isDirectSlam ? (trail.length ?? 13) : 0;
    const maxR = Math.min(34, trail.width || trail.radius || 22);
    const ix = trail.x + cos * offset;
    const iy = trail.y + sin * offset - trail.z * Z_SCALE;
    if (isDirectSlam && frame4 <= 1) {
      // Crisp integer downward plunge line distinguishing melee SLAM from radial SHOCKWAVE
      const topY = iy - (frame4 === 0 ? 14 : 9);
      plotBresenhamLine(g, ix - 1, topY, ix - 1, iy - 1, RM_OUTLINE);
      plotBresenhamLine(g, ix, topY, ix, iy - 1, frame4 === 0 ? RM_FLASH : RM_YELLOW);
      plotBresenhamLine(g, ix + 1, topY + 2, ix + 1, iy - 1, RM_ORANGE);
    }
    drawRetroModernExplosion(g, ix, iy, maxR, progress, seed);
    g.restore();
    return;
  }

  // 2. SPEAR / NEEDLE THRUST (crisp integer lance + V-barbs + 4-pt puncture star)
  if (resolvedStyle === 'thrust') {
    const reach = (trail.length || trail.radius || 32) * (0.76 + frame4 * 0.08);
    const startDist = 4 + frame4 * 3;
    const sx = trail.x + cos * startDist;
    const sy = cy + sin * startDist;
    const tx = trail.x + cos * reach;
    const ty = cy + sin * reach;

    const ditherMod = frame4 >= 2 ? 1 : 0;
    plotBresenhamLine(g, sx + px, sy + py, tx + px, ty + py, RM_OUTLINE, 1, 0);
    plotBresenhamLine(g, sx, sy, tx, ty, frame4 === 0 ? RM_FLASH : prof.primaryColor, ditherMod, 0);
    plotBresenhamLine(g, sx + cos * 2, sy + sin * 2, tx, ty, RM_STEEL_HI, ditherMod, 0);

    // Puncture V-barbs
    const bx = trail.x + cos * (startDist + (reach - startDist) * 0.62);
    const by = cy + sin * (startDist + (reach - startDist) * 0.62);
    plotBresenhamLine(g, bx - cos * 3 + px * 2, by - sin * 3 + py * 2, bx, by, prof.sparkColor);
    plotBresenhamLine(g, bx - cos * 3 - px * 2, by - sin * 3 - py * 2, bx, by, prof.sparkColor);
    plotStar4(g, tx, ty, Math.max(1, 3 - frame4), frame4 === 0 ? RM_YELLOW : prof.sparkColor, RM_FLASH);
    g.restore();
    return;
  }

  // 3. SHIELD BASH (integer chevron brace + deflection sparks)
  if (resolvedStyle === 'bash') {
    const r = (trail.radius || 18) * (0.75 + frame4 * 0.07);
    const halfSpan = Math.min(14, (trail.width || 14) * 0.48);
    const bx = trail.x + cos * (r * 0.72);
    const by = cy + sin * (r * 0.72);
    const dither = frame4 >= 2 ? 1 : 0;
    plotBresenhamLine(
      g,
      bx + px * halfSpan - cos * 3,
      by + py * halfSpan - sin * 3,
      bx + cos * 2,
      by + sin * 2,
      frame4 === 0 ? RM_FLASH : prof.primaryColor,
      dither,
      0
    );
    plotBresenhamLine(
      g,
      bx - px * halfSpan - cos * 3,
      by - py * halfSpan - sin * 3,
      bx + cos * 2,
      by + sin * 2,
      frame4 === 0 ? RM_FLASH : prof.primaryColor,
      dither,
      0
    );
    plotStar4(g, bx + cos * 2, by + sin * 2, Math.max(1, 2 - frame4), RM_YELLOW, RM_FLASH);
    g.restore();
    return;
  }

  // 4. FIREARM MUZZLE STAR + SMOKE PUFF + FLYING BRASS CASING
  if (shouldUseRangedReleaseGraphic(resolvedStyle, prof.trailArchetype) && prof.trailArchetype === 'muzzle_flash') {
    const mx = trail.x + cos * 8;
    const my = cy + sin * 8;
    if (frame4 === 0) {
      plotStar4(g, mx, my, 4, RM_YELLOW, RM_FLASH);
      plotPixelDisc(g, mx + cos * 2, my + sin * 2, 1.8, RM_ORANGE, { highlightColor: RM_FLASH });
    } else if (frame4 === 1) {
      plotStar4(g, mx + cos, my + sin, 2, RM_ORANGE, RM_YELLOW);
      plotPixelDisc(g, mx + cos * 3, my + sin * 3 - 1, 1.5, RM_SMOKE_HI);
    } else {
      plotPixelDisc(g, mx + cos * 4, my + sin * 4 - frame4, 1.6, RM_SMOKE_MID, {
        dither: frame4 === 2 ? 'half' : 'sparse',
      });
    }
    // Ejected spinning brass shell casing arcing down-side
    const casX = trail.x + cos * 3 + px * (3 + frame4 * 2.2);
    const casY = cy + sin * 3 + py * (2 + frame4) - (frame4 <= 1 ? 2 : -frame4);
    plotBrassCasing(g, casX, casY, frame4);
    g.restore();
    return;
  }

  // 5. BOW RELEASE (crisp taut chevron & slip pixels)
  if (shouldUseRangedReleaseGraphic(resolvedStyle, prof.trailArchetype) && prof.trailArchetype === 'bow_release') {
    const mx = trail.x + cos * 7;
    const my = cy + sin * 7;
    plotBresenhamLine(g, mx - cos * 1 + px * 3, my - sin * 1 + py * 3, mx + cos * 2, my + sin * 2, RM_STEEL_HI, frame4 >= 2 ? 1 : 0, 0);
    plotBresenhamLine(g, mx - cos * 1 - px * 3, my - sin * 1 - py * 3, mx + cos * 2, my + sin * 2, RM_STEEL_HI, frame4 >= 2 ? 1 : 0, 0);
    g.restore();
    return;
  }

  // 6. NATURAL CLAW RAKE (3 parallel integer pixel scratches)
  if (resolvedStyle === 'claw_bite') {
    const r = Math.max(10, Math.min(20, trail.radius || 15));
    const span = Math.min(1.4, Math.max(0.65, trail.arcSpan || 1.0));
    const sAng = trail.angle - span * 0.5;
    const eAng = trail.angle + span * 0.5;
    for (const off of [-2, 0, 2]) {
      plotDitheredCrescentArc(
        g,
        trail.x,
        cy,
        r + off,
        sAng,
        eAng,
        1.2,
        frame4 === 0 ? RM_FLASH : RM_YELLOW,
        RM_CRIMSON,
        frame4
      );
    }
    g.restore();
    return;
  }

  // 7. BLADE / AXE / WHIP / CASTER DITHERED CRESCENT SMEAR (chop vs slash differentiated)
  const isChop = resolvedStyle === 'chop';
  const r = Math.max(12, trail.radius || 22);
  const rawSpan =
    resolvedStyle === 'whirlwind'
      ? Math.PI * 1.9
      : Math.max(0.6, trail.arcSpan || (isChop ? 1.15 : 1.35));
  const dir = trail.flipDir ? -1 : 1;
  const startAng = trail.angle - rawSpan * 0.5 * dir;
  const endAng = trail.angle + rawSpan * 0.5 * dir;
  const thickness = isChop
    ? 3.4
    : prof.trailArchetype === 'heavy_cleave'
      ? 3.2
      : prof.trailArchetype === 'whip_ribbon'
        ? 1.5
        : 2.3;
  const leadColor = frame4 === 0 ? RM_FLASH : prof.coreColor;
  const bodyColor = isChop || prof.trailArchetype === 'heavy_cleave' ? RM_ORANGE : prof.primaryColor;

  plotDitheredCrescentArc(g, trail.x, cy, r, startAng, endAng, thickness, leadColor, bodyColor, frame4);

  // Downward cleave drop-line & ground chip spark for CHOP
  if (isChop && frame4 <= 2) {
    const tipX = trail.x + Math.cos(endAng) * r;
    const tipY = cy + Math.sin(endAng) * r;
    plotBresenhamLine(g, tipX - dir * 3, tipY - 9, tipX, tipY + 2, frame4 === 0 ? RM_FLASH : RM_YELLOW, frame4 >= 2 ? 1 : 0, 0);
    plotBresenhamLine(g, tipX - 2, tipY + 1, tipX + 2, tipY + 1, RM_ORANGE, frame4 >= 2 ? 1 : 0, 0);
  }

  // Subtle tip star spark on early frames
  if (frame4 <= 1) {
    const tipX = trail.x + Math.cos(endAng) * r;
    const tipY = cy + Math.sin(endAng) * r;
    plotStar4(g, tipX, tipY, frame4 === 0 ? 3 : 2, prof.sparkColor, RM_FLASH);
  }
  g.restore();
}

// ─── PROJECTILES, SEGMENTED BEAMS & DETAILED MUNITIONS ───────────────────────

function drawRetroModernProjectile(
  g: CanvasRenderingContext2D,
  p: OrionProjectile,
  state: OrionState
): void {
  const py = p.y - p.z * Z_SCALE;
  const speed = Math.hypot(p.vx, p.vy) || 1;
  const nx = p.vx / speed;
  const ny = p.vy / speed;
  const px = -ny;
  const perpY = nx;
  const animStep = Math.floor(Math.max(0, p.life) * 14); // ~14fps stepped arcade pulse

  const shape: ProjectileVisualShape =
    p.visualShape ||
    (p.damageType === 'Beam'
      ? 'beam'
      : p.damageType === 'Wave'
        ? 'wave'
        : p.damageType === 'Pulse'
          ? 'pulse'
          : p.damageType === 'Blast'
            ? 'blast_shell'
            : 'bolt');

  const wpnId = p.weaponId || (p.isPlayer ? state.equipmentSlots?.slot1 || state.equippedWeapons?.[0] : undefined);
  const wpnCat = inferVfxWeaponCategory({
    explicitCategory: p.weaponCategory,
    weaponId: wpnId,
    visualShape: shape,
    damageType: p.damageType,
    isEnemy: !p.isPlayer,
  });
  const prof = resolveTacticalVfxProfile(wpnCat, p.damageType, p.color);

  // Compact dithered ground shadow for airborne ordnance
  if (p.z > 8) {
    plotPixelDisc(g, p.x, p.y, Math.max(1.2, Math.min(2.8, p.radius * 0.55)), RM_OUTLINE, {
      dither: 'half',
      ySquash: 0.5,
    });
  }

  // Pixel sonic wake ticks for anti-materiel rail slugs (SR-910 Longshot)
  if (p.isAntiMaterielRail) {
    for (let ring = 1; ring <= 2; ring++) {
      const rx = p.x - nx * (ring * 7);
      const ry = py - ny * (ring * 7);
      const span = 2 + ring;
      plotPx(g, rx + px * span, ry + perpY * span, '#fde68a');
      plotPx(g, rx - px * span, ry - perpY * span, '#fde68a');
    }
  }

  // Phase-rail cyan spectral afterimage (VX-700 Ghost Rail)
  if (p.isPhaseRail) {
    plotBresenhamLine(
      g,
      p.x - nx * 20 + px * 1.4,
      py - ny * 20 + perpY * 1.4,
      p.x + px * 0.6,
      py + perpY * 0.6,
      '#22d3ee',
      2,
      animStep & 1
    );
  }

  // Inward gravity ticks around implosion nova orbs (ARC-900 Nova Howitzer)
  if (p.implosionPullRadiusPx && p.implosionPullRadiusPx > 0) {
    const pullR = Math.min(18, p.implosionPullRadiusPx * 0.4);
    for (let k = 0; k < 4; k++) {
      const a = animStep * 0.6 + (k * Math.PI) / 2;
      plotPx(g, p.x + Math.cos(a) * pullR, py + Math.sin(a) * pullR * 0.72, '#c4b5fd');
    }
  }

  // 1. SEGMENTED ARCADE ENERGY BEAM WITH FLICKERING MUZZLE FLARE
  if (shape === 'beam') {
    const beamLen = Math.max(18, Math.min(46, p.beamLengthPx || 30));
    const headX = p.x + nx;
    const headY = py + ny;
    const tailX = p.x - nx * beamLen;
    const tailY = py - ny * beamLen;
    const steps = Math.max(12, Math.round(beamLen));

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sx = Math.round(tailX + (headX - tailX) * t);
      const sy = Math.round(tailY + (headY - tailY) * t);
      // Alternating beaded SNK arcade pulse pattern along a razor 1px spine
      const pulsePhase = (i + animStep * 2) % 4;
      if (pulsePhase === 0 || i === steps) {
        plotPx(g, sx, sy, RM_FLASH);
      } else if (pulsePhase === 1 || pulsePhase === 2) {
        plotPx(g, sx, sy, prof.primaryColor);
      } else {
        plotPx(g, sx, sy, prof.sparkColor);
      }
      // Subtle notched outer energy pixels on alternating peaks (never a flat fat rectangle)
      if (pulsePhase === 0 && t > 0.14 && t < 0.92 && (i & 1) === 0) {
        plotPx(g, sx + px, sy + perpY, prof.primaryColor);
        plotPx(g, sx - px, sy - perpY, prof.primaryColor);
      }
    }

    // Flickering emitter muzzle star + pinpoint burn star at impact head
    plotStar4(g, tailX, tailY, (animStep & 1) === 0 ? 3 : 2, prof.primaryColor, RM_FLASH);
    plotStar4(g, headX, headY, (animStep & 1) === 0 ? 2 : 3, prof.sparkColor, RM_FLASH);
    return;
  }

  // 2. JAGGED ARC PIXEL LIGHTNING
  if (shape === 'arc') {
    const arcLen = 16;
    const segs = 5;
    let prevX = p.x;
    let prevY = py;
    for (let s = 1; s <= segs; s++) {
      const t = s / segs;
      const jitter = s < segs ? Math.round(Math.sin(animStep * 2.3 + s * 4.1) * 2) : 0;
      const cx = p.x - nx * arcLen * t + px * jitter;
      const cy = py - ny * arcLen * t + perpY * jitter;
      plotBresenhamLine(g, prevX, prevY, cx, cy, (s & 1) === 0 ? RM_FLASH : prof.primaryColor);
      prevX = cx;
      prevY = cy;
    }
    plotStar4(g, p.x, py, 2, prof.sparkColor, RM_FLASH);
    return;
  }

  // 3. DITHERED CRESCENT WAVE
  if (shape === 'wave') {
    const waveR = Math.max(7, Math.min(16, (p.waveSpanPx || 16) * 0.44));
    const ang = Math.atan2(ny, nx);
    plotDitheredCrescentArc(
      g,
      p.x - nx * (waveR * 0.42),
      py - ny * (waveR * 0.42),
      waveR,
      ang - 0.85,
      ang + 0.85,
      1.8,
      RM_FLASH,
      prof.primaryColor,
      animStep & 1
    );
    return;
  }

  // 4. METAL SLUG MICRO-ROCKET WITH STEPPED BILLOWING SMOKE TRAIL
  if (shape === 'rocket') {
    const noseX = p.x + nx * 3.5;
    const noseY = py + ny * 3.5;
    const rearX = p.x - nx * 3.2;
    const rearY = py - ny * 3.2;

    // 2 stepped rolling smoke puffs trailing behind nozzle
    plotPixelDisc(g, rearX - nx * 5.2, rearY - ny * 5.2, 2.2, RM_SMOKE_MID, {
      highlightColor: RM_SMOKE_HI,
      dither: (animStep & 1) === 0 ? 'none' : 'half',
    });
    plotPixelDisc(g, rearX - nx * 9.0, rearY - ny * 9.0 - 0.8, 2.4, RM_SMOKE_MID, {
      dither: 'sparse',
    });

    // Flickering yellow/orange nozzle flame
    const flameLen = (animStep & 1) === 0 ? 3.5 : 2.2;
    plotBresenhamLine(g, rearX, rearY, rearX - nx * flameLen, rearY - ny * flameLen, RM_ORANGE);
    plotPx(g, rearX - nx, rearY - ny, RM_FLASH);

    // Fin pixels + gunmetal body + crimson nose
    plotPx(g, rearX + px * 1.6, rearY + perpY * 1.6, RM_STEEL_DARK);
    plotPx(g, rearX - px * 1.6, rearY - perpY * 1.6, RM_STEEL_DARK);
    plotBresenhamLine(g, rearX, rearY, noseX - nx, noseY - ny, RM_STEEL_MID);
    plotPx(g, noseX, noseY, '#dc2626');
    plotPx(g, p.x + px * 0.4, py + perpY * 0.4 - 0.4, RM_STEEL_HI);
    return;
  }

  // 5. DETAILED SLUG / BOLT (brass/steel ogive + stepped spark trail)
  if (shape === 'bolt') {
    const tipX = p.x + nx * 2.4;
    const tipY = py + ny * 2.4;
    const tailX = p.x - nx * 2.2;
    const tailY = py - ny * 2.2;
    plotBresenhamLine(g, tailX - nx * 1.2, tailY - ny * 1.2, tailX - nx * 6.5, tailY - ny * 6.5, RM_YELLOW, 1, 0);
    plotBresenhamLine(g, tailX, tailY, tipX, tipY, RM_BRASS_LO);
    plotPx(g, p.x, py, RM_BRASS_HI);
    plotPx(g, tipX, tipY, RM_FLASH);
    return;
  }

  // 6. ARROW / JAVELIN / DART
  if (shape === 'arrow' || shape === 'javelin' || shape === 'dart') {
    const len = shape === 'javelin' ? 11 : shape === 'arrow' ? 8 : 5;
    const tipX = p.x + nx * (len * 0.5);
    const tipY = py + ny * (len * 0.5);
    const tailX = p.x - nx * (len * 0.5);
    const tailY = py - ny * (len * 0.5);
    plotBresenhamLine(g, tailX, tailY, tipX - nx, tipY - ny, shape === 'arrow' ? '#a16207' : RM_STEEL_MID);
    plotPx(g, tailX - nx * 0.5 + px, tailY - ny * 0.5 + perpY, prof.primaryColor);
    plotPx(g, tailX - nx * 0.5 - px, tailY - ny * 0.5 - perpY, prof.primaryColor);
    plotPx(g, tipX, tipY, RM_STEEL_HI);
    return;
  }

  // 7. SPINNING PIXEL CHAKRAM
  if (shape === 'chakram') {
    const r = Math.max(3, Math.min(4.5, p.radius * 0.85));
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2 + animStep * 0.7;
      const tooth = i % 3 === 0;
      plotPx(g, p.x + Math.cos(a) * r, py + Math.sin(a) * r, tooth ? RM_STEEL_HI : RM_STEEL_MID);
    }
    return;
  }

  // 8. CONDENSED ARCADE PULSE / NOVA ORB
  if (shape === 'pulse' || shape === 'nova_orb') {
    const r = shape === 'nova_orb' ? 2.6 : 1.7;
    plotPixelDisc(g, p.x, py, r, prof.primaryColor, { highlightColor: RM_FLASH, outlineColor: RM_OUTLINE });
    if ((animStep & 1) === 0) {
      plotPx(g, p.x + Math.round(r + 1), py, prof.sparkColor);
      plotPx(g, p.x - Math.round(r + 1), py, prof.sparkColor);
    }
    return;
  }

  // 9. CORD WHIP
  if (shape === 'cord_whip') {
    const len = Math.max(8, Math.min(16, p.waveSpanPx || 14));
    for (let i = 0; i <= len; i++) {
      const t = i / len;
      const wave = Math.sin(t * Math.PI * 2 + animStep * 0.9) * 1.4;
      plotPx(g, p.x - nx * i + px * wave, py - ny * i + perpY * wave, i <= 1 ? RM_FLASH : prof.primaryColor);
    }
    return;
  }

  // 10. MORTAR / BLAST SHELL / BOLIDE
  const shellR = shape === 'bolide' ? 2.5 : 2.1;
  plotPixelDisc(g, p.x - nx * 4, py - ny * 4 - 0.5, 1.5, RM_SMOKE_MID, { dither: 'half' });
  plotPixelDisc(g, p.x, py, shellR, shape === 'bolide' ? RM_RUST : RM_STEEL_DARK, {
    highlightColor: shape === 'bolide' ? RM_ORANGE : RM_STEEL_MID,
    outlineColor: RM_OUTLINE,
  });
  plotPx(g, p.x + nx * 1.2, py + ny * 1.2, (animStep & 1) === 0 ? RM_FLASH : RM_YELLOW);
}

/**
 * Renders all active weapon trails, rolling pixel explosions, munitions, and beams using the
 * SNK / Neo Geo `1×` integer pixel-art pipeline.
 */
export function drawRetroModernProjectilesAndTrails(
  g: CanvasRenderingContext2D,
  state: OrionState,
  includeBladeTrails: boolean
): void {
  if (includeBladeTrails && state.bladeTrails && state.bladeTrails.length > 0) {
    for (const trail of state.bladeTrails) {
      if (
        !trail ||
        !Number.isFinite(trail.x) ||
        !Number.isFinite(trail.y) ||
        !Number.isFinite(trail.z) ||
        !Number.isFinite(trail.angle) ||
        !Number.isFinite(trail.life) ||
        !Number.isFinite(trail.maxLife)
      ) {
        continue;
      }
      const bonusPal = getBonusSourcePalette(trail.bonusSource);
      if (bonusPal) {
        g.save();
        g.globalAlpha *= bonusPal.alphaMult;
        if (trail.bonusSource === 'echo' || trail.bonusSource === 'decoy') {
          g.setLineDash([2, 2]);
        }
        drawRetroModernTrail(
          g,
          { ...trail, color: bonusPal.primary, coreColor: bonusPal.core },
          state
        );
        g.restore();
      } else {
        drawRetroModernTrail(g, trail, state);
      }
    }
  }

  for (const p of state.projectiles || []) {
    if (
      !p ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.y) ||
      !Number.isFinite(p.z) ||
      !Number.isFinite(p.vx) ||
      !Number.isFinite(p.vy) ||
      !Number.isFinite(p.radius) ||
      p.radius <= 0
    ) {
      continue;
    }
    if (p.isTetheredBlade) {
      drawThinCurvedTurbineChain(g, p, state, 'retro_modern', Z_SCALE);
    }
    const bonusPal = getBonusSourcePalette(p.bonusSource);
    if (bonusPal) {
      if (
        p.linkOriginX !== undefined &&
        p.linkOriginY !== undefined &&
        p.initialLife &&
        p.life / p.initialLife > 0.58
      ) {
        const a = Math.max(0, Math.min(0.5, ((p.life / p.initialLife) - 0.58) / 0.42 * 0.5));
        g.save();
        g.strokeStyle = bonusPal.glow;
        g.lineWidth = 1;
        g.globalAlpha = a;
        if (p.bonusSource === 'echo' || p.bonusSource === 'decoy') {
          g.setLineDash([2, 2]);
        }
        g.beginPath();
        g.moveTo(Math.round(p.linkOriginX), Math.round(p.linkOriginY - p.z * Z_SCALE));
        g.lineTo(Math.round(p.x), Math.round(p.y - p.z * Z_SCALE));
        g.stroke();
        g.restore();
      }
      g.save();
      g.globalAlpha *= bonusPal.alphaMult;
      drawRetroModernProjectile(
        g,
        { ...p, color: bonusPal.primary, trailColor: bonusPal.glow },
        state
      );
      g.restore();
    } else {
      drawRetroModernProjectile(g, p, state);
    }
  }
}

/**
 * Renders sharp 4-point pixel impact stars, tumbling shaded debris chunks, stepped smoke puffs,
 * and dark rust-crimson droplets on the strict `1×` integer pixel grid.
 */
export function drawRetroModernParticlesPass(
  g: CanvasRenderingContext2D,
  state: OrionState
): void {
  if (!state.particles || state.particles.length === 0) return;

  for (const p of state.particles as OrionParticle[]) {
    const ix = Math.round(p.x);
    const iy = Math.round(p.y - p.z * Z_SCALE);
    const lifeRatio = Math.max(0.05, Math.min(1, p.life / Math.max(0.04, p.maxLife || 0.35)));
    const progress = 1 - lifeRatio;
    const frame = quantizeArcadeFrame(progress, 4);
    const colLower = (p.color || '').toLowerCase();

    // Stepped Metal Slug smoke puffs for wakes/smoke
    if (p.vfxKind === 'wake' || p.vfxKind === 'smoke') {
      const r = frame === 0 ? 1.0 : frame === 1 ? 1.5 : 1.2;
      plotPixelDisc(g, ix, iy, r, RM_SMOKE_MID, {
        highlightColor: frame <= 1 ? RM_SMOKE_HI : undefined,
        dither: frame <= 1 ? 'none' : frame === 2 ? 'half' : 'sparse',
      });
      continue;
    }

    const isHotSpark =
      p.vfxKind === 'spark' ||
      colLower.includes('fbbf24') ||
      colLower.includes('f59e0b') ||
      colLower.includes('fde') ||
      colLower.includes('fef') ||
      colLower.includes('fff');

    // Sharp 4-point Neo Geo star spark on hot fast hits
    if (isHotSpark && frame <= 2) {
      const arm = frame === 0 ? 2 : 1;
      plotStar4(g, ix, iy, arm, frame === 0 ? RM_YELLOW : RM_ORANGE, RM_FLASH);
      continue;
    }

    // Tumbling 2px shaded debris / armor chunk
    const isMetalOrDebris =
      p.vfxKind === 'chip' ||
      p.vfxKind === 'debris' ||
      colLower.includes('64748b') ||
      colLower.includes('94a3b8') ||
      colLower.includes('cbd5e1');
    if (isMetalOrDebris && frame <= 2) {
      g.fillStyle = RM_OUTLINE;
      g.fillRect(ix, iy + 1, 2, 1);
      g.fillStyle = RM_STEEL_DARK;
      g.fillRect(ix, iy, 2, 1);
      g.fillStyle = RM_STEEL_HI;
      g.fillRect(ix, iy, 1, 1);
      continue;
    }

    // Restrained rust-crimson / soot pixel droplet (no bright neon pink)
    const isNeonPink = colLower.includes('e879f9') || colLower.includes('f472b6') || colLower.includes('f43f5e');
    plotPx(g, ix, iy, isNeonPink ? RM_CRIMSON : p.color);
  }
}
