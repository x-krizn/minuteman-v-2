/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { soundSystem } from '../../../../engine/core/soundSystem';

export interface OrionPatchNotesPanelProps {
  onBack?: () => void;
}

type PatchNotesSectionId = 'v211' | 'v21_systems' | 'tester_guide';

interface PatchBullet {
  title: string;
  summary: string;
  metricTag: string;
}

const V211_PATCH_ITEMS: PatchBullet[] = [
  {
    title: 'Class I Basic Aether Field Energy Draw & Dynamic Recovery',
    metricTag: '2 E / HIT · 5.0S BASE REBOOT',
    summary:
      'Default chassis Class I Aether Fields now draw 2 Energy from your Reactor reservoir whenever they shave damage off an incoming hit. If a hit lands with less than 2 Energy remaining, the field absorbs what it can and triggers a 0.45s 0-Energy Power-Trip Collapse, breaking the field. Broken Class I fields now natively reboot with dynamic recovery scaling from your Reactor Heat venting and Shield Regen Delay modifiers.',
  },
  {
    title: 'Core Reactor Equipment Efficiency Biases',
    metricTag: '-10% TO -15% ACTION ENERGY',
    summary:
      'Every Core Reactor now grants a dedicated Equipment Efficiency Bias tied to its manufacturer doctrine—reducing Action Energy Cost by 10% to 15% when using matching weapon families (such as Melee & Physical Shields on PNSY Turbine, Heavy Ordnance on RAD Battleheart, Guard & Wards on Trinity Manaheart, Light & Stealth on VX Phantom, Beam/Wave Casters on Arcanum Infinite Well, or Impact & Harmonic Wave on Sanctum Heartwell).',
  },
  {
    title: '0G Active Loader Internal Cooldowns & Playstyle Triggers',
    metricTag: '0.90S – 1.20S ICD',
    summary:
      'Parallel 0G Active Loading sub-systems have been tuned to supplement Core Reactors rather than replace them via rapid swap or light-attack spam. Internal cooldowns now range from 0.90s to 1.20s with distinct Melee Finisher, Dash/Parry, Guard/Sweetspot, Heavy Slam, and Ranged Salvo triggers.',
  },
  {
    title: 'Global Crowd Control Diminishing Returns',
    metricTag: '100% → 50% → 3.0S UNSTOPPABLE',
    summary:
      'Sequential Hard Crowd Control effects (Stun, Grounded Knockdown, and Petrify) now track a rolling 6.0s Diminishing Returns window. The 1st CC applies 100% duration, the 2nd within 6.0s applies 50% duration, and a 3rd attempt grants the target 3.0s of Unstoppable Grace (immune to Stun, Knockdown, and Stagger).',
  },
  {
    title: 'Non-Guard Damage Reduction Cap (Rule P-08)',
    metricTag: '35% MAX NON-GUARD DR',
    summary:
      'Passive and active non-guard Damage Reduction sources from feats, stances, and relics (such as Martyr’s Resolve, Veil of Mercy, and fused Yawarakai-Te) now combine multiplicatively up to a hard cap of 35% total Damage Reduction before Layer 2 Armor Rating and directional Guard mitigation are applied.',
  },
  {
    title: 'Class II Energy Shield Projector Slot Alignment',
    metricTag: 'SLOT 3 AUX BACK MOUNT ONLY',
    summary:
      'Class II Advanced Energy Shield Projectors (Corona, Mote, Disc, and Rhom) equip strictly in the dorsal Slot 3 Auxiliary Back Mount, while Class III Physical Shields (Buckler, Heater, Norman, Scutum, Tower, and Aegis) occupy Main/Side hand slots and qualify for Shield Charge and Guarded Fire.',
  },
];

const V21_OVERHAUL_ITEMS: PatchBullet[] = [
  {
    title: 'Three-Class Layer 1 Shield Architecture',
    metricTag: 'CLASS I / CLASS II / CLASS III',
    summary:
      'Layer 1 defense is divided into three distinct classes: Class I Basic Aether Field (built-in chassis flat damage shave), Class II Advanced Energy Shields (Slot 3 Aux dorsal projectors with a true regenerating shield pool that draws Reactor Heat to recharge), and Class III Physical Shields (hand-held shields with directional Active Guard mitigation and a regenerating Guard Posture bar).',
  },
  {
    title: 'Discrete-Cycle Reactor Energy Bus & 0-Energy Collapse',
    metricTag: 'PULSE CYCLES · UPKEEP · DISCHARGE CAP',
    summary:
      'Reactors generate Energy in discrete cycle pulses (e.g., +28 E every 1.25s) while equipped hardware deducts Constant Upkeep (E/s). Every reactor also enforces a Discharge Cap (max E/s spend rate). Depleting stored Energy to 0 triggers a 0.45s Power-Trip Collapse that temporarily drops your Layer 1 field.',
  },
  {
    title: 'Three 0G Parallel Reactor Sub-System Slots',
    metricTag: 'STORAGE · DISCHARGE · ACTIVE LOADER',
    summary:
      'Your mech frame features three 0-Weight (0G) parallel sub-system slots alongside the Core Reactor: Energy Storage Capacitors (reservoir & upkeep tuning), Discharge Bus Regulators (peak E/s throughput & thermal efficiency), and Active Loading Dynamos (combat-triggered energy & heat recovery).',
  },
];

