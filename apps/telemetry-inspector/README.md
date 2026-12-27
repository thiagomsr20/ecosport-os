# Telemetry Inspector

The Inspector is a React panel exported as `Inspector` from `@eco/telemetry-inspector`. Pass the current `Frame | null` and an `onReplay` callback receiving validated frames.

It displays raw traffic with protocol and text filters, UTC timestamps, hexadecimal bytes, comparisons, and exploratory Pearson correlations. The simulator labels its raw traffic SYNTHETIC. Missing raw data is shown as unavailable. No messages are transmitted.

Record up to 1,800 frames, save up to three sessions in IndexedDB, export frame arrays as JSON, or import and validate a JSON recording for replay. The recent view retains 120 frames. Notes are saved locally in preferences. Browser storage can be cleared by the browser or user, so export important sessions. Captures may contain sensitive data and should be reviewed before sharing.

