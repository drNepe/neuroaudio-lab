import { useEffect, useState } from 'react'
import { RECOMMENDED_PRESETS } from '../protocols/catalog'
import { CrystalButton } from './CrystalButton'
import { IconClose } from './LabIcons'

const USAGE_STEPS = [
  {
    label: 'Preset',
    title: 'Elige un punto de partida',
    body: 'Toca una tarjeta de preset. Se abre la ficha con parámetros y referencias científicas.',
  },
  {
    label: 'Aplicar',
    title: 'Carga el protocolo',
    body: 'Pulsa «Usar este preset» o ajusta carrier, Δf y modo a mano en el panel.',
  },
  {
    label: 'Play',
    title: 'Escucha el estímulo',
    body: 'Usa Play para oír en vivo. En binaural: auriculares (L y R llevan frecuencias distintas).',
  },
  {
    label: 'Control',
    title: 'Volumen y Stop',
    body: 'Regula volumen 0–100% cuando quieras. Stop corta la reproducción al instante.',
  },
] as const

interface Props {
  onClose: () => void
}

export function LabIntroModal({ onClose }: Props) {
  const [step, setStep] = useState(0)
  const active = USAGE_STEPS[step]!
  const isLast = step >= USAGE_STEPS.length - 1

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault()
        setStep((s) => Math.min(USAGE_STEPS.length - 1, s + 1))
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        setStep((s) => Math.max(0, s - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [])

  return (
    <div className="modal-backdrop intro-help" role="presentation">
      <div
        className="modal-panel intro-help__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="intro-title"
      >
        <header className="modal-head">
          <div>
            <p className="modal-kicker">NeuroAudio Lab · Ayuda</p>
            <h2 id="intro-title">¿Cómo empezar?</h2>
            <p className="modal-sub">
              Tutorial en 4 pasos. Puedes saltarlo o reabrirlo con el icono de
              ayuda.
            </p>
          </div>
          <button
            type="button"
            className="modal-x"
            onClick={onClose}
            aria-label="Cerrar"
          >
            ×
          </button>
        </header>

        <div className="modal-body intro-help__body">
          <div
            className="intro-help__steps"
            role="tablist"
            aria-label="Pasos del tutorial"
          >
            {USAGE_STEPS.map((s, i) => {
              const done = i < step
              const current = i === step
              return (
                <button
                  key={s.label}
                  type="button"
                  role="tab"
                  aria-selected={current}
                  className={[
                    'intro-help__step',
                    current ? 'is-active' : '',
                    done ? 'is-done' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setStep(i)}
                >
                  <span className="intro-help__step-n">{i + 1}</span>
                  <span className="intro-help__step-label">{s.label}</span>
                </button>
              )
            })}
          </div>

          <div
            key={step}
            className="intro-help__msg"
            role="tabpanel"
            aria-live="polite"
          >
            <p className="intro-help__step-tag">
              Paso {step + 1} de {USAGE_STEPS.length}
            </p>
            <p className="intro-help__title">{active.title}</p>
            <p className="intro-help__text">{active.body}</p>
          </div>

          <h3 className="intro-help__section">Presets disponibles</h3>
          <ul className="intro-help__presets">
            {RECOMMENDED_PRESETS.map((rec) => (
              <li key={rec.id} className="intro-help__preset">
                <span className="intro-help__badge">{rec.badge}</span>
                <strong>{rec.title}</strong>
                <span className="intro-help__meta">
                  {rec.carrierHz} Hz · Δf {rec.beatHz} Hz · {rec.mode}
                </span>
                <p>{rec.blurb}</p>
              </li>
            ))}
          </ul>
        </div>

        <footer className="modal-foot intro-help__foot">
          <CrystalButton
            className="crystal-btn--stop"
            onClick={onClose}
            icon={<IconClose />}
          >
            Saltar…
          </CrystalButton>
          <div className="intro-help__nav">
            <CrystalButton
              className="crystal-btn--session"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              Anterior
            </CrystalButton>
            {isLast ? (
              <CrystalButton className="crystal-btn--play" onClick={onClose}>
                Entrar al lab
              </CrystalButton>
            ) : (
              <CrystalButton
                className="crystal-btn--play"
                onClick={() => setStep((s) => s + 1)}
              >
                Siguiente
              </CrystalButton>
            )}
          </div>
        </footer>
      </div>
    </div>
  )
}
