export interface CrowdStrikeTopic {
  id: string;
  number: number;
  name: string;
  categoryFilter: string;
  sourceIdFilter?: string;
  publicationIdFilter?: string;
  url: string;
  prettyUrl: string;
  mapId: string;
  tocId: string;
  isContentId?: boolean;
  domainGroup:
    | "EDR, Sensor & XIoT"
    | "Next-Gen SIEM, Onum & Events"
    | "Cloud, Identity, Data & Exposure"
    | "AI, SOAR, Foundry & Platform"
    | "SecOps, Threat Intel & Governance";
  description: string;
  subCategories?: string[];
  apiCollections?: string[];
  aliases: string[];
}

export interface PortalSourceInfo {
  sourceId: string;
  sourceName: string;
  description: string;
}

export interface OfficialApiSection {
  number: number;
  id: string;
  name: string;
  contentId: string;
  url: string;
  collections: string[];
  relatedTopics: string[];
  description: string;
}

export const PORTAL_SOURCES: PortalSourceInfo[] = [
  {
    sourceId: "falcon_documentation",
    sourceName: "Falcon Documentation",
    description: "Core product documentation, administration guides, API reference articles, and product release notes across Falcon modules."
  },
  {
    sourceId: "crowdstrike_query_language",
    sourceName: "CrowdStrike Query Language",
    description: "Complete CQL / LogScale query language syntax, functions, parsers, filters, and transformations."
  },
  {
    sourceId: "sensorevents",
    sourceName: "Sensor Events",
    description: "Dictionary of Falcon sensor telemetry events and fields across 13 OS/platform categories."
  },
  {
    sourceId: "ngsiem_correlation_rule_templates",
    sourceName: "Next-Gen SIEM Correlation Rule Templates",
    description: "Built-in Next-Gen SIEM CQL correlation rule templates and detection logic."
  },
  {
    sourceId: "intel_release_notes",
    sourceName: "Intel Release Notes",
    description: "Platform, content, and threat intelligence release notes across CrowdStrike Falcon capabilities."
  }
];

