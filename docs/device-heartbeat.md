# Android device heartbeat

The app can send a heartbeat to the LifeOS Supabase Edge Function every 60
seconds (and when device state changes):

```http
POST https://<project-ref>.supabase.co/functions/v1/device-heartbeat
x-device-token: <one-time-device-token>
Content-Type: application/json
```

```json
{
  "telemetry": {
    "battery": {
      "percent": 82,
      "charging": true
    },
    "network": {
      "type": "Wi-Fi",
      "name": "Home Wi-Fi",
      "signal_percent": 91,
      "online": true
    },
    "location": {
      "latitude": 31.5204,
      "longitude": 74.3587,
      "city": "Lahore",
      "area": "Gulberg"
    },
    "system": {
      "model": "Pixel 8",
      "android_version": "15",
      "app_version": "1.2.0",
      "storage_total_mb": 256000,
      "storage_free_mb": 120000,
      "ram_total_mb": 8192,
      "ram_available_mb": 4200
    }
  }
}
```

`telemetry` is optional, so an empty `{}` body can keep device online when the
app has no new metadata to report. Only the fields shown above are stored in
`devices.metadata.telemetry`; unrecognized telemetry fields are discarded.
Battery and signal percentages must be between 0 and 100. Coordinates are
validated against latitude/longitude ranges. The existing per-device token is
SHA-256 hashed and compared server-side; the raw token is never stored in the
heartbeat payload.

Success response:

```json
{
  "ok": true,
  "device_id": "device UUID",
  "last_seen_at": "2026-12-29T08:30:00.000Z"
}
```
