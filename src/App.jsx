
import { useState, useEffect } from "react";
import Login from "./pages/Login";
import Cocinero from "./pages/cocinero/Cocinero";
import Mozo from "./pages/mozo/Mozo";
import { conectarSocket, desconectarSocket } from "./services/socket";
import "./App.css";

function App() {
    const [usuario, setUsuario] = useState(() => {
        const usuarioGuardado = sessionStorage.getItem("usuario");
        return usuarioGuardado ? JSON.parse(usuarioGuardado) : null;
    });

    useEffect(() => {
        if (usuario) {
            conectarSocket(usuario);
        }

        return () => {
            desconectarSocket();
        };
    }, [usuario]);

    const cerrarSesion = () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("usuario");

        desconectarSocket();
        setUsuario(null);
    };

    if (!usuario) {
        return <Login onLogin={setUsuario} />;
    }

    return (
        <div className="app-container">
            <header>
                <h1>Restaurante</h1>

                <div>
                    <span>
                        {usuario.nombre} ({usuario.rol})
                    </span>

                    <button onClick={cerrarSesion}>
                        Cerrar sesión
                    </button>
                </div>
            </header>

            <main>
                <h2>Bienvenido, {usuario.nombre}</h2>

                {usuario.rol === "mozo" && <Mozo />}

                {usuario.rol === "cocinero" && <Cocinero />}
            </main>
        </div>
    );
}

export default App;
