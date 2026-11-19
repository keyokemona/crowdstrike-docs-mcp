import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import WebSocket from "ws";
import { CloudEnvironmentInfo, resolveCloudEnvironment } from "./swagger.js";

export interface SavedSession {
  cookieHeader: string;
  realmName?: string;
  userEmail?: string;
  displayName?: string;
  updatedAt: string;
}

export interface AuthStatusResult {
  authenticated: boolean;
  realmName?: string;
  userEmail?: string;
  displayName?: string;
  userTags?: string[];
  updatedAt?: string;
  verifiedAt: string;
  freshnessMode: "live_verified";
  cloudEnvironment?: CloudEnvironmentInfo;
  swaggerCloudFrontCookiesActive?: boolean;
  swaggerCloudFrontCookiesPresent?: boolean;
  swaggerCloudFrontExpiresAt?: string;
  sessionFilePath: string;
  message: string;
}

export interface CloudFrontCookieInspection {
  present: boolean;
  expired: boolean;
  active: boolean;
  expiresAt?: string;
  parseError?: string;
}

const BASE_URL = "https://docs.crowdstrike.com";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36";

export class SessionManager {
  public readonly baseDir: string;
  public readonly sessionFilePath: string;
  public readonly chromeProfileDir: string;
  private cachedSession: SavedSession | null = null;
  private cachedSessionMtimeMs: number | null = null;

  constructor() {
    this.baseDir = process.env.CROWDSTRIKE_MCP_HOME
      ? path.resolve(process.env.CROWDSTRIKE_MCP_HOME)
      : path.join(os.homedir(), ".crowdstrike-docs-mcp");
    this.sessionFilePath = path.join(this.baseDir, "session.json");
    this.chromeProfileDir = path.join(this.baseDir, "chrome-profile");
    this.ensureDirs();
  }

  private ensureDirs(): void {
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
    if (!fs.existsSync(this.chromeProfileDir)) {
      fs.mkdirSync(this.chromeProfileDir, { recursive: true });
    }
  }

  public loadSavedSession(): SavedSession | null {
    if (!fs.existsSync(this.sessionFilePath)) {
      this.cachedSession = null;
      this.cachedSessionMtimeMs = null;
      return null;
    }
    try {
      const stat = fs.statSync(this.sessionFilePath);
      if (this.cachedSession && this.cachedSessionMtimeMs === stat.mtimeMs) {
        return this.cachedSession;
      }
      const raw = fs.readFileSync(this.sessionFilePath, "utf-8");
      const parsed = JSON.parse(raw) as SavedSession;
      if (parsed && typeof parsed.cookieHeader === "string" && parsed.cookieHeader.trim().length > 0) {
        this.cachedSession = parsed;
        this.cachedSessionMtimeMs = stat.mtimeMs;
        return parsed;
      }
    } catch {
      // Ignore malformed session file
    }
    this.cachedSession = null;
    this.cachedSessionMtimeMs = null;
    return null;
  }

