import json
import sys
from pathlib import Path

sys.path.insert(0, "tools/research")
import index_acreditacion as ia

idx = json.load(open(".project_memory/research/acreditacion_index.json", encoding="utf-8"))
extra_folders = ["SIAC_Tecnologica", "presentación Vice", "_root", "Proceso inducción"]
out_stats = {}
for folder in extra_folders:
    cands = [
        e for e in idx["files"]
        if e["top_folder"] == folder and e["ext"] in (".xlsx", ".docx", ".pdf", ".pptx", ".md", ".txt", ".csv")
    ]
    prio = {".xlsx": 0, ".csv": 0, ".md": 1, ".docx": 2, ".pptx": 3, ".pdf": 4, ".txt": 5}
    cands.sort(key=lambda e: (prio.get(e["ext"], 9), e["rel_path"]))
    sel = cands[:25]
    safe = folder.replace(" ", "_").replace("ó", "o").replace("í", "i")
    out_file = Path("_research/text") / (safe + ".txt")
    chunks = []
    for e in sel:
        fp = Path("Acreditación_Alta Calidad") / e["rel_path"]
        try:
            ext = e["ext"]
            if ext == ".xlsx":
                txt = ia.extract_xlsx(fp)
            elif ext == ".docx":
                txt = ia.extract_docx(fp)
            elif ext == ".pdf":
                txt = ia.extract_pdf(fp)
            elif ext == ".pptx":
                txt = ia.extract_pptx(fp)
            else:
                txt = ia.extract_plain(fp)
            chunks.append("\n" + "=" * 70 + "\n" + txt)
        except Exception as exc:
            chunks.append(f"\n=== ERROR {e['rel_path']}: {type(exc).__name__}: {exc} ===")
    out_file.write_text("\n".join(chunks), encoding="utf-8")
    out_stats[folder] = {
        "total": len(cands),
        "processed": len(sel),
        "bytes": out_file.stat().st_size,
        "dump": out_file.as_posix(),
    }
print(json.dumps(out_stats, ensure_ascii=False))
