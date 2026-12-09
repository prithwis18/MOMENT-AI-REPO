'use client'

import { useActionState, useEffect, useRef } from 'react'
import { signInFromDemoQr } from '@/app/auth/actions'

export function DemoDashboardEntry() {
  const form = useRef<HTMLFormElement>(null)
  const started = useRef(false)
  const [state, action, pending] = useActionState(signInFromDemoQr, { error: '' })

  useEffect(() => {
    if (started.current) return
    started.current = true
    form.current?.requestSubmit()
  }, [])

  return <form ref={form} action={action}>
    {state.error && <p role="alert">{state.error}</p>}
    <button type="submit" className="btn primary" disabled={pending}>
      {pending ? 'Opening Dashboard?' : 'Open Demo Dashboard'}
    </button>
  </form>
}
