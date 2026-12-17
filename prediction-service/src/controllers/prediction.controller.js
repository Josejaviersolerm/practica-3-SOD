const crypto = require("crypto");
const predictionService = require("../services/prediction.service");

// Comprobar que el servicio está en funcionamiento
function getHealth(req, res) {
    res.status(200).json({
        status: "ok",
        service: "prediction-service"
    });
}

// Comprobar si el modelo ONNX está cargado y listo
function getReady(req, res) {
    if (!predictionService.isReady()) {
        return res.status(503).json({
            ready: false,
            modelVersion: "v1.0",
            message: "Model is not ready"
        });
    }

    return res.status(200).json({
        ready: true,
        modelVersion: "v1.0"
    });
}

// Consultar características
function getFeatures(req, res) {
    res.json({
        features: predictionService.getFeatures()
    });
}

// Procesar petición de predicción (endpoint antiguo /predict)
async function predict(req, res) {
    try {
        const { features } = req.body || {};

        const prediccion =
            await predictionService.predict(features);

        res.json({
            prediction: prediccion
        });

    } catch (error) {
        console.error(error);

        res.status(error.status || 500).json({
            error: error.status === 400
                ? error.message
                : "Error al ejecutar la predicción"
        });
    }
}

// Procesar petición de predicción según contrato (/predictions)
async function createPrediction(req, res) {
    if (!predictionService.isReady()) {
        return res.status(503).json({
            error: "Model is not ready"
        });
    }

    const startTime = Date.now();

    try {
        const { features } = req.body || {};
        const prediccion = await predictionService.predict(features);
        const latencyMs = Date.now() - startTime;

        return res.status(201).json({
            predictionId: crypto.randomBytes(12).toString("hex"),
            prediction: prediccion,
            timestamp: new Date().toISOString(),
            latencyMs
        });
    } catch (error) {
        console.error(error);

        return res.status(error.status || 500).json({
            error: error.status === 400
                ? error.message
                : "Error al ejecutar la predicción"
        });
    }
}

module.exports = {
    getHealth,
    getReady,
    getFeatures,
    predict,
    createPrediction
};