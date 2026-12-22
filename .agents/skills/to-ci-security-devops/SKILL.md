---
name: to-ci-security-devops
description: "Pipelines gratuitos en GitHub Actions y contenedores Docker seguros (multi-stage, .dockerignore estricto, gitleaks, pip-audit, npm audit) para el ERP de la Tecnológica del Oriente."
license: MIT
adapted_from:
  - github-actions (_research/skills/sickn33/skills/github-actions/SKILL.md)
  - docker-expert (_research/skills/sickn33/skills/docker-expert/SKILL.md)
upstream_license: MIT
---

# TO — CI/CD Gratuito y Contenedores Seguros

## Reglas obligatorias
- **GitHub Actions (capa gratuita):**
  - Permisos mínimos por job (`permissions: contents: read`).
  - Jobs obligatorios en cada push/PR:
    1. **Detección de secretos:** `gitleaks` (falla el build si hay claves, `.env` o contraseñas en texto plano).
    2. **Backend:** `pytest` + `pip-audit` + validación de contratos OpenAPI.
    3. **Frontend:** `tsc --noEmit` + `npm run build` + `npm audit --audit-level=high`.
- **Docker endurecido (API FastAPI + OR-Tools / desarrollo local):**
  - Build multi-stage, usuario no root, `.dockerignore` excluyendo `.env`, `_research/`, `Acreditación_Alta Calidad/`, `.git/`, `node_modules/`.
  - Imagen base con versión fijada (ej. `python:3.12-slim`), healthcheck explícito en `/api/v1/health`.
  - Nunca copiar secretos en capas `ENV` ni `COPY`; inyectar siempre en tiempo de ejecución.
