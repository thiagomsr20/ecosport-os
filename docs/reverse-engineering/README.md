# Protocol investigation

Begin with synthetic data and isolated bench captures. A vehicle capture is permitted only after the [safety gates](../safety/README.md) and a stationary, professionally reviewed plan. Never investigate while driving.

## Evidence workflow

1. Record the source, time, setup, interface mode and known limitations. Redact VIN, serials and location.
2. Preserve raw timestamps and bytes. Separate observations from interpretations.
3. Compare repeated captures with one independently known state change.
4. Propose a candidate field, byte order and scaling only when evidence supports them.
5. Test on an independent capture. Record conflicting evidence and uncertainty.
6. Mark the result documented, bench_verified or vehicle_verified only when the corresponding evidence exists.

CAN may be silent without the right physical layer and bitrate. K-Line diagnostics may need requests. A passive capture cannot prove all services are absent. The project does not authorize ECU programming, actuator commands or security access. Do not use unknown pins, alter safety circuits or send exploratory messages.

## Capture record

Record date, source, redacted vehicle configuration, ECU family if confirmed, equipment, capture mode, test conditions, observed bytes, hypothesis, confidence, contradictory evidence and review status. Store identifying material outside the repository.

