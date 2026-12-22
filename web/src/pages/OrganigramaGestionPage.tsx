import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, Briefcase, CheckCircle2, FileCheck2, Target } from 'lucide-react'
import { AppShell } from '../components/AppShell'

interface CargoProfile {
  id: string
  cargo: string
  area: 'Dirección General' | 'Vicerrectoría Académica' | 'Administrativa y Financiera' | 'Secretaría General'
  reportsTo: string
  processCode: string
  erpRole: string
  functions: string[]
  deliverables: string[]
  kgiCode: string
  kgiName: string
  kgiTarget: string
  normativeImpact: string
  actionRoute: string
  actionLabel: string
}

const COORDINATOR_WEIGHTS = [
  { dim: 'Oferta Académica y Carga Docente (OR-Tools TC/MT)', kgi: 'KGI-CO-01', weight: '25 %', target: '>= 95 %', impact: 'Dec. 1330 Cond. 4 y 7 · Ac. 01 F3' },
  { dim: 'Currículo, Syllabus, RAPs y Evaluación Docente', kgi: 'KGI-CO-02', weight: '20 %', target: '>= 90 %', impact: 'SGI-CUR-01 · Dec. 1330 Cond. 3 · Ac. 01 F5' },
  { dim: 'Funciones Sustantivas (Investigación, Extensión, Bienestar)', kgi: 'KGI-CO-03', weight: '20 %', target: '>= 90 %', impact: 'SGI-INV/EXT/PER · Ac. 01 F6, F7, F8, F9' },
  { dim: 'Crecimiento, Matrículas Presencial/Virtual y PQRS', kgi: 'KGI-CO-04', weight: '15 %', target: '>= 90 %', impact: 'PDI-01/02 (5.000 → 300.000) · Ac. 01 F2' },
  { dim: 'Acreditación Alta Calidad, F-SIAC-03 y SG-SST', kgi: 'KGI-CO-05', weight: '20 %', target: '>= 90 %', impact: 'PDI-03/06 · Ac. 01 F12 · Res. 0312' },
]

