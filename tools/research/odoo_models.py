import ast
import json
import re
from pathlib import Path

OPENEDUCAT = Path(r"_research/erp/openeducat_erp")
UNITIME_MODEL = Path(r"_research/erp/unitime/JavaSource/org/unitime/timetable/model")
CPSOLVER = Path(r"_research/erp/cpsolver/src/org/cpsolver/coursett")
REA_DIR = Path(r"_research/erp/rea")
OUT = Path(r".project_memory/research/rea_findings.json")


def parse_openeducat():
    if not OPENEDUCAT.exists():
        return {"error": "openeducat_erp not cloned"}
    modulos = []
    entidades = []
    for manifest in sorted(OPENEDUCAT.glob("*/__manifest__.py")):
        mod_dir = manifest.parent
        txt = manifest.read_text(encoding="utf-8", errors="ignore")
        name = mod_dir.name
        display_name = name
        depends = []
        summary = ""
        try:
            d = ast.literal_eval(txt)
            display_name = d.get("name", name)
            depends = d.get("depends", [])
            summary = d.get("summary", "")
        except Exception:
            nm = re.search(r"['\"]name['\"]\s*:\s*['\"]([^'\"]+)['\"]", txt)
            if nm:
                display_name = nm.group(1)
            dm = re.search(r"['\"]depends['\"]\s*:\s*\[([^\]]*)\]", txt)
            if dm:
                depends = re.findall(r"['\"]([^'\"]+)['\"]", dm.group(1))
        modulos.append({
            "module": name,
            "name": display_name,
            "depends": depends,
            "summary": summary,
            "path": manifest.as_posix(),
        })
        models_dir = mod_dir / "models"
        if not models_dir.exists():
            continue
        for py in sorted(models_dir.glob("*.py")):
            if py.name == "__init__.py":
                continue
            code = py.read_text(encoding="utf-8", errors="ignore")
            m_name = re.search(r"_name\s*=\s*['\"]([^'\"]+)['\"]", code)
            m_inh = re.search(r"_inherit\s*=\s*(?:\[([^\]]+)\]|['\"]([^'\"]+)['\"])", code)
            inherits = []
            if m_inh:
                if m_inh.group(1):
                    inherits = re.findall(r"['\"]([^'\"]+)['\"]", m_inh.group(1))
                elif m_inh.group(2):
                    inherits = [m_inh.group(2)]
            fields = []
            for fm in re.finditer(r"^\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*fields\.([A-Za-z0-9_]+)\(([^)\n]*)", code, re.MULTILINE):
                fname, ftype, args = fm.group(1), fm.group(2), fm.group(3)
                comodel = None
                if ftype in ("Many2one", "One2many", "Many2many"):
                    cm = re.search(r"['\"]([a-zA-Z0-9_.]+)['\"]", args)
                    if cm:
                        comodel = cm.group(1)
                entry = {"name": fname, "type": ftype}
                if comodel:
                    entry["comodel"] = comodel
                fields.append(entry)
            if m_name or inherits or fields:
                entidades.append({
                    "module": name,
                    "model_name": m_name.group(1) if m_name else None,
                    "inherits": inherits,
                    "fields_count": len(fields),
                    "fields": fields[:40],
                    "path": py.as_posix(),
                })
    return {"modules_count": len(modulos), "entities_count": len(entidades), "modulos": modulos, "entidades": entidades}


def parse_unitime_model():
    base_dir = UNITIME_MODEL / "base"
    if not base_dir.exists():
        return {"error": f"unitime model/base not found at {base_dir}"}
    target_names = {
        "Session", "Department", "SubjectArea", "CourseOffering", "InstructionalOffering",
        "SchedulingSubpart", "Class_", "Room", "DepartmentalInstructor", "TimePattern",
        "Preference", "RoomPref", "TimePref", "DistributionPref", "InstructorAttribute",
        "RoomFeature", "RoomGroup", "Building", "DatePattern", "Curriculum", "Student",
        "StudentClassEnrollment", "OfferingCoordinator", "ClassInstructor", "Assignment",
        "ItypeDesc", "AcademicArea", "PosMajor", "AcademicClassification"
    }
    entidades = []
    all_base = sorted(base_dir.glob("Base*.java"))
    for jf in all_base:
        cls = jf.stem[4:]  # strip "Base"
        if cls not in target_names and not cls.endswith("Pref"):
            continue
        code = jf.read_text(encoding="utf-8", errors="ignore")
        fields = []
        for fm in re.finditer(r"private\s+([A-Za-z0-9_<>,\s]+?)\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*;", code):
            ftype, fname = fm.group(1).strip(), fm.group(2).strip()
            if fname.startswith("PROP_") or fname == "serialVersionUID" or fname == "hashCode":
                continue
            fields.append({"name": fname, "type": ftype})
        entidades.append({
            "entity": cls,
            "path": jf.as_posix(),
            "fields_count": len(fields),
            "fields": fields[:45],
        })
    return {
        "total_base_classes": len(all_base),
        "all_base_class_names": [f.stem[4:] for f in all_base],
        "entidades_clave": entidades,
    }


