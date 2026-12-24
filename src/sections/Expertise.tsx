import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { projects, skillGroups, skills } from '../data/content'
import type { SkillGroupId } from '../data/content'
import { useSite } from '../context/site'
import { useMedia } from '../hooks/useMedia'
import { gsap, hasFinePointer, pad, prefersReducedMotion, ScrollTrigger } from '../lib/motion'
import { ArrowUpRight } from '../components/Icons'

const GOLDEN = Math.PI * (3 - Math.sqrt(5))

/** Projects that exercise a skill. */
const projectsUsing = (id: string) => projects.filter((p) => p.skills.includes(id))

/** Skills that most often ship alongside `id` across the showcased projects. */
function pairedWith(id: string) {
  const used = projectsUsing(id)
  const counts = new Map<string, number>()
  for (const p of used) for (const s of p.skills) if (s !== id) counts.set(s, (counts.get(s) ?? 0) + 1)
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s)
  const group = skills.find((s) => s.id === id)?.group
  const fallback = skills.filter((s) => s.group === group && s.id !== id).map((s) => s.id)
  return (ranked.length ? ranked : fallback).slice(0, 6).map((sid) => skills.find((s) => s.id === sid)!)
}

export function Expertise() {
  const { openProject } = useSite()
  const [group, setGroup] = useState<SkillGroupId>('frontend')
  const [selected, setSelected] = useState<string | null>(null)
  const desktop = useMedia('(min-width: 901px)')
  const section = useRef<HTMLElement>(null)
  const field = useRef<HTMLUListElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  const groupRef = useRef(group)
  const selectedRef = useRef(selected)
  // The orbit loop reads the latest choice without re-subscribing.
  useEffect(() => {
    groupRef.current = group
    selectedRef.current = selected
  }, [group, selected])

  const groupInfo = skillGroups.find((g) => g.id === group)!
  const groupSkills = useMemo(() => skills.filter((s) => s.group === group), [group])
  const skill = selected ? skills.find((s) => s.id === selected) : undefined

  const chooseGroup = (id: SkillGroupId) => {
    setGroup(id)
    setSelected(null)
  }
  const chooseSkill = (id: string | null) => {
    if (id) setGroup(skills.find((s) => s.id === id)!.group)
    setSelected(id)
  }

  // Desktop: the pinned scroll walks through the three disciplines.
  useEffect(() => {
    if (!desktop || !section.current) return
    let band = -1
    const st = ScrollTrigger.create({
      trigger: section.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const p = self.progress
        progress.current?.querySelectorAll<HTMLElement>('i').forEach((el, i) => {
          el.style.setProperty('--p', String(Math.min(1, Math.max(0, p * 3 - i))))
        })
        const next = Math.min(2, Math.floor(p * 3))
        if (next !== band) {
          band = next
          if (self.isActive || p >= 1) {
            setGroup(skillGroups[next].id)
            setSelected(null)
          }
        }
      },
    })
    return () => st.kill()
  }, [desktop])

  // Skill labels orbit on a sphere; scroll turns it. Desktop: the pointer tilts it and it
  // fills the stage behind the cards. Phones and tablets: it sits in its own square above
  // them, and a sideways drag spins it (vertical drags still scroll the page).
  useEffect(() => {
    const ul = field.current
    if (!ul || !section.current) return
    const labels = Array.from(ul.querySelectorAll<HTMLElement>('.field__label'))
    const n = labels.length
    // The field's size, kept by an observer: read every frame, it would force a style and
    // layout pass after the frame's other writes.
    let w = ul.clientWidth
    let h = ul.clientHeight
    const sized = new ResizeObserver(() => {
      w = ul.clientWidth
      h = ul.clientHeight
    })
    sized.observe(ul)
    const points = labels.map((_, i) => {
      const y = 1 - (i / (n - 1)) * 2
      const r = Math.sqrt(1 - y * y)
      return { x: Math.cos(GOLDEN * i) * r, y, z: Math.sin(GOLDEN * i) * r }
    })
    const reduced = prefersReducedMotion()
    let spin = 0
    let tiltX = 0.22
    let tiltTarget = 0.22
    let yaw = 0
    let yawTarget = 0
    let hover = false
    let scrollTurn = 0
    let drag: { x: number; id: number } | null = null
    let fling = 0

    const st = ScrollTrigger.create({
      trigger: section.current,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => (scrollTurn = self.progress * Math.PI * 2.2),
    })
    const onMove = (e: PointerEvent) => {
      tiltTarget = 0.22 + (e.clientY / window.innerHeight - 0.5) * 0.5
      yawTarget = (e.clientX / window.innerWidth - 0.5) * 0.6
    }
    const enter = () => (hover = true)
    const leave = () => (hover = false)
    labels.forEach((l) => {
      l.addEventListener('pointerenter', enter)
      l.addEventListener('pointerleave', leave)
      l.addEventListener('focus', enter)
      l.addEventListener('blur', leave)
    })
    if (hasFinePointer() && !reduced) window.addEventListener('pointermove', onMove, { passive: true })

    const down = (e: PointerEvent) => {
      if (desktop || e.pointerType === 'mouse') return
      drag = { x: e.clientX, id: e.pointerId }
      fling = 0
    }
    const dragMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      drag.x = e.clientX
      yaw += dx * 0.008
      yawTarget = yaw
      fling = dx * 0.008
    }
    const up = () => (drag = null)
    ul.addEventListener('pointerdown', down)
    ul.addEventListener('pointermove', dragMove)
    ul.addEventListener('pointerup', up)
    ul.addEventListener('pointercancel', up)

    const render = (_t: number, dt: number) => {
      if (!st.isActive) return // off-screen: no work
      const s = Math.min(1.5, dt / 16.7)
      if (!reduced) spin += (hover ? 0.0004 : 0.0022) * s
      // A released drag keeps turning for a moment.
      if (!drag && Math.abs(fling) > 1e-4) {
        yaw += fling * s
        yawTarget = yaw
        fling *= Math.pow(0.94, s)
      }
      tiltX += (tiltTarget - tiltX) * 0.05 * s
      yaw += (yawTarget - yaw) * 0.05 * s
      const angle = (reduced ? 0 : scrollTurn) + spin + yaw
      const cx = w * (desktop ? 0.43 : 0.5)
      const cy = h * (desktop ? 0.6 : 0.5)
      const R = desktop ? Math.min(w * 0.27, h * 0.33) : Math.min(w * 0.27, h * 0.4)
      const cosA = Math.cos(angle)
      const sinA = Math.sin(angle)
      const cosT = Math.cos(tiltX)
      const sinT = Math.sin(tiltX)
      const g = groupRef.current
      const sel = selectedRef.current

      for (let i = 0; i < n; i++) {
        const p = points[i]
        // rotate around Y, then tilt around X
        const x1 = p.x * cosA + p.z * sinA
        const z1 = -p.x * sinA + p.z * cosA
        const y2 = p.y * cosT - z1 * sinT
        const z2 = p.y * sinT + z1 * cosT
        const depth = (z2 + 1) / 2 // 0 back … 1 front
        const scale = 0.7 + depth * 0.45
        const label = labels[i]
        const inGroup = label.dataset.group === g
        const isSel = label.dataset.id === sel
        const alpha = (0.18 + depth * 0.82) * (inGroup || isSel ? 1 : 0.55)
        label.style.transform = `translate3d(${cx + x1 * R * 1.25}px, ${cy + y2 * R}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`
        label.style.opacity = alpha.toFixed(3)
        label.style.zIndex = String(Math.round(depth * 100))
      }
    }
    gsap.ticker.add(render)
    return () => {
      gsap.ticker.remove(render)
      sized.disconnect()
      st.kill()
      window.removeEventListener('pointermove', onMove)
      ul.removeEventListener('pointerdown', down)
      ul.removeEventListener('pointermove', dragMove)
      ul.removeEventListener('pointerup', up)
      ul.removeEventListener('pointercancel', up)
      labels.forEach((l) => {
        l.removeEventListener('pointerenter', enter)
        l.removeEventListener('pointerleave', leave)
        l.removeEventListener('focus', enter)
        l.removeEventListener('blur', leave)
      })
    }
  }, [desktop])

  const used = skill ? projectsUsing(skill.id) : []

  return (
    <section id="expertise" ref={section} className="expertise" aria-labelledby="expertise-title">
      <div className="expertise__stage">
        {/* A visual flourish; keyboard and screen-reader users get the same choices from the chips and panel. */}
        <ul className="field" ref={field} aria-hidden="true">
          {skills.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className="field__label"
                tabIndex={-1}
                data-id={s.id}
                data-group={s.group}
                data-dim={s.group !== group && selected !== s.id}
                aria-pressed={selected === s.id}
                onClick={() => chooseSkill(selected === s.id ? null : s.id)}
              >
                {s.label}
              </button>
            </li>
          ))}
        </ul>

        <header className="expertise__head card">
          <p className="kicker mono">
            <span>03 — Expertise</span>
            <span>{pad(skills.length)} technologies</span>
          </p>
          <h2 id="expertise-title" className="expertise__title">
            What I build
            <span className="tone"> with.</span>
          </h2>
          <p className="expertise__intro">
            No skill bars, no invented percentages. Pick a discipline, then a technology, and see where it shows up in
            my work.
          </p>
          <div className="expertise__filters" role="group" aria-label="Disciplines">
            {skillGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`pill expertise__filter${group === g.id ? ' pill--solid' : ''}`}
                aria-pressed={group === g.id}
                onClick={() => chooseGroup(g.id)}
              >
                {g.title}
              </button>
            ))}
          </div>
          <div className="expertise__progress" ref={progress} aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <ul className="expertise__chips" aria-label={`${groupInfo.title} technologies`}>
            {groupSkills.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={`pill${selected === s.id ? ' pill--solid' : ''}`}
                  aria-pressed={selected === s.id}
                  onClick={() => chooseSkill(selected === s.id ? null : s.id)}
                >
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        </header>

        <aside className="expertise__panel card" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={skill?.id ?? group}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            >
              {skill ? (
                <>
                  <p className="kicker mono">
                    <span>{groupInfo.title}</span>
                    <span>
                      {pad(groupSkills.findIndex((s) => s.id === skill.id) + 1)} / {pad(groupSkills.length)}
                    </span>
                  </p>
                  <h3 className="panel__title">{skill.label}</h3>
                  <p className="panel__meta">
                    {used.length > 0
                      ? `Used in ${used.length} of ${projects.length} selected projects`
                      : skill.note
                        ? skill.note
                        : skill.group === 'tools'
                          ? 'Part of my everyday toolkit'
                          : `A core ${groupInfo.title.toLowerCase()} skill in my day-to-day work`}
                  </p>
                  {used.length > 0 && (
                    <ul className="rows">
                      {used.map((p) => (
                        <li key={p.slug}>
                          <button
                            type="button"
                            data-cursor="Open"
                            onClick={(e) => openProject(p.slug, e.currentTarget)}
                          >
                            <span className="rows__title">{p.title}</span>
                            <ArrowUpRight className="rows__arrow" />
                            <span className="rows__note">{p.category}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="label">
                    {used.length > 0 ? 'Most often shipped with' : `More ${groupInfo.title.toLowerCase()}`}
                  </p>
                  <ul className="panel__tags">
                    {pairedWith(skill.id).map((s) => (
                      <li key={s.id}>
                        <button type="button" className="tag tag--button" onClick={() => chooseSkill(s.id)}>
                          {s.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="tag tag--button"
                    style={{ marginTop: '1.1rem' }}
                    onClick={() => chooseSkill(null)}
                  >
                    ← All {groupInfo.title.toLowerCase()}
                  </button>
                </>
              ) : (
                <>
                  <p className="kicker mono">
                    <span>{pad(groupSkills.length)} technologies</span>
                    <span>{pad(skillGroups.findIndex((g) => g.id === group) + 1)} / 03</span>
                  </p>
                  <h3 className="panel__title">{groupInfo.title}</h3>
                  <p className="panel__text">{groupInfo.description}</p>
                  <ul className="rows">
                    {groupSkills.map((s) => {
                      const n = projectsUsing(s.id).length
                      return (
                        <li key={s.id}>
                          <button type="button" onClick={() => chooseSkill(s.id)}>
                            <span className="rows__title">{s.label}</span>
                            <span className="mono soft">{n > 0 ? `${n} project${n > 1 ? 's' : ''}` : '—'}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </m.div>
          </AnimatePresence>
        </aside>
      </div>
    </section>
  )
}
