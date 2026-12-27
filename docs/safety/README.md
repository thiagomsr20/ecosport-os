# Automotive safety

This experimental gateway is complementary to the original instruments. No vehicle installation or physical validation has occurred. Vehicle work requires a qualified automotive electrical professional and a reviewed plan.

## Hazards and controls

| Hazard | Control |
|---|---|
| Short circuit and fire | Protect wiring with a correctly rated fuse near the source. Size protection to conductors and fault current. |
| Reverse polarity | Design and test a reverse-input protection stage. |
| Load dump and transients | Analyze energy, clamp voltage and downstream ratings. Qualify the complete system against an appropriate test plan. |
| Electromagnetic interference | Review filtering, wiring, grounding, enclosure and emissions/immunity tests. |
| Battery discharge | Measure total parked current and design hardware shutdown with a reviewed budget. |
| Communication failure | Fail to unavailable or stale data. Preserve original vehicle functions. |
| Network interference | Independent transmit inhibition plus controller listen-only where applicable. Review startup and fault states. |
| Driver distraction | Keep the display secure and clear of sightlines and airbags. Restrict interactions while moving. |
| Module impact | Avoid loading original signals. Never modify injection, immobilizer, ABS or airbag circuits. |

## Mandatory prohibitions

- Never cut the original harness or open the ECU.
- Never alter injection, immobilizer, airbag or ABS circuits.
- Never add CAN termination without verified topology and review.
- Never connect unprotected electronics or MCU pins to vehicle circuits.
- Never permanently install experimental equipment before validation.
- Never replace mandatory instruments with the dashboard.
- Never perform reverse engineering while driving.
- Prefer removable, professionally reviewed harnesses and protected, fused power.

## Phase approval checklists

### A. Desk research
- [ ] Identify exact vehicle and ECU from redacted external evidence.
- [ ] Obtain authorized matching wiring documentation.
- [ ] Record unknowns and review hazards.
- [ ] Keep all vehicle interfaces disabled.

Approval requires a documented scope and no unresolved assumptions treated as wiring facts.

### B. Low-voltage bench
- [ ] Use protected supply and documented compatible logic levels.
- [ ] Inspect wiring with power disconnected.
- [ ] Verify supply, current and temperature against documented limits.
- [ ] Test reset, loss of power and invalid data handling.
- [ ] Record actual results and equipment.

Approval requires stable operation within documented limits and review of any failures.

### C. Isolated bench interfaces
- [ ] Use only known bench devices and a reviewed topology.
- [ ] Review transceiver levels and safe startup states.
- [ ] Verify independent transmit inhibition under normal and fault conditions.
- [ ] Document results before proposing any vehicle connection.

Approval requires observed absence of unintended transmission and documented review.

### D. Vehicle discovery
- [ ] Obtain exact variant documentation and professional review.
- [ ] Confirm connector orientation and access without modifying the harness.
- [ ] Review power protection, grounding and passive interface behavior.
- [ ] Keep diagnostic requests disabled unless separately reviewed as read-only.
- [ ] Stop for mismatched documentation, faults or unexpected behavior.

Approval requires written professional acceptance of a specific stationary test plan. No exploratory probing of unknown terminals.

### E. Custom PCB and installation
- [ ] Review schematic, protection, thermal, EMC and fault analyses.
- [ ] Verify prototype test results and electrical ratings.
- [ ] Review enclosure, fuse, strain relief and removable harness.
- [ ] Verify no obstruction of controls, airbags or sightlines.
- [ ] Measure parked draw and verify shutdown against an agreed budget.
- [ ] Obtain qualified professional sign-off and record rollback plan.

Approval requires completed test records and professional review. This repository has not passed these gates.

