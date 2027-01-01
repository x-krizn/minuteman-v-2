/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ActionEffectStyle,
  MeleeComboStepSpec,
  ProjectileVisualShape,
  WeaponCategory,
  WeaponWeightClass,
} from '../../../types';

/**
 * Canonical Base Combat Unit (`1× BCU = 54`) reference constant used to normalize
 * weapon chains, bow draws, and tactical skill payloads across all 101 weapons.
 */
export const WEAPON_BCU_REFERENCE = 54;

/**
 * Ranged Basic Attack (`Slot 0`) functional shot profile describing projectile count,
 * visual/collision silhouette (`Bolts < Pulses < Waves`, `Beams`, `Arcs`), fan spread,
 * velocity scale, parabolic arc (`vz`), chain/pierce behavior, and muzzle trail style.
 */
export interface RangedBasicShotProfile {
  /** Number of sub-projectiles fired per basic shot (`1` for precision bolts/beams/waves, `2–3` for scatter/cluster) */
  projectilesPerShot: number;
  /** Angular spread in radians between sub-projectiles (`0` for single shot) */
  spreadAngleRad: number;
  /** Per-sub-projectile damage multiplier so multi-pellet shots preserve the BCU per-shot budget */
  perProjectileDamageMult: number;
  /** Projectile velocity multiplier relative to the baseline `128 px/s` */
  speedMult: number;
  /** Projectile lifetime multiplier */
  lifeMult: number;
  /** Projectile collision & visual radius (`Bolts ≈ 2.1–2.6 < Pulses ≈ 4.2 < Waves ≈ 6.8`) */
  projectileRadius: number;
  /** Visual & geometric archetype matching the weapon's authored description */
  visualShape: ProjectileVisualShape;
  /** Perpendicular wave crest width (`px`) for `wave` and `cord_whip` projectiles */
  waveSpanPx?: number;
  /** Collimated ray length (`px`) for coherent `beam` lances */
  beamLengthPx?: number;
  /** Secondary lightning arc jumps on hit for `arc` weapons (`Arc Caster`, `WZ-450 Sparkstrike`) */
  chainCount?: number;
  /** Search radius (`px`) for secondary `arc` jumps */
  chainRangePx?: number;
  /** Number of enemies a `beam`, `wave`, or heavy `arrow`/`javelin` can pierce through */
  pierceRemaining?: number;
  /** Soft-lock homing turn rate (`rad/s`) for guided `Battery` / `LG-950 Tomahawk` munitions */
  homingStrength?: number;
  /** Optional initial vertical velocity (`vz`) for parabolic mortar/bolide/plumbata lobs */
  lobVz?: number;
  /** Optional AoE detonation radius on impact (`px`) for Blast/Meteoric/Nova/Rack shells */
  impactAoERadius?: number;
  /** Canvas trail effect style emitted at the muzzle on shot release */
  muzzleStyle: ActionEffectStyle;
  /** Muzzle arc span in radians */
  muzzleArcSpan: number;
  /** Muzzle effect radius in pixels */
  muzzleRadius: number;
  /** Optional inward gravity pull radius (`px`) for `ARC-900 Nova Howitzer` implosion orbs */
  implosionPullRadiusPx?: number;
  /** Optional inward pull force (`px/s`) for implosion orbs */
  implosionPullStrengthPx?: number;
  /** True for `VX-700 Ghost Rail` phase beam (bypasses Layer 1 shields) */
  isPhaseRail?: boolean;
  /** True for `SR-910 Longshot` anti-materiel kinetic sniper bolt (sonic wake / high pierce) */
  isAntiMaterielRail?: boolean;
  /** Optional airburst sub-shell count (`M-520 Siege Mortar`) */
  airburstSubCount?: number;
  /** Optional lingering hazard zone spawned on impact (`CL-850 Tempest`) */
  spawnHazardOnImpact?: {
    kind: 'tempest_storm' | 'tempest_wall' | 'scorch_crater';
    radiusPx: number;
    durationSec: number;
    damagePerTick: number;
    tickIntervalSec?: number;
    slowMult?: number;
    pullStrengthPx?: number;
    color?: string;
  };
  /** True when basic attack paints an orbital strike telegraph (`ARC-950 Starfall`) */
  callOrbitalStrike?: boolean;
}

/**
 * Resolves the functional-type-specific Ranged Basic Attack (`Slot 0`) shot profile
 * for any Bow, Caster, Carrier & Munition, or Magitech ranged weapon so its projectiles
 * visually and mechanically match its authored description (`Bolts < Pulses < Waves`,
 * collimated `Beams`, chaining `Arcs`, etc.).
 * Does not mutate `state: OrionState`.
 */
