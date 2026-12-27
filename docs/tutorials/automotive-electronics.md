# Automotive Electronics for Software Engineers

Start with the [bench lessons](bench-lessons.md). All examples are low-voltage and isolated from the vehicle. Automotive circuits can deliver destructive current even at nominal 12 V.

## Electrical foundations

| Concept | Meaning and project use |
|---|---|
| Voltage | Potential difference between two points. Measure the gateway supply relative to its designated return. |
| Current | Flow of charge through a path. The parked gateway draws current from the battery over time. |
| Resistance | Opposition to current. A resistor can limit current in a bench LED circuit. |
| Ohm's law | For an ohmic resistor, V = I × R. Use it to calculate an LED resistor, allowing for LED voltage drop. |
| Power | P = V × I for DC. Estimate dissipation and heating in regulators and protection parts. |
| Digital signal | A receiver interprets voltage ranges as logic states. GPIO levels must be compatible with the receiver. |
| Analog signal | A continuously varying quantity. A conditioned sensor voltage can be sampled by an ADC. |
| PWM | A repeated waveform with variable duty cycle. A frequency input may measure duty and frequency after conditioning. |
| Frequency | Cycles per second in hertz. A pulse counter can measure a conditioned signal over a time window. |
| ADC | Converts voltage into a numerical code. The gateway must record scaling, calibration and sample quality. |

## Digital interfaces

| Concept | Meaning and project use |
|---|---|
| Microcontroller | Runs acquisition and transport firmware on the gateway. |
| GPIO | General-purpose digital input/output. Use only compatible conditioned logic levels. |
| UART | Asynchronous serial framing. A reviewed K-Line interface may connect to a UART through level adaptation. |
| SPI | Clocked serial bus with device selection. Useful for local peripherals or storage. |
| I2C | Addressed two-wire bus with pull-ups. The candidate ADS1115 uses it on the low-voltage side. |
| CAN | Arbitration-based differential network. A controller handles frames and an external transceiver handles the physical layer. Presence on this vehicle is unconfirmed. |
| K-Line | Single-wire automotive diagnostic physical interface. A dedicated interface is required, and diagnostic services may need requests. |
| Transceiver | Converts logic signals to and from the physical medium. It does not decode application meaning. |

## Power and construction

| Concept | Meaning and project use |
|---|---|
| Regulator | Produces a controlled supply rail. The MCU requires a suitable low-voltage supply. |
| Protection | Limits damage from abnormal conditions. Automotive transient and reverse-polarity protection require engineering analysis. |
| Fuse | Interrupts excessive current to protect wiring. Selection depends on wire and fault conditions. |
| Ground | Reference and return path. Ground offsets can corrupt measurements and create fault currents. |
| Harness | Bundled wiring with protection and strain relief. A reviewed removable adapter preserves original wiring. |
| Connector | Mating electrical interface. Keying and orientation matter, as do current and environmental ratings. |
| Datasheet | Manufacturer specifications including operating limits and test conditions. Check absolute maximum separately from recommended conditions. |
| Schematic | Logical representation of connected components. Review it before a physical build. |
| PCB | Board carrying copper tracks and components. Layout affects heat, EMC and safety. |

## Measurement and investigation

| Concept | Meaning and project use |
|---|---|
| Soldering | Joining conductors with heat and solder. Practice on a low-voltage training board with ventilation and eye protection. |
| Multimeter | Measures voltage, resistance and current. Measure resistance only on an unpowered circuit. Never put a meter in current mode across a supply. |
| Oscilloscope | Displays voltage over time. Ground clips may be earth referenced. Use only a reviewed isolated bench setup and suitable probes. |
| Logic analyzer | Captures compatible digital levels. Use for low-voltage I2C or UART demonstrations only. |
| Protocol reverse engineering | Comparing captured frames with independently observed events to test hypotheses. Start with synthetic or authorized bench captures and record uncertainty. |

See the [architecture](../electrical-engineering/architecture.md) and [safety gates](../safety/README.md) before building anything.

