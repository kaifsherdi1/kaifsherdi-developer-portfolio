import { useRef, useState } from 'react'
import { projects } from '../data/content'
import type { Project } from '../data/content'
import { useSite } from '../context/site'
import { useMedia } from '../hooks/useMedia'
import { useReveal } from '../hooks/useReveal'
import { useTilt } from '../hooks/useTilt'
import { gsap, pad, prefersReducedMotion, ScrollTrigger, useGSAP } from '../lib/motion'
import { vi } from '../lib/style'
import { Blueprint } from '../components/Blueprint'
import { ArrowUpRight } from '../components/Icons'
import { Pill } from '../components/Pill'

const host = (url?: string) => (url ? new URL(url).host.replace(/^www\./, '') : undefined)

/**
 * Screenshot (when one exists) or the system sketch, framed like a browser window.
 * The bar sits above the page rather than on it, and the 16:10 viewport matches the
 * 1440 × 900 captures exactly, so every screenshot is shown whole.
 */
export function ProjectVisual({ project, eager = false }: { project: Project; eager?: boolean }) {
  return (
    <div className="work__frame">
      <div className="work__chrome mono" aria-hidden="true">
        <span className="work__dots">
          <i />
          <i />
          <i />
        </span>
        <span className="work__url">{host(project.live) ?? 'system sketch · private project'}</span>
      </div>
      <div className="work__shot">
        {project.image ? (
          <img
            src={`${project.image.base}-1440.webp`}
            srcSet={`${project.image.base}-800.webp 800w, ${project.image.base}-1440.webp 1440w`}
            sizes="(max-width: 1020px) 94vw, 60vw"
            width={1440}
            height={Math.round(1440 / project.image.ratio)}
            alt={project.image.alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
          />
        ) : (
          <Blueprint data={project.blueprint} title={project.title} caption={false} />
        )}
      </div>
    </div>
  )
}

/** Number, title, summary, stack and links: shared by both layouts. */
function Info({ project, index }: { project: Project; index: number }) {
  const { openProject } = useSite()
  return (
    <>
      <p className="work__kicker mono fade">
        <span>
          {pad(index + 1)} / {pad(projects.length)}
        </span>
        <span>{project.category}</span>
      </p>
      <h3 className="work__title">
        <span className="rise" style={vi(1)}>
          <span>{project.title}</span>
        </span>
      </h3>
      <p className="work__summary fade" style={vi(2)}>
        {project.summary}
      </p>
      <ul className="slash-list fade" style={vi(3)} aria-label="Technologies">
        {project.stack.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <div className="work__actions fade" style={vi(4)}>
        <Pill solid arrow="right" onClick={(e) => openProject(project.slug, e.currentTarget)}>
          Case study
        </Pill>
        {project.live && (
          <Pill href={project.live} external arrow="out">
            Live website
          </Pill>
        )}
        {project.source && (
          <Pill href={project.source} external arrow="out">
            Source code
          </Pill>
        )}
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- list (tablet + mobile) */

function Work({ project, index }: { project: Project; index: number }) {
  const { openProject } = useSite()
  const info = useReveal<HTMLDivElement>(0.25)
  const tilt = useTilt<HTMLButtonElement>(3)
  const flip = index % 2 === 1

  return (
    <li className={`work${flip ? ' work--flip' : ''}`} data-exhibit={project.slug}>
      <button
        ref={tilt}
        type="button"
        className="work__media"
        data-cursor="View project"
        aria-label={`Open the ${project.title} case study`}
        onClick={(e) => openProject(project.slug, e.currentTarget)}
      >
        <ProjectVisual project={project} />
        <span className="work__hint" aria-hidden="true">
          Case study <ArrowUpRight style={{ width: '0.7rem' }} />
        </span>
      </button>
      <div className="work__info" ref={info}>
        <Info project={project} index={index} />
      </div>
    </li>
  )
}

function WorkList() {
  const root = useRef<HTMLOListElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('.work__frame').forEach((frame) => {
          // Window opens up as it rises into view…
          gsap.fromTo(
            frame,
            { clipPath: 'inset(12% 9% 12% 9% round 36px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 28px)',
              ease: 'none',
              scrollTrigger: { trigger: frame, start: 'top bottom', end: 'top 60%', scrub: 0.6 },
            },
          )
          // …while the screenshot settles to its true size (whole, uncropped) inside it.
          const visual = frame.querySelector('.work__shot > *')
          if (visual) {
            gsap.fromTo(
              visual,
              { scale: 1.1 },
              {
                scale: 1,
                ease: 'none',
                scrollTrigger: { trigger: frame, start: 'top bottom', end: 'top 60%', scrub: 0.6 },
              },
            )
          }
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <ol className="works" ref={root}>
      {projects.map((p, i) => (
        <Work key={p.slug} project={p} index={i} />
      ))}
    </ol>
  )
}

/* ---------------------------------------------------------------- story (desktop) */

function StoryItem({ project, index, active }: { project: Project; index: number; active: boolean }) {
  const info = useReveal<HTMLLIElement>(0.35)
  // `data-active`, not a class: useReveal adds `is-in` to the class list itself.
  return (
    <li className="story__item" ref={info} data-active={active} data-exhibit={project.slug}>
      <span className="story__num" aria-hidden="true">
        {pad(index + 1)}
      </span>
      <div className="story__card">
        <Info project={project} index={index} />
      </div>
    </li>
  )
}

/**
 * Desktop: the screenshots hold still in a pinned window while each project's story
 * scrolls past beside it. As a project's text arrives, its screenshot wipes up over the
 * previous one, so image and words always change together.
 *
 * With the 3D world on a wide screen, the project screens standing in the hall take the
 * window's place (the camera stops at each one as its text is read; `data-exhibit` is
 * what it lines up with). The window's button stays, unseen, over the screen in view, so
 * clicking that screen still opens the case study.
 */
function Story() {
  const { openProject } = useSite()
  const root = useRef<HTMLDivElement>(null)
  const frame = useTilt<HTMLButtonElement>(2.5)
  const [active, setActive] = useState(0)
  const [reduced] = useState(prefersReducedMotion)
  const project = projects[active]

  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>('.story__item')
      const slides = gsap.utils.toArray<HTMLElement>('.story__slide')
      const bar = root.current?.querySelector<HTMLElement>('.story__progress')

      items.forEach((item, i) =>
        ScrollTrigger.create({
          trigger: item,
          start: 'top 52%',
          end: 'bottom 52%',
          onToggle: (self) => self.isActive && setActive(i),
        }),
      )
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top 55%',
        end: 'bottom 55%',
        onUpdate: (self) => bar?.style.setProperty('--p', self.progress.toFixed(4)),
      })

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const visual = (el: Element) => el.querySelector('.work__shot > *')
        slides.forEach((slide, i) => {
          // Centred on the hand-off (top 52%), so each screenshot is whole while its text is read.
          const scrollTrigger = { trigger: items[i], start: 'top 72%', end: 'top 32%', scrub: 0.5 }
          if (i === 0) {
            // The window itself opens as the section arrives.
            gsap.fromTo(
              '.story__window',
              { clipPath: 'inset(10% 8% 10% 8% round 36px)' },
              {
                clipPath: 'inset(0% 0% 0% 0% round 28px)',
                ease: 'none',
                scrollTrigger: { trigger: root.current, start: 'top 90%', end: 'top 30%', scrub: 0.6 },
              },
            )
          } else {
            // Wipe up over the previous screenshot…
            gsap.fromTo(
              slide,
              { clipPath: 'inset(100% 0% 0% 0%)' },
              { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger },
            )
            // …while the new one settles to its true size (whole, uncropped).
            const next = visual(slide)
            if (next) gsap.fromTo(next, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger })
          }
        })
        // Each big number slides in from the side as its project arrives.
        items.forEach((item) => {
          gsap.fromTo(
            item.querySelector('.story__num'),
            { xPercent: -45, opacity: 0 },
            {
              xPercent: 0,
              opacity: 1,
              ease: 'none',
              scrollTrigger: { trigger: item, start: 'top 92%', end: 'top 40%', scrub: 0.6 },
            },
          )
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <div className="story" ref={root}>
      <ol className="story__list">
        {projects.map((p, i) => (
          <StoryItem key={p.slug} project={p} index={i} active={i === active} />
        ))}
      </ol>
      <div className="story__media">
        <button
          ref={frame}
          type="button"
          className="story__frame"
          data-cursor="View project"
          aria-label={`Open the ${project.title} case study`}
          onClick={(e) => openProject(project.slug, e.currentTarget)}
        >
          <span className="story__window">
            {projects.map((p, i) => (
              <span
                key={p.slug}
                className={`story__slide${reduced && i > active ? ' is-hidden' : ''}`}
                style={{ zIndex: i + 1 }}
              >
                <ProjectVisual project={p} />
              </span>
            ))}
          </span>
          <span className="work__hint" aria-hidden="true">
            Case study <ArrowUpRight style={{ width: '0.7rem' }} />
          </span>
        </button>
        <div className="story__meta mono" aria-hidden="true">
          <span className="story__count">
            <span key={active} className="story__tick">
              {pad(active + 1)}
            </span>
            <span className="soft"> / {pad(projects.length)}</span>
          </span>
          <span className="story__progress">
            <i />
          </span>
          <span key={project.slug} className="story__name">
            {project.title}
          </span>
        </div>
      </div>
    </div>
  )
}

export function Projects() {
  const head = useReveal<HTMLDivElement>(0.3)
  // Same breakpoint as the 3D layouts (`world/keys.ts`): side-by-side above it, windows below.
  const desktop = useMedia('(min-width: 1101px)')

  return (
    <section id="projects" className="section projects" aria-labelledby="projects-title">
      <div className="wrap">
        <div className="section-head" ref={head}>
          <p className="section-head__kicker mono">
            <span>05 — Selected work</span>
            <span>{pad(projects.length)} projects</span>
          </p>
          <h2 id="projects-title" className="section-head__title">
            <span className="rise" style={vi(0)}>
              <span>Things I’ve</span>
            </span>
            <span className="rise tone" style={vi(1)}>
              <span>built.</span>
            </span>
          </h2>
          <p className="section-head__note fade" style={vi(2)}>
            Storefronts, e-commerce, consultancy, architecture and business websites, from Laravel APIs and databases to
            the interfaces on top. Open any project for the full case study.
          </p>
        </div>
        {desktop ? <Story /> : <WorkList />}
      </div>
    </section>
  )
}
