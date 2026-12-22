# Memory Handoff #3 — ERP Tecnológica del Oriente

## Estado actual
- **Fase completada:** `FASE_3_PLAN` (Act 3.1 Google Stitch + Act 3.2 contratos SQL/OpenAPI/MCP).
- **Commits previos:** `f7ecdcf` (Fase 1), `cd8b29b` (Fase 2).
- **Siguiente actividad exacta:** `4.1` — Construcción modular (seeds/migraciones PostgreSQL con 9 roles, 16 programas vigentes + 3 en trámite, 48 KPIs, 25 cuentas con hashes Argon2id y cambio de clave en primer ingreso).
- **Avance estimado:** 60 %.

## Artefactos cerrados en Fase 3
1. **Google Stitch (`https://stitch.google.com/u/1/`):**
   - Proyecto: `projects/4300676001313299052` (*ERP Integral Tecnológica del Oriente*)
   - Design System: `assets/6942850409043938191` (`#f39200` / `#0f172a`, Hanken Grotesk + Inter, `LIGHT`, `ROUND_EIGHT`)
   - **5 pantallas DESKTOP generadas:**
     1. `login` → `d440270ef93749428af1a4f541be7032`
     2. `dashboard-realtime` → `73adc595e19f40c2bbb0c2f601f4ff12`
     3. `portal-carga` → `70cc50dcba5d4ce2b7db995d63d6caaf`
     4. `oferta-ortools` → `beb78fde947f46e89e1e37dd1a282f1a`
     5. `siac-sgi` → `b6cc9a4fce2b4f798f539998bd3f85a1`
   - Especificaciones exportadas: `.stitch/DESIGN.md`, `.stitch/SITE.md`, `.project_memory/STITCH_SPECS.json`.
   - **Advertencia:** en el prototipo visual de Stitch algunos créditos de la tabla de ejemplo difieren de `programs_catalog.json`. En Fase 4 el frontend lee **solo** datos reales desde BD/API.
2. **Contratos congelados y validados:**
   - `db/schema.sql` (**v1.0.0**, 1.014 líneas, 34 tablas, 38 políticas RLS forzadas, 4 triggers incluyendo cadena SHA-256 inmutable en `audit_logs` y recálculo inmediato en `kpi_snapshots` -> `supabase_realtime`, SHA-256 `4c9136d57bb4864647b264bfb95f75fef4897fc7bbc42e75a04850f77f2f5414`).
   - `contracts/openapi.yaml` (OpenAPI 3.1.0, 23 paths, 9 schemas, validado con PyYAML).
   - `contracts/mcp.json` (`erp-to-mcp` v1.0.0, 5 herramientas solo lectura/simulación sin PII, validado JSON).

## Prohibiciones activas
- **IDIOMA OBLIGATORIO:** hablarle **SIEMPRE** al usuario en **español de Colombia natural**.
- **NO abrir, leer ni copiar** ningún archivo `.env`.
- **NO guardar** contraseñas en texto plano en Git (las 25 iniciales se generan en Fase 4 solo como hashes Argon2id en BD + entrega fuera de Git en `credentials_initial_local.md`).
- **NO reutilizar** `LocalStorage` ni `ETO206`/`ETO2026` de `portal-autoevaluacion`.
- **NO ingestar** el texto personal ajeno al SGI de `SIG-PE-MA-01`.
- **NO sembrar** encuestas con residuos de `"profesor de química"` sin sanearlas antes.
- **NO versionar** `_research/` ni `Acreditación_Alta Calidad/`.
