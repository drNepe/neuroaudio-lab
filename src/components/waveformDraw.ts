import type { StimulusMode } from '../audio/types'

export interface WaveformViewParams {
  mode: StimulusMode
  carrierHz: number
  beatHz: number
  /** Seconds since playback start (only meaningful when active) */
  timeSec: number
  /** True only while Preview / Play is actually outputting audio */
  active: boolean
  /** Live samples from AnalyserNode while playing */
  liveL?: Float32Array
  liveR?: Float32Array
  sampleRate?: number
}

const COLORS = {
  bg: '#0e1418',
  grid: '#243038',
  l: '#3db8a0',
  r: '#6bb8c9',
  sum: '#8eb4ff',
  beat: '#e07070',
  label: '#6a8490',
}

/** Draw L/R scope + beat envelope (the pulsation you hear is mostly in Δf, not in each ear alone). */
export function drawWaveformCanvas(
  canvas: HTMLCanvasElement,
  params: WaveformViewParams,
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1
  if (canvas.clientWidth > 0) {
    const cw = Math.floor(canvas.clientWidth * dpr)
    const ch = Math.floor(canvas.clientHeight * dpr)
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
    }
  }

  const W = canvas.width
  const H = canvas.height

  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, W, H)

  const rowH = H / 3
  const cssW = canvas.clientWidth || W / dpr
  const beatLabel =
    params.mode === 'binaural'
      ? cssW < 360
        ? 'Δf env.'
        : 'Beat Δf (L+R env.)'
      : 'Envolvente'
  const rows = [
    { label: 'L', color: COLORS.l, y0: 0 },
    { label: 'R', color: COLORS.r, y0: rowH },
    {
      label: beatLabel,
      color: COLORS.beat,
      y0: rowH * 2,
    },
  ]

  for (const row of rows) {
    drawGrid(ctx, 0, row.y0, W, rowH)
    ctx.fillStyle = COLORS.label
    ctx.font = `${Math.max(9, Math.min(11, H * 0.042))}px "IBM Plex Mono", monospace`
    ctx.fillText(row.label, 8, row.y0 + 14)
  }

  if (!params.active) {
    drawIdleState(ctx, W, H)
    return
  }

  const { mode, carrierHz, beatHz, timeSec, liveL, liveR, sampleRate = 44100 } = params

  // Only real analyser samples while audio is active (no fake idle animation)
  const carrierWindowSec = 0.025
  drawCarrierRow(ctx, rows[0]!, W, rowH, timeSec, carrierHz, liveL, sampleRate, carrierWindowSec)
  drawCarrierRow(
    ctx,
    rows[1]!,
    W,
    rowH,
    timeSec,
    carrierHz + (mode === 'binaural' || mode === 'monaural' ? beatHz : 0),
    liveR,
    sampleRate,
    carrierWindowSec,
  )

  // Beat envelope clocked to playback time (synced with active audio)
  drawEnvelopeRow(ctx, rows[2]!, W, rowH, timeSec, params, 2.0)
}

function drawIdleState(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
): void {
  const rowH = h / 3
  for (let i = 0; i < 3; i++) {
    const mid = i * rowH + rowH / 2
    ctx.strokeStyle = '#1e2a32'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, mid)
    ctx.lineTo(w, mid)
    ctx.stroke()
  }
  ctx.fillStyle = COLORS.label
  ctx.globalAlpha = 0.9
  ctx.font = `${Math.max(9, h * 0.038)}px "IBM Plex Mono", monospace`
  ctx.textAlign = 'center'
  ctx.fillText('Sin audio — Preview / Play', w / 2, h - 10)
  ctx.globalAlpha = 1
  ctx.textAlign = 'left'
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.strokeStyle = COLORS.grid
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x, y + h / 2)
  ctx.lineTo(x + w, y + h / 2)
  ctx.stroke()
  ctx.strokeStyle = '#1a252c'
  for (let i = 1; i < 8; i++) {
    const gx = x + (w * i) / 8
    ctx.beginPath()
    ctx.moveTo(gx, y)
    ctx.lineTo(gx, y + h)
    ctx.stroke()
  }
}

function drawCarrierRow(
  ctx: CanvasRenderingContext2D,
  row: { label: string; color: string; y0: number },
  w: number,
  h: number,
  _timeSec: number,
  _freqHz: number,
  live: Float32Array | undefined,
  sampleRate: number,
  windowSec: number,
): void {
  const mid = row.y0 + h / 2
  const amp = h * 0.38

  ctx.strokeStyle = row.color
  ctx.lineWidth = 1.5

  // Flat line until live samples arrive (never invent motion without audio)
  if (!live || live.length === 0) {
    ctx.beginPath()
    ctx.moveTo(0, mid)
    ctx.lineTo(w, mid)
    ctx.stroke()
    return
  }

  const n = w
  const samplesToShow = Math.min(
    live.length,
    Math.max(32, Math.floor(sampleRate * windowSec)),
  )
  const startIdx = live.length - samplesToShow
  ctx.beginPath()
  for (let x = 0; x < n; x++) {
    const idx =
      startIdx + Math.floor((x / Math.max(1, n - 1)) * (samplesToShow - 1))
    const v = live[idx] ?? 0
    const y = mid - v * amp
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
}

function drawEnvelopeRow(
  ctx: CanvasRenderingContext2D,
  row: { label: string; color: string; y0: number },
  w: number,
  h: number,
  timeSec: number,
  params: WaveformViewParams,
  windowSec: number,
): void {
  const { mode, carrierHz, beatHz } = params
  const y0 = row.y0
  const mid = y0 + h / 2
  const amp = h * 0.42
  const tEnd = timeSec
  const tStart = tEnd - windowSec

  ctx.strokeStyle = COLORS.sum
  ctx.lineWidth = 1.2
  ctx.globalAlpha = 0.55
  ctx.beginPath()
  for (let x = 0; x < w; x++) {
    const t = tStart + (windowSec * x) / w
    const l = Math.sin(2 * Math.PI * carrierHz * t)
    const r =
      mode === 'binaural'
        ? Math.sin(2 * Math.PI * (carrierHz + beatHz) * t)
        : mode === 'monaural'
          ? Math.sin(2 * Math.PI * (carrierHz + beatHz) * t)
          : l
    let sum: number
    if (mode === 'isochronic') {
      const gate = 0.5 * (1 + Math.sin(2 * Math.PI * beatHz * t))
      sum = l * gate
    } else if (mode === 'monaural') {
      sum = 0.5 * (Math.sin(2 * Math.PI * carrierHz * t) + Math.sin(2 * Math.PI * (carrierHz + beatHz) * t))
    } else {
      sum = 0.5 * (l + r)
    }
    const y = mid - sum * amp
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.globalAlpha = 1

  // Beat-rate envelope (what pulses at Δf)
  ctx.strokeStyle = row.color
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let x = 0; x < w; x++) {
    const t = tStart + (windowSec * x) / w
    let env: number
    if (mode === 'isochronic') {
      env = 0.5 * (1 + Math.sin(2 * Math.PI * beatHz * t))
    } else {
      // |sum of two close sines| ≈ beat at Δf (monaural equivalent / perceptual cue)
      env = Math.abs(Math.cos(Math.PI * beatHz * t))
    }
    const y = mid - (env * 2 - 1) * amp * 0.85
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  ctx.fillStyle = COLORS.label
  ctx.font = `${Math.max(9, h * 0.12)}px "IBM Plex Mono", monospace`
  ctx.fillText(
    `${beatHz.toFixed(1)} Hz · ${windowSec}s ventana`,
    8,
    y0 + h - 6,
  )
}
