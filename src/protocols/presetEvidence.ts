import type { StimulusMode } from '../audio/types'

export interface EvidenceReference {
  /** Short citation */
  cite: string
  /** What it actually supports */
  contribution: string
  /** DOI or stable URL when available */
  url?: string
}

export interface PresetEvidence {
  presetId: string
  title: string
  subtitle: string
  stimulus: {
    mode: StimulusMode
    carrierHz: number
    beatHz: number
    leftHz: number | null
    rightHz: number | null
    headphonesRequired: boolean
    formula: string
  }
  /** What is solidly established */
  established: string[]
  /** What is hypothesized / mixed */
  limits: string[]
  /** Explicit non-claims */
  doesNotClaim: string[]
  evidenceTier: 'stimulus-physics' | 'neural-response' | 'behavioral-mixed'
  references: EvidenceReference[]
}

/** Real literature anchors for the three recommended presets. */
export const PRESET_EVIDENCE: Record<string, PresetEvidence> = {
  'rec-alpha-10': {
    presetId: 'rec-alpha-10',
    title: 'Alfa 10 Hz · binaural',
    subtitle: 'Estímulo dicótico clásico: L = 400 Hz, R = 410 Hz',
    stimulus: {
      mode: 'binaural',
      carrierHz: 400,
      beatHz: 10,
      leftHz: 400,
      rightHz: 410,
      headphonesRequired: true,
      formula: 'fL = 400 Hz · fR = 410 Hz · Δf = |fR − fL| = 10 Hz',
    },
    established: [
      'El binaural beat es un percepto real: dos tonos cercanos presentados por separado a cada oído generan la sensación de un “latido” a la diferencia de frecuencia (Oster, 1973; tradición desde Dove, 1839).',
      'La percepción del beat binaural es mejor con carriers en torno a ~400–500 Hz y Δf por debajo de ~30 Hz (Licklider et al., 1950; Perrott & Nelson, 1969).',
      'Bajo EEG/MEG, estímulos de este tipo pueden elicitar FFR al carrier y ASSR a la frecuencia del beat en condiciones controladas (p. ej. Orozco Perez et al., 2020).',
      '10 Hz cae en la banda EEG alfa (≈8–12 Hz), usada como etiqueta de estímulo — no como interruptor de estado mental.',
    ],
    limits: [
      'La hipótesis de “brainwave entrainment” conductual (relajación/atención garantizada) tiene resultados inconsistentes entre estudios (Ingendoh, Posny & Heine, PLOS One, 2023).',
      'Un ASSR/FFR medible ≠ “estás en alfa” ni meditación inducida.',
      'Respuesta interpersonal muy variable; auriculares son obligatorios o el estímulo se invalida por crosstalk.',
    ],
    doesNotClaim: [
      'No “pone el cerebro en alfa” de forma fiable.',
      'No es terapia médica ni tratamiento de ansiedad.',
      'No usa 432 Hz ni frecuencias “sagradas”.',
    ],
    evidenceTier: 'neural-response',
    references: [
      {
        cite: 'Oster G. (1973). Auditory beats in the brain. Scientific American, 229(4), 94–102.',
        contribution: 'Síntesis moderna del fenómeno binaural y su interés neural.',
        url: 'https://doi.org/10.1038/scientificamerican1073-94',
      },
      {
        cite: 'Licklider J. C. R., Webster J. C., & Hedlun J. M. (1950). On the frequency limits of binaural beats. JASA.',
        contribution: 'Límites de percepción del beat; carriers bajos favorecen el percepto.',
      },
      {
        cite: 'Perrott D. R. & Nelson M. A. (1969). Limits for the detection of binaural beats. JASA.',
        contribution: 'Umbrales de Δf; por encima de ~30 Hz suelen oírse dos tonos.',
      },
      {
        cite: 'Orozco Perez H. R. et al. (2020). Binaural Beats through the Auditory Pathway… eNeuro, 7(2).',
        contribution: 'FFR al carrier (~400 Hz) y ASSR al beat; control monaural; sin efecto de humor en ese protocolo.',
        url: 'https://doi.org/10.1523/ENEURO.0232-19.2020',
      },
      {
        cite: 'Ingendoh R. M., Posny E. S., & Heine A. (2023). Binaural beats to entrain the brain? PLOS ONE, 18(5), e0286023.',
        contribution: 'Revisión sistemática: evidencia de entrainment EEG inconsistente; alta heterogeneidad metodológica.',
        url: 'https://doi.org/10.1371/journal.pone.0286023',
      },
    ],
  },

  'rec-theta-6': {
    presetId: 'rec-theta-6',
    title: 'Theta 6 Hz · binaural',
    subtitle: 'Estímulo dicótico: L = 400 Hz, R = 406 Hz',
    stimulus: {
      mode: 'binaural',
      carrierHz: 400,
      beatHz: 6,
      leftHz: 400,
      rightHz: 406,
      headphonesRequired: true,
      formula: 'fL = 400 Hz · fR = 406 Hz · Δf = 6 Hz',
    },
    established: [
      'Misma física que el preset alfa: el beat de 6 Hz no es un tono de 6 Hz en el archivo, sino la diferencia interaural.',
      '6 Hz está en la banda EEG theta (≈4–8 Hz). Estudios han explorado beats en delta/theta con respuestas neurales (p. ej. Karino et al.; Pratt et al., 2009 sobre ilusión binaural a 3 y 6 Hz).',
      'Carrier ~400 Hz sigue el rango donde el percepto binaural suele ser más claro.',
      'Puede percibirse como pulsación lenta o, a Δf muy bajos, sensación de “rotación” intra-craneal (descripciones clásicas de percepción del beat).',
    ],
    limits: [
      'No hay evidencia sólida de que 6 Hz binaural “induzca meditación” de forma fiable en la población general.',
      'La revisión PLOS One 2023 aplica también aquí: efectos EEG/conductuales mixtos.',
      'Riesgo práctico: somnolencia en algunas personas — no usar al conducir.',
    ],
    doesNotClaim: [
      'No garantiza estado meditativo, creatividad ni “theta profundo”.',
      'No es equivalente a práctica de meditación con respiración/atención.',
      'No es dispositivo médico.',
    ],
    evidenceTier: 'stimulus-physics',
    references: [
      {
        cite: 'Oster G. (1973). Auditory beats in the brain. Scientific American.',
        contribution: 'Marco del percepto binaural a bajas diferencias de frecuencia.',
        url: 'https://doi.org/10.1038/scientificamerican1073-94',
      },
      {
        cite: 'Pratt H. et al. (2009). Cortical evoked potentials to an auditory illusion: binaural beats. Clin Neurophysiol.',
        contribution: 'Potenciales corticales a ilusión binaural (incl. 3 y 6 Hz) con bases ~250/1000 Hz.',
        url: 'https://doi.org/10.1016/j.clinph.2009.06.014',
      },
      {
        cite: 'Karino S. et al. — trabajos sobre ASSR/binaural en bandas delta/theta (literatura MEG/EEG).',
        contribution: 'Apoyo a respuestas neurales a beats de baja frecuencia; no prueba efectos subjetivos universales.',
      },
      {
        cite: 'Orozco Perez et al. (2020). eNeuro.',
        contribution: 'FFR/ASSR con carrier ~400 Hz; útil como referencia de parámetros de estímulo.',
        url: 'https://doi.org/10.1523/ENEURO.0232-19.2020',
      },
      {
        cite: 'Ingendoh et al. (2023). PLOS ONE.',
        contribution: 'Cautela: no asumir entrainment conductual a partir del estímulo solo.',
        url: 'https://doi.org/10.1371/journal.pone.0286023',
      },
    ],
  },

  'rec-gamma-40': {
    presetId: 'rec-gamma-40',
    title: 'Gamma 40 Hz · isochronic (ASSR)',
    subtitle: 'Tono 400 Hz con AM / gate a 40 Hz — no es binaural',
    stimulus: {
      mode: 'isochronic',
      carrierHz: 400,
      beatHz: 40,
      leftHz: null,
      rightHz: null,
      headphonesRequired: false,
      formula: 'x(t) = sin(2π·400·t) · g(t)  con g a 40 Hz (AM suave)',
    },
    established: [
      '40 Hz es una tasa clásica para estudiar ASSR (auditory steady-state response) en EEG/MEG: la corteza puede mostrar actividad estabilizada a esa tasa de modulación (literatura ASSR; p. ej. Picton et al.; Schwarz & Taylor sobre beats/ASSR).',
      'A 40 Hz, un “binaural beat” (Δf = 40) está fuera del rango típico de percepción clara del beat dicótico (~≤30 Hz); por eso este lab usa isochronic/AM, donde la ritmicidad está en la onda física.',
      'Los monaural/isochronic beats suelen producir ASSR más robustos que los binaurales en varias comparaciones (p. ej. hallazgos de Orozco Perez et al. 2020: monaural entrains cortex más fuerte que binaural).',
      'L = R: no requiere aislamiento dicótico estricto (auriculares opcionales).',
    ],
    limits: [
      'ASSR a 40 Hz es un marcador electrofisiológico de seguimiento al estímulo — no implica mejora cognitiva, memoria o “gamma consciousness”.',
      'El sonido puede resultar agudo/pulsante; usar volumen moderado.',
      'Evidencia conductual de beneficios cotidianos: no establecida como claim de producto.',
    ],
    doesNotClaim: [
      'No “activa gamma” como estado místico.',
      'No trata Alzheimer ni otras enfermedades (investigaciones clínicas son otro dominio, con controles estrictos).',
      'No es un binaural 400/440 Hz disfrazado.',
    ],
    evidenceTier: 'neural-response',
    references: [
      {
        cite: 'Picton T. W. et al. — revisiones clásicas de ASSR (auditory steady-state responses).',
        contribution: 'Marco de ASSR a tasas de modulación (incl. ~40 Hz) en audiología/neurofisiología.',
      },
      {
        cite: 'Schwarz D. W. F. & Taylor P. (2005). Human auditory steady state responses to binaural and monaural beats. Clin Neurophysiol.',
        contribution: 'ASSR a beats; binaural 40 Hz más débil/limitado vs beats acústicos.',
        url: 'https://doi.org/10.1016/j.clinph.2004.09.014',
      },
      {
        cite: 'Orozco Perez et al. (2020). eNeuro.',
        contribution: 'Comparación binaural vs monaural: ambos FFR/ASSR; monaural suele entrain cortex más; binaural puede modular conectividad.',
        url: 'https://doi.org/10.1523/ENEURO.0232-19.2020',
      },
      {
        cite: 'Ingendoh et al. (2023). PLOS ONE.',
        contribution: 'Contexto: no extrapolar de ASSR a efectos psicológicos garantizados.',
        url: 'https://doi.org/10.1371/journal.pone.0286023',
      },
    ],
  },
}

export function getPresetEvidence(presetId: string): PresetEvidence | null {
  return PRESET_EVIDENCE[presetId] ?? null
}
