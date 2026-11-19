import * as cheerio from "cheerio";
import TurndownService from "turndown";
// @ts-ignore
import { gfm } from "turndown-plugin-gfm";
import { AuthStatusResult, SavedSession, SessionManager } from "./session.js";
import {
  CROWDSTRIKE_TOPICS,
  CrowdStrikeTopic,
  OFFICIAL_API_SECTIONS,
  OfficialApiSection,
  PORTAL_SOURCES,
  PortalSourceInfo,
  resolveTopic
} from "./topics.js";
import { CloudEnvironmentInfo, resolveCloudEnvironment } from "./swagger.js";

const BASE_URL = "https://docs.crowdstrike.com";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36";

export interface LiveFreshnessMetadata {
  fetchedAt: string;
  source: string;
  cacheBypassed: true;
  authenticatedUser: string;
  realmName: string;
  sessionVerifiedAt: string;
}

export interface SearchResultItem {
  type: "TOPIC" | "MAP";
  title: string;
  mapTitle?: string;
  mapId: string;
  contentId?: string;
  tocId?: string;
  url: string;
  prettyUrl?: string;
  breadcrumb: string[];
  categories: string[];
  deliverableType?: string;
  lastUpdated?: string;
  snippet: string;
}

export interface SearchDocumentationResponse {
  query: string;
  appliedTopicFilter?: string;
  appliedSourceFilter?: string;
  totalResultsCount: number;
  currentPage: number;
  isLastPage: boolean;
  results: SearchResultItem[];
  availableCategories?: Array<{ name: string; count: number }>;
  freshness: LiveFreshnessMetadata;
}

export interface TocNodeSummary {
  title: string;
  contentId: string;
  tocId: string;
  url: string;
  childrenCount: number;
  children?: TocNodeSummary[];
}

export interface GetPageResponse {
  title: string;
  mapId: string;
  contentId: string;
  tocId?: string;
  mapTitle?: string;
  url: string;
  categories: string[];
  deliverableType?: string;
  lastUpdated?: string;
  shortDescription?: string;
  cloudEnvironment?: CloudEnvironmentInfo;
  markdown: string;
  subTopics?: TocNodeSummary[];
  freshness: LiveFreshnessMetadata;
}

export interface LivePortalTaxonomy {
  totalDocumentsInPortal: number;
  liveCategories: Array<{
    name: string;
    count: number;
    childNodes?: Array<{ name: string; count: number }>;
  }>;
  liveSources: Array<{ sourceId: string; count: number }>;
  liveDeliverableTypes: Array<{ name: string; count: number }>;
  unmappedLiveCategories: Array<{ name: string; count: number }>;
  freshness: LiveFreshnessMetadata;
}

export interface UrlVerificationResult {
  url: string;
  exists: boolean;
  title?: string;
  mapId?: string;
  contentId?: string;
  tocId?: string;
  reason?: string;
}

export class CrowdStrikeDocsClient {
  private readonly sessionManager: SessionManager;
  private readonly turndown: TurndownService;

  constructor(sessionManager: SessionManager) {
    this.sessionManager = sessionManager;
    this.turndown = new TurndownService({
      headingStyle: "atx",
      codeBlockStyle: "fenced",
      bulletListMarker: "-"
    });
    this.turndown.use(gfm);

    // Custom rule for codeblocks / pre elements in DITA HTML
    this.turndown.addRule("ditaCodeblock", {
      filter: (node) =>
        node.nodeName === "PRE" ||
        (node.nodeName === "DIV" &&
          (node as HTMLElement).classList?.contains("codeblock")),
      replacement: (_content, node) => {
        const text = (node as HTMLElement).textContent || "";
        return `\n\`\`\`\n${text.trim()}\n\`\`\`\n\n`;
      }
    });
  }

  private buildFreshness(auth: AuthStatusResult, source: string): LiveFreshnessMetadata {
    return {
      fetchedAt: new Date().toISOString(),
      source,
      cacheBypassed: true,
      authenticatedUser: auth.displayName || auth.userEmail || "Authenticated User",
      realmName: auth.realmName || "us-1",
      sessionVerifiedAt: auth.verifiedAt
    };
  }

  private async request(
    endpoint: string,
    init: RequestInit = {},
    retryOnAuthFailure = true,
    preVerifiedCookie?: string
  ): Promise<Response> {
    const cookieHeader = preVerifiedCookie
      ? preVerifiedCookie
      : (await this.sessionManager.requireAuthenticatedSession(true)).session.cookieHeader;
    const url = endpoint.startsWith("http") ? endpoint : `${BASE_URL}${endpoint}`;

    const headers: Record<string, string> = {
      cookie: cookieHeader,
      "ft-calling-app": "ft/turnkey-portal",
      "user-agent": USER_AGENT,
      accept: "application/json, text/html, */*",
      "cache-control": "no-cache, no-store, max-age=0",
      pragma: "no-cache",
      ...(init.headers as Record<string, string> | undefined)
    };

    const res = await fetch(url, {
      ...init,
      headers
    });

    const setCookies =
      typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
    if (setCookies.length > 0 && !preVerifiedCookie) {
      const saved = this.sessionManager.loadSavedSession();
      if (saved) {
        const merged = this.sessionManager.mergeSetCookies(saved.cookieHeader, setCookies);
        this.sessionManager.saveSession({
          ...saved,
          cookieHeader: merged,
          updatedAt: new Date().toISOString()
        });
      }
    }

    if ((res.status === 401 || res.status === 403) && retryOnAuthFailure) {
      const synced = await this.sessionManager.syncCookiesFromRunningChrome(9222);
      if (synced.authenticated) {
        return this.request(endpoint, init, false);
      }
      throw new Error(
        `⚠️ [CROWDSTRIKE_AUTH_REQUIRED] Acesso negado (${res.status}) em ${endpoint}. Sua sessão SSO expirou. Execute a tool \`crowdstrike_login\` para renovar a sessão.`
      );
    }

    return res;
  }

