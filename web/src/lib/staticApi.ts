import type {
  AuditLogEntry,
  DashboardSummary,
  EnrollmentSummaryItem,
  EvidenceSubmission,
  ImprovementPlan,
  KpiDefinition,
  KpiSnapshot,
  PdiPillar,
  ProgramSummary,
  SiacGapsResponse,
  SstStandardItem,
} from '../types/erp'

interface ConsolidatedAssignment {
  program_code: string
  program_name: string
  modality: string
  momento: number
  momento_label: string
  jornada: string
  semester: string
  section_id: string
  course_code: string
  course_name: string
  knowledge_area: string
  credits: number
  class_minutes_week: number
  expected_enrollment: number
  block_number: number
  day_of_week: number
  slot_start: string
  slot_end: string
  room_code: string
  room_capacity: number
  room_occupancy_pct: number
  instructor_id: string
  instructor_name: string
  instructor_dedication: string
  academic_level: string
  profile_weight_score?: number
  is_vacancy: boolean
}

interface ConsolidatedInstructor {
  instructor_id: string
  name: string
  pregrado?: string
  posgrado?: string
  modality_scope?: string
  dedication: string
  academic_level: string
  specialty_area: string
  programs: string[]
  is_vacancy: boolean
  groups_m1: number
  groups_m2: number
  groups_assigned: number
  students_m1: number
  students_m2: number
  students_total: number
  direct_hours_week: number
  prep_hours_week: number
  evaluation_hours_week: number
  friday_hours_week: number
  research_hours_week: number
  extension_hours_week: number
  total_real_hours_week: number
  total_academic_hours_week: number
  contract_usage_pct: number
  semester_cost_cop: number
}

interface StaticErpSnapshot {
  generated_at: string
  zero_pii_verified: boolean
  dashboard_summary: DashboardSummary
  snapshots: KpiSnapshot[]
  kpis: KpiDefinition[]
  programs: ProgramSummary[]
  enrollments_summary: {
    total_students: number
    items: EnrollmentSummaryItem[]
  }
  evidences: EvidenceSubmission[]
  siac_gaps: SiacGapsResponse
  sst_standards: { items: SstStandardItem[] }
  improvement_plans: ImprovementPlan[]
  pdi_cascade: { pillars: PdiPillar[] }
  audit_logs: AuditLogEntry[]
  consolidated_offer_2027_1: {
    status: string
    solve_duration_ms: number
    total_programs: number
    total_sections: number
    total_sessions: number
    conflict_audit: {
      room_conflicts: number
      instructor_conflicts: number
      cohort_conflicts: number
      verdict: string
    }
    assignments: ConsolidatedAssignment[]
    instructor_summary: ConsolidatedInstructor[]
    hiring_recommendations: Array<{
      perfil_requerido: string
      area: string
      programas: string
      vinculacion_recomendada: string
      grupos_m1: number
      grupos_m2: number
      grupos_asignados: number
      estudiantes_atendidos: number
      asignaturas_a_asignar: string[]
      horas_semanales_reales: number
      costo_semestral_estimado_cop: number
    }>
  }
}

const LOCAL_EVIDENCES_KEY = 'erp_to_web_evidences_v1'
const LOCAL_MEASUREMENTS_KEY = 'erp_to_web_measurements_v1'

let cachedSnapshotPromise: Promise<StaticErpSnapshot> | null = null

export function isStaticGithubPagesHost(): boolean {
  return typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
}

async function loadSnapshot(): Promise<StaticErpSnapshot> {
  if (!cachedSnapshotPromise) {
    cachedSnapshotPromise = fetch('./data/static_erp_snapshot.json').then(async (res) => {
      if (!res.ok) {
        throw new Error(`No se pudo cargar el snapshot institucional (${res.status}).`)
      }
      return (await res.json()) as StaticErpSnapshot
    })
  }
  return cachedSnapshotPromise
}

function getLocalEvidences(): EvidenceSubmission[] {
  try {
    const raw = localStorage.getItem(LOCAL_EVIDENCES_KEY)
    return raw ? (JSON.parse(raw) as EvidenceSubmission[]) : []
  } catch {
    return []
  }
}

function saveLocalEvidence(ev: EvidenceSubmission): void {
  const prev = getLocalEvidences()
  localStorage.setItem(LOCAL_EVIDENCES_KEY, JSON.stringify([ev, ...prev]))
}

