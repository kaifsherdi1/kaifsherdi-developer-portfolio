import { useRef } from 'react'
import { ArrowUp } from 'lucide-react'
import { profile } from '../data/content'
import { useSite } from '../context/site'
import { useLocalTime } from '../hooks/useLocalTime'
import { gsap, useGSAP } from '../lib/motion'
import { Roll } from '../components/Roll'
import { SplitChars } from '../components/SplitChars'

const YEAR = new Date().getFullYear()

export function Footer() {
  const { goTo } = useSite()
  const root = useRef<HTMLElement>(null)
  const time = useLocalTime(profile.timeZone)

  // The name rises out of the floor as the page ends.
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The separator draws itself across the page, from the centre out.
        gsap.fromTo(
          '.footer__draw',
          { strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top 100%', end: 'top 55%', scrub: 0.6 },
          },
        )
        gsap.from('.split-char', {
          yPercent: 110,
          stagger: 0.03,
          ease: 'power3.out',
          scrollTrigger: { trigger: root.current, start: 'top 98%', end: 'bottom bottom', scrub: 0.8 },
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <footer ref={root} className="footer wrap">
      <p className="footer__name">
        <SplitChars text={profile.name} />
      </p>
      <svg className="footer__rule" viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true">
        <path className="footer__draw" d="M50 1 H100" pathLength={1} />
        <path className="footer__draw" d="M50 1 H0" pathLength={1} />
      </svg>
      <div className="footer__bar">
        <span>
          © {YEAR} {profile.name}
        </span>
        <span className="mono">Designed &amp; built with React, TypeScript &amp; GSAP</span>
        <span className="mono">
          {profile.location} · {time} IST
        </span>
        <a
          className="footer__top"
          href="#home"
          onClick={(e) => {
            e.preventDefault()
            goTo('home')
          }}
        >
          <Roll text="Back to top" />
          <span className="footer__arrow" aria-hidden="true">
            <ArrowUp />
            <ArrowUp />
          </span>
        </a>
      </div>
    </footer>
  )
}
