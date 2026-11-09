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

### 4. Executar os Testes E2E (Opcional, mas recomendado)

Para verificar a integridade da compilação e das ferramentas:

```bash
npm test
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

## 🛠️ Ferramentas MCP Disponíveis (Tools)

O servidor disponibiliza **7 ferramentas especializadas** para o modelo de linguagem:

| Ferramenta | Descrição | Principais Argumentos |
|---|---|---|
| `crowdstrike_auth_status` | Verifica se a sessão SSO local está ativa, validando contra `/internal/api/webapp/authentication/session`. Retorna o usuário, instância em nuvem (`us-1`, `us-2`, `eu-1`, etc.), URL Base da API, endpoint OAuth2 e link do Swagger. | `sync_from_chrome` (boolean, padrão: `true`) |
| `crowdstrike_login` | Abre o Chrome com porta de depuração remota para o usuário fazer login SSO, capturando automaticamente os cookies de sessão da documentação e do Swagger. | `timeout_seconds` (number, padrão: `240`), `force_new_login` (boolean), `open_swagger` (boolean) |
| `search_documentation` | Realiza buscas facetadas e textuais na API da documentação. Suporta filtro por tópico oficial, subcategorias e tipo de documento. | `query` (string), `topic_filter` (string), `sub_category` (string), `deliverable_type` (string), `page_size` (number) |
| `get_page` | Baixa o conteúdo integral de uma página técnica da documentação e a converte em Markdown estruturado, ajustando URLs de API/Swagger para a nuvem logada. | `map_id` (string), `content_id` (string), `url` (string, alternativa) |
| `list_documentation_topics` | Lista todos os 30 tópicos oficiais mapeados na plataforma e permite navegar pela Árvore de Conteúdo (TOC) de qualquer tópico. | `topic_name` (string, opcional), `max_depth` (number, opcional) |
| `search_api_endpoints` | Pesquisa entre **2.028+ endpoints oficiais do Swagger** (141 coleções de API) dinamicamente ajustados à instância em nuvem logada (`us-1`, `us-2`, `us-3`, `eu-1`, `sa-1`, `us-gov-1`, `us-gov-2`) e correlaciona com os **5.612 artigos de `API Reference`** em `docs.crowdstrike.com`. | `query` (string), `collection` (string), `method` (string), `include_docs` (boolean), `cloud_instance` (string), `limit` (number) |
| `get_api_endpoint_spec` | Retorna a especificação técnica completa de qualquer endpoint da API CrowdStrike (`operation_id` ou `path` + `method`), incluindo parâmetros, campos de filtro FQL, templates de payload JSON, exemplos prontos em `curl` / `FalconPy` / `TypeScript` e artigos correlacionados da documentação. | `operation_id` (string), `path` (string), `method` (string), `cloud_instance` (string), `include_related_docs` (boolean) |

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

Além disso, o projeto conta com o agente/skill especialista **`crowdstrike-api-expert`** (`.agents/skills/crowdstrike-api-expert/SKILL.md`), projetado para arquitetar scripts, microsserviços e automações externas 100% fundamentadas no Swagger e na documentação oficial da CrowdStrike.

---

## 📚 Catálogo dos 30 Tópicos Oficiais

A documentação da CrowdStrike é estruturada em **30 tópicos oficiais**. O servidor MCP permite filtrar pesquisas especificamente por qualquer um deles através do parâmetro `topic_filter`:

| # | Tópico Oficial (`topic_filter`) | Área / Escopo de Cobertura |
|---|---|---|
| 1 | **Sensor Deployment and Maintenance** | Instalação, atualização e suporte de sensores Windows, Linux e macOS |
| 2 | **Sensor Events Search** | Dicionário de telemetria EDR (`ProcessRollup2`, `DnsRequest`, `NetworkConnect`) |
| 3 | **Next-Gen SIEM** | Arquitetura NGSIEM, sintaxe CQL, ingestão de dados e regras de correlação |
| 4 | **Falcon Onum** | Pipelines de ingestão, parsing, transformações e roteamento de logs de terceiros |
| 5 | **Fusion SOAR** | Playbooks, automações, gatilhos, Real Time Response (RTR) e ações corretivas |
| 6 | **Identity Protection and MFA** | Proteção contra ataques de identidade (AD/Entra ID), detecções e MFA adaptativo |
| 7 | **Falcon Cloud Security** | CSPM, CWPP, segurança de contêineres e conformidade em AWS, Azure e GCP |
| 8 | **Falcon Endpoint Security** | Políticas de prevenção (AV/EDR), quarentena, exclusões e firewalls de host |
| 9 | **Falcon Exposure Management** | Gestão de vulnerabilidades (Spotlight), inventário de superfície e postura |
| 10 | **Charlotte AI** | IA generativa de segurança, comandos de linguagem natural e fluxos assistidos |
| 11 | **Falcon Foundry** | Desenvolvimento de aplicações customizadas e extensões na nuvem Falcon |
| 12 | **Falcon Adversary Intelligence** | Relatórios de inteligência de ameaças, atores estatais e criminosos |
| 13 | **Falcon Privileged Access** | Gestão de acesso Just-in-Time (JIT) e privilégios mínimos de administrador |
| 14 | **Falcon Data Protection** | Prevenção contra perda de dados (DLP), fluxo de dados sensíveis em endpoints |
| 15 | **Falcon Complete Next-Gen MDR** | Serviços gerenciados, escopos de delegação e runbooks de resposta |
| 16 | **Falcon Sandbox** | Análise dinâmica e estática de malwares e payloads suspeitos |
| 17 | **Falcon Discover** | Descoberta de ativos não gerenciados, contas de serviço e aplicações na rede |
| 18 | **Falcon Insight XDR** | Detecção e resposta estendida com telemetria cruzada de rede e nuvem |
| 19 | **Falcon Device Control** | Políticas de bloqueio e liberação de periféricos e dispositivos de armazenamento USB |
| 20 | **Falcon Firewall Management** | Gerenciamento centralizado de regras de firewall de sistema operacional |
| 21 | **Falcon FileVantage** | Monitoramento de integridade de arquivos críticos e registros do sistema (FIM) |
| 22 | **Falcon Forensics** | Coleta de evidências forenses e triagem aprofundada pós-incidente |
| 23 | **Falcon Overwatch** | Threat hunting contínuo conduzido por especialistas humanos da CrowdStrike |
| 24 | **Falcon Scripts and Real Time Response**| Comandos RTR em tempo real, scripts PowerShell/Bash e remediação remota |
| 25 | **Falcon Recon and Recon+** | Monitoramento de inteligência em dark web, credenciais vazadas e marcas |
| 26 | **CrowdStrike Falcon APIs** | Documentação técnica de APIs REST, Swagger, OAuth2 e webhooks |
| 27 | **Falcon Platform Architecture** | Infraestrutura global, CID, RFC, gateways, limites de retenção e quotas |
| 28 | **Host and User Administration** | Gestão de usuários, RBAC, SCIM, grupos de hosts e chaves de instalação |
| 29 | **CrowdStrike Integrations and Connectors** | Conectores com AWS, Azure, GCP, Splunk, ServiceNow, Jira e SIEMs |
| 30 | **Falcon Security Operations and Triage** | Gestão de incidentes, ciclo de vida de alertas e investigações no console |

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
