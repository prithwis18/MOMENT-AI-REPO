'use server'

import { redirect } from 'next/navigation'
import { parseObservation } from '@/lib/integrations/observations'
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
    let observation
    try { observation = parseObservation(form) }
    catch { redirect(path + '?message=failed') }
    const result = await identity.supabase.from('machine_observations').insert({ id: request, machine_id: machine, ...observation })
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
