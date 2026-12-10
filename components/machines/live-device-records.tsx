'use client'

import { DeviceRecords } from '@/components/reports/device-records'
import { Chip } from '@/components/ui/controls'
import { deviceVolume, parseReadingTelemetry } from '@/lib/integrations/contracts'
import type { FeedSnapshot } from '@/lib/integrations/live-feed'
import { displayTime } from '@/lib/machines/time'
import { useDeviceFeed } from './use-device-feed'

export function LiveDeviceRecords({ machineId, patientId, initial, enabled = true, failed = false, sensors = false }: {
  machineId: string; patientId?: string; initial: FeedSnapshot; enabled?: boolean; failed?: boolean; sensors?: boolean
}) {
  const { readings, status, denied, endedAt, stale, feedUnavailable } = useDeviceFeed({ machineId, initial, patientId, enabled })
  const latest = readings[0]
  const volume = latest ? deviceVolume(latest) : null
  const telemetry = parseReadingTelemetry(latest?.telemetry)
  if (denied) return <p role="alert">Sign in again to reopen this device feed.</p>
  return <>
    {endedAt && <p className="chart-subtitle">Recording ended {displayTime(endedAt)}.</p>}
    {enabled && !endedAt && <div className="machine-heading"><p className="chart-subtitle">{latest && (stale || status !== 'Live') ? 'Stale measurement. Showing the last received reading.' : 'Device connection'}</p>
      <Chip tone={status === 'Live' ? 'sage' : 'amber'}>{status}</Chip></div>}
    {enabled && feedUnavailable && !endedAt && <p className="chart-subtitle">Browser feed unavailable. Retrying automatically.</p>}
    {sensors && latest && <div>
      <p className="chart-subtitle">Latest device receipt · {displayTime(latest.recorded_at)}</p>
      <div className="machine-reading"><strong>{volume === null ? 'Unavailable' : `${volume} mL`}</strong></div>
      <dl className="machine-metadata">
        <div><dt>660 nm optical delta</dt><dd>{telemetry?.delta_660_adc ?? '—'}</dd></div>
        <div><dt>940 nm optical delta</dt><dd>{telemetry?.delta_940_adc ?? '—'}</dd></div>
      </dl>
    </div>}
    {sensors && readings.length ? <details><summary>Recent device readings</summary><DeviceRecords readings={readings}/></details>
      : <DeviceRecords readings={readings} failed={failed && !readings.length}/>}
  </>
}
