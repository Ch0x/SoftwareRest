
import express from "express";
import mongoose from "mongoose";
import Mesa from "../models/Mesa.js";
import { verificarToken, verificarRol } from "../auth.js";

const router = express.Router();

// Obtener todas las mesas
router.get(
    "/",
    verificarToken,
    verificarRol("mozo"),
    async (req, res) => {
        try {
            const mesas = await Mesa.find()
                .populate("mozo", "nombre correo")
                .sort({ numero: 1 });

            res.json(mesas);

        } catch (error) {
            res.status(500).json({
                mensaje: "Error al obtener las mesas"
            });
        }
    }
);

// Ocupar una mesa
router.patch(
    "/:numero/ocupar",
    verificarToken,
    verificarRol("mozo"),
    async (req, res) => {
        try {
            const { clientes } = req.body;
            const numero = Number(req.params.numero);

            if (
                !Number.isInteger(clientes) ||
                clientes < 1
            ) {
                return res.status(400).json({
                    mensaje: "La cantidad de clientes debe ser un número entero mayor a cero"
                });
            }

            const mesa = await Mesa.findOne({ numero });

            if (!mesa) {
                return res.status(404).json({
                    mensaje: "Mesa no encontrada"
                });
            }

            if (mesa.estado === "Ocupada") {
                return res.status(400).json({
                    mensaje: "La mesa ya está ocupada"
                });
            }

            mesa.estado = "Ocupada";
            mesa.mozo = req.usuario.id;
            mesa.clientes = clientes;
            mesa.sesionId = new mongoose.Types.ObjectId().toString();

            await mesa.save();

            const mesaActualizada = await Mesa.findById(mesa._id)
                .populate("mozo", "nombre correo");

            const io = req.app.get("io");
            io.emit("mesasActualizadas", mesaActualizada);

            res.json({
                mensaje: "Mesa ocupada correctamente",
                mesa: mesaActualizada
            });

        } catch (error) {
            res.status(500).json({
                mensaje: "Error al ocupar la mesa"
            });
        }
    }
);

// Liberar una mesa
router.patch(
    "/:numero/liberar",
    verificarToken,
    verificarRol("mozo"),
    async (req, res) => {
        try {
            const numero = Number(req.params.numero);

            const mesa = await Mesa.findOne({ numero });

            if (mesa.estado === "Libre") {
                return res.status(400).json({
                    mensaje: "La mesa ya está libre"
                });
            }

            if (mesa.mozo.toString() !== req.usuario.id) {
                return res.status(403).json({
                    mensaje: "No puedes liberar una mesa que pertenece a otro mozo"
                });
            }

            mesa.estado = "Libre";
            mesa.mozo = null;
            mesa.clientes = 0;
            mesa.sesionId = null;

            await mesa.save();

            const mesaActualizada = await Mesa.findById(mesa._id)
                .populate("mozo", "nombre correo");

            const io = req.app.get("io");
            io.emit("mesasActualizadas", mesaActualizada);

            res.json({
                mensaje: "Mesa liberada correctamente",
                mesa: mesaActualizada
            });

        } catch (error) {
            res.status(500).json({
                mensaje: "Error al liberar la mesa"
            });
        }
    }
);

export default router;
