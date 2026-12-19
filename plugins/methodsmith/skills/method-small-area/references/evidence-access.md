# Evidence access

Use connected MCP servers for literature; never invent a citation, effect size, or guideline item.

- **PubMed MCP** (canonical biomedical metadata). Call by purpose; two servers are common, so match the name on whichever is connected: search (`pubmed_search_articles` or `search_articles`), metadata by PMID (`pubmed_fetch_articles` or `get_article_metadata`), partial reference to PMID (`pubmed_lookup_citation` or `lookup_article_by_citation`), PMID/PMCID/DOI conversion (`pubmed_convert_ids` or `convert_article_ids`), related papers (`pubmed_find_related` or `find_related_articles`), full text (`pubmed_fetch_fulltext`, or `get_copyright_status` then `get_full_text_article` for open PMC). The documented default server (`@cyanheads/pubmed-mcp-server`) also offers `pubmed_lookup_mesh`, `pubmed_spell_check`, `pubmed_europepmc_search`, and `pubmed_format_citations` (a display check, never a substitute for a reference-manager field). Tool names carry the harness's server prefix; with the documented default server in Claude Code they are `mcp__pubmed-mcp-server__pubmed_search_articles`, `mcp__pubmed-mcp-server__pubmed_fetch_articles`, and so on.
- **Paperclip MCP** (full text across papers, preprints, trials, FDA documents): `search` with an explicit `source` (for example `pmc`), `lookup` by DOI/PMID/PMCID, then `cat`, `grep`, `scan`, `map`, or `filter` on the result, and `ask-image` for figures. In Claude Code these are `mcp__paperclip__search`, `mcp__paperclip__lookup`, and so on. The authenticated `paperclip` CLI is the fallback; neither is required.
- **Fallbacks:** without PubMed MCP (or when its calls error), load the `method-pubmed` skill, which owns the NCBI E-utilities fallback; without Paperclip, continue PubMed-only and state the full-text limitation.
- **Rules:** no PHI, patient-level values, or small-cell counts in any query; a search hit is not evidence until the source is read; label every claim at the level read (`abstract`, `full_text`, `figure`, `trial`, `regulatory`, `documentation`); keep PMID/PMCID/DOI, the query string, and the date as provenance; cite PubMed and include DOIs whenever PMC full text is used; lawful full-text access only.

## Sources this skill starts from

Read each source before citing it; these PMIDs are starting points, not a substitute for reading.

| Topic | Source |
|---|---|
| Minimum population for small-area life expectancy; Chiang life table | Eayres and Williams 2004, J Epidemiol Community Health (PMID 14966240) |
| Variance of life expectancy, final-interval term | Silcocks, Jenner and Reza 2001, J Epidemiol Community Health (PMID 11112949) |
| Bayesian random-effects life expectancy for small areas | Jonker et al. 2012, Am J Epidemiol (PMID 23136165) |
| US tract life tables, small populations and zero deaths | Arias et al. 2018, Vital Health Stat 2 (PMID 30312153) |
| Decomposition of a life-expectancy difference | Arriaga 1984, Demography (PMID 6714492) |
| Neighborhood typology from principal components and clustering | Kolak et al. 2020, JAMA Netw Open (PMID 31995211) |
| Latent class neighborhood archetypes | Shariff-Marco et al. 2021, Ann Epidemiol (PMID 33577928) |
| Clustering practice in epidemiological research | Jansen et al. 2026, J Clin Epidemiol (PMID 41679518) |
| Coincidence analysis in health research | Whitaker et al. 2020, Implement Sci (PMID 33308250) |
| Ecological fallacy | Piantadosi, Byar and Green 1988, Am J Epidemiol (PMID 3282433); Pearce 2000, J Epidemiol Community Health (PMID 10814650) |
| Reporting health estimates | GATHER statement, Stevens et al. 2016, PLoS Med (PMID 27351744) |
| Reporting routinely collected data | RECORD statement, Benchimol et al. 2015, PLoS Med (PMID 26440803) |
