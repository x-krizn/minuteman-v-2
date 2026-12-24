/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { registerBase64Atlas } from '../../../../../../systems/render/spriteAtlasCache';
import {
  Base64SpriteConfig,
  ItemWikiDefinition,
  PickupEntity,
  WeaponDefinition,
} from '../../../../../../types';

/**
 * Embedded `16x16` Base64 PNG payload for Wall Switch state A (inactive/default).
 */
export const WALL_SWITCH_A_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAsUlEQVR4AaSQgRGDIAxFY6dxHEdgDEZgDEZgHLaxvFxzF5Daw3p+iUn+M+Ylf14GOBvniQQARsk5L6l9kPsEoMZSipQF7fsOQCfQwB4jxPLfTp1gLObP74z52fsU4BsZ1cvXiDsAjSS9xl86jsOXrzugWmsVRPxL3QQzU4xRvJjIQzuAL1iMwcvydk4BKSVB1nR3XgAsyevOTE0BIQRdGjtYkQE2ghUjvXiaNp2A4KHkDQAA//+cFlOdAAAABklEQVQDAIS9uCF5qhOvAAAAAElFTkSuQmCC';

/**
 * Embedded `16x16` Base64 PNG payload for Wall Switch state B (toggled/activated).
 */
export const WALL_SWITCH_B_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAsUlEQVR4AaSQgRGDIAwAY6dxHEZgDEZgDEZgHLaxfI56EK0e6vkaQvJGPvLy+gm26nmCIKBRUkpT1A9ybwi0MecseYJ1XRHoBBr8e1iprdMJbNKuU/s9m2d9EDBaD0VXDAIa70Z2zg2+QTDsdItSikCX2sNBQFEIQXr2yhYwYQv1NQjIUNBD7oqD4Kw4xihwtncr4NB6rEQF3ns9JM5gBmQIFoKZRmrpqSwI6luQPEG+AAAA//80y7XOAAAABklEQVQDAIS9uCF5qhOvAAAAAElFTkSuQmCC';

/**
 * Embedded `16x16` Base64 PNG payload for Floor Pressure Plate state A (unpressed).
 */
export const PRESSURE_PLATE_A_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAf0lEQVR4AbyO7QnAIAxEg9M4ouM4ltu0TeAOK/UjFvwRD4y+e0FErj8Tcs6SUtqap1jUQFNKKZ9pl4ODgBijPWvTLgcHAa3B4M9rRYC3GRQCYIDFahIAg9WPeEfAUYPalgZQWsna1gVAM1LLXAA0I6cANPVyCkBTLw2gy91RwA0AAP//OgNw/gAAAAZJREFUAwCT6XWZZD9oWAAAAABJRU5ErkJggg==';

/**
 * Embedded `16x16` Base64 PNG payload for Floor Pressure Plate state B (depressed/active).
 */
export const PRESSURE_PLATE_B_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAf0lEQVR4AbyO7QnAIAxEg9M4juM4qtu0TeAOK/UjFvwRD4y+e0FErj8TUkqSc96ap1jUQFNijJ9pl4ODgFKKPWvTLgcHAa3B4M9rRYC3GRQCYIDFahIAg9WPeEfAUYPalgZQWsna1gVAM1LLXAA0I6cANPVyCkBTLw2gy91RwA0AAP//8JO/mQAAAAZJREFUAwDIcVW5JdkN2QAAAABJRU5ErkJggg==';

/**
 * Embedded `16x16` Base64 PNG payload for Lighted Town Torch.
 */
export const TORCH_LIGHTED_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAv0lEQVR4AaSQvQ3CMBCFn5mCKRCCULAABUxBA0JCrMAcMEcGYACQqCmoEBUSPSnMnRMEQnkvRSw//92772x30LI1AiJgnVdpBGDHkz0iAVY6Yug2Lgnw6iFD4OmABIQlQrqFIEhAPNoHtvmDojcTtcuQvIFbirmGUMDrntvzHQH8rsuT70gByfJYAa60qR8oYL3Y4qPJdFOfbacUsM9PweK43J44nK9p7ft/UYAb+1nXJykJkJlVUAIG41Fl49MbAAD//6dOLhoAAAAGSURBVAMA2qwlsuJ1lNAAAAAASUVORK5CYII=';

