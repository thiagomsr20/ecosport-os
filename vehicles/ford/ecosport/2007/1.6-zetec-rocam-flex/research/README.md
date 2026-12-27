# Vehicle research

Scope is the Brazilian first-generation 2007 EcoSport 1.6 8V Zetec Rocam Flex. Manual transmission is a working hypothesis. No vehicle or bench was inspected. Model year, build date, calibration and equipment can differ. The references below establish leads only.

## Evidence register

All entries consulted 2026-12-27. Confidence describes the claim in this register, not the installed vehicle. All require physical confirmation for vehicle use.

| ID | Source and URL | Applicability and ECU | Status / confidence | Evidence and limitation |
|---|---|---|---|---|
| F1 | [Ford Brazil owner manual portal](https://www.ford.com.br/support/owner-manuals/) | Brazil, model/year selection required; ECU unspecified | documented / high for portal | Official entry point. No exact 2007 wiring diagram verified here. Owner manuals are not ECU pinout authority. |
| F2 | [Ford EcoSport 2010 owner manual](https://www.ford.com.br/content/dam/Ford/website-assets/latam/br/servico-ao-cliente/manuais/2010/manuais-do-proprietario/EcoSport_2010.pdf) | 2010 Brazil 1.6 Flex, 4AFR named | documented / high for 2010 text | Technical data section names 4AFR for ignition. Different year, cannot identify 2007 ECU. |
| A1 | [Alfatest application table](https://alfatest.com.br/tabela_aplicacao/index.php?ass=1210&sis=215&veic=ECOSPORT+1.6+8V) | EcoSport 1.6 8V, 4AFR Flex, 05–08 | documented / medium | Diagnostic vendor lists application and parameter names including engine load and cooling fan 2. This is tool coverage, not proof of standard PID support or actual fitted hardware. |
| A2 | [Alfatest Ford application index](https://alfatest.com.br/tabela_aplicacao/index.php?inicial=F) | EcoSport 1.6 8V, 4CFR Flex, 05–08 | documented / medium | Index lists both 4AFR and 4CFR for overlapping years. It does not identify the fitted ECU or exact transition. |
| T1 | [Tury application table](https://tury.net.br/aplicacoes/t30.pdf) | EcoSport 1.6 8V Flex Zetec Rocam, 05 onward, 4AFR / CFR family | documented / medium | Vendor groups the systems. Table is for accessory compatibility, not wiring or protocol verification. |
| K1 | [Kaptor application table](https://www.efautomotiva.com.br/uploads/files/15-01-30tabela-por-packs-nov_2014_final.pdf) | Multiple Ford models, 4CFR and 4AFR entries | documented / low for target | Diagnostic vendor lists other Ford models with these systems. Connector labels in tool tables do not establish bus type. |
| S1 | [Simples/Simplus application listing](https://antigo.simplusbr.com/linha-leve/manual-de-injecao-eletronica) | EcoSport 1.6 2009–2012, 4CFR | documented / medium | Later-year application listing; not proof for 2007. |
| S2 | [Independent technical article](https://amigosdagraxa.com.br/esquema-injecao-ecosport-16-flex/) | EcoSport 1.6 Flex, 4CFR | hypothesis / low | Secondary article notes year/version variation. Its diagram is not accepted as a verified pinout. |
| BR1 | [CONAMA Resolution 354/2004, article 2](https://conama.mma.gov.br/?id=447&option=com_sisconama&task=arquivo.download) | Historical Brazil rollout, no particular ECU | documented / high for phase-in only | The 2007 OBDBr-1 requirement covered a minimum share of annual production and imports. A 2007 model year cannot establish individual compliance or protocol. |
| F3 | [Ford EcoSport handbook, fuse section](https://www.ford.com.br/content/dam/Ford/website-assets/latam/br/servico-ao-cliente/manuais/2010/manuais-do-proprietario/EcoSport_2010.pdf#page=70) | 2010 Brazil manual 1.6/2.0 Flex, ECU not specified for this section | documented / high for that edition only | Separate manual-transmission relay table and battery-area high-current protection. Do not transfer ratings, physical positions or assignments to 2007. |
| P1 | [ISO 15765-4 overview](https://www.iso.org/standard/78384.html) | General standard, no target ECU | documented / high for scope | Describes CAN diagnostic communication requirements. It does not establish presence on this vehicle. |
| P2 | [OBD Solutions glossary](https://support.obdsol.com/support/solutions/articles/43000723764-glossary-of-acronyms-and-terms) | General, no target ECU | documented / medium | Distinguishes connector and protocol families, including ISO 9141 and ISO 14230. |

No proprietary manual, diagram or pinout is redistributed. Vendor documents remain subject to their owners' terms. Obtain legal service wiring information matched to the build and ECU before any connection. No exact Ford 2007 electrical diagram or connector pin assignment was verified in this research.

## Status vocabulary

`unknown` means no reliable evidence. `hypothesis` means a candidate explanation. `documented` means a source supports the scoped claim. `bench_verified` and `vehicle_verified` require recorded physical tests. `rejected` requires recorded contradictory evidence. No item here has physical verification.

## ECU identification

4AFR and 4CFR are candidates from application listings. The 2007 transition is not established by the sources above. A readable external label and matching Ford service information are needed. Record only manufacturer, family and non-unique part/calibration identifiers after redacting serials and VIN. Do not open the ECU. The physical connector shape alone cannot establish electrical pinout, transport or diagnostic services.

## Electrical system and protocol coverage

See [electrical notes](../electrical/README.md), [ECU notes](../ecu/README.md), [protocol notes](../protocols/README.md) and [gap matrix](gaps.md). General automotive concepts in those notes remain hypotheses for this specific vehicle.


Additional protocol references include [ISO 9141-2](https://www.iso.org/standard/16738.html) and [ISO 14230-4](https://www.iso.org/standard/28826.html), consulted 2026-12-27. These standard summaries describe scope only. [CONAMA Resolution 354](https://conama.mma.gov.br/?id=447&option=com_sisconama&task=arquivo.download) describes phased OBDBr requirements for fleets. It cannot identify an individual vehicle's protocol or supported parameters. Consulted 2026-12-27.

