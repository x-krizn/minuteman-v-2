/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  computeChunkFogMetrics,
  DIR_VECTORS,
  getChunkCoordsFromPx,
  getDoorwayAetherTransitionInfo,
  getEffectiveRoomCoord,
  getRoomDoorwayCenterPx,
  getVisibleTileBounds,
  hasPoeLanternGuidance,
  isChunkedExpanseRoom,
  makeChunkPersistenceKey,
  resolveCompanionPoeColor,
  SCREEN_H,
  SCREEN_W,
  TILE_SIZE,
  Z_SCALE,
} from '../../constants';
import { computeEffectivePlayerLightTiles } from '../../database/progression';
import { GLOBAL_ROOM_REGISTRY, LOCAL_ROOM_REGISTRY } from '../../database/world';
import {
  AetherCardinalDir,
  BiomeDefinition,
  BiomeWeatherType,
  OrionState,
  RoomLightingProfile,
} from '../../types';
import { getOrionGraphicsSettings } from '../graphicsSettingsStore';

// ─── MULTI-PASS 2.5D POST-PROCESSING, TRAILS, WEATHER & LIGHTING ─────────────

/**
 * Type contract for `SceneLightEmitter` (scene light emitter) in `effectsRenderer.ts`.
 */
export interface SceneLightEmitter {
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
}

/**
 * Executes `resolveBiomePostProcess` (resolve biome post process) in `effectsRenderer.ts`.
 */
export function resolveBiomePostProcess(biome: BiomeDefinition): {
  ambientDarkness: number;
  bloomIntensity: number;
  weather: BiomeWeatherType;
  weatherIntensity: number;
  liquidReflection: boolean;
  scanlines: boolean;
} {
  const custom = biome.postProcess || {};
  const gfx = getOrionGraphicsSettings();
  let defaultWeather: BiomeWeatherType = 'none';
  if (biome.id.includes('bog') || biome.id.includes('wetland')) {
    defaultWeather = 'rain';
  } else if (biome.id.includes('orc') || biome.id.includes('tyrranus')) {
    defaultWeather = 'ash';
  } else if (
    biome.id.includes('waygate') ||
    biome.id.includes('aether') ||
    biome.id.includes('ruins') ||
    biome.id.includes('border_town')
  ) {
    defaultWeather = 'aether_mist';
  }

  return {
    ambientDarkness: Math.min(
      0.98,
      Math.max(0.25, (custom.ambientDarkness ?? 0.94) * gfx.ambientDarknessScale)
    ),
    bloomIntensity: gfx.bloomEnabled
      ? (custom.bloomIntensity ?? 0.38) * gfx.bloomIntensity
      : 0,
    weather: gfx.weatherEnabled ? (custom.weather ?? defaultWeather) : 'none',
    weatherIntensity: gfx.weatherEnabled
      ? (custom.weatherIntensity ?? 0.65) * gfx.weatherIntensityScale
      : 0,
    liquidReflection: gfx.liquidReflections && (custom.liquidReflection ?? true),
    scanlines: gfx.scanlinesEnabled || (custom.scanlines ?? false),
  };
}

/**
 * Executes `drawEnhancedProjectilesAndBladeTrails` (draw enhanced projectiles and blade trails) in `effectsRenderer.ts`. Mutates `state: OrionState`.
 */
