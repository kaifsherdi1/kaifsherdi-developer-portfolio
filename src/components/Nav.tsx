import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { profile, sections } from '../data/content'
import type { SectionId } from '../data/content'
import { useSite } from '../context/site'
import { useLocalTime } from '../hooks/useLocalTime'
import { pad, ScrollTrigger } from '../lib/motion'
import { setScrollLocked } from '../lib/scroll'
import { Mark } from './Icons'
import { Roll } from './Roll'

const ease = [0.65, 0, 0.35, 1] as const

export function Nav() {
  const { active, goTo, entered } = useSite()
  const [open, setOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const markerRef = useRef<HTMLSpanElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const time = useLocalTime(profile.timeZone)

  // Sliding marker behind the active link.
  useLayoutEffect(() => {
    const place = () => {
      const list = listRef.current
      const marker = markerRef.current
      const link = list?.querySelectorAll('a')[active]
      if (!list || !marker || !link) return
      marker.style.width = `${link.offsetWidth}px`
      marker.style.transform = `translateX(${link.offsetLeft}px)`
    }
    place()
    window.addEventListener('resize', place)
    document.fonts?.ready.then(place)
    return () => window.removeEventListener('resize', place)
  }, [active])

  // Reading progress bar.
  useEffect(() => {
    // Set on the bar itself: on the nav, the change would restyle every element inside it.
    const bar = navRef.current?.querySelector<HTMLElement>('.nav__progress')
    if (!bar) return
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => bar.style.setProperty('--progress', self.progress.toFixed(4)),
    })
    return () => st.kill()
  }, [])

  // Menu: lock scroll, Escape closes, focus moves in and back out.
  useEffect(() => {
    if (!open) return
    setScrollLocked(true)
    const first = menuRef.current?.querySelector<HTMLElement>('a')
    first?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
      if (e.key === 'Tab' && menuRef.current) {
        const focusables = [toggleRef.current, ...menuRef.current.querySelectorAll<HTMLElement>('a')].filter(
          Boolean,
        ) as HTMLElement[]
        const i = focusables.indexOf(document.activeElement as HTMLElement)
        const next = e.shiftKey ? i - 1 : i + 1
        if (next < 0 || next >= focusables.length) {
          e.preventDefault()
          focusables[(next + focusables.length) % focusables.length].focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      setScrollLocked(false)
    }
  }, [open])

  // Close the menu if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1121px)')
    const onChange = () => mq.matches && setOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const go = (e: MouseEvent, id: SectionId) => {
    e.preventDefault()
    setOpen(false)
    // Let the menu release the scroll lock before travelling.
    requestAnimationFrame(() => goTo(id))
  }

  return (
    <>
      <m.header
        ref={navRef}
        className="nav"
        data-open={open}
        initial={{ opacity: 0, y: -18 }}
        animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: -18 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: entered ? 0.7 : 0 }}
      >
        <div className="nav__progress" aria-hidden="true" />
        <a className="nav__brand glass" href="#home" onClick={(e) => go(e, 'home')}>
          <Mark className="nav__mark" />
          <span>{profile.name}</span>
        </a>

        <nav className="nav__bar glass" aria-label="Sections">
          <div className="nav__list" ref={listRef}>
            <span className="nav__marker" ref={markerRef} aria-hidden="true" />
            <ol className="nav__items">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} aria-current={active === i ? 'true' : undefined} onClick={(e) => go(e, s.id)}>
                    <span className="nav__num" aria-hidden="true">
                      {pad(i + 1)}
                    </span>
                    <Roll text={s.label} />
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="nav__side">
          <a className="nav__status glass" href="#contact" onClick={(e) => go(e, 'contact')}>
            <i className="pulse-dot" aria-hidden="true" />
            {profile.availability}
          </a>
          <button
            ref={toggleRef}
            type="button"
            className="nav__toggle"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span>{open ? 'Close' : 'Menu'}</span>
            <span className="nav__toggle-icon" aria-hidden="true" />
          </button>
        </div>
      </m.header>

      <AnimatePresence>
        {open && (
          <m.div
            id="site-menu"
            ref={menuRef}
            className="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            data-lenis-prevent
            initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            transition={{ duration: 0.76, ease }}
          >
            <ol className="menu__list">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <m.a
                    href={`#${s.id}`}
                    aria-current={active === i ? 'true' : undefined}
                    onClick={(e) => go(e, s.id)}
                    initial={{ y: '110%' }}
                    animate={{ y: '0%' }}
                    exit={{ y: '110%', transition: { duration: 0.35, ease } }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.18 + i * 0.055 }}
                  >
                    <span className="menu__num mono">{pad(i + 1)}</span>
                    <span>{s.label}</span>
                  </m.a>
                </li>
              ))}
            </ol>
            <m.div
              className="menu__foot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.55, duration: 0.6 } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              <a className="link" href={`mailto:${profile.email}`}>
                {profile.email}
              </a>
              <a className="link" href={profile.resume.href} download={profile.resume.fileName}>
                Download resume
              </a>
              <span className="mono">
                {profile.location} · {time} IST
              </span>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  )
}
