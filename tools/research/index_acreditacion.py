import json
import os
from datetime import datetime
from pathlib import Path

SRC = Path("Acreditación_Alta Calidad")
OUT_IDX = Path(".project_memory/research/acreditacion_index.json")
TEXT_DIR = Path("_research/text")

SKIP_EXTS = {".png", ".jpg", ".jpeg", ".emf", ".wmf", ".mp4", ".pyc", ".pkl", ".zip", ".svg", ".lnk", ".diff", ".rels"}
SKIP_DIRS = {"node_modules", ".git", "__pycache__", ".venv", "dist", "build", ".next"}
SKIP_NAMES = {".env"}

PRIORITY_FOLDERS = [
    "Cuadros maestros",
    "Planeación_Pedro",
    "Autoevaluación",
    "ISO_9001",
    "Documentos maestros",
    "Diseño curricular",
    "Bienestar",
    "Investigación_Proyección Social",
    "Rta Ministerio_Completitudes",
    "Alianza_CCS",
    "Centros de costos",
]

MAX_CHARS_DOC = 4000
MAX_ROWS_XLSX = 15
MAX_FILES_PER_FOLDER = 35


def extract_xlsx(path: Path) -> str:
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    parts = [f"FILE: {path.as_posix()}", f"SHEETS: {wb.sheetnames}"]
    for sname in wb.sheetnames[:10]:
        ws = wb[sname]
        parts.append(f"\n--- SHEET: {sname} ---")
        for i, row in enumerate(ws.iter_rows(values_only=True)):
            if i >= MAX_ROWS_XLSX:
                break
            vals = [str(v)[:80] if v is not None else "" for v in row[:20]]
            if any(v.strip() for v in vals):
                parts.append(" | ".join(vals))
    wb.close()
    return "\n".join(parts)[:MAX_CHARS_DOC * 2]


def extract_docx(path: Path) -> str:
    from docx import Document
    doc = Document(path)
    parts = [f"FILE: {path.as_posix()}"]
    for p in doc.paragraphs:
        if p.text.strip():
            parts.append(p.text.strip())
        if sum(len(x) for x in parts) > MAX_CHARS_DOC:
            break
    if doc.tables and sum(len(x) for x in parts) < MAX_CHARS_DOC:
        parts.append("\n--- TABLES ---")
        for t in doc.tables[:5]:
            for row in t.rows[:8]:
                parts.append(" | ".join(c.text.replace("\n", " ").strip()[:60] for c in row.cells[:10]))
    return "\n".join(parts)[:MAX_CHARS_DOC]


def extract_pdf(path: Path) -> str:
    from pypdf import PdfReader
    reader = PdfReader(str(path))
    parts = [f"FILE: {path.as_posix()}", f"PAGES: {len(reader.pages)}"]
    for idx, page in enumerate(reader.pages[:8]):
        try:
            txt = page.extract_text() or ""
        except Exception:
            txt = ""
        if txt.strip():
            parts.append(f"[p{idx+1}] " + txt.strip())
        if sum(len(x) for x in parts) > MAX_CHARS_DOC:
            break
    return "\n".join(parts)[:MAX_CHARS_DOC]


def extract_pptx(path: Path) -> str:
    from pptx import Presentation
    prs = Presentation(str(path))
    parts = [f"FILE: {path.as_posix()}", f"SLIDES: {len(prs.slides)}"]
    for idx, slide in enumerate(prs.slides[:15]):
        stxt = []
        for shape in slide.shapes:
            if getattr(shape, "has_text_frame", False):
                t = shape.text_frame.text.strip()
                if t:
                    stxt.append(t)
        if stxt:
            parts.append(f"[s{idx+1}] " + " / ".join(stxt))
        if sum(len(x) for x in parts) > MAX_CHARS_DOC:
            break
    return "\n".join(parts)[:MAX_CHARS_DOC]


def extract_plain(path: Path) -> str:
    return f"FILE: {path.as_posix()}\n" + path.read_text(encoding="utf-8", errors="ignore")[:MAX_CHARS_DOC]


def main():
    index_entries = []
    skipped_env = 0
    for root, dirs, files in os.walk(SRC):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for fname in files:
            low = fname.lower()
            if low in SKIP_NAMES or low.endswith(".env") or low.startswith(".env."):
                skipped_env += 1
                continue
            fpath = Path(root) / fname
            ext = fpath.suffix.lower()
            if ext in SKIP_EXTS:
                continue
            try:
                st = fpath.stat()
                rel = fpath.relative_to(SRC).as_posix()
                top = rel.split("/")[0] if "/" in rel else "_root"
                index_entries.append({
                    "rel_path": rel,
                    "top_folder": top,
                    "ext": ext,
                    "size_bytes": st.st_size,
                    "mtime": datetime.fromtimestamp(st.st_mtime).isoformat(timespec="seconds"),
                })
            except OSError:
                continue

    OUT_IDX.parent.mkdir(parents=True, exist_ok=True)
    by_folder = {}
    for e in index_entries:
        by_folder[e["top_folder"]] = by_folder.get(e["top_folder"], 0) + 1
    OUT_IDX.write_text(json.dumps({
        "total_indexed": len(index_entries),
        "skipped_env_files": skipped_env,
        "by_folder": by_folder,
        "files": index_entries,
    }, ensure_ascii=False, indent=2), encoding="utf-8")

    # Extract text from priority folders
    TEXT_DIR.mkdir(parents=True, exist_ok=True)
    extract_stats = {}
    for folder in PRIORITY_FOLDERS:
        candidates = [
            e for e in index_entries
            if e["top_folder"] == folder and e["ext"] in (".xlsx", ".docx", ".pdf", ".pptx", ".md", ".txt", ".csv")
        ]
        # Prefer xlsx, docx, md, txt, pdf, pptx; sort smaller-to-reasonable so we get broad coverage
        priority_ext = {".xlsx": 0, ".csv": 0, ".md": 1, ".docx": 2, ".pptx": 3, ".pdf": 4, ".txt": 5}
        candidates.sort(key=lambda e: (priority_ext.get(e["ext"], 9), e["rel_path"]))
        selected = candidates[:MAX_FILES_PER_FOLDER]
        out_file = TEXT_DIR / (folder.replace(" ", "_").replace("ó", "o").replace("í", "i") + ".txt")
        chunks = []
        ok = 0
        errs = 0
        for e in selected:
            fp = SRC / e["rel_path"]
            try:
                ext = e["ext"]
                if ext == ".xlsx":
                    txt = extract_xlsx(fp)
                elif ext == ".docx":
                    txt = extract_docx(fp)
                elif ext == ".pdf":
                    txt = extract_pdf(fp)
                elif ext == ".pptx":
                    txt = extract_pptx(fp)
                else:
                    txt = extract_plain(fp)
                chunks.append("\n" + "=" * 70 + "\n" + txt)
                ok += 1
            except Exception as exc:
                chunks.append(f"\n=== ERROR {e['rel_path']}: {type(exc).__name__}: {exc} ===")
                errs += 1
        out_file.write_text("\n".join(chunks), encoding="utf-8")
        extract_stats[folder] = {
            "total_candidates": len(candidates),
            "processed": len(selected),
            "ok": ok,
            "errors": errs,
            "dump_file": out_file.as_posix(),
            "dump_bytes": out_file.stat().st_size,
        }

    print(json.dumps({"total_indexed": len(index_entries), "skipped_env": skipped_env, "by_folder": by_folder, "extract_stats": extract_stats}, ensure_ascii=False))


if __name__ == "__main__":
    main()