export function resolveRangedBasicShotProfile(
  weaponId: string,
  category: WeaponCategory,
  functionalType: string,
  weightClass: WeaponWeightClass
): RangedBasicShotProfile {
  const ft = functionalType.toLowerCase();
  const idLower = weaponId.toLowerCase();

  // 1. BOWS: Single-shot hold-to-charge precision arrows with functional-type velocity & radius tuning
  if (category === 'Bows') {
    if (ft === 'great bow' || idLower.includes('great')) {
      return {
        projectilesPerShot: 1,
        spreadAngleRad: 0,
        perProjectileDamageMult: 1.0,
        speedMult: 1.22,
        lifeMult: 1.18,
        projectileRadius: 4.2,
        visualShape: 'arrow',
        pierceRemaining: 1,
        muzzleStyle: 'thrust',
        muzzleArcSpan: Math.PI * 0.28,
        muzzleRadius: 18,
      };
    }
    if (ft === 'long bow' || ft === 'compound' || ft === 'composite') {
      return {
        projectilesPerShot: 1,
        spreadAngleRad: 0,
        perProjectileDamageMult: 1.0,
        speedMult: 1.14,
        lifeMult: 1.1,
        projectileRadius: 3.6,
        visualShape: 'arrow',
        muzzleStyle: 'volley',
        muzzleArcSpan: Math.PI * 0.36,
        muzzleRadius: 16,
      };
    }
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: weightClass === 'light' ? 1.1 : 1.05,
      lifeMult: 1.0,
      projectileRadius: 3.2,
      visualShape: 'arrow',
      muzzleStyle: 'volley',
      muzzleArcSpan: Math.PI * 0.42,
      muzzleRadius: 14,
    };
  }

  // 1b. EXPLICIT MAGITECH CASTER OVERRIDES (6 New Casters)
  if (idLower.includes('longshot')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 1.95,
      lifeMult: 1.25,
      projectileRadius: 3.4,
      visualShape: 'bolt',
      pierceRemaining: 2,
      isAntiMaterielRail: true,
      muzzleStyle: 'thrust',
      muzzleArcSpan: Math.PI * 0.22,
      muzzleRadius: 20,
    };
  }
  if (idLower.includes('ghost_rail')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 1.85,
      lifeMult: 1.2,
      projectileRadius: 3.0,
      visualShape: 'beam',
      beamLengthPx: 45,
      pierceRemaining: 2,
      isPhaseRail: true,
      muzzleStyle: 'thrust',
      muzzleArcSpan: Math.PI * 0.16,
      muzzleRadius: 18,
    };
  }
  if (idLower.includes('starfall')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 2.0,
      lifeMult: 1.15,
      projectileRadius: 4.0,
      visualShape: 'beam',
      beamLengthPx: 34,
      callOrbitalStrike: true,
      impactAoERadius: 28,
      muzzleStyle: 'shockwave',
      muzzleArcSpan: Math.PI * 0.26,
      muzzleRadius: 18,
    };
  }
  if (idLower.includes('tempest')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.96,
      lifeMult: 1.12,
      projectileRadius: 5.4,
      visualShape: 'bolide',
      lobVz: 24,
      impactAoERadius: 28,
      spawnHazardOnImpact: {
        kind: 'tempest_storm',
        radiusPx: 28,
        durationSec: 2.0,
        damagePerTick: 4,
        tickIntervalSec: 0.4,
        slowMult: 0.78,
        color: '#818cf8',
      },
      muzzleStyle: 'slam',
      muzzleArcSpan: Math.PI * 0.65,
      muzzleRadius: 17,
    };
  }
  if (idLower.includes('siege_mortar')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.92,
      lifeMult: 1.18,
      projectileRadius: 5.8,
      visualShape: 'bolide',
      lobVz: 26,
      impactAoERadius: 32,
      airburstSubCount: 2,
      muzzleStyle: 'slam',
      muzzleArcSpan: Math.PI * 0.72,
      muzzleRadius: 19,
    };
  }
  if (idLower.includes('nova_howitzer')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.68,
      lifeMult: 1.18,
      projectileRadius: 7.2,
      visualShape: 'nova_orb',
      impactAoERadius: 40,
      implosionPullRadiusPx: 62,
      implosionPullStrengthPx: 68,
      muzzleStyle: 'shockwave',
      muzzleArcSpan: Math.PI * 0.85,
      muzzleRadius: 21,
    };
  }

  // 2. BEAM WEAPONS (Beam Caster, Stellar Caster, WZ-800 Arclight, WZ-650 Prism Lance, RS-450 Radiant, CL-700 Sanctifier)
  if (
    ft === 'beam caster' ||
    ft === 'stellar caster' ||
    idLower.includes('arclight') ||
    idLower.includes('prism') ||
    idLower.includes('radiant_projector') ||
    idLower.includes('sanctifier') ||
    idLower.includes('beam')
  ) {
    const isHeavyBeam =
      ft === 'stellar caster' || weightClass === 'heavy' || idLower.includes('arclight');
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: isHeavyBeam ? 1.52 : 1.42,
      lifeMult: 1.15,
      projectileRadius: isHeavyBeam ? 4.4 : 3.4,
      visualShape: 'beam',
      beamLengthPx: isHeavyBeam ? 38 : 30,
      pierceRemaining: isHeavyBeam ? 2 : 1,
      muzzleStyle: 'thrust',
      muzzleArcSpan: Math.PI * 0.2,
      muzzleRadius: isHeavyBeam ? 20 : 17,
    };
  }

  // 3. ARC WEAPONS (Arc Caster, WZ-450 Sparkstrike): Crackling forked electricity that arcs between targets
  if (ft === 'arc caster' || idLower.includes('sparkstrike') || idLower.includes('arc_caster')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 1.18,
      lifeMult: 0.94,
      projectileRadius: 3.0,
      visualShape: 'arc',
      chainCount: 2,
      chainRangePx: 48,
      muzzleStyle: 'claw_bite',
      muzzleArcSpan: Math.PI * 0.48,
      muzzleRadius: 15,
    };
  }

  // 4. WAVE WEAPONS (Wave Caster, CL-500 Absolution, Sanctum Aether Catalyst, Restoration Field): Wide rolling horizontal wave crests
  if (
    ft === 'wave caster' ||
    idLower.includes('wave_caster') ||
    idLower.includes('absolution') ||
    idLower.includes('aether_catalyst') ||
    idLower.includes('restoration_field')
  ) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.96,
      lifeMult: 1.02,
      projectileRadius: 6.8,
      visualShape: 'wave',
      waveSpanPx: 20,
      pierceRemaining: 2,
      muzzleStyle: 'slash',
      muzzleArcSpan: Math.PI * 0.78,
      muzzleRadius: 18,
    };
  }

  // 5. PULSE WEAPONS (Pulse Caster, ARC Conductor, CL-350 Litany): Medium concentric harmonic rings
  if (
    ft === 'pulse caster' ||
    idLower.includes('pulse_caster') ||
    idLower.includes('arc_conductor') ||
    idLower.includes('litany')
  ) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 1.04,
      lifeMult: 1.0,
      projectileRadius: 4.2,
      visualShape: 'pulse',
      muzzleStyle: 'shockwave',
      muzzleArcSpan: Math.PI * 0.45,
      muzzleRadius: 15,
    };
  }

  // 6. NOVA / METEORIC / BLAST CASTERS & GRENADE CANNONS (M-350 Mauler)
  if (ft === 'nova caster' || idLower.includes('nova_caster')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.88,
      lifeMult: 0.98,
      projectileRadius: 6.0,
      visualShape: 'nova_orb',
      impactAoERadius: 30,
      muzzleStyle: 'shockwave',
      muzzleArcSpan: Math.PI * 0.7,
      muzzleRadius: 18,
    };
  }
  if (ft === 'meteoric caster' || idLower.includes('meteoric')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.94,
      lifeMult: 1.15,
      projectileRadius: 5.5,
      visualShape: 'bolide',
      lobVz: 24,
      impactAoERadius: 28,
      muzzleStyle: 'slam',
      muzzleArcSpan: Math.PI * 0.65,
      muzzleRadius: 17,
    };
  }
  if (ft === 'blast caster' || idLower.includes('blast_caster') || idLower.includes('mauler')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.95,
      lifeMult: 0.96,
      projectileRadius: 4.6,
      visualShape: 'blast_shell',
      lobVz: 10,
      impactAoERadius: 25,
      muzzleStyle: 'shockwave',
      muzzleArcSpan: Math.PI * 0.6,
      muzzleRadius: 16,
    };
  }

  // 7. CARRIERS & MUNITIONS & SPECIALIST MAGITECH RANGED WEAPONS
  // 05. Sheaf: Multi-arrow fan spread
  if (ft === 'sheaf' || idLower.includes('sheaf')) {
    return {
      projectilesPerShot: 3,
      spreadAngleRad: 0.2,
      perProjectileDamageMult: 0.38,
      speedMult: 1.02,
      lifeMult: 0.86,
      projectileRadius: 3.0,
      visualShape: 'arrow',
      muzzleStyle: 'volley',
      muzzleArcSpan: Math.PI * 0.62,
      muzzleRadius: 15,
    };
  }
  // 02. Quiver & 03. Yebira: Fletched / whistling arrows
  if (ft === 'quiver' || ft === 'yebira') {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 1.12,
      lifeMult: 1.02,
      projectileRadius: 3.1,
      visualShape: 'arrow',
      muzzleStyle: 'volley',
      muzzleArcSpan: Math.PI * 0.38,
      muzzleRadius: 14,
    };
  }
  // 06. Rack (Ordnance Rack) & LN-1200 Avalanche: Finned rail rockets
  if (ft === 'rack' || idLower.includes('avalanche') || idLower.includes('rocket')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 1.08,
      lifeMult: 1.12,
      projectileRadius: 4.5,
      visualShape: 'rocket',
      lobVz: 6,
      impactAoERadius: 26,
      muzzleStyle: 'slam',
      muzzleArcSpan: Math.PI * 0.52,
      muzzleRadius: 16,
    };
  }
  // 04. Battery & LG-950 Tomahawk: Soft-lock homing micro-munitions / missiles
  if (ft === 'battery' || idLower.includes('tomahawk') || idLower.includes('battery')) {
    const isMissile = idLower.includes('tomahawk');
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 1.06,
      lifeMult: 1.14,
      projectileRadius: isMissile ? 4.2 : 3.8,
      visualShape: isMissile ? 'rocket' : 'pulse',
      homingStrength: 2.8,
      impactAoERadius: isMissile ? 22 : undefined,
      muzzleStyle: 'volley',
      muzzleArcSpan: Math.PI * 0.42,
      muzzleRadius: 15,
    };
  }
  // 07. Plumbata: Weighted high-angle plunging darts
  if (ft === 'plumbata' || idLower.includes('plumbata')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.96,
      lifeMult: 1.06,
      projectileRadius: 2.8,
      visualShape: 'dart',
      lobVz: 18,
      impactAoERadius: 16,
      muzzleStyle: 'thrust',
      muzzleArcSpan: Math.PI * 0.36,
      muzzleRadius: 14,
    };
  }
  // 08. Kaad: Weighted talisman-cord lash wave
  if (ft === 'kaad' || idLower.includes('kaad')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.92,
      lifeMult: 0.58,
      projectileRadius: 5.4,
      visualShape: 'cord_whip',
      waveSpanPx: 16,
      pierceRemaining: 1,
      muzzleStyle: 'slash',
      muzzleArcSpan: Math.PI * 0.72,
      muzzleRadius: 16,
    };
  }
  // 09. Pangao: Alchemist satchel volatile fire-flasks
  if (ft === 'pangao' || idLower.includes('pangao')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 0.92,
      lifeMult: 1.05,
      projectileRadius: 4.8,
      visualShape: 'blast_shell',
      lobVz: 18,
      impactAoERadius: 26,
      muzzleStyle: 'slam',
      muzzleArcSpan: Math.PI * 0.55,
      muzzleRadius: 15,
    };
  }
  // M-450 Pilum (Heavy Ballista): Shock-core javelins
  if (idLower.includes('pilum') || idLower.includes('ballista')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 1.24,
      lifeMult: 1.15,
      projectileRadius: 4.4,
      visualShape: 'javelin',
      pierceRemaining: 1,
      muzzleStyle: 'thrust',
      muzzleArcSpan: Math.PI * 0.3,
      muzzleRadius: 18,
    };
  }
  // 01. Bandolier: Quick-toss percussion cartridges / throwing knives
  if (ft === 'bandolier' || idLower.includes('bandolier')) {
    return {
      projectilesPerShot: 1,
      spreadAngleRad: 0,
      perProjectileDamageMult: 1.0,
      speedMult: 1.15,
      lifeMult: 0.88,
      projectileRadius: 2.6,
      visualShape: 'dart',
      muzzleStyle: 'volley',
      muzzleArcSpan: Math.PI * 0.35,
      muzzleRadius: 13,
    };
  }

  // 8. BOLT WEAPONS (Bolt Caster, N-55 Gladius, B-25 Brushcutter, SV-12 Viper, SV-18 Serpent, SR-440 Shadowfang, M-300 Hasta)
  // Compact, tight, high-velocity needle/bolt silhouette (Radius 2.1–2.6: strictly smaller than Pulses 4.2 and Waves 6.8)
  const boltRadius =
    weightClass === 'light' ? 2.1 : weightClass === 'heavy' || idLower.includes('shadowfang') ? 2.6 : 2.3;
  return {
    projectilesPerShot: 1,
    spreadAngleRad: 0,
    perProjectileDamageMult: 1.0,
    speedMult: idLower.includes('shadowfang') ? 1.38 : 1.22,
    lifeMult: 1.0,
    projectileRadius: boltRadius,
    visualShape: 'bolt',
    pierceRemaining: idLower.includes('shadowfang') ? 1 : 0,
    muzzleStyle: 'volley',
    muzzleArcSpan: Math.PI * 0.3,
    muzzleRadius: 12,
  };
}

