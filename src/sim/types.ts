export type ValveTag =
  | 'SSV-001'
  | 'SSV-002'
  | 'SDV-010'
  | 'SDV-101'
  | 'SDV-102'
  | 'SDV-104'
  | 'BSDV-105'
  | 'SDV-201'
  | 'SDV-301'
  | 'BDV-101'
  | 'BDV-104';

export type RotatingTag = 'K-101' | 'P-201' | 'P-301';

export type EffectId = ValveTag | RotatingTag | 'DELUGE';

export type ControllerTag =
  | 'FCV-001'
  | 'FCV-002'
  | 'PIC-101'
  | 'LIC-101'
  | 'LIC-102'
  | 'LIC-103'
  | 'FIC-104'
  | 'PIC-201'
  | 'LIC-201'
  | 'TIC-201'
  | 'FCV-201'
  | 'PIC-301'
  | 'LIC-301';

export type SensorTag =
  | 'PSH-001'
  | 'PSL-001'
  | 'PSH-002'
  | 'PSL-002'
  | 'PSH-101'
  | 'PSL-101'
  | 'LSH-101'
  | 'LSL-101'
  | 'LSH-102'
  | 'LSL-102'
  | 'TSL-101'
  | 'LSH-103'
  | 'PSH-102'
  | 'PSH-104'
  | 'PSL-104'
  | 'TSH-104'
  | 'VSH-104'
  | 'PSL-105'
  | 'PSH-201'
  | 'PSL-201'
  | 'LSH-201'
  | 'LSL-201'
  | 'TSH-201'
  | 'LSH-202'
  | 'LSL-202'
  | 'PSH-202'
  | 'PSL-202'
  | 'PSH-301'
  | 'LSH-301'
  | 'LSL-301'
  | 'ASH-301'
  | 'PSH-302'
  | 'PSL-302'
  | 'LSH-401'
  | 'ASH-401'
  | 'ASH-402'
  | 'ASH-403'
  | 'TSE-401';

export type CauseId =
  | 'ESD-002'
  | 'TSE-401'
  | 'ESD-001'
  | 'ASH-LEL-2OO2'
  | 'ASH-403'
  | 'WELL-A-P'
  | 'WELL-B-P'
  | 'PSH-101'
  | 'PSL-101'
  | 'V101-LSH'
  | 'LSL-101'
  | 'LSL-102'
  | 'TSL-101'
  | 'LSH-103'
  | 'PSH-102'
  | 'K101-P'
  | 'K101-MECH'
  | 'V201-HIGH'
  | 'LSL-201'
  | 'T201-HIGH'
  | 'T201-LOW'
  | 'P201-P'
  | 'V301-HIGH'
  | 'V301-OUT'
  | 'P301-P'
  | 'LSH-401';

export type PsvTag = 'PSV-101' | 'PSV-102' | 'PSV-104' | 'PSV-201' | 'PSV-202' | 'PSV-301' | 'PSV-302';

export type FaultId =
  | 'blockedExport'
  | 'condensateBlowby'
  | 'inletSlug'
  | 'coolerFail'
  | 'highOiw'
  | 'gasLeakSingle'
  | 'gasLeakConfirmed'
  | 'fireTse'
  | 'lubeOilFail'
  | 'hydrateCooling'
  | 'tankOverflowTest';

export type SelectableItem =
  | { kind: 'valve'; tag: ValveTag }
  | { kind: 'controller'; tag: ControllerTag }
  | { kind: 'rotating'; tag: RotatingTag }
  | { kind: 'vessel'; tag: 'V-101' | 'V-102' | 'V-201' | 'T-201' | 'V-301' | 'V-401' }
  | { kind: 'sensor'; tag: SensorTag }
  | { kind: 'psv'; tag: PsvTag };

export interface ValveState {
  tag: ValveTag;
  label: string;
  area: string;
  type: 'SSV' | 'SDV' | 'BSDV' | 'BDV';
  failSafe: 'FC' | 'FO';
  pos: number; // 0 = Closed, 100 = Open
  cmd: 'OPEN' | 'CLOSED';
  strokeSec: number;
  sisForced: boolean;
  blockingCauses: CauseId[];
}

export interface RotatingState {
  tag: RotatingTag;
  label: string;
  area: string;
  hp: number;
  running: boolean;
  cmdStart: boolean;
  speedPct: number;
  sisTripped: boolean;
  blockingCauses: CauseId[];
}

