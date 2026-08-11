import { useEffect } from 'react'
import {
  cardSlotLabel,
  type DisplayPreset,
  type UserSavedConfig,
} from '../protocols/userPresets'
import { CrystalButton } from './CrystalButton'
import { IconApply, IconClose, IconSave, IconStop } from './LabIcons'

interface Props {
  preset: DisplayPreset
  config: UserSavedConfig
  onClose: () => void
  onApply: () => void
  onEdit: () => void
  onDelete: () => void
}

export function UserConfigModal({
  preset,
  config,
  onClose,
  onApply,
  onEdit,
  onDelete,
}: Props) {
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
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-config-title"
      >
        <header className="modal-head">
          <div>
            <p className="modal-kicker">Configuración personal · {preset.badge}</p>
            <h2 id="user-config-title">{preset.title}</h2>
            <p className="modal-sub">Guardada localmente en este navegador.</p>
          </div>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </header>

        <div className="modal-body">
          <section className="modal-block stimulus-block">
            <h3>Parámetros guardados</h3>
            <dl className="stimulus-dl">
              <div>
                <dt>Modo</dt>
                <dd>{config.mode}</dd>
              </div>
              <div>
                <dt>Carrier</dt>
                <dd>{config.carrierHz} Hz</dd>
              </div>
              <div>
                <dt>Beat / tasa</dt>
                <dd>{config.beatHz} Hz</dd>
              </div>
              <div>
                <dt>Ruido</dt>
                <dd>
                  {config.noiseType === 'none'
                    ? 'Ninguno'
                    : `${config.noiseType} · ${config.noiseGainDb} dB`}
                </dd>
              </div>
              <div>
                <dt>Volumen</dt>
                <dd>{Math.round(config.volume * 100)}%</dd>
              </div>
            </dl>
            <p className="modal-note">
              {config.cardSlotId
                ? `Tarjeta «${cardSlotLabel(config.cardSlotId)}». El preset recomendado original sigue en el catálogo completo.`
                : 'Solo en catálogo «Mis configuraciones».'}
            </p>
          </section>
        </div>

        <footer className="modal-foot">
          <CrystalButton className="crystal-btn--stop" onClick={onDelete} icon={<IconStop />}>
            Eliminar
          </CrystalButton>
          <CrystalButton className="crystal-btn--validate" onClick={onEdit} icon={<IconSave />}>
            Editar
          </CrystalButton>
          <CrystalButton className="crystal-btn--stop" onClick={onClose} icon={<IconClose />}>
            Cerrar
          </CrystalButton>
          <CrystalButton
            className="crystal-btn--export"
            onClick={() => {
              onApply()
              onClose()
            }}
            icon={<IconApply />}
          >
            Usar esta configuración
          </CrystalButton>
        </footer>
      </div>
    </div>
  )
}
