import assert from 'node:assert/strict'
import test from 'node:test'
import { parsePreferences } from '../lib/preferences.ts'

const valid = { threshold: 450, units: 'mL', themePreference: 'system', notifications: false }

test('accepts the complete preference payload', () => {
  assert.deepEqual(parsePreferences(valid), valid)
})

test('rejects ownership fields and invalid preference values', () => {
  for (const input of [
    null, [], { ...valid, owner_id: 'some-user' },
    { ...valid, threshold: 99 }, { ...valid, threshold: 1001 }, { ...valid, threshold: 450.1 },
    { ...valid, units: 'kg' }, { ...valid, themePreference: 'unknown' }, { ...valid, notifications: 'false' },
  ]) assert.equal(parsePreferences(input), null)
})
