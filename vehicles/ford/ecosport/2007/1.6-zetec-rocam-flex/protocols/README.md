# Network and diagnostic research

## Why 2007 does not settle the protocol

The original [CONAMA 354/2004, article 2](https://conama.mma.gov.br/?id=447&option=com_sisconama&task=arquivo.download) phased in OBDBr-1 for Brazilian light passenger vehicles by annual shares starting at 40% in 2007, rising to 70% in 2008 and full coverage in 2009. This is historical context only, recorded as BR1. The percentages are not probabilities for a particular EcoSport or evidence of a specific connector, ECU, generic PID set or CAN network. Do not infer the legal status of an individual car.

The A1 tool menu lists RPM, coolant, pressure and other parameters. It does not reveal whether they are broadcast, queried or derived. A proprietary Ford or Marelli application protocol could use a standardized physical interface. No evidence establishes the physical layer, address, service or a safe polling rate. A silent observation would not by itself disprove a request-driven diagnostic link.

## Candidate matrix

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

