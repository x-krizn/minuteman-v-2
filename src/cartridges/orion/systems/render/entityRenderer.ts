/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  DIR_VECTORS,
  getVisibleTileBounds,
  resolveCompanionPoeColor,
  SCREEN_H,
  SCREEN_W,
  TILE_SIZE,
  Z_SCALE,
} from '../../constants';
import { getEnemyDefinition } from '../../database/enemies';
import { getWeaponDefinition } from '../../database/equipment';
import { getItemDefinition } from '../../database/items';
import { getCoinPickupSpriteBase64 } from '../../database/items/currency';
import { getTileDefinition } from '../../database/world';
import {
  isBediverePoeVeilActive,
  isBediverePoeVeilTile,
} from '../../database/world/global/biomes/general/tiles/desync_wall';
import {
  isEquipmentPickup,
  resolvePickupOrbVisual,
} from '../../database/world/global/biomes/general/tiles/prop_pack_atlas';
import {
  Base64SpriteConfig,
  BiomeDefinition,
  EnemyEntity,
  OrionDir,
  OrionState,
} from '../../types';
import { drawCompositePlayerMech } from '../playerSpriteSystem';
import {
  angleToCardinalFacing,
  evaluateDecoyAttackPhase,
} from '../combat/actionChoreography';
import { getPointVisibilityFactor } from './effectsRenderer';
import { drawEnemyEquipmentMounts25D } from './enemyEquipmentRenderer';
import { drawBase64Sprite } from './spriteAtlasCache';
import { drawClusterBiomeWall, isClusterSingleWallChar } from './worldRenderer';
import {
  DOODAD_CELLS,
  DOODADS_01_BASE64,
} from '../../database/world/global/biomes/general/tiles/doodads_atlas';
import { getVisibleBossReturnFlames } from '../world/bossFlameQueries';
import { getOrionGraphicsSettings } from '../graphicsSettingsStore';
import { selectScreenTopTargetEnemy } from '../targetHudSelection';

// ─── ACTOR GROUND-PLANE FOOT FACING INDICATOR ────────────────────────────────

/**
 * Resolves a smooth 3/4 diagonal facing (`SW`/`SE`/`NW`/`NE`) for enemies with 4-facing
 * `dirBase64Map` sprites so cardinal movement or attacks never flicker across axes.
 */
function resolveEnemySpriteFacingDir(
  e: EnemyEntity,
  state: OrionState,
  spriteCfg: Base64SpriteConfig | undefined,
  isWindupOrAttack: boolean
): OrionDir {
  if (!spriteCfg?.dirBase64Map) return e.dir;
  if (isWindupOrAttack && e.attackAngle !== undefined) {
    const ax = Math.cos(e.attackAngle);
    const ay = Math.sin(e.attackAngle);
    if (ay < 0) return ax < 0 ? 'NW' : 'NE';
    return ax < 0 ? 'SW' : 'SE';
  }
  if (e.dir === 'SW' || e.dir === 'SE' || e.dir === 'NW' || e.dir === 'NE') {
    return e.dir;
  }
  const refDx = Math.abs(e.vx || 0) > 1 ? e.vx || 0 : state.x - e.x;
  const refDy = Math.abs(e.vy || 0) > 1 ? e.vy || 0 : state.y - e.y;
  if (e.dir === 'N') return refDx < 0 ? 'NW' : 'NE';
  if (e.dir === 'S') return refDx < 0 ? 'SW' : 'SE';
  if (e.dir === 'W') return refDy < 0 ? 'NW' : 'SW';
  return refDy < 0 ? 'NE' : 'SE';
}

/**
 * Draws a crisp, 2.5D-foreshortened directional chevron around an actor's ground shadow
 * so facing direction is legible at a glance for the player, enemies, and NPCs.
 */
function drawActorFootFacingChevron(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  shadowRadius: number,
  color: string,
  coreColor: string,
  alpha: number = 0.88
): void {
  const ryScale = 0.52;
  const baseR = Math.max(5.5, shadowRadius + 1.8);
  const tipR = baseR + 3.4;
  const wingSpread = 0.42;

  const tipX = x + Math.cos(angle) * tipR;
  const tipY = y + Math.sin(angle) * tipR * ryScale;
  const leftX = x + Math.cos(angle - wingSpread) * baseR;
  const leftY = y + Math.sin(angle - wingSpread) * baseR * ryScale;
  const rightX = x + Math.cos(angle + wingSpread) * baseR;
  const rightY = y + Math.sin(angle + wingSpread) * baseR * ryScale;

  g.save();
  g.globalAlpha *= alpha;
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // High-contrast 1px dark backing so the chevron reads cleanly over water, stone, and FX
  g.strokeStyle = '#020617';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(leftX, leftY);
  g.lineTo(tipX, tipY);
  g.lineTo(rightX, rightY);
  g.stroke();

  // Crisp directional chevron stroke
  g.strokeStyle = color;
  g.lineWidth = 1.25;
  g.beginPath();
  g.moveTo(leftX, leftY);
  g.lineTo(tipX, tipY);
  g.lineTo(rightX, rightY);
  g.stroke();

  // Subtle ground arc hug on the forward hem of the shadow
  g.strokeStyle = color;
  g.globalAlpha *= 0.42;
  g.lineWidth = 0.9;
  g.beginPath();
  g.ellipse(x, y, baseR - 0.6, (baseR - 0.6) * ryScale, 0, angle - 0.55, angle + 0.55);
  g.stroke();

  // Bright tip pixel for razor-sharp heading readability
  g.globalAlpha = Math.min(1, alpha);
  g.fillStyle = coreColor;
  g.fillRect(Math.round(tipX - 0.5), Math.round(tipY - 0.5), 1.4, 1.4);
  g.restore();
}

// ─── DEPTH-SORTED ENTITY, PROP, PICKUP & PLAYER MECH RENDERER (LAYER 2) ──────

/**
 * Renders depth-sorted room props, pickups, enemies, and the composite player Mech
 * (including Main Hand [Right], Side Hand [Left], and Aux [Back] hardpoints).
 * Does not mutate `state: OrionState`.
 */
