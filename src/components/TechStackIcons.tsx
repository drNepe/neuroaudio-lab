type IconProps = { className?: string }

export function IconReact({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="10" ry="3.8" stroke="currentColor" strokeWidth="1.2" />
      <ellipse
        cx="12"
        cy="12"
        rx="10"
        ry="3.8"
        stroke="currentColor"
        strokeWidth="1.2"
        transform="rotate(60 12 12)"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="10"
        ry="3.8"
        stroke="currentColor"
        strokeWidth="1.2"
        transform="rotate(120 12 12)"
      />
    </svg>
  )
}

export function IconTypeScript({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor" fillOpacity="0.18" />
      <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M8.5 10.5v5.2c0 1.1.75 1.6 1.85 1.6.65 0 1.15-.12 1.55-.35v-1.45c-.35.18-.72.28-1.15.28-.45 0-.65-.22-.65-.62v-4.68H8.5Z"
        fill="currentColor"
      />
      <path
        d="M13.2 15.9c.55.42 1.25.65 2.05.65 1.05 0 1.65-.52 1.65-1.25 0-.75-.45-1.05-1.55-1.35-1.05-.28-1.55-.55-1.55-1.05 0-.48.42-.82 1.05-.82.55 0 1.05.15 1.45.42l.65-1.25c-.55-.32-1.18-.48-1.95-.48-1.45 0-2.35.75-2.35 1.85 0 .88.55 1.28 1.65 1.58 1.05.28 1.45.55 1.45 1.08 0 .52-.48.85-1.2.85-.72 0-1.35-.25-1.85-.68l-.75 1.2Z"
        fill="currentColor"
      />
    </svg>
  )
}

export function IconVite({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="m12 3 4 12.5 3.5 1.5L12 21l4.5-4 3.5-1.5L12 3Z"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <path
        d="M12 3v18M4.5 7.5 19.5 7.5"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.45"
      />
    </svg>
  )
}

export function IconWebAudio({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 12c1.5-2.5 3-3.5 4.5-3.5S11.5 10 13 12s3 3.5 4.5 3.5S20.5 14.5 22 12"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M4 16c1.5-2 3-2.8 4.5-2.8S11.5 14.5 13 16s3 2.8 4.5 2.8S20.5 18 22 16"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      <circle cx="6" cy="8" r="2" stroke="currentColor" strokeWidth="1.2" />
      <path d="M8 8h3.5l2 2.5V15H8V8Z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  )
}

const STACK = [
  { name: 'React', Icon: IconReact },
  { name: 'TypeScript', Icon: IconTypeScript },
  { name: 'Vite', Icon: IconVite },
  { name: 'Web Audio', Icon: IconWebAudio },
] as const

export function TechStackRow() {
  return (
    <ul className="lab-footer__stack" aria-label="Tecnologías utilizadas">
      {STACK.map(({ name, Icon }) => (
        <li key={name} className="lab-footer__tech" title={name}>
          <span className="lab-footer__tech-icon">
            <Icon />
          </span>
          <span className="lab-footer__tech-name lab-footer__text-neo">{name}</span>
        </li>
      ))}
    </ul>
  )
}
