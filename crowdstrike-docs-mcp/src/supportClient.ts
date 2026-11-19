import { spawn } from "node:child_process";
import WebSocket from "ws";
import TurndownService from "turndown";
// @ts-ignore
import { gfm } from "turndown-plugin-gfm";
import { SessionManager } from "./session.js";

const SUPPORT_PORTAL_BASE = "https://supportportal.crowdstrike.com";
const CDP_PORT = 9222;

export interface SupportCaseItem {
  id: string;
  caseNumber: string;
  subject: string;
  status: string;
  productArea: string;
  productTopic?: string;
  createdDate: string;
  lastModifiedDate: string;
  contactName: string;
  url: string;
}

export interface SupportCaseComment {
  author: string;
  date: string;
  text: string;
  rawText: string;
}

export interface SupportFreshnessInfo {
  fetchedAt: string;
  source: string;
  cacheBypassed: true;
}

export interface SupportCaseDetail {
  id: string;
  caseNumber: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  productArea: string;
  productTopic?: string;
  cid?: string;
  preferredTimeZone?: string;
  contactName: string;
  commentsCount: number;
  comments: SupportCaseComment[];
  url: string;
  markdown: string;
  freshness: SupportFreshnessInfo;
}

export interface SupportKbArticleItem {
  title: string;
  url: string;
  articleType?: string;
  snippet?: string;
  publishedDate?: string;
}

export interface SupportKbArticleDetail {
  title: string;
  url: string;
  solution?: string;
  cloud?: string;
  publishedDate?: string;
  markdown: string;
  freshness: SupportFreshnessInfo;
}

export interface SupportAuthStatusResult {
  authenticated: boolean;
  userDisplayName?: string;
  activeUrl?: string;
  totalCasesCount?: number;
  openCasesCount?: number;
  closedCasesCount?: number;
  message: string;
  freshness: SupportFreshnessInfo;
}

