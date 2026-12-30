# Decisions Log (ADR)

Solo se agregan nuevas entradas; no editar decisiones cerradas.

## ADR-001: Base de datos y hosting en Supabase Free
- **Fecha:** 2026-12-21 (Gate 0)
- **Decisión:** Usar Supabase Free en la nube (PostgreSQL + RLS + Realtime + Storage + Auth).
- **Motivo:** Aprobado por el usuario para arranque a costo cero con Realtime y Storage integrados. La ruta de escalamiento para 300.000 estudiantes se documentará en Fase 2.

## ADR-002: Motor de horarios propio con OR-Tools
- **Fecha:** 2026-12-21 (Gate 0)
- **Decisión:** Desarrollar un solver propio en Python usando Google OR-Tools (Apache-2.0) que replique el modelo de restricciones de UniTime/cpsolver. UniTime original no se despliega.
- **Motivo:** Evitar costos y complejidad operativa de Java/Tomcat en hosting gratuito.

## ADR-003: Matriz inicial de 9 roles
- **Fecha:** 2026-12-21 (Gate 0)
- **Decisión:** Incluir los 7 procesos propuestos (Rectoría, Planeación/Plan de Desarrollo, Calidad/SIAC-SGI, Coordinaciones de Programa, Investigación, Extensión y Proyección Social, Bienestar Institucional) más Administrador y Vicerrectoría Académica.
- **Abierto:** Decidir en Fase 2 si se crea un usuario por cada programa académico.

## ADR-004: Cuenta Google Stitch y enfoque clean-room
- **Fecha:** 2026-12-21 (Gate 0)
- **Decisión:** Referenciar la cuenta abierta del usuario en `https://stitch.google.com/u/1/` para diseño UI/UX en Fase 3. De `openeducat_erp` (LGPL-3), `UniTime` y `morluto/rea` solo se extraen modelos de datos y lógica de restricciones (clean-room).

## ADR-005: Ediciones normativas ISO y reglas de higiene (Fase 1)
- **Fecha:** 2026-12-21 (Cierre Fase 1)
- **Decisión:** El módulo SGI referenciará **ISO 9001:2026**, **ISO 14001:2026** e **ISO 45001:2018** (con nota de transición ISO 45001:2027 en DIS), corrigiendo las citas a "2025" presentes en los documentos locales. Se excluye contenido personal hallado en `SIG-PE-MA-01` y se exige saneamiento de referencias a "química" en el banco de preguntas antes de sembrar en BD.

## ADR-006: Arquitectura desacoplada 100% gratuita para arranque y ruta 2030
- **Fecha:** 2026-12-21 (Fase 2 · Act 2.2)
- **Decisión:** Frontend React 19 + TS + Vite + Tailwind (Cloudflare Pages/Vercel Free), Backend FastAPI + Pydantic v2 + OR-Tools CP-SAT (Render/Koyeb Free o Docker), MCP FastMCP (solo lectura/simulación sin PII), BD/Realtime/Storage en **Supabase Free** con RLS forzado, triggers PL/pgSQL hacia `kpi_snapshots` y `audit_logs` SHA-256 append-only. Se documenta la ruta de escalamiento obligatoria antes de superar 5.000 estudiantes (2027) y hacia 300.000 (2030).

## ADR-007: Modelo RBAC de 9 roles y 25 cuentas iniciales (incl. 16 por programa)
- **Fecha:** 2026-12-21 (Fase 2 · Act 2.3)
- **Decisión:** Se crean 9 cuentas de procesos transversales/dirección (incluyendo `coordinacion.general`) más **16 cuentas individuales de coordinación por cada programa académico vigente** aisladas mediante `user_program_scopes` en PostgreSQL RLS. Contraseñas generadas aleatoriamente en Fase 4 (solo hashes Argon2id en BD, `must_change_password = true`, cero texto plano en Git).

## ADR-008: Catálogo unificado de 48 KPIs con marcas de conciliación
- **Fecha:** 2026-12-21 (Fase 2 · Act 2.3)
- **Decisión:** `docs/KPI_CATALOG.json` consolida 26 KPIs SGI, 16 KPIs SIAC y 6 KPIs estratégicos PDI 2027–2030 (48 KPIs en total), marcando explícitamente los 4 conflictos documentales (`DISC-01` a `DISC-04`) para no inventar líneas base ni ocultar discrepancias.

