'use client'

import { motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { ease } from '@/lib/motion'

type StreamChartProps = { id: string; values: readonly number[]; range: readonly number[]; ticks: readonly number[]; tone: string; label: string }

const WIDTH = 700, HEIGHT = 260, LEFT = 45, RIGHT = 690, TOP = 16, BOTTOM = 228

export function StreamChart({ id, values, range, ticks, tone, label }: StreamChartProps) {
  const reduced = useReducedMotion()
  const [min, max] = range
  const x = (i: number) => LEFT + i * (RIGHT - LEFT) / (values.length - 1)
  const y = (value: number) => BOTTOM - (value - min) / (max - min) * (BOTTOM - TOP)
  const line = values.map((value, i) => `${x(i)},${y(value)}`).join(' ')
  const gradient = `stream-fill-${id}`
  return <div className="stream-chart"><svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
    <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={`var(--${tone})`} stopOpacity="0.22"/><stop offset="100%" stopColor={`var(--${tone})`} stopOpacity="0"/></linearGradient></defs>
    {ticks.map(tick => <g key={tick}><line x1={LEFT} x2={RIGHT} y1={y(tick)} y2={y(tick)} stroke="var(--line)"/><text x="0" y={y(tick) + 4} fill="var(--muted)" fontSize="10">{tick.toFixed(2)}</text></g>)}
    <motion.polygon points={`${LEFT},${BOTTOM} ${line} ${RIGHT},${BOTTOM}`} fill={`url(#${gradient})`} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: reduced ? 0 : 0.8 }}/>
    <motion.polyline points={line} fill="none" stroke={`var(--${tone})`} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 1.2, ease }}/>
    <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r="6" fill="var(--surface)" stroke={`var(--${tone})`} strokeWidth="2.5"/>
    <text x={LEFT} y={HEIGHT - 6} fill="var(--muted)" fontSize="10">−30 s</text>
    <text x={RIGHT} y={HEIGHT - 6} textAnchor="end" fill="var(--muted)" fontSize="10">Now</text>
  </svg></div>
}
