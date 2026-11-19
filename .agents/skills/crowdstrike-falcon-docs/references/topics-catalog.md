# Catálogo dos 31 Especialistas por Tópico — CrowdStrike Falcon Documentation

Este documento detalha o perfil técnico, filtros exatos (`topic_filter`), identificadores Fluid Topics (`mapId` e `tocId`), IDs de especialistas no organograma (`.agents/crowdstrike-org/agents-registry.json`) e coleções Swagger correlacionadas para todos os **31 tópicos oficiais** de `https://docs.crowdstrike.com`.

---

## Domínio 1: EDR, Sensor & XIoT (`lead-edr-sensor-xiot`)

| # | Tópico (`topic_filter`) | Especialista ID | `mapId` | URL Oficial | Escopo & Coleções API |
| :- | :--- | :--- | :--- | :--- | :--- |
| 10 | **Endpoint Security** | `spec-doc-endpoint-security` | `uiLMUJurLhUHopUybEWnNg` | `https://docs.crowdstrike.com/r/en-US/a5kj6wfu/b67b4178` | NGAV, EDR, Prevention/Response Policies, RTR, Device Control, Firewall, Exclusions. APIs: `alerts`, `incidents`, `prevention_policies`, `response_policies`, `real_time_response`, `custom_ioa`, `ioc`. |
| 27 | **Sensor Deployment and Maintenance** | `spec-doc-sensor-deployment-and-maintenance` | `Gv~_NgQZ~gQ3NYN4EdJfQw` | `https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c` | Instalação/requisitos do sensor (Windows, Linux, macOS, K8s/Falcon Operator, Containers, Mobile, ChromeOS), Sensor/Content Update Policies, RFM, IPs/FQDNs. APIs: `sensor_update_policies`, `sensor_download`, `installation_tokens`, `content_update_policies`, `hosts`. |
| 18 | **File Integrity Monitoring** | `spec-doc-file-integrity-monitoring` | `sSS6TXjL26g2_vMIitFMVg` | `https://docs.crowdstrike.com/r/en-US/k3gns6cx/ba80a4e2` | Falcon FileVantage: monitoramento de arquivos, diretórios e chaves de registro. API: `filevantage`. |
| 22 | **IT Automation** | `spec-doc-it-automation` | `GgvABLuHlD3aeIeMQUj6qw` | `https://docs.crowdstrike.com/r/en-US/j72k1vl3/sd613f64` | Falcon for IT: consultas live osquery, execução remota de scripts, deploys. APIs: `it_automation`, `deployments`. |
| 29 | **Tools and Reference** | `spec-doc-tools-and-reference` | `XTrNgQ69BOlvfhqJQXww5Q` | `https://docs.crowdstrike.com/r/en-US/pclqa2q2/e16cb570` | CsDiag, Uninstall Tool, certificados e referências técnicas. APIs: `downloads`, `maintenance_token`. |
| 30 | **XIoT Security** | `spec-doc-xiot-security` | `qC16AlYzMtMnROA5Sdluyw` | `https://docs.crowdstrike.com/r/en-US/ubui07e5/b5b2a3e4` | Segurança ICS/OT/IoT e sensores LTV. APIs: `discover`, `discover_iot`. |

---

## Domínio 2: Next-Gen SIEM, Onum & Events (`lead-siem-onum-events`)

