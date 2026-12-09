export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key || url.includes('your-project-ref') || key === 'sb_publishable_your_key') return null

  try {
    const parsed = new URL(url)
    const local = ['localhost', '127.0.0.1'].includes(parsed.hostname)
    if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) return null
    if (parsed.username || parsed.password || parsed.origin !== url.replace(/\/$/, '')) return null
    // The current publishable key format carries no privileged credentials.
    if (!key.startsWith('sb_publishable_')) return null
    return { url, key }
  } catch {
    return null
  }
}
