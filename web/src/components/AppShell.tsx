import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Activity,
  BookOpen,
  Briefcase,
  CalendarClock,
  FileCheck2,
  LogOut,
  Menu,
  ShieldCheck,
  UploadCloud,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard en Vivo', icon: Activity },
  { to: '/carga', label: 'Portal de Carga', icon: UploadCloud },
  { to: '/oferta', label: 'Oferta y Horarios', icon: CalendarClock },
  { to: '/siac-sgi', label: 'SIAC · SGI · PDI', icon: FileCheck2 },
  { to: '/matriculas', label: 'Matrículas 2027–2030', icon: Users },
  { to: '/procedimientos', label: 'Procesos y Guías', icon: BookOpen },
  { to: '/organigrama', label: 'Organigrama y Cargos', icon: Briefcase },
  { to: '/auditoria', label: 'Auditoría y Habeas Data', icon: ShieldCheck },
]

export function AppShell({
  title,
  subtitle,
  rightSlot,
  children,
}: {
  title: string
  subtitle?: string
  rightSlot?: React.ReactNode
  children: React.ReactNode
}) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0f172a] text-[#f8fafc] px-4 py-5">
      <div>
        <div className="pb-5 border-b border-slate-800">
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm">
            <img
              src="./logo-to.png"
              alt="Tecnológica del Oriente — Institución de Educación Superior"
              className="h-9 w-auto object-contain"
            />
          </div>
          <p className="mt-2 px-1 text-[11px] text-slate-400 truncate">
            ERP Institucional · SIAC / SGI / PDI
          </p>
        </div>

        <nav className="mt-5 space-y-1" aria-label="Navegación principal">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#f39200] text-[#0f172a] font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 rounded-lg border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300">
          <div className="flex items-center gap-1.5 font-semibold text-amber-400">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Horizonte 2027–2030</span>
          </div>
          <p className="mt-1 text-slate-400 leading-relaxed">
            Ruta a Corporación Universitaria · Meta 5.000 (2027) → 300.000 estudiantes (2030).
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800 pt-4">
        {user && (
          <div className="mb-3 px-2">
            <p className="text-xs font-semibold text-white truncate">{user.full_name}</p>
            <p className="text-[11px] text-slate-400 truncate">
              Rol: {user.role_code} · Proceso: {user.process_code}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#f8fafc] text-[#0f172a]">
      {/* Sidebar escritorio */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Drawer móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Cerrar menú"
            className="flex-1 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <button
            type="button"
            aria-label="Cerrar menú lateral"
            onClick={() => setMobileOpen(false)}
            className="absolute top-3 right-3 rounded-lg bg-white p-2 text-slate-900 shadow"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Contenido principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#0f172a] truncate">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-[#475569] truncate">{subtitle}</p>}
            </div>
          </div>
          {rightSlot && <div className="flex items-center gap-3 shrink-0">{rightSlot}</div>}
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  )
}
