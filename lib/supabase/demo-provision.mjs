import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const clientOptions = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }

export class ProvisionError extends Error {}
function requireSuccess(result, stage) {
  if (result.error) throw new ProvisionError(stage)
  return result.data
}
function fixtureId(userId, name) {
  const hash = createHash('sha256').update('moment-demo:' + userId + ':' + name).digest('hex')
  return [hash.slice(0, 8), hash.slice(8, 12), '4' + hash.slice(13, 16), '8' + hash.slice(17, 20), hash.slice(20, 32)].join('-')
}
async function findUser(admin, email) {
  for (let page = 1; ; page += 1) {
    const { users, lastPage } = requireSuccess(await admin.auth.admin.listUsers({ page, perPage: 100 }), 'Could not list Auth accounts. Check the server key and project.')
    const match = users.find(user => user.email?.toLowerCase() === email)
    if (match) return match
    if (!users.length || (lastPage && page >= lastPage) || users.length < 100) return null
  }
}

export async function provisionDemo({ missingOnly = false } = {}) {
  const env = process.env
  const email = env.DEMO_EMAIL?.trim().toLowerCase()
  const password = env.DEMO_PASSWORD
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const missing = Object.entries({ DEMO_EMAIL: email, DEMO_PASSWORD: password, NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey, SUPABASE_SERVICE_ROLE_KEY: serviceKey })
    .filter(([, value]) => !value?.trim()).map(([name]) => name)
  if (missing.length) throw new ProvisionError('Missing configuration: ' + missing.join(', '))
  if (Buffer.byteLength(password) < 16 || Buffer.byteLength(password) > 72) throw new ProvisionError('Use a dedicated random demo password of 16–72 bytes.')
  const admin = createClient(url, serviceKey, clientOptions)
  let user = await findUser(admin, email)
  if (user && missingOnly) return false
  if (user) {
    if (user.app_metadata?.moment_main_account === true) throw new ProvisionError('A converted Main Account cannot be provisioned as a demo.')
    const profile = requireSuccess(await admin.from('profiles').select('is_demo').eq('id', user.id).maybeSingle(), 'Could not read the account profile.')
    if (!profile?.is_demo && user.app_metadata?.moment_demo_fixture !== true) {
      throw new ProvisionError('The configured email belongs to an existing non-demo account. Use a dedicated demo address.')
    }
  } else {
    const result = requireSuccess(await admin.auth.admin.createUser({ email, password, email_confirm: true,
      user_metadata: { display_name: 'Demo viewer' }, app_metadata: { moment_demo_fixture: true } }), 'Could not create the confirmed demo Auth account.')
    user = result.user
  }
  if (!user?.email_confirmed_at) throw new ProvisionError('The demo Auth account must be email-confirmed.')
  const publicClient = createClient(url, publishableKey, clientOptions)
  const verified = requireSuccess(await publicClient.auth.signInWithPassword({ email, password }), 'Demo password verification failed. Check the configured credentials and Auth rate limits.')
  if (verified.user?.id !== user.id) throw new ProvisionError('The authenticated account does not match the demo account.')
  await publicClient.auth.signOut({ scope: 'local' })

  const machineId = fixtureId(user.id, 'machine')
  requireSuccess(await admin.from('profiles').update({ is_demo: true }).eq('id', user.id).select('id').single(), 'Could not mark the demo profile read-only. Check the migrations.')
  const insertOnce = async (table, row) => requireSuccess(await admin.from(table).upsert(row, { onConflict: 'id', ignoreDuplicates: true }), 'Could not seed ' + table + '. Check migrations and service-role grants.')
  await insertOnce('machines', { id: machineId, owner_id: user.id, name: 'Synthetic Demo Unit', serial: 'DEMO-SYNTHETIC-001', location: 'Simulated research bench' })
  await insertOnce('machine_reports', { id: fixtureId(user.id, 'report'), machine_id: machineId, title: 'Synthetic simulation report', summary: 'Synthetic demonstration only. No patient data or physical device measurements.' })
  await insertOnce('calibration_records', { id: fixtureId(user.id, 'calibration'), machine_id: machineId, performed_by: user.id, result: 'pass', notes: 'Simulated calibration record. No physical calibration was performed.' })
  await insertOnce('machine_readings', { id: fixtureId(user.id, 'reading'), machine_id: machineId, volume_ml: 25, source: 'simulated' })
  return true
}
