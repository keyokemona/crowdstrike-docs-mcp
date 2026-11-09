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
import { SwaggerCatalogManager, resolveCloudEnvironment } from "./swagger.js";
import { SupportPortalClient } from "./supportClient.js";

const sessionManager = new SessionManager();
const client = new CrowdStrikeDocsClient(sessionManager);
const swaggerManager = new SwaggerCatalogManager();
const supportClient = new SupportPortalClient(sessionManager);

const server = new Server(
  {
    name: "crowdstrike-docs-mcp",
    version: "1.1.0"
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
          "Check if there is an active, valid SSO session for CrowdStrike Falcon Documentation (docs.crowdstrike.com) and return the authenticated user, cloud realm (us-1, us-2, us-3, eu-1, sa-1, us-gov-1, us-gov-2), instance-specific API Base URL, OAuth2 token URL, and Swagger specification URLs.",
        inputSchema: {
          type: "object",
          properties: {
            sync_from_chrome: {
              type: "boolean",
              description:
                "Whether to attempt syncing cookies from a running Chrome instance on port 9222 if local session is expired (default: true)."
            }
          }
        }
      },
      {
        name: "crowdstrike_login",
        description:
          "Open an interactive Google Chrome window with a persistent profile at https://docs.crowdstrike.com (or the cloud instance's Swagger login endpoint) so the user can sign in via SSO on their cloud instance (us-1, us-2, us-3, eu-1, us-gov-1, us-gov-2, sa-1), then automatically capture and persist the session cookies locally.",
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
            },
            open_swagger: {
              type: "boolean",
              description:
                "If true, opens the Falcon Console Swagger login page directly to capture CloudFront Swagger cookies in addition to Documentation SSO cookies (default: false)."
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
              description:
                "Search keywords or phrase (e.g., 'sensor update policy', 'ProcessRollup2', 'Falcon Onum pipeline', 'Fusion SOAR playbook')."
            },
            topic_filter: {
              type: "string",
              description:
                "Optional filter by one or more of the 30 official CrowdStrike topics (comma-separated if multiple, e.g., 'Sensor Deployment and Maintenance', 'Next-Gen SIEM', 'Falcon Onum', 'CrowdStrike APIs', 'Sensor Events Search')."
            },
            sub_category: {
              type: "string",
              description:
                "Optional hierarchical subcategory filter (e.g., 'Sensor Events|Windows', 'Sensor Events|Linux', 'Sensor Events|Kubernetes')."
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
          "Retrieve the full content of a CrowdStrike Falcon Documentation article/topic converted from HTML to clean GitHub-Flavored Markdown (preserving tables, code blocks, notes, and links), automatically adapted to the user's logged-in cloud instance (base API URL & Swagger URL), along with its metadata and child sub-topics.",
        inputSchema: {
          type: "object",
          properties: {
            map_id: {
              type: "string",
              description:
                "The Fluid Topics mapId (documentId) returned by search_documentation or list_documentation_topics."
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
              description:
                "Direct URL or prettyUrl of the article in docs.crowdstrike.com (e.g., 'https://docs.crowdstrike.com/r/en-US/iopiipqy/ea9b123c' or 'en-US/iopiipqy/ea9b123c'). Can be used instead of map_id + content_id."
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
              description:
                "Optional name, ID, or alias of one of the 30 official topics (e.g., 'Sensor Deployment and Maintenance', 'Next-Gen SIEM', 'Falcon Onum', 'CrowdStrike APIs', 'Endpoint Security') to retrieve its Table of Contents (TOC)."
            },
            max_depth: {
              type: "number",
              description:
                "Maximum depth of the Table of Contents tree to return when topic_name is specified (1-4, default: 2)."
            }
          }
        }
      },
      {
        name: "search_api_endpoints",
        description:
          "Search CrowdStrike Falcon REST API / Swagger endpoints dynamically tailored to the user's logged-in cloud instance (us-1, us-2, us-3, eu-1, sa-1, us-gov-1, us-gov-2). Searches across 2,000+ official Swagger operations (141 API collections) AND correlates with the 5,600+ API Reference articles in docs.crowdstrike.com.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description:
                "Keywords, endpoint path fragment, operationId, or feature (e.g., 'prevention policy', '/alerts/combined', 'QueryDevicesByFilter', 'real time response', 'ngsiem search', 'identity protection', 'custom ioa', 'oauth2')."
            },
            collection: {
              type: "string",
              description:
                "Optional API collection / service module filter (e.g., 'alerts', 'hosts', 'incidents', 'prevention_policies', 'real_time_response', 'ngsiem', 'workflows', 'identity_protection', 'spotlight_vulnerabilities', 'custom_ioa', 'ioc', 'sensor_update_policies'). Leave empty and omit query to list all 141 collections."
            },
            method: {
              type: "string",
              enum: ["GET", "POST", "PATCH", "PUT", "DELETE"],
              description: "Optional HTTP method filter."
            },
            include_docs: {
              type: "boolean",
              description:
                "Also query docs.crowdstrike.com (CrowdStrike APIs / API Reference) for conceptual guides and examples matching the query (default: true)."
            },
            include_deprecated: {
              type: "boolean",
              description: "Whether to include deprecated API endpoints in the results (default: false)."
            },
            cloud_instance: {
              type: "string",
              description:
                "Optional cloud instance override ('us-1', 'us-2', 'us-3', 'eu-1', 'sa-1', 'us-gov-1', 'us-gov-2'). Defaults automatically to the realmName of the active SSO session."
            },
            limit: {
              type: "number",
              description: "Maximum number of Swagger endpoints to return (1-50, default: 15)."
            }
          }
        }
      },
      {
        name: "get_api_endpoint_spec",
        description:
          "Retrieve the complete Swagger / OpenAPI specification for a specific CrowdStrike Falcon API endpoint (by operation_id or path + method), dynamically configured for the user's logged-in cloud instance. Returns the full endpoint URL, Swagger deep link, query/path/body parameters, FQL filter fields, JSON request body payload templates, ready-to-use code snippets (curl, Python FalconPy, TypeScript fetch), and correlated docs.crowdstrike.com API Reference articles.",
        inputSchema: {
          type: "object",
          properties: {
            operation_id: {
              type: "string",
              description:
                "Exact or partial Swagger operationId (e.g., 'PostCombinedAlertsV1', 'createPreventionPolicies', 'QueryDevicesByFilterScroll', 'RTR_InitSession', 'PerformGenericActionV1')."
            },
            path: {
              type: "string",
              description:
                "REST API endpoint path (e.g., '/alerts/combined/alerts/v1', '/policy/entities/prevention/v1', '/devices/queries/devices-scroll/v1'). Used if operation_id is not provided."
            },
            method: {
              type: "string",
              enum: ["GET", "POST", "PATCH", "PUT", "DELETE"],
              description: "HTTP method when looking up by path."
            },
            cloud_instance: {
              type: "string",
              description:
                "Optional cloud instance override ('us-1', 'us-2', 'us-3', 'eu-1', 'sa-1', 'us-gov-1', 'us-gov-2'). Defaults automatically to the realmName of the active SSO session."
            },
            include_related_docs: {
              type: "boolean",
              description:
                "Automatically search docs.crowdstrike.com for official API Reference articles documenting this endpoint (default: true)."
            }
          }
        }
      },
      {
        name: "support_auth_status",
        description:
          "Check if the user is authenticated in the CrowdStrike Support Portal / Customer Center (supportportal.crowdstrike.com) and return the authenticated user's name, active cases summary (open, closed, total), and current status.",
        inputSchema: {
          type: "object",
          properties: {}
        }
      },
      {
        name: "support_list_cases",
        description:
          "List support cases of the logged-in user from the CrowdStrike Support Portal (supportportal.crowdstrike.com). Allows filtering by status ('All', 'Open', 'New', 'Closed') and searching by keyword/case number.",
        inputSchema: {
          type: "object",
          properties: {
            status: {
              type: "string",
              enum: ["All", "Open", "New", "Closed"],
              description: "Filter cases by status (default: 'All'). 'Open' returns all active, non-closed cases."
            },
            search: {
              type: "string",
              description: "Optional keyword or case number search filter."
            }
          }
        }
      },
      {
        name: "support_get_case",
        description:
          "Retrieve complete details, status, priority, product area, metadata, and full chronological correspondence thread/history for a specific CrowdStrike support case (by case number e.g. '02474092' or Salesforce record Id).",
        inputSchema: {
          type: "object",
          properties: {
            case_id_or_number: {
              type: "string",
              description: "The support Case Number (e.g. '02474092') or Salesforce record Id (e.g. '500Ns00001EC3ZSIA1')."
            }
          },
          required: ["case_id_or_number"]
        }
      },
      {
        name: "support_search_kb",
        description:
          "Search the official CrowdStrike Support Knowledge Base on supportportal.crowdstrike.com (Tech Alerts, Release Notes, KBs, How-To Articles, and Q&A). Returns matched articles with titles, snippets, dates, and direct URLs.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Search keywords or question (e.g. 'Windows 11 23H2', 'CSWinDiag', 'Php2shell', 'Sensor Release Matrix')."
            },
            tab: {
              type: "string",
              enum: ["All", "Support Knowledge", "Product Documentation"],
              description: "Filter by content tab (default: 'All')."
            },
            limit: {
              type: "number",
              description: "Maximum number of results to return (default: 10)."
            }
          },
          required: ["query"]
        }
      },
      {
        name: "support_get_article",
        description:
          "Retrieve the full content of a CrowdStrike Support Portal article or Tech Alert (from supportportal.crowdstrike.com/s/article/...) converted into clean GitHub-Flavored Markdown, including Summary, Details, Impact, Solutions, and Metadata.",
        inputSchema: {
          type: "object",
          properties: {
            article_url_or_slug: {
              type: "string",
              description: "Full URL of the article (e.g. 'https://supportportal.crowdstrike.com/s/article/Tech-Alert-End-of-OS-Support-Windows-11-Version-23H2') or its article slug/Id."
            }
          },
          required: ["article_url_or_slug"]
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
      const stats = swaggerManager.getStats(status.realmName);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ...status,
                swaggerCatalog: {
                  totalEndpoints: stats.totalEndpoints,
                  productionEndpoints: stats.productionEndpoints,
                  deprecatedEndpoints: stats.deprecatedEndpoints,
                  totalCollections: stats.totalCollections
                }
              },
              null,
              2
            )
          }
        ]
      };
    }

    if (name === "crowdstrike_login") {
      const status = await sessionManager.interactiveLogin(
        params.timeout_seconds ?? 240,
        params.force_new_login ?? false,
        params.open_swagger ?? false
      );
      if (status.authenticated) {
        const saved = sessionManager.loadSavedSession();
        if (saved) {
          await swaggerManager.trySyncLiveSwaggerFromCloud(saved.cookieHeader, status.realmName);
        }
      }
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

    if (name === "search_api_endpoints") {
      const saved = sessionManager.loadSavedSession();
      const activeRealm = params.cloud_instance
        ? String(params.cloud_instance)
        : saved?.realmName || "us-1";
      const env = resolveCloudEnvironment(activeRealm);

      // If neither query nor collection is passed, return the overview of all 141 collections + cloud info
      if (!params.query && !params.collection) {
        const stats = swaggerManager.getStats(env.realm);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  cloudEnvironment: env,
                  authenticatedSessionRealm: saved?.realmName || null,
                  swaggerStats: stats
                },
                null,
                2
              )
            }
          ]
        };
      }

      const swaggerRes = swaggerManager.searchEndpoints({
        query: params.query ? String(params.query) : undefined,
        collection: params.collection ? String(params.collection) : undefined,
        method: params.method ? String(params.method) : undefined,
        includeDeprecated: Boolean(params.include_deprecated),
        realm: env.realm,
        limit: params.limit ? Number(params.limit) : 15
      });

      let documentationResults: any[] = [];
      const includeDocs = params.include_docs ?? true;
      if (includeDocs) {
        try {
          const docQuery = String(params.query || params.collection || "").trim();
          if (docQuery) {
            const docSearch = await client.searchDocumentation({
              query: docQuery,
              topic_filter: "CrowdStrike APIs",
              deliverable_type: "API Reference",
              page_size: 5,
              page: 1
            });
            documentationResults = docSearch.results;
          }
        } catch {
          // If docs session is not active, still return Swagger catalog results
        }
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                authenticatedSessionRealm: saved?.realmName || null,
                ...swaggerRes,
                relatedDocumentationArticles: documentationResults
              },
              null,
              2
            )
          }
        ]
      };
    }

    if (name === "get_api_endpoint_spec") {
      if (!params.operation_id && !params.path) {
        throw new Error(
          "Informe `operation_id` (ex.: 'PostCombinedAlertsV1') ou `path` (ex.: '/alerts/combined/alerts/v1')."
        );
      }
      const saved = sessionManager.loadSavedSession();
      const activeRealm = params.cloud_instance
        ? String(params.cloud_instance)
        : saved?.realmName || "us-1";
      const env = resolveCloudEnvironment(activeRealm);

      const spec = swaggerManager.getEndpointSpec({
        operationId: params.operation_id ? String(params.operation_id) : undefined,
        path: params.path ? String(params.path) : undefined,
        method: params.method ? String(params.method) : undefined,
        realm: env.realm
      });

      if (!spec) {
        throw new Error(
          `Endpoint não encontrado para operation_id="${params.operation_id || ""}" path="${params.path || ""}". Utilize search_api_endpoints para localizar o operationId ou path exato.`
        );
      }

      let relatedDocs: any[] = [];
      const includeRelatedDocs = params.include_related_docs ?? true;
      if (includeRelatedDocs) {
        try {
          const docSearch = await client.searchDocumentation({
            query: `${spec.endpoint.path} ${spec.endpoint.operationId}`,
            topic_filter: "CrowdStrike APIs",
            deliverable_type: "API Reference",
            page_size: 5,
            page: 1
          });
          relatedDocs = docSearch.results;
        } catch {
          // Non-fatal if offline
        }
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                authenticatedSessionRealm: saved?.realmName || null,
                ...spec,
                relatedDocumentationArticles: relatedDocs
              },
              null,
              2
            )
          }
        ]
      };
    }

    if (name === "support_auth_status") {
      const status = await supportClient.checkAuthStatus();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(status, null, 2)
          }
        ]
      };
    }

    if (name === "support_list_cases") {
      const result = await supportClient.listCases({
        status: params.status,
        search: params.search ? String(params.search) : undefined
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

    if (name === "support_get_case") {
      const result = await supportClient.getCase(String(params.case_id_or_number || ""));
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2)
          }
        ]
      };
    }

    if (name === "support_search_kb") {
      const result = await supportClient.searchKnowledgeBase(String(params.query || ""), {
        tab: params.tab,
        limit: params.limit ? Number(params.limit) : 10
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

    if (name === "support_get_article") {
      const result = await supportClient.getArticle(String(params.article_url_or_slug || ""));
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
