import type { AnatomyLayerId } from '../../components/Anatomy3DCanvas'

export interface AffectedStructureDef {
  /** Human-readable Spanish label displayed as a pill chip */
  label: string
  /** Substrings matched case-insensitively against Three.js GLB mesh names */
  meshKeywords: string[]
  /** Pathological diffuse color in hex */
  color: string
  /** Emissive highlight color in hex */
  emissive: string
  /** Optional scale multiplier for hypertrophic/swollen organs (e.g. heart failure, fatty liver) */
  scaleBoost?: number
  /** 3D anatomical coordinate [x, y, z] in ~1.75m body space for pulsing lesion marker */
  markerPos: [number, number, number]
  /** Radius of the 3D lesion marker in meters */
  markerRadius?: number
}

export interface DiseaseStage {
  minPct: number
  title: string
  description: string
  affectedStructures: AffectedStructureDef[]
  focusTarget: {
    target: [number, number, number]
    cameraPos: [number, number, number]
  }
}

export interface DiseaseDefinition {
  id: string
  name: string
  category:
    | 'Cardiovascular'
    | 'Endocrino y metabólico'
    | 'Digestivo'
    | 'Respiratorio'
    | 'Oncología'
    | 'Neurológico'
    | 'Musculoesquelético'
    | 'Urinario'
  icd10: string
  summary: string
  officialDescription: string
  requiredLayers: AnatomyLayerId[]
  stages: [DiseaseStage, DiseaseStage, DiseaseStage, DiseaseStage]
}

export const DISEASE_CATEGORIES: Array<DiseaseDefinition['category']> = [
  'Cardiovascular',
  'Endocrino y metabólico',
  'Digestivo',
  'Respiratorio',
  'Oncología',
  'Neurológico',
  'Musculoesquelético',
  'Urinario',
]

