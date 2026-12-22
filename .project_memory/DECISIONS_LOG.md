# Decisions Log (ADR)

Solo se agregan nuevas entradas; no editar decisiones cerradas.

## ADR-001: Base de datos y hosting en Supabase Free
- **Fecha:** 2026-12-21 (Gate 0)
- **Decisión:** Usar Supabase Free en la nube (PostgreSQL + RLS + Realtime + Storage + Auth).
- **Motivo:** Aprobado por el usuario para arranque a costo cero con Realtime y Storage integrados. La ruta de escalamiento para 300.000 estudiantes se documentará en Fase 2.

## ADR-002: Motor de horarios propio con OR-Tools
- **Fecha:** 2026-12-21 (Gate 0)
- **Decisión:** Desarrollar un solver propio en Python usando Google OR-Tools (Apache-2.0) que replique el modelo de restricciones de UniTime/cpsolver. UniTime original no se despliega.
- **Motivo:** Evitar costos y complejidad operativa de Java/Tomcat en hosting gratuito.

## ADR-003: Matriz inicial de 9 roles
- **Fecha:** 2026-12-21 (Gate 0)
- **Decisión:** Incluir los 7 procesos propuestos (Rectoría, Planeación/Plan de Desarrollo, Calidad/SIAC-SGI, Coordinaciones de Programa, Investigación, Extensión y Proyección Social, Bienestar Institucional) más Administrador y Vicerrectoría Académica.
- **Abierto:** Decidir en Fase 2 si se crea un usuario por cada programa académico.

## ADR-004: Cuenta Google Stitch y enfoque clean-room
- **Fecha:** 2026-12-21 (Gate 0)
- **Decisión:** Referenciar la cuenta abierta del usuario en `https://stitch.google.com/u/1/` para diseño UI/UX en Fase 3. De `openeducat_erp` (LGPL-3), `UniTime` y `morluto/rea` solo se extraen modelos de datos y lógica de restricciones (clean-room).

## ADR-005: Ediciones normativas ISO y reglas de higiene (Fase 1)
- **Fecha:** 2026-12-21 (Cierre Fase 1)
- **Decisión:** El módulo SGI referenciará **ISO 9001:2026**, **ISO 14001:2026** e **ISO 45001:2018** (con nota de transición ISO 45001:2027 en DIS), corrigiendo las citas a "2025" presentes en los documentos locales. Se excluye contenido personal hallado en `SIG-PE-MA-01` y se exige saneamiento de referencias a "química" en el banco de preguntas antes de sembrar en BD.

