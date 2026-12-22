# Memory Handoff #4.3 — ERP Tecnológica del Oriente

## Estado actual
- **Fase en curso:** `FASE_4_EXECUTE` completada al 100 % (`commit 69f59c5` en Act 4.2 + Frontend `web/` en Act 4.3).
- **CI local verificado (`scripts/run_local_ci.ps1`, `LOCAL_CI_EXIT=0`):**
  - Higiene de repositorio: cero archivos sensibles o secretos en Git.
  - Contratos: OpenAPI 1.1.0 (29 rutas) y MCP 1.1.0 (6 herramientas) válidos.
  - Backend/BD/Solver/MCP: **15/15 `pytest` en 7,05 s**.
  - Frontend `web/`: **`tsc --noEmit && vite build` en 3,40 s**.
- **Siguiente fase exacta:** `FASE_5_KNOWLEDGE` (`Act 5.1` pruebas E2E Playwright contra `localhost:5173` + `localhost:8000` + Docker Postgres; `Act 5.2` auditoría final de seguridad/anti-alucinación, `docs/FINAL_AUDIT.md` y entrega de tabla de credenciales iniciales por proceso).
- **Avance estimado:** 93 %.

## Entregables construidos en Act 4.3 (`web/`)
- **Diseño fiel a Google Stitch (`.stitch/DESIGN.md`):** paleta `#f39200` / `#0f172a` / `#f8fafc` / `#047857`, tipografías `Hanken Grotesk` + `Inter`, modo claro ejecutivo y contraste WCAG AA.
- **Vistas implementadas en `web/src/pages/`:**
  1. `LoginPage.tsx` y `ChangePasswordPage.tsx` (cambio obligatorio de clave temporal + consentimiento Habeas Data Ley 1581/2012).
  2. `DashboardPage.tsx`: conectado en tiempo real vía `EventSource` a `/api/v1/dashboard/stream`, refresca indicadores y programas automáticamente sin recargar, muestra los 9 procesos, 20 programas reales desde BD, meta 5.000 (2027) → 300.000 (2030) y alertas `DISC-01`..`DISC-04`.
  3. `PortalCargaPage.tsx`: cálculo de SHA-256 en navegador, subida local verificada, radicación de evidencia y medición cuantitativa con disparo inmediato de semáforo.
  4. `OfertaOrToolsPage.tsx`: ejecutor OR-Tools CP-SAT sin choques + límites institucionales TC/MT.
  5. `SiacSgiPdiPage.tsx`: pestañas para Acuerdo 01/2025 + Decreto 1330, SG-SST Res. 0312 / SGI ISO, planes `F-SIAC-03` y cascada PDI 2025–2030.
  6. `MatriculasPage.tsx`: importación masiva CSV Presencial/Virtual con seudonimización SHA-256 (Ley 1581).
  7. `AuditoriaHabeasPage.tsx`: visor `audit_logs` encadenado SHA-256 + radicación de solicitudes ARCO.

## Reglas para Fase 5
1. **Revisar primero:** `.project_memory/STATE_CHECKPOINT.json`, `.project_memory/MEMORY_HANDOFF.md` y `.project_memory/EPISODIC_MEMORY.json`.
2. **IDIOMA:** español de Colombia natural, aplicando la skill `humanizer`.
3. **CONFIRMACIÓN DE MODELO:** esperar confirmación del usuario antes de arrancar Fase 5.
