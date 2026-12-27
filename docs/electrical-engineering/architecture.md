# Preliminary electrical architecture

The gateway is an observer. The current design is conceptual and has no approved vehicle interface. The first prototype uses a development board and a protected low-voltage bench supply only.

```text
Bench USB supply -> ESP32-S3 development board -> local Wi-Fi -> dashboard
                           |       |
                     I2C ADC    local flash
                           |
                  bounded low-voltage test signal

Future, only after review
Vehicle power -> fuse -> reverse/transient protection -> DC/DC -> regulated rails
Documented bus -> protected transceiver -> controller in listen-only mode
Documented K-Line -> protected interface -> UART (separate reviewed design)
Independent sensor -> protected conditioning -> ADC / digital input
```

## Interface boundaries

ESP32-S3 provides a TWAI controller for classic CAN and requires an external physical transceiver. Its controller is not a K-Line transceiver. Wi-Fi and Bluetooth LE are available on the module. Use local Wi-Fi for the existing telemetry contract. Review radio coexistence and permissions before enabling Bluetooth.

A CAN receiver is conditional on verified topology. Configure TWAI listen-only and independently prevent dominant transmission through hardware, with power-up and fault behavior reviewed. Standby on a transceiver is not automatically full-speed receive-only. Do not add termination to the vehicle without topology validation. The initial bench build has no vehicle connection.

K-Line is a single-wire physical layer requiring a suitable interface and level adaptation. Diagnostic requests generally require transmission. No requests are authorized by this architecture. No direct connection from any vehicle circuit to MCU GPIO or ADC is permitted.

Analog channels need input range analysis, impedance, filtering, transient protection and fault limiting. Digital and frequency inputs need rated conditioning, defined thresholds and protection. An ADC resolution is not an accuracy guarantee. Existing vehicle sensors may be sensitive to added loading. Prefer independently installed sensors after review.

## Power and lifecycle

A future power stage needs a correctly rated fuse near the source, reverse polarity protection, a load-dump/transient strategy, EMC filtering and a regulated converter. Select a TVS only after calculating the pulse energy and clamp voltage against downstream limits. Consider crank brownout and thermal derating. No generic TVS or fuse value is approved.

A protected ignition sense may request shutdown, while a hardware-controlled power path limits parked draw. Measure complete system current including development-board regulators and leakage. Define a sleep budget with the owner and professional. Do not assume MCU sleep current equals battery draw. Use a watchdog, bounded buffers and brownout recovery. Local flash is suitable for configuration and limited logs, with wear management and retention limits. External storage is optional.

## Review gates

Check component absolute maximum ratings, supply tolerances, ground return, fault current, connector keying, PCB creepage and thermal limits. Review failure modes for shorted/open parts, stuck transmit, reset and loss of power. Qualification requires a professional test plan for conducted transients, ESD and EMC. No claim of ISO compliance is made. ISO 7637-2 describes conducted supply-line transient testing, with scope at https://www.iso.org/standard/50925.html .

