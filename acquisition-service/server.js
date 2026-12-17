require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./src/app");

const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI;

async function start() {
    if (!MONGO_URI) {
        throw new Error("Falta MONGO_URI en el archivo .env");
    }

    await mongoose.connect(MONGO_URI, {
        serverSelectionTimeoutMS: 5000
    });
    console.log("Conectado a MongoDB");

    app.listen(PORT, () => {
        console.log(`Servidor en http://localhost:${PORT}`);
    });
}

start().catch((err) => {
    console.error("Error al iniciar el servidor:", err);
    process.exit(1);
});
