# CardioRisk CDS — Student User Guide

**Academic prototype for JAIN (Deemed-to-be) University.** This application is an educational proof of concept. Its displayed score is produced by a transparent hand-authored demonstration formula because this project was not supplied with a training cohort or fitted model. It is **not clinically calibrated or validated** and must not be used for diagnosis, treatment, triage, or patient care. A clinician should assess any health concern.

## Run the prototype

Requires Node.js 20 or newer. No third-party packages or database are needed.

```bash
npm start
# open http://localhost:3000
npm test
```

If Docker is installed, the same prototype can run in a container:

```bash
docker build -t cardiorisk-cds .
docker run --rm -p 3000:3000 cardiorisk-cds
```

## Using the application

1. Read the Academic prototype notice before entering values. Use fictional/example values only.
2. Enter all values in the intake panel, or select **Low-risk example** / **High-risk example**. Presets are fictional demonstrations, not representative patient records.
3. Press **Run demo inference**. The API validates the request and returns an illustrative score plus selected-feature Z-scores.
4. Adjust the threshold. The displayed tier updates immediately using `probability >= threshold`; the probability itself does not change. A lower threshold tends to classify more examples as elevated (potentially greater sensitivity and lower specificity). This single-record demo cannot estimate sensitivity, specificity, or false-negative rates.
5. **Reset form** clears the inputs and the visible result. The browser does not retain entries after navigation/reload and the server does not save request bodies.

## Inputs and reference mappings

All bounds below are application plausibility checks, not medical reference intervals. Units follow the Cleveland heart-disease dataset convention.

| Field | Meaning | Accepted values / bounds |
|---|---|---|
| `age` | Age, years | 18–100 |
| `sex` | Dataset binary category | Female (0), Male (1) |
| `trestbps` | Resting blood pressure, mm Hg | 60–250 |
| `chol` | Serum cholesterol, mg/dL | 80–700 |
| `fbs` | Fasting blood sugar >120 mg/dL flag | No (0), Yes (1) |
| `cp` | Chest pain type | Typical angina (1), Atypical angina (2), Non-anginal pain (3), Asymptomatic (4) |
| `restecg` | Resting ECG category | Normal (0), ST–T abnormality (1), LV hypertrophy (2) |
| `thalach` | Maximum heart rate, bpm | 40–250 |
| `exang` | Exercise-induced angina | No (0), Yes (1) |
| `oldpeak` | Exercise ST depression, mm | 0–10 |
| `slope` | Peak-exercise ST slope | Upsloping (1), Flat (2), Downsloping (3) |
| `ca` | Major vessels colored | Integer 0–3 |
| `thal` | Thal/perfusion schema category | Normal (3), Fixed defect (6), Reversible defect (7) |

## What the score does—and does not—mean

`POST /predict` computes a sigmoid of a deterministic, hand-authored linear combination of approximate normalized features and categorical weights. Coefficients are explanatory placeholders, not fitted estimates. The API responds with `probability`, `threshold`, `tier`, `illustrative: true`, and `zScores`. The UI never describes this as a calibrated posterior. Repeated input gives the same result. Changing the threshold changes only the demo tier, not the formula score.

The Z-score audit uses fixed approximate reference constants embedded for teaching only. These are not statistics learned from an authorized training set. No evaluation metrics are calculated or advertised from the demo formula.

## Intended supervised-learning workflow

`ml/train_model.py` contains an example training path for an authorized, correctly licensed Cleveland-schema CSV with a binary `target` column (0/1). Install its optional dependencies using `pip install -r ml/requirements.txt`, then run:

```bash
python ml/train_model.py --data path/to/authorized_cleveland.csv --output artifacts/cardiorisk_pipeline.joblib
```

The preprocessing/classifier pipeline is fit within each stratified training fold. Imputation, one-hot encoding, and `StandardScaler` learn parameters from training data only; validation/test samples receive transform-only processing. A final fitted pipeline is persisted with `joblib` after stratified holdout evaluation and stratified CV. Metrics (accuracy, precision, recall/sensitivity, specificity, F1, ROC-AUC and confusion matrix) describe that particular dataset/split only and are not proof of clinical utility. Model calibration would need independent data and methods such as Platt scaling or isotonic regression.

**Important:** The optional training script is not connected to `/predict`; it does not make the browser app clinically predictive. Connecting a trained artifact requires a reviewed serving integration, dataset/model provenance, independent validation, privacy governance, and appropriate institutional/clinical review.

## Confusion-matrix teaching aid

- **TP:** elevated cohort member classified elevated.
- **FN:** elevated cohort member classified lower; missed case. Screening workflows discuss this cost carefully.
- **FP:** lower cohort member classified elevated; unnecessary follow-up burden.
- **TN:** lower cohort member classified lower.

Lowering a threshold can reduce misses while increasing false alarms. This demo has no labeled cohort, so it cannot calculate these outcomes.

## API and privacy

`GET /health` returns readiness only. `POST /predict` accepts JSON with the 13 feature keys and optional `threshold` (0.05–0.95). Invalid/missing fields return HTTP 400 with field-level errors. Requests are processed in memory and discarded; the implementation has no logging of submitted body, DB, cookies, or storage. Do not put identifiable or actual patient information into the app.

## ECG and heart-rate simulation

The page includes a generated ECG-style P–QRS–T trace and a simulated rate readout. Move the **Simulation rate** slider to adjust the display between 40 and 180 BPM, and use **Pause simulation** / **Resume simulation** to control the animation. This is a synthetic educational visualization only: it has no sensor input, does not show a person's ECG or heart rate, and must not be used for health monitoring or medical decisions.

## Files

- `server.js`: HTTP routes, defensive validation, and illustrative score.
- `Dockerfile`: production container for the stateless Node app (`/health` readiness route).
- `public/`: responsive UI, client behavior, route manifest, and generated ECG waveform function.
- `ml/train_model.py`: optional leakage-aware scikit-learn training demonstration.
- `tests/`: unit and HTTP API tests.
- `requirements.md`, `architecture.md`: product and design record.