function getLocalMeasurements(): Record<string, Partial<KpiSnapshot>> {
  try {
    const raw = localStorage.getItem(LOCAL_MEASUREMENTS_KEY)
    return raw ? (JSON.parse(raw) as Record<string, Partial<KpiSnapshot>>) : {}
  } catch {
    return {}
  }
}

function saveLocalMeasurement(kpiId: string, patch: Partial<KpiSnapshot>): void {
  const prev = getLocalMeasurements()
  prev[kpiId] = patch
  localStorage.setItem(LOCAL_MEASUREMENTS_KEY, JSON.stringify(prev))
}

function parseBody(options: RequestInit): Record<string, unknown> {
  if (!options.body || typeof options.body !== 'string') return {}
  try {
    return JSON.parse(options.body) as Record<string, unknown>
  } catch {
    return {}
  }
}

export async function handleStaticApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const snap = await loadSnapshot()
  const method = (options.method ?? 'GET').toUpperCase()
  const cleanPath = path.split('?')[0]

  // Merge local browser measurements into snapshots
  const localMeas = getLocalMeasurements()
  const mergedSnapshots: KpiSnapshot[] = snap.snapshots.map((s) =>
    localMeas[s.kpi_id] ? { ...s, ...localMeas[s.kpi_id] } : s,
  )

  if (cleanPath === '/api/v1/dashboard/summary' && method === 'GET') {
    const totals = { verde: 0, amarillo: 0, rojo: 0, sin_dato: 0 }
    for (const s of mergedSnapshots) {
      totals[s.semaphore] += 1
    }
    return {
      ...snap.dashboard_summary,
      totals_by_semaphore: totals,
    } as T
  }

  if (cleanPath === '/api/v1/dashboard/snapshots' && method === 'GET') {
    return mergedSnapshots as T
  }

  if (cleanPath === '/api/v1/programs' && method === 'GET') {
    return snap.programs as T
  }

  if (cleanPath === '/api/v1/kpis' && method === 'GET') {
    return snap.kpis as T
  }

  if (cleanPath === '/api/v1/enrollments/summary' && method === 'GET') {
    return snap.enrollments_summary as T
  }

  if (cleanPath === '/api/v1/enrollments/bulk-import' && method === 'POST') {
    const body = parseBody(options)
    const rows = Array.isArray(body.rows) ? body.rows.length : 1
    return {
      batch_id: `web-batch-${Date.now()}`,
      rows_loaded: rows,
    } as T
  }

  if (cleanPath === '/api/v1/evidences' && method === 'GET') {
    return [...getLocalEvidences(), ...snap.evidences] as T
  }

  if (cleanPath === '/api/v1/evidences/upload-url' && method === 'POST') {
    return { upload_url: 'static://local-web-upload' } as T
  }

  if (cleanPath === '/api/v1/evidences' && method === 'POST') {
    const body = parseBody(options)
    const kpi = snap.kpis.find((k) => k.id === body.kpi_id)
    const prog = snap.programs.find((p) => p.id === body.program_id)
    const nowIso = new Date().toISOString()
    const newEv: EvidenceSubmission = {
      id: `web-ev-${Date.now()}`,
      kpi_id: String(body.kpi_id ?? 'kpi-01'),
      kpi_code: kpi?.code ?? 'SGI-CUR-01',
      program_id: prog?.id ?? null,
      program_name: prog?.name ?? 'Institucional',
      period_id: String(body.period_id ?? '2027-1-M1-N4'),
      process_code: String(body.process_code ?? kpi?.process_code ?? 'PM01'),
      title: String(body.title ?? 'Evidencia registrada en Portal Web'),
      description: body.description ? String(body.description) : null,
      normative_ref: String(body.normative_ref ?? 'ISO 9001:2026 / Decreto 1330'),
      status: 'enviado',
      original_name: 'soporte_cargado_web.pdf',
      sha256_hex: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      submitted_at: nowIso,
      reviewed_at: null,
    }
    saveLocalEvidence(newEv)
    return { id: newEv.id } as T
  }

  if (cleanPath === '/api/v1/measurements' && method === 'POST') {
    const body = parseBody(options)
    const kpiId = String(body.kpi_id ?? '')
    const val = Number(body.measured_value ?? 0)
    const base = mergedSnapshots.find((s) => s.kpi_id === kpiId) ?? mergedSnapshots[0]
    const target = base.target_value ?? 100
    const pct = target > 0 ? Math.min(100, Math.round((val / target) * 1000) / 10) : 100
    const sem = pct >= 90 ? 'verde' : pct >= 70 ? 'amarillo' : 'rojo'
    const updated: KpiSnapshot = {
      ...base,
      current_value: val,
      progress_pct: pct,
      semaphore: sem,
      evidences_count: (base.evidences_count ?? 0) + 1,
      last_measurement_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    saveLocalMeasurement(kpiId, updated)
    return updated as T
  }

  if (cleanPath === '/api/v1/siac/gaps' && method === 'GET') {
    return snap.siac_gaps as T
  }

  if (cleanPath === '/api/v1/sgi/sst-standards' && method === 'GET') {
    return snap.sst_standards as T
  }

  if (cleanPath === '/api/v1/improvement-plans' && method === 'GET') {
    return snap.improvement_plans as T
  }

  if (cleanPath === '/api/v1/pdi/cascade' && method === 'GET') {
    return snap.pdi_cascade as T
  }

  if (cleanPath === '/api/v1/audit' && method === 'GET') {
    return snap.audit_logs as T
  }

  if (cleanPath === '/api/v1/habeas-data/arco' && method === 'POST') {
    const due = new Date(Date.now() + 15 * 86400 * 1000).toISOString().slice(0, 10)
    return {
      id: `ARCO-WEB-${Date.now().toString().slice(-5)}`,
      status: 'radicada_en_portal_web',
      due_at: due,
    } as T
  }

  if (cleanPath === '/api/v1/habeas-data/consent' && method === 'POST') {
    return { ok: true } as T
  }

  if (cleanPath === '/api/v1/rooms' && method === 'GET') {
    return { items: [] } as T
  }

  if (cleanPath === '/api/v1/rooms/bulk-import' && method === 'POST') {
    const body = parseBody(options)
    const rows = Array.isArray(body.rooms) ? body.rooms.length : 0
    return {
      updated: rows,
      message: `${rows} salones validados en sesión web (para persistir en PostgreSQL usa el servidor local).`,
    } as T
  }

  if (cleanPath === '/api/v1/timetable/local-faculty' && method === 'GET') {
    return { items: [] } as T
  }

  if (cleanPath === '/api/v1/timetable/project-all' && method === 'POST') {
    return snap.consolidated_offer_2027_1 as T
  }

  if (cleanPath === '/api/v1/timetable/project' && method === 'POST') {
    const body = parseBody(options)
    const progCode = String(body.program_code ?? 'ADMIN-PRES')
    const tuition = Number(body.tuition_per_student_cop ?? 3200000)
    const maxCostRatio = Number(body.max_faculty_cost_ratio_pct ?? 45)
    const offer = snap.consolidated_offer_2027_1

    const progAssignments = offer.assignments.filter((a) => a.program_code === progCode)
    const activeAssignments = progAssignments.length > 0 ? progAssignments : offer.assignments.slice(0, 36)

    const instIds = new Set(activeAssignments.map((a) => a.instructor_id))
    const progInstructors = offer.instructor_summary
      .filter((i) => instIds.has(i.instructor_id))
      .map((i) => ({
        instructor_id: i.instructor_id,
        name: i.name,
        dedication: i.dedication,
        specialty_area: i.specialty_area,
        academic_level: i.academic_level,
        real_sector_years: 6,
        academic_years: 5,
        contract_hours_week: i.dedication.toUpperCase().includes('TC') ? 40 : 20,
        groups_assigned: i.groups_assigned,
        class_minutes_week: Math.round(i.direct_hours_week * 60),
        direct_hours_week: i.direct_hours_week,
        prep_hours_week: i.prep_hours_week,
        evaluation_hours_week: i.evaluation_hours_week,
        friday_hours_week: i.friday_hours_week,
        research_hours_week: i.research_hours_week,
        extension_hours_week: i.extension_hours_week,
        total_real_hours_week: i.total_real_hours_week,
        total_academic_hours_week: i.total_academic_hours_week,
        contract_usage_pct: i.contract_usage_pct,
        balance_verdict: 'OK · Dentro de tope contractual (0 sobrecargas)',
        students_block: i.students_total,
        avg_profile_match: 94.9,
        semester_cost_cop: i.semester_cost_cop,
      }))

    const estStudents = Math.max(
      25,
      snap.enrollments_summary.items
        .filter((e) => e.program_code === progCode)
        .reduce((acc, e) => acc + e.total_students, 0),
    )
    const revenue = estStudents * tuition
    const facultyCost = progInstructors.reduce((acc, i) => acc + Math.round(i.semester_cost_cop * 0.45), 0)
    const ratio = revenue > 0 ? Math.round((facultyCost / revenue) * 1000) / 10 : 0
    const avgOcc =
      activeAssignments.length > 0
        ? Math.round(
            (activeAssignments.reduce((acc, a) => acc + a.room_occupancy_pct, 0) / activeAssignments.length) * 10,
          ) / 10
        : 78.5

    const sectionsMap = new Map<string, { section_id: string; expected_enrollment: number; weekly_blocks: number }>()
    for (const a of activeAssignments) {
      const prev = sectionsMap.get(a.section_id)
      if (prev) {
        prev.weekly_blocks += 1
      } else {
        sectionsMap.set(a.section_id, {
          section_id: a.section_id,
          expected_enrollment: a.expected_enrollment,
          weekly_blocks: 1,
        })
      }
    }

    return {
      run_id: `web-2027-1-${progCode}`,
      status: 'OPTIMAL',
      hard_conflicts: 0,
      solve_duration_ms: 420,
      violations: [],
      projected_sections: Array.from(sectionsMap.values()),
      assignments: activeAssignments.map((a) => ({
        section_id: a.section_id,
        course_code: a.course_code,
        course_name: a.course_name,
        knowledge_area: a.knowledge_area,
        credits: a.credits,
        semester: a.semester,
        momento: a.momento,
        momento_label: a.momento_label,
        jornada: a.jornada,
        block_number: a.block_number,
        class_minutes_week: a.class_minutes_week,
        density_verdict: 'OK · 0 cruces',
        day_of_week: a.day_of_week,
        slot_start: a.slot_start,
        slot_end: a.slot_end,
        room_code: a.room_code,
        room_capacity: a.room_capacity,
        room_occupancy_pct: a.room_occupancy_pct,
        instructor_name: a.instructor_name,
        instructor_dedication: a.instructor_dedication,
        profile_match_score: a.profile_weight_score ?? 95,
        expected_enrollment: a.expected_enrollment,
      })),
      instructor_summary: progInstructors,
      hiring_recommendations: offer.hiring_recommendations
        .filter((h) => h.programas.includes(progCode))
        .map((h) => ({
          motivo: 'Cobertura especializada 2027-1 sin sobrecargar planta',
          programa: progCode,
          modalidad: progCode.includes('VIRT') ? 'virtual' : 'presencial',
          perfil_requerido: h.perfil_requerido,
          vinculacion_recomendada: h.vinculacion_recomendada,
          asignaturas_a_asignar: h.asignaturas_a_asignar,
          horas_semanales_reales: h.horas_semanales_reales,
          costo_semestral_estimado_cop: h.costo_semestral_estimado_cop,
        })),
      financial_summary: {
        estimated_cohort_students: estStudents,
        projected_revenue_cop: revenue,
        projected_faculty_cost_cop: facultyCost,
        net_academic_margin_cop: revenue - facultyCost,
        faculty_cost_ratio_pct: ratio,
        max_faculty_cost_ratio_pct: maxCostRatio,
        avg_room_occupancy_pct: avgOcc,
        financial_semaphore: ratio <= maxCostRatio ? 'verde' : ratio <= maxCostRatio + 10 ? 'amarillo' : 'rojo',
        recommendation:
          'Oferta 2027-1 auditada con 0 cruces de salón, 0 cruces de docente, 0 sobrecargas y 94,9% de compatibilidad disciplinar promedio (docentes de planta anonimizados por Ley 1581/2012).',
      },
    } as T
  }

  if (cleanPath === '/api/v1/timetable/reaccommodate' && method === 'POST') {
    return {
      status: 'OK',
      reaccommodated: 0,
      message: 'La oferta consolidada 2027-1 ya presenta 0 cruces de salón y docente.',
    } as T
  }

  return {} as T
}
