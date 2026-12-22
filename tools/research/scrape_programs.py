import json
import re
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

BASE = "https://tecnologicadeloriente.edu.co/"
OUT = Path(".project_memory/research/programs_catalog.json")
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
}


def fetch(url: str):
    r = requests.get(url, headers=HEADERS, timeout=20)
    r.raise_for_status()
    return r.text


def extract_field(pattern, text):
    m = re.search(pattern, text, re.IGNORECASE)
    return m.group(1).strip() if m else None


def main():
    home_html = fetch(BASE)
    soup = BeautifulSoup(home_html, "html.parser")
    links = {}
    for a in soup.find_all("a", href=True):
        href = urljoin(BASE, a["href"].strip())
        if urlparse(href).netloc and "tecnologicadeloriente.edu.co" not in urlparse(href).netloc:
            continue
        text = " ".join(a.get_text(" ", strip=True).split())
        low = (href + " " + text).lower()
        if any(k in low for k in ("tecnologia", "tecnología", "especializacion", "especialización", "pregrado", "posgrado", "programa", "maestria", "maestría", "administracion", "contaduria", "ingenieria", "derecho", "pedagogia", "licenciatura", "gestion", "gestión")):
            if href not in links or (len(text) > len(links[href])):
                links[href] = text

    # Also check sitemap.xml for completeness
    sitemap_urls = []
    for sm in ("sitemap_index.xml", "sitemap.xml", "wp-sitemap.xml"):
        try:
            sm_xml = fetch(urljoin(BASE, sm))
            found = re.findall(r"<loc>(https?://[^<]+)</loc>", sm_xml)
            if found:
                sitemap_urls.extend(found)
                for sub in found[:10]:
                    if "sitemap" in sub and sub.endswith(".xml"):
                        try:
                            sub_xml = fetch(sub)
                            sitemap_urls.extend(re.findall(r"<loc>(https?://[^<]+)</loc>", sub_xml))
                        except Exception:
                            pass
                break
        except Exception:
            continue

    prog_candidates = set(links.keys())
    for u in sitemap_urls:
        ul = u.lower()
        if any(k in ul for k in ("/programa", "/tecnologia", "/especializacion", "/pregrado", "/posgrado", "/carrera", "/licenciatura", "/maestria", "/ingenieria", "/administracion", "/contaduria", "/gestion", "/pedagogia", "/derecho", "/seguridad", "/sst", "/atencion", "/primera-infancia", "/mercadeo", "/sistemas", "/software")):
            if not any(x in ul for x in ("/wp-content/", "/category/", "/tag/", "/author/", ".jpg", ".png", ".pdf")):
                prog_candidates.add(u)

    programs = []
    for url in sorted(prog_candidates)[:60]:
        if url.rstrip("/") == BASE.rstrip("/"):
            continue
        try:
            html = fetch(url)
        except Exception as exc:
            programs.append({"url_fuente": url, "error": str(exc)})
            continue
        ps = BeautifulSoup(html, "html.parser")
        title = ps.title.get_text(" ", strip=True) if ps.title else ""
        h1 = ps.find("h1")
        h1_text = " ".join(h1.get_text(" ", strip=True).split()) if h1 else ""
        # Remove scripts/styles for text scan
        for tag in ps(["script", "style", "noscript"]):
            tag.decompose()
        body_text = " ".join(ps.get_text(" ", strip=True).split())
        snies = extract_field(r"SNIES[:\s#-]*([0-9]{4,7})", body_text)
        res_rc = extract_field(r"Resoluci[óo]n(?:\s+MEN|\s+No\.?)?[:\s#-]*([0-9]{3,6}\s*(?:de|del)?\s*[0-9/.\-\s]{0,18})", body_text)
        creditos = extract_field(r"([0-9]{2,3})\s*cr[ée]ditos", body_text)
        duracion = extract_field(r"([0-9]{1,2}\s*(?:semestres|periodos|cuatrimestres|trimestres|a[ñn]os))", body_text)
        modalidad = None
        bl = body_text.lower()
        mods = []
        if "virtual" in bl:
            mods.append("Virtual")
        if "presencial" in bl:
            mods.append("Presencial")
        if "distancia" in bl:
            mods.append("A distancia")
        if mods:
            modalidad = " / ".join(mods)

        nivel = None
        tl = (title + " " + h1_text + " " + url).lower()
        if "especializaci" in tl:
            nivel = "Especialización"
        elif "maestr" in tl:
            nivel = "Maestría"
        elif "licenciatura" in tl:
            nivel = "Profesional / Licenciatura"
        elif "tecnolog" in tl and "corporación" not in h1_text.lower():
            nivel = "Tecnología"
        elif "técnico" in tl or "tecnico" in tl:
            nivel = "Técnico Profesional"
        elif "profesional" in tl or "ingenier" in tl or "administraci" in tl or "contadur" in tl or "derecho" in tl:
            nivel = "Profesional Universitario"

        # Heuristic: keep pages that actually describe a program
        is_program = bool(snies or (creditos and duracion) or any(x in url.lower() for x in ("programa", "tecnologia-en", "especializacion-en", "licenciatura-en", "ingenieria", "administracion", "contaduria")))
        if not is_program:
            continue

        # Check for curriculum/plan de estudios mentions
        sem_mentions = re.findall(r"(?:Semestre|Periodo|Nivel)\s*[0-9IVX]+", body_text, re.IGNORECASE)
        programs.append({
            "nombre": h1_text or title,
            "nivel": nivel,
            "modalidad": modalidad,
            "snies": snies,
            "resolucion_rc": res_rc,
            "creditos": int(creditos) if creditos and creditos.isdigit() else creditos,
            "duracion": duracion,
            "sede": extract_field(r"(Bucaramanga|Bogot[áa]|Medell[íi]n|C[úu]cuta|Barrancabermeja)", body_text),
            "plan_estudios_status": "detectado_en_pagina" if len(sem_mentions) >= 2 else "no_publicado_en_html",
            "semestres_detectados": len(set(m.lower() for m in sem_mentions)),
            "url_fuente": url,
        })

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "base_url": BASE,
        "home_links_found": len(links),
        "sitemap_urls_found": len(sitemap_urls),
        "candidates_checked": min(len(prog_candidates), 60),
        "programs_extracted": len(programs),
        "programs": programs,
        "sample_home_links": [{"url": u, "text": t} for u, t in list(links.items())[:50]],
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"home_links": len(links), "sitemap_urls": len(sitemap_urls), "programs_extracted": len(programs)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
