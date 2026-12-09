import 'server-only'
import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { supabaseConfig } from '@/lib/supabase/config'
import { boundedSupabaseFetch } from '@/lib/supabase/bounded-fetch'

export function deviceKeyHash(key: string) {
  return createHash('sha256').update(key).digest('hex')
}

export function createDeviceIngestClient() {
  const config = supabaseConfig()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!config || !key || !(key.startsWith('sb_secret_') || key.startsWith('eyJ'))) return null
  return createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: boundedSupabaseFetch },
  })
}
