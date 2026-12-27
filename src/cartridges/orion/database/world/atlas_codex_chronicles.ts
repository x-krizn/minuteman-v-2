/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OrionState } from '../../types';
import { countRecoveredBogKnightRelics } from '../items/quest/belldor/atlas_relics_and_seals';

/**
 * Input descriptor for resolving evolving diegetic field notes on a Codex Chronicle entry.
 */
export interface ChronicleFieldNoteContext {
  id: string;
  kind: 'Frame Chassis' | 'Region' | 'Zone' | 'Landmark';
  coord?: string;
  safetyTier?: string;
}

/**
 * Resolved diegetic progression notes for a Codex Chronicle entry, combining recorded deeds
 * with atmospheric observations, local rumors, and environmental clues.
 */
export interface ChronicleFieldNoteResolution {
  /** Concise unboxed 2–4 word status phrase displayed in the single-line Chronicle list row */
  statusNote: string;
  /** First-hand diegetic recollections of what the pilot has witnessed or accomplished */
  recordedDeeds: string[];
  /** Indirect atmospheric observations, rumors, and environmental signs that guide intuition without checklists */
  atmosphericClues: string[];
}

function hasItemInSatchel(state: OrionState, itemId: string): boolean {
  if (state.discoveredCodex?.items?.[itemId]) return true;
  return (state.inventorySlots || []).some((s) => s.itemId === itemId && s.count > 0);
}

function isRoomVisitedOrExplored(state: OrionState, coord: string): boolean {
  if (state.room === coord || state.clearedRooms?.[coord]) return true;
  const map = state.exploredTiles?.[coord];
  return Boolean(map && Object.keys(map).length > 0);
}

/**
 * Synthesizes evolving, in-universe Field Observations & Rumors for any discovered Codex Chronicle
 * entry based on the pilot's live progression state (`flags`, `clearedRooms`, `unlockedGates`, `inventorySlots`).
 */
