export function Disclaimer() {
  return (
    <aside className="disclaimer glass-float" role="note">
      <span className="disclaimer__icon" aria-hidden>
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6.4" stroke="currentColor" strokeWidth="1.25" />
          <path
            d="M8 7.1v3.8"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <circle cx="8" cy="5.15" r="0.85" fill="currentColor" />
        </svg>
      </span>
      <div className="disclaimer__body">
        <p className="disclaimer__title">Qué hace este lab</p>
      </div>
    </aside>
  )
}
