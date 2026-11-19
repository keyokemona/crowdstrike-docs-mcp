import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface CloudEnvironmentInfo {
  realm: string;
  label: string;
  regionDescription: string;
  apiBaseUrl: string;
  oauth2TokenUrl: string;
  swaggerHtmlUrl: string;
  swaggerJsonUrl: string;
  consoleBaseUrl: string;
  consoleSwaggerUrl: string;
  staticIps?: string[];
}

export const CLOUD_ENVIRONMENTS: Record<string, CloudEnvironmentInfo> = {
  "us-1": {
    realm: "us-1",
    label: "US-1",
    regionDescription: "US Commercial 1 (Default)",
    apiBaseUrl: "https://api.crowdstrike.com",
    oauth2TokenUrl: "https://api.crowdstrike.com/oauth2/token",
    swaggerHtmlUrl: "https://assets.falcon.crowdstrike.com/support/api/swagger.html",
    swaggerJsonUrl: "https://assets.falcon.crowdstrike.com/support/api/swagger.json",
    consoleBaseUrl: "https://falcon.crowdstrike.com",
    consoleSwaggerUrl: "https://falcon.crowdstrike.com/support/api/swagger.html",
    staticIps: ["54.241.246.108", "13.56.9.61"]
  },
  "us-2": {
    realm: "us-2",
    label: "US-2",
    regionDescription: "US Commercial 2",
    apiBaseUrl: "https://api.us-2.crowdstrike.com",
    oauth2TokenUrl: "https://api.us-2.crowdstrike.com/oauth2/token",
    swaggerHtmlUrl: "https://assets.falcon.us-2.crowdstrike.com/support/api/swagger-us2.html",
    swaggerJsonUrl: "https://assets.falcon.us-2.crowdstrike.com/support/api/swagger-us2.json",
    consoleBaseUrl: "https://falcon.us-2.crowdstrike.com",
    consoleSwaggerUrl: "https://falcon.us-2.crowdstrike.com/support/api/swagger-us2.html"
  },
  "us-3": {
    realm: "us-3",
    label: "US-3",
    regionDescription: "US Commercial 3",
    apiBaseUrl: "https://api.us-3.crowdstrike.com",
    oauth2TokenUrl: "https://api.us-3.crowdstrike.com/oauth2/token",
    swaggerHtmlUrl: "https://assets.falcon.us-3.crowdstrike.com/support/api/swagger.html",
    swaggerJsonUrl: "https://assets.falcon.us-3.crowdstrike.com/support/api/swagger.json",
    consoleBaseUrl: "https://falcon.us-3.crowdstrike.com",
    consoleSwaggerUrl: "https://falcon.us-3.crowdstrike.com/support/api/swagger.html"
  },
  "eu-1": {
    realm: "eu-1",
    label: "EU-1",
    regionDescription: "European Union (Frankfurt)",
    apiBaseUrl: "https://api.eu-1.crowdstrike.com",
    oauth2TokenUrl: "https://api.eu-1.crowdstrike.com/oauth2/token",
    swaggerHtmlUrl: "https://assets.falcon.eu-1.crowdstrike.com/support/api/swagger-eu.html",
    swaggerJsonUrl: "https://assets.falcon.eu-1.crowdstrike.com/support/api/swagger-eu.json",
    consoleBaseUrl: "https://falcon.eu-1.crowdstrike.com",
    consoleSwaggerUrl: "https://falcon.eu-1.crowdstrike.com/support/api/swagger-eu.html"
  },
  "sa-1": {
    realm: "sa-1",
    label: "SA-1",
    regionDescription: "South America (Brazil)",
    apiBaseUrl: "https://api.sa-1.crowdstrike.com",
    oauth2TokenUrl: "https://api.sa-1.crowdstrike.com/oauth2/token",
    swaggerHtmlUrl: "https://assets.falcon.sa-1.crowdstrike.com/support/api/swagger-sa.html",
    swaggerJsonUrl: "https://assets.falcon.sa-1.crowdstrike.com/support/api/swagger-sa.json",
    consoleBaseUrl: "https://falcon.sa-1.crowdstrike.com",
    consoleSwaggerUrl: "https://falcon.sa-1.crowdstrike.com/support/api/swagger-sa.html"
  },
  "us-gov-1": {
    realm: "us-gov-1",
    label: "US-GOV-1",
    regionDescription: "US GovCloud 1 (Eagle)",
    apiBaseUrl: "https://api.laggar.gcw.crowdstrike.com",
    oauth2TokenUrl: "https://api.laggar.gcw.crowdstrike.com/oauth2/token",
    swaggerHtmlUrl: "https://assets.falcon.laggar.gcw.crowdstrike.com/support/api/swagger-eagle.html",
    swaggerJsonUrl: "https://assets.falcon.laggar.gcw.crowdstrike.com/support/api/swagger-eagle.json",
    consoleBaseUrl: "https://falcon.laggar.gcw.crowdstrike.com",
    consoleSwaggerUrl: "https://falcon.laggar.gcw.crowdstrike.com/support/api/swagger-eagle.html"
  },
  "us-gov-2": {
    realm: "us-gov-2",
    label: "US-GOV-2",
    regionDescription: "US GovCloud 2 (DoD)",
    apiBaseUrl: "https://api.us-gov-2.crowdstrike.mil",
    oauth2TokenUrl: "https://api.us-gov-2.crowdstrike.mil/oauth2/token",
    swaggerHtmlUrl: "https://assets.falcon.us-gov-2.crowdstrike.mil/support/api/swagger.html",
    swaggerJsonUrl: "https://assets.falcon.us-gov-2.crowdstrike.mil/support/api/swagger.json",
    consoleBaseUrl: "https://falcon.us-gov-2.crowdstrike.mil",
    consoleSwaggerUrl: "https://falcon.us-gov-2.crowdstrike.mil/support/api/swagger.html"
  }
};

