/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CHUNK_COLS,
  CHUNK_ROWS,
  computeChunkFogMetrics,
  DIR_VECTORS,
  getDoorwayAetherTransitionInfo,
  getEffectiveRoomCoord,
  getRoomDoorwayCenterPx,
  getUnifiedBogRoomPlacement,
  getVisibleTileBounds,
  hasPoeLanternGuidance,
  isChunkedExpanseRoom,
  resolveCompanionPoeColor,
  SCREEN_H,
  SCREEN_W,
  TILE_SIZE,
  Z_SCALE,
} from '../../constants';
import { drawThinCurvedTurbineChain } from './turbineChainRenderer';
import { computeEffectivePlayerLightTiles } from '../../database/progression';
import { GLOBAL_ROOM_REGISTRY, LOCAL_ROOM_REGISTRY } from '../../database/world';
import {
  isAetherEventTileInRoom,
  isDungeonLadderConduitInRoom,
} from '../../database/world/global/biomes/general/tiles/aether_event';
import {
  isBediverePoeVeilActive,
  isBediverePoeVeilTile,
  isPhaseBarrierSolid,
} from '../../database/world/global/biomes/general/tiles/desync_wall';
import { isLanternTileLit } from '../../database/world/global/biomes/general/tiles/poe_lantern';
import { isShrineTileActive } from '../../database/world/global/biomes/general/tiles/poe_shrine';
import {
  isBorderTownRaidImminent,
  isTownTorchLit,
} from '../../database/world/global/biomes/general/tiles/town_torch';
import {
  AetherCardinalDir,
  BiomeDefinition,
  BiomeWeatherType,
  OrionState,
  RoomLightingProfile,
} from '../../types';
import { getOrionGraphicsSettings } from '../graphicsSettingsStore';
import { getVisibleBossReturnFlames } from '../world/bossFlameQueries';
import {
  clampTacticalProjectileLightRadius,
  drawTacticalParticlesPass,
  drawTacticalProjectilesAndTrails,
} from './tacticalVfxRenderer';
import {
  clampRetroModernProjectileLightRadius,
  drawRetroModernParticlesPass,
  drawRetroModernProjectilesAndTrails,
} from './retroModernVfxRenderer';
import { resolveEquipmentLightPops } from './equipmentVfxRenderer';
import { getBonusSourcePalette } from '../combat/actionChoreography';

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
interface ViolentTrailPalette {
  obsidianBacking: string;
  steelBody: string;
  visceralEdge: string;
  razorCore: string;
  sparkColor: string;
  bloodSpatter: string;
  legendaryMotif?:
    | 'balmung_blood'
    | 'snow_flurries'
    | 'grass_blades'
    | 'water_stream'
    | 'black_red_flame'
    | 'avalon_gold'
    | 'gorgon_green';
}

/**
 * Translates raw weapon/gem trail colors into either a bespoke Legendary elemental motif
 * (blood, snow flurries, grass blades, water stream, black-red flame, Avalon gold, Gorgon green)
 * or a gritty cold-steel, friction-spark, and arterial/oil spatter palette.
 */
function resolveViolentTrailPalette(
  rawColor: string | undefined,
  rawCoreColor: string | undefined,
  style: string
): ViolentTrailPalette {
  const c = (rawColor || '').toLowerCase();
  const core = (rawCoreColor || '').toLowerCase();

  // 1. Flame Blade: black-red flame blade trails (color '#dc2626', coreColor '#18181b')
  if (c === '#dc2626' && core === '#18181b') {
    return {
      obsidianBacking: '#020203',
      steelBody: '#18181b',
      visceralEdge: '#dc2626',
      razorCore: '#ef4444',
      sparkColor: '#18181b',
      bloodSpatter: '#991b1b',
      legendaryMotif: 'black_red_flame',
    };
  }

  // 2. Balmung in unique stance: crimson blood blade trails (color '#dc2626', coreColor '#7f1d1d')
  if (c === '#dc2626' && core === '#7f1d1d') {
    return {
      obsidianBacking: '#2a0404',
      steelBody: '#991b1b',
      visceralEdge: '#dc2626',
      razorCore: '#f87171',
      sparkColor: '#dc2626',
      bloodSpatter: '#7f1d1d',
      legendaryMotif: 'balmung_blood',
    };
  }

  // 3. 10,000 Cold Nights (solo): snow flurries (color '#bae6fd', coreColor '#f0f9ff')
  if (c === '#bae6fd' && core === '#f0f9ff') {
    return {
      obsidianBacking: '#0c4a6e',
      steelBody: '#7dd3fc',
      visceralEdge: '#bae6fd',
      razorCore: '#ffffff',
      sparkColor: '#f0f9ff',
      bloodSpatter: '#38bdf8',
      legendaryMotif: 'snow_flurries',
    };
  }

  // 4. Tender Hands (solo): blade trails of grass (color '#4ade80', coreColor '#bbf7d0')
  if (c === '#4ade80' && core === '#bbf7d0') {
    return {
      obsidianBacking: '#052e16',
      steelBody: '#22c55e',
      visceralEdge: '#4ade80',
      razorCore: '#bbf7d0',
      sparkColor: '#86efac',
      bloodSpatter: '#15803d',
      legendaryMotif: 'grass_blades',
    };
  }

  // 5. 10,000 Cold Nights + Tender Hands paired: blade trails of water (color '#0284c7', coreColor '#38bdf8')
  if (c === '#0284c7' && core === '#38bdf8') {
    return {
      obsidianBacking: '#082f49',
      steelBody: '#0284c7',
      visceralEdge: '#38bdf8',
      razorCore: '#e0f2fe',
      sparkColor: '#7dd3fc',
      bloodSpatter: '#0369a1',
      legendaryMotif: 'water_stream',
    };
  }

  // 6. Gorgon Aegis: emissive green skill & bash trails (color '#22c55e', coreColor '#86efac')
  if (c === '#22c55e' && core === '#86efac') {
    return {
      obsidianBacking: '#052e16',
      steelBody: '#16a34a',
      visceralEdge: '#22c55e',
      razorCore: '#86efac',
      sparkColor: '#4ade80',
      bloodSpatter: '#15803d',
      legendaryMotif: 'gorgon_green',
    };
  }

  // 7. Excalibur + Avalon: intensified golden emissive & particles (color '#fbbf24', coreColor '#fef08a')
  if (c === '#fbbf24' && core === '#fef08a') {
    return {
      obsidianBacking: '#451a03',
      steelBody: '#f59e0b',
      visceralEdge: '#fbbf24',
      razorCore: '#fef08a',
      sparkColor: '#fde047',
      bloodSpatter: '#d97706',
      legendaryMotif: 'avalon_gold',
    };
  }

  const isPinkOrRed =
    c.includes('e879f9') ||
    c.includes('fb7185') ||
    c.includes('f87171') ||
    c.includes('f43f5e') ||
    c.includes('ef4444') ||
    c.includes('dc2626');
  const isOrangeOrAmber =
    c.includes('fb923c') ||
    c.includes('f97316') ||
    c.includes('fbbf24') ||
    c.includes('facc15') ||
    c.includes('fde047') ||
    c.includes('fef08a');
  const isCyanOrBlue =
    c.includes('38bdf8') ||
    c.includes('22d3ee') ||
    c.includes('7dd3fc') ||
    c.includes('77c7ff') ||
    c.includes('60a5fa');
  const isViolet = c.includes('a855f7') || c.includes('c084fc') || c.includes('9333ea');
  const isGreen = c.includes('4ade80') || c.includes('86efac') || c.includes('a7f3d0');

  const visceralEdge = isPinkOrRed
    ? '#b91c1c'
    : isOrangeOrAmber
      ? '#d97706'
      : isCyanOrBlue
        ? '#0284c7'
        : isViolet
          ? '#7e22ce'
          : isGreen
            ? '#15803d'
            : '#64748b';

  const steelBody =
    style === 'claw_bite' || style === 'chop' || isPinkOrRed
      ? '#475569'
      : isCyanOrBlue
        ? '#64748b'
        : '#94a3b8';

  const razorCore =
    rawCoreColor && rawCoreColor.toLowerCase() !== '#ffffff'
      ? rawCoreColor
      : '#fffbeb';

  return {
    obsidianBacking: '#020617',
    steelBody,
    visceralEdge,
    razorCore,
    sparkColor: isCyanOrBlue ? '#e0f2fe' : '#f59e0b',
    bloodSpatter: '#991b1b',
  };
}

/**
 * Draws a needle-tapered crescent blade polygon between `startAng` and `endAng`
 * with 0px thickness at both tips and a sharp offset bevel near the leading cutting head.
 */
function traceTaperedBladePolygon(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rOuter: number,
  maxThickness: number,
  startAng: number,
  endAng: number,
  leadBias: number = 0.74
): void {
  const steps = 12;
  g.beginPath();
  // Outer cutting edge from tail (t=0) to leading needle tip (t=1)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = startAng + (endAng - startAng) * t;
    const flare = Math.sin(Math.pow(t, 0.75) * Math.PI);
    const r = rOuter + flare * 0.8;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  // Inner spine returning from leading needle tip (t=1) to tail tip (t=0)
  for (let i = steps - 1; i >= 1; i--) {
    const t = i / steps;
    const ang = startAng + (endAng - startAng) * t;
    // Asymmetric violent belly profile: sharpest swell near leadBias, needle-thin at both ends
    const profile =
      t < leadBias
        ? Math.pow(t / leadBias, 1.35)
        : Math.pow((1 - t) / Math.max(0.05, 1 - leadBias), 0.7);
    const r = Math.max(2, rOuter - maxThickness * profile);
    g.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
  }
  g.closePath();
}

/**
 * Emits either bespoke Legendary weapon particles (snow flurries, grass blades, water droplets,
 * dripping blood, black-red flame tongues, Avalon golden motes) or tangential friction sparks along a blade arc.
 */
