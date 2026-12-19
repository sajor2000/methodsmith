# Evidence access

Use connected MCP servers for literature; never invent a citation, effect size, or guideline item.

- **PubMed MCP** (canonical biomedical metadata). Call by purpose; two servers are common, so match the name on whichever is connected: search (`pubmed_search_articles` or `search_articles`), metadata by PMID (`pubmed_fetch_articles` or `get_article_metadata`), partial reference to PMID (`pubmed_lookup_citation` or `lookup_article_by_citation`), PMID/PMCID/DOI conversion (`pubmed_convert_ids` or `convert_article_ids`), related papers (`pubmed_find_related` or `find_related_articles`), full text (`pubmed_fetch_fulltext`, or `get_copyright_status` then `get_full_text_article` for open PMC). Tool names carry the harness's server prefix.
- **Paperclip MCP** (full text): `search`, `lookup`, `cat`, `grep` when deeper quotes are needed; still store PMID and abstract in `literature` for snippet checks when the quote comes from the abstract.
- **Fallbacks:** load the `method-pubmed` skill when PubMed MCP is unavailable.
- **Rules:** no PHI in queries; store abstracts in `literature` before citing snippets in `findings`; label evidence level read (`abstract` vs `full_text`).
- **MCP egress (every mode):** send PubMed, Paperclip, and other MCP or web tools only search terms, MeSH terms, PMIDs, DOIs, and titles — never data values, identifiers, row text, or data files. Endpoint approval does not cover third-party services. The same ban applies to text written into `findings.evidence` and `analysis_log.description`.