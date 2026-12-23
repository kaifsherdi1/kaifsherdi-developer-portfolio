import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)
gsap.defaults({ ease: 'expo.out', duration: 1 })

const query = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches

/** True when the visitor asked the OS for less motion. */
export const prefersReducedMotion = () => query('(prefers-reduced-motion: reduce)')

/** True for a real mouse / trackpad (custom cursor, magnetic and hover-driven effects). */
export const hasFinePointer = () => query('(hover: hover) and (pointer: fine)')

export const pad = (n: number, size = 2) => String(n).padStart(size, '0')

export { gsap, ScrollTrigger, useGSAP }
