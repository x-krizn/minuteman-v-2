/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AetherCardinalDir, VolumetricStairPrefabId } from '../../../../../../types';
import { assembleRoomFromStairPrefab } from '../../../../global/volumetricStairPrefabs';

/**
 * Supported architectural surface themes for procedural multi-floor dungeon templates.
 */
export type DungeonTemplateTheme = 'flooded' | 'prison' | 'crypt' | 'ossuary';

/**
 * Options for generating a safe, enemy-free `16x12` floor-entry or pre-boss buffer room.
 */
export interface BufferRoomTemplateOptions {
  theme: DungeonTemplateTheme;
  openDirs: AetherCardinalDir[];
  gatedDirs?: AetherCardinalDir[];
  hasShrine?: boolean;
  hasConduit?: boolean;
}

/**
 * Supported interior layouts for expanded `24x18` dungeon combat & puzzle chambers.
 */
export type CombatRoomVariant =
  | 'cloister'
  | 'vault'
  | 'switch_vault'
  | 'conduit_nexus'
  | 'key_locked_vault'
  | 'tri_puzzle'
  | 'volumetric_stair';

/**
 * Options for generating an expanded `24x18` dungeon combat or puzzle chamber.
 */
export interface CombatRoomTemplateOptions {
  theme: DungeonTemplateTheme;
  variant: CombatRoomVariant;
  openDirs: AetherCardinalDir[];
  gatedDirs?: AetherCardinalDir[];
  hasConduit?: boolean;
  hasCache?: boolean;
  /** Optional Volumetric Stair Prefab ID (`T1–T5` or `Ex. 1–3`) when `variant === 'volumetric_stair'` */
  stairPrefab?: VolumetricStairPrefabId;
  /** Optional horizontal mirror flag when `variant === 'volumetric_stair'` */
  stairMirrorX?: boolean;
  enemies?: Array<{ char: 's' | 'o' | 'W' | 'K'; x: number; y: number }>;
}

/**
 * Options for generating an expanded `28x24` boss arena (always Shrine-free; Boss Shrine lives in the preceding `16x12` pre-boss buffer room).
 */
export interface BossArenaTemplateOptions {
  theme: DungeonTemplateTheme;
  openDirs: AetherCardinalDir[];
  gatedDirs?: AetherCardinalDir[];
  hasConduit?: boolean;
  hasVault?: boolean;
  hasCache?: boolean;
  bossChar?: 'K' | 'W' | 'o';
  escorts?: Array<{ char: 's' | 'o' | 'W' | 'K'; x: number; y: number }>;
}

interface ThemePalette {
  outer: string;
  trim: string;
  hazard: string;
  floor: string;
}

function getThemePalette(theme: DungeonTemplateTheme): ThemePalette {
  switch (theme) {
    case 'flooded':
      return { outer: '~', trim: '.', hazard: '~', floor: ':' };
    case 'prison':
      return { outer: ';', trim: '.', hazard: ';', floor: ':' };
    case 'ossuary':
      return { outer: ';', trim: '.', hazard: '~', floor: ':' };
    case 'crypt':
    default:
      return { outer: ',', trim: '.', hazard: '~', floor: ':' };
  }
}

function createMatrix(cols: number, rows: number, fill: string): string[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => fill));
}

function paintBorderWalls(m: string[][]): void {
  const rows = m.length;
  const cols = m[0].length;
  for (let c = 0; c < cols; c++) {
    m[0][c] = '#';
    m[rows - 1][c] = '#';
  }
  for (let r = 0; r < rows; r++) {
    m[r][0] = '#';
    m[r][cols - 1] = '#';
  }
}