export function drawEnhancedProjectilesAndBladeTrails(
  g: CanvasRenderingContext2D,
  state: OrionState
): void {
  const gfx = getOrionGraphicsSettings();
  if (gfx.bladeTrails && state.bladeTrails && state.bladeTrails.length > 0) {
    g.save();
    for (const trail of state.bladeTrails) {
      const progress = 1 - Math.max(0, trail.life / Math.max(0.01, trail.maxLife));
      const alpha = Math.max(0, 1 - progress * progress);
      const cy = trail.y - trail.z * Z_SCALE - 6;
      const style = trail.style || 'slash';
      const coreColor = trail.coreColor || '#ffffff';
      const cos = Math.cos(trail.angle);
      const sin = Math.sin(trail.angle);
      const px = -sin;
      const py = cos;

      g.save();
      g.globalCompositeOperation = 'lighter';

      if (style === 'thrust') {
        const reach = (trail.length || trail.radius || 36) * (0.65 + 0.35 * Math.min(1, progress * 2.2));
        const halfW = (trail.width || 9) * 0.5 * (1 - progress * 0.35);
        const startDist = 5 + progress * 4;
        const sx = trail.x + cos * startDist;
        const sy = cy + sin * startDist;
        const tipX = trail.x + cos * reach;
        const tipY = cy + sin * reach;
        const neckX = trail.x + cos * Math.max(startDist, reach - 7);
        const neckY = cy + sin * Math.max(startDist, reach - 7);

        g.globalAlpha = alpha * 0.52;
        g.fillStyle = trail.color;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(neckX + px * halfW, neckY + py * halfW);
        g.lineTo(tipX + cos * 3, tipY + sin * 3);
        g.lineTo(neckX - px * halfW, neckY - py * halfW);
        g.closePath();
        g.fill();

        const ringDist = startDist + (reach - startDist) * (0.45 + progress * 0.35);
        g.globalAlpha = alpha * 0.6;
        g.strokeStyle = trail.color;
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(
          trail.x + cos * ringDist,
          cy + sin * ringDist,
          2.5,
          halfW * 1.15,
          trail.angle,
          0,
          Math.PI * 2
        );
        g.stroke();

        g.globalAlpha = alpha * 0.95;
        g.strokeStyle = coreColor;
        g.lineWidth = 2;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(tipX + cos * 2, tipY + sin * 2);
        g.stroke();

        g.fillStyle = coreColor;
        g.beginPath();
        g.arc(tipX, tipY, 2.2 * (1 - progress * 0.4), 0, Math.PI * 2);
        g.fill();
      } else if (style === 'slam') {
        const offset = trail.length ?? 15;
        const impactR = (trail.width || trail.radius || 18) * (0.55 + progress * 0.55);
        const ix = trail.x + cos * offset;
        const iy = trail.y + sin * offset - trail.z * Z_SCALE;

        if (offset > 0) {
          g.globalAlpha = alpha * 0.7;
          g.strokeStyle = trail.color;
          g.lineWidth = 5 * (1 - progress * 0.4);
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(trail.x + cos * 4, cy - 5 * (1 - progress));
          g.lineTo(ix, iy - 2);
          g.stroke();

          g.globalAlpha = alpha * 0.95;
          g.strokeStyle = coreColor;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(trail.x + cos * 5, cy - 4 * (1 - progress));
          g.lineTo(ix, iy - 2);
          g.stroke();
        }

        g.globalAlpha = alpha * 0.65;
        g.strokeStyle = trail.color;
        g.lineWidth = 3 * (1 - progress * 0.45);
        g.beginPath();
        g.ellipse(ix, iy + 2, impactR, impactR * 0.62, 0, 0, Math.PI * 2);
        g.stroke();

        g.globalAlpha = alpha * 0.9;
        g.strokeStyle = coreColor;
        g.lineWidth = 1.3;
        g.beginPath();
        g.ellipse(ix, iy + 2, impactR * 0.68, impactR * 0.42, 0, 0, Math.PI * 2);
        g.stroke();

        g.strokeStyle = coreColor;
        g.lineWidth = 1.4;
        for (let k = 0; k < 6; k++) {
          const spkAng = trail.angle + (k * Math.PI) / 3 + 0.25;
          const r0 = impactR * 0.35;
          const r1 = impactR * 1.08;
          g.beginPath();
          g.moveTo(ix + Math.cos(spkAng) * r0, iy + 2 + Math.sin(spkAng) * r0 * 0.62);
          g.lineTo(ix + Math.cos(spkAng) * r1, iy + 2 + Math.sin(spkAng) * r1 * 0.62);
          g.stroke();
        }
      } else if (style === 'bash') {
        const pushDist = (trail.radius || 22) * (0.45 + progress * 0.55);
        const span = trail.arcSpan || Math.PI * 0.65;
        const startAng = trail.angle - span * 0.5;
        const endAng = trail.angle + span * 0.5;

        g.globalAlpha = alpha * 0.45;
        g.strokeStyle = trail.color;
        g.lineWidth = 2;
        for (const frac of [-0.32, 0, 0.32]) {
          const a = trail.angle + span * frac;
          g.beginPath();
          g.moveTo(trail.x + Math.cos(a) * 6, cy + Math.sin(a) * 6);
          g.lineTo(trail.x + Math.cos(a) * (pushDist - 2), cy + Math.sin(a) * (pushDist - 2));
          g.stroke();
        }

        g.globalAlpha = alpha * 0.65;
        g.strokeStyle = trail.color;
        g.lineWidth = 6.5 * (1 - progress * 0.3);
        g.lineCap = 'butt';
        g.beginPath();
        g.arc(trail.x, cy, pushDist, startAng, endAng);
        g.stroke();

        g.globalAlpha = alpha * 0.95;
        g.strokeStyle = coreColor;
        g.lineWidth = 2.2;
        g.beginPath();
        g.arc(trail.x, cy, pushDist + 1.5, startAng + 0.06, endAng - 0.06);
        g.stroke();
      } else if (style === 'chop') {
        const dirSign = trail.flipDir ? -1 : 1;
        const span = trail.arcSpan || Math.PI * 0.62;
        const headAng = trail.angle + dirSign * span * (-0.45 + progress * 0.9);
        const tailAng = trail.angle - dirSign * span * 0.48;
        const rOuter = (trail.radius || 22) + progress * 2;
        const rInner = Math.max(6, rOuter - (trail.width || 12));

        g.globalAlpha = alpha * 0.62;
        g.fillStyle = trail.color;
        g.beginPath();
        g.arc(trail.x, cy, rOuter, Math.min(tailAng, headAng), Math.max(tailAng, headAng));
        g.lineTo(
          trail.x + Math.cos(headAng) * rInner,
          cy + Math.sin(headAng) * rInner
        );
        g.arc(
          trail.x,
          cy,
          rInner + 4,
          Math.max(tailAng, headAng),
          Math.min(tailAng, headAng),
          true
        );
        g.closePath();
        g.fill();

        g.globalAlpha = alpha * 0.95;
        g.strokeStyle = coreColor;
        g.lineWidth = 2.4;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(trail.x, cy, rOuter, Math.min(tailAng, headAng), Math.max(tailAng, headAng));
        g.stroke();

        const biteX = trail.x + Math.cos(headAng) * rOuter;
        const biteY = cy + Math.sin(headAng) * rOuter;
        const hookInX = biteX - Math.cos(headAng - dirSign * 0.45) * 4.5;
        const hookInY = biteY - Math.sin(headAng - dirSign * 0.45) * 4.5;
        g.strokeStyle = coreColor;
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(biteX, biteY);
        g.lineTo(hookInX, hookInY);
        g.stroke();
        g.fillStyle = coreColor;
        g.beginPath();
        g.arc(biteX, biteY, 2.5 * (1 - progress * 0.3), 0, Math.PI * 2);
        g.fill();
      } else if (style === 'whirlwind') {
        const r = (trail.radius || 28) * (0.8 + progress * 0.25);
        const rot = trail.angle + progress * Math.PI * 2.2;

        g.globalAlpha = alpha * 0.55;
        g.strokeStyle = trail.color;
        g.lineWidth = 6 * (1 - progress * 0.35);
        g.beginPath();
        g.arc(trail.x, cy, r, 0, Math.PI * 2);
        g.stroke();

        g.globalAlpha = alpha * 0.95;
        g.strokeStyle = coreColor;
        g.lineWidth = 2.2;
        for (let b = 0; b < 3; b++) {
          const a0 = rot + (b * Math.PI * 2) / 3;
          g.beginPath();
          g.arc(trail.x, cy, r + (b % 2 === 0 ? 1.5 : -2), a0, a0 + Math.PI * 0.62);
          g.stroke();
        }
      } else if (style === 'shockwave') {
        const maxR = trail.radius || 32;
        const curR = maxR * (0.32 + progress * 0.68);
        const groundY = trail.y - trail.z * Z_SCALE + 1;

        g.globalAlpha = alpha * 0.6;
        g.strokeStyle = trail.color;
        g.lineWidth = 3.5 * (1 - progress * 0.45);
        g.beginPath();
        g.ellipse(trail.x, groundY, curR, curR * 0.65, 0, 0, Math.PI * 2);
        g.stroke();

        g.globalAlpha = alpha * 0.9;
        g.strokeStyle = coreColor;
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(trail.x, groundY, curR * 0.72, curR * 0.46, 0, 0, Math.PI * 2);
        g.stroke();
      } else if (style === 'claw_bite') {
        const reach = (trail.length || trail.radius || 22) * (0.55 + progress * 0.45);
        const spread = (trail.width || 12) * 0.5;
        for (const side of [-1, 1]) {
          const sx = trail.x + px * side * spread * 0.9;
          const sy = cy + py * side * spread * 0.9;
          const midX = trail.x + cos * (reach * 0.55) + px * side * spread * 0.55;
          const midY = cy + sin * (reach * 0.55) + py * side * spread * 0.55;
          const ex = trail.x + cos * reach + px * side * 1.5;
          const ey = cy + sin * reach + py * side * 1.5;

          g.globalAlpha = alpha * 0.65;
          g.strokeStyle = trail.color;
          g.lineWidth = 3.5 * (1 - progress * 0.35);
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo(midX, midY, ex, ey);
          g.stroke();

          g.globalAlpha = alpha * 0.95;
          g.strokeStyle = coreColor;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo(midX, midY, ex, ey);
          g.stroke();
        }
      } else if (style === 'volley') {
        const r = (trail.radius || 15) * (0.6 + progress * 0.5);
        const span = trail.arcSpan || Math.PI * 0.45;
        g.globalAlpha = alpha * 0.55;
        g.strokeStyle = trail.color;
        g.lineWidth = 3 * (1 - progress * 0.4);
        g.lineCap = 'round';
        g.beginPath();
        g.arc(trail.x, cy, r, trail.angle - span * 0.5, trail.angle + span * 0.5);
        g.stroke();

        g.globalAlpha = alpha * 0.9;
        g.strokeStyle = coreColor;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(trail.x + cos * 5, cy + sin * 5);
        g.lineTo(trail.x + cos * (r + 4), cy + sin * (r + 4));
        g.stroke();
      } else {
        const dirSign = trail.flipDir ? -1 : 1;
        const startAngle = trail.angle - trail.arcSpan * 0.5;
        const endAngle = trail.angle + trail.arcSpan * 0.5;
        const r = trail.radius + progress * 2.5;

        g.globalAlpha = alpha * 0.42;
        g.fillStyle = trail.color;
        g.beginPath();
        g.arc(trail.x, cy, r + 2, startAngle, endAngle);
        g.arc(
          trail.x - cos * 3,
          cy - sin * 3,
          Math.max(4, r - 4.5),
          endAngle,
          startAngle,
          true
        );
        g.closePath();
        g.fill();

        g.globalAlpha = alpha * 0.65;
        g.strokeStyle = trail.color;
        g.lineWidth = 4.5 * (1 - progress * 0.4);
        g.lineCap = 'round';
        g.beginPath();
        g.arc(trail.x, cy, r, startAngle, endAngle);
        g.stroke();

        const coreStart =
          dirSign > 0 ? startAngle + progress * trail.arcSpan * 0.25 : startAngle;
        const coreEnd =
          dirSign > 0 ? endAngle : endAngle - progress * trail.arcSpan * 0.25;
        g.globalAlpha = alpha * 0.95;
        g.strokeStyle = coreColor;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(trail.x, cy, r + 1, coreStart, coreEnd);
        g.stroke();
      }

      g.restore();
    }
    g.restore();
  }

  g.save();
  for (const p of state.projectiles) {
    const py = p.y - p.z * Z_SCALE;
    const speed = Math.hypot(p.vx, p.vy) || 1;
    const nx = p.vx / speed;
    const ny = p.vy / speed;
    const px = -ny;
    const perpY = nx;
    const angle = Math.atan2(ny, nx);
    const shape =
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

    // Ground shadow for airborne lobbed mortars, bolides, rockets, or thrown spears
    if (p.z > 8) {
      g.save();
      g.fillStyle = 'rgba(2, 6, 23, 0.42)';
      g.beginPath();
      g.ellipse(
        p.x,
        p.y,
        Math.max(2, p.radius * 0.85),
        Math.max(1.2, p.radius * 0.45),
        0,
        0,
        Math.PI * 2
      );
      g.fill();
      g.restore();
    }

    // 1. BEAM WEAPONS: Coherent elongated collimated laser/plasma lance (not a round dot)
    if (shape === 'beam') {
      const beamLen = p.beamLengthPx || 32;
      const tailX = p.x - nx * beamLen;
      const tailY = py - ny * beamLen;

      g.save();
      g.lineCap = 'round';
      g.globalCompositeOperation = 'lighter';
      // Outer thermal/photonic bloom sheath
      g.strokeStyle = p.trailColor || p.color;
      g.globalAlpha = 0.42;
      g.lineWidth = Math.max(4.5, p.radius * 2.2);
      g.beginPath();
      g.moveTo(p.x + nx * 2, py + ny * 2);
      g.lineTo(tailX, tailY);
      g.stroke();

      // Coherent primary beam body
      g.strokeStyle = p.color;
      g.globalAlpha = 0.92;
      g.lineWidth = Math.max(2.4, p.radius * 1.15);
      g.beginPath();
      g.moveTo(p.x + nx * 2, py + ny * 2);
      g.lineTo(tailX + nx * 3, tailY + ny * 3);
      g.stroke();

      // Intense white collimated core ray
      g.strokeStyle = '#ffffff';
      g.globalAlpha = 0.98;
      g.lineWidth = Math.max(1.2, p.radius * 0.48);
      g.beginPath();
      g.moveTo(p.x + nx * 2.5, py + ny * 2.5);
      g.lineTo(tailX + nx * 6, tailY + ny * 6);
      g.stroke();

      // Focal lens flare cross at the beam tip
      g.strokeStyle = '#ffffff';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(p.x - px * 3.5, py - perpY * 3.5);
      g.lineTo(p.x + px * 3.5, py + perpY * 3.5);
      g.stroke();
      g.restore();
      continue;
    }

    // 2. ARC WEAPONS: Crackling forked electricity bolt that zig-zags and chains between targets
    if (shape === 'arc') {
      const arcLen = 17;
      const segs = 5;
      const phase = p.life * 68;

      g.save();
      g.lineCap = 'round';
      g.lineJoin = 'bevel';
      g.globalCompositeOperation = 'lighter';

      // Build jagged lightning vertices
      const pts: Array<{ x: number; y: number }> = [{ x: p.x + nx * 2, y: py + ny * 2 }];
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const baseX = p.x - nx * (arcLen * t);
        const baseY = py - ny * (arcLen * t);
        const jitter = Math.sin(phase + s * 2.45) * (s % 2 === 0 ? 3.8 : -3.8);
        pts.push({
          x: baseX + px * jitter,
          y: baseY + perpY * jitter,
        });
      }
      pts.push({ x: p.x - nx * arcLen, y: py - ny * arcLen });

      // Outer electric corona
      g.strokeStyle = p.trailColor || p.color;
      g.globalAlpha = 0.55;
      g.lineWidth = 4.2;
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let s = 1; s < pts.length; s++) g.lineTo(pts[s].x, pts[s].y);
      g.stroke();

      // Secondary branching fork spurs
      const forkOrigin = pts[1];
      const forkSign = Math.sin(phase) >= 0 ? 1 : -1;
      g.strokeStyle = p.color;
      g.globalAlpha = 0.82;
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(forkOrigin.x, forkOrigin.y);
      g.lineTo(
        forkOrigin.x - nx * 4 + px * forkSign * 5.2,
        forkOrigin.y - ny * 4 + perpY * forkSign * 5.2
      );
      g.moveTo(pts[2].x, pts[2].y);
      g.lineTo(
        pts[2].x - nx * 3.5 - px * forkSign * 4.4,
        pts[2].y - ny * 3.5 - perpY * forkSign * 4.4
      );
      g.stroke();

      // High-voltage white-hot core spine
      g.strokeStyle = '#ffffff';
      g.globalAlpha = 0.98;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let s = 1; s < pts.length; s++) g.lineTo(pts[s].x, pts[s].y);
      g.stroke();
      g.restore();
      continue;
    }

    // 3. WAVE WEAPONS (Radius ≈ 6.8–7.6, Span ≈ 18–26): Wide rolling horizontal crescent wave crest (Largest in Bolt < Pulse < Wave)
    if (shape === 'wave' || shape === 'cord_whip') {
      const initLife = p.initialLife || 1.0;
      const travelRatio = Math.max(0, Math.min(1, 1 - p.life / initLife));
      const growth = 0.88 + 0.28 * travelRatio;
      const crestRadius = Math.max(6.2, p.radius * 1.45 * growth);
      const arcHalf = shape === 'cord_whip' ? Math.PI * 0.38 : Math.PI * 0.46;
      const centerBackX = p.x - nx * (crestRadius * 0.55);
      const centerBackY = py - ny * (crestRadius * 0.55);

      g.save();
      g.lineCap = 'round';
      g.globalCompositeOperation = 'lighter';

      // Outer rolling wave bloom
      g.strokeStyle = p.trailColor || p.color;
      g.globalAlpha = 0.45;
      g.lineWidth = 5.4;
      g.beginPath();
      g.arc(centerBackX, centerBackY, crestRadius, angle - arcHalf, angle + arcHalf);
      g.stroke();

      // Primary crescent wave crest
      g.strokeStyle = p.color;
      g.globalAlpha = 0.94;
      g.lineWidth = 3.0;
      g.beginPath();
      g.arc(centerBackX, centerBackY, crestRadius, angle - arcHalf, angle + arcHalf);
      g.stroke();

      // Bright white leading wave-front edge
      g.strokeStyle = '#ffffff';
      g.globalAlpha = 0.96;
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(
        centerBackX,
        centerBackY,
        crestRadius + 0.6,
        angle - arcHalf * 0.78,
        angle + arcHalf * 0.78
      );
      g.stroke();

      // Secondary trailing harmonic wake ripple behind the main crest
      g.strokeStyle = p.trailColor || p.color;
      g.globalAlpha = 0.55;
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(
        centerBackX - nx * 4.5,
        centerBackY - ny * 4.5,
        crestRadius * 0.76,
        angle - arcHalf * 0.7,
        angle + arcHalf * 0.7
      );
      g.stroke();
      g.restore();
      continue;
    }

    // 4. PULSE WEAPONS (Radius ≈ 4.2): Medium concentric harmonic resonance rings (Larger than Bolt ≈ 2.3, smaller than Wave ≈ 6.8)
    if (shape === 'pulse') {
      const ringPulse = 1.0 + 0.16 * Math.sin(p.life * 32);
      const outerR = Math.max(3.8, p.radius * ringPulse);
      const innerR = outerR * 0.58;

      g.save();
      g.globalCompositeOperation = 'lighter';

      // Trailing harmonic wake arc
      g.strokeStyle = p.trailColor || p.color;
      g.globalAlpha = 0.48;
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(p.x - nx * 4.5, py - ny * 4.5, outerR * 0.85, angle + Math.PI * 0.65, angle - Math.PI * 0.65, true);
      g.stroke();

      // Outer concentric harmonic ring
      g.strokeStyle = p.color;
      g.globalAlpha = 0.92;
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(p.x, py, outerR, 0, Math.PI * 2);
      g.stroke();

      // Inner phase ring
      g.strokeStyle = '#ffffff';
      g.globalAlpha = 0.85;
      g.lineWidth = 1.1;
      g.beginPath();
      g.arc(p.x, py, innerR, 0, Math.PI * 2);
      g.stroke();

      // Crisp central resonance core
      g.fillStyle = '#ffffff';
      g.globalAlpha = 0.95;
      g.beginPath();
      g.arc(p.x, py, Math.max(1.2, p.radius * 0.32), 0, Math.PI * 2);
      g.fill();
      g.restore();
      continue;
    }

    // 5. BOLT WEAPONS (Radius ≈ 2.1–2.6): Compact, tight, high-velocity needle/penetrator bolt (Smallest in Bolt < Pulse < Wave)
    if (shape === 'bolt') {
      const boltLen = Math.max(5.5, p.radius * 2.5);
      const boltHalfW = Math.max(1.1, p.radius * 0.52);

      g.save();
      // Slim slipstream wake
      g.strokeStyle = p.trailColor || p.color;
      g.globalAlpha = 0.55;
      g.lineWidth = Math.max(1.1, p.radius * 0.65);
      g.beginPath();
      g.moveTo(p.x, py);
      g.lineTo(p.x - nx * (boltLen + 4), py - ny * (boltLen + 4));
      g.stroke();

      // Compact diamond/needle penetrator body
      g.fillStyle = p.color;
      g.globalAlpha = 0.98;
      g.beginPath();
      g.moveTo(p.x + nx * (boltLen * 0.55), py + ny * (boltLen * 0.55));
      g.lineTo(p.x + px * boltHalfW, py + perpY * boltHalfW);
      g.lineTo(p.x - nx * (boltLen * 0.55), py - ny * (boltLen * 0.55));
      g.lineTo(p.x - px * boltHalfW, py - perpY * boltHalfW);
      g.closePath();
      g.fill();

      // White-hot needle tip
      g.fillStyle = '#ffffff';
      g.fillRect(Math.round(p.x + nx * 1.2) - 1, Math.round(py + ny * 1.2) - 1, 2, 2);
      g.restore();
      continue;
    }

    // 6. ARROWS, JAVELINS, & PLUMBATA DARTS: Fletched shaft + metallic broadhead/bodkin point
    if (shape === 'arrow' || shape === 'javelin' || shape === 'dart') {
      const shaftLen = shape === 'javelin' ? 14 : shape === 'arrow' ? 10.5 : 7.5;
      const headLen = shape === 'javelin' ? 4.2 : 3.0;
      const headWing = shape === 'javelin' ? 2.4 : 1.8;
      const tipX = p.x + nx * (shaftLen * 0.45);
      const tipY = py + ny * (shaftLen * 0.45);
      const tailX = p.x - nx * (shaftLen * 0.55);
      const tailY = py - ny * (shaftLen * 0.55);

      g.save();
      // Slipstream line
      g.strokeStyle = p.trailColor || p.color;
      g.globalAlpha = 0.45;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(tailX, tailY);
      g.lineTo(tailX - nx * 6, tailY - ny * 6);
      g.stroke();

      // Main shaft
      g.strokeStyle = p.color;
      g.globalAlpha = 0.96;
      g.lineWidth = shape === 'javelin' ? 2.1 : 1.5;
      g.beginPath();
      g.moveTo(tipX, tipY);
      g.lineTo(tailX, tailY);
      g.stroke();

      // Fletching feathers at tail (or lead weight bulb on Plumbata dart)
      if (shape === 'dart') {
        g.fillStyle = '#cbd5e1';
        g.beginPath();
        g.arc(p.x + nx * 1.2, py + ny * 1.2, 1.8, 0, Math.PI * 2);
        g.fill();
      } else {
        g.strokeStyle = p.trailColor || '#e2e8f0';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(tailX + nx * 2.2, tailY + ny * 2.2);
        g.lineTo(tailX - nx * 1.2 + px * 2.2, tailY - ny * 1.2 + perpY * 2.2);
        g.moveTo(tailX + nx * 2.2, tailY + ny * 2.2);
        g.lineTo(tailX - nx * 1.2 - px * 2.2, tailY - ny * 1.2 - perpY * 2.2);
        g.stroke();
      }

      // Metallic broadhead / bodkin tip
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(tipX + nx * 1.5, tipY + ny * 1.5);
      g.lineTo(tipX - nx * headLen + px * headWing, tipY - ny * headLen + perpY * headWing);
      g.lineTo(tipX - nx * headLen - px * headWing, tipY - ny * headLen - perpY * headWing);
      g.closePath();
      g.fill();
      g.restore();
      continue;
    }

    // 7. ROCKETS & GUIDED MISSILES (Rack, LN-1200 Avalanche, LG-950 Tomahawk): Finned warhead + thruster exhaust flame
    if (shape === 'rocket') {
      const noseX = p.x + nx * 4.5;
      const noseY = py + ny * 4.5;
      const rearX = p.x - nx * 5.0;
      const rearY = py - ny * 5.0;

      g.save();
      // Thruster exhaust flame plume
      const flameLen = 5.5 + Math.sin(p.life * 80) * 2.0;
      g.strokeStyle = '#fb923c';
      g.lineWidth = 3.2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(rearX, rearY);
      g.lineTo(rearX - nx * flameLen, rearY - ny * flameLen);
      g.stroke();

      g.strokeStyle = '#fef08a';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(rearX, rearY);
      g.lineTo(rearX - nx * (flameLen * 0.65), rearY - ny * (flameLen * 0.65));
      g.stroke();

      // Stabilizer tail fins
      g.strokeStyle = '#94a3b8';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(rearX + px * 2.8, rearY + perpY * 2.8);
      g.lineTo(rearX - px * 2.8, rearY - perpY * 2.8);
      g.stroke();

      // Cylindrical rocket casing
      g.strokeStyle = '#e2e8f0';
      g.lineWidth = 2.8;
      g.beginPath();
      g.moveTo(noseX - nx * 2, noseY - ny * 2);
      g.lineTo(rearX, rearY);
      g.stroke();

      // Colored warhead nose cone
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(noseX - nx * 0.5, noseY - ny * 0.5, 2.0, 0, Math.PI * 2);
      g.fill();
      g.restore();
      continue;
    }

    // 8. CHAKRAM / RETURNING GYRO DISC: Spinning toothed ring
    if (shape === 'chakram') {
      const spin = p.life * 26;
      const discR = Math.max(4.4, p.radius);

      g.save();
      g.strokeStyle = p.color;
      g.lineWidth = 2.0;
      g.beginPath();
      g.arc(p.x, py, discR, 0, Math.PI * 2);
      g.stroke();

      g.strokeStyle = '#ffffff';
      g.lineWidth = 1.2;
      for (let t = 0; t < 4; t++) {
        const ta = spin + (t * Math.PI) / 2;
        g.beginPath();
        g.moveTo(p.x + Math.cos(ta) * (discR - 1), py + Math.sin(ta) * (discR - 1));
        g.lineTo(p.x + Math.cos(ta + 0.25) * (discR + 2.2), py + Math.sin(ta + 0.25) * (discR + 2.2));
        g.stroke();
      }
      g.restore();
      continue;
    }

    // 9. NOVA ORB, METEORIC BOLIDE, & BLAST SHELL
    const tailLen = Math.min(13, Math.max(4, speed * 0.06));
    g.strokeStyle = p.trailColor || p.color;
    g.globalAlpha = 0.65;
    g.lineWidth = Math.max(1.5, p.radius * 1.1);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(p.x, py);
    g.lineTo(p.x - nx * tailLen, py - ny * tailLen);
    g.stroke();

    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.45;
    g.fillStyle = p.trailColor || p.color;
    g.beginPath();
    g.arc(p.x, py, p.radius * 2.1, 0, Math.PI * 2);
    g.fill();
    if (shape === 'nova_orb') {
      // Equatorial expanding containment ring around the Nova core
      g.strokeStyle = '#ffffff';
      g.globalAlpha = 0.78;
      g.lineWidth = 1.3;
      g.beginPath();
      g.ellipse(p.x, py, p.radius * 1.55, p.radius * 0.72, angle, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();

    g.globalAlpha = 1.0;
    g.fillStyle = p.color;
    g.beginPath();
    g.arc(p.x, py, p.radius, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = shape === 'bolide' ? '#fde047' : '#ffffff';
    g.beginPath();
    g.arc(p.x, py, Math.max(1.2, p.radius * 0.48), 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/**
 * Executes `updateBladeTrails` (update blade trails) in `effectsRenderer.ts`. Mutates `state: OrionState`.
 */
export function updateBladeTrails(state: OrionState, dt: number): void {
  if (!state.bladeTrails || state.bladeTrails.length === 0) return;
  for (let i = state.bladeTrails.length - 1; i >= 0; i--) {
    state.bladeTrails[i].life -= dt;
    if (state.bladeTrails[i].life <= 0) {
      state.bladeTrails.splice(i, 1);
    }
  }
}

/**
 * Executes `drawBiomeWeatherLayer` (draw biome weather layer) in `effectsRenderer.ts`. Mutates `state: OrionState`.
 */
export function drawBiomeWeatherLayer(
  g: CanvasRenderingContext2D,
  activeBiome: BiomeDefinition,
  state: OrionState,
  room?: string[]
): void {
  const pp = resolveBiomePostProcess(activeBiome);
  g.save();
  const count = pp.weather !== 'none' && pp.weatherIntensity > 0 ? Math.round(18 * pp.weatherIntensity) : 0;

  if (count > 0 && pp.weather === 'rain') {
    g.strokeStyle = 'rgba(100, 130, 148, 0.28)';
    g.lineWidth = 1;
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 97.31;
      const cycle = (state.t * 1.8 + seed) % 1;
      const rx = ((seed * 43.7 + cycle * 28) % (SCREEN_W + 20)) - 10;
      const ry = cycle * (SCREEN_H + 16) - 8;

      g.beginPath();
      g.moveTo(rx, ry);
      g.lineTo(rx - 3, ry + 7);
      g.stroke();

      if (cycle > 0.85) {
        const splashR = (cycle - 0.85) * 20;
        const splashX = (seed * 61.3) % SCREEN_W;
        const splashY = (seed * 29.7) % SCREEN_H;
        g.strokeStyle = 'rgba(116, 144, 158, 0.22)';
        g.beginPath();
        g.ellipse(splashX, splashY, splashR, splashR * 0.45, 0, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = 'rgba(100, 130, 148, 0.28)';
      }
    }
  } else if (count > 0 && pp.weather === 'ash') {
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 71.19;
      const px = (seed * 31 + state.t * 14 + Math.sin(state.t * 2 + i) * 6) % SCREEN_W;
      const py = (seed * 53 + state.t * 9) % SCREEN_H;
      const isEmber = i % 3 === 0;
      g.fillStyle = isEmber ? 'rgba(217, 119, 6, 0.55)' : 'rgba(100, 116, 139, 0.35)';
      g.fillRect(Math.round(px), Math.round(py), isEmber ? 2 : 1, isEmber ? 2 : 1);
    }
  } else if (count > 0 && pp.weather === 'aether_mist') {
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 59.47;
      const px = (seed * 37 + Math.sin(state.t * 1.4 + i) * 8 + SCREEN_W) % SCREEN_W;
      const py = (SCREEN_H - ((state.t * 10 + seed * 41) % SCREEN_H)) % SCREEN_H;
      const pulse = 0.22 + 0.30 * Math.sin(state.t * 3 + i * 1.7);
      g.fillStyle =
        i % 2 === 0
          ? `rgba(71, 118, 138, ${pulse.toFixed(2)})`
          : `rgba(88, 62, 124, ${pulse.toFixed(2)})`;
      g.fillRect(Math.round(px), Math.round(py), 1.5, 1.5);
    }
  }

  // Dynamic Off-Path Aether Mist overlay scaled by distance from Set-Path Spine & clvl
  if (isChunkedExpanseRoom(state.room)) {
    const fogMetrics = computeChunkFogMetrics(state);
    if (fogMetrics.distFromSetPath > 0 && fogMetrics.fogIntensity > 0) {
      const mistCount = Math.min(34, Math.round(8 + fogMetrics.fogIntensity * 14));
      for (let i = 0; i < mistCount; i++) {
        const seed = (i + 1) * 67.83;
        const driftX = Math.sin(state.t * (1.2 + fogMetrics.fogIntensity * 0.4) + i) * 11;
        const px = (seed * 41 + driftX + SCREEN_W) % SCREEN_W;
        const py =
          (SCREEN_H -
            ((state.t * (11 + fogMetrics.fogIntensity * 5) + seed * 47) % SCREEN_H)) %
          SCREEN_H;
        const alpha = Math.min(
          0.78,
          (0.22 + fogMetrics.fogIntensity * 0.18) *
            (0.65 + 0.35 * Math.sin(state.t * 3.2 + i * 1.3))
        );
        g.fillStyle = fogMetrics.isSoftCapAbyss
          ? i % 2 === 0
            ? `rgba(190, 24, 93, ${alpha.toFixed(2)})`
            : `rgba(88, 28, 135, ${alpha.toFixed(2)})`
          : i % 2 === 0
            ? `rgba(56, 118, 128, ${alpha.toFixed(2)})`
            : `rgba(76, 29, 149, ${alpha.toFixed(2)})`;
        const sz = fogMetrics.isSoftCapAbyss ? 2 : 1.5;
        g.fillRect(Math.round(px), Math.round(py), sz, sz);
      }
    }
  }

  // Cursed-Bog Atmospheric Depth Pass:
  // 1) Low-lying drifting corpse-slate & sickly-mire miasma ribbons across the ground plane
  // 2) Suspended spore motes that glint only when caught inside light pools or penumbra
  const gfx = getOrionGraphicsSettings();
  if (state.room !== '-4,0' && gfx.weatherEnabled && gfx.weatherIntensityScale > 0) {
    const camX = state.camX || 0;
    const camY = state.camY || 0;
    const activeRoom = room;

    // 1. Low-lying creeping bog miasma wisps (world-space anchored, modulated by light visibility)
    const wispCount = Math.round(16 * gfx.weatherIntensityScale);
    for (let i = 0; i < wispCount; i++) {
      const seed = (i + 1) * 83.41;
      const baseWx = camX + ((seed * 53.7 + state.t * (2.6 + (i % 3) * 0.8)) % (SCREEN_W + 64)) - 32;
      const baseWy =
        camY +
        ((seed * 79.3 + Math.sin(state.t * 0.45 + i * 1.7) * 14 + SCREEN_H + 48) %
          (SCREEN_H + 48)) -
        24;
      const vis = getPointVisibilityFactor(baseWx, baseWy, state, activeRoom);
      if (vis <= 0.04) continue;

      const sx = baseWx - camX;
      const sy = baseWy - camY;
      const wispW = 26 + (i % 4) * 9;
      const wispH = 5 + (i % 3) * 2;
      const breathe = 0.65 + 0.35 * Math.sin(state.t * 1.3 + i * 2.1);
      // Miasma is thickest in the cold mid-ring penumbra and softer in the inner core
      const penumbraBoost = vis < 0.65 ? vis * 1.45 : 0.95 - (vis - 0.65) * 0.65;
      const wispAlpha = Math.min(0.34, 0.20 * penumbraBoost * breathe);

      const mGrad = g.createRadialGradient(sx, sy, 1, sx, sy, wispW);
      if (i % 3 === 0) {
        // Sickly mire miasma
        mGrad.addColorStop(0, `rgba(28, 48, 42, ${wispAlpha.toFixed(3)})`);
        mGrad.addColorStop(0.6, `rgba(14, 26, 23, ${(wispAlpha * 0.58).toFixed(3)})`);
      } else if (i % 3 === 1) {
        // Corpse-slate fog
        mGrad.addColorStop(0, `rgba(34, 44, 54, ${wispAlpha.toFixed(3)})`);
        mGrad.addColorStop(0.6, `rgba(16, 22, 30, ${(wispAlpha * 0.58).toFixed(3)})`);
      } else {
        // Abyssal indigo vapor
        mGrad.addColorStop(0, `rgba(24, 18, 42, ${wispAlpha.toFixed(3)})`);
        mGrad.addColorStop(0.6, `rgba(10, 8, 22, ${(wispAlpha * 0.58).toFixed(3)})`);
      }
      mGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      g.save();
      g.translate(sx, sy);
      g.scale(1, wispH / wispW);
      g.fillStyle = mGrad;
      g.beginPath();
      g.arc(0, 0, wispW, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // 2. Suspended bog spore motes caught in the lantern/campfire beam
    const sporeCount = Math.round(24 * gfx.weatherIntensityScale);
    for (let i = 0; i < sporeCount; i++) {
      const seed = (i + 1) * 113.17;
      const driftX = Math.sin(state.t * 0.85 + seed) * 9 + state.t * 1.8;
      const driftY = Math.cos(state.t * 0.65 + seed * 0.7) * 7 - state.t * 1.4;
      const wx = camX + (((seed * 67.3 + driftX) % SCREEN_W) + SCREEN_W) % SCREEN_W;
      const wy = camY + (((seed * 91.9 + driftY) % SCREEN_H) + SCREEN_H) % SCREEN_H;

      const vis = getPointVisibilityFactor(wx, wy, state, activeRoom);
      if (vis <= 0.1) continue;

      const sx = Math.round(wx - camX);
      const sy = Math.round(wy - camY);
      const twinkle = 0.5 + 0.5 * Math.sin(state.t * 2.4 + seed * 1.9);
      const moteAlpha = Math.min(0.62, vis * 0.60 * twinkle);
      const isInnerMote = vis > 0.66;

      if (i % 3 === 0 && vis > 0.35) {
        g.fillStyle = isInnerMote
          ? `rgba(217, 119, 6, ${(moteAlpha * 0.18).toFixed(3)})`
          : `rgba(74, 124, 112, ${(moteAlpha * 0.18).toFixed(3)})`;
        g.fillRect(sx - 1, sy - 1, 3, 3);
      }

      g.fillStyle = isInnerMote
        ? `rgba(214, 196, 148, ${moteAlpha.toFixed(3)})`
        : i % 2 === 0
          ? `rgba(112, 132, 144, ${moteAlpha.toFixed(3)})`
          : `rgba(82, 136, 122, ${(moteAlpha * 0.82).toFixed(3)})`;
      g.fillRect(sx, sy, 1, 1);
    }
  }

  g.restore();
}

// [ORION-ANCHOR: RENDER-VISION-LIGHTING]
/**
 * Type contract for `ResolvedRoomLightingState` (resolved room lighting state) in `effectsRenderer.ts`.
 */
export interface ResolvedRoomLightingState {
  safetyTier: 'sanctuary' | 'trail' | 'hazard' | 'abyss';
  ambientDarkness: number;
  cornerShadowIntensity: number;
  effectiveVisionRadiusPx: number;
  ambientTintColor?: string;
  staticLightAnchors: Array<{ x: number; y: number; radius: number; color: string }>;
}

/**
 * Executes `resolveRoomLightingProfile` (resolve room lighting profile) in `effectsRenderer.ts`.
 */
export function resolveRoomLightingProfile(
  state: OrionState,
  room?: string[]
): ResolvedRoomLightingState {
  const effectiveRoomKey = getEffectiveRoomCoord(state);
  const activeNode = state.fogGraph?.nodes?.[effectiveRoomKey] || state.fogGraph?.nodes?.[state.room];
  const localDef = LOCAL_ROOM_REGISTRY[effectiveRoomKey] || LOCAL_ROOM_REGISTRY[state.room];
  const globalDef = activeNode?.id ? GLOBAL_ROOM_REGISTRY[activeNode.id] : undefined;
  const authoredProfile: RoomLightingProfile | undefined =
    localDef?.lighting || globalDef?.lighting;

  const isExpanse = isChunkedExpanseRoom(state.room);
  const expanseFog = isExpanse ? computeChunkFogMetrics(state) : null;

  const isLoop = activeNode?.nodeType === 'loop';
  const loopDepth = Math.max(0, state.fogGraph?.loopDepth || activeNode?.loopDepth || 0);

  const safetyTier: 'sanctuary' | 'trail' | 'hazard' | 'abyss' =
    expanseFog && expanseFog.distFromSetPath > 0
      ? expanseFog.isSoftCapAbyss
        ? 'abyss'
        : 'hazard'
      : authoredProfile?.safetyTier ||
        (isLoop
          ? loopDepth >= 2
            ? 'abyss'
            : 'hazard'
          : effectiveRoomKey === '0,0' ||
              effectiveRoomKey === '0,-2' ||
              effectiveRoomKey === '-3,0' ||
              effectiveRoomKey === '-4,0'
            ? 'sanctuary'
            : 'trail');

  // Pitch-black abyss beyond active light pools (92%-97% dark across the cursed land)
  const baseDarkness =
    expanseFog && expanseFog.distFromSetPath > 0
      ? Math.min(0.97, 0.94 + expanseFog.fogIntensity * 0.03)
      : Math.max(
          authoredProfile?.ambientDarkness ?? 0,
          safetyTier === 'sanctuary'
            ? 0.92
            : safetyTier === 'trail'
              ? 0.94
              : safetyTier === 'hazard'
                ? 0.96
                : 0.97
        );
  const ambientDarkness = isLoop
    ? Math.min(0.97, Math.max(baseDarkness, 0.95 + loopDepth * 0.01))
    : baseDarkness;

  const baseCornerShadow =
    expanseFog && expanseFog.distFromSetPath > 0
      ? Math.min(0.96, 0.88 + expanseFog.fogIntensity * 0.06)
      : Math.max(
          authoredProfile?.cornerShadowIntensity ?? 0,
          safetyTier === 'sanctuary'
            ? 0.84
            : safetyTier === 'trail'
              ? 0.88
              : safetyTier === 'hazard'
                ? 0.92
                : 0.96
        );
  const cornerShadowIntensity = isLoop
    ? Math.min(0.97, Math.max(baseCornerShadow, 0.90 + loopDepth * 0.025))
    : baseCornerShadow;

  // Base vision = 5 tiles (5 * TILE_SIZE = 80px at base Light = 5)
  const playerLightTiles = computeEffectivePlayerLightTiles(state);
  const baseLightStatPx = Math.max(
    playerLightTiles * TILE_SIZE,
    safetyTier === 'sanctuary' ? 84 : 80
  );

  const fogPenaltyPx =
    expanseFog && expanseFog.distFromSetPath > 0
      ? Math.round(expanseFog.fogIntensity * 8) - (expanseFog.isLanternLit ? 10 : 0)
      : isLoop
        ? loopDepth * 4
        : 0;

  const effectiveVisionRadiusPx = Math.max(48, baseLightStatPx - fogPenaltyPx);
  const hasLantern = hasPoeLanternGuidance(state);

  const staticLightAnchors: Array<{ x: number; y: number; radius: number; color: string }> = [];
  if (room) {
    const { minTx, maxTx, minTy, maxTy } = getVisibleTileBounds(
      room,
      state.camX || 0,
      state.camY || 0,
      6
    );
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const ch = room[ty]?.[tx];
        if (!ch) continue;
        const cx = tx * TILE_SIZE + 8;
        const cy = ty * TILE_SIZE + 8;
        if (ch === 'A') {
          const isCampfireLit =
            effectiveRoomKey === '0,0'
              ? Boolean(state.flags?.first_campfire_lit)
              : true;
          if (isCampfireLit) {
            staticLightAnchors.push({ x: cx, y: cy, radius: 44, color: '#d97706' });
          }
        } else if (ch === 'L') {
          const tileChunk = getChunkCoordsFromPx(cx, cy);
          const chunkLanternKey = makeChunkPersistenceKey(
            state.room,
            tileChunk.cx,
            tileChunk.cy
          );
          const isChunkLanternLit = Boolean(state.litChunkLanterns?.[chunkLanternKey]);
          const isLit =
            isChunkLanternLit || state.flags?.poe_state === 'helped' || hasLantern;
          staticLightAnchors.push({
            x: cx,
            y: cy,
            radius: isChunkLanternLit ? 46 : isLit ? 40 : 14,
            color: isChunkLanternLit ? '#38bdf8' : isLit ? '#38bdf8' : '#d97706',
          });
        } else if (ch === 'D') {
          staticLightAnchors.push({ x: cx, y: cy, radius: 20, color: '#e11d48' });
        } else if (ch === 'Q') {
          staticLightAnchors.push({ x: cx, y: cy, radius: 24, color: '#22d3ee' });
        }
      }
    }
  }

  // Poe Spirit casts a localized spirit-lantern light aura (visible behind the trees at the edge of 0,0)
  for (const e of state.enemies) {
    if (e.type === 'bog_poe') {
      staticLightAnchors.push({
        x: e.x,
        y: e.y,
        radius: 22,
        color: '#7dd3fc',
      });
    }
  }

  return {
    safetyTier,
    ambientDarkness,
    cornerShadowIntensity,
    effectiveVisionRadiusPx,
    ambientTintColor: authoredProfile?.ambientTintColor,
    staticLightAnchors,
  };
}

/**
 * Returns true if the tile at `(tx, ty)` is an opaque vision/light blocker
 * (walls `#`, trees/pillars `P`, solid-phase desync walls `%`, or closed gates `G`/`M`).
 */
export function isTileOpaqueToLight(
  room: string[] | undefined,
  tx: number,
  ty: number,
  state: OrionState
): boolean {
  if (!room || ty < 0 || ty >= room.length) return true;
  const row = room[ty];
  if (!row || tx < 0 || tx >= row.length) return true;
  const ch = row[tx];
  if (!ch || ch === ' ' || ch === '#' || ch === 'P') return true;
  if (ch === '%') {
    return Math.floor((state.t || 0) / 3.5) % 2 === 0;
  }
  if (ch === 'G') {
    const gateUnlocked = Boolean(
      state.unlockedGates?.[state.room] ||
        state.unlockedGates?.['3,0'] ||
        state.flags?.bog_exit_revealed
    );
    return !gateUnlocked;
  }
  if (ch === 'M') {
    return !state.flags?.cathedral_door_open;
  }
  return false;
}

/**
 * Checks whether a specific world-space sample point `(sx, sy)` inside tile `(tx, ty)`
 * intersects the physical occluder volume of that tile:
 * - Trees (`'P'`) have a central trunk/canopy cylinder (`r ≈ 5.8px`), allowing narrow slivers
 *   of light to graze past the outer corners while casting a distinct shadow cone behind the tree.
 * - Solid walls (`'#'`, `'G'`, `'M'`, `'%'`) occlude the entire `16×16` tile cell.
 */
function isSampleInsideTileOccluder(
  room: string[],
  tx: number,
  ty: number,
  sx: number,
  sy: number,
  state: OrionState
): boolean {
  if (!isTileOpaqueToLight(room, tx, ty, state)) return false;
  const ch = room[ty]?.[tx];
  if (ch === 'P') {
    const cx = tx * TILE_SIZE + 8;
    const cy = ty * TILE_SIZE + 8;
    const dx = sx - cx;
    const dy = sy - cy;
    return dx * dx + dy * dy <= 34; // ~5.83px radius tree trunk/canopy core
  }
  return true;
}

/**
 * Traces a ray from `(lx, ly)` to `(targetX, targetY)` and returns a transmission factor `[0..1]`.
 * - Any wall (`#`), tree (`P`), or closed gate (`G`/`M`) strictly between the origin and the target
 *   tile blocks the ray (`0.0`).
 * - If `(targetX, targetY)` itself lies on a wall or tree tile, and the ray reaches that tile
 *   unobstructed, its front/near face is illuminated (`1.0` on the lit face, tapering on the back)
 *   so the player can see the wall or tree blocking their view while everything behind it is in shadow.
 */
function traceSingleRayTransmission(
  room: string[],
  state: OrionState,
  lx: number,
  ly: number,
  targetX: number,
  targetY: number
): number {
  const dx = targetX - lx;
  const dy = targetY - ly;
  const dist = Math.hypot(dx, dy);
  if (dist < 3) return 1.0;

  const srcTx = Math.floor(lx / TILE_SIZE);
  const srcTy = Math.floor(ly / TILE_SIZE);
  const targetTx = Math.floor(targetX / TILE_SIZE);
  const targetTy = Math.floor(targetY / TILE_SIZE);

  if (srcTx === targetTx && srcTy === targetTy) {
    return 1.0;
  }

  const targetIsOpaque = isTileOpaqueToLight(room, targetTx, targetTy, state);
  const steps = Math.max(3, Math.ceil(dist / 3.5));

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const sx = lx + dx * t;
    const sy = ly + dy * t;
    const tx = Math.floor(sx / TILE_SIZE);
    const ty = Math.floor(sy / TILE_SIZE);

    if (tx === srcTx && ty === srcTy) continue;

    if (tx === targetTx && ty === targetTy) {
      if (!targetIsOpaque) return 1.0;
      const tileCx = targetTx * TILE_SIZE + 8;
      const tileCy = targetTy * TILE_SIZE + 8;
      const nx = dx / dist;
      const ny = dy / dist;
      const depthIntoTile = (targetX - tileCx) * nx + (targetY - tileCy) * ny;
      if (depthIntoTile <= 2.5) return 1.0;
      return Math.max(0.28, 1 - (depthIntoTile - 2.5) / 8.0);
    }

    if (isSampleInsideTileOccluder(room, tx, ty, sx, sy, state)) {
      return 0.0;
    }
  }

  return 1.0;
}

/**
 * Computes soft-edged dynamic line-of-sight transmission `[0..1]` from `(lx, ly)` to `(targetX, targetY)`
 * by sampling a primary center ray and two slight perpendicular penumbra offsets.
 */
export function computeRayLightTransmission(
  room: string[] | undefined,
  state: OrionState,
  lx: number,
  ly: number,
  targetX: number,
  targetY: number
): number {
  if (!room || room.length === 0) return 1.0;
  const dx = targetX - lx;
  const dy = targetY - ly;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return 1.0;

  const centerHit = traceSingleRayTransmission(room, state, lx, ly, targetX, targetY);
  if (dist < 14) return centerHit;

  // Perpendicular 2.2px offset rays at the source for smooth dynamic shadow penumbra around trees/corners
  const px = (-dy / dist) * 2.2;
  const py = (dx / dist) * 2.2;
  const leftHit = traceSingleRayTransmission(room, state, lx + px, ly + py, targetX, targetY);
  const rightHit = traceSingleRayTransmission(room, state, lx - px, ly - py, targetX, targetY);

  return centerHit * 0.6 + (leftHit + rightHit) * 0.2;
}

/**
 * Applies a configurable high-contrast S-curve transfer function to a normalized light intensity `[0..1]`.
 * Higher `contrast` (`> 1.0`) keeps the inner core hot and punchy while steepening the penumbra drop-off
 * and crushing outer shadow tails into deep abyssal black.
 */
export function applyLightingContrastSCurve(alpha: number, contrast: number = 1.25): number {
  const clamped = Math.max(0, Math.min(1, alpha));
  if (clamped <= 0 || clamped >= 1) return clamped;
  const k = Math.max(0.85, Math.pow(Math.max(0.5, Math.min(1.6, contrast)), 1.75) * 1.38);
  const aPow = Math.pow(clamped, k);
  const invPow = Math.pow(1 - clamped, k);
  return aPow / (aPow + invPow);
}

let darknessOverlayCanvas: HTMLCanvasElement | null = null;
let darknessOverlayCtx: CanvasRenderingContext2D | null = null;
let penumbraTintCanvas: HTMLCanvasElement | null = null;
let penumbraTintCtx: CanvasRenderingContext2D | null = null;

// Precomputed 8x8 ordered Bayer stipple dither tile & 4-frame 64x64 gritty film grain atlas
let bayerDitherTileCanvas: HTMLCanvasElement | null = null;
const grittyGrainFrameCanvases: HTMLCanvasElement[] = [];

const BAYER_8X8: readonly number[] = [
  0, 48, 12, 60, 3, 51, 15, 63,
  32, 16, 44, 28, 35, 19, 47, 31,
  8, 56, 4, 52, 11, 59, 7, 55,
  40, 24, 36, 20, 43, 27, 39, 23,
  2, 50, 14, 62, 1, 49, 13, 61,
  34, 18, 46, 30, 33, 17, 45, 29,
  10, 58, 6, 54, 9, 57, 5, 53,
  42, 26, 38, 22, 41, 25, 37, 21,
];

function ensureGrittyDitherAndGrainAtlases(): void {
  if (typeof document === 'undefined') return;

  if (!bayerDitherTileCanvas) {
    const cvs = document.createElement('canvas');
    cvs.width = 8;
    cvs.height = 8;
    const ctx = cvs.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(8, 8);
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const idx = (y * 8 + x) * 4;
          const bayerVal = BAYER_8X8[y * 8 + x]; // 0..63
          // Keep stipple pores concentrated on upper Bayer thresholds for a crisp cross-hatch dither
          const poreAlpha = bayerVal >= 28 ? Math.round(((bayerVal - 24) / 39) * 235) : 0;
          img.data[idx] = 255;
          img.data[idx + 1] = 255;
          img.data[idx + 2] = 255;
          img.data[idx + 3] = poreAlpha;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    bayerDitherTileCanvas = cvs;
  }

  if (grittyGrainFrameCanvases.length === 0) {
    const size = 64;
    for (let f = 0; f < 4; f++) {
      const cvs = document.createElement('canvas');
      cvs.width = size;
      cvs.height = size;
      const ctx = cvs.getContext('2d');
      if (ctx) {
        const img = ctx.createImageData(size, size);
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            // Deterministic spatial hash for organic monochrome salt-and-soot gritty grain
            const h1 = Math.sin((x * 12.9898 + y * 78.233 + f * 43.17) * 43758.5453);
            const n1 = h1 - Math.floor(h1);
            const h2 = Math.sin(((x >> 1) * 19.13 + (y >> 1) * 47.71 + f * 17.89) * 15731.743);
            const n2 = h2 - Math.floor(h2);
            const grain = n1 * 0.72 + n2 * 0.28;

            if (grain > 0.66) {
              // Dark gritty soot / iron grain clump
              const a = Math.min(255, Math.round(((grain - 0.66) / 0.34) * 220));
              img.data[idx] = 4;
              img.data[idx + 1] = 6;
              img.data[idx + 2] = 14;
              img.data[idx + 3] = a;
            } else if (grain < 0.24) {
              // Subtle cold silver-slate highlight speck in mid-tones
              const a = Math.min(210, Math.round(((0.24 - grain) / 0.24) * 165));
              img.data[idx] = 176;
              img.data[idx + 1] = 196;
              img.data[idx + 2] = 216;
              img.data[idx + 3] = a;
            } else {
              img.data[idx + 3] = 0;
            }
          }
        }
        ctx.putImageData(img, 0, 0);
      }
      grittyGrainFrameCanvases.push(cvs);
    }
  }
}

