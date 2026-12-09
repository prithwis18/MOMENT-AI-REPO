'use client'

import { useEffect, useState, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { duration, ease, fadeUp, stagger } from '@/lib/motion'
import { THRESHOLD_MAX, THRESHOLD_MIN, useSession, type ThemePreference, type Units } from '@/components/layout/session-context'
import { Button } from '@/components/ui/button'
import { Chip, SegmentedControl, Toggle } from '@/components/ui/controls'

function ThresholdCard() {
  const { threshold, setThreshold, units, formatVolume } = useSession()
  const fill = (threshold - THRESHOLD_MIN) / (THRESHOLD_MAX - THRESHOLD_MIN) * 100
  return <section className="card threshold-card">
    <h2 className="card-title">Monitoring threshold</h2>
    <div className="stream-number"><span className="display-number threshold-number">{formatVolume(threshold)}</span><span className="hero-unit">{units}</span></div>
    <div>
      <input className="threshold-slider" type="range" min={THRESHOLD_MIN} max={THRESHOLD_MAX} step={10} value={threshold} onChange={event => setThreshold(Number(event.target.value))} aria-label="Monitoring threshold" aria-valuetext={`${formatVolume(threshold)} ${units}`} style={{ '--fill': `${fill}%` } as React.CSSProperties}/>
      <div className="timeline-labels"><span>{formatVolume(THRESHOLD_MIN)} {units}</span><span>{units === 'mL' ? '1,000' : formatVolume(THRESHOLD_MAX)} {units}</span></div>
    </div>
    <p className="chart-subtitle">Used by the Overview ring, trend chart and example forecast.</p>
  </section>
}

function DisplayCard() {
  const { units, setUnits, themePreference, setThemePreference, notifications, setNotifications } = useSession()
  return <section className="card display-card">
    <h2 className="card-title">Display</h2>
    <div className="setting-rows">
      <div className="setting-row"><span className="setting-label" id="units-label">Units</span><SegmentedControl label="Units" value={units} onChange={value => setUnits(value as Units)} options={[{ value: 'mL', label: 'mL' }, { value: 'L', label: 'L' }]}/></div>
      <div className="setting-row"><span className="setting-label">Theme</span><SegmentedControl label="Theme" value={themePreference} onChange={value => setThemePreference(value as ThemePreference)} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]}/></div>
      <div className="setting-row"><span className="setting-text"><span className="setting-label" id="notifications-label">Threshold notifications</span><span className="chart-subtitle">Preference only, no alerts are sent</span></span><Toggle checked={notifications} onCheckedChange={setNotifications} aria-labelledby="notifications-label"/></div>
    </div>
  </section>
}

export function Settings({ accountActions }: { accountActions?: React.ReactNode }) {
  const { accountState, savePreferences } = useSession()
  const [saved, setSaved] = useState(0)
  const [pending, setPending] = useState(false)
  const saving = useRef(false)
  const [error, setError] = useState('')
  useEffect(() => { if (!saved) return; const timer = window.setTimeout(() => setSaved(0), 2500); return () => window.clearTimeout(timer) }, [saved])
  async function save(reset = false) {
    if (saving.current) return
    saving.current = true
    setPending(true)
    setSaved(0)
    setError('')
    try {
      await savePreferences(reset)
      setSaved(Date.now())
    } catch (error) {
      setError(error instanceof TypeError ? 'The network request failed. Check your connection and try again.' : error instanceof Error ? error.message : 'Preferences could not be saved.')
    } finally {
      saving.current = false
      setPending(false)
    }
  }
  const destination = {
    browser: 'Settings are saved in this browser. Sign in to save them to your account.',
    account: 'Settings are saved to your research account.',
    loading: 'Checking your saved preferences…',
    unavailable: 'Account settings are unavailable. Reload to try again.',
  }
  const canSave = !pending && (accountState === 'account' || accountState === 'browser')
  return <><header className="intro settings-heading"><div><p>Configuration</p><h1>Settings</h1><p className="intro-sub" role="status">{destination[accountState]}</p></div>{accountActions}</header>
    <motion.div className="dashboard" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp} className="row-split"><ThresholdCard/><DisplayCard/></motion.div>
      <motion.div variants={fadeUp} className="settings-actions">
        <span role="status" className="saved-slot"><AnimatePresence>{saved > 0 && <motion.span key={saved} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: duration.base, ease }}><Chip>Saved</Chip></motion.span>}</AnimatePresence></span>
        <Button variant="secondary" onClick={() => void save(true)} disabled={!canSave}>Reset defaults</Button>
        <Button onClick={() => void save()} disabled={!canSave}>{pending ? 'Saving…' : 'Save preferences'}</Button>
      </motion.div>
      {error && <p className="research-error" role="alert">{error}</p>}
    </motion.div>
  </>
}
