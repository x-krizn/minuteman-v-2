/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { registerBase64Atlas } from '../../../systems/render/spriteAtlasCache';
import { Base64SpriteConfig } from '../../../types';

/**
 * Canonical Cyclopean Dwarf Vendor & Forge Specialist IDs (`Project Orion v2.1.2 Vendor & Forge Architecture Update`).
 */
export type CyclopeanVendorId =
  | 'cyclopse_vendor_custom'
  | 'cyclopse_vendor_crafting'
  | 'cyclopse_vendor_magitech'
  | 'cyclopse_vendor_legendary';

/**
 * `64×16` (`4`-frame `16×16`) pixel-art sprite strip for Vendor 1:
 * **Cyclopean Custom Outfitter** (`cyclopse_vendor_custom`).
 */
export const cyclopse_vendor_custom =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQCAYAAACm53kpAAAB6UlEQVR4AeSVMU4DMRBFnVwgTUq0JQVlRE1NScUJOBYnoKKkpkYpKShXlGlygjDP4q+89tprg5RESqQfj8f/jSeTRLt0F/4qDmCzWh3QX2cEi86Zzw5AjdvqTIfWDwFj8pitJ+G53O4u9j85AINGDdu+WISLQpmfX06YOjofXm79ZO/PDQDAS4UoonhuDb3E0hync/yKWdkj4hrhRaE33ussGcBT1/lv/7nvXSgAK+LPiHOSJ2SJ8as2cU4lT+lM9UqeqbNkABRSw+vN2t0/3JHyw/BBxZt4WGqAKEd8TpocAA3S+G13465erochkK8VHx6WGtSq5WKf/aLcdr+P07N7GNg54zJn2G137qP/dN+PX+7t9T1ny+ZhYKlBrawxOqDxMBXvw7O5OGbjPXwyAPupLuy/wpmjcT4IG6ZpBRbEJeHBiweWGsTUpDZxSfCmkUX1anh5xKgQNU1J/8kAAMzoaBhRiJV8i2DEElOzhZeXGsQtvLxi4XNKBmCQf4ZTBAGyWp7HYtVTAC+MWGJypiYeTjK2+X6xrDk+GQBNo1+AkIv92vIGj58VEbcIJlQLizdkiclNKRlAyVw6U/GSp3R2Kj4ZgBq5lHU0APuGkv+o5UazsH3ikSE+s72OhtVy1fwABcF/+Zj/AQAA//+ZTrkaAAAABklEQVQDAPOZ9HmJerx5AAAAAElFTkSuQmCC';

/**
 * `64×16` (`4`-frame `16×16`) pixel-art sprite strip for Vendor 2:
 * **Cyclopean Master Crafter** (`cyclopse_vendor_crafting`).
 */
export const cyclopse_vendor_crafting =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQCAYAAACm53kpAAAB5klEQVR4AeSVQUpDMRCGU5eidxEe6MaFB/AC7qWHKu69gAdw4UbhgXdR3Nb5gn/Jy7zkJQq20MLfTDL/N5lOW95JOPJXdQDDMGzRb2cEiw6ZLw5AjdsaTNveDwFjipite+G53O6u9j87AIMmDdu+WoSLUpmfX0569O98ern1U7y/NACAKBWiiOKlNfUSS0uc8vgVs7JHxC3Ci1JvvlfODWC9Xsdvf7PZhFQAViTmiEuSJ2WJ8as2cUk1Ty2nejXPXM4NgEJq+OLyNlzf3HEUhxGDhjfxsNQA0RnxIWl2ADRI42en5+FqeNgNgfNW8eFhqUGtVi732S8qjOOYHy/uYWCXjMUBvL89hc+vj/A63oeX58elOi4PA0sNajlD4YDG01S+T3NLcc7me3g3APupruy/Qi7QOB+EDdO0AivimvDgxQNLDWJqUpu4JnjTxKJ6Lbw8YlSImibXvxsAgBkDDSMKsXLeIxixxNTs4eWlBnEPL69Y+JLcAAyKz3CKIEBWO+ex2PQUwAsjlpgzUxcPJxnbfb9Y1hLvBkDT6Acg5OK49rzB42dFxD2CSdXD4k1ZYs7m5AZQM9dyKl7z1HL74t0A1MixrJMB2Dfk/qN2NpmF7Z1Hhjxne6V2q5018zsoCf7K5/w3AAAA//9UiVBoAAAABklEQVQDAPkVCRCblPj1AAAAAElFTkSuQmCC';

/**
 * `64×16` (`4`-frame `16×16`) pixel-art sprite strip for Vendor 3:
 * **Cyclopean Magitech Artificer** (`cyclopse_vendor_magitech`).
 */
