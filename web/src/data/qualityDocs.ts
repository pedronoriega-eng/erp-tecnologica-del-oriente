// Catálogo autogenerado de Manuales, Guías por Coordinación y Procedimientos SIG descargables
export interface SigDocLink {
  code: string
  label: string
  href: string
}

export interface CoordinatorPack {
  id: string
  process: string
  title: string
  reportsTo: string
  guiaHref: string
  sigDocs: SigDocLink[]
}

export const MASTER_MANUAL_DOC = {
  code: 'SIG-PE-MA-02 · V2.0',
  title: 'Manual de Procesos, Procedimientos Operativos y Guías de Cumplimiento para Coordinadores (2027-1)',
  href: './documentos/Manual_SIG_PE_MA_02_Procesos_Procedimientos_Coordinadores_2027.docx',
}

export const COORDINATOR_PACKS: CoordinatorPack[] = [
  {
    "id": "01_Coordinacion_Escuelas_y_Programas_PM01",
    "process": "PM01",
    "title": "Escuelas y Programas (3 Escuelas + 16 Programas)",
    "reportsTo": "Vicerrectoría Académica",
    "guiaHref": "./documentos/guias/Guia_Individual_01_Coordinacion_Escuelas_y_Programas_PM01.docx",
    "sigDocs": [
      {
        "code": "SIG-PM-FO-01",
        "label": "SIG-PM-FO-01 Formato de Syllabus   Microcurrículo Int",
        "href": "./documentos/sig/SIG-PM-FO-01_Formato_de_Syllabus___Microcurriculo_Int.docx"
      },
      {
        "code": "SIG-PM-IN-01",
        "label": "SIG-PM-IN-01 Instructivo para la Redacción y Alineaci",
        "href": "./documentos/sig/SIG-PM-IN-01_Instructivo_para_la_Redaccion_y_Alineaci.docx"
      },
      {
        "code": "SIG-PM-IN-02",
        "label": "SIG-PM-IN-02 Instructivo de Estándares Pedagógicos y ",
        "href": "./documentos/sig/SIG-PM-IN-02_Instructivo_de_Estandares_Pedagogicos_y_.docx"
      },
      {
        "code": "SIG-PM-PR-01",
        "label": "SIG-PM-PR-01 Procedimiento Integrado de Diseño Redise",
        "href": "./documentos/sig/SIG-PM-PR-01_Procedimiento_Integrado_de_Diseno_Redise.docx"
      },
      {
        "code": "SIG-PM-PR-02",
        "label": "SIG-PM-PR-02 Procedimiento de Gestión de Medios Educa",
        "href": "./documentos/sig/SIG-PM-PR-02_Procedimiento_de_Gestion_de_Medios_Educa.docx"
      }
    ]
  },
  {
    "id": "02_Coordinacion_Posgrados_PM01",
    "process": "PM01",
    "title": "Coordinación de Posgrados",
    "reportsTo": "Vicerrectoría Académica",
    "guiaHref": "./documentos/guias/Guia_Individual_02_Coordinacion_Posgrados_PM01.docx",
    "sigDocs": [
      {
        "code": "SIG-PM-FO-01",
        "label": "SIG-PM-FO-01 Formato de Syllabus   Microcurrículo Int",
        "href": "./documentos/sig/SIG-PM-FO-01_Formato_de_Syllabus___Microcurriculo_Int.docx"
      },
      {
        "code": "SIG-PM-PR-01",
        "label": "SIG-PM-PR-01 Procedimiento Integrado de Diseño Redise",
        "href": "./documentos/sig/SIG-PM-PR-01_Procedimiento_Integrado_de_Diseno_Redise.docx"
      },
      {
        "code": "SIG-PM-PR-02",
        "label": "SIG-PM-PR-02 Procedimiento de Gestión de Medios Educa",
        "href": "./documentos/sig/SIG-PM-PR-02_Procedimiento_de_Gestion_de_Medios_Educa.docx"
      }
    ]
  },
  {
    "id": "03_Coordinacion_Investigaciones_PM02",
    "process": "PM02",
    "title": "Coordinación de Investigaciones (I+D+i)",
    "reportsTo": "Vicerrectoría Académica",
    "guiaHref": "./documentos/guias/Guia_Individual_03_Coordinacion_Investigaciones_PM02.docx",
    "sigDocs": [
      {
        "code": "SIG-PM-PR-03",
        "label": "SIG-PM-PR-03 Procedimiento de Gestión de la Investiga",
        "href": "./documentos/sig/SIG-PM-PR-03_Procedimiento_de_Gestion_de_la_Investiga.docx"
      }
    ]
  },
  {
    "id": "04_Coordinacion_Relacionamiento_Externo_PM03",
    "process": "PM03",
    "title": "Coordinación de Relacionamiento Externo (N e I)",
    "reportsTo": "Vicerrectoría Académica",
    "guiaHref": "./documentos/guias/Guia_Individual_04_Coordinacion_Relacionamiento_Externo_PM03.docx",
    "sigDocs": [
      {
        "code": "SIG-PM-PR-04",
        "label": "SIG-PM-PR-04 Procedimiento de Extensión Proyección So",
        "href": "./documentos/sig/SIG-PM-PR-04_Procedimiento_de_Extension_Proyeccion_So.docx"
      },
      {
        "code": "SIG-PM-PR-06",
        "label": "SIG-PM-PR-06 Procedimiento de Movilidad Académica Nac",
        "href": "./documentos/sig/SIG-PM-PR-06_Procedimiento_de_Movilidad_Academica_Nac.docx"
      }
    ]
  },
  {
    "id": "05_Direccion_Bienestar_Institucional_PM04",
    "process": "PM04",
    "title": "Dirección de Bienestar Institucional (SAT-V)",
    "reportsTo": "Vicerrectoría Académica",
    "guiaHref": "./documentos/guias/Guia_Individual_05_Direccion_Bienestar_Institucional_PM04.docx",
    "sigDocs": [
      {
        "code": "SIG-PM-PR-05",
        "label": "SIG-PM-PR-05 Procedimiento Integrado de Bienestar Uni",
        "href": "./documentos/sig/SIG-PM-PR-05_Procedimiento_Integrado_de_Bienestar_Uni.docx"
      }
    ]
  },
  {
    "id": "06_Coordinacion_Recursos_Tecnologicos_y_Digitales_PA02",
    "process": "PA02",
    "title": "Coordinación de Recursos Tecnológicos y Digitales",
    "reportsTo": "Vicerrectoría Académica",
    "guiaHref": "./documentos/guias/Guia_Individual_06_Coordinacion_Recursos_Tecnologicos_y_Digitales_PA02.docx",
    "sigDocs": [
      {
        "code": "SIG-PA-PR-01",
        "label": "SIG-PA-PR-01 Procedimiento Control Informacion Documentada",
        "href": "./documentos/sig/SIG-PA-PR-01_Procedimiento_Control_Informacion_Documentada.docx"
      },
      {
        "code": "SIG-PA-PR-03",
        "label": "SIG-PA-PR-03 Procedimiento de Gestión de Infraestruct",
        "href": "./documentos/sig/SIG-PA-PR-03_Procedimiento_de_Gestion_de_Infraestruct.docx"
      }
    ]
  },
  {
    "id": "07_Coordinacion_Administrativa_y_Financiera_PA05",
    "process": "PA05",
    "title": "Coordinación Administrativa y Financiera",
    "reportsTo": "Rectoría General",
    "guiaHref": "./documentos/guias/Guia_Individual_07_Coordinacion_Administrativa_y_Financiera_PA05.docx",
    "sigDocs": [
      {
        "code": "SIG-PA-PR-04",
        "label": "SIG-PA-PR-04 Procedimiento de Gestión de Infraestruct",
        "href": "./documentos/sig/SIG-PA-PR-04_Procedimiento_de_Gestion_de_Infraestruct.docx"
      },
      {
        "code": "SIG-PA-PR-05",
        "label": "SIG-PA-PR-05 Procedimiento de Gestión Ambiental Campu",
        "href": "./documentos/sig/SIG-PA-PR-05_Procedimiento_de_Gestion_Ambiental_Campu.docx"
      },
      {
        "code": "SIG-PA-PR-07",
        "label": "SIG-PA-PR-07 Procedimiento de Compras Adquisiciones y",
        "href": "./documentos/sig/SIG-PA-PR-07_Procedimiento_de_Compras_Adquisiciones_y.docx"
      },
      {
        "code": "SIG-PE-PR-02",
        "label": "SIG-PE-PR-02 Procedimiento de Direccionamiento Estrat",
        "href": "./documentos/sig/SIG-PE-PR-02_Procedimiento_de_Direccionamiento_Estrat.docx"
      }
    ]
  },
  {
    "id": "08_Coordinacion_SG_SST_y_Secretaria_General_PA03",
    "process": "PA03",
    "title": "Coordinación SG-SST y Secretaría General",
    "reportsTo": "Secretaría General",
    "guiaHref": "./documentos/guias/Guia_Individual_08_Coordinacion_SG_SST_y_Secretaria_General_PA03.docx",
    "sigDocs": [
      {
        "code": "SIG-PA-IN-01",
        "label": "SIG-PA-IN-01 Instructivo de Segregación Rotulado y Di",
        "href": "./documentos/sig/SIG-PA-IN-01_Instructivo_de_Segregacion_Rotulado_y_Di.docx"
      },
      {
        "code": "SIG-PA-IN-02",
        "label": "SIG-PA-IN-02 Instructivo de Permisos de Trabajo de Al",
        "href": "./documentos/sig/SIG-PA-IN-02_Instructivo_de_Permisos_de_Trabajo_de_Al.docx"
      },
      {
        "code": "SIG-PA-PR-02",
        "label": "SIG-PA-PR-02 Procedimiento de Selección Vinculación E",
        "href": "./documentos/sig/SIG-PA-PR-02_Procedimiento_de_Seleccion_Vinculacion_E.docx"
      },
      {
        "code": "SIG-PA-PR-06",
        "label": "SIG-PA-PR-06 Procedimiento SG-SST Matriz IPERC Plan d",
        "href": "./documentos/sig/SIG-PA-PR-06_Procedimiento_SG-SST_Matriz_IPERC_Plan_d.docx"
      },
      {
        "code": "SIG-PE-FO-01",
        "label": "SIG-PE-FO-01 Matriz Integrada de Riesgos Peligros SST",
        "href": "./documentos/sig/SIG-PE-FO-01_Matriz_Integrada_de_Riesgos_Peligros_SST.docx"
      }
    ]
  },
  {
    "id": "09_Direccion_Planeacion_y_Calidad_PE01_PE02",
    "process": "PE01 / PE02",
    "title": "Dirección de Planeación y Calidad (PDI · SIAC · SGI)",
    "reportsTo": "Rectoría General",
    "guiaHref": "./documentos/guias/Guia_Individual_09_Direccion_Planeacion_y_Calidad_PE01_PE02.docx",
    "sigDocs": [
      {
        "code": "Listado",
        "label": "Listado Maestro de Documentos SIG SAAI",
        "href": "./documentos/sig/Listado_Maestro_de_Documentos_SIG_SAAI.docx"
      },
      {
        "code": "SIG-PE-MA-01",
        "label": "SIG-PE-MA-01 Manual Integrado SIG SAAI",
        "href": "./documentos/sig/SIG-PE-MA-01_Manual_Integrado_SIG_SAAI.docx"
      },
      {
        "code": "SIG-PE-PO-01",
        "label": "SIG-PE-PO-01 Política Integrada HSEQ Calidad Académic",
        "href": "./documentos/sig/SIG-PE-PO-01_Politica_Integrada_HSEQ_Calidad_Academic.docx"
      },
      {
        "code": "SIG-PE-PR-01",
        "label": "SIG-PE-PR-01 Procedimiento Integrado de Gestión de Ri",
        "href": "./documentos/sig/SIG-PE-PR-01_Procedimiento_Integrado_de_Gestion_de_Ri.docx"
      },
      {
        "code": "SIG-PE-PR-02",
        "label": "SIG-PE-PR-02 Procedimiento de Direccionamiento Estrat",
        "href": "./documentos/sig/SIG-PE-PR-02_Procedimiento_de_Direccionamiento_Estrat.docx"
      },
      {
        "code": "SIG-PEV-FO-01",
        "label": "SIG-PEV-FO-01 Formato de Plan de Auditoría e Informe I",
        "href": "./documentos/sig/SIG-PEV-FO-01_Formato_de_Plan_de_Auditoria_e_Informe_I.docx"
      },
      {
        "code": "SIG-PEV-FO-02",
        "label": "SIG-PEV-FO-02 Formato de Matriz de Causa Raíz (5 Porqu",
        "href": "./documentos/sig/SIG-PEV-FO-02_Formato_de_Matriz_de_Causa_Raiz__5_Porqu.docx"
      },
      {
        "code": "SIG-PEV-PR-01",
        "label": "SIG-PEV-PR-01 Procedimiento Autoevaluacion y Auditorias SAAI",
        "href": "./documentos/sig/SIG-PEV-PR-01_Procedimiento_Autoevaluacion_y_Auditorias_SAAI.docx"
      },
      {
        "code": "SIG-PEV-PR-02",
        "label": "SIG-PEV-PR-02 Procedimiento de Gestión de No Conformid",
        "href": "./documentos/sig/SIG-PEV-PR-02_Procedimiento_de_Gestion_de_No_Conformid.docx"
      },
      {
        "code": "SIG-PEV-PR-03",
        "label": "SIG-PEV-PR-03 Procedimiento de Revisión por la Direcci",
        "href": "./documentos/sig/SIG-PEV-PR-03_Procedimiento_de_Revision_por_la_Direcci.docx"
      }
    ]
  }
]
