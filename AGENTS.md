# Workspace Rules — CrowdStrike Falcon Documentation & API/Swagger MCP Multi-Agent System

Este workspace contém o servidor MCP **`crowdstrike-docs-mcp`** (`./crowdstrike-docs-mcp`) e o ecossistema multi-agente para os **30 tópicos oficiais** da documentação da CrowdStrike Falcon e para as **APIs REST / Especificação Swagger** dinâmicas por instância em nuvem (`us-1`, `us-2`, `us-3`, `eu-1`, `sa-1`, `us-gov-1`, `us-gov-2`).

- Para consultas à documentação da CrowdStrike Falcon, ative a skill `crowdstrike-falcon-docs` ([SKILL.md](file:///C:/Users/keyokemona/agy/.agents/skills/crowdstrike-falcon-docs/SKILL.md)) e utilize as tools do servidor MCP `crowdstrike-docs`.
- Para consultas sobre **APIs da CrowdStrike, endpoints Swagger, OAuth2, SDKs (`FalconPy`, `PSFalcon`, `goFalcon`) ou criação de automações e integrações externas**, ative a skill `crowdstrike-api-expert` ([SKILL.md](file:///C:/Users/keyokemona/agy/.agents/skills/crowdstrike-api-expert/SKILL.md)) e utilize as tools `search_api_endpoints`, `get_api_endpoint_spec`, `search_documentation` (`topic_filter: "CrowdStrike APIs"`) e `get_page`.
- Sempre escope buscas por `topic_filter` entre os 30 tópicos oficiais e realize correlação cruzada quando a dúvida abranger múltiplos módulos da plataforma Falcon + APIs.
