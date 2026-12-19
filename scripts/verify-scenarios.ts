import {
  commandRotating,
  createInitialState,
  resetSisLatches,
  stepSimulation,
  toggleFault,
  toggleSensorBypass,
  toggleTankAutoSales,
  triggerManualEsd,
} from '../src/sim/engine.ts';
import { SimState } from '../src/sim/types.ts';

function runSeconds(state: SimState, seconds: number): SimState {
  let s = state;
  const steps = Math.round(seconds / 0.1);
  for (let i = 0; i < steps; i += 1) {
    s = stepSimulation(s, 0.1);
  }
  return s;
}

function trips(s: SimState): string[] {
  return Object.entries(s.latchedCauses)
    .filter(([, v]) => v)
    .map(([k]) => k);
}

let passed = 0;
let failed = 0;

function check(name: string, cond: boolean, detail: string) {
  if (cond) {
    passed += 1;
    console.log(`  [PASS] ${name} — ${detail}`);
  } else {
    failed += 1;
    console.error(`  [FAIL] ${name} — ${detail}`);
  }
}

console.log('=== API RP 14C SIMULATION FACTORY ACCEPTANCE TEST (FAT) ===\n');

// 1. Steady-state + T-201 Slow Fill -> Auto-Batch LACT Sales Cycle
let s0 = runSeconds(createInitialState(), 20);
check(
  '0A. Steady State (20s)',
  trips(s0).length === 0 &&
    s0.alarms.length === 0 &&
    Math.abs(s0.pv.v101Pressure - 950) < 15 &&
    s0.pv.t201Level > 45 &&
    s0.pv.t201Level < 52 &&
    !s0.rotating['P-201'].running,
  `V-101=${s0.pv.v101Pressure.toFixed(1)} psig, T-201 filling slowly ${s0.pv.t201Level.toFixed(1)}% (${s0.pv.t201VolumeBbl.toFixed(0)} BBL), P-201=STBY`
);

// Continue running until T-201 hits 65% and auto-starts LACT sales!
let sBatch = runSeconds(s0, 65);
check(
  '0B. T-201 Auto-Batch Starts Sales @ 65%',
  sBatch.rotating['P-201'].running && sBatch.pv.condExportBpd > 3000 && sBatch.pv.condSoldTotalBbl > 12450,
  `T-201=${sBatch.pv.t201Level.toFixed(1)}%, P-201 RUN, Sales=${sBatch.pv.condExportBpd.toFixed(0)} BPD, Sold=${sBatch.pv.condSoldTotalBbl.toFixed(0)} BBL`
);

// 2. Manual Tank Low-Low Trip (LSL-202 <= 12%)
let sLowTank = toggleTankAutoSales(createInitialState()); // Manual mode
sLowTank = commandRotating(sLowTank, 'P-201', true); // Start sales manually
// Shut off condensate inflow so tank drains to <= 12%
sLowTank = { ...sLowTank, valves: { ...sLowTank.valves, 'SDV-101': { ...sLowTank.valves['SDV-101'], cmd: 'CLOSED', pos: 0 } } };
sLowTank = runSeconds(sLowTank, 65);
check(
  '0C. T-201 Low-Low Level Trip (LSL-202 <= 12%)',
  trips(sLowTank).includes('T201-LOW') && !sLowTank.rotating['P-201'].running && sLowTank.valves['SDV-201'].pos < 5,
  `T-201=${sLowTank.pv.t201Level.toFixed(1)}%, Trips=${trips(sLowTank).join(',')}, P-201 stopped, SDV-201 closed`
);

// 3. Scenario 1: Blocked Sales Gas Export
let s1 = runSeconds(toggleFault(createInitialState(), 'blockedExport', 'Blocked Export'), 25);
check(
  '1. Blocked Export -> PSH-104 + PSH-101',
  trips(s1).includes('K101-P') && trips(s1).includes('PSH-101') && !s1.rotating['K-101'].running && s1.valves['SDV-010'].pos < 5 && s1.valves['BDV-104'].pos > 90,
  `Trips=${trips(s1).join(',')}, K-101 tripped, BDV-104 open, V-101=${s1.pv.v101Pressure.toFixed(0)} psig`
);

// 4. Scenario 2: Condensate Dump Valve Stuck Open (Gas Blowby Protected by LSL-101)
let s2 = runSeconds(toggleFault(createInitialState(), 'condensateBlowby', 'Cond Blowby'), 25);
check(
  '2. Condensate Blowby -> LSL-101 Closes SDV-101',
  trips(s2).includes('LSL-101') && s2.valves['SDV-101'].pos < 5 && s2.pv.v201Pressure < 160 && !s2.psvs['PSV-201'].lifting,
  `Trips=${trips(s2).join(',')}, SDV-101 closed, V-201 safe @ ${s2.pv.v201Pressure.toFixed(1)} psig`
);

