import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import conectarDB from "./conexion.js";
import usuarioRoutes from "./routes/UsuarioRoutes.js";
import pedidoRoutes from "./routes/PedidoRoutes.js";
import Mesa from "./models/Mesa.js";
import mesaRoutes from "./routes/MesaRoutes.js";
import dns from "node:dns";

dotenv.config({ override: true });
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const allowedOrigins = (process.env.CLIENT_URLS || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const corsOptions = {
    origin: allowedOrigins,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE"]
};

//Crear Express
const app = express();

//Crear servidor HTTP
const server = http.createServer(app);

//Configuracion de Socket.IO
const io = new Server(server, {
    cors: corsOptions
});

app.set("io", io);

//Middlewares
app.use(cors(corsOptions));
app.use(express.json());

// Rutas
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/pedidos", pedidoRoutes);
app.use("/api/mesas", mesaRoutes);

// Ruta principal
app.get("/", (req, res) => {
    res.send("Servidor del Restaurante funcionando correctamente");
});

//Conexión de Socket.IO
io.on("connection", (socket) => {
    console.log("Usuario conectado:", socket.id);

    socket.on("unirseCocina", () => {
        socket.join("cocina");
        console.log("Usuario unido a la sala de cocina");
    });

    socket.on("unirseMozo", (mozoId) => {
        socket.join(`mozo:${mozoId}`);
        console.log("Mozo unido a su sala:", mozoId);
    });

    socket.on("disconnect", () => {
        console.log("Usuario desconectado:", socket.id);
    });
});

// Crear las 10 mesas automáticamente
const inicializarMesas = async () => {
    const operaciones = [];

    for (let numero = 1; numero <= 10; numero++) {
        operaciones.push({
            updateOne: {
                filter: { numero },
                update: {
                    $setOnInsert: {
                        numero,
                        estado: "Libre",
                        mozo: null,
                        clientes: 0
                    }
                },
                upsert: true
            }
        });
    }

    await Mesa.bulkWrite(operaciones);

    console.log("Las 10 mesas están inicializadas correctamente");
};

// Puerto del servidor
const PORT = process.env.PORT || 3000;

// Conectar a MongoDB e iniciar servidor
const iniciarServidor = async () => {
    try {
        await conectarDB();
        await inicializarMesas();

        server.listen(PORT, () => {
            console.log(`Servidor funcionando en http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Error al iniciar el servidor:", error.message);
        process.exit(1);
    }
};

iniciarServidor();
