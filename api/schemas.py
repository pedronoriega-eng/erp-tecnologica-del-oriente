"""Esquemas Pydantic v2 estrictos alineados con contracts/openapi.yaml v1.1.0."""

from __future__ import annotations

from datetime import date
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class LoginRequest(StrictModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class RefreshRequest(StrictModel):
    refresh_token: str = Field(min_length=16, max_length=256)


class ChangePasswordRequest(StrictModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=12, max_length=128)


class MeasurementCreate(StrictModel):
    kpi_id: str
    program_id: str | None = None
    period_id: str
    process_code: str = Field(min_length=2, max_length=20)
    numerator: float | None = None
    denominator: float | None = None
    measured_value: float
    evidence_submission_id: str | None = None
    notes: str | None = Field(default=None, max_length=1000)


class UploadUrlRequest(StrictModel):
    filename: str = Field(min_length=3, max_length=180)
    mime_type: str
    size_bytes: int = Field(ge=1, le=10_485_760)
    sha256_hex: str = Field(min_length=64, max_length=64)


class EvidenceCreate(StrictModel):
    kpi_id: str
    program_id: str | None = None
    period_id: str
    process_code: str = Field(min_length=2, max_length=20)
    evidence_file_id: str | None = None
    title: str = Field(min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    normative_ref: str = Field(min_length=2, max_length=120)


class EvidenceReviewRequest(StrictModel):
    status: Literal["en_revision", "aprobado", "devuelto"]
    review_notes: str | None = Field(default=None, max_length=1000)


class ImprovementPlanCreate(StrictModel):
    code: str = Field(min_length=3, max_length=60)
    program_id: str | None = None
    process_code: str
    factor_or_condicion: str
    opportunity_desc: str
    action_goal: str
    responsible_user_id: str
    budget_cop: float = Field(default=0, ge=0)
    budget_source: str | None = None
    due_date: date


class TimetableSolveRequest(StrictModel):
    period_id: str
    max_seconds: int = Field(default=15, ge=1, le=60)
    max_group_size: int = Field(default=70, ge=1, le=70)
    sections: list[dict[str, Any]]
    rooms: list[dict[str, Any]]
    instructors: list[dict[str, Any]]


class OfferProjectionRequest(StrictModel):
    period_id: str
    program_code: str = Field(min_length=2, max_length=40)
    modality: Literal["presencial", "virtual"]
    tuition_per_student_cop: int = Field(default=2_800_000, ge=500_000, le=50_000_000)
    max_faculty_cost_ratio_pct: float = Field(default=35.0, ge=5.0, le=80.0)
    max_group_size: int = Field(default=70, ge=1, le=70)
    max_seconds: int = Field(default=15, ge=1, le=60)
    courses: list[dict[str, Any]] = Field(min_length=1)
    rooms: list[dict[str, Any]] = Field(min_length=1)
    instructors: list[dict[str, Any]] = Field(min_length=1)


class ConsentCreate(StrictModel):
    subject_ref_hash: str = Field(min_length=16, max_length=128)
    policy_version: str = Field(min_length=2, max_length=40)
    purpose: str = Field(min_length=3, max_length=300)
    accepted: bool


class ArcoCreate(StrictModel):
    request_type: Literal["consulta", "actualizacion", "rectificacion", "supresion", "revocatoria"]
    description: str = Field(min_length=5, max_length=2000)


class EnrollmentRow(StrictModel):
    student_code: str = Field(min_length=2, max_length=60)
    student_ref_hash: str = Field(min_length=16, max_length=128)
    semester_level: int = Field(default=1, ge=1, le=12)
    enrollment_status: Literal["nuevo", "antiguo", "rematriculado", "egresado", "desertor"] = "rematriculado"


class BulkEnrollmentImportRequest(StrictModel):
    program_id: str
    period_id: str
    modality: Literal["presencial", "virtual"]
    file_name: str = Field(min_length=3, max_length=180)
    sha256_hex: str = Field(min_length=64, max_length=64)
    rows: list[EnrollmentRow] = Field(min_length=1, max_length=5000)


class PdiPillarCreate(StrictModel):
    code: str = Field(min_length=3, max_length=40)
    name: str = Field(min_length=3, max_length=240)
    horizon: str = Field(default="2025-2030", max_length=20)
    description: str | None = Field(default=None, max_length=1000)


class PdiActivityCreate(StrictModel):
    goal_id: str
    code: str = Field(min_length=3, max_length=50)
    title: str = Field(min_length=3, max_length=240)
    responsible_user_id: str | None = None
    start_date: date | None = None
    due_date: date | None = None
    progress_pct: float = Field(default=0, ge=0, le=100)
    status: Literal["pendiente", "en_curso", "completada", "retrasada"] = "pendiente"


class PdiActivityPatch(StrictModel):
    progress_pct: float | None = Field(default=None, ge=0, le=100)
    status: Literal["pendiente", "en_curso", "completada", "retrasada"] | None = None
    evidence_submission_id: str | None = None
