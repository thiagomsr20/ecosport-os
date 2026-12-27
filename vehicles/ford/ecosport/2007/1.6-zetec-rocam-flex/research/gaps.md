# Missing information and confirmation

| Question | Status | Evidence needed | Safe confirmation |
|---|---|---|---|
| Build configuration and transmission | hypothesis | Owner records without identifiers | Confirm model year and transmission visually or from records. |
| ECU family and part number | unknown | External label and matched service reference | Professional external inspection with ignition off. Never open ECU. |
| Pinout, supply and grounds | unknown | Licensed Ford diagram for exact variant | Professional compares documents and connector identification. No trial connections. |
| Fuse, relay and ground locations | unknown | Matched electrical distribution diagrams | Professional checks labels against documentation. |
| Diagnostic connector and physical layer | unknown | Matched wiring and connector drawing | Professional checks documented topology and connector orientation. |
| CAN presence, bitrate, termination | unknown | Matched diagram and reviewed passive test plan | Only after review of protected equipment and confirmed connection points. Never add termination speculatively. |
| K-Line and diagnostic services | unknown | Variant-specific diagnostic documentation | Evaluate on bench first. Vehicle requests require separate reviewed read-only plan. |
| Supported PIDs and update rates | unknown | Recorded responses with timestamps | Assess only when protocol and safe access are established. |
| Fan control, lights, switches and sender | unknown | Matched circuit diagrams | Review alternatives for each signal, excluding safety circuits. |
| ECU-to-cluster communication | unknown | Matched network diagram or reviewed passive capture | Document source, timing and confidence. |
| Ground, supply transients, sleep current | unknown | Electrical review and instrumented test plan | Qualified professional specifies and validates limits. |

Retain redacted observations locally. For every observation record date, source, model/year, ECU variant, test conditions, confidence and status. A label or catalog entry alone cannot verify a bus or pinout.

