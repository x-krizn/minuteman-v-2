/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

let viteServer;
let prog;
let weapons;
let martialHooks;

before(async () => {
  viteServer = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  prog = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/progression/index.ts'
  );
  weapons = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/equipment/weapons/index.ts'
  );
  martialHooks = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/combat/martialCodexCombatHooks.ts'
  );
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

const CANONICAL_GEM_IDS = [
  'moonstone',
  'spinel',
  'carnelian',
  'titanite',
  'demantoid',
  'kyanite',
  'charoite',
  'rubellite',
  'hematite',
];

/**
 * Builds a customizable test pilot state with max Discipline levels, ample canonical gemstones,
 * and configurable weapons/feats/flags for testing the v2.2.0 5-Tier Martial Spine
 * and Historical Grandmaster Codices.
 */
function createMartialTestPilot({
  level = 20,
  slot1 = 'straight_04_arming',
  slot2 = 'shield_01_buckler',
  slot3 = null,
  mainGrip = '1h',
  equippedFeats = [],
  gemCountPerType = 12,
  selectedSpecialistStanceId = undefined,
  skillActionTimer = 0,
  flags = {},
} = {}) {
  const eq = prog.createInitialEquipmentSlots('Warrior');
  eq.slot1 = slot1;
  eq.slot2 = slot2;
  eq.slot3 = slot3;
  eq.mainGrip = mainGrip;
  eq.auxActive = false;
  eq.selectedSpecialistStanceId = selectedSpecialistStanceId;

  const state = {
    pilotName: 'MARTIAL_V220_PILOT',
    traitLine: 'Warrior',
    room: '0,0',
    bypassProgressionGates: false,
    level,
    skills: {
      Warrior: 20,
      Guardian: 20,
      Marauder: 20,
      Rogue: 20,
      Wizard: 20,
      Cleric: 20,
    },
    equippedFeats: [...equippedFeats],
    socketedFeatGems: {},
    equippedWeapons: [slot1, slot2, slot3].filter(Boolean),
    activeWeaponIndex: 0,
    installedMods: { melee: null, ranged: null, mobility: null },
    equipmentSlots: eq,
    inventorySlots:
      gemCountPerType > 0
        ? CANONICAL_GEM_IDS.map((itemId) => ({ itemId, count: gemCountPerType }))
        : [],
    actionCooldowns: {},
    skillActiveTimers: {},
    skillInternalAmmo: {},
    skillActionTimer,
    skillTellTimer: 0,
    flags: {
      first_campfire_found: true,
      ...flags,
    },
  };

  for (const id of [slot1, slot2, slot3].filter(Boolean)) {
    prog.unlockEquipmentItem(state, id);
  }
  return state;
}

