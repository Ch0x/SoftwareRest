
import mongoose from "mongoose";

const pedidoSchema = new mongoose.Schema({
    mesa: {
        type: Number,
        required: true,
        min: 1,
        max: 10
    },
    sesionId: {
        type: String,
        required: true
    },
    mozo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario",
        required: true
    },
    platos: [
        {
            nombre: {
                type: String,
                required: true
            },
            cantidad: {
                type: Number,
                required: true,
                min: 1
            }
        }
    ],
    estado: {
        type: String,
        enum: [
            "Pendiente",
            "En preparación",
            "Listo para servir",
            "Entregado"
        ],
        default: "Pendiente"
    },
    fecha: {
        type: Date,
        default: Date.now
    }
});

const Pedido = mongoose.model("Pedido", pedidoSchema);

export default Pedido;
