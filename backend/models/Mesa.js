
import mongoose from "mongoose";

const mesaSchema = new mongoose.Schema({
    numero: {
        type: Number,
        required: true,
        unique: true,
        min: 1,
        max: 10
    },
    estado: {
        type: String,
        enum: ["Libre", "Ocupada"],
        default: "Libre"
    },
    mozo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario",
        default: null
    },
    clientes: {
        type: Number,
        default: 0,
        min: 0
    },
    sesionId: {
        type: String,
        default: null
    }
});

const Mesa = mongoose.model("Mesa", mesaSchema);

export default Mesa;
