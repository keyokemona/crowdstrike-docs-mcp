# Catálogo dos 30 Especialistas por Tópico — CrowdStrike Falcon Documentation

Este documento detalha o perfil técnico, filtros exatos (`topic_filter`), identificadores Fluid Topics (`mapId` e `tocId`) e diretrizes de correlação para cada um dos **30 tópicos oficiais** do portal `https://docs.crowdstrike.com`.

---

## Domínio 1: EDR, Sensor & XIoT

| # | Tópico (`topic_filter`) | `mapId` | `tocId` | URL Oficial | Escopo do Especialista |
| :- | :--- | :--- | :--- | :--- | :--- |
| 10 | **Endpoint Security** | `uiLMUJurLhUHopUybEWnNg` | `lKaGKl42_1oNDjVBO5I2Ow` | `https://docs.crowdstrike.com/r/en-US/a5kj6wfu/b67b4178` | Prevention Policies (NGAV), Response Policies, Real Time Response (RTR), Device Control (USB), Host Firewall, IOA/ML/Sensor Visibility Exclusions, Quarantine. |
| 27 | **Sensor Deployment and Maintenance** | `Gv~_NgQZ~gQ3NYN4EdJfQw` | `BG6qtMgIeJDxlfjZtjCP9g` | `https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c` | Instalação e requisitos do Falcon Sensor (Windows, Linux, macOS, Kubernetes/Falcon Operator, Containers, Mobile, ChromeOS), Sensor Update Policies, Content Update Policies, RFM, Cloud IPs/FQDNs. |
| 18 | **File Integrity Monitoring** | `sSS6TXjL26g2_vMIitFMVg` | `i_vowtx5it3jAlbSlkCtwg` | `https://docs.crowdstrike.com/r/en-US/k3gns6cx/ba80a4e2` | Falcon FileVantage: regras de monitoramento de arquivos, diretórios e chaves de registro, grupos de regras, exclusões e alertas de integridade. |
| 22 | **IT Automation** | `GgvABLuHlD3aeIeMQUj6qw` | `0fHlMfV1tkDU4lSkatJTdg` | `https://docs.crowdstrike.com/r/en-US/j72k1vl3/sd613f64` | Falcon for IT: consultas osquery/live queries na frota, execução remota de scripts, verificação de conformidade e remediação em massa. |
| 29 | **Tools and Reference** | `XTrNgQ69BOlvfhqJQXww5Q` | `s~bMgUJMeHeu_WgbdYiaSw` | `https://docs.crowdstrike.com/r/en-US/pclqa2q2/e16cb570` | Utilitários de diagnóstico e suporte (CsDiag, Windows Sensor Uninstall Tool), tabelas de referência e resolução de problemas. |
| 30 | **XIoT Security** | `qC16AlYzMtMnROA5Sdluyw` | `DimQzQaqtcf_qhIQ73d6Wg` | `https://docs.crowdstrike.com/r/en-US/ubui07e5/b5b2a3e4` | Segurança para ativos ICS/OT/IoT, sensores LTV (Long-Term Visibility) e descoberta/proteção de redes industriais. |

---

## Domínio 2: Next-Gen SIEM, Onum & Events

| # | Tópico (`topic_filter`) | `mapId` | `tocId` | URL Oficial | Escopo do Especialista |
| :- | :--- | :--- | :--- | :--- | :--- |
| 25 | **Next-Gen SIEM** | `VNv0ltPNYPCFvCnJED6b7g` | `ZN47U8m0HwV6gXVCeC~IDA` | `https://docs.crowdstrike.com/r/en-US/h5t5b4uo/f090d800` | Ingestão de dados 1st/3rd-party, Data Connectors, Parsers, CrowdStrike Query Language (CQL), Correlation Rules, Lookup Files, Dashboards e Case Management. |
| 16 | **Falcon Onum** | `6nJLqxJaUFkyV74x52lRnw` | `l_WbUMPX6lzE4IQcHOymOQ` | `https://docs.crowdstrike.com/r/en-US/xde18b1a/f4ac0a54` | Pipelines de telemetria em tempo real, Listeners (Syslog, HTTP, Kafka), Actions (filtragem, enriquecimento, transformação) e Data Sinks para o Next-Gen SIEM. |
| 11 | **Event Investigation** | `Zl9TYGuHuubLOOdDUlZHGw` | `uyUA2G1gBh_zow719y5iig` | `https://docs.crowdstrike.com/r/en-US/g6p281ck/feb7faf0` | Investigação de detecções de endpoint/XDR, Incident Workbench, Process Explorer, Threat Graph, Advanced Event Search e referência de eventos non-sensor. |
| 28 | **Sensor Events Search** | `Jeze7JUn62lmxPrAKGhmOQ` | `FjwPocpCTWCoQ5RdJgc8Qw` | `https://docs.crowdstrike.com/p/sensorevents` | Dicionário completo de eventos do sensor (`event_simpleName`, ex.: `ProcessRollup2`, `DnsRequest`, `NetworkConnectIP4`) e campos por SO (`Sensor Events\|Windows`, `Sensor Events\|Linux`, `Sensor Events\|Mac`, `Sensor Events\|Kubernetes`, etc.). |
| 26 | **Third-Party Integrations** | `KawajsUgcAyPYxW~C8lFRA` | `E6RRqLrf2G6sEl2JdJKs8w` | `https://docs.crowdstrike.com/r/en-US/pgeetitb/qgcj3e1p` | Conectores e integrações com ferramentas de terceiros (SIEMs externos, ITSM/ServiceNow, provedores de identidade, EDR/NDR/Firewall). |