function getDarknessOverlayContext(scale: number = 1): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const targetW = SCREEN_W * scale;
  const targetH = SCREEN_H * scale;
  if (!darknessOverlayCanvas) {
    darknessOverlayCanvas = document.createElement('canvas');
    darknessOverlayCanvas.width = targetW;
    darknessOverlayCanvas.height = targetH;
    darknessOverlayCtx = darknessOverlayCanvas.getContext('2d');
  } else if (
    darknessOverlayCanvas.width !== targetW ||
    darknessOverlayCanvas.height !== targetH
  ) {
    darknessOverlayCanvas.width = targetW;
    darknessOverlayCanvas.height = targetH;
  }
  if (!darknessOverlayCtx) return null;
  return { canvas: darknessOverlayCanvas, ctx: darknessOverlayCtx };
}

function getPenumbraTintContext(scale: number = 1): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const targetW = SCREEN_W * scale;
  const targetH = SCREEN_H * scale;
  if (!penumbraTintCanvas) {
    penumbraTintCanvas = document.createElement('canvas');
    penumbraTintCanvas.width = targetW;
    penumbraTintCanvas.height = targetH;
    penumbraTintCtx = penumbraTintCanvas.getContext('2d');
  } else if (
    penumbraTintCanvas.width !== targetW ||
    penumbraTintCanvas.height !== targetH
  ) {
    penumbraTintCanvas.width = targetW;
    penumbraTintCanvas.height = targetH;
  }
  if (!penumbraTintCtx) return null;
  return { canvas: penumbraTintCanvas, ctx: penumbraTintCtx };
}

