import type { SVGProps } from 'react'

/** Personal monogram: a drawn "K" with a warm full stop. Colours follow the current theme. */
export function Mark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
      <rect width="32" height="32" rx="9" fill="var(--fg)" />
      <path
        d="M11.2 8.4v15.2M11.2 17.6l9-9.2M14.7 14.1l6.4 9.5"
        stroke="var(--bg)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24.7" cy="22.6" r="1.8" fill="var(--warm)" />
    </svg>
  )
}

/** Small diagonal arrow used on outbound links and pills. */
export function ArrowUpRight(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" {...props}>
      <path d="M3 9 9 3M4 3h5v5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ArrowRight(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" {...props}>
      <path
        d="M1.5 6h9M7 2.5 10.5 6 7 9.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
