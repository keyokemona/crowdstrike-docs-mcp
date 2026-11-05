# Projeto: Servidor MCP & Ecossistema Multi-Agente para CrowdStrike Falcon Documentation

Este documento contém a especificação completa, decisões arquiteturais, descobertas técnicas, pré-requisitos e o plano de execução passo a passo para construir o **Servidor MCP do CrowdStrike Falcon Docs** integrado ao **Antigravity (AGY)**.

> **Contexto de Migração de Ambiente:**
> O projeto foi desenhado e validado inicialmente em outra máquina, porém a execução da Fase 1 (abertura do navegador via `chrome-devtools-mcp`) foi bloqueada pelo software corporativo **Browser Security Plus**. Este guia contém todo o contexto necessário para que o agente Antigravity assuma e conclua o projeto em uma máquina sem restrições.

---

## 1. Visão Geral e Objetivo do Projeto

### 1.1. Problema
Diferente do **Microsoft Learn** (`https://learn.microsoft.com/api/mcp`) e do **Cortex XDR** (`https://cortex-docs.paloaltonetworks.com/~gitbook/mcp`), a **CrowdStrike** não disponibiliza um servidor MCP oficial nem uma API pública aberta para consulta de sua documentação. Além disso, o portal de documentação (`https://docs.crowdstrike.com`) é privado e exige autenticação via **SSO** vinculada a uma instância em nuvem do CrowdStrike Falcon.

### 1.2. Objetivo
1. **Construir um Servidor MCP local (`crowdstrike-docs-mcp`)** capaz de:
   - Abrir uma janela do Google Chrome de forma interativa quando não houver sessão ativa, permitindo ao usuário realizar o login via SSO na sua respectiva instância em nuvem (`us-1`, `us-2`, `us-3`, `eu-1`, `us-gov-1`, `us-gov-2`, `sa-1`).
   - Capturar e persistir localmente os tokens/cookies de sessão gerados após o login bem-sucedido.
   - Consultar dinamicamente a documentação do CrowdStrike Falcon via linha de comando / chamadas HTTP diretas usando a sessão autenticada, expondo tools padronizadas (`search_documentation`, `get_page`, `list_topics`, `auth_status`).
2. **Construir uma Arquitetura Multi-Agente Especializada** no Antigravity:
   - Cobrir todos os **30 tópicos oficiais** da documentação da CrowdStrike Falcon.
   - Permitir que agentes especializados em cada tópico consultem o servidor MCP com foco em seu domínio e **correlacionem informações entre si** para responder perguntas complexas que atravessem múltiplos módulos da plataforma Falcon.

---

## 2. Descobertas Técnicas e Decisões de Arquitetura

### 2.1. Autenticação SSO Agnóstica de Instância (`docs.crowdstrike.com`)
- O portal `https://docs.crowdstrike.com` é **centralizado**. Ao clicar em **Sign In**, a própria página exibe os botões para todas as nuvens:
  - `us-1`, `us-2`, `us-3`, `eu-1`, `us-gov-1`, `us-gov-2`, `sa-1`
- **Decisão:** O servidor MCP **não precisa fixar (hardcode)** a instância de nuvem em arquivos de configuração. O fluxo interativo simplesmente abre `https://docs.crowdstrike.com`, o usuário escolhe sua instância na tela, conclui o login/MFA no IdP e retorna autenticado para `docs.crowdstrike.com`. Os cookies e tokens gerados nesse domínio passam a autorizar as chamadas subsequentes.

### 2.2. Motor da Documentação: Plataforma Fluid Topics
- A documentação em `docs.crowdstrike.com` é servida sobre a plataforma **Fluid Topics**.
- O front-end do portal consome APIs REST internas do Fluid Topics (tipicamente sob `/api/khub/...` ou `/api/search`), tais como:
  - Busca de tópicos/artigos (retornando JSON com títulos, snippets, `mapId`, `contentId`, breadcrumbs e metadados).
  - Leitura de conteúdo de um tópico específico (ex.: `GET /api/khub/maps/{mapId}/topics/{contentId}/content` ou equivalente), retornando o HTML/conteúdo limpo do artigo.
  - Listagem de mapas e árvore de navegação (TOC) por módulo.
- **Ação na Fase 1:** Utilizar o servidor `chrome-devtools-mcp` para inspecionar as requisições `fetch`/`xhr` reais disparadas pelo portal `docs.crowdstrike.com` após o login, confirmando os endpoints exatos, parâmetros de query, payload de busca e headers exigidos (ex.: `Cookie`, `Ft-Calling-App`, tokens CSRF/Bearer).

