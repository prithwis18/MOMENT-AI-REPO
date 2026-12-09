'use client'

import { motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { ease } from '@/lib/motion'

export function Sparkline({ values, color = 'sky', className = 'channel-spark' }: { values: readonly number[]; color?: string; className?: string }) {
  const reduced = useReducedMotion()
  const min = Math.min(...values)
  const max = Math.max(...values)
  const points = values.map((value, index) => `${index * 100 / (values.length - 1)},${90 - (value - min) / (max - min || 1) * 80}`).join(' ')
  return <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><motion.polyline points={points} fill="none" stroke={`var(--${color})`} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 1, ease }}/></svg>
}
