import { useEffect } from 'react'
import { CrystalButton } from './CrystalButton'
import { IconClose, IconStop } from './LabIcons'

interface Props {
  configName: string
  onClose: () => void
  onConfirm: () => void
}

export function DeleteConfigConfirmModal({ configName, onClose, onConfirm }: Props) {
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
        className="modal-panel modal-panel--compact"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-config-title"
      >
        <header className="modal-head">
          <div>
            <p className="modal-kicker">Mis configuraciones</p>
            <h2 id="delete-config-title">¿Eliminar «{configName}»?</h2>
            <p className="modal-sub">
              Se quitará del catálogo y de la tarjeta rápida si estaba asignada.
            </p>
          </div>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </header>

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
            icon={<IconStop />}
          >
            Eliminar
          </CrystalButton>
        </footer>
      </div>
    </div>
  )
}
