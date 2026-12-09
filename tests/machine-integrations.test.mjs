import assert from 'node:assert/strict'
import test from 'node:test'
import { parseSensorReading, parsePredictionRequest } from '../lib/integrations/contracts.ts'
import { deviceReadingStatus } from '../lib/integrations/live-overview.ts'

const reading_id = 'de0b9124-dea9-442f-b150-27abc246b70a'
test('validates zero and maximum and rejects fabricated device provenance', () => {
  for (const volume_ml of [0, 10000]) assert.deepEqual(parseSensorReading({ reading_id, volume_ml }), { reading_id, volume_ml })
  for (const volume_ml of [-1, 10001, 1.2, '42']) assert.equal(parseSensorReading({ reading_id, volume_ml }), null)
  assert.equal(parseSensorReading({ reading_id: 'bad', volume_ml: 1 }), null)
  assert.equal(parseSensorReading({ reading_id, volume_ml: 1, source: 'simulated' }), null)
  assert.equal(parseSensorReading({ reading_id, volume_ml: 1, recorded_at: '2026-01-01' }), null)
})
test('accepts only the bounded prediction horizon contract', () => {
  assert.deepEqual(parsePredictionRequest({ horizon_minutes: 15 }), { horizon_minutes: 15 })
  for (const value of [null, {}, { horizon_minutes: 0 }, { horizon_minutes: 61 }, { horizon_minutes: '15' }, { horizon_minutes: 15, model: 'unverified' }]) {
    assert.equal(parsePredictionRequest(value), null)
  }
})

test('validates optional telemetry while preserving zero and missing flow', () => {
  const telemetry = { net_mass_g: 0, rate_ml_min: null, session_elapsed_ms: 0, remaining_capacity_g: 835.97 }
  assert.deepEqual(parseSensorReading({ reading_id, volume_ml: 0, telemetry }), { reading_id, volume_ml: 0, telemetry })
  for (const invalid of [null, { ...telemetry, rate_ml_min: -1 }, { ...telemetry, session_elapsed_ms: 1.5 }, { ...telemetry, net_mass_g: '0' }, { ...telemetry, source: 'device' }]) {
    assert.equal(parseSensorReading({ reading_id, volume_ml: 0, telemetry: invalid }), null)
  }
})

test('only recent confirmed device receipts count as live', () => {
  const received = '2026-12-09T12:00:00Z'
  const time = Date.parse(received)
  assert.equal(deviceReadingStatus(received, received, time + 60_000), 'Live (verified)')
  assert.equal(deviceReadingStatus(received, received, time + 60_001), 'Stale reading')
  assert.equal(deviceReadingStatus(null, received, time + 1), 'Waiting for device')
  assert.equal(deviceReadingStatus(received, null, time + 1), 'Waiting for device')
  assert.equal(deviceReadingStatus(received, received, time - 1), 'Waiting for device')
})
