import { deviceVolume, parseReadingTelemetry } from '@/lib/integrations/contracts'
import { displayTime } from '@/lib/machines/server'

type DeviceRecord = { id: string; recorded_at: string; volume_ml: number; telemetry: unknown }

export function DeviceRecords({ readings, failed = false }: { readings: DeviceRecord[]; failed?: boolean }) {
  if (failed) return <p role="alert">Device records could not be loaded.</p>
  if (readings.length === 0) return <p>No device records yet.</p>
  return <div className="table-wrap"><table className="data-table">
    <thead><tr><th scope="col">Received (IST)</th><th scope="col">Volume (mL)</th><th scope="col">Mass (g)</th><th scope="col">Flow (mL/min)</th><th scope="col">Status</th></tr></thead>
    <tbody>{readings.map(row => {
      const telemetry = parseReadingTelemetry(row.telemetry)
      const volume = deviceVolume(row)
      return <tr key={row.id}><td>{displayTime(row.recorded_at)}</td><td>{volume ?? '—'}</td><td>{telemetry?.net_mass_g ?? '—'}</td><td>{telemetry?.rate_ml_min ?? '—'}</td><td>{telemetry?.esp32?.system_fault ? 'Fault' : volume === null ? 'Status only' : 'Measured'}</td></tr>
    })}</tbody>
  </table></div>
}
