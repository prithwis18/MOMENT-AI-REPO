'use client'

import { useActionState, useState } from 'react'
import { changeDeviceKey, type DeviceKeyState } from '@/app/machines/device-key-actions'
import { MachineDialog } from './machine-dialog'

export function DeviceKeyControls({ machineId, initiallyActive }: { machineId: string; initiallyActive: boolean }) {
  const [revealed, setRevealed] = useState(true)
  const [state, action, pending] = useActionState(async (_: DeviceKeyState, form: FormData) => {
    const result = await changeDeviceKey(machineId, form)
    setRevealed(true)
    return result
  }, {})
  const active = state.active ?? initiallyActive
  return <section className="machine-stack machine-card" aria-label="Device API key">
    <h4 className="card-title">Device API key</h4>
    <p className="chart-subtitle">{active ? 'Key active' : 'No key active'}</p>
    <div className="machine-links">
      <MachineDialog label={active ? 'Regenerate device key' : 'Generate device key'} title="Generate a device key">
        <p className="chart-subtitle">Copy the key when it appears. Any previous device key will stop working.</p>
        <form action={action}><button name="operation" value="rotate" className="control-button secondary" disabled={pending}>Confirm generation</button></form>
      </MachineDialog>
      {active && <MachineDialog label="Revoke device key" title="Revoke device key">
        <p className="chart-subtitle">The device will lose permission to send readings.</p>
        <form action={action}><button name="operation" value="revoke" className="control-button secondary" disabled={pending}>Confirm revocation</button></form>
      </MachineDialog>}
    </div>
    {state.error && <p role="alert">{state.error}</p>}
    {state.message && <p role="status">{state.message}</p>}
    {state.key && revealed && <div className="machine-stack">
      <p className="chart-subtitle">Copy this key now. It will not be shown again after you leave this page.</p>
      <code className="machine-qr-address">{state.key}</code>
      <button type="button" className="control-button secondary" onClick={() => setRevealed(false)}>Hide key</button>
    </div>}
  </section>
}
