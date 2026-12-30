import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, FileUp, Layers, Send } from 'lucide-react'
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

interface DeliverableTemplate {
  id: string
  label: string
  normativeRef: string
}

interface ProcessCatalogItem {
  code: string
  label: string
  cargos: string[]
  deliverables: DeliverableTemplate[]
}

const PROCESS_CATALOG: ProcessCatalogItem[] = [
  {
    code: 'PM01',
    label: 'PM01 · Gestión Académica y Curricular',
    cargos: [
      'Vicerrectoría Académica',
      'Coord. Escuela Ciencias Económicas, Administrativas y Contables',
      'Coord. Escuela Educación, Artes y Humanidades',
      'Coord. Escuela de Ingenierías',
      'Coordinación de Posgrados',
      'Registro y Control',
    ],
    deliverables: [
      { id: 'pm01-oferta', label: 'Proyección de oferta académica y distribución carga docente (Docencia/Inv./Ext.)', normativeRef: 'Decreto 1330/2019 Cond. Prog. 4 y 7 · Acuerdo 01/2025 Factor 3' },
      { id: 'pm01-syllabus', label: 'Actualización de contenidos programáticos, syllabus y evaluación de RAPs', normativeRef: 'Decreto 1330/2019 Cond. Prog. 3 · Acuerdo 01/2025 Factor 5 · ISO 9001:2026 §8.3' },
      { id: 'pm01-comite', label: 'Acta de Comité Curricular / Comité de Docentes y pruebas de tablero', normativeRef: 'Contrato Docente-Coordinador · Acuerdo 01/2025 Factor 3 y 5' },
      { id: 'pm01-evaldoc', label: 'Informe de análisis de evaluación docente y planes de mejora', normativeRef: 'Decreto 1330/2019 Cond. Inst. 1 · Acuerdo 01/2025 Factor 3' },
      { id: 'pm01-pqrs', label: 'Informe de atención a estudiantes, admisiones y cierre oportuno de PQRS', normativeRef: 'ISO 9001:2026 §8.2 · Acuerdo 01/2025 Factor 2' },
      { id: 'pm01-snies', label: 'Reporte SNIES, consolidado de matrículas y graduados', normativeRef: 'Decreto 1330/2019 · Acuerdo 01/2025 Factor 2 y 6' },
    ],
  },
  {
    code: 'PE01',
    label: 'PE01 · Dirección Estratégica y Plan de Desarrollo (PDI 2025–2030)',
    cargos: ['Rectoría General', 'Dirección de Planeación y Calidad', 'Secretaría General'],
    deliverables: [
      { id: 'pe01-revdir', label: 'Acta de Revisión por la Dirección / Consejo Superior', normativeRef: 'ISO 9001:2026 §9.3 · Acuerdo 01/2025 Factor 1 y 11' },
      { id: 'pe01-pdi', label: 'Informe de avance de metas PDI 2025–2030 (5.000 → 300.000 estudiantes)', normativeRef: 'Plan de Desarrollo 2025–2030 · Decreto 1330/2019' },
      { id: 'pe01-maestrias', label: 'Expediente de transición a Corporación Universitaria y Maestrías', normativeRef: 'Ley 30/1992 · Decreto 1330/2019 · PDI-P2' },
    ],
  },
  {
    code: 'PE02',
    label: 'PE02 · Gestión de la Calidad, Autoevaluación y SGI (SIAC-SGI)',
    cargos: ['Dirección de Planeación y Calidad'],
    deliverables: [
      { id: 'pe02-autoeval', label: 'Informe de autoevaluación con fines de Registro Calificado o Alta Calidad', normativeRef: 'Decreto 1330/2019 Cond. Inst. 3 · Acuerdo 01/2025 Factor 12' },
      { id: 'pe02-fsiac03', label: 'Seguimiento y cierre de Plan de Mejoramiento (Formato F-SIAC-03)', normativeRef: 'Acuerdo 01/2025 Factor 12 · ISO 9001:2026 §10.2' },
      { id: 'pe02-audit', label: 'Informe de auditoría interna integrada SGI (ISO 9001/14001/45001)', normativeRef: 'ISO 9001:2026 §9.2 · ISO 14001:2026 §9.2 · ISO 45001:2018 §9.2' },
    ],
  },
  {
    code: 'PM02',
    label: 'PM02 · Investigación, Innovación y Creación (I+D+i)',
    cargos: ['Coordinación de Investigaciones', 'Vicerrectoría Académica'],
    deliverables: [
      { id: 'pm02-prod', label: 'Certificados de productos I+D+i avalados (Grupo COLLEGIUM)', normativeRef: 'Acuerdo 01/2025 Factor 8 · Decreto 1330/2019 Cond. Prog. 5' },
      { id: 'pm02-sem', label: 'Actas y resultados de semilleros (IDEPI, SAIF, GESTONOVA)', normativeRef: 'Acuerdo 01/2025 Factor 8 · PDI-P3' },
      { id: 'pm02-horas', label: 'Informe de cumplimiento de horas de investigación docente por Escuela', normativeRef: 'Decreto 1330/2019 Cond. Prog. 5 y 7' },
    ],
  },
  {
    code: 'PM03',
    label: 'PM03 · Relacionamiento Externo, Extensión y Proyección Social',
    cargos: ['Coordinación de Relacionamiento Externo (N e I)'],
    deliverables: [
      { id: 'pm03-conv', label: 'Convenios nacionales/internacionales firmados y actas de impacto social', normativeRef: 'Acuerdo 01/2025 Factor 7 · Decreto 1330/2019 Cond. Prog. 6' },
      { id: 'pm03-egr', label: 'Informe del Observatorio de Egresados y empleabilidad por programa', normativeRef: 'Acuerdo 01/2025 Factor 4 · Decreto 1330/2019 Cond. Inst. 4' },
      { id: 'pm03-mov', label: 'Reporte de movilidad académica y educación continua', normativeRef: 'Acuerdo 01/2025 Factor 7 · PDI-P4' },
    ],
  },
  {
    code: 'PM04',
    label: 'PM04 · Bienestar Integral y Permanencia (SAT-V)',
    cargos: ['Dirección de Bienestar Institucional'],
    deliverables: [
      { id: 'pm04-satv', label: 'Reporte agregado de alertas e intervenciones SAT-V 2026 (sin PII)', normativeRef: 'Acuerdo 01/2025 Factor 6 y 9 · Ley 1581/2012' },
      { id: 'pm04-ret', label: 'Informe conciliado de retención y deserción por programa (DISC-03)', normativeRef: 'Acuerdo 01/2025 Factor 6 · Decreto 1330/2019 Cond. Inst. 5' },
    ],
  },
  {
    code: 'PA01',
    label: 'PA01 · Talento Humano y Desarrollo Docente',
    cargos: ['Oficina de Talento Humano', 'Vicerrectoría Académica', 'Secretaría General'],
    deliverables: [
      { id: 'pa01-planta', label: 'Consolidado certificado de planta docente TC/MT/Cátedra (conciliación DISC-02)', normativeRef: 'Acuerdo 01/2025 Factor 3 · Decreto 1330/2019 Cond. Prog. 7' },
      { id: 'pa01-cap', label: 'Plan de capacitación, formación posgradual y fichas de cargo actualizadas', normativeRef: 'ISO 9001:2026 §7.2 · Decreto 1330/2019' },
    ],
  },
  {
    code: 'PA02',
    label: 'PA02 · Infraestructura Tecnológica, LMS y Soporte TI',
    cargos: ['Coordinación de Recursos Tecnológicos y Digitales', 'Oficina Infraestructura Física y Tecnológica'],
    deliverables: [
      { id: 'pa02-lms', label: 'Reporte de disponibilidad LMS/ERP (uptime) y virtualización (DISC-04)', normativeRef: 'Acuerdo 01/2025 Factor 10 · Decreto 1330/2019 Cond. Prog. 8 y 9' },
      { id: 'pa02-seg', label: 'Informe de backups, ciberseguridad y atención ARCO (Ley 1581)', normativeRef: 'Ley 1581/2012 · ISO 9001:2026 §7.1.3' },
    ],
  },
  {
    code: 'PA03',
    label: 'PA03 · Infraestructura Física, Gestión Ambiental y SG-SST',
    cargos: ['Coordinación de Seguridad y Salud en el Trabajo', 'Oficina Infraestructura Física y Tecnológica'],
    deliverables: [
      { id: 'pa03-0312', label: 'Autoevaluación de 60 estándares mínimos SG-SST (Resolución 0312/2019)', normativeRef: 'Decreto 1072/2015 · Resolución 0312/2019 · ISO 45001:2018' },
      { id: 'pa03-iperc', label: 'Matriz IPERC, actas COPASST y reportes de incidentes (Res. 1401/2007)', normativeRef: 'ISO 45001:2018 §6.1.2 · Decreto 1072/2015' },
      { id: 'pa03-amb', label: 'Reporte ambiental PGIR / RESPEL y segregación de residuos', normativeRef: 'ISO 14001:2026 §8.1 · Decreto 4741/2005' },
    ],
  },
  {
    code: 'PA04',
    label: 'PA04 · Compras y Adquisiciones HSEQ',
    cargos: ['Oficina Jurídica', 'Coordinación Administrativa y Financiera'],
    deliverables: [
      { id: 'pa04-prov', label: 'Matriz de evaluación de proveedores críticos con criterios HSEQ', normativeRef: 'ISO 9001:2026 §8.4 · ISO 45001:2018 §8.1.4' },
    ],
  },
  {
    code: 'PA05',
    label: 'PA05 · Gestión Administrativa, Financiera y Mercadeo',
    cargos: ['Coordinación Administrativa y Financiera', 'Oficina Financiera', 'Oficina de Mercadeo y Publicidad', 'Dirección de Planeación y Calidad'],
    deliverables: [
      { id: 'pa05-pres', label: 'Informe de ejecución presupuestal (14 centros de costos) y sostenibilidad', normativeRef: 'Decreto 1330/2019 Cond. Inst. 6 · Acuerdo 01/2025 Factor 11' },
      { id: 'pa05-merc', label: 'Informe de mercadeo, conversión de admitidos y cobertura 2027–2030', normativeRef: 'Plan de Desarrollo 2025–2030 · PDI-01' },
    ],
  },
]