def parse_cpsolver():
    if not CPSOLVER.exists():
        return {"error": f"cpsolver coursett not found at {CPSOLVER}"}
    constraints = []
    cdir = CPSOLVER / "constraint"
    if cdir.exists():
        for jf in sorted(cdir.glob("*.java")):
            code = jf.read_text(encoding="utf-8", errors="ignore")
            is_global = "GlobalConstraint" in code
            is_hard = "isHard" in code or "Hard" in jf.stem or not is_global
            extends = re.search(r"public\s+(?:abstract\s+)?class\s+\w+\s+extends\s+([A-Za-z0-9_<>]+)", code)
            doc = re.search(r"/\*\*(.*?)\*/", code, re.DOTALL)
            summary = ""
            if doc:
                summary = re.sub(r"\s*\*\s*", " ", doc.group(1))
                summary = re.sub(r"<[^>]+>", "", summary).strip()[:280]
            constraints.append({
                "class": jf.stem,
                "extends": extends.group(1) if extends else None,
                "summary": summary,
                "path": jf.as_posix(),
            })

    criteria = []
    crdir = CPSOLVER / "criteria"
    if crdir.exists():
        for jf in sorted(crdir.rglob("*.java")):
            code = jf.read_text(encoding="utf-8", errors="ignore")
            doc = re.search(r"/\*\*(.*?)\*/", code, re.DOTALL)
            summary = ""
            if doc:
                summary = re.sub(r"\s*\*\s*", " ", doc.group(1))
                summary = re.sub(r"<[^>]+>", "", summary).strip()[:260]
            criteria.append({
                "class": jf.stem,
                "subpkg": jf.parent.name,
                "summary": summary,
                "path": jf.as_posix(),
            })

    group_constraints = []
    gc_file = cdir / "GroupConstraint.java"
    if gc_file.exists():
        code = gc_file.read_text(encoding="utf-8", errors="ignore")
        # Extract enum ConstraintType entries if present
        types = re.findall(r"\b([A-Z][A-Z0-9_]{3,})\s*\(", code)
        seen = []
        for t in types:
            if t not in seen and t not in ("String", "ConstraintType", "GroupConstraint"):
                seen.append(t)
        group_constraints = seen[:60]

    return {
        "constraints_count": len(constraints),
        "constraints": constraints,
        "group_constraint_types_sample": group_constraints,
        "criteria_count": len(criteria),
        "criteria": criteria,
    }


def parse_rea():
    if not REA_DIR.exists():
        return {"error": "rea not cloned"}
    top = [p.name for p in sorted(REA_DIR.iterdir()) if p.name != ".git"]
    readme_text = ""
    for r in ("README.md", "readme.md"):
        p = REA_DIR / r
        if p.exists():
            readme_text = p.read_text(encoding="utf-8", errors="ignore")[:3000]
            break
    return {
        "top_level_files": top,
        "readme_excerpt": readme_text,
        "path": REA_DIR.as_posix(),
    }


def main():
    result = {
        "openeducat": parse_openeducat(),
        "unitime": parse_unitime_model(),
        "cpsolver": parse_cpsolver(),
        "rea": parse_rea(),
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    summary = {
        "openeducat_modules": result["openeducat"].get("modules_count"),
        "openeducat_entities": result["openeducat"].get("entities_count"),
        "unitime_total_base": result["unitime"].get("total_base_classes"),
        "unitime_clave": len(result["unitime"].get("entidades_clave", [])),
        "cpsolver_constraints": result["cpsolver"].get("constraints_count"),
        "cpsolver_criteria": result["cpsolver"].get("criteria_count"),
        "rea_top": result["rea"].get("top_level_files"),
    }
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
