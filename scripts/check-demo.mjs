import { createClient } from '@supabase/supabase-js'

const names = ['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','SUPABASE_SERVICE_ROLE_KEY','DEMO_EMAIL','DEMO_PASSWORD','APP_BASE_URL']
async function checkDemo() {
  for (const name of names) console.log(name, process.env[name]?.trim() ? 'set' : 'not set')
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key, DEMO_EMAIL: email, DEMO_PASSWORD: password } = process.env
  if (!url || !key || !email || !password) return false
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password })
  if (error || !data.user) {
    console.error('[demo-check] Password sign-in failed.')
    return false
  }
  try {
    const profile = await client.from('profiles').select('is_demo').eq('id', data.user.id).single()
    const machine = await client.from('machines').select('id').eq('serial','DEMO-SYNTHETIC-001').maybeSingle()
    const demo = profile.data?.is_demo === true
    console.log('[demo-check] Auth user and password sign-in: OK; confirmed email:', Boolean(data.user.email_confirmed_at))
    console.log('[demo-check] Read-only demo profile:', demo)
    console.log('[demo-check] Synthetic machine:', Boolean(machine.data))
    if (!demo || !machine.data || !data.user.email_confirmed_at) return false
    const checks = await Promise.all(['machine_reports','calibration_records','machine_readings'].map(async table => {
      let query = client.from(table).select('id').eq('machine_id', machine.data.id)
      if (table === 'machine_readings') query = query.eq('source','simulated')
      const { data, error } = await query.limit(1)
      const found = !error && Boolean(data?.length)
      console.log('[demo-check]', table, found ? 'present' : 'missing')
      return found
    }))
    return checks.every(Boolean)
  } finally { await client.auth.signOut({ scope: 'local' }) }
}
try {
  if (!(await checkDemo())) process.exitCode = 1
} catch {
  console.error('[demo-check] Unexpected failure. Check project configuration.')
  process.exitCode = 1
}
