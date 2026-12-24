import { useRef } from 'react'
import { certifications, education } from '../data/content'
import { ExhibitWindow } from '../components/ExhibitWindow'
import { useReveal } from '../hooks/useReveal'
import { gsap, pad, ScrollTrigger, useGSAP } from '../lib/motion'
import { vi } from '../lib/style'

export function Education() {
  const root = useRef<HTMLElement>(null)
  const head = useReveal<HTMLDivElement>(0.3)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The timeline down the side of the degrees draws itself as you scroll past it.
        gsap.fromTo(
          '.ledger__draw',
          { strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: { trigger: '.ledger', start: 'top 75%', end: 'bottom 60%', scrub: 0.4 },
          },
        )
        const rows = gsap.utils.toArray<HTMLElement>('.ledger__row, .cert')
        gsap.set(rows, { opacity: 0, y: 34 })
        // Rows rise in small groups as they enter the viewport.
        ScrollTrigger.batch(rows, {
          start: 'top 90%',
          once: true,
          onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out' }),
        })
      })
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('.ledger__draw', { strokeDashoffset: 0 })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section id="education" ref={root} className="section education" aria-labelledby="education-title">
      <div className="wrap">
        <div className="section-head" ref={head}>
          <p className="section-head__kicker mono">
            <span>06 — Education</span>
            <span data-scramble>
              {pad(education.length)} qualifications · {pad(certifications.length)} certifications
            </span>
          </p>
          <h2 id="education-title" className="section-head__title">
            <span className="rise" style={vi(0)}>
              <span>Foundations</span>
            </span>
            <span className="rise tone" style={vi(1)}>
              <span>of the craft.</span>
            </span>
          </h2>
          <p className="section-head__note fade" style={vi(2)}>
            An engineering background in Electrical &amp; Electronics, and the coursework that turned it toward building
            software.
          </p>
        </div>

        <div className="ledger-wrap">
          <svg className="ledger__line" viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="duties__track" d="M1 0V100" />
            <path className="ledger__draw" d="M1 0V100" pathLength={1} />
          </svg>
          <ol className="ledger" aria-label="Education">
            {education.map((e, i) => (
              <li key={e.degree} className="ledger__row">
                <ExhibitWindow id={`edu-${i}`} />
                <p className="ledger__period mono">{e.period}</p>
                <div className="ledger__main">
                  <h3 className="ledger__title">{e.degree}</h3>
                  <p className="ledger__sub">{e.field}</p>
                  {e.note && <p className="ledger__note mono">{e.note}</p>}
                </div>
                <p className="ledger__side">{e.school}</p>
              </li>
            ))}
          </ol>
        </div>

        <ExhibitWindow id="edu-cert" />
        <div className="certs">
          <p className="certs__head mono">
            <span>Certifications</span>
            <span>{pad(certifications.length)}</span>
          </p>
          <ul className="certs__list">
            {certifications.map((c, i) => (
              <li key={c.title} className="cert">
                <span className="cert__num mono">{pad(i + 1)}</span>
                <span className="cert__title">{c.title}</span>
                <span className="cert__issuer mono">{c.issuer}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
