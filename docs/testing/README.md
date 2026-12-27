# Reproducible checks

Use Node 24 or newer and the pinned pnpm version at the repository root.

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm e2e
```

On Linux CI install Chromium with `pnpm exec playwright install --with-deps chromium`. Playwright starts a production preview on loopback port 4173. Set `ECO_SHOTS=1` for the E2E run to refresh [screenshots](../../assets/screenshots/). Use a clean profile with service workers allowed. Tests check the 1280×800, 1920×1200, 1024×600 and 390×844 layouts, interactions, alert states, trip export, inspector replay, offline reload, WebGL fallback and a mocked read-only socket with motion restrictions. A console error, uncaught page exception or HTTP error fails the browser suite.

Unit tests include the contract and invalid input, synthetic scenarios, timing and reconnect, recording limits, IndexedDB eviction, gauge markup, door/hood pivots, wheel state and lighting. The performance test bounds mesh count and checks for scene growth during 1,000 updates. This is a regression guard. It does not measure FPS on a tablet.

Run [native firmware checks](../embedded-systems/) and pipe the simulator into the independent validator.

```sh
firmware/build/tests/gateway_sim 5 | node tools/signal-decoder/validate.mjs
```

CI builds the native host simulation and web app. The Xtensa build is a separate PlatformIO check. No automated test establishes electrical suitability. For a future bench report, record date, firmware commit, supply/current limits, protection, instrument model and uncertainty, disconnected vehicle interfaces, expected result, observation and reviewer. Stop on abnormal current, heating, resets or unexplained output. Follow the [phase checklist](../safety/).
