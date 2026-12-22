---
name: to-fastapi-ortools
description: "Desarrollo del backend FastAPI + Pydantic v2 y el motor de programación académica OR-Tools CP-SAT que replica las restricciones de UniTime/cpsolver con las reglas académicas de la Tecnológica del Oriente."
license: MIT
adapted_from:
  - fastapi-pro (_research/skills/sickn33/skills/fastapi-pro/SKILL.md)
  - python-fastapi-development (_research/skills/sickn33/skills/python-fastapi-development/SKILL.md)
upstream_license: MIT
---

# TO — Backend FastAPI y Motor OR-Tools (Clean-Room UniTime)

## Reglas de arquitectura
- **FastAPI + Pydantic v2** con tipado estricto (`Annotated`), validación en el borde, OpenAPI versionado bajo `/api/v1/` y `extra="forbid"` en esquemas de entrada.
- **Clean-room:** el solver usa **Google OR-Tools (CP-SAT, Apache-2.0)** en Python. Replicamos el *modelo matemático* de `UniTime/cpsolver` (no se copia código Java).

## Restricciones obligatorias del motor académico TO
Parámetros institucionales verificados (`institutional_corpus.json`):
- **Calendario:** semestres de **16 semanas** divididos en **2 momentos de 8 semanas**, con **3 ingresos por semestre (6 al año: N1–N6)**.
- **Créditos y horas:** 1 crédito = 48 h totales (Presencial `1:2`, Virtual `1:3`, con 1 h sincrónica semanal en virtual).
- **Carga docente máxima:**
  - **Tiempo Completo (TC):** 40 h/semana (30 h docencia directa, **22 h con función sustantiva**), 480 h/semestre, tope 400 estudiantes/bloque y 800/semestre, 8–10 grupos, máx. 6 asignaturas, tamaño máximo de grupo 70.
  - **Medio Tiempo (MT):** 20 h/semana (14 h docencia directa, **12 h con función sustantiva**), 250 h/semestre, tope 225 estudiantes/bloque y 450/semestre, 3–5 grupos, máx. 4 asignaturas, tamaño máximo de grupo 70.
  - **Distribución 40h (Decreto 1330 / Acuerdo 01 2025):** docencia 16 h (40%), preparación 8 h (20%), investigación 10 h (25%), extensión 4 h (10%), gestión 2 h (5%) — configurable hacia esquema alternativo 28/10/2.
- **Restricciones duras (replicadas de `cpsolver`):** `RoomConstraint` (sin traslape de aula), `InstructorConstraint` (sin traslape de docente), `ClassLimitConstraint` (capacidad de aula y tope 70), `NoStudentOnlineConflicts` (misma cohorte/momento sin choque), disponibilidad docente y cumplimiento de tope TC/MT.
- **Restricciones blandas / objetivos:** `SpreadConstraint` (equilibrio semanal), `InstructorFairness` (equilibrio de carga entre docentes), `RoomPreferences`, `BackToBackInstructorPreferences` y `DepartmentBalancingPenalty`.

## Verificación
- Todo cambio en endpoints o restricciones exige pruebas con `pytest` (`test_solver_constraints.py`), comprobando factibilidad y ausencia de traslapes con datos sintéticos.
