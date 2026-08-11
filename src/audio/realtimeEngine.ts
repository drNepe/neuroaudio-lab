import { AnalyserTap } from './analyserTap'
import { fillBrownNoise, fillPinkNoise } from './noise'
import {
  beatAtTime,
  dbToLinear,
  protocolDurationSec,
  type Protocol,
} from './types'

export interface EngineStatus {
  playing: boolean
  elapsedSec: number
  beatHz: number
  carrierHz: number
  fL: number
  fR: number
}

/**
 * Realtime stereo engine.
 * Graph: sources → (merger) → masterGain → destination
 *                              ↳ AnalyserTap (parallel, never on critical path)
 */
export class RealtimeEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private source: AudioBufferSourceNode | null = null
  private tap: AnalyserTap | null = null
  private startedAt = 0
  private protocol: Protocol | null = null
  private playing = false
  private durationSec = 0
  private liveMode: Protocol['mode'] = 'binaural'
  private masterVolume = 0.7

  async ensureContext(): Promise<AudioContext> {
    if (!this.ctx) {
      // Prefer device native rate; forced 44100 can fail on some outputs.
      try {
        this.ctx = new AudioContext()
      } catch {
        this.ctx = new AudioContext({ sampleRate: 44100 })
      }
      this.master = this.ctx.createGain()
      this.master.gain.value = this.masterVolume
      this.master.channelCount = 2
      this.master.channelCountMode = 'explicit'
      this.master.channelInterpretation = 'speakers'
      this.tap = new AnalyserTap(this.ctx)
      // Critical path only — tap must never sit between master and destination.
      this.master.connect(this.ctx.destination)
    }
    await this.resume()
    return this.ctx
  }

  async resume(): Promise<void> {
    if (!this.ctx) return
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume()
    }
  }

  setVolume(volume: number): void {
    this.masterVolume = Math.min(1, Math.max(0, volume))
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(
        this.masterVolume,
        this.ctx.currentTime,
        0.02,
      )
    }
  }

  /** Live stereo samples for oscilloscope (null if idle). */
  readAnalyser(): { left: Float32Array; right: Float32Array; sampleRate: number } | null {
    if (!this.tap || !this.playing) return null
    const { left, right } = this.tap.read()
    return { left, right, sampleRate: this.tap.sampleRate }
  }

  getLiveMode(): Protocol['mode'] {
    return this.liveMode
  }

  private attachTap(node: AudioNode): void {
    if (!this.tap) return
    this.tap.connectFrom(node)
  }

  getChannelCount(): number {
    return this.ctx?.destination.maxChannelCount ?? 2
  }

  getContextState(): AudioContextState | 'none' {
    return this.ctx?.state ?? 'none'
  }

  async playRendered(
    left: Float32Array,
    right: Float32Array,
    sampleRate: number,
    protocol: Protocol,
    volume = this.masterVolume,
  ): Promise<void> {
    const ctx = await this.ensureContext()
    this.stop()
    await this.resume()

    this.setVolume(volume)

    const buffer = ctx.createBuffer(2, left.length, sampleRate)
    buffer.copyToChannel(left, 0)
    buffer.copyToChannel(right, 1)

    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.connect(this.master!)
    this.attachTap(this.master!)
    src.onended = () => {
      if (this.source === src) {
        this.playing = false
        this.source = null
      }
    }
    src.start()
    this.source = src
    this.startedAt = ctx.currentTime
    this.protocol = protocol
    this.durationSec = left.length / sampleRate
    this.playing = true
    this.liveMode = protocol.mode
  }

  /** Quick live preview: fixed carrier/beat (no segment sweep). */
  async playLivePreview(opts: {
    mode: Protocol['mode']
    carrierHz: number
    beatHz: number
    noiseType: Protocol['noise']['type']
    noiseGainDb: number
    volume: number
  }): Promise<void> {
    const ctx = await this.ensureContext()
    this.stop()
    await this.resume()

    const merger = ctx.createChannelMerger(2)
    merger.channelInterpretation = 'speakers'
    const master = this.master!
    this.setVolume(opts.volume)

    // Short audible fade-in (anti-click) — still hearable within ~50 ms.
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    if (this.masterVolume <= 0) {
      master.gain.setValueAtTime(0, now)
    } else {
      master.gain.setValueAtTime(0.0001, now)
      master.gain.exponentialRampToValueAtTime(this.masterVolume, now + 0.05)
    }

    if (opts.mode === 'binaural') {
      const oscL = ctx.createOscillator()
      const oscR = ctx.createOscillator()
      const gL = ctx.createGain()
      const gR = ctx.createGain()
      gL.gain.value = 0.28
      gR.gain.value = 0.28
      oscL.type = 'sine'
      oscR.type = 'sine'
      oscL.frequency.value = opts.carrierHz
      oscR.frequency.value = opts.carrierHz + opts.beatHz
      oscL.connect(gL)
      oscR.connect(gR)
      gL.connect(merger, 0, 0)
      gR.connect(merger, 0, 1)
      oscL.start()
      oscR.start()
      this._liveNodes = [oscL, oscR, gL, gR, merger]
    } else if (opts.mode === 'monaural') {
      const oscA = ctx.createOscillator()
      const oscB = ctx.createOscillator()
      const g = ctx.createGain()
      g.gain.value = 0.14
      oscA.type = 'sine'
      oscB.type = 'sine'
      oscA.frequency.value = opts.carrierHz
      oscB.frequency.value = opts.carrierHz + opts.beatHz
      oscA.connect(g)
      oscB.connect(g)
      const gL = ctx.createGain()
      const gR = ctx.createGain()
      gL.gain.value = 1
      gR.gain.value = 1
      g.connect(gL)
      g.connect(gR)
      gL.connect(merger, 0, 0)
      gR.connect(merger, 0, 1)
      oscA.start()
      oscB.start()
      this._liveNodes = [oscA, oscB, g, gL, gR, merger]
    } else {
      // isochronic via AM: carrier * (0.5 + 0.5*sin(2π f_beat t))
      const carrier = ctx.createOscillator()
      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      const offset = ctx.createConstantSource()
      const amp = ctx.createGain()
      carrier.type = 'sine'
      lfo.type = 'sine'
      carrier.frequency.value = opts.carrierHz
      lfo.frequency.value = opts.beatHz
      lfoGain.gain.value = 0.5
      offset.offset.value = 0.5
      amp.gain.value = 0
      offset.connect(amp.gain)
      lfo.connect(lfoGain)
      lfoGain.connect(amp.gain)
      carrier.connect(amp)
      const outGain = ctx.createGain()
      outGain.gain.value = 0.28
      amp.connect(outGain)
      outGain.connect(merger, 0, 0)
      outGain.connect(merger, 0, 1)
      carrier.start()
      lfo.start()
      offset.start()
      this._liveNodes = [carrier, lfo, lfoGain, offset, amp, outGain, merger]
    }

    if (opts.noiseType !== 'none') {
      const noiseLen = Math.floor(ctx.sampleRate * 2)
      const noiseData = new Float32Array(noiseLen)
      if (opts.noiseType === 'pink') fillPinkNoise(noiseData)
      else fillBrownNoise(noiseData)
      const nb = ctx.createBuffer(1, noiseLen, ctx.sampleRate)
      nb.copyToChannel(noiseData, 0)
      const ns = ctx.createBufferSource()
      ns.buffer = nb
      ns.loop = true
      const ng = ctx.createGain()
      ng.gain.value = 0.28 * dbToLinear(opts.noiseGainDb)
      ns.connect(ng)
      ng.connect(merger, 0, 0)
      ng.connect(merger, 0, 1)
      ns.start()
      this._liveNodes.push(ns, ng)
    }

    merger.connect(master)
    this.attachTap(master)
    this.startedAt = ctx.currentTime
    this.protocol = {
      id: 'live-preview',
      name: 'Live preview',
      mode: opts.mode,
      sampleRate: ctx.sampleRate,
      carrierHz: opts.carrierHz,
      segments: [{ durationSec: 3600, beatHz: opts.beatHz }],
      fadeInSec: 0,
      fadeOutSec: 0,
      noise: { type: opts.noiseType, gainDb: opts.noiseGainDb },
      targetLevelDbfs: -14,
      requiresHeadphones: opts.mode === 'binaural',
      evidenceTier: 'stimulus-physics',
      notes: 'Preview en vivo',
    }
    this.durationSec = 3600
    this.playing = true
    this._liveBeat = opts.beatHz
    this._liveCarrier = opts.carrierHz
    this.liveMode = opts.mode
  }

  private _liveNodes: AudioNode[] = []
  private _liveBeat = 10
  private _liveCarrier = 400

  stop(): void {
    if (this.source) {
      try {
        this.source.stop()
      } catch {
        /* already stopped */
      }
      try {
        this.source.disconnect()
      } catch {
        /* ignore */
      }
      this.source = null
    }
    for (const node of this._liveNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          ;(node as OscillatorNode).stop()
        }
      } catch {
        /* ignore */
      }
      try {
        node.disconnect()
      } catch {
        /* ignore */
      }
    }
    this._liveNodes = []
    this.playing = false
    this.tap?.disconnect()
    // Restore master gain target after stop (preview may have ramped from near-zero).
    if (this.master && this.ctx) {
      const t = this.ctx.currentTime
      this.master.gain.cancelScheduledValues(t)
      this.master.gain.setValueAtTime(this.masterVolume, t)
    }
  }

  getStatus(): EngineStatus {
    const elapsed = this.ctx && this.playing ? this.ctx.currentTime - this.startedAt : 0
    const p = this.protocol
    const beat = p ? beatAtTime(p, elapsed) : this._liveBeat
    const carrier = p?.carrierHz ?? this._liveCarrier
    return {
      playing: this.playing && elapsed < this.durationSec,
      elapsedSec: Math.min(elapsed, this.durationSec),
      beatHz: beat,
      carrierHz: carrier,
      fL: carrier,
      fR: carrier + beat,
    }
  }

  isPlaying(): boolean {
    return this.getStatus().playing
  }

  totalDuration(): number {
    return this.durationSec > 0
      ? this.durationSec
      : this.protocol
        ? protocolDurationSec(this.protocol)
        : 0
  }
}
