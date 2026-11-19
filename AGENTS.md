# Workspace Rules — CrowdStrike Falcon Documentation & API/Swagger MCP Multi-Agent System

Este workspace contém o servidor MCP **`crowdstrike-docs-mcp`** (`./crowdstrike-docs-mcp`) e o ecossistema corporativo multi-agente (**58 agentes em 4 camadas**) para os **31 tópicos oficiais** da documentação da CrowdStrike Falcon, as **18 divisões de APIs (`CrowdStrike APIs`)**, o catálogo dinâmico **Swagger / OpenAPI** por instância em nuvem (`us-1`, `us-2`, `us-3`, `eu-1`, `sa-1`, `us-gov-1`, `us-gov-2`) e o **Customer Center / Support Portal**.

## 4 Pilares Obrigatórios de Operação & Zero Alucinação

1. **Auth & Freshness Guardian (`crowdstrike-auth-freshness-guardian`):**
   - **Verificação Obrigatória de Autenticação:** Sempre antes de realizar consultas de documentação, Swagger ou portal de suporte, execute `crowdstrike_auth_status` (e `support_auth_status` quando aplicável). Todas as tools de consulta e verificação do servidor MCP exigem sessão SSO ativa (`requireAuthenticatedSession`) e operam com **zero cache em memória** (`freshness.cacheBypassed === true`, cabeçalhos `no-cache`).
   - Se a sessão estiver inativa ou expirada, alerte o usuário imediatamente e acione `crowdstrike_login` (ou `crowdstrike_login(open_swagger: true)` quando os cookies CloudFront do Swagger estiverem expirados/ausentes), nunca respondendo com memória do modelo ou resultados em cache.
   - Guia da skill: [crowdstrike-auth-freshness-guardian/SKILL.md](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/skills/crowdstrike-auth-freshness-guardian/SKILL.md).

2. **Varredura Completa de Categorias, Fontes e APIs (`crowdstrike-falcon-docs` & `crowdstrike-api-expert`):**
   - Utilize `list_documentation_topics`, `sweep_category_solutions`, `search_documentation` (com `topic_filter`, `sub_category`, `source_filter`, `deliverable_type`), `get_page`, `search_api_endpoints` e `get_api_endpoint_spec`.
   - Cobre todas as **31 categorias oficiais** (incluindo `CrowdStrike Query Language` e `Third-Party Integrations` via `ft:publicationId`), as **13 subcategorias de `Sensor Events`** (incluindo `Sensor Events|esxi`), todas as **5 fontes Fluid Topics** e as **18 seções de `CrowdStrike APIs`**.
   - Skills: [crowdstrike-falcon-docs/SKILL.md](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/skills/crowdstrike-falcon-docs/SKILL.md) e [crowdstrike-api-expert/SKILL.md](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/skills/crowdstrike-api-expert/SKILL.md).

3. **Organograma Multi-Agente & Correlação Cross-Stack (`crowdstrike-multi-agent-org`):**
   - Arquitetura de **58 agentes**: 1 Coordinator + 2 Governance Gates + 6 Domain Leads + 31 Doc Specialists + 18 API Specialists ([org-chart.md](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/org-chart.md), [agents-registry.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/agents-registry.json)).
   - Para demandas multi-módulo, expanda automaticamente as dependências em [cross-stack-dependencies.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/cross-stack-dependencies.json) e correlacione os módulos ponta a ponta via chaves compartilhadas (`aid`, `cid`, `event_simpleName`, `host_group_id`, `policy_id`, `operationId`, `CQL`).
   - Skill: [crowdstrike-multi-agent-org/SKILL.md](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/skills/crowdstrike-multi-agent-org/SKILL.md).

4. **Output Auditor Anti-Alucinação (`crowdstrike-output-auditor`):**
   - Antes de entregar qualquer resposta técnica, runbook ou automação ao usuário, valide todas as URLs (`docs.crowdstrike.com`), endpoints REST (`operation_id`, `method`, `path`, `full_url`), nomes oficiais de tópicos e termos/configurações técnicas usando **`verify_output_grounding`**.
   - Nunca entregue respostas com `verdict === "FAIL_HALLUCINATION_DETECTED"`.
   - Skill: [crowdstrike-output-auditor/SKILL.md](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/skills/crowdstrike-output-auditor/SKILL.md).
