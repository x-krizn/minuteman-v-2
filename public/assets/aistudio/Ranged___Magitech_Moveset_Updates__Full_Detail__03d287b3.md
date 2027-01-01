# Project Orion — Ranged & Magitech Moveset Updates (Full Detail)

This document consolidates **all detailed base movesets (`Action 1`) and weapon skills (`Actions 2–5`)** for the **27 base ranged functional types** across `Bows`, `Carriers & Munitions`, and `Casters`, plus the **expanded Magitech Ranged lineup** (including the 6 newly added Magitech Casters: `SR-910 Longshot`, `VX-700 Ghost Rail`, `M-520 Siege Mortar`, `ARC-900 Nova Howitzer`, `CL-850 Tempest`, and `ARC-950 Starfall`).

All values stay strictly inside the locked `BCU = 54` balance parity:
* **Bows (`Action 1` Hold-to-Charge):** `shotsPerChain: 1`, `isChargeable: true`, scaling Damage `1.0× → 1.85×` (`28→52` Light / `31→57` Medium / `36→66` Heavy), Projectile Velocity & Sweetspot Range `1.0× → 1.45×`, Heat/Energy `1.0× → 1.65×`.
* **Non-Bow Ranged (`Action 1`):** Reference 6-shot burst delivers `54 BCU` (`9–12`/shot); doubled basic magazines (`shotsPerChain: 8..20`). **Only `Action 1` uses manual reload** (`[X]` double-tap tactical reload & heat vent).
* **Tempo Band (`Medium = 1.00×`, capped `[0.70×, 1.30×]`):**
  * **Bow Full Draw:** `0.88s` Light / `1.15s` Medium / `1.50s` Heavy
  * **Ranged Basic Cadence:** `0.26s` Light (floor `>= 0.22s`) / `0.34s` Medium / `0.44s` Heavy
* **Tactical Skill Budgets (`Actions 2–5`):**
  * **Light (`0.92×`):** `29 / 39 / 48 / 61`
  * **Medium (`1.00×`):** `31 / 42 / 52 / 66`
  * **Heavy (`1.12×`):** `35 / 47 / 58 / 74`
* **`Rule P-12` Non-Blocking Ranged Law:** Pure `Bows` and `Casters` **never block** on `Action 4 [Y]` (`isBlock: false`).

---

## 1. `Bows` (9 Functional Types — Hold-to-Charge & Non-Blocking Evasion)

### A. Base Moveset (`Action 1` Hold-to-Charge Profiles)
| Functional Type | Weight Tier (Base → Full Draw) | Draw Time (`maxChargeSec`) | Range / Sweetspot / Velocity | Core Bow Identity |
| :--- | :--- | :--- | :--- | :--- |
| **`Self Bow`** | Light (`28 → 52`) | `0.85s` *(Fast)* | Short-Mid / forgiving / standard | **Baseline snap-archer.** Fastest forgiving recovery, lowest movement penalty while drawing. |
| **`Short Bow`** | Light (`28 → 52`) | `0.80s` *(Fastest)* | Short / tight close-mid / high snap | **Skirmisher's pocket bow.** Built for quick snap-shots mid-glide (`μ > 0`) and rapid nock cycles. |
| **`Flat Bow`** | Light (`28 → 52`) | `0.90s` | Mid / wide belly / steady | **Balanced hunter's bow.** Reliable flat-limb snap stability; pairs with `Action 4` counter-step. |
| **`Recurve Bow`** | Medium (`31 → 57`) | `1.10s` | Mid / crisp / `+10%` velocity | **Fluid glide-archer.** Curved limb tips store extra snap energy; excels while circling/retreating. |
| **`Reflex Bow`** | Medium (`31 → 57`) | `1.05s` | Mid-Long / crisp / `+15%` velocity | **High-tension ambusher.** Forward-curved limbs; punchy release speed with slightly sharper heat/energy draw. |
| **`Composite Bow`** | Medium (`31 → 57`) | `1.15s` | Long / tight sweetspot / `+20%` velocity | **Precision mounted bow.** Layered horn/sinew limbs; flattens arrow drop for crisp long-lane hits. |
| **`Long Bow`** | Heavy (`36 → 66`) | `1.45s` | Very Long / narrow / high arc/pierce | **War-bow artillery.** Rewards stationary root firing (`μ = 0`) with strong `THR` punch. |
| **`Compound Bow`** | Heavy (`36 → 66`) | `1.35s` *(Cam Let-Off)* | Long / widest sweetspot / `+25%` velocity | **Cam-assisted sniper.** Pulley let-off reduces heat/energy drain while holding at 100% draw. |
| **`Great Bow`** | Heavy (`36 → 66`) | `1.60s` *(Slowest)* | Extreme / tight / heavy `'javelin'` shaft | **Siege rail-bow.** Heavy piercing shafts with high `J` knockback and `DUR` shred; biggest movement commit. |

