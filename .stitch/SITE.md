# Sitemap — ERP Integral Tecnológica del Oriente

- **Cuenta Google Stitch:** `https://stitch.google.com/u/1/`
- **Proyecto Stitch:** `projects/4300676001313299052`
- **Design System Asset:** `assets/6942850409043938191`

| # | Slug | Ruta React | Screen ID (Stitch) | Tamaño diseño | Rol principal / acceso |
|---|---|---|---|---|---|
| 1 | `login` | `/login` | `d440270ef93749428af1a4f541be7032` | 2560×2048 | Público (9 roles con credenciales únicas Argon2id) |
| 2 | `dashboard-realtime` | `/dashboard` | `73adc595e19f40c2bbb0c2f601f4ff12` | 2560×3206 | Todos los roles autenticados (lectura global en vivo) |
| 3 | `portal-carga` | `/carga` | `70cc50dcba5d4ce2b7db995d63d6caaf` | 2560×3110 | Responsables de proceso y 16 coordinaciones (aislado RLS) |
| 4 | `oferta-ortools` | `/oferta` | `beb78fde947f46e89e1e37dd1a282f1a` | 2560×2246 | `vicerrectoria_academica`, `admin` (ejecución); demás lectura |
| 5 | `siac-sgi` | `/siac-sgi` | `b6cc9a4fce2b4f798f539998bd3f85a1` | 2560×2942 | `calidad_siac_sgi`, `rectoria`, `planeacion_pdi`, programas |

## Módulos complementarios previstos en Fase 4 (comparten shell/sidebar)
- `/investigacion` — `COLLEGIUM`, semilleros `IDEPI`, `SAIF`, `GESTONOVA`, productos I+D+i.
- `/extension` — convenios, beneficiarios, educación continua, egresados y movilidad.
- `/bienestar` — estrategias de permanencia y agregados `SAT-V 2026` (sin PII).
- `/auditoria` — `audit_logs` inmutable SHA-256 (solo `admin`, `rectoria`, `calidad_siac_sgi`).
- `/cambiar-clave` — flujo obligatorio de primer ingreso (`must_change_password = true`).
