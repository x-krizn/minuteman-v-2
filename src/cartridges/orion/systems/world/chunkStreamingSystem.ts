/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  CHUNK_COLS,
  CHUNK_H_PX,
  CHUNK_ROWS,
  CHUNK_W_PX,
  ChunkFogMetrics,
  computeChunkFogMetrics,
  convertBogRoomPosToUnifiedPx,
  EXPANSE_CHUNKS_X,
  EXPANSE_CHUNKS_Y,
  EXPANSE_TOTAL_COLS,
  EXPANSE_TOTAL_ROWS,
  getBogStartingClearingSpawnPx,
  getChunkCoordsFromPx,
  getChunkDistanceFromSetPath,
  getEffectiveRoomCoord,
  getOuterFogPenetrationDepth,
  getUnifiedBogRoomAtChunk,
  getUnifiedBogRoomAtPx,
  getUnifiedBogRoomPlacement,
  isChunkedExpanseRoom,
  isDeepFogDungeonChunk,
  makeChunkPersistenceKey,
  SET_PATH_CORRIDOR_BY_CHUNK,
  SET_PATH_CORRIDOR_CHUNKS,
  SET_PATH_SPINE_COORDS,
  SET_PATH_SPINE_SET,
  SetPathCorridorSpec,
  SUNKEN_BOG_EXPANSE_ROOM_ID,
  TILE_SIZE,
  UNIFIED_BOG_ROOM_PLACEMENTS,
  UnifiedBogRoomPlacement,
} from '../../constants';
import { getEnemyDefinition } from '../../database/enemies';
import { getWeaponDefinition } from '../../database/equipment/weapons';
import { unlockEquipmentItem } from '../../database/progression';
import { resolveRoomEnemyTypeAtChar } from '../../database/world';
import { buildCorridorChunkFromStairPrefab } from '../../database/world/global/volumetricStairPrefabs';
import { EnemyEntity, OrionCombatContext, OrionState } from '../../types';
import { spawnEnemyByType } from '../entitySystem';
import { addOrionInventoryItem, notifyOrionStateChange } from '../playerSystem';
import { dispatchPickupToast } from '../stateStore';
import { ORION_ROOM_METADATA, ORION_TUTORIAL_ROOMS, ROOM_REGISTRY } from './roomLoader';
import {
  getAllPreservedLocationPins,
  stampLanternLocationExplored,
} from './dungeonProgressSystem';
import {
  getCanonicalRoomPersistenceKey,
  resolveContextualEquipmentDrop,
  resolveContextualGemPool,
} from './worldPersistence';

// ─── UNIFIED BOG 62×50 CHUNK STREAMING & 3×3 ENEMY HIBERNATION (620×450 TILES) ─

export {
  CHUNK_COLS,
  CHUNK_H_PX,
  CHUNK_ROWS,
  CHUNK_W_PX,
  computeChunkFogMetrics,
  convertBogRoomPosToUnifiedPx,
  EXPANSE_CHUNKS_X,
  EXPANSE_CHUNKS_Y,
  EXPANSE_TOTAL_COLS,
  EXPANSE_TOTAL_ROWS,
  getBogStartingClearingSpawnPx,
  getChunkCoordsFromPx,
  getChunkDistanceFromSetPath,
  getEffectiveRoomCoord,
  getUnifiedBogRoomAtChunk,
  getUnifiedBogRoomAtPx,
  getUnifiedBogRoomPlacement,
  isChunkedExpanseRoom,
  isDeepFogDungeonChunk,
  makeChunkPersistenceKey,
  SET_PATH_CORRIDOR_BY_CHUNK,
  SET_PATH_CORRIDOR_CHUNKS,
  SET_PATH_SPINE_COORDS,
  SET_PATH_SPINE_SET,
  SUNKEN_BOG_EXPANSE_ROOM_ID,
  UNIFIED_BOG_ROOM_PLACEMENTS,
};
/**
 * Re-exported chunk fog metrics and unified bog room placement type contracts.
 */
export type { ChunkFogMetrics, UnifiedBogRoomPlacement };

/**
 * Type contract for `ChunkEnemySpawnSpec` (chunk enemy spawn spec) in `chunkStreamingSystem.ts`.
 */
export interface ChunkEnemySpawnSpec {
  type: string;
  localTileX: number;
  localTileY: number;
  name?: string;
  emissiveColor?: string;
  isAbyssElite?: boolean;
  isDungeonGuardian?: boolean;
}

/**
 * Type contract for `ChunkBlueprint` (chunk blueprint) in `chunkStreamingSystem.ts`.
 */
export interface ChunkBlueprint {
  title: string;
  isLandmark: boolean;
  isSetPath: boolean;
  hasDeepDungeon: boolean;
  authoredRoomCoord?: string;
  grid10x9: string[];
  spawns: ChunkEnemySpawnSpec[];
}