/**
 * Embedded `16x16` Base64 PNG payload for Extinguished Town Torch.
 */
export const TORCH_EXTINGUISHED_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAeklEQVR4AexSsQ2AMAwzHIDExoAYmRn4DUZu4Qs2RkYuYOAEHoAEBRWokqVrq1pJWtuDlRSBJxoAMQMjg2UaTtqxG9LT6F8zRBKC4cvci2rQdyPecJJvpxrM65YwdT+Ap+f5D9WAiXWZczFhGphK+TQNmrZAlQlTKRcAAAD//4iNMSUAAAAGSURBVAMAfmYaEjJMgMAAAAAASUVORK5CYII=';

/**
 * Embedded `16x16` Base64 PNG payload for Red Pickup Orb.
 */
export const RED_ORB_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAjklEQVR4AdyQUQ2AMAxECw4wUDk4IBhAFgYIDpAzA0iAu2Ys2bLuh7+R3o42vZdlo/z8Ogc8eJ5SGOXlvQGDsqkmxZjN47+ZB7DgHYLMEJ0wSxSHC+DeimOB6LBqNQEHIidEh1XLBey4+qQqFzSpCvsawQMMXGboE3vI5vBUHoALXC7FeaYWIFv0mg4ALwAAAP//4q+0JAAAAAZJREFUAwA9HiIhSUCTFgAAAABJRU5ErkJggg==';

/**
 * Embedded `16x16` Base64 PNG payload for Blue Pickup Orb.
 */
export const BLUE_ORB_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAmUlEQVR4AdyQMRZAMBBEh9IN3CA1rUbhTo7gTgqNljo3cAMtO/vwXsJqdPJ2stl9M79Iio/n54BNvieWrMKy/oBBOFddOmK6P97aLIAGs6xEUbRgJ0wT0WUC6HOuQZ7XAms4PuoV4H2PZRnA/piWpQnwfsS6TpjnTjtn8d/KAiR0MnSKs0j30q+yADTQHIv7QG+AwGgNPwDsAAAA///LrNYgAAAABklEQVQDAMRcKCE733sfAAAAAElFTkSuQmCC';

/**
 * Embedded `16x16` Base64 PNG payload for Yellow Pickup Orb.
 */
export const YELLOW_ORB_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAkElEQVR4AdyQuw2AMBBDDyQaGjbIEJmJsTJThmADGhoKsI+PlJBLQxcUcznLfkV6+fk1DjjwPLlgpcd6AxZlnt2ru6b+fddhAbTo/Yg5yTWdFvKfCWDQ+wFlBw1ci6oCYtwlxgXai2WaJiAEFjcJYQWAc2H+IwvQMUnII+6Q+pjvsQAMMJyLfqIaIAlaSwOAEwAA//999abzAAAABklEQVQDAMluKCHuWpI8AAAAAElFTkSuQmCC';

/**
 * Embedded `16x16` Base64 PNG payload for Orange Pickup Orb.
 */
export const ORANGE_ORB_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAoUlEQVR4AdyQsQ3CQBRDTVDGoElBzQhQMwUNiIkQNExBDSNQU6RhjAiRe19JpDvdT5Mu0fkcW7aLKzTxm/nAPzxPimDFx3sDitpuqgFdzfzu36iwO3NRXi8bPc+1YHQmJneA8PX4VXPYC0bnMDpwuq1U3h+Cc2U8d+D1rvX5ldpdKmM0hRTewIIgpR7oAPMDD8cbIEA4BX6EsYEo6IkZDLQAAAD//16PzAgAAAAGSURBVAMAD5AoIQImfTwAAAAASUVORK5CYII=';