## ADR-009: Identidad visual en Google Stitch (`projects/4300676001313299052`)
- **Fecha:** 2026-12-21 (Fase 3 · Act 3.1)
- **Decisión:** Se creó el proyecto Stitch `ERP Integral Tecnológica del Oriente` (`assets/6942850409043938191`) con 5 pantallas DESKTOP (Login, Dashboard en Tiempo Real, Portal de Carga, Oferta/OR-Tools y Matriz SIAC-SGI) bajo modo claro ejecutivo (`#f39200` / `#0f172a`, Hanken Grotesk + Inter, contraste WCAG AA). En Fase 4 todos los datos mostrados saldrán de BD/catálogos verificados.

## ADR-010: Contratos congelados SQL, OpenAPI 3.1 y MCP
- **Fecha:** 2026-12-21 (Fase 3 · Act 3.2)
- **Decisión:** Se congela `db/schema.sql` v1.0.0 (34 tablas, 38 políticas RLS forzadas, 4 triggers incluyendo `audit_logs` inmutable SHA-256 y `kpi_snapshots` -> Supabase Realtime; SHA-256 `4c9136d57bb4864647b264bfb95f75fef4897fc7bbc42e75a04850f77f2f5414`), `contracts/openapi.yaml` (23 rutas) y `contracts/mcp.json` (5 herramientas solo lectura/simulación sin PII).

## ADR-011: Extensión v1.1.0 — Matrículas masivas, Cascada PDI 2025–2030, pgvector y Memoria Episódica
- **Fecha:** 2026-12-21 (Ajuste Act 4.1)
- **Decisión:** Se incorporan las ampliaciones de la orden multiagente del usuario: (1) carga masiva de matrículas Presencial/Virtual con `student_ref_hash` (Ley 1581, RLS por programa), (2) despliegue en cascada PDI 2025–2030 (`pdi_pillars` → `pdi_objectives` → `pdi_cascade_goals` → `pdi_activities`), (3) soporte vectorial condicional `pgvector` (`normative_embeddings`, fallback `jsonb` en Docker alpine), y (4) `.project_memory/EPISODIC_MEMORY.json` con umbral `>= 0.90`, máx. 3 reintentos, panel MoA y enrutamiento 100 % Gemini (`LOW`/`MID`/`HIGH`). Contratos actualizados a v1.1.0 (`openapi.yaml` 29 rutas, `mcp.json` 6 herramientas, `db/schema.sql` SHA-256 `e19e258bb52182d4ad803922120337c6dfdeeff0dbfa351e0e2c0f412c933a7d`).

## ADR-012: Operación Local-First (CI, Storage, SSE Tiempo Real) y espacio de nombres `mcp_server/`
- **Fecha:** 2026-12-22 (Fase 4 · Act 4.2)
- **Decisión:** Todo el ciclo de construcción, ejecución y pruebas corre 100 % en local sin depender de GitHub Actions: PostgreSQL 15 en Docker (`localhost:54322`), almacenamiento local SHA-256 en `_local_storage/` (ignorado por Git, intercambiable por Supabase Storage al publicar), canal SSE nativo `GET /api/v1/dashboard/stream` respaldado por `kpi_snapshots` para actualización inmediata del Dashboard en local, y scripts automatizados `scripts/start_local.ps1` y `scripts/run_local_ci.ps1`. Además, el paquete del servidor FastMCP se ubica en `mcp_server/erp_to_mcp/server.py` para evitar colisión de importaciones con el SDK oficial `mcp`.

## ADR-013: Branding Oficial, Documentación SIPOC/Organigrama Anonimizada, Proyección Inteligente OR-Tools y Cascada en Portal de Carga
- **Fecha:** 2026-12-22 (Cierre Post-Fase 5)
- **Decisión:** Se integran los logos oficiales desde `tecnologicadeloriente.edu.co`, se publica el repositorio privado en GitHub (`pedronoriega-eng/erp-tecnologica-del-oriente`, rama `main`), se incorpora la documentación oficial SIPOC/POE/Matriz PDI-SGI-KPI y el Manual de Cargos del Organigrama (18 cargos, Contrato 2026 y Fichas de Cargo 100 % anonimizadas conforme a Ley 1581/2012, más el Índice de Desempeño del Coordinador `IDC`), se añade `POST /api/v1/timetable/project` para proyectar automáticamente oferta académica (aforo presencial, afinidad docente sector real/academia y balance financiero) y se convierte `/carga` a cascada `Proceso -> Cargo -> Evidencia -> KPI`.







