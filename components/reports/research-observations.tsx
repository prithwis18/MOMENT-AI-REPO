'use client'

import { SessionChart } from '@/components/sessions/session-chart'
import { useSession, type Units } from '@/components/layout/session-context'
import { chartTime, dateTime, researchVolume } from '@/lib/research/format'
import type { ResearchReading } from '@/lib/research/queries'

export function ResearchObservations({ id, readings, printableUnits }: {
  id: string; readings: ResearchReading[]; printableUnits?: Units
}) {
  const preferences = useSession()
  const units = printableUnits ?? preferences.units
  if (!readings.length) return <p>No simulated readings on this page.</p>
  const ordered = [...readings].reverse()
  const latest = ordered[ordered.length - 1]
  const peak = Math.max(...ordered.map(reading => reading.volume_ml))
  const value = (volume: number) => researchVolume(volume, units) + ' ' + units

  return <>
    <dl className="research-stats">
      <div><dt>{ordered.length === 1 ? 'Observed volume' : 'Latest on this page'}</dt><dd>{value(latest.volume_ml)}</dd></div>
      {ordered.length > 1 && <div><dt>Peak on this page</dt><dd>{value(peak)}</dd></div>}
      <div><dt>Readings on this page</dt><dd>{ordered.length}</dd></div>
    </dl>
    <SessionChart id={id} values={ordered.map(row => row.volume_ml)} times={ordered.map(row => Date.parse(row.observed_at))}
      units={units} printable={Boolean(printableUnits)} startLabel={chartTime(ordered[0].observed_at)}
      endLabel={ordered.length > 1 ? chartTime(latest.observed_at) : ''}
      label={ordered.length === 1 ? 'One simulated volume observation of ' + value(latest.volume_ml)
        : 'Simulated volume by observation time in ' + units + ', peak ' + value(peak)}/>
    <div className="research-table-wrap" tabIndex={0} role="region" aria-label="Simulated readings table">
      <table className="research-table">
        <thead><tr><th scope="col">Observation time</th><th scope="col">Volume ({units})</th><th scope="col">Source</th></tr></thead>
        <tbody>{readings.map(reading => <tr key={reading.id}>
          <td><time dateTime={reading.observed_at}>{dateTime(reading.observed_at)}</time></td>
          <td>{researchVolume(reading.volume_ml, units)}</td><td>Simulated</td>
        </tr>)}</tbody>
      </table>
    </div>
  </>
}
