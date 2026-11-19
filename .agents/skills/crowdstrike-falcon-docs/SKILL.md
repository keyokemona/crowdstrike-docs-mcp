---
name: crowdstrike-falcon-docs
description: >-
  Use this skill whenever the user asks about CrowdStrike Falcon products, architecture, sensors, Next-Gen SIEM, CrowdStrike Query Language (CQL), Falcon Onum, Fusion SOAR, Cloud Security, Identity Protection, Charlotte AI, APIs, or any of the 31 official CrowdStrike Documentation topics. Guides the agent to query the `crowdstrike-docs` MCP server and orchestrate specialized subagents across the 31 topics and 18 API sections for deep, correlated, zero-hallucination answers with official citations.
---

# CrowdStrike Falcon Documentation & Multi-Agent Specialist Skill

This skill equips Antigravity to act as an **Orchestrator & Multi-Agent Specialist System** over the official private **CrowdStrike Falcon Documentation** (`https://docs.crowdstrike.com`) via the local `crowdstrike-docs` MCP server (`v2.0.0`, 14 tools).

---

## 1. MCP Server Tools (`crowdstrike-docs` — 14 Tools)

Always use the `crowdstrike-docs` MCP server tools to retrieve live, zero-cache authoritative CrowdStrike documentation:

1. **`crowdstrike_auth_status`**
   - Checks if the local SSO session (`~/.crowdstrike-docs-mcp/session.json`) is active and valid against `https://docs.crowdstrike.com/internal/api/webapp/authentication/session` (`no-cache`), validates real `CloudFront-Policy` expiration + live `HEAD` probe for Swagger, and returns active cloud realm, API base URL, and `verifiedAt`.
2. **`crowdstrike_login`**
   - Opens an interactive Chrome window with persistent profile (`~/.crowdstrike-docs-mcp/chrome-profile`) so the user can sign in via SSO on their cloud instance (`us-1`, `us-2`, `us-3`, `eu-1`, `us-gov-1`, `us-gov-2`, `sa-1`), capturing both docs SSO cookies and CloudFront Swagger cookies (`open_swagger: true`).
3. **`search_documentation`**
   - Searches the live Fluid Topics API (`POST /api/khub/clustered-search`, zero-cache).
   - Parameters:
     - `query` (required): Technical search terms.
     - `topic_filter` (optional): Filter by one or more of the **31 official topics** (comma-separated if multiple, e.g., `"Sensor Deployment and Maintenance"`, `"Next-Gen SIEM"`, `"CrowdStrike Query Language"`, `"Third-Party Integrations"`, `"Falcon Onum"`, `"Sensor Events Search"`).
     - `sub_category` (optional): Platform subcategory for Sensor Events (13 live subcategories, including `"Sensor Events|Windows"`, `"Sensor Events|Linux"`, `"Sensor Events|Kubernetes"`, `"Sensor Events|esxi"`).
     - `source_filter` (optional): Fluid Topics source (`"falcon_documentation"`, `"crowdstrike_query_language"`, `"sensorevents"`, `"ngsiem_correlation_rule_templates"`, `"intel_release_notes"`).
     - `deliverable_type` (optional): `"Product Documentation"`, `"API Reference"`, or `"Release Notes"`.
     - `page_size` (default `10`), `page` (default `1`).
4. **`get_page`**
   - Fetches the live full article HTML (`GET /api/khub/maps/{mapId}/topics/{contentId}/content?target=DESIGNED_READER`, zero-cache) and converts it to clean GitHub-Flavored Markdown adapted to the logged-in cloud realm.
5. **`list_documentation_topics`**
   - Requires active SSO session. Without parameters: lists all **31 official topics**, **18 official API sections**, **5 portal sources**, and **live portal taxonomy facets** (`liveTaxonomy`). With `topic_name`: fetches the live uncached Table of Contents (TOC) tree (`GET /api/khub/maps/{mapId}/pages`).
6. **`sweep_category_solutions`**
   - Specialist category-sweeper tool: requires active SSO session and runs a parallel live sweep across a topic's TOC solutions tree, `Product Documentation`, `API Reference`, `Release Notes`, and mapped Swagger API collections/endpoints.
