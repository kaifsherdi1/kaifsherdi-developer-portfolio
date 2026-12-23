# Kaif Ahmed Sherdi — Portfolio

Personal portfolio of Kaif Ahmed Sherdi, Full Stack Developer (React.js & Laravel), Bengaluru.

A single-page, editorial site laid over a real-time 3D world. The page opens on a plaza where the name rises out of a
wet, mirror-like floor around a lit arch; scrolling walks the camera through an arcade of arches, from daylight through
sunset into a starlit night, with each section written on the floor as you pass it. On top of that: a loading preloader,
masked and scrambled text reveals, a skills globe and marquee, line-drawn timelines, a pinned project story on desktop,
case-study overlays with wipe transitions, a magnetic / blend-mode cursor and a validated contact form.

## Stack

- React 19 + TypeScript, built with Vite
- Tailwind CSS v4 (tokens in `@theme`, component styles in `src/index.css`)
- GSAP + ScrollTrigger (scroll choreography), Lenis (smooth scrolling), Framer Motion (`LazyMotion`, for mount / unmount
  transitions)
- three.js for the 3D world (lazy-loaded chunk, see below)
- Lucide React icons, Sora Variable + DM Mono via Fontsource (self-hosted)

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build
npm run lint      # oxlint
```

## Deploy to Vercel

Import the repository in Vercel. It detects Vite automatically (build `npm run build`, output `dist`). `vercel.json`
adds long-lived caching for hashed assets. The canonical URL, Open Graph tags, `robots.txt` and `sitemap.xml` point to
`https://kaif-new-portfolio.vercel.app/`: change them in `index.html` and `public/` if the domain differs.

## Editing content

All personal content lives in **`src/data/content.ts`**: profile, sections, about, journey, skills, experience,
projects, education and certifications. Components only render it.

- **Projects**: each entry has `stack` (shown), `skills` (ids used by the Expertise explorer to count real usage),
  `features`, optional `live` / `source` links, an optional screenshot (`image.base` → `public/images/<base>-800.webp`
  and `-1440.webp`) and a `blueprint` (the "system sketch" diagram).
- **Section order / theme**: `sections` in `content.ts` (`theme: 'day' | 'night'`).
- **Images**: `public/images/`. Use WebP at 800 px and 1440 px wide.

## The 3D world

`src/world/` is loaded with a dynamic `import()` after the page shell, behind the preloader, which reports its build
progress. Everything in it is generated in code: the letters are extruded from Sora ExtraBold outlines
(`glyphs.json`), the arches, sky, clouds, stars and floor are procedural, and there are no external models or textures.

- `layout.ts`: arch sizes, the hall, the camera keyframes (one or more per section) and the words written on the floor.
- `mood.ts`: sky, fog, light and glow stops along the walk (day → sunset → night).
- `engine.ts`: renderer, scene assembly, camera spring, intro, pointer parallax and the frame loop.
- `World.tsx`: maps scroll position to distance travelled, using each section's position on the page.
- `exhibits.ts` and `parts/banners.ts`: the banners along the hall. Each is a canvas-painted panel on a plinth, written
  from the same content files as the page, and rises out of its plinth as you come within sight of it. In Experience
  and Education the camera walks the right side turned toward them, and on wide screens the copy keeps to the right
  half over a side mist so they stay in view.
- `parts/screens.ts`: one wide screen per project on a stand, showing its real screenshot (or its labelled system
  sketch) with title and stack. Screens switch on as you approach, and the one you are at is the brightest. The camera
  has one stop per project (`layout.ts`), measured against that project's block on the page (`data-exhibit`), so the
  screen beside you always matches the text you are reading. On wide screens the pinned screenshot window gives way to
  the screens, and its button sits unseen over the screen in view, so clicking the screen opens the case study.
- `parts/pup.ts`: the small dog that walks a few metres ahead of you. It waits at the gate, trots or gallops to keep its
  lead, turns to watch you (tail wagging) when you stop, jumps with a "!" if you rush at it, says "woof!" now and then
  and bounces at the final arch. It is built from spheres; there is no model file.

Quality adapts to the device (`pickQuality` in `parts/kit.ts`): phones get a lower pixel ratio, no shadows and a cheaper
reflection; low-memory devices get a lighter tier; if frames stay slow, resolution, reflections and shadows step down.
Rendering pauses when the tab is hidden or a case study is open. Without WebGL the site falls back to the 2D canvas
stage (`components/Stage.tsx`); with reduced motion the intro is skipped and the scene only redraws when you scroll.

## Structure

```
src/
  data/content.ts        all copy, links and project data
  context/site.tsx       shared state (entered, active section, goTo, openProject)
  lib/                   GSAP setup, Lenis smooth scroll, helpers
  hooks/                 reveal-on-scroll, magnetic pull, tilt, media queries, local time
  world/                 the three.js world (see above)
  components/            Nav + menu, Cursor, Preloader, Marquee, Roll (hover text), Wipe, Wayfinder, Blueprint,
                         Stage (2D fallback), Pill…
  sections/              Hero, About, Expertise, Experience, Projects, CaseStudy, Education, Contact, Footer
```

## Notes on content and assets

- Screenshots of Lets Shop, Zidaan, City Florist and Tawfiq Careers were captured from their live deployments;
  RedFreshBharath uses the screenshot from the previous portfolio. HRMS has no public screenshot or link, so it is shown
  with a labelled system sketch instead.
- Live and source links come from the public GitHub profile (`kaifsherdi1`).
- The contact form has no backend: it validates, then opens the visitor's email app (or WhatsApp) with the message
  pre-filled. Nothing is stored.
- Motion respects `prefers-reduced-motion`; the custom cursor and magnetic effects are disabled on touch devices.
