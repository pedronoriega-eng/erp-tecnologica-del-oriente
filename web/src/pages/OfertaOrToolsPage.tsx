import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Building2,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { SemaphoreBadge } from '../components/SemaphoreBadge'
import { useAuth } from '../context/AuthContext'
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
  groups_assigned: number
  direct_hours_week: number
  research_hours_week: number
  extension_hours_week: number
  students_block: number
  avg_profile_match: number
  semester_cost_cop: number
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

const INITIAL_ROOMS: RoomInputRow[] = [
  { room_id: 'AULA-201', code: 'Aula 201', room_type: 'aula', capacity: 40 },
  { room_id: 'AULA-202', code: 'Aula 202', room_type: 'aula', capacity: 45 },
  { room_id: 'LAB-SST-01', code: 'Lab. Higiene SST', room_type: 'laboratorio', capacity: 35 },
  { room_id: 'SALA-V-01', code: 'Sala Virtual 01', room_type: 'sala_virtual', capacity: 70 },
]

const INITIAL_INSTRUCTORS: InstructorInputRow[] = [
  {
    instructor_id: 'DOC-TC-01',
    name: 'Perfil TC · Esp./Mg. SST (Sector Real)',
    dedication: 'TC',
    academic_level: 'Magister',
    specialty_area: 'SST',
    real_sector_years: 8,
    academic_years: 5,
    with_substantive_function: true,
    hourly_cost_cop: 68000,
  },
  {
    instructor_id: 'DOC-MT-01',
    name: 'Perfil MT · Mg. Administración y Finanzas',
    dedication: 'MT',
    academic_level: 'Magister',
    specialty_area: 'Administración',
    real_sector_years: 6,
    academic_years: 4,
    with_substantive_function: true,
    hourly_cost_cop: 62000,
  },
  {
    instructor_id: 'DOC-CAT-01',
    name: 'Perfil Cátedra · Dr. Riesgos y Normativa',
    dedication: 'catedra',
    academic_level: 'Doctor',
    specialty_area: 'SST',
    real_sector_years: 10,
    academic_years: 7,
    with_substantive_function: false,
    hourly_cost_cop: 75000,
  },
]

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
  const [result, setResult] = useState<ProjectionResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const canProject = ['admin', 'vicerrectoria_academica', 'coordinacion_programa', 'planeacion_pdi'].includes(
    user?.role_code ?? '',
  )

  useEffect(() => {
    void Promise.all([
      apiFetch<DashboardSummary>('/api/v1/dashboard/summary'),
      apiFetch<ProgramSummary[]>('/api/v1/programs'),
    ])
      .then(([sum, progs]) => {
        setPeriodId(sum.period_id ?? '')
        setPrograms(progs)
        if (progs.length > 0) {
          setProgramCode(progs[0].code)
          setModality(progs[0].modality.toLowerCase() === 'virtual' ? 'virtual' : 'presencial')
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
    >
      {/* Paso 1: Programa y parámetros financieros */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 mb-5">
        <div className="flex items-center gap-2 mb-4">
          <Calculator className="h-4 w-4 text-[#8a5100]" />
          <h2 className="font-display text-base font-bold text-[#0f172a]">
            1. Insumos del Programa e Indicadores Financieros Institucionales
          </h2>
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
          <div className="flex items-center justify-between mb-3">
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
          <div className="flex items-center justify-between mb-3">
            <h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0f172a]">
              <Building2 className="h-4 w-4 text-[#8a5100]" /> 3. Salones y Capacidad
            </h2>
            <button
              type="button"
              onClick={() =>
                setRooms((prev) => [
                  ...prev,
                  { room_id: `AULA-${prev.length + 201}`, code: `Aula ${prev.length + 201}`, room_type: 'aula', capacity: 40 },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Salón
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {rooms.map((rm, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  value={rm.code}
                  onChange={(e) =>
                    setRooms((prev) => prev.map((r, i) => (i === idx ? { ...r, code: e.target.value, room_id: e.target.value } : r)))
                  }
                  className="col-span-5 rounded border border-slate-200 px-2 py-1 text-[11px]"
                />
                <select
                  value={rm.room_type}
                  onChange={(e) =>
                    setRooms((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, room_type: e.target.value as RoomInputRow['room_type'] } : r)),
                    )
                  }
                  className="col-span-4 rounded border border-slate-200 px-1.5 py-1 text-[11px]"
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
                  onChange={(e) =>
                    setRooms((prev) => prev.map((r, i) => (i === idx ? { ...r, capacity: Number(e.target.value) } : r)))
                  }
                  className="col-span-2 rounded border border-slate-200 px-1.5 py-1 text-[11px] tabular-nums"
                  title="Capacidad máxima"
                />
                <div className="col-span-1 text-right">
                  {rooms.length > 1 && (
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

              {/* Tabla de Horarios y Salones Asignados */}
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0f172a] mb-3">
                  <CalendarClock className="h-4 w-4 text-[#8a5100]" />
                  Programación Proyectada de Grupos, Salones y Docentes (Sin Choques)
                </h3>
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

              {/* Balance de carga docente por funciones sustantivas */}
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="font-display text-base font-bold text-[#0f172a] mb-3">
                  Balance de Carga Docente (Docencia · Investigación · Proyección Social) y Costo Semestral
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#475569]">
                        <th className="py-2 pr-3">Docente / Perfil</th>
                        <th className="py-2 pr-3">Experiencia (Real / Acad.)</th>
                        <th className="py-2 pr-3">Grupos / Est.</th>
                        <th className="py-2 pr-3">Docencia</th>
                        <th className="py-2 pr-3">Investigación</th>
                        <th className="py-2 pr-3">Extensión</th>
                        <th className="py-2 text-right">Costo Semestral</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.instructor_summary.map((ins) => (
                        <tr key={ins.instructor_id}>
                          <td className="py-2 pr-3">
                            <p className="font-semibold text-[#0f172a]">{ins.name}</p>
                            <p className="text-[11px] text-[#475569]">
                              {ins.dedication} · {ins.academic_level} · {ins.specialty_area}
                            </p>
                          </td>
                          <td className="py-2 pr-3 tabular-nums text-[#475569]">
                            {ins.real_sector_years} años real / {ins.academic_years} años acad.
                          </td>
                          <td className="py-2 pr-3 tabular-nums">
                            {ins.groups_assigned} gr. / {ins.students_block} est.
                          </td>
                          <td className="py-2 pr-3 font-semibold tabular-nums">{ins.direct_hours_week} h/sem</td>
                          <td className="py-2 pr-3 text-[#047857] tabular-nums">{ins.research_hours_week} h/sem</td>
                          <td className="py-2 pr-3 text-[#8a5100] tabular-nums">{ins.extension_hours_week} h/sem</td>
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