export const cyclopse_vendor_magitech =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQCAYAAACm53kpAAAB80lEQVR4AeSTsUpDQRBFN7ZWdhaiYCGkE4JgaWdj4Vfko/IVFjZ2loIE7AIWgmJhZ2Ud3wlcGWf3ze4zhYEI15mduWeyb5K3k7b8L1zAxenxEv11R7Bok/neBejiJwd7SfmQB4GBhSEnDhHMujyfxwxmkZdUXIAHakP8YHgYW6dmz1GOd13ezmcWM21NeXEBAJKMnJXXovWSSzVOffzKiZwReYvwIuv1Z/WyBUyvJkuas9t5sqLWt0V6kjyWJaev2eR9ijxRT/MiT6mXLYBBuvD54WW6Hk8prZaxShr+iYdlBohq5Juk4gK4IBff3z1KZ+PJzxKot4qHh2UGs1o57+On+/z+6cvVMwxszdi7gIe3u/Tx9ZoeF/N0s5jV5mR9GFhmMCsz9BS4uG35s+3Vcs/6M3y2gO6nOureFXqJi/MgHLp3O90/vYzII+HBiweWGeTMZDZ5JHh/UX2TLbw8YvRZzGS2zorZAmhg5sKIhyFSHyIYseTMHMLLqwcZwssrVrNKMVtAd+klIEMQEJEaPc6R8OCFwUdE1OhRi4QHL4wVNXoRSw8PXsuSU6OHxypbgJoAiLMieavEEFErJx+Mleqt0bLkfVy2gMgc9fQBkSfq/RefLUAX2Zb4awGld8R/ayWPluV7nsXnPdSkqNfiaeG95xsAAP//ZespfwAAAAZJREFUAwDqbv8pnH9JBgAAAABJRU5ErkJggg==';

/**
 * `64×16` (`4`-frame `16×16`) pixel-art sprite strip for Vendor 4:
 * **Cyclopean Relic Forgemaster** (`cyclopse_vendor_legendary`).
 */
export const cyclopse_vendor_legendary =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQCAYAAACm53kpAAAB7ElEQVR4AeSTsUoDQRCGNzZqFStL7QRBEFLp60geK/g6WgUEQbDT0spUanXeF/hlnN2b3TOFgQi/Mzvzf5O9SW4v7fhfuICL2VmH/rojWLTN/OACdPGr2WdSPuZBYGBhyIljBLMpz+cxg1nkJRUX4IHaED8YHsbWqdlzlOPdlLfzmcVMW1NeXACAJCNn5bVoveRSjVMfv3IiZ0TeIrzIev1ZvWwB8/lJR3OxeE1W1Ia2SE+Sx7Lk9DWbfEiRJ+ppXuQp9bIFMEgXnk2n6fz0mNJ6Geuk4Z94WGaAqEa+TSougAty8Y+j/fRwd/uzBOqt4uFhmcGsVs77+OneLw98uXqGga0ZBxewXK3S4ftXury+SU8vb7U5WR8GlhnMygwDBS5uW/5se7Xcs/4Mny2g/6lO+neFXuLiPAiH/t1Oj8vnCXkkPHjxwDKDnJnMJo8E7y+qb7KFl0eMPouZzNZZMVsADcxcGPEwROpjBCOWnJljeHn1IGN4ecVqVilmC+gv3QEyBAERqdHjHAkPXhh8RESNHrVIePDCWFGjF7H08OC1LDk1enissgWoCYA4K5K3SgwRtXLywVip3hotSz7EZQuIzFFPHxB5ot5/8dkCdJFdib8WUHpH/LdW8mhZvudZfN5DTYp6LZ4W3nu+AQAA//+5CcR5AAAABklEQVQDAGxNIOiEhXOuAAAAAElFTkSuQmCC';

registerBase64Atlas('cyclopse_vendor_custom', cyclopse_vendor_custom, 16, 16);
registerBase64Atlas('cyclopse_vendor_crafting', cyclopse_vendor_crafting, 16, 16);
registerBase64Atlas('cyclopse_vendor_magitech', cyclopse_vendor_magitech, 16, 16);
registerBase64Atlas('cyclopse_vendor_legendary', cyclopse_vendor_legendary, 16, 16);

/**
 * Lookup of `64×16` (`4`-frame `16×16`) animated `Base64SpriteConfig` by Cyclopean Vendor ID.
 */
export const CYCLOPEAN_VENDOR_SPRITE_CONFIGS: Record<
  CyclopeanVendorId,
  Base64SpriteConfig
> = {
  cyclopse_vendor_custom: {
    base64: cyclopse_vendor_custom,
    cellWidth: 16,
    cellHeight: 16,
    col: 0,
    row: 0,
    frameCount: 4,
    fps: 1.5,
    renderWidth: 16,
    renderHeight: 16,
    anchor: 'bottom-center',
    outlineColor: '#05070a',
  },
  cyclopse_vendor_crafting: {
    base64: cyclopse_vendor_crafting,
    cellWidth: 16,
    cellHeight: 16,
    col: 0,
    row: 0,
    frameCount: 4,
    fps: 1.5,
    renderWidth: 16,
    renderHeight: 16,
    anchor: 'bottom-center',
    outlineColor: '#05070a',
  },
  cyclopse_vendor_magitech: {
    base64: cyclopse_vendor_magitech,
    cellWidth: 16,
    cellHeight: 16,
    col: 0,
    row: 0,
    frameCount: 4,
    fps: 1.5,
    renderWidth: 16,
    renderHeight: 16,
    anchor: 'bottom-center',
    outlineColor: '#05070a',
  },
  cyclopse_vendor_legendary: {
    base64: cyclopse_vendor_legendary,
    cellWidth: 16,
    cellHeight: 16,
    col: 0,
    row: 0,
    frameCount: 4,
    fps: 1.5,
    renderWidth: 16,
    renderHeight: 16,
    anchor: 'bottom-center',
    outlineColor: '#05070a',
  },
};

/**
 * Type guard verifying if an NPC role ID is one of the 4 Cyclopean Vendors.
 */
export function isCyclopeanVendorRoleId(
  roleId: string | undefined | null
): roleId is CyclopeanVendorId {
  return (
    roleId === 'cyclopse_vendor_custom' ||
    roleId === 'cyclopse_vendor_crafting' ||
    roleId === 'cyclopse_vendor_magitech' ||
    roleId === 'cyclopse_vendor_legendary'
  );
}
