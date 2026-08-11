type IconProps = { className?: string }

const base = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  'aria-hidden': true as const,
}

export function IconPreview({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path
        d="M2 8c2-3.5 4-3.5 6 0s4 3.5 6 0"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="8" cy="8" r="5.25" stroke="currentColor" strokeWidth="1.35" />
    </svg>
  )
}

export function IconPlay({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path
        d="M5.5 4.2v7.6c0 .6.65.95 1.12.62l5.8-3.65a.75.75 0 0 0 0-1.27l-5.8-3.46A.75.75 0 0 0 5.5 4.2Z"
        fill="currentColor"
      />
    </svg>
  )
}

export function IconStop({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect
        x="4.25"
        y="4.25"
        width="7.5"
        height="7.5"
        rx="1.1"
        fill="currentColor"
      />
    </svg>
  )
}

export function IconClose({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path
        d="M4.5 4.5l7 7M11.5 4.5l-7 7"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function IconApply({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path
        d="M3.5 8.2 6.4 11l6.1-6.8"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconHelp({ className }: IconProps) {
  return (
    <svg {...base} className={className} width={18} height={18}>
      <circle cx="8" cy="8" r="6.4" stroke="currentColor" strokeWidth="1.25" />
      <path
        d="M6.15 6.1a1.9 1.9 0 0 1 3.55.95c0 1.05-.95 1.4-1.55 1.75-.4.24-.55.45-.55.9"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <circle cx="8" cy="11.65" r="0.75" fill="currentColor" />
    </svg>
  )
}

export function IconReset({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path
        d="M8 3.2v2.1M8 3.2A4.8 4.8 0 1 0 12.8 8"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.1 3.2H8v2.1"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconSave({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path
        d="M4.5 3.5h5.2l2.8 2.8v6.4a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M6.2 3.5v3.1h3.6V3.5M6.2 11.2h3.6"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  )
}