| # | Tópico (`topic_filter`) | Especialista ID | `mapId` | URL Oficial | Escopo & Coleções API |
| :- | :--- | :--- | :--- | :--- | :--- |
| 25 | **Next-Gen SIEM** | `spec-doc-next-gen-siem` | `VNv0ltPNYPCFvCnJED6b7g` | `https://docs.crowdstrike.com/r/en-US/h5t5b4uo/f090d800` | Ingestão 1st/3rd-party, Data Connectors, Parsers, Correlation Rules (inclui `ngsiem_correlation_rule_templates`), Lookup Files, Cases. APIs: `ngsiem`, `correlation_rules`, `case_management`. |
| 31 | **CrowdStrike Query Language** | `spec-doc-crowdstrike-query-language` | `nynBu~f22sNyCwaX0CK2~w` | `https://docs.crowdstrike.com/r/en-US/759ddfcb7c65112168f4f728747067f1.map` | Referência completa de sintaxe CQL / LogScale (`ft:sourceId=crowdstrike_query_language`), funções, filtros, agregações e parsers. APIs: `ngsiem`, `foundry_logscale`. |
| 16 | **Falcon Onum** | `spec-doc-falcon-onum` | `6nJLqxJaUFkyV74x52lRnw` | `https://docs.crowdstrike.com/r/en-US/xde18b1a/f4ac0a54` | Pipelines de telemetria em tempo real, Listeners, Actions e Sinks para Next-Gen SIEM. APIs: `ngsiem`, `fdr`, `event_streams`. |
| 11 | **Event Investigation** | `spec-doc-event-investigation` | `Zl9TYGuHuubLOOdDUlZHGw` | `https://docs.crowdstrike.com/r/en-US/g6p281ck/feb7faf0` | Investigação de detecções, Incident Workbench, Threat Graph, Advanced Event Search. APIs: `alerts`, `incidents`, `threatgraph`, `ngsiem`. |
| 28 | **Sensor Events Search** | `spec-doc-sensor-events-search` | `Jeze7JUn62lmxPrAKGhmOQ` | `https://docs.crowdstrike.com/p/sensorevents` | Dicionário de eventos (`ft:sourceId=sensorevents`) nas **13 subcategorias**: `Windows`, `Linux`, `Mac`, `Kubernetes`, `Falcon Container`, `Forensics`, `Android`, `iOS`, `Chrome OS`, `Public Cloud`, `Vmcluster`, `esxi`, `Windows Legacy`. APIs: `fdr`, `event_streams`. |
| 26 | **Third-Party Integrations** | `spec-doc-third-party-integrations` | `KawajsUgcAyPYxW~C8lFRA` | `https://docs.crowdstrike.com/r/en-US/pgeetitb/qgcj3e1p` | Conectores de dados e integrações externas (filtrado por `ft:publicationId=KawajsUgcAyPYxW~C8lFRA`, 266 artigos). APIs: `api_integrations`, `federated_connections`, `ngsiem`. |

---

## Domínio 3: Cloud, Identity, Data & Exposure (`lead-cloud-identity-data-exposure`)

| # | Tópico (`topic_filter`) | Especialista ID | `mapId` | URL Oficial | Escopo & Coleções API |
| :- | :--- | :--- | :--- | :--- | :--- |
| 5 | **Cloud Security** | `spec-doc-cloud-security` | `LdAnjkN_aOofMZcdGAssGA` | `https://docs.crowdstrike.com/r/en-US/qg0ygdwl/f344b152` | CNAPP, CSPM, CWP (Containers/K8s), CIEM, ASPM, Admission Control. APIs: `cloud_*_registration`, `cloud_security*`, `kubernetes_protection`, `admission_control_policies`. |
| 21 | **Identity Protection and MFA** | `spec-doc-identity-protection-and-mfa` | `ENRGflenPi1ijHBcHdmAmw` | `https://docs.crowdstrike.com/r/en-US/fd1lr0bn/e3f236ca` | ITDR: AD/Entra ID/Okta, políticas de acesso condicional e MFA. APIs: `identity_protection`, `identity_entities`, `falcon_id`. |
| 9 | **Data Security** | `spec-doc-data-security` | `07dVgvEPE73ubM9NsKZk0w` | `https://docs.crowdstrike.com/r/en-US/lakxx6t3/t40e47c7` | Falcon Data Protection (DLP), classificação e proteção contra exfiltração. API: `data_protection_configuration`. |
| 12 | **Exposure Management** | `spec-doc-exposure-management` | `8VYg~mtFVilSjNIFgP3W4A` | `https://docs.crowdstrike.com/r/en-US/i4u1hqxn/e283f9ff` | Falcon Spotlight (ExPRT.AI), Discover, Surface (EASM), Attack Path Analysis. APIs: `exposure_management`, `discover`, `spotlight_vulnerabilities`. |
| 17 | **Falcon Shield** | `spec-doc-falcon-shield` | `XYrv5OqVaD4mAPhipq4Tfg` | `https://docs.crowdstrike.com/r/en-US/nqs0pemj/s8c80182` | SSPM para SaaS (M355/M365, Google Workspace, Okta, GitHub, Salesforce). API: `saas_security`. |
| 3 | **Browser Security** | `spec-doc-browser-security` | `ZBWU~7yGbnwGzVD9gq~r~Q` | `https://docs.crowdstrike.com/r/en-US/qb136657/b8220fc1` | Segurança de navegadores, extensões e sessões web. APIs: `browser_security`, `seraphic_enterprise_browser`. |

---

## Domínio 4: AI, SOAR, Foundry & Platform (`lead-ai-soar-foundry-platform`)