const CARGOS: CargoProfile[] = [
  {
    id: 'coord-escuelas',
    cargo: 'Docente-Coordinador de Escuela / Programa (3 Escuelas + 16 Programas)',
    area: 'Vicerrectoría Académica',
    reportsTo: 'Vicerrectoría Académica',
    processCode: 'PM01',
    erpRole: 'coordinacion_programa',
    functions: [
      'Proyectar oferta académica (horarios, aulas, grupos <= 70) y balancear carga docente en docencia, investigación y proyección social (TC/MT)',
      'Revisar y actualizar contenidos programáticos y malla curricular para Consejo Académico; aplicar pruebas de tablero y analizar evaluación docente',
      'Apoyar admisiones, mercadeo, atención a estudiantes/PQRS, Registros Calificados, visitas MEN, autoevaluación Ac. 01/2025, F-SIAC-03 y SG-SST',
    ],
    deliverables: [
      'Corrida aprobada OR-Tools + cuadro de distribución docente (Docencia / Investigación / Extensión)',
      'Actas de Comité Curricular, syllabus con RAPs, informe de evaluación docente y cierre de PQRS',
      'Lotes CSV de matrícula seudonomizados (SHA-256) y evidencias Dec. 1330 / Ac. 01/2025 en /carga',
    ],
    kgiCode: 'IDC (KGI-CO-01..05)',
    kgiName: 'Índice de Desempeño del Coordinador (5 dimensiones ponderadas)',
    kgiTarget: '>= 90 %',
    normativeImpact: 'PDI-P1..P5 · Decreto 1330 (9 Cond. Prog.) · Acuerdo 01/2025 (12 Factores)',
    actionRoute: '/oferta',
    actionLabel: 'Gestionar Oferta y Carga',
  },
  {
    id: 'rectoria',
    cargo: 'Rectoría General',
    area: 'Dirección General',
    reportsTo: 'Asamblea General / Consejo Superior',
    processCode: 'PE01',
    erpRole: 'rectoria',
    functions: [
      'Direccionamiento estratégico y Revisión por la Dirección (ISO 9001:2026 §9.3)',
      'Representación ante MEN/CESU y liderazgo de la transición a Corporación Universitaria + Maestrías',
    ],
    deliverables: ['Actas de Consejo Superior y Revisión por la Dirección', 'Expediente institucional de cambio de carácter académico'],
    kgiCode: 'KGI-RG-01',
    kgiName: 'Cumplimiento global PDI 2025–2030 y avance de transición institucional',
    kgiTarget: '>= 90 %',
    normativeImpact: 'PDI-01..06 · Ac. 01/2025 F1 y F11 · ISO 9001 §5.1 y §9.3',
    actionRoute: '/dashboard',
    actionLabel: 'Ver Dashboard Ejecutivo',
  },
  {
    id: 'planeacion-calidad',
    cargo: 'Dirección de Planeación y Calidad',
    area: 'Dirección General',
    reportsTo: 'Rectoría General',
    processCode: 'PE01 / PE02',
    erpRole: 'planeacion_pdi · calidad_siac_sgi',
    functions: [
      'Desplegar y medir la cascada PDI 2025–2030 por Escuelas y Programas',
      'Auditar y aprobar evidencias SIAC-SGI, administrar F-SIAC-03 y liderar autoevaluación Dec. 1330 / Ac. 01/2025 e ISO',
    ],
    deliverables: ['Cascada PDI actualizada en BD', 'Matriz de brechas Ac. 01/2025, F-SIAC-03 e informes de auditoría interna'],
    kgiCode: 'KGI-PC-01',
    kgiName: '% de cierre de brechas Ac. 01/2025 y planes F-SIAC-03 + eficacia SGI',
    kgiTarget: '>= 90 %',
    normativeImpact: 'SIAC-F12-* · SGI-CAL-* · Dec. 1330 Cond. Inst. 3 · ISO 9001/14001:2026',
    actionRoute: '/siac-sgi',
    actionLabel: 'Abrir Matriz SIAC-SGI',
  },
  {
    id: 'vicerrectoria',
    cargo: 'Vicerrectoría Académica',
    area: 'Vicerrectoría Académica',
    reportsTo: 'Rectoría General',
    processCode: 'PM01 / PA01',
    erpRole: 'vicerrectoria_academica',
    functions: [
      'Dirigir las 3 Escuelas, Posgrados, Bienestar, Investigación, Relacionamiento y Recursos Digitales',
      'Ejecutar y aprobar la programación académica OR-Tools y evaluar el desempeño de coordinadores y docentes',
    ],
    deliverables: ['Corridas oficiales OR-Tools', 'Consolidado de IDC de Escuelas y evaluación/cualificación docente'],
    kgiCode: 'KGI-VA-01',
    kgiName: 'Promedio IDC de Escuelas + % planta docente con Maestría/Doctorado',
    kgiTarget: '>= 90 %',
    normativeImpact: 'SIAC-F03-* · SIAC-F05-* · PDI-P2 · Dec. 1330 Cond. Prog. 7',
    actionRoute: '/oferta',
    actionLabel: 'Ejecutar Motor OR-Tools',
  },
  {
    id: 'posgrados',
    cargo: 'Coordinación de Posgrados',
    area: 'Vicerrectoría Académica',
    reportsTo: 'Vicerrectoría Académica',
    processCode: 'PM01',
    erpRole: 'coordinacion_programa',
    functions: [
      'Asegurar calidad y crecimiento de las 6 Especializaciones vigentes (Presencial y Virtual)',
      'Estructurar y radicar las nuevas Maestrías bajo la ruta Corporación Universitaria Tecnológica del Oriente',
    ],
    deliverables: ['Oferta posgradual y documentos maestros de Maestrías', 'Evidencias Dec. 1330 de Especializaciones'],
    kgiCode: 'KGI-POS-01',
    kgiName: 'Cumplimiento matrícula posgrados + hitos de radicación de Maestrías',
    kgiTarget: '>= 90 %',
    normativeImpact: 'PDI-03 · Dec. 1330 · Ac. 01/2025 F5',
    actionRoute: '/carga',
    actionLabel: 'Cargar Soportes Posgrados',
  },
  {
    id: 'bienestar',
    cargo: 'Dirección de Bienestar Institucional',
    area: 'Vicerrectoría Académica',
    reportsTo: 'Vicerrectoría Académica',
    processCode: 'PM04',
    erpRole: 'bienestar',
    functions: [
      'Operar el sistema SAT-V 2026 (24 estrategias, 6 dimensiones) para permanencia y graduación oportuna',
      'Ejecutar programas de bienestar presencial y virtual reportando agregados sin PII (Ley 1581)',
    ],
    deliverables: ['Reportes agregados SAT-V sin PII', 'Informe de cobertura de bienestar y retención conciliada (DISC-03)'],
    kgiCode: 'KGI-BIE-01',
    kgiName: 'Tasa de retención intersemestral y cobertura de intervención SAT-V',
    kgiTarget: '>= 92 %',
    normativeImpact: 'SGI-PER-01 · SGI-BIE-01 · Ac. 01 F6 y F9 · Dec. 1330 Cond. Inst. 5',
    actionRoute: '/carga',
    actionLabel: 'Cargar Reporte SAT-V',
  },
  {
    id: 'relacionamiento',
    cargo: 'Coordinación de Relacionamiento Externo (N e I)',
    area: 'Vicerrectoría Académica',
    reportsTo: 'Vicerrectoría Académica',
    processCode: 'PM03',
    erpRole: 'extension_proyeccion',
    functions: [
      'Gestionar convenios nacionales e internacionales, prácticas, movilidad y educación continua',
      'Operar el Observatorio de Egresados y medir impacto de la proyección social por programa',
    ],
    deliverables: ['Convenios vigentes y actas de impacto', 'Informes de empleabilidad y movilidad'],
    kgiCode: 'KGI-REX-01',
    kgiName: 'Convenios activos ejecutados + tasa de seguimiento/empleabilidad egresados',
    kgiTarget: '>= 90 %',
    normativeImpact: 'SGI-EXT-01 · SGI-MOV-01 · Ac. 01 F4 y F7 · Dec. 1330 Cond. Inst. 4',
    actionRoute: '/carga',
    actionLabel: 'Cargar Evidencias Extensión',
  },
  {
    id: 'investigaciones',
    cargo: 'Coordinación de Investigaciones',
    area: 'Vicerrectoría Académica',
    reportsTo: 'Vicerrectoría Académica',
    processCode: 'PM02',
    erpRole: 'investigacion',
    functions: [
      'Dirigir el grupo COLLEGIUM, semilleros (IDEPI, SAIF, GESTONOVA) y proyectos integradores',
      'Verificar cumplimiento de horas de investigación docente y producción I+D+i para Maestrías',
    ],
    deliverables: ['Portafolio I+D+i y certificados de productos avalados', 'Informe de horas de investigación por Escuela'],
    kgiCode: 'KGI-INV-01',
    kgiName: 'Productos I+D+i avalados y % de cumplimiento de horas de investigación',
    kgiTarget: '>= 90 %',
    normativeImpact: 'SGI-INV-01 · SIAC-F08-* · PDI-P3 · Dec. 1330 Cond. Prog. 5',
    actionRoute: '/carga',
    actionLabel: 'Cargar Productos I+D+i',
  },
  {
    id: 'recursos-digitales',
    cargo: 'Coordinación de Recursos Tecnológicos y Digitales',
    area: 'Vicerrectoría Académica',
    reportsTo: 'Vicerrectoría Académica',
    processCode: 'PA02 / PM01',
    erpRole: 'admin · vicerrectoria_academica',
    functions: [
      'Garantizar disponibilidad de Moodle/LMS, virtualización (conciliando DISC-04) y medios educativos digitales',
      'Soportar el escalamiento virtual hacia 5.000 (2027) y 300.000 estudiantes (2030)',
    ],
    deliverables: ['Reporte de uptime LMS (>= 99,5 %)', 'Avance de virtualización de cursos y bibliotecas digitales'],
    kgiCode: 'KGI-RTD-01',
    kgiName: 'Disponibilidad de plataformas LMS y % de cursos virtualizados con calidad',
    kgiTarget: '>= 99,5 %',
    normativeImpact: 'SGI-TIC-01 · Ac. 01 F10 · Dec. 1330 Cond. Prog. 8 y 9',
    actionRoute: '/carga',
    actionLabel: 'Cargar Reporte LMS',
  },
  {
    id: 'admin-financiera',
    cargo: 'Coordinación Administrativa y Financiera (Finanzas · Mercadeo · Infraestructura)',
    area: 'Administrativa y Financiera',
    reportsTo: 'Rectoría General',
    processCode: 'PA05 / PA03',
    erpRole: 'planeacion_pdi',
    functions: [
      'Controlar ejecución de los 14 centros de costos, sostenibilidad financiera y presupuesto para F-SIAC-03',
      'Supervisar Oficina Financiera, Mercadeo/Publicidad (conversión 2027–2030) e Infraestructura Física/TI (ISO 14001:2026)',
    ],
    deliverables: ['Ejecución presupuestal por 14 centros de costos', 'Reportes de conversión de mercadeo y mantenimiento físico/ambiental'],
    kgiCode: 'KGI-CAF-01',
    kgiName: 'Ejecución presupuestal eficiente + cumplimiento de meta de nuevos admitidos',
    kgiTarget: '>= 90 %',
    normativeImpact: 'SGI-FIN-* · SGI-AMB-* · PDI-01 · Ac. 01 F10 y F11 · Dec. 1330 Cond. Inst. 6',
    actionRoute: '/carga',
    actionLabel: 'Cargar Soportes Financieros',
  },
  {
    id: 'secretaria-general',
    cargo: 'Secretaría General (SG-SST · Registro y Control · Jurídica · Talento Humano)',
    area: 'Secretaría General',
    reportsTo: 'Rectoría General',
    processCode: 'PE01 / PA01 / PA03',
    erpRole: 'rectoria · calidad_siac_sgi · admin',
    functions: [
      'Custodiar actos colegiados y liderar cumplimiento de Habeas Data (Ley 1581/2012, solicitudes ARCO)',
      'Supervisar SG-SST (60 estándares Res. 0312/2019, ISO 45001), Registro y Control (SNIES/SIGA), Oficina Jurídica y Talento Humano (planta docente DISC-02)',
    ],
    deliverables: ['Autoevaluación Res. 0312 en /siac-sgi y atención ARCO en /auditoria', 'Reportes SNIES sin glosas, planta certificada y matriz legal'],
    kgiCode: 'KGI-SG-01 / KGI-SST-01',
    kgiName: '100 % ARCO/SNIES en término + >= 85 % estándares mínimos Res. 0312',
    kgiTarget: '>= 90 %',
    normativeImpact: 'Ley 1581/2012 · Res. 0312/2019 · Dec. 1072/2015 · ISO 45001:2018 · Ac. 01 F2 y F3',
    actionRoute: '/auditoria',
    actionLabel: 'Ver Auditoría y Habeas Data',
  },
]

