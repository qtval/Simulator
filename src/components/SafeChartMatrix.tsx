import React, { useState } from 'react';
import { CAUSE_EFFECT_MATRIX, CauseEffectRow, EFFECT_COLUMNS } from '../sim/causeEffect';
import { SelectableItem, SimState } from '../sim/types';

interface SafeChartMatrixProps {
  state: SimState;
  onSelect: (item: SelectableItem) => void;
}

export const SafeChartMatrix: React.FC<SafeChartMatrixProps> = ({ state, onSelect }) => {
  const [selectedRow, setSelectedRow] = useState<CauseEffectRow>(CAUSE_EFFECT_MATRIX[7]); // Default PSH-101

  return (
    <div className="matrix-container">
      {/* Top API 14C Selected Row Inspector */}
      <div
        className="fp-card"
        style={{
          marginBottom: 12,
          borderColor: state.latchedCauses[selectedRow.causeId] ? 'var(--alm-p1)' : 'var(--border-strong)',
        }}
      >
        <div className="fp-row">
          <div>
            <span className="mono" style={{ fontWeight: 800, fontSize: 13 }}>{selectedRow.tagLabel}</span>
            <span style={{ marginLeft: 8, fontWeight: 700 }}>{selectedRow.description}</span>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span className="status-pill">{selectedRow.component}</span>
            <span className="status-pill">Voting: {selectedRow.voting}</span>
            <span className={`status-pill ${state.latchedCauses[selectedRow.causeId] ? 'trip' : 'ok'}`}>
              {state.latchedCauses[selectedRow.causeId] ? `TRIPPED (${selectedRow.shutdownLevel})` : selectedRow.shutdownLevel}
            </span>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, fontSize: 11.5 }}>
          <div>
            <div className="fp-label">Undesirable Event (API 14C SAT)</div>
            <div style={{ fontWeight: 600 }}>{selectedRow.undesirableEvent}</div>
          </div>
          <div>
            <div className="fp-label">Primary Barrier</div>
            <div>{selectedRow.api14cPrimary}</div>
          </div>
          <div>
            <div className="fp-label">Independent Secondary Barrier</div>
            <div>{selectedRow.api14cSecondary}</div>
          </div>
        </div>
        {selectedRow.sensorTags.length > 0 && (
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 2 }}>
            <span className="fp-label">Inspect / MOS Bypass Sensor:</span>
            {selectedRow.sensorTags.map((st) => {
              const s = state.sensors[st];
              return (
                <button
                  key={st}
                  className="btn"
                  style={{
                    borderColor: s.latched ? 'var(--alm-p1)' : s.bypassed ? 'var(--alm-p4)' : undefined,
                    color: s.latched ? 'var(--alm-p1)' : s.bypassed ? 'var(--alm-p4)' : undefined,
                  }}
                  onClick={() => onSelect({ kind: 'sensor', tag: st })}
                >
                  {st}: {s.value.toFixed(1)} {s.unit} {s.bypassed ? '(BYPASSED)' : ''}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Live SAFE Chart / Cause & Effect Table */}
      <table className="matrix-table">
        <thead>
          <tr>
            <th style={{ textAlign: 'left', minWidth: 110 }}>Cause Tag</th>
            <th style={{ textAlign: 'left', minWidth: 220 }}>API RP 14C Initiating Condition</th>
            <th>Vote</th>
            <th>Level</th>
            <th>State</th>
            {EFFECT_COLUMNS.map((col) => (
              <th key={col.id} title={col.desc} className="mono" style={{ fontSize: 9.5, minWidth: 52 }}>
                <div>{col.short}</div>
                <div style={{ fontSize: 8, color: 'var(--text-muted)', fontWeight: 500 }}>{col.group}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CAUSE_EFFECT_MATRIX.map((row) => {
            const tripped = state.latchedCauses[row.causeId];
            const activeNow = state.activeCauses[row.causeId];
            const anyBypassed = row.sensorTags.some((t) => state.sensors[t].bypassed);
            const isSel = selectedRow.causeId === row.causeId;

            return (
              <tr
                key={row.causeId}
                onClick={() => setSelectedRow(row)}
                className={tripped ? 'matrix-row-tripped' : anyBypassed ? 'matrix-row-bypassed' : undefined}
                style={{
                  cursor: 'pointer',
                  outline: isSel ? '1.5px solid var(--alm-p4)' : undefined,
                }}
              >
                <td className="left mono" style={{ fontWeight: 700 }}>{row.tagLabel}</td>
                <td className="left">{row.description}</td>
                <td className="mono">{row.voting}</td>
                <td className="mono" style={{ fontWeight: 700 }}>{row.shutdownLevel}</td>
                <td>
                  <span className={`status-pill ${tripped ? 'trip' : anyBypassed ? 'bypass' : ''}`} style={{ fontSize: 9.5 }}>
                    {tripped ? (activeNow ? 'ACTIVE' : 'LATCH') : anyBypassed ? 'MOS' : 'OK'}
                  </span>
                </td>
                {EFFECT_COLUMNS.map((col) => {
                  const action = row.effects[col.id];
                  if (!action) return <td key={col.id} style={{ color: 'var(--text-muted)' }}>·</td>;
                  return (
                    <td
                      key={col.id}
                      className={`mono ${tripped ? 'matrix-cell-active' : 'matrix-cell-hit'}`}
                      title={`${row.tagLabel} → ${col.short}: ${
                        action === 'C' ? 'Close' : action === 'O' ? 'Open Blowdown' : action === 'T' ? 'Trip Driver' : 'Start Deluge'
                      }`}
                    >
                      {action}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-secondary)', display: 'flex', gap: 16 }}>
        <span><strong>C</strong> = Close Valve (Fail-Close)</span>
        <span><strong>O</strong> = Open Blowdown Valve (Fail-Open)</span>
        <span><strong>T</strong> = Trip Rotating Machinery</span>
        <span><strong>D</strong> = Activate Fire Deluge</span>
        <span><strong>MOS</strong> = Maintenance Override / Bypass</span>
      </div>
    </div>
  );
};
