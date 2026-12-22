import { useEffect, useState } from 'react'
import { FileCheck2, Layers, ShieldAlert, Target } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { SemaphoreBadge } from '../components/SemaphoreBadge'
import { ApiError, apiFetch } from '../lib/api'
import type { ImprovementPlan, PdiPillar, SiacGapsResponse, SstStandardItem } from '../types/erp'

type TabId = 'siac' | 'sgsst' | 'f_siac_03' | 'pdi'

export function SiacSgiPdiPage() {
  const [tab, setTab] = useState<TabId>('siac')
  const [siac, setSiac] = useState<SiacGapsResponse | null>(null)
  const [sst, setSst] = useState<SstStandardItem[]>([])
  const [plans, setPlans] = useState<ImprovementPlan[]>([])
  const [pillars, setPillars] = useState<PdiPillar[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void Promise.all([
      apiFetch<SiacGapsResponse>('/api/v1/siac/gaps'),
      apiFetch<{ items: SstStandardItem[] }>('/api/v1/sgi/sst-standards?regime=60'),
      apiFetch<ImprovementPlan[]>('/api/v1/improvement-plans'),
      apiFetch<{ pillars: PdiPillar[] }>('/api/v1/pdi/cascade'),
    ])
      .then(([siacRes, sstRes, planRes, pdiRes]) => {
        setSiac(siacRes)
        setSst(sstRes.items)
        setPlans(planRes)
        setPillars(pdiRes.pillars)
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.detail : 'Error cargando matriz normativa.')
      })
  }, [])

  return (
    <AppShell
      title="Matriz Normativa SIAC · SGI · Cascada PDI 2025–2030"
      subtitle="Decreto 1330/2019 · Acuerdo 01/2025 CESU · ISO 9001:2026 / 14001:2026 / 45001:2018 · Decreto 1072 / Res. 0312"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#b91c1c]">
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'siac', label: 'Acuerdo 01/2025 y Decreto 1330', icon: FileCheck2 },
          { id: 'sgsst', label: 'SGI ISO & SG-SST (Res. 0312)', icon: ShieldAlert },
          { id: 'f_siac_03', label: 'Plan de Mejoramiento F-SIAC-03', icon: Layers },
          { id: 'pdi', label: 'Cascada PDI 2025–2030', icon: Target },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id as TabId)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === id
                ? 'bg-[#0f172a] text-white'
                : 'border border-slate-200 bg-white text-[#475569] hover:bg-slate-50'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'siac' && siac && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs">
              <p className="font-bold text-[#b45309]">Diagnóstico real SST Presencial (Acuerdo 01/2025)</p>
              <p className="mt-1 text-[#0f172a] tabular-nums">
                Cumplimiento ponderado: <strong>{siac.acuerdo_01_2025_reference.sst_presencial_weighted_pct}%</strong> · Estricto:{' '}
                <strong>{siac.acuerdo_01_2025_reference.sst_presencial_strict_pct}%</strong>
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs">
              <p className="font-bold text-[#b45309]">Diagnóstico real LEI Presencial (Acuerdo 01/2025)</p>
              <p className="mt-1 text-[#0f172a] tabular-nums">
                Cumplimiento ponderado: <strong>{siac.acuerdo_01_2025_reference.lei_presencial_weighted_pct}%</strong> · Estricto:{' '}
                <strong>{siac.acuerdo_01_2025_reference.lei_presencial_strict_pct}%</strong>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[#475569]">
                  <th className="py-2 pr-3 font-semibold">KPI</th>
                  <th className="py-2 pr-3 font-semibold">Indicador</th>
                  <th className="py-2 pr-3 font-semibold">Referencia CESU / 1330</th>
                  <th className="py-2 pr-3 font-semibold">Meta</th>
                  <th className="py-2 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {siac.items.map((it, idx) => (
                  <tr key={`${it.code}-${idx}`}>
                    <td className="py-2 pr-3 font-mono font-semibold text-[#0f172a]">{it.code}</td>
                    <td className="py-2 pr-3 text-[#0f172a]">{it.name}</td>
                    <td className="py-2 pr-3 text-[#475569]">{it.cesu_or_1330_ref ?? it.normative_framework}</td>
                    <td className="py-2 pr-3 text-[#0f172a]">{it.target_label ?? '—'}</td>
                    <td className="py-2">
                      <SemaphoreBadge semaphore={it.semaphore} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'sgsst' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0f172a] mb-3">
            Estándares Mínimos SG-SST (Resolución 0312 de 2019 · Decreto 1072/2015 · ISO 45001:2018)
          </h2>
          {sst.length === 0 ? (
            <p className="text-xs text-[#475569]">
              Catálogo listo para registrar ítems de autoevaluación PHVA (Planear, Hacer, Verificar, Actuar).
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[#475569]">
                    <th className="py-2 pr-3 font-semibold">Ítem</th>
                    <th className="py-2 pr-3 font-semibold">Ciclo PHVA</th>
                    <th className="py-2 pr-3 font-semibold">Descripción</th>
                    <th className="py-2 pr-3 font-semibold">Peso %</th>
                    <th className="py-2 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sst.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 pr-3 font-mono font-semibold">{row.item_code}</td>
                      <td className="py-2 pr-3 uppercase text-[#475569]">{row.phva_cycle}</td>
                      <td className="py-2 pr-3 text-[#0f172a]">{row.description}</td>
                      <td className="py-2 pr-3 tabular-nums">{row.weight_pct}%</td>
                      <td className="py-2 capitalize">{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'f_siac_03' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0f172a] mb-3">
            Planes de Mejoramiento Institucional y de Programa (Formato F-SIAC-03)
          </h2>
          {plans.length === 0 ? (
            <p className="text-xs text-[#475569]">
              Sin acciones F-SIAC-03 registradas todavía para el periodo en curso.
            </p>
          ) : (
            <div className="space-y-3">
              {plans.map((pl) => (
                <div key={pl.id} className="rounded-lg border border-slate-200 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#0f172a]">{pl.code}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold capitalize">
                      {pl.status} · {pl.progress_pct}%
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-[#0f172a]">{pl.action_goal}</p>
                  <p className="mt-1 text-[#475569]">
                    {pl.factor_or_condicion} · Vence: {pl.due_date}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'pdi' && (
        <div className="space-y-4">
          {pillars.map((pil) => (
            <div key={pil.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[#8a5100]">{pil.code}</span>
                  <h2 className="font-display text-base font-bold text-[#0f172a]">{pil.name}</h2>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-[#475569]">
                  Horizonte {pil.horizon}
                </span>
              </div>
              <div className="mt-3 space-y-3">
                {pil.objectives.map((obj) => (
                  <div key={obj.id} className="rounded-lg bg-slate-50 p-3.5 text-xs">
                    <p className="font-semibold text-[#0f172a]">
                      {obj.code} · {obj.name}{' '}
                      <span className="text-[#475569] font-normal">({obj.substantive_function})</span>
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {obj.goals.map((g) => (
                        <div key={g.id} className="rounded-lg border border-slate-200 bg-white p-2.5">
                          <p className="font-semibold text-[#0f172a]">
                            {g.code} ({g.target_year})
                          </p>
                          <p className="mt-0.5 text-[#475569]">{g.goal_description}</p>
                          <p className="mt-1 font-mono text-[11px] text-[#047857]">
                            Meta: {g.target_numeric.toLocaleString('es-CO')} {g.unit}
                            {g.school_code ? ` · Escuela ${g.school_code}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  )
}
