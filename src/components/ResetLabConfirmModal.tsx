import { useEffect } from 'react'
import { CrystalButton } from './CrystalButton'
import { IconClose, IconReset } from './LabIcons'

interface Props {
  savedCount: number
  onClose: () => void
  onConfirm: () => void
}

export function ResetLabConfirmModal({ savedCount, onClose, onConfirm }: Props) {
  useEffect(() => {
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
        className="modal-panel modal-panel--compact reset-lab-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reset-lab-title"
        aria-describedby="reset-lab-desc"
      >
        <header className="modal-head">
          <div>
            <p className="modal-kicker">Restablecer laboratorio</p>
            <h2 id="reset-lab-title">¿Volver al estado inicial?</h2>
            <p id="reset-lab-desc" className="modal-sub">
              Se restaurará Alfa 10 Hz por defecto (400 Hz · Δf 10 Hz · binaural · volumen 75%).
              {savedCount > 0
                ? ` Se borrarán ${savedCount} configuración${savedCount === 1 ? '' : 'es'} guardada${savedCount === 1 ? '' : 's'} y las tarjetas personales.`
                : ' Se descartarán los ajustes manuales actuales.'}
            </p>
          </div>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </header>

        <div className="modal-body">
          <p className="save-config-note save-config-note--warn">
            Esta acción no se puede deshacer. Las configuraciones guardadas solo existen en este
            navegador.
          </p>
        </div>

        <footer className="modal-foot">
          <CrystalButton className="crystal-btn--stop" onClick={onClose} icon={<IconClose />}>
            Cancelar
          </CrystalButton>
          <CrystalButton
            className="crystal-btn--session"
            onClick={() => {
              onConfirm()
              onClose()
            }}
            icon={<IconReset />}
          >
            Aceptar
          </CrystalButton>
        </footer>
      </div>
    </div>
  )
}
