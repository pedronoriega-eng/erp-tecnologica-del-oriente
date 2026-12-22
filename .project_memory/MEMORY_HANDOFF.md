# Memory Handoff #2 — ERP Tecnológica del Oriente

## Estado actual
- **Fase completada:** `FASE_2_ANALYZE` (Act 2.1, 2.2 y 2.3 terminadas).
- **Commit base previo:** `f7ecdcf` (Fase 1).
- **Siguiente actividad exacta:** `3.1` — Diseño UI/UX en **Google Stitch (`https://stitch.google.com/u/1/`)** vía StitchMCP + `3.2` — Contratos técnicos (`db/schema.sql` con RLS/triggers/audit trail SHA-256, `contracts/openapi.yaml`, `contracts/mcp.json`).
- **Avance estimado:** 45 %.

## Decisiones vigentes (ADR-001 a ADR-008)
- **BD y hosting:** Supabase Free en la nube (PostgreSQL + RLS + Realtime + Storage + Auth). Límites reales y ruta de escalamiento 2027 (5.000) → 2030 (300.000) documentados en `docs/ARCHITECTURE.md`.
- **Motor de horarios:** solver propio en Python con **Google OR-Tools CP-SAT (Apache-2.0)** replicando el modelo matemático de `UniTime/cpsolver` (no se despliega Java/UniTime).
- **Roles y cuentas:** 9 roles aprobados + **25 cuentas iniciales** (9 transversales/dirección incluyendo `coordinacion.general`, y **16 coordinaciones por programa académico vigente** aisladas por `user_program_scopes`). Ver `docs/RBAC_MATRIX.md`.
- **Google Stitch:** cuenta `https://stitch.google.com/u/1/`, **StitchMCP autenticado** (3 proyectos previos TO de referencia: paleta `#f39200` / `#0f172a`, fuentes Hanken Grotesk / Outfit / Inter).
- **Ediciones normativas verificadas (dic 2026):** **ISO 9001:2026** (pub. 16 sep 2026), **ISO 14001:2026** (pub. 15 abr 2026), **ISO 45001:2018** (enmienda climática 2024; 2027 en etapa DIS), **Decreto 1330/2019**, **Acuerdo 01/2025 CESU** (12 factores), **Decreto 1072/2015**, **Resolución 0312/2019**, **Ley 1581/2012**.

## Entregables creados en Fase 2
- **10 skills adaptadas en `.agents/skills/`:**
  - `to-supabase-rls`, `to-zero-trust-auth`, `to-fastapi-ortools`, `to-mcp-governance`, `to-stitch-ui`, `to-react-realtime-dashboard`, `to-qa-playwright-pytest`, `to-ci-security-devops`, `to-erp-architecture`, `to-siac-sgi-habeas-data`.
- **Documentación trazable en `docs/`:**
  - `docs/skills_adaptation.md` (mapa de fuentes reales y licencias MIT / Apache-2.0 / CC-BY-4.0).
  - `docs/ARCHITECTURE.md` (arquitectura por capas con diagramas Mermaid, controles Zero-Trust/Ley 1581 y ruta 2026→2030).
  - `docs/KPI_CATALOG.json` (**48 KPIs**: 26 SGI + 16 SIAC + 6 PDI 2027–2030, más 4 discrepancias `DISC-01`..`DISC-04`).
  - `docs/SIAC_SGI_MATRIX.md` (cruce de 11 procesos × 9 roles × 12 factores CESU × 15 condiciones Dec. 1330 × ISO/SST/Res. 0312).
  - `docs/ROADMAP_2027_2030_MAESTRIAS.md` (ruta a Corporación Universitaria, Maestrías y 5.000 → 300.000 estudiantes).
  - `docs/RBAC_MATRIX.md` (matriz de permisos RLS y 25 cuentas iniciales sin contraseñas en repo).

## Prohibiciones activas
- **IDIOMA OBLIGATORIO:** hablarle **SIEMPRE** al usuario en **español de Colombia natural** (cero mensajes intermedios o resúmenes en inglés).
- **NO abrir, leer ni copiar** ningún archivo `.env` (incluido el de `Acreditación_Alta Calidad/`).
- **NO reutilizar** el login fijo (`ETO206`/`ETO2026`) ni `LocalStorage` de `portal-autoevaluacion`.
- **NO ingestar** el texto personal ajeno al SGI de `SIG-PE-MA-01_Manual_Integrado_SIG_SAAI.docx`.
- **NO sembrar** encuestas con residuos de `"profesor de química"` sin sanearlas primero.
- **NO guardar** contraseñas en texto plano en Git ni copiar código de `openeducat_erp` (LGPL-3) / `UniTime` (clean-room).
- **NO versionar** `_research/` ni `Acreditación_Alta Calidad/`.
