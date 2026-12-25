/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AetherCardinalDir, VolumetricStairPrefabId } from '../../../types';

/**
 * Architectural family grouping for modular Volumetric Stair Prefabs.
 */
export type VolumetricStairPrefabGroup = 'overworld' | 't1' | 't2' | 't3' | 't4' | 't5';

/**
 * Canonical specification for a single modular Volumetric Stair Prefab
 * sourced from `docs/Project Orion — Volumetric Stair Prefabs.md`.
 */
export interface VolumetricStairPrefabSpec {
  id: VolumetricStairPrefabId;
  code: string;
  label: string;
  group: VolumetricStairPrefabGroup;
  entrySeam: string;
  exitSeam: string;
  connectionRole: string;
  grid: string[];
}

/**
 * Complete 21-piece Volumetric Stair Prefab Catalog (`Ex. 1–3` overworld diagonal runs
 * and `T1–T5` mini-dungeon switchback, split-gallery, S-bend, cap, and offset citadel vault connectors).
 */
export const VOLUMETRIC_STAIR_PREFAB_CATALOG: Record<
  VolumetricStairPrefabId,
  VolumetricStairPrefabSpec
> = {
  // ─── OVERWORLD STAIR PREFABS (10×7) ────────────────────────────────────────
  ex1_diagonal: {
    id: 'ex1_diagonal',
    code: 'Ex. 1',
    label: 'Long Diagonal Stair',
    group: 'overworld',
    entrySeam: 'Right (7-8)',
    exitSeam: 'Left (1-2)',
    connectionRole: 'Diagonal shift (Right -> Left)',
    grid: [
      '#######//#',
      '######//##',
      '#####//###',
      '####//####',
      '###//#####',
      '##//######',
      '#//#######',
    ],
  },
  ex2_mid_landing: {
    id: 'ex2_mid_landing',
    code: 'Ex. 2',
    label: 'Diagonal Stair with Mid-Landing',
    group: 'overworld',
    entrySeam: 'Right (7-8)',
    exitSeam: 'Mid-Right (4-5)',
    connectionRole: 'Diagonal with mid-landing',
    grid: [
      '#######//#',
      '#....#//##',
      '#....//###',
      '#//#######',
      '##//######',
      '###//#####',
      '####//####',
    ],
  },
  ex3_fall_hazard: {
    id: 'ex3_fall_hazard',
    code: 'Ex. 3',
    label: 'Diagonal Stair with Fall Hazard',
    group: 'overworld',
    entrySeam: 'Right (7-8)',
    exitSeam: 'Left (1-2)',
    connectionRole: 'Diagonal shift + chasm pitfall hazard',
    grid: [
      '#######//#',
      '######//_#',
      '#####//__#',
      '####//___#',
      '###//____#',
      '##//_____#',
      '#//#######',
    ],
  },

  // ─── MINI-DUNGEON TYPE 1: SWITCHBACK SIDE-RUN CONNECTORS (14×7–8) ──────────
  t1_a: {
    id: 't1_a',
    code: 'T1-a',
    label: 'Top Funnel -> Left Shaft',
    group: 't1',
    entrySeam: 'Open / Left (1-2)',
    exitSeam: 'Left (1-2)',
    connectionRole: 'Top funnel into left shaft',
    grid: [
      '##############',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#//;;;;;;;;;;#',
      '#//;;;;;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//###########',
    ],
  },
  t1_b: {
    id: 't1_b',
    code: 'T1-b',
    label: 'Left Shaft -> Right Shaft',
    group: 't1',
    entrySeam: 'Left (1-2)',
    exitSeam: 'Right (11-12)',
    connectionRole: 'Switchback shaft (Left -> Right)',
    grid: [
      '#//###########',
      '#//#;;;;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//;;;;;;;;//#',
      '#//;;;;;;;;//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;;;;#//#',
      '###########//#',
    ],
  },
  t1_c: {
    id: 't1_c',
    code: 'T1-c',
    label: 'Right Shaft -> Left Shaft',
    group: 't1',
    entrySeam: 'Right (11-12)',
    exitSeam: 'Left (1-2)',
    connectionRole: 'Switchback shaft (Right -> Left)',
    grid: [
      '###########//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;;;;;//#',
      '#;;;;;;;;;;//#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#//###########',
    ],
  },
  t1_d: {
    id: 't1_d',
    code: 'T1-d',
    label: 'Wide-Chamber Switchback (Left -> Right)',
    group: 't1',
    entrySeam: 'Left (1-2)',
    exitSeam: 'Right (11-12)',
    connectionRole: 'Wide-chamber switchback (Left -> Right)',
    grid: [
      '#//###########',
      '#//#;;;;;;;;;#',
      '#//;;;;;;;;;;#',
      '#//;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '###########//#',
    ],
  },
  t1_e: {
    id: 't1_e',
    code: 'T1-e',
    label: 'Top Funnel -> Right Shaft',
    group: 't1',
    entrySeam: 'Open / Right (11-12)',
    exitSeam: 'Right (11-12)',
    connectionRole: 'Top funnel into right shaft',
    grid: [
      '##############',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;//#',
      '#;;;;;;;;;;//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;;;;#//#',
      '###########//#',
    ],
  },
  t1_f: {
    id: 't1_f',
    code: 'T1-f',
    label: 'Tight Switchback (Right -> Left)',
    group: 't1',
    entrySeam: 'Right (11-12)',
    exitSeam: 'Left (1-2)',
    connectionRole: 'Tight switchback (Right -> Left)',
    grid: [
      '###########//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;;;;#//#',
      '#//;;;;;;;;//#',
      '#//;;;;;;;;//#',
      '#//#;;;;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//###########',
    ],
  },

  // ─── MINI-DUNGEON TYPE 2: CENTER-TO-TWIN SPLIT CONNECTORS (10×6–8) ─────────
  t2_a: {
    id: 't2_a',
    code: 'T2-a',
    label: 'Open -> Center Stair',
    group: 't2',
    entrySeam: 'Open',
    exitSeam: 'Center (4-5)',
    connectionRole: 'Open room to center stair',
    grid: [
      '##########',
      '#;;;;;;;;#',
      '#;;;;;;;;#',
      '#;;;;;;;;#',
      '#;;#//#;;#',
      '#;;#//#;;#',
      '####//####',
    ],
  },
  t2_b: {
    id: 't2_b',
    code: 'T2-b',
    label: 'Center Stair -> Twin Split',
    group: 't2',
    entrySeam: 'Center (4-5)',
    exitSeam: 'Dual (1-2, 7-8)',
    connectionRole: 'Center-to-Twin split',
    grid: [
      '####//####',
      '#;;#//#;;#',
      '#;;#//#;;#',
      '#;;;;;;;;#',
      '#;;;;;;;;#',
      '#//#;;#//#',
      '#//#;;#//#',
      '#//####//#',
    ],
  },
  t2_c: {
    id: 't2_c',
    code: 'T2-c',
    label: 'Twin Split -> Open',
    group: 't2',
    entrySeam: 'Dual (1-2, 7-8)',
    exitSeam: 'Open',
    connectionRole: 'Twin stair rejoin to open room',
    grid: [
      '#//####//#',
      '#//#;;#//#',
      '#//#;;#//#',
      '#;;;;;;;;#',
      '#;;;;;;;;#',
      '##########',
    ],
  },

  // ─── MINI-DUNGEON TYPE 3: COMPACT S-BEND LEDGE CONNECTOR (10×6) ────────────
  t3_b: {
    id: 't3_b',
    code: 'T3-b',
    label: 'Compact S-Bend Ledge Drop',
    group: 't3',
    entrySeam: 'Left (1-2)',
    exitSeam: 'Right (7-8)',
    connectionRole: 'Compact S-bend ledge drop',
    grid: [
      '#//#;;;;;#',
      '#//#######',
      '#;;;;;;;;#',
      '#;;;;;;;;#',
      '#######//#',
      '#;;;;;#//#',
    ],
  },

  // ─── MINI-DUNGEON TYPE 4: WIDE GALLERY CAP CONNECTORS (16×3) ───────────────
  t4_b: {
    id: 't4_b',
    code: 'T4-b',
    label: 'Dual Side Stairs -> Open Gallery',
    group: 't4',
    entrySeam: 'Dual (1-2, 13-14)',
    exitSeam: 'Open',
    connectionRole: 'Wide gallery dual side-stair cap',
    grid: [
      '#//##########//#',
      '#//;;;;;;;;;;//#',
      '#;;;;;;;;;;;;;;#',
    ],
  },
  t4_c: {
    id: 't4_c',
    code: 'T4-c',
    label: 'Center Stair -> Open Gallery',
    group: 't4',
    entrySeam: 'Center (7-8)',
    exitSeam: 'Open',
    connectionRole: 'Wide gallery center stair cap',
    grid: [
      '#######//#######',
      '#;;;;;;//;;;;;;#',
      '#;;;;;;;;;;;;;;#',
    ],
  },

  // ─── MINI-DUNGEON TYPE 5: OFFSET CITADEL VAULT CONNECTORS (14×11–20) ───────
  t5_a: {
    id: 't5_a',
    code: 'T5-a',
    label: 'Open -> Right Vault Exit',
    group: 't5',
    entrySeam: 'Open',
    exitSeam: 'Right (11-12)',
    connectionRole: 'Offset vault entry (right alcove)',
    grid: [
      '##############',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;#######',
      '#;;;;;;#;;;;;#',
      '#;;;;;;#;;;;;#',
      '#;;;;;;#//#//#',
      '#;;;;;;#//#//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;;;;#//#',
      '###########//#',
    ],
  },
  t5_b: {
    id: 't5_b',
    code: 'T5-b',
    label: 'Right Vault -> Left Vault',
    group: 't5',
    entrySeam: 'Right (11-12)',
    exitSeam: 'Left (1-2)',
    connectionRole: 'Double offset vault (Right -> Left)',
    grid: [
      '###########//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;#//#//#',
      '#;;;;;;#//#//#',
      '#;;;;;;#;;;;;#',
      '#;;;;;;#;;;;;#',
      '#;;;;;;#######',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#######;;;;;;#',
      '#;;;;;#;;;;;;#',
      '#;;;;;#;;;;;;#',
      '#//#//#;;;;;;#',
      '#//#//#;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//###########',
    ],
  },
  t5_c: {
    id: 't5_c',
    code: 'T5-c',
    label: 'Left Vault -> Left Exit',
    group: 't5',
    entrySeam: 'Left (1-2)',
    exitSeam: 'Left (1-2)',
    connectionRole: 'Offset vault (left alcove, left exit)',
    grid: [
      '#//###########',
      '#//#;;;;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//#//#;;;;;;#',
      '#//#//#;;;;;;#',
      '#;;;;;#;;;;;;#',
      '#;;;;;#;;;;;;#',
      '#######;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;###########',
    ],
  },
  t5_d: {
    id: 't5_d',
    code: 'T5-d',
    label: 'Right Vault -> Right Exit',
    group: 't5',
    entrySeam: 'Right (11-12)',
    exitSeam: 'Right (11-12)',
    connectionRole: 'Offset vault (right alcove, right exit)',
    grid: [
      '###########//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;#//#//#',
      '#;;;;;;#//#//#',
      '#;;;;;;#;;;;;#',
      '#;;;;;;#;;;;;#',
      '#;;;;;;#######',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '###########;;#',
    ],
  },
  t5_e: {
    id: 't5_e',
    code: 'T5-e',
    label: 'Left Vault -> Right Vault',
    group: 't5',
    entrySeam: 'Left (1-2)',
    exitSeam: 'Right (11-12)',
    connectionRole: 'Double offset vault (Left -> Right)',
    grid: [
      '#//###########',
      '#//#;;;;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//#//#;;;;;;#',
      '#//#//#;;;;;;#',
      '#;;;;;#;;;;;;#',
      '#;;;;;#;;;;;;#',
      '#######;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;#######',
      '#;;;;;;#;;;;;#',
      '#;;;;;;#;;;;;#',
      '#;;;;;;#//#//#',
      '#;;;;;;#//#//#',
      '#;;;;;;;;;#//#',
      '#;;;;;;;;;#//#',
      '###########//#',
    ],
  },
  t5_f: {
    id: 't5_f',
    code: 'T5-f',
    label: 'Open -> Left Vault Exit',
    group: 't5',
    entrySeam: 'Open',
    exitSeam: 'Left (1-2)',
    connectionRole: 'Offset vault entry (left alcove)',
    grid: [
      '##############',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#;;;;;;;;;;;;#',
      '#######;;;;;;#',
      '#;;;;;#;;;;;;#',
      '#;;;;;#;;;;;;#',
      '#//#//#;;;;;;#',
      '#//#//#;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//#;;;;;;;;;#',
      '#//###########',
    ],
  },
};

