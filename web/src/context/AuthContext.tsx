import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { ApiError, apiFetch, clearTokens, getStoredAccessToken, storeTokens } from '../lib/api'
import type { AuthTokensResponse, UserProfile } from '../types/erp'

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthTokensResponse>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const STATIC_USER_KEY = 'erp_to_static_web_user'
const STATIC_ACCESS_SHA256 = 'f0386023900c801f94f3b6c67bcb27a8419d26acb8270333c5af471b677dcaa2'

function isStaticGithubPages(): boolean {
  return typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const digest = await window.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function buildStaticProfile(email: string): UserProfile {
  const normalized = email.trim().toLowerCase()
  if (normalized.includes('vicerrector')) {
    return {
      id: '00000000-0000-0000-0000-000000000001',
      email: normalized,
      full_name: 'Vicerrectoría Académica',
      role_code: 'vicerrectoria_academica',
      process_code: 'PM01',
      program_scopes: [],
      must_change_password: false,
    }
  }
  if (normalized.includes('rector')) {
    return {
      id: '00000000-0000-0000-0000-000000000002',
      email: normalized,
      full_name: 'Rectoría General',
      role_code: 'rectoria',
      process_code: 'PE01',
      program_scopes: [],
      must_change_password: false,
    }
  }
  if (normalized.includes('planeacion') || normalized.includes('calidad')) {
    return {
      id: '00000000-0000-0000-0000-000000000003',
      email: normalized,
      full_name: 'Dirección de Planeación y Calidad',
      role_code: 'calidad_siac_sgi',
      process_code: 'PE02',
      program_scopes: [],
      must_change_password: false,
    }
  }
  return {
    id: '00000000-0000-0000-0000-000000000010',
    email: normalized || 'vicerrectoria@tecnologicadeloriente.edu.co',
    full_name: 'Dirección Académica · Consulta Web',
    role_code: 'vicerrectoria_academica',
    process_code: 'PM01',
    program_scopes: [],
    must_change_password: false,
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  const refreshProfile = useCallback(async () => {
    if (isStaticGithubPages()) {
      const saved = sessionStorage.getItem(STATIC_USER_KEY)
      if (saved) {
        try {
          setUser(JSON.parse(saved) as UserProfile)
        } catch {
          sessionStorage.removeItem(STATIC_USER_KEY)
          setUser(null)
        }
      } else {
        setUser(null)
      }
      setLoading(false)
      return
    }
    const token = getStoredAccessToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const me = await apiFetch<UserProfile>('/api/v1/auth/me')
      setUser(me)
    } catch {
      clearTokens()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshProfile()
  }, [refreshProfile])

  const login = useCallback(async (email: string, password: string) => {
    if (isStaticGithubPages()) {
      const enteredHash = await sha256Hex(password)
      if (enteredHash !== STATIC_ACCESS_SHA256) {
        throw new ApiError(401, 'Credenciales inválidas. Verifica tu correo y contraseña institucional.')
      }
      const profile = buildStaticProfile(email)
      sessionStorage.setItem(STATIC_USER_KEY, JSON.stringify(profile))
      setUser(profile)
      return {
        access_token: 'static-web-session',
        refresh_token: 'static-web-session',
        token_type: 'bearer',
        expires_in: 3600,
        must_change_password: false,
      }
    }
    const tokens = await apiFetch<AuthTokensResponse>(
      '/api/v1/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      false,
    )
    storeTokens(tokens.access_token, tokens.refresh_token)
    const me = await apiFetch<UserProfile>('/api/v1/auth/me')
    setUser(me)
    return tokens
  }, [])

  const logout = useCallback(async () => {
    if (isStaticGithubPages()) {
      sessionStorage.removeItem(STATIC_USER_KEY)
      setUser(null)
      return
    }
    try {
      await apiFetch<void>('/api/v1/auth/logout', { method: 'POST' }, false)
    } catch {
      // Ignoramos error si el token ya expiró
    } finally {
      clearTokens()
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return ctx
}
