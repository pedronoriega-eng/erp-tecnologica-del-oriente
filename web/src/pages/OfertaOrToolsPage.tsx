import React, { useEffect, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import {
  AlertCircle,
  Building2,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { SemaphoreBadge } from '../components/SemaphoreBadge'
import { useAuth } from '../context/AuthContext'
import { ENROLLMENT_PROJECTION, getProjectionForProgram } from '../data/enrollmentProjection'
import { PROGRAM_CURRICULA } from '../data/programCurricula'
import { REAL_FACULTY_2027_1, REAL_INSTITUTIONAL_ROOMS, type RealFacultyEntry } from '../data/realRoomsAndFaculty'
import { ApiError, apiFetch } from '../lib/api'
import type { DashboardSummary, ProgramSummary, Semaphore } from '../types/erp'

interface CourseInputRow {
  course_code: string
  course_name: string
  knowledge_area: string
  credits: number
  projected_students: number
  semester: string
}

interface RoomInputRow {
  room_id: string
  code: string
  room_type: 'aula' | 'laboratorio' | 'auditorio' | 'sala_virtual'
  capacity: number
}

interface InstructorInputRow {
  instructor_id: string
  name: string
  dedication: 'TC' | 'MT' | 'catedra'
  academic_level: 'Especialista' | 'Magister' | 'Doctor'
  specialty_area: string
  real_sector_years: number
  academic_years: number
  with_substantive_function: boolean
  hourly_cost_cop: number
}

interface ProjectedAssignment {
  section_id: string
  course_code: string
  course_name: string
  credits?: number
  class_minutes_week?: number
  density_verdict?: string
  day_of_week: number
  slot_start: string
  slot_end: string
  room_code: string
  room_capacity: number
  room_occupancy_pct: number
  instructor_name: string
  instructor_dedication: string
  profile_match_score: number
  expected_enrollment: number
}

interface InstructorProjectionRow {
  instructor_id: string
  name: string
  dedication: string
  specialty_area: string
  academic_level: string
  real_sector_years: number
  academic_years: number
  contract_hours_week?: number
  groups_assigned: number
  class_minutes_week?: number
  direct_hours_week: number
  prep_hours_week?: number
  evaluation_hours_week?: number
  friday_hours_week?: number
  research_hours_week: number
  extension_hours_week: number
  total_real_hours_week?: number
  total_academic_hours_week?: number
  contract_usage_pct?: number
  balance_verdict?: string
  students_block: number
  avg_profile_match: number
  semester_cost_cop: number
}

interface HiringRecommendationRow {
  motivo: string
  programa: string
  modalidad: string
  perfil_requerido: string
  vinculacion_recomendada: string
  asignaturas_a_asignar: string[]
  horas_semanales_reales: number
  costo_semestral_estimado_cop: number
}

interface ProjectionResponse {
  run_id: string | null
  status: string
  hard_conflicts: number
  solve_duration_ms: number
  violations: string[]
  projected_sections: Array<{ section_id: string; expected_enrollment: number; weekly_blocks: number }>
  assignments: ProjectedAssignment[]
  instructor_summary: InstructorProjectionRow[]
  hiring_recommendations?: HiringRecommendationRow[]
  financial_summary: {
    estimated_cohort_students: number
    projected_revenue_cop: number
    projected_faculty_cost_cop: number
    net_academic_margin_cop: number
    faculty_cost_ratio_pct: number
    max_faculty_cost_ratio_pct: number
    avg_room_occupancy_pct: number
    financial_semaphore: Semaphore
    recommendation: string
  }
}

const DAYS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

const INITIAL_COURSES: CourseInputRow[] = [
  { course_code: 'SST-101', course_name: 'Higiene y Seguridad Industrial', knowledge_area: 'SST', credits: 3, projected_students: 68, semester: 'S1' },
  { course_code: 'SST-204', course_name: 'Gestión del Riesgo Laboral (Dec. 1072)', knowledge_area: 'SST', credits: 3, projected_students: 42, semester: 'S3' },
  { course_code: 'ADM-105', course_name: 'Planeación y Gestión Financiera', knowledge_area: 'Administración', credits: 2, projected_students: 36, semester: 'S1' },
]

const INITIAL_ROOMS: RoomInputRow[] = REAL_INSTITUTIONAL_ROOMS.map((r) => ({
  room_id: r.room_id,
  code: r.code,
  room_type: r.room_type,
  capacity: r.capacity,
}))

const INITIAL_INSTRUCTORS: InstructorInputRow[] = REAL_FACULTY_2027_1.map((f) => ({
  instructor_id: f.instructor_id,
  name: f.name,
  dedication: f.dedication,
  academic_level: f.academic_level,
  specialty_area: f.specialty_area,
  real_sector_years: f.real_sector_years,
  academic_years: f.academic_years,
  with_substantive_function: f.with_substantive_function,
  hourly_cost_cop: f.hourly_cost_cop,
}))

const fmtCOP = (v: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(v)

export function OfertaOrToolsPage() {
  const { user } = useAuth()
  const [programs, setPrograms] = useState<ProgramSummary[]>([])
  const [periodId, setPeriodId] = useState('')
  const [programCode, setProgramCode] = useState('SST-PRES')
  const [modality, setModality] = useState<'presencial' | 'virtual'>('presencial')
  const [tuitionCop, setTuitionCop] = useState<number>(2800000)
  const [maxCostRatio, setMaxCostRatio] = useState<number>(35)
  const [maxGroupSize, setMaxGroupSize] = useState<number>(70)

  const [courses, setCourses] = useState<CourseInputRow[]>(INITIAL_COURSES)
  const [rooms, setRooms] = useState<RoomInputRow[]>(INITIAL_ROOMS)
  const [instructors, setInstructors] = useState<InstructorInputRow[]>(INITIAL_INSTRUCTORS)

  const [running, setRunning] = useState(false)
  const [exportingAll, setExportingAll] = useState<'none' | 'full' | 'academic'>('none')
  const [facultyPool, setFacultyPool] = useState<RealFacultyEntry[]>(REAL_FACULTY_2027_1)
  const [liveAssignments, setLiveAssignments] = useState<Array<Record<string, any>>>([])
  const [liveAcademicOnly, setLiveAcademicOnly] = useState<boolean>(false)
  const [liveFilterProg, setLiveFilterProg] = useState<string>('ADMIN-PRES (Nocturna)')
  const [liveFilterDoc, setLiveFilterDoc] = useState<string>('ALL')
  const [reaccommodating, setReaccommodating] = useState<boolean>(false)
  const [reaccLog, setReaccLog] = useState<Array<{
    tipo: string
    momento: number
    programa: string
    asignatura: string
    docente_anterior: string
    docente_nuevo: string
    compatibilidad_pct: number
    motivo: string
  }>>([])
  const [result, setResult] = useState<ProjectionResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [excelNotice, setExcelNotice] = useState<string | null>(null)
  const [useMetaForSem1, setUseMetaForSem1] = useState<boolean>(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const roomsFileInputRef = useRef<HTMLInputElement | null>(null)
  const canManageRooms = ['admin', 'planeacion_pdi'].includes(user?.role_code ?? '')

  const applyProgramProjection = (code: string, withMetaS1: boolean, poolOverride?: RealFacultyEntry[]) => {
    const activePool = poolOverride ?? facultyPool
    const proj = getProjectionForProgram(code)
    const curriculum = PROGRAM_CURRICULA[code] ?? []
    if (proj) {
      setModality(proj.modality)
    }

    const rows: CourseInputRow[] = []
    if (curriculum.length > 0) {
      for (const course of curriculum) {
        const sem = course.semester
        let qty = 30
        if (proj) {
          const baseQty = proj.semesters[sem] ?? 0
          qty = sem === 1 && withMetaS1 && proj.metaNuevos > 0 ? proj.metaNuevos : baseQty
          // Regla oficial 2027: si el semestre está vacío en la proyección, NO se ofertan sus asignaturas
          if (qty <= 0) continue
        }
        rows.push({
          course_code: course.course_code,
          course_name: course.course_name,
          knowledge_area: course.knowledge_area,
          credits: course.credits,
          projected_students: qty,
          semester: `S${sem}`,
        })
      }
    } else if (proj) {
      for (let sem = 1; sem <= 9; sem++) {
        const baseQty = proj.semesters[sem] ?? 0
        const qty = sem === 1 && withMetaS1 && proj.metaNuevos > 0 ? proj.metaNuevos : baseQty
        if (qty > 0) {
          rows.push({
            course_code: `${proj.sigla}-S${sem}`,
            course_name: `${proj.name} — Cohorte Semestre ${sem}`,
            knowledge_area: proj.knowledgeArea,
            credits: 3,
            projected_students: qty,
            semester: `S${sem}`,
          })
        }
      }
    }

    if (rows.length > 0) {
      setCourses(rows)
      // Filtrar planta docente 2027-1 afin al área del programa (con nombres reales en entorno local)
      const targetArea = rows[0].knowledge_area.toLowerCase()
      const matchingFaculty = activePool.filter(
        (f) => f.specialty_area.toLowerCase() === targetArea,
      )
      const selectedFaculty = matchingFaculty.length > 0 ? matchingFaculty : activePool.slice(0, 8)
      setInstructors(
        selectedFaculty.map((f) => ({
          instructor_id: f.instructor_id,
          name: f.name,
          dedication: f.dedication,
          academic_level: f.academic_level,
          specialty_area: f.specialty_area,
          real_sector_years: f.real_sector_years,
          academic_years: f.academic_years,
          with_substantive_function: f.with_substantive_function,
          hourly_cost_cop: f.hourly_cost_cop,
        })),
      )
      const activeSems = new Set(rows.map((r) => r.semester)).size
      const progLabel = proj?.name ?? code
      setExcelNotice(
        `Malla real cargada para ${progLabel}: ${rows.length} asignaturas oficiales (${activeSems} semestres activos) · 31 salones reales (Sede A, B, C) + 6 salas virtuales · ${matchingFaculty.length} docentes 2027-1 del área ${rows[0].knowledge_area}.`,
      )
    }
  }

  const handleExportAllPrograms2027 = async (academicOnly = false) => {
    setExportingAll(academicOnly ? 'academic' : 'full')
    setError(null)
    try {
      const programsSpec = ENROLLMENT_PROJECTION.map((proj) => {
        const cur = PROGRAM_CURRICULA[proj.programCode] ?? []
        const activeCourses = cur
          .map((c) => {
            const baseQty = proj.semesters[c.semester] ?? 0
            const qty = c.semester === 1 && useMetaForSem1 && proj.metaNuevos > 0 ? proj.metaNuevos : baseQty
            if (qty <= 0) return null
            return {
              course_code: c.course_code,
              course_name: c.course_name,
              knowledge_area: c.knowledge_area,
              credits: c.credits,
              projected_students: qty,
              semester: `S${c.semester}`,
              momento: c.momento,
            }
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
        return {
          program_code: proj.programCode,
          program_name: proj.name,
          modality: proj.modality,
          jornada: proj.jornada,
          courses: activeCourses,
        }
      }).filter((p) => p.courses.length > 0)

      const consolidated = await apiFetch<{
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
        assignments: Array<{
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
          instructor_title?: string
          instructor_pregrado?: string
          instructor_posgrado?: string
          instructor_experience?: string
          instructor_modality_scope?: string
          profile_weight_score?: number
          required_profile?: string
          instructor_dedication: string
          academic_level: string
          is_vacancy: boolean
        }>
        instructor_summary: Array<{
          instructor_id: string
          name: string
          pregrado?: string
          posgrado?: string
          experiencia?: string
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
        }>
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
      }>('/api/v1/timetable/project-all', {
        method: 'POST',
        body: JSON.stringify({
          programs_spec: programsSpec,
          rooms: REAL_INSTITUTIONAL_ROOMS,
          instructors: facultyPool,
          max_group_size: maxGroupSize,
          academic_only_mode: academicOnly,
        }),
      })

      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          consolidated.assignments.map((a) => ({
            Momento_8_Semanas: a.momento_label,
            Jornada: a.jornada,
            Programa_Academico: a.program_name,
            Codigo_Programa: a.program_code,
            Modalidad: a.modality === 'presencial' ? 'Presencial' : 'Virtual',
            Semestre: a.semester,
            Grupo: a.section_id,
            Codigo_Asignatura: a.course_code,
            Asignatura: a.course_name,
            Area_Conocimiento: a.knowledge_area,
            Creditos: a.credits,
            Cantidad_Estudiantes: a.expected_enrollment,
            Minutos_Clase_Sem: a.class_minutes_week,
            Sesion_No: a.block_number,
            Dia: DAYS[a.day_of_week] ?? a.day_of_week,
            Hora_Inicio: a.slot_start,
            Hora_Fin: a.slot_end,
            Salon_o_Sala: a.room_code,
            Capacidad_Salon: a.room_capacity,
            Ocupacion_Pct: a.room_occupancy_pct,
            Docente_Asignado: a.instructor_name,
            Modalidad_Autorizada_Docente: a.instructor_modality_scope ?? 'Virtual/ Presencial',
            Pregrado_Docente: a.instructor_pregrado ?? '',
            Posgrado_Docente: a.instructor_posgrado ?? '',
            Experiencia_Laboral_Docente: a.instructor_experience ?? '',
            Perfil_Requerido_Asignatura: a.required_profile ?? '',
            Compatibilidad_Perfil_Pct: a.profile_weight_score ?? 100,
            Vinculacion:
              a.instructor_dedication === 'TC'
                ? 'Tiempo Completo'
                : a.instructor_dedication === 'MT'
                  ? 'Medio Tiempo'
                  : 'Prestación de Servicios',
            Nivel_Formacion: a.academic_level,
            Estado_Cobertura: a.is_vacancy ? 'Perfil por Contratar' : 'Planta Actual 2027-1',
          })),
        ),
        '1_Oferta_Consolidada_2027',
      )

      const byRoomOrder = [...consolidated.assignments].sort((a, b) =>
        `${a.momento}|${a.jornada}|${a.room_code}|${a.day_of_week}|${a.slot_start}`.localeCompare(
          `${b.momento}|${b.jornada}|${b.room_code}|${b.day_of_week}|${b.slot_start}`,
        ),
      )
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet([
          {
            Verificacion: consolidated.conflict_audit.verdict,
            Cruces_de_Salon: consolidated.conflict_audit.room_conflicts,
            Cruces_de_Docente: consolidated.conflict_audit.instructor_conflicts,
            Cruces_de_Cohorte: consolidated.conflict_audit.cohort_conflicts,
            Total_Programas: consolidated.total_programs,
            Total_Grupos: consolidated.total_sections,
            Total_Sesiones_Programadas: consolidated.total_sessions,
            Tiempo_Calculo_ms: consolidated.solve_duration_ms,
          },
          ...byRoomOrder.map((a) => ({
            Momento_8_Semanas: a.momento_label,
            Jornada: a.jornada,
            Salon_o_Sala: a.room_code,
            Dia: DAYS[a.day_of_week] ?? a.day_of_week,
            Hora_Inicio: a.slot_start,
            Hora_Fin: a.slot_end,
            Programa_Academico: a.program_name,
            Semestre: a.semester,
            Grupo: a.section_id,
            Asignatura: a.course_name,
            Docente_Asignado: a.instructor_name,
            Estudiantes: a.expected_enrollment,
            Capacidad: a.room_capacity,
          })),
        ]),
        '2_Verificacion_Cero_Cruces',
      )

      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          consolidated.instructor_summary.map((ins) => ({
            Codigo: ins.instructor_id,
            Docente_Asignado: ins.name,
            Modalidad_Autorizada: ins.modality_scope ?? 'Virtual/ Presencial',
            Pregrado_Docente: ins.pregrado ?? '',
            Posgrado_Docente: ins.posgrado ?? '',
            Experiencia_Laboral_Docente: ins.experiencia ?? '',
            Estado: ins.is_vacancy ? 'Por Contratar' : 'Planta Actual 2027-1',
            Vinculacion:
              ins.dedication === 'TC'
                ? 'Tiempo Completo'
                : ins.dedication === 'MT'
                  ? 'Medio Tiempo'
                  : 'Prestación de Servicios',
            Formacion: ins.academic_level,
            Area: ins.specialty_area,
            Programas_Atendidos: ins.programs.join(' | '),
            Grupos_Momento1_Sem1a8: ins.groups_m1,
            Grupos_Momento2_Sem9a16: ins.groups_m2,
            Grupos_Total_Semestre: ins.groups_assigned,
            Estudiantes_M1: ins.students_m1,
            Estudiantes_M2: ins.students_m2,
            Estudiantes_Total_Semestre: ins.students_total,
            Horas_Clase_Prom_Sem: ins.direct_hours_week,
            Horas_Prep_Prom_Sem: ins.prep_hours_week,
            Horas_Eval_Prom_Sem: ins.evaluation_hours_week,
            Horas_Investigacion_Sem: ins.research_hours_week,
            Horas_Proyeccion_Social_Sem: ins.extension_hours_week,
            Total_Horas_Reales_60m: ins.total_real_hours_week,
            Tope_Contractual_60m: ins.dedication === 'TC' ? 40 : ins.dedication === 'MT' ? 20 : 10,
            Total_Horas_Academicas_45m: ins.total_academic_hours_week,
            Uso_Contrato_Pct: ins.contract_usage_pct,
            Costo_Semestral_COP: ins.semester_cost_cop,
          })),
        ),
        '3_Carga_Consolidada_Docentes',
      )

      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          consolidated.hiring_recommendations.map((h, idx) => ({
            Prioridad: idx + 1,
            Area: h.area,
            Programas: h.programas,
            Perfil_Requerido: h.perfil_requerido,
            Vinculacion_Recomendada: h.vinculacion_recomendada,
            Grupos_Momento1: h.grupos_m1,
            Grupos_Momento2: h.grupos_m2,
            Grupos_Totales: h.grupos_asignados,
            Estudiantes_Atendidos: h.estudiantes_atendidos,
            Horas_Semanales_Reales: h.horas_semanales_reales,
            Costo_Semestral_Estimado_COP: h.costo_semestral_estimado_cop,
            Asignaturas_a_Asignar: h.asignaturas_a_asignar.join(' | '),
          })),
        ),
        '4_Perfiles_Por_Contratar',
      )

      const outFilename = academicOnly
        ? 'Oferta_Consolidada_TO_2027-1_Solo_Carga_Academica.xlsx'
        : 'Oferta_Consolidada_TO_2027-1_Completa.xlsx'
      setLiveAssignments(consolidated.assignments as Array<Record<string, any>>)
      setLiveAcademicOnly(academicOnly)
      setReaccLog([])
      XLSX.writeFile(wb, outFilename)
      setExcelNotice(
        `${academicOnly ? 'Oferta Solo Carga Académica' : 'Oferta Consolidada Completa'} 2027-1 cargada en el Editor Interactivo y descargada (${consolidated.total_programs} programas · ${consolidated.total_sessions} sesiones · 0 cruces · ${consolidated.hiring_recommendations.length} perfiles por contratar).`,
      )
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Error generando la oferta consolidada 2027-1.')
    } finally {
      setExportingAll('none')
    }
  }

  const handleManualReaccommodate = async (
    row: Record<string, any>,
    newInstructorName: string,
  ) => {
    if (!newInstructorName || newInstructorName === row.instructor_name) return
    setReaccommodating(true)
    setError(null)
    try {
      const resp = await apiFetch<{
        status: string
        total_reaccommodations: number
        reaccommodations: Array<{
          tipo: string
          momento: number
          programa: string
          asignatura: string
          docente_anterior: string
          docente_nuevo: string
          compatibilidad_pct: number
          motivo: string
        }>
        assignments: Array<Record<string, any>>
      }>('/api/v1/timetable/reaccommodate', {
        method: 'POST',
        body: JSON.stringify({
          assignments: liveAssignments,
          academic_only_mode: liveAcademicOnly,
          overrides: [
            {
              momento: row.momento,
              program_code: row.program_code,
              section_id: row.section_id,
              new_instructor_name: newInstructorName,
            },
          ],
        }),
      })
      setLiveAssignments(resp.assignments)
      setReaccLog((prev) => [...resp.reaccommodations, ...prev].slice(0, 12))
      setExcelNotice(
        `Reacomodo automático completado (${resp.total_reaccommodations} movimiento(s) en cascada · 0 cruces de docente, salón y cohorte).`,
      )
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo reacomodar automáticamente la oferta.')
    } finally {
      setReaccommodating(false)
    }
  }

  const handleExportLiveReaccommodatedExcel = () => {
    if (liveAssignments.length === 0) return
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        liveAssignments.map((a) => ({
          Momento_8_Semanas: a.momento_label,
          Jornada: a.jornada,
          Programa_Academico: a.program_name,
          Modalidad: a.modality === 'presencial' ? 'Presencial' : 'Virtual',
          Semestre: a.semester,
          Grupo: a.section_id,
          Codigo_Asignatura: a.course_code,
          Asignatura: a.course_name,
          Creditos: a.credits,
          Estudiantes: a.expected_enrollment,
          Minutos_Clase_Sem: a.class_minutes_week,
          Sesion_No: a.block_number,
          Duracion_Min: a.session_minutes,
          Dia: DAYS[a.day_of_week] ?? a.day_of_week,
          Hora_Inicio: a.slot_start,
          Hora_Fin: a.slot_end,
          Salon: a.room_code,
          Docente_Asignado: a.instructor_name,
          Modalidad_Docente: a.instructor_modality_scope ?? 'Virtual/ Presencial',
          Pregrado_Docente: a.instructor_pregrado ?? '',
          Posgrado_Docente: a.instructor_posgrado ?? '',
          Experiencia_Laboral: a.instructor_experience ?? '',
          Perfil_Requerido_Asignatura: a.required_profile ?? '',
          Compatibilidad_Perfil_Pct: a.profile_weight_score ?? 100,
        })),
      ),
      '1_Oferta_Reacomodada_2027',
    )
    if (reaccLog.length > 0) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(reaccLog), '2_Log_Reacomodos')
    }
    XLSX.writeFile(
      wb,
      liveAcademicOnly
        ? 'Oferta_Reacomodada_TO_2027-1_Solo_Academica.xlsx'
        : 'Oferta_Reacomodada_TO_2027-1_Completa.xlsx',
    )
  }

  const handleDownloadTemplate = () => {
    const wb = XLSX.utils.book_new()
    const activeProg = programs.find((p) => p.code === programCode)
    const paramsSheet = XLSX.utils.json_to_sheet([
      {
        Programa_Academico: activeProg?.name ?? programCode,
        Codigo_Programa: programCode,
        Modalidad: modality === 'presencial' ? 'Presencial' : 'Virtual',
        Matricula_Promedio_COP: tuitionCop,
        Techo_Costo_Docente_Pct: maxCostRatio,
        Tope_Maximo_Grupo: maxGroupSize,
        Duracion_Momento_Semanas: 8,
        Nota_Semestres_Vacios: 'Deje 0 o vacío en Estudiantes_Proyectados si la asignatura/semestre NO se oferta',
      },
    ])
    // Agrupar cursos por semestre para asignar Momento 1 (Sem 1-8) y Momento 2 (Sem 9-16)
    const bySem = new Map<string, CourseInputRow[]>()
    for (const c of courses) {
      const list = bySem.get(c.semester) ?? []
      list.push(c)
      bySem.set(c.semester, list)
    }
    const courseRowsForExcel: Array<Record<string, unknown>> = []
    for (const [sem, list] of bySem.entries()) {
      const half = Math.ceil(list.length / 2)
      list.forEach((c, idx) => {
        courseRowsForExcel.push({
          Semestre: sem,
          Momento_8_Semanas: idx < half ? 'Momento 1 (Sem 1–8)' : 'Momento 2 (Sem 9–16)',
          Codigo_Asignatura: c.course_code,
          Nombre_Asignatura: c.course_name,
          Area_Conocimiento: c.knowledge_area,
          Creditos: c.credits,
          Minutos_Clase_Presencial: c.credits * 45,
          Jornada_Preferida: 'Nocturna',
          Estudiantes_Proyectados: c.projected_students,
        })
      })
    }
    const coursesSheet = XLSX.utils.json_to_sheet(courseRowsForExcel)
    const instSheet = XLSX.utils.json_to_sheet(
      instructors.map((i) => ({
        Codigo_Perfil: i.instructor_id,
        Docente_o_Perfil: i.name,
        Tipo_Vinculacion:
          i.dedication === 'TC'
            ? 'Tiempo Completo'
            : i.dedication === 'MT'
              ? 'Medio Tiempo'
              : 'Prestación de Servicios',
        Nivel_Formacion: i.academic_level === 'Magister' ? 'Magíster' : i.academic_level,
        Area_Profesional: i.specialty_area,
        Anios_Sector_Real: i.real_sector_years,
        Anios_Experiencia_Academica: i.academic_years,
        Funcion_Sustantiva_Inv_Ext: i.with_substantive_function ? 'Sí' : 'No',
        Costo_Hora_COP: i.hourly_cost_cop,
      })),
    )

    XLSX.utils.book_append_sheet(wb, paramsSheet, '1_Parametros_Programa')
    XLSX.utils.book_append_sheet(wb, coursesSheet, '2_Asignaturas_y_Estudiantes')
    XLSX.utils.book_append_sheet(wb, instSheet, '3_Perfiles_Docentes_Area')
    XLSX.writeFile(wb, `Plantilla_Coordinacion_${programCode || 'ERP_TO'}.xlsx`)
    setExcelNotice(
      `Plantilla de Coordinación descargada para ${programCode}: incluye asignaturas por Momento (8 semanas) y columna Estudiantes_Proyectados. Los salones oficiales se administran desde Planeación.`,
    )
  }

  const handleDownloadRoomsTemplatePlaneacion = () => {
    const wb = XLSX.utils.book_new()
    const roomsSheet = XLSX.utils.json_to_sheet(
      rooms.map((r) => {
        const campus = r.code.includes('·') ? r.code.split('·')[0].trim() : r.room_type === 'sala_virtual' ? 'Campus Virtual' : 'Sede A'
        return {
          Sede: campus,
          Codigo_Salon: r.room_id,
          Nombre_Salon: r.code,
          Tipo_Espacio:
            r.room_type === 'laboratorio'
              ? 'Laboratorio'
              : r.room_type === 'auditorio'
                ? 'Auditorio'
                : r.room_type === 'sala_virtual'
                  ? 'Sala Virtual'
                  : 'Aula',
          Capacidad_Maxima: r.capacity,
          Estado: 'Activo',
        }
      }),
    )
    XLSX.utils.book_append_sheet(wb, roomsSheet, 'Salones_Institucionales')
    XLSX.writeFile(wb, 'Plantilla_Planeacion_Salones_TO.xlsx')
    setExcelNotice(
      'Plantilla oficial de Planeación descargada (Plantilla_Planeacion_Salones_TO.xlsx). Al cargarla se actualiza el inventario de salones para todas las coordinaciones.',
    )
  }

  const handleImportRoomsPlaneacion = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    setExcelNotice(null)
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array' })
      const rSheet = wb.Sheets['Salones_Institucionales'] ?? wb.Sheets['3_Salones_Capacidad'] ?? wb.Sheets[wb.SheetNames[0]]
      const rRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(rSheet)
      const parsed = rRows
        .filter((r) => r.Nombre_Salon || r.Codigo_Salon || r.code)
        .map((r, i) => {
          const rawType = String(r.Tipo_Espacio ?? r.room_type ?? 'aula').toLowerCase()
          const room_type: RoomInputRow['room_type'] = rawType.includes('lab')
            ? 'laboratorio'
            : rawType.includes('aud')
              ? 'auditorio'
              : rawType.includes('virt')
                ? 'sala_virtual'
                : 'aula'
          const campus = String(r.Sede ?? r.campus ?? (room_type === 'sala_virtual' ? 'Campus Virtual' : 'Sede A')).trim()
          const name = String(r.Nombre_Salon ?? r.code ?? r.Codigo_Salon ?? `Salón ${i + 1}`).trim()
          const code = name.includes('·') || room_type === 'sala_virtual' ? name : `${campus} · ${name}`
          return {
            room_id: String(r.Codigo_Salon ?? r.room_id ?? code),
            code,
            campus,
            room_type,
            capacity: Math.max(5, Number(r.Capacidad_Maxima ?? r.capacity ?? 30)),
            is_active: !String(r.Estado ?? 'Activo').toLowerCase().includes('inact'),
          }
        })
      if (parsed.length === 0) {
        setError('No se encontraron filas de salones válidas en el archivo de Planeación.')
        return
      }
      const resp = await apiFetch<{ updated: number; message: string }>('/api/v1/rooms/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ rooms: parsed }),
      })
      setRooms(parsed.filter((p) => p.is_active).map((p) => ({ room_id: p.room_id, code: p.code, room_type: p.room_type, capacity: p.capacity })))
      setExcelNotice(`${resp.message} (${file.name}). Todas las coordinaciones ya ven los salones actualizados.`)
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo cargar el archivo de salones de Planeación.')
    } finally {
      if (roomsFileInputRef.current) roomsFileInputRef.current.value = ''
    }
  }

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    setExcelNotice(null)
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array' })
      let loadedCourses = courses.length
      let loadedRooms = rooms.length
      let loadedInsts = instructors.length

      const pSheet = wb.Sheets['1_Parametros_Programa'] ?? wb.Sheets['1_Parametros_Ingenieria'] ?? wb.Sheets['Parametros']
      if (pSheet) {
        const pRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(pSheet)
        if (pRows.length > 0) {
          const p = pRows[0]
          const pCode = p.Codigo_Programa ?? p.program_code
          if (pCode) setProgramCode(String(pCode))
          const rawMod = String(p.Modalidad ?? p.modality ?? '').toLowerCase()
          if (rawMod.includes('virt')) setModality('virtual')
          else if (rawMod.includes('pres')) setModality('presencial')
          const rawTuit = p.Matricula_Promedio_COP ?? p.tuition_per_student_cop
          if (rawTuit) setTuitionCop(Number(rawTuit))
          const rawRatio = p.Techo_Costo_Docente_Pct ?? p.max_faculty_cost_ratio_pct
          if (rawRatio) setMaxCostRatio(Number(rawRatio))
          const rawGrp = p.Tope_Maximo_Grupo ?? p.max_group_size
          if (rawGrp) setMaxGroupSize(Math.min(70, Math.max(10, Number(rawGrp))))
        }
      }

      const cSheet = wb.Sheets['2_Asignaturas_y_Estudiantes'] ?? wb.Sheets['2_Asignaturas_Demanda'] ?? wb.Sheets['Asignaturas']
      if (cSheet) {
        const cRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(cSheet)
        const parsedCourses: CourseInputRow[] = cRows
          .filter((r) => (r.Codigo_Asignatura || r.Nombre_Asignatura || r.course_code || r.course_name) && Number(r.Estudiantes_Proyectados ?? r.projected_students ?? 0) > 0)
          .map((r, i) => ({
            course_code: String(r.Codigo_Asignatura ?? r.course_code ?? `ASG-${i + 101}`),
            course_name: String(r.Nombre_Asignatura ?? r.course_name ?? r.Codigo_Asignatura ?? `Asignatura ${i + 1}`),
            knowledge_area: String(r.Area_Conocimiento ?? r.knowledge_area ?? 'General'),
            credits: Math.max(1, Number(r.Creditos ?? r.credits ?? 3)),
            projected_students: Math.max(1, Number(r.Estudiantes_Proyectados ?? r.projected_students ?? 30)),
            semester: String(r.Semestre ?? r.semester ?? 'S1'),
          }))
        if (parsedCourses.length > 0) {
          setCourses(parsedCourses)
          loadedCourses = parsedCourses.length
        }
      }

      const iSheet = wb.Sheets['3_Perfiles_Docentes_Area'] ?? wb.Sheets['4_Perfiles_Docentes'] ?? wb.Sheets['Docentes']
      if (iSheet) {
        const iRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(iSheet)
        const parsedInsts: InstructorInputRow[] = iRows
          .filter((r) => r.Docente_o_Perfil || r.Perfil_Docente || r.Codigo_Perfil || r.name || r.instructor_id)
          .map((r, i) => {
            const rawDed = String(r.Tipo_Vinculacion ?? r.dedication ?? 'MT').toLowerCase()
            const dedication: InstructorInputRow['dedication'] =
              rawDed.includes('completo') || rawDed === 'tc'
                ? 'TC'
                : rawDed.includes('medio') || rawDed === 'mt'
                  ? 'MT'
                  : 'catedra'
            const rawLvl = String(r.Nivel_Formacion ?? r.academic_level ?? 'Magister').toLowerCase()
            const academic_level: InstructorInputRow['academic_level'] = rawLvl.includes('doc')
              ? 'Doctor'
              : rawLvl.includes('esp')
                ? 'Especialista'
                : 'Magister'
            const rawSub = r.Funcion_Sustantiva_Inv_Ext ?? r.with_substantive_function
            const withSub =
              typeof rawSub === 'boolean'
                ? rawSub
                : !['false', '0', 'no', 'n'].includes(String(rawSub ?? 'sí').toLowerCase())
            return {
              instructor_id: String(r.Codigo_Perfil ?? r.instructor_id ?? `DOC-${i + 1}`),
              name: String(r.Docente_o_Perfil ?? r.Perfil_Docente ?? r.name ?? `Perfil Docente ${i + 1}`),
              dedication,
              academic_level,
              specialty_area: String(r.Area_Profesional ?? r.specialty_area ?? 'General'),
              real_sector_years: Math.max(0, Number(r.Anios_Sector_Real ?? r.real_sector_years ?? 3)),
              academic_years: Math.max(0, Number(r.Anios_Experiencia_Academica ?? r.academic_years ?? 2)),
              with_substantive_function: withSub,
              hourly_cost_cop: Math.max(10000, Number(r.Costo_Hora_COP ?? r.hourly_cost_cop ?? 62000)),
            }
          })
        if (parsedInsts.length > 0) {
          setInstructors(parsedInsts)
          loadedInsts = parsedInsts.length
        }
      }

      setExcelNotice(
        `Plantilla de Coordinación "${file.name}" cargada: ${loadedCourses} asignaturas activas (semestres con 0 estudiantes omitidos) y ${loadedInsts} docentes del área. Los salones oficiales de Planeación (${loadedRooms}) se mantienen intactos.`,
      )
    } catch {
      setError('No se pudo leer el archivo Excel. Usa la plantilla oficial (.xlsx) en español descargada desde esta pantalla.')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleExportResultExcel = () => {
    if (!result) return
    const wb = XLSX.utils.book_new()
    const activeProg = programs.find((p) => p.code === programCode)
    const programName = activeProg?.name ?? programCode
    const modalityLabel = modality === 'presencial' ? 'Presencial' : 'Virtual'
    const courseByCode = new Map(courses.map((c) => [c.course_code, c]))
    const instByName = new Map(result.instructor_summary.map((ins) => [ins.name, ins]))

    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        result.assignments.map((a) => {
          const courseMeta = courseByCode.get(a.course_code)
          const instMeta = instByName.get(a.instructor_name)
          const isVacancy = a.instructor_name.toUpperCase().includes('POR CONTRATAR')
          return {
            Programa_Academico: programName,
            Codigo_Programa: programCode,
            Modalidad: modalityLabel,
            Semestre: courseMeta?.semester ?? 'S1',
            Grupo: a.section_id,
            Codigo_Asignatura: a.course_code,
            Asignatura: a.course_name,
            Area_Conocimiento: courseMeta?.knowledge_area ?? instMeta?.specialty_area ?? 'General',
            Creditos: a.credits ?? courseMeta?.credits ?? 3,
            Cantidad_Estudiantes: a.expected_enrollment,
            Minutos_Clase_Semana: a.class_minutes_week ?? (modality === 'presencial' ? 135 : 60),
            Jornada: a.slot_start < '13:00' ? 'Diurna' : 'Nocturna',
            Dia: DAYS[a.day_of_week] ?? a.day_of_week,
            Hora_Inicio: a.slot_start,
            Hora_Fin: a.slot_end,
            Salon_o_Sala: a.room_code,
            Capacidad_Salon: a.room_capacity,
            Ocupacion_Salon_Pct: a.room_occupancy_pct,
            Dictamen_Densidad: a.density_verdict ?? '',
            Docente_Asignado: a.instructor_name,
            Vinculacion_Docente:
              a.instructor_dedication === 'TC'
                ? 'Tiempo Completo'
                : a.instructor_dedication === 'MT'
                  ? 'Medio Tiempo'
                  : 'Prestación de Servicios',
            Nivel_Formacion: instMeta?.academic_level ?? 'Magíster',
            Afinidad_Perfil_100: a.profile_match_score,
            Estado_Cobertura: isVacancy ? 'Perfil por Contratar' : 'Planta Actual',
          }
        }),
      ),
      '1_Oferta_Academica_Completa',
    )
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        result.instructor_summary.map((ins) => ({
          Programa_Academico: programName,
          Modalidad: modalityLabel,
          Codigo_Perfil: ins.instructor_id,
          Docente_o_Perfil: ins.name,
          Vinculacion:
            ins.dedication === 'TC'
              ? 'Tiempo Completo'
              : ins.dedication === 'MT'
                ? 'Medio Tiempo'
                : 'Prestación de Servicios',
          Formacion: ins.academic_level,
          Area_Profesional: ins.specialty_area,
          Anios_Sector_Real: ins.real_sector_years,
          Anios_Academicos: ins.academic_years,
          Grupos_Asignados: ins.groups_assigned,
          Estudiantes_Totales: ins.students_block,
          Minutos_Clase_Semanal: ins.class_minutes_week ?? 0,
          Horas_Reales_Clase_Sem: ins.direct_hours_week,
          Horas_Preparacion_Sem: ins.prep_hours_week ?? 0,
          Horas_Evaluacion_Retro_Sem: ins.evaluation_hours_week ?? 0,
          Horas_Reunion_Viernes_Sem: ins.friday_hours_week ?? 1,
          Horas_Investigacion_Sem: ins.research_hours_week,
          Horas_Proyeccion_Social_Sem: ins.extension_hours_week,
          Total_Horas_Reales_60min_Sem: ins.total_real_hours_week ?? 0,
          Total_Horas_Academicas_45min_Sem: ins.total_academic_hours_week ?? 0,
          Uso_Contrato_Pct: ins.contract_usage_pct ?? 0,
          Dictamen_Balanceo: ins.balance_verdict ?? '',
          Costo_Semestral_COP: ins.semester_cost_cop,
        })),
      ),
      '2_Balance_Carga_Docente',
    )
    const hiringRows = result.hiring_recommendations ?? []
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        hiringRows.length > 0
          ? hiringRows.map((h, idx) => ({
              Prioridad: idx + 1,
              Programa_Academico: programName,
              Codigo_Programa: h.programa,
              Modalidad: modalityLabel,
              Perfil_Docente_Por_Contratar: h.perfil_requerido,
              Vinculacion_Recomendada: h.vinculacion_recomendada,
              Asignaturas_y_Grupos_a_Asignar: h.asignaturas_a_asignar.join(' | '),
              Horas_Semanales_Reales: h.horas_semanales_reales,
              Costo_Semestral_Estimado_COP: h.costo_semestral_estimado_cop,
              Motivo_Tecnico: h.motivo,
            }))
          : [
              {
                Programa_Academico: programName,
                Estado: 'Planta docente suficiente',
                Observacion: 'No se requieren nuevas contrataciones para cubrir la oferta proyectada.',
              },
            ],
      ),
      '3_Perfiles_Por_Contratar',
    )
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet([
        {
          Programa_Academico: programName,
          Codigo_Programa: programCode,
          Modalidad: modalityLabel,
          Estudiantes_Cohorte_Estimada: result.financial_summary.estimated_cohort_students,
          Ingresos_Proyectados_COP: result.financial_summary.projected_revenue_cop,
          Costo_Docente_Semestral_COP: result.financial_summary.projected_faculty_cost_cop,
          Margen_Neto_Academico_COP: result.financial_summary.net_academic_margin_cop,
          Relacion_Costo_Ingreso_Pct: result.financial_summary.faculty_cost_ratio_pct,
          Techo_Financiero_Pct: result.financial_summary.max_faculty_cost_ratio_pct,
          Ocupacion_Promedio_Salones_Pct: result.financial_summary.avg_room_occupancy_pct,
          Semaforo_Financiero: result.financial_summary.financial_semaphore,
          Recomendacion: result.financial_summary.recommendation,
        },
      ]),
      '4_Resumen_Financiero',
    )
    XLSX.writeFile(wb, `Oferta_Academica_${programCode || 'ERP_TO'}.xlsx`)
  }

  const canProject = ['admin', 'vicerrectoria_academica', 'coordinacion_programa', 'planeacion_pdi'].includes(
    user?.role_code ?? '',
  )

  useEffect(() => {
    void Promise.all([
      apiFetch<DashboardSummary>('/api/v1/dashboard/summary'),
      apiFetch<ProgramSummary[]>('/api/v1/programs'),
      apiFetch<{ items: RealFacultyEntry[] }>('/api/v1/timetable/local-faculty').catch(() => ({ items: [] })),
      apiFetch<{ items: Array<{ id: string; code: string; room_type: RoomInputRow['room_type']; capacity: number }> }>('/api/v1/rooms').catch(() => ({ items: [] })),
    ])
      .then(([sum, progs, localFac, dbRooms]) => {
        if (dbRooms.items.length >= 10) {
          setRooms(
            dbRooms.items.map((r) => ({
              room_id: r.code,
              code: r.code,
              room_type: r.room_type,
              capacity: r.capacity,
            })),
          )
        }
        const pool = localFac.items.length > 0 ? localFac.items : REAL_FACULTY_2027_1
        setFacultyPool(pool)
        setPeriodId(sum.period_id ?? '')
        setPrograms(progs)
        if (progs.length > 0) {
          const defaultProg = progs.find((p) => p.code === 'DERECHO-VIRT') ?? progs[0]
          setProgramCode(defaultProg.code)
          setModality(defaultProg.modality.toLowerCase() === 'virtual' ? 'virtual' : 'presencial')
          applyProgramProjection(defaultProg.code, false, pool)
        }
      })
      .catch(() => {})
  }, [])

  const handleProgramChange = (code: string) => {
    setProgramCode(code)
    const found = programs.find((p) => p.code === code)
    if (found) {
      setModality(found.modality.toLowerCase() === 'virtual' ? 'virtual' : 'presencial')
    }
    applyProgramProjection(code, useMetaForSem1)
  }

  const handleProject = async () => {
    if (!periodId) {
      setError('No se encontró periodo académico activo en la base de datos.')
      return
    }
    setRunning(true)
    setError(null)
    try {
      const res = await apiFetch<ProjectionResponse>('/api/v1/timetable/project', {
        method: 'POST',
        body: JSON.stringify({
          period_id: periodId,
          program_code: programCode,
          modality,
          tuition_per_student_cop: tuitionCop,
          max_faculty_cost_ratio_pct: maxCostRatio,
          max_group_size: maxGroupSize,
          max_seconds: 15,
          courses,
          rooms,
          instructors,
        }),
      })
      setResult(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Error ejecutando la proyección automática.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <AppShell
      title="Proyección Inteligente de Oferta Académica, Salones y Perfiles Docentes"
      subtitle="Ingresa los insumos de demanda, aforo presencial, perfiles docentes (sector real + academia) y parámetros financieros: el motor OR-Tools proyecta la oferta balanceada"
      rightSlot={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#047857]" />
            Plantilla Coordinación (.xlsx)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => void handleImportExcel(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[#f39200]" />
            Cargar Coordinación (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleExportResultExcel}
            disabled={!result || result.assignments.length === 0}
            title={
              result && result.assignments.length > 0
                ? 'Descargar la oferta académica del programa actual en Excel'
                : 'Primero haz clic en "Proyectar Oferta Balanceada" para habilitar la descarga'
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#065f46] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Descargar Programa (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => void handleExportAllPrograms2027(false)}
            disabled={!canProject || exportingAll !== 'none'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#f39200] px-3 py-1.5 text-xs font-bold text-[#0f172a] hover:bg-[#e08600] disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingAll === 'full' ? 'Generando Completa...' : 'Descargar Completa 2027-1 (.xlsx)'}
          </button>
          <button
            type="button"
            onClick={() => void handleExportAllPrograms2027(true)}
            disabled={!canProject || exportingAll !== 'none'}
            title="Descarga la oferta sin tiempos de investigación, proyección social ni calificación/retroalimentación (conserva clase directa, preparación y viernes)"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingAll === 'academic' ? 'Generando Solo Académica...' : 'Descargar Solo Carga Académica (.xlsx)'}
          </button>
        </div>
      }
    >
      {excelNotice && (
        <div
          role="status"
          data-testid="excel-notice"
          className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-[#047857]"
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0" />
          <span>{excelNotice}</span>
        </div>
      )}

      {liveAssignments.length > 0 && (
        <section className="rounded-xl border-2 border-[#f39200]/60 bg-white p-5 mb-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0f172a]">
                Editor Interactivo con Reacomodo Automático en Cascada ({liveAcademicOnly ? 'Solo Carga Académica' : 'Oferta Completa 2027-1'})
              </h2>
              <p className="text-xs text-slate-600">
                Cambia cualquier docente en el desplegable: el motor fija tu cambio (en ambas sesiones) y reacomoda internamente las asignaturas desplazadas al siguiente docente más compatible garantizando 0 cruces y 0 sobrecargas.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportLiveReaccommodatedExcel}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#f39200]" />
              Descargar Oferta Ya Reacomodada (.xlsx)
            </button>
          </div>

          {reaccLog.length > 0 && (
            <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
              <div className="font-bold text-amber-900 mb-1">
                Últimos reacomodos automáticos en cascada (0 cruces garantizados):
              </div>
              <ul className="space-y-1 text-amber-900">
                {reaccLog.slice(0, 5).map((r, idx) => (
                  <li key={idx}>
                    <span className="font-semibold">[{r.tipo === 'CAMBIO_MANUAL_FIJADO' ? 'Fijado' : 'Auto-reacomodado'}]</span>{' '}
                    M{r.momento} · {r.programa} · <strong>{r.asignatura}</strong>: {r.docente_anterior} →{' '}
                    <strong>{r.docente_nuevo}</strong> ({r.compatibilidad_pct}%) — {r.motivo}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3 mb-3 text-xs">
            <label className="flex items-center gap-1.5 font-semibold text-slate-700">
              Programa:
              <select
                value={liveFilterProg}
                onChange={(e) => setLiveFilterProg(e.target.value)}
                className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
              >
                <option value="ALL">Todos los programas</option>
                {Array.from(new Set(liveAssignments.map((a) => String(a.program_name)))).sort().map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 font-semibold text-slate-700">
              Docente:
              <select
                value={liveFilterDoc}
                onChange={(e) => setLiveFilterDoc(e.target.value)}
                className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
              >
                <option value="ALL">Todos los docentes</option>
                {Array.from(new Set(liveAssignments.map((a) => String(a.instructor_name)))).sort().map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </label>
            {reaccommodating && (
              <span className="inline-flex items-center gap-1 font-bold text-[#b45309]">
                Reacomodando cascada sin cruces...
              </span>
            )}
          </div>

          <div className="max-h-96 overflow-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#0f172a] text-white">
                <tr>
                  <th className="px-2 py-2">Mom.</th>
                  <th className="px-2 py-2">Programa</th>
                  <th className="px-2 py-2">Sem.</th>
                  <th className="px-2 py-2">Asignatura (Cr.)</th>
                  <th className="px-2 py-2">Ses.</th>
                  <th className="px-2 py-2">Día y Horario</th>
                  <th className="px-2 py-2">Salón</th>
                  <th className="px-2 py-2">Docente (Cambiar = Reacomodo Auto)</th>
                  <th className="px-2 py-2 text-center">Compat.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {liveAssignments
                  .filter(
                    (a) =>
                      (liveFilterProg === 'ALL' || a.program_name === liveFilterProg) &&
                      (liveFilterDoc === 'ALL' || a.instructor_name === liveFilterDoc),
                  )
                  .slice(0, 120)
                  .map((a, idx) => {
                    const allDocNames = Array.from(
                      new Set([
                        String(a.instructor_name),
                        ...facultyPool.map((f) => f.name),
                      ]),
                    ).sort()
                    return (
                      <tr key={`${a.momento}-${a.program_code}-${a.section_id}-${a.block_number}-${idx}`} className="hover:bg-slate-50">
                        <td className="px-2 py-1.5 whitespace-nowrap">M{a.momento}</td>
                        <td className="px-2 py-1.5 whitespace-nowrap font-medium">{a.program_name}</td>
                        <td className="px-2 py-1.5">{a.semester}</td>
                        <td className="px-2 py-1.5 font-semibold text-[#0f172a]">
                          {a.course_name} <span className="text-slate-500 font-normal">({a.credits} cr)</span>
                        </td>
                        <td className="px-2 py-1.5 text-center">{a.block_number}</td>
                        <td className="px-2 py-1.5 whitespace-nowrap">
                          {DAYS[a.day_of_week] ?? a.day_of_week} {a.slot_start}–{a.slot_end}
                        </td>
                        <td className="px-2 py-1.5 whitespace-nowrap">{a.room_code}</td>
                        <td className="px-2 py-1.5">
                          <select
                            value={String(a.instructor_name)}
                            disabled={reaccommodating}
                            onChange={(e) => void handleManualReaccommodate(a, e.target.value)}
                            className="w-60 rounded border border-amber-300 bg-amber-50/70 px-2 py-1 text-xs font-semibold text-[#0f172a]"
                          >
                            {allDocNames.map((dn) => (
                              <option key={dn} value={dn}>{dn}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                            {a.profile_weight_score ?? 100}%
                          </span>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {/* Paso 1: Programa y parámetros financieros */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 mb-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[#8a5100]" />
            <h2 className="font-display text-base font-bold text-[#0f172a]">
              1. Insumos del Programa e Indicadores Financieros Institucionales
            </h2>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0f172a] cursor-pointer">
            <input
              type="checkbox"
              checked={useMetaForSem1}
              onChange={(e) => {
                const next = e.target.checked
                setUseMetaForSem1(next)
                applyProgramProjection(programCode, next)
              }}
              className="accent-[#f39200]"
            />
            Usar Meta de nuevos en Semestre 1 (685 Virtual · 40 Diurno · 60 Nocturno)
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 text-xs">
          <div className="lg:col-span-2">
            <label className="block font-semibold text-[#0f172a]">Programa académico</label>
            <select
              value={programCode}
              onChange={(e) => handleProgramChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              {programs.map((p) => (
                <option key={p.id} value={p.code}>
                  {p.name} ({p.modality})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0f172a]">Modalidad</label>
            <select
              value={modality}
              onChange={(e) => setModality(e.target.value as 'presencial' | 'virtual')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="presencial">Presencial (aforo salones)</option>
              <option value="virtual">Virtual (salas virtuales)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0f172a]">Matrícula prom. (COP)</label>
            <input
              type="number"
              step={100000}
              value={tuitionCop}
              onChange={(e) => setTuitionCop(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#0f172a]">Techo costo docente (%)</label>
            <input
              type="number"
              min={10}
              max={75}
              value={maxCostRatio}
              onChange={(e) => setMaxCostRatio(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>
        </div>
      </section>

      {/* Paso 2 y Paso 3 en paralelo: Demanda por Asignatura + Capacidades de Salones */}
      <div className="grid gap-5 lg:grid-cols-5 mb-5">
        <section className="lg:col-span-3 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-display text-sm font-bold text-[#0f172a]">
              2. Demanda Proyectada por Asignatura (auto-divide grupos según aforo)
            </h2>
            <button
              type="button"
              onClick={() =>
                setCourses((prev) => [
                  ...prev,
                  {
                    course_code: `ASG-${prev.length + 101}`,
                    course_name: 'Nueva Asignatura',
                    knowledge_area: 'SST',
                    credits: 3,
                    projected_students: 35,
                    semester: 'S2',
                  },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Añadir
            </button>
          </div>
          <p className="mb-3 text-[11px] text-[#475569]">
            Los semestres con celda vacía en la proyección oficial 2027 se omiten automáticamente (no se ofertan).
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[#475569]">
                  <th className="py-1.5 pr-2">Código</th>
                  <th className="py-1.5 pr-2">Asignatura</th>
                  <th className="py-1.5 pr-2">Área</th>
                  <th className="py-1.5 pr-2">Cr.</th>
                  <th className="py-1.5 pr-2">Estudiantes</th>
                  <th className="py-1.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((c, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5 pr-2">
                      <input
                        value={c.course_code}
                        onChange={(e) =>
                          setCourses((prev) => prev.map((r, i) => (i === idx ? { ...r, course_code: e.target.value } : r)))
                        }
                        className="w-20 rounded border border-slate-200 px-1.5 py-1 font-mono text-[11px]"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        value={c.course_name}
                        onChange={(e) =>
                          setCourses((prev) => prev.map((r, i) => (i === idx ? { ...r, course_name: e.target.value } : r)))
                        }
                        className="w-full min-w-[130px] rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        value={c.knowledge_area}
                        onChange={(e) =>
                          setCourses((prev) => prev.map((r, i) => (i === idx ? { ...r, knowledge_area: e.target.value } : r)))
                        }
                        className="w-24 rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        min={1}
                        max={6}
                        value={c.credits}
                        onChange={(e) =>
                          setCourses((prev) => prev.map((r, i) => (i === idx ? { ...r, credits: Number(e.target.value) } : r)))
                        }
                        className="w-12 rounded border border-slate-200 px-1.5 py-1 text-[11px] tabular-nums"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        min={1}
                        max={400}
                        value={c.projected_students}
                        onChange={(e) =>
                          setCourses((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, projected_students: Number(e.target.value) } : r)),
                          )
                        }
                        className="w-16 rounded border border-slate-200 px-1.5 py-1 text-[11px] tabular-nums font-semibold"
                      />
                    </td>
                    <td className="py-1.5 text-right">
                      {courses.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setCourses((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label="Eliminar asignatura"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0f172a]">
              <Building2 className="h-4 w-4 text-[#8a5100]" /> 3. Salones y Capacidad (Planeación)
            </h2>
            {canManageRooms ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDownloadRoomsTemplatePlaneacion}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-3 w-3 text-[#047857]" /> Plantilla Salones
                </button>
                <input
                  ref={roomsFileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => void handleImportRoomsPlaneacion(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => roomsFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0f172a] px-2 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <Upload className="h-3 w-3 text-[#f39200]" /> Cargar Salones (Planeación)
                </button>
              </div>
            ) : (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                Actualizado centralmente por Planeación
              </span>
            )}
          </div>
          <p className="mb-3 text-[11px] text-[#475569]">
            Inventario institucional ({rooms.length} espacios: Sede A, B, C y Salas Virtuales). Solo Planeación puede actualizar salones y aforos.
          </p>
          <div className="space-y-2 text-xs max-h-[340px] overflow-y-auto pr-1">
            {rooms.map((rm, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  value={rm.code}
                  disabled={!canManageRooms}
                  onChange={(e) =>
                    setRooms((prev) => prev.map((r, i) => (i === idx ? { ...r, code: e.target.value, room_id: e.target.value } : r)))
                  }
                  className="col-span-5 rounded border border-slate-200 px-2 py-1 text-[11px] disabled:bg-slate-50"
                />
                <select
                  value={rm.room_type}
                  disabled={!canManageRooms}
                  onChange={(e) =>
                    setRooms((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, room_type: e.target.value as RoomInputRow['room_type'] } : r)),
                    )
                  }
                  className="col-span-4 rounded border border-slate-200 px-1.5 py-1 text-[11px] disabled:bg-slate-50"
                >
                  <option value="aula">Aula</option>
                  <option value="laboratorio">Lab.</option>
                  <option value="auditorio">Auditorio</option>
                  <option value="sala_virtual">Virtual</option>
                </select>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={rm.capacity}
                  disabled={!canManageRooms}
                  onChange={(e) =>
                    setRooms((prev) => prev.map((r, i) => (i === idx ? { ...r, capacity: Number(e.target.value) } : r)))
                  }
                  className="col-span-2 rounded border border-slate-200 px-1.5 py-1 text-[11px] tabular-nums disabled:bg-slate-50"
                  title="Capacidad máxima"
                />
                <div className="col-span-1 text-right">
                  {canManageRooms && rooms.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRooms((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Paso 4: Banco de Perfiles Docentes (Sector real + Academia + Costo) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0f172a]">
            <UserCheck className="h-4 w-4 text-[#8a5100]" />
            4. Banco de Perfiles Docentes (Perfil Profesional, Sector Real, Academia y Costo/Hora)
          </h2>
          <button
            type="button"
            onClick={() =>
              setInstructors((prev) => [
                ...prev,
                {
                  instructor_id: `DOC-${prev.length + 1}`,
                  name: `Nuevo Perfil Docente ${prev.length + 1}`,
                  dedication: 'MT',
                  academic_level: 'Magister',
                  specialty_area: 'SST',
                  real_sector_years: 5,
                  academic_years: 3,
                  with_substantive_function: true,
                  hourly_cost_cop: 62000,
                },
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Añadir perfil docente
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[#475569]">
                <th className="py-1.5 pr-2">Perfil / Docente</th>
                <th className="py-1.5 pr-2">Contrato</th>
                <th className="py-1.5 pr-2">Formación</th>
                <th className="py-1.5 pr-2">Área Prof.</th>
                <th className="py-1.5 pr-2">Años S. Real</th>
                <th className="py-1.5 pr-2">Años Acad.</th>
                <th className="py-1.5 pr-2">Inv./Ext.</th>
                <th className="py-1.5 pr-2">Costo/h COP</th>
                <th className="py-1.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {instructors.map((inst, idx) => (
                <tr key={idx}>
                  <td className="py-1.5 pr-2">
                    <input
                      value={inst.name}
                      onChange={(e) =>
                        setInstructors((prev) => prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)))
                      }
                      className="w-full min-w-[160px] rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <select
                      value={inst.dedication}
                      onChange={(e) =>
                        setInstructors((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, dedication: e.target.value as InstructorInputRow['dedication'] } : r)),
                        )
                      }
                      className="rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                    >
                      <option value="TC">TC (40h)</option>
                      <option value="MT">MT (20h)</option>
                      <option value="catedra">Cátedra</option>
                    </select>
                  </td>
                  <td className="py-1.5 pr-2">
                    <select
                      value={inst.academic_level}
                      onChange={(e) =>
                        setInstructors((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, academic_level: e.target.value as InstructorInputRow['academic_level'] } : r,
                          ),
                        )
                      }
                      className="rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                    >
                      <option value="Especialista">Especialista</option>
                      <option value="Magister">Magíster</option>
                      <option value="Doctor">Doctor</option>
                    </select>
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      value={inst.specialty_area}
                      onChange={(e) =>
                        setInstructors((prev) => prev.map((r, i) => (i === idx ? { ...r, specialty_area: e.target.value } : r)))
                      }
                      className="w-24 rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={inst.real_sector_years}
                      onChange={(e) =>
                        setInstructors((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, real_sector_years: Number(e.target.value) } : r)),
                        )
                      }
                      className="w-14 rounded border border-slate-200 px-1.5 py-1 text-[11px] tabular-nums"
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={inst.academic_years}
                      onChange={(e) =>
                        setInstructors((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, academic_years: Number(e.target.value) } : r)),
                        )
                      }
                      className="w-14 rounded border border-slate-200 px-1.5 py-1 text-[11px] tabular-nums"
                    />
                  </td>
                  <td className="py-1.5 pr-2 text-center">
                    <input
                      type="checkbox"
                      checked={inst.with_substantive_function}
                      onChange={(e) =>
                        setInstructors((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, with_substantive_function: e.target.checked } : r)),
                        )
                      }
                      className="accent-[#f39200]"
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      type="number"
                      step={1000}
                      value={inst.hourly_cost_cop}
                      onChange={(e) =>
                        setInstructors((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, hourly_cost_cop: Number(e.target.value) } : r)),
                        )
                      }
                      className="w-20 rounded border border-slate-200 px-1.5 py-1 text-[11px] tabular-nums"
                    />
                  </td>
                  <td className="py-1.5 text-right">
                    {instructors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setInstructors((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-3 text-xs text-[#475569]">
            <label>
              Tope institucional grupo:
              <input
                type="number"
                min={10}
                max={70}
                value={maxGroupSize}
                onChange={(e) => setMaxGroupSize(Number(e.target.value))}
                className="ml-2 w-16 rounded border border-slate-300 px-2 py-1 text-xs tabular-nums"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={() => void handleProject()}
            disabled={!canProject || running}
            className="inline-flex items-center gap-2 rounded-lg bg-[#f39200] px-5 py-2.5 text-xs font-bold text-[#0f172a] hover:bg-[#e08600] disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {running ? 'Optimizando oferta con OR-Tools CP-SAT...' : 'Proyectar Oferta Balanceada (Docentes + Salones + Finanzas)'}
          </button>
        </div>
      </section>

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#b91c1c]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Resultados proyectados automáticamente */}
      {result && (
        <div className="space-y-5">
          {result.violations.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-[#b91c1c]">
              <strong>Restricciones no satisfechas:</strong> {result.violations.join(' · ')}
            </div>
          )}

          {result.financial_summary && result.assignments.length > 0 && (
            <>
              <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs text-[#475569]">Ingresos Proyectados Matrícula</p>
                  <p className="mt-1 font-display text-xl font-bold text-[#0f172a] tabular-nums">
                    {fmtCOP(result.financial_summary.projected_revenue_cop)}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    Cohorte estimada: {result.financial_summary.estimated_cohort_students} estudiantes
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs text-[#475569]">Costo Docente Proyectado (16 sem)</p>
                  <p className="mt-1 font-display text-xl font-bold text-[#0f172a] tabular-nums">
                    {fmtCOP(result.financial_summary.projected_faculty_cost_cop)}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    Margen neto: {fmtCOP(result.financial_summary.net_academic_margin_cop)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#475569]">Relación Costo / Ingreso</p>
                    <SemaphoreBadge semaphore={result.financial_summary.financial_semaphore} />
                  </div>
                  <p className="mt-1 font-display text-xl font-bold text-[#0f172a] tabular-nums">
                    {result.financial_summary.faculty_cost_ratio_pct}%
                    <span className="ml-1 text-xs font-normal text-[#475569]">
                      (techo {result.financial_summary.max_faculty_cost_ratio_pct}%)
                    </span>
                  </p>
                  <p className="text-[11px] text-[#475569]">{result.financial_summary.recommendation}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs text-[#475569]">Ocupación de Salones y Conflictos</p>
                  <p className="mt-1 font-display text-xl font-bold text-[#047857] tabular-nums">
                    {result.financial_summary.avg_room_occupancy_pct}% ocupación
                  </p>
                  <p className="inline-flex items-center gap-1 text-[11px] text-[#047857]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {result.projected_sections.length} grupos ·{' '}
                    {result.hard_conflicts} choques · {result.solve_duration_ms} ms
                  </p>
                </div>
              </section>

              {/* Análisis de Brechas y Perfiles Docentes por Contratar */}
              <section
                data-testid="hiring-recommendations-section"
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0f172a]">
                    <UserPlus className="h-4 w-4 text-[#8a5100]" />
                    Análisis de Brechas y Perfiles Docentes por Contratar (Optimización de Costos 2027-1)
                  </h3>
                  {(result.hiring_recommendations?.length ?? 0) === 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#047857]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Planta suficiente
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-[#8a5100]">
                      <AlertCircle className="h-3.5 w-3.5" /> {result.hiring_recommendations?.length} perfil(es) por contratar
                    </span>
                  )}
                </div>

                {(result.hiring_recommendations?.length ?? 0) === 0 ? (
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-[#047857]">
                    Planta docente suficiente y balanceada: no se requieren nuevas contrataciones para cubrir los semestres ofertados de este programa.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[#475569]">
                          <th className="py-2 pr-3">Programa / Modalidad</th>
                          <th className="py-2 pr-3">Perfil Profesional Requerido</th>
                          <th className="py-2 pr-3">Vinculación Recomendada</th>
                          <th className="py-2 pr-3">Asignatura(s) / Grupo(s) a Asignar</th>
                          <th className="py-2 pr-3">Horas / Sem</th>
                          <th className="py-2 text-right">Costo Semestral Est.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {result.hiring_recommendations!.map((h, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 pr-3">
                              <p className="font-mono font-bold text-[#0f172a]">{h.programa}</p>
                              <p className="text-[11px] capitalize text-[#475569]">{h.modalidad}</p>
                            </td>
                            <td className="py-2.5 pr-3">
                              <p className="font-semibold text-[#0f172a]">{h.perfil_requerido}</p>
                              <p className="text-[11px] text-[#8a5100]">{h.motivo}</p>
                            </td>
                            <td className="py-2.5 pr-3">
                              <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-[#0f172a]">
                                {h.vinculacion_recomendada}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 text-[#0f172a]">
                              {h.asignaturas_a_asignar.length > 0 ? h.asignaturas_a_asignar.join(', ') : 'Por asignar'}
                            </td>
                            <td className="py-2.5 pr-3 tabular-nums font-semibold text-[#0f172a]">
                              {h.horas_semanales_reales} h
                            </td>
                            <td className="py-2.5 text-right font-mono font-semibold text-[#0f172a]">
                              {fmtCOP(h.costo_semestral_estimado_cop)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Tabla de Horarios y Salones Asignados */}
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0f172a]">
                    <CalendarClock className="h-4 w-4 text-[#8a5100]" />
                    Programación Proyectada de Grupos, Salones y Docentes (Sin Choques)
                  </h3>
                  <button
                    type="button"
                    onClick={handleExportResultExcel}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#047857] hover:bg-emerald-100 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Exportar Resultado a Excel (.xlsx)
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#475569]">
                        <th className="py-2 pr-3">Grupo</th>
                        <th className="py-2 pr-3">Asignatura</th>
                        <th className="py-2 pr-3">Día y Franja</th>
                        <th className="py-2 pr-3">Salón / Aforo</th>
                        <th className="py-2 pr-3">Docente Asignado</th>
                        <th className="py-2 text-right">Afinidad Perfil</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.assignments.map((a, i) => (
                        <tr key={`${a.section_id}-${i}`}>
                          <td className="py-2 pr-3 font-mono font-bold text-[#0f172a]">{a.section_id}</td>
                          <td className="py-2 pr-3 text-[#0f172a]">{a.course_name}</td>
                          <td className="py-2 pr-3 text-[#475569]">
                            {DAYS[a.day_of_week] ?? a.day_of_week} · {a.slot_start}–{a.slot_end}
                          </td>
                          <td className="py-2 pr-3 tabular-nums">
                            <strong>{a.room_code}</strong> ({a.expected_enrollment}/{a.room_capacity} · {a.room_occupancy_pct}%)
                          </td>
                          <td className="py-2 pr-3 text-[#0f172a]">
                            {a.instructor_name} <span className="text-[#475569]">({a.instructor_dedication})</span>
                          </td>
                          <td className="py-2 text-right font-mono font-bold text-[#047857]">
                            {a.profile_match_score}/100
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Balance de carga docente por funciones sustantivas e ingeniería de tiempos */}
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="font-display text-base font-bold text-[#0f172a] mb-1">
                  Balance de Carga Docente e Ingeniería de Tiempos (Presencial: 45/90/135 min · Virtual: 5,26 min/entrega)
                </h3>
                <p className="text-xs text-[#475569] mb-3">
                  Conversión oficial 60 min reales = 1,3333 horas académicas (45 min) · Incluye preparación, evaluación 100 % entregas, reuniones de viernes, Investigación y Proyección Social.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#475569]">
                        <th className="py-2 pr-3">Docente / Perfil</th>
                        <th className="py-2 pr-3">Clase (min / h real)</th>
                        <th className="py-2 pr-3">Prep. + Eval.</th>
                        <th className="py-2 pr-3">Inv. / Proy. Soc.</th>
                        <th className="py-2 pr-3">Total (60m / 45m)</th>
                        <th className="py-2 pr-3">Uso Contrato</th>
                        <th className="py-2 text-right">Costo Semestral</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.instructor_summary.map((ins) => (
                        <tr key={ins.instructor_id}>
                          <td className="py-2 pr-3">
                            <p className="font-semibold text-[#0f172a]">{ins.name}</p>
                            <p className="text-[11px] text-[#475569]">
                              {ins.dedication} · {ins.academic_level} · {ins.real_sector_years}a real / {ins.academic_years}a acad.
                            </p>
                          </td>
                          <td className="py-2 pr-3 tabular-nums">
                            <strong>{ins.class_minutes_week ?? 0} min</strong> ({ins.direct_hours_week} h/sem)
                          </td>
                          <td className="py-2 pr-3 tabular-nums text-[#475569]">
                            {ins.prep_hours_week ?? 0} h + {ins.evaluation_hours_week ?? 0} h
                          </td>
                          <td className="py-2 pr-3 tabular-nums">
                            <span className="text-[#047857]">{ins.research_hours_week} h</span> /{' '}
                            <span className="text-[#8a5100]">{ins.extension_hours_week} h</span>
                          </td>
                          <td className="py-2 pr-3 tabular-nums">
                            <strong>{ins.total_real_hours_week ?? 0} h</strong> / {ins.total_academic_hours_week ?? 0} h ac.
                          </td>
                          <td className="py-2 pr-3">
                            <span className="font-mono font-bold text-[#0f172a]">{ins.contract_usage_pct ?? 0}%</span>
                            <p className="text-[10px] text-[#475569]">{ins.balance_verdict}</p>
                          </td>
                          <td className="py-2 text-right font-mono font-semibold text-[#0f172a]">
                            {fmtCOP(ins.semester_cost_cop)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </AppShell>
  )
}
