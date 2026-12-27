# EcoSport OS

[![Verify and publish](https://github.com/thiagomsr20/ecosport-os/actions/workflows/verify.yml/badge.svg)](https://github.com/thiagomsr20/ecosport-os/actions/workflows/verify.yml)
[Português](README.pt-BR.md) · [Open the cockpit](https://thiagomsr20.github.io/ecosport-os/) · [Hardware](hardware/) · [Vehicle evidence](vehicles/ford/ecosport/2007/1.6-zetec-rocam-flex/research/) · [Roadmap](ROADMAP.md)

A local-first, open-source companion display for the Brazilian 2007 Ford EcoSport 1.6 8V Zetec Rocam Flex. Run the simulator on a tablet or desktop, record and replay sessions, or connect a simulated ESP32-S3 gateway. No scanner, vehicle, account or cloud backend is required.

**Development preview · simulation first.** The reference car has not been inspected. No ECU, pinout, protocol, signal mapping or electrical installation is physically verified. Keep the original instruments. Do not attach the prototype to vehicle circuits. Read the [safety gates](docs/safety/) first.

![Live synthetic cockpit at 1280 by 800](assets/screenshots/cockpit-1280.png)

## Start locally

Install Node.js 24 or newer and pnpm 11.19.0. The initial dependency download requires a network.

```sh
git clone https://github.com/thiagomsr20/ecosport-os.git
cd ecosport-os
npm install --global pnpm@11.19.0
pnpm install --frozen-lockfile
pnpm dev
```

Open the loopback URL printed by Vite, normally [localhost:5173](http://localhost:5173/). To exercise the offline production app, run `pnpm build`, then `pnpm preview`. Visit the printed localhost URL, wait for service worker installation, then reload offline. The public HTTPS demo can be installed from a compatible browser. Allow site storage. The development server does not install the production worker.

## Try a two-minute session

1. Open **Simulator**. Change speed, gear and RPM. Select **Open doors**, then **Inspect 3D** and switch between rear, side and engine views. The automatic scenarios can be overridden individually.
2. Compare **Warm-up**, **Fan cycle** and **Overheating** on Cooling. The optional alarm is a user preference. The display colors and demo limits are illustrative.
3. Select **Connection lost**, **Stale samples** or **Missing sensors**. A dash replaces an unusable value. Return to **Urban cruise** to recover.
4. Open **Trips**, start and finish a trip, then repeat. Compare both in **More → Analytics**. Export local history or record a manual refuel and maintenance reminder.
5. In **More → Telemetry Inspector**, start recording, inspect synthetic bytes and save. Replay or export the capture. The inspector accepts its own versioned JSON export. It has no transmit action.

## Features and boundaries

| Area | Available now |
|---|---|
| Cockpit and Driving | Digital speed and RPM, gear, odometer, fuel, coolant, voltage, economy, range and lighting. A real moving speed from a live gateway locks complex interactions. |
| Digital Twin | Original procedural early-generation model, ten camera/inspection modes, articulated panels, wheel rotation and steering, lamps, thermal, fan and fault visualization. WebGL2 is required for animation. |
| Engine, Cooling, Electrical, Fuel | Time windows, min/max, thermal history, charging, switches, simulated efficiencies, refueling, costs and indicators. |
| Diagnostics and Hardware | Active, pending and historical DTC fields, freeze frame, provenance, connection statistics, sensor watchlist and optional device metadata. No code clearing or ECU commands. |
| Trips, Maintenance and Analytics | Local trip comparisons, service records, configurable reminders, paired-sample correlation, CSV and JSON exports. |
| Telemetry Inspector | Hex filter, byte changes, timestamps, notes, correlation, recording, import and replay. The synthetic raw payload has no relationship to a Ford bus. |
| Settings | Transport, endpoint, cockpit units, theme, brightness, transitions, coolant alert and sensor watchlist. The first release ships one vehicle profile. |

**More screenshots** · [1920 × 1200](assets/screenshots/cockpit-1920.png) · [Simulator](assets/screenshots/simulator.png) · [Cooling](assets/screenshots/cooling.png) · [Inspector](assets/screenshots/inspector.png)

| Digital twin with the panels open | Engine with signal quality |
|---|---|
| ![Isometric twin](assets/screenshots/twin.png) | ![Engine](assets/screenshots/engine.png) |

## Data flow

```text
Simulated ESP32-S3 → local WebSocket ┐
Validated recording → replay adapter ├→ telemetry store → instruments / 3D / inspector
Browser simulator ───────────────────┘        └→ bounded IndexedDB
```

The [95-signal catalog](packages/telemetry-contracts/src/catalog.json) is a research inventory. The [1.0 schema](packages/telemetry-contracts/frame.schema.json) and Zod checks separate simulated, estimated, real, unavailable and stale samples. An estimated value can come from a simulated source. The gateway currently emits five entries, including unavailable oil pressure. Browser simulation is richer. No live ECU data is shipped.

The browser stores up to 1,800 numeric history rows, 500 combined activity entries and three capped recordings. Exports may contain sensitive data. Keep them private. See [architecture and retention](docs/architecture/), [decisions](docs/adr/), [local tools](tools/) and [the 3D study](assets/vehicle-models/).

## Firmware and hardware

Start with the [electronics course](docs/tutorials/automotive-electronics.md) and [low-voltage lessons](docs/tutorials/bench-lessons.md). Review the [gateway architecture](docs/electrical-engineering/architecture.md), [candidate BOM](hardware/bom/candidates.csv) and [KiCad starter](hardware/schematics/). The sheet is conceptual. No fabrication files are released.

With PlatformIO Core installed, use a short checkout path without spaces for the ESP-IDF build, particularly on Windows.

```sh
pio run -d firmware -e esp32-s3-sim
```

The reference board configuration is ESP32-S3-DevKitC-1 with 8 MiB flash. It serves a simulated stream over a local WPA2 access point. See [firmware build, endpoints and native tests](docs/embedded-systems/). Bench connections should use a trusted local dashboard. Browser mixed-content restrictions can prevent HTTPS Pages from using a cleartext ws endpoint.

[Alfatest's Ford index](https://alfatest.com.br/tabela_aplicacao/index.php?inicial=F) lists both 4AFR and 4CFR applications for overlapping years. The car's actual module, transmission, diagnostic link, speed of updates, electrical distribution and wiring remain open. See [what to confirm](vehicles/ford/ecosport/2007/1.6-zetec-rocam-flex/research/gaps.md). Never publish VINs, plates, serial numbers or proprietary manuals.

## Development

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm e2e
```

[Testing](docs/testing/) covers the browser, native build, performance checks and screenshots. [GitHub Actions](.github/workflows/verify.yml) validates changes and deploys successful main builds to Pages. Follow [open issues](https://github.com/thiagomsr20/ecosport-os/issues), [contributing](CONTRIBUTING.md), [security](SECURITY.md), [agent guidance](AGENTS.md) and [release notes](CHANGELOG.md).

Original software is [MIT](LICENSE). Original hardware is [CERN-OHL-P-2.0](hardware/LICENSE). See [third-party notices](docs/THIRD_PARTY.md). Independent project, unaffiliated with Ford.
