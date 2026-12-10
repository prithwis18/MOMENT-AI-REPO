import assert from 'node:assert/strict'
import test from 'node:test'
import { parseBenchSnapshot, parseObservation } from '../lib/integrations/observations.ts'

const telemetry = { schema_version: 1, development_stage: 'BENCH_TESTING', clinical_validation: false,
  session_number: 1, system_fault: false, net_weight_g: 105.5, estimated_fluid_ml: 100, estimated_fluid_rate_ml_min: null }

function form(fields = {}) {
  const input = new FormData()
  for (const [key, value] of Object.entries({ study_id: 'BENCH-1', site_code: 'LAB', birth_time_utc: '2026-12-09T13:00',
    measurement_time_utc: '2026-12-09T13:15', ...fields })) input.set(key, value)
  return input
}

test('reads ESP32 values without manufacturing a rate or patient vital signs', () => {
  const result = parseObservation(form({ bench_snapshot: JSON.stringify(telemetry) }))
  assert.equal(result.esp32_estimated_ml, 100)
  assert.equal(result.esp32_rate_ml_min, null)
  assert.equal(result.heart_rate_bpm, null)
  assert.equal(result.reference_blood_loss_ml, null)
  assert.equal(result.measurement_time_utc, '2026-12-09T13:15:00.000Z')
})

test('unarmed telemetry is skipped and faults suppress all instrument measurements', () => {
  assert.equal(parseBenchSnapshot(JSON.stringify({ ...telemetry, session_number: null })), null)
  assert.deepEqual(parseBenchSnapshot(JSON.stringify({ ...telemetry, system_fault: true })), {
    esp32_net_mass_g: null, esp32_estimated_ml: null, esp32_rate_ml_min: null, device_fault: true,
  })
  assert.equal(parseObservation(form()).device_fault, null)
})

test('rejects invalid event times, study identifiers, and blood pressure', () => {
  for (const fields of [
    { study_id: 'invalid id' },
    { birth_time_utc: '2026-02-30T15:23' },
    { measurement_time_utc: '2026-12-09T12:59' },
    { intervention_code: 'TEST' },
    { intervention_code: 'TEST', intervention_time_utc: '2026-12-09T13:16' },
    { systolic_bp_mmhg: '80', diastolic_bp_mmhg: '120' },
    { bench_snapshot: JSON.stringify({ ...telemetry, clinical_validation: true }) },
  ]) assert.throws(() => parseObservation(form(fields)))
})

test('stores Kolkata form timestamps in UTC and prefers an authenticated receipt time', () => {
  const input = form({ birth_time_ist: '2026-12-10T00:10', measurement_time_ist: '2026-12-10T00:21' })
  assert.equal(parseObservation(input).birth_time_utc, '2026-12-09T18:40:00.000Z')
  assert.equal(parseObservation(input).measurement_time_utc, '2026-12-09T18:51:00.000Z')
  assert.equal(parseObservation(input, '2026-12-09T18:55:00.000Z').measurement_time_utc, '2026-12-09T18:55:00.000Z')
})