  private stripHtml(html?: string): string {
    if (!html) return "";
    const $ = cheerio.load(`<div>${html}</div>`);
    return $.text().replace(/\s+/g, " ").trim();
  }

  private getMetaValues(metadata: any[] | undefined, key: string): string[] {
    if (!Array.isArray(metadata)) return [];
    const found = metadata.find((m) => m.key === key);
    return Array.isArray(found?.values) ? found.values : [];
  }

  private async executeSingleClusteredSearch(params: {
    query: string;
    metadataFilters: any[];
    pageSize: number;
    page: number;
    cookieHeader: string;
    auth: AuthStatusResult;
    appliedTopicFilter?: string;
    appliedSourceFilter?: string;
  }): Promise<SearchDocumentationResponse> {
    const body = {
      query: params.query,
      clusterSortCriterions: [],
      metadataFilters: params.metadataFilters,
      facets: [
        { id: "ft:sourceName" },
        { id: "ft:sourceId" },
        { id: "category" },
        { id: "deliverable_type" }
      ],
      sort: [],
      paging: {
        perPage: params.pageSize,
        page: params.page
      },
      contentLocale: "en-US",
      otherQueryParams: params.query ? { q: params.query } : {},
      virtualField: "EVERYWHERE",
      scope: "DEFAULT",
      sortId: "relevance"
    };

    const res = await this.request(
      "/api/khub/clustered-search",
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify(body)
      },
      true,
      params.cookieHeader
    );

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Erro na busca (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as any;
    const rawResults: any[] = Array.isArray(data.results) ? data.results : [];
    const items: SearchResultItem[] = [];

    for (const cluster of rawResults) {
      const entries: any[] = Array.isArray(cluster.entries) ? cluster.entries : [];
      const entry = entries[0];
      if (!entry) continue;

      if (entry.type === "TOPIC" && entry.topic) {
        const t = entry.topic;
        const prettyUrl = this.getMetaValues(t.metadata, "ft:prettyUrl")[0];
        const readerUrl =
          t.readerUrl ||
          (prettyUrl ? `${BASE_URL}/r/${prettyUrl}` : `${BASE_URL}/r/${t.mapId}/${t.contentId}`);
        items.push({
          type: "TOPIC",
          title: t.title || this.stripHtml(t.htmlTitle),
          mapTitle: t.mapTitle,
          mapId: t.mapId,
          contentId: t.contentId,
          tocId: t.tocId,
          url: readerUrl.startsWith("http") ? readerUrl : `${BASE_URL}${readerUrl}`,
          prettyUrl,
          breadcrumb: Array.isArray(t.breadcrumb) ? t.breadcrumb : [],
          categories: this.getMetaValues(t.metadata, "category"),
          deliverableType: this.getMetaValues(t.metadata, "deliverable_type")[0],
          lastUpdated:
            t.lastEditionDate || this.getMetaValues(t.metadata, "ft:lastTechChange")[0],
          snippet:
            this.stripHtml(t.htmlExcerpt) ||
            this.getMetaValues(t.metadata, "ft:description")[0] ||
            ""
        });
      } else if (entry.type === "MAP" && entry.map) {
        const m = entry.map;
        const prettyUrl = this.getMetaValues(m.metadata, "ft:prettyUrl")[0];
        const readerUrl =
          m.readerUrl || (prettyUrl ? `${BASE_URL}/r/${prettyUrl}` : `${BASE_URL}`);
        items.push({
          type: "MAP",
          title: m.title || this.stripHtml(m.htmlTitle),
          mapId: m.mapId,
          url: readerUrl.startsWith("http") ? readerUrl : `${BASE_URL}${readerUrl}`,
          prettyUrl,
          breadcrumb: [m.title],
          categories: this.getMetaValues(m.metadata, "category"),
          deliverableType: this.getMetaValues(m.metadata, "deliverable_type")[0],
          lastUpdated:
            m.lastEditionDate || this.getMetaValues(m.metadata, "ft:lastTechChange")[0],
          snippet:
            this.stripHtml(m.htmlExcerpt) ||
            this.getMetaValues(m.metadata, "ft:description")[0] ||
            ""
        });
      }
    }

    const categoryFacet = Array.isArray(data.facets)
      ? data.facets.find((f: any) => f.key === "category")
      : undefined;
    const availableCategories = Array.isArray(categoryFacet?.rootNodes)
      ? categoryFacet.rootNodes.map((n: any) => ({
          name: n.label || n.value,
          count: n.totalResultsCount || 0
        }))
      : undefined;

    return {
      query: params.query,
      appliedTopicFilter: params.appliedTopicFilter,
      appliedSourceFilter: params.appliedSourceFilter,
      totalResultsCount: data.paging?.totalResultsCount ?? items.length,
      currentPage: data.paging?.currentPage ?? params.page,
      isLastPage: data.paging?.isLastPage ?? true,
      results: items,
      availableCategories,
      freshness: this.buildFreshness(params.auth, "docs.crowdstrike.com/api/khub/clustered-search")
    };
  }

