# Memory Handoff — Cierre Seguro de Sesión (ERP Tecnológica del Oriente)

## Estado guardado (listo para cerrar carpeta y apagar equipo)
- **Estado global:** `100 % COMPLETED` + mejoras solicitadas por el usuario cerradas, probadas en navegador real y sincronizadas con GitHub (`https://github.com/pedronoriega-eng/erp-tecnologica-del-oriente`, rama `main`, repositorio privado).
- **Base de datos local:** volumen Docker persistente `erp_to_pgdata` (conserva las 41 tablas, los 20 programas, los 48 KPIs, la cascada PDI, las 25 cuentas base Argon2id y la cuenta administradora `planeacion@tecnologicadeloriente.edu.co`).
- **Cómo volver a abrir el ERP en un clic la próxima vez:** doble clic en `ABRIR_ERP_TO.bat` en la raíz del proyecto (o `powershell -ExecutionPolicy Bypass -File scripts\start_local.ps1`).
  - Frontend: `http://127.0.0.1:5173`
  - API / Swagger: `http://127.0.0.1:8000/docs`
  - PostgreSQL 15: `127.0.0.1:54322`

## Inventario de lo construido y verificado hasta hoy
1. **Identidad institucional oficial:** logos y favicon de `tecnologicadeloriente.edu.co` en `web/public/logo-to.png` y `favicon-to.webp`.
2. **Backend FastAPI + OR-Tools + FastMCP:** 30 rutas HTTP (`29` OpenAPI v1.1.0 + `POST /api/v1/timetable/project` + SSE `/api/v1/dashboard/stream` thread-safe), motor CP-SAT con auto-división presencial por aforo, afinidad docente (sector real + academia) y balance financiero, y 6 herramientas FastMCP sin PII.
3. **Frontend React 19 + TS + Tailwind (`web/`):**
   - `/login` y `/cambiar-clave` (Argon2id + Habeas Data Ley 1581)
   - `/dashboard` (en vivo vía SSE sin recargar)
   - `/carga` (flujo guiado en cascada `Proceso -> Cargo -> Evidencia -> KPI`)
   - `/oferta` (proyección inteligente de oferta académica, salones presenciales, perfiles docentes y finanzas)
   - `/siac-sgi` (Acuerdo 01/2025, Decreto 1330, SG-SST Res. 0312, `F-SIAC-03`, Cascada PDI 2025–2030)
   - `/matriculas` (carga masiva CSV Presencial/Virtual seudonimizada SHA-256)
   - `/procedimientos` (11 fichas SIPOC y procedimientos POE)
   - `/organigrama` (18 cargos del organigrama oficial + Contrato 2026 + Fichas anonimizadas + Índice IDC del Coordinador)
   - `/auditoria` (`audit_logs` inmutable SHA-256 y solicitudes ARCO)
4. **Documentación institucional en `docs/` (cero PII):**
   - `ARCHITECTURE.md`, `FINAL_AUDIT.md`, `KPI_CATALOG.json`, `SIAC_SGI_MATRIX.md`, `ROADMAP_2027_2030_MAESTRIAS.md`, `RBAC_MATRIX.md`
   - `MAPA_DE_PROCESOS_SIPOC.md`, `PROCEDIMIENTOS_CARGA_ERP_POR_PROCESO.md`, `MATRIZ_ALINEACION_PDI_SGI_KPI.md`, `MANUAL_CARGOS_ORGANIGRAMA_Y_EVALUACION_GESTION.md`

## Reglas obligatorias al retomar en otra sesión
1. **Leer primero:** `.project_memory/STATE_CHECKPOINT.json`, `.project_memory/MEMORY_HANDOFF.md` y `.project_memory/EPISODIC_MEMORY.json`.
2. **Idioma:** hablar SIEMPRE en español de Colombia natural aplicando la skill `humanizer`.
3. **Seguridad y Habeas Data (Ley 1581/2012):** NUNCA leer `.env` ni subir a Git contraseñas, `credentials_initial_local.md`, `_local_storage/`, `Acreditación_Alta Calidad/` ni datos personales (nombres, cédulas, salarios) de contratos reales.
4. **Confirmación de modelo:** antes de arrancar nuevas fases grandes, indicar el modelo Gemini recomendado.
