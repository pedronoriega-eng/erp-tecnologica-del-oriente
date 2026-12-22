"""Valida contratos OpenAPI 3.1 y MCP en local."""

import json
from pathlib import Path

import yaml

oa = yaml.safe_load(Path("contracts/openapi.yaml").read_text(encoding="utf-8"))
mcp = json.loads(Path("contracts/mcp.json").read_text(encoding="utf-8"))

assert oa["openapi"] == "3.1.0", "OpenAPI debe ser 3.1.0"
assert len(oa["paths"]) == 29, f"Esperadas 29 rutas OpenAPI, encontradas {len(oa['paths'])}"
assert len(mcp["tools"]) == 6, f"Esperadas 6 herramientas MCP, encontradas {len(mcp['tools'])}"

print(
    f"  OK: OpenAPI {oa['info']['version']} ({len(oa['paths'])} rutas) | "
    f"MCP {mcp['version']} ({len(mcp['tools'])} herramientas)"
)
