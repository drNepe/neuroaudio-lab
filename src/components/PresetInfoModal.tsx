import { useEffect } from 'react'
import type { RecommendedPreset } from '../protocols/catalog'
import type { PresetEvidence } from '../protocols/presetEvidence'
import { CrystalButton } from './CrystalButton'
import { IconApply, IconClose } from './LabIcons'

interface Props {
  preset: RecommendedPreset
  evidence: PresetEvidence
  onClose: () => void
  onApply: () => void
}

export function PresetInfoModal({ preset, evidence, onClose, onApply }: Props) {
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

  const tierLabel =
    evidence.evidenceTier === 'neural-response'
      ? 'Estímulo + respuesta neural documentada (FFR/ASSR en literatura)'
      : evidence.evidenceTier === 'behavioral-mixed'
        ? 'Efectos conductuales: evidencia mixta'
        : 'Física del estímulo (percepto real)'

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="preset-modal-title"
      >
        <header className="modal-head">
          <div>
            <p className="modal-kicker">Ficha científica · {preset.badge}</p>
            <h2 id="preset-modal-title">{evidence.title}</h2>
            <p className="modal-sub">{evidence.subtitle}</p>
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

        <div className="modal-body">
          <section className="modal-block stimulus-block">
            <h3>Estímulo (lo que genera este lab)</h3>
            <dl className="stimulus-dl">
              <div>
                <dt>Modo</dt>
                <dd>{evidence.stimulus.mode}</dd>
              </div>
              <div>
                <dt>Carrier</dt>
                <dd>{evidence.stimulus.carrierHz} Hz</dd>
              </div>
              <div>
                <dt>Beat / tasa</dt>
                <dd>{evidence.stimulus.beatHz} Hz</dd>
              </div>
              {evidence.stimulus.leftHz != null && evidence.stimulus.rightHz != null && (
                <div>
                  <dt>L / R</dt>
                  <dd>
                    {evidence.stimulus.leftHz} / {evidence.stimulus.rightHz} Hz
                  </dd>
                </div>
              )}
              <div>
                <dt>Auriculares</dt>
                <dd>
                  {evidence.stimulus.headphonesRequired
                    ? 'Obligatorios (dicótico)'
                    : 'Opcionales'}
                </dd>
              </div>
            </dl>
            <code className="stimulus-formula">{evidence.stimulus.formula}</code>
            <p className="tier-pill">{tierLabel}</p>
          </section>

          <section className="modal-block">
            <h3>Qué está fundamentado</h3>
            <ul>
              {evidence.established.map((item) => (
                <li key={item.slice(0, 48)}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="modal-block">
            <h3>Límites (evidencia mixta / cautela)</h3>
            <ul>
              {evidence.limits.map((item) => (
                <li key={item.slice(0, 48)}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="modal-block warn-block">
            <h3>Este preset no afirma</h3>
            <ul>
              {evidence.doesNotClaim.map((item) => (
                <li key={item.slice(0, 48)}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="modal-block">
            <h3>Referencias</h3>
            <ol className="ref-list">
              {evidence.references.map((ref) => (
                <li key={ref.cite}>
                  <p className="ref-cite">
                    {ref.url ? (
                      <a href={ref.url} target="_blank" rel="noreferrer">
                        {ref.cite}
                      </a>
                    ) : (
                      ref.cite
                    )}
                  </p>
                  <p className="ref-note">{ref.contribution}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <footer className="modal-foot">
          <CrystalButton className="crystal-btn--stop" autoFocus onClick={onClose} icon={<IconClose />}>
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
            Usar este preset
          </CrystalButton>
        </footer>
      </div>
    </div>
  )
}