### B. Weapon Skills (`Actions 2–5` — `Action 4` Strictly Non-Blocking)
| Functional Type | `Action 2` (Slot 1 · Utility / Quick Shot) | `Action 3` (Slot 2 · Core Tactical) | `Action 4` (`[Y]` · Non-Blocking Evasive) | `Action 5` (Slot 4 · Finisher) |
| :--- | :--- | :--- | :--- | :--- |
| **`Self Bow`** *(Light: `29/39/48/61`)* | **Snap Release:** Fast half-draw arrow (`29` dmg) with zero move slowdown. | **Double Nock:** Quick 2-arrow fan (`20 + 19` dmg) for close-in pressure. | **Slip-Step Nock:** Short backstep-hop (`vz`) firing a light spacing arrow (`48` dmg). | **Heart-Pin Shot:** High-velocity arrow (`61` dmg) with bonus stagger on unaware foes. |
| **`Short Bow`** *(Light: `29/39/48/61`)* | **Quick-Draw Dart:** Rapid low-heat shot (`29` dmg) ideal while gliding. | **Tri-Spread Volley:** Wide 3-arrow close-range fan (`13 × 3 = 39` dmg). | **Tumble Release:** Evasive side-roll snapping a loose shot (`48` dmg) mid-exit. | **Point-Blank Flurry:** Rapid 3-shot burst (`20 + 20 + 21` dmg) punishing rushers. |
| **`Flat Bow`** *(Light: `29/39/48/61`)* | **Measured Draw:** Flat-trajectory arrow (`29` dmg) with steady recoil. | **Limb-Whip Check:** Close-quarters bow-limb shove into snap-shot (`14 + 25` dmg). | **Flat-Limb Counter-Step:** Evasive back-step counter-shot (`48` dmg) *(canonical)*. | **Broadhead Cleave:** Heavy piercing broadhead arrow (`61` dmg) with extra `DUR` shred. |
| **`Recurve Bow`** *(Med: `31/42/52/66`)* | **Cantabrian Shot:** Glide-preserving snap arrow (`31` dmg) tuned for circling. | **Dual-Arc Volley:** Sweeping 2-arrow horizontal fan (`21 + 21` dmg). | **Parthian Hop:** Aerial back-vault (`vz`) firing backward mid-air (`52` dmg). | **Whirlwind Release:** Rapid 3-arrow fanning burst (`22 × 3 = 66` dmg) covering wide arcs. |
| **`Reflex Bow`** *(Med: `31/42/52/66`)* | **Tension Snap:** High-velocity punch shot (`31` dmg) ignoring partial wind drift. | **Bodkin Seeker:** Armor-piercing arrow (`42` dmg, `+4 THR` pierce). | **Spring Backstep:** Crisp retreat hop with instant draw reset (`52` dmg). | **Recoil Overdraw:** Heavy over-tensioned shaft (`66` dmg) with boosted `J` impulse. |
| **`Composite Bow`** *(Med: `31/42/52/66`)* | **Horseman's Loose:** Zero-penalty moving shot (`31` dmg) preserving `μ`. | **Twin-Bodkin:** Tight 2-arrow linear burst (`21 + 21` dmg) aimed at single targets. | **Evasive Re-Nock:** Lateral slip-step resetting nock cadence (`52` dmg). | **Sky-Arc Barrage:** Parabolic high-arc 3-arrow rain (`22 × 3 = 66` dmg) over cover. |
| **`Long Bow`** *(Heavy: `35/47/58/74`)* | **Heavy Bodkin:** Slow, flat armor-piercing arrow (`35` dmg, `+5 THR` pierce). | **Pinning Shaft:** High-impulse `'javelin'`-weight arrow (`47` dmg) slowing targets. | **Yugaeri Step:** Grounded backstep snap-release (`58` dmg) creating breathing room. | **Agincourt Volley:** High-arc 3-arrow sky barrage (`25 + 24 + 25` dmg) shredding lines. |
| **`Compound Bow`** *(Heavy: `35/47/58/74`)* | **Let-Off Sight:** Zero-sway precision shot (`35` dmg) with low heat cost. | **Piercing Broadhead:** High-velocity bolt-like arrow (`47` dmg, `+6 THR` pierce). | **Counter-Slide:** Low-profile back-slide firing a stabilizing shot (`58` dmg). | **Over-Cam Rail:** Peak-velocity hyper-piercing shaft (`74` dmg) hitting multiple targets in a line. |
| **`Great Bow`** *(Heavy: `35/47/58/74`)* | **Siege Spike:** Heavy `'javelin'` shaft (`35` dmg) with strong `DUR` shred. | **Rampart Breaker:** Massive knockback shot (`47` dmg) blasting targets back. | **Anchored Back-Blast:** Braced recoil step pushing melee attackers away (`58` dmg). | **Arbalest Lance:** Extreme-commit piercing great-arrow (`74` dmg) carving through a whole lane. |

