# Mapa de Procesos Institucional y Fichas SIPOC — Corporación Escuela Tecnológica del Oriente

- **Institución:** Corporación Escuela Tecnológica del Oriente (NIT `890.206.758-5`, ICFES `5801`) — en ruta estratégica hacia **Corporación Universitaria Tecnológica del Oriente** (2025–2030).
- **Alcance:** 11 procesos institucionales (2 Estratégicos, 4 Misionales, 5 de Apoyo) integrados en el ERP Institucional con trazabilidad hacia el Plan de Desarrollo 2025–2030, SIAC (Decreto 1330/2019 y Acuerdo 01/2025 CESU) y SGI (ISO 9001:2026, ISO 14001:2026, ISO 45001:2018, Decreto 1072/2015 y Resolución 0312/2019).

---

## 1. Arquitectura del Mapa de Procesos (Entradas → Procesos → Salidas)

```mermaid
flowchart LR
    IN["ENTRADAS INSTITUCIONALES<br/>- Ley 30/1992, Ley 1188/2008<br/>- Decreto 1330/2019 y Acuerdo 01/2025 CESU<br/>- ISO 9001:2026, 14001:2026, 45001:2018<br/>- Decreto 1072/2015 y Res. 0312/2019<br/>- Demanda educativa regional y nacional<br/>- Plan de Desarrollo 2025-2030"]

    subgraph PE["PROCESOS ESTRATÉGICOS (Gobierno y Calidad)"]
        PE01["PE01 · Dirección Estratégica<br/>(Rectoría / Planeación PDI)"]
        PE02["PE02 · Gestión de Calidad y Autoevaluación<br/>(Calidad SIAC-SGI)"]
    end

    subgraph PM["PROCESOS MISIONALES (Funciones Sustantivas)"]
        PM01["PM01 · Gestión Académica y Curricular<br/>(Vicerrectoría + 16 Coordinaciones)"]
        PM02["PM02 · Investigación y Creación I+D+i<br/>(COLLEGIUM y Semilleros)"]
        PM03["PM03 · Relacionamiento y Proyección Social<br/>(Convenios, Extensión y Egresados)"]
        PM04["PM04 · Bienestar Integral y Permanencia<br/>(SAT-V 2026 y Permanencia)"]
    end

    subgraph PA["PROCESOS DE APOYO (Recursos y Sostenibilidad)"]
        PA01["PA01 · Talento Humano y Desarrollo Docente"]
        PA02["PA02 · Infraestructura Tecnológica y Soporte TI"]
        PA03["PA03 · Infraestructura Física, Ambiental y SG-SST"]
        PA04["PA04 · Compras y Adquisiciones HSEQ"]
        PA05["PA05 · Gestión Administrativa y Financiera"]
    end

    OUT["SALIDAS Y RESULTADOS DE VALOR<br/>- Profesionales y posgraduados con RAP verificados<br/>- Registros Calificados y Acreditación Alta Calidad<br/>- Transición a Corporación Universitaria + Maestrías<br/>- Escalamiento 5.000 (2027) -> 300.000 estudiantes (2030)<br/>- Sostenibilidad financiera, ambiental y SG-SST"]

    IN --> PE
    IN --> PM
    PE --> PM
    PA --> PM
    PM --> OUT
    PE --> OUT
```

---

## 2. Fichas SIPOC Detalladas por Proceso (Entradas, Actividades, Salidas y Entregables)

### A. Procesos Estratégicos

#### `PE01` — Dirección Estratégica y Planeación Institucional
- **Roles responsables en ERP:** `rectoria`, `planeacion_pdi`
- **Proveedores (S):** Consejo Superior, MEN/CESU, Vicerrectoría Académica, Escuelas, Procesos `PE02` y `PA05`.
- **Entradas (I):** Proyecto Educativo Institucional (PEI), Plan de Desarrollo 2025–2030, metas de matrícula (5.000 en 2027 → 300.000 en 2030), informes de auditoría SIAC-SGI, presupuesto por 14 centros de costos.
- **Actividades y funciones clave (P):**
  1. Definir y desplegar en cascada los pilares, objetivos, metas por escuela/programa y actividades del PDI 2025–2030.
  2. Aprobar la estrategia de transformación institucional a **Corporación Universitaria Tecnológica del Oriente** y habilitación de **Maestrías**.
  3. Hacer revisión por la dirección (ISO 9001:2026 §9.3) con base en el Dashboard Ejecutivo en tiempo real.
  4. Aprobar presupuestos y planes de mejoramiento de alto impacto.
- **Salidas y entregables obligatorios (O):**
  - Cascada PDI 2025–2030 vigente en ERP (`pdi_pillars`, `pdi_objectives`, `pdi_cascade_goals`, `pdi_activities`).
  - Actas de Revisión por la Dirección y Consejo Superior (PDF con SHA-256).
  - Expediente institucional de cambio de carácter académico (Corporación Universitaria + Maestrías).
