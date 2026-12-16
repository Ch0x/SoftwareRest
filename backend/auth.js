
import jwt from "jsonwebtoken";

//Verificar autenticación
export const verificarToken = (req, res, next) => {
    try {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                mensaje: "No autorizado. Debes iniciar sesión."
            });
        }

        const token = authorization.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.usuario = {
            id: decoded.id,
            rol: decoded.rol
        };

        next();

    } catch (error) {
        return res.status(401).json({
            mensaje: "Token inválido o expirado."
        });
    }
};

//Verificar permisos según el rol
export const verificarRol = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (
            !req.usuario ||
            !rolesPermitidos.includes(req.usuario.rol)
        ) {
            return res.status(403).json({
                mensaje: "No tienes permisos para realizar esta acción."
            });
        }

        next();
    };
};