### 2.3. Catálogo Oficial de Tópicos da Documentação (30 Tópicos)
De acordo com o portal oficial **CrowdStrike Documentation ("Browse all documentation")**, os 30 tópicos que devem ser mapeados e atendidos pelos agentes especialistas são:

| # | Coluna 1 | Coluna 2 | Coluna 3 |
| :- | :--- | :--- | :--- |
| 1 | **AI Detection and Response** | **Event Investigation** | **Identity Protection and MFA** |
| 2 | **Audit Logs** | **Exposure Management** | **IT Automation** |
| 3 | **Browser Security** | **Falcon Guardian** | **Managed Detection and Response** |
| 4 | **Charlotte AI** | **Falcon Main View** | **New Falcon console experience** |
| 5 | **Cloud Security** | **Falcon Management** | **Next-Gen SIEM** |
| 6 | **Counter Adversary Operations** | **Falcon Onum** | **Third-Party Integrations** |
| 7 | **CrowdStrike APIs** | **Falcon Shield** | **Sensor Deployment and Maintenance** |
| 8 | **CrowdStrike Store** | **File Integrity Monitoring** | **Sensor Events Search** |
| 9 | **Data Security** | **Foundry** | **Tools and Reference** |
| 10 | **Endpoint Security** | **Fusion SOAR** | **XIoT Security** |

---

## 3. Arquitetura da Solução

```mermaid
flowchart TD
    User["Usuário (Antigravity CLI)"] --> Orchestrator["Orquestrador / Coordenador CrowdStrike"]
    
    subgraph MultiAgent["Camada de Agentes Especialistas (30 Tópicos)"]
        Orchestrator --> AgentEDR["Especialistas Endpoint, Sensor & XIoT"]
        Orchestrator --> AgentSIEM["Especialistas Next-Gen SIEM, Onum & Events"]
        Orchestrator --> AgentCloud["Especialistas Cloud, Identity, Data & Exposure"]
        Orchestrator --> AgentAI["Especialistas Charlotte AI, SOAR, Foundry & APIs"]
        Orchestrator --> AgentSecOps["Especialistas MDR, Counter Adversary & Audit"]
    end

    AgentEDR --> MCPServer["Servidor MCP: crowdstrike-docs-mcp"]
    AgentSIEM --> MCPServer
    AgentCloud --> MCPServer
    AgentAI --> MCPServer
    AgentSecOps --> MCPServer

    subgraph MCPInternal["Funcionamento Interno do MCP Server"]
        MCPServer --> CheckSession{"Sessão / Token Válido?"}
        CheckSession -- "Sim" --> DirectAPI["Cliente HTTP (Fetch Direto às APIs Fluid Topics)"]
        CheckSession -- "Não / Expirado (401/403)" --> BrowserAuth["Abre Chrome Interativo (Perfil Persistente)"]
        BrowserAuth --> UserSSO["Usuário faz Login SSO na Nuvem Escolhida"]
        UserSSO --> SaveSession["Extrai e Salva Cookies/Headers Locais"]
        SaveSession --> DirectAPI
    end

    DirectAPI --> CS Portal["docs.crowdstrike.com (Fluid Topics API)"]
```

### 3.1. Tools do Servidor MCP (`crowdstrike-docs-mcp`)
O servidor MCP deve expor as seguintes ferramentas (inspiradas nos servidores `cortex-xdr-docs` e `ms-learn`):

1. `crowdstrike_auth_status`
   - Verifica se há cookies/tokens salvos localmente e realiza uma chamada leve de teste a `docs.crowdstrike.com` para validar se a sessão está ativa ou expirada.
2. `crowdstrike_login`
   - Abre uma janela visível (`headless: false`) do Google Chrome com um diretório de perfil persistente (`userDataDir`), navega até `https://docs.crowdstrike.com`, aguarda o usuário concluir o SSO na sua instância e, ao detectar a sessão autenticada, extrai e salva todos os cookies e headers necessários.
3. `search_documentation`
   - **Parâmetros:** `query` (string), `topic_filter` (opcional - um dos 30 tópicos), `page_size` (opcional, padrão 10), `page` (opcional).
   - **Retorno:** Lista estruturada de resultados contendo `title`, `mapId`, `contentId`, `url`, `breadcrumb`, `topicCategory`, `snippet` (trecho relevante).
4. `get_page`
   - **Parâmetros:** `map_id` + `content_id` (ou `url` direta do artigo em `docs.crowdstrike.com`).
   - **Retorno:** Conteúdo completo do artigo convertido de HTML para **Markdown limpo** (preservando tabelas, blocos de código, alertas e links internos), além dos metadados do documento.
