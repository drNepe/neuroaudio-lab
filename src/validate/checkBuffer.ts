import { beatAtTime, type Protocol } from '../audio/types'

export interface ValidationIssue {
  level: 'error' | 'warn'
  code: string
  message: string
}

export interface ValidationReport {
  ok: boolean
  issues: ValidationIssue[]
  metrics: {
    peak: number
    peakDbfs: number
    fL_expected: number
    fR_expected: number
    fL_measured: number
    fR_measured: number
    delta_expected: number
    delta_measured: number
    corrLR: number
    maxAbsDiffLR: number
  }
}

/** Goertzel magnitude at exact frequency f (not rounded DFT bin). */
function goertzel(samples: Float32Array, sampleRate: number, freq: number): number {
  const n = samples.length
  const w = (2 * Math.PI * freq) / sampleRate
  const cosine = Math.cos(w)
  const coeff = 2 * cosine
  let s0 = 0
  let s1 = 0
  let s2 = 0
  for (let i = 0; i < n; i++) {
    s0 = samples[i]! + coeff * s1 - s2
    s2 = s1
    s1 = s0
  }
  const power = s1 * s1 + s2 * s2 - coeff * s1 * s2
  return Math.sqrt(Math.max(0, power)) / n
}

function peakAbs(a: Float32Array, b: Float32Array): number {
  let p = 0
  for (let i = 0; i < a.length; i++) {
    p = Math.max(p, Math.abs(a[i]!), Math.abs(b[i]!))
  }
  return p
}

function correlation(a: Float32Array, b: Float32Array): number {
  const n = Math.min(a.length, b.length)
  let sumA = 0, sumB = 0, sumAB = 0, sumA2 = 0, sumB2 = 0
  for (let i = 0; i < n; i++) {
    const x = a[i]!
    const y = b[i]!
    sumA += x
    sumB += y
    sumAB += x * y
    sumA2 += x * x
    sumB2 += y * y
  }
  const num = n * sumAB - sumA * sumB
  const den = Math.sqrt((n * sumA2 - sumA * sumA) * (n * sumB2 - sumB * sumB))
  return den < 1e-12 ? 0 : num / den
}

function maxAbsDiff(a: Float32Array, b: Float32Array): number {
  let m = 0
  for (let i = 0; i < a.length; i++) {
    m = Math.max(m, Math.abs(a[i]! - b[i]!))
  }
  return m
}

/**
 * Validate mid-session window (skip fades) against protocol expectations.
 */
export function validateStimulus(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  protocol: Protocol,
): ValidationReport {
  const n = left.length
  const durationSec = n / sampleRate

  // Analyze center 4s (or half if shorter), away from fades
  const winSec = Math.min(4, durationSec * 0.5)
  const startSec = Math.max(protocol.fadeInSec + 0.5, (durationSec - winSec) / 2)
  const start = Math.floor(startSec * sampleRate)
  const len = Math.max(1024, Math.floor(winSec * sampleRate))
  const end = Math.min(n, start + len)
  const tMid = startSec + winSec / 2

  return analyzeWindow(
    left.subarray(start, end),
    right.subarray(start, end),
    left,
    right,
    sampleRate,
    protocol,
    beatAtTime(protocol, tMid),
    { checkFades: true, durationSec, live: false },
  )
}

/** Live tap from AnalyserNode — short window, no fade checks. */
export function validateLiveSnapshot(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  protocol: Protocol,
  tSec: number,
): ValidationReport {
  const n = Math.min(left.length, right.length)
  if (n < 512) {
    return {
      ok: false,
      issues: [
        {
          level: 'warn',
          code: 'BUFFER_SHORT',
          message: 'Muestra insuficiente — esperando señal…',
        },
      ],
      metrics: emptyMetrics(protocol, beatAtTime(protocol, tSec)),
    }
  }
  const sl = left.subarray(0, n)
  const sr = right.subarray(0, n)
  const peak = peakAbs(sl, sr)
  if (peak < 1e-5) {
    return {
      ok: false,
      issues: [
        {
          level: 'warn',
          code: 'SILENCE',
          message: 'Señal muy baja o silencio',
        },
      ],
      metrics: { ...emptyMetrics(protocol, beatAtTime(protocol, tSec)), peak, peakDbfs: -120 },
    }
  }
  return analyzeWindow(
    sl,
    sr,
    sl,
    sr,
    sampleRate,
    protocol,
    beatAtTime(protocol, tSec),
    { checkFades: false, live: true },
  )
}

function emptyMetrics(protocol: Protocol, beat: number) {
  return {
    peak: 0,
    peakDbfs: -120,
    fL_expected: protocol.carrierHz,
    fR_expected: protocol.carrierHz + beat,
    fL_measured: 0,
    fR_measured: 0,
    delta_expected: beat,
    delta_measured: 0,
    corrLR: 0,
    maxAbsDiffLR: 0,
  }
}

