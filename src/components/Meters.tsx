import type { EngineStatus } from '../audio/realtimeEngine'
import type { NoiseType, StimulusMode } from '../audio/types'

interface Props {
  status: EngineStatus
  totalSec: number
  channelCount: number
  mode: StimulusMode
  noiseType: NoiseType
  noiseGainDb: number
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function Meters({
  status,
  totalSec,
  channelCount,
  mode,
  noiseType,
  noiseGainDb,
}: Props) {
  const modeLabel =
    mode === 'binaural' ? 'binaural' : mode === 'monaural' ? 'monaural' : 'isochronic'
  const noiseLabel =
    noiseType === 'none' ? 'off' : `${noiseType} ${noiseGainDb.toFixed(0)} dB`

  return (
    <div className="meters">
      <div>
        <span className="label">Estado</span>
        <strong>{status.playing ? 'PLAY' : 'STOP'}</strong>
      </div>
      <div>
        <span className="label">Tiempo</span>
        <strong>
          {fmt(status.elapsedSec)} / {fmt(totalSec)}
        </strong>
      </div>
      <div>
        <span className="label">Carrier</span>
        <strong>{status.carrierHz.toFixed(1)} Hz</strong>
        <span className="meters__sub">{modeLabel}</span>
      </div>
      <div>
        <span className="label">Beat Δf</span>
        <strong>{status.beatHz.toFixed(2)} Hz</strong>
      </div>
      <div>
        <span className="label">L / R</span>
        <strong>
          {status.fL.toFixed(1)} / {status.fR.toFixed(1)} Hz
        </strong>
      </div>
      <div>
        <span className="label">Ruido · salida</span>
        <strong>{noiseLabel}</strong>
        <span className="meters__sub">
          {channelCount < 2 ? '¡Mono!' : `${channelCount} ch`}
        </span>
      </div>
    </div>
  )
}
