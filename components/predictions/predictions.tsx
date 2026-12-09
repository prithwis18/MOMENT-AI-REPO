'use client'

import { motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { ease, fadeUp, stagger } from '@/lib/motion'
import { demo } from '@/data/demo'
import { useDemo, useSession } from '@/components/layout/session-context'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { Chip } from '@/components/ui/controls'
import { ForecastChart } from './forecast-chart'

const MAX_WEIGHT = 0.5

function ProjectionHero() {
  const { units, formatVolume } = useSession()
  const { moment } = useDemo()
  return <section className="card projection-hero">
    <p className="eyebrow">{demo.prediction.horizon}-MINUTE SIMULATED FORECAST</p>
    <div className="projection-number"><span className="display-number projection-delta">+<AnimatedNumber value={moment.projection - moment.volume} format={formatVolume}/></span><span className="hero-unit">{units}</span><span className="projection-target"><span aria-hidden="true">→</span><span className="sr-only">projected total</span> <span className="projection-value">{formatVolume(moment.projection)}</span> {units}</span></div>
    <ForecastChart/>
    <p className="chart-subtitle">Illustrative forecast spread: ±{formatVolume(demo.prediction.band)} {units}</p>
  </section>
}

function SideStats() {
  const { units, formatVolume, threshold } = useSession()
  const { moment } = useDemo()
  const elevated = moment.projection > threshold
  return <div className="side-stats">
    <section className="card stat"><h2 className="stat-label">Demo threshold</h2><div><Chip tone={elevated ? 'amber' : 'sage'}>{elevated ? 'Above threshold' : 'At or below threshold'}</Chip></div><p className="chart-subtitle">Projection is {elevated ? 'above' : 'at or below'} the {formatVolume(threshold)} {units} threshold</p></section>
    <section className="card stat"><h2 className="stat-label">Example confidence</h2><div className="stat-number">{moment.confidence.toFixed(2)}</div><div className="bar" style={{ '--bar': 'var(--lavender)' } as React.CSSProperties}><span style={{ width: `${moment.confidence * 100}%` }}/></div></section>
  </div>
}

function PredictionHistory() {
  const { units, formatVolume } = useSession()
  return <section className="card"><h2 className="card-title">Simulated forecast history</h2><div className="prediction-table-wrap"><table className="prediction-table"><thead><tr><th scope="col">ID</th><th scope="col">Made at</th><th scope="col">Horizon</th><th scope="col">Projected</th></tr></thead><tbody>{demo.prediction.history.map(row => <tr key={row.id}><td>{row.id}</td><td>{row.time}</td><td>{demo.prediction.horizon} min</td><td>{formatVolume(row.projected)} {units}</td></tr>)}</tbody></table></div></section>
}

function ContributingSignals() {
  const reduced = useReducedMotion()
  return <section className="card"><h2 className="card-title">Example signal weights</h2><div className="signal-contributions">{demo.prediction.signals.map((signal, index) => <div className="contribution" key={signal.name}><span className="contribution-name">{signal.name}</span><div className="bar" style={{ '--bar': 'var(--lavender)' } as React.CSSProperties}><motion.span style={{ width: `${signal.weight / MAX_WEIGHT * 100}%`, originX: 0 }} initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : 0.3 + index * 0.08, ease }}/></div><span className="contribution-value">{signal.weight.toFixed(2)}</span></div>)}</div></section>
}

export function Predictions() {
  return <><div className="intro"><p>Forecast</p><h1>Predictions</h1></div><motion.div className="dashboard" variants={stagger} initial="hidden" animate="visible">
    <motion.div variants={fadeUp} className="row-split"><ProjectionHero/><SideStats/></motion.div>
    <motion.div variants={fadeUp} className="prediction-details"><PredictionHistory/><ContributingSignals/></motion.div>
  </motion.div></>
}
