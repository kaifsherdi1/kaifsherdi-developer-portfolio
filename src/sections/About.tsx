import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { about, certifications, journey, profile, projects, skills } from '../data/content'
import { useReveal } from '../hooks/useReveal'
import { gsap, pad, useGSAP } from '../lib/motion'
import { vi } from '../lib/style'

const facts = [
  { value: 2, suffix: '+', label: 'Years of professional experience' },
  { value: projects.length, label: 'Selected projects' },
  { value: skills.length, label: 'Technologies & tools' },
  { value: certifications.length, label: 'Certifications' },
]

export function About() {
  const root = useRef<HTMLElement>(null)
  const card = useReveal<HTMLDivElement>(0.15)
  const journeyRef = useReveal<HTMLDivElement>(0.3)
  const [step, setStep] = useState(2)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Photo opens from a smaller window, then drifts inside its frame.
        gsap.fromTo(
          '.about__frame',
          { clipPath: 'inset(16% 12% 16% 12% round 36px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 36px)',
            ease: 'none',
            scrollTrigger: { trigger: '.about__frame', start: 'top 92%', end: 'top 30%', scrub: 0.6 },
          },
        )
        gsap.fromTo(
          '.about__frame img',
          { yPercent: -10 },
          {
            yPercent: 4,
            ease: 'none',
            scrollTrigger: { trigger: '.about__frame', start: 'top bottom', end: 'bottom top', scrub: true },
          },
        )
        // Timeline rail draws itself as it scrolls into place.
        gsap.fromTo(
          '.journey__rail i',
          { '--fill': 0 },
          {
            '--fill': 1,
            ease: 'none',
            scrollTrigger: { trigger: '.journey', start: 'top 85%', end: 'top 40%', scrub: 0.5 },
          },
        )
        // Count the facts up once.
        root.current?.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
          const target = Number(el.dataset.count)
          const obj = { v: 0 }
          gsap.to(obj, {
            v: target,
            duration: 1.6,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
            onUpdate: () => {
              const v = Math.round(obj.v)
              el.textContent = el.dataset.pad ? pad(v) : String(v)
            },
          })
        })
      })
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('.journey__rail i', { '--fill': 1 })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    let next = i + delta
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = journey.length - 1
    if (next === i && !delta) return
    e.preventDefault()
    next = (next + journey.length) % journey.length
    setStep(next)
    tabs.current[next]?.focus()
  }

  const current = journey[step]

  return (
    <section id="about" ref={root} className="section about" aria-labelledby="about-title">
      <div className="wrap about__grid">
        <figure className="about__figure">
          <div className="frame about__frame" data-cursor="Kaif">
            <img
              src="/images/kaif-720.webp"
              srcSet="/images/kaif-480.webp 480w, /images/kaif-720.webp 720w"
              sizes="(max-width: 900px) 90vw, 40vw"
              width={720}
              height={900}
              alt="Kaif Ahmed Sherdi in a denim shirt and sunglasses, smiling in front of a wrought-iron garden fence"
              loading="lazy"
              decoding="async"
            />
          </div>
          <figcaption className="about__caption mono">
            <span>{profile.locationLong}</span>
            <span>{profile.title}</span>
          </figcaption>
        </figure>

        <div className="about__card card" ref={card}>
          <p className="kicker mono">
            <span>02 — About</span>
            <span>{profile.name}</span>
          </p>
          <h2 id="about-title" className="about__opener">
            <span className="rise" style={vi(0)}>
              <span>A little</span>
            </span>
            <span className="rise tone" style={vi(1)}>
              <span>about me.</span>
            </span>
          </h2>
          <p className="about__lead fade" style={vi(2)}>
            {about.lead}
          </p>
          {about.paragraphs.map((p, i) => (
            <p key={i} className="about__text fade" style={vi(3 + i)}>
              {p}
            </p>
          ))}
          <dl className="facts fade" style={vi(5)}>
            {facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>
                  <span data-count={f.value} data-pad={f.suffix ? undefined : 'true'}>
                    {f.suffix ? f.value : pad(f.value)}
                  </span>
                  {f.suffix}
                </dd>
              </div>
            ))}
          </dl>
          <p className="label fade" style={vi(6)}>
            What I focus on
          </p>
          <ul className="slash-list fade" style={vi(6)}>
            {about.focus.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="wrap journey" ref={journeyRef}>
        <div className="journey__head mono">
          <span>The journey so far</span>
          <span className="fade">Use ← → to step through</span>
        </div>
        <div className="journey__track" role="tablist" aria-label="Journey milestones">
          <span className="journey__rail" aria-hidden="true">
            <i />
          </span>
          {journey.map((j, i) => (
            <button
              key={j.year}
              ref={(el) => {
                tabs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`journey-tab-${i}`}
              aria-selected={step === i}
              aria-controls="journey-panel"
              tabIndex={step === i ? 0 : -1}
              className="journey__node"
              onClick={() => setStep(i)}
              onMouseEnter={() => setStep(i)}
              onKeyDown={(e) => onKey(e, i)}
            >
              <span className="journey__dot" aria-hidden="true" />
              <span className="journey__year">{j.year}</span>
              <span className="journey__title">{j.title}</span>
            </button>
          ))}
        </div>
        <div className="journey__readout" id="journey-panel" role="tabpanel" aria-labelledby={`journey-tab-${step}`}>
          <p className="journey__readout-year mono">
            {pad(step + 1)} / {pad(journey.length)} · {current.year}
          </p>
          <AnimatePresence mode="wait" initial={false}>
            <m.p
              key={step}
              className="journey__readout-body"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              {current.detail}
            </m.p>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
