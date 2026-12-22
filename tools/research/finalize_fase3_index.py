import json
from pathlib import Path

specs = json.loads(Path(".project_memory/STITCH_SPECS.json").read_text(encoding="utf-8"))
idx_path = Path(".project_memory/EVIDENCE_AND_SKILLS_INDEX.json")
idx = json.loads(idx_path.read_text(encoding="utf-8"))
idx["artefactos_stitch_fase3"] = {
    "project_id": specs["project_id"],
    "project_title": specs["project_title"],
    "design_system_id": specs["design_system_id"],
    "account_url": specs["account_url"],
    "screens": [{"slug": s["slug"], "route": s["route"], "id": s["id"], "title": s["title"]} for s in specs["screens"]],
}
idx_path.write_text(json.dumps(idx, ensure_ascii=False, indent=2), encoding="utf-8")

for jf in [
    ".project_memory/STITCH_SPECS.json",
    ".project_memory/STATE_CHECKPOINT.json",
    ".project_memory/EVIDENCE_AND_SKILLS_INDEX.json",
    "contracts/mcp.json",
]:
    json.loads(Path(jf).read_text(encoding="utf-8"))
    print("JSON OK:", jf)

# Verificación básica de balance $$ en db/schema.sql
sql = Path("db/schema.sql").read_text(encoding="utf-8")
cnt = sql.count("$$")
print("SQL $$ count:", cnt, "par:", cnt % 2 == 0)
print("SQL parens balance:", sql.count("(") == sql.count(")"), sql.count("("), sql.count(")"))
