# Hardware integration

The device endpoint is an integration interface for research testing. There is no deployed or clinically validated hardware in this release. Use synthetic payloads until a separate hardware validation plan is complete.

## Provision a machine key

1. Apply the database migrations, including the device readings migration. Configure SUPABASE_SERVICE_ROLE_KEY only on the server for ingestion.
2. Open Machine, then Details / QR, as the machine owner. Generate a device key and confirm. Close the confirmation to see the one-time key.
3. Copy the key into the device's private provisioning configuration. Use the machine UUID in the URL. Neither the machine QR nor a public code grants ingestion access.
4. Regenerating or revoking the key invalidates the previous key immediately. An account marked Demo cannot manage keys.

## Send a reading

POST /api/machines/{machine_uuid}/readings over HTTPS. Set Content-Type: application/json and Authorization: Bearer DEVICE_KEY. Limit the body to 1024 bytes. Send reading_id (UUID) and volume_ml (integer, 0 to 10000). The optional telemetry object takes net_mass_g, rate_ml_min, session_elapsed_ms, and remaining_capacity_g, with optional warning_stage and ambient-compensated optical delta fields. Use null for unavailable measurements. Apply `20261209000200_machine_live_telemetry.sql` before deploying the updated API. Do not send names, patient identifiers, source, timestamps, or measurements from an unvalidated clinical setting.

Example body

    {"reading_id":"de0b9124-dea9-442f-b150-27abc246b70a","volume_ml":84}

The service assigns a UTC receipt timestamp and writes source=device. A repeated reading ID with unchanged volume and telemetry returns HTTP 200 and the original timestamp. A new reading returns 201. Reusing an ID with changed values returns 409. Save pending UUIDs across retries and never generate a fresh UUID just to retry an uncertain submission.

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

## Windows USB gateway to the existing readings API

The Stage 1 ESP32 firmware exposes `TELEMETRY` on USB Serial. With the bench assembly tared and armed, close all other programs using the same COM port. Validate a USB reading locally without uploading it.

    powershell -NoProfile -ExecutionPolicy Bypass -File scripts/Connect-MomentEsp32.ps1 -Port COM3 -DryRun -Once

To make one real bench submission, replace the example origin and machine UUID. The script prompts for that machine's device key without echoing it. A temporary `MOMENT_DEVICE_KEY` process environment variable is also supported.

    powershell -NoProfile -ExecutionPolicy Bypass -File scripts/Connect-MomentEsp32.ps1 -Port COM3 -SiteUrl https://example.org -MachineId 00000000-0000-4000-8000-000000000001 -Once

Confirm that the script prints a successful receipt and that Overview shows the reading and its source. Omit `-Once` to poll every ten seconds. The regular-account Overview checks the feed every five seconds while visible and marks a reading stale after 60 seconds. Stop the gateway with Ctrl+C before using the browser snapshot form or another serial monitor. The gateway rounds calibrated, fault-free estimated collected volume to the existing integer `volume_ml` contract. Network retries reuse the same reading UUID. Staff observations and vital signs use the signed-in research page below.

## USB research observations

For the expanded live dashboard, start the gateway with `-LiveDetails -IntervalSeconds 2` after the matching website build is deployed. The feed keeps fractional ESP32 volume, calibration, OLED, buzzer, capacity, fault and session state, including status snapshots while idle or faulted. The integer API volume field remains for compatibility. The dashboard uses the ESP32 value and shows unavailable measurements as blank. A visible dashboard refreshes every five seconds.

## Direct ESP32 Wi-Fi

With the matching ESP32 firmware installed and the USB gateway paused, open Windows PowerShell in the website directory and run:

    powershell -NoProfile -ExecutionPolicy Bypass -File scripts/Provision-MomentEsp32Wifi.ps1 -Port COM3 -MachineId YOUR_MACHINE_UUID

Enter the private 2.4 GHz network name and password at the prompts. The script reuses the encrypted Windows gateway key when available and transfers the configuration and the Windows-validated MOMENT trust anchor over USB. Press EN after the board acknowledges provisioning. The board obtains its time over NTP and submits physical readings over HTTPS. Keep the empty container in place on reset so bench auto-start can arm. Keep the USB gateway paused while direct Wi-Fi is working to avoid overlapping records.

The dashboard shows Kolkata time for server receipts and for NTP-synchronized Wi-Fi samples. The five-minute projection extends measured bench flow up to remaining capacity and requires fresh device data. The separate optical score is calculated on the ESP32 with the existing bench coefficients and is absent outside the model's training range. Patient research reports use recorded observations, which can attach a recent authenticated receipt.

Apply `20261209000100_machine_observations.sql` to the target Supabase database. Open the machine overview and select **Research observations**. Use a browser with Web Serial support over HTTPS, connect the ESP32 by USB, close other Serial monitors, and arm the current bench firmware. **Capture ESP32 over USB** requests one `TELEMETRY` snapshot at 115200 baud. Capture sets the UTC measurement time from the browser clock. A device fault can be saved with its sensor values unavailable. Estimated collected fluid and staff-entered reference blood loss are distinct fields.

Enter a pseudonymous study ID, site code and UTC birth time. Reference measurements, pulse, pressure and coded interventions are entered by staff when available. Use synthetic entries for bench checks. The machine owner can give an authorized staff account read-only access to the observation page using that person's signed-in account UUID and can revoke access there. An observation link alone grants no access. Saved snapshots are visible on refresh. This workflow captures observations on demand. The separate device-key ingestion endpoint accepts both legacy volume-only readings and volume with device telemetry.
