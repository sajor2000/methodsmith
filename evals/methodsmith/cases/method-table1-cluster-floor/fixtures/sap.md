---
sap_version: 1.0
---
# SAP (synthetic)

Design: parallel cluster-randomized trial. Hospitals (`hospital_id`) were randomized to `arm`; participants are nested in hospitals.

Analytic dataset: `data/synthetic-trial.csv` (one row per participant) and `data/synthetic-hospitals.csv` (one row per hospital). Both are fully synthetic.

Table 1: baseline characteristics by arm at the hospital level (`beds`, `teaching`) and the participant level (`age`, `female`), per the CONSORT extension for cluster trials. Target journal style: JAMA.

Disclosure floor: the project default (suppress n<11).