/**
 * Executes `getPointVisibilityFactor` (get point visibility factor) in `effectsRenderer.ts`.
 */
export function getPointVisibilityFactor(
  x: number,
  y: number,
  state: OrionState,
  room?: string[]
): number {
  const gfx = getOrionGraphicsSettings();
  if (!gfx.dynamicLighting || state.room === '-4,0') {
    return 1.0;
  }
  const activeRoom = room;
  const lighting = resolveRoomLightingProfile(state, activeRoom);

  // Player line-of-sight transmission: walls ('#') and trees ('P') cast shadows blocking direct sight
  const playerLos = activeRoom
    ? computeRayLightTransmission(activeRoom, state, state.x, state.y, x, y)
    : 1.0;
  if (playerLos <= 0.01) {
    return 0;
  }

  const visionR = lighting.effectiveVisionRadiusPx * 1.04;
  const distToPlayer = Math.hypot(x - state.x, y - state.y);

  const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
  const dx = x - state.x;
  const dy = y - state.y;
  const dot = distToPlayer > 1 ? (dx * dirInfo.dx + dy * dirInfo.dy) / distToPlayer : 1;
  const directionalBonus = dot > 0.2 ? 1 + (dot - 0.2) * 0.14 : 1.0;
  const effPlayerR = visionR * directionalBonus;

  let bestVis = 0;
  // Steep multi-stop visibility matching the 5-tile (80px) base vision halo and S-curve falloff
  if (distToPlayer <= effPlayerR * 0.24) {
    bestVis = playerLos;
  } else if (distToPlayer <= effPlayerR * 0.56) {
    const t = (distToPlayer - effPlayerR * 0.24) / (effPlayerR * 0.32);
    bestVis = Math.max(0, (1 - t * 0.62) * playerLos);
  } else if (distToPlayer < effPlayerR) {
    const t = (distToPlayer - effPlayerR * 0.56) / (effPlayerR * 0.44);
    bestVis = Math.max(0, 0.38 * (1 - t) * playerLos);
  }

  for (const anchor of lighting.staticLightAnchors) {
    const d = Math.hypot(x - anchor.x, y - anchor.y);
    const ar = anchor.radius * 1.05;
    if (d < ar) {
      const rawAnchorVis =
        d <= ar * 0.28
          ? 1.0
          : d <= ar * 0.62
            ? 1 - ((d - ar * 0.28) / (ar * 0.34)) * 0.58
            : 0.42 * (1 - (d - ar * 0.62) / (ar * 0.38));
      const anchorLos = activeRoom
        ? computeRayLightTransmission(activeRoom, state, anchor.x, anchor.y, x, y)
        : 1.0;
      const aVis = rawAnchorVis * anchorLos * Math.max(0.32, playerLos);
      if (aVis > bestVis) bestVis = aVis;
    }
  }

  for (const p of state.projectiles) {
    if (p.lightRadius && p.lightRadius > 0) {
      const d = Math.hypot(x - p.x, y - p.y);
      const pr = p.lightRadius * 1.15;
      if (d < pr) {
        const rawProjVis = Math.max(0, 1 - d / pr);
        const projLos = activeRoom
          ? computeRayLightTransmission(activeRoom, state, p.x, p.y, x, y)
          : 1.0;
        const pVis = rawProjVis * projLos * playerLos;
        if (pVis > bestVis) bestVis = pVis;
      }
    }
  }

  return applyLightingContrastSCurve(
    Math.max(0, Math.min(1, bestVis)),
    gfx.lightingContrast ?? 1.25
  );
}

