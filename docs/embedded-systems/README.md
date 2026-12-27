# EcoSport Telemetry Gateway firmware

The gateway is a bench-oriented, read-only telemetry publisher. The default build simulates a Ford EcoSport 2007 profile and has no vehicle connection. The profile identifies the demonstration, and makes no claim about installed ECU hardware or supported vehicle signals.

## Architecture

```text
IVehicleDataSource (Simulator)
  → normalize units and mark stale samples
  → Pipeline (bounded timestamp history and health counters)
  → ITelemetryPublisher
  → ESP-IDF HTTP/WebSocket server or native console
```

`firmware/include/gateway.hpp` defines the source, profile, publisher, health monitor and receive-only transport interfaces. The simulator supplies five catalog signals. Oil pressure is explicitly unavailable and is serialized as null. The pipeline preserves quality, converts only supported unit pairs, and marks samples older than two seconds stale. The 64-frame ring buffer overwrites the oldest frame when full. It is owned by the acquisition task and is not thread-safe.

The ESP build publishes at approximately 5 Hz. The HTTP server owns socket access, and the acquisition task queues at most one broadcast at a time. Queue and socket failures are counted. New WebSocket connections receive subsequent frames automatically. A stopped access point or failed HTTP server start is retried periodically. The task watchdog is subscribed when available and fed by the acquisition loop. ESP-IDF also provides its configured system watchdogs.

## Build and run

From the repository root, install PlatformIO Core in a user environment, then run

```sh
pio run -d firmware -e esp32-s3-sim
pio run -d firmware -e native
```

The reference build targets an **8 MiB flash** ESP32-S3-DevKitC-1 configuration and a custom **2 MiB factory app partition** in `firmware/partitions.csv`. Verify the actual board and flash variant before any bench flashing. There is no OTA slot. This is a project configuration choice, not evidence about vehicle electronics.

The native environment requires a supported C++17 compiler. Alternatively, run the standalone native tests with CMake and a C++17 compiler

```sh
cmake -S firmware/tests -B firmware/build/tests
cmake --build firmware/build/tests --config Release
ctest --test-dir firmware/build/tests -C Release --output-on-failure
```

On Windows, PlatformIO's ESP-IDF integration may reject project paths containing spaces. Copy the firmware project to a short path without spaces and build there. Keep the generated build files outside version control.

The same CMake build produces `gateway_sim`. Run it with an optional frame count to emit newline-delimited JSON. On multi-configuration Windows builds the executable is under `Release`.

An ESP32-S3 development board is needed to flash and exercise the ESP build. Flash only the bench board with no vehicle connections

```sh
pio run -d firmware -e esp32-s3-sim -t upload
pio device monitor -d firmware -b 115200
```

The simulated access point is named `EcoSport-Gateway-Sim`. By default it generates a new WPA2 password on every boot and prints it to the local serial console. Read the password from the attached console when joining the network. Keep serial logs private. An optional password can be configured through PlatformIO menuconfig and is then compiled into the firmware. Never commit a configured password. This development server has no application authentication or TLS. Use an isolated trusted bench network and never expose it to the internet.

## Local API

| Route | Response |
| --- | --- |
| `GET /info` | Device, firmware version, schema version, simulation mode and clock type |
| `GET /capabilities` | Read-only capabilities, supported signal IDs and update rate |
| `GET /health` | Uptime, free heap, frame and error counters, reconnect attempts and client count |
| `WS /ws` | Outbound JSON telemetry frames |

The default AP address is normally `192.168.4.1`. Connect the dashboard to `ws://192.168.4.1/ws` after joining the AP. The server rejects incoming application frames and exposes no vehicle commands. HTTP responses permit cross-origin reads for local dashboard development. A browser may block insecure WebSockets from an HTTPS page, so use a locally served HTTP dashboard on this isolated network.

Frames use schema version `1.0`, source `simulator`, an incrementing sequence and UTC-formatted timestamps. The simulation clock starts at `2026-01-01T00:00:00Z` on boot and advances with monotonic elapsed time. It does not represent actual wall time. Sequence and clock reset on reboot. No physical readings are generated.

## Vehicle interfaces

The optional `TwaiListener` uses ESP-IDF's `TWAI_MODE_LISTEN_ONLY` and offers only receive operations. The simulated application never starts it. Its caller must supply independently verified pins and timing. A transceiver and electrical protection are required for any future physical integration. The K-Line interface is an abstraction only. No ECU decoder, diagnostic requests, transmit API, actuator controls or programming functions are implemented.

Listen-only mode is a controller setting and does not by itself establish safe electrical installation. No pin assignments, bus speed, message identifiers or termination requirements have been established for this vehicle. Keep the physical interfaces disconnected until an independently reviewed design and validation plan exist.

## References

- [ESP-IDF 5.1 TWAI modes](https://docs.espressif.com/projects/esp-idf/en/v5.1/esp32s3/api-reference/peripherals/twai.html)
- [ESP-IDF 5.3 WebSocket server example](https://github.com/espressif/esp-idf/tree/v5.3.2/examples/protocols/http_server/ws_echo_server)
- [ESP-IDF HTTP server](https://docs.espressif.com/projects/esp-idf/en/v5.3/esp32s3/api-reference/protocols/esp_http_server.html)
- [ESP-IDF watchdogs](https://docs.espressif.com/projects/esp-idf/en/v5.1/esp32s3/api-reference/system/wdts.html)
- [PlatformIO ESP-IDF project structure](https://docs.platformio.org/en/latest/frameworks/espidf.html)

