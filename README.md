# 🦅 CrowdStrike Falcon Documentation MCP Server & Multi-Agent Ecosystem

[![Node.js Version](https://img.shields.io/badge/Node.js-%3E%3D18.0.0-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Model Context Protocol](https://img.shields.io/badge/MCP-1.0+-blue?logo=anthropic&logoColor=white)](https://modelcontextprotocol.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CrowdStrike Falcon](https://img.shields.io/badge/Platform-CrowdStrike%20Falcon-red?logo=crowdstrike&logoColor=white)](https://docs.crowdstrike.com)

Servidor **Model Context Protocol (MCP)** e ecossistema de agentes especialistas projetado para conectar assistentes de IA (como **Google Antigravity**, **Claude Desktop**, **Cursor**, **VS Code** e outros clientes MCP) à **documentação oficial completa e privada da CrowdStrike Falcon** ([docs.crowdstrike.com](https://docs.crowdstrike.com)).

Permite realizar buscas facetadas por tópicos, extrair artigos e manuais técnicos completos convertidos em Markdown limpo, acompanhar Release Notes em tempo real e orquestrar análises correlacionadas entre os **30 tópicos oficiais** da plataforma Falcon.

---

## 📑 Sumário

- [Por que este projeto existe?](#-por-que-este-projeto-existe)
- [Como o MCP Funciona (Arquitetura)](#-como-o-mcp-funciona-arquitetura)
- [Principais Funcionalidades](#-principais-funcionalidades)
- [Pré-requisitos](#-pré-requisitos)
- [Instalação e Build Local](#-instalação-e-build-local)
- [Configuração nos Clientes MCP](#-configuração-nos-clientes-mcp)
  - [Google Antigravity](#1-google-antigravity)
  - [Claude Desktop](#2-claude-desktop)
  - [Cursor IDE](#3-cursor-ide)
  - [VS Code (Continue / Roo Code / Cline)](#4-vs-code-continue--roo-code--cline)
- [Primeiro Acesso: Como Funciona a Autenticação SSO](#-primeiro-acesso-como-funciona-a-autenticação-sso)
  - [Fluxo A: Autenticação "Just-in-Time" ao perguntar](#fluxo-a-autenticação-just-in-time-ao-perguntar)
  - [Fluxo B: Autenticação manual prévia](#fluxo-b-autenticação-manual-prévia)
  - [Preciso manter o Chrome aberto?](#preciso-manter-o-chrome-aberto)
- [Ferramentas MCP Disponíveis (Tools)](#-ferramentas-mcp-disponíveis-tools)
- [Catálogo dos 30 Tópicos Oficiais](#-catálogo-dos-30-tópicos-oficiais)
- [Exemplos de Consultas no Dia a Dia](#-exemplos-de-consultas-no-dia-a-dia)
- [Segurança e Privacidade](#-segurança-e-privacidade)
- [Troubleshooting & Resolução de Problemas](#-troubleshooting--resolução-de-problemas)
- [Contribuindo](#-contribuindo)
- [Licença](#-licença)

---

## 🎯 Por que este projeto existe?

A documentação oficial da CrowdStrike (`https://docs.crowdstrike.com`) é hospedada na plataforma **Fluid Topics** e fica protegida atrás do **CrowdStrike Falcon SSO** corporativo (com suporte a múltiplos Cloud Realms: `us-1`, `us-2`, `us-3`, `eu-1`, `us-gov-1`, `us-gov-2` e `sa-1`).

Modelos de linguagem convencionais sofrem de três limitações graves ao lidar com CrowdStrike Falcon:
1. **Falta de acesso à documentação autenticada:** Modelos públicos não conseguem acessar as páginas internas com detalhes de sensores, campos EDR e configurações de prevenção.
2. **Corte temporal de conhecimento (Knowledge Cutoff):** Não acompanham novos recursos do Next-Gen SIEM, novos eventos do sensor, integrações do Falcon Onum ou releases semanais da plataforma.
3. **Alucinações de sintaxe:** Confusão frequente de sintaxe CQL (*CrowdStrike Query Language*) com Splunk SPL ou KQL.

O `crowdstrike-docs-mcp` resolve isso fornecendo uma ponte transparente, segura e nativa para que os modelos pesquisem e consultem a documentação viva da CrowdStrike.

---

## 🏗️ Como o MCP Funciona (Arquitetura)

```mermaid
flowchart TD
    subgraph Client ["Cliente MCP (Antigravity / Claude Desktop / Cursor)"]
        User["Usuário / Engenheiro SecOps"]
        LLM["Modelo LLM (Claude, Gemini, etc.)"]
    end

    subgraph MCP ["Servidor MCP (crowdstrike-docs-mcp)"]
        Server["MCP Server (Stdio Transport)"]
        SessionMgr["Session Manager"]
        DocsClient["CrowdStrike Docs Client"]
        Turndown["Turndown Engine (DITA HTML -> Markdown)"]
    end

    subgraph Auth ["Autenticação Local"]
        LocalCache[("~/.crowdstrike-docs-mcp/session.json")]
        CDP["Chrome DevTools Protocol (:9222)"]
    end

    subgraph CS ["CrowdStrike Falcon Platform"]
        SSO["Falcon SSO / IdP (MFA, Okta, Entra ID)"]
        FluidAPI["Fluid Topics API (docs.crowdstrike.com)"]
    end

    User -->|Pergunta técnica| LLM
    LLM -->|Chama tool MCP| Server
    Server --> DocsClient
    DocsClient --> SessionMgr

    SessionMgr -->|1. Verifica sessão| LocalCache
    LocalCache -.->|Se inválida/inexistente| CDP
    CDP -.->|Abre Chrome para login| SSO
    SSO -.->|Captura cookies SSO| SessionMgr
    SessionMgr -->|Salva sessão renovada| LocalCache

    DocsClient -->|2. Chamada autenticada| FluidAPI
    FluidAPI -->|HTML / DITA XML / JSON| Turndown
    Turndown -->|Markdown estruturado| Server
    Server -->|Resposta fundamentada com links| LLM
    LLM -->|Resposta final com citações| User
```

1. **Protocolo Padrão MCP:** Comunica-se via `stdio` usando o padrão oficial da Anthropic/Model Context Protocol.
2. **Fluid Topics API:** Conecta-se diretamente aos endpoints da API do portal (`/api/khub/search/standard`, `/api/khub/maps/...`, `/internal/api/webapp/authentication/session`).
3. **Persistência de Sessão Local:** Armazena a sessão autenticada em `~/.crowdstrike-docs-mcp/session.json` com permissões do usuário do sistema operacional.
4. **Conversão Limpa de DITA para Markdown:** Transforma a estrutura complexa de tabelas, caixas de nota e blocos de código DITA em Markdown limpo com GitHub Flavored Markdown (GFM).

---

## ⚡ Principais Funcionalidades

- **🔒 Gerenciamento Automático de Sessão SSO:** Suporta qualquer nuvem comercial e governamental da CrowdStrike (`US-1`, `US-2`, `US-3`, `EU-1`, `GOV-US-1`, `GOV-US-2`, `SA-1`).
- **🌐 Operação 100% Headless após o Login:** Não requer manter o navegador Google Chrome aberto durante o uso diário. O Chrome só é acionado caso a sessão expire e precise de nova autenticação.
- **🎯 30 Tópicos Oficiais Mapeados:** Permite filtrar buscas exatamente dentro do escopo de interesse (Next-Gen SIEM, Identity Protection, Falcon Onum, Fusion SOAR, Sensores, etc.).
- **🧩 Extração Completa de Artigos:** Recupera o corpo integral de manuais técnicos com preservação de comandos, parâmetros, tabelas e listas de subtópicos filhos.
- **🗞️ Suporte Nativo a Release Notes:** Filtro dedicado para inspecionar notas de versões de produtos, agentes e atualizações recentes da nuvem Falcon.
- **🤖 Pronto para Multi-Agentes:** Acompanha skills e regras prontas para orquestração de subagentes especialistas e correlação cruzada de incidentes ponta a ponta.

---

## 📦 Pré-requisitos

Antes de iniciar, certifique-se de possuir em seu ambiente:

1. **Node.js**: Versão **`18.0.0`** ou superior (recomendado Node.js 20 LTS ou 22).
2. **Google Chrome**: Instalado no caminho padrão do sistema operacional (utilizado apenas no primeiro login para autenticação via SSO/MFA).
3. **Acesso à CrowdStrike Falcon**: Credenciais ativas com permissão de acesso à documentação em `https://docs.crowdstrike.com`.
4. **Um Cliente MCP**: Como Google Antigravity, Claude Desktop, Cursor, VS Code (com Continue ou Roo Code) ou qualquer ferramenta compatível com MCP via Stdio.

---

## 🚀 Instalação e Build Local

### 1. Clonar o repositório

```bash
git clone https://github.com/SEU-USUARIO/crowdstrike-docs-mcp.git
cd crowdstrike-docs-mcp/crowdstrike-docs-mcp
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Compilar o TypeScript

```bash
npm run build
```

O comando compilará os arquivos TypeScript (`src/`) para JavaScript em `dist/index.js`.

### 4. Executar os Testes E2E e a Bateria Completa de Auditoria (4 Suítes)

Para verificar a integridade básica das ferramentas:

```bash
npm test
```

Para executar a **bateria completa de avaliação nos 4 cenários** (Auth & Zero-Cache Freshness, Cobertura Integral das 31 Categorias & 18 Seções de API, Organograma de 58 Agentes & Correlação Cross-Stack, e Auditor Anti-Alucinação):

```bash
npm run test:audit
```

*(Se você ainda não estiver autenticado, o teste informará que a sessão precisa ser inicializada).*

---

## ⚙️ Configuração nos Clientes MCP

### 1. Google Antigravity

Adicione o servidor no seu arquivo `mcp_config.json` (localizado em `%USERPROFILE%\.gemini\antigravity-cli\mcp_config.json` no Windows ou `~/.gemini/antigravity-cli/mcp_config.json` no Linux/macOS):

```json
{
  "mcpServers": {
    "crowdstrike-docs": {
      "command": "node",
      "args": [
        "C:/caminho/para/crowdstrike-docs-mcp/crowdstrike-docs-mcp/dist/index.js"
      ]
    }
  }
}
```

> **Dica para Windows:** Utilize barras normais `/` no caminho do arquivo para evitar problemas de escape de caractere.

### 2. Claude Desktop

Abra o arquivo de configuração do Claude Desktop:
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

Adicione a entrada correspondente:

```json
{
  "mcpServers": {
    "crowdstrike-docs": {
      "command": "node",
      "args": [
        "/caminho/absoluto/para/crowdstrike-docs-mcp/crowdstrike-docs-mcp/dist/index.js"
      ]
    }
  }
}
```

Reinicie o Claude Desktop após salvar o arquivo. O ícone de martelo (ferramentas) exibirá as 5 tools do CrowdStrike Docs.

### 3. Cursor IDE

No Cursor:
1. Abra as **Configurações do Cursor** (`Settings` > `Features` > `MCP`).
2. Clique em **Add New MCP Server**.
3. Preencha:
   - **Name:** `crowdstrike-docs`
   - **Type:** `command`
   - **Command:** `node C:/caminho/para/crowdstrike-docs-mcp/crowdstrike-docs-mcp/dist/index.js`

### 4. VS Code (Continue / Roo Code / Cline)

No arquivo de configuração de servidores MCP da extensão:

```json
{
  "mcpServers": {
    "crowdstrike-docs": {
      "command": "node",
      "args": ["C:/caminho/para/crowdstrike-docs-mcp/crowdstrike-docs-mcp/dist/index.js"]
    }
  }
}
```

---

## 🔑 Primeiro Acesso: Como Funciona a Autenticação SSO

Uma das maiores vantagens deste projeto é que você **não precisa configurar tokens de API manualmente nem extrair cookies no DevTools**. O processo é interativo e transparente.

### Fluxo A: Autenticação "Just-in-Time" ao perguntar

Se você acabou de instalar o servidor e fizer qualquer pergunta técnica sobre CrowdStrike ao seu assistente de IA:

1. O assistente tentará invocar `search_documentation` ou `get_page`.
2. Como ainda não existe sessão local, o servidor retornará:
   > *"Sessão SSO não encontrada ou expirada em docs.crowdstrike.com. Execute a tool crowdstrike_login para autenticar."*
3. O assistente de IA identificará a mensagem e executará automaticamente a ferramenta **`crowdstrike_login`**.
4. Uma janela dedicada do Google Chrome será aberta automaticamente apontando para `https://docs.crowdstrike.com`.
5. Na janela aberta:
   - Clique em **Log in**.
   - Selecione sua nuvem Falcon (`US-1`, `US-2`, `EU-1`, etc.).
   - Conclua a autenticação corporativa (SSO, Okta, Azure AD/Entra ID, Ping) com seu token/MFA.
6. Assim que você entrar no portal, o servidor MCP detectará a sessão instantaneamente via **Chrome DevTools Protocol (CDP)**, salvará os cookies em `~/.crowdstrike-docs-mcp/session.json` e confirmará a autenticação.
7. O assistente prosseguirá respondendo sua pergunta original com base na documentação oficial.

### Fluxo B: Autenticação manual prévia

Você também pode realizar o login antes de começar a fazer perguntas. Basta pedir ao assistente:

> *"Por favor, verifique meu status de autenticação na documentação da CrowdStrike com `crowdstrike_auth_status` e, se necessário, abra o login com `crowdstrike_login`."*

Ou rodar via Node.js em linha de comando executando o teste:

```bash
npm test
```

### Preciso manter o Chrome aberto?

**Não!** 
Assim que o login for confirmado, os cookies de sessão ficam salvos em seu diretório de usuário (`~/.crowdstrike-docs-mcp/session.json`).

- O servidor MCP utiliza chamadas HTTP nativas diretas para a API da CrowdStrike.
- Você pode fechar a janela do Chrome imediatamente.
- O navegador só precisará ser aberto novamente quando a sua sessão corporativa expirar (o que geralmente leva dias ou semanas, dependendo da política de SSO da sua organização).

---

## 🛠️ Ferramentas MCP Disponíveis (14 Tools)

O servidor disponibiliza **14 ferramentas especializadas** (`v2.0.0`) com validação obrigatória de autenticação ao vivo (`requireAuthenticatedSession`) e **zero cache em memória**:

| Ferramenta | Descrição | Principais Argumentos |
|---|---|---|
| `crowdstrike_auth_status` | Verifica ao vivo (`no-cache`) se a sessão SSO está ativa contra `/internal/api/webapp/authentication/session` e valida a expiração real dos cookies CloudFront do Swagger. | `sync_from_chrome` (boolean, padrão: `true`) |
| `crowdstrike_login` | Abre o Chrome com porta de depuração remota para o usuário fazer login SSO, capturando automaticamente os cookies de sessão da documentação e do Swagger. | `timeout_seconds` (number, padrão: `240`), `force_new_login` (boolean), `open_swagger` (boolean) |
| `search_documentation` | Realiza buscas facetadas ao vivo na API da documentação. Suporta filtro por tópico oficial (`31` tópicos), `sub_category` (`13` de Sensor Events), `source_filter` (`5` fontes) e `deliverable_type`. | `query`, `topic_filter`, `sub_category`, `source_filter`, `deliverable_type`, `page_size` |
| `get_page` | Baixa o conteúdo integral ao vivo (sem cache de TOC) de uma página técnica e converte em Markdown estruturado, adaptando URLs de API/Swagger para a nuvem logada. | `map_id`, `content_id`, `toc_id`, `url` |
| `list_documentation_topics` | Exige sessão ativa. Lista os **31 tópicos oficiais**, **18 seções de API**, **5 fontes** e a taxonomia ao vivo do portal (`liveTaxonomy`), ou retorna a árvore TOC ao vivo de um tópico. | `topic_name` (opcional), `max_depth` (opcional) |
| `sweep_category_solutions` | **Especialista de Categoria:** varre ao vivo toda a árvore TOC de soluções de uma categoria junto com `Product Documentation`, `API Reference`, `Release Notes` e coleções Swagger mapeadas. | `topic_name`, `query`, `include_release_notes`, `include_api_reference`, `include_swagger_endpoints` |
| `search_api_endpoints` | Exige sessão ativa. Pesquisa nos endpoints oficiais do Swagger (priorizando Swagger ao vivo da nuvem sobre o catálogo integrado) e correlaciona com artigos `API Reference`. | `query`, `collection`, `method`, `include_docs`, `cloud_instance`, `force_refresh`, `limit` |
| `get_api_endpoint_spec` | Exige sessão ativa. Retorna a especificação técnica completa de um endpoint (`operation_id` ou `path` + `method`), parâmetros, campos FQL, payload templates, exemplos (`curl`/`FalconPy`/`TypeScript`) e docs correlacionadas. | `operation_id`, `path`, `method`, `cloud_instance`, `force_refresh`, `include_related_docs` |
| `verify_output_grounding` | **Auditor Anti-Alucinação:** verifica deterministicamente URLs (`docs.crowdstrike.com`), endpoints Swagger (`operation_id`, `method`, `path`, `full_url`), nomes oficiais de tópicos e termos técnicos ao vivo, retornando `groundingScore` e `verdict`. | `urls`, `api_endpoints`, `topic_names`, `technical_claims`, `cloud_instance` |
| `support_auth_status` | Verifica autenticação ativa no CrowdStrike Support Portal (`supportportal.crowdstrike.com`) via CDP sem cache. | — |
| `support_list_cases` | Lista casos de suporte do cliente autenticado com filtros por status e busca. | `status`, `search` |
| `support_get_case` | Obtém detalhes completos e thread cronológico de comentários de um caso de suporte. | `case_id_or_number` |
| `support_search_kb` | Pesquisa artigos KB, Tech Alerts e Release Notes no Support Portal (Coveo Quantic). | `query`, `tab`, `limit` |
| `support_get_article` | Extrai o conteúdo completo de um artigo ou Tech Alert do Support Portal em Markdown limpo. | `article_url_or_slug` |

---

## 🌐 Consulta Dinâmica de APIs & Swagger por Instância em Nuvem

Com base na instância em nuvem autenticada na sessão interativa (`realmName`), o servidor MCP resolve dinamicamente o **Base URL da API**, o **Endpoint OAuth2** e o **Link Oficial do Swagger** ([Accessing the CrowdStrike API specification (Swagger)](https://docs.crowdstrike.com/r/en-US/kgsgkjd3/w3ded7bf)):

| Instância (`realm`) | API Base URL | Especificação Swagger (Por Instância) |
|---|---|---|
| **US-1** (`us-1`) | `https://api.crowdstrike.com` | `https://assets.falcon.crowdstrike.com/support/api/swagger.html` |
| **US-2** (`us-2`) | `https://api.us-2.crowdstrike.com` | `https://assets.falcon.us-2.crowdstrike.com/support/api/swagger-us2.html` |
| **US-3** (`us-3`) | `https://api.us-3.crowdstrike.com` | `https://assets.falcon.us-3.crowdstrike.com/support/api/swagger.html` |
| **EU-1** (`eu-1`) | `https://api.eu-1.crowdstrike.com` | `https://assets.falcon.eu-1.crowdstrike.com/support/api/swagger-eu.html` |
| **SA-1** (`sa-1`) | `https://api.sa-1.crowdstrike.com` | `https://assets.falcon.sa-1.crowdstrike.com/support/api/swagger-sa.html` |
| **US-GOV-1** (`us-gov-1`) | `https://api.laggar.gcw.crowdstrike.com` | `https://assets.falcon.laggar.gcw.crowdstrike.com/support/api/swagger-eagle.html` |
| **US-GOV-2** (`us-gov-2`) | `https://api.us-gov-2.crowdstrike.mil` | `https://assets.falcon.us-gov-2.crowdstrike.mil/support/api/swagger.html` |

Além disso, o projeto conta com o **Organograma Empresarial de 58 Agentes** (`.agents/crowdstrike-org/org-chart.md` e `agents-registry.json`): 1 Coordenador, 2 Gates de Governança (`crowdstrike-auth-freshness-guardian` e `crowdstrike-output-auditor`), 6 Domain Leads, **31 Especialistas de Documentação** e **18 Especialistas de Seções de API (`crowdstrike-api-expert`)**.

---

## 📚 Catálogo dos 31 Tópicos Oficiais (Verificados em `docs.crowdstrike.com`)

A documentação da CrowdStrike é estruturada em **31 tópicos oficiais** (os 30 módulos do portal + `CrowdStrike Query Language`). O servidor MCP filtra com precisão cada um deles via `topic_filter`:

| # | Tópico Oficial (`topic_filter`) | Área / Escopo de Cobertura |
| :- | :--- | :--- |
| 1 | **AI Detection and Response** | Proteção, detecção e resposta para modelos de IA, LLMs e prompts |
| 2 | **Audit Logs** | Logs de auditoria de ações administrativas, sessões RTR e chaves de API |
| 3 | **Browser Security** | Segurança de extensões de navegador, sessões web e proteção contra phishing |
| 4 | **Charlotte AI** | Assistente de IA generativa para investigações, CQL e Agentic Workflows |
| 5 | **Cloud Security** | Falcon Cloud Security (CNAPP, CSPM, CWP, CIEM, ASPM), AWS/Azure/GCP/OCI, K8s e containers |
| 6 | **Counter Adversary Operations** | Threat Intelligence, perfis de adversários, IOCs, FalconX Sandbox, MalQuery e Recon |
| 7 | **CrowdStrike APIs** | OAuth2 API clients, escopos, REST/GraphQL/Event Streams APIs e SDKs (18 divisões) |
| 8 | **CrowdStrike Store** | Ecossistema CrowdStrike Store, apps parceiros e plugins |
| 9 | **Data Security** | Falcon Data Protection (DLP), descoberta de dados sensíveis e controle de exfiltração |
| 10 | **Endpoint Security** | Falcon Prevent (NGAV), Insight (EDR), Prevention/Response Policies, RTR, Device Control, Firewall e Exclusions |
| 11 | **Event Investigation** | Investigação de detecções, Incident Workbench, Threat Graph e Advanced Event Search |
| 12 | **Exposure Management** | Falcon Spotlight (CVE/ExPRT.AI), Falcon Discover, Falcon Surface (EASM) e Attack Path Analysis |
| 13 | **Falcon Guardian** | Monitoramento de agentes de IA no ambiente, skills e acesso a ferramentas |
| 14 | **Falcon Main View** | Painéis executivos principais, CrowdScore e visão consolidada de postura |
| 15 | **Falcon Management** | Usuários, RBAC, SSO/SAML, Host Groups e Falcon Flight Control (multi-CID/MSSP) |
| 16 | **Falcon Onum** | Pipelines de telemetria em tempo real, Listeners, Actions e Data Sinks para Next-Gen SIEM |
| 17 | **Falcon Shield** | SSPM (SaaS Security Posture Management), apps OAuth e riscos de identidade SaaS |
| 18 | **File Integrity Monitoring** | Falcon FileVantage: monitoramento em tempo real de arquivos, diretórios e registro Windows |
| 19 | **Foundry** | Plataforma Falcon Foundry para apps customizados, Functions, Collections, UI Extensions e CLI |
| 20 | **Fusion SOAR** | Playbooks, workflows, gatilhos, condições e orquestração automatizada de resposta |
| 21 | **Identity Protection and MFA** | Falcon Identity Protection (ITDR), AD/Entra ID/Okta, acesso condicional e MFA |
| 22 | **IT Automation** | Falcon for IT: live osquery, execução remota de scripts na frota e deployments |
| 23 | **Managed Detection and Response** | Falcon Complete MDR e Falcon OverWatch managed threat hunting |
| 24 | **New Falcon console experience** | Nova experiência de console (Kestrel), Workspaces e navegação unificada (`New Experience`) |
| 25 | **Next-Gen SIEM** | LogScale, Data Connectors, Parsers, Correlation Rules (13k+ templates), Lookup Files e Cases |
| 26 | **Third-Party Integrations** | Integrações de terceiros, conectores e ingestão (`ft:publicationId=KawajsUgcAyPYxW~C8lFRA`) |
| 27 | **Sensor Deployment and Maintenance** | Instalação/requisitos (Windows, Linux, Mac, K8s/Falcon Operator), Sensor/Content Update Policies e RFM |
| 28 | **Sensor Events Search** | Dicionário completo de telemetria (`event_simpleName`) nas **13 subcategorias** (incluindo `esxi`) |
| 29 | **Tools and Reference** | Utilitários de diagnóstico (CsDiag, Uninstall Tool), certificados e guias de referência |
| 30 | **XIoT Security** | Segurança ICS/OT/IoT industrial e sensores Long-Term Visibility (LTV) |
| 31 | **CrowdStrike Query Language** | Sintaxe completa CQL / LogScale (`ft:sourceId=crowdstrike_query_language`), funções e agregações |

---

## 💡 Exemplos de Consultas no Dia a Dia

Aqui estão exemplos reais de dúvidas técnicas que você pode enviar ao seu cliente MCP:

### 1. Dicionário de Eventos do Sensor e Next-Gen SIEM (CQL)
> *"Explique o que é o evento `ProcessRollup2` e monte uma consulta CQL no Next-Gen SIEM correlacionando processos suspeitos com consultas de DNS anômalas registradas em `DnsRequest`."*

### 2. Políticas de Prevenção de Endpoint
> *"O que faz a configuração de Prevention Policy para Windows 'Terminate non-executables on write' e quais são as recomendações para sua ativação sem quebrar aplicações legítimas?"*

### 3. Release Notes e Novidades Recentes
> *"Quais foram os últimos Release Notes lançados para o Falcon Identity Protection e Privileged Access no mês passado? Traga os links oficiais de cada artigo."*

### 4. Engenharia de Dados com Falcon Onum
> *"Como configurar um pipeline no Falcon Onum para receber logs de firewall via syslog, mascarar campos sensíveis com Regex e despachar os eventos limpos para o Next-Gen SIEM?"*

### 5. Resposta a Incidentes com Fusion SOAR & RTR
> *"Construa um playbook no Fusion SOAR que, ao detectar uma atividade de ransomware de alta severidade, coloque o endpoint em Network Containment e execute um script RTR para coletar o histórico de comandos."*

---

## 🔐 Segurança e Privacidade

Este projeto foi construído seguindo os mais rigorosos padrões de segurança:

- **Armazenamento Seguro e Isolado:** Os cookies da sua sessão SSO são armazenados exclusivamente na sua máquina local em `~/.crowdstrike-docs-mcp/session.json` com permissões restritas à sua conta de usuário.
- **Zero Vazamento de Credenciais:** As credenciais e cookies **nunca** são transmitidos para terceiros, telemetrias ou servidores externos.
- **Conexão Direta e Criptografada:** Todas as requisições ocorrem via HTTPS direto entre o seu computador e os endpoints oficiais da CrowdStrike (`https://docs.crowdstrike.com`).
- **Segurança no Git:** O arquivo `.gitignore` do repositório já vem pré-configurado para ignorar `session.json`, `node_modules` e o diretório de perfil temporário do Chrome (`chrome-profile/`). **Nunca faça commit da sua pasta `session.json`**.

---

## 🔧 Troubleshooting & Resolução de Problemas

### 1. Erro: "Sessão SSO não encontrada ou expirada"
- **Causa:** O cookie de autenticação atingiu o tempo limite estipulado pelo seu provedor de identidade.
- **Solução:** Peça ao assistente para executar `crowdstrike_login` ou rode `npm test` no terminal. A janela do Chrome se abrirá para uma rápida reautenticação.

### 2. Erro de conexão CDP na porta 9222
- **Causa:** Outra instância do Google Chrome já está em execução ocupando a porta de depuração ou sem a flag de depuração ativada.
- **Solução:** Feche todas as instâncias do Chrome em execução ou termine processos órfãos (`taskkill /F /IM chrome.exe` no Windows ou `pkill chrome` no Linux/macOS) e invoque novamente `crowdstrike_login`.

### 3. Erro "Cannot find module ... dist/index.js"
- **Causa:** O código TypeScript ainda não foi compilado.
- **Solução:** Acesse a pasta `crowdstrike-docs-mcp` e execute:
  ```bash
  npm run build
  ```

### 4. Ambiente corporativo com Proxy / Firewall SSL Inspection
- Se sua estação corporativa utiliza proxy intermediário ou inspeção SSL, configure a variável de ambiente do Node.js caso ocorram erros de certificado:
  ```bash
  set NODE_EXTRA_CA_CERTS=C:\caminho\para\certificado-ca-empresa.pem
  ```

---

## 🤝 Contribuindo

Contribuições da comunidade de segurança e engenharia são muito bem-vindas!

1. Faça um Fork do projeto.
2. Crie uma branch para a sua funcionalidade (`git checkout -b feature/minha-feature`).
3. Faça commit das suas alterações (`git commit -m 'feat: Adiciona novo filtro de busca'`).
4. Envie para o GitHub (`git push origin feature/minha-feature`).
5. Abra um **Pull Request**.

---

## 📄 Licença

Distribuído sob a licença **MIT**. Consulte o arquivo `LICENSE` para mais detalhes.

---

*Aviso: Este projeto é uma ferramenta de integração open-source orientada a comunidade para uso com a plataforma Model Context Protocol (MCP). CrowdStrike, Falcon e seus respectivos logotipos são marcas registradas da CrowdStrike, Inc.*