/**
 * Mirrors an ASCII room or prefab grid horizontally (left <-> right).
 */
export function mirrorGridHorizontally(grid: string[]): string[] {
  return grid.map((row) => row.split('').reverse().join(''));
}

/**
 * Swaps default walkable floor tokens (`'.'` or `';'`) in a prefab grid to a biome-specific floor character.
 */
export function swapPrefabFloorChar(
  grid: string[],
  floorChar: '.' | ';' | ':'
): string[] {
  return grid.map((row) =>
    row
      .split('')
      .map((ch) => (ch === '.' || ch === ';' ? floorChar : ch))
      .join('')
  );
}

/**
 * Options for stamping a Volumetric Stair Prefab into a `10×9` seamless Bog corridor chunk.
 */
export interface CorridorStairChunkOptions {
  floorChar?: '.' | ';' | ':';
  mirrorX?: boolean;
  /** Optional open lateral seam ('E' or 'W') on top/bottom terrace rows for paired 2-chunk vertical corridors */
  openTerraceSide?: 'E' | 'W' | 'BOTH';
}

/**
 * Stamps any `10×7` overworld Volumetric Stair Prefab (`ex1_diagonal`, `ex2_mid_landing`, `ex3_fall_hazard`)
 * into a seamless `10×9` Set-Path corridor chunk with top and bottom walkable terraces so adjacent
 * north/south Set-Path chunks align seamlessly across every doorway column.
 */
