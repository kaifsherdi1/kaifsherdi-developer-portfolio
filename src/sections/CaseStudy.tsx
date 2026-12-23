import { useEffect, useRef } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { projects } from '../data/content'
import { pad } from '../lib/motion'
import { Blueprint } from '../components/Blueprint'
import { Pill } from '../components/Pill'

type Props = {
  slug: string
  onClose: () => void
  onStep: (slug: string) => void
}

const ease = [0.16, 1, 0.3, 1] as const

/** Full-screen case study for one project. Dialog semantics, focus trapped, Esc closes. */
export function CaseStudy({ slug, onClose, onStep }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const index = Math.max(
    0,
    projects.findIndex((p) => p.slug === slug),
  )
  const project = projects[index]
  const prev = projects[(index - 1 + projects.length) % projects.length]
  const next = projects[(index + 1) % projects.length]

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    ref.current?.scrollTo({ top: 0 })
  }, [slug])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current
      if (!el) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      const typing = (e.target as HTMLElement)?.closest('input, textarea')
      if (!typing && e.key === 'ArrowRight') onStep(next.slug)
      if (!typing && e.key === 'ArrowLeft') onStep(prev.slug)
      if (e.key === 'Tab') {
        const focusables = Array.from(
          el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        )
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, onStep, next.slug, prev.slug])

  const availability = [project.live && 'Live website', project.source && 'Source code'].filter(Boolean).join(' · ')

  return (
    <div
      ref={ref}
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-title"
      data-lenis-prevent
      tabIndex={-1}
    >
      <div className="overlay__bar">
        <button ref={closeRef} type="button" className="overlay__close" onClick={onClose}>
          <X size={14} strokeWidth={1.6} aria-hidden="true" />
          Close
        </button>
        <div className="overlay__nav">
          <span className="overlay__count mono">
            Case {pad(index + 1)} / {pad(projects.length)}
          </span>
          <button
            type="button"
            className="overlay__step"
            aria-label={`Previous project: ${prev.title}`}
            onClick={() => onStep(prev.slug)}
          >
            <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="overlay__step"
            aria-label={`Next project: ${next.title}`}
            onClick={() => onStep(next.slug)}
          >
            <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <m.article
          key={project.slug}
          className="case wrap"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.6, ease }}
        >
          <header>
            <p className="case__category mono">
              {project.category} · {project.scope}
            </p>
            <h2 id="case-title" className="case__title">
              {project.title}
            </h2>
            <dl className="case__meta">
              <div>
                <dt>Type</dt>
                <dd>{project.category}</dd>
              </div>
              <div>
                <dt>Scope</dt>
                <dd>{project.scope}</dd>
              </div>
              <div>
                <dt>Stack</dt>
                <dd>{project.stack.join(', ')}</dd>
              </div>
              <div>
                <dt>Links</dt>
                <dd>{availability || 'Not publicly available'}</dd>
              </div>
            </dl>
          </header>

          {project.image ? (
            <figure className="case__plate">
              <img
                src={`${project.image.base}-1440.webp`}
                srcSet={`${project.image.base}-800.webp 800w, ${project.image.base}-1440.webp 1440w`}
                sizes="94vw"
                width={1440}
                height={Math.round(1440 / project.image.ratio)}
                alt={project.image.alt}
                decoding="async"
              />
            </figure>
          ) : (
            <div className="case__plate case__plate--sketch">
              <Blueprint data={project.blueprint} title={project.title} />
            </div>
          )}

          <section className="case__overview" aria-label="Overview">
            <p className="case__label mono" style={{ fontSize: 'var(--step--1)', letterSpacing: 0 }}>
              Overview
            </p>
            <div>
              <p>{project.overview}</p>
            </div>
          </section>

          <div className="case__columns">
            <section aria-labelledby="case-features">
              <h3
                id="case-features"
                className="case__label mono"
                style={{ fontSize: 'var(--step--1)', letterSpacing: 0, fontWeight: 400 }}
              >
                What it does
              </h3>
              <ol className="case__features">
                {project.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ol>
            </section>
            <section aria-labelledby="case-stack">
              <h3
                id="case-stack"
                className="case__label mono"
                style={{ fontSize: 'var(--step--1)', letterSpacing: 0, fontWeight: 400 }}
              >
                Built with
              </h3>
              <ul className="case__stack">
                {project.stack.map((s) => (
                  <li key={s} className="tag">
                    {s}
                  </li>
                ))}
              </ul>
              <p>{project.summary}</p>
              {(project.live || project.source) && (
                <div className="case__links">
                  {project.live && (
                    <Pill href={project.live} external arrow="out" solid>
                      Visit live website
                    </Pill>
                  )}
                  {project.source && (
                    <Pill href={project.source} external arrow="out">
                      View source code
                    </Pill>
                  )}
                </div>
              )}
              {project.detailImage && (
                <figure className="case__figure">
                  <img
                    src={`${project.detailImage.base}-800.webp`}
                    srcSet={`${project.detailImage.base}-800.webp 800w, ${project.detailImage.base}-1440.webp 1440w`}
                    sizes="(max-width: 900px) 94vw, 36vw"
                    width={800}
                    height={Math.round(800 / project.detailImage.ratio)}
                    alt={project.detailImage.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              )}
              {project.image && (
                <div className="case__sketch">
                  <Blueprint data={project.blueprint} title={project.title} />
                </div>
              )}
            </section>
          </div>

          <button type="button" className="case__next" onClick={() => onStep(next.slug)} data-cursor="Next">
            <span className="mono">Next project</span>
            <span className="case__next-title">{next.title}</span>
          </button>
        </m.article>
      </AnimatePresence>
    </div>
  )
}