  public async searchDocumentation(
    params: {
      query: string;
      topic_filter?: string;
      sub_category?: string;
      deliverable_type?: string;
      source_filter?: string;
      page_size?: number;
      page?: number;
    },
    preVerifiedAuth?: { session: SavedSession; auth: AuthStatusResult }
  ): Promise<SearchDocumentationResponse> {
    const authCtx = preVerifiedAuth || (await this.sessionManager.requireAuthenticatedSession(true));
    const query = (params.query || "").trim();
    const pageSize = Math.min(Math.max(params.page_size || 10, 1), 50);
    const page = Math.max(params.page || 1, 1);

    const buildBaseFilters = () => {
      const filters: any[] = [];
      if (params.source_filter) {
        filters.push({
          key: "ft:sourceId",
          valueFilter: {
            values: [params.source_filter],
            negative: false
          }
        });
      }
      if (params.deliverable_type) {
        filters.push({
          key: "deliverable_type",
          valueFilter: {
            values: [params.deliverable_type],
            negative: false
          }
        });
      }
      return filters;
    };

    if (params.sub_category) {
      const metadataFilters = [
        {
          key: "category",
          valueFilter: {
            values: [params.sub_category],
            negative: false
          }
        },
        ...buildBaseFilters()
      ];
      return this.executeSingleClusteredSearch({
        query,
        metadataFilters,
        pageSize,
        page,
        cookieHeader: authCtx.session.cookieHeader,
        auth: authCtx.auth,
        appliedTopicFilter: params.sub_category,
        appliedSourceFilter: params.source_filter
      });
    }

    if (params.topic_filter) {
      const rawParts = params.topic_filter
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const resolvedParts = rawParts.map((part) => ({
        raw: part,
        resolved: resolveTopic(part)
      }));

      // If multiple topics mix special filter types (e.g. ft:publicationId / ft:sourceId / deliverable_type),
      // execute parallel sub-searches and merge cleanly so Fluid Topics AND filters don't collapse to 0.
      const hasSpecialFilter = resolvedParts.some(
        (p) =>
          p.resolved?.publicationIdFilter ||
          p.resolved?.sourceIdFilter ||
          p.resolved?.id === "crowdstrike-apis"
      );

      if (resolvedParts.length > 1 && hasSpecialFilter) {
        const subResponses = await Promise.all(
          resolvedParts.map((p) =>
            this.searchDocumentation(
              {
                query,
                topic_filter: p.raw,
                deliverable_type: params.deliverable_type,
                source_filter: params.source_filter,
                page_size: Math.max(3, Math.ceil(pageSize / resolvedParts.length)),
                page
              },
              authCtx
            )
          )
        );
        const seen = new Set<string>();
        const mergedResults: SearchResultItem[] = [];
        let totalSum = 0;
        const labels: string[] = [];
        for (const sub of subResponses) {
          totalSum += sub.totalResultsCount;
          if (sub.appliedTopicFilter) labels.push(sub.appliedTopicFilter);
          for (const item of sub.results) {
            const key = `${item.mapId}:${item.contentId || item.url}`;
            if (!seen.has(key)) {
              seen.add(key);
              mergedResults.push(item);
            }
          }
        }
        return {
          query,
          appliedTopicFilter: labels.join(" | "),
          appliedSourceFilter: params.source_filter,
          totalResultsCount: totalSum,
          currentPage: page,
          isLastPage: true,
          results: mergedResults.slice(0, pageSize),
          freshness: this.buildFreshness(
            authCtx.auth,
            "docs.crowdstrike.com/api/khub/clustered-search (merged)"
          )
        };
      }

      const metadataFilters = buildBaseFilters();
      const categoryValues: string[] = [];
      const publicationIds: string[] = [];
      const sourceIds: string[] = [];
      let useApiReferenceDeliverable = false;

      for (const { raw, resolved } of resolvedParts) {
        if (resolved) {
          if (resolved.publicationIdFilter) {
            publicationIds.push(resolved.publicationIdFilter);
          } else if (resolved.sourceIdFilter) {
            sourceIds.push(resolved.sourceIdFilter);
          } else if (resolved.id === "crowdstrike-apis") {
            useApiReferenceDeliverable = true;
          } else {
            categoryValues.push(resolved.categoryFilter);
          }
        } else {
          categoryValues.push(raw);
        }
      }

      const appliedLabels: string[] = [];

      if (publicationIds.length > 0) {
        metadataFilters.push({
          key: "ft:publicationId",
          valueFilter: {
            values: publicationIds,
            negative: false
          }
        });
        appliedLabels.push(`ft:publicationId=${publicationIds.join(",")}`);
      }

      if (sourceIds.length > 0 && !params.source_filter) {
        metadataFilters.push({
          key: "ft:sourceId",
          valueFilter: {
            values: sourceIds,
            negative: false
          }
        });
        appliedLabels.push(`ft:sourceId=${sourceIds.join(",")}`);
      }

      if (useApiReferenceDeliverable && !params.deliverable_type) {
        metadataFilters.push({
          key: "deliverable_type",
          valueFilter: {
            values: ["API Reference"],
            negative: false
          }
        });
        appliedLabels.push("CrowdStrike APIs (deliverable_type=API Reference)");
      }

      if (categoryValues.length > 0) {
        metadataFilters.push({
          key: "category",
          valueFilter: {
            values: categoryValues,
            negative: false
          }
        });
        appliedLabels.push(categoryValues.join(", "));
      }

      return this.executeSingleClusteredSearch({
        query,
        metadataFilters,
        pageSize,
        page,
        cookieHeader: authCtx.session.cookieHeader,
        auth: authCtx.auth,
        appliedTopicFilter: appliedLabels.join(" + ") || undefined,
        appliedSourceFilter: params.source_filter
      });
    }

    return this.executeSingleClusteredSearch({
      query,
      metadataFilters: buildBaseFilters(),
      pageSize,
      page,
      cookieHeader: authCtx.session.cookieHeader,
      auth: authCtx.auth,
      appliedSourceFilter: params.source_filter
    });
  }

