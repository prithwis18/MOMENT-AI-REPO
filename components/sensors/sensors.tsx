'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { ease, fadeUp, snappy, stagger } from '@/lib/motion'
import { demo } from '@/data/demo'
import { useDemo } from '@/components/layout/session-context'
import { StreamChart } from './stream-chart'

const tone = (name: string) => ({ '--tone': `var(--${name})` } as React.CSSProperties)

function Sparkline({ values, color }: { values: readonly number[]; color: string }) {
  const reduced = useReducedMotion()
  const points = values.map((value, index) => `${index * 100 / (values.length - 1)},${100 - value}`).join(' ')
  return <svg className="channel-spark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><motion.polyline points={points} fill="none" stroke={`var(--${color})`} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 1.2, ease }}/></svg>
}

function StreamCard() {
  const [selected, setSelected] = useState(0)
  const channel = demo.channels[selected]
  const details = demo.sensorDetails[selected]
  return <section className="card stream-card" aria-label="Channel stream">
    <div className="channel-tabs" role="group" aria-label="Choose a sample sensor channel">{demo.channels.map((item, index) => <button key={item.name} type="button" aria-pressed={selected === index} className={`channel-tab${selected === index ? ' active' : ''}`} onClick={() => setSelected(index)}>{selected === index && <motion.span layoutId="channel-tab-active" className="channel-tab-bg" transition={snappy}/>}<span className="dot" style={tone(item.tone)}/><span className="channel-tab-label">{item.name}</span></button>)}</div>
    <AnimatePresence mode="wait" initial={false}><motion.div key={selected} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <p className="eyebrow stream-label">{details.label}</p>
      <div className="stream-number"><span className="display-number stream-value">{channel.value}</span><span className="hero-unit">{channel.unit}</span></div>
      <StreamChart id={String(selected)} values={details.stream} range={details.range} ticks={details.ticks} tone={channel.tone} label={`${channel.name} stream over the last 30 seconds, now ${channel.value} ${channel.unit}`}/>
    </motion.div></AnimatePresence>
  </section>
}

function Diagnostics() {
  const d = demo.diagnostics
  const rows = [
    { label: 'Signal quality', value: d.quality.toFixed(1), unit: '%' },
    { label: 'Sample rate', value: String(d.sampleRate), unit: 'Hz' },
    { label: 'Signal-to-noise', value: d.snr.toFixed(1), unit: 'dB' },
    { label: 'Noise floor', value: d.noiseFloor, unit: d.noiseUnit },
    { label: 'Last sample', value: d.lastSample, unit: '' },
  ]
  return <section className="card diagnostics"><h2 className="card-title">Diagnostics</h2><dl className="diagnostic-rows">{rows.map(row => <div className="diagnostic-row" key={row.label}><dt>{row.label}</dt><dd>{row.value}{row.unit && <span className="stat-unit">{row.unit}</span>}</dd></div>)}</dl></section>
}

function ChannelCards() {
  return <div className="channel-cards">{demo.channels.map((channel, index) => <section className="card channel-card" key={channel.name}><div className="channel-card-head"><h2 className="health-name"><span className="dot" style={tone(channel.tone)}/>{channel.name}</h2></div><div className="stat-bottom"><div className="stat-number">{channel.value}<span className="stat-unit">{channel.unit}</span></div><Sparkline values={demo.sensorDetails[index].trace} color={channel.tone}/></div></section>)}</div>
}

function SampleChannels() { const {moment}=useDemo(); return <section className="card health"><h2 className="card-title">Channels</h2><div className="health-rows">{demo.channels.map((channel,index)=><div className="health-row" key={channel.name}><div><div className="health-name"><span className="dot" style={tone(channel.tone)}/>{channel.name}</div></div><div className="health-value">{(Number(channel.value) - (demo.volume-moment.volume) * (index === 0 ? .001 : .0005)).toFixed(2)} <span className="stat-unit">{channel.unit}</span></div></div>)}</div></section> }

export function SensorStreams({ includeSummary = false }: { includeSummary?: boolean }) {
  return <motion.div className="dashboard" variants={stagger} initial="hidden" animate="visible">
    <motion.div variants={fadeUp} className="row-split"><StreamCard/><Diagnostics/></motion.div>
    <motion.div variants={fadeUp}>{includeSummary ? <SampleChannels/> : <ChannelCards/>}</motion.div>
  </motion.div>
}

export function Sensors() {
  return <><div className="intro"><p>Telemetry</p><h1>Sensor streams</h1><p className="intro-sub">Example readings</p></div><SensorStreams/></>
}
