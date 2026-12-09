import assert from 'node:assert/strict'
import test from 'node:test'
import { parseSensorReading, parsePredictionRequest } from '../lib/integrations/contracts.ts'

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