  /**
   * Always fetches the live Table of Contents (TOC) directly from docs.crowdstrike.com.
   * Zero in-memory caching to guarantee fresh data and prevent stale output.
   */
  public async getMapPages(mapId: string, preVerifiedCookie?: string): Promise<any[]> {
    const res = await this.request(
      `/api/khub/maps/${encodeURIComponent(mapId)}/pages`,
      {},
      true,
      preVerifiedCookie
    );
    if (!res.ok) {
      return [];
    }
    const data = (await res.json()) as any;
    return Array.isArray(data.paginatedToc) ? data.paginatedToc : [];
  }

  private findNodeInToc(
    nodes: any[],
    predicate: (node: any) => boolean
  ): any | undefined {
    for (const node of nodes) {
      if (predicate(node)) {
        return node;
      }
      if (Array.isArray(node.pageToc) && node.pageToc.length > 0) {
        const inPageToc = this.findNodeInToc(node.pageToc, predicate);
        if (inPageToc) return inPageToc;
      }
      if (Array.isArray(node.children) && node.children.length > 0) {
        const inChildren = this.findNodeInToc(node.children, predicate);
        if (inChildren) return inChildren;
      }
    }
    return undefined;
  }

  private formatTocNodeSummary(node: any, currentDepth: number, maxDepth: number): TocNodeSummary {
    const combinedChildren = [
      ...(Array.isArray(node.pageToc) ? node.pageToc : []),
      ...(Array.isArray(node.children) ? node.children : [])
    ];
    const prettyUrl = node.prettyUrl || "";
    const url = prettyUrl.startsWith("http")
      ? prettyUrl
      : prettyUrl.startsWith("/")
        ? `${BASE_URL}${prettyUrl}`
        : `${BASE_URL}/r/${prettyUrl}`;

    const summary: TocNodeSummary = {
      title: node.title || "",
      contentId: node.contentId || "",
      tocId: node.tocId || "",
      url,
      childrenCount: combinedChildren.length
    };

    if (currentDepth < maxDepth && combinedChildren.length > 0) {
      summary.children = combinedChildren.map((child) =>
        this.formatTocNodeSummary(child, currentDepth + 1, maxDepth)
      );
    }

    return summary;
  }