---

## 2026-12-30 — Revisión Vicerrectoría Académica (Rondas 1 y 2 / Opción 2) y Reglas Estructurales 2027-1
- **Contexto:** Revisión exhaustiva con Vicerrectoría sobre `Oferta_Interactiva_TO_2027-1_Completa.xlsx` (68 amarillos + 5 comentarios) y `Oferta_Interactiva_TO_2027-1_Completa_Ajustada opcion 2.xlsx` (17 amarillos + 5 comentarios + matriz ajustada de abogados `5_Matriz_Compatibilidad (2)`).
- **Decisiones tomadas:**
  1. **Reglas estructurales nuevas:** Prácticas LEI a 1 encuentro semanal de 180 min; 19 Proyectos/Proyecto de Grado a 16 semanas (`M1+M2`) sin doblar horas, preparación ni calificación; fusión de grupos de Inglés por nivel y de Matemáticas Básicas/Fundamentos.
  2. **Directrices docentes aplicadas (nombres reales protegidos solo en `.local_review_constraints.json` local, 0 PII en Git):** exclusión de posgrado SST en perfil Ing. Industrial/MBA (100% `ADMIN-PRES` Presencial); paso a `MT` en perfil Químico SST; incorporación de Magíster en Finanzas (`MT Virtual/Presencial`); líneas exclusivas de Inglés, Prácticas, Software/Investigación e Investigación; bloqueos disciplinares SST y matriz de abogados (`5_Matriz_Compatibilidad (2)`).
  3. **Optimización contractual, nombres completos y documentación de calidad:** Contratos TC/MT solo si `>= 75%` en M1 y M2; resto por Obra o Labor. Todos los nombres cortados/OCR restaurados. Generado Manual Oficial `SIG-PE-MA-02` (`docs/Manual_Procesos_Procedimientos_y_Guias_Coordinadores_ERP_TO_2027.docx`) y los 9 paquetes entregables por coordinación (`docs/Paquete_Coordinadores_2027/`, 51 archivos `.docx`).
  4. **Resultado verificado (`0` cruces docente, `0` cruces salón, `0` errores modalidad, `0` sobrecargas):**
     - Completa: `27` vacantes activas (`9 TC` + `18 Obra o Labor`, `2` eliminadas), compatibilidad promedio `94,9%`.
     - Solo Carga Académica: `20` vacantes activas (`2 MT` + `18 Obra o Labor`, `9` eliminadas).

---

## ADR-014: Publicación Web del ERP en GitHub Pages con Acceso Protegido y Centro de Descargas SIG (2026-12-30)
- **Fecha:** 2026-12-30
- **Decisión:** Publicar el frontend `web/` en GitHub Pages (`https://pedronoriega-eng.github.io/erp-tecnologica-del-oriente/`) vía GitHub Actions (`.github/workflows/deploy-pages.yml`), pasando el repositorio a **Público** (previamente auditado con 0 PII bajo Ley 1581/2012) e integrando el **Centro Oficial de Descargas** (39 `.docx` en `web/public/documentos/` + `web/src/data/qualityDocs.ts`) en `/procedimientos`.
- **Control de acceso y compatibilidad dual:** En `github.io` se usa `HashRouter`, rutas relativas (`base: './'`, `./logo-to.png`, `./favicon-to.webp`) y pantalla obligatoria `#/login` validada por hash SHA-256 en `web/src/context/AuthContext.tsx` (sin almacenar contraseñas en texto plano en el repositorio público), aterrizando tras autenticarse en `#/dashboard`. Para eliminar los `Error HTTP 404` por ausencia de backend en GitHub Pages, se implementó `web/src/lib/staticApi.ts` alimentado por `web/public/data/static_erp_snapshot.json` (0 PII, 48 KPIs, 20 programas, 2.318 matrículas, SIAC/SGI/PDI y la Oferta 2027-1 de 628 sesiones con 0 cruces), dejando los 8/8 módulos verificados en vivo sin errores (commit `9f8c1e3`). El modo local (`127.0.0.1:5173`) conserva intactos `BrowserRouter` y la autenticación/API real contra FastAPI/PostgreSQL.
