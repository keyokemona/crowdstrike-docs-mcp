export interface CrowdStrikeTopic {
  id: string;
  number: number;
  name: string;
  categoryFilter: string;
  sourceIdFilter?: string;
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
  aliases: string[];
}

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
    aliases: ["ngsiem", "siem", "logscale", "humio", "cql", "correlation rules", "parsers", "connectors"]
  },
  {
    id: "third-party-integrations",
    number: 26,
    name: "Third-Party Integrations",
    categoryFilter: "Third-Party Integrations",
    url: "https://docs.crowdstrike.com/r/en-US/pgeetitb/qgcj3e1p",
    prettyUrl: "en-US/pgeetitb/qgcj3e1p",
    mapId: "KawajsUgcAyPYxW~C8lFRA",
    tocId: "E6RRqLrf2G6sEl2JdJKs8w",
    domainGroup: "Next-Gen SIEM, Onum & Events",
    description: "Third-party product integrations, data connectors, SIEM forwarders, ticketing systems, and ecosystem plugins.",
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
    description: "Dictionary and schema reference of all Falcon Sensor telemetry events and fields across Windows, Linux, Mac, Kubernetes, Container, Mobile, and Public Cloud.",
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
      "Sensor Events|Windows Legacy"
    ],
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
    aliases: ["xiot", "iot", "ot", "ics", "industrial"]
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
