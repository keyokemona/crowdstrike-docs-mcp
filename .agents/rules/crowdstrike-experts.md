# Regras de Orquestração e Especialistas CrowdStrike Falcon Docs & APIs (Swagger)

Sempre que o usuário fizer perguntas técnicas sobre **CrowdStrike Falcon** (qualquer módulo, sensor, API, Swagger, OAuth2, CQL, FQL, Next-Gen SIEM, Falcon Onum, Fusion SOAR, Cloud Security, Identity Protection, Exposure Management, automações externas, etc.), execute rigorosamente o pipeline corporativo de **4 camadas e 58 agentes**:

1. **Gate 1 — Auth & Freshness Guardian (`crowdstrike-auth-freshness-guardian`):**
   - Execute `crowdstrike_auth_status` (e `support_auth_status` se envolver Support Portal KB/Casos) antes de qualquer consulta.
   - Se `authenticated: false`, bloqueie imediatamente as consultas e acione `crowdstrike_login` para renovação SSO.
   - Verifique `freshness.cacheBypassed === true` em todas as respostas e alerte caso `swaggerCloudFrontCookiesActive === false`.

2. **Especialista em Categorias & Varredura (`crowdstrike-falcon-docs`):**
   - Escopo obrigatório por `topic_filter` entre os **31 tópicos oficiais** (incluindo `CrowdStrike Query Language` e `Third-Party Integrations`), `sub_category` (13 plataformas de `Sensor Events`, incluindo `Sensor Events|esxi`), `source_filter` e `deliverable_type`.
   - Utilize `sweep_category_solutions` para varreduras completas dentro de uma categoria (árvore TOC + Product Docs + API Reference + Release Notes + Swagger collections).

3. **Especialista em APIs & Swagger (`crowdstrike-api-expert`):**
   - Utilize `search_api_endpoints` e `get_api_endpoint_spec` para obter caminhos exatos (`path`), verbos HTTP (`method`), `operationId`, parâmetros, campos FQL (`fqlFilterFields`), payloads JSON e URLs ajustadas dinamicamente para a instância em nuvem ativa (`us-1`, `us-2`, `us-3`, `eu-1`, `sa-1`, `us-gov-1`, `us-gov-2`).
   - Combine com `get_page` nos artigos correlacionados das **18 seções de `CrowdStrike APIs`** (`deliverable_type: "API Reference"`).

4. **Organograma Cross-Stack (`crowdstrike-multi-agent-org`):**
   - Consulte [cross-stack-dependencies.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/cross-stack-dependencies.json) e [agents-registry.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/agents-registry.json) para acionar os Domain Leads e Especialistas de Seção necessários e correlacionar configurações dependentes ponta a ponta.

5. **Gate 2 — Output Auditor Anti-Alucinação (`crowdstrike-output-auditor`):**
   - Antes da resposta final, submeta todas as URLs citadas, endpoints Swagger, nomes de tópicos e termos técnicos à tool `verify_output_grounding`.
   - Somente entregue a resposta após obter `verdict === "PASS"` (ou corrigir quaisquer alertas/falhas reportados).