function hashChunk2D(seed: number, cx: number, cy: number, salt: number = 0): number {
  let h = (seed ^ (cx * 374761393) ^ (cy * 668265263) ^ (salt * 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function isDoorwayOpeningTile(ch: string | undefined): boolean {
  if (!ch || ch === ' ') return false;
  return ch !== '#' && ch !== 'P' && ch !== '_';
}

/**
 * Checks whether a chunk `(cx, cy)` is inside or immediately adjacent (Chebyshev distance <= 1)
 * to a Sanctuary Room Node: Starting Clearing (`-3,0`), First Campfire (`0,0`), or Bog Threshold Campfire (`3,2`).
 */
export function isNearSanctuaryRoom(cx: number, cy: number): boolean {
  for (const coord of ['-3,0', '0,0', '3,2']) {
    const p = getUnifiedBogRoomPlacement(coord);
    if (!p) continue;
    if (
      cx >= p.startCx - 1 &&
      cx <= p.startCx + p.chunksW &&
      cy >= p.startCy - 1 &&
      cy <= p.startCy + p.chunksH
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Stamps an authored `m00_the_bog` RoomDefinition (`16×12` up to `28×24` tiles)
 * directly onto its `chunksW×chunksH` chunk block on the Unified Bog Grid.
 * Unfilled room-padding tiles default to solid walls (`#`) for walled complexes or natural marsh (`,`),
 * and causeways (`:`) are only carved on cardinal sides where the room actually has a doorway opening.
 */
const WALLED_BOG_ROOM_COORDS = new Set<string>([
  '-1,1',
  '-2,1',
  '-1,2',
  '1,0',
  '0,2',
  '1,2',
  '2,-2',
  '2,2',
]);

/**
 * Redesigned Bog approach trails, junctions, and rim corridors that project authored perimeter tiles verbatim
 * across chunk padding (matching Dropsite and East Ravine) so no boxy grass seams appear on room boundaries.
 */
const ORGANIC_APPROACH_VERBATIM_COORDS = new Set<string>([
  'bog_supply_camp',
  'bog_bell_tower',
  'bog_upper_junction',
  '0,-1',
  '0,-2',
  '-2,0',
  '-1,0',
  'bog_perc_p3',
  'bog_perc_p4',
  'bog_bors_p1',
  'bog_bors_p2',
  'bog_bors_p3',
  'bog_bors_p4',
  'bog_tris_p1',
  'bog_tris_p2',
  'bog_tris_p3',
  'bog_tris_p4',
  '3,-2',
  'bog_overlook',
  '2,0',
  '3,-1',
]);

function stampAuthoredRoomToChunk10x9(
  placement: UnifiedBogRoomPlacement,
  subCx: number,
  subCy: number
): { title: string; grid10x9: string[] } {
  const roomDef = ROOM_REGISTRY[placement.roomCoord];
  const rawGrid =
    roomDef?.grid ||
    ORION_TUTORIAL_ROOMS[placement.roomCoord] ||
    ROOM_REGISTRY['0,0']?.grid ||
    [];
  const blockCols = placement.chunksW * CHUNK_COLS;
  const blockRows = placement.chunksH * CHUNK_ROWS;

  const rawRows = rawGrid.length;
  const rawCols = Math.max(1, ...rawGrid.map((r) => (r ? r.length : 0)));
  const offsetCol =
    placement.roomCoord === '3,0'
      ? 3
      : Math.max(0, Math.floor((blockCols - rawCols) / 2));
  // Anchor Campsite ('0,0', 19 rows in 3x9=27) at offsetRow=1 so its Row 0 aligns 1:1 with
  // Dropsite ('-3,0', 24 rows) and Bedivere Clearing ('1,-1', 24 rows), stitching East/West rows 3..5 flush.
  // Anchor Path to Border Town rooms ('3,2', '3,0', 'bog_raid_camp') at offsetRow=0 so vertical road seams
  // and East/West clearing rows 9..12 between Gate Approach ('3,0') and Forward Raid Camp align 1:1.
  // Anchor Mire Clearing rooms (bog_orc_mc1..mc3, 30 rows in 4x9=36) at offsetRow=2 for flush Ravine/Vestibule seams.
  const offsetRow =
    placement.roomCoord === '0,0'
      ? 1
      : placement.roomCoord === '3,2' ||
          placement.roomCoord === '3,0' ||
          placement.roomCoord === 'bog_raid_camp'
        ? 0
        : placement.roomCoord === 'bog_orc_mc1' ||
            placement.roomCoord === 'bog_orc_mc2' ||
            placement.roomCoord === 'bog_orc_mc3'
          ? 2
          : Math.max(0, Math.floor((blockRows - rawRows) / 2));

  const isWalledComplexRoom = Boolean(
    roomDef?.isWalledComplex || WALLED_BOG_ROOM_COORDS.has(placement.roomCoord)
  );

  // Walled mini-dungeons & gatehouses initialize padding with solid walls ('#'),
  // whereas open campaign trail & marsh rooms initialize padding with natural reed/peat terrain (',')
  // so adjacent campaign rooms and surrounding wilds flow continuously without sharp stone box borders.
  const defaultPadChar = isWalledComplexRoom ? '#' : ',';
  const block: string[][] = Array.from({ length: blockRows }, () =>
    Array.from({ length: blockCols }, () => defaultPadChar)
  );

  // Stamp the authored RoomDefinition grid into the center of the chunk block
  for (let r = 0; r < rawRows && offsetRow + r < blockRows; r++) {
    const line = rawGrid[r] || '';
    for (let c = 0; c < rawCols && offsetCol + c < blockCols; c++) {
      const ch = line[c];
      block[offsetRow + r][offsetCol + c] = !ch || ch === ' ' ? defaultPadChar : ch;
    }
  }

  // Detect which cardinal walls of the stamped room have doorway openings.
  // For walled mini-dungeon & gatehouse rooms, only carve doorway openings on routed sides
  // and seal non-routed outer borders with solid '#' walls so mini-dungeons cannot leak into the wilds.
  const hasExplicitRoutes = Boolean(roomDef?.routes);
  let hasNorthDoor = hasExplicitRoutes ? Boolean(roomDef?.routes?.N) : false;
  let hasSouthDoor = hasExplicitRoutes ? Boolean(roomDef?.routes?.S) : false;
  let hasWestDoor = hasExplicitRoutes ? Boolean(roomDef?.routes?.W) : false;
  let hasEastDoor = hasExplicitRoutes ? Boolean(roomDef?.routes?.E) : false;

  if (!hasExplicitRoutes || !isWalledComplexRoom) {
    for (let c = offsetCol + 1; c <= offsetCol + rawCols - 2 && c < blockCols; c++) {
      if (isDoorwayOpeningTile(block[offsetRow]?.[c])) hasNorthDoor = true;
      if (isDoorwayOpeningTile(block[offsetRow + rawRows - 1]?.[c])) hasSouthDoor = true;
    }
    for (let r = offsetRow + 1; r <= offsetRow + rawRows - 2 && r < blockRows; r++) {
      if (isDoorwayOpeningTile(block[r]?.[offsetCol])) hasWestDoor = true;
      if (isDoorwayOpeningTile(block[r]?.[offsetCol + rawCols - 1])) hasEastDoor = true;
    }
  } else if (isWalledComplexRoom && placement.roomCoord !== '2,2') {
    if (!hasNorthDoor) {
      for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
        block[offsetRow][c] = '#';
      }
    }
    if (!hasSouthDoor) {
      const southRow = offsetRow + rawRows - 1;
      for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
        if (block[southRow]) block[southRow][c] = '#';
      }
    }
    if (!hasWestDoor) {
      for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
        if (block[r]) block[r][offsetCol] = '#';
      }
    }
    if (!hasEastDoor) {
      const eastCol = offsetCol + rawCols - 1;
      for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
        if (block[r]) block[r][eastCol] = '#';
      }
    }
  }

  if (placement.roomCoord === '-3,0') {
    // Revised 3x3 Starting Clearing ('-3,0', 24x24 authored centered in 30x27 chunk block):
    // project each edge tile naturally through chunk padding so the flooded northern bog ('~') stays wadeable
    // toward Supply Camp, the West/East shoreline ('.') and grass clearings (',') remain seamlessly open,
    // and the symmetrical southern gate ('#', ',', '.') aligns straight onto the South Bog Lane.
    const projectBorderTile = (ch: string | undefined, isNorthHalf: boolean, isSouthWall: boolean): string => {
      if (ch === '~' || ch === '.' || ch === ':' || ch === ',' || ch === '#') {
        return ch;
      }
      if (ch === 'P') {
        if (isNorthHalf) return '~';
        if (isSouthWall) return '#';
        return ',';
      }
      return isNorthHalf ? '~' : ',';
    };

    // North padding & NW/NE corners
    for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
      const padCh = projectBorderTile(block[offsetRow]?.[c], true, false);
      for (let r = 0; r < offsetRow; r++) {
        block[r][c] = padCh;
      }
    }
    for (let r = 0; r < offsetRow; r++) {
      for (let c = 0; c < offsetCol; c++) block[r][c] = '~';
      for (let c = offsetCol + rawCols; c < blockCols; c++) block[r][c] = '~';
    }

    // West padding
    for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
      const localRow = r - offsetRow;
      const padCh = projectBorderTile(block[r]?.[offsetCol], localRow < 10, localRow >= 20);
      for (let c = 0; c < offsetCol; c++) {
        block[r][c] = padCh;
      }
    }

    // East padding (preserve authored P treeline & walkways flush into Bedivere Clearing '1,-1')
    const eastEdgeCol = offsetCol + rawCols - 1;
    for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
      const localRow = r - offsetRow;
      const edgeCh = block[r]?.[eastEdgeCol];
      const padCh =
        edgeCh === 'P'
          ? 'P'
          : projectBorderTile(edgeCh, localRow < 10, localRow >= 18);
      for (let c = offsetCol + rawCols; c < blockCols; c++) {
        block[r][c] = padCh;
      }
    }

    // South padding & SW/SE stone-wall corners
    const southEdgeRow = offsetRow + rawRows - 1;
    for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
      const padCh = projectBorderTile(block[southEdgeRow]?.[c], false, true);
      for (let r = offsetRow + rawRows; r < blockRows; r++) {
        block[r][c] = padCh;
      }
    }
    for (let r = offsetRow + rawRows; r < blockRows; r++) {
      for (let c = 0; c < offsetCol; c++) {
        block[r][c] = '#';
      }
      for (let c = offsetCol + rawCols; c < blockCols; c++) {
        block[r][c] = '#';
      }
    }
  } else if (placement.roomCoord === '1,-1' || placement.roomCoord === '0,0') {
    // Flush Bedivere Clearing ('1,-1', 35x24) & Enclosed Campsite ('0,0', 24x19) anchored on shared Row 0:
    // project authored perimeter tiles verbatim so Dropsite <-> Bedivere <-> Campsite seams stitch 1:1
    // while keeping Campsite sealed on North, East, and South.
    const isCampsite = placement.roomCoord === '0,0';
    const projectSeqTile = (ch: string | undefined, sealWater: boolean = false): string => {
      if (ch === 'P' || ch === '#' || ch === ',' || ch === '.' || ch === ':' || ch === ';') {
        return ch;
      }
      if (ch === '~') {
        return sealWater ? 'P' : '~';
      }
      return isCampsite ? 'P' : '#';
    };

    // North padding & NW/NE corners
    for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
      const padCh = projectSeqTile(block[offsetRow]?.[c], isCampsite);
      for (let r = 0; r < offsetRow; r++) block[r][c] = padCh;
    }
    const nwCorner = projectSeqTile(block[offsetRow]?.[offsetCol], isCampsite);
    const neCorner = projectSeqTile(block[offsetRow]?.[offsetCol + rawCols - 1], isCampsite);
    for (let r = 0; r < offsetRow; r++) {
      for (let c = 0; c < offsetCol; c++) block[r][c] = nwCorner;
      for (let c = offsetCol + rawCols; c < blockCols; c++) block[r][c] = neCorner;
    }

    // South padding & SW/SE corners
    const southEdgeRow = offsetRow + rawRows - 1;
    for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
      const padCh = projectSeqTile(block[southEdgeRow]?.[c], isCampsite);
      for (let r = offsetRow + rawRows; r < blockRows; r++) block[r][c] = padCh;
    }
    const swCorner = projectSeqTile(block[southEdgeRow]?.[offsetCol], isCampsite);
    const seCorner = projectSeqTile(block[southEdgeRow]?.[offsetCol + rawCols - 1], isCampsite);
    for (let r = offsetRow + rawRows; r < blockRows; r++) {
      for (let c = 0; c < offsetCol; c++) block[r][c] = swCorner;
      for (let c = offsetCol + rawCols; c < blockCols; c++) block[r][c] = seCorner;
    }

    // West padding
    for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
      const padCh = projectSeqTile(block[r]?.[offsetCol], false);
      for (let c = 0; c < offsetCol; c++) block[r][c] = padCh;
    }

    // East padding (seal Campsite eastern cove water so Campsite remains enclosed on N/E/S)
    const eastEdgeCol = offsetCol + rawCols - 1;
    for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
      const padCh = projectSeqTile(block[r]?.[eastEdgeCol], isCampsite);
      for (let c = offsetCol + rawCols; c < blockCols; c++) block[r][c] = padCh;
    }
  } else if (
    placement.roomCoord === '3,2' ||
    placement.roomCoord === '3,0' ||
    placement.roomCoord === 'bog_raid_camp'
  ) {
    // Path to Border Town flush-stitched rooms ('3,2' 24x20, '3,0' 35x27, 'bog_raid_camp' 35x23):
    // project authored perimeter tiles verbatim so roads, forest edges, and open side clearings align 1:1.
    const projectPathTile = (ch: string | undefined): string => {
      if (
        ch === 'P' ||
        ch === '#' ||
        ch === ',' ||
        ch === '.' ||
        ch === ':' ||
        ch === ';' ||
        ch === '~'
      ) {
        return ch;
      }
      return '#';
    };

    for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
      const padCh = projectPathTile(block[offsetRow]?.[c]);
      for (let r = 0; r < offsetRow; r++) block[r][c] = padCh;
    }
    const nwCorner = projectPathTile(block[offsetRow]?.[offsetCol]);
    const neCorner = projectPathTile(block[offsetRow]?.[offsetCol + rawCols - 1]);
    for (let r = 0; r < offsetRow; r++) {
      for (let c = 0; c < offsetCol; c++) block[r][c] = nwCorner;
      for (let c = offsetCol + rawCols; c < blockCols; c++) block[r][c] = neCorner;
    }

    const southEdgeRow = offsetRow + rawRows - 1;
    for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
      const padCh = projectPathTile(block[southEdgeRow]?.[c]);
      for (let r = offsetRow + rawRows; r < blockRows; r++) block[r][c] = padCh;
    }
    const swCorner = projectPathTile(block[southEdgeRow]?.[offsetCol]);
    const seCorner = projectPathTile(block[southEdgeRow]?.[offsetCol + rawCols - 1]);
    for (let r = offsetRow + rawRows; r < blockRows; r++) {
      for (let c = 0; c < offsetCol; c++) block[r][c] = swCorner;
      for (let c = offsetCol + rawCols; c < blockCols; c++) block[r][c] = seCorner;
    }

    for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
      const padCh = projectPathTile(block[r]?.[offsetCol]);
      for (let c = 0; c < offsetCol; c++) block[r][c] = padCh;
    }

    const eastEdgeCol = offsetCol + rawCols - 1;
    for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
      const padCh = projectPathTile(block[r]?.[eastEdgeCol]);
      for (let c = offsetCol + rawCols; c < blockCols; c++) block[r][c] = padCh;
    }
  } else if (placement.roomCoord === '2,2') {
    // Flooded Cathedral Courtyard ('2,2'): project actual authored N, W, and E doorways and seal stone borders cleanly
    for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
      const edgeCh = block[offsetRow]?.[c];
      if (!isDoorwayOpeningTile(edgeCh)) continue;
      for (let r = 0; r < offsetRow; r++) {
        block[r][c] = ':';
      }
    }
    for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
      const westCh = block[r]?.[offsetCol];
      if (isDoorwayOpeningTile(westCh)) {
        for (let c = 0; c < offsetCol; c++) {
          block[r][c] = ':';
        }
      }
      const eastCh = block[r]?.[offsetCol + rawCols - 1];
      if (isDoorwayOpeningTile(eastCh)) {
        for (let c = offsetCol + rawCols; c < blockCols; c++) {
          block[r][c] = ':';
        }
      }
    }
  } else if (
    ORGANIC_APPROACH_VERBATIM_COORDS.has(placement.roomCoord) ||
    placement.roomCoord === 'bog_orc_p1' ||
    placement.roomCoord === 'bog_orc_p2' ||
    placement.roomCoord === 'bog_orc_p3' ||
    placement.roomCoord === 'bog_orc_p4' ||
    placement.roomCoord === 'bog_orc_mc1' ||
    placement.roomCoord === 'bog_orc_mc2' ||
    placement.roomCoord === 'bog_orc_mc3'
  ) {
    // Revised East Ravine L-shape approach rooms (35x14, 35x16, 29x20, 29x20) and seamless
    // 3-room Mire Clearing approach (20x30, 20x30, 25x30):
    // project each authored perimeter tile verbatim ('#', ';', '.', '~', ':', ',') across chunk padding
    // so cliff walls stay sealed, seams align 1:1 across adjacent rooms, the 2-tile northern clearing
    // gap opens directly into surrounding Bog Wilds, and the eastern stone road enters bog_orc_d1 cleanly.
    const projectRavineTile = (ch: string | undefined): string => {
      if (ch === '#' || ch === ';' || ch === '.' || ch === '~' || ch === ':' || ch === ',' || ch === 'P' || ch === '_') {
        return ch;
      }
      return '#';
    };

    // North padding & NW/NE corners
    for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
      const padCh = projectRavineTile(block[offsetRow]?.[c]);
      for (let r = 0; r < offsetRow; r++) {
        block[r][c] = padCh;
      }
    }
    const nwCorner = projectRavineTile(block[offsetRow]?.[offsetCol]);
    const neCorner = projectRavineTile(block[offsetRow]?.[offsetCol + rawCols - 1]);
    for (let r = 0; r < offsetRow; r++) {
      for (let c = 0; c < offsetCol; c++) block[r][c] = nwCorner;
      for (let c = offsetCol + rawCols; c < blockCols; c++) block[r][c] = neCorner;
    }

    // South padding & SW/SE corners
    const southEdgeRow = offsetRow + rawRows - 1;
    for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
      const padCh = projectRavineTile(block[southEdgeRow]?.[c]);
      for (let r = offsetRow + rawRows; r < blockRows; r++) {
        block[r][c] = padCh;
      }
    }
    const swCorner = projectRavineTile(block[southEdgeRow]?.[offsetCol]);
    const seCorner = projectRavineTile(block[southEdgeRow]?.[offsetCol + rawCols - 1]);
    for (let r = offsetRow + rawRows; r < blockRows; r++) {
      for (let c = 0; c < offsetCol; c++) block[r][c] = swCorner;
      for (let c = offsetCol + rawCols; c < blockCols; c++) block[r][c] = seCorner;
    }

    // West padding
    for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
      const padCh = projectRavineTile(block[r]?.[offsetCol]);
      for (let c = 0; c < offsetCol; c++) {
        block[r][c] = padCh;
      }
    }

    // East padding
    const eastEdgeCol = offsetCol + rawCols - 1;
    for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
      const padCh = projectRavineTile(block[r]?.[eastEdgeCol]);
      for (let c = offsetCol + rawCols; c < blockCols; c++) {
        block[r][c] = padCh;
      }
    }

    // Smooth 3-tile east funnel from Stone Mire (bog_orc_p2, east doorway at block rows 7..11)
    // into Mire Path (bog_orc_p3, west doorway at block rows 10..14) so traversal is full-width and snag-free.
    if (placement.roomCoord === 'bog_orc_p2') {
      for (let step = 0; step < blockCols - (offsetCol + rawCols); step++) {
        const c = offsetCol + rawCols + step;
        const startR = 7 + step;
        const endR = 11 + step;
        for (let r = 0; r < blockRows; r++) {
          block[r][c] = r >= startR && r <= endR ? ';' : '#';
        }
      }
    }
  } else if (placement.chunksW > 2 || placement.chunksH > 2) {
    // Large multi-chunk rooms (3x3 boss arenas such as 1,0, -1,2, 1,2, 2,-2):
    // project every walkable or gate ('G') tile on each routed perimeter straight through padding to the outer border.
    if (hasNorthDoor) {
      const northEdgeRow = offsetRow;
      for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
        const edgeCh = block[northEdgeRow]?.[c];
        if (!isDoorwayOpeningTile(edgeCh)) continue;
        const isGate = edgeCh === 'G';
        if (isGate && offsetRow > 0) {
          block[northEdgeRow][c] = ':';
        }
        for (let r = 0; r < offsetRow; r++) {
          block[r][c] = isGate && r === 0 ? 'G' : ':';
        }
      }
    }
    if (hasSouthDoor) {
      const southEdgeRow = offsetRow + rawRows - 1;
      for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
        const edgeCh = block[southEdgeRow]?.[c];
        if (!isDoorwayOpeningTile(edgeCh)) continue;
        const isGate = edgeCh === 'G';
        if (isGate && southEdgeRow < blockRows - 1) {
          block[southEdgeRow][c] = ':';
        }
        for (let r = offsetRow + rawRows; r < blockRows; r++) {
          block[r][c] = isGate && r === blockRows - 1 ? 'G' : ':';
        }
      }
    }
    if (hasWestDoor) {
      const westEdgeCol = offsetCol;
      for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
        const edgeCh = block[r]?.[westEdgeCol];
        if (!isDoorwayOpeningTile(edgeCh)) continue;
        const isGate = edgeCh === 'G';
        if (isGate && offsetCol > 0) {
          block[r][westEdgeCol] = ':';
        }
        for (let c = 0; c < offsetCol; c++) {
          block[r][c] = isGate && c === 0 ? 'G' : ':';
        }
      }
    }
    if (hasEastDoor) {
      const eastEdgeCol = offsetCol + rawCols - 1;
      for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
        const edgeCh = block[r]?.[eastEdgeCol];
        if (!isDoorwayOpeningTile(edgeCh)) continue;
        const isGate = edgeCh === 'G';
        if (isGate && eastEdgeCol < blockCols - 1) {
          block[r][eastEdgeCol] = ':';
        }
        for (let c = offsetCol + rawCols; c < blockCols; c++) {
          block[r][c] = isGate && c === blockCols - 1 ? 'G' : ':';
        }
      }
    }
  } else {
    // Standard 2x2 rooms: carve padding causeways on cardinal sides that have a doorway opening
    if (hasNorthDoor) {
      for (let r = 0; r < offsetRow; r++) {
        for (let c = 4; c <= 15; c++) {
          block[r][c] = ':';
        }
      }
      for (let c = 8; c <= 11; c++) {
        if (block[offsetRow]?.[c] === '#') block[offsetRow][c] = ':';
      }
    }

    if (hasSouthDoor) {
      const southEdgeRow = offsetRow + rawRows - 1;
      if (placement.roomCoord === '3,0') {
        for (let c = offsetCol; c < offsetCol + rawCols && c < blockCols; c++) {
          if (block[southEdgeRow]?.[c] === 'G') {
            block[southEdgeRow][c] = ':';
          }
        }
      }
      for (let r = offsetRow + rawRows; r < blockRows; r++) {
        for (let c = 4; c <= 15; c++) {
          block[r][c] =
            placement.roomCoord === '3,0' && r === blockRows - 1 ? 'G' : ':';
        }
      }
      for (let c = 8; c <= 11; c++) {
        if (block[offsetRow + rawRows - 1]?.[c] === '#') {
          block[offsetRow + rawRows - 1][c] = ':';
        }
      }
    }

    if (hasWestDoor) {
      for (let r = 4; r <= 13; r++) {
        for (let c = 0; c < offsetCol; c++) {
          block[r][c] = ':';
        }
      }
      for (const r of [8, 9]) {
        if (block[r]?.[offsetCol] === '#') block[r][offsetCol] = ':';
      }
    }

    if (hasEastDoor) {
      const eastEdgeCol = offsetCol + rawCols - 1;
      if (placement.roomCoord === '3,0') {
        for (let r = offsetRow; r < offsetRow + rawRows && r < blockRows; r++) {
          if (block[r]?.[eastEdgeCol] === 'G') {
            block[r][eastEdgeCol] = ':';
          }
        }
      }
      for (let r = 4; r <= 13; r++) {
        for (let c = offsetCol + rawCols; c < blockCols; c++) {
          block[r][c] =
            placement.roomCoord === '3,0' && c === blockCols - 1 ? 'G' : ':';
        }
      }
      for (const r of [8, 9]) {
        if (block[r]?.[eastEdgeCol] === '#') block[r][eastEdgeCol] = ':';
      }
    }
  }

  // For '3,0' (Border Town Gate Approach), seal the 4-tile south road exit (authored cols 10..13 -> block cols 13..16)
  // with the Rusted Gate ('G') into Border Town (4,0) until unlocked.
  if (placement.roomCoord === '3,0') {
    for (let c = offsetCol + 10; c <= offsetCol + 13 && c < blockCols; c++) {
      block[blockRows - 1][c] = 'G';
    }
  }

  const startR = subCy * CHUNK_ROWS;
  const startC = subCx * CHUNK_COLS;
  const grid10x9: string[] = [];
  for (let r = 0; r < CHUNK_ROWS; r++) {
    grid10x9.push(block[startR + r].slice(startC, startC + CHUNK_COLS).join(''));
  }

  const rowTag = placement.chunksH > 2 ? (subCy === 0 ? 'N' : subCy === 1 ? 'C' : 'S') : subCy === 0 ? 'N' : 'S';
  const colTag = placement.chunksW > 2 ? (subCx === 0 ? 'W' : subCx === 1 ? 'C' : 'E') : subCx === 0 ? 'W' : 'E';
  const quadrantTag = `${rowTag}${colTag}`;
  const cleanTitle = (roomDef?.title || placement.title).replace(/^M0\d\s+THE\s+BOG\s*[·—-]\s*/i, '');
  const isUnifiedMireClearing =
    placement.roomCoord === 'bog_orc_mc1' ||
    placement.roomCoord === 'bog_orc_mc2' ||
    placement.roomCoord === 'bog_orc_mc3';
  return {
    title: isUnifiedMireClearing ? cleanTitle : `${cleanTitle} (${quadrantTag})`,
    grid10x9,
  };
}