export function buildCorridorChunkFromStairPrefab(
  prefabId: VolumetricStairPrefabId,
  opts: CorridorStairChunkOptions = {}
): string[] {
  const spec = VOLUMETRIC_STAIR_PREFAB_CATALOG[prefabId];
  const floorChar = opts.floorChar ?? '.';
  let body = swapPrefabFloorChar(spec.grid, floorChar);
  if (opts.mirrorX) {
    body = mirrorGridHorizontally(body);
  }

  // Fit body strictly to 10×7
  const body10x7 = resizeAsciiGridPreservingStairs(body, 10, 7, floorChar);
  const leftEdge = opts.openTerraceSide === 'W' || opts.openTerraceSide === 'BOTH' ? floorChar : ',';
  const rightEdge = opts.openTerraceSide === 'E' || opts.openTerraceSide === 'BOTH' ? floorChar : ',';
  const terraceRow = `${leftEdge}${floorChar.repeat(8)}${rightEdge}`;

  return [terraceRow, ...body10x7, terraceRow];
}

function isWalkableAsciiToken(ch: string): boolean {
  return ch !== '#' && ch !== '%' && ch !== 'P' && ch !== '_' && ch !== '~';
}

/**
 * Stretches or compresses a canonical Volumetric Stair Prefab grid to `(targetCols, targetRows)`
 * while preserving outer wall borders, stair tread runs (`/`), and chasm flanks (`_`).
 */
