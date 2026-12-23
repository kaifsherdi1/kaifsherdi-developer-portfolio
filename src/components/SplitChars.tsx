import { Fragment } from 'react'

/**
 * Renders text as masked characters for GSAP reveals while keeping a single,
 * readable string for assistive technology.
 */
export function SplitChars({ text }: { text: string }) {
  const words = text.split(' ')
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <Fragment key={`${word}-${w}`}>
            <span className="split-word">
              {[...word].map((ch, c) => (
                <span className="split-mask" key={c}>
                  <span className="split-char">{ch}</span>
                </span>
              ))}
            </span>
            {w < words.length - 1 && ' '}
          </Fragment>
        ))}
      </span>
    </>
  )
}
