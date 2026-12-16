# Product requirements

## Purpose and audience
Build an interactive academic proof-of-concept for CardioRisk CDS, Department of Computer Science & Engineering (Generative AI), JAIN (Deemed-to-be) University. Intended for students, faculty, and research learners, not clinical use.

## Intake and interaction
- Capture all 13 Cleveland-schema features in five domains: demographic, hemodynamic, lipid, metabolic, and cardiac/exercise stress.
- Validate numeric ranges and categorical values on the server, return readable field errors, and expose low-risk/high-risk fictional presets, threshold control, submit/infer, and reset.
- Display a probability, threshold-based demo tier, standardization diagnostics, active demo pipeline, methodology, evaluation trade-offs, and future research directions.
- Add an interactive generated ECG-style waveform and simulated heart-rate readout, with rate adjustment and pause/resume controls. Identify the graph as synthetic, not measured, and not suitable for monitoring or diagnosis.
- Layout adapts to phones/tablets with accessible labels and keyboard operation.

## Safety, data, and model integrity
- Prominent notice: educational prototype only; not medical advice, diagnosis, or treatment. Never imply a real clinical prediction.
- The brief provides no authorized training dataset, fitted model, or calibration evidence. Therefore live predictions must be labelled illustrative and use transparent demo logic, not be called clinically calibrated or validated. Make this limitation visible alongside each probability.
- Do not persist or log submitted clinical-like inputs. No PII collection; no database/session storage.
- Describe leak-free training: stratified split, fit imputation/encoding/scaling only on each training fold, transform held-out data, and report metrics with caveats.

## User guide and code deliverables
Provide setup/run steps, a student-facing user guide, feature/encoding reference, API behavior, validation boundaries, test instructions, and the path from illustrative demonstration to a properly trained model. Include the intended scikit-learn pipeline as a separate script but do not claim it powers the live demo.

## Scope exclusions
No real clinical decision support, real patient records, diagnosis, treatment recommendations, external data integrations, saved user history, or clinical claims. Metrics must not be fabricated; absent a cohort, teach confusion-matrix concepts rather than presenting cohort performance.
