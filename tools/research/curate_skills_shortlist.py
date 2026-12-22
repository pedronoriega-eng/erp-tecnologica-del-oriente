import json
import re
from pathlib import Path

inv = json.load(open(".project_memory/research/skills_inventory.json", encoding="utf-8"))
seen = {}
for it in inv["items"]:
    if it["kind"] != "skill_md":
        continue
    nm = it["name"].lower().strip()
    path = it["path"]
    rank = (
        0 if ("/skills/" in path and "plugins/" not in path and ".agents/" not in path and "mirrors/" not in path) else 1,
        len(path),
    )
    if nm not in seen or rank < seen[nm][0]:
        seen[nm] = (rank, it)
unique_skills = [v[1] for v in seen.values()]

def find(patterns, limit=6):
    rx = [re.compile(p, re.I) for p in patterns]
    out = []
    for it in unique_skills:
        hay = (it["name"] + " " + it["description"]).lower()
        hits = sum(1 for r in rx if r.search(hay))
        nm_hits = sum(1 for r in rx if r.search(it["name"]))
        if hits > 0:
            out.append((nm_hits * 3 + hits, it))
    out.sort(key=lambda x: (-x[0], len(x[1]["path"]), x[1]["name"]))
    return [x[1] for x in out[:limit]]

buckets = {
    "db_supabase_rls": find([r"supabase", r"\brls\b", r"row[- ]level", r"postgres"], 6),
    "security_auth_rbac": find([r"owasp", r"rbac", r"argon2", r"bcrypt", r"auth(entication|orization)?", r"api[- ]security", r"database[- ]security"], 6),
    "backend_fastapi": find([r"fastapi", r"openapi", r"pydantic"], 5),
    "mcp_builder": find([r"mcp[- ]?(builder|server|sdk|dev|guide|architect|create|tool)", r"fastmcp", r"build.*mcp"], 6),
    "frontend_react_ts_vite_stitch": find([r"stitch", r"tailwind", r"\bvite\b", r"dashboard", r"react[- ]patterns", r"wcag|accessibility"], 7),
    "qa_playwright_pytest": find([r"playwright", r"pytest", r"e2e[- ]testing"], 5),
    "ci_github_docker": find([r"github[- ]actions", r"docker", r"gitleaks|secret[- ]scan", r"ci[- ]?cd"], 5),
    "arch_privacy_iso": find([r"\badr\b", r"architecture", r"gdpr|privacy|pii", r"audit"], 5),
}

flat = []
used = set()
for b, items in buckets.items():
    for it in items:
        key = it["name"].lower()
        if key in used:
            continue
        used.add(key)
        flat.append({**it, "domain": b})

hl = [
    it for it in inv["items"]
    if it["kind"] == "readme_link"
    and any(k in (it["name"] + " " + it["description"] + " " + it["url"]).lower() for k in ["supabase", "postgres", "stitch", "mcp-builder", "mcp", "playwright", "fastapi", "owasp", "security", "tailwind", "docker"])
][:20]

out = {
    "stats": inv["stats"],
    "unique_skill_md_count": len(unique_skills),
    "shortlist_count": len(flat),
    "shortlist_skills": flat,
    "heilcheng_relevant_links": hl,
}
Path(".project_memory/research/shortlist_skills.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
for s in flat:
    print(f"[{s['domain']}] {s['name']} :: {s['path']}")
print("--- HEILCHENG LINKS ---")
for l in hl[:10]:
    print(f"{l['name']} -> {l['url']}")
