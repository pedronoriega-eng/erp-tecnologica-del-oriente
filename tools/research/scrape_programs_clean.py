import json
import re
from pathlib import Path

import requests
from bs4 import BeautifulSoup

IN_PREV = Path(".project_memory/research/programs_catalog.json")
OUT = Path(".project_memory/research/programs_catalog.json")
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
}


def extract_field(pattern, text):
    m = re.search(pattern, text, re.IGNORECASE)
    return m.group(1).strip() if m else None


def classify_nivel(title: str, url: str) -> str:
    tl = (title + " " + url).lower()
    if "especializaci" in tl:
        return "Especialización"
    if "maestr" in tl:
        return "Maestría"
    if "licenciatura" in tl:
        return "Profesional Universitario (Licenciatura)"
    if "técnico profesional" in tl or "tecnico profesional" in tl or "tecnica-profesional" in tl:
        return "Técnico Profesional"
    if "tecnología en" in tl or "tecnologia-en" in tl:
        return "Tecnología"
    return "Profesional Universitario"


def classify_modalidad(title: str, url: str, content_text: str) -> str:
    # Check title and slug first (most reliable on TO site)
    tu = (title + " " + url).lower()
    if "virtual" in tu:
        return "Virtual"
    if "presencial" in tu:
        return "Presencial"
    # Otherwise inspect hero/content near modality labels
    m = re.search(r"Modalidad[:\s|]+(Virtual|Presencial|A distancia|H[íi]brida|Dual)", content_text, re.IGNORECASE)
    if m:
        return m.group(1).capitalize()
    return "Presencial (inferido por ausencia de etiqueta Virtual en URL; verificar)"


def main():
    prev = json.load(open(IN_PREV, encoding="utf-8"))
    urls = sorted({
        p["url_fuente"] for p in prev["programs"]
        if "/oferta-academica/" in p["url_fuente"]
        and "?" not in p["url_fuente"]
        and p["url_fuente"].rstrip("/") != "https://tecnologicadeloriente.edu.co/oferta-academica"
    })
    programs = []
    for url in urls:
        r = requests.get(url, headers=HEADERS, timeout=20)
        r.raise_for_status()
        soup = BeautifulSoup(r.text, "html.parser")
        h1 = soup.find("h1")
        h1_text = " ".join(h1.get_text(" ", strip=True).split()) if h1 else ""
        # Strip header/nav/footer/scripts for body content extraction
        for tag in soup(["script", "style", "noscript", "header", "footer", "nav"]):
            tag.decompose()
        main_el = soup.find("main") or soup.find(id=re.compile("content|main", re.I)) or soup.body
        body = " ".join(main_el.get_text(" | ", strip=True).split()) if main_el else ""

        snies = extract_field(r"(?:C[óo]digo\s+)?SNIES[:\s#|*\-–]*([0-9]{4,7})", body)
        rc = extract_field(r"Resoluci[óo]n(?:\s+(?:de\s+)?(?:Registro\s+Calificado|MEN|No\.?|N[°º]))?[:\s#|*\-]*([0-9]{3,6}\s*(?:de|del)\s*(?:\d{1,2}\s+de\s+\w+\s+de\s+)?\d{4})", body)
        creditos = extract_field(r"(?:Cr[ée]ditos(?:\s+acad[ée]micos)?[:\s#|*\-]*([0-9]{2,3})|([0-9]{2,3})\s*cr[ée]ditos)", body)
        # Re-extract cleanly with single capture group
        cm = re.search(r"Cr[ée]ditos(?:\s+acad[ée]micos)?[:\s#|*\-]*([0-9]{2,3})", body, re.IGNORECASE) or re.search(r"([0-9]{2,3})\s*cr[ée]ditos", body, re.IGNORECASE)
        creditos_val = int(cm.group(1)) if cm else None
        duracion = extract_field(r"([0-9]{1,2}\s*(?:semestres|cuatrimestres|trimestres|periodos|a[ñn]os))", body)
        # Check for PDF plan de estudios / malla curricular link
        pdf_links = []
        for a in main_el.find_all("a", href=True) if main_el else []:
            href = a["href"]
            atxt = " ".join(a.get_text(" ", strip=True).split())
            if ".pdf" in href.lower() and any(k in (href + " " + atxt).lower() for k in ("malla", "plan", "pensum", "estudio", "brochure", "curriculum", "asignatura")):
                pdf_links.append({"texto": atxt[:80], "url": href})
        # Extract subject/course mentions inside accordion/list items near semestre headings
        sems = re.findall(r"(?:Semestre|Cuatrimestre|Periodo|Nivel)\s*[0-9IVX]+", body, re.IGNORECASE)
        # Clean title
        nombre = h1_text or url.rstrip("/").split("/")[-1].replace("-", " ").title()
        # Extract "nivel" if explicitly written
        nm = re.search(r"Nivel(?:\s+de\s+formaci[óo]n)?[:\s|]+(Técnico Profesional|Tecnológico|Tecnología|Profesional Universitario|Universitario|Especialización|Maestría|Pregrado|Posgrado)", body, re.IGNORECASE)
        nivel = classify_nivel(nombre, url)
        if nm and nm.group(1).lower() not in ("pregrado", "posgrado"):
            nivel_explicit = nm.group(1)
        else:
            nivel_explicit = None

        programs.append({
            "nombre": nombre,
            "nivel": nivel,
            "nivel_en_pagina": nivel_explicit,
            "modalidad": classify_modalidad(nombre, url, body),
            "snies": snies,
            "resolucion_rc": rc,
            "creditos": creditos_val,
            "duracion": duracion,
            "sede": extract_field(r"Lugar\s+de\s+desarrollo[:\s|]+([A-Za-zÁÉÍÓÚáéíóúÑñ\s\-]{3,40})", body) or extract_field(r"\b(Bucaramanga|Bogot[áa]|Medell[íi]n|C[úu]cuta)\b", body),
            "plan_estudios_status": "pdf_vinculado" if pdf_links else ("parcial_en_html" if len(set(s.lower() for s in sems)) >= 2 else "no_publicado_en_html"),
            "semestres_detectados_html": len(set(s.lower() for s in sems)),
            "pdfs_malla": pdf_links[:5],
            "url_fuente": url,
        })

    # Extract summary snippet of each unique program from /oferta-academica/ too? Not needed if detail pages have SNIES.
    data = {
        "base_url": "https://tecnologicadeloriente.edu.co/oferta-academica/",
        "extracted_at": "2026-12-21",
        "programs_extracted": len(programs),
        "programs": programs,
        "nota_asignaturas": "Las asignaturas detalladas por semestre se cruzan con Diseño curricular / Documentos maestros cuando no están en HTML o están en PDF.",
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({
        "count": len(programs),
        "with_snies": sum(1 for p in programs if p["snies"]),
        "with_credits": sum(1 for p in programs if p["creditos"]),
        "summary": [(p["nombre"], p["nivel"], p["modalidad"], p["snies"], p["creditos"], p["duracion"]) for p in programs],
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
