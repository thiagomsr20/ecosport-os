# Modular bench prototype

Phase 1 uses a documented ESP32-S3 development board and protected USB power with no vehicle connection. Verify the board's supply requirements and inspect the cable before powering. Run simulation and local Wi-Fi telemetry first.

Phase 2 may add an ADS1115 evaluation board on a documented 3.3 V I2C bus with a bounded low-voltage source. Confirm pull-up voltage and input limits from both board manuals. Disconnect power before changing wiring. Compare readings with a suitable meter.

Phase 3 is a separately reviewed isolated bench bus setup with two known devices. No vehicle connection is authorized. Validate receive-only behavior, including reset and fault states. CAN termination applies only to the known bench topology. Record actual results and equipment used.

Pass criteria include stable power, no overheating, bounded readings, recovery from disconnect and evidence that no unintended transmit occurs. No phase has been physically executed.

