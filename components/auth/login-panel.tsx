'use client'

import { useActionState, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { authenticate, signInDemo } from '@/app/auth/actions'

export function LoginPanel({ next, signIn, message }: { next: string; signIn?: boolean; message?: string }) {
  const [mode, setMode] = useState<'login' | 'signup'>(signIn ? 'login' : 'signup')
  const demoSubmitted = useRef(false)
  const [demo, demoAction, demoPending] = useActionState(async (state: { error?: string }, form: FormData) => {
    try { return await signInDemo(state, form) }
    finally { demoSubmitted.current = false }
  }, {})
  return <main className="account-page"><section className="account-panel">
    <Link href="/" className="brand"><Image src="/brand/moment-logo.webp" alt="" width={325} height={540} unoptimized className="brand-logo" priority/><span className="wordmark">MOMENT <span className="brand-accent">AI</span></span></Link>
    {message && <p role="status">{message}</p>}
    <AccountFields key={mode} mode={mode} next={next}/>
    <button type="button" className="btn secondary" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
      {mode === 'login' ? 'Create an account' : 'Already have an account? Sign in'}
    </button>
    <form action={demoAction} onSubmit={event => {
      if (demoSubmitted.current || demoPending) event.preventDefault()
      else demoSubmitted.current = true
    }}>
      <button className="btn secondary demo-account-button" disabled={demoPending} aria-busy={demoPending}>
        {demoPending && <span className="demo-account-spinner" aria-hidden="true"/>}Demo account
      </button>
      {demo.error && <p role="alert">{demo.error}</p>}
    </form>
  </section></main>
}

export function AccountFields({ mode, next }: { mode: 'login' | 'signup' | 'recover' | 'reset'; next: string }) {
  const [state, action, pending] = useActionState(authenticate, {})
  const title = { login: 'Sign in', signup: 'Create your account', recover: 'Forgot password', reset: 'Set a new password' }[mode]
  return <><h1>{title}</h1><form action={action} className="account-fields">
    <input type="hidden" name="mode" value={mode}/><input type="hidden" name="next" value={next}/>
    {mode === 'signup' && <label>Display name (optional)<input name="displayName" maxLength={80} autoComplete="name"/></label>}
    {mode !== 'reset' && <label>Email<input type="email" name="email" required maxLength={254} autoComplete="email"/></label>}
    {mode !== 'recover' && <label>Password<input type="password" name="password" required maxLength={72} minLength={mode === 'login' ? undefined : 8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}/></label>}
    {(mode === 'signup' || mode === 'reset') && <label>Confirm password<input type="password" name="confirmPassword" required minLength={8} maxLength={72} autoComplete="new-password"/></label>}
    <button className="btn primary" disabled={pending}>{pending ? 'Please wait…' : mode === 'recover' ? 'Send reset link' : title}</button>
    {state.error && <p role="alert">{state.error}</p>}{state.message && <p role="status">{state.message}</p>}
  </form>{mode === 'login' && <Link href={'/forgot-password?next=' + encodeURIComponent(next)}>Forgot password?</Link>}</>
}
