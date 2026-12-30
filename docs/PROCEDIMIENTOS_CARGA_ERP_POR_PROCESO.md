# Procedimientos Operativos Estándar (POE) de Carga y Operación en el ERP

Este manual define **qué debe cargar cada responsable, cuándo hacerlo y cómo ejecutarlo paso a paso en el ERP Institucional** (`http://127.0.0.1:5173`) para que el **Dashboard Ejecutivo en Tiempo Real** refleje siempre el estado verdadero del Plan de Desarrollo 2025–2030, SIAC y SGI.

---

## 1. Reglas Generales Obligatorias para Todos los Procesos

1. **Ingreso seguro:** cada responsable ingresa en `/login` con su correo y contraseña institucional única (hash Argon2id). En el primer ingreso de cuentas temporales el sistema obliga a cambiar la contraseña en `/cambiar-clave` y aceptar el aviso de **Habeas Data (Ley 1581 de 2012)**.
2. **Aislamiento por responsabilidad (RLS):** PostgreSQL bloquea automáticamente cualquier intento de escribir datos en procesos o programas fuera de tu alcance asignado.
3. **Formatos admitidos y verificación SHA-256:** los archivos de evidencia deben subirse en `PDF`, `XLSX`, `DOCX`, `PNG` o `JPG` (máximo **10 MB**). El navegador calcula el hash criptográfico **SHA-256** antes de enviar el archivo y el backend valida su integridad bit a bit.
4. **Actualización inmediata del Dashboard:** al registrar una evidencia o una medición cuantitativa en `/carga`, el trigger de PostgreSQL recalcula `kpi_snapshots` (avance % y semáforo: **Verde >= 90 %**, **Amarillo 70–89 %**, **Rojo < 70 %**) y despacha el evento vía SSE al Dashboard en vivo sin recargar la página.
5. **Trazabilidad inmutable:** toda carga queda sellada en `audit_logs` con usuario, rol, fecha/hora y cadena SHA-256 (sin posibilidad de borrado ni alteración).

---

## 2. POE-PM01 — Procedimiento Detallado del Coordinador de Programa y Vicerrectoría Académica

> **Responsabilidad central:** El Coordinador de Programa es el garante operativo de proyectar la oferta académica de su programa, asegurar que la planta docente asignada cumpla equilibradamente las funciones de **docencia, investigación y proyección social** bajo las estrategias del programa, y mantener al día las evidencias de los requisitos institucionales (Decreto 1330/2019 y Acuerdo 01/2025 CESU).

### Paso 1 — Carga de Matrículas del Periodo (Presencial / Virtual)
- **Ruta ERP:** `/matriculas`
- **Cuándo:** al cierre de matrículas de cada momento/ingreso (`N1`–`N6`).
- **Cómo hacerlo:**
  1. Selecciona tu programa académico y la modalidad (`presencial` o `virtual`).
  2. Pega o carga las filas CSV (`código_estudiante, documento, semestre, estado`). El sistema convierte automáticamente el documento en `student_ref_hash` (SHA-256) antes de enviarlo, protegiendo los datos personales bajo Ley 1581/2012.
  3. Haz clic en **Cargar lote de matrículas** y verifica el consolidado en el panel derecho.

