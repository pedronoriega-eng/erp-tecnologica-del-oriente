---
name: to-qa-playwright-pytest
description: "Estrategia de aseguramiento de calidad con pytest (API, RLS y solver OR-Tools) y Playwright E2E (login por rol -> carga de evidencia -> actualización inmediata del Dashboard) para el ERP TO."
license: MIT
adapted_from:
  - e2e-testing (_research/skills/sickn33/skills/e2e-testing/SKILL.md)
  - pytest-skill (_research/skills/sickn33/skills/pytest-skill/SKILL.md)
upstream_license: MIT
---

# TO — Pruebas Automatizadas QA (pytest + Playwright)

## Cobertura mínima obligatoria
1. **Unitarias y de dominio (`pytest`):**
   - Motor OR-Tools: sin traslape de aula, sin traslape de docente, respeto de topes TC (40h / 22h sust.) y MT (20h / 12h sust.), tope de 70 estudiantes por grupo.
   - Autenticación: hash Argon2id, expiración JWT, bloqueo de acceso tras primer ingreso si no cambia contraseña.
   - Cálculo de KPIs y semáforos (`verde` / `amarillo` / `rojo`) contra `docs/KPI_CATALOG.json`.
2. **Integración de seguridad y RLS:**
   - Pruebas negativas garantizando que el coordinador de un programa no lee ni modifica evidencias de otro programa ni datos de procesos transversales restringidos.
   - Verificación de inmutabilidad de `audit_logs` y cadena SHA-256 íntegra.
3. **E2E (`Playwright`):**
   - Flujo crítico obligatorio: inicio de sesión con credencial de prueba de un proceso → carga de medición cuantitativa y evidencia PDF sintética → verificación de que el **Dashboard en tiempo real** actualiza el KPI sin recargar la página → confirmación de registro en `audit_logs`.
   - Mantener capturas y trazas de Playwright fuera de Git (pueden incluir tokens de sesión). Usar solo cuentas y PDFs sintéticos en pruebas.
