import json
import os
import re
from pathlib import Path

ROOT = Path(r"_research/skills")
OUT_INV = Path(r".project_memory/research/skills_inventory.json")
OUT_SHORT = Path(r".project_memory/research/shortlist_skills.json")

KEYWORDS = [
    "postgres", "postgresql", "supabase", "rls", "row-level", "sql",
    "security", "auth", "authentication", "rbac", "owasp", "argon", "bcrypt",
    "api", "fastapi", "openapi", "rest", "pydantic",
    "mcp", "model-context-protocol",
    "react", "typescript", "vite", "tailwind", "frontend",
    "ui", "ux", "design", "stitch", "dashboard", "accessibility", "a11y",
    "testing", "playwright", "e2e", "pytest", "qa",
    "ci", "ci/cd", "github-actions", "docker", "devops",
    "docs", "architecture", "audit", "privacy", "gdpr"
]


def parse_frontmatter(text: str) -> dict:
    m = re.match(r"^---\s*\r?\n(.*?)\r?\n---\s*\r?\n", text, re.DOTALL)
    if not m:
        return {}
    block = m.group(1)
    data = {}
    cur_key = None
    cur_val = []
    for line in block.splitlines():
        km = re.match(r"^([A-Za-z0-9_-]+):\s*(.*)$", line)
        if km and not line.startswith((" ", "\t")):
            if cur_key is not None:
                data[cur_key] = " ".join(cur_val).strip().strip('"\'')
            cur_key = km.group(1)
            val = km.group(2).strip()
            if val in (">-", ">", "|", "|-"):
                cur_val = []
            else:
                cur_val = [val]
        elif cur_key is not None:
            cur_val.append(line.strip())
    if cur_key is not None:
        data[cur_key] = " ".join(cur_val).strip().strip('"\'')
    return data


def detect_license(repo_dir: Path) -> str:
    for name in ("LICENSE", "LICENSE.md", "LICENSE.txt", "license"):
        p = repo_dir / name
        if p.exists():
            head = p.read_text(encoding="utf-8", errors="ignore")[:300]
            for lic in ("MIT", "Apache License", "GPL", "LGPL", "BSD", "CC0", "CC-BY"):
                if lic.lower() in head.lower():
                    return lic
            return head.splitlines()[0][:80] if head.splitlines() else "present_unknown"
    return "not_found"


def parse_readme_links(repo_dir: Path, repo_name: str, license_str: str) -> list:
    items = []
    readme = None
    for name in ("README.md", "readme.md"):
        p = repo_dir / name
        if p.exists():
            readme = p
            break
    if not readme:
        return items
    text = readme.read_text(encoding="utf-8", errors="ignore")
    category = "uncategorized"
    for line in text.splitlines():
        hm = re.match(r"^#{2,4}\s+(.+)$", line.strip())
        if hm:
            category = re.sub(r"[`*_]", "", hm.group(1)).strip()[:100]
            continue
        for lm in re.finditer(r"\[([^\]]{2,80})\]\((https?://[^\s)]+)\)", line):
            name, url = lm.group(1).strip(), lm.group(2).strip()
            if any(skip in url.lower() for skip in ("shields.io", "badge", "stargazers", "twitter.com", "x.com", "discord", "buymeacoffee", "github.com/heilcheng/awesome-agent-skills", "github.com/sickn33")):
                continue
            desc = line[lm.end():].strip(" :-—|")[:200]
            items.append({
                "source_repo": repo_name,
                "kind": "readme_link",
                "name": name,
                "description": desc,
                "category": category,
                "url": url,
                "path": str(readme.as_posix()),
                "license": license_str,
            })
    return items


def main():
    inventory = []
    repo_stats = {}
    if not ROOT.exists():
        print("ROOT does not exist:", ROOT)
        return
    for repo_dir in sorted(ROOT.iterdir()):
        if not repo_dir.is_dir():
            continue
        repo_name = repo_dir.name
        lic = detect_license(repo_dir)
        skill_count = 0
        for skill_md in repo_dir.rglob("SKILL.md"):
            if ".git" in skill_md.parts:
                continue
            txt = skill_md.read_text(encoding="utf-8", errors="ignore")[:4000]
            fm = parse_frontmatter(txt)
            name = fm.get("name") or skill_md.parent.name
            desc = fm.get("description") or ""
            rel = skill_md.relative_to(Path(".")).as_posix()
            inventory.append({
                "source_repo": repo_name,
                "kind": "skill_md",
                "name": name,
                "description": desc[:400],
                "path": rel,
                "license": fm.get("license") or lic,
            })
            skill_count += 1
        readme_items = parse_readme_links(repo_dir, repo_name, lic)
        # Keep readme links if repo has few SKILL.md files or to capture external catalogs
        if skill_count < 20 or len(readme_items) <= 200:
            inventory.extend(readme_items)
        repo_stats[repo_name] = {
            "license": lic,
            "skill_md_count": skill_count,
            "readme_links_count": len(readme_items),
            "readme_links_included": (skill_count < 20 or len(readme_items) <= 200),
        }

    # Deduplicate slightly and score for shortlist
    scored = []
    seen = set()
    for item in inventory:
        hay = f"{item['name']} {item['description']} {item.get('category','')} {item['path']}".lower()
        hits = [kw for kw in KEYWORDS if re.search(r"(?<![a-z])" + re.escape(kw) + r"(?![a-z])", hay)]
        if not hits:
            continue
        key = (item["source_repo"], item["kind"], item["name"].lower())
        if key in seen:
            continue
        seen.add(key)
        score = len(set(hits)) + (2 if item["kind"] == "skill_md" else 0)
        scored.append({**item, "matched_keywords": sorted(set(hits)), "score": score})

    scored.sort(key=lambda x: (-x["score"], x["source_repo"], x["name"]))
    # Cap shortlist to top 40 prioritizing skill_md diversity
    shortlist = scored[:40]

    OUT_INV.parent.mkdir(parents=True, exist_ok=True)
    OUT_INV.write_text(json.dumps({"stats": repo_stats, "total_items": len(inventory), "items": inventory}, ensure_ascii=False, indent=2), encoding="utf-8")
    OUT_SHORT.write_text(json.dumps({"total_matched": len(scored), "shortlist_count": len(shortlist), "items": shortlist}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"stats": repo_stats, "total_items": len(inventory), "matched": len(scored), "shortlist": len(shortlist)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
