---
name: crowdstrike-api-expert
description: Specialized agent skill for CrowdStrike Falcon REST APIs, Swagger/OpenAPI specifications dynamically resolved by cloud instance (us-1, us-2, us-3, eu-1, sa-1, us-gov-1, us-gov-2), OAuth2 API clients and scopes, SDKs (FalconPy, PSFalcon, goFalcon, Rusty Falcon, FalconJS), and building external automations and integrations 100% grounded in official CrowdStrike documentation and Swagger specs.
---

# CrowdStrike Falcon API & Automation Architect (`crowdstrike-api-expert`)

Ative esta skill sempre que o usuário solicitar:
- Consulta a endpoints da API REST ou especificação **Swagger / OpenAPI** da CrowdStrike Falcon.
- Criação de **scripts, automações, integrações externas, microsserviços ou pipelines** que consumam as APIs da CrowdStrike (em Python/`FalconPy`, PowerShell/`PSFalcon`, Go/`goFalcon`, TypeScript/Node.js, Rust, `curl`, etc.).
- Dúvidas sobre **OAuth2 (`POST /oauth2/token`)**, escopos de API Client (*API Scopes*), paginação (`after`, `offset`, `scroll`), filtros **FQL (*Falcon Query Language*)**, ou arquitetura de chamadas (*Query $\rightarrow$ Entity* vs *Combined*).
- Integração de APIs com conceitos de qualquer um dos **31 tópicos oficiais** ou das **18 seções de `CrowdStrike APIs`**.

---

## 1. Mapeamento Dinâmico por Instância em Nuvem (Cloud Environment)