/**
 * Builds a `10×9` Set-Path Corridor chunk connecting two adjacent authored Bog RoomDefinitions.
 * Corridors adjacent to Sanctuary nodes (`-3,0` Starting Clearing or `0,0` Campfire) have 0 spawns;
 * other Set-Path corridors spawn 0–1 enemy.
 */
function buildSetPathCorridorChunk10x9(
  corridor: SetPathCorridorSpec,
  chunkHash: number
): ChunkBlueprint {
  const { cx, cy, orientation, title: label } = corridor;
  const isCorrosiveMireChannel = Boolean(corridor.isCorrosiveChannel);

  let grid10x9: string[];
  if (corridor.stairPrefab) {
    const isWestHalf =
      corridor.walledSides?.includes('W') || label.endsWith('(West)');
    const isEastHalf =
      corridor.walledSides?.includes('E') || label.endsWith('(East)');
    const openTerraceSide: 'E' | 'W' | 'BOTH' =
      isWestHalf && !isEastHalf ? 'E' : isEastHalf && !isWestHalf ? 'W' : 'BOTH';
    const floorChar =
      corridor.stairFloorChar ?? (corridor.walledSides?.length ? ';' : '.');
    grid10x9 = buildCorridorChunkFromStairPrefab(corridor.stairPrefab, {
      floorChar,
      mirrorX: corridor.stairMirrorX,
      openTerraceSide,
    });
  } else {
    const variant = Math.abs(chunkHash >>> 2) % 4;
    if (isCorrosiveMireChannel) {
      const hMire: string[][] = [
        [
          ',,,~~~~,,,',
          ',,P~~~~P,,',
          ',,~~.~~~,,',
          '~~..~~~.~~',
          '~~.::::.~~',
          '~~.~~~~.~~',
          ',,~~~~~~,,',
          ',,P~~~~P,,',
          ',,,~~~~,,,',
        ],
        [
          ',,~~~~~~,,',
          ',P~~..~~P,',
          ',~~~::~~~,',
          '~..::::..~',
          '~..~~~~..~',
          '~~~.~~.~~~',
          ',~~P~~P~~,',
          ',,~~~~~~,,',
          ',,,~~~~,,,',
        ],
        [
          ',,,~~~~,,,',
          ',P~~,,~~P,',
          ',~~.~~.~~,',
          '~..~::~..~',
          '~.::::::.~',
          '~..~::~..~',
          ',~~.~~.~~,',
          ',,P~~~~P,,',
          ',,,~~~~,,,',
        ],
        [
          ',,,~~~~,,,',
          ',,P~~~~P,,',
          ',~~.,,~~,,',
          '~~.::::.~~',
          '~::..~~::~',
          '~~.::::.~~',
          ',,~~,.~~,,',
          ',,P~~~~P,,',
          ',,,~~~~,,,',
        ],
      ];
      const vMire: string[][] = [
        [
          ',,,~~~~,,,',
          ',,P~~~~P,,',
          ',,~~.~~~,,',
          ',,~~::~.,,',
          '~~.::::.~~',
          ',,.~::~.,,',
          ',,~~~.~~,,',
          ',,P~~~~P,,',
          ',,,~~~~,,,',
        ],
        [
          ',,~~::~~,,',
          ',P~::::~P,',
          ',~~.~~.~~,',
          ',~..~~..~,',
          '~~.::::.~~',
          ',~..~~..~,',
          ',~~.~~.~~,',
          ',P~::::~P,',
          ',,~~::~~,,',
        ],
        [
          ',,,~~~~,,,',
          ',P~.::.~P,',
          ',~~.::.~~,',
          ',,.::::.,,',
          '~~.::::.~~',
          ',,.::::.,,',
          ',~~.::.~~,',
          ',P~.::.~P,',
          ',,,~~~~,,,',
        ],
        [
          ',,,~~~~,,,',
          ',,P~~~~P,,',
          ',~..~~..~,',
          ',~.::::.~,',
          '~~.::::.~~',
          ',~.::::.~,',
          ',~..~~..~,',
          ',,P~~~~P,,',
          ',,,~~~~,,,',
        ],
      ];
      grid10x9 = orientation === 'H' ? hMire[variant] : vMire[variant];
    } else {
      const hRoad: string[][] = [
        [
          ',,P,::::,,',
          ',~~..::..,',
          ',~..::::.~',
          '..::::::::',
          '::::::::::',
          '..::::::..',
          ',~~..::.~,',
          ',,P~::::P,',
          ',,,~~~~,,,',
        ],
        [
          ',,,..::,,,',
          ',P..::::P,',
          ',~~.;;;;~,',
          '::::;;;;::',
          '::::::::::',
          ':::;;;;:::',
          ',~..::::.~',
          ',,P..::..,',
          ',,,,~~~~,,',
        ],
        [
          ',,P~....P,',
          ',~~..::..,',
          ',,..::::.,',
          ':::::::.::',
          '::::::::::',
          ':::..:::::',
          ',,~~::::~,',
          ',P,~~..~P,',
          ',,,~~~~,,,',
        ],
        [
          ',,~~~~,,,,',
          ',P~..::.P,',
          ',,..::::.,',
          '::::::::::',
          '::::..::::',
          '::::::::::',
          ',,.::::.~,',
          ',,P..::~~,',
          ',,,,~~~~,,',
        ],
      ];
      const vRoad: string[][] = [
        [
          ',,,::::,,,',
          ',,P::::P,,',
          ',~..::..~,',
          ',,.::::.,,',
          '::::::::::',
          ',,.::::.,,',
          ',~..::..~,',
          ',,P::::P,,',
          ',,,::::,,,',
        ],
        [
          ',,,::::,,,',
          ',P.::::.P,',
          ',~.;;;;.~,',
          ',,.::::.,,',
          '::::::::::',
          ',~.;;;;.~,',
          ',,.::::.,,',
          ',P.::::.P,',
          ',,,::::,,,',
        ],
        [
          ',,,::::,,,',
          ',,P.::..P,',
          ',~..::.~,,',
          ',,.::::.,,',
          '::::..::::',
          ',,.::::.,,',
          ',~..::.~,,',
          ',,P.::..P,',
          ',,,::::,,,',
        ],
        [
          ',,,::::,,,',
          ',,P::::P,,',
          ',~~::::~~,',
          ',,.::::.,,',
          '::::::::::',
          ',,.::::.,,',
          ',~~::::~~,',
          ',,P::::P,,',
          ',,,::::,,,',
        ],
      ];
      grid10x9 = orientation === 'H' ? hRoad[variant] : vRoad[variant];
    }
  }

  const isSanctuaryBuffer = isNearSanctuaryRoom(cx, cy);
  const guaranteedEnemy = !isSanctuaryBuffer ? corridor.stairEnemySpawn : undefined;
  const shouldSpawnEnemy = Boolean(guaranteedEnemy) || (!isSanctuaryBuffer && (chunkHash & 1) === 0);
  const spawnType =
    guaranteedEnemy?.type || ((chunkHash >>> 1) % 2 === 0 ? 'bog_crawler' : 'orc_scout');
  const spawnName =
    guaranteedEnemy?.name ||
    (spawnType === 'bog_crawler' ? 'Causeway Skitterer' : 'Causeway Scout');

  // Optional hidden loot cache/chest ('C' / 'V') tucked onto a verified dry landing of a stair chunk
  let lootTile: [number, number] | null = null;
  if (corridor.stairPrefab && corridor.stairHiddenLoot) {
    const lootCandidates: Array<[number, number]> = [
      // Prefer Ex. 2 mid-landing dry pockets (interior rows 1..6) away from seam edges
      [2, 2],
      [7, 2],
      [3, 2],
      [6, 2],
      [2, 3],
      [7, 3],
      [1, 2],
      [8, 2],
      [1, 0],
      [8, 0],
      [1, 8],
      [8, 8],
    ];
    for (const [lx, ly] of lootCandidates) {
      const ch = grid10x9[ly]?.[lx];
      if (ch === '.' || ch === ';' || ch === ':') {
        const rowChars = grid10x9[ly].split('');
        rowChars[lx] = corridor.stairHiddenLoot;
        grid10x9[ly] = rowChars.join('');
        lootTile = [lx, ly];
        break;
      }
    }
  }

  // Pick a guaranteed safe walkable tile (never inside '#', '_', 'P', or the hidden loot tile) for stair corridors
  let spawnX = 5;
  let spawnY = 4;
  if (corridor.stairPrefab) {
    const candidates: Array<[number, number]> = [
      [3, 2],
      [6, 2],
      [2, 2],
      [7, 2],
      [5, 0],
      [4, 8],
      [5, 8],
      [4, 0],
      [5, 4],
      [4, 4],
    ];
    for (const [tx, ty] of candidates) {
      if (lootTile && lootTile[0] === tx && lootTile[1] === ty) continue;
      const ch = grid10x9[ty]?.[tx];
      if (ch === '.' || ch === ';' || ch === ':' || ch === '/') {
        spawnX = tx;
        spawnY = ty;
        break;
      }
    }
  }

  return {
    title: corridor.stairPrefab
      ? `Volumetric Stairway (${label})`
      : isCorrosiveMireChannel
        ? `Corrosive Mire Channel (${label})`
        : `Set-Path Causeway (${label})`,
    isLandmark: true,
    isSetPath: true,
    hasDeepDungeon: false,
    grid10x9,
    spawns: shouldSpawnEnemy
      ? [
          {
            type: spawnType,
            localTileX: spawnX,
            localTileY: spawnY,
            name: spawnName,
          },
        ]
      : [],
  };
}

// ─── 1. OFF-PATH WILDERNESS LANDMARK CHUNKS (10×9 TILES EACH) ────────────────

/**
 * Canonical database definition for `AUTHORED_LANDMARK_CHUNKS` — off-path Bog Expanse landmarks including Drowned Reliquary Shrine (`bog_wurm_queen`), Overgrown Munitions Depot (`camelot_knight`), and Sunken Brood Mire Nest (`bog_wurm_queen`).
 */
export const AUTHORED_LANDMARK_CHUNKS: Record<string, ChunkBlueprint> = {
  // Drowned Reliquary Shrine at Chunk (4, 6) (Off-Path Landmark — Bog Wurm Queen)
  '4,6': {
    title: 'Drowned Reliquary Shrine',
    isLandmark: true,
    isSetPath: false,
    hasDeepDungeon: false,
    grid10x9: [
      '###....###',
      '#,P~~~~P,#',
      '#,~~::~~,#',
      '#,~::!:~,#',
      '...:C::...',
      '#,~~::~~,#',
      '#,~~~~~~,#',
      '#,P....P,#',
      '###....###',
    ],
    spawns: [
      {
        type: 'bog_wurm_queen',
        localTileX: 3,
        localTileY: 6,
        name: 'Bog Wurm Queen',
        emissiveColor: '#a855f7',
      },
      {
        type: 'bog_crawler',
        localTileX: 7,
        localTileY: 7,
        name: 'Reliquary Mire Stalker',
      },
    ],
  },

  // Sunken Brood Mire Nest at Chunk (8, 42) (Deep Southwest Off-Path Brood Nest; Hivelord relocated to Albion Prison Floor 2)
  '8,42': {
    title: 'Sunken Brood Mire Nest',
    isLandmark: true,
    isSetPath: false,
    hasDeepDungeon: false,
    grid10x9: [
      '###~~~~###',
      '#,P~~~~P,#',
      '#,~~~~~~,#',
      '#,~::::~,#',
      '~~::V!::~~',
      '#,~::::~,#',
      '#,~~~~~~,#',
      '#,P.C..P,#',
      '###~~~~###',
    ],
    spawns: [
      {
        type: 'bog_wurm_queen',
        localTileX: 5,
        localTileY: 2,
        name: 'Abyssal Brood Queen',
        emissiveColor: '#a855f7',
        isAbyssElite: true,
      },
      {
        type: 'bog_wurm',
        localTileX: 2,
        localTileY: 6,
        name: 'Hive Brood Wurm',
        emissiveColor: '#34d399',
      },
      {
        type: 'bog_crawler',
        localTileX: 7,
        localTileY: 7,
        name: 'Hive Chitin Flanker',
      },
    ],
  },

  // Overgrown Munitions Depot at Chunk (57, 10) (Off-Path Landmark — Camelot Knight Warden)
  '57,10': {
    title: 'Overgrown Munitions Depot',
    isLandmark: true,
    isSetPath: false,
    hasDeepDungeon: false,
    grid10x9: [
      '###;;;;###',
      '###;;;;###',
      '##;;::;;##',
      '#,;:::;;,#',
      ';;;:V:;;;;',
      '#,;;:C:;,#',
      '##;;::;;##',
      '###;;;;###',
      '###;;;;###',
    ],
    spawns: [
      {
        type: 'camelot_siege_knight',
        localTileX: 5,
        localTileY: 4,
        name: 'Camelot Depot Warden',
        emissiveColor: '#38bdf8',
      },
      {
        type: 'camelot_knight',
        localTileX: 3,
        localTileY: 5,
        name: 'Camelot Munitions Sentry',
      },
    ],
  },
};

// ─── 2. DETERMINISTIC PROCEDURAL FILL CHUNK TEMPLATES (10×9 TILES) ───────────

