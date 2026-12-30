# Memory Handoff — Cierre Seguro de Sesión (2026-12-30 · ERP Tecnológica del Oriente)

## 1. Estado guardado (listo para cerrar carpeta y apagar equipo)
- **Última actualización:** 2026-12-30 17:38 (-05:00) — ERP Web 100% funcional (8/8 módulos verificados en vivo sin errores 404 ni errores de consola) en GitHub Pages (`https://pedronoriega-eng.github.io/erp-tecnologica-del-oriente/`), con ingreso institucional protegido, logo/favicon HTTP 200, Centro Oficial de Descargas (39 `.docx`) y adaptador estático sin PII con toda la Oferta Consolidada 2027-1 (628 sesiones, 0 cruces). Revisión completa con Vicerrectoría Académica (Rondas 1 y 2 / Opción 2) integrada y auditada en ambos escenarios.
- **Archivos finales vigentes (0 cruces docente, 0 cruces salón, 0 errores modalidad, 0 sobrecargas, nombres completos de asignaturas):**
  - **Escenario 1 — Oferta Completa (25% Inv + 10% Ext + Calificación):** `Oferta_Consolidada_TO_2027-1_Completa.xlsx` y `Oferta_Interactiva_TO_2027-1_Completa_Ajustada.xlsx` (`628` sesiones, compatibilidad promedio `94,9%`, `27` vacantes activas: `9 TC` + `18 Obra o Labor`, `2` eliminadas).
  - **Escenario 2 — Solo Carga Académica (0% Inv, 0% Ext):** `Oferta_Consolidada_TO_2027-1_Solo_Carga_Academica.xlsx` y `Oferta_Interactiva_TO_2027-1_Solo_Carga_Academica.xlsx` (`20` vacantes activas: `2 MT` + `18 Obra o Labor`, `9` eliminadas).
