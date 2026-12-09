'use server'

import { provisionDemo, ProvisionError } from '@/lib/supabase/demo-provision.mjs'
import { resolveAppBaseUrl } from '@/lib/app-url'
import { createHash } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createServerSupabase, researchIdentity } from '@/lib/supabase/server'
import { demoMachineSerial } from '@/lib/machines/qr'
import { permit } from '@/lib/machines/throttle'
import { workspaceDestination } from '@/lib/supabase/redirects'

export type AuthResult = { error?: string; message?: string }
const rateLimitMessage = 'Too many requests. Wait a minute and try again.'

export async function authenticate(_: AuthResult, form: FormData): Promise<AuthResult> {
  const mode = form.get('mode')
  if (mode !== 'login' && mode !== 'signup' && mode !== 'recover' && mode !== 'reset') {
    return { error: 'Choose a valid account action.' }
  }

  const supabase = await createServerSupabase()
  if (!supabase) return { error: 'The research workspace is waiting for Supabase setup.' }
  const email = String(form.get('email') ?? '').trim()
  const password = String(form.get('password') ?? '')
  const next = workspaceDestination(form.get('next'))

  if (mode !== 'reset' && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { error: 'Enter a valid email address.' }
  }
  if (mode !== 'recover' && (!password || password.length > 72)) {
    return { error: 'Enter a password of up to 72 characters.' }
  }
  const displayName = String(form.get('displayName') ?? '').trim()
  if (displayName.length > 80) return { error: 'Use a display name of at most 80 characters.' }
  if ((mode === 'signup' || mode === 'reset') && password !== form.get('confirmPassword')) return { error: 'The passwords do not match.' }
  if ((mode === 'signup' || mode === 'reset') && password.length < 8) {
    return { error: 'Use at least 8 characters for your password.' }
  }
  if ((mode === 'signup' || mode === 'reset') && Buffer.byteLength(password, 'utf8') > 72) {
    return { error: 'Use a shorter password. Some characters take more space.' }
  }

  if (mode === 'login') {
    const bucket = createHash('sha256').update(email.toLowerCase()).digest('hex')
    if (!permit('login:' + bucket, 10, 60_000)) return { error: rateLimitMessage }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error?.status === 429) return { error: rateLimitMessage }
    if (error?.code === 'email_not_confirmed') return { error: 'Your email is not confirmed. If you received a confirmation link, follow it before signing in.' }
    if (error?.code === 'invalid_credentials') return { error: 'The email or password is incorrect.' }
    if (error || !data.session) return { error: 'Sign-in failed. Wait a moment and try again.' }
    redirect(next)
  }

  if (mode === 'reset') {
    const store = await cookies()
    const { data } = await supabase.auth.getClaims()
    const recovery = store.get('moment-recovery')?.value
    if (!recovery || recovery !== data?.claims?.session_id) {
      return { error: 'This reset link has expired. Request another password reset.' }
    }
    const profile = await supabase.from('profiles').select('is_demo').eq('id', data.claims.sub).maybeSingle()
    if (!profile.data || profile.data.is_demo) return { error: 'Password changes are unavailable for this account.' }
    const { error } = await supabase.auth.updateUser({ password })
    if (error?.status === 429) return { error: rateLimitMessage }
    if (error) return { error: 'Choose a different password of at least 8 characters and try again.' }
    store.delete('moment-recovery')
    redirect(next)
  }

  if (mode === 'signup') {
    if (!permit('signup:' + email.toLowerCase(), 1, 60_000)) return { error: rateLimitMessage }
    const origin = resolveAppBaseUrl(process.env, await headers())
    const callback = origin ? new URL('/auth/confirm', origin) : null
    callback?.searchParams.set('next', next)
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        ...(callback ? { emailRedirectTo: callback.href } : {}),
        data: { display_name: displayName || email.split('@')[0].slice(0, 80) },
      },
    })
    if (error?.status === 429) return { error: rateLimitMessage }
    if (error?.code === 'weak_password') return { error: 'Choose a stronger password and try again.' }
    if (error) return { error: 'Account creation failed. Wait a moment and try again.' }
    if (data.session) redirect(next)
    return { message: 'You were not signed in. If you received a confirmation link, follow it and then sign in. If you already have an account, sign in with your password.' }
  }

  const origin = resolveAppBaseUrl(process.env, await headers())
  if (!origin) return { error: 'Email links are temporarily unavailable.' }
  const callback = new URL('/auth/confirm', origin)
  callback.searchParams.set('next', next)
  callback.searchParams.set('flow', 'recovery')

  if (process.env.DEMO_EMAIL && email.toLowerCase() === process.env.DEMO_EMAIL.toLowerCase()) return { message: 'If an account exists for this email, a reset link will arrive shortly.' }
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: callback.href })
  if (error?.status === 429) return { error: rateLimitMessage }
  if (error && error.code !== 'user_not_found') return { error: 'The reset request failed. Wait a moment and try again.' }
  return { message: 'If an account exists for this email, a reset link will arrive shortly.' }
}

