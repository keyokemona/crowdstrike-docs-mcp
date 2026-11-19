"""Dynamic multi-agent workflow orchestrating the 58-agent CrowdStrike Falcon organogram."""

import json
import os


def _load_org_config():
    root = WORKSPACES[0] if WORKSPACES else os.getcwd()
    reg_path = os.path.join(root, ".agents", "crowdstrike-org", "agents-registry.json")
    dep_path = os.path.join(root, ".agents", "crowdstrike-org", "cross-stack-dependencies.json")
    with open(reg_path, "r", encoding="utf-8") as f:
        registry = json.load(f)
    with open(dep_path, "r", encoding="utf-8") as f:
        deps = json.load(f)
    return registry, deps


async def main():
    question = (args or {}).get(
        "question",
        "Correlate Falcon telemetry with Next-Gen SIEM, Fusion SOAR, and REST APIs.",
    )
    registry, deps = _load_org_config()

    phase("1. Auth & Freshness Guardian Gate")
    auth_gate = await agent(
        prompt=(
            "Act as the CrowdStrike Auth & Freshness Guardian (.agents/skills/crowdstrike-auth-freshness-guardian/SKILL.md).\n"
            "1. Call crowdstrike_auth_status(sync_from_chrome=true) on MCP server `crowdstrike-docs`.\n"
            "2. Confirm authenticated=true, active realmName, and verifiedAt.\n"
            "3. If authenticated=false, stop and report auth_cleared=false immediately."
        ),
        schema={
            "type": "object",
            "properties": {
                "auth_cleared": {"type": "boolean"},
                "realm_name": {"type": "string"},
                "verified_at": {"type": "string"},
                "swagger_cloudfront_active": {"type": "boolean"},
                "message": {"type": "string"},
            },
            "required": ["auth_cleared", "message"],
        },
        role="Auth & Freshness Guardian",
    )
    log("Auth gate:", auth_gate)
    if not auth_gate.get("auth_cleared"):
        return {"status": "BLOCKED_AUTH_REQUIRED", "auth": auth_gate}

    phase("2. Coordinator & Cross-Stack Dependency Routing")
    patterns_summary = [
        {
            "id": p["id"],
            "triggerKeywords": p["triggerKeywords"],
            "requiredSpecialists": p["requiredSpecialists"],
        }
        for p in deps.get("patterns", [])
    ]
    all_specialists_by_id = {
        s["id"]: s
        for s in (registry.get("docSpecialists", []) + registry.get("apiSpecialists", []))
    }

    selected_ids = await agent(
        prompt=(
            "Act as the CrowdStrike Coordinator (.agents/skills/crowdstrike-multi-agent-org/SKILL.md).\n"
            f"User question: {question}\n"
            f"Cross-stack patterns: {json.dumps(patterns_summary)}\n"
            "Select the exact specialist agent IDs needed to cover every dependent module and API collection. "
            "Return only valid specialist IDs (spec-doc-* or spec-api-*)."
        ),
        schema={"type": "array", "items": {"type": "string"}},
        role="Coordinator Routing",
    )
    valid_selected = [sid for sid in selected_ids if sid in all_specialists_by_id]
    if not valid_selected:
        valid_selected = ["spec-doc-endpoint-security", "spec-api-endpoint-security-apis"]
    log("Dispatched specialists:", valid_selected)

    phase("3. Parallel Domain & Section Specialists")

    async def run_specialist(spec_id):
        spec = all_specialists_by_id[spec_id]
        return await agent(
            prompt=(
                f"{spec['systemPrompt']}\n\n"
                f"Question to investigate from your domain perspective: {question}\n"
                "Use live crowdstrike-docs MCP tools (search_documentation, get_page, sweep_category_solutions, "
                "search_api_endpoints, get_api_endpoint_spec). Return ONLY facts grounded in live tool output, "
                "preserving exact URLs, operationIds, paths, and correlation keys."
            ),
            schema={
                "type": "object",
                "properties": {
                    "agentId": {"type": "string"},
                    "topicOrSection": {"type": "string"},
                    "summary": {"type": "string"},
                    "urls": {"type": "array", "items": {"type": "string"}},
                    "apiEndpoints": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "operation_id": {"type": "string"},
                                "method": {"type": "string"},
                                "path": {"type": "string"},
                                "full_url": {"type": "string"},
                            },
                        },
                    },
                    "technicalClaims": {"type": "array", "items": {"type": "string"}},
                    "correlationKeys": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["agentId", "summary", "urls", "technicalClaims"],
            },
            role=spec["name"],
            model="flash",
        )

    evidence_packets = await parallel(valid_selected, run_specialist)
    log(f"Collected {len(evidence_packets)} specialist evidence packets.")

    phase("4. Cross-Stack Correlation Synthesis")
    draft = await agent(
        prompt=(
            "Act as the CrowdStrike Coordinator. Synthesize an end-to-end correlated answer for:\n"
            f"{question}\n\n"
            f"Active realm: {auth_gate.get('realm_name', 'us-1')}\n"
            f"Specialist Evidence Packets: {json.dumps(evidence_packets)}\n\n"
            "Show how each module connects via shared correlation keys, include clickable official URLs and "
            "Swagger endpoints, and list all verifiable URLs, API endpoints, topic names, and technical terms."
        ),
        schema={
            "type": "object",
            "properties": {
                "finalMarkdown": {"type": "string"},
                "urls": {"type": "array", "items": {"type": "string"}},
                "api_endpoints": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "operation_id": {"type": "string"},
                            "method": {"type": "string"},
                            "path": {"type": "string"},
                            "full_url": {"type": "string"},
                        },
                    },
                },
                "topic_names": {"type": "array", "items": {"type": "string"}},
                "technical_claims": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["finalMarkdown", "urls", "topic_names", "technical_claims"],
        },
        role="Cross-Stack Synthesizer",
    )

    phase("5. Anti-Hallucination Output Auditor Gate")
    audit = await agent(
        prompt=(
            "Act as the CrowdStrike Anti-Hallucination Output Auditor (.agents/skills/crowdstrike-output-auditor/SKILL.md).\n"
            "Call verify_output_grounding on the draft claims below:\n"
            f"- urls: {json.dumps(draft.get('urls', []))}\n"
            f"- api_endpoints: {json.dumps(draft.get('api_endpoints', []))}\n"
            f"- topic_names: {json.dumps(draft.get('topic_names', []))}\n"
            f"- technical_claims: {json.dumps([{'term': t} for t in draft.get('technical_claims', [])])}\n"
            f"- cloud_instance: {json.dumps(auth_gate.get('realm_name', 'us-1'))}\n\n"
            "Return the exact verdict and groundingScore returned by verify_output_grounding."
        ),
        schema={
            "type": "object",
            "properties": {
                "verdict": {"type": "string"},
                "groundingScore": {"type": "number"},
                "failedChecks": {"type": "integer"},
                "notes": {"type": "string"},
            },
            "required": ["verdict", "groundingScore"],
        },
        role="Output Auditor Gate",
    )
    log("Output Auditor Verdict:", audit)

    return {
        "auth": auth_gate,
        "specialistsDispatched": valid_selected,
        "audit": audit,
        "answer": draft["finalMarkdown"],
    }


result = await main()
result