---

## 2. `Carriers & Munitions` (9 Functional Types — Universal Dorsal Mounting)

*All carriers mount universally in `slot1`, `slot2`, or `slot3` (always rendered dorsally, never hip-holstered). Pressing `[L]` swaps `Actions 4–5` ownership to the dorsal launcher.*

### A. Base Moveset (`Action 1` Basic Profiles)
| Functional Type | Weight Tier (`shotsPerChain`) | Projectile Shape & Delivery | Native Ergonomic Link (`0-Feat`) | Core Carrier Identity |
| :--- | :--- | :--- | :--- | :--- |
| **`Bandolier`** | Light (`16` darts) | `'dart'` — Quick-toss percussion darts | `Bolt`/`Pulse`/`Arc`/`Blast` Casters (`-10%` reload/vent, `+1` A3 charge) | **Fast skirmish belt.** Low-commitment continuous tossing & caster feeder. |
| **`Quiver`** | Light (`12` arrows) | `'arrow'` — Snapped bodkin/broadhead shafts | All 9 Bows (`-10%` A3/A5 CD, `+1` volley charge) | **Standard archer's carrier.** Balanced arrow feed & emergency draws. |
| **`Yebira`** | Light (`12` arrows) | `'arrow'` — Boxed flat-arc arrows | All 9 Bows (`-10%` draw time, `-8%` A3/A5 CD) | **Quick-draw box quiver.** Faster draw/release for mobile bow play. |
| **`Battery`** | Medium (`14` pulses/bolts) | `'rocket'`/`'pulse'` — Soft-lock homing cells | `Beam`/`Wave`/`Nova`/`Meteoric`/`Stellar` Casters (`-10%` A3/A5 CD) | **Homing energy pod.** Fires steady soft-lock munitions while feeding heavy casters. |
| **`Sheaf`** | Medium (`10` javelins) | `'javelin'` — Heavy piercing thrown shafts | `Javelin`, `Long`/`Great`/`Flat`/`Self` Bows (`+1` throw/volley charge, `-10%` CD) | **Armor-piercing bundle.** Heavy line-piercing throws with strong `THR` punch. |
| **`Rack`** | Heavy (`12` rockets) | `'rocket'` — Finned exhaust rockets | `Blast`/`Nova`/`Meteoric`/`Stellar` Casters (`+1` ordnance charge on A3/A5) | **Dorsal missile pod.** Shoulder/back salvo rack for explosive saturation. |
| **`Plumbata`** | Light (`16` weighted darts) | `'dart'` — High-arc plunging (`lobVz: 18`) | `Short`/`Winged` Spear, `Spatha`, `Arming Sword` (`-10%` A3/A5 CD) | **Plunging skirmish pod.** Drops lead-weighted darts over shields & cover. |
| **`Kaad`** | Light (`16` close wraps) | Melee/Clinch Hybrid *(whipping rope-wraps)* | `Khopesh`, `Shotel`, `Falchion`, `Messer`, `Cudgel`, `Mace`, `Tomahawk`, `Parashu` (`-10%` A3/A4 recovery) | **Clinch & grapple rig.** Close-quarters binding straps opening guards. |
| **`Pangao`** | Heavy (`8` explosive charges) | `'blast_shell'` — Heavy explosive canisters | `Blast`/`Meteoric` Casters, `Tomahawk` (`-10%` A3/A5 CD) | **Heavy siege rucksack.** High-impulse payloads cracking clusters & Layer 2 `DUR`. |

