# U.S. Oil & Gas Standards & API RP 14C Research Dossier
### Engineering Foundation for Natural Gas, Condensate & Produced Water HMI Simulation

> [!IMPORTANT]
> This dossier compiles the U.S. American Petroleum Institute (**API**), **ISA/ANSI**, **ASME**, and **BSEE (30 CFR 250 Subpart H)** standards needed to architect a realistic, standards-compliant **High-Performance HMI (HPHMI)** and **Safety Instrumented / Shutdown Simulation** for a natural gas, condensate, and produced water processing facility.

---

## 1. Standards Ecosystem Overview

While **API RP 14C** is the centerpiece for surface safety system architecture, a real U.S. production facility HMI combines three layers of standards: **Process & Safety Design**, **Instrumentation & Tagging**, and **Human Factors / HMI & Alarm Management**.

| Standard | Issuing Body | Scope & Role in Our HMI Simulation |
| :--- | :--- | :--- |
| **API RP 14C (8th Ed.)** | API | *Analysis, Design, Installation, and Testing of Safety Systems for Offshore Production Facilities.* Core methodology: two-barrier protection, **SAT**, **SAC**, **SAFE Chart**, **ESD**, **ESS**, and safety device setpoints. (Widely adopted onshore as well for high-integrity gas/condensate facilities.) |
| **30 CFR Part 250, Subpart H** | BSEE (U.S. Federal) | Codifies API RP 14C into federal law for OCS facilities. Defines exact **PSH/PSL setpoint tolerances**, valve closure times (≤ 45 s for ESD/SSV), leakage limits, and periodic test intervals. |
| **API Spec 12J** | API | *Specification for Oil and Gas Separators.* Sizing and mechanical basis for 2-phase and 3-phase separators (gas / condensate / produced water). |
| **API STD 520 (Parts I & II) & API STD 521** | API | *Pressure-Relieving and Depressuring Systems.* Governs **PSV** sizing, installation (< 3% inlet pressure drop), overpressure contingencies (blocked outlet, fire, blowby), **BDV** blowdown rates, and flare header design. |
| **API RP 14E** | API | *Design and Installation of Offshore Production Platform Piping Systems.* Line sizing, piping classes, and erosional velocity limits ($V_e = C / \sqrt{\rho}$). |
| **API RP 14J** | API | *Design and Hazards Analysis for Offshore Production Facilities.* Facility layout, HAZOP integration, and fire/blast separation. |
| **API RP 14G** | API | *Fire Prevention and Control on Fixed Open-Type Offshore Production Platforms.* Fire & Gas (F&G) detection, deluge, and ESD interface. |
| **ANSI/ISA-5.1** | ISA | *Instrumentation Symbols and Identification.* Standard tag naming (`PSH-101`, `LV-201`, `SDV-001`) and P&ID / HMI graphic symbols. |
| **ANSI/ISA-101.01** | ISA | *Human Machine Interfaces for Process Automation Systems.* High-Performance HMI (grayscale-first, 4-level display hierarchy, faceplates, analog context bars, embedded sparklines). |
| **ANSI/ISA-18.2** | ISA | *Management of Alarm Systems for the Process Industries.* Alarm rationalization, 4 priority tiers, redundant shape + color coding, shelving/suppression, and flood prevention. |
| **API RP 1165 & RP 1167** | API | *Pipeline SCADA Displays* & *Pipeline SCADA Alarm Management.* Oil & gas control-room ergonomics, data quality flags (stale/bad/forced), and alarm response workflows. |
| **ANSI/ISA-84 (IEC 61511)** | ISA / IEC | *Safety Instrumented Systems (SIS).* SIL ratings, logic solvers, voting (1oo2, 2oo3), bypass management, and HIPPS (referenced by API RP 14C 8th Ed.). |

---

## 2. API RP 14C Core Philosophy & Architecture

### 2.1 The Two-Layer Independent Protection Philosophy
API RP 14C mandates **two independent levels of protection** (Primary and Secondary) against every credible undesirable event so that **no single device failure** can result in an uncontrolled release of hydrocarbons:

