import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function getSessionFilePath() {
  const baseDir = process.env.CROWDSTRIKE_MCP_HOME
    ? path.resolve(process.env.CROWDSTRIKE_MCP_HOME)
    : path.join(os.homedir(), ".crowdstrike-docs-mcp");
  return path.join(baseDir, "session.json");
}

function hasValidLocalSessionFile() {
  const sessionPath = getSessionFilePath();
  if (!fs.existsSync(sessionPath)) {
    return { ok: false, reason: `Session file not found at ${sessionPath}` };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(sessionPath, "utf-8"));
    if (parsed && typeof parsed.cookieHeader === "string" && parsed.cookieHeader.trim().length > 0) {
      return {
        ok: true,
        realmName: parsed.realmName || "us-1",
        updatedAt: parsed.updatedAt || null
      };
    }
    return { ok: false, reason: "session.json has empty cookieHeader" };
  } catch (err) {
    return { ok: false, reason: `Malformed session.json: ${err.message}` };
  }
}

let rawInput = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  rawInput += chunk;
});

process.stdin.on("end", () => {
  let payload = {};
  try {
    payload = rawInput.trim() ? JSON.parse(rawInput) : {};
  } catch {
    process.stdout.write(JSON.stringify({ decision: "allow" }));
    return;
  }

  const eventName = payload.hookEventName || "";

  if (eventName === "SessionStart") {
    const sess = hasValidLocalSessionFile();
    const statusNote = sess.ok
      ? `Local CrowdStrike session detected (realm=${sess.realmName}, updatedAt=${sess.updatedAt}). Confirm live validity via crowdstrike_auth_status before querying.`
      : `No active local CrowdStrike session (${sess.reason}). Run crowdstrike_auth_status / crowdstrike_login before querying docs.`;
    process.stdout.write(
      JSON.stringify({
        injectSteps: [
          {
            systemMessage: {
              systemMessage:
                `[CrowdStrike Auth & Freshness Guardian + Output Auditor Active] ${statusNote} ` +
                "All technical outputs referencing CrowdStrike docs or Swagger endpoints MUST pass verify_output_grounding before delivery."
            }
          }
        ]
      })
    );
    return;
  }

  if (eventName === "PreToolUse") {
    const toolName = payload.toolCall?.name || "";
    const args = payload.toolCall?.args || {};

    if (toolName !== "call_mcp_tool" || args.ServerName !== "crowdstrike-docs") {
      process.stdout.write(JSON.stringify({ decision: "allow" }));
      return;
    }

    const mcpTool = args.ToolName || "";
    if (
      mcpTool === "crowdstrike_auth_status" ||
      mcpTool === "crowdstrike_login" ||
      mcpTool.startsWith("support_")
    ) {
      process.stdout.write(JSON.stringify({ decision: "allow" }));
      return;
    }

    const sess = hasValidLocalSessionFile();
    if (sess.ok) {
      process.stdout.write(JSON.stringify({ decision: "allow" }));
    } else {
      process.stdout.write(
        JSON.stringify({
          decision: "deny",
          reason:
            `⚠️ [Auth & Freshness Guardian Hook] Blocked ${mcpTool}: ${sess.reason}. ` +
            "Execute crowdstrike_auth_status (and crowdstrike_login if unauthenticated) first to ensure fresh live data."
        })
      );
    }
    return;
  }

  process.stdout.write(JSON.stringify({}));
});
