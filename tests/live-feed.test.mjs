import test from 'node:test'
import assert from 'node:assert/strict'
import { feedStatus, readingIsFresh, inPatientWindow, mergeReadings } from '../lib/integrations/live-feed.ts'
import { authCookieNeedsRefresh } from '../lib/supabase/refresh-hint.ts'

const time = Date.parse('2026-12-10T07:00:00.000Z')
const stamp = offset => new Date(time + offset).toISOString()
const row = (id, offset, telemetry = null) => ({ id, recorded_at: stamp(offset), volume_ml: 42, telemetry })

test('feed marks freshness transitions, delayed Wi-Fi samples and revocation', () => {
  assert.equal(feedStatus(stamp(0), time + 3000), 'Live')
  assert.equal(feedStatus(stamp(0), time + 3000, true), 'Live')
  assert.equal(feedStatus(stamp(0), time + 11_999), 'Live')
  assert.equal(feedStatus(stamp(0), time + 12_000), 'Reconnecting')
  assert.equal(feedStatus(stamp(0), time + 15_000), 'Offline')
  assert.equal(feedStatus(stamp(0), time + 15_000, true), 'Unconfirmed')
  assert.equal(feedStatus(null, time + 3000), 'Offline')
  const late = row('late', 20_000, { transport: 'wifi', device_unix_time_s: time / 1000 })
  assert.equal(feedStatus(stamp(20_000), time + 20_001), 'Live')
  assert.equal(readingIsFresh(late, time + 20_001), false)
  assert.equal(feedStatus(stamp(23_000), time + 23_100), 'Live')
})

test('thirty simulated minutes tolerate ordinary gaps and distinguish two interruption types', () => {
  let heartbeat = time
  let frontendSeen = time
  for (let second = 0; second < 1800; second++) {
    const now = time + second * 1000
    const deviceOut = second >= 900 && second < 923
    const browserOut = second >= 1200 && second < 1223
    if (!deviceOut && (second % 3 === 0 && second % 33 !== 0 || second === 923)) heartbeat = now
    if (!browserOut && (second % 5 === 0 || second === 1223)) frontendSeen = heartbeat
    const status = feedStatus(new Date(frontendSeen).toISOString(), now, browserOut)
    if (!deviceOut && !browserOut && (second < 900 || second >= 925)) assert.equal(status, 'Live')
    if (second === 910) assert.equal(status, 'Reconnecting')
    if (second === 918) assert.equal(status, 'Offline')
    if (second === 1218) assert.equal(status, 'Unconfirmed')
  }
})

test('cursor overlap merges only new IDs and bounds the retained rows', () => {
  const first = row('first', 0)
  const second = row('second', 3000)
  const existing = [first]
  assert.equal(mergeReadings(existing, [first], 2), existing)
  assert.deepEqual(mergeReadings(existing, [second, second, first], 2), [second, first])
  assert.deepEqual(mergeReadings(existing, [second, first], 1), [second])
})

test('patient recording windows reject another patient’s delayed sample and end boundary', () => {
  const wifi = { transport: 'wifi', device_unix_time_s: time / 1000 }
  assert.equal(inPatientWindow(row('old', 6000, wifi), stamp(3000), stamp(9000)), false)
  assert.equal(inPatientWindow(row('end', 9000), stamp(3000), stamp(9000)), false)
  assert.equal(inPatientWindow(row('in', 6000), stamp(3000), stamp(9000)), true)
})

test('proxy schedules refresh for missing, malformed and soon-expiring cookies', () => {
  const base = 'sb-fixture-auth-token'
  const encoded = expires => 'base64-' + Buffer.from(JSON.stringify({ expires_at: expires })).toString('base64url')
  assert.equal(authCookieNeedsRefresh([], base, time), true)
  assert.equal(authCookieNeedsRefresh([{ name: base, value: 'invalid' }], base, time), true)
  assert.equal(authCookieNeedsRefresh([{ name: base, value: encoded((time + 89_000) / 1000) }], base, time), true)
  const future = encoded((time + 120_000) / 1000)
  assert.equal(authCookieNeedsRefresh([{ name: base + '.1', value: future.slice(10) }, { name: base + '.0', value: future.slice(0, 10) }], base, time), false)
})
