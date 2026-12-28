// Mallas curriculares VIGENTES APROBADAS de la Corporación Escuela Tecnológica del Oriente.
// Administración de Empresas (SNIES 108445 / 115833): 9 semestres, 62 asignaturas, 158 créditos exactos (Tabla 12 y Tabla 20 del Documento Maestro vigente).

export interface CurriculumCourse {
  semester: number
  momento?: 1 | 2
  course_code: string
  course_name: string
  knowledge_area: string
  credits: number
}

export const PROGRAM_CURRICULA: Record<string, CurriculumCourse[]> = {
  "ADMIN-VIRT": [
    {
      "semester": 1,
      "momento": 1,
      "course_code": "ADMV-101",
      "course_name": "Matemáticas Básicas",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 1,
      "momento": 1,
      "course_code": "ADMV-102",
      "course_name": "Constitución y Democracia",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 1,
      "momento": 1,
      "course_code": "ADMV-103",
      "course_name": "Fundamentos de Administración",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 1,
      "momento": 1,
      "course_code": "ADMV-104",
      "course_name": "Fundamentos de Economía",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 1,
      "momento": 2,
      "course_code": "ADMV-105",
      "course_name": "Inglés I",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 1,
      "momento": 2,
      "course_code": "ADMV-106",
      "course_name": "Expresión Oral y Escrita",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 1,
      "momento": 2,
      "course_code": "ADMV-107",
      "course_name": "Fundamentos Contables",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 2,
      "momento": 1,
      "course_code": "ADMV-201",
      "course_name": "Cálculo",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 2,
      "momento": 1,
      "course_code": "ADMV-202",
      "course_name": "Legislación Laboral",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 2,
      "momento": 1,
      "course_code": "ADMV-203",
      "course_name": "Teoría Organizacional",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 2,
      "momento": 1,
      "course_code": "ADMV-204",
      "course_name": "Costos",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 2,
      "momento": 2,
      "course_code": "ADMV-205",
      "course_name": "Metodología de la Investigación",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 2,
      "momento": 2,
      "course_code": "ADMV-206",
      "course_name": "Microeconomía",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 2,
      "momento": 2,
      "course_code": "ADMV-207",
      "course_name": "Inglés II",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 3,
      "momento": 1,
      "course_code": "ADMV-301",
      "course_name": "Estadística Descriptiva",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 3,
      "momento": 1,
      "course_code": "ADMV-302",
      "course_name": "Derecho Administrativo",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 3,
      "momento": 1,
      "course_code": "ADMV-303",
      "course_name": "Administración por Procesos",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 3,
      "momento": 1,
      "course_code": "ADMV-304",
      "course_name": "Electiva de Profundización I",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 3,
      "momento": 2,
      "course_code": "ADMV-305",
      "course_name": "Cultura Emprendedora",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 3,
      "momento": 2,
      "course_code": "ADMV-306",
      "course_name": "Macroeconomía",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 3,
      "momento": 2,
      "course_code": "ADMV-307",
      "course_name": "Inglés III",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 4,
      "momento": 1,
      "course_code": "ADMV-401",
      "course_name": "Estadística Inferencial",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 4,
      "momento": 1,
      "course_code": "ADMV-402",
      "course_name": "Legislación Tributaria",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 4,
      "momento": 1,
      "course_code": "ADMV-403",
      "course_name": "Electiva Humanística I",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 4,
      "momento": 1,
      "course_code": "ADMV-404",
      "course_name": "Liderazgo",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 4,
      "momento": 2,
      "course_code": "ADMV-405",
      "course_name": "Creatividad e Innovación",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 4,
      "momento": 2,
      "course_code": "ADMV-406",
      "course_name": "Entorno Económico Colombiano e Internacional",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 4,
      "momento": 2,
      "course_code": "ADMV-407",
      "course_name": "Inglés IV",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 5,
      "momento": 1,
      "course_code": "ADMV-501",
      "course_name": "Matemática Financiera",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 5,
      "momento": 1,
      "course_code": "ADMV-502",
      "course_name": "Investigación de Operaciones",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 5,
      "momento": 1,
      "course_code": "ADMV-503",
      "course_name": "Fundamentos de Mercadeo",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 5,
      "momento": 2,
      "course_code": "ADMV-504",
      "course_name": "Administración de Salarios",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 5,
      "momento": 2,
      "course_code": "ADMV-505",
      "course_name": "Electiva de Profundización II",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 5,
      "momento": 2,
      "course_code": "ADMV-506",
      "course_name": "Inglés V",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 5,
      "momento": 2,
      "course_code": "ADMV-507",
      "course_name": "Modelos de Desarrollo Económico",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 1,
      "course_code": "ADMV-601",
      "course_name": "Legislación Comercial",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 1,
      "course_code": "ADMV-602",
      "course_name": "Gerencia de Mercadeo",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 1,
      "course_code": "ADMV-603",
      "course_name": "Tecnología e Innovación",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 1,
      "course_code": "ADMV-604",
      "course_name": "Métodos Cuantitativos y Cualitativos",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 6,
      "momento": 2,
      "course_code": "ADMV-605",
      "course_name": "E-Commerce",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 2,
      "course_code": "ADMV-606",
      "course_name": "Electiva Humanística II",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 6,
      "momento": 2,
      "course_code": "ADMV-607",
      "course_name": "Inglés VI",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 7,
      "momento": 1,
      "course_code": "ADMV-701",
      "course_name": "Fundamentos de Administración Pública",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 7,
      "momento": 1,
      "course_code": "ADMV-702",
      "course_name": "Presupuesto",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 7,
      "momento": 1,
      "course_code": "ADMV-703",
      "course_name": "Proyecto Empresarial",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 7,
      "momento": 1,
      "course_code": "ADMV-704",
      "course_name": "Sistemas de Información Gerencial",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 7,
      "momento": 2,
      "course_code": "ADMV-705",
      "course_name": "Gestión de la Calidad",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 7,
      "momento": 2,
      "course_code": "ADMV-706",
      "course_name": "Gerencia de Talento Humano",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 7,
      "momento": 2,
      "course_code": "ADMV-707",
      "course_name": "Electiva de Profundización III",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 8,
      "momento": 1,
      "course_code": "ADMV-801",
      "course_name": "Habilidades Gerenciales",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 8,
      "momento": 1,
      "course_code": "ADMV-802",
      "course_name": "Investigación de Mercados",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 8,
      "momento": 1,
      "course_code": "ADMV-803",
      "course_name": "Gerencia Financiera",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 8,
      "momento": 2,
      "course_code": "ADMV-804",
      "course_name": "Gerencia de Producción",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 8,
      "momento": 2,
      "course_code": "ADMV-805",
      "course_name": "Deontología",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 8,
      "momento": 2,
      "course_code": "ADMV-806",
      "course_name": "Proyecto de Grado I",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 9,
      "momento": 1,
      "course_code": "ADMV-901",
      "course_name": "Planeación y Prospectiva",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 9,
      "momento": 1,
      "course_code": "ADMV-902",
      "course_name": "Evaluación de Proyectos de Inversión",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 9,
      "momento": 1,
      "course_code": "ADMV-903",
      "course_name": "Gobierno Corporativo",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 9,
      "momento": 1,
      "course_code": "ADMV-904",
      "course_name": "Proyecto de Grado II",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 9,
      "momento": 2,
      "course_code": "ADMV-905",
      "course_name": "Gerencia del Servicio",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 9,
      "momento": 2,
      "course_code": "ADMV-906",
      "course_name": "Responsabilidad Social Empresarial",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 9,
      "momento": 2,
      "course_code": "ADMV-907",
      "course_name": "Distribución Física y Logística",
      "knowledge_area": "Administración",
      "credits": 3
    }
  ],
  "ADMIN-PRES": [
    {
      "semester": 1,
      "momento": 1,
      "course_code": "ADMP-101",
      "course_name": "Matemáticas Básicas",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 1,
      "momento": 1,
      "course_code": "ADMP-102",
      "course_name": "Constitución y Democracia",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 1,
      "momento": 1,
      "course_code": "ADMP-103",
      "course_name": "Fundamentos de Administración",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 1,
      "momento": 1,
      "course_code": "ADMP-104",
      "course_name": "Fundamentos de Economía",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 1,
      "momento": 2,
      "course_code": "ADMP-105",
      "course_name": "Inglés I",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 1,
      "momento": 2,
      "course_code": "ADMP-106",
      "course_name": "Expresión Oral y Escrita",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 1,
      "momento": 2,
      "course_code": "ADMP-107",
      "course_name": "Fundamentos Contables",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 2,
      "momento": 1,
      "course_code": "ADMP-201",
      "course_name": "Cálculo",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 2,
      "momento": 1,
      "course_code": "ADMP-202",
      "course_name": "Legislación Laboral",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 2,
      "momento": 1,
      "course_code": "ADMP-203",
      "course_name": "Teoría Organizacional",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 2,
      "momento": 1,
      "course_code": "ADMP-204",
      "course_name": "Costos",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 2,
      "momento": 2,
      "course_code": "ADMP-205",
      "course_name": "Metodología de la Investigación",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 2,
      "momento": 2,
      "course_code": "ADMP-206",
      "course_name": "Microeconomía",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 2,
      "momento": 2,
      "course_code": "ADMP-207",
      "course_name": "Inglés II",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 3,
      "momento": 1,
      "course_code": "ADMP-301",
      "course_name": "Estadística Descriptiva",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 3,
      "momento": 1,
      "course_code": "ADMP-302",
      "course_name": "Derecho Administrativo",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 3,
      "momento": 1,
      "course_code": "ADMP-303",
      "course_name": "Administración por Procesos",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 3,
      "momento": 1,
      "course_code": "ADMP-304",
      "course_name": "Electiva de Profundización I",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 3,
      "momento": 2,
      "course_code": "ADMP-305",
      "course_name": "Cultura Emprendedora",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 3,
      "momento": 2,
      "course_code": "ADMP-306",
      "course_name": "Macroeconomía",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 3,
      "momento": 2,
      "course_code": "ADMP-307",
      "course_name": "Inglés III",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 4,
      "momento": 1,
      "course_code": "ADMP-401",
      "course_name": "Estadística Inferencial",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 4,
      "momento": 1,
      "course_code": "ADMP-402",
      "course_name": "Legislación Tributaria",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 4,
      "momento": 1,
      "course_code": "ADMP-403",
      "course_name": "Electiva Humanística I",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 4,
      "momento": 1,
      "course_code": "ADMP-404",
      "course_name": "Liderazgo",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 4,
      "momento": 2,
      "course_code": "ADMP-405",
      "course_name": "Creatividad e Innovación",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 4,
      "momento": 2,
      "course_code": "ADMP-406",
      "course_name": "Entorno Económico Colombiano e Internacional",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 4,
      "momento": 2,
      "course_code": "ADMP-407",
      "course_name": "Inglés IV",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 5,
      "momento": 1,
      "course_code": "ADMP-501",
      "course_name": "Matemática Financiera",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 5,
      "momento": 1,
      "course_code": "ADMP-502",
      "course_name": "Investigación de Operaciones",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 5,
      "momento": 1,
      "course_code": "ADMP-503",
      "course_name": "Fundamentos de Mercadeo",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 5,
      "momento": 2,
      "course_code": "ADMP-504",
      "course_name": "Administración de Salarios",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 5,
      "momento": 2,
      "course_code": "ADMP-505",
      "course_name": "Electiva de Profundización II",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 5,
      "momento": 2,
      "course_code": "ADMP-506",
      "course_name": "Inglés V",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 5,
      "momento": 2,
      "course_code": "ADMP-507",
      "course_name": "Modelos de Desarrollo Económico",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 1,
      "course_code": "ADMP-601",
      "course_name": "Legislación Comercial",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 1,
      "course_code": "ADMP-602",
      "course_name": "Gerencia de Mercadeo",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 1,
      "course_code": "ADMP-603",
      "course_name": "Tecnología e Innovación",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 1,
      "course_code": "ADMP-604",
      "course_name": "Métodos Cuantitativos y Cualitativos",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 6,
      "momento": 2,
      "course_code": "ADMP-605",
      "course_name": "E-Commerce",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 6,
      "momento": 2,
      "course_code": "ADMP-606",
      "course_name": "Electiva Humanística II",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 6,
      "momento": 2,
      "course_code": "ADMP-607",
      "course_name": "Inglés VI",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 7,
      "momento": 1,
      "course_code": "ADMP-701",
      "course_name": "Fundamentos de Administración Pública",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 7,
      "momento": 1,
      "course_code": "ADMP-702",
      "course_name": "Presupuesto",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 7,
      "momento": 1,
      "course_code": "ADMP-703",
      "course_name": "Proyecto Empresarial",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 7,
      "momento": 1,
      "course_code": "ADMP-704",
      "course_name": "Sistemas de Información Gerencial",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 7,
      "momento": 2,
      "course_code": "ADMP-705",
      "course_name": "Gestión de la Calidad",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 7,
      "momento": 2,
      "course_code": "ADMP-706",
      "course_name": "Gerencia de Talento Humano",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 7,
      "momento": 2,
      "course_code": "ADMP-707",
      "course_name": "Electiva de Profundización III",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 8,
      "momento": 1,
      "course_code": "ADMP-801",
      "course_name": "Habilidades Gerenciales",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 8,
      "momento": 1,
      "course_code": "ADMP-802",
      "course_name": "Investigación de Mercados",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 8,
      "momento": 1,
      "course_code": "ADMP-803",
      "course_name": "Gerencia Financiera",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 8,
      "momento": 2,
      "course_code": "ADMP-804",
      "course_name": "Gerencia de Producción",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 8,
      "momento": 2,
      "course_code": "ADMP-805",
      "course_name": "Deontología",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 8,
      "momento": 2,
      "course_code": "ADMP-806",
      "course_name": "Proyecto de Grado I",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 9,
      "momento": 1,
      "course_code": "ADMP-901",
      "course_name": "Planeación y Prospectiva",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 9,
      "momento": 1,
      "course_code": "ADMP-902",
      "course_name": "Evaluación de Proyectos de Inversión",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 9,
      "momento": 1,
      "course_code": "ADMP-903",
      "course_name": "Gobierno Corporativo",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 9,
      "momento": 1,
      "course_code": "ADMP-904",
      "course_name": "Proyecto de Grado II",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 9,
      "momento": 2,
      "course_code": "ADMP-905",
      "course_name": "Gerencia del Servicio",
      "knowledge_area": "Administración",
      "credits": 3
    },
    {
      "semester": 9,
      "momento": 2,
      "course_code": "ADMP-906",
      "course_name": "Responsabilidad Social Empresarial",
      "knowledge_area": "Administración",
      "credits": 2
    },
    {
      "semester": 9,
      "momento": 2,
      "course_code": "ADMP-907",
      "course_name": "Distribución Física y Logística",
      "knowledge_area": "Administración",
      "credits": 3
    }
  ],
  "DERECHO-VIRT": [
    {
      "semester": 1,
      "course_code": "DER-101",
      "course_name": "Pensamiento Algorítmico",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "DER-102",
      "course_name": "Cátedra de la Paz y Resolución Pacífica de Conflictos",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "DER-103",
      "course_name": "Introducción al Derecho",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "DER-104",
      "course_name": "Competencias Digitales",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "DER-105",
      "course_name": "Derecho Civil, General Personas",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "DER-106",
      "course_name": "Fundamentación Jurídica",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "DER-201",
      "course_name": "Lógica Matemática",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "DER-202",
      "course_name": "Big Data y Analítica de Datos",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "DER-203",
      "course_name": "Teoría del Estado",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "DER-204",
      "course_name": "Fundamentos de Investigación en Ciencias",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "DER-205",
      "course_name": "Sociales",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "DER-206",
      "course_name": "Civil Bienes",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "DER-207",
      "course_name": "Filosofía del Derecho",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "DER-301",
      "course_name": "Desarrollo Sostenible y Sustentable",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "DER-302",
      "course_name": "Bioética / Globalización y Economia",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "DER-303",
      "course_name": "Ética Jurídica",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "DER-304",
      "course_name": "Penal General",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "DER-305",
      "course_name": "Derecho Civil Obligaciones y Contratos",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "DER-306",
      "course_name": "Derecho Constitucional I",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "DER-401",
      "course_name": "Competencias Investigativas",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "DER-402",
      "course_name": "Políticas Públicas",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "DER-403",
      "course_name": "Derecho Constitucional II",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "DER-404",
      "course_name": "Contratos Civiles y Mercantiles",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "DER-405",
      "course_name": "Penal Especial",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "DER-406",
      "course_name": "Derecho Procesal General",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "DER-501",
      "course_name": "Derecho de Familia y Sucesiones",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "DER-502",
      "course_name": "Derecho Proceso Penal",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "DER-503",
      "course_name": "Derecho Laboral",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "DER-504",
      "course_name": "Derecho Administrativo",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "DER-505",
      "course_name": "Derecho Probatorio",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "DER-506",
      "course_name": "Inglés I",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 6,
      "course_code": "DER-601",
      "course_name": "Derecho Comercial",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "DER-602",
      "course_name": "Seguridad Social y Procedimental",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "DER-603",
      "course_name": "Consultorio Jurídico I",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "DER-604",
      "course_name": "Derecho Procesal Administrativo",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "DER-605",
      "course_name": "Electiva I",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 6,
      "course_code": "DER-606",
      "course_name": "Inglés II",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 7,
      "course_code": "DER-701",
      "course_name": "Consultorio Jurídico II",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "DER-702",
      "course_name": "Responsabilidad Civil y del Estado",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "DER-703",
      "course_name": "Derecho Internacional Público y Privado",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "DER-704",
      "course_name": "LegalTech",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "DER-705",
      "course_name": "Electiva II",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 7,
      "course_code": "DER-706",
      "course_name": "Inglés III",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 8,
      "course_code": "DER-801",
      "course_name": "Pensamiento Estratégico y Prospectivo",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "DER-802",
      "course_name": "Consultorio Jurídico III",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "DER-803",
      "course_name": "Derecho Ambiental y Agrario",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "DER-804",
      "course_name": "Derechos Humanos y Derecho Internacional",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "DER-805",
      "course_name": "Humanitario",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "DER-806",
      "course_name": "Psicología Jurídica",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "DER-807",
      "course_name": "Electiva III",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 8,
      "course_code": "DER-808",
      "course_name": "Psicología Jurídica",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "DER-901",
      "course_name": "Consultorio Jurídico IV",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "DER-902",
      "course_name": "Derecho de las Nuevas Tecnologías",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "DER-903",
      "course_name": "Títulos Valores",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "DER-904",
      "course_name": "Medicina Legal",
      "knowledge_area": "Derecho",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "DER-905",
      "course_name": "Electiva IV",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 9,
      "course_code": "DER-906",
      "course_name": "Cada estudiante elige una ruta y la cursa en sus 3 electivas de profundización (semestres VI, VII, VIII y IX), conectando los 3 pilares del programa con una decisión académica concreta.",
      "knowledge_area": "Derecho",
      "credits": 2
    },
    {
      "semester": 9,
      "course_code": "DER-907",
      "course_name": "Rutas de profundización",
      "knowledge_area": "Derecho",
      "credits": 3
    }
  ],
  "ESP-PROY-VIRT": [
    {
      "semester": 1,
      "course_code": "EGPV-101",
      "course_name": "Pensamiento Estratégico y Prospectivo",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "EGPV-102",
      "course_name": "Big Data y Analítica de Datos",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "EGPV-103",
      "course_name": "Diseño, Planeación y Formulación de Proyectos",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "EGPV-104",
      "course_name": "Investigación e Innovación I",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "EGPV-105",
      "course_name": "Bioética / Globalización y Economía",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPV-201",
      "course_name": "Investigación e Innovación II",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPV-202",
      "course_name": "Metodologías Ágiles para la Gestión de Proyectos",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPV-203",
      "course_name": "Ejecución y Control de Proyectos",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPV-204",
      "course_name": "Opciones de profundización",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPV-205",
      "course_name": "Formación complementaria:",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPV-206",
      "course_name": "Asignaturas enfocadas en Bioética y Globalización y Economía para garantizar una visión gerencial integral",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPV-207",
      "course_name": "OPCIONES",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    }
  ],
  "ESP-PROY-PRES": [
    {
      "semester": 1,
      "course_code": "EGPP-101",
      "course_name": "Entorno Económico",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 1
    },
    {
      "semester": 1,
      "course_code": "EGPP-102",
      "course_name": "Análisis y Planeación Financiera",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 1
    },
    {
      "semester": 1,
      "course_code": "EGPP-103",
      "course_name": "Legislación Empresarial y Riesgos laborales",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "EGPP-104",
      "course_name": "Gerencia estratégica y Habilidades Gerenciales",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "EGPP-105",
      "course_name": "Formulación de Proyectos con Marco Lógico",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "EGPP-106",
      "course_name": "Planificación de Proyectos",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "EGPP-107",
      "course_name": "Metodología de la Investigación",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPP-201",
      "course_name": "Ejecución de Proyectos",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPP-202",
      "course_name": "Control y Cierre de Proyectos",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPP-203",
      "course_name": "Gestión del Riesgo",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPP-204",
      "course_name": "Estadística Inferencial con Aplicaciones",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPP-205",
      "course_name": "Informáticas",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPP-206",
      "course_name": "Análisis Multivariado",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPP-207",
      "course_name": "Investigación Aplicada",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGPP-208",
      "course_name": "Opciones de profundización",
      "knowledge_area": "Gerencia de Proyectos",
      "credits": 2
    }
  ],
  "ESP-RIESGO-SST-PRES": [
    {
      "semester": 1,
      "course_code": "EGIR-101",
      "course_name": "Entorno Económico",
      "knowledge_area": "SST",
      "credits": 1
    },
    {
      "semester": 1,
      "course_code": "EGIR-102",
      "course_name": "Análisis y Planeación Financiera",
      "knowledge_area": "SST",
      "credits": 1
    },
    {
      "semester": 1,
      "course_code": "EGIR-103",
      "course_name": "Legislación Empresarial y de Riesgos Laborales",
      "knowledge_area": "SST",
      "credits": 1
    },
    {
      "semester": 1,
      "course_code": "EGIR-104",
      "course_name": "Gerencia Estratégica y Habilidades Gerenciales",
      "knowledge_area": "SST",
      "credits": 1
    },
    {
      "semester": 1,
      "course_code": "EGIR-105",
      "course_name": "Gestión del Riesgo I",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGIR-201",
      "course_name": "Gestión del Riesgo Laboral (Higiene y Seguridad",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGIR-202",
      "course_name": "Industrial)",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGIR-203",
      "course_name": "Gestión de la Seguridad Laboral y Riesgo",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGIR-204",
      "course_name": "Psicosocial",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGIR-205",
      "course_name": "Gestión del Riesgo II",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGIR-206",
      "course_name": "Metodología de la Investigación",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "EGIR-207",
      "course_name": "Electiva de Profundización I",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "EGIR-301",
      "course_name": "Sistema de Gestión de la Seguridad y Salud en el Trabajo.",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "EGIR-302",
      "course_name": "Auditorías de Gestión en SST.",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "EGIR-303",
      "course_name": "Ergonomía.",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "EGIR-304",
      "course_name": "Trabajo de Aplicación",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "EGIR-305",
      "course_name": "Electiva de Profundización II",
      "knowledge_area": "SST",
      "credits": 2
    }
  ],
  "ESP-INNOV-VIRT": [
    {
      "semester": 1,
      "course_code": "EIEV-101",
      "course_name": "Inteligencia Artificial",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "EIEV-102",
      "course_name": "Investigación e Innovación I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "EIEV-103",
      "course_name": "Diseño Curricular Instruccional, Pedagogía y Didáctica",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "EIEV-104",
      "course_name": "Big Data y Analítica de Datos",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "EIEV-201",
      "course_name": "Diseño de Entornos Virtuales de Aprendizaje",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "EIEV-202",
      "course_name": "Investigación e Innovación II",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "EIEV-203",
      "course_name": "Producción de Recursos Educativos Digitales",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "EIEV-204",
      "course_name": "Electiva I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    }
  ],
  "ESP-BI-DATOS-VIRT": [
    {
      "semester": 1,
      "course_code": "EBI-101",
      "course_name": "Métodos de Análisis Descriptivo e Inferencial",
      "knowledge_area": "Analítica de Datos",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "EBI-102",
      "course_name": "Big Data y Analítica de Datos",
      "knowledge_area": "Analítica de Datos",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "EBI-103",
      "course_name": "Analítica Avanzada para la Toma de Decisiones",
      "knowledge_area": "Analítica de Datos",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "EBI-104",
      "course_name": "Investigación e Innovación I",
      "knowledge_area": "Analítica de Datos",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "EBI-201",
      "course_name": "Inteligencia Artificial",
      "knowledge_area": "Analítica de Datos",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "EBI-202",
      "course_name": "Visualización y Comunicación de Resultados",
      "knowledge_area": "Analítica de Datos",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "EBI-203",
      "course_name": "Gestión de Proyectos de Inteligencia de Negocios",
      "knowledge_area": "Analítica de Datos",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "EBI-204",
      "course_name": "Investigación e Innovación II",
      "knowledge_area": "Analítica de Datos",
      "credits": 3
    }
  ],
  "ESP-SST-VIRT": [
    {
      "semester": 1,
      "course_code": "ESSTV-101",
      "course_name": "Big Data y Analítica de Datos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "ESSTV-102",
      "course_name": "Condiciones de Seguridad y Salud en el Trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "ESSTV-103",
      "course_name": "Investigación e Innovación I",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "ESSTV-104",
      "course_name": "Gestión de la Higiene y Seguridad Industrial",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ESSTV-201",
      "course_name": "Inteligencia Artificial Investigación e Innovación II",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ESSTV-202",
      "course_name": "Gestión de la Salud Laboral y Mental",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ESSTV-203",
      "course_name": "Electiva",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ESSTV-204",
      "course_name": "Documentos de inscripción",
      "knowledge_area": "SST",
      "credits": 3
    }
  ],
  "ING-SOFT-VIRT": [
    {
      "semester": 1,
      "course_code": "ISW-101",
      "course_name": "Cátedra de la Paz",
      "knowledge_area": "Ingeniería de Software",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "ISW-102",
      "course_name": "Introducción a la Ingeniería",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "ISW-103",
      "course_name": "Competencias Digitales",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "ISW-104",
      "course_name": "Matemáticas",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "ISW-105",
      "course_name": "Pensamiento Algorítmico",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "ISW-106",
      "course_name": "Fundamentos de Programación",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "ISW-107",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ISW-201",
      "course_name": "Diversidad e Inclusión",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ISW-202",
      "course_name": "Inteligencia Artificial",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ISW-203",
      "course_name": "Cálculo I",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ISW-204",
      "course_name": "Big Data y Analítica de Datos",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ISW-205",
      "course_name": "Fundamentos de Software Estructura de Datos",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "ISW-206",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "ISW-301",
      "course_name": "Desarrollo Sostenible y Sustentable",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "ISW-302",
      "course_name": "Bioética / Globalización y Economía",
      "knowledge_area": "Ingeniería de Software",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "ISW-303",
      "course_name": "Lógica Matemática",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "ISW-304",
      "course_name": "Análisis y Diseño de Software",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "ISW-305",
      "course_name": "Programación Orientada a Objetos",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "ISW-306",
      "course_name": "Costos y Presupuestos",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "ISW-307",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "ISW-401",
      "course_name": "Competencias Investigativas",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "ISW-402",
      "course_name": "Ingeniería de Requisitos",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "ISW-403",
      "course_name": "Administración de Base de Datos",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "ISW-404",
      "course_name": "Sistemas Operativos",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "ISW-405",
      "course_name": "Diseño de Interfaces de Usuario (UI)",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "ISW-406",
      "course_name": "Redes y Comunicaciones",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "ISW-407",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "ISW-501",
      "course_name": "Ingeniería de Software Ágil",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "ISW-502",
      "course_name": "Desarrollo Web",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "ISW-503",
      "course_name": "Sistemas Distribuidos",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "ISW-504",
      "course_name": "Diseño de Experiencias de Usuario (UX)",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "ISW-505",
      "course_name": "Internet de las Cosas (IoT)",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "ISW-506",
      "course_name": "Inglés I",
      "knowledge_area": "Ingeniería de Software",
      "credits": 2
    },
    {
      "semester": 5,
      "course_code": "ISW-507",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "ISW-601",
      "course_name": "Inteligencia de Negocios",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "ISW-602",
      "course_name": "Desarrollo de Aplicaciones Móviles",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "ISW-603",
      "course_name": "Minería de Datos",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "ISW-604",
      "course_name": "Modelado y Simulación",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "ISW-605",
      "course_name": "Inglés II Electiva I",
      "knowledge_area": "Ingeniería de Software",
      "credits": 2
    },
    {
      "semester": 6,
      "course_code": "ISW-606",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "ISW-701",
      "course_name": "Gestión de Proyectos de Software",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "ISW-702",
      "course_name": "Pruebas y Calidad del Software Seguridad en Software",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "ISW-703",
      "course_name": "Gestión del Software Inglés III",
      "knowledge_area": "Ingeniería de Software",
      "credits": 2
    },
    {
      "semester": 7,
      "course_code": "ISW-704",
      "course_name": "Electiva II Total créditos del semestre",
      "knowledge_area": "Ingeniería de Software",
      "credits": 2
    },
    {
      "semester": 8,
      "course_code": "ISW-801",
      "course_name": "Gestión de Innovación y Emprendimiento Auditoría de Software",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "ISW-802",
      "course_name": "Seminario de Actualización",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "ISW-803",
      "course_name": "Arquitectura de Software",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "ISW-804",
      "course_name": "Electiva III",
      "knowledge_area": "Ingeniería de Software",
      "credits": 2
    },
    {
      "semester": 8,
      "course_code": "ISW-805",
      "course_name": "Pensamiento Estratégico y Prospectivo",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "ISW-806",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "ISW-807",
      "course_name": "Cada estudiante elige una ruta y la cursa en sus 3 electivas profesionales (semestres VI, VII y VIII), conectando los pilares del programa con una decisión académica concreta:",
      "knowledge_area": "Ingeniería de Software",
      "credits": 2
    },
    {
      "semester": 8,
      "course_code": "ISW-808",
      "course_name": "Rutas de profundización",
      "knowledge_area": "Ingeniería de Software",
      "credits": 3
    }
  ],
  "ING-IND-VIRT": [
    {
      "semester": 1,
      "course_code": "IIND-101",
      "course_name": "Cálculo Diferencial",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "IIND-102",
      "course_name": "Álgebra Lineal",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "IIND-103",
      "course_name": "Introducción a la Ing. Industrial y Pensamiento de Diseño",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "IIND-104",
      "course_name": "Fundamentos de Programación",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "IIND-105",
      "course_name": "Cátedra de la Paz y resolución de Conflictos",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "IIND-106",
      "course_name": "Dibujo Industrial",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "IIND-201",
      "course_name": "Cálculo Integral",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "IIND-202",
      "course_name": "Física I (Mecánica)",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "IIND-203",
      "course_name": "Estadística Descriptiva",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "IIND-204",
      "course_name": "Fundamentos Contables y Financieros",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "IIND-205",
      "course_name": "Procesos Industriales y de Manufactura",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "IIND-206",
      "course_name": "Inglés I",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "IIND-301",
      "course_name": "Cálculo Multivariado",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "IIND-302",
      "course_name": "Física II (Electromagnetismo)",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "IIND-303",
      "course_name": "Estadística Inferencial",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "IIND-304",
      "course_name": "Inteligencia Artificial",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "IIND-305",
      "course_name": "Teoría Organizacional",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "IIND-306",
      "course_name": "Inglés II",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "IIND-401",
      "course_name": "Ecuaciones Diferenciales",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "IIND-402",
      "course_name": "Gerencia de la Calidad (Six Sigma)",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "IIND-403",
      "course_name": "Investigación de Operaciones I (Programación Lineal)",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "IIND-404",
      "course_name": "Competencias Investigativas",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "IIND-405",
      "course_name": "Gerencia del talento Humano",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "IIND-406",
      "course_name": "Inglés III",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "IIND-501",
      "course_name": "Termodinámica",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "IIND-502",
      "course_name": "Investigación de Operaciones II (Modelos Estocásticos)",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "IIND-503",
      "course_name": "Gerencia de la Producción I",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "IIND-504",
      "course_name": "Ingeniería Económica y Evaluación Financiera",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "IIND-505",
      "course_name": "Sistemas Integrados de Gestión",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "IIND-506",
      "course_name": "Costos y Presupuestos",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "IIND-601",
      "course_name": "Big Data y Analítica de Datos",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "IIND-602",
      "course_name": "Logística y Cadena de Suministro",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "IIND-603",
      "course_name": "Investigación de mercados",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "IIND-604",
      "course_name": "Gestión de la Producción II (Lean Manufacturing)",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "IIND-605",
      "course_name": "Métodos Cualitativos y Cuantitativos",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "IIND-606",
      "course_name": "Electiva Profesional I",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "IIND-701",
      "course_name": "Modelación y Simulación",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "IIND-702",
      "course_name": "Diseño de Planta y distribución de planta",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "IIND-703",
      "course_name": "Formulación y Evaluación de Proyectos",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "IIND-704",
      "course_name": "Pensamiento Estratégico y Prospectivo",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "IIND-705",
      "course_name": "Gerencia Tecnológica y de la Innovación",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "IIND-706",
      "course_name": "Electiva Profesional II",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "IIND-801",
      "course_name": "Laboratorio de Innovación y Emprendimiento",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "IIND-802",
      "course_name": "Gestión de la Higiene y seguridad industrial",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "IIND-803",
      "course_name": "Legislación empresarial",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "IIND-804",
      "course_name": "Proyecto de Grado",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "IIND-805",
      "course_name": "Electiva Profesional III",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "IIND-806",
      "course_name": "Diseño de Experimentos",
      "knowledge_area": "Ingeniería Industrial",
      "credits": 3
    }
  ],
  "LEI-VIRT": [
    {
      "semester": 1,
      "course_code": "LEIV-101",
      "course_name": "Fundamentos de Matemática",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIV-102",
      "course_name": "Expresión oral y escrita",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIV-103",
      "course_name": "Tendencias de la Educación Infantil en Colombia",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIV-104",
      "course_name": "Fundamentos de Psicología",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIV-105",
      "course_name": "Teorías y modelos pedagógicos",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIV-106",
      "course_name": "Didáctica general y didácticas específicas",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIV-107",
      "course_name": "Proyecto de vida e identidad institucional",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "LEIV-201",
      "course_name": "Pensamiento Lógico y Matemático",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIV-202",
      "course_name": "Evaluación",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIV-203",
      "course_name": "Inglés I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "LEIV-204",
      "course_name": "Legislación Educativa en Colombia",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIV-205",
      "course_name": "Desarrollo Integral del Niño de 0-7 años",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIV-206",
      "course_name": "Pedagogía Contemporánea",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIV-207",
      "course_name": "Diseño Curricular",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIV-208",
      "course_name": "Electiva 1 de contexto: Ofimática y multimedia educativa",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "LEIV-301",
      "course_name": "Construcción de Ciudadanía",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIV-302",
      "course_name": "Inglés II",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "LEIV-303",
      "course_name": "Nutrición y Salud Infantil",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIV-304",
      "course_name": "Estimulación Temprana",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIV-305",
      "course_name": "NeuroPedagogía",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIV-306",
      "course_name": "Didácticas específicas en educación (juego y recreación infantil)",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIV-307",
      "course_name": "Dimensiones y competencias en educación preescolar",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIV-401",
      "course_name": "Primeros Auxilios e Infancia",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIV-402",
      "course_name": "Taller de Diseño de Materiales de Apoyo Para la Educación Infantil I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIV-403",
      "course_name": "Inglés III",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 4,
      "course_code": "LEIV-404",
      "course_name": "Desarrollo Socioafectivo y Vínculo",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIV-405",
      "course_name": "Práctica Pedagógica I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIV-406",
      "course_name": "Didácticas Específicas en Educación (Lenguaje y Literatura)",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIV-407",
      "course_name": "Electiva 2 de contexto: Familia y educación",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 5,
      "course_code": "LEIV-501",
      "course_name": "Metodología de la Investigación I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIV-502",
      "course_name": "Taller de Diseño de Materiales de Apoyo Para la Educación Infantil II",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIV-503",
      "course_name": "Inglés lV",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 5,
      "course_code": "LEIV-504",
      "course_name": "Estilos y Alteraciones del Aprendizaje",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIV-505",
      "course_name": "Práctica Pedagógica II",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIV-506",
      "course_name": "Didácticas Específicas en Educación",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIV-507",
      "course_name": "(Pensamiento Matemático)",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIV-601",
      "course_name": "Metodología de la Investigación II",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIV-602",
      "course_name": "Taller de Herramientas Tecnológicas Para la Pedagogía",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIV-603",
      "course_name": "Inglés V",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 6,
      "course_code": "LEIV-604",
      "course_name": "Higiene y Seguridad en el Trabajo con Infantes",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIV-605",
      "course_name": "Herramientas Básicas de la Enseñanza del Inglés",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 6,
      "course_code": "LEIV-606",
      "course_name": "Infantil",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIV-607",
      "course_name": "Práctica Pedagógica III",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIV-608",
      "course_name": "Electiva 3 de profundización: Etnoeducación",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 7,
      "course_code": "LEIV-701",
      "course_name": "Investigación Educativa",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIV-702",
      "course_name": "Proyecto de Emprendimiento",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIV-703",
      "course_name": "Inglés Vl",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 7,
      "course_code": "LEIV-704",
      "course_name": "Principios Éticos y Valores",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIV-705",
      "course_name": "Práctica Pedagógica lV",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIV-706",
      "course_name": "Didácticas Específicas en Educación (Ciencias",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIV-707",
      "course_name": "Naturales y Sociales)",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIV-708",
      "course_name": "Electiva 4 de profundización: Sexualidad infantil",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 8,
      "course_code": "LEIV-801",
      "course_name": "Proyecto I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "LEIV-802",
      "course_name": "Gestión y Administración Escolar I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "LEIV-803",
      "course_name": "Inclusión",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "LEIV-804",
      "course_name": "Práctica Pedagógica V",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIV-901",
      "course_name": "Proyecto lI",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIV-902",
      "course_name": "Gestión y Administración Escolar lI",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIV-903",
      "course_name": "Práctica Pedagógica VI",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIV-904",
      "course_name": "Rutas de Profundización",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIV-905",
      "course_name": "Cada estudiante elige una ruta y la cursa en sus electivas de profundización, conectando los pilares pedagógicos del programa con decisiones de desarrollo profesional específicas y demandas reales del sector educativo.",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    }
  ],
  "LEI-PRES": [
    {
      "semester": 1,
      "course_code": "LEIP-101",
      "course_name": "Fundamentos de Matemática",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIP-102",
      "course_name": "Expresión oral y escrita",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIP-103",
      "course_name": "Tendencias de la Educación Infantil en Colombia",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIP-104",
      "course_name": "Fundamentos de Psicología",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIP-105",
      "course_name": "Teorías y modelos pedagógicos",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIP-106",
      "course_name": "Didáctica general y didácticas específicas",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "LEIP-107",
      "course_name": "Proyecto de vida e identidad institucional",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "LEIP-201",
      "course_name": "Pensamiento Lógico y Matemático",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIP-202",
      "course_name": "Evaluación",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIP-203",
      "course_name": "Inglés I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "LEIP-204",
      "course_name": "Legislación Educativa en Colombia",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIP-205",
      "course_name": "Desarrollo Integral del Niño de 0-7 años",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIP-206",
      "course_name": "Pedagogía Contemporánea",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIP-207",
      "course_name": "Diseño Curricular",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "LEIP-208",
      "course_name": "Electiva 1 de contexto: Ofimática y multimedia educativa",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "LEIP-301",
      "course_name": "Construcción de Ciudadanía",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIP-302",
      "course_name": "Inglés II",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "LEIP-303",
      "course_name": "Nutrición y Salud Infantil",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIP-304",
      "course_name": "Estimulación Temprana",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIP-305",
      "course_name": "NeuroPedagogía",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIP-306",
      "course_name": "Didácticas específicas en educación (juego y recreación infantil)",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "LEIP-307",
      "course_name": "Dimensiones y competencias en educación preescolar",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIP-401",
      "course_name": "Primeros Auxilios e Infancia",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIP-402",
      "course_name": "Taller de Diseño de Materiales de Apoyo Para la Educación Infantil I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIP-403",
      "course_name": "Inglés III",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 4,
      "course_code": "LEIP-404",
      "course_name": "Desarrollo Socioafectivo y Vínculo",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIP-405",
      "course_name": "Práctica Pedagógica I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIP-406",
      "course_name": "Didácticas Específicas en Educación (Lenguaje y Literatura)",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIP-407",
      "course_name": "Electiva 2 de contexto: Familia y educación",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 4,
      "course_code": "LEIP-408",
      "course_name": "Rutas de Profundización",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "LEIP-409",
      "course_name": "Cada estudiante elige una ruta y la cursa en sus electivas de profundización, conectando los pilares pedagógicos del programa con decisiones de desarrollo profesional específicas y demandas reales del sector educativo.",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 5,
      "course_code": "LEIP-501",
      "course_name": "Metodología de la Investigación I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIP-502",
      "course_name": "Taller de Diseño de Materiales de Apoyo Para la Educación Infantil II",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIP-503",
      "course_name": "Inglés lV",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 5,
      "course_code": "LEIP-504",
      "course_name": "Estilos y Alteraciones del Aprendizaje",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIP-505",
      "course_name": "Práctica Pedagógica II",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIP-506",
      "course_name": "Didácticas Específicas en Educación",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "LEIP-507",
      "course_name": "(Pensamiento Matemático)",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIP-601",
      "course_name": "Metodología de la Investigación II",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIP-602",
      "course_name": "Taller de Herramientas Tecnológicas Para la Pedagogía",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIP-603",
      "course_name": "Inglés V",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 6,
      "course_code": "LEIP-604",
      "course_name": "Higiene y Seguridad en el Trabajo con Infantes",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIP-605",
      "course_name": "Herramientas Básicas de la Enseñanza del Inglés",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 6,
      "course_code": "LEIP-606",
      "course_name": "Infantil",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIP-607",
      "course_name": "Práctica Pedagógica III",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "LEIP-608",
      "course_name": "Electiva 3 de profundización: Etnoeducación",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 7,
      "course_code": "LEIP-701",
      "course_name": "Investigación Educativa",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIP-702",
      "course_name": "Proyecto de Emprendimiento",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIP-703",
      "course_name": "Inglés Vl",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 7,
      "course_code": "LEIP-704",
      "course_name": "Principios Éticos y Valores",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIP-705",
      "course_name": "Práctica Pedagógica lV",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIP-706",
      "course_name": "Didácticas Específicas en Educación (Ciencias",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIP-707",
      "course_name": "Naturales y Sociales)",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "LEIP-708",
      "course_name": "Electiva 4 de profundización: Sexualidad infantil",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    },
    {
      "semester": 8,
      "course_code": "LEIP-801",
      "course_name": "Proyecto I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "LEIP-802",
      "course_name": "Gestión y Administración Escolar I",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "LEIP-803",
      "course_name": "Inclusión",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "LEIP-804",
      "course_name": "Práctica Pedagógica V",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIP-901",
      "course_name": "Proyecto lI",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIP-902",
      "course_name": "Gestión y Administración Escolar lI",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIP-903",
      "course_name": "Práctica Pedagógica VI",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIP-904",
      "course_name": "Rutas de Profundización",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "LEIP-905",
      "course_name": "Cada estudiante elige una ruta y la cursa en sus electivas de profundización, conectando los pilares pedagógicos del programa con decisiones de desarrollo profesional específicas y demandas reales del sector educativo.",
      "knowledge_area": "Educación y Pedagogía",
      "credits": 2
    }
  ],
  "SST-VIRT": [
    {
      "semester": 1,
      "course_code": "SSTV-101",
      "course_name": "Matemática",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "SSTV-102",
      "course_name": "Introducción a la seguridad y salud en el trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "SSTV-103",
      "course_name": "Técnicas de expresión oral y escrita",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "SSTV-104",
      "course_name": "Inglés I",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "SSTV-105",
      "course_name": "Anatomía y fisiología",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "SSTV-106",
      "course_name": "Ámbito jurídico de la seguridad y salud en el trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "SSTV-107",
      "course_name": "Ética profesional",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "SSTV-108",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTV-201",
      "course_name": "Química Básica",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTV-202",
      "course_name": "Física",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTV-203",
      "course_name": "Inglés II",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "SSTV-204",
      "course_name": "Peligros de Seguridad I",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTV-205",
      "course_name": "Peligros Físicos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTV-206",
      "course_name": "Comunicación y Trabajo en Equipo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTV-207",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTV-301",
      "course_name": "Inglés III",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "SSTV-302",
      "course_name": "Peligros de Seguridad II",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTV-303",
      "course_name": "Peligros Químicos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTV-304",
      "course_name": "Psicología del Trabajo y Riesgo Psicosocial",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTV-305",
      "course_name": "Identificación de Peligros y Valoración de Riesgos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTV-306",
      "course_name": "Emprendimiento Empresarial",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTV-307",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTV-401",
      "course_name": "Inglés IV",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 4,
      "course_code": "SSTV-402",
      "course_name": "Seguridad en el Trabajo de Alto Riesgo I",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTV-403",
      "course_name": "Peligros Biológicos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTV-404",
      "course_name": "Trabajo con Exposición a Radiaciones",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTV-405",
      "course_name": "Medicina Preventiva",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTV-406",
      "course_name": "Gestión del Riesgo I",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTV-407",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTV-501",
      "course_name": "Inglés V",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 5,
      "course_code": "SSTV-502",
      "course_name": "Seguridad en el trabajo de Alto Riesgo II",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTV-503",
      "course_name": "Toxicología Ocupacional",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTV-504",
      "course_name": "Mediciones Ambientales",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTV-505",
      "course_name": "Ergonomía",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTV-506",
      "course_name": "Gestión del Riesgo II",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTV-507",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTV-601",
      "course_name": "Inglés VI",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 6,
      "course_code": "SSTV-602",
      "course_name": "Análisis y procesos industriales",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTV-603",
      "course_name": "Salud mental y desarrollo humano",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTV-604",
      "course_name": "Gestión del riesgo III",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTV-605",
      "course_name": "Sistema de gestión de seguridad y salud en el trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTV-606",
      "course_name": "Habilidades gerenciales y pedagógicas",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTV-607",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTV-701",
      "course_name": "Trabajo en alturas y Riesgo eléctrico",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTV-702",
      "course_name": "Prevención del consumo de sustancias psicoactivas",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTV-703",
      "course_name": "Planificación y realización de simulacros",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTV-704",
      "course_name": "Estadísticas e indicadores en seguridad y salud en el trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTV-705",
      "course_name": "Investigación de incidentes, accidentes de trabajo y enfermedades laborales",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTV-706",
      "course_name": "Metodología de la investigación",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTV-707",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTV-801",
      "course_name": "Seguridad vial en el entorno laboral",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTV-802",
      "course_name": "Sistemas de vigilancia epidemiológica",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTV-803",
      "course_name": "Sistema integrado de gestión",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTV-804",
      "course_name": "Planeación estratégica",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTV-805",
      "course_name": "Electiva de profundización I",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 8,
      "course_code": "SSTV-806",
      "course_name": "Proyecto aplicativo I",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTV-807",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTV-901",
      "course_name": "Trabajo en el sector minero",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTV-902",
      "course_name": "Medicina del trabajo",
      "knowledge_area": "SST",
      "credits": 4
    },
    {
      "semester": 9,
      "course_code": "SSTV-903",
      "course_name": "Práctica profesional",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTV-904",
      "course_name": "Electiva de profundización II",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 9,
      "course_code": "SSTV-905",
      "course_name": "Proyecto aplicativo II",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTV-906",
      "course_name": "Total créditos del semestre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTV-907",
      "course_name": "El programa incluye 2 asignaturas de electiva de profundización",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 9,
      "course_code": "SSTV-908",
      "course_name": "(semestres VIII y IX) para especializar el perfil profesional:",
      "knowledge_area": "SST",
      "credits": 3
    }
  ],
  "SST-PRES": [
    {
      "semester": 1,
      "course_code": "SSTP-101",
      "course_name": "Técnicas de Expresión Oral y Escrita",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 1,
      "course_code": "SSTP-102",
      "course_name": "Química Básica",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "SSTP-103",
      "course_name": "Riesgo Físico",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "SSTP-104",
      "course_name": "Anatomía y Fisiología",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "SSTP-105",
      "course_name": "Ética Profesional",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "SSTP-106",
      "course_name": "Fundamentos y Ámbito Jurídico de la Salud y Seguridad en el trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTP-201",
      "course_name": "Brigadas de Emergencia",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTP-202",
      "course_name": "Riesgo Químico",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTP-203",
      "course_name": "Seguridad Social en el Ámbito Empresarial",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTP-204",
      "course_name": "Medicina Preventiva",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTP-205",
      "course_name": "Prevención y Control de Riesgos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "SSTP-206",
      "course_name": "Metodología de la Investigación",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTP-301",
      "course_name": "Comunicación y Trabajo en Equipo Orientado a la SST",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTP-302",
      "course_name": "Administración de Planes de Emergencia",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTP-303",
      "course_name": "Empresariales y Sistema Comando de Incidentes",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTP-304",
      "course_name": "Peligros de Seguridad",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTP-305",
      "course_name": "Ergonomía",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTP-306",
      "course_name": "Identificación de Peligros y Valoración de Riesgos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "SSTP-307",
      "course_name": "Psicología del Trabajo y Riesgo Psicosocial",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTP-401",
      "course_name": "Toxicología Ocupacional",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTP-402",
      "course_name": "Emprendimiento Empresarial",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTP-403",
      "course_name": "Seguridad en el Trabajo de Alto Riesgo",
      "knowledge_area": "SST",
      "credits": 4
    },
    {
      "semester": 4,
      "course_code": "SSTP-404",
      "course_name": "Análisis y Procesos Industriales",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTP-405",
      "course_name": "Formulación de Proyectos de la Investigación",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "SSTP-406",
      "course_name": "Aplicada al Área de la SST",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTP-501",
      "course_name": "Análisis de Vulnerabilidad, Procedimientos Operativos Normalizados",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTP-502",
      "course_name": "Investigación de Incidentes, Accidentes de Trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTP-503",
      "course_name": "Medicina del Trabajo",
      "knowledge_area": "SST",
      "credits": 4
    },
    {
      "semester": 5,
      "course_code": "SSTP-504",
      "course_name": "Prevención de Sustancias Psicoactivas en Ámbito",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTP-505",
      "course_name": "Laboral y Prevención del Acoso Laboral Comité de Convivencia",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 5,
      "course_code": "SSTP-506",
      "course_name": "Legislación en Seguridad y Salud en el Trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTP-601",
      "course_name": "Habilidades Gerenciales y Pedagógicas",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTP-602",
      "course_name": "Mediciones Ambientales",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTP-603",
      "course_name": "Estadísticas e Indicadores en Seguridad y Salud en el Trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTP-604",
      "course_name": "Trabajo en Alturas - Riesgo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTP-605",
      "course_name": "Eléctrico - Retie",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTP-606",
      "course_name": "Elaboración de Planos de Emergencia y Rutas de Evacuación",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 6,
      "course_code": "SSTP-607",
      "course_name": "Investigación Aplicada I",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTP-701",
      "course_name": "Planificación y Realización de Simulacros",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTP-702",
      "course_name": "Proyectos en SST",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTP-703",
      "course_name": "GATISST",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTP-704",
      "course_name": "Garantía de la Calidad en el SGSST",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 7,
      "course_code": "SSTP-705",
      "course_name": "Manejo de Estrés y Hábitos de vida Saludable",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTP-801",
      "course_name": "Señalización - Diseño Gráfico de SST",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTP-802",
      "course_name": "Trabajo con Exposición a Radiaciones lonizantes",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTP-803",
      "course_name": "Sistemas de Vigilancia Epidemiológica",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTP-804",
      "course_name": "Sistema de Gestión de SST",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 8,
      "course_code": "SSTP-805",
      "course_name": "Derecho Constitucional y Laboral",
      "knowledge_area": "SST",
      "credits": 4
    },
    {
      "semester": 9,
      "course_code": "SSTP-901",
      "course_name": "Seguridad Vial en el Entorno Laboral",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTP-902",
      "course_name": "Administración y Presupuesto en SST",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTP-903",
      "course_name": "Trabajo en el Sector Minero",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTP-904",
      "course_name": "Investigación y Seguimiento de Enfermedades Laborales",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTP-905",
      "course_name": "Sistemas de Gestión Integral",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTP-906",
      "course_name": "Investigación Aplicada II",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 9,
      "course_code": "SSTP-907",
      "course_name": "El programa incluye 2 asignaturas de electiva de profundización",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 9,
      "course_code": "SSTP-908",
      "course_name": "(semestres VIII y IX) para especializar el perfil profesional:",
      "knowledge_area": "SST",
      "credits": 3
    }
  ],
  "TEC-HIG-SST": [
    {
      "semester": 1,
      "course_code": "THST-101",
      "course_name": "Matemática",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "THST-102",
      "course_name": "Ámbito Jurídico de la Salud y Seguridad en el Trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "THST-103",
      "course_name": "Introducción a la Seguridad y Salud en el Trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "THST-104",
      "course_name": "Anatomía y Fisiología",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 1,
      "course_code": "THST-105",
      "course_name": "Identificación de Peligros, Valoración de Riesgos y Determinación de Controles",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "THST-201",
      "course_name": "Metodología de la Investigación",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "THST-202",
      "course_name": "Técnicas de Expresión Oral y Escrita",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "THST-203",
      "course_name": "Electiva de Profundización I",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 2,
      "course_code": "THST-204",
      "course_name": "Plan de la Gestión del Riesgo de Desastre",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "THST-205",
      "course_name": "Peligros Físicos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 2,
      "course_code": "THST-206",
      "course_name": "Ética Profesional",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "THST-301",
      "course_name": "Comunicación y Trabajo en Equipo Orientado a la Seguridad y Salud en el Trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "THST-302",
      "course_name": "Brigadas de Emergencia",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "THST-303",
      "course_name": "Electiva de Profundización II",
      "knowledge_area": "SST",
      "credits": 2
    },
    {
      "semester": 3,
      "course_code": "THST-304",
      "course_name": "Medicina Preventiva",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "THST-305",
      "course_name": "Peligros de Seguridad",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 3,
      "course_code": "THST-306",
      "course_name": "Peligros Químicos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "THST-401",
      "course_name": "Investigación de Incidentes, Accidentes de Trabajo",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "THST-402",
      "course_name": "Ergonomía",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "THST-403",
      "course_name": "Peligros Biológicos",
      "knowledge_area": "SST",
      "credits": 3
    },
    {
      "semester": 4,
      "course_code": "THST-404",
      "course_name": "Práctica Empresarial",
      "knowledge_area": "SST",
      "credits": 3
    }
  ]
}
