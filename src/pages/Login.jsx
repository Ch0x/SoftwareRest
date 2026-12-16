
import { useState } from "react";
import api from "../services/api";

function Login({ onLogin }) {
    const [correo, setCorreo] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [cargando, setCargando] = useState(false);

    const iniciarSesion = async (e) => {
        e.preventDefault();
        setError("");
        setCargando(true);

        try {
            const respuesta = await api.post("/usuarios/login", {
                correo,
                password
            });

            const { token, usuario } = respuesta.data;

            sessionStorage.setItem("token", token);
            sessionStorage.setItem("usuario", JSON.stringify(usuario));

            onLogin(usuario);

        } catch (error) {
            setError(
                error.response?.data?.mensaje ||
                "No se pudo conectar con el servidor"
            );
        } finally {
            setCargando(false);
        }
    };

    return (
        <div className="login-container">
            <form className="login-form" onSubmit={iniciarSesion}>
                <h1>Restaurante</h1>
                <p>Sistema de gestión de pedidos</p>

                <label>Correo electrónico</label>
                <input
                    type="email"
                    placeholder="Ingrese su correo"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    required
                />

                <label>Contraseña</label>
                <input
                    type="password"
                    placeholder="Ingrese su contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />

                {error && <p className="login-error">{error}</p>}

                <button type="submit" disabled={cargando}>
                    {cargando ? "Ingresando..." : "Iniciar sesión"}
                </button>
            </form>
        </div>
    );
}

export default Login;