function drawViolentShearSparksAndSpatter(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rOuter: number,
  startAng: number,
  endAng: number,
  dirSign: number,
  progress: number,
  alpha: number,
  palette: ViolentTrailPalette
): void {
  const motif = palette.legendaryMotif;
  const sparkCount = motif ? 8 : 6;
  g.lineCap = 'butt';
  for (let i = 0; i < sparkCount; i++) {
    const frac = 0.15 + (i / Math.max(1, sparkCount - 1)) * 0.8;
    const ang =
      dirSign > 0
        ? startAng + (endAng - startAng) * frac
        : endAng - (endAng - startAng) * frac;
    const tangAng = ang + dirSign * (Math.PI * 0.44 + ((i % 3) - 1) * 0.14);
    const radialDrift =
      rOuter + (progress * (4.5 + (i % 3) * 3.2) + ((i % 2) * 2 - 1));
    const sx = cx + Math.cos(ang) * radialDrift;
    const sy = cy + Math.sin(ang) * radialDrift;

    if (motif === 'snow_flurries') {
      // Crystalline snow flurries & frost cross-flakes
      const flakeR = 1.2 + (i % 2) * 0.6;
      g.globalAlpha = alpha * 0.95;
      g.strokeStyle = i % 2 === 0 ? '#ffffff' : '#bae6fd';
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(sx - flakeR, sy);
      g.lineTo(sx + flakeR, sy);
      g.moveTo(sx, sy - flakeR);
      g.lineTo(sx, sy + flakeR);
      g.stroke();
      continue;
    }

    if (motif === 'grass_blades') {
      // Swept emerald grass blades whipping along the trail wake
      const bladeLen = 3.6 + (i % 3) * 1.4;
      const bladeAng = tangAng + (i % 2 === 0 ? 0.22 : -0.22);
      g.globalAlpha = alpha * 0.94;
      g.strokeStyle = i % 2 === 0 ? '#4ade80' : '#22c55e';
      g.lineWidth = 1.25;
      g.beginPath();
      g.moveTo(sx, sy);
      g.quadraticCurveTo(
        sx + Math.cos(bladeAng - 0.3) * bladeLen * 0.6,
        sy + Math.sin(bladeAng - 0.3) * bladeLen * 0.6,
        sx + Math.cos(bladeAng) * bladeLen,
        sy + Math.sin(bladeAng) * bladeLen
      );
      g.stroke();
      continue;
    }

    if (motif === 'water_stream') {
      // Flowing water stream & splashing droplets when 10,000 Cold Nights + Tender Hands are paired
      const dropX = sx + Math.cos(tangAng) * (2.5 + progress * 3);
      const dropY = sy + Math.sin(tangAng) * (2.5 + progress * 3);
      g.globalAlpha = alpha * 0.94;
      g.strokeStyle = i % 2 === 0 ? '#38bdf8' : '#0284c7';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(dropX, dropY);
      g.stroke();
      g.fillStyle = '#e0f2fe';
      g.beginPath();
      g.arc(dropX, dropY, 1.1, 0, Math.PI * 2);
      g.fill();
      continue;
    }

    if (motif === 'balmung_blood') {
      // Heavy crimson blood droplets & arterial splashes actively dripping from Balmung
      const dripY = sy + progress * (4 + (i % 3) * 2.2);
      g.globalAlpha = alpha * 0.96;
      g.strokeStyle = i % 2 === 0 ? '#dc2626' : '#991b1b';
      g.lineWidth = 1.35;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + Math.cos(tangAng) * 2.2, dripY);
      g.stroke();
      g.fillStyle = '#dc2626';
      g.beginPath();
      g.arc(sx + Math.cos(tangAng) * 2.2, dripY + 0.8, 1.25, 0, Math.PI * 2);
      g.fill();
      continue;
    }

    if (motif === 'black_red_flame') {
      // Black-red flame tongues with near-black core & crimson ember rim
      const flameLen = 4.2 + (i % 3) * 1.8;
      const ex = sx + Math.cos(tangAng) * flameLen;
      const ey = sy + Math.sin(tangAng) * flameLen - progress * 2.5;
      g.globalAlpha = alpha * 0.95;
      g.strokeStyle = '#dc2626';
      g.lineWidth = 2.1;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(ex, ey);
      g.stroke();
      g.strokeStyle = '#09090b';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(ex, ey);
      g.stroke();
      continue;
    }

    if (motif === 'avalon_gold' || motif === 'gorgon_green') {
      // Luminous Avalon golden motes or Gorgon emerald motes
      const moteColor = motif === 'avalon_gold' ? '#fef08a' : '#86efac';
      const rimColor = motif === 'avalon_gold' ? '#f59e0b' : '#22c55e';
      g.globalAlpha = alpha * 0.95;
      g.fillStyle = rimColor;
      g.fillRect(sx - 1.2, sy - 1.2, 2.4, 2.4);
      g.fillStyle = moteColor;
      g.fillRect(sx - 0.6, sy - 0.6, 1.2, 1.2);
      continue;
    }

    const streakLen = (3.5 + (i % 3) * 2.4) * (1 - progress * 0.45);
    const ex = sx + Math.cos(tangAng) * streakLen;
    const ey = sy + Math.sin(tangAng) * streakLen;

    // Alternating white-hot friction sparks and dark crimson spatter streaks
    const isBloodStreak = i % 2 === 1;
    g.globalAlpha = alpha * (isBloodStreak ? 0.88 : 0.96);
    g.strokeStyle = isBloodStreak ? palette.bloodSpatter : palette.sparkColor;
    g.lineWidth = isBloodStreak ? 1.15 : 0.85;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(ex, ey);
    g.stroke();

    if (!isBloodStreak) {
      g.fillStyle = palette.razorCore;
      g.fillRect(ex - 0.45, ey - 0.45, 0.9, 0.9);
    }
  }
}

/**
 * Renders lingering area-denial hazard zones (`CL-850 Tempest` storms, drifting Stormfront Lines,
 * Eye of the Tempest vortex, scorch craters) and delayed orbital strike telegraphs (`ARC-950 Starfall`)
 * using layered procedural canvas geometry across all VFX pipelines.
 */