export function resolveChronicleFieldNotes(
  state: OrionState,
  ctx: ChronicleFieldNoteContext
): ChronicleFieldNoteResolution {
  const flags = state.flags || {};
  const relicCount = countRecoveredBogKnightRelics(state.inventorySlots, state.flags);
  const hasBedivereKey =
    Boolean(flags.bedivere_looted) ||
    Boolean(flags.has_border_town_gate_key) ||
    hasItemInSatchel(state, 'border_town_gate_key') ||
    hasItemInSatchel(state, 'rusted_gate_key') ||
    hasItemInSatchel(state, 'bedivere_ring');
  const gateUnlocked = Boolean(
    state.unlockedGates?.['3,0'] ||
      flags.bog_exit_revealed ||
      flags.border_town_gate_unlocked
  );
  const campfireLit = Boolean(flags.first_campfire_lit);
  const orcPartyCleared =
    Boolean(flags.first_orc_party_cleared) ||
    Boolean(state.unlockedGates?.['1,0']) ||
    Boolean(state.clearedRooms?.['1,0']);
  const percivalDefeated =
    Boolean(
      flags.percival_defeated ||
        flags.bog_relic_boss_1 ||
        flags.mini_dng_percival_cleared ||
        flags['relic_claimed:bedivere_relic_chalice']
    ) || hasItemInSatchel(state, 'bedivere_relic_chalice');
  const tristanDefeated =
    Boolean(
      flags.tristan_defeated ||
        flags.bog_relic_boss_2 ||
        flags.mini_dng_tristan_cleared ||
        flags['relic_claimed:bedivere_relic_spur']
    ) || hasItemInSatchel(state, 'bedivere_relic_spur');
  const borsDefeated =
    Boolean(
      flags.bors_defeated ||
        flags.bog_relic_boss_3 ||
        flags.mini_dng_bors_cleared ||
        flags['relic_claimed:bedivere_relic_dew']
    ) || hasItemInSatchel(state, 'bedivere_relic_dew');
  const ladyAwakened =
    Boolean(flags.lady_relic_check_passed) ||
    Boolean(flags.lady_defeated) ||
    Boolean(flags.lady_spared);
  const raidVictory = Boolean(flags.border_town_raid_victory);
  const raidFailed = Boolean(flags.border_town_raid_failed);

  // ─── 1. FRAME CHASSIS ────────────────────────────────────────────────────────
  if (ctx.kind === 'Frame Chassis') {
    const deeds: string[] = [
      'Chassis diagnostics confirm all three defensive layers—outer energy wards, sacrificial armor plating, and internal frame struts—remain synchronized with your neural rig.',
    ];
    const clues: string[] = [];

    if ((state.armor?.durability ?? 100) < (state.armor?.maxDurability ?? 100)) {
      deeds.push(
        'Pitted acid scoring along the lower greaves marks where corrosive bog water has gnawed at your sacrificial plating.'
      );
    }
    if (relicCount > 0) {
      deeds.push(
        `${relicCount === 3 ? 'All three' : relicCount === 2 ? 'Two' : 'One'} of the fallen Bog Knights' seals now resonate softly against the reactor housing whenever you face the drowned cathedral.`
      );
    }
    if (ladyAwakened) {
      deeds.push(
        'Since descending into the cathedral sanctum beneath the lake, a cool silver cadence steadies the reactor core even under heavy thermal load.'
      );
    }

    clues.push(
      'Wading through dark, stagnant mire eats away at outer armor durability long before the inner frame feels the bite; dry stone causeways and vials of pure Grail Water keep the acid from reaching bare ribs.'
    );
    if (relicCount < 3) {
      clues.push(
        'Faint harmonic pings occasionally echo through the chassis receivers from deeper pockets of the swamp, as if old knightly transponders are still broadcasting beneath the peat.'
      );
    }

    return {
      statusNote: ladyAwakened
        ? 'Sanctum Attuned'
        : relicCount > 0
          ? `${relicCount} Knight Seal${relicCount > 1 ? 's' : ''} Resonating`
          : 'Field Operational',
      recordedDeeds: deeds,
      atmosphericClues: clues,
    };
  }

  // ─── 2. REGIONS ──────────────────────────────────────────────────────────────
  if (ctx.kind === 'Region') {
    if (ctx.id.includes('region_belldor_outskirts')) {
      const deeds: string[] = [
        'You stepped onto the weathered flagstones at the edge of the Belldor mire, where dry stone meets a rising tide of corrosive water.',
      ];
      const clues: string[] = [];

      if (campfireLit) {
        deeds.push(
          'A solitary hearth along the eastern causeway now burns again by your hand, casting a warm anchor through the mist.'
        );
      }
      if (hasBedivereKey) {
        deeds.push(
          'In a quiet camp north of the raider barricade, you found Sir Bedivere resting forever beside a rust-bitten gate key and a register of three missing knights.'
        );
      }
      if (relicCount > 0) {
        deeds.push(
          `You have laid ${relicCount} of the mire's fallen knights to rest and gathered their tarnished seals from the drowned hollows.`
        );
      }
      if (gateUnlocked) {
        deeds.push(
          'The heavy iron bars of the southern road have been unlatched, opening the way between the swamp and the timber palisades of Border Town.'
        );
      }

      if (!campfireLit) {
        clues.push(
          'A dry flagstone causeway runs east from the starting pad, sparing boots from the acid mire, while the faint smell of cold woodsmoke drifts from a clearing not far down that path.'
        );
      } else if (!hasBedivereKey) {
        clues.push(
          'Beyond the first hearth, guttural voices gather along the eastern stones where a side trail climbs north toward an old knightly bivouac.'
        );
      } else if (!gateUnlocked) {
        clues.push(
          'The heavy iron key taken from Bedivere’s camp bears the stamped crest of the southern road’s portcullis.'
        );
      }
      if (!ladyAwakened) {
        clues.push(
          'North of the starting stones, thebroken spires of a flooded cathedral rise above the acid water; locals whisper that its western sub-vault only answers those who carry the tokens of three knights lost to the bog.'
        );
      }

      return {
        statusNote: ladyAwakened
          ? 'Sanctum Unsealed'
          : gateUnlocked
            ? 'Southern Road Open'
            : hasBedivereKey
              ? 'Iron Key Recovered'
              : campfireLit
                ? 'Hearth Kindled'
                : 'Mire Outskirts',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    // Camelot Kingdom or other regions
    const deeds: string[] = [
      'You crossed beyond the mire’s southern gate into the timber-and-stone marches of the Kingdom of Camelot.',
    ];
    const clues: string[] = [];
    if (raidVictory) {
      deeds.push(
        'When the war-horns sounded at the South Gate, you stood with the garrison and broke the Orc vanguard before their torches could reach the market.'
      );
      clues.push(
        'Grateful sentries along the palisade speak of a high, dry watch-bridge winding around the northern rim of the bog—a safe road leading straight to the northwestern breach of the flooded cathedral.'
      );
    } else if (raidFailed) {
      deeds.push(
        'The raiding party forced the South Gate while the defense faltered, leaving scorched timber and wary eyes along the market lane.'
      );
      clues.push(
        'Even among the damaged stalls, veteran guards mutter that the raiders’ boldest warlords answer to a fortified keep across the eastern bridge.'
      );
    } else {
      clues.push(
        'Watchmen on the timber wall keep squinting back into the bog’s tree line, convinced a raiding party is massing just out of sight.'
      );
    }

    return {
      statusNote: raidVictory
        ? 'Border Defended'
        : raidFailed
          ? 'Ashes at the Gate'
          : 'Frontier Marches',
      recordedDeeds: deeds,
      atmosphericClues: clues,
    };
  }

  // ─── 3. ZONES (AREAS) ────────────────────────────────────────────────────────
  if (ctx.kind === 'Zone') {
    if (ctx.id.includes('m00_the_bog')) {
      const deeds: string[] = [
        'Your boots have traced the sunken causeways of The Bog, where ancient masonry slowly surrenders to acidic peat and drifting Æther fog.',
      ];
      const clues: string[] = [];

      if (campfireLit) {
        deeds.push('The First Campfire east of the clearing burns steadily as a refuge against the damp.');
      }
      if (flags.poe_state === 'helped' || flags.poe_state === 'companion') {
        deeds.push(
          'You answered the lingering Poe spirit at its root-bound shrine; its pale lantern light now parts the thickest mire.'
        );
      }
      if (orcPartyCleared) {
        deeds.push(
          'The Orc lookouts blocking the eastern stones have been scattered, leaving the northern trail toward the ridge camp unguarded.'
        );
      }
      if (hasBedivereKey) {
        deeds.push(
          'At Sir Bedivere’s cold camp, you recovered both the rusted Border Town Gate key and a water-stained roll naming three fellow knights who never returned from the swamp.'
        );
      }
      if (percivalDefeated || tristanDefeated || borsDefeated) {
        const names: string[] = [];
        if (percivalDefeated) names.push('Sir Percival in the southwest timber');
        if (tristanDefeated) names.push('Sir Tristan in the northeast ruins');
        if (borsDefeated) names.push('Sir Bors in the eastern basin');
        deeds.push(
          `You have bested ${names.join(', ')}, claiming ${relicCount} of the three Bog Knight Relics.`
        );
      }
      if (ladyAwakened) {
        deeds.push(
          'With all three knightly seals brought before the flooded sub-vault, the Lady of the Lake granted you audience in her hidden sanctum.'
        );
      }

      if (!campfireLit) {
        clues.push(
          'The dark water pooling north and west of the starting stones corrodes armor on contact, whereas the eastern flagstones remain dry and firm.'
        );
      }
      if (!hasBedivereKey) {
        clues.push(
          'The iron portcullis at the end of the southern road is locked fast from the outside; whoever carried its key likely marched east past the campfire before meeting trouble.'
        );
      } else if (!gateUnlocked) {
        clues.push(
          'The heavy iron key in your satchel matches the weathered lock on the southern gate at the bottom of the cobbled road.'
        );
      }
      if (relicCount < 3) {
        const missingHints: string[] = [];
        if (!percivalDefeated) {
          missingHints.push('the downed giant-timber hollows to the southwest');
        }
        if (!tristanDefeated) {
          missingHints.push('the sunken ruin arches to the northeast');
        }
        if (!borsDefeated) {
          missingHints.push('the deep mire basin to the east');
        }
        clues.push(
          `Bedivere’s register speaks of three knights who kept vigil in the bog; faint metallic echoes still linger toward ${missingHints.join(' and ')}.`
        );
      } else if (!ladyAwakened) {
        clues.push(
          'Three knightly seals now rest in your satchel, matching the three empty depressions beside the western door of the flooded cathedral courtyard.'
        );
      }

      return {
        statusNote: ladyAwakened
          ? 'Lady’s Sanctum Reached'
          : `${relicCount}/3 Knight Seals`,
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    if (ctx.id.includes('m01_camelot_border_town')) {
      const deeds: string[] = [
        'You reached the timber palisades of Camelot Border Town, perched stubbornly at the edge of the drowned outskirts.',
      ];
      const clues: string[] = [];

      if (raidVictory) {
        deeds.push(
          'You held the South Gate alongside the town watch and turned back the Orc raiding party before the palisade could fall.'
        );
        clues.push(
          'In thanks, the gate captain marked out a dry northern watch-route that skirts the bog’s upper edge and drops directly into the northwestern breach of the flooded cathedral courtyard.'
        );
      } else if (raidFailed) {
        deeds.push(
          'The raiders broke past the outer barricade during the assault, leaving the town’s defenders nursing wounds behind shuttered doors.'
        );
      } else {
        clues.push(
          'Smoke and war-drums gather just outside the South Gate; lingering near the threshold may draw the raiders’ vanguard into an open assault.'
        );
      }
      clues.push(
        'Beyond the tavern and training yard to the east, a stone causeway leads toward Spoke Knight Keep, where old banners still hang above a multi-floor garrison.'
      );

      return {
        statusNote: raidVictory
          ? 'Siege Repelled'
          : raidFailed
            ? 'Palisade Breached'
            : 'Garrison Alert',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }
  }

  // ─── 4. LANDMARKS (ROOMS) ────────────────────────────────────────────────────
  const coord = ctx.coord || ctx.id.replace(/^room:/, '');

  switch (coord) {
    case '-3,0': {
      const deeds = [
        'You first stood upon this dry dirt shoreline clearing where your drop-pod cut through the drowned canopy.',
      ];
      const clues = [
        'To the north, corrosive water laps around ruined pillars leading toward Supply Camp and the Upper Corridor; west opens toward the flooded cathedral courtyard.',
        campfireLit
          ? 'The dry trail east leads straight through Bedivere Clearing to your kindled Campsite hearth, while the walled stone gate south opens toward Bog Overlook, the Ravine, and Border Town.'
          : 'Dry ground stretches east into Bedivere Clearing and a sheltered Campsite beyond, while a stone-walled gate south opens toward Bog Overlook and Border Town.',
      ];
      return {
        statusNote: 'Shoreline Dropsite',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '0,0': {
      const vaultOpened = Boolean(flags.bedivere_campsite_vault_opened);
      const deeds = campfireLit
        ? [
            'You struck sparks into the cold stone ring of the enclosed Campsite, waking a steady hearth and unsealing the iron reliquary to the south.',
            ...(vaultOpened
              ? [
                  'Inside the unsealed Campsite reliquary you recovered the Rusted Gate Key, Bedivere’s List, and Bedivere’s Note.',
                ]
              : []),
          ]
        : [
            'You entered the enclosed Campsite sanctuary east of Bedivere Clearing; its hearth-bowl lies cold and its southern reliquary remains warded shut.',
          ];
      const clues = [
        vaultOpened
          ? 'With the reliquary opened, the weathered remains of Sir Bedivere lie revealed in the southwest corner of the glade.'
          : campfireLit
            ? 'The iron-bound reliquary south of the warm hearth has clicked free of its Æther ward.'
            : 'Kindling the central hearth stones may release the dormant ward sealing the southern reliquary.',
        'Tall pines and cliff rock seal the Campsite on three sides; only the western shelf leads back out through Bedivere Clearing.',
      ];
      return {
        statusNote: vaultOpened
          ? 'Reliquary Unsealed'
          : campfireLit
            ? 'Embers Kindled'
            : 'Cold Hearth',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '1,0': {
      const deeds = orcPartyCleared
        ? [
            'You fought past East Ravine, Mire Clearing, and the ravine gatehouse to break the Orc War Chief’s hold over this pit and unbar the southern marsh trail.',
          ]
        : [
            'Beyond East Ravine and Mire Clearing, the Orc War Chief’s war-band holds this fortified war-pit at the end of the ravine gauntlet.',
          ];
      const clues = [
        orcPartyCleared
          ? 'With the war-band broken, the southern exit opens onto the Corrosive Marsh Trail and the seal on Albion Prison south of Border Town has lifted.'
          : 'Breaking the War Chief’s garrison here unbars the southern marsh exit and lifts the iron seal on Albion Prison south of Border Town.',
      ];
      return {
        statusNote: orcPartyCleared ? 'War-Pit Cleared' : 'Orc War-Pit',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '1,-1': {
      const bedivereBeaten = Boolean(flags.bedivere_overworld_defeated || flags.bedivere_defeated);
      const deeds = bedivereBeaten
        ? [
            'You investigated the Æther event in Bedivere Clearing, vanquished Sir Bedivere, and kindled a permanent Wayfarer Lantern on the basin floor.',
          ]
        : [
            'You crossed the terraced clearing bridging the Dropsite and the enclosed Campsite, where a pulsing Æther anomaly hums down in the stone basin.',
          ];
      const clues = [
        bedivereBeaten
          ? 'The restored Æther conduit in the basin now opens direct entry into the repeatable Bedivere Instance across all four difficulty tiers.'
          : 'An upper terrace shelf skirts north along the clearing straight east into the Campsite; investigating the basin’s Æther event wakes a formidable guardian.',
        'False pines along the northern terrace mask a concealed path that only clears completely under a Poe spirit’s light.',
      ];
      return {
        statusNote: bedivereBeaten ? 'Conduit Attuned' : 'Æther Anomaly',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case 'bog_upper_junction': {
      return {
        statusNote: 'North Bog Crossroads',
        recordedDeeds: [
          'You reached the Upper Corridor East Junction linking the northern bog trails to the Reliquary and Lantern Crossing.',
        ],
        atmosphericClues: [
          'West returns along the Upper Corridor toward Supply Camp and Sir Bors’s Keep; north climbs into Reed Hollow, and south descends to the Overgrown Ruin Approach.',
        ],
      };
    }

    case 'bedivere_instance': {
      const instCompleted = Boolean(state.dungeonProgress?.['bedivere_instance']?.completed);
      return {
        statusNote: instCompleted ? 'Echo Vanquished' : 'Repeatable Boss Arena',
        recordedDeeds: instCompleted
          ? [
              'You defeated Sir Bedivere’s Æther echo inside the isolated basin, igniting the blue return flame and revealing his Magitech reliquary.',
            ]
          : [
              'You stepped through the attuned Æther conduit into an isolated echo of Bedivere Clearing.',
            ],
        atmosphericClues: [
          'The terrace conduit lets you restart at any tier (Discover, Norm, Hard, or Hell) or extract back to the Bog at will.',
        ],
      };
    }

    case '0,-1':
    case '0,-2': {
      const helpedPoe = flags.poe_state === 'helped' || flags.poe_state === 'companion';
      const deeds = helpedPoe
        ? [
            'Among the tangled roots north of the campfire, you kindled the Poe shrine and earned the companionship of its wandering lantern spirit.',
          ]
        : [
            'You crossed the northern root-bridge into a hollow where a solitary spirit lantern flickers against the encroaching fog.',
          ];
      const clues = [
        'East of the root hollow, the stone arches grow older and half-submerged—the sort of forgotten ruin where a knight-archer might keep watch.',
        helpedPoe
          ? 'With the Poe’s cool blue light at your shoulder, hidden pitfalls and fog-choked trails reveal their edges far sooner.'
          : 'The unlit iron shrine in the hollow still hums faintly, waiting for a steady hand to wake its flame.',
      ];
      return {
        statusNote: helpedPoe ? 'Lantern Spirit Bound' : 'Flickering Shrine',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '-2,0':
    case '-1,0':
    case '-2,1':
    case '-1,1': {
      const deeds = [
        'You waded through the western mire where giant bog-cypreses have toppled across the corrosive shallows.',
      ];
      const clues = [
        percivalDefeated
          ? 'The deeper root-lair to the south has grown still since Sir Percival’s vigil ended.'
          : 'Heavy lance-marks scar the fallen trunks leading deeper into the southern roots, as if an armored horseman carved a path into the timber hollow and never rode back out.',
      ];
      return {
        statusNote: percivalDefeated ? 'Timber Trails Quiet' : 'Scored Bark & Acid',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '-1,2': {
      const deeds = percivalDefeated
        ? [
            'Beneath the vaulted roots of the southern timber lair, you crossed blades with Sir Percival and claimed his tarnished Knight’s Seal.',
          ]
        : [
            'You stepped into a drowned amphitheater of giant roots where a towering knightly frame stands guard over a sunken reliquary.',
          ];
      const clues = [
        percivalDefeated
          ? `Percival’s seal bears one of three interlocking notches carved to match the altar lock beneath the West Cathedral (${relicCount}/3 seals held).`
          : 'The guardian’s heavy lance sweeps wide across the narrow dry islands; staying out of the acid pools is half the duel.',
      ];
      return {
        statusNote: percivalDefeated ? 'Percival’s Seal Claimed' : 'Knightly Vigil',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '1,-2': {
      const deeds = tristanDefeated
        ? [
            'Among the drowned arches of the northeastern hollow, you overcame Sir Tristan’s unerring watch and took his seal into your keeping.',
          ]
        : [
            'You entered the northeastern ruin hollow, where bowstrings hum through the mist between broken stone pillars.',
          ];
      const clues = [
        tristanDefeated
          ? `Tristan’s crest hums in harmony with the cathedral’s sub-vault lock (${relicCount}/3 seals held).`
          : 'Broken pillars offer the only shelter from the archer-knight’s sightlines across the flooded floor.',
      ];
      return {
        statusNote: tristanDefeated ? 'Tristan’s Seal Claimed' : 'Sunken Archery Range',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '2,-1': {
      const deeds = borsDefeated
        ? [
            'In the eastern mire basin, you endured Sir Bors’s unyielding guard and recovered the third knightly seal from his keep.',
          ]
        : [
            'You charted the eastern mire basin where a broad-shouldered knightly frame keeps silent vigil over the sunken stones.',
          ];
      const clues = [
        borsDefeated
          ? `Bors’s heavy crest completes the triad of knightly seals meant for the cathedral’s western sanctum (${relicCount}/3 seals held).`
          : 'Even after years in the damp, the guardian’s shield-wall turns aside hasty frontal strikes.',
      ];
      return {
        statusNote: borsDefeated ? 'Bors’s Seal Claimed' : 'Eastern Basin Vigil',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '2,2': {
      const deeds = [
        'You reached the Flooded Cathedral Courtyard north of the starting stones, where an impassable iron fence divides the outer rim from the drowned nave.',
      ];
      const clues = [
        'An unbroken iron fence seals the southern and eastern walls of the inner courtyard, while a single collapsed breach at the northwestern corner lets those who circle from the north slip inside without wading the deepest acid.',
        ladyAwakened
          ? 'The western cathedral door stands open, leading down into the sub-vault where the Lady of the Lake keeping watch.'
          : 'On the western wall inside the courtyard, a heavy stone portal leads into the West Cathedral Sub-Vault, while the northeastern corner seethes with a nesting bog wurm.',
      ];
      return {
        statusNote: ladyAwakened ? 'Courtyard Unsealed' : 'NW Breach & Iron Fence',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '2,1': {
      const deeds = ladyAwakened
        ? [
            'Presenting the three Bog Knight Relics at the sunken altar, you unsealed the inner sanctum and stood before the Lady of the Lake.',
          ]
        : [
            'You stepped inside the vaulted gloom of the West Cathedral Sub-Vault, where a sealed stone altar bars the way to the inner lake sanctum.',
          ];
      const clues = [
        ladyAwakened
          ? 'The still waters of the sanctum reflect the cathedral’s ancient vaults, its three knightly recesses now filled.'
          : `Three empty recesses are carved into the altar stone—shaped for the seals of Percival, Tristan, and Bors (${relicCount}/3 currently in your satchel).`,
      ];
      return {
        statusNote: ladyAwakened ? 'Sanctum Awakened' : `Altar Seal (${relicCount}/3)`,
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '3,0': {
      const deeds = gateUnlocked
        ? [
            'You turned the rusted iron key in the lock of the Border Town South Gate, swinging open the heavy bars between the mire and the town road.',
          ]
        : [
            'You followed the southern cobbled road to the tall iron portcullis barring the entrance to Border Town.',
          ];
      const clues = [
        !gateUnlocked
          ? hasBedivereKey
            ? 'The heavy iron key recovered from Sir Bedivere’s camp fits the corroded keyhole on this gate.'
            : 'The gate is chained from within by a heavy iron lock; the captain who last held its key marched northeast into the bog and never returned.'
          : raidVictory
            ? 'With the Orc raiding party broken before these walls, the southern threshold stands secure.'
            : 'Beyond the unbarred gate lies the southern entrance to Camelot Border Town, where watchmen scan the tree line for raiders.',
      ];
      return {
        statusNote: gateUnlocked ? 'Portcullis Unbarred' : 'Locked Iron Gate',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '3,2': {
      const deeds = [
        'You crossed the Old Cathedral Path leading south from the Crash Dropsite toward the Border Town Gate Approach.',
      ];
      const clues = [
        'Kindling the Wayfarer Lantern beside the crossroads illuminates the entire path on your local mini-map, while a pair of small lanterns mark a hidden ruined alcove to the southeast.',
      ];
      return {
        statusNote: 'Old Cathedral Path',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '3,-2': {
      const deeds = [
        'You walked the elevated Fen-Watch Bridge along the northern rim of the bog, high above the corrosive pools below.',
      ];
      const clues = [
        'From the western end of this dry span, the flagstones drop directly toward the sole northwestern breach in the Flooded Cathedral Courtyard’s fence.',
      ];
      return {
        statusNote: 'Northern Dry Span',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '4,0':
    case '5,0':
    case '6,0': {
      const deeds = [
        'You walked the timber-lined streets inside Camelot Border Town.',
      ];
      const clues: string[] = [];
      if (raidVictory) {
        deeds.push(
          'Townsfolk nod as you pass, remembering your stand at the South Gate when the raiders charged out of the mire.'
        );
        clues.push(
          'Scouts near the gate speak openly of the safe northern bridge that circles above the swamp to reach the flooded cathedral’s northwestern breach.'
        );
      } else if (raidFailed) {
        deeds.push(
          'Charred beams and quiet streets mark where the Orc raid pushed through the outer gate.'
        );
      }
      clues.push(
        'At the eastern end of the thoroughfare, a fortified stone bridge crosses toward Spoke Knight Keep.'
      );
      return {
        statusNote: raidVictory ? 'Grateful Garrison' : 'Frontier Settlement',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }

    case '6,-1': {
      return {
        statusNote: 'Fortified Bailey',
        recordedDeeds: [
          'You crossed the eastern causeway to the outer bailey of Spoke Knight Keep, where iron-shod doors guard a multi-floor roundhouse stronghold.',
        ],
        atmosphericClues: [
          'The keep’s inner floors are built as concentric ring-corridors around a central armory shaft; clearing the outer guard-rings opens the stairs to the upper command post.',
        ],
      };
    }

    default: {
      const isCleared = Boolean(state.clearedRooms?.[coord]);
      const isDungeonRoom =
        coord.startsWith('dng_') ||
        coord.startsWith('cathedral_') ||
        coord.startsWith('keep_');
      const deeds: string[] = [
        isCleared
          ? 'You have swept this sector clear of immediate hostiles, leaving its flagstones quiet.'
          : 'Your sensors have mapped the stone contours and hazards of this sector.',
      ];
      const clues: string[] = [];

      if (isDungeonRoom) {
        clues.push(
          'Marks chiseled beside the lintels trace the dungeon’s floor borders; stairways and sealed doors here answer to switches and wardens on neighboring levels.'
        );
      } else if (isRoomVisitedOrExplored(state, coord)) {
        clues.push(
          ctx.safetyTier === 'sanctuary'
            ? 'The air hangs calm here, sheltered from the roaming patrols of the deeper mire.'
            : 'Faint tracks along the edges of the path suggest neighboring clearings hold more of this region’s story.'
        );
      }

      return {
        statusNote: isCleared ? 'Sector Quieted' : 'Charted Ground',
        recordedDeeds: deeds,
        atmosphericClues: clues,
      };
    }
  }
}