export function resizeAsciiGridPreservingStairs(
  grid: string[],
  targetCols: number,
  targetRows: number,
  floorChar: string = ';'
): string[] {
  const srcRows = grid.length;
  const srcCols = grid[0]?.length || 1;
  if (srcRows === targetRows && srcCols === targetCols) {
    return [...grid];
  }

  // 1. Scale rows via nearest-index sampling on interior rows while locking top/bottom border rows
  const rowMapped: string[] = [];
  for (let r = 0; r < targetRows; r++) {
    let srcR: number;
    if (r === 0) {
      srcR = 0;
    } else if (r === targetRows - 1) {
      srcR = srcRows - 1;
    } else {
      const t = (r - 1) / Math.max(1, targetRows - 2);
      srcR = 1 + Math.min(srcRows - 3, Math.floor(t * Math.max(1, srcRows - 2)));
    }
    rowMapped.push(grid[srcR]);
  }

  // 2. Scale columns horizontally while locking left/right border columns
  const out: string[] = [];
  for (let r = 0; r < targetRows; r++) {
    const srcRow = rowMapped[r];
    if (srcRow.length === targetCols) {
      out.push(srcRow);
      continue;
    }
    const chars: string[] = [];
    for (let c = 0; c < targetCols; c++) {
      let srcC: number;
      if (c === 0) {
        srcC = 0;
      } else if (c === targetCols - 1) {
        srcC = srcCols - 1;
      } else {
        const t = (c - 1) / Math.max(1, targetCols - 2);
        srcC = 1 + Math.min(srcCols - 3, Math.floor(t * Math.max(1, srcCols - 2)));
      }
      chars.push(srcRow[srcC] ?? floorChar);
    }
    out.push(chars.join(''));
  }

  return out;
}

