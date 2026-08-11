/** Stereo tap from Web Audio graph for live oscilloscope. */

export class AnalyserTap {
  private ctx: AudioContext
  private splitter: ChannelSplitterNode
  private analyserL: AnalyserNode
  private analyserR: AnalyserNode
  private bufL: Float32Array
  private bufR: Float32Array
  /** Upstream node currently feeding the splitter (parallel tap only). */
  private input: AudioNode | null = null

  /** 16384 ≈ 2.7 Hz/bin @ 44.1 kHz — needed to resolve Δf ~6 Hz in live Validate. */
  constructor(ctx: AudioContext, fftSize = 16384) {
    this.ctx = ctx
    this.splitter = ctx.createChannelSplitter(2)
    this.analyserL = ctx.createAnalyser()
    this.analyserR = ctx.createAnalyser()
    this.analyserL.fftSize = fftSize
    this.analyserR.fftSize = fftSize
    this.analyserL.smoothingTimeConstant = 0.35
    this.analyserR.smoothingTimeConstant = 0.35
    // Keep splitter → analysers permanently wired.
    this.splitter.connect(this.analyserL, 0)
    this.splitter.connect(this.analyserR, 1)
    this.bufL = new Float32Array(this.analyserL.fftSize)
    this.bufR = new Float32Array(this.analyserR.fftSize)
  }

  /**
   * Connect stereo node output into the tap (parallel).
   * Does not sit on the master→destination path and must never mute audio.
   */
  connectFrom(source: AudioNode): void {
    this.disconnectInput()
    source.connect(this.splitter)
    this.input = source
  }

  /** Disconnect only the upstream feed; leave analyser graph intact. */
  disconnect(): void {
    this.disconnectInput()
  }

  private disconnectInput(): void {
    if (!this.input) return
    try {
      this.input.disconnect(this.splitter)
    } catch {
      /* already disconnected */
    }
    this.input = null
  }

  read(): { left: Float32Array; right: Float32Array } {
    this.analyserL.getFloatTimeDomainData(this.bufL)
    this.analyserR.getFloatTimeDomainData(this.bufR)
    return { left: this.bufL, right: this.bufR }
  }

  get sampleRate(): number {
    return this.ctx.sampleRate
  }
}
