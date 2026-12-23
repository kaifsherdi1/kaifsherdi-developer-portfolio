import type { CSSProperties } from 'react'

/**
 * Hover "rolling" text: the label slides up letter by letter and an identical copy
 * rolls in from below. Screen readers get the plain label once.
 */
export function Roll({ text }: { text: string }) {
  const chars = [...text]
  const copy = (cls: string) => (
    <span className={cls} aria-hidden="true">
      {chars.map((ch, i) => (
        <span key={i} style={{ '--i': i } as CSSProperties}>
          {ch === ' ' ? '\u00a0' : ch}
        </span>
      ))}
    </span>
  )
  return (
    <span className="roll">
      <span className="sr-only">{text}</span>
      {copy('roll__a')}
      {copy('roll__b')}
    </span>
  )
}
