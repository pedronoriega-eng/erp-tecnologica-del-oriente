import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiFetch, clearTokens, getStoredAccessToken, storeTokens } from '../lib/api'
import type { AuthTokensResponse, UserProfile } from '../types/erp'

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthTokensResponse>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const STATIC_WEB_USER: UserProfile = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'vicerrectoria@tecnologicadeloriente.edu.co',
  full_name: 'Vicerrectoría Académica · Consulta Web',
  role_code: 'vicerrectoria_academica',
  process_code: 'PM01',
  program_scopes: [],
  must_change_password: false,
}

function isStaticGithubPages(): boolean {
  return typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  const refreshProfile = useCallback(async () => {
    if (isStaticGithubPages()) {
      setUser(STATIC_WEB_USER)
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