const PROCEDURAL_BOG_CHUNK_TEMPLATES: Array<{
  title: string;
  grid10x9: string[];
}> = [
  {
    title: 'Downed Timber Crossing',
    grid10x9: [
      '###....###',
      '#,P....P,#',
      '#,##..##,#',
      '#,......,#',
      '..........',
      '#,..~~..,#',
      '#,##~~##,#',
      '#,......,#',
      '###....###',
    ],
  },
  {
    title: 'Mire Pool Causeway',
    grid10x9: [
      '###....###',
      '#,~~..~~,#',
      '#,~~::~~,#',
      '#,..::..,#',
      '....::....',
      '#,..::..,#',
      '#,~~::~~,#',
      '#,~~..~~,#',
      '###....###',
    ],
  },
  {
    title: 'Sunken Pillar Grove',
    grid10x9: [
      '###::::###',
      '#,P::::P,#',
      '#,..::..,#',
      '#,P.::.P,#',
      '::::..::::',
      '#,P.::.P,#',
      '#,..::..,#',
      '#,P::::P,#',
      '###::::###',
    ],
  },
  {
    title: 'Peat Bog Hollow',
    grid10x9: [
      '###;;;;###',
      '#,;;;;;;,#',
      '#,;.##.;,#',
      '#,;;..;;,#',
      ';;;;..;;;;',
      '#,;;..;;,#',
      '#,;.~~.;,#',
      '#,;;;;;;,#',
      '###;;;;###',
    ],
  },
  {
    title: 'Corrosive Creek Bridge',
    grid10x9: [
      '###....###',
      '#,~~~~~~,#',
      '#,~~::~~,#',
      '#,..::..,#',
      '::::..::::',
      '#,..::..,#',
      '#,~~::~~,#',
      '#,~~~~~~,#',
      '###....###',
    ],
  },
  {
    title: 'Overgrown Flagstone Trail',
    grid10x9: [
      '###....###',
      '#,P.::.P,#',
      '#,..::..,#',
      '#,##::##,#',
      '..........',
      '#,##::##,#',
      '#,..::..,#',
      '#,P.::.P,#',
      '###....###',
    ],
  },
];

const DEEP_FOG_DUNGEON_CHUNK_TEMPLATE: string[] = [
  '##########',
  '#,P~~~~P,#',
  '#,~::::~,#',
  '#,::::::,#',
  '::::.:V::#',
  '#,::::::,#',
  '#,~::::~,#',
  '#,P~~~~P,#',
  '##########',
];

/**
 * Seals outer perimeter edges (`cx === 0`, `cx === 25`, `cy === 0`, `cy === 17`),
 * places off-path caches (`C` / `V`) in organic nooks adjacent to trees/walls,
 * defaults any unfilled cell to `#`, and guarantees internal chunk border openings
 * for non-authored wilderness chunks (while keeping Deep-Fog pocket mini-dungeons
 * outlined with solid `#` walls and a single West entrance).
 */
function finalizeChunkGridBorders(
  rawGrid10x9: string[],
  cx: number,
  cy: number,
  _chunkHash: number,
  _isLandmark: boolean,
  _distFromSetPath: number,
  hasDeepDungeon: boolean,
  isAuthoredRoom: boolean = false,
  walledSides?: Array<'N' | 'S' | 'E' | 'W'>
): string[] {
  const matrix = Array.from({ length: CHUNK_ROWS }, (_, r) => {
    const row = String(rawGrid10x9[r] ?? '');
    return row
      .padEnd(CHUNK_COLS, '#')
      .slice(0, CHUNK_COLS)
      .split('')
      .map((ch) => (!ch || ch === ' ' ? '#' : ch));
  });

  // Ensure internal chunk seam openings are walkable for procedural / corridor chunks
  // (Authored room blocks already carve their exact doorway openings and keep closed walls solid '#',
  // and Deep-Fog pocket mini-dungeons have only a single West entrance at row 4, col 0)
  if (hasDeepDungeon) {
    for (let c = 0; c < CHUNK_COLS; c++) {
      matrix[0][c] = '#';
      matrix[CHUNK_ROWS - 1][c] = '#';
    }
    for (let r = 0; r < CHUNK_ROWS; r++) {
      matrix[r][CHUNK_COLS - 1] = '#';
      matrix[r][0] = r === 4 && cx > 0 ? ':' : '#';
    }
  } else if (!isAuthoredRoom) {
    if (cy > 0) {
      matrix[0][4] = matrix[0][4] === '#' ? '.' : matrix[0][4];
      matrix[0][5] = matrix[0][5] === '#' ? '.' : matrix[0][5];
    }
    if (cy < EXPANSE_CHUNKS_Y - 1) {
      matrix[CHUNK_ROWS - 1][4] =
        matrix[CHUNK_ROWS - 1][4] === '#' ? '.' : matrix[CHUNK_ROWS - 1][4];
      matrix[CHUNK_ROWS - 1][5] =
        matrix[CHUNK_ROWS - 1][5] === '#' ? '.' : matrix[CHUNK_ROWS - 1][5];
    }
    if (cx > 0) {
      matrix[4][0] = matrix[4][0] === '#' ? '.' : matrix[4][0];
    }
    if (cx < EXPANSE_CHUNKS_X - 1) {
      matrix[4][CHUNK_COLS - 1] =
        matrix[4][CHUNK_COLS - 1] === '#' ? '.' : matrix[4][CHUNK_COLS - 1];
    }

    // Seal the outer walls of all Walled Mini-Dungeon Complex corridors & approach chutes
    // driven directly by each corridor chunk's `walledSides` specification.
    if (walledSides && walledSides.length > 0) {
      if (walledSides.includes('N')) {
        for (let c = 0; c < CHUNK_COLS; c++) {
          matrix[0][c] = '#';
        }
      }
      if (walledSides.includes('S')) {
        for (let c = 0; c < CHUNK_COLS; c++) {
          matrix[CHUNK_ROWS - 1][c] = '#';
        }
      }
      if (walledSides.includes('W')) {
        for (let r = 0; r < CHUNK_ROWS; r++) {
          matrix[r][0] = '#';
        }
      }
      if (walledSides.includes('E')) {
        for (let r = 0; r < CHUNK_ROWS; r++) {
          matrix[r][CHUNK_COLS - 1] = '#';
        }
      }
    }
  }

  // Open the outer perimeter of the Wilds (cy=0, cy=49, cx=0, cx=61) with natural marsh passages
  // so players wandering deep into the Wilds can walk completely off the map into endless Aether Fog.
  if (cy === 0 && !hasDeepDungeon) {
    for (let c = 0; c < CHUNK_COLS; c++) {
      matrix[0][c] = c >= 3 && c <= 6 ? '.' : ',';
    }
  }
  if (cy === EXPANSE_CHUNKS_Y - 1 && !hasDeepDungeon) {
    for (let c = 0; c < CHUNK_COLS; c++) {
      matrix[CHUNK_ROWS - 1][c] = c >= 3 && c <= 6 ? '.' : ',';
    }
  }
  if (cx === 0 && !hasDeepDungeon) {
    for (let r = 0; r < CHUNK_ROWS; r++) {
      matrix[r][0] = r >= 3 && r <= 5 ? '.' : ',';
    }
  }
  if (cx === EXPANSE_CHUNKS_X - 1 && !hasDeepDungeon) {
    for (let r = 0; r < CHUNK_ROWS; r++) {
      matrix[r][CHUNK_COLS - 1] = r >= 3 && r <= 5 ? '.' : ',';
    }
  }

  return matrix.map((r) => r.join(''));
}

/**
 * Executes `resolveChunkBlueprint` (resolve chunk blueprint) in `chunkStreamingSystem.ts`.
 */
export function resolveChunkBlueprint(
  seed: number,
  cx: number,
  cy: number,
  clvl: number = 1
): ChunkBlueprint {
  const key = `${cx},${cy}`;
  const chunkHash = hashChunk2D(seed, cx, cy) >>> 0;
  const distFromSetPath = getChunkDistanceFromSetPath(cx, cy);

  // 1. Authored M00 Bog RoomDefinition Node (2x2 or 3x3 chunk block)
  const bogRoomPlacement = getUnifiedBogRoomAtChunk(cx, cy);
  if (bogRoomPlacement) {
    const subCx = cx - bogRoomPlacement.startCx;
    const subCy = cy - bogRoomPlacement.startCy;
    const stamped = stampAuthoredRoomToChunk10x9(bogRoomPlacement, subCx, subCy);
    return {
      title: stamped.title,
      isLandmark: true,
      isSetPath: true,
      hasDeepDungeon: false,
      authoredRoomCoord: bogRoomPlacement.roomCoord,
      grid10x9: finalizeChunkGridBorders(
        stamped.grid10x9,
        cx,
        cy,
        chunkHash,
        true,
        0,
        false,
        true
      ),
      spawns: [],
    };
  }

  // 2. Set-Path Causeway Corridor Chunk (connector between Bog rooms)
  const corridor = SET_PATH_CORRIDOR_BY_CHUNK[key];
  if (corridor) {
    const corrBp = buildSetPathCorridorChunk10x9(corridor, chunkHash);
    return {
      ...corrBp,
      grid10x9: finalizeChunkGridBorders(
        corrBp.grid10x9,
        cx,
        cy,
        chunkHash,
        true,
        0,
        false,
        false,
        corridor.walledSides
      ),
    };
  }

  // 3. Hand-Authored Off-Path Wilderness Landmark Chunk
  const landmark = AUTHORED_LANDMARK_CHUNKS[key];
  if (landmark) {
    return {
      title: landmark.title,
      isLandmark: true,
      isSetPath: landmark.isSetPath,
      hasDeepDungeon: landmark.hasDeepDungeon,
      grid10x9: finalizeChunkGridBorders(
        landmark.grid10x9,
        cx,
        cy,
        chunkHash,
        true,
        distFromSetPath,
        false,
        false
      ),
      spawns: landmark.spawns,
    };
  }

  // 4. Deep-Fog Dungeon Chunk (distFromSetPath >= 3 -> spawns Aether Fog Loop Dungeon entrance 'D')
  const hasDeepDungeon = isDeepFogDungeonChunk(seed, cx, cy);
  if (hasDeepDungeon) {
    const dungeonGrid = finalizeChunkGridBorders(
      DEEP_FOG_DUNGEON_CHUNK_TEMPLATE,
      cx,
      cy,
      chunkHash,
      false,
      distFromSetPath,
      true,
      false
    );
    const knightArchetypes = ['camelot_knight', 'camelot_duelist_knight', 'camelot_siege_knight'] as const;
    const pickedCaptainType = knightArchetypes[(chunkHash >>> 2) % knightArchetypes.length];
    const pickedGuardType = knightArchetypes[((chunkHash >>> 2) + 1) % knightArchetypes.length];
    const wardenPool = [
      {
        type: pickedCaptainType,
        title: 'Abyssal Camelot Captain (Elite)',
        escortType: pickedGuardType,
        escortTitle: 'Camelot Vault Guard',
        onWater: false,
      },
      {
        type: 'bog_wurm_queen',
        title: 'Abyssal Bog Wurm Queen',
        escortType: 'bog_crawler',
        escortTitle: 'Mire Brood Flanker',
        onWater: true,
      },
      {
        type: 'orc_warrior',
        title: 'Deep-Fog Warbringer (Elite)',
        escortType: 'orc_scout',
        escortTitle: 'Fog Overwatch Scout',
        onWater: false,
      },
    ];
    const pickedWarden = wardenPool[chunkHash % wardenPool.length] || wardenPool[0];
    return {
      title: `Abyssal Fog Loop Dungeon [${cx},${cy}]`,
      isLandmark: false,
      isSetPath: false,
      hasDeepDungeon: true,
      grid10x9: dungeonGrid,
      spawns: [
        {
          type: pickedWarden.type,
          localTileX: pickedWarden.onWater ? 4 : 5,
          localTileY: pickedWarden.onWater ? 1 : 5,
          name: pickedWarden.title,
          emissiveColor: '#f43f5e',
          isAbyssElite: true,
          isDungeonGuardian: true,
        },
        {
          type: pickedWarden.escortType,
          localTileX: 7,
          localTileY: pickedWarden.onWater ? 4 : 3,
          name: pickedWarden.escortTitle,
          emissiveColor: '#c084fc',
          isDungeonGuardian: true,
        },
      ],
    };
  }

  // 5. Procedural Off-Path Aether Fog Wilderness Chunk (Terrain-Fit Tactical Squads)
  const template =
    PROCEDURAL_BOG_CHUNK_TEMPLATES[chunkHash % PROCEDURAL_BOG_CHUNK_TEMPLATES.length] ||
    PROCEDURAL_BOG_CHUNK_TEMPLATES[0];
  const finalizedGrid = finalizeChunkGridBorders(
    template.grid10x9,
    cx,
    cy,
    chunkHash,
    false,
    distFromSetPath,
    false,
    false
  );

  const spawns: ChunkEnemySpawnSpec[] = [];
  const outerFogDepth = getOuterFogPenetrationDepth(cx, cy);
  const isOuterFog = outerFogDepth >= 1;
  const effectiveTierScore =
    (isOuterFog ? outerFogDepth + 2 : 1) + Math.floor(Math.max(1, clvl) / 2);

  // Enforce Sanctuary Buffer Zone around Drop-Pod (-3,0) and First Campfire (0,0) with zero adjacent off-path spawns
  if (distFromSetPath >= 1 && !isNearSanctuaryRoom(cx, cy)) {
    // Open interior Wilds stay airy and exploratory; Outer Fog perimeter spawns denser squads
    const shouldSpawnSquad = !isOuterFog
      ? (chunkHash >>> 2) % 3 === 0
      : (chunkHash >>> 2) % 2 === 0;

    if (shouldSpawnSquad) {
      const waterTiles: Array<{ x: number; y: number }> = [];
      const chokeTiles: Array<{ x: number; y: number }> = [];
      const coverTiles: Array<{ x: number; y: number }> = [];
      const openDryTiles: Array<{ x: number; y: number }> = [];

      const isObstacle = (ch: string | undefined): boolean =>
        ch === '#' || ch === 'P' || ch === 'T' || ch === 'R';
      const isDryWalkable = (ch: string | undefined): boolean =>
        ch === '.' || ch === ',' || ch === ';' || ch === ':';

      for (let y = 1; y < CHUNK_ROWS - 1; y++) {
        for (let x = 1; x < CHUNK_COLS - 1; x++) {
          const ch = finalizedGrid[y]?.[x];
          if (ch === '~') {
            waterTiles.push({ x, y });
          } else if (isDryWalkable(ch)) {
            const nearObstacle =
              isObstacle(finalizedGrid[y - 1]?.[x]) ||
              isObstacle(finalizedGrid[y + 1]?.[x]) ||
              isObstacle(finalizedGrid[y]?.[x - 1]) ||
              isObstacle(finalizedGrid[y]?.[x + 1]);
            const inCenterBand = x >= 3 && x <= 6 && y >= 2 && y <= 6;
            if (ch === ':' && inCenterBand) {
              chokeTiles.push({ x, y });
            } else if (nearObstacle) {
              coverTiles.push({ x, y });
            } else {
              openDryTiles.push({ x, y });
            }
          }
        }
      }

      const used = new Set<string>();
      const pickTile = (
        primary: Array<{ x: number; y: number }>,
        fallback: Array<{ x: number; y: number }>,
        hashOffset: number
      ): { x: number; y: number } | null => {
        const pool = primary.filter((t) => !used.has(`${t.x},${t.y}`));
        const active =
          pool.length > 0 ? pool : fallback.filter((t) => !used.has(`${t.x},${t.y}`));
        if (active.length === 0) return null;
        const chosen = active[(chunkHash + hashOffset) % active.length];
        used.add(`${chosen.x},${chosen.y}`);
        return chosen;
      };

      const isDeepAbyss = outerFogDepth >= 2;
      const isVeryDeep = outerFogDepth >= 3;
      const eliteTone = isVeryDeep ? '#f43f5e' : isDeepAbyss ? '#c084fc' : undefined;
      const dryFallback = [...openDryTiles, ...coverTiles, ...chokeTiles];

      // Choose cohesive terrain-fit tactical squad (Water Wurm Ambush · Camelot Ruin Patrol · Orc Choke & Overwatch · Crawler Flankers)
      const hasRichWater = waterTiles.length >= 4;
      const hasStoneChoke = chokeTiles.length >= 4;

      if (hasRichWater && (effectiveTierScore >= 3 || (chunkHash & 1) === 0)) {
        // 1. Wurm Marsh Ambush: Bog Wurm (or solo rare deep Queen in Outer Fog) directly on '~' + Crawler flanker on dry cover (max 2)
        const isDeepQueen = outerFogDepth >= 3 && (chunkHash >>> 4) % 5 === 0;
        const t1 = pickTile(waterTiles, dryFallback, 1);
        if (t1) {
          spawns.push({
            type: isDeepQueen ? 'bog_wurm_queen' : 'bog_wurm',
            localTileX: t1.x,
            localTileY: t1.y,
            ...(isDeepQueen
              ? { name: 'Bog Wurm Queen', emissiveColor: '#a855f7', isAbyssElite: true }
              : isDeepAbyss
                ? { name: 'Fog-Touched Bog Wurm', emissiveColor: eliteTone, isAbyssElite: isVeryDeep }
                : {}),
          });
        }
        if (!isDeepQueen && distFromSetPath >= 2) {
          const t2 = pickTile(coverTiles, dryFallback, 5);
          if (t2) {
            spawns.push({
              type: 'bog_crawler',
              localTileX: t2.x,
              localTileY: t2.y,
              ...(isVeryDeep
                ? { name: 'Abyssal Mire Stalker', emissiveColor: '#f43f5e', isAbyssElite: true }
                : isDeepAbyss
                  ? { emissiveColor: eliteTone }
                  : {}),
            });
          }
        }
      } else if (hasStoneChoke && effectiveTierScore >= 4 && ((chunkHash >>> 3) % 3 === 0)) {
        // 2. Ruined Causeway Camelot Knight Patrol (Mixed 24x24 boss-variant knights; NEVER named bosses! max 2)
        const knightOrder = ['camelot_knight', 'camelot_duelist_knight', 'camelot_siege_knight'] as const;
        const leadKnight = knightOrder[(chunkHash >>> 4) % knightOrder.length];
        const wingKnight = knightOrder[((chunkHash >>> 4) + 1) % knightOrder.length];
        const t1 = pickTile(chokeTiles, dryFallback, 2);
        if (t1) {
          spawns.push({
            type: leadKnight,
            localTileX: t1.x,
            localTileY: t1.y,
            name: isDeepAbyss ? 'Fog-Bound Camelot Knight' : 'Camelot Causeway Sentinel',
            ...(eliteTone ? { emissiveColor: eliteTone, isAbyssElite: isVeryDeep } : {}),
          });
        }
        if (distFromSetPath >= 3) {
          const t2 = pickTile(chokeTiles, coverTiles, 7);
          if (t2) {
            spawns.push({
              type: wingKnight,
              localTileX: t2.x,
              localTileY: t2.y,
              name: 'Camelot Phalanx Sentry',
              ...(eliteTone ? { emissiveColor: eliteTone, isAbyssElite: isVeryDeep } : {}),
            });
          }
        }
      } else if (effectiveTierScore >= 3) {
        // 3. Orc Choke & Overwatch Duo: 1 Warrior vanguard + 1 Scout rear overwatch (max 2)
        const t1 = pickTile(chokeTiles, openDryTiles, 3);
        if (t1) {
          spawns.push({
            type: 'orc_warrior',
            localTileX: t1.x,
            localTileY: t1.y,
            ...(isVeryDeep
              ? { name: 'Abyss-Stalker Vanguard', emissiveColor: '#f43f5e', isAbyssElite: true }
              : isDeepAbyss
                ? { name: 'Fog-Touched Orc Warrior', emissiveColor: eliteTone }
                : {}),
          });
        }
        if (distFromSetPath >= 2) {
          const t2 = pickTile(coverTiles, openDryTiles, 9);
          if (t2) {
            spawns.push({
              type: 'orc_scout',
              localTileX: t2.x,
              localTileY: t2.y,
              ...(isDeepAbyss ? { emissiveColor: eliteTone, isAbyssElite: isVeryDeep } : {}),
            });
          }
        }
      } else {
        // 4. Outer Bog Rim Skirmishers: solo Crawler or Orc Scout at rim, max 2 deeper
        const t1 = pickTile(coverTiles, dryFallback, 4);
        if (t1) {
          spawns.push({
            type: (chunkHash & 1) === 0 ? 'bog_crawler' : 'orc_scout',
            localTileX: t1.x,
            localTileY: t1.y,
          });
        }
        if (distFromSetPath >= 3) {
          const t2 = pickTile(coverTiles, dryFallback, 8);
          if (t2) {
            spawns.push({
              type: 'bog_crawler',
              localTileX: t2.x,
              localTileY: t2.y,
            });
          }
        }
      }
    }
  }

  return {
    title: `${template.title} [${cx},${cy}]`,
    isLandmark: false,
    isSetPath: false,
    hasDeepDungeon: false,
    grid10x9: finalizedGrid,
    spawns,
  };
}

