---
name: crowdstrike-api-expert
description: Specialized agent skill for CrowdStrike Falcon REST APIs, Swagger/OpenAPI specifications dynamically resolved by cloud instance (us-1, us-2, us-3, eu-1, sa-1, us-gov-1, us-gov-2), OAuth2 API clients and scopes, SDKs (FalconPy, PSFalcon, goFalcon, Rusty Falcon, FalconJS), and building external automations and integrations 100% grounded in official CrowdStrike documentation and Swagger specs.
---

# CrowdStrike Falcon API & Automation Architect (`crowdstrike-api-expert`)

Ative esta skill sempre que o usuário solicitar:
- Consulta a endpoints da API REST ou especificação **Swagger / OpenAPI** da CrowdStrike Falcon.
- Criação de **scripts, automações, integrações externas, microsserviços ou pipelines** que consumam as APIs da CrowdStrike (em Python/`FalconPy`, PowerShell/`PSFalcon`, Go/`goFalcon`, TypeScript/Node.js, Rust, `curl`, etc.).
- Dúvidas sobre **OAuth2 (`POST /oauth2/token`)**, escopos de API Client (*API Scopes*), paginação (`after`, `offset`, `scroll`), filtros **FQL (*Falcon Query Language*)**, ou arquitetura de chamadas (*Query $\rightarrow$ Entity* vs *Combined*).
- Integração de APIs com conceitos de qualquer um dos **30 tópicos oficiais** (Next-Gen SIEM, Real Time Response, Endpoint Security, Identity Protection, Cloud Security, Exposure Management, Fusion SOAR, Charlotte AI, etc.).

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

> **Regra de Ouro:** As tools `search_api_endpoints` e `get_api_endpoint_spec` detectam automaticamente a instância ativa da sessão SSO (`session.json` $\rightarrow$ `realmName`) e já constroem todas as URLs de endpoint (`fullEndpointUrl`), tokens (`oauth2TokenUrl`) e deep links do Swagger (`swaggerUrl`) para a nuvem correta do analista.

---

## 2. Fluxo de Trabalho Obrigatório para Arquitetura de APIs e Automações

Nunca adivinhe nomes de endpoints, parâmetros, corpos JSON ou escopos OAuth2. Siga rigorosamente este fluxo em 4 etapas usando o servidor MCP `crowdstrike-docs`:

### Etapa 1: Descoberta de Endpoints (`search_api_endpoints`)
Execute `search_api_endpoints` passando `query` e/ou `collection` (ex.: `collection: "alerts"`, `collection: "hosts"`, `collection: "real_time_response"`, `collection: "prevention_policies"`, `collection: "ngsiem"`, `collection: "workflows"`):
- Retorna os endpoints do **Swagger** (entre os **2.028 endpoints oficiais** distribuídos em **141 coleções de API**) com `operationId`, `method`, `path`, `fullEndpointUrl` e `swaggerUrl`.
- Retorna simultaneamente os artigos de documentação oficial (`relatedDocumentationArticles`) do mapa **CrowdStrike APIs** (`_WqCywwxJjjdQEp_qv6cKA`, com **5.612 artigos** de `API Reference` no `docs.crowdstrike.com`).

### Etapa 2: Inspeção da Especificação Técnica (`get_api_endpoint_spec`)
Para cada endpoint que fará parte da automação, chame `get_api_endpoint_spec` com `operation_id` ou `path`:
- Obtenha a lista exata de **parâmetros** (`in: "query"`, `"path"`, `"header"`, `"body"`, `"formData"`), tipos de dados, valores padrão e obrigatoriedade (`required`).
- Obtenha a lista de **campos de filtro FQL (`fqlFilterFields`)** suportados no parâmetro `filter`.
- Obtenha os **templates de payload JSON (`payloadTemplates`)** para requisições `POST`/`PATCH`/`PUT`.
- Obtenha os **exemplos de código base (`codeExamples`)** em `curl`, `Python (FalconPy)` e `TypeScript (fetch)` pré-configurados para a nuvem ativa.