export interface PidController {
  tag: ControllerTag;
  valveTag: string;
  label: string;
  area: string;
  unit: string;
  pv: number;
  sp: number;
  op: number; // 0..100 %
  mode: 'AUTO' | 'MAN';
  min: number;
  max: number;
  normalMin: number;
  normalMax: number;
  alarmLow?: number;
  alarmHigh?: number;
  kp: number;
  ki: number;
  integral: number;
  directActing: boolean;
  failSafe: 'FC' | 'FO';
  stuckAt: number | null;
}

export interface SisSensor {
  tag: SensorTag;
  label: string;
  area: string;
  component: string;
  unit: string;
  value: number;
  tripLimit: number;
  direction: 'HIGH' | 'LOW';
  alarmLimit?: number;
  inTripZone: boolean;
  latched: boolean;
  bypassed: boolean;
  causeId: CauseId;
}

export interface PsvState {
  tag: PsvTag;
  vessel: string;
  setPressure: number;
  lifting: boolean;
  reliefRate: number; // MMSCFD equivalent
}

export type AlarmPriority = 1 | 2 | 3 | 4;

export interface AlarmEntry {
  id: string;
  tag: string;
  message: string;
  priority: AlarmPriority;
  active: boolean;
  acked: boolean;
  simTime: number;
  wallTime: string;
  valueStr: string;
}

export interface SoeEvent {
  id: string;
  simTime: number;
  wallTime: string;
  category: 'SIS' | 'ALARM' | 'OP' | 'FAULT' | 'RELIEF';
  tag: string;
  message: string;
  severity: 'crit' | 'high' | 'med' | 'info';
}

export interface TrendPoint {
  t: number;
  v101P: number;
  v101Cond: number;
  v101Water: number;
  v201P: number;
  t201Lvl: number;
  v301P: number;
  k101DischP: number;
  k101Temp: number;
  gasExport: number;
  flareRate: number;
  oiw: number;
}

export interface ProcessVars {
  // Area 000
  wellAPressure: number;
  wellBPressure: number;
  headerPressure: number;
  headerTemp: number;
  // Area 100
  v101Pressure: number;
  v101CondLevel: number;
  v101WaterLevel: number;
  v101Temp: number;
  v102Pressure: number;
  v102Level: number;
  k101SuctionP: number;
  k101DischP: number;
  k101DischTemp: number;
  k101AfterCoolTemp: number;
  k101Vibration: number;
  k101LubeOilP: number;
  gasExportMmscfd: number;
  // Area 200 — Condensate Flash Drum V-201 + Atmospheric Storage Tank T-201 + LACT Sales
  v201Pressure: number;
  v201Level: number;
  v201Temp: number;
  v201ToTankBpd: number;
  t201Level: number; // 0..100 %
  t201VolumeBbl: number; // 0..5000 BBL
  t201CapacityBbl: number; // 5000 BBL
  t201PressurePsig: number; // ~0.4 psig blanketed atmospheric
  t201AutoSales: boolean; // Auto batch sales: starts @ 65%, stops @ 35%
  p201DischP: number;
  condExportBpd: number; // LACT Sales rate from T-201
  condSoldTotalBbl: number; // Cumulative LACT Sales totalizer
  condGasBlowbyRate: number;
  // Area 300
  v301Pressure: number;
  v301Level: number;
  v301OiwPpm: number;
  p301DischP: number;
  waterExportBwpd: number;
  waterGasBlowbyRate: number;
  // Area 400
  v401Pressure: number;
  v401Level: number;
  flareRateMmscfd: number;
  flarePilotOk: boolean;
  // F&G / ESS
  lel1Pct: number;
  lel2Pct: number;
  h2sPpm: number;
  tseLoopPsig: number;
  delugeActive: boolean;
}

export interface SimState {
  simTime: number;
  paused: boolean;
  speed: 1 | 2 | 5;
  esd1Active: boolean;
  esd2Active: boolean;
  esd1Latched: boolean;
  esd2Latched: boolean;
  activeCauses: Record<CauseId, boolean>;
  latchedCauses: Record<CauseId, boolean>;
  valves: Record<ValveTag, ValveState>;
  rotating: Record<RotatingTag, RotatingState>;
  controllers: Record<ControllerTag, PidController>;
  sensors: Record<SensorTag, SisSensor>;
  psvs: Record<PsvTag, PsvState>;
  faults: Record<FaultId, boolean>;
  pv: ProcessVars;
  alarms: AlarmEntry[];
  soe: SoeEvent[];
  trends: TrendPoint[];
}