5. `list_documentation_topics`
   - **Parâmetros:** `topic_name` (opcional).
   - **Retorno:** Lista os 30 tópicos oficiais da documentação (com seus respectivos identificadores/filtros no portal) ou a árvore de documentos (TOC) de um tópico específico.

### 3.2. Camada Multi-Agente (Especialistas por Tópico e Correlação)
Para permitir especialização profunda nos 30 tópicos sem estourar a janela de contexto, a implementação no Antigravity deve combinar:
1. **Subagentes Especialistas invocáveis sob demanda (`define_subagent` / `invoke_subagent`)** e/ou **Skills/Rules dedicadas (`.agents/skills/crowdstrike-docs-experts/`)**:
   - Cada um dos 30 tópicos possui um perfil de especialista mapeado (com escopo de busca, vocabulário técnico do módulo e filtros de categoria próprios).
   - Quando uma pergunta envolve mais de um tópico (ex.: *"Como coletar eventos específicos do sensor via Falcon Onum para o Next-Gen SIEM e automatizar a resposta via Fusion SOAR?"*), o agente coordenador dispara subagentes paralelos para cada tópico envolvido (`Sensor Events Search`, `Falcon Onum`, `Next-Gen SIEM`, `Fusion SOAR`) e consolida/correlaciona as respostas com citações exatas da documentação oficial.

---

## 4. Pré-requisitos na Nova Máquina

Antes de iniciar a execução com o Antigravity na outra máquina, certifique-se de ter:

1. **Node.js (v18 ou superior)** e `npm`/`npx` instalados (`node -v`).
2. **Google Chrome** instalado e sem bloqueio de automação/debugging (sem Browser Security Plus bloqueando argumentos de inicialização do Chrome).
3. **Configuração do `mcp_config.json`** no Antigravity (`~/.gemini/config/mcp_config.json`) contendo o `chrome-devtools-mcp`:
   ```json
   {
     "mcpServers": {
       "chrome-devtools-mcp": {
         "command": "npx",
         "args": [
           "-y",
           "chrome-devtools-mcp@latest",
           "--no-usage-statistics"
         ],
         "disabled": false
       }
     }
   }
   ```
4. **Acesso a uma conta CrowdStrike Falcon** com permissão de acesso à documentação via SSO.

---

## 5. Plano de Execução Passo a Passo (Roteiro para o Antigravity)

### Fase 1: Descoberta e Mapeamento de APIs (Interativo via `chrome-devtools-mcp`)
1. O Antigravity deve usar a tool `new_page` / `navigate_page` do `chrome-devtools-mcp` para abrir `https://docs.crowdstrike.com`.
2. Solicitar ao usuário que clique em **Sign In**, selecione a sua instância em nuvem (`us-1`, `us-2`, `sa-1`, etc.) e finalize o login SSO na janela do Chrome aberta.
3. Assim que o usuário confirmar que o login foi concluído:
   - Usar `take_snapshot` ou `evaluate_script` para verificar a página inicial autenticada e mapear os links/IDs dos **30 tópicos** listados na seção *"Browse all documentation"*.
   - Realizar uma busca de teste na barra de pesquisa do portal e usar `list_network_requests` e `get_network_request` para inspecionar:
     - O endpoint exato de busca (URL, método `GET`/`POST`, query params ou JSON body).
     - Os headers obrigatórios (`Cookie`, `Authorization`, `Ft-Calling-App`, `X-Requested-With`, etc.).
     - O formato do JSON de resposta da busca.
   - Abrir um artigo da documentação e inspecionar via `list_network_requests` / `get_network_request`:
     - O endpoint que retorna o corpo/conteúdo do artigo (`mapId`, `contentId`, rota de `/content` ou similar).
     - O endpoint que retorna a árvore de navegação (TOC) do documento.
4. Documentar todos os endpoints, headers e estruturas de resposta descobertos.

### Fase 2: Construção do Servidor MCP (`crowdstrike-docs-mcp`)
1. Inicializar um projeto Node.js/TypeScript (usando `@modelcontextprotocol/sdk`, `playwright` ou `puppeteer-core` para login interativo e `turndown` / `cheerio` para conversão limpa de HTML em Markdown).
2. Implementar o **Gerenciador de Sessão (`SessionManager`)**:
   - Armazenamento seguro de sessão/cookies em disco (ex.: `~/.crowdstrike-docs-mcp/session.json` e perfil de navegador em `~/.crowdstrike-docs-mcp/chrome-profile`).
   - Detecção automática de sessão expirada: se uma chamada à API retornar `401`/`403` ou redirecionar para login, iniciar automaticamente (ou instruir via resposta) o fluxo interativo do Chrome para renovação do SSO.
