#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import { SessionManager } from "./session.js";
import { CrowdStrikeDocsClient } from "./client.js";
import { CROWDSTRIKE_TOPICS, PORTAL_SOURCES } from "./topics.js";
import { SwaggerCatalogManager, resolveCloudEnvironment } from "./swagger.js";
import { SupportPortalClient } from "./supportClient.js";

const sessionManager = new SessionManager();
const client = new CrowdStrikeDocsClient(sessionManager);
const swaggerManager = new SwaggerCatalogManager();
const supportClient = new SupportPortalClient(sessionManager);

const server = new Server(
  {
    name: "crowdstrike-docs-mcp",
    version: "2.0.0"
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

const topicNamesList = CROWDSTRIKE_TOPICS.map((t) => t.name).join(", ");
const sourceIdsList = PORTAL_SOURCES.map((s) => s.sourceId);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "crowdstrike_auth_status",
        description:
          "Check if there is an active, valid SSO session for CrowdStrike Falcon Documentation (docs.crowdstrike.com) and return the authenticated user, cloud realm (us-1, us-2, us-3, eu-1, sa-1, us-gov-1, us-gov-2), instance-specific API Base URL, OAuth2 token URL, real CloudFront Swagger cookie validity, and live verification timestamp.",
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
        description: `Search the live official CrowdStrike Falcon Documentation (Fluid Topics API, zero-cache). Supports scoping by any of the ${CROWDSTRIKE_TOPICS.length} official topics (${topicNamesList}), sub-categories (e.g. 'Sensor Events|Windows', 'Sensor Events|esxi'), source filters (${sourceIdsList.join(", ")}), or deliverable types ('Product Documentation', 'API Reference', 'Release Notes').`,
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
                "Optional filter by one or more official CrowdStrike topics (comma-separated if multiple, e.g., 'Sensor Deployment and Maintenance', 'Next-Gen SIEM', 'CrowdStrike Query Language', 'Third-Party Integrations', 'Falcon Onum', 'CrowdStrike APIs', 'Sensor Events Search')."
            },
            sub_category: {
              type: "string",
              description:
                "Optional hierarchical subcategory filter (e.g., 'Sensor Events|Windows', 'Sensor Events|Linux', 'Sensor Events|Kubernetes', 'Sensor Events|esxi')."
            },
            source_filter: {
              type: "string",
              enum: sourceIdsList,
              description:
                "Optional Fluid Topics source filter (ft:sourceId), e.g., 'ngsiem_correlation_rule_templates', 'intel_release_notes', 'crowdstrike_query_language', 'sensorevents', 'falcon_documentation'."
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
          "Retrieve the live full content of a CrowdStrike Falcon Documentation article/topic converted from HTML to clean GitHub-Flavored Markdown (preserving tables, code blocks, notes, and links), automatically adapted to the user's logged-in cloud instance (base API URL & Swagger URL), along with its metadata, child sub-topics, and freshness proof.",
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
          `Requires active SSO session. Lists all ${CROWDSTRIKE_TOPICS.length} official CrowdStrike Falcon Documentation topics, 18 official CrowdStrike API sections, 5 portal sources, and live portal taxonomy facets — OR, when \`topic_name\` is provided, fetches the live uncached Table of Contents (TOC) tree for that specific topic.`,
        inputSchema: {
          type: "object",
          properties: {
            topic_name: {
              type: "string",
              description:
                "Optional name, ID, or alias of an official topic (e.g., 'Sensor Deployment and Maintenance', 'Next-Gen SIEM', 'CrowdStrike Query Language', 'Third-Party Integrations', 'Falcon Onum', 'CrowdStrike APIs', 'Endpoint Security') to retrieve its live Table of Contents (TOC)."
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
        name: "sweep_category_solutions",
        description:
          "Specialist category-sweeper tool: requires active SSO session and performs a comprehensive live sweep of a CrowdStrike documentation category/topic, enumerating all sub-solutions from the live TOC tree alongside live Product Documentation, API Reference articles, Release Notes, and mapped Swagger API collections/endpoints.",
        inputSchema: {
          type: "object",
          properties: {
            topic_name: {
              type: "string",
              description: `Official topic name, ID, or alias (e.g., 'Endpoint Security', 'Next-Gen SIEM', 'Cloud Security', 'Third-Party Integrations', 'CrowdStrike Query Language').`
            },
            query: {
              type: "string",
              description: "Optional focus keyword inside the category (leave empty to sweep the entire category)."
            },
            include_release_notes: {
              type: "boolean",
              description: "Include live Release Notes sweep for this category (default: true)."
            },
            include_api_reference: {
              type: "boolean",
              description: "Include live API Reference articles matching this category (default: true)."
            },
            include_swagger_endpoints: {
              type: "boolean",
              description: "Include Swagger collection endpoint summaries for this category (default: true)."
            },
            max_toc_depth: {
              type: "number",
              description: "Maximum depth of TOC solution tree (1-3, default: 2)."
            },
            page_size: {
              type: "number",
              description: "Max results per search stream (1-20, default: 8)."
            }
          },
          required: ["topic_name"]
        }
      },
      {
        name: "search_api_endpoints",
        description:
          "Requires active SSO session. Search CrowdStrike Falcon REST API / Swagger endpoints dynamically tailored to the user's logged-in cloud instance (us-1, us-2, us-3, eu-1, sa-1, us-gov-1, us-gov-2). Searches across 2,000+ official Swagger operations (prioritizing live cloud Swagger when synced) AND correlates with live API Reference articles in docs.crowdstrike.com.",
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
                "Optional API collection / service module filter (e.g., 'alerts', 'hosts', 'incidents', 'prevention_policies', 'real_time_response', 'ngsiem', 'workflows', 'identity_protection', 'spotlight_vulnerabilities', 'custom_ioa', 'ioc', 'sensor_update_policies'). Leave empty and omit query to list all collections."
            },
            method: {
              type: "string",
              enum: ["GET", "POST", "PATCH", "PUT", "DELETE"],
              description: "Optional HTTP method filter."
            },
            include_docs: {
              type: "boolean",
              description:
                "Also query live docs.crowdstrike.com (CrowdStrike APIs / API Reference) for conceptual guides and examples matching the query (default: true)."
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
            force_refresh: {
              type: "boolean",
              description:
                "Force refreshing live Swagger JSON from the cloud instance if CloudFront cookies are active (default: false)."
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
          "Requires active SSO session. Retrieve the complete Swagger / OpenAPI specification for a specific CrowdStrike Falcon API endpoint (by operation_id or path + method), dynamically configured for the user's logged-in cloud instance. Returns the full endpoint URL, Swagger deep link, query/path/body parameters, FQL filter fields, JSON request body payload templates, ready-to-use code snippets (curl, Python FalconPy, TypeScript fetch), and correlated live docs.crowdstrike.com API Reference articles.",
        inputSchema: {
          type: "object",
          properties: {
            operation_id: {
              type: "string",
              description:
                "Exact or partial Swagger operationId (e.g., 'PostCombinedAlertsV1', 'createPreventionPolicies', 'QueryDevicesByFilterScroll', 'RTR_InitSession', 'PerformActionV2')."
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
            force_refresh: {
              type: "boolean",
              description:
                "Force refreshing live Swagger JSON from the cloud instance if CloudFront cookies are active (default: false)."
            },
            include_related_docs: {
              type: "boolean",
              description:
                "Automatically search live docs.crowdstrike.com for official API Reference articles documenting this endpoint (default: true)."
            }
          }
        }
      },
      {
        name: "verify_output_grounding",
        description:
          "Anti-hallucination Output Auditor tool. Requires active SSO session. Deterministically verifies cited docs.crowdstrike.com URLs, claimed API endpoints (operation_id, HTTP method, path, full cloud URL), official topic names, and specific technical claims/events/settings against LIVE CrowdStrike documentation and the active realm's Swagger specification. Returns groundingScore (0-100) and verdict ('PASS', 'NEEDS_REVISION', or 'FAIL_HALLUCINATION_DETECTED').",
        inputSchema: {
          type: "object",
          properties: {
            urls: {
              type: "array",
              items: { type: "string" },
              description: "List of cited docs.crowdstrike.com URLs to verify live without fuzzy fallback."
            },
            api_endpoints: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  operation_id: { type: "string" },
                  method: { type: "string" },
                  path: { type: "string" },
                  full_url: { type: "string" }
                }
              },
              description: "List of claimed Falcon REST API endpoints to verify strictly against Swagger and active cloud realm."
            },
            topic_names: {
              type: "array",
              items: { type: "string" },
              description: "List of official documentation topic/category names claimed in the draft output."
            },
            technical_claims: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  term: { type: "string" },
                  topic_filter: { type: "string" },
                  expected_context: { type: "string" }
                },
                required: ["term"]
              },
              description: "List of specific product features, sensor events, CQL functions, or policy settings to ground against live docs."
            },
            cloud_instance: {
              type: "string",
              description: "Expected cloud realm ('us-1', 'us-2', 'eu-1', etc.). Defaults to active SSO session realm."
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
        source_filter: params.source_filter ? String(params.source_filter) : undefined,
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
            text: JSON.stringify(
              {
                authentication: {
                  authenticated: true,
                  userDisplayName: result.freshness.authenticatedUser,
                  realmName: result.freshness.realmName,
                  verifiedAt: result.freshness.sessionVerifiedAt
                },
                ...result
              },
              null,
              2
            )
          }
        ]
      };
    }

    if (name === "sweep_category_solutions") {
      const authCtx = await sessionManager.requireAuthenticatedSession(true);
      const sweepResult = await client.sweepCategorySolutions({
        topic_name: String(params.topic_name || ""),
        query: params.query ? String(params.query) : undefined,
        include_release_notes: params.include_release_notes ?? true,
        include_api_reference: params.include_api_reference ?? true,
        max_toc_depth: params.max_toc_depth ? Number(params.max_toc_depth) : 2,
        page_size: params.page_size ? Number(params.page_size) : 8
      });

      const includeSwagger = params.include_swagger_endpoints ?? true;
      let swaggerSummary: any = undefined;
      if (includeSwagger && sweepResult.mappedSwaggerCollections.length > 0) {
        const activeRealm = authCtx.auth.realmName || "us-1";
        const swaggerFreshness = await swaggerManager.ensureFreshSwagger(
          authCtx.session.cookieHeader,
          activeRealm,
          false
        );
        const collectionSummaries = sweepResult.mappedSwaggerCollections.map((col) => {
          const res = swaggerManager.searchEndpoints({
            collection: col,
            realm: activeRealm,
            limit: 5
          });
          return {
            collection: col,
            totalEndpoints: res.totalMatches,
            topEndpoints: res.results.map((r) => ({
              operationId: r.operationId,
              method: r.method,
              path: r.path,
              fullEndpointUrl: r.fullEndpointUrl,
              swaggerUrl: r.swaggerUrl
            }))
          };
        });
        swaggerSummary = {
          realm: activeRealm,
          swaggerFreshness,
          collections: collectionSummaries
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ...sweepResult,
                ...(swaggerSummary ? { swaggerEndpointsSummary: swaggerSummary } : {})
              },
              null,
              2
            )
          }
        ]
      };
    }

    if (name === "search_api_endpoints") {
      const authCtx = await sessionManager.requireAuthenticatedSession(true);
      const activeRealm = params.cloud_instance
        ? String(params.cloud_instance)
        : authCtx.auth.realmName || "us-1";
      const env = resolveCloudEnvironment(activeRealm);
      const swaggerFreshness = await swaggerManager.ensureFreshSwagger(
        authCtx.session.cookieHeader,
        env.realm,
        Boolean(params.force_refresh)
      );

      if (!params.query && !params.collection) {
        const stats = swaggerManager.getStats(env.realm);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  cloudEnvironment: env,
                  authenticatedSessionRealm: authCtx.auth.realmName || null,
                  freshness: {
                    fetchedAt: new Date().toISOString(),
                    source: "crowdstrike-docs-mcp (live auth + Swagger catalog)",
                    cacheBypassed: true,
                    authenticatedUser: authCtx.auth.displayName || authCtx.auth.userEmail || "Authenticated User",
                    realmName: authCtx.auth.realmName || "us-1",
                    sessionVerifiedAt: authCtx.auth.verifiedAt
                  },
                  swaggerFreshness,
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
      let relatedDocsWarning: string | undefined;
      const includeDocs = params.include_docs ?? true;
      if (includeDocs) {
        const docQuery = String(params.query || params.collection || "").trim();
        if (docQuery) {
          try {
            const docSearch = await client.searchDocumentation(
              {
                query: docQuery,
                topic_filter: "CrowdStrike APIs",
                deliverable_type: "API Reference",
                page_size: 5,
                page: 1
              },
              authCtx
            );
            documentationResults = docSearch.results;
          } catch (err: any) {
            if (String(err?.message || "").includes("CROWDSTRIKE_AUTH_REQUIRED")) {
              throw err;
            }
            relatedDocsWarning = err?.message || String(err);
          }
        }
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                authenticatedSessionRealm: authCtx.auth.realmName || null,
                freshness: {
                  fetchedAt: new Date().toISOString(),
                  source: "crowdstrike-docs-mcp (live auth + API Reference + Swagger)",
                  cacheBypassed: true,
                  authenticatedUser: authCtx.auth.displayName || authCtx.auth.userEmail || "Authenticated User",
                  realmName: authCtx.auth.realmName || "us-1",
                  sessionVerifiedAt: authCtx.auth.verifiedAt
                },
                swaggerFreshness,
                ...swaggerRes,
                relatedDocumentationArticles: documentationResults,
                ...(relatedDocsWarning ? { relatedDocsWarning } : {})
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
      const authCtx = await sessionManager.requireAuthenticatedSession(true);
      const activeRealm = params.cloud_instance
        ? String(params.cloud_instance)
        : authCtx.auth.realmName || "us-1";
      const env = resolveCloudEnvironment(activeRealm);
      const swaggerFreshness = await swaggerManager.ensureFreshSwagger(
        authCtx.session.cookieHeader,
        env.realm,
        Boolean(params.force_refresh)
      );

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
      let relatedDocsWarning: string | undefined;
      const includeRelatedDocs = params.include_related_docs ?? true;
      if (includeRelatedDocs) {
        try {
          const docSearch = await client.searchDocumentation(
            {
              query: `${spec.endpoint.path} ${spec.endpoint.operationId}`,
              topic_filter: "CrowdStrike APIs",
              deliverable_type: "API Reference",
              page_size: 5,
              page: 1
            },
            authCtx
          );
          relatedDocs = docSearch.results;
        } catch (err: any) {
          if (String(err?.message || "").includes("CROWDSTRIKE_AUTH_REQUIRED")) {
            throw err;
          }
          relatedDocsWarning = err?.message || String(err);
        }
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                authenticatedSessionRealm: authCtx.auth.realmName || null,
                freshness: {
                  fetchedAt: new Date().toISOString(),
                  source: "crowdstrike-docs-mcp (live auth + Swagger Spec + API Reference)",
                  cacheBypassed: true,
                  authenticatedUser: authCtx.auth.displayName || authCtx.auth.userEmail || "Authenticated User",
                  realmName: authCtx.auth.realmName || "us-1",
                  sessionVerifiedAt: authCtx.auth.verifiedAt
                },
                swaggerFreshness,
                ...spec,
                relatedDocumentationArticles: relatedDocs,
                ...(relatedDocsWarning ? { relatedDocsWarning } : {})
              },
              null,
              2
            )
          }
        ]
      };
    }

    if (name === "verify_output_grounding") {
      const authCtx = await sessionManager.requireAuthenticatedSession(true);
      const activeRealm = params.cloud_instance
        ? String(params.cloud_instance)
        : authCtx.auth.realmName || "us-1";
      const env = resolveCloudEnvironment(activeRealm);

      const urls: string[] = Array.isArray(params.urls) ? params.urls.map(String) : [];
      const apiEndpoints: Array<{
        operation_id?: string;
        method?: string;
        path?: string;
        full_url?: string;
      }> = Array.isArray(params.api_endpoints) ? params.api_endpoints : [];
      const topicNames: string[] = Array.isArray(params.topic_names)
        ? params.topic_names.map(String)
        : [];
      const technicalClaims: Array<{
        term: string;
        topic_filter?: string;
        expected_context?: string;
      }> = Array.isArray(params.technical_claims) ? params.technical_claims : [];

      if (apiEndpoints.length > 0) {
        await swaggerManager.ensureFreshSwagger(authCtx.session.cookieHeader, env.realm, false);
      }

      const urlPromise = Promise.all(
        urls.map((u) => client.verifyUrlExistsLive(u, authCtx))
      );

      const topicPromise =
        topicNames.length > 0
          ? client.getLivePortalTaxonomy(authCtx).then((tax) => {
              const validSet = new Set<string>();
              for (const t of CROWDSTRIKE_TOPICS) {
                validSet.add(t.name.toLowerCase());
                validSet.add(t.categoryFilter.toLowerCase());
              }
              for (const c of tax.liveCategories) {
                validSet.add(c.name.toLowerCase());
              }
              return topicNames.map((tn) => {
                const exists = validSet.has(tn.trim().toLowerCase());
                return {
                  topicName: tn,
                  exists,
                  ...(exists
                    ? {}
                    : {
                        reason: `"${tn}" is not an official CrowdStrike documentation topic/category in docs.crowdstrike.com.`
                      })
                };
              });
            })
          : Promise.resolve([]);

      const apiResults = apiEndpoints.map((ep) =>
        swaggerManager.verifyEndpointClaim({
          operationId: ep.operation_id,
          method: ep.method,
          path: ep.path,
          fullUrl: ep.full_url,
          realm: env.realm
        })
      );

      const claimPromise = Promise.all(
        technicalClaims.map(async (claim) => {
          const cleanTerm = String(claim.term || "").trim();
          const cleanLower = cleanTerm.toLowerCase();
          if (!cleanTerm) {
            return {
              term: cleanTerm,
              topic_filter: claim.topic_filter,
              grounded: false,
              matchedCount: 0,
              topEvidence: [] as Array<{ title: string; url: string }>,
              warning: undefined as string | undefined,
              reason: "Empty claim term"
            };
          }

          // Try exact phrase search first
          const quotedRes = await client.searchDocumentation(
            {
              query: `"${cleanTerm.replace(/"/g, "")}"`,
              topic_filter: claim.topic_filter,
              page_size: 5
            },
            authCtx
          );

          const hasExactMatch = (items: typeof quotedRes.results) =>
            items.some((r) => {
              const hay = `${r.title} ${r.snippet} ${r.breadcrumb.join(" ")}`.toLowerCase();
              return hay.includes(cleanLower);
            });

          const significantTokens = cleanLower
            .split(/[\s\/_-]+/)
            .filter((tok) => tok.length >= 3);

          const hasStrongTokenMatch = (items: typeof quotedRes.results) =>
            items.some((r) => {
              const hay = `${r.title} ${r.snippet} ${r.breadcrumb.join(" ")}`.toLowerCase();
              return (
                significantTokens.length > 0 &&
                significantTokens.every((tok) => hay.includes(tok))
              );
            });

          let matchedResults = quotedRes.results;
          let grounded =
            quotedRes.totalResultsCount > 0 &&
            (hasExactMatch(matchedResults) || hasStrongTokenMatch(matchedResults));

          if (!grounded && quotedRes.totalResultsCount === 0) {
            // Unquoted lookup only accepts strict exact substring containment in title/snippet/breadcrumb
            const fallbackRes = await client.searchDocumentation(
              {
                query: cleanTerm,
                topic_filter: claim.topic_filter,
                page_size: 5
              },
              authCtx
            );
            if (hasExactMatch(fallbackRes.results)) {
              grounded = true;
              matchedResults = fallbackRes.results;
            }
          }

          let contextWarning: string | undefined;
          if (grounded && claim.expected_context) {
            const ctxLower = claim.expected_context.toLowerCase();
            const ctxFound = matchedResults.some((r) =>
              `${r.title} ${r.snippet} ${r.categories.join(" ")}`.toLowerCase().includes(ctxLower)
            );
            if (!ctxFound) {
              contextWarning = `Term "${cleanTerm}" exists in live docs, but expected_context "${claim.expected_context}" did not appear in top snippets.`;
            }
          }

          return {
            term: cleanTerm,
            topic_filter: claim.topic_filter,
            grounded,
            matchedCount: matchedResults.length,
            topEvidence: grounded
              ? matchedResults.slice(0, 2).map((r) => ({ title: r.title, url: r.url }))
              : [],
            ...(contextWarning ? { warning: contextWarning } : {}),
            ...(!grounded
              ? {
                  reason: `Term "${cleanTerm}" could not be grounded in live CrowdStrike documentation${claim.topic_filter ? ` (topic: ${claim.topic_filter})` : ""}.`
                }
              : {})
          };
        })
      );

      const [urlResults, topicResults, claimResults] = await Promise.all([
        urlPromise,
        topicPromise,
        claimPromise
      ]);

      const urlFailures = urlResults.filter((r) => !r.exists).length;
      const apiFailures = apiResults.filter(
        (r) => !r.exists || !r.methodMatches || !r.cloudHostMatches
      ).length;
      const apiWarnings = apiResults.reduce((acc, r) => acc + r.warnings.length, 0);
      const topicFailures = topicResults.filter((r) => !r.exists).length;
      const claimFailures = claimResults.filter((r) => !r.grounded).length;
      const claimWarnings = claimResults.filter((r) => Boolean(r.warning)).length;

      const totalChecks =
        urlResults.length + apiResults.length + topicResults.length + claimResults.length;
      const failedChecks = urlFailures + apiFailures + topicFailures + claimFailures;
      const passedChecks = totalChecks - failedChecks;
      const warningsCount = apiWarnings + claimWarnings;

      let groundingScore = 100;
      if (totalChecks > 0) {
        const rawScore = ((passedChecks - warningsCount * 0.25) / totalChecks) * 100;
        groundingScore = Math.max(0, Math.min(100, Math.round(rawScore)));
      }

      const verdict =
        failedChecks > 0
          ? "FAIL_HALLUCINATION_DETECTED"
          : warningsCount > 0
            ? "NEEDS_REVISION"
            : "PASS";

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                verdict,
                groundingScore,
                cloudEnvironment: env.label,
                summary: {
                  totalChecks,
                  passedChecks,
                  failedChecks,
                  warningsCount
                },
                checks: {
                  urls: urlResults,
                  apiEndpoints: apiResults,
                  topicNames: topicResults,
                  technicalClaims: claimResults
                },
                freshness: {
                  fetchedAt: new Date().toISOString(),
                  source: "crowdstrike-docs-mcp (live anti-hallucination audit)",
                  cacheBypassed: true,
                  authenticatedUser: authCtx.auth.displayName || authCtx.auth.userEmail || "Authenticated User",
                  realmName: authCtx.auth.realmName || "us-1",
                  sessionVerifiedAt: authCtx.auth.verifiedAt
                }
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
