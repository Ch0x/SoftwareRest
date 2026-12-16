
import { useState, useEffect } from "react";
import api from "../../services/api";
import { socket } from "../../services/socket";
import "./Cocinero.css";

function Cocinero() {
    const [pedidos, setPedidos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    // Obtener pedidos registrados
    const obtenerPedidos = async () => {
        try {
            const respuesta = await api.get("/pedidos");
            setPedidos(respuesta.data);
        } catch (error) {
            setError("No se pudieron cargar los pedidos");
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        obtenerPedidos();

        const recibirPedido = (pedido) => {
            setPedidos((anteriores) => [pedido, ...anteriores]);
        };

        const actualizarPedido = (pedidoActualizado) => {
            setPedidos((anteriores) =>
                anteriores.map((pedido) =>
                    pedido._id === pedidoActualizado._id
                        ? pedidoActualizado
                        : pedido
                )
            );
        };

        socket.on("nuevoPedido", recibirPedido);
        socket.on("pedidoActualizado", actualizarPedido);

        return () => {
            socket.off("nuevoPedido", recibirPedido);
            socket.off("pedidoActualizado", actualizarPedido);
        };
    }, []);

    // Cambiar estado del pedido
    const cambiarEstado = async (id, estado) => {
        try {
            const respuesta = await api.patch(
                `/pedidos/${id}/estado`,
                { estado }
            );

            setPedidos((anteriores) =>
                anteriores.map((pedido) =>
                    pedido._id === id
                        ? respuesta.data.pedido
                        : pedido
                )
            );
        } catch (error) {
            alert("No se pudo actualizar el pedido");
        }
    };

    // Separar pedidos por estado
    const pendientes = pedidos.filter(
        (pedido) => pedido.estado === "Pendiente"
    );

    const enPreparacion = pedidos.filter(
        (pedido) => pedido.estado === "En preparación"
    );

    const listos = pedidos.filter(
        (pedido) => pedido.estado === "Listo para servir"
    );

    // Tarjeta reutilizable
    const renderPedidos = (lista) => {
        if (lista.length === 0) {
            return <p className="sin-pedidos">No hay comandas.</p>;
        }

        return lista.map((pedido) => (
            <div className="pedido-card" key={pedido._id}>
                <h3>Mesa {pedido.mesa}</h3>

                <p>
                    <strong>Mozo:</strong>{" "}
                    {pedido.mozo?.nombre || "No disponible"}
                </p>

                <h4>Platos:</h4>

                <ul>
                    {pedido.platos.map((plato, index) => (
                        <li key={index}>
                            {plato.cantidad} x {plato.nombre}
                        </li>
                    ))}
                </ul>

                {pedido.estado === "Pendiente" && (
                    <button
                        onClick={() =>
                            cambiarEstado(pedido._id, "En preparación")
                        }
                    >
                        Preparar pedido
                    </button>
                )}

                {pedido.estado === "En preparación" && (
                    <button
                        onClick={() =>
                            cambiarEstado(pedido._id, "Listo para servir")
                        }
                    >
                        Marcar como listo
                    </button>
                )}

                {pedido.estado === "Listo para servir" && (
                    <div className="pedido-listo">
                        ¡Listo para servir!
                    </div>
                )}
            </div>
        ));
    };

    if (cargando) {
        return <p>Cargando pedidos...</p>;
    }

    return (
        <div className="cocinero-container">
            <h2>Panel de cocina</h2>
            <p>Gestión de pedidos del restaurante</p>

            {error && <p>{error}</p>}

            <div className="cocina-columnas">

                <section className="cocina-columna">
                    <div className="columna-header pendiente-header">
                        <h3>Pendientes</h3>
                        <span>{pendientes.length}</span>
                    </div>

                    {renderPedidos(pendientes)}
                </section>

                <section className="cocina-columna">
                    <div className="columna-header preparacion-header">
                        <h3>En preparación</h3>
                        <span>{enPreparacion.length}</span>
                    </div>

                    {renderPedidos(enPreparacion)}
                </section>

                <section className="cocina-columna">
                    <div className="columna-header listo-header">
                        <h3>Listos para servir</h3>
                        <span>{listos.length}</span>
                    </div>

                    {renderPedidos(listos)}
                </section>

            </div>
        </div>
    );
}

export default Cocinero;