export function resolveCloudEnvironment(realmOrAlias?: string): CloudEnvironmentInfo {
  if (!realmOrAlias) {
    return CLOUD_ENVIRONMENTS["us-1"];
  }
  const normalized = realmOrAlias.trim().toLowerCase().replace(/_/g, "-");
  if (CLOUD_ENVIRONMENTS[normalized]) {
    return CLOUD_ENVIRONMENTS[normalized];
  }
  if (normalized === "us1" || normalized === "default" || normalized === "commercial") {
    return CLOUD_ENVIRONMENTS["us-1"];
  }
  if (normalized === "us2") return CLOUD_ENVIRONMENTS["us-2"];
  if (normalized === "us3") return CLOUD_ENVIRONMENTS["us-3"];
  if (normalized === "eu" || normalized === "eu1") return CLOUD_ENVIRONMENTS["eu-1"];
  if (normalized === "sa" || normalized === "sa1" || normalized === "br") {
    return CLOUD_ENVIRONMENTS["sa-1"];
  }
  if (
    normalized === "gov-1" ||
    normalized === "gov1" ||
    normalized === "usgov1" ||
    normalized === "gov-us-1" ||
    normalized === "eagle" ||
    normalized === "laggar"
  ) {
    return CLOUD_ENVIRONMENTS["us-gov-1"];
  }
  if (
    normalized === "gov-2" ||
    normalized === "gov2" ||
    normalized === "usgov2" ||
    normalized === "gov-us-2" ||
    normalized === "dod"
  ) {
    return CLOUD_ENVIRONMENTS["us-gov-2"];
  }
  return CLOUD_ENVIRONMENTS["us-1"];
}

export function normalizeCollectionName(rawTag: string): string {
  return String(rawTag || "general")
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, "_");
}

export interface SwaggerParameter {
  name: string;
  in: string;
  type?: string;
  description?: string;
  required?: boolean;
  default?: any;
  enum?: any[];
  items?: any;
  collectionFormat?: string;
  minimum?: number;
  maximum?: number;
}

export interface SwaggerEndpointEntry {
  module: string;
  operationId: string;
  method: string;
  path: string;
  description: string;
  collection: string;
  swaggerTag?: string;
  parameters: SwaggerParameter[];
  deprecated?: boolean;
}

export interface PayloadTemplateEntry {
  functionName: string;
  summary: string;
  jsonTemplate: string;
}

export interface SwaggerFreshnessInfo {
  source: "live_cloud_fetched" | "live_cloud_file" | "bundled_catalog_fallback";
  realm: string;
  liveSwaggerVersion?: string;
  liveSwaggerUpdatedAt?: string;
  bundledCatalogGeneratedAt?: string;
  cloudFrontCookiesValid: boolean;
  syncedNow: boolean;
  warning?: string;
}

export interface EndpointClaimVerification {
  input: {
    operation_id?: string;
    method?: string;
    path?: string;
    full_url?: string;
  };
  exists: boolean;
  methodMatches: boolean;
  cloudHostMatches: boolean;
  deprecated: boolean;
  matchedEndpoint?: {
    operationId: string;
    method: string;
    path: string;
    fullEndpointUrl: string;
    swaggerUrl: string;
    collection: string;
  };
  warnings: string[];
  errors: string[];
  suggestions?: Array<{ operationId: string; method: string; path: string }>;
}

interface CatalogDataFile {
  generatedAt: string;
  totalEndpoints: number;
  endpoints: SwaggerEndpointEntry[];
  payloadsByModule: Record<string, PayloadTemplateEntry[]>;
}

