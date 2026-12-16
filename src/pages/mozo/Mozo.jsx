
import { useState, useEffect } from "react";
import api from "../../services/api";
import { socket } from "../../services/socket";
import MesaModal from "../../components/MesaModal";
import "./Mozo.css";

function Mozo() {
    const usuario = JSON.parse(sessionStorage.getItem("usuario"));
    const mozoId = usuario?.id || usuario?._id;

    const [mesas, setMesas] = useState([]);
    const [mesaSeleccionada, setMesaSeleccionada] = useState(null);
    const [clientes, setClientes] = useState(1);
    const [platos, setPlatos] = useState([
        { nombre: "", cantidad: 1 }
    ]);
    const [comandas, setComandas] = useState([]);
    const [mensaje, setMensaje] = useState("");
    const [cargando, setCargando] = useState(false);

    // Notificaciones
    const [notificaciones, setNotificaciones] = useState([]);
    const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);

    // Obtener mesas
    const obtenerMesas = async () => {
        try {
            const respuesta = await api.get("/mesas");
            setMesas(respuesta.data);
        } catch (error) {
            console.error("Error al obtener las mesas:", error);
        }
    };

    // Obtener comandas de la sesión actual
    const obtenerComandas = async (mesa) => {
        try {
            const respuesta = await api.get(
                `/pedidos/mesa/${mesa.numero}`,
                {
                    params: {
                        sesionId: mesa.sesionId
                    }
                }
            );

            setComandas(respuesta.data);
        } catch (error) {
            console.error("Error al obtener las comandas:", error);
        }
    };

    // Cargar mesas y escuchar eventos
    useEffect(() => {
        obtenerMesas();

        const mesasActualizadas = () => {
            obtenerMesas();
        };

        // Recibir notificación de cocina
        const pedidoListo = (pedido) => {
            setNotificaciones((anteriores) => {
                const yaExiste = anteriores.some(
                    (notificacion) => notificacion._id === pedido._id
                );

                if (yaExiste) return anteriores;

                return [pedido, ...anteriores];
            });

            // Actualizar comandas si la mesa está abierta
            if (
                pedido.mesa === mesaSeleccionada?.numero &&
                pedido.sesionId === mesaSeleccionada?.sesionId
            ) {
                obtenerComandas(mesaSeleccionada);
            }
        };

        // Eliminar notificación al entregar
        const pedidoActualizado = (pedido) => {
            if (pedido.estado === "Entregado") {
                setNotificaciones((anteriores) =>
                    anteriores.filter(
                        (notificacion) => notificacion._id !== pedido._id
                    )
                );
            }

            if (
                pedido.mesa === mesaSeleccionada?.numero &&
                pedido.sesionId === mesaSeleccionada?.sesionId
            ) {
                obtenerComandas(mesaSeleccionada);
            }
        };

        socket.on("mesasActualizadas", mesasActualizadas);
        socket.on("pedidoListo", pedidoListo);
        socket.on("pedidoActualizado", pedidoActualizado);

        return () => {
            socket.off("mesasActualizadas", mesasActualizadas);
            socket.off("pedidoListo", pedidoListo);
            socket.off("pedidoActualizado", pedidoActualizado);
        };
    }, [mesaSeleccionada]);

    // Abrir mesa
    const abrirMesa = async (mesa) => {
        setMesaSeleccionada(mesa);
        setMensaje("");
        setClientes(mesa.clientes || 1);
        setPlatos([{ nombre: "", cantidad: 1 }]);
        setComandas([]);

        if (mesa.estado === "Ocupada" && mesa.sesionId) {
            await obtenerComandas(mesa);
        }
    };

    // Ocupar mesa
    const ocuparMesa = async () => {
        try {
            setCargando(true);
            setMensaje("");

            const respuesta = await api.patch(
                `/mesas/${mesaSeleccionada.numero}/ocupar`,
                {
                    
                    clientes: Number(clientes)
                }
            );

            setMesaSeleccionada(respuesta.data.mesa);
            await obtenerMesas();

            setMensaje("Mesa ocupada correctamente.");

        } catch (error) {
            setMensaje(
                error.response?.data?.mensaje ||
                "Error al ocupar la mesa."
            );
        } finally {
            setCargando(false);
        }
    };

    // Agregar plato
    const agregarPlato = () => {
        setPlatos([
            ...platos,
            { nombre: "", cantidad: 1 }
        ]);
    };

    // Modificar plato
    const modificarPlato = (index, campo, valor) => {
        const nuevosPlatos = [...platos];
        nuevosPlatos[index][campo] = valor;
        setPlatos(nuevosPlatos);
    };

    // Eliminar plato
    const eliminarPlato = (index) => {
        if (platos.length === 1) {
            setPlatos([{ nombre: "", cantidad: 1 }]);
            return;
        }

        setPlatos(platos.filter((_, i) => i !== index));
    };

    // Registrar comanda
    const registrarComanda = async () => {
        try {
            const platosValidos = platos
                .filter(p => p.nombre.trim() !== "")
                .map(p => ({
                    nombre: p.nombre.trim(),
                    cantidad: Number(p.cantidad)
                }));

            if (platosValidos.length === 0) {
                setMensaje("Agrega al menos un plato.");
                return;
            }

            if (
                platosValidos.some(
                    p => !Number.isInteger(p.cantidad) || p.cantidad < 1
                )
            ) {
                setMensaje("Las cantidades deben ser números enteros mayores a cero.");
                return;
            }

            setCargando(true);
            setMensaje("");

            await api.post("/pedidos", {
                mesa: mesaSeleccionada.numero,
                
                platos: platosValidos
            });

            await obtenerComandas(mesaSeleccionada);

            setPlatos([{ nombre: "", cantidad: 1 }]);
            setMensaje("Comanda registrada correctamente.");

        } catch (error) {
            setMensaje(
                error.response?.data?.mensaje ||
                "Error al registrar la comanda."
            );
        } finally {
            setCargando(false);
        }
    };

    // Entregar comanda
    const entregarComanda = async (id) => {
        try {
            await api.patch(`/pedidos/${id}/estado`, {
                estado: "Entregado"
            });

            setNotificaciones((anteriores) =>
                anteriores.filter(
                    (notificacion) => notificacion._id !== id
                )
            );

            await obtenerComandas(mesaSeleccionada);
            setMensaje("Comanda marcada como entregada.");

        } catch (error) {
            setMensaje("Error al actualizar la comanda.");
        }
    };

    // Liberar mesa
    const liberarMesa = async () => {
        const confirmar = window.confirm(
            "¿Estás seguro de que deseas liberar esta mesa?"
        );

        if (!confirmar) return;

        try {
            setCargando(true);

            await api.patch(
                `/mesas/${mesaSeleccionada.numero}/liberar`
            );

            setMesaSeleccionada(null);
            setComandas([]);
            setMensaje("");

            await obtenerMesas();

        } catch (error) {
            setMensaje(
                error.response?.data?.mensaje ||
                "Error al liberar la mesa."
            );
        } finally {
            setCargando(false);
        }
    };

    // Verificar si la mesa pertenece al mozo
    const esMiMesa =
        mesaSeleccionada?.mozo?._id === mozoId ||
        mesaSeleccionada?.mozo === mozoId;

    return (
        <div className="mozo-container">

            <div className="mozo-header">
                <div>
                    <h2>Panel de mesas</h2>
                    <p>
                        Bienvenido, {usuario.nombre}.
                        Administra tus mesas y comandas.
                    </p>
                </div>

                {/* CAMPANA DE NOTIFICACIONES */}
                <div className="notificaciones-contenedor">
                    <button
                        className="btn-notificaciones"
                        onClick={() =>
                            setMostrarNotificaciones(!mostrarNotificaciones)
                        }
                    >
                        <span>🔔</span>
                        {notificaciones.length > 0 && (
                            <span className="notificaciones-contador">
                                {notificaciones.length}
                            </span>
                        )}
                    </button>

                    {mostrarNotificaciones && (
                        <div className="notificaciones-panel">
                            <h3>Notificaciones</h3>

                            {notificaciones.length === 0 ? (
                                <p>No tienes notificaciones pendientes.</p>
                            ) : (
                                notificaciones.map((notificacion) => (
                                    <div
                                        className="notificacion-item"
                                        key={notificacion._id}
                                    >
                                        <strong>
                                            ¡Comanda lista para servir!
                                        </strong>

                                        <p>
                                            Mesa {notificacion.mesa}
                                        </p>

                                        <button
                                            onClick={() => {
                                                const mesa = mesas.find(
                                                    (m) =>
                                                        m.numero === notificacion.mesa &&
                                                        m.sesionId === notificacion.sesionId
                                                );

                                                if (mesa) {
                                                    abrirMesa(mesa);
                                                    setMostrarNotificaciones(false);
                                                }
                                            }}
                                        >
                                            Ver comanda
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* RESUMEN */}
            <div className="mesas-resumen">
                <div className="resumen-item">
                    <span className="indicador libre"></span>
                    <span>
                        Libres: {mesas.filter(
                            m => m.estado === "Libre"
                        ).length}
                    </span>
                </div>

                <div className="resumen-item">
                    <span className="indicador ocupada"></span>
                    <span>
                        Ocupadas: {mesas.filter(
                            m => m.estado === "Ocupada"
                        ).length}
                    </span>
                </div>
            </div>

            {/* TARJETAS DE MESAS */}
            <section className="mesas-grid">
                {mesas.map((mesa) => (
                    <div
                        key={mesa._id}
                        className={`mesa-card ${
                            mesa.estado === "Libre"
                                ? "mesa-libre"
                                : "mesa-ocupada"
                        }`}
                        onClick={() => abrirMesa(mesa)}
                    >
                        <div className="mesa-card-header">
                            <h3>Mesa {mesa.numero}</h3>

                            <span className={`mesa-estado ${
                                mesa.estado === "Libre"
                                    ? "estado-libre"
                                    : "estado-ocupada"
                            }`}>
                                {mesa.estado}
                            </span>
                        </div>

                        {mesa.estado === "Ocupada" ? (
                            <div className="mesa-info">
                                <p>
                                    <strong>Mozo:</strong>{" "}
                                    {mesa.mozo?.nombre || "Sin asignar"}
                                </p>

                                <p>
                                    <strong>Clientes:</strong>{" "}
                                    {mesa.clientes}
                                </p>
                            </div>
                        ) : (
                            <div className="mesa-info">
                                <p>Mesa disponible</p>
                            </div>
                        )}

                        <p className="mesa-accion">
                            Clic para gestionar →
                        </p>
                    </div>
                ))}
            </section>

            <MesaModal
                mesa={mesaSeleccionada}
                clientes={clientes}
                setClientes={setClientes}
                platos={platos}
                mensaje={mensaje}
                comandas={comandas}
                esMiMesa={esMiMesa}
                cargando={cargando}
                onCerrar={() => setMesaSeleccionada(null)}
                onOcupar={ocuparMesa}
                onAgregarPlato={agregarPlato}
                onModificarPlato={modificarPlato}
                onEliminarPlato={eliminarPlato}
                onRegistrarComanda={registrarComanda}
                onEntregarComanda={entregarComanda}
                onLiberar={liberarMesa}
            />

        </div>
    );
}

export default Mozo;
