'use server'

import { randomBytes } from 'node:crypto'
import { deviceKeyHash } from '@/lib/integrations/device-server'
import { permit } from '@/lib/machines/throttle'
import { uuid } from '@/lib/machines/server'
import { researchIdentity } from '@/lib/supabase/server'

export type DeviceKeyState = { key?: string; active?: boolean; error?: string; message?: string }

export async function changeDeviceKey(machineId: string, form: FormData): Promise<DeviceKeyState> {
  const operation = form.get('operation')
  if (!uuid.test(machineId) || (operation !== 'rotate' && operation !== 'revoke')) return { error: 'Invalid device key request.' }
  const identity = await researchIdentity()
  if (identity.status !== 'signed-in') return { error: 'Sign in again to manage the device key.' }
  if (!permit('device-key:' + identity.id, 8, 60_000)) return { error: 'Too many device key changes. Wait and try again.' }
  const key = operation === 'rotate' ? 'mdev_' + randomBytes(32).toString('base64url') : undefined
  const { data, error } = await identity.supabase.rpc('manage_machine_device_key', {
    p_machine: machineId, p_operation: operation, p_hash: key ? deviceKeyHash(key) : null,
  })
  if (error) {
    console.warn('[device-key] Device key update failed')
    return { error: 'Device key setup could not be completed.' }
  }
  if (data !== true) return { error: 'You cannot manage this device key.' }
  return { key, active: Boolean(key), message: key ? 'Device key generated.' : 'Device key revoked.' }
}
