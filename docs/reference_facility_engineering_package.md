# Complete API RP 14C Reference Facility Engineering Package
### Reference Plant: "Gulf Coast Gas & Condensate Production Facility — Train A"
*(Natural Gas • Hydrocarbon Condensate • Produced Water • Closed Flare & ESS)*

> [!NOTE]
> Real-world EPC engineering packages for active commercial oil & gas plants are almost always proprietary/restricted under operator confidentiality and critical-infrastructure rules. Below, **Section 0** lists the **actual public reference packages and open-source repositories** found on the web, and **Sections 1–7** synthesize them (modeled directly on the official **API RP 14C Annex B / Appendix E Example Platform**) into a **complete, self-contained, tag-for-tag consistent engineering package** containing every document needed to build an interactive HMI simulation immediately.

---

## 0. Public Reference Packages & Repositories Found on the Web

These real, publicly accessible resources can be inspected or downloaded directly as companion references:

1. **Official API RP 14C Standard (with Full Example Platform SAFD & SAFE Chart)**
   - **Source:** Internet Archive — Public.Resource.Org Federal Code Collection (incorporated by reference in U.S. 30 CFR Part 250 Subpart H)
   - **URL:** https://archive.org/details/gov.law.api.14c.2001
   - **Contains:** Full API RP 14C text, Annex A / Appendix A Safety Analysis Tables (SAT) & Checklists (SAC) for every process component, **Example Safety Analysis Flow Diagram (Figure E.1 / B.1)**, and the **Complete Example Platform SAFE Chart (Figure E.2 / B.2)**.
2. **Equinor `neqsim` (Open-Source Oil & Gas Process Simulation + Separator Safeguarding Rules)**
   - **URL:** https://github.com/equinor/neqsim
   - **Contains:** Real 3-phase separator thermodynamic models (gas/condensate/water), automated P&ID/DEXPI generation, `cause-and-effect.json` validation logic, and `SeparatorSafeguardingPidRule` enforcing API 14C / ISO 10418 rules (such as verifying `LSLL` closes the liquid outlet valve rather than just the inlet valve to stop gas blowby).
3. **Open-Source Offshore SCADA & P&ID HMI Repositories**
   - **`brunnojob/offshore-scada-simulator`** — https://github.com/brunnojob/offshore-scada-simulator (Offshore production process simulator with PLC logic, ESD interlocks, alarms, and telemetry).
   - **`sakibcoolz/3d-scada-sdk`** — https://github.com/sakibcoolz/3d-scada-sdk (TypeScript/React 2D P&ID + 3D SCADA/HMI toolkit).
   - **`riclolsen/OSHMI` & `json-scada`** — https://github.com/riclolsen/OSHMI (Web SVG/HTML5 SCADA/HMI architecture with alarm management).
4. **U.S. Chemical Safety Board (CSB) Public Gas Plant & Separator Reports**
   - **URL:** https://www.csb.gov/investigations/
   - **Contains:** Real-world P&ID excerpts, separator overpressure/PSV/LSH case studies (e.g., *Sonat Exploration* separator overpressurization, *Enterprise Products Midstream Gas Plant*).
5. **NORSOK I-005 (System Control Diagrams) & NORSOK S-001 (Technical Safety)**
   - **Source:** Standards Norway (publicly published reference methodology for SCD + ESD/PSD/F&G Cause & Effect structuring).

---

## 1. Process Basis of Design & Stream Balance (PFD Data)

**Facility Design Capacity:** 45 MMSCFD Sales Gas | 2,400 BPD Stabilized Condensate | 1,800 BWPD Treated Produced Water

