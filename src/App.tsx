import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LazyMotion } from 'framer-motion'
import { sections } from './data/content'
import type { SectionId } from './data/content'
import { SiteContext } from './context/site'
import type { SiteState } from './context/site'
import { ScrollTrigger } from './lib/motion'
import { initSmoothScroll, scrollToTarget, setScrollLocked } from './lib/scroll'
import { scrambleOnEnter } from './lib/scramble'
import { Cursor } from './components/Cursor'
import { Marquee } from './components/Marquee'
import { Nav } from './components/Nav'
import { Preloader } from './components/Preloader'
import { Stage } from './components/Stage'
import { Wayfinder } from './components/Wayfinder'
import { Wipe } from './components/Wipe'
import { World } from './world/World'
import { world } from './world/state'
import type { WipeHandle } from './components/Wipe'
import { Hero } from './sections/Hero'
import { About } from './sections/About'
import { Expertise } from './sections/Expertise'
import { Experience } from './sections/Experience'
import { Projects } from './sections/Projects'
import { Education } from './sections/Education'
import { Contact } from './sections/Contact'
import { Footer } from './sections/Footer'
import { CaseStudy } from './sections/CaseStudy'

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
const loadMotionFeatures = () => import('./lib/motionFeatures').then((m) => m.default)

export default function App() {
  const [entered, setEntered] = useState(false)
  const [active, setActive] = useState(0)
  const [caseSlug, setCaseSlug] = useState<string | null>(null)
  const wipe = useRef<WipeHandle>(null)
  const opener = useRef<HTMLElement | null>(null)
  const busy = useRef(false)
  // The 3D world: 'loading' until it is drawing ('ready') or has given up ('failed').
  const [stage, setStage] = useState<'loading' | 'ready' | 'failed'>('loading')
  const activeRef = useRef(0)

  // Smooth scrolling for the lifetime of the app; always start at the top.
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    return initSmoothScroll()
  }, [])

  // Hold the page still behind the preloader.
  useEffect(() => {
    setScrollLocked(!entered)
    if (!entered) return
    ScrollTrigger.refresh()
    const id = window.location.hash.slice(1)
    if (sections.some((s) => s.id === id)) window.setTimeout(() => scrollToTarget(id), 400)
  }, [entered])

  // Section labels decode as they arrive.
  useEffect(() => (entered ? scrambleOnEnter() : undefined), [entered])

  // Section tracking: active nav item and the day / night atmosphere.
  // Over the 3D plaza the sky is heavy and dark, so the opening section reads as night.
  const themeFor = useCallback((i: number) => {
    const s = sections[i]
    return s.id === 'home' && world.ready ? 'night' : s.theme
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = themeFor(activeRef.current)
    const triggers = sections.map((s, i) =>
      ScrollTrigger.create({
        trigger: `#${s.id}`,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => {
          if (!self.isActive) return
          activeRef.current = i
          document.documentElement.dataset.section = s.id
          setActive(i)
          document.documentElement.dataset.theme = themeFor(i)
        },
      }),
    )
    // Layout settles once web fonts land.
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    return () => triggers.forEach((t) => t.kill())
  }, [themeFor])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('has-world', stage === 'ready')
    root.dataset.theme = themeFor(activeRef.current)
    if (stage === 'ready') ScrollTrigger.refresh()
  }, [stage, themeFor])

  // Nothing to draw behind a full-screen case study.
  useEffect(() => {
    world.paused = caseSlug !== null
  }, [caseSlug])

  const worldReady = useCallback(() => setStage('ready'), [])
  const worldFailed = useCallback(() => setStage('failed'), [])

  const goTo = useCallback((id: SectionId) => scrollToTarget(id), [])

  const openProject = useCallback(async (slug: string, from?: HTMLElement | null) => {
    if (busy.current) return
    busy.current = true
    opener.current = from ?? (document.activeElement as HTMLElement | null)
    await wipe.current?.cover()
    setScrollLocked(true)
    setCaseSlug(slug)
    await nextFrame()
    await wipe.current?.reveal()
    busy.current = false
  }, [])

  const closeProject = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    await wipe.current?.cover()
    setCaseSlug(null)
    setScrollLocked(false)
    await nextFrame()
    opener.current?.focus({ preventScroll: true })
    await wipe.current?.reveal()
    busy.current = false
  }, [])

  const site = useMemo<SiteState>(() => ({ entered, active, goTo, openProject }), [entered, active, goTo, openProject])
  const reveal = useCallback(() => setEntered(true), [])

  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <SiteContext.Provider value={site}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="sky sky--day" aria-hidden="true" />
        <div className="sky sky--night" aria-hidden="true" />
        <World entered={entered} onReady={worldReady} onFail={worldFailed} />
        {stage === 'failed' && <Stage />}

        <div inert={caseSlug ? true : undefined}>
          <Nav />
          <Wayfinder />
          <main id="main" tabIndex={-1}>
            <Hero />
            <About />
            <Expertise />
            <Marquee />
            <Experience />
            <Projects />
            <Education />
            <Contact />
          </main>
          <Footer />
        </div>

        {caseSlug && <CaseStudy slug={caseSlug} onClose={closeProject} onStep={setCaseSlug} />}
        <Wipe ref={wipe} />
        <Preloader onReveal={reveal} />
        <Cursor />
      </SiteContext.Provider>
    </LazyMotion>
  )
}