### Etapa 3: Leitura da Documentação Oficial da API (`get_page`)
Chame `get_page` nos artigos retornados em `relatedDocumentationArticles` (ou busque com `search_documentation` usando `topic_filter: "CrowdStrike APIs"`) para verificar:
- **Escopos OAuth2 obrigatórios (*API Client Scopes*)** (ex.: `Alerts: Read`, `Alerts: Write`, `Hosts: Read`, `Real time response (admin): Write`).
- **Limites de taxa (*Rate Limiting*)** e restrições específicas do endpoint.
- **Exemplos reais de resposta JSON (`resources`, `meta`, `errors`)** documentados pela CrowdStrike.

### Etapa 4: Correlação Multi-Módulo (Quando Aplicável)
Se a automação envolver conceitos de produto além da chamada HTTP (ex.: campos de telemetria `ProcessRollup2` / `DnsRequest`, sintaxe CQL do Next-Gen SIEM, configurações de Prevention Policy ou scripts RTR):
- Combine `search_documentation` + `get_page` nos tópicos correspondentes (`Sensor Events Search`, `Next-Gen SIEM`, `Endpoint Security`, `Fusion SOAR`, etc.) ou delegue a subagentes especialistas por tópico.

---

## 3. Padrões Arquiteturais das APIs CrowdStrike Falcon

Ao escrever código ou desenhar automações para o usuário, aplique sempre as boas práticas oficiais da CrowdStrike:

1. **Ciclo de Vida do Token OAuth2 (`POST /oauth2/token`):**
   - Cada token Bearer tem validade de **30 minutos**.
   - **Nunca** solicite um novo token a cada requisição HTTP (isso esgota o *rate limit*). Reutilize o token em memória e renove-o próximo ao vencimento (ex.: aos 25–28 minutos) ou ao receber `401 Unauthorized`.
2. **Padrão em Duas Etapas (*Query $\rightarrow$ Entity*) vs *Combined*:**
   - A maioria das APIs do Falcon segue o padrão:
     1. **Query Endpoint (`/queries/<recurso>/v1`)**: Recebe filtros FQL (`filter`), `limit`, `offset`/`after` e `sort`, retornando **apenas uma lista de IDs** (`resources: ["id1", "id2", ...]`).
     2. **Entity Endpoint (`/entities/<recurso>/v1` ou `/v2`)**: Recebe a lista de IDs (via query `?ids=...` ou body `{"ids": [...]}`) e retorna os **objetos completos** com todos os detalhes.
   - Alguns módulos oferecem **Combined Endpoints (`/combined/<recurso>/v1`)**, que já retornam os objetos completos em uma única chamada (verifique sempre na descrição do Swagger se há limite de paginação com token `after`).
3. **Paginação Escalável (`after` / `offset`):**
   - Para grandes volumes de dados (`> 10.000` registros, como em `QueryDevicesByFilterScroll` ou `PostCombinedAlertsV1`), utilize sempre os endpoints baseados em cursor/token (`offset` de scroll ou token `after` retornado em `meta.pagination.after`), encerrando o loop quando o token não vier mais presente ou `resources` vier vazio.
4. **Tratamento de Respostas e Erros Padrão Falcon:**
   - Toda resposta REST do Falcon possui a estrutura `{ "meta": { "query_time": ..., "pagination": ..., "trace_id": "..." }, "resources": [...], "errors": [...] }`.
   - Sempre valide o array `errors` e implemente *exponential backoff* para `429 Too Many Requests` (respeitando `X-RateLimit-RetryAfter`).

---

## 4. Formato de Resposta e Citações

Em todas as respostas envolvendo APIs e automações:
1. Indique explicitamente a **Instância em Nuvem ativa** (ex.: `US-1`, `https://api.crowdstrike.com`) usada para gerar os endpoints.
2. Liste os **Endpoints (`METHOD /path` + `operationId`)** e os **Escopos OAuth2 necessários**.
3. Inclua **links clicáveis** tanto para:
   - Os artigos oficiais em `https://docs.crowdstrike.com/...`
   - Os deep links diretos no Swagger da instância (`https://assets.falcon.../support/api/swagger*.html#/<collection>/<operationId>`).
4. Consulte [api-collections-catalog.md](file:///C:/Users/keyokemona/agy/.agents/skills/crowdstrike-api-expert/references/api-collections-catalog.md) para a lista completa das seções de documentação de API e coleções do Swagger.