/**
 * Options for assembling a playable room grid (`16×12`, `24×18`, etc.) from a Volumetric Stair Prefab.
 */
export interface AssembleStairRoomOptions {
  cols: number;
  rows: number;
  floorChar?: '.' | ';' | ':';
  mirrorX?: boolean;
  openDirs: AetherCardinalDir[];
  gatedDirs?: AetherCardinalDir[];
  /** Optional lanterns, caches, shrines, or enemy tokens placed safely on open floor landings */
  placements?: Array<{ char: string; x: number; y: number }>;
  /** Optional corner lanterns ('l') stamped on open walkable corner landings */
  addCornerLanterns?: boolean;
}

function carvePathToNearestWalkable(
  m: string[][],
  startCol: number,
  startRow: number,
  floorChar: string
): void {
  const rows = m.length;
  const cols = m[0].length;
  // Find nearest interior walkable cell (excluding border cells) via BFS ignoring walls
  const visited = new Set<string>([`${startCol},${startRow}`]);
  const parent = new Map<string, string>();
  const queue: Array<{ c: number; r: number }> = [{ c: startCol, r: startRow }];
  let targetKey: string | null = null;
  const dirs: Array<[number, number]> = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const isInterior = cur.r > 0 && cur.r < rows - 1 && cur.c > 0 && cur.c < cols - 1;
    if (isInterior && isWalkableAsciiToken(m[cur.r][cur.c])) {
      targetKey = `${cur.c},${cur.r}`;
      break;
    }
    for (const [dc, dr] of dirs) {
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (nc <= 0 || nc >= cols - 1 || nr <= 0 || nr >= rows - 1) continue;
      const key = `${nc},${nr}`;
      if (visited.has(key)) continue;
      visited.add(key);
      parent.set(key, `${cur.c},${cur.r}`);
      queue.push({ c: nc, r: nr });
    }
  }

  if (!targetKey) return;
  let cursor: string | undefined = targetKey;
  while (cursor) {
    const [cc, rr] = cursor.split(',').map(Number);
    if (m[rr]?.[cc] === '#' || m[rr]?.[cc] === '_') {
      m[rr][cc] = floorChar;
    }
    cursor = parent.get(cursor);
  }
}

function ensureAllDoorsConnected(
  m: string[][],
  doorAnchors: Array<{ c: number; r: number }>,
  floorChar: string
): void {
  if (doorAnchors.length <= 1) return;
  const rows = m.length;
  const cols = m[0].length;
  const dirs: Array<[number, number]> = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  const floodFrom = (origin: { c: number; r: number }): Set<string> => {
    const seen = new Set<string>([`${origin.c},${origin.r}`]);
    const q = [origin];
    while (q.length > 0) {
      const cur = q.shift()!;
      for (const [dc, dr] of dirs) {
        const nc = cur.c + dc;
        const nr = cur.r + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const key = `${nc},${nr}`;
        if (seen.has(key)) continue;
        if (isWalkableAsciiToken(m[nr][nc])) {
          seen.add(key);
          q.push({ c: nc, r: nr });
        }
      }
    }
    return seen;
  };

  const root = doorAnchors[0];
  for (let i = 1; i < doorAnchors.length; i++) {
    const reachable = floodFrom(root);
    const goal = doorAnchors[i];
    if (reachable.has(`${goal.c},${goal.r}`)) continue;

    // Carve shortest interior tunnel from goal into the reachable component (preferring existing walkable cells)
    const dist = new Map<string, number>([[`${goal.c},${goal.r}`, 0]]);
    const prev = new Map<string, string>();
    const deque: Array<{ c: number; r: number }> = [goal];
    let hitKey: string | null = null;

    while (deque.length > 0) {
      const cur = deque.shift()!;
      const curKey = `${cur.c},${cur.r}`;
      if (reachable.has(curKey)) {
        hitKey = curKey;
        break;
      }
      const curDist = dist.get(curKey) ?? 0;
      for (const [dc, dr] of dirs) {
        const nc = cur.c + dc;
        const nr = cur.r + dr;
        if (nc <= 0 || nc >= cols - 1 || nr <= 0 || nr >= rows - 1) continue;
        const nKey = `${nc},${nr}`;
        const stepCost = isWalkableAsciiToken(m[nr][nc]) ? 0 : 1;
        const nextDist = curDist + stepCost;
        if (nextDist < (dist.get(nKey) ?? Infinity)) {
          dist.set(nKey, nextDist);
          prev.set(nKey, curKey);
          if (stepCost === 0) deque.unshift({ c: nc, r: nr });
          else deque.push({ c: nc, r: nr });
        }
      }
    }

    let k: string | null = hitKey;
    while (k) {
      const [cc, rr] = k.split(',').map(Number);
      if (!isWalkableAsciiToken(m[rr][cc])) {
        m[rr][cc] = floorChar;
      }
      k = prev.get(k) ?? null;
    }
  }
}

