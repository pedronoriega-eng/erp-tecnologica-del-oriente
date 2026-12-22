import type { Semaphore } from '../types/erp'

const LABELS: Record<Semaphore, string> = {
  verde: 'En meta',
  amarillo: 'En seguimiento',
  rojo: 'Crítico',
  sin_dato: 'Sin dato cargado',
}

const STYLES: Record<Semaphore, string> = {
  verde: 'bg-emerald-50 text-[#047857] border-emerald-200',
  amarillo: 'bg-amber-50 text-[#b45309] border-amber-200',
  rojo: 'bg-red-50 text-[#b91c1c] border-red-200',
  sin_dato: 'bg-slate-100 text-[#64748b] border-slate-200',
}

const DOTS: Record<Semaphore, string> = {
  verde: 'bg-[#047857]',
  amarillo: 'bg-[#b45309]',
  rojo: 'bg-[#b91c1c]',
  sin_dato: 'bg-[#64748b]',
}

export function SemaphoreBadge({
  semaphore,
  label,
}: {
  semaphore: Semaphore | null | undefined
  label?: string
}) {
  const key: Semaphore = semaphore && semaphore in LABELS ? semaphore : 'sin_dato'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[key]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[key]}`} />
      {label ?? LABELS[key]}
    </span>
  )
}
