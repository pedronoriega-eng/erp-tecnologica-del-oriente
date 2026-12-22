import React, { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Upload, Users } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ApiError, apiFetch } from '../lib/api'
import { sha256TextHex } from '../lib/hash'
import type { DashboardSummary, EnrollmentSummaryItem, ProgramSummary } from '../types/erp'

export function MatriculasPage() {
  const [programs, setPrograms] = useState<ProgramSummary[]>([])
  const [periodId, setPeriodId] = useState('')
  const [programId, setProgramId] = useState('')
  const [modality, setModality] = useState<'presencial' | 'virtual'>('presencial')
  const [csvRows, setCsvRows] = useState('EST-2026-001,1098000001,1,nuevo\nEST-2026-002,1098000002,2,rematriculado')
  const [summary, setSummary] = useState<{ total_students: number; items: EnrollmentSummaryItem[] }>({
    total_students: 0,
    items: [],
  })
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadData = useCallback(async () => {
    try {
      const [progRes, sumRes, enrRes] = await Promise.all([
        apiFetch<ProgramSummary[]>('/api/v1/programs'),
        apiFetch<DashboardSummary>('/api/v1/dashboard/summary'),
        apiFetch<{ total_students: number; items: EnrollmentSummaryItem[] }>('/api/v1/enrollments/summary'),
      ])
      setPrograms(progRes)
      setPeriodId(sumRes.period_id ?? '')
      setSummary(enrRes)
      if (progRes.length > 0 && !programId) {
        setProgramId(progRes[0].id)
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Error cargando matrículas.')
    }
  }, [programId])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setFeedback(null)
    setSubmitting(true)
    try {
      const lines = csvRows
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
      const rows = await Promise.all(
        lines.map(async (line) => {
          const [code, docId, sem, status] = line.split(',').map((s) => s.trim())
          const refHash = await sha256TextHex(docId || code)
          return {
            student_code: code,
            student_ref_hash: refHash,
            semester_level: Number(sem) || 1,
            enrollment_status: (status as 'nuevo' | 'rematriculado') || 'rematriculado',
          }
        }),
      )
      const batchHash = await sha256TextHex(csvRows)
      const res = await apiFetch<{ batch_id: string; rows_loaded: number }>(
        '/api/v1/enrollments/bulk-import',
        {
          method: 'POST',
          body: JSON.stringify({
            program_id: programId,
            period_id: periodId,
            modality,
            file_name: `lote_${modality}.csv`,
            sha256_hex: batchHash,
            rows,
          }),
        },
      )
      setFeedback(`Lote ${res.batch_id} cargado: ${res.rows_loaded} matrículas seudonomizadas (Ley 1581).`)
      await loadData()
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo importar el lote de matrículas.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell
      title="Gestión Masiva de Matrículas (Presencial y Virtual)"
      subtitle="Seudonimización automática SHA-256 (Ley 1581/2012) y trazabilidad hacia la meta 5.000 (2027) → 300.000 (2030)"
    >
      {feedback && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-[#047857]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#b91c1c]">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleImport} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0f172a]">
            Importar Lote CSV (código, documento, semestre, estado)
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#0f172a]">Programa académico</label>
              <select
                value={programId}
                onChange={(e) => setProgramId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0f172a]">Modalidad</label>
              <select
                value={modality}
                onChange={(e) => setModality(e.target.value as 'presencial' | 'virtual')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="presencial">Presencial</option>
                <option value="virtual">Virtual</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0f172a]">
              Filas CSV (el documento se convierte en hash SHA-256 antes de enviarse)
            </label>
            <textarea
              rows={5}
              value={csvRows}
              onChange={(e) => setCsvRows(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#f39200] px-4 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#e08600] cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            {submitting ? 'Importando...' : 'Cargar lote de matrículas'}
          </button>
        </form>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-[#0f172a]">
              Consolidado de Matrícula Cargada
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold tabular-nums">
              <Users className="h-3.5 w-3.5" /> {summary.total_students}
            </span>
          </div>
          {summary.items.length === 0 ? (
            <p className="text-xs text-[#475569]">Aún no hay lotes importados en este periodo.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[#475569]">
                    <th className="py-2 pr-3 font-semibold">Programa</th>
                    <th className="py-2 pr-3 font-semibold">Modalidad</th>
                    <th className="py-2 pr-3 font-semibold">Total</th>
                    <th className="py-2 font-semibold">Nuevos / Remat.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.items.map((it) => (
                    <tr key={`${it.program_code}-${it.modality}`}>
                      <td className="py-2 pr-3 font-medium">{it.program_name}</td>
                      <td className="py-2 pr-3 capitalize">{it.modality}</td>
                      <td className="py-2 pr-3 font-bold tabular-nums">{it.total_students}</td>
                      <td className="py-2 tabular-nums">
                        {it.nuevos} / {it.rematriculados}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  )
}
