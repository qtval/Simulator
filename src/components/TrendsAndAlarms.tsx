import React from 'react';
import { CheckCheck } from 'lucide-react';
import { AlarmPriority, SimState, TrendPoint } from '../sim/types';

interface TrendsAndAlarmsProps {
  state: SimState;
  onAckSingle: (id: string) => void;
  onAckAll: () => void;
}

const PriorityGlyph: React.FC<{ p: AlarmPriority }> = ({ p }) => {
  if (p === 1) return <span style={{ color: 'var(--alm-p1)', fontWeight: 900 }}>■ P1</span>;
  if (p === 2) return <span style={{ color: 'var(--alm-p2)', fontWeight: 900 }}>▲ P2</span>;
  if (p === 3) return <span style={{ color: 'var(--alm-p3)', fontWeight: 900 }}>◆ P3</span>;
  return <span style={{ color: 'var(--alm-p4)', fontWeight: 900 }}>● P4</span>;
};

const MultiTrendChart: React.FC<{
  title: string;
  unit: string;
  data: TrendPoint[];
  min: number;
  max: number;
  series: { key: keyof TrendPoint; label: string; color: string }[];
  tripLine?: { value: number; label: string };
}> = ({ title, unit, data, min, max, series, tripLine }) => {
  const w = 520;
  const h = 150;
  const padL = 42;
  const padR = 10;
  const padT = 12;
  const padB = 18;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const yOf = (v: number) => padT + plotH - ((Math.max(min, Math.min(max, v)) - min) / (max - min || 1)) * plotH;
  const xOf = (i: number) => padL + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW);

  const latest = data[data.length - 1];

  return (
    <div className="trend-card">
      <div className="trend-header">
        <span style={{ fontWeight: 700, fontSize: 12 }}>{title}</span>
        <div style={{ display: 'flex', gap: 10, fontSize: 11 }}>
          {series.map((s) => (
            <span key={s.label} className="mono" style={{ color: s.color, fontWeight: 700 }}>
              ● {s.label}: {latest ? Number(latest[s.key]).toFixed(1) : '—'} {unit}
            </span>
          ))}
        </div>
      </div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ background: 'var(--bg-canvas)', borderRadius: 4, border: '1px solid var(--border-subtle)' }}>
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const val = min + (max - min) * frac;
          const y = yOf(val);
          return (
            <g key={frac}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--border-subtle)" strokeWidth="0.7" />
              <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="9" fill="var(--text-muted)" className="mono">
                {val.toFixed(0)}
              </text>
            </g>
          );
        })}

        {tripLine && (
          <g>
            <line
              x1={padL}
              y1={yOf(tripLine.value)}
              x2={w - padR}
              y2={yOf(tripLine.value)}
              stroke="var(--alm-p1)"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            <text x={w - padR - 4} y={yOf(tripLine.value) - 3} textAnchor="end" fontSize="8.5" fontWeight="700" fill="var(--alm-p1)" className="mono">
              {tripLine.label} ({tripLine.value})
            </text>
          </g>
        )}

        {series.map((s) => {
          const pts = data.map((pt, i) => `${xOf(i).toFixed(1)},${yOf(Number(pt[s.key])).toFixed(1)}`).join(' ');
          return <polyline key={s.label} fill="none" stroke={s.color} strokeWidth="2" points={pts} />;
        })}
      </svg>
    </div>
  );
};

