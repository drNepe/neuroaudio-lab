import { useEffect, useId, useState } from 'react'
import { RECOMMENDED_PRESETS } from '../protocols/catalog'
import { cardSlotLabel, type CardSlotId, type UserSavedConfig } from '../protocols/userPresets'
import { CrystalButton } from './CrystalButton'
import { IconApply, IconClose } from './LabIcons'

type SaveMode = 'catalog' | 'card'

interface Props {
  existingConfigs: UserSavedConfig[]
  editingConfig: UserSavedConfig | null
  onClose: () => void
  onSave: (payload: {
    name: string
    cardSlotId: CardSlotId | null
    editingId?: string
  }) => void
}

export function SaveConfigModal({ existingConfigs, editingConfig, onClose, onSave }: Props) {
  const nameId = useId()
  const [name, setName] = useState('')
  const [saveMode, setSaveMode] = useState<SaveMode>('catalog')
  const [cardSlotId, setCardSlotId] = useState<CardSlotId>('rec-alpha-10')

  useEffect(() => {
    if (editingConfig) {
      setName(editingConfig.name)
      setSaveMode(editingConfig.cardSlotId ? 'card' : 'catalog')
      setCardSlotId(editingConfig.cardSlotId ?? 'rec-alpha-10')
      return
    }
    setName('')
    setSaveMode('catalog')
    setCardSlotId('rec-alpha-10')
  }, [editingConfig])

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

  const trimmed = name.trim()
  const slotOccupant = existingConfigs.find((c) => c.cardSlotId === cardSlotId)
  const updatesOccupant =
    saveMode === 'card' &&
    slotOccupant != null &&
    slotOccupant.id !== editingConfig?.id

  function submitSave() {
    if (!trimmed) return
    onSave({
      name: trimmed,
      cardSlotId: saveMode === 'card' ? cardSlotId : null,
      editingId: editingConfig?.id,
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    submitSave()
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal-panel modal-panel--compact save-config-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-config-title"
      >
        <header className="modal-head">
          <div>
            <p className="modal-kicker">
              {editingConfig ? 'Configuración guardada' : 'Configuración actual'}
            </p>
            <h2 id="save-config-title">
              {editingConfig ? 'Editar configuración' : 'Guardar sonido'}
            </h2>
            <p className="modal-sub">
              Guarda carrier, Δf, modo, ruido y volumen para recuperarlos rápido.
            </p>
          </div>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </header>

        <form className="modal-body save-config-form" onSubmit={handleSubmit}>
          <label className="save-config-field" htmlFor={nameId}>
            Nombre
            <input
              id={nameId}
              className="save-config-input"
              type="text"
              maxLength={48}
              placeholder="Ej. Alfa suave · noche"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </label>

          <fieldset className="save-config-options">
            <legend>Dónde guardar</legend>
            <label className="save-config-radio">
              <input
                type="radio"
                name="save-mode"
                checked={saveMode === 'catalog'}
                onChange={() => setSaveMode('catalog')}
              />
              <span>
                <strong>Solo catálogo</strong>
                <small>Aparece en «Catálogo completo». No cambia las tarjetas recomendadas.</small>
              </span>
            </label>
            <label className="save-config-radio">
              <input
                type="radio"
                name="save-mode"
                checked={saveMode === 'card'}
                onChange={() => setSaveMode('card')}
              />
              <span>
                <strong>Mostrar en tarjeta rápida</strong>
                <small>Reemplaza una de las tres tarjetas superiores. El preset original sigue en catálogo.</small>
              </span>
            </label>
          </fieldset>

          {saveMode === 'card' ? (
            <label className="save-config-field">
              Tarjeta a reemplazar
              <select
                className="save-config-input"
                value={cardSlotId}
                onChange={(e) => setCardSlotId(e.target.value as CardSlotId)}
              >
                {RECOMMENDED_PRESETS.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {rec.title}
                  </option>
                ))}
              </select>
              {updatesOccupant ? (
                <p className="save-config-note save-config-note--warn">
                  Se actualizará «{slotOccupant.name}» en «{cardSlotLabel(cardSlotId)}» (sin
                  duplicar).
                </p>
              ) : slotOccupant && saveMode === 'card' && editingConfig?.id === slotOccupant.id ? (
                <p className="save-config-note">
                  Actualiza esta tarjeta «{cardSlotLabel(cardSlotId)}».
                </p>
              ) : (
                <p className="save-config-note">
                  Sustituye la tarjeta «{cardSlotLabel(cardSlotId)}». Los presets recomendados no
                  se borran.
                </p>
              )}
            </label>
          ) : null}
        </form>

        <footer className="modal-foot">
          <CrystalButton className="crystal-btn--stop" onClick={onClose} icon={<IconClose />}>
            Cancelar
          </CrystalButton>
          <CrystalButton
            className="crystal-btn--export"
            disabled={!trimmed}
            onClick={submitSave}
            icon={<IconApply />}
          >
            {editingConfig ? 'Actualizar' : 'Guardar'}
          </CrystalButton>
        </footer>
      </div>
    </div>
  )
}