- **Restricciones persistidas en código:** `.local_review_constraints.json` y `scheduler/ortools_solver.py` (soporta `rejected_exact`, `only_courses`, `boost_courses`, `dedication_override`, `blocked_course_keywords`, `only_domains`).
- **Repositorio GitHub:** `https://github.com/pedronoriega-eng/erp-tecnologica-del-oriente` (rama `main`, **público**, 0 PII / 0 `.xlsx` docentes, verificado bajo Ley 1581/2012).
- **Portal Web en Vivo (GitHub Pages para Vicerrectoría y Coordinaciones):** `https://pedronoriega-eng.github.io/erp-tecnologica-del-oriente/`
  - Despliegue automático vía `.github/workflows/deploy-pages.yml` (`Source: GitHub Actions`, último despliegue verificado en verde: Run #5, commit `9f8c1e3`).
  - Abre en `#/login` (**Ingreso al ERP**) con logo institucional (`./logo-to.png`) y favicon (`./favicon-to.webp`) verificados en HTTP 200.
  - En `github.io`, `web/src/context/AuthContext.tsx` valida la clave institucional por hash SHA-256 (sin texto plano en Git) y aterriza en `#/dashboard`.
  - **8 de 8 módulos operativos sin errores 404** gracias a `web/src/lib/staticApi.ts` + `web/public/data/static_erp_snapshot.json` (0 PII, docentes de planta anonimizados bajo Ley 1581/2012):
    - `#/dashboard` (48 KPIs, 20 programas, 2.318 matrículas proyectadas, `DISC-01..04`, badge `En vivo`).
    - `#/carga` (flujo guiado 11 procesos -> cargo -> entregable -> KPI -> programa, evidencias SHA-256 y persistencia local en sesión).
    - `#/oferta` (proyección 2027-1 por programa y consolidada de 628 sesiones con `0` cruces de salón/docente/sobrecarga, vacantes y descarga `.xlsx`).
    - `#/siac-sgi` (4 pestañas completas: Acuerdo 01/2025, SG-SST Res. 0312, Planes F-SIAC-03 y Cascada PDI 2025–2030).
    - `#/matriculas` (2.318 estudiantes por programa/modalidad + cargue CSV).
    - `#/procedimientos` (Centro Oficial de Descargas con 39 `.docx`: Manual Maestro `SIG-PE-MA-02 · V2.0`, 9 Guías Individuales con Acta y 29 Procedimientos SIG + fichas SIPOC).
    - `#/organigrama` (IDC = 100%, KGI-CO-01..05, 18 cargos) y `#/auditoria` (control RBAC + formulario ARCO Ley 1581).
  - El entorno local (`http://127.0.0.1:5173`) mantiene intacto `BrowserRouter` + autenticación real `/api/v1/auth/login` + backend FastAPI/PostgreSQL.
- **Cómo volver a abrir el ERP en local (1 clic):** doble clic en `ABRIR_ERP_TO.bat` (o `powershell -ExecutionPolicy Bypass -File scripts\start_local.ps1`).
  - Frontend local: `http://127.0.0.1:5173` (Login: `planeacion@tecnologicadeloriente.edu.co`)
  - API / Swagger local: `http://127.0.0.1:8000/docs`

---

## 1B. ACUERDOS Y REGLAS NUEVAS DE VICERRECTORÍA ACADÉMICA (2026-12-30)
1. **Reglas estructurales nuevas (ya aplicadas en ambos escenarios):**
   - **Prácticas en Licenciatura (`LEI-PRES` / `LEI-VIRT`):** independiente de los créditos, solo **1 encuentro semanal** de jornada completa (`180 min`, `18:30–21:30` nocturna / `07:00–10:00` diurna). No aplica 2 sesiones para 3 cr.
   - **Proyectos y Proyectos de Grado (19 grupos):** se dictan durante las **16 semanas completas (`M1 + M2`)**, 1 encuentro semanal, **sin doblar horas a 8 semanas** (`135 min/sem` 3 cr. pres., `90 min/sem` 2 cr. pres., `30 min/sem` virtual; preparación `0,5 h/sem` y calificación ponderada a 16 semanas en `3_Carga_Consolidada_Docentes`).
   - **Inglés mismo nivel:** unificar grupos del mismo nivel en misma modalidad/jornada/momento respetando aforo (`<= 40` Pres. / `<= 70` Virt.) y alinear por día.
   - **Matemáticas equivalentes:** unificar *Fundamentos de Matemáticas*, *Matemáticas* y *Matemáticas Básicas* en grupos compartidos respetando aforo.
2. **Directrices específicas por perfil docente (todas persistidas con nombres reales únicamente en `.local_review_constraints.json` local, ignorado en Git por Ley 1581/2012):**
   - **Docente Ing. Industrial + MBA (`MT · Presencial`, 20 h):** excluir posgrado SST; asignar 100% en **Administración de Empresas Presencial** (`ADMP-502`, `ADMP-603`, `ADMP-704`, `ADMP-907`) respetando contrato exclusivamente presencial.
   - **Docente Químico SST:** cambio de contratación de `TC` a **`MT (20 h)`**, 100% núcleo Química y Toxicología (`SSTP-401`, `SSTV-503`, `SSTP-102`, `SSTP-202`).
   - **Líneas exclusivas aprobadas por Vicerrectoría:** 1 docente `TC Presencial` exclusiva en línea de **Inglés presencial**; 2 docentes `TC` exclusivas en **Prácticas Pedagógicas** (día/noche y virtual); 1 docente `TC Virtual` exclusiva en **Software e Investigación**; 1 docente `MT Virtual/Presencial` exclusiva en **Investigación**; 1 docente `MT Presencial` con **0 asignaturas de Inglés**.
   - **Ajustes disciplinares SST y Finanzas:** perfil Defensa Civil priorizado en Brigadas/Simulacros/Emergencias/SCI (sin RETIE ni Minero); bloqueo de Peligros Químicos y Alto Riesgo I/II en perfil Fonoaudiología SST; incorporación de docente **Magíster en Finanzas (`MT · Virtual/Presencial`)** en `IIND-504` y cursos financieros descargando vacante `#65`; activación de docente Ing. Industrial/MBA en M1 (`SSTP-601`) y M2; docente Física/Matemática UIS al `97,2%` en M1 (`ADMP-401` *Estadística Inferencial* + `LEIP-201`) y M2 (`ADMP-101`).
   - **Matriz de abogados (`5_Matriz_Compatibilidad (2)`):** los 9 ajustes aplicados en `5_Matriz_Compatibilidad` (Introducción al Derecho, Ética Jurídica, Cátedra de la Paz, Fundamentación Jurídica y bloqueos de Derecho Laboral).
3. **Regla contractual de optimización de costos en vacantes (`4_Perfiles_Por_Contratar`):**
   - Contratar **TC (40 h)** o **MT (20 h)** únicamente cuando se garantice **>= 75%** de carga en **ambos momentos (M1 y M2)** sin asignar fuera de perfil.
   - Si agotada toda consolidación no se alcanza el 75% en ambos momentos, recomendar **Contrato por Obra o Labor**.
4. **Calidad de nombres:** TODOS los nombres de asignaturas deben ir completos (sin cortes como `Naturales y Sociales)`, `(Pensamiento Matemático)`, `Empresariales y Sistema Comando de Incidentes`, `lV`, `Vl`, `lI`, `lonizantes`).
5. **Pendientes menores opcionales al retomar:**
   - Evaluar con Vicerrectoría si se habilita modalidad virtual para el perfil jurídico de *Seguridad Vial* (`SSTV-801`) y logística virtual para el docente `MT Virtual` sin posgrado registrado (hoy en `0 h`).
   - Evaluar si desean fusionar las micro-cargas administrativas/financieras (`#29`, `#33`, `#64`, `#65`) en perfiles híbridos MBA/Finanzas para reducir aún más el conteo de vacantes.

---

## 2. REGLAS APROBADAS E INAMOVIBLES (NO ALTERAR AL RETOMAR)
1. **Malla vigente aprobada de Administración de Empresas:**
   - Usar **EXCLUSIVAMENTE** la malla vigente aprobada (Acuerdo 05 de 2018 · SNIES `108445` Presencial / `115833` Virtual): **9 semestres, 62 asignaturas reales, 158 créditos exactos** (Tabla 12 Momentos 1 y 2 + Tabla 20 del Documento Maestro).
   - **NO usar** la malla propuesta de Renovación RU (144 créditos / 8 semestres) porque aún no ha sido aprobada por el MEN.
2. **Mallas reales de los 16 programas (`web/src/data/programCurricula.ts`):**
   - Todas las asignaturas reales cargadas (sin filas genéricas por semestre y limpias de texto publicitario).
   - Ingeniería Industrial Virtual tomada de `Malla Final Apronb.xlsx` (48 asignaturas, 144 cr).
   - SST cruzado con `Syllabus_Tecnologica_Final.xlsx`.
3. **Proyección de estudiantes 2027-1 (`web/src/data/enrollmentProjection.ts`):**
   - Celdas vacías o `0` en la proyección 2027-1 significan semestre **NO ofertado** (se omiten automáticamente).
4. **Momentos de 8 semanas y tiempos exactos en Presencial (`scheduler/ortools_solver.py`):**
   - Cada semestre se divide en **Momento 1 (Semanas 1–8)** y **Momento 2 (Semanas 9–16)**.
   - **1 crédito presencial (8 sem):** `90 min/sem` → **1 sesión de `90 min`** en 1 día.
   - **2 créditos presencial (8 sem):** `180 min/sem` → **1 sesión agrupada de `180 min`** en 1 día.
   - **3 créditos presencial (8 sem):** `270 min/sem` (= 48 h académicas de 45 min en 8 sem) → **OBLIGATORIAMENTE `2` sesiones de `135 min` exactos** en 2 días distintos (`18:30–20:45` Nocturna o `07:00–09:15` Diurna). **NUNCA recortar a `180 + 90`**.
   - **4 créditos presencial (8 sem):** `360 min/sem` → `2` sesiones de `180 min` en 2 días distintos.
   - **Virtual:** `1,0 h` sincrónica + `1,0 h` preparación + `5,26 min/entrega` (`3,02` lectura + `2,24` retroalimentación) × `4` tareas + `1,0 h` reunión de viernes; factor hora real (60 min) → académica (45 min) = `1,3333`.
5. **Días, Jornadas y Cero Cruces:**
   - **Estrictamente Lunes a Viernes** (**0 sábados, 0 domingos**).
   - **Jornada Diurna (Mañana):** `07:00–10:30`.
   - **Jornada Nocturna (Noche):** `18:30–21:45`.
   - **Bloqueo de misma jornada por cohorte:** ninguna cohorte ni asignatura mezcla Diurna y Nocturna.
   - **Auditoría matemática por intervalo `[inicio, fin)`:** `0` cruces de salón, `0` cruces de docente y `0` cruces de cohorte en Momento 1 y en Momento 2.
6. **Tope duro contractual en horas reales de 60 minutos:**
   - **Medio Tiempo (MT):** máximo estricto **`20,0 h/sem`** (sumando clase + preparación + evaluación + viernes + 25 % investigación + 10 % proyección social) tanto en M1 como en M2.
   - **Tiempo Completo (TC):** máximo estricto **`40,0 h/sem`** con los mismos componentes.
7. **Correspondencia disciplinar estricta (12 dominios):**
   - El título real del docente en `Relacion docentes 2027-1.xlsx` debe habilitar el dominio del syllabus de la asignatura (Ciencias Básicas/Matemáticas, Idiomas/Inglés, Derecho/Legislación, Contabilidad/Finanzas, Economía, Mercadeo, Administración/Gerencia, Software/Datos/TIC, Ingeniería Industrial, SST/HSEQ, Educación/Pedagogía, Investigación/Humanidades).
   - Si no existe docente habilitado en planta, abrir vacante exacta en `4_Perfiles_Por_Contratar`.
8. **Separación de plantillas Excel (100 % en español) y roles:**
   - **Coordinación de Programa:** `Plantilla_Coordinacion_<PROGRAMA>.xlsx` (solo parámetros, asignaturas por Momento con `Estudiantes_Proyectados` y docentes del área; sin tocar salones).
   - **Planeación (`planeacion_pdi` / `admin`):** `Plantilla_Planeacion_Salones_TO.xlsx` con carga centralizada a PostgreSQL (`POST /api/v1/rooms/bulk-import` y `GET /api/v1/rooms`).
   - **Descarga Consolidada 1 clic:** botón **Descargar TODO 2027-1 (Cero Cruces .xlsx)** (`POST /api/v1/timetable/project-all`) con 4 hojas (`1_Oferta_Consolidada_2027`, `2_Verificacion_Cero_Cruces`, `3_Carga_Consolidada_Docentes`, `4_Perfiles_Por_Contratar`).
9. **Confidencialidad (Ley 1581/2012):**
   - En entorno local cerrado autenticado, `api/main.py` lee `Relacion docentes 2027-1.xlsx` para mostrar los nombres reales de los 53 docentes en pantalla y en el Excel descargado.
   - En `.gitignore` están protegidos `Relacion docentes 2027-1.xlsx`, `Ocupación de salones 2026-2.xlsx`, `.env`, `credentials_initial_local.md`, `_local_storage/` y `Acreditación_Alta Calidad/` (**0 PII en GitHub**).

---

## 3. ERRORES RECHAZADOS POR EL USUARIO (PROHIBIDO REPETIR)
- ❌ Programar clases en sábado o domingo.
- ❌ Recortar clases presenciales de 3 créditos a `180 + 90` min (siempre deben ser `2 × 135 min` exactos).
- ❌ Mezclar Jornada Diurna y Nocturna para una misma cohorte o asignatura.
- ❌ Sobrecargar docentes por encima de `20 h` (MT) o `40 h` (TC) en horas reales de 60 minutos.
- ❌ Asignar docentes cuyo título no corresponde al perfil del syllabus (ej. contador/MBA en Cálculo o Inglés).
- ❌ Usar la malla de 144 créditos de Renovación RU de Administración de Empresas antes de ser aprobada.
- ❌ Entregar encabezados de Excel en inglés o filas genéricas sin asignaturas reales.
- ❌ Responder sin auditar matemáticamente el resultado real antes de entregar.

---

## 4. Reglas de continuidad para mañana
1. Leer primero `.project_memory/STATE_CHECKPOINT.json` y `.project_memory/MEMORY_HANDOFF.md`.
2. Hablar siempre en español de Colombia natural (skill `humanizer`).
3. Ejecutar la auditoría automática de reglas antes de entregar cualquier cambio en `/oferta` o `scheduler/ortools_solver.py`.