/**
 * Assembles a complete, doorway-aligned, 100% passable room grid (`16×12`, `24×18`, etc.)
 * from any canonical Volumetric Stair Prefab (`Ex. 1–3` or `T1–T5`), guaranteeing that all
 * requested cardinal doorways connect across the room's stairwells and landings.
 */
export function assembleRoomFromStairPrefab(
  prefabId: VolumetricStairPrefabId,
  opts: AssembleStairRoomOptions
): string[] {
  const spec = VOLUMETRIC_STAIR_PREFAB_CATALOG[prefabId];
  const floorChar = opts.floorChar ?? ';';
  let base = swapPrefabFloorChar(spec.grid, floorChar);
  if (opts.mirrorX) {
    base = mirrorGridHorizontally(base);
  }

  const resized = resizeAsciiGridPreservingStairs(base, opts.cols, opts.rows, floorChar);
  const m = resized.map((row) => row.split(''));
  const rows = opts.rows;
  const cols = opts.cols;

  // Seal outer perimeter first, preserving any '/' stair seams that sit on an open doorway direction
  const openSet = new Set(opts.openDirs);
  const gatedSet = new Set(opts.gatedDirs || []);
  const doorAnchors: Array<{ c: number; r: number }> = [];

  for (let c = 0; c < cols; c++) {
    m[0][c] = '#';
    m[rows - 1][c] = '#';
  }
  for (let r = 0; r < rows; r++) {
    m[r][0] = '#';
    m[r][cols - 1] = '#';
  }

  const midCol0 = Math.floor(cols / 2) - 2;
  const midCol1 = midCol0 + 3;
  const midRow0 = Math.floor(rows / 2) - 1;
  const midRow1 = midRow0 + 1;

  if (openSet.has('N')) {
    const token = gatedSet.has('N') ? 'G' : floorChar;
    for (let c = midCol0; c <= midCol1; c++) {
      m[0][c] = token;
      if (m[1][c] === '#') m[1][c] = floorChar;
    }
    const anchor = { c: Math.floor((midCol0 + midCol1) / 2), r: 1 };
    carvePathToNearestWalkable(m, anchor.c, anchor.r, floorChar);
    doorAnchors.push(anchor);
  }

  if (openSet.has('S')) {
    const token = gatedSet.has('S') ? 'G' : floorChar;
    for (let c = midCol0; c <= midCol1; c++) {
      m[rows - 1][c] = token;
      if (m[rows - 2][c] === '#') m[rows - 2][c] = floorChar;
    }
    const anchor = { c: Math.floor((midCol0 + midCol1) / 2), r: rows - 2 };
    carvePathToNearestWalkable(m, anchor.c, anchor.r, floorChar);
    doorAnchors.push(anchor);
  }

  if (openSet.has('W')) {
    const token = gatedSet.has('W') ? 'G' : floorChar;
    for (let r = midRow0; r <= midRow1; r++) {
      m[r][0] = token;
      if (m[r][1] === '#') m[r][1] = floorChar;
    }
    const anchor = { c: 1, r: midRow0 };
    carvePathToNearestWalkable(m, anchor.c, anchor.r, floorChar);
    doorAnchors.push(anchor);
  }

  if (openSet.has('E')) {
    const token = gatedSet.has('E') ? 'G' : floorChar;
    for (let r = midRow0; r <= midRow1; r++) {
      m[r][cols - 1] = token;
      if (m[r][cols - 2] === '#') m[r][cols - 2] = floorChar;
    }
    const anchor = { c: cols - 2, r: midRow0 };
    carvePathToNearestWalkable(m, anchor.c, anchor.r, floorChar);
    doorAnchors.push(anchor);
  }

  ensureAllDoorsConnected(m, doorAnchors, floorChar);

  // Stamp optional corner lanterns only onto dry floor cells (never on '/' stairs)
  if (opts.addCornerLanterns) {
    const lanternSpots: Array<[number, number]> = [
      [2, 1],
      [cols - 3, 1],
      [2, rows - 2],
      [cols - 3, rows - 2],
    ];
    for (const [lx, ly] of lanternSpots) {
      if (m[ly]?.[lx] === floorChar) {
        m[ly][lx] = 'l';
      }
    }
  }

  // Stamp requested enemies / caches / props on nearest open floor cell (never overwriting '/' or '_')
  if (opts.placements) {
    for (const p of opts.placements) {
      const px = Math.max(1, Math.min(cols - 2, p.x));
      const py = Math.max(1, Math.min(rows - 2, p.y));
      if (m[py]?.[px] === floorChar) {
        m[py][px] = p.char;
        continue;
      }
      // Search small 3-tile neighborhood for an unoccupied dry floor landing
      let placed = false;
      for (let rad = 1; rad <= 4 && !placed; rad++) {
        for (let dy = -rad; dy <= rad && !placed; dy++) {
          for (let dx = -rad; dx <= rad && !placed; dx++) {
            const nx = px + dx;
            const ny = py + dy;
            if (nx <= 1 || nx >= cols - 2 || ny <= 1 || ny >= rows - 2) continue;
            if (m[ny]?.[nx] === floorChar) {
              m[ny][nx] = p.char;
              placed = true;
            }
          }
        }
      }
    }
  }

  return m.map((row) => row.join(''));
}

