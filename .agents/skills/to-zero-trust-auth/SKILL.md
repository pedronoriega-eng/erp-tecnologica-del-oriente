---
name: to-zero-trust-auth
description: "Estándares de autenticación Zero-Trust, RBAC con 9 roles y 16 alcances de programa, hashes Argon2id y auditoría negativa de autorización para el ERP de la Tecnológica del Oriente."
license: CC-BY-4.0
adapted_from:
  - api-security-best-practices (_research/skills/sickn33/skills/api-security-best-practices/SKILL.md)
  - broken-authentication (_research/skills/sickn33/skills/broken-authentication/SKILL.md)
  - marketplace-rbac-audit (_research/skills/sickn33/skills/marketplace-rbac-audit/SKILL.md)
upstream_license: "CC-BY-4.0 (api-security-best-practices, marketplace-rbac-audit) + MIT (broken-authentication)"
---

# TO — Autenticación Zero-Trust y Auditoría RBAC

Skill adaptada para los **9 roles institucionales** y las **16 coordinaciones de programa** del ERP TO.

## Prohibiciones heredadas de hallazgos Fase 1
- **Prohibido** reutilizar contraseñas fijas en código (como `ETO206` o `ETO2026` halladas en `portal-autoevaluacion/dashboard.html`).
- **Prohibido** guardar sesiones, roles o respuestas de autoevaluación en `localStorage` sin backend autenticado.
- **Prohibido** subir archivos `.env`, tokens o tablas de contraseñas en texto plano al repositorio Git.

## Reglas obligatorias
1. **Contraseñas y sesiones:**
   - Hashes exclusivamente con **Argon2id** (`memory_cost >= 65536`, `time_cost >= 3`, `parallelism >= 1`).
   - Contraseña aleatoria inicial por usuario/proceso (mín. 16 caracteres) entregada una sola vez al administrador fuera de Git, con bandera `must_change_password = true` en el primer ingreso.
   - JWT firmado con algoritmo fijo (`EdDSA` o `HS256` con secreto >= 256 bits en variable de entorno), `iss`/`aud` explícitos y expiración corta (<= 30 min) + refresh rotativo con revocación en servidor.
2. **Separación de dimensiones de autorización:**
   - **Rol:** uno de los 9 aprobados (`admin`, `rectoria`, `vicerrectoria_academica`, `planeacion_pdi`, `calidad_siac_sgi`, `coordinacion_programa`, `investigacion`, `extension_proyeccion`, `bienestar`).
   - **Alcance (scope):** `program_id` o `process_code` validado siempre en servidor y PostgreSQL RLS, jamás tomado del cuerpo del request sin verificación.
   - **Estado del registro:** evidencias en `aprobado` son inmutables (solo nueva versión).
3. **Pruebas negativas obligatorias:**
   - Intentar acceso cruzado entre coordinadores de distintos programas (debe responder 403/0 filas).
   - Validar que un usuario sin rol `admin` no puede crear usuarios ni modificar `audit_logs`.
   - Aplicar rate limiting en `/auth/login` y respuestas genéricas 401 sin filtrar si el correo existe.
