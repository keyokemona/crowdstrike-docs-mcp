# Regras de Orquestração e Especialistas CrowdStrike Falcon Docs

Sempre que o usuário fizer perguntas técnicas sobre **CrowdStrike Falcon** (qualquer módulo, sensor, API, CQL, Next-Gen SIEM, Falcon Onum, Fusion SOAR, Cloud Security, Identity Protection, Exposure Management, etc.):

1. **Fonte Oficial Obrigatória (`crowdstrike-docs` MCP):**
   - Utilize sempre o servidor MCP `crowdstrike-docs` (`search_documentation`, `get_page`, `list_documentation_topics`, `crowdstrike_auth_status`, `crowdstrike_login`) para consultar a documentação oficial em `https://docs.crowdstrike.com`.
   - Se a sessão estiver expirada, acione `crowdstrike_login` para que o usuário renove o SSO na janela do Chrome.

2. **Especialização por Tópico (30 Tópicos Oficiais):**
   - Sempre escope as buscas usando `topic_filter` correspondente ao(s) tópico(s) envolvido(s) na pergunta (consulte `.agents/skills/crowdstrike-falcon-docs/references/topics-catalog.md`).
   - Para perguntas que envolvam **múltiplos módulos** (ex.: telemetria do sensor $\rightarrow$ pipeline no Falcon Onum $\rightarrow$ regra CQL no Next-Gen SIEM $\rightarrow$ playbook no Fusion SOAR), execute buscas/subagentes especialistas para cada tópico envolvido e **correlacione** as respostas, demonstrando o fluxo técnico ponta a ponta.

3. **Citações Exatas:**
   - Sempre inclua links clicáveis para os artigos oficiais consultados em `https://docs.crowdstrike.com/...` com seus títulos reais.