1. **Independence from Process Control (BPCS vs. SIS):** Safety sensors (`PSH`, `PSL`, `LSH`, `LSL`, `TSH`) must be physically and logically independent from normal process control transmitters (`PT`/`PIC`, `LT`/`LIC`, `TT`/`TIC`). In the HMI, normal control loops live in the **BPCS (Basic Process Control System)** while API 14C trips execute in the **SIS / ESD Safety Logic Solver**.
2. **Fail-Safe Default State:** Upon loss of power, instrument air, hydraulic pressure, or wire break, shutdown valves (`SSV`, `SDV`, `BDV`) move to their safe state:
   - **SSV / SDV (Isolation Valves):** Fail-Close (FC)
   - **BDV (Blowdown Valves):** Fail-Open (FO) to flare
   - **Process Control Valves (`PV`, `LV`, `FV`):** Defined per hazard analysis (e.g., separator liquid dump valve fails closed to prevent gas blowby; flare pressure control valve fails open to relieve pressure).
3. **8th Edition (2017) Enhancements Relevant to Our Simulation:**
   - Expanded scope to all production facilities (fixed & floating) and explicit criteria for electronic **Logic Solvers** and **HIPPS**.
   - Strengthened **Rotating Equipment** protection (pumps & compressors > 1,000 HP require vibration `VSH`, seal/packing failure detection, and suction line pressure rating or PRD).
   - Added high/low temperature (`TSH`/`TSL`) checks for vessels (critical for Joule-Thomson cooling in high-pressure natural gas depressurization).
   - Strict **Boarding Shutdown Valve (BSDV)** and SSV allowable seat leakage limits (liquid ≤ 400 cc/min, gas ≤ 15 scf/min).

### 2.2 The Three Analytical Tools (SAT → SAC → SAFE Chart)

```mermaid
flowchart LR
    PFD["1. Facility PFD & Equipment List"] --> SAT["2. Safety Analysis Tables (SAT)"]
    SAT --> SAC["3. Safety Analysis Checklists (SAC)"]
    SAC --> SAFE["4. Master SAFE Chart (Cause & Effect Matrix)"]
    SAFE --> LOGIC["5. SIS Logic Solver & HMI Interlocks"]
```

