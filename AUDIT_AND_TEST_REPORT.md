# Relatório de Avaliação, Hardening e Bateria de Testes — `crowdstrike-docs` MCP & Ecossistema Multi-Agente

**Executado em:** `2026-11-19T20:45:36Z` – `2026-11-19T20:46:20Z`  
**Status Geral:** **PASS (`21/21` testes aprovados em 4 suítes | `0` falhas | `43.4s`)**  
**Versão do Servidor MCP:** `2.0.0` (`14` tools)

---

## 1. Resumo Executivo (Antes vs. Depois)

| Cenário Avaliado | Achados / Lacunas Identificadas Antes | Correções & Implementações Entregues | Resultado da Bateria |
| :--- | :--- | :--- | :--- |
| **1. Auth & Freshness Guardian** (Autenticação obrigatória + Zero Cache) | • `client.ts` mantinha `mapPagesCache` em memória indefinidamente e disparava até 15 gravações concorrentes em `session.json` no `getPage()`.<br>• `session.ts` cacheadava `cachedSession` sem checar `mtimeMs` e reportava `swaggerCloudFrontCookiesActive: true` por substring mesmo com cookie expirado (HTTP `403`).<br>• `search_api_endpoints`, `get_api_endpoint_spec` e `list_documentation_topics` não exigiam sessão ativa; `swagger.ts` deixava o catálogo estático (`2026-11-06`) prevalecer sobre o Swagger ao vivo (`2026-11-18`).<br>• `supportClient.ts` possuía nome hardcoded (`"Lucas Rizzardi"`), não desabilitava cache CDP e não detectava `/s/login/`. | • Removido `mapPagesCache`; todas as chamadas HTTP enviam `Cache-Control: no-cache, no-store, max-age=0` e `Pragma: no-cache`.<br>• Criado `requireAuthenticatedSession()` aplicado em todas as tools de consulta/auditoria.<br>• Validação real da expiração de `CloudFront-Policy` + probe `HEAD` ao vivo.<br>• `swagger.ts` agora sobrescreve o catálogo estático com o Swagger ao vivo e verifica atualização (`ensureFreshSwagger`).<br>• Criada skill [crowdstrike-auth-freshness-guardian](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/skills/crowdstrike-auth-freshness-guardian/SKILL.md) e hook [hooks.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/hooks.json). | **Suite 1: 7/7 PASS** (`9.89s`) |
| **2. Cobertura de Categorias, Fontes & APIs** (Alinhamento ChromeDevTools) | • **#26 `Third-Party Integrations` retornava `0` resultados** por não possuir metadado `category` no Fluid Topics.<br>• Faltava a categoria/fonte **`CrowdStrike Query Language`** (`2.954` artigos) e a subcategoria **`Sensor Events\|esxi`** (`19` artigos).<br>• Não havia `source_filter` para `ngsiem_correlation_rule_templates` (`13.330` docs) / `intel_release_notes` (`3.441` docs).<br>• Swagger possuía 46 coleções duplicadas por hífen vs. underscore.<br>• `README.md` continha nomes de tópicos fictícios. | • Mapeados todos os **31 tópicos oficiais**, corrigindo `Third-Party Integrations` via `ft:publicationId` (**266** artigos ao vivo) e incluindo `CrowdStrike Query Language` (**2.954** artigos) e todas as **13** subcategorias de `Sensor Events`.<br>• Adicionado `source_filter` em `search_documentation` e criada nova tool especialista **`sweep_category_solutions`**.<br>• Normalizadas **206** coleções Swagger (zero duplicatas) cobrindo todas as **18** seções de `CrowdStrike APIs` com URLs reais verificadas. | **Suite 2: 5/5 PASS** (`21.01s`) |
| **3. Organograma Empresarial & Correlação Cross-Stack** | • Inexistia registro de subagentes por seção de documentação e de API, hierarquia de Domain Leads, matriz de dependências cross-stack e fluxo executável. | • Criado organograma completo de **58 agentes em 4 camadas**: `1` Coordinator + `2` Gates de Governança + `6` Domain Leads + `31` Especialistas de Documentação + `18` Especialistas de API ([org-chart.md](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/org-chart.md), [agents-registry.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/agents-registry.json)).<br>• Criada matriz com **12 padrões cross-stack** ([cross-stack-dependencies.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/cross-stack-dependencies.json)), contrato [evidence-packet.schema.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/evidence-packet.schema.json) e workflow [crowdstrike_org_workflow.py](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/workflows/crowdstrike_org_workflow.py). | **Suite 3: 4/4 PASS** (`4.45s`) |
| **4. Output Auditor Anti-Alucinação** | • Não havia gate pós-síntese nem ferramenta determinística para validar URLs, endpoints Swagger, verbos HTTP, cloud realms e termos técnicos contra a documentação viva. | • Criada tool **`verify_output_grounding`** + resolvedor estrito `verifyUrlExistsLive` (sem fallback fuzzy) + `verifyEndpointClaim` no Swagger.<br>• Criada skill [crowdstrike-output-auditor](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/skills/crowdstrike-output-auditor/SKILL.md) obrigando `verdict: "PASS"` antes da entrega ao usuário. | **Suite 4: 5/5 PASS** (`8.09s`) |

