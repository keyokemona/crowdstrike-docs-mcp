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
  parameters: SwaggerParameter[];
  deprecated?: boolean;
}

export interface PayloadTemplateEntry {
  functionName: string;
  summary: string;
  jsonTemplate: string;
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
  private loaded = false;
  private readonly userCacheDir: string;

  constructor() {
    this.userCacheDir = path.join(os.homedir(), ".crowdstrike-docs-mcp");
  }

  private ensureLoaded(realm?: string): void {
    if (!this.loaded) {
      const candidatePaths = [
        path.resolve(__dirname, "data", "swagger-catalog.json"),
        path.resolve(__dirname, "..", "src", "data", "swagger-catalog.json")
      ];
      for (const p of candidatePaths) {
        if (fs.existsSync(p)) {
          try {
            const raw = fs.readFileSync(p, "utf-8");
            const parsed = JSON.parse(raw) as CatalogDataFile;
            this.endpoints = Array.isArray(parsed.endpoints) ? parsed.endpoints : [];
            this.payloadsByModule = parsed.payloadsByModule || {};
            this.loaded = true;
            break;
          } catch {
            // Try next candidate
          }
        }
      }
    }

    if (realm) {
      this.mergeLiveCachedSwagger(realm);
    }
  }

  private mergeLiveCachedSwagger(realm: string): void {
    const env = resolveCloudEnvironment(realm);
    const liveCachePath = path.join(this.userCacheDir, `swagger-${env.realm}.json`);
    if (!fs.existsSync(liveCachePath)) {
      return;
    }
    try {
      const raw = fs.readFileSync(liveCachePath, "utf-8");
      const spec = JSON.parse(raw) as any;
      if (!spec || typeof spec.paths !== "object") return;

      const existingKeys = new Set(
        this.endpoints.map((e) => `${e.method}:${e.path}:${e.operationId}`)
      );

      for (const [epPath, methodsObj] of Object.entries<any>(spec.paths)) {
        if (!methodsObj || typeof methodsObj !== "object") continue;
        for (const [httpMethod, opObj] of Object.entries<any>(methodsObj)) {
          const upperMethod = httpMethod.toUpperCase();
          if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(upperMethod)) continue;
          if (!opObj || typeof opObj !== "object") continue;

          const operationId = opObj.operationId || `${upperMethod}_${epPath}`;
          const key = `${upperMethod}:${epPath}:${operationId}`;
          if (existingKeys.has(key)) continue;

          const tag =
            Array.isArray(opObj.tags) && opObj.tags[0]
              ? String(opObj.tags[0])
              : "general";
          const modName = tag.replace(/-/g, "_");

          this.endpoints.push({
            module: modName,
            operationId,
            method: upperMethod,
            path: epPath,
            description: opObj.description || opObj.summary || "",
            collection: tag,
            parameters: Array.isArray(opObj.parameters) ? opObj.parameters : [],
            deprecated: Boolean(opObj.deprecated)
          });
          existingKeys.add(key);
        }
      }
    } catch {
      // Ignore malformed live cache
    }
  }

  public hasCloudFrontCookies(cookieHeader: string): boolean {
    if (!cookieHeader) return false;
    return (
      cookieHeader.includes("CloudFront-Key-Pair-Id=") &&
      cookieHeader.includes("CloudFront-Signature=")
    );
  }

  public async trySyncLiveSwaggerFromCloud(
    cookieHeader: string,
    realm?: string
  ): Promise<{ synced: boolean; sourceUrl?: string; cachedFilePath?: string; message: string }> {
    const env = resolveCloudEnvironment(realm);
    if (!this.hasCloudFrontCookies(cookieHeader)) {
      return {
        synced: false,
        message: `Cookies CloudFront de sessão do Falcon Console não presentes atualmente para ${env.label}. Utilizando catálogo Swagger oficial integrado (${this.getStats(env.realm).totalEndpoints} endpoints) + documentação ao vivo em docs.crowdstrike.com.`
      };
    }

    try {
      const res = await fetch(env.swaggerJsonUrl, {
        headers: {
          cookie: cookieHeader,
          accept: "application/json",
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36"
        }
      });

      if (res.ok) {
        const text = await res.text();
        const parsed = JSON.parse(text);
        if (parsed && (parsed.swagger || parsed.openapi || parsed.paths)) {
          const cacheFile = path.join(this.userCacheDir, `swagger-${env.realm}.json`);
          fs.writeFileSync(cacheFile, text, "utf-8");
          this.mergeLiveCachedSwagger(env.realm);
          return {
            synced: true,
            sourceUrl: env.swaggerJsonUrl,
            cachedFilePath: cacheFile,
            message: `Especificação Swagger ao vivo sincronizada com sucesso da instância ${env.label} (${env.swaggerJsonUrl}).`
          };
        }
      }
    } catch {
      // Fallback to built-in catalog
    }

    return {
      synced: false,
      message: `Utilizando catálogo Swagger oficial integrado (${this.getStats(env.realm).totalEndpoints} endpoints) para a instância ${env.label}.`
    };
  }

  public getStats(realm?: string): {
    totalEndpoints: number;
    productionEndpoints: number;
    deprecatedEndpoints: number;
    totalCollections: number;
    collections: Array<{ collection: string; module: string; count: number }>;
  } {
    this.ensureLoaded(realm);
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
    const tagSlug = ep.collection.replace(/_/g, "-");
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
    this.ensureLoaded(env.realm);

    const includeDeprecated = params.includeDeprecated ?? false;
    const methodFilter = params.method ? params.method.trim().toUpperCase() : undefined;
    const collectionFilter = params.collection
      ? params.collection.trim().toLowerCase().replace(/[-\s]+/g, "_")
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
        const epCol = ep.collection.toLowerCase().replace(/[-\s]+/g, "_");
        const epMod = ep.module.toLowerCase().replace(/[-\s]+/g, "_");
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
        score += 40; // Bonus for matching all search terms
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
    this.ensureLoaded(env.realm);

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

    // Extract FQL filter fields if mentioned in description or filter parameter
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

    // Sibling endpoints in the same collection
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