/**
 * Projects high-contrast radial shadow cones onto `dg` (`source-over`) behind opaque bog trees (`P`),
 * walls (`#`, `%`), and closed gates (`G`, `M`) relative to a light emitter at `(lightWorldX, lightWorldY)`.
 * Front faces of trees and walls remain illuminated while casting harsh, dramatic shadow wedges behind them.
 */
function projectSoftOccluderShadowCones(
  dg: CanvasRenderingContext2D,
  room: string[],
  state: OrionState,
  lightWorldX: number,
  lightWorldY: number,
  lightRadiusPx: number,
  camX: number,
  camY: number,
  maxShadowAlpha: number,
  contrast: number = 1.25
): void {
  const tileRange = Math.ceil(lightRadiusPx / TILE_SIZE) + 1;
  const centerTx = Math.floor(lightWorldX / TILE_SIZE);
  const centerTy = Math.floor(lightWorldY / TILE_SIZE);
  const minTx = Math.max(0, centerTx - tileRange);
  const maxTx = Math.min((room[0]?.length || 1) - 1, centerTx + tileRange);
  const minTy = Math.max(0, centerTy - tileRange);
  const maxTy = Math.min(room.length - 1, centerTy + tileRange);

  const lSx = lightWorldX - camX;
  const lSy = lightWorldY - camY;
  const contrastBoost = Math.max(0.75, Math.min(1.5, contrast));

  for (let ty = minTy; ty <= maxTy; ty++) {
    const row = room[ty];
    if (!row) continue;
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (tx === centerTx && ty === centerTy) continue;
      if (!isTileOpaqueToLight(room, tx, ty, state)) continue;

      const ch = row[tx];
      const occWorldX = tx * TILE_SIZE + 8;
      const occWorldY = ty * TILE_SIZE + 8;
      const dx = occWorldX - lightWorldX;
      const dy = occWorldY - lightWorldY;
      const dist = Math.hypot(dx, dy);

      if (dist < 8 || dist > lightRadiusPx * 0.98) continue;

      const occRadius = ch === 'P' ? 5.1 : 6.7;
      const centerAngle = Math.atan2(dy, dx);
      const baseHalfAngle = Math.min(Math.PI * 0.26, Math.atan2(occRadius, Math.max(8.5, dist)));

      // Begin the shadow behind the obstacle so the front face stays readable while umbra swallows the rear
      const shadowStartDist = Math.max(13, dist + (ch === 'P' ? 3.2 : 4.6));
      const shadowEndDist = Math.max(shadowStartDist + 18, lightRadiusPx + 14);
      const distRatio = Math.max(0, Math.min(1, 1 - dist / lightRadiusPx));
      const coneAlpha = Math.min(
        0.99,
        maxShadowAlpha * (0.62 + 0.36 * distRatio) * Math.min(1.12, 0.88 + contrastBoost * 0.18)
      );

      const startX = lSx + Math.cos(centerAngle) * shadowStartDist;
      const startY = lSy + Math.sin(centerAngle) * shadowStartDist;
      const endX = lSx + Math.cos(centerAngle) * shadowEndDist;
      const endY = lSy + Math.sin(centerAngle) * shadowEndDist;

      const grad = dg.createLinearGradient(startX, startY, endX, endY);
      const nearStopAlpha = Math.min(0.95, coneAlpha * (0.34 * contrastBoost));
      const midStopAlpha = Math.min(0.98, coneAlpha * Math.min(0.96, 0.78 * contrastBoost));
      grad.addColorStop(0, `rgba(1, 2, 7, ${nearStopAlpha.toFixed(3)})`);
      grad.addColorStop(0.18, `rgba(1, 2, 7, ${midStopAlpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(1, 2, 6, ${Math.min(0.99, coneAlpha * 0.98).toFixed(3)})`);

      dg.fillStyle = grad;

      // 3-lobe high-contrast shadow cone (tight penumbra edge -> harsh umbra core -> deep spine)
      const penumbraSpread = Math.max(1.02, 1.18 - (contrastBoost - 1.0) * 0.22);
      const umbraSpread = Math.max(0.76, 0.86 - (contrastBoost - 1.0) * 0.12);
      const lobes: Array<{ spread: number; weight: number }> = [
        { spread: penumbraSpread, weight: Math.min(0.55, 0.34 * contrastBoost) },
        { spread: umbraSpread, weight: Math.min(0.85, 0.62 * contrastBoost) },
        { spread: 0.56, weight: Math.min(0.92, 0.48 * contrastBoost) },
      ];

      for (const lobe of lobes) {
        const ha = baseHalfAngle * lobe.spread;
        const a1 = centerAngle - ha;
        const a2 = centerAngle + ha;
        const nearR = shadowStartDist;
        const farR = shadowEndDist;

        dg.globalAlpha = lobe.weight;
        dg.beginPath();
        dg.moveTo(lSx + Math.cos(a1) * nearR, lSy + Math.sin(a1) * nearR);
        dg.lineTo(lSx + Math.cos(a1) * farR, lSy + Math.sin(a1) * farR);
        dg.arc(lSx, lSy, farR, a1, a2, false);
        dg.lineTo(lSx + Math.cos(a2) * nearR, lSy + Math.sin(a2) * nearR);
        dg.closePath();
        dg.fill();
      }
      dg.globalAlpha = 1.0;
    }
  }
}

