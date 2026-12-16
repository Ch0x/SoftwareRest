
import express from "express";
import mongoose from "mongoose";
import Pedido from "../models/Pedido.js";
import Mesa from "../models/Mesa.js";
import { verificarToken, verificarRol } from "../auth.js";

const router = express.Router();

// REGISTRAR NUEVA COMANDA
router.post(
    "/",
    verificarToken,
    verificarRol("mozo"),
    async (req, res) => {
        try {
            const { mesa, platos } = req.body || {};
            const mozo = req.usuario.id;

            const numeroMesa = Number(mesa);

            if (
                !Number.isInteger(numeroMesa) ||
                numeroMesa < 1 ||
                numeroMesa > 10
            ) {
                return res.status(400).json({
                    mensaje: "El número de mesa debe estar entre 1 y 10"
                });
            }

            if (!Array.isArray(platos) || platos.length === 0) {
                return res.status(400).json({
                    mensaje: "Debes agregar al menos un plato"
                });
            }

            const platosValidados = [];

            for (const plato of platos) {
                if (
                    !plato ||
                    typeof plato.nombre !== "string" ||
                    !plato.nombre.trim()
                ) {
                    return res.status(400).json({
                        mensaje: "Todos los platos deben tener un nombre válido"
                    });
                }

                if (plato.nombre.trim().length > 80) {
                    return res.status(400).json({
                        mensaje: "El nombre del plato no puede superar los 80 caracteres"
                    });
                }

                if (
                    !Number.isInteger(plato.cantidad) ||
                    plato.cantidad < 1 ||
                    plato.cantidad > 99
                ) {
                    return res.status(400).json({
                        mensaje: `La cantidad de ${plato.nombre} debe ser un número entero entre 1 y 99`
                    });
                }

                platosValidados.push({
                    nombre: plato.nombre.trim(),
                    cantidad: plato.cantidad
                });
            }

            const mesaActual = await Mesa.findOne({
                numero: numeroMesa
            });

            if (!mesaActual || mesaActual.estado !== "Ocupada") {
                return res.status(400).json({
                    mensaje: "La mesa debe estar ocupada para registrar una comanda"
                });
            }

            if (
                !mesaActual.mozo ||
                mesaActual.mozo.toString() !== mozo
            ) {
                return res.status(403).json({
                    mensaje: "Esta mesa pertenece a otro mozo"
                });
            }

            if (!mesaActual.sesionId) {
                return res.status(400).json({
                    mensaje: "La mesa no tiene una sesión activa"
                });
            }

            const nuevaComanda = new Pedido({
                mesa: numeroMesa,
                sesionId: mesaActual.sesionId,
                mozo,
                platos: platosValidados
            });

            await nuevaComanda.save();
            await nuevaComanda.populate("mozo", "nombre correo");

            const io = req.app.get("io");

            if (io) {
                io.to("cocina").emit("nuevoPedido", nuevaComanda);
            }

            res.status(201).json({
                mensaje: "Comanda registrada correctamente",
                pedido: nuevaComanda
            });

        } catch (error) {
            res.status(500).json({
                mensaje: "Error al registrar la comanda",
                error: error.message
            });
        }
    }
);

// LISTAR TODAS LAS COMANDAS (SOLO COCINERO)
router.get(
    "/",
    verificarToken,
    verificarRol("cocinero"),
    async (req, res) => {
        try {
            const pedidos = await Pedido.find()
                .populate("mozo", "nombre correo")
                .sort({ fecha: -1 });

            res.json(pedidos);

        } catch (error) {
            res.status(500).json({
                mensaje: "Error al obtener las comandas"
            });
        }
    }
);