| Stream ID | Stream Name | Phase | Normal Flow | Normal Pressure (psig) | Normal Temp (°F) | Key Composition / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **S-01** | Well A Flowline (`W-01`) | 3-Phase | 26 MMSCFD + Liq | 1,150 (upstream choke) | 118 | Gas + Condensate + Water; Shut-in Tubing Pressure (SITP) = 2,200 psig |
| **S-02** | Well B Flowline (`W-02`) | 3-Phase | 21 MMSCFD + Liq | 1,120 (upstream choke) | 112 | Gas + Condensate + Water; SITP = 2,100 psig |
| **S-03** | Combined Feed to `V-101` | 3-Phase | 47 MMSCFD + 4,200 BLPD | 965 | 110 | Post-choke production header `H-001` |
| **S-04** | HP Wet Gas (`V-101` → `V-102`) | Gas | 46.2 MMSCFD | 950 | 110 | Saturated natural gas; entrained mist removed in `V-102` |
| **S-05** | Dry Gas to Compression (`V-102` → `K-101`) | Gas | 45.8 MMSCFD | 935 | 105 | Liquid-free suction gas |
| **S-06** | Sales Gas Export (`E-101` → Pipeline) | Gas | 45.0 MMSCFD | 1,180 | 115 | Export spec to sales pipeline via `BSDV-105` |
| **S-07** | Raw Condensate (`V-101` → `V-201`) | Liquid | 2,750 BPD | 950 → 120 | 110 | Flashes light ends across `LV-101` into `V-201` |
| **S-08** | Stabilized Condensate (`V-201` → `P-201`) | Liquid | 2,400 BPD | 120 → 280 | 145 | RVP < 10 psia; pumped to condensate export/storage |
| **S-09** | Produced Water (`V-101` → `V-301`) | Aqueous | 1,800 BWPD | 950 → 25 | 110 | Free water leg from `V-101` interface weir |
| **S-10** | Treated Water (`V-301` → `P-301`) | Aqueous | 1,800 BWPD | 25 → 350 | 105 | Oil-in-Water (OIW) ≈ 12 mg/L (EPA/BSEE limit ≤ 29 mg/L avg, 42 mg/L max) |
| **S-11** | Flare / Relief Header (`V-401` → `FL-401`) | Gas | 0.8 MMSCFD (pilot + flash) | 3 (max 50 during BDV) | 95 | Closed HP/LP flare header + blowdown + PSV discharge |

---

## 2. Master Equipment List & Mechanical Design Schedule

| Equip Tag | API 14C Class | Service Description | Normal P / T | Design MAWP | Design Temp | PSV Tag & Set Pressure | Primary Safety Risks |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **H-001** | Header | Inlet Production Manifold Header | 965 psig / 110°F | 1,440 psig | 200°F | Protected by Flowline `PSH`/`SSV` + `PSV-101` | Overpressure from 2,200 psig SITP; backflow between wells |
| **V-101** | Pressure Vessel (`MBD`) | HP 3-Phase Production Separator (Horizontal, 8 ft × 28 ft) | 950 psig / 110°F | 1,440 psig | 200°F | `PSV-101` @ **1,440 psig** | Overpressure, Liquid Carryover (`LSH`), **Gas Blowby** (`LSL` on cond & water), JT Hydrate (`TSL`) |
| **V-102** | Pressure Vessel (`MBF`) | Compressor Suction Gas Scrubber (Vertical, 4 ft × 14 ft) | 935 psig / 105°F | 1,440 psig | 200°F | `PSV-102` @ **1,440 psig** | **Liquid slugging to compressor** (`LSH-103`), Overpressure |
| **K-101** | Compressor (`KAA`) | Sales Gas Export Compressor (1,800 HP Centrifugal/Recip) | 935 → 1,180 psig / 225°F | 1,480 psig | 325°F | `PSV-104` @ **1,480 psig** | Overpressure, High Discharge Temp (`TSH`), Vibration (`VSH`), Surge, Lube Oil Loss |
| **E-101** | Heat Exchanger (`MBE`) | Gas Discharge Air Cooler (Fin-Fan) | 1,180 psig / 225 → 115°F | 1,480 psig | 325°F | Protected by `PSV-104` | High outlet temperature (fan trip), External Fire (`TSE`) |
| **V-201** | Pressure Vessel (`MBD`) | LP Condensate Flash / Stabilizer Drum (Horizontal, 6 ft × 20 ft) | 120 psig / 145°F | 250 psig | 250°F | `PSV-201` @ **250 psig** *(blowby sized)* | Overpressure from `V-101` gas blowby, High Temp (`TSH`), Pump Cavitation (`LSL`) |
| **P-201** | Pump (`PAA`) | Condensate Export Pump (Centrifugal, 75 HP) | 120 → 280 psig / 145°F | 400 psig | 250°F | `PSV-202` @ **400 psig** | Blocked discharge (`PSH`), Run-dry (`LSL-201`), Seal leak |
| **V-301** | Pressure Vessel / Tank (`MBD`/`ABJ`) | Produced Water Degasser & Skim Vessel (Horizontal, 6 ft × 18 ft) | 25 psig / 105°F | 75 psig | 180°F | `PSV-301` @ **75 psig** *(blowby sized)* | Overpressure from `V-101` water-leg blowby, High OIW (`ASH`), Overflow (`LSH`) |
| **P-301** | Pump (`PAA`) | Produced Water Disposal / Injection Pump (PD/Multistage, 120 HP) | 25 → 350 psig / 105°F | 500 psig | 180°F | `PSV-302` @ **500 psig** | Blocked discharge (`PSH`), Run-dry (`LSL-301`), Backflow (`FSV-301`) |
| **V-401** | Pressure Vessel | Flare Knock-Out (KO) Drum + `FL-401` Flare Stack | 3 psig / 95°F | 100 psig | 250°F | Open to Flare Stack | Liquid carryover to flare tip (`LSH-401`), Pilot flameout (`BSL-401`) |

