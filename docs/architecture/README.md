# System boundaries

```mermaid
flowchart LR
  A[Isolated simulated ESP32-S3] -->|C++ profile and normalized JSON| B[Local WebSocket]
  B --> V[Version and unit validation]
  R[JSON recording] --> V
  S[In-browser simulator] --> D[Zustand state]
  V --> D
  D --> C[Gauges and charts]
  D --> T[Three.js vehicle]
  D --> I[Inspector]
  D --> H[(Local IndexedDB)]
  I --> H
```

## Contracts, time and trust

The [catalog](../../packages/telemetry-contracts/src/catalog.json) generates named firmware metadata and a JSON Schema. The browser applies a strict Zod boundary to incoming frames. Simulator scenarios and emitted C++ samples are tested against the shared format. The generic UI never interprets vehicle wiring. Any future transport must have a separately verified decoder, evidence references and a profile before introducing real values.

Source describes the producer. Transport describes how a snapshot arrived. Quality applies independently to each signal. An estimate in a simulated frame is still based on synthetic input. Replay keeps the original source and time. UTC is part of the payload, but the bench firmware has an artificial clock. Socket staleness uses browser arrival time. After three seconds without a valid new sequence the adapter expires the snapshot, reconnects with backoff from 0.5 to 10 seconds and accepts a new sequence after reconnection. The gateway pipeline has a separate two-second sample expiry. Unknown versions and unavailable/stale samples never feed the gauge needles.

The dashboard is informational and not a safety interlock. Reliable positive real speed on a live gateway locks navigation until a real stationary sample. Loss after a lock leaves it engaged. Simulation and replay may be operated on a parked development device. The product cannot determine motion before a valid live speed is received. No dashboard mechanism can authorize physical work.

## Local data and privacy

| Store | Bound | Purpose |
|---|---:|---|
| history | 1,800 rows | Numeric values at approximately 1 Hz with arrival time and transport/source |
| entries | 500 combined | Events, completed trips, refueling and maintenance |
| prefs | 10 keys | Display, vehicle and sensor watchlist settings and up to 100 inspector annotations |
| captures | 3 records | At most 1,800 frames or 16 MiB each |

Oldest keys are evicted first within each store. The synthetic startup trace provides a minute of generated examples on an empty history. Active history resets on transport change. Reopening starts in simulation and restores simulator history only. Live and replay numeric history stays local and subject to retention. Use the inspector to preserve or replay an exact recording. Trips finish on source changes. Idle fuel use is not integrated into trip estimates when instantaneous efficiency is unavailable. An active, unfinished trip can be lost on reload.

The browser may reclaim storage. Export important records, avoid personal information in free text and scrub exported captures. Use the browser's clear-site-data action to erase all local records and offline caches. No sync, background uploads, analytics service, third-party fonts, maps or mandatory cloud API. The Pages host receives ordinary static asset requests. Explicit WebSocket and gateway metadata actions contact the configured address. The ESP development server is unauthenticated at application level. Use only an isolated bench network.

## Extension points

Implement a new profile in `packages/vehicle-profiles`, version the catalog with matching decoder tests and add evidence under `vehicles/`. Implement a receive-only `Adapter` returning a disposal function. Normalize first, then publish full snapshots. Add a synthetic fixture and verify loss, restart, zero, missing and quality changes. Do not enable an experimental vehicle interface as part of a new profile.

See [decisions](../adr/) and [gateway docs](../embedded-systems/).
