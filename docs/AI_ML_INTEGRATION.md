# AI/ML integration

MOMENT AI has no connected model or clinical validation. The prediction endpoint exposes a reserved machine-owner contract and returns HTTP 501 MODEL_NOT_CONNECTED for valid requests.

## Authentication and inputs

POST /api/machines/{machine_uuid}/predict with an authenticated same-origin MOMENT AI session and Content-Type: application/json. Use the owning user session. A device ingestion key cannot authenticate a prediction request. Cross-origin requests are rejected. The service checks machine ownership using Supabase RLS before interpreting the payload. Never put service keys in browser code.

Example body

    {"horizon_minutes":15}

The request accepts only horizon_minutes, an integer from 1 to 60. The server currently returns this response.

    {"error":{"code":"MODEL_NOT_CONNECTED","message":"Model not connected."}}

The future success shape is specified in [JSON schemas](schemas/machine-integrations.schema.json) and [TypeScript contracts](../lib/integrations/contracts.ts). Fields are machine_id, model_version, generated_at, horizon_minutes and predicted_volume_ml. Model version and generation time must come from the connected provider, not UI placeholders. A teammate must explicitly bind the provider to server-side owner-scoped queries and verify reading provenance. Store or transmit synthetic and device-origin data separately and keep the research-use label.

Errors use error.code and error.message. HTTP 400 is invalid input, 401 requires login, 403 denies origin, 404 covers missing or inaccessible machine, 413 caps the request at 1024 bytes, 501 reports an unconnected model, and 503 is a temporary verification failure. Retry 503 with bounded backoff. Avoid automatic retry for other errors.
