/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getEffectiveRoomCoord, getRoomDimensions, TILE_SIZE } from '../../../../../../constants';
import {
  hasAllFourSovereignSeals,
  hasAllThreeBogKnightRelics,
} from '../../../../../items/quest/belldor';
import { LOCAL_ROOM_REGISTRY } from '../../../../index';
import { parseBogDungeonRoomCoord } from '../../../../overworld/topology';
import { drawBase64Sprite } from '../../../../../../systems/render/spriteAtlasCache';
import { MiniDungeonRuleSpec, OrionState, TileDefinition } from '../../../../../../types';
import { bogTiles_14_11, bogTiles_15_10, bogTiles_15_11, bogTiles_15_12 } from './bog_tileset_atlas';

function resolveMiniSpecForRoom(roomKey: string, effRoom: string): MiniDungeonRuleSpec | undefined {
  const direct =
    LOCAL_ROOM_REGISTRY[roomKey]?.miniDungeonSpec ||
    LOCAL_ROOM_REGISTRY[effRoom]?.miniDungeonSpec;
  if (direct) return direct;
  for (const rm of Object.values(LOCAL_ROOM_REGISTRY)) {
    const spec = rm.miniDungeonSpec;
    if (spec?.roomCoords && (spec.roomCoords.includes(roomKey) || spec.roomCoords.includes(effRoom))) {
      return spec;
    }
  }
  return undefined;
}

function isMiniDungeonGateOpen(
  state: OrionState,
  roomKey: string,
  effRoom: string,
  miniSpec: MiniDungeonRuleSpec
): boolean {
  if (
    miniSpec.miniDungeonId === 'mini_dng_west_cathedral_lady_of_the_lake' &&
    !hasAllThreeBogKnightRelics(state.inventorySlots, state.flags) &&
    !state.enemies.some((e) => e.type === 'lady_of_the_lake')
  ) {
    return true;
  }
  return Boolean(
    state.flags?.[miniSpec.bossClearFlag] ||
      state.unlockedGates?.[roomKey] ||
      state.unlockedGates?.[effRoom]
  );
}

function isBorderTownPrisonGateOpen(state: OrionState): boolean {
  if (state.flags?.orc_raid_active) return false;
  return Boolean(
    state.flags?.first_orc_party_cleared ||
      state.unlockedGates?.['1,0'] ||
      state.unlockedGates?.['4,0'] ||
      state.bypassProgressionGates
  );
}

/**
 * Canonical database definition for `rustedGateTile` (`Bog Exit / Perimeter Gate`, id `'rusted_gate'`, ASCII token `'G'`).
 */
export const rustedGateTile: TileDefinition = {
  id: 'rusted_gate',
  char: 'G',
  name: 'Bog Exit / Perimeter Gate',
  type: 'gate',
  solid: true,
  blocksHeight: 2,
  bakedTopColor: '#38bdf8',
  bakedFrontColor: '#0369a1',
  checkSolid(state, roomKey) {
    if (state.flags?.orc_raid_active) return true;
    const effRoom = getEffectiveRoomCoord(state);
    if (roomKey === '4,0' || effRoom === '4,0') {
      return !isBorderTownPrisonGateOpen(state);
    }
    if (roomKey === '8,0' || effRoom === '8,0') {
      return (
        !hasAllFourSovereignSeals(state.inventorySlots, state.flags) &&
        !state.unlockedGates?.['8,0'] &&
        !state.bypassProgressionGates
      );
    }
    const miniSpec = resolveMiniSpecForRoom(roomKey, effRoom);
    if (miniSpec?.bossGatedExit) {
      return !isMiniDungeonGateOpen(state, roomKey, effRoom, miniSpec);
    }
    const dngInfo = parseBogDungeonRoomCoord(roomKey) || parseBogDungeonRoomCoord(effRoom);
    if (dngInfo) {
      if (dngInfo.requiredGateFlag) {
        return (
          !state.flags?.[dngInfo.requiredGateFlag] &&
          !state.unlockedGates?.[roomKey] &&
          !state.unlockedGates?.[effRoom]
        );
      }
      return !state.unlockedGates?.[roomKey] && !state.unlockedGates?.[effRoom];
    }
    return (
      !state.unlockedGates?.[roomKey] &&
      !state.unlockedGates?.[effRoom] &&
      !state.clearedRooms?.[roomKey] &&
      !state.clearedRooms?.[effRoom] &&
      !state.flags?.bog_exit_revealed
    );
  },
  renderLayer1(g, tx, ty, sx, sy, state) {
    const effRoom = getEffectiveRoomCoord(state);
    const miniSpec = resolveMiniSpecForRoom(state.room, effRoom);
    const dngInfo = parseBogDungeonRoomCoord(state.room) || parseBogDungeonRoomCoord(effRoom);
    const isBorderTownPrisonGate = state.room === '4,0' || effRoom === '4,0';
    const isCitadelGate = state.room === '8,0' || effRoom === '8,0';
    const isOpen =
      !state.flags?.orc_raid_active &&
      (isBorderTownPrisonGate
        ? isBorderTownPrisonGateOpen(state)
        : isCitadelGate
          ? Boolean(
              hasAllFourSovereignSeals(state.inventorySlots, state.flags) ||
                state.unlockedGates['8,0'] ||
                state.bypassProgressionGates
            )
          : miniSpec?.bossGatedExit
            ? isMiniDungeonGateOpen(state, state.room, effRoom, miniSpec)
            : dngInfo
              ? Boolean(
                  (dngInfo.requiredGateFlag && state.flags?.[dngInfo.requiredGateFlag]) ||
                    state.unlockedGates[state.room] ||
                    state.unlockedGates[effRoom]
                )
              : Boolean(
                  state.unlockedGates[state.room] ||
                    state.unlockedGates[effRoom] ||
                    state.clearedRooms[state.room] ||
                    state.clearedRooms[effRoom] ||
                    state.flags?.bog_exit_revealed
                ));

    const activeRoomDef = LOCAL_ROOM_REGISTRY[state.room] || LOCAL_ROOM_REGISTRY[effRoom];
    const { rows } = getRoomDimensions(activeRoomDef?.grid);
    let stairBase64 = bogTiles_15_12; // Default East transition stairs
    if (ty === 0) {
      stairBase64 = bogTiles_14_11; // North stairs
    } else if (ty >= rows - 2) {
      stairBase64 = bogTiles_15_11; // South stairs (including row 28 Prison Portcullis)
    } else if (tx === 0) {
      stairBase64 = bogTiles_15_10; // West stairs
    }

    const drewStairs = drawBase64Sprite(
      g,
      {
        base64: stairBase64,
        cellWidth: TILE_SIZE,
        cellHeight: TILE_SIZE,
        col: 0,
        row: 0,
        renderWidth: TILE_SIZE,
        renderHeight: TILE_SIZE,
        anchor: 'top-left',
      },
      sx,
      sy,
      state.t
    );

    if (!isOpen) {
      g.fillStyle = state.flags?.orc_raid_active
        ? 'rgba(127, 29, 29, 0.55)'
        : 'rgba(15, 23, 42, 0.55)';
      g.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      g.fillStyle = state.flags?.orc_raid_active ? '#f87171' : '#38bdf8';
      for (let bx = 2; bx < TILE_SIZE; bx += 4) {
        g.fillRect(sx + bx, sy + 2, 1, TILE_SIZE - 4);
      }
      return;
    }

    if (drewStairs) return;

    g.fillStyle = '#7dd3fc';
    g.fillRect(sx + 3, sy + 4, 10, 12);
  },
};
