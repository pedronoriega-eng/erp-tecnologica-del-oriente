# Memory Handoff #1 — ERP Tecnológica del Oriente

## Estado actual
- **Fase completada:** FASE_1_MONITOR (Act 1.1, 1.2, 1.3, 1.4 + verificación normativa + StitchMCP).
- **Siguiente actividad exacta:** 2.1 (selección y adaptación de skills reales a `.agents/skills/`).
- **Avance estimado:** 25 %.

## Decisiones aprobadas (no reabrir salvo cambio explícito)
- **BD y hosting:** Supabase Free en la nube (PostgreSQL + RLS + Realtime + Storage + Auth).
- **Motor de horarios:** solver propio en Python con OR-Tools (Apache-2.0) replicando restricciones de `UniTime/cpsolver`. UniTime original no se despliega.
- **Roles (9):** Administrador, Rectoría, Vicerrectoría Académica, Planeación/Plan de Desarrollo, Calidad/SIAC-SGI, Coordinaciones de Programa, Investigación, Extensión y Proyección Social, Bienestar Institucional.
- **Pendiente Fase 2:** definir si se crea un usuario por cada uno de los 16 programas académicos.
- **Google Stitch:** cuenta `https://stitch.google.com/u/1/`. **StitchMCP autenticado correctamente** (ya existen 3 proyectos de referencia TO: `projects/13972007791196135191`, `projects/4788757943277724845`, `projects/5903446910102868920` con paleta `#f39200` / `#0f172a` y fuentes Hanken Grotesk / Outfit / Inter). No se creó proyecto aún (eso es Fase 3).

## Hallazgos clave verificados (Fase 1)
1. **Skills reales (Act 1.1):**
   - `heilcheng/awesome-agent-skills` (MIT): 483 enlaces en README (0 `SKILL.md` locales).
   - `sickn33/agentic-awesome-skills` (MIT): 12.323 archivos `SKILL.md` (3.900 nombres únicos). Shortlist en `.project_memory/research/shortlist_skills.json`. Destacan `supabase-postgres-best-practices`, `api-security-best-practices`, `database-security`, `broken-authentication`, `marketplace-rbac-audit`, `fastapi-pro`, `mcp-builder`, `mcp-server-security`, `stitch-ui-design`, `stitch-loop`, `tailwind-design-system`, `react-patterns`, `e2e-testing`, `pytest-skill`, `github-actions`, `docker-expert`, `architecture`.
2. **Ingeniería inversa REA (Act 1.2 — `.project_memory/research/rea_findings.json`):**
   - `openeducat_erp`: 14 módulos (`core`, `admission`, `timetable`, `assignment`, `attendance`, `exam`, `fees`, `classroom`, `facility`, `library`, `activity`, `parent`, `erp`, `theme_web_openeducat`), 70 entidades.
   - `UniTime/unitime` (sparse `model/`): 221 clases base Java, 44 clave extraídas.
   - `UniTime/cpsolver`: **24 restricciones** (`RoomConstraint`, `InstructorConstraint`, `GroupConstraint`, `SpreadConstraint`, `DepartmentSpreadConstraint`, `JenrlConstraint`, `NoStudentOnlineConflicts`, etc.), **46 criterios de función objetivo**, tipos `GroupConstraint` (`SAME_TIME`, `SAME_DAYS`, `BTB_TIME`, `PRECEDENCE`, `MEET_WITH`, `CAN_SHARE_ROOM`, etc.). Base exacta para el solver OR-Tools.
   - `morluto/rea` (MIT, npm `rea-agents`): herramienta MCP/CLI para ingeniería inversa de binarios, apps desktop/móviles y sitios web (con Hopper/Ghidra/IDA/Kuna opcionales). No es un analizador estático de código fuente Odoo/Java; por eso se usó extracción AST/regex directa.