### B. Weapon Skills (`Actions 2–5`)
| Functional Type | `Action 2` (Slot 1 · Utility / Quick Salvo) | `Action 3` (Slot 2 · Core Tactical) | `Action 4` (`[Y]` · Evasive / Control) | `Action 5` (Slot 4 · Finisher Salvo) |
| :--- | :--- | :--- | :--- | :--- |
| **`Bandolier`** *(Light: `29/39/48/61`)* | **Quick-Toss Fan:** 3 rapid percussion darts (`10 × 3 = 30` dmg) mid-glide. | **Pinning Belt:** Narrow 4-dart burst (`10 × 4 = 40` dmg) slowing rushers. | **Scatter-Back:** Backstep toss of 3 staggering darts (`48` dmg total). | **Rotary Dump:** Full 6-dart sweep (`10 × 6 = 60` dmg) with crisp recovery. |
| **`Quiver`** *(Light: `29/39/48/61`)* | **Snap Arrow:** Fast point-blank arrow release (`29` dmg). | **Twin-Bodkin:** Paired piercing arrows (`20 + 19` dmg, `+4 THR`). | **Back-Draw Hop:** Short evasive hop firing a spacing shaft (`48` dmg). | **Volley Fan:** Wide 5-arrow arc (`12 × 5 = 60` dmg) covering a lane. |
| **`Yebira`** *(Light: `29/39/48/61`)* | **Thumb-Draw Dart:** Zero-slowdown moving arrow (`29` dmg). | **Homing Feint:** Curved-flight 2-arrow burst (`20 + 19` dmg) skirting guard edges. | **Parting Shot:** Crisp side-slip snapping a fast shaft (`48` dmg). | **Box-Empty Flurry:** Rapid 5-shot straight-line burst (`12 × 5 = 60` dmg). |
| **`Battery`** *(Med: `31/42/52/66`)* | **Lock-Ping:** Fires 2 soft-lock homing bolts (`16 + 15` dmg) painting targets. | **Tracking Pod:** 3-missile homing arc (`14 × 3 = 42` dmg) wrapping around pillars. | **Pulse Flare:** Short-range knockback pulse (`52` dmg) clearing melee pressure. | **Convergence Salvo:** 4 homing micro-rockets (`17 × 4 = 68` dmg) converging on target. |
| **`Sheaf`** *(Med: `31/42/52/66`)* | **Skirmish Lance:** Single heavy piercing `'javelin'` throw (`31` dmg). | **Double Impale:** Twin piercing javelins (`21 + 21` dmg, `+5 THR` pierce). | **Braced Counter-Hurl:** Backstep throw (`52` dmg) pushing back charging foes. | **Broadside Bundle:** Wide 3-javelin fan (`22 × 3 = 66` dmg) carving through lines. |
| **`Rack`** *(Heavy: `35/47/58/74`)* | **Rangefinder Rocket:** Fast single dumbfire rocket (`35` dmg) with splash ring. | **Twin-Tube Salvo:** 2 explosive rockets (`24 + 23` dmg) shredding Layer 2 `DUR`. | **Chaff-Back Blast:** Short recoil-boost backstep dropping a smoke/blast puff (`58` dmg). | **Avalanche Barrage:** 4-rocket parabolic saturation salvo (`18.5 × 4 = 74` dmg). |
| **`Plumbata`** *(Light: `29/39/48/61`)* | **Arc Dart:** High-arc plunging dart (`29` dmg, `lobVz: 18`) bypassing low cover. | **Weighted Rain:** 3-dart steep drop (`13 × 3 = 39` dmg) hitting behind shields. | **Slip-Drop:** Backstep tossing 2 plunging darts at your previous tile (`48` dmg). | **Lead-Storm Pod:** 5-dart plunging barrage (`12 × 5 = 60` dmg) suppressing a tight zone. |
| **`Kaad`** *(Light: `29/39/48/61`)* | **Snap Wrap:** Close-quarters rope-wrap whip (`29` dmg) pulling shields wide. | **Clinch Bind:** Inward hook-yank (`39` dmg) with **`2.25×` L1 shield strip** & posture dent. | **Rope-Catch Parry:** Clinch-deflect counter (`48` dmg); timed catch opens stun window. | **Breaker's Knot:** Heavy multi-hit clinch flurry (`20 + 20 + 21` dmg) ending in a shove. |
| **`Pangao`** *(Heavy: `35/47/58/74`)* | **Satchel Toss:** Lobbed explosive canister (`35` dmg) with knockback crater. | **Breach Charge:** High-`DUR`-shred heavy shell (`47` dmg) blasting open shield walls. | **Recoil Hop:** Heavy back-blast jump (`vz`) leaving an explosive charge (`58` dmg). | **Siege Rucksack:** Massive high-arc cluster shell (`74` dmg) with wide AoE knockdown. |

