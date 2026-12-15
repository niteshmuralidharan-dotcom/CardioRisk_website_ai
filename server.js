const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, 'public');
const MAX_BODY = 16 * 1024;
const ENUMS = {
  sex: ['0', '1'], fbs: ['0', '1'], cp: ['1', '2', '3', '4'],
  restecg: ['0', '1', '2'], exang: ['0', '1'], slope: ['1', '2', '3'],
  ca: ['0', '1', '2', '3'], thal: ['3', '6', '7']
};
const RANGES = {
  age: [18, 100], trestbps: [60, 250], chol: [80, 700],
  thalach: [40, 250], oldpeak: [0, 10]
};
// Teaching constants only: not fitted from data, calibrated, or clinically validated.
const DEMO_REFERENCE = {
  age: { mean: 54, sd: 9 }, trestbps: { mean: 131, sd: 18 },
  chol: { mean: 247, sd: 52 }, oldpeak: { mean: 1, sd: 1.2 }, thalach: { mean: 150, sd: 23 }
};
const clamp = (x, lo = -3, hi = 3) => Math.max(lo, Math.min(hi, x));
const sigmoid = (x) => 1 / (1 + Math.exp(-x));

function validatePayload(input) {
  const errors = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: { form: 'Send a JSON object containing all 13 screening fields.' } };
  }
  for (const [field, [min, max]] of Object.entries(RANGES)) {
    const value = input[field];
    if (value === undefined || value === null || value === '') {
      errors[field] = 'This field is required.';
    } else if (typeof value !== 'number' || !Number.isFinite(value)) {
      errors[field] = 'Enter a valid number.';
    } else if (value < min || value > max) {
      errors[field] = `Enter a value from ${min} to ${max}.`;
    }
  }
  for (const [field, allowed] of Object.entries(ENUMS)) {
    const value = input[field];
    if (value === undefined || value === null || value === '') {
      errors[field] = 'Choose an option.';
    } else if (!allowed.includes(String(value))) {
      errors[field] = 'Choose one of the listed categories.';
    }
  }
  if (typeof input.ca === 'number' && !Number.isInteger(input.ca)) {
    errors.ca = 'Enter a whole number from 0 to 3.';
  }
  if (input.threshold !== undefined &&
      (typeof input.threshold !== 'number' || !Number.isFinite(input.threshold) || input.threshold < 0.05 || input.threshold > 0.95)) {
    errors.threshold = 'Threshold must be between 0.05 and 0.95.';
  }
  return { errors };
}

function calculateDemo(input, threshold = 0.5) {
  const z = {};
  for (const [field, ref] of Object.entries(DEMO_REFERENCE)) {
    z[field] = (input[field] - ref.mean) / ref.sd;
  }
  // Hand-authored educational equation; intentionally disclosed, never a trained model.
  const logit = -0.85
    + 0.48 * clamp(z.age)
    + 0.34 * clamp(z.trestbps)
    + 0.27 * clamp(z.chol)
    - 0.52 * clamp(z.thalach)
    + 0.60 * clamp(z.oldpeak)
    + (input.sex === 1 ? 0.24 : 0)
    + (input.fbs === 1 ? 0.16 : 0)
    + ({ 1: 0.10, 2: -0.24, 3: -0.12, 4: 0.42 })[input.cp]
    + ({ 0: 0, 1: 0.12, 2: 0.18 })[input.restecg]
    + (input.exang === 1 ? 0.48 : 0)
    + ({ 1: -0.22, 2: 0.24, 3: 0.38 })[input.slope]
    + 0.31 * input.ca
    + ({ 3: -0.22, 6: 0.24, 7: 0.38 })[input.thal];
  const probability = sigmoid(logit);
  return {
    probability: Number(probability.toFixed(4)),
    threshold,
    tier: probability >= threshold ? 'elevated' : 'lower',
    zScores: Object.fromEntries(Object.entries(z).map(([field, value]) => [field, Number(value.toFixed(2))])),
    illustrative: true,
    modelLabel: 'Hand-authored educational demo formula',
    message: 'Illustrative only — not trained, calibrated, clinically validated, or for care.'
  };
}

function sendJson(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  res.end(JSON.stringify(value));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > MAX_BODY) {
        reject(Object.assign(new Error('Request body is too large.'), { status: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch { reject(Object.assign(new Error('Request body must be valid JSON.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/health') {
      return sendJson(res, 200, { ok: true, storage: 'none' });
    }
    if (req.method === 'POST' && url.pathname === '/predict') {
      try {
        const input = await readJson(req);
        const { errors } = validatePayload(input);
        if (Object.keys(errors).length) return sendJson(res, 400, { error: 'validation_error', fields: errors });
        const result = calculateDemo(input, input.threshold ?? 0.5);
        return sendJson(res, 200, result);
      } catch (err) {
        if (!res.headersSent && !res.destroyed) return sendJson(res, err.status || 400, { error: 'invalid_request', message: err.message });
        return undefined;
      }
    }
    if (req.method === 'GET') {
      let file = url.pathname === '/guide' ? 'index.html' : decodeURIComponent(url.pathname.slice(1) || 'index.html');
      // /guide is a single page anchor to the app's guide panel.
      if (url.pathname === '/guide') res.writeHead(302, { Location: '/#guide', 'Cache-Control': 'no-store' }).end();
      else {
        const guideFile = url.pathname === '/README.md';
        const full = guideFile ? path.join(__dirname, 'README.md') : path.resolve(ROOT, file);
        if (!guideFile && !full.startsWith(ROOT + path.sep) && full !== path.join(ROOT, 'index.html')) return sendJson(res, 403, { error: 'forbidden' });
        fs.readFile(full, (err, data) => {
          if (err) return sendJson(res, 404, { error: 'not_found' });
          const ext = path.extname(full);
          const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8' };
          res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
          res.end(data);
        });
      }
      return;
    }
    return sendJson(res, 405, { error: 'method_not_allowed' });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, '0.0.0.0', () => console.log(`CardioRisk prototype listening on ${port}`));
}

module.exports = { createServer, validatePayload, calculateDemo, DEMO_REFERENCE };