describe('Project Orion v2.2.0 5-Tier Martial Disciplines & Grandmaster Codices', () => {
  it('registers all 25 Foundational Martial Discipline nodes across Pillars 1–6 with valid tiers and compound AND+(OR) gates', () => {
    const mdFeats = prog.FOUNDATIONAL_MARTIAL_DISCIPLINE_FEATS;
    assert.equal(mdFeats.length, 25);
    assert.equal(prog.MARTIAL_DISCIPLINE_PILLARS.length, 6);

    for (const node of mdFeats) {
      const totalGems = (node.gemSockets || []).reduce((sum, g) => sum + g.count, 0);
      if (node.tier === 'I' || node.tier === 'II') {
        assert.equal(totalGems, 1, `${node.nodeCode} should cost 1G`);
      } else if (node.tier === 'III' || node.tier === 'IV') {
        assert.equal(totalGems, 2, `${node.nodeCode} should cost 2G`);
      } else if (node.tier === 'V') {
        assert.equal(totalGems, 3, `${node.nodeCode} should cost 3G`);
      }
    }

    // Compound AND + (OR) gate check on MD-4.3 Shield-Wall Sync
    const md43 = prog.FRAME_FEAT_CATALOG.find((f) => f.id === 'md_4_3_shield_wall_sync');
    assert.ok(md43, 'MD-4.3 Shield-Wall Sync must exist in catalog');
    assert.ok(Array.isArray(md43.prerequisiteFeatIds) && md43.prerequisiteFeatIds.length > 0);
    assert.ok(Array.isArray(md43.anyPrerequisiteFeatIds) && md43.anyPrerequisiteFeatIds.length >= 2);

    const reqAnd = md43.prerequisiteFeatIds[0];
    const [reqOrA, reqOrB] = md43.anyPrerequisiteFeatIds;

    assert.equal(
      prog.evaluateFeatChainPrerequisite(
        createMartialTestPilot({ equippedFeats: [reqOrA] }),
        md43
      ).met,
      false,
      'Missing AND prerequisite must block MD-4.3'
    );
    assert.equal(
      prog.evaluateFeatChainPrerequisite(
        createMartialTestPilot({ equippedFeats: [reqAnd] }),
        md43
      ).met,
      false,
      'Missing OR branch must block MD-4.3'
    );
    assert.equal(
      prog.evaluateFeatChainPrerequisite(
        createMartialTestPilot({ equippedFeats: [reqAnd, reqOrA] }),
        md43
      ).met,
      true,
      'Satisfying AND + first OR branch must unlock MD-4.3'
    );
    assert.equal(
      prog.evaluateFeatChainPrerequisite(
        createMartialTestPilot({ equippedFeats: [reqAnd, reqOrB] }),
        md43
      ).met,
      true,
      'Satisfying AND + second OR branch must unlock MD-4.3'
    );
  });

  it('registers all 18 Tier IV Specialist Codices (2G) paired 1:1 with 18 Tier V Grandmaster Capstones (3G) plus S-19 Twin-Soul & S-19B Balmung', () => {
    const specialists = prog.SPECIALIST_FRAME_FEATS;
    const grandmasters = prog.GRANDMASTER_FRAME_FEATS;
    assert.equal(specialists.length, 18);
    assert.equal(grandmasters.length, 18);

    const expectedSpecCodes = Array.from({ length: 18 }, (_, i) => `S-${String(i + 1).padStart(2, '0')}`);
    const expectedGmCodes = Array.from({ length: 18 }, (_, i) => `G-${String(i + 1).padStart(2, '0')}`);

    assert.deepEqual(
      specialists.map((s) => s.nodeCode).sort(),
      expectedSpecCodes.sort()
    );
    assert.deepEqual(
      grandmasters.map((g) => g.nodeCode).sort(),
      expectedGmCodes.sort()
    );

    const catalogById = new Map(prog.FRAME_FEAT_CATALOG.map((f) => [f.id, f]));

    for (const spec of specialists) {
      assert.equal(spec.tier, 'IV', `${spec.nodeCode} must be Tier IV`);
      const specGems = (spec.gemSockets || []).reduce((acc, g) => acc + g.count, 0);
      assert.equal(specGems, 2, `${spec.nodeCode} must cost 2G`);
      const hasPrereq =
        Boolean(spec.prerequisiteFeatId) ||
        (Array.isArray(spec.anyPrerequisiteFeatIds) && spec.anyPrerequisiteFeatIds.length > 0);
      assert.equal(hasPrereq, true, `${spec.nodeCode} must be gated by a Tier III Expert MD-* node`);

      const gm = prog.GRANDMASTER_BY_SPECIALIST_FEAT_ID[spec.id];
      assert.ok(gm, `${spec.nodeCode} (${spec.id}) must have a paired Tier V Grandmaster Capstone`);
      const gmFeat = catalogById.get(gm.featId);
      assert.ok(gmFeat, `Grandmaster ${gm.featId} must be in FRAME_FEAT_CATALOG`);
      assert.equal(gmFeat.tier, 'V', `${gm.nodeCode} must be Tier V`);
      assert.equal(gmFeat.isGrandmasterCodex, true);
      assert.equal(gmFeat.pairedSpecialistFeatId, spec.id);
      const gmGems = (gmFeat.gemSockets || []).reduce((acc, g) => acc + g.count, 0);
      assert.equal(gmGems, 3, `${gm.nodeCode} must cost 3G`);
    }

    // S-19 Masamune & Muramasa Twin-Soul intrinsic override when both Legendaries are equipped
    const twinSoulPilot = createMartialTestPilot({
      slot1: 'leg_yawarakai_te',
      slot2: 'leg_juuchi_yosamu',
      mainGrip: '1h',
    });
    const twinEval = prog.evaluateActiveSpecialistStance(twinSoulPilot);
    assert.equal(twinEval.active, true);
    assert.equal(twinEval.stance?.featId, 'twin_soul_codex');

    // S-19B Balmung Over-Drive preserved when PNSY Balmung is equipped
    const balmungPilot = createMartialTestPilot({
      slot1: 'leg_balmung',
      slot2: null,
      mainGrip: '2h',
    });
    const balmungEval = prog.evaluateActiveSpecialistStance(balmungPilot);
    assert.equal(balmungEval.active, true);
    assert.equal(balmungEval.stance?.featId, 'balmung_overdrive_codex');
  });

  it('enforces Rule P-03 (Max 2 Tier V Apex Capstones) across Pillar 6 Apex and Grandmaster Capstones', () => {
    const pilot = createMartialTestPilot({
      equippedFeats: [
        'md_6_3a_radiant_cleave',
        'md_6_4a_cleave_counter_suppression',
        'md_6_3b_radiant_barrage',
        'md_6_4b_judgment_battery',
        'md_1_1_vanguard_guard',
        'md_1_2_shield_bash',
        'md_1_3_deflection_riposte',
        'sword_buckler_specialist',
        'md_6_5a_salvo_link',
        'md_6_5b_lightstorm_convergence',
      ],
    });

    const messages = [];
    const ok = prog.toggleFeatNodeGemSocket(pilot, 'gm_i33_walpurgis', {
      say: (m) => messages.push(m),
    });
    assert.equal(ok, false);
    assert.match(messages.join(' '), /RULE P-03|MAX 2|TIER V/i);
  });

  it('enforces Rule P-11 atomic Specialist replacement: refunds both old Specialist S-XX and paired Grandmaster G-XX', () => {
    const pilot = createMartialTestPilot({
      equippedFeats: [
        'md_1_1_vanguard_guard',
        'md_1_2_shield_bash',
        'md_1_3_deflection_riposte',
        'md_4_1_shield_arc_coverage',
        'md_4_2_shield_bash_rebound',
        'md_4_3_shield_wall_sync',
      ],
      gemCountPerType: 10,
    });

    const totalGems = (s) =>
      s.inventorySlots.reduce((sum, slot) => sum + (slot.count || 0), 0);
    const startGems = totalGems(pilot);
    const messages = [];
    const ctx = { say: (m) => messages.push(m) };

    // Socket S-01 (2G) + G-01 (3G) = -5G
    assert.equal(
      prog.toggleFeatNodeGemSocket(pilot, 'sword_buckler_specialist', ctx),
      true,
      messages.join(' | ')
    );
    assert.equal(
      prog.toggleFeatNodeGemSocket(pilot, 'gm_i33_walpurgis', ctx),
      true,
      messages.join(' | ')
    );
    assert.equal(totalGems(pilot), startGems - 5);
    assert.equal(pilot.equippedFeats.includes('sword_buckler_specialist'), true);
    assert.equal(pilot.equippedFeats.includes('gm_i33_walpurgis'), true);

    // Switch directly to S-02 (2G) -> refunds S-01 (2G) + G-01 (3G) and spends S-02 (2G) => net startGems - 2
    assert.equal(
      prog.toggleFeatNodeGemSocket(pilot, 'spear_buckler_specialist', ctx),
      true,
      messages.join(' | ')
    );
    assert.equal(pilot.equippedFeats.includes('sword_buckler_specialist'), false);
    assert.equal(pilot.equippedFeats.includes('gm_i33_walpurgis'), false);
    assert.equal(pilot.equippedFeats.includes('spear_buckler_specialist'), true);
    assert.equal(totalGems(pilot), startGems - 2);
  });

  it('enforces MD-2.4 Single-Arm Gyro-Torque Mastery 1H eligibility (15 2H melee types allowed; Bows & Balmung strictly rejected) and trade-offs', () => {
    const pilotWithoutMd24 = createMartialTestPilot({
      slot1: 'straight_07_zweihander',
      slot2: 'shield_02_heater',
      mainGrip: '1h',
      equippedFeats: [],
    });
    assert.equal(weapons.canBypassTwoHandRestriction('straight_07_zweihander', pilotWithoutMd24), false);

    const pilotWithMd24 = createMartialTestPilot({
      slot1: 'straight_07_zweihander',
      slot2: 'shield_02_heater',
      mainGrip: '1h',
      equippedFeats: [
        'md_2_1_measured_reach',
        'md_2_2_half_shaft_anchor',
        'md_2_3_versatile_grip',
        'md_2_4_single_arm_gyro_torque',
      ],
    });

    // Allowed torque-limited 2H melee types
    for (const meleeId of [
      'straight_07_zweihander',
      'spear_09_lance',
      'spear_07_pike',
      'spear_08_boar',
      'curved_05_odachi',
    ]) {
      assert.equal(
        weapons.canBypassTwoHandRestriction(meleeId, pilotWithMd24),
        true,
        `${meleeId} should be 1H-eligible with MD-2.4`
      );
    }

    // Strictly excluded: all Bows + Balmung
    assert.equal(weapons.canBypassTwoHandRestriction('bow_07_long', pilotWithMd24), false);
    assert.equal(weapons.canBypassTwoHandRestriction('bow_09_great', pilotWithMd24), false);
    assert.equal(weapons.canBypassTwoHandRestriction('leg_balmung', pilotWithMd24), false);

    // Active 1H Gyro-Torque status & Rule P-08 trade-offs (+12% windup/recovery, -15% impulse)
    const gyroStatus = prog.evaluateSingleArmGyroTorqueStatus(pilotWithMd24);
    assert.equal(gyroStatus.activeIn1HGrip, true);
    assert.equal(gyroStatus.windupRecoveryMult, 1.12);
    assert.equal(gyroStatus.meleeImpulseMult, 0.85);

    const snapshot = martialHooks.resolveMartialCombatSnapshot(pilotWithMd24, {
      actionSlot: 1,
      isRanged: false,
    });
    assert.equal(snapshot.gyroTorque1HActive, true);
    assert.equal(snapshot.tellDurationMult, 1.12);
    assert.equal(snapshot.meleeImpulseMult, 0.85);
  });

  it('migrates legacy Bucket A & pre-v2.2.0 Specialist Codices idempotently with 100% gem refund while preserving Trees 0–5 and Knights Oath', () => {
    const legacyPilot = createMartialTestPilot({
      equippedFeats: [
        'dynamic_engagement',
        'knights_oath',
        'shield_charge',
        'radiant_cleave',
        'phalanx_specialist',
      ],
      gemCountPerType: 0,
      selectedSpecialistStanceId: 'phalanx_specialist',
      flags: {},
    });
    legacyPilot.socketedFeatGems = {
      dynamic_engagement: { carnelian: 1 },
      shield_charge: { titanite: 1 },
      radiant_cleave: { moonstone: 2 },
      phalanx_specialist: { demantoid: 2 },
    };

    const firstPass = prog.migrateLegacyMartialLoadoutV220(legacyPilot);
    assert.equal(firstPass.migrated, true);
    assert.deepEqual(legacyPilot.equippedFeats, ['dynamic_engagement', 'knights_oath']);
    assert.equal(legacyPilot.equipmentSlots.selectedSpecialistStanceId, undefined);
    assert.equal(legacyPilot.flags[prog.V220_MARTIAL_SPINE_MIGRATION_FLAG], true);

    const countGem = (id) =>
      legacyPilot.inventorySlots.find((s) => s.itemId === id)?.count ?? 0;
    assert.equal(countGem('titanite'), 1);
    assert.equal(countGem('moonstone'), 2);
    assert.equal(countGem('demantoid'), 2);
    assert.equal(countGem('carnelian'), 0, 'Preserved Tree 0 feat gems must not be refunded');

    // Second invocation must be a strict no-op (no double refund)
    const secondPass = prog.migrateLegacyMartialLoadoutV220(legacyPilot);
    assert.equal(secondPass.migrated, false);
    assert.equal(countGem('titanite'), 1);
    assert.equal(countGem('moonstone'), 2);
    assert.equal(countGem('demantoid'), 2);
  });

  it('resolves MD-4.3 Guarded Strike during active attack frames and Tier V Grandmaster action upgrades in live combat snapshots', () => {
    const pilotIdle = createMartialTestPilot({
      slot1: 'straight_04_arming',
      slot2: 'shield_01_buckler',
      mainGrip: '1h',
      equippedFeats: [
        'md_1_1_vanguard_guard',
        'md_1_2_shield_bash',
        'md_1_3_deflection_riposte',
        'md_2_1_measured_reach',
        'md_4_3_shield_wall_sync',
        'sword_buckler_specialist',
        'gm_i33_walpurgis',
      ],
      selectedSpecialistStanceId: 'sword_buckler_specialist',
      skillActionTimer: 0,
    });

    const evalStance = prog.evaluateActiveSpecialistStance(pilotIdle);
    assert.equal(evalStance.active, true);
    assert.equal(evalStance.activeGrandmaster?.nodeCode, 'G-01');

    // Idle -> guardedStrikeActive is false; during active attack frames -> true
    assert.equal(
      martialHooks.resolveMartialCombatSnapshot(pilotIdle, { actionSlot: 5, isRanged: false }).guardedStrikeActive,
      false
    );
    pilotIdle.skillActionTimer = 0.25;
    const snapshotA5 = martialHooks.resolveMartialCombatSnapshot(pilotIdle, {
      actionSlot: 5,
      isRanged: false,
      isFinisher: true,
    });
    assert.equal(snapshotA5.guardedStrikeActive, true, 'MD-4.3 Shield-Wall Sync enables 50% Guarded Strike during attack frames');
    assert.equal(snapshotA5.activeGrandmaster?.nodeCode, 'G-01');
    assert.ok(snapshotA5.parryWindowBonusSec > 0, 'MD-1.3 + G-01 widen parry window');
  });

  it('enforces explicit Paired, Unpaired, and Both dual-wield requirements across catalog, Rule P-09, and live combat modifiers', () => {
    const catalogById = new Map(prog.FRAME_FEAT_CATALOG.map((f) => [f.id, f]));

    // 1. Canonical dualWieldRequirement tag assignments
    assert.equal(catalogById.get('main_weapon_twin_link')?.dualWieldRequirement, 'paired');
    assert.equal(catalogById.get('sidearm_twin_link')?.dualWieldRequirement, 'unpaired');
    assert.equal(catalogById.get('md_4_4_hybrid_steel_salvo')?.dualWieldRequirement, 'unpaired');
    assert.equal(catalogById.get('md_4_1_ambidextrous_balance')?.dualWieldRequirement, 'both');
    assert.equal(catalogById.get('md_4_2_sidearm_twin_link')?.dualWieldRequirement, 'both');
    assert.equal(catalogById.get('daisho_specialist')?.dualWieldRequirement, 'both');
    assert.equal(catalogById.get('twin_soul_codex')?.dualWieldRequirement, 'paired');
    assert.equal(catalogById.get('md_4_3_shield_wall_sync')?.dualWieldRequirement, undefined);

    // 2. Paired Dual-Wielding: matching functionalType (same ID, Custom+Magitech equivalent, canonical twin Legendaries)
    const twinKatanas = createMartialTestPilot({
      slot1: 'curved_02_katana',
      slot2: 'curved_02_katana',
      mainGrip: '1h',
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(twinKatanas).mode, 'paired');

    const khopeshEquiv = createMartialTestPilot({
      slot1: 'curved_03_khopesh',
      slot2: 's2_turbine_khopesh',
      mainGrip: '1h',
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(khopeshEquiv).mode, 'paired');

    const boltCasterEquiv = createMartialTestPilot({
      slot1: 'caster_01_bolt',
      slot2: 'n55_gladius',
      mainGrip: '1h',
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(boltCasterEquiv).mode, 'paired');

    const twinLegendaries = createMartialTestPilot({
      slot1: 'leg_yawarakai_te',
      slot2: 'leg_juuchi_yosamu',
      mainGrip: '1h',
    });
    const twinLegEval = prog.evaluateDualWieldLoadoutState(twinLegendaries);
    assert.equal(twinLegEval.mode, 'paired');
    assert.equal(twinLegEval.isCanonicalTwinPair, true);

    // Order-insensitive check for twin Legendaries
    const twinLegendariesReversed = createMartialTestPilot({
      slot1: 'leg_juuchi_yosamu',
      slot2: 'leg_yawarakai_te',
      mainGrip: '1h',
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(twinLegendariesReversed).mode, 'paired');

    // Paired satisfies 5.A2 (paired) + MD-4.1/MD-4.2 (both), but NOT 5.A1/MD-4.4 (unpaired)
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(twinKatanas, catalogById.get('main_weapon_twin_link')).met, true);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(twinKatanas, catalogById.get('md_4_1_ambidextrous_balance')).met, true);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(twinKatanas, catalogById.get('md_4_2_sidearm_twin_link')).met, true);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(twinKatanas, catalogById.get('sidearm_twin_link')).met, false);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(twinKatanas, catalogById.get('md_4_4_hybrid_steel_salvo')).met, false);

    // 3. Unpaired Dual-Wielding: distinct functional types (Arming Sword + Bolt Caster, Katana + Wakizashi)
    const swordAndCaster = createMartialTestPilot({
      slot1: 'straight_04_arming',
      slot2: 'caster_01_bolt',
      mainGrip: '1h',
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(swordAndCaster).mode, 'unpaired');

    const daishoPair = createMartialTestPilot({
      slot1: 'curved_02_katana',
      slot2: 'curved_01_wakizashi',
      mainGrip: '1h',
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(daishoPair).mode, 'unpaired');

    // Unpaired satisfies 5.A1/MD-4.4 (unpaired) + MD-4.1/MD-4.2 (both), but NOT 5.A2 (paired)
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndCaster, catalogById.get('sidearm_twin_link')).met, true);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndCaster, catalogById.get('md_4_4_hybrid_steel_salvo')).met, true);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndCaster, catalogById.get('md_4_1_ambidextrous_balance')).met, true);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndCaster, catalogById.get('md_4_2_sidearm_twin_link')).met, true);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndCaster, catalogById.get('main_weapon_twin_link')).met, false);

    // 4. Strict Hand-Weapon Boundary: Physical Shields, Dorsal Launchers, and 2H hip-holstered loadouts never count as dual-wielding
    const swordAndShield = createMartialTestPilot({
      slot1: 'straight_04_arming',
      slot2: 'shield_01_buckler',
      mainGrip: '1h',
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(swordAndShield).mode, 'none');
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndShield, catalogById.get('md_4_1_ambidextrous_balance')).met, false);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndShield, catalogById.get('md_4_2_sidearm_twin_link')).met, false);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndShield, catalogById.get('sidearm_twin_link')).met, false);
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndShield, catalogById.get('md_4_3_shield_wall_sync')).met, true);

    const swordAndCarrier = createMartialTestPilot({
      slot1: 'straight_04_arming',
      slot2: 'carrier_01_bandolier',
      mainGrip: '1h',
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(swordAndCarrier).mode, 'none');
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(swordAndCarrier, catalogById.get('md_4_4_hybrid_steel_salvo')).met, false);

    const holstered2H = createMartialTestPilot({
      slot1: 'curved_02_katana',
      slot2: 'curved_02_katana',
      mainGrip: '2h',
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(holstered2H).mode, 'none');
    assert.equal(prog.doesPilotMeetFeatEquipmentRequirement(holstered2H, catalogById.get('main_weapon_twin_link')).met, false);

    // 5. MD-2.4 Single-Arm Gyro-Torque Mastery unlocks 1H Dual-Wielding for torque-limited 2H melee weapons
    const zweiNoMd24 = createMartialTestPilot({
      slot1: 'straight_07_zweihander',
      slot2: 'straight_04_arming',
      mainGrip: '1h',
      equippedFeats: [],
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(zweiNoMd24).mode, 'none');

    const zweiWithMd24Unpaired = createMartialTestPilot({
      slot1: 'straight_07_zweihander',
      slot2: 'straight_04_arming',
      mainGrip: '1h',
      equippedFeats: ['md_2_4_single_arm_gyro_torque'],
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(zweiWithMd24Unpaired).mode, 'unpaired');

    const zweiWithMd24Paired = createMartialTestPilot({
      slot1: 'straight_07_zweihander',
      slot2: 'straight_07_zweihander',
      mainGrip: '1h',
      equippedFeats: ['md_2_4_single_arm_gyro_torque'],
    });
    assert.equal(prog.evaluateDualWieldLoadoutState(zweiWithMd24Paired).mode, 'paired');

    // 6. Live Martial Discipline Modifiers respect Rule P-09 dual-wield mode dormancy
    const mdFeats = ['md_4_1_ambidextrous_balance', 'md_4_2_sidearm_twin_link', 'md_4_4_hybrid_steel_salvo'];

    const shieldMods = prog.resolveActiveMartialDisciplineModifiers(
      createMartialTestPilot({ slot1: 'straight_04_arming', slot2: 'shield_01_buckler', mainGrip: '1h', equippedFeats: mdFeats })
    );
    assert.equal(shieldMods.swapCooldownMult, 1.0, 'MD-4.1 dormant with Physical Shield');
    assert.equal(shieldMods.sidearmTwinLinkBcuMult, 0, 'MD-4.2 dormant with Physical Shield');
    assert.equal(shieldMods.hybridSteelSalvoEnabled, false, 'MD-4.4 dormant with Physical Shield');

    const pairedMods = prog.resolveActiveMartialDisciplineModifiers(
      createMartialTestPilot({ slot1: 'curved_02_katana', slot2: 'curved_02_katana', mainGrip: '1h', equippedFeats: mdFeats })
    );
    assert.equal(pairedMods.swapCooldownMult, 0.7, 'MD-4.1 active on Paired Dual-Wield');
    assert.equal(pairedMods.sidearmTwinLinkBcuMult, 0.45, 'MD-4.2 active on Paired Dual-Wield');
    assert.equal(pairedMods.hybridSteelSalvoEnabled, false, 'MD-4.4 dormant on Paired Dual-Wield (requires Unpaired)');

    const unpairedMods = prog.resolveActiveMartialDisciplineModifiers(
      createMartialTestPilot({ slot1: 'straight_04_arming', slot2: 'caster_01_bolt', mainGrip: '1h', equippedFeats: mdFeats })
    );
    assert.equal(unpairedMods.swapCooldownMult, 0.7, 'MD-4.1 active on Unpaired Dual-Wield');
    assert.equal(unpairedMods.sidearmTwinLinkBcuMult, 0.45, 'MD-4.2 active on Unpaired Dual-Wield');
    assert.equal(unpairedMods.hybridSteelSalvoEnabled, true, 'MD-4.4 active on Unpaired Dual-Wield');
  });
});
