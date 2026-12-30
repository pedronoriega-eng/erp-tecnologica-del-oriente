import React from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AuditoriaHabeasPage } from './pages/AuditoriaHabeasPage'
import { ChangePasswordPage } from './pages/ChangePasswordPage'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { MatriculasPage } from './pages/MatriculasPage'
import { OfertaOrToolsPage } from './pages/OfertaOrToolsPage'
import { OrganigramaGestionPage } from './pages/OrganigramaGestionPage'
import { PortalCargaPage } from './pages/PortalCargaPage'
import { ProcedimientosPage } from './pages/ProcedimientosPage'
import { SiacSgiPdiPage } from './pages/SiacSgiPdiPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] text-sm text-[#475569]">
        Verificando sesión institucional...
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  if (user.must_change_password) {
    return <Navigate to="/cambiar-clave" replace />
  }
  return <>{children}</>
}

function PasswordChangeRoute() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return <ChangePasswordPage />
}

export function App() {
  const isGithubPages = typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
  const Router = isGithubPages ? HashRouter : BrowserRouter
  const defaultRoute = isGithubPages ? '/procedimientos' : '/dashboard'
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cambiar-clave" element={<PasswordChangeRoute />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/carga"
            element={
              <ProtectedRoute>
                <PortalCargaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/oferta"
            element={
              <ProtectedRoute>
                <OfertaOrToolsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/siac-sgi"
            element={
              <ProtectedRoute>
                <SiacSgiPdiPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/matriculas"
            element={
              <ProtectedRoute>
                <MatriculasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/procedimientos"
            element={
              <ProtectedRoute>
                <ProcedimientosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organigrama"
            element={
              <ProtectedRoute>
                <OrganigramaGestionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/auditoria"
            element={
              <ProtectedRoute>
                <AuditoriaHabeasPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to={defaultRoute} replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  )
}
export default App
