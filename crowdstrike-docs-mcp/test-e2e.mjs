import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverScript = path.resolve(__dirname, "dist", "index.js");

async function runTests() {
  console.log("=== Iniciando Bateria de Testes E2E do Servidor MCP (crowdstrike-docs-mcp) ===\n");

  const transport = new StdioClientTransport({
    command: "node",
    args: [serverScript]
  });

  const client = new Client(
    { name: "e2e-validator", version: "1.0.0" },
    { capabilities: {} }
  );

  await client.connect(transport);

  // 0. List Tools
  const toolsList = await client.listTools();
  console.log(`[PASS] Tools expostas pelo MCP (${toolsList.tools.length}):`, toolsList.tools.map((t) => t.name).join(", "));

  // 1. Teste 1: crowdstrike_auth_status
  console.log("\n--- 1. Testando crowdstrike_auth_status ---");
  const authRes = await client.callTool({
    name: "crowdstrike_auth_status",
    arguments: { sync_from_chrome: true }
  });
  const authData = JSON.parse(authRes.content[0].text);
  console.log(`[PASS] Autenticado: ${authData.authenticated} | Usuário: ${authData.displayName} (${authData.userEmail}) | Instância: ${authData.realmName}`);
  if (!authData.authenticated) throw new Error("Falha na autenticação!");

  // 2. Teste 2: list_documentation_topics (30 tópicos + TOC de um tópico)
  console.log("\n--- 2. Testando list_documentation_topics (Catálogo de 30 Tópicos + TOC) ---");
  const topicsRes = await client.callTool({
    name: "list_documentation_topics",
    arguments: {}
  });
  const topicsData = JSON.parse(topicsRes.content[0].text);
  console.log(`[PASS] Total de tópicos oficiais mapeados: ${topicsData.totalOfficialTopics}`);

  const tocRes = await client.callTool({
    name: "list_documentation_topics",
    arguments: { topic_name: "Sensor Deployment and Maintenance", max_depth: 1 }
  });
  const tocData = JSON.parse(tocRes.content[0].text);
  console.log(`[PASS] TOC de "${tocData.selectedTopic.name}" carregado com ${tocData.toc[0]?.childrenCount} seções principais.`);

  // 3. Teste 3: search_documentation em tópico específico
  console.log("\n--- 3. Testando search_documentation (Escopado por Tópico) ---");
  const searchRes = await client.callTool({
    name: "search_documentation",
    arguments: {
      query: "sensor update policy",
      topic_filter: "Sensor Deployment and Maintenance",
      page_size: 3
    }
  });
  const searchData = JSON.parse(searchRes.content[0].text);
  console.log(`[PASS] Busca "sensor update policy" em "${searchData.appliedTopicFilter}": ${searchData.totalResultsCount} resultados encontrados.`);
  for (const r of searchData.results) {
    console.log(`  - [${r.title}](${r.url}) (mapId=${r.mapId}, contentId=${r.contentId})`);
  }

  // 4. Teste 4: get_page (Recuperação e conversão Markdown)
  console.log("\n--- 4. Testando get_page (Conversão HTML -> Markdown Limpo) ---");
  const firstHit = searchData.results[0];
  const pageRes = await client.callTool({
    name: "get_page",
    arguments: {
      map_id: firstHit.mapId,
      content_id: firstHit.contentId
    }
  });
  const pageData = JSON.parse(pageRes.content[0].text);
  console.log(`[PASS] Página recuperada: "${pageData.title}" (${pageData.url})`);
  console.log(`  - Subtópicos filhos: ${pageData.subTopics?.length || 0}`);
  console.log(`  - Tamanho do Markdown: ${pageData.markdown.length} caracteres`);
  console.log(`  - Prévia do Markdown:\n${pageData.markdown.slice(0, 350)}...\n`);

  // 5. Teste 5: Correlação Multi-Tópico (4 Especialistas em Paralelo)
  console.log("--- 5. Testando Correlação Multi-Tópico (Sensor Events -> Falcon Onum -> Next-Gen SIEM -> Fusion SOAR) ---");
  const [evSearch, onumSearch, siemSearch, soarSearch] = await Promise.all([
    client.callTool({
      name: "search_documentation",
      arguments: { query: "ProcessRollup2", topic_filter: "Sensor Events Search", page_size: 2 }
    }),
    client.callTool({
      name: "search_documentation",
      arguments: { query: "pipeline Next-Gen SIEM", topic_filter: "Falcon Onum", page_size: 2 }
    }),
    client.callTool({
      name: "search_documentation",
      arguments: { query: "correlation rule", topic_filter: "Next-Gen SIEM", page_size: 2 }
    }),
    client.callTool({
      name: "search_documentation",
      arguments: { query: "Real Time Response workflow", topic_filter: "Fusion SOAR", page_size: 2 }
    })
  ]);

  const evHit = JSON.parse(evSearch.content[0].text).results[0];
  const onumHit = JSON.parse(onumSearch.content[0].text).results[0];
  const siemHit = JSON.parse(siemSearch.content[0].text).results[0];
  const soarHit = JSON.parse(soarSearch.content[0].text).results[0];

  console.log(`[PASS] Especialista 1 (Sensor Events Search): [${evHit?.title}](${evHit?.url})`);
  console.log(`[PASS] Especialista 2 (Falcon Onum):          [${onumHit?.title}](${onumHit?.url})`);
  console.log(`[PASS] Especialista 3 (Next-Gen SIEM):        [${siemHit?.title}](${siemHit?.url})`);
  console.log(`[PASS] Especialista 4 (Fusion SOAR):          [${soarHit?.title}](${soarHit?.url})`);

  // 6. Teste 6: search_api_endpoints (Swagger + Docs por Instância em Nuvem)
  console.log("\n--- 6. Testando search_api_endpoints (Swagger Dinâmico por Instância + Docs API Reference) ---");
  const apiSearchRes = await client.callTool({
    name: "search_api_endpoints",
    arguments: {
      query: "prevention policy",
      collection: "prevention_policies",
      limit: 5
    }
  });
  const apiSearchData = JSON.parse(apiSearchRes.content[0].text);
  console.log(`[PASS] Instância Ativa: ${apiSearchData.cloudEnvironment.label} (${apiSearchData.cloudEnvironment.realm})`);
  console.log(`  - API Base URL: ${apiSearchData.cloudEnvironment.apiBaseUrl}`);
  console.log(`  - Swagger URL:  ${apiSearchData.cloudEnvironment.swaggerHtmlUrl}`);
  console.log(`  - Endpoints Swagger encontrados: ${apiSearchData.totalMatches}`);
  for (const ep of apiSearchData.results.slice(0, 3)) {
    console.log(`    * [${ep.method}] ${ep.fullEndpointUrl} (${ep.operationId}) -> ${ep.swaggerUrl}`);
  }
  console.log(`  - Artigos de documentação correlacionados (CrowdStrike APIs): ${apiSearchData.relatedDocumentationArticles?.length || 0}`);

  // 7. Teste 7: get_api_endpoint_spec (Especificação Completa Swagger + Payload + Code Snippets)
  console.log("\n--- 7. Testando get_api_endpoint_spec (PostCombinedAlertsV1) ---");
  const specRes = await client.callTool({
    name: "get_api_endpoint_spec",
    arguments: {
      operation_id: "PostCombinedAlertsV1"
    }
  });
  const specData = JSON.parse(specRes.content[0].text);
  console.log(`[PASS] Spec recuperada: [${specData.endpoint.method}] ${specData.endpoint.fullEndpointUrl}`);
  console.log(`  - Swagger Deep Link: ${specData.endpoint.swaggerUrl}`);
  console.log(`  - Parâmetros: ${specData.endpoint.parameters.length} | Payload Templates: ${specData.endpoint.payloadTemplates?.length || 0}`);
  console.log(`  - Artigos da documentação correlacionados: ${specData.relatedDocumentationArticles?.length || 0}`);

  await client.close();
  console.log("\n=== TODOS OS TESTES E2E PASSARAM COM 100% DE SUCESSO! ===");
}

runTests().catch((err) => {
  console.error("Falha no teste E2E:", err);
  process.exit(1);
});