Tanto a URL base da API quanto o link da especificação **Swagger** dependem da instância em nuvem (`realmName`) na qual o analista autenticou via SSO em `docs.crowdstrike.com` ([Accessing the CrowdStrike API specification (Swagger)](https://docs.crowdstrike.com/r/en-US/kgsgkjd3/w3ded7bf)):

| Cloud Instance (`realm`) | API Base URL | OAuth2 Token Endpoint | Swagger Specification URL |
|---|---|---|---|
| **`us-1`** | `https://api.crowdstrike.com` | `https://api.crowdstrike.com/oauth2/token` | `https://assets.falcon.crowdstrike.com/support/api/swagger.html` |
| **`us-2`** | `https://api.us-2.crowdstrike.com` | `https://api.us-2.crowdstrike.com/oauth2/token` | `https://assets.falcon.us-2.crowdstrike.com/support/api/swagger-us2.html` |
| **`us-3`** | `https://api.us-3.crowdstrike.com` | `https://api.us-3.crowdstrike.com/oauth2/token` | `https://assets.falcon.us-3.crowdstrike.com/support/api/swagger.html` |
| **`eu-1`** | `https://api.eu-1.crowdstrike.com` | `https://api.eu-1.crowdstrike.com/oauth2/token` | `https://assets.falcon.eu-1.crowdstrike.com/support/api/swagger-eu.html` |
| **`sa-1`** | `https://api.sa-1.crowdstrike.com` | `https://api.sa-1.crowdstrike.com/oauth2/token` | `https://assets.falcon.sa-1.crowdstrike.com/support/api/swagger-sa.html` |
| **`us-gov-1`** | `https://api.laggar.gcw.crowdstrike.com` | `https://api.laggar.gcw.crowdstrike.com/oauth2/token` | `https://assets.falcon.laggar.gcw.crowdstrike.com/support/api/swagger-eagle.html` |
| **`us-gov-2`** | `https://api.us-gov-2.crowdstrike.mil` | `https://api.us-gov-2.crowdstrike.mil/oauth2/token` | `https://assets.falcon.us-gov-2.crowdstrike.mil/support/api/swagger.html` |

> **Regra de Ouro:** As tools `search_api_endpoints` e `get_api_endpoint_spec` exigem sessão SSO ativa, executam verificação ao vivo de frescor do Swagger (`ensureFreshSwagger`, com parâmetro opcional `force_refresh: true` e prioridade total do Swagger ao vivo da nuvem sobre o catálogo embutido), e normalizam todas as coleções (`-` $\rightarrow$ `_`) sem duplicatas.

---

## 2. Fluxo de Trabalho Obrigatório para Arquitetura de APIs e Automações

Nunca adivinhe nomes de endpoints, parâmetros, corpos JSON ou escopos OAuth2. Siga rigorosamente este fluxo em 5 etapas usando o servidor MCP `crowdstrike-docs`:

### Etapa 0: Verificação Prévia de Autenticação & Cookies CloudFront (Padrão Zero Alucinação)
Antes de formular chamadas de API, endpoints ou templates de integração:
- Valide o status de autenticação via `crowdstrike_auth_status` para identificar a instância em nuvem do cliente (`us-1`, `us-2`, `eu-1`, etc.) e checar `swaggerCloudFrontCookiesActive` (validado contra expiração real de `CloudFront-Policy` e probe ao vivo).
- Se o SSO estiver expirado, interrompa imediatamente e acione `crowdstrike_login` (ou `crowdstrike_login(open_swagger: true)` caso os cookies CloudFront do Swagger estejam expirados/ausentes).

### Etapa 1: Descoberta de Endpoints (`search_api_endpoints`)
Execute `search_api_endpoints` passando `query` e/ou `collection` (ex.: `collection: "alerts"`, `collection: "hosts"`, `collection: "real_time_response"`, `collection: "prevention_policies"`, `collection: "ngsiem"`, `collection: "workflows"`, `collection: "sensor_update_policies"`):
- Retorna os endpoints do **Swagger** (priorizando o Swagger ao vivo sincronizado da nuvem) com `operationId`, `method`, `path`, `fullEndpointUrl`, `swaggerUrl` e `swaggerFreshness`.
- Retorna simultaneamente os artigos de documentação oficial (`relatedDocumentationArticles`) do mapa **CrowdStrike APIs** (`_WqCywwxJjjdQEp_qv6cKA`, `API Reference` ao vivo em `docs.crowdstrike.com`).

### Etapa 2: Inspeção da Especificação Técnica (`get_api_endpoint_spec`)
Para cada endpoint que fará parte da automação, chame `get_api_endpoint_spec` com `operation_id` ou `path` + `method`:
- Obtenha a lista exata de **parâmetros**, **campos de filtro FQL (`fqlFilterFields`)**, **templates de payload JSON (`payloadTemplates`)** e **exemplos de código (`curl`, `FalconPy`, `TypeScript`)** pré-configurados para a nuvem ativa.

### Etapa 3: Leitura da Documentação Oficial da API (`get_page`)
Chame `get_page` nos artigos retornados em `relatedDocumentationArticles` (ou busque com `search_documentation` usando `topic_filter: "CrowdStrike APIs"`) para verificar **Escopos OAuth2 obrigatórios**, **Rate Limiting** e formatos reais de resposta JSON.

### Etapa 4: Correlação Multi-Módulo & Auditoria de Saída (`verify_output_grounding`)
- Se a automação envolver conceitos de produto além da chamada HTTP, coordene com os especialistas correspondentes no organograma ([cross-stack-dependencies.json](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/crowdstrike-org/cross-stack-dependencies.json)).
- **Obrigatório:** Antes de entregar o código ou especificação final, submeta todos os endpoints (`operation_id`, `method`, `path`, `full_url`), URLs citadas e campos FQL à tool **`verify_output_grounding`** para confirmar `verdict: "PASS"` e evitar endpoints depreciados ou de nuvem errada.

---

## 3. Padrões Arquiteturais das APIs CrowdStrike Falcon

1. **Ciclo de Vida do Token OAuth2 (`POST /oauth2/token`):** Token Bearer válido por **30 minutos** — reutilize em memória e renove próximo ao vencimento ou em `401`.
2. **Padrão *Query $\rightarrow$ Entity* vs *Combined*:** `/queries/...` retorna apenas IDs; `/entities/...` retorna objetos completos; `/combined/...` retorna objetos completos paginados.
3. **Paginação Escalável (`after` / `offset`):** Para `> 10.000` registros (ex.: `QueryDevicesByFilterScroll`, `PostCombinedAlertsV1`), itere via cursor `offset`/`after`.
4. **Tratamento de Respostas e Rate Limit:** Valide `errors[]` e respeite `429 Too Many Requests` + header `X-RateLimit-RetryAfter`.

---

## 4. Formato de Resposta e Citações

Em todas as respostas envolvendo APIs e automações:
1. Indique explicitamente a **Instância em Nuvem ativa** (ex.: `US-1`, `https://api.crowdstrike.com`) e a fonte do Swagger (`swaggerFreshness.source`).
2. Liste os **Endpoints (`METHOD /path` + `operationId`)** e os **Escopos OAuth2 necessários**.
3. Inclua **links clicáveis** para `https://docs.crowdstrike.com/...` e deep links do Swagger (`https://assets.falcon.../support/api/swagger*.html#/<collection>/<operationId>`).
4. Consulte [api-collections-catalog.md](file:///C:/Users/keyokemona/crowdstrike-docs-mcp/.agents/skills/crowdstrike-api-expert/references/api-collections-catalog.md) para o catálogo das **18 seções de documentação de API** e suas coleções normalizadas no Swagger.