export class SupportPortalClient {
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
  }

  /**
   * Ensure Chrome is running with remote debugging port 9222.
   */
  public async ensureChromeRunning(): Promise<boolean> {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
      if (res.ok) return true;
    } catch {
      // Not running, launch
    }

    const chromeExe = this.sessionManager.findChromeExecutable();
    const child = spawn(
      chromeExe,
      [
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${this.sessionManager.chromeProfileDir}`,
        `${SUPPORT_PORTAL_BASE}/s/`
      ],
      {
        detached: true,
        stdio: "ignore"
      }
    );
    child.unref();

    const deadline = Date.now() + 12000;
    while (Date.now() < deadline) {
      try {
        const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
        if (res.ok) return true;
      } catch {
        // Retry
      }
      await new Promise((r) => setTimeout(r, 600));
    }
    return false;
  }

  /**
   * Find or open a tab with supportportal.crowdstrike.com
   */
  private async getOrOpenSupportPage(): Promise<{ wsUrl: string; targetId?: string }> {
    await this.ensureChromeRunning();

    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    if (!listRes.ok) {
      throw new Error(`Falha ao conectar no Chrome na porta ${CDP_PORT}.`);
    }
    const pages = (await listRes.json()) as Array<{
      id: string;
      url: string;
      webSocketDebuggerUrl?: string;
      type: string;
    }>;

    // Prefer an existing support portal page
    const existing = pages.find(
      (p) => p.url && p.url.includes("supportportal.crowdstrike.com") && p.webSocketDebuggerUrl
    );
    if (existing && existing.webSocketDebuggerUrl) {
      return { wsUrl: existing.webSocketDebuggerUrl, targetId: existing.id };
    }

    // Open a new tab in Chrome using /json/new
    const newRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?${encodeURIComponent(SUPPORT_PORTAL_BASE + "/s/")}`, {
      method: "PUT"
    });
    if (newRes.ok) {
      const newPage = (await newRes.json()) as { id: string; webSocketDebuggerUrl?: string };
      if (newPage.webSocketDebuggerUrl) {
        await new Promise((r) => setTimeout(r, 1500));
        return { wsUrl: newPage.webSocketDebuggerUrl, targetId: newPage.id };
      }
    }

    // Fallback: use first available page
    const anyPage = pages.find((p) => p.type === "page" && p.webSocketDebuggerUrl);
    if (anyPage && anyPage.webSocketDebuggerUrl) {
      return { wsUrl: anyPage.webSocketDebuggerUrl, targetId: anyPage.id };
    }

    throw new Error("Nenhuma aba ativa do Chrome disponível para comunicação CDP.");
  }

  /**
   * Send a CDP command to a target WebSocket
   */
  private sendCdp(ws: WebSocket, method: string, params: Record<string, any> = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      const id = Math.floor(Math.random() * 1000000);
      const timer = setTimeout(() => {
        ws.off("message", handler);
        reject(new Error(`Timeout aguardando resposta do método CDP ${method}`));
      }, 25000);

      const handler = (data: WebSocket.RawData) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.id === id) {
            clearTimeout(timer);
            ws.off("message", handler);
            if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
            else resolve(msg.result);
          }
        } catch {
          // Ignore unrelated messages
        }
      };

      ws.on("message", handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  private buildFreshness(url: string): SupportFreshnessInfo {
    return {
      fetchedAt: new Date().toISOString(),
      source: `${url} (live CDP, cache disabled)`,
      cacheBypassed: true
    };
  }

  /**
   * Navigate a page and poll evaluate expression until non-null or timeout
   */
  private async navigateAndEvaluate<T>(
    url: string,
    evalExpression: string,
    timeoutMs = 18000
  ): Promise<T> {
    const { wsUrl } = await this.getOrOpenSupportPage();
    const ws = new WebSocket(wsUrl);

    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("Timeout conectando ao WebSocket CDP")), 5000);
      ws.once("open", () => {
        clearTimeout(t);
        resolve();
      });
      ws.once("error", reject);
    });

    try {
      // Disable browser network cache via CDP so Support Portal always returns live fresh data
      try {
        await this.sendCdp(ws, "Network.enable");
        await this.sendCdp(ws, "Network.setCacheDisabled", { cacheDisabled: true });
      } catch {
        // Non-fatal if target does not support Network.setCacheDisabled
      }

      // Navigate
      await this.sendCdp(ws, "Page.navigate", { url });

      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        const evalRes = await this.sendCdp(ws, "Runtime.evaluate", {
          expression: evalExpression,
          returnByValue: true,
          awaitPromise: true
        });

        const value = evalRes?.result?.value;
        if (value !== undefined && value !== null) {
          if (typeof value === "object" && (value as any).__authRequired) {
            throw new Error(
              `⚠️ [CROWDSTRIKE_SUPPORT_AUTH_REQUIRED] Sessão do Support Portal (supportportal.crowdstrike.com) não autenticada ou expirada (redirecionado para ${(value as any).url || "/s/login/"}). Abra o portal no Chrome e selecione 'Login with Falcon'.`
            );
          }
          return value as T;
        }
        await new Promise((r) => setTimeout(r, 600));
      }

      throw new Error(`Timeout de ${timeoutMs / 1000}s aguardando carregamento da página em ${url}.`);
    } finally {
      ws.close();
    }
  }

  /**
   * Check authentication status on supportportal.crowdstrike.com
   */
  public async checkAuthStatus(): Promise<SupportAuthStatusResult> {
    const targetUrl = `${SUPPORT_PORTAL_BASE}/s/cases`;
    try {
      const result = await this.navigateAndEvaluate<{
        authenticated: boolean;
        userDisplayName?: string;
        activeUrl: string;
        totalCasesCount?: number;
        openCasesCount?: number;
        closedCasesCount?: number;
      }>(
        targetUrl,
        `(() => {
          const url = window.location.href;
          if (url.includes('/s/login/')) {
            return { authenticated: false, activeUrl: url };
          }
          
          const bodyText = document.body.innerText || '';
          let userDisplayName = null;
          const userEl = document.querySelector('c-cdx_profile-menu, .profile-name, .cdx-profile-menu__user-name');
          if (userEl && userEl.innerText && userEl.innerText.trim().length > 0) {
            userDisplayName = userEl.innerText.trim();
          }
          if (!userDisplayName) {
            const m = bodyText.match(/Search\\.\\.\\.\\n([A-Z][a-zA-Z ]+)\\n/);
            if (m) userDisplayName = m[1].trim();
          }

          const hasCases = bodyText.includes('Case View') || bodyText.includes('All Cases');
          if (!hasCases && !userDisplayName && !url.includes('/s/cases')) {
            return null;
          }

          let openCount = 0;
          let closedCount = 0;
          let newCount = 0;
          const openM = bodyText.match(/Open Cases\\n(\\d+)/);
          if (openM) openCount = parseInt(openM[1], 10);
          const closedM = bodyText.match(/Closed Cases\\n(\\d+)/);
          if (closedM) closedCount = parseInt(closedM[1], 10);
          const newM = bodyText.match(/New Cases\\n(\\d+)/);
          if (newM) newCount = parseInt(newM[1], 10);

          return {
            authenticated: true,
            userDisplayName: userDisplayName || undefined,
            activeUrl: url,
            openCasesCount: openCount,
            closedCasesCount: closedCount,
            totalCasesCount: openCount + closedCount + newCount
          };
        })()`,
        15000
      );

      if (!result.authenticated) {
        return {
          authenticated: false,
          activeUrl: result.activeUrl,
          message:
            "Sessão no CrowdStrike Customer Center (supportportal.crowdstrike.com) não autenticada. Abra o portal no navegador e selecione 'Login with Falcon'.",
          freshness: this.buildFreshness(targetUrl)
        };
      }

      const displayLabel = result.userDisplayName || "usuário autenticado";
      return {
        authenticated: true,
        userDisplayName: result.userDisplayName,
        activeUrl: result.activeUrl,
        openCasesCount: result.openCasesCount,
        closedCasesCount: result.closedCasesCount,
        totalCasesCount: result.totalCasesCount,
        message: `Autenticado com sucesso no Customer Center como "${displayLabel}". Casos totais: ${result.totalCasesCount || 0} (${result.openCasesCount || 0} abertos, ${result.closedCasesCount || 0} fechados).`,
        freshness: this.buildFreshness(targetUrl)
      };
    } catch (err: any) {
      return {
        authenticated: false,
        message: `Não foi possível verificar status do Support Portal: ${err.message}`,
        freshness: this.buildFreshness(targetUrl)
      };
    }
  }

  /**
   * List support cases of the logged-in user
   */
  public async listCases(options?: {
    status?: "All" | "Open" | "New" | "Closed";
    search?: string;
  }): Promise<{
    summary: {
      total: number;
      open: number;
      new: number;
      closed: number;
      filterApplied: string;
    };
    cases: SupportCaseItem[];
    freshness: SupportFreshnessInfo;
  }> {
    const casesUrl = `${SUPPORT_PORTAL_BASE}/s/cases`;
    const rawCases = await this.navigateAndEvaluate<any[]>(
      casesUrl,
      `(() => {
        if (window.location.href.includes('/s/login/')) {
          return { __authRequired: true, url: window.location.href };
        }
        const el = document.querySelector('c-cdx_case-support-cases');
        const ct = el?.shadowRoot?.querySelector('c-cdx_custom-table');
        const dt = ct?.shadowRoot?.querySelector('lightning-datatable');
        if (dt && dt.data && typeof dt.data === 'object') {
          return JSON.parse(JSON.stringify(dt.data));
        }
        return null;
      })()`,
      15000
    );

    const allMapped: SupportCaseItem[] = (rawCases || []).map((c: any) => ({
      id: c.Id,
      caseNumber: c.CaseNumber,
      subject: c.Subject || "",
      status: c.Status || "",
      productArea: c.ProductArea || c.Falcon_Product_Area__c || "",
      productTopic: c.Falcon_Topic__c || undefined,
      createdDate: c.CreatedDate || "",
      lastModifiedDate: c.LastModifiedDate || "",
      contactName: c["Contact.Name"] || c.Contact?.Name || "",
      url: `${SUPPORT_PORTAL_BASE}/s/case/${c.Id}`
    }));

    const totalCount = allMapped.length;
    const openCount = allMapped.filter((c) => c.status.toLowerCase() === "open").length;
    const newCount = allMapped.filter((c) => c.status.toLowerCase() === "new").length;
    const closedCount = allMapped.filter((c) => c.status.toLowerCase() === "closed").length;

    let filtered = allMapped;
    const statusFilter = options?.status || "All";
    if (statusFilter === "Open") {
      filtered = filtered.filter((c) => c.status.toLowerCase() !== "closed");
    } else if (statusFilter === "Closed") {
      filtered = filtered.filter((c) => c.status.toLowerCase() === "closed");
    } else if (statusFilter === "New") {
      filtered = filtered.filter((c) => c.status.toLowerCase() === "new");
    }

    if (options?.search && options.search.trim().length > 0) {
      const q = options.search.toLowerCase().trim();
      filtered = filtered.filter(
        (c) =>
          c.caseNumber.toLowerCase().includes(q) ||
          c.subject.toLowerCase().includes(q) ||
          c.productArea.toLowerCase().includes(q) ||
          (c.productTopic && c.productTopic.toLowerCase().includes(q))
      );
    }

    return {
      summary: {
        total: totalCount,
        open: openCount,
        new: newCount,
        closed: closedCount,
        filterApplied: statusFilter
      },
      cases: filtered,
      freshness: this.buildFreshness(casesUrl)
    };
  }

  /**
   * Get full details of a specific case by Id or Case Number
   */
  public async getCase(caseIdOrNumber: string): Promise<SupportCaseDetail> {
    let resolvedId = caseIdOrNumber.trim();
    let cachedItem: SupportCaseItem | undefined;

    // Resolve case number to Salesforce Id if numeric
    if (/^\d+$/.test(resolvedId)) {
      const list = await this.listCases({ status: "All" });
      cachedItem = list.cases.find(
        (c) => c.caseNumber === resolvedId || c.id === resolvedId
      );
      if (cachedItem) {
        resolvedId = cachedItem.id;
      }
    }

    const detailUrl = `${SUPPORT_PORTAL_BASE}/s/case/${resolvedId}`;

    const raw = await this.navigateAndEvaluate<{
      recordId: string;
      fields: Record<string, string>;
      texts: string[];
      comments: Array<{ text: string; date: string; rawText: string }>;
      bodyText: string;
    }>(
      detailUrl,
      `(() => {
        if (window.location.href.includes('/s/login/')) {
          return { __authRequired: true, url: window.location.href };
        }
        const el = document.querySelector('c-cdx_case-details');
        if (!el || !el.shadowRoot) return null;

        const form = el.shadowRoot.querySelector('lightning-record-view-form');
        const commentsComp = el.shadowRoot.querySelector('c-cdx_case-details-case-comments');
        if (!form) return null;

        const texts = Array.from(form.querySelectorAll('lightning-formatted-text')).map(t => t.value || t.innerText || '');
        if (texts.length === 0 || !texts[0]) return null;

        const fields = {};
        const outputFields = Array.from(form.querySelectorAll('lightning-output-field'));
        for (const f of outputFields) {
          fields[f.fieldName] = f.innerText?.trim();
        }

        const comments = [];
        if (commentsComp?.shadowRoot) {
          const lis = Array.from(commentsComp.shadowRoot.querySelectorAll('li'));
          for (const li of lis) {
            const rich = li.querySelector('lightning-formatted-rich-text')?.value || li.innerText || '';
            const dt = li.querySelector('lightning-formatted-date-time')?.value || '';
            comments.push({
              text: rich.trim(),
              date: dt,
              rawText: li.innerText?.trim() || ''
            });
          }
        }

        return {
          recordId: form.recordId,
          fields,
          texts,
          comments,
          bodyText: document.body.innerText || ''
        };
      })()`,
      18000
    );

    const subject = raw.texts[0] || cachedItem?.subject || "";
    const description = raw.texts[1] || "";
    const priority = raw.fields["Priority"]?.replace(/^Priority\s*/i, "").trim() || "P3 - Default";
    const productArea =
      raw.fields["Falcon_Product_Area__c"]?.replace(/^Product Area\s*/i, "").trim() ||
      cachedItem?.productArea ||
      "";
    const productTopic =
      raw.fields["Falcon_Topic__c"]?.replace(/^Product Topic\s*/i, "").trim() ||
      cachedItem?.productTopic;
    const cid = raw.fields["CID__c"]?.replace(/^CID\s*/i, "").trim() || undefined;
    const preferredTimeZone =
      raw.fields["Preferred_Working_Time_Zone__c"]?.replace(/^Preferred Working Time Zone\s*/i, "").trim() ||
      undefined;
    const resolvedContactName =
      cachedItem?.contactName ||
      raw.fields["ContactId"]?.replace(/^Contact\s*/i, "").trim() ||
      "Authenticated Customer";

    // Determine status
    let status = cachedItem?.status || "Open";
    if (raw.bodyText.includes("Status: Closed") || raw.comments.some((c) => c.rawText.includes("This case has been closed"))) {
      status = "Closed";
    }

    const parsedComments: SupportCaseComment[] = raw.comments.map((c) => {
      let author = "CrowdStrike Support";
      if (
        resolvedContactName !== "Authenticated Customer" &&
        (c.rawText.includes(`${resolvedContactName} •`) ||
          (c.rawText.startsWith("Hello") && c.rawText.includes(resolvedContactName)))
      ) {
        author = resolvedContactName;
      } else if (
        (resolvedContactName !== "Authenticated Customer" &&
          c.rawText.includes(`To: ${resolvedContactName}`)) ||
        c.rawText.includes("CrowdStrike Support")
      ) {
        const supportMatch = c.rawText.match(/(?:Thank you,\s*([A-Za-z ]+)|([A-Za-z ]+)\s*•\s*\d)/);
        author = supportMatch
          ? `CrowdStrike Support (${(supportMatch[1] || supportMatch[2]).trim()})`
          : "CrowdStrike Support";
      }

      return {
        author,
        date: c.date,
        text: this.turndown.turndown(c.text),
        rawText: c.rawText
      };
    });

    let markdown = `# Support Case: ${caseIdOrNumber}\n\n`;
    markdown += `**Subject:** ${subject}\n\n`;
    markdown += `| Field | Value |\n| :--- | :--- |\n`;
    markdown += `| **Status** | ${status} |\n`;
    markdown += `| **Priority** | ${priority} |\n`;
    markdown += `| **Product Area** | ${productArea} |\n`;
    if (productTopic) markdown += `| **Product Topic** | ${productTopic} |\n`;
    if (cid) markdown += `| **CID** | ${cid} |\n`;
    if (preferredTimeZone) markdown += `| **Timezone** | ${preferredTimeZone} |\n`;
    markdown += `| **Case URL** | [View in Customer Center](${detailUrl}) |\n\n`;

    markdown += `## Description\n\n${description}\n\n`;

    markdown += `## Thread History (${parsedComments.length} updates)\n\n`;
    for (const [i, comm] of parsedComments.entries()) {
      markdown += `### ${i + 1}. ${comm.author} — ${comm.date || "Recent"}\n\n`;
      markdown += `${comm.text}\n\n---\n\n`;
    }

    return {
      id: raw.recordId || resolvedId,
      caseNumber: caseIdOrNumber,
      subject,
      description,
      status,
      priority,
      productArea,
      productTopic,
      cid,
      preferredTimeZone,
      contactName: resolvedContactName,
      commentsCount: parsedComments.length,
      comments: parsedComments,
      url: detailUrl,
      markdown,
      freshness: this.buildFreshness(detailUrl)
    };
  }

  /**
   * Search Knowledge Base (Tech Alerts, Release Notes, KBs) via Coveo Quantic
   */
  public async searchKnowledgeBase(
    query: string,
    options?: { tab?: "All" | "Support Knowledge" | "Product Documentation"; limit?: number }
  ): Promise<{
    query: string;
    totalResults: number;
    results: SupportKbArticleItem[];
    freshness: SupportFreshnessInfo;
  }> {
    const tab = options?.tab || "All";
    const limit = options?.limit || 10;
    const searchUrl = `${SUPPORT_PORTAL_BASE}/s/knowledge-base#q=${encodeURIComponent(query)}&tab=${encodeURIComponent(tab)}`;

    const raw = await this.navigateAndEvaluate<{
      totalCount: number;
      bodyText: string;
      deepLinks: Array<{ text: string; href: string }>;
    }>(
      searchUrl,
      `(() => {
        if (window.location.href.includes('/s/login/')) {
          return { __authRequired: true, url: window.location.href };
        }
        const bodyText = document.body.innerText || '';
        const isNoResults = bodyText.includes('No filters available') || bodyText.includes('No results') || bodyText.includes('0 results');
        if (!bodyText.includes('Results') && !bodyText.includes('Result') && !isNoResults) return null;

        const deepLinks = [];
        const seenUrls = new Set();
        const traverse = (node) => {
          if (!node) return;
          if (node.querySelectorAll) {
            const links = Array.from(node.querySelectorAll('a')).filter(a => a.href && a.href.includes('/s/article/'));
            for (const l of links) {
              const text = l.innerText.trim();
              if (text && text.length > 5 && !seenUrls.has(l.href)) {
                seenUrls.add(l.href);
                deepLinks.push({ text, href: l.href });
              }
            }
            const hosts = Array.from(node.querySelectorAll('*')).filter(e => e.shadowRoot);
            for (const h of hosts) traverse(h.shadowRoot);
          }
        };
        traverse(document.body);

        if (deepLinks.length === 0 && !isNoResults) return null;

        let totalCount = deepLinks.length;
        const countMatch = bodyText.match(/Results\\s+\\d+-\\d+\\s+of\\s+([\\d,]+)/i);
        if (countMatch) {
          totalCount = parseInt(countMatch[1].replace(/,/g, ''), 10);
        } else if (isNoResults) {
          totalCount = 0;
        }

        return { totalCount, bodyText, deepLinks };
      })()`,
      18000
    );

    const results: SupportKbArticleItem[] = (raw.deepLinks || []).slice(0, limit).map((link) => {
      let articleType: string | undefined;
      const titleLower = link.text.toLowerCase();
      if (titleLower.includes("tech alert")) articleType = "TECH ALERT";
      else if (titleLower.includes("release notes")) articleType = "RELEASE NOTES";
      else if (titleLower.startsWith("how to")) articleType = "HOW TO ARTICLE";
      else if (titleLower.startsWith("why") || titleLower.startsWith("is ") || titleLower.includes("?")) articleType = "Q&A";
      else articleType = "KB";

      return {
        title: link.text,
        url: link.href,
        articleType
      };
    });

    return {
      query,
      totalResults: raw.totalCount || results.length,
      results,
      freshness: this.buildFreshness(searchUrl)
    };
  }

  /**
   * Get complete article / Tech Alert in Markdown
   */
  public async getArticle(urlOrSlug: string): Promise<SupportKbArticleDetail> {
    let targetUrl = urlOrSlug.trim();
    if (!targetUrl.startsWith("http")) {
      targetUrl = `${SUPPORT_PORTAL_BASE}/s/article/${targetUrl}`;
    }

    const raw = await this.navigateAndEvaluate<{
      title: string;
      metaText: string;
      html: string;
    }>(
      targetUrl,
      `(() => {
        if (window.location.href.includes('/s/login/')) {
          return { __authRequired: true, url: window.location.href };
        }
        const art = document.querySelector('c-cdx_knowledge-article');
        if (!art || !art.shadowRoot) return null;
        const shadow = art.shadowRoot;
        const title = shadow.querySelector('h1, .slds-page-header__title, .cdx-c-font-size_4x-large')?.innerText?.trim() || document.title;
        const rts = Array.from(shadow.querySelectorAll('lightning-formatted-rich-text'));
        if (rts.length === 0) return null;

        const html = rts.map(rt => rt.value).join('\\n');
        const metaText = shadow.innerText || '';
        
        return {
          title,
          metaText: metaText.slice(0, 800),
          html
        };
      })()`,
      18000
    );

    const meta = raw.metaText || "";
    const cloudMatch = meta.match(/Cloud:\s*([^\n]+)/i);
    const solutionMatch = meta.match(/Solution:\s*([^\n]+)/i);
    const dateMatch = meta.match(/Published Date:\s*([^\n]+)/i);

    const cloud = cloudMatch ? cloudMatch[1].trim() : undefined;
    const solution = solutionMatch ? solutionMatch[1].trim() : undefined;
    const publishedDate = dateMatch ? dateMatch[1].trim() : undefined;

    let markdown = `# ${raw.title}\n\n`;
    if (cloud || solution || publishedDate) {
      markdown += `| Metadata | Details |\n| :--- | :--- |\n`;
      if (publishedDate) markdown += `| **Published Date** | ${publishedDate} |\n`;
      if (solution) markdown += `| **Solution** | ${solution} |\n`;
      if (cloud) markdown += `| **Cloud Instances** | ${cloud} |\n`;
      markdown += `| **Original Article** | [${raw.title}](${targetUrl}) |\n\n`;
    }

    markdown += this.turndown.turndown(raw.html);

    return {
      title: raw.title,
      url: targetUrl,
      solution,
      cloud,
      publishedDate,
      markdown,
      freshness: this.buildFreshness(targetUrl)
    };
  }
}
