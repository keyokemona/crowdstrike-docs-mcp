# crowdstrike-docs-mcp

Package Node.js/TypeScript do servidor **Model Context Protocol (MCP)** para a documentação oficial da CrowdStrike Falcon.

Consulte a documentação completa e o guia de configuração passo a passo no [README principal do projeto](../README.md).

## Instalação Rápida

```bash
npm install
npm run build
npm test
```

## Ferramentas MCP (7 Tools)

- `crowdstrike_auth_status` — Checa o status, realm da sessão SSO ativa e URLs da instância (API Base URL e Swagger URL).
- `crowdstrike_login` — Inicia o fluxo interativo de login SSO via Chrome e captura os cookies da documentação e do Swagger.
- `search_documentation` — Busca facetada na API da CrowdStrike (30 tópicos oficiais).
- `get_page` — Extrai artigos completos e converte em Markdown estruturado (adaptando URLs para a instância logada).
- `list_documentation_topics` — Lista os 30 tópicos oficiais e a árvore de conteúdo (TOC).
- `search_api_endpoints` — Busca entre 2.028+ endpoints do Swagger (141 coleções) e 5.612 artigos de `API Reference` dinamicamente ajustados à instância logada (`us-1`, `us-2`, `us-3`, `eu-1`, `sa-1`, `us-gov-1`, `us-gov-2`).
- `get_api_endpoint_spec` — Retorna a especificação técnica completa de qualquer endpoint (`operation_id` ou `path`), parâmetros, filtros FQL, templates de payload JSON, exemplos de código (`curl`, `FalconPy`, `TypeScript`) e documentação correlacionada.

## Execução Manual

```bash
node dist/index.js
```
