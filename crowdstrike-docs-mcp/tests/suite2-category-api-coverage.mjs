import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  assert,
  callToolJson,
  createSuiteRunner,
  runPool,
  withMcpClient
} from "./_test-helpers.mjs";
import { CROWDSTRIKE_TOPICS, OFFICIAL_API_SECTIONS, PORTAL_SOURCES } from "../dist/topics.js";

export async function runSuite2() {
  console.log("\n=== Suite 2: Full Category, Source & API/Swagger Coverage (ChromeDevTools Alignment) ===");
  const runner = createSuiteRunner("Suite 2: Full Category & API Coverage");

  await withMcpClient({}, async (client) => {
    await runner.test("T2.1", "Live portal taxonomy matches >40k docs, all 5 ft:sourceId sources, 3 deliverable types, and 13 Sensor Events subcategories (incl. esxi)", async () => {
      const overview = await callToolJson(client, "list_documentation_topics", {});
      assert(overview.totalOfficialTopics === 31, `Expected 31 official topics, got ${overview.totalOfficialTopics}`);
      const tax = overview.liveTaxonomy;
      assert(tax && tax.totalDocumentsInPortal > 40000, `Expected >40,000 live docs, got ${tax?.totalDocumentsInPortal}`);

      const liveSourceIds = new Set((tax.liveSources || []).map((s) => s.sourceId));
      for (const expectedSrc of PORTAL_SOURCES) {
        assert(liveSourceIds.has(expectedSrc.sourceId), `Missing live ft:sourceId: ${expectedSrc.sourceId}`);
      }

      const delTypes = new Set((tax.liveDeliverableTypes || []).map((d) => d.name));
      for (const dt of ["Product Documentation", "API Reference", "Release Notes"]) {
        assert(delTypes.has(dt), `Missing deliverable_type: ${dt}`);
      }

      const sensorCat = (tax.liveCategories || []).find((c) => c.name === "Sensor Events");
      assert(sensorCat && Array.isArray(sensorCat.childNodes), "Missing Sensor Events childNodes");
      const liveSensorChildren = new Set(sensorCat.childNodes.map((n) => n.name));
      assert(liveSensorChildren.has("Sensor Events|esxi"), "Live Sensor Events must contain Sensor Events|esxi");
      const topic28 = CROWDSTRIKE_TOPICS.find((t) => t.id === "sensor-events-search");
      assert(topic28.subCategories.length === 13, `Expected 13 Sensor Events subCategories, got ${topic28.subCategories.length}`);
      for (const sub of topic28.subCategories) {
        assert(liveSensorChildren.has(sub), `Subcategory ${sub} missing from live portal`);
      }

      return {
        totalDocumentsInPortal: tax.totalDocumentsInPortal,
        liveSourcesCount: liveSourceIds.size,
        sensorEventsSubCategories: topic28.subCategories.length
      };
    });

    await runner.test("T2.2", "All 31 official documentation topics pass live search (>0) and live TOC (>0), incl. Third-Party Integrations & CQL", async () => {
      const results = await runPool(CROWDSTRIKE_TOPICS, 5, async (topic) => {
        const [searchRes, tocRes] = await Promise.all([
          callToolJson(client, "search_documentation", {
            query: "",
            topic_filter: topic.name,
            page_size: 1
          }),
          callToolJson(client, "list_documentation_topics", {
            topic_name: topic.name,
            max_depth: 1
          })
        ]);
        return {
          number: topic.number,
          name: topic.name,
          searchCount: searchRes.totalResultsCount,
          tocRoots: tocRes.toc?.length || 0,
          cacheBypassed: searchRes.freshness?.cacheBypassed && tocRes.freshness?.cacheBypassed
        };
      });

      const failures = results.filter((r) => r.searchCount <= 0 || r.tocRoots <= 0 || !r.cacheBypassed);
      assert(
        failures.length === 0,
        `Topic sweep failures: ${JSON.stringify(failures)}`
      );

      const tpi = results.find((r) => r.name === "Third-Party Integrations");
      const cql = results.find((r) => r.name === "CrowdStrike Query Language");
      assert(tpi && tpi.searchCount > 200, `Third-Party Integrations expected >200 docs, got ${tpi?.searchCount}`);
      assert(cql && cql.searchCount > 2500, `CrowdStrike Query Language expected >2500 docs, got ${cql?.searchCount}`);

      return {
        topicsPassed: results.length,
        thirdPartyIntegrationsCount: tpi.searchCount,
        cqlCount: cql.searchCount
      };
    });

    await runner.test("T2.3", "ChromeDevTools Fluid Topics endpoints (get_page by URL/IDs, NGSIEM templates source_filter, Release Notes)", async () => {
      const pageByUrl = await callToolJson(client, "get_page", {
        url: "https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c"
      });
      assert(pageByUrl.markdown && pageByUrl.markdown.length > 100, "get_page by URL returned empty markdown");
      assert(pageByUrl.freshness?.cacheBypassed === true, "get_page must bypass cache");

      const pageByIds = await callToolJson(client, "get_page", {
        map_id: pageByUrl.mapId,
        content_id: pageByUrl.contentId
      });
      assert(pageByIds.title === pageByUrl.title, "get_page by map_id+content_id title mismatch");

      const templates = await callToolJson(client, "search_documentation", {
        query: "PowerShell",
        source_filter: "ngsiem_correlation_rule_templates",
        page_size: 3
      });
      assert(templates.totalResultsCount > 0 && templates.results.length > 0, "ngsiem_correlation_rule_templates filter returned 0");

      const relNotes = await callToolJson(client, "search_documentation", {
        query: "Sensor",
        deliverable_type: "Release Notes",
        page_size: 3
      });
      assert(relNotes.totalResultsCount > 500, `Expected >500 Release Notes, got ${relNotes.totalResultsCount}`);

      return {
        pageByUrlTitle: pageByUrl.title,
        templatesMatches: templates.totalResultsCount,
        releaseNotesMatches: relNotes.totalResultsCount
      };
    });

    await runner.test("T2.4", "All 18 CrowdStrike API sections & Swagger collections verified (zero duplicates + multi-cloud URLs)", async () => {
      const apiToc = await callToolJson(client, "list_documentation_topics", {
        topic_name: "CrowdStrike APIs",
        max_depth: 2
      });
      const liveChildren = apiToc.toc?.[0]?.children || [];
      assert(liveChildren.length === 18, `Expected 18 CrowdStrike APIs TOC sections, got ${liveChildren.length}`);

      const liveContentIds = new Set(liveChildren.map((c) => c.contentId));
      const liveUrlsByContentId = new Map(liveChildren.map((c) => [c.contentId, c.url]));
      for (const sec of OFFICIAL_API_SECTIONS) {
        assert(liveContentIds.has(sec.contentId), `API Section "${sec.name}" contentId missing in live TOC`);
        assert(
          liveUrlsByContentId.get(sec.contentId) === sec.url,
          `API Section "${sec.name}" URL mismatch: expected ${liveUrlsByContentId.get(sec.contentId)}, got ${sec.url}`
        );
      }

      const overview = await callToolJson(client, "search_api_endpoints", {});
      const cols = overview.swaggerStats?.collections || [];
      const hyphenatedCols = cols.filter((c) => c.collection.includes("-"));
      assert(
        hyphenatedCols.length === 0,
        `Found non-normalized hyphenated Swagger collections: ${hyphenatedCols.map((c) => c.collection).join(", ")}`
      );

      const representativeBySection = [
        "oauth2",
        "api_clients",
        "cloud_aws_registration",
        "agents",
        "intel",
        "data_protection_configuration",
        "alerts",
        "spotlight_vulnerabilities",
        "saas_security",
        "filevantage",
        "workflows",
        "identity_protection",
        "it_automation",
        "falcon_complete_dashboard",
        "ngsiem",
        "hosts",
        "sensor_download",
        "discover"
      ];

      const colResults = await runPool(representativeBySection, 6, async (col) => {
        const res = await callToolJson(client, "search_api_endpoints", {
          collection: col,
          include_docs: false,
          limit: 3
        });
        return { collection: col, totalMatches: res.totalMatches, firstOp: res.results?.[0]?.operationId };
      });
      const emptyCols = colResults.filter((r) => r.totalMatches <= 0);
      assert(emptyCols.length === 0, `Empty API collections: ${JSON.stringify(emptyCols)}`);

      // Multi-cloud endpoint URL resolution check
      const expectedHosts = {
        "us-1": "https://api.crowdstrike.com",
        "us-2": "https://api.us-2.crowdstrike.com",
        "eu-1": "https://api.eu-1.crowdstrike.com",
        "sa-1": "https://api.sa-1.crowdstrike.com",
        "us-gov-1": "https://api.laggar.gcw.crowdstrike.com"
      };
      for (const [realm, expectedBase] of Object.entries(expectedHosts)) {
        const spec = await callToolJson(client, "get_api_endpoint_spec", {
          operation_id: "PostCombinedAlertsV1",
          cloud_instance: realm,
          include_related_docs: false
        });
        assert(
          spec.endpoint.fullEndpointUrl.startsWith(expectedBase),
          `Realm ${realm} expected ${expectedBase}, got ${spec.endpoint.fullEndpointUrl}`
        );
        assert(spec.freshness?.cacheBypassed === true, "get_api_endpoint_spec must carry freshness");
      }

      return {
        apiSectionsVerified: OFFICIAL_API_SECTIONS.length,
        totalSwaggerEndpoints: overview.swaggerStats.totalEndpoints,
        totalNormalizedCollections: cols.length,
        representativeCollectionsTested: representativeBySection.length,
        realmsVerified: Object.keys(expectedHosts)
      };
    });

    await runner.test("T2.5", "sweep_category_solutions comprehensively sweeps Endpoint Security, Next-Gen SIEM, and Cloud Security", async () => {
      const targetTopics = ["Endpoint Security", "Next-Gen SIEM", "Cloud Security"];
      const summary = [];
      for (const tName of targetTopics) {
        const sweep = await callToolJson(client, "sweep_category_solutions", {
          topic_name: tName,
          max_toc_depth: 2,
          page_size: 4
        });
        assert(sweep.freshness?.cacheBypassed === true, `${tName} sweep must set cacheBypassed=true`);
        assert(Array.isArray(sweep.tocSolutions) && sweep.tocSolutions.length > 0, `${tName} must return TOC solutions`);
        assert(sweep.productDocumentation?.totalResultsCount > 0, `${tName} must return Product Docs`);
        assert(sweep.apiReferenceDocumentation?.totalResultsCount > 0, `${tName} must return API Reference`);
        assert(sweep.releaseNotes?.totalResultsCount > 0, `${tName} must return Release Notes`);
        assert(
          sweep.swaggerEndpointsSummary?.collections?.length > 0,
          `${tName} must return Swagger collections summary`
        );
        summary.push({
          topic: tName,
          tocChildren: sweep.tocSolutions[0]?.children?.length || sweep.tocSolutions.length,
          productDocs: sweep.productDocumentation.totalResultsCount,
          apiRef: sweep.apiReferenceDocumentation.totalResultsCount,
          releaseNotes: sweep.releaseNotes.totalResultsCount,
          swaggerCollections: sweep.swaggerEndpointsSummary.collections.length
        });
      }
      return summary;
    });
  });

  return runner.finish();
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isDirectRun) {
  const res = await runSuite2();
  console.log(`\nSuite 2 Result: ${res.passed}/${res.total} passed (${res.failed} failed) in ${res.durationMs}ms`);
  if (res.failed > 0) process.exit(1);
}
