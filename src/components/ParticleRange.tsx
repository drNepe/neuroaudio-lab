import type { CSSProperties } from 'react'

interface ParticleRangeProps {
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
  /** volume = teal fill; noise = warm fill */
  variant?: 'volume' | 'noise'
  id?: string
  'aria-label'?: string
}

export function ParticleRange({
  min,
  max,
  step,
  value,
  onChange,
  variant = 'volume',
  id,
  'aria-label': ariaLabel,
}: ParticleRangeProps) {
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100

  return (
    <div
      className={`particle-range particle-range--${variant}`}
      style={{ '--range-pct': `${pct}%` } as CSSProperties}
    >
      <div className="particle-range__track" aria-hidden="true">
        <div className="particle-range__dust" />
        <div className="particle-range__fill" />
      </div>
      <input
        id={id}
        type="range"
        className="particle-range__input"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}
