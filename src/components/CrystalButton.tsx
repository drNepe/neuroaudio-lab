import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  shellClassName?: string
  icon?: ReactNode
  children: ReactNode
}

/** Botón cristal + shell para halo detrás (no recortado). */
export function CrystalButton({
  shellClassName,
  className,
  icon,
  children,
  ...rest
}: Props) {
  return (
    <span
      className={['crystal-btn-shell', shellClassName].filter(Boolean).join(' ')}
    >
      <button
        type="button"
        className={['crystal-btn', className].filter(Boolean).join(' ')}
        {...rest}
      >
        <span className="crystal-btn__shine" aria-hidden />
        {icon ? <span className="crystal-btn__icon">{icon}</span> : null}
        <span className="crystal-btn__label">{children}</span>
      </button>
    </span>
  )
}
