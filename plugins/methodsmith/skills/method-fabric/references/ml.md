# Fabric ML

Fabric ML tracking, registry, scoring, and platform execution settings can make model evidence incomplete or non-reproducible.

- **Use for:** A Fabric project uses MLflow, an Experiment, registered models, PREDICT, distributed scoring, SynapseML, AI functions, or Azure AI Foundry models, agents, evaluations, or fine-tuning.
- **Output:** A model-execution contract with data split, outcome horizon, tracking evidence, signature/schema, evaluation, and deployment boundary.
- **Ask only if:** The prediction target, time zero, scoring destination, or deployment authorization is unresolved, or a Foundry resource, project, region, or data-class permission needed before submission is missing.
- **Do not do:** Do not register, deploy, or score a model on production data without authorization; do not present a generic AUC as a dynamic-survival evaluation.

## Workflow

1. For a new or materially extended Fabric notebook, load the `method-notebook-standards` skill before creating cells.
2. Load the `method-plan` skill to record the estimand or prediction target, cohort grain, index time, outcome horizon, split strategy, and success criteria.
3. Verify tracking configuration before training: set the experiment explicitly, and treat autologging as a supplement, not the record. Record experiment name, run identifier, environment, data version, feature definition, and evaluation artifact.
4. Validate model input schema and signature before registration or batch scoring. Stop on a mismatch rather than silently filling or dropping features.
5. Load the `method-data-qa` skill and conduct leakage review before training; preserve temporal and person-level separation.
6. For survival or dynamic decision work, load the `method-review` skill for censoring-aware, horizon-specific time-dependent AUC and calibration review.
7. Treat endpoint creation, model registration, and batch writes as external actions that require explicit user authorization.

## Guardrails

- Keep secrets and service identities outside notebooks and experiment parameters.
- Separate experiment tracking from approval to deploy.
- Report failed runs, missing metrics, and incompatible signatures directly; never manufacture a fallback score.

## Azure AI Foundry boundary

Adapted from Microsoft's `azure-skills` guidance (MIT). Microsoft's own skills and the Azure and Foundry MCP servers cover deployment mechanics; if they are installed, use them for execution and keep these gates.

- Sending data to a Foundry model, agent, evaluation, or fine-tuning job is data egress. Require an authorized, declared destination (resource, project, region) and confirmation that the data class is permitted there. Never send patient-level data, or a prompt, trace, or training file derived from it, to an undeclared endpoint.
- Verify the project endpoint and resource before submitting work; a job sent to the wrong resource can succeed through the API and be invisible in the intended project.
- Use managed identity or workload identity with least-privilege Azure RBAC in shared or production runs. Use `DefaultAzureCredential` only for local development. Never place keys or connection strings in notebooks, prompts, or tracked files.
- Treat model deployment, quota or capacity requests, role assignments, fine-tuning submissions, and agent deployment as external actions that need explicit authorization, like registration and scoring above.
- Evaluation datasets harvested from production traces inherit the sensitivity of the traces. Record lineage, and review for patient-level content before saving or sharing a dataset.
- Content-safety filters can block text-dense clinical records at deployment or inference. Report the block and stop; do not strip or alter source records to get past it without recording the change.
- A provisioning status of "Succeeded" does not prove a deployment is serving. Check a bounded, non-production probe call before relying on it.
- LLM-judge or grader scores are measurement instruments. Calibrate against labeled cases and report agreement before using them as outcomes.
