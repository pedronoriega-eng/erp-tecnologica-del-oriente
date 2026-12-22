---
name: to-react-realtime-dashboard
description: "Patrones de frontend React + TypeScript + Vite + Tailwind CSS con actualización instantánea mediante Supabase Realtime y accesibilidad WCAG AA para el Dashboard y Portal de Carga del ERP TO."
license: MIT
adapted_from:
  - react-patterns (_research/skills/sickn33/skills/react-patterns/SKILL.md)
  - tailwind-design-system (_research/skills/sickn33/skills/tailwind-design-system/SKILL.md)
upstream_license: MIT
---

# TO — Frontend React, Tailwind y Dashboard en Tiempo Real

## Estándares técnicos
- **Stack:** React 19 + TypeScript (modo `strict`) + Vite + Tailwind CSS v4 + Recharts (o ECharts) + `@supabase/supabase-js`.
- **Tokens CSS:** sincronizados directamente desde `.stitch/DESIGN.md` / `STITCH_SPECS.json` (cero colores sueltos fuera del tema).
- **Tiempo real obligatorio:**
  - El Dashboard se suscribe a `postgres_changes` sobre `public.kpi_snapshots` (y `evidence_submissions` agregadas).
  - Cuando un responsable carga una evidencia o medición cuantitativa, la UI refleja el cambio en vivo sin recargar la página, mostrando indicador discreto de última actualización y animación sutil de delta.
  - Limpiar siempre las suscripciones en el `return` de `useEffect`.
- **Estados completos por vista:** carga (skeleton), vacío (instrucción clara al responsable), poblado, error (mensaje accionable) y diseño adaptable (escritorio 1440px, portátil 1280px y móvil 375px).
- **Accesibilidad WCAG AA:** contraste >= 4,5:1 en texto normal y >= 3:1 en bordes/iconos/texto grande; foco de teclado visible; etiquetas ARIA en controles y gráficos.
- **Cero placeholders:** todo KPI sin dato histórico conciliado se muestra como `"Sin dato cargado"` con enlace al proceso responsable, jamás con cifras inventadas.
