import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveAppBaseUrl, isLocalAppUrl } from '../lib/app-url.ts'

const forwarded = new Headers({ 'x-forwarded-host': 'proxy.example.com:8443', 'x-forwarded-proto': 'https' })
test('explicit origin overrides platform and request headers', () => {
  assert.equal(resolveAppBaseUrl({ APP_BASE_URL: 'https://app.example.com/', VERCEL_PROJECT_PRODUCTION_URL: 'platform.example.com' }, forwarded), 'https://app.example.com')
})
test('uses the production platform hostname over forwarded request headers', () => {
  assert.equal(resolveAppBaseUrl({ NODE_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'platform.example.com' }, forwarded), 'https://platform.example.com')
})
test('only production with a trusted proxy accepts valid forwarded headers', () => {
  assert.equal(resolveAppBaseUrl({ NODE_ENV: 'production' }, forwarded), null)
  const env = { NODE_ENV: 'production', APP_TRUST_PROXY: '1' }
  assert.equal(resolveAppBaseUrl(env, forwarded), 'https://proxy.example.com:8443')
  for (const host of ['example.com/path', 'first.example.com, second.example.com', 'user@domain.example']) {
    assert.equal(resolveAppBaseUrl(env, new Headers({ 'x-forwarded-host': host, 'x-forwarded-proto': 'https' })), null)
  }
})
test('development falls back to localhost and ignores forwarded headers', () => {
  assert.equal(resolveAppBaseUrl({ NODE_ENV: 'development', APP_TRUST_PROXY: '1' }, forwarded), 'http://localhost:3000')
})
test('rejects malformed origins and falls through to the next valid source', () => {
  for (const value of ['ftp://app.example.com', 'https://user@host.example.com', 'https://example.com/route', 'https://example.com?foo=x', 'https://example.com\\evil.com', 'https://example.com//']) {
    assert.equal(resolveAppBaseUrl({ NODE_ENV: 'production', APP_BASE_URL: value }), null)
  }
  assert.equal(resolveAppBaseUrl({ APP_BASE_URL: 'invalid', VERCEL_PROJECT_PRODUCTION_URL: 'valid.example.com' }), 'https://valid.example.com')
})
test('detects localhost, private IPv4 and IPv6 without confusing public HTTPS domains', () => {
  for (const host of ['localhost', '127.0.0.1', '192.168.1.20', '10.0.0.1', '172.20.1.1', '[::1]', '[fd00::2]', '[::ffff:192.168.1.20]']) {
    assert.equal(isLocalAppUrl('http://' + host), true)
  }
  assert.equal(isLocalAppUrl('https://public.example.com'), false)
})
