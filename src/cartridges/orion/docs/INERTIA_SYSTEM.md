# PROJECT ORION — INERTIA SYSTEM
### Weight, Momentum, Stability, and Hit Reaction — Simplified Physics Model
*Version: 0.2 | Updated: 2026-12-24 | Status: Implemented (`src/cartridges/orion/systems/inertiaSystem.ts`)*

---

## HOW TO USE THIS DOCUMENT

This document is self-contained. It does not require any other Project Orion file. Section 1 gives the minimum game context needed. Everything else is the inertia system itself.

Scope is **inertia only**: how hits, recoil, and movement state combine to push, stagger, or ignore a mech. Glide handling, the stationary "Anchored" state, stealth, buffs/feats/mods, and hyper armor are explicitly out of scope (see §10).

Every claim carries a source tag. Do not treat PROPOSED material as decided.

---

## STATUS KEY

| Label | Meaning |
|---|---|
| LOCKED | Finalized. Do not revise without explicit design session. |
| PROPOSED | Under discussion. Pending confirmation. |
| DERIVED | Not explicitly decided — inferred from other locked documentation. |
| UNDEFINED | Known gap. Not yet resolved. Blocks dependent systems. |

## SOURCE TAGS

| Tag | Meaning |
|---|---|
| [A] | Stated by the design author in this working session |
| [P1] | Stated in Project Orion documentation (Tier 1 for this project) |
| [PHYS] | Standard classical mechanics, unsourced here (Tier 4 under the author's rubric; every equation is unit-checkable) |
| [INF] | Inferred by the drafting assistant; needs author confirmation |

---

## TABLE OF CONTENTS

1. [Context](#1-context)
2. [Author Design Intent](#2-author-design-intent)
3. [Physics Basis](#3-physics-basis)
4. [Model](#4-model)
5. [Stability](#5-stability)
6. [Charge Modifier and Rock-Paper-Scissors](#6-charge-modifier-and-rock-paper-scissors)
7. [Recoil](#7-recoil)
8. [Player Legibility Requirements](#8-player-legibility-requirements)
9. [Validation Properties](#9-validation-properties)
10. [Parked Items and Known Interactions](#10-parked-items-and-known-interactions)
11. [Open Decisions](#11-open-decisions)
12. [Glossary Candidates](#12-glossary-candidates)

---

## 1. CONTEXT

*DERIVED*

- Project Orion is a mobile isometric magitech mech action game with persistent, MOBA-inspired action combat. [P1]
- PvP and PvE share identical rules. No separate PvP modifiers. (The Unification Law.) [P1]
- Movement is a glide system using latent magic currents. The player does not walk. [A]
- Frames have numeric weight classes in `INERTIA_CONSTANTS.FRAME_WEIGHT_BY_CLASS` (`light: 80`, `medium: 110`, `heavy: 150`, `superheavy: 200`), weapons in `WEAPON_WEIGHT_BY_CLASS` (`light: 18`, `medium: 35`, `heavy: 65`), and projectiles in `PROJECTILE_WEIGHT_BY_CLASS` (`light: 5`, `medium: 11`, `heavy: 24`), with optional per-weapon/per-enemy overrides (`baseAttackWeight`, `baseAttackSpeed`, `projectileWeight`, `baseWeight`, `baseStability`, `commitment`). [P1]
- A Stability stat already exists, defined as "recoil absorption, stagger resistance, recovery from impacts," and described as derived from armor + weight. [P1]
- Damage is a separate system: Base Combat Unit (BCU) = 54 damage per reference weapon chain; frame integrity is 200; armor uses a threshold / rating / durability model. [P1]
- **Inertia must not change damage numbers.** It governs displacement, interruption, and recovery only. This keeps all BCU validation intact. [INF]
- Relevant design laws: every ability has a visible tell (Law 1); CC durations are fixed and identical in PvE and PvP (Law 2); stats are marginal and action is primary (Law 6, PROPOSED). [P1]
- Meta stats are not displayed to the player; only visible state is. [P1]

---

## 2. AUTHOR DESIGN INTENT

*PROPOSED — author-stated*

1. Movement weight and recovery frames are the first systems that give the game a "mech" feel. [A]
2. Heavier frames reach close to the same top speed as lighter ones, but handle worse. [A]
3. Heavier frames suffer less movement restriction while attacking, most noticeably with heavier weapons. This also accounts for recoil. [A]
4. Poise is not wanted as a stat. Pseudo-poise is "weight vs weight." [A]
5. Each attack has a speed and a weight, giving it an inertia. The character also has inertia. [A]
6. Ranged attacks do **not** include shooter weight in outgoing force. If recoil exists, shooter weight is not applicable to the shot. [A]
7. Recoil restriction depends on frame weight: a heavier frame absorbs more. [A]
8. A frame stability value is required. Heavier frames are likely more stable, but this is not guaranteed. A superheavy simply takes a hit better. Spells, skills, and hyper armor may modify this later. [A]
9. A charging heavy gains a resistance modifier. [A]
10. The system should work as "dynamic rock paper scissors." [A]
11. It must be simple enough for a player to understand without learning physics. [A]
12. All values must be modifiable by buffs, feats, mods, and similar sources, because the Marauder lore allows a stationary "doom machine" build. (Hooks only; see §10.) [A]
13. Historic feat tiers do not need to be considered. [A]

---

## 3. PHYSICS BASIS

*DERIVED*

[PHYS] Simplified classical mechanics:

```
momentum        p = m · v
impulse         J = Δp
velocity change Δv = J / m
recoil          Δv_shooter = −(m_projectile · v_projectile) / m_shooter
                (conservation of momentum)
```

Key observation [INF]: one rule, `Δv = J / m`, covers hits, recoil, and knockback.

**Intentional departure from physics [A]:** in real mechanics a defender's own velocity affects only relative velocity and gives no resistance bonus. This system deliberately gives a defender who is charging into a hit a resistance bonus (§6).

Terminology: "weight" in this document means mass.

---

## 4. MODEL

*IMPLEMENTED (`INERTIA_CONSTANTS` in `src/cartridges/orion/systems/inertiaSystem.ts`)*

### Variables & Live Constants

| Symbol | Meaning | Live Value (`INERTIA_CONSTANTS`) |
|---|---|---|
| `m` | Weight of a body or object (frame, attack, projectile) | Frame: `light 80 / medium 110 / heavy 150 / superheavy 200`; Weapon: `light 18 / medium 35 / heavy 65`; Projectile: `light 5 / medium 11 / heavy 24` |
| `v` | Speed along the relevant axis | `REFERENCE_SPEED = 180 px/s` (`OD-INR-01`) |
| `μ` | Forward momentum fraction, `0` to `1`. `μ = clamp(speed_toward_axis / REFERENCE_SPEED, 0, 1)`. Zero when moving away or sideways. | Charge visual threshold: `CHARGE_VISUAL_MU_THRESHOLD = 0.55` |
| `c_atk` | Melee attack commitment factor (`OD-INR-07`) | `COMMITMENT_BY_CLASS`: `poke = 0.35`, `slash = 0.65`, `heavy = 1.0` |
| `S` | Frame stability (§5, `OD-INR-06`) | `max(5, round((frameWeight × 0.35 + armorRating × 0.85 + flat) × mult))` |
| `k1`, `k2` | Tuning constants (`OD-INR-10`) | `K1_DEADBAND = 0.45`, `K2_RECOVERY = 1.25` |

### Equations

```
Defender effective weight
  m_eff = m_defender × (1 + μ_defender)

Melee impulse
  attack_mass_eff = attack_weight + attacker_frame_weight × μ_attacker × c_atk
  J_melee         = attack_mass_eff × attack_speed

Ranged impulse
  J_ranged = projectile_weight × projectile_speed
  (no shooter term)

Hit reaction
  Δv       = J / m_eff
  Δv_eff   = max(0, Δv − k1·S)
  recovery = Δv_eff / (k2·S)   (bounded per band for Law 2 consistency)
  outcome  = band(Δv_eff)   →  none (<= 0.001) | flinch (< 25) | stagger (< 55) | knockback (< 72) | knockdown (>= 72)
```

### Notes

- Both sides of a melee hit use the same shape: a base weight plus a momentum-scaled bonus (`c_atk` scales attacker body mass transfer across `poke 0.35`, `slash 0.65`, and `heavy 1.0`). [INF]
- **Ranged Knockback Reduction & Grounded Knockdown (`LOCKED`)**:
  - Ranged projectile weights (`light: 5`, `medium: 11`, `heavy: 24`) and ranged displacement scaling (`RANGED_DISPLACEMENT_SCALE = 0.42`) are tuned so ranged weapons never push enemies off screen before breaking shields.
  - While a defender's **Layer 1 Shields** (`shields.capacity > 0` or active `basicFieldValue > 0`) hold, physical knockback displacement speed is dampened (`SHIELD_DISPLACEMENT_MULT = 0.35`), grounded knockdowns downgrade to `stagger`, and ranged knockbacks downgrade to `flinch`.
  - Total knockback push speed is capped (`MAX_KNOCKBACK_SPEED_PX = 105`), and excessive effective velocity change (`BAND_KNOCKDOWN_MIN = 72`, or cumulative impulse exceeding the push cap while shields are down) converts excess force into a grounded **Knockdown** state (`outcome = 'knockdown'`, `0.68s–1.05s`, in-place slide `KNOCKDOWN_INPLACE_SPEED_PX = 24`), flooring the target in place rather than launching them across the room.
  - **v2.1 Physical Shield Guard Posture & Stability-Scaled Guard-Break Stun (`LOCKED`)**: Physical Shields (`Buckler`, `Heater`, `Norman`, `Scutum`, `Tower`, plus Legendary `Aegis`) derive **Maximum Guard Posture** (`guardPostureMax = 45 + 1.2 × S + shieldPostureBonus`) and **Guard-Break Stun Duration** (`guardBreakStunSec = clamp(1.60 - 0.015 × S, 0.45, 1.60)`) directly from Frame Stability (`S`), so high-Stability frames absorb heavier guarded impacts before breaking and recover faster if guard-broken.
  - **v2.1.1 Rolling Crowd Control Diminishing Returns (`6.0s` Window, `LOCKED`)**: Hard crowd-control applications (**Stun**, **Knockdown**, **Paralyze**, **Freeze**) on both the player mech and enemies track a rolling **`6.0s` DR window** (`applyHardCrowdControl`): **1st CC = `100%` duration**, **2nd CC within `6.0s` = `50%` duration**, and **3rd CC within `6.0s` = `0%` duration (immune)** while granting a **`3.0s` Unstoppable Grace Window** (`unstoppableTimer = 3.0s`).
  - **v2.1.4 Belldor Enemy Tactical Guard-Breaks & Readable Windup Tells (`LOCKED`)**: All Belldor enemies, elites, Grail Knights, and bosses (`systems/enemyTacticalAI.ts`) share the exact same impulse-momentum, Stability Guard Posture, and `6.0s` rolling CC DR rules as players. High-impulse counter-maneuvers (guard-break slams, shield charges, execution lunges, and energy pulses) telegraph with color-coded tightening ground rings before impact (Law 1), while enemies blocking with Class III Physical Shields render a frontal steel-blue guard arc.
- A restitution (bounce) factor was considered and folded into tuning for simplicity. Whether it should vary per attack remains `OD-INR-08`. [INF]
- **Outcome Band Thresholds (`OD-INR-03` — Implemented):** `none` (`<= 0.001`), `flinch` (`< 25`, recovery `0.08s–0.18s`), `stagger` (`< 55`, recovery `0.24s–0.45s`), `knockback` (`< 72`, recovery `0.48s–0.75s`), `knockdown` (`>= 72`, recovery `0.68s–1.05s`).
- **Recovery Bounding (`OD-INR-09` — Implemented):** Continuous `Δv_eff / (k2·S)` clamped inside each band's Law 2 window so recovery scales smoothly with `S` while staying within predictable PvE/PvP bounds.

---

## 5. STABILITY

*PROPOSED*

`S` is a separate, modifiable value. It is **not** simply frame weight, so that a light frame can be built stable and a heavy frame is only *likely* to be.

| Axis | Controlled by | Effect |
|---|---|---|
| Displacement | Weight (`m`) | How hard the body is pushed |
| Reaction | Stability (`S`) | Whether the body reacts at all, how fast it recovers, Physical Shield Guard Posture capacity (`45 + 1.2·S`), and Guard-Break Stun recovery (`clamp(1.60 - 0.015·S, 0.45, 1.60)`) |

Consequences [INF]:

- A superheavy gets both benefits by default.
- A light frame with high `S` is pushed far but recovers fast.
- A single `S` drives both jobs (deadband and recovery, plus `v2.1` Physical Shield Guard Posture and Guard-Break recovery) via unified constants. Splitting into two values is deferred unless playtesting requires it. [A, decision accepted]

Default derivation (`computeStability` in `inertiaSystem.ts`, `OD-INR-06` implemented): `S = max(5, round((frameWeight × 0.35 + armorRating × 0.85 + stabilityFlat) × stabilityMult))`, incorporating frame plating, armor rating, leg stabilizers, blocking stance, hardware, mods, and feats. [P1]

---

## 6. CHARGE MODIFIER AND ROCK-PAPER-SCISSORS

*PROPOSED — triangle confirmed by author*

The charge bonus is **directional**: it applies only while moving into the incoming hit. A frame fleeing or sidestepping has `μ = 0`. [A, INF]

| Beats | Because | Loses to |
|---|---|---|
| Charging heavy | Small hits fall under the stability deadband and the charge bonus raises `m_eff` | A big slow hit |
| Big slow hit | Enough `J` to overcome the charge bonus | Evasion or sidestep (the hit has a readable tell) |
| Evasion or sidestep | Charge direction is fixed; off-axis, `μ` drops to 0 | Charging heavy |

Triangle: [A]. Mapping onto the equations: [INF].

Caveat [INF]: if `J` were based on relative velocity, a charging defender would take a larger hit and also resist more. To avoid this, `J` uses the attacker's own speed only, and the defender's `μ` carries the entire charge effect.

---

## 7. RECOIL

*PROPOSED*

```
J_recoil          = projectile_weight × projectile_speed
Δv_recoil         = J_recoil / m_shooter_frame
Δv_recoil_eff     = max(0, Δv_recoil − k1·S)
movement_restriction ∝ Δv_recoil_eff / (k2·S)
```

- Uses base frame weight; the charge bonus `μ` is not applied, because there is no incoming hit. [INF]
- Heavier, more stable frames ignore light recoil and recover faster from heavy recoil, producing the author's "less movement restriction while attacking" with no special-case rule. [A, INF]
- **Attack Movement Commitment & `v2.1` Energy Bus Interaction (`LOCKED`)**: During active weapon execution (`attackCommitmentMult` in `playerSystem.ts`), mech glide velocity is throttled by weapon class and weight (`0.20×–0.36×` during melee windup/swing, `0.32×–0.48×` during ranged fire, `0.45×` while drawing a bow, `0.68×` while reloading, and `0.55×` while holding guard), and continuous booster sprinting (`18 E/s` channel draw) is suppressed until the strike or cast finishes or if a `0-Energy` power-trip lockout (`0.45s`) occurs.

---

## 8. PLAYER LEGIBILITY REQUIREMENTS

*PROPOSED*

The player should be able to learn three rules from play, with no numbers shown:

1. Charging makes you hard to push.
2. Big slow hits break a charge.
3. Sidestepping beats a charge.

This requires [INF]:

- Distinct visible outcomes for shrugged-off (`none`), `flinch`, `stagger`, `knockback`, and grounded `knockdown`.
- A visible charge state (`μ >= 0.55`), so a mid-charge heavy can be recognized.
- Compact outcome bands (`4` reaction states plus `"none"`).

---

## 9. VALIDATION PROPERTIES

*PROPOSED*

Any implementation or tuning pass must satisfy:

1. Heavier defender → smaller `Δv`, all else equal.
2. Higher `S` → smaller `Δv_eff` and shorter recovery.
3. Defender moving toward the hit → larger `m_eff`.
4. Defender moving away or sideways → no charge bonus.
5. Larger `attack_weight × attack_speed` → larger `J`; values must exist where a big slow hit overcomes a charging heavy.
6. Ranged `J` is independent of shooter weight.
7. Recoil effect decreases as frame weight and `S` increase.
8. Inertia never alters damage dealt or taken.
9. Identical behavior in PvP and PvE.

---

## 10. PARKED ITEMS AND KNOWN INTERACTIONS

*DERIVED — for later sessions; not part of this system*

Parked by author: glide top speed and handling, the stationary "Anchored" state (to be unlocked by a feat, open to any frame), stealth, buff/feat/mod stacking rules, hyper armor.

Known interactions with existing documentation [P1]:

- **Stealth:** the stealth rule is written in terms of "walk speed," which has no meaning under glide movement.
- **Load penalties:** the current load penalty table uses flat mobility percentages; it needs review against the weight model.
- **Stagger and CC immunity feats:** currently binary immunity; they would become modifiers on this model.
- **"Anchored":** used in existing feat text but not defined in the glossary.
- **Enemy attacks:** `resolveEnemyInertiaProfile()` assigns explicit weight, stability, attack weight, attack speed, commitment, and projectile weight profiles across every Belldor enemy and boss archetype (with optional `EnemyDefinition` overrides):

### 10.1 Live Enemy & Boss Inertia Profiles (`resolveEnemyInertiaProfile` in `systems/inertiaSystem.ts`)

| Archetype (`type`) | Role / Tier | Base Weight (`m`) | Armor Rating | Boss Flat `S` | Base Stability (`S`) | Attack Weight | Attack Speed | Commitment (`c_atk`) | Proj. Weight |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `bog_crawler` | Mire Skirmisher | `75` | `2` | `+0` | `28` | `20` | `115` | `0.55` | `18` |
| `orc_scout` | Ranged Outrider | `90` | `1` | `+0` | `32` | `22` | `120` | `0.50` | `16` |
| `orc_warrior` | Heavy Keshig Brawler | `185` | `4` | *(def override)* | `72` | `68` | `158` | `1.00` | `18` |
| `camelot_knight` | `24×24` Phalanx Knight (Percival Line) | `162` | `4` | *(def override)* | `66` | `54` | `146` | `0.92` | `18` |
| `camelot_duelist_knight` | `24×24` Duelist Knight (Tristan Line) | `138` | `4` | *(def override)* | `58` | `48` | `162` | `0.85` | `26` |
| `camelot_siege_knight` | `24×24` Siege Knight (Bors Line) | `168` | `5` | *(def override)* | `68` | `60` | `148` | `0.95` | `18` |
| `bedivere_knight` | Grail Boss (Camelot Cataphract · `1,-1` / `bedivere_instance`) | `168` | `6` | `+10` | `74` | `60` | `168` | `0.92` | `30` |
| `percival_knight` | Grail Boss (Phalanx Guardian) | `195` | `6` | `+14` | `87` | `66` | `160` | `1.00` | `18` |
| `tristan_knight` | Grail Boss (Dawnblade Duelist) | `160` | `5` | `+10` | `70` | `58` | `172` | `0.90` | `32` |
| `bors_knight` | Grail Boss (Siege Bulwark · Base / Enraged) | `185` | `6` | `+14` | `84` | `72` / `84` | `164` / `182` | `1.00` | `18` |
| `bog_wurm` | Wetland Ambush Mob | `145` | `3` | `+0` | `53` | `50` | `142` | `0.80` | `24` |
| `bog_wurm_queen` | Reliquary / Crypt Mini-Boss | `215` | `5` | `+12` | `92` | `76` | `162` | `0.95` | `36` |
| `bog_wurm_hivelord` | Albion Prison Apex Boss | `270` | `6` | `+20` | `120` | `90` | `176` | `1.00` | `44` |
| `lady_of_the_lake` | Avalon Secret Boss (`2,1`) | `235` | `6` | `+16` | `103` | `80` | `168` | `0.95` | `40` |
| `town_npc` / `bog_poe` | Settlement NPC / Spirit Fallback | `110` | `2` / `0` | `+0` | `40` / `39` | `35` | `125` | `0.75` | `18` |
| *(Generic `isFogBoss`)* | Procedural Æther Fog Loop Boss Fallback | `195` | `6` *(default)* | `+14` | `87` | `70` | `160` | `1.00` | `18` |

> *Spawn-Time Loadout Stability (`applyEnemyLoadoutAtSpawn` in `enemyLoadouts.ts`):* Base Stability (`S`) above reflects `resolveEnemyInertiaProfile()` before spawn-time loadout passives; enemies carrying `stabilizer_pulse` gain `+8` Stability on spawn, plus `round(0.35 × hw.stabilityBonus)` from each equipped hardware sub-system.

- **CC table:** Bounded band-clamped recovery (`OD-INR-09`) coexists with fixed hard CC durations governed by the `6.0s` rolling CC DR law (`100% → 50% → 0% + 3.0s Unstoppable`).
- **Data schemas:** `WeaponDefinition`, `WeaponActionDefinition`, and `EnemyDefinition` expose optional inertia fields (`baseAttackWeight`, `baseAttackSpeed`, `projectileWeight`, `attackWeight`, `attackSpeed`, `commitment`, `baseWeight`, `baseStability`), falling back cleanly to `INERTIA_CONSTANTS` class tables when omitted.

---

## 11. DECISION LOG (`OD-INR-*`)

| # | Decision | Status & Live Implementation (`inertiaSystem.ts`) |
|---|---|---|
| OD-INR-01 | `reference_speed` | **IMPLEMENTED:** Global `REFERENCE_SPEED = 180` px/s. |
| OD-INR-02 | Directional charge bonus | **LOCKED:** Momentum `μ` is directional; charge bonus retained. |
| OD-INR-03 | Outcome band thresholds on `Δv_eff` | **IMPLEMENTED:** `none <= 0.001`, `flinch < 25`, `stagger < 55`, `knockback < 72`, `knockdown >= 72`. |
| OD-INR-04 | Numeric weight scale | **IMPLEMENTED:** Frame `{80, 110, 150, 200}`, Weapon `{18, 35, 65}`, Projectile `{5, 11, 24}`, plus carried hardware/weapon load delta. |
| OD-INR-05 | Single stability value `S` | **LOCKED:** Single `S` drives deadband, recovery, and Physical Shield Guard Posture / Guard-Break Stun. |
| OD-INR-06 | Derivation of `S` | **IMPLEMENTED:** `max(5, round((frameWeight × 0.35 + armorRating × 0.85 + flat) × mult))`. |
| OD-INR-07 | Melee commitment factor | **IMPLEMENTED:** `COMMITMENT_BY_CLASS = { poke: 0.35, slash: 0.65, heavy: 1.0 }`. |
| OD-INR-08 | Per-attack restitution (bounce) | **`TODO` / OPEN (LOW PRIORITY):** Folded into tuning by default; per-attack bounce deferred unless needed. |
| OD-INR-09 | Continuous vs. snapped recovery | **IMPLEMENTED:** Continuous `Δv_eff / (k2·S)` clamped within per-band Law 2 windows. |
| OD-INR-10 | Constants `k1`, `k2` | **IMPLEMENTED:** `K1_DEADBAND = 0.45`, `K2_RECOVERY = 1.25`. |
| OD-INR-11 | Header comment drift in `inertiaSystem.ts` | **`TODO` (NON-RUNTIME):** Line 21 JSDoc/file comment lists `none \| flinch \| stagger \| knockback` and omits `knockdown` (runtime `classifyInertiaOutcomeBand` implements all 5 bands). |

---

## 12. GLOSSARY CANDIDATES

*PROPOSED*

| Term | Definition |
|---|---|
| Weight | Mass of a frame, attack, or projectile |
| Impulse (J) | Momentum an attack transfers to a target |
| Momentum fraction (μ) | Forward speed toward an incoming hit as a 0–1 fraction of reference speed |
| Effective weight | Defender weight × (1 + μ) |
| Stability (S) | Frame value that sets the ignore-small-hits threshold and recovery speed |
| Charge | State of moving toward an incoming hit with high μ |

---

*INERTIA_SYSTEM.md (`inertia-v0.md`) | Project Orion internal documentation*
*Version 0.3 — Synced with live `v2.2.5` `systems/inertiaSystem.ts` constants (`INERTIA_CONSTANTS`), 5-band grounded Knockdown model, Shield/Ranged displacement damping, Stability derivation, complete 16-archetype `resolveEnemyInertiaProfile()` matrix (including `bedivere_knight` and all three `24×24` boss-variant Camelot Knight archetypes), and active weapon/enemy schema fields.*