/**
 * Executes `getActiveChunkLandmarkLabel` (get active chunk landmark label) in `chunkStreamingSystem.ts`.
 */
export function getActiveChunkLandmarkLabel(state: OrionState): string | null {
  if (!isChunkedExpanseRoom(state.room)) return null;
  const { cx, cy } = getChunkCoordsFromPx(state.x, state.y);
  const bogRoom = getUnifiedBogRoomAtChunk(cx, cy);
  if (bogRoom) {
    return bogRoom.title;
  }
  const corridor = SET_PATH_CORRIDOR_BY_CHUNK[`${cx},${cy}`];
  if (corridor) {
    return corridor.title;
  }
  const lm = AUTHORED_LANDMARK_CHUNKS[`${cx},${cy}`];
  if (lm) return lm.title;
  const seed = state.fogGraph?.seed || 104729;
  if (isDeepFogDungeonChunk(seed, cx, cy)) {
    return 'Sunken Ruin Sanctum';
  }
  return getOuterFogPenetrationDepth(cx, cy) > 0 ? 'Outer Æther Fog' : 'Belldor Wilds';
}

/**
 * Ensures the target room grid is initialized to `620×450` tiles (`450` strings of length `620`),
 * defaulting all ungenerated tiles to solid walls (`#`).
 */
export function ensureExpanseGridAllocated(
  rooms: Record<string, string[]>,
  roomId: string,
  forceReset: boolean = false
): string[] {
  let grid = rooms[roomId];
  if (
    forceReset ||
    !grid ||
    grid.length !== EXPANSE_TOTAL_ROWS ||
    (grid[0]?.length || 0) !== EXPANSE_TOTAL_COLS
  ) {
    const blankRow = '#'.repeat(EXPANSE_TOTAL_COLS);
    grid = Array.from({ length: EXPANSE_TOTAL_ROWS }, () => blankRow);
    rooms[roomId] = grid;
  }
  return grid;
}

/**
 * Despawns all active/hibernated enemies, clears ALL enemy & boss cleared markers so every enemy
 * (standard foes, elites, mini-dungeon enemies, mini-bosses, relic bosses, and Grail Knights) respawns
 * upon resting at a campfire, re-rolls the off-path Aether Fog seed, and resets dynamic chunk tiles.
 */
export function regenerateWorldEnemiesAndOffPathTiles(
  rooms: Record<string, string[]>,
  state: OrionState,
  advanceSeed: boolean = true
): void {
  if (advanceSeed && state.fogGraph) {
    state.fogGraph.seed = ((state.fogGraph.seed || 104729) + 7919) % 9999991;
  }

  state.enemies = [];
  state.hibernatedChunkEnemies = {};
  state.lockedTargetId = null;

  // Clear ALL clearedRooms entries (regular enemies, rooms, mini-bosses, relic bosses, Lady of the Lake)
  // so every hostile enemy across the world respawns on campfire rest, while keeping permanent story/gate flags intact.
  state.clearedRooms = {};

  if (state.flags) {
    for (const flagKey of Object.keys(state.flags)) {
      if (flagKey.startsWith('grail_knight_defeated:')) {
        delete state.flags[flagKey];
      }
    }
  }

  ensureExpanseGridAllocated(rooms, SUNKEN_BOG_EXPANSE_ROOM_ID, true);
  state.generatedChunks = {};
  state.litChunkLanterns = state.litChunkLanterns || {};
  state.litLanternPins = state.litLanternPins || {};
  state.litCampfirePins = state.litCampfirePins || {};
  state.clearedDeepFogDungeons = {};
  state.bossReturnFlames = {};
  state.activeChunkX = undefined;
  state.activeChunkY = undefined;

  // Re-stamp and stitch every permanently lit Wayfarer Lantern & lighted Campfire location onto the mini-map & expanse grid
  stitchLitLanternLocationsIntoExpanseGrid(rooms, state);
}

/**
 * Stamps every permanently lit Wayfarer Lantern and lighted Campfire location into `state.exploredTiles`
 * and stitches any ungenerated Unified Bog Expanse chunks belonging to those locations
 * into `rooms[SUNKEN_BOG_EXPANSE_ROOM_ID]` so their full terrain renders on the Local Mini-Map
 * without prematurely marking them as enemy-spawned (`state.generatedChunks`).
 */
export function stitchLitLanternLocationsIntoExpanseGrid(
  rooms: Record<string, string[]>,
  state: OrionState
): void {
  const pins = getAllPreservedLocationPins(state, rooms);
  if (pins.length === 0) return;

  const seed = state.fogGraph?.seed || 104729;
  const clvl = Math.max(1, state.level || 1);
  let expanseGrid: string[] | null = null;

  for (const pin of pins) {
    const bounds = stampLanternLocationExplored(
      state,
      pin.room,
      pin.effectiveRoom,
      pin.tx,
      pin.ty
    );
    if (
      isChunkedExpanseRoom(pin.room) &&
      bounds.minCx !== undefined &&
      bounds.maxCx !== undefined &&
      bounds.minCy !== undefined &&
      bounds.maxCy !== undefined
    ) {
      if (!expanseGrid) {
        expanseGrid = ensureExpanseGridAllocated(rooms, SUNKEN_BOG_EXPANSE_ROOM_ID);
      }
      const minCx = Math.max(0, bounds.minCx);
      const maxCx = Math.min(EXPANSE_CHUNKS_X - 1, bounds.maxCx);
      const minCy = Math.max(0, bounds.minCy);
      const maxCy = Math.min(EXPANSE_CHUNKS_Y - 1, bounds.maxCy);
      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          const chunkKey = makeChunkPersistenceKey(pin.room, cx, cy);
          if (!state.generatedChunks?.[chunkKey]) {
            const blueprint = resolveChunkBlueprint(seed, cx, cy, clvl);
            stitchChunkIntoExpanseGrid(expanseGrid, cx, cy, blueprint.grid10x9);
          }
        }
      }
    }
  }
}

/**
 * Stitches a `10×9` chunk grid into the `620×450` room array at chunk `(cx, cy)`.
 */
function stitchChunkIntoExpanseGrid(
  roomGrid: string[],
  cx: number,
  cy: number,
  chunkGrid10x9: string[]
): void {
  const startRow = cy * CHUNK_ROWS;
  const startCol = cx * CHUNK_COLS;

  for (let r = 0; r < CHUNK_ROWS; r++) {
    const targetRowIdx = startRow + r;
    const existingRow = roomGrid[targetRowIdx] || '#'.repeat(EXPANSE_TOTAL_COLS);
    const chunkRow = String(chunkGrid10x9[r] ?? '##########')
      .padEnd(CHUNK_COLS, '#')
      .slice(0, CHUNK_COLS);
    roomGrid[targetRowIdx] =
      existingRow.slice(0, startCol) +
      chunkRow +
      existingRow.slice(startCol + CHUNK_COLS);
  }
}

/**
 * Mutates a single tile `(gx, gy)` inside the `620×450` expanse grid.
 */
export function setExpanseGridTileAt(
  roomGrid: string[],
  gx: number,
  gy: number,
  char: string
): void {
  const row = roomGrid[gy];
  if (!row || gx < 0 || gx >= row.length) return;
  roomGrid[gy] = row.slice(0, gx) + char + row.slice(gx + 1);
}

/**
 * Spawns a chunk's initial enemies when that chunk is dynamically generated for the first time,
 * scaling enemy shields, armor, frame integrity, and damage by `fogIntensity` (`distFromSetPath` + `clvl`).
 */
