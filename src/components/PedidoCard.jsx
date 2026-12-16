
function PedidoCard({ comanda, onEntregar }) {
    return (
        <div className="comanda-card">
            <div className="comanda-header">
                <strong>
                    Comanda #{comanda._id.slice(-5)}
                </strong>

                <span className={`comanda-estado estado-${comanda.estado
                    .toLowerCase()
                    .replaceAll(" ", "-")}`}>
                    {comanda.estado}
                </span>
            </div>

            <p>
                <strong>Mozo:</strong>{" "}
                {comanda.mozo?.nombre || "Sin asignar"}
            </p>

            <div className="comanda-platos">
                {comanda.platos.map((plato, index) => (
                    <p key={index}>
                        {plato.cantidad}x {plato.nombre}
                    </p>
                ))}
            </div>

            {comanda.estado !== "Entregado" && (
                <button
                    className="btn-entregado"
                    onClick={() => onEntregar(comanda._id)}
                >
                    Marcar como entregado
                </button>
            )}
        </div>
    );
}

export default PedidoCard;