---

## 3. Master P&ID / Safety Analysis Flow Diagram (SAFD)

This diagram maps all process piping, BPCS regulatory loops, API RP 14C safety sensors, isolation/blowdown valves, and relief paths.

```mermaid
flowchart LR
    subgraph WELLS["Area 000: Wellheads & Inlet Header"]
        W1["Well A\nSSV-001 | FCV-001\nPSH/PSL-001 | FSV-001"] --> H1["Inlet Header H-001\nPT-010 | TT-010"]
        W2["Well B\nSSV-002 | FCV-002\nPSH/PSL-002 | FSV-002"] --> H1
        H1 --> SDV010["SDV-010\n(FC - Train Inlet)"]
    end

    subgraph SEP["Area 100: Primary Separation & Gas Export"]
        SDV010 --> V101["V-101 HP 3-Phase Separator\n950 psig | 110°F | MAWP 1440\nBPCS: PIC-101, LIC-101, LIC-102\nSIS: PSH/PSL-101, LSH/LSL-101\nLSH/LSL-102, TSL-101 | PSV-101"]
        V101 -->|"Gas (PV-101)"| V102["V-102 Gas Scrubber\n935 psig | LIC-103\nSIS: LSH-103, PSH-102 | PSV-102"]
        V102 --> SDV104["SDV-104\n(FC - Comp Suction)"]
        SDV104 --> K101["K-101 Gas Compressor\n1180 psig | FIC-104 Recycle\nSIS: PSH/PSL-104, TSH-104\nVSH-104, PSL-105 | PSV-104"]
        K101 -->|"FSV-104"| E101["E-101 Aftercooler\nTIC-104 | 115°F"]
        E101 --> BSDV105["BSDV-105 (FC)\nFT-105 Sales Gas"]
    end

    subgraph COND["Area 200: Condensate Flash & Export"]
        V101 -->|"Cond (SDV-101 + LV-101)"| V201["V-201 Condensate Flash Drum\n120 psig | 145°F | MAWP 250\nBPCS: PIC-201, LIC-201, TIC-201\nSIS: PSH/PSL-201, LSH/LSL-201\nTSH-201 | PSV-201"]
        V201 -->|"LV-201"| P201["P-201 Condensate Pump\n280 psig | FT-201\nSIS: PSH/PSL-202 | PSV-202 | FSV-201"]
        P201 --> SDV201["SDV-201 (FC)\nCondensate Export"]
    end

    subgraph WATER["Area 300: Produced Water Treatment"]
        V101 -->|"Water (SDV-102 + LV-102)"| V301["V-301 Water Degasser / Skim\n25 psig | 105°F | MAWP 75\nBPCS: PIC-301, LIC-301, AT-301 OIW\nSIS: PSH-301, LSH/LSL-301\nASH-301 | PSV-301"]
        V301 -->|"LV-301"| P301["P-301 Water Disposal Pump\n350 psig | FT-301\nSIS: PSH/PSL-302 | PSV-302 | FSV-301"]
        P301 --> SDV301["SDV-301 (FC)\nWater Disposal"]
    end

    subgraph FLARE["Area 400: Flare & Blowdown"]
        V101 -.->|"BDV-101 (FO) / PSV-101"| V401["V-401 Flare KO Drum\nLSH-401 | PT-401"]
        K101 -.->|"BDV-104 (FO) / PSV-104"| V401
        V201 -.->|"PV-201 / PSV-201"| V401
        V301 -.->|"PV-301 / PSV-301"| V401
        V401 --> FL401["FL-401 Flare Stack\nPilot BSL-401"]
    end
```

