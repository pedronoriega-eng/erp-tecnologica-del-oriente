# Memory Handoff — Cierre Seguro de Sesión (2026-12-28 · ERP Tecnológica del Oriente)

## 1. Estado guardado (listo para cerrar carpeta y apagar equipo)
- **Repositorio GitHub:** `https://github.com/pedronoriega-eng/erp-tecnologica-del-oriente` (rama `main`, privado, sincronizado al commit de código `807a21f` + este checkpoint).
- **Base de datos local:** volumen Docker persistente `erp_to_pgdata` (PostgreSQL 15 en `127.0.0.1:54322` con 41 tablas, 20 programas, 48 KPIs, proyección 2027 de 2.042 estudiantes, cuentas Argon2id y cuenta administradora `planeacion@tecnologicadeloriente.edu.co`).
- **Cómo volver a abrir el ERP mañana en 1 clic:** doble clic en `ABRIR_ERP_TO.bat` (o `powershell -ExecutionPolicy Bypass -File scripts\start_local.ps1`).
  - Frontend: `http://127.0.0.1:5173` (Login: `planeacion@tecnologicadeloriente.edu.co`)
  - API / Swagger: `http://127.0.0.1:8000/docs`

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