function paintRect(
  m: string[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ch: string
): void {
  const rows = m.length;
  const cols = m[0].length;
  for (let r = Math.max(1, y0); r <= Math.min(rows - 2, y1); r++) {
    for (let c = Math.max(1, x0); c <= Math.min(cols - 2, x1); c++) {
      m[r][c] = ch;
    }
  }
}

function setCell(m: string[][], x: number, y: number, ch: string): void {
  if (y >= 0 && y < m.length && x >= 0 && x < m[0].length) {
    m[y][x] = ch;
  }
}

function carveDoorwaysAndWalkways(
  m: string[][],
  openDirs: AetherCardinalDir[],
  gatedDirs: AetherCardinalDir[] = []
): void {
  const rows = m.length;
  const cols = m[0].length;
  const midC = Math.floor(cols / 2);
  const midR = Math.floor(rows / 2);
  const openSet = new Set(openDirs);
  const gatedSet = new Set(gatedDirs);

  // Horizontal doorway rows (2 tiles tall, centered)
  const hStart = midR - 1;
  const hEnd = midR;
  // Vertical doorway cols (4 tiles wide, centered)
  const vStart = midC - 2;
  const vEnd = midC + 1;

  if (openSet.has('N')) {
    const isGate = gatedSet.has('N');
    for (let c = vStart; c <= vEnd; c++) {
      m[0][c] = isGate && (c === vStart + 1 || c === vStart + 2) ? 'G' : isGate ? '#' : ':';
      m[1][c] = isGate && (c === vStart + 1 || c === vStart + 2) ? 'G' : ':';
      for (let r = 2; r <= midR; r++) {
        if (m[r][c] === '#' || m[r][c] === '~' || m[r][c] === 'P') m[r][c] = ':';
      }
    }
  }

  if (openSet.has('S')) {
    const isGate = gatedSet.has('S');
    for (let c = vStart; c <= vEnd; c++) {
      m[rows - 1][c] =
        isGate && (c === vStart + 1 || c === vStart + 2) ? 'G' : isGate ? '#' : ':';
      m[rows - 2][c] = isGate && (c === vStart + 1 || c === vStart + 2) ? 'G' : ':';
      for (let r = midR; r <= rows - 3; r++) {
        if (m[r][c] === '#' || m[r][c] === '~' || m[r][c] === 'P') m[r][c] = ':';
      }
    }
  }

  if (openSet.has('W')) {
    const isGate = gatedSet.has('W');
    for (let r = hStart; r <= hEnd; r++) {
      m[r][0] = isGate ? 'G' : ':';
      m[r][1] = isGate ? 'G' : ':';
      for (let c = 2; c <= midC; c++) {
        if (m[r][c] === '#' || m[r][c] === '~' || m[r][c] === 'P') m[r][c] = ':';
      }
    }
  }

  if (openSet.has('E')) {
    const isGate = gatedSet.has('E');
    for (let r = hStart; r <= hEnd; r++) {
      m[r][cols - 1] = isGate ? 'G' : ':';
      m[r][cols - 2] = isGate ? 'G' : ':';
      for (let c = midC; c <= cols - 3; c++) {
        if (m[r][c] === '#' || m[r][c] === '~' || m[r][c] === 'P') m[r][c] = ':';
      }
    }
  }
}

/**
 * Generates an enemy-free `16x12` floor-entry or pre-boss buffer room with optional Local Shrine (`H`) and floor conduit (`Q`).
 */
export function buildBufferRoomGrid16x12(opts: BufferRoomTemplateOptions): string[] {
  const cols = 16;
  const rows = 12;
  const p = getThemePalette(opts.theme);
  const m = createMatrix(cols, rows, p.outer);
  paintBorderWalls(m);

  // Inner dry sanctuary terrace
  paintRect(m, 2, 2, cols - 3, rows - 3, p.trim);
  paintRect(m, 4, 3, cols - 5, rows - 4, p.floor);

  // Subtle corner sanctuary pillars & flanking Small Dungeon Lanterns
  setCell(m, 3, 2, 'P');
  setCell(m, cols - 4, 2, 'P');
  setCell(m, 3, rows - 3, 'P');
  setCell(m, cols - 4, rows - 3, 'P');
  setCell(m, 4, 2, 'l');
  setCell(m, cols - 5, 2, 'l');

  // Open only connected cardinal doorways and clear safe cross corridors
  carveDoorwaysAndWalkways(m, opts.openDirs, opts.gatedDirs);

  // Place floor transition conduit (Q) cleanly on dry stone off the central doorways
  if (opts.hasConduit) {
    setCell(m, 10, 4, 'Q');
  }

  // Place Poe Shrine (H) on an unobstructed dry alcove tile (never blocking doorways or Q)
  if (opts.hasShrine) {
    setCell(m, 5, 4, 'H');
  }

  return m.map((row) => row.join(''));
}

/**
 * Generates an expanded `24x18` Volumetric Stair chamber built from any `T1–T5` or `Ex. 1–3` prefab,
 * guaranteeing seam-aligned doorways, corner lanterns, and safe floor placements for enemies and caches.
 */
export function buildVolumetricStairRoomGrid24x18(opts: CombatRoomTemplateOptions): string[] {
  const prefabId: VolumetricStairPrefabId = opts.stairPrefab ?? 't2_b';
  const floorChar: ';' | ':' = opts.theme === 'flooded' ? ':' : ';';
  const defaultEnemies: Array<{ char: 's' | 'o' | 'W' | 'K'; x: number; y: number }> = [
    { char: 's', x: 6, y: 4 },
    { char: 'o', x: 17, y: 8 },
    { char: 'W', x: 9, y: 13 },
  ];
  const placements: Array<{ char: string; x: number; y: number }> = [
    ...(opts.hasConduit ? [{ char: 'Q', x: 12, y: 8 }] : []),
    ...(opts.hasCache ? [{ char: 'C', x: 5, y: 3 }] : []),
    ...(opts.enemies ?? defaultEnemies),
  ];

  return assembleRoomFromStairPrefab(prefabId, {
    cols: 24,
    rows: 18,
    floorChar,
    mirrorX: opts.stairMirrorX,
    openDirs: opts.openDirs,
    gatedDirs: opts.gatedDirs,
    addCornerLanterns: true,
    placements,
  });
}

/**
 * Generates an expanded `24x18` dungeon combat, vault, switch, conduit, puzzle, or volumetric stair chamber.
 */
export function buildCombatRoomGrid24x18(opts: CombatRoomTemplateOptions): string[] {
  if (opts.variant === 'volumetric_stair') {
    return buildVolumetricStairRoomGrid24x18(opts);
  }
  const cols = 24;
  const rows = 18;
  const p = getThemePalette(opts.theme);
  const m = createMatrix(cols, rows, p.outer);
  paintBorderWalls(m);

  // Broad dry inner gallery with perimeter hazard bands
  paintRect(m, 2, 2, cols - 3, rows - 3, p.hazard);
  paintRect(m, 3, 3, cols - 4, rows - 4, p.trim);
  paintRect(m, 5, 4, cols - 6, rows - 5, p.floor);

  // Ensure spacious central crossways linking all cardinal directions
  paintRect(m, 10, 1, 13, rows - 2, p.floor);
  paintRect(m, 1, 8, cols - 2, 9, p.floor);

  // Tactical architectural pillars
  const pillarCoords: Array<[number, number]> = [
    [6, 5],
    [17, 5],
    [6, 12],
    [17, 12],
    [9, 6],
    [14, 6],
    [9, 11],
    [14, 11],
  ];
  for (const [px, py] of pillarCoords) {
    setCell(m, px, py, 'P');
  }
  // Atmospheric Small Dungeon Lanterns flanking the diagonal gallery pillars
  setCell(m, 7, 5, 'l');
  setCell(m, 16, 12, 'l');

  // Variant-specific architectural features
  if (opts.variant === 'vault') {
    paintRect(m, 10, 7, 13, 10, p.floor);
    setCell(m, 11, 8, 'C');
    // Subtle inner wall wings for tactical cover
    setCell(m, 4, 4, '#');
    setCell(m, 5, 4, '#');
    setCell(m, 18, 4, '#');
    setCell(m, 19, 4, '#');
  } else if (opts.variant === 'switch_vault') {
    // NW Phase-Sealed Cache alcove (`%C%` / `%%%`) + NE Counterweight Lever (`!`)
    paintRect(m, 2, 2, 5, 4, p.floor);
    setCell(m, 2, 2, '%');
    setCell(m, 3, 2, 'C');
    setCell(m, 4, 2, '%');
    setCell(m, 2, 3, '%');
    setCell(m, 3, 3, '%');
    setCell(m, 4, 3, '%');
    paintRect(m, 18, 2, 21, 4, p.floor);
    setCell(m, 20, 3, '!');
  } else if (opts.variant === 'key_locked_vault') {
    // B2F Key-Locked Sigil Vault (`dng_f2_r5`): Phase-sealed cache + mechanism lever `!`
    paintRect(m, 17, 4, 21, 7, p.floor);
    setCell(m, 18, 5, '%');
    setCell(m, 19, 5, 'C');
    setCell(m, 20, 5, '%');
    setCell(m, 18, 6, '%');
    setCell(m, 19, 6, '%');
    setCell(m, 20, 6, '%');
    setCell(m, 11, 8, '!');
  } else if (opts.variant === 'tri_puzzle') {
    // B3F Tri-Counterweight Puzzle Sanctum (`dng_f3_r4`): switches `1`, `2`, `3` + phase-sealed cache
    paintRect(m, 17, 4, 21, 7, p.floor);
    setCell(m, 18, 5, '%');
    setCell(m, 19, 5, 'C');
    setCell(m, 20, 5, '%');
    setCell(m, 18, 6, '%');
    setCell(m, 19, 6, '%');
    setCell(m, 20, 6, '%');
    setCell(m, 11, 4, '1');
    setCell(m, 11, 8, '2');
    setCell(m, 11, 13, '3');
  } else if (opts.variant === 'conduit_nexus') {
    paintRect(m, 10, 7, 13, 10, p.floor);
    setCell(m, 11, 8, 'Q');
  } else if (opts.variant === 'cloister') {
    // Flanking alcoves / broken low walls
    setCell(m, 4, 6, '#');
    setCell(m, 4, 11, '#');
    setCell(m, 19, 6, '#');
    setCell(m, 19, 11, '#');
  }

  if (opts.hasConduit && opts.variant !== 'conduit_nexus') {
    setCell(m, 12, 8, 'Q');
  }
  if (opts.hasCache && opts.variant !== 'vault' && opts.variant !== 'switch_vault') {
    setCell(m, 4, 3, 'C');
  }

  // Place enemies on dry interior tiles (never on walls/doorways)
  const defaultEnemies: Array<{ char: 's' | 'o' | 'W' | 'K'; x: number; y: number }> =
    opts.variant === 'tri_puzzle'
      ? []
      : opts.variant === 'key_locked_vault'
        ? [
            { char: 'o', x: 8, y: 12 },
            { char: 's', x: 15, y: 12 },
          ]
        : [
            { char: 's', x: 7, y: 4 },
            { char: 'o', x: 16, y: 8 },
            { char: 'W', x: 8, y: 13 },
          ];

  const enemiesToPlace = opts.enemies ?? defaultEnemies;
  for (const e of enemiesToPlace) {
    setCell(m, e.x, e.y, e.char);
  }

  carveDoorwaysAndWalkways(m, opts.openDirs, opts.gatedDirs);
  return m.map((row) => row.join(''));
}

/**
 * Generates an expanded `28x24` boss arena with tactical pillar rings, perimeter hazards, optional descent conduit (`Q`), and vault chest (`V`).
 * Never contains a Shrine (`H`), which resides in the preceding safe `16x12` Pre-Boss Buffer Room.
 */
export function buildBossArenaGrid28x24(opts: BossArenaTemplateOptions): string[] {
  const cols = 28;
  const rows = 24;
  const p = getThemePalette(opts.theme);
  const m = createMatrix(cols, rows, p.outer);
  paintBorderWalls(m);

  // Outer hazard moat + expansive inner battle floor
  paintRect(m, 2, 2, cols - 3, rows - 3, p.hazard);
  paintRect(m, 4, 3, cols - 5, rows - 4, p.trim);
  paintRect(m, 5, 4, cols - 6, rows - 5, p.floor);

  // Outer & inner pillar rings (8 tactical cover columns)
  const pillars: Array<[number, number]> = [
    [6, 5],
    [21, 5],
    [6, 18],
    [21, 18],
    [10, 8],
    [17, 8],
    [10, 15],
    [17, 15],
  ];
  for (const [px, py] of pillars) {
    setCell(m, px, py, 'P');
  }
  // Four Small Dungeon Lanterns framing the outer arena pillar corners
  setCell(m, 7, 5, 'l');
  setCell(m, 20, 5, 'l');
  setCell(m, 7, 18, 'l');
  setCell(m, 20, 18, 'l');

  // Boss centerpiece & escorts
  const bossChar = opts.bossChar ?? 'K';
  setCell(m, 14, 11, bossChar);

  const defaultEscorts: Array<{ char: 's' | 'o' | 'W' | 'K'; x: number; y: number }> = [
    { char: 'o', x: 11, y: 6 },
    { char: 'W', x: 17, y: 17 },
  ];
  for (const e of opts.escorts ?? defaultEscorts) {
    setCell(m, e.x, e.y, e.char);
  }

  // Optional descent/extract conduit & post-defeat reward chests flanking the centered blue campfire (14, 12)
  if (opts.hasConduit !== false) {
    setCell(m, 14, 17, 'Q');
  }
  if (opts.hasVault !== false) {
    setCell(m, 16, 12, 'V');
  }
  if (opts.hasCache) {
    setCell(m, 12, 12, 'C');
  }

  carveDoorwaysAndWalkways(m, opts.openDirs, opts.gatedDirs);
  return m.map((row) => row.join(''));
}