- **Clientes / Destinatarios (C):** Toda la comunidad académica, MEN, CESU, Consejo Superior.

#### `PE02` — Gestión de la Calidad, Autoevaluación y SGI (SIAC-SGI)
- **Rol responsable en ERP:** `calidad_siac_sgi`
- **Proveedores (S):** Todos los procesos (`PE01`, `PM01`–`PM04`, `PA01`–`PA05`), coordinaciones de programa, entes certificadores ISO y CNA.
- **Entradas (I):** Evidencias documentales y mediciones cargadas por cada proceso, resultados de encuestas de percepción (148 ítems Acuerdo 01/2025), hallazgos de auditorías internas/externas, normatividad ISO 9001/14001:2026 y 45001:2018.
- **Actividades y funciones clave (P):**
  1. Validar, aprobar o devolver evidencias cargadas en el Portal de Carga (`/carga`) verificando pertinencia normativa (Decreto 1330, Acuerdo 01/2025, ISO/SST).
  2. Consolidar brechas de acreditación de alta calidad (12 factores CESU) y condiciones de Registro Calificado.
  3. Administrar los planes de mejoramiento **F-SIAC-03** y hacer seguimiento trimestral a su cierre.
  4. Coordinar auditorías internas integradas SGI y control de documentos/registros.
- **Salidas y entregables obligatorios (O):**
  - Informes de autoevaluación con fines de Registro Calificado y Acreditación de Alta Calidad.
  - Matriz de brechas Acuerdo 01/2025 actualizada y Planes de Mejoramiento **F-SIAC-03** con responsables y presupuesto.
  - Actas de auditoría interna SGI y cierre de no conformidades.
- **Clientes / Destinatarios (C):** Rectoría, Vicerrectoría, Coordinaciones de programa, MEN, CNA, organismo certificador ISO.

---

### B. Procesos Misionales (Funciones Sustantivas)

#### `PM01` — Gestión Académica, Curricular y Coordinación de Programas
- **Roles responsables en ERP:** `vicerrectoria_academica` (gobierno académico y ejecución del motor OR-Tools) y `coordinacion_programa` (16 cuentas individuales por programa vigente + coordinación general).
- **Proveedores (S):** `PE01` (metas PDI), `PA01` (planta y perfiles docentes), `PA02` (LMS/infraestructura TI), `PA03` (aulas físicas), `PM02`/`PM03`/`PM04` (estrategias sustantivas).
- **Entradas (I):** Planes de estudio y créditos (Presencial `1:2`, Virtual `1:3` + 1 h sincrónica semanal), base de estudiantes matriculados por cohorte/modalidad, disponibilidad de aulas y docentes (`TC` 40 h / `MT` 20 h), resultados de aprendizaje (RAP) y estrategias de cada programa.
- **Actividades y funciones clave del Coordinador de Programa y Vicerrectoría (P):**
  1. **Proyectar la oferta académica semestral (por momentos de 8 semanas e ingresos `N1`–`N6`):** definir grupos (tope máximo **70 estudiantes/grupo**), franjas horarias, aulas presenciales o salas virtuales y cantidad/perfil de docentes requeridos.
  2. **Garantizar el cumplimiento integral de las tres funciones sustantivas por parte de los docentes:** asignar y verificar el balance explícito de **horas de docencia directa**, **horas de preparación**, **horas de investigación (`PM02`)** y **horas de proyección social/extensión (`PM03`)** según perfil contractual (`TC`: 40 h/sem, máx. 30 h directas o 22 h con función sustantiva, 400 est./bloque, 800/semestre; `MT`: 20 h/sem, máx. 14 h o 12 h directas, 225 est./bloque, 450/semestre).
  3. **Alinear estrategias de programa a requisitos institucionales:** asegurar microcurrículos/syllabus actualizados, evaluación de RAPs, pruebas Saber Pro/TyT y cumplimiento de las 9 condiciones de programa del Decreto 1330/2019 y los 12 factores del Acuerdo 01/2025.
  4. **Cargar matrículas masivas y seguimiento de cohortes:** importar lotes Presencial/Virtual con seudonimización SHA-256 (Ley 1581/2012).
  5. **Ejecutar acciones de mejora del programa:** cargar avances y evidencias en `F-SIAC-03` y metas de su programa en el PDI 2025–2030.
