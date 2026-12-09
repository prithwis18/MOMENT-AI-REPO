'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ExternalLink } from 'lucide-react'
import { fadeUp, stagger } from '@/lib/motion'
import { sessions } from '@/data/demo'
import { useSession } from '@/components/layout/session-context'
import { Button } from '@/components/ui/button'
import { Sparkline } from '@/components/ui/sparkline'
import { SessionChart } from '@/components/sessions/session-chart'
import { StatusChip } from '@/components/sessions/status-chip'

export function PatientDetails({ preview = false, sessionCode }: { preview?: boolean; sessionCode?: string }) {
  return <section className={preview ? "card machine-stack print-hide" : "card machine-stack"} aria-label="Patient details">
    <div className="machine-heading"><h2 className="card-title">Patient Details</h2>{preview && <span className="source-label">Preview</span>}</div>
    {sessionCode && <p className="chart-subtitle">Saved session: {sessionCode}</p>}
    <dl className="machine-metadata">
      <div><dt>Patient ID</dt><dd>{preview ? 'PT-001' : '\u2014'}</dd></div>
      <div><dt>Age</dt><dd>{preview ? '28 years' : '\u2014'}</dd></div>
    </dl>
  </section>
}

export function Reports({ initialId }: { initialId?: string }) {
  const { units, formatVolume } = useSession()
  const [selectedId, setSelectedId] = useState(sessions.some(session => session.id === initialId) ? initialId! : sessions[0].id)
  const report = sessions.find(session => session.id === selectedId) ?? sessions[0]
  const replay = report.status === 'Simulating'
  const facts = [
    { label: 'Started', value: report.started, unit: report.date },
    { label: 'Duration', value: report.duration, unit: 'hr' },
    { label: 'Peak', value: formatVolume(report.peak), unit: units },
    { label: 'Channels', value: String(report.channels), unit: 'active' },
  ]
  return <><div className="intro"><h1>Reports</h1><Link href="/workspace" className="research-link">Open saved reports</Link></div>
    <motion.div className="dashboard" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}><PatientDetails preview/></motion.div>
      <motion.div variants={fadeUp} className="reports-layout">
        <section className="card report-list-card" aria-label="Session reports">
          <h2 className="card-title">Session reports</h2>
          <ul className="report-list">{sessions.map(session => <li key={session.id}>
            <button type="button" className="report-row" aria-pressed={session.id === report.id} onClick={() => setSelectedId(session.id)}>
              <span className="report-row-text"><span className="report-row-id">{session.id}</span><span className="chart-subtitle">{session.date}</span></span>
              <Sparkline values={session.curve} className="report-spark"/>
              <StatusChip status={session.status}/>
            </button>
          </li>)}</ul>
        </section>
        <section className="card report-card" aria-labelledby="report-title">
          <div className="report-head">
            <div><p className="eyebrow">Example readings</p><h2 id="report-title" className="report-title">Blood Loss Report</h2><p className="chart-subtitle">{report.date} · {report.id}</p></div>
            <StatusChip status={report.status}/>
          </div>
          <p className="chart-subtitle">Volume ({units})</p>
          <SessionChart id={`report-${report.id}`} values={report.curve} startLabel={report.started} endLabel={replay ? 'Latest sample' : 'End'} units={units} label={`${report.id} volume over the session, peak ${formatVolume(report.peak)} ${units}`}/>
          <dl className="report-facts">{facts.map(fact => <div className="report-fact" key={fact.label}><dt className="stat-label">{fact.label}</dt><dd><span className="stat-number">{fact.value}</span><span className="stat-unit">{fact.unit}</span></dd></div>)}</dl>
          <div className="report-actions"><Button variant="secondary" onClick={() => window.open(`/print/${report.id}?units=${units}`, '_blank', 'noopener')}>Export printable view <ExternalLink size={14} aria-hidden="true"/></Button></div>
        </section>
      </motion.div>
    </motion.div>
  </>
}
