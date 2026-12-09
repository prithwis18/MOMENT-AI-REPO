'use client'

import { useEffect } from 'react'

export default function ErrorState({ retry, error }: { retry: () => void; error: Error }) {
  useEffect(() => { console.warn('[moment] Page render failed', error.name === 'Error' ? 'application error' : 'unexpected error') }, [error])
  return <main className="account-page"><section className="card account-panel" role="alert">
    <h1>This page could not load</h1><p>Try loading it again in a moment.</p>
    <button className="control-button secondary" onClick={retry}>Try again</button>
    <a className="research-link" href="/">Back to dashboard</a>
  </section></main>
}