export function PortalCargaPage() {
  const { user } = useAuth()
  const [kpis, setKpis] = useState<KpiDefinition[]>([])
  const [programs, setPrograms] = useState<ProgramSummary[]>([])
  const [periodId, setPeriodId] = useState<string>('')
  const [evidences, setEvidences] = useState<EvidenceSubmission[]>([])

  // Selección guiada en cascada: Proceso -> Cargo -> Evidencia -> KPI
  const [selectedProcess, setSelectedProcess] = useState<string>('PM01')
  const [selectedCargo, setSelectedCargo] = useState<string>('')
  const [selectedDeliverableId, setSelectedDeliverableId] = useState<string>('')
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

  const currentProcessMeta = useMemo(
    () => PROCESS_CATALOG.find((p) => p.code === selectedProcess) ?? PROCESS_CATALOG[0],
    [selectedProcess],
  )

  const filteredKpis = useMemo(() => {
    const byProc = kpis.filter((k) => k.process_code === selectedProcess)
    return byProc.length > 0 ? byProc : kpis
  }, [kpis, selectedProcess])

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

      // Inicializar proceso según el rol/proceso del usuario autenticado
      const defaultProc =
        user?.process_code && PROCESS_CATALOG.some((p) => p.code === user.process_code)
          ? user.process_code
          : 'PM01'
      setSelectedProcess((prev) => prev || defaultProc)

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
  }, [selectedProgramId, user?.process_code, user?.program_scopes])

  useEffect(() => {
    if (user?.process_code && PROCESS_CATALOG.some((p) => p.code === user.process_code)) {
      setSelectedProcess(user.process_code)
    }
  }, [user?.process_code])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  // Sincronizar cargo, evidencia y KPI cuando cambia el proceso
  useEffect(() => {
    const meta = PROCESS_CATALOG.find((p) => p.code === selectedProcess) ?? PROCESS_CATALOG[0]
    setSelectedCargo(meta.cargos[0] ?? '')
    const firstDel = meta.deliverables[0]
    if (firstDel) {
      setSelectedDeliverableId(firstDel.id)
      setTitle(firstDel.label)
      setNormativeRef(firstDel.normativeRef)
    } else {
      setSelectedDeliverableId('custom')
    }
  }, [selectedProcess])

  useEffect(() => {
    if (filteredKpis.length > 0 && !filteredKpis.some((k) => k.id === selectedKpiId)) {
      setSelectedKpiId(filteredKpis[0].id)
    }
  }, [filteredKpis, selectedKpiId])

  const selectedKpi = useMemo(
    () => kpis.find((k) => k.id === selectedKpiId) ?? null,
    [kpis, selectedKpiId],
  )

  const visiblePrograms = useMemo(() => {
    if (!user?.program_scopes.length) return programs
    return programs.filter((p) => user.program_scopes.includes(p.id))
  }, [programs, user?.program_scopes])

  const handleDeliverableChange = (delId: string) => {
    setSelectedDeliverableId(delId)
    if (delId === 'custom') {
      setTitle('')
      return
    }
    const found = currentProcessMeta.deliverables.find((d) => d.id === delId)
    if (found) {
      setTitle(found.label)
      setNormativeRef(found.normativeRef)
    }
  }

  const handleNumDenChange = (newNum: string, newDen: string) => {
    setNumerator(newNum)
    setDenominator(newDen)
    const n = Number(newNum)
    const d = Number(newDen)
    if (newNum !== '' && newDen !== '' && d > 0 && !Number.isNaN(n) && !Number.isNaN(d)) {
      if (selectedKpi?.unit === '%') {
        setMeasuredValue(((n / d) * 100).toFixed(2))
      } else {
        setMeasuredValue((n / d).toFixed(2))
      }
    }
  }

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
        if (upReq.upload_url.startsWith('static://')) {
          evidenceFileId = `web-file-${Date.now()}`
        } else {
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
      }

      const enrichedDesc = [
        selectedCargo ? `Cargo responsable: ${selectedCargo}` : '',
        description.trim(),
      ]
        .filter(Boolean)
        .join(' · ')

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
            description: enrichedDesc || null,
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
            notes: [selectedCargo ? `[${selectedCargo}]` : '', notes.trim()].filter(Boolean).join(' ') || null,
          }),
        })
        setLatestSnapshot(snap)
      }

      setFeedback({
        type: 'ok',
        text: `Carga registrada con éxito para ${selectedProcess} (${selectedCargo}). El Dashboard en Tiempo Real ya recibió la actualización.`,
      })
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
      title="Portal de Carga de Cumplimiento por Proceso y Cargo"
      subtitle={`Usuario: ${user?.full_name ?? ''} · Proceso base: ${user?.process_code ?? ''} · Aislamiento RLS activo`}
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
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Layers className="h-4 w-4 text-[#8a5100]" />
            <h2 className="font-display text-lg font-bold text-[#0f172a]">
              Flujo Guiado: Proceso → Cargo → Evidencia → Indicador
            </h2>
          </div>

          {loading ? (
            <p className="text-sm text-[#475569]">Cargando procesos e indicadores...</p>
          ) : (
            <>
              {/* Paso 1 y Paso 2: Proceso + Cargo */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="process-select" className="block text-xs font-semibold text-[#0f172a]">
                    1. Proceso Institucional
                  </label>
                  <select
                    id="process-select"
                    value={selectedProcess}
                    onChange={(e) => setSelectedProcess(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0f172a] focus:border-[#f39200] focus:outline-none"
                  >
                    {PROCESS_CATALOG.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cargo-select" className="block text-xs font-semibold text-[#0f172a]">
                    2. Cargo del Organigrama
                  </label>
                  <select
                    id="cargo-select"
                    value={selectedCargo}
                    onChange={(e) => setSelectedCargo(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0f172a] focus:border-[#f39200] focus:outline-none"
                  >
                    {currentProcessMeta.cargos.map((cargo) => (
                      <option key={cargo} value={cargo}>
                        {cargo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Paso 3: Qué evidencia / entregable vas a cargar */}
              <div>
                <label htmlFor="deliverable-select" className="block text-xs font-semibold text-[#0f172a]">
                  3. Evidencia / Entregable a cargar
                </label>
                <select
                  id="deliverable-select"
                  value={selectedDeliverableId}
                  onChange={(e) => handleDeliverableChange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0f172a] focus:border-[#f39200] focus:outline-none"
                >
                  {currentProcessMeta.deliverables.map((del) => (
                    <option key={del.id} value={del.id}>
                      {del.label}
                    </option>
                  ))}
                  <option value="custom">+ Otra evidencia personalizada...</option>
                </select>
              </div>

              {/* Paso 4: Indicador filtrado por proceso + Alcance */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="kpi-select" className="block text-xs font-semibold text-[#0f172a]">
                    4. Indicador (KPI) del proceso {selectedProcess}
                  </label>
                  <select
                    id="kpi-select"
                    value={selectedKpiId}
                    onChange={(e) => setSelectedKpiId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0f172a] focus:border-[#f39200] focus:outline-none"
                  >
                    {filteredKpis.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.code} · {k.name} ({k.process_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prog-select" className="block text-xs font-semibold text-[#0f172a]">
                    5. Alcance (Institucional o Programa)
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
                  <p className="mt-1 font-mono text-[11px]">{selectedKpi.formula_desc}</p>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-title" className="block text-xs font-semibold text-[#0f172a]">
                    Título de la evidencia (auto-diligenciado / editable)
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
                    onChange={(e) => handleNumDenChange(e.target.value, denominator)}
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
                    onChange={(e) => handleNumDenChange(numerator, e.target.value)}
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
              No hay evidencias cargadas todavía en tu alcance. Selecciona tu proceso, cargo y
              evidencia para registrar la primera.
            </p>
          ) : (
            <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
              {evidences.map((ev) => (
                <div key={ev.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#0f172a]">{ev.title}</p>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#0f172a]">
                      {ev.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[#475569]">
                    {ev.process_code} · {ev.kpi_code} · {ev.program_name ?? 'Institucional'} ·{' '}
                    {ev.normative_ref}
                  </p>
                  {ev.description && (
                    <p className="mt-1 text-[11px] text-[#0f172a]">{ev.description}</p>
                  )}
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
