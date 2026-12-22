# Manual de Cargos del Organigrama, Funciones Contractuales, Entregables e Indicadores de Gestión

- **Institución:** Corporación Escuela Tecnológica del Oriente (en transición a **Corporación Universitaria Tecnológica del Oriente**).
- **Fuentes institucionales armonizadas (sin PII, cumplimiento Ley 1581 de 2012):**
  1. Organigrama Institucional Propuesto (`Acreditación_Alta Calidad/Planeación_Pedro/`).
  2. Cláusulas de obligaciones contractuales del cargo Docente-Coordinador (`Contrato 2026`, Cláusula Segunda, Novena y Vigésima).
  3. Ficha de Cargo Docente-Coordinador de Escuela (`Fichas para cargo TO Educación.xlsx`).
  4. Plan de Desarrollo Institucional **2025–2030** (5.000 estudiantes en 2027 → 300.000 en 2030 y Maestrías), **Decreto 1330 de 2019**, **Acuerdo 01 de 2025 CESU** e **ISO 9001:2026 / 14001:2026 / 45001:2018 / Res. 0312 de 2019**.

---

## 1. Organigrama Institucional Oficial (18 Dependencias / Cargos)

```mermaid
flowchart TD
    AGC["Asamblea General de Corporados"] --> RG["Rectoría General"]
    RF["Revisoría Fiscal (Staff)"] -.-> RG
    CS["Consejo Superior"] -.-> RG

    RG --> DPC["Dirección de Planeación y Calidad"]
    RG --> VA["Vicerrectoría Académica"]
    RG --> CAF["Coordinación Administrativa y Financiera"]
    RG --> SG["Secretaría General"]

    VA --> ECE["Coord. Escuela Ciencias Económicas,<br/>Administrativas y Contables"]
    VA --> EEH["Coord. Escuela Educación,<br/>Artes y Humanidades"]
    VA --> EING["Coord. Escuela de Ingenierías"]
    VA --> BIE["Dirección de Bienestar Institucional"]
    VA --> REX["Coord. de Relacionamiento Externo (N e I)"]
    VA --> POS["Coord. de Posgrados"]
    VA --> INV["Coord. de Investigaciones"]
    VA --> RTD["Coord. de Recursos Tecnológicos y Digitales"]

    CAF --> OIFT["Oficina Infraestructura Física y Tecnológica"]
    CAF --> OMP["Oficina de Mercadeo y Publicidad"]
    CAF --> OFIN["Oficina Financiera"]

    SG --> CSST["Coord. Seguridad y Salud en el Trabajo"]
    SG --> RC["Registro y Control"]
    SG --> OJ["Oficina Jurídica"]
    OJ --> OTH["Oficina de Talento Humano"]
```

---

## 2. Ficha Maestra y Evaluación de Gestión: Docente-Coordinador de Escuela / Programa

Aplica a las **3 Coordinaciones de Escuela** (*Ciencias Económicas, Administrativas y Contables*; *Educación, Artes y Humanidades*; *Ingenierías*), la **Coordinación de Posgrados** y las **16 Coordinaciones de Programa** (reportan a **Vicerrectoría Académica** · Proceso `PM01`).

