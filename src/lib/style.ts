import type { CSSProperties } from 'react'

/** Stagger index for CSS `.rise` / `.fade` reveals. */
export const vi = (i: number) => ({ '--i': i }) as CSSProperties