/**
 * Embedded `16x16` Base64 PNG payload for Green Pickup Orb.
 */
export const GREEN_ORB_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAlElEQVR4AdyQIQ6AMBRDCxcgQWExYFA7FgfiWFMYMFgUCSeA9QdItuzP4EZWut/8PrESP7/MAZd7nlAu8o/2BixiMN2npyb5cxfTAFJcsGE3B+iESSP4qQDuVaYCJkCcQURJwGlPYATEI2VGKmC2K3q0aGwtzpmFUBqg4CJLrzg7Se78OxqAC1wOxdxTCuAtakMGgBsAAP//Yct4OwAAAAZJREFUAwB/+yQhgS62bQAAAABJRU5ErkJggg==';

/**
 * Embedded `16x16` Base64 PNG payload for Purple Pickup Orb.
 */
export const PURPLE_ORB_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAmUlEQVR4AdyQIRKDMBREt5U1NTE11dXV1eiehMNwEjQajUZjMDEYLGT/ADPJsBgcmSzL/7P7RO44eS4OmMLzpAqr+Ko3YBHZ+7tpqdl++TdTACsOcHi4H+iEWSP5SABzL/fBP8tBhziHgN63KKsCdNGHBFRdgyc8Rl+bc96DKMCNYZZWcQ6yffDtKgADDKfiPtIRIAqq4QKAGQAA//9vQyPwAAAABklEQVQDAHJPJiGDJVr+AAAAAElFTkSuQmCC';

/**
 * Embedded `16x16` Base64 PNG payload for Dungeon Floor Ladder.
 */
export const LADDER_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAyUlEQVR4AXyPgRWDIAxEj07jCI7BCIzhCI7BCIzhCG5jCUQTXgJ9/SQm3nn8IL/nuq6nPhK1uH/zjjbQCjLx0O+03hjUFFhx33cTvocx2PcdlTDh1X3VGPDGi08zXksxBjln5AXLK9AypYSUUpggn+bOJOA5xfXgtRRjcBwHVlBKkQODAS3P80QlTNDa1g8GbdIPLz7N+ladxiDGiLiAUiq9vUIpBaWUMEFrW28StClAcT14LcUYbNuGFSLt3WBA92NCrR5dpc4/AAAA//+Vlns4AAAABklEQVQDAGo9tQvAKom/AAAAAElFTkSuQmCC';

/**
 * Embedded `16x16` Base64 PNG payload for Forge Anvil.
 */
export const ANVIL_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAsUlEQVR4AeyRwRHDIAwEcTpwC27BrsnUBLVQArRAC5RA2Ic0KOGXTx5m5gbQHqex/HI/rifAuT+bQZ8Wf3e6miNMpJ+Qc+4xRie679vcpc4uj9k14LquDShKKWmY1Ni99xsPRRpAoZRiYGuNsurzDjABFAiZjZxFtVbTAL8JCCH04zg6YCUYnplpAGB0d/u+z9ycYXjwCtAAhnOep0MYV4IhvF8BFABj0tvoshQMD17RGwAA//9rkm9DAAAABklEQVQDAAdDkiFWd5iIAAAAAElFTkSuQmCC';

/**
 * Embedded `16x16` Base64 PNG payload for Dungeon & Mini-Dungeon Small Lantern.
 */
export const SMALL_LANTERN_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAm0lEQVR4AbRSsQ2EMBA7vmCcb36MLxmCmdiBlukowD4J6VDsNAh05hzn7KTIJx5+rwccuCCBpqt3AxoH2Ahy0LZ6AZymkSCXcAHKpLRwAfI0JdqAqUxXXuSkNmDF9mUkx1KWDYglYgXSdfVc3H82YJgx+ANQydFV2QAO798/WxcugI8nxnGr5tSqQO4CuEdDBbUGvYBmWAmPA04AAAD//9i5eWIAAAAGSURBVAMAA54QIVXxU3UAAAAASUVORK5CYII=';

