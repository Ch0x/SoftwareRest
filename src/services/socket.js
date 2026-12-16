
import { io } from "socket.io-client";

export const socket = io(
    import.meta.env.VITE_SOCKET_URL || "http://localhost:3000",
    {
    autoConnect: false
    }
);

let manejadorConexion = null;

export const conectarSocket = (usuario) => {
    if (!usuario) return;

    // Evitar acumular eventos de conexión anteriores
    if (manejadorConexion) {
        socket.off("connect", manejadorConexion);
    }

    const usuarioId = usuario.id || usuario._id;

    manejadorConexion = () => {
        if (usuario.rol === "cocinero") {
            socket.emit("unirseCocina");
        } else if (usuario.rol === "mozo") {
            socket.emit("unirseMozo", usuarioId);
        }
    };

    socket.on("connect", manejadorConexion);

    if (!socket.connected) {
        socket.connect();
    } else {
        manejadorConexion();
    }
};

export const desconectarSocket = () => {
    if (manejadorConexion) {
        socket.off("connect", manejadorConexion);
        manejadorConexion = null;
    }

    if (socket.connected) {
        socket.disconnect();
    }
};
