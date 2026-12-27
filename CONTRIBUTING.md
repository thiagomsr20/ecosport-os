# Contributing

Contributions are welcome for software, documentation and evidence-based hardware research.

## Local setup

Use Node.js 24 or newer and the pnpm version specified in `package.json`. Run `pnpm install` and `pnpm dev` to start the dashboard. The simulator works without a vehicle.

## Before opening a pull request

1. Keep changes focused and describe their purpose.
2. Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`.
3. For interface changes, run `pnpm e2e` after installing the required Playwright browsers.
4. Update relevant documentation and tests. If the catalog changes, run `pnpm catalog`.
5. State what was tested and what remains unverified.

## Research and hardware

Provide source links, consultation dates, applicable model and ECU, confidence and evidence status. Redact VINs, serial numbers and personal information. Link to legally available service information instead of copying protected diagrams. Never label a hypothesis as bench or vehicle verified without a recorded physical test.

Follow the [safety gates](docs/safety/README.md). No original harness modifications, ECU opening, safety-circuit probing, actuator commands or exploratory transmission are accepted. Hardware changes need qualified review before vehicle use.

Software is MIT licensed. Original hardware design files use [CERN-OHL-P-2.0](hardware/LICENSE).

