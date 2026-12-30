import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Lock, Mail, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../lib/api'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await login(email.trim(), password)
      if (res.must_change_password) {
        navigate('/cambiar-clave')
      } else {
        const isGithubPages =
          typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
        navigate(isGithubPages ? '/procedimientos' : '/dashboard')
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail)
      } else {
        setError('No se pudo conectar con la API local en http://localhost:8000.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f8fafc]">
      {/* Panel institucional izquierdo */}
      <section className="bg-[#0f172a] text-[#f8fafc] p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <div className="inline-flex flex-col gap-2">
            <div className="inline-flex items-center rounded-xl bg-white px-4 py-2.5 shadow-sm">
              <img
                src="./logo-to.png"
                alt="Tecnológica del Oriente — Institución de Educación Superior"
                className="h-11 w-auto object-contain"
              />
            </div>
            <p className="text-xs text-slate-400">
              Corporación Escuela Tecnológica del Oriente · NIT 890.206.758-5 · Código ICFES 5801
            </p>
          </div>

          <div className="mt-12 max-w-lg">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-amber-400 border border-slate-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Acceso Zero-Trust por Proceso y Programa
            </span>
            <h1 className="mt-5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              ERP Integral de Planeación, Calidad SIAC-SGI y Oferta Académica
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
              Plataforma institucional unificada para el seguimiento en tiempo real del Plan de
              Desarrollo 2025–2030, Decreto 1330 de 2019, Acuerdo 01 de 2025 del CESU y el
              Sistema Integrado de Gestión (ISO 9001:2026, ISO 14001:2026, ISO 45001:2018 y SG-SST).
            </p>
          </div>
        </div>

        <div className="mt-10 grid sm:grid-cols-3 gap-4 border-t border-slate-800 pt-6 text-xs text-slate-300">
          <div>
            <p className="font-display text-lg font-bold text-[#f39200] tabular-nums">9 Procesos</p>
            <p className="text-slate-400">Credenciales únicas Argon2id y RLS</p>
          </div>
          <div>
            <p className="font-display text-lg font-bold text-[#f39200] tabular-nums">20 Programas</p>
            <p className="text-slate-400">16 vigentes, 3 en trámite y Maestría</p>
          </div>
          <div>
            <p className="font-display text-lg font-bold text-[#f39200] tabular-nums">48 KPIs</p>
            <p className="text-slate-400">Tablero vivo con auditoría SHA-256</p>
          </div>
        </div>
      </section>

      {/* Panel derecho de ingreso */}
      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="font-display text-2xl font-bold text-[#0f172a]">Ingreso al ERP</h2>
          <p className="mt-1.5 text-sm text-[#475569]">
            Usa la credencial institucional asignada a tu proceso o coordinación de programa.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-[#b91c1c]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#0f172a]">
                Correo institucional
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="planeacion@tecnologicadeloriente.edu.co"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-[#0f172a] placeholder:text-slate-400 focus:border-[#f39200] focus:outline-none focus:ring-2 focus:ring-[#f39200]/25"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#0f172a]">
                Contraseña
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-[#0f172a] placeholder:text-slate-400 focus:border-[#f39200] focus:outline-none focus:ring-2 focus:ring-[#f39200]/25"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#f39200] px-4 py-2.5 text-sm font-semibold text-[#0f172a] hover:bg-[#e08600] focus:outline-none focus:ring-2 focus:ring-[#f39200] focus:ring-offset-2 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Validando credenciales...' : 'Ingresar al ERP'}
            </button>
          </form>

          <p className="mt-6 text-xs text-[#475569] leading-relaxed border-t border-slate-100 pt-4">
            <strong>Protección de datos (Ley 1581 de 2012):</strong> cada sesión registra trazabilidad
            criptográfica en <code>audit_logs</code> y aplica aislamiento por fila (RLS) según tu
            proceso o programa autorizado.
          </p>
        </div>
      </section>
    </div>
  )
}
