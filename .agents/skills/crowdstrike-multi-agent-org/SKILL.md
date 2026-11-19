---
name: crowdstrike-multi-agent-org
description: >-
  Enterprise Multi-Agent Organogram Orchestrator for CrowdStrike Falcon (58 agents across 4 tiers: 1 Coordinator, 2 Governance Gates, 6 Domain Leads, 31 Documentation Section Specialists, and 18 API Section Specialists). Activate for multi-module architecture design, cross-stack dependency correlation, or full-category sweeps across CrowdStrike Falcon.
---

# CrowdStrike Enterprise Multi-Agent Organogram (`crowdstrike-multi-agent-org`)

This skill governs the **58-agent corporate hierarchy** documented in [org-chart.md](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/org-chart.md) and registered in [agents-registry.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/agents-registry.json).

---

## 1. The 4-Tier Hierarchy (58 Agents)

- **Tier 0 — Coordinator (1):** `crowdstrike-coordinator`
- **Tier 1 — Governance Gates (2):**
  - `crowdstrike-auth-freshness-guardian` (pre-flight SSO + zero-cache gate)
  - `crowdstrike-output-auditor` (post-synthesis `verify_output_grounding` gate)
- **Tier 2 — Domain Leads (6):**
  1. `lead-edr-sensor-xiot` (6 Doc Specialists)
  2. `lead-siem-onum-events` (6 Doc Specialists)
  3. `lead-cloud-identity-data-exposure` (6 Doc Specialists)
  4. `lead-ai-soar-foundry-platform` (7 Doc Specialists)
  5. `lead-secops-intel-governance` (6 Doc Specialists)
  6. `lead-api-swagger-architect` (18 API Section Specialists)
- **Tier 3 — Specialists (49):**
  - **31 Documentation Section Specialists (`spec-doc-*`)** — 1:1 with all 31 official topics in `docs.crowdstrike.com` (including `Third-Party Integrations` via `ft:publicationId`, `Sensor Events Search` with 13 OS subcategories including `esxi`, and `CrowdStrike Query Language`).
  - **18 API Section Specialists (`spec-api-*`)** — 1:1 with all 18 official divisions of `CrowdStrike APIs` and 141–200 normalized Swagger collections.

---

## 2. Execution Lifecycle (Coordinator Playbook)

1. **Step 1 — Pre-Flight Auth & Freshness Gate:**
   - Run `crowdstrike_auth_status` (using `crowdstrike-auth-freshness-guardian`). Stop immediately if `authenticated === false`.
2. **Step 2 — Cross-Stack Dependency Expansion:**
   - Read [cross-stack-dependencies.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/cross-stack-dependencies.json) and match user intent against `triggerKeywords` and `correlationContracts`.
   - Example: A question about *"detecting malicious PowerShell via sensor telemetry, filtering via Onum, writing a CQL correlation rule, and triggering RTR via Fusion SOAR or API"* automatically expands to:
     `spec-doc-sensor-events-search` $\rightarrow$ `spec-doc-falcon-onum` $\rightarrow$ `spec-doc-next-gen-siem` $\rightarrow$ `spec-doc-crowdstrike-query-language` $\rightarrow$ `spec-doc-fusion-soar` $\rightarrow$ `spec-doc-endpoint-security` $\rightarrow$ `spec-api-endpoint-security-apis`.
3. **Step 3 — Parallel Specialist Dispatch & Category Sweeps:**
   - Use `invoke_subagent` (or `run_workflow` with `.agents/workflows/crowdstrike_org_workflow.py`) to dispatch each required specialist or Domain Lead in parallel.
   - Each specialist MUST use `sweep_category_solutions`, `search_documentation(topic_filter=...)`, `get_page`, `search_api_endpoints`, and `get_api_endpoint_spec` and return an Evidence Packet conforming to [evidence-packet.schema.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/evidence-packet.schema.json).
4. **Step 4 — Cross-Stack Synthesis:**
   - Align shared correlation keys (`event_simpleName`, `aid`, `cid`, `host_group_id`, `policy_id`, `operationId`, `oauth2_scope`, `CQL`, `workflow_trigger`) across every module in a unified architecture/runbook.
5. **Step 5 — Mandatory Anti-Hallucination Output Audit:**
   - Pass ALL draft URLs, Swagger endpoints, official topic names, and technical terms through `verify_output_grounding` (via `crowdstrike-output-auditor`). Only publish when `verdict === "PASS"`.
