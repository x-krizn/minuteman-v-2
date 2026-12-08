/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  computeChunkFogMetrics,
  getDoorwayAetherTransitionInfo,
  getRoomDoorwayCenterPx,
  hasPoeLanternGuidance,
  isChunkedExpanseRoom,
  SCREEN_H,
  SCREEN_W,
} from '../constants';
import { AetherCardinalDir, OrionState } from '../types';

/**
 * Renders peripheral Æther mist veils and doorway path-density / Poe Lantern wayfinding tells.
 * Supports both HUD modes. Does not mutate `state: OrionState`.
 */
export function drawAetherFogWayfindingTells(
  g: CanvasRenderingContext2D,
  state: OrionState,
  room: string[] | undefined,
  camX: number = 0,
  camY: number = 0
): void {
  // Off-Path Expanse Fog peripheral veil (scales with distance from Set-Path Spine + clvl)
  if (isChunkedExpanseRoom(state.room)) {
    const fogMetrics = computeChunkFogMetrics(state);
    if (fogMetrics.distFromSetPath > 0 && fogMetrics.fogIntensity > 0) {
      g.save();
      const intensityClamped = Math.min(1.6, fogMetrics.fogIntensity);
      const baseMist = Math.min(0.46, 0.1 + intensityClamped * 0.2);
      const mistPulse =
        baseMist + 0.05 * Math.sin(state.t * (1.8 + intensityClamped * 1.6));
      const innerR = SCREEN_W * Math.max(0.11, 0.3 - intensityClamped * 0.11);
      const mistGrad = g.createRadialGradient(
        SCREEN_W * 0.5,
        SCREEN_H * 0.5,
        innerR,
        SCREEN_W * 0.5,
        SCREEN_H * 0.5,
        SCREEN_W * 0.68
      );
      mistGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      const veilRgb = fogMetrics.isSoftCapAbyss
        ? '244, 63, 94'
        : fogMetrics.distFromSetPath >= 2
          ? '192, 132, 252'
          : '34, 211, 238';
      mistGrad.addColorStop(1, `rgba(${veilRgb}, ${mistPulse.toFixed(2)})`);
      g.fillStyle = mistGrad;
      g.fillRect(0, 0, SCREEN_W, SCREEN_H);
      g.restore();
    }
    return;
  }

  const activeNode = state.fogGraph?.nodes?.[state.room];
  if (!activeNode) return;

  const hasLantern = hasPoeLanternGuidance(state);

  g.save();

  // If inside an Æther Loop node, render a peripheral Æther mist veil scaled by depth (1 .. clvl+1)
  if (activeNode.nodeType === 'loop') {
    const maxDepth = Math.max(
      2,
      activeNode.loopMaxDepth || state.fogGraph?.loopMaxDepth || (state.level || 1) + 1
    );
    const loopDepth = Math.max(
      1,
      Math.min(maxDepth, state.fogGraph?.loopDepth || activeNode.loopDepth || 1)
    );
    const depthRatio = loopDepth / maxDepth;
    const baseMist = 0.12 + depthRatio * 0.24;
    const mistPulse = baseMist + 0.05 * Math.sin(state.t * (2.0 + depthRatio * 1.8));
    const innerR = SCREEN_W * Math.max(0.12, 0.28 - depthRatio * 0.14);
    const mistGrad = g.createRadialGradient(
      SCREEN_W * 0.5,
      SCREEN_H * 0.5,
      innerR,
      SCREEN_W * 0.5,
      SCREEN_H * 0.5,
      SCREEN_W * 0.68
    );
    mistGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    const veilRgb =
      loopDepth >= maxDepth
        ? '244, 63, 94'
        : loopDepth >= 2
          ? '192, 132, 252'
          : '34, 211, 238';
    mistGrad.addColorStop(1, `rgba(${veilRgb}, ${mistPulse.toFixed(2)})`);
    g.fillStyle = mistGrad;
    g.fillRect(0, 0, SCREEN_W, SCREEN_H);
  }

  // Doorway Path Effect Rules:
  // 1. Inside an Æther Loop: path effect is applied ONLY to doorways where `increasesDensity` is true
  //    as a warning of increased Æther density in the next room/depth.
  // 2. Outside an Æther Loop (Safe room): the Poe Lamp reveals Æther Loop entrances (`isLoopEntrance`),
  //    but NEVER directs the player to any goals (`trueExitDir` is never highlighted).
  if (room) {
    const cardinalDirs: AetherCardinalDir[] = ['N', 'S', 'E', 'W'];
    const maxDepth = Math.max(
      2,
      activeNode.loopMaxDepth || state.fogGraph?.loopMaxDepth || (state.level || 1) + 1
    );
    g.save();
    g.translate(-camX, -camY);

    for (const dir of cardinalDirs) {
      const transInfo = getDoorwayAetherTransitionInfo(state, dir);
      const isLoopDensityWarning =
        activeNode.nodeType === 'loop' && transInfo.increasesDensity;
      const isPoeLoopEntranceReveal =
        activeNode.nodeType !== 'loop' && transInfo.isLoopEntrance && hasLantern;

      if (!isLoopDensityWarning && !isPoeLoopEntranceReveal) {
        continue;
      }

      const doorPos = getRoomDoorwayCenterPx(room, dir);
      const doorX = doorPos.x;
      const doorY = doorPos.y;
      const flowDx = dir === 'E' ? 1 : dir === 'W' ? -1 : 0;
      const flowDy = dir === 'S' ? 1 : dir === 'N' ? -1 : 0;
      const perpDx = -flowDy;
      const perpDy = flowDx;

      if (isLoopDensityWarning) {
        const nextDepth = transInfo.nextDepth;
        const moteCount = Math.min(11, 3 + nextDepth * 2);
        const rgb = nextDepth >= maxDepth ? '244, 63, 94' : '192, 132, 252';
        for (let i = 0; i < moteCount; i++) {
          const phase = (state.t * (0.75 + nextDepth * 0.16) + i * 0.19) % 1;
          const spread =
            ((i % 5) - 2) * 4.2 + Math.sin(state.t * (2.6 + nextDepth * 0.4) + i) * 2.2;
          const distFromDoor = (1 - phase) * Math.min(28, 12 + nextDepth * 3);
          const mx = doorX - flowDx * distFromDoor + perpDx * spread;
          const my = doorY - flowDy * distFromDoor + perpDy * spread;
          const alpha = Math.sin(phase * Math.PI) * Math.min(0.92, 0.44 + nextDepth * 0.1);
          const size = nextDepth >= maxDepth ? 2 : 1.5;

          // High-contrast obsidian rim + vivid aura + hot pinpoint core
          g.fillStyle = `rgba(2, 6, 23, ${(alpha * 0.85).toFixed(2)})`;
          g.fillRect(mx - 0.5, my - 0.5, size + 1, size + 1);
          g.fillStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
          g.fillRect(mx, my, size, size);
          g.fillStyle = `rgba(255, 251, 235, ${(alpha * 0.9).toFixed(2)})`;
          g.fillRect(mx + size * 0.25, my + size * 0.25, size * 0.5, size * 0.5);
        }
      } else if (isPoeLoopEntranceReveal) {
        // Poe Lamp reveals Æther Loop entrance in a Safe room (cyan-violet lantern resonance)
        const moteCount = 5;
        for (let i = 0; i < moteCount; i++) {
          const phase = (state.t * 0.85 + i * 0.21) % 1;
          const spread = ((i % 5) - 2) * 4.0 + Math.sin(state.t * 3 + i) * 1.8;
          const distFromDoor = (1 - phase) * 15;
          const mx = doorX - flowDx * distFromDoor + perpDx * spread;
          const my = doorY - flowDy * distFromDoor + perpDy * spread;
          const alpha = Math.sin(phase * Math.PI) * 0.68;

          g.fillStyle = `rgba(2, 6, 23, ${(alpha * 0.85).toFixed(2)})`;
          g.fillRect(mx - 0.5, my - 0.5, 2.5, 2.5);
          g.fillStyle =
            i % 2 === 0
              ? `rgba(34, 211, 238, ${alpha.toFixed(2)})`
              : `rgba(192, 132, 252, ${alpha.toFixed(2)})`;
          g.fillRect(mx, my, 1.5, 1.5);
          g.fillStyle = `rgba(255, 251, 235, ${(alpha * 0.85).toFixed(2)})`;
          g.fillRect(mx + 0.35, my + 0.35, 0.8, 0.8);
        }
      }
    }

    g.restore();
  }

  g.restore();
}

