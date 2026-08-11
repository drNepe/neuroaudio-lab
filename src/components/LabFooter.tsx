import { TechStackRow } from './TechStackIcons'

export function LabFooter() {
  return (
    <footer className="lab-footer">
      <div className="lab-footer__panel">
        <TechStackRow />

        <div className="lab-footer__credit">
          <p className="lab-footer__byline lab-footer__text-neo">
            Creado por <strong>BenderLab5</strong>
          </p>
          <p className="lab-footer__meta lab-footer__text-neo">
            2026 · Open Source
          </p>
        </div>
      </div>
    </footer>
  )
}