### Paso 2 — Proyección de Oferta Académica, Horarios y Distribución de Carga Docente
- **Ruta ERP:** `/oferta` (coordinación define requerimientos, proyecta estudiantes y valida perfiles; Planeación administra salones; Vicerrectoría Académica / Admin aprueban la corrida oficial OR-Tools CP-SAT).
- **Cuándo:** 4 semanas antes del inicio de cada periodo académico (semestre de 16 semanas dividido en **Momento 1: Semanas 1–8** y **Momento 2: Semanas 9–16**).
- **Reglas obligatorias aprobadas con Vicerrectoría Académica (vigentes 2027-1):**
  - **Días y jornadas:** estrictamente **Lunes a Viernes** (`0` sábados ni domingos). Jornada Diurna `07:00–10:30` y Nocturna `18:30–21:45` (sin mezclar jornadas en una misma cohorte).
  - **Tamaño máximo de grupo:** `<= 40` estudiantes en Presencial (según aforo físico del salón) y `<= 70` estudiantes en Virtual.
  - **Tiempos presenciales en 8 semanas:** 1 cr. = `1 × 90 min`; 2 cr. = `1 × 180 min`; 3 cr. = **`2 × 135 min` exactos** en 2 días distintos (`270 min/sem`); 4 cr. = `2 × 180 min`.
  - **Excepciones estructurales aprobadas:**
    1. **Prácticas Pedagógicas de Licenciatura:** independiente de los créditos, solo **1 encuentro semanal** de jornada completa (`180 min`, desde las `18:30` nocturna o `07:00` diurna).
    2. **Proyectos y Proyectos de Grado:** se dictan durante las **16 semanas completas (`M1 + M2`)**, 1 encuentro semanal, **sin doblar horas a 8 semanas** (`135 min/sem` 3 cr. pres., `90 min/sem` 2 cr. pres., `30 min/sem` virtual; preparación `0,5 h/sem` y calificación distribuida en 16 semanas).
    3. **Unificación de transversales equivalentes:** se integran grupos del mismo nivel de **Inglés** (mismo día) y de **Fundamentos de Matemáticas / Matemáticas / Matemáticas Básicas** respetando aforo.
  - **Tope duro contractual en horas reales de 60 minutos (tanto en M1 como en M2):**
    - **Tiempo Completo (`TC`):** máximo estricto **`40,0 h/sem`** (sumando clase + preparación + calificación + 1 h viernes + 25 % investigación + 10 % proyección social en escenario completo, o solo carga académica en escenario sin funciones sustantivas).
    - **Medio Tiempo (`MT`):** máximo estricto **`20,0 h/sem`** con los mismos componentes.
  - **Compatibilidad de perfil y optimización contractual de vacantes:**
    - Compatibilidad mínima del **`>= 80 %`** con la matriz de perfiles docentes (`0` cruces de docente, `0` cruces de salón, `0` errores de modalidad).
    - Las vacantes en `4_Perfiles_Por_Contratar` solo se recomiendan a **TC/MT** cuando garantizan **`>= 75 %`** de carga en ambos momentos; de lo contrario se recomienda **Contrato por Obra o Labor**.
- **Entregables que debe cargar el Coordinador en `/carga` tras aprobar la oferta:**
  - Plan de oferta académica y horarios generados con nombres completos de asignaturas (Excel/PDF exportado de `/oferta`).
  - Cuadro de distribución de carga docente por programa evidenciando horas de **docencia, investigación y proyección social** con firma de Vicerrectoría.

### Paso 3 — Seguimiento a Estrategias del Programa y Funciones Sustantivas
- **Ruta ERP:** `/carga` y `/siac-sgi`
- **Cuándo:** mensual (indicadores operativos) y semestral (cierre de cohorte y autoevaluación).
- **Qué debe cargar el Coordinador en `/carga`:**
  1. Selecciona el indicador de tu programa (ej. `SGI-CUR-01` actualización de syllabus/microcurrículos, `SIAC-F05-*` evaluación de RAPs, `SIAC-F03-*` suficiencia y perfil docente).
  2. Selecciona **tu programa** en *Alcance*.
  3. Adjunta la evidencia oficial (Acta de Comité Curricular, informe de evaluación de RAPs, reporte de cumplimiento de productos de investigación/extensión de los docentes del programa, seguimiento de permanencia con `PM04`).
  4. Ingresa `Numerador`, `Denominador` y `Valor medido`, y haz clic en **Registrar cumplimiento**.
  5. Revisa que el semáforo se actualice al instante y, si algún criterio está en **Amarillo** o **Rojo**, coordina la acción de mejora correspondiente en el formato **F-SIAC-03** (`/siac-sgi`).

---

## 3. Procedimientos Estándar para los Demás Procesos Institucionales