---

## 3. `Casters` (9 Functional Types — `Bolts < Pulses < Waves`, `Beams`, `Arcs`)

### A. Base Moveset (`Action 1` Basic Profiles)
| Functional Type | Weight Tier (`shotsPerChain` / Cadence) | Projectile Shape & Physics | Core Caster Identity |
| :--- | :--- | :--- | :--- |
| **`Bolt Caster`** | Light (`20` / `0.26s`) | `'bolt'` (`2.1–2.6 px`, fast, non-seeking) | **Baseline precision repeater.** Highest sustained rate of fire and tightest wake; lowest heat per shot. |
| **`Beam Caster`** | Medium (`12` / `0.34s`) | `'beam'` (`30–46 px`, `pierceRemaining: 1..3`) | **Line-piercing lance.** Checks collision along full ray segment; rewards lining up corridors. |
| **`Arc Caster`** | Medium (`14` / `0.34s`) | `'arc'` (`chainCount: 2..4`, `48–54 px`) | **Crowd-jumping coil.** Zig-zag lightning jumping between clustered hostiles. |
| **`Pulse Caster`** | Light (`16` / `0.26s`) | `'pulse'` (`4.2 px` concentric ring) | **Shield-tuned resonator.** Acoustic rings built for Layer 1 shield pressure & nimble glide firing. |
| **`Wave Caster`** | Medium (`12` / `0.34s`) | `'wave'` (`6.8–7.6 px`, `18–26 px` span, `pierce: 1..4`) | **Lane-sweeping crest.** Wide horizontal crescent waves pushing back and sweeping lanes. |
| **`Blast Caster`** | Medium (`10` / `0.34s`) | `'blast_shell'` (explosive canister) | **Concussive grenadier.** Pressurized shells with compact splash craters & Layer 2 `DUR` shred. |
| **`Nova Caster`** | Heavy (`10` / `0.44s`) | `'nova_orb'` (ringed sphere) | **Orbital detonator.** Slow spheres expanding into radial `360°` pressure rings. |
| **`Meteoric Caster`** | Heavy (`8` / `0.44s`) | `'bolide'` (high-arc `lobVz: 24`) | **Parabolic siege mortar.** Molten bolides flying *over* shields and cover to crater on impact. |
| **`Stellar Caster`** | Heavy (`8` / `0.44s`) | `'beam'` (heavy starlight lance, high pierce) | **Hyper-heavy focal cannon.** Slowest cadence and highest heat draw; peak single-shot penetration. |

