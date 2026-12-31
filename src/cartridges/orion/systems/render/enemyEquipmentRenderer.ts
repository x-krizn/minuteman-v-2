/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getDirFromVector } from '../../constants';
import { getEnemyEquipmentLoadout } from '../../database/enemies/belldor/enemyLoadouts';
import { CANONICAL_ARMS } from '../../database/equipment/arms';
import { CanonicalHardwareItemDefinition } from '../../database/equipment/chassis_hardware';
import { CANONICAL_HEAD_OPTICS } from '../../database/equipment/head';
import {
  CANONICAL_FRAME_PLATING,
  FramePlatingDefinition,
} from '../../database/equipment/plating';
import {
  classifyWeaponCombatArchetype,
  getWeaponDefinition,
} from '../../database/equipment/weapons';
import { GEMSTONE_REGISTRY } from '../../database/items/gemstones';
import {
  EnemyEntity,
  EnemyEquipmentLoadout,
  GemId,
  OrionState,
  WeaponDefinition,
} from '../../types';
import {
  ActionPhase,
  computeMovePose25D,
  resolveEnemyManeuverMoveStyle,
} from '../combat/actionChoreography';
import {
  finalizeHardpointProjection25D,
  isRenderableWeaponMount,
  resolveClassBaseProjection25D,
  resolveEquipmentCellGripPivot,
  toCardinalFacing,
} from '../playerSpriteSystem';
import {
  getBase64Image,
  getOutlinedSpriteCanvas,
  resolveSpriteStripSliceCoords,
} from './spriteAtlasCache';

const ENEMY_WEAPON_OUTLINE_COLOR = '#05070a';

const CREATURE_ENEMY_TYPES = new Set<string>([
  'bog_crawler',
  'bog_wurm',
  'bog_wurm_queen',
  'bog_wurm_hivelord',
]);

const FLOATING_AUX_WEAPON_IDS = new Set<string>([
  'ti350_radiant_corona',
  'cl150_ward_mote',
  'shield_09_rhom',
  'vx10_eclipse_disc',
]);

/**
 * Equipment- and gemstone-derived visual color palette for a battlefield enemy or boss.
 * Ensures every enemy's chassis, armor trim, helm/visor, and creature carapace matches its live loadout.
 */
export interface EnemyEquipmentPalette {
  /** Primary chassis / armor / carapace base color */
  baseArmor: string;
  /** Secondary trim / mantle / crest highlight color */
  trim: string;
  /** Darker greaves / under-plate / base coil color */
  legs: string;
  /** Pauldron / arm plate color */
  arm: string;
  /** Gauntlet cuff / wrist trim color */
  cuff: string;
  /** Helmet dome / head carapace color */
  helm: string;
  /** Helmet crest / crown accent color */
  crest: string;
  /** Reactor / visor / conduit emissive glow color */
  visorGlow: string;
  /** Primary socketed gemstone hex color */
  gemPrimary: string;
  /** Secondary socketed gemstone hex color */
  gemSecondary: string;
  /** Tertiary socketed gemstone hex color */
  gemTertiary: string;
  /** Bright inner core highlight derived from the primary socketed gemstone */
  gemCore: string;
  /** Canonical 9-column gemstone sprite index (`0..8`) for custom weapons */
  weaponGemColIndex: number;
  /** True when the enemy uses an organic creature silhouette rather than humanoid armor */
  isCreature: boolean;
  /** True for Mire Chieftain Gorgath (`bog_relic_boss_3` override on `orc_warrior`) */
  isGorgath: boolean;
  /** Matched canonical Frame Plating ID, if equipped */
  platingId: string | null;
}

/**
 * Resolved sprite slicing specification for a single enemy weapon hardpoint.
 */
export interface EnemyWeaponSlotRenderSpec {
  role: 'main' | 'side' | 'aux';
  weaponId: string;
  weaponDef: WeaponDefinition;
  /** Sprite strip column (`0..8`) passed to `resolveSpriteStripSliceCoords` */
  sliceCol: number;
  /** Sprite strip row (`0` for Custom gem-tinted, `12` for Magitech/Unique factory finish) */
  sliceRow: number;
  /** True when the asset uses its signature Magitech/Unique factory row (`row === 12`) */
  isFactoryMagitechRow: boolean;
}

/**
 * Complete equipment visual snapshot for an enemy entity (palette + Main/Side/Aux weapon specs).
 */