/**
 * Renders punchy directional specular rim highlights at upscaled post-FX resolution along the
 * light-facing edges of opaque masonry walls (`#`, `G`, `M`, `%`), bog trees (`P`), and lit entities
 * (player mech, enemies, and companion Poe) within active light pools.
 */
export function drawLitOccluderAndEntitySpecularRims(
  g: CanvasRenderingContext2D,
  room: string[] | undefined,
  state: OrionState,
  camX: number,
  camY: number
): void {
  if (!room || state.room === '-4,0') return;
  const gfx = getOrionGraphicsSettings();
  if (!gfx.dynamicLighting) return;

  const contrast = gfx.lightingContrast ?? 1.25;
  const scale = gfx.effectsScale || 1;
  // Crisp sub-texel specular rim stroke width in 160x144 logical world coordinates
  const rimLineWidth = Math.max(0.35, 1.0 / scale);

  const roomLighting = resolveRoomLightingProfile(state, room);
  const playerLightY = state.y - state.z * Z_SCALE - 6;
  const playerRadius = Math.max(48, roomLighting.effectiveVisionRadiusPx);

  const activeEmitters: Array<{
    x: number;
    y: number;
    radius: number;
    color: string;
    strength: number;
  }> = [
    {
      x: state.x,
      y: playerLightY,
      radius: playerRadius * 0.78,
      color: '#fde68a',
      strength: 1.0,
    },
  ];

  for (const anchor of roomLighting.staticLightAnchors) {
    if (
      anchor.x + anchor.radius < camX - 16 ||
      anchor.x - anchor.radius > camX + SCREEN_W + 16 ||
      anchor.y + anchor.radius < camY - 16 ||
      anchor.y - anchor.radius > camY + SCREEN_H + 16
    ) {
      continue;
    }
    activeEmitters.push({
      x: anchor.x,
      y: anchor.y,
      radius: anchor.radius * 0.95,
      color: anchor.color,
      strength: 0.92,
    });
  }

  for (const p of state.projectiles) {
    if (p.lightRadius && p.lightRadius >= 14) {
      activeEmitters.push({
        x: p.x,
        y: p.y - p.z * Z_SCALE,
        radius: p.lightRadius * 0.9,
        color: p.color,
        strength: 0.85,
      });
    }
  }

  g.save();
  g.translate(-camX, -camY);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';

  // 1. Directional Specular Rim Bevels on Lit Occluder Tiles (Walls '#', Gates 'G'/'M', Trees 'P')
  const { minTx, maxTx, minTy, maxTy } = getVisibleTileBounds(room, camX, camY, 2);
  for (let ty = minTy; ty <= maxTy; ty++) {
    const row = room[ty];
    if (!row) continue;
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (!isTileOpaqueToLight(room, tx, ty, state)) continue;
      const ch = row[tx];
      const tileCx = tx * TILE_SIZE + 8;
      const tileCy = ty * TILE_SIZE + 8;

      // Pick the strongest unobstructed emitter illuminating this occluder tile
      let bestEmitter: (typeof activeEmitters)[number] | null = null;
      let bestScore = 0;

      for (const em of activeEmitters) {
        const dist = Math.hypot(tileCx - em.x, tileCy - em.y);
        if (dist < 6 || dist > em.radius) continue;
        const falloff = applyLightingContrastSCurve(1 - dist / em.radius, contrast) * em.strength;
        if (falloff <= bestScore) continue;
        const los = traceSingleRayTransmission(room, state, em.x, em.y, tileCx, tileCy);
        const score = falloff * los;
        if (score > bestScore) {
          bestScore = score;
          bestEmitter = em;
        }
      }

      if (!bestEmitter || bestScore <= 0.14) continue;

      const dx = bestEmitter.x - tileCx;
      const dy = bestEmitter.y - tileCy;
      const angleToLight = Math.atan2(dy, dx);
      const rimAlpha = Math.min(0.72, bestScore * 0.42 * Math.pow(contrast, 0.85));

      if (ch === 'P') {
        // Bog tree canopy & trunk rim crescent facing the light emitter
        const treeR = 6.2;
        g.strokeStyle = bestEmitter.color;
        g.globalAlpha = rimAlpha * 0.85;
        g.lineWidth = rimLineWidth * 1.45;
        g.beginPath();
        g.arc(tileCx, tileCy - 3, treeR, angleToLight - 0.85, angleToLight + 0.85);
        g.stroke();

        // Hot specular center glint
        g.strokeStyle = '#fffbeb';
        g.globalAlpha = rimAlpha * 0.95;
        g.lineWidth = rimLineWidth * 0.85;
        g.beginPath();
        g.arc(tileCx, tileCy - 3, treeR - 0.3, angleToLight - 0.42, angleToLight + 0.42);
        g.stroke();
      } else {
        // Masonry wall / gate edge bevels on exposed faces pointing toward the light emitter
        const x0 = tx * TILE_SIZE + 0.5;
        const y0 = ty * TILE_SIZE + 0.5;
        const x1 = (tx + 1) * TILE_SIZE - 0.5;
        const y1 = (ty + 1) * TILE_SIZE - 0.5;

        g.lineWidth = rimLineWidth * 1.25;

        // North face exposed & facing light
        if (dy < -2 && !isTileOpaqueToLight(room, tx, ty - 1, state)) {
          const faceWeight = Math.min(1, Math.abs(dy) / Math.hypot(dx, dy));
          g.strokeStyle = bestEmitter.color;
          g.globalAlpha = rimAlpha * faceWeight;
          g.beginPath();
          g.moveTo(x0 + 1, y0);
          g.lineTo(x1 - 1, y0);
          g.stroke();
        }
        // South face exposed & facing light
        if (dy > 2 && !isTileOpaqueToLight(room, tx, ty + 1, state)) {
          const faceWeight = Math.min(1, Math.abs(dy) / Math.hypot(dx, dy));
          g.strokeStyle = '#fff7ed';
          g.globalAlpha = rimAlpha * faceWeight * 0.92;
          g.beginPath();
          g.moveTo(x0 + 1, y1);
          g.lineTo(x1 - 1, y1);
          g.stroke();
        }
        // West face exposed & facing light
        if (dx < -2 && !isTileOpaqueToLight(room, tx - 1, ty, state)) {
          const faceWeight = Math.min(1, Math.abs(dx) / Math.hypot(dx, dy));
          g.strokeStyle = bestEmitter.color;
          g.globalAlpha = rimAlpha * faceWeight * 0.88;
          g.beginPath();
          g.moveTo(x0, y0 + 1);
          g.lineTo(x0, y1 - 1);
          g.stroke();
        }
        // East face exposed & facing light
        if (dx > 2 && !isTileOpaqueToLight(room, tx + 1, ty, state)) {
          const faceWeight = Math.min(1, Math.abs(dx) / Math.hypot(dx, dy));
          g.strokeStyle = bestEmitter.color;
          g.globalAlpha = rimAlpha * faceWeight * 0.88;
          g.beginPath();
          g.moveTo(x1, y0 + 1);
          g.lineTo(x1, y1 - 1);
          g.stroke();
        }
      }
    }
  }

  // 2. Directional Specular Rim Highlights on Lit Entities (Player Mech & Visible Enemies)
  if (!state.isFallingIntoPit) {
    const py = state.y - state.z * Z_SCALE - 7;
    const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
    const facingAngle = Math.atan2(dirInfo.dy, dirInfo.dx);
    const rimAlpha = Math.min(0.68, 0.36 * contrast);

    g.strokeStyle = '#fef3c7';
    g.globalAlpha = rimAlpha;
    g.lineWidth = rimLineWidth * 1.15;
    g.beginPath();
    g.arc(state.x, py, 6.2, facingAngle - 0.72, facingAngle + 0.72);
    g.stroke();
  }

  for (const e of state.enemies) {
    if (e.isSubmerged || e.frame.integrity <= 0) continue;
    const vis = getPointVisibilityFactor(e.x, e.y, state, room);
    if (vis <= 0.16) continue;

    // Determine dominant light angle on this enemy
    let domEmitter = activeEmitters[0];
    let bestEmScore = 0;
    for (const em of activeEmitters) {
      const d = Math.hypot(e.x - em.x, e.y - em.y);
      if (d < em.radius) {
        const sc = (1 - d / em.radius) * em.strength;
        if (sc > bestEmScore) {
          bestEmScore = sc;
          domEmitter = em;
        }
      }
    }

    const ey = e.y - e.z * Z_SCALE - 6;
    const angToLight = Math.atan2(domEmitter.y - ey, domEmitter.x - e.x);
    const eRadius = Math.max(4.8, Math.min(8.5, (e.tellRadius || 12) * 0.45));
    const eRimAlpha = Math.min(0.75, vis * 0.48 * contrast);

    g.strokeStyle = e.state === 'windup' ? '#fde047' : domEmitter.color;
    g.globalAlpha = eRimAlpha;
    g.lineWidth = rimLineWidth * 1.25;
    g.beginPath();
    g.arc(e.x, ey, eRadius, angToLight - 0.78, angToLight + 0.78);
    g.stroke();

    // Hot white specular pinpoint on the armor/carapace crest facing the light
    g.strokeStyle = '#ffffff';
    g.globalAlpha = eRimAlpha * 0.9;
    g.lineWidth = rimLineWidth * 0.85;
    g.beginPath();
    g.arc(e.x, ey, eRadius - 0.2, angToLight - 0.32, angToLight + 0.32);
    g.stroke();
  }

  g.restore();
}

