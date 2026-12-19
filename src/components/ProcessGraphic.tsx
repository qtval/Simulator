import React from 'react';
import { ControllerTag, PsvTag, SelectableItem, SensorTag, SimState, ValveTag } from '../sim/types';

interface ProcessGraphicProps {
  state: SimState;
  selected: SelectableItem | null;
  zoom: 1 | 1.45 | 2;
  onSelect: (item: SelectableItem) => void;
}

// ISA-101 Moving Analog Indicator (compact bar with normal band + alarm ticks + live pointer)
const MaiBar: React.FC<{
  x: number;
  y: number;
  w?: number;
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  normMin: number;
  normMax: number;
  lowTrip?: number;
  highTrip?: number;
  alarmState: 'ok' | 'warn' | 'trip' | 'bypass';
  onClick?: () => void;
  selected?: boolean;
}> = ({
  x,
  y,
  w = 94,
  label,
  value,
  unit,
  min,
  max,
  normMin,
  normMax,
  lowTrip,
  highTrip,
  alarmState,
  onClick,
  selected,
}) => {
  const pct = (v: number) => Math.max(0, Math.min(1, (v - min) / (max - min)));
  const barW = w - 12;
  const barX = x + 6;
  const barY = y + 24;
  const ptrX = barX + pct(value) * barW;
  const n1 = barX + pct(normMin) * barW;
  const n2 = barX + pct(normMax) * barW;

  const borderCol =
    alarmState === 'trip'
      ? 'var(--alm-p1)'
      : alarmState === 'warn'
        ? 'var(--alm-p2)'
        : alarmState === 'bypass'
          ? 'var(--alm-p4)'
          : selected
            ? 'var(--alm-p4)'
            : 'var(--border-strong)';

  return (
    <g className="svg-clickable" onClick={onClick}>
      <rect
        x={x}
        y={y}
        width={w}
        height={35}
        rx={3}
        fill="var(--bg-panel)"
        stroke={borderCol}
        strokeWidth={alarmState === 'trip' || selected ? 1.8 : 1}
      />
      <text x={x + 5} y={y + 12} fontSize="8" fontWeight="700" fill="var(--text-secondary)" className="mono">
        {label}
      </text>
      <text
        x={x + w - 5}
        y={y + 12}
        textAnchor="end"
        fontSize="9.5"
        fontWeight="700"
        fill={alarmState === 'trip' ? 'var(--alm-p1)' : alarmState === 'warn' ? 'var(--alm-p2)' : 'var(--text-primary)'}
        className="mono"
      >
        {value.toFixed(unit === 'in/s' ? 2 : 0)}<tspan fontSize="7.5" fill="var(--text-muted)"> {unit}</tspan>
      </text>
      {/* Track */}
      <rect x={barX} y={barY} width={barW} height={5} rx={1} fill="var(--mai-track)" />
      {/* Normal Envelope */}
      <rect x={n1} y={barY} width={Math.max(2, n2 - n1)} height={5} fill="var(--mai-normal)" />
      {/* Trip Ticks */}
      {lowTrip !== undefined && (
        <line x1={barX + pct(lowTrip) * barW} y1={barY - 2} x2={barX + pct(lowTrip) * barW} y2={barY + 7} stroke="var(--alm-p1)" strokeWidth={1.3} />
      )}
      {highTrip !== undefined && (
        <line x1={barX + pct(highTrip) * barW} y1={barY - 2} x2={barX + pct(highTrip) * barW} y2={barY + 7} stroke="var(--alm-p1)" strokeWidth={1.3} />
      )}
      {/* Pointer */}
      <polygon
        points={`${ptrX},${barY - 1} ${ptrX - 3},${barY - 5} ${ptrX + 3},${barY - 5}`}
        fill={alarmState === 'trip' ? 'var(--alm-p1)' : 'var(--mai-pointer)'}
      />
      <line x1={ptrX} y1={barY} x2={ptrX} y2={barY + 6} stroke="var(--mai-pointer)" strokeWidth={1.5} />
    </g>
  );
};

// ISA-5.1 / ISA-101 Shutdown Valve (Bowtie + Actuator Cap)
const ValveSymbol: React.FC<{
  x: number;
  y: number;
  vertical?: boolean;
  tag: ValveTag;
  state: SimState;
  selected: boolean;
  onClick: () => void;
}> = ({ x, y, vertical, tag, state, selected, onClick }) => {
  const v = state.valves[tag];
  const isOpen = v.pos > 50;
  const isMoving = v.pos > 2 && v.pos < 98;
  const fill = isOpen ? 'var(--equip-run)' : 'var(--equip-stop)';
  const stroke = v.sisForced ? 'var(--alm-p1)' : selected ? 'var(--alm-p4)' : 'var(--equip-stroke)';

  return (
    <g className="svg-clickable" onClick={onClick} transform={`translate(${x},${y})`}>
      <g transform={vertical ? 'rotate(90)' : undefined}>
        {/* Bowtie valve body */}
        <polygon points="-11,-7 0,0 -11,7" fill={fill} stroke={stroke} strokeWidth={v.sisForced ? 2 : 1.3} />
        <polygon points="11,-7 0,0 11,7" fill={fill} stroke={stroke} strokeWidth={v.sisForced ? 2 : 1.3} />
        {/* Actuator stem & pneumatic diaphragm */}
        <line x1="0" y1="0" x2="0" y2="-13" stroke={stroke} strokeWidth={1.3} />
        <path d="M -8 -13 A 8 7 0 0 1 8 -13 Z" fill={v.sisForced ? 'var(--alm-p1)' : 'var(--bg-elevated)'} stroke={stroke} strokeWidth={1.3} />
      </g>
      {/* Tag label */}
      <rect
        x={vertical ? 13 : -28}
        y={vertical ? -11 : 10}
        width={56}
        height={22}
        rx={2}
        fill="var(--bg-panel)"
        stroke={v.sisForced ? 'var(--alm-p1)' : selected ? 'var(--alm-p4)' : 'var(--border-subtle)'}
        strokeWidth={1}
      />
      <text
        x={vertical ? 41 : 0}
        y={vertical ? -1 : 20}
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="700"
        fill="var(--text-primary)"
        className="mono"
      >
        {tag}
      </text>
      <text
        x={vertical ? 41 : 0}
        y={vertical ? 8 : 29}
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="700"
        fill={v.sisForced ? 'var(--alm-p1)' : isMoving ? 'var(--alm-p3)' : 'var(--text-secondary)'}
        className="mono"
      >
        {isMoving ? `${Math.round(v.pos)}%` : isOpen ? 'OPEN' : 'CLSD'} {v.sisForced ? '!' : ''}
      </text>
    </g>
  );
};

// Control Valve (BPCS)
const ControlValveSymbol: React.FC<{
  x: number;
  y: number;
  ctrlTag: ControllerTag;
  state: SimState;
  selected: boolean;
  onClick: () => void;
}> = ({ x, y, ctrlTag, state, selected, onClick }) => {
  const c = state.controllers[ctrlTag];
  const isStuck = c.stuckAt !== null;
  const stroke = isStuck ? 'var(--alm-p2)' : selected ? 'var(--alm-p4)' : 'var(--equip-stroke)';
  return (
    <g className="svg-clickable" onClick={onClick} transform={`translate(${x},${y})`}>
      <polygon points="-9,-6 0,0 -9,6" fill={c.op > 5 ? 'var(--equip-run)' : 'var(--equip-stop)'} stroke={stroke} strokeWidth={1.3} />
      <polygon points="9,-6 0,0 9,6" fill={c.op > 5 ? 'var(--equip-run)' : 'var(--equip-stop)'} stroke={stroke} strokeWidth={1.3} />
      <line x1="0" y1="0" x2="0" y2="-10" stroke={stroke} strokeWidth={1.2} />
      <circle cx="0" cy="-14" r="5" fill={isStuck ? 'var(--alm-p2)' : 'var(--bg-panel)'} stroke={stroke} strokeWidth={1.2} />
      <text x="0" y="16" textAnchor="middle" fontSize="8" fontWeight="700" fill="var(--text-secondary)" className="mono">
        {c.valveTag}
      </text>
      <text x="0" y="25" textAnchor="middle" fontSize="8" fontWeight="700" fill={isStuck ? 'var(--alm-p2)' : 'var(--text-primary)'} className="mono">
        {isStuck ? 'STUCK' : `${Math.round(c.op)}%`} {c.mode === 'MAN' ? 'M' : ''}
      </text>
    </g>
  );
};

