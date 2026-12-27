/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';
import {
  CHUNK_COLS,
  CHUNK_ROWS,
  getEffectiveRoomCoord,
  getRoomDimensions,
  isChunkedExpanseRoom,
  TILE_SIZE,
  UNIFIED_BOG_ROOM_PLACEMENTS,
} from '../../constants';
import {
  getDungeonMapSpec,
  parseBogDungeonRoomCoord,
} from '../../database/world/overworld/topology';
import { isLanternTileLit } from '../../database/world/global/biomes/general/tiles/poe_lantern';
import { isShrineTileActive } from '../../database/world/global/biomes/general/tiles/poe_shrine';
import {
  formatOrionLoreLabel,
  getActiveChunkLandmarkLabel,
  getOrionGraphicsSettings,
  getOrionRoomsRef,
  getRoomWorldInfo,
  isRoomCacheLooted,
} from '../../systems';
import { isBossArenaLootHidden } from '../../systems/world/bossFlameQueries';
import {
  getAllPreservedLocationPins,
  isValidWayfarerLanternTile,
  resolveLanternLocationBounds,
} from '../../systems/world/dungeonProgressSystem';
import { ORION_TUTORIAL_ROOMS } from '../../systems/world/roomLoader';
import { OrionDir, OrionState } from '../../types';

/**
 * Props for `LocalMiniMapCanvas` (`[SELECT]` screen progressive tile-accurate Local Mini-Map).
 * Supports both Full Tactical and Compact Retro React HUD modes. Does not mutate `state: OrionState`.
 * Wiring: Rendered by `SatchelWorldTab` in `src/cartridges/orion/ui/satchel/SatchelWorldTab.tsx` when `effectiveAccessMode === 'menu'`.
 * Removal: Delete `src/cartridges/orion/ui/satchel/LocalMiniMapCanvas.tsx` and remove its `<LocalMiniMapCanvas />` branch in `SatchelWorldTab.tsx`.
 */
export interface LocalMiniMapCanvasProps {
  state: OrionState;
}

interface DiscoveredLandmarkMarker {
  id: string;
  char: string;
  tx: number;
  ty: number;
  label: string;
  category:
    | 'campfire'
    | 'waygate'
    | 'drop_pod'
    | 'lantern'
    | 'shrine'
    | 'gate'
    | 'cache'
    | 'switch'
    | 'scout';
  statusLabel: string;
  color: string;
}

interface ExploredSectorZone {
  roomCoord: string;
  title: string;
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
  centerTx: number;
  centerTy: number;
}

const CANVAS_W = 360;
const CANVAS_H = 224;
const DUNGEON_ROOM_COLS = 16;
const DUNGEON_ROOM_ROWS = 12;

function resolveTileTerrainColor(ch: string): { fill: string; ridge?: string } {
  switch (ch) {
    case '#':
      return { fill: '#111827', ridge: '#334155' };
    case 'P':
      return { fill: '#475569', ridge: '#94a3b8' };
    case '~':
      return { fill: '#0e7490', ridge: '#155e75' };
    case ':':
      return { fill: '#64748b' };
    case ';':
      return { fill: '#1e293b' };
    case ',':
      return { fill: '#164e35' };
    case '_':
      return { fill: '#020617', ridge: '#7f1d1d' };
    case '%':
      return { fill: '#581c87', ridge: '#a855f7' };
    default:
      return { fill: '#3f2e21' };
  }
}

function getFacingAngleRad(dir: OrionDir): number {
  switch (dir) {
    case 'E':
      return 0;
    case 'SE':
      return Math.PI * 0.25;
    case 'S':
      return Math.PI * 0.5;
    case 'SW':
      return Math.PI * 0.75;
    case 'W':
      return Math.PI;
    case 'NW':
      return -Math.PI * 0.75;
    case 'N':
      return -Math.PI * 0.5;
    case 'NE':
      return -Math.PI * 0.25;
  }
}

function resolveLandmarkForTile(
  ch: string,
  tx: number,
  ty: number,
  state: OrionState,
  devMode: boolean,
  overrideRoomCoord?: string,
  localTx: number = tx,
  localTy: number = ty
): DiscoveredLandmarkMarker | null {
  const effectiveRoom = overrideRoomCoord || getEffectiveRoomCoord(state);
  const dngCell = parseBogDungeonRoomCoord(effectiveRoom);
  if (ch === 'A') {
    if (dngCell) {
      const actionLabel = dngCell.isFinalRoom
        ? 'Depth Conduit (Advance Depth / Extract)'
        : dngCell.descendTargetCoord
          ? `Descend to B${dngCell.floor + 1}F`
          : dngCell.ascendTargetCoord
            ? dngCell.ascendTargetCoord === '4,2' ||
              dngCell.ascendTargetCoord === '5,0' ||
              dngCell.ascendTargetCoord === '4,0' ||
              dngCell.ascendTargetCoord === '9,-1' ||
              dngCell.ascendTargetCoord === '8,1'
              ? 'Surface Extraction Conduit'
              : `Ascend to B${Math.max(1, dngCell.floor - 1)}F`
            : 'Floor Conduit';
      return {
        id: `lm:A:${effectiveRoom}:${tx},${ty}`,
        char: 'A',
        tx,
        ty,
        label: `Floor Conduit [${dngCell.cellLabel.toUpperCase()}]`,
        category: 'campfire',
        statusLabel: actionLabel,
        color: '#38bdf8',
      };
    }
    if (effectiveRoom === 'bedivere_instance') {
      if (!state.bossReturnFlames?.['bedivere_instance']) return null;
      return {
        id: `lm:A:${effectiveRoom}:${tx},${ty}`,
        char: 'A',
        tx,
        ty,
        label: 'Æther Return Flame',
        category: 'campfire',
        statusLabel: 'Extract to Bedivere Clearing',
        color: '#38bdf8',
      };
    }
    const isLit = Boolean(state.flags?.first_campfire_lit || state.flags?.campfire_unlocked);
    return {
      id: `lm:A:${tx},${ty}`,
      char: 'A',
      tx,
      ty,
      label: formatOrionLoreLabel('Waystation Hearth', devMode),
      category: 'campfire',
      statusLabel: isLit ? 'Hearth Kindled' : 'Cold Hearth Stones',
      color: isLit ? '#f59e0b' : '#94a3b8',
    };
  }
  if (ch === 'Q') {
    return {
      id: `lm:Q:${tx},${ty}`,
      char: 'Q',
      tx,
      ty,
      label: formatOrionLoreLabel('Colossal Waygate', devMode),
      category: 'waygate',
      statusLabel: 'Æther Conduit',
      color: '#c084fc',
    };
  }
  if (ch === 'D') {
    if (state.room !== '-4,0') return null;
    return {
      id: `lm:D:${tx},${ty}`,
      char: 'D',
      tx,
      ty,
      label: formatOrionLoreLabel('Training Bay Hatch', devMode),
      category: 'drop_pod',
      statusLabel: 'Training Bay',
      color: '#38bdf8',
    };
  }
  if (ch === 'L') {
    const isLit = isLanternTileLit(state, tx, ty, effectiveRoom);
    return {
      id: `lm:L:${effectiveRoom}:${tx},${ty}`,
      char: 'L',
      tx,
      ty,
      label: formatOrionLoreLabel('Wayfarer Lantern', devMode),
      category: 'lantern',
      statusLabel: isLit ? 'Visited Marker (Lit)' : 'Unlit Lantern',
      color: isLit ? '#22d3ee' : '#64748b',
    };
  }
  if (ch === 'H') {
    const isActive = isShrineTileActive(state, tx, ty, effectiveRoom);
    return {
      id: `lm:H:${effectiveRoom}:${tx},${ty}`,
      char: 'H',
      tx,
      ty,
      label: formatOrionLoreLabel('Local Respawn Shrine', devMode),
      category: 'shrine',
      statusLabel: isActive ? 'Active Local Respawn' : 'Dormant Shrine',
      color: isActive ? '#7dd3fc' : '#64748b',
    };
  }
  if (ch === 'G' || ch === 'M') {
    const isCathedral = ch === 'M';
    const isOpen = dngCell
      ? Boolean(
          state.unlockedGates?.[effectiveRoom] ||
            state.unlockedGates?.[`${effectiveRoom}:${localTx},${localTy}`] ||
            (dngCell.requiredGateFlag && state.flags?.[dngCell.requiredGateFlag])
        )
      : Boolean(
          state.unlockedGates?.[effectiveRoom] ||
            state.unlockedGates?.[`${effectiveRoom}:${localTx},${localTy}`] ||
            (isCathedral && state.flags?.cathedral_door_open) ||
            (!isCathedral && state.flags?.bog_gate_opened)
        );
    return {
      id: `lm:${ch}:${effectiveRoom}:${tx},${ty}`,
      char: ch,
      tx,
      ty,
      label: dngCell
        ? `Dungeon Task Gate [${dngCell.cellLabel.toUpperCase()}]`
        : isCathedral
          ? 'Cathedral Great Doors'
          : 'Iron Perimeter Gate',
      category: 'gate',
      statusLabel: isOpen ? 'Unbarred' : 'Sealed',
      color: isOpen ? '#4ade80' : '#f43f5e',
    };
  }
  if (ch === 'C' || ch === 'V') {
    if (isBossArenaLootHidden(state, localTx, localTy, effectiveRoom)) {
      return null;
    }
    const isChest = ch === 'V';
    const isLooted =
      effectiveRoom === state.room
        ? isRoomCacheLooted(state, localTx, localTy)
        : Boolean(
            state.lootedCaches?.[`${effectiveRoom}:${localTx},${localTy}`] ||
              state.lootedCaches?.[effectiveRoom]
          );
    return {
      id: `lm:${ch}:${effectiveRoom}:${tx},${ty}`,
      char: ch,
      tx,
      ty,
      label: isChest ? 'Sunken Reliquary' : 'Supply Cache',
      category: 'cache',
      statusLabel: isLooted ? 'Opened' : 'Unopened',
      color: isLooted ? '#475569' : '#facc15',
    };
  }
  if (ch === '1' || ch === '2' || ch === '3' || ch === '!') {
    return {
      id: `lm:sw:${effectiveRoom}:${tx},${ty}`,
      char: ch,
      tx,
      ty,
      label: ch === '!' ? 'Floor Mechanism Lever' : `Counterweight Lever #${ch}`,
      category: 'switch',
      statusLabel: 'Mechanism',
      color: '#fb923c',
    };
  }
  if (ch === 'S') {
    if (effectiveRoom === '0,0' && !state.flags?.bedivere_campsite_vault_opened) {
      return null;
    }
    const looted = Boolean(state.lootedCaches?.[`scout:${effectiveRoom}`]);
    return {
      id: `lm:S:${effectiveRoom}:${tx},${ty}`,
      char: 'S',
      tx,
      ty,
      label: effectiveRoom === '0,0' ? 'Corpse of Bedivere' : 'Fallen Silver Giant',
      category: 'scout',
      statusLabel: looted ? 'Searched' : 'Unsearched',
      color: '#e2e8f0',
    };
  }
  return null;
}