---

## Domínio 3: Cloud, Identity, Data & Exposure

| # | Tópico (`topic_filter`) | `mapId` | `tocId` | URL Oficial | Escopo do Especialista |
| :- | :--- | :--- | :--- | :--- | :--- |
| 5 | **Cloud Security** | `LdAnjkN_aOofMZcdGAssGA` | `YEIr8rSl7zBLTZjVYwk3lg` | `https://docs.crowdstrike.com/r/en-US/qg0ygdwl/f344b152` | Falcon Cloud Security (CNAPP): onboarding de contas AWS/Azure/GCP/OCI, CSPM (IOM/IOA), CWP (containers/Kubernetes), CIEM, ASPM e Image Assessment. |
| 21 | **Identity Protection and MFA** | `ENRGflenPi1ijHBcHdmAmw` | `VbLMWdxUJKci1Av8gVz~sg` | `https://docs.crowdstrike.com/r/en-US/fd1lr0bn/e3f236ca` | Falcon Identity Protection: sensores em Domain Controllers (AD), conectores Entra ID/Okta/Ping, políticas de acesso condicional, detecção de ataques de identidade (Kerberoasting, DCSync, Pass-the-Hash) e MFA. |
| 9 | **Data Security** | `07dVgvEPE73ubM9NsKZk0w` | `GiqhYhNcuCnyBYoD1ghWeQ` | `https://docs.crowdstrike.com/r/en-US/lakxx6t3/t40e47c7` | Falcon Data Protection: classificação de dados sensíveis, políticas de prevenção de exfiltração via navegador, USB, impressão e aplicações SaaS/GenAI. |
| 12 | **Exposure Management** | `8VYg~mtFVilSjNIFgP3W4A` | `jc5GhzZyYdcu~w_aogoj4Q` | `https://docs.crowdstrike.com/r/en-US/i4u1hqxn/e283f9ff` | Falcon Spotlight (vulnerabilidades/ExPRT.AI), Falcon Discover (inventário de ativos, aplicações e contas), Falcon Surface (EASM) e Attack Path Analysis. |
| 17 | **Falcon Shield** | `XYrv5OqVaD4mAPhipq4Tfg` | `weKkq0DcF4boamAipLSdyA` | `https://docs.crowdstrike.com/r/en-US/nqs0pemj/s8c80182` | SSPM (SaaS Security Posture Management): postura de segurança em plataformas SaaS (M365, Salesforce, Google Workspace, GitHub, Okta, etc.), controle de apps OAuth e riscos de identidade SaaS. |
| 3 | **Browser Security** | `ZBWU~7yGbnwGzVD9gq~r~Q` | `I0_ETsc8AAjJjH630jp_gw` | `https://docs.crowdstrike.com/r/en-US/qb136657/b8220fc1` | Visibilidade e proteção de navegadores corporativos, extensões, phishing e sessões web. |

---

## Domínio 4: AI, SOAR, Foundry & Platform

