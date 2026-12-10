import { randomUUID } from 'node:crypto'
import { SubmitButton } from './submit-button'
import { machineAction } from '@/app/machines/actions'

export function Fields({ machine, operation, tab, record }: { machine?: string; operation: string; tab?: string; record?: string }) {
  return <><input type="hidden" name="requestId" value={randomUUID()}/><input type="hidden" name="machine" value={machine}/><input type="hidden" name="operation" value={operation}/><input type="hidden" name="tab" value={tab}/><input type="hidden" name="record" value={record}/></>
}
export function MachineForm({ machine }: { machine: { id: string; name: string; serial: string; location: string | null } }) {
  return <form action={machineAction} className="machine-form">
    <Fields machine={machine.id} operation="edit"/>
    <label>Name<input required name="name" maxLength={80} defaultValue={machine.name}/></label>
    <label>Serial number<input required name="serial" maxLength={64} defaultValue={machine.serial}/></label>
    <label>Location<input name="location" maxLength={120} defaultValue={machine.location ?? ''}/></label>
    <SubmitButton primary>Save details</SubmitButton>
  </form>
}
export function MachineMessage({ message }: { message?: string }) {
  if (message === 'device-stale') return <p role="alert">No recent ESP32 reading is available. Wait for the live feed or save a staff-only observation.</p>
  if (message === 'saved' || message === 'deleted') return <p role="status">{message === 'saved' ? 'Changes saved.' : 'Machine deleted.'}</p>
  if (message === 'readonly') return <p role="alert">This account has read-only access.</p>
  if (message === 'failed') return <p role="alert">The change could not be saved. Check the values and try again.</p>
  return null
}