function spawnChunkInitialEnemies(
  state: OrionState,
  roomId: string,
  cx: number,
  cy: number,
  blueprint: ChunkBlueprint
): void {
  const canonicalRoomKey = getCanonicalRoomPersistenceKey(state, roomId);
  const startCol = cx * CHUNK_COLS;
  const startRow = cy * CHUNK_ROWS;
  const metrics = computeChunkFogMetrics(state, cx, cy);

  // Scale enemy stats strictly inside the Outer Aether Fog Perimeter (open interior Wilds stay unscaled)
  const hasFogScaling = metrics.fogIntensity > 0;
  const statMult = !hasFogScaling
    ? 1.0
    : 1 + metrics.fogIntensity * 0.34 + metrics.overDepth * 0.28;
  const dmgMult = !hasFogScaling
    ? 1.0
    : 1 + metrics.fogIntensity * 0.22 + metrics.overDepth * 0.18;
  const speedMult = !hasFogScaling
    ? 1.0
    : 1 + Math.min(0.35, metrics.fogIntensity * 0.08);

  for (let i = 0; i < blueprint.spawns.length; i++) {
    const spec = blueprint.spawns[i];
    const gx = startCol + spec.localTileX;
    const gy = startRow + spec.localTileY;
    const enemySpawnKey = `${canonicalRoomKey}:chunk:${cx},${cy}:enemy:${i}:${gx},${gy}`;

    if (state.clearedRooms?.[enemySpawnKey]) {
      continue;
    }

    const def = getEnemyDefinition(spec.type);
    if (!def || def.shouldSkipSpawn?.(state)) {
      continue;
    }

    const px = gx * TILE_SIZE + 8;
    const py = gy * TILE_SIZE + 8;
    const customOverrides = def.customSpawnSetup?.(state, px, py, i);
    const isAbyssElite = Boolean(spec.isAbyssElite || metrics.isSoftCapAbyss);
    const eliteMult = spec.isDungeonGuardian ? 1.25 : isAbyssElite ? 1.15 : 1.0;

    const spawned = spawnEnemyByType(state, spec.type, px, py, {
      ...customOverrides,
      ...(spec.name ? { name: spec.name } : {}),
      ...(spec.emissiveColor ? { emissiveColor: spec.emissiveColor } : {}),
      spawnKey: enemySpawnKey,
      fogDepth: metrics.outerFogDepth,
      fogIntensity: metrics.fogIntensity,
      isAbyssElite,
      isDungeonGuardian: Boolean(spec.isDungeonGuardian),
    });

    if (spawned && hasFogScaling) {
      spawned.shields.maxCapacity = Math.round(
        spawned.shields.maxCapacity * statMult * eliteMult
      );
      spawned.shields.capacity = spawned.shields.maxCapacity;
      spawned.armor.maxDurability = Math.round(
        spawned.armor.maxDurability * statMult * eliteMult
      );
      spawned.armor.durability = spawned.armor.maxDurability;
      spawned.frame.maxIntegrity = Math.round(
        spawned.frame.maxIntegrity * statMult * eliteMult
      );
      spawned.frame.integrity = spawned.frame.maxIntegrity;
      spawned.damage = Math.round(
        spawned.damage * dmgMult * (spec.isDungeonGuardian ? 1.18 : 1.0)
      );
      spawned.speed = Math.round(spawned.speed * speedMult);
    }
  }

  // Also support any ASCII enemy spawn characters embedded directly in an authored Bog room's grid
  const authoredRoomCoord = blueprint.authoredRoomCoord || roomId;
  const authoredMeta = ORION_ROOM_METADATA[authoredRoomCoord];
  const chunkCharCounts: Record<string, number> = {};
  let embeddedIndex = 0;
  const RELIC_BOSS_BY_ROOM: Record<
    string,
    { flag: string; title: string; color: string; hpMult: number; dmgMult: number }
  > = {
    '-1,2': {
      flag: 'bog_relic_boss_1',
      title: 'Sir Percival & Reliquary Wurm (Relic Guardian I)',
      color: '#f59e0b',
      hpMult: 1.35,
      dmgMult: 1.15,
    },
    '1,2': {
      flag: 'bog_relic_boss_2',
      title: 'Sir Tristan & Chapel Warden (Relic Guardian II)',
      color: '#38bdf8',
      hpMult: 1.35,
      dmgMult: 1.15,
    },
    '2,-2': {
      flag: 'bog_relic_boss_3',
      title: 'Sir Bors & Mire Chieftain (Relic Guardian III)',
      color: '#a855f7',
      hpMult: 1.4,
      dmgMult: 1.2,
    },
  };

  for (let r = 0; r < CHUNK_ROWS; r++) {
    for (let c = 0; c < CHUNK_COLS; c++) {
      const ch = blueprint.grid10x9[r]?.[c];
      if (!ch) continue;
      // Overworld Bedivere Clearing ('1,-1') spawns Sir Bedivere strictly on '@' trigger confirmation, never on passive chunk entry
      if (authoredRoomCoord === '1,-1' && ch === 'K') continue;
      const charOccurrence = chunkCharCounts[ch] || 0;
      const charEnemyType = resolveRoomEnemyTypeAtChar(
        ch,
        {
          room: authoredRoomCoord,
          mapId: authoredMeta?.mapId || state.mapId,
          areaId: authoredMeta?.areaId || state.areaId,
          biomeId: authoredMeta?.biomeId || state.biomeId,
          roomEnemySpawnTypes: authoredMeta?.enemySpawnTypes,
        },
        charOccurrence
      );
      if (!charEnemyType) continue;
      chunkCharCounts[ch] = charOccurrence + 1;
      const gx = startCol + c;
      const gy = startRow + r;
      const relicBossSpec = ch === 'K' ? RELIC_BOSS_BY_ROOM[authoredRoomCoord] : undefined;
      const enemySpawnKey = relicBossSpec
        ? `relic_boss:${relicBossSpec.flag}`
        : `${canonicalRoomKey}:enemy:${gx},${gy}`;
      if (state.clearedRooms?.[enemySpawnKey]) continue;

      const def = getEnemyDefinition(charEnemyType);
      if (!def || def.shouldSkipSpawn?.(state)) continue;

      const px = gx * TILE_SIZE + 8;
      const py = gy * TILE_SIZE + 8;
      const customOverrides = def.customSpawnSetup?.(state, px, py, embeddedIndex++);
      const spawned = spawnEnemyByType(state, charEnemyType, px, py, {
        ...customOverrides,
        ...(relicBossSpec
          ? {
              name: relicBossSpec.title,
              emissiveColor: relicBossSpec.color,
              isDungeonGuardian: true,
            }
          : {}),
        spawnKey: enemySpawnKey,
        fogDepth: metrics.distFromSetPath,
        fogIntensity: metrics.fogIntensity,
      });

      if (spawned && relicBossSpec) {
        spawned.shields.maxCapacity = Math.round(
          spawned.shields.maxCapacity * relicBossSpec.hpMult
        );
        spawned.shields.capacity = spawned.shields.maxCapacity;
        spawned.armor.maxDurability = Math.round(
          spawned.armor.maxDurability * relicBossSpec.hpMult
        );
        spawned.armor.durability = spawned.armor.maxDurability;
        spawned.frame.maxIntegrity = Math.round(
          spawned.frame.maxIntegrity * relicBossSpec.hpMult
        );
        spawned.frame.integrity = spawned.frame.maxIntegrity;
        spawned.damage = Math.round(spawned.damage * relicBossSpec.dmgMult);
      }

      if (def.companionSpawnType) {
        const hasExplicitCompanion =
          Boolean(def.companionSpawnChar) &&
          blueprint.grid10x9.some((row) => row.includes(def.companionSpawnChar!));
        const compKey = `${enemySpawnKey}:companion`;
        if (!hasExplicitCompanion && !state.clearedRooms?.[compKey]) {
          const compDef = getEnemyDefinition(def.companionSpawnType);
          const compOverrides = compDef?.customSpawnSetup?.(state, px + 16, py, embeddedIndex++);
          spawnEnemyByType(state, def.companionSpawnType, px + 16, py, {
            ...compOverrides,
            spawnKey: compKey,
            fogDepth: metrics.distFromSetPath,
            fogIntensity: metrics.fogIntensity,
          });
        }
      }
    }
  }
}

/**
 * Checks whether all hostile guardians in a Deep-Fog Dungeon chunk (`cx, cy`) have been defeated.
 * When cleared, unbars the sealed West entrance gate (`G -> :`) and unlocks fast-travel back to the player's last safe Set-Path spot.
 */
export function checkAndUnlockClearedDeepFogDungeon(
  rooms: Record<string, string[]>,
  state: OrionState,
  cx?: number,
  cy?: number
): boolean {
  if (!isChunkedExpanseRoom(state.room)) return false;
  const metrics = computeChunkFogMetrics(state, cx, cy);
  if (!metrics.hasDeepDungeon || metrics.isDeepDungeonCleared) return false;

  const remainingInChunk = state.enemies.filter((e) => {
    if (e.faction === 'poe' || e.faction === 'npc') return false;
    const eCoords = getChunkCoordsFromPx(e.x, e.y);
    return eCoords.cx === metrics.cx && eCoords.cy === metrics.cy;
  });

  if (remainingInChunk.length > 0) return false;

  state.clearedDeepFogDungeons = state.clearedDeepFogDungeons || {};
  state.clearedDeepFogDungeons[metrics.chunkKey] = true;

  const roomGrid = rooms[state.room];
  if (roomGrid) {
    const startGx = metrics.cx * CHUNK_COLS;
    const startGy = metrics.cy * CHUNK_ROWS;
    for (let r = 0; r < CHUNK_ROWS; r++) {
      for (let c = 0; c < CHUNK_COLS; c++) {
        if (roomGrid[startGy + r]?.[startGx + c] === 'G') {
          setExpanseGridTileAt(roomGrid, startGx + c, startGy + r, ':');
        }
      }
    }
  }

  state.toastText = 'SANCTUM GUARDIANS VANQUISHED — ENTRANCE GATE UNBARRED!';
  state.toastTimer = 2.8;
  soundSystem.playPowerup();
  notifyOrionStateChange();
  return true;
}

/**
 * Dynamic tile-bound specification for one of the four walled M00 Bog Mini-Dungeon Complexes.
 * Derived directly from `UNIFIED_BOG_ROOM_PLACEMENTS` so both gate lockdown and interaction prompts
 * stay synchronized with the expanded 62×50 Bog layout.
 */
export interface BogMiniDungeonComplexSpec {
  complexId: string;
  title: string;
  entryRoomCoord: string;
  bossRoomCoord: string;
  roomCoords: string[];
  entryDir: 'N' | 'W';
  vestibuleMinGx: number;
  vestibuleMaxGx: number;
  vestibuleMinGy: number;
  vestibuleMaxGy: number;
  lanternGx: number;
  lanternGy: number;
  shrineGx: number;
  shrineGy: number;
  gateFixedCoord: number;
  gateSpanStart: number;
  gateSpanEnd: number;
  enterX: number;
  enterY: number;
  unbarBounds: { minGx: number; maxGx: number; minGy: number; maxGy: number };
  enterPrompt: string;
  sealedPrompt: string;
  enterToast: string;
  sealedToast: string;
  /** When true, omits stamping a duplicate exterior vestibule Wayfarer Lantern ('L') because an authored approach room already anchors one. */
  suppressVestibuleLantern?: boolean;
  isCleared: (state: OrionState) => boolean;
}

function buildMiniDungeonComplexSpec(config: {
  complexId: string;
  title: string;
  entryRoomCoord: string;
  bossRoomCoord: string;
  roomCoords: string[];
  entryDir: 'N' | 'W';
  enterPrompt: string;
  sealedPrompt: string;
  enterToast: string;
  sealedToast: string;
  suppressVestibuleLantern?: boolean;
  isCleared: (state: OrionState) => boolean;
}): BogMiniDungeonComplexSpec | null {
  const entry = getUnifiedBogRoomPlacement(config.entryRoomCoord);
  if (!entry) return null;

  let minGx = Infinity;
  let maxGx = -Infinity;
  let minGy = Infinity;
  let maxGy = -Infinity;
  for (const rc of config.roomCoords) {
    const p = getUnifiedBogRoomPlacement(rc);
    if (!p) continue;
    minGx = Math.min(minGx, p.startCx * CHUNK_COLS);
    maxGx = Math.max(maxGx, (p.startCx + p.chunksW) * CHUNK_COLS - 1);
    minGy = Math.min(minGy, p.startCy * CHUNK_ROWS);
    maxGy = Math.max(maxGy, (p.startCy + p.chunksH) * CHUNK_ROWS - 1);
  }

  const baseGx = entry.startCx * CHUNK_COLS;
  const baseGy = entry.startCy * CHUNK_ROWS;

  if (config.entryDir === 'N') {
    const vestibuleMinGx = baseGx + 7;
    const vestibuleMaxGx = baseGx + 12;
    const vestibuleMinGy = baseGy;
    const vestibuleMaxGy = baseGy + 3;
    const gateFixedCoord = baseGy + 3;
    const gateSpanStart = baseGx + 9;
    const gateSpanEnd = baseGx + 10;
    return {
      ...config,
      vestibuleMinGx,
      vestibuleMaxGx,
      vestibuleMinGy,
      vestibuleMaxGy,
      lanternGx: baseGx + 8,
      lanternGy: baseGy + 2,
      shrineGx: baseGx + 8,
      shrineGy: baseGy + 4,
      gateFixedCoord,
      gateSpanStart,
      gateSpanEnd,
      enterX: (gateSpanStart + 1) * TILE_SIZE,
      enterY: (gateFixedCoord + 2) * TILE_SIZE + 8,
      unbarBounds: { minGx, maxGx, minGy, maxGy },
    };
  }

  const vestibuleMinGx = baseGx;
  const vestibuleMaxGx = baseGx + 3;
  const vestibuleMinGy = baseGy + 6;
  const vestibuleMaxGy = baseGy + 11;
  const gateFixedCoord = baseGx + 3;
  const gateSpanStart = baseGy + 8;
  const gateSpanEnd = baseGy + 9;
  return {
    ...config,
    vestibuleMinGx,
    vestibuleMaxGx,
    vestibuleMinGy,
    vestibuleMaxGy,
    lanternGx: baseGx + 2,
    lanternGy: baseGy + 7,
    shrineGx: baseGx + 4,
    shrineGy: baseGy + 7,
    gateFixedCoord,
    gateSpanStart,
    gateSpanEnd,
    enterX: (gateFixedCoord + 2) * TILE_SIZE + 8,
    enterY: (gateSpanStart + 1) * TILE_SIZE,
    unbarBounds: { minGx, maxGx, minGy, maxGy },
  };
}

let cachedMiniDungeonComplexSpecs: BogMiniDungeonComplexSpec[] | null = null;

/**
 * Returns the dynamic tile-bound specifications for all 4 walled M00 Bog Mini-Dungeon Complexes.
 */
export function getBogMiniDungeonComplexSpecs(): BogMiniDungeonComplexSpec[] {
  if (cachedMiniDungeonComplexSpecs) return cachedMiniDungeonComplexSpecs;
  const raw: Array<BogMiniDungeonComplexSpec | null> = [
    buildMiniDungeonComplexSpec({
      complexId: 'sunken_reliquary_complex',
      title: 'Sunken Reliquary',
      entryRoomCoord: '-1,1',
      bossRoomCoord: '-1,2',
      roomCoords: ['-1,1', '-2,1', 'bog_perc_d3', 'bog_perc_d4', 'bog_perc_d5', 'bog_perc_d6', '-1,2'],
      entryDir: 'N',
      enterPrompt: '[A] ENTER SUNKEN RELIQUARY',
      sealedPrompt: 'SEALED UNTIL PERCIVAL DEFEATED',
      enterToast:
        'ENTERED SUNKEN RELIQUARY MINI-DUNGEON — VESTIBULE GATE SEALED BEHIND YOU UNTIL SIR PERCIVAL IS DEFEATED!',
      sealedToast:
        'SUNKEN RELIQUARY SEALED BEHIND YOU — VANQUISH SIR PERCIVAL & THE RELIQUARY WURM [-1,2] TO UNBAR THE VESTIBULE!',
      isCleared: (state) =>
        Boolean(
          state.flags?.mini_dng_percival_cleared ||
            state.unlockedGates?.['-1,2']
        ),
    }),
    buildMiniDungeonComplexSpec({
      complexId: 'drowned_chapel_complex',
      title: 'Drowned Chapel',
      entryRoomCoord: '0,2',
      bossRoomCoord: '1,2',
      roomCoords: ['0,2', 'bog_tris_d2', 'bog_tris_d3', 'bog_tris_d4', 'bog_tris_d5', 'bog_tris_d6', '1,2'],
      entryDir: 'N',
      enterPrompt: '[A] ENTER DROWNED CHAPEL',
      sealedPrompt: 'SEALED UNTIL TRISTAN DEFEATED',
      enterToast:
        'ENTERED DROWNED CHAPEL MINI-DUNGEON — VESTIBULE GATE SEALED BEHIND YOU UNTIL SIR TRISTAN IS DEFEATED!',
      sealedToast:
        'DROWNED CHAPEL SEALED BEHIND YOU — VANQUISH SIR TRISTAN [1,2] TO UNBAR THE VESTIBULE!',
      isCleared: (state) =>
        Boolean(
          state.flags?.mini_dng_tristan_cleared ||
            state.unlockedGates?.['1,2']
        ),
    }),
    buildMiniDungeonComplexSpec({
      complexId: 'sunken_watchtower_complex',
      title: 'Sunken Watchtower',
      entryRoomCoord: 'bog_bors_d1',
      bossRoomCoord: '2,-2',
      roomCoords: [
        'bog_bors_d1',
        'bog_bors_d2',
        'bog_bors_d3',
        'bog_bors_d4',
        'bog_bors_d5',
        'bog_bors_d6',
        '2,-2',
      ],
      entryDir: 'W',
      enterPrompt: '[A] ENTER SUNKEN WATCHTOWER',
      sealedPrompt: 'SEALED UNTIL BORS DEFEATED',
      enterToast:
        'ENTERED SUNKEN WATCHTOWER MINI-DUNGEON — VESTIBULE GATE SEALED BEHIND YOU UNTIL SIR BORS IS DEFEATED!',
      sealedToast:
        'SUNKEN WATCHTOWER SEALED BEHIND YOU — VANQUISH SIR BORS [2,-2] TO UNBAR THE VESTIBULE!',
      isCleared: (state) =>
        Boolean(
          state.flags?.mini_dng_bors_cleared ||
            state.unlockedGates?.['2,-2']
        ),
    }),
    buildMiniDungeonComplexSpec({
      complexId: 'orc_ravine_complex',
      title: 'Eastern Orc Ravine',
      entryRoomCoord: 'bog_orc_d1',
      bossRoomCoord: '1,0',
      roomCoords: [
        'bog_orc_d1',
        'bog_orc_d2',
        'bog_orc_d3',
        'bog_orc_d4',
        'bog_orc_d5',
        'bog_orc_d6',
        '1,0',
      ],
      entryDir: 'W',
      enterPrompt: '[A] ENTER EASTERN ORC RAVINE',
      sealedPrompt: 'SEALED UNTIL ORC PARTY DEFEATED',
      enterToast:
        'ENTERED EASTERN ORC RAVINE MINI-DUNGEON — VESTIBULE GATE SEALED BEHIND YOU UNTIL THE ORC PARTY IS DEFEATED!',
      sealedToast:
        'EASTERN ORC RAVINE SEALED BEHIND YOU — DEFEAT THE FIRST ORC PARTY TO UNBAR THE RAVINE GATES!',
      suppressVestibuleLantern: true,
      isCleared: (state) =>
        Boolean(
          state.flags?.first_orc_party_cleared ||
            state.unlockedGates?.['1,0'] ||
            state.clearedRooms?.['1,0']
        ),
    }),
  ];
  cachedMiniDungeonComplexSpecs = raw.filter(
    (s): s is BogMiniDungeonComplexSpec => s !== null
  );
  return cachedMiniDungeonComplexSpecs;
}

