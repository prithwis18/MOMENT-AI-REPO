import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseIntegrationStatus, unknownStatus } from '../lib/integration-status.ts'

const now = Date.parse('2026-12-08T10:00:00Z')
const fresh = { observedAt: new Date(now - 1000).toISOString(), hardwareConnected: true,
  model: { ready: true, version: '2.2.0' } }

test('reports fresh connectivity and the version of a ready model', () => {
  assert.deepEqual(parseIntegrationStatus(fresh, now), {
    hardware: 'connected', modelVersion: '2.2.0', available: true,
  })
})

test('fails closed for stale status, unready models and invalid versions', () => {
  assert.deepEqual(parseIntegrationStatus(fresh, now + 90001), unknownStatus)
  assert.equal(parseIntegrationStatus({ ...fresh, model: { ready: false, version: '2.2.0' } }, now).modelVersion, null)
  assert.equal(parseIntegrationStatus({ ...fresh, model: { ready: true, version: '<script>' } }, now).modelVersion, null)
  assert.equal(parseIntegrationStatus({ ...fresh, hardwareConnected: 'true' }, now).hardware, 'unknown')
})