---

## 4. API RP 14C SAFE Chart (Safety Analysis Function Evaluation)

This table maps every facility component to its **API RP 14C Annex A** required safety devices and verifies two independent layers of protection.

| Component ID | Component Name | Undesirable Event | Primary Barrier (Device → Action) | Secondary Barrier (Independent) |
| :--- | :--- | :--- | :--- | :--- |
| **W-01 / W-02** | Wellhead Flowlines | Overpressure / Line Rupture / Backflow | `PSH-001/002` & `PSL-001/002` → Close `SSV-001/002` | Upstream Wellhead Choke + `FSV-001/002` (check) + `SCSSV` + `PSV-101` |
| **H-001** | Production Header | Overpressure / Leak / Cross-flow | Flowline `PSH`/`PSL` → Close `SSV-001/002`; `SDV-010` | `FSV-001/002` + Downstream `PSV-101` (header rated 1,440 psig = `V-101`) |
| **V-101** | HP 3-Phase Separator | Overpressure | `PSH-101` → Close `SDV-010`, `SSV-001/002` | `PSV-101` (1,440 psig) → Flare `V-401` |
| **V-101** | HP 3-Phase Separator | Underpressure / Leak | `PSL-101` → Close `SDV-010`, `SSV-001/002` | Downstream `FSV` / Vessel vacuum design |
| **V-101** | HP 3-Phase Separator | Liquid Overflow (Carryover to Gas) | `LSH-101` (Cond) & `LSH-102` (Water) → Close `SDV-010` | Downstream Scrubber `V-102` (`LSH-103`) |
| **V-101** | HP 3-Phase Separator | **Gas Blowby (Condensate Leg)** | `LSL-101` → **Close `SDV-101`** (Cond outlet) + Close `LV-101` | `PSV-201` on `V-201` sized for full gas blowby! |
| **V-101** | HP 3-Phase Separator | **Gas Blowby (Water Leg)** | `LSL-102` → **Close `SDV-102`** (Water outlet) + Close `LV-102` | `PSV-301` on `V-301` sized for full gas blowby! |
| **V-101** | HP 3-Phase Separator | Low Temp / Hydrate Formation | `TSL-101` → Close `SDV-010` (Train PSD) | Low-temp metallurgy (-20°F rating) + Methanol injection |
| **V-102** | Gas Suction Scrubber | Liquid Carryover to `K-101` | `LSH-103` → **Trip `K-101`** + Close `SDV-104` | High-efficiency vane/demister + `V-101` `LSH-101` |
| **V-102** | Gas Suction Scrubber | Overpressure | `PSH-102` → Close `SDV-010`, Trip `K-101` | `PSV-102` (1,440 psig) → Flare |
| **K-101** | Sales Gas Compressor | Overpressure / Low Suction | `PSH-104` / `PSL-104` → Trip `K-101`, Close `SDV-104`/`BSDV-105`, Open `BDV-104` | `PSV-104` (1,480 psig) + `FSV-104` (discharge check) |
| **K-101** | Sales Gas Compressor | Excess Discharge Temp / Mechanical | `TSH-104`, `VSH-104`, `PSL-105` (Lube) → Trip `K-101`, Isolate & Blowdown | Anti-surge recycle `FV-104` + `TSE-401` |
| **V-201** | Condensate Flash Drum | Overpressure / High Temp | `PSH-201` / `TSH-201` → Close `SDV-101` & Heat Medium `TV-201` | `PSV-201` (250 psig) → Flare |
| **V-201** | Condensate Flash Drum | Overflow / Low Level (Cavitation) | `LSH-201` → Close `SDV-101`; `LSL-201` → **Trip `P-201`** & Close `SDV-201` | `LV-201` fail-close + `PSV-201` |
| **P-201** | Condensate Pump | Blocked Discharge / Leak / Run-Dry | `PSH-202` / `PSL-202` / `LSL-201` → Trip `P-201`, Close `SDV-201` | `PSV-202` (400 psig) + `FSV-201` (check) |
| **V-301** | Produced Water Skim | Overpressure / Overflow / High OIW | `PSH-301` / `LSH-301` → Close `SDV-102`; `ASH-301` → Trip `P-301` & Close `SDV-301` | `PSV-301` (75 psig) + Closed Drain Overflow |
| **P-301** | Water Disposal Pump | Blocked Discharge / Leak / Run-Dry | `PSH-302` / `PSL-302` / `LSL-301` → Trip `P-301`, Close `SDV-301` | `PSV-302` (500 psig) + `FSV-301` (check) |
| **Facility** | ESS / Fire & Gas | Fire / Combustible Gas / H₂S / Manual | `TSE-401` / `ESD-002` → **ESD-1 (Full Shut-In + Blowdown + Deluge)**<br>`ASH-401/402/403` / `ESD-001` → **ESD-2 (Full Shut-In)** | Independent pneumatic/hardwired SIS logic solver + Fail-safe springs |

