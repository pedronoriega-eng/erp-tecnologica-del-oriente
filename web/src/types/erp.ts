export type Semaphore = 'verde' | 'amarillo' | 'rojo' | 'sin_dato'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role_code: string
  process_code: string
  program_scopes: string[]
  must_change_password: boolean
}

export interface AuthTokensResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
  must_change_password: boolean
}

export interface ProcessSummary {
  process_code: string
  total_kpis: number
  verde: number
  amarillo: number
  rojo: number
  sin_dato: number
  avg_progress_pct: number | null
  evidences_count: number
}

export interface ProgramSummary {
  id: string
  code: string
  name: string
  level: string
  modality: string
  snies_code: string | null
  credits: number | null
  duration_label: string | null
  status: string
  accreditation_state: string | null
  school_code: string
  school_name: string
  kpi_snapshots_count: number
  evidences_count: number
}

export interface DashboardSummary {
  updated_at: string
  period_id: string | null
  totals_by_semaphore: Record<Semaphore, number>
  processes: ProcessSummary[]
  programs: ProgramSummary[]
  target_2027: number
  target_2030: number
}

export interface KpiSnapshot {
  id: string
  kpi_id: string
  kpi_code: string
  kpi_name: string
  unit: string
  program_id: string | null
  scope_key: string
  period_id: string
  process_code: string
  current_value: number | null
  target_value: number | null
  progress_pct: number | null
  semaphore: Semaphore
  evidences_count: number
  last_measurement_at: string | null
  updated_at: string
}

export interface KpiDefinition {
  id: string
  code: string
  name: string
  dimension: string
  process_code: string
  owner_role_code: string
  normative_framework: string
  cesu_or_1330_ref: string | null
  formula_desc: string
  unit: string
  direction: string
  target_value: number | null
  target_label: string | null
  frequency: string
  baseline_note: string | null
  reconciliation_status: string | null
}

export interface EvidenceSubmission {
  id: string
  kpi_id: string
  kpi_code: string
  program_id: string | null
  program_name: string | null
  period_id: string
  process_code: string
  title: string
  description: string | null
  normative_ref: string
  status: 'enviado' | 'en_revision' | 'aprobado' | 'devuelto'
  original_name: string | null
  sha256_hex: string | null
  submitted_at: string
  reviewed_at: string | null
}

export interface SiacGapItem {
  code: string
  name: string
  cesu_or_1330_ref: string | null
  normative_framework: string
  target_label: string | null
  baseline_note: string | null
  current_value: number | null
  progress_pct: number | null
  semaphore: Semaphore | null
  evidences_count: number | null
}

export interface SiacGapsResponse {
  program_id: string | null
  acuerdo_01_2025_reference: {
    sst_presencial_weighted_pct: number
    sst_presencial_strict_pct: number
    lei_presencial_weighted_pct: number
    lei_presencial_strict_pct: number
    source: string
  }
  items: SiacGapItem[]
}

export interface ImprovementPlan {
  id: string
  code: string
  program_id: string | null
  program_name: string | null
  process_code: string
  factor_or_condicion: string
  opportunity_desc: string
  action_goal: string
  budget_cop: number
  budget_source: string | null
  due_date: string
  progress_pct: number
  status: string
  updated_at: string
}

export interface SstStandardItem {
  id: string
  regime: number
  phva_cycle: string
  item_code: string
  description: string
  weight_pct: number
  status: string
  updated_at: string
}

export interface PdiActivity {
  id: string
  goal_id: string
  code: string
  title: string
  responsible_user_id: string | null
  start_date: string | null
  due_date: string | null
  progress_pct: number
  status: string
  updated_at: string
}

export interface PdiGoal {
  id: string
  objective_id: string
  school_id: string | null
  school_code: string | null
  program_id: string | null
  program_code: string | null
  code: string
  goal_description: string
  target_numeric: number
  unit: string
  target_year: number
  activities: PdiActivity[]
}

export interface PdiObjective {
  id: string
  pillar_id: string
  code: string
  name: string
  substantive_function: string
  goals: PdiGoal[]
}

export interface PdiPillar {
  id: string
  code: string
  name: string
  horizon: string
  description: string | null
  objectives: PdiObjective[]
}

export interface EnrollmentSummaryItem {
  program_code: string
  program_name: string
  modality: 'presencial' | 'virtual'
  total_students: number
  nuevos: number
  rematriculados: number
  desertores: number
}

export interface TimetableAssignment {
  section_id: string
  course_code?: string
  day: string
  slot: string
  room_id: string
  instructor_id: string
  students?: number
}

export interface TimetableSolveResponse {
  run_id: string
  status: string
  objective_value: number
  hard_conflicts: number
  solve_duration_ms: number
  assignments: TimetableAssignment[]
  errors?: string[]
  warnings?: string[]
}

export interface AuditLogEntry {
  id: number
  actor_user_id: string | null
  actor_role: string
  action: string
  entity_table: string
  entity_id: string | null
  payload_sha256: string
  prev_hash: string
  entry_hash: string
  created_at: string
}
