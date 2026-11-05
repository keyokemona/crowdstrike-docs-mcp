# crowdstrike-docs-mcp

Package Node.js/TypeScript do servidor **Model Context Protocol (MCP)** para a documentação oficial da CrowdStrike Falcon.

Consulte a documentação completa e o guia de configuração passo a passo no [README principal do projeto](../README.md).

## Instalação Rápida

```bash
npm install
npm run build
npm test
```

## Ferramentas MCP

- `crowdstrike_auth_status` — Checa o status e realm da sessão SSO ativa.
- `crowdstrike_login` — Inicia o fluxo interativo de login SSO via Chrome e captura os cookies.
- `search_documentation` — Busca facetada na API da CrowdStrike (30 tópicos oficiais).
- `get_page` — Extrai artigos completos e converte em Markdown estruturado.
- `list_documentation_topics` — Lista os 30 tópicos oficiais e a árvore de conteúdo (TOC).

## Execução Manual

```bash
node dist/index.js
```