export interface EnemyEquipmentRenderSpec {
  loadout: EnemyEquipmentLoadout | null;
  palette: EnemyEquipmentPalette;
  slots: EnemyWeaponSlotRenderSpec[];
}

interface EnemyMountGeometry {
  halfW: number;
  bodyH: number;
  handY: number;
  auxY: number;
  scaleMult: number;
  isCreature: boolean;
}

/**
 * Resolves the canonical `EnemyEquipmentLoadout` attached to an enemy entity,
 * falling back to `getEnemyEquipmentLoadout(e.type, e.spawnKey)` if not yet attached.
 */
function resolveLiveEnemyLoadout(e: EnemyEntity): EnemyEquipmentLoadout | null {
  return e.equipmentLoadout || getEnemyEquipmentLoadout(e.type, e.spawnKey) || null;
}

/**
 * Finds the first matching hardware catalog entry present in an enemy loadout's `hardwareIds`.
 */
function findEquippedHardware<T extends { id: string }>(
  catalog: T[],
  hardwareIds: string[]
): T | undefined {
  for (const id of hardwareIds) {
    const match = catalog.find((item) => item.id === id);
    if (match) return match;
  }
  return undefined;
}

/**
 * Pure, stateless resolver that maps an enemy's equipped hardware (`CANONICAL_FRAME_PLATING`,
 * `CANONICAL_ARMS`, `CANONICAL_HEAD_OPTICS`) and socketed gemstones (`GEMSTONE_REGISTRY`)
 * into a unified visual palette for both body rendering and weapon tinting.
 */
export function resolveEnemyEquipmentPalette(e: EnemyEntity): EnemyEquipmentPalette {
  const loadout = resolveLiveEnemyLoadout(e);
  const hardwareIds = loadout?.hardwareIds || [];
  const isCreature = CREATURE_ENEMY_TYPES.has(e.type);
  const isGorgath = Boolean(e.spawnKey?.includes('bog_relic_boss_3'));

  const platingDef: FramePlatingDefinition | undefined = findEquippedHardware(
    CANONICAL_FRAME_PLATING,
    hardwareIds
  );
  const armsDef: CanonicalHardwareItemDefinition | undefined = findEquippedHardware(
    CANONICAL_ARMS,
    hardwareIds
  );
  const headDef: CanonicalHardwareItemDefinition | undefined = findEquippedHardware(
    CANONICAL_HEAD_OPTICS,
    hardwareIds
  );

  const gemIds = loadout?.socketedGemIds || [];
  const primaryGem = gemIds[0] ? GEMSTONE_REGISTRY[gemIds[0] as GemId] : undefined;
  const secondaryGem = gemIds[1] ? GEMSTONE_REGISTRY[gemIds[1] as GemId] : primaryGem;
  const tertiaryGem = gemIds[2] ? GEMSTONE_REGISTRY[gemIds[2] as GemId] : secondaryGem;

  const hasCopperHardware = hardwareIds.some((id) => id.includes('copper'));

  const platingTheme = platingDef?.spriteTheme;
  const armsTheme = armsDef?.spriteTheme;
  const headTheme = headDef?.spriteTheme;

  const baseArmor =
    platingTheme?.baseArmorColor ||
    (isCreature ? armsTheme?.shoulderColor || '#475569' : '#64748b');
  const trim =
    platingTheme?.trimColor ||
    (hasCopperHardware ? '#b45309' : armsTheme?.cuffColor || '#cbd5e1');
  const legs =
    platingTheme?.legColor ||
    (isCreature ? '#334155' : '#334155');
  const visorGlow =
    platingTheme?.reactorGlowColor ||
    headTheme?.helmColor ||
    primaryGem?.hexColor ||
    e.emissiveColor ||
    '#38bdf8';

  const arm = armsTheme?.armColor || baseArmor;
  const cuff = armsTheme?.cuffColor || trim;
  const helm = headTheme?.helmColor || baseArmor;
  const crest = headTheme?.crestColor || trim;

  if (e.type === 'bedivere_knight') {
    return {
      baseArmor: '#cbd5e1',
      trim: '#67e8f9',
      legs: '#475569',
      arm: '#e2e8f0',
      cuff: '#22d3ee',
      helm: '#f1f5f9',
      crest: '#22d3ee',
      visorGlow: '#67e8f9',
      gemPrimary: '#67e8f9',
      gemSecondary: '#e2e8f0',
      gemTertiary: '#22d3ee',
      gemCore: '#ecfeff',
      weaponGemColIndex: primaryGem?.colIndex ?? 0,
      isCreature: false,
      isGorgath: false,
      platingId: platingDef?.id || null,
    };
  }

  return {
    baseArmor,
    trim,
    legs,
    arm,
    cuff,
    helm,
    crest,
    visorGlow,
    gemPrimary: primaryGem?.hexColor || visorGlow,
    gemSecondary: secondaryGem?.hexColor || trim,
    gemTertiary: tertiaryGem?.hexColor || secondaryGem?.hexColor || trim,
    gemCore: primaryGem?.coreHexColor || '#f8fafc',
    weaponGemColIndex: primaryGem?.colIndex ?? 0,
    isCreature,
    isGorgath,
    platingId: platingDef?.id || null,
  };
}

