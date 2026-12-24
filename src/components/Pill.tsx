import type { ReactNode, MouseEvent } from 'react'
import { useMagnetic } from '../hooks/useMagnetic'
import { ArrowRight, ArrowUpRight } from './Icons'
import { Roll } from './Roll'

type PillProps = {
  children: ReactNode
  href?: string
  onClick?: (e: MouseEvent<HTMLElement>) => void
  solid?: boolean
  /** "out" = external diagonal arrow, "right" / "down" = in-page arrow. */
  arrow?: 'out' | 'right' | 'down' | false
  external?: boolean
  /** Download the link instead of opening it; the value is the saved file's name. */
  download?: string
  magnetic?: boolean
  className?: string
  cursor?: string
  type?: 'button' | 'submit'
  ariaLabel?: string
}

/** Rounded pill button / link with an optional magnetic pull. */
export function Pill({
  children,
  href,
  onClick,
  solid,
  arrow = false,
  external,
  download,
  magnetic = true,
  className = '',
  cursor,
  type = 'button',
  ariaLabel,
}: PillProps) {
  const ref = useMagnetic<HTMLAnchorElement & HTMLButtonElement>(magnetic ? 0.3 : 0)
  const cls = `pill${solid ? ' pill--solid' : ''} ${className}`.trim()
  const label = typeof children === 'string' ? <Roll text={children} /> : children
  const icon =
    arrow === 'out' ? (
      <ArrowUpRight className="pill__arrow" />
    ) : arrow === 'right' ? (
      <ArrowRight className="pill__arrow" />
    ) : arrow === 'down' ? (
      <ArrowRight className="pill__arrow pill__arrow--down" />
    ) : null

  if (href) {
    return (
      <a
        ref={ref}
        className={cls}
        href={href}
        onClick={onClick}
        data-cursor={cursor}
        aria-label={ariaLabel}
        download={download}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        <span>{label}</span>
        {icon}
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    )
  }
  return (
    <button ref={ref} type={type} className={cls} onClick={onClick} data-cursor={cursor} aria-label={ariaLabel}>
      <span>{label}</span>
      {icon}
    </button>
  )
}