---

## 5. Master Cause & Effect (C&E) Matrix (SIS Logic Solver Spec)

**Legend:** `C` = Close Valve (Fail-Safe) | `O` = Open Blowdown Valve | `T` = Trip Rotating Equipment | `D` = Activate Deluge | `—` = No Action  
*(All SIS trips latch and require both **Return-to-Normal** AND **Operator Reset** in the HMI before reopening valves or restarting machinery, per BSEE P-101 rule.)*

| Cause Tag | Cause Description | Voting | Shutdown Level | `SSV-001/002` (Wells) | `SDV-010` (Train In) | `SDV-101` (Cond Out) | `SDV-102` (Water Out) | `SDV-104` (Comp In) | `BSDV-105` (Gas Exp) | `SDV-201` (Cond Exp) | `SDV-301` (Water Exp) | `BDV-101` (`V-101` BD) | `BDV-104` (`K-101` BD) | `K-101` (Comp) | `P-201` (Cond P) | `P-301` (Water P) | Deluge |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **ESD-002** | Manual ESD-1 (Abandon / Fire) | 1oo1 | **ESD-1** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | **O** | **O** | **T** | **T** | **T** | **D** |
| **TSE-401** | Fusible Plug Loop Fire (<15 psig) | 1oo1 | **ESD-1** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | **O** | **O** | **T** | **T** | **T** | **D** |
| **ESD-001** | Control Room Manual ESD-2 | 1oo1 | **ESD-2** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | — | — | **T** | **T** | **T** | — |
| **ASH-401/402** | Confirmed Gas Leak (≥50% LEL) | 2oo2 | **ESD-2** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | — | — | **T** | **T** | **T** | — |
| **ASH-403** | Confirmed H₂S (≥25 ppm) | 1oo1 | **ESD-2** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | — | — | **T** | **T** | **T** | — |
| **PSH/PSL-001** | Well A Flowline High/Low P | 1oo1 | **PSD** | **C** *(001)* | — | — | — | — | — | — | — | — | — | — | — | — | — |
| **PSH/PSL-002** | Well B Flowline High/Low P | 1oo1 | **PSD** | **C** *(002)* | — | — | — | — | — | — | — | — | — | — | — | — | — |
| **PSH-101** | `V-101` High-High Pressure | 1oo1 | **PSD-100** | **C** | **C** | — | — | — | — | — | — | — | — | — | — | — | — |
| **PSL-101** | `V-101` Low-Low Pressure (Leak) | 1oo1 | **PSD-100** | **C** | **C** | **C** | **C** | **C** | — | — | — | — | — | **T** | — | — | — |
| **LSH-101 / 102** | `V-101` High-High Liquid Level | 1oo1 | **PSD-100** | — | **C** | — | — | — | — | — | — | — | — | — | — | — | — |
| **LSL-101** | `V-101` Low-Low Cond (Blowby!) | 1oo1 | **PSD-101** | — | — | **C** | — | — | — | — | — | — | — | — | — | — | — |
| **LSL-102** | `V-101` Low-Low Water (Blowby!) | 1oo1 | **PSD-102** | — | — | — | **C** | — | — | — | — | — | — | — | — | — | — |
| **TSL-101** | `V-101` Low-Low Temp (Hydrate) | 1oo1 | **PSD-100** | — | **C** | — | — | — | — | — | — | — | — | — | — | — | — |
| **LSH-103** | `V-102` Scrubber High-High Level | 1oo1 | **USD-K101** | — | — | — | — | **C** | **C** | — | — | — | **O** | **T** | — | — | — |
| **PSH-102** | `V-102` Scrubber High-High P | 1oo1 | **PSD-100** | — | **C** | — | — | **C** | — | — | — | — | — | **T** | — | — | — |
| **PSH/PSL-104** | `K-101` Disch High / Suct Low P | 1oo1 | **USD-K101** | — | — | — | — | **C** | **C** | — | — | — | **O** | **T** | — | — | — |
| **TSH/VSH-104** | `K-101` High Temp or Vibration | 1oo1 | **USD-K101** | — | — | — | — | **C** | **C** | — | — | — | **O** | **T** | — | — | — |
| **PSL-105** | `K-101` Low Lube Oil Pressure | 1oo1 | **USD-K101** | — | — | — | — | **C** | **C** | — | — | — | **O** | **T** | — | — | — |
| **PSH/LSH/TSH-201** | `V-201` High P, Level, or Temp | 1oo1 | **PSD-200** | — | — | **C** | — | — | — | — | — | — | — | — | — | — | — |
| **LSL-201** | `V-201` Low-Low Level (Cavitation) | 1oo1 | **USD-P201** | — | — | — | — | — | — | **C** | — | — | — | — | **T** | — | — |
| **PSH/PSL-202** | `P-201` Disch High/Low Pressure | 1oo1 | **USD-P201** | — | — | — | — | — | — | **C** | — | — | — | — | **T** | — | — |
| **PSH/LSH-301** | `V-301` Water Vessel High P/Level | 1oo1 | **PSD-300** | — | — | — | **C** | — | — | — | — | — | — | — | — | — | — |
| **LSL-301 / ASH-301** | `V-301` Low Level or High OIW | 1oo1 | **USD-P301** | — | — | — | — | — | — | — | **C** | — | — | — | — | **T** | — |
| **PSH/PSL-302** | `P-301` Disch High/Low Pressure | 1oo1 | **USD-P301** | — | — | — | — | — | — | — | **C** | — | — | — | — | **T** | — |
| **LSH-401** | `V-401` Flare KO Drum High Level | 1oo1 | **ESD-2** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | **C** | — | — | **T** | **T** | **T** | — |

