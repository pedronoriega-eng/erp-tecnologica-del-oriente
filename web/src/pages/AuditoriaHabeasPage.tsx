import React, { useEffect, useState } from 'react'
import { CheckCircle2, ShieldCheck } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useAuth } from '../context/AuthContext'
import { ApiError, apiFetch } from '../lib/api'
import type { AuditLogEntry } from '../types/erp'

export function AuditoriaHabeasPage() {
  const { user } = useAuth()
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [auditDenied, setAuditDenied] = useState(false)
  const [arcoType, setArcoType] = useState<'consulta' | 'actualizacion' | 'rectificacion' | 'supresion' | 'revocatoria'>('consulta')
  const [arcoDesc, setArcoDesc] = useState('')
  const [arcoResult, setArcoResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const canViewAudit =
    user?.role_code === 'admin' ||
    user?.role_code === 'rectoria' ||
    user?.role_code === 'calidad_siac_sgi'

  useEffect(() => {
    if (!canViewAudit) {
      setAuditDenied(true)
      return
    }
    void apiFetch<AuditLogEntry[]>('/api/v1/audit?limit=40')
      .then(setLogs)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 403) {
          setAuditDenied(true)
        } else {
          setError('Error cargando registro de auditoría.')
        }
      })
  }, [canViewAudit])

  const handleArco = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setArcoResult(null)
    try {
      const res = await apiFetch<{ id: string; status: string; due_at: string }>(
        '/api/v1/habeas-data/arco',
        {
          method: 'POST',
          body: JSON.stringify({ request_type: arcoType, description: arcoDesc }),
        },
      )
      setArcoResult(`Solicitud ARCO radicada (${res.id}) · Vence: ${new Date(res.due_at).toLocaleDateString('es-CO')}`)
      setArcoDesc('')
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo radicar la solicitud ARCO.')
    }
  }

  return (
    <AppShell
      title="Auditoría Inmutable SHA-256 y Habeas Data (Ley 1581/2012)"
      subtitle="Bitácora append-only encadenada criptográficamente y canal de derechos ARCO"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#b91c1c]">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="h-5 w-5 text-[#047857]" />
            <h2 className="font-display text-base font-bold text-[#0f172a]">
              Registro Inmutable (audit_logs)
            </h2>
          </div>

          {auditDenied ? (
            <p className="text-xs text-[#475569]">
              Tu rol actual (<strong>{user?.role_code}</strong>) no tiene permiso de lectura sobre la
              bitácora global de auditoría (solo <code>admin</code>, <code>rectoria</code> y{' '}
              <code>calidad_siac_sgi</code>).
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[#475569]">
                    <th className="py-2 pr-3 font-semibold">#</th>
                    <th className="py-2 pr-3 font-semibold">Rol</th>
                    <th className="py-2 pr-3 font-semibold">Acción</th>
                    <th className="py-2 pr-3 font-semibold">Entidad</th>
                    <th className="py-2 font-semibold">Hash entrada (SHA-256)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-3 font-mono">{l.id}</td>
                      <td className="py-2 pr-3">{l.actor_role}</td>
                      <td className="py-2 pr-3 font-semibold text-[#0f172a]">{l.action}</td>
                      <td className="py-2 pr-3 text-[#475569]">{l.entity_table}</td>
                      <td className="py-2 font-mono text-[11px] text-[#047857]">
                        {l.entry_hash.slice(0, 20)}...
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <form onSubmit={handleArco} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0f172a]">
            Radicar Solicitud ARCO (Ley 1581)
          </h2>
          {arcoResult && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-[#047857]">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{arcoResult}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#0f172a]">Tipo de derecho</label>
            <select
              value={arcoType}
              onChange={(e) => setArcoType(e.target.value as typeof arcoType)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="consulta">Consulta (10 días hábiles)</option>
              <option value="actualizacion">Actualización (15 días hábiles)</option>
              <option value="rectificacion">Rectificación (15 días hábiles)</option>
              <option value="supresion">Supresión (15 días hábiles)</option>
              <option value="revocatoria">Revocatoria (15 días hábiles)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0f172a]">Descripción</label>
            <textarea
              rows={4}
              required
              minLength={5}
              value={arcoDesc}
              onChange={(e) => setArcoDesc(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-xs"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-[#f39200] px-4 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#e08600] cursor-pointer"
          >
            Radicar solicitud ARCO
          </button>
        </form>
      </div>
    </AppShell>
  )
}
