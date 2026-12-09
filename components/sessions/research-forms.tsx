'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from '@/components/layout/session-context'
import { loginLink } from '@/lib/supabase/redirects'

type SaveResult = { error: string; expired?: boolean } | { id: string }

function useResearchSave(endpoint: string) {
  const previous = useRef<{ payload: string; id: string } | null>(null)
  const inFlight = useRef(false)
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<SaveResult | null>(null)

  async function save(fields: Record<string, unknown>) {
    if (inFlight.current) return
    inFlight.current = true
    setPending(true)
    setResult(null)
    try {
      const payload = JSON.stringify(fields)
      if (previous.current?.payload !== payload) {
        previous.current = { payload, id: globalThis.crypto.randomUUID() }
      }
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, id: previous.current.id }),
      })
      const data = await response.json()
      if (!response.ok) {
        if (response.status === 409) previous.current = null
        setResult({ error: data.error || 'Unable to save. Try again.', expired: response.status === 401 })
        return
      }
      previous.current = null
      setResult({ id: data.item.id })
      return data.item.id as string
    } catch {
      setResult({ error: 'The save could not be confirmed. Retry with the same values.' })
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  return { pending, result, save }
}

function SaveFeedback({ result, path, success }: { result: SaveResult | null; path: string; success: string }) {
  if (!result) return null
  if ('error' in result) return <p className="research-error" role="alert">
    {result.error} {result.expired && <Link className="research-link" href={loginLink(path)}>Sign in again</Link>}
  </p>
  return <p role="status">{success}</p>
}

export function CreateResearchSession() {
  const router = useRouter()
  const { pending, result, save } = useResearchSave('/api/sessions')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code') ?? '').trim().toUpperCase()
    const id = await save({ research_code: code })
    if (id) router.push('/workspace/' + id + '?created=1')
  }

  return <section className="card research-panel">
    <h2 className="card-title">Create a research session</h2>
    <form onSubmit={submit} className="research-form">
      <label>Research code
        <input name="code" placeholder="SIM-001" required minLength={3} maxLength={32}
          pattern={String.raw`[A-Za-z0-9][A-Za-z0-9\x2d]{2,31}`} autoComplete="off" aria-describedby="code-help" disabled={pending}/>
      </label>
      <p className="chart-subtitle" id="code-help">Use 3–32 letters, numbers or hyphens. Use a made-up code without patient information.</p>
      <button className="research-button" disabled={pending}>{pending ? 'Creating…' : 'Create session'}</button>
      <SaveFeedback result={result} path="/workspace" success="Session created."/>
    </form>
  </section>
}

export function AddResearchReading({ sessionId }: { sessionId: string }) {
  const router = useRouter()
  const { units } = useSession()
  const path = '/workspace/' + sessionId
  const { pending, result, save } = useResearchSave('/api/sessions/' + sessionId + '/readings')
  const [volume, setVolume] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (volume.trim() === '') return
    const volume_ml = units === 'L' ? Math.round(Number(volume) * 1000) : Number(volume)
    const id = await save({ volume_ml })
    if (id) {
      setVolume('')
      router.replace(path, { scroll: false })
      router.refresh()
    }
  }

  return <section className="card research-panel">
    <h2 className="card-title">Add a simulated reading</h2>
    <form onSubmit={submit} className="research-form">
      <label>Volume ({units})
        <input type="number" inputMode={units === 'L' ? 'decimal' : 'numeric'} value={volume}
          onChange={event => setVolume(event.target.value)} onFocus={event => event.currentTarget.select()}
          min={0} max={units === 'mL' ? 10000 : 10} step={units === 'mL' ? 1 : 0.001}
          placeholder={units === 'mL' ? '125' : '0.125'} required disabled={pending}/>
      </label>
      <p className="chart-subtitle">The server records the time when you save.</p>
      <button className="research-button" disabled={pending || ('id' in (result ?? {}) && volume === '')}>{pending ? 'Saving…' : 'Save simulated reading'}</button>
      <SaveFeedback result={result} path={path} success="Simulated reading saved."/>
    </form>
  </section>
}
