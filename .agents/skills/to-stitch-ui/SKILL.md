---
name: to-stitch-ui
description: "Guía de diseño UI/UX e iteración en Google Stitch (https://stitch.google.com/u/1/) respetando la identidad visual de la Tecnológica del Oriente y el flujo baton para Login, Portal de Carga y Dashboard en tiempo real."
license: MIT
adapted_from:
  - stitch-ui-design (_research/skills/sickn33/skills/stitch-ui-design/SKILL.md)
  - stitch-loop (_research/skills/sickn33/skills/stitch-loop/SKILL.md)
upstream_license: "MIT (stitch-ui-design) + Apache-2.0 (stitch-loop)"
---

# TO — Diseño UI/UX en Google Stitch

## Identidad visual verificada (proyectos existentes en StitchMCP)
Basado en los proyectos reales encontrados en la cuenta del usuario (`projects/13972007791196135191`, `projects/4788757943277724845`, `projects/5903446910102868920`):
- **Modo:** Claro ejecutivo (`LIGHT`), limpio y de alta legibilidad.
- **Paleta base:**
  - Naranja institucional primario: `#f39200` (acentos, CTAs principales y estados de foco; usar `#8a5100` o `#b45309` para texto pequeño sobre blanco por contraste WCAG AA >= 4,5:1).
  - Azul pizarra oscuro de contraste: `#0f172a` (sidebar/encabezados ejecutivos, textos principales).
  - Superficies neutras: `#f8fafc` / `#f7f9fb` fondo, `#ffffff` tarjetas, `#e2e8f0` bordes sutiles.
  - Semáforo KPI accesible: Verde `#047857`, Amarillo/Ámbar `#b45309`, Rojo `#b91c1c`.
- **Tipografía:** `Hanken Grotesk` o `Outfit` para titulares/KPIs numéricos; `Inter` para cuerpo, tablas y etiquetas.

## Flujo de iteración (Baton en Fase 3)
- Mantener `.stitch/DESIGN.md`, `.stitch/SITE.md` y `.project_memory/STITCH_SPECS.json`.
- Pantallas obligatorias: (1) Login institucional, (2) Dashboard Ejecutivo en Tiempo Real (vista por proceso, por programa presencial/virtual y meta 2027–2030 + Maestrías), (3) Portal de Carga de Cumplimiento por Responsable, (4) Oferta Académica y Carga Docente (OR-Tools), (5) Matriz SIAC-SGI y Plan de Mejoramiento (F-SIAC-03).
- Usar siempre datos reales verificados o claramente etiquetados como `simulación_sintética` en prototipos. Prohibido subir capturas con PII o credenciales a Stitch.