/**
 * Resolves the exact strip slice `(sliceCol, sliceRow)` for a single enemy weapon slot:
 * - Magitech / Unique factory weapons (`hardpointSprite.row === 12`) keep their signature gilded/unique row `12`.
 * - Custom weapons (`hardpointSprite.row === 0`) tint to the enemy's primary socketed gemstone column (`0..8`).
 */
export function resolveEnemyWeaponRenderSpec(e: EnemyEntity): EnemyEquipmentRenderSpec {
  const loadout = resolveLiveEnemyLoadout(e);
  const palette = resolveEnemyEquipmentPalette(e);
  const slots: EnemyWeaponSlotRenderSpec[] = [];

  if (!loadout) {
    return { loadout: null, palette, slots };
  }

  const candidates: Array<{ role: 'main' | 'side' | 'aux'; id: string | null }> = [
    { role: 'main', id: loadout.mainWeaponId ?? null },
    { role: 'side', id: e.bossShieldDropped ? null : (loadout.sideWeaponId ?? null) },
    { role: 'aux', id: loadout.auxWeaponId ?? null },
  ];

  for (const cand of candidates) {
    if (!cand.id || !isRenderableWeaponMount(cand.id)) continue;
    const weaponDef = getWeaponDefinition(cand.id);
    if (!weaponDef) continue;
    const cfgRow = weaponDef.hardpointSprite?.row ?? 0;
    const isFactoryMagitechRow = cfgRow === 12;
    const sliceCol = isFactoryMagitechRow ? 0 : palette.weaponGemColIndex;
    const sliceRow = isFactoryMagitechRow ? 12 : 0;
    slots.push({
      role: cand.role,
      weaponId: cand.id,
      weaponDef,
      sliceCol,
      sliceRow,
      isFactoryMagitechRow,
    });
  }

  return { loadout, palette, slots };
}

/**
 * Resolves body dimensions, hand heights, and sprite scale multiplier for each enemy archetype
 * so weapon sprites lock cleanly onto humanoid hands or creature chitin anchors.
 */
