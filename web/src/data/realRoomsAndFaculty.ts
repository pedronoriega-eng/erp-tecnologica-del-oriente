// Inventario real de salones (Ocupación de salones 2026-2.xlsx) y planta docente 2027-1 anonimizada (Ley 1581/2012).
// Cero datos personales (sin nombres ni cédulas).

export interface RealRoomEntry {
  room_id: string
  code: string
  campus: string
  room_type: 'aula' | 'laboratorio' | 'auditorio' | 'sala_virtual'
  capacity: number
}

export interface RealFacultyEntry {
  instructor_id: string
  name: string
  dedication: 'TC' | 'MT' | 'catedra'
  academic_level: 'Especialista' | 'Magister' | 'Doctor'
  specialty_area: string
  assigned_program: string
  modality_scope: string
  real_sector_years: number
  academic_years: number
  with_substantive_function: boolean
  hourly_cost_cop: number
}

export const REAL_INSTITUTIONAL_ROOMS: RealRoomEntry[] = [
  {
    "room_id": "SEDE-A-SALA-SISTEMAS",
    "code": "Sede A · SALA SISTEMAS",
    "campus": "Sede A",
    "room_type": "laboratorio",
    "capacity": 23
  },
  {
    "room_id": "SEDE-A-SALON-1",
    "code": "Sede A · SALON 1",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 43
  },
  {
    "room_id": "SEDE-A-SALON-10",
    "code": "Sede A · SALON 10",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 40
  },
  {
    "room_id": "SEDE-A-SALON-2",
    "code": "Sede A · SALON 2",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 25
  },
  {
    "room_id": "SEDE-A-SALON-3",
    "code": "Sede A · SALON 3",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 40
  },
  {
    "room_id": "SEDE-A-SALON-4",
    "code": "Sede A · SALON 4",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 25
  },
  {
    "room_id": "SEDE-A-SALON-5",
    "code": "Sede A · SALON 5",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 15
  },
  {
    "room_id": "SEDE-A-SALON-5-MESAS",
    "code": "Sede A · SALON 5 mesas",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 12
  },
  {
    "room_id": "SEDE-A-SALON-6",
    "code": "Sede A · SALON 6",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 40
  },
  {
    "room_id": "SEDE-A-SALON-7",
    "code": "Sede A · SALON 7",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 30
  },
  {
    "room_id": "SEDE-A-SALON-9",
    "code": "Sede A · SALON 9",
    "campus": "Sede A",
    "room_type": "aula",
    "capacity": 35
  },
  {
    "room_id": "SEDE-A-TALLER",
    "code": "Sede A · TALLER",
    "campus": "Sede A",
    "room_type": "laboratorio",
    "capacity": 18
  },
  {
    "room_id": "SEDE-B-SALON-1",
    "code": "Sede B · SALON 1",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 25
  },
  {
    "room_id": "SEDE-B-SALON-101",
    "code": "Sede B · SALON 101",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 28
  },
  {
    "room_id": "SEDE-B-SALON-102",
    "code": "Sede B · SALON 102",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 20
  },
  {
    "room_id": "SEDE-B-SALON-103",
    "code": "Sede B · SALON 103",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 30
  },
  {
    "room_id": "SEDE-B-SALON-104",
    "code": "Sede B · SALON 104",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 25
  },
  {
    "room_id": "SEDE-B-SALON-105",
    "code": "Sede B · SALON 105",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 30
  },
  {
    "room_id": "SEDE-B-SALON-2",
    "code": "Sede B · SALON 2",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 25
  },
  {
    "room_id": "SEDE-B-SALON-3",
    "code": "Sede B · SALON 3",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 25
  },
  {
    "room_id": "SEDE-B-SALON-4",
    "code": "Sede B · SALON 4",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 25
  },
  {
    "room_id": "SEDE-B-SALON-5",
    "code": "Sede B · SALON 5",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 25
  },
  {
    "room_id": "SEDE-B-SALON-6",
    "code": "Sede B · SALON 6",
    "campus": "Sede B",
    "room_type": "aula",
    "capacity": 25
  },
  {
    "room_id": "SEDE-C-SALON-1",
    "code": "Sede C · SALON 1",
    "campus": "Sede C",
    "room_type": "aula",
    "capacity": 20
  },
  {
    "room_id": "SEDE-C-SALON-2",
    "code": "Sede C · SALON 2",
    "campus": "Sede C",
    "room_type": "aula",
    "capacity": 20
  },
  {
    "room_id": "SEDE-C-SALON-3",
    "code": "Sede C · SALON 3",
    "campus": "Sede C",
    "room_type": "aula",
    "capacity": 20
  },
  {
    "room_id": "SEDE-C-SALON-4",
    "code": "Sede C · SALON 4",
    "campus": "Sede C",
    "room_type": "aula",
    "capacity": 20
  },
  {
    "room_id": "SEDE-C-SALON-5",
    "code": "Sede C · SALON 5",
    "campus": "Sede C",
    "room_type": "aula",
    "capacity": 30
  },
  {
    "room_id": "SEDE-C-SALON-6",
    "code": "Sede C · SALON 6",
    "campus": "Sede C",
    "room_type": "aula",
    "capacity": 30
  },
  {
    "room_id": "SEDE-C-SALON-7",
    "code": "Sede C · SALON 7",
    "campus": "Sede C",
    "room_type": "aula",
    "capacity": 40
  },
  {
    "room_id": "SEDE-C-SALON-8",
    "code": "Sede C · SALON 8",
    "campus": "Sede C",
    "room_type": "aula",
    "capacity": 20
  },
  {
    "room_id": "SALA-V-01",
    "code": "Sala Virtual Moodle 01",
    "campus": "Campus Virtual",
    "room_type": "sala_virtual",
    "capacity": 70
  },
  {
    "room_id": "SALA-V-02",
    "code": "Sala Virtual Moodle 02",
    "campus": "Campus Virtual",
    "room_type": "sala_virtual",
    "capacity": 70
  },
  {
    "room_id": "SALA-V-03",
    "code": "Sala Virtual Moodle 03",
    "campus": "Campus Virtual",
    "room_type": "sala_virtual",
    "capacity": 70
  },
  {
    "room_id": "SALA-V-04",
    "code": "Sala Virtual Moodle 04",
    "campus": "Campus Virtual",
    "room_type": "sala_virtual",
    "capacity": 70
  },
  {
    "room_id": "SALA-V-05",
    "code": "Sala Virtual Moodle 05",
    "campus": "Campus Virtual",
    "room_type": "sala_virtual",
    "capacity": 70
  },
  {
    "room_id": "SALA-V-06",
    "code": "Sala Virtual Moodle 06",
    "campus": "Campus Virtual",
    "room_type": "sala_virtual",
    "capacity": 70
  }
]