const TESTER_GUIDE_ITEMS: PatchBullet[] = [
  {
    title: 'Training Sandbox & All-Equipment Testing [-4,0]',
    metricTag: 'MAIN MENU → TRAINING',
    summary:
      'Select Training from the Main Menu or Pause Menu to enter the [-4,0] Sandbox at any time. All weapon racks, armor sets, Class II/III shields, Core Reactors, 0G sub-systems, and sparring dummies are unlocked for immediate build testing.',
  },
  {
    title: 'Reading the Cockpit Defense & Reactor Gauges',
    metricTag: 'AETH / ESHD · GRD · ENR · HEAT',
    summary:
      'Top-left gauges display Layer 1 (AETH flat shave or ESHD pool + reboot countdown), GRD (Class III Physical Shield Guard Posture when blocking), Layer 2 ARM durability, Layer 3 FRAME integrity, ENR (stored Energy + blue pulse cycle progress tick along the bottom edge), and HEAT.',
  },
  {
    title: 'Developer Telemetry Toggle (Dev Mode)',
    metricTag: 'F3 / BACKTICK OR PAUSE MENU',
    summary:
      'Testers can toggle Developer Mode in the [START] Pause Menu or Settings to inspect exact BCU damage values, inertia Δv / stability deadbands, equipment IDs, and room coordinates.',
  },
];

export const OrionPatchNotesPanel: React.FC<OrionPatchNotesPanelProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<PatchNotesSectionId>('v211');

  const items =
    activeTab === 'v211'
      ? V211_PATCH_ITEMS
      : activeTab === 'v21_systems'
        ? V21_OVERHAUL_ITEMS
        : TESTER_GUIDE_ITEMS;

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 text-[10px] font-mono text-[#e2e8f0] overflow-hidden">
      {/* Header & Section Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#334155] shrink-0">
        <div>
          <div className="text-[11px] sm:text-[12px] font-black tracking-wider text-[#ffd27d]">
            PROJECT ORION — PATCH NOTES &amp; TESTER BRIEFING
          </div>
          <div className="text-[9px] text-[#94a3b8]">
            Build v2.1.1 Combat, Shield &amp; Reactor Balance Update · Player-Facing Overview
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v211');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'v211'
                ? 'bg-[#1e293b] text-[#fde047] border-[#facc15]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.1.1 Balance Patch
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('v21_systems');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'v21_systems'
                ? 'bg-[#1e293b] text-[#7dd3fc] border-[#38bdf8]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            v2.1 Shield &amp; Energy Core
          </button>
          <button
            type="button"
            onClick={() => {
              soundSystem.playSelect();
              setActiveTab('tester_guide');
            }}
            className={`px-2 py-1 rounded-xs text-[9px] font-bold border cursor-pointer transition-colors ${
              activeTab === 'tester_guide'
                ? 'bg-[#1e293b] text-[#86efac] border-[#4ade80]'
                : 'bg-[#090d16] text-[#94a3b8] border-[#1e293b] hover:border-[#475569]'
            }`}
          >
            Tester Quick Guide
          </button>
        </div>
      </div>

      {/* Scrollable Patch Notes List */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
        {items.map((item) => (
          <article
            key={item.title}
            className="p-2 bg-[#0b111e]/95 border border-[#1e293b] rounded-xs space-y-1"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[10px] sm:text-[11px] font-bold text-[#f8fafc]">
                {item.title}
              </h3>
              <span className="text-[9px] font-mono font-bold text-[#38bdf8] tabular-nums">
                {item.metricTag}
              </span>
            </div>
            <p className="text-[9px] sm:text-[10px] text-[#cbd5e1] leading-relaxed">
              {item.summary}
            </p>
          </article>
        ))}
      </div>

      {/* Footer Bar */}
      <div className="pt-1.5 border-t border-[#1e293b] flex items-center justify-between text-[9px] text-[#94a3b8] shrink-0">
        <span>ACTIVE BUILD: v2.1.1 · BELLDOR EXPEDITION</span>
        {onBack && (
          <button
            type="button"
            onClick={() => {
              soundSystem.playMenuBeep();
              onBack();
            }}
            className="px-2.5 py-0.5 bg-[#1e293b] hover:bg-[#334155] text-[#f8fafc] border border-[#475569] rounded-xs text-[9px] font-bold cursor-pointer"
          >
            ← Back [B]
          </button>
        )}
      </div>
    </div>
  );
};
