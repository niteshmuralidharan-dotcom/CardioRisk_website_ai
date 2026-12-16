const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer, validatePayload, calculateDemo } = require('../server');
const { amplitudeAtPhase, phaseAtSeconds } = require('../public/ecg-waveform');

const sample = { age: 52, sex: 0, trestbps: 124, chol: 220, fbs: 0, cp: 2,
  restecg: 0, thalach: 158, exang: 0, oldpeak: 0.5, slope: 1, ca: 0, thal: 3 };

test('accepts a complete in-range payload', () => {
  assert.deepEqual(validatePayload(sample).errors, {});
});
test('rejects physiological boundary outliers and invalid categories', () => {
  const invalid = { ...sample, trestbps: 0, cp: 8, ca: 1.5 };
  const errors = validatePayload(invalid).errors;
  assert.ok(errors.trestbps);
  assert.ok(errors.cp);
  assert.match(errors.ca, /whole number/);
});
test('requires all 13 features and bounds the decision threshold', () => {
  assert.ok(validatePayload({ ...sample, chol: undefined, threshold: 0.99 }).errors.chol);
  assert.ok(validatePayload({ ...sample, threshold: 0.99 }).errors.threshold);
});
test('demo score is bounded, explicitly illustrative, deterministic, and z-audited', () => {
  const a = calculateDemo(sample, 0.5);
  const b = calculateDemo(sample, 0.5);
  assert.equal(a.probability, b.probability);
  assert.ok(a.probability >= 0 && a.probability <= 1);
  assert.equal(a.illustrative, true);
  assert.equal(a.tier, a.probability >= 0.5 ? 'elevated' : 'lower');
  assert.deepEqual(Object.keys(a.zScores).sort(), ['age', 'chol', 'oldpeak', 'thalach', 'trestbps'].sort());
});
test('synthetic ECG cycle has a QRS peak and rate-dependent repeat timing', () => {
  assert.ok(amplitudeAtPhase(0.375) > amplitudeAtPhase(0.2));
  assert.ok(amplitudeAtPhase(0.375) > amplitudeAtPhase(0.65));
  assert.equal(phaseAtSeconds(60, 60), 0);
  assert.equal(phaseAtSeconds(30, 120), 0);
  assert.ok(Math.abs(phaseAtSeconds(0.5, 60) - 0.5) < 1e-10);
});
test('HTTP POST /predict validates payload and returns no-store demo response', async (t) => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const good = await fetch(`${base}/predict`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sample) });
  assert.equal(good.status, 200);
  assert.equal(good.headers.get('cache-control'), 'no-store, max-age=0');
  assert.equal((await good.json()).illustrative, true);
  const bad = await fetch(`${base}/predict`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...sample, trestbps: 0 }) });
  assert.equal(bad.status, 400);
  assert.ok((await bad.json()).fields.trestbps);
  const health = await fetch(`${base}/health`);
  assert.deepEqual(await health.json(), { ok: true, storage: 'none' });
  const waveform = await fetch(`${base}/ecg-waveform.js`);
  assert.equal(waveform.status, 200);
  assert.match(await waveform.text(), /amplitudeAtPhase/);
});
