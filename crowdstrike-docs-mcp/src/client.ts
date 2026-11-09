import * as cheerio from "cheerio";
import TurndownService from "turndown";
// @ts-ignore
import { gfm } from "turndown-plugin-gfm";
import { SessionManager } from "./session.js";
import { CROWDSTRIKE_TOPICS, CrowdStrikeTopic, resolveTopic } from "./topics.js";
import { CloudEnvironmentInfo, resolveCloudEnvironment } from "./swagger.js";

const BASE_URL = "https://docs.crowdstrike.com";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36";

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
  totalResultsCount: number;
  currentPage: number;
  isLastPage: boolean;
  results: SearchResultItem[];
  availableCategories?: Array<{ name: string; count: number }>;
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
}

export class CrowdStrikeDocsClient {
  private readonly sessionManager: SessionManager;
  private readonly turndown: TurndownService;
  private readonly mapPagesCache = new Map<string, any[]>();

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

  private async getValidCookieHeader(): Promise<string> {
    let saved = this.sessionManager.loadSavedSession();
    if (saved) {
      return saved.cookieHeader;
    }
    const status = await this.sessionManager.checkAuthStatus(true);
    if (status.authenticated) {
      saved = this.sessionManager.loadSavedSession();
      if (saved) return saved.cookieHeader;
    }
    throw new Error(
      "Sessão SSO não encontrada ou expirada em docs.crowdstrike.com. Execute a tool `crowdstrike_login` para autenticar."
    );
  }

  private async request(
    endpoint: string,
    init: RequestInit = {},
    retryOnAuthFailure = true
  ): Promise<Response> {
    const cookieHeader = await this.getValidCookieHeader();
    const url = endpoint.startsWith("http") ? endpoint : `${BASE_URL}${endpoint}`;

    const headers: Record<string, string> = {
      cookie: cookieHeader,
      "ft-calling-app": "ft/turnkey-portal",
      "user-agent": USER_AGENT,
      accept: "application/json, text/html, */*",
      ...(init.headers as Record<string, string> | undefined)
    };

    const res = await fetch(url, {
      ...init,
      headers
    });

    const setCookies =
      typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
    if (setCookies.length > 0) {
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
        `Acesso negado (${res.status}) em ${endpoint}. Sua sessão SSO expirou. Execute a tool \`crowdstrike_login\` para renovar a sessão.`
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

  public async searchDocumentation(params: {
    query: string;
    topic_filter?: string;
    sub_category?: string;
    deliverable_type?: string;
    page_size?: number;
    page?: number;
  }): Promise<SearchDocumentationResponse> {
    const query = (params.query || "").trim();
    const pageSize = Math.min(Math.max(params.page_size || 10, 1), 50);
    const page = Math.max(params.page || 1, 1);

    const metadataFilters: any[] = [];
    let appliedTopicFilter: string | undefined;

    if (params.sub_category) {
      metadataFilters.push({
        key: "category",
        valueFilter: {
          values: [params.sub_category],
          negative: false
        }
      });
      appliedTopicFilter = params.sub_category;
    } else if (params.topic_filter) {
      const rawParts = params.topic_filter
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const categoryValues: string[] = [];
      let useSensorEventsSource = false;
      let useApiReferenceDeliverable = false;

      for (const part of rawParts) {
        const resolved = resolveTopic(part);
        if (resolved) {
          if (resolved.id === "sensor-events-search" && rawParts.length === 1) {
            useSensorEventsSource = true;
          } else if (resolved.id === "crowdstrike-apis") {
            useApiReferenceDeliverable = true;
          } else {
            categoryValues.push(resolved.categoryFilter);
          }
        } else {
          categoryValues.push(part);
        }
      }

      if (useSensorEventsSource) {
        metadataFilters.push({
          key: "ft:sourceId",
          valueFilter: {
            values: ["sensorevents"],
            negative: false
          }
        });
        appliedTopicFilter = "Sensor Events Search (ft:sourceId=sensorevents)";
      } else {
        const appliedLabels: string[] = [];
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
        if (appliedLabels.length > 0) {
          appliedTopicFilter = appliedLabels.join(" + ");
        }
      }
    }

    if (params.deliverable_type) {
      metadataFilters.push({
        key: "deliverable_type",
        valueFilter: {
          values: [params.deliverable_type],
          negative: false
        }
      });
    }

    const body = {
      query,
      clusterSortCriterions: [],
      metadataFilters,
      facets: [{ id: "ft:sourceName" }, { id: "category" }, { id: "deliverable_type" }],
      sort: [],
      paging: {
        perPage: pageSize,
        page
      },
      contentLocale: "en-US",
      otherQueryParams: query ? { q: query } : {},
      virtualField: "EVERYWHERE",
      scope: "DEFAULT",
      sortId: "relevance"
    };

    const res = await this.request("/api/khub/clustered-search", {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(body)
    });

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
      query,
      appliedTopicFilter,
      totalResultsCount: data.paging?.totalResultsCount ?? items.length,
      currentPage: data.paging?.currentPage ?? page,
      isLastPage: data.paging?.isLastPage ?? true,
      results: items,
      availableCategories
    };
  }

  public async getMapPages(mapId: string): Promise<any[]> {
    if (this.mapPagesCache.has(mapId)) {
      return this.mapPagesCache.get(mapId)!;
    }
    const res = await this.request(`/api/khub/maps/${encodeURIComponent(mapId)}/pages`);
    if (!res.ok) {
      return [];
    }
    const data = (await res.json()) as any;
    const paginatedToc = Array.isArray(data.paginatedToc) ? data.paginatedToc : [];
    this.mapPagesCache.set(mapId, paginatedToc);
    return paginatedToc;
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

  public async resolvePrettyUrl(rawUrl: string): Promise<{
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
        tocId: matchedTopic.tocId
      };
    }

    cleaned = cleaned
      .replace(/^https?:\/\/docs\.crowdstrike\.com/i, "")
      .replace(/^\/?(r|go)\//i, "")
      .replace(/^\/+|\/+$/g, "");

    const res = await this.request("/internal/api/webapp/pretty-url/reader", {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        prettyUrl: cleaned,
        forcedTocId: null
      })
    });

