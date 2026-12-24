import { Fragment, useRef } from 'react'
import type { CSSProperties } from 'react'
import { ExhibitWindow } from '../components/ExhibitWindow'
import { roles } from '../data/content'
import type { Month, Role } from '../data/content'
import { useReveal } from '../hooks/useReveal'
import { gsap, pad, ScrollTrigger, useGSAP } from '../lib/motion'
import { vi } from '../lib/style'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const today = new Date()
const NOW: Month = { label: 'Present', year: today.getFullYear(), month: today.getMonth() + 1 }

const index = (m: Month) => m.year * 12 + (m.month - 1)
/** Months in a role, counting both the first and the last. */
const monthsIn = (r: Role) => index(r.end ?? NOW) - index(r.start) + 1
const duration = (months: number) => {
  const y = Math.floor(months / 12)
  const m = months % 12
  return `${y ? `${y} yr ` : ''}${m ? `${m} mo${m > 1 ? 's' : ''}` : ''}`.trim()
}

// The ruler spans the whole career, from the first role's first month to now.
const first = roles.reduce((a, r) => (index(r.start) < index(a) ? r.start : a), roles[0].start)
const span = index(NOW) - index(first) + 1
const ticks = Array.from({ length: span }, (_, i) => {
  const n = index(first) + i
  const month = n % 12
  return { label: MONTHS[month], year: i === 0 || month === 0 ? Math.floor(n / 12) : undefined }
})
const career = duration(span)

