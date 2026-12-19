import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Bell,
  CheckCheck,
  Flame,
  LayoutGrid,
  Moon,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sun,
  Table2,
  Wrench,
  X,
} from 'lucide-react';
import { FaceplateDrawer } from './components/FaceplateDrawer';
import { FaultTrainer } from './components/FaultTrainer';
import { ProcessGraphic } from './components/ProcessGraphic';
import { SafeChartMatrix } from './components/SafeChartMatrix';
import { TrendsAndAlarms } from './components/TrendsAndAlarms';
import { CAUSE_EFFECT_MATRIX } from './sim/causeEffect';
import {
  ackAllAlarms,
  ackSingleAlarm,
  commandRotating,
  commandValve,
  createInitialState,
  resetSisLatches,
  stepSimulation,
  toggleFault,
  toggleSensorBypass,
  toggleTankAutoSales,
  triggerManualEsd,
  updateController,
} from './sim/engine';
import { ControllerTag, FaultId, RotatingTag, SelectableItem, SensorTag, SimState, ValveTag } from './sim/types';

type ActiveTab = 'hmi' | 'safe' | 'trends' | 'trainer';

export const App: React.FC = () => {
  const [state, setState] = useState<SimState>(() => createInitialState());
  const [tab, setTab] = useState<ActiveTab>('hmi');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [selected, setSelected] = useState<SelectableItem | null>(null);
  const [zoom, setZoom] = useState<1 | 1.45 | 2>(1);
  const [drawerOpenMobile, setDrawerOpenMobile] = useState(false);
  const [dismissRotateHint, setDismissRotateHint] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 1024 || window.innerHeight <= 540 : false
  );
  const [showLegend, setShowLegend] = useState<boolean>(() =>
    typeof window !== 'undefined' ? !(window.innerWidth <= 1024 || window.innerHeight <= 540) : true
  );
  const [armedEsd, setArmedEsd] = useState<1 | 2 | null>(null);

  useEffect(() => {
    const checkViewport = () => {
      setIsCompactViewport(window.innerWidth <= 1024 || window.innerHeight <= 540);
    };
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const handleSelectItem = (item: SelectableItem) => {
    setSelected(item);
    setDrawerOpenMobile(true);
  };

  const handleCloseDrawer = () => {
    setSelected(null);
    setDrawerOpenMobile(false);
  };

  // Sync ISA-101 theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Auto-disarm ESD flip-cover after 4 seconds
  useEffect(() => {
    if (armedEsd === null) return;
    const t = setTimeout(() => setArmedEsd(null), 4000);
    return () => clearTimeout(t);
  }, [armedEsd]);

  // 10 Hz real-time simulation loop
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => stepSimulation(prev, 0.1));
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  const latchedTripCount = CAUSE_EFFECT_MATRIX.filter((r) => state.latchedCauses[r.causeId]).length;
  const activeAlarms = state.alarms
    .filter((a) => a.active || !a.acked)
    .sort((a, b) => a.priority - b.priority);
  const unackedCount = state.alarms.filter((a) => !a.acked).length;
  const activeFaultCount = Object.values(state.faults).filter(Boolean).length;
  const liftingPsvCount = Object.values(state.psvs).filter((p) => p.lifting).length;
  const allSensorTags = Object.keys(state.sensors) as SensorTag[];
  const activeBypassTags = allSensorTags.filter((t) => state.sensors[t].bypassed);
  const orderedMosTags = [
    ...activeBypassTags,
    ...allSensorTags.filter((t) => !state.sensors[t].bypassed),
  ];

  const handleClearAllBypasses = () => {
    setState((prev) => {
      let next = prev;
      for (const tag of Object.keys(prev.sensors) as SensorTag[]) {
        if (next.sensors[tag].bypassed) {
          next = toggleSensorBypass(next, tag);
        }
      }
      return next;
    });
  };

  const handleEsdClick = (level: 1 | 2) => {
    if (armedEsd === level) {
      setState((prev) => triggerManualEsd(prev, level));
      setArmedEsd(null);
    } else {
      setArmedEsd(level);
    }
  };

  const handleRunTwoBarrierDemo = (mode: 'blowby' | 'overpressure') => {
    setState(() => {
      let s = createInitialState();
      if (mode === 'blowby') {
        s = toggleSensorBypass(s, 'LSL-101');
        s = toggleSensorBypass(s, 'PSH-201');
        s = toggleFault(s, 'condensateBlowby', 'Two-Barrier Demo: LV-101 Stuck Open (LSL-101 & PSH-201 Bypassed)');
      } else {
        s = toggleSensorBypass(s, 'PSH-101');
        s = toggleSensorBypass(s, 'PSH-102');
        s = toggleSensorBypass(s, 'PSH-104');
        s = toggleFault(s, 'blockedExport', 'Two-Barrier Demo: Blocked Export (PSH-101, PSH-102 & PSH-104 Bypassed)');
      }
      return s;
    });
    setTab('hmi');
    handleSelectItem(mode === 'blowby' ? { kind: 'vessel', tag: 'V-201' } : { kind: 'vessel', tag: 'V-101' });
  };

  const handleRestoreNormal = () => {
    setState(createInitialState());
    setArmedEsd(null);
  };

  return (
    <div className="hmi-shell">
      {/* Portrait Phone Rotate Hint (only shown on narrow portrait phones) */}
      {!dismissRotateHint && (
        <div className="rotate-hint">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Smartphone size={14} /> Rotate phone horizontally for full-screen HMI P&amp;ID view
          </span>
          <button className="btn" onClick={() => setDismissRotateHint(true)} style={{ padding: '2px 5px' }}>
            <X size={12} />
          </button>
        </div>
      )}

      {/* ================= TOP ISA-101 HEADER BAR ================= */}
      <header className="hmi-topbar">
        <div className="brand-block">
          <span className="brand-badge mono">API 14C</span>
          <div>
            <div className="brand-title">GULF COAST TRAIN A</div>
            <div className="brand-sub">Gas · Condensate · Water · ISA-101</div>
          </div>
        </div>

        {/* Live Level-1 Plant KPI Strip */}
        <div className="kpi-strip">
          <div className="kpi-pill">
            <span className="kpi-lbl">Sales Gas</span>
            <span className="kpi-val mono">{state.pv.gasExportMmscfd.toFixed(1)} <small>MMSCFD</small></span>
          </div>
          <div className="kpi-pill" style={{ cursor: 'pointer' }} onClick={() => { setTab('hmi'); handleSelectItem({ kind: 'vessel', tag: 'T-201' }); }}>
            <span className="kpi-lbl">T-201 Tank</span>
            <span className="kpi-val mono">
              {state.pv.t201Level.toFixed(0)}% <small>{state.pv.condExportBpd > 50 ? `${state.pv.condExportBpd.toFixed(0)} BPD` : 'FILL'}</small>
            </span>
          </div>
          <div className="kpi-pill kpi-secondary">
            <span className="kpi-lbl">Prod Water</span>
            <span className="kpi-val mono">{state.pv.waterExportBwpd.toFixed(0)} <small>BWPD</small></span>
          </div>
          <div className={`kpi-pill kpi-secondary ${state.pv.flareRateMmscfd > 5 || liftingPsvCount > 0 ? 'alert' : ''}`}>
            <span className="kpi-lbl">Flare Rate</span>
            <span className="kpi-val mono">{state.pv.flareRateMmscfd.toFixed(1)} <small>MMSCFD</small></span>
          </div>
          <div className={`kpi-pill ${latchedTripCount > 0 ? 'alert' : ''}`}>
            <span className="kpi-lbl">SIS Status</span>
            <span className="kpi-val mono" style={{ color: latchedTripCount > 0 ? 'var(--alm-p1)' : undefined }}>
              {state.pv.delugeActive ? 'ESD-1 BDV' : latchedTripCount > 0 ? `${latchedTripCount} TRIP` : 'NORMAL'}
            </span>
          </div>
        </div>

        {/* Simulation & ESD Controls */}
        <div className="topbar-controls">
          <button
            className="btn"
            title="Play / Pause Simulation"
            onClick={() => setState((p) => ({ ...p, paused: !p.paused }))}
          >
            {state.paused ? <Play size={13} /> : <Pause size={13} />}
            <span className="btn-lbl-compact">{state.paused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            className="btn mono"
            title="Cycle Simulation Speed"
            onClick={() =>
              setState((p) => ({ ...p, speed: p.speed === 1 ? 2 : p.speed === 2 ? 5 : 1 }))
            }
          >
            {state.speed}×
          </button>

          <button
            className="btn"
            title="Toggle Dark Control Room / Daylight ISA-101 Grayscale"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
            <span className="btn-lbl-compact">{theme === 'dark' ? 'Daylight' : 'Dark'}</span>
          </button>

          <button className="btn btn-reset" onClick={() => setState((p) => resetSisLatches(p))} title="Reset Cleared SIS Trip Latches (BSEE P-101)">
            <RotateCcw size={13} /> <span className="btn-lbl-compact">SIS </span>Reset
          </button>

          <button
            className={`btn btn-esd2 ${armedEsd === 2 ? 'armed flash-p1' : ''}`}
            onClick={() => handleEsdClick(2)}
            title="Two-click guarded ESD-2 (Total Shut-In)"
          >
            <AlertOctagon size={13} />
            {armedEsd === 2 ? 'CONFIRM ESD-2' : 'ESD-2'}
          </button>

          <button
            className={`btn btn-esd1 ${armedEsd === 1 ? 'armed flash-p1' : ''}`}
            onClick={() => handleEsdClick(1)}
            title="Two-click guarded ESD-1 (Shut-In + Blowdown + Deluge)"
          >
            <Flame size={13} />
            {armedEsd === 1 ? 'CONFIRM ESD-1' : 'ESD-1 BDV'}
          </button>
        </div>
      </header>

      {/* ================= ISA-18.2 LIVE ALARM BANNER ================= */}
      <div className="alarm-banner">
        <div className="alarm-banner-list">
          <Bell size={14} color={unackedCount > 0 ? 'var(--alm-p1)' : 'var(--text-muted)'} className={unackedCount > 0 ? 'flash-p1' : undefined} />
          {activeAlarms.length === 0 ? (
            <div className="alarm-ok">
              <ShieldCheck size={14} color="var(--ok-muted)" />
              <span>No Active Alarms · API RP 14C Protection Healthy · Sim T+{state.simTime.toFixed(0)}s</span>
            </div>
          ) : (
            activeAlarms.slice(0, 2).map((a) => (
              <div
                key={a.id}
                className={`alarm-chip p${a.priority} ${!a.acked ? 'flash-p1' : ''}`}
                onClick={() => setState((p) => ackSingleAlarm(p, a.id))}
                title="Click to Acknowledge"
              >
                <span className="mono">
                  {a.priority === 1 ? '■' : a.priority === 2 ? '▲' : a.priority === 3 ? '◆' : '●'} {a.tag}
                </span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.message}</span>
                <span className="mono">({a.valueStr})</span>
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
          {activeAlarms.length > 2 && (
            <button className="btn" onClick={() => setTab('trends')} style={{ padding: '2px 7px', fontSize: 10.5 }}>
              +{activeAlarms.length - 2} more alarms
            </button>
          )}
          {unackedCount > 0 && (
            <button className="btn" onClick={() => setState((p) => ackAllAlarms(p))}>
              <CheckCheck size={13} /> Ack All ({unackedCount})
            </button>
          )}
          <button className="btn" onClick={handleRestoreNormal} title="Reset entire plant back to clean steady-state production">
            Restore Plant
          </button>
        </div>
      </div>

      {/* ================= TOP MOS BYPASS BANNER (All SIS Bypasses + Active State) ================= */}
      <div className="mos-banner">
        <span className={`mos-banner-label mono ${activeBypassTags.length > 0 ? 'has-active' : ''}`}>
          <ShieldAlert size={13} />
          MOS ({activeBypassTags.length}/{allSensorTags.length})
        </span>
        <div className="mos-strip" title="Click any SIS sensor to toggle its Maintenance Override (MOS) bypass">
          {orderedMosTags.map((tag) => {
            const s = state.sensors[tag];
            return (
              <button
                key={tag}
                className={`mos-chip mono ${s.bypassed ? 'active' : s.latched ? 'tripped' : ''}`}
                onClick={() => setState((p) => toggleSensorBypass(p, tag))}
                title={`${s.tag} (${s.label}): ${s.bypassed ? 'BYPASSED — Click to restore' : 'Normal — Click to enable MOS bypass'}`}
              >
                {s.bypassed ? '● ' : ''}
                {tag}
              </button>
            );
          })}
        </div>
        {activeBypassTags.length > 0 && (
          <button
            className="btn"
            onClick={handleClearAllBypasses}
            style={{ padding: '1px 7px', fontSize: 10, borderColor: 'var(--alm-p4)', color: 'var(--alm-p4)', flexShrink: 0 }}
          >
            Clear MOS
          </button>
        )}
      </div>

      {/* ================= ISA-101 4-LEVEL NAVIGATION TABS ================= */}
      <nav className="hmi-nav">
        <div className="nav-tabs">
          <button className={`nav-tab ${tab === 'hmi' ? 'active' : ''}`} onClick={() => setTab('hmi')}>
            <LayoutGrid size={14} /> Process HMI (Level 2)
          </button>
          <button className={`nav-tab ${tab === 'safe' ? 'active' : ''}`} onClick={() => setTab('safe')}>
            <Table2 size={14} /> API 14C SAFE &amp; C&amp;E Matrix
            {latchedTripCount > 0 && <span className="nav-badge">{latchedTripCount}</span>}
          </button>
          <button className={`nav-tab ${tab === 'trends' ? 'active' : ''}`} onClick={() => setTab('trends')}>
            <Activity size={14} /> Trends &amp; SOE Alarms
            {unackedCount > 0 && <span className="nav-badge">{unackedCount}</span>}
          </button>
          <button className={`nav-tab ${tab === 'trainer' ? 'active' : ''}`} onClick={() => setTab('trainer')}>
            <Wrench size={14} /> Fault Injection Trainer
            {activeFaultCount > 0 && <span className="nav-badge cyan">{activeFaultCount}</span>}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {tab === 'hmi' && (
            <>
              <button
                className={`btn ${showLegend ? 'active' : ''}`}
                onClick={() => setShowLegend((v) => !v)}
                style={{ padding: '2px 7px', fontSize: 10 }}
                title="Show / Hide ISA-101 Legend"
              >
                Legend
              </button>
              <div className="zoom-inline" aria-label="Schematic Zoom Controls">
                {([1, 1.45, 2] as const).map((z) => (
                  <button
                    key={z}
                    className={`btn mono ${zoom === z ? 'active' : ''}`}
                    onClick={() => setZoom(z)}
                    title="Zoom P&ID Schematic"
                  >
                    {z === 1 ? 'Fit' : `${z}×`}
                  </button>
                ))}
              </div>
            </>
          )}
          {(tab === 'hmi' || tab === 'safe') && (
            <button
              className={`btn mobile-inspector-btn ${drawerOpenMobile ? 'active' : ''}`}
              onClick={() => setDrawerOpenMobile((v) => !v)}
            >
              <Sliders size={12} /> Inspector
            </button>
          )}
          <div className="mono nav-status-strip" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            V-101: {state.pv.v101Pressure.toFixed(0)} psig · V-201: {state.pv.v201Pressure.toFixed(0)} psig · T-201: {state.pv.t201Level.toFixed(0)}% · V-301: {state.pv.v301Pressure.toFixed(0)} psig
          </div>
        </div>
      </nav>

      {/* ================= MAIN WORKSPACE + SLIDE-OUT FACEPLATE ================= */}
      <div className="hmi-workspace">
        <main className="hmi-main">
          {tab === 'hmi' && <ProcessGraphic state={state} selected={selected} zoom={zoom} showLegend={showLegend} onSelect={handleSelectItem} />}
          {tab === 'safe' && <SafeChartMatrix state={state} onSelect={handleSelectItem} />}
          {tab === 'trends' && (
            <TrendsAndAlarms
              state={state}
              onAckSingle={(id) => setState((p) => ackSingleAlarm(p, id))}
              onAckAll={() => setState((p) => ackAllAlarms(p))}
            />
          )}
          {tab === 'trainer' && (
            <FaultTrainer
              state={state}
              onToggleFault={(f: FaultId, label: string) => setState((p) => toggleFault(p, f, label))}
              onRunTwoBarrierDemo={handleRunTwoBarrierDemo}
              onRestoreNormal={handleRestoreNormal}
            />
          )}
        </main>

        {/* Desktop: persistent right drawer. Compact / Landscape Phone: slide-over overlay drawer on tap! */}
        {(tab === 'hmi' || tab === 'safe') && (!isCompactViewport || drawerOpenMobile) && (
          <>
            {isCompactViewport && <div className="drawer-backdrop" onClick={handleCloseDrawer} />}
            <FaceplateDrawer
              state={state}
              selected={selected}
              onClose={handleCloseDrawer}
              onSelect={handleSelectItem}
              onCommandValve={(tag: ValveTag, cmd: 'OPEN' | 'CLOSED') => setState((p) => commandValve(p, tag, cmd))}
              onCommandRotating={(tag: RotatingTag, start: boolean) => setState((p) => commandRotating(p, tag, start))}
              onUpdateController={(tag: ControllerTag, patch) => setState((p) => updateController(p, tag, patch))}
              onToggleBypass={(tag: SensorTag) => setState((p) => toggleSensorBypass(p, tag))}
              onToggleTankAutoSales={() => setState((p) => toggleTankAutoSales(p))}
              onResetSis={() => setState((p) => resetSisLatches(p))}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default App;