    if (res.ok) {
      const data = (await res.json()) as { documentId?: string; tocId?: string };
      if (data?.documentId) {
        return {
          mapId: data.documentId,
          tocId: data.tocId || undefined
        };
      }
    }

    // Fallback: search by prettyUrl or title in clustered-search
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
    let mapId = params.map_id?.trim();
    let contentId = params.content_id?.trim();
    let tocId = params.toc_id?.trim();
    const includePageSections = params.include_page_sections ?? true;

    if (params.url && (!mapId || (!contentId && !tocId))) {
      const resolved = await this.resolvePrettyUrl(params.url);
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
    if (!contentId) {
      const pages = await this.getMapPages(mapId);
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
        // In some custom pages tocId is already contentId
        contentId = tocId;
      }
    } else {
      const pages = await this.getMapPages(mapId);
      matchedNode = this.findNodeInToc(pages, (n) => n.contentId === contentId);
    }

    if (!contentId) {
      throw new Error(`Não foi possível determinar o content_id para o map_id=${mapId}.`);
    }

    const [metaRes, contentRes] = await Promise.all([
      this.request(
        `/api/khub/maps/${encodeURIComponent(mapId)}/topics/${encodeURIComponent(contentId)}`
      ),
      this.request(
        `/api/khub/maps/${encodeURIComponent(mapId)}/topics/${encodeURIComponent(contentId)}/content?target=DESIGNED_READER`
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
              `/api/khub/maps/${encodeURIComponent(mapId!)}/topics/${encodeURIComponent(sub.contentId)}/content?target=DESIGNED_READER`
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

    const savedSession = this.sessionManager.loadSavedSession();
    const cloudEnvironment = resolveCloudEnvironment(savedSession?.realmName);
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
      subTopics
    };
  }

  public async listDocumentationTopics(params: {
    topic_name?: string;
    max_depth?: number;
  }): Promise<{
    totalOfficialTopics: number;
    topics?: CrowdStrikeTopic[];
    selectedTopic?: CrowdStrikeTopic;
    toc?: TocNodeSummary[];
    subCategories?: string[];
  }> {
    if (!params.topic_name) {
      return {
        totalOfficialTopics: CROWDSTRIKE_TOPICS.length,
        topics: CROWDSTRIKE_TOPICS
      };
    }

    const topic = resolveTopic(params.topic_name);
    if (!topic) {
      throw new Error(
        `Tópico "${params.topic_name}" não encontrado entre os 30 tópicos oficiais. Execute list_documentation_topics sem parâmetros para ver a lista completa.`
      );
    }

    const maxDepth = Math.min(Math.max(params.max_depth || 2, 1), 4);
    const pages = await this.getMapPages(topic.mapId);
    const toc = pages.map((node) => this.formatTocNodeSummary(node, 1, maxDepth));

    return {
      totalOfficialTopics: CROWDSTRIKE_TOPICS.length,
      selectedTopic: topic,
      toc,
      subCategories: topic.subCategories
    };
  }
}
