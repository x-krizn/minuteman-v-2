/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OrionProjectile, OrionState } from '../../types';

export type TurbineChainVisualStyle = 'classic' | 'tactical' | 'retro_modern';

/**
 * Computes the pilot's active weapon hand offset relative to `(state.x, state.y)`
 * so turbine chains anchor smoothly to the wielding hand instead of torso center.
 */
export function resolvePilotWeaponHandOffset(
  state: Pick<OrionState, 'dir' | 'faceX' | 'faceY' | 'activeActionHand'>
): { dx: number; dy: number } {
  const handSign = state.activeActionHand === 'side' ? -1 : 1;
  const fx = state.faceX || 0;
  const fy = state.faceY || 0;
  const len = Math.hypot(fx, fy);
  if (len > 0.15) {
    const ux = fx / len;
    const uy = fy / len;
    // Slight forward + right (main) or left (side) perpendicular hand offset
    return {
      dx: ux * 4.2 - uy * 3.0 * handSign,
      dy: uy * 3.4 + ux * 2.2 * handSign - 3.5,
    };
  }
  switch (state.dir) {
    case 'N':
      return { dx: 4.0 * handSign, dy: -5.5 };
    case 'W':
      return { dx: -5.0, dy: -2.0 * handSign };
    case 'E':
      return { dx: 5.0, dy: -2.0 * handSign };
    case 'S':
    default:
      return { dx: 4.2 * handSign, dy: -1.5 };
  }
}

/**
 * Builds the smoothed screen-space polyline tracing from the pilot's weapon hand,
 * through the projectile's recorded curved path breadcrumbs, to the blade tip.
 */
function buildChainScreenPoints(
  p: OrionProjectile,
  state: OrionState,
  zScale: number
): Array<{ x: number; y: number }> {
  const handOff = resolvePilotWeaponHandOffset(state);
  const hx = state.x + handOff.dx;
  const hy = state.y + handOff.dy - state.z * zScale;
  const tx = p.x;
  const ty = p.y - p.z * zScale;

  const pts: Array<{ x: number; y: number }> = [{ x: hx, y: hy }];

  const crumbs = p.tetherTrailPoints;
  if (crumbs && crumbs.length > 0) {
    for (let i = 0; i < crumbs.length; i++) {
      const c = crumbs[i];
      const sx = c.x;
      const sy = c.y - c.z * zScale;
      const prev = pts[pts.length - 1];
      if (Math.hypot(sx - prev.x, sy - prev.y) >= 1.5) {
        pts.push({ x: sx, y: sy });
      }
    }
  } else {
    // Subtle natural whip arc fallback on the very first frame before breadcrumbs accumulate
    const dx = tx - hx;
    const dy = ty - hy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const bend = Math.min(8, len * 0.16) * (p.tetherCurveSign || 1);
    pts.push({
      x: hx + dx * 0.5 + nx * bend,
      y: hy + dy * 0.5 + ny * bend,
    });
  }

  const last = pts[pts.length - 1];
  if (Math.hypot(tx - last.x, ty - last.y) >= 0.8 || pts.length < 2) {
    pts.push({ x: tx, y: ty });
  }
  return pts;
}

/**
 * Traces a smooth quadratic curve through the supplied control points.
 */
function traceSmoothCurve(
  g: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>
): void {
  if (pts.length < 2) return;
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 2) {
    g.lineTo(pts[1].x, pts[1].y);
    return;
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    g.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const end = pts[pts.length - 1];
  g.lineTo(end.x, end.y);
}

/**
 * Renders a razor-thin curved turbine chain anchored at the pilot's active weapon hand
 * and trailing the weapon's recorded flight path across all three Orion VFX styles.
 */
export function drawThinCurvedTurbineChain(
  g: CanvasRenderingContext2D,
  p: OrionProjectile,
  state: OrionState,
  style: TurbineChainVisualStyle,
  zScale: number
): void {
  const pts = buildChainScreenPoints(p, state, zScale);
  if (pts.length < 2) return;

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  if (style === 'retro_modern') {
    // Pixel-crisp 1px chain tracing the curved path — no heavy dark outline
    let accum = 0;
    let tickIdx = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.max(1, Math.ceil(segLen / 1.5));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const px = Math.round(a.x + (b.x - a.x) * t);
        const py = Math.round(a.y + (b.y - a.y) * t);
        if (s > 0) accum += segLen / steps;
        if (accum >= 2.2 || (i === 0 && s === 0)) {
          accum = 0;
          tickIdx++;
          g.fillStyle =
            tickIdx % 5 === 0
              ? p.color || '#f97316'
              : tickIdx % 2 === 0
                ? '#e2e8f0'
                : '#64748b';
          g.fillRect(px, py, 1, 1);
        } else if (tickIdx % 2 === 0) {
          g.fillStyle = 'rgba(148, 163, 184, 0.55)';
          g.fillRect(px, py, 1, 1);
        }
      }
    }
    g.restore();
    return;
  }

  if (style === 'tactical') {
    // Ultra-thin tactical spline with delicate steel dashes & micro glint links
    traceSmoothCurve(g, pts);
    g.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    g.lineWidth = 1.0;
    g.stroke();

    traceSmoothCurve(g, pts);
    g.strokeStyle = 'rgba(203, 213, 225, 0.85)';
    g.lineWidth = 0.55;
    g.setLineDash([2.0, 1.4]);
    g.stroke();
    g.setLineDash([]);

    // Sparse tiny link glint ticks every segment midpoint
    for (let i = 1; i < pts.length - 1; i += 2) {
      g.fillStyle = i % 4 === 1 ? p.color || '#f97316' : '#f8fafc';
      g.fillRect(pts[i].x - 0.45, pts[i].y - 0.45, 0.9, 0.9);
    }
    g.restore();
    return;
  }

  // Classic: slender 1.05px soft edge + 0.65px metallic core + tiny 1px link specular ticks
  traceSmoothCurve(g, pts);
  g.strokeStyle = 'rgba(15, 23, 42, 0.52)';
  g.lineWidth = 1.05;
  g.stroke();

  traceSmoothCurve(g, pts);
  g.strokeStyle = 'rgba(226, 232, 240, 0.82)';
  g.lineWidth = 0.65;
  g.setLineDash([2.2, 1.5]);
  g.stroke();
  g.setLineDash([]);

  for (let i = 1; i < pts.length - 1; i++) {
    if (i % 2 === 0) continue;
    g.fillStyle = i % 4 === 1 ? p.color || '#ef4444' : '#f1f5f9';
    g.fillRect(pts[i].x - 0.5, pts[i].y - 0.5, 1.0, 1.0);
  }
  g.restore();
}