| Código | Proceso | Rol ERP | Ruta(s) ERP | Qué debe cargar exactamente | Frecuencia |
|---|---|---|---|---|---|
| **PE01** | Dirección Estratégica y Planeación PDI | `rectoria`, `planeacion_pdi` | `/siac-sgi` (pestaña Cascada PDI) y `/carga` | Pilares, objetivos, metas por escuela/programa (5.000 en 2027 → 300.000 en 2030 y Maestrías), avance de actividades PDI, actas de Revisión por la Dirección y KPIs `PDI-*`. | Trimestral / Semestral |
| **PE02** | Calidad, Autoevaluación y SGI | `calidad_siac_sgi` | `/carga`, `/siac-sgi`, `/auditoria` | Revisión y aprobación/devolución de evidencias de los demás procesos, actualización de brechas Acuerdo 01/2025 y Decreto 1330, creación y cierre de planes **F-SIAC-03**, informes de auditoría ISO 9001/14001:2026 y KPIs `SIAC-*` / `SGI-*`. | Continua / Mensual |
| **PM02** | Investigación y Creación (I+D+i) | `investigacion` | `/carga`, `/siac-sgi` | Evidencias de proyectos activos de `COLLEGIUM`, actas y productos de semilleros (`IDEPI`, `SAIF`, `GESTONOVA`), cumplimiento efectivo de las horas de investigación asignadas a docentes por programa, artículos/ponencias/patentes y KPIs `SGI-INV-*` / `SIAC-F08-*`. | Trimestral / Semestral |
| **PM03** | Extensión y Proyección Social | `extension_proyeccion` | `/carga`, `/siac-sgi` | Convenios suscritos y actas de impacto con sector externo, ejecución de horas de proyección social docente, encuestas e informes del Observatorio de Egresados, movilidad y educación continua, y KPIs `SGI-EXT-*`, `SGI-MOV-*`, `SIAC-F07-*`. | Trimestral / Semestral |
| **PM04** | Bienestar Integral y Permanencia | `bienestar` | `/carga`, `/siac-sgi` | Reportes **agregados sin PII** de alertas e intervenciones `SAT-V 2026` (24 estrategias / 6 dimensiones), cobertura de actividades de bienestar presencial/virtual, tasas de retención/deserción conciliadas (`DISC-03`) y KPIs `SGI-PER-*`, `SGI-BIE-*`, `SIAC-F06-*`. | Mensual / Semestral |
| **PA01** | Talento Humano y Desarrollo Docente | `vicerrectoria_academica`, `admin` | `/carga`, `/oferta` | Consolidado de planta docente (`TC`/`MT`/Cátedra) conciliando `DISC-02`, soportes de formación posgradual (Maestría/Doctorado), resultados de evaluación docente y plan de cualificación profesoral. | Semestral |
| **PA02** | Infraestructura TI y Seguridad | `admin` | `/auditoria`, `/carga` | Reportes de disponibilidad LMS/ERP, pruebas de respaldo y recuperación, revisión de `audit_logs` SHA-256, atención de solicitudes ARCO (Ley 1581/2012) y KPIs de infraestructura tecnológica. | Mensual |
| **PA03** | Infraestructura Física, Ambiental y SG-SST | `calidad_siac_sgi` | `/siac-sgi` (pestaña SG-SST) y `/carga` | Autoevaluación de los **60 estándares mínimos Res. 0312/2019** (ciclo PHVA), matriz IPERC, actas COPASST y Comité de Convivencia, plan anual SST (Decreto 1072/2015 / ISO 45001:2018) e indicadores ambientales ISO 14001:2026 (PGIR/RESPEL). | Trimestral / Anual |
| **PA04** | Compras y Adquisiciones HSEQ | `calidad_siac_sgi`, `planeacion_pdi` | `/carga` | Evaluación anual de proveedores críticos con criterios HSEQ y actas de cumplimiento de contratistas. | Semestral |
| **PA05** | Gestión Administrativa y Financiera | `planeacion_pdi`, `rectoria` | `/carga`, `/siac-sgi` | Ejecución presupuestal por los **14 centros de costos**, certificados de asignación presupuestal para planes `F-SIAC-03`, inversión en investigación/bienestar/SST y KPIs financieros. | Trimestral |

---

## 4. Ciclo Mensual de Control y Cierre de Brechas

1. **Días 1 a 5 de cada mes:** los responsables de procesos (`PM01`–`PM04`, `PA01`–`PA05`) cargan evidencias y mediciones del corte anterior en `/carga`.
2. **Días 6 a 10:** `calidad_siac_sgi` (`PE02`) valida evidencias (cambia estado a `aprobado` o `devuelto` con observaciones) y verifica el estado de los planes `F-SIAC-03`.
3. **Día 15:** `rectoria` y `planeacion_pdi` (`PE01`) revisan el **Dashboard Ejecutivo en Tiempo Real** (`/dashboard`), verifican la conciliación de discrepancias (`DISC-01`..`DISC-04`) y priorizan recursos en los 14 centros de costos para los indicadores en semáforo amarillo o rojo.
