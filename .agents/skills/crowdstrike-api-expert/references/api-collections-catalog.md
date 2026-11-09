# Catálogo de Coleções de API (Swagger) & Domínios da Documentação (`CrowdStrike APIs`)

Este catálogo mapeia as **18 divisões principais** do tópico `CrowdStrike APIs` (`mapId: "_WqCywwxJjjdQEp_qv6cKA"`, `deliverable_type: "API Reference"`, **5.612 artigos**) em `docs.crowdstrike.com` e suas respectivas **141 coleções do Swagger (`collection` / `module`)** disponíveis nas tools `search_api_endpoints` e `get_api_endpoint_spec`.

---

## 1. Domínios de API na Documentação Oficial (`docs.crowdstrike.com`)

| # | Seção na Documentação (`CrowdStrike APIs`) | `contentId` | Principais Coleções no Swagger (`collection`) |
|---|---|---|---|
| 1 | **Falcon SDKs** | `SDIiN9GyaUHBWXggfuJagQ` | SDKs oficiais: `FalconPy` (Python), `PSFalcon` (PowerShell), `goFalcon` (Go), `Rusty Falcon` (Rust), `FalconJS` (JS/TS) |
| 2 | **Authorization APIs** | `r8g5DSA3Spk3Q4rCro8J4Q` | `oauth2`, `api_clients`, `access_scopes` |
| 3 | **Cloud Security APIs** | `DZfAmw35l85LCRl4cNN8sA` | `cloud_aws_registration`, `cloud_azure_registration`, `cloud_google_cloud_registration`, `cloud_oci_registration`, `cloud_security`, `cloud_security_assets`, `cloud_security_compliance`, `cloud_security_detections`, `cloud_security_risks`, `cloud_snapshots`, `cloud_policies`, `aspm`, `container_images`, `container_alerts`, `container_detections`, `container_vulnerabilities`, `kubernetes_protection` |
| 4 | **Charlotte AI APIs** | `F_GiMhJ7G1MjHtFoYKQA7A` | `agent_invocation`, `agents`, `agent_templates`, `agent_versions`, `skills` |
| 5 | **Counter Adversary Operations APIs** | `enat31mdpwbpaDseLQCFTQ` | `intel`, `recon`, `intelligence_feeds`, `intelligence_indicator_graph`, `falconx_sandbox`, `cao_hunting`, `malquery`, `quick_scan_pro`, `quick_scan`, `tailored_intelligence` |
| 6 | **Data Security APIs** | `_~NqjmnM2y6hDeOFrrel0A` | `data_protection_configuration` |
| 7 | **Endpoint Security APIs** | `WnQ7sNKGhh6a6CtETuFNPg` | `alerts`, `incidents`, `detects`, `prevention_policies`, `response_policies`, `real_time_response`, `real_time_response_admin`, `real_time_response_audit`, `device_control_policies`, `firewall_management`, `firewall_policies`, `zero_trust_assessment`, `threatgraph`, `ods`, `quarantine`, `custom_ioa`, `ioc`, `iocs`, `ioa_exclusions`, `ml_exclusions`, `sensor_visibility_exclusions`, `certificate_based_exclusions` |
| 8 | **Exposure Management APIs** | `YtEoVsSB9_qaZ6N1ZHqdOA` | `exposure_management`, `discover`, `configuration_assessment`, `configuration_assessment_evaluation_logic`, `spotlight_vulnerabilities`, `spotlight_evaluation_logic`, `spotlight_vulnerability_metadata`, `network_scan_scans`, `network_scan_detections`, `network_scan_networks` |
| 9 | **Falcon Shield APIs** | `4jO6YL3z2N5MlT2dMrxA0Q` | `saas_security` |
| 10 | **File Integrity Monitoring APIs** | `mnpDbhhaufN4Tmw8dIqnwQ` | `filevantage` |
| 11 | **Fusion SOAR APIs** | `5mQrnp5HieMsQQLehIBgGg` | `workflows`, `api_integrations`, `custom_storage` |
| 12 | **Identity Protection APIs** | `Wo5dBfa9ThOaM1QHKbu4Dg` | `identity_protection` |
| 13 | **IT Automation APIs** | `en99NJz7VMlVDxVqnXMemQ` | `it_automation`, `deployments` |
| 14 | **MDR and Managed Threat Hunting APIs** | `UfMjSzRxyAi4I~Za_5cZNA` | `falcon_complete_dashboard`, `message_center` |
| 15 | **Next-Gen SIEM APIs** | `9_8ezM0uWjKcr6rQ0FBmjQ` | `ngsiem`, `foundry_logscale`, `correlation_rules`, `correlation_rules_admin`, `case_management` |
| 16 | **Falcon Platform Administration APIs** | `0hklLdjP2AYjsz~nHO8bkQ` | `user_management`, `hosts`, `host_group`, `host_migration`, `mssp` (Flight Control), `scheduled_reports`, `report_executions`, `fdr`, `stream` (Event Streams), `audit`, `profile_groups` |
| 17 | **Sensor APIs** | `0a4jh1N1SwBC4sUmas2Esg` | `sensor_update_policies`, `sensor_download`, `sensor_usage`, `installation_tokens`, `content_update_policies`, `device_content`, `downloads` |
| 18 | **XIoT Security APIs** | `~U3GwngCCdfQpryzA8mwBA` | `discover` (IoT / OT hosts & assets) |

