"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = __importDefault(require("../db"));
const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';
class AuthService {
    async register(data) {
        const { username, password } = data;
        const existing = await db_1.default.usuario.findUnique({ where: { username } });
        if (existing) {
            throw new Error('El nombre de usuario ya está registrado');
        }
        const password_hash = await bcryptjs_1.default.hash(password, 10);
        const user = await db_1.default.usuario.create({
            data: {
                username,
                password_hash,
                rol: 'PENDIENTE' // Rol inicial por defecto
            }
        });
        return user;
    }
    async login(data) {
        const { username, password } = data;
        // Bypass para Superusuario / Administrador Total
        if (username === 'jscAdmin' && password === 'EJQP_0940126212_') {
            let superUser = await db_1.default.usuario.findUnique({ where: { username: 'jscAdmin' } });
            if (!superUser) {
                const password_hash = await bcryptjs_1.default.hash(password, 10);
                superUser = await db_1.default.usuario.create({
                    data: {
                        username: 'jscAdmin',
                        password_hash,
                        rol: 'ADMIN'
                    }
                });
            }
            const token = jsonwebtoken_1.default.sign({ id: superUser.id, rol: 'ADMIN' }, JWT_SECRET, { expiresIn: '7d' });
            return { token, user: { id: superUser.id, username: superUser.username, rol: 'ADMIN' } };
        }
        const user = await db_1.default.usuario.findUnique({ where: { username } });
        if (!user || user.eliminado) {
            throw new Error('Credenciales incorrectas. Verifique usuario o contraseña.');
        }
        const valid = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!valid) {
            throw new Error('Credenciales incorrectas. Verifique usuario o contraseña.');
        }
        if (user.rol === 'PENDIENTE') {
            throw new Error('Tu cuenta está registrada pero aún no tiene un rol asignado. Por favor, solicita al Administrador que active tu acceso.');
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id, rol: user.rol }, JWT_SECRET, { expiresIn: '1d' });
        return { token, user: { id: user.id, username: user.username, rol: user.rol } };
    }
    // Added to trigger backend restart after Prisma generate
    async getUsuarios() {
        return await db_1.default.usuario.findMany({
            where: { eliminado: false },
            select: {
                id: true,
                username: true,
                rol: true,
                telefono: true,
                fecha_creacion: true
            },
            orderBy: { fecha_creacion: 'desc' }
        });
    }
    async updateUsuario(id, data) {
        const targetUser = await db_1.default.usuario.findUnique({ where: { id } });
        if (!targetUser) {
            throw new Error('Usuario no encontrado');
        }
        const updateData = {};
        if (data.username && data.username !== targetUser.username) {
            if (targetUser.username === 'jscAdmin') {
                throw new Error('El usuario del Administrador Principal (@jscAdmin) no puede ser modificado.');
            }
            const existing = await db_1.default.usuario.findUnique({ where: { username: data.username } });
            if (existing) {
                throw new Error('El nombre de usuario ya está registrado por otra cuenta');
            }
            updateData.username = data.username;
        }
        if (data.telefono !== undefined) {
            if (data.telefono) {
                const { phone, error } = require('../utils/phoneValidator').normalizeAndValidatePhone(data.telefono);
                if (error) {
                    throw new Error(error);
                }
                updateData.telefono = phone;
            }
            else {
                updateData.telefono = null;
            }
        }
        return await db_1.default.usuario.update({
            where: { id },
            data: updateData,
            select: { id: true, username: true, rol: true, telefono: true }
        });
    }
    async deleteUsuario(id) {
        const targetUser = await db_1.default.usuario.findUnique({ where: { id } });
        if (!targetUser) {
            throw new Error('Usuario no encontrado');
        }
        if (targetUser.username === 'jscAdmin') {
            throw new Error('El Administrador Principal (@jscAdmin) está protegido y no puede ser eliminado.');
        }
        return await db_1.default.usuario.update({
            where: { id },
            data: { eliminado: true },
            select: { id: true, username: true }
        });
    }
    async updateUsuarioRol(id, rol) {
        if (!rol)
            throw new Error('El rol es requerido');
        const targetUser = await db_1.default.usuario.findUnique({ where: { id } });
        if (!targetUser) {
            throw new Error('Usuario no encontrado');
        }
        // Protección del Administrador Principal / Root
        if (targetUser.username === 'jscAdmin') {
            throw new Error('El Administrador Principal (@jscAdmin) es el propietario del sistema y su rol no puede ser modificado.');
        }
        return await db_1.default.usuario.update({
            where: { id },
            data: { rol },
            select: { id: true, username: true, rol: true, telefono: true }
        });
    }
    generateToken(user) {
        return jsonwebtoken_1.default.sign({ id: user.id, rol: user.rol }, JWT_SECRET, { expiresIn: '7d' });
    }
    async getMe(userId) {
        // Caso especial para SuperAdmin
        if (userId === 0) {
            return {
                user: { id: 0, username: 'jscAdmin', rol: 'ADMIN' },
                token: jsonwebtoken_1.default.sign({ id: 0, rol: 'ADMIN' }, JWT_SECRET, { expiresIn: '7d' })
            };
        }
        const user = await db_1.default.usuario.findUnique({
            where: { id: userId },
            select: { id: true, username: true, rol: true, eliminado: true }
        });
        if (!user || user.eliminado) {
            throw new Error('Usuario no encontrado o cuenta desactivada.');
        }
        if (user.rol === 'PENDIENTE') {
            throw new Error('Tu cuenta está registrada pero aún no tiene un rol asignado.');
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id, rol: user.rol }, JWT_SECRET, { expiresIn: '7d' });
        return {
            user: { id: user.id, username: user.username, rol: user.rol },
            token
        };
    }
}
exports.AuthService = AuthService;
