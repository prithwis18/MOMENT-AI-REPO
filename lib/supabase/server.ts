import { boundedSupabaseFetch, withinSessionBudget } from './bounded-fetch'
import { createServerClient } from '@supabase/ssr'
import { cookies, headers } from 'next/headers'
import { supabaseConfig } from './config'
import { cache } from 'react'

export async function createServerSupabase() {
  const config = supabaseConfig()
  if (!config) return null
  const store = await cookies()

  return createServerClient(config.url, config.key, {
    global: { fetch: boundedSupabaseFetch },
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (entries) => {
        try {
          entries.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // Server Components are read-only. Proxy writes refreshed cookies before rendering.
        }
      },
    },
  })
}

export const researchIdentity = cache(async function researchIdentity() {
  const supabase = await createServerSupabase()
  if (!supabase) return { status: 'unconfigured' } as const
  const diagnostics = (await headers()).get('x-moment-session-state')
  if (diagnostics === 'unavailable') return { status: 'unavailable' } as const
  const verified = await withinSessionBudget(supabase.auth.getClaims())
  if (!verified) return { status: 'unavailable' } as const
  const { data, error } = verified
  if (error && (error.name === 'AuthRetryableFetchError' || (error.status ?? 0) >= 500)) {
    return { status: 'unavailable' } as const
  }
  if (!data?.claims?.sub || data.claims.is_anonymous === true) {
    return diagnostics === 'expired' ? { status: 'expired' } as const : { status: 'signed-out' } as const
  }
  const gate = await withinSessionBudget(Promise.resolve(supabase.rpc('moment_account_session_allowed')))
  if (!gate || gate.error) return { status: 'unavailable' } as const
  if (gate.data !== true) return { status: 'expired' } as const
  return { status: 'signed-in', supabase, id: data.claims.sub } as const
})
