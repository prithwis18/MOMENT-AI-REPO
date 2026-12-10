export type IntegrationStatus = {
  hardware: 'offline' | 'connected' | 'reconnecting' | 'unknown'
  modelVersion: string | null
  available: boolean
}

export const offlineStatus: IntegrationStatus = { hardware: 'offline', modelVersion: null, available: true }
export const unknownStatus: IntegrationStatus = { hardware: 'unknown', modelVersion: null, available: false }

export function parseIntegrationStatus(value: unknown, now = Date.now()): IntegrationStatus {
  if (!value || typeof value !== 'object') return unknownStatus
  const payload = value as Record<string, unknown>
  const observed = typeof payload.observedAt === 'string' ? Date.parse(payload.observedAt) : NaN
  if (!Number.isFinite(observed) || observed > now + 5000 || now - observed > 90000) return unknownStatus
  const model = payload.model as { ready?: unknown; version?: unknown } | null
  const version = typeof model?.version === 'string' && /^[\w.+-]{1,64}$/.test(model.version) ? model.version : null
  const hardware = payload.hardwareConnected === true ? 'connected'
    : payload.hardwareConnected === false ? 'offline' : 'unknown'
  return { hardware, modelVersion: model?.ready === true ? version : null, available: hardware !== 'unknown' }
}
