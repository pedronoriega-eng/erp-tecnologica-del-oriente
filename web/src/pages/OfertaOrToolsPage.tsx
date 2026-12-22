import { useEffect, useState } from 'react'
import { AlertCircle, CalendarClock, CheckCircle2, Play } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useAuth } from '../context/AuthContext'
import { ApiError, apiFetch } from '../lib/api'
import type { DashboardSummary, TimetableSolveResponse } from '../types/erp'

const SAMPLE_PAYLOAD = {
  max_seconds: 10,
  max_group_size: 70,
  sections: [
    { id: 'SEC-IA-101', course_code: 'IA-101', students: 38, modality: 'presencial', allowed_slots: ['LUN_08_10', 'MAR_08_10'] },
    { id: 'SEC-SST-201', course_code: 'SST-201', students: 45, modality: 'virtual', allowed_slots: ['LUN_08_10', 'MIE_18_20'] },
    { id: 'SEC-ADM-301', course_code: 'ADM-301', students: 32, modality: 'presencial', allowed_slots: ['MAR_08_10', 'JUE_10_12'] },
  ],
  rooms: [
    { id: 'AULA-201', capacity: 45, modality: 'presencial' },
    { id: 'SALA-VIRTUAL-01', capacity: 70, modality: 'virtual' },
  ],
  instructors: [
    { id: 'DOC-TC-01', contract: 'TC', max_direct_hours: 22, students_current_block: 0 },
    { id: 'DOC-MT-01', contract: 'MT', max_direct_hours: 12, students_current_block: 0 },
  ],
}

export function OfertaOrToolsPage() {
  const { user } = useAuth()
  const [periodId, setPeriodId] = useState<string>('')
  const [maxGroupSize, setMaxGroupSize] = useState<number>(70)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<TimetableSolveResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const canRunSolver = user?.role_code === 'admin' || user?.role_code === 'vicerrectoria_academica'

  useEffect(() => {
    void apiFetch<DashboardSummary>('/api/v1/dashboard/summary')
      .then((s) => setPeriodId(s.period_id ?? ''))
      .catch(() => {})
  }, [])

  const handleSolve = async () => {
    if (!periodId) {
      setError('No hay periodo académico activo disponible.')
      return
    }
    setRunning(true)
    setError(null)
    try {
      const res = await apiFetch<TimetableSolveResponse>('/api/v1/timetable/solve', {
        method: 'POST',
        body: JSON.stringify({
          period_id: periodId,
          max_seconds: SAMPLE_PAYLOAD.max_seconds,
          max_group_size: maxGroupSize,
          sections: SAMPLE_PAYLOAD.sections,
          rooms: SAMPLE_PAYLOAD.rooms,
          instructors: SAMPLE_PAYLOAD.instructors,
        }),
      })
      setResult(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Error ejecutando el motor OR-Tools CP-SAT.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <AppShell
      title="Oferta Académica, Horarios y Carga Docente (OR-Tools CP-SAT)"
      subtitle="Modelo clean-room basado en restricciones de UniTime + topes institucionales TC/MT, Decreto 1330 y Acuerdo 01 de 2025"
    >
      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs">
          <p className="font-bold text-[#0f172a]">Tiempo Completo (TC · 40 h/sem)</p>
          <p className="mt-1 text-[#475569]">
            30 h docencia directa (22 h con investigación/extensión) · máx. 400 est./bloque, 800/semestre, 10 grupos, 6 asignaturas.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs">
          <p className="font-bold text-[#0f172a]">Medio Tiempo (MT · 20 h/sem)</p>
          <p className="mt-1 text-[#475569]">
            14 h docencia directa (12 h con función sustantiva) · máx. 225 est./bloque, 450/semestre, 5 grupos, 4 asignaturas.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs">
          <p className="font-bold text-[#0f172a]">Regla de Grupo y Créditos</p>
          <p className="mt-1 text-[#475569]">
            Tope duro de 70 estudiantes por grupo · 1 crédito = 48 h (Presencial 1:2, Virtual 1:3 + 1 h sincrónica semanal).
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#b91c1c]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <CalendarClock className="h-5 w-5 text-[#8a5100]" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0f172a]">
                Simulación y Optimización de Horarios sin Choques
              </h2>
              <p className="text-xs text-[#475569]">
                {canRunSolver
                  ? 'Autorizado para ejecutar corridas OR-Tools en PostgreSQL.'
                  : 'Vista de consulta: solo Vicerrectoría Académica y Admin pueden ejecutar corridas.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs text-[#475569]">
              Tope grupo:
              <input
                type="number"
                min={1}
                max={70}
                value={maxGroupSize}
                onChange={(e) => setMaxGroupSize(Number(e.target.value))}
                className="ml-2 w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs tabular-nums"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleSolve()}
              disabled={!canRunSolver || running}
              className="inline-flex items-center gap-2 rounded-lg bg-[#f39200] px-4 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#e08600] disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? 'Resolviendo CP-SAT...' : 'Ejecutar solver OR-Tools'}
            </button>
          </div>
        </div>

        {result && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-[#047857]">
              <span className="inline-flex items-center gap-1 font-semibold">
                <CheckCircle2 className="h-4 w-4" /> Estado: {result.status}
              </span>
              <span>Conflictos duros: {result.hard_conflicts}</span>
              <span>Tiempo: {result.solve_duration_ms} ms</span>
              <span className="font-mono">Run ID: {result.run_id}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[#475569]">
                    <th className="py-2 pr-4 font-semibold">Sección</th>
                    <th className="py-2 pr-4 font-semibold">Franja</th>
                    <th className="py-2 pr-4 font-semibold">Aula / Sala</th>
                    <th className="py-2 font-semibold">Docente asignado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.assignments.map((a) => (
                    <tr key={a.section_id}>
                      <td className="py-2 pr-4 font-mono font-semibold text-[#0f172a]">
                        {a.section_id}
                      </td>
                      <td className="py-2 pr-4 text-[#0f172a]">{a.slot}</td>
                      <td className="py-2 pr-4 text-[#475569]">{a.room_id}</td>
                      <td className="py-2 font-mono text-[#047857]">{a.instructor_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </AppShell>
  )
}
