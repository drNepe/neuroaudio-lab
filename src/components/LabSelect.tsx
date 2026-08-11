import type { SelectHTMLAttributes } from 'react'

type Props = SelectHTMLAttributes<HTMLSelectElement>

export function LabSelect({ className, children, ...rest }: Props) {
  return (
    <div className={['lab-select', className].filter(Boolean).join(' ')}>
      <select className="lab-select__native" {...rest}>
        {children}
      </select>
    </div>
  )
}