| # | Tópico (`topic_filter`) | `mapId` | `tocId` | URL Oficial | Escopo do Especialista |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | **AI Detection and Response** | `Xx8JnPGx20_cGYDvrzXwrg` | `84F49HBTuMoHHrPBsflAow` | `https://docs.crowdstrike.com/r/en-US/o2z8jo6g/tc51dwv6` | Proteção de aplicações de IA e LLMs contra prompt injection, vazamento de dados sensíveis em prompts e uso não autorizado de modelos de IA. |
| 4 | **Charlotte AI** | `6wQ9tDRW2o~fMguKO31JeA` | `5UCBaIb_pihUrIm_OX_cIQ` | `https://docs.crowdstrike.com/r/en-US/eg6zojeq/re8b1758` | Assistente de IA generativa do Falcon: geração de queries CQL, resumo de detecções/incidentes, Agentic SOC, Agentic Investigations e controle de acesso. |
| 13 | **Falcon Guardian** | `ksEZY5jfD29eoK2NK_d0RA` | `u2mPL~JIUOfhHQoNKWSQ1A` | `https://docs.crowdstrike.com/r/en-US/r1cmrovt/dt55byd3` | Monitoramento de agentes de IA operando no ambiente, rastreamento de comportamento de agentes, skills implantadas e acesso a ferramentas. |
| 20 | **Fusion SOAR** | `CqUyrMZvmUWcIjjMvnQW_Q` | `yheyut9~LQmDo~p2B3_J8A` | `https://docs.crowdstrike.com/r/en-US/edd8jdz1/adcf5da1` | Orquestração e automação de resposta: triggers (detecções, alertas SIEM, agendamentos), condições, loops, ações nativas (isolar host, RTR, identidade) e integrações. |
| 19 | **Foundry** | `h6TxNwrr0HjC4XiOcveGMw` | `a73pc9WNx7vr5edwJbLsBw` | `https://docs.crowdstrike.com/r/en-US/er9g8gmh/c3d64B8e` | Desenvolvimento de aplicações customizadas sobre a plataforma Falcon: Foundry CLI, Functions (Python/Go/Node), Collections, UI Extensions e Workflow Integrations. |
| 7 | **CrowdStrike APIs** | `_WqCywwxJjjdQEp_qv6cKA` | `dj0N73P4MjMomBfN1FsRvg` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a3a706a8` | Clientes OAuth2, escopos de API, Rate Limiting, Event Streams API, endpoints REST por serviço e SDKs oficiais (FalconPy, PSFalcon, GoFalcon). |
| 8 | **CrowdStrike Store** | `otWPFLjRfAPMcO9dgJ4NKw` | `wpaqoEj_2~zBWyhnd0lrLw` | `https://docs.crowdstrike.com/r/en-US/wlmfpr5u/bd97f40e` | Catálogo de aplicações parceiras e extensões nativas na CrowdStrike Store. |

---

## Domínio 5: SecOps, Threat Intel & Governance

| # | Tópico (`topic_filter`) | `mapId` | `tocId` | URL Oficial | Escopo do Especialista |
| :- | :--- | :--- | :--- | :--- | :--- |
| 23 | **Managed Detection and Response** | `1vREeBWZ6FFH7kjuqG7f~w` | `iYgPKNSG~JRqn7YhQGKNKg` | `https://docs.crowdstrike.com/r/en-US/jz3ma9zh/a44faaf2` | Falcon Complete (MDR) e Falcon OverWatch: onboarding, SLAs, escopo de remediação cirúrgica, comunicação com a equipe MDR e Threat Hunting gerenciado. |
| 6 | **Counter Adversary Operations** | `gceFO7kQP6jG1bNzXYVJEQ` | `ERlow6tsF3MAReL1i6c95Q` | `https://docs.crowdstrike.com/r/en-US/qrehqxd0/a70ee714` | Inteligência de ameaças (Threat Intel), perfis de adversários (eCrime, Nation-State), indicadores (IOCs), relatórios executivos/técnicos, Sandbox e monitoramento de superfície digital. |
| 15 | **Falcon Management** | `bx1MEGOQUB4W_qt3OkKa_g` | `PM2WvQafwPpMi7B3q~TQ3A` | `https://docs.crowdstrike.com/r/en-US/g6auvcg3/c69bb5ae` | Administração do console: gerenciamento de usuários, RBAC Roles, configuração de SSO SAML2, Host Groups, Falcon Flight Control (multi-CID/MSSP) e notificações. |
| 2 | **Audit Logs** | `GGocVIYqrx8PLG1RrWTwag` | `9oXTLg75lvApNgU2BMMDpg` | `https://docs.crowdstrike.com/r/en-US/dpxel4ag/rc5d49f4` | Logs de auditoria de ações administrativas, sessões RTR, modificações de políticas, autenticações de usuários e chaves de API. |
| 14 | **Falcon Main View** | `URfMR0ogyp4jKrpvwE84Mw` | `bbHhs4APlN5EiVnHarEAYg` | `https://docs.crowdstrike.com/r/en-US/und76dxq/b7568919` | Painéis executivos principais, CrowdScore, indicadores de postura e visão consolidada do ambiente. |
| 24 | **New Falcon console experience** | `SnlzrmsXHeAL6Ds9mqTjIg` | `mmehk30M~QtgXY1IOlcUXg` | `https://docs.crowdstrike.com/p/kestrel` | Nova experiência de console (Kestrel): navegação unificada, Workspaces, novos fluxos de investigação e notas de lançamento da nova interface. |