export function renderDepthSortedEntitiesAndProps(
  g: CanvasRenderingContext2D,
  room: string[] | undefined,
  activeBiome: BiomeDefinition,
  state: OrionState
): void {
  interface RenderItem {
    y: number;
    draw: () => void;
  }
  const renderQueue: RenderItem[] = [];
  const camX = state.camX || 0;
  const camY = state.camY || 0;

  if (room) {
    const { minTx, maxTx, minTy, maxTy } = getVisibleTileBounds(room, camX, camY, 3);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const rawChar = room[ty]?.[tx] || '.';
        const char =
          rawChar === '%' && isBediverePoeVeilTile(state, state.room, tx, ty)
            ? isBediverePoeVeilActive(state)
              ? 'P'
              : '.'
            : rawChar;
        const tile = getTileDefinition(char, state.biomeId);
        if (tile.propSprite || tile.renderProp25D || isClusterSingleWallChar(char)) {
          const sx = tx * TILE_SIZE + 8;
          const sy = ty * TILE_SIZE + 12;
          renderQueue.push({
            y: sy,
            draw: () => {
              const drewProp =
                drawBase64Sprite(g, tile.propSprite, sx, sy, state.t, {
                  defaultAnchor: 'bottom-center',
                }) ||
                (isClusterSingleWallChar(char) &&
                  drawClusterBiomeWall(
                    g,
                    room,
                    activeBiome,
                    tx,
                    ty,
                    tx * TILE_SIZE,
                    ty * TILE_SIZE,
                    state.t
                  ));
              if (!drewProp) {
                tile.renderProp25D?.(g, tx, ty, sx, sy, state);
              }
            },
          });
        }
      }
    }
  }

  for (const p of state.pickups) {
    if (
      p.x < camX - 48 ||
      p.x > camX + SCREEN_W + 48 ||
      p.y < camY - 48 ||
      p.y > camY + SCREEN_H + 48
    ) {
      continue;
    }
    renderQueue.push({
      y: p.y,
      draw: () => {
        const shadowR = Math.max(2, 5 * (1 - p.z / 60));
        g.fillStyle = 'rgba(0, 0, 0, 0.35)';
        g.beginPath();
        g.ellipse(p.x, p.y + 1, shadowR, shadowR * 0.5, 0, 0, Math.PI * 2);
        g.fill();

        const py = p.y - p.z * Z_SCALE;
        const bob = Math.sin(p.t * 5) * 2;
        const itemDef = p.itemId ? getItemDefinition(p.itemId) : undefined;
        const weaponDef = p.itemId ? getWeaponDefinition(p.itemId) : undefined;
        const pulse = 0.62 + 0.38 * Math.sin(state.t * 4.5 + p.id * 0.9);

        // 1. Scrap currency drops restore the native tiered coin / coin-bag sprites
        if (p.kind === 'scrap' || p.itemId === 'trade_coin') {
          const coinBase64 = getCoinPickupSpriteBase64(p.value);
          const drewCoin = drawBase64Sprite(
            g,
            {
              base64: coinBase64,
              cellWidth: 16,
              cellHeight: 16,
              renderWidth: 12,
              renderHeight: 12,
              anchor: 'bottom-center',
            },
            p.x,
            py + bob,
            state.t,
            { defaultAnchor: 'bottom-center' }
          );
          if (!drewCoin) {
            g.save();
            g.fillStyle = '#fbbf24';
            g.beginPath();
            g.arc(p.x, py - 4 + bob, 3, 0, Math.PI * 2);
            g.fill();
            g.restore();
          }
          return;
        }

        // 2. Equipment drops render with the new tier-color-coded 16x16 orb sprites
        if (isEquipmentPickup(p, itemDef, weaponDef)) {
          const orb = resolvePickupOrbVisual(p, itemDef, weaponDef);
          g.save();
          g.fillStyle = orb.glowColor;
          g.globalAlpha = orb.radiant ? 0.24 + pulse * 0.16 : 0.14 + pulse * 0.08;
          g.beginPath();
          g.arc(p.x, py - 5 + bob, orb.radiant ? 6.8 : 5.2, 0, Math.PI * 2);
          g.fill();
          if (orb.radiant) {
            g.strokeStyle = orb.glowColor;
            g.globalAlpha = 0.32 + pulse * 0.25;
            g.lineWidth = 0.9;
            g.beginPath();
            g.arc(p.x, py - 5 + bob, 7.2 + pulse * 1.1, 0, Math.PI * 2);
            g.stroke();
          }
          g.restore();

          const drewOrb = drawBase64Sprite(g, orb.sprite, p.x, py + bob, state.t, {
            defaultAnchor: 'bottom-center',
          });
          if (!drewOrb) {
            g.save();
            g.fillStyle = orb.glowColor;
            g.beginPath();
            g.arc(p.x, py - 5 + bob, 3.5, 0, Math.PI * 2);
            g.fill();
            g.restore();
          }
          return;
        }

        // 3. Non-equipment drops (gemstones, flasks, blueprints, quest relics/keys, repair kits)
        // preserve their dedicated item sprites with a subtle tinted backdrop.
        const fallbackColor = itemDef?.iconColor || p.color || '#77c7ff';
        if (itemDef?.iconSprite) {
          g.save();
          g.fillStyle = fallbackColor;
          g.globalAlpha = 0.12 + pulse * 0.08;
          g.beginPath();
          g.arc(p.x, py - 5 + bob, 5.0, 0, Math.PI * 2);
          g.fill();
          g.restore();

          const spriteCfg: Base64SpriteConfig = {
            ...itemDef.iconSprite,
            renderWidth: itemDef.iconSprite.renderWidth ?? 12,
            renderHeight: itemDef.iconSprite.renderHeight ?? 12,
            anchor: itemDef.iconSprite.anchor ?? 'bottom-center',
          };
          const drewItem = drawBase64Sprite(g, spriteCfg, p.x, py + bob, state.t, {
            defaultAnchor: 'bottom-center',
          });
          if (drewItem) {
            return;
          }
        }

        // Clean procedural fallback for generic repair kits, keys, or un-sprited drops
        g.save();
        if (p.kind === 'kit') {
          g.fillStyle = '#064e3b';
          g.fillRect(Math.round(p.x - 4), Math.round(py - 8 + bob), 8, 7);
          g.fillStyle = '#4ade80';
          g.fillRect(Math.round(p.x - 1), Math.round(py - 7 + bob), 2, 5);
          g.fillRect(Math.round(p.x - 2.5), Math.round(py - 5.5 + bob), 5, 2);
        } else if (p.kind === 'key') {
          g.fillStyle = '#fde047';
          g.beginPath();
          g.arc(p.x - 2, py - 5 + bob, 2.2, 0, Math.PI * 2);
          g.fill();
          g.fillRect(Math.round(p.x), Math.round(py - 6 + bob), 4, 1.5);
          g.fillRect(Math.round(p.x + 2.5), Math.round(py - 4.5 + bob), 1.5, 1.8);
        } else {
          g.fillStyle = fallbackColor;
          g.beginPath();
          g.moveTo(p.x, py - 9 + bob);
          g.lineTo(p.x + 3.5, py - 5 + bob);
          g.lineTo(p.x, py - 1 + bob);
          g.lineTo(p.x - 3.5, py - 5 + bob);
          g.closePath();
          g.fill();
        }
        g.restore();
      },
    });
  }

  for (const e of state.enemies) {
    renderQueue.push({
      y: e.y,
      draw: () => {
        const ey = e.y - e.z * Z_SCALE;
        const isHurt = e.hurt > 0;
        const isWindup = e.state === 'windup';
        const def = getEnemyDefinition(e.type);

        const rawVis = getPointVisibilityFactor(e.x, e.y, state, room);
        const visFactor =
          isHurt || (state.opticMarkTimer || 0) > 0
            ? Math.max(rawVis, 0.85)
            : rawVis;

        // Entities outside active light or occluded behind walls/trees are hidden in the abyss
        if (visFactor < 0.14) {
          return;
        }

        if (e.isSubmerged && def?.render25D) {
          const handledFullDraw = def.render25D(g, e, state, ey, isHurt, isWindup);
          if (handledFullDraw === true) return;
        }

        g.save();
        if (visFactor < 0.95) {
          g.globalAlpha = Math.max(0.18, Math.min(1, 0.1 + visFactor * 0.9));
        }

        const shadowR = Math.max(3, 8 * (1 - e.z / 60));
        g.fillStyle = 'rgba(0, 0, 0, 0.45)';
        g.beginPath();
        g.ellipse(e.x, e.y + 1, shadowR, shadowR * 0.5, 0, 0, Math.PI * 2);
        g.fill();

        // Crisp ground-plane directional foot chevron for all enemies & NPCs
        const entityFacingAngle =
          (e.state === 'windup' || e.state === 'attack') && e.attackAngle !== undefined
            ? e.attackAngle
            : Math.hypot(e.vx || 0, e.vy || 0) > 3.5
              ? Math.atan2(e.vy || 0, e.vx || 0)
              : (DIR_VECTORS[e.dir] || DIR_VECTORS.S).angle;
        const isCalmNpc = e.faction === 'npc' && e.npcDisposition !== 'feral';
        const isPoeEntity = e.type === 'bog_poe';
        const npcChevronColor =
          e.npcRoleId === 'cyclopse_vendor_custom'
            ? '#38bdf8'
            : e.npcRoleId === 'cyclopse_vendor_crafting'
              ? '#fb923c'
              : e.npcRoleId === 'cyclopse_vendor_magitech'
                ? '#c084fc'
                : e.npcRoleId === 'cyclopse_vendor_legendary'
                  ? '#fde047'
                  : '#7dd3fc';
        const footColor = isPoeEntity
          ? '#67e8f9'
          : isCalmNpc
            ? npcChevronColor
            : isWindup
              ? e.tacticalTellColor || '#fbbf24'
              : e.enraged || (e.bossPhase || 1) >= 2
                ? '#f87171'
                : '#fbbf24';
        const footCore = isCalmNpc || isPoeEntity ? '#f0f9ff' : '#fef9c3';
        drawActorFootFacingChevron(
          g,
          e.x,
          e.y + 1,
          entityFacingAngle,
          shadowR,
          footColor,
          footCore,
          isCalmNpc ? 0.72 : isWindup ? 0.95 : 0.82
        );

        // Readable Tactical Windup Tell Ring (Mend Flask channel vs offensive strike chevron)
        if (isWindup && e.type !== 'bog_poe') {
          const maxT = Math.max(0.05, e.stateMaxTimer || 0.7);
          const windupPct = Math.max(0, Math.min(1, 1 - e.stateTimer / maxT));
          if (e.isChannelingHeal) {
            const pulse = 0.5 + 0.5 * Math.sin(state.t * 14);
            const ringR = 11 + pulse * 1.5;
            g.save();
            g.strokeStyle = 'rgba(74, 222, 128, 0.32)';
            g.lineWidth = 1.2;
            g.beginPath();
            g.ellipse(e.x, e.y + 1, ringR, ringR * 0.54, 0, 0, Math.PI * 2);
            g.stroke();

            // Sweeping emerald channel progress arc (interrupt on hit)
            g.strokeStyle = windupPct > 0.78 ? '#dcfce7' : '#4ade80';
            g.globalAlpha = 0.85;
            g.lineWidth = 1.8;
            g.beginPath();
            g.arc(
              e.x,
              ey - 9,
              9.5,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * windupPct
            );
            g.stroke();
            g.restore();
          } else {
            const tellColor = e.tacticalTellColor || e.emissiveColor || '#fbbf24';
            const ringR = 14 - windupPct * 5;
            const strikeAng = e.attackAngle ?? Math.atan2(state.y - e.y, state.x - e.x);
            const tipDist = 11 + windupPct * 4;
            const tipX = e.x + Math.cos(strikeAng) * tipDist;
            const tipY = e.y + 1 + Math.sin(strikeAng) * tipDist * 0.65;
            const leftX = e.x + Math.cos(strikeAng - 0.38) * (tipDist - 4);
            const leftY = e.y + 1 + Math.sin(strikeAng - 0.38) * (tipDist - 4) * 0.65;
            const rightX = e.x + Math.cos(strikeAng + 0.38) * (tipDist - 4);
            const rightY = e.y + 1 + Math.sin(strikeAng + 0.38) * (tipDist - 4) * 0.65;

            g.save();
            g.strokeStyle = windupPct > 0.72 ? '#ffffff' : tellColor;
            g.globalAlpha = 0.45 + windupPct * 0.45;
            g.lineWidth = windupPct > 0.72 ? 1.5 : 1;
            g.beginPath();
            g.ellipse(e.x, e.y + 1, ringR, ringR * 0.52, 0, 0, Math.PI * 2);
            g.stroke();

            // Directional commit chevron along strike vector
            g.beginPath();
            g.moveTo(leftX, leftY);
            g.lineTo(tipX, tipY);
            g.lineTo(rightX, rightY);
            g.stroke();
            g.restore();
          }
        }

        // Exposed Recovery Punish-Window Cue (brief ground stance arc while enemy recovers)
        if (
          e.state === 'recovery' &&
          e.type !== 'bog_poe' &&
          e.faction !== 'npc' &&
          (e.stateTimer || 0) > 0.08
        ) {
          const recMax = Math.max(0.1, e.stateMaxTimer || 0.7);
          const recRatio = Math.max(0, Math.min(1, e.stateTimer / recMax));
          g.save();
          g.strokeStyle = '#fde68a';
          g.globalAlpha = 0.16 + recRatio * 0.28;
          g.lineWidth = 1;
          g.setLineDash([2, 2]);
          g.beginPath();
          g.ellipse(e.x, e.y + 1, 10, 5.2, 0, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        const spriteH = def?.sprite
          ? (def.sprite.renderHeight ?? def.sprite.cellHeight ?? 20) * (def.sprite.scale ?? 1)
          : 20;
        const isTallSprite = spriteH >= 28;
        const isMidSprite = !isTallSprite && spriteH >= 22;
        const bodyMidY =
          isTallSprite || isMidSprite ? ey - Math.round(spriteH * 0.5) : ey - 9;
        const barTopY =
          isTallSprite || isMidSprite ? ey - Math.round(spriteH + 3) : ey - 22;

        // Active physical shield guard barriers render in Pass B (`equipmentVfxRenderer`)

        drawEnemyEquipmentMounts25D(g, state, e, ey, 'behindBody', isHurt);

        const isBedivereHardHeat =
          e.type === 'bedivere_knight' &&
          e.bossTier === 'hard' &&
          (e.bossHeat || 0) >= (e.bossHeatMax || 115) * 0.5;
        const isCrimsonBossState = Boolean(
          def?.sprite && (e.enraged || (isBedivereHardHeat && (e.bossPhase || 1) >= 2))
        );
        const isCyanBossState = Boolean(
          def?.sprite &&
            !isCrimsonBossState &&
            ((e.type === 'percival_knight' && (e.bossPhase || 1) >= 2) ||
              (e.type === 'bedivere_knight' && (e.bossPhase || 1) >= 2))
        );
        const isGoldBossState = Boolean(
          def?.sprite &&
            !isCrimsonBossState &&
            !isCyanBossState &&
            e.type === 'tristan_knight' &&
            (e.bossPhase || 1) >= 2
        );

        // Phase 2 overdrive & shield-charging aura halo behind sprite bosses
        if (isCrimsonBossState || isCyanBossState || isGoldBossState) {
          const pulse = 0.5 + 0.5 * Math.sin(state.t * 8);
          g.save();
          g.fillStyle = isCrimsonBossState
            ? '#ef4444'
            : isCyanBossState
              ? '#38bdf8'
              : '#fbbf24';
          g.globalAlpha = (isCrimsonBossState ? 0.14 : 0.16) + pulse * 0.12;
          g.beginPath();
          g.ellipse(
            e.x,
            bodyMidY + 1,
            isTallSprite ? 12.5 + pulse * 1.5 : 9 + pulse,
            isTallSprite ? 15 + pulse * 1.5 : 10 + pulse,
            0,
            0,
            Math.PI * 2
          );
          g.fill();
          g.restore();
        }

        const spriteWindupPct = isWindup
          ? Math.max(0, Math.min(1, 1 - e.stateTimer / Math.max(0.05, e.stateMaxTimer || 0.72)))
          : 0;
        const spriteCrouchY =
          def?.sprite && isWindup
            ? Math.round(spriteWindupPct * (e.enraged || (e.bossPhase || 1) >= 2 ? 2 : 1))
            : 0;
        const spriteDir = resolveEnemySpriteFacingDir(
          e,
          state,
          def?.sprite,
          isWindup || e.state === 'attack'
        );
        const bossOutlineOverride = isCrimsonBossState
          ? Math.sin(state.t * 10) > 0
            ? '#ef4444'
            : '#f87171'
          : isCyanBossState
            ? Math.sin(state.t * 10) > 0
              ? '#38bdf8'
              : '#7dd3fc'
            : isGoldBossState
              ? Math.sin(state.t * 10) > 0
                ? '#fbbf24'
                : '#fde047'
              : undefined;

        const moveDelta = Math.hypot(e.x - (e.prevX ?? e.x), e.y - (e.prevY ?? e.y));
        const isSpriteMoving =
          moveDelta > 0.15 ||
          Math.hypot(e.vx || 0, e.vy || 0) > 6 ||
          (e.state === 'attack' && e.activeManeuverId === 'sarissa_charge');
        const animSpeedMult =
          e.type === 'bedivere_knight' && (e.bossPhase || 1) >= 2 ? 1.4 : 1.0;

        const drewEnemySprite = drawBase64Sprite(g, def?.sprite, e.x, ey + spriteCrouchY, state.t, {
          dir: spriteDir,
          stateName: e.state,
          isHurt,
          isMoving: isSpriteMoving,
          animSpeedMult,
          overrideOutlineColor: bossOutlineOverride,
          defaultAnchor: 'bottom-center',
        });

        if (!drewEnemySprite) {
          if (def?.render25D) {
            def.render25D(g, e, state, ey, isHurt, isWindup);
          } else {
            g.fillStyle = isHurt ? '#ffffff' : e.emissiveColor || '#64748b';
            g.fillRect(e.x - 5, ey - 14, 10, 14);
          }
        }

        drawEnemyEquipmentMounts25D(g, state, e, ey, 'inFrontOfBody', isHurt);

        // Fighting-Game / Souls Silhouette Flash-Frame Overlay on Enemy
        if ((e.flashTimer || 0) > 0) {
          const flashColor = e.flashColor || '#ffffff';
          const flashKind = e.flashKind || 'hit';
          const flashMax = Math.max(0.05, e.flashMaxTimer || 0.12);
          const flashRatio = Math.max(0, Math.min(1, (e.flashTimer || 0) / flashMax));
          const isStrobeWhite =
            (flashKind === 'sweet' || flashKind === 'stagger' || flashKind === 'shield_break') &&
            flashRatio > 0.55;

          g.save();
          g.globalAlpha = Math.min(0.88, 0.4 + flashRatio * 0.5);
          if (!drewEnemySprite || flashKind !== 'hit') {
            g.fillStyle = isStrobeWhite ? '#ffffff' : flashColor;
            if (!drewEnemySprite) {
              g.fillRect(e.x - 5, ey - 15, 10, 13);
            }
          }

          // Sweet-spot flares and shield/shield-break arcs render in Pass B (`equipmentVfxRenderer`)
          g.restore();
        }

        const gfxTargetBarMode = getOrionGraphicsSettings().targetHealthBarMode;
        const screenTopEnemyId =
          gfxTargetBarMode === 'screen_top'
            ? selectScreenTopTargetEnemy(state)?.id ?? null
            : null;
        if (
          screenTopEnemyId !== e.id &&
          (visFactor >= 0.45 || isHurt || state.lockedTargetId === e.id)
        ) {
          const barW = 16;
          g.fillStyle = '#000000';
          g.fillRect(e.x - barW / 2, barTopY, barW, 3);
          const maxInt = Math.max(1, e.frame?.maxIntegrity || 1);
          const framePct = Math.max(0, Math.min(1, (e.frame?.integrity ?? 0) / maxInt));
          g.fillStyle = e.npcDisposition === 'calm' ? '#7dd3fc' : '#8dd7ad';
          g.fillRect(e.x - barW / 2, barTopY, barW * framePct, 3);

          // Multi-bar boss phase pips (e.g. Sir Bedivere 2-bar 200+200 HP)
          if ((e.bossPhaseMaxBars || 1) > 1) {
            const totalBars = e.bossPhaseMaxBars || 2;
            const remainingBars = Math.max(0, Math.min(totalBars, e.bossPhaseBarsRemaining ?? totalBars));
            for (let b = 0; b < totalBars; b++) {
              const px = e.x + barW / 2 + 2 + b * 4;
              g.fillStyle = '#020617';
              g.fillRect(px - 0.5, barTopY - 0.5, 3.5, 4);
              g.fillStyle = b < remainingBars ? '#67e8f9' : '#334155';
              g.fillRect(px, barTopY, 2.5, 3);
            }
          }

          // Thin Class II Energy Shield indicator bar above HP (cyan active/charging, muted slate in standby, red on break)
          if (
            (e.shields?.mode === 'advanced_energy' || e.shields?.type === 'energy') &&
            (e.shields?.maxCapacity ?? 0) > 0 &&
            e.type !== 'bog_poe'
          ) {
            const sPct = Math.max(0, Math.min(1, (e.shields?.capacity ?? 0) / e.shields.maxCapacity));
            g.fillStyle = '#020617';
            g.fillRect(e.x - barW / 2, barTopY - 3, barW, 2);
            const sColor =
              e.shields?.overloaded || e.shields?.energyPhase === 'cooldown'
                ? '#ef4444'
                : '#38bdf8';
            g.fillStyle = sColor;
            g.fillRect(e.x - barW / 2, barTopY - 3, barW * sPct, 2);
          }
        }

        if (state.lockedTargetId === e.id) {
          const pulse = Math.max(4, (isTallSprite ? 13 : 9) + Math.sin(state.t * 8) * 1.5);
          g.strokeStyle = '#38bdf8';
          g.lineWidth = 1.2;
          g.beginPath();
          g.arc(e.x, bodyMidY, pulse, 0, Math.PI * 2);
          g.stroke();

          g.fillStyle = '#fbbf24';
          g.fillRect(e.x - pulse - 1, bodyMidY - pulse, 3, 1);
          g.fillRect(e.x + pulse - 2, bodyMidY - pulse, 3, 1);
          g.fillRect(e.x - pulse - 1, bodyMidY + pulse, 3, 1);
          g.fillRect(e.x + pulse - 2, bodyMidY + pulse, 3, 1);
        }

        // Enemy forward charge slipstream chevrons render in Pass B (`equipmentVfxRenderer`)

        // §8 Player Legibility: Distinct visible outcome ring for Shrugged-Off / Flinch / Stagger / Knockback / Knockdown
        if ((e.knockdownTimer || 0) > 0) {
          g.save();
          g.strokeStyle = '#e879f9';
          g.lineWidth = 2.0;
          g.globalAlpha = 0.92;
          g.beginPath();
          g.ellipse(e.x, ey + 1, 10, 4.5, 0, 0, Math.PI * 2);
          g.stroke();
          g.fillStyle = '#f5d0fe';
          g.fillRect(
            e.x - 6,
            barTopY - 4,
            Math.max(2, 12 * Math.min(1, (e.knockdownTimer || 0) / 1.1)),
            2
          );
          g.restore();
        } else if ((e.lastInertiaOutcomeTimer || 0) > 0 && e.lastInertiaOutcome) {
          g.save();
          const outColor =
            e.lastInertiaOutcome === 'none'
              ? '#94a3b8'
              : e.lastInertiaOutcome === 'flinch'
                ? '#fde047'
                : e.lastInertiaOutcome === 'stagger'
                  ? '#fb923c'
                  : e.lastInertiaOutcome === 'knockdown'
                    ? '#e879f9'
                    : '#f43f5e';
          g.strokeStyle = outColor;
          g.lineWidth = e.lastInertiaOutcome === 'none' ? 1.4 : 1.8;
          g.globalAlpha = Math.min(0.9, (e.lastInertiaOutcomeTimer || 0) * 1.6);
          g.beginPath();
          g.arc(e.x, ey - 8, e.lastInertiaOutcome === 'none' ? 9 : 11, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        g.restore();
      },
    });
  }

  // Boss-Defeat Blue Return-to-Entrance Campfires (exact Campfire asset + animated blue flame)
  for (const flame of getVisibleBossReturnFlames(state)) {
    renderQueue.push({
      y: flame.y,
      draw: () => {
        const t = state.t || 0;
        const fx = Math.round(flame.x);
        const fy = Math.round(flame.y);
        const tx = Math.floor(flame.x / TILE_SIZE);
        const ty = Math.floor(flame.y / TILE_SIZE);
        const baseFireY = fy + 1;
        const sway = Math.sin(t * 10 + tx) * 1.1;
        const stretch = Math.sin(t * 14 + ty) * 1.2;
        const pulse = 0.65 + Math.sin(t * 6.5) * 0.25;

        g.save();
        // Crisp 1x pixel-art charred soot ring & ground shadow matching Æther Campfires
        g.fillStyle = 'rgba(2, 6, 23, 0.55)';
        g.fillRect(fx - 6, fy - 5, 12, 11);
        g.fillStyle = 'rgba(15, 23, 42, 0.45)';
        g.fillRect(fx - 7, fy - 3, 14, 7);

        g.fillStyle = 'rgba(0, 0, 0, 0.42)';
        g.beginPath();
        g.ellipse(fx, fy + 1, 7.5, 3, 0, 0, Math.PI * 2);
        g.fill();

        // Canonical Campfire log-ring sprite (DOODAD_CELLS.CAMPFIRE_UNLIT)
        drawBase64Sprite(
          g,
          {
            base64: DOODADS_01_BASE64,
            cellWidth: 16,
            cellHeight: 16,
            col: DOODAD_CELLS.CAMPFIRE_UNLIT.col,
            row: DOODAD_CELLS.CAMPFIRE_UNLIT.row,
            renderWidth: 16,
            renderHeight: 16,
            anchor: 'bottom-center',
          },
          fx,
          fy + 7,
          t
        );

        // Cool azure ground firelight halo
        g.fillStyle = `rgba(56, 189, 248, ${(pulse * 0.38).toFixed(2)})`;
        g.beginPath();
        g.arc(fx, baseFireY - 2, 6.5, 0, Math.PI * 2);
        g.fill();

        // Outer cobalt-blue flame tongue (matching campfire geometry)
        g.fillStyle = '#0284c7';
        g.beginPath();
        g.moveTo(fx - 4, baseFireY + 1);
        g.lineTo(fx + sway, baseFireY - 7 - stretch);
        g.lineTo(fx + 4, baseFireY + 1);
        g.closePath();
        g.fill();

        // Mid vibrant sky-blue flame tongue
        g.fillStyle = '#38bdf8';
        g.beginPath();
        g.moveTo(fx - 3, baseFireY + 1);
        g.lineTo(fx - sway * 0.6, baseFireY - 5 - stretch * 0.6);
        g.lineTo(fx + 3, baseFireY + 1);
        g.closePath();
        g.fill();

        // Bright ice-blue & white core
        g.fillStyle = '#bae6fd';
        g.fillRect(Math.round(fx - 1.5), Math.round(baseFireY - 3), 3, 3);
        g.fillStyle = '#f0f9ff';
        g.fillRect(Math.round(fx - 0.5), Math.round(baseFireY - 2), 1, 2);

        // Rising blue ember sparks
        for (let i = 0; i < 2; i++) {
          const sparkCycle = (t * 1.8 + i * 0.5) % 1;
          const sparkX = fx + Math.sin(t * 5 + i * 3.1) * 3;
          const sparkY = baseFireY - 4 - sparkCycle * 8;
          g.fillStyle = i === 0 ? '#7dd3fc' : '#e0f2fe';
          g.globalAlpha = Math.max(0, 1 - sparkCycle);
          g.fillRect(Math.round(sparkX), Math.round(sparkY), 1, 1);
        }
        g.restore();
      },
    });
  }

  if (state.flags?.poe_state === 'companion' && state.poeCompanion) {
    const comp = state.poeCompanion;
    renderQueue.push({
      y: comp.y + 1,
      draw: () => {
        const poeStyle = resolveCompanionPoeColor(state);
        const cz = comp.z || 8;
        const cy = comp.y - cz * Z_SCALE;
        const pulse = Math.sin(state.t * (comp.hoveringObjective ? 7.5 : 4.2));

        // Soft shadow on bog ground + subtle facing chevron
        g.save();
        g.fillStyle = 'rgba(0, 0, 0, 0.32)';
        g.beginPath();
        g.ellipse(comp.x, comp.y + 1, 3.5, 1.8, 0, 0, Math.PI * 2);
        g.fill();
        const poeAng =
          Math.hypot(comp.vx || 0, comp.vy || 0) > 2
            ? Math.atan2(comp.vy || 0, comp.vx || 0)
            : (DIR_VECTORS[state.dir] || DIR_VECTORS.S).angle;
        drawActorFootFacingChevron(
          g,
          comp.x,
          comp.y + 1,
          poeAng,
          4.0,
          poeStyle.hexColor,
          poeStyle.coreHexColor,
          0.65
        );

        // If hovering over an objective, draw a subtle beckoning ring around the objective tile
        if (
          comp.hoveringObjective &&
          comp.objectiveX !== undefined &&
          comp.objectiveY !== undefined
        ) {
          g.save();
          g.strokeStyle = poeStyle.hexColor;
          g.globalAlpha = 0.32 + 0.18 * pulse;
          g.lineWidth = 1;
          g.beginPath();
          g.ellipse(
            comp.objectiveX,
            comp.objectiveY + 2,
            7 + pulse * 1.5,
            3.5 + pulse * 0.7,
            0,
            0,
            Math.PI * 2
          );
          g.stroke();
          g.restore();
        }

        // Outer translucent gemstone aura
        const outerR = (comp.hoveringObjective ? 6.2 : 5.0) + pulse * 0.8;
        g.globalAlpha = comp.hoveringObjective ? 0.38 : 0.28;
        g.fillStyle = poeStyle.hexColor;
        g.beginPath();
        g.arc(comp.x, cy, outerR, 0, Math.PI * 2);
        g.fill();

        // Mid glowing orb body (matches highest Pilot Skill gemstone color)
        const midR = (comp.hoveringObjective ? 3.6 : 3.1) + pulse * 0.35;
        g.globalAlpha = 0.92;
        g.fillStyle = poeStyle.hexColor;
        g.beginPath();
        g.arc(comp.x, cy, midR, 0, Math.PI * 2);
        g.fill();

        // Bright inner core
        g.globalAlpha = 1.0;
        g.fillStyle = poeStyle.coreHexColor;
        g.beginPath();
        g.arc(comp.x, cy - 0.3, 1.5, 0, Math.PI * 2);
        g.fill();

        // Tiny orbiting wisp motes
        const moteCount = comp.hoveringObjective ? 3 : 2;
        const moteSpeed = comp.hoveringObjective ? 6.4 : 3.6;
        for (let i = 0; i < moteCount; i++) {
          const ang = state.t * moteSpeed + (i * Math.PI * 2) / moteCount;
          const mx = comp.x + Math.cos(ang) * (outerR + 1.2);
          const my = cy + Math.sin(ang) * (outerR * 0.65);
          g.fillStyle = i % 2 === 0 ? poeStyle.coreHexColor : poeStyle.hexColor;
          g.fillRect(Math.round(mx), Math.round(my), 1.5, 1.5);
        }

        g.restore();
      },
    });
  }

  renderQueue.push({
    y: state.y,
    draw: () => {
      const isFalling = Boolean(state.isFallingIntoPit || state.z < 0);
      const scale = isFalling ? Math.max(0.15, 1 + state.z / 45) : 1.0;
      const alpha = isFalling ? Math.max(0, 1 + state.z / 40) : 1.0;
      const stealthRemaining = Math.max(
        state.darkMatterConcealmentTimer || 0,
        state.skillActiveTimers?.['util_cloak'] || 0
      );
      const isPlayerStealthed = stealthRemaining > 0;

      if (!isFalling && state.z >= 0) {
        const shadowR = Math.max(3, 7 * (1 - state.z / 60));
        g.fillStyle = isPlayerStealthed
          ? 'rgba(192, 132, 252, 0.22)'
          : 'rgba(0, 0, 0, 0.45)';
        g.beginPath();
        g.ellipse(state.x, state.y + 1, shadowR, shadowR * 0.45, 0, 0, Math.PI * 2);
        g.fill();

        const playerFacingAngle =
          Math.hypot(state.faceX || 0, state.faceY || 0) > 0.05
            ? Math.atan2(state.faceY, state.faceX)
            : (DIR_VECTORS[state.dir] || DIR_VECTORS.S).angle;
        const isPlayerActing =
          state.skillTellTimer > 0 || state.skillActionTimer > 0 || Boolean(state.isChargingBow);
        const playerChevronColor = isPlayerStealthed
          ? '#c084fc'
          : isPlayerActing
            ? '#fde047'
            : '#38bdf8';
        const playerChevronCore = isPlayerStealthed
          ? '#f5d0fe'
          : isPlayerActing
            ? '#ffffff'
            : '#e0f2fe';
        drawActorFootFacingChevron(
          g,
          state.x,
          state.y + 1,
          playerFacingAngle,
          shadowR,
          playerChevronColor,
          playerChevronCore,
          isPlayerStealthed ? 0.65 : 0.94
        );
      }

      const py = state.y - state.z * Z_SCALE;

      if (state.lockedTargetId !== null && !isFalling) {
        const lockedEnemy = state.enemies.find((en) => en.id === state.lockedTargetId);
        if (lockedEnemy) {
          g.strokeStyle = isPlayerStealthed
            ? 'rgba(192, 132, 252, 0.35)'
            : 'rgba(56, 189, 248, 0.28)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(state.x, py - 8);
          g.lineTo(lockedEnemy.x, lockedEnemy.y - lockedEnemy.z * Z_SCALE - 8);
          g.stroke();
        }
      }

      // Wake Stabilizer & Siege Dampening aura ticks render in Pass B (`equipmentVfxRenderer`)

      // Fading `Phase Echo` return afterimage ghost
      if (state.phaseEchoGhost && state.phaseEchoGhost.life > 0) {
        const ghost = state.phaseEchoGhost;
        const gAlpha = Math.max(0, Math.min(0.65, (ghost.life / Math.max(0.08, ghost.maxLife)) * 0.6));
        const gy = ghost.y - ghost.z * Z_SCALE;
        g.save();
        g.globalAlpha = gAlpha;
        drawCompositePlayerMech(g, state, ghost.x, gy, state.t, {
          dir: angleToCardinalFacing(ghost.facingAngle),
          overrideFrame: 3,
          poseOverride: {
            phase: 'idle',
            phasePct: 0,
            moveStyle: 'slash',
            isDecoy: true,
          },
        });
        g.strokeStyle = '#38bdf8';
        g.lineWidth = 1.0;
        g.beginPath();
        g.ellipse(ghost.x, gy - 1, 7, 2.8, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }

      // Tree 0 Line F (`Juxtaposition` / `Juxtaposed`) & `Refractive Afterimage` holographic decoys
      if (state.mobilityDecoys && state.mobilityDecoys.length > 0) {
        for (const decoy of state.mobilityDecoys) {
          if (decoy.hp <= 0 || decoy.remainingSec <= 0) continue;
          const dy = decoy.y - decoy.z * Z_SCALE;
          const decoyDir = angleToCardinalFacing(decoy.facingAngle || 0);
          const decoyPhase = evaluateDecoyAttackPhase(
            decoy.attackAnimTimer,
            decoy.attackAnimDuration
          );
          g.save();
          g.globalAlpha =
            decoy.decoyKind === 'afterimage'
              ? 0.48 + Math.sin(state.t * 22 + decoy.id) * 0.16
              : 0.6 + Math.sin(state.t * 14 + decoy.id) * 0.14;
          drawCompositePlayerMech(g, state, decoy.x, dy, state.t, {
            dir: decoyDir,
            poseOverride: {
              phase: decoyPhase.phase,
              phasePct: decoyPhase.phasePct,
              moveStyle: decoy.moveStyle || (decoy.weaponIsRanged ? 'volley' : 'slash'),
              isDecoy: true,
            },
          });
          g.restore();
        }
      }

      g.save();
      g.globalAlpha = alpha;
      if (scale < 1.0) {
        g.translate(state.x, py);
        g.scale(scale, scale);
        g.translate(-state.x, -py);
      }

      // Booster plumes, stealth meters, shield barriers, charge slipstreams & bow tension cues
      // render in Pass B (`equipmentVfxRenderer`) so they adapt to the active VFX style.
      drawCompositePlayerMech(g, state, state.x, py, state.t, {
        dir: state.dir,
        isAttacking: state.activeSkillSlot !== null && state.skillActionTimer > 0,
      });

      // §8 Player Legibility: Distinct visible outcome ring for Shrugged-Off / Flinch / Stagger / Knockback / Knockdown on Player
      if ((state.knockdownTimer || 0) > 0) {
        g.save();
        g.strokeStyle = '#e879f9';
        g.lineWidth = 2.0;
        g.globalAlpha = 0.92;
        g.beginPath();
        g.ellipse(state.x, py + 1, 11, 5, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      } else if ((state.lastInertiaOutcomeTimer || 0) > 0 && state.lastInertiaOutcome) {
        g.save();
        const pOutColor =
          state.lastInertiaOutcome === 'none'
            ? '#94a3b8'
            : state.lastInertiaOutcome === 'flinch'
              ? '#fde047'
              : state.lastInertiaOutcome === 'stagger'
                ? '#fb923c'
                : state.lastInertiaOutcome === 'knockdown'
                  ? '#e879f9'
                  : '#f43f5e';
        g.strokeStyle = pOutColor;
        g.lineWidth = state.lastInertiaOutcome === 'none' ? 1.5 : 1.9;
        g.globalAlpha = Math.min(0.92, (state.lastInertiaOutcomeTimer || 0) * 1.5);
        g.beginPath();
        g.arc(state.x, py - 8, state.lastInertiaOutcome === 'none' ? 10 : 12, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }

      g.restore();
    },
  });

  renderQueue.sort((a, b) => a.y - b.y);
  for (const item of renderQueue) {
    item.draw();
  }
}

/**
 * Renders a live 2.5D model preview of any registered enemy archetype (`enemyType`) at `(cx, cy)`
 * using the exact same `drawEnemyEquipmentMounts25D` + `drawBase64Sprite` / `def.render25D` pipeline
 * used on the battlefield, replacing placeholder circles in the Pilot Codex Bestiary.
 */
export function drawEnemyModelPreview(
  g: CanvasRenderingContext2D,
  enemyType: string,
  cx: number,
  cy: number,
  t: number = 0,
  state?: OrionState
): boolean {
  const def = getEnemyDefinition(enemyType);
  if (!def) return false;

  const syntheticEnemy: EnemyEntity = {
    id: -1,
    type: def.type,
    name: def.name,
    x: cx,
    y: cy,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    dir: 'S',
    state: 'idle',
    stateTimer: 0,
    stateMaxTimer: Math.max(0.1, def.tellDurationSec || 0.45),
    attackCd: 0,
    stun: 0,
    hurt: 0,
    t,
    emissiveColor: def.emissiveColor || '#f43f5e',
    faction: def.faction || 'hostile',
    damage: def.damage,
    damageType: def.damageType,
    speed: def.speed,
    baseWeight: 100,
    stability: 45,
    shields: {
      type: def.shields.type,
      capacity: def.shields.capacity,
      maxCapacity: def.shields.capacity,
      overloaded: false,
      overloadTimer: 0,
      rechargeDelay: 0,
    },
    armor: {
      type: def.armor.type,
      threshold: def.armor.threshold,
      rating: def.armor.rating,
      durability: def.armor.durability,
      maxDurability: def.armor.durability,
    },
    frame: {
      integrity: def.frameIntegrity,
      maxIntegrity: def.frameIntegrity,
      state: 'Operational',
    },
    isSubmerged: false,
    bossPhase: 1,
    equipmentLoadout: def.equipmentLoadout,
  };

  const previewState: OrionState = state
    ? ({
        ...state,
        x: cx,
        y: cy + 20,
        t,
      } as OrionState)
    : ({
        x: cx,
        y: cy + 20,
        z: 0,
        t,
        flags: {},
      } as unknown as OrionState);

  const previewSpriteH = def.sprite
    ? (def.sprite.renderHeight ?? def.sprite.cellHeight ?? 20) * (def.sprite.scale ?? 1)
    : 20;
  g.save();
  // Ground shadow directly beneath the enemy feet
  g.fillStyle = 'rgba(2, 6, 23, 0.58)';
  g.beginPath();
  g.ellipse(cx, cy + 1, previewSpriteH >= 28 ? 10 : 8, 3.6, 0, 0, Math.PI * 2);
  g.fill();

  drawEnemyEquipmentMounts25D(g, previewState, syntheticEnemy, cy, 'behindBody', false);

  const drewSprite = drawBase64Sprite(g, def.sprite, cx, cy, t, {
    dir: def.sprite?.dirBase64Map ? 'SE' : 'S',
    stateName: 'idle',
    isHurt: false,
    defaultAnchor: 'bottom-center',
  });

  if (!drewSprite) {
    if (def.render25D) {
      def.render25D(g, syntheticEnemy, previewState, cy, false, false);
    } else {
      g.fillStyle = syntheticEnemy.emissiveColor || '#f43f5e';
      g.fillRect(cx - 5, cy - 14, 10, 14);
    }
  }

  drawEnemyEquipmentMounts25D(g, previewState, syntheticEnemy, cy, 'inFrontOfBody', false);
  g.restore();
  return true;
}