export const REAL_FACULTY_2027_1: RealFacultyEntry[] = [
  {
    "instructor_id": "DOC-2027-01",
    "name": "Docente 01 (MT · Magister) · Magíster en Innovación Magister en Educación Cursante de Doctorado",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 24000
  },
  {
    "instructor_id": "DOC-2027-02",
    "name": "Docente 02 (MT · Especialista) · ingeniero ambiental especialista en salud ocupacional",
    "dedication": "MT",
    "academic_level": "Especialista",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Presencial",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-03",
    "name": "Docente 03 (MT · Magister) · Magister en Asesoría Jurídica de Empresas",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Derecho",
    "assigned_program": "Derecho",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-04",
    "name": "Docente 04 (MT · Especialista) · Magister en TIC para la educación",
    "dedication": "MT",
    "academic_level": "Especialista",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Virtual",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-05",
    "name": "Docente 05 (MT · Magister) · Magister en TIC para la educación",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 6,
    "academic_years": 4,
    "with_substantive_function": true,
    "hourly_cost_cop": 24000
  },
  {
    "instructor_id": "DOC-2027-06",
    "name": "Docente 06 (TC · Especialista) · Especialista en Pedagogía - Didácticas Específicas/ Doctorante en Ed…",
    "dedication": "TC",
    "academic_level": "Especialista",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 5,
    "academic_years": 3,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-07",
    "name": "Docente 07 (MT · Magister) · MBA + Experto en Datos y Tecnología Esp. Gerencia de Proyectos | Esp…",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-08",
    "name": "Docente 08 (MT · Magister) · Magister en TIC para la educación",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Ingeniería de Software",
    "assigned_program": "Ingeniería de Software",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-09",
    "name": "Docente 09 (MT · Especialista) · Especialista en Pedagogía",
    "dedication": "MT",
    "academic_level": "Especialista",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Virtual",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-10",
    "name": "Docente 10 (TC · Magister) · Magister en Educación",
    "dedication": "TC",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-11",
    "name": "Docente 11 (MT · Magister) · Magister en Educación",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-12",
    "name": "Docente 12 (TC · Magister) · Magister en Adminsitración de Negocios",
    "dedication": "TC",
    "academic_level": "Magister",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-13",
    "name": "Docente 13 (MT · Magister) · Magister en Desarrollo Sostenible - Medio Ambiente",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Presencial",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-14",
    "name": "Docente 14 (TC · Especialista) · Especializacion en Salud Ocupacional",
    "dedication": "TC",
    "academic_level": "Especialista",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-15",
    "name": "Docente 15 (MT · Magister) · Magister en Derecho Empresarial",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Presencial/ Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-16",
    "name": "Docente 16 (MT · Magister) · Magister en Prevención de Riesgos Laborales",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Virtual",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-17",
    "name": "Docente 17 (MT · Magister) · Magister en Educación",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-18",
    "name": "Docente 18 (MT · Magister) · MBA - Doctorado en Educación - curso",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 24000
  },
  {
    "instructor_id": "DOC-2027-19",
    "name": "Docente 19 (TC · Magister) · Magister en Educación",
    "dedication": "TC",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Virtual",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 21000
  },
  {
    "instructor_id": "DOC-2027-20",
    "name": "Docente 20 (TC · Especialista) · Especialista en Gerencia integral del Riesgo, Seguridad - Salud en e…",
    "dedication": "TC",
    "academic_level": "Especialista",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Presencial",
    "real_sector_years": 9,
    "academic_years": 7,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-21",
    "name": "Docente 21 (MT · Magister) · Magister en Gestión de la Tecnología Educativa",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Presencial/ Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-22",
    "name": "Docente 22 (MT · Magister) · Magister en Finanzas",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-23",
    "name": "Docente 23 (MT · Magister) · Especialista en Salud Ocupacional y Riesgos Laborales",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-24",
    "name": "Docente 24 (MT · Magister) · Máster Universitario en Big Data - Ciencia de Datos",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Ingeniería de Software",
    "assigned_program": "Ingeniería de Software",
    "modality_scope": "Virtual",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-25",
    "name": "Docente 25 (MT · Magister) · Magíster en Gestión de proyectos",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-26",
    "name": "Docente 26 (MT · Magister) · Magister en Educación",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 39000
  },
  {
    "instructor_id": "DOC-2027-27",
    "name": "Docente 27 (MT · Magister) · Magister en Administración",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-28",
    "name": "Docente 28 (MT · Magister) · Magister en protección internacional de los derechos humanos -Doctor…",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Derecho",
    "assigned_program": "Derecho",
    "modality_scope": "Virtual",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-29",
    "name": "Docente 29 (MT · Magister) · Maestria en contratación pública y privada",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Derecho",
    "assigned_program": "Derecho",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-30",
    "name": "Docente 30 (MT · Especialista) · Especialista en salud ocupacional",
    "dedication": "MT",
    "academic_level": "Especialista",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 6,
    "academic_years": 4,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-31",
    "name": "Docente 31 (MT · Magister) · Máster en Coaching y PNL",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 24000
  },
  {
    "instructor_id": "DOC-2027-32",
    "name": "Docente 32 (MT · Magister) · Magíster en Educación",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Presencial",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 24000
  },
  {
    "instructor_id": "DOC-2027-33",
    "name": "Docente 33 (TC · Doctor) · Doctora en Educación",
    "dedication": "TC",
    "academic_level": "Doctor",
    "specialty_area": "Ingeniería de Software",
    "assigned_program": "Ingeniería de Software",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-34",
    "name": "Docente 34 (MT · Magister) · Magíster en Educación",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-35",
    "name": "Docente 35 (MT · Especialista) · Espcialista en Pedagogía - Didácticas Específicas",
    "dedication": "MT",
    "academic_level": "Especialista",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Virtual",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-36",
    "name": "Docente 36 (MT · Magister) · Magister Administración de Organizaciones",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-37",
    "name": "Docente 37 (MT · Magister) · Magister en Administración",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-38",
    "name": "Docente 38 (MT · Especialista) · Especialización en Gerencia y Evaluación de Proyectos",
    "dedication": "MT",
    "academic_level": "Especialista",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-39",
    "name": "Docente 39 (MT · Especialista) · Especialista en Inteligenciar Negocios y Analitica de Datos",
    "dedication": "MT",
    "academic_level": "Especialista",
    "specialty_area": "Ingeniería de Software",
    "assigned_program": "Ingeniería de Software",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-40",
    "name": "Docente 40 (TC · Magister) · Magister en Neuropsicología",
    "dedication": "TC",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Presencial",
    "real_sector_years": 6,
    "academic_years": 4,
    "with_substantive_function": true,
    "hourly_cost_cop": 21000
  },
  {
    "instructor_id": "DOC-2027-41",
    "name": "Docente 41 (MT · Especialista) · Especialista en salud ocupacional - Doctorado en Educación (En curso…",
    "dedication": "MT",
    "academic_level": "Especialista",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Presencial",
    "real_sector_years": 6,
    "academic_years": 4,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-42",
    "name": "Docente 42 (MT · Especialista) · Especilista en Derecho Administrativo",
    "dedication": "MT",
    "academic_level": "Especialista",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-43",
    "name": "Docente 43 (MT · Magister) · Magister en HSEQ",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "SST",
    "assigned_program": "Profesional Seguridad y Salud en el trabajo",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-44",
    "name": "Docente 44 (TC · Especialista) · Especialista en Pedagogia y Docencia",
    "dedication": "TC",
    "academic_level": "Especialista",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-45",
    "name": "Docente 45 (TC · Magister) · Magíster en Psicopedagogía",
    "dedication": "TC",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Presencial",
    "real_sector_years": 5,
    "academic_years": 3,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-46",
    "name": "Docente 46 (MT · Magister) · Magister en Educación",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Virtual/Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-47",
    "name": "Docente 47 (MT · Magister) · MBA en Dirección - Administración de Empresas",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Virtual",
    "real_sector_years": 4,
    "academic_years": 2,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-48",
    "name": "Docente 48 (MT · Magister) · Maestría en Dirección de Marketing",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Administración",
    "assigned_program": "Administración de Empresas",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 24000
  },
  {
    "instructor_id": "DOC-2027-49",
    "name": "Docente 49 (TC · Magister) · Maestría en Educación para la inclusión y la discapacidad",
    "dedication": "TC",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-50",
    "name": "Docente 50 (TC · Magister) · Magister en Educación",
    "dedication": "TC",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Presencial",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 20000
  },
  {
    "instructor_id": "DOC-2027-51",
    "name": "Docente 51 (MT · Magister) · Magister en TIC para la educación",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Educación y Pedagogía",
    "assigned_program": "Licenciatura en Educación Infantil",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-52",
    "name": "Docente 52 (MT · Magister) · Magister en Derecho Administrativo",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Derecho",
    "assigned_program": "Derecho",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  },
  {
    "instructor_id": "DOC-2027-53",
    "name": "Docente 53 (MT · Magister) · Magister",
    "dedication": "MT",
    "academic_level": "Magister",
    "specialty_area": "Ingeniería de Software",
    "assigned_program": "Ingeniería de Software",
    "modality_scope": "Virtual",
    "real_sector_years": 3,
    "academic_years": 1,
    "with_substantive_function": true,
    "hourly_cost_cop": 23000
  }
]
