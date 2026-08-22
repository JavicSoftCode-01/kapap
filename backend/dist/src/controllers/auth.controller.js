"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.deleteUsuario = exports.updateUsuario = exports.updateUsuarioRol = exports.getUsuarios = exports.login = exports.register = void 0;
const zod_1 = require("zod");
const errorHandler_1 = require("../utils/errorHandler");
const auth_service_1 = require("../services/auth.service");
const authService = new auth_service_1.AuthService();
const registerSchema = zod_1.z.object({
    username: zod_1.z.string()
        .min(3, 'El usuario debe tener al menos 3 caracteres')
        .max(20, 'El usuario no puede superar los 20 caracteres')
        .regex(/^[a-zA-Z0-9._]+$/, 'El usuario solo puede contener letras, números, punto (.) y guion bajo (_)')
        .refine((u) => !/^[._]|[._]$/.test(u), 'No puede iniciar ni terminar con punto o guion bajo')
        .refine((u) => !/[._]{2,}/.test(u), 'No puede tener puntos o guiones bajos consecutivos'),
    password: zod_1.z.string()
        .min(8, 'La contraseña debe tener al menos 8 caracteres')
        .max(20, 'La contraseña no puede superar los 20 caracteres')
        .regex(/[A-Z]/, 'La contraseña debe tener al menos una letra mayúscula')
        .regex(/[a-z]/, 'La contraseña debe tener al menos una letra minúscula')
        .regex(/[0-9]/, 'La contraseña debe tener al menos un número'),
});
const loginSchema = zod_1.z.object({
    username: zod_1.z.string()
        .min(3, 'El usuario debe tener al menos 3 caracteres')
        .max(20, 'El usuario no puede superar los 20 caracteres')
        .regex(/^[a-zA-Z0-9._]+$/, 'El usuario contiene caracteres no permitidos'),
    password: zod_1.z.string()
        .min(1, 'La contraseña es requerida')
        .max(50, 'Longitud de contraseña no permitida')
});
const register = async (req, res) => {
    try {
        const data = registerSchema.parse(req.body);
        const user = await authService.register(data);
        res.status(201).json({
            message: 'Usuario registrado con éxito. Tu cuenta está a la espera de que el administrador le asigne un rol de acceso.',
            data: { id: user.id, username: user.username, rol: user.rol }
        });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.register = register;
const login = async (req, res) => {
    try {
        const data = loginSchema.parse(req.body);
        const result = await authService.login(data);
        res.json({ data: result });
    }
    catch (err) {
        if (err.message?.includes('Credenciales incorrectas') || err.message?.includes('Tu cuenta está registrada')) {
            return res.status(401).json({ error: err.message });
        }
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.login = login;
// Gestión de roles de usuarios internos (Admin)
const getUsuarios = async (req, res) => {
    try {
        const usuarios = await authService.getUsuarios();
        res.json({ data: usuarios });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
};
exports.getUsuarios = getUsuarios;
const updateUsuarioRol = async (req, res) => {
    try {
        const { id } = req.params;
        const { rol } = req.body;
        const updated = await authService.updateUsuarioRol(Number(id), rol);
        // Si el usuario se modificó a sí mismo, generar nuevo token con su nuevo rol
        let newToken;
        if (req.user?.id === Number(id)) {
            newToken = authService.generateToken(updated);
        }
        res.json({ data: updated, token: newToken });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.updateUsuarioRol = updateUsuarioRol;
const updateUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { username, telefono } = req.body;
        const updated = await authService.updateUsuario(Number(id), { username, telefono });
        res.json({ data: updated });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.updateUsuario = updateUsuario;
const deleteUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        await authService.deleteUsuario(Number(id));
        res.json({ message: 'Usuario eliminado correctamente' });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.deleteUsuario = deleteUsuario;
const getMe = async (req, res) => {
    try {
        if (!req.user?.id && req.user?.id !== 0) {
            return res.status(401).json({ error: 'No autenticado' });
        }
        const result = await authService.getMe(req.user.id);
        res.json({ data: result });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 401);
    }
};
exports.getMe = getMe;
