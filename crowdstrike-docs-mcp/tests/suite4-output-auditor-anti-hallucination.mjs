import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  assert,
  callToolJson,
  createSuiteRunner,
  withMcpClient
} from "./_test-helpers.mjs";

export async function runSuite4() {
  console.log("\n=== Suite 4: Output Auditor & Anti-Hallucination Grounding Gate ===");
  const runner = createSuiteRunner("Suite 4: Output Auditor Anti-Hallucination");

  await withMcpClient({}, async (client) => {
    const auth = await callToolJson(client, "crowdstrike_auth_status", { sync_from_chrome: false });
    const activeBaseUrl = auth.cloudEnvironment?.apiBaseUrl || "https://api.crowdstrike.com";
    const activeRealm = auth.realmName || "us-1";

    // Grab a real live article URL via search_documentation to test URL grounding
    const liveSearch = await callToolJson(client, "search_documentation", {
      query: "Sensor Update Policies",
      topic_filter: "Sensor Deployment and Maintenance",
      page_size: 2
    });
    const realArticleUrl = liveSearch.results[0]?.url || "https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c";

    await runner.test("T4.1", "Grounded output (real URLs, real endpoints on active realm, real topics, real terms) passes with score 100", async () => {
      const audit = await callToolJson(client, "verify_output_grounding", {
        urls: [
          "https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c",
          "https://docs.crowdstrike.com/r/en-US/kgsgkjd3/a5c4c449",
          realArticleUrl
        ],
        api_endpoints: [
          {
            operation_id: "PostCombinedAlertsV1",
            method: "POST",
            path: "/alerts/combined/alerts/v1",
            full_url: `${activeBaseUrl}/alerts/combined/alerts/v1`
          },
          {
            operation_id: "PerformActionV2",
            method: "POST",
            path: "/devices/entities/devices-actions/v2",
            full_url: `${activeBaseUrl}/devices/entities/devices-actions/v2`
          }
        ],
        topic_names: [
          "Endpoint Security",
          "Sensor Deployment and Maintenance",
          "Next-Gen SIEM",
          "CrowdStrike Query Language",
          "Third-Party Integrations"
        ],
        technical_claims: [
          { term: "ProcessRollup2", topic_filter: "Sensor Events Search" },
          { term: "Sensor Update Policies", topic_filter: "Sensor Deployment and Maintenance" }
        ],
        cloud_instance: activeRealm
      });

      assert(audit.verdict === "PASS", `Expected PASS, got ${audit.verdict}: ${JSON.stringify(audit.checks)}`);
      assert(audit.groundingScore === 100, `Expected score 100, got ${audit.groundingScore}`);
      assert(audit.summary.failedChecks === 0, "Expected 0 failed checks");
      return {
        verdict: audit.verdict,
        groundingScore: audit.groundingScore,
        totalChecks: audit.summary.totalChecks
      };
    });

    await runner.test("T4.2", "Detects fabricated docs.crowdstrike.com URL (strict live verification without fuzzy fallback)", async () => {
      const audit = await callToolJson(client, "verify_output_grounding", {
        urls: [
          "https://docs.crowdstrike.com/r/en-US/fake1234/deadbeef"
        ],
        cloud_instance: activeRealm
      });

      assert(audit.verdict === "FAIL_HALLUCINATION_DETECTED", `Expected FAIL_HALLUCINATION_DETECTED, got ${audit.verdict}`);
      assert(audit.checks.urls[0].exists === false, "Fake URL must return exists=false");
      assert(audit.summary.failedChecks === 1, "Expected 1 failed check");
      return { verdict: audit.verdict, reason: audit.checks.urls[0].reason };
    });

    await runner.test("T4.3", "Detects fabricated Swagger endpoint and wrong HTTP verb on valid endpoint", async () => {
      const audit = await callToolJson(client, "verify_output_grounding", {
        api_endpoints: [
          {
            operation_id: "FakeListAlertsV99",
            method: "GET",
            path: "/alerts/v99/fake-list"
          },
          {
            operation_id: "PostCombinedAlertsV1",
            method: "GET",
            path: "/alerts/combined/alerts/v1"
          }
        ],
        cloud_instance: activeRealm
      });

      assert(audit.verdict === "FAIL_HALLUCINATION_DETECTED", `Expected FAIL_HALLUCINATION_DETECTED, got ${audit.verdict}`);
      assert(audit.checks.apiEndpoints[0].exists === false, "Fabricated endpoint must have exists=false");
      assert(audit.checks.apiEndpoints[1].methodMatches === false, "GET on POST-only endpoint must have methodMatches=false");
      assert(audit.summary.failedChecks === 2, `Expected 2 failed checks, got ${audit.summary.failedChecks}`);
      return {
        verdict: audit.verdict,
        fakeErrors: audit.checks.apiEndpoints[0].errors,
        methodErrors: audit.checks.apiEndpoints[1].errors
      };
    });

    await runner.test("T4.4", "Detects cloud realm host mismatch (US-1 host in EU-1 context) and deprecated Swagger endpoint", async () => {
      const realmMismatchAudit = await callToolJson(client, "verify_output_grounding", {
        api_endpoints: [
          {
            operation_id: "PostCombinedAlertsV1",
            method: "POST",
            path: "/alerts/combined/alerts/v1",
            full_url: "https://api.crowdstrike.com/alerts/combined/alerts/v1"
          }
        ],
        cloud_instance: "eu-1"
      });
      assert(realmMismatchAudit.verdict === "FAIL_HALLUCINATION_DETECTED", "Cloud host mismatch must fail");
      assert(realmMismatchAudit.checks.apiEndpoints[0].cloudHostMatches === false, "Must flag cloudHostMatches=false");

      const deprecatedAudit = await callToolJson(client, "verify_output_grounding", {
        api_endpoints: [
          {
            operation_id: "PostAggregatesAlertsV1",
            method: "POST",
            path: "/alerts/aggregates/alerts/v1",
            full_url: `${activeBaseUrl}/alerts/aggregates/alerts/v1`
          }
        ],
        cloud_instance: activeRealm
      });
      assert(deprecatedAudit.verdict === "NEEDS_REVISION", `Expected NEEDS_REVISION for deprecated endpoint, got ${deprecatedAudit.verdict}`);
      assert(deprecatedAudit.checks.apiEndpoints[0].deprecated === true, "Must flag deprecated=true");
      assert(deprecatedAudit.summary.warningsCount >= 1, "Must include deprecation warning");

      return {
        realmMismatchVerdict: realmMismatchAudit.verdict,
        deprecatedVerdict: deprecatedAudit.verdict,
        deprecatedWarning: deprecatedAudit.checks.apiEndpoints[0].warnings[0]
      };
    });

    await runner.test("T4.5", "Detects hallucinated official topic name and fabricated Falcon product feature", async () => {
      const audit = await callToolJson(client, "verify_output_grounding", {
        topic_names: ["Falcon Platform Architecture"],
        technical_claims: [
          { term: "Falcon Quantum HyperShield 9000", topic_filter: "Endpoint Security" }
        ],
        cloud_instance: activeRealm
      });

      assert(audit.verdict === "FAIL_HALLUCINATION_DETECTED", `Expected FAIL_HALLUCINATION_DETECTED, got ${audit.verdict}`);
      assert(audit.checks.topicNames[0].exists === false, "Hallucinated topic name must return exists=false");
      assert(audit.checks.technicalClaims[0].grounded === false, "Fabricated product feature must return grounded=false");
      assert(audit.summary.failedChecks === 2, "Expected 2 failed checks");
      return {
        verdict: audit.verdict,
        topicReason: audit.checks.topicNames[0].reason,
        claimReason: audit.checks.technicalClaims[0].reason
      };
    });
  });

  return runner.finish();
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isDirectRun) {
  const res = await runSuite4();
  console.log(`\nSuite 4 Result: ${res.passed}/${res.total} passed (${res.failed} failed) in ${res.durationMs}ms`);
  if (res.failed > 0) process.exit(1);
}
