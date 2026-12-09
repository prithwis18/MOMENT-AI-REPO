'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { authenticate } from '@/app/auth/actions'

const labels = {
  login: 'Sign in',
  signup: 'Create an account',
  recover: 'Send reset link',
  reset: 'Save new password',
}

export function AccountForm({ mode, next }: { mode: keyof typeof labels; next: string }) {
  const [result, action, pending] = useActionState(authenticate, {})
  const suffix = '&next=' + encodeURIComponent(next)

  return <>
    <form action={action} className="research-form">
      <input type="hidden" name="mode" value={mode}/>
      <input type="hidden" name="next" value={next}/>
      {mode !== 'reset' && <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>}
      {mode !== 'recover' && <label>{mode === 'reset' ? 'New password' : 'Password'}
        <input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          minLength={mode === 'login' ? undefined : 8} maxLength={72} required/>
      </label>}
      {result.error && <p className="research-error" role="alert">{result.error}</p>}
      {result.message && <p role="status">{result.message}</p>}
      <button className="research-button" disabled={pending}>{pending ? 'Please wait…' : labels[mode]}</button>
    </form>
    <nav className="research-links" aria-label="Account options">
      {mode !== 'login' && <Link href={'/auth?mode=login' + suffix}>Sign in</Link>}
      {mode !== 'signup' && <Link href={'/auth?mode=signup' + suffix}>Create an account</Link>}
      {mode !== 'recover' && <Link href={'/auth?mode=recover' + suffix}>Forgot password?</Link>}
    </nav>
  </>
}
