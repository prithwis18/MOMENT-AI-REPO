import { provisionDemo, ProvisionError } from '../lib/supabase/demo-provision.mjs'

provisionDemo().then(() => console.log('[demo-provision] Confirmed demo and synthetic fixtures are ready.')).catch(error => {
  console.error('[demo-provision]', error instanceof ProvisionError ? error.message : 'Unexpected provisioning failure. Check project configuration.')
  process.exitCode = 1
})
