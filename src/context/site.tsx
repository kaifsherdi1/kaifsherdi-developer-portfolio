import { createContext, useContext } from 'react'
import type { SectionId } from '../data/content'

export type SiteState = {
  /** The preloader has opened and the intro can play. */
  entered: boolean
  /** Index into `sections` of the section currently in view. */
  active: number
  goTo: (id: SectionId) => void
  openProject: (slug: string, opener?: HTMLElement | null) => void
}

export const SiteContext = createContext<SiteState>({
  entered: false,
  active: 0,
  goTo: () => {},
  openProject: () => {},
})

export const useSite = () => useContext(SiteContext)
