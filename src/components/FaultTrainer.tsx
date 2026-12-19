import React from 'react';
import { Flame, ShieldAlert, Zap, RotateCcw } from 'lucide-react';
import { FaultId, SensorTag, SimState } from '../sim/types';

interface FaultTrainerProps {
  state: SimState;
  onToggleFault: (fault: FaultId, label: string) => void;
  onRunTwoBarrierDemo: (mode: 'blowby' | 'overpressure') => void;
  onRestoreNormal: () => void;
}

const FAULT_SCENARIOS: {
  id: FaultId;
  title: string;
  area: string;
  description: string;
  expected: string;
}[] = [
  {
    id: 'blockedExport',
    title: '1. Blocked Sales Gas Export Pipeline',
    area: 'Area 100',
    description: 'Simulates a sudden downstream pipeline blockage beyond BSDV-105 while wells remain online.',
    expected: 'K-101 discharge spikes → PSH-104 trips K-101 & opens BDV-104 → V-101 pressure climbs → PSH-101 closes SDV-010 & SSV-001/002.',
  },
  {
    id: 'condensateBlowby',
    title: '2. Condensate Dump Valve Stuck Open (Gas Blowby)',
    area: 'Area 100 → 200',
    description: 'Mechanically sticks LV-101 at 100% open, rapidly draining the V-101 condensate liquid seal.',
    expected: 'V-101 condensate level plunges → LSL-101 (≤15%) slams SDV-101 shut to stop 950 psig gas from blowing into 120 psig V-201.',
  },
  {
    id: 'inletSlug',
    title: '3. Severe Inlet Liquid Slug (3.4× Liquid Surge)',
    area: 'Area 000 → 100',
    description: 'A terrain-induced liquid slug hits the inlet header, overwhelming LIC-101 and LIC-102.',
    expected: 'V-101 level rises rapidly → LSH-101/102 (≥85%) closes SDV-010 before liquid carries over into V-102 scrubber and K-101.',
  },
  {
    id: 'coolerFail',
    title: '4. Gas Aftercooler Fan Failure (E-101)',
    area: 'Area 100',
    description: 'Fin-fan cooler loses airflow, driving K-101 discharge temperature steadily past safe limits.',
    expected: 'High Temp Warning @ 265°F → TSH-104 (≥285°F) trips K-101, closes SDV-104 & BSDV-105, and opens BDV-104 to flare.',
  },
  {
    id: 'highOiw',
    title: '5. Produced Water Oil Carry-Under (EPA Violation)',
    area: 'Area 300',
    description: 'Separator emulsion upset drives dispersed oil into V-301 Produced Water Skim Vessel.',
    expected: 'AT-301 crosses 29 mg/L (EPA P2 Alarm) → ASH-301 (≥42 mg/L) trips P-301 and closes SDV-301 to prevent overboard sheen.',
  },
  {
    id: 'gasLeakSingle',
    title: '6A. Single Combustible Gas Detector (1oo2 Voting Test)',
    area: 'Area 400 F&G',
    description: 'Zone A detector ASH-401 senses 62% LEL while Zone B detector ASH-402 remains at 0% LEL.',
    expected: 'Raises P1 Alarm on ASH-401 ONLY — NO ESD trip! Demonstrates API 14C / IEC 61511 2oo2 voting to avoid nuisance shutdowns.',
  },
  {
    id: 'gasLeakConfirmed',
    title: '6B. Confirmed Hydrocarbon Gas Leak (2oo2 → ESD-2)',
    area: 'Area 400 F&G',
    description: 'Both ASH-401 and ASH-402 detect >50% LEL simultaneously across the process module.',
    expected: '2oo2 confirmed gas triggers ESD-2: closes ALL SSVs/SDVs and stops K-101, P-201, and P-301 (no blowdown).',
  },
  {
    id: 'fireTse',
    title: '7. Hydrocarbon Fire — Fusible Plug Loop Melt (TSE-401)',
    area: 'Area 400 ESS',
    description: 'Fire melts a 250°F fusible plug, bleeding the 60 psig pneumatic TSE loop to 0 psig.',
    expected: 'TSE-401 (<15 psig) triggers full ESD-1: shuts in facility, opens BDV-101 & BDV-104 (huge flare flame!), and starts Fire Deluge.',
  },
  {
    id: 'lubeOilFail',
    title: '8. Compressor Lube Oil Pump Failure (PSL-105)',
    area: 'Area 100',
    description: 'K-101 forced lubrication pressure drops from 55 psig toward 16 psig.',
    expected: 'Low alarm @ 35 psig → PSL-105 (≤25 psig) executes USD-K101 to save compressor bearings.',
  },
  {
    id: 'hydrateCooling',
    title: '9. Joule-Thomson Hydrate Cooling (TSL-101)',
    area: 'Area 100',
    description: 'Severe choke expansion cools V-101 gas/water below hydrate formation threshold.',
    expected: 'Low temp warning @ 55°F → TSL-101 (≤40°F) closes Train Inlet SDV-010.',
  },
  {
    id: 'tankOverflowTest',
    title: '10. Condensate Tank Sales Lockout / Overflow Test (T-201)',
    area: 'Area 200 Tank',
    description: 'Locks out LACT sales pump P-201 and speeds up tank filling so T-201 approaches atmospheric overflow limits.',
    expected: 'T-201 climbs past 78% (LAH-202 P2 Alarm) → LSH-202 (≥88%) closes upstream SDV-101 per API 14C ABJ tank protection.',
  },
];

