import React from 'react';
import { ShieldAlert, ShieldCheck, Sliders, Power, X, RotateCcw, AlertTriangle } from 'lucide-react';
import { CAUSE_EFFECT_MATRIX } from '../sim/causeEffect';
import { ControllerTag, RotatingTag, SelectableItem, SensorTag, SimState, ValveTag } from '../sim/types';

interface FaceplateDrawerProps {
  state: SimState;
  selected: SelectableItem | null;
  onClose: () => void;
  onSelect: (item: SelectableItem) => void;
  onCommandValve: (tag: ValveTag, cmd: 'OPEN' | 'CLOSED') => void;
  onCommandRotating: (tag: RotatingTag, start: boolean) => void;
  onUpdateController: (tag: ControllerTag, patch: { mode?: 'AUTO' | 'MAN'; sp?: number; op?: number }) => void;
  onToggleBypass: (tag: SensorTag) => void;
  onToggleTankAutoSales: () => void;
  onResetSis: () => void;
}

const Sparkline: React.FC<{ values: number[]; min: number; max: number; sp?: number }> = ({ values, min, max, sp }) => {
  if (values.length < 2) return null;
  const w = 280;
  const h = 54;
  const normY = (v: number) => h - 4 - ((Math.max(min, Math.min(max, v)) - min) / (max - min || 1)) * (h - 8);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${normY(v).toFixed(1)}`).join(' ');
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} style={{ background: 'var(--bg-canvas)', borderRadius: 4, border: '1px solid var(--border-subtle)' }}>
      {sp !== undefined && (
        <line x1={0} y1={normY(sp)} x2={w} y2={normY(sp)} stroke="var(--alm-p4)" strokeWidth="1" strokeDasharray="3 3" opacity="0.7" />
      )}
      <polyline fill="none" stroke="var(--text-primary)" strokeWidth="1.6" points={pts} />
    </svg>
  );
};

export const FaceplateDrawer: React.FC<FaceplateDrawerProps> = ({
  state,
  selected,
  onClose,
  onSelect,
  onCommandValve,
  onCommandRotating,
  onUpdateController,
  onToggleBypass,
  onToggleTankAutoSales,
  onResetSis,
}) => {
  if (!selected) {
    // Default overview quick-inspect panel when nothing is selected
    const activeTrips = CAUSE_EFFECT_MATRIX.filter((r) => state.latchedCauses[r.causeId]);
    const bypassedSensors = (Object.keys(state.sensors) as SensorTag[]).filter((t) => state.sensors[t].bypassed);

    return (
      <aside className="hmi-drawer">
        <div className="drawer-header">
          <div>
            <div style={{ fontWeight: 800, fontSize: 12.5 }}>LEVEL 3 INSPECTOR</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Click any tag on the P&amp;ID</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sliders size={15} color="var(--text-secondary)" />
            <button className="btn mobile-inspector-btn" onClick={onClose} aria-label="Close inspector">
              <X size={13} />
            </button>
          </div>
        </div>
        <div className="drawer-body">
          <div className="fp-card">
            <div className="fp-row">
              <span style={{ fontWeight: 700 }}>SIS Safety Status</span>
              <span className={`status-pill ${activeTrips.length > 0 ? 'trip' : 'ok'}`}>
                {activeTrips.length > 0 ? `${activeTrips.length} LATCHED TRIP(S)` : 'HEALTHY'}
              </span>
            </div>
            {activeTrips.length === 0 ? (
              <div className="fp-label">All API RP 14C safety loops normal. No active shutdown latches.</div>
            ) : (
              <>
                {activeTrips.map((r) => (
                  <div key={r.causeId} style={{ fontSize: 11, color: 'var(--alm-p1)', fontWeight: 600 }}>
                    • [{r.shutdownLevel}] {r.tagLabel}: {r.description}
                  </div>
                ))}
                <button className="btn btn-reset" onClick={onResetSis} style={{ justifyContent: 'center', marginTop: 4 }}>
                  <RotateCcw size={13} /> Reset Cleared SIS Latches (BSEE P-101)
                </button>
              </>
            )}
          </div>

          <div className="fp-card">
            <div className="fp-row">
              <span style={{ fontWeight: 700 }}>Active MOS Bypasses</span>
              <span className={`status-pill ${bypassedSensors.length > 0 ? 'bypass' : ''}`}>{bypassedSensors.length}</span>
            </div>
            {bypassedSensors.length === 0 ? (
              <div className="fp-label">No sensors bypassed. Click any PSH/LSL/etc. pill on the schematic to test Two-Barrier MOS bypasses.</div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {bypassedSensors.map((tag) => (
                  <button key={tag} className="btn" style={{ borderColor: 'var(--alm-p4)', color: 'var(--alm-p4)' }} onClick={() => onSelect({ kind: 'sensor', tag })}>
                    {tag} (MOS)
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="fp-card">
            <div style={{ fontWeight: 700, fontSize: 12 }}>Quick Equipment Access</div>
            <div className="sensor-grid">
              {(['V-101', 'V-102', 'V-201', 'T-201', 'V-301', 'V-401'] as const).map((v) => (
                <button key={v} className="sensor-btn" onClick={() => onSelect({ kind: 'vessel', tag: v })}>
                  <span className="mono" style={{ fontWeight: 800, fontSize: 11.5 }}>{v}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {v === 'T-201' ? `${state.pv.t201Level.toFixed(0)}% (${state.pv.t201VolumeBbl.toFixed(0)} BBL)` : 'Vessel Overview'}
                  </span>
                </button>
              ))}
              {(['K-101', 'P-201', 'P-301'] as const).map((r) => (
                <button
                  key={r}
                  className={`sensor-btn ${state.rotating[r].sisTripped ? 'tripped' : ''}`}
                  onClick={() => onSelect({ kind: 'rotating', tag: r })}
                >
                  <span className="mono" style={{ fontWeight: 800, fontSize: 11.5 }}>{r}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {state.rotating[r].sisTripped ? 'TRIPPED' : state.rotating[r].running ? 'RUNNING' : 'STOPPED'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // --- CONTROLLER FACEPLATE ---
  if (selected.kind === 'controller') {
    const c = state.controllers[selected.tag];
    const trendValues = state.trends.map((pt) => {
      if (c.tag === 'PIC-101') return pt.v101P;
      if (c.tag === 'LIC-101') return pt.v101Cond;
      if (c.tag === 'LIC-102') return pt.v101Water;
      if (c.tag === 'PIC-201') return pt.v201P;
      if (c.tag === 'PIC-301') return pt.v301P;
      return c.pv;
    });

    return (
      <aside className="hmi-drawer">
        <div className="drawer-header">
          <div>
            <div className="mono" style={{ fontWeight: 800, fontSize: 14 }}>{c.tag} · {c.valveTag}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{c.label} ({c.area})</div>
          </div>
          <button className="btn" onClick={onClose} aria-label="Close faceplate"><X size={14} /></button>
        </div>
        <div className="drawer-body">
          {c.stuckAt !== null && (
            <div className="fp-card" style={{ borderColor: 'var(--alm-p2)', background: 'var(--alm-p2-bg)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--alm-p2)', fontWeight: 800 }}>
                <AlertTriangle size={14} /> MECHANICAL FAULT: {c.valveTag} STUCK AT {c.stuckAt}%
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-primary)' }}>
                BPCS loop cannot move the valve stem. Clear the fault in the Trainer tab or isolate via upstream/downstream SDV!
              </div>
            </div>
          )}

          <div className="fp-card">
            <div className="fp-row">
              <span className="fp-label">PROCESS VARIABLE (PV)</span>
              <span className={`status-pill ${c.mode === 'AUTO' ? 'ok' : 'warn'}`}>{c.mode}</span>
            </div>
            <div className="fp-bigval mono">
              {c.pv.toFixed(1)} <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.unit}</span>
            </div>
            <Sparkline values={trendValues} min={c.min} max={c.max} sp={c.sp} />
            <div className="fp-row" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
              <span>Range: {c.min}–{c.max} {c.unit}</span>
              <span>Fail-Safe: {c.failSafe}</span>
            </div>
          </div>

          <div className="fp-card">
            <div className="fp-row">
              <span style={{ fontWeight: 700 }}>Control Mode</span>
              <div style={{ display: 'flex', gap: 5 }}>
                <button className={`btn ${c.mode === 'AUTO' ? 'active' : ''}`} onClick={() => onUpdateController(c.tag, { mode: 'AUTO' })}>
                  AUTO
                </button>
                <button className={`btn ${c.mode === 'MAN' ? 'active' : ''}`} onClick={() => onUpdateController(c.tag, { mode: 'MAN' })}>
                  MANUAL
                </button>
              </div>
            </div>

            <div style={{ marginTop: 4 }}>
              <div className="fp-row">
                <span className="fp-label">SETPOINT (SP)</span>
                <span className="mono" style={{ fontWeight: 700 }}>{c.sp.toFixed(1)} {c.unit}</span>
              </div>
              <input
                type="range"
                className="fp-slider"
                min={c.min}
                max={c.max}
                step={(c.max - c.min) / 100}
                value={c.sp}
                disabled={c.mode !== 'AUTO'}
                onChange={(e) => onUpdateController(c.tag, { sp: Number(e.target.value) })}
              />
            </div>

            <div>
              <div className="fp-row">
                <span className="fp-label">VALVE OUTPUT (OP)</span>
                <span className="mono" style={{ fontWeight: 700 }}>{c.op.toFixed(1)} %</span>
              </div>
              <input
                type="range"
                className="fp-slider"
                min={0}
                max={100}
                step={1}
                value={c.op}
                disabled={c.mode !== 'MAN' || c.stuckAt !== null}
                onChange={(e) => onUpdateController(c.tag, { op: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="fp-card">
            <div style={{ fontWeight: 700, fontSize: 11.5 }}>Normal Envelope &amp; DCS Alarms</div>
            <div className="fp-row"><span className="fp-label">Normal Band</span><span className="mono">{c.normalMin} – {c.normalMax} {c.unit}</span></div>
            {c.alarmLow !== undefined && <div className="fp-row"><span className="fp-label">Low Alarm (P2)</span><span className="mono">{c.alarmLow} {c.unit}</span></div>}
            {c.alarmHigh !== undefined && <div className="fp-row"><span className="fp-label">High Alarm (P2)</span><span className="mono">{c.alarmHigh} {c.unit}</span></div>}
          </div>
        </div>
      </aside>
    );
  }

  // --- VALVE FACEPLATE ---
  if (selected.kind === 'valve') {
    const v = state.valves[selected.tag];
    return (
      <aside className="hmi-drawer">
        <div className="drawer-header">
          <div>
            <div className="mono" style={{ fontWeight: 800, fontSize: 14 }}>{v.tag}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{v.label}</div>
          </div>
          <button className="btn" onClick={onClose}><X size={14} /></button>
        </div>
        <div className="drawer-body">
          <div className="fp-card">
            <div className="fp-row">
              <span className="fp-label">VALVE POSITION</span>
              <span className={`status-pill ${v.sisForced ? 'trip' : 'ok'}`}>
                {v.sisForced ? 'SIS INTERLOCKED' : v.pos > 50 ? 'OPEN' : 'CLOSED'}
              </span>
            </div>
            <div className="fp-bigval mono">{v.pos.toFixed(0)}%</div>
            <div style={{ height: 8, background: 'var(--mai-track)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ width: `${v.pos}%`, height: '100%', background: v.sisForced ? 'var(--alm-p1)' : 'var(--equip-run)', transition: 'width 0.1s' }} />
            </div>
            <div className="fp-row" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              <span>Type: {v.type}</span>
              <span>Fail-Safe: {v.failSafe === 'FC' ? 'Fail-Close (FC)' : 'Fail-Open (FO)'}</span>
            </div>
          </div>

          <div className="fp-card">
            <div style={{ fontWeight: 700 }}>Operator Command</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className={`btn ${v.cmd === 'OPEN' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                disabled={v.sisForced}
                onClick={() => onCommandValve(v.tag, 'OPEN')}
              >
                OPEN
              </button>
              <button
                className={`btn ${v.cmd === 'CLOSED' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                disabled={v.sisForced}
                onClick={() => onCommandValve(v.tag, 'CLOSED')}
              >
                CLOSE
              </button>
            </div>
            {v.sisForced && (
              <div style={{ marginTop: 4, fontSize: 11.5, color: 'var(--alm-p1)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 700 }}>Command blocked by API 14C SIS interlock:</div>
                {v.blockingCauses.map((cid) => {
                  const row = CAUSE_EFFECT_MATRIX.find((r) => r.causeId === cid);
                  return <div key={cid}>• {row?.tagLabel}: {row?.description}</div>;
                })}
                <button className="btn btn-reset" onClick={onResetSis} style={{ justifyContent: 'center' }}>
                  <RotateCcw size={13} /> Attempt SIS Reset
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    );
  }

  // --- ROTATING EQUIPMENT FACEPLATE ---
  if (selected.kind === 'rotating') {
    const r = state.rotating[selected.tag];
    const { pv } = state;
    return (
      <aside className="hmi-drawer">
        <div className="drawer-header">
          <div>
            <div className="mono" style={{ fontWeight: 800, fontSize: 14 }}>{r.tag}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{r.label} ({r.hp} HP)</div>
          </div>
          <button className="btn" onClick={onClose}><X size={14} /></button>
        </div>
        <div className="drawer-body">
          <div className="fp-card">
            <div className="fp-row">
              <span className="fp-label">DRIVER STATE</span>
              <span className={`status-pill ${r.sisTripped ? 'trip' : r.running ? 'ok' : ''}`}>
                {r.sisTripped ? 'SIS TRIPPED' : r.running ? 'RUNNING' : 'STOPPED'}
              </span>
            </div>
            <div className="fp-bigval mono">{r.speedPct.toFixed(0)}% <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>RPM</span></div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className={`btn ${r.running ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                disabled={r.sisTripped}
                onClick={() => onCommandRotating(r.tag, true)}
              >
                <Power size={13} /> START
              </button>
              <button
                className={`btn ${!r.running ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => onCommandRotating(r.tag, false)}
              >
                STOP
              </button>
            </div>
            {r.sisTripped && (
              <div style={{ fontSize: 11.5, color: 'var(--alm-p1)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 700 }}>Start Permissive Blocked by SIS:</div>
                {r.blockingCauses.map((cid) => {
                  const row = CAUSE_EFFECT_MATRIX.find((x) => x.causeId === cid);
                  return <div key={cid}>• {row?.tagLabel}: {row?.description}</div>;
                })}
                <button className="btn btn-reset" onClick={onResetSis} style={{ justifyContent: 'center' }}>
                  <RotateCcw size={13} /> Reset SIS Latches
                </button>
              </div>
            )}
          </div>

          {r.tag === 'K-101' && (
            <div className="fp-card">
              <div style={{ fontWeight: 700, fontSize: 12 }}>Compressor Telemetry (API 14C &gt;1000 HP)</div>
              <div className="fp-row"><span className="fp-label">Suction Pressure</span><span className="mono">{pv.k101SuctionP.toFixed(0)} psig</span></div>
              <div className="fp-row"><span className="fp-label">Discharge Pressure</span><span className="mono">{pv.k101DischP.toFixed(0)} psig</span></div>
              <div className="fp-row"><span className="fp-label">Discharge Temp</span><span className="mono">{pv.k101DischTemp.toFixed(1)} °F</span></div>
              <div className="fp-row"><span className="fp-label">Aftercooler E-101 Out</span><span className="mono">{pv.k101AfterCoolTemp.toFixed(1)} °F</span></div>
              <div className="fp-row"><span className="fp-label">Bearing Vibration</span><span className="mono">{pv.k101Vibration.toFixed(2)} in/s</span></div>
              <div className="fp-row"><span className="fp-label">Lube Oil Pressure</span><span className="mono">{pv.k101LubeOilP.toFixed(1)} psig</span></div>
            </div>
          )}
        </div>
      </aside>
    );
  }

  // --- SIS SENSOR FACEPLATE (with Maintenance Override / MOS Bypass!) ---
  if (selected.kind === 'sensor') {
    const s = state.sensors[selected.tag];
    const row = CAUSE_EFFECT_MATRIX.find((r) => r.causeId === s.causeId);

    return (
      <aside className="hmi-drawer">
        <div className="drawer-header">
          <div>
            <div className="mono" style={{ fontWeight: 800, fontSize: 14 }}>{s.tag}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
          <button className="btn" onClick={onClose}><X size={14} /></button>
        </div>
        <div className="drawer-body">
          <div className="fp-card">
            <div className="fp-row">
              <span className="fp-label">SIS SENSOR VALUE</span>
              <span className={`status-pill ${s.latched ? 'trip' : s.bypassed ? 'bypass' : 'ok'}`}>
                {s.bypassed ? 'MOS BYPASSED' : s.latched ? 'TRIPPED / LATCHED' : 'NORMAL'}
              </span>
            </div>
            <div className="fp-bigval mono">
              {s.value.toFixed(s.unit === 'in/s' ? 2 : 1)} <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.unit}</span>
            </div>
            <div className="fp-row">
              <span className="fp-label">API 14C Trip Setpoint ({s.direction})</span>
              <span className="mono" style={{ fontWeight: 700, color: 'var(--alm-p1)' }}>
                {s.direction === 'HIGH' ? '≥' : '≤'} {s.tripLimit} {s.unit}
              </span>
            </div>
            {s.alarmLimit !== undefined && (
              <div className="fp-row">
                <span className="fp-label">DCS Pre-Alarm (P2)</span>
                <span className="mono">{s.alarmLimit} {s.unit}</span>
              </div>
            )}
          </div>

          <div className="fp-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
              {s.bypassed ? <ShieldAlert size={15} color="var(--alm-p4)" /> : <ShieldCheck size={15} color="var(--ok-muted)" />}
              Maintenance Override (MOS)
            </div>
            <div className="fp-label" style={{ lineHeight: 1.4 }}>
              Bypassing this primary API 14C sensor inhibits its automatic shutdown trip so you can test the independent <strong>Secondary Barrier</strong> (e.g., mechanical PSV relief).
            </div>
            <button
              className="btn"
              style={{
                justifyContent: 'center',
                borderColor: s.bypassed ? 'var(--alm-p4)' : 'var(--border-strong)',
                background: s.bypassed ? 'var(--alm-p4-bg)' : undefined,
                color: s.bypassed ? 'var(--alm-p4)' : undefined,
              }}
              onClick={() => onToggleBypass(s.tag)}
            >
              {s.bypassed ? 'REMOVE MOS BYPASS (Restore SIS)' : 'ENABLE MOS BYPASS (Inhibit Trip)'}
            </button>
          </div>

          {row && (
            <div className="fp-card">
              <div style={{ fontWeight: 700, fontSize: 12 }}>API RP 14C Two-Barrier Basis</div>
              <div className="fp-label"><strong>Undesirable Event:</strong> {row.undesirableEvent}</div>
              <div className="fp-label"><strong>Primary Barrier:</strong> {row.api14cPrimary}</div>
              <div className="fp-label"><strong>Secondary Barrier:</strong> {row.api14cSecondary}</div>
              <div className="fp-row" style={{ marginTop: 2 }}>
                <span className="fp-label">Voting / Level</span>
                <span className="mono">{row.voting} · {row.shutdownLevel}</span>
              </div>
            </div>
          )}
        </div>
      </aside>
    );
  }

  // --- PSV FACEPLATE ---
  if (selected.kind === 'psv') {
    const p = state.psvs[selected.tag];
    return (
      <aside className="hmi-drawer">
        <div className="drawer-header">
          <div>
            <div className="mono" style={{ fontWeight: 800, fontSize: 14 }}>{p.tag}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Mechanical Pressure Safety Valve ({p.vessel})</div>
          </div>
          <button className="btn" onClick={onClose}><X size={14} /></button>
        </div>
        <div className="drawer-body">
          <div className="fp-card">
            <div className="fp-row">
              <span className="fp-label">RELIEF STATUS</span>
              <span className={`status-pill ${p.lifting ? 'trip' : 'ok'}`}>{p.lifting ? 'LIFTING TO FLARE!' : 'SEATED'}</span>
            </div>
            <div className="fp-row"><span className="fp-label">Set Pressure (API 520)</span><span className="mono" style={{ fontWeight: 700 }}>{p.setPressure} psig</span></div>
            <div className="fp-row"><span className="fp-label">Current Relief Flow</span><span className="mono">{p.reliefRate.toFixed(1)} MMSCFD</span></div>
            <div className="fp-label" style={{ marginTop: 4 }}>
              Independent mechanical secondary barrier discharging to Closed Flare Header (V-401 → FL-401). Cannot be bypassed electrically.
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // --- VESSEL OVERVIEW FACEPLATE ---
  const vesselTag = selected.tag;
  const vesselSensors = (Object.keys(state.sensors) as SensorTag[]).filter((t) => state.sensors[t].component === vesselTag);
  const vesselCtrls = (Object.keys(state.controllers) as ControllerTag[]).filter((t) => state.controllers[t].label.includes(vesselTag));

  const vesselSpecs: Record<typeof vesselTag, { name: string; mawp: string; service: string }> = {
    'V-101': { name: 'HP 3-Phase Production Separator', mawp: '1,440 psig @ 200°F', service: 'Bulk Gas / Condensate / Produced Water Separation (API 12J)' },
    'V-102': { name: 'Gas Suction Scrubber', mawp: '1,440 psig @ 200°F', service: 'Mist & Liquid Knock-Out upstream of K-101 Compressor' },
    'V-201': { name: 'LP Condensate Flash / Stabilizer', mawp: '250 psig @ 250°F', service: 'Light-end degassing & RVP stabilization (<10 psia) feeding T-201' },
    'T-201': { name: 'Atmospheric Condensate Storage Tank', mawp: 'Atmospheric (ABJ, 5,000 BBL)', service: 'Fills slowly from V-201; LACT condensate sales pumped via P-201' },
    'V-301': { name: 'Produced Water Degasser & Skim', mawp: '75 psig @ 180°F', service: 'Dissolved gas removal & EPA Oil-in-Water skimming (≤29 mg/L)' },
    'V-401': { name: 'Flare Knock-Out Drum', mawp: '100 psig @ 250°F', service: 'Captures liquid droplets ahead of FL-401 Flare Stack (API 521)' },
  };
  const spec = vesselSpecs[vesselTag];

  return (
    <aside className="hmi-drawer">
      <div className="drawer-header">
        <div>
          <div className="mono" style={{ fontWeight: 800, fontSize: 14 }}>{vesselTag}</div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{spec.name}</div>
        </div>
        <button className="btn" onClick={onClose}><X size={14} /></button>
      </div>
      <div className="drawer-body">
        <div className="fp-card">
          <div className="fp-row"><span className="fp-label">Design MAWP</span><span className="mono" style={{ fontWeight: 700 }}>{spec.mawp}</span></div>
          <div className="fp-label">{spec.service}</div>
        </div>

        {vesselTag === 'T-201' && (
          <div className="fp-card">
            <div className="fp-row">
              <span style={{ fontWeight: 700 }}>Tank Inventory &amp; LACT Sales</span>
              <span className={`status-pill ${state.rotating['P-201'].running ? 'bypass' : 'ok'}`}>
                {state.rotating['P-201'].running ? 'SELLING' : 'FILLING'}
              </span>
            </div>
            <div className="fp-bigval mono">
              {state.pv.t201Level.toFixed(1)}%{' '}
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                ({state.pv.t201VolumeBbl.toFixed(0)} / {state.pv.t201CapacityBbl} BBL)
              </span>
            </div>
            <Sparkline values={state.trends.map((pt) => pt.t201Lvl)} min={0} max={100} sp={65} />
            <div className="fp-row"><span className="fp-label">Inflow from V-201</span><span className="mono">{state.pv.v201ToTankBpd.toFixed(0)} BPD</span></div>
            <div className="fp-row"><span className="fp-label">LACT Sales Outflow (P-201)</span><span className="mono" style={{ fontWeight: 700 }}>{state.pv.condExportBpd.toFixed(0)} BPD</span></div>
            <div className="fp-row"><span className="fp-label">Cumulative Sales Totalizer</span><span className="mono">{Math.round(state.pv.condSoldTotalBbl).toLocaleString()} BBL</span></div>
            <div className="fp-row"><span className="fp-label">Blanket Pressure (PVSV-201)</span><span className="mono">{state.pv.t201PressurePsig.toFixed(2)} psig</span></div>

            <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
              <button
                className={`btn ${state.rotating['P-201'].running ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                disabled={state.rotating['P-201'].sisTripped}
                onClick={() => onCommandRotating('P-201', !state.rotating['P-201'].running)}
              >
                <Power size={13} /> {state.rotating['P-201'].running ? 'STOP SALES (P-201)' : 'START SALES (P-201)'}
              </button>
            </div>
            <button
              className={`btn ${state.pv.t201AutoSales ? 'active' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={onToggleTankAutoSales}
            >
              Auto-Batch Sales (65%→35%): {state.pv.t201AutoSales ? 'ON' : 'OFF (Manual)'}
            </button>
          </div>
        )}

        {vesselCtrls.length > 0 && (
          <div className="fp-card">
            <div style={{ fontWeight: 700, fontSize: 12 }}>BPCS Control Loops</div>
            <div className="sensor-grid">
              {vesselCtrls.map((ct) => (
                <button key={ct} className="sensor-btn" onClick={() => onSelect({ kind: 'controller', tag: ct })}>
                  <span className="mono" style={{ fontWeight: 800 }}>{ct}</span>
                  <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                    {state.controllers[ct].pv.toFixed(0)} {state.controllers[ct].unit} ({state.controllers[ct].mode})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="fp-card">
          <div style={{ fontWeight: 700, fontSize: 12 }}>API RP 14C Safety Devices (Click for MOS)</div>
          <div className="sensor-grid">
            {vesselSensors.map((st) => {
              const s = state.sensors[st];
              return (
                <button
                  key={st}
                  className={`sensor-btn ${s.latched ? 'tripped' : s.bypassed ? 'bypassed' : ''}`}
                  onClick={() => onSelect({ kind: 'sensor', tag: st })}
                >
                  <span className="mono" style={{ fontWeight: 800 }}>{st}{s.bypassed ? ' (MOS)' : ''}</span>
                  <span className="mono" style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                    {s.value.toFixed(0)} / {s.tripLimit} {s.unit}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
