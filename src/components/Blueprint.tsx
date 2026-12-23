import { useId } from 'react'
import type { Blueprint as BlueprintData } from '../data/content'
import { prefersReducedMotion } from '../lib/motion'

const NODE_H = 26

type Props = { data: BlueprintData; title: string; caption?: boolean }

/**
 * A "system sketch": the stack and modules named in a project's description,
 * drawn as a diagram. Used where no screenshot exists, and labelled as such.
 */
export function Blueprint({ data, title, caption = true }: Props) {
  const uid = useId().replace(/:/g, '')
  const byId = new Map(data.nodes.map((n) => [n.id, n]))
  const animate = typeof window !== 'undefined' && !prefersReducedMotion()

  const paths = data.links.map(([a, b]) => {
    const s = byId.get(a)!
    const t = byId.get(b)!
    const sw = s.w ?? 120
    const tw = t.w ?? 120
    if (t.x >= s.x + sw - 10) {
      // target sits to the right: leave from the right edge
      const sx = s.x + sw
      const sy = s.y + NODE_H / 2
      const ex = t.x
      const ey = t.y + NODE_H / 2
      const dx = (ex - sx) / 2
      return `M${sx} ${sy}C${sx + dx} ${sy} ${ex - dx} ${ey} ${ex} ${ey}`
    }
    // otherwise drop from the bottom edge
    const sx = s.x + sw / 2
    const sy = s.y + NODE_H
    const ex = t.x + tw / 2
    const ey = t.y
    const dy = (ey - sy) / 2
    return `M${sx} ${sy}C${sx} ${sy + dy} ${ex} ${ey - dy} ${ex} ${ey}`
  })

  const summary = data.nodes.map((n) => n.label).join(', ')

  return (
    <figure className="blueprint">
      <svg viewBox="0 0 550 200" role="img" aria-label={`System sketch of ${title}: ${summary}`}>
        {data.groups?.map((g) => (
          <g key={g.label}>
            <rect className="blueprint__group" x={g.x} y={g.y} width={g.w} height={g.h} rx="12" />
            <text className="blueprint__group-label" x={g.x + 10} y={g.y - 5} fontSize="8.5">
              {g.label}
            </text>
          </g>
        ))}
        {paths.map((d, i) => (
          <path key={i} id={`${uid}-l${i}`} className="blueprint__link" d={d} />
        ))}
        {data.nodes.map((n) => (
          <g key={n.id}>
            <rect
              className={`blueprint__node${n.kind ? ` blueprint__node--${n.kind}` : ''}`}
              x={n.x}
              y={n.y}
              width={n.w ?? 120}
              height={NODE_H}
              rx={n.kind === 'module' ? 6 : NODE_H / 2}
            />
            <text
              className="blueprint__label"
              x={n.x + (n.w ?? 120) / 2}
              y={n.y + NODE_H / 2 + 0.5}
              fontSize="10"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {n.label}
            </text>
          </g>
        ))}
        {animate &&
          paths.map((_, i) => (
            <circle key={i} className="blueprint__pulse" r="2.4" visibility="hidden">
              {/* stay hidden at the origin until this pulse's first run starts */}
              <set attributeName="visibility" to="visible" begin={`${i * 0.45}s`} />
              <animateMotion dur={`${2.2 + (i % 4) * 0.35}s`} begin={`${i * 0.45}s`} repeatCount="indefinite">
                <mpath href={`#${uid}-l${i}`} />
              </animateMotion>
            </circle>
          ))}
      </svg>
      {caption && (
        <figcaption className="blueprint__note mono">
          System sketch: the stack and modules described for this project, drawn as a diagram. Not a screenshot.
        </figcaption>
      )}
    </figure>
  )
}