---

## 2. Exemplos de Operações Swagger Muito Utilizadas em Automações

| Caso de Uso | `collection` | `operationId` | Método & Path |
|---|---|---|---|
| Gerar Token OAuth2 | `oauth2` | `oauth2AccessToken` | `POST /oauth2/token` |
| Buscar Alertas (Paginação `after`) | `alerts` | `PostCombinedAlertsV1` | `POST /alerts/combined/alerts/v1` |
| Buscar IDs de Alertas (FQL) | `alerts` | `GetQueriesAlertsV2` | `GET /alerts/queries/alerts/v2` |
| Detalhes de Alertas por ID | `alerts` | `PostEntitiesAlertsV2` | `POST /alerts/entities/alerts/v2` |
| Atualizar Status/Tag de Alerta | `alerts` | `PatchEntitiesAlertsV3` | `PATCH /alerts/entities/alerts/v3` |
| Buscar Hosts com Scroll (>10k) | `hosts` | `QueryDevicesByFilterScroll` | `GET /devices/queries/devices-scroll/v1` |
| Obter Detalhes de Hosts por AID | `hosts` | `PostDeviceDetailsV2` | `POST /devices/entities/devices/v2` |
| Conter / Liberar Host (Network Containment) | `hosts` | `PerformActionV2` | `POST /devices/entities/devices-actions/v2` |
| Iniciar Sessão RTR | `real_time_response` | `RTR_InitSession` | `POST /real-time-response/entities/sessions/v1` |
| Executar Comando RTR (Active Responder) | `real_time_response` | `RTR_ExecuteActiveResponderCommand` | `POST /real-time-response/entities/active-responder-command/v1` |
| Executar Comando RTR Admin (`runscript`) | `real_time_response_admin` | `RTR_ExecuteAdminCommand` | `POST /real-time-response/entities/admin-command/v1` |
| Criar Política de Prevenção | `prevention_policies` | `createPreventionPolicies` | `POST /policy/entities/prevention/v1` |
| Executar Busca CQL no Next-Gen SIEM | `ngsiem` | `StartSearchV1` | `POST /humio/api/v1/repositories/{repository}/queryjobs` |
| Gerenciar Regras de Correlação NGSIEM | `correlation_rules` | `post_entities_rules_v1` | `POST /correlation-rules/entities/rules/v1` |
| Executar Playbook Fusion SOAR | `workflows` | `WorkflowExecute` | `POST /workflows/entities/execute/v1` |
| Consultar GraphQL do Identity Protection | `identity_protection` | `api_preempt_proxy_post_graphql` | `POST /identity-protection/combined/graphql/v1` |
| Consultar Vulnerabilidades Spotlight | `spotlight_vulnerabilities` | `combinedQueryVulnerabilities` | `GET /spotlight/combined/vulnerabilities/v1` |
| Cadastrar IOC Customizado | `ioc` | `indicator_create_v1` | `POST /iocs/entities/indicators/v1` |
