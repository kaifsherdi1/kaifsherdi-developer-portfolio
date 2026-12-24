import { useRef } from 'react'
import { Sparkles } from 'lucide-react'
import { profile, projects, roles } from '../data/content'
import { useSite } from '../context/site'
import { useLocalTime } from '../hooks/useLocalTime'
import { useMedia } from '../hooks/useMedia'
import { gsap, prefersReducedMotion, useGSAP } from '../lib/motion'
import { Pill } from '../components/Pill'
import { SplitChars } from '../components/SplitChars'
import { vi } from '../lib/style'

// Facts for the corner badge, counted from the content rather than typed in.
const current = roles.find((r) => !r.end) ?? roles[0]
const liveCount = projects.filter((p) => p.live).length

export function Hero() {
  const { entered, goTo } = useSite()
  // A phone has no room for a third button beside the other two: there the resume link sits
  // in the details at the foot of the hero instead.
  const narrow = useMedia('(max-width: 520px)')
  const root = useRef<HTMLElement>(null)
  const time = useLocalTime(profile.timeZone)

  // Intro (2D fallback only; with the 3D world the name rises on the plaza instead).
  useGSAP(
    () => {
      if (!entered || prefersReducedMotion()) return
      gsap.from('.hero__name .split-char', {
        yPercent: 118,
        duration: 1.35,
        stagger: 0.032,
        ease: 'expo.out',
        delay: 0.1,
      })
    },
    { scope: root, dependencies: [entered] },
  )

  // Scroll-out: the copy lifts away as you walk into the hall (desktop, motion allowed).
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
        const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
        gsap.to('.hero__name', { yPercent: 38, ease: 'none', scrollTrigger: st })
        gsap.fromTo('.hero__lead', { y: 0, opacity: 1 }, { y: -90, opacity: 0.1, ease: 'none', scrollTrigger: st })
        gsap.fromTo('.hero__badge', { y: 0, opacity: 1 }, { y: -70, opacity: 0, ease: 'none', scrollTrigger: st })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section id="home" ref={root} className={`hero${entered ? ' is-in' : ''}`} aria-labelledby="hero-name">
      <div className="hero__inner wrap">
        <div className="hero__lead">
          <p className="hero__title">
            {profile.headline.map((line, i) => (
              <span key={line} className={`rise${i > 0 ? ' tone' : ''}`} style={vi(i)}>
                <span>{line}</span>
              </span>
            ))}
          </p>
          <p className="hero__statement fade" style={vi(3)}>
            {profile.statement}
          </p>
          <div className="hero__actions fade" style={vi(4)}>
            <Pill
              solid
              arrow="down"
              href="#projects"
              onClick={(e) => {
                e.preventDefault()
                goTo('projects')
              }}
            >
              Explore my work
            </Pill>
            <Pill
              arrow="right"
              href="#contact"
              onClick={(e) => {
                e.preventDefault()
                goTo('contact')
              }}
            >
              Let’s talk
            </Pill>
            {!narrow && (
              <Pill arrow="down" href={profile.resume.href} download={profile.resume.fileName} cursor="Download">
                Download resume
              </Pill>
            )}
          </div>
          <p className="hero__avail mono fade" style={vi(5)}>
            <i className="pulse-dot" aria-hidden="true" />
            {profile.availabilityLong}
          </p>
        </div>

        <aside className="hero__badge fade" style={vi(5)} aria-label="Currently">
          <Sparkles className="hero__badge-icon" aria-hidden="true" />
          <p className="hero__badge-title">
            {current.role}
            <span>since {current.start.label}</span>
          </p>
          <p className="hero__badge-note">
            {projects.length} selected projects,
            <br />
            {liveCount} live on the web
          </p>
        </aside>

        <h1 id="hero-name" className="hero__name">
          <SplitChars text={profile.name} />
        </h1>

        <div className="hero__foot fade" style={vi(7)}>
          <dl className="hero__meta">
            <div>
              <dt>Role</dt>
              <dd>{profile.title}</dd>
            </div>
            <div>
              <dt>Stack</dt>
              <dd>{profile.subtitle.replace(' Developer', '')}</dd>
            </div>
            <div>
              <dt>Experience</dt>
              <dd>{profile.experience}, professional</dd>
            </div>
            <div>
              <dt>Based in</dt>
              <dd>{profile.location}</dd>
            </div>
            <div>
              <dt>Local time</dt>
              <dd>
                <time>{time}</time> IST
              </dd>
            </div>
            {narrow && (
              <div>
                <dt>Resume</dt>
                <dd>
                  <a className="link" href={profile.resume.href} download={profile.resume.fileName}>
                    Download PDF
                  </a>
                </dd>
              </div>
            )}
          </dl>
          <a
            className="hero__scroll"
            href="#about"
            onClick={(e) => {
              e.preventDefault()
              goTo('about')
            }}
          >
            <span>Scroll</span>
            <i aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  )
}
