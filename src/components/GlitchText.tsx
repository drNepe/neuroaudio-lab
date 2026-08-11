import type { ReactNode } from 'react'

type GlitchTextProps = {
  children: ReactNode
  className?: string
  active?: boolean
  /** Cursor terminal `_` palpitando (solo útil en títulos) */
  caret?: boolean
  as?: 'span' | 'strong'
}

export function GlitchText({
  children,
  className = '',
  active = false,
  caret = false,
  as: Tag = 'span',
}: GlitchTextProps) {
  const text = typeof children === 'string' ? children : null

  if (!text) {
    return <Tag className={className}>{children}</Tag>
  }

  return (
    <Tag
      className={[
        'glitch-text',
        active ? 'glitch-text--active' : '',
        caret ? 'glitch-text--caret' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      data-text={text}
    >
      {text}
      {caret ? (
        <span className="terminal-caret" aria-hidden="true">
          _
        </span>
      ) : null}
    </Tag>
  )
}
