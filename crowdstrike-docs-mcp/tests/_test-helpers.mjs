import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const MCP_ROOT = path.resolve(__dirname, "..");
export const WORKSPACE_ROOT = path.resolve(MCP_ROOT, "..");
export const SERVER_SCRIPT = path.resolve(MCP_ROOT, "dist", "index.js");

export function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export function assertIncludes(haystack, needle, message) {
  const s = String(haystack ?? "");
  if (!s.includes(needle)) {
    throw new Error(`Assertion failed: ${message} (expected "${needle}" in "${s.slice(0, 220)}")`);
  }
}

export async function withMcpClient(envOverrides, fn) {
  const env = { ...process.env, ...(envOverrides || {}) };
  const transport = new StdioClientTransport({
    command: "node",
    args: [SERVER_SCRIPT],
    env
  });
  const client = new Client({ name: "crowdstrike-audit-suite", version: "2.0.0" }, { capabilities: {} });
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

export async function callToolRaw(client, name, args = {}) {
  const res = await client.callTool({ name, arguments: args });
  const text = res?.content?.[0]?.text || "";
  return {
    isError: Boolean(res?.isError),
    text
  };
}

export async function callToolJson(client, name, args = {}) {
  const res = await callToolRaw(client, name, args);
  if (res.isError) {
    throw new Error(`Tool ${name} returned error: ${res.text}`);
  }
  return JSON.parse(res.text);
}

export async function runPool(items, concurrency, fn) {
  const out = new Array(items.length);
  let idx = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (idx < items.length) {
        const current = idx++;
        out[current] = await fn(items[current], current);
      }
    })
  );
  return out;
}

export function createSuiteRunner(suiteName) {
  const tests = [];
  let passed = 0;
  let failed = 0;
  const suiteStart = Date.now();

  async function test(id, title, fn) {
    const start = Date.now();
    try {
      const details = await fn();
      const durationMs = Date.now() - start;
      passed++;
      tests.push({ id, title, status: "PASS", durationMs, details: details ?? null });
      console.log(`  [PASS] ${id}: ${title} (${durationMs}ms)`);
    } catch (err) {
      const durationMs = Date.now() - start;
      failed++;
      const errorMsg = err?.message || String(err);
      tests.push({ id, title, status: "FAIL", durationMs, error: errorMsg });
      console.error(`  [FAIL] ${id}: ${title} (${durationMs}ms) -> ${errorMsg}`);
    }
  }

  function finish() {
    const durationMs = Date.now() - suiteStart;
    return {
      suiteName,
      total: passed + failed,
      passed,
      failed,
      durationMs,
      tests
    };
  }

  return { test, finish };
}
