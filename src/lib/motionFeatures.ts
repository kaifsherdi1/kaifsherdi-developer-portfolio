// Framer Motion's animation features, split out of the main bundle: LazyMotion loads them
// right after the page starts, and the few animated panels wait for them.
import { domAnimation } from 'framer-motion'

export default domAnimation
