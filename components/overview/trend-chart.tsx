'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { ease } from '@/lib/motion'
import { volumeScale } from '@/lib/chart'
import { demo } from '@/data/demo'
import { useDemo, useSession } from '@/components/layout/session-context'

export function TrendChart() {
  const reduced = useReducedMotion()
  const {units,formatVolume,threshold} = useSession(); const {offset,moment} = useDemo(); const [hover,setHover]=useState<number|null>(null)
  const scale=volumeScale(threshold)
  const x=(i:number)=>45+i*(580/(demo.history.length-1)); const y=(value:number)=>205-value/scale.max*180
  const history=demo.history.map((v,i)=>`${x(i)},${y(v)}`).join(' ')
  const markerX=x((offset+59)/59*(demo.history.length-1))
  const forecast=[moment.volume, ...demo.forecast.slice(1).map((value,i)=>moment.volume+(moment.projection-moment.volume)*(i+1)/4)]
  const forecastPoints=forecast.map((v,i)=>`${markerX+i*(680-markerX)/4},${y(v)}`).join(' ')
  const historyIndex = hover === null ? 0 : Math.max(0, Math.min(demo.history.length - 1, Math.round((hover - 45) / 580 * (demo.history.length - 1))))
  const forecastIndex = hover === null ? 0 : Math.max(0, Math.min(forecast.length - 1, Math.round((hover - markerX) / (680 - markerX) * (forecast.length - 1))))
  const inForecast = hover !== null && hover > 625
  const cursorX = inForecast ? markerX + forecastIndex * (680 - markerX) / (forecast.length - 1) : x(historyIndex)
  const cursorValue = inForecast ? forecast[forecastIndex] : demo.history[historyIndex]

  return <section className="card"><div className="chart-header"><div><h2 className="card-title">Blood-loss trend</h2></div><div className="legend"><span className="legend-item"><i className="legend-line" style={{'--tone':'var(--sky)'} as React.CSSProperties}/>Synthetic history</span><span className="legend-item"><i className="legend-line" style={{'--tone':'var(--lavender)',borderTopStyle:'dotted'} as React.CSSProperties}/>Illustrative projection</span><span className="legend-item"><i className="legend-line" style={{'--tone':'var(--amber)',borderTopStyle:'dashed'} as React.CSSProperties}/>Threshold</span></div></div><div className="chart-area" onMouseLeave={()=>setHover(null)}><svg viewBox="0 0 700 240" role="img" aria-label={`Synthetic blood-loss trend, current ${formatVolume(moment.volume)} ${units}, projection ${formatVolume(moment.projection)} ${units}`} onMouseMove={event=>{
    const svg = event.currentTarget
    const transform = svg.getScreenCTM()
    if (!transform) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse())
    setHover(point.x >= 45 && point.x <= 680 && point.y >= 25 && point.y <= 205 ? point.x : null)
  }}>
    {scale.ticks.map(v=><g key={v}><line x1="45" x2="680" y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth="1"/><text x="0" y={y(v)+4} fill="var(--muted)" fontSize="10">{units==='mL'?v:(v/1000).toFixed(1)}</text></g>)}
    <line x1="45" x2="680" y1={y(threshold)} y2={y(threshold)} stroke="var(--amber)" strokeWidth="1.5" strokeDasharray="5 5"/>
    <motion.polygon points={`45,205 ${history} 625,205`} fill="var(--sky)" initial={{opacity:0}} animate={{opacity:0.12}} transition={{duration:0.25, delay:reduced ? 0 : 1.4}}/><motion.polyline points={history} fill="none" stroke="var(--sky)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : {pathLength:0}} animate={{pathLength:1}} transition={{duration:reduced ? 0 : 1.4, ease}}/>
    <line x1={markerX} x2={markerX} y1="25" y2="205" stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 5"/><defs><mask id="forecast-reveal"><motion.polyline points={forecastPoints} fill="none" stroke="white" strokeWidth="8" strokeLinecap="round" initial={reduced ? false : {pathLength:0}} animate={{pathLength:1}} transition={{duration:reduced ? 0 : 1.2, delay:reduced ? 0 : 0.3, ease}}/></mask></defs><polyline points={forecastPoints} fill="none" stroke="var(--lavender)" strokeWidth="2.5" strokeDasharray="2 6" strokeLinecap="round" mask="url(#forecast-reveal)"/><circle cx={markerX} cy={y(moment.volume)} r="6" fill="var(--surface)" stroke="var(--sky)" strokeWidth="2.5"/><text x={markerX} y="225" textAnchor="middle" fill="var(--muted)" fontSize="10">{offset===0?'Now':`${offset} min`}</text><text x="45" y="225" fill="var(--muted)" fontSize="10">−59 min</text><text x="680" y="225" textAnchor="end" fill="var(--muted)" fontSize="10">+15 min</text>
    {hover!==null&&<line x1={cursorX} x2={cursorX} y1="25" y2="205" stroke="var(--muted)" strokeWidth="1" strokeDasharray="2 4"/>}</svg>{hover!==null&&<div className="chart-tip">{inForecast ? 'Illustrative projection' : 'Synthetic trend'} · {formatVolume(cursorValue)} {units}</div>}</div></section>
}
