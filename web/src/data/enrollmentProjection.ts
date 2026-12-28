export interface ProgramProjectionRow {
  programCode: string
  sigla: string
  name: string
  modality: 'virtual' | 'presencial'
  knowledgeArea: string
  metaNuevos: number
  semesters: Record<number, number>
}

export const ENROLLMENT_PROJECTION: ProgramProjectionRow[] = [
  // VIRTUAL (Meta nuevos: 685 · Total Sem 1-9 actual: 1.634)
  {
    programCode: 'ADMIN-VIRT',
    sigla: 'AEMRU',
    name: 'Administración de Empresas - Virtual',
    modality: 'virtual',
    knowledgeArea: 'Administración',
    metaNuevos: 70,
    semesters: { 1: 5, 2: 27, 3: 15, 4: 15, 5: 16, 6: 23, 7: 17, 8: 39, 9: 47 },
  },
  {
    programCode: 'DERECHO-VIRT',
    sigla: 'DER',
    name: 'Derecho - Virtual',
    modality: 'virtual',
    knowledgeArea: 'Derecho',
    metaNuevos: 350,
    semesters: { 1: 154, 2: 408, 3: 6, 4: 41, 5: 14 },
  },
  {
    programCode: 'ING-SOFT-VIRT',
    sigla: 'ISV',
    name: 'Ingeniería de Software - Virtual',
    modality: 'virtual',
    knowledgeArea: 'Ingeniería de Software',
    metaNuevos: 70,
    semesters: { 1: 22, 2: 23, 3: 18, 4: 10, 5: 10, 6: 4, 7: 33, 8: 115 },
  },
  {
    programCode: 'ING-IND-VIRT',
    sigla: 'INDU',
    name: 'Ingeniería Industrial - Virtual',
    modality: 'virtual',
    knowledgeArea: 'Ingeniería Industrial',
    metaNuevos: 50,
    semesters: { 1: 19, 2: 8, 3: 1, 5: 1, 7: 8, 8: 11 },
  },
  {
    programCode: 'LEI-VIRT',
    sigla: 'LEIRU',
    name: 'Licenciatura en Educación Infantil - Virtual',
    modality: 'virtual',
    knowledgeArea: 'Educación',
    metaNuevos: 70,
    semesters: { 1: 9, 2: 23, 3: 32, 4: 56, 5: 57, 6: 68, 7: 62, 8: 73, 9: 10 },
  },
  {
    programCode: 'SST-VIRT',
    sigla: 'PSSTRU',
    name: 'Profesional en Seguridad y Salud en el Trabajo - Virtual',
    modality: 'virtual',
    knowledgeArea: 'SST',
    metaNuevos: 75,
    semesters: { 1: 19, 2: 14, 3: 4, 4: 17, 5: 2, 6: 10, 7: 19, 8: 49 },
  },
  // PRESENCIAL (Meta nuevos: 60 · Total Sem 1-9 actual: 408)
  {
    programCode: 'ADMIN-PRES',
    sigla: 'AEM',
    name: 'Administración de Empresas - Presencial',
    modality: 'presencial',
    knowledgeArea: 'Administración',
    metaNuevos: 20,
    semesters: { 1: 1, 2: 7, 4: 4, 5: 15, 6: 7, 7: 5, 8: 4, 9: 15 },
  },
  {
    programCode: 'LEI-PRES',
    sigla: 'LEI+LPI',
    name: 'Licenciatura en Educación Infantil / Pedagogía Infantil - Presencial',
    modality: 'presencial',
    knowledgeArea: 'Educación',
    metaNuevos: 20,
    semesters: { 1: 9, 2: 15, 3: 23, 4: 18, 5: 47, 6: 24, 7: 23, 8: 10, 9: 27 },
  },
  {
    programCode: 'SST-PRES',
    sigla: 'PSST+SST',
    name: 'Profesional en Seguridad y Salud en el Trabajo - Presencial',
    modality: 'presencial',
    knowledgeArea: 'SST',
    metaNuevos: 20,
    semesters: { 1: 9, 2: 7, 3: 12, 4: 16, 5: 26, 6: 6, 7: 18, 8: 34, 9: 23 },
  },
  {
    programCode: 'TEC-HIG-SST',
    sigla: 'HST',
    name: 'Técnica Profesional en Higiene y Seguridad en el Trabajo - Presencial',
    modality: 'presencial',
    knowledgeArea: 'SST',
    metaNuevos: 0,
    semesters: { 4: 3 },
  },
]

export function getProjectionForProgram(programCode: string): ProgramProjectionRow | undefined {
  return ENROLLMENT_PROJECTION.find((p) => p.programCode === programCode)
}