// PSV (Angled Relief Valve)
const PsvSymbol: React.FC<{
  x: number;
  y: number;
  tag: PsvTag;
  state: SimState;
  selected: boolean;
  onClick: () => void;
}> = ({ x, y, tag, state, selected, onClick }) => {
  const p = state.psvs[tag];
  const stroke = p.lifting ? 'var(--alm-p1)' : selected ? 'var(--alm-p4)' : 'var(--equip-stroke)';
  return (
    <g className={`svg-clickable ${p.lifting ? 'flash-p1' : ''}`} onClick={onClick} transform={`translate(${x},${y})`}>
      <polygon points="-5,8 0,0 5,8" fill={p.lifting ? 'var(--alm-p1)' : 'var(--bg-elevated)'} stroke={stroke} strokeWidth={1.3} />
      <polygon points="0,0 8,-5 8,5" fill={p.lifting ? 'var(--alm-p1)' : 'var(--bg-elevated)'} stroke={stroke} strokeWidth={1.3} />
      <line x1="0" y1="0" x2="0" y2="-10" stroke={stroke} strokeWidth={1.3} />
      <text x="0" y="-13" textAnchor="middle" fontSize="8" fontWeight="700" fill={p.lifting ? 'var(--alm-p1)' : 'var(--text-secondary)'} className="mono">
        {tag} {p.lifting ? 'LIFT!' : ''}
      </text>
    </g>
  );
};

// SIS Sensor Pill Badge on Schematic
const SensorPill: React.FC<{
  x: number;
  y: number;
  tag: SensorTag;
  state: SimState;
  selected: boolean;
  onClick: () => void;
}> = ({ x, y, tag, state, selected, onClick }) => {
  const s = state.sensors[tag];
  const stroke = s.latched
    ? 'var(--alm-p1)'
    : s.bypassed
      ? 'var(--alm-p4)'
      : selected
        ? 'var(--alm-p4)'
        : 'var(--border-subtle)';
  const fill = s.latched ? 'var(--alm-p1-bg)' : s.bypassed ? 'var(--alm-p4-bg)' : 'var(--bg-panel)';
  return (
    <g className={`svg-clickable ${s.inTripZone && !s.bypassed ? 'flash-p1' : ''}`} onClick={onClick} transform={`translate(${x},${y})`}>
      <rect x={0} y={0} width={54} height={16} rx={2} fill={fill} stroke={stroke} strokeWidth={s.latched || s.bypassed ? 1.5 : 1} />
      <text
        x={27}
        y={11}
        textAnchor="middle"
        fontSize="8"
        fontWeight="700"
        fill={s.latched ? 'var(--alm-p1)' : s.bypassed ? 'var(--alm-p4)' : 'var(--text-secondary)'}
        className="mono"
      >
        {tag}{s.bypassed ? '·B' : ''}
      </text>
    </g>
  );
};

