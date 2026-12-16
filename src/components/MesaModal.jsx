
import PedidoCard from "./PedidoCard";

function MesaModal({
    mesa,
    clientes,
    setClientes,
    platos,
    mensaje,
    comandas,
    esMiMesa,
    cargando,
    onCerrar,
    onOcupar,
    onAgregarPlato,
    onModificarPlato,
    onEliminarPlato,
    onRegistrarComanda,
    onEntregarComanda,
    onLiberar
}) {
    if (!mesa) return null;

    return (
        <div
            className="modal-overlay"
            onClick={onCerrar}
        >
            <div
                className="modal-mesa"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-header">
                    <div>
                        <h2>Mesa {mesa.numero}</h2>
                        <p>Estado: {mesa.estado}</p>
                    </div>

                    <button
                        className="modal-cerrar"
                        onClick={onCerrar}
                    >
                        ×
                    </button>
                </div>

                {mensaje && (
                    <p className="modal-mensaje">{mensaje}</p>
                )}

                {/* MESA LIBRE */}
                {mesa.estado === "Libre" && (
                    <div className="modal-seccion">
                        <h3>Ocupar mesa</h3>

                        <label>Cantidad de clientes</label>

                        <input
                            type="number"
                            min="1"
                            value={clientes}
                            onChange={(e) => setClientes(e.target.value)}
                        />

                        <button
                            className="btn-principal"
                            onClick={onOcupar}
                            disabled={cargando}
                        >
                            {cargando ? "Procesando..." : "Ocupar mesa"}
                        </button>
                    </div>
                )}

                {/* MESA OCUPADA */}
                {mesa.estado === "Ocupada" && (
                    <>
                        <div className="modal-seccion">
                            <h3>Información de la mesa</h3>

                            <p>
                                <strong>Mozo:</strong>{" "}
                                {mesa.mozo?.nombre || "Sin asignar"}
                            </p>

                            <p>
                                <strong>Clientes:</strong> {mesa.clientes}
                            </p>
                        </div>

                        {/* COMANDAS */}
                        <div className="modal-seccion">
                            <h3>Comandas actuales</h3>

                            {comandas.length === 0 ? (
                                <p>
                                    Todavía no hay comandas registradas.
                                </p>
                            ) : (
                                comandas.map((comanda) => (
                                    <PedidoCard
                                        key={comanda._id}
                                        comanda={comanda}
                                        onEntregar={onEntregarComanda}
                                    />
                                ))
                            )}
                        </div>

                        {/* NUEVA COMANDA */}
                        {esMiMesa && (
                            <div className="modal-seccion">
                                <h3>Registrar nueva comanda</h3>

                                {platos.map((plato, index) => (
                                    <div
                                        className="plato-formulario"
                                        key={index}
                                    >
                                        <input
                                            type="text"
                                            placeholder="Nombre del plato"
                                            value={plato.nombre}
                                            onChange={(e) =>
                                                onModificarPlato(
                                                    index,
                                                    "nombre",
                                                    e.target.value
                                                )
                                            }
                                        />

                                        <input
                                            type="number"
                                            min="1"
                                            value={plato.cantidad}
                                            onChange={(e) =>
                                                onModificarPlato(
                                                    index,
                                                    "cantidad",
                                                    e.target.value
                                                )
                                            }
                                        />

                                        <button
                                            className="btn-eliminar"
                                            onClick={() =>
                                                onEliminarPlato(index)
                                            }
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}

                                <button
                                    className="btn-secundario"
                                    onClick={onAgregarPlato}
                                >
                                    + Agregar plato
                                </button>

                                <button
                                    className="btn-principal"
                                    onClick={onRegistrarComanda}
                                    disabled={cargando}
                                >
                                    {cargando
                                        ? "Procesando..."
                                        : "Registrar comanda"}
                                </button>
                            </div>
                        )}

                        {!esMiMesa && (
                            <p>
                                Esta mesa está asignada a otro mozo.
                            </p>
                        )}

                        {esMiMesa && (
                            <button
                                className="btn-liberar"
                                onClick={onLiberar}
                                disabled={cargando}
                            >
                                Liberar mesa
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default MesaModal;
