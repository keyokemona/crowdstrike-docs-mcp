import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSuite1 } from "./suite1-auth-freshness.mjs";
import { runSuite2 } from "./suite2-category-api-coverage.mjs";
import { runSuite3 } from "./suite3-multi-agent-org-correlation.mjs";
import { runSuite4 } from "./suite4-output-auditor-anti-hallucination.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const startedAt = new Date().toISOString();
  console.log("=================================================================");
  console.log("  CrowdStrike Docs MCP Server — 4-Scenario Audit & Test Battery  ");
  console.log("=================================================================");

  const suites = [];
  suites.push(await runSuite1());
  suites.push(await runSuite2());
  suites.push(await runSuite3());
  suites.push(await runSuite4());

  const totalTests = suites.reduce((a, s) => a + s.total, 0);
  const totalPassed = suites.reduce((a, s) => a + s.passed, 0);
  const totalFailed = suites.reduce((a, s) => a + s.failed, 0);
  const totalDurationMs = suites.reduce((a, s) => a + s.durationMs, 0);

  console.log("\n=================================================================");
  console.log("  AUDIT SUMMARY");
  console.log("=================================================================");
  for (const s of suites) {
    const status = s.failed === 0 ? "PASS" : "FAIL";
    console.log(
      `  [${status}] ${s.suiteName.padEnd(50)} ${s.passed}/${s.total} passed (${s.durationMs}ms)`
    );
  }
  console.log("-----------------------------------------------------------------");
  console.log(
    `  TOTAL: ${totalPassed}/${totalTests} passed | ${totalFailed} failed | Duration: ${totalDurationMs}ms`
  );
  console.log("=================================================================\n");

  const reportObj = {
    executedAt: startedAt,
    completedAt: new Date().toISOString(),
    overallStatus: totalFailed === 0 ? "PASS" : "FAIL",
    summary: {
      totalSuites: suites.length,
      totalTests,
      totalPassed,
      totalFailed,
      totalDurationMs
    },
    suites
  };

  const outPath = path.join(__dirname, "last-audit-results.json");
  fs.writeFileSync(outPath, JSON.stringify(reportObj, null, 2), "utf-8");
  console.log(`Audit JSON written to: ${outPath}`);

  if (totalFailed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error running audit suites:", err);
  process.exit(1);
});