export const ProcessGraphic: React.FC<ProcessGraphicProps> = ({ state, selected, zoom, onSelect }) => {
  const { pv, valves, rotating, controllers, sensors } = state;

  const isSelected = (kind: SelectableItem['kind'], tag: string) =>
    selected?.kind === kind && selected.tag === tag;

  const gasActive = pv.gasExportMmscfd > 1.0;
  const wellActive = (valves['SSV-001'].pos > 5 || valves['SSV-002'].pos > 5) && valves['SDV-010'].pos > 5;
  const condActive = valves['SDV-101'].pos > 5 && controllers['LIC-101'].op > 3;
  const waterActive = valves['SDV-102'].pos > 5 && controllers['LIC-102'].op > 3;
  const flareHigh = pv.flareRateMmscfd > 5;

  const alarmStateOf = (sensorTags: SensorTag[]): 'ok' | 'warn' | 'trip' | 'bypass' => {
    if (sensorTags.some((t) => sensors[t].latched || (sensors[t].inTripZone && !sensors[t].bypassed))) return 'trip';
    if (sensorTags.some((t) => sensors[t].bypassed)) return 'bypass';
    if (
      sensorTags.some((t) => {
        const s = sensors[t];
        if (s.alarmLimit === undefined) return false;
        return s.direction === 'HIGH' ? s.value >= s.alarmLimit : s.value <= s.alarmLimit;
      })
    ) {
      return 'warn';
    }
    return 'ok';
  };

  // Dynamic flare flame height
  const flameScale = Math.min(2.6, 0.55 + Math.log10(1 + pv.flareRateMmscfd * 2.5) * 0.9);

  return (
    <div className={`graphic-wrap ${zoom > 1 ? 'zoomed' : ''}`}>
      <svg
        viewBox="0 0 1440 750"
        className="process-svg"
        preserveAspectRatio="xMidYMid meet"
        style={zoom > 1 ? { width: `${zoom * 100}%`, minWidth: `${Math.round(zoom * 980)}px` } : undefined}
      >
        <defs>
          <pattern id="hmiGrid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="var(--svg-grid)" strokeWidth="0.6" />
          </pattern>
          <clipPath id="v101Clip">
            <rect x="330" y="190" width="230" height="106" rx="46" />
          </clipPath>
          <clipPath id="v102Clip">
            <rect x="690" y="135" width="54" height="118" rx="22" />
          </clipPath>
          <clipPath id="v201Clip">
            <rect x="444" y="422" width="124" height="66" rx="28" />
          </clipPath>
          <clipPath id="t201Clip">
            <rect x="678" y="414" width="92" height="80" />
          </clipPath>
          <clipPath id="v301Clip">
            <rect x="490" y="590" width="165" height="74" rx="32" />
          </clipPath>
          <clipPath id="v401Clip">
            <rect x="1220" y="455" width="110" height="58" rx="24" />
          </clipPath>
        </defs>

        {/* Subtle Control Room Grid */}
        <rect x="0" y="0" width="1440" height="750" fill="url(#hmiGrid)" />

        {/* Area Framing Boxes (ISA-101 visual grouping) */}
        <g opacity="0.72">
          <rect x="14" y="16" width="256" height="334" rx="5" fill="none" stroke="var(--border-subtle)" strokeDasharray="4 4" />
          <text x="24" y="33" fontSize="10" fontWeight="700" fill="var(--text-muted)" className="mono">AREA 000 · WELLHEADS & HEADER H-001</text>

          <rect x="282" y="16" width="874" height="334" rx="5" fill="none" stroke="var(--border-subtle)" strokeDasharray="4 4" />
          <text x="294" y="33" fontSize="10" fontWeight="700" fill="var(--text-muted)" className="mono">AREA 100 · HP 3-PHASE SEPARATION, SCRUBBING & SALES GAS COMPRESSION</text>

          <rect x="282" y="362" width="874" height="172" rx="5" fill="none" stroke="var(--border-subtle)" strokeDasharray="4 4" />
          <text x="294" y="379" fontSize="10" fontWeight="700" fill="var(--text-muted)" className="mono">AREA 200 · CONDENSATE STABILIZATION (V-201), STORAGE TANK (T-201) &amp; LACT SALES</text>

          <rect x="282" y="544" width="874" height="190" rx="5" fill="none" stroke="var(--border-subtle)" strokeDasharray="4 4" />
          <text x="294" y="561" fontSize="10" fontWeight="700" fill="var(--text-muted)" className="mono">AREA 300 · PRODUCED WATER DEGASSING, OIW MONITORING & DISPOSAL (25 PSIG)</text>

          <rect x="1168" y="16" width="258" height="718" rx="5" fill="none" stroke="var(--border-subtle)" strokeDasharray="4 4" />
          <text x="1178" y="33" fontSize="10" fontWeight="700" fill="var(--text-muted)" className="mono">AREA 400 · FLARE & ESS / F&G</text>
        </g>

        {/* ================= PIPING NETWORK ================= */}
        {/* Well A & B into Header H-001 */}
        <path d="M 35 130 L 185 130 L 185 242" fill="none" stroke="var(--pipe-gas)" strokeWidth="4" />
        <path d="M 35 280 L 185 280 L 185 242" fill="none" stroke="var(--pipe-gas)" strokeWidth="4" />
        {/* Header H-001 to V-101 */}
        <path d="M 185 242 L 330 242" fill="none" stroke={wellActive ? 'var(--pipe-gas)' : 'var(--pipe-inactive)'} strokeWidth="5" />
        {wellActive && <path d="M 185 242 L 330 242" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" className="pipe-flow-anim" />}

        {/* Gas Outlet V-101 -> PV-101 -> V-102 */}
        <path d="M 520 190 L 520 158 L 690 158" fill="none" stroke={gasActive ? 'var(--pipe-gas)' : 'var(--pipe-inactive)'} strokeWidth="4" />
        {gasActive && <path d="M 520 158 L 690 158" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.8" className="pipe-flow-anim" />}

        {/* V-102 -> SDV-104 -> K-101 */}
        <path d="M 744 162 L 885 162" fill="none" stroke={gasActive ? 'var(--pipe-gas)' : 'var(--pipe-inactive)'} strokeWidth="4" />
        {gasActive && <path d="M 744 162 L 885 162" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.8" className="pipe-flow-anim" />}

        {/* K-101 -> E-101 -> BSDV-105 -> Sales Gas Export */}
        <path d="M 950 162 L 1148 162" fill="none" stroke={gasActive ? 'var(--pipe-gas)' : 'var(--pipe-inactive)'} strokeWidth="4.5" />
        {gasActive && <path d="M 950 162 L 1148 162" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.8" className="pipe-flow-anim" />}

        {/* K-101 Anti-Surge Recycle Loop (FIC-104) */}
        <path d="M 980 162 L 980 238 L 855 238 L 855 162" fill="none" stroke="var(--pipe-gas)" strokeWidth="2.5" strokeDasharray="4 3" />

        {/* V-102 Scrubber Drain to V-201 */}
        <path d="M 717 253 L 717 315 L 462 315 L 462 422" fill="none" stroke="var(--pipe-cond)" strokeWidth="2.2" />

        {/* V-101 Condensate Outlet -> SDV-101 -> LV-101 -> V-201 */}
        <path
          d="M 500 296 L 500 326 L 318 326 L 318 456 L 444 456"
          fill="none"
          stroke={pv.condGasBlowbyRate > 1 ? 'var(--alm-p1)' : condActive ? 'var(--pipe-cond)' : 'var(--pipe-inactive)'}
          strokeWidth={pv.condGasBlowbyRate > 1 ? 5 : 3.5}
        />
        {(condActive || pv.condGasBlowbyRate > 1) && (
          <path
            d="M 500 296 L 500 326 L 318 326 L 318 456 L 444 456"
            fill="none"
            stroke={pv.condGasBlowbyRate > 1 ? '#fff' : '#ffe0a3'}
            strokeOpacity="0.5"
            strokeWidth="1.6"
            className="pipe-flow-anim"
          />
        )}

        {/* V-201 -> LV-201 -> T-201 Condensate Storage Tank */}
        <path d="M 568 456 L 678 456" fill="none" stroke={pv.v201ToTankBpd > 50 ? 'var(--pipe-cond)' : 'var(--pipe-inactive)'} strokeWidth="3.5" />
        {pv.v201ToTankBpd > 50 && (
          <path d="M 568 456 L 678 456" fill="none" stroke="#ffe0a3" strokeOpacity="0.5" strokeWidth="1.5" className="pipe-flow-anim" />
        )}

        {/* T-201 -> P-201 Sales Pump -> FCV-201 -> SDV-201 -> LACT Condensate Sales */}
        <path d="M 770 462 L 1024 462" fill="none" stroke={pv.condExportBpd > 50 ? 'var(--pipe-cond)' : 'var(--pipe-inactive)'} strokeWidth="3.5" />
        {pv.condExportBpd > 50 && (
          <path d="M 770 462 L 1024 462" fill="none" stroke="#ffe0a3" strokeOpacity="0.6" strokeWidth="1.6" className="pipe-flow-anim" />
        )}

        {/* V-101 Water Outlet -> SDV-102 -> LV-102 -> V-301 */}
        <path
          d="M 412 296 L 412 340 L 308 340 L 308 628 L 490 628"
          fill="none"
          stroke={pv.waterGasBlowbyRate > 1 ? 'var(--alm-p1)' : waterActive ? 'var(--pipe-water)' : 'var(--pipe-inactive)'}
          strokeWidth={pv.waterGasBlowbyRate > 1 ? 5 : 3.5}
        />
        {waterActive && (
          <path
            d="M 412 296 L 412 340 L 308 340 L 308 628 L 490 628"
            fill="none"
            stroke="#b5e3ff"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            className="pipe-flow-anim"
          />
        )}

        {/* V-301 -> LV-301 -> P-301 -> SDV-301 -> Water Disposal */}
        <path d="M 655 632 L 1148 632" fill="none" stroke={pv.waterExportBwpd > 50 ? 'var(--pipe-water)' : 'var(--pipe-inactive)'} strokeWidth="3.5" />

        {/* CLOSED FLARE RELIEF HEADER (collecting BDV-101, BDV-104, PV-201, PV-301, PSVs -> V-401 -> FL-401) */}
        <path
          d="M 440 190 L 440 72 L 1196 72 L 1196 484 L 1220 484"
          fill="none"
          stroke={flareHigh ? 'var(--alm-p2)' : 'var(--pipe-flare)'}
          strokeWidth={flareHigh ? 3.5 : 2.2}
          strokeDasharray="6 3"
        />
        {/* BDV-104 tie-in to flare header */}
        <path d="M 920 132 L 920 72" fill="none" stroke={valves['BDV-104'].pos > 5 ? 'var(--alm-p2)' : 'var(--pipe-flare)'} strokeWidth="2.2" strokeDasharray="5 3" />
        {/* V-201 flash gas PV-201 + T-201 PVSV vent to flare header */}
        <path d="M 532 422 L 532 396 L 1196 396" fill="none" stroke="var(--pipe-flare)" strokeWidth="2" strokeDasharray="5 3" />
        {/* V-301 degasser gas PV-301 to flare header */}
        <path d="M 590 590 L 590 568 L 1196 568 L 1196 484" fill="none" stroke="var(--pipe-flare)" strokeWidth="2" strokeDasharray="5 3" />
        {/* V-401 to Flare Stack FL-401 */}
        <path d="M 1330 475 L 1378 475 L 1378 240" fill="none" stroke={flareHigh ? 'var(--alm-p2)' : 'var(--pipe-flare)'} strokeWidth="4" />

        {/* ================= AREA 000: WELLS & HEADER ================= */}
        <text x="26" y="114" fontSize="10" fontWeight="700" fill="var(--text-primary)" className="mono">WELL A (W-01)</text>
        <text x="26" y="152" fontSize="9" fill="var(--text-secondary)" className="mono">{pv.wellAPressure.toFixed(0)} psig</text>
        <ValveSymbol x={78} y={130} tag="SSV-001" state={state} selected={isSelected('valve', 'SSV-001')} onClick={() => onSelect({ kind: 'valve', tag: 'SSV-001' })} />
        <ControlValveSymbol x={144} y={130} ctrlTag="FCV-001" state={state} selected={isSelected('controller', 'FCV-001')} onClick={() => onSelect({ kind: 'controller', tag: 'FCV-001' })} />
        <SensorPill x={52} y={76} tag="PSH-001" state={state} selected={isSelected('sensor', 'PSH-001')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSH-001' })} />
        <SensorPill x={112} y={76} tag="PSL-001" state={state} selected={isSelected('sensor', 'PSL-001')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSL-001' })} />

        <text x="26" y="264" fontSize="10" fontWeight="700" fill="var(--text-primary)" className="mono">WELL B (W-02)</text>
        <text x="26" y="302" fontSize="9" fill="var(--text-secondary)" className="mono">{pv.wellBPressure.toFixed(0)} psig</text>
        <ValveSymbol x={78} y={280} tag="SSV-002" state={state} selected={isSelected('valve', 'SSV-002')} onClick={() => onSelect({ kind: 'valve', tag: 'SSV-002' })} />
        <ControlValveSymbol x={144} y={280} ctrlTag="FCV-002" state={state} selected={isSelected('controller', 'FCV-002')} onClick={() => onSelect({ kind: 'controller', tag: 'FCV-002' })} />
        <SensorPill x={52} y={224} tag="PSH-002" state={state} selected={isSelected('sensor', 'PSH-002')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSH-002' })} />
        <SensorPill x={112} y={224} tag="PSL-002" state={state} selected={isSelected('sensor', 'PSL-002')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSL-002' })} />

        {/* Header Manifold Bar H-001 */}
        <rect x="179" y="122" width="12" height="168" rx="4" fill="var(--vessel-fill)" stroke="var(--vessel-stroke)" strokeWidth="1.6" />
        <text x="197" y="198" fontSize="9" fontWeight="700" fill="var(--text-secondary)" className="mono">H-001</text>
        <text x="197" y="210" fontSize="9" fill="var(--text-muted)" className="mono">{pv.headerPressure.toFixed(0)} psig</text>

        {/* Train Inlet SDV-010 */}
        <ValveSymbol x={244} y={242} tag="SDV-010" state={state} selected={isSelected('valve', 'SDV-010')} onClick={() => onSelect({ kind: 'valve', tag: 'SDV-010' })} />

        {/* ================= AREA 100: V-101 HP 3-PHASE SEPARATOR ================= */}
        <g className="svg-clickable" onClick={() => onSelect({ kind: 'vessel', tag: 'V-101' })}>
          <rect
            x="330"
            y="190"
            width="230"
            height="106"
            rx="46"
            fill="var(--vessel-fill)"
            stroke={isSelected('vessel', 'V-101') ? 'var(--alm-p4)' : 'var(--vessel-stroke)'}
            strokeWidth={isSelected('vessel', 'V-101') ? 2.5 : 2}
          />
          {/* Live Liquid Phases clipped inside V-101 */}
          <g clipPath="url(#v101Clip)">
            {/* Water compartment (left of weir x=462) */}
            <rect
              x="330"
              y={296 - (pv.v101WaterLevel / 100) * 84}
              width="132"
              height={(pv.v101WaterLevel / 100) * 84}
              fill="var(--liquid-water)"
              opacity="0.88"
            />
            {/* Condensate floating above water & spilling into right bucket */}
            <rect
              x="462"
              y={296 - (pv.v101CondLevel / 100) * 84}
              width="98"
              height={(pv.v101CondLevel / 100) * 84}
              fill="var(--liquid-cond)"
              opacity="0.92"
            />
            {/* Internal Weir Plate */}
            <line x1="462" y1="234" x2="462" y2="296" stroke="var(--vessel-stroke)" strokeWidth="2.5" />
            {/* Inlet Diverter & Mist Pad */}
            <line x1="354" y1="220" x2="354" y2="262" stroke="var(--vessel-stroke)" strokeWidth="2" />
            <rect x="508" y="192" width="24" height="16" fill="none" stroke="var(--vessel-stroke)" strokeDasharray="2 2" />
          </g>
          <text x="445" y="213" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--text-primary)" className="mono">
            V-101 · HP 3-PHASE SEPARATOR
          </text>
          <text x="445" y="226" textAnchor="middle" fontSize="9" fill="var(--text-secondary)" className="mono">
            MAWP 1440 psig · {pv.v101Temp.toFixed(0)}°F
          </text>
          <text x="396" y="286" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#dbeeff" className="mono">
            H₂O {pv.v101WaterLevel.toFixed(0)}%
          </text>
          <text x="506" y="286" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff0d4" className="mono">
            COND {pv.v101CondLevel.toFixed(0)}%
          </text>
        </g>

        {/* V-101 Top Safety Devices: BDV-101 & PSV-101 */}
        <ValveSymbol x={440} y={134} vertical tag="BDV-101" state={state} selected={isSelected('valve', 'BDV-101')} onClick={() => onSelect({ kind: 'valve', tag: 'BDV-101' })} />
        <PsvSymbol x={386} y={182} tag="PSV-101" state={state} selected={isSelected('psv', 'PSV-101')} onClick={() => onSelect({ kind: 'psv', tag: 'PSV-101' })} />
        <ControlValveSymbol x={610} y={158} ctrlTag="PIC-101" state={state} selected={isSelected('controller', 'PIC-101')} onClick={() => onSelect({ kind: 'controller', tag: 'PIC-101' })} />

        {/* V-101 Moving Analog Indicators */}
        <MaiBar
          x={292}
          y={94}
          w={104}
          label="PIC-101 (P)"
          value={pv.v101Pressure}
          unit="psig"
          min={600}
          max={1500}
          normMin={890}
          normMax={1010}
          lowTrip={800}
          highTrip={1100}
          alarmState={alarmStateOf(['PSH-101', 'PSL-101'])}
          selected={isSelected('controller', 'PIC-101')}
          onClick={() => onSelect({ kind: 'controller', tag: 'PIC-101' })}
        />
        <MaiBar
          x={574}
          y={202}
          w={98}
          label="LIC-101 COND"
          value={pv.v101CondLevel}
          unit="%"
          min={0}
          max={100}
          normMin={35}
          normMax={65}
          lowTrip={15}
          highTrip={85}
          alarmState={alarmStateOf(['LSH-101', 'LSL-101'])}
          selected={isSelected('controller', 'LIC-101')}
          onClick={() => onSelect({ kind: 'controller', tag: 'LIC-101' })}
        />
        <MaiBar
          x={574}
          y={244}
          w={98}
          label="LIC-102 H2O"
          value={pv.v101WaterLevel}
          unit="%"
          min={0}
          max={100}
          normMin={32}
          normMax={62}
          lowTrip={15}
          highTrip={85}
          alarmState={alarmStateOf(['LSH-102', 'LSL-102'])}
          selected={isSelected('controller', 'LIC-102')}
          onClick={() => onSelect({ kind: 'controller', tag: 'LIC-102' })}
        />

        {/* V-101 SIS Sensor Quick Strip */}
        <SensorPill x={292} y={136} tag="PSH-101" state={state} selected={isSelected('sensor', 'PSH-101')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSH-101' })} />
        <SensorPill x={350} y={136} tag="PSL-101" state={state} selected={isSelected('sensor', 'PSL-101')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSL-101' })} />
        <SensorPill x={292} y={156} tag="TSL-101" state={state} selected={isSelected('sensor', 'TSL-101')} onClick={() => onSelect({ kind: 'sensor', tag: 'TSL-101' })} />
        <SensorPill x={574} y={286} tag="LSL-101" state={state} selected={isSelected('sensor', 'LSL-101')} onClick={() => onSelect({ kind: 'sensor', tag: 'LSL-101' })} />
        <SensorPill x={632} y={286} tag="LSH-101" state={state} selected={isSelected('sensor', 'LSH-101')} onClick={() => onSelect({ kind: 'sensor', tag: 'LSH-101' })} />

        {/* ================= V-102 GAS SUCTION SCRUBBER ================= */}
        <g className="svg-clickable" onClick={() => onSelect({ kind: 'vessel', tag: 'V-102' })}>
          <rect
            x="690"
            y="135"
            width="54"
            height="118"
            rx="22"
            fill="var(--vessel-fill)"
            stroke={isSelected('vessel', 'V-102') ? 'var(--alm-p4)' : 'var(--vessel-stroke)'}
            strokeWidth={isSelected('vessel', 'V-102') ? 2.5 : 2}
          />
          <g clipPath="url(#v102Clip)">
            <rect
              x="690"
              y={253 - (pv.v102Level / 100) * 90}
              width="54"
              height={(pv.v102Level / 100) * 90}
              fill="var(--liquid-cond)"
              opacity="0.88"
            />
          </g>
          <text x="717" y="176" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--text-primary)" className="mono">V-102</text>
          <text x="717" y="189" textAnchor="middle" fontSize="8" fill="var(--text-secondary)" className="mono">SCRUB</text>
          <text x="717" y="242" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--text-primary)" className="mono">{pv.v102Level.toFixed(0)}%</text>
        </g>
        <PsvSymbol x={717} y={126} tag="PSV-102" state={state} selected={isSelected('psv', 'PSV-102')} onClick={() => onSelect({ kind: 'psv', tag: 'PSV-102' })} />
        <SensorPill x={690} y={262} tag="LSH-103" state={state} selected={isSelected('sensor', 'LSH-103')} onClick={() => onSelect({ kind: 'sensor', tag: 'LSH-103' })} />
        <ValveSymbol x={795} y={162} tag="SDV-104" state={state} selected={isSelected('valve', 'SDV-104')} onClick={() => onSelect({ kind: 'valve', tag: 'SDV-104' })} />

        {/* ================= K-101 COMPRESSOR & E-101 AFTERCOOLER ================= */}
        <g
          className="svg-clickable"
          onClick={() => onSelect({ kind: 'rotating', tag: 'K-101' })}
          transform="translate(918,162)"
        >
          {/* ISA Compressor Trapezoid */}
          <polygon
            points="-34,-28 34,-18 34,18 -34,28"
            fill={rotating['K-101'].running ? 'var(--equip-run)' : 'var(--equip-stop)'}
            stroke={rotating['K-101'].sisTripped ? 'var(--alm-p1)' : isSelected('rotating', 'K-101') ? 'var(--alm-p4)' : 'var(--equip-stroke)'}
            strokeWidth={rotating['K-101'].sisTripped ? 2.5 : 2}
          />
          <text
            x="0"
            y="-2"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill={rotating['K-101'].running ? '#141a22' : 'var(--text-primary)'}
            className="mono"
          >
            K-101
          </text>
          <text
            x="0"
            y="11"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill={rotating['K-101'].sisTripped ? 'var(--alm-p1)' : rotating['K-101'].running ? '#1d2733' : 'var(--text-secondary)'}
            className="mono"
          >
            {rotating['K-101'].sisTripped ? 'TRIP' : rotating['K-101'].running ? 'RUN 100%' : 'STOP'}
          </text>
        </g>

        {/* BDV-104 & PSV-104 & Anti-Surge FV-104 */}
        <ValveSymbol x={920} y={102} vertical tag="BDV-104" state={state} selected={isSelected('valve', 'BDV-104')} onClick={() => onSelect({ kind: 'valve', tag: 'BDV-104' })} />
        <PsvSymbol x={974} y={142} tag="PSV-104" state={state} selected={isSelected('psv', 'PSV-104')} onClick={() => onSelect({ kind: 'psv', tag: 'PSV-104' })} />
        <ControlValveSymbol x={918} y={238} ctrlTag="FIC-104" state={state} selected={isSelected('controller', 'FIC-104')} onClick={() => onSelect({ kind: 'controller', tag: 'FIC-104' })} />

        {/* K-101 MAIs */}
        <MaiBar
          x={820}
          y={274}
          w={104}
          label="K-101 P"
          value={pv.k101DischP}
          unit="psig"
          min={700}
          max={1550}
          normMin={1100}
          normMax={1260}
          highTrip={1350}
          alarmState={alarmStateOf(['PSH-104', 'PSL-104'])}
          onClick={() => onSelect({ kind: 'sensor', tag: 'PSH-104' })}
        />
        <MaiBar
          x={930}
          y={274}
          w={100}
          label="K-101 TEMP"
          value={pv.k101DischTemp}
          unit="°F"
          min={80}
          max={330}
          normMin={180}
          normMax={250}
          highTrip={285}
          alarmState={alarmStateOf(['TSH-104'])}
          onClick={() => onSelect({ kind: 'sensor', tag: 'TSH-104' })}
        />
        <MaiBar
          x={1036}
          y={274}
          w={106}
          label="LUBE OIL P"
          value={pv.k101LubeOilP}
          unit="psig"
          min={0}
          max={80}
          normMin={42}
          normMax={65}
          lowTrip={25}
          alarmState={alarmStateOf(['PSL-105'])}
          onClick={() => onSelect({ kind: 'sensor', tag: 'PSL-105' })}
        />
        <SensorPill x={820} y={316} tag="PSH-104" state={state} selected={isSelected('sensor', 'PSH-104')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSH-104' })} />
        <SensorPill x={878} y={316} tag="TSH-104" state={state} selected={isSelected('sensor', 'TSH-104')} onClick={() => onSelect({ kind: 'sensor', tag: 'TSH-104' })} />
        <SensorPill x={936} y={316} tag="VSH-104" state={state} selected={isSelected('sensor', 'VSH-104')} onClick={() => onSelect({ kind: 'sensor', tag: 'VSH-104' })} />
        <SensorPill x={994} y={316} tag="PSL-105" state={state} selected={isSelected('sensor', 'PSL-105')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSL-105' })} />

        {/* E-101 Aftercooler */}
        <g transform="translate(1030,162)">
          <circle cx="0" cy="0" r="22" fill="var(--vessel-fill)" stroke={state.faults.coolerFail ? 'var(--alm-p2)' : 'var(--vessel-stroke)'} strokeWidth="2" />
          <path d="M -14 0 L -6 -8 L 6 8 L 14 0" fill="none" stroke="var(--text-secondary)" strokeWidth="1.8" />
          <text x="0" y="-27" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--text-primary)" className="mono">E-101</text>
          <text x="0" y="34" textAnchor="middle" fontSize="8.5" fill={state.faults.coolerFail ? 'var(--alm-p2)' : 'var(--text-secondary)'} className="mono">
            {pv.k101AfterCoolTemp.toFixed(0)}°F {state.faults.coolerFail ? 'FAN FAIL' : ''}
          </text>
        </g>

        {/* Sales Gas Export BSDV-105 & Flow Meter */}
        <ValveSymbol x={1094} y={162} tag="BSDV-105" state={state} selected={isSelected('valve', 'BSDV-105')} onClick={() => onSelect({ kind: 'valve', tag: 'BSDV-105' })} />
        <rect x="1052" y="88" width="96" height="36" rx="3" fill="var(--bg-panel)" stroke={state.faults.blockedExport ? 'var(--alm-p1)' : 'var(--border-strong)'} />
        <text x="1100" y="102" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--text-secondary)" className="mono">SALES GAS FT-105</text>
        <text x="1100" y="117" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={state.faults.blockedExport ? 'var(--alm-p1)' : 'var(--text-primary)'} className="mono">
          {pv.gasExportMmscfd.toFixed(1)} MMSCFD
        </text>

        {/* ================= AREA 200: V-201 FLASH DRUM -> T-201 STORAGE TANK -> P-201 LACT SALES ================= */}
        <ValveSymbol x={352} y={456} tag="SDV-101" state={state} selected={isSelected('valve', 'SDV-101')} onClick={() => onSelect({ kind: 'valve', tag: 'SDV-101' })} />
        <ControlValveSymbol x={406} y={456} ctrlTag="LIC-101" state={state} selected={isSelected('controller', 'LIC-101')} onClick={() => onSelect({ kind: 'controller', tag: 'LIC-101' })} />
        {pv.condGasBlowbyRate > 1 && (
          <text x="382" y="424" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="var(--alm-p1)" className="mono flash-p1">
            GAS BLOWBY!
          </text>
        )}

        {/* V-201 LP Condensate Flash / Stabilizer Drum */}
        <g className="svg-clickable" onClick={() => onSelect({ kind: 'vessel', tag: 'V-201' })}>
          <rect
            x="444"
            y="422"
            width="124"
            height="66"
            rx="28"
            fill="var(--vessel-fill)"
            stroke={isSelected('vessel', 'V-201') ? 'var(--alm-p4)' : 'var(--vessel-stroke)'}
            strokeWidth={isSelected('vessel', 'V-201') ? 2.5 : 2}
          />
          <g clipPath="url(#v201Clip)">
            <rect
              x="444"
              y={488 - (pv.v201Level / 100) * 56}
              width="124"
              height={(pv.v201Level / 100) * 56}
              fill="var(--liquid-cond)"
              opacity="0.9"
            />
          </g>
          <text x="506" y="445" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--text-primary)" className="mono">V-201 FLASH</text>
          <text x="506" y="458" textAnchor="middle" fontSize="8" fill="var(--text-secondary)" className="mono">120 psig · {pv.v201Temp.toFixed(0)}°F</text>
          <text x="506" y="479" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff0d4" className="mono">LVL {pv.v201Level.toFixed(0)}%</text>
        </g>

        <PsvSymbol x={492} y={414} tag="PSV-201" state={state} selected={isSelected('psv', 'PSV-201')} onClick={() => onSelect({ kind: 'psv', tag: 'PSV-201' })} />
        <ControlValveSymbol x={582} y={396} ctrlTag="PIC-201" state={state} selected={isSelected('controller', 'PIC-201')} onClick={() => onSelect({ kind: 'controller', tag: 'PIC-201' })} />
        <ControlValveSymbol x={622} y={456} ctrlTag="LIC-201" state={state} selected={isSelected('controller', 'LIC-201')} onClick={() => onSelect({ kind: 'controller', tag: 'LIC-201' })} />

        {/* V-201 Pressure MAI & SIS Pills */}
        <MaiBar
          x={574}
          y={494}
          w={92}
          label="PIC-201"
          value={pv.v201Pressure}
          unit="psig"
          min={0}
          max={280}
          normMin={100}
          normMax={140}
          lowTrip={60}
          highTrip={180}
          alarmState={alarmStateOf(['PSH-201', 'PSL-201'])}
          selected={isSelected('controller', 'PIC-201')}
          onClick={() => onSelect({ kind: 'controller', tag: 'PIC-201' })}
        />
        <SensorPill x={448} y={498} tag="PSH-201" state={state} selected={isSelected('sensor', 'PSH-201')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSH-201' })} />
        <SensorPill x={508} y={498} tag="LSL-201" state={state} selected={isSelected('sensor', 'LSL-201')} onClick={() => onSelect({ kind: 'sensor', tag: 'LSL-201' })} />

        {/* T-201 ATMOSPHERIC CONDENSATE STORAGE TANK (API 14C Class ABJ, 5,000 BBL) */}
        <g className="svg-clickable" onClick={() => onSelect({ kind: 'vessel', tag: 'T-201' })}>
          {/* Cone Roof */}
          <polygon
            points="676,414 724,398 772,414"
            fill="var(--bg-elevated)"
            stroke={isSelected('vessel', 'T-201') ? 'var(--alm-p4)' : 'var(--vessel-stroke)'}
            strokeWidth={isSelected('vessel', 'T-201') ? 2.4 : 1.8}
          />
          {/* Cylindrical Tank Body */}
          <rect
            x="678"
            y="414"
            width="92"
            height="80"
            fill="var(--vessel-fill)"
            stroke={
              sensors['LSH-202'].latched || sensors['LSL-202'].latched
                ? 'var(--alm-p1)'
                : isSelected('vessel', 'T-201')
                  ? 'var(--alm-p4)'
                  : 'var(--vessel-stroke)'
            }
            strokeWidth={isSelected('vessel', 'T-201') || sensors['LSH-202'].latched ? 2.4 : 2}
          />
          {/* Live Slowly Filling / Draining Condensate Level */}
          <g clipPath="url(#t201Clip)">
            <rect
              x="678"
              y={494 - (pv.t201Level / 100) * 78}
              width="92"
              height={(pv.t201Level / 100) * 78}
              fill="var(--liquid-cond)"
              opacity="0.92"
            />
            {/* High-High (88%) & Low-Low (12%) Trip Marks on Tank Sightglass */}
            <line x1="678" y1={494 - 0.88 * 78} x2="688" y2={494 - 0.88 * 78} stroke="var(--alm-p1)" strokeWidth="1.5" />
            <line x1="678" y1={494 - 0.12 * 78} x2="688" y2={494 - 0.12 * 78} stroke="var(--alm-p1)" strokeWidth="1.5" />
          </g>
          <text x="724" y="431" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--text-primary)" className="mono">T-201 TANK</text>
          <text x="724" y="443" textAnchor="middle" fontSize="7.8" fill="var(--text-secondary)" className="mono">ABJ · 5000 BBL</text>
          <text x="724" y="468" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff4df" className="mono">
            {pv.t201Level.toFixed(1)}%
          </text>
          <text x="724" y="480" textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffe8be" className="mono">
            {pv.t201VolumeBbl.toFixed(0)} BBL
          </text>
          <text x="724" y="490" textAnchor="middle" fontSize="7.2" fontWeight="700" fill={rotating['P-201'].running ? 'var(--alm-p4)' : 'var(--text-secondary)'} className="mono">
            {rotating['P-201'].running ? '▼ SELLING' : pv.v201ToTankBpd > 50 ? '▲ FILLING' : 'HOLD'}
          </text>
          {/* PVSV Vent label */}
          <text x="724" y="392" textAnchor="middle" fontSize="7.5" fill="var(--text-muted)" className="mono">PVSV-201</text>
        </g>
        <SensorPill x={672} y={502} tag="LSH-202" state={state} selected={isSelected('sensor', 'LSH-202')} onClick={() => onSelect({ kind: 'sensor', tag: 'LSH-202' })} />
        <SensorPill x={730} y={502} tag="LSL-202" state={state} selected={isSelected('sensor', 'LSL-202')} onClick={() => onSelect({ kind: 'sensor', tag: 'LSL-202' })} />

        {/* P-201 Condensate LACT Sales Pump (pumping FROM T-201) */}
        <g className="svg-clickable" onClick={() => onSelect({ kind: 'rotating', tag: 'P-201' })} transform="translate(826,462)">
          <circle
            cx="0"
            cy="0"
            r="19"
            fill={rotating['P-201'].running ? 'var(--equip-run)' : 'var(--equip-stop)'}
            stroke={rotating['P-201'].sisTripped ? 'var(--alm-p1)' : isSelected('rotating', 'P-201') ? 'var(--alm-p4)' : 'var(--equip-stroke)'}
            strokeWidth={rotating['P-201'].sisTripped ? 2.5 : 2}
          />
          <polygon points="-7,-8 10,0 -7,8" fill={rotating['P-201'].running ? '#1d2733' : 'var(--text-secondary)'} />
          <text x="0" y="-24" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="var(--text-primary)" className="mono">P-201</text>
          <text x="0" y="31" textAnchor="middle" fontSize="8" fontWeight="700" fill={rotating['P-201'].sisTripped ? 'var(--alm-p1)' : 'var(--text-secondary)'} className="mono">
            {rotating['P-201'].sisTripped ? 'TRIP' : rotating['P-201'].running ? `${pv.p201DischP.toFixed(0)} psig` : 'STBY'}
          </text>
        </g>
        <ControlValveSymbol x={892} y={462} ctrlTag="FCV-201" state={state} selected={isSelected('controller', 'FCV-201')} onClick={() => onSelect({ kind: 'controller', tag: 'FCV-201' })} />
        <ValveSymbol x={962} y={462} tag="SDV-201" state={state} selected={isSelected('valve', 'SDV-201')} onClick={() => onSelect({ kind: 'valve', tag: 'SDV-201' })} />

        {/* LACT Condensate Sales Meter & Cumulative Totalizer */}
        <g className="svg-clickable" onClick={() => onSelect({ kind: 'vessel', tag: 'T-201' })}>
          <rect
            x="1022"
            y="436"
            width="124"
            height="52"
            rx="3"
            fill="var(--bg-panel)"
            stroke={pv.condExportBpd > 50 ? 'var(--alm-p4)' : 'var(--border-strong)'}
          />
          <text x="1084" y="450" textAnchor="middle" fontSize="8" fontWeight="700" fill="var(--text-secondary)" className="mono">LACT SALES FT-201</text>
          <text x="1084" y="466" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="var(--text-primary)" className="mono">
            {pv.condExportBpd.toFixed(0)} BPD
          </text>
          <text x="1084" y="480" textAnchor="middle" fontSize="8.5" fill="var(--text-muted)" className="mono">
            SOLD: {Math.round(pv.condSoldTotalBbl).toLocaleString()} BBL
          </text>
        </g>

        {/* ================= AREA 300: PRODUCED WATER V-301 & P-301 ================= */}
        <ValveSymbol x={372} y={628} tag="SDV-102" state={state} selected={isSelected('valve', 'SDV-102')} onClick={() => onSelect({ kind: 'valve', tag: 'SDV-102' })} />
        <ControlValveSymbol x={442} y={628} ctrlTag="LIC-102" state={state} selected={isSelected('controller', 'LIC-102')} onClick={() => onSelect({ kind: 'controller', tag: 'LIC-102' })} />

        <g className="svg-clickable" onClick={() => onSelect({ kind: 'vessel', tag: 'V-301' })}>
          <rect
            x="490"
            y="590"
            width="165"
            height="74"
            rx="32"
            fill="var(--vessel-fill)"
            stroke={isSelected('vessel', 'V-301') ? 'var(--alm-p4)' : 'var(--vessel-stroke)'}
            strokeWidth={isSelected('vessel', 'V-301') ? 2.5 : 2}
          />
          <g clipPath="url(#v301Clip)">
            <rect
              x="490"
              y={664 - (pv.v301Level / 100) * 62}
              width="165"
              height={(pv.v301Level / 100) * 62}
              fill="var(--liquid-water)"
              opacity="0.9"
            />
          </g>
          <text x="572" y="615" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="var(--text-primary)" className="mono">V-301 · WATER SKIM</text>
          <text x="572" y="628" textAnchor="middle" fontSize="8.5" fill="var(--text-secondary)" className="mono">MAWP 75 psig · DEGASSER</text>
          <text x="572" y="654" textAnchor="middle" fontSize="9" fontWeight="700" fill="#dbeeff" className="mono">LVL {pv.v301Level.toFixed(0)}%</text>
        </g>

        <PsvSymbol x={534} y={582} tag="PSV-301" state={state} selected={isSelected('psv', 'PSV-301')} onClick={() => onSelect({ kind: 'psv', tag: 'PSV-301' })} />
        <ControlValveSymbol x={645} y={568} ctrlTag="PIC-301" state={state} selected={isSelected('controller', 'PIC-301')} onClick={() => onSelect({ kind: 'controller', tag: 'PIC-301' })} />
        <ControlValveSymbol x={718} y={632} ctrlTag="LIC-301" state={state} selected={isSelected('controller', 'LIC-301')} onClick={() => onSelect({ kind: 'controller', tag: 'LIC-301' })} />

        {/* V-301 MAIs: Pressure & Oil-in-Water EPA Analyzer AT-301 */}
        <MaiBar
          x={682}
          y={672}
          w={94}
          label="PIC-301"
          value={pv.v301Pressure}
          unit="psig"
          min={0}
          max={85}
          normMin={18}
          normMax={33}
          highTrip={50}
          alarmState={alarmStateOf(['PSH-301'])}
          selected={isSelected('controller', 'PIC-301')}
          onClick={() => onSelect({ kind: 'controller', tag: 'PIC-301' })}
        />
        <MaiBar
          x={786}
          y={672}
          w={118}
          label="AT-301 OIW"
          value={pv.v301OiwPpm}
          unit="mg/L"
          min={0}
          max={65}
          normMin={5}
          normMax={25}
          highTrip={42}
          alarmState={alarmStateOf(['ASH-301'])}
          selected={isSelected('sensor', 'ASH-301')}
          onClick={() => onSelect({ kind: 'sensor', tag: 'ASH-301' })}
        />
        <SensorPill x={492} y={678} tag="PSH-301" state={state} selected={isSelected('sensor', 'PSH-301')} onClick={() => onSelect({ kind: 'sensor', tag: 'PSH-301' })} />
        <SensorPill x={552} y={678} tag="LSL-301" state={state} selected={isSelected('sensor', 'LSL-301')} onClick={() => onSelect({ kind: 'sensor', tag: 'LSL-301' })} />
        <SensorPill x={612} y={678} tag="ASH-301" state={state} selected={isSelected('sensor', 'ASH-301')} onClick={() => onSelect({ kind: 'sensor', tag: 'ASH-301' })} />

        {/* P-301 Produced Water Disposal Pump */}
        <g className="svg-clickable" onClick={() => onSelect({ kind: 'rotating', tag: 'P-301' })} transform="translate(838,632)">
          <circle
            cx="0"
            cy="0"
            r="20"
            fill={rotating['P-301'].running ? 'var(--equip-run)' : 'var(--equip-stop)'}
            stroke={rotating['P-301'].sisTripped ? 'var(--alm-p1)' : isSelected('rotating', 'P-301') ? 'var(--alm-p4)' : 'var(--equip-stroke)'}
            strokeWidth={rotating['P-301'].sisTripped ? 2.5 : 2}
          />
          <polygon points="-7,-9 11,0 -7,9" fill={rotating['P-301'].running ? '#1d2733' : 'var(--text-secondary)'} />
          <text x="0" y="-25" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="var(--text-primary)" className="mono">P-301</text>
          <text x="0" y="32" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={rotating['P-301'].sisTripped ? 'var(--alm-p1)' : 'var(--text-secondary)'} className="mono">
            {rotating['P-301'].sisTripped ? 'TRIP' : `${pv.p301DischP.toFixed(0)} psig`}
          </text>
        </g>
        <ValveSymbol x={946} y={632} tag="SDV-301" state={state} selected={isSelected('valve', 'SDV-301')} onClick={() => onSelect({ kind: 'valve', tag: 'SDV-301' })} />
        <rect x="1032" y="614" width="110" height="36" rx="3" fill="var(--bg-panel)" stroke="var(--border-strong)" />
        <text x="1087" y="628" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--text-secondary)" className="mono">WATER DISP FT-301</text>
        <text x="1087" y="643" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="var(--text-primary)" className="mono">
          {pv.waterExportBwpd.toFixed(0)} BWPD
        </text>

        {/* ================= AREA 400: FLARE KO DRUM, FLARE STACK & F&G ESS ================= */}
        <g className="svg-clickable" onClick={() => onSelect({ kind: 'vessel', tag: 'V-401' })}>
          <rect
            x="1220"
            y="455"
            width="110"
            height="58"
            rx="24"
            fill="var(--vessel-fill)"
            stroke={isSelected('vessel', 'V-401') ? 'var(--alm-p4)' : 'var(--vessel-stroke)'}
            strokeWidth="2"
          />
          <g clipPath="url(#v401Clip)">
            <rect
              x="1220"
              y={513 - (pv.v401Level / 100) * 48}
              width="110"
              height={(pv.v401Level / 100) * 48}
              fill="var(--liquid-cond)"
              opacity="0.85"
            />
          </g>
          <text x="1275" y="481" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--text-primary)" className="mono">V-401 KO</text>
          <text x="1275" y="495" textAnchor="middle" fontSize="8.5" fill="var(--text-secondary)" className="mono">{pv.v401Pressure.toFixed(1)} psig</text>
        </g>
        <SensorPill x={1248} y={520} tag="LSH-401" state={state} selected={isSelected('sensor', 'LSH-401')} onClick={() => onSelect({ kind: 'sensor', tag: 'LSH-401' })} />

        {/* FL-401 Flare Stack + Dynamic Flame */}
        <rect x="1371" y="236" width="14" height="242" fill="var(--vessel-fill)" stroke="var(--vessel-stroke)" strokeWidth="1.5" />
        <polygon points="1366,236 1390,236 1385,222 1371,222" fill="var(--bg-elevated)" stroke="var(--vessel-stroke)" strokeWidth="1.5" />
        {/* Dynamic Flare Flame */}
        <g transform={`translate(1378,220) scale(${flameScale})`} style={{ transformOrigin: '0px 0px' }}>
          <path
            d="M 0 0 C -11 -10 -9 -26 0 -38 C 9 -26 11 -10 0 0 Z"
            fill={flareHigh ? '#ff6d00' : '#f59e0b'}
            opacity="0.92"
          />
          <path d="M 0 -2 C -5 -9 -4 -18 0 -25 C 4 -18 5 -9 0 -2 Z" fill="#fff59d" opacity="0.9" />
        </g>
        <text x="1352" y="138" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--text-primary)" className="mono">FL-401 FLARE</text>
        <text
          x="1352"
          y="153"
          textAnchor="middle"
          fontSize="11"
          fontWeight="800"
          fill={flareHigh ? 'var(--alm-p2)' : 'var(--text-secondary)'}
          className="mono"
        >
          {pv.flareRateMmscfd.toFixed(1)} MMSCFD
        </text>

        {/* ESS / FIRE & GAS PANEL ON GRAPHIC */}
        <g transform="translate(1182,562)">
          <rect
            x="0"
            y="0"
            width="230"
            height="156"
            rx="5"
            fill="var(--bg-panel)"
            stroke={pv.delugeActive ? 'var(--alm-p1)' : 'var(--border-strong)'}
            strokeWidth={pv.delugeActive ? 2.2 : 1.2}
          />
          <text x="10" y="18" fontSize="9.5" fontWeight="800" fill="var(--text-primary)" className="mono">
            API 14C ESS · FIRE & GAS
          </text>
          <text x="10" y="34" fontSize="8.5" fill="var(--text-muted)" className="mono">
            2oo2 LEL Voting · Fusible TSE Loop
          </text>

          {/* Gas & Fire Sensor Rows */}
          <g className="svg-clickable" onClick={() => onSelect({ kind: 'sensor', tag: 'ASH-401' })}>
            <rect x="8" y="42" width="104" height="28" rx="3" fill={sensors['ASH-401'].inTripZone ? 'var(--alm-p1-bg)' : 'var(--bg-panel-alt)'} stroke={sensors['ASH-401'].inTripZone ? 'var(--alm-p1)' : 'var(--border-subtle)'} />
            <text x="14" y="54" fontSize="8" fontWeight="700" fill="var(--text-secondary)" className="mono">ASH-401 (LEL 1)</text>
            <text x="14" y="66" fontSize="10" fontWeight="800" fill={pv.lel1Pct >= 20 ? 'var(--alm-p1)' : 'var(--text-primary)'} className="mono">{pv.lel1Pct.toFixed(0)}% LEL</text>
          </g>

          <g className="svg-clickable" onClick={() => onSelect({ kind: 'sensor', tag: 'ASH-402' })}>
            <rect x="118" y="42" width="104" height="28" rx="3" fill={sensors['ASH-402'].inTripZone ? 'var(--alm-p1-bg)' : 'var(--bg-panel-alt)'} stroke={sensors['ASH-402'].inTripZone ? 'var(--alm-p1)' : 'var(--border-subtle)'} />
            <text x="124" y="54" fontSize="8" fontWeight="700" fill="var(--text-secondary)" className="mono">ASH-402 (LEL 2)</text>
            <text x="124" y="66" fontSize="10" fontWeight="800" fill={pv.lel2Pct >= 20 ? 'var(--alm-p1)' : 'var(--text-primary)'} className="mono">{pv.lel2Pct.toFixed(0)}% LEL</text>
          </g>

          <g className="svg-clickable" onClick={() => onSelect({ kind: 'sensor', tag: 'TSE-401' })}>
            <rect x="8" y="76" width="104" height="28" rx="3" fill={sensors['TSE-401'].latched ? 'var(--alm-p1-bg)' : 'var(--bg-panel-alt)'} stroke={sensors['TSE-401'].latched ? 'var(--alm-p1)' : 'var(--border-subtle)'} />
            <text x="14" y="88" fontSize="8" fontWeight="700" fill="var(--text-secondary)" className="mono">TSE-401 LOOP</text>
            <text x="14" y="100" fontSize="10" fontWeight="800" fill={pv.tseLoopPsig < 40 ? 'var(--alm-p1)' : 'var(--text-primary)'} className="mono">{pv.tseLoopPsig.toFixed(0)} psig</text>
          </g>

          <g className="svg-clickable" onClick={() => onSelect({ kind: 'sensor', tag: 'ASH-403' })}>
            <rect x="118" y="76" width="104" height="28" rx="3" fill={sensors['ASH-403'].latched ? 'var(--alm-p1-bg)' : 'var(--bg-panel-alt)'} stroke={sensors['ASH-403'].latched ? 'var(--alm-p1)' : 'var(--border-subtle)'} />
            <text x="124" y="88" fontSize="8" fontWeight="700" fill="var(--text-secondary)" className="mono">ASH-403 (H₂S)</text>
            <text x="124" y="100" fontSize="10" fontWeight="800" fill={pv.h2sPpm >= 10 ? 'var(--alm-p1)' : 'var(--text-primary)'} className="mono">{pv.h2sPpm.toFixed(0)} ppm</text>
          </g>

          {/* Deluge Banner */}
          <rect
            x="8"
            y="112"
            width="214"
            height="34"
            rx="3"
            fill={pv.delugeActive ? 'var(--alm-p1)' : 'var(--bg-panel-alt)'}
            stroke={pv.delugeActive ? 'var(--alm-p1)' : 'var(--border-subtle)'}
            className={pv.delugeActive ? 'flash-p1' : ''}
          />
          <text
            x="115"
            y="133"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="800"
            fill={pv.delugeActive ? '#fff' : 'var(--text-secondary)'}
            className="mono"
          >
            {pv.delugeActive ? 'FIRE DELUGE ACTIVE · ESD-1' : 'FIRE DELUGE: STANDBY'}
          </text>
        </g>

        {/* PSV Legend note in bottom-left */}
        <g transform="translate(18,366)">
          <rect x="0" y="0" width="252" height="366" rx="5" fill="var(--bg-panel)" stroke="var(--border-subtle)" />
          <text x="12" y="20" fontSize="10" fontWeight="800" fill="var(--text-primary)" className="mono">ISA-101 / API 14C LEGEND</text>
          <line x1="12" y1="27" x2="240" y2="27" stroke="var(--border-subtle)" />

          <text x="12" y="46" fontSize="9.5" fontWeight="700" fill="var(--text-secondary)">Equipment States (Color-Blind Safe)</text>
          <rect x="12" y="54" width="14" height="10" fill="var(--equip-run)" stroke="var(--equip-stroke)" />
          <text x="32" y="63" fontSize="9.5" fill="var(--text-primary)">Open Valve / Running Equipment</text>
          <rect x="12" y="70" width="14" height="10" fill="var(--equip-stop)" stroke="var(--equip-stroke)" />
          <text x="32" y="79" fontSize="9.5" fill="var(--text-primary)">Closed Valve / Stopped Equipment</text>

          <text x="12" y="102" fontSize="9.5" fontWeight="700" fill="var(--text-secondary)">ISA-18.2 Alarm Priorities</text>
          <rect x="12" y="110" width="10" height="10" fill="var(--alm-p1)" />
          <text x="28" y="119" fontSize="9.5" fill="var(--text-primary)">P1 Critical — SIS Trip / PSV / ESD</text>
          <polygon points="17,127 22,137 12,137" fill="var(--alm-p2)" />
          <text x="28" y="136" fontSize="9.5" fill="var(--text-primary)">P2 High — Pre-Trip / EPA Warning</text>
          <polygon points="17,144 22,149 17,154 12,149" fill="var(--alm-p3)" />
          <text x="28" y="153" fontSize="9.5" fill="var(--text-primary)">P3 Medium — Process Deviation</text>
          <circle cx="17" cy="166" r="5" fill="var(--alm-p4)" />
          <text x="28" y="170" fontSize="9.5" fill="var(--text-primary)">P4 Advisory — MOS Bypass Active</text>

          <text x="12" y="196" fontSize="9.5" fontWeight="700" fill="var(--text-secondary)">Process Streams</text>
          <line x1="12" y1="208" x2="36" y2="208" stroke="var(--pipe-gas)" strokeWidth="4" />
          <text x="44" y="211" fontSize="9.5" fill="var(--text-primary)">Natural Gas (HP / Sales)</text>
          <line x1="12" y1="225" x2="36" y2="225" stroke="var(--pipe-cond)" strokeWidth="4" />
          <text x="44" y="228" fontSize="9.5" fill="var(--text-primary)">Hydrocarbon Condensate</text>
          <line x1="12" y1="242" x2="36" y2="242" stroke="var(--pipe-water)" strokeWidth="4" />
          <text x="44" y="245" fontSize="9.5" fill="var(--text-primary)">Produced Water</text>
          <line x1="12" y1="259" x2="36" y2="259" stroke="var(--pipe-flare)" strokeWidth="2.5" strokeDasharray="5 3" />
          <text x="44" y="262" fontSize="9.5" fill="var(--text-primary)">Closed Flare / Blowdown Header</text>

          <line x1="12" y1="278" x2="240" y2="278" stroke="var(--border-subtle)" />
          <text x="12" y="296" fontSize="9.5" fontWeight="700" fill="var(--text-secondary)">Interactive Controls</text>
          <text x="12" y="313" fontSize="9.2" fill="var(--text-muted)">• Click any Valve, Pump, Vessel, or</text>
          <text x="18" y="326" fontSize="9.2" fill="var(--text-muted)">MAI bar to open its Level 3 Faceplate.</text>
          <text x="12" y="342" fontSize="9.2" fill="var(--text-muted)">• Click any SIS badge (PSH/LSL/etc.)</text>
          <text x="18" y="355" fontSize="9.2" fill="var(--text-muted)">to inspect or toggle MOS Bypass.</text>
        </g>
      </svg>
    </div>
  );
};