/**
 * Verifies via flood-fill that every open cardinal doorway on `grid` can reach every other open
 * doorway using strictly walkable tiles (including `'/'` volumetric stairs).
 */
export function verifyPrefabRoomDoorConnectivity(
  grid: string[],
  openDirs: AetherCardinalDir[]
): boolean {
  if (openDirs.length <= 1) return true;
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  const anchors: Array<{ c: number; r: number }> = [];

  for (const dir of openDirs) {
    if (dir === 'N') {
      for (let c = 1; c < cols - 1; c++) {
        if (isWalkableAsciiToken(grid[0][c])) {
          anchors.push({ c, r: 0 });
          break;
        }
      }
    } else if (dir === 'S') {
      for (let c = 1; c < cols - 1; c++) {
        if (isWalkableAsciiToken(grid[rows - 1][c])) {
          anchors.push({ c, r: rows - 1 });
          break;
        }
      }
    } else if (dir === 'W') {
      for (let r = 1; r < rows - 1; r++) {
        if (isWalkableAsciiToken(grid[r][0])) {
          anchors.push({ c: 0, r });
          break;
        }
      }
    } else if (dir === 'E') {
      for (let r = 1; r < rows - 1; r++) {
        if (isWalkableAsciiToken(grid[r][cols - 1])) {
          anchors.push({ c: cols - 1, r });
          break;
        }
      }
    }
  }

  if (anchors.length < openDirs.length) return false;

  const seen = new Set<string>([`${anchors[0].c},${anchors[0].r}`]);
  const queue = [anchors[0]];
  const dirs: Array<[number, number]> = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const [dc, dr] of dirs) {
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const key = `${nc},${nr}`;
      if (seen.has(key)) continue;
      if (isWalkableAsciiToken(grid[nr][nc])) {
        seen.add(key);
        queue.push({ c: nc, r: nr });
      }
    }
  }

  return anchors.every((a) => seen.has(`${a.c},${a.r}`));
}