function resolveEnemyMountGeometry(
  e: EnemyEntity,
  palette: EnemyEquipmentPalette
): EnemyMountGeometry {
  switch (e.type) {
    case 'orc_scout':
      return { halfW: 4.6, bodyH: 13, handY: 7.5, auxY: 9.8, scaleMult: 0.98, isCreature: false };
    case 'orc_warrior':
      return palette.isGorgath
        ? { halfW: 8.2, bodyH: 18, handY: 10.5, auxY: 13.5, scaleMult: 1.18, isCreature: false }
        : { halfW: 6.8, bodyH: 16, handY: 9.2, auxY: 11.8, scaleMult: 1.08, isCreature: false };
    case 'camelot_knight':
      return { halfW: 6.8, bodyH: 23, handY: 12.4, auxY: 18.8, scaleMult: 0.95, isCreature: false };
    case 'camelot_duelist_knight':
      return { halfW: 5.8, bodyH: 23, handY: 12.0, auxY: 18.4, scaleMult: 0.92, isCreature: false };
    case 'camelot_siege_knight':
      return { halfW: 7.2, bodyH: 23, handY: 12.0, auxY: 18.8, scaleMult: 0.96, isCreature: false };
    case 'percival_knight':
      return { halfW: 8.8, bodyH: 31, handY: 16.5, auxY: 25.0, scaleMult: 1.22, isCreature: false };
    case 'tristan_knight':
      return { halfW: 7.4, bodyH: 31, handY: 16.0, auxY: 24.5, scaleMult: 1.18, isCreature: false };
    case 'bors_knight':
      return { halfW: 9.5, bodyH: 31, handY: 16.0, auxY: 25.0, scaleMult: 1.24, isCreature: false };
    case 'bedivere_knight':
      return { halfW: 8.4, bodyH: 30, handY: 15.5, auxY: 23.5, scaleMult: 1.16, isCreature: false };
    case 'lady_of_the_lake':
      return { halfW: 6.8, bodyH: 20, handY: 11.6, auxY: 15.2, scaleMult: 1.12, isCreature: false };
    case 'bog_crawler':
      return { halfW: 7.2, bodyH: 10, handY: 5.4, auxY: 8.4, scaleMult: 0.86, isCreature: true };
    case 'bog_wurm':
      return { halfW: 7.0, bodyH: 16, handY: 10.6, auxY: 14.6, scaleMult: 0.92, isCreature: true };
    case 'bog_wurm_queen':
      return { halfW: 8.6, bodyH: 21, handY: 13.8, auxY: 20.0, scaleMult: 1.05, isCreature: true };
    case 'bog_wurm_hivelord':
      return { halfW: 11.2, bodyH: 27, handY: 17.2, auxY: 25.5, scaleMult: 1.22, isCreature: true };
    default:
      return { halfW: 5.5, bodyH: 15, handY: 8.5, auxY: 11.0, scaleMult: 1.0, isCreature: false };
  }
}

/**
 * Draws a single enemy weapon hardpoint using the canonical Base64 `hardpointSprite` strip,
 * 1px dark outline cache, gemstone/Magitech row slicing, and 2.5D projection transform.
 */
