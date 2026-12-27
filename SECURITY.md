# Security and safety

## Reporting a vulnerability

Use the repository's private vulnerability reporting feature if it is enabled. Otherwise contact the maintainers privately through their GitHub profile. Avoid posting exploit details, credentials, VINs or raw vehicle captures in public issues.

Include the affected version or commit, impact, reproduction steps using synthetic data, and any suggested mitigation. Do not test against a moving vehicle or systems you do not own.

## Security boundaries

The dashboard is intended for local use. Treat gateway URLs, imported recordings and network data as untrusted. Validate payloads against the versioned contract and limit capture size and retention. Do not expose a gateway directly to the public internet. Keep sensitive telemetry local and review exports before sharing.

The gateway design is observational. Vehicle transmission, ECU programming, immobilizer changes and actuator control are outside the project scope. Hardware safety issues require qualified professional review. Follow the [safety checklists](docs/safety/README.md) and stop work on unexpected vehicle faults.

