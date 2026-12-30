/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getRoomDimensions, RoomDimensions } from '../constants';
import { OrionState, PickupToastDescriptor } from '../types';

let orionStateRef: OrionState | null = null;
let orionRoomsRef: Record<string, string[]> | null = null;
let onStateChangeListeners: Array<() => void> = [];

/**
 * Binds the active `OrionState` reference into the shared store so React overlays and callbacks can read live state.
 */
export function setOrionStateRef(state: OrionState): void {
  orionStateRef = state;
  notifyOrionStateChange();
}

/**
 * Returns the currently bound `OrionState` reference, or `null` before cartridge initialization.
 */
export function getOrionStateRef(): OrionState | null {
  return orionStateRef;
}

/**
 * Binds the active room ASCII grid dictionary (`Record<string, string[]>`) into the shared store.
 */
export function setOrionRoomsRef(rooms: Record<string, string[]>): void {
  orionRoomsRef = rooms;
}

/**
 * Returns the currently bound room ASCII grid dictionary (`Record<string, string[]>`), or `null`.
 */
export function getOrionRoomsRef(): Record<string, string[]> | null {
  return orionRoomsRef;
}

/**
 * Returns the pixel and tile `RoomDimensions` (`cols`, `rows`, `widthPx`, `heightPx`) for the active room in `state`.
 */
export function getActiveRoomBounds(
  state: OrionState,
  rooms?: Record<string, string[]> | null
): RoomDimensions {
  const mapRef = rooms || orionRoomsRef;
  return getRoomDimensions(mapRef?.[state.room]);
}

/**
 * Subscribes `listener` to state change notifications for React HUD/Satchel re-renders and returns an unsubscribe cleanup callback.
 */
export function subscribeOrionStateChange(listener: () => void): () => void {
  onStateChangeListeners.push(listener);
  return () => {
    onStateChangeListeners = onStateChangeListeners.filter((l) => l !== listener);
  };
}

/**
 * Broadcasts a state change event to all registered React HUD and Satchel subscribers.
 */
export function notifyOrionStateChange(): void {
  for (const listener of onStateChangeListeners) {
    listener();
  }
}

/**
 * Merges duplicate `itemId` entries and strips zero-count stacks from an inventory slot array.
 */
export function consolidateInventorySlots(
  slots: Array<{ itemId: string; count: number }>
): Array<{ itemId: string; count: number }> {
  const map = new Map<string, number>();
  for (const slot of slots) {
    map.set(slot.itemId, (map.get(slot.itemId) || 0) + slot.count);
  }
  return Array.from(map.entries()).map(([itemId, count]) => ({ itemId, count }));
}

/**
 * Canonical Nine-Gemstone display names and accent hex colors for transparent HUD pickup toasts.
 */
const GEMSTONE_TOAST_META: Record<string, { name: string; color: string }> = {
  moonstone: { name: 'Moonstone', color: '#f8fafc' },
  spinel: { name: 'Spinel', color: '#fca5a5' },
  carnelian: { name: 'Carnelian', color: '#fdba74' },
  titanite: { name: 'Titanite', color: '#fde047' },
  demantoid: { name: 'Demantoid', color: '#86efac' },
  kyanite: { name: 'Kyanite', color: '#7dd3fc' },
  charoite: { name: 'Charoite', color: '#d8b4fe' },
  rubellite: { name: 'Rubellite', color: '#f9a8d4' },
  hematite: { name: 'Hematite', color: '#cbd5e1' },
};

let pickupToastSeq = 0;

/**
 * Formats a snake_case item identifier into a clean uppercase title when no explicit display name is supplied.
 */
