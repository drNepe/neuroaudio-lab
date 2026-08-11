import { useEffect, useRef } from 'react'
import { CrystalButton } from './CrystalButton'
import { IconPlay } from './LabIcons'

interface Props {
  binauralRequired: boolean
  headphonesConfirmed: boolean
  onClose: () => void
  onConfirm: () => void
}

export function HeadphonesInstructionsModal({
  binauralRequired,
  headphonesConfirmed,
  onClose,
  onConfirm,
}: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal-panel modal-panel--compact"
        role="dialog"
        aria-modal="true"
        aria-labelledby="headphones-modal-title"
      >
        <header className="modal-head">
          <div>
            <p className="modal-kicker">Antes de escuchar</p>
            <h2 id="headphones-modal-title">Auriculares listos</h2>
            <p className="modal-sub">
              {binauralRequired
                ? 'En modo binaural el estímulo solo es válido con L≠R aislados.'
                : 'Opcional en este modo; en binaural son obligatorios.'}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="modal-x"
            onClick={onClose}
            aria-label="Cerrar"
          >
            ×
          </button>
        </header>

        <div className="modal-body">
          <section className="modal-block">
            <h3>Por qué auriculares</h3>
            <ul>
              <li>
                El beat binaural no existe en el aire: cada oído debe recibir un
                tono distinto (p. ej. L=400 Hz, R=410 Hz).
              </li>
              <li>
                Altavoces mezclan ambos canales (crosstalk) y destruyen el
                estímulo dicótico.
              </li>
              <li>
                Preferible cable: Bluetooth puede añadir latencia o coloración.
              </li>
            </ul>
          </section>

          <section className="modal-block">
            <h3>Cómo oír el sonido</h3>
            <ol className="steps-list">
              <li>
                <strong>Play</strong> o <strong>Play sesión</strong> — los
                navegadores bloquean audio sin un clic tuyo (autoplay).
              </li>
              <li>
                Sube el <strong>volumen del lab</strong> y el del sistema /
                auriculares.
              </li>
              <li>
                Usa salida <strong>estéreo</strong> (2 canales), no mono.
              </li>
              <li>
                Si no oyes nada, pulsa Play otra vez tras interactuar con la
                página.
              </li>
            </ol>
          </section>

          {binauralRequired && (
            <section className="modal-block warn-block">
              <h3>Modo binaural activo</h3>
              <p className="modal-note">
                Sin esta confirmación no se reproduce binaural: el lab bloquea
                Play/Play sesión para evitar un falso estímulo por altavoces.
              </p>
            </section>
          )}
        </div>

        <footer className="modal-foot">
          <CrystalButton className="crystal-btn--export" onClick={onConfirm} icon={<IconPlay />}>
            {!headphonesConfirmed && binauralRequired
              ? 'Entendido — marcar auriculares'
              : 'Entendido — pulsar Play'}
          </CrystalButton>
        </footer>
      </div>
    </div>
  )
}
