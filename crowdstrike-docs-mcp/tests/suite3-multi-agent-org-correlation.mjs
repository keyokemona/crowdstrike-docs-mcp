import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  WORKSPACE_ROOT,
  assert,
  callToolJson,
  createSuiteRunner,
  withMcpClient
} from "./_test-helpers.mjs";
import { CROWDSTRIKE_TOPICS, OFFICIAL_API_SECTIONS } from "../dist/topics.js";

function loadOrgArtifacts() {
  const orgDir = path.join(WORKSPACE_ROOT, ".agents", "crowdstrike-org");
  const registry = JSON.parse(fs.readFileSync(path.join(orgDir, "agents-registry.json"), "utf-8"));
  const deps = JSON.parse(fs.readFileSync(path.join(orgDir, "cross-stack-dependencies.json"), "utf-8"));
  const packetSchema = JSON.parse(fs.readFileSync(path.join(orgDir, "evidence-packet.schema.json"), "utf-8"));
  return { registry, deps, packetSchema };
}

function validateEvidencePacketShape(packet, packetSchema) {
  for (const reqField of packetSchema.required) {
    assert(packet[reqField] !== undefined, `EvidencePacket missing required field: ${reqField}`);
  }
  assert(packet.freshness?.cacheBypassed === true, `${packet.agentId}: freshness.cacheBypassed must be true`);
  assert(Array.isArray(packet.findings) && packet.findings.length > 0, `${packet.agentId}: findings must be non-empty`);
  assert(Array.isArray(packet.citations) && packet.citations.length > 0, `${packet.agentId}: citations must be non-empty`);
  assert(Array.isArray(packet.correlationKeys) && packet.correlationKeys.length > 0, `${packet.agentId}: correlationKeys must be non-empty`);
  for (const f of packet.findings) {
    assert(/^https:\/\/(docs|assets\.falcon)\.crowdstrike\.(com|mil)\//.test(f.evidenceUrl), `Invalid evidenceUrl: ${f.evidenceUrl}`);
  }
}

export async function runSuite3() {
  console.log("\n=== Suite 3: 58-Agent Enterprise Organogram & Cross-Stack Correlation ===");
  const runner = createSuiteRunner("Suite 3: Multi-Agent Organogram & Cross-Stack Correlation");
  const { registry, deps, packetSchema } = loadOrgArtifacts();

  await runner.test("T3.1", "Enterprise Organogram validates 58 agents (1+2+6+31+18), bidirectional reportsTo/manages integrity, and 1:1 coverage", async () => {
    assert(registry.summary.totalAgents === 58, `Expected 58 total agents, got ${registry.summary.totalAgents}`);
    assert(registry.governance.length === 2, "Expected 2 governance agents");
    assert(registry.domainLeads.length === 6, "Expected 6 domain leads");
    assert(registry.docSpecialists.length === 31, "Expected 31 doc specialists");
    assert(registry.apiSpecialists.length === 18, "Expected 18 API specialists");
    assert(packetSchema.$schema && Array.isArray(packetSchema.required), "evidence-packet.schema.json must be valid schema");

    const allAgents = [
      registry.coordinator,
      ...registry.governance,
      ...registry.domainLeads,
      ...registry.docSpecialists,
      ...registry.apiSpecialists
    ];
    assert(allAgents.length === 58, `Actual array count ${allAgents.length} !== 58`);

    const byId = new Map(allAgents.map((a) => [a.id, a]));
    assert(byId.size === 58, "Duplicate agent IDs found");

    // Bidirectional hierarchy check
    for (const agent of allAgents) {
      if (agent.id === registry.coordinator.id) {
        assert(agent.reportsTo === null, "Coordinator reportsTo must be null");
      } else {
        assert(agent.reportsTo && byId.has(agent.reportsTo), `${agent.id} has invalid reportsTo: ${agent.reportsTo}`);
        const manager = byId.get(agent.reportsTo);
        assert(
          Array.isArray(manager.manages) && manager.manages.includes(agent.id),
          `Manager ${manager.id} missing ${agent.id} in manages[]`
        );
      }
      for (const childId of agent.manages || []) {
        assert(byId.has(childId), `${agent.id} manages unknown ID ${childId}`);
        assert(byId.get(childId).reportsTo === agent.id, `${childId} reportsTo mismatch with ${agent.id}`);
      }
    }

    // 1:1 parity with CROWDSTRIKE_TOPICS & OFFICIAL_API_SECTIONS
    const docTopicIds = new Set(registry.docSpecialists.map((d) => d.topicId));
    for (const t of CROWDSTRIKE_TOPICS) {
      assert(docTopicIds.has(t.id), `Missing doc specialist for topic ${t.id}`);
    }
    const apiSectionIds = new Set(registry.apiSpecialists.map((a) => a.sectionId));
    for (const s of OFFICIAL_API_SECTIONS) {
      assert(apiSectionIds.has(s.id), `Missing API specialist for section ${s.id}`);
    }

    // Validate cross-stack dependency patterns reference real agents
    assert(Array.isArray(deps.patterns) && deps.patterns.length >= 10, "Expected >=10 cross-stack dependency patterns");
    for (const p of deps.patterns) {
      for (const lid of p.involvedLeads) {
        assert(byId.has(lid), `Pattern ${p.id} references unknown lead ${lid}`);
      }
      for (const sid of p.requiredSpecialists) {
        assert(byId.has(sid), `Pattern ${p.id} references unknown specialist ${sid}`);
      }
    }

    return {
      totalAgents: allAgents.length,
      crossStackPatterns: deps.patterns.length,
      referentialIntegrity: "OK"
    };
  });

  await withMcpClient({}, async (client) => {
    await runner.test("T3.2", "Cross-Stack Scenario A: Sensor Telemetry -> Falcon Onum -> Next-Gen SIEM -> CQL -> Fusion SOAR -> RTR & APIs", async () => {
      const pattern = deps.patterns.find((p) => p.id === "telemetry-pipeline-siem-soar-rtr-api");
      assert(pattern, "Scenario A pattern missing");

      const [evDoc, onumDoc, siemDoc, cqlDoc, soarDoc, epDoc, rtrSpec, alertSpec] = await Promise.all([
        callToolJson(client, "search_documentation", { query: "ProcessRollup2", topic_filter: "Sensor Events Search", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "pipeline Next-Gen SIEM", topic_filter: "Falcon Onum", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "correlation rule", topic_filter: "Next-Gen SIEM", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "groupBy", topic_filter: "CrowdStrike Query Language", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "Real Time Response workflow", topic_filter: "Fusion SOAR", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "Real Time Response", topic_filter: "Endpoint Security", page_size: 2 }),
        callToolJson(client, "get_api_endpoint_spec", { operation_id: "RTR_InitSession", include_related_docs: false }),
        callToolJson(client, "get_api_endpoint_spec", { operation_id: "PostCombinedAlertsV1", include_related_docs: false })
      ]);

      const packets = [
        {
          agentId: "spec-doc-sensor-events-search",
          role: "doc_specialist",
          topicOrSection: "Sensor Events Search",
          freshness: evDoc.freshness,
          findings: [{ claim: `Telemetry event ${evDoc.results[0].title}`, evidenceUrl: evDoc.results[0].url, sourceTool: "search_documentation" }],
          citations: [{ title: evDoc.results[0].title, url: evDoc.results[0].url, topicName: "Sensor Events Search" }],
          correlationKeys: ["event_simpleName", "aid", "cid"]
        },
        {
          agentId: "spec-doc-falcon-onum",
          role: "doc_specialist",
          topicOrSection: "Falcon Onum",
          freshness: onumDoc.freshness,
          findings: [{ claim: onumDoc.results[0].title, evidenceUrl: onumDoc.results[0].url, sourceTool: "search_documentation" }],
          citations: [{ title: onumDoc.results[0].title, url: onumDoc.results[0].url, topicName: "Falcon Onum" }],
          correlationKeys: ["repository", "sourcetype"]
        },
        {
          agentId: "spec-doc-next-gen-siem",
          role: "doc_specialist",
          topicOrSection: "Next-Gen SIEM",
          freshness: siemDoc.freshness,
          findings: [{ claim: siemDoc.results[0].title, evidenceUrl: siemDoc.results[0].url, sourceTool: "search_documentation" }],
          citations: [{ title: siemDoc.results[0].title, url: siemDoc.results[0].url, topicName: "Next-Gen SIEM" }],
          correlationKeys: ["alert_id", "aid"]
        },
        {
          agentId: "spec-doc-crowdstrike-query-language",
          role: "doc_specialist",
          topicOrSection: "CrowdStrike Query Language",
          freshness: cqlDoc.freshness,
          findings: [{ claim: cqlDoc.results[0].title, evidenceUrl: cqlDoc.results[0].url, sourceTool: "search_documentation" }],
          citations: [{ title: cqlDoc.results[0].title, url: cqlDoc.results[0].url, topicName: "CrowdStrike Query Language" }],
          correlationKeys: ["groupBy()"]
        },
        {
          agentId: "spec-doc-fusion-soar",
          role: "doc_specialist",
          topicOrSection: "Fusion SOAR",
          freshness: soarDoc.freshness,
          findings: [{ claim: soarDoc.results[0].title, evidenceUrl: soarDoc.results[0].url, sourceTool: "search_documentation" }],
          citations: [{ title: soarDoc.results[0].title, url: soarDoc.results[0].url, topicName: "Fusion SOAR" }],
          correlationKeys: ["aid", "RTR session_id"]
        },
        {
          agentId: "spec-doc-endpoint-security",
          role: "doc_specialist",
          topicOrSection: "Endpoint Security",
          freshness: epDoc.freshness,
          findings: [{ claim: epDoc.results[0].title, evidenceUrl: epDoc.results[0].url, sourceTool: "search_documentation" }],
          citations: [{ title: epDoc.results[0].title, url: epDoc.results[0].url, topicName: "Endpoint Security" }],
          correlationKeys: ["Response Policy", "aid"]
        },
        {
          agentId: "spec-api-endpoint-security-apis",
          role: "api_specialist",
          topicOrSection: "Endpoint Security APIs",
          freshness: rtrSpec.freshness,
          findings: [
            { claim: `RTR API ${rtrSpec.endpoint.operationId}`, evidenceUrl: rtrSpec.endpoint.swaggerUrl, sourceTool: "get_api_endpoint_spec" },
            { claim: `Alerts API ${alertSpec.endpoint.operationId}`, evidenceUrl: alertSpec.endpoint.swaggerUrl, sourceTool: "get_api_endpoint_spec" }
          ],
          apiEndpoints: [
            { operationId: rtrSpec.endpoint.operationId, method: rtrSpec.endpoint.method, path: rtrSpec.endpoint.path, fullEndpointUrl: rtrSpec.endpoint.fullEndpointUrl },
            { operationId: alertSpec.endpoint.operationId, method: alertSpec.endpoint.method, path: alertSpec.endpoint.path, fullEndpointUrl: alertSpec.endpoint.fullEndpointUrl }
          ],
          citations: [{ title: rtrSpec.endpoint.operationId, url: rtrSpec.endpoint.swaggerUrl }],
          correlationKeys: ["RTR_InitSession", "PostCombinedAlertsV1", "aid"]
        }
      ];

      for (const pkt of packets) {
        validateEvidencePacketShape(pkt, packetSchema);
      }

      return {
        patternId: pattern.id,
        packetsValidated: packets.length,
        correlationContractsCount: pattern.correlationContracts.length
      };
    });

    await runner.test("T3.3", "Cross-Stack Scenario B: Identity Protection -> DC Sensor Deployment -> Falcon Management -> Fusion SOAR -> Identity APIs", async () => {
      const pattern = deps.patterns.find((p) => p.id === "identity-dc-sensor-rbac-soar-api");
      assert(pattern, "Scenario B pattern missing");

      const [idDoc, dcDoc, mgmtDoc, soarDoc, idApi] = await Promise.all([
        callToolJson(client, "search_documentation", { query: "Domain Controller", topic_filter: "Identity Protection and MFA", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "Domain Controller", topic_filter: "Sensor Deployment and Maintenance", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "Host Groups RBAC", topic_filter: "Falcon Management", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "identity protection workflow", topic_filter: "Fusion SOAR", page_size: 2 }),
        callToolJson(client, "search_api_endpoints", { collection: "identity_protection", include_docs: false, limit: 3 })
      ]);

      assert(idDoc.totalResultsCount > 0, "Identity Protection search failed");
      assert(dcDoc.totalResultsCount > 0, "DC Sensor Deployment search failed");
      assert(mgmtDoc.totalResultsCount > 0, "Falcon Management search failed");
      assert(soarDoc.totalResultsCount > 0, "Fusion SOAR identity workflow search failed");
      assert(idApi.totalMatches > 0, "Identity Protection API search failed");

      return {
        patternId: pattern.id,
        modulesCorrelated: 5,
        identityApiEndpoints: idApi.totalMatches
      };
    });

    await runner.test("T3.4", "Cross-Stack Scenario C: Cloud Security K8s -> Falcon Operator Sensor -> Exposure Management -> Cloud Security APIs", async () => {
      const pattern = deps.patterns.find((p) => p.id === "cloud-k8s-operator-exposure-apis");
      assert(pattern, "Scenario C pattern missing");

      const [cloudDoc, sensorDoc, expDoc, cloudApi] = await Promise.all([
        callToolJson(client, "search_documentation", { query: "Kubernetes Falcon Operator", topic_filter: "Cloud Security", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "Falcon Operator", topic_filter: "Sensor Deployment and Maintenance", page_size: 2 }),
        callToolJson(client, "search_documentation", { query: "container vulnerability", topic_filter: "Exposure Management", page_size: 2 }),
        callToolJson(client, "search_api_endpoints", { collection: "kubernetes_protection", include_docs: false, limit: 3 })
      ]);

      assert(cloudDoc.totalResultsCount > 0, "Cloud Security K8s search failed");
      assert(sensorDoc.totalResultsCount > 0, "Falcon Operator sensor search failed");
      assert(expDoc.totalResultsCount > 0, "Exposure Management container vuln search failed");
      assert(cloudApi.totalMatches > 0, "kubernetes_protection API collection failed");

      return {
        patternId: pattern.id,
        modulesCorrelated: 4,
        k8sApiEndpoints: cloudApi.totalMatches
      };
    });
  });

  return runner.finish();
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isDirectRun) {
  const res = await runSuite3();
  console.log(`\nSuite 3 Result: ${res.passed}/${res.total} passed (${res.failed} failed) in ${res.durationMs}ms`);
  if (res.failed > 0) process.exit(1);
}