function drawEnemyWeaponSprite(
  g: CanvasRenderingContext2D,
  slot: EnemyWeaponSlotRenderSpec,
  palette: EnemyEquipmentPalette,
  mx: number,
  my: number,
  scaleMult: number,
  proj: ReturnType<typeof finalizeHardpointProjection25D>,
  options: {
    isHurt: boolean;
    isWindupGlint: boolean;
    isFloatingAura: boolean;
    auraColor: string;
  }
): void {
  if (
    !Number.isFinite(mx) ||
    !Number.isFinite(my) ||
    !Number.isFinite(scaleMult) ||
    scaleMult <= 0
  ) {
    return;
  }
  const spriteCfg = slot.weaponDef.hardpointSprite;
  if (!spriteCfg?.base64) return;
  const src = getBase64Image(spriteCfg.base64);
  if (!src) return;

  const cellW = spriteCfg.cellWidth || 16;
  const cellH = spriteCfg.cellHeight || 16;
  const srcW = 'naturalWidth' in src ? src.naturalWidth || src.width : src.width;
  const srcH = 'naturalHeight' in src ? src.naturalHeight || src.height : src.height;
  if (srcW <= 0 || srcH <= 0 || cellW <= 0 || cellH <= 0) return;

  const { srcX, srcY } = resolveSpriteStripSliceCoords(
    srcW,
    srcH,
    slot.sliceCol,
    slot.sliceRow,
    cellW,
    cellH
  );

  const outlineColor = options.isHurt ? '#ffffff' : ENEMY_WEAPON_OUTLINE_COLOR;
  const outlined = getOutlinedSpriteCanvas(
    spriteCfg.base64,
    src,
    srcX,
    srcY,
    cellW,
    cellH,
    outlineColor
  );
  if (!outlined || outlined.width <= 0 || outlined.height <= 0) return;

  const { gripCellX, gripCellY, scale: baseScale } = resolveEquipmentCellGripPivot(
    slot.weaponId,
    slot.weaponDef.equipmentRole,
    slot.role
  );
  const scale = baseScale * scaleMult;
  const destW = outlined.width * scale;
  const destH = outlined.height * scale;
  const drawX = -(gripCellX + 1) * scale;
  const drawY = -(gripCellY + 1) * scale;
  if (
    !Number.isFinite(destW) ||
    !Number.isFinite(destH) ||
    destW <= 0 ||
    destH <= 0 ||
    !Number.isFinite(proj.foreshortenScaleX) ||
    !Number.isFinite(proj.foreshortenScaleY) ||
    !Number.isFinite(proj.skewX) ||
    !Number.isFinite(proj.skewY) ||
    !Number.isFinite(proj.flipX) ||
    !Number.isFinite(proj.rotationRad)
  ) {
    return;
  }

  const prevSmoothing = g.imageSmoothingEnabled;
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(mx), Math.round(my));
  if (proj.foreshortenScaleX !== 1 || proj.foreshortenScaleY !== 1) {
    g.scale(proj.foreshortenScaleX, proj.foreshortenScaleY);
  }
  if (proj.skewX !== 0 || proj.skewY !== 0) {
    g.transform(1, proj.skewY, proj.skewX, 1, 0, 0);
  }
  if (proj.flipX !== 1) {
    g.scale(proj.flipX, 1);
  }
  if (proj.rotationRad !== 0) {
    g.rotate(proj.rotationRad);
  }
  if (proj.depthShadeAlpha > 0) {
    g.globalAlpha *= Math.max(0.74, 1 - proj.depthShadeAlpha * 0.6);
  }

  if (options.isWindupGlint) {
    g.shadowColor = '#fde047';
    g.shadowBlur = 4.5;
  } else if (options.isFloatingAura) {
    g.shadowColor = options.auraColor;
    g.shadowBlur = 4;
  }

  g.drawImage(
    outlined,
    0,
    0,
    outlined.width,
    outlined.height,
    drawX,
    drawY,
    destW,
    destH
  );

  // Subtle emissive highlight pass during late windup so lethal attacks telegraph cleanly on the weapon
  if (options.isWindupGlint) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.28;
    g.drawImage(
      outlined,
      0,
      0,
      outlined.width,
      outlined.height,
      drawX,
      drawY,
      destW,
      destH
    );
    g.restore();
  }

  g.restore();
  g.imageSmoothingEnabled = prevSmoothing;

  // Compact gauntlet / claw grip clasp over hand-held melee/bow hilts when facing camera
  if (!options.isFloatingAura && slot.role !== 'aux' && !palette.isCreature) {
    const arch = classifyWeaponCombatArchetype(slot.weaponDef, slot.weaponId);
    if (!arch.isShield) {
      const rx = Math.round(mx);
      const ry = Math.round(my);
      g.save();
      g.fillStyle = ENEMY_WEAPON_OUTLINE_COLOR;
      g.fillRect(rx - 2, ry - 2, 4, 4);
      g.fillStyle = options.isHurt ? '#ffffff' : palette.arm;
      g.fillRect(rx - 1, ry - 1, 2, 2);
      g.fillStyle = options.isHurt ? '#ffffff' : palette.cuff;
      g.fillRect(rx - 1, ry, 2, 1);
      g.restore();
    }
  }
}

/**
 * Renders an enemy's equipped **Main Hand**, **Side Hand / Shield**, and **Aux Dorsal Rig**
 * weapons using Orion's canonical pixel-art `hardpointSprite` strips and gemstone/Magitech palettes.
 *
 * Called twice per enemy in `entityRenderer.ts`:
 * 1. `pass === 'behindBody'` immediately before `def.render25D(...)`
 * 2. `pass === 'inFrontOfBody'` immediately after `def.render25D(...)`
 *
 * Does not mutate `state: OrionState` or `e: EnemyEntity`.
 */
