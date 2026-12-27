# Development guide

## Scope

EcoSport OS is a local-first, complementary digital cockpit. Preserve the original vehicle instruments and keep experimental vehicle interfaces disabled until reviewed and validated.

## Working conventions

- Write code and documentation in English. Keep the Portuguese README aligned with user-facing changes.
- Use pnpm workspaces and the existing TypeScript contracts. Regenerate catalog-derived files with `pnpm catalog` after editing the catalog.
- Keep acquisition, decoding, normalization and display separate. Represent missing data as null with unavailable quality. Preserve simulated, estimated, real and stale provenance.
- Do not infer ECU pinouts, protocols, signal scaling or vehicle specifications. Record source, date, applicability and validation status.
- Keep tests deterministic. Use synthetic captures and fake timers where appropriate.
- Do not include VINs, credentials, private captures, proprietary diagrams or third-party manuals in commits.

## Checks

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Run `pnpm e2e` after installing the Playwright browsers when changing the dashboard. Record unavailable tools and failed checks accurately.

## Physical safety

Never cut the original harness, open an ECU, modify injection or immobilizer systems, or connect to airbag or ABS circuits. Never connect GPIO directly to vehicle wiring. Do not add CAN termination without topology review or transmit exploratory commands. Use protected, fused power and removable harnesses only after qualified professional review. Never perform reverse engineering while driving. Bench validation and vehicle validation require actual recorded evidence.

