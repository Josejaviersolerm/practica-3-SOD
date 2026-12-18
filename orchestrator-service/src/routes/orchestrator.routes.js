const { Router } = require("express");
const controller = require("../controllers/orchestrator.controller");

const router = Router();

router.get("/health", controller.getHealth);
router.get("/ready", controller.getReady);
router.post("/orchestrate/predict", controller.predictFlow);

module.exports = router;
