# Catálogo das 18 Seções de API (`CrowdStrike APIs`) & Coleções Swagger

Este catálogo mapeia as **18 divisões principais oficiais** do tópico `CrowdStrike APIs` (`mapId: "_WqCywwxJjjdQEp_qv6cKA"`, `deliverable_type: "API Reference"`) em `docs.crowdstrike.com`, seus respectivos especialistas no organograma (`spec-api-*`), URLs reais verificadas ao vivo e as coleções normalizadas do **Swagger** disponíveis nas tools `search_api_endpoints` e `get_api_endpoint_spec`.

---

## 1. Domínios de API na Documentação Oficial (`docs.crowdstrike.com`)

| # | Seção Oficial (`CrowdStrike APIs`) | Especialista ID | URL Real Verificada | Principais Coleções Normalizadas no Swagger (`collection`) |
| :- | :--- | :--- | :--- | :--- |
| 1 | **Falcon SDKs** | `spec-api-falcon-sdks` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a5c4c449` | SDKs oficiais: `FalconPy` (Python), `PSFalcon` (PowerShell), `goFalcon` (Go), `Rusty Falcon` (Rust), `FalconJS` (JS/TS) |
| 2 | **Authorization APIs** | `spec-api-authorization-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/e1fa008c` | `oauth2`, `api_clients`, `access_scopes` |
| 3 | **Cloud Security APIs** | `spec-api-cloud-security-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/e24be6f7` | `cloud_aws_registration`, `cloud_azure_registration`, `cloud_google_cloud_registration`, `cloud_oci_registration`, `cloud_security`, `cloud_security_assets`, `cloud_security_compliance`, `cloud_security_detections`, `cloud_security_risks`, `cloud_snapshots`, `cloud_policies`, `aspm`, `container_images`, `container_alerts`, `container_detections`, `container_vulnerabilities`, `kubernetes_protection`, `admission_control_policies` |
| 4 | **Charlotte AI APIs** | `spec-api-charlotte-ai-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a202a430` | `agent_invocation`, `agents`, `agent_templates`, `agent_versions`, `skills` |
| 5 | **Counter Adversary Operations APIs** | `spec-api-counter-adversary-operations-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/d14b0458` | `intel`, `recon`, `intelligence_feeds`, `intelligence_indicator_graph`, `falconx_sandbox`, `cao_hunting`, `malquery`, `quick_scan_pro`, `quick_scan`, `tailored_intelligence` |
| 6 | **Data Security APIs** | `spec-api-data-security-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/ac4gfgdf` | `data_protection_configuration` |
| 7 | **Endpoint Security APIs** | `spec-api-endpoint-security-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/d71b9d0d` | `alerts`, `incidents`, `detects`, `prevention_policies`, `response_policies`, `real_time_response`, `real_time_response_admin`, `real_time_response_audit`, `device_control_policies`, `firewall_management`, `firewall_policies`, `zero_trust_assessment`, `threatgraph`, `ods`, `quarantine`, `custom_ioa`, `ioc`, `iocs`, `ioa_exclusions`, `ml_exclusions`, `sensor_visibility_exclusions`, `certificate_based_exclusions` |
| 8 | **Exposure Management APIs** | `spec-api-exposure-management-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/d17bc1d3` | `exposure_management`, `discover`, `configuration_assessment`, `configuration_assessment_evaluation_logic`, `spotlight_vulnerabilities`, `spotlight_evaluation_logic`, `spotlight_vulnerability_metadata`, `network_scan_scans`, `network_scan_detections`, `network_scan_networks` |
| 9 | **Falcon Shield APIs** | `spec-api-falcon-shield-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/x37f9d51` | `saas_security` |
| 10 | **File Integrity Monitoring APIs** | `spec-api-file-integrity-monitoring-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/bd40406e` | `filevantage` |
| 11 | **Fusion SOAR APIs** | `spec-api-fusion-soar-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/djrxiy9u` | `workflows`, `workflow_executions`, `api_integrations`, `custom_storage` |
| 12 | **Identity Protection APIs** | `spec-api-identity-protection-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a2f12e75` | `identity_protection`, `identity_entities`, `falcon_id` |
| 13 | **IT Automation APIs** | `spec-api-it-automation-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/r1350dc6` | `it_automation`, `deployments` |
| 14 | **MDR and Managed Threat Hunting APIs** | `spec-api-mdr-and-managed-threat-hunting-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/b58480ac` | `falcon_complete_dashboard`, `message_center` |
| 15 | **Next-Gen SIEM APIs** | `spec-api-next-gen-siem-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/jmnej8wi` | `ngsiem`, `foundry_logscale`, `foundry_lookup_files`, `correlation_rules`, `correlation_rules_admin`, `case_management`, `cases` |
| 16 | **Falcon Platform Administration APIs** | `spec-api-falcon-platform-administration-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/be9b1c10` | `user_management`, `hosts`, `host_group`, `host_migration`, `mssp`, `scheduled_reports`, `report_executions`, `fdr`, `stream`, `event_streams`, `audit`, `profile_groups` |
| 17 | **Sensor APIs** | `spec-api-sensor-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a3a5w2l5` | `sensor_update_policies`, `sensor_update_policy`, `sensor_download`, `sensor_usage`, `sensor_usage_api`, `installation_tokens`, `content_update_policies`, `device_content`, `downloads`, `downloads_api` |
| 18 | **XIoT Security APIs** | `spec-api-xiot-security-apis` | `https://docs.crowdstrike.com/r/en-US/kgsgkjd3/ea68ab14` | `discover`, `discover_iot` |

---

## 2. Exemplos de Operações Swagger Verificadas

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
