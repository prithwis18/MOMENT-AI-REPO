import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { pageNumber, parseReading, parseSession } from '../lib/research/validation.ts'

const id = '32f1bf77-4ca1-4945-97f6-a0712b6a40ff'
const now = Date.parse('2026-12-08T00:00:00Z')

test('accepts and normalizes a synthetic research code and denies extra fields', () => {
  assert.deepEqual(parseSession({ id, research_code: ' sim-001 ' }).value, { id, research_code: 'SIM-001' })
  assert.ok(parseSession({ id, research_code: 'SIM-001', owner_id: id }).error)
  assert.ok(parseSession({ id, research_code: 'bad code' }).error)
  assert.ok(parseSession({ id: 'wrong', research_code: 'SIM-001' }).error)
})

test('keeps zero distinct from a missing measurement and enforces mL and provenance', () => {
  assert.equal(parseReading({ id, volume_ml: 0 }, now).value.volume_ml, 0)
  for (const volume_ml of [undefined, null, '0', -1, 0.1, 10001]) {
    assert.ok(parseReading({ id, volume_ml }, now).error)
  }
  assert.ok(parseReading({ id, volume_ml: 120, source: 'device' }, now).error)
})

test('requires real calendar dates, a timezone and a reasonable future time', () => {
  assert.equal(parseReading({ id, volume_ml: 120, observed_at: '2026-12-08T05:30:00+05:30' }, now).value.observed_at,
    '2026-12-08T00:00:00.000Z')
  for (const observed_at of ['2026-02-30T00:00:00Z', '2026-12-08T00:00:00', '2026-12-08T00:06:00Z']) {
    assert.ok(parseReading({ id, volume_ml: 120, observed_at }, now).error)
  }
  assert.equal(pageNumber(null), 1)
  assert.equal(pageNumber('30'), 30)
  assert.equal(pageNumber('1.5'), null)
})
