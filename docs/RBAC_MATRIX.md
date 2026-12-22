# Matriz RBAC y Modelo de Credenciales por Proceso y Programa

Decisión aprobada (ADR-003 y ADR-007): **9 roles institucionales**, **8 cuentas de procesos transversales/directivos**, **1 cuenta de Coordinación General de Programas** y **16 cuentas de Coordinación por Programa Académico vigente** (25 cuentas iniciales en total; escalable sin cambios de esquema a los 3 programas en trámite y futuras Maestrías).

> **Política de contraseñas:** en el repositorio **nunca** se guardan contraseñas en texto plano. En la Fase 4 se generarán contraseñas aleatorias únicas de 18 caracteres, se almacenarán solo como hashes **Argon2id** en la base de datos y se entregarán al administrador en el chat + archivo local ignorado por Git (`credentials_initial_local.md`), con `must_change_password = true` obligatorio en el primer ingreso.

## 1. Matriz de permisos por rol (PostgreSQL RLS + FastAPI)

| Rol (`role_code`) | Dashboard Ejecutivo (`kpi_snapshots`) | Carga KPIs y Evidencias (`metric_measurements`, `evidence_submissions`) | Oferta y Motor OR-Tools (`timetable_*`) | Planes de mejora (`improvement_plans`) | Investigación / Extensión / Bienestar | Usuarios y Auditoría (`users`, `audit_logs`) |
|---|---|---|---|---|---|---|
| `admin` | Lectura total | Lectura / configuración de metas | Administración técnica | Lectura | Lectura agregada | CRUD usuarios + lectura `audit_logs` (sin UPDATE/DELETE) |
| `rectoria` | Lectura total + filtros ejecutivos | Carga KPIs `PE01` + aprobación estratégica | Lectura | Lectura y aprobación | Lectura agregada | Lectura `audit_logs` |
| `vicerrectoria_academica` | Lectura total | Carga KPIs `PM01`/`PA01` + aprobación evidencias de programa | Ejecución y aprobación de horarios OR-Tools | Lectura / seguimiento académico | Lectura agregada | — |
| `planeacion_pdi` | Lectura total | Carga KPIs `PDI-2030` y presupuesto 14 centros | Lectura | Creación / seguimiento trimestral | Lectura agregada | — |
| `calidad_siac_sgi` | Lectura total | Carga KPIs `SGI-*`, `SIAC-*`, ISO/SST/Res. 0312 + validación evidencias | Lectura | CRUD completo (`F-SIAC-03`) | Lectura | Lectura `audit_logs` de evidencias |
| `coordinacion_programa` | Lectura total (KPIs propios destacados) | **CRUD solo sobre su(s) `program_id`** en `user_program_scopes` | Solicitud de grupos y vista de horarios propios | Acciones de su `program_id` | Lectura agregada de su programa | — |
| `investigacion` | Lectura total | Carga KPIs `PM02` (`SIAC-F08-*`, `SGI-INV-01`) | Consulta de horas de investigación docente | Acciones de `PM02` | CRUD `COLLEGIUM`, semilleros, productos I+D+i | — |
| `extension_proyeccion` | Lectura total | Carga KPIs `PM03` (`SIAC-F07-*`, `SGI-EXT-01`, `SGI-MOV-01`) | Consulta de horas de extensión docente | Acciones de `PM03` | CRUD convenios, educación continua, egresados | — |
| `bienestar` | Lectura total | Carga KPIs `PM04` (`SGI-PER-01`, `SGI-BIE-01`, `SIAC-F06-02`) | Consulta carga bienestar | Acciones de `PM04` | CRUD estrategias SAT-V (agregados sin exponer PII en Realtime) | — |

## 2. Cuentas iniciales planificadas (25 cuentas)

