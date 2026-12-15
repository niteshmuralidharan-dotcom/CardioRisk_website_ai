(() => {
  const form = document.querySelector('#risk-form');
  const threshold = document.querySelector('#threshold');
  const thresholdValue = document.querySelector('#threshold-value');
  const state = { result: null };
  const presets = {
    low: { age: 48, sex: 0, trestbps: 112, chol: 188, fbs: 0, cp: 2, restecg: 0, thalach: 168, exang: 0, oldpeak: 0.2, slope: 1, ca: 0, thal: 3 },
    high: { age: 69, sex: 1, trestbps: 170, chol: 305, fbs: 1, cp: 4, restecg: 1, thalach: 112, exang: 1, oldpeak: 3.4, slope: 2, ca: 2, thal: 7 }
  };
  const $ = (selector) => document.querySelector(selector);
  const pretty = { age: 'Age', trestbps: 'Resting BP', chol: 'Cholesterol', thalach: 'Max heart rate', oldpeak: 'ST depression' };
  const announce = (message) => { $('#form-error').textContent = message; $('#form-error').hidden = !message; };

  function collect() {
    const data = {};
    for (const [key, value] of new FormData(form).entries()) data[key] = key === 'oldpeak' ? Number(value) : Number(value);
    data.threshold = Number(threshold.value);
    return data;
  }
  function clearErrors() {
    document.querySelectorAll('.field-error').forEach((el) => { el.textContent = ''; });
    document.querySelectorAll('.field.has-error').forEach((el) => el.classList.remove('has-error'));
    announce('');
  }
  function renderErrors(fields = {}) {
    clearErrors();
    for (const [key, message] of Object.entries(fields)) {
      const el = document.querySelector(`#error-${key}`);
      const input = document.querySelector(`[name="${key}"]`);
      if (el && input) { el.textContent = message; input.closest('.field').classList.add('has-error'); input.setAttribute('aria-invalid', 'true'); }
      else announce(message);
    }
  }
  function renderResult(result) {
    state.result = result;
    const pct = result.probability * 100;
    const elevated = pct / 100 >= Number(threshold.value);
    $('#probability').textContent = pct.toFixed(1);
    $('#tier-label').textContent = elevated ? 'Elevated demo tier' : 'Lower demo tier';
    const mark = $('#tier-mark');
    mark.textContent = elevated ? '↑' : '↓';
    mark.className = `tier-mark ${elevated ? 'elevated' : 'lower'}`;
    const bar = $('#score-bar');
    bar.style.width = `${pct}%`;
    bar.className = elevated ? 'elevated' : 'lower';
    const progress = $('#score-progress');
    progress.setAttribute('aria-valuenow', pct.toFixed(1));
    $('#threshold-tick').style.left = `${Number(threshold.value) * 100}%`;
    $('#result-note').innerHTML = `<span class="note-icon" aria-hidden="true">i</span><span>Illustrative output only. No cohort sensitivity, specificity, or patient-level clinical meaning is available.</span>`;
    $('#audit-state').textContent = 'DEMO RUN';
    $('#audit-state').classList.add('ready');
    $('#z-list').innerHTML = Object.entries(result.zScores).map(([key, value]) => {
      const width = Math.min(Math.abs(value) / 3, 1) * 48;
      const left = value >= 0 ? 50 : 50 - width;
      return `<div class="z-row"><span class="z-name">${pretty[key]}</span><span class="z-track"><i class="z-fill" style="left:${left}%;width:${width}%"></i></span><span class="z-value">${value >= 0 ? '+' : ''}${value.toFixed(2)}</span></div>`;
    }).join('');
  }
  function updateThreshold() {
    const value = Number(threshold.value);
    thresholdValue.value = value.toFixed(2);
    thresholdValue.textContent = value.toFixed(2);
    $('#threshold-tick').style.left = `${value * 100}%`;
    if (state.result) {
      const elevated = state.result.probability >= value;
      $('#tier-label').textContent = elevated ? 'Elevated demo tier' : 'Lower demo tier';
      const mark = $('#tier-mark');
      mark.textContent = elevated ? '↑' : '↓';
      mark.className = `tier-mark ${elevated ? 'elevated' : 'lower'}`;
      $('#score-bar').className = elevated ? 'elevated' : 'lower';
    }
  }
  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      clearErrors();
      const sample = presets[button.dataset.preset];
      for (const [key, value] of Object.entries(sample)) form.elements[key].value = String(value);
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      $('#age').focus({ preventScroll: true });
    });
  });
  threshold.addEventListener('input', updateThreshold);
  form.addEventListener('input', (event) => {
    const field = event.target.closest('.field');
    if (field) { field.classList.remove('has-error'); const error = field.querySelector('.field-error'); if (error) error.textContent = ''; event.target.removeAttribute('aria-invalid'); }
    $('#form-error').hidden = true;
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); clearErrors();
    if (!form.reportValidity()) return;
    const button = form.querySelector('[type="submit"]');
    button.disabled = true; button.textContent = 'Running demo…';
    try {
      const response = await fetch('/predict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(collect()) });
      const payload = await response.json();
      if (!response.ok) { renderErrors(payload.fields || { form: payload.message || 'Please check the entered values.' }); return; }
      renderResult(payload); updateThreshold();
    } catch {
      announce('The demo inference could not be reached. Check your connection and try again.');
    } finally { button.disabled = false; button.innerHTML = '<span class="button-icon" aria-hidden="true">↗</span> Run demo inference'; }
  });
  $('#reset-form').addEventListener('click', () => {
    form.reset(); clearErrors(); state.result = null;
    $('#probability').textContent = '—'; $('#tier-label').textContent = 'Awaiting inputs';
    $('#tier-mark').textContent = '—'; $('#tier-mark').className = 'tier-mark';
    $('#score-bar').style.width = '0%'; $('#score-bar').className = '';
    $('#score-progress').setAttribute('aria-valuenow', '0');
    $('#result-note').innerHTML = '<span class="note-icon" aria-hidden="true">i</span><span>Choose a fictional preset or complete all fields, then run the demonstration.</span>';
    $('#audit-state').textContent = 'NO RUN'; $('#audit-state').classList.remove('ready');
    $('#z-list').innerHTML = '<div class="z-placeholder">Run a demonstration to inspect standardized values.</div>';
    threshold.value = '0.50'; updateThreshold();
  });
  updateThreshold();
})();
