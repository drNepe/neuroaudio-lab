export type StimulusMode = 'binaural' | 'monaural' | 'isochronic'
export type NoiseType = 'none' | 'pink' | 'brown'
export type EvidenceTier =
  | 'stimulus-physics'
  | 'neural-response'
  | 'behavioral-mixed'
  | 'unsupported-claim'

export interface ProtocolSegment {
  durationSec: number
  beatHz: number
}

export interface NoiseConfig {
  type: NoiseType
  gainDb: number
}

export interface Protocol {
  id: string
  name: string
  mode: StimulusMode
  sampleRate: number
  carrierHz: number
  segments: ProtocolSegment[]
  fadeInSec: number
  fadeOutSec: number
  noise: NoiseConfig
  targetLevelDbfs: number
  requiresHeadphones: boolean
  evidenceTier: EvidenceTier
  notes: string
}

export interface RenderOptions {
  /** Cap total render length for quick tests (seconds). */
  maxDurationSec?: number
  sampleRate?: number
}

export function protocolDurationSec(p: Protocol): number {
  return p.segments.reduce((sum, s) => sum + s.durationSec, 0)
}

/** Offline render length for Validate / Play pre-check (auto from protocol, cap 120 s). */
export function validateRenderDurationSec(p: Protocol): number {
  return Math.min(protocolDurationSec(p), 120)
}

export function beatAtTime(p: Protocol, tSec: number): number {
  let acc = 0
  for (const seg of p.segments) {
    if (tSec < acc + seg.durationSec) return seg.beatHz
    acc += seg.durationSec
  }
  return p.segments[p.segments.length - 1]?.beatHz ?? 10
}

export function dbToLinear(db: number): number {
  return 10 ** (db / 20)
}
