import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookMarked,
  CheckSquare,
  ClipboardList,
  Download,
  FileText,
  Layers,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useAuth } from '../context/AuthContext'
import { COORDINATOR_PACKS, MASTER_MANUAL_DOC } from '../data/qualityDocs'

interface ProcessGuide {
  code: string
  name: string
  category: 'Estratégico' | 'Misional' | 'Apoyo'
  roles: string
  frequency: string
  entries: string[]
  functions: string[]
  deliverables: string[]
  erpSteps: string[]
  kpis: string
  targetRoute: string
  targetLabel: string
}

const PROCESS_GUIDES: ProcessGuide[] = [
  {
    code: 'PM01',
    name: 'Gestión Académica, Curricular y Coordinación de Programas',
    category: 'Misional',
    roles: 'coordinacion_programa (16 programas) · vicerrectoria_academica',
    frequency: 'Por corte de matrícula (N1–N6), mensual y semestral',
    entries: [
      'Planes de estudio, créditos (Presencial 1:2, Virtual 1:3 + 1 h sincrónica) y resultados de aprendizaje (RAP)',
      'Base de estudiantes matriculados por programa y modalidad',
      'Planta y perfiles docentes (TC 40 h/sem, MT 20 h/sem) y disponibilidad de aulas/salas virtuales',
    ],
    functions: [
      'Proyectar la oferta académica semestral (horarios, aulas, grupos máx. 70 estudiantes) en el motor OR-Tools CP-SAT',
      'Garantizar el balance de carga docente: docencia directa, investigación (PM02) y proyección social (PM03) bajo Decreto 1330 y Acuerdo 01/2025',
      'Ejecutar estrategias curriculares del programa (syllabus, RAPs, Saber Pro/TyT) y cierre de planes F-SIAC-03',
    ],
    deliverables: [
      'Programación académica sin choques y cuadro de distribución docente (Docencia / Investigación / Extensión)',
      'Lotes de matrícula Presencial/Virtual seudonomizados (SHA-256)',
      'Actas de Comité Curricular, microcurrículos actualizados y soportes de las 9 condiciones Decreto 1330',
    ],
    erpSteps: [
      '1. En /matriculas importa el lote CSV Presencial/Virtual de tu programa.',
      '2. En /oferta proyecta grupos (<= 70 est.) y valida límites TC (30/22 h) y MT (14/12 h).',
      '3. En /carga sube evidencias PDF/XLSX (SHA-256) y registra mediciones de KPIs de tu programa.',
    ],
    kpis: 'SGI-CUR-01, SIAC-F02-*, SIAC-F03-*, SIAC-F05-*, PDI-01..03',
    targetRoute: '/oferta',
    targetLabel: 'Ir a Oferta y Horarios',
  },
  {
    code: 'PE01',
    name: 'Dirección Estratégica y Planeación Institucional (PDI 2025–2030)',
    category: 'Estratégico',
    roles: 'rectoria · planeacion_pdi',
    frequency: 'Trimestral y semestral',
    entries: [
      'PEI, Plan de Desarrollo 2025–2030 y metas 5.000 (2027) → 300.000 estudiantes (2030)',
      'Dashboard Ejecutivo en Tiempo Real e informes de auditoría SIAC-SGI',
    ],
    functions: [
      'Desplegar en cascada pilares, objetivos, metas por escuela/programa y actividades del PDI',
      'Liderar la transición a Corporación Universitaria Tecnológica del Oriente y oferta de Maestrías',
      'Ejecutar Revisión por la Dirección (ISO 9001:2026 §9.3) y aprobar presupuestos estratégicos',
    ],
    deliverables: [
      'Cascada PDI 2025–2030 actualizada en BD',
      'Actas de Revisión por la Dirección y Consejo Superior (PDF SHA-256)',
      'Expediente institucional de cambio de carácter académico y Maestrías',
    ],
    erpSteps: [
      '1. Revisa el avance en vivo en /dashboard y las brechas en /siac-sgi (pestaña Cascada PDI).',
      '2. Carga actas directivas y mediciones PDI-01..06 en /carga.',
    ],
    kpis: 'PDI-01 a PDI-06, SIAC-F01-*, SIAC-F11-*',
    targetRoute: '/siac-sgi',
    targetLabel: 'Ver Cascada PDI 2025–2030',
  },
  {
    code: 'PE02',
    name: 'Gestión de la Calidad, Autoevaluación y SGI (SIAC-SGI)',
    category: 'Estratégico',
    roles: 'calidad_siac_sgi',
    frequency: 'Continua y mensual',
    entries: [
      'Evidencias y mediciones cargadas por todos los procesos y 16 coordinaciones',
      'Encuestas de percepción (148 ítems Acuerdo 01/2025) y normas ISO 9001/14001:2026, 45001:2018',
    ],
    functions: [
      'Auditar, aprobar o devolver evidencias documentales cargadas en el Portal de Carga',
      'Consolidar brechas del Acuerdo 01/2025 (12 factores) y Decreto 1330/2019',
      'Administrar los Planes de Mejoramiento F-SIAC-03 y auditorías internas integradas',
    ],
    deliverables: [
      'Informes de autoevaluación para Registro Calificado y Acreditación Alta Calidad',
      'Matriz F-SIAC-03 con seguimiento de cierre y evidencias aprobadas',
    ],
    erpSteps: [
      '1. Revisa y valida evidencias en /carga.',
      '2. Actualiza planes F-SIAC-03 y brechas en /siac-sgi.',
      '3. Verifica trazabilidad criptográfica en /auditoria.',
    ],
    kpis: 'SIAC-F12-*, SGI-CAL-*, PDI-06',
    targetRoute: '/siac-sgi',
    targetLabel: 'Ir a Matriz SIAC-SGI',
  },
  {
    code: 'PM02',
    name: 'Investigación, Innovación y Creación (I+D+i)',
    category: 'Misional',
    roles: 'investigacion',
    frequency: 'Trimestral y semestral',
    entries: [
      'Horas de investigación asignadas a docentes desde PM01 (ref. 10 h/sem TC)',
      'Líneas institucionales, grupo COLLEGIUM y semilleros IDEPI, SAIF, GESTONOVA',
    ],
    functions: [
      'Verificar el cumplimiento efectivo de productos de investigación de docentes por programa',
      'Gestionar proyectos integradores, semilleros y categorización Minciencias para habilitar Maestrías',
    ],
    deliverables: [
      'Portafolio I+D+i, actas de semilleros y certificados de productos avalados (PDF SHA-256)',
      'Informe de cumplimiento de horas de investigación docente por programa',
    ],
    erpSteps: [
      '1. Entra a /carga, elige tu KPI de investigación (SGI-INV-* o SIAC-F08-*).',
      '2. Adjunta soportes de productos/semilleros y registra el avance numérico.',
    ],
    kpis: 'SGI-INV-01, SIAC-F08-*, PDI-04',
    targetRoute: '/carga',
    targetLabel: 'Cargar Evidencias I+D+i',
  },
  {
    code: 'PM03',
    name: 'Extensión, Relacionamiento y Proyección Social',
    category: 'Misional',
    roles: 'extension_proyeccion',
    frequency: 'Trimestral y semestral',
    entries: [
      'Horas de proyección social docente asignadas en PM01 (ref. 4 h/sem TC)',
      'Necesidades del sector productivo/social y base del Observatorio de Egresados',
    ],
    functions: [
      'Gestionar convenios, prácticas, consultoría, movilidad y educación continua',
      'Hacer seguimiento a empleabilidad e impacto de egresados (Factor 4 y Factor 7 CESU)',
    ],
    deliverables: [
      'Convenios activos, actas de impacto comunitario/empresarial y reportes de empleabilidad',
    ],
    erpSteps: [
      '1. En /carga selecciona KPIs SGI-EXT-*, SGI-MOV-* o SIAC-F07-*.',
      '2. Adjunta convenios/actas en PDF y registra beneficiarios o convenios ejecutados.',
    ],
    kpis: 'SGI-EXT-01, SGI-MOV-01, SIAC-F04-*, SIAC-F07-*',
    targetRoute: '/carga',
    targetLabel: 'Cargar Evidencias Extensión',
  },
  {
    code: 'PM04',
    name: 'Bienestar Integral y Permanencia Estudiantil (SAT-V)',
    category: 'Misional',
    roles: 'bienestar',
    frequency: 'Mensual y semestral',
    entries: [
      'Alertas tempranas SAT-V 2026 (24 estrategias en 6 dimensiones) y sábanas de matrícula/deserción',
    ],
    functions: [
      'Ejecutar estrategias de retención y graduación oportuna en modalidades Presencial y Virtual',
      'Reportar indicadores agregados SAT-V sin exponer PII (Ley 1581/2012)',
    ],
    deliverables: [
      'Reportes agregados SAT-V por programa, actas de cobertura de bienestar y tasa de retención conciliada (DISC-03)',
    ],
    erpSteps: [
      '1. En /carga selecciona SGI-PER-01, SGI-BIE-01 o SIAC-F06-*.',
      '2. Carga informes consolidados (sin datos sensibles) y actualiza las tasas de retención.',
    ],
    kpis: 'SGI-PER-01, SGI-BIE-01, SIAC-F06-*, SIAC-F09-*, PDI-05',
    targetRoute: '/carga',
    targetLabel: 'Cargar Evidencias Bienestar',
  },
  {
    code: 'PA01',
    name: 'Talento Humano y Desarrollo Docente',
    category: 'Apoyo',
    roles: 'vicerrectoria_academica · admin',
    frequency: 'Semestral',
    entries: ['Requerimientos de perfil docente de PM01 y plan de cualificación posgradual'],
    functions: [
      'Vincular docentes (TC/MT/Cátedra), verificar títulos y ejecutar evaluación docente 360°',
      'Conciliar la planta docente oficial (DISC-02) y elevar proporción de Maestría/Doctorado',
    ],
    deliverables: ['Planta docente certificada, resultados de evaluación y plan de capacitación'],
    erpSteps: ['1. Carga soportes de planta y cualificación en /carga asociados a Factor 3 y Condición 7.'],
    kpis: 'SIAC-F03-*, SGI-TH-*',
    targetRoute: '/carga',
    targetLabel: 'Ir al Portal de Carga',
  },
  {
    code: 'PA02',
    name: 'Infraestructura Tecnológica, Seguridad TI y Habeas Data',
    category: 'Apoyo',
    roles: 'admin',
    frequency: 'Mensual',
    entries: ['Demanda de plataforma LMS/ERP (5.000 → 300.000) y solicitudes ARCO'],
    functions: [
      'Administrar credenciales RBAC/RLS, respaldos, disponibilidad tecnológica y bitácora audit_logs SHA-256',
      'Atender solicitudes ARCO dentro de los términos de la Ley 1581/2012',
    ],
    deliverables: ['Reportes de uptime LMS/ERP, verificación de backups y cierre de solicitudes ARCO'],
    erpSteps: ['1. Revisa /auditoria mensualmente y carga reportes de disponibilidad en /carga.'],
    kpis: 'SGI-TIC-01, SIAC-F10-*',
    targetRoute: '/auditoria',
    targetLabel: 'Ir a Auditoría y Habeas Data',
  },
  {
    code: 'PA03',
    name: 'Infraestructura Física, Ambiental (ISO 14001:2026) y SG-SST (Res. 0312)',
    category: 'Apoyo',
    roles: 'calidad_siac_sgi',
    frequency: 'Trimestral y anual',
    entries: ['Matriz IPERC, plan anual SST, requisitos ISO 14001:2026, ISO 45001:2018 y Res. 0312/2019 (60 estándares)'],
    functions: [
      'Ejecutar la autoevaluación anual de los 60 estándares mínimos SG-SST (ciclo PHVA)',
      'Gestionar COPASST, Comité de Convivencia, mantenimiento físico y programas ambientales (PGIR/RESPEL)',
    ],
    deliverables: ['Autoevaluación Res. 0312/2019, matriz IPERC vigente, actas COPASST y reportes ambientales'],
    erpSteps: ['1. Actualiza estándares PHVA en /siac-sgi (pestaña SG-SST) y carga soportes en /carga.'],
    kpis: 'SGI-SST-*, SGI-AMB-*',
    targetRoute: '/siac-sgi',
    targetLabel: 'Ir a SG-SST y SGI',
  },
  {
    code: 'PA04',
    name: 'Compras y Adquisiciones HSEQ',
    category: 'Apoyo',
    roles: 'calidad_siac_sgi · planeacion_pdi',
    frequency: 'Semestral',
    entries: ['Requisiciones de laboratorios, bibliografía, TI y dotación SST'],
    functions: ['Evaluar proveedores críticos con criterios de calidad, ambiente y SST (ISO 9001 §8.4)'],
    deliverables: ['Matriz de evaluación de proveedores HSEQ y soportes de cumplimiento de contratistas'],
    erpSteps: ['1. Carga la evaluación semestral de proveedores en /carga.'],
    kpis: 'SGI-COM-*',
    targetRoute: '/carga',
    targetLabel: 'Ir al Portal de Carga',
  },
  {
    code: 'PA05',
    name: 'Gestión Administrativa y Financiera (14 Centros de Costos)',
    category: 'Apoyo',
    roles: 'planeacion_pdi · rectoria',
    frequency: 'Trimestral',
    entries: ['Proyecciones de matrícula, presupuesto de 14 centros de costos y planes F-SIAC-03'],
    functions: [
      'Controlar ejecución presupuestal por centro de costos y garantizar sostenibilidad hacia 2030',
      'Asignar y certificar recursos para investigación, bienestar, SG-SST y planes de mejora',
    ],
    deliverables: ['Informes de ejecución presupuestal y disponibilidad financiera para F-SIAC-03'],
    erpSteps: ['1. Carga ejecución presupuestal en /carga y valida presupuesto de planes en /siac-sgi.'],
    kpis: 'SGI-FIN-*, SIAC-F11-*',
    targetRoute: '/carga',
    targetLabel: 'Ir al Portal de Carga',
  },
]

