import { CAUSE_EFFECT_MATRIX } from './causeEffect';
import {
  AlarmEntry,
  AlarmPriority,
  CauseId,
  ControllerTag,
  EffectId,
  FaultId,
  PidController,
  PsvState,
  PsvTag,
  RotatingState,
  RotatingTag,
  SensorTag,
  SimState,
  SisSensor,
  SoeEvent,
  ValveState,
  ValveTag,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function formatWallTime(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

let eventCounter = 1;
function nextId(prefix: string): string {
  eventCounter += 1;
  return `${prefix}-${eventCounter}`;
}

export function createInitialState(): SimState {
  const valves: Record<ValveTag, ValveState> = {
    'SSV-001': { tag: 'SSV-001', label: 'Well A Surface Safety Valve', area: 'Area 000', type: 'SSV', failSafe: 'FC', pos: 100, cmd: 'OPEN', strokeSec: 4, sisForced: false, blockingCauses: [] },
    'SSV-002': { tag: 'SSV-002', label: 'Well B Surface Safety Valve', area: 'Area 000', type: 'SSV', failSafe: 'FC', pos: 100, cmd: 'OPEN', strokeSec: 4, sisForced: false, blockingCauses: [] },
    'SDV-010': { tag: 'SDV-010', label: 'Train A Inlet Shutdown Valve', area: 'Area 000', type: 'SDV', failSafe: 'FC', pos: 100, cmd: 'OPEN', strokeSec: 5, sisForced: false, blockingCauses: [] },
    'SDV-101': { tag: 'SDV-101', label: 'V-101 Condensate Outlet SDV', area: 'Area 100', type: 'SDV', failSafe: 'FC', pos: 100, cmd: 'OPEN', strokeSec: 3, sisForced: false, blockingCauses: [] },
    'SDV-102': { tag: 'SDV-102', label: 'V-101 Water Outlet SDV', area: 'Area 100', type: 'SDV', failSafe: 'FC', pos: 100, cmd: 'OPEN', strokeSec: 3, sisForced: false, blockingCauses: [] },
    'SDV-104': { tag: 'SDV-104', label: 'K-101 Suction Shutdown Valve', area: 'Area 100', type: 'SDV', failSafe: 'FC', pos: 100, cmd: 'OPEN', strokeSec: 4, sisForced: false, blockingCauses: [] },
    'BSDV-105': { tag: 'BSDV-105', label: 'Sales Gas Export Boarding SDV', area: 'Area 100', type: 'BSDV', failSafe: 'FC', pos: 100, cmd: 'OPEN', strokeSec: 5, sisForced: false, blockingCauses: [] },
    'SDV-201': { tag: 'SDV-201', label: 'T-201 LACT Condensate Sales SDV', area: 'Area 200', type: 'SDV', failSafe: 'FC', pos: 100, cmd: 'OPEN', strokeSec: 4, sisForced: false, blockingCauses: [] },
    'SDV-301': { tag: 'SDV-301', label: 'Produced Water Disposal SDV', area: 'Area 300', type: 'SDV', failSafe: 'FC', pos: 100, cmd: 'OPEN', strokeSec: 4, sisForced: false, blockingCauses: [] },
    'BDV-101': { tag: 'BDV-101', label: 'V-101 Blowdown to Flare', area: 'Area 400', type: 'BDV', failSafe: 'FO', pos: 0, cmd: 'CLOSED', strokeSec: 3, sisForced: false, blockingCauses: [] },
    'BDV-104': { tag: 'BDV-104', label: 'K-101 Loop Blowdown to Flare', area: 'Area 400', type: 'BDV', failSafe: 'FO', pos: 0, cmd: 'CLOSED', strokeSec: 2.5, sisForced: false, blockingCauses: [] },
  };

  // P-201 starts in STANDBY while T-201 fills slowly from 40% toward 65% auto-sales start (or operator starts sales manually!)
  const rotating: Record<RotatingTag, RotatingState> = {
    'K-101': { tag: 'K-101', label: 'Sales Gas Export Compressor', area: 'Area 100', hp: 1800, running: true, cmdStart: true, speedPct: 100, sisTripped: false, blockingCauses: [] },
    'P-201': { tag: 'P-201', label: 'T-201 Condensate LACT Sales Pump', area: 'Area 200', hp: 75, running: false, cmdStart: false, speedPct: 0, sisTripped: false, blockingCauses: [] },
    'P-301': { tag: 'P-301', label: 'Produced Water Disposal Pump', area: 'Area 300', hp: 120, running: true, cmdStart: true, speedPct: 100, sisTripped: false, blockingCauses: [] },
  };

  const controllers: Record<ControllerTag, PidController> = {
    'FCV-001': { tag: 'FCV-001', valveTag: 'FCV-001', label: 'Well A Production Choke', area: 'Area 000', unit: '%', pv: 65, sp: 65, op: 65, mode: 'MAN', min: 0, max: 100, normalMin: 35, normalMax: 85, kp: 1, ki: 0, integral: 65, directActing: false, failSafe: 'FC', stuckAt: null },
    'FCV-002': { tag: 'FCV-002', valveTag: 'FCV-002', label: 'Well B Production Choke', area: 'Area 000', unit: '%', pv: 60, sp: 60, op: 60, mode: 'MAN', min: 0, max: 100, normalMin: 35, normalMax: 85, kp: 1, ki: 0, integral: 60, directActing: false, failSafe: 'FC', stuckAt: null },
    'PIC-101': { tag: 'PIC-101', valveTag: 'PV-101', label: 'V-101 HP Gas Pressure', area: 'Area 100', unit: 'psig', pv: 950, sp: 950, op: 62, mode: 'AUTO', min: 0, max: 1600, normalMin: 890, normalMax: 1010, alarmLow: 860, alarmHigh: 1040, kp: 0.45, ki: 0.08, integral: 62, directActing: true, failSafe: 'FO', stuckAt: null },
    'LIC-101': { tag: 'LIC-101', valveTag: 'LV-101', label: 'V-101 Condensate Level', area: 'Area 100', unit: '%', pv: 50, sp: 50, op: 52, mode: 'AUTO', min: 0, max: 100, normalMin: 35, normalMax: 65, alarmLow: 25, alarmHigh: 75, kp: 2.2, ki: 0.35, integral: 52, directActing: true, failSafe: 'FC', stuckAt: null },
    'LIC-102': { tag: 'LIC-102', valveTag: 'LV-102', label: 'V-101 Water Interface Level', area: 'Area 100', unit: '%', pv: 45, sp: 45, op: 48, mode: 'AUTO', min: 0, max: 100, normalMin: 32, normalMax: 62, alarmLow: 25, alarmHigh: 75, kp: 2.2, ki: 0.35, integral: 48, directActing: true, failSafe: 'FC', stuckAt: null },
    'LIC-103': { tag: 'LIC-103', valveTag: 'LV-103', label: 'V-102 Scrubber Drain Level', area: 'Area 100', unit: '%', pv: 20, sp: 20, op: 22, mode: 'AUTO', min: 0, max: 100, normalMin: 10, normalMax: 40, alarmHigh: 55, kp: 2.2, ki: 0.25, integral: 22, directActing: true, failSafe: 'FC', stuckAt: null },
    'FIC-104': { tag: 'FIC-104', valveTag: 'FV-104', label: 'K-101 Anti-Surge Recycle', area: 'Area 100', unit: 'MMSCFD', pv: 45.0, sp: 32.0, op: 8, mode: 'AUTO', min: 0, max: 70, normalMin: 30, normalMax: 55, alarmLow: 24, kp: 2.5, ki: 0.3, integral: 8, directActing: false, failSafe: 'FO', stuckAt: null },
    'PIC-201': { tag: 'PIC-201', valveTag: 'PV-201', label: 'V-201 Condensate Flash P', area: 'Area 200', unit: 'psig', pv: 120, sp: 120, op: 45, mode: 'AUTO', min: 0, max: 300, normalMin: 100, normalMax: 140, alarmLow: 85, alarmHigh: 155, kp: 1.4, ki: 0.25, integral: 45, directActing: true, failSafe: 'FO', stuckAt: null },
    'LIC-201': { tag: 'LIC-201', valveTag: 'LV-201', label: 'V-201 Level to T-201 Tank', area: 'Area 200', unit: '%', pv: 50, sp: 50, op: 54, mode: 'AUTO', min: 0, max: 100, normalMin: 35, normalMax: 65, alarmLow: 25, alarmHigh: 75, kp: 2.0, ki: 0.30, integral: 54, directActing: true, failSafe: 'FC', stuckAt: null },
    'TIC-201': { tag: 'TIC-201', valveTag: 'TV-201', label: 'V-201 Stabilizer Temp', area: 'Area 200', unit: '°F', pv: 145, sp: 145, op: 50, mode: 'AUTO', min: 50, max: 250, normalMin: 130, normalMax: 165, alarmLow: 115, alarmHigh: 185, kp: 1.2, ki: 0.12, integral: 50, directActing: false, failSafe: 'FC', stuckAt: null },
    'FCV-201': { tag: 'FCV-201', valveTag: 'FCV-201', label: 'T-201 LACT Sales Rate Valve', area: 'Area 200', unit: '%', pv: 80, sp: 80, op: 80, mode: 'MAN', min: 0, max: 100, normalMin: 40, normalMax: 90, kp: 1, ki: 0, integral: 80, directActing: false, failSafe: 'FC', stuckAt: null },
    'PIC-301': { tag: 'PIC-301', valveTag: 'PV-301', label: 'V-301 Water Degasser P', area: 'Area 300', unit: 'psig', pv: 25, sp: 25, op: 42, mode: 'AUTO', min: 0, max: 100, normalMin: 18, normalMax: 33, alarmLow: 10, alarmHigh: 40, kp: 2.2, ki: 0.3, integral: 42, directActing: true, failSafe: 'FO', stuckAt: null },
    'LIC-301': { tag: 'LIC-301', valveTag: 'LV-301', label: 'V-301 Water Skim Level', area: 'Area 300', unit: '%', pv: 55, sp: 55, op: 50, mode: 'AUTO', min: 0, max: 100, normalMin: 35, normalMax: 68, alarmLow: 25, alarmHigh: 75, kp: 1.9, ki: 0.24, integral: 50, directActing: true, failSafe: 'FC', stuckAt: null },
  };

  const sensors: Record<SensorTag, SisSensor> = {
    'PSH-001': { tag: 'PSH-001', label: 'Well A Flowline High P', area: 'Area 000', component: 'W-01', unit: 'psig', value: 1150, tripLimit: 1350, direction: 'HIGH', alarmLimit: 1280, inTripZone: false, latched: false, bypassed: false, causeId: 'WELL-A-P' },
    'PSL-001': { tag: 'PSL-001', label: 'Well A Flowline Low P', area: 'Area 000', component: 'W-01', unit: 'psig', value: 1150, tripLimit: 950, direction: 'LOW', alarmLimit: 1000, inTripZone: false, latched: false, bypassed: false, causeId: 'WELL-A-P' },
    'PSH-002': { tag: 'PSH-002', label: 'Well B Flowline High P', area: 'Area 000', component: 'W-02', unit: 'psig', value: 1120, tripLimit: 1350, direction: 'HIGH', alarmLimit: 1280, inTripZone: false, latched: false, bypassed: false, causeId: 'WELL-B-P' },
    'PSL-002': { tag: 'PSL-002', label: 'Well B Flowline Low P', area: 'Area 000', component: 'W-02', unit: 'psig', value: 1120, tripLimit: 950, direction: 'LOW', alarmLimit: 1000, inTripZone: false, latched: false, bypassed: false, causeId: 'WELL-B-P' },

    'PSH-101': { tag: 'PSH-101', label: 'V-101 High-High Pressure', area: 'Area 100', component: 'V-101', unit: 'psig', value: 950, tripLimit: 1100, direction: 'HIGH', alarmLimit: 1040, inTripZone: false, latched: false, bypassed: false, causeId: 'PSH-101' },
    'PSL-101': { tag: 'PSL-101', label: 'V-101 Low-Low Pressure', area: 'Area 100', component: 'V-101', unit: 'psig', value: 950, tripLimit: 800, direction: 'LOW', alarmLimit: 860, inTripZone: false, latched: false, bypassed: false, causeId: 'PSL-101' },
    'LSH-101': { tag: 'LSH-101', label: 'V-101 High-High Cond Level', area: 'Area 100', component: 'V-101', unit: '%', value: 50, tripLimit: 85, direction: 'HIGH', alarmLimit: 75, inTripZone: false, latched: false, bypassed: false, causeId: 'V101-LSH' },
    'LSL-101': { tag: 'LSL-101', label: 'V-101 Low-Low Cond (Blowby)', area: 'Area 100', component: 'V-101', unit: '%', value: 50, tripLimit: 15, direction: 'LOW', alarmLimit: 25, inTripZone: false, latched: false, bypassed: false, causeId: 'LSL-101' },
    'LSH-102': { tag: 'LSH-102', label: 'V-101 High-High Water Level', area: 'Area 100', component: 'V-101', unit: '%', value: 45, tripLimit: 85, direction: 'HIGH', alarmLimit: 75, inTripZone: false, latched: false, bypassed: false, causeId: 'V101-LSH' },
    'LSL-102': { tag: 'LSL-102', label: 'V-101 Low-Low Water (Blowby)', area: 'Area 100', component: 'V-101', unit: '%', value: 45, tripLimit: 15, direction: 'LOW', alarmLimit: 25, inTripZone: false, latched: false, bypassed: false, causeId: 'LSL-102' },
    'TSL-101': { tag: 'TSL-101', label: 'V-101 Low-Low Temp (Hydrate)', area: 'Area 100', component: 'V-101', unit: '°F', value: 110, tripLimit: 40, direction: 'LOW', alarmLimit: 55, inTripZone: false, latched: false, bypassed: false, causeId: 'TSL-101' },

    'LSH-103': { tag: 'LSH-103', label: 'V-102 Scrubber High-High Lvl', area: 'Area 100', component: 'V-102', unit: '%', value: 20, tripLimit: 75, direction: 'HIGH', alarmLimit: 55, inTripZone: false, latched: false, bypassed: false, causeId: 'LSH-103' },
    'PSH-102': { tag: 'PSH-102', label: 'V-102 Scrubber High-High P', area: 'Area 100', component: 'V-102', unit: 'psig', value: 935, tripLimit: 1100, direction: 'HIGH', alarmLimit: 1030, inTripZone: false, latched: false, bypassed: false, causeId: 'PSH-102' },

    'PSH-104': { tag: 'PSH-104', label: 'K-101 Discharge High-High P', area: 'Area 100', component: 'K-101', unit: 'psig', value: 1180, tripLimit: 1350, direction: 'HIGH', alarmLimit: 1290, inTripZone: false, latched: false, bypassed: false, causeId: 'K101-P' },
    'PSL-104': { tag: 'PSL-104', label: 'K-101 Suction Low-Low P', area: 'Area 100', component: 'K-101', unit: 'psig', value: 935, tripLimit: 850, direction: 'LOW', alarmLimit: 880, inTripZone: false, latched: false, bypassed: false, causeId: 'K101-P' },
    'TSH-104': { tag: 'TSH-104', label: 'K-101 Discharge High-High T', area: 'Area 100', component: 'K-101', unit: '°F', value: 225, tripLimit: 285, direction: 'HIGH', alarmLimit: 265, inTripZone: false, latched: false, bypassed: false, causeId: 'K101-MECH' },
    'VSH-104': { tag: 'VSH-104', label: 'K-101 Bearing High Vibration', area: 'Area 100', component: 'K-101', unit: 'in/s', value: 0.12, tripLimit: 0.45, direction: 'HIGH', alarmLimit: 0.30, inTripZone: false, latched: false, bypassed: false, causeId: 'K101-MECH' },
    'PSL-105': { tag: 'PSL-105', label: 'K-101 Low Lube Oil Pressure', area: 'Area 100', component: 'K-101', unit: 'psig', value: 55, tripLimit: 25, direction: 'LOW', alarmLimit: 35, inTripZone: false, latched: false, bypassed: false, causeId: 'K101-MECH' },

    'PSH-201': { tag: 'PSH-201', label: 'V-201 High-High Pressure', area: 'Area 200', component: 'V-201', unit: 'psig', value: 120, tripLimit: 180, direction: 'HIGH', alarmLimit: 155, inTripZone: false, latched: false, bypassed: false, causeId: 'V201-HIGH' },
    'PSL-201': { tag: 'PSL-201', label: 'V-201 Low-Low Pressure', area: 'Area 200', component: 'V-201', unit: 'psig', value: 120, tripLimit: 60, direction: 'LOW', alarmLimit: 85, inTripZone: false, latched: false, bypassed: false, causeId: 'LSL-201' },
    'LSH-201': { tag: 'LSH-201', label: 'V-201 High-High Level', area: 'Area 200', component: 'V-201', unit: '%', value: 50, tripLimit: 85, direction: 'HIGH', alarmLimit: 75, inTripZone: false, latched: false, bypassed: false, causeId: 'V201-HIGH' },
    'LSL-201': { tag: 'LSL-201', label: 'V-201 Low-Low Level', area: 'Area 200', component: 'V-201', unit: '%', value: 50, tripLimit: 15, direction: 'LOW', alarmLimit: 25, inTripZone: false, latched: false, bypassed: false, causeId: 'LSL-201' },
    'TSH-201': { tag: 'TSH-201', label: 'V-201 High-High Temp', area: 'Area 200', component: 'V-201', unit: '°F', value: 145, tripLimit: 210, direction: 'HIGH', alarmLimit: 185, inTripZone: false, latched: false, bypassed: false, causeId: 'V201-HIGH' },

    'LSH-202': { tag: 'LSH-202', label: 'T-201 Tank High-High Level', area: 'Area 200', component: 'T-201', unit: '%', value: 40, tripLimit: 88, direction: 'HIGH', alarmLimit: 78, inTripZone: false, latched: false, bypassed: false, causeId: 'T201-HIGH' },
    'LSL-202': { tag: 'LSL-202', label: 'T-201 Tank Low-Low Level', area: 'Area 200', component: 'T-201', unit: '%', value: 40, tripLimit: 12, direction: 'LOW', alarmLimit: 20, inTripZone: false, latched: false, bypassed: false, causeId: 'T201-LOW' },

    'PSH-202': { tag: 'PSH-202', label: 'P-201 Sales Pump High-High P', area: 'Area 200', component: 'P-201', unit: 'psig', value: 12, tripLimit: 360, direction: 'HIGH', alarmLimit: 330, inTripZone: false, latched: false, bypassed: false, causeId: 'P201-P' },
    'PSL-202': { tag: 'PSL-202', label: 'P-201 Sales Pump Low-Low P', area: 'Area 200', component: 'P-201', unit: 'psig', value: 12, tripLimit: 150, direction: 'LOW', alarmLimit: 200, inTripZone: false, latched: false, bypassed: false, causeId: 'P201-P' },

    'PSH-301': { tag: 'PSH-301', label: 'V-301 High-High Pressure', area: 'Area 300', component: 'V-301', unit: 'psig', value: 25, tripLimit: 50, direction: 'HIGH', alarmLimit: 40, inTripZone: false, latched: false, bypassed: false, causeId: 'V301-HIGH' },
    'LSH-301': { tag: 'LSH-301', label: 'V-301 High-High Level', area: 'Area 300', component: 'V-301', unit: '%', value: 55, tripLimit: 85, direction: 'HIGH', alarmLimit: 75, inTripZone: false, latched: false, bypassed: false, causeId: 'V301-HIGH' },
    'LSL-301': { tag: 'LSL-301', label: 'V-301 Low-Low Level', area: 'Area 300', component: 'V-301', unit: '%', value: 55, tripLimit: 15, direction: 'LOW', alarmLimit: 25, inTripZone: false, latched: false, bypassed: false, causeId: 'V301-OUT' },
    'ASH-301': { tag: 'ASH-301', label: 'V-301 High Oil-in-Water (EPA)', area: 'Area 300', component: 'V-301', unit: 'mg/L', value: 12, tripLimit: 42, direction: 'HIGH', alarmLimit: 29, inTripZone: false, latched: false, bypassed: false, causeId: 'V301-OUT' },
    'PSH-302': { tag: 'PSH-302', label: 'P-301 Discharge High-High P', area: 'Area 300', component: 'P-301', unit: 'psig', value: 350, tripLimit: 450, direction: 'HIGH', alarmLimit: 410, inTripZone: false, latched: false, bypassed: false, causeId: 'P301-P' },
    'PSL-302': { tag: 'PSL-302', label: 'P-301 Discharge Low-Low P', area: 'Area 300', component: 'P-301', unit: 'psig', value: 350, tripLimit: 180, direction: 'LOW', alarmLimit: 240, inTripZone: false, latched: false, bypassed: false, causeId: 'P301-P' },

    'LSH-401': { tag: 'LSH-401', label: 'V-401 Flare KO High-High Lvl', area: 'Area 400', component: 'V-401', unit: '%', value: 15, tripLimit: 75, direction: 'HIGH', alarmLimit: 55, inTripZone: false, latched: false, bypassed: false, causeId: 'LSH-401' },
    'ASH-401': { tag: 'ASH-401', label: 'Gas Detector Zone A (LEL)', area: 'Area 400', component: 'F&G', unit: '% LEL', value: 0, tripLimit: 50, direction: 'HIGH', alarmLimit: 20, inTripZone: false, latched: false, bypassed: false, causeId: 'ASH-LEL-2OO2' },
    'ASH-402': { tag: 'ASH-402', label: 'Gas Detector Zone B (LEL)', area: 'Area 400', component: 'F&G', unit: '% LEL', value: 0, tripLimit: 50, direction: 'HIGH', alarmLimit: 20, inTripZone: false, latched: false, bypassed: false, causeId: 'ASH-LEL-2OO2' },
    'ASH-403': { tag: 'ASH-403', label: 'Toxic H2S Detector', area: 'Area 400', component: 'F&G', unit: 'ppm', value: 0, tripLimit: 25, direction: 'HIGH', alarmLimit: 10, inTripZone: false, latched: false, bypassed: false, causeId: 'ASH-403' },
    'TSE-401': { tag: 'TSE-401', label: 'Fusible Plug Fire Loop', area: 'Area 400', component: 'ESS', unit: 'psig', value: 60, tripLimit: 15, direction: 'LOW', alarmLimit: 40, inTripZone: false, latched: false, bypassed: false, causeId: 'TSE-401' },
  };

  const psvs: Record<PsvTag, PsvState> = {
    'PSV-101': { tag: 'PSV-101', vessel: 'V-101', setPressure: 1440, lifting: false, reliefRate: 0 },
    'PSV-102': { tag: 'PSV-102', vessel: 'V-102', setPressure: 1440, lifting: false, reliefRate: 0 },
    'PSV-104': { tag: 'PSV-104', vessel: 'K-101', setPressure: 1480, lifting: false, reliefRate: 0 },
    'PSV-201': { tag: 'PSV-201', vessel: 'V-201', setPressure: 250, lifting: false, reliefRate: 0 },
    'PSV-202': { tag: 'PSV-202', vessel: 'P-201', setPressure: 400, lifting: false, reliefRate: 0 },
    'PSV-301': { tag: 'PSV-301', vessel: 'V-301', setPressure: 75, lifting: false, reliefRate: 0 },
    'PSV-302': { tag: 'PSV-302', vessel: 'P-301', setPressure: 500, lifting: false, reliefRate: 0 },
  };

  const activeCauses = {} as Record<CauseId, boolean>;
  const latchedCauses = {} as Record<CauseId, boolean>;
  for (const row of CAUSE_EFFECT_MATRIX) {
    activeCauses[row.causeId] = false;
    latchedCauses[row.causeId] = false;
  }

  const faults: Record<FaultId, boolean> = {
    blockedExport: false,
    condensateBlowby: false,
    inletSlug: false,
    coolerFail: false,
    highOiw: false,
    gasLeakSingle: false,
    gasLeakConfirmed: false,
    fireTse: false,
    lubeOilFail: false,
    hydrateCooling: false,
    tankOverflowTest: false,
  };

  const pv = {
    wellAPressure: 1150,
    wellBPressure: 1120,
    headerPressure: 965,
    headerTemp: 110,
    v101Pressure: 950,
    v101CondLevel: 50,
    v101WaterLevel: 45,
    v101Temp: 110,
    v102Pressure: 935,
    v102Level: 20,
    k101SuctionP: 935,
    k101DischP: 1180,
    k101DischTemp: 225,
    k101AfterCoolTemp: 115,
    k101Vibration: 0.12,
    k101LubeOilP: 55,
    gasExportMmscfd: 45.0,
    v201Pressure: 120,
    v201Level: 50,
    v201Temp: 145,
    v201ToTankBpd: 2400,
    t201Level: 40.0,
    t201VolumeBbl: 2000,
    t201CapacityBbl: 5000,
    t201PressurePsig: 0.4,
    t201AutoSales: true,
    p201DischP: 12,
    condExportBpd: 0,
    condSoldTotalBbl: 12450,
    condGasBlowbyRate: 0,
    v301Pressure: 25,
    v301Level: 55,
    v301OiwPpm: 12,
    p301DischP: 350,
    waterExportBwpd: 1800,
    waterGasBlowbyRate: 0,
    v401Pressure: 3.0,
    v401Level: 15,
    flareRateMmscfd: 0.8,
    flarePilotOk: true,
    lel1Pct: 0,
    lel2Pct: 0,
    h2sPpm: 0,
    tseLoopPsig: 60,
    delugeActive: false,
  };

  const trends = Array.from({ length: 20 }, (_, i) => ({
    t: -20 + i,
    v101P: 950 + Math.sin(i * 0.4) * 1.2,
    v101Cond: 50 + Math.cos(i * 0.3) * 0.4,
    v101Water: 45 + Math.sin(i * 0.35) * 0.3,
    v201P: 120 + Math.sin(i * 0.5) * 0.5,
    t201Lvl: 39.2 + i * 0.04,
    v301P: 25 + Math.cos(i * 0.4) * 0.2,
    k101DischP: 1180 + Math.sin(i * 0.4) * 2.0,
    k101Temp: 225 + Math.cos(i * 0.3) * 0.8,
    gasExport: 45.0 + Math.sin(i * 0.3) * 0.2,
    flareRate: 0.8,
    oiw: 12.0 + Math.sin(i * 0.2) * 0.3,
  }));

  return {
    simTime: 0,
    paused: false,
    speed: 1,
    esd1Active: false,
    esd2Active: false,
    esd1Latched: false,
    esd2Latched: false,
    activeCauses,
    latchedCauses,
    valves,
    rotating,
    controllers,
    sensors,
    psvs,
    faults,
    pv,
    alarms: [],
    soe: [
      {
        id: nextId('soe'),
        simTime: 0,
        wallTime: formatWallTime(),
        category: 'OP',
        tag: 'SYSTEM',
        message: 'Gulf Coast Train A initialized — T-201 Condensate Tank filling slowly (Auto-Sales @ 65%)',
        severity: 'info',
      },
    ],
    trends,
  };
}

function updatePid(ctrl: PidController, pv: number, dt: number): PidController {
  const next = { ...ctrl, pv };
  if (next.stuckAt !== null) {
    next.op = next.stuckAt;
    return next;
  }
  if (next.mode === 'MAN') {
    next.integral = next.op;
    return next;
  }
  const error = next.directActing ? pv - next.sp : next.sp - pv;
  next.integral = clamp(next.integral + error * next.ki * dt, 0, 100);
  next.op = clamp(next.integral + error * next.kp, 0, 100);
  return next;
}

function upsertAlarm(
  alarms: AlarmEntry[],
  soe: SoeEvent[],
  simTime: number,
  tag: string,
  message: string,
  priority: AlarmPriority,
  isActive: boolean,
  valueStr: string
): void {
  const idx = alarms.findIndex((a) => a.tag === tag && a.message === message);
  if (isActive) {
    if (idx === -1) {
      const wallTime = formatWallTime();
      alarms.unshift({
        id: nextId('alm'),
        tag,
        message,
        priority,
        active: true,
        acked: false,
        simTime,
        wallTime,
        valueStr,
      });
      soe.unshift({
        id: nextId('soe'),
        simTime,
        wallTime,
        category: priority === 1 ? 'SIS' : 'ALARM',
        tag,
        message: `[P${priority}] ${message} (${valueStr})`,
        severity: priority === 1 ? 'crit' : priority === 2 ? 'high' : priority === 3 ? 'med' : 'info',
      });
    } else {
      const existing = alarms[idx];
      if (!existing.active) {
        alarms[idx] = { ...existing, active: true, acked: false, simTime, wallTime: formatWallTime(), valueStr };
        soe.unshift({
          id: nextId('soe'),
          simTime,
          wallTime: formatWallTime(),
          category: priority === 1 ? 'SIS' : 'ALARM',
          tag,
          message: `[P${priority}] ${message} (${valueStr})`,
          severity: priority === 1 ? 'crit' : priority === 2 ? 'high' : priority === 3 ? 'med' : 'info',
        });
      } else {
        alarms[idx] = { ...existing, valueStr };
      }
    }
  } else if (idx !== -1 && alarms[idx].active) {
    alarms[idx] = { ...alarms[idx], active: false, valueStr };
    if (alarms[idx].acked) {
      alarms.splice(idx, 1);
    }
  }
}

export function stepSimulation(state: SimState, rawDt: number): SimState {
  if (state.paused) return state;

  const dt = Math.min(rawDt, 0.25) * state.speed;
  const simTime = state.simTime + dt;

  const valves = { ...state.valves };
  const rotating = { ...state.rotating };
  const controllers = { ...state.controllers };
  const sensors = { ...state.sensors };
  const psvs = { ...state.psvs };
  const pv = { ...state.pv };
  const alarms = [...state.alarms];
  const soe = [...state.soe];
  const activeCauses = { ...state.activeCauses };
  const latchedCauses = { ...state.latchedCauses };

  const noise = (amp: number) => (Math.sin(simTime * 3.7 + amp * 13) + Math.cos(simTime * 2.1)) * 0.5 * amp;

  // Apply fault overrides on controllers
  controllers['LIC-101'] = {
    ...controllers['LIC-101'],
    stuckAt: state.faults.condensateBlowby ? 100 : null,
  };

  // --- 1. PROCESS PHYSICS (Mass & Pressure Balances) ---
  const ssv1 = valves['SSV-001'].pos / 100;
  const ssv2 = valves['SSV-002'].pos / 100;
  const sdv010 = valves['SDV-010'].pos / 100;
  const sdv101 = valves['SDV-101'].pos / 100;
  const sdv102 = valves['SDV-102'].pos / 100;
  const sdv104 = valves['SDV-104'].pos / 100;
  const bsdv105 = valves['BSDV-105'].pos / 100;
  const sdv201 = valves['SDV-201'].pos / 100;
  const sdv301 = valves['SDV-301'].pos / 100;
  const bdv101 = valves['BDV-101'].pos / 100;
  const bdv104 = valves['BDV-104'].pos / 100;

  const chokeA = controllers['FCV-001'].op / 100;
  const chokeB = controllers['FCV-002'].op / 100;

  // Wellhead & Header Pressures
  const wellAFlowFactor = ssv1 * chokeA;
  const wellBFlowFactor = ssv2 * chokeB;
  const targetWellAP = ssv1 < 0.05 ? 1160 : 1220 - wellAFlowFactor * 105 + (1 - sdv010) * 165;
  const targetWellBP = ssv2 < 0.05 ? 1130 : 1190 - wellBFlowFactor * 110 + (1 - sdv010) * 165;
  pv.wellAPressure += (targetWellAP - pv.wellAPressure) * dt * 0.45 + noise(0.8);
  pv.wellBPressure += (targetWellBP - pv.wellBPressure) * dt * 0.45 + noise(0.8);

  const totalWellFeed = (wellAFlowFactor * 40 + wellBFlowFactor * 35) * sdv010; // ~47 MMSCFD @ 0.65 / 0.60
  const slugMult = state.faults.inletSlug ? 3.4 : 1.0;

  const targetHeaderP = sdv010 > 0.1 ? pv.v101Pressure + 15 * (totalWellFeed / 47) : Math.max(pv.headerPressure - 5 * dt, 980);
  pv.headerPressure += (targetHeaderP - pv.headerPressure) * dt * 0.8;

  // --- AREA 100: V-101 HP 3-PHASE SEPARATOR ---
  const pv101Open = controllers['PIC-101'].op / 100;
  const lv101Open = controllers['LIC-101'].op / 100;
  const lv102Open = controllers['LIC-102'].op / 100;

  const gasInDrive = clamp((2150 - pv.v101Pressure) / 1200, 0, 1.5);
  const v101GasIn = totalWellFeed * gasInDrive;

  const exportBlockedFactor = state.faults.blockedExport ? 0.03 : 1.0;
  const k101Factor = rotating['K-101'].running ? rotating['K-101'].speedPct / 100 : 0.12;
  const downstreamGasAccept = sdv104 * (0.25 + 0.75 * k101Factor) * (bsdv105 * exportBlockedFactor + bdv104 * 0.9);
  const v101GasOut = pv101Open * (pv.v101Pressure / 950) * 76 * clamp(downstreamGasAccept + 0.04, 0.02, 1.4);

  const bdv101Relief = bdv101 * (pv.v101Pressure / 950) * 95;
  const psv101Lifting = psvs['PSV-101'].lifting
    ? pv.v101Pressure >= psvs['PSV-101'].setPressure - 18
    : pv.v101Pressure >= psvs['PSV-101'].setPressure - 4;
  const psv101Relief = psv101Lifting ? Math.max(8, (pv.v101Pressure - 1418) * 3.8) : 0;
  psvs['PSV-101'] = { ...psvs['PSV-101'], lifting: psv101Lifting, reliefRate: psv101Relief };

  // Condensate & Water balances in V-101
  const condInV101 = (totalWellFeed / 47) * 1.0 * slugMult;
  const waterInV101 = (totalWellFeed / 47) * 1.0 * slugMult;

  const condDpDrive = clamp(Math.sqrt(Math.max(0, pv.v101Pressure - pv.v201Pressure) / 830), 0, 1.4);
  const waterDpDrive = clamp(Math.sqrt(Math.max(0, pv.v101Pressure - pv.v301Pressure) / 925), 0, 1.4);

  const condOutV101 = sdv101 * lv101Open * (1 / 0.52) * condDpDrive;
  const waterOutV101 = sdv102 * lv102Open * (1 / 0.48) * waterDpDrive;

  // Gas blowby through liquid legs if level drops below 4% while outlet valve is open
  const condBlowby = pv.v101CondLevel < 4 && sdv101 > 0.1 && lv101Open > 0.1
    ? sdv101 * lv101Open * (pv.v101Pressure / 950) * 32
    : 0;
  const waterBlowby = pv.v101WaterLevel < 4 && sdv102 > 0.1 && lv102Open > 0.1
    ? sdv102 * lv102Open * (pv.v101Pressure / 950) * 24
    : 0;
  pv.condGasBlowbyRate = condBlowby;
  pv.waterGasBlowbyRate = waterBlowby;

  pv.v101CondLevel = clamp(pv.v101CondLevel + (condInV101 - (pv.v101CondLevel > 0.5 ? condOutV101 : 0)) * 3.8 * dt, 0, 100);
  pv.v101WaterLevel = clamp(pv.v101WaterLevel + (waterInV101 - (pv.v101WaterLevel > 0.5 ? waterOutV101 : 0)) * 3.2 * dt, 0, 100);

  const v101NetGas = v101GasIn - v101GasOut - bdv101Relief - psv101Relief - condBlowby - waterBlowby;
  pv.v101Pressure = clamp(pv.v101Pressure + v101NetGas * 1.95 * dt + noise(0.5), 15, 1520);

  const targetV101Temp = state.faults.hydrateCooling ? 32 : bdv101 > 0.2 ? 68 : 110;
  pv.v101Temp += (targetV101Temp - pv.v101Temp) * dt * 0.22 + noise(0.15);

  // --- V-102 GAS SUCTION SCRUBBER (physically always <= V-101 pressure minus line ΔP!) ---
  const v102DeltaP = clamp(15 * (v101GasOut / 46), 4, 25);
  const targetV102P = Math.max(15, pv.v101Pressure - v102DeltaP);
  pv.v102Pressure = clamp(pv.v102Pressure + (targetV102P - pv.v102Pressure) * dt * 1.1, 15, pv.v101Pressure);
  const psv102Lifting = pv.v102Pressure >= psvs['PSV-102'].setPressure - 5;
  const psv102Relief = psv102Lifting ? Math.max(0, (pv.v102Pressure - 1425) * 3.5) : 0;
  psvs['PSV-102'] = { ...psvs['PSV-102'], lifting: psv102Lifting, reliefRate: psv102Relief };

  const carryoverToV102 = pv.v101CondLevel > 88 ? (pv.v101CondLevel - 88) * 1.1 : 0.22;
  const v102Drain = (controllers['LIC-103'].op / 100) * 1.0;
  pv.v102Level = clamp(pv.v102Level + (carryoverToV102 - v102Drain) * 2.2 * dt, 0, 100);

  // --- K-101 SALES GAS COMPRESSOR & E-101 AFTERCOOLER ---
  pv.k101SuctionP = sdv104 > 0.1
    ? pv.v102Pressure
    : bdv104 > 0.1
      ? Math.max(15, pv.k101SuctionP - 110 * dt)
      : Math.max(15, pv.k101SuctionP - 4 * dt);

  if (rotating['K-101'].running) {
    rotating['K-101'] = { ...rotating['K-101'], speedPct: clamp(rotating['K-101'].speedPct + 25 * dt, 0, 100) };
  } else {
    rotating['K-101'] = { ...rotating['K-101'], speedPct: clamp(rotating['K-101'].speedPct - 35 * dt, 0, 100) };
  }

  const compRatio = 1 + 0.262 * (rotating['K-101'].speedPct / 100);
  let targetDischP = pv.k101SuctionP * compRatio;
  if (state.faults.blockedExport && rotating['K-101'].running && bsdv105 > 0.1) {
    targetDischP = 1525;
  }
  if (bdv104 > 0.1) {
    targetDischP = 25;
  } else if (!rotating['K-101'].running && sdv104 < 0.1) {
    // Locked-in ESD-2 settle pressure (no blowdown)
    targetDischP = Math.min(pv.k101DischP, 950);
  }
  const pRate = bdv104 > 0.1 ? 0.55 : state.faults.blockedExport ? 0.38 : 0.6;
  pv.k101DischP = clamp(pv.k101DischP + (targetDischP - pv.k101DischP) * dt * pRate + noise(1.2), 15, 1540);

  const psv104Lifting = pv.k101DischP >= psvs['PSV-104'].setPressure - 5;
  const psv104Relief = psv104Lifting ? Math.max(0, (pv.k101DischP - 1465) * 4.0) : 0;
  psvs['PSV-104'] = { ...psvs['PSV-104'], lifting: psv104Lifting, reliefRate: psv104Relief };
  if (psv104Lifting) {
    pv.k101DischP = Math.min(pv.k101DischP, 1498);
  }

  const bdv104Relief = bdv104 * (pv.k101DischP / 1180) * 48;

  const targetCompTemp = !rotating['K-101'].running
    ? 95
    : state.faults.coolerFail
      ? 315
      : 225 + Math.max(0, pv.k101DischP - 1180) * 0.12;
  pv.k101DischTemp += (targetCompTemp - pv.k101DischTemp) * dt * (state.faults.coolerFail ? 0.18 : 0.25) + noise(0.4);

  const targetAfterCool = !rotating['K-101'].running ? 90 : state.faults.coolerFail ? 245 : 115;
  pv.k101AfterCoolTemp += (targetAfterCool - pv.k101AfterCoolTemp) * dt * 0.25;

  const targetVib = !rotating['K-101'].running ? 0.01 : pv.v102Level > 78 ? 0.55 : 0.12;
  pv.k101Vibration += (targetVib - pv.k101Vibration) * dt * 0.4 + Math.abs(noise(0.01));

  const targetLubeP = state.faults.lubeOilFail ? 16 : rotating['K-101'].running ? 55 : 42;
  pv.k101LubeOilP += (targetLubeP - pv.k101LubeOilP) * dt * 0.45 + noise(0.3);

  pv.gasExportMmscfd = clamp(
    v101GasOut * sdv104 * bsdv105 * exportBlockedFactor * (rotating['K-101'].running ? 0.98 : 0.35),
    0,
    70
  );

  // --- AREA 200: V-201 FLASH DRUM -> T-201 ATMOSPHERIC CONDENSATE TANK -> P-201 LACT SALES ---
  const pv201Open = controllers['PIC-201'].op / 100;
  // Fail-Close LV-201 if LSL-201 (blowby) OR T201-HIGH (LSH-202 tank overflow!) tripped
  const lv201Effective = latchedCauses['LSL-201'] || latchedCauses['T201-HIGH'] ? 0 : controllers['LIC-201'].op / 100;
  const tv201Open = controllers['TIC-201'].op / 100;

  const v201FlashGasIn = condOutV101 * 0.55 + condBlowby * 1.4;
  const v201GasOut = pv201Open * (pv.v201Pressure / 120) * 1.25;
  const psv201Lifting = pv.v201Pressure >= psvs['PSV-201'].setPressure - 2;
  const psv201Relief = psv201Lifting ? Math.max(0, (pv.v201Pressure - 245) * 2.5) : 0;
  psvs['PSV-201'] = { ...psvs['PSV-201'], lifting: psv201Lifting, reliefRate: psv201Relief };

  pv.v201Pressure = clamp(
    pv.v201Pressure + (v201FlashGasIn - v201GasOut - psv201Relief) * 8.5 * dt + noise(0.3),
    10,
    275
  );

  // Stabilized condensate flows under V-201 pressure (120 psig) through LV-201 into atmospheric T-201 Tank
  const v201DpDrive = clamp(Math.sqrt(Math.max(0, pv.v201Pressure - pv.t201PressurePsig) / 120), 0, 1.4);
  const v201OutToTankNorm = lv201Effective * (1 / 0.54) * v201DpDrive * (pv.v201Level > 1 ? 1 : 0);
  pv.v201Level = clamp(pv.v201Level + (condOutV101 - v201OutToTankNorm) * 2.8 * dt, 0, 100);
  pv.v201Temp = clamp(pv.v201Temp + ((95 + tv201Open * 100) - pv.v201Temp) * dt * 0.25 + noise(0.2), 60, 240);
  pv.v201ToTankBpd = clamp(v201OutToTankNorm * 2400, 0, 5500);

  // Auto-Batch Sales Logic on T-201 Condensate Storage Tank (disabled during tankOverflowTest fault!)
  if (pv.t201AutoSales && !state.faults.tankOverflowTest && !rotating['P-201'].sisTripped && sdv201 > 0.5) {
    if (!rotating['P-201'].cmdStart && pv.t201Level >= 65) {
      rotating['P-201'] = { ...rotating['P-201'], cmdStart: true };
      soe.unshift({
        id: nextId('soe'),
        simTime,
        wallTime: formatWallTime(),
        category: 'OP',
        tag: 'T-201',
        message: 'T-201 reached 65% (3,250 BBL) — Auto-Batch started LACT Sales Pump P-201',
        severity: 'info',
      });
    } else if (rotating['P-201'].cmdStart && pv.t201Level <= 35) {
      rotating['P-201'] = { ...rotating['P-201'], cmdStart: false };
      soe.unshift({
        id: nextId('soe'),
        simTime,
        wallTime: formatWallTime(),
        category: 'OP',
        tag: 'T-201',
        message: 'T-201 drawn down to 35% (1,750 BBL) — Auto-Batch stopped LACT Sales Pump P-201 (Resuming slow fill)',
        severity: 'info',
      });
    }
  }
  if (state.faults.tankOverflowTest && rotating['P-201'].cmdStart) {
    // Fault locks out sales pump so operator watches T-201 fill to LSH-202 @ 88%!
    rotating['P-201'] = { ...rotating['P-201'], cmdStart: false };
  }

  // P-201 Condensate LACT Sales Pump pulling FROM T-201
  rotating['P-201'] = {
    ...rotating['P-201'],
    speedPct: rotating['P-201'].running
      ? clamp(rotating['P-201'].speedPct + 40 * dt, 0, 100)
      : clamp(rotating['P-201'].speedPct - 45 * dt, 0, 100),
  };

  const fcv201Open = controllers['FCV-201'].op / 100;
  const p201RunFactor = rotating['P-201'].running ? rotating['P-201'].speedPct / 100 : 0;
  const salesOutBpd = p201RunFactor * sdv201 * fcv201Open * 4500 * (pv.t201Level > 0.5 ? 1 : 0);
  pv.condExportBpd = clamp(salesOutBpd, 0, 5000);

  // T-201 Atmospheric Tank slow fill/drain dynamics:
  // Scaled so 2,400 BPD normal inflow fills visibly & smoothly (~0.35%/sec normally, ~2.6%/sec during tankOverflowTest)
  const tankSpeedScale = state.faults.tankOverflowTest ? 7.5 : 1.0;
  const netTankBpd = pv.v201ToTankBpd - pv.condExportBpd;
  const pctPerSecPer2400Bpd = 0.35 * tankSpeedScale;
  pv.t201Level = clamp(pv.t201Level + (netTankBpd / 2400) * pctPerSecPer2400Bpd * dt, 0, 100);
  pv.t201VolumeBbl = (pv.t201Level / 100) * pv.t201CapacityBbl;
  pv.t201PressurePsig = clamp(0.35 + (pv.v201ToTankBpd / 2400) * 0.1 + noise(0.02), 0.1, 1.2);
  // Accumulate realistic LACT sales totalizer (BBL sold)
  pv.condSoldTotalBbl += (pv.condExportBpd / 2400) * (pctPerSecPer2400Bpd / 100) * pv.t201CapacityBbl * dt;

  // P-201 discharge pressure (static head ~12 psig when stopped; ~280 psig when pumping; spikes if SDV-201 closed while running)
  const targetP201P = rotating['P-201'].running
    ? sdv201 < 0.1
      ? 375
      : 280 * (0.72 + 0.28 * fcv201Open)
    : 12;
  pv.p201DischP += (targetP201P - pv.p201DischP) * dt * 0.65;
  const psv202Lifting = pv.p201DischP >= psvs['PSV-202'].setPressure - 3;
  psvs['PSV-202'] = { ...psvs['PSV-202'], lifting: psv202Lifting, reliefRate: psv202Lifting ? 2 : 0 };

  // --- AREA 300: V-301 PRODUCED WATER DEGASSER / SKIM & P-301 ---
  const pv301Open = controllers['PIC-301'].op / 100;
  const lv301Open = controllers['LIC-301'].op / 100;

  const v301GasIn = waterOutV101 * 0.2 + waterBlowby * 1.2;
  const v301GasOut = pv301Open * (pv.v301Pressure / 25) * 0.48;
  const psv301Lifting = pv.v301Pressure >= psvs['PSV-301'].setPressure - 1.5;
  const psv301Relief = psv301Lifting ? Math.max(0, (pv.v301Pressure - 72) * 2.2) : 0;
  psvs['PSV-301'] = { ...psvs['PSV-301'], lifting: psv301Lifting, reliefRate: psv301Relief };

  pv.v301Pressure = clamp(
    pv.v301Pressure + (v301GasIn - v301GasOut - psv301Relief) * 5.0 * dt + noise(0.15),
    2,
    85
  );

  const p301RunFactor = rotating['P-301'].running ? 1.0 : 0.05;
  const waterExportNorm = sdv301 * lv301Open * (1 / 0.50) * p301RunFactor;
  pv.v301Level = clamp(pv.v301Level + (waterOutV101 - waterExportNorm) * 2.5 * dt, 0, 100);

  const targetOiw = state.faults.highOiw ? 52 : pv.v101WaterLevel < 20 ? 36 : 12;
  pv.v301OiwPpm = clamp(pv.v301OiwPpm + (targetOiw - pv.v301OiwPpm) * dt * 0.22 + noise(0.25), 2, 95);

  rotating['P-301'] = {
    ...rotating['P-301'],
    speedPct: rotating['P-301'].running ? clamp(rotating['P-301'].speedPct + 40 * dt, 0, 100) : clamp(rotating['P-301'].speedPct - 45 * dt, 0, 100),
  };
  const targetP301P = rotating['P-301'].running ? (sdv301 < 0.1 ? 465 : 350 * (0.75 + 0.25 * lv301Open)) : pv.v301Pressure;
  pv.p301DischP += (targetP301P - pv.p301DischP) * dt * 0.6;
  const psv302Lifting = pv.p301DischP >= psvs['PSV-302'].setPressure - 3;
  psvs['PSV-302'] = { ...psvs['PSV-302'], lifting: psv302Lifting, reliefRate: psv302Lifting ? 1.5 : 0 };
  pv.waterExportBwpd = clamp(waterExportNorm * 1800, 0, 4000);

  // --- AREA 400: FLARE KO DRUM V-401, FLARE STACK & F&G / ESS ---
  const totalReliefMmscfd =
    0.45 +
    v201GasOut * 0.25 +
    v301GasOut * 0.15 +
    bdv101Relief +
    bdv104Relief +
    psv101Relief +
    psv102Relief +
    psv104Relief +
    psv201Relief +
    psv301Relief;
  pv.flareRateMmscfd += (totalReliefMmscfd - pv.flareRateMmscfd) * dt * 0.9;
  pv.v401Pressure = clamp(2.5 + pv.flareRateMmscfd * 0.42, 1.5, 65);
  const flareLiquidIn = psv201Lifting || bdv101 > 0.2 ? 0.55 : 0.05;
  pv.v401Level = clamp(pv.v401Level + (flareLiquidIn - 0.05) * dt, 10, 95);

  const targetLel1 = state.faults.gasLeakConfirmed || state.faults.gasLeakSingle ? 62 : 0;
  const targetLel2 = state.faults.gasLeakConfirmed ? 58 : 0;
  pv.lel1Pct = clamp(pv.lel1Pct + (targetLel1 - pv.lel1Pct) * dt * 0.45, 0, 100);
  pv.lel2Pct = clamp(pv.lel2Pct + (targetLel2 - pv.lel2Pct) * dt * 0.45, 0, 100);
  pv.h2sPpm = clamp(pv.h2sPpm + (0 - pv.h2sPpm) * dt * 0.4, 0, 100);
  const targetTse = state.faults.fireTse ? 0 : 60;
  pv.tseLoopPsig = clamp(pv.tseLoopPsig + (targetTse - pv.tseLoopPsig) * dt * 0.7, 0, 65);

  // --- 2. UPDATE BPCS PID CONTROLLERS ---
  controllers['PIC-101'] = updatePid(controllers['PIC-101'], pv.v101Pressure, dt);
  controllers['LIC-101'] = updatePid(controllers['LIC-101'], pv.v101CondLevel, dt);
  controllers['LIC-102'] = updatePid(controllers['LIC-102'], pv.v101WaterLevel, dt);
  controllers['LIC-103'] = updatePid(controllers['LIC-103'], pv.v102Level, dt);
  controllers['FIC-104'] = updatePid(controllers['FIC-104'], pv.gasExportMmscfd, dt);
  controllers['PIC-201'] = updatePid(controllers['PIC-201'], pv.v201Pressure, dt);
  controllers['LIC-201'] = updatePid(controllers['LIC-201'], pv.v201Level, dt);
  controllers['TIC-201'] = updatePid(controllers['TIC-201'], pv.v201Temp, dt);
  controllers['FCV-201'] = { ...controllers['FCV-201'], pv: controllers['FCV-201'].op };
  controllers['PIC-301'] = updatePid(controllers['PIC-301'], pv.v301Pressure, dt);
  controllers['LIC-301'] = updatePid(controllers['LIC-301'], pv.v301Level, dt);

  // --- 3. UPDATE API RP 14C SIS SENSORS (with realistic Run-Status & Blowdown Inhibits!) ---
  const sensorReadings: Record<SensorTag, number> = {
    'PSH-001': pv.wellAPressure,
    'PSL-001': pv.wellAPressure,
    'PSH-002': pv.wellBPressure,
    'PSL-002': pv.wellBPressure,
    'PSH-101': pv.v101Pressure,
    'PSL-101': pv.v101Pressure,
    'LSH-101': pv.v101CondLevel,
    'LSL-101': pv.v101CondLevel,
    'LSH-102': pv.v101WaterLevel,
    'LSL-102': pv.v101WaterLevel,
    'TSL-101': pv.v101Temp,
    'LSH-103': pv.v102Level,
    'PSH-102': pv.v102Pressure,
    'PSH-104': pv.k101DischP,
    'PSL-104': pv.k101SuctionP,
    'TSH-104': pv.k101DischTemp,
    'VSH-104': pv.k101Vibration,
    'PSL-105': pv.k101LubeOilP,
    'PSH-201': pv.v201Pressure,
    'PSL-201': pv.v201Pressure,
    'LSH-201': pv.v201Level,
    'LSL-201': pv.v201Level,
    'TSH-201': pv.v201Temp,
    'LSH-202': pv.t201Level,
    'LSL-202': pv.t201Level,
    'PSH-202': pv.p201DischP,
    'PSL-202': pv.p201DischP,
    'PSH-301': pv.v301Pressure,
    'LSH-301': pv.v301Level,
    'LSL-301': pv.v301Level,
    'ASH-301': pv.v301OiwPpm,
    'PSH-302': pv.p301DischP,
    'PSL-302': pv.p301DischP,
    'LSH-401': pv.v401Level,
    'ASH-401': pv.lel1Pct,
    'ASH-402': pv.lel2Pct,
    'ASH-403': pv.h2sPpm,
    'TSE-401': pv.tseLoopPsig,
  };

  // Run-status / process-state inhibits per API RP 14C (prevents false PSL trips on stopped machinery or during blowdown)
  const sensorInhibited = (tag: SensorTag): boolean => {
    if (tag === 'PSL-101' && (bdv101 > 0.05 || latchedCauses['ESD-002'] || latchedCauses['TSE-401'])) return true;
    if ((tag === 'PSL-104' || tag === 'PSL-105') && (!rotating['K-101'].running || rotating['K-101'].speedPct < 80)) return true;
    if (tag === 'PSL-202' && (!rotating['P-201'].running || rotating['P-201'].speedPct < 80)) return true;
    if (tag === 'PSL-302' && (!rotating['P-301'].running || rotating['P-301'].speedPct < 80)) return true;
    return false;
  };

  for (const tag of Object.keys(sensors) as SensorTag[]) {
    const s = { ...sensors[tag] };
    const val = sensorReadings[tag];
    s.value = val;
    const inhibited = sensorInhibited(tag);
    const rawBreached = s.direction === 'HIGH' ? val >= s.tripLimit : val <= s.tripLimit;
    const breached = !inhibited && rawBreached;
    s.inTripZone = breached;

    if (breached && !s.bypassed) {
      s.latched = true;
    }

    if (s.alarmLimit !== undefined) {
      const preBreached = !inhibited && (s.direction === 'HIGH' ? val >= s.alarmLimit : val <= s.alarmLimit);
      upsertAlarm(
        alarms,
        soe,
        simTime,
        `${s.tag.replace('SH', 'AH').replace('SL', 'AL')}`,
        `${s.label} Pre-Trip Warning`,
        2,
        preBreached && !breached,
        `${val.toFixed(1)} ${s.unit}`
      );
    }

    upsertAlarm(
      alarms,
      soe,
      simTime,
      s.tag,
      s.bypassed ? `${s.label} IN TRIP ZONE (BYPASSED!)` : `${s.label} API 14C TRIP`,
      1,
      breached,
      `${val.toFixed(1)} ${s.unit}`
    );

    upsertAlarm(
      alarms,
      soe,
      simTime,
      `${s.tag}-MOS`,
      `${s.tag} Maintenance Override / Bypass Active`,
      4,
      s.bypassed,
      'BYPASSED'
    );

    sensors[tag] = s;
  }

  for (const psvTag of Object.keys(psvs) as PsvTag[]) {
    const p = psvs[psvTag];
    upsertAlarm(
      alarms,
      soe,
      simTime,
      p.tag,
      `${p.vessel} Mechanical Relief Valve LIFTING to Flare!`,
      1,
      p.lifting,
      `${p.reliefRate.toFixed(1)} MMSCFD`
    );
  }

  // --- 4. EVALUATE API RP 14C CAUSE & EFFECT MATRIX (SIS LOGIC SOLVER) ---
  for (const row of CAUSE_EFFECT_MATRIX) {
    let activeNow = false;
    if (row.causeId === 'ESD-002') {
      activeNow = state.esd1Active;
    } else if (row.causeId === 'ESD-001') {
      activeNow = state.esd2Active;
    } else if (row.voting === '2oo2') {
      activeNow =
        row.sensorTags.length > 0 &&
        row.sensorTags.every((st) => sensors[st].inTripZone && !sensors[st].bypassed);
    } else {
      activeNow = row.sensorTags.some((st) => sensors[st].inTripZone && !sensors[st].bypassed);
    }

    activeCauses[row.causeId] = activeNow;
    if (activeNow && !latchedCauses[row.causeId]) {
      latchedCauses[row.causeId] = true;
      soe.unshift({
        id: nextId('soe'),
        simTime,
        wallTime: formatWallTime(),
        category: 'SIS',
        tag: row.tagLabel,
        message: `SIS LOGIC TRIP [${row.shutdownLevel}]: ${row.description}`,
        severity: 'crit',
      });
    }
  }

  const forcedEffects: Record<EffectId, { action: 'C' | 'O' | 'T' | 'D'; causes: CauseId[] }> = {} as Record<
    EffectId,
    { action: 'C' | 'O' | 'T' | 'D'; causes: CauseId[] }
  >;

  for (const row of CAUSE_EFFECT_MATRIX) {
    if (!latchedCauses[row.causeId]) continue;
    for (const [effKey, action] of Object.entries(row.effects) as [EffectId, 'C' | 'O' | 'T' | 'D'][]) {
      if (!forcedEffects[effKey]) {
        forcedEffects[effKey] = { action, causes: [row.causeId] };
      } else {
        forcedEffects[effKey].causes.push(row.causeId);
      }
    }
  }

  for (const vTag of Object.keys(valves) as ValveTag[]) {
    const v = { ...valves[vTag] };
    const forced = forcedEffects[vTag];
    if (forced) {
      v.sisForced = true;
      v.blockingCauses = forced.causes;
      v.cmd = forced.action === 'O' ? 'OPEN' : 'CLOSED';
    } else {
      v.sisForced = false;
      v.blockingCauses = [];
    }

    const targetPos = v.cmd === 'OPEN' ? 100 : 0;
    const maxStep = (100 / v.strokeSec) * dt;
    if (v.pos < targetPos) {
      v.pos = Math.min(targetPos, v.pos + maxStep);
    } else if (v.pos > targetPos) {
      v.pos = Math.max(targetPos, v.pos - maxStep);
    }
    valves[vTag] = v;
  }

  for (const rTag of Object.keys(rotating) as RotatingTag[]) {
    const r = { ...rotating[rTag] };
    const forced = forcedEffects[rTag];
    if (forced) {
      r.sisTripped = true;
      r.blockingCauses = forced.causes;
      r.running = false;
      r.cmdStart = false;
    } else {
      r.sisTripped = false;
      r.blockingCauses = [];
      r.running = r.cmdStart;
    }
    rotating[rTag] = r;
  }

  pv.delugeActive = Boolean(forcedEffects['DELUGE']);
  upsertAlarm(alarms, soe, simTime, 'DELUGE', 'Facility Fire Water Deluge ACTIVE', 1, pv.delugeActive, 'ACTIVE');

  // Record Trend Sample every ~1.0 sim second
  const trends = [...state.trends];
  const lastT = trends.length > 0 ? trends[trends.length - 1].t : -10;
  if (simTime - lastT >= 1.0) {
    trends.push({
      t: Number(simTime.toFixed(1)),
      v101P: Number(pv.v101Pressure.toFixed(1)),
      v101Cond: Number(pv.v101CondLevel.toFixed(1)),
      v101Water: Number(pv.v101WaterLevel.toFixed(1)),
      v201P: Number(pv.v201Pressure.toFixed(1)),
      t201Lvl: Number(pv.t201Level.toFixed(1)),
      v301P: Number(pv.v301Pressure.toFixed(1)),
      k101DischP: Number(pv.k101DischP.toFixed(1)),
      k101Temp: Number(pv.k101DischTemp.toFixed(1)),
      gasExport: Number(pv.gasExportMmscfd.toFixed(1)),
      flareRate: Number(pv.flareRateMmscfd.toFixed(2)),
      oiw: Number(pv.v301OiwPpm.toFixed(1)),
    });
    if (trends.length > 180) trends.shift();
  }

  return {
    ...state,
    simTime,
    activeCauses,
    latchedCauses,
    valves,
    rotating,
    controllers,
    sensors,
    psvs,
    pv,
    alarms: alarms.slice(0, 60),
    soe: soe.slice(0, 120),
    trends,
  };
}

// --- OPERATOR COMMAND HELPERS ---

export function resetSisLatches(state: SimState): SimState {
  const latchedCauses = { ...state.latchedCauses };
  const sensors = { ...state.sensors };
  const soe = [...state.soe];
  let clearedCount = 0;

  const esd1Active = false;
  const esd2Active = false;

  for (const row of CAUSE_EFFECT_MATRIX) {
    const isManual = row.causeId === 'ESD-001' || row.causeId === 'ESD-002';
    const stillActive = isManual ? false : state.activeCauses[row.causeId];
    if (latchedCauses[row.causeId] && !stillActive) {
      latchedCauses[row.causeId] = false;
      clearedCount += 1;
    }
  }

  for (const tag of Object.keys(sensors) as SensorTag[]) {
    if (sensors[tag].latched && (!sensors[tag].inTripZone || sensors[tag].bypassed)) {
      sensors[tag] = { ...sensors[tag], latched: false };
    }
  }

  soe.unshift({
    id: nextId('soe'),
    simTime: state.simTime,
    wallTime: formatWallTime(),
    category: 'OP',
    tag: 'SIS-RESET',
    message:
      clearedCount > 0
        ? `Operator executed SIS Reset — cleared ${clearedCount} healthy trip latch(es). Reopen valves manually.`
        : 'Operator pressed SIS Reset — active faults must clear before trips can be reset (BSEE P-101).',
    severity: 'info',
  });

  return {
    ...state,
    esd1Active,
    esd2Active,
    esd1Latched: latchedCauses['ESD-002'] || latchedCauses['TSE-401'],
    esd2Latched: latchedCauses['ESD-001'] || latchedCauses['ASH-LEL-2OO2'],
    latchedCauses,
    sensors,
    soe: soe.slice(0, 120),
  };
}

export function triggerManualEsd(state: SimState, level: 1 | 2): SimState {
  const soe = [...state.soe];
  soe.unshift({
    id: nextId('soe'),
    simTime: state.simTime,
    wallTime: formatWallTime(),
    category: 'SIS',
    tag: level === 1 ? 'ESD-002' : 'ESD-001',
    message:
      level === 1
        ? 'OPERATOR ACTIVATED ESD-1 (TOTAL SHUT-IN + BLOWDOWN + DELUGE)'
        : 'OPERATOR ACTIVATED ESD-2 (FACILITY TOTAL SHUT-IN)',
    severity: 'crit',
  });
  return {
    ...state,
    esd1Active: level === 1 ? true : state.esd1Active,
    esd2Active: level === 2 ? true : state.esd2Active,
    soe: soe.slice(0, 120),
  };
}

export function ackAllAlarms(state: SimState): SimState {
  const alarms = state.alarms
    .map((a) => ({ ...a, acked: true }))
    .filter((a) => a.active);
  return { ...state, alarms };
}

export function ackSingleAlarm(state: SimState, id: string): SimState {
  const alarms = state.alarms
    .map((a) => (a.id === id ? { ...a, acked: true } : a))
    .filter((a) => a.active || !a.acked);
  return { ...state, alarms };
}

export function toggleFault(state: SimState, fault: FaultId, label: string): SimState {
  const nextVal = !state.faults[fault];
  const faults = { ...state.faults, [fault]: nextVal };
  const soe = [
    {
      id: nextId('soe'),
      simTime: state.simTime,
      wallTime: formatWallTime(),
      category: 'FAULT' as const,
      tag: 'TRAINER',
      message: `${nextVal ? 'INJECTED FAULT' : 'CLEARED FAULT'}: ${label}`,
      severity: nextVal ? ('high' as const) : ('info' as const),
    },
    ...state.soe,
  ].slice(0, 120);
  return { ...state, faults, soe };
}

export function toggleSensorBypass(state: SimState, tag: SensorTag): SimState {
  const s = state.sensors[tag];
  const nextBypass = !s.bypassed;
  const sensors = { ...state.sensors, [tag]: { ...s, bypassed: nextBypass } };
  const soe = [
    {
      id: nextId('soe'),
      simTime: state.simTime,
      wallTime: formatWallTime(),
      category: 'OP' as const,
      tag,
      message: nextBypass
        ? `Maintenance Override (MOS) ENABLED on ${tag} — Primary barrier bypassed!`
        : `Maintenance Override (MOS) REMOVED on ${tag} — Sensor restored to SIS`,
      severity: nextBypass ? ('med' as const) : ('info' as const),
    },
    ...state.soe,
  ].slice(0, 120);
  return { ...state, sensors, soe };
}

export function toggleTankAutoSales(state: SimState): SimState {
  const nextAuto = !state.pv.t201AutoSales;
  const soe = [
    {
      id: nextId('soe'),
      simTime: state.simTime,
      wallTime: formatWallTime(),
      category: 'OP' as const,
      tag: 'T-201',
      message: nextAuto
        ? 'T-201 Auto-Batch Sales ENABLED (Start P-201 @ 65%, Stop @ 35%)'
        : 'T-201 Auto-Batch Sales DISABLED — Manual operator sales control active',
      severity: 'info' as const,
    },
    ...state.soe,
  ].slice(0, 120);
  return {
    ...state,
    pv: { ...state.pv, t201AutoSales: nextAuto },
    soe,
  };
}

export function commandValve(state: SimState, tag: ValveTag, cmd: 'OPEN' | 'CLOSED'): SimState {
  const v = state.valves[tag];
  if (v.sisForced) {
    return state;
  }
  const valves = { ...state.valves, [tag]: { ...v, cmd } };
  const soe = [
    {
      id: nextId('soe'),
      simTime: state.simTime,
      wallTime: formatWallTime(),
      category: 'OP' as const,
      tag,
      message: `Operator commanded ${tag} → ${cmd}`,
      severity: 'info' as const,
    },
    ...state.soe,
  ].slice(0, 120);
  return { ...state, valves, soe };
}

export function commandRotating(state: SimState, tag: RotatingTag, start: boolean): SimState {
  const r = state.rotating[tag];
  if (start && r.sisTripped) {
    return state;
  }
  const rotating = { ...state.rotating, [tag]: { ...r, cmdStart: start } };
  const soe = [
    {
      id: nextId('soe'),
      simTime: state.simTime,
      wallTime: formatWallTime(),
      category: 'OP' as const,
      tag,
      message: `Operator commanded ${tag} → ${start ? 'START' : 'STOP'}`,
      severity: 'info' as const,
    },
    ...state.soe,
  ].slice(0, 120);
  return { ...state, rotating, soe };
}

export function updateController(
  state: SimState,
  tag: ControllerTag,
  patch: Partial<Pick<PidController, 'mode' | 'sp' | 'op'>>
): SimState {
  const c = state.controllers[tag];
  const updated: PidController = {
    ...c,
    ...patch,
    sp: patch.sp !== undefined ? clamp(patch.sp, c.min, c.max) : c.sp,
    op: patch.op !== undefined ? clamp(patch.op, 0, 100) : c.op,
  };
  return {
    ...state,
    controllers: { ...state.controllers, [tag]: updated },
  };
}
