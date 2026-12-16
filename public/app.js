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

  function initEcgSimulator() {
    const canvas = $('#ecg-canvas');
    const rateSlider = $('#heart-rate-slider');
    const rateDisplay = $('#heart-rate-display');
    const rateValue = $('#heart-rate-value');
    const toggle = $('#ecg-toggle');
    const toggleLabel = $('#ecg-toggle-label');
    const toggleIcon = $('#ecg-toggle-icon');
    if (!canvas || !window.CardioRiskWaveform) return;

    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sim = { bpm: Number(rateSlider.value), elapsed: 0, running: !reducedMotion.matches, lastFrame: null, frame: null, width: 0, height: 0 };
    const waveform = window.CardioRiskWaveform;

    function resize() {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!box.width || !box.height) return;
      sim.width = box.width;
      sim.height = box.height;
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function draw() {
      const width = sim.width;
      const height = sim.height;
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#fffdfa';
      ctx.fillRect(0, 0, width, height);

      for (let x = 0; x <= width; x += 20) {
        ctx.beginPath();
        ctx.strokeStyle = x % 100 === 0 ? '#ead9d5' : '#f2e9e5';
        ctx.lineWidth = x % 100 === 0 ? 1 : 0.6;
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += 20) {
        ctx.beginPath();
        ctx.strokeStyle = y % 100 === 0 ? '#ead9d5' : '#f2e9e5';
        ctx.lineWidth = y % 100 === 0 ? 1 : 0.6;
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(width, Math.round(y) + 0.5);
        ctx.stroke();
      }

      const secondsVisible = 5;
      const pixelsPerSecond = width / secondsVisible;
      const baseline = height * 0.56;
      const amplitude = height * 0.30;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 1.5) {
        const pointTime = sim.elapsed - (width - x) / pixelsPerSecond;
        const phase = waveform.phaseAtSeconds(pointTime, sim.bpm);
        const y = baseline - waveform.amplitudeAtPhase(phase) * amplitude;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#8b3949';
      ctx.lineWidth = 2.1;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(118,44,61,.12)';
      ctx.shadowBlur = 3;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(width - 3, baseline - waveform.amplitudeAtPhase(waveform.phaseAtSeconds(sim.elapsed, sim.bpm)) * amplitude, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#762c3d';
      ctx.fill();
    }

    function animate(now) {
      if (!sim.running) return;
      if (sim.lastFrame !== null) sim.elapsed += Math.min((now - sim.lastFrame) / 1000, 0.05);
      sim.lastFrame = now;
      draw();
      sim.frame = window.requestAnimationFrame(animate);
    }

    function setRunning(running) {
      sim.running = running;
      toggle.setAttribute('aria-pressed', String(running));
      toggleLabel.textContent = running ? 'Pause simulation' : 'Resume simulation';
      toggleIcon.textContent = running ? 'Ⅱ' : '▶';
      sim.lastFrame = null;
      if (running && sim.frame === null) sim.frame = window.requestAnimationFrame((now) => { sim.frame = null; animate(now); });
      if (!running) {
        if (sim.frame !== null) window.cancelAnimationFrame(sim.frame);
        sim.frame = null;
        draw();
      }
    }

    rateSlider.addEventListener('input', () => {
      sim.bpm = Number(rateSlider.value);
      rateDisplay.value = String(sim.bpm);
      rateDisplay.textContent = String(sim.bpm);
      rateValue.value = `${sim.bpm} BPM`;
      rateValue.textContent = `${sim.bpm} BPM`;
      draw();
    });
    toggle.addEventListener('click', () => setRunning(!sim.running));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && sim.frame !== null) {
        window.cancelAnimationFrame(sim.frame);
        sim.frame = null;
        sim.lastFrame = null;
      } else if (!document.hidden && sim.running && sim.frame === null) {
        sim.frame = window.requestAnimationFrame((now) => { sim.frame = null; animate(now); });
      }
    });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
    resize();
    setRunning(sim.running);
  }

  updateThreshold();
  initEcgSimulator();
})();