### 2.1 Funciones Contractuales y del Cargo (Contrato 2026 + Ficha de Cargo)
1. **Currículo y Oferta Académica:** revisar y actualizar contenidos programáticos, syllabus y malla curricular según demanda del medio para Consejo Académico; proyectar horarios, aulas, grupos (`<= 70` estudiantes) y carga docente equilibrada en el motor OR-Tools (`/oferta`).
2. **Selección y Evaluación Docente:** revisar perfiles docentes para contratación, aplicar pruebas de tablero, realizar seguimiento/análisis de la evaluación docente, orientar asignaturas asignadas, supervisar rendimiento académico y coordinar reemplazos de ausentes.
3. **Garantía de Funciones Sustantivas:** asegurar y controlar que los docentes de la Escuela/Programa cumplan efectivamente sus horas de **docencia directa**, **investigación (`PM02`)**, **proyección social (`PM03`)** y articulación con **Bienestar (`PM04`)**, promoviendo semilleros, producción intelectual y dirección/jurado de trabajos de grado.
4. **Crecimiento, Admisiones y Retención:** apoyar admisiones (verificación de requisitos), mercadeo/publicidad para cumplir metas de admitidos, visitas institucionales y atención oportuna de estudiantes y **PQRS**.
5. **Registro Calificado, Acreditación y Calidad:** apoyar a Planeación y Calidad en seguimiento a Registros Calificados (Decreto 1330/2019), indicadores de autoevaluación con fines de Acreditación de Alta Calidad (Acuerdo 01/2025 CESU), acompañar visitas del MEN, mantener actualizada la documentación del proceso y ejecutar planes de mejoramiento (`F-SIAC-03`).
6. **SG-SST y Protección de Datos:** promover políticas de calidad y SG-SST, reportar peligros e incidentes (Res. 1401/2007), custodiar bienes asignados y cumplir estrictamente la **Ley 1581 de 2012 (Habeas Data)** y confidencialidad institucional.

### 2.2 Entregables Verificables e Indicadores de Medición de Gestión del Coordinador (100 %)

| Dimensión de Gestión (Peso) | Actividades Clave del Coordinador | Entregables Obligatorios en el ERP | Indicador de Gestión del Cargo (KGI) | Meta | Impacto en KPIs del Proceso, PDI, Dec. 1330 y Ac. 01/2025 |
|---|---|---|---|---|---|
| **1. Oferta Académica y Carga Docente (25 %)** | Proyectar grupos, aulas y horarios; balancear horas de docencia, investigación y extensión de cada docente (`TC`/`MT`); validar perfiles y pruebas de tablero. | Corrida aprobada OR-Tools (`/oferta`); cuadro de carga docente firmada; actas de prueba de tablero (PDF SHA-256 en `/carga`). | **KGI-CO-01:** % de oferta académica programada sin choques y con 100 % de docentes cumpliendo topes TC/MT y distribución sustantiva. | `>= 95 %` | Impacta `SIAC-F03-*`, Dec. 1330 Cond. Prog. 4 y 7, Ac. 01/2025 Factor 3 y PDI-P2. |
| **2. Currículo, RAPs y Evaluación Docente (20 %)** | Actualizar microcurrículos/syllabus; realizar comités curriculares y docentes; analizar evaluación docente y evaluar RAPs. | Actas de Comité Curricular y Docente; reporte de actualización de syllabus; informe de análisis de evaluación docente (`/carga`). | **KGI-CO-02:** % de syllabus actualizados con RAP evaluados + % de docentes con plan de mejora tras evaluación. | `>= 90 %` | Impacta `SGI-CUR-01`, `SIAC-F05-*`, Dec. 1330 Cond. Prog. 3 y Ac. 01/2025 Factor 5. |
| **3. Funciones Sustantivas: Investigación, Extensión y Bienestar (20 %)** | Controlar cumplimiento de horas de investigación (`PM02`) y extensión (`PM03`) de sus docentes; proponer educación continua; activar alertas `SAT-V` con Bienestar (`PM04`). | Reporte semestral de productos I+D+i y semilleros de la Escuela; actas de proyección social/convenios; seguimiento retención (`/carga`). | **KGI-CO-03:** % de docentes con horas sustantivas que entregan producto verificado + tasa de retención de cohorte. | `>= 90 %` | Impacta `SGI-INV-01`, `SGI-EXT-01`, `SGI-PER-01`, Ac. 01/2025 Factores 6, 7, 8 y 9, PDI-P3 y PDI-P4. |
| **4. Crecimiento, Matrículas y Atención PQRS (15 %)** | Cargar lotes de matrícula Presencial/Virtual; apoyar admisiones y mercadeo; responder PQRS y atención estudiantil en término. | Lotes CSV seudonomizados en `/matriculas`; informe de admisiones/visitas; matriz de cierre oportuno de PQRS (`/carga`). | **KGI-CO-04:** % de cumplimiento de meta de matrícula del programa + % de PQRS resueltas en término. | `>= 90 %` | Impacta `PDI-01`, `PDI-02` (ruta 5.000 → 300.000), Ac. 01/2025 Factor 2 y ISO 9001 §8.2. |
| **5. Acreditación, Registro Calificado, F-SIAC-03 y SG-SST (20 %)** | Cargar evidencias de las 9 condiciones Dec. 1330 y 12 factores Ac. 01/2025; cerrar acciones `F-SIAC-03`; reportar riesgos SST y cumplir Ley 1581. | Evidencias aprobadas por Calidad en `/carga`; avance trimestral `F-SIAC-03` en `/siac-sgi`; soportes SST. | **KGI-CO-05:** % de evidencias cargadas a tiempo y aprobadas + % de cierre de planes `F-SIAC-03` del programa. | `>= 90 %` | Impacta `PDI-03`, `PDI-06`, `SIAC-F12-*`, Dec. 1330 Cond. Inst. 3 y Ac. 01/2025 Factor 12. |

