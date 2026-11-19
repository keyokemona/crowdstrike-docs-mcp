import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import {
  MCP_ROOT,
  WORKSPACE_ROOT,
  assert,
  assertIncludes,
  callToolJson,
  callToolRaw,
  createSuiteRunner,
  withMcpClient
} from "./_test-helpers.mjs";
import { SessionManager } from "../dist/session.js";
import { SwaggerCatalogManager } from "../dist/swagger.js";

const execFileAsync = promisify(execFile);

function makeFakeCloudFrontPolicyCookie(epochSeconds) {
  const policyObj = {
    Statement: [
      {
        Resource: "https://assets.falcon.crowdstrike.com/support/api/*",
        Condition: { DateLessThan: { "AWS:EpochTime": epochSeconds } }
      }
    ]
  };
  const b64 = Buffer.from(JSON.stringify(policyObj), "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/=/g, "_")
    .replace(/\//g, "~");
  return `CloudFront-Key-Pair-Id=KFAKE12345; CloudFront-Signature=FAKE_SIG; CloudFront-Policy=${b64}`;
}

async function runHook(payload, envOverrides = {}) {
  const hookScript = path.join(WORKSPACE_ROOT, ".agents", "scripts", "auth-freshness-hook.mjs");
  const childEnv = { ...process.env, ...envOverrides };
  return new Promise((resolve, reject) => {
    const child = execFile("node", [hookScript], { env: childEnv }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(`Hook exited with error: ${err.message} | stderr: ${stderr}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout.trim()));
      } catch (parseErr) {
        reject(new Error(`Hook output invalid JSON: "${stdout}" (${parseErr.message})`));
      }
    });
    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

export async function runSuite1() {
  console.log("\n=== Suite 1: Auth & Freshness Guardian (SSO Gate + Zero Cache) ===");
  const runner = createSuiteRunner("Suite 1: Auth & Freshness Guardian");

  await runner.test("T1.1", "Empty CROWDSTRIKE_MCP_HOME blocks all 7 query/verify tools with CROWDSTRIKE_AUTH_REQUIRED", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cs-mcp-empty-"));
    try {
      return await withMcpClient({ CROWDSTRIKE_MCP_HOME: tmpDir }, async (client) => {
        const auth = await callToolJson(client, "crowdstrike_auth_status", { sync_from_chrome: false });
        assert(auth.authenticated === false, "Expected authenticated=false in empty home");
        assert(auth.freshnessMode === "live_verified", "Expected freshnessMode=live_verified");

        const gatedCalls = [
          ["search_documentation", { query: "sensor" }],
          ["get_page", { url: "https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c" }],
          ["list_documentation_topics", {}],
          ["sweep_category_solutions", { topic_name: "Endpoint Security" }],
          ["search_api_endpoints", { query: "alerts", collection: "alerts" }],
          ["get_api_endpoint_spec", { operation_id: "PostCombinedAlertsV1" }],
          ["verify_output_grounding", { topic_names: ["Endpoint Security"] }]
        ];

        for (const [toolName, toolArgs] of gatedCalls) {
          const res = await callToolRaw(client, toolName, toolArgs);
          assert(res.isError === true, `${toolName} must fail when unauthenticated`);
          assertIncludes(res.text, "CROWDSTRIKE_AUTH_REQUIRED", `${toolName} must emit CROWDSTRIKE_AUTH_REQUIRED`);
        }
        return { blockedToolsCount: gatedCalls.length };
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  await runner.test("T1.2", "Forged/expired session.json cookies are rejected live against docs.crowdstrike.com", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cs-mcp-forged-"));
    try {
      fs.writeFileSync(
        path.join(tmpDir, "session.json"),
        JSON.stringify({
          cookieHeader: "FT_SESSION=forged_invalid_token_12345; INGRESSCOOKIE=fake",
          realmName: "us-1",
          updatedAt: new Date().toISOString()
        }),
        "utf-8"
      );
      return await withMcpClient({ CROWDSTRIKE_MCP_HOME: tmpDir }, async (client) => {
        const auth = await callToolJson(client, "crowdstrike_auth_status", { sync_from_chrome: false });
        assert(auth.authenticated === false, "Forged cookie must NOT pass live verification");
        const searchRes = await callToolRaw(client, "search_documentation", { query: "sensor" });
        assert(searchRes.isError === true, "search_documentation must reject forged cookie");
        assertIncludes(searchRes.text, "CROWDSTRIKE_AUTH_REQUIRED", "Must throw auth required");
        return { forgedRejected: true };
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  await runner.test("T1.3", "CloudFront-Policy expiry parser accurately flags expired vs active Swagger cookies", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cs-mcp-cf-"));
    const prevHome = process.env.CROWDSTRIKE_MCP_HOME;
    process.env.CROWDSTRIKE_MCP_HOME = tmpDir;
    try {
      const sm = new SessionManager();
      const sw = new SwaggerCatalogManager();
      const expiredCookie = makeFakeCloudFrontPolicyCookie(Math.floor(Date.now() / 1000) - 3600);
      const validCookie = makeFakeCloudFrontPolicyCookie(Math.floor(Date.now() / 1000) + 3600);
      const missingPolicyCookie = "CloudFront-Key-Pair-Id=KFAKE; CloudFront-Signature=FAKE";

      const expInfo = sm.inspectSwaggerCloudFrontCookies(expiredCookie);
      assert(expInfo.present === true && expInfo.expired === true && expInfo.active === false, "Expired policy must be inactive");
      assert(sm.hasSwaggerCloudFrontCookies(expiredCookie) === false, "SessionManager must reject expired CF cookie");
      assert(sw.hasCloudFrontCookies(expiredCookie) === false, "SwaggerCatalogManager must reject expired CF cookie");

      const valInfo = sm.inspectSwaggerCloudFrontCookies(validCookie);
      assert(valInfo.present === true && valInfo.expired === false && valInfo.active === true, "Future policy must be active");
      assert(sw.hasCloudFrontCookies(validCookie) === true, "SwaggerCatalogManager must accept future CF cookie");

      assert(sm.hasSwaggerCloudFrontCookies(missingPolicyCookie) === false, "Cookie without CloudFront-Policy must not falsely report active");
      return { expiredAt: expInfo.expiresAt, validAt: valInfo.expiresAt };
    } finally {
      if (prevHome === undefined) delete process.env.CROWDSTRIKE_MCP_HOME;
      else process.env.CROWDSTRIKE_MCP_HOME = prevHome;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  await runner.test("T1.4", "Live crowdstrike_auth_status verifies active SSO session and truthful CloudFront status", async () => {
    return await withMcpClient({}, async (client) => {
      const auth = await callToolJson(client, "crowdstrike_auth_status", { sync_from_chrome: false });
      assert(auth.authenticated === true, `Expected live authenticated=true, got: ${auth.message}`);
      assert(typeof auth.realmName === "string" && auth.realmName.length > 0, "realmName must be present");
      assert(auth.freshnessMode === "live_verified", "freshnessMode must be live_verified");
      const ageMs = Date.now() - Date.parse(auth.verifiedAt);
      assert(ageMs >= -5000 && ageMs < 15000, `verifiedAt must be recent, age=${ageMs}ms`);
      assert(typeof auth.swaggerCloudFrontCookiesActive === "boolean", "swaggerCloudFrontCookiesActive must be boolean");
      assert(auth.swaggerCatalog?.totalEndpoints > 2000, "Swagger catalog must be loaded");
      return {
        realmName: auth.realmName,
        user: auth.displayName || auth.userEmail,
        swaggerCloudFrontCookiesActive: auth.swaggerCloudFrontCookiesActive,
        swaggerCloudFrontExpiresAt: auth.swaggerCloudFrontExpiresAt || null
      };
    });
  });

  await runner.test("T1.5", "Zero-cache freshness proof: sequential TOC and search calls produce cacheBypassed=true and increasing timestamps", async () => {
    return await withMcpClient({}, async (client) => {
      const toc1 = await callToolJson(client, "list_documentation_topics", {
        topic_name: "Endpoint Security",
        max_depth: 1
      });
      await new Promise((r) => setTimeout(r, 30));
      const toc2 = await callToolJson(client, "list_documentation_topics", {
        topic_name: "Endpoint Security",
        max_depth: 1
      });
      assert(toc1.freshness?.cacheBypassed === true && toc2.freshness?.cacheBypassed === true, "TOC freshness.cacheBypassed must be true");
      assert(
        Date.parse(toc2.freshness.fetchedAt) > Date.parse(toc1.freshness.fetchedAt),
        `TOC fetchedAt must increase on sequential calls (${toc1.freshness.fetchedAt} vs ${toc2.freshness.fetchedAt})`
      );

      const s1 = await callToolJson(client, "search_documentation", {
        query: "ProcessRollup2",
        topic_filter: "Sensor Events Search",
        page_size: 1
      });
      await new Promise((r) => setTimeout(r, 30));
      const s2 = await callToolJson(client, "search_documentation", {
        query: "ProcessRollup2",
        topic_filter: "Sensor Events Search",
        page_size: 1
      });
      assert(s1.freshness?.cacheBypassed === true && s2.freshness?.cacheBypassed === true, "Search freshness.cacheBypassed must be true");
      assert(
        Date.parse(s2.freshness.fetchedAt) > Date.parse(s1.freshness.fetchedAt),
        "Search fetchedAt must strictly increase"
      );
      return {
        tocDeltaMs: Date.parse(toc2.freshness.fetchedAt) - Date.parse(toc1.freshness.fetchedAt),
        searchDeltaMs: Date.parse(s2.freshness.fetchedAt) - Date.parse(s1.freshness.fetchedAt)
      };
    });
  });

  await runner.test("T1.6", "Antigravity Auth & Freshness Hook enforces session presence on PreToolUse & SessionStart", async () => {
    const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), "cs-hook-empty-"));
    const validDir = fs.mkdtempSync(path.join(os.tmpdir(), "cs-hook-valid-"));
    try {
      fs.writeFileSync(
        path.join(validDir, "session.json"),
        JSON.stringify({ cookieHeader: "FT_SESSION=abc", realmName: "us-1", updatedAt: new Date().toISOString() }),
        "utf-8"
      );

      const startOut = await runHook({ hookEventName: "SessionStart" }, { CROWDSTRIKE_MCP_HOME: validDir });
      assert(Array.isArray(startOut.injectSteps) && startOut.injectSteps.length > 0, "SessionStart must inject system message");

      const otherToolOut = await runHook({
        hookEventName: "PreToolUse",
        toolCall: { name: "call_mcp_tool", args: { ServerName: "ms-learn", ToolName: "microsoft_docs_search" } }
      }, { CROWDSTRIKE_MCP_HOME: emptyDir });
      assert(otherToolOut.decision === "allow", "Hook must pass through unrelated MCP servers");

      const authStatusAllowed = await runHook({
        hookEventName: "PreToolUse",
        toolCall: { name: "call_mcp_tool", args: { ServerName: "crowdstrike-docs", ToolName: "crowdstrike_auth_status" } }
      }, { CROWDSTRIKE_MCP_HOME: emptyDir });
      assert(authStatusAllowed.decision === "allow", "Hook must allow crowdstrike_auth_status even without session");

      const denyWithoutSess = await runHook({
        hookEventName: "PreToolUse",
        toolCall: { name: "call_mcp_tool", args: { ServerName: "crowdstrike-docs", ToolName: "search_documentation" } }
      }, { CROWDSTRIKE_MCP_HOME: emptyDir });
      assert(denyWithoutSess.decision === "deny", "Hook must deny search_documentation when session.json is missing");

      const allowWithSess = await runHook({
        hookEventName: "PreToolUse",
        toolCall: { name: "call_mcp_tool", args: { ServerName: "crowdstrike-docs", ToolName: "search_documentation" } }
      }, { CROWDSTRIKE_MCP_HOME: validDir });
      assert(allowWithSess.decision === "allow", "Hook must allow search_documentation when valid session.json exists");

      return { hookAssertions: 5 };
    } finally {
      fs.rmSync(emptyDir, { recursive: true, force: true });
      fs.rmSync(validDir, { recursive: true, force: true });
    }
  });

  await runner.test("T1.7", "Support Portal client removes hardcoded user names, disables CDP cache, and guards /s/login/ redirects", async () => {
    const compiledSupport = fs.readFileSync(path.join(MCP_ROOT, "dist", "supportClient.js"), "utf-8");
    assert(!compiledSupport.includes("Lucas Rizzardi"), "dist/supportClient.js must not contain hardcoded user name");
    assertIncludes(compiledSupport, "Network.setCacheDisabled", "Must disable Chrome network cache via CDP");
    assertIncludes(compiledSupport, "__authRequired", "Must detect /s/login/ redirect immediately");
    assertIncludes(compiledSupport, "cacheBypassed: true", "Support Portal responses must carry freshness metadata");
    return { verifiedInDistSupportClient: true };
  });

  return runner.finish();
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isDirectRun) {
  const res = await runSuite1();
  console.log(`\nSuite 1 Result: ${res.passed}/${res.total} passed (${res.failed} failed) in ${res.durationMs}ms`);
  if (res.failed > 0) process.exit(1);
}