function analyzeWindow(
  sl: Float32Array,
  sr: Float32Array,
  peakL: Float32Array,
  peakR: Float32Array,
  sampleRate: number,
  protocol: Protocol,
  beat: number,
  opts: { checkFades: boolean; durationSec?: number; live?: boolean },
): ValidationReport {
  const issues: ValidationIssue[] = []
  const fLexp = protocol.carrierHz
  const fRexp = protocol.carrierHz + beat
  const live = opts.live === true
  // Frequency resolution of this window (~ sr/N). Live taps are short.
  const freqRes = sampleRate / Math.max(1, sl.length)
  const canResolveBeat = beat >= freqRes * 2.5

  const peak = peakAbs(peakL, peakR)
  const peakDbfs = peak < 1e-12 ? -120 : 20 * Math.log10(peak)

  if (peak >= 1.0) {
    issues.push({
      level: 'error',
      code: 'CLIP',
      message: `Peak >= 1.0 (${peak.toFixed(4)}) — clipping`,
    })
  } else if (peakDbfs > -0.5) {
    issues.push({
      level: 'warn',
      code: 'LOW_HEADROOM',
      message: `Headroom bajo: peak ${peakDbfs.toFixed(2)} dBFS`,
    })
  }

  const magL_atL = goertzel(sl, sampleRate, fLexp)
  const magL_atR = goertzel(sl, sampleRate, fRexp)
  const magR_atR = goertzel(sr, sampleRate, fRexp)
  const magR_atL = goertzel(sr, sampleRate, fLexp)

  const searchHalf = live ? Math.max(2, freqRes) : 2
  const fLmeas = refinePeakFreq(sl, sampleRate, fLexp, searchHalf)
  const fRmeas = refinePeakFreq(sr, sampleRate, fRexp, searchHalf)
  const deltaMeas = fRmeas - fLmeas

  const corr = correlation(sl, sr)
  const diffLR = maxAbsDiff(sl, sr)

  if (protocol.mode === 'binaural') {
    // Dominance L@fL / R@fR needs beat ≫ spectral resolution; skip when unresolved.
    if (canResolveBeat) {
      const ratio = live ? 1.15 : 2
      if (magL_atL < magL_atR * ratio) {
        issues.push({
          level: 'error',
          code: 'BINAURAL_L',
          message: `Canal L no domina en ${fLexp} Hz (posible mezcla mono)`,
        })
      }
      if (magR_atR < magR_atL * ratio) {
        issues.push({
          level: 'error',
          code: 'BINAURAL_R',
          message: `Canal R no domina en ${fRexp} Hz`,
        })
      }
    } else if (live) {
      issues.push({
        level: 'warn',
        code: 'LIVE_RES',
        message: `Δf ${beat} Hz < resolución ~${freqRes.toFixed(1)} Hz — skip check L/R @ carrier`,
      })
    }

    if (Math.abs(corr) > 0.98) {
      issues.push({
        level: 'error',
        code: 'CHANNELS_IDENTICAL',
        message: 'L y R casi idénticos — no es binaural dicótico',
      })
    }

    const deltaTol = live ? Math.max(1.5, freqRes * 0.75) : 0.5
    if (Math.abs(deltaMeas - beat) > deltaTol) {
      issues.push({
        level: live ? 'warn' : 'error',
        code: 'DELTA_MISMATCH',
        message: `Δf medido ${deltaMeas.toFixed(3)} Hz ≠ esperado ${beat} Hz`,
      })
    }
  } else if (diffLR > 1e-4) {
    issues.push({
      level: 'error',
      code: 'LR_NOT_EQUAL',
      message: `L≠R en modo ${protocol.mode} (maxDiff=${diffLR.toExponential(2)})`,
    })
  }

  if (opts.checkFades && opts.durationSec != null) {
    const n = peakL.length
    const edge = Math.min(64, n)
    let edgeEnergy = 0
    for (let i = 0; i < edge; i++) {
      edgeEnergy += peakL[i]! ** 2 + peakR[i]! ** 2
      edgeEnergy += peakL[n - 1 - i]! ** 2 + peakR[n - 1 - i]! ** 2
    }
    if (
      protocol.fadeInSec > 0.05 &&
      protocol.fadeOutSec > 0.05 &&
      edgeEnergy / edge > 0.01
    ) {
      issues.push({
        level: 'warn',
        code: 'FADE_EDGE',
        message: 'Extremos con energía alta — revisar fades',
      })
    }
  }

  const ok = !issues.some((i) => i.level === 'error')
  return {
    ok,
    issues,
    metrics: {
      peak,
      peakDbfs,
      fL_expected: fLexp,
      fR_expected: fRexp,
      fL_measured: fLmeas,
      fR_measured: fRmeas,
      delta_expected: beat,
      delta_measured: deltaMeas,
      corrLR: corr,
      maxAbsDiffLR: diffLR,
    },
  }
}

function refinePeakFreq(
  samples: Float32Array,
  sampleRate: number,
  approxHz: number,
  halfWidthHz = 2,
): number {
  let bestF = approxHz
  let bestM = -1
  const step = Math.min(0.1, halfWidthHz / 20)
  for (let f = approxHz - halfWidthHz; f <= approxHz + halfWidthHz; f += step) {
    if (f <= 0) continue
    const m = goertzel(samples, sampleRate, f)
    if (m > bestM) {
      bestM = m
      bestF = f
    }
  }
  return bestF
}

export function formatReport(
  report: ValidationReport,
  opts?: { live?: boolean },
): string {
  const m = report.metrics
  const tag = opts?.live ? 'LIVE' : 'OFFLINE'
  const lines = [
    report.ok ? `VALIDATION ${tag}: PASS` : `VALIDATION ${tag}: FAIL`,
    `peak: ${m.peakDbfs.toFixed(2)} dBFS`,
    `fL: ${m.fL_expected.toFixed(2)} → ${m.fL_measured.toFixed(2)} Hz`,
    `fR: ${m.fR_expected.toFixed(2)} → ${m.fR_measured.toFixed(2)} Hz`,
    `Δf: ${m.delta_expected.toFixed(2)} → ${m.delta_measured.toFixed(2)} Hz`,
    `corr(L,R): ${m.corrLR.toFixed(4)}`,
  ]
  for (const issue of report.issues) {
    lines.push(`[${issue.level}] ${issue.code}: ${issue.message}`)
  }
  return lines.join('\n')
}