7. **`search_api_endpoints`**
   - Requires active SSO session. Searches across official CrowdStrike Falcon Swagger API operations (prioritizing live synced cloud Swagger over bundled catalog) dynamically tailored to the logged-in cloud instance AND correlates with live `API Reference` articles.
8. **`get_api_endpoint_spec`**
   - Requires active SSO session. Retrieves complete Swagger specification for any endpoint (`operation_id` or `path` + `method`), returning instance-specific URLs, Swagger deep links, parameters, FQL fields, JSON payload templates, ready-to-run code snippets (`curl`, `FalconPy`, `TypeScript`), and live `API Reference` articles.
9. **`verify_output_grounding`**
   - Anti-hallucination Output Auditor tool. Deterministically verifies cited `docs.crowdstrike.com` URLs (without fuzzy fallback), claimed API endpoints (`operation_id`, `method`, `path`, `full_url`), official topic names, and technical terms against live docs and active cloud Swagger, returning `groundingScore` (0–100) and `verdict` (`PASS`, `NEEDS_REVISION`, `FAIL_HALLUCINATION_DETECTED`).
10. **`support_auth_status`** — Checks live Customer Center authentication (`https://supportportal.crowdstrike.com`).
11. **`support_list_cases`** — Lists support cases filtered by status/keyword (live CDP, cache disabled).
12. **`support_get_case`** — Retrieves full case details and comment thread (live CDP, cache disabled).
13. **`support_search_kb`** — Searches Support Portal KB / Tech Alerts via Coveo Quantic.
14. **`support_get_article`** — Retrieves full Support Portal KB / Tech Alert content in Markdown.

---

## 2. The 31 Official Specialist Topics (Grouped by Domain)

For full mapping of `mapId`, `tocId`, URLs, `apiCollections`, and specialist IDs, read [references/topics-catalog.md](./references/topics-catalog.md).

| Domain Group | Official Topics (`topic_filter`) |
| :--- | :--- |
| **1. EDR, Sensor & XIoT** | `Endpoint Security`, `Sensor Deployment and Maintenance`, `File Integrity Monitoring`, `IT Automation`, `Tools and Reference`, `XIoT Security` |
| **2. Next-Gen SIEM, Onum & Events** | `Next-Gen SIEM`, `CrowdStrike Query Language`, `Falcon Onum`, `Event Investigation`, `Sensor Events Search`, `Third-Party Integrations` |
| **3. Cloud, Identity, Data & Exposure** | `Cloud Security`, `Identity Protection and MFA`, `Data Security`, `Exposure Management`, `Falcon Shield`, `Browser Security` |
| **4. AI, SOAR, Foundry & Platform** | `AI Detection and Response`, `Charlotte AI`, `Falcon Guardian`, `Fusion SOAR`, `Foundry`, `CrowdStrike APIs`, `CrowdStrike Store` |
| **5. SecOps, Threat Intel & Governance** | `Managed Detection and Response`, `Counter Adversary Operations`, `Falcon Management`, `Audit Logs`, `Falcon Main View`, `New Falcon console experience` |

---

## 3. Multi-Agent Correlation & Verification Workflow

### Step 0: Mandatory Auth & Freshness Gate (`crowdstrike-auth-freshness-guardian`)
1. Always verify active SSO session via `crowdstrike_auth_status` (and `support_auth_status` for Support Portal).
2. If `authenticated: false`, stop immediately and trigger `crowdstrike_login`. Never answer from memory or stale data.

### Step 1: Category Sweep & Cross-Stack Orchestration (`crowdstrike-multi-agent-org`)
- **Single-Topic Deep Sweep**: Call `sweep_category_solutions(topic_name=...)` + `get_page` on top hits.
- **Cross-Stack / Multi-Topic Question**: Consult `.agents/crowdstrike-org/cross-stack-dependencies.json` and dispatch the involved Doc Specialists (`31`) and API Specialists (`18`) under their Domain Leads (`6`), correlating shared keys (`event_simpleName`, `aid`, `cid`, `host_group_id`, `policy_id`, `operationId`, `CQL`).

### Step 2: Mandatory Output Audit & Citation Standard (`crowdstrike-output-auditor`)
Every response based on the documentation MUST pass `verify_output_grounding` with `verdict: "PASS"` and cite exact article titles and live `https://docs.crowdstrike.com/...` / Swagger URLs.
