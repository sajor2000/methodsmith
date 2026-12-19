# GATHER Checklist for Reports of Health Estimates

## Contents

- Objectives and funding
- Data inputs
- Data analysis
- Results and discussion

Guidelines for Accurate and Transparent Health Estimates Reporting (GATHER). 18 items for studies that synthesize data from multiple sources to estimate health indicators for populations: total and cause-specific mortality, life expectancy, incidence and prevalence, and health behaviours and exposures, at global, national, or subnational level.

**Primary reference:** Stevens GA, Alkema L, Black RE, Boerma JT, Collins GS, Ezzati M, Grove JT, Hogan DR, Hogan MC, Horton R, Lawn JE, Marusic A, Mathers CD, Murray CJL, Rudan I, Salomon JA, Simpson PJ, Vos T, Welch V; GATHER Working Group. Guidelines for Accurate and Transparent Health Estimates Reporting: the GATHER statement. PLoS Med. 2016;13(6):e1002056. doi:10.1371/journal.pmed.1002056. PMID 27351744. Published jointly in Lancet. 2016;388(10062):e19-e23 (PMID 27371184).

**Source and licence:** Item text is quoted verbatim from Table 1 of the PLoS Med statement (CC BY 4.0, PMC4924581). The item titles and the "What to look for in code/outputs" bullets are methodsmith's own. The published correction (PMID 27504831) changes an author affiliation only.

**Scope:** GATHER was written for studies that combine multiple data sources into population estimates. Its authors state it was not designed for a health indicator reported from a single study or data source for a single period, nor for service-coverage, health-system, or distal-determinant indicators. Compliance is about completeness of reporting, not study quality. Apply it alongside STROBE or RECORD when the paper also reports an observational analysis.

Many items are met in an appendix. Record where each item is reported.

---

## Objectives and funding

### GATHER 1 -- Indicators, populations, and time periods

**Description:** Define the indicator(s), populations (including age, sex, and geographic entities), and time period(s) for which estimates were made.

**What to look for in code/outputs:**
- Methods name each indicator with its definition and units
- Geographic units, age bands, sexes, and calendar years are stated, and match the output tables

### GATHER 2 -- Funding

**Description:** List the funding sources for the work.

**What to look for in code/outputs:**
- Funding statement names each funder and its role

---

## Data inputs

*For all data inputs from multiple sources that are synthesized as part of the study:*

### GATHER 3 -- How data were identified and accessed

**Description:** Describe how the data were identified and how the data were accessed.

**What to look for in code/outputs:**
- Search or request procedure for each source (portal, API, data request), with access dates
- Download or extraction code is versioned

### GATHER 4 -- Inclusion and exclusion criteria

**Description:** Specify the inclusion and exclusion criteria. Identify all ad-hoc exclusions.

**What to look for in code/outputs:**
- Written rules for which sources, areas, years, and records were used
- Every dropped area, year, or indicator is listed with its reason, including any domain dropped after inspection

### GATHER 5 -- Data sources and their characteristics

**Description:** Provide information about all included data sources and their main characteristics. For each data source used, report reference information or contact name/institution, population represented, data collection method, year(s) of data collection, sex and age range, diagnostic criteria or measurement method, and sample size, as relevant.

**What to look for in code/outputs:**
- A source table with one row per input: citation or custodian, population, collection method, years, age and sex range, case definition or measurement, and sample size or event count

### GATHER 6 -- Potentially important biases

**Description:** Identify and describe any categories of input data that have potentially important biases (e.g., based on characteristics listed in item 5).

**What to look for in code/outputs:**
- Known problems per source: incomplete death registration, survey non-response, modelled small-area estimates, misclassified cause of death, numerator and denominator from different sources

---

*For data inputs that contribute to the analysis but were not synthesized as part of the study:*

### GATHER 7 -- Other data inputs

**Description:** Describe and give sources for any other data inputs.

**What to look for in code/outputs:**
- Population denominators, standard populations, boundary files, and covariates are cited with their vintage

---

*For all data inputs:*

### GATHER 8 -- Data inputs in an extractable format

**Description:** Provide all data inputs in a file format from which data can be efficiently extracted (e.g., a spreadsheet rather than a PDF), including all relevant meta-data listed in item 5. For any data inputs that cannot be shared because of ethical or legal reasons, such as third-party ownership, provide a contact name or the name of the institution that retains the right to the data.

**What to look for in code/outputs:**
- Input tables are shared as CSV or similar with a data dictionary
- For restricted inputs, the custodian and the access route are named

---

## Data analysis

### GATHER 9 -- Conceptual overview

**Description:** Provide a conceptual overview of the data analysis method. A diagram may be helpful.

**What to look for in code/outputs:**
- A short plain-language summary or flow diagram from inputs to estimates

### GATHER 10 -- Detailed description of all steps

**Description:** Provide a detailed description of all steps of the analysis, including mathematical formulae. This description should cover, as relevant, data cleaning, data pre-processing, data adjustments and weighting of data sources, and mathematical or statistical model(s).

**What to look for in code/outputs:**
- Formulae for rates, standardization, life tables, and any model
- Cleaning, pooling of years, and adjustments are described in the order the code runs them

### GATHER 11 -- Model evaluation and selection

**Description:** Describe how candidate models were evaluated and how the final model(s) were selected.

**What to look for in code/outputs:**
- Candidate specifications are listed with the criterion used to choose among them
- For a typology: the methods and cluster counts compared and why one was chosen

### GATHER 12 -- Model performance and sensitivity analysis

**Description:** Provide the results of an evaluation of model performance, if done, as well as the results of any relevant sensitivity analysis.

**What to look for in code/outputs:**
- Validation or stability results are reported
- Sensitivity to pooled years, age bands, indicator set, or area unit is shown

### GATHER 13 -- Uncertainty methods

**Description:** Describe methods of calculating uncertainty of the estimates. State which sources of uncertainty were, and were not, accounted for in the uncertainty analysis.

**What to look for in code/outputs:**
- The interval method is named (analytic variance, simulation, posterior)
- Sources left out are stated, for example denominator error or cause-of-death misclassification

### GATHER 14 -- Source code access

**Description:** State how analytic or statistical source code used to generate estimates can be accessed.

**What to look for in code/outputs:**
- Code availability statement with a repository link or access route, and the software versions

---

## Results and discussion

### GATHER 15 -- Estimates in an extractable format

**Description:** Provide published estimates in a file format from which data can be efficiently extracted.

**What to look for in code/outputs:**
- Estimates are released as a table file, not only as figures or a PDF

### GATHER 16 -- Quantitative uncertainty

**Description:** Report a quantitative measure of the uncertainty of the estimates (e.g., uncertainty intervals).

**What to look for in code/outputs:**
- Every reported estimate has an interval in the tables and in the released file

### GATHER 17 -- Interpretation in light of existing evidence

**Description:** Interpret results in light of existing evidence. If updating a previous set of estimates, describe the reasons for changes in estimates.

**What to look for in code/outputs:**
- Comparison with previously published estimates for the same populations
- Reasons for any differences from an earlier release

### GATHER 18 -- Limitations

**Description:** Discuss limitations of the estimates. Include a discussion of any modelling assumptions or data limitations that affect interpretation of the estimates.

**What to look for in code/outputs:**
- Limitations tied to specific assumptions and inputs, not generic statements