/**
 * Renders the progressive, tile-accurate Local Mini-Map on the `[SELECT]` screen `MAP` tab.
 * Draws only tiles revealed in `state.exploredTiles[state.room]` along with discovered landmarks,
 * explored sector outlines, and the pilot's live position and facing chevron.
 * When inside a multi-floor dungeon (`linear`, `roundhouse`, or `looping`), renders the coherent
 * floor layout inside a defined outer border with floor switcher tabs (`B1F`..`B4F`) and Depth telemetry.
 * Supports both Full Tactical and Compact Retro React HUD modes. Does not mutate `state: OrionState`.
 * Wiring: Imported by `src/cartridges/orion/ui/satchel/SatchelWorldTab.tsx`.
 * Removal: Delete this file and remove `<LocalMiniMapCanvas />` from `SatchelWorldTab.tsx`.
 */
export const LocalMiniMapCanvas: React.FC<LocalMiniMapCanvasProps> = ({ state }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const devMode = getOrionGraphicsSettings().devModeEnabled;
  const rooms = getOrionRoomsRef();
  const roomGrid = rooms?.[state.room];
  const worldInfo = getRoomWorldInfo(state);
  const isExpanse = isChunkedExpanseRoom(state.room);
  const rawActiveDungeonCell = useMemo(() => parseBogDungeonRoomCoord(state.room), [state.room]);
  const activeDungeonSpec = useMemo(
    () => (rawActiveDungeonCell ? getDungeonMapSpec(rawActiveDungeonCell.dungeonId) : null),
    [rawActiveDungeonCell]
  );

  const isBorderTownDistrictRoom =
    state.room === '4,0' ||
    state.room === '4,2' ||
    state.room === '5,0';

  const borderTownFloorDef = useMemo(() => null, []);

  const activeDungeonCell = useMemo(() => {
    if (rawActiveDungeonCell) return rawActiveDungeonCell;
    return null;
  }, [rawActiveDungeonCell]);

  const [viewedDungeonFloor, setViewedDungeonFloor] = useState<number>(
    activeDungeonCell?.floor || 1
  );

  useEffect(() => {
    if (activeDungeonCell) {
      setViewedDungeonFloor(activeDungeonCell.floor);
    }
  }, [activeDungeonCell?.floor, activeDungeonCell?.dungeonId]);

  const activeFloorDef = useMemo(() => {
    if (!activeDungeonSpec) return null;
    return (
      activeDungeonSpec.floors.find((f) => f.floor === viewedDungeonFloor) ||
      activeDungeonSpec.floors[0] ||
      null
    );
  }, [activeDungeonSpec, viewedDungeonFloor]);

  const rawRoomDims = getRoomDimensions(roomGrid);

  // Compute dynamic per-floor room cell bounds so mixed 16x12 buffer, 24x18 combat, and 28x24 boss rooms never clip
  const dungeonFloorLayout = useMemo(() => {
    if (!activeFloorDef) return null;
    let strideCols = DUNGEON_ROOM_COLS;
    let strideRows = DUNGEON_ROOM_ROWS;
    const rawDimsByCoord: Record<string, { cols: number; rows: number }> = {};
    for (const cell of activeFloorDef.rooms) {
      const grid = rooms?.[cell.coord] || ORION_TUTORIAL_ROOMS[cell.coord];
      const dims = grid
        ? getRoomDimensions(grid)
        : { cols: DUNGEON_ROOM_COLS, rows: DUNGEON_ROOM_ROWS };
      rawDimsByCoord[cell.coord] = { cols: dims.cols, rows: dims.rows };
      if (dims.cols > strideCols) strideCols = dims.cols;
      if (dims.rows > strideRows) strideRows = dims.rows;
    }
    const cellRects: Record<
      string,
      { baseTx: number; baseTy: number; cellCols: number; cellRows: number }
    > = {};
    for (const cell of activeFloorDef.rooms) {
      const dims = rawDimsByCoord[cell.coord] || {
        cols: DUNGEON_ROOM_COLS,
        rows: DUNGEON_ROOM_ROWS,
      };
      const offsetX = Math.floor((strideCols - dims.cols) * 0.5);
      const offsetY = Math.floor((strideRows - dims.rows) * 0.5);
      cellRects[cell.coord] = {
        baseTx: cell.floorCol * strideCols + offsetX,
        baseTy: cell.floorRow * strideRows + offsetY,
        cellCols: dims.cols,
        cellRows: dims.rows,
      };
    }
    return {
      strideCols,
      strideRows,
      totalCols: activeFloorDef.gridCols * strideCols,
      totalRows: activeFloorDef.gridRows * strideRows,
      cellRects,
    };
  }, [activeFloorDef, rooms]);

  const cols = dungeonFloorLayout ? dungeonFloorLayout.totalCols : rawRoomDims.cols;
  const rows = dungeonFloorLayout ? dungeonFloorLayout.totalRows : rawRoomDims.rows;

  const localPlayerTx = Math.max(
    0,
    Math.min(rawRoomDims.cols - 1, Math.floor(state.x / TILE_SIZE))
  );
  const localPlayerTy = Math.max(
    0,
    Math.min(rawRoomDims.rows - 1, Math.floor(state.y / TILE_SIZE))
  );

  const isViewingPilotFloor = Boolean(
    activeDungeonCell && activeFloorDef && activeFloorDef.floor === activeDungeonCell.floor
  );

  const activeCellRect =
    dungeonFloorLayout && activeDungeonCell
      ? dungeonFloorLayout.cellRects[activeDungeonCell.coord] || null
      : null;

  const playerTx = activeDungeonCell
    ? isViewingPilotFloor && activeCellRect
      ? activeCellRect.baseTx + localPlayerTx
      : Math.floor(cols * 0.5)
    : localPlayerTx;
  const playerTy = activeDungeonCell
    ? isViewingPilotFloor && activeCellRect
      ? activeCellRect.baseTy + localPlayerTy
      : Math.floor(rows * 0.5)
    : localPlayerTy;

  const [zoomLevel, setZoomLevel] = useState<1 | 2 | 4>(
    isBorderTownDistrictRoom ? 2 : activeDungeonCell ? 1 : isExpanse ? 2 : 4
  );
  const [panOffsetTiles, setPanOffsetTiles] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    baseDx: number;
    baseDy: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    baseDx: 0,
    baseDy: 0,
  });

  // Build effective explored tile lookup (merging persistent exploredTiles with immediate player vision halo)
  const exploredSnapshot = useMemo(() => {
    // Coherent Multi-Room Dungeon Floor Snapshot
    if (activeDungeonCell && activeFloorDef && dungeonFloorLayout && rooms) {
      const compositeGrid: string[] = Array.from({ length: rows }, () =>
        ' '.repeat(cols)
      );
      const rowChars: string[][] = compositeGrid.map((r) => r.split(''));
      const merged: Record<string, boolean> = {};
      const landmarks: DiscoveredLandmarkMarker[] = [];
      const seenGateCategories = new Set<string>();
      const exploredZones: ExploredSectorZone[] = [];
      let exploredCount = 0;

      for (const cell of activeFloorDef.rooms) {
        const cellGrid = rooms[cell.coord] || ORION_TUTORIAL_ROOMS[cell.coord];
        const rect = dungeonFloorLayout.cellRects[cell.coord] || {
          baseTx: cell.floorCol * dungeonFloorLayout.strideCols,
          baseTy: cell.floorRow * dungeonFloorLayout.strideRows,
          cellCols: DUNGEON_ROOM_COLS,
          cellRows: DUNGEON_ROOM_ROWS,
        };
        const { baseTx, baseTy, cellCols, cellRows } = rect;
        const cellExplored = state.exploredTiles?.[cell.coord] || {};
        const cellHasPreservedPin = getAllPreservedLocationPins(state).some(
          (pin) => pin.room === cell.coord || pin.effectiveRoom === cell.coord
        );
        let cellHasExplored = cell.coord === state.room || cellHasPreservedPin;

        if (cellGrid) {
          for (let ly = 0; ly < cellRows; ly++) {
            const line = cellGrid[ly] || '';
            for (let lx = 0; lx < cellCols; lx++) {
              const ftx = baseTx + lx;
              const fty = baseTy + ly;
              if (fty < rows && ftx < cols) {
                rowChars[fty][ftx] = line[lx] || '.';
              }
              if (cellExplored[`${lx},${ly}`] || borderTownFloorDef || cellHasPreservedPin) {
                merged[`${ftx},${fty}`] = true;
                cellHasExplored = true;
              }
            }
          }
        }

        // Apply live vision halo in the pilot's active room
        if (cell.coord === state.room) {
          const haloRadius = 4;
          for (let dy = -haloRadius; dy <= haloRadius; dy++) {
            for (let dx = -haloRadius; dx <= haloRadius; dx++) {
              if (dx * dx + dy * dy <= haloRadius * haloRadius) {
                const lx = localPlayerTx + dx;
                const ly = localPlayerTy + dy;
                if (lx >= 0 && lx < cellCols && ly >= 0 && ly < cellRows) {
                  merged[`${baseTx + lx},${baseTy + ly}`] = true;
                }
              }
            }
          }
        }

        if (cellHasExplored) {
          exploredZones.push({
            roomCoord: cell.coord,
            title: `Room [${cell.cellLabel.toUpperCase()}] · ${cell.title}`,
            minTx: baseTx,
            maxTx: baseTx + cellCols - 1,
            minTy: baseTy,
            maxTy: baseTy + cellRows - 1,
            centerTx: baseTx + Math.floor(cellCols * 0.5),
            centerTy: baseTy + Math.floor(cellRows * 0.5),
          });
        }

        // Collect discovered landmarks inside this floor room cell
        if (cellGrid) {
          for (let ly = 0; ly < cellRows; ly++) {
            for (let lx = 0; lx < cellCols; lx++) {
              const ftx = baseTx + lx;
              const fty = baseTy + ly;
              if (!merged[`${ftx},${fty}`]) continue;
              exploredCount++;
              const ch = cellGrid[ly]?.[lx];
              if (
                !ch ||
                ch === '.' ||
                ch === ',' ||
                ch === '#' ||
                ch === ':' ||
                ch === ';' ||
                ch === '~'
              ) {
                continue;
              }
              const lm = resolveLandmarkForTile(
                ch,
                ftx,
                fty,
                state,
                devMode,
                cell.coord,
                lx,
                ly
              );
              if (lm) {
                if (lm.category === 'gate') {
                  const clusterKey = `${cell.coord}:${lm.char}:${Math.floor(lx / 4)},${Math.floor(ly / 4)}`;
                  if (seenGateCategories.has(clusterKey)) continue;
                  seenGateCategories.add(clusterKey);
                }
                landmarks.push(lm);
              }
            }
          }
        }
      }

      return {
        merged,
        exploredCount,
        landmarks,
        exploredZones,
        compositeFloorGrid: rowChars.map((r) => r.join('')),
      };
    }

    const rawExplored = state.exploredTiles?.[state.room] || {};
    const merged: Record<string, boolean> = { ...rawExplored };
    if (isBorderTownDistrictRoom) {
      for (let ty = 0; ty < rows; ty++) {
        for (let tx = 0; tx < cols; tx++) {
          merged[`${tx},${ty}`] = true;
        }
      }
    }
    // Permanently reveal the entire location for every verified lit Wayfarer Lantern and lighted Campfire pinned in this room
    const roomLitPins = getAllPreservedLocationPins(state, rooms || undefined).filter(
      (pin) => pin.room === state.room
    );
    for (const pin of roomLitPins) {
      const bounds = resolveLanternLocationBounds(
        pin.room,
        pin.effectiveRoom,
        pin.tx,
        pin.ty,
        cols,
        rows
      );
      const minTy = Math.max(0, bounds.minTy);
      const maxTy = Math.min(rows - 1, bounds.maxTy);
      const minTx = Math.max(0, bounds.minTx);
      const maxTx = Math.min(cols - 1, bounds.maxTx);
      for (let pty = minTy; pty <= maxTy; pty++) {
        for (let ptx = minTx; ptx <= maxTx; ptx++) {
          merged[`${ptx},${pty}`] = true;
        }
      }
    }
    const haloRadius = 4;
    for (let dy = -haloRadius; dy <= haloRadius; dy++) {
      for (let dx = -haloRadius; dx <= haloRadius; dx++) {
        if (dx * dx + dy * dy <= haloRadius * haloRadius) {
          const tx = playerTx + dx;
          const ty = playerTy + dy;
          if (tx >= 0 && tx < cols && ty >= 0 && ty < rows) {
            merged[`${tx},${ty}`] = true;
          }
        }
      }
    }

    const landmarks: DiscoveredLandmarkMarker[] = [];
    const seenGateCategories = new Set<string>();
    const seenLanternCoords = new Set<string>();
    const seenCampfireCoords = new Set<string>();
    let exploredCount = 0;

    if (roomGrid) {
      for (const key of Object.keys(merged)) {
        if (!merged[key]) continue;
        const commaIdx = key.indexOf(',');
        if (commaIdx < 0) continue;
        const tx = Number(key.slice(0, commaIdx));
        const ty = Number(key.slice(commaIdx + 1));
        if (!Number.isFinite(tx) || !Number.isFinite(ty)) continue;
        if (ty < 0 || ty >= rows || tx < 0 || tx >= cols) continue;
        exploredCount++;
        const ch = roomGrid[ty]?.[tx];
        if (!ch || ch === '.' || ch === ',' || ch === '#' || ch === ':' || ch === ';' || ch === '~') {
          continue;
        }
        const lm = resolveLandmarkForTile(ch, tx, ty, state, devMode);
        if (lm) {
          // Deduplicate multi-tile gate spans within the same 4-tile cluster
          if (lm.category === 'gate') {
            const clusterKey = `${lm.char}:${Math.floor(tx / 4)},${Math.floor(ty / 4)}`;
            if (seenGateCategories.has(clusterKey)) continue;
            seenGateCategories.add(clusterKey);
          }
          if (lm.category === 'lantern') {
            seenLanternCoords.add(`${tx},${ty}`);
          }
          if (lm.category === 'campfire') {
            seenCampfireCoords.add(`${tx},${ty}`);
          }
          landmarks.push(lm);
        }
      }
    }

    // Guarantee every verified permanently lit Wayfarer Lantern pin renders strictly as a cyan Lantern marker
    const roomLitLanternPins = Object.values(state.litLanternPins || {}).filter(
      (pin) =>
        Boolean(pin) &&
        pin.room === state.room &&
        isValidWayfarerLanternTile(
          pin.room,
          pin.effectiveRoom || pin.room,
          pin.tx,
          pin.ty,
          rooms || undefined
        )
    );
    for (const pin of roomLitLanternPins) {
      if (pin.tx < 0 || pin.tx >= cols || pin.ty < 0 || pin.ty >= rows) continue;
      const coordKey = `${pin.tx},${pin.ty}`;
      if (seenLanternCoords.has(coordKey)) continue;
      seenLanternCoords.add(coordKey);
      landmarks.push({
        id: `lm:L:${pin.effectiveRoom}:${pin.tx},${pin.ty}`,
        char: 'L',
        tx: pin.tx,
        ty: pin.ty,
        label: pin.label || formatOrionLoreLabel('Wayfarer Lantern', devMode),
        category: 'lantern',
        statusLabel: 'Visited Marker (Lit)',
        color: '#22d3ee',
      });
    }

    // Guarantee every permanently lighted Campfire pin renders strictly as an amber Campfire marker (never as a Lantern)
    const roomLitCampfirePins = Object.values(state.litCampfirePins || {}).filter(
      (pin) => pin.room === state.room
    );
    for (const pin of roomLitCampfirePins) {
      if (pin.tx < 0 || pin.tx >= cols || pin.ty < 0 || pin.ty >= rows) continue;
      const coordKey = `${pin.tx},${pin.ty}`;
      if (seenCampfireCoords.has(coordKey)) continue;
      seenCampfireCoords.add(coordKey);
      landmarks.push({
        id: `lm:A:${pin.effectiveRoom}:${pin.tx},${pin.ty}`,
        char: 'A',
        tx: pin.tx,
        ty: pin.ty,
        label: formatOrionLoreLabel(pin.label || 'Waystation Hearth', devMode),
        category: 'campfire',
        statusLabel: 'Hearth Kindled',
        color: '#f59e0b',
      });
    }

    const exploredZones: ExploredSectorZone[] = [];
    if (isExpanse) {
      for (const p of UNIFIED_BOG_ROOM_PLACEMENTS) {
        const minTx = p.startCx * CHUNK_COLS;
        const maxTx = (p.startCx + p.chunksW) * CHUNK_COLS - 1;
        const minTy = p.startCy * CHUNK_ROWS;
        const maxTy = (p.startCy + p.chunksH) * CHUNK_ROWS - 1;
        let hasExploredTile = false;
        for (let ty = minTy; ty <= maxTy && !hasExploredTile; ty += 2) {
          for (let tx = minTx; tx <= maxTx; tx += 2) {
            if (merged[`${tx},${ty}`] || merged[`${tx + 1},${ty}`]) {
              hasExploredTile = true;
              break;
            }
          }
        }
        if (hasExploredTile) {
          exploredZones.push({
            roomCoord: p.roomCoord,
            title: formatOrionLoreLabel(p.title, devMode),
            minTx,
            maxTx,
            minTy,
            maxTy,
            centerTx: Math.floor((minTx + maxTx) * 0.5),
            centerTy: Math.floor((minTy + maxTy) * 0.5),
          });
        }
      }
    } else if (state.room === '4,0') {
      exploredZones.push(
        {
          roomCoord: '4,0:forge',
          title: 'The Forge (Contained Workshop)',
          minTx: 3,
          maxTx: 12,
          minTy: 4,
          maxTy: 10,
          centerTx: 7,
          centerTy: 7,
        },
        {
          roomCoord: '4,0:armory',
          title: 'Garrison Armory',
          minTx: 27,
          maxTx: 36,
          minTy: 4,
          maxTy: 10,
          centerTx: 31,
          centerTy: 7,
        },
        {
          roomCoord: '4,0:market_hall',
          title: 'Quartermaster Market Hall',
          minTx: 3,
          maxTx: 12,
          minTy: 19,
          maxTy: 25,
          centerTx: 7,
          centerTy: 22,
        },
        {
          roomCoord: '4,0:cloister',
          title: "Travellers' Cloister",
          minTx: 27,
          maxTx: 36,
          minTy: 19,
          maxTy: 25,
          centerTx: 31,
          centerTy: 22,
        },
        {
          roomCoord: '4,0:north_gate',
          title: 'North Gate → The Bog (Primary Entrance)',
          minTx: 17,
          maxTx: 22,
          minTy: 0,
          maxTy: 2,
          centerTx: 19,
          centerTy: 1,
        },
        {
          roomCoord: '4,0:nw_gate',
          title: 'Northwest Gate → Cathedral',
          minTx: 3,
          maxTx: 8,
          minTy: 0,
          maxTy: 2,
          centerTx: 5,
          centerTy: 1,
        },
        {
          roomCoord: '4,0:west_gate',
          title: 'West Gate → South Cathedral Courtyard Graveyard',
          minTx: 0,
          maxTx: 2,
          minTy: 12,
          maxTy: 17,
          centerTx: 1,
          centerTy: 14,
        },
        {
          roomCoord: '4,0:south_gate',
          title: 'South Gate → Wilderness',
          minTx: 17,
          maxTx: 22,
          minTy: 27,
          maxTy: 29,
          centerTx: 19,
          centerTy: 28,
        },
        {
          roomCoord: '4,0:east_gate',
          title: 'East Gate → Albion Causeway',
          minTx: 37,
          maxTx: 39,
          minTy: 12,
          maxTy: 17,
          centerTx: 38,
          centerTy: 14,
        }
      );
    } else if (state.room === '4,2') {
      exploredZones.push(
        {
          roomCoord: '4,2:ossuary',
          title: 'Graveyard Ossuary Vault',
          minTx: 1,
          maxTx: 5,
          minTy: 2,
          maxTy: 5,
          centerTx: 3,
          centerTy: 3,
        },
        {
          roomCoord: '4,2:crypt_vestibule',
          title: 'Crypt Dungeon Entrance Vestibule',
          minTx: 6,
          maxTx: 13,
          minTy: 8,
          maxTy: 13,
          centerTx: 9,
          centerTy: 11,
        }
      );
    } else if (state.room === '5,0') {
      exploredZones.push({
        roomCoord: '5,0:sanctum_vestibule',
        title: 'Cathedral Sanctum Threshold Vestibule',
        minTx: 7,
        maxTx: 12,
        minTy: 6,
        maxTy: 10,
        centerTx: 9,
        centerTy: 8,
      });
    }

    return {
      merged,
      exploredCount,
      landmarks,
      exploredZones,
      compositeFloorGrid: null,
    };
  }, [
    activeDungeonCell,
    activeFloorDef,
    rooms,
    state,
    state.room,
    state.exploredTiles,
    state.lootedCaches,
    state.unlockedGates,
    state.litChunkLanterns,
    state.litLanternPins,
    state.litCampfirePins,
    state.activeShrineAnchor,
    roomGrid,
    cols,
    rows,
    playerTx,
    playerTy,
    localPlayerTx,
    localPlayerTy,
    isExpanse,
    devMode,
  ]);

  const tilePixelSize = useMemo(() => {
    if (activeFloorDef) {
      return zoomLevel === 1 ? 4 : zoomLevel === 2 ? 6 : 10;
    }
    if (!isExpanse) {
      return zoomLevel === 1 ? 6 : zoomLevel === 2 ? 9 : 13;
    }
    return zoomLevel === 1 ? 2 : zoomLevel === 2 ? 4 : 7;
  }, [activeFloorDef, isExpanse, zoomLevel]);

  // At 1x inside a dungeon floor, center the coherent floor in the canvas unless panned
  const baseCenterTileX =
    activeFloorDef && zoomLevel === 1 ? cols * 0.5 : playerTx;
  const baseCenterTileY =
    activeFloorDef && zoomLevel === 1 ? rows * 0.5 : playerTy;

  const centerTileX = baseCenterTileX + panOffsetTiles.dx;
  const centerTileY = baseCenterTileY + panOffsetTiles.dy;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;

    g.fillStyle = '#05070a';
    g.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle cartography background grid hairlines
    g.strokeStyle = 'rgba(30, 41, 59, 0.35)';
    g.lineWidth = 1;
    const gridStepPx = Math.max(16, tilePixelSize * 10);
    const originScreenX = Math.floor(CANVAS_W * 0.5 - centerTileX * tilePixelSize);
    const originScreenY = Math.floor(CANVAS_H * 0.5 - centerTileY * tilePixelSize);

    for (let sx = originScreenX % gridStepPx; sx < CANVAS_W; sx += gridStepPx) {
      if (sx < 0) continue;
      g.beginPath();
      g.moveTo(sx + 0.5, 0);
      g.lineTo(sx + 0.5, CANVAS_H);
      g.stroke();
    }
    for (let sy = originScreenY % gridStepPx; sy < CANVAS_H; sy += gridStepPx) {
      if (sy < 0) continue;
      g.beginPath();
      g.moveTo(0, sy + 0.5);
      g.lineTo(CANVAS_W, sy + 0.5);
      g.stroke();
    }

    const effectiveGrid = exploredSnapshot.compositeFloorGrid || roomGrid;
    if (!effectiveGrid) return;

    // 1. Draw all explored tiles with tile-accurate terrain colors
    const { merged, landmarks, exploredZones } = exploredSnapshot;
    const halfTilesW = Math.ceil(CANVAS_W / (2 * tilePixelSize)) + 2;
    const halfTilesH = Math.ceil(CANVAS_H / (2 * tilePixelSize)) + 2;
    const minVisTx = Math.max(0, Math.floor(centerTileX - halfTilesW));
    const maxVisTx = Math.min(cols - 1, Math.ceil(centerTileX + halfTilesW));
    const minVisTy = Math.max(0, Math.floor(centerTileY - halfTilesH));
    const maxVisTy = Math.min(rows - 1, Math.ceil(centerTileY + halfTilesH));

    for (let ty = minVisTy; ty <= maxVisTy; ty++) {
      const rowStr = effectiveGrid[ty] || '';
      const sy = Math.floor(CANVAS_H * 0.5 + (ty - centerTileY) * tilePixelSize);
      for (let tx = minVisTx; tx <= maxVisTx; tx++) {
        if (!merged[`${tx},${ty}`]) continue;
        const ch = rowStr[tx] || '.';
        if (ch === ' ') continue;
        const sx = Math.floor(CANVAS_W * 0.5 + (tx - centerTileX) * tilePixelSize);
        const { fill, ridge } = resolveTileTerrainColor(ch);
        g.fillStyle = fill;
        g.fillRect(sx, sy, tilePixelSize, tilePixelSize);
        if (ridge && tilePixelSize >= 3) {
          g.fillStyle = ridge;
          g.fillRect(sx, sy, tilePixelSize, 1);
        }
      }
    }

    // 2. If inside a Dungeon Floor, draw the Defined Floor Outer Border, Roundhouse Courtyard Border, and Room Cell Grids
    if (activeFloorDef && dungeonFloorLayout) {
      const floorScreenX = Math.floor(CANVAS_W * 0.5 + (0 - centerTileX) * tilePixelSize);
      const floorScreenY = Math.floor(CANVAS_H * 0.5 + (0 - centerTileY) * tilePixelSize);
      const floorScreenW = cols * tilePixelSize;
      const floorScreenH = rows * tilePixelSize;

      // Draw each Room Cell frame & cell label (`1..4` or `a..l`) using its true variable tile footprint
      for (const cell of activeFloorDef.rooms) {
        const rect = dungeonFloorLayout.cellRects[cell.coord] || {
          baseTx: cell.floorCol * dungeonFloorLayout.strideCols,
          baseTy: cell.floorRow * dungeonFloorLayout.strideRows,
          cellCols: DUNGEON_ROOM_COLS,
          cellRows: DUNGEON_ROOM_ROWS,
        };
        const rx = floorScreenX + rect.baseTx * tilePixelSize;
        const ry = floorScreenY + rect.baseTy * tilePixelSize;
        const rw = rect.cellCols * tilePixelSize;
        const rh = rect.cellRows * tilePixelSize;
        const isCurrentRoom = cell.coord === state.room;
        const isVisitedRoom = Boolean(
          isCurrentRoom ||
            (state.exploredTiles?.[cell.coord] &&
              Object.keys(state.exploredTiles[cell.coord]).length > 0)
        );

        if (!isVisitedRoom) {
          g.fillStyle = 'rgba(15, 23, 42, 0.55)';
          g.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);
        }

        g.strokeStyle = isCurrentRoom
          ? '#38bdf8'
          : isVisitedRoom
            ? 'rgba(56, 189, 248, 0.45)'
            : 'rgba(71, 85, 105, 0.45)';
        g.lineWidth = isCurrentRoom ? 1.5 : 1;
        g.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);

        // Draw corridor links between adjacent connected rooms on the floor
        g.fillStyle = '#38bdf8';
        g.strokeStyle = '#38bdf8';
        const eastNeighbor = activeFloorDef.rooms.find(
          (other) =>
            other.floorCol === cell.floorCol + 1 && other.floorRow === cell.floorRow
        );
        const southNeighbor = activeFloorDef.rooms.find(
          (other) =>
            other.floorCol === cell.floorCol && other.floorRow === cell.floorRow + 1
        );
        if (eastNeighbor) {
          const eRect = dungeonFloorLayout.cellRects[eastNeighbor.coord];
          const eRx = eRect ? floorScreenX + eRect.baseTx * tilePixelSize : rx + rw;
          const midY = ry + Math.floor(rh * 0.5);
          g.fillRect(rx + rw - 1, midY - 2, Math.max(4, eRx - (rx + rw) + 2), 4);
        }
        if (southNeighbor) {
          const sRect = dungeonFloorLayout.cellRects[southNeighbor.coord];
          const sRy = sRect ? floorScreenY + sRect.baseTy * tilePixelSize : ry + rh;
          const midX = rx + Math.floor(rw * 0.5);
          g.fillRect(midX - 2, ry + rh - 1, 4, Math.max(4, sRy - (ry + rh) + 2));
        }

        // Room Cell Label Badge (`1..4` or `a..l` + special tag)
        g.font = 'bold 9px monospace';
        g.textAlign = 'left';
        const tagSuffix = cell.isBossRoom
          ? '·BOSS'
          : cell.isFinalRoom
            ? '·FINAL'
            : cell.descendTargetCoord
              ? `·B${activeFloorDef.floor + 1}F▼`
              : cell.ascendTargetCoord && activeFloorDef.floor > 1
                ? `·B${activeFloorDef.floor - 1}F▲`
                : '';
        const cellBadge = `[${cell.cellLabel.toUpperCase()}]${tagSuffix}`;
        g.fillStyle = 'rgba(2, 6, 23, 0.85)';
        g.fillRect(rx + 2, ry + 2, Math.min(rw - 4, cellBadge.length * 5.6 + 4), 11);
        g.fillStyle = isCurrentRoom
          ? '#38bdf8'
          : cell.isBossRoom
            ? '#fda4af'
            : cell.isFinalRoom
              ? '#fde047'
              : '#cbd5e1';
        g.fillText(cellBadge, rx + 4, ry + 10);
      }

      // Draw Roundhouse hollow inner courtyard defined border (1x1 for 3x3 ring, 2x2 for 4x4 ring)
      if (
        activeFloorDef.floorLayout === 'roundhouse_3x3' ||
        activeFloorDef.floorLayout === 'roundhouse_4x4'
      ) {
        const innerCols = activeFloorDef.floorLayout === 'roundhouse_4x4' ? 2 : 1;
        const innerRows = activeFloorDef.floorLayout === 'roundhouse_4x4' ? 2 : 1;
        const ix = floorScreenX + 1 * dungeonFloorLayout.strideCols * tilePixelSize;
        const iy = floorScreenY + 1 * dungeonFloorLayout.strideRows * tilePixelSize;
        const iw = innerCols * dungeonFloorLayout.strideCols * tilePixelSize;
        const ih = innerRows * dungeonFloorLayout.strideRows * tilePixelSize;

        g.fillStyle = '#020617';
        g.fillRect(ix, iy, iw, ih);
        g.strokeStyle = '#f59e0b';
        g.lineWidth = 2;
        g.strokeRect(ix + 1, iy + 1, iw - 2, ih - 2);
      }

      // Draw Coherent Floor Defined Outer Border
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 2;
      g.strokeRect(
        floorScreenX - 1,
        floorScreenY - 1,
        floorScreenW + 2,
        floorScreenH + 2
      );
    } else {
      // 2b. Draw subtle outlines around explored sector zones in the Unified Bog Expanse
      for (const zone of exploredZones) {
        const zx = Math.floor(CANVAS_W * 0.5 + (zone.minTx - centerTileX) * tilePixelSize);
        const zy = Math.floor(CANVAS_H * 0.5 + (zone.minTy - centerTileY) * tilePixelSize);
        const zw = (zone.maxTx - zone.minTx + 1) * tilePixelSize;
        const zh = (zone.maxTy - zone.minTy + 1) * tilePixelSize;
        if (zx + zw < 0 || zx > CANVAS_W || zy + zh < 0 || zy > CANVAS_H) continue;

        g.strokeStyle = 'rgba(56, 189, 248, 0.32)';
        g.lineWidth = 1;
        g.strokeRect(zx + 0.5, zy + 0.5, zw - 1, zh - 1);

        if (tilePixelSize >= 3) {
          g.font = 'bold 8px monospace';
          g.textAlign = 'center';
          g.fillStyle = 'rgba(5, 7, 10, 0.85)';
          const labelX = Math.max(44, Math.min(CANVAS_W - 44, zx + zw * 0.5));
          const labelY = Math.max(12, Math.min(CANVAS_H - 6, zy + 10));
          g.fillText(zone.title, labelX + 1, labelY + 1);
          g.fillStyle = '#bae6fd';
          g.fillText(zone.title, labelX, labelY);
        }
      }

      // 2c. When Border Town Orc Invasion is repelled (`border_town_raid_victory`), draw the revealed
      // Safe Northern Bog Route around The Bog to the NW Flooded Cathedral Courtyard breach (`2,2`)
      if (isExpanse && state.flags?.border_town_raid_victory) {
        const safeWaypoints = [
          { tx: 100, ty: 117, label: 'SOUTH GATE [3,0]' },
          { tx: 130, ty: 117, label: 'SOUTH BOG PATH [3,2]' },
          { tx: 130, ty: 90, label: 'FIRST CAMPFIRE [0,0]' },
          { tx: 130, ty: 36, label: 'ROOT HOLLOW [0,-2]' },
          { tx: 95, ty: 36, label: 'SAFE NORTHERN ROUTE [3,-2]' },
          { tx: 95, ty: 56, label: 'NW COURTYARD BREACH [2,2]' },
        ];
        g.save();
        g.strokeStyle = '#34d399';
        g.lineWidth = 2;
        g.setLineDash([4, 3]);
        g.beginPath();
        safeWaypoints.forEach((wp, idx) => {
          const sx = Math.floor(CANVAS_W * 0.5 + (wp.tx - centerTileX) * tilePixelSize);
          const sy = Math.floor(CANVAS_H * 0.5 + (wp.ty - centerTileY) * tilePixelSize);
          if (idx === 0) g.moveTo(sx, sy);
          else g.lineTo(sx, sy);
        });
        g.stroke();
        g.setLineDash([]);
        for (const wp of safeWaypoints) {
          const sx = Math.floor(CANVAS_W * 0.5 + (wp.tx - centerTileX) * tilePixelSize);
          const sy = Math.floor(CANVAS_H * 0.5 + (wp.ty - centerTileY) * tilePixelSize);
          if (sx < -20 || sx > CANVAS_W + 20 || sy < -20 || sy > CANVAS_H + 20) continue;
          g.fillStyle = '#064e3b';
          g.fillRect(sx - 4, sy - 4, 8, 8);
          g.strokeStyle = '#34d399';
          g.lineWidth = 1.5;
          g.strokeRect(sx - 4, sy - 4, 8, 8);
        }
        g.restore();
      }
    }

    // 3. Draw discovered landmark markers on explored tiles
    for (const lm of landmarks) {
      const lx = Math.floor(
        CANVAS_W * 0.5 + (lm.tx + 0.5 - centerTileX) * tilePixelSize
      );
      const ly = Math.floor(
        CANVAS_H * 0.5 + (lm.ty + 0.5 - centerTileY) * tilePixelSize
      );
      if (lx < -8 || lx > CANVAS_W + 8 || ly < -8 || ly > CANVAS_H + 8) continue;

      const isSelected = lm.id === selectedLandmarkId;
      const markerR = Math.max(3, Math.min(6, Math.floor(tilePixelSize * 0.85)));

      if (isSelected) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 1.5;
        g.strokeRect(lx - markerR - 2, ly - markerR - 2, (markerR + 2) * 2, (markerR + 2) * 2);
      }

      g.fillStyle = '#020617';
      g.fillRect(lx - markerR - 1, ly - markerR - 1, (markerR + 1) * 2, (markerR + 1) * 2);
      g.fillStyle = lm.color;
      g.fillRect(lx - markerR, ly - markerR, markerR * 2, markerR * 2);
    }

    // 4. Draw Companion Poe orb if active on the viewed floor
    const activeCellBaseTx = activeCellRect ? activeCellRect.baseTx : 0;
    const activeCellBaseTy = activeCellRect ? activeCellRect.baseTy : 0;
    if (
      (!activeDungeonCell || isViewingPilotFloor) &&
      state.flags?.poe_state === 'companion' &&
      state.poeCompanion
    ) {
      const poeTx = activeCellBaseTx + state.poeCompanion.x / TILE_SIZE;
      const poeTy = activeCellBaseTy + state.poeCompanion.y / TILE_SIZE;
      const px = Math.floor(CANVAS_W * 0.5 + (poeTx - centerTileX) * tilePixelSize);
      const py = Math.floor(CANVAS_H * 0.5 + (poeTy - centerTileY) * tilePixelSize);
      g.fillStyle = '#22d3ee';
      g.beginPath();
      g.arc(px, py, 3, 0, Math.PI * 2);
      g.fill();
    }

    // 4B. Draw live enemies / knight patrols and town citizens on the mini-map
    if (!activeDungeonCell || isViewingPilotFloor) {
      const baseTileOffsetX = activeCellBaseTx;
      const baseTileOffsetY = activeCellBaseTy;
      for (const enemy of state.enemies || []) {
        if (enemy.faction === 'poe') continue;
        const etx = baseTileOffsetX + enemy.x / TILE_SIZE;
        const ety = baseTileOffsetY + enemy.y / TILE_SIZE;
        if (!merged[`${Math.floor(etx)},${Math.floor(ety)}`]) continue;
        const ex = Math.floor(CANVAS_W * 0.5 + (etx - centerTileX) * tilePixelSize);
        const ey = Math.floor(CANVAS_H * 0.5 + (ety - centerTileY) * tilePixelSize);
        if (ex < -6 || ex > CANVAS_W + 6 || ey < -6 || ey > CANVAS_H + 6) continue;
        const isFriendlyNpc = enemy.faction === 'npc';
        const isKnightBoss =
          enemy.type === 'bedivere_knight' ||
          enemy.type === 'percival_knight' ||
          enemy.type === 'tristan_knight' ||
          enemy.type === 'bors_knight' ||
          enemy.type === 'lady_of_the_lake' ||
          enemy.type === 'bog_wurm_queen' ||
          enemy.type === 'bog_wurm_hivelord' ||
          enemy.isFogBoss ||
          enemy.isDungeonGuardian;
        g.fillStyle = '#020617';
        g.beginPath();
        g.arc(ex, ey, isKnightBoss ? 4.2 : 3.2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = isFriendlyNpc
          ? '#34d399'
          : isKnightBoss
            ? '#fb7185'
            : '#ef4444';
        g.beginPath();
        g.arc(ex, ey, isKnightBoss ? 3.2 : 2.2, 0, Math.PI * 2);
        g.fill();
      }
    }

    // 5. Draw Pilot Mech directional chevron at live position (when viewing the pilot's active floor)
    if (!activeDungeonCell || isViewingPilotFloor) {
      const livePilotTileX = activeCellBaseTx + state.x / TILE_SIZE;
      const livePilotTileY = activeCellBaseTy + state.y / TILE_SIZE;
      const pilotScreenX = Math.floor(
        CANVAS_W * 0.5 + (livePilotTileX - centerTileX) * tilePixelSize
      );
      const pilotScreenY = Math.floor(
        CANVAS_H * 0.5 + (livePilotTileY - centerTileY) * tilePixelSize
      );
      const angle = getFacingAngleRad(state.dir || 'S');

      g.save();
      g.translate(pilotScreenX, pilotScreenY);
      g.rotate(angle);

      // Outer tactical beacon ring
      g.strokeStyle = 'rgba(56, 189, 248, 0.75)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(0, 0, 6.5, 0, Math.PI * 2);
      g.stroke();

      // Directional pilot chevron
      g.fillStyle = '#38bdf8';
      g.strokeStyle = '#020617';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(6, 0);
      g.lineTo(-4.5, -4);
      g.lineTo(-2.5, 0);
      g.lineTo(-4.5, 4);
      g.closePath();
      g.fill();
      g.stroke();

      g.fillStyle = '#ffffff';
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
  }, [
    activeDungeonCell,
    activeFloorDef,
    isViewingPilotFloor,
    roomGrid,
    cols,
    rows,
    centerTileX,
    centerTileY,
    tilePixelSize,
    exploredSnapshot,
    selectedLandmarkId,
    state.room,
    state.exploredTiles,
    state.enemies,
    state.x,
    state.y,
    state.dir,
    state.flags?.poe_state,
    state.poeCompanion,
  ]);

  const activeLocationName = formatOrionLoreLabel(
    getActiveChunkLandmarkLabel(state) || worldInfo.roomTitle,
    devMode
  );
  const activeAreaName = formatOrionLoreLabel(worldInfo.areaName, devMode);
  const selectedLandmark =
    exploredSnapshot.landmarks.find((l) => l.id === selectedLandmarkId) || null;

  const panStep = isExpanse ? 12 : 4;
  const activeDungeonProgress = activeDungeonSpec
    ? state.dungeonProgress?.[activeDungeonSpec.dungeonId]
    : undefined;
  const isEscalatingDescent = activeDungeonSpec?.mode === 'descent';
  const activeDepthVal = isEscalatingDescent
    ? Math.max(
        1,
        Number(
          activeDungeonProgress?.currentDepth ||
            state.flags?.[`dng_depth_${activeDungeonSpec?.dungeonId}`] ||
            1
        )
      )
    : 1;
  const maxUnlockedDepthVal = isEscalatingDescent
    ? Math.max(activeDepthVal, Number(activeDungeonProgress?.maxUnlockedDepth || 1))
    : 1;

  return (
    <div className="space-y-2 text-[10px] select-none">
      {/* 1. LOCAL MINI-MAP HEADER & LOCATION STATUS */}
      <div className="p-2 bg-[#0b101d] rounded-xs border border-[#38bdf8]/40 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-black text-[#f8fafc] text-[11px] tracking-wider">
            {activeDungeonSpec
              ? `${isEscalatingDescent ? 'DESCENT' : 'DUNGEON'} FLOOR CARTOGRAPHY — ${activeDungeonSpec.name.toUpperCase()}`
              : borderTownFloorDef
                ? 'CAMELOT BORDER TOWN — MULTI-DISTRICT TACTICAL CARTOGRAPHY'
                : 'LOCAL MINI-MAP — PROGRESSIVE EXPLORATION CARTOGRAPHY'}
          </span>
          <span className="text-[#64748b]">·</span>
          <span className="text-[#38bdf8] font-bold">{activeAreaName}</span>
          <span className="text-[#64748b]">·</span>
          <span className="text-[#86efac] font-bold">{activeLocationName}</span>
        </div>

        <div className="flex items-center gap-2 text-[9px] text-[#94a3b8] tabular-nums">
          {activeDungeonSpec && (
            <>
              <span className="text-[#fde047] font-bold">
                {isEscalatingDescent
                  ? `DESCENT · DEPTH ${activeDepthVal}/${maxUnlockedDepthVal}`
                  : `FIXED-DEPTH DUNGEON (${activeDungeonSpec.floors.length}F)`}
              </span>
              {!isEscalatingDescent && activeDungeonProgress?.completed && (
                <>
                  <span>·</span>
                  <span className="text-[#4ade80] font-bold">CLEARED</span>
                </>
              )}
              <span>·</span>
            </>
          )}
          <span>Charted Tiles: {exploredSnapshot.exploredCount}</span>
          <span>·</span>
          <span>Landmarks: {exploredSnapshot.landmarks.length}</span>
        </div>
      </div>

      {/* 1B. COHERENT DUNGEON FLOOR SWITCHER TABS & LOOPING TASK GATE STATUS BAR */}
      {activeDungeonSpec && activeFloorDef && (
        <div className="p-2 bg-[#090d14] rounded-xs border border-[#38bdf8]/40 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[9px] font-bold text-[#94a3b8] mr-1">
                DUNGEON FLOORS
              </span>
              {activeDungeonSpec.floors.map((fl) => {
                const isViewed = fl.floor === activeFloorDef.floor;
                const isPilotHere = activeDungeonCell?.floor === fl.floor;
                return (
                  <button
                    key={fl.floor}
                    type="button"
                    onClick={() => {
                      soundSystem.playMenuBeep();
                      setViewedDungeonFloor(fl.floor);
                      setPanOffsetTiles({ dx: 0, dy: 0 });
                    }}
                    className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer flex items-center gap-1 ${
                      isViewed
                        ? 'bg-[#38bdf8] text-[#05070a] border-[#7dd3fc]'
                        : 'bg-[#0f172a] text-[#cbd5e1] border-[#334155] hover:border-[#38bdf8]'
                    }`}
                  >
                    <span>B{fl.floor}F</span>
                    <span className="opacity-80">({fl.rooms.length} Rooms)</span>
                    {isPilotHere && (
                      <span
                        className={`text-[9px] font-black ${
                          isViewed ? 'text-[#05070a]' : 'text-[#38bdf8]'
                        }`}
                      >
                        ● PILOT
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="text-[9px] text-[#bae6fd] font-bold">
              {activeFloorDef.title} — Defined Border ({activeFloorDef.gridCols}×
              {activeFloorDef.gridRows} Room Matrix)
            </div>
          </div>

          {activeDungeonSpec.layout === 'looping' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 border-t border-[#1e293b] text-[9px]">
              <div
                className={`p-1 rounded-xs border ${
                  state.flags?.dng_loop_f4_boss_key
                    ? 'bg-[#052e16]/60 border-[#4ade80]/50 text-[#86efac]'
                    : 'bg-[#0f172a] border-[#334155] text-[#94a3b8]'
                }`}
              >
                <span className="font-bold">1. B4F Boss [3]:</span>{' '}
                {state.flags?.dng_loop_f4_boss_key ? 'Key Claimed' : 'Defeat Boss'}
              </div>
              <div
                className={`p-1 rounded-xs border ${
                  state.flags?.dng_loop_f2_room_unlocked
                    ? 'bg-[#052e16]/60 border-[#4ade80]/50 text-[#86efac]'
                    : 'bg-[#0f172a] border-[#334155] text-[#94a3b8]'
                }`}
              >
                <span className="font-bold">2. B2F Room [E]:</span>{' '}
                {state.flags?.dng_loop_f2_room_unlocked
                  ? 'B3F Access Open'
                  : 'Requires B4F Key'}
              </div>
              <div
                className={`p-1 rounded-xs border ${
                  state.flags?.dng_loop_f3_puzzle_solved
                    ? 'bg-[#052e16]/60 border-[#4ade80]/50 text-[#86efac]'
                    : 'bg-[#0f172a] border-[#334155] text-[#94a3b8]'
                }`}
              >
                <span className="font-bold">3. B3F Puzzle [4]:</span>{' '}
                {state.flags?.dng_loop_f3_puzzle_solved
                  ? 'Solved'
                  : 'Requires B2F Lever'}
              </div>
              <div
                className={`p-1 rounded-xs border ${
                  state.flags?.dng_loop_f3_puzzle_solved
                    ? 'bg-[#0c4a6e]/60 border-[#38bdf8]/60 text-[#e0f2fe]'
                    : 'bg-[#0f172a] border-[#334155] text-[#94a3b8]'
                }`}
              >
                <span className="font-bold">4. B4F Final [4]:</span>{' '}
                {state.flags?.dng_loop_f3_puzzle_solved
                  ? 'Path Unbarred'
                  : 'Gated by B3F Puzzle'}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. TWO-COLUMN LOCAL MINI-MAP CANVAS & DISCOVERED LANDMARKS SIDEBAR */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
        {/* LEFT COLUMN (8 cols): INTERACTIVE TILE-ACCURATE MINI-MAP VIEWPORT */}
        <div className="md:col-span-8 p-2 bg-[#090d14] rounded-xs border border-[#1e293b] space-y-1.5">
          {/* Toolbar: Zoom & Pan Controls */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              <span className="text-[9px] text-[#94a3b8] font-bold mr-0.5">ZOOM</span>
              {([1, 2, 4] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => {
                    soundSystem.playMenuBeep();
                    setZoomLevel(z);
                  }}
                  className={`px-2 py-0.5 rounded-xs text-[9px] font-bold border cursor-pointer tabular-nums ${
                    zoomLevel === z
                      ? 'bg-[#38bdf8] text-[#05070a] border-[#7dd3fc]'
                      : 'bg-[#0f172a] text-[#cbd5e1] border-[#334155] hover:border-[#38bdf8]'
                  }`}
                >
                  {z}×
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  soundSystem.playMenuBeep();
                  setPanOffsetTiles((p) => ({ ...p, dy: p.dy - panStep }));
                }}
                className="px-1.5 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#cbd5e1] border border-[#334155] rounded-xs text-[9px] font-bold cursor-pointer"
                title="Pan North"
              >
                ▲ N
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playMenuBeep();
                  setPanOffsetTiles((p) => ({ ...p, dy: p.dy + panStep }));
                }}
                className="px-1.5 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#cbd5e1] border border-[#334155] rounded-xs text-[9px] font-bold cursor-pointer"
                title="Pan South"
              >
                ▼ S
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playMenuBeep();
                  setPanOffsetTiles((p) => ({ ...p, dx: p.dx - panStep }));
                }}
                className="px-1.5 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#cbd5e1] border border-[#334155] rounded-xs text-[9px] font-bold cursor-pointer"
                title="Pan West"
              >
                ◀ W
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playMenuBeep();
                  setPanOffsetTiles((p) => ({ ...p, dx: p.dx + panStep }));
                }}
                className="px-1.5 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#cbd5e1] border border-[#334155] rounded-xs text-[9px] font-bold cursor-pointer"
                title="Pan East"
              >
                ▶ E
              </button>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playSelect();
                  if (activeDungeonCell) {
                    setViewedDungeonFloor(activeDungeonCell.floor);
                  }
                  setPanOffsetTiles({ dx: 0, dy: 0 });
                  setSelectedLandmarkId(null);
                }}
                className="px-2 py-0.5 bg-[#0c4a6e] hover:bg-[#075985] text-[#e0f2fe] border border-[#38bdf8] rounded-xs text-[9px] font-bold cursor-pointer"
              >
                CENTER ON PILOT
              </button>
            </div>
          </div>

          {/* Pixel-Art Local Mini-Map Canvas */}
          <div className="relative w-full bg-[#05070a] border border-[#1e293b] rounded-xs overflow-hidden flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onPointerDown={(e) => {
                dragStateRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  baseDx: panOffsetTiles.dx,
                  baseDy: panOffsetTiles.dy,
                };
              }}
              onPointerMove={(e) => {
                if (!dragStateRef.current.active) return;
                const deltaX = e.clientX - dragStateRef.current.startX;
                const deltaY = e.clientY - dragStateRef.current.startY;
                const scale = Math.max(1, tilePixelSize);
                setPanOffsetTiles({
                  dx: Math.round(dragStateRef.current.baseDx - deltaX / scale),
                  dy: Math.round(dragStateRef.current.baseDy - deltaY / scale),
                });
              }}
              onPointerUp={() => {
                dragStateRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragStateRef.current.active = false;
              }}
              className="w-full h-[210px] sm:h-[240px] object-contain cursor-grab active:cursor-grabbing"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Terrain & Marker Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[9px] text-[#94a3b8]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#38bdf8] border border-white" />
                Pilot
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#f59e0b]" />
                {activeDungeonSpec ? 'Conduit / Hearth' : 'Campfire'}
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#c084fc]" />
                Waygate
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#22d3ee]" />
                Lantern
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#facc15]" />
                Cache / Reliquary
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#f43f5e]" />
                Gate
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#3f2e21]" />
                Peat
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#164e35]" />
                Moss
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#64748b]" />
                Causeway
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-[#0e7490]" />
                Mire Water
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): CHARTED SECTORS & DISCOVERED LANDMARKS */}
        <div className="md:col-span-4 p-2 bg-[#090d14] rounded-xs border border-[#1e293b] space-y-2">
          {/* Selected Landmark Inspector or guidance note */}
          <div className="p-2 bg-[#0f172a] rounded-xs border border-[#334155] space-y-1">
            <div className="text-[9px] font-bold text-[#94a3b8]">
              {selectedLandmark
                ? 'SELECTED LANDMARK'
                : activeFloorDef
                  ? 'FLOOR TOPOLOGY NOTES'
                  : 'CARTOGRAPHY NOTES'}
            </div>
            {selectedLandmark ? (
              <div className="space-y-0.5">
                <div className="text-[10px] font-black text-[#f8fafc]">
                  {selectedLandmark.label}
                </div>
                <div className="text-[9px] text-[#7dd3fc]">
                  Status: {selectedLandmark.statusLabel}
                </div>
              </div>
            ) : activeFloorDef ? (
              <div className="text-[9px] text-[#cbd5e1] leading-snug">
                {activeFloorDef.title} ({activeFloorDef.rooms.length} Rooms). Outer cyan
                perimeter marks the coherent floor border.
              </div>
            ) : (
              <div className="text-[9px] text-[#cbd5e1] leading-snug">
                Terrain and landmarks are drawn automatically as your vision illuminates the fog.
                Rest at a Campfire to open the Planet Map, or attune a Colossal Waygate to open the
                Æther Map.
              </div>
            )}
          </div>

          {/* Charted Sector Landmarks List */}
          <div className="space-y-1">
            <div className="text-[9px] font-bold text-[#fde047] flex items-center justify-between">
              <span>DISCOVERED LANDMARKS</span>
              <span className="text-[#94a3b8] tabular-nums">
                {exploredSnapshot.landmarks.length}
              </span>
            </div>

            {exploredSnapshot.landmarks.length === 0 ? (
              <div className="p-2 bg-[#05070a] rounded-xs border border-[#1e293b] text-[9px] text-[#94a3b8]">
                No interactive landmarks charted on this floor yet. Explore rooms to reveal
                conduits, gates, levers, and caches.
              </div>
            ) : (
              <div className="max-h-[164px] overflow-y-auto space-y-1 pr-0.5">
                {exploredSnapshot.landmarks.map((lm) => {
                  const isSel = lm.id === selectedLandmarkId;
                  return (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => {
                        soundSystem.playSelect();
                        setSelectedLandmarkId(lm.id);
                        setPanOffsetTiles({
                          dx: lm.tx - baseCenterTileX,
                          dy: lm.ty - baseCenterTileY,
                        });
                      }}
                      className={`w-full p-1.5 rounded-xs border text-left cursor-pointer flex items-center justify-between gap-1.5 transition-colors ${
                        isSel
                          ? 'bg-[#0c4a6e] border-[#38bdf8] text-white'
                          : 'bg-[#0b111e] border-[#1e293b] text-[#cbd5e1] hover:border-[#475569]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="inline-block w-2.5 h-2.5 shrink-0 border border-[#020617]"
                          style={{ backgroundColor: lm.color }}
                        />
                        <span className="font-bold text-[9px] truncate">{lm.label}</span>
                      </div>
                      <span className="text-[9px] text-[#94a3b8] shrink-0">
                        {lm.statusLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Charted Sector Zones / Floor Rooms */}
          {exploredSnapshot.exploredZones.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-[#1e293b]">
              <div className="text-[9px] font-bold text-[#7dd3fc] flex items-center justify-between">
                <span>{activeFloorDef ? 'CHARTED FLOOR ROOMS' : 'CHARTED SECTORS'}</span>
                <span className="text-[#94a3b8] tabular-nums">
                  {exploredSnapshot.exploredZones.length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1 max-h-[110px] overflow-y-auto pr-0.5">
                {exploredSnapshot.exploredZones.map((z) => (
                  <button
                    key={z.roomCoord}
                    type="button"
                    onClick={() => {
                      soundSystem.playSelect();
                      setPanOffsetTiles({
                        dx: z.centerTx - baseCenterTileX,
                        dy: z.centerTy - baseCenterTileY,
                      });
                    }}
                    className="p-1 bg-[#0b111e] hover:bg-[#1e293b] border border-[#1e293b] rounded-xs text-left text-[9px] font-bold text-[#bae6fd] truncate cursor-pointer"
                  >
                    {z.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

