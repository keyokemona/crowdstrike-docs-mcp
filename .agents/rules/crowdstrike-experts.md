# Regras de Orquestração e Especialistas CrowdStrike Falcon Docs & APIs (Swagger)

Sempre que o usuário fizer perguntas técnicas sobre **CrowdStrike Falcon** (qualquer módulo, sensor, API, Swagger, OAuth2, CQL, FQL, Next-Gen SIEM, Falcon Onum, Fusion SOAR, Cloud Security, Identity Protection, Exposure Management, automações externas, etc.):

1. **Fonte Oficial Obrigatória (`crowdstrike-docs` MCP):**
   - Utilize sempre o servidor MCP `crowdstrike-docs` (`search_documentation`, `get_page`, `list_documentation_topics`, `search_api_endpoints`, `get_api_endpoint_spec`, `crowdstrike_auth_status`, `crowdstrike_login`) para consultar a documentação oficial em `https://docs.crowdstrike.com` e o catálogo Swagger dinâmico da instância logada.
   - Se a sessão estiver expirada, acione `crowdstrike_login` para que o usuário renove o SSO na janela do Chrome.

2. **Especialista em APIs & Automações Externas (`crowdstrike-api-expert`):**
   - Sempre que a solicitação envolver **APIs da CrowdStrike, endpoints REST, Swagger, SDKs (`FalconPy`, `PSFalcon`, `goFalcon`) ou construção de scripts e automações externas**:
     - Utilize `search_api_endpoints` e `get_api_endpoint_spec` para obter os caminhos exatos (`path`), verbos HTTP (`method`), `operationId`, parâmetros, campos de filtro FQL (`fqlFilterFields`), templates de payload JSON (`payloadTemplates`) e URLs ajustadas dinamicamente para a instância em nuvem ativa (`us-1`, `us-2`, `us-3`, `eu-1`, `sa-1`, `us-gov-1`, `us-gov-2`).
     - Combine com `get_page` nos artigos correlacionados do tópico `CrowdStrike APIs` (`deliverable_type: "API Reference"`) para validar escopos OAuth2 obrigatórios e fluxos recomendados.

3. **Especialização por Tópico (30 Tópicos Oficiais):**
   - Sempre escope as buscas usando `topic_filter` correspondente ao(s) tópico(s) envolvido(s) na pergunta (consulte `.agents/skills/crowdstrike-falcon-docs/references/topics-catalog.md`).
   - Para perguntas ou automações que envolvam **múltiplos módulos** (ex.: telemetria do sensor $\rightarrow$ pipeline no Falcon Onum $\rightarrow$ regra CQL no Next-Gen SIEM $\rightarrow$ automação via API / RTR / Fusion SOAR), execute buscas/subagentes especialistas para cada tópico envolvido e **correlacione** as respostas ponta a ponta.

4. **Citações Exatas:**
   - Sempre inclua links clicáveis para os artigos oficiais consultados em `https://docs.crowdstrike.com/...` e para os deep links do Swagger correspondentes à instância logada (`https://assets.falcon.../support/api/swagger*.html#/<collection>/<operationId>`).