export const DISEASES: DiseaseDefinition[] = [
  // =========================================================================
  // CARDIOVASCULAR
  // =========================================================================
  {
    id: 'cardiopatia-isquemica',
    name: 'Cardiopatía isquémica (aterosclerosis coronaria)',
    category: 'Cardiovascular',
    icd10: 'I25.1',
    summary:
      'Acumulación progresiva de placas de colesterol y calcio en las arterias coronarias que restringe el flujo sanguíneo al miocardio.',
    officialDescription:
      'Enfermedad aterosclerótica crónica de los vasos coronarios epicárdicos. La reducción progresiva de la luz arterial provoca isquemia miocárdica en esfuerzo (angina estable) y puede evolucionar a rotura de placa, trombosis coronaria aguda e infarto del ventrículo izquierdo.',
    requiredLayers: ['organs', 'arteries'],
    stages: [
      {
        minPct: 0,
        title: 'Estría grasa / estadio I',
        description: 'Depósito lipídico inicial en la íntima de la arteria coronaria izquierda sin estenosis crítica.',
        focusTarget: { target: [0.03, 1.29, 0.04], cameraPos: [0.22, 1.34, 0.65] },
        affectedStructures: [
          {
            label: 'Arteria coronaria izquierda',
            meshKeywords: ['left coronary', 'anterior interventricular'],
            color: '#facc15',
            emissive: '#ca8a04',
            markerPos: [0.045, 1.31, 0.055],
            markerRadius: 0.016,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Placa fibrolipídica / estadio II',
        description: 'Estrechamiento luminal moderado (~50%) en descendente anterior y circunfleja; isquemia de esfuerzo.',
        focusTarget: { target: [0.03, 1.29, 0.04], cameraPos: [0.2, 1.33, 0.6] },
        affectedStructures: [
          {
            label: 'Descendente anterior',
            meshKeywords: ['anterior interventricular', 'left coronary'],
            color: '#f97316',
            emissive: '#ea580c',
            markerPos: [0.055, 1.285, 0.058],
            markerRadius: 0.019,
          },
          {
            label: 'Arteria circunfleja',
            meshKeywords: ['circumflex artery'],
            color: '#fb923c',
            emissive: '#c2410c',
            markerPos: [0.072, 1.295, 0.02],
            markerRadius: 0.016,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Estenosis crítica / estadio III',
        description: 'Obstrucción severa (>75%) de coronarias derecha e izquierda con sufrimiento subendocárdico.',
        focusTarget: { target: [0.03, 1.28, 0.04], cameraPos: [0.18, 1.32, 0.56] },
        affectedStructures: [
          {
            label: 'Arterias coronarias',
            meshKeywords: ['coronary', 'anterior interventricular', 'circumflex'],
            color: '#ef4444',
            emissive: '#dc2626',
            markerPos: [0.05, 1.29, 0.056],
            markerRadius: 0.022,
          },
          {
            label: 'Ventrículo izquierdo',
            meshKeywords: ['left ventricle'],
            color: '#b91c1c',
            emissive: '#991b1b',
            markerPos: [0.048, 1.275, 0.045],
            markerRadius: 0.022,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Trombosis e infarto miocárdico / estadio IV',
        description: 'Oclusión coronaria completa con área necrótica en pared anterior del ventrículo izquierdo.',
        focusTarget: { target: [0.03, 1.28, 0.04], cameraPos: [0.16, 1.31, 0.54] },
        affectedStructures: [
          {
            label: 'Árbol coronario ocluido',
            meshKeywords: ['coronary', 'anterior interventricular', 'circumflex'],
            color: '#dc2626',
            emissive: '#ef4444',
            markerPos: [0.045, 1.295, 0.055],
            markerRadius: 0.025,
          },
          {
            label: 'Miocardio ventricular izq.',
            meshKeywords: ['left ventricle', 'right ventricle'],
            color: '#7f1d1d',
            emissive: '#dc2626',
            markerPos: [0.042, 1.27, 0.042],
            markerRadius: 0.028,
          },
        ],
      },
    ],
  },
  {
    id: 'hipertension-arterial',
    name: 'Hipertensión arterial',
    category: 'Cardiovascular',
    icd10: 'I10',
    summary:
      'Elevación sostenida de la presión arterial sistémica que genera sobrecarga de la aorta, hipertrofia ventricular izquierda y daño renal.',
    officialDescription:
      'Trastorno vascular sistémico crónico caracterizado por aumento persistente de la resistencia vascular periférica. Conduce a remodelado concéntrico del ventrículo izquierdo, rigidez del arco aórtico y nefroangioesclerosis hipertensiva progresiva.',
    requiredLayers: ['organs', 'arteries'],
    stages: [
      {
        minPct: 0,
        title: 'Vasoconstricción inicial / estadio I',
        description: 'Aumento del tono arterial en arco aórtico y grandes troncos arteriales.',
        focusTarget: { target: [0.02, 1.32, 0.02], cameraPos: [0.22, 1.36, 0.72] },
        affectedStructures: [
          {
            label: 'Arco aórtico',
            meshKeywords: ['aortic arch', 'thoracic aorta'],
            color: '#f59e0b',
            emissive: '#d97706',
            markerPos: [0.012, 1.376, 0.02],
            markerRadius: 0.018,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Sobrecarga sistólica / estadio II',
        description: 'Rigidez arterial sistémica e inicio de engrosamiento de la pared ventricular izquierda.',
        focusTarget: { target: [0.02, 1.31, 0.02], cameraPos: [0.2, 1.34, 0.68] },
        affectedStructures: [
          {
            label: 'Aorta torácica',
            meshKeywords: ['aortic arch', 'thoracic aorta', 'carotid'],
            color: '#f97316',
            emissive: '#ea580c',
            markerPos: [0.012, 1.37, 0.015],
            markerRadius: 0.02,
          },
          {
            label: 'Ventrículo izquierdo',
            meshKeywords: ['left ventricle'],
            color: '#e11d48',
            emissive: '#be123c',
            scaleBoost: 1.06,
            markerPos: [0.044, 1.28, 0.04],
            markerRadius: 0.021,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Hipertrofia ventricular / estadio III',
        description: 'Hipertrofia marcada del ventrículo izquierdo y compromiso de arterias renales.',
        focusTarget: { target: [0.02, 1.22, 0.02], cameraPos: [0.25, 1.26, 0.85] },
        affectedStructures: [
          {
            label: 'Ventrículo izquierdo hipertrofiado',
            meshKeywords: ['left ventricle'],
            color: '#dc2626',
            emissive: '#b91c1c',
            scaleBoost: 1.12,
            markerPos: [0.044, 1.28, 0.042],
            markerRadius: 0.025,
          },
          {
            label: 'Riñones (nefroesclerosis)',
            meshKeywords: ['kidney'],
            color: '#f97316',
            emissive: '#c2410c',
            markerPos: [0.062, 1.112, -0.018],
            markerRadius: 0.019,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Daño de órgano blanco / estadio IV',
        description: 'Compromiso multiorgánico severo: aorta, miocardio ventricular, vasculatura cerebral y riñones.',
        focusTarget: { target: [0.0, 1.28, 0.0], cameraPos: [0.2, 1.32, 0.95] },
        affectedStructures: [
          {
            label: 'Aorta y carótidas',
            meshKeywords: ['aortic arch', 'thoracic aorta', 'carotid'],
            color: '#ef4444',
            emissive: '#dc2626',
            markerPos: [0.012, 1.376, 0.01],
            markerRadius: 0.023,
          },
          {
            label: 'Miocardio ventricular',
            meshKeywords: ['left ventricle', 'right ventricle'],
            color: '#991b1b',
            emissive: '#ef4444',
            scaleBoost: 1.16,
            markerPos: [0.038, 1.28, 0.045],
            markerRadius: 0.026,
          },
          {
            label: 'Parénquima renal bilateral',
            meshKeywords: ['kidney'],
            color: '#ea580c',
            emissive: '#dc2626',
            markerPos: [-0.059, 1.094, -0.01],
            markerRadius: 0.021,
          },
        ],
      },
    ],
  },
  {
    id: 'insuficiencia-cardiaca',
    name: 'Insuficiencia cardíaca',
    category: 'Cardiovascular',
    icd10: 'I50.9',
    summary:
      'Incapacidad progresiva del corazón para bombear sangre suficiente, causando cardiomegalia y congestión pulmonar.',
    officialDescription:
      'Síndrome clínico complejo resultante de alteración estructural o funcional del llenado o eyección ventricular. Produce dilatación progresiva de cavidades cardíacas, aumento de presión venosa pulmonar y congestión bilateral en lóbulos pulmonares.',
    requiredLayers: ['organs'],
    stages: [
      {
        minPct: 0,
        title: 'Disfunción leve / clase NYHA I',
        description: 'Reducción incipiente de la fracción de eyección del ventrículo izquierdo sin congestión en reposo.',
        focusTarget: { target: [0.03, 1.28, 0.04], cameraPos: [0.18, 1.33, 0.65] },
        affectedStructures: [
          {
            label: 'Ventrículo izquierdo',
            meshKeywords: ['left ventricle'],
            color: '#f97316',
            emissive: '#c2410c',
            scaleBoost: 1.05,
            markerPos: [0.044, 1.28, 0.042],
            markerRadius: 0.02,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Remodelado ventricular / clase NYHA II',
        description: 'Dilatación de ventrículo y aurícula izquierdos con disnea de esfuerzo.',
        focusTarget: { target: [0.03, 1.28, 0.04], cameraPos: [0.16, 1.33, 0.64] },
        affectedStructures: [
          {
            label: 'Ventrículo y aurícula izq.',
            meshKeywords: ['left ventricle', 'left atrium'],
            color: '#ef4444',
            emissive: '#b91c1c',
            scaleBoost: 1.12,
            markerPos: [0.042, 1.285, 0.038],
            markerRadius: 0.023,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Congestión pulmonar / clase NYHA III',
        description: 'Cardiomegalia biventricular con edema intersticial en bases pulmonares.',
        focusTarget: { target: [0.01, 1.29, 0.02], cameraPos: [0.15, 1.34, 0.72] },
        affectedStructures: [
          {
            label: 'Corazón dilatado (cardiomegalia)',
            meshKeywords: ['left ventricle', 'right ventricle', 'left atrium', 'right atrium'],
            color: '#dc2626',
            emissive: '#ef4444',
            scaleBoost: 1.18,
            markerPos: [0.032, 1.285, 0.045],
            markerRadius: 0.026,
          },
          {
            label: 'Bases pulmonares congestivas',
            meshKeywords: ['inferior lobe of right lung', 'inferior lobe of left lung'],
            color: '#60a5fa',
            emissive: '#2563eb',
            markerPos: [-0.067, 1.255, 0.01],
            markerRadius: 0.024,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Insuficiencia descompensada / clase NYHA IV',
        description: 'Dilatación global severa con congestión pulmonar bilateral y hepatomegalia congestiva.',
        focusTarget: { target: [0.0, 1.25, 0.02], cameraPos: [0.14, 1.3, 0.78] },
        affectedStructures: [
          {
            label: 'Cavidades cardíacas globales',
            meshKeywords: ['ventricle', 'atrium'],
            color: '#991b1b',
            emissive: '#ef4444',
            scaleBoost: 1.22,
            markerPos: [0.03, 1.285, 0.046],
            markerRadius: 0.03,
          },
          {
            label: 'Pulmones congestivos',
            meshKeywords: ['lung'],
            color: '#3b82f6',
            emissive: '#1d4ed8',
            markerPos: [0.072, 1.26, 0.015],
            markerRadius: 0.026,
          },
          {
            label: 'Hígado congestivo',
            meshKeywords: ['liver'],
            color: '#9a3412',
            emissive: '#ea580c',
            scaleBoost: 1.08,
            markerPos: [-0.035, 1.175, 0.045],
            markerRadius: 0.022,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // ENDOCRINO Y METABÓLICO
  // =========================================================================
  {
    id: 'diabetes-tipo-2',
    name: 'Diabetes mellitus tipo 2',
    category: 'Endocrino y metabólico',
    icd10: 'E11.9',
    summary:
      'Resistencia a la insulina y disfunción pancreática con daño microvascular progresivo en riñones, arterias y nervios periféricos.',
    officialDescription:
      'Trastorno metabólico crónico caracterizado por hiperglucemia persistente secundaria a resistencia periférica a la insulina y declive de células beta del páncreas. La evolución sin control compromete la microcirculación renal, vascular y neuropática.',
    requiredLayers: ['organs', 'nerves'],
    stages: [
      {
        minPct: 0,
        title: 'Resistencia insulínica / estadio I',
        description: 'Sobrecarga secretora de células beta en el páncreas e inicio de esteatosis metabólica.',
        focusTarget: { target: [0.01, 1.12, 0.02], cameraPos: [0.18, 1.18, 0.65] },
        affectedStructures: [
          {
            label: 'Páncreas',
            meshKeywords: ['pancreas'],
            color: '#facc15',
            emissive: '#ca8a04',
            markerPos: [0.014, 1.116, 0.035],
            markerRadius: 0.02,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Hiperglucemia crónica / estadio II',
        description: 'Disfunción pancreática moderada acompañada de sobrecarga lipídica hepática.',
        focusTarget: { target: [0.0, 1.14, 0.02], cameraPos: [0.16, 1.2, 0.7] },
        affectedStructures: [
          {
            label: 'Páncreas endocrino',
            meshKeywords: ['pancreas'],
            color: '#f59e0b',
            emissive: '#d97706',
            markerPos: [0.014, 1.116, 0.035],
            markerRadius: 0.022,
          },
          {
            label: 'Hígado (resistencia hepática)',
            meshKeywords: ['liver'],
            color: '#eab308',
            emissive: '#a16207',
            markerPos: [-0.035, 1.175, 0.045],
            markerRadius: 0.022,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Microangiopatía / estadio III',
        description: 'Nefropatía diabética incipiente por hiperfiltración glomerular y daño microvascular.',
        focusTarget: { target: [0.0, 1.11, 0.0], cameraPos: [0.22, 1.18, 0.74] },
        affectedStructures: [
          {
            label: 'Páncreas agotado',
            meshKeywords: ['pancreas'],
            color: '#ea580c',
            emissive: '#c2410c',
            markerPos: [0.014, 1.116, 0.035],
            markerRadius: 0.022,
          },
          {
            label: 'Riñones (nefropatía)',
            meshKeywords: ['kidney'],
            color: '#f97316',
            emissive: '#ea580c',
            markerPos: [0.062, 1.112, -0.018],
            markerRadius: 0.022,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Complicaciones sistémicas / estadio IV',
        description: 'Compromiso simultáneo de páncreas, parénquima renal y neuropatía periférica distal.',
        focusTarget: { target: [0.0, 0.95, 0.0], cameraPos: [0.25, 1.05, 1.25] },
        affectedStructures: [
          {
            label: 'Páncreas',
            meshKeywords: ['pancreas'],
            color: '#dc2626',
            emissive: '#b91c1c',
            markerPos: [0.014, 1.116, 0.035],
            markerRadius: 0.022,
          },
          {
            label: 'Riñones bilaterales',
            meshKeywords: ['kidney'],
            color: '#ef4444',
            emissive: '#dc2626',
            markerPos: [-0.059, 1.094, -0.01],
            markerRadius: 0.023,
          },
          {
            label: 'Nervios periféricos (neuropatía)',
            meshKeywords: ['sciatic', 'tibial', 'fibular', 'nerve'],
            color: '#f43f5e',
            emissive: '#e11d48',
            markerPos: [0.085, 0.28, 0.01],
            markerRadius: 0.022,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // DIGESTIVO
  // =========================================================================
  {
    id: 'higado-graso-cirrosis',
    name: 'Hígado graso → cirrosis',
    category: 'Digestivo',
    icd10: 'K76.0 / K74.6',
    summary:
      'Progresión desde esteatosis hepática (acumulación de grasa) hacia esteatohepatitis, fibrosis y cirrosis nodular.',
    officialDescription:
      'Espectro evolutivo de la hepatopatía metabólica. Inicia con infiltración lipídica difusa del parénquima hepático (esteatosis), evoluciona a inflamación lobulillar (MASH) con fibrosis en puentes y culmina en cirrosis micronodular con hipertensión portal.',
    requiredLayers: ['organs'],
    stages: [
      {
        minPct: 0,
        title: 'Esteatosis simple / estadio I',
        description: 'Infiltración grasa leve-moderada del hígado; aspecto amarillento y leve hepatomegalia.',
        focusTarget: { target: [-0.02, 1.18, 0.03], cameraPos: [-0.18, 1.22, 0.65] },
        affectedStructures: [
          {
            label: 'Hígado (esteatosis lipídica)',
            meshKeywords: ['liver'],
            color: '#facc15',
            emissive: '#eab308',
            scaleBoost: 1.05,
            markerPos: [-0.035, 1.175, 0.055],
            markerRadius: 0.024,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Esteatohepatitis (MASH) / estadio II',
        description: 'Inflamación activa del parénquima hepático con aumento de volumen y estrés oxidativo.',
        focusTarget: { target: [-0.02, 1.18, 0.03], cameraPos: [-0.18, 1.22, 0.64] },
        affectedStructures: [
          {
            label: 'Segmentos hepáticos inflamados',
            meshKeywords: ['liver'],
            color: '#f59e0b',
            emissive: '#d97706',
            scaleBoost: 1.1,
            markerPos: [-0.04, 1.18, 0.055],
            markerRadius: 0.026,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Fibrosis hepática avanzada / estadio III',
        description: 'Depósito extenso de colágeno en el hígado y compromiso incipiente de bazo y vía biliar.',
        focusTarget: { target: [-0.01, 1.18, 0.02], cameraPos: [-0.16, 1.23, 0.68] },
        affectedStructures: [
          {
            label: 'Hígado fibrótico',
            meshKeywords: ['liver'],
            color: '#d97706',
            emissive: '#b45309',
            scaleBoost: 1.06,
            markerPos: [-0.038, 1.175, 0.055],
            markerRadius: 0.027,
          },
          {
            label: 'Vesícula y vía biliar',
            meshKeywords: ['gallbladder', 'bile duct'],
            color: '#eab308',
            emissive: '#a16207',
            markerPos: [-0.022, 1.12, 0.045],
            markerRadius: 0.015,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Cirrosis establecida / estadio IV',
        description: 'Parénquima hepático retraído y nodular con esplenomegalia secundaria a hipertensión portal.',
        focusTarget: { target: [0.0, 1.17, 0.02], cameraPos: [0.0, 1.24, 0.72] },
        affectedStructures: [
          {
            label: 'Hígado cirrótico nodular',
            meshKeywords: ['liver'],
            color: '#92400e',
            emissive: '#dc2626',
            scaleBoost: 0.94,
            markerPos: [-0.035, 1.175, 0.052],
            markerRadius: 0.028,
          },
          {
            label: 'Bazo (esplenomegalia portal)',
            meshKeywords: ['spleen'],
            color: '#dc2626',
            emissive: '#991b1b',
            scaleBoost: 1.18,
            markerPos: [0.088, 1.17, -0.02],
            markerRadius: 0.022,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // RESPIRATORIO
  // =========================================================================
  {
    id: 'epoc-enfisema',
    name: 'EPOC / enfisema pulmonar',
    category: 'Respiratorio',
    icd10: 'J44.9',
    summary:
      'Destrucción progresiva de las paredes alveolares e inflamación bronquial crónica que limita el flujo aéreo.',
    officialDescription:
      'Enfermedad pulmonar obstructiva crónica caracterizada por limitación persistente al flujo aéreo. Combina bronquitis crónica (inflamación de bronquios principales y segmentarios) con enfisema panacinar/centrolobulillar e hiperinsuflación pulmonar.',
    requiredLayers: ['organs'],
    stages: [
      {
        minPct: 0,
        title: 'Limitación leve / GOLD 1',
        description: 'Inflamación bronquial crónica en vía aérea principal y lóbulos pulmonares superiores.',
        focusTarget: { target: [0.0, 1.33, 0.01], cameraPos: [0.1, 1.38, 0.7] },
        affectedStructures: [
          {
            label: 'Tráquea y bronquios principales',
            meshKeywords: ['trachea', 'bronchus'],
            color: '#f59e0b',
            emissive: '#d97706',
            markerPos: [0.0, 1.39, 0.015],
            markerRadius: 0.018,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Enfisema moderado / GOLD 2',
        description: 'Pérdida de elasticidad en lóbulos superiores de ambos pulmones e inicio de atrapamiento aéreo.',
        focusTarget: { target: [0.0, 1.33, 0.01], cameraPos: [0.1, 1.37, 0.72] },
        affectedStructures: [
          {
            label: 'Árbol bronquial',
            meshKeywords: ['trachea', 'bronchus'],
            color: '#f97316',
            emissive: '#ea580c',
            markerPos: [0.0, 1.37, 0.015],
            markerRadius: 0.02,
          },
          {
            label: 'Lóbulos pulmonares superiores',
            meshKeywords: ['superior lobe of right lung', 'superior lobe of left lung'],
            color: '#cbd5e1',
            emissive: '#64748b',
            scaleBoost: 1.05,
            markerPos: [-0.063, 1.361, 0.04],
            markerRadius: 0.024,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Enfisema severo / GOLD 3',
        description: 'Hiperinsuflación marcada de ambos pulmones con destrucción alveolar extensa.',
        focusTarget: { target: [0.0, 1.31, 0.01], cameraPos: [0.08, 1.35, 0.75] },
        affectedStructures: [
          {
            label: 'Pulmón derecho e izquierdo',
            meshKeywords: ['lung'],
            color: '#94a3b8',
            emissive: '#f59e0b',
            scaleBoost: 1.09,
            markerPos: [0.066, 1.325, 0.04],
            markerRadius: 0.026,
          },
          {
            label: 'Bronquios segmentarios',
            meshKeywords: ['bronchus', 'trachea'],
            color: '#ea580c',
            emissive: '#dc2626',
            markerPos: [-0.055, 1.33, 0.02],
            markerRadius: 0.02,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Insuficiencia respiratoria / GOLD 4',
        description: 'Bullas enfisematosas bilaterales, hipoxemia crónica y sobrecarga del ventrículo derecho (cor pulmonale).',
        focusTarget: { target: [0.0, 1.3, 0.01], cameraPos: [0.08, 1.34, 0.76] },
        affectedStructures: [
          {
            label: 'Parénquima pulmonar bulloso',
            meshKeywords: ['lung'],
            color: '#64748b',
            emissive: '#ef4444',
            scaleBoost: 1.12,
            markerPos: [-0.065, 1.31, 0.04],
            markerRadius: 0.028,
          },
          {
            label: 'Corazón derecho (cor pulmonale)',
            meshKeywords: ['right ventricle', 'right atrium'],
            color: '#dc2626',
            emissive: '#b91c1c',
            scaleBoost: 1.1,
            markerPos: [0.02, 1.285, 0.05],
            markerRadius: 0.022,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // ONCOLOGÍA
  // =========================================================================
  {
    id: 'cancer-pulmon',
    name: 'Cáncer de pulmón con metástasis',
    category: 'Oncología',
    icd10: 'C34.9',
    summary:
      'Neoplasia maligna originada en el epitelio bronquial o lóbulo superior pulmonar con potencial diseminación mediastínica, hepática y cerebral.',
    officialDescription:
      'Carcinoma broncogénico de evolución progresiva. Se origina frecuentemente en el lóbulo superior derecho o región hiliar, invade el mediastino y pleura ipsilateral, y metastatiza por vía hematógena hacia hígado, cerebro y esqueleto axial.',
    requiredLayers: ['organs', 'skeleton'],
    stages: [
      {
        minPct: 0,
        title: 'Nódulo pulmonar / estadio I',
        description: 'Tumor primario localizado en lóbulo superior del pulmón derecho sin afectación ganglionar.',
        focusTarget: { target: [-0.06, 1.36, 0.01], cameraPos: [-0.18, 1.4, 0.6] },
        affectedStructures: [
          {
            label: 'Lóbulo superior pulmón der.',
            meshKeywords: ['superior lobe of right lung'],
            color: '#f43f5e',
            emissive: '#e11d48',
            markerPos: [-0.063, 1.361, 0.04],
            markerRadius: 0.022,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Invasión hiliar / estadio II',
        description: 'Extensión hacia bronquio principal derecho y lóbulo medio pulmonar.',
        focusTarget: { target: [-0.04, 1.33, 0.01], cameraPos: [-0.15, 1.37, 0.65] },
        affectedStructures: [
          {
            label: 'Pulmón derecho (sup. y medio)',
            meshKeywords: ['superior lobe of right lung', 'middle lobe of right lung'],
            color: '#e11d48',
            emissive: '#be123c',
            markerPos: [-0.063, 1.34, 0.04],
            markerRadius: 0.025,
          },
          {
            label: 'Bronquio derecho',
            meshKeywords: ['right main bronchus', 'right superior lobar bronchus'],
            color: '#fb7185',
            emissive: '#e11d48',
            markerPos: [-0.035, 1.345, 0.01],
            markerRadius: 0.017,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Extensión mediastínica / estadio III',
        description: 'Compromiso de todo el pulmón derecho, tráquea y extensión mediastínica.',
        focusTarget: { target: [-0.02, 1.31, 0.01], cameraPos: [-0.1, 1.36, 0.74] },
        affectedStructures: [
          {
            label: 'Pulmón derecho completo',
            meshKeywords: ['right lung'],
            color: '#be123c',
            emissive: '#f43f5e',
            markerPos: [-0.065, 1.32, 0.045],
            markerRadius: 0.028,
          },
          {
            label: 'Tráquea y mediastino',
            meshKeywords: ['trachea', 'thymus'],
            color: '#db2777',
            emissive: '#be185d',
            markerPos: [0.0, 1.38, 0.02],
            markerRadius: 0.02,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Metástasis a distancia / estadio IV',
        description: 'Diseminación secundaria hacia parénquima hepático y sistema nervioso central.',
        focusTarget: { target: [0.0, 1.35, 0.0], cameraPos: [0.12, 1.42, 1.05] },
        affectedStructures: [
          {
            label: 'Pulmón derecho (primario)',
            meshKeywords: ['right lung'],
            color: '#9f1239',
            emissive: '#f43f5e',
            markerPos: [-0.065, 1.34, 0.045],
            markerRadius: 0.028,
          },
          {
            label: 'Hígado (metástasis)',
            meshKeywords: ['liver'],
            color: '#c026d3',
            emissive: '#a21caf',
            markerPos: [-0.04, 1.175, 0.055],
            markerRadius: 0.024,
          },
          {
            label: 'Encéfalo (metástasis cerebral)',
            meshKeywords: ['frontal gyrus', 'parietal lobule'],
            color: '#e879f9',
            emissive: '#c026d3',
            markerPos: [0.036, 1.65, 0.015],
            markerRadius: 0.02,
          },
        ],
      },
    ],
  },
  {
    id: 'cancer-colorrectal',
    name: 'Cáncer colorrectal',
    category: 'Oncología',
    icd10: 'C18.9',
    summary:
      'Tumor que suele originarse en un pólipo del colon sigmoide y puede extenderse al resto del colon, hígado y pulmones.',
    officialDescription:
      'Adenocarcinoma colorrectal originado en la secuencia adenoma-carcinoma sobre la mucosa del colon sigmoide. En fases iniciales permanece confinado a la submucosa/muscular; posteriormente infiltra la serosa y ganglios mesentéricos, con diseminación hematógena vía porta hacia el hígado y posteriormente hacia los pulmones.',
    requiredLayers: ['organs'],
    stages: [
      {
        minPct: 0,
        title: 'Pólipo / estadio I',
        description: 'Lesión localizada en el colon sigmoide.',
        focusTarget: { target: [0.005, 0.88, -0.02], cameraPos: [0.08, 0.96, 0.62] },
        affectedStructures: [
          {
            label: 'Colon sigmoide',
            meshKeywords: ['sigmoid colon'],
            color: '#f43f5e',
            emissive: '#e11d48',
            markerPos: [0.015, 0.875, -0.015],
            markerRadius: 0.022,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Invasión transmural / estadio II',
        description: 'Crecimiento en pared del colon sigmoide con extensión al colon descendente.',
        focusTarget: { target: [0.02, 0.95, -0.01], cameraPos: [0.14, 1.02, 0.68] },
        affectedStructures: [
          {
            label: 'Colon sigmoide',
            meshKeywords: ['sigmoid colon'],
            color: '#e11d48',
            emissive: '#be123c',
            markerPos: [0.015, 0.875, -0.015],
            markerRadius: 0.025,
          },
          {
            label: 'Colon descendente',
            meshKeywords: ['descending colon'],
            color: '#fb7185',
            emissive: '#e11d48',
            markerPos: [0.072, 1.02, 0.005],
            markerRadius: 0.02,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Afectación regional y hepática / estadio III',
        description: 'Compromiso del colon transverso y aparición de lesiones metastásicas en hígado.',
        focusTarget: { target: [0.0, 1.04, 0.02], cameraPos: [0.12, 1.1, 0.82] },
        affectedStructures: [
          {
            label: 'Colon sigmoide y marco cólico',
            meshKeywords: ['sigmoid colon', 'descending colon', 'transverse colon'],
            color: '#be123c',
            emissive: '#f43f5e',
            markerPos: [0.015, 0.875, -0.015],
            markerRadius: 0.026,
          },
          {
            label: 'Hígado (metástasis hepática)',
            meshKeywords: ['liver'],
            color: '#c026d3',
            emissive: '#a21caf',
            markerPos: [-0.04, 1.175, 0.055],
            markerRadius: 0.024,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Metástasis sistémica / estadio IV',
        description: 'Diseminación avanzada desde colon sigmoide hacia parénquima hepático y ambos pulmones.',
        focusTarget: { target: [0.0, 1.12, 0.02], cameraPos: [0.12, 1.2, 1.02] },
        affectedStructures: [
          {
            label: 'Colon sigmoide y colon total',
            meshKeywords: ['colon'],
            color: '#9f1239',
            emissive: '#f43f5e',
            markerPos: [0.015, 0.875, -0.015],
            markerRadius: 0.026,
          },
          {
            label: 'Hígado',
            meshKeywords: ['liver'],
            color: '#a21caf',
            emissive: '#d946ef',
            markerPos: [-0.04, 1.175, 0.055],
            markerRadius: 0.026,
          },
          {
            label: 'Pulmones (metástasis)',
            meshKeywords: ['lung'],
            color: '#db2777',
            emissive: '#ec4899',
            markerPos: [-0.065, 1.32, 0.04],
            markerRadius: 0.024,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // NEUROLÓGICO
  // =========================================================================
  {
    id: 'acv-isquemico',
    name: 'Accidente cerebrovascular isquémico',
    category: 'Neurológico',
    icd10: 'I63.9',
    summary:
      'Interrupción súbita del flujo sanguíneo cerebral que provoca un núcleo de infarto y zona de penumbra en el hemisferio izquierdo.',
    officialDescription:
      'Evento cerebrovascular agudo producido por oclusión trombótica o embólica de la arteria cerebral media. Genera hipoperfusión focal en corteza frontal/parietal izquierda, edema citotóxico progresivo y déficit motor contralateral.',
    requiredLayers: ['organs', 'arteries'],
    stages: [
      {
        minPct: 0,
        title: 'Oclusión vascular aguda / fase hiperaguda',
        description: 'Émbolo en arteria cerebral/carótida interna con hipoperfusión inicial en lóbulo temporal.',
        focusTarget: { target: [0.02, 1.63, 0.01], cameraPos: [0.18, 1.66, 0.45] },
        affectedStructures: [
          {
            label: 'Territorio temporal izquierdo',
            meshKeywords: ['temporal gyrus.l', 'temporal pole.l'],
            color: '#f59e0b',
            emissive: '#d97706',
            markerPos: [0.042, 1.615, 0.012],
            markerRadius: 0.018,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Núcleo isquémico y penumbra / fase aguda',
        description: 'Isquemia establecida en circunvolución precentral y frontal inferior izquierda.',
        focusTarget: { target: [0.02, 1.64, 0.01], cameraPos: [0.18, 1.68, 0.44] },
        affectedStructures: [
          {
            label: 'Corteza motora y frontal izq.',
            meshKeywords: ['precentral gyrus.l', 'inferior frontal gyrus', 'middle frontal gyrus.l'],
            color: '#ef4444',
            emissive: '#dc2626',
            markerPos: [0.038, 1.655, 0.01],
            markerRadius: 0.022,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Extensión territorial / fase subaguda',
        description: 'Expansión del infarto hacia lóbulo parietal izquierdo con edema citotóxico.',
        focusTarget: { target: [0.02, 1.64, 0.01], cameraPos: [0.18, 1.68, 0.46] },
        affectedStructures: [
          {
            label: 'Hemisferio cerebral izq. (territorio ACM)',
            meshKeywords: ['precentral gyrus.l', 'postcentral gyrus.l', 'frontal gyrus.l', 'parietal lobule.l', 'temporal gyrus.l'],
            color: '#dc2626',
            emissive: '#ef4444',
            markerPos: [0.038, 1.655, 0.005],
            markerRadius: 0.026,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Infarto extenso + vía motora / secuela',
        description: 'Necrosis cortical amplia con compromiso de vías motoras descendentes contralaterales.',
        focusTarget: { target: [0.01, 1.63, 0.01], cameraPos: [0.18, 1.68, 0.5] },
        affectedStructures: [
          {
            label: 'Corteza frontoparietotemporal izq.',
            meshKeywords: ['gyrus.l', 'lobule.l', 'sulcus.l'],
            color: '#991b1b',
            emissive: '#ef4444',
            markerPos: [0.036, 1.65, 0.005],
            markerRadius: 0.028,
          },
          {
            label: 'Tronco encefálico / vía piramidal',
            meshKeywords: ['pons', 'midbrain'],
            color: '#f97316',
            emissive: '#ea580c',
            markerPos: [0.0, 1.565, 0.005],
            markerRadius: 0.016,
          },
        ],
      },
    ],
  },
  {
    id: 'alzheimer',
    name: 'Enfermedad de Alzheimer',
    category: 'Neurológico',
    icd10: 'G30.9',
    summary:
      'Neurodegeneración progresiva que inicia en el hipocampo y lóbulo temporal medial, avanzando hacia atrofia cortical difusa.',
    officialDescription:
      'Demencia neurodegenerativa caracterizada por acumulación de placas beta-amiloide y ovillos neurofibrilares de proteína tau. Causa pérdida neuronal progresiva en el giro parahipocampal, neocorteza temporal, parietal y frontal con reducción volumétrica cortical.',
    requiredLayers: ['organs'],
    stages: [
      {
        minPct: 0,
        title: 'Deterioro leve / estadio prodrómico',
        description: 'Afectación temprana del giro parahipocampal y polo temporal bilateral.',
        focusTarget: { target: [0.0, 1.61, 0.01], cameraPos: [0.22, 1.65, 0.45] },
        affectedStructures: [
          {
            label: 'Región parahipocampal y temporal medial',
            meshKeywords: ['parahippocampal', 'temporal pole'],
            color: '#a855f7',
            emissive: '#9333ea',
            markerPos: [0.036, 1.598, 0.015],
            markerRadius: 0.017,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Demencia leve / estadio II',
        description: 'Extensión hacia corteza temporal lateral y precúneo parietal.',
        focusTarget: { target: [0.0, 1.63, 0.0], cameraPos: [0.22, 1.68, 0.46] },
        affectedStructures: [
          {
            label: 'Lóbulos temporales bilaterales',
            meshKeywords: ['temporal', 'parahippocampal'],
            color: '#9333ea',
            emissive: '#7e22ce',
            scaleBoost: 0.96,
            markerPos: [-0.038, 1.61, 0.01],
            markerRadius: 0.02,
          },
          {
            label: 'Corteza parietal posterior',
            meshKeywords: ['precuneus', 'angular gyrus'],
            color: '#c084fc',
            emissive: '#9333ea',
            markerPos: [0.03, 1.66, -0.035],
            markerRadius: 0.019,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Demencia moderada / estadio III',
        description: 'Atrofia cortical temporoparietal y compromiso de corteza prefrontal.',
        focusTarget: { target: [0.0, 1.64, 0.0], cameraPos: [0.2, 1.69, 0.48] },
        affectedStructures: [
          {
            label: 'Corteza temporoparietal',
            meshKeywords: ['temporal', 'parietal', 'precuneus'],
            color: '#7e22ce',
            emissive: '#a855f7',
            scaleBoost: 0.93,
            markerPos: [0.036, 1.645, 0.0],
            markerRadius: 0.024,
          },
          {
            label: 'Lóbulos frontales',
            meshKeywords: ['frontal gyrus'],
            color: '#a855f7',
            emissive: '#6b21a8',
            scaleBoost: 0.95,
            markerPos: [0.025, 1.65, 0.045],
            markerRadius: 0.02,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Atrofia cortical global / estadio IV',
        description: 'Reducción volumétrica difusa de ambos hemisferios cerebrales y cuerpo calloso.',
        focusTarget: { target: [0.0, 1.64, 0.0], cameraPos: [0.18, 1.7, 0.5] },
        affectedStructures: [
          {
            label: 'Corteza cerebral difusa',
            meshKeywords: ['gyrus', 'lobule', 'corpus callosum', 'temporal'],
            color: '#6b21a8',
            emissive: '#a855f7',
            scaleBoost: 0.9,
            markerPos: [0.0, 1.66, 0.0],
            markerRadius: 0.028,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // MUSCULOESQUELÉTICO
  // =========================================================================
  {
    id: 'osteoporosis',
    name: 'Osteoporosis',
    category: 'Musculoesquelético',
    icd10: 'M81.0',
    summary:
      'Pérdida progresiva de densidad mineral ósea que debilita cuerpos vertebrales, cuello femoral y radio distal.',
    officialDescription:
      'Enfermedad esquelética sistémica caracterizada por masa ósea baja y deterioro microarquitectónico del tejido trabecular. Incrementa el riesgo de fracturas por fragilidad en columna toracolumbar, cadera (cuello del fémur) y muñeca.',
    requiredLayers: ['skeleton'],
    stages: [
      {
        minPct: 0,
        title: 'Osteopenia inicial / T-score -1.5',
        description: 'Disminución leve de densidad trabecular en vértebras lumbares L3–L5.',
        focusTarget: { target: [0.0, 1.03, -0.02], cameraPos: [0.22, 1.08, 0.72] },
        affectedStructures: [
          {
            label: 'Vértebras lumbares L3–L5',
            meshKeywords: ['vertebra l3', 'vertebra l4', 'vertebra l5'],
            color: '#fde047',
            emissive: '#ca8a04',
            markerPos: [0.0, 1.02, -0.02],
            markerRadius: 0.024,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Osteoporosis vertebral / T-score -2.5',
        description: 'Desmineralización marcada de columna toracolumbar con riesgo de aplastamiento vertebral.',
        focusTarget: { target: [0.0, 1.12, -0.03], cameraPos: [0.24, 1.16, 0.78] },
        affectedStructures: [
          {
            label: 'Columna lumbar y dorsal baja',
            meshKeywords: ['vertebra l', 'vertebra t10', 'vertebra t11', 'vertebra t12'],
            color: '#f59e0b',
            emissive: '#d97706',
            markerPos: [0.0, 1.08, -0.03],
            markerRadius: 0.026,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Compromiso de cadera / estadio III',
        description: 'Fragilidad severa en columna vertebral y ambos fémures proximales (cuello femoral).',
        focusTarget: { target: [0.0, 0.92, -0.01], cameraPos: [0.22, 1.02, 0.88] },
        affectedStructures: [
          {
            label: 'Columna toracolumbar',
            meshKeywords: ['vertebra'],
            color: '#f97316',
            emissive: '#ea580c',
            markerPos: [0.0, 1.08, -0.03],
            markerRadius: 0.026,
          },
          {
            label: 'Fémur proximal bilateral',
            meshKeywords: ['femur'],
            color: '#fbbf24',
            emissive: '#d97706',
            markerPos: [0.095, 0.84, -0.01],
            markerRadius: 0.024,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Osteoporosis grave / fractura por fragilidad',
        description: 'Desmineralización sistémica de columna, pelvis, fémur proximal y antebrazo distal.',
        focusTarget: { target: [0.0, 0.96, 0.0], cameraPos: [0.2, 1.05, 1.2] },
        affectedStructures: [
          {
            label: 'Columna y costillas',
            meshKeywords: ['vertebra', 'rib'],
            color: '#ef4444',
            emissive: '#dc2626',
            markerPos: [0.0, 1.14, -0.03],
            markerRadius: 0.028,
          },
          {
            label: 'Cadera y fémur',
            meshKeywords: ['femur', 'pelv', 'hip', 'ilium', 'sacrum'],
            color: '#f97316',
            emissive: '#ea580c',
            markerPos: [-0.095, 0.84, -0.01],
            markerRadius: 0.026,
          },
          {
            label: 'Radio distal',
            meshKeywords: ['radius'],
            color: '#f59e0b',
            emissive: '#d97706',
            markerPos: [0.26, 0.88, 0.02],
            markerRadius: 0.018,
          },
        ],
      },
    ],
  },
  {
    id: 'artrosis-rodilla',
    name: 'Artrosis de rodilla',
    category: 'Musculoesquelético',
    icd10: 'M17.9',
    summary:
      'Degeneración progresiva del cartílago articular de la rodilla con pinzamiento del espacio articular, osteofitos e inflamación sinovial.',
    officialDescription:
      'Gonartrosis degenerativa de carga. Comienza con reblandecimiento y fibrilación del cartílago femorotibial y rotuliano, evoluciona a pinzamiento del espacio articular, esclerosis subcondral, formación de osteofitos marginales y sinovitis dolorosa.',
    requiredLayers: ['skeleton'],
    stages: [
      {
        minPct: 0,
        title: 'Desgaste leve / Kellgren-Lawrence I',
        description: 'Fibrilación inicial del cartílago patelofemoral sin pinzamiento marcado.',
        focusTarget: { target: [0.08, 0.44, 0.0], cameraPos: [0.22, 0.5, 0.52] },
        affectedStructures: [
          {
            label: 'Rótula izquierda',
            meshKeywords: ['patella.l'],
            color: '#facc15',
            emissive: '#ca8a04',
            markerPos: [0.084, 0.444, 0.018],
            markerRadius: 0.02,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Pinzamiento moderado / grado II',
        description: 'Estrechamiento del compartimento medial y osteofitos incipientes en cóndilo femoral.',
        focusTarget: { target: [0.08, 0.44, 0.0], cameraPos: [0.2, 0.48, 0.48] },
        affectedStructures: [
          {
            label: 'Rótula y fémur distal izq.',
            meshKeywords: ['patella.l', 'femur.l'],
            color: '#f59e0b',
            emissive: '#d97706',
            markerPos: [0.084, 0.442, 0.015],
            markerRadius: 0.024,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Artrosis avanzada / grado III',
        description: 'Pérdida severa de cartílago femorotibial, esclerosis subcondral y derrame articular.',
        focusTarget: { target: [0.0, 0.44, 0.0], cameraPos: [0.16, 0.49, 0.55] },
        affectedStructures: [
          {
            label: 'Articulación rodilla izquierda',
            meshKeywords: ['patella.l', 'femur.l', 'tibia.l'],
            color: '#ef4444',
            emissive: '#dc2626',
            markerPos: [0.084, 0.435, 0.012],
            markerRadius: 0.028,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Gonartrosis severa bilateral / grado IV',
        description: 'Contacto hueso-hueso con osteofitos prominentes y sobrecarga compensatoria en rodilla derecha.',
        focusTarget: { target: [0.0, 0.44, 0.0], cameraPos: [0.08, 0.5, 0.62] },
        affectedStructures: [
          {
            label: 'Rodilla izquierda (severa)',
            meshKeywords: ['patella.l', 'femur.l', 'tibia.l'],
            color: '#dc2626',
            emissive: '#ef4444',
            markerPos: [0.084, 0.435, 0.015],
            markerRadius: 0.03,
          },
          {
            label: 'Rodilla derecha (compensatoria)',
            meshKeywords: ['patella.r', 'femur.r', 'tibia.r'],
            color: '#f97316',
            emissive: '#ea580c',
            markerPos: [-0.084, 0.44, 0.015],
            markerRadius: 0.024,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // URINARIO
  // =========================================================================
  {
    id: 'enfermedad-renal-cronica',
    name: 'Enfermedad renal crónica',
    category: 'Urinario',
    icd10: 'N18.9',
    summary:
      'Pérdida lenta e irreversible de la función filtradora de las nefronas con fibrosis progresiva y retracción del parénquima renal.',
    officialDescription:
      'Alteración estructural o funcional renal persistente por más de 3 meses. Evoluciona desde hiperfiltración e injuria glomerular temprana hasta esclerosis cortical, disminución del tamaño renal bilateral, retención urémica y compromiso vesical/cardiovascular asociado.',
    requiredLayers: ['organs'],
    stages: [
      {
        minPct: 0,
        title: 'Daño renal leve / estadio G1–G2',
        description: 'Microalbuminuria e inflamación glomerular inicial con volumen renal conservado.',
        focusTarget: { target: [0.0, 1.1, -0.01], cameraPos: [0.14, 1.15, -0.62] },
        affectedStructures: [
          {
            label: 'Riñón izquierdo y derecho',
            meshKeywords: ['kidney'],
            color: '#f59e0b',
            emissive: '#d97706',
            markerPos: [0.062, 1.112, -0.018],
            markerRadius: 0.02,
          },
        ],
      },
      {
        minPct: 25,
        title: 'Descenso moderado TFG / estadio G3',
        description: 'Fibrosis intersticial progresiva en ambos riñones y pelvis renal.',
        focusTarget: { target: [0.0, 1.1, -0.01], cameraPos: [0.1, 1.15, -0.62] },
        affectedStructures: [
          {
            label: 'Parénquima renal bilateral',
            meshKeywords: ['kidney', 'renal pelvis'],
            color: '#f97316',
            emissive: '#ea580c',
            scaleBoost: 0.94,
            markerPos: [-0.059, 1.094, -0.01],
            markerRadius: 0.022,
          },
        ],
      },
      {
        minPct: 50,
        title: 'Insuficiencia severa / estadio G4',
        description: 'Retracción cortical evidente de ambos riñones y alteración de uréteres.',
        focusTarget: { target: [0.0, 1.08, -0.01], cameraPos: [0.08, 1.14, -0.66] },
        affectedStructures: [
          {
            label: 'Riñones atróficos',
            meshKeywords: ['kidney', 'renal pelvis'],
            color: '#dc2626',
            emissive: '#b91c1c',
            scaleBoost: 0.86,
            markerPos: [0.062, 1.112, -0.018],
            markerRadius: 0.024,
          },
          {
            label: 'Uréteres',
            meshKeywords: ['ureter'],
            color: '#f59e0b',
            emissive: '#d97706',
            markerPos: [-0.04, 0.98, -0.01],
            markerRadius: 0.015,
          },
        ],
      },
      {
        minPct: 75,
        title: 'Falla renal terminal / estadio G5',
        description: 'Esclerosis y atrofia renal severa bilateral con repercusión en vejiga urinaria y sobrecarga cardiovascular.',
        focusTarget: { target: [0.0, 1.05, 0.0], cameraPos: [0.1, 1.15, -0.78] },
        affectedStructures: [
          {
            label: 'Riñones en atrofia terminal',
            meshKeywords: ['kidney', 'renal pelvis'],
            color: '#991b1b',
            emissive: '#ef4444',
            scaleBoost: 0.78,
            markerPos: [-0.059, 1.094, -0.01],
            markerRadius: 0.025,
          },
          {
            label: 'Uréteres y vejiga',
            meshKeywords: ['ureter', 'urinary bladder'],
            color: '#e11d48',
            emissive: '#be123c',
            markerPos: [0.0, 0.855, 0.02],
            markerRadius: 0.02,
          },
        ],
      },
    ],
  },
]

export function getDiseaseById(id: string | null | undefined): DiseaseDefinition | null {
  if (!id) return null
  return DISEASES.find(d => d.id === id) || null
}

export function getActiveStage(disease: DiseaseDefinition, progressPct: number): { stage: DiseaseStage; index: number } {
  let idx = 0
  for (let i = 0; i < disease.stages.length; i++) {
    if (progressPct >= disease.stages[i].minPct) idx = i
  }
  return { stage: disease.stages[idx], index: idx }
}