3. Implementar o **Cliente da API CrowdStrike Docs (`CrowdStrikeDocsClient`)** usando os endpoints reais mapeados na Fase 1.
4. Implementar e expor as tools MCP:
   - `crowdstrike_login`
   - `crowdstrike_auth_status`
   - `search_documentation`
   - `get_page`
   - `list_documentation_topics`

### Fase 3: Registro e Integração do MCP no Antigravity
1. Compilar o projeto do servidor MCP e registrá-lo no arquivo `~/.gemini/config/mcp_config.json` sob a chave `"crowdstrike-docs"`.
2. Testar a execução direta das tools para garantir que a busca e a leitura de páginas funcionem perfeitamente via CLI sem necessidade de abrir o navegador a cada requisição.

### Fase 4: Criação do Ecossistema de Agentes Especialistas (30 Tópicos)
1. Criar a estrutura de customização do Antigravity (`.agents/skills/crowdstrike-falcon-docs/SKILL.md` e `.agents/rules/crowdstrike-experts.md`, além de referências por tópico).
2. Configurar o mapeamento dos **30 tópicos oficiais** para que o Antigravity possa:
   - Instanciar subagentes especialistas por tópico (`define_subagent` / `invoke_subagent`) quando necessário.
   - Executar buscas escopadas para cada tópico usando o `crowdstrike-docs-mcp`.
   - Realizar a **correlação cruzada** entre múltiplos tópicos (ex.: cruzando informações de *Sensor Deployment*, *Endpoint Security*, *Next-Gen SIEM* e *CrowdStrike APIs*).

### Fase 5: Testes e Validação Final
1. Testar o comando de verificação de sessão (`crowdstrike_auth_status`).
2. Testar uma busca dinâmica em um tópico específico (ex.: `Next-Gen SIEM` ou `Sensor Deployment and Maintenance`).
3. Testar a recuperação completa de uma página (`get_page`) validando a formatação Markdown.
4. Testar uma pergunta multi-tópico exigindo que dois ou mais agentes especialistas consultem o MCP e correlacionem suas respostas.

---

## 6. Critérios de Aceite (Definition of Done - DoD)

Para o projeto ser considerado **100% concluído e alcançado**, todos os itens abaixo devem estar cumpridos:

- [x] **Critério 1 (Autenticação SSO Interativa e Persistente):** O servidor abre o navegador apenas quando necessário para o login SSO em `docs.crowdstrike.com` (qualquer instância em nuvem) e reaproveita o token/cookies de sessão nas chamadas seguintes sem reabrir o navegador.
- [x] **Critério 2 (Consultas Dinâmicas via CLI/API):** As tools `search_documentation`, `get_page` e `list_documentation_topics` retornam dados reais, atualizados e formatados em Markdown limpo diretamente do `docs.crowdstrike.com`, com a mesma fluidez dos MCPs do MS Learn e Cortex XDR.
- [x] **Critério 3 (Mapeamento dos 30 Tópicos):** Todos os 30 tópicos da CrowdStrike Documentation estão mapeados no servidor MCP e acessíveis como filtros/contextos de especialização.
- [x] **Critério 4 (Agentes Especialistas e Correlação):** O Antigravity possui a skill/regra configurada para acionar agentes especialistas por tópico e correlacionar informações entre diferentes módulos do CrowdStrike Falcon durante o uso das tools do servidor MCP.
- [x] **Critério 5 (Configuração Pronta para Uso):** O servidor está devidamente registrado no `mcp_config.json` e documentado com instruções de uso e manutenção.

---

## 7. Como Iniciar na Outra Máquina (Prompt Inicial)

Ao abrir o Antigravity na outra máquina dentro do diretório contendo este arquivo, basta enviar a seguinte mensagem:

> *"Leia o arquivo `PROJETO_MCP_CROWDSTRIKE_DOCS.md` na raiz do workspace. Ele contém todo o levantamento, arquitetura e plano de execução do nosso projeto do servidor MCP da documentação do CrowdStrike Falcon. Vamos iniciar imediatamente a **Fase 1 (Descoberta e Mapeamento de APIs)** abrindo o `https://docs.crowdstrike.com` via `chrome-devtools-mcp` para eu fazer o login SSO."*