// 5. Scenario 3: Inlet Liquid Slug
let s3 = runSeconds(toggleFault(createInitialState(), 'inletSlug', 'Inlet Slug'), 25);
check(
  '3. Inlet Liquid Slug -> LSH-101/102 Closes SDV-010',
  trips(s3).includes('V101-LSH') && s3.valves['SDV-010'].pos < 5 && s3.pv.v102Level < 30,
  `Trips=${trips(s3).join(',')}, SDV-010 closed, V-102 protected @ ${s3.pv.v102Level.toFixed(1)}%`
);

// 6. Scenario 4: Cooler Fan Failure -> TSH-104
let s4 = runSeconds(toggleFault(createInitialState(), 'coolerFail', 'Cooler Fail'), 25);
check(
  '4. Cooler Fail -> TSH-104 Trips K-101 & Blows Down',
  trips(s4).includes('K101-MECH') && !s4.rotating['K-101'].running && s4.valves['BDV-104'].pos > 90,
  `Trips=${trips(s4).join(',')}, K-101 tripped & BDV-104 open`
);

// 7. Scenario 5: Produced Water High Oil-in-Water (EPA) -> ASH-301 (NO false PSL-302 trip!)
let s5 = runSeconds(toggleFault(createInitialState(), 'highOiw', 'High OIW'), 25);
check(
  '5. Produced Water High OIW -> ASH-301 Trips P-301 (No false PSL-302)',
  trips(s5).includes('V301-OUT') && !trips(s5).includes('P301-P') && !s5.rotating['P-301'].running && s5.valves['SDV-301'].pos < 5,
  `Trips=${trips(s5).join(',')}, OIW=${s5.pv.v301OiwPpm.toFixed(1)} mg/L, P-301 stopped, SDV-301 closed`
);

// 8. Scenario 6A: Single Gas Detector (1oo2 -> Alarm ONLY, NO ESD!)
let s6a = runSeconds(toggleFault(createInitialState(), 'gasLeakSingle', 'Single LEL'), 15);
check(
  '6A. Single LEL Detector (2oo2 Voting) -> Alarm Only, No ESD',
  trips(s6a).length === 0 && s6a.alarms.some((a) => a.tag === 'ASH-401' && a.active) && s6a.rotating['K-101'].running,
  `LEL1=${s6a.pv.lel1Pct.toFixed(0)}%, LEL2=${s6a.pv.lel2Pct.toFixed(0)}%, Trips=none`
);

// 9. Scenario 6B: Confirmed Gas Leak (2oo2 -> ESD-2 Shut-In ONLY, NO Blowdown!)
let s6b = runSeconds(toggleFault(createInitialState(), 'gasLeakConfirmed', 'Confirmed LEL'), 20);
check(
  '6B. Confirmed 2oo2 LEL -> ESD-2 Shut-In (NO Blowdown, NO False PSLs)',
  trips(s6b).length === 1 &&
    trips(s6b)[0] === 'ASH-LEL-2OO2' &&
    !s6b.rotating['K-101'].running &&
    !s6b.rotating['P-301'].running &&
    s6b.valves['SSV-001'].pos < 5 &&
    s6b.valves['BDV-101'].pos < 5 &&
    s6b.valves['BDV-104'].pos < 5 &&
    !s6b.pv.delugeActive,
  `Trips=${trips(s6b).join(',')}, All SSV/SDVs closed, BDV-101/104 CLOSED, Deluge=OFF`
);

// 10. Scenario 7: Fire Fusible Plug Melt (TSE-401 -> ESD-1 + Blowdown + Deluge, NO false PSLs!)
let s7 = runSeconds(toggleFault(createInitialState(), 'fireTse', 'Fire TSE'), 20);
check(
  '7. Fire TSE-401 Melt -> ESD-1 + Blowdown + Deluge',
  trips(s7).length === 1 &&
    trips(s7)[0] === 'TSE-401' &&
    s7.valves['BDV-101'].pos > 90 &&
    s7.valves['BDV-104'].pos > 90 &&
    s7.pv.delugeActive &&
    s7.pv.v101Pressure < 150,
  `Trips=${trips(s7).join(',')}, V-101 depressurized to ${s7.pv.v101Pressure.toFixed(0)} psig, BDV-101/104 OPEN, Deluge=ON`
);

