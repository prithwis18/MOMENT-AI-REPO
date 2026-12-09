'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Dialog } from '@base-ui/react/dialog'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { fadeUp, stagger } from '@/lib/motion'
import { sessions, type SessionRecord, type SessionStatus } from '@/data/demo'
import { useSession } from '@/components/layout/session-context'
import { Button } from '@/components/ui/button'
import { ListboxSelect } from '@/components/ui/listbox-select'
import { useMediaQuery } from '@/components/ui/use-media-query'
import { SessionChart } from './session-chart'
import { StatusChip } from './status-chip'

const filters: { value: 'All' | SessionStatus; label: string }[] = [
  { value: 'All', label: 'All sessions' }, { value: 'Simulating', label: 'Simulating' }, { value: 'Complete', label: 'Complete' }, { value: 'Review', label: 'Review' }, { value: 'Archived', label: 'Archived' },
]

function Summary() {
  const { units, formatVolume } = useSession()
  const completed = sessions.filter(session => session.status !== 'Simulating')
  const longest = completed.reduce((best, session) => session.duration > best.duration ? session : best, completed[0])
  const peak = Math.max(...sessions.map(session => session.peak))
  const items = [
    { label: 'Sessions', value: String(sessions.length), unit: '' },
    { label: 'Longest session', value: longest.duration, unit: 'hr' },
    { label: 'Highest peak', value: formatVolume(peak), unit: units },
  ]
  return <div className="summary-cards">{items.map(item => <section className="card stat" key={item.label}><h2 className="stat-label">{item.label}</h2><div className="stat-number">{item.value}{item.unit && <span className="stat-unit">{item.unit}</span>}</div></section>)}</div>
}

function SessionDetail({ session, headingLevel = 'h2' }: { session: SessionRecord; headingLevel?: 'h2' | 'none' }) {
  const { units, formatVolume } = useSession()
  const live = session.status === 'Simulating'
  const rows = [
    { label: 'Started', value: `${session.date} · ${session.started}` },
    { label: 'Duration', value: `${session.duration} hr` },
    { label: 'Peak', value: `${formatVolume(session.peak)} ${units}` },
    { label: 'Channels', value: String(session.channels) },
  ]
  return <div className="session-detail">
    <div className="session-detail-head">{headingLevel === 'h2' ? <h2 className="card-title">{session.id}</h2> : <span className="card-title">{session.id}</span>}<StatusChip status={session.status}/></div>
    <SessionChart compact id={`detail-${session.id}`} values={session.curve} startLabel={session.started} endLabel={live ? 'Simulation now' : 'End'} units={units} label={`${session.id} volume curve, peak ${formatVolume(session.peak)} ${units}`}/>
    <dl className="diagnostic-rows">{rows.map(row => <div className="diagnostic-row" key={row.label}><dt>{row.label}</dt><dd className="detail-value">{row.value}</dd></div>)}</dl>
    <Link href={`/reports?session=${session.id}`} className="control-button primary">View report</Link>
  </div>
}

export function Sessions() {
  const { units, formatVolume } = useSession()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<string>('All')
  const [selectedId, setSelectedId] = useState(sessions[0].id)
  const [sheetOpen, setSheetOpen] = useState(false)
  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    return sessions.filter(session => (status === 'All' || session.status === status) && (!term || session.id.toLowerCase().includes(term) || session.date.toLowerCase().includes(term)))
  }, [query, status])
  const selected = visible.find(session => session.id === selectedId) ?? visible[0]

  function select(id: string) { setSelectedId(id); if (mobile) setSheetOpen(true) }
  function clearFilters() { setQuery(''); setStatus('All') }

  return <><div className="intro"><h1>Session history <span className="source-label">Simulated</span></h1><Link href="/workspace" className="research-link">Open saved sessions</Link></div>
    <motion.div className="dashboard" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}><Summary/></motion.div>
      <motion.div variants={fadeUp} className="row-split">
        <section className="card sessions-card" aria-label="Session list">
          <div className="toolbar">
            <label className="search-field"><Search size={15} aria-hidden="true"/><span className="sr-only">Search sessions</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by session or date"/></label>
            <ListboxSelect label="Filter by status" options={filters} value={status} onChange={setStatus}/>
          </div>
          {visible.length ? <div className="table-wrap"><table className="data-table sessions-table"><caption className="sr-only">Demonstration sessions</caption><thead><tr><th scope="col">Session</th><th scope="col">Started</th><th scope="col">Duration</th><th scope="col">Peak</th><th scope="col">Status</th></tr></thead><tbody>
            {visible.map(session => <tr key={session.id} data-selected={session.id === selected?.id || undefined}>
              <td data-label="Session"><button type="button" className="row-button" aria-pressed={session.id === selected?.id} onClick={() => select(session.id)}>{session.id}<span className="sr-only">: show session details</span></button></td>
              <td data-label="Started">{session.date} · {session.started}</td>
              <td data-label="Duration">{session.duration}</td>
              <td data-label="Peak">{formatVolume(session.peak)} {units}</td>
              <td data-label="Status"><StatusChip status={session.status}/></td>
            </tr>)}
          </tbody></table></div> : <div className="empty-block"><h2 className="card-title">No sessions match</h2><p className="chart-subtitle">Try a different search term or status.</p><div><Button variant="secondary" onClick={clearFilters}>Clear filter</Button></div></div>}
        </section>
        <section className="card session-detail-card" aria-label="Selected session">{selected ? <SessionDetail session={selected}/> : <div className="empty-block"><h2 className="card-title">No session selected</h2><p className="chart-subtitle">Clear the filters to see a demonstration session.</p></div>}</section>
      </motion.div>
    </motion.div>
    <Dialog.Root open={sheetOpen && mobile} onOpenChange={setSheetOpen}><Dialog.Portal><Dialog.Backdrop className="sheet-backdrop"/><Dialog.Popup className="more-sheet session-sheet">
      <div className="sheet-heading"><Dialog.Title>Session details</Dialog.Title><Dialog.Close className="sheet-close" aria-label="Close">×</Dialog.Close></div>
      {selected && <SessionDetail session={selected} headingLevel="none"/>}
    </Dialog.Popup></Dialog.Portal></Dialog.Root>
  </>
}