- **Salidas y entregables obligatorios (O):**
  - Programación académica y horarios sin choques aprobados en el motor OR-Tools CP-SAT (`/oferta`).
  - Plan de trabajo y carga docente por periodo con distribución explícita de Docencia / Investigación / Extensión (firmado y cargado en PDF).
  - Syllabus/microcurrículos actualizados, actas de Comité Curricular y reportes de evaluación de RAPs.
  - Sábanas de matrícula Presencial/Virtual cargadas en `/matriculas` y evidencias de las 9 condiciones Decreto 1330 en `/carga`.
- **Clientes / Destinatarios (C):** Estudiantes, docentes, Vicerrectoría Académica, `PE02` (Calidad), MEN/CNA.

#### `PM02` — Investigación, Innovación y Creación (I+D+i)
- **Rol responsable en ERP:** `investigacion`
- **Proveedores (S):** Coordinaciones de programa (`PM01`), docentes con horas asignadas de investigación, semilleros (`IDEPI`, `SAIF`, `GESTONOVA`), grupo `COLLEGIUM`, Minciencias.
- **Entradas (I):** Horas de investigación asignadas en la oferta docente (`PM01`), agenda de líneas de investigación institucionales, proyectos integradores por programa, convocatorias internas y externas.
- **Actividades y funciones clave (P):**
  1. Articular con cada coordinador de programa el cumplimiento efectivo de las horas de investigación de los docentes y su vinculación a proyectos integradores.
  2. Gestionar el grupo `COLLEGIUM` y los semilleros (`IDEPI`, `SAIF`, `GESTONOVA`) garantizando participación estudiantil.
  3. Registrar productos de nuevo conocimiento, desarrollo tecnológico, apropiación social y formación de recurso humano (categorización Minciencias).
  4. Reportar indicadores del Factor 8 (Acuerdo 01/2025) y Condición 5 (Decreto 1330/2019) que habilitan la oferta de Maestrías.
- **Salidas y entregables obligatorios (O):**
  - Portafolio de proyectos I+D+i activos, actas de semilleros y certificados de productos publicados/avalados (PDF SHA-256).
  - Informe semestral de cumplimiento de horas de investigación por docente y por programa.
  - Mediciones de KPIs `SGI-INV-*` y `SIAC-F08-*` en `/carga`.
- **Clientes / Destinatarios (C):** Programas académicos (incluyendo futuras Maestrías), estudiantes semilleristas, Minciencias, CNA, sector productivo.

#### `PM03` — Extensión, Relacionamiento y Proyección Social
- **Rol responsable en ERP:** `extension_proyeccion`
- **Proveedores (S):** Coordinaciones de programa (`PM01`), docentes con horas de proyección social, sector empresarial/gubernamental, graduados/egresados.
- **Entradas (I):** Horas de extensión asignadas en carga docente (`PM01`), necesidades del entorno regional/nacional, base del Observatorio de Egresados, solicitudes de educación continua y prácticas.
- **Actividades y funciones clave (P):**
  1. Suscribir y hacer seguimiento a convenios interinstitucionales, de prácticas, cooperación nacional/internacional y consultoría.
  2. Verificar que los proyectos de proyección social de cada programa cuenten con docentes asignados y evidencien impacto medible en comunidades/empresas.
  3. Operar el Observatorio de Egresados (empleabilidad, seguimiento laboral, participación en órganos colegiados).
  4. Gestionar movilidad entrante/saliente y oferta de educación continua.
- **Salidas y entregables obligatorios (O):**
  - Convenios activos y actas de ejecución/impacto social (PDF SHA-256).
  - Informes de seguimiento a egresados y empleabilidad por programa (Factor 4 y Factor 7 Acuerdo 01/2025).
  - Mediciones de KPIs `SGI-EXT-*`, `SGI-MOV-*` y `SIAC-F07-*` en `/carga`.
- **Clientes / Destinatarios (C):** Sector externo, comunidades beneficiarias, egresados, estudiantes en práctica, MEN/CNA.

#### `PM04` — Bienestar Integral y Permanencia Estudiantil (SAT-V)
- **Rol responsable en ERP:** `bienestar`
- **Proveedores (S):** Coordinaciones de programa (`PM01`), docentes consejeros, estudiantes (Presencial y Virtual), `PA03` (riesgo psicosocial).
- **Entradas (I):** Alertas tempranas académicas/financieras/psicosociales (`SAT-V 2026`, 24 estrategias en 6 dimensiones), sábanas de matrícula y deserción, necesidades de bienestar de estudiantes presenciales y virtuales.
- **Actividades y funciones clave (P):**
  1. Ejecutar y medir las estrategias de permanencia y graduación oportuna (acompañamiento psicosocial, tutorías, cultura, deporte, salud).
  2. Consolidar indicadores agregados de riesgo `SAT-V` por programa y modalidad **sin exponer PII** en el Dashboard (cumplimiento Ley 1581/2012).
  3. Coordinar con coordinaciones de programa planes de retención para cohortes con riesgo de deserción.
