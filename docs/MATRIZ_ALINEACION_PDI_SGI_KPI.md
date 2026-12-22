# Matriz de Alineación Estratégica: Plan de Desarrollo 2025–2030 ↔ Procesos ↔ Entregables ↔ KPIs ↔ SGI/SIAC

Esta matriz garantiza trazabilidad completa entre los **5 Pilares del Plan de Desarrollo 2025–2030**, los **11 procesos institucionales**, los **entregables obligatorios cargados en el ERP**, los **48 KPIs del catálogo oficial (`docs/KPI_CATALOG.json`)** y los requisitos de calidad vigentes.

---

## 1. Alineación de Pilares PDI 2025–2030 con Procesos, Entregables e Indicadores

| Pilar PDI 2025–2030 | Objetivo y Meta Clave (2027 → 2030) | Procesos Responsables | Entregables Obligatorios en ERP | KPIs Vinculados en ERP (`kpi_definitions`) | Requisitos SIAC / SGI Cubiertos |
|---|---|---|---|---|---|
| **PDI-P1 · Crecimiento y Cobertura Nacional/Virtual** | Alcanzar **5.000 estudiantes en 2027** y **300.000 estudiantes en 2030** en modalidades Presencial y Virtual. | `PE01`, `PM01` (16 programas + 3 en trámite), `PA02`, `PA05` | Lotes de matrícula Presencial/Virtual (`/matriculas`), oferta académica y horarios OR-Tools (`/oferta`), reportes de capacidad LMS y sostenibilidad financiera (14 centros). | `PDI-01` (Matrícula total 2027/2030), `PDI-02` (Crecimiento modalidad virtual), `SGI-ADM-01`, `SGI-TIC-01` | Decreto 1330 (Cond. Inst. 6, Prog. 4 y 9) · Acuerdo 01/2025 (F2, F10) · ISO 9001:2026 §7.1 |
| **PDI-P2 · Excelencia Académica y Transición a Corporación Universitaria + Maestrías** | Obtener cambio de carácter a **Corporación Universitaria Tecnológica del Oriente** y registro calificado de primeras **Maestrías**. | `PE01`, `PE02`, `PM01`, `PA01` | Expediente institucional de cambio de carácter, planes de estudio y microcurrículos (RAPs), cuadro de planta y formación docente (`TC`/`MT` con Maestría/Doctorado), actas de Comité Curricular. | `PDI-03` (Avance ruta Corporación Universitaria y Maestrías), `SGI-CUR-01`, `SIAC-F03-*`, `SIAC-F05-*` | Ley 30/1992 · Decreto 1330 (Cond. Prog. 1–4, 7) · Acuerdo 01/2025 (F1, F3, F5) · ISO 9001:2026 §8.3, §8.5 |
| **PDI-P3 · Investigación, Innovación y Creación (I+D+i)** | Consolidar el grupo `COLLEGIUM`, escalar semilleros (`IDEPI`, `SAIF`, `GESTONOVA`) y elevar productos avalados para soportar Maestrías. | `PM02`, `PM01` (coordinaciones garantizan horas docentes), `PA05` | Plan de carga docente con horas de investigación asignadas (`10 h/sem` ref. TC), portafolio de proyectos integradores, productos Minciencias y actas de semilleros. | `PDI-04` (Producción I+D+i), `SGI-INV-01`, `SIAC-F08-*` | Decreto 1330 (Cond. Prog. 5) · Acuerdo 01/2025 (F8) · ISO 9001:2026 §8.1 |
| **PDI-P4 · Impacto Regional, Proyección Social y Permanencia** | Fortalecer convenios con sector externo, empleabilidad de egresados y retención estudiantil mediante `SAT-V 2026`. | `PM03`, `PM04`, `PM01` | Convenios vigentes y actas de proyección social docente (`4 h/sem` ref. TC), informes del Observatorio de Egresados, reportes agregados `SAT-V 2026` sin PII y planes de retención por cohorte. | `PDI-05` (Permanencia y graduación), `SGI-EXT-01`, `SGI-MOV-01`, `SGI-PER-01`, `SGI-BIE-01`, `SIAC-F04-*`, `SIAC-F06-*`, `SIAC-F07-*`, `SIAC-F09-*` | Decreto 1330 (Cond. Inst. 4 y 5, Prog. 6) · Acuerdo 01/2025 (F4, F6, F7, F9) · Ley 1581/2012 |
| **PDI-P5 · Gobierno Inteligente, Calidad SIAC y Sistema Integrado de Gestión (SGI)** | Mantener certificación integrada ISO, cumplimiento `>= 85 %` en SG-SST (60 estándares Res. 0312) y cierre de brechas Acuerdo 01/2025 (SST y LEI). | `PE02`, `PA03`, `PA04`, `PA02`, `PA05` | Autoevaluación Res. 0312/2019 (`/siac-sgi`), planes de mejoramiento `F-SIAC-03` con presupuesto asignado, auditorías internas ISO 9001/14001:2026 y 45001:2018, matriz IPERC, PGIR y bitácora `audit_logs` SHA-256. | `PDI-06` (Madurez SIAC-SGI), `SGI-CAL-*`, `SGI-AMB-*`, `SGI-SST-*`, `SIAC-F11-*`, `SIAC-F12-*` | Acuerdo 01/2025 (F11, F12) · Decreto 1330 (Cond. Inst. 2 y 3) · ISO 9001:2026 · ISO 14001:2026 · ISO 45001:2018 · Decreto 1072/2015 · Res. 0312/2019 |

---

## 2. Reglas de Semáforo y Conciliación Documental en el ERP

- **Semáforo automático en `kpi_snapshots` (PostgreSQL Trigger):**
  - **Verde (`>= 90 %`):** cumplimiento en meta; evidencia verificada.
  - **Amarillo (`70 % – 89,9 %`):** en seguimiento; requiere plan de acción preventivo.
  - **Rojo (`< 70 %`):** estado crítico; exige apertura o actualización inmediata de acción en **F-SIAC-03** (`/siac-sgi`) con responsable, fecha y centro de costos.
  - **Sin dato cargado:** el indicador aún no tiene medición registrada en el periodo activo (prohibido rellenar con cifras ficticias).
- **Discrepancias documentales bajo conciliación transparente:** `DISC-01` (matrícula 664 vs. 1.106), `DISC-02` (planta docente 45 vs. 54), `DISC-03` (retención 95 % vs. 91,59 %) y `DISC-04` (virtualización Marketing Digital 43,8 % vs. 100 %). Cada responsable de proceso debe cargar la fuente oficial definitiva para cerrarlas con soporte auditable en el ERP.