---

## 2. Resultados Detalhados da Bateria de Testes (`npm run test:audit`)

Evidência completa gravada em [last-audit-results.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/crowdstrike-docs-mcp/tests/last-audit-results.json).

### Suíte 1 — Auth & Freshness Guardian ([suite1-auth-freshness.mjs](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/crowdstrike-docs-mcp/tests/suite1-auth-freshness.mjs))
- **T1.1 (`PASS`, 1034ms):** `CROWDSTRIKE_MCP_HOME` vazio bloqueia todas as **7 tools** de consulta/verificação com `CROWDSTRIKE_AUTH_REQUIRED`.
- **T1.2 (`PASS`, 1996ms):** Cookie forjado/inválido em `session.json` é rejeitado ao vivo contra `docs.crowdstrike.com`.
- **T1.3 (`PASS`, 2ms):** Parser de `CloudFront-Policy` distingue corretamente cookies expirados vs. válidos (e rejeita cookies sem `CloudFront-Policy`).
- **T1.4 (`PASS`, 1583ms):** `crowdstrike_auth_status` ao vivo confirmou `realmName: "us-1"`, `freshnessMode: "live_verified"` e reportou fielmente `swaggerCloudFrontCookiesActive: false` (expirado em `2026-11-18T19:32:14.000Z`).
- **T1.5 (`PASS`, 4937ms):** Chamadas sequenciais de TOC e busca comprovaram `freshness.cacheBypassed === true` com timestamps crescentes (`tocDeltaMs: 1053`, `searchDeltaMs: 720`).
- **T1.6 (`PASS`, 335ms):** Hook [auth-freshness-hook.mjs](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/scripts/auth-freshness-hook.mjs) testado em 5 cenários (`SessionStart`, pass-through de outros MCPs, allow com sessão, deny sem sessão, allow de `crowdstrike_auth_status`).
- **T1.7 (`PASS`, 1ms):** `dist/supportClient.js` verificado sem usuário hardcoded, com `Network.setCacheDisabled`, guarda `__authRequired` e `cacheBypassed: true`.

### Suíte 2 — Cobertura Integral de Categorias, Fontes & APIs ([suite2-category-api-coverage.mjs](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/crowdstrike-docs-mcp/tests/suite2-category-api-coverage.mjs))
- **T2.1 (`PASS`, 1008ms):** Taxonomia ao vivo retornou **49.991 documentos**, **5 fontes `ft:sourceId`**, **3 `deliverable_type`s** e todas as **13 subcategorias de `Sensor Events`** (incluindo `Sensor Events|esxi`).
- **T2.2 (`PASS`, 6944ms):** Varredura ao vivo dos **31 tópicos oficiais** — todos os 31 retornaram busca > 0 e TOC > 0 (incluindo `Third-Party Integrations`: **266** artigos e `CrowdStrike Query Language`: **2.954** artigos).
- **T2.3 (`PASS`, 3922ms):** Endpoints mapeados via ChromeDevTools (`get_page` por URL e IDs, `source_filter: "ngsiem_correlation_rule_templates"` = **299** hits para `"PowerShell"`, `deliverable_type: "Release Notes"` = **2.413** hits para `"Sensor"`).
- **T2.4 (`PASS`, 3671ms):** Todas as **18 seções de `CrowdStrike APIs`** tiveram `contentId` e URLs reais confirmados no TOC ao vivo; **2.436** endpoints Swagger em **206 coleções normalizadas** (zero duplicatas hifenizadas); 18 coleções representativas e 5 instâncias em nuvem (`us-1`, `us-2`, `eu-1`, `sa-1`, `us-gov-1`) validadas.
- **T2.5 (`PASS`, 4596ms):** `sweep_category_solutions` executado ao vivo em `Endpoint Security`, `Next-Gen SIEM` e `Cloud Security`, retornando TOC + Product Docs + API Reference + Release Notes + Swagger collections.

