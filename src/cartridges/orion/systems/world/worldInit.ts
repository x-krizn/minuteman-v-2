/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  EMBEDDED_BASE_TILE_ATLASES,
  EMBEDDED_CLUSTER_BASE_TILES,
  EMBEDDED_CLUSTER_MODES,
} from '../../database/world';
import { registerBogTilesetAtlases } from '../../database/world/global/biomes/general/tiles/bog_tileset_atlas';
import {
  DOODADS_01_ATLAS_ID,
  DOODADS_01_BASE64,
} from '../../database/world/global/biomes/general/tiles/doodads_atlas';
import { registerPropPackAtlases } from '../../database/world/global/biomes/general/tiles/prop_pack_atlas';
import { registerBase64Atlas } from '../render/spriteAtlasCache';
import { bakeBiomeClusterTileset } from '../render/worldRenderer';

let worldAtlasesInitialized = false;

/**
 * Registers all embedded world tile, bog tileset, prop-pack, and doodad atlases and bakes the `20` `3x3` biome clusters.
 * Safe to call multiple times (idempotent after first boot) and breaks the former TDZ cycle between `database/world/index.ts` and `systems/render/worldRenderer.ts`.
 *
 * Wiring: `src/cartridges/orion/orionCartridge.ts` inside `createOrionCartridge()` / `init()`.
 * Removal: Delete `src/cartridges/orion/systems/world/worldInit.ts`, remove its re-export in `systems/worldSystem.ts`, and remove the `initializeWorldAtlases()` calls in `orionCartridge.ts`.
 */
export function initializeWorldAtlases(): void {
  if (worldAtlasesInitialized) return;
  worldAtlasesInitialized = true;

  for (const spec of EMBEDDED_BASE_TILE_ATLASES) {
    registerBase64Atlas(spec.id, spec.base64, spec.cellWidth, spec.cellHeight);
  }
  bakeBiomeClusterTileset(EMBEDDED_CLUSTER_BASE_TILES, EMBEDDED_CLUSTER_MODES);
  registerBogTilesetAtlases();
  registerPropPackAtlases();
  registerBase64Atlas(DOODADS_01_ATLAS_ID, DOODADS_01_BASE64, 16, 16);
}
