'use client'

import { motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { ease } from '@/lib/motion'

type SessionChartProps = { id: string; values: readonly number[]; times?: readonly number[]; startLabel: string; endLabel: string; label: string; compact?: boolean; units?: 'mL' | 'L'; printable?: boolean }

export function SessionChart({ id, values, times, startLabel, endLabel, label, compact = false, units = 'mL', printable = false }: SessionChartProps) {
  const reduced = useReducedMotion()
  if (!values.length) return null
  const width = 700
  const height = compact ? 180 : 280
  const left = compact ? 4 : 45
  const right = compact ? 696 : 690
  const top = 16
  const bottom = height - 30
  const max = Math.max(100, Math.ceil(Math.max(...values) * 1.15 / 100) * 100)
  const duration = times && times[times.length - 1] - times[0]
  const x = (i: number) => {
    if (values.length === 1 || (times && !duration)) return (left + right) / 2
    const position = times && duration ? (times[i] - times[0]) / duration : i / (values.length - 1)
    return left + position * (right - left)
  }
  const y = (value: number) => bottom - value / max * (bottom - top)
  const line = values.map((value, i) => `${x(i)},${y(value)}`).join(' ')
  const gradient = `session-fill-${id}`
  const ticks = compact ? [] : [0, max / 2, max]
  return <svg className="session-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
    <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--sky)" stopOpacity="0.22"/><stop offset="100%" stopColor="var(--sky)" stopOpacity="0"/></linearGradient></defs>
    {ticks.map(tick => <g key={tick}><line x1={left} x2={right} y1={y(tick)} y2={y(tick)} stroke="var(--line)"/><text x="0" y={y(tick) + 4} fill="var(--muted)" fontSize="10">{units === 'mL' ? tick : (tick / 1000).toFixed(2)}</text></g>)}
    {compact && <line x1={left} x2={right} y1={bottom} y2={bottom} stroke="var(--line)"/>}
    {values.length > 1 && <>
      {(!times || Boolean(duration)) && <motion.polygon key={`area-${id}`} points={`${left},${bottom} ${line} ${right},${bottom}`} fill={`url(#${gradient})`} initial={reduced || printable ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: reduced ? 0 : 0.6 }}/>}
      <motion.polyline key={`line-${id}`} points={line} fill="none" stroke="var(--sky)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" initial={reduced || printable ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced || printable ? 0 : 1, ease }}/>
    </>}
    <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r="6" fill="var(--surface)" stroke="var(--sky)" strokeWidth="2.5"/>
    <text x={endLabel ? left : x(0)} textAnchor={endLabel ? 'start' : 'middle'} y={height - 6} fill="var(--muted)" fontSize={compact ? 18 : 10}>{startLabel}</text>
    <text x={right} y={height - 6} textAnchor="end" fill="var(--muted)" fontSize={compact ? 18 : 10}>{endLabel}</text>
  </svg>
}
