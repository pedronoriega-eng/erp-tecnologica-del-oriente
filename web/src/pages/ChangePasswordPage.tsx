import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ApiError, apiFetch } from '../lib/api'
import { sha256TextHex } from '../lib/hash'

export function ChangePasswordPage() {
  const { user, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptedHabeas, setAcceptedHabeas] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (newPassword.length < 12) {
      setError('La nueva contraseña debe tener al menos 12 caracteres.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas nuevas no coinciden.')
      return
    }
    if (!acceptedHabeas) {
      setError('Debes aceptar la política de tratamiento de datos (Ley 1581 de 2012).')
      return
    }

    setSubmitting(true)
    try {
      await apiFetch('/api/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      })
      if (user) {
        const subjectHash = await sha256TextHex(user.email)
        await apiFetch('/api/v1/habeas-data/consent', {
          method: 'POST',
          body: JSON.stringify({
            subject_ref_hash: subjectHash,
            policy_version: 'ley-1581-2026-v1',
            purpose: 'Gestión académica, acreditación SIAC y SGI institucional',
            accepted: true,
          }),
        })
      }
      await refreshProfile()
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo actualizar la contraseña.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-6">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-[#8a5100]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#0f172a]">
              Cambio obligatorio de contraseña inicial
            </h1>
            <p className="text-xs text-[#475569]">
              Cuenta: {user?.email ?? 'usuario'} · Política Zero-Trust
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-[#b91c1c]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="cur-pwd" className="block text-sm font-medium text-[#0f172a]">
              Contraseña temporal actual
            </label>
            <input
              id="cur-pwd"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#f39200] focus:outline-none focus:ring-2 focus:ring-[#f39200]/25"
            />
          </div>

          <div>
            <label htmlFor="new-pwd" className="block text-sm font-medium text-[#0f172a]">
              Nueva contraseña (mínimo 12 caracteres)
            </label>
            <input
              id="new-pwd"
              type="password"
              required
              minLength={12}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#f39200] focus:outline-none focus:ring-2 focus:ring-[#f39200]/25"
            />
          </div>

          <div>
            <label htmlFor="conf-pwd" className="block text-sm font-medium text-[#0f172a]">
              Confirmar nueva contraseña
            </label>
            <input
              id="conf-pwd"
              type="password"
              required
              minLength={12}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#f39200] focus:outline-none focus:ring-2 focus:ring-[#f39200]/25"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-[#475569] cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedHabeas}
              onChange={(e) => setAcceptedHabeas(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#f39200]"
            />
            <span>
              Autorizo el tratamiento de datos institucionales conforme a la{' '}
              <strong className="text-[#0f172a]">Ley 1581 de 2012 (Habeas Data)</strong> y la
              política interna de la Corporación Escuela Tecnológica del Oriente.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f39200] px-4 py-2.5 text-sm font-semibold text-[#0f172a] hover:bg-[#e08600] disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? 'Guardando...' : 'Actualizar clave y entrar al Dashboard'}
          </button>
        </form>
      </div>
    </div>
  )
}
