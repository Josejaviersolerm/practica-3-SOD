const ACQUISITION_URL = (process.env.ACQUISITION_SERVICE_URL || "http://acquisition-service:3001").replace(/\/$/, "");
const PREDICTION_URL = (process.env.PREDICTION_SERVICE_URL || "http://prediction-service:3002").replace(/\/$/, "");
const TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 8000);

async function fetchWithTimeout(url, options = {}) {
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
try {
return await fetch(url, { ...options, signal: controller.signal });
} finally {
clearTimeout(timer);
}
}

async function checkDependencies() {
const checks = { prediction: false, acquisition: false };

try {
const res = await fetchWithTimeout(`${PREDICTION_URL}/ready`);
checks.prediction = res.ok;
} catch {
checks.prediction = false;
}

try {
const res = await fetchWithTimeout(`${ACQUISITION_URL}/health`);
checks.acquisition = res.ok;
} catch {
checks.acquisition = false;
}

return checks;
}

async function runPredictionFlow(payload = {}) {
const startedAt = Date.now();
let features = payload.features;
let source = "payload";

if (!Array.isArray(features) || features.length === 0) {
source = "acquisition-service";
const acqRes = await fetchWithTimeout(`${ACQUISITION_URL}/features/latest`);
if (!acqRes.ok) {
  const err = new Error(`Error en acquisition-service (${acqRes.status})`);
  err.statusCode = 502;
  throw err;
}
const acqData = await acqRes.json();
features = acqData.features;
}

const predRes = await fetchWithTimeout(`${PREDICTION_URL}/predictions`, {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ features })
});

const predBody = await predRes.json().catch(() => ({}));
if (!predRes.ok) {
const err = new Error(predBody.error || `Error en prediction-service (${predRes.status})`);
err.statusCode = predRes.status;
throw err;
}

return {
source,
orchestratorLatencyMs: Date.now() - startedAt,
prediction: predBody
};
}

module.exports = { checkDependencies, runPredictionFlow };