### B. Weapon Skills (`Actions 2–5` — `Action 4` Strictly Non-Blocking)
| Functional Type | `Action 2` (Slot 1 · Utility / Quick Cast) | `Action 3` (Slot 2 · Core Tactical) | `Action 4` (`[Y]` · Non-Blocking Evasive) | `Action 5` (Slot 4 · Finisher) |
| :--- | :--- | :--- | :--- | :--- |
| **`Bolt Caster`** *(Light: `29/39/48/61`)* | **Snap Burst:** Rapid 3-bolt linear burst (`10 × 3 = 30` dmg) with tight recoil. | **Tri-Needle Fan:** Spread of 3 fast bolts (`13 × 3 = 39` dmg) for dodging foes. | **Slide-Fire:** Evasive lateral slip firing 2 tracking bolts (`48` dmg total). | **Mag-Dump Stream:** Rapid 6-bolt stream (`10 × 6 = 60` dmg) with `+4 THR` pierce. |
| **`Beam Caster`** *(Med: `31/42/52/66`)* | **Quick Lance:** Instant thin piercing ray (`31` dmg) along a tight lane. | **Twin-Prism Sweep:** Sweeping 2-pass line beam (`21 + 21` dmg) carving rows. | **Refracted Step:** Backstep leaving a short vertical light-burn strip (`52` dmg). | **Collimated Ray:** High-energy sustained beam (`66` dmg, `pierceRemaining: 3`). |
| **`Arc Caster`** *(Med: `31/42/52/66`)* | **Static Snap:** Fast jumping arc (`31` dmg, `chainCount: 3`) disrupting shields. | **Forked Overload:** Heavy lightning bolt (`42` dmg, `chainCount: 4`) stripping L1. | **Polarity Hop:** Micro-backstep zapping nearby rushers (`52` dmg arc ring). | **Tempest Conduit:** High-voltage chain barrage (`22 × 3 = 66` dmg) jumping across rooms. |
| **`Pulse Caster`** *(Light: `29/39/48/61`)* | **Harmonic Ping:** Crisp medium ring (`29` dmg) with elevated L1 shield damage. | **Echo Doublet:** Paired concentric rings (`20 + 19` dmg) expanding slightly in flight. | **Concussive Repulse:** Close `360°` acoustic push wave (`48` dmg) venting `-6` Heat. | **Resonance Cascade:** 3-ring rapid escalation (`18 + 20 + 23` dmg) shattering L1 shields. |
| **`Wave Caster`** *(Med: `31/42/52/66`)* | **Tidal Slice:** Wide crescent wave (`31` dmg) clearing tight corridors. | **Double Crest:** Back-to-back horizontal waves (`21 + 21` dmg, `pierce: 3`). | **Undertow Backstep:** Evasive hop pushing a low repulsion wave forward (`52` dmg). | **Sovereign Surge:** Massive expanding `26 px` crescent wave (`66` dmg) with high `J` knockback. |
| **`Blast Caster`** *(Med: `31/42/52/66`)* | **Pop Shell:** Quick low-arc canister (`31` dmg) with crisp knockback. | **Breach Canister:** High-`DUR`-shred explosive shell (`42` dmg) cracking shields. | **Blast-Jump Retreat:** Recoil back-hop (`vz`) detonating a shell at your feet (`52` dmg). | **Cluster Mortar:** Primary shell splitting into 3 micro-blasts (`22 × 3 = 66` dmg). |
| **`Nova Caster`** *(Heavy: `35/47/58/74`)* | **Orbiting Sphere:** Slow-traveling ringed orb (`35` dmg) pulsing once mid-flight. | **Implosion Orb:** Gravity-tugging nova sphere (`47` dmg) pulling nearby foes inward. | **Phase-Nova Vent:** Stationary `360°` radial pulse (`58` dmg) venting `-12` Heat. | **Supernova Core:** Heavy slow orb detonating in a massive `360°` crater ring (`74` dmg). |
| **`Meteoric Caster`** *(Heavy: `35/47/58/74`)* | **Lobbed Cinder:** Single high-arc bolide (`35` dmg, `lobVz: 24`) clearing cover. | **Scorch Crater:** Heavy molten shell (`47` dmg) leaving a brief shockwave hazard. | **Flare Hop:** Evasive back-hop dropping a blinding ember puff (`58` dmg). | **Starfall Barrage:** High-arc 3-bolide mortar rain (`25 + 24 + 25` dmg) crushing groups. |
| **`Stellar Caster`** *(Heavy: `35/47/58/74`)* | **Focal Lance:** Narrow high-velocity starlight beam (`35` dmg) with `+6 THR`. | **Prismatic Bore:** Wide piercing heavy ray (`47` dmg) melting Layer 1 & Layer 2. | **Recoil Disengage:** Braced back-slide firing a compact flare lance (`58` dmg). | **Arclight Singularity:** Peak-commit extreme-range colossal beam (`74` dmg, full-lane pierce). |

---

## 4. Expanded Magitech Ranged Lineup (Mech Silhouettes & Expressive Movesets)