/**
 * Draws 1px outlined pixel text onto a 2D canvas context.
 * Supports optional `textAlign` and gracefully handles callers that pass an alignment string as the 6th argument.
 * Does not mutate `state: OrionState`.
 */
export function drawOutlinedCanvasText(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fillColor: string,
  outlineColorOrAlign: string = '#020617',
  textAlign?: CanvasTextAlign
): void {
  const isAlignArg =
    outlineColorOrAlign === 'center' ||
    outlineColorOrAlign === 'left' ||
    outlineColorOrAlign === 'right' ||
    outlineColorOrAlign === 'start' ||
    outlineColorOrAlign === 'end';
  const outlineColor = isAlignArg ? '#020617' : outlineColorOrAlign;
  const resolvedAlign =
    textAlign ?? (isAlignArg ? (outlineColorOrAlign as CanvasTextAlign) : undefined);

  const prevAlign = g.textAlign;
  if (resolvedAlign) {
    g.textAlign = resolvedAlign;
  }

  g.fillStyle = outlineColor;
  g.fillText(text, x - 1, y);
  g.fillText(text, x + 1, y);
  g.fillText(text, x, y - 1);
  g.fillText(text, x, y + 1);
  g.fillStyle = fillColor;
  g.fillText(text, x, y);

  if (resolvedAlign) {
    g.textAlign = prevAlign;
  }
}