/**
 * Dynamically seals the single outer threshold gate (`G`) behind the player upon stepping inside an uncleared
 * multi-room walled Mini-Dungeon Complex (`Sunken Reliquary`, `Drowned Chapel`, `Sunken Watchtower`,
 * `Eastern Orc Ravine`, or a Deep-Fog pocket mini-dungeon), and unbars all `'G'` gates across that
 * mini-dungeon complex (`G -> :`) as soon as its guardians are cleared.
 */
export function syncActiveMiniDungeonGateLockdown(
  roomGrid: string[],
  state: OrionState
): void {
  if (!isChunkedExpanseRoom(state.room) || !roomGrid || roomGrid.length === 0) return;
  state.flags = state.flags || {};

  const playerGx = Math.floor(state.x / TILE_SIZE);
  const specs = getBogMiniDungeonComplexSpecs();

  for (const spec of specs) {
    const { minGx, maxGx, minGy, maxGy } = spec.unbarBounds;
    const cleared = spec.isCleared(state);

    // Only stamp vestibule tiles if the vestibule chunks have already been generated
    const vestCx = Math.floor(spec.vestibuleMinGx / CHUNK_COLS);
    const vestCy = Math.floor(spec.vestibuleMinGy / CHUNK_ROWS);
    const vestChunkKey = makeChunkPersistenceKey(state.room, vestCx, vestCy);

    if (state.generatedChunks?.[vestChunkKey]) {
      if (spec.entryDir === 'N') {
        for (let gy = spec.vestibuleMinGy; gy <= spec.vestibuleMaxGy; gy++) {
          if (!roomGrid[gy]) continue;
          for (let gx = spec.vestibuleMinGx; gx <= spec.vestibuleMaxGx; gx++) {
            const isSideWall = gx === spec.vestibuleMinGx || gx === spec.vestibuleMaxGx;
            const isInnerGateRow = gy === spec.gateFixedCoord;
            const isGateSpan = gx >= spec.gateSpanStart && gx <= spec.gateSpanEnd;
            if (isInnerGateRow) {
              setExpanseGridTileAt(roomGrid, gx, gy, isGateSpan ? (cleared ? ':' : 'G') : '#');
            } else if (isSideWall) {
              setExpanseGridTileAt(roomGrid, gx, gy, '#');
            } else if (!spec.suppressVestibuleLantern && gx === spec.lanternGx && gy === spec.lanternGy) {
              setExpanseGridTileAt(roomGrid, gx, gy, 'L');
            } else {
              setExpanseGridTileAt(roomGrid, gx, gy, ':');
            }
          }
        }
        // Keep the inner threshold clear behind the vestibule gate (Shrines live strictly in pre-boss buffers)
        if (roomGrid[spec.shrineGy]) {
          setExpanseGridTileAt(roomGrid, spec.shrineGx, spec.shrineGy, ':');
        }
        if (roomGrid[spec.shrineGy + 1]) {
          setExpanseGridTileAt(roomGrid, spec.shrineGx, spec.shrineGy + 1, ':');
        }
        for (let gx = spec.gateSpanStart; gx <= spec.gateSpanEnd; gx++) {
          if (roomGrid[spec.gateFixedCoord + 1]) {
            setExpanseGridTileAt(roomGrid, gx, spec.gateFixedCoord + 1, ':');
          }
          if (roomGrid[spec.gateFixedCoord + 2]) {
            setExpanseGridTileAt(roomGrid, gx, spec.gateFixedCoord + 2, ':');
          }
        }
      } else {
        for (let gy = spec.vestibuleMinGy; gy <= spec.vestibuleMaxGy; gy++) {
          if (!roomGrid[gy]) continue;
          for (let gx = spec.vestibuleMinGx; gx <= spec.vestibuleMaxGx; gx++) {
            const isSideWall = gy === spec.vestibuleMinGy || gy === spec.vestibuleMaxGy;
            const isInnerGateCol = gx === spec.gateFixedCoord;
            const isGateSpan = gy >= spec.gateSpanStart && gy <= spec.gateSpanEnd;
            if (isInnerGateCol) {
              setExpanseGridTileAt(roomGrid, gx, gy, isGateSpan ? (cleared ? ':' : 'G') : '#');
            } else if (isSideWall) {
              setExpanseGridTileAt(roomGrid, gx, gy, '#');
            } else if (!spec.suppressVestibuleLantern && gx === spec.lanternGx && gy === spec.lanternGy) {
              setExpanseGridTileAt(roomGrid, gx, gy, 'L');
            } else {
              setExpanseGridTileAt(roomGrid, gx, gy, ':');
            }
          }
        }
        // Keep the inner threshold clear behind the vestibule gate (Shrines live strictly in pre-boss buffers)
        if (roomGrid[spec.shrineGy]) {
          setExpanseGridTileAt(roomGrid, spec.shrineGx, spec.shrineGy, ':');
          setExpanseGridTileAt(roomGrid, spec.shrineGx + 1, spec.shrineGy, ':');
        }
        for (let gy = spec.gateSpanStart; gy <= spec.gateSpanEnd; gy++) {
          if (roomGrid[gy]) {
            setExpanseGridTileAt(roomGrid, spec.gateFixedCoord + 1, gy, ':');
            setExpanseGridTileAt(roomGrid, spec.gateFixedCoord + 2, gy, ':');
          }
        }
      }
    }

    if (cleared) {
      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          if (roomGrid[gy]?.[gx] === 'G') {
            setExpanseGridTileAt(roomGrid, gx, gy, ':');
          }
        }
      }
    }
  }

  // Also check off-path Deep-Fog pocket mini-dungeon chunks
  const { cx: playerCx, cy: playerCy } = getChunkCoordsFromPx(state.x, state.y);
  const seed = state.fogGraph?.seed || 104729;
  if (isDeepFogDungeonChunk(seed, playerCx, playerCy)) {
    const chunkKey = `${playerCx},${playerCy}`;
    const isCleared = Boolean(state.clearedDeepFogDungeons?.[chunkKey]);
    const entranceGx = playerCx * CHUNK_COLS;
    const entranceGy = playerCy * CHUNK_ROWS + 4;
    if (isCleared) {
      if (roomGrid[entranceGy]?.[entranceGx] === 'G') {
        setExpanseGridTileAt(roomGrid, entranceGx, entranceGy, ':');
      }
    } else if (playerGx >= entranceGx + 2 && playerGx <= entranceGx + CHUNK_COLS - 2) {
      const tile = roomGrid[entranceGy]?.[entranceGx];
      if (tile && tile !== '#' && tile !== 'G') {
        setExpanseGridTileAt(roomGrid, entranceGx, entranceGy, 'G');
        soundSystem.playMenuBeep();
        state.toastText =
          'RUIN SANCTUM GATE SEALED BEHIND YOU — DEFEAT THE SANCTUM GUARDIANS TO UNBAR!';
        state.toastTimer = 3.0;
        notifyOrionStateChange();
      }
    }
  }
}

/**
 * Awards the Deep-Fog Dungeon clear cache (if not yet claimed) and fast-travels the pilot
 * back to `state.lastSafeChunkCoord` on the Set-Path Spine.
 */
export function fastTravelFromDeepDungeonToSafeSpot(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx?: OrionCombatContext,
  overrideDungeonChunkKey?: string
): boolean {
  const metrics = computeChunkFogMetrics(state);
  const chunkKey = overrideDungeonChunkKey || metrics.chunkKey;
  const rewardKey = `dungeon_reward:${chunkKey}`;
  state.lootedCaches = state.lootedCaches || {};

  let rewardSummary = '';
  if (!state.lootedCaches[rewardKey]) {
    state.lootedCaches[rewardKey] = true;
    const effDist = Math.max(3, metrics.distFromSetPath);
    const effMult = Math.max(1.85, metrics.lootMultiplier);
    const bonusScrap = Math.round((35 + effDist * 15) * effMult);
    state.salvageScrap += bonusScrap;

    const gemPool = resolveContextualGemPool(state);
    const gemA = gemPool[Math.floor(Math.random() * gemPool.length)] || 'moonstone';
    const gemB = gemPool[(Math.floor(Math.random() * gemPool.length) + 1) % gemPool.length] || 'rubellite';
    addOrionInventoryItem(state, gemA, 1);
    addOrionInventoryItem(state, gemB, 1);
    addOrionInventoryItem(state, 'demantoid_flask', 1);

    const droppedGear = resolveContextualEquipmentDrop(state, {
      areaId: state.areaId,
      regionId: state.regionId,
      roomCoord: getEffectiveRoomCoord(state),
      allowSecondCopy: true,
    });
    if (droppedGear) {
      unlockEquipmentItem(state, droppedGear, {
        say: () => {},
        onToast: (toast) => dispatchPickupToast(state, toast),
      });
      const gName = getWeaponDefinition(droppedGear)?.name || droppedGear.toUpperCase();
      rewardSummary = ` · +${bonusScrap} SCRAP, +2 GEMS & ${gName.toUpperCase()}`;
    } else {
      rewardSummary = ` · +${bonusScrap} SCRAP & +2 GEMSTONES`;
    }
  }

  // Restore frame/armor/shields and clear heat on fast-travel return
  state.frame.integrity = state.frame.maxIntegrity || 200;
  state.frame.state = 'Operational';
  state.armor.durability = state.armor.maxDurability;
  state.shields.capacity = state.shields.maxCapacity;
  state.shields.overloaded = false;
  state.heat = 0;

  const defaultStart = getBogStartingClearingSpawnPx();
  const startPlacement = getUnifiedBogRoomPlacement('-3,0');
  const safeSpot = state.lastSafeChunkCoord || {
    roomId: SUNKEN_BOG_EXPANSE_ROOM_ID,
    cx: startPlacement ? startPlacement.startCx + 1 : 26,
    cy: startPlacement ? startPlacement.startCy + 1 : 21,
    x: defaultStart.x,
    y: defaultStart.y,
    title: 'Starting Clearing',
  };

  regenerateWorldEnemiesAndOffPathTiles(rooms, state, true);
  state.room = safeSpot.roomId;
  state.x = safeSpot.x;
  state.y = safeSpot.y;
  state.z = 0;
  state.vz = 0;
  state.vx = 0;
  state.vy = 0;
  state.projectiles = [];
  state.pickups = [];
  state.flickerTimer = 0.55;
  state.spawnGraceTimer = 3.0;

  updateChunkedRoomStreaming(rooms, state, true);
  soundSystem.playPowerup();

  const msg = `FAST-TRAVEL TO SAFE PATH: ${safeSpot.title.toUpperCase()} [${safeSpot.cx},${safeSpot.cy}]${rewardSummary}`;
  if (ctx) {
    ctx.say(msg);
  } else {
    state.toastText = msg;
    state.toastTimer = 3.2;
  }
  notifyOrionStateChange();
  return true;
}

/**
 * Dynamically streams the `3×3` active chunk window around the player in the `620×450` (`62×50` chunks) Unified Bog Grid,
 * generating unvisited off-screen chunks on-demand and hibernating/waking enemies outside the `3×3` window.
 */