export const OFFICIAL_API_SECTIONS: OfficialApiSection[] = [
  {
    number: 1,
    id: "falcon-sdks",
    name: "Falcon SDKs",
    contentId: "SDIiN9GyaUHBWXggfuJagQ",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a5c4c449",
    collections: ["oauth2"],
    relatedTopics: ["CrowdStrike APIs", "Foundry"],
    description: "Official CrowdStrike SDKs: FalconPy (Python), PSFalcon (PowerShell), goFalcon (Go), Rusty Falcon (Rust), and FalconJS (JS/TS)."
  },
  {
    number: 2,
    id: "authorization-apis",
    name: "Authorization APIs",
    contentId: "r8g5DSA3Spk3Q4rCro8J4Q",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/e1fa008c",
    collections: ["oauth2", "api_clients", "access_scopes"],
    relatedTopics: ["CrowdStrike APIs", "Falcon Management"],
    description: "OAuth2 bearer token lifecycle, API client management, and granular API access scopes."
  },
  {
    number: 3,
    id: "cloud-security-apis",
    name: "Cloud Security APIs",
    contentId: "DZfAmw35l85LCRl4cNN8sA",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/e24be6f7",
    collections: [
      "cloud_aws_registration",
      "cloud_azure_registration",
      "cloud_google_cloud_registration",
      "cloud_oci_registration",
      "cloud_security",
      "cloud_security_assets",
      "cloud_security_compliance",
      "cloud_security_detections",
      "cloud_security_risks",
      "cloud_snapshots",
      "cloud_policies",
      "aspm",
      "container_images",
      "container_alerts",
      "container_detections",
      "container_vulnerabilities",
      "kubernetes_protection",
      "admission_control_policies"
    ],
    relatedTopics: ["Cloud Security", "Sensor Deployment and Maintenance", "CrowdStrike APIs"],
    description: "CNAPP, CSPM cloud account registration, CWP container/Kubernetes protection, ASPM, and admission control APIs."
  },
  {
    number: 4,
    id: "charlotte-ai-apis",
    name: "Charlotte AI APIs",
    contentId: "F_GiMhJ7G1MjHtFoYKQA7A",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a202a430",
    collections: ["agent_invocation", "agents", "agent_templates", "agent_versions", "skills"],
    relatedTopics: ["Charlotte AI", "AI Detection and Response", "Falcon Guardian", "CrowdStrike APIs"],
    description: "Charlotte AI agentic studio, agent invocation, templates, versions, and skills REST APIs."
  },
  {
    number: 5,
    id: "counter-adversary-operations-apis",
    name: "Counter Adversary Operations APIs",
    contentId: "enat31mdpwbpaDseLQCFTQ",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/d14b0458",
    collections: [
      "intel",
      "recon",
      "intelligence_feeds",
      "intelligence_indicator_graph",
      "falconx_sandbox",
      "cao_hunting",
      "malquery",
      "quick_scan_pro",
      "quick_scan",
      "tailored_intelligence"
    ],
    relatedTopics: ["Counter Adversary Operations", "Event Investigation", "CrowdStrike APIs"],
    description: "Threat Intelligence, Adversary Profiles, Falcon Recon, FalconX Sandbox, MalQuery, and Tailored Intelligence APIs."
  },
  {
    number: 6,
    id: "data-security-apis",
    name: "Data Security APIs",
    contentId: "_~NqjmnM2y6hDeOFrrel0A",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/ac4gfgdf",
    collections: ["data_protection_configuration"],
    relatedTopics: ["Data Security", "Endpoint Security", "CrowdStrike APIs"],
    description: "Falcon Data Protection (DLP) configuration, classification rules, and egress policy APIs."
  },
  {
    number: 7,
    id: "endpoint-security-apis",
    name: "Endpoint Security APIs",
    contentId: "WnQ7sNKGhh6a6CtETuFNPg",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/d71b9d0d",
    collections: [
      "alerts",
      "incidents",
      "detects",
      "prevention_policies",
      "response_policies",
      "real_time_response",
      "real_time_response_admin",
      "real_time_response_audit",
      "device_control_policies",
      "firewall_management",
      "firewall_policies",
      "zero_trust_assessment",
      "threatgraph",
      "ods",
      "quarantine",
      "custom_ioa",
      "ioc",
      "iocs",
      "ioa_exclusions",
      "ml_exclusions",
      "sensor_visibility_exclusions",
      "certificate_based_exclusions"
    ],
    relatedTopics: ["Endpoint Security", "Event Investigation", "CrowdStrike APIs"],
    description: "Alerts, Incidents, Prevention/Response policies, Real Time Response (RTR), Exclusions, Firewall, Device Control, and IOC/IOA APIs."
  },
  {
    number: 8,
    id: "exposure-management-apis",
    name: "Exposure Management APIs",
    contentId: "YtEoVsSB9_qaZ6N1ZHqdOA",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/d17bc1d3",
    collections: [
      "exposure_management",
      "discover",
      "configuration_assessment",
      "configuration_assessment_evaluation_logic",
      "spotlight_vulnerabilities",
      "spotlight_evaluation_logic",
      "spotlight_vulnerability_metadata",
      "network_scan_scans",
      "network_scan_detections",
      "network_scan_networks"
    ],
    relatedTopics: ["Exposure Management", "Cloud Security", "CrowdStrike APIs"],
    description: "Falcon Spotlight vulnerabilities, Falcon Discover asset inventory, configuration assessment, and network scanning APIs."
  },
  {
    number: 9,
    id: "falcon-shield-apis",
    name: "Falcon Shield APIs",
    contentId: "4jO6YL3z2N5MlT2dMrxA0Q",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/x37f9d51",
    collections: ["saas_security"],
    relatedTopics: ["Falcon Shield", "Identity Protection and MFA", "CrowdStrike APIs"],
    description: "Falcon Shield SaaS Security Posture Management (SSPM) APIs."
  },
  {
    number: 10,
    id: "file-integrity-monitoring-apis",
    name: "File Integrity Monitoring APIs",
    contentId: "mnpDbhhaufN4Tmw8dIqnwQ",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/bd40406e",
    collections: ["filevantage"],
    relatedTopics: ["File Integrity Monitoring", "Endpoint Security", "CrowdStrike APIs"],
    description: "Falcon FileVantage rule groups, monitored paths/registries, and integrity event APIs."
  },
  {
    number: 11,
    id: "fusion-soar-apis",
    name: "Fusion SOAR APIs",
    contentId: "5mQrnp5HieMsQQLehIBgGg",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/djrxiy9u",
    collections: ["workflows", "workflow_executions", "api_integrations", "custom_storage"],
    relatedTopics: ["Fusion SOAR", "Foundry", "Next-Gen SIEM", "CrowdStrike APIs"],
    description: "Falcon Fusion SOAR workflow execution, playbooks, custom storage, and API integration management."
  },
  {
    number: 12,
    id: "identity-protection-apis",
    name: "Identity Protection APIs",
    contentId: "Wo5dBfa9ThOaM1QHKbu4Dg",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a2f12e75",
    collections: ["identity_protection", "identity_entities", "falcon_id"],
    relatedTopics: ["Identity Protection and MFA", "Endpoint Security", "CrowdStrike APIs"],
    description: "Falcon Identity Protection GraphQL and entity REST APIs for AD/Entra ID/Okta identity risk and policy enforcement."
  },
  {
    number: 13,
    id: "it-automation-apis",
    name: "IT Automation APIs",
    contentId: "en99NJz7VMlVDxVqnXMemQ",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/r1350dc6",
    collections: ["it_automation", "deployments"],
    relatedTopics: ["IT Automation", "Sensor Deployment and Maintenance", "CrowdStrike APIs"],
    description: "Falcon for IT live query execution, fleet tasks, and deployment orchestration APIs."
  },
  {
    number: 14,
    id: "mdr-and-managed-threat-hunting-apis",
    name: "MDR and Managed Threat Hunting APIs",
    contentId: "UfMjSzRxyAi4I~Za_5cZNA",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/b58480ac",
    collections: ["falcon_complete_dashboard", "message_center"],
    relatedTopics: ["Managed Detection and Response", "Audit Logs", "CrowdStrike APIs"],
    description: "Falcon Complete MDR dashboard metrics and Message Center correspondence APIs."
  },
  {
    number: 15,
    id: "next-gen-siem-apis",
    name: "Next-Gen SIEM APIs",
    contentId: "9_8ezM0uWjKcr6rQ0FBmjQ",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/jmnej8wi",
    collections: [
      "ngsiem",
      "foundry_logscale",
      "foundry_lookup_files",
      "correlation_rules",
      "correlation_rules_admin",
      "case_management",
      "cases"
    ],
    relatedTopics: ["Next-Gen SIEM", "CrowdStrike Query Language", "Falcon Onum", "CrowdStrike APIs"],
    description: "Next-Gen SIEM LogScale search jobs, lookup files, correlation rules, and case management APIs."
  },
  {
    number: 16,
    id: "falcon-platform-administration-apis",
    name: "Falcon Platform Administration APIs",
    contentId: "0hklLdjP2AYjsz~nHO8bkQ",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/be9b1c10",
    collections: [
      "user_management",
      "hosts",
      "host_group",
      "host_migration",
      "mssp",
      "scheduled_reports",
      "report_executions",
      "fdr",
      "stream",
      "event_streams",
      "audit",
      "profile_groups"
    ],
    relatedTopics: ["Falcon Management", "Audit Logs", "Sensor Deployment and Maintenance", "CrowdStrike APIs"],
    description: "Users, RBAC, Hosts, Host Groups, Flight Control (MSSP), Falcon Data Replicator (FDR), Event Streams, and Audit Logs APIs."
  },
  {
    number: 17,
    id: "sensor-apis",
    name: "Sensor APIs",
    contentId: "0a4jh1N1SwBC4sUmas2Esg",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a3a5w2l5",
    collections: [
      "sensor_update_policies",
      "sensor_update_policy",
      "sensor_download",
      "sensor_usage",
      "sensor_usage_api",
      "installation_tokens",
      "content_update_policies",
      "device_content",
      "downloads",
      "downloads_api"
    ],
    relatedTopics: ["Sensor Deployment and Maintenance", "Endpoint Security", "CrowdStrike APIs"],
    description: "Sensor Update Policies, Content Update Policies, Sensor Downloads, Installation Tokens, and Sensor Usage APIs."
  },
  {
    number: 18,
    id: "xiot-security-apis",
    name: "XIoT Security APIs",
    contentId: "~U3GwngCCdfQpryzA8mwBA",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/ea68ab14",
    collections: ["discover", "discover_iot"],
    relatedTopics: ["XIoT Security", "Exposure Management", "CrowdStrike APIs"],
    description: "XIoT, ICS/OT, and unmanaged IoT asset discovery APIs."
  }
];