  public saveSession(session: SavedSession): void {
    this.ensureDirs();
    const tmpPath = `${this.sessionFilePath}.${process.pid}.${Date.now()}.tmp`;
    try {
      fs.writeFileSync(tmpPath, JSON.stringify(session, null, 2), "utf-8");
      fs.renameSync(tmpPath, this.sessionFilePath);
      this.cachedSession = session;
      this.cachedSessionMtimeMs = fs.statSync(this.sessionFilePath).mtimeMs;
    } catch (err) {
      if (fs.existsSync(tmpPath)) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // Ignore cleanup error
        }
      }
      throw err;
    }
  }

  public mergeSetCookies(existingCookieHeader: string, setCookieHeaders: string[]): string {
    const cookieMap = new Map<string, string>();
    for (const part of existingCookieHeader.split(";")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 0) {
        const name = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim();
        cookieMap.set(name, val);
      }
    }
    for (const sc of setCookieHeaders) {
      const firstSegment = sc.split(";")[0]?.trim();
      if (!firstSegment) continue;
      const eqIdx = firstSegment.indexOf("=");
      if (eqIdx > 0) {
        const name = firstSegment.slice(0, eqIdx).trim();
        const val = firstSegment.slice(eqIdx + 1).trim();
        cookieMap.set(name, val);
      }
    }
    return Array.from(cookieMap.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }

  private extractCookieValue(cookieHeader: string, cookieName: string): string | undefined {
    if (!cookieHeader) return undefined;
    for (const part of cookieHeader.split(";")) {
      const trimmed = part.trim();
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 0) {
        const name = trimmed.slice(0, eqIdx).trim();
        if (name === cookieName) {
          return trimmed.slice(eqIdx + 1).trim();
        }
      }
    }
    return undefined;
  }

  public inspectSwaggerCloudFrontCookies(cookieHeader: string): CloudFrontCookieInspection {
    if (!cookieHeader) {
      return { present: false, expired: false, active: false };
    }
    const keyPairId = this.extractCookieValue(cookieHeader, "CloudFront-Key-Pair-Id");
    const signature = this.extractCookieValue(cookieHeader, "CloudFront-Signature");
    const policyRaw = this.extractCookieValue(cookieHeader, "CloudFront-Policy");

    const hasKeyAndSig = Boolean(keyPairId && signature);
    const present = hasKeyAndSig && Boolean(policyRaw);
    if (!hasKeyAndSig || !policyRaw) {
      return {
        present: hasKeyAndSig,
        expired: false,
        active: false,
        parseError: !policyRaw && hasKeyAndSig ? "CloudFront-Policy cookie absent" : undefined
      };
    }

    try {
      // CloudFront replaces +, =, / with -, _, ~ in cookie values
      const standardB64 = policyRaw.replace(/-/g, "+").replace(/_/g, "=").replace(/~/g, "/");
      const decoded = Buffer.from(standardB64, "base64").toString("utf-8");
      const parsed = JSON.parse(decoded) as any;
      const epochSeconds = parsed?.Statement?.[0]?.Condition?.DateLessThan?.["AWS:EpochTime"];
      if (typeof epochSeconds === "number" && Number.isFinite(epochSeconds)) {
        const expiresAtMs = epochSeconds * 1000;
        const expiresAt = new Date(expiresAtMs).toISOString();
        const expired = expiresAtMs <= Date.now();
        return {
          present,
          expired,
          active: !expired,
          expiresAt
        };
      }
      return {
        present,
        expired: false,
        active: false,
        parseError: "Missing AWS:EpochTime in CloudFront-Policy"
      };
    } catch (err: any) {
      return {
        present,
        expired: false,
        active: false,
        parseError: err?.message || "Invalid CloudFront-Policy encoding"
      };
    }
  }

  public hasSwaggerCloudFrontCookies(cookieHeader: string): boolean {
    return this.inspectSwaggerCloudFrontCookies(cookieHeader).active;
  }

  private async verifySwaggerCloudFrontLive(
    cookieHeader: string,
    cloudEnvironment: CloudEnvironmentInfo
  ): Promise<{ present: boolean; active: boolean; expiresAt?: string }> {
    const cf = this.inspectSwaggerCloudFrontCookies(cookieHeader);
    if (!cf.present || cf.expired || !cf.active) {
      return { present: cf.present, active: false, expiresAt: cf.expiresAt };
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch(cloudEnvironment.swaggerJsonUrl, {
          method: "HEAD",
          signal: controller.signal,
          headers: {
            cookie: cookieHeader,
            "cache-control": "no-cache, no-store, max-age=0",
            pragma: "no-cache",
            "user-agent": USER_AGENT
          }
        });
        return { present: cf.present, active: res.ok, expiresAt: cf.expiresAt };
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // If network probe times out, rely on parsed policy expiry rather than blocking auth_status
      return { present: cf.present, active: cf.active, expiresAt: cf.expiresAt };
    }
  }

  public async verifyCookieHeader(cookieHeader: string): Promise<{
    authenticated: boolean;
    realmName?: string;
    userEmail?: string;
    displayName?: string;
    userTags?: string[];
    updatedCookieHeader: string;
  }> {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(`${BASE_URL}/internal/api/webapp/authentication/session`, {
          method: "GET",
          headers: {
            cookie: cookieHeader,
            "ft-calling-app": "ft/turnkey-portal",
            accept: "application/json",
            "cache-control": "no-cache, no-store, max-age=0",
            pragma: "no-cache",
            "user-agent": USER_AGENT
          }
        });

        const setCookies =
          typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
        const updatedCookieHeader =
          setCookies.length > 0 ? this.mergeSetCookies(cookieHeader, setCookies) : cookieHeader;

        if (!response.ok) {
          return { authenticated: false, updatedCookieHeader };
        }

        const data = (await response.json()) as any;
        if (data && data.sessionAuthenticated === true) {
          const sessionObj = data.session || {};
          const profile = sessionObj.userProfile || {};
          return {
            authenticated: true,
            realmName: sessionObj.realmName,
            userEmail: profile.emailAddress,
            displayName: profile.displayName,
            userTags: sessionObj.userTags,
            updatedCookieHeader
          };
        }
        return { authenticated: false, updatedCookieHeader };
      } catch {
        // Retry once ONLY on transient network/socket errors (300ms backoff)
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        return { authenticated: false, updatedCookieHeader: cookieHeader };
      }
    }
    return { authenticated: false, updatedCookieHeader: cookieHeader };
  }

  public async checkAuthStatus(trySyncFromChrome = true): Promise<AuthStatusResult> {
    const saved = this.loadSavedSession();
    if (saved) {
      const verified = await this.verifyCookieHeader(saved.cookieHeader);
      if (verified.authenticated) {
        const updated: SavedSession = {
          cookieHeader: verified.updatedCookieHeader,
          realmName: verified.realmName || saved.realmName,
          userEmail: verified.userEmail || saved.userEmail,
          displayName: verified.displayName || saved.displayName,
          updatedAt: new Date().toISOString()
        };
        this.saveSession(updated);
        const cloudEnvironment = resolveCloudEnvironment(updated.realmName);
        const cfStatus = await this.verifySwaggerCloudFrontLive(
          updated.cookieHeader,
          cloudEnvironment
        );
        return {
          authenticated: true,
          realmName: updated.realmName,
          userEmail: updated.userEmail,
          displayName: updated.displayName,
          userTags: verified.userTags,
          updatedAt: updated.updatedAt,
          verifiedAt: new Date().toISOString(),
          freshnessMode: "live_verified",
          cloudEnvironment,
          swaggerCloudFrontCookiesActive: cfStatus.active,
          swaggerCloudFrontCookiesPresent: cfStatus.present,
          swaggerCloudFrontExpiresAt: cfStatus.expiresAt,
          sessionFilePath: this.sessionFilePath,
          message: `Sessão SSO ativa para ${updated.displayName || updated.userEmail || "usuário"} na instância ${cloudEnvironment.label} (${updated.realmName || "us-1"}). Base API: ${cloudEnvironment.apiBaseUrl} | Swagger: ${cloudEnvironment.swaggerHtmlUrl}`
        };
      }
    }

    if (trySyncFromChrome) {
      const synced = await this.syncCookiesFromRunningChrome(9222);
      if (synced.authenticated) {
        return synced;
      }
    }

    return {
      authenticated: false,
      verifiedAt: new Date().toISOString(),
      freshnessMode: "live_verified",
      sessionFilePath: this.sessionFilePath,
      message:
        "Nenhuma sessão autenticada ativa encontrada. Execute a tool `crowdstrike_login` para abrir o navegador e realizar o login SSO em docs.crowdstrike.com."
    };
  }

  public async requireAuthenticatedSession(
    trySyncFromChrome = true
  ): Promise<{ session: SavedSession; auth: AuthStatusResult }> {
    const auth = await this.checkAuthStatus(trySyncFromChrome);
    if (!auth.authenticated) {
      throw new Error(
        "⚠️ [CROWDSTRIKE_AUTH_REQUIRED] O usuário não possui uma sessão ativa/autenticada em docs.crowdstrike.com.\n" +
          "Para garantir que as consultas retornem dados 100% atualizados (sem cache stale) e evitar alucinações da LLM, " +
          "é obrigatório que o usuário esteja autenticado via SSO. " +
          "Execute a tool `crowdstrike_login` para abrir o navegador de login ou conclua o login na aba aberta do Falcon Console."
      );
    }
    const session = this.loadSavedSession();
    if (!session || !session.cookieHeader) {
      throw new Error(
        "⚠️ [CROWDSTRIKE_AUTH_REQUIRED] Sessão autenticada mas cookies não encontrados localmente. Execute `crowdstrike_login`."
      );
    }
    return { session, auth };
  }

  public async syncCookiesFromRunningChrome(port = 9222): Promise<AuthStatusResult> {
    try {
      const targetsRes = await fetch(`http://127.0.0.1:${port}/json`);
      if (!targetsRes.ok) {
        throw new Error("CDP port not reachable");
      }
      const targets = (await targetsRes.json()) as Array<{
        type: string;
        url: string;
        webSocketDebuggerUrl?: string;
      }>;

      const target =
        targets.find((t) => t.url?.includes("docs.crowdstrike.com") && t.webSocketDebuggerUrl) ||
        targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);

      let wsUrl = target?.webSocketDebuggerUrl;
      if (!wsUrl) {
        const versionRes = await fetch(`http://127.0.0.1:${port}/json/version`);
        if (versionRes.ok) {
          const vData = (await versionRes.json()) as { webSocketDebuggerUrl?: string };
          wsUrl = vData.webSocketDebuggerUrl;
        }
      }

      if (!wsUrl) {
        throw new Error("No WebSocket Debugger URL available");
      }

      const cookies = await this.fetchCookiesViaCdp(wsUrl);
      const csCookies = cookies.filter(
        (c) =>
          (c.domain.includes("crowdstrike.com") || c.domain.includes("crowdstrike.mil")) &&
          typeof c.name === "string" &&
          typeof c.value === "string"
      );

      if (csCookies.length === 0) {
        return {
          authenticated: false,
          verifiedAt: new Date().toISOString(),
          freshnessMode: "live_verified",
          sessionFilePath: this.sessionFilePath,
          message: "Navegador encontrado, mas sem cookies para docs.crowdstrike.com."
        };
      }

      const cookieHeader = csCookies.map((c) => `${c.name}=${c.value}`).join("; ");
      const verified = await this.verifyCookieHeader(cookieHeader);
      if (verified.authenticated) {
        const newSession: SavedSession = {
          cookieHeader: verified.updatedCookieHeader,
          realmName: verified.realmName,
          userEmail: verified.userEmail,
          displayName: verified.displayName,
          updatedAt: new Date().toISOString()
        };
        this.saveSession(newSession);
        const cloudEnvironment = resolveCloudEnvironment(newSession.realmName);
        const cfStatus = await this.verifySwaggerCloudFrontLive(
          newSession.cookieHeader,
          cloudEnvironment
        );
        return {
          authenticated: true,
          realmName: newSession.realmName,
          userEmail: newSession.userEmail,
          displayName: newSession.displayName,
          userTags: verified.userTags,
          updatedAt: newSession.updatedAt,
          verifiedAt: new Date().toISOString(),
          freshnessMode: "live_verified",
          cloudEnvironment,
          swaggerCloudFrontCookiesActive: cfStatus.active,
          swaggerCloudFrontCookiesPresent: cfStatus.present,
          swaggerCloudFrontExpiresAt: cfStatus.expiresAt,
          sessionFilePath: this.sessionFilePath,
          message: `Sessão sincronizada do Chrome e autenticada com sucesso (${newSession.displayName || newSession.userEmail} @ ${cloudEnvironment.label}). Base API: ${cloudEnvironment.apiBaseUrl} | Swagger: ${cloudEnvironment.swaggerHtmlUrl}`
        };
      }

      return {
        authenticated: false,
        verifiedAt: new Date().toISOString(),
        freshnessMode: "live_verified",
        sessionFilePath: this.sessionFilePath,
        message: "Cookies encontrados no Chrome, mas a sessão SSO ainda não está autenticada."
      };
    } catch {
      return {
        authenticated: false,
        verifiedAt: new Date().toISOString(),
        freshnessMode: "live_verified",
        sessionFilePath: this.sessionFilePath,
        message: "Não foi possível sincronizar cookies de uma instância ativa do Chrome."
      };
    }
  }

  private fetchCookiesViaCdp(
    wsUrl: string
  ): Promise<Array<{ name: string; value: string; domain: string }>> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      const timeout = setTimeout(() => {
        ws.close();
        reject(new Error("CDP WebSocket timeout"));
      }, 4000);

      ws.on("open", () => {
        ws.send(JSON.stringify({ id: 1, method: "Storage.getCookies" }));
      });

      ws.on("message", (raw) => {
        try {
          const msg = JSON.parse(raw.toString());
          if (msg.id === 1) {
            clearTimeout(timeout);
            ws.close();
            const cookies = msg.result?.cookies || [];
            resolve(cookies);
          }
        } catch (err) {
          clearTimeout(timeout);
          ws.close();
          reject(err);
        }
      });

      ws.on("error", (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  }

  private async triggerSwaggerCookieBootstrapViaCdp(port: number, realmName?: string): Promise<void> {
    try {
      const env = resolveCloudEnvironment(realmName);
      const versionRes = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (!versionRes.ok) return;
      const vData = (await versionRes.json()) as { webSocketDebuggerUrl?: string };
      if (!vData.webSocketDebuggerUrl) return;

      await new Promise<void>((resolve) => {
        const ws = new WebSocket(vData.webSocketDebuggerUrl!);
        const timer = setTimeout(() => {
          ws.close();
          resolve();
        }, 3500);

        ws.on("open", () => {
          ws.send(
            JSON.stringify({
              id: 1,
              method: "Target.createTarget",
              params: { url: env.consoleSwaggerUrl, background: true }
            })
          );
        });

        ws.on("message", (raw) => {
          try {
            const msg = JSON.parse(raw.toString());
            if (msg.id === 1) {
              setTimeout(() => {
                clearTimeout(timer);
                ws.close();
                resolve();
              }, 2500);
            }
          } catch {
            clearTimeout(timer);
            ws.close();
            resolve();
          }
        });

        ws.on("error", () => {
          clearTimeout(timer);
          resolve();
        });
      });
    } catch {
      // Non-blocking best-effort bootstrap
    }
  }

  public findChromeExecutable(): string {
    const candidates =
      process.platform === "win32"
        ? [
            "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
            "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
            path.join(os.homedir(), "AppData\\Local\\Google\\Chrome\\Application\\chrome.exe")
          ]
        : process.platform === "darwin"
          ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
          : ["/usr/bin/google-chrome", "/usr/bin/chromium-browser", "/usr/bin/chromium"];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
    return "chrome";
  }

  public async interactiveLogin(
    timeoutSeconds = 240,
    forceNewLogin = false,
    openSwagger = false
  ): Promise<AuthStatusResult> {
    if (!forceNewLogin && !openSwagger) {
      const existing = await this.checkAuthStatus(true);
      if (existing.authenticated) {
        return existing;
      }
    }

    const port = 9222;
    let chromeRunning = false;
    try {
      const vRes = await fetch(`http://127.0.0.1:${port}/json/version`);
      chromeRunning = vRes.ok;
    } catch {
      chromeRunning = false;
    }

    const saved = this.loadSavedSession();
    const env = resolveCloudEnvironment(saved?.realmName);
    const targetUrl = openSwagger ? env.consoleSwaggerUrl : `${BASE_URL}/`;

    if (!chromeRunning) {
      const chromeExe = this.findChromeExecutable();
      const child = spawn(
        chromeExe,
        [
          `--remote-debugging-port=${port}`,
          `--user-data-dir=${this.chromeProfileDir}`,
          targetUrl
        ],
        {
          detached: true,
          stdio: "ignore"
        }
      );
      child.unref();
    }

    const deadline = Date.now() + timeoutSeconds * 1000;
    while (Date.now() < deadline) {
      const synced = await this.syncCookiesFromRunningChrome(port);
      if (synced.authenticated) {
        if (!synced.swaggerCloudFrontCookiesActive) {
          await this.triggerSwaggerCookieBootstrapViaCdp(port, synced.realmName);
          const resynced = await this.syncCookiesFromRunningChrome(port);
          if (resynced.authenticated) {
            return resynced;
          }
        }
        return synced;
      }
      await new Promise((r) => setTimeout(r, 2500));
    }

    return {
      authenticated: false,
      verifiedAt: new Date().toISOString(),
      freshnessMode: "live_verified",
      sessionFilePath: this.sessionFilePath,
      message: `Tempo limite de ${timeoutSeconds}s atingido aguardando login SSO na janela do Chrome em ${targetUrl}. Conclua o login SSO na janela aberta e execute crowdstrike_auth_status ou crowdstrike_login novamente.`
    };
  }
}