export function drawEnemyEquipmentMounts25D(
  g: CanvasRenderingContext2D,
  state: OrionState,
  e: EnemyEntity,
  ey: number,
  pass: 'behindBody' | 'inFrontOfBody',
  isHurt: boolean = false
): void {
  if (e.isSubmerged) return;
  if (e.type === 'bog_poe') return;
  if (e.faction === 'npc' && e.npcDisposition !== 'feral') return;
  if (!Number.isFinite(e.x) || !Number.isFinite(ey)) return;

  const spec = resolveEnemyWeaponRenderSpec(e);
  if (spec.slots.length === 0) return;

  const { palette, slots } = spec;
  const geom = resolveEnemyMountGeometry(e, palette);

  const isWindup = e.state === 'windup';
  const isAttack = e.state === 'attack';
  const isRecovery = e.state === 'recovery';
  const isChannelingFlask = Boolean(e.isChannelingHeal && isWindup);
  const maxT = Math.max(0.05, e.stateMaxTimer || 0.72);
  const windupPct = isWindup ? Math.max(0, Math.min(1, 1 - e.stateTimer / maxT)) : 0;
  const attackPct = isAttack ? Math.max(0, Math.min(1, 1 - e.stateTimer / Math.max(0.08, maxT))) : 0;
  const recoveryLerp = isAttack ? (attackPct > 0.6 ? 1 - (attackPct - 0.6) / 0.4 : 1.0) : 0;

  const isGuarding =
    (e.activeGuardTimer || 0) > 0 && !isChannelingFlask && e.state !== 'recovery';
  const mId = e.activeManeuverId || '';
  const isShieldCharge = mId === 'shield_charge';
  const isAuxVolley = mId === 'aux_volley' || mId === 'corona_pulse';
  const isBowAttack =
    e.type === 'orc_scout' && !isChannelingFlask && (isWindup || isAttack);

  // Align facing cleanly to active attack angle during windup/attack so weapons point along the strike
  const effectiveDir =
    (isWindup || isAttack) &&
    typeof e.attackAngle === 'number' &&
    Number.isFinite(e.attackAngle)
      ? getDirFromVector(Math.cos(e.attackAngle), Math.sin(e.attackAngle))
      : e.dir;
  const cardinalDir = toCardinalFacing(effectiveDir);
  const isNorth = cardinalDir === 'N';
  const isSouth = cardinalDir === 'S';
  const isEast = cardinalDir === 'E';
  const isWest = cardinalDir === 'W';
  const isNS = isNorth || isSouth;

  // Match body posture vertical offsets (kneel, crouch, levitation rise, wurm rear-up)
  let bodyShiftY = 0;
  if (e.type === 'orc_scout') {
    bodyShiftY = isWindup && !isChannelingFlask ? 2 : isRecovery ? 1 : 0;
  } else if (e.type === 'lady_of_the_lake') {
    bodyShiftY = isWindup ? -Math.round(windupPct * 4) : 0;
  } else if (e.type === 'bog_wurm') {
    bodyShiftY = isWindup ? -4 * windupPct : isAttack ? 2 : 0;
  } else if (e.type === 'bog_wurm_queen') {
    bodyShiftY = isWindup ? -5 * windupPct : isAttack ? 2 : 0;
  } else if (e.type === 'bog_wurm_hivelord') {
    bodyShiftY = isWindup ? -6 * windupPct : isAttack ? 3 : 0;
  } else if (isWindup) {
    bodyShiftY = Math.round(windupPct * 2);
  } else if (isRecovery) {
    bodyShiftY = 1;
  }

  const idleBob = Math.sin(state.t * 3.2 + e.id * 1.37) * 0.45;

  for (const slot of slots) {
    // While Orc Scout raises the emerald Demantoid Mend Flask overhead, keep only dorsal Aux quiver visible
    if (isChannelingFlask && slot.role !== 'aux') continue;

    const arch = classifyWeaponCombatArchetype(slot.weaponDef, slot.weaponId);
    const isShield = arch.isShield;
    const isBow = arch.isBow;
    const isMelee = slot.weaponDef.equipmentRole === 'melee';
    const isRanged = slot.weaponDef.equipmentRole === 'ranged' && !isBow;
    const intrinsicAngle = isMelee ? -0.785 : isRanged ? -0.38 : 0;

    // ─── 1. AUX DORSAL RIG ─────────────────────────────────────────────────
    if (slot.role === 'aux') {
      const auxPass: 'behindBody' | 'inFrontOfBody' = isNorth ? 'inFrontOfBody' : 'behindBody';
      if (auxPass !== pass) continue;

      const isFloatingHalo = FLOATING_AUX_WEAPON_IDS.has(slot.weaponId);
      const floatBob = isFloatingHalo
        ? Math.sin(state.t * 4.2 + e.id * 0.9) * 1.3
        : 0;
      const auxRecoilY =
        isAuxVolley && isAttack
          ? -1.8 * recoveryLerp
          : isAuxVolley && isWindup
            ? 0.8 * windupPct
            : 0;

      const bx = isNorth
        ? e.x
        : isEast
          ? e.x - geom.halfW * 0.58
          : isWest
            ? e.x + geom.halfW * 0.58
            : e.x - geom.halfW * 0.32;
      const by =
        ey -
        geom.auxY +
        bodyShiftY +
        floatBob +
        auxRecoilY +
        (isFloatingHalo && geom.isCreature ? -1.8 : 0);

      const auxBaseProj = resolveClassBaseProjection25D(
        slot.weaponDef,
        arch,
        'aux',
        cardinalDir,
        false
      );
      const auxProj = finalizeHardpointProjection25D(auxBaseProj, intrinsicAngle);

      drawEnemyWeaponSprite(
        g,
        slot,
        palette,
        bx,
        by,
        geom.scaleMult * (isFloatingHalo ? 1.08 : 0.96),
        auxProj,
        {
          isHurt,
          isWindupGlint: isAuxVolley && isWindup && windupPct > 0.5,
          isFloatingAura: isFloatingHalo,
          auraColor: palette.visorGlow,
        }
      );
      continue;
    }

    // ─── 2. SIDE HAND / PHYSICAL SHIELD / BOW / OFF-HAND ───────────────────
    if (slot.role === 'side') {
      const sideInFront =
        isSouth ||
        isWest ||
        (isShield && (isGuarding || isShieldCharge)) ||
        (isBow && isBowAttack && !isNorth);
      const sidePass: 'behindBody' | 'inFrontOfBody' = sideInFront
        ? 'inFrontOfBody'
        : 'behindBody';
      if (sidePass !== pass) continue;

      const sideBaseProj = resolveClassBaseProjection25D(
        slot.weaponDef,
        arch,
        'side',
        cardinalDir,
        isGuarding || isShieldCharge
      );

      let sideThrust = 0;
      let sideLiftY = 0;
      let sideRot = 0;
      let sideLateralX = 0;

      const enemySideStyle = resolveEnemyManeuverMoveStyle(mId, {
        isSpearOrPolearm: arch.isSpearOrPolearm,
        isShield,
        isBluntOrStaff: arch.isBluntOrStaff,
        isImpactOrAxe: arch.isImpactOrAxe,
        isMelee,
        isRanged: isRanged || isBow,
      });
      const sidePhase: ActionPhase = isWindup
        ? 'windup'
        : isAttack
          ? 'attack'
          : isRecovery
            ? 'recovery'
            : 'idle';
      const sidePhasePct = isWindup ? windupPct : isAttack ? attackPct : isRecovery ? 0.45 : 0;

      if (isShield && (isGuarding || isShieldCharge)) {
        if (isShieldCharge && (isWindup || isAttack)) {
          const chargePose = computeMovePose25D({
            style: 'bash',
            phase: sidePhase,
            phasePct: sidePhasePct,
            swingParity: 1,
            cardinalDir,
            role: 'enemy_side',
          });
          sideThrust = chargePose.thrustOffset;
          sideLiftY = -1.2 + chargePose.slamDropY;
          sideRot = chargePose.swingRot;
          sideLateralX = chargePose.lateralSweepX;
        } else {
          sideThrust = 2.8;
          sideLiftY = -1.6;
          sideRot = isNS ? -0.12 : isWest ? 0.18 : -0.18;
        }
        if (isSouth) {
          sideLateralX += geom.halfW * 0.42;
        }
      } else if (isBow && isBowAttack) {
        sideThrust = isWindup ? 2.6 + windupPct * 2.0 : 3.2 * recoveryLerp;
        sideLiftY = -1.2;
        sideRot = isWindup ? -0.15 * windupPct : 0.12 * recoveryLerp;
      } else if (sidePhase !== 'idle') {
        const sPose = computeMovePose25D({
          style: isMelee || isShield ? enemySideStyle : 'volley',
          phase: sidePhase,
          phasePct: sidePhasePct,
          swingParity: -1,
          cardinalDir,
          role: 'enemy_side',
        });
        sideThrust = sPose.thrustOffset;
        sideLiftY = sPose.slamDropY;
        sideRot = sPose.swingRot;
        sideLateralX = sPose.lateralSweepX;
      }

      const baseLx = isEast
        ? e.x + geom.halfW * 0.45
        : isWest
          ? e.x - geom.halfW * 0.72
          : e.x - geom.halfW * 0.92;
      const baseLy = ey - geom.handY + bodyShiftY + idleBob;

      const lx =
        baseLx +
        (isEast ? sideThrust : isWest ? -sideThrust : 0) +
        sideLateralX;
      const ly =
        baseLy +
        (isSouth ? sideThrust * 0.65 : isNorth ? -sideThrust * 0.55 : 0) +
        sideLiftY;

      const sideProj = finalizeHardpointProjection25D(
        {
          ...sideBaseProj,
          rotationRad: sideBaseProj.rotationRad + sideRot,
        },
        intrinsicAngle
      );

      drawEnemyWeaponSprite(
        g,
        slot,
        palette,
        lx,
        ly,
        geom.scaleMult * (isShield ? 1.06 : 0.96),
        sideProj,
        {
          isHurt,
          isWindupGlint:
            (isBow && isWindup && windupPct > 0.55) ||
            (isShieldCharge && isWindup && windupPct > 0.55),
          isFloatingAura: geom.isCreature && isRanged,
          auraColor: palette.gemPrimary,
        }
      );

      // Taut nocked arrow glint on Orc Scout's Cantabrian Recurve Bow during draw windup
      if (isBow && isWindup) {
        const ang = e.attackAngle ?? Math.atan2(state.y - e.y, state.x - e.x);
        const tipX = Math.round(lx + Math.cos(ang) * (4.5 + windupPct * 2));
        const tipY = Math.round(ly + Math.sin(ang) * (3.5 + windupPct * 1.5));
        g.save();
        g.fillStyle = windupPct > 0.6 ? '#fde047' : '#fb923c';
        g.fillRect(tipX - 1, tipY - 1, 3, 2);
        g.restore();
      }
      continue;
    }

    // ─── 3. MAIN HAND WEAPON ───────────────────────────────────────────────
    const mainInFront =
      isSouth ||
      isEast ||
      (isWest && (isWindup || isAttack));
    const mainPass: 'behindBody' | 'inFrontOfBody' = mainInFront
      ? 'inFrontOfBody'
      : 'behindBody';
    if (mainPass !== pass) continue;

    const mainBaseProj = resolveClassBaseProjection25D(
      slot.weaponDef,
      arch,
      'main',
      cardinalDir,
      false
    );

    let mainThrust = 0;
    let mainLiftY = 0;
    let mainRot = 0;
    let mainLateralX = 0;

    const enemyMainStyle = resolveEnemyManeuverMoveStyle(mId, {
      isSpearOrPolearm: arch.isSpearOrPolearm,
      isShield,
      isBluntOrStaff: arch.isBluntOrStaff,
      isImpactOrAxe: arch.isImpactOrAxe,
      isMelee,
      isRanged: isRanged || isBow,
    });
    const mainPhase: ActionPhase =
      isWindup && !isBowAttack && !isAuxVolley
        ? 'windup'
        : isAttack && !isBowAttack && !isAuxVolley
          ? 'attack'
          : isRecovery
            ? 'recovery'
            : 'idle';
    const mainPhasePct = isWindup ? windupPct : isAttack ? attackPct : isRecovery ? 0.45 : 0;

    if (mainPhase !== 'idle') {
      const mPose = computeMovePose25D({
        style: isMelee || isShield ? enemyMainStyle : 'volley',
        phase: mainPhase,
        phasePct: mainPhasePct,
        swingParity: e.id % 2 === 0 ? 1 : -1,
        cardinalDir,
        role: 'enemy_main',
      });
      mainThrust = mPose.thrustOffset;
      mainLiftY = mPose.slamDropY;
      mainRot = mPose.swingRot;
      mainLateralX = mPose.lateralSweepX;
    }

    const baseRx = isEast
      ? e.x + geom.halfW * 0.72
      : isWest
        ? e.x - geom.halfW * 0.45
        : e.x + geom.halfW * 0.92;
    const baseRy = ey - geom.handY + bodyShiftY + idleBob;

    const rx =
      baseRx +
      (isEast ? mainThrust : isWest ? -mainThrust : 0) +
      mainLateralX;
    const ry =
      baseRy +
      (isSouth ? mainThrust * 0.65 : isNorth ? -mainThrust * 0.55 : 0) +
      mainLiftY;

    const mainProj = finalizeHardpointProjection25D(
      {
        ...mainBaseProj,
        rotationRad: mainBaseProj.rotationRad + mainRot,
      },
      intrinsicAngle
    );

    drawEnemyWeaponSprite(
      g,
      slot,
      palette,
      rx,
      ry,
      geom.scaleMult,
      mainProj,
      {
        isHurt,
        isWindupGlint: isWindup && !isBowAttack && !isAuxVolley && windupPct > 0.52,
        isFloatingAura: geom.isCreature && isRanged,
        auraColor: palette.visorGlow,
      }
    );
  }
}