function formatItemToastLabel(itemId: string): string {
  return itemId
    .replace(/^bp_armor_/, 'Armor Blueprint: ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Executes a `PickupToastDescriptor` returned by a `database/` helper via `enqueuePickupToast`. Mutates `state: OrionState`.
 */
export function dispatchPickupToast(
  state: OrionState,
  toast: PickupToastDescriptor
): void {
  enqueuePickupToast(
    state,
    toast.kind,
    toast.itemKey,
    toast.displayName,
    toast.count,
    toast.accentColor
  );
}

/**
 * Enqueues a transparent HUD pickup notification strictly for first-time item discoveries (`'new_item'`)
 * or gemstone pickups (`'gem'`). Skips silently while on the title menu. Mutates `state: OrionState`.
 */
export function enqueuePickupToast(
  state: OrionState,
  kind: 'new_item' | 'gem',
  itemKey: string,
  displayName: string,
  count: number = 1,
  accentColor?: string
): void {
  if (state.atTitleMenu) return;
  if (!state.pickupToasts) {
    state.pickupToasts = [];
  }

  const normalizedKey = `${kind}:${itemKey}`;
  const duration = kind === 'new_item' ? 3.2 : 2.5;
  const resolvedColor =
    accentColor || (kind === 'new_item' ? '#fde047' : '#7dd3fc');

  // Combine rapid identical gemstone pickups cleanly into one stacked readout
  if (kind === 'gem') {
    const existing = state.pickupToasts.find((t) => t.itemKey === normalizedKey);
    if (existing) {
      existing.count += Math.max(1, count);
      existing.label = `+${existing.count} ${displayName.toUpperCase()}`;
      existing.timer = duration;
      existing.duration = duration;
      notifyOrionStateChange();
      return;
    }
  } else {
    const existing = state.pickupToasts.find((t) => t.itemKey === normalizedKey);
    if (existing) {
      existing.timer = duration;
      return;
    }
  }

  pickupToastSeq += 1;
  const label =
    kind === 'gem'
      ? `+${Math.max(1, count)} ${displayName.toUpperCase()}`
      : `NEW ITEM: ${displayName.toUpperCase()}`;

  state.pickupToasts.push({
    id: `pt_${pickupToastSeq}`,
    kind,
    itemKey: normalizedKey,
    label,
    count: Math.max(1, count),
    accentColor: resolvedColor,
    timer: duration,
    duration,
  });

  // Cap stack to the 3 most recent notifications so the HUD stays clean and unobstructed
  if (state.pickupToasts.length > 3) {
    state.pickupToasts.splice(0, state.pickupToasts.length - 3);
  }
  notifyOrionStateChange();
}

let combatFeedSeq = 0;
let systemToastSeq = 0;

/**
 * Enqueues a transient combat callout notification that scrolls upward and fades directly above the bottom-right Skills 1–5 display.
 */
export function enqueueCombatFeed(
  state: OrionState,
  label: string | undefined,
  accentColor: string = '#fde047',
  duration: number = 2.0
): void {
  if (state.atTitleMenu) return;
  const trimmed = (label || '').trim();
  if (!trimmed) return;
  if (!state.combatFeed) {
    state.combatFeed = [];
  }
  combatFeedSeq += 1;
  state.combatFeed.push({
    id: `cf_${combatFeedSeq}`,
    label: trimmed,
    accentColor: accentColor || '#fde047',
    timer: Math.max(0.5, duration),
    duration: Math.max(0.5, duration),
    kind: 'combat',
  });
  if (state.combatFeed.length > 5) {
    state.combatFeed.splice(0, state.combatFeed.length - 5);
  }
  notifyOrionStateChange();
}

/**
 * Enqueues a transient general/system toast notification that scrolls upward and fades directly above the bottom-left stats display.
 */
export function enqueueSystemToastFeed(
  state: OrionState,
  label: string | undefined,
  accentColor: string = '#e2e8f0',
  duration: number = 2.8
): void {
  if (state.atTitleMenu) return;
  const trimmed = (label || '').trim();
  if (!trimmed) return;
  if (!state.systemToasts) {
    state.systemToasts = [];
  }
  // Avoid stacking duplicate back-to-back identical lines
  const last = state.systemToasts[state.systemToasts.length - 1];
  if (last && last.label === trimmed && last.timer > last.duration * 0.5) {
    last.timer = Math.max(last.timer, duration);
    notifyOrionStateChange();
    return;
  }
  systemToastSeq += 1;
  state.systemToasts.push({
    id: `st_${systemToastSeq}`,
    label: trimmed,
    accentColor: accentColor || '#e2e8f0',
    timer: Math.max(0.8, duration),
    duration: Math.max(0.8, duration),
    kind: 'toast',
  });
  if (state.systemToasts.length > 4) {
    state.systemToasts.splice(0, state.systemToasts.length - 4);
  }
  notifyOrionStateChange();
}

/**
 * Advances transparent HUD pickup toast, system toast, and combat feed timers by `dt` seconds
 * and automatically mirrors newly written `state.toastText` messages into `state.systemToasts`.
 */
export function tickPickupToasts(state: OrionState, dt: number): void {
  let dirty = false;

  // Automatically mirror direct `state.toastText` assignments into the upward-scrolling bottom-left toast feed
  if (state.toastText && state.toastTimer > 0) {
    if (state.toastText !== state.lastObservedToastText) {
      state.lastObservedToastText = state.toastText;
      enqueueSystemToastFeed(
        state,
        state.toastText,
        '#fde68a',
        Math.max(2.0, Math.min(4.0, state.toastTimer))
      );
      dirty = true;
    }
  } else if (state.lastObservedToastText) {
    state.lastObservedToastText = null;
  }

  if (state.pickupToasts && state.pickupToasts.length > 0) {
    for (let i = state.pickupToasts.length - 1; i >= 0; i--) {
      state.pickupToasts[i].timer = Math.max(0, state.pickupToasts[i].timer - dt);
      if (state.pickupToasts[i].timer <= 0) {
        state.pickupToasts.splice(i, 1);
        dirty = true;
      }
    }
  }

  if (state.systemToasts && state.systemToasts.length > 0) {
    for (let i = state.systemToasts.length - 1; i >= 0; i--) {
      state.systemToasts[i].timer = Math.max(0, state.systemToasts[i].timer - dt);
      if (state.systemToasts[i].timer <= 0) {
        state.systemToasts.splice(i, 1);
        dirty = true;
      }
    }
  }

  if (state.combatFeed && state.combatFeed.length > 0) {
    for (let i = state.combatFeed.length - 1; i >= 0; i--) {
      state.combatFeed[i].timer = Math.max(0, state.combatFeed[i].timer - dt);
      if (state.combatFeed[i].timer <= 0) {
        state.combatFeed.splice(i, 1);
        dirty = true;
      }
    }
  }

  if (dirty) {
    notifyOrionStateChange();
  }
}

/**
 * Adds `count` units of `itemId` to `state.inventorySlots`, records Codex discovery, and emits a transparent HUD toast
 * for every gemstone pickup and every first-time item discovery. Mutates `state: OrionState`.
 */
export function addOrionInventoryItem(
  state: OrionState,
  itemId: string,
  count: number = 1,
  displayName?: string
): void {
  if (!itemId || count <= 0) return;
  const existing = state.inventorySlots.find((s) => s.itemId === itemId);
  const hadInInventory = Boolean(existing && existing.count > 0);
  if (existing) {
    existing.count += count;
  } else {
    state.inventorySlots.push({ itemId, count });
  }

  state.discoveredCodex = state.discoveredCodex || {};
  state.discoveredCodex.items = state.discoveredCodex.items || {};
  const wasAlreadyDiscovered =
    Boolean(state.discoveredCodex.items[itemId]) || hadInInventory;
  state.discoveredCodex.items[itemId] = true;

  const gemMeta = GEMSTONE_TOAST_META[itemId];
  if (gemMeta) {
    enqueuePickupToast(
      state,
      'gem',
      itemId,
      displayName || gemMeta.name,
      count,
      gemMeta.color
    );
  } else if (!wasAlreadyDiscovered && itemId !== 'trade_coin') {
    enqueuePickupToast(
      state,
      'new_item',
      itemId,
      displayName || formatItemToastLabel(itemId),
      count,
      '#fde047'
    );
  } else {
    notifyOrionStateChange();
  }
}
