export function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const missing = [
    !process.env.DEMO_EMAIL?.trim() && 'DEMO_EMAIL',
    !process.env.DEMO_PASSWORD?.trim() && 'DEMO_PASSWORD',
    !process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() && 'SUPABASE_SERVICE_ROLE_KEY (self-repair)',
  ].filter(Boolean)
  if (missing.length) console.warn('[demo-config] Missing: ' + missing.join(', '))
  else console.info('[demo-config] Required environment variables are set')
}