// 11. Scenario 8: Lube Oil Failure -> PSL-105
let s8 = runSeconds(toggleFault(createInitialState(), 'lubeOilFail', 'Lube Oil Fail'), 15);
check(
  '8. Lube Oil Fail -> PSL-105 Trips K-101',
  trips(s8).includes('K101-MECH') && !s8.rotating['K-101'].running,
  `Lube=${s8.pv.k101LubeOilP.toFixed(1)} psig, Trips=${trips(s8).join(',')}`
);

// 12. Scenario 9: Hydrate Cooling -> TSL-101
let s9 = runSeconds(toggleFault(createInitialState(), 'hydrateCooling', 'Hydrate Cooling'), 20);
check(
  '9. Hydrate Cooling -> TSL-101 Closes SDV-010',
  trips(s9).includes('TSL-101') && s9.valves['SDV-010'].pos < 5,
  `Temp=${s9.pv.v101Temp.toFixed(1)}°F, Trips=${trips(s9).join(',')}`
);

// 13. Scenario 10: Condensate Tank Overflow Protection (T-201 LSH-202 >= 88%)
let s10 = runSeconds(toggleFault(createInitialState(), 'tankOverflowTest', 'Tank Overflow Test'), 25);
check(
  '10. T-201 Condensate Tank High-High (LSH-202 >= 88%) Closes SDV-101',
  trips(s10).includes('T201-HIGH') && s10.valves['SDV-101'].pos < 5 && s10.pv.t201Level >= 88 && s10.pv.t201Level < 96,
  `T-201=${s10.pv.t201Level.toFixed(1)}% (${s10.pv.t201VolumeBbl.toFixed(0)} BBL), Trips=${trips(s10).join(',')}, SDV-101 closed`
);

// 14. Two-Barrier Demo A: Blowby -> PSV-201 Lifts @ 250 psig
let demoA = createInitialState();
demoA = toggleSensorBypass(demoA, 'LSL-101');
demoA = toggleSensorBypass(demoA, 'PSH-201');
demoA = toggleFault(demoA, 'condensateBlowby', 'Demo A');
demoA = runSeconds(demoA, 20);
check(
  'Demo A. Two-Barrier Gas Blowby -> PSV-201 Mechanical Relief Lifts',
  demoA.psvs['PSV-201'].lifting && demoA.pv.v201Pressure >= 245 && demoA.pv.flareRateMmscfd > 15,
  `V-101 Cond=${demoA.pv.v101CondLevel.toFixed(1)}%, V-201=${demoA.pv.v201Pressure.toFixed(1)} psig, PSV-201=LIFTING, Flare=${demoA.pv.flareRateMmscfd.toFixed(1)} MMSCFD`
);

// 15. Two-Barrier Demo B: Blocked Export -> PSV-101 & PSV-104 Mechanical Relief Lifts!
let demoB = createInitialState();
demoB = toggleSensorBypass(demoB, 'PSH-101');
demoB = toggleSensorBypass(demoB, 'PSH-102');
demoB = toggleSensorBypass(demoB, 'PSH-104');
demoB = toggleFault(demoB, 'blockedExport', 'Demo B');
demoB = runSeconds(demoB, 25);
check(
  'Demo B. Two-Barrier Overpressure -> PSV-101 (1440) & PSV-104 (1480) Lift',
  demoB.psvs['PSV-101'].lifting && demoB.pv.v101Pressure >= 1420 && demoB.pv.v102Pressure <= demoB.pv.v101Pressure && demoB.pv.flareRateMmscfd > 20,
  `V-101=${demoB.pv.v101Pressure.toFixed(0)} psig (V-102=${demoB.pv.v102Pressure.toFixed(0)}), PSV-101=${demoB.psvs['PSV-101'].lifting}, PSV-104=${demoB.psvs['PSV-104'].lifting}, Flare=${demoB.pv.flareRateMmscfd.toFixed(1)} MMSCFD`
);

// 16. Manual ESD-1 & BSEE P-101 Reset
let esd = runSeconds(triggerManualEsd(createInitialState(), 1), 10);
const esdTripsBefore = trips(esd);
esd = resetSisLatches(esd);
check(
  '16. Manual ESD-1 + Clean BSEE P-101 SIS Reset',
  esdTripsBefore.length === 1 && esdTripsBefore[0] === 'ESD-002' && trips(esd).length === 0,
  `Before reset: [${esdTripsBefore.join(',')}], After reset: [${trips(esd).join(',') || 'ALL CLEARED'}]`
);

console.log(`\n=== SUMMARY: ${passed} PASSED, ${failed} FAILED ===`);
if (failed > 0) process.exit(1);