export function updateChunkedRoomStreaming(
  rooms: Record<string, string[]>,
  state: OrionState,
  forceRefresh: boolean = false
): void {
  if (!isChunkedExpanseRoom(state.room)) {
    state.activeChunkX = undefined;
    state.activeChunkY = undefined;
    return;
  }

  state.generatedChunks = state.generatedChunks || {};
  state.hibernatedChunkEnemies = state.hibernatedChunkEnemies || {};
  state.litChunkLanterns = state.litChunkLanterns || {};
  state.clearedDeepFogDungeons = state.clearedDeepFogDungeons || {};

  const roomGrid = ensureExpanseGridAllocated(rooms, state.room);
  const { cx: playerCx, cy: playerCy } = getChunkCoordsFromPx(state.x, state.y);
  const prevCx = state.activeChunkX;
  const prevCy = state.activeChunkY;
  const chunkChanged = forceRefresh || prevCx !== playerCx || prevCy !== playerCy;

  if (forceRefresh || prevCx === undefined) {
    stitchLitLanternLocationsIntoExpanseGrid(rooms, state);
  }

  state.activeChunkX = playerCx;
  state.activeChunkY = playerCy;

  const seed = state.fogGraph?.seed || 104729;
  const clvl = Math.max(1, state.level || 1);

  const prevBogRoom =
    prevCx !== undefined && prevCy !== undefined
      ? getUnifiedBogRoomAtChunk(prevCx, prevCy)
      : undefined;
  const activeBogRoom = getUnifiedBogRoomAtChunk(playerCx, playerCy);
  const activeCorridor = SET_PATH_CORRIDOR_BY_CHUNK[`${playerCx},${playerCy}`];

  if (
    prevBogRoom &&
    prevBogRoom.roomCoord !== activeBogRoom?.roomCoord
  ) {
    const prevMiniSpec = ORION_ROOM_METADATA[prevBogRoom.roomCoord]?.miniDungeonSpec;
    const stillInsideSameComplex =
      Boolean(
        prevMiniSpec?.roomCoords &&
          activeBogRoom &&
          prevMiniSpec.roomCoords.includes(activeBogRoom.roomCoord)
      ) || Boolean(activeCorridor?.walledSides?.length);
    if (
      prevMiniSpec &&
      prevMiniSpec.resetOnLeaveBeforeBoss &&
      !stillInsideSameComplex &&
      !state.flags?.[prevMiniSpec.bossClearFlag]
    ) {
      const canonicalRoomKey = getCanonicalRoomPersistenceKey(state, state.room);
      const minGx = prevBogRoom.startCx * CHUNK_COLS;
      const maxGx = (prevBogRoom.startCx + prevBogRoom.chunksW) * CHUNK_COLS;
      const minGy = prevBogRoom.startCy * CHUNK_ROWS;
      const maxGy = (prevBogRoom.startCy + prevBogRoom.chunksH) * CHUNK_ROWS;

      for (let cy = prevBogRoom.startCy; cy < prevBogRoom.startCy + prevBogRoom.chunksH; cy++) {
        for (let cx = prevBogRoom.startCx; cx < prevBogRoom.startCx + prevBogRoom.chunksW; cx++) {
          const cKey = makeChunkPersistenceKey(state.room, cx, cy);
          delete state.generatedChunks[cKey];
          delete state.hibernatedChunkEnemies[cKey];
        }
      }
      state.enemies = state.enemies.filter((e) => {
        const gx = Math.floor(e.x / TILE_SIZE);
        const gy = Math.floor(e.y / TILE_SIZE);
        return gx < minGx || gx >= maxGx || gy < minGy || gy >= maxGy;
      });
      if (state.clearedRooms) {
        delete state.clearedRooms[prevBogRoom.roomCoord];
        for (const key of Object.keys(state.clearedRooms)) {
          if (key.startsWith(`${canonicalRoomKey}:enemy:`)) {
            const coordsPart = key.split(':enemy:')[1]?.split(':')[0] || '';
            const [gxStr, gyStr] = coordsPart.split(',');
            const gx = Number(gxStr);
            const gy = Number(gyStr);
            if (gx >= minGx && gx < maxGx && gy >= minGy && gy < maxGy) {
              delete state.clearedRooms[key];
            }
          }
        }
      }
      if (state.unlockedGates) {
        delete state.unlockedGates[prevBogRoom.roomCoord];
      }
    }
  }

  if (activeBogRoom) {
    state.rx = activeBogRoom.rx;
    state.ry = activeBogRoom.ry;
  }

  // Record last safe spot whenever the pilot is on the Set-Path Spine (distFromSetPath === 0)
  const currentDist = getChunkDistanceFromSetPath(playerCx, playerCy);
  if (currentDist === 0) {
    const lm = AUTHORED_LANDMARK_CHUNKS[`${playerCx},${playerCy}`];
    const safeTitle =
      activeBogRoom?.title ||
      activeCorridor?.title ||
      lm?.title ||
      `Set-Path Spine (${playerCx},${playerCy})`;
    state.lastSafeChunkCoord = {
      roomId: state.room,
      cx: playerCx,
      cy: playerCy,
      x: playerCx * CHUNK_W_PX + Math.floor(CHUNK_W_PX * 0.5),
      y: playerCy * CHUNK_H_PX + Math.floor(CHUNK_H_PX * 0.52),
      title: safeTitle,
    };
  }

  // 1. Ensure all chunks in the 3x3 active neighborhood around (playerCx, playerCy) are generated & awake
  if (chunkChanged) {
    const minCx = Math.max(0, playerCx - 1);
    const maxCx = Math.min(EXPANSE_CHUNKS_X - 1, playerCx + 1);
    const minCy = Math.max(0, playerCy - 1);
    const maxCy = Math.min(EXPANSE_CHUNKS_Y - 1, playerCy + 1);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const chunkKey = makeChunkPersistenceKey(state.room, cx, cy);

        if (!state.generatedChunks[chunkKey]) {
          const blueprint = resolveChunkBlueprint(seed, cx, cy, clvl);
          stitchChunkIntoExpanseGrid(roomGrid, cx, cy, blueprint.grid10x9);
          state.generatedChunks[chunkKey] = true;
          spawnChunkInitialEnemies(state, state.room, cx, cy, blueprint);
        }

        // Dynamically resolve chunk bounds for gate-unbarring rooms ('1,0', '3,0', '3,2')
        const orcArenaPlacement = getUnifiedBogRoomPlacement('1,0');
        if (
          orcArenaPlacement &&
          (state.flags?.first_orc_party_cleared ||
            state.unlockedGates?.['1,0'] ||
            state.clearedRooms?.['1,0']) &&
          cx >= orcArenaPlacement.startCx &&
          cx < orcArenaPlacement.startCx + orcArenaPlacement.chunksW &&
          cy >= orcArenaPlacement.startCy &&
          cy < orcArenaPlacement.startCy + orcArenaPlacement.chunksH
        ) {
          for (let r = 0; r < CHUNK_ROWS; r++) {
            const gy = cy * CHUNK_ROWS + r;
            for (let c = 0; c < CHUNK_COLS; c++) {
              const gx = cx * CHUNK_COLS + c;
              if (roomGrid[gy]?.[gx] === 'G') {
                setExpanseGridTileAt(roomGrid, gx, gy, ':');
              }
            }
          }
        }
        const townGatePlacement = getUnifiedBogRoomPlacement('3,0');
        if (
          townGatePlacement &&
          (state.unlockedGates?.['3,0'] ||
            state.unlockedGates?.[state.room] ||
            state.flags?.bog_exit_revealed) &&
          cx >= townGatePlacement.startCx &&
          cx < townGatePlacement.startCx + townGatePlacement.chunksW &&
          cy >= townGatePlacement.startCy &&
          cy < townGatePlacement.startCy + townGatePlacement.chunksH
        ) {
          for (let r = 0; r < CHUNK_ROWS; r++) {
            const gy = cy * CHUNK_ROWS + r;
            for (let c = 0; c < CHUNK_COLS; c++) {
              const gx = cx * CHUNK_COLS + c;
              if (roomGrid[gy]?.[gx] === 'G') {
                setExpanseGridTileAt(roomGrid, gx, gy, ':');
              }
            }
          }
        }
        const thresholdPlacement = getUnifiedBogRoomPlacement('3,2');
        if (
          thresholdPlacement &&
          (state.flags?.bog_dungeon_open ||
            state.flags?.cathedral_door_open ||
            state.unlockedGates?.['3,2:M']) &&
          cx >= thresholdPlacement.startCx &&
          cx < thresholdPlacement.startCx + thresholdPlacement.chunksW &&
          cy >= thresholdPlacement.startCy &&
          cy < thresholdPlacement.startCy + thresholdPlacement.chunksH
        ) {
          for (let r = 0; r < CHUNK_ROWS; r++) {
            const gy = cy * CHUNK_ROWS + r;
            for (let c = 0; c < CHUNK_COLS; c++) {
              const gx = cx * CHUNK_COLS + c;
              if (roomGrid[gy]?.[gx] === 'M') {
                setExpanseGridTileAt(roomGrid, gx, gy, ':');
              }
            }
          }
        }

        const hibernated = state.hibernatedChunkEnemies[chunkKey];
        if (hibernated && hibernated.length > 0) {
          for (const sleepingEnemy of hibernated) {
            if (!state.enemies.some((e) => e.id === sleepingEnemy.id)) {
              state.enemies.push(sleepingEnemy);
            }
          }
          delete state.hibernatedChunkEnemies[chunkKey];
        }
      }
    }

    // Update room landmark metadata silently without pop-up banners
    const metrics = computeChunkFogMetrics(state, playerCx, playerCy);
    const currentLandmark = AUTHORED_LANDMARK_CHUNKS[`${playerCx},${playerCy}`];
    if (ORION_ROOM_METADATA[state.room]) {
      const authoredRoomMeta = activeBogRoom
        ? ORION_ROOM_METADATA[activeBogRoom.roomCoord]
        : undefined;
      if (authoredRoomMeta) {
        ORION_ROOM_METADATA[state.room].title = authoredRoomMeta.title;
        ORION_ROOM_METADATA[state.room].bannerTitle = authoredRoomMeta.bannerTitle;
        ORION_ROOM_METADATA[state.room].lighting = authoredRoomMeta.lighting;
        ORION_ROOM_METADATA[state.room].lootPool = authoredRoomMeta.lootPool;
      }
      ORION_ROOM_METADATA[state.room].landmarkLabel = activeBogRoom
        ? `${activeBogRoom.title.toUpperCase()}`
        : activeCorridor
          ? `${activeCorridor.title.toUpperCase()}`
          : currentLandmark
            ? `${currentLandmark.title.toUpperCase()}`
            : `DROWNED MIRE WILDS`;
    }
    if (!forceRefresh && (prevCx !== playerCx || prevCy !== playerCy) && metrics.isSoftCapAbyss) {
      state.flickerTimer = Math.max(state.flickerTimer || 0, 0.35);
    }
  }

  // Check if the player's current chunk is a Deep-Fog Dungeon whose guardians are now all defeated,
  // enforce one-way mini-dungeon entrance gate lockdown / clear unbarring, and sync Bedivere Clearing dynamic tiles
  checkAndUnlockClearedDeepFogDungeon(rooms, state, playerCx, playerCy);
  syncActiveMiniDungeonGateLockdown(roomGrid, state);
  syncBedivereOverworldTiles(rooms, state);

  // 2. Hibernate any active enemies whose current position is outside the 3x3 chunk window
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e: EnemyEntity = state.enemies[i];
    const { cx: eCx, cy: eCy } = getChunkCoordsFromPx(e.x, e.y);
    if (Math.abs(eCx - playerCx) > 1 || Math.abs(eCy - playerCy) > 1) {
      const targetChunkKey = makeChunkPersistenceKey(state.room, eCx, eCy);
      if (!state.hibernatedChunkEnemies[targetChunkKey]) {
        state.hibernatedChunkEnemies[targetChunkKey] = [];
      }
      // Preserve exact HP/shields/armor/position and reset transient mid-swing windup
      if (e.state === 'windup') {
        e.state = 'idle';
        e.stateTimer = 0;
      }
      state.hibernatedChunkEnemies[targetChunkKey].push(e);
      if (state.lockedTargetId === e.id) {
        state.lockedTargetId = null;
      }
      state.enemies.splice(i, 1);
    }
  }
}

/**
 * Hibernates all currently active enemies in a chunked expanse room before the player warps out,
 * so returning later via the Drop Pod Waygate restores their exact HP and positions.
 */
export function hibernateAllActiveExpanseEnemies(state: OrionState): void {
  if (!isChunkedExpanseRoom(state.room)) return;
  state.hibernatedChunkEnemies = state.hibernatedChunkEnemies || {};

  for (const e of state.enemies) {
    const { cx, cy } = getChunkCoordsFromPx(e.x, e.y);
    const chunkKey = makeChunkPersistenceKey(state.room, cx, cy);
    if (!state.hibernatedChunkEnemies[chunkKey]) {
      state.hibernatedChunkEnemies[chunkKey] = [];
    }
    if (!state.hibernatedChunkEnemies[chunkKey].some((existing) => existing.id === e.id)) {
      state.hibernatedChunkEnemies[chunkKey].push(e);
    }
  }

  state.enemies = [];
  state.lockedTargetId = null;
}

/**
 * Computes canonical Unified Bog Expanse global tile coordinates `(gx, gy)` for the
 * overworld Bedivere Clearing (`1,-1`) Æther Event conduit (`@` at local `16,17`)
 * and Sir Bedivere / post-defeat Wayfarer Lantern anchor (`K`/`L` at local `16,20`).
 */
export function getBedivereOverworldAnchorTiles(): {
  conduit: { gx: number; gy: number };
  boss: { gx: number; gy: number };
  origin: { gx: number; gy: number };
} {
  const placement = getUnifiedBogRoomPlacement('1,-1');
  const startCx = placement ? placement.startCx : 30;
  const startCy = placement ? placement.startCy : 25;
  const blockCols = (placement ? placement.chunksW : 4) * CHUNK_COLS;
  const blockRows = (placement ? placement.chunksH : 3) * CHUNK_ROWS;
  const offsetCol = Math.max(0, Math.floor((blockCols - 35) / 2));
  const offsetRow = Math.max(0, Math.floor((blockRows - 24) / 2));
  const originGx = startCx * CHUNK_COLS + offsetCol;
  const originGy = startCy * CHUNK_ROWS + offsetRow;
  return {
    origin: { gx: originGx, gy: originGy },
    conduit: { gx: originGx + 16, gy: originGy + 17 },
    boss: { gx: originGx + 16, gy: originGy + 20 },
  };
}

/**
 * Synchronizes overworld Bedivere Clearing (`1,-1`) dynamic tiles on the Unified Bog Grid
 * (and standalone `rooms['1,-1']` if present):
 * - Before first defeat & idle: `@` at `(16,17)`, `.` at `(16,20)` (hidden until `@` is confirmed).
 * - During active overworld boss fight: `.` at `(16,17)` (`@` temporarily consumed), `.` at `(16,20)`.
 * - After first defeat: `@` restored at `(16,17)` (instance conduit) and `L` (Wayfarer Lantern) at `(16,20)`.
 */
export function syncBedivereOverworldTiles(
  rooms: Record<string, string[]>,
  state: OrionState
): void {
  const defeated = Boolean(state.flags?.bedivere_overworld_defeated);
  const fightActive =
    Boolean(state.flags?.bedivere_overworld_active) &&
    !defeated &&
    state.enemies.some((e) => e.type === 'bedivere_knight' && e.frame.integrity > 0);

  const desiredConduitChar = fightActive ? '.' : '@';
  const desiredBossChar = defeated ? 'L' : '.';

  const expanseGrid = rooms[SUNKEN_BOG_EXPANSE_ROOM_ID];
  if (expanseGrid && expanseGrid.length > 0) {
    const { conduit, boss } = getBedivereOverworldAnchorTiles();
    const curConduit = expanseGrid[conduit.gy]?.[conduit.gx];
    if (curConduit && curConduit !== ' ' && (curConduit === '@' || curConduit === '.')) {
      setExpanseGridTileAt(expanseGrid, conduit.gx, conduit.gy, desiredConduitChar);
    }
    const curBoss = expanseGrid[boss.gy]?.[boss.gx];
    if (curBoss && curBoss !== ' ' && (curBoss === 'K' || curBoss === '.' || curBoss === 'L')) {
      setExpanseGridTileAt(expanseGrid, boss.gx, boss.gy, desiredBossChar);
    }
  }

  const standaloneGrid = rooms['1,-1'];
  if (standaloneGrid && standaloneGrid.length >= 21) {
    setExpanseGridTileAt(standaloneGrid, 16, 17, desiredConduitChar);
    setExpanseGridTileAt(standaloneGrid, 16, 20, desiredBossChar);
  }
}


