//CONEXIÓN A LA BASE DE DATOS
import mongoose from "mongoose";

const conectarDB = async () => {
    try {
        await mongoose.connect(
            process.env.MONGODB_URI || "mongodb://localhost:27017/RestauranteDB"
        );

        console.log("MongoDB conectado correctamente");
    } catch (error) {
        console.error("Error al conectar MongoDB:", error.message);
        process.exit(1);
    }
};

export default conectarDB;