- **Salidas y entregables obligatorios (O):**
  - Reportes agregados de intervención `SAT-V`, cobertura de bienestar y tasas de retención/deserción por programa.
  - Actas y evidencias de ejecución de programas de bienestar (Factor 6 y Factor 9 Acuerdo 01/2025; Condición Inst. 5 Decreto 1330).
  - Mediciones de KPIs `SGI-PER-*`, `SGI-BIE-*` y `SIAC-F06-*` en `/carga`.
- **Clientes / Destinatarios (C):** Estudiantes, docentes, personal administrativo, Vicerrectoría, MEN/CNA.

---

### C. Procesos de Apoyo

#### `PA01` — Talento Humano y Desarrollo Docente
- **Roles responsables en ERP:** `vicerrectoria_academica` (funcional docente) y `admin` (soporte).
- **Entradas (I):** Requerimientos de perfil y cantidad docente proyectados por `PM01`, lineamientos de vinculación/escalafón, necesidades de formación posgradual (Maestría/Doctorado para ruta 2030).
- **Actividades clave (P):** Selección, contratación (`TC`/`MT`/Cátedra), verificación de títulos/perfiles, evaluación docente 360°, plan de capacitación pedagógica/investigativa y actualización del estatuto profesoral.
- **Salidas y entregables (O):** Planta docente certificada (conciliando `DISC-02`), informes de evaluación docente, actas de capacitación y soportes del Factor 3 (Acuerdo 01/2025) y Condición Prog. 7 (Decreto 1330).

#### `PA02` — Infraestructura Tecnológica, Seguridad de la Información y Soporte TI
- **Rol responsable en ERP:** `admin`
- **Entradas (I):** Demanda de usuarios concurrentes (proyección 5.000 → 300.000 estudiantes), requerimientos de LMS, ERP, ciberseguridad y Ley 1581/2012.
- **Actividades clave (P):** Administración de cuentas RBAC/RLS, respaldo y continuidad operativa, disponibilidad de plataformas virtuales/LMS, monitoreo de `audit_logs` SHA-256 y gestión de solicitudes ARCO.
- **Salidas y entregables (O):** Informes de disponibilidad tecnológica (uptime), reportes de seguridad/backups, gestión de licencias y evidencias del Factor 10 y Condición Inst. 6 / Prog. 8–9.

#### `PA03` — Infraestructura Física, Gestión Ambiental y SG-SST
- **Rol responsable en ERP:** `calidad_siac_sgi`
- **Entradas (I):** Capacidad de aulas/laboratorios, matriz de peligros IPERC, plan de emergencias, normatividad **ISO 14001:2026**, **ISO 45001:2018**, **Decreto 1072/2015** y **Resolución 0312/2019** (60 estándares mínimos).
- **Actividades clave (P):** Autoevaluación anual de estándares mínimos SG-SST (ciclo PHVA), gestión de COPASST, Comité de Convivencia, exámenes ocupacionales, mantenimiento de campus y programas ambientales (PGIR, RESPEL, uso eficiente de recursos).
- **Salidas y entregables (O):** Autoevaluación Res. 0312 cargada en `/siac-sgi`, matriz IPERC vigente, actas COPASST/vigía, reportes ambientales ISO 14001:2026 y certificados de adecuación física.

#### `PA04` — Compras, Contratación y Adquisiciones HSEQ
- **Roles responsables en ERP:** `calidad_siac_sgi` / `planeacion_pdi`
- **Entradas (I):** Requisiciones de laboratorios, bibliografía, licencias TI, dotación SST y servicios externos.
- **Actividades clave (P):** Selección y evaluación de proveedores con criterios de calidad, ambiente y SST (ISO 9001 §8.4, ISO 45001 §8.1.4).
- **Salidas y entregables (O):** Registro de proveedores evaluados, órdenes de compra ejecutadas y soportes de cumplimiento HSEQ de contratistas.

#### `PA05` — Gestión Administrativa y Financiera
- **Roles responsables en ERP:** `planeacion_pdi` / `rectoria`
- **Entradas (I):** Proyecciones de matrícula (`PM01`), planes de mejoramiento `F-SIAC-03`, necesidades de los 14 centros de costos y tarifas institucionales.
- **Actividades clave (P):** Formulación y ejecución presupuestal por los 14 centros de costos, asignación de recursos para investigación, bienestar, SG-SST y planes de mejora, análisis de sostenibilidad financiera hacia 2030.
- **Salidas y entregables (O):** Estados de ejecución presupuestal, certificados de disponibilidad para planes `F-SIAC-03` y reportes de sostenibilidad financiera (Factor 11 Acuerdo 01/2025; Condición Inst. 6 Decreto 1330).