### A. Procesos transversales y dirección (9 cuentas)
| # | Usuario / Correo institucional propuesto | Rol (`role_code`) | Alcance RLS |
|---|---|---|---|
| 1 | `admin@erp.tecnologicadeloriente.edu.co` | `admin` | Global (administración) |
| 2 | `rectoria@erp.tecnologicadeloriente.edu.co` | `rectoria` | Proceso `PE01` (dirección) |
| 3 | `vicerrectoria@erp.tecnologicadeloriente.edu.co` | `vicerrectoria_academica` | Procesos `PM01`, `PA01` (todos los programas) |
| 4 | `planeacion@erp.tecnologicadeloriente.edu.co` | `planeacion_pdi` | `PE01` (PDI 2027–2030) y `PA05` (14 centros de costos) |
| 5 | `calidad.siac@erp.tecnologicadeloriente.edu.co` | `calidad_siac_sgi` | `PE02`, `PA03`, `PA04` (SIAC, Dec. 1330, Ac. 01/2025, ISO/SST) |
| 6 | `coordinacion.general@erp.tecnologicadeloriente.edu.co` | `coordinacion_programa` | Multi-alcance (16 programas) |
| 7 | `investigacion@erp.tecnologicadeloriente.edu.co` | `investigacion` | `PM02` (`COLLEGIUM`, IDEPI, SAIF, GESTONOVA) |
| 8 | `extension@erp.tecnologicadeloriente.edu.co` | `extension_proyeccion` | `PM03` (convenios, egresados, movilidad) |
| 9 | `bienestar@erp.tecnologicadeloriente.edu.co` | `bienestar` | `PM04` (permanencia, SAT-V 2026) |

### B. Coordinaciones por programa académico vigente (16 cuentas reales)
| # | Correo institucional propuesto | Programa (`programs_catalog.json`) | Nivel | Modalidad | SNIES |
|---|---|---|---|---|---|
| 10 | `coord.admin-pres@erp.tecnologicadeloriente.edu.co` | Administración de Empresas | Profesional | Presencial | `108445` |
| 11 | `coord.admin-virt@erp.tecnologicadeloriente.edu.co` | Administración de Empresas - Virtual | Profesional | Virtual | `115833` |
| 12 | `coord.derecho-virt@erp.tecnologicadeloriente.edu.co` | Derecho - Virtual | Profesional | Virtual | `119385` |
| 13 | `coord.esp-proyectos-pres@erp.tecnologicadeloriente.edu.co` | Especialización en Gerencia de Proyectos | Especialización | Presencial | `103745` |
| 14 | `coord.esp-proyectos-virt@erp.tecnologicadeloriente.edu.co` | Especialización en Gerencia de Proyectos Virtual | Especialización | Virtual | `118858` |
| 15 | `coord.esp-riesgo-sst-pres@erp.tecnologicadeloriente.edu.co` | Especialización en Gerencia Integral del Riesgo, SST | Especialización | Presencial | `110536` |
| 16 | `coord.esp-innovacion-virt@erp.tecnologicadeloriente.edu.co` | Especialización en Innovación Educativa en Entornos Virtuales | Especialización | Virtual | *Pendiente web* |
| 17 | `coord.esp-bi-datos-virt@erp.tecnologicadeloriente.edu.co` | Especialización en Inteligencia de Negocios y Analítica de Datos | Especialización | Virtual | `118755` |
| 18 | `coord.esp-sst-virt@erp.tecnologicadeloriente.edu.co` | Especialización en Seguridad y Salud en el Trabajo - Virtual | Especialización | Virtual | `118070` |
| 19 | `coord.ing-software-virt@erp.tecnologicadeloriente.edu.co` | Ingeniería de Software - Virtual | Profesional | Virtual | `118074` |
| 20 | `coord.ing-industrial-virt@erp.tecnologicadeloriente.edu.co` | Ingeniería Industrial - Virtual | Profesional | Virtual | *Pendiente web* |
| 21 | `coord.lei-pres@erp.tecnologicadeloriente.edu.co` | Licenciatura en Educación Infantil | Licenciatura | Presencial | `116357` |
| 22 | `coord.lei-virt@erp.tecnologicadeloriente.edu.co` | Licenciatura en Educación Infantil - Virtual | Licenciatura | Virtual | `115854` |
| 23 | `coord.sst-pres@erp.tecnologicadeloriente.edu.co` | Seguridad y Salud en el Trabajo | Profesional | Presencial | `106177` |
| 24 | `coord.sst-virt@erp.tecnologicadeloriente.edu.co` | Seguridad y Salud en el Trabajo - Virtual | Profesional | Virtual | `118713` |
| 25 | `coord.tec-higiene-sst@erp.tecnologicadeloriente.edu.co` | Técnico Profesional en Higiene y Seguridad en el Trabajo | Técnico Prof. | Presencial | `103527` |

*(Los programas en trámite —Trabajo Social Virtual, Marketing Digital RU y Esp. Pedagogía y Didácticas Específicas— se crearán como filas en `programs` con estado `en_tramite` y recibirán cuenta en `user_program_scopes` cuando obtengan Registro Calificado).*
