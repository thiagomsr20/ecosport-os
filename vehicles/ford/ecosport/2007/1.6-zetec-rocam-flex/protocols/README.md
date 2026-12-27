# Network and diagnostic research

| Technology | Scope and status |
|---|---|
| CAN / ISO 11898 | Hypothesis only. No bus presence, bitrate, identifier or topology confirmed. |
| ISO 15765-4 | Documented CAN diagnostic standard scope (research P1). Vehicle support unknown. |
| K-Line / ISO 9141-2 | Documented general protocol family (P2). Physical presence and initialization unknown. |
| ISO 14230 / KWP2000 | Documented general K-Line diagnostic family (P2). Vehicle support unknown. |
| OBD-II / Brazilian OBD | Diagnostic connector or tool listing does not establish full service compatibility. Supported services and PIDs unknown. |
| Ford proprietary / Marelli proprietary | Hypothesis. No service identifiers, framing or messages established. |
| SAE J1850 | General Ford-related possibility in OBD Solutions glossary P2. No evidence of use on this vehicle. |

The diagnostic connector location, populated contacts, communication between ECU and cluster, spontaneous broadcasts versus request/response, access to body states and update frequency remain unknown. A 16-position connector is not evidence of CAN or complete OBD-II support. Treat every decoder as unavailable until evidence supports it. Body switches and added sensors may require separate protected interfaces and professional review.

