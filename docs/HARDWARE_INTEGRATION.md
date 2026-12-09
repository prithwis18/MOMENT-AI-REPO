# Hardware integration

The device endpoint is an integration interface for research testing. There is no deployed or clinically validated hardware in this release. Use synthetic payloads until a separate hardware validation plan is complete.

## Provision a machine key

1. Apply the database migrations, including the device readings migration. Configure SUPABASE_SERVICE_ROLE_KEY only on the server for ingestion.
2. Open Machine, then Details / QR, as the machine owner. Generate a device key and confirm. Close the confirmation to see the one-time key.
3. Copy the key into the device's private provisioning configuration. Use the machine UUID in the URL. Neither the machine QR nor a public code grants ingestion access.
4. Regenerating or revoking the key invalidates the previous key immediately. An account marked Demo cannot manage keys.

## Send a reading

POST /api/machines/{machine_uuid}/readings over HTTPS. Set Content-Type: application/json and Authorization: Bearer DEVICE_KEY. Limit the body to 1024 bytes. Send only reading_id (UUID) and volume_ml (integer, 0 to 10000). Do not send names, patient identifiers, source, timestamps, or measurements from an unvalidated clinical setting.

Example body

    {"reading_id":"de0b9124-dea9-442f-b150-27abc246b70a","volume_ml":84}

The service assigns a UTC receipt timestamp and writes source=device. A repeated reading ID with unchanged volume returns HTTP 200 and the original timestamp. A new reading returns 201. Reusing an ID with changed values returns 409. Save pending UUIDs across retries and never generate a fresh UUID just to retry an uncertain submission.

Arduino/ESP32 example

    #include <WiFiClientSecure.h>
    #include <HTTPClient.h>

    int postReading(const char* url, const char* rootCaPem, const char* deviceKey,
                    const char* readingUuid, unsigned int volumeMl) {
      WiFiClientSecure tls;
      tls.setCACert(rootCaPem);
      HTTPClient http;
      if (!http.begin(tls, url)) return -1;
      http.setTimeout(8000);
      http.setFollowRedirects(HTTPC_DISABLE_FOLLOW_REDIRECTS);
      http.addHeader("Content-Type", "application/json");
      http.addHeader("Authorization", String("Bearer ") + deviceKey);
      String body = String("{\"reading_id\":\"") + readingUuid
        + "\",\"volume_ml\":" + volumeMl + "}";
      int status = http.POST(body);
      http.end();
      return status;
    }

Use a Wi-Fi-connected ESP32 with correct time for certificate validation. Pass the deployed HTTPS endpoint, its trusted root CA, a placeholder at development time, and the device's real private key only through provisioning. Do not disable certificate validation or print the key to Serial.

- 400 or 413 means fix the payload. 401 means inspect the machine UUID and provisioning, or generate a replacement key. 409 means the ID cannot be reused with those values.
- 429 means wait at least the Retry-After interval. The database permits 60 authenticated attempts per machine per 60-second window. Retry transient network and 503 failures with exponential backoff and jitter. Keep the original reading ID.
- Verified live status reflects a recent credential-authenticated receipt, not sensor accuracy. A receipt older than 60 seconds is stale. Demo readings always remain simulated. A key change clears the previous connection state.

See [JSON schemas](schemas/machine-integrations.schema.json).
