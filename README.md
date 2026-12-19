# API RP 14C — Natural Gas, Condensate & Produced Water HMI Simulator (v1)

An interactive, real-time web **High-Performance HMI (HPHMI)** and **Safety Instrumented System (SIS)** simulator engineered to U.S. Oil & Gas standards:

- **API RP 14C (8th Ed.)** & **BSEE 30 CFR Part 250 Subpart H** (Two-barrier protection, SAT/SAC/SAFE Chart, PSH/PSL/LSH/LSL/TSH/VSH/ASH/TSE, SSV/SDV/BDV/PSV, latching resets, Maintenance Override / Bypass)
- **ANSI/ISA-5.1** (Instrumentation tagging and P&ID symbology)
- **ANSI/ISA-101.01 & API RP 1165** (Grayscale-first High-Performance HMI, 4-level display hierarchy, moving analog indicators, faceplates, dark & daylight control room palettes)
- **ANSI/ISA-18.2 & API RP 1167** (4-tier alarm priorities with redundant color + geometric shape coding, alarm acknowledgement, Sequence of Events historian)

## Facility Process Scope (Train A)
- **Area 000 — Wellheads & Inlet Header:** Wells A & B (`SSV-001/002`, `FCV-001/002`, `PSH/PSL-001/002`) → Header `H-001` → `SDV-010`
- **Area 100 — Primary Separation & Gas Export:** HP 3-Phase Separator `V-101` (950 psig) → Gas Scrubber `V-102` → Sales Gas Compressor `K-101` & Aftercooler `E-101` → Sales Export (`BSDV-105`)
- **Area 200 — Condensate Flash & Export:** LP Flash / Stabilizer `V-201` (120 psig) → Condensate Export Pump `P-201` → `SDV-201`
- **Area 300 — Produced Water Treatment:** Degasser / Skim Vessel `V-301` (25 psig, Oil-in-Water `AT-301`) → Disposal Pump `P-301` → `SDV-301`
- **Area 400 — Flare & ESS / Fire & Gas:** Flare KO Drum `V-401`, Flare Stack `FL-401`, `BDV-101`/`BDV-104`, `ASH-401/402` (2oo2 LEL), `ASH-403` (H2S), `TSE-401` (Fusible Plug Loop), Manual `ESD-001` (Level 2) & `ESD-002` (Level 1 Blowdown + Deluge)

## Engineering Documentation
- `docs/api14c_hmi_research_dossier.md` — U.S. Oil & Gas & API RP 14C standards reference
- `docs/reference_facility_engineering_package.md` — PFD stream balance, Equipment List, Master P&ID/SAFD, API 14C SAFE Chart, Cause & Effect Matrix, Setpoint Schedule, and Control Narrative

## Quick Start
```bash
npm install
npm run dev
```