/**
 * Embedded `16x16` Base64 PNG payload for Reusable Æther Event Portal & Summoning Conduit.
 */
export const AETHER_EVENT_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAA1UlEQVR4AcyQ3RGEIAyEgVYsQWuyJ61JW6AFSuDyZYABObiHe9Fx/dlsNlmc+fN6uUGUa9/3OEs5jHAcRzzP09z3bWYmXw1oXte1DJ6ZdAayta6cmn6adAbLshhWB9u2aQTMAFxxTB9qwNTrunSy996GEFK5e1mYWu/4wRlI7plJaUYL0DtWy6gnswk8EwXaLO8mEnonOS1CfmhCVIFGUKinXs9ADGxuJlI+j9IlHzVf69VA6nojIhsgn5LyGPFSMo2BOJeMREIARjy1xuCZDwEY8dQ+AAAA///X9jtBAAAABklEQVQDANEx1xtJP6ABAAAAAElFTkSuQmCC';

/**
 * Canonical color identifier for the six native `16x16` pickup orb sprites.
 */
export type PickupOrbColor = 'red' | 'blue' | 'yellow' | 'orange' | 'green' | 'purple';

/**
 * Resolved visual payload for rendering a ground item or currency drop as a color-coded orb.
 */
export interface PickupOrbVisual {
  orbColor: PickupOrbColor;
  sprite: Base64SpriteConfig;
  glowColor: string;
  radiant: boolean;
}

const ORB_BASE64_MAP: Record<PickupOrbColor, { base64: string; glowColor: string }> = {
  red: { base64: RED_ORB_BASE64, glowColor: '#f87171' },
  blue: { base64: BLUE_ORB_BASE64, glowColor: '#38bdf8' },
  yellow: { base64: YELLOW_ORB_BASE64, glowColor: '#fde047' },
  orange: { base64: ORANGE_ORB_BASE64, glowColor: '#fb923c' },
  green: { base64: GREEN_ORB_BASE64, glowColor: '#4ade80' },
  purple: { base64: PURPLE_ORB_BASE64, glowColor: '#c084fc' },
};

/**
 * Registers all 16 native `16x16` world-prop pack sprites into the shared sprite atlas cache.
 */
export function registerPropPackAtlases(): void {
  const entries: ReadonlyArray<readonly [string, string]> = [
    ['prop_wall_switch_a', WALL_SWITCH_A_BASE64],
    ['prop_wall_switch_b', WALL_SWITCH_B_BASE64],
    ['prop_pressure_plate_a', PRESSURE_PLATE_A_BASE64],
    ['prop_pressure_plate_b', PRESSURE_PLATE_B_BASE64],
    ['prop_torch_lighted', TORCH_LIGHTED_BASE64],
    ['prop_torch_extinguished', TORCH_EXTINGUISHED_BASE64],
    ['prop_red_orb', RED_ORB_BASE64],
    ['prop_blue_orb', BLUE_ORB_BASE64],
    ['prop_yellow_orb', YELLOW_ORB_BASE64],
    ['prop_orange_orb', ORANGE_ORB_BASE64],
    ['prop_green_orb', GREEN_ORB_BASE64],
    ['prop_purple_orb', PURPLE_ORB_BASE64],
    ['prop_ladder', LADDER_BASE64],
    ['prop_anvil', ANVIL_BASE64],
    ['prop_small_lantern', SMALL_LANTERN_BASE64],
    ['prop_aether_event', AETHER_EVENT_BASE64],
  ];
  for (const [id, b64] of entries) {
    registerBase64Atlas(id, b64, 16, 16);
  }
}

/**
 * Returns `true` when a ground pickup represents an equipment drop (weapon, shield, carrier,
 * forged component, or equipment-category item) that should render with a tier-coded orb sprite.
 * Scrap (`trade_coin`), gemstones, flasks, blueprints, kits, and quest items return `false`.
 */
