import { parseArgs } from 'node:util'
import { createClient } from '@supabase/supabase-js'
import bcrypt from 'bcryptjs'

const { values } = parseArgs({ options: {
  'account-id': { type: 'string' }, email: { type: 'string' }, apply: { type: 'boolean' },
} })

async function convert() {
  const id = values['account-id']?.toLowerCase()
  const email = values.email?.trim().toLowerCase()
  if (!id || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) || !email) {
    throw new Error('Supply the existing Auth user UUID and confirmed owner-controlled email.')
  }
  const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (url.protocol !== 'https:' || url.origin !== url.href.replace(/\/$/, '') || !serviceKey || !publishableKey) {
    throw new Error('The HTTPS Supabase project and server-only credentials must be configured.')
  }
  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  const admin = createClient(url.origin, serviceKey, options)
  const { data, error } = await admin.auth.admin.getUserById(id)
  const user = data?.user
  if (error) throw new Error(`Supabase Auth admin lookup failed (HTTP ${error.status ?? 'unknown'}). Check the project and service-role key.`)
  if (!user) throw new Error('The Auth UUID was not found in this Supabase project.')
  if (user.email?.trim().toLowerCase() !== email) throw new Error('The entered email differs from the email on this Auth UUID. Copy it from Authentication → Users.')
  if (!user.email_confirmed_at) throw new Error('The Auth email is unconfirmed.')
  if (user.app_metadata?.moment_main_account === true) throw new Error('This account is already marked Main Account.')
  if (user.app_metadata?.moment_demo_fixture !== true) throw new Error('The Auth user does not carry the MOMENT demo fixture marker.')
  const profile = await admin.from('profiles').select('is_demo').eq('id', id).maybeSingle()
  if (profile.error || profile.data?.is_demo !== true) throw new Error('The existing profile is not a read-only demo.')
  console.log('Preflight passed for the existing confirmed demo UUID. No account data has changed.')
  if (!values.apply) return

  const password = process.env.MOMENT_MAIN_PASSWORD
  delete process.env.MOMENT_MAIN_PASSWORD
  if (!password || Buffer.byteLength(password) < 20 || Buffer.byteLength(password) > 72) {
    throw new Error('Set a new unique password of 20–72 UTF-8 bytes in the private operator process.')
  }
  const owner = createClient(url.origin, publishableKey, options)
  const before = await owner.auth.signInWithPassword({ email, password })
  if (before.data.session) {
    await owner.auth.signOut({ scope: 'local' })
    throw new Error('The new password must differ from the old credential.')
  }
  if (before.error?.code !== 'invalid_credentials') throw new Error('Could not verify that the new password differs. No conversion was attempted.')

  const p_bcrypt = await bcrypt.hash(password, 12)
  const outcome = await admin.rpc('convert_moment_demo_to_main', { p_account: id, p_bcrypt })
  if (outcome.error) throw new Error('Database conversion failed or could not be confirmed. Check Auth user metadata before retrying.')
  console.log('Conversion committed for the same Auth UUID. Old sessions and device keys were revoked.')

  await new Promise(resolve => setTimeout(resolve, 1600))
  const after = await owner.auth.signInWithPassword({ email, password })
  try {
    if (after.error || after.data.user?.id !== id) throw new Error('New password sign-in was not verified after conversion.')
    const [gate, name] = await Promise.all([
      owner.rpc('moment_account_session_allowed'), owner.from('profiles').select('display_name,is_demo').eq('id', id).single(),
    ])
    if (gate.error || gate.data !== true || name.error || name.data?.is_demo !== false || name.data?.display_name !== 'Main Account') {
      throw new Error('The new owner session did not pass post-conversion authorization checks.')
    }
    console.log('Fresh owner password session and Main Account profile verified.')
  } finally {
    if (after.data.session) await owner.auth.signOut({ scope: 'local' })
  }
}

try { await convert() }
catch (error) {
  console.error(error instanceof Error && !(error instanceof TypeError) ? error.message : 'Main Account conversion could not run.')
  process.exitCode = 1
}