| # | Tópico (`topic_filter`) | Especialista ID | `mapId` | URL Oficial | Escopo & Coleções API |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | **AI Detection and Response** | `spec-doc-ai-detection-and-response` | `Xx8JnPGx20_cGYDvrzXwrg` | `https://docs.crowdstrike.com/r/en-US/o2z8jo6g/tc51dwv6` | Segurança para modelos de IA, LLMs, prompts e agentes. APIs: `aidr`, `aidr_events`. |
| 4 | **Charlotte AI** | `spec-doc-charlotte-ai` | `6wQ9tDRW2o~fMguKO31JeA` | `https://docs.crowdstrike.com/r/en-US/eg6zojeq/re8b1758` | IA generativa do Falcon, geração CQL e Agentic Investigations. APIs: `agent_invocation`, `agents`, `skills`. |
| 13 | **Falcon Guardian** | `spec-doc-falcon-guardian` | `ksEZY5jfD29eoK2NK_d0RA` | `https://docs.crowdstrike.com/r/en-US/r1cmrovt/dt55byd3` | Monitoramento de agentes de IA, skills e uso de ferramentas. APIs: `aidr`, `agents`, `skills`, `tools`. |
| 20 | **Fusion SOAR** | `spec-doc-fusion-soar` | `CqUyrMZvmUWcIjjMvnQW_Q` | `https://docs.crowdstrike.com/r/en-US/edd8jdz1/adcf5da1` | Playbooks, gatilhos, condições e automação de resposta. APIs: `workflows`, `workflow_executions`, `api_integrations`. |
| 19 | **Foundry** | `spec-doc-foundry` | `h6TxNwrr0HjC4XiOcveGMw` | `https://docs.crowdstrike.com/r/en-US/er9g8gmh/c3d64B8e` | Apps customizados, Foundry CLI, Functions e UI Extensions. APIs: `faas_execution`, `custom_storage`, `foundry_logscale`. |
| 7 | **CrowdStrike APIs** | `spec-doc-crowdstrike-apis` | `_WqCywwxJjjdQEp_qv6cKA` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a3a706a8` | OAuth2, escopos, REST/GraphQL/Event Streams e SDKs (18 seções especializadas de API). APIs: `oauth2`, `api_clients`, `access_scopes`. |
| 8 | **CrowdStrike Store** | `spec-doc-crowdstrike-store` | `otWPFLjRfAPMcO9dgJ4NKw` | `https://docs.crowdstrike.com/r/en-US/wlmfpr5u/bd97f40e` | Aplicações parceiras e extensões na CrowdStrike Store. API: `api_integrations`. |

---

## Domínio 5: SecOps, Threat Intel & Governance (`lead-secops-intel-governance`)

| # | Tópico (`topic_filter`) | Especialista ID | `mapId` | URL Oficial | Escopo & Coleções API |
| :- | :--- | :--- | :--- | :--- | :--- |
| 23 | **Managed Detection and Response** | `spec-doc-managed-detection-and-response` | `1vREeBWZ6FFH7kjuqG7f~w` | `https://docs.crowdstrike.com/r/en-US/jz3ma9zh/a44faaf2` | Falcon Complete MDR e Falcon OverWatch. APIs: `falcon_complete_dashboard`, `message_center`. |
| 6 | **Counter Adversary Operations** | `spec-doc-counter-adversary-operations` | `gceFO7kQP6jG1bNzXYVJEQ` | `https://docs.crowdstrike.com/r/en-US/qrehqxd0/a70ee714` | Threat Intel, Adversary Profiles, IOCs, FalconX Sandbox, MalQuery, Recon. APIs: `intel`, `recon`, `falconx_sandbox`, `malquery`. |
| 15 | **Falcon Management** | `spec-doc-falcon-management` | `bx1MEGOQUB4W_qt3OkKa_g` | `https://docs.crowdstrike.com/r/en-US/g6auvcg3/c69bb5ae` | Usuários, RBAC, SSO SAML2, Host Groups e Flight Control (MSSP). APIs: `user_management`, `host_group`, `mssp`, `profile_groups`. |
| 2 | **Audit Logs** | `spec-doc-audit-logs` | `GGocVIYqrx8PLG1RrWTwag` | `https://docs.crowdstrike.com/r/en-US/dpxel4ag/rc5d49f4` | Auditoria administrativa, sessões RTR e alterações de políticas. APIs: `audit`, `real_time_response_audit`. |
| 14 | **Falcon Main View** | `spec-doc-falcon-main-view` | `URfMR0ogyp4jKrpvwE84Mw` | `https://docs.crowdstrike.com/r/en-US/und76dxq/b7568919` | Painéis executivos principais e CrowdScore. APIs: `incidents`, `scheduled_reports`. |
| 24 | **New Falcon console experience** | `spec-doc-new-falcon-console-experience` | `SnlzrmsXHeAL6Ds9mqTjIg` | `https://docs.crowdstrike.com/p/kestrel` | Nova experiência Kestrel, Workspaces e navegação unificada (`categoryFilter: "New Experience"`). |
