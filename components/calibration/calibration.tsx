'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { Check } from 'lucide-react'
import { duration, ease, fadeUp, stagger } from '@/lib/motion'
import { calibrationChannels, demo } from '@/data/demo'
import { Button } from '@/components/ui/button'

const steps = ['Channel', 'Baseline', 'Review']
const tone = (name: string) => ({ '--tone': `var(--${name})` } as React.CSSProperties)

function Stepper({ current, done }: { current: number; done: boolean }) {
  const progress = done ? 100 : current / (steps.length - 1) * 100
  return <section className="card stepper-card" aria-label="Calibration progress">
    <ol className="stepper" style={{ '--progress': `${progress}%` } as React.CSSProperties}>
      {steps.map((label, index) => {
        const complete = done || index < current
        const state = complete ? 'complete' : index === current ? 'current' : 'upcoming'
        return <li key={label} className="step" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
          <span className="step-marker" aria-hidden="true">{complete ? <Check size={14}/> : index + 1}</span>
          <span className="step-label"><span className="sr-only">Step {index + 1}: </span>{label}<span className="sr-only">{complete ? ', complete' : state === 'current' ? ', current' : ''}</span></span>
        </li>
      })}
    </ol>
  </section>
}

export function Calibration() {
  const reduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [channelIndex, setChannelIndex] = useState(0)
  const [done, setDone] = useState(false)
  const [captured, setCaptured] = useState(false)
  const channel = calibrationChannels[channelIndex]
  function restart() { setStep(0); setChannelIndex(0); setDone(false); setCaptured(false) }
  const panel = done ? 'done' : String(step)
  return <><div className="intro"><h1>Calibration</h1><p className="intro-sub">Example calibration</p></div>
    <motion.div className="dashboard" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}><Stepper current={step} done={done}/></motion.div>
      <motion.div variants={fadeUp} className="row-split">
        <section className="card calibration-card" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={panel} className="calibration-panel" initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: duration.base, ease }}>
              {done ? <div className="calibration-complete">
                <span className="complete-mark" aria-hidden="true"><Check size={22}/></span>
                <h2 className="card-title">Sample calibration complete</h2>
                <p className="chart-subtitle">A sample baseline of {channel.baseline} {channel.unit} was recorded for {channel.name}.</p>
                <div><Button variant="secondary" onClick={restart}>Restart sample calibration</Button></div>
              </div> : step === 0 ? <fieldset className="choice-group">
                <legend className="card-title">Choose a channel to calibrate</legend>
                {calibrationChannels.map((item, index) => <label className="choice-row" key={item.name}>
                  <input type="radio" name="calibration-channel" className="sr-only" checked={channelIndex === index} onChange={() => { setChannelIndex(index); setCaptured(false) }}/>
                  <span className="health-name"><span className="dot" style={tone(item.tone)}/>{item.name}</span>
                  <span className="choice-indicator" aria-hidden="true"/>
                </label>)}
              </fieldset> : step === 1 ? <div className="calibration-step">
                <h2 className="card-title">Capture a baseline</h2>
                <div className="baseline-capture">
                  <p className="eyebrow">SAMPLE BASELINE · {channel.name.toUpperCase()}</p>
                  <div className="stream-number"><span className="display-number baseline-number">{channel.baseline}</span><span className="hero-unit">{channel.unit}</span></div>
                  <div><Button variant="secondary" onClick={() => setCaptured(true)} disabled={captured}>{captured ? 'Sample baseline captured' : 'Capture sample baseline'}</Button></div>
                  <p role="status" className="chart-subtitle">{captured ? 'Baseline ready for review.' : 'Capture the sample baseline before continuing.'}</p>
                </div>
              </div> : <div className="calibration-step">
                <h2 className="card-title">Review</h2>
                <dl className="diagnostic-rows">
                  <div className="diagnostic-row"><dt>Channel</dt><dd className="detail-value">{channel.name}</dd></div>
                  <div className="diagnostic-row"><dt>Sample baseline</dt><dd className="detail-value">{channel.baseline} {channel.unit}</dd></div>
                  <div className="diagnostic-row"><dt>Example timestamp</dt><dd className="detail-value">{demo.diagnostics.lastSample}</dd></div>
                </dl>
              </div>}
            </motion.div>
          </AnimatePresence>
          {!done && <div className="step-actions">
            <Button variant="secondary" disabled={step === 0} onClick={() => setStep(current => current - 1)}>Back</Button>
            {step < steps.length - 1 ? <Button disabled={step === 1 && !captured} onClick={() => setStep(current => Math.min(current + 1, steps.length - 1))}>Continue</Button> : <Button onClick={() => setDone(true)}>Finish sample calibration</Button>}
          </div>}
        </section>
        <section className="card diagnostics"><h2 className="card-title">Channel reference</h2>
          <dl className="diagnostic-rows">
            <div className="diagnostic-row"><dt>Selected channel</dt><dd className="detail-value">{channel.name}</dd></div>
            <div className="diagnostic-row"><dt>Last calibration</dt><dd className="detail-value">Not available</dd></div>
          </dl>
        </section>
      </motion.div>
    </motion.div>
  </>
}