> **Fórmula del Índice de Desempeño del Coordinador (IDC):**  
> `IDC = 0.25(KGI-CO-01) + 0.20(KGI-CO-02) + 0.20(KGI-CO-03) + 0.15(KGI-CO-04) + 0.20(KGI-CO-05)`  
> **Semáforo:** Verde `>= 90 %` (Gestión Sobresaliente) · Amarillo `70–89,9 %` (Requiere Plan de Acción) · Rojo `< 70 %` (Intervención Inmediata de Vicerrectoría y Calidad).

---

## 3. Matriz Completa de Cargos del Organigrama (Funciones, Entregables e Indicadores)

| Cargo / Dependencia del Organigrama | Reporta a | Proceso / Rol ERP | Funciones y Actividades Principales | Entregables Obligatorios en ERP | Indicadores de Gestión del Cargo (KGI) e Impacto |
|---|---|---|---|---|---|
| **Rectoría General** | Asamblea / Consejo Superior | `PE01` · `rectoria` | Direccionamiento estratégico, Revisión por la Dirección (ISO 9001 §9.3), representación ante MEN/CESU, liderazgo de transición a Corporación Universitaria y Maestrías. | Actas de Consejo Superior y Revisión por la Dirección; expediente de cambio de carácter académico (`/carga`). | **KGI-RG-01:** % de cumplimiento global del PDI 2025–2030 y avance de transición institucional (`PDI-01`..`PDI-06`, Ac. 01 F1 y F11). |
| **Dirección de Planeación y Calidad** | Rectoría General | `PE01`/`PE02` · `planeacion_pdi` y `calidad_siac_sgi` | Despliegue en cascada PDI 2025–2030; auditoría/aprobación de evidencias SIAC-SGI; administración de planes `F-SIAC-03`; seguimiento a Registros Calificados, Acreditación Alta Calidad y normas ISO 9001/14001:2026. | Cascada PDI actualizada; matriz de brechas Ac. 01/2025; informes de autoevaluación y auditoría interna (`/siac-sgi`, `/carga`). | **KGI-PC-01:** % de cierre de brechas Ac. 01/2025 y planes `F-SIAC-03`; % de eficacia del SGI (`SIAC-F12-*`, `SGI-CAL-*`, Dec. 1330 Cond. Inst. 3). |
| **Vicerrectoría Académica** | Rectoría General | `PM01`/`PA01` · `vicerrectoria_academica` | Gobierno académico de las 3 Escuelas, Posgrados, Bienestar, Investigación, Relacionamiento y Recursos Digitales; aprobación de oferta y corridas OR-Tools; evaluación del desempeño de coordinadores y planta docente. | Corridas oficiales OR-Tools (`/oferta`); informes de gestión académica de Escuelas; consolidado de evaluación y cualificación docente (`/carga`). | **KGI-VA-01:** Promedio IDC de las 3 Escuelas y Posgrados; % de planta docente con Maestría/Doctorado (`SIAC-F03-*`, `SIAC-F05-*`, PDI-P2). |
| **Coordinación de Posgrados** | Vicerrectoría Académica | `PM01` · `coordinacion_programa` | Operación y aseguramiento de calidad de las 6 Especializaciones vigentes y diseño/radicación de nuevas **Maestrías** bajo ruta Corporación Universitaria. | Oferta y horarios posgrado; documentos maestros de Maestrías; evidencias Dec. 1330 y Ac. 01/2025 (`/carga`, `/oferta`). | **KGI-POS-01:** % de cumplimiento de matrícula posgradual + hitos cumplidos de radicación de Maestrías (`PDI-03`, Dec. 1330). |
| **Dirección de Bienestar Institucional** | Vicerrectoría Académica | `PM04` · `bienestar` | Ejecución del modelo de bienestar integral (Presencial/Virtual) y operación de **SAT-V 2026** (24 estrategias, 6 dimensiones) para retención y graduación oportuna. | Reportes agregados `SAT-V` sin PII; evidencias de cobertura de bienestar y tasa de retención conciliada (`DISC-03`) en `/carga`. | **KGI-BIE-01:** Tasa de retención intersemestral (`>= 92 %`) y cobertura de atención preventiva SAT-V (`SGI-PER-01`, `SGI-BIE-01`, Ac. 01 F6 y F9). |
| **Coordinación de Relacionamiento Externo (N e I)** | Vicerrectoría Académica | `PM03` · `extension_proyeccion` | Gestión de convenios nacionales e internacionales, prácticas, educación continua, movilidad y operación del Observatorio de Egresados. | Convenios activos firmados; actas de impacto social; informes de empleabilidad y movilidad (`/carga`). | **KGI-REX-01:** # de convenios activos ejecutados + tasa de empleabilidad/seguimiento de egresados (`SGI-EXT-01`, `SGI-MOV-01`, Ac. 01 F4 y F7). |
| **Coordinación de Investigaciones** | Vicerrectoría Académica | `PM02` · `investigacion` | Dirección del grupo `COLLEGIUM`, semilleros (`IDEPI`, `SAIF`, `GESTONOVA`), proyectos integradores y producción I+D+i necesaria para Alta Calidad y Maestrías. | Portafolio I+D+i; certificados de productos avalados; informe de cumplimiento de horas de investigación docente (`/carga`). | **KGI-INV-01:** # de productos I+D+i avalados por periodo y % de docentes con horas de investigación cumpliendo meta (`SGI-INV-01`, Ac. 01 F8, PDI-P3). |
| **Coordinación de Recursos Tecnológicos y Digitales** | Vicerrectoría Académica | `PA02`/`PM01` · `admin` / `vicerrectoria_academica` | Administración pedagógica/técnica de Moodle/LMS, virtualización de cursos (conciliando `DISC-04`), recursos bibliográficos y ambientes digitales para escalar a 300.000 estudiantes. | Reporte de disponibilidad LMS (`>= 99,5 %`), avance de virtualización de asignaturas y uso de recursos digitales (`/carga`). | **KGI-RTD-01:** Uptime LMS/medios educativos + % de cursos virtuales con estándar de calidad (`SGI-TIC-01`, Ac. 01 F10, Dec. 1330 Cond. Prog. 8–9). |
| **Coordinación Administrativa y Financiera** | Rectoría General | `PA05` · `planeacion_pdi` | Dirección de Finanzas, Mercadeo e Infraestructura Física/TI; control de los **14 centros de costos** y sostenibilidad financiera hacia 2030. | Ejecución presupuestal consolidada; disponibilidades para `F-SIAC-03`; informe de sostenibilidad financiera (`/carga`). | **KGI-CAF-01:** % de ejecución presupuestal eficiente y cobertura financiera de planes de mejora (`SGI-FIN-*`, Ac. 01 F11, Dec. 1330 Cond. Inst. 6). |
| **Oficina Infraestructura Física y Tecnológica** | Coord. Admin. y Financiera | `PA02`/`PA03` · `admin` / `calidad_siac_sgi` | Mantenimiento de campus, aulas, laboratorios, redes, backups, ciberseguridad y gestión ambiental (PGIR/RESPEL ISO 14001:2026). | Plan de mantenimiento ejecutado; inventario de capacidad de aulas; reportes ambientales y backups (`/carga`). | **KGI-IFT-01:** % de cumplimiento de plan de mantenimiento físico/TI + indicadores ambientales ISO 14001 (`SGI-AMB-*`, Ac. 01 F10). |
| **Oficina de Mercadeo y Publicidad** | Coord. Admin. y Financiera | `PA05`/`PM01` · `planeacion_pdi` | Posicionamiento institucional, campañas de atracción presencial y virtual alineadas con las Escuelas para escalar **5.000 (2027) → 300.000 (2030)**. | Informes de conversión de aspirantes a matriculados por programa y modalidad (`/carga`). | **KGI-MER-01:** Tasa de conversión y cumplimiento de meta de estudiantes nuevos por periodo (`PDI-01`, `PDI-02`). |
| **Oficina Financiera** | Coord. Admin. y Financiera | `PA05` · `planeacion_pdi` | Contabilidad, tesorería, cartera, facturación, ejecución por los 14 centros de costos y soporte a Revisoría Fiscal. | Estados financieros periódicos; conciliación presupuestal por centro de costos y soporte de tarifas (`/carga`). | **KGI-FIN-01:** Índice de liquidez/sostenibilidad y oportunidad en cierres financieros (`SGI-FIN-*`, Dec. 1330 Cond. Inst. 6). |
| **Secretaría General** | Rectoría General | `PE01`/`PA01` · `rectoria` / `admin` | Custodia de actas de órganos colegiados, títulos y normatividad; gobierno de **Habeas Data (Ley 1581/2012, canal `s.general@tecnologicadeloriente.edu.co`)**; supervisión de Jurídica, Registro y Control, Talento Humano y SG-SST. | Resoluciones y actas oficiales; informe de atención de solicitudes ARCO y cumplimiento legal (`/auditoria`, `/carga`). | **KGI-SG-01:** 100 % de solicitudes ARCO respondidas en término legal + oportunidad en expedición de actos académicos (`audit_logs`, Ley 1581). |
| **Coordinación de Seguridad y Salud en el Trabajo** | Secretaría General | `PA03` · `calidad_siac_sgi` | Operación del SG-SST (**Decreto 1072/2015**, **Resolución 0312/2019 — 60 estándares mínimos**, **ISO 45001:2018**), COPASST, investigación de incidentes (Res. 1401/2007) y matriz IPERC. | Autoevaluación PHVA Res. 0312 (`/siac-sgi`); matriz IPERC; actas COPASST y reportes de accidentalidad (`/carga`). | **KGI-SST-01:** Puntaje de estándares mínimos Res. 0312 (`>= 85 %`) y tasa de accidentalidad (`SGI-SST-*`, ISO 45001). |
| **Registro y Control** | Secretaría General | `PM01` · `vicerrectoria_academica` | Administración de expedientes estudiantiles en SIGA, matrículas oficiales, reportes **SNIES** (conciliando `DISC-01`), calificaciones y grados. | Reportes SNIES radicados; consolidado oficial de matrícula y graduados por programa (`/matriculas`, `/carga`). | **KGI-RC-01:** 100 % de reportes SNIES oportunos sin glosas + conciliación exacta de matrícula (`PDI-01`, Ac. 01 F2 y F6). |
| **Oficina Jurídica** | Secretaría General | `PA01`/`PA04` · `admin` | Revisión de contratos laborales/proveedores, convenios, estatutos, reglamentos y defensa jurídica institucional. | Conceptos jurídicos; contratos y convenios revisados; matriz de requisitos legales actualizada (`/carga`). | **KGI-JUR-01:** % de cumplimiento de matriz legal y oportunidad en revisión de convenios/contratos (ISO 9001/14001/45001 §6.1.3). |
| **Oficina de Talento Humano** | Oficina Jurídica / Secretaría General | `PA01` · `vicerrectoria_academica` / `admin` | Vinculación laboral (`TC`/`MT`/Cátedra), administración de fichas de cargo, nómina, plan de capacitación y conciliación de planta docente (`DISC-02`). | Planta de personal y docentes certificada; fichas de cargo actualizadas; actas de capacitación (`/carga`). | **KGI-TH-01:** % de cobertura oportuna de planta docente con perfil requerido + cumplimiento del plan de capacitación (`SIAC-F03-*`, ISO 9001 §7.2). |
