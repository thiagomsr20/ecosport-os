# Local tools

`pnpm catalog` regenerates C++ metadata and JSON Schema from the signal catalog. `node tools/icons.mjs` draws the original offline application icons. The dashboard's Telemetry Inspector provides recording, import, replay, filtering, byte comparisons and annotations.

These Node 24 utilities use local files or an explicitly selected trusted simulation endpoint. They never transmit a vehicle message. Create a private `captures/` directory first. Do not commit recordings.

```sh
node tools/telemetry-recorder/record.mjs ws://192.168.4.1/ws 25 > captures/bench.json
node tools/can-analyzer/summarize.mjs captures/bench.json
firmware/build/tests/gateway_sim 5 | node tools/signal-decoder/validate.mjs
```

The recorder produces a JSON array for the Inspector. The analyzer reports changes by byte position for each protocol and identifier, without assigning meaning. It emits nothing when the capture has no raw frames, as with the current ESP simulation. The validator reads normalized newline-delimited JSON. It has no vehicle decoder.
