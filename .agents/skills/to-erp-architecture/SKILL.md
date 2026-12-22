---
name: to-erp-architecture
description: "Marco de decisiones arquitectónicas (ADR), diseño clean-room sintetizando openeducat_erp y UniTime sin copiar código con licencia restrictiva, y protocolo de memoria .project_memory/."
license: MIT
adapted_from:
  - architecture (_research/skills/sickn33/skills/architecture/SKILL.md)
upstream_license: MIT
---

# TO — Arquitectura ERP Clean-Room y Gobernanza ADR

## Principios
1. **Clean-room estricto:**
   - De `openeducat_erp` (LGPL-3) y `UniTime` (Apache-2.0) solo se toman *conceptos de dominio, relaciones entre entidades y formulación matemática de restricciones*. Prohibido copiar código fuente literal.
2. **Simplicidad con ruta de escalamiento:**
   - Empezar desacoplado pero simple en capa gratuita (Supabase Free + FastAPI/OR-Tools + React/Vite + FastMCP). No introducir microservicios prematuros ni colas complejas antes de superar los límites documentados en `docs/ARCHITECTURE.md`.
3. **ADRs y continuidad en `.project_memory/`:**
   - Toda decisión estructural se registra como ADR numerado en `.project_memory/DECISIONS_LOG.md`.
   - Al cerrar cualquier actividad o fase, actualizar `STATE_CHECKPOINT.json` y `MEMORY_HANDOFF.md` y emitir la Tarjeta de Relevo en **español de Colombia**.
4. **Cero alucinación:**
   - Cada KPI, programa, norma o proceso en código/documentación debe trazarse a `institutional_corpus.json`, `programs_catalog.json` o fuente oficial verificada.
