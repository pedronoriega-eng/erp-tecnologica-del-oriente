# Adaptación de Agent Skills al ERP Tecnológica del Oriente

Registro trazable de las 10 skills instaladas en `.agents/skills/`, adaptadas en la Fase 2 (Act 2.1) a partir del inventario real clonado en `_research/skills/`. Ninguna skill fue inventada; todas provienen de rutas verificadas en `.project_memory/research/shortlist_skills.json`.

| # | Skill adaptada (`.agents/skills/`) | Skills fuente reales (`_research/skills/sickn33/skills/`) | Licencia original | Qué se adaptó para la Tecnológica del Oriente |
|---|---|---|---|---|
| 1 | `to-supabase-rls` | `supabase-postgres-best-practices`, `database-security` | MIT | RLS obligatorio por rol y `program_id`, trigger PL/pgSQL hacia `kpi_snapshots` + Supabase Realtime, audit trail SHA-256 append-only, límites reales Supabase Free (500 MB BD / 1 GB Storage). |
| 2 | `to-zero-trust-auth` | `api-security-best-practices`, `broken-authentication`, `marketplace-rbac-audit` | CC-BY-4.0 / MIT | Hashes Argon2id, cambio obligatorio de contraseña en primer ingreso, 9 roles + scopes de programa, prohibición expresa de patrones tipo `ETO206`/`LocalStorage`. |
| 3 | `to-fastapi-ortools` | `fastapi-pro`, `python-fastapi-development` | MIT | Backend FastAPI + Pydantic v2 + solver OR-Tools CP-SAT clean-room replicando `UniTime/cpsolver` con calendario 16 semanas / 2 momentos / N1–N6 y carga TC 40h / MT 20h. |
| 4 | `to-mcp-governance` | `mcp-builder`, `mcp-server-security` | Apache-2.0 / MIT | Servidor FastMCP de solo lectura/simulación por defecto, sin PII cruda, TLS en remoto, defensa contra prompt injection en evidencias y logging auditado. |
| 5 | `to-stitch-ui` | `stitch-ui-design`, `stitch-loop` | MIT / Apache-2.0 | Flujo baton en Google Stitch (`stitch.google.com/u/1/`) con paleta verificada TO (`#f39200`, `#0f172a`, Hanken Grotesk/Outfit + Inter) y 5 pantallas obligatorias. |
| 6 | `to-react-realtime-dashboard` | `react-patterns`, `tailwind-design-system` | MIT | React 19 + TS strict + Vite + Tailwind + suscripción `postgres_changes` en vivo, estados completos, WCAG AA y cero cifras inventadas. |
| 7 | `to-qa-playwright-pytest` | `e2e-testing`, `pytest-skill` | MIT | Suite `pytest` (solver OR-Tools, KPIs, auth, pruebas negativas RLS) + E2E Playwright (*Login → Carga evidencia → Dashboard en tiempo real*). |
| 8 | `to-ci-security-devops` | `github-actions`, `docker-expert` | MIT | Pipeline GitHub Actions gratuito con `gitleaks`, `pip-audit`, `npm audit`, `tsc`, `pytest` y Dockerfile multi-stage sin root ni secretos. |
| 9 | `to-erp-architecture` | `architecture` | MIT | Clean-room frente a `openeducat_erp` (LGPL-3) y `UniTime` (Apache-2.0), ADRs obligatorios y memoria `.project_memory/` con Tarjetas de Relevo. |
| 10 | `to-siac-sgi-habeas-data` | `gdpr-data-handling` | MIT | Adaptado a Decreto 1330/2019, Acuerdo 01/2025 CESU, **ISO 9001:2026**, **ISO 14001:2026**, **ISO 45001:2018**, Dec. 1072/2015, Res. 0312/2019 y **Ley 1581/2012** (Habeas Data / ARCO). Incluye alertas de higiene de Fase 1. |

## Referencias complementarias verificadas en `heilcheng/awesome-agent-skills` (MIT)
El repositorio `heilcheng/awesome-agent-skills` es un índice curado de 483 enlaces externos (0 `SKILL.md` locales). De allí se referencian como consulta externa:
- `anthropics/mcp-builder` → `https://github.com/anthropics/skills/tree/main/skills/mcp-builder`
- `openai/playwright` → `https://github.com/openai/skills/tree/main/skills/.curated/playwright`
- `anthropics/webapp-testing` → `https://github.com/anthropics/skills/tree/main/skills/webapp-testing`
- `neondatabase/neon-postgres` → `https://github.com/neondatabase/agent-skills/tree/main/skills/neon-postgres`

> Nota de cumplimiento: los archivos de origen en `_research/skills/` permanecen fuera de Git. Las licencias originales (MIT, Apache-2.0, CC-BY-4.0) quedan reconocidas en el frontmatter de cada `SKILL.md` adaptado.