export const FaultTrainer: React.FC<FaultTrainerProps> = ({
  state,
  onToggleFault,
  onRunTwoBarrierDemo,
  onRestoreNormal,
}) => {
  const activeCount = Object.values(state.faults).filter(Boolean).length;
  const bypassedCount = (Object.keys(state.sensors) as SensorTag[]).filter((t) => state.sensors[t].bypassed).length;

  return (
    <div style={{ overflowY: 'auto', flex: 1 }}>
      {/* Two-Barrier API 14C Featured Demos */}
      <div style={{ padding: '14px 14px 0 14px' }}>
        <div className="fp-card" style={{ borderColor: 'var(--alm-p4)' }}>
          <div className="fp-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldAlert size={18} color="var(--alm-p4)" />
              <div>
                <div style={{ fontWeight: 800, fontSize: 13 }}>API RP 14C Two-Barrier Live Demonstrations (Primary Bypassed → Secondary Mechanical PSV)</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Watch how API RP 14C protects pressure vessels even when a primary electronic SIS sensor is in Maintenance Bypass (MOS). Switch back to the <strong>Process HMI</strong> tab immediately after launching!
                </div>
              </div>
            </div>
            <button className="btn" onClick={onRestoreNormal}>
              <RotateCcw size={13} /> Reset Plant to Normal
            </button>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            <button className="btn btn-esd2" onClick={() => onRunTwoBarrierDemo('blowby')}>
              <Flame size={14} /> Demo A: Bypass LSL-101 + Stick LV-101 Open → Watch V-201 Gas Blowby &amp; PSV-201 Lift!
            </button>
            <button className="btn btn-esd1" onClick={() => onRunTwoBarrierDemo('overpressure')}>
              <Zap size={14} /> Demo B: Bypass PSH-101 + Block Gas Export → Watch V-101 Hit 1440 psig &amp; PSV-101 Lift!
            </button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Active injected faults: <strong>{activeCount}</strong> · Active MOS bypasses: <strong>{bypassedCount}</strong>
          </div>
        </div>
      </div>

      {/* Individual Fault Scenario Grid */}
      <div className="fault-grid">
        {FAULT_SCENARIOS.map((sc) => {
          const isActive = state.faults[sc.id];
          return (
            <div key={sc.id} className={`fault-card ${isActive ? 'active' : ''}`}>
              <div>
                <div className="fault-title">
                  <span>{sc.title}</span>
                  <span className="status-pill">{sc.area}</span>
                </div>
                <div className="fault-desc" style={{ marginTop: 6 }}>{sc.description}</div>
              </div>
              <div className="fault-expected">
                <strong>Expected API 14C Response:</strong> {sc.expected}
              </div>
              <button
                className={`btn ${isActive ? 'btn-esd2 armed' : ''}`}
                style={{ justifyContent: 'center' }}
                onClick={() => onToggleFault(sc.id, sc.title)}
              >
                {isActive ? 'ACTIVE — Click to Clear Fault' : 'Inject Fault Scenario'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