### A. Magitech Casters — Light & Specialist Tier (Carbines, Battle Rifles & Snipers)
| Magitech Relic | Base Class (`WT` / Tier) | Mech Silhouette | Expressive Moveset & Signature Actions (`A1`–`A5`) |
| :--- | :--- | :--- | :--- |
| **`N-55 Gladius`** | `Bolt Caster` (`10 WT` · `3S+1G`) | **Standard Battle Rifle** | `A1` reliable rapid bolt-stream · `A2` **Snap Burst** (tight `3`-round burst) · `A3` **Suppressive Sweep** (`5`-round fan) · `A4` **Tactical Side-Step** (lateral slip firing `2` bolts) · `A5` **Full-Auto Mag Dump**. |
| **`SV-12 Viper`** | `Bolt Caster` (`6 WT` · `2S+1G`) | **SMG / Machine-Carbine** | `A1` tight rapid-fire needles · `A2` **Point-Blank Fan** (`4`-bolt cone) · `A3` **Crippling Ankle-Spray** (slowing burst) · `A4` **Slip-Back Spray** (retreat hop firing back) · `A5` **Overclocked Dump** (`8`-bolt shred). |
| **`SR-440 Shadowfang`** | `Bolt Caster` (`11 WT` · `2S+1G`) | **Suppressed Marksman Rifle (DMR)** | `A1` high-velocity needle bolts · `A2` **Optic-Lock Shot** (`+` weakpoint/unaware) · `A3` **Armor-Seam Piercer** (`+6 THR`) · `A4` **Cloak-Step** (back-slip recoil reset) · `A5` **Ghost Protocol Rail** (single line-piercing bolt). |
| **`SR-910 Longshot`** *(NEW)* | `Bolt Caster` (`16 WT` · `1S+1G`) | **Anti-Materiel Kinetic Sniper** | `A1` single heavy high-velocity `'bolt'` (`shotsPerChain: 6`) · `A2` **Optics Lock** (brief paint widening sweetspot + `THR` pierce) · `A3` **Armor-Seam Piercer** (`+6 THR`) · `A4` **Braced Disengage** (non-blocking recoil back-slide) · `A5` **Over-Pressure Rail** (`pierceRemaining: 3+`, high `J`). |
| **`VX-700 Ghost Rail`** *(NEW)* | `Beam Caster` (`14 WT` · `1S+1G`) | **Stealth / Phase Beam Sniper** | `A1` thin instant `'beam'` lance (`shotsPerChain: 6`, `44–46 px`) · `A2` **Phase Sight** (bonus vs unaware/shielded) · `A3` **Lance Through-Shot** (bypasses L1 shields, pierces cover) · `A4` **Ghost Slide** (thermal-null lateral/back slip) · `A5` **Ghost Rail Execution** (full-lane weakpoint/ambush beam). |
| **`ARC Conductor`** | `Pulse Caster` (`6 WT` · `2S+1G`) | **Capacitor Carbine** | `A1` medium double-ring pulses · `A2` **Harmonic Tap** (shield-stripping ring) · `A3` **Dual-Phase Echo** (`2` expanding rings) · `A4` **Discharge Hop** (backstep + `360°` acoustic push ring) · `A5` **Capacitor Dump** (`3`-ring cascade). |

### B. Magitech Casters — Mid-Heavy Tier (Autocannons, Grenade Launchers & Energy Rifles)
| Magitech Relic | Base Class (`WT` / Tier) | Mech Silhouette | Expressive Moveset & Signature Actions (`A1`–`A5`) |
| :--- | :--- | :--- | :--- |
| **`B-25 Brushcutter`** | `Bolt Caster` (`18 WT` · `1S+1G`) | **Twin-Rotor Autocannon** | `A1` heavy twin-bolt stream · `A2` **Spool-Up Burst** (accelerating `5`-bolt line) · `A3` **Lane-Clearer Sweep** (wide suppressing arc) · `A4` **Braced Back-Slide** (flak burst step) · `A5` **Twin-Rotor Intercept** (high-heat saturation curtain). |
| **`M-350 Mauler`** | `Blast Caster` (`13 WT` · `2S+1G`) | **Tri-Barrel Grenade Launcher** | `A1` pressurized `'blast_shell'` canisters · `A2` **Bounce Canister** (skipping low-arc shell) · `A3` **Tri-Barrel Breach** (`3`-shell cluster fan) · `A4` **Blast-Jump Retreat** (recoil hop dropping charge) · `A5` **Saturation Drum** (`4`-shell crater barrage). |
| **`WZ-450 Sparkstrike`** | `Arc Caster` (`10 WT` · `1S+1G`) | **Tesla Coil Rifle** | `A1` crackling zig-zag arcs (`chainCount: 3–4`) · `A2` **Static Snap** (instant shield disrupt) · `A3` **Forked Overload** (heavy L1-stripping arc) · `A4` **Polarity Vault** (evasive hop + shock ring) · `A5` **Chain-Storm Volley** (`3` simultaneous branching arcs). |
| **`WZ-650 Prism Lance`** | `Beam Caster` (`12 WT` · `1S+1G`) | **Heavy Beam Rifle** | `A1` piercing `'beam'` lance · `A2` **Quick Prism** (fast narrow ray) · `A3` **Sweeping Cut** (horizontal beam arc) · `A4` **Refracted Step** (backstep burn line) · `A5` **Prismatic Ramp** (sustained escalating-damage beam). |
| **`RS-450 Radiant Projector`** | `Beam Caster` (`11 WT` · `1S+1G`) | **Tether / Support Beam Rifle** | `A1` steady radiant beam · `A2` **Aegis Tether** (small shield restore on hit) · `A3` **Suppressive Ray** (slowing wide beam) · `A4` **Flare Repulse** (evasive pushback step) · `A5` **Dawn-Lock Beam** (wide L1-stripping beam). |
| **`CL-500 Absolution`** | `Wave Caster` (`11 WT` · `1S+1G`) | **Wave-Emitter Shotgun / Rifle** | `A1` horizontal crescent `'wave'` crests · `A2` **Sanctified Slice** (corridor-clearing crest) · `A3` **Double-Crest Push** (`2` knockback waves) · `A4` **Undertow Step** (backstep low repulsion wave) · `A5` **Absolution Surge** (massive `26 px` wavefront). |

