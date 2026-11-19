# crowdstrike-docs-mcp

Package Node.js/TypeScript do servidor **Model Context Protocol (MCP)** (`v2.0.0`) para a documentação oficial da CrowdStrike Falcon, Swagger/OpenAPI dinâmico por nuvem e Support Portal.

Consulte a documentação completa, o organograma multi-agente (58 agentes) e o guia de configuração no [README principal do projeto](../README.md).

## Instalação & Testes Rápidos

```bash
npm install
npm run build
npm test
npm run test:audit
```

## Ferramentas MCP (14 Tools)

- `crowdstrike_auth_status` — Checa ao vivo (`no-cache`) o status da sessão SSO, realm ativo, URLs da instância e expiração real dos cookies CloudFront do Swagger.
- `crowdstrike_login` — Inicia o fluxo interativo de login SSO via Chrome e captura cookies da documentação e do Swagger (`open_swagger: true`).
- `search_documentation` — Busca ao vivo e facetada na API da CrowdStrike (31 tópicos oficiais, 13 subcategorias de `Sensor Events`, 5 fontes `source_filter`, 3 tipos `deliverable_type`).
- `get_page` — Extrai artigos completos ao vivo (sem cache de TOC) e converte em Markdown estruturado adaptado à nuvem logada.
- `list_documentation_topics` — Exige autenticação; lista os 31 tópicos oficiais, 18 seções de API, 5 fontes e taxonomia ao vivo do portal ou o TOC ao vivo de um tópico.
- `sweep_category_solutions` — Varre ao vivo todas as soluções (TOC + Product Docs + API Reference + Release Notes + Swagger collections) de uma categoria.
- `search_api_endpoints` — Exige autenticação; busca endpoints do Swagger priorizando a especificação ao vivo da nuvem e correlaciona com `API Reference`.
- `get_api_endpoint_spec` — Exige autenticação; retorna especificação completa, parâmetros, filtros FQL, payloads JSON, code snippets e docs correlacionadas.
- `verify_output_grounding` — Gate anti-alucinação determinístico que verifica URLs, endpoints Swagger, cloud realm, tópicos oficiais e termos técnicos ao vivo.
- `support_auth_status`, `support_list_cases`, `support_get_case`, `support_search_kb`, `support_get_article` — Ferramentas do Customer Center / Support Portal (`supportportal.crowdstrike.com`) via CDP sem cache.

## Execução Manual

```bash
node dist/index.js
```
