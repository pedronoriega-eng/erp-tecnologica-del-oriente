import json
from pathlib import Path

p = Path(".project_memory/EVIDENCE_AND_SKILLS_INDEX.json")
idx = json.loads(p.read_text(encoding="utf-8"))
idx["skills_adaptadas_workspace"] = [
    {"name": "to-supabase-rls", "path": ".agents/skills/to-supabase-rls/SKILL.md", "license": "MIT"},
    {"name": "to-zero-trust-auth", "path": ".agents/skills/to-zero-trust-auth/SKILL.md", "license": "CC-BY-4.0 / MIT"},
    {"name": "to-fastapi-ortools", "path": ".agents/skills/to-fastapi-ortools/SKILL.md", "license": "MIT"},
    {"name": "to-mcp-governance", "path": ".agents/skills/to-mcp-governance/SKILL.md", "license": "Apache-2.0 / MIT"},
    {"name": "to-stitch-ui", "path": ".agents/skills/to-stitch-ui/SKILL.md", "license": "MIT / Apache-2.0"},
    {"name": "to-react-realtime-dashboard", "path": ".agents/skills/to-react-realtime-dashboard/SKILL.md", "license": "MIT"},
    {"name": "to-qa-playwright-pytest", "path": ".agents/skills/to-qa-playwright-pytest/SKILL.md", "license": "MIT"},
    {"name": "to-ci-security-devops", "path": ".agents/skills/to-ci-security-devops/SKILL.md", "license": "MIT"},
    {"name": "to-erp-architecture", "path": ".agents/skills/to-erp-architecture/SKILL.md", "license": "MIT"},
    {"name": "to-siac-sgi-habeas-data", "path": ".agents/skills/to-siac-sgi-habeas-data/SKILL.md", "license": "MIT"},
]
p.write_text(json.dumps(idx, ensure_ascii=False, indent=2), encoding="utf-8")

for jf in [
    "docs/KPI_CATALOG.json",
    ".project_memory/STATE_CHECKPOINT.json",
    ".project_memory/EVIDENCE_AND_SKILLS_INDEX.json",
    ".project_memory/research/institutional_corpus.json",
    ".project_memory/research/programs_catalog.json",
]:
    data = json.loads(Path(jf).read_text(encoding="utf-8"))
    if "kpis" in data:
        print(f"JSON OK: {jf} (kpis={len(data['kpis'])}, disc={len(data['discrepancias_por_conciliar'])})")
    else:
        print(f"JSON OK: {jf}")