### C. Magitech Casters — Heavy Artillery Tier (Siege Cannons, Storms & Orbital Strikes)
| Magitech Relic | Base Class (`WT` / Tier) | Mech Silhouette | Expressive Moveset & Signature Actions (`A1`–`A5`) |
| :--- | :--- | :--- | :--- |
| **`M-520 Siege Mortar`** *(NEW)* | `Meteoric Caster` (`20 WT` · `1S+1G`) | **Shoulder Howitzer** | High-arc cover-clearing `'bolide'` shells with instant blast impact. `A3` airburst cluster · `A5` `3`-shell creeping artillery barrage. |
| **`CL-850 Tempest`** *(NEW)* | `Meteoric Caster` (`19 WT` · `1S+1G`) | **Area-Denial Storm Projector** | `A1` high-arc `'bolide'` storm-pod (`~2.0s` slag/static cloud) · `A2` **Squall Seed** (`~4.0s` slow/DoT ring) · `A3` **Stormfront Line** (`2` pods bridging into moving wall) · `A4` **Updraft Disengage** (non-blocking hop + static veil) · `A5` **Eye of the Tempest** (`~6.0s` large lingering AoE storm with inward pull). |
| **`ARC-900 Nova Howitzer`** *(NEW)* | `Nova Caster` (`21 WT` · `0S+1G`) | **Plasma Artillery Cannon** | Launches slow, heavy `'nova_orb'` shells that pull/implode enemies inward before detonating in a massive `360°` crater ring. |
| **`WZ-800 Arclight Cannon`** | `Stellar Caster` (`22 WT` · `0S+1G`) | **Heavy Siege Railcannon** | `A1` colossal horizontal `'beam'` rail · `A2` **Anchored Bore** (high-`THR` rail) · `A3` **Shock-Line Sweep** (linear blast knockback) · `A4` **Braced Back-Blast** (recoil vent slide) · `A5` **Singularity Bore** (peak-commit full-lane colossal beam). |
| **`ARC-950 Starfall`** *(NEW)* | `Stellar Caster` (`22 WT` · `0S+1G`) | **Orbital Meteor Designator** | `A1` ground-paint ping calling delayed compact sky-bolide (`~0.5s` telegraph) · `A2` **Falling Star** (single vertical meteor, `DUR` shred) · `A3` **Twin-Comet Bracket** (`2` staggered drop zones) · `A4` **Flare-Step** (recoil back-slide dropping warning ring) · `A5` **Meteor Shower** (`4–5` delayed heavy meteors with wide `J` stagger). |

### D. Magitech Bows & Carriers Summary (Existing Roster)
* **`M-300 Cantabrian Recurve`** (`Recurve Bow` · `'bolt'` shape) → Rapid needle-bolt skirmish bursts built for continuous circling.
* **`M-450 Arbalest Greatbow`** (`Great Bow` · `'javelin'` shape) → Magnetic-rail siege bow firing heavy armor-piercing lances.
* **`N-20 Rotary Bandolier`** (`Bandolier`) → Revolving drum feed throwing continuous rapid-cycle percussion bursts.
* **`N-12 Plumbata Pod`** (`Plumbata`) → Pneumatic vertical-launch mortar pod raining steep-angle darts.
* **`M-10 Bodkin Quiver`** (`Quiver`) → Auto-indexer magitech rack accelerating reload/draw rhythm.
* **`VX-15 Ghost Yebira`** (`Yebira`) → Phase-cased ambush quiver with tight stealth-friendly trajectories.
* **`LN-1200 Avalanche`** (`Rack`) → Heavy chaff-screen rocket launcher saturating full corridors.
* **`LG-950 Tomahawk`** (`Battery`) → Continuous soft-lock guided missile battery for mobile targets.