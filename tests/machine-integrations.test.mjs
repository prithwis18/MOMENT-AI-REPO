import assert from 'node:assert/strict'
import test from 'node:test'
import { deviceVolume, parseSensorReading, parsePredictionRequest } from '../lib/integrations/contracts.ts'
import { deviceReadingStatus } from '../lib/integrations/live-overview.ts'
import { benchFlowScore } from '../lib/integrations/bench-flow-model.ts'

const reading_id = 'de0b9124-dea9-442f-b150-27abc246b70a'
test('keeps precise ESP32 volume and distinguishes fault status from a measured zero', () => {
  const esp32 = { volume_ml: 0.25, uptime_ms: 1200, session_number: 1, calibration_valid: true,
    near_capacity: false, system_fault: false, buzzer_active: false, oled_online: true }
  const telemetry = { net_mass_g: 0.26, rate_ml_min: null, session_elapsed_ms: 500, remaining_capacity_g: 835, esp32 }
  const reading = { reading_id, volume_ml: 0, telemetry }
  assert.deepEqual(parseSensorReading(reading), reading)
  assert.equal(deviceVolume(reading), 0.25)
  assert.equal(parseSensorReading({ ...reading, volume_ml: 1 }), null)
  assert.equal(parseSensorReading({ ...reading, telemetry: { ...telemetry, esp32: { ...esp32, system_fault: true } } }), null)
  const fault = { ...reading, telemetry: { ...telemetry, net_mass_g: null,
    esp32: { ...esp32, volume_ml: null, system_fault: true, buzzer_active: true } } }
  assert.deepEqual(parseSensorReading(fault), fault)
  assert.equal(deviceVolume(fault), null)
  assert.equal(deviceVolume({ volume_ml: 0, telemetry: null }), 0)
  const idle = { ...fault, telemetry: { ...fault.telemetry, session_elapsed_ms: null,
    esp32: { ...fault.telemetry.esp32, session_number: null, system_fault: false, buzzer_active: false } } }
  assert.deepEqual(parseSensorReading(idle), idle)
})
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

test('accepts bench warning and optical deltas, rejecting supplied model output', () => {
  const telemetry = { net_mass_g: 10, rate_ml_min: 0, session_elapsed_ms: 5000, remaining_capacity_g: 820,
    warning_stage: 1, delta_660_adc: 4, delta_940_adc: 350 }
  assert.deepEqual(parseSensorReading({ reading_id, volume_ml: 9, telemetry }), { reading_id, volume_ml: 9, telemetry })
  assert.equal(parseSensorReading({ reading_id, volume_ml: 9, telemetry: { ...telemetry, warning_stage: 4 } }), null)
  assert.equal(parseSensorReading({ reading_id, volume_ml: 9, telemetry: { ...telemetry, score: 0.9 } }), null)
  assert.equal(benchFlowScore(4, 350), null)
  assert.equal(benchFlowScore(null, 0), null)
  assert.equal(benchFlowScore(0.5079047619047619, -0.014952380952380922)?.toFixed(4), '0.4994')
})