export async function signOut() {
  const supabase = await createServerSupabase()
  const result = await supabase?.auth.signOut({ scope: 'local' })
  if (result?.error) redirect('/login?error=sign-out')
  const store = await cookies()
  store.delete('moment-recovery')
  redirect('/login?signedout=1')
}

function demoUnavailable(reason: string): AuthResult {
  console.warn('[demo-auth] ' + reason)
  return { error: 'Demo account could not start. Please try again.' }
}

let demoRepair: Promise<boolean> | undefined

export async function signInDemo(_: AuthResult, _form: FormData): Promise<AuthResult> {
  return startDemo(false)
}

export async function signInFromDemoQr(_: AuthResult): Promise<AuthResult> {
  const identity = await researchIdentity()
  if (identity.status === 'signed-in') redirect('/')
  if (identity.status !== 'signed-out' && identity.status !== 'expired') {
    return demoUnavailable('Demo QR account verification unavailable')
  }
  return startDemo(true)
}

async function startDemo(fromQr: boolean): Promise<AuthResult> {
  const email = process.env.DEMO_EMAIL?.trim()
  const password = process.env.DEMO_PASSWORD
  const missing = [!email && 'DEMO_EMAIL missing', !password?.trim() && 'DEMO_PASSWORD missing'].filter(Boolean)
  if (!email || !password?.trim()) return demoUnavailable(missing.join('; '))
  if (!permit('demo', 12, 60_000)) return demoUnavailable('Demo rate limit reached')

  const supabase = await createServerSupabase()
  if (!supabase) return demoUnavailable('Supabase server configuration missing')
  let result = await supabase.auth.signInWithPassword({ email, password })
  if (['invalid_credentials', 'user_not_found'].includes(result.error?.code ?? '') && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    try {
      demoRepair ??= provisionDemo({ missingOnly: true }).finally(() => { demoRepair = undefined })
      if (await demoRepair) {
        console.info('[demo-auth] Missing demo account provisioned; retrying sign-in')
        result = await supabase.auth.signInWithPassword({ email, password })
      }
    } catch (error) {
      return demoUnavailable(error instanceof ProvisionError ? 'Demo repair failed: ' + error.message : 'Demo repair failed unexpectedly')
    }
  }
  const { data, error } = result
  if (error || !data.user || !data.session) {
    if (error?.status === 429) return demoUnavailable('Supabase Auth rate limit reached')
    if (error?.code === 'user_not_found') return demoUnavailable('Demo Auth account not found')
    if (error?.code === 'invalid_credentials') return demoUnavailable('Supabase rejected credentials: demo account missing or password incorrect')
    if (error?.code === 'email_not_confirmed') return demoUnavailable('Demo Auth email is unconfirmed')
    if (error?.code === 'user_banned') return demoUnavailable('Demo Auth account is disabled')
    if (error?.name === 'AuthRetryableFetchError' || (error?.status ?? 0) >= 500) return demoUnavailable('Supabase Auth unavailable')
    return demoUnavailable('Supabase password sign-in did not return a demo session')
  }
  const profile = await supabase.from('profiles').select('is_demo').eq('id', data.user.id).maybeSingle()
  if (profile.error || profile.data?.is_demo !== true) {
    const cleanup = await supabase.auth.signOut({ scope: 'local' })
    if (cleanup.error) console.warn('[demo-auth] Failed to clear rejected demo session')
    if (profile.error) return demoUnavailable('Demo profile query failed')
    return demoUnavailable(profile.data ? 'Demo profile is not marked read-only' : 'Demo profile missing')
  }
  if (fromQr) {
    const machine = await supabase.from('machines').select('id').eq('owner_id', data.user.id).eq('serial', demoMachineSerial).maybeSingle()
    if (machine.error || !machine.data) {
      await supabase.auth.signOut({ scope: 'local' })
      return demoUnavailable('Dedicated Demo machine unavailable')
    }
  }
  redirect('/')
}
