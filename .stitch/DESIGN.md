# Design System — ERP Integral Tecnológica del Oriente

Fuente oficial en Google Stitch: proyecto `projects/4300676001313299052` · Design System `assets/6942850409043938191` (`https://stitch.google.com/u/1/`).

## Tokens de color (WCAG AA)
| Token | Hex | Uso | Regla de contraste |
|---|---|---|---|
| `--color-brand-primary` | `#f39200` | CTAs primarios, ítem activo en sidebar, foco | Sobre blanco usar `#8a5100` o `#b45309` para texto pequeño (>= 4,5:1). En botones `#f39200`, evaluar texto `#0f172a` para máximo contraste. |
| `--color-brand-primary-text` | `#8a5100` | Texto/enlaces naranjas sobre fondo claro | >= 5,4:1 sobre `#ffffff`. |
| `--color-surface-sidebar` | `#0f172a` | Sidebar fija (256 px), panel izquierdo de Login | Texto `#f8fafc` / `#cbd5e1`. |
| `--color-surface-bg` | `#f8fafc` | Fondo general de aplicación | — |
| `--color-surface-card` | `#ffffff` | Tarjetas, tablas, modales | Borde `1px solid #e2e8f0`. |
| `--color-text-primary` | `#0f172a` | Titulares y cifras principales | >= 15:1 sobre `#ffffff`. |
| `--color-text-secondary` | `#475569` | Subtítulos, etiquetas, descripciones | >= 7:1 sobre `#ffffff`. |
| `--color-kpi-green` | `#047857` | Semáforo verde (>= 90 %) e insignia Realtime | >= 5,4:1 sobre `#ffffff`. |
| `--color-kpi-amber` | `#b45309` | Semáforo amarillo (70–89 %) y alertas `DISC-*` | >= 4,6:1 sobre `#ffffff`. |
| `--color-kpi-red` | `#b91c1c` | Semáforo rojo (< 70 % / crítico) | >= 5,7:1 sobre `#ffffff`. |
| `--color-kpi-neutral` | `#64748b` | Estado `sin_dato` | >= 4,7:1 sobre `#ffffff`. |

## Tipografía
- **Titulares y cifras KPI:** `Hanken Grotesk` (`600` / `700`), `font-variant-numeric: tabular-nums`.
- **Cuerpo, formularios y tablas:** `Inter` (`400` / `500` / `600`).
- **Hashes SHA-256 / códigos técnicos:** fuente monoespaciada del sistema (`ui-monospace`).

## Espaciado y forma
- **Roundness:** `ROUND_EIGHT` (`8px` en inputs/botones, `12px` en tarjetas).
- **Layout:** sidebar izquierda fija `256px`, barra superior `64px`, rejilla base `8px`, padding tarjetas `20px–24px`.
- **Estados obligatorios en React (Fase 4):** en vivo (Realtime), skeleton de carga, vacío accionable, error claro y responsivo (`1440px`, `1280px`, `375px`).

> **Nota de rigor:** los prototipos de Stitch ilustran la estructura visual; en Fase 4 todos los créditos, SNIES, porcentajes y nombres de programas se renderizan **exclusivamente** desde PostgreSQL / `programs_catalog.json` / `KPI_CATALOG.json` (nunca datos ilustrativos quemados).