export function drawHazardZonesAndOrbitalStrikes(
  g: CanvasRenderingContext2D,
  state: OrionState
): void {
  const nowSec = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;

  if (state.activeHazardZones && state.activeHazardZones.length > 0) {
    for (const hz of state.activeHazardZones) {
      if (!hz || !Number.isFinite(hz.x) || !Number.isFinite(hz.y) || !Number.isFinite(hz.radiusPx)) {
        continue;
      }
      const lifeRatio = Math.max(0, Math.min(1, hz.remainingSec / Math.max(0.05, hz.maxDurationSec)));
      const fadeIn = Math.min(1, (hz.maxDurationSec - hz.remainingSec) / 0.2);
      const fade = Math.min(fadeIn, Math.min(1, lifeRatio * 3.5));
      const r = hz.radiusPx;
      const hash = hz.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

      g.save();
      if (hz.kind === 'scorch_crater') {
        // Pulsing ash & ember scorch crater
        const pulse = 0.78 + 0.22 * Math.sin(nowSec * 9 + hash);
        g.globalAlpha = fade * 0.42;
        g.fillStyle = '#1c1917';
        g.beginPath();
        g.ellipse(hz.x, hz.y, r, r * 0.62, 0, 0, Math.PI * 2);
        g.fill();

        g.globalAlpha = fade * 0.65 * pulse;
        g.strokeStyle = hz.color || '#f97316';
        g.lineWidth = 1.6;
        g.beginPath();
        g.ellipse(hz.x, hz.y, r * 0.88, r * 0.54, 0, 0, Math.PI * 2);
        g.stroke();

        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = fade * 0.35 * pulse;
        g.fillStyle = '#fb923c';
        g.beginPath();
        g.ellipse(hz.x, hz.y, r * 0.45, r * 0.26, 0, 0, Math.PI * 2);
        g.fill();
      } else {
        // Tempest storm cloud, drifting Stormfront wall, plasma field, or Eye of the Tempest vortex
        const isWall = hz.kind === 'tempest_wall' || hz.kind === 'static_line';
        const isVortex = Boolean(hz.pullStrengthPx && hz.pullStrengthPx > 0);
        const primary = hz.color || '#818cf8';

        // Ground wet-ring aura
        g.globalAlpha = fade * (isWall ? 0.36 : 0.28);
        g.strokeStyle = primary;
        g.lineWidth = isVortex ? 1.8 : 1.1;
        g.beginPath();
        g.ellipse(hz.x, hz.y, r, r * 0.62, 0, 0, Math.PI * 2);
        g.stroke();

        // Soft ground ion mist fill
        g.globalAlpha = fade * 0.14;
        g.fillStyle = primary;
        g.beginPath();
        g.ellipse(hz.x, hz.y, r * 0.96, r * 0.58, 0, 0, Math.PI * 2);
        g.fill();

        // Swirling inward vortex arcs when pullStrengthPx > 0 (Eye of the Tempest)
        if (isVortex) {
          g.globalAlpha = fade * 0.62;
          g.strokeStyle = '#c7d2fe';
          g.lineWidth = 1.0;
          const arcCount = 4;
          for (let a = 0; a < arcCount; a++) {
            const baseAng = nowSec * 3.8 + (a * Math.PI * 2) / arcCount + (hash % 7);
            const spiralR = r * (0.42 + 0.45 * ((nowSec * 1.4 + a * 0.25) % 1));
            g.beginPath();
            g.ellipse(hz.x, hz.y, spiralR, spiralR * 0.6, 0, baseAng, baseAng + 0.95);
            g.stroke();
          }
        }

        // Layered drifting storm cloud canopy elevated slightly above ground
        const cloudY = hz.y - (isWall ? 16 : 22);
        const puffCount = isWall ? 3 : 4;
        for (let p = 0; p < puffCount; p++) {
          const ang = nowSec * (1.2 + (p % 2) * 0.4) + p * ((Math.PI * 2) / puffCount) + hash;
          const dist = r * (isWall ? 0.3 : 0.28 + (p % 2) * 0.12);
          const px = hz.x + Math.cos(ang) * dist;
          const py = cloudY + Math.sin(ang) * dist * 0.35;
          const puffR = r * (0.36 + (p % 2) * 0.08);

          g.globalAlpha = fade * 0.34;
          g.fillStyle = '#1e1b4b';
          g.beginPath();
          g.ellipse(px, py + 2, puffR, puffR * 0.52, 0, 0, Math.PI * 2);
          g.fill();

          g.globalAlpha = fade * 0.28;
          g.fillStyle = primary;
          g.beginPath();
          g.ellipse(px, py - 1, puffR * 0.82, puffR * 0.42, 0, 0, Math.PI * 2);
          g.fill();
        }

        // Flickering vertical static bolts from canopy to ground
        const boltSlots = isVortex ? 3 : 2;
        g.globalCompositeOperation = 'lighter';
        for (let b = 0; b < boltSlots; b++) {
          const flashWave = Math.sin(nowSec * (26 + b * 11) + hash + b * 2.1);
          if (flashWave < 0.2) continue;
          const bx = hz.x + Math.sin(nowSec * 7.3 + b * 3.7 + hash) * r * 0.58;
          const byTop = cloudY + 2;
          const byBot = hz.y + Math.cos(nowSec * 5.9 + b * 2.3) * r * 0.28;
          const midY = (byTop + byBot) * 0.5;
          const jag = Math.sin(nowSec * 41 + b * 5.1) * 5;

          g.globalAlpha = fade * Math.min(0.95, (flashWave - 0.15) * 1.15);
          g.strokeStyle = primary;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(bx, byTop);
          g.lineTo(bx + jag, midY);
          g.lineTo(bx - jag * 0.5, byBot);
          g.stroke();

          g.strokeStyle = '#ffffff';
          g.lineWidth = 0.7;
          g.beginPath();
          g.moveTo(bx, byTop);
          g.lineTo(bx + jag, midY);
          g.lineTo(bx - jag * 0.5, byBot);
          g.stroke();
        }
      }
      g.restore();
    }
  }

  if (state.delayedOrbitalStrikes && state.delayedOrbitalStrikes.length > 0) {
    for (const orb of state.delayedOrbitalStrikes) {
      if (!orb || !Number.isFinite(orb.x) || !Number.isFinite(orb.y) || !Number.isFinite(orb.radiusPx)) {
        continue;
      }
      const progress = Math.max(
        0,
        Math.min(1, 1 - orb.delayRemainingSec / Math.max(0.05, orb.maxDelaySec))
      );
      const r = orb.radiusPx;
      const col = orb.color || '#fde047';

      g.save();
      // Outer painted target ring
      g.globalAlpha = 0.48 + progress * 0.4;
      g.strokeStyle = col;
      g.lineWidth = 1.3;
      g.beginPath();
      g.ellipse(orb.x, orb.y, r, r * 0.62, 0, 0, Math.PI * 2);
      g.stroke();

      // Shrinking lock-on ring (fills from outer edge -> center)
      const innerFrac = Math.max(0.08, 1 - progress);
      g.globalAlpha = 0.3 + progress * 0.55;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 1.0;
      g.beginPath();
      g.ellipse(orb.x, orb.y, r * innerFrac, r * 0.62 * innerFrac, 0, 0, Math.PI * 2);
      g.stroke();

      // Subtle rising interior fill as impact approaches
      g.globalAlpha = 0.08 + progress * 0.24;
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(orb.x, orb.y, r * (0.25 + progress * 0.72), r * 0.62 * (0.25 + progress * 0.72), 0, 0, Math.PI * 2);
      g.fill();

      // Tactical crosshair ticks
      g.globalAlpha = 0.68;
      g.strokeStyle = col;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(orb.x - r * 1.15, orb.y);
      g.lineTo(orb.x - r * 0.65, orb.y);
      g.moveTo(orb.x + r * 0.65, orb.y);
      g.lineTo(orb.x + r * 1.15, orb.y);
      g.moveTo(orb.x, orb.y - r * 0.72);
      g.lineTo(orb.x, orb.y - r * 0.4);
      g.moveTo(orb.x, orb.y + r * 0.4);
      g.lineTo(orb.x, orb.y + r * 0.72);
      g.stroke();

      // Piercing vertical descending sky-bolide column on the final 0.18s
      if (orb.delayRemainingSec <= 0.18) {
        const dropFrac = Math.max(0, Math.min(1, 1 - orb.delayRemainingSec / 0.18));
        const colH = 190;
        const headY = orb.y - colH * (1 - dropFrac);
        const colW = Math.max(2.5, r * 0.22 * (0.65 + dropFrac * 0.55));

        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.35 + dropFrac * 0.45;
        g.fillStyle = col;
        g.fillRect(orb.x - colW, headY - 40, colW * 2, orb.y - headY + 40);

        g.globalAlpha = 0.92;
        g.fillStyle = '#ffffff';
        g.fillRect(orb.x - colW * 0.38, headY - 24, colW * 0.76, orb.y - headY + 24);

        // Bright descending bolide head
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.ellipse(orb.x, headY, colW * 1.15, colW * 0.75, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
  }
}

/**
 * Executes `drawEnhancedProjectilesAndBladeTrails` (draw enhanced projectiles and blade trails) in `effectsRenderer.ts`. Mutates `state: OrionState`.
 */
export function drawEnhancedProjectilesAndBladeTrails(
  g: CanvasRenderingContext2D,
  state: OrionState
): void {
  drawHazardZonesAndOrbitalStrikes(g, state);
  const gfx = getOrionGraphicsSettings();
  if (gfx.vfxProfile === 'tactical') {
    drawTacticalProjectilesAndTrails(g, state, gfx.bladeTrails);
    return;
  }
  if (gfx.vfxProfile === 'retro_modern') {
    drawRetroModernProjectilesAndTrails(g, state, gfx.bladeTrails);
    return;
  }
  if (gfx.bladeTrails && state.bladeTrails && state.bladeTrails.length > 0) {
    g.save();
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
      const progress = 1 - Math.max(0, trail.life / Math.max(0.01, trail.maxLife));
      // Snappy non-linear high-velocity decay: explosive initial frame that rapidly narrows into a razor cut
      const snapAlpha = Math.pow(Math.max(0, 1 - progress), 1.85);
      const flashFrame = progress < 0.24 ? 1 - progress / 0.24 : 0;
      if (snapAlpha <= 0.01) continue;

      const cy = trail.y - trail.z * Z_SCALE - 6;
      const style = trail.style || 'slash';
      const bonusPal = getBonusSourcePalette(trail.bonusSource);
      const palette = resolveViolentTrailPalette(
        bonusPal ? bonusPal.primary : trail.color,
        bonusPal ? bonusPal.core : trail.coreColor,
        style
      );
      const cos = Math.cos(trail.angle);
      const sin = Math.sin(trail.angle);
      const px = -sin;
      const py = cos;

      g.save();
      if (bonusPal) {
        g.globalAlpha *= bonusPal.alphaMult;
        if (trail.bonusSource === 'echo' || trail.bonusSource === 'decoy') {
          g.setLineDash([3, 2]);
        }
      }
      g.lineCap = 'butt';
      g.lineJoin = 'miter';

      if (style === 'thrust') {
        const maxReach = trail.length || trail.radius || 38;
        const reach = maxReach * (0.76 + 0.24 * Math.min(1, progress * 3.2));
        const halfW = Math.max(1.2, (trail.width || 8) * 0.34 * Math.pow(1 - progress, 1.4));
        const startDist = 4 + progress * 7;
        const sx = trail.x + cos * startDist;
        const sy = cy + sin * startDist;
        const tipX = trail.x + cos * reach;
        const tipY = cy + sin * reach;
        const shoulderDist = startDist + (reach - startDist) * 0.28;
        const shX = trail.x + cos * shoulderDist;
        const shY = cy + sin * shoulderDist;

        // 1. Dark obsidian & arterial shadow wake
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = snapAlpha * 0.85;
        g.fillStyle = palette.obsidianBacking;
        g.beginPath();
        g.moveTo(sx - cos * 1.5, sy - sin * 1.5);
        g.lineTo(shX + px * (halfW + 1.1), shY + py * (halfW + 1.1));
        g.lineTo(tipX + cos * 3.5, tipY + sin * 3.5);
        g.lineTo(shX - px * (halfW + 1.1), shY - py * (halfW + 1.1));
        g.closePath();
        g.fill();

        // 2. Cold steel / visceral tapered stiletto spike body
        g.globalAlpha = snapAlpha * 0.92;
        g.fillStyle = palette.steelBody;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(shX + px * halfW, shY + py * halfW);
        g.lineTo(tipX + cos * 2.5, tipY + sin * 2.5);
        g.lineTo(shX - px * halfW, shY - py * halfW);
        g.closePath();
        g.fill();

        // 3. Sharp V-shaped Mach air-shear barbs (replaces cartoony round ellipse ring)
        for (const chevronFrac of [0.42, 0.68]) {
          const cd = startDist + (reach - startDist) * chevronFrac;
          const cx0 = trail.x + cos * cd;
          const cy0 = cy + sin * cd;
          const wingW = halfW * (chevronFrac === 0.42 ? 1.85 : 1.35);
          const sweepBack = 5.5;
          g.globalAlpha = snapAlpha * 0.78;
          g.strokeStyle = chevronFrac === 0.42 ? palette.visceralEdge : palette.bloodSpatter;
          g.lineWidth = 0.95;
          g.beginPath();
          g.moveTo(cx0 - cos * sweepBack + px * wingW, cy0 - sin * sweepBack + py * wingW);
          g.lineTo(cx0 + cos * 1.8, cy0 + sin * 1.8);
          g.lineTo(cx0 - cos * sweepBack - px * wingW, cy0 - sin * sweepBack - py * wingW);
          g.stroke();
        }

        // 4. Razor-thin white-hot central penetrator needle + blood/spark puncture spray
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = Math.min(1, snapAlpha * 1.1);
        g.strokeStyle = palette.razorCore;
        g.lineWidth = 1.15 * (1 - progress * 0.45);
        g.beginPath();
        g.moveTo(sx + cos * 2, sy + sin * 2);
        g.lineTo(tipX + cos * 4, tipY + sin * 4);
        g.stroke();

        // Puncture shrapnel & arterial exit streaks at tip
        g.globalCompositeOperation = 'source-over';
        for (let s = -2; s <= 2; s++) {
          const spAng = trail.angle + s * 0.14;
          const spLen = (s === 0 ? 7.5 : 4.8) * (0.5 + progress * 0.6);
          const r0 = reach - 2 + progress * 3;
          const x0 = trail.x + Math.cos(spAng) * r0;
          const y0 = cy + Math.sin(spAng) * r0;
          g.globalAlpha = snapAlpha * 0.9;
          g.strokeStyle = Math.abs(s) === 1 ? palette.bloodSpatter : palette.sparkColor;
          g.lineWidth = s === 0 ? 1.1 : 0.8;
          g.beginPath();
          g.moveTo(x0, y0);
          g.lineTo(x0 + Math.cos(spAng) * spLen, y0 + Math.sin(spAng) * spLen);
          g.stroke();
        }
      } else if (style === 'slam' || style === 'shockwave') {
        const isDirectSlam = style === 'slam';
        const offset = isDirectSlam ? (trail.length ?? 15) : 0;
        const maxR = (trail.width || trail.radius || (isDirectSlam ? 20 : 32));
        const impactR = maxR * (0.42 + Math.pow(progress, 0.55) * 0.62);
        const ix = trail.x + cos * offset;
        const iy = trail.y + sin * offset - trail.z * Z_SCALE + (isDirectSlam ? 0 : 1);

        // Downward kinetic guillotine streak for overhead slams
        if (isDirectSlam && offset > 0 && progress < 0.65) {
          const strikeAlpha = snapAlpha * (1 - progress / 0.65);
          const topX = trail.x + cos * 4;
          const topY = cy - 9 * (1 - progress);
          g.globalCompositeOperation = 'source-over';
          g.globalAlpha = strikeAlpha * 0.9;
          g.fillStyle = palette.obsidianBacking;
          g.beginPath();
          g.moveTo(topX - px * 0.6, topY);
          g.lineTo(ix + px * 2.4, iy - 1);
          g.lineTo(ix - px * 2.4, iy - 1);
          g.closePath();
          g.fill();

          g.strokeStyle = palette.razorCore;
          g.lineWidth = 1.25;
          g.beginPath();
          g.moveTo(topX, topY);
          g.lineTo(ix, iy);
          g.stroke();
        }

        // Jagged 12-vertex fractured ground perimeter (replaces smooth cartoon ellipses)
        const shardVerts = 12;
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = snapAlpha * 0.82;
        g.strokeStyle = palette.obsidianBacking;
        g.lineWidth = 2.0 * (1 - progress * 0.4);
        g.beginPath();
        for (let v = 0; v <= shardVerts; v++) {
          const idx = v % shardVerts;
          const va = trail.angle + (idx * Math.PI * 2) / shardVerts;
          const jag = idx % 2 === 0 ? 1.08 : idx % 3 === 0 ? 0.78 : 0.92;
          const vx = ix + Math.cos(va) * impactR * jag;
          const vy = iy + 2 + Math.sin(va) * impactR * 0.62 * jag;
          if (v === 0) g.moveTo(vx, vy);
          else g.lineTo(vx, vy);
        }
        g.stroke();

        g.globalAlpha = snapAlpha * 0.92;
        g.strokeStyle = palette.visceralEdge;
        g.lineWidth = 1.1 * (1 - progress * 0.35);
        g.stroke();

        // Radial ground fault cracks & upward shrapnel spikes
        const spikeCount = isDirectSlam ? 9 : 11;
        for (let k = 0; k < spikeCount; k++) {
          const spkAng = trail.angle + (k * Math.PI * 2) / spikeCount + (k % 2 === 0 ? 0.11 : -0.09);
          const r0 = impactR * (0.18 + (k % 3) * 0.08);
          const r1 = impactR * (0.95 + (k % 2) * 0.28);
          const x0 = ix + Math.cos(spkAng) * r0;
          const y0 = iy + 2 + Math.sin(spkAng) * r0 * 0.62;
          const x1 = ix + Math.cos(spkAng) * r1;
          const y1 = iy + 2 + Math.sin(spkAng) * r1 * 0.62 - (k % 2 === 0 ? 2.2 * (1 - progress) : 0);

          g.globalAlpha = snapAlpha * 0.9;
          g.strokeStyle = k % 3 === 0 ? palette.razorCore : k % 2 === 0 ? palette.sparkColor : palette.steelBody;
          g.lineWidth = k % 3 === 0 ? 1.15 : 0.85;
          g.beginPath();
          g.moveTo(x0, y0);
          g.lineTo(x1, y1);
          g.stroke();
        }
      } else if (style === 'bash') {
        const pushDist = (trail.radius || 22) * (0.55 + Math.pow(progress, 0.5) * 0.45);
        const span = trail.arcSpan || Math.PI * 0.62;
        const startAng = trail.angle - span * 0.5;
        const endAng = trail.angle + span * 0.5;
        const midAng = trail.angle;

        // Heavy angular battering-ram chevron wedge (replaces 6.5px round arc)
        const pLeftX = trail.x + Math.cos(startAng) * (pushDist - 2);
        const pLeftY = cy + Math.sin(startAng) * (pushDist - 2);
        const pApexX = trail.x + Math.cos(midAng) * (pushDist + 3.5);
        const pApexY = cy + Math.sin(midAng) * (pushDist + 3.5);
        const pRightX = trail.x + Math.cos(endAng) * (pushDist - 2);
        const pRightY = cy + Math.sin(endAng) * (pushDist - 2);

        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = snapAlpha * 0.88;
        g.strokeStyle = palette.obsidianBacking;
        g.lineWidth = 3.2 * (1 - progress * 0.4);
        g.beginPath();
        g.moveTo(pLeftX, pLeftY);
        g.lineTo(pApexX, pApexY);
        g.lineTo(pRightX, pRightY);
        g.stroke();

        g.globalAlpha = snapAlpha * 0.94;
        g.strokeStyle = palette.steelBody;
        g.lineWidth = 1.8 * (1 - progress * 0.4);
        g.stroke();

        g.strokeStyle = palette.razorCore;
        g.lineWidth = 0.95;
        g.beginPath();
        g.moveTo(pLeftX + cos * 1.2, pLeftY + sin * 1.2);
        g.lineTo(pApexX + cos * 1.4, pApexY + sin * 1.4);
        g.lineTo(pRightX + cos * 1.2, pRightY + sin * 1.2);
        g.stroke();

        // Concussive shrapnel spikes shooting forward off the shield/ram face
        for (const frac of [-0.42, -0.2, 0, 0.2, 0.42]) {
          const a = trail.angle + span * frac;
          const r0 = pushDist - 3;
          const r1 = pushDist + (frac === 0 ? 7.5 : 5.0) * (0.5 + progress * 0.5);
          g.globalAlpha = snapAlpha * 0.88;
          g.strokeStyle = frac === 0 ? palette.razorCore : palette.sparkColor;
          g.lineWidth = frac === 0 ? 1.2 : 0.85;
          g.beginPath();
          g.moveTo(trail.x + Math.cos(a) * r0, cy + Math.sin(a) * r0);
          g.lineTo(trail.x + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          g.stroke();
        }
      } else if (style === 'whirlwind') {
        const r = (trail.radius || 28) * (0.86 + progress * 0.16);
        const rot = trail.angle + progress * Math.PI * 2.4;

        // 3 overlapping razor-tapered scythe blades with internal shear chords
        for (let b = 0; b < 3; b++) {
          const a0 = rot + (b * Math.PI * 2) / 3;
          const a1 = a0 + Math.PI * 0.72;
          const bladeR = r + (b - 1) * 1.4;
          const maxThick = 4.2 * (1 - progress * 0.5);

          g.globalCompositeOperation = 'source-over';
          g.globalAlpha = snapAlpha * 0.82;
          g.fillStyle = palette.obsidianBacking;
          traceTaperedBladePolygon(g, trail.x, cy, bladeR + 0.6, maxThick + 1.2, a0, a1, 0.78);
          g.fill();

          g.globalAlpha = snapAlpha * 0.88;
          g.fillStyle = b % 2 === 0 ? palette.steelBody : palette.visceralEdge;
          traceTaperedBladePolygon(g, trail.x, cy, bladeR, maxThick, a0, a1, 0.78);
          g.fill();

          // Razor outer edge
          g.globalAlpha = snapAlpha * 0.96;
          g.strokeStyle = palette.razorCore;
          g.lineWidth = 0.95;
          g.beginPath();
          g.arc(trail.x, cy, bladeR, a0 + 0.12, a1);
          g.stroke();

          // Straight chordal shear line slicing across the arc
          const chordStart = a0 + 0.18;
          const chordEnd = a1 - 0.06;
          g.globalAlpha = snapAlpha * 0.76;
          g.strokeStyle = b === 1 ? palette.bloodSpatter : palette.sparkColor;
          g.lineWidth = 0.75;
          g.beginPath();
          g.moveTo(trail.x + Math.cos(chordStart) * (bladeR - 1), cy + Math.sin(chordStart) * (bladeR - 1));
          g.lineTo(trail.x + Math.cos(chordEnd) * (bladeR - 0.5), cy + Math.sin(chordEnd) * (bladeR - 0.5));
          g.stroke();
        }
      } else if (style === 'claw_bite') {
        const reach = (trail.length || trail.radius || 23) * (0.68 + progress * 0.34);
        const spread = (trail.width || 13) * 0.52;
        // 3 vicious needle-tapered talon gouges with crimson blood-spatter splinters
        for (const side of [-1, 0, 1]) {
          const sx = trail.x + px * side * spread * 0.88 + cos * (side === 0 ? 2 : 0);
          const sy = cy + py * side * spread * 0.88 + sin * (side === 0 ? 2 : 0);
          const midX = trail.x + cos * (reach * 0.56) + px * side * spread * 0.42;
          const midY = cy + sin * (reach * 0.56) + py * side * spread * 0.42;
          const ex = trail.x + cos * (reach + (side === 0 ? 2.5 : 0)) + px * side * 1.1;
          const ey = cy + sin * (reach + (side === 0 ? 2.5 : 0)) + py * side * 1.1;
          const clawBelly = (side === 0 ? 1.8 : 1.45) * (1 - progress * 0.45);

          g.globalCompositeOperation = 'source-over';
          g.globalAlpha = snapAlpha * 0.88;
          g.fillStyle = palette.obsidianBacking;
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo(midX + px * (clawBelly + 0.8), midY + py * (clawBelly + 0.8), ex, ey);
          g.quadraticCurveTo(midX - px * (clawBelly + 0.8), midY - py * (clawBelly + 0.8), sx, sy);
          g.closePath();
          g.fill();

          g.globalAlpha = snapAlpha * 0.94;
          g.fillStyle = side === 0 ? palette.bloodSpatter : palette.visceralEdge;
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo(midX + px * clawBelly, midY + py * clawBelly, ex, ey);
          g.quadraticCurveTo(midX - px * clawBelly * 0.4, midY - py * clawBelly * 0.4, sx, sy);
          g.closePath();
          g.fill();

          g.strokeStyle = palette.razorCore;
          g.lineWidth = 0.85;
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo(midX + px * clawBelly * 0.5, midY + py * clawBelly * 0.5, ex, ey);
          g.stroke();
        }
      } else if (style === 'volley') {
        const r = (trail.radius || 15) * (0.65 + progress * 0.4);
        const span = trail.arcSpan || Math.PI * 0.42;
        const a0 = trail.angle - span * 0.5;
        const a1 = trail.angle + span * 0.5;

        // Sharp angular muzzle/bowstring snap chevron + 3 high-velocity supersonic spike needles
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = snapAlpha * 0.84;
        g.strokeStyle = palette.obsidianBacking;
        g.lineWidth = 2.0;
        g.beginPath();
        g.moveTo(trail.x + Math.cos(a0) * (r - 2), cy + Math.sin(a0) * (r - 2));
        g.lineTo(trail.x + cos * (r + 1.5), cy + sin * (r + 1.5));
        g.lineTo(trail.x + Math.cos(a1) * (r - 2), cy + Math.sin(a1) * (r - 2));
        g.stroke();

        g.strokeStyle = palette.steelBody;
        g.lineWidth = 1.0;
        g.stroke();

        for (const s of [-0.28, 0, 0.28]) {
          const sa = trail.angle + span * s;
          const len = (s === 0 ? r + 7 : r + 4) * (1 - progress * 0.2);
          g.globalAlpha = snapAlpha * 0.94;
          g.strokeStyle = s === 0 ? palette.razorCore : palette.sparkColor;
          g.lineWidth = s === 0 ? 1.15 : 0.8;
          g.beginPath();
          g.moveTo(trail.x + Math.cos(sa) * 4, cy + Math.sin(sa) * 4);
          g.lineTo(trail.x + Math.cos(sa) * len, cy + Math.sin(sa) * len);
          g.stroke();
        }
      } else {
        // 'slash' and 'chop': Razor-sharp needle-tapered steel cutting arc + jagged internal shear chords + flying sparks/blood
        const isChop = style === 'chop';
        const dirSign = trail.flipDir ? -1 : 1;
        const span = trail.arcSpan || (isChop ? Math.PI * 0.62 : Math.PI * 0.72);
        const rawStart = trail.angle - span * 0.5;
        const rawEnd = trail.angle + span * 0.5;
        // Fast tail retraction so the slash whips across and thins into a lethal razor edge
        const tailRetract = Math.pow(progress, 0.85) * span * 0.36;
        const startAngle = dirSign > 0 ? rawStart + tailRetract : rawStart;
        const endAngle = dirSign > 0 ? rawEnd : rawEnd - tailRetract;
        const rOuter = (trail.radius || 22) + progress * 1.8;
        const baseThick = isChop ? Math.min(7.5, (trail.width || 11) * 0.58) : Math.min(5.2, (trail.width || 8) * 0.52);
        const maxThick = Math.max(0.8, baseThick * Math.pow(1 - progress, 1.35));
        const leadBias = dirSign > 0 ? 0.78 : 0.22;

        // 1. Dark obsidian & arterial shadow cut backing
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = snapAlpha * 0.86;
        g.fillStyle = palette.obsidianBacking;
        traceTaperedBladePolygon(
          g,
          trail.x,
          cy,
          rOuter + 0.8,
          maxThick + 1.5,
          startAngle,
          endAngle,
          leadBias
        );
        g.fill();

        // 2. Cold steel / visceral crimson blade wake
        g.globalAlpha = snapAlpha * 0.9;
        g.fillStyle = isChop ? palette.visceralEdge : palette.steelBody;
        traceTaperedBladePolygon(
          g,
          trail.x,
          cy,
          rOuter,
          maxThick,
          startAngle,
          endAngle,
          leadBias
        );
        g.fill();

        // 3. Secondary crimson/visceral inner bevel line
        g.globalAlpha = snapAlpha * 0.85;
        g.strokeStyle = isChop ? palette.bloodSpatter : palette.visceralEdge;
        g.lineWidth = Math.max(0.7, maxThick * 0.34);
        g.beginPath();
        g.arc(trail.x, cy, rOuter - maxThick * 0.35, startAngle + 0.08, endAngle - 0.08);
        g.stroke();

        // 4. Jagged straight chordal air-shear fractures slicing across the arc
        for (let cIdx = 0; cIdx < 2; cIdx++) {
          const cA0 = startAngle + (endAngle - startAngle) * (cIdx === 0 ? 0.14 : 0.38);
          const cA1 = startAngle + (endAngle - startAngle) * (cIdx === 0 ? 0.82 : 0.98);
          const cR = rOuter - (cIdx === 0 ? 1.2 : 0.4);
          g.globalAlpha = snapAlpha * 0.82;
          g.strokeStyle = cIdx === 0 ? palette.bloodSpatter : palette.sparkColor;
          g.lineWidth = 0.75;
          g.beginPath();
          g.moveTo(trail.x + Math.cos(cA0) * cR, cy + Math.sin(cA0) * cR);
          g.lineTo(trail.x + Math.cos(cA1) * cR, cy + Math.sin(cA1) * cR);
          g.stroke();
        }

        // 5. Razor-thin white-hot leading steel cutting edge
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = Math.min(1, snapAlpha * 1.05);
        g.strokeStyle = palette.razorCore;
        g.lineWidth = Math.max(0.75, 1.35 * (1 - progress * 0.45));
        g.beginPath();
        g.arc(trail.x, cy, rOuter + 0.2, startAngle + 0.04, endAngle - 0.04);
        g.stroke();

        // 6. Violent leading-tip cross-slit flash on initial impact frames
        const headAng = dirSign > 0 ? endAngle : startAngle;
        const tipX = trail.x + Math.cos(headAng) * rOuter;
        const tipY = cy + Math.sin(headAng) * rOuter;
        if (flashFrame > 0 || isChop) {
          const barbLen = (isChop ? 5.5 : 4.2) * (0.45 + flashFrame * 0.55);
          const barbAng1 = headAng - dirSign * 0.38;
          const barbAng2 = headAng + dirSign * 1.15;
          g.globalAlpha = Math.max(snapAlpha * 0.85, flashFrame);
          g.strokeStyle = palette.razorCore;
          g.lineWidth = 1.0;
          g.beginPath();
          g.moveTo(tipX - Math.cos(barbAng1) * barbLen, tipY - Math.sin(barbAng1) * barbLen);
          g.lineTo(tipX + Math.cos(barbAng1) * (barbLen * 0.55), tipY + Math.sin(barbAng1) * (barbLen * 0.55));
          g.moveTo(tipX - Math.cos(barbAng2) * (barbLen * 0.65), tipY - Math.sin(barbAng2) * (barbLen * 0.65));
          g.lineTo(tipX + Math.cos(barbAng2) * (barbLen * 0.65), tipY + Math.sin(barbAng2) * (barbLen * 0.65));
          g.stroke();
        }

        if (isChop && progress < 0.62) {
          const dropFade = 1 - progress / 0.62;
          g.globalCompositeOperation = 'source-over';
          g.globalAlpha = snapAlpha * dropFade * 0.92;
          g.strokeStyle = palette.obsidianBacking;
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(tipX - dirSign * 4, tipY - 12 * (1 - progress * 0.35));
          g.lineTo(tipX, tipY + 3.5);
          g.stroke();

          g.strokeStyle = palette.razorCore;
          g.lineWidth = 1.05;
          g.beginPath();
          g.moveTo(tipX - dirSign * 4, tipY - 12 * (1 - progress * 0.35));
          g.lineTo(tipX, tipY + 3.5);
          g.stroke();

          // Ground bite spark V at chop endpoint
          g.strokeStyle = palette.sparkColor;
          g.lineWidth = 0.95;
          g.beginPath();
          g.moveTo(tipX - 4.2, tipY + 1.2);
          g.lineTo(tipX, tipY + 4.0);
          g.lineTo(tipX + 4.2, tipY + 1.2);
          g.stroke();
        }

        // 7. Flying tangential friction sparks and crimson blood spatter streaks
        g.globalCompositeOperation = 'source-over';
        drawViolentShearSparksAndSpatter(
          g,
          trail.x,
          cy,
          rOuter,
          startAngle,
          endAngle,
          dirSign,
          progress,
          snapAlpha,
          palette
        );
      }

      g.restore();
    }
    g.restore();
  }

  g.save();
  g.lineCap = 'butt';
  g.lineJoin = 'miter';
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
    if (p.isTetheredBlade) {
      drawThinCurvedTurbineChain(g, p, state, 'classic', Z_SCALE);
    }
    const bonusPal = getBonusSourcePalette(p.bonusSource);
    if (
      bonusPal &&
      p.linkOriginX !== undefined &&
      p.linkOriginY !== undefined &&
      p.initialLife &&
      p.life / p.initialLife > 0.55
    ) {
      const tetherAlpha = Math.max(0, Math.min(0.45, ((p.life / p.initialLife) - 0.55) / 0.45 * 0.45));
      g.save();
      g.strokeStyle = bonusPal.glow;
      g.lineWidth = p.bonusSource === 'twin_link' ? 1.1 : 0.85;
      g.globalAlpha = tetherAlpha;
      if (p.bonusSource === 'echo' || p.bonusSource === 'decoy') {
        g.setLineDash([2, 3]);
      }
      g.beginPath();
      g.moveTo(p.linkOriginX, p.linkOriginY - p.z * Z_SCALE);
      g.lineTo(p.x, py);
      g.stroke();
      g.restore();
    }
    const palette = resolveViolentTrailPalette(
      bonusPal ? bonusPal.primary : p.color,
      bonusPal ? bonusPal.core : '#fffbeb',
      shape
    );

    // Ground shadow for airborne lobbed mortars, bolides, rockets, or thrown spears
    if (p.z > 8) {
      g.save();
      g.fillStyle = 'rgba(2, 6, 23, 0.52)';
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

    // 1. BEAM WEAPONS: Razor-focused high-energy cutting laser with jagged thermal fracture sparks
    if (shape === 'beam') {
      const beamLen = p.beamLengthPx || 34;
      const tailX = p.x - nx * beamLen;
      const tailY = py - ny * beamLen;

      g.save();
      // Dark obsidian contrast sheath
      g.strokeStyle = '#020617';
      g.globalAlpha = 0.78;
      g.lineWidth = Math.max(2.6, p.radius * 1.45);
      g.beginPath();
      g.moveTo(p.x + nx * 2.5, py + ny * 2.5);
      g.lineTo(tailX, tailY);
      g.stroke();

      // Primary beam edge
      g.strokeStyle = palette.visceralEdge;
      g.globalAlpha = 0.92;
      g.lineWidth = Math.max(1.7, p.radius * 0.92);
      g.beginPath();
      g.moveTo(p.x + nx * 2.5, py + ny * 2.5);
      g.lineTo(tailX + nx * 2, tailY + ny * 2);
      g.stroke();

      // White-hot needle core ray
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = '#fffbeb';
      g.globalAlpha = 0.98;
      g.lineWidth = Math.max(0.85, p.radius * 0.38);
      g.beginPath();
      g.moveTo(p.x + nx * 3, py + ny * 3);
      g.lineTo(tailX + nx * 4, tailY + ny * 4);
      g.stroke();

      // Sharp X-slit thermal burn flare at tip
      g.strokeStyle = '#fffbeb';
      g.lineWidth = 0.85;
      g.beginPath();
      g.moveTo(p.x - px * 3.8 - nx * 1.2, py - perpY * 3.8 - ny * 1.2);
      g.lineTo(p.x + px * 3.8 + nx * 1.2, py + perpY * 3.8 + ny * 1.2);
      g.moveTo(p.x - px * 2.4 + nx * 2.2, py - perpY * 2.4 + ny * 2.2);
      g.lineTo(p.x + px * 2.4 - nx * 2.2, py + perpY * 2.4 - ny * 2.2);
      g.stroke();
      g.restore();
      continue;
    }

    // 2. ARC WEAPONS: Violent jagged high-voltage discharge with sharp mitered fractures
    if (shape === 'arc') {
      const arcLen = 18;
      const segs = 6;
      const phase = p.life * 76;

      g.save();
      const pts: Array<{ x: number; y: number }> = [{ x: p.x + nx * 2.5, y: py + ny * 2.5 }];
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const baseX = p.x - nx * (arcLen * t);
        const baseY = py - ny * (arcLen * t);
        const jitter = Math.sin(phase + s * 2.75) * (s % 2 === 0 ? 4.2 : -4.2);
        pts.push({
          x: baseX + px * jitter,
          y: baseY + perpY * jitter,
        });
      }
      pts.push({ x: p.x - nx * arcLen, y: py - ny * arcLen });

      // Dark obsidian backing
      g.strokeStyle = '#020617';
      g.globalAlpha = 0.82;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let s = 1; s < pts.length; s++) g.lineTo(pts[s].x, pts[s].y);
      g.stroke();

      // Secondary branching fork spurs
      const forkOrigin = pts[1];
      const forkSign = Math.sin(phase) >= 0 ? 1 : -1;
      g.strokeStyle = p.color;
      g.globalAlpha = 0.9;
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(forkOrigin.x, forkOrigin.y);
      g.lineTo(
        forkOrigin.x - nx * 4.5 + px * forkSign * 5.6,
        forkOrigin.y - ny * 4.5 + perpY * forkSign * 5.6
      );
      g.moveTo(pts[3].x, pts[3].y);
      g.lineTo(
        pts[3].x - nx * 3.8 - px * forkSign * 4.8,
        pts[3].y - ny * 3.8 - perpY * forkSign * 4.8
      );
      g.stroke();

      // Razor white-hot voltage core
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = '#fffbeb';
      g.globalAlpha = 0.98;
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let s = 1; s < pts.length; s++) g.lineTo(pts[s].x, pts[s].y);
      g.stroke();
      g.restore();
      continue;
    }

    // 3. WAVE WEAPONS: Tapered flying razor shock-blade crescent (replaces thick 5.4px round arc)
    if (shape === 'wave' || shape === 'cord_whip') {
      const initLife = p.initialLife || 1.0;
      const travelRatio = Math.max(0, Math.min(1, 1 - p.life / initLife));
      const growth = 0.88 + 0.28 * travelRatio;
      const crestRadius = Math.max(6.2, p.radius * 1.45 * growth);
      const arcHalf = shape === 'cord_whip' ? Math.PI * 0.36 : Math.PI * 0.44;
      const centerBackX = p.x - nx * (crestRadius * 0.55);
      const centerBackY = py - ny * (crestRadius * 0.55);
      const startAng = angle - arcHalf;
      const endAng = angle + arcHalf;

      g.save();
      // Dark obsidian shadow cut
      g.globalAlpha = 0.86;
      g.fillStyle = '#020617';
      traceTaperedBladePolygon(g, centerBackX, centerBackY, crestRadius + 0.7, 3.8, startAng, endAng, 0.5);
      g.fill();

      // Cold steel / visceral blade body
      g.globalAlpha = 0.92;
      g.fillStyle = palette.visceralEdge;
      traceTaperedBladePolygon(g, centerBackX, centerBackY, crestRadius, 2.5, startAng, endAng, 0.5);
      g.fill();

      // Razor white-hot leading edge
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = '#fffbeb';
      g.globalAlpha = 0.98;
      g.lineWidth = 1.0;
      g.beginPath();
      g.arc(centerBackX, centerBackY, crestRadius + 0.2, startAng + 0.08, endAng - 0.08);
      g.stroke();

      // Jagged trailing shear spikes
      g.globalCompositeOperation = 'source-over';
      for (const frac of [-0.65, -0.25, 0.25, 0.65]) {
        const sa = angle + arcHalf * frac;
        const sx0 = centerBackX + Math.cos(sa) * (crestRadius - 0.5);
        const sy0 = centerBackY + Math.sin(sa) * (crestRadius - 0.5);
        g.strokeStyle = Math.abs(frac) > 0.5 ? palette.bloodSpatter : palette.sparkColor;
        g.globalAlpha = 0.85;
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(sx0, sy0);
        g.lineTo(sx0 - nx * 5.2, sy0 - ny * 5.2);
        g.stroke();
      }
      g.restore();
      continue;
    }

    // 4. PULSE WEAPONS: Angular kinetic disruption shard with axial piercing spikes (replaces round bubble rings)
    if (shape === 'pulse') {
      const ringPulse = 1.0 + 0.14 * Math.sin(p.life * 38);
      const outerR = Math.max(3.8, p.radius * ringPulse);

      g.save();
      // Angular 8-point star/diamond shock cage
      g.strokeStyle = '#020617';
      g.globalAlpha = 0.85;
      g.lineWidth = 2.0;
      g.beginPath();
      for (let k = 0; k <= 8; k++) {
        const ka = angle + (k * Math.PI) / 4;
        const kr = k % 2 === 0 ? outerR * 1.25 : outerR * 0.68;
        const kx = p.x + Math.cos(ka) * kr;
        const ky = py + Math.sin(ka) * kr;
        if (k === 0) g.moveTo(kx, ky);
        else g.lineTo(kx, ky);
      }
      g.stroke();

      g.strokeStyle = palette.visceralEdge;
      g.globalAlpha = 0.94;
      g.lineWidth = 1.05;
      g.stroke();

      // White-hot penetrator core & forward spike
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = '#fffbeb';
      g.lineWidth = 1.0;
      g.beginPath();
      g.moveTo(p.x + nx * (outerR * 1.45), py + ny * (outerR * 1.45));
      g.lineTo(p.x - nx * (outerR * 1.1), py - ny * (outerR * 1.1));
      g.moveTo(p.x + px * (outerR * 0.9), py + perpY * (outerR * 0.9));
      g.lineTo(p.x - px * (outerR * 0.9), py - perpY * (outerR * 0.9));
      g.stroke();
      g.restore();
      continue;
    }

    // 5. BOLT WEAPONS: High-velocity armor-piercing needle flechette with supersonic Mach wake
    if (shape === 'bolt') {
      const boltLen = Math.max(7.0, p.radius * 3.1);
      const boltHalfW = Math.max(0.95, p.radius * 0.44);
      const tipX = p.x + nx * (boltLen * 0.62);
      const tipY = py + ny * (boltLen * 0.62);
      const tailX = p.x - nx * (boltLen * 0.55);
      const tailY = py - ny * (boltLen * 0.55);

      g.save();
      // High-velocity dark tracer wake + hot spark streak
      g.strokeStyle = '#020617';
      g.globalAlpha = 0.78;
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(p.x, py);
      g.lineTo(tailX - nx * 5.5, tailY - ny * 5.5);
      g.stroke();

      g.strokeStyle = palette.sparkColor;
      g.globalAlpha = 0.82;
      g.lineWidth = 0.85;
      g.beginPath();
      g.moveTo(p.x, py);
      g.lineTo(tailX - nx * 5.0, tailY - ny * 5.0);
      g.stroke();

      // Obsidian silhouette rim around flechette
      g.fillStyle = '#020617';
      g.globalAlpha = 0.92;
      g.beginPath();
      g.moveTo(tipX + nx * 1.2, tipY + ny * 1.2);
      g.lineTo(p.x + px * (boltHalfW + 0.65), py + perpY * (boltHalfW + 0.65));
      g.lineTo(tailX - nx * 0.8, tailY - ny * 0.8);
      g.lineTo(p.x - px * (boltHalfW + 0.65), py - perpY * (boltHalfW + 0.65));
      g.closePath();
      g.fill();

      // Cold steel / visceral penetrator body
      g.fillStyle = palette.visceralEdge;
      g.globalAlpha = 0.98;
      g.beginPath();
      g.moveTo(tipX, tipY);
      g.lineTo(p.x + px * boltHalfW, py + perpY * boltHalfW);
      g.lineTo(tailX, tailY);
      g.lineTo(p.x - px * boltHalfW, py - perpY * boltHalfW);
      g.closePath();
      g.fill();

      // White-hot armor-piercing core spine
      g.strokeStyle = '#fffbeb';
      g.lineWidth = 0.85;
      g.beginPath();
      g.moveTo(tipX + nx * 0.6, tipY + ny * 0.6);
      g.lineTo(p.x - nx * 1.5, py - ny * 1.5);
      g.stroke();
      g.restore();
      continue;
    }

    // 6. ARROWS, JAVELINS, & PLUMBATA DARTS: Barbed steel broadhead + dark hardened shaft + blood/air slipstream
    if (shape === 'arrow' || shape === 'javelin' || shape === 'dart') {
      const shaftLen = shape === 'javelin' ? 15 : shape === 'arrow' ? 11.5 : 8.5;
      const headLen = shape === 'javelin' ? 4.8 : 3.4;
      const headWing = shape === 'javelin' ? 2.2 : 1.65;
      const tipX = p.x + nx * (shaftLen * 0.48);
      const tipY = py + ny * (shaftLen * 0.48);
      const tailX = p.x - nx * (shaftLen * 0.52);
      const tailY = py - ny * (shaftLen * 0.52);

      g.save();
      // Razor slipstream wake
      g.strokeStyle = palette.obsidianBacking;
      g.globalAlpha = 0.72;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(tailX, tailY);
      g.lineTo(tailX - nx * 7, tailY - ny * 7);
      g.stroke();

      g.strokeStyle = palette.steelBody;
      g.globalAlpha = 0.65;
      g.lineWidth = 0.75;
      g.beginPath();
      g.moveTo(tailX, tailY);
      g.lineTo(tailX - nx * 6.5, tailY - ny * 6.5);
      g.stroke();

      // Dark obsidian shaft outline + iron shaft core
      g.strokeStyle = '#020617';
      g.globalAlpha = 0.94;
      g.lineWidth = shape === 'javelin' ? 2.4 : 1.8;
      g.beginPath();
      g.moveTo(tipX, tipY);
      g.lineTo(tailX, tailY);
      g.stroke();

      g.strokeStyle = '#94a3b8';
      g.lineWidth = shape === 'javelin' ? 1.3 : 0.95;
      g.stroke();

      // Sharp swept fletching vanes
      g.strokeStyle = palette.visceralEdge;
      g.lineWidth = 0.95;
      g.beginPath();
      g.moveTo(tailX + nx * 2.4, tailY + ny * 2.4);
      g.lineTo(tailX - nx * 1.4 + px * 2.1, tailY - ny * 1.4 + perpY * 2.1);
      g.moveTo(tailX + nx * 2.4, tailY + ny * 2.4);
      g.lineTo(tailX - nx * 1.4 - px * 2.1, tailY - ny * 1.4 - perpY * 2.1);
      g.stroke();

      // Wicked barbed broadhead tip (notched rear barbs instead of flat triangle)
      g.fillStyle = '#020617';
      g.beginPath();
      g.moveTo(tipX + nx * 2.2, tipY + ny * 2.2);
      g.lineTo(tipX - nx * headLen + px * (headWing + 0.5), tipY - ny * headLen + perpY * (headWing + 0.5));
      g.lineTo(tipX - nx * (headLen * 0.55), tipY - ny * (headLen * 0.55));
      g.lineTo(tipX - nx * headLen - px * (headWing + 0.5), tipY - ny * headLen - perpY * (headWing + 0.5));
      g.closePath();
      g.fill();

      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.moveTo(tipX + nx * 1.7, tipY + ny * 1.7);
      g.lineTo(tipX - nx * headLen + px * headWing, tipY - ny * headLen + perpY * headWing);
      g.lineTo(tipX - nx * (headLen * 0.6), tipY - ny * (headLen * 0.6));
      g.lineTo(tipX - nx * headLen - px * headWing, tipY - ny * headLen - perpY * headWing);
      g.closePath();
      g.fill();
      g.restore();
      continue;
    }

    // 7. ROCKETS & GUIDED MISSILES: Armored gunmetal warhead + jagged afterburner torch
    if (shape === 'rocket') {
      const noseX = p.x + nx * 5.0;
      const noseY = py + ny * 5.0;
      const rearX = p.x - nx * 5.2;
      const rearY = py - ny * 5.2;

      g.save();
      const flameLen = 6.5 + Math.sin(p.life * 95) * 2.5;
      // Jagged afterburner cone
      g.fillStyle = '#ea580c';
      g.beginPath();
      g.moveTo(rearX + px * 1.6, rearY + perpY * 1.6);
      g.lineTo(rearX - nx * flameLen, rearY - ny * flameLen);
      g.lineTo(rearX - px * 1.6, rearY - perpY * 1.6);
      g.closePath();
      g.fill();

      g.fillStyle = '#fffbeb';
      g.beginPath();
      g.moveTo(rearX + px * 0.8, rearY + perpY * 0.8);
      g.lineTo(rearX - nx * (flameLen * 0.58), rearY - ny * (flameLen * 0.58));
      g.lineTo(rearX - px * 0.8, rearY - perpY * 0.8);
      g.closePath();
      g.fill();

      // Swept steel stabilizer fins
      g.strokeStyle = '#020617';
      g.lineWidth = 2.0;
      g.beginPath();
      g.moveTo(rearX - nx * 0.8 + px * 3.0, rearY - ny * 0.8 + perpY * 3.0);
      g.lineTo(rearX + nx * 1.5, rearY + ny * 1.5);
      g.lineTo(rearX - nx * 0.8 - px * 3.0, rearY - ny * 0.8 - perpY * 3.0);
      g.stroke();
      g.strokeStyle = '#64748b';
      g.lineWidth = 1.0;
      g.stroke();

      // Gunmetal missile body + sharp armor-piercing warhead cone
      g.strokeStyle = '#020617';
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(noseX - nx * 1.8, noseY - ny * 1.8);
      g.lineTo(rearX, rearY);
      g.stroke();

      g.strokeStyle = '#cbd5e1';
      g.lineWidth = 1.8;
      g.stroke();

      g.fillStyle = '#dc2626';
      g.beginPath();
      g.moveTo(noseX + nx * 1.4, noseY + ny * 1.4);
      g.lineTo(noseX - nx * 2.2 + px * 1.4, noseY - ny * 2.2 + perpY * 1.4);
      g.lineTo(noseX - nx * 2.2 - px * 1.4, noseY - ny * 2.2 - perpY * 1.4);
      g.closePath();
      g.fill();
      g.restore();
      continue;
    }

    // 8. CHAKRAM / RETURNING GYRO DISC: Wicked hooked saw-blade ring with flying sparks
    if (shape === 'chakram') {
      const spin = p.life * 32;
      const discR = Math.max(4.4, p.radius);

      g.save();
      g.strokeStyle = '#020617';
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(p.x, py, discR, 0, Math.PI * 2);
      g.stroke();

      g.strokeStyle = '#94a3b8';
      g.lineWidth = 1.2;
      g.stroke();

      // 6 wicked hooked saw teeth
      for (let t = 0; t < 6; t++) {
        const ta = spin + (t * Math.PI) / 3;
        const bx0 = p.x + Math.cos(ta) * (discR - 0.5);
        const by0 = py + Math.sin(ta) * (discR - 0.5);
        const tx1 = p.x + Math.cos(ta + 0.22) * (discR + 2.6);
        const ty1 = py + Math.sin(ta + 0.22) * (discR + 2.6);
        const bx1 = p.x + Math.cos(ta + 0.34) * (discR - 0.2);
        const by1 = py + Math.sin(ta + 0.34) * (discR - 0.2);

        g.fillStyle = '#f8fafc';
        g.beginPath();
        g.moveTo(bx0, by0);
        g.lineTo(tx1, ty1);
        g.lineTo(bx1, by1);
        g.closePath();
        g.fill();
      }
      g.restore();
      continue;
    }

    // 9. NOVA ORB, METEORIC BOLIDE, & BLAST SHELL: High-explosive jagged artillery shell + cinder wake
    const tailLen = Math.min(14, Math.max(5, speed * 0.065));
    g.strokeStyle = '#020617';
    g.globalAlpha = 0.8;
    g.lineWidth = Math.max(2.0, p.radius * 1.2);
    g.beginPath();
    g.moveTo(p.x, py);
    g.lineTo(p.x - nx * tailLen, py - ny * tailLen);
    g.stroke();

    g.strokeStyle = palette.visceralEdge;
    g.globalAlpha = 0.88;
    g.lineWidth = Math.max(1.1, p.radius * 0.72);
    g.beginPath();
    g.moveTo(p.x, py);
    g.lineTo(p.x - nx * (tailLen * 0.85), py - ny * (tailLen * 0.85));
    g.stroke();

    // Jagged shrapnel casing silhouette
    const shellR = Math.max(2.2, p.radius);
    g.globalAlpha = 1.0;
    g.fillStyle = '#020617';
    g.beginPath();
    g.moveTo(p.x + nx * (shellR * 1.35), py + ny * (shellR * 1.35));
    g.lineTo(p.x + px * (shellR * 0.95), py + perpY * (shellR * 0.95));
    g.lineTo(p.x - nx * (shellR * 1.05), py - ny * (shellR * 1.05));
    g.lineTo(p.x - px * (shellR * 0.95), py - perpY * (shellR * 0.95));
    g.closePath();
    g.fill();

    g.fillStyle = shape === 'bolide' ? '#ea580c' : palette.visceralEdge;
    g.beginPath();
    g.moveTo(p.x + nx * (shellR * 1.1), py + ny * (shellR * 1.1));
    g.lineTo(p.x + px * (shellR * 0.72), py + perpY * (shellR * 0.72));
    g.lineTo(p.x - nx * (shellR * 0.82), py - ny * (shellR * 0.82));
    g.lineTo(p.x - px * (shellR * 0.72), py - perpY * (shellR * 0.72));
    g.closePath();
    g.fill();

    g.fillStyle = '#fffbeb';
    g.fillRect(p.x - 0.65, py - 0.65, 1.3, 1.3);
  }
  g.restore();
}

