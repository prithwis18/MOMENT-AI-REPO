'use client'

import { useId } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { ease } from '@/lib/motion'
import { volumeScale } from '@/lib/chart'
import { demo } from '@/data/demo'
import { useDemo, useSession } from '@/components/layout/session-context'

const LEFT = 45, RIGHT = 680, BOTTOM = 205, SPAN_MINUTES = 74

export function ForecastChart() {
  const revealId = useId()
  const reduced = useReducedMotion()
  const { units, formatVolume, threshold } = useSession()
  const { moment } = useDemo()
  const scale = volumeScale(threshold)
  const minuteX = (minute: number) => LEFT + (minute + 59) / SPAN_MINUTES * (RIGHT - LEFT)
  const y = (value: number) => BOTTOM - value / scale.max * 180
  const measured = [...demo.history.slice(0, -1), moment.volume]
  const measuredPoints = measured.map((value, i) => `${minuteX(-59 + i * 59 / (measured.length - 1))},${y(value)}`).join(' ')
  const nowX = minuteX(0)
  const steps = [0, 1, 2, 3, 4]
  const forecast = steps.map(i => ({ x: minuteX(i * demo.prediction.horizon / 4), value: moment.volume + (moment.projection - moment.volume) * i / 4, spread: demo.prediction.band * i / 4 }))
  const forecastPoints = forecast.map(p => `${p.x},${y(p.value)}`).join(' ')
  const band = [...forecast.map(p => `${p.x},${y(p.value + p.spread)}`), ...forecast.map(p => `${p.x},${y(p.value - p.spread)}`).reverse()].join(' ')
  const tone = (name: string, style = 'solid') => ({ '--tone': `var(--${name})`, borderTopStyle: style } as React.CSSProperties)
  return <div className="forecast-chart">
    <div className="legend"><span className="legend-item"><i className="legend-line" style={tone('sky')}/>Example readings</span><span className="legend-item"><i className="legend-line" style={tone('lavender', 'dotted')}/>Illustrative projection</span><span className="legend-item"><i className="legend-line" style={tone('amber', 'dashed')}/>{formatVolume(threshold)} {units} threshold</span></div>
    <svg viewBox="0 0 700 240" role="img" aria-label={`Example volume ${formatVolume(moment.volume)} ${units}, illustrative projection ${formatVolume(moment.projection)} ${units} in ${demo.prediction.horizon} minutes, with an illustrative spread of plus or minus ${formatVolume(demo.prediction.band)} ${units}; threshold ${formatVolume(threshold)} ${units}`}>
      {scale.ticks.map(v => <g key={v}><line x1={LEFT} x2={RIGHT} y1={y(v)} y2={y(v)} stroke="var(--line)"/><text x="0" y={y(v) + 4} fill="var(--muted)" fontSize="10">{units === 'mL' ? v : (v / 1000).toFixed(1)}</text></g>)}
      <line x1={LEFT} x2={RIGHT} y1={y(threshold)} y2={y(threshold)} stroke="var(--amber)" strokeWidth="1.5" strokeDasharray="5 5"/>
      <motion.polygon points={band} fill="var(--lavender)" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 0.14 }} transition={{ duration: 0.3, delay: reduced ? 0 : 1.4 }}/>
      <motion.polyline points={measuredPoints} fill="none" stroke="var(--sky)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 1.2, ease }}/>
      <defs><mask id={revealId}><motion.polyline points={forecastPoints} fill="none" stroke="white" strokeWidth="8" strokeLinecap="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 0.8, delay: reduced ? 0 : 1.1, ease }}/></mask></defs>
      <polyline points={forecastPoints} fill="none" stroke="var(--lavender)" strokeWidth="2.5" strokeDasharray="2 6" strokeLinecap="round" mask={'url(#' + revealId + ')'}/>
      <line x1={nowX} x2={nowX} y1="25" y2={BOTTOM} stroke="var(--muted)" strokeDasharray="3 5"/>
      <circle cx={nowX} cy={y(moment.volume)} r="6" fill="var(--surface)" stroke="var(--sky)" strokeWidth="2.5"/>
      <circle cx={RIGHT} cy={y(moment.projection)} r="5" fill="var(--surface)" stroke="var(--lavender)" strokeWidth="2"/>
      <text x={LEFT} y="228" fill="var(--muted)" fontSize="10">−59 min</text>
      <text x={nowX} y="228" textAnchor="middle" fill="var(--muted)" fontSize="10">Now</text>
      <text x={RIGHT} y="228" textAnchor="end" fill="var(--muted)" fontSize="10">+{demo.prediction.horizon} min</text>
    </svg>
  </div>
}