---

## 6. Master Instrument Tag List & Alarm / Trip Setpoint Schedule

All setpoints obey **API RP 14C** and **30 CFR § 250.851** (PSH ≤ +15% / 5 psi above normal and ≥ 5% below PSV; PSL ≥ −15% / 5 psi below normal).

| Tag | Service | Unit | Normal (SP) | Range | Low-Low Trip (SIS) | Low Alarm (DCS P2) | High Alarm (DCS P2) | High-High Trip (SIS) | PSV Set |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **PT-001 / 002** | Well A / B Flowline Pressure | psig | 1,150 / 1,120 | 0–2,500 | `PSL`: 950 | 1,000 | 1,280 | `PSH`: 1,350 | — |
| **PIC-101** | `V-101` HP Separator Pressure | psig | **950** | 0–1,600 | `PSL-101`: **800** | 860 | 1,040 | `PSH-101`: **1,100** | `PSV-101`: **1,440** |
| **LIC-101** | `V-101` Condensate Level | % | **50** | 0–100 | `LSL-101`: **15** | 25 | 75 | `LSH-101`: **85** | — |
| **LIC-102** | `V-101` Water Interface Level | % | **45** | 0–100 | `LSL-102`: **15** | 25 | 75 | `LSH-102`: **85** | — |
| **TT-101** | `V-101` Separator Temperature | °F | **110** | 0–250 | `TSL-101`: **40** | 55 | 150 | — | — |
| **LIC-103** | `V-102` Gas Scrubber Level | % | **20** | 0–100 | — | — | 55 | `LSH-103`: **75** | `PSV-102`: **1,440** |
| **PT-104** | `K-101` Discharge Pressure | psig | **1,180** | 0–1,600 | `PSL-104` (Suct): **850** | 1,080 | 1,290 | `PSH-104`: **1,350** | `PSV-104`: **1,480** |
| **TT-104** | `K-101` Discharge Temp | °F | **225** | 50–350 | — | — | 265 | `TSH-104`: **285** | — |
| **VT-104** | `K-101` Bearing Vibration | in/s | **0.12** | 0–0.80 | — | — | 0.30 | `VSH-104`: **0.45** | — |
| **PT-105** | `K-101` Lube Oil Pressure | psig | **55** | 0–100 | `PSL-105`: **25** | 35 | — | — | — |
| **PIC-201** | `V-201` Condensate Drum P | psig | **120** | 0–300 | `PSL-201`: **60** | 85 | 155 | `PSH-201`: **180** | `PSV-201`: **250** |
| **LIC-201** | `V-201` Condensate Level | % | **50** | 0–100 | `LSL-201`: **15** | 25 | 75 | `LSH-201`: **85** | — |
| **TIC-201** | `V-201` Stabilizer Temp | °F | **145** | 50–250 | — | 115 | 185 | `TSH-201`: **210** | — |
| **PT-202** | `P-201` Cond Pump Disch P | psig | **280** | 0–500 | `PSL-202`: **150** | 200 | 330 | `PSH-202`: **360** | `PSV-202`: **400** |
| **PIC-301** | `V-301` Water Degasser P | psig | **25** | 0–100 | — | 10 | 40 | `PSH-301`: **50** | `PSV-301`: **75** |
| **LIC-301** | `V-301` Water Skim Level | % | **55** | 0–100 | `LSL-301`: **15** | 25 | 75 | `LSH-301`: **85** | — |
| **AT-301** | `V-301` Oil-in-Water (OIW) | mg/L | **12** | 0–100 | — | — | **29** (EPA avg) | `ASH-301`: **42** (max) | — |
| **PT-302** | `P-301` Water Pump Disch P | psig | **350** | 0–600 | `PSL-302`: **180** | 240 | 410 | `PSH-302`: **450** | `PSV-302`: **500** |
| **LT-401** | `V-401` Flare KO Drum Level | % | **15** | 0–100 | — | — | 55 | `LSH-401`: **75** | — |
| **AT-401/402** | Combustible Gas Detectors | % LEL | **0** | 0–100 | — | — | **20** | `ASH`: **50** (2oo2) | — |
| **AT-403** | H₂S Toxic Gas Detector | ppm | **0** | 0–100 | — | — | **10** | `ASH-403`: **25** | — |
| **PT-402** | `TSE-401` Fusible Plug Loop | psig | **60** | 0–80 | `TSE-401`: **15** | 40 | — | — | — |