// CONSULTAR COMANDAS DE UNA SESIÓN (SOLO SU MOZO)
router.get(
    "/mesa/:numero",
    verificarToken,
    verificarRol("mozo"),
    async (req, res) => {
        try {
            const numeroMesa = Number(req.params.numero);
            const { sesionId } = req.query;

            if (
                !Number.isInteger(numeroMesa) ||
                numeroMesa < 1 ||
                numeroMesa > 10
            ) {
                return res.status(400).json({
                    mensaje: "El número de mesa no es válido"
                });
            }

            if (!sesionId || typeof sesionId !== "string") {
                return res.status(400).json({
                    mensaje: "Debes indicar el identificador de sesión"
                });
            }

            const mesaActual = await Mesa.findOne({
                numero: numeroMesa
            });

            if (
                !mesaActual ||
                mesaActual.estado !== "Ocupada" ||
                mesaActual.mozo.toString() !== req.usuario.id ||
                mesaActual.sesionId !== sesionId
            ) {
                return res.status(403).json({
                    mensaje: "No tienes acceso a esta sesión de mesa"
                });
            }

            const pedidos = await Pedido.find({
                mesa: numeroMesa,
                sesionId,
                mozo: req.usuario.id
            })
                .populate("mozo", "nombre correo")
                .sort({ fecha: -1 });

            res.json(pedidos);

        } catch (error) {
            res.status(500).json({
                mensaje: "Error al obtener las comandas de la mesa"
            });
        }
    }
);

// ACTUALIZAR ESTADO
router.patch(
    "/:id/estado",
    verificarToken,
    verificarRol("mozo", "cocinero"),
    async (req, res) => {
        try {
            const { estado } = req.body || {};
            const { id } = req.params;

            if (!mongoose.isValidObjectId(id)) {
                return res.status(400).json({
                    mensaje: "El identificador de la comanda no es válido"
                });
            }

            const estadosPermitidos = [
                "Pendiente",
                "En preparación",
                "Listo para servir",
                "Entregado"
            ];

            if (!estadosPermitidos.includes(estado)) {
                return res.status(400).json({
                    mensaje: "El estado solicitado no es válido"
                });
            }

            const pedido = await Pedido.findById(id);

            if (!pedido) {
                return res.status(404).json({
                    mensaje: "Comanda no encontrada"
                });
            }

            // Permisos según el rol
            if (req.usuario.rol === "cocinero") {
                if (estado === "Entregado") {
                    return res.status(403).json({
                        mensaje: "El cocinero no puede marcar comandas como entregadas"
                    });
                }
            }

            if (req.usuario.rol === "mozo") {
                if (estado !== "Entregado") {
                    return res.status(403).json({
                        mensaje: "El mozo solamente puede marcar comandas como entregadas"
                    });
                }

                if (pedido.mozo.toString() !== req.usuario.id) {
                    return res.status(403).json({
                        mensaje: "No puedes entregar comandas de otro mozo"
                    });
                }
            }

            const transiciones = {
                "Pendiente": ["En preparación"],
                "En preparación": ["Listo para servir"],
                "Listo para servir": ["Entregado"],
                "Entregado": []
            };

            if (!transiciones[pedido.estado].includes(estado)) {
                return res.status(400).json({
                    mensaje: `No se puede cambiar de ${pedido.estado} a ${estado}`
                });
            }

            pedido.estado = estado;

            await pedido.save();
            await pedido.populate("mozo", "nombre correo");

            const io = req.app.get("io");

            if (io) {
                io.to("cocina").emit("pedidoActualizado", pedido);

                io.to(`mozo:${pedido.mozo._id}`).emit(
                    "pedidoActualizado",
                    pedido
                );

                if (estado === "Listo para servir") {
                    io.to(`mozo:${pedido.mozo._id}`).emit(
                        "pedidoListo",
                        pedido
                    );
                }
            }

            res.json({
                mensaje: "Estado actualizado correctamente",
                pedido
            });

        } catch (error) {
            res.status(500).json({
                mensaje: "Error al actualizar el estado",
                error: error.message
            });
        }
    }
);

export default router;
