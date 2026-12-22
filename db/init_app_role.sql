-- =============================================================================
-- Rol de aplicación NO superusuario y SIN BYPASSRLS para forzar Row-Level Security
-- en desarrollo local y pruebas automatizadas (equivale al rol autenticado).
-- =============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'erp_app_user') THEN
        CREATE ROLE erp_app_user
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOREPLICATION
            NOBYPASSRLS
            LOGIN
            PASSWORD 'erp_app_local_dev';
    END IF;
END;
$$;

GRANT USAGE ON SCHEMA public TO erp_app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO erp_app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO erp_app_user;

-- Garantía estricta de inmutabilidad en audit_logs: solo SELECT e INSERT
REVOKE UPDATE, DELETE, TRUNCATE ON public.audit_logs FROM erp_app_user;
GRANT SELECT, INSERT ON public.audit_logs TO erp_app_user;

-- Permisos de ejecución para funciones helper RLS
GRANT EXECUTE ON FUNCTION public.current_app_user_id() TO erp_app_user;
GRANT EXECUTE ON FUNCTION public.current_app_role() TO erp_app_user;
GRANT EXECUTE ON FUNCTION public.user_has_program_scope(uuid) TO erp_app_user;
GRANT EXECUTE ON FUNCTION public.fn_recalculate_kpi_snapshot(uuid, uuid, uuid) TO erp_app_user;
