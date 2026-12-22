import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, FileUp, Send } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { SemaphoreBadge } from '../components/SemaphoreBadge'
import { useAuth } from '../context/AuthContext'
import { API_BASE, ApiError, apiFetch, getStoredAccessToken } from '../lib/api'
import { sha256FileHex } from '../lib/hash'
import type {
  DashboardSummary,
  EvidenceSubmission,
  KpiDefinition,
  KpiSnapshot,
  ProgramSummary,
} from '../types/erp'

export function PortalCargaPage() {
  const { user } = useAuth()
  const [kpis, setKpis] = useState<KpiDefinition[]>([])
  const [programs, setPrograms] = useState<ProgramSummary[]>([])
  const [periodId, setPeriodId] = useState<string>('')
  const [evidences, setEvidences] = useState<EvidenceSubmission[]>([])

  const [selectedKpiId, setSelectedKpiId] = useState<string>('')
  const [selectedProgramId, setSelectedProgramId] = useState<string>('')
  const [title, setTitle] = useState('')
  const [normativeRef, setNormativeRef] = useState('Decreto 1330/2019 · Acuerdo 01/2025')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileHash, setFileHash] = useState<string | null>(null)

  const [measuredValue, setMeasuredValue] = useState<string>('')
  const [numerator, setNumerator] = useState<string>('')
  const [denominator, setDenominator] = useState<string>('')
  const [notes, setNotes] = useState('')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [latestSnapshot, setLatestSnapshot] = useState<KpiSnapshot | null>(null)

  const loadAll = useCallback(async () => {
    try {
      const [kpiRes, progRes, sumRes, evRes] = await Promise.all([
        apiFetch<KpiDefinition[]>('/api/v1/kpis'),
        apiFetch<ProgramSummary[]>('/api/v1/programs'),
        apiFetch<DashboardSummary>('/api/v1/dashboard/summary'),
        apiFetch<EvidenceSubmission[]>('/api/v1/evidences'),
      ])
      setKpis(kpiRes)
      setPrograms(progRes)
      setPeriodId(sumRes.period_id ?? '')
      setEvidences(evRes)
      if (kpiRes.length > 0 && !selectedKpiId) {
        setSelectedKpiId(kpiRes[0].id)
      }
      if (user?.program_scopes.length && !selectedProgramId) {
        setSelectedProgramId(user.program_scopes[0])
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.detail : 'Error cargando catálogos del portal.',
      })
    } finally {
      setLoading(false)
    }
  }, [selectedKpiId, selectedProgramId, user?.program_scopes])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const selectedKpi = useMemo(
    () => kpis.find((k) => k.id === selectedKpiId) ?? null,
    [kpis, selectedKpiId],
  )

  const visiblePrograms = useMemo(() => {
    if (!user?.program_scopes.length) return programs
    return programs.filter((p) => user.program_scopes.includes(p.id))
  }, [programs, user?.program_scopes])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null
    setFile(picked)
    if (picked) {
      const digest = await sha256FileHex(picked)
      setFileHash(digest)
    } else {
      setFileHash(null)
    }
  }

  const handleSubmitAll = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedKpi || !periodId) {
      setFeedback({ type: 'err', text: 'Falta seleccionar un KPI o periodo activo.' })
      return
    }
    setSubmitting(true)
    setFeedback(null)
    try {
      let evidenceFileId: string | undefined
      if (file && fileHash) {
        const upReq = await apiFetch<{ upload_url: string }>('/api/v1/evidences/upload-url', {
          method: 'POST',
          body: JSON.stringify({
            filename: file.name,
            mime_type: file.type || 'application/pdf',
            size_bytes: file.size,
            sha256_hex: fileHash,
          }),
        })
        const token = getStoredAccessToken()
        const uploadTarget = upReq.upload_url.replace(/^http:\/\/127\.0\.0\.1:8000/, API_BASE)
        const putRes = await fetch(uploadTarget, {
          method: 'PUT',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: file,
        })
        if (!putRes.ok) {
          throw new Error('Error subiendo el archivo de evidencia al repositorio local.')
        }
        const uploaded = (await putRes.json()) as { id: string }
        evidenceFileId = uploaded.id
      }

      let submissionId: string | undefined
      if (title.trim().length >= 3) {
        const ev = await apiFetch<{ id: string }>('/api/v1/evidences', {
          method: 'POST',
          body: JSON.stringify({
            kpi_id: selectedKpi.id,
            program_id: selectedProgramId || null,
            period_id: periodId,
            process_code: selectedKpi.process_code,
            evidence_file_id: evidenceFileId ?? null,
            title: title.trim(),
            description: description.trim() || null,
            normative_ref: normativeRef.trim(),
          }),
        })
        submissionId = ev.id
      }

      if (measuredValue.trim() !== '') {
        const snap = await apiFetch<KpiSnapshot>('/api/v1/measurements', {
          method: 'POST',
          body: JSON.stringify({
            kpi_id: selectedKpi.id,
            program_id: selectedProgramId || null,
            period_id: periodId,
            process_code: selectedKpi.process_code,
            numerator: numerator ? Number(numerator) : null,
            denominator: denominator ? Number(denominator) : null,
            measured_value: Number(measuredValue),
            evidence_submission_id: submissionId ?? null,
            notes: notes.trim() || null,
          }),
        })
        setLatestSnapshot(snap)
      }

      setFeedback({
        type: 'ok',
        text: 'Carga registrada con éxito. El Dashboard en Tiempo Real ya recibió la actualización.',
      })
      setTitle('')
      setDescription('')
      setMeasuredValue('')
      setNumerator('')
      setDenominator('')
      setNotes('')
      setFile(null)
      setFileHash(null)
      await loadAll()
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.detail : 'No se pudo completar la carga.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell
      title="Portal de Carga de Cumplimiento por Responsable"
      subtitle={`Usuario: ${user?.full_name ?? ''} · Proceso: ${user?.process_code ?? ''} · Aislamiento RLS activo`}
    >
      {feedback && (
        <div
          role="alert"
          data-testid="upload-feedback"
          className={`mb-5 flex items-center gap-2.5 rounded-xl border p-4 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
              : 'border-red-200 bg-red-50 text-[#b91c1c]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {latestSnapshot && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div>
            <p className="text-xs font-semibold text-[#475569]">Último cálculo disparado en BD</p>
            <p className="text-sm font-bold text-[#0f172a] tabular-nums">
              Valor: {latestSnapshot.current_value} · Avance: {latestSnapshot.progress_pct}% ·
              Evidencias: {latestSnapshot.evidences_count}
            </p>
          </div>
          <SemaphoreBadge semaphore={latestSnapshot.semaphore} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleSubmitAll}
          className="lg:col-span-3 rounded-xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            Registrar Evidencia y Medición de Indicador
          </h2>

          {loading ? (
            <p className="text-sm text-[#475569]">Cargando indicadores...</p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="kpi-select" className="block text-xs font-semibold text-[#0f172a]">
                    Indicador (KPI)
                  </label>
                  <select
                    id="kpi-select"
                    value={selectedKpiId}
                    onChange={(e) => setSelectedKpiId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0f172a] focus:border-[#f39200] focus:outline-none"
                  >
                    {kpis.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.code} · {k.name} ({k.process_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prog-select" className="block text-xs font-semibold text-[#0f172a]">
                    Alcance (Institucional o Programa)
                  </label>
                  <select
                    id="prog-select"
                    value={selectedProgramId}
                    onChange={(e) => setSelectedProgramId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0f172a] focus:border-[#f39200] focus:outline-none"
                  >
                    {!user?.program_scopes.length && <option value="">Institucional (General)</option>}
                    {visiblePrograms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.modality})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedKpi && (
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-[#475569]">
                  <p>
                    <strong className="text-[#0f172a]">Marco normativo:</strong>{' '}
                    {selectedKpi.normative_framework} ·{' '}
                    <strong className="text-[#0f172a]">Meta:</strong>{' '}
                    {selectedKpi.target_label ?? selectedKpi.target_value ?? '—'} {selectedKpi.unit}
                  </p>
                  <p className="mt-1">{selectedKpi.formula_desc}</p>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-title" className="block text-xs font-semibold text-[#0f172a]">
                    Título de la evidencia documental
                  </label>
                  <input
                    id="ev-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ej. Acta Comité Curricular 2026-2"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#f39200] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ev-norm" className="block text-xs font-semibold text-[#0f172a]">
                    Referencia normativa
                  </label>
                  <input
                    id="ev-norm"
                    type="text"
                    value={normativeRef}
                    onChange={(e) => setNormativeRef(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#f39200] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ev-file" className="block text-xs font-semibold text-[#0f172a]">
                  Archivo de soporte (PDF, XLSX, DOCX, PNG, JPG · máx. 10 MB)
                </label>
                <div className="mt-1 flex items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5">
                  <FileUp className="h-4 w-4 text-[#8a5100]" />
                  <input
                    id="ev-file"
                    type="file"
                    accept=".pdf,.xlsx,.docx,.png,.jpg,.jpeg"
                    onChange={(e) => void handleFileChange(e)}
                    className="text-xs text-[#475569] file:mr-3 file:rounded-md file:border-0 file:bg-[#0f172a] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white cursor-pointer"
                  />
                </div>
                {fileHash && (
                  <p className="mt-1 font-mono text-[11px] text-[#047857] break-all">
                    SHA-256 calculado: {fileHash}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3 border-t border-slate-100 pt-4">
                <div>
                  <label htmlFor="kpi-num" className="block text-xs font-semibold text-[#0f172a]">
                    Numerador (opcional)
                  </label>
                  <input
                    id="kpi-num"
                    type="number"
                    step="any"
                    value={numerator}
                    onChange={(e) => setNumerator(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="kpi-den" className="block text-xs font-semibold text-[#0f172a]">
                    Denominador (opcional)
                  </label>
                  <input
                    id="kpi-den"
                    type="number"
                    step="any"
                    value={denominator}
                    onChange={(e) => setDenominator(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="kpi-val" className="block text-xs font-semibold text-[#0f172a]">
                    Valor medido ({selectedKpi?.unit ?? ''})
                  </label>
                  <input
                    id="kpi-val"
                    type="number"
                    step="any"
                    value={measuredValue}
                    onChange={(e) => setMeasuredValue(e.target.value)}
                    placeholder="Ej. 94.5"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums focus:border-[#f39200] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ev-notes" className="block text-xs font-semibold text-[#0f172a]">
                  Observaciones de soporte
                </label>
                <textarea
                  id="ev-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#f39200] px-5 py-2.5 text-sm font-semibold text-[#0f172a] hover:bg-[#e08600] disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Guardando y actualizando tablero...' : 'Registrar cumplimiento'}
              </button>
            </>
          )}
        </form>

        <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#0f172a] mb-3">
            Evidencias Recientes ({evidences.length})
          </h2>
          {evidences.length === 0 ? (
            <p className="text-xs text-[#475569]">
              No hay evidencias cargadas todavía en tu alcance. Registra la primera desde el
              formulario.
            </p>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {evidences.map((ev) => (
                <div key={ev.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#0f172a]">{ev.title}</p>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#0f172a]">
                      {ev.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[#475569]">
                    {ev.kpi_code} · {ev.program_name ?? 'Institucional'} · {ev.normative_ref}
                  </p>
                  {ev.sha256_hex && (
                    <p className="mt-1 font-mono text-[10px] text-[#047857] truncate">
                      SHA-256: {ev.sha256_hex}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  )
}
