# Component references

Datasheet links are in [the BOM](../bom/candidates.csv). Consulted 2026-12-27. Manufacturer documentation covers component properties, not compatibility with the EcoSport. Datasheets are linked rather than redistributed. Verify current revisions, lifecycle, exact ordering suffixes and availability before purchase.

- Espressif module datasheet identifies Wi-Fi, Bluetooth LE, TWAI and peripheral support. [TWAI documentation](https://docs.espressif.com/projects/esp-idf/en/v5.0/esp32s3/api-reference/peripherals/twai.html) explains the external transceiver requirement and listen-only mode.
- TI TCAN1042-Q1 datasheet distinguishes V variants with separate I/O supply. Standby behavior differs from normal receive.
- ST L9637 datasheet describes ISO 9141 interface functions and supply-dependent K input thresholds.
- TI ADS1115 datasheet specifies supply and input limits. Programmable full scale does not allow exceeding supply rails.
- TI LM7480-Q1 datasheet describes external MOSFETs and overvoltage control. Its transient claims depend on external protection.
- TI LMR36510 is a catalog device. Its input rating alone does not qualify a system for automotive transients.

All selections remain hypotheses. No components have been bench tested.

