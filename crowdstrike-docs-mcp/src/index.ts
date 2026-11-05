#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import { SessionManager } from "./session.js";
import { CrowdStrikeDocsClient } from "./client.js";
import { CROWDSTRIKE_TOPICS } from "./topics.js";

const sessionManager = new SessionManager();
const client = new CrowdStrikeDocsClient(sessionManager);

const server = new Server(
  {
    name: "crowdstrike-docs-mcp",
    version: "1.0.0"
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

const topicNamesList = CROWDSTRIKE_TOPICS.map((t) => t.name).join(", ");

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "crowdstrike_auth_status",
        description:
          "Check if there is an active, valid SSO session for CrowdStrike Falcon Documentation (docs.crowdstrike.com) and return the authenticated user and cloud realm (us-1, us-2, eu-1, etc.). Automatically syncs cookies from an active Chrome debugging session if available.",
        inputSchema: {
          type: "object",
          properties: {
            sync_from_chrome: {
              type: "boolean",
              description: "Whether to attempt syncing cookies from a running Chrome instance on port 9222 if local session is expired (default: true)."
            }
          }
        }
      },
      {
        name: "crowdstrike_login",
        description:
          "Open an interactive Google Chrome window with a persistent profile at https://docs.crowdstrike.com so the user can sign in via SSO on their cloud instance (us-1, us-2, us-3, eu-1, us-gov-1, us-gov-2, sa-1), then automatically capture and persist the session cookies locally.",
        inputSchema: {
          type: "object",
          properties: {
            timeout_seconds: {
              type: "number",
              description: "Maximum time in seconds to wait for the user to complete SSO login (default: 240)."
            },
            force_new_login: {
              type: "boolean",
              description: "Force waiting for a fresh login even if an existing session is valid (default: false)."
            }
          }
        }
      },
      {
        name: "search_documentation",
        description: `Search the official CrowdStrike Falcon Documentation (Fluid Topics API). Supports scoping by any of the 30 official topics (${topicNamesList}), sub-categories (e.g. 'Sensor Events|Windows'), or deliverable types ('Product Documentation', 'API Reference', 'Release Notes').`,
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Search keywords or phrase (e.g., 'sensor update policy', 'ProcessRollup2', 'Falcon Onum pipeline', 'Fusion SOAR playbook')."
            },
            topic_filter: {
              type: "string",
              description: "Optional filter by one or more of the 30 official CrowdStrike topics (comma-separated if multiple, e.g., 'Sensor Deployment and Maintenance', 'Next-Gen SIEM', 'Falcon Onum', 'Sensor Events Search')."
            },
            sub_category: {
              type: "string",
              description: "Optional hierarchical subcategory filter (e.g., 'Sensor Events|Windows', 'Sensor Events|Linux', 'Sensor Events|Kubernetes')."
            },
            deliverable_type: {
              type: "string",
              enum: ["Product Documentation", "API Reference", "Release Notes"],
              description: "Optional filter by deliverable type."
            },
            page_size: {
              type: "number",
              description: "Number of results per page (1-50, default: 10)."
            },
            page: {
              type: "number",
              description: "Page number (1-based, default: 1)."
            }
          },
          required: ["query"]
        }
      },
      {
        name: "get_page",
        description:
          "Retrieve the full content of a CrowdStrike Falcon Documentation article/topic converted from HTML to clean GitHub-Flavored Markdown (preserving tables, code blocks, notes, and links), along with its metadata and child sub-topics.",
        inputSchema: {
          type: "object",
          properties: {
            map_id: {
              type: "string",
              description: "The Fluid Topics mapId (documentId) returned by search_documentation or list_documentation_topics."
            },
            content_id: {
              type: "string",
              description: "The Fluid Topics contentId of the specific article/topic."
            },
            toc_id: {
              type: "string",
              description: "Optional tocId if content_id is not yet resolved."
            },
            url: {
              type: "string",
              description: "Direct URL or prettyUrl of the article in docs.crowdstrike.com (e.g., 'https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c' or 'en-US/iopiipqy/ea9b123c'). Can be used instead of map_id + content_id."
            }
          }
        }
      },
      {
        name: "list_documentation_topics",
        description:
          "List all 30 official CrowdStrike Falcon Documentation topics with their mapIds, category filters, domain groups, and URLs — OR, when `topic_name` is provided, fetch the hierarchical Table of Contents (TOC) tree for that specific topic.",
        inputSchema: {
          type: "object",
          properties: {
            topic_name: {
              type: "string",
              description: "Optional name, ID, or alias of one of the 30 official topics (e.g., 'Sensor Deployment and Maintenance', 'Next-Gen SIEM', 'Falcon Onum', 'Endpoint Security') to retrieve its Table of Contents (TOC)."
            },
            max_depth: {
              type: "number",
              description: "Maximum depth of the Table of Contents tree to return when topic_name is specified (1-4, default: 2)."
            }
          }
        }
      }
    ]
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const params = (args || {}) as Record<string, any>;

  try {
    if (name === "crowdstrike_auth_status") {
      const status = await sessionManager.checkAuthStatus(params.sync_from_chrome ?? true);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(status, null, 2)
          }
        ]
      };
    }

    if (name === "crowdstrike_login") {
      const status = await sessionManager.interactiveLogin(
        params.timeout_seconds ?? 240,
        params.force_new_login ?? false
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(status, null, 2)
          }
        ]
      };
    }

    if (name === "search_documentation") {
      const result = await client.searchDocumentation({
        query: String(params.query || ""),
        topic_filter: params.topic_filter ? String(params.topic_filter) : undefined,
        sub_category: params.sub_category ? String(params.sub_category) : undefined,
        deliverable_type: params.deliverable_type ? String(params.deliverable_type) : undefined,
        page_size: params.page_size ? Number(params.page_size) : 10,
        page: params.page ? Number(params.page) : 1
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2)
          }
        ]
      };
    }

    if (name === "get_page") {
      const page = await client.getPage({
        map_id: params.map_id ? String(params.map_id) : undefined,
        content_id: params.content_id ? String(params.content_id) : undefined,
        toc_id: params.toc_id ? String(params.toc_id) : undefined,
        url: params.url ? String(params.url) : undefined
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(page, null, 2)
          }
        ]
      };
    }

    if (name === "list_documentation_topics") {
      const result = await client.listDocumentationTopics({
        topic_name: params.topic_name ? String(params.topic_name) : undefined,
        max_depth: params.max_depth ? Number(params.max_depth) : 2
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2)
          }
        ]
      };
    }

    throw new Error(`Unknown tool: ${name}`);
  } catch (error: any) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Error executing ${name}: ${error?.message || String(error)}`
        }
      ]
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal error in crowdstrike-docs-mcp:", err);
  process.exit(1);
});
