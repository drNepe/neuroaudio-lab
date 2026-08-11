import type { Protocol, StimulusMode } from '../audio/types'

const base = {
  sampleRate: 44100,
  targetLevelDbfs: -14,
  requiresHeadphones: true,
  evidenceTier: 'stimulus-physics' as const,
}

export const PROTOCOL_CATALOG: Protocol[] = [
  {
    ...base,
    id: 'fixed-alpha-10-v1',
    name: 'Alfa 10 Hz · fijo (estudio)',
    mode: 'binaural',
    carrierHz: 400,
    segments: [{ durationSec: 1200, beatHz: 10 }],
    fadeInSec: 20,
    fadeOutSec: 20,
    noise: { type: 'none', gainDb: -96 },
    evidenceTier: 'neural-response',
    notes:
      'Formato simple comparable a protocolos experimentales: L=400 Hz, R=410 Hz. No garantiza relajación.',
  },
  {
    ...base,
    id: 'theta-6-fixed-v1',
    name: 'Theta 6 Hz · fijo',
    mode: 'binaural',
    carrierHz: 400,
    segments: [{ durationSec: 1200, beatHz: 6 }],
    fadeInSec: 20,
    fadeOutSec: 25,
    noise: { type: 'none', gainDb: -96 },
    evidenceTier: 'stimulus-physics',
    notes:
      'Beat 6 Hz (banda theta). Estímulo dicótico reproducible; efectos subjetivos variables. Puede causar somnolencia.',
  },
  {
    ...base,
    id: 'gamma-40-assr-v1',
    name: 'Gamma 40 Hz · ASSR (isochronic)',
    mode: 'isochronic',
    carrierHz: 400,
    segments: [{ durationSec: 600, beatHz: 40 }],
    fadeInSec: 10,
    fadeOutSec: 10,
    noise: { type: 'none', gainDb: -96 },
    requiresHeadphones: false,
    evidenceTier: 'neural-response',
    notes:
      'Modulación AM a 40 Hz (tasa clásica en estudios ASSR). No es binaural: Δf>30 Hz no se percibe bien como beat dicótico.',
  },
  {
    ...base,
    id: 'alpha-relax-v1',
    name: 'Alfa · barrido progresivo',
    mode: 'binaural',
    carrierHz: 400,
    segments: [
      { durationSec: 300, beatHz: 14 },
      { durationSec: 300, beatHz: 12 },
      { durationSec: 600, beatHz: 10 },
      { durationSec: 600, beatHz: 8 },
    ],
    fadeInSec: 30,
    fadeOutSec: 30,
    noise: { type: 'pink', gainDb: -18 },
    notes:
      'Barrido hacia alfa. Efectos subjetivos no garantizados. Comparar con control de solo ruido rosa.',
  },
  {
    ...base,
    id: 'theta-meditate-v1',
    name: 'Theta · barrido a 6 Hz',
    mode: 'binaural',
    carrierHz: 400,
    segments: [
      { durationSec: 300, beatHz: 10 },
      { durationSec: 300, beatHz: 8 },
      { durationSec: 900, beatHz: 6 },
    ],
    fadeInSec: 30,
    fadeOutSec: 45,
    noise: { type: 'brown', gainDb: -20 },
    notes:
      'Asociado en literatura a theta; no equivale a meditación automática.',
  },
  {
    ...base,
    id: 'beta-focus-v1',
    name: 'Beta baja · alerta',
    mode: 'binaural',
    carrierHz: 400,
    segments: [
      { durationSec: 300, beatHz: 18 },
      { durationSec: 600, beatHz: 16 },
      { durationSec: 600, beatHz: 14 },
    ],
    fadeInSec: 15,
    fadeOutSec: 20,
    noise: { type: 'pink', gainDb: -22 },
    notes:
      'No promete mejora de productividad. Condición de contraste frente a alfa/theta.',
  },
]

/** One-click recommended starters (study-aligned, honest labels). */
export interface RecommendedPreset {
  id: string
  title: string
  blurb: string
  protocolId: string
  mode: StimulusMode
  beatHz: number
  carrierHz: number
  badge: string
}

export const DEFAULT_RECOMMENDED_PRESET_ID = 'rec-alpha-10'

export const RECOMMENDED_PRESETS: RecommendedPreset[] = [
  {
    id: 'rec-theta-6',
    title: 'Theta 6 Hz',
    blurb: 'Binaural 400/406 Hz',
    protocolId: 'theta-6-fixed-v1',
    mode: 'binaural',
    beatHz: 6,
    carrierHz: 400,
    badge: 'Recomendado',
  },
  {
    id: 'rec-alpha-10',
    title: 'Alfa 10 Hz',
    blurb: 'Binaural 400/410 Hz',
    protocolId: 'fixed-alpha-10-v1',
    mode: 'binaural',
    beatHz: 10,
    carrierHz: 400,
    badge: 'Recomendado',
  },
  {
    id: 'rec-gamma-40',
    title: 'Gamma 40 Hz',
    blurb: 'Isochronic AM @ 40 Hz — tasa ASSR frecuente en EEG.',
    protocolId: 'gamma-40-assr-v1',
    mode: 'isochronic',
    beatHz: 40,
    carrierHz: 400,
    badge: 'ASSR',
  },
]

export function getDefaultRecommendedPreset(): RecommendedPreset {
  return (
    RECOMMENDED_PRESETS.find((p) => p.id === DEFAULT_RECOMMENDED_PRESET_ID) ??
    RECOMMENDED_PRESETS[0]!
  )
}

export function findMatchingRecommendedPreset(opts: {
  protocolId: string
  mode: StimulusMode
  carrierHz: number
  beatHz: number
  beatOverride: number | null
}): RecommendedPreset | null {
  if (opts.beatOverride != null) return null
  return (
    RECOMMENDED_PRESETS.find(
      (rec) =>
        rec.protocolId === opts.protocolId &&
        rec.mode === opts.mode &&
        rec.carrierHz === opts.carrierHz &&
        Math.abs(rec.beatHz - opts.beatHz) < 0.001,
    ) ?? null
  )
}

export function withMode(protocol: Protocol, mode: StimulusMode): Protocol {
  return {
    ...protocol,
    mode,
    requiresHeadphones: mode === 'binaural',
    id: `${protocol.id.replace(/-(binaural|monaural|isochronic)$/, '')}-${mode}`,
  }
}

export function cloneProtocol(p: Protocol): Protocol {
  return {
    ...p,
    segments: p.segments.map((s) => ({ ...s })),
    noise: { ...p.noise },
  }
}