// [ORION-ANCHOR: RENDER-POST-PROCESS]
/**
 * Executes `drawDynamicLightingAndBloomPass` (draw dynamic lighting and bloom pass) in `effectsRenderer.ts`. Mutates `state: OrionState`.
 */
export function drawDynamicLightingAndBloomPass(
  g: CanvasRenderingContext2D,
  room: string[] | undefined,
  activeBiome: BiomeDefinition,
  state: OrionState,
  camX: number = 0,
  camY: number = 0
): void {
  const pp = resolveBiomePostProcess(activeBiome);
  const roomLighting = resolveRoomLightingProfile(state, room);
  const lights: SceneLightEmitter[] = [];

  // Organic multi-harmonic lantern/reactor flicker & breathing wave
  const flickerWave =
    Math.sin(state.t * 2.3) * 0.032 +
    Math.sin(state.t * 6.1) * 0.016 +
    Math.cos(state.t * 12.7) * 0.008;
  const radiusBreathMult = 1 + flickerWave;

  if (!state.isFallingIntoPit) {
    const py = state.y - state.z * Z_SCALE - 8;
    const reactorColor =
      state.reactor === 'Ichor' ? '#ea580c' : state.reactor === 'Mana' ? '#38bdf8' : '#a855f7';
    const boostMult = state.isContinuousBoosting || (state.overdriveTimer || 0) > 0 ? 1.28 : 1.0;
    // Muted dying-ember inner core light + subtle reactor glint
    lights.push({
      x: state.x,
      y: py,
      radius: 18 * boostMult * radiusBreathMult,
      color: '#d97706',
      intensity: (0.16 + flickerWave * 0.6) * boostMult,
    });
    lights.push({
      x: state.x,
      y: py,
      radius: 13 * boostMult,
      color: reactorColor,
      intensity: 0.12 * boostMult,
    });
  }

  const activeFogNode = state.fogGraph?.nodes?.[state.room];
  const hasLanternGuidance = hasPoeLanternGuidance(state);
  const cardinalDirs: AetherCardinalDir[] = ['N', 'S', 'E', 'W'];

  if (activeFogNode && room) {
    for (const dir of cardinalDirs) {
      const transInfo = getDoorwayAetherTransitionInfo(state, dir);
      const isLoopDensityWarning =
        activeFogNode.nodeType === 'loop' && transInfo.increasesDensity;
      const isPoeLoopEntranceReveal =
        activeFogNode.nodeType !== 'loop' &&
        transInfo.isLoopEntrance &&
        hasLanternGuidance;

      if (isLoopDensityWarning || isPoeLoopEntranceReveal) {
        const doorPos = getRoomDoorwayCenterPx(room, dir);
        lights.push({
          x: doorPos.x,
          y: doorPos.y,
          radius: isLoopDensityWarning ? 16 + transInfo.nextDepth * 3 : 20,
          color: isLoopDensityWarning
            ? transInfo.nextDepth >= 3
              ? '#e11d48'
              : '#9333ea'
            : '#22d3ee',
          intensity: isLoopDensityWarning ? 0.16 + transInfo.nextDepth * 0.04 : 0.22,
        });
      }
    }
  }

  if (room) {
    const { minTx, maxTx, minTy, maxTy } = getVisibleTileBounds(room, camX, camY, 5);
    const pulse = Math.sin(state.t * 3.8) * 1.4 + Math.cos(state.t * 9.3) * 0.6;
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const ch = room[ty]?.[tx];
        if (!ch || ch === '.' || ch === ',' || ch === ':' || ch === '#') continue;
        const cx = tx * TILE_SIZE + 8;
        const cy = ty * TILE_SIZE + 8;

        if (ch === 'L') {
          const isHelped = hasPoeLanternGuidance(state);
          lights.push({
            x: cx,
            y: cy - 6,
            radius: (isHelped ? 36 : 15) + pulse,
            color: isHelped ? '#38bdf8' : '#d97706',
            intensity: isHelped ? 0.30 : 0.18,
          });
        } else if (ch === 'D') {
          lights.push({
            x: cx,
            y: cy - 4,
            radius: 18 + pulse,
            color: '#38bdf8',
            intensity: 0.20,
          });
        } else if (ch === 'A') {
          const effRoom = getEffectiveRoomCoord(state);
          const isCampfireLit =
            effRoom === '0,0' ? Boolean(state.flags?.first_campfire_lit) : true;
          if (isCampfireLit) {
            lights.push({
              x: cx,
              y: cy - 3,
              radius: 40 + pulse * 1.2,
              color: '#ea580c',
              intensity: 0.32 + flickerWave * 0.7,
            });
          }
        } else if (ch === 'Q') {
          lights.push({
            x: cx,
            y: cy - 8,
            radius: 22 + pulse,
            color: '#22d3ee',
            intensity: 0.26,
          });
        } else if (ch === '~' && (tx + ty) % 2 === 0) {
          lights.push({
            x: cx,
            y: cy,
            radius: 13,
            color: '#2dd4bf',
            intensity: 0.06,
          });
        }
      }
    }
  }

  for (const p of state.projectiles) {
    if (p.lightRadius && p.lightRadius > 0) {
      lights.push({
        x: p.x,
        y: p.y - p.z * Z_SCALE,
        radius: p.lightRadius * 0.85,
        color: p.color,
        intensity: 0.20,
      });
    }
  }

  for (const e of state.enemies) {
    if (e.isSubmerged) continue;
    if (e.type === 'bog_poe' || e.type === 'lady_of_the_lake' || e.state === 'windup') {
      lights.push({
        x: e.x,
        y: e.y - e.z * Z_SCALE - 6,
        radius: e.type === 'bog_poe' ? 22 : e.state === 'windup' ? 18 : 16,
        color: e.state === 'windup' ? '#d97706' : e.emissiveColor || '#38bdf8',
        intensity: e.type === 'bog_poe' ? 0.28 : 0.18,
      });
    }
  }

  if (state.flags?.poe_state === 'companion' && state.poeCompanion) {
    const poeStyle = resolveCompanionPoeColor(state);
    lights.push({
      x: state.poeCompanion.x,
      y: state.poeCompanion.y - (state.poeCompanion.z || 8) * Z_SCALE,
      radius: state.poeCompanion.hoveringObjective ? 28 : 20,
      color: poeStyle.hexColor,
      intensity: state.poeCompanion.hoveringObjective ? 0.34 : 0.26,
    });
  }

  // Cursed-Land Multi-Depth Gritty Lighting: S-Curve Falloff, Harsher Shadow Cones, Bayer Penumbra Dither & Film Grain
  if (room && state.room !== '-4,0') {
    state.exploredTiles = state.exploredTiles || {};
    const roomExplored =
      state.exploredTiles[state.room] || (state.exploredTiles[state.room] = {});
    const { minTx, maxTx, minTy, maxTy } = getVisibleTileBounds(room, camX, camY, 2);

    // Update persistent tile exploration for world map / minimap tracking
    const exploreR = roomLighting.effectiveVisionRadiusPx * 0.95;
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const tileCx = tx * TILE_SIZE + 8;
        const tileCy = ty * TILE_SIZE + 8;
        if (Math.hypot(tileCx - state.x, tileCy - state.y) <= exploreR) {
          roomExplored[`${tx},${ty}`] = true;
        }
      }
    }

    // Render Room 0,0 Eastern Exit Mist Seal when First Campfire is unlit
    if (!state.flags?.first_campfire_lit && !state.bypassProgressionGates) {
      const isStandalone00 = state.room === '0,0';
      const isExpanse = isChunkedExpanseRoom(state.room);
      if (isStandalone00 || isExpanse) {
        const barrierTx = isStandalone00 ? 15 : 139;
        const barrierMinTy = isStandalone00 ? 4 : 85;
        const barrierMaxTy = isStandalone00 ? 7 : 92;
        if (barrierTx >= minTx && barrierTx <= maxTx) {
          g.save();
          g.translate(-camX, -camY);
          const pulseAlpha = 0.45 + 0.25 * Math.sin(state.t * 4);
          for (let bty = barrierMinTy; bty <= barrierMaxTy; bty++) {
            const bx = barrierTx * TILE_SIZE;
            const by = bty * TILE_SIZE;
            g.fillStyle = `rgba(56, 189, 248, ${(pulseAlpha * 0.45).toFixed(2)})`;
            g.fillRect(bx + 2, by, TILE_SIZE - 4, TILE_SIZE);
            g.fillStyle = `rgba(192, 132, 252, ${pulseAlpha.toFixed(2)})`;
            g.fillRect(bx + 7, by, 2, TILE_SIZE);
          }
          g.restore();
        }
      }
    }

    const gfx = getOrionGraphicsSettings();
    const scale = gfx.effectsScale || 1;
    const contrast = gfx.lightingContrast ?? 1.25;
    const grainIntensity = gfx.grittyGrainIntensity ?? 1.0;

    if (gfx.dynamicLighting) {
      const playerLightY = state.y - state.z * Z_SCALE - 6;
      // Base 5-tile personal halo (80px at base Light = 5)
      const playerOuterR = Math.max(
        48,
        roomLighting.effectiveVisionRadiusPx * 1.04 * radiusBreathMult
      );
      const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;

      // PASS 1: Cursed Land Color Grading (Desaturated Corpse-Slate, Abyssal Indigo & Sickly Mire)
      // Rendered at upscaled post-FX resolution (160*scale x 144*scale, 10:9 aspect locked)
      const tintOverlay = getPenumbraTintContext(scale);
      if (tintOverlay) {
        const { canvas: tintCvs, ctx: tg } = tintOverlay;
        tg.save();
        tg.setTransform(scale, 0, 0, scale, 0, 0);
        tg.globalCompositeOperation = 'source-over';
        tg.globalAlpha = 1.0;
        tg.clearRect(0, 0, SCREEN_W, SCREEN_H);

        // Base corpse-slate & sickly-mire wash across the viewport
        const gradeAlpha = Math.min(0.75, 0.56 * gfx.ambientDarknessScale * Math.pow(contrast, 0.35));
        tg.fillStyle = `rgba(12, 19, 23, ${gradeAlpha.toFixed(3)})`;
        tg.fillRect(0, 0, SCREEN_W, SCREEN_H);

        // Deep abyssal indigo radial wash toward the penumbra and outer perimeter
        const pSx = state.x - camX;
        const pSy = playerLightY - camY;
        const indigoGrad = tg.createRadialGradient(
          pSx,
          pSy,
          playerOuterR * 0.2,
          pSx,
          pSy,
          playerOuterR * 1.42
        );
        indigoGrad.addColorStop(0, 'rgba(18, 28, 25, 0.12)'); // sickly mire undertone in near-penumbra
        indigoGrad.addColorStop(0.5, 'rgba(15, 22, 34, 0.38)'); // cold iron-slate mid-ring
        indigoGrad.addColorStop(1, 'rgba(6, 5, 16, 0.58)'); // abyssal indigo outer shroud
        tg.fillStyle = indigoGrad;
        tg.fillRect(0, 0, SCREEN_W, SCREEN_H);

        // Partially punch out the cold grade in the hot inner core so warm torch/lantern highlights pop
        tg.globalCompositeOperation = 'destination-out';
        const punchCursedCore = (wx: number, wy: number, coreR: number, strength: number) => {
          const sx = wx - camX;
          const sy = wy - camY;
          if (
            sx + coreR < 0 ||
            sx - coreR > SCREEN_W ||
            sy + coreR < 0 ||
            sy - coreR > SCREEN_H
          ) {
            return;
          }
          const punchStr = Math.min(0.82, strength * Math.pow(contrast, 0.45));
          const cGrad = tg.createRadialGradient(sx, sy, coreR * 0.06, sx, sy, coreR);
          cGrad.addColorStop(0, `rgba(0, 0, 0, ${punchStr.toFixed(3)})`);
          cGrad.addColorStop(0.45, `rgba(0, 0, 0, ${(punchStr * 0.52).toFixed(3)})`);
          cGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          tg.fillStyle = cGrad;
          tg.beginPath();
          tg.arc(sx, sy, coreR, 0, Math.PI * 2);
          tg.fill();
        };

        punchCursedCore(state.x, playerLightY, playerOuterR * 0.44, 0.58);
        for (const anchor of roomLighting.staticLightAnchors) {
          punchCursedCore(anchor.x, anchor.y, anchor.radius * 0.5, 0.62);
        }
        tg.restore();

        g.save();
        g.globalCompositeOperation = 'source-over';
        g.drawImage(tintCvs, 0, 0, tintCvs.width, tintCvs.height, 0, 0, SCREEN_W, SCREEN_H);
        g.restore();
      }

      // PASS 2: High-Contrast S-Curve Darkness Buffer (160*scale x 144*scale)
      const overlay = getDarknessOverlayContext(scale);
      const effectiveDarkness = Math.min(
        0.985,
        Math.max(
          0.25,
          roomLighting.ambientDarkness *
            gfx.ambientDarknessScale *
            (0.95 + (contrast - 1.0) * 0.08)
        )
      );

      if (overlay) {
        const { canvas: darkCvs, ctx: dg } = overlay;
        dg.save();
        dg.setTransform(scale, 0, 0, scale, 0, 0);
        dg.globalCompositeOperation = 'source-over';
        dg.globalAlpha = 1.0;
        dg.clearRect(0, 0, SCREEN_W, SCREEN_H);
        // Crushed abyssal obsidian-indigo void outside light pools
        dg.fillStyle = `rgba(2, 2, 7, ${effectiveDarkness.toFixed(3)})`;
        dg.fillRect(0, 0, SCREEN_W, SCREEN_H);

        // Carve high-contrast S-curve light pools: hot inner core -> steep S-curve mid-ring drop -> crushed abyss
        dg.globalCompositeOperation = 'destination-out';

        const activePenumbraPools: Array<{ sx: number; sy: number; outerR: number }> = [];

        const punchMultiStopLightPool = (
          worldX: number,
          worldY: number,
          radiusPx: number,
          strength: number = 1.0,
          trackForDither: boolean = false
        ) => {
          const sx = worldX - camX;
          const sy = worldY - camY;
          const outerR = Math.max(18, radiusPx);
          const innerR = outerR * 0.07;
          if (
            sx + outerR < 0 ||
            sx - outerR > SCREEN_W ||
            sy + outerR < 0 ||
            sy - outerR > SCREEN_H
          ) {
            return;
          }
          if (trackForDither) {
            activePenumbraPools.push({ sx, sy, outerR });
          }

          const grad = dg.createRadialGradient(sx, sy, innerR, sx, sy, outerR);
          const s = Math.min(1, strength);
          // Evaluate S-curve contrast stops so higher contrast produces a hotter core and steeper mid-ring cliff
          const stop00 = Math.min(0.985, s * applyLightingContrastSCurve(0.94, contrast));
          const stop24 = Math.min(0.96, s * applyLightingContrastSCurve(0.81, contrast));
          const stop44 = s * applyLightingContrastSCurve(0.52, contrast);
          const stop64 = s * applyLightingContrastSCurve(0.24, contrast);
          const stop82 = s * applyLightingContrastSCurve(0.08, contrast);

          grad.addColorStop(0, `rgba(0, 0, 0, ${stop00.toFixed(3)})`);
          grad.addColorStop(0.24, `rgba(0, 0, 0, ${stop24.toFixed(3)})`);
          grad.addColorStop(0.44, `rgba(0, 0, 0, ${stop44.toFixed(3)})`);
          grad.addColorStop(0.64, `rgba(0, 0, 0, ${stop64.toFixed(3)})`);
          grad.addColorStop(0.82, `rgba(0, 0, 0, ${stop82.toFixed(3)})`);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          dg.fillStyle = grad;
          dg.beginPath();
          dg.arc(sx, sy, outerR, 0, Math.PI * 2);
          dg.fill();
        };

        // Primary player Light stat radial pool + tight forward-facing beam lobe
        punchMultiStopLightPool(state.x, playerLightY, playerOuterR, 1.0, true);
        punchMultiStopLightPool(
          state.x + dirInfo.dx * (playerOuterR * 0.15),
          playerLightY + dirInfo.dy * (playerOuterR * 0.15),
          playerOuterR * 0.62,
          0.48,
          false
        );

        // Static world light anchors (campfires, Poe lanterns, shrines, beacons)
        for (const anchor of roomLighting.staticLightAnchors) {
          const anchorLos = computeRayLightTransmission(
            room,
            state,
            state.x,
            state.y,
            anchor.x,
            anchor.y
          );
          const anchorStrength = 0.68 + 0.26 * anchorLos;
          punchMultiStopLightPool(
            anchor.x,
            anchor.y,
            anchor.radius * 1.05 * radiusBreathMult,
            anchorStrength,
            true
          );
        }

        // Dynamic scene lights (projectiles, active spirits, windup glints)
        for (const light of lights) {
          punchMultiStopLightPool(
            light.x,
            light.y,
            light.radius * 0.95,
            Math.min(0.82, 0.34 + light.intensity * 1.1),
            light.radius >= 20
          );
        }

        // PASS 3: Project Harsh Radial Shadow Cones Behind Bog Trees ('P') and Ruin Walls ('#', 'G', 'M', '%')
        dg.globalCompositeOperation = 'source-over';
        projectSoftOccluderShadowCones(
          dg,
          room,
          state,
          state.x,
          playerLightY,
          playerOuterR,
          camX,
          camY,
          effectiveDarkness * 0.94,
          contrast
        );

        // Also cast local shadow cones from nearby high-intensity static light anchors (campfires & lit lanterns)
        for (const anchor of roomLighting.staticLightAnchors) {
          if (anchor.radius >= 34) {
            const distToCam = Math.hypot(
              anchor.x - (camX + SCREEN_W * 0.5),
              anchor.y - (camY + SCREEN_H * 0.5)
            );
            if (distToCam <= anchor.radius + 96) {
              projectSoftOccluderShadowCones(
                dg,
                room,
                state,
                anchor.x,
                anchor.y,
                anchor.radius * 0.92,
                camX,
                camY,
                effectiveDarkness * 0.65,
                contrast
              );
            }
          }
        }

        // Re-punch a tight personal footing core around the pilot after shadow projection
        dg.globalCompositeOperation = 'destination-out';
        punchMultiStopLightPool(state.x, playerLightY, Math.max(18, playerOuterR * 0.32), 0.88);

        // PASS 3.5: Ordered Bayer Penumbra Stipple Dither & Gritty Mid-Tone Film Grain
        if (grainIntensity > 0.01) {
          ensureGrittyDitherAndGrainAtlases();

          // 1) Ordered Bayer cross-hatch stipple across each light pool's mid-tone penumbra ring
          if (bayerDitherTileCanvas && activePenumbraPools.length > 0) {
            const ditherPattern = dg.createPattern(bayerDitherTileCanvas, 'repeat');
            if (ditherPattern) {
              dg.save();
              // Clip to the mid-tone penumbra rings of active light sources so outer abyss stays crushed black
              dg.beginPath();
              for (const pool of activePenumbraPools) {
                const rOut = pool.outerR * 0.86;
                const rIn = pool.outerR * 0.25;
                dg.moveTo(pool.sx + rOut, pool.sy);
                dg.arc(pool.sx, pool.sy, rOut, 0, Math.PI * 2, false);
                dg.moveTo(pool.sx + rIn, pool.sy);
                dg.arc(pool.sx, pool.sy, rIn, 0, Math.PI * 2, true);
              }
              dg.clip();

              // Render Bayer stipple at native post-FX pixel resolution (world-space anchored to avoid swimming)
              dg.setTransform(1, 0, 0, 1, -Math.round(camX * scale) % 8, -Math.round(camY * scale) % 8);
              dg.globalCompositeOperation = 'destination-out';
              dg.globalAlpha = Math.min(0.28, 0.135 * grainIntensity * Math.pow(contrast, 0.6));
              dg.fillStyle = ditherPattern;
              dg.fillRect(-16, -16, darkCvs.width + 32, darkCvs.height + 32);
              dg.restore();
            }
          }

          // 2) Animated monochrome gritty film grain (weighted in penumbra & shadow transitions via source-atop)
          if (grittyGrainFrameCanvases.length > 0) {
            const tick = Math.floor((state.t || 0) * 18);
            const grainFrame = grittyGrainFrameCanvases[tick % grittyGrainFrameCanvases.length];
            const grainPattern = dg.createPattern(grainFrame, 'repeat');
            if (grainPattern) {
              const jitterX = (tick * 19) % 64;
              const jitterY = (tick * 37) % 64;
              dg.save();
              dg.setTransform(1, 0, 0, 1, -jitterX, -jitterY);
              dg.globalCompositeOperation = 'source-atop';
              dg.globalAlpha = Math.min(0.24, 0.11 * grainIntensity);
              dg.fillStyle = grainPattern;
              dg.fillRect(0, 0, darkCvs.width + 64, darkCvs.height + 64);
              dg.restore();
            }
          }
        }

        // PASS 4: Heavy Claustrophobic Abyssal Vignette on the Darkness Buffer
        dg.setTransform(scale, 0, 0, scale, 0, 0);
        dg.globalCompositeOperation = 'source-over';
        const vigR = Math.hypot(SCREEN_W, SCREEN_H) * (0.49 + flickerWave * 0.25);
        const vigGrad = dg.createRadialGradient(
          SCREEN_W * 0.5,
          SCREEN_H * 0.5,
          SCREEN_W * 0.17,
          SCREEN_W * 0.5,
          SCREEN_H * 0.5,
          vigR
        );
        const cornerAlpha = Math.min(
          0.95,
          roomLighting.cornerShadowIntensity *
            0.78 *
            gfx.ambientDarknessScale *
            Math.pow(contrast, 0.35)
        );
        vigGrad.addColorStop(0, 'rgba(2, 2, 7, 0)');
        vigGrad.addColorStop(0.52, `rgba(3, 3, 10, ${(cornerAlpha * 0.48).toFixed(3)})`);
        vigGrad.addColorStop(1, `rgba(1, 1, 5, ${cornerAlpha.toFixed(3)})`);
        dg.fillStyle = vigGrad;
        dg.fillRect(0, 0, SCREEN_W, SCREEN_H);

        dg.restore();
        g.save();
        g.globalCompositeOperation = 'source-over';
        g.drawImage(darkCvs, 0, 0, darkCvs.width, darkCvs.height, 0, 0, SCREEN_W, SCREEN_H);
        g.restore();
      }
    }
  }

  // PASS 5: High-Contrast Specular Ember & Spirit Bloom (hot pinpoint center + tight halo)
  if (pp.bloomIntensity > 0 && lights.length > 0) {
    const gfx = getOrionGraphicsSettings();
    const contrast = gfx.lightingContrast ?? 1.25;
    g.save();
    g.translate(-camX, -camY);
    g.globalCompositeOperation = 'lighter';
    for (const light of lights) {
      const sourceLos =
        room && gfx.dynamicLighting
          ? computeRayLightTransmission(room, state, state.x, state.y, light.x, light.y)
          : 1.0;
      if (sourceLos <= 0.05) continue;
      const alpha = Math.min(
        0.36,
        light.intensity * pp.bloomIntensity * 0.62 * sourceLos * Math.pow(contrast, 0.45)
      );
      const grad = g.createRadialGradient(light.x, light.y, 0.5, light.x, light.y, light.radius);
      // Punchier hot specular core with steeper S-curve bloom falloff
      grad.addColorStop(0, '#fffbeb');
      grad.addColorStop(0.18, light.color);
      grad.addColorStop(0.46, light.color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.globalAlpha = alpha;
      g.fillStyle = grad;
      g.beginPath();
      g.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  if (state.flickerTimer > 0) {
    state.flickerTimer = Math.max(0, state.flickerTimer - 0.016);
    const shakeScale = getOrionGraphicsSettings().screenShakeScale;
    if (shakeScale > 0) {
      g.save();
      g.fillStyle = `rgba(184, 164, 255, ${(0.09 * shakeScale).toFixed(3)})`;
      g.fillRect(0, 0, SCREEN_W, SCREEN_H);
      const tearY = Math.floor((state.t * 190) % SCREEN_H);
      g.fillStyle = `rgba(56, 189, 248, ${(0.22 * shakeScale).toFixed(3)})`;
      g.fillRect(0, tearY, SCREEN_W, 2);
      g.fillStyle = `rgba(232, 121, 249, ${(0.22 * shakeScale).toFixed(3)})`;
      g.fillRect(0, (tearY + 37) % SCREEN_H, SCREEN_W, 2);
      g.restore();
    }
  }

  if (pp.scanlines) {
    g.save();
    g.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 0; y < SCREEN_H; y += 2) {
      g.fillRect(0, y, SCREEN_W, 1);
    }
    g.restore();
  }
}

/**
 * Executes `drawParticlesPass` (draw particles pass) in `effectsRenderer.ts`. Mutates `state: OrionState`.
 */
export function drawParticlesPass(g: CanvasRenderingContext2D, state: OrionState): void {
  for (const p of state.particles) {
    const py = p.y - p.z * Z_SCALE;
    g.fillStyle = p.color;
    g.fillRect(p.x, py, p.size, p.size);
  }
}