/**
 * Executes `updateBladeTrails` (update blade trails) in `effectsRenderer.ts`. Mutates `state: OrionState`.
 * Accelerates decay slightly so slashes feel high-velocity and lethal rather than lingering.
 */
export function updateBladeTrails(state: OrionState, dt: number): void {
  if (!state.bladeTrails || state.bladeTrails.length === 0) return;
  const decayStep = dt * 1.28;
  for (let i = state.bladeTrails.length - 1; i >= 0; i--) {
    state.bladeTrails[i].life -= decayStep;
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
  const gfx = getOrionGraphicsSettings();
  const scale = Math.max(1, gfx.effectsScale || 1);
  const contrast = gfx.lightingContrast ?? 1.25;
  const rimPx = 1 / scale;
  const camX = state.camX || 0;
  const camY = state.camY || 0;

  g.save();
  const count =
    pp.weather !== 'none' && pp.weatherIntensity > 0 ? Math.round(18 * pp.weatherIntensity) : 0;

  if (count > 0 && pp.weather === 'rain') {
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 97.31;
      const cycle = (state.t * 1.8 + seed) % 1;
      const rx = ((seed * 43.7 + cycle * 28) % (SCREEN_W + 20)) - 10;
      const ry = cycle * (SCREEN_H + 16) - 8;
      const vis = getPointVisibilityFactor(camX + rx, camY + ry, state, room);

      // Dark gritty silhouette streak + specular highlight inside lit pools
      g.strokeStyle = `rgba(2, 6, 23, ${(0.38 + vis * 0.24).toFixed(2)})`;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(rx + rimPx, ry);
      g.lineTo(rx - 3 + rimPx, ry + 7);
      g.stroke();

      const rainAlpha = Math.min(0.76, (0.18 + vis * 0.44) * Math.pow(contrast, 0.35));
      g.strokeStyle =
        vis > 0.55
          ? `rgba(186, 230, 253, ${rainAlpha.toFixed(2)})`
          : `rgba(100, 130, 148, ${rainAlpha.toFixed(2)})`;
      g.lineWidth = 0.85;
      g.beginPath();
      g.moveTo(rx, ry);
      g.lineTo(rx - 3, ry + 7);
      g.stroke();

      if (cycle > 0.85) {
        const splashR = (cycle - 0.85) * 18;
        const splashX = (seed * 61.3) % SCREEN_W;
        const splashY = (seed * 29.7) % SCREEN_H;
        const splashVis = getPointVisibilityFactor(camX + splashX, camY + splashY, state, room);
        if (splashVis > 0.08) {
          g.strokeStyle = `rgba(2, 6, 23, ${(0.35 * splashVis).toFixed(2)})`;
          g.lineWidth = 1.2;
          g.beginPath();
          g.ellipse(splashX, splashY, splashR + rimPx, splashR * 0.45 + rimPx, 0, 0, Math.PI * 2);
          g.stroke();

          g.strokeStyle =
            splashVis > 0.55
              ? `rgba(224, 242, 254, ${(0.42 * splashVis).toFixed(2)})`
              : `rgba(116, 144, 158, ${(0.28 * splashVis).toFixed(2)})`;
          g.lineWidth = 0.75;
          g.beginPath();
          g.ellipse(splashX, splashY, splashR, splashR * 0.45, 0, 0, Math.PI * 2);
          g.stroke();
        }
      }
    }
  } else if (count > 0 && pp.weather === 'ash') {
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 71.19;
      const px = (seed * 31 + state.t * 14 + Math.sin(state.t * 2 + i) * 6) % SCREEN_W;
      const py = (seed * 53 + state.t * 9) % SCREEN_H;
      const isEmber = i % 3 === 0;
      const sz = isEmber ? 1.8 : 1.1;

      g.fillStyle = 'rgba(2, 6, 23, 0.85)';
      g.fillRect(px - rimPx, py - rimPx, sz + rimPx * 2, sz + rimPx * 2);
      g.fillStyle = isEmber ? 'rgba(234, 88, 12, 0.88)' : 'rgba(100, 116, 139, 0.52)';
      g.fillRect(px, py, sz, sz);
      if (isEmber) {
        g.fillStyle = '#fef08a';
        g.fillRect(px + sz * 0.25, py + sz * 0.25, sz * 0.5, sz * 0.5);
      }
    }
  } else if (count > 0 && pp.weather === 'aether_mist') {
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 59.47;
      const px = (seed * 37 + Math.sin(state.t * 1.4 + i) * 8 + SCREEN_W) % SCREEN_W;
      const py = (SCREEN_H - ((state.t * 10 + seed * 41) % SCREEN_H)) % SCREEN_H;
      const pulse = Math.min(0.85, (0.28 + 0.34 * Math.sin(state.t * 3 + i * 1.7)) * Math.pow(contrast, 0.3));
      g.fillStyle = `rgba(2, 6, 23, ${(pulse * 0.82).toFixed(2)})`;
      g.fillRect(px - rimPx, py - rimPx, 1.5 + rimPx * 2, 1.5 + rimPx * 2);
      g.fillStyle =
        i % 2 === 0
          ? `rgba(56, 189, 248, ${pulse.toFixed(2)})`
          : `rgba(168, 85, 247, ${pulse.toFixed(2)})`;
      g.fillRect(px, py, 1.5, 1.5);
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
          0.84,
          (0.24 + fogMetrics.fogIntensity * 0.19) *
            (0.65 + 0.35 * Math.sin(state.t * 3.2 + i * 1.3))
        );
        const sz = fogMetrics.isSoftCapAbyss ? 2 : 1.5;
        g.fillStyle = `rgba(2, 6, 23, ${(alpha * 0.85).toFixed(2)})`;
        g.fillRect(px - rimPx, py - rimPx, sz + rimPx * 2, sz + rimPx * 2);
        g.fillStyle = fogMetrics.isSoftCapAbyss
          ? i % 2 === 0
            ? `rgba(225, 29, 72, ${alpha.toFixed(2)})`
            : `rgba(126, 34, 206, ${alpha.toFixed(2)})`
          : i % 2 === 0
            ? `rgba(34, 211, 238, ${alpha.toFixed(2)})`
            : `rgba(147, 51, 234, ${alpha.toFixed(2)})`;
        g.fillRect(px, py, sz, sz);
      }
    }
  }

  // Cursed-Bog Atmospheric Depth Pass:
  // 1) Low-lying drifting corpse-slate & sickly-mire miasma ribbons across the ground plane
  // 2) Suspended spore motes that glint with high-contrast grit when caught inside light pools or penumbra
  if (state.room !== '-4,0' && gfx.weatherEnabled && gfx.weatherIntensityScale > 0) {
    const activeRoom = room;

    // 1. Low-lying creeping bog miasma wisps (world-space anchored, modulated by light visibility)
    const wispCount = Math.round(14 * gfx.weatherIntensityScale);
    for (let i = 0; i < wispCount; i++) {
      const seed = (i + 1) * 83.41;
      const baseWx = camX + ((seed * 53.7 + state.t * (2.6 + (i % 3) * 0.8)) % (SCREEN_W + 64)) - 32;
      const baseWy =
        camY +
        ((seed * 79.3 + Math.sin(state.t * 0.45 + i * 1.7) * 14 + SCREEN_H + 48) %
          (SCREEN_H + 48)) -
        24;
      const vis = getPointVisibilityFactor(baseWx, baseWy, state, activeRoom);
      if (vis <= 0.06) continue;

      const sx = baseWx - camX;
      const sy = baseWy - camY;
      const wispW = 24 + (i % 4) * 8;
      const wispH = 4.5 + (i % 3) * 1.8;
      const breathe = 0.65 + 0.35 * Math.sin(state.t * 1.3 + i * 2.1);
      // Miasma is thickest in the cold mid-ring penumbra and softer in the hot inner core
      const penumbraBoost = vis < 0.65 ? vis * 1.35 : 0.88 - (vis - 0.65) * 0.72;
      const wispAlpha = Math.min(0.26, 0.15 * penumbraBoost * breathe);

      const mGrad = g.createRadialGradient(sx, sy, 1, sx, sy, wispW);
      if (i % 3 === 0) {
        mGrad.addColorStop(0, `rgba(28, 48, 42, ${wispAlpha.toFixed(3)})`);
        mGrad.addColorStop(0.6, `rgba(10, 20, 18, ${(wispAlpha * 0.55).toFixed(3)})`);
      } else if (i % 3 === 1) {
        mGrad.addColorStop(0, `rgba(34, 44, 54, ${wispAlpha.toFixed(3)})`);
        mGrad.addColorStop(0.6, `rgba(12, 18, 26, ${(wispAlpha * 0.55).toFixed(3)})`);
      } else {
        mGrad.addColorStop(0, `rgba(24, 18, 42, ${wispAlpha.toFixed(3)})`);
        mGrad.addColorStop(0.6, `rgba(8, 6, 18, ${(wispAlpha * 0.55).toFixed(3)})`);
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

    // 2. Suspended bog spore & hearth ember motes caught in the lantern/campfire beam
    const sporeCount = Math.round(24 * gfx.weatherIntensityScale);
    for (let i = 0; i < sporeCount; i++) {
      const seed = (i + 1) * 113.17;
      const driftX = Math.sin(state.t * 0.85 + seed) * 9 + state.t * 1.8;
      const driftY = Math.cos(state.t * 0.65 + seed * 0.7) * 7 - state.t * 1.4;
      const wx = camX + (((seed * 67.3 + driftX) % SCREEN_W) + SCREEN_W) % SCREEN_W;
      const wy = camY + (((seed * 91.9 + driftY) % SCREEN_H) + SCREEN_H) % SCREEN_H;

      const vis = getPointVisibilityFactor(wx, wy, state, activeRoom);
      if (vis <= 0.12) continue;

      const sx = wx - camX;
      const sy = wy - camY;
      const twinkle = 0.5 + 0.5 * Math.sin(state.t * 2.4 + seed * 1.9);
      const moteAlpha = Math.min(0.84, vis * 0.72 * twinkle * Math.pow(contrast, 0.35));
      const isInnerMote = vis > 0.64;
      const moteSz = isInnerMote ? 1.25 : 1.0;

      // Crisp dark obsidian grit rim
      g.fillStyle = `rgba(2, 6, 23, ${(moteAlpha * 0.82).toFixed(3)})`;
      g.fillRect(sx - rimPx, sy - rimPx, moteSz + rimPx * 2, moteSz + rimPx * 2);

      g.fillStyle = isInnerMote
        ? `rgba(253, 230, 138, ${moteAlpha.toFixed(3)})`
        : i % 2 === 0
          ? `rgba(148, 163, 184, ${moteAlpha.toFixed(3)})`
          : `rgba(94, 234, 212, ${(moteAlpha * 0.85).toFixed(3)})`;
      g.fillRect(sx, sy, moteSz, moteSz);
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

  const isBorderTown = effectiveRoomKey === '4,0' || state.room === '4,0';
  const isBorderTownRaid = isBorderTown && Boolean(state.flags?.orc_raid_active);
  const isBorderTownPreRaid =
    isBorderTown && !isBorderTownRaid && isBorderTownRaidImminent(state);
  const isPeacefulBorderTown =
    isBorderTown && !isBorderTownRaid && !isBorderTownPreRaid;

  const safetyTier: 'sanctuary' | 'trail' | 'hazard' | 'abyss' =
    isBorderTownRaid
      ? 'hazard'
      : isBorderTownPreRaid
        ? 'trail'
        : expanseFog && expanseFog.fogIntensity > 0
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

  // Pitch-black abyss beyond active light pools (92%-97% dark across the cursed land),
  // with warm sanctuary lighting in peaceful Border Town, dimmed twilight dusk during the 60s pre-raid warning,
  // and full siege darkness once an Orc raid begins.
  const baseDarkness = isPeacefulBorderTown
    ? Math.max(0.18, Math.min(0.55, authoredProfile?.ambientDarkness ?? 0.34))
    : isBorderTownPreRaid
      ? 0.68
      : isBorderTownRaid
        ? 0.94
        : expanseFog && expanseFog.fogIntensity > 0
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

  const baseCornerShadow = isPeacefulBorderTown
    ? Math.max(0.18, Math.min(0.52, authoredProfile?.cornerShadowIntensity ?? 0.32))
    : isBorderTownPreRaid
      ? 0.62
      : isBorderTownRaid
        ? 0.88
        : expanseFog && expanseFog.fogIntensity > 0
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
    isPeacefulBorderTown
      ? (authoredProfile?.playerVisionRadiusPx ?? 148)
      : isBorderTownPreRaid
        ? 108
        : safetyTier === 'sanctuary'
          ? 84
          : 80
  );

  const fogPenaltyPx =
    expanseFog && expanseFog.fogIntensity > 0
      ? Math.round(expanseFog.fogIntensity * 8) - (expanseFog.isLanternLit ? 10 : 0)
      : isLoop
        ? loopDepth * 4
        : 0;

  const effectiveVisionRadiusPx = Math.max(48, baseLightStatPx - fogPenaltyPx);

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
          if (state.room === 'bedivere_instance') continue;
          const isCampfireLit =
            effectiveRoomKey === '0,0'
              ? Boolean(state.flags?.first_campfire_lit)
              : true;
          if (isCampfireLit) {
            staticLightAnchors.push({
              x: cx,
              y: cy,
              radius: isPeacefulBorderTown ? 76 : isBorderTownPreRaid ? 58 : 44,
              color: isPeacefulBorderTown ? '#f59e0b' : '#d97706',
            });
          }
        } else if (ch === 'T') {
          // Non-Poe Town Torches cast a warm amber pool when lit and go dark during raids, pre-raid warnings, or Æther Fog
          if (isTownTorchLit(state)) {
            staticLightAnchors.push({
              x: cx,
              y: cy,
              radius: 62,
              color: '#f59e0b',
            });
          }
        } else if (ch === 'l') {
          // Compact dungeon & mini-dungeon Small Lantern fixture
          staticLightAnchors.push({
            x: cx,
            y: cy,
            radius: 42,
            color: '#f59e0b',
          });
        } else if (ch === 'L') {
          const isLit = isLanternTileLit(state, tx, ty, effectiveRoomKey);
          staticLightAnchors.push({
            x: cx,
            y: cy,
            radius: isLit ? 46 : 14,
            color: isLit ? '#38bdf8' : '#d97706',
          });
        } else if (ch === 'H') {
          if (isShrineTileActive(state, tx, ty, effectiveRoomKey)) {
            staticLightAnchors.push({
              x: cx,
              y: cy,
              radius: 44,
              color: '#7dd3fc',
            });
          }
        } else if (ch === 'D' && state.room === '-4,0') {
          staticLightAnchors.push({ x: cx, y: cy, radius: 20, color: '#e11d48' });
        } else if (isAetherEventTileInRoom(ch, effectiveRoomKey)) {
          staticLightAnchors.push({ x: cx, y: cy, radius: 34, color: '#22d3ee' });
        } else if (ch === 'Q' && !isDungeonLadderConduitInRoom(ch, effectiveRoomKey)) {
          staticLightAnchors.push({ x: cx, y: cy, radius: 28, color: '#22d3ee' });
        } else if (ch === 'F') {
          staticLightAnchors.push({ x: cx, y: cy, radius: 24, color: '#fb923c' });
        }
      }
    }
  }

  // Open-Front Dwarf Forge hearth emits a warm smithy glow in Border Town (dims during pre-raid warning & Orc raids)
  if (isBorderTown) {
    staticLightAnchors.push({
      x: 12 * TILE_SIZE + 8,
      y: 3 * TILE_SIZE + 8,
      radius: isPeacefulBorderTown ? 72 : isBorderTownPreRaid ? 56 : 28,
      color: isPeacefulBorderTown ? '#fb923c' : '#ea580c',
    });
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

  // Boss-defeat Azure Return Flames illuminate the arena like a Campfire, tinted cool blue
  const activeBossFlames = getVisibleBossReturnFlames(state);
  for (const flame of activeBossFlames) {
    staticLightAnchors.push({
      x: flame.x,
      y: flame.y,
      radius: 48,
      color: '#38bdf8',
    });
  }

  return {
    safetyTier: activeBossFlames.length > 0 ? 'sanctuary' : safetyTier,
    ambientDarkness:
      activeBossFlames.length > 0 ? Math.min(ambientDarkness, 0.90) : ambientDarkness,
    cornerShadowIntensity:
      activeBossFlames.length > 0
        ? Math.min(cornerShadowIntensity, 0.82)
        : cornerShadowIntensity,
    effectiveVisionRadiusPx,
    ambientTintColor:
      activeBossFlames.length > 0
        ? '#38bdf8'
        : isBorderTownRaid || isBorderTownPreRaid
          ? undefined
          : authoredProfile?.ambientTintColor,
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
    if (isBediverePoeVeilTile(state, state.room, tx, ty)) {
      return isBediverePoeVeilActive(state);
    }
    return isPhaseBarrierSolid(state, state.room, tx, ty);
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
  const isTreeLike =
    ch === 'P' ||
    (ch === '%' &&
      isBediverePoeVeilTile(state, state.room, tx, ty) &&
      isBediverePoeVeilActive(state));
  if (isTreeLike) {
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

      const isTreeLike =
        ch === 'P' ||
        (ch === '%' &&
          isBediverePoeVeilTile(state, state.room, tx, ty) &&
          isBediverePoeVeilActive(state));
      const occRadius = isTreeLike ? 5.1 : 6.7;
      const centerAngle = Math.atan2(dy, dx);
      const baseHalfAngle = Math.min(Math.PI * 0.26, Math.atan2(occRadius, Math.max(8.5, dist)));

      // Begin the shadow behind the obstacle so the front face stays readable while umbra swallows the rear
      const shadowStartDist = Math.max(13, dist + (isTreeLike ? 3.2 : 4.6));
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

  const vfxProfile = getOrionGraphicsSettings().vfxProfile;
  const isTacticalVfx = vfxProfile === 'tactical';
  const isRetroModernVfx = vfxProfile === 'retro_modern';
  for (const p of state.projectiles) {
    const effRadius = isTacticalVfx
      ? clampTacticalProjectileLightRadius(p)
      : isRetroModernVfx
        ? clampRetroModernProjectileLightRadius(p)
        : p.lightRadius;
    const minRadius = isTacticalVfx ? 9 : isRetroModernVfx ? 8 : 14;
    if (effRadius && effRadius >= minRadius) {
      activeEmitters.push({
        x: p.x,
        y: p.y - p.z * Z_SCALE,
        radius: effRadius * 0.9,
        color: p.color,
        strength: isTacticalVfx ? 0.5 : isRetroModernVfx ? 0.58 : 0.85,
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

        if (ch === 'T') {
          if (isTownTorchLit(state)) {
            lights.push({
              x: cx,
              y: cy - 6,
              radius: 40 + pulse,
              color: '#f59e0b',
              intensity: 0.34,
            });
          }
        } else if (ch === 'l') {
          lights.push({
            x: cx,
            y: cy - 5,
            radius: 30 + pulse * 0.8,
            color: '#f59e0b',
            intensity: 0.28,
          });
        } else if (ch === 'L') {
          const isLit = isLanternTileLit(state, tx, ty);
          lights.push({
            x: cx,
            y: cy - 6,
            radius: (isLit ? 38 : 14) + pulse,
            color: isLit ? '#38bdf8' : '#d97706',
            intensity: isLit ? 0.32 : 0.16,
          });
        } else if (ch === 'H') {
          if (isShrineTileActive(state, tx, ty)) {
            lights.push({
              x: cx,
              y: cy - 6,
              radius: 40 + pulse,
              color: '#7dd3fc',
              intensity: 0.34,
            });
          }
        } else if (ch === 'D' && state.room === '-4,0') {
          lights.push({
            x: cx,
            y: cy - 4,
            radius: 18 + pulse,
            color: '#38bdf8',
            intensity: 0.20,
          });
        } else if (ch === 'A') {
          if (state.room === 'bedivere_instance') continue;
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
        } else if (isAetherEventTileInRoom(ch, getEffectiveRoomCoord(state))) {
          // Paired Waygate-matched cyan + violet bloom emitters for every Æther Event node
          lights.push({
            x: cx,
            y: cy - 6,
            radius: 26 + pulse * 1.15,
            color: '#22d3ee',
            intensity: 0.3,
          });
          lights.push({
            x: cx,
            y: cy - 3,
            radius: 15 + pulse * 0.6,
            color: '#c084fc',
            intensity: 0.2,
          });
        } else if (ch === 'Q' && !isDungeonLadderConduitInRoom(ch, getEffectiveRoomCoord(state))) {
          lights.push({
            x: cx,
            y: cy - 8,
            radius: 22 + pulse,
            color: '#22d3ee',
            intensity: 0.26,
          });
        } else if (ch === 'F') {
          lights.push({
            x: cx,
            y: cy - 4,
            radius: 18 + pulse * 0.5,
            color: '#fb923c',
            intensity: 0.16,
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

  const lightVfxProfile = getOrionGraphicsSettings().vfxProfile;
  const isTacticalLight = lightVfxProfile === 'tactical';
  const isRetroModernLight = lightVfxProfile === 'retro_modern';
  for (const pop of resolveEquipmentLightPops(state, lightVfxProfile)) {
    lights.push(pop);
  }
  for (const p of state.projectiles) {
    const effRadius = isTacticalLight
      ? clampTacticalProjectileLightRadius(p)
      : isRetroModernLight
        ? clampRetroModernProjectileLightRadius(p)
        : p.lightRadius;
    if (effRadius && effRadius > 0) {
      lights.push({
        x: p.x,
        y: p.y - p.z * Z_SCALE,
        radius: effRadius * (isTacticalLight ? 0.8 : isRetroModernLight ? 0.82 : 0.85),
        color: p.color,
        intensity: isTacticalLight ? 0.14 : isRetroModernLight ? 0.16 : 0.22,
      });
    }
  }

  // Active blade swings & slams emit a brief, high-contrast metallic/ember flash beneath the darkness buffer
  if (state.bladeTrails && state.bladeTrails.length > 0) {
    for (const trail of state.bladeTrails) {
      const progress = 1 - Math.max(0, trail.life / Math.max(0.01, trail.maxLife));
      const maxProgress = isTacticalLight ? 0.42 : isRetroModernLight ? 0.48 : 0.62;
      if (progress > maxProgress) continue;
      const flashStrength = Math.pow(1 - progress / maxProgress, 1.8);
      const reach = (trail.radius || trail.length || 22) * 0.68;
      const isBlastTrail = trail.style === 'slam' || trail.style === 'shockwave';
      lights.push({
        x: trail.x + Math.cos(trail.angle) * reach,
        y: trail.y - trail.z * Z_SCALE - 6 + Math.sin(trail.angle) * reach,
        radius: isTacticalLight
          ? Math.max(10, Math.min(20, (trail.radius || 18) * 0.52))
          : isRetroModernLight
            ? Math.max(11, Math.min(isBlastTrail ? 26 : 20, (trail.radius || 18) * (isBlastTrail ? 0.72 : 0.55)))
            : Math.max(18, (trail.radius || 22) * 0.95),
        color: isTacticalLight
          ? (trail.color || '#cbd5e1')
          : isRetroModernLight
            ? (isBlastTrail ? (progress < 0.16 ? '#fde047' : '#f97316') : '#fde047')
            : '#f59e0b',
        intensity: (isTacticalLight ? 0.11 : isRetroModernLight ? (isBlastTrail ? 0.22 : 0.14) : 0.24) * flashStrength,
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

  // Boss-defeat Azure Return Flames emit Campfire-equivalent flickering blue illumination
  const activeBossFlames = getVisibleBossReturnFlames(state);
  if (activeBossFlames.length > 0) {
    const flamePulse = Math.sin((state.t || 0) * 6) * 2;
    for (const flame of activeBossFlames) {
      lights.push({
        x: flame.x,
        y: flame.y - 3,
        radius: 44 + flamePulse * 1.2,
        color: '#38bdf8',
        intensity: 0.36 + flickerWave * 0.7,
      });
      lights.push({
        x: flame.x,
        y: flame.y - 2,
        radius: 70 + flamePulse * 1.5,
        color: '#0284c7',
        intensity: 0.22 + flickerWave * 0.35,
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
        const camp00 = isExpanse ? getUnifiedBogRoomPlacement('0,0') : undefined;
        const barrierTx = isStandalone00
          ? 15
          : camp00
            ? (camp00.startCx + camp00.chunksW) * CHUNK_COLS - 1
            : 319;
        const barrierMinTy = isStandalone00
          ? 4
          : camp00
            ? camp00.startCy * CHUNK_ROWS + 4
            : 184;
        const barrierMaxTy = isStandalone00
          ? 7
          : camp00
            ? (camp00.startCy + camp00.chunksH) * CHUNK_ROWS - 5
            : 193;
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

  // PASS 4.5: Blue-tinted Campfire ambiance when an active Boss Return Flame illuminates the arena
  const visibleBossFlames = getVisibleBossReturnFlames(state);
  if (visibleBossFlames.length > 0) {
    const flamePulse = 0.5 + 0.5 * Math.sin((state.t || 0) * 6.4);
    g.save();
    g.globalCompositeOperation = 'screen';
    g.fillStyle = `rgba(38, 152, 235, ${(0.075 + flamePulse * 0.025).toFixed(3)})`;
    g.fillRect(0, 0, SCREEN_W, SCREEN_H);
    for (const flame of visibleBossFlames) {
      const fx = flame.x - camX;
      const fy = flame.y - camY - 3;
      const bluePool = g.createRadialGradient(fx, fy, 4, fx, fy, 74 + flamePulse * 6);
      bluePool.addColorStop(0, 'rgba(125, 211, 252, 0.24)');
      bluePool.addColorStop(0.45, 'rgba(56, 189, 248, 0.12)');
      bluePool.addColorStop(1, 'rgba(2, 132, 199, 0)');
      g.fillStyle = bluePool;
      g.beginPath();
      g.arc(fx, fy, 74 + flamePulse * 6, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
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
 * Renders high-velocity directional friction sparks, armor shrapnel splinters, and visceral crimson/oil
 * impact spatter particles beneath the dynamic lighting layer.
 */
export function drawParticlesPass(g: CanvasRenderingContext2D, state: OrionState): void {
  if (!state.particles || state.particles.length === 0) return;
  const gfx = getOrionGraphicsSettings();
  if (gfx.vfxProfile === 'tactical') {
    drawTacticalParticlesPass(g, state);
    return;
  }
  if (gfx.vfxProfile === 'retro_modern') {
    drawRetroModernParticlesPass(g, state);
    return;
  }
  const scale = Math.max(1, gfx.effectsScale || 1);
  const rimPx = 1 / scale;

  g.save();
  g.lineCap = 'butt';
  for (const p of state.particles) {
    const py = p.y - p.z * Z_SCALE;
    const lifeRatio = Math.max(0.1, Math.min(1, p.life / Math.max(0.05, p.maxLife || 0.45)));
    const sz = Math.max(0.65, p.size * (0.55 + 0.45 * lifeRatio));
    const speedSq = p.vx * p.vx + p.vy * p.vy;
    const colLower = (p.color || '').toLowerCase();

    // Map any cartoony pink/magenta particle colors into visceral arterial crimson or white-hot friction sparks
    const isPinkOrRed =
      colLower.includes('e879f9') ||
      colLower.includes('f43f5e') ||
      colLower.includes('fb7185') ||
      colLower.includes('ef4444') ||
      colLower.includes('dc2626') ||
      colLower.includes('991b1b');
    const isHotSpark =
      colLower.includes('fbbf24') ||
      colLower.includes('f59e0b') ||
      colLower.includes('fef08a') ||
      colLower.includes('fde68a') ||
      colLower.includes('fde047') ||
      colLower.includes('fff');

    const resolvedColor = isPinkOrRed
      ? (Math.abs(Math.round(p.x + p.y)) % 3 === 0 ? '#f59e0b' : '#991b1b')
      : p.color;

    if (speedSq > 220) {
      // High-velocity directional shrapnel / spark / blood streak
      const speed = Math.sqrt(speedSq);
      const nx = p.vx / speed;
      const ny = p.vy / speed;
      const streakLen = Math.min(6.5, Math.max(2.0, speed * 0.075 * lifeRatio));
      const tx = p.x - nx * streakLen;
      const ty = py - (ny - (p.vz || 0) * 0.015) * streakLen;

      g.strokeStyle = 'rgba(2, 6, 23, 0.9)';
      g.lineWidth = Math.max(0.9, sz * 0.72) + rimPx * 1.4;
      g.beginPath();
      g.moveTo(p.x + nx * rimPx, py + ny * rimPx);
      g.lineTo(tx, ty);
      g.stroke();

      g.strokeStyle = resolvedColor;
      g.lineWidth = Math.max(0.65, sz * 0.55);
      g.beginPath();
      g.moveTo(p.x, py);
      g.lineTo(tx, ty);
      g.stroke();

      if (isHotSpark || resolvedColor === '#f59e0b') {
        g.fillStyle = '#fffbeb';
        g.fillRect(p.x - rimPx * 0.6, py - rimPx * 0.6, rimPx * 1.4, rimPx * 1.4);
      }
    } else {
      // Slow/settled shrapnel splinter or dark blood/soot droplet
      g.fillStyle = 'rgba(2, 6, 23, 0.88)';
      g.fillRect(p.x - rimPx, py - rimPx, sz + rimPx * 2, sz + rimPx * 2);

      g.fillStyle = resolvedColor;
      g.fillRect(p.x, py, sz, sz);

      if (isHotSpark && sz >= 1.0) {
        g.fillStyle = '#fffbeb';
        const coreSz = Math.max(rimPx, sz * 0.42);
        g.fillRect(p.x + (sz - coreSz) * 0.5, py + (sz - coreSz) * 0.5, coreSz, coreSz);
      }
    }
  }
  g.restore();
}
