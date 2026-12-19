# Fabric Semantic Models

Semantic-model behavior can diverge from Lakehouse data, security intent, and expected query mode without visible errors.

- **Use for:** A task involves Direct Lake, DAX, RLS/OLS, a Power BI semantic model, semantic-link, or sempy.
- **Output:** A documented model contract covering source tables, grain, relationships, query mode, security assumptions, and validation checks.
- **Ask only if:** The intended model mode, effective identity, or security boundary is not evidenced.
- **Do not do:** Do not claim a security policy is enforced based solely on its definition; do not publish, refresh, or alter production models without authorization.

## Workflow

1. Record the source Lakehouse/Warehouse tables, grain, surrogate keys, relationships, and refresh/framing expectation.
2. Confirm the table storage mode before writing DAX or diagnostics: Direct Lake on OneLake, Direct Lake on SQL analytics endpoint, DirectQuery, Import, or a mixed design. Prefer Direct Lake on OneLake for new models. It never falls back to DirectQuery; a query that cannot stay in memory fails instead.
3. Treat query-mode fallback (Direct Lake on SQL analytics endpoint only), stale metadata, unframed Delta changes, and capacity guardrail breaches as evidence to investigate, not as reasons to substitute cached results.
4. Validate RLS/OLS using an effective test identity with the intended workspace role. State whether security is defined in the semantic model or at the SQL analytics endpoint, and scope the behavior to the flavor. Direct Lake on SQL analytics endpoint: endpoint RLS causes DirectQuery fallback when fallback is enabled and a query error when it is disabled, and endpoint OLS/CLS can cause a query error when the querying identity is denied permission (an authorized identity is not an error); record the configured Direct Lake behavior setting and the observed outcome. Direct Lake on OneLake: endpoint RLS is neither enforced nor a fallback trigger, and a query that cannot stay in memory fails, so do not rely on endpoint RLS to protect rows. Document privileged-role exceptions rather than asserting universal enforcement.
5. Check that calculated logic belongs at the correct layer: upstream transformation, DAX measure, or governed model artifact.
6. Run reconciliation checks from source rows to model totals and subgroup outputs before a research, quality, or operational claim is released.

## Review gates

- State the semantic model's data currency and refresh/framing evidence.
- State the storage mode the validation ran in (Direct Lake, a fallback query mode, DirectQuery, or Import). For a Direct Lake model also state its flavor. For Direct Lake on SQL analytics endpoint, state the configured fallback setting (`DirectLakeBehavior`); for Direct Lake on OneLake, record that fallback is unsupported (it runs in `DirectLakeOnly` mode) rather than requesting a setting. Omit the flavor for other modes.
- Keep patient-level detail and sensitive columns governed at the data and model layers; do not export them merely to debug a visual.
