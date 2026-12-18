const service = require("../services/orchestrator.service");

function getHealth(_req, res) {
res.status(200).json({ status: "ok", service: "orchestrator-service" });
}

async function getReady(_req, res) {
const deps = await service.checkDependencies();
const ready = deps.prediction;
res.status(ready ? 200 : 503).json({ ready, dependencies: deps });
}

async function predictFlow(req, res) {
try {
const result = await service.runPredictionFlow(req.body);
res.status(201).json(result);
} catch (err) {
const status = err.statusCode || 500;
res.status(status).json({ error: err.message });
}
}

module.exports = { getHealth, getReady, predictFlow };
