import type { Transition, Variants } from 'framer-motion'

export const ease = [0.22, 1, 0.36, 1] as const
export const duration = { fast: 0.15, base: 0.21, slow: 0.4 } as const
export const snappy: Transition = { type: 'spring', stiffness: 380, damping: 32 }
export const soft: Transition = { type: 'spring', stiffness: 220, damping: 28 }
export const fadeUp: Variants = { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0, transition: { duration: duration.base, ease } } }
export const stagger: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.04 } } }
