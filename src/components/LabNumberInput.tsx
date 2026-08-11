import type { InputHTMLAttributes } from 'react'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: number | ''
  onChange: (value: number | '') => void
}

export function LabNumberInput({ value, onChange, min, max, step, disabled, className, ...rest }: Props) {
  const stepVal = typeof step === 'number' ? step : Number(step) || 1
  const minVal = typeof min === 'number' ? min : min != null ? Number(min) : undefined
  const maxVal = typeof max === 'number' ? max : max != null ? Number(max) : undefined

  function nudge(dir: 1 | -1) {
    if (disabled) return
    const cur = value === '' ? (minVal ?? 0) : value
    let next = cur + dir * stepVal
    if (minVal != null) next = Math.max(minVal, next)
    if (maxVal != null) next = Math.min(maxVal, next)
    const rounded =
      stepVal < 1
        ? Math.round(next * (1 / stepVal)) / (1 / stepVal)
        : Math.round(next)
    onChange(rounded)
  }

  return (
    <div className={['lab-stepper', className, disabled && 'is-disabled'].filter(Boolean).join(' ')}>
      <input
        type="number"
        className="lab-stepper__input"
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(e) => {
          const raw = e.target.value
          if (raw === '') {
            onChange('')
            return
          }
          const n = Number(raw)
          if (!Number.isFinite(n)) return
          onChange(n)
        }}
        {...rest}
      />
      <span className="lab-stepper__actions" aria-hidden={disabled}>
        <button
          type="button"
          className="lab-stepper__btn lab-stepper__btn--up"
          disabled={disabled}
          tabIndex={-1}
          aria-label="Incrementar"
          onClick={() => nudge(1)}
        />
        <button
          type="button"
          className="lab-stepper__btn lab-stepper__btn--down"
          disabled={disabled}
          tabIndex={-1}
          aria-label="Disminuir"
          onClick={() => nudge(-1)}
        />
      </span>
    </div>
  )
}
