'use server'

import { redirect } from 'next/navigation'
import { parseObservation } from '@/lib/integrations/observations'
import { deviceVolume, parseReadingTelemetry } from '@/lib/integrations/contracts'
import { accountProfile, requireIdentity, textField, uuid } from '@/lib/machines/server'

export async function observationAction(form: FormData) {
  const machine = textField(form, 'machine', 36)
  if (!uuid.test(machine)) redirect('/machine')
  const path = '/machines/' + machine + '/observations'
  const identity = await requireIdentity(path)
  const profile = await accountProfile(identity)
  if (!profile || profile.is_demo) redirect(path + '?message=readonly')
  const { data: owner, error: ownerError } = await identity.supabase.from('machines').select('id').eq('id', machine).maybeSingle()
  if (ownerError || !owner) redirect(path + '?message=readonly')

  const operation = form.get('operation')
  if (operation === 'record') {
    const request = textField(form, 'request_id', 36)
    if (!uuid.test(request)) redirect(path + '?message=failed')
    const attach = form.get('attach_device') === 'on'
    const receipt = attach ? await identity.supabase.from('machine_readings').select('recorded_at,volume_ml,telemetry')
      .eq('machine_id', machine).eq('source', 'device').order('recorded_at', { ascending: false }).limit(1).maybeSingle() : null
    const reading = receipt?.data
    const telemetry = parseReadingTelemetry(reading?.telemetry)
    if (attach && (!reading || !telemetry || Date.now() - Date.parse(reading.recorded_at) > 60_000)) redirect(path + '?message=device-stale')
    let observation
    try { observation = parseObservation(form, reading?.recorded_at) }
    catch { redirect(path + '?message=failed') }
    const device = reading && telemetry ? {
      esp32_net_mass_g: telemetry.net_mass_g,
      esp32_estimated_ml: deviceVolume(reading),
      esp32_rate_ml_min: telemetry.rate_ml_min,
      device_fault: telemetry.esp32?.system_fault ?? false,
    } : {}
    const result = await identity.supabase.from('machine_observations').insert({ id: request, machine_id: machine, ...observation, ...device })
    if (result.error) redirect(path + '?message=failed')
  } else if (operation === 'grant' || operation === 'revoke') {
    const viewer = textField(form, 'viewer_id', 36).toLowerCase()
    if (!uuid.test(viewer) || viewer === identity.id) redirect(path + '?message=failed')
    const table = identity.supabase.from('machine_observation_viewers')
    const result = operation === 'grant'
      ? await table.insert({ machine_id: machine, viewer_id: viewer })
      : await table.delete().eq('machine_id', machine).eq('viewer_id', viewer)
    if (result.error) redirect(path + '?message=failed')
  } else redirect(path + '?message=failed')
  redirect(path + '?message=saved')
}