/** `exhibit`: the id of a banner to make room for between the role's facts and its duties. */
function Job({ role, number, exhibit }: { role: Role; number: number; exhibit?: string }) {
  const aside = useReveal<HTMLDivElement>(0.2)
  const months = monthsIn(role)
  return (
    <article className="job">
      <div className="job__aside" ref={aside}>
        <p className="job__period mono fade">
          <span className="job__dates" data-scramble>
            {role.start.label} — {role.end?.label ?? 'Present'}
          </span>{' '}
          · {duration(months)}
          {!role.end && <span className="job__now">Current</span>}
        </p>
        <h3 className="job__company">
          <span className="rise" style={vi(1)}>
            <span>{role.company}</span>
          </span>
        </h3>
        <p className="job__role fade" style={vi(2)}>
          {role.role}
        </p>
        <p className="job__place fade" style={vi(3)}>
          {role.place}
        </p>
        <dl className="job__facts fade" style={vi(4)}>
          <div>
            <dt>Months in the role</dt>
            <dd>{pad(months)}</dd>
          </div>
          <div>
            <dt>Core responsibilities</dt>
            <dd>{pad(role.responsibilities.length)}</dd>
          </div>
        </dl>
        <p className="label fade" style={vi(5)}>
          Day-to-day stack
        </p>
        <ul className="job__stack fade" style={vi(5)}>
          {role.stack.map((s) => (
            <li key={s} className="tag">
              {s}
            </li>
          ))}
        </ul>
      </div>

      {exhibit && <ExhibitWindow id={exhibit} />}
      <div className="job__main">
        <p className="label" style={{ marginTop: 0 }}>
          {pad(number)} · What I did
        </p>
        <p className="job__summary">{role.summary}</p>
        <div className="duties">
          {/* The timeline draws itself down the list as you read. */}
          <svg className="duties__line" viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="duties__track" d="M1 0V100" />
            <path className="duties__draw" d="M1 0V100" pathLength={1} />
          </svg>
          <ol>
            {role.responsibilities.map((r, i) => (
              <li key={r} className="duty">
                <span className="duty__num mono">{pad(i + 1)}</span>
                <span className="duty__text">{r}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </article>
  )
}

export function Experience() {
  const root = useRef<HTMLElement>(null)
  const head = useReveal<HTMLDivElement>(0.3)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The ruler fills across the whole career as you read down the roles.
        gsap.fromTo(
          '.ruler',
          { '--fill': 0 },
          {
            '--fill': 1,
            ease: 'none',
            scrollTrigger: { trigger: '.jobs', start: 'top 75%', end: 'bottom 70%', scrub: 0.4 },
          },
        )
        gsap.from('.ruler__tick', {
          scaleY: 0,
          transformOrigin: '50% 100%',
          duration: 0.9,
          stagger: 0.025,
          ease: 'expo.out',
          scrollTrigger: { trigger: '.ruler', start: 'top 85%', once: true },
        })
        gsap.from('.ruler__band', {
          scaleX: 0,
          transformOrigin: '0 50%',
          duration: 1.4,
          stagger: 0.2,
          ease: 'expo.inOut',
          scrollTrigger: { trigger: '.ruler', start: 'top 85%', once: true },
        })
        gsap.utils.toArray<HTMLElement>('.job').forEach((job) => {
          // SVG line drawing: the stroke is revealed from the top as the role scrolls past.
          gsap.fromTo(
            job.querySelector('.duties__draw'),
            { strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              ease: 'none',
              scrollTrigger: { trigger: job.querySelector('.duties'), start: 'top 70%', end: 'bottom 65%', scrub: 0.4 },
            },
          )
          gsap.from(job.querySelector('.job__summary'), {
            y: 30,
            opacity: 0,
            duration: 1.1,
            ease: 'expo.out',
            scrollTrigger: { trigger: job, start: 'top 80%', once: true },
          })
        })
        gsap.utils.toArray<HTMLElement>('.duty').forEach((el) => {
          ScrollTrigger.create({
            trigger: el,
            start: 'top 65%',
            onEnter: () => el.classList.add('is-active'),
            onLeaveBack: () => el.classList.remove('is-active'),
          })
          gsap.from(el.querySelector('.duty__text'), {
            y: 26,
            opacity: 0,
            duration: 1,
            ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          })
        })
      })
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('.ruler', { '--fill': 1 })
        gsap.set('.duties__draw', { strokeDashoffset: 0 })
        gsap.utils.toArray<HTMLElement>('.duty').forEach((el) => el.classList.add('is-active'))
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section id="experience" ref={root} className="section experience" aria-labelledby="experience-title">
      <div className="wrap">
        <div className="section-head" ref={head}>
          <p className="section-head__kicker mono">
            <span>04 — Experience</span>
            <span data-scramble>
              {first.label} — Present · {career}
            </span>
          </p>
          <h2 id="experience-title" className="section-head__title">
            <span className="rise" style={vi(0)}>
              <span>Where I’ve</span>
            </span>
            <span className="rise tone" style={vi(1)}>
              <span>been shipping.</span>
            </span>
          </h2>
          <p className="section-head__note fade" style={vi(2)}>
            A year and more building business applications in-house, then websites for clients of my own, all of it
            shipped end to end.
          </p>
        </div>

        <div className="ruler" style={{ '--months': span } as CSSProperties} aria-hidden="true">
          <div className="ruler__ticks">
            {ticks.map((m, i) => (
              <span className="ruler__tick" key={i} data-year={m.year}>
                <span className="mono">{m.label}</span>
              </span>
            ))}
          </div>
          <div className="ruler__bands">
            {[...roles].reverse().map((r) => (
              <span
                key={r.company}
                className={`ruler__band${r.end ? '' : ' is-current'}`}
                style={{ '--from': index(r.start) - index(first), '--span': monthsIn(r) } as CSSProperties}
              >
                <span className="mono">{r.company}</span>
              </span>
            ))}
          </div>
          <span className="ruler__fill" />
        </div>

        <div className="jobs">
          {roles.map((r, i) => (
            // On small screens each role is preceded by its banner, and the current one
            // also shows its client-work banner (ids match `world/exhibits.ts`).
            <Fragment key={r.company}>
              <ExhibitWindow id={r.end ? 'exp-inhouse' : 'exp-now'} />
              <Job role={r} number={i + 1} exhibit={r.end ? undefined : 'exp-live'} />
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  )
}