  /**
   * Strict live URL verification with ZERO fuzzy fallback.
   * Used by verify_output_grounding to catch hallucinated URLs.
   */
  public async verifyUrlExistsLive(
    rawUrl: string,
    preVerifiedAuth?: { session: SavedSession; auth: AuthStatusResult }
  ): Promise<UrlVerificationResult> {
    const authCtx = preVerifiedAuth || (await this.sessionManager.requireAuthenticatedSession(true));
    const trimmed = rawUrl.trim();

    if (!/^https:\/\/docs\.crowdstrike\.com\//i.test(trimmed)) {
      return {
        url: rawUrl,
        exists: false,
        reason: "URL is not under https://docs.crowdstrike.com/"
      };
    }

    // 1. Check direct known official topic URLs first
    const matchedTopic = CROWDSTRIKE_TOPICS.find(
      (t) =>
        t.url.toLowerCase() === trimmed.toLowerCase() ||
        trimmed.toLowerCase().endsWith(`/p/${t.prettyUrl.toLowerCase()}`) ||
        (trimmed.toLowerCase().endsWith("/p/kestrel") && t.id === "new-falcon-console-experience")
    );
    if (matchedTopic) {
      const mapRes = await this.request(
        `/api/khub/maps/${encodeURIComponent(matchedTopic.mapId)}`,
        {},
        true,
        authCtx.session.cookieHeader
      );
      if (mapRes.ok) {
        return {
          url: rawUrl,
          exists: true,
          title: matchedTopic.name,
          mapId: matchedTopic.mapId,
          tocId: matchedTopic.tocId || undefined
        };
      }
      return {
        url: rawUrl,
        exists: false,
        reason: `Official topic map ${matchedTopic.mapId} returned HTTP ${mapRes.status}`
      };
    }

    const cleaned = trimmed
      .replace(/^https?:\/\/docs\.crowdstrike\.com/i, "")
      .replace(/^\/?(r|go)\//i, "")
      .replace(/^\/+|\/+$/g, "");

    if (!cleaned) {
      return { url: rawUrl, exists: false, reason: "Empty documentation path" };
    }

    // 2. Try Fluid Topics pretty-url resolver strictly
    const prettyRes = await this.request(
      "/internal/api/webapp/pretty-url/reader",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prettyUrl: cleaned, forcedTocId: null })
      },
      true,
      authCtx.session.cookieHeader
    );

    if (prettyRes.ok) {
      const data = (await prettyRes.json()) as { documentId?: string; tocId?: string };
      if (data?.documentId) {
        const pages = await this.getMapPages(data.documentId, authCtx.session.cookieHeader);
        const node = data.tocId
          ? this.findNodeInToc(pages, (n) => n.tocId === data.tocId || n.contentId === data.tocId)
          : pages[0];
        const contentId = node?.contentId || data.tocId;
        if (contentId) {
          const topicRes = await this.request(
            `/api/khub/maps/${encodeURIComponent(data.documentId)}/topics/${encodeURIComponent(contentId)}`,
            {},
            true,
            authCtx.session.cookieHeader
          );
          if (topicRes.ok) {
            const topicData = (await topicRes.json()) as any;
            return {
              url: rawUrl,
              exists: true,
              title: topicData.title || node?.title,
              mapId: data.documentId,
              contentId,
              tocId: data.tocId || node?.tocId
            };
          }
        }
      }
    }

    // 3. Check direct /r/<mapId>/<contentId> format strictly without fuzzy search
    const segments = cleaned.split("/").filter(Boolean);
    if (segments.length === 2) {
      const [mapId, contentId] = segments;
      const directRes = await this.request(
        `/api/khub/maps/${encodeURIComponent(mapId)}/topics/${encodeURIComponent(contentId)}`,
        {},
        true,
        authCtx.session.cookieHeader
      );
      if (directRes.ok) {
        const topicData = (await directRes.json()) as any;
        return {
          url: rawUrl,
          exists: true,
          title: topicData.title,
          mapId,
          contentId
        };
      }
    }

    return {
      url: rawUrl,
      exists: false,
      reason: "URL did not resolve to any live article or map in docs.crowdstrike.com"
    };
  }

  public async resolvePrettyUrl(
    rawUrl: string,
    preVerifiedCookie?: string
  ): Promise<{
    mapId: string;
    contentId?: string;
    tocId?: string;
  }> {
    let cleaned = rawUrl.trim();

    // Check if it matches a known official topic URL or ID directly
    const matchedTopic = CROWDSTRIKE_TOPICS.find(
      (t) =>
        t.url.toLowerCase() === cleaned.toLowerCase() ||
        t.prettyUrl.toLowerCase() === cleaned.toLowerCase() ||
        cleaned.toLowerCase().endsWith(`/p/${t.prettyUrl.toLowerCase()}`) ||
        (cleaned.toLowerCase().endsWith("/p/kestrel") && t.id === "new-falcon-console-experience")
    );
    if (matchedTopic) {
      if (matchedTopic.isContentId) {
        return {
          mapId: matchedTopic.mapId,
          contentId: matchedTopic.tocId
        };
      }
      return {
        mapId: matchedTopic.mapId,
        tocId: matchedTopic.tocId || undefined
      };
    }

    cleaned = cleaned
      .replace(/^https?:\/\/docs\.crowdstrike\.com/i, "")
      .replace(/^\/?(r|go)\//i, "")
      .replace(/^\/+|\/+$/g, "");

    const res = await this.request(
      "/internal/api/webapp/pretty-url/reader",
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          prettyUrl: cleaned,
          forcedTocId: null
        })
      },
      true,
      preVerifiedCookie
    );

    if (res.ok) {
      const data = (await res.json()) as { documentId?: string; tocId?: string };
      if (data?.documentId) {
        return {
          mapId: data.documentId,
          tocId: data.tocId || undefined
        };
      }
    }

    // Check direct mapId/contentId URL
    const segments = cleaned.split("/").filter(Boolean);
    if (segments.length === 2) {
      const [mapId, contentId] = segments;
      const directRes = await this.request(
        `/api/khub/maps/${encodeURIComponent(mapId)}/topics/${encodeURIComponent(contentId)}`,
        {},
        true,
        preVerifiedCookie
      );
      if (directRes.ok) {
        return { mapId, contentId };
      }
    }

    // Fallback: search by exact prettyUrl or title in clustered-search
    const searchFallback = await this.searchDocumentation({
      query: cleaned.split("/").pop() || cleaned,
      page_size: 5
    });
    const exactMatch =
      searchFallback.results.find(
        (r) =>
          r.prettyUrl?.toLowerCase() === cleaned.toLowerCase() ||
          r.title.toLowerCase() === cleaned.toLowerCase()
      ) || searchFallback.results[0];

    if (exactMatch) {
      return {
        mapId: exactMatch.mapId,
        contentId: exactMatch.contentId,
        tocId: exactMatch.tocId
      };
    }

    throw new Error(`Não foi possível resolver a URL ou identificador: ${rawUrl}`);
  }

  private convertHtmlToMarkdown(html: string): string {
    const $ = cheerio.load(html);
    $("script, style").remove();

    // Fix relative links to full docs.crowdstrike.com links
    $("a[href]").each((_idx, el) => {
      const href = $(el).attr("href");
      if (href && href.startsWith("/")) {
        $(el).attr("href", `${BASE_URL}${href}`);
      }
    });

    // Convert DITA note blocks cleanly
    $(".note").each((_idx, el) => {
      const noteTitle = $(el).find(".notetitle, .note__title").first().text().trim() || "Note";
      $(el).find(".notetitle, .note__title").remove();
      const innerHtml = $(el).html() || "";
      $(el).replaceWith(`<blockquote><p><strong>${noteTitle}:</strong></p>${innerHtml}</blockquote>`);
    });

    const cleanedHtml = $.html();
    return this.turndown
      .turndown(cleanedHtml)
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  private collectPageTocContentIds(
    nodes: any[],
    maxNodes = 20,
    acc: Array<{ title: string; contentId: string; prettyUrl?: string }> = []
  ): Array<{ title: string; contentId: string; prettyUrl?: string }> {
    for (const n of nodes) {
      if (acc.length >= maxNodes) break;
      if (n.contentId) {
        acc.push({
          title: n.title || "",
          contentId: n.contentId,
          prettyUrl: n.prettyUrl
        });
      }
      if (Array.isArray(n.children) && n.children.length > 0 && acc.length < maxNodes) {
        this.collectPageTocContentIds(n.children, maxNodes, acc);
      }
    }
    return acc;
  }

  public async getPage(params: {
    map_id?: string;
    content_id?: string;
    toc_id?: string;
    url?: string;
    include_page_sections?: boolean;
  }): Promise<GetPageResponse> {
    // Verify active SSO authentication ONCE at entry (eliminates 15x concurrent session.json writes)
    const authCtx = await this.sessionManager.requireAuthenticatedSession(true);
    const cookieHeader = authCtx.session.cookieHeader;

    let mapId = params.map_id?.trim();
    let contentId = params.content_id?.trim();
    let tocId = params.toc_id?.trim();
    const includePageSections = params.include_page_sections ?? true;

    if (params.url && (!mapId || (!contentId && !tocId))) {
      const resolved = await this.resolvePrettyUrl(params.url, cookieHeader);
      mapId = resolved.mapId;
      contentId = contentId || resolved.contentId;
      tocId = tocId || resolved.tocId;
    }

    if (!mapId) {
      throw new Error(
        "Informe `url` (ex.: https://docs.crowdstrike.com/r/en-US/...) ou `map_id` + `content_id`."
      );
    }

    let matchedNode: any | undefined;
    const pages = await this.getMapPages(mapId, cookieHeader);
    if (!contentId) {
      if (tocId) {
        matchedNode = this.findNodeInToc(
          pages,
          (n) => n.tocId === tocId || n.contentId === tocId
        );
      } else if (pages.length > 0) {
        matchedNode = pages[0];
      }
      if (matchedNode?.contentId) {
        contentId = matchedNode.contentId;
      } else if (tocId) {
        contentId = tocId;
      }
    } else {
      matchedNode = this.findNodeInToc(pages, (n) => n.contentId === contentId);
    }

    if (!contentId) {
      throw new Error(`Não foi possível determinar o content_id para o map_id=${mapId}.`);
    }

    const [metaRes, contentRes] = await Promise.all([
      this.request(
        `/api/khub/maps/${encodeURIComponent(mapId)}/topics/${encodeURIComponent(contentId)}`,
        {},
        true,
        cookieHeader
      ),
      this.request(
        `/api/khub/maps/${encodeURIComponent(mapId)}/topics/${encodeURIComponent(contentId)}/content?target=DESIGNED_READER`,
        {},
        true,
        cookieHeader
      )
    ]);

    if (!contentRes.ok) {
      const errText = await contentRes.text();
      throw new Error(
        `Falha ao obter conteúdo do tópico (${contentRes.status}): ${errText}`
      );
    }

    const htmlContent = await contentRes.text();
    const metaDataObj = metaRes.ok ? ((await metaRes.json()) as any) : {};
    const metadataArr: any[] = Array.isArray(metaDataObj.metadata) ? metaDataObj.metadata : [];

    const title =
      metaDataObj.title ||
      matchedNode?.title ||
      this.getMetaValues(metadataArr, "ft:title")[0] ||
      "Untitled Topic";
    const mapTitle = this.getMetaValues(metadataArr, "ft:publication_title")[0];
    const prettyUrl =
      this.getMetaValues(metadataArr, "ft:prettyUrl")[0] || matchedNode?.prettyUrl;
    const url = prettyUrl
      ? prettyUrl.startsWith("http")
        ? prettyUrl
        : prettyUrl.startsWith("/")
          ? `${BASE_URL}${prettyUrl}`
          : `${BASE_URL}/r/${prettyUrl}`
      : `${BASE_URL}/r/${mapId}/${contentId}`;

    const categories = this.getMetaValues(metadataArr, "category");
    const deliverableType = this.getMetaValues(metadataArr, "deliverable_type")[0];
    const lastUpdated =
      this.getMetaValues(metadataArr, "ft:lastTechChange")[0] ||
      this.getMetaValues(metadataArr, "revised_modified")[0];
    const shortDescription = this.getMetaValues(metadataArr, "ft:description")[0];

    let markdown = `# ${title}\n\n` + this.convertHtmlToMarkdown(htmlContent);

    if (
      includePageSections &&
      matchedNode &&
      Array.isArray(matchedNode.pageToc) &&
      matchedNode.pageToc.length > 0
    ) {
      const subNodes = this.collectPageTocContentIds(matchedNode.pageToc, 15);
      const sectionMarkdowns = await Promise.all(
        subNodes.map(async (sub) => {
          try {
            const subRes = await this.request(
              `/api/khub/maps/${encodeURIComponent(mapId!)}/topics/${encodeURIComponent(sub.contentId)}/content?target=DESIGNED_READER`,
              {},
              true,
              cookieHeader
            );
            if (!subRes.ok) return "";
            const subHtml = await subRes.text();
            const subMd = this.convertHtmlToMarkdown(subHtml);
            return subMd ? `## ${sub.title}\n\n${subMd}` : "";
          } catch {
            return "";
          }
        })
      );
      const validSections = sectionMarkdowns.filter(Boolean);
      if (validSections.length > 0) {
        markdown += `\n\n---\n\n` + validSections.join("\n\n---\n\n");
      }
    }

    let subTopics: TocNodeSummary[] | undefined;
    if (matchedNode) {
      const children = [
        ...(Array.isArray(matchedNode.pageToc) ? matchedNode.pageToc : []),
        ...(Array.isArray(matchedNode.children) ? matchedNode.children : [])
      ];
      if (children.length > 0) {
        subTopics = children.map((c) => this.formatTocNodeSummary(c, 1, 1));
      }
    }

    const cloudEnvironment = resolveCloudEnvironment(authCtx.auth.realmName);
    if (cloudEnvironment.realm !== "us-1") {
      markdown = markdown
        .replace(
          /https:\/\/assets\.falcon\.crowdstrike\.com\/support\/api\/swagger\.html/g,
          cloudEnvironment.swaggerHtmlUrl
        )
        .replace(/https:\/\/api\.crowdstrike\.com/g, cloudEnvironment.apiBaseUrl);
    }

    return {
      title,
      mapId,
      contentId,
      tocId: matchedNode?.tocId || tocId,
      mapTitle,
      url,
      categories,
      deliverableType,
      lastUpdated,
      shortDescription,
      cloudEnvironment,
      markdown,
      subTopics,
      freshness: this.buildFreshness(
        authCtx.auth,
        `docs.crowdstrike.com/api/khub/maps/${mapId}/topics/${contentId}/content`
      )
    };
  }

  public async getLivePortalTaxonomy(
    preVerifiedAuth?: { session: SavedSession; auth: AuthStatusResult }
  ): Promise<LivePortalTaxonomy> {
    const authCtx = preVerifiedAuth || (await this.sessionManager.requireAuthenticatedSession(true));
    const body = {
      query: "",
      clusterSortCriterions: [],
      metadataFilters: [],
      facets: [
        { id: "category" },
        { id: "ft:sourceId" },
        { id: "ft:sourceName" },
        { id: "deliverable_type" }
      ],
      sort: [],
      paging: { perPage: 1, page: 1 },
      contentLocale: "en-US",
      otherQueryParams: {},
      virtualField: "EVERYWHERE",
      scope: "DEFAULT",
      sortId: "relevance"
    };

    const res = await this.request(
      "/api/khub/clustered-search",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      },
      true,
      authCtx.session.cookieHeader
    );

    if (!res.ok) {
      throw new Error(`Falha ao consultar taxonomia ao vivo (${res.status}).`);
    }

    const data = (await res.json()) as any;
    const facets: any[] = Array.isArray(data.facets) ? data.facets : [];

    const catFacet = facets.find((f) => f.key === "category" || f.id === "category");
    const srcFacet = facets.find((f) => f.key === "ft:sourceId" || f.id === "ft:sourceId");
    const delFacet = facets.find(
      (f) => f.key === "deliverable_type" || f.id === "deliverable_type"
    );

    const liveCategories = (catFacet?.rootNodes || []).map((n: any) => ({
      name: String(n.value || n.label || ""),
      count: Number(n.totalResultsCount || 0),
      ...(Array.isArray(n.childNodes) && n.childNodes.length > 0
        ? {
            childNodes: n.childNodes.map((c: any) => ({
              name: String(c.value || c.label || ""),
              count: Number(c.totalResultsCount || 0)
            }))
          }
        : {})
    }));

    const liveSources = (srcFacet?.rootNodes || []).map((n: any) => ({
      sourceId: String(n.value || n.label || ""),
      count: Number(n.totalResultsCount || 0)
    }));

    const liveDeliverableTypes = (delFacet?.rootNodes || []).map((n: any) => ({
      name: String(n.value || n.label || ""),
      count: Number(n.totalResultsCount || 0)
    }));

    const mappedFilterNames = new Set(
      CROWDSTRIKE_TOPICS.map((t) => t.categoryFilter.toLowerCase())
    );
    const unmappedLiveCategories = liveCategories.filter(
      (c: { name: string; count: number }) => !mappedFilterNames.has(c.name.toLowerCase())
    );

    return {
      totalDocumentsInPortal: Number(data.paging?.totalResultsCount || 0),
      liveCategories,
      liveSources,
      liveDeliverableTypes,
      unmappedLiveCategories,
      freshness: this.buildFreshness(authCtx.auth, "docs.crowdstrike.com/api/khub/clustered-search (facets)")
    };
  }

  public async listDocumentationTopics(params: {
    topic_name?: string;
    max_depth?: number;
  }): Promise<{
    totalOfficialTopics: number;
    topics?: CrowdStrikeTopic[];
    officialApiSections?: OfficialApiSection[];
    portalSources?: PortalSourceInfo[];
    liveTaxonomy?: LivePortalTaxonomy;
    selectedTopic?: CrowdStrikeTopic;
    toc?: TocNodeSummary[];
    subCategories?: string[];
    apiCollections?: string[];
    freshness: LiveFreshnessMetadata;
  }> {
    const authCtx = await this.sessionManager.requireAuthenticatedSession(true);

    if (!params.topic_name) {
      const liveTaxonomy = await this.getLivePortalTaxonomy(authCtx);
      return {
        totalOfficialTopics: CROWDSTRIKE_TOPICS.length,
        topics: CROWDSTRIKE_TOPICS,
        officialApiSections: OFFICIAL_API_SECTIONS,
        portalSources: PORTAL_SOURCES,
        liveTaxonomy,
        freshness: this.buildFreshness(authCtx.auth, "docs.crowdstrike.com (live taxonomy)")
      };
    }

    const topic = resolveTopic(params.topic_name);
    if (!topic) {
      throw new Error(
        `Tópico "${params.topic_name}" não encontrado entre os ${CROWDSTRIKE_TOPICS.length} tópicos oficiais. Execute list_documentation_topics sem parâmetros para ver a lista completa.`
      );
    }

    const maxDepth = Math.min(Math.max(params.max_depth || 2, 1), 4);
    const pages = await this.getMapPages(topic.mapId, authCtx.session.cookieHeader);
    const toc = pages.map((node) => this.formatTocNodeSummary(node, 1, maxDepth));

    return {
      totalOfficialTopics: CROWDSTRIKE_TOPICS.length,
      selectedTopic: topic,
      toc,
      subCategories: topic.subCategories,
      apiCollections: topic.apiCollections,
      freshness: this.buildFreshness(
        authCtx.auth,
        `docs.crowdstrike.com/api/khub/maps/${topic.mapId}/pages`
      )
    };
  }

  public async sweepCategorySolutions(params: {
    topic_name: string;
    query?: string;
    include_release_notes?: boolean;
    include_api_reference?: boolean;
    max_toc_depth?: number;
    page_size?: number;
  }) {
    const authCtx = await this.sessionManager.requireAuthenticatedSession(true);
    const topic = resolveTopic(params.topic_name);
    if (!topic) {
      const validNames = CROWDSTRIKE_TOPICS.map((t) => t.name).join(", ");
      throw new Error(
        `Tópico "${params.topic_name}" não encontrado. Tópicos válidos (${CROWDSTRIKE_TOPICS.length}): ${validNames}`
      );
    }

    const queryText = (params.query || "").trim();
    const maxTocDepth = Math.min(Math.max(params.max_toc_depth || 2, 1), 3);
    const pageSize = Math.min(Math.max(params.page_size || 8, 1), 20);
    const includeApiRef = params.include_api_reference ?? true;
    const includeReleaseNotes = params.include_release_notes ?? true;

    const isSpecialSource =
      topic.id === "sensor-events-search" ||
      topic.id === "crowdstrike-query-language" ||
      topic.id === "crowdstrike-apis";

    const tocPromise = this.getMapPages(topic.mapId, authCtx.session.cookieHeader);

    const productDocsPromise = this.searchDocumentation(
      {
        query: queryText,
        topic_filter: topic.name,
        deliverable_type: isSpecialSource ? undefined : "Product Documentation",
        page_size: pageSize,
        page: 1
      },
      authCtx
    );

    const apiRefPromise = includeApiRef
      ? this.searchDocumentation(
          {
            query: queryText ? `${queryText} ${topic.name}` : topic.name,
            deliverable_type: "API Reference",
            page_size: pageSize,
            page: 1
          },
          authCtx
        ).catch(() => null)
      : Promise.resolve(null);

    const releaseNotesPromise = includeReleaseNotes
      ? this.searchDocumentation(
          topic.publicationIdFilter
            ? {
                query: queryText || topic.name,
                source_filter: "intel_release_notes",
                page_size: pageSize,
                page: 1
              }
            : isSpecialSource
              ? {
                  query: queryText || topic.name,
                  deliverable_type: "Release Notes",
                  page_size: pageSize,
                  page: 1
                }
              : {
                  query: queryText,
                  topic_filter: topic.name,
                  deliverable_type: "Release Notes",
                  page_size: pageSize,
                  page: 1
                },
          authCtx
        ).catch(() => null)
      : Promise.resolve(null);

    const [pages, productDocs, apiRefDocs, releaseNotes] = await Promise.all([
      tocPromise,
      productDocsPromise,
      apiRefPromise,
      releaseNotesPromise
    ]);

    const tocSolutions = pages.map((node) => this.formatTocNodeSummary(node, 1, maxTocDepth));

    return {
      topic,
      query: queryText || null,
      tocSolutions,
      productDocumentation: {
        totalResultsCount: productDocs.totalResultsCount,
        results: productDocs.results
      },
      ...(includeApiRef && apiRefDocs
        ? {
            apiReferenceDocumentation: {
              totalResultsCount: apiRefDocs.totalResultsCount,
              results: apiRefDocs.results
            }
          }
        : {}),
      ...(includeReleaseNotes && releaseNotes
        ? {
            releaseNotes: {
              totalResultsCount: releaseNotes.totalResultsCount,
              results: releaseNotes.results
            }
          }
        : {}),
      mappedSwaggerCollections: topic.apiCollections || [],
      freshness: this.buildFreshness(
        authCtx.auth,
        `docs.crowdstrike.com (live category sweep: ${topic.name})`
      )
    };
  }
}