export function isEquipmentPickup(
  pickup: PickupEntity,
  itemDef?: ItemWikiDefinition,
  weaponDef?: WeaponDefinition
): boolean {
  if (pickup.kind === 'scrap' || pickup.itemId === 'trade_coin') {
    return false;
  }
  if (weaponDef) {
    return true;
  }
  if (itemDef?.category === 'equipment') {
    return true;
  }
  const rawId = (pickup.itemId || '').toLowerCase();
  return (
    rawId.startsWith('comp_') ||
    rawId.startsWith('mod_') ||
    rawId.startsWith('action_mod_') ||
    rawId.startsWith('equip_')
  );
}

/**
 * Deterministically maps an equipment ground drop to one of the six color-coded `16x16`
 * orb sprites according to its equipment tier:
 * - Yellow (Radiant): Legendary relics
 * - Red (Radiant): Blood-attuned / Cursed / Abyss-forged gear
 * - Purple (Radiant): Unique-tier equipment & high-tier artifacts
 * - Blue: Magitech Purist relics, Casters, & Advanced Energy Shields
 * - Orange: Mastercrafted / forged hardware components & action mods
 * - Green: Standard customizable weapons, physical shields, & carriers
 */
export function resolvePickupOrbVisual(
  pickup: PickupEntity,
  itemDef?: ItemWikiDefinition,
  weaponDef?: WeaponDefinition
): PickupOrbVisual {
  const rawId = (pickup.itemId || '').toLowerCase();
  let orbColor: PickupOrbColor = 'green';
  let radiant = false;

  const isBloodOrCursed =
    rawId.includes('balmung') ||
    rawId.includes('flame_blade') ||
    rawId.includes('blood') ||
    rawId.includes('abyss') ||
    rawId.includes('cursed');

  if (weaponDef) {
    if (weaponDef.isLegendary || weaponDef.weaponTier === 'legendary') {
      orbColor = isBloodOrCursed ? 'red' : 'yellow';
      radiant = true;
    } else if (isBloodOrCursed) {
      orbColor = 'red';
      radiant = true;
    } else if (weaponDef.weaponTier === 'unique') {
      orbColor = 'purple';
      radiant = true;
    } else if (
      Boolean(weaponDef.code) ||
      Boolean(weaponDef.puristResonance) ||
      weaponDef.shieldClass === 'advanced_energy' ||
      weaponDef.category === 'Casters' ||
      rawId.includes('magitech') ||
      rawId.includes('aegis')
    ) {
      orbColor = 'blue';
    } else if (rawId.includes('forged') || rawId.includes('master')) {
      orbColor = 'orange';
    } else {
      orbColor = 'green';
    }
  } else if (isBloodOrCursed) {
    orbColor = 'red';
    radiant = true;
  } else if (
    rawId.startsWith('comp_') ||
    rawId.startsWith('mod_') ||
    rawId.startsWith('action_mod_') ||
    rawId.includes('forged')
  ) {
    orbColor = 'orange';
  } else if (itemDef?.category === 'equipment') {
    if ((itemDef.buyPrice || 0) >= 350) {
      orbColor = 'yellow';
      radiant = true;
    } else if ((itemDef.buyPrice || 0) >= 200) {
      orbColor = 'purple';
      radiant = true;
    } else if (rawId.includes('magitech') || rawId.includes('aegis')) {
      orbColor = 'blue';
    } else {
      orbColor = 'green';
    }
  }

  const entry = ORB_BASE64_MAP[orbColor];
  return {
    orbColor,
    glowColor: entry.glowColor,
    radiant,
    sprite: {
      base64: entry.base64,
      cellWidth: 16,
      cellHeight: 16,
      col: 0,
      row: 0,
      renderWidth: 12,
      renderHeight: 12,
      anchor: 'bottom-center',
    },
  };
}
