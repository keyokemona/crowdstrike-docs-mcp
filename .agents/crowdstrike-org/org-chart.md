# Organograma Empresarial Multi-Agente — CrowdStrike Falcon (`crowdstrike-docs-mcp`)

Este organograma define a arquitetura corporativa de **58 agentes especializados** que operam sobre o servidor MCP `crowdstrike-docs` para cobrir de forma auditável e livre de alucinações todas as **31 categorias da documentação oficial** (`docs.crowdstrike.com`), as **18 divisões de API (`CrowdStrike APIs`)**, o catálogo dinâmico **Swagger/OpenAPI** e o **Support Portal**.

---

## 1. Estrutura Hierárquica (58 Agentes em 4 Camadas)

```mermaid
flowchart TD
    User["Usuário / Arquiteto SecOps"] --> Coord["Tier 0: CrowdStrike Coordinator<br/>(crowdstrike-coordinator)"]

    subgraph Tier1 ["Tier 1: Governança Obrigatória (Gates de Entrada e Saída)"]
        Auth["Auth & Freshness Guardian<br/>(crowdstrike-auth-freshness-guardian)<br/>Gate de Entrada: SSO + Zero Cache"]
        Auditor["Output Auditor<br/>(crowdstrike-output-auditor)<br/>Gate de Saída: verify_output_grounding"]
    end

    Coord -->|"1. Pré-voo Obrigatório"| Auth
    Coord -->|"2. Roteamento Cross-Stack"| Leads
    Leads -->|"4. Pacotes de Evidência"| Coord
    Coord -->|"5. Auditoria Anti-Alucinação"| Auditor
    Auditor -->|"PASS (Score 100)"| User

    subgraph Leads ["Tier 2: 6 Líderes de Domínio (Domain Leads)"]
        L1["Lead: EDR, Sensor & XIoT<br/>(lead-edr-sensor-xiot)<br/>6 Especialistas"]
        L2["Lead: SIEM, Onum & Events<br/>(lead-siem-onum-events)<br/>6 Especialistas"]
        L3["Lead: Cloud, Identity, Data & Exposure<br/>(lead-cloud-identity-data-exposure)<br/>6 Especialistas"]
        L4["Lead: AI, SOAR, Foundry & Platform<br/>(lead-ai-soar-foundry-platform)<br/>7 Especialistas"]
        L5["Lead: SecOps, Threat Intel & Governance<br/>(lead-secops-intel-governance)<br/>6 Especialistas"]
        L6["Lead: API & Swagger Architect<br/>(lead-api-swagger-architect)<br/>18 Especialistas API"]
    end

    subgraph Tier3Docs ["Tier 3: 31 Especialistas de Documentação"]
        S1["Endpoint Security, Sensor Deployment,<br/>FIM, IT Automation, Tools, XIoT"]
        S2["Next-Gen SIEM, CQL, Falcon Onum,<br/>Event Investigation, Sensor Events, 3rd-Party"]
        S3["Cloud Security, Identity & MFA, Data Security,<br/>Exposure Mgmt, Falcon Shield, Browser"]
        S4["Charlotte AI, AIDR, Falcon Guardian,<br/>Fusion SOAR, Foundry, APIs, Store"]
        S5["MDR, Counter Adversary, Falcon Mgmt,<br/>Audit Logs, Main View, New Console"]
    end

    subgraph Tier3APIs ["Tier 3: 18 Especialistas de APIs & Swagger"]
        S6["Falcon SDKs, Authorization, Cloud APIs, Charlotte APIs,<br/>CAO APIs, Data APIs, Endpoint APIs, Exposure APIs,<br/>Shield APIs, FIM APIs, Fusion APIs, Identity APIs,<br/>IT Automation APIs, MDR APIs, NGSIEM APIs,<br/>Platform Admin APIs, Sensor APIs, XIoT APIs"]
    end

    L1 --> S1
    L2 --> S2
    L3 --> S3
    L4 --> S4
    L5 --> S5
    L6 --> S6
```

---

## 2. Distribuição dos 58 Agentes