export function OrganigramaGestionPage() {
  const [area, setArea] = useState<'Todas' | CargoProfile['area']>('Todas')

  const filtered = useMemo(() => {
    if (area === 'Todas') return CARGOS
    return CARGOS.filter((c) => c.area === area)
  }, [area])

  return (
    <AppShell
      title="Organigrama, Responsables y Evaluación de Gestión por Cargo"
      subtitle="Funciones contractuales (Contrato 2026 + Fichas de Cargo), entregables e indicadores de impacto en PDI, Decreto 1330 y Acuerdo 01/2025"
    >
      {/* Panel destacado: Fórmula IDC del Coordinador */}
      <section className="mb-6 rounded-xl border border-amber-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-[#8a5100]" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0f172a]">
                Modelo de Medición de Gestión del Docente-Coordinador (IDC = 100 %)
              </h2>
              <p className="text-xs text-[#475569]">
                Alineado al Contrato 2026, Ficha de Cargo de Escuela, PDI 2025–2030, Decreto 1330/2019 y Acuerdo 01/2025 CESU
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-[#047857]">
            Meta Verde: IDC &gt;= 90 %
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[#475569]">
                <th className="py-2 pr-3 font-semibold">Código KGI</th>
                <th className="py-2 pr-3 font-semibold">Dimensión evaluada del Coordinador</th>
                <th className="py-2 pr-3 font-semibold">Peso</th>
                <th className="py-2 pr-3 font-semibold">Meta</th>
                <th className="py-2 font-semibold">Impacto en KPIs del Proceso y Normatividad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COORDINATOR_WEIGHTS.map((row) => (
                <tr key={row.kgi}>
                  <td className="py-2 pr-3 font-mono font-bold text-[#8a5100]">{row.kgi}</td>
                  <td className="py-2 pr-3 font-medium text-[#0f172a]">{row.dim}</td>
                  <td className="py-2 pr-3 font-bold tabular-nums text-[#0f172a]">{row.weight}</td>
                  <td className="py-2 pr-3 font-mono text-[#047857]">{row.target}</td>
                  <td className="py-2 text-[#475569]">{row.impact}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Filtros por línea del organigrama */}
      <div className="mb-5 flex flex-wrap gap-2">
        {(['Todas', 'Dirección General', 'Vicerrectoría Académica', 'Administrativa y Financiera', 'Secretaría General'] as const).map(
          (item) => (
            <button
              key={item}
              type="button"
              onClick={() => setArea(item)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                area === item
                  ? 'bg-[#0f172a] text-white'
                  : 'border border-slate-200 bg-white text-[#475569] hover:bg-slate-50'
              }`}
            >
              {item}
            </button>
          ),
        )}
      </div>

      {/* Fichas de cargos del organigrama */}
      <div className="space-y-4">
        {filtered.map((c) => (
          <article key={c.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#0f172a] px-2 py-0.5 font-mono text-[11px] font-bold text-[#f39200]">
                    <Briefcase className="h-3 w-3" /> {c.processCode}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                    {c.area}
                  </span>
                  <span className="text-[11px] text-[#475569]">Reporta a: {c.reportsTo}</span>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-[#0f172a]">{c.cargo}</h3>
                <p className="text-xs text-[#475569]">
                  <strong>Rol ERP:</strong> <code>{c.erpRole}</code> · <strong>Impacto:</strong>{' '}
                  {c.normativeImpact}
                </p>
              </div>
              <Link
                to={c.actionRoute}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#f39200] px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#e08600]"
              >
                {c.actionLabel} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs">
              <div className="rounded-lg bg-slate-50 p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-[#0f172a]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#8a5100]" /> Funciones y Actividades del Cargo
                </p>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-[#475569]">
                  {c.functions.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg bg-slate-50 p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-[#0f172a]">
                  <FileCheck2 className="h-3.5 w-3.5 text-[#047857]" /> Entregables para Demostrar Gestión
                </p>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-[#475569]">
                  {c.deliverables.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-[#047857]">
                  <Target className="h-3.5 w-3.5" /> Indicador de Gestión ({c.kgiCode})
                </p>
                <p className="mt-2 font-medium text-[#0f172a]">{c.kgiName}</p>
                <p className="mt-2 font-mono text-[11px] font-bold text-[#047857]">
                  Meta de cumplimiento: {c.kgiTarget}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  )
}
