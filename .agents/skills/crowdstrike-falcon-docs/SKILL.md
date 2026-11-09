---
name: crowdstrike-falcon-docs
description: >-
  Use this skill whenever the user asks about CrowdStrike Falcon products, architecture, sensors, Next-Gen SIEM, Falcon Onum, Fusion SOAR, Cloud Security, Identity Protection, Charlotte AI, APIs, or any of the 30 official CrowdStrike Documentation topics. Guides the agent to query the `crowdstrike-docs` MCP server and orchestrate specialized subagents across the 30 topics for deep, correlated answers with official citations.
---

# CrowdStrike Falcon Documentation & Multi-Agent Specialist Skill

This skill equips Antigravity to act as an **Orchestrator & Multi-Agent Specialist System** over the official private **CrowdStrike Falcon Documentation** (`https://docs.crowdstrike.com`) via the local `crowdstrike-docs` MCP server.

---

## 1. MCP Server Tools (`crowdstrike-docs`)

Always use the `crowdstrike-docs` MCP server tools (or its CLI helper if the MCP server was just registered in the current session) to retrieve authoritative, up-to-date CrowdStrike documentation:

1. **`crowdstrike_auth_status`**
   - Checks if the local SSO session (`~/.crowdstrike-docs-mcp/session.json`) is active and valid against `https://docs.crowdstrike.com/internal/api/webapp/authentication/session`.
2. **`crowdstrike_login`**
   - Call this **only** when `crowdstrike_auth_status` returns `authenticated: false` or an API call fails with `401/403`. Opens an interactive Chrome window with persistent profile (`~/.crowdstrike-docs-mcp/chrome-profile`) so the user can sign in via SSO on their cloud instance (`us-1`, `us-2`, `us-3`, `eu-1`, `us-gov-1`, `us-gov-2`, `sa-1`) and saves the session automatically.
3. **`search_documentation`**
   - Searches the Fluid Topics API (`POST /api/khub/clustered-search`).
   - Parameters:
     - `query` (required): Technical search terms.
     - `topic_filter` (optional): Filter by one or more of the **30 official topics** (comma-separated if multiple, e.g., `"Sensor Deployment and Maintenance"`, `"Next-Gen SIEM"`, `"Falcon Onum"`, `"Sensor Events Search"`).
     - `sub_category` (optional): Platform subcategory for Sensor Events (e.g., `"Sensor Events|Windows"`, `"Sensor Events|Linux"`, `"Sensor Events|Kubernetes"`).
     - `deliverable_type` (optional): `"Product Documentation"`, `"API Reference"`, or `"Release Notes"`.
     - `page_size` (default `10`), `page` (default `1`).
4. **`get_page`**
   - Fetches the full article HTML (`GET /api/khub/maps/{mapId}/topics/{contentId}/content?target=DESIGNED_READER`) and converts it to clean GitHub-Flavored Markdown (preserving tables, code blocks, notes, and links).
   - Parameters: Pass either `map_id` + `content_id` (from `search_documentation` or `list_documentation_topics`) OR `url` (e.g., `"https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c"`).
5. **`list_documentation_topics`**
   - Without parameters: lists all **30 official topics** with their `mapId`, `tocId`, `categoryFilter`, and `url`.
   - With `topic_name`: fetches the hierarchical Table of Contents (TOC) tree (`GET /api/khub/maps/{mapId}/pages`) for that topic.
6. **`search_api_endpoints`**
   - Searches across **2,028+ official CrowdStrike Falcon Swagger API operations** (141 API collections) dynamically tailored to the user's logged-in cloud instance (`us-1`, `us-2`, `us-3`, `eu-1`, `sa-1`, `us-gov-1`, `us-gov-2`) AND correlates with the **5,612 `API Reference` articles** in `docs.crowdstrike.com`.
7. **`get_api_endpoint_spec`**
   - Retrieves the complete Swagger specification for any specific Falcon API endpoint (by `operation_id` or `path` + `method`), returning the instance-specific URL (`fullEndpointUrl`), Swagger deep link (`swaggerUrl`), query/path/body parameters, FQL filter fields (`fqlFilterFields`), JSON request body payload templates (`payloadTemplates`), ready-to-run code snippets (`curl`, `FalconPy`, `TypeScript fetch`), and correlated `docs.crowdstrike.com` API Reference articles.
   - For deep API & external automation tasks, also activate the **`crowdstrike-api-expert`** skill (`.agents/skills/crowdstrike-api-expert/SKILL.md`).