| Camada | Papel Corporativo | Qtd | Responsabilidade Principal |
| :--- | :--- | :---: | :--- |
| **Tier 0** | **Coordinator** (`crowdstrike-coordinator`) | 1 | Recebe a demanda, aciona o Auth Guardian, consulta `cross-stack-dependencies.json`, delega aos Domain Leads e consolida o runbook final. |
| **Tier 1** | **Auth & Freshness Guardian** (`crowdstrike-auth-freshness-guardian`) | 1 | Valida `crowdstrike_auth_status` (e `support_auth_status`), bloqueia consultas sem SSO ativo, renova via `crowdstrike_login` e audita `freshness.cacheBypassed === true`. |
| **Tier 1** | **Output Auditor** (`crowdstrike-output-auditor`) | 1 | Executa revisão final determinística com `verify_output_grounding`, validando URLs, endpoints Swagger, cloud realm, tópicos e termos técnicos para impedir alucinações. |
| **Tier 2** | **Domain Leads** (`lead-*`) | 6 | Coordenam seus especialistas subordinados, executam `sweep_category_solutions` quando necessário e garantem handoff entre módulos interdependentes. |
| **Tier 3** | **Doc Section Specialists** (`spec-doc-*`) | 31 | Um especialista dedicado para cada uma das 31 categorias oficiais do portal `docs.crowdstrike.com` (incluindo `CrowdStrike Query Language` e `Third-Party Integrations`). |
| **Tier 3** | **API Section Specialists** (`spec-api-*`) | 18 | Um especialista dedicado para cada uma das 18 seções oficiais de `CrowdStrike APIs`, operando sobre `search_api_endpoints`, `get_api_endpoint_spec` e `API Reference`. |
| **Total** | | **58** | **Cobertura integral 1:1 com a taxonomia viva de `docs.crowdstrike.com` + Swagger**. |

---

## 3. Matriz RACI do Ciclo de Execução

| Etapa | Coordinator | Auth Guardian | Domain Leads | Doc & API Specialists | Output Auditor |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **0. Gate de Autenticação e Freshness** | I | **R / A** | I | I | I |
| **1. Análise de Dependências Cross-Stack** | **R / A** | I | C | I | I |
| **2. Varredura Escopada por Categoria/API** | I | I | **A** | **R** | I |
| **3. Correlação Ponta a Ponta (Contracts)** | **R / A** | I | **R** | C | I |
| **4. Revisão Anti-Alucinação (`verify_output_grounding`)** | C | C | I | I | **R / A** |

*(R = Responsible, A = Accountable, C = Consulted, I = Informed)*

---

## 4. Protocolo de Escalonamento e Correlação

1. **Bloqueio de Sessão:** Se `crowdstrike_auth_status` retornar `authenticated: false`, o `Auth & Freshness Guardian` interrompe imediatamente a cadeia e instrui/dispara `crowdstrike_login`. Nenhuma resposta técnica pode ser gerada a partir de memória do modelo ou cache expirado.
2. **Expansão Cross-Stack Automática:** O `Coordinator` consulta `.agents/crowdstrike-org/cross-stack-dependencies.json` e convoca todos os especialistas dependentes (ex.: `Sensor Events Search` $\rightarrow$ `Falcon Onum` $\rightarrow$ `Next-Gen SIEM` $\rightarrow$ `CrowdStrike Query Language` $\rightarrow$ `Fusion SOAR` $\rightarrow$ `Endpoint Security` $\rightarrow$ `Endpoint Security APIs`).
3. **Contrato de Dados Entre Agentes:** Cada especialista devolve um **Evidence Packet** aderente a `.agents/crowdstrike-org/evidence-packet.schema.json`, contendo exatamente `urls`, `apiEndpoints`, `technicalClaims` e `correlationKeys`.
4. **Gate Obrigatório de Saída:** Antes de entregar a resposta final ao usuário, o `Output Auditor` invoca `verify_output_grounding` sobre todas as URLs, endpoints API, nomes de categorias e termos técnicos citados. Qualquer resultado `FAIL_HALLUCINATION_DETECTED` força correção ou remoção da afirmação não fundamentada.
