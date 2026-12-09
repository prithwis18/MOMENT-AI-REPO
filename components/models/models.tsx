'use client'

import { motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { ease, fadeUp, stagger } from '@/lib/motion'
import { models } from '@/data/demo'
import { useSession } from '@/components/layout/session-context'

const LEFT = 45, RIGHT = 690, TOP = 16, BOTTOM = 210, MAX = 400

function FitChart() {
  const reduced = useReducedMotion()
  const { units } = useSession()
  const x = (i: number) => LEFT + i * (RIGHT - LEFT) / (models.measured.length - 1)
  const y = (value: number) => BOTTOM - value / MAX * (BOTTOM - TOP)
  const points = (values: readonly number[]) => values.map((value, i) => `${x(i)},${y(value)}`).join(' ')
  const tone = (name: string, style = 'solid') => ({ '--tone': `var(--${name})`, borderTopStyle: style } as React.CSSProperties)
  return <div className="forecast-chart">
    <div className="legend"><span className="legend-item"><i className="legend-line" style={tone('sky')}/>Synthetic history</span><span className="legend-item"><i className="legend-line" style={tone('lavender', 'dotted')}/>Illustrative model</span></div>
    <svg viewBox="0 0 700 240" role="img" aria-label="Synthetic historical volume against illustrative model output over the demonstration session">
      {[0, 200, 400].map(v => <g key={v}><line x1={LEFT} x2={RIGHT} y1={y(v)} y2={y(v)} stroke="var(--line)"/><text x="0" y={y(v) + 4} fill="var(--muted)" fontSize="10">{units === 'mL' ? v : (v / 1000).toFixed(1)}</text></g>)}
      <motion.polyline points={points(models.measured)} fill="none" stroke="var(--sky)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 1.2, ease }}/>
      <defs><mask id="model-reveal"><motion.polyline points={points(models.model)} fill="none" stroke="white" strokeWidth="8" strokeLinecap="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 1.2, delay: reduced ? 0 : 0.4, ease }}/></mask></defs>
      <polyline points={points(models.model)} fill="none" stroke="var(--lavender)" strokeWidth="2.5" strokeDasharray="2 6" strokeLinecap="round" mask="url(#model-reveal)"/>
      <text x={LEFT} y="232" fill="var(--muted)" fontSize="10">−59 min</text>
      <text x={RIGHT} y="232" textAnchor="end" fill="var(--muted)" fontSize="10">Now</text>
    </svg>
  </div>
}

function Baselines() {
  const reduced = useReducedMotion()
  return <section className="card baselines"><h2 className="card-title">Against baselines</h2><p className="chart-subtitle">Coefficient of determination, R²</p>
    <div className="baseline-rows">{models.baselines.map((baseline, index) => <div className="baseline-row" key={baseline.name}>
      <div className="baseline-head"><span className="health-name">{baseline.name}</span><span className="baseline-value">{baseline.value.toFixed(2)}</span></div>
      <div className="bar" style={{ '--bar': `var(--${baseline.tone})` } as React.CSSProperties}><motion.span style={{ width: `${baseline.value * 100}%`, originX: 0 }} initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : 0.3 + index * 0.08, ease }}/></div>
    </div>)}</div>
  </section>
}

export function Models() {
  return <><div className="intro"><p>Evaluation</p><h1>Model evaluation <span className="source-label">Simulated</span></h1></div>
    <motion.div className="dashboard" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp} className="row-split">
        <section className="card projection-hero">
          <p className="eyebrow">R² · EXAMPLE FIT</p>
          <div className="projection-number"><span className="display-number projection-delta">{models.r2.toFixed(2)}</span><span className="projection-target">coefficient of determination</span></div>
          <FitChart/>
        </section>
        <Baselines/>
      </motion.div>
    </motion.div>
  </>
}