3. **Corpus institucional (Act 1.3 — `.project_memory/research/institutional_corpus.json`):**
   - 1.959 archivos indexados en `Acreditación_Alta Calidad` (1 `.env` excluido y nunca leído).
   - NIT `890.206.758-5`, código ICFES `5801`, Personería Jurídica Res. 2680 del 5 ago 1998.
   - Calendario: 16 semanas (2 momentos de 8 semanas), 3 ingresos por semestre (6/año: N1–N6).
   - Parámetros de carga docente (`prsentacion modelo.pdf`): TC 40h/sem (30 directas, 22 con función sustantiva, 480h/sem, tope 400 est/bloque y 800/sem); MT 20h/sem (14 directas, 12 con función sustantiva, 250h/sem, tope 225 est/bloque y 450/sem). Dedicación 40h: 16h docencia / 8h prep / 10h inv / 4h ext / 2h gestión (alternativa 28/10/2).
   - 11 procesos propuestos en `Propuesta Mapa de procesos Tecnologica.docx`, 14 centros de costos, 26 KPIs SGI con fórmula/meta/frecuencia, 15+ KPIs SIAC (`F-SIAC-01`), grupo de investigación `COLLEGIUM` + 3 semilleros (IDEPI, SAIF, GESTONOVA = 53 semilleristas), reglas SAT-V 2026.
   - `portal-autoevaluacion` existente: SPA HTML/CSS/JS con `LocalStorage` y contraseña fija (`ETO206`/`ETO2026`). **Solo** rescatar estructura del banco de 148 preguntas Likert una vez saneado.
4. **Programas web (Act 1.4 — `.project_memory/research/programs_catalog.json`):**
   - 16 programas distintos en `tecnologicadeloriente.edu.co/oferta-academica/` (16/16 con créditos y duración; 14/16 con SNIES; sin SNIES publicado aún: `Ingeniería Industrial - Virtual` y `Esp. en Innovación Educativa en Entornos Virtuales - Virtual`).
   - En construcción documental (no publicados aún en web): Trabajo Social Virtual (144 cr, 8 sem), Marketing Digital / Mercadeo y Publicidad Digital RU (144 cr, 8 sem), Esp. Pedagogía y Didácticas Específicas (Presencial).
5. **Verificación normativa (dic 2026):**
   - **ISO 9001:2026** publicada el **16 sep 2026** (transición desde 2015 hasta 30 sep 2029). Docs locales citan 2025 -> corregir en Fase 2.
   - **ISO 14001:2026** publicada el **15 abr 2026** (transición desde 2015 hasta 30 abr 2029). Docs locales citan 2025 -> corregir en Fase 2.
   - **ISO 45001:2018** sigue vigente (enmienda climática 2024). ISO 45001:2027 en etapa DIS (votación cerró sep 2026, publicación prevista H1 2027).
   - **Acuerdo 01 de 2025 (CESU):** 12 factores de programa (Factor 12 = Aseguramiento de la Alta Calidad / SIAC).
   - **Decreto 1330 de 2019:** 6 condiciones institucionales + 9 de programa.

## Inconsistencias y alertas de higiene para Fase 2
- `SIG-PE-MA-01_Manual_Integrado_SIG_SAAI.docx` contiene texto personal ajeno al SGI en sección 2. **Prohibido ingestar ese contenido.**
- `portal-autoevaluacion/assets/js/questions.js` y el Excel `Autoevaluación/` contienen residuos de plantilla externa ("profesor de química" / "Semana de la Química"). Sanear antes de cargar a BD.
- Cifras por conciliar: estudiantes 2026-1 (664) vs 2026-2 (1.106); docentes 45 vs 54; permanencia reportada 95% vs 91,59% exacto (664/725); Marketing Digital 43,8% vs 100% virtualizado.
- 4 archivos `.pptx` fallaron al extraer (`rId`) y `Manual_Institucional_SAT_2026.docx` tiene CRC corrupto.

## Prohibiciones activas
- **NO abrir, leer ni copiar** ningún archivo `.env`.
- **NO reutilizar** el login hardcodeado (`ETO206`/`ETO2026`) ni `LocalStorage` de `portal-autoevaluacion`.
- **NO inventar** datos, SNIES, mallas ni cifras.
- **NO copiar código** de `openeducat_erp` (LGPL-3) ni `UniTime` (clean-room).
- **NO versionar** `_research/` ni `Acreditación_Alta Calidad/`.