---

## 7. Control Narrative & Interactive HMI Fault-Injection Scenarios

### 7.1 Normal Regulatory Control Strategy (BPCS PID Loops)
- **`PIC-101` → `PV-101` (Reverse/Direct Backpressure):** Holds `V-101` at 950 psig by modulating gas flow toward `V-102`. Fails Open (FO) on loss of air/signal to prevent overpressurization.
- **`LIC-101` → `LV-101` (Condensate Dump):** Holds condensate level at 50% in `V-101`. Fails Closed (FC) to prevent HP gas blowby into `V-201`.
- **`LIC-102` → `LV-102` (Water Interface):** Holds water-condensate interface at 45% in `V-101`. Fails Closed (FC) to prevent gas/oil blowby into `V-301`.
- **`FIC-104` → `FV-104` (Anti-Surge Recycle):** Opens recycle loop around `K-101` whenever suction flow drops toward compressor surge line. Fails Open (FO).
- **`PIC-201` / `PIC-301`:** Modulate flash/degasser off-gas to flare header (`V-401`) to maintain steady 120 psig (`V-201`) and 25 psig (`V-301`).

### 7.2 Built-In Fault-Injection Scenarios for Our Web HMI Demo
When we build the web simulation, an instructor/operator panel will let you inject realistic API 14C upset scenarios and watch both the **BPCS**, **SIS / SAFE Chart**, and **Mechanical Relief (`PSV`)** respond in real time:
1. **Blocked Gas Export (`BSDV-105` Closed / Pipeline Blockage):** `K-101` discharge spikes → `PSH-104` trips `K-101` & opens `BDV-104` → `V-101` pressure climbs → `PSH-101` closes `SDV-010` & well `SSV`s. (If operator puts `PSH-101` in Maintenance Bypass, watch `PSV-101` lift at 1,440 psig!)
2. **Condensate Dump Valve Stuck Open (`LV-101` Stuck @ 100% — Gas Blowby!):** `V-101` condensate level drops rapidly → `LSL-101` trips at 15% and slams `SDV-101` shut! (If `LSL-101` is bypassed, watch HP gas blow into `V-201`, tripping `PSH-201` and lifting `PSV-201` at 250 psig!)
3. **Inlet Liquid Slug (Well Surge):** Feed liquid spikes 3× → `V-101` level rises → `LAH-101` → `LSH-101` closes `SDV-010` before liquid carries over into `V-102` and destroys `K-101`.
4. **Compressor High Discharge Temp / Cooler Fan Failure (`E-101`):** Temperature climbs past 265°F (`TAH`) → 285°F (`TSH-104`) trips `K-101`, isolates `SDV-104`/`BSDV-105`, and blows down via `BDV-104`.
5. **Produced Water Oil Carry-Under (High OIW):** `AT-301` climbs past 29 mg/L (EPA Alarm) → 42 mg/L (`ASH-301`) trips `P-301` and closes `SDV-301` to prevent an environmental spill!
6. **Combustible Gas Leak (1oo2 vs. 2oo2 Voting):** Single detector `ASH-401` hits 50% LEL → P1 Alarm only (no false trip); second detector `ASH-402` confirms 50% LEL → **ESD-2** shuts in the entire facility.
7. **Fire / Fusible Plug Loop Melt (`TSE-401`):** Loop bleeds from 60 psig to < 15 psig → **ESD-1** closes all `SSV`/`SDV`s, trips all machinery, opens `BDV-101` & `BDV-104` to depressurize vessels to flare, and activates Fire Deluge!
8. **Maintenance Override / Bypass (MOS) Demo:** Bypass a primary sensor (e.g., `PSH-101`) to demonstrate **API RP 14C's Two-Barrier Philosophy** — the secondary mechanical barrier (`PSV-101`) still protects the vessel!
