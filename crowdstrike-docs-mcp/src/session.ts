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
  cloudEnvironment?: CloudEnvironmentInfo;
  swaggerCloudFrontCookiesActive?: boolean;
  sessionFilePath: string;
  message: string;
}

const BASE_URL = "https://docs.crowdstrike.com";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36";

export class SessionManager {
  public readonly baseDir: string;
  public readonly sessionFilePath: string;
  public readonly chromeProfileDir: string;
  private cachedSession: SavedSession | null = null;

  constructor() {
    this.baseDir = path.join(os.homedir(), ".crowdstrike-docs-mcp");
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
    if (this.cachedSession) {
      return this.cachedSession;
    }
    if (!fs.existsSync(this.sessionFilePath)) {
      return null;
    }
    try {
      const raw = fs.readFileSync(this.sessionFilePath, "utf-8");
      const parsed = JSON.parse(raw) as SavedSession;
      if (parsed && typeof parsed.cookieHeader === "string" && parsed.cookieHeader.trim().length > 0) {
        this.cachedSession = parsed;
        return parsed;
      }
    } catch {
      // Ignore malformed session file
    }
    return null;
  }

  public saveSession(session: SavedSession): void {
    this.ensureDirs();
    this.cachedSession = session;
    fs.writeFileSync(this.sessionFilePath, JSON.stringify(session, null, 2), "utf-8");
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

  public hasSwaggerCloudFrontCookies(cookieHeader: string): boolean {
    if (!cookieHeader) return false;
    return (
      cookieHeader.includes("CloudFront-Key-Pair-Id=") &&
      cookieHeader.includes("CloudFront-Signature=")
    );
  }

  public async verifyCookieHeader(cookieHeader: string): Promise<{
    authenticated: boolean;
    realmName?: string;
    userEmail?: string;
    displayName?: string;
    userTags?: string[];
    updatedCookieHeader: string;
  }> {
    try {
      const response = await fetch(`${BASE_URL}/internal/api/webapp/authentication/session`, {
        method: "GET",
        headers: {
          cookie: cookieHeader,
          "ft-calling-app": "ft/turnkey-portal",
          accept: "application/json",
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
      return { authenticated: false, updatedCookieHeader: cookieHeader };
    }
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
        return {
          authenticated: true,
          realmName: updated.realmName,
          userEmail: updated.userEmail,
          displayName: updated.displayName,
          userTags: verified.userTags,
          updatedAt: updated.updatedAt,
          cloudEnvironment,
          swaggerCloudFrontCookiesActive: this.hasSwaggerCloudFrontCookies(updated.cookieHeader),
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
      sessionFilePath: this.sessionFilePath,
      message:
        "Nenhuma sessão autenticada ativa encontrada. Execute a tool `crowdstrike_login` para abrir o navegador e realizar o login SSO em docs.crowdstrike.com."
    };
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
        return {
          authenticated: true,
          realmName: newSession.realmName,
          userEmail: newSession.userEmail,
          displayName: newSession.displayName,
          userTags: verified.userTags,
          updatedAt: newSession.updatedAt,
          cloudEnvironment,
          swaggerCloudFrontCookiesActive: this.hasSwaggerCloudFrontCookies(newSession.cookieHeader),
          sessionFilePath: this.sessionFilePath,
          message: `Sessão sincronizada do Chrome e autenticada com sucesso (${newSession.displayName || newSession.userEmail} @ ${cloudEnvironment.label}). Base API: ${cloudEnvironment.apiBaseUrl} | Swagger: ${cloudEnvironment.swaggerHtmlUrl}`
        };
      }

      return {
        authenticated: false,
        sessionFilePath: this.sessionFilePath,
        message: "Cookies encontrados no Chrome, mas a sessão SSO ainda não está autenticada."
      };
    } catch {
      return {
        authenticated: false,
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

  private findChromeExecutable(): string {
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
      sessionFilePath: this.sessionFilePath,
      message: `Tempo limite de ${timeoutSeconds}s atingido aguardando login SSO na janela do Chrome em ${targetUrl}. Conclua o login SSO na janela aberta e execute crowdstrike_auth_status ou crowdstrike_login novamente.`
    };
  }
}
