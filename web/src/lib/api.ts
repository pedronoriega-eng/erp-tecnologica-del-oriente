import { handleStaticApi, isStaticGithubPagesHost } from './staticApi'

const TOKEN_KEY = 'erp_to_access_token'
const REFRESH_KEY = 'erp_to_refresh_token'

export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

export function getStoredAccessToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function getStoredRefreshToken(): string | null {
  return sessionStorage.getItem(REFRESH_KEY)
}

export function storeTokens(access: string, refresh: string): void {
  sessionStorage.setItem(TOKEN_KEY, access)
  sessionStorage.setItem(REFRESH_KEY, refresh)
}

export function clearTokens(): void {
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_KEY)
}

export class ApiError extends Error {
  status: number
  detail: string

  constructor(status: number, detail: string) {
    super(detail)
    this.status = status
    this.detail = detail
  }
}

let refreshPromise: Promise<string | null> | null = null

async function tryRefreshAccessToken(): Promise<string | null> {
  const refresh = getStoredRefreshToken()
  if (!refresh) return null
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refresh }),
      })
      if (!res.ok) {
        clearTokens()
        return null
      }
      const data = await res.json()
      storeTokens(data.access_token, data.refresh_token)
      return data.access_token as string
    } catch {
      clearTokens()
      return null
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true,
): Promise<T> {
  if (isStaticGithubPagesHost()) {
    return handleStaticApi<T>(path, options)
  }
  const token = getStoredAccessToken()
  const headers = new Headers(options.headers ?? {})
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (options.body && !(options.body instanceof ArrayBuffer) && !(options.body instanceof Blob) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })

  if (res.status === 401 && retryOn401) {
    const newToken = await tryRefreshAccessToken()
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`)
      const retryRes = await fetch(`${API_BASE}${path}`, { ...options, headers })
      if (retryRes.ok) {
        if (retryRes.status === 204) return undefined as T
        return (await retryRes.json()) as T
      }
    }
  }

  if (!res.ok) {
    let detail = `Error HTTP ${res.status}`
    try {
      const body = await res.json()
      if (typeof body?.detail === 'string') {
        detail = body.detail
      } else if (Array.isArray(body?.detail)) {
        detail = body.detail.map((d: { msg?: string }) => d.msg ?? JSON.stringify(d)).join('; ')
      }
    } catch {
      // keep default detail
    }
    throw new ApiError(res.status, detail)
  }

  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}