export class SwaggerCatalogManager {
  private endpoints: SwaggerEndpointEntry[] = [];
  private payloadsByModule: Record<string, PayloadTemplateEntry[]> = {};
  private loadedRealm: string | null = null;
  private loadedLiveMtimeMs: number | null = null;
  private bundledGeneratedAt: string | undefined;
  private liveSwaggerVersion: string | undefined;
  private liveSwaggerUpdatedAt: string | undefined;
  private liveFileExists = false;
  private readonly userCacheDir: string;

  constructor() {
    this.userCacheDir = process.env.CROWDSTRIKE_MCP_HOME
      ? path.resolve(process.env.CROWDSTRIKE_MCP_HOME)
      : path.join(os.homedir(), ".crowdstrike-docs-mcp");
  }

  private reloadForRealm(realm?: string): void {
    const env = resolveCloudEnvironment(realm);
    const liveCachePath = path.join(this.userCacheDir, `swagger-${env.realm}.json`);
    const currentLiveMtimeMs = fs.existsSync(liveCachePath)
      ? fs.statSync(liveCachePath).mtimeMs
      : null;

    if (
      this.loadedRealm === env.realm &&
      this.loadedLiveMtimeMs === currentLiveMtimeMs &&
      this.endpoints.length > 0
    ) {
      return;
    }

    const endpointMap = new Map<string, SwaggerEndpointEntry>();
    this.payloadsByModule = {};
    this.bundledGeneratedAt = undefined;
    this.liveSwaggerVersion = undefined;
    this.liveSwaggerUpdatedAt = undefined;
    this.liveFileExists = false;

    const candidatePaths = [
      path.resolve(__dirname, "data", "swagger-catalog.json"),
      path.resolve(__dirname, "..", "src", "data", "swagger-catalog.json")
    ];
    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        try {
          const raw = fs.readFileSync(p, "utf-8");
          const parsed = JSON.parse(raw) as CatalogDataFile;
          this.bundledGeneratedAt = parsed.generatedAt;
          const bundled = Array.isArray(parsed.endpoints) ? parsed.endpoints : [];
          for (const ep of bundled) {
            const rawTag = ep.swaggerTag || ep.collection || ep.module || "general";
            const normCol = normalizeCollectionName(rawTag);
            const normalized: SwaggerEndpointEntry = {
              ...ep,
              collection: normCol,
              module: normalizeCollectionName(ep.module || normCol),
              swaggerTag: ep.swaggerTag || rawTag.replace(/_/g, "-")
            };
            const key = `${normalized.method.toUpperCase()}:${normalized.path}:${normalized.operationId}`;
            endpointMap.set(key, normalized);
          }
          this.payloadsByModule = parsed.payloadsByModule || {};
          break;
        } catch {
          // Try next candidate
        }
      }
    }

    if (fs.existsSync(liveCachePath)) {
      try {
        const stat = fs.statSync(liveCachePath);
        const raw = fs.readFileSync(liveCachePath, "utf-8");
        const spec = JSON.parse(raw) as any;
        if (spec && typeof spec.paths === "object") {
          this.liveFileExists = true;
          this.liveSwaggerVersion = spec.info?.version;
          this.liveSwaggerUpdatedAt = new Date(stat.mtimeMs).toISOString();

          for (const [epPath, methodsObj] of Object.entries<any>(spec.paths)) {
            if (!methodsObj || typeof methodsObj !== "object") continue;
            for (const [httpMethod, opObj] of Object.entries<any>(methodsObj)) {
              const upperMethod = httpMethod.toUpperCase();
              if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(upperMethod)) continue;
              if (!opObj || typeof opObj !== "object") continue;

              const operationId = opObj.operationId || `${upperMethod}_${epPath}`;
              const rawTag =
                Array.isArray(opObj.tags) && opObj.tags[0]
                  ? String(opObj.tags[0])
                  : "general";
              const normCol = normalizeCollectionName(rawTag);
              const key = `${upperMethod}:${epPath}:${operationId}`;

              // Live Swagger spec OVERWRITES bundled catalog entries cleanly
              endpointMap.set(key, {
                module: normCol,
                operationId,
                method: upperMethod,
                path: epPath,
                description: opObj.description || opObj.summary || "",
                collection: normCol,
                swaggerTag: rawTag,
                parameters: Array.isArray(opObj.parameters) ? opObj.parameters : [],
                deprecated: Boolean(opObj.deprecated)
              });
            }
          }
        }
      } catch {
        // Ignore malformed live cache
      }
    }

    this.endpoints = Array.from(endpointMap.values());
    this.loadedRealm = env.realm;
    this.loadedLiveMtimeMs = currentLiveMtimeMs;
  }

  private extractCookieValue(cookieHeader: string, cookieName: string): string | undefined {
    if (!cookieHeader) return undefined;
    for (const part of cookieHeader.split(";")) {
      const trimmed = part.trim();
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 0 && trimmed.slice(0, eqIdx).trim() === cookieName) {
        return trimmed.slice(eqIdx + 1).trim();
      }
    }
    return undefined;
  }

  public hasCloudFrontCookies(cookieHeader: string): boolean {
    if (!cookieHeader) return false;
    const keyPair = this.extractCookieValue(cookieHeader, "CloudFront-Key-Pair-Id");
    const sig = this.extractCookieValue(cookieHeader, "CloudFront-Signature");
    const policy = this.extractCookieValue(cookieHeader, "CloudFront-Policy");
    if (!keyPair || !sig || !policy) return false;
    try {
      const b64 = policy.replace(/-/g, "+").replace(/_/g, "=").replace(/~/g, "/");
      const decoded = JSON.parse(Buffer.from(b64, "base64").toString("utf-8")) as any;
      const epoch = decoded?.Statement?.[0]?.Condition?.DateLessThan?.["AWS:EpochTime"];
      if (typeof epoch === "number" && Number.isFinite(epoch)) {
        return epoch * 1000 > Date.now();
      }
      return false;
    } catch {
      return false;
    }
  }

  public async trySyncLiveSwaggerFromCloud(
    cookieHeader: string,
    realm?: string
  ): Promise<{ synced: boolean; sourceUrl?: string; cachedFilePath?: string; message: string }> {
    const env = resolveCloudEnvironment(realm);
    this.reloadForRealm(env.realm);

    if (!this.hasCloudFrontCookies(cookieHeader)) {
      return {
        synced: false,
        message: `Cookies CloudFront de sessão do Falcon Console ausentes ou expirados para ${env.label}. Execute \`crowdstrike_login\` com \`open_swagger: true\` para sincronizar o Swagger ao vivo.`
      };
    }

    try {
      const res = await fetch(env.swaggerJsonUrl, {
        headers: {
          cookie: cookieHeader,
          accept: "application/json",
          "cache-control": "no-cache, no-store, max-age=0",
          pragma: "no-cache",
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36"
        }
      });

      if (res.ok) {
        const text = await res.text();
        const parsed = JSON.parse(text);
        if (parsed && (parsed.swagger || parsed.openapi || parsed.paths)) {
          if (!fs.existsSync(this.userCacheDir)) {
            fs.mkdirSync(this.userCacheDir, { recursive: true });
          }
          const cacheFile = path.join(this.userCacheDir, `swagger-${env.realm}.json`);
          const tmpFile = `${cacheFile}.${process.pid}.${Date.now()}.tmp`;
          fs.writeFileSync(tmpFile, text, "utf-8");
          fs.renameSync(tmpFile, cacheFile);
          this.loadedRealm = null; // force reload from new live file
          this.reloadForRealm(env.realm);
          return {
            synced: true,
            sourceUrl: env.swaggerJsonUrl,
            cachedFilePath: cacheFile,
            message: `Especificação Swagger ao vivo sincronizada com sucesso da instância ${env.label} (${env.swaggerJsonUrl}).`
          };
        }
      }
    } catch {
      // Fallback to existing live file or built-in catalog
    }

    return {
      synced: false,
      message: `Não foi possível baixar o Swagger ao vivo de ${env.swaggerJsonUrl}. Utilizando ${this.liveFileExists ? "especificação salva anteriormente" : "catálogo Swagger oficial integrado"} (${this.getStats(env.realm).totalEndpoints} endpoints) para ${env.label}.`
    };
  }

  public async ensureFreshSwagger(
    cookieHeader: string,
    realm?: string,
    forceRefresh = false
  ): Promise<SwaggerFreshnessInfo> {
    const env = resolveCloudEnvironment(realm);
    this.reloadForRealm(env.realm);

    const liveCachePath = path.join(this.userCacheDir, `swagger-${env.realm}.json`);
    const cfValid = this.hasCloudFrontCookies(cookieHeader);

    let ageMs = Infinity;
    if (fs.existsSync(liveCachePath)) {
      ageMs = Date.now() - fs.statSync(liveCachePath).mtimeMs;
    }

    const ONE_HOUR_MS = 60 * 60 * 1000;
    let syncedNow = false;

    if (cfValid && (forceRefresh || !fs.existsSync(liveCachePath) || ageMs > ONE_HOUR_MS)) {
      const syncRes = await this.trySyncLiveSwaggerFromCloud(cookieHeader, env.realm);
      syncedNow = syncRes.synced;
      this.reloadForRealm(env.realm);
    }

    if (syncedNow) {
      return {
        source: "live_cloud_fetched",
        realm: env.realm,
        liveSwaggerVersion: this.liveSwaggerVersion,
        liveSwaggerUpdatedAt: this.liveSwaggerUpdatedAt,
        bundledCatalogGeneratedAt: this.bundledGeneratedAt,
        cloudFrontCookiesValid: cfValid,
        syncedNow: true
      };
    }

    if (this.liveFileExists) {
      return {
        source: "live_cloud_file",
        realm: env.realm,
        liveSwaggerVersion: this.liveSwaggerVersion,
        liveSwaggerUpdatedAt: this.liveSwaggerUpdatedAt,
        bundledCatalogGeneratedAt: this.bundledGeneratedAt,
        cloudFrontCookiesValid: cfValid,
        syncedNow: false,
        ...(!cfValid
          ? {
              warning: `CloudFront Swagger cookies ausentes/expirados; utilizando arquivo Swagger local de ${this.liveSwaggerUpdatedAt || "data desconhecida"} mesclado ao catálogo oficial. Para atualizar diretamente da nuvem ${env.label}, execute \`crowdstrike_login(open_swagger: true)\`.`
            }
          : {})
      };
    }

    return {
      source: "bundled_catalog_fallback",
      realm: env.realm,
      bundledCatalogGeneratedAt: this.bundledGeneratedAt,
      cloudFrontCookiesValid: cfValid,
      syncedNow: false,
      warning: `Utilizando catálogo Swagger integrado (${this.bundledGeneratedAt || "estático"}) pois os cookies CloudFront para ${env.label} não estão ativos. Execute \`crowdstrike_login(open_swagger: true)\` para baixar a especificação ao vivo.`
    };
  }

  public getStats(realm?: string): {
    totalEndpoints: number;
    productionEndpoints: number;
    deprecatedEndpoints: number;
    totalCollections: number;
    collections: Array<{ collection: string; module: string; count: number }>;
  } {
    this.reloadForRealm(realm);
    let prod = 0;
    let dep = 0;
    const colMap = new Map<string, { collection: string; module: string; count: number }>();

    for (const ep of this.endpoints) {
      if (ep.deprecated) {
        dep++;
      } else {
        prod++;
      }
      const existing = colMap.get(ep.collection);
      if (existing) {
        existing.count++;
      } else {
        colMap.set(ep.collection, {
          collection: ep.collection,
          module: ep.module,
          count: 1
        });
      }
    }

    const collections = Array.from(colMap.values()).sort((a, b) =>
      a.collection.localeCompare(b.collection)
    );

    return {
      totalEndpoints: this.endpoints.length,
      productionEndpoints: prod,
      deprecatedEndpoints: dep,
      totalCollections: collections.length,
      collections
    };
  }

  public buildSwaggerDeepLink(env: CloudEnvironmentInfo, ep: SwaggerEndpointEntry): string {
    const tagSlug = ep.swaggerTag || ep.collection.replace(/_/g, "-");
    return `${env.swaggerHtmlUrl}#/${tagSlug}/${ep.operationId}`;
  }

  public searchEndpoints(params: {
    query?: string;
    collection?: string;
    method?: string;
    includeDeprecated?: boolean;
    realm?: string;
    limit?: number;
  }) {
    const env = resolveCloudEnvironment(params.realm);
    this.reloadForRealm(env.realm);

    const includeDeprecated = params.includeDeprecated ?? false;
    const methodFilter = params.method ? params.method.trim().toUpperCase() : undefined;
    const collectionFilter = params.collection
      ? normalizeCollectionName(params.collection)
      : undefined;
    const limit = Math.min(Math.max(params.limit ?? 15, 1), 50);

    const rawQuery = (params.query || "").trim();
    const tokens = rawQuery
      .toLowerCase()
      .split(/[\s,;]+/)
      .filter((t) => t.length > 0);

    const scored: Array<{ ep: SwaggerEndpointEntry; score: number }> = [];

    for (const ep of this.endpoints) {
      if (!includeDeprecated && ep.deprecated) continue;
      if (methodFilter && ep.method !== methodFilter) continue;

      if (collectionFilter) {
        const epCol = ep.collection;
        const epMod = ep.module;
        if (
          epCol !== collectionFilter &&
          epMod !== collectionFilter &&
          !epCol.includes(collectionFilter) &&
          !epMod.includes(collectionFilter)
        ) {
          continue;
        }
      }

      if (tokens.length === 0) {
        scored.push({ ep, score: 1 });
        continue;
      }

      const opLower = ep.operationId.toLowerCase();
      const pathLower = ep.path.toLowerCase();
      const colLower = ep.collection.toLowerCase();
      const modLower = ep.module.toLowerCase();
      const descLower = ep.description.toLowerCase();
      const paramNames = ep.parameters.map((p) => (p.name || "").toLowerCase()).join(" ");

      let score = 0;
      let matchedTokens = 0;

      // Full query match bonus
      const fullLower = rawQuery.toLowerCase();
      if (opLower === fullLower || pathLower === fullLower) {
        score += 200;
      } else if (opLower.includes(fullLower) || pathLower.includes(fullLower)) {
        score += 80;
      }

      for (const token of tokens) {
        let tokenScore = 0;
        if (opLower === token) tokenScore += 60;
        else if (opLower.includes(token)) tokenScore += 30;

        if (pathLower.includes(token)) tokenScore += 35;
        if (colLower === token || modLower === token) tokenScore += 40;
        else if (colLower.includes(token) || modLower.includes(token)) tokenScore += 25;

        if (paramNames.includes(token)) tokenScore += 15;
        if (descLower.includes(token)) tokenScore += 10;

        if (tokenScore > 0) {
          matchedTokens++;
          score += tokenScore;
        }
      }

      if (matchedTokens === 0) continue;
      if (matchedTokens === tokens.length) {
        score += 40;
      }
      if (!ep.deprecated) {
        score += 5;
      }

      scored.push({ ep, score });
    }

    scored.sort((a, b) => b.score - a.score || a.ep.path.localeCompare(b.ep.path));

    const totalMatches = scored.length;
    const results = scored.slice(0, limit).map(({ ep }) => ({
      operationId: ep.operationId,
      method: ep.method,
      path: ep.path,
      fullEndpointUrl: `${env.apiBaseUrl}${ep.path}`,
      swaggerUrl: this.buildSwaggerDeepLink(env, ep),
      collection: ep.collection,
      module: ep.module,
      deprecated: Boolean(ep.deprecated),
      summary:
        ep.description.length > 260
          ? `${ep.description.slice(0, 260).trim()}...`
          : ep.description,
      parameters: ep.parameters.map((p) => ({
        name: p.name,
        in: p.in,
        type: p.type || (p.in === "body" ? "object (JSON body)" : "string"),
        required: Boolean(p.required)
      }))
    }));

    return {
      cloudEnvironment: env,
      totalMatches,
      returnedCount: results.length,
      results
    };
  }

  public getEndpointSpec(params: {
    operationId?: string;
    path?: string;
    method?: string;
    realm?: string;
  }) {
    const env = resolveCloudEnvironment(params.realm);
    this.reloadForRealm(env.realm);

    const opQuery = params.operationId?.trim().toLowerCase();
    const pathQuery = params.path?.trim().toLowerCase();
    const methodQuery = params.method?.trim().toUpperCase();

    let match: SwaggerEndpointEntry | undefined;

    if (opQuery) {
      match =
        this.endpoints.find((e) => e.operationId.toLowerCase() === opQuery) ||
        this.endpoints.find((e) => e.operationId.toLowerCase().includes(opQuery));
    }

    if (!match && pathQuery) {
      const candidates = this.endpoints.filter(
        (e) =>
          e.path.toLowerCase() === pathQuery || e.path.toLowerCase().includes(pathQuery)
      );
      if (methodQuery) {
        match =
          candidates.find(
            (e) => e.path.toLowerCase() === pathQuery && e.method === methodQuery
          ) || candidates.find((e) => e.method === methodQuery);
      }
      if (!match) {
        match =
          candidates.find((e) => e.path.toLowerCase() === pathQuery) || candidates[0];
      }
    }

    if (!match) {
      return null;
    }

    const swaggerUrl = this.buildSwaggerDeepLink(env, match);
    const fullEndpointUrl = `${env.apiBaseUrl}${match.path}`;
    const payloadTemplates = this.payloadsByModule[match.module] || [];

    const filterParam = match.parameters.find((p) => p.name === "filter");
    const combinedText = `${match.description}\n${filterParam?.description || ""}`;
    const fqlFields: string[] = [];
    const bulletRegex = /^\s*-\s*([a-zA-Z0-9_.*]+)\s*$/gm;
    let m;
    while ((m = bulletRegex.exec(combinedText)) !== null) {
      const field = m[1].trim();
      if (field && !fqlFields.includes(field)) {
        fqlFields.push(field);
      }
    }

    const queryParams = match.parameters.filter((p) => p.in === "query");
    const hasBody = match.parameters.some((p) => p.in === "body");
    const sampleQueryStr =
      queryParams.length > 0
        ? `?${queryParams
            .slice(0, 2)
            .map((p) => `${p.name}=<${p.type || "value"}>`)
            .join("&")}`
        : "";

    const sampleBodyJson =
      payloadTemplates[0]?.jsonTemplate ||
      (hasBody ? '{\n  "ids": ["<id>"]\n}' : undefined);

    const curlExample = [
      `# 1. Obtain OAuth2 Bearer Token (${env.label})`,
      `FALCON_TOKEN=$(curl -s -X POST "${env.oauth2TokenUrl}" \\`,
      `  -H "Content-Type: application/x-www-form-urlencoded" \\`,
      `  -d "client_id=$FALCON_CLIENT_ID&client_secret=$FALCON_CLIENT_SECRET" | jq -r '.access_token')`,
      ``,
      `# 2. Call ${match.operationId} (${match.method} ${match.path})`,
      `curl -X ${match.method} "${fullEndpointUrl}${sampleQueryStr}" \\`,
      `  -H "Authorization: Bearer $FALCON_TOKEN" \\`,
      `  -H "Accept: application/json"${
        hasBody
          ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${sampleBodyJson}'`
          : ""
      }`
    ].join("\n");

    const pythonFalconPyExample = [
      `from falconpy import APIHarnessV2`,
      ``,
      `# Cloud Environment: ${env.label} (${env.apiBaseUrl})`,
      `falcon = APIHarnessV2(`,
      `    client_id="YOUR_FALCON_CLIENT_ID",`,
      `    client_secret="YOUR_FALCON_CLIENT_SECRET",`,
      `    base_url="${env.realm}"`,
      `)`,
      ``,
      `response = falcon.command(`,
      `    "${match.operationId}"${
        queryParams.length > 0
          ? `,\n    ${queryParams
              .slice(0, 2)
              .map((p) => `${p.name}="..."`)
              .join(",\n    ")}`
          : ""
      }${hasBody ? `,\n    body=${sampleBodyJson || "{}"}` : ""}`,
      `)`,
      `print(response)`
    ].join("\n");

    const typescriptFetchExample = [
      `// Cloud Environment: ${env.label} (${env.apiBaseUrl})`,
      `const tokenRes = await fetch("${env.oauth2TokenUrl}", {`,
      `  method: "POST",`,
      `  headers: { "Content-Type": "application/x-www-form-urlencoded" },`,
      `  body: new URLSearchParams({`,
      `    client_id: process.env.FALCON_CLIENT_ID!,`,
      `    client_secret: process.env.FALCON_CLIENT_SECRET!`,
      `  })`,
      `});`,
      `const { access_token } = await tokenRes.json();`,
      ``,
      `const apiRes = await fetch("${fullEndpointUrl}${sampleQueryStr}", {`,
      `  method: "${match.method}",`,
      `  headers: {`,
      `    "Authorization": \`Bearer \${access_token}\`,`,
      `    "Accept": "application/json"${hasBody ? `,\n    "Content-Type": "application/json"` : ""}`,
      `  }${hasBody ? `,\n  body: JSON.stringify(${sampleBodyJson || "{}"})` : ""}`,
      `});`,
      `const data = await apiRes.json();`
    ].join("\n");

    const siblingEndpoints = this.endpoints
      .filter(
        (e) =>
          e.collection === match!.collection &&
          e.operationId !== match!.operationId &&
          !e.deprecated
      )
      .slice(0, 12)
      .map((e) => ({
        operationId: e.operationId,
        method: e.method,
        path: e.path,
        swaggerUrl: this.buildSwaggerDeepLink(env, e)
      }));

    return {
      cloudEnvironment: env,
      endpoint: {
        operationId: match.operationId,
        method: match.method,
        path: match.path,
        fullEndpointUrl,
        swaggerUrl,
        collection: match.collection,
        module: match.module,
        deprecated: Boolean(match.deprecated),
        description: match.description,
        fqlFilterFields: fqlFields.length > 0 ? fqlFields : undefined,
        parameters: match.parameters,
        payloadTemplates: payloadTemplates.length > 0 ? payloadTemplates : undefined
      },
      codeExamples: {
        curl: curlExample,
        pythonFalconPy: pythonFalconPyExample,
        typescriptFetch: typescriptFetchExample
      },
      siblingEndpointsInCollection: siblingEndpoints
    };
  }

  /**
   * Strict claim verification for the Output Auditor Agent.
   * Rejects fabricated operationIds/paths, wrong HTTP methods, wrong cloud realm hosts, and flags deprecated endpoints.
   */
  public verifyEndpointClaim(params: {
    operationId?: string;
    path?: string;
    method?: string;
    fullUrl?: string;
    realm?: string;
  }): EndpointClaimVerification {
    const env = resolveCloudEnvironment(params.realm);
    this.reloadForRealm(env.realm);

    const errors: string[] = [];
    const warnings: string[] = [];

    let extractedPath = params.path?.trim();
    let cloudHostMatches = true;

    if (params.fullUrl) {
      try {
        const parsed = new URL(params.fullUrl.trim());
        const expectedHost = new URL(env.apiBaseUrl).host.toLowerCase();
        if (parsed.host.toLowerCase() !== expectedHost) {
          cloudHostMatches = false;
          errors.push(
            `Cloud instance host mismatch: "${parsed.host}" does not match active realm ${env.label} (${expectedHost}).`
          );
        }
        if (!extractedPath) {
          extractedPath = parsed.pathname;
        }
      } catch {
        cloudHostMatches = false;
        errors.push(`Invalid URL format: "${params.fullUrl}"`);
      }
    }

    const opLower = params.operationId?.trim().toLowerCase();
    const pathLower = extractedPath?.toLowerCase();
    const methodUpper = params.method?.trim().toUpperCase();

    let candidates = this.endpoints;
    if (opLower && pathLower) {
      candidates = this.endpoints.filter(
        (e) => e.operationId.toLowerCase() === opLower && e.path.toLowerCase() === pathLower
      );
      if (candidates.length === 0) {
        // Check if one matches to report clearer mismatch
        const byOp = this.endpoints.filter((e) => e.operationId.toLowerCase() === opLower);
        const byPath = this.endpoints.filter((e) => e.path.toLowerCase() === pathLower);
        if (byOp.length > 0 && byPath.length === 0) {
          errors.push(
            `Path "${extractedPath}" does not exist in Swagger; operationId "${params.operationId}" maps to "${byOp[0].path}".`
          );
        } else if (byPath.length > 0 && byOp.length === 0) {
          errors.push(
            `OperationId "${params.operationId}" does not exist for path "${extractedPath}" (valid operationIds: ${byPath.map((b) => b.operationId).join(", ")}).`
          );
        } else {
          errors.push(
            `Endpoint not found in Swagger for operationId="${params.operationId}" and path="${extractedPath}".`
          );
        }
      }
    } else if (opLower) {
      candidates = this.endpoints.filter((e) => e.operationId.toLowerCase() === opLower);
      if (candidates.length === 0) {
        errors.push(`OperationId "${params.operationId}" does not exist in CrowdStrike Swagger.`);
      }
    } else if (pathLower) {
      candidates = this.endpoints.filter((e) => e.path.toLowerCase() === pathLower);
      if (candidates.length === 0) {
        errors.push(`Endpoint path "${extractedPath}" does not exist in CrowdStrike Swagger.`);
      }
    } else {
      errors.push("At least one of operation_id, path, or full_url must be provided.");
      candidates = [];
    }

    let matched: SwaggerEndpointEntry | undefined;
    let methodMatches = true;

    if (candidates.length > 0) {
      if (methodUpper) {
        matched = candidates.find((c) => c.method.toUpperCase() === methodUpper);
        if (!matched) {
          methodMatches = false;
          const validMethods = candidates.map((c) => `${c.method} (${c.operationId})`).join(", ");
          errors.push(
            `HTTP method "${methodUpper}" is invalid for "${candidates[0].path}". Supported method(s): ${validMethods}.`
          );
          matched = candidates[0];
        }
      } else {
        matched = candidates[0];
      }
    }

    const exists = candidates.length > 0 && methodMatches;
    const deprecated = Boolean(matched?.deprecated);
    if (exists && deprecated) {
      warnings.push(
        `Endpoint ${matched!.operationId} (${matched!.method} ${matched!.path}) is marked DEPRECATED in Swagger.`
      );
    }

    let suggestions: Array<{ operationId: string; method: string; path: string }> | undefined;
    if (!exists || !methodMatches) {
      const searchHint = extractedPath || params.operationId || "";
      if (searchHint) {
        suggestions = this.searchEndpoints({
          query: searchHint.replace(/[\/_-]+/g, " "),
          realm: env.realm,
          limit: 3
        }).results.map((r) => ({
          operationId: r.operationId,
          method: r.method,
          path: r.path
        }));
      }
    }

    return {
      input: {
        operation_id: params.operationId,
        method: params.method,
        path: extractedPath,
        full_url: params.fullUrl
      },
      exists,
      methodMatches,
      cloudHostMatches,
      deprecated,
      ...(matched && exists
        ? {
            matchedEndpoint: {
              operationId: matched.operationId,
              method: matched.method,
              path: matched.path,
              fullEndpointUrl: `${env.apiBaseUrl}${matched.path}`,
              swaggerUrl: this.buildSwaggerDeepLink(env, matched),
              collection: matched.collection
            }
          }
        : {}),
      warnings,
      errors,
      ...(suggestions && suggestions.length > 0 ? { suggestions } : {})
    };
  }

  public adaptMarkdownForCloudInstance(markdown: string, realm?: string): string {
    const env = resolveCloudEnvironment(realm);
    if (env.realm === "us-1") {
      return markdown;
    }
    return markdown
      .replace(
        /https:\/\/assets\.falcon\.crowdstrike\.com\/support\/api\/swagger\.html/g,
        env.swaggerHtmlUrl
      )
      .replace(/https:\/\/api\.crowdstrike\.com/g, env.apiBaseUrl);
  }
}