/**
 * Normalizes a combo step array so the average `damageMult` across the sequence equals `1.00`,
 * ensuring that `shotsPerChain * damagePerShot` exactly equals the weapon's BCU chain budget.
 */
function normalizeComboStepDamageMultipliers(steps: MeleeComboStepSpec[]): MeleeComboStepSpec[] {
  if (steps.length === 0) return steps;
  const avg = steps.reduce((acc, s) => acc + s.damageMult, 0) / steps.length;
  if (avg <= 0) return steps;
  return steps.map((s, idx) => ({
    ...s,
    stepIndex: idx,
    damageMult: Number((s.damageMult / avg).toFixed(2)),
  }));
}

/**
 * Generates a functional-type-specific, reload-free melee/shield combo sequence (`2–5` steps)
 * for all 72 Customizable functional weapon types and 29 Magitech weapons, matching each weapon's
 * authored Action 1 description and deliberate tempo (`Light = 0.35s`, `Medium = 0.45s`, `Heavy = 0.59s`).
 */
export function buildWeaponUniqueComboSequence(
  weaponId: string,
  category: WeaponCategory,
  functionalType: string,
  _weightClass: WeaponWeightClass,
  baseRange: number,
  stepBaseSec: number,
  minFloorSec: number,
  maxCapSec: number
): MeleeComboStepSpec[] {
  const r = Math.max(20, baseRange || 26);
  const makeTimings = (paceMult: number = 1.0, tellRatio: number = 0.35) => {
    const total = Math.max(minFloorSec, Math.min(maxCapSec, stepBaseSec * paceMult));
    const tellDurationSec = Number((total * tellRatio).toFixed(2));
    const actionDurationSec = Number((total - tellDurationSec).toFixed(2));
    return { tellDurationSec, actionDurationSec };
  };

  const ft = functionalType.toLowerCase();
  void weaponId;

  // ==========================================================================
  // CATEGORY 1: SHIELDS (01–09)
  // ==========================================================================
  if (category === 'Shields') {
    // 01. Buckler: Fast 3-step fist-boss jab -> binding rim hook -> knuckle counter-bash
    if (ft === 'buckler') {
      return normalizeComboStepDamageMultipliers([
        {
          stepIndex: 0,
          label: 'Fist-Boss Jab',
          style: 'thrust',
          arcSpan: Math.PI * 0.32,
          radius: r,
          length: r + 3,
          width: 11,
          damageMult: 0.88,
          ...makeTimings(0.88, 0.32),
          flipDir: false,
          knockbackScale: 0.85,
        },
        {
          stepIndex: 1,
          label: 'Binding Rim Hook',
          style: 'slash',
          arcSpan: Math.PI * 0.62,
          radius: r + 1,
          width: 13,
          damageMult: 0.98,
          ...makeTimings(0.94),
          flipDir: true,
          knockbackScale: 0.95,
        },
        {
          stepIndex: 2,
          label: 'Knuckle-Boss Counter Bash',
          style: 'bash',
          arcSpan: Math.PI * 0.7,
          radius: r + 3,
          width: 16,
          damageMult: 1.14,
          ...makeTimings(1.06),
          flipDir: false,
          extraArmorDent: 3,
          knockbackScale: 1.25,
        },
      ]);
    }

    // 03. Tower & 05. Scutum: Heavy 2-to-3 step hydraulic wall press -> spiked drop / legion punch
    if (ft === 'tower' || ft === 'scutum') {
      const isTower = ft === 'tower';
      if (isTower) {
        return normalizeComboStepDamageMultipliers([
          {
            stepIndex: 0,
            label: 'Hydraulic Wall Press',
            style: 'bash',
            arcSpan: Math.PI * 0.72,
            radius: r,
            width: 20,
            damageMult: 0.9,
            ...makeTimings(1.05, 0.38),
            flipDir: false,
            extraArmorDent: 3,
            knockbackScale: 1.25,
          },
          {
            stepIndex: 1,
            label: 'Bulkhead Fortress Crush',
            style: 'slam',
            arcSpan: Math.PI * 0.88,
            radius: r + 4,
            length: 16,
            width: 22,
            damageMult: 1.1,
            ...makeTimings(1.2, 0.4),
            flipDir: false,
            extraArmorDent: 5,
            knockbackScale: 1.5,
          },
        ]);
      }
      return normalizeComboStepDamageMultipliers([
        {
          stepIndex: 0,
          label: 'Curved Boss Punch',
          style: 'bash',
          arcSpan: Math.PI * 0.64,
          radius: r,
          width: 18,
          damageMult: 0.88,
          ...makeTimings(0.98),
          flipDir: false,
          knockbackScale: 1.1,
        },
        {
          stepIndex: 1,
          label: 'Legion Rim Check',
          style: 'bash',
          arcSpan: Math.PI * 0.74,
          radius: r + 2,
          width: 19,
          damageMult: 1.0,
          ...makeTimings(1.04),
          flipDir: true,
          knockbackScale: 1.2,
        },
        {
          stepIndex: 2,
          label: 'Testudo Wall Slam',
          style: 'slam',
          arcSpan: Math.PI * 0.84,
          radius: r + 4,
          length: 15,
          width: 21,
          damageMult: 1.12,
          ...makeTimings(1.16),
          flipDir: false,
          extraArmorDent: 4,
          knockbackScale: 1.4,
        },
      ]);
    }

    // 06. Disc, 07. Rhom, 08. Corona, 09. Mote: Agile / Energy Rim Slash -> Gyro Spin -> Pulse Slam
    if (ft === 'disc' || ft === 'rhom' || ft === 'corona' || ft === 'mote') {
      return normalizeComboStepDamageMultipliers([
        {
          stepIndex: 0,
          label: ft === 'rhom' ? 'Diamond Point Check' : 'Sharpened Rim Slice',
          style: ft === 'rhom' ? 'thrust' : 'slash',
          arcSpan: ft === 'rhom' ? Math.PI * 0.34 : Math.PI * 0.68,
          radius: r,
          length: ft === 'rhom' ? r + 4 : undefined,
          width: 13,
          damageMult: 0.88,
          ...makeTimings(0.92),
          flipDir: false,
        },
        {
          stepIndex: 1,
          label: ft === 'corona' ? 'Solar Halo Sweep' : 'Rotary Edge Backslash',
          style: 'slash',
          arcSpan: Math.PI * 0.78,
          radius: r + 2,
          width: 15,
          damageMult: 1.0,
          ...makeTimings(0.98),
          flipDir: true,
        },
        {
          stepIndex: 2,
          label: ft === 'mote' ? 'Hard-Light Projection Burst' : 'Gyro Rim Discharge',
          style: 'shockwave',
          arcSpan: Math.PI * 0.92,
          radius: r + 4,
          width: 18,
          damageMult: 1.12,
          ...makeTimings(1.1),
          flipDir: false,
          extraArmorDent: 3,
          knockbackScale: 1.2,
        },
      ]);
    }

    // 02. Heater, 04. Norman, and Magitech Shields
    return normalizeComboStepDamageMultipliers([
      {
        stepIndex: 0,
        label: ft === 'norman' ? 'Kite Rim Sweep' : 'Angled Plate Bash',
        style: 'bash',
        arcSpan: Math.PI * 0.6,
        radius: r,
        width: 15,
        damageMult: 0.88,
        ...makeTimings(0.95),
        flipDir: false,
        knockbackScale: 0.9,
      },
      {
        stepIndex: 1,
        label: ft === 'norman' ? 'Tapered Tail Pin' : 'Lower Wedge Thrust',
        style: 'thrust',
        arcSpan: Math.PI * 0.34,
        radius: r + 3,
        length: r + 4,
        width: 13,
        damageMult: 1.0,
        ...makeTimings(1.0),
        flipDir: true,
        knockbackScale: 1.05,
      },
      {
        stepIndex: 2,
        label: 'Vanguard Bulwark Slam',
        style: 'slam',
        arcSpan: Math.PI * 0.82,
        radius: r + 4,
        length: 14,
        width: 19,
        damageMult: 1.12,
        ...makeTimings(1.14),
        flipDir: false,
        extraArmorDent: 4,
        knockbackScale: 1.35,
      },
    ]);
  }

  // Helper: convert exact BCU percentage splits (summing to 100) into normalized damageMult values
  // whose average across all steps equals 1.00, while enforcing `tell + action` tempo bounds.
  const deg = (d: number) => Number(((d * Math.PI) / 180).toFixed(4));
  const splitMult = (pct: number, stepCount: number) => Number(((pct * stepCount) / 100).toFixed(3));
  const mk = (
    pcts: readonly number[],
    paceMult: number,
    tellRatio: number,
    stepDefs: Array<Omit<MeleeComboStepSpec, 'stepIndex' | 'damageMult' | 'tellDurationSec' | 'actionDurationSec'> & { pace?: number; tell?: number }>
  ): MeleeComboStepSpec[] => {
    const n = stepDefs.length;
    return normalizeComboStepDamageMultipliers(
      stepDefs.map((s, idx) => {
        const { pace, tell, ...rest } = s;
        return {
          stepIndex: idx,
          ...rest,
          damageMult: splitMult(pcts[idx] ?? 100 / n, n),
          ...makeTimings(pace ?? paceMult, tell ?? tellRatio),
        };
      })
    );
  };

  // ==========================================================================
  // CATEGORY 4: SPEARS (01–09) — Unrivaled Melee Reach (Hard floor >= 40)
  // ==========================================================================
  if (category === 'Spears') {
    const sr = Math.max(40, r);

    if (ft === 'short spear') {
      return mk([20, 22, 24, 34], 0.94, 0.31, [
        { label: 'Skirmish Lead Thrust', style: 'thrust', arcSpan: deg(45), radius: sr, length: sr + 2, width: 10 },
        { label: 'Quick Follow Thrust', style: 'thrust', arcSpan: deg(45), radius: sr + 1, length: sr + 3, width: 10, flipDir: true },
        { label: 'Shaft Sweep Cut', style: 'slash', arcSpan: deg(68), radius: Math.round(sr * 0.9), width: 12 },
        { label: 'Finishing Snap Thrust', style: 'thrust', arcSpan: deg(45), radius: sr + 4, length: sr + 6, width: 11, extraArmorDent: 2, knockbackScale: 1.15 },
      ]);
    }
    if (ft === 'winged spear') {
      return mk([28, 30, 42], 1.0, 0.34, [
        { label: 'Lugged Lead Thrust', style: 'thrust', arcSpan: deg(45), radius: sr, length: sr + 3, width: 11 },
        { label: 'Cross-Lug Drive Thrust', style: 'thrust', arcSpan: deg(45), radius: sr + 2, length: sr + 5, width: 11, flipDir: true },
        { label: 'Winged Lug Chop', style: 'chop', arcSpan: deg(60), radius: sr + 1, width: 14, extraArmorDent: 3, knockbackScale: 1.2 },
      ]);
    }
    if (ft === 'javelin') {
      return mk([28, 30, 42], 0.92, 0.3, [
        { label: 'Darting Point Thrust', style: 'thrust', arcSpan: deg(40), radius: sr, length: sr + 3, width: 9 },
        { label: 'Agile Slashing Check', style: 'slash', arcSpan: deg(60), radius: Math.round(sr * 0.88), width: 11, flipDir: true },
        { label: 'Skirmish Pin Thrust', style: 'thrust', arcSpan: deg(40), radius: sr + 4, length: sr + 6, width: 10, extraArmorDent: 2, knockbackScale: 1.1 },
      ]);
    }
    if (ft === 'spetum') {
      return mk([26, 32, 42], 1.0, 0.35, [
        { label: 'Trident-Point Thrust', style: 'thrust', arcSpan: deg(60), radius: sr, length: sr + 4, width: 12 },
        { label: 'Flared Crescent Hook-Chop', style: 'chop', arcSpan: deg(70), radius: sr + 1, width: 15, flipDir: true, extraArmorDent: 3 },
        { label: 'Forked Reach Impale', style: 'thrust', arcSpan: deg(60), radius: sr + 5, length: sr + 7, width: 13, extraArmorDent: 3, knockbackScale: 1.2 },
      ]);
    }
    if (ft === 'broad spear') {
      return mk([26, 30, 44], 1.02, 0.35, [
        { label: 'Broad-Head Thrust', style: 'thrust', arcSpan: deg(65), radius: sr, length: sr + 3, width: 13 },
        { label: 'Leaf-Blade Wide Slash', style: 'slash', arcSpan: deg(78), radius: sr + 1, width: 15, flipDir: true, extraArmorDent: 2 },
        { label: 'Heavy Skewering Thrust', style: 'thrust', arcSpan: deg(65), radius: sr + 5, length: sr + 7, width: 14, extraArmorDent: 4, knockbackScale: 1.25 },
      ]);
    }
    if (ft === 'partisan') {
      return mk([20, 24, 24, 32], 0.98, 0.34, [
        { label: 'Guard-Point Thrust', style: 'thrust', arcSpan: deg(55), radius: sr, length: sr + 3, width: 12 },
        { label: 'Basal-Flange Sweep', style: 'slash', arcSpan: deg(75), radius: sr + 1, width: 14, flipDir: true },
        { label: 'Advancing Line Thrust', style: 'thrust', arcSpan: deg(55), radius: sr + 3, length: sr + 5, width: 12 },
        { label: 'Wide Guard-Wing Slash', style: 'slash', arcSpan: deg(75), radius: sr + 2, width: 15, flipDir: true, extraArmorDent: 3, knockbackScale: 1.15 },
      ]);
    }
    if (ft === 'pike') {
      // Zero slashes strictly enforced
      return mk([42, 58], 1.08, 0.38, [
        { label: 'Formation Set Thrust', style: 'thrust', arcSpan: deg(30), radius: Math.max(46, sr), length: Math.max(49, sr + 6), width: 11, extraArmorDent: 3, knockbackScale: 1.25 },
        { label: 'Deep-Lane Pike Impale', style: 'thrust', arcSpan: deg(30), radius: Math.max(48, sr + 4), length: Math.max(52, sr + 10), width: 12, extraArmorDent: 5, knockbackScale: 1.45 },
      ]);
    }
    if (ft === 'boar spear') {
      return mk([40, 60], 1.04, 0.36, [
        { label: 'Cross-Stop Thrust', style: 'thrust', arcSpan: deg(50), radius: sr, length: sr + 4, width: 12, extraArmorDent: 3, knockbackScale: 1.35 },
        { label: 'Stop-Bar Overhead Chop', style: 'chop', arcSpan: deg(62), radius: sr + 2, width: 16, flipDir: true, extraArmorDent: 5, knockbackScale: 1.45 },
      ]);
    }
    // Lance — Zero slashes strictly enforced
    return mk([38, 62], 1.1, 0.39, [
      { label: 'Couched Line Thrust', style: 'thrust', arcSpan: deg(30), radius: Math.max(46, sr), length: Math.max(50, sr + 6), width: 13, extraArmorDent: 4, knockbackScale: 1.35 },
      { label: 'Full-Tilt Couched Drive', style: 'thrust', arcSpan: deg(30), radius: Math.max(49, sr + 5), length: Math.max(54, sr + 11), width: 15, extraArmorDent: 6, knockbackScale: 1.55 },
    ]);
  }

  // ==========================================================================
  // CATEGORY 5: IMPACT & AXES (01–09) — Slow, Purposeful Opportunity Creators
  // ==========================================================================
  if (category === 'Impact & Axes') {
    if (ft === 'cudgel') {
      return mk([20, 22, 24, 34], 0.96, 0.36, [
        { label: 'Banded Club Bash', style: 'bash', arcSpan: deg(75), radius: r, width: 15, extraArmorDent: 2, knockbackScale: 1.1 },
        { label: 'Forehand Cudgel Chop', style: 'chop', arcSpan: deg(75), radius: r + 1, width: 14, flipDir: true, extraArmorDent: 2 },
        { label: 'Rattling Backhand Bash', style: 'bash', arcSpan: deg(75), radius: r + 1, width: 15, extraArmorDent: 3, knockbackScale: 1.2 },
        { label: 'Crown-Crack Chop', style: 'chop', arcSpan: deg(75), radius: r + 3, width: 16, flipDir: true, extraArmorDent: 4, knockbackScale: 1.3 },
      ]);
    }
    if (ft === 'mace') {
      return mk([28, 30, 42], 1.04, 0.38, [
        { label: 'Flanged Forehand Chop', style: 'chop', arcSpan: deg(85), radius: r, width: 15, extraArmorDent: 3 },
        { label: 'Concussive Rim Bash', style: 'bash', arcSpan: deg(85), radius: r + 1, width: 17, flipDir: true, extraArmorDent: 4, knockbackScale: 1.25 },
        { label: 'Plate-Dent Flanged Chop', style: 'chop', arcSpan: deg(85), radius: r + 3, width: 18, extraArmorDent: 6, knockbackScale: 1.4 },
      ]);
    }
    if (ft === 'spike') {
      return mk([28, 30, 42], 1.04, 0.38, [
        { label: 'Pick-Point Chop', style: 'chop', arcSpan: deg(60), radius: r, width: 12, extraArmorDent: 4 },
        { label: 'Armor-Seam Back Chop', style: 'chop', arcSpan: deg(60), radius: r + 1, width: 12, flipDir: true, extraArmorDent: 5 },
        { label: 'Bec-de-Corbin Drive Thrust', style: 'thrust', arcSpan: deg(48), radius: r + 4, length: r + 6, width: 11, extraArmorDent: 6, knockbackScale: 1.3 },
      ]);
    }
    if (ft === 'hammer') {
      return mk([26, 30, 44], 1.05, 0.39, [
        { label: 'War-Hammer Chop', style: 'chop', arcSpan: deg(80), radius: r, width: 16, extraArmorDent: 4 },
        { label: 'Square-Face Bash', style: 'bash', arcSpan: deg(80), radius: r + 1, width: 17, flipDir: true, extraArmorDent: 5, knockbackScale: 1.35 },
        { label: 'Anvil-Face Overhead Chop', style: 'chop', arcSpan: deg(80), radius: r + 3, width: 19, extraArmorDent: 7, knockbackScale: 1.5 },
      ]);
    }
    if (ft === 'mallet') {
      return mk([42, 58], 1.14, 0.42, [
        { label: 'Great-Maul Shove Bash', style: 'bash', arcSpan: deg(95), radius: r, width: 20, extraArmorDent: 5, knockbackScale: 1.45 },
        { label: 'Seismic Maul Slam Chop', style: 'chop', arcSpan: deg(95), radius: r + 4, width: 22, flipDir: true, extraArmorDent: 8, knockbackScale: 1.65 },
      ]);
    }
    if (ft === 'tomahawk') {
      return mk([20, 22, 24, 34], 0.94, 0.34, [
        { label: 'Hatchet Snap Chop', style: 'chop', arcSpan: deg(85), radius: r, width: 13, extraArmorDent: 2 },
        { label: 'Side-Draw Slash', style: 'slash', arcSpan: deg(85), radius: r + 1, width: 13, flipDir: true },
        { label: 'Beard-Hook Chop', style: 'chop', arcSpan: deg(85), radius: r + 1, width: 14, extraArmorDent: 3 },
        { label: 'Raider Hew Chop', style: 'chop', arcSpan: deg(85), radius: r + 3, width: 15, flipDir: true, extraArmorDent: 4, knockbackScale: 1.25 },
      ]);
    }
    if (ft === 'parashu') {
      return mk([26, 32, 42], 1.04, 0.38, [
        { label: 'Crescent Hew Chop', style: 'chop', arcSpan: deg(105), radius: r, width: 15, extraArmorDent: 3 },
        { label: 'Sweeping Rim Slash', style: 'slash', arcSpan: deg(105), radius: r + 2, width: 15, flipDir: true, extraArmorDent: 3 },
        { label: 'Broad-Crescent Chop', style: 'chop', arcSpan: deg(105), radius: r + 3, width: 17, extraArmorDent: 5, knockbackScale: 1.35 },
      ]);
    }
    if (ft === 'labrys') {
      return mk([28, 30, 42], 1.1, 0.4, [
        { label: 'Leading-Bit Chop', style: 'chop', arcSpan: deg(125), radius: r, width: 18, extraArmorDent: 4 },
        { label: 'Return-Bit Slash', style: 'slash', arcSpan: deg(125), radius: r + 2, width: 18, flipDir: true, extraArmorDent: 4 },
        { label: 'Twin-Bit Whirlwind', style: 'whirlwind', arcSpan: deg(300), radius: r + 4, width: 20, extraArmorDent: 6, knockbackScale: 1.5 },
      ]);
    }
    // Battle Axe
    return mk([40, 60], 1.12, 0.42, [
      { label: 'Shield-Split Lead Chop', style: 'chop', arcSpan: deg(105), radius: r, width: 18, extraArmorDent: 5, knockbackScale: 1.35 },
      { label: 'Executioner Axe Chop', style: 'chop', arcSpan: deg(105), radius: r + 4, width: 20, flipDir: true, extraArmorDent: 7, knockbackScale: 1.55 },
    ]);
  }

  // ==========================================================================
  // CATEGORY 6: BLADES: CURVED (01–09) — Fluid Combos & Multi-Hit
  // ==========================================================================
  if (category === 'Blades: Curved') {
    if (ft === 'wakizashi') {
      return mk([16, 16, 18, 20, 30], 0.86, 0.28, [
        { label: 'Draw Slash', style: 'slash', arcSpan: deg(65), radius: r, width: 11 },
        { label: 'Intercept Thrust', style: 'thrust', arcSpan: deg(42), radius: r + 2, length: r + 4, width: 10, flipDir: true },
        { label: 'Return Slash', style: 'slash', arcSpan: deg(65), radius: r + 1, width: 11 },
        { label: 'Cross Slash', style: 'slash', arcSpan: deg(68), radius: r + 1, width: 12, flipDir: true },
        { label: 'Finishing Seam Thrust', style: 'thrust', arcSpan: deg(45), radius: r + 4, length: r + 6, width: 11, extraArmorDent: 2 },
      ]);
    }
    if (ft === 'katana') {
      return mk([20, 22, 24, 34], 0.9, 0.3, [
        { label: 'Step-In Draw Slash', style: 'slash', arcSpan: deg(80), radius: r, width: 12 },
        { label: 'Flowing Return Slash', style: 'slash', arcSpan: deg(80), radius: r + 1, width: 12, flipDir: true },
        { label: 'Draw-Line Thrust', style: 'thrust', arcSpan: deg(44), radius: r + 4, length: r + 6, width: 11 },
        { label: 'Severing Arc Slash', style: 'slash', arcSpan: deg(88), radius: r + 3, width: 14, flipDir: true, extraArmorDent: 3, knockbackScale: 1.15 },
      ]);
    }
    if (ft === 'khopesh') {
      return mk([28, 30, 42], 0.92, 0.31, [
        { label: 'Sickle Hook-Chop', style: 'chop', arcSpan: deg(95), radius: r, width: 13, extraArmorDent: 2 },
        { label: 'Inner-Edge Guard Chop', style: 'chop', arcSpan: deg(95), radius: r + 1, width: 14, flipDir: true, extraArmorDent: 3 },
        { label: 'Sweeping Khopesh Slash', style: 'slash', arcSpan: deg(100), radius: r + 3, width: 15, extraArmorDent: 3, knockbackScale: 1.15 },
      ]);
    }
    if (ft === 'shotel') {
      return mk([20, 22, 24, 34], 0.9, 0.3, [
        { label: 'Crescent Wrap Slash', style: 'slash', arcSpan: deg(110), radius: r, width: 12 },
        { label: 'Outer-Arc Hook Chop', style: 'chop', arcSpan: deg(110), radius: r + 1, width: 13, flipDir: true, extraArmorDent: 2 },
        { label: 'Inner-Edge Hook Chop', style: 'chop', arcSpan: deg(110), radius: r + 2, width: 13, extraArmorDent: 3 },
        { label: 'Reaping Crescent Chop', style: 'chop', arcSpan: deg(112), radius: r + 3, width: 14, flipDir: true, extraArmorDent: 3, knockbackScale: 1.15 },
      ]);
    }
    if (ft === 'odachi') {
      return mk([26, 30, 44], 1.0, 0.34, [
        { label: 'Centrifugal Lead Slash', style: 'slash', arcSpan: deg(130), radius: r, width: 17, extraArmorDent: 2 },
        { label: 'Sweeping Return Slash', style: 'slash', arcSpan: deg(130), radius: r + 2, width: 18, flipDir: true, extraArmorDent: 3 },
        { label: 'Heavy Step-In Chop', style: 'chop', arcSpan: deg(130), radius: r + 4, width: 20, extraArmorDent: 5, knockbackScale: 1.35 },
      ]);
    }
    if (ft === 'kilij') {
      return mk([24, 32, 44], 0.94, 0.32, [
        { label: 'Cavalry Curve Slash', style: 'slash', arcSpan: deg(105), radius: r, width: 13 },
        { label: 'Yelman Hook Chop', style: 'chop', arcSpan: deg(105), radius: r + 1, width: 14, flipDir: true, extraArmorDent: 3 },
        { label: 'Rising Sabre Slash', style: 'slash', arcSpan: deg(108), radius: r + 3, width: 15, extraArmorDent: 3, knockbackScale: 1.2 },
      ]);
    }
    if (ft === 'falx') {
      return mk([40, 60], 0.98, 0.34, [
        { label: 'Ripper Hook-Chop', style: 'chop', arcSpan: deg(90), radius: r, width: 15, extraArmorDent: 4, knockbackScale: 1.1 },
        { label: 'Deep Scythe Hook-Chop', style: 'chop', arcSpan: deg(90), radius: r + 3, width: 17, flipDir: true, extraArmorDent: 6, knockbackScale: 1.35 },
      ]);
    }
    if (ft === 'dao') {
      return mk([20, 22, 24, 34], 0.93, 0.32, [
        { label: 'Broad Cleave Slash', style: 'slash', arcSpan: deg(115), radius: r, width: 13 },
        { label: 'Stepping Chop', style: 'chop', arcSpan: deg(115), radius: r + 1, width: 14, flipDir: true, extraArmorDent: 2 },
        { label: 'Marching Slash', style: 'slash', arcSpan: deg(115), radius: r + 2, width: 14 },
        { label: 'Ox-Tail Whirlwind', style: 'whirlwind', arcSpan: deg(285), radius: r + 3, width: 16, extraArmorDent: 3, knockbackScale: 1.25 },
      ]);
    }
    // Dadao
    return mk([42, 58], 1.02, 0.36, [
      { label: 'Execution Cleaver Chop', style: 'chop', arcSpan: deg(125), radius: r, width: 18, extraArmorDent: 4, knockbackScale: 1.25 },
      { label: 'Grounded Cleaver Whirlwind', style: 'whirlwind', arcSpan: deg(300), radius: r + 4, width: 20, extraArmorDent: 6, knockbackScale: 1.45 },
    ]);
  }

  // ==========================================================================
  // CATEGORY 7: BLADES: STRAIGHT (01–09) — Repositioning & Punish
  // ==========================================================================
  if (ft === 'cinquedea') {
    return mk([16, 16, 18, 20, 30], 0.88, 0.3, [
      { label: 'Five-Finger Thrust', style: 'thrust', arcSpan: deg(42), radius: r + 2, length: r + 4, width: 10 },
      { label: 'Broad-Base Slash', style: 'slash', arcSpan: deg(60), radius: r, width: 11, flipDir: true },
      { label: 'Seam-Seeker Thrust', style: 'thrust', arcSpan: deg(42), radius: r + 3, length: r + 5, width: 10 },
      { label: 'Quick Cross Slash', style: 'slash', arcSpan: deg(60), radius: r + 1, width: 11, flipDir: true },
      { label: 'Arterial Vital Thrust', style: 'thrust', arcSpan: deg(45), radius: r + 4, length: r + 7, width: 11, extraArmorDent: 3 },
    ]);
  }
  if (ft === 'spatha') {
    return mk([22, 22, 24, 32], 0.96, 0.33, [
      { label: 'Cavalry Line Slash', style: 'slash', arcSpan: deg(85), radius: r, width: 13 },
      { label: 'Glide Thrust', style: 'thrust', arcSpan: deg(45), radius: r + 4, length: r + 6, width: 11, flipDir: true },
      { label: 'Parallel-Edge Slash', style: 'slash', arcSpan: deg(85), radius: r + 1, width: 13 },
      { label: 'Skewer Finish Thrust', style: 'thrust', arcSpan: deg(48), radius: r + 5, length: r + 8, width: 12, extraArmorDent: 3, knockbackScale: 1.2 },
    ]);
  }
  if (ft === 'falchion') {
    return mk([28, 30, 42], 0.98, 0.34, [
      { label: 'Cleaver-Tip Chop', style: 'chop', arcSpan: deg(95), radius: r, width: 14, extraArmorDent: 2 },
      { label: 'Belly Slash', style: 'slash', arcSpan: deg(95), radius: r + 1, width: 14, flipDir: true },
      { label: 'Heavy Drop Chop', style: 'chop', arcSpan: deg(98), radius: r + 3, width: 16, extraArmorDent: 4, knockbackScale: 1.25 },
    ]);
  }
  if (ft === 'arming sword') {
    return mk([20, 24, 24, 32], 0.96, 0.33, [
      { label: 'Knightly Lead Slash', style: 'slash', arcSpan: deg(85), radius: r, width: 13 },
      { label: 'Cruciform Thrust', style: 'thrust', arcSpan: deg(45), radius: r + 4, length: r + 6, width: 11, flipDir: true },
      { label: 'Return Ward Slash', style: 'slash', arcSpan: deg(85), radius: r + 1, width: 13 },
      { label: 'Pommel-to-Edge Chop', style: 'chop', arcSpan: deg(88), radius: r + 3, width: 15, extraArmorDent: 4, knockbackScale: 1.2 },
    ]);
  }
  if (ft === 'bastard sword') {
    return mk([26, 30, 44], 0.99, 0.35, [
      { label: 'Versatile High Slash', style: 'slash', arcSpan: deg(95), radius: r, width: 14 },
      { label: 'Leverage Thrust', style: 'thrust', arcSpan: deg(46), radius: r + 5, length: r + 7, width: 12, flipDir: true, extraArmorDent: 2 },
      { label: 'Two-Hand Finish Chop', style: 'chop', arcSpan: deg(98), radius: r + 4, width: 16, extraArmorDent: 5, knockbackScale: 1.3 },
    ]);
  }
  if (ft === 'messer') {
    return mk([20, 24, 24, 32], 0.93, 0.32, [
      { label: 'Knuckle-Guard Slash', style: 'slash', arcSpan: deg(90), radius: r, width: 13 },
      { label: 'Nagel Snap Chop', style: 'chop', arcSpan: deg(90), radius: r + 1, width: 14, flipDir: true, extraArmorDent: 2 },
      { label: 'False-Edge Thrust', style: 'thrust', arcSpan: deg(45), radius: r + 3, length: r + 5, width: 11 },
      { label: 'Aggressive Push Slash', style: 'slash', arcSpan: deg(92), radius: r + 3, width: 14, flipDir: true, extraArmorDent: 3, knockbackScale: 1.15 },
    ]);
  }
  if (ft === 'zweihander') {
    return mk([28, 30, 42], 1.04, 0.37, [
      { label: 'Pike-Breaker Sweep Slash', style: 'slash', arcSpan: deg(135), radius: r, width: 17, extraArmorDent: 3 },
      { label: 'Parierhaken Thrust', style: 'thrust', arcSpan: deg(48), radius: r + 5, length: r + 8, width: 14, flipDir: true, extraArmorDent: 4 },
      { label: 'Gassenhauer Whirlwind', style: 'whirlwind', arcSpan: deg(320), radius: r + 4, width: 20, extraArmorDent: 6, knockbackScale: 1.45 },
    ]);
  }
  if (ft === 'flamberge') {
    return mk([26, 30, 44], 1.04, 0.37, [
      { label: 'Wave-Edge Saw Slash', style: 'slash', arcSpan: deg(125), radius: r, width: 17, extraArmorDent: 3 },
      { label: 'Undulating Draw Slash', style: 'slash', arcSpan: deg(125), radius: r + 2, width: 18, flipDir: true, extraArmorDent: 4 },
      { label: 'Serrated Great Chop', style: 'chop', arcSpan: deg(125), radius: r + 4, width: 19, extraArmorDent: 6, knockbackScale: 1.4 },
    ]);
  }
  // Executioner Sword — Zero thrusts strictly enforced
  return mk([42, 58], 1.08, 0.4, [
    { label: 'Flat-Tip Lead Chop', style: 'chop', arcSpan: deg(105), radius: r, width: 19, extraArmorDent: 5, knockbackScale: 1.3 },
    { label: 'Headsman Behead Chop', style: 'chop', arcSpan: deg(105), radius: r + 4, width: 22, flipDir: true, extraArmorDent: 8, knockbackScale: 1.55 },
  ]);
}
