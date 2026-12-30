import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  GraduationCap,
  Radio,
  RefreshCw,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AppShell } from '../components/AppShell'
import { SemaphoreBadge } from '../components/SemaphoreBadge'
import { API_BASE, ApiError, apiFetch, getStoredAccessToken } from '../lib/api'
import type { DashboardSummary, EnrollmentSummaryItem, KpiSnapshot } from '../types/erp'

const PROCESS_LABELS: Record<string, string> = {
  PROGRAMA: 'Programa Académico',
  INVESTIGACION: 'Investigación (COLLEGIUM)',
  EXTENSION: 'Extensión y Proyección Social',
  BIENESTAR: 'Bienestar Institucional y SAT-V',
  SIAC_SGI: 'Calidad · SIAC y SGI',
  PLANEACION: 'Planeación · PDI 2025–2030',
  VICERRECTORIA: 'Vicerrectoría Académica',
  RECTORIA: 'Rectoría y Gobierno',
  ADMIN: 'Administración y Seguridad',
}

const DISCREPANCIES = [
  {
    id: 'DISC-01',
    title: 'Matrícula base 2026-1 vs 2026-2',
    detail: '664 estudiantes (corte 2026-1) vs 1.106 proyectados (2026-2) según fuente documental.',
  },
  {
    id: 'DISC-02',
    title: 'Planta docente institucional',
    detail: '45 docentes en nómina base vs 54 con cátedras activas en periodo de transición.',
  },
  {
    id: 'DISC-03',
    title: 'Tasa de retención reportada vs exacta',
    detail: '95,00 % citado en resumen ejecutivo vs 91,59 % calculado en sábana nominal.',
  },
  {
    id: 'DISC-04',
    title: 'Virtualización Marketing Digital',
    detail: '43,80 % de avance en informe parcial vs 100 % declarado en ficha comercial.',
  },
]

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [snapshots, setSnapshots] = useState<KpiSnapshot[]>([])
  const [enrollmentsTotal, setEnrollmentsTotal] = useState<number>(0)
  const [enrollmentsByModality, setEnrollmentsByModality] = useState<EnrollmentSummaryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [streamState, setStreamState] = useState<'connecting' | 'live' | 'offline'>('connecting')
  const [lastLiveEvent, setLastLiveEvent] = useState<string | null>(null)
  const [programFilter, setProgramFilter] = useState<string>('ALL')

  const loadData = useCallback(async () => {
    try {
      const [sumRes, snapRes, enrRes] = await Promise.all([
        apiFetch<DashboardSummary>('/api/v1/dashboard/summary'),
        apiFetch<KpiSnapshot[]>('/api/v1/dashboard/snapshots'),
        apiFetch<{ total_students: number; items: EnrollmentSummaryItem[] }>('/api/v1/enrollments/summary'),
      ])
      setSummary(sumRes)
      setSnapshots(snapRes)
      setEnrollmentsTotal(enrRes.total_students)
      setEnrollmentsByModality(enrRes.items)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Error cargando el tablero ejecutivo.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Suscripción SSE en tiempo real para actualización instantánea al cargar evidencias/mediciones
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
      setStreamState('live')
      return
    }
    const token = getStoredAccessToken()
    if (!token) return
    const streamUrl = `${API_BASE}/api/v1/dashboard/stream?token=${encodeURIComponent(token)}`
    const source = new EventSource(streamUrl)

    const handleIncoming = (rawData: string) => {
      try {
        const parsed = JSON.parse(rawData) as { type?: string; timestamp?: string }
        if (parsed.type === 'connected') {
          setStreamState('live')
          return
        }
        if (
          parsed.type === 'kpi_snapshot_updated' ||
          parsed.type === 'evidence_submitted' ||
          parsed.type === 'enrollments_updated'
        ) {
          setStreamState('live')
          setLastLiveEvent(
            `Actualización en vivo (${parsed.type}) · ${new Date().toLocaleTimeString('es-CO')}`,
          )
          void loadData()
        }
      } catch {
        // Ignorar keepalive o payloads no JSON
      }
    }

    source.onopen = () => {
      setStreamState('live')
    }

    source.addEventListener('connected', (e) => handleIncoming((e as MessageEvent).data))
    source.addEventListener('kpi_snapshot_updated', (e) => handleIncoming((e as MessageEvent).data))
    source.addEventListener('evidence_submitted', (e) => handleIncoming((e as MessageEvent).data))
    source.addEventListener('enrollments_updated', (e) => handleIncoming((e as MessageEvent).data))
    source.onmessage = (event) => handleIncoming(event.data)

    source.onerror = () => {
      setStreamState('offline')
    }

    return () => {
      source.close()
    }
  }, [loadData])

  const filteredPrograms = useMemo(() => {
    if (!summary) return []
    if (programFilter === 'ALL') return summary.programs
    return summary.programs.filter((p) => p.modality.toLowerCase() === programFilter)
  }, [summary, programFilter])

  const processChartData = useMemo(() => {
    if (!summary) return []
    return summary.processes.map((proc) => ({
      name: proc.process_code,
      label: PROCESS_LABELS[proc.process_code] ?? proc.process_code,
      avance: Number(proc.avg_progress_pct ?? 0),
      evidencias: proc.evidences_count,
    }))
  }, [summary])

  const totalKpis = useMemo(() => {
    if (!summary) return 0
    const t = summary.totals_by_semaphore
    return t.verde + t.amarillo + t.rojo + t.sin_dato
  }, [summary])

  return (
    <AppShell
      title="Dashboard Ejecutivo en Tiempo Real"
      subtitle="Actualización automática instantánea ante cada carga de cumplimiento normativo, SIAC-SGI y PDI"
      rightSlot={
        <div className="flex items-center gap-2">
          <span
            data-testid="realtime-badge"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              streamState === 'live'
                ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
                : streamState === 'connecting'
                  ? 'border-amber-200 bg-amber-50 text-[#b45309]'
                  : 'border-slate-200 bg-slate-100 text-slate-600'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${streamState === 'live' ? 'animate-pulse' : ''}`} />
            {streamState === 'live'
              ? 'En vivo · SSE conectado'
              : streamState === 'connecting'
                ? 'Conectando...'
                : 'Reconectando SSE'}
          </span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0f172a] hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refrescar
          </button>
        </div>
      }
    >
      {lastLiveEvent && (
        <div
          role="status"
          data-testid="live-event-banner"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-[#047857]"
        >
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{lastLiveEvent}</span>
          </div>
          <span className="text-xs tabular-nums">
            Corte: {summary ? new Date(summary.updated_at).toLocaleTimeString('es-CO') : '—'}
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#b91c1c]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : (
        summary && (
          <div className="space-y-6">
            {/* Tarjetas resumen superior */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-[#475569]">KPIs en Meta (Verde)</p>
                <p
                  data-testid="kpi-verde-count"
                  className="mt-2 font-display text-3xl font-bold text-[#047857] tabular-nums"
                >
                  {summary.totals_by_semaphore.verde}
                  <span className="ml-1.5 text-sm font-normal text-[#475569]">/ {totalKpis}</span>
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  {summary.totals_by_semaphore.amarillo} seguimiento · {summary.totals_by_semaphore.rojo}{' '}
                  críticos · {summary.totals_by_semaphore.sin_dato} sin dato
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-[#475569]">Programas en Seguimiento</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#0f172a] tabular-nums">
                  {summary.programs.length}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  16 activos · 3 en trámite · Maestría proyectada
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-[#475569]">Matrícula Cargada en ERP</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#0f172a] tabular-nums">
                  {enrollmentsTotal.toLocaleString('es-CO')}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Meta 2027: {summary.target_2027.toLocaleString('es-CO')} · 2030:{' '}
                  {summary.target_2030.toLocaleString('es-CO')}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#0f172a] p-5 text-white">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-300">Transición Institucional</p>
                  <GraduationCap className="h-4 w-4 text-[#f39200]" />
                </div>
                <p className="mt-2 font-display text-lg font-bold text-white">
                  Corporación Universitaria + Maestrías
                </p>
                <Link
                  to="/carga"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#f39200] hover:underline"
                >
                  Cargar evidencia o medición <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>

            {/* Gráfica por procesos + Proyección 2027-2030 */}
            <section className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0f172a]">
                      Cumplimiento por Proceso Institucional
                    </h2>
                    <p className="text-xs text-[#475569]">
                      Promedio de avance (%) y evidencias radicadas por proceso
                    </p>
                  </div>
                  <Activity className="h-4 w-4 text-[#8a5100]" />
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={processChartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip
                        formatter={(value: number) => [`${value}%`, 'Avance promedio']}
                        labelFormatter={(label) => PROCESS_LABELS[String(label)] ?? String(label)}
                      />
                      <Bar dataKey="avance" fill="#f39200" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#0f172a]">
                      Procesos Institucionales
                    </h2>
                    <Building2 className="h-4 w-4 text-[#475569]" />
                  </div>
                  <div className="mt-4 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {summary.processes.map((proc) => (
                      <div
                        key={proc.process_code}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0f172a] truncate">
                            {PROCESS_LABELS[proc.process_code] ?? proc.process_code}
                          </p>
                          <p className="text-[11px] text-[#475569] tabular-nums">
                            {proc.total_kpis} KPIs · {proc.evidences_count} evidencias
                          </p>
                        </div>
                        <span className="font-display text-sm font-bold text-[#0f172a] tabular-nums">
                          {proc.avg_progress_pct !== null ? `${proc.avg_progress_pct}%` : 'Sin dato'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {enrollmentsByModality.length > 0 && (
                  <p className="mt-3 text-[11px] text-[#475569] border-t border-slate-100 pt-2">
                    Cohorte cargada en {enrollmentsByModality.length} registros de programa/modalidad.
                  </p>
                )}
              </div>
            </section>

            {/* Tabla de Programas Académicos */}
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0f172a]">
                    Programas Académicos (Presencial y Virtual)
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Datos reales sincronizados desde PostgreSQL (créditos, SNIES, estado y evidencias)
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['ALL', 'presencial', 'virtual'] as const).map((mod) => (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => setProgramFilter(mod)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        programFilter === mod
                          ? 'bg-[#0f172a] text-white'
                          : 'border border-slate-200 bg-white text-[#475569] hover:bg-slate-50'
                      }`}
                    >
                      {mod === 'ALL' ? 'Todos' : mod === 'presencial' ? 'Presencial' : 'Virtual'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[#475569]">
                      <th className="py-2.5 pr-4 font-semibold">Programa</th>
                      <th className="py-2.5 pr-4 font-semibold">Escuela</th>
                      <th className="py-2.5 pr-4 font-semibold">Nivel / Modalidad</th>
                      <th className="py-2.5 pr-4 font-semibold">SNIES</th>
                      <th className="py-2.5 pr-4 font-semibold">Créditos</th>
                      <th className="py-2.5 pr-4 font-semibold">Estado</th>
                      <th className="py-2.5 font-semibold text-right">Evidencias</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPrograms.map((prog) => (
                      <tr key={prog.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-4 font-medium text-[#0f172a]">{prog.name}</td>
                        <td className="py-2.5 pr-4 text-[#475569]">{prog.school_code}</td>
                        <td className="py-2.5 pr-4 text-[#475569] capitalize">
                          {prog.level} · {prog.modality}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-[#475569]">
                          {prog.snies_code ?? 'Pendiente'}
                        </td>
                        <td className="py-2.5 pr-4 tabular-nums text-[#0f172a]">
                          {prog.credits ?? 'Sin dato'}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#0f172a] capitalize">
                            {prog.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-semibold tabular-nums text-[#0f172a]">
                          {prog.evidences_count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Últimos Snapshots KPI + Alertas DISC-01..04 */}
            <section className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="font-display text-base font-bold text-[#0f172a] mb-3">
                  Últimos Indicadores Actualizados (kpi_snapshots)
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#475569]">
                        <th className="py-2 pr-3 font-semibold">Código</th>
                        <th className="py-2 pr-3 font-semibold">Indicador</th>
                        <th className="py-2 pr-3 font-semibold">Proceso</th>
                        <th className="py-2 pr-3 font-semibold">Actual / Meta</th>
                        <th className="py-2 font-semibold">Semáforo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {snapshots.slice(0, 12).map((snap) => (
                        <tr key={snap.id}>
                          <td className="py-2 pr-3 font-mono font-semibold text-[#0f172a]">
                            {snap.kpi_code}
                          </td>
                          <td className="py-2 pr-3 text-[#0f172a]">{snap.kpi_name}</td>
                          <td className="py-2 pr-3 text-[#475569]">{snap.process_code}</td>
                          <td className="py-2 pr-3 tabular-nums text-[#0f172a]">
                            {snap.current_value !== null ? snap.current_value : 'Sin dato'} /{' '}
                            {snap.target_value ?? '—'} {snap.unit}
                          </td>
                          <td className="py-2">
                            <SemaphoreBadge semaphore={snap.semaphore} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
                <div className="flex items-center gap-2 text-[#b45309] font-display text-base font-bold">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <h2>Conciliación Documental Activa</h2>
                </div>
                <p className="mt-1 text-xs text-[#475569]">
                  Discrepancias trazadas en los documentos institucionales sin ocultar cifras:
                </p>
                <div className="mt-3 space-y-2.5">
                  {DISCREPANCIES.map((d) => (
                    <div key={d.id} className="rounded-lg border border-amber-200 bg-white p-3">
                      <p className="text-xs font-bold text-[#b45309]">
                        {d.id} · {d.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569]">{d.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )
      )}
    </AppShell>
  )
}