export function ProcedimientosPage() {
  const { user } = useAuth()
  const [filterCat, setFilterCat] = useState<'Todos' | 'Estratégico' | 'Misional' | 'Apoyo'>('Todos')

  const filtered = useMemo(() => {
    if (filterCat === 'Todos') return PROCESS_GUIDES
    return PROCESS_GUIDES.filter((g) => g.category === filterCat)
  }, [filterCat])

  return (
    <AppShell
      title="Mapa de Procesos, Entregables y Procedimientos de Carga ERP"
      subtitle="Guía oficial por proceso (SIPOC + paso a paso de carga) alineada al PDI 2025–2030, SIAC y SGI"
    >
      {/* Centro Oficial de Descargas: Manual Maestro + 9 Paquetes de Coordinadores + 29 Procedimientos SIG */}
      <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#0f172a] p-5 text-white">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-md bg-[#f39200]/20 px-2.5 py-0.5 font-mono text-xs font-bold text-[#f39200]">
              {MASTER_MANUAL_DOC.code}
            </span>
            <h2 className="mt-2 font-display text-lg font-bold text-white">
              {MASTER_MANUAL_DOC.title}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Documento maestro institucional que consolida organigrama, matriz RACI, procesos SIPOC,
              guías por coordinación, cronograma de cumplimiento SIAC/SGI y formatos de entrega.
            </p>
          </div>
          <a
            href={MASTER_MANUAL_DOC.href}
            download
            className="inline-flex items-center gap-2 rounded-xl bg-[#f39200] px-4 py-2.5 text-xs font-bold text-[#0f172a] shadow-xs transition hover:bg-[#e08600]"
          >
            <Download className="h-4 w-4" />
            Descargar Manual Maestro (.docx)
          </a>
        </div>

        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#0f172a]">
                Paquetes Oficiales por Coordinación y Procedimientos SIG ({COORDINATOR_PACKS.length} dependencias)
              </h3>
              <p className="text-xs text-[#475569]">
                Descarga la guía individual con acta de entrega y los procedimientos SIG controlados aplicables a cada coordinación.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {COORDINATOR_PACKS.map((pack) => (
              <div
                key={pack.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-amber-300 hover:bg-white"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[#0f172a] px-2 py-0.5 font-mono text-[11px] font-bold text-[#f39200]">
                      {pack.process}
                    </span>
                    <span className="text-[11px] text-[#475569]">
                      Reporta a: <strong className="text-[#0f172a]">{pack.reportsTo}</strong>
                    </span>
                  </div>
                  <h4 className="mt-2 font-display text-sm font-bold text-[#0f172a]">
                    {pack.title}
                  </h4>

                  <a
                    href={pack.guiaHref}
                    download
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5 text-[#f39200]" />
                    Guía Individual + Acta (.docx)
                  </a>
                </div>

                <div className="mt-3 border-t border-slate-200/80 pt-3">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                    Procedimientos SIG ({pack.sigDocs.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {pack.sigDocs.map((doc) => (
                      <a
                        key={`${pack.id}-${doc.code}`}
                        href={doc.href}
                        download
                        title={doc.label}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-medium text-[#0f172a] transition hover:border-[#f39200] hover:bg-amber-50"
                      >
                        <FileText className="h-3 w-3 text-[#8a5100]" />
                        {doc.code}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2.5 text-xs text-[#475569]">
          <BookMarked className="h-4 w-4 text-[#8a5100]" />
          <span>
            Tu proceso asignado: <strong className="text-[#0f172a]">{user?.process_code ?? '—'}</strong> ·
            Rol: <strong className="text-[#0f172a]">{user?.role_code ?? '—'}</strong>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['Todos', 'Estratégico', 'Misional', 'Apoyo'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                filterCat === cat
                  ? 'bg-[#0f172a] text-white'
                  : 'border border-slate-200 bg-white text-[#475569] hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5">
        {filtered.map((proc) => (
          <article
            key={proc.code}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#0f172a] px-2 py-0.5 font-mono text-xs font-bold text-[#f39200]">
                    {proc.code}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                    {proc.category}
                  </span>
                  <span className="text-[11px] text-[#475569]">Frecuencia: {proc.frequency}</span>
                </div>
                <h2 className="mt-2 font-display text-lg font-bold text-[#0f172a]">{proc.name}</h2>
                <p className="text-xs text-[#475569]">
                  <strong>Responsable(s) ERP:</strong> {proc.roles} · <strong>KPIs:</strong>{' '}
                  <span className="font-mono">{proc.kpis}</span>
                </p>
              </div>
              <Link
                to={proc.targetRoute}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#f39200] px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#e08600]"
              >
                {proc.targetLabel} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4 text-xs">
              <div className="rounded-lg bg-slate-50 p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-[#0f172a]">
                  <Layers className="h-3.5 w-3.5 text-[#8a5100]" /> Entradas
                </p>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-[#475569]">
                  {proc.entries.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg bg-slate-50 p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-[#0f172a]">
                  <ClipboardList className="h-3.5 w-3.5 text-[#8a5100]" /> Funciones y Actividades
                </p>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-[#475569]">
                  {proc.functions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg bg-slate-50 p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-[#0f172a]">
                  <CheckSquare className="h-3.5 w-3.5 text-[#047857]" /> Salidas y Entregables
                </p>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-[#475569]">
                  {proc.deliverables.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3.5">
                <p className="font-bold text-[#8a5100]">Cómo cargar en el ERP</p>
                <ul className="mt-2 space-y-1.5 text-[#0f172a]">
                  {proc.erpSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  )
}