8. **`support_auth_status`**
   - Checks if the user is authenticated in the CrowdStrike Customer Center / Support Portal (`https://supportportal.crowdstrike.com`) and returns active user display name and case counts.
9. **`support_list_cases`**
   - Lists support cases of the logged-in user from the Support Portal, supporting filtering by status (`'All'`, `'Open'`, `'New'`, `'Closed'`) and keyword search.
10. **`support_get_case`**
    - Retrieves complete details, priority, product area, topic, and the full chronological thread of comments and messages for a specific case (by case number e.g. `'02474092'` or Salesforce record ID).
11. **`support_search_kb`**
    - Searches the official Support Portal Knowledge Base (Coveo Quantic) for Tech Alerts, Release Notes, KBs, How-To Articles, and Q&A.
12. **`support_get_article`**
    - Retrieves full article content and Tech Alerts from `supportportal.crowdstrike.com/s/article/...` converted into clean GitHub-Flavored Markdown.

---

## 2. The 30 Official Specialist Topics (Grouped by Domain)

For the full mapping of `mapId`, `tocId`, URLs, and specialist profiles, read [references/topics-catalog.md](./references/topics-catalog.md).

| Domain Group | Official Topics (`topic_filter`) |
| :--- | :--- |
| **1. EDR, Sensor & XIoT** | `Endpoint Security`, `Sensor Deployment and Maintenance`, `File Integrity Monitoring`, `IT Automation`, `Tools and Reference`, `XIoT Security` |
| **2. Next-Gen SIEM, Onum & Events** | `Next-Gen SIEM`, `Falcon Onum`, `Event Investigation`, `Sensor Events Search`, `Third-Party Integrations` |
| **3. Cloud, Identity, Data & Exposure** | `Cloud Security`, `Identity Protection and MFA`, `Data Security`, `Exposure Management`, `Falcon Shield`, `Browser Security` |
| **4. AI, SOAR, Foundry & Platform** | `AI Detection and Response`, `Charlotte AI`, `Falcon Guardian`, `Fusion SOAR`, `Foundry`, `CrowdStrike APIs`, `CrowdStrike Store` |
| **5. SecOps, Threat Intel & Governance** | `Managed Detection and Response`, `Counter Adversary Operations`, `Falcon Management`, `Audit Logs`, `Falcon Main View`, `New Falcon console experience` |

---

## 3. Multi-Agent Correlation Workflow

When answering user questions about CrowdStrike Falcon:

### Step 1: Identify Relevant Topics (Single vs. Multi-Topic)
- **Single-Topic Question** (e.g., *"How do I configure Sensor Update Policies with maintenance windows?"*):
  1. Scope `search_documentation` to `topic_filter: "Sensor Deployment and Maintenance"`.
  2. Retrieve the full article(s) using `get_page` (`map_id` + `content_id`).
  3. Synthesize the answer with exact citations (`[Title](url)`).
- **Multi-Topic / Cross-Module Question** (e.g., *"How do I collect specific Windows sensor telemetry, filter it via Falcon Onum into Next-Gen SIEM, and trigger an automated RTR containment via Fusion SOAR?"*):
  1. Identify all involved specialist topics (e.g., `Sensor Events Search`, `Falcon Onum`, `Next-Gen SIEM`, `Fusion SOAR`, `Endpoint Security`).
  2. **Parallel Specialist Subagents**: Use `invoke_subagent` (or parallel scoped `search_documentation` + `get_page` calls) where each specialist investigates its assigned topic (`topic_filter`) and extracts the exact parameters, event names, CQL syntax, API endpoints, or workflow actions.
  3. **Cross-Correlation & Synthesis**: Combine the findings into an integrated architecture/runbook showing how the modules connect (e.g., exact `event_simpleName` from `Sensor Events Search` $\rightarrow$ pipeline filter in `Falcon Onum` $\rightarrow$ CQL correlation rule in `Next-Gen SIEM` $\rightarrow$ trigger & RTR action in `Fusion SOAR`).

### Step 2: Mandatory Citation Standard
Every response based on the documentation must cite the official article title and full `https://docs.crowdstrike.com/...` URL returned by `search_documentation` / `get_page`.