export const TrendsAndAlarms: React.FC<TrendsAndAlarmsProps> = ({ state, onAckSingle, onAckAll }) => {
  return (
    <div style={{ overflowY: 'auto', flex: 1 }}>
      {/* 4 Multi-Pen Strip Charts */}
      <div className="trends-grid">
        <MultiTrendChart
          title="HP System Pressures (V-101 & K-101 Discharge)"
          unit="psig"
          data={state.trends}
          min={600}
          max={1520}
          series={[
            { key: 'v101P', label: 'V-101 P', color: '#64b5f6' },
            { key: 'k101DischP', label: 'K-101 Disch', color: '#cfd8dc' },
          ]}
          tripLine={{ value: 1100, label: 'PSH-101' }}
        />

        <MultiTrendChart
          title="V-101 Separator & T-201 Condensate Tank Levels"
          unit="%"
          data={state.trends}
          min={0}
          max={100}
          series={[
            { key: 'v101Cond', label: 'V-101 Cond', color: '#ffb74d' },
            { key: 'v101Water', label: 'V-101 Water', color: '#4fc3f7' },
            { key: 't201Lvl', label: 'T-201 Tank', color: '#aed581' },
          ]}
          tripLine={{ value: 88, label: 'LSH-202 Tank' }}
        />

        <MultiTrendChart
          title="LP Vessels & Flare Relief (Blowby / Blowdown)"
          unit="psig / MMSCFD"
          data={state.trends}
          min={0}
          max={280}
          series={[
            { key: 'v201P', label: 'V-201 P (psig)', color: '#ce93d8' },
            { key: 'v301P', label: 'V-301 P (psig)', color: '#80cbc4' },
            { key: 'flareRate', label: 'Flare (MMSCFD)', color: '#ff8a65' },
          ]}
          tripLine={{ value: 250, label: 'PSV-201' }}
        />

        <MultiTrendChart
          title="Compressor Temp, Sales Gas & Water OIW"
          unit=""
          data={state.trends}
          min={0}
          max={320}
          series={[
            { key: 'k101Temp', label: 'K-101 °F', color: '#ef9a9a' },
            { key: 'gasExport', label: 'Gas MMSCFD', color: '#a5d6a7' },
            { key: 'oiw', label: 'OIW mg/L', color: '#4dd0e1' },
          ]}
          tripLine={{ value: 285, label: 'TSH-104' }}
        />
      </div>

      {/* Active ISA-18.2 Alarm Summary */}
      <div className="soe-panel" style={{ marginBottom: 14 }}>
        <div className="drawer-header">
          <div style={{ fontWeight: 800, fontSize: 12 }}>ISA-18.2 ACTIVE ALARM SUMMARY ({state.alarms.length})</div>
          <button className="btn" onClick={onAckAll} disabled={state.alarms.every((a) => a.acked)}>
            <CheckCheck size={13} /> Acknowledge All
          </button>
        </div>
        <table className="soe-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Priority</th>
              <th>Tag</th>
              <th>Condition</th>
              <th>Value</th>
              <th>State</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {state.alarms.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 14 }}>
                  No active or unacknowledged alarms — Facility operating inside normal ISA-101 envelope.
                </td>
              </tr>
            ) : (
              state.alarms.map((a) => (
                <tr key={a.id} className={!a.acked && a.priority === 1 ? 'flash-p1' : undefined}>
                  <td className="mono">{a.wallTime}</td>
                  <td className="mono"><PriorityGlyph p={a.priority} /></td>
                  <td className="mono" style={{ fontWeight: 700 }}>{a.tag}</td>
                  <td>{a.message}</td>
                  <td className="mono">{a.valueStr}</td>
                  <td>
                    <span className={`status-pill ${a.active ? (a.priority === 1 ? 'trip' : a.priority === 4 ? 'bypass' : 'warn') : ''}`}>
                      {a.active ? (a.acked ? 'ACT / ACK' : 'ACT / UNACK') : 'CLEARED / UNACK'}
                    </span>
                  </td>
                  <td>
                    {!a.acked && (
                      <button className="btn" onClick={() => onAckSingle(a.id)}>
                        ACK
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Sequence of Events (SOE) Historian */}
      <div className="soe-panel">
        <div className="drawer-header">
          <div style={{ fontWeight: 800, fontSize: 12 }}>SEQUENCE OF EVENTS (SOE) HISTORIAN</div>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Chronological audit trail (newest first)</span>
        </div>
        <div style={{ maxHeight: 280, overflowY: 'auto' }}>
          <table className="soe-table">
            <thead>
              <tr>
                <th>Wall Time</th>
                <th>Sim T+</th>
                <th>Category</th>
                <th>Tag</th>
                <th>Event Description</th>
              </tr>
            </thead>
            <tbody>
              {state.soe.map((ev) => (
                <tr key={ev.id}>
                  <td className="mono">{ev.wallTime}</td>
                  <td className="mono">{ev.simTime.toFixed(1)}s</td>
                  <td className="mono">
                    <span className={`status-pill ${ev.severity === 'crit' ? 'trip' : ev.severity === 'high' ? 'warn' : ev.severity === 'med' ? 'bypass' : ''}`}>
                      {ev.category}
                    </span>
                  </td>
                  <td className="mono" style={{ fontWeight: 700 }}>{ev.tag}</td>
                  <td>{ev.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
