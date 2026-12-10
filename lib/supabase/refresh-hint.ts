type Cookie = { name: string; value: string }

// This is a scheduling hint only. The server still verifies signatures and session access.
export function authCookieNeedsRefresh(cookies: Cookie[], base: string, now = Date.now()) {
  const whole = cookies.find(cookie => cookie.name === base)?.value
  const chunks = new Map(cookies.map(({ name, value }) => [name, value]))
  let value = whole ?? ''
  if (!whole) {
    for (let index = 0; index < 8 && chunks.has(base + '.' + index); index++) {
      value += chunks.get(base + '.' + index)
    }
  }
  if (!value || value.length > 24_000) return true
  try {
    const encoded = value.startsWith('base64-') ? Buffer.from(value.slice(7), 'base64url').toString('utf8') : value
    const expires = JSON.parse(encoded).expires_at
    return typeof expires !== 'number' || !Number.isFinite(expires) || expires * 1000 <= now + 90_000
  } catch {
    return true
  }
}
