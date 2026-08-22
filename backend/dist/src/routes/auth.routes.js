"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// Rutas públicas
router.post('/login', auth_controller_1.login);
router.post('/register', auth_controller_1.register);
// Rutas internas de administración de usuarios y roles
router.get('/me', auth_middleware_1.authenticate, auth_controller_1.getMe);
router.get('/usuarios', auth_middleware_1.authenticate, auth_controller_1.getUsuarios);
router.put('/usuarios/:id', auth_middleware_1.authenticate, auth_controller_1.updateUsuario);
router.patch('/usuarios/:id/rol', auth_middleware_1.authenticate, auth_controller_1.updateUsuarioRol);
router.delete('/usuarios/:id', auth_middleware_1.authenticate, auth_controller_1.deleteUsuario);
exports.default = router;
