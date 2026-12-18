const express = require("express");
const orchestratorRoutes = require("./src/routes/orchestrator.routes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use("/", orchestratorRoutes);

app.listen(PORT, () => {
console.log(`orchestrator-service escuchando en http://localhost:${PORT}`);
});
