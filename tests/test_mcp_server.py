"""Pruebas reales de las 6 herramientas FastMCP y verificación estricta anti-PII."""

import json

import psycopg

from api.config import DATABASE_URL
from mcp_server.erp_to_mcp.server import (
    to_get_decree1330_status,
    to_get_kpis_summary,
    to_get_pdi_cascade_progress,
    to_get_program_gaps_acuerdo01,
    to_get_satv_aggregates,
    to_simulate_faculty_load,
)


def _assert_no_pii(obj):
    raw = json.dumps(obj, ensure_ascii=False).lower()
    assert "$argon2id$" not in raw
    assert "@erp.tecnologicadeloriente.edu.co" not in raw
    assert "password_hash" not in raw
    assert obj.get("pii_redacted") is True


def test_mcp_all_6_tools_and_zero_pii():
    # 1) KPIs summary
    kpis = to_get_kpis_summary()
    _assert_no_pii(kpis)
    assert sum(kpis["totals"].values()) >= 48

    # 2) Brechas Acuerdo 01/2025 sobre SST-PRES
    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id::text FROM public.programs WHERE code = 'SST-PRES'")
            sst_id = cur.fetchone()[0]
    gaps = to_get_program_gaps_acuerdo01(program_id=sst_id)
    _assert_no_pii(gaps)
    assert gaps["weighted_pct"] == 10.20
    assert gaps["strict_pct"] == 2.04

    # 3) Decreto 1330
    d1330 = to_get_decree1330_status(program_id=sst_id)
    _assert_no_pii(d1330)
    assert len(d1330["institutional_conditions"]) > 0
    assert len(d1330["program_conditions"]) > 0

    # 4) Simulación carga docente
    sim = to_simulate_faculty_load("TC", 5, "virtual", 40, 3, True)
    _assert_no_pii(sim)
    assert sim["feasible"] is True
    assert sim["total_students_block"] == 200

    # 5) Agregados SAT-V
    satv = to_get_satv_aggregates()
    _assert_no_pii(satv)
    assert isinstance(satv["items"], list)

    # 6) Cascada PDI 2025-2030
    pdi = to_get_pdi_cascade_progress()
    _assert_no_pii(pdi)
    assert len(pdi["pillars"]) == 9