### Suíte 3 — Organograma Multi-Agente & Correlação Cross-Stack ([suite3-multi-agent-org-correlation.mjs](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/crowdstrike-docs-mcp/tests/suite3-multi-agent-org-correlation.mjs))
- **T3.1 (`PASS`, 0ms):** Integridade estrutural dos **58 agentes** (`1 + 2 + 6 + 31 + 18`), consistência bidirecional `reportsTo`/`manages`, paridade 1:1 com `CROWDSTRIKE_TOPICS` e `OFFICIAL_API_SECTIONS`, e validação dos **12 padrões** em `cross-stack-dependencies.json`.
- **T3.2 (`PASS`, 1619ms):** Correlação ponta a ponta Cenário A (`Sensor Events Search` $\rightarrow$ `Falcon Onum` $\rightarrow$ `Next-Gen SIEM` $\rightarrow$ `CQL` $\rightarrow$ `Fusion SOAR` $\rightarrow$ `Endpoint Security` $\rightarrow$ `Endpoint Security APIs`: 7 pacotes validados contra `evidence-packet.schema.json`).
- **T3.3 (`PASS`, 933ms):** Correlação Cenário B (`Identity Protection and MFA` $\rightarrow$ `Sensor Deployment` DC $\rightarrow$ `Falcon Management` Host Groups/RBAC $\rightarrow$ `Fusion SOAR` $\rightarrow$ `identity_protection` API).
- **T3.4 (`PASS`, 1134ms):** Correlação Cenário C (`Cloud Security` K8s $\rightarrow$ `Falcon Operator` $\rightarrow$ `Exposure Management` $\rightarrow$ `kubernetes_protection` API).

### Suíte 4 — Output Auditor Anti-Alucinação ([suite4-output-auditor-anti-hallucination.mjs](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/crowdstrike-docs-mcp/tests/suite4-output-auditor-anti-hallucination.mjs))
- **T4.1 (`PASS`, 2602ms):** Rascunho fundamentado (3 URLs reais, 2 endpoints válidos em `us-1`, 5 tópicos oficiais, 2 termos técnicos reais = 12 verificações) aprovado com **`verdict: "PASS"`** e **`groundingScore: 100`**.
- **T4.2 (`PASS`, 525ms):** URL falsa (`https://docs.crowdstrike.com/r/en-US/fake1234/deadbeef`) bloqueada com **`FAIL_HALLUCINATION_DETECTED`**.
- **T4.3 (`PASS`, 384ms):** Endpoint inexistente (`FakeListAlertsV99`) e método HTTP errado (`GET /alerts/combined/alerts/v1`) bloqueados com **`FAIL_HALLUCINATION_DETECTED`**.
- **T4.4 (`PASS`, 770ms):** Host de nuvem errado (`api.crowdstrike.com` para `eu-1`) bloqueado com **`FAIL_HALLUCINATION_DETECTED`**; endpoint depreciado (`PostAggregatesAlertsV1`) sinalizado com **`NEEDS_REVISION`**.
- **T4.5 (`PASS`, 1657ms):** Tópico alucinado (`"Falcon Platform Architecture"`) e recurso fictício (`"Falcon Quantum HyperShield 9000"`) bloqueados com **`FAIL_HALLUCINATION_DETECTED`**.

---

## 3. Ações Recomendadas para o Usuário (Ambiente Local)

1. **Corrigir o caminho do servidor MCP na configuração global do Antigravity (fora do repositório):**  
   O arquivo `C:\Users\keyokemona\.gemini\antigravity-cli\mcp_config.json` atualmente aponta para um diretório inexistente (`C:\Users\keyokemona\agy\crowdstrike-docs-mcp\dist\index.js`). Atualize a entrada `"crowdstrike-docs"` para o executável compilado deste workspace:
   ```json
   "crowdstrike-docs": {
     "command": "node",
     "args": [
       "C:\\Users\\keyokemona\\crowdstrike-docs-mcp\\crowdstrike-docs-mcp\\dist\\index.js"
     ],
     "disabled": false
   }
   ```
2. **Renovar Cookies CloudFront do Swagger (Opcional, para atualização ao vivo do `swagger.json`):**  
   A auditoria detectou que os cookies CloudFront do Swagger em `~/.crowdstrike-docs-mcp/session.json` expiraram em `2026-11-18T19:32:14.000Z`. Execute `crowdstrike_login` com `open_swagger: true` quando desejar sincronizar uma nova versão do `swagger.json` diretamente da nuvem `us-1`.
3. **Observação sobre ferramentas auxiliares:**  
   - A validação de sintaxe Python de `.agents/workflows/crowdstrike_org_workflow.py` não pôde ser executada nesta máquina porque `python` não está instalado no `PATH`.
   - Os testes de navegador do Support Portal (`npm test` / `test-e2e.mjs`) dependem do Chrome em execução com `--remote-debugging-port=9222` e sessão autenticada em `supportportal.crowdstrike.com`.
