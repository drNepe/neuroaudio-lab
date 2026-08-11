import { fillBrownNoise, fillPinkNoise } from './noise'
import {
  beatAtTime,
  dbToLinear,
  protocolDurationSec,
  type Protocol,
  type RenderOptions,
} from './types'

export interface RenderedStimulus {
  left: Float32Array
  right: Float32Array
  sampleRate: number
  protocol: Protocol
  durationSec: number
}

/**
 * Sample-accurate offline render (phase-continuous).
 * Shared math for offline render + validation — not Web Audio graph dependent.
 */
export function renderStimulus(
  protocol: Protocol,
  options: RenderOptions = {},
): RenderedStimulus {
  const sr = options.sampleRate ?? protocol.sampleRate
  const totalDur = protocolDurationSec(protocol)
  const durationSec = Math.min(totalDur, options.maxDurationSec ?? totalDur)
  const n = Math.max(1, Math.floor(durationSec * sr))

  const left = new Float32Array(n)
  const right = new Float32Array(n)

  let phaseL = 0
  let phaseR = 0
  let phaseGate = 0
  const twoPi = 2 * Math.PI

  const toneAmp = 0.22
  const noiseBuf = new Float32Array(n)
  if (protocol.noise.type === 'pink') fillPinkNoise(noiseBuf)
  else if (protocol.noise.type === 'brown') fillBrownNoise(noiseBuf)
  const noiseGain =
    protocol.noise.type === 'none' ? 0 : toneAmp * dbToLinear(protocol.noise.gainDb)

  for (let i = 0; i < n; i++) {
    const t = i / sr
    const beat = beatAtTime(protocol, t)
    const fL = protocol.carrierHz
    const fR = protocol.carrierHz + beat

    if (protocol.mode === 'binaural') {
      left[i] = toneAmp * Math.sin(phaseL)
      right[i] = toneAmp * Math.sin(phaseR)
      phaseL += (twoPi * fL) / sr
      phaseR += (twoPi * fR) / sr
    } else if (protocol.mode === 'monaural') {
      const sample =
        0.5 * toneAmp * (Math.sin(phaseL) + Math.sin(phaseR))
      left[i] = sample
      right[i] = sample
      phaseL += (twoPi * fL) / sr
      phaseR += (twoPi * fR) / sr
    } else {
      // isochronic: AM gate at beat rate
      const carrier = Math.sin(phaseL)
      const gate = 0.5 * (1 + Math.sin(phaseGate))
      const sample = toneAmp * carrier * gate
      left[i] = sample
      right[i] = sample
      phaseL += (twoPi * fL) / sr
      phaseGate += (twoPi * beat) / sr
    }

    if (phaseL > twoPi) phaseL -= twoPi
    if (phaseR > twoPi) phaseR -= twoPi
    if (phaseGate > twoPi) phaseGate -= twoPi

    if (noiseGain > 0) {
      left[i] += noiseBuf[i]! * noiseGain
      right[i] += noiseBuf[i]! * noiseGain
    }
  }

  applyFade(left, right, sr, protocol.fadeInSec, protocol.fadeOutSec, durationSec)
  normalizePeak(left, right, protocol.targetLevelDbfs)

  return { left, right, sampleRate: sr, protocol, durationSec }
}

function applyFade(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  fadeInSec: number,
  fadeOutSec: number,
  durationSec: number,
): void {
  const n = left.length
  const fadeInN = Math.min(n, Math.floor(Math.max(0, fadeInSec) * sr))
  const fadeOutN = Math.min(n, Math.floor(Math.max(0, fadeOutSec) * sr))
  // Don't let fades exceed duration
  const maxFade = Math.floor(durationSec * sr)
  const inN = Math.min(fadeInN, maxFade)
  const outN = Math.min(fadeOutN, maxFade)

  for (let i = 0; i < inN; i++) {
    const g = 0.5 * (1 - Math.cos((Math.PI * i) / Math.max(1, inN)))
    left[i]! *= g
    right[i]! *= g
  }
  for (let i = 0; i < outN; i++) {
    const idx = n - 1 - i
    const g = 0.5 * (1 - Math.cos((Math.PI * i) / Math.max(1, outN)))
    left[idx]! *= g
    right[idx]! *= g
  }
}

function normalizePeak(left: Float32Array, right: Float32Array, targetDbfs: number): void {
  let peak = 0
  for (let i = 0; i < left.length; i++) {
    peak = Math.max(peak, Math.abs(left[i]!), Math.abs(right[i]!))
  }
  if (peak < 1e-12) return
  const target = dbToLinear(targetDbfs)
  const scale = target / peak
  for (let i = 0; i < left.length; i++) {
    left[i]! *= scale
    right[i]! *= scale
  }
}
