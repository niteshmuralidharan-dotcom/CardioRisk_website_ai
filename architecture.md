# CardioRisk CDS — Architecture & Design

## Product architecture

A dependency-free Node.js HTTP service serves semantic HTML, CSS and browser JavaScript from `public/`, plus `POST /predict` for validated, stateless demo scoring. No database, account, cookies, analytics, request-body logging, or patient-data persistence is used. The API applies schema/range checks and emits an explicitly illustrative probability, tier at the supplied threshold, and Z-score audit. Its fixed hand-authored coefficients are not trained, calibrated, validated, or suitable for clinical use. `ml/train_model.py` documents the intended supervised scikit-learn pipeline as a separate reproducible academic pathway; the live demo does not load that artifact.

Source map: `server.js` (HTTP API, validation, illustrative score), `public/index.html` (accessible intake/results/methodology/ECG simulator), `public/styles.css` (responsive design), `public/app.js` (presets, submission, threshold response, simulator controls), `public/ecg-waveform.js` (deterministic synthetic ECG cycle), `ml/train_model.py` (dataset-driven training pipeline), `tests/` (API, scoring, and waveform tests), and `README.md` (setup and student user guide).

## Design exploration
- **Crimson clinical-academic desk (0.04):** Cream paper, disciplined burgundy accents, careful data typography, restrained green/amber status signals. **Selected** to honor the supplied brief.
- **Midnight telemetry lab (0.06):** Dark navy instrument panels with electric cyan signals and dense chart motifs.
- **Minimal monochrome journal (0.08):** White editorial canvas, charcoal rules, sparse serif headings, muted blue callouts.

## Selected design system
- **Design movement:** Contemporary clinical editorial, borrowing the clarity of a university lab notebook and the precision of a bedside instrument without suggesting a real medical device.
- **Core principles:** Clear provenance for every output; actionable forms with visible units; calm hierarchy over alarm; excellent small-screen access.
- **Color philosophy:** Warm ivory evokes paper; deep oxblood anchors identity and action; muted sage/amber/rose denote interface states rather than clinical truth. Contrast is maintained for readability.
- **Layout paradigm:** A compact editorial masthead flows into an asymmetrical two-column workbench: broad intake at left, sticky result and threshold instrument at right; methodology spans below.
- **Signature elements:** Numbered domain markers; thin burgundy rule; small “DEMO MODEL” and “NO DATA SAVED” instrument labels.
- **Interaction philosophy:** Deliberate form submission avoids implied live diagnosis. Presets are explicitly fictional, threshold changes reclassify an existing illustrative score, all errors stay close to the relevant fields, and the separately labeled synthetic ECG animation is user-pausable and never claims a real sensor input.
- **Animation:** Subtle 160ms state changes for progress bars and focus; respect `prefers-reduced-motion`; no pulsing alerts or dramatic “heart monitor” effects.
- **Typography:** System sans-serif for labels and values, Georgia-like editorial serif for the project title, tabular numerals for scores. Use generous line height and a clear unit hierarchy.
- **Brand essence:** An educational risk-screening sandbox for engineering learners that makes preprocessing and threshold trade-offs inspectable. Personality: rigorous, calm, candid.
- **Brand voice:** Plain, precise, and cautious. Examples: “Explore the model mechanics—not a medical conclusion.” “Changing the cutoff changes the demo label, not the underlying score.”
- **Wordmark & mark:** “CR” monogram inside a fine outlined circle with a small offset pulse notch, paired with a tracked uppercase CARDIORISK label.
- **Signature brand color:** Oxblood `#762c3d`.