- **SAT (Safety Analysis Table — Annex A):** Generic component-by-component matrix mapping *Undesirable Event → Cause → Detectable Abnormal Condition → Primary & Secondary Safety Devices*.
- **SAC (Safety Analysis Checklist — Annex A):** Verifies design rules, exemptions (e.g., when a component's MAWP exceeds maximum upstream shut-in pressure), and installation criteria.
- **SAFE Chart (Safety Analysis Function Evaluation Chart — Annex B):** The master Cause-and-Effect matrix for the specific plant. Rows = Initiating Safety Devices (`PSH-101`, `LSL-201`, `ESD-01`, `TSE-01`); Columns = Final Control Elements (`SSV-001`, `SDV-101`, `BDV-101`, Pump Trip, Compressor Trip). **We will embed a live, interactive SAFE Chart right inside our web HMI simulation!**

---

## 3. Process Component Safety Analysis (API RP 14C Annex A)

Below is the condensed API RP 14C Safety Analysis Table tailored specifically to **Natural Gas, Condensate, and Produced Water** facilities.

| Process Component | Credible Undesirable Events | Detectable Abnormal Conditions | Primary Protection | Secondary Protection |
| :--- | :--- | :--- | :--- | :--- |
| **Wellhead & Flowline** | Overpressure, Line Rupture/Leak, Backflow | High Pressure, Low Pressure, Reverse Flow | `PSH` + `PSL` → closes `SSV` (and/or `USV`) | Upstream choke / `PSV` (if MAWP < shut-in pressure) + `FSV` (check valve) + `SCSSV` |
| **Production / Test Header** | Overpressure, Leak, Cross-flow between wells | High Pressure, Low Pressure, Reverse Flow | Flowline `PSH`/`PSL` → closes incoming `SSV`/`SDV` | Header `PSV` (if rated < max source pressure) + incoming `FSV` check valves |
| **3-Phase Separator / Pressure Vessel** *(Gas, Condensate, Water)* | **Overpressure**<br>**Underpressure / Leak**<br>**Liquid Overflow** *(slug into gas scrubber/compressor)*<br>**Gas Blowby** *(high-P gas into low-P liquid/water system)*<br>**Low/High Temp** *(JT cooling / hydrate / fire)* | High Pressure<br>Low Pressure<br>High Liquid Level<br>Low Liquid / Interface Level<br>Low/High Temp | `PSH` → closes inlet `SDV`<br>`PSL` → closes inlet `SDV`<br>`LSH` → closes inlet `SDV`<br>`LSL` → closes liquid outlet `SDV` (or inlet `SDV`)<br>`TSL`/`TSH` → shuts in inlet / heat | `PSV` (sized per API 520/521)<br>Downstream `FSV` + structural vacuum design<br>Downstream scrubber `LSH` / `PSH`<br>Downstream vessel `PSV` sized for gas blowby!<br>Metallurgy / `TSE` fusible loop |
| **Gas Scrubber / Knock-Out Drum** | Liquid Carryover to Compressor, Overpressure | High Liquid Level, High Pressure | `LSH` (often dual `LSH`/`LSHH`) → trips Compressor & closes `SDV`; `PSH` → `SDV` | `PSV` + Drain/Mist Extractor + Secondary `LSH` |
| **Gas Compressor** *(Recip / Centrifugal)* | Overpressure, High Discharge Temp, Liquid Slugging, Mechanical Failure, Surge | Suction/Discharge `PSH`/`PSL`, Discharge `TSH`, Scrubber `LSH`, Vibration `VSH`, Lube Oil `PSL` | Stage `PSH`/`PSL`, `TSH`, `VSH`, Scrubber `LSH` → Trip Driver + Close Suction/Discharge `SDV` + Open `BDV` | Stage `PSV` + Discharge `FSV` (check valve) + Anti-surge recycle valve (`FV`) |
| **Condensate / Water Pumps** | Blocked Discharge Overpressure, Run-Dry / Cavitation, Seal Leak, High Vibration | Discharge `PSH`/`PSL`, Suction `LSL`/`PSL`, Seal Pressure/Flow, `VSH` | `PSH`/`PSL` → Trip Pump; Suction vessel `LSL` → Trip Pump; `VSH` (>1000 HP) | Discharge `PSV` (mandatory on PD pumps) + Discharge `FSV` + Sump/Drip Pan `LSH` |
| **Heat Exchanger / Gas Cooler / Stabilizer Reboiler** | Tube Rupture (High-P into Low-P), Overpressure, Excess Temp, External Fire | High Pressure on LP side, High/Low Temp | LP-side `PSH` → closes HP inlet `SDV`; `TSH` → shuts off heat medium / fuel gas | LP-side `PSV` or Rupture Disk (`PSE`) sized for tube rupture; `TSE` fusible loop |
| **Atmospheric Vessel** *(Condensate Tank, Produced Water Skim Tank, Sump)* | Overpressure/Vacuum, Overflow, Flammable Vapor, Fire | High Level, Hydrocarbon Gas, Heat | `LSH` → closes inlet `SDV` / stops transfer pump; Open Vent / PVRV (`PVSV`) | Overflow line to closed drain/sump + Flame Arrester + `ASH` (LEL) + `TSE` |
| **Export / Sales Pipelines** *(Gas & Condensate)* | Line Rupture, Overpressure, Backflow | High/Low Pressure | `PSH` & `PSL` → closes Pipeline `SDV` / `BSDV` | Upstream `PSV` + `FSV` (check valve on incoming lines) |

---

## 4. Emergency Support Systems (ESS) & Shutdown Hierarchy

API RP 14C Annex C defines facility-wide **Emergency Support Systems** that act independently of individual process loops:

### 4.1 Shutdown Levels (Typical Oil & Gas Cause & Effect Hierarchy)
1. **Level 4 — Equipment / Unit Shutdown (USD):** Local trip of a single pump, compressor, or heater (e.g., Compressor Discharge `TSH`).
2. **Level 3 — Process Shutdown (PSD):** Isolates a process train or vessel (e.g., HP Separator `LSH` closes Train Inlet `SDV`), keeping utilities and other trains running.
3. **Level 2 — Emergency Shutdown (ESD):** Triggered by manual ESD pushbuttons, confirmed Gas Detection (2ooN High-High LEL / H₂S), or major loss of containment. Closes all wellhead `SSV`s, pipeline `SDV`s, stops all hydrocarbon pumps/compressors, isolates ignition sources.
4. **Level 1 — ESD + Blowdown & Fire/Deluge (EDP / Abandonment):** Triggered by confirmed Fire (`TSE` fusible plug loop drop or UV/IR flame `BSE`), manual Fire/ESD station, or critical emergency. Executes full ESD **plus** opens `BDV` blowdown valves to depressurize high-pressure gas vessels to flare (per API 521, typically reducing pressure to 100 psig or 50% of design pressure within 15 minutes) and activates water deluge.

### 4.2 Regulatory Setpoint & Timing Rules (API RP 14C + 30 CFR 250 Subpart H)
We will use these authentic engineering rules when calculating defaults and validating operator changes in our HMI:

| Parameter / Device | Standard Rule (API RP 14C / 30 CFR 250) |
| :--- | :--- |
| **PSH Setpoint** | Set no higher than **15% or 5 psi** (whichever is greater) above highest normal operating pressure, and at least **5% or 5 psi** below the `PSV` set pressure (and ≤ MAWP). |
| **PSL Setpoint** | Set no lower than **15% or 5 psi** (whichever is greater) below lowest normal operating pressure. |
| **PSV Set Pressure** | ≤ Vessel MAWP (typically 100% MAWP for primary relief; accumulation up to 110% non-fire, 121% fire case per ASME Sec VIII). |
| **Combustible Gas (`ASH`)** | Low Alarm: **10%–20% LEL** (warning/ventilation); High-High Trip: **40%–60% LEL** (confirmed 2ooN → ESD). |
| **Toxic Gas H₂S (`ASH`)** | Low Alarm: **10 ppm** (OSHA/API warning); High-High Trip: **20–50 ppm** (area evacuation / ESD). |
| **Fusible Plug (`TSE`)** | Melts between **135°F and 360°F** (commonly 212°F–281°F); pneumatic loop bleeds to 0 psig → immediate ESD + Deluge. |
| **ESD / SSV Closure Time** | Maximum **45 seconds** from ESD initiation to full SSV closure (typical simulated stroke: 5–15 seconds). |
| **Testing Frequencies** | Pneumatic/mechanical `PSH`/`PSL`/`LSH`/`LSL`: Monthly (≤ 6 wks). Electronic transmitters: Quarterly (≤ 120 days). SSVs: Monthly. ESD stations: Quarterly. |

---

## 5. Instrumentation Tagging & Symbols (ANSI/ISA-5.1 + API 14C)

Every tag in our HMI will follow strict **ISA-5.1 + API 14C** conventions: `[Variable][Function/Modifier]-[Area/Loop Number]`.

### 5.1 Tag Prefix Reference

| Tag Prefix | Meaning | System | Role in Simulation |
| :--- | :--- | :--- | :--- |
| `PT` / `PIC` / `PV` | Pressure Transmitter / Indicating Controller / Control Valve | BPCS | Normal pressure regulation (e.g., separator backpressure) |
| `LT` / `LIC` / `LV` | Level Transmitter / Indicating Controller / Dump Valve | BPCS | Condensate level & Oil/Water interface control |
| `TT` / `TIC` / `TV` | Temperature Transmitter / Controller / Valve | BPCS | Cooler / Heater / Stabilizer temperature control |
| `FT` / `FIC` / `FV` | Flow Transmitter / Controller / Valve | BPCS | Gas export metering, recycle/anti-surge control |
| `PSH` / `PSL` | Pressure Safety High / Low (or `PAHH`/`PALL` in DCS) | SIS (API 14C) | Overpressure & leak/underpressure trip |
| `LSH` / `LSL` | Level Safety High / Low (or `LAHH`/`LALL`) | SIS (API 14C) | Overflow & gas blowby trip |
| `TSH` / `TSL` | Temperature Safety High / Low | SIS (API 14C) | Over-temperature & low-temp embrittlement/hydrate trip |
| `VSH` | Vibration Safety High | SIS (API 14C) | Compressor & large pump mechanical trip |
| `ASH` | Analysis Safety High (LEL / H₂S / Oil-in-Water) | F&G / SIS | Combustible gas, H₂S, or produced water oil-in-water limit |
| `TSE` / `BSE` | Thermal Safety Element (Fusible Plug) / Burner-Flame Element | F&G (ESS) | Fire detection loop |
| `SSV` / `SDV` / `BSDV` | Surface Safety Valve / Shutdown Valve / Boarding SDV | SIS Final Element | Automated fail-close isolation |
| `BDV` | Blowdown Valve | SIS Final Element | Automated fail-open depressurization to flare |
| `PSV` / `PSE` | Pressure Safety Valve / Rupture Disk | Mechanical Relief | Independent mechanical overpressure relief |
| `FSV` | Flow Safety Valve (Check Valve) | Mechanical | Passive reverse-flow prevention |

---

## 6. High-Performance HMI Design Specification (ISA-101 / ISA-18.2 / API 1165)

To make our web simulation look and feel like a real modern U.S. control room (Emerson DeltaV, Honeywell Experion, Rockwell PlantPAx, or Ignition HPHMI), we will build strictly to **ISA-101 + ISA-18.2 + API 1165**:

### 6.1 Visual Palette & "Calm-Screen" Philosophy
- **Background:** Neutral cool slate/gray (`#1E242B` dark-mode control room or `#D8DDE3` daylight HPHMI mode — we can even support a toggle!).
- **Static Equipment & Piping:** Low-contrast muted grays. Process stream differentiation uses **line weight and subtle cool tints** (never loud neon rainbows):
  - Natural Gas: Medium-weight line, subtle cool slate/white-gray
  - Condensate (Hydrocarbon Liquid): Subtle muted amber-gray or darker slate
  - Produced Water: Subtle muted steel-blue-gray
  - Flare / Relief Header: Dashed or distinct muted line style
- **Equipment Running States (Color-Blind Safe):**
  - **Open Valve / Running Pump-Compressor:** Bright neutral/white fill + clear state text (`OPEN` / `RUN`)
  - **Closed Valve / Stopped Equipment:** Dark filled outline (`CLOSED` / `STOP`)
  - **Tripped / Faulted:** Alarm color + redundant geometric badge + `TRIP` / `FAIL` text
  - *Never use bright green for "normal running" and red for "stopped"* — saturated colors are strictly budgeted for **abnormal conditions and active alarms**.

### 6.2 ISA-18.2 Alarm Priorities (Redundant Color + Shape Coding)

| Priority | Severity | Color | Shape Badge | Behavior | Examples |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P1 (Critical / Emergency)** | Life safety / SIS Trip | **Red** (`#E53935`) | Square / Octagon (`■ 1`) | Flashing until Ack; audible horn | `ESD Active`, `PSH Trip`, `LSL Blowby Trip`, `LEL > 60%`, `Fire TSE` |
| **P2 (High)** | Immediate action to avoid trip | **Amber / Orange** (`#FB8C00`) | Triangle Up (`▲ 2`) | Flashing until Ack | `PAH` approaching `PSH`, `LAH` / `LAL`, Compressor High Vibration |
| **P3 (Medium)** | Prompt operational attention | **Yellow** (`#FDD835`) | Diamond (`◆ 3`) | Solid/slow flash | `PT` deviation, `LIC` high output, Oil-in-Water > 29 ppm |
| **P4 (Low / Advisory)** | Awareness / Maintenance | **Cyan / Magenta** (`#26C6DA`) | Circle (`● 4`) | Solid | `SIS Bypass Active`, `Maintenance Mode`, `Mode = Manual` |

### 6.3 4-Level Display Hierarchy
1. **Level 1 — Plant Overview & KPI Dashboard:** Gas export rate (MMSCFD), condensate rate (BPD), produced water rate (BWPD), flare rate, active ESD/SIS status, and live alarm summary bar.
2. **Level 2 — Interactive Process Unit Screen (Main Workspace):** The live schematic of your facility (separators, scrubbers, stabilizer, water treatment, compression, flare) with **Moving Analog Indicators** (bar showing Normal Operating Range + High/Low alarm ticks + live PV pointer) and live valve/pump states.
3. **Level 3 — Detailed Faceplates & Loop Control:** Slide-out right-hand panel whenever you click any controller, valve, pump, compressor, or SIS sensor:
   - `PV`, `SP`, `OP (%)`, Mode (`AUTO` / `MAN` / `CAS`), manual slider, alarm thresholds, embedded 5-minute sparkline trend, and for SIS devices: **Trip Status, Maintenance Override/Bypass (MOS), and Reset/Latch**!
4. **Level 4 — Diagnostics, SAFE Chart & Fault Injection Trainer:**
   - Live **API 14C SAFE Chart (Cause & Effect Matrix)** lighting up in real time as sensors trip and close valves.
   - **Alarm Banner & Chronological Event Log (SOE — Sequence of Events)** with Ack/Reset/Silence.
   - **Scenario / Fault Injector** (e.g., *Blocked Gas Outlet*, *Slug Flow*, *Dump Valve Stuck Open → Gas Blowby*, *Compressor Trip*, *Gas Leak / Fire TSE*) to test API 14C protection layers live!

---

## 7. Natural Gas, Condensate & Produced Water Process Reference

Until you share your exact facility layout, here is the standard U.S. surface production process flow for a gas + condensate + produced water plant (using U.S. oilfield units: **psig, °F, MMSCFD, BPD, BWPD, ppm**):

```mermaid
flowchart LR
    WH["Wellheads / Flowlines\n(SSV, PSH/PSL, Choke)"] --> HDR["Inlet Header\n(FSV, SDV)"]
    HDR --> SEP["HP 3-Phase Separator\n(Gas / Cond / Water)\nPSH, PSL, LSH, LSL, PSV"]

    SEP -->|"Wet Gas"| SCRUB["Gas Scrubber & Dehydration\n(TEG / Filter Coalescer)"]
    SCRUB --> COMP["Gas Compression & Cooling\n(PSH, TSH, VSH, BDV)"]
    COMP --> GEXP["Sales Gas Export\n(FT, BSDV, FSV)"]

    SEP -->|"Raw Condensate"| STAB["Condensate Flash / Stabilizer\n(LIC, TIC, PSH, LSL, PSV)"]
    STAB --> CTANK["Condensate Storage / Export\n(LSH, Pumps, LACT)"]

    SEP -->|"Produced Water"| PW["Produced Water Treatment\n(Hydrocyclone / Skim Tank)\nLSH, LSL, Oil-in-Water ASH"]
    PW --> WDISP["Water Disposal / Injection\n(Pumps, PSH, FSV)"]

    SEP -.->|"PSV / BDV"| FLARE["Flare KO Drum & Flare Stack\n(LSH, Pilots, Thermal Rad)"]
    COMP -.->|"PSV / BDV"| FLARE
    STAB -.->|"PSV / Off-Gas"| FLARE
```

### Typical Operating Envelopes (U.S. Gas/Condensate Facility Baseline)
- **Inlet / HP 3-Phase Separator:** 600–1,200 psig, 80–130°F (separates bulk gas, hydrocarbon condensate, and free produced water via weir/interface control).
- **Gas Conditioning & Compression:** Dewpoint / TEG dehydration (< 7 lb H₂O/MMSCF pipeline spec), scrubber liquid knockout, 1–2 stage compression to sales pipeline pressure (800–1,200 psig), discharge temp limit ~275–300°F (`TSH`).
- **Condensate Stabilization:** LP Flash Drum or Stabilizer Column (50–150 psig, 150–250°F) reducing Reid Vapor Pressure (RVP < 9–12 psia) for safe storage/export.
- **Produced Water System:** Degasser / Hydrocyclone / Skim Tank (0–50 psig), reducing Oil-in-Water (OIW) below U.S. discharge limits (EPA/BSEE monthly avg **≤ 29 mg/L**, daily max **42 mg/L**) or filtering for reinjection.
- **Flare & Blowdown System:** Closed relief header → Flare Knock-Out Drum (with `LSH` & drain pump) → Flare Stack.