export const CROWDSTRIKE_TOPICS: CrowdStrikeTopic[] = [
  {
    id: "ai-detection-and-response",
    number: 1,
    name: "AI Detection and Response",
    categoryFilter: "AI Detection and Response",
    url: "https://docs.crowdstrike.com/r/en-US/o2z8jo6g/tc51dwv6",
    prettyUrl: "en-US/o2z8jo6g/tc51dwv6",
    mapId: "Xx8JnPGx20_cGYDvrzXwrg",
    tocId: "84F49HBTuMoHHrPBsflAow",
    domainGroup: "AI, SOAR, Foundry & Platform",
    description: "Protection, detection, and response for AI models, LLM usage, prompts, and AI application security.",
    apiCollections: ["aidr", "aidr_events"],
    aliases: ["aidr", "ai detection", "ai security", "falcon aidr"]
  },
  {
    id: "audit-logs",
    number: 2,
    name: "Audit Logs",
    categoryFilter: "Audit Logs",
    url: "https://docs.crowdstrike.com/r/en-US/dpxel4ag/rc5d49f4",
    prettyUrl: "en-US/dpxel4ag/rc5d49f4",
    mapId: "GGocVIYqrx8PLG1RrWTwag",
    tocId: "9oXTLg75lvApNgU2BMMDpg",
    domainGroup: "SecOps, Threat Intel & Governance",
    description: "Falcon console audit logs, user activity auditing, API audit trails, and compliance monitoring.",
    apiCollections: ["audit", "real_time_response_audit", "knowledge_base_audit_events"],
    aliases: ["audit", "audit log", "audit trail"]
  },
  {
    id: "browser-security",
    number: 3,
    name: "Browser Security",
    categoryFilter: "Browser Security",
    url: "https://docs.crowdstrike.com/r/en-US/qb136657/b8220fc1",
    prettyUrl: "en-US/qb136657/b8220fc1",
    mapId: "ZBWU~7yGbnwGzVD9gq~r~Q",
    tocId: "I0_ETsc8AAjJjH630jp_gw",
    domainGroup: "Cloud, Identity, Data & Exposure",
    description: "Browser extension security, web session protection, malicious site blocking, and browser visibility.",
    apiCollections: ["browser_security", "seraphic_enterprise_browser"],
    aliases: ["browser", "browser protection"]
  },
  {
    id: "charlotte-ai",
    number: 4,
    name: "Charlotte AI",
    categoryFilter: "Charlotte AI",
    url: "https://docs.crowdstrike.com/r/en-US/eg6zojeq/re8b1758",
    prettyUrl: "en-US/eg6zojeq/re8b1758",
    mapId: "6wQ9tDRW2o~fMguKO31JeA",
    tocId: "5UCBaIb_pihUrIm_OX_cIQ",
    domainGroup: "AI, SOAR, Foundry & Platform",
    description: "CrowdStrike generative AI assistant for investigations, CQL query writing, threat analysis, and agentic workflows.",
    apiCollections: ["agent_invocation", "agents", "agent_templates", "agent_versions", "skills"],
    aliases: ["charlotte", "genai", "assistant"]
  },
  {
    id: "cloud-security",
    number: 5,
    name: "Cloud Security",
    categoryFilter: "Cloud Security",
    url: "https://docs.crowdstrike.com/r/en-US/qg0ygdwl/f344b152",
    prettyUrl: "en-US/qg0ygdwl/f344b152",
    mapId: "LdAnjkN_aOofMZcdGAssGA",
    tocId: "YEIr8rSl7zBLTZjVYwk3lg",
    domainGroup: "Cloud, Identity, Data & Exposure",
    description: "Falcon Cloud Security (CNAPP, CSPM, CWP, CIEM, ASPM), cloud account registration, Kubernetes and container security.",
    apiCollections: [
      "cloud_aws_registration",
      "cloud_azure_registration",
      "cloud_google_cloud_registration",
      "cloud_oci_registration",
      "cloud_security",
      "cloud_security_assets",
      "cloud_security_compliance",
      "cloud_security_detections",
      "cloud_security_risks",
      "cloud_snapshots",
      "cloud_policies",
      "aspm",
      "container_images",
      "container_alerts",
      "container_detections",
      "container_vulnerabilities",
      "kubernetes_protection",
      "admission_control_policies"
    ],
    aliases: ["cloud", "cspm", "cwp", "cnapp", "ciem", "aspm", "fcs"]
  },
  {
    id: "counter-adversary-operations",
    number: 6,
    name: "Counter Adversary Operations",
    categoryFilter: "Counter Adversary Operations",
    url: "https://docs.crowdstrike.com/r/en-US/qrehqxd0/a70ee714",
    prettyUrl: "en-US/qrehqxd0/a70ee714",
    mapId: "gceFO7kQP6jG1bNzXYVJEQ",
    tocId: "ERlow6tsF3MAReL1i6c95Q",
    domainGroup: "SecOps, Threat Intel & Governance",
    description: "Threat Intelligence, adversary profiles, indicators of compromise (IOCs), intelligence reports, YARA/SNORT rules, and digital risk monitoring.",
    apiCollections: [
      "intel",
      "recon",
      "intelligence_feeds",
      "intelligence_indicator_graph",
      "falconx_sandbox",
      "cao_hunting",
      "malquery",
      "quick_scan_pro",
      "quick_scan",
      "tailored_intelligence"
    ],
    aliases: ["threat intel", "intelligence", "cao", "adversary", "falcon x", "ioc"]
  },
  {
    id: "crowdstrike-apis",
    number: 7,
    name: "CrowdStrike APIs",
    categoryFilter: "CrowdStrike APIs",
    url: "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a3a706a8",
    prettyUrl: "en-US/kgsgkjd3/a3a706a8",
    mapId: "_WqCywwxJjjdQEp_qv6cKA",
    tocId: "dj0N73P4MjMomBfN1FsRvg",
    domainGroup: "AI, SOAR, Foundry & Platform",
    description: "OAuth2 API clients, REST API endpoints, SDKs (FalconPy, GoFalcon, PSFalcon), Event Streams API, and GraphQL APIs.",
    apiCollections: ["oauth2", "api_clients", "access_scopes", "event_streams", "stream"],
    aliases: ["api", "apis", "oauth2", "sdk", "falconpy", "psfalcon", "swagger", "openapi"]
  },
  {
    id: "crowdstrike-store",
    number: 8,
    name: "CrowdStrike Store",
    categoryFilter: "CrowdStrike Store",
    url: "https://docs.crowdstrike.com/r/en-US/wlmfpr5u/bd97f40e",
    prettyUrl: "en-US/wlmfpr5u/bd97f40e",
    mapId: "otWPFLjRfAPMcO9dgJ4NKw",
    tocId: "wpaqoEj_2~zBWyhnd0lrLw",
    domainGroup: "AI, SOAR, Foundry & Platform",
    description: "CrowdStrike Store ecosystem, partner apps, plugins, and trials management.",
    apiCollections: ["api_integrations"],
    aliases: ["store", "apps", "marketplace"]
  },
  {
    id: "data-security",
    number: 9,
    name: "Data Security",
    categoryFilter: "Data Security",
    url: "https://docs.crowdstrike.com/r/en-US/lakxx6t3/t40e47c7",
    prettyUrl: "en-US/lakxx6t3/t40e47c7",
    mapId: "07dVgvEPE73ubM9NsKZk0w",
    tocId: "GiqhYhNcuCnyBYoD1ghWeQ",
    domainGroup: "Cloud, Identity, Data & Exposure",
    description: "Falcon Data Protection (DLP), sensitive data discovery, egress monitoring (USB, web, cloud), and data classification policies.",
    apiCollections: ["data_protection_configuration"],
    aliases: ["data protection", "dlp", "data loss prevention"]
  },
  {
    id: "endpoint-security",
    number: 10,
    name: "Endpoint Security",
    categoryFilter: "Endpoint Security",
    url: "https://docs.crowdstrike.com/r/en-US/a5kj6wfu/b67b4178",
    prettyUrl: "en-US/a5kj6wfu/b67b4178",
    mapId: "uiLMUJurLhUHopUybEWnNg",
    tocId: "lKaGKl42_1oNDjVBO5I2Ow",
    domainGroup: "EDR, Sensor & XIoT",
    description: "Falcon Prevent (NGAV), Falcon Insight (EDR), Prevention Policies, Response Policies, Real Time Response (RTR), Device Control, Firewall Management, and Exclusions.",
    apiCollections: [
      "alerts",
      "incidents",
      "detects",
      "hosts",
      "prevention_policies",
      "response_policies",
      "real_time_response",
      "real_time_response_admin",
      "device_control_policies",
      "firewall_management",
      "firewall_policies",
      "zero_trust_assessment",
      "quarantine",
      "custom_ioa",
      "ioc",
      "iocs",
      "ioa_exclusions",
      "ml_exclusions",
      "sensor_visibility_exclusions",
      "certificate_based_exclusions"
    ],
    aliases: ["edr", "ngav", "prevent", "insight", "rtr", "real time response", "device control", "firewall", "prevention policy", "exclusions"]
  },
  {
    id: "event-investigation",
    number: 11,
    name: "Event Investigation",
    categoryFilter: "Event Investigation",
    url: "https://docs.crowdstrike.com/r/en-US/g6p281ck/feb7faf0",
    prettyUrl: "en-US/g6p281ck/feb7faf0",
    mapId: "Zl9TYGuHuubLOOdDUlZHGw",
    tocId: "uyUA2G1gBh_zow719y5iig",
    domainGroup: "Next-Gen SIEM, Onum & Events",
    description: "Investigating detections, incidents, threat graphs, process trees, Advanced Event Search, and non-sensor events reference.",
    apiCollections: ["alerts", "incidents", "detects", "threatgraph", "ngsiem"],
    aliases: ["investigation", "detections", "incidents", "threat graph", "advanced event search"]
  },
  {
    id: "exposure-management",
    number: 12,
    name: "Exposure Management",
    categoryFilter: "Exposure Management",
    url: "https://docs.crowdstrike.com/r/en-US/i4u1hqxn/e283f9ff",
    prettyUrl: "en-US/i4u1hqxn/e283f9ff",
    mapId: "8VYg~mtFVilSjNIFgP3W4A",
    tocId: "jc5GhzZyYdcu~w_aogoj4Q",
    domainGroup: "Cloud, Identity, Data & Exposure",
    description: "Falcon Spotlight (Vulnerability Management), Falcon Discover (Asset & IT Hygiene), Falcon Surface (EASM), Attack Path Analysis, and remediation.",
    apiCollections: [
      "exposure_management",
      "discover",
      "configuration_assessment",
      "configuration_assessment_evaluation_logic",
      "spotlight_vulnerabilities",
      "spotlight_evaluation_logic",
      "spotlight_vulnerability_metadata",
      "network_scan_scans",
      "network_scan_detections",
      "network_scan_networks"
    ],
    aliases: ["spotlight", "discover", "surface", "vulnerability", "cve", "easm", "asset management", "attack path"]
  },
  {
    id: "falcon-guardian",
    number: 13,
    name: "Falcon Guardian",
    categoryFilter: "Falcon Guardian",
    url: "https://docs.crowdstrike.com/r/en-US/r1cmrovt/dt55byd3",
    prettyUrl: "en-US/r1cmrovt/dt55byd3",
    mapId: "ksEZY5jfD29eoK2NK_d0RA",
    tocId: "u2mPL~JIUOfhHQoNKWSQ1A",
    domainGroup: "AI, SOAR, Foundry & Platform",
    description: "Monitoring AI agents operating in the environment, tracing agent behavior, deployed skills, and tool access.",
    apiCollections: ["aidr", "agents", "skills", "tools"],
    aliases: ["guardian", "ai agents monitoring"]
  },
  {
    id: "falcon-main-view",
    number: 14,
    name: "Falcon Main View",
    categoryFilter: "Falcon Main View",
    url: "https://docs.crowdstrike.com/r/en-US/und76dxq/b7568919",
    prettyUrl: "en-US/und76dxq/b7568919",
    mapId: "URfMR0ogyp4jKrpvwE84Mw",
    tocId: "bbHhs4APlN5EiVnHarEAYg",
    domainGroup: "SecOps, Threat Intel & Governance",
    description: "Executive dashboards, CrowdScore, home view widgets, and security posture overview.",
    apiCollections: ["incidents", "scheduled_reports"],
    aliases: ["main view", "dashboard", "crowdscore"]
  },
  {
    id: "falcon-management",
    number: 15,
    name: "Falcon Management",
    categoryFilter: "Falcon Management",
    url: "https://docs.crowdstrike.com/r/en-US/g6auvcg3/c69bb5ae",
    prettyUrl: "en-US/g6auvcg3/c69bb5ae",
    mapId: "bx1MEGOQUB4W_qt3OkKa_g",
    tocId: "PM2WvQafwPpMi7B3q~TQ3A",
    domainGroup: "SecOps, Threat Intel & Governance",
    description: "User management, RBAC roles, SSO/SAML configuration, MFA settings, Falcon Flight Control (MSSP multi-CID), and Host Groups.",
    apiCollections: ["user_management", "host_group", "host_migration", "mssp", "profile_groups", "hosts"],
    aliases: ["management", "rbac", "roles", "flight control", "mssp", "cid", "host groups", "sso"]
  },
  {
    id: "falcon-onum",
    number: 16,
    name: "Falcon Onum",
    categoryFilter: "Falcon Onum",
    url: "https://docs.crowdstrike.com/r/en-US/xde18b1a/f4ac0a54",
    prettyUrl: "en-US/xde18b1a/f4ac0a54",
    mapId: "6nJLqxJaUFkyV74x52lRnw",
    tocId: "l_WbUMPX6lzE4IQcHOymOQ",
    domainGroup: "Next-Gen SIEM, Onum & Events",
    description: "Telemetry pipeline management, real-time data routing, filtering, transformation, listeners, and data sinks for Next-Gen SIEM.",
    apiCollections: ["ngsiem", "fdr", "event_streams", "stream"],
    aliases: ["onum", "telemetry pipeline", "pipeline", "data routing"]
  },
  {
    id: "falcon-shield",
    number: 17,
    name: "Falcon Shield",
    categoryFilter: "Falcon Shield",
    url: "https://docs.crowdstrike.com/r/en-US/nqs0pemj/s8c80182",
    prettyUrl: "en-US/nqs0pemj/s8c80182",
    mapId: "XYrv5OqVaD4mAPhipq4Tfg",
    tocId: "weKkq0DcF4boamAipLSdyA",
    domainGroup: "Cloud, Identity, Data & Exposure",
    description: "SaaS Security Posture Management (SSPM), SaaS identity/data risk, third-party SaaS integrations, and misconfiguration detection.",
    apiCollections: ["saas_security"],
    aliases: ["shield", "sspm", "saas security", "adaptive shield"]
  },
  {
    id: "file-integrity-monitoring",
    number: 18,
    name: "File Integrity Monitoring",
    categoryFilter: "File Integrity Monitoring",
    url: "https://docs.crowdstrike.com/r/en-US/k3gns6cx/ba80a4e2",
    prettyUrl: "en-US/k3gns6cx/ba80a4e2",
    mapId: "sSS6TXjL26g2_vMIitFMVg",
    tocId: "i_vowtx5it3jAlbSlkCtwg",
    domainGroup: "EDR, Sensor & XIoT",
    description: "Falcon FileVantage: real-time monitoring of critical files, directories, and Windows registry keys for compliance and change detection.",
    apiCollections: ["filevantage"],
    aliases: ["fim", "filevantage", "file integrity", "registry monitoring"]
  },
  {
    id: "foundry",
    number: 19,
    name: "Foundry",
    categoryFilter: "Foundry",
    url: "https://docs.crowdstrike.com/r/en-US/er9g8gmh/c3d64B8e",
    prettyUrl: "en-US/er9g8gmh/c3d64B8e",
    mapId: "h6TxNwrr0HjC4XiOcveGMw",
    tocId: "a73pc9WNx7vr5edwJbLsBw",
    domainGroup: "AI, SOAR, Foundry & Platform",
    description: "Falcon Foundry low-code/pro-code application platform, custom apps, functions, UI extensions, collections, and CLI.",
    apiCollections: ["faas_execution", "custom_storage", "foundry_logscale", "foundry_lookup_files", "api_integrations"],
    aliases: ["falcon foundry", "custom apps", "foundry cli"]
  },
  {
    id: "fusion-soar",
    number: 20,
    name: "Fusion SOAR",
    categoryFilter: "Fusion SOAR",
    url: "https://docs.crowdstrike.com/r/en-US/edd8jdz1/adcf5da1",
    prettyUrl: "en-US/edd8jdz1/adcf5da1",
    mapId: "CqUyrMZvmUWcIjjMvnQW_Q",
    tocId: "yheyut9~LQmDo~p2B3_J8A",
    domainGroup: "AI, SOAR, Foundry & Platform",
    description: "Falcon Fusion SOAR workflows, playbooks, triggers, conditions, actions, content library, and automated response orchestration.",
    apiCollections: ["workflows", "workflow_executions", "api_integrations", "custom_storage"],
    aliases: ["soar", "fusion", "workflows", "playbooks", "automation"]
  },
  {
    id: "identity-protection-and-mfa",
    number: 21,
    name: "Identity Protection and MFA",
    categoryFilter: "Identity Protection and MFA",
    url: "https://docs.crowdstrike.com/r/en-US/fd1lr0bn/e3f236ca",
    prettyUrl: "en-US/fd1lr0bn/e3f236ca",
    mapId: "ENRGflenPi1ijHBcHdmAmw",
    tocId: "VbLMWdxUJKci1Av8gVz~sg",
    domainGroup: "Cloud, Identity, Data & Exposure",
    description: "Falcon Identity Protection (ITDR), Active Directory/Entra ID/Okta protection, conditional access policies, lateral movement detection, and MFA.",
    apiCollections: ["identity_protection", "identity_entities", "falcon_id"],
    aliases: ["identity", "itdr", "idp", "mfa", "active directory", "domain controller"]
  },
  {
    id: "it-automation",
    number: 22,
    name: "IT Automation",
    categoryFilter: "IT Automation",
    url: "https://docs.crowdstrike.com/r/en-US/j72k1vl3/sd613f64",
    prettyUrl: "en-US/j72k1vl3/sd613f64",
    mapId: "GgvABLuHlD3aeIeMQUj6qw",
    tocId: "0fHlMfV1tkDU4lSkatJTdg",
    domainGroup: "EDR, Sensor & XIoT",
    description: "Falcon for IT: live osquery/script execution across endpoints, compliance checks, software deployment, and fleet remediation.",
    apiCollections: ["it_automation", "deployments"],
    aliases: ["falcon for it", "it", "osquery", "fleet automation"]
  },
  {
    id: "managed-detection-and-response",
    number: 23,
    name: "Managed Detection and Response",
    categoryFilter: "Managed Detection and Response",
    url: "https://docs.crowdstrike.com/r/en-US/jz3ma9zh/a44faaf2",
    prettyUrl: "en-US/jz3ma9zh/a44faaf2",
    mapId: "1vREeBWZ6FFH7kjuqG7f~w",
    tocId: "iYgPKNSG~JRqn7YhQGKNKg",
    domainGroup: "SecOps, Threat Intel & Governance",
    description: "Falcon Complete MDR, Falcon OverWatch managed threat hunting, surgical remediation, and MDR onboarding/operations.",
    apiCollections: ["falcon_complete_dashboard", "message_center"],
    aliases: ["mdr", "falcon complete", "overwatch", "managed hunting"]
  },
  {
    id: "new-falcon-console-experience",
    number: 24,
    name: "New Falcon console experience",
    categoryFilter: "New Experience",
    url: "https://docs.crowdstrike.com/p/kestrel",
    prettyUrl: "en-US/z01b43fe",
    mapId: "SnlzrmsXHeAL6Ds9mqTjIg",
    tocId: "mmehk30M~QtgXY1IOlcUXg",
    isContentId: true,
    domainGroup: "SecOps, Threat Intel & Governance",
    description: "New Falcon Console Experience (Kestrel), workspaces, unified navigation, and module guides in the new UI.",
    aliases: ["new experience", "kestrel", "new console"]
  },
  {
    id: "next-gen-siem",
    number: 25,
    name: "Next-Gen SIEM",
    categoryFilter: "Next-Gen SIEM",
    url: "https://docs.crowdstrike.com/r/en-US/h5t5b4uo/f090d800",
    prettyUrl: "en-US/h5t5b4uo/f090d800",
    mapId: "VNv0ltPNYPCFvCnJED6b7g",
    tocId: "ZN47U8m0HwV6gXVCeC~IDA",
    domainGroup: "Next-Gen SIEM, Onum & Events",
    description: "Falcon Next-Gen SIEM (LogScale), data connectors, parsers, CrowdStrike Query Language (CQL), correlation rules, dashboards, and lookup files.",
    apiCollections: [
      "ngsiem",
      "foundry_logscale",
      "foundry_lookup_files",
      "correlation_rules",
      "correlation_rules_admin",
      "case_management",
      "cases"
    ],
    aliases: ["ngsiem", "siem", "logscale", "humio", "correlation rules", "parsers", "connectors"]
  },
  {
    id: "third-party-integrations",
    number: 26,
    name: "Third-Party Integrations",
    categoryFilter: "Third-Party Integrations",
    publicationIdFilter: "KawajsUgcAyPYxW~C8lFRA",
    url: "https://docs.crowdstrike.com/r/en-US/pgeetitb/qgcj3e1p",
    prettyUrl: "en-US/pgeetitb/qgcj3e1p",
    mapId: "KawajsUgcAyPYxW~C8lFRA",
    tocId: "E6RRqLrf2G6sEl2JdJKs8w",
    domainGroup: "Next-Gen SIEM, Onum & Events",
    description: "Third-party product integrations, data connectors, SIEM forwarders, ticketing systems, and ecosystem plugins.",
    apiCollections: ["api_integrations", "federated_connections", "ngsiem"],
    aliases: ["integrations", "third party", "connectors"]
  },
  {
    id: "sensor-deployment-and-maintenance",
    number: 27,
    name: "Sensor Deployment and Maintenance",
    categoryFilter: "Sensor Deployment and Maintenance",
    url: "https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c",
    prettyUrl: "en-US/iopiipqy/ea9b123c",
    mapId: "Gv~_NgQZ~gQ3NYN4EdJfQw",
    tocId: "BG6qtMgIeJDxlfjZtjCP9g",
    domainGroup: "EDR, Sensor & XIoT",
    description: "Falcon Sensor installation, system requirements (Windows, Linux, Mac, Kubernetes, Containers, Mobile, ChromeOS), Sensor Update Policies, Content Update Policies, RFM, Cloud IPs/FQDNs, and Falcon Operator.",
    apiCollections: [
      "sensor_update_policies",
      "sensor_update_policy",
      "sensor_download",
      "sensor_usage",
      "sensor_usage_api",
      "installation_tokens",
      "content_update_policies",
      "device_content",
      "downloads",
      "downloads_api",
      "hosts",
      "host_group"
    ],
    aliases: ["sensor", "sensor deployment", "sensor update", "content update", "falcon operator", "helm", "linux sensor", "windows sensor", "mac sensor", "rfm"]
  },
  {
    id: "sensor-events-search",
    number: 28,
    name: "Sensor Events Search",
    categoryFilter: "Sensor Events",
    sourceIdFilter: "sensorevents",
    url: "https://docs.crowdstrike.com/p/sensorevents",
    prettyUrl: "sensorevents",
    mapId: "Jeze7JUn62lmxPrAKGhmOQ",
    tocId: "FjwPocpCTWCoQ5RdJgc8Qw",
    isContentId: true,
    domainGroup: "Next-Gen SIEM, Onum & Events",
    description: "Dictionary and schema reference of all Falcon Sensor telemetry events and fields across Windows, Linux, Mac, Kubernetes, Container, Mobile, ESXi, and Public Cloud.",
    subCategories: [
      "Sensor Events|Windows",
      "Sensor Events|Linux",
      "Sensor Events|Mac",
      "Sensor Events|Kubernetes",
      "Sensor Events|Falcon Container",
      "Sensor Events|Forensics",
      "Sensor Events|Android",
      "Sensor Events|iOS",
      "Sensor Events|Chrome OS",
      "Sensor Events|Public Cloud",
      "Sensor Events|Vmcluster",
      "Sensor Events|esxi",
      "Sensor Events|Windows Legacy"
    ],
    apiCollections: ["fdr", "event_streams", "stream"],
    aliases: ["sensor events", "telemetry events", "event dictionary", "sensorevents"]
  },
  {
    id: "tools-and-reference",
    number: 29,
    name: "Tools and Reference",
    categoryFilter: "Tools and Reference",
    url: "https://docs.crowdstrike.com/r/en-US/pclqa2q2/e16cb570",
    prettyUrl: "en-US/pclqa2q2/e16cb570",
    mapId: "XTrNgQ69BOlvfhqJQXww5Q",
    tocId: "s~bMgUJMeHeu_WgbdYiaSw",
    domainGroup: "EDR, Sensor & XIoT",
    description: "Diagnostic and support tools (CsDiag, Falcon Uninstall Tool), network/certificate references, and general platform reference guides.",
    apiCollections: ["downloads", "downloads_api", "maintenance_token"],
    aliases: ["tools", "reference", "csdiag", "troubleshooting"]
  },
  {
    id: "xiot-security",
    number: 30,
    name: "XIoT Security",
    categoryFilter: "XIoT Security",
    url: "https://docs.crowdstrike.com/r/en-US/ubui07e5/b5b2a3e4",
    prettyUrl: "en-US/ubui07e5/b5b2a3e4",
    mapId: "qC16AlYzMtMnROA5Sdluyw",
    tocId: "DimQzQaqtcf_qhIQ73d6Wg",
    domainGroup: "EDR, Sensor & XIoT",
    description: "Extended IoT (XIoT), ICS/OT industrial control systems security, long-term visibility sensors, and OT asset discovery.",
    apiCollections: ["discover", "discover_iot"],
    aliases: ["xiot", "iot", "ot", "ics", "industrial"]
  },
  {
    id: "crowdstrike-query-language",
    number: 31,
    name: "CrowdStrike Query Language",
    categoryFilter: "CrowdStrike Query Language",
    sourceIdFilter: "crowdstrike_query_language",
    url: "https://docs.crowdstrike.com/r/en-US/759ddfcb7c65112168f4f728747067f1.map",
    prettyUrl: "en-US/759ddfcb7c65112168f4f728747067f1.map",
    mapId: "nynBu~f22sNyCwaX0CK2~w",
    tocId: "",
    domainGroup: "Next-Gen SIEM, Onum & Events",
    description: "Complete CrowdStrike Query Language (CQL / LogScale) syntax, functions, parsers, filters, aggregations, and query examples for Next-Gen SIEM and Event Investigation.",
    apiCollections: ["ngsiem", "foundry_logscale"],
    aliases: ["cql", "crowdstrike query language", "logscale query language", "lql", "query syntax"]
  }
];

export function resolveTopic(input?: string): CrowdStrikeTopic | undefined {
  if (!input) return undefined;
  const normalized = input.trim().toLowerCase();
  return (
    CROWDSTRIKE_TOPICS.find(
      (t) =>
        t.id.toLowerCase() === normalized ||
        t.name.toLowerCase() === normalized ||
        t.categoryFilter.toLowerCase() === normalized ||
        String(t.number) === normalized
    ) ||
    CROWDSTRIKE_TOPICS.find(
      (t) =>
        t.aliases.some((a) => a.toLowerCase() === normalized) ||
        t.name.toLowerCase().includes(normalized) ||
        t.categoryFilter.toLowerCase().includes(normalized)
    )
  );
}
