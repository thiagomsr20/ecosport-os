# Physical integration safety checklist

This project has not been tested on a vehicle. Each physical phase requires a documented review and approval before proceeding.

## Software simulation

- [ ] Native tests pass and telemetry labels simulated and unavailable values correctly.
- [ ] Vehicle transmission is absent and all physical interfaces remain inactive.
- [ ] The dashboard is complementary to the original instruments.

## Isolated low-voltage bench

- [ ] Use a protected, current-limited supply and a disconnected development board.
- [ ] Verify the board documentation, supply polarity and voltage limits before powering it.
- [ ] Confirm firmware health reporting and disconnect/reconnect behavior.
- [ ] Record results and unresolved faults before approving the next phase.

## Electrical design review

- [ ] A qualified professional reviews the proposed schematic, fuse sizing, grounding and protected power path.
- [ ] Review reverse polarity, short circuits, load dump, automotive transients, electromagnetic compatibility and parasitic battery drain.
- [ ] Verify transceiver behavior, isolation as appropriate, and the absence of unintended bus transmission.
- [ ] Confirm connector and network evidence on the actual vehicle. Do not assume pinouts or bus termination.
- [ ] Document a reversible adapter harness and a safe removal procedure.

## Vehicle integration

- [ ] Obtain qualified professional approval before connection or permanent installation.
- [ ] Do not cut the original harness, open the ECU, modify the immobilizer, or interfere with injection, ABS or airbag circuits.
- [ ] Do not add CAN termination without verifying the topology.
- [ ] Do not connect unprotected circuits or GPIO directly to automotive voltage.
- [ ] Test only while safely parked. Avoid experimental interactions and reverse engineering during driving.
- [ ] Preserve the original instruments and remove experimental equipment if faults or unexpected behavior appear.

## Risks to record

Electrical transients and reverse polarity can damage equipment. Short circuits can overheat wiring. Grounding and electromagnetic interference can disturb communications. A poorly designed listener can load the network or interfere with modules. Standby current can discharge the battery. Communication loss can leave stale displays, and complex interactions can distract the driver. Record mitigations, measurements and reviewer approval for each risk.
