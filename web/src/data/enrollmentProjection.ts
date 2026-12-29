export interface ProgramProjectionRow {
  programCode: string
  sigla: string
  name: string
  modality: 'virtual' | 'presencial'
  jornada: 'Diurna' | 'Nocturna'
  knowledgeArea: string
  metaNuevos: number
  semesters: Record<number, number>
}

// Fuente exacta: Proyección de estudiantes 2027-1 (1).xlsx
// Regla institucional:
// - Virtual: encuentros sincrónicos 100 % en Jornada Nocturna (18:30–21:45, Lunes a Viernes).
// - Presencial Diurno: 100 % Jornada Diurna (07:00–10:30, Lunes a Viernes).
// - Presencial Noche: 100 % Jornada Nocturna (18:30–21:45, Lunes a Viernes).
// - Celdas vacías = semestre NO ofertado (omitido).
export const ENROLLMENT_PROJECTION: ProgramProjectionRow[] = [
  // 1. VIRTUAL — Encuentros sincrónicos Nocturna (18:30–21:45) · Meta nuevos: 685 · Total Sem 1–9: 1.634
  {
    programCode: 'ADMIN-VIRT',
    sigla: 'AEMRU',
    name: 'Administración de Empresas - Virtual',
    modality: 'virtual',
    jornada: 'Nocturna',
    knowledgeArea: 'Administración',
    metaNuevos: 70,
    semesters: { 1: 5, 2: 27, 3: 15, 4: 15, 5: 16, 6: 23, 7: 17, 8: 39, 9: 47 },
  },
  {
    programCode: 'DERECHO-VIRT',
    sigla: 'DER',
    name: 'Derecho - Virtual',
    modality: 'virtual',
    jornada: 'Nocturna',
    knowledgeArea: 'Derecho',
    metaNuevos: 350,
    semesters: { 1: 154, 2: 408, 3: 6, 4: 41, 5: 14 },
  },
  {
    programCode: 'ING-SOFT-VIRT',
    sigla: 'ISV',
    name: 'Ingeniería de Software - Virtual',
    modality: 'virtual',
    jornada: 'Nocturna',
    knowledgeArea: 'Ingeniería de Software',
    metaNuevos: 70,
    semesters: { 1: 22, 2: 23, 3: 18, 4: 10, 5: 10, 6: 4, 7: 33, 8: 115 },
  },
  {
    programCode: 'ING-IND-VIRT',
    sigla: 'INDU',
    name: 'Ingeniería Industrial - Virtual',
    modality: 'virtual',
    jornada: 'Nocturna',
    knowledgeArea: 'Ingeniería Industrial',
    metaNuevos: 50,
    semesters: { 1: 19, 2: 8, 3: 1, 5: 1, 7: 8, 8: 11 },
  },
  {
    programCode: 'LEI-VIRT',
    sigla: 'LEIRU',
    name: 'Licenciatura en Educación Infantil - Virtual',
    modality: 'virtual',
    jornada: 'Nocturna',
    knowledgeArea: 'Educación',
    metaNuevos: 70,
    semesters: { 1: 9, 2: 23, 3: 32, 4: 56, 5: 57, 6: 68, 7: 62, 8: 73, 9: 10 },
  },
  {
    programCode: 'SST-VIRT',
    sigla: 'PSSTRU',
    name: 'Profesional en Seguridad y Salud en el Trabajo - Virtual',
    modality: 'virtual',
    jornada: 'Nocturna',
    knowledgeArea: 'SST',
    metaNuevos: 75,
    semesters: { 1: 19, 2: 14, 3: 4, 4: 17, 5: 2, 6: 10, 7: 19, 8: 49 },
  },

  // 2. PRESENCIAL DIURNO (07:00–10:30, Lunes a Viernes) · Meta nuevos: 40 · Total Sem 1–9: 120
  {
    programCode: 'LEI-PRES',
    sigla: 'LEI+LPI-D',
    name: 'Licenciatura en Educación Infantil / Pedagogía Infantil - Presencial Diurno',
    modality: 'presencial',
    jornada: 'Diurna',
    knowledgeArea: 'Educación',
    metaNuevos: 20,
    semesters: { 2: 9, 3: 21, 4: 10, 5: 23, 6: 9, 7: 7, 9: 6 },
  },
  {
    programCode: 'SST-PRES',
    sigla: 'PSST+SST-D',
    name: 'Profesional en Seguridad y Salud en el Trabajo - Presencial Diurno',
    modality: 'presencial',
    jornada: 'Diurna',
    knowledgeArea: 'SST',
    metaNuevos: 20,
    semesters: { 3: 6, 5: 10, 7: 4, 8: 15 },
  },

  // 3. PRESENCIAL NOCHE (18:30–21:45, Lunes a Viernes) · Meta nuevos: 60 · Total Sem 1–9: 291
  {
    programCode: 'ADMIN-PRES',
    sigla: 'AEM-N',
    name: 'Administración de Empresas - Presencial Nocturno',
    modality: 'presencial',
    jornada: 'Nocturna',
    knowledgeArea: 'Administración',
    metaNuevos: 20,
    semesters: { 1: 1, 2: 7, 4: 4, 5: 15, 6: 7, 7: 5, 8: 4, 9: 15 },
  },
  {
    programCode: 'LEI-PRES',
    sigla: 'LEI+LPI-N',
    name: 'Licenciatura en Educación Infantil / Pedagogía Infantil - Presencial Nocturno',
    modality: 'presencial',
    jornada: 'Nocturna',
    knowledgeArea: 'Educación',
    metaNuevos: 20,
    semesters: { 1: 9, 2: 6, 3: 3, 4: 8, 5: 24, 6: 15, 7: 16, 8: 11, 9: 20 },
  },
  {
    programCode: 'SST-PRES',
    sigla: 'PSST+SST-N',
    name: 'Profesional en Seguridad y Salud en el Trabajo - Presencial Nocturno',
    modality: 'presencial',
    jornada: 'Nocturna',
    knowledgeArea: 'SST',
    metaNuevos: 20,
    semesters: { 1: 9, 2: 5, 3: 5, 4: 16, 5: 19, 6: 6, 7: 14, 8: 22, 9: 22 },
  },
  {
    programCode: 'TEC-HIG-SST',
    sigla: 'HST-N',
    name: 'Técnica Profesional en Higiene y Seguridad en el Trabajo - Presencial Nocturno',
    modality: 'presencial',
    jornada: 'Nocturna',
    knowledgeArea: 'SST',
    metaNuevos: 0,
    semesters: { 4: 3 },
  },
]

export function getProjectionForProgram(programCode: string): ProgramProjectionRow | undefined {
  return ENROLLMENT_PROJECTION.find((p) => p.programCode === programCode)
}
