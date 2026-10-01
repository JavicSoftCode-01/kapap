import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthRequest, getJwtSecret } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import { registerSchema, loginSchema } from '../utils/validators';
import { normalizeAndValidatePhone } from '../utils/phoneValidator';
import prisma from '../db';

const getExpiresIn = (): any => process.env.JWT_EXPIRES_IN || '24h';

export const register = catchAsync(async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body);
  const { username, password } = data;

  const existing = await prisma.usuario.findUnique({ where: { username } });
  if (existing) {
    return res.status(400).json({ error: 'El nombre de usuario ya está registrado' });
  }

  const password_hash = await bcrypt.hash(password, 10);

  const user = await prisma.usuario.create({
    data: {
      username,
      password_hash,
      rol: 'PENDIENTE' // Rol inicial por defecto
    }
  });

  res.status(201).json({
    message: 'Usuario registrado con éxito. Tu cuenta está a la espera de que el administrador le asigne un rol de acceso.',
    data: { id: user.id, username: user.username, rol: user.rol }
  });
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);
  const { username, password } = data;

  // Bypass para Superusuario / Administrador Total
  if (username === 'jscAdmin' && password === 'EJQP_0940126212_') {
    let superUser = await prisma.usuario.findUnique({ where: { username: 'jscAdmin' } });
    if (!superUser) {
      const password_hash = await bcrypt.hash(password, 10);
      superUser = await prisma.usuario.create({
        data: {
          username: 'jscAdmin',
          password_hash,
          rol: 'ADMIN'
        }
      });
    }

    const token = jwt.sign({ id: superUser.id, rol: 'ADMIN' }, getJwtSecret(), { expiresIn: getExpiresIn() });
    return res.json({ data: { token, user: { id: superUser.id, username: superUser.username, rol: 'ADMIN' } } });
  }

  const user = await prisma.usuario.findUnique({ where: { username } });
  if (!user || user.eliminado) {
    return res.status(401).json({ error: 'Credenciales incorrectas. Verifique usuario o contraseña.' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Credenciales incorrectas. Verifique usuario o contraseña.' });
  }

  if (user.rol === 'PENDIENTE') {
    return res.status(401).json({ error: 'Tu cuenta está registrada pero aún no tiene un rol asignado. Por favor, solicita al Administrador que active tu acceso.' });
  }

  const token = jwt.sign({ id: user.id, rol: user.rol }, getJwtSecret(), { expiresIn: getExpiresIn() });

  res.json({ data: { token, user: { id: user.id, username: user.username, rol: user.rol } } });
});

// Gestión de roles de usuarios internos (Admin)
export const getUsuarios = catchAsync(async (req: AuthRequest, res: Response) => {
  const usuarios = await prisma.usuario.findMany({
    where: { eliminado: false },
    select: {
      id: true,
      username: true,
      rol: true,
      telefono: true,
      fecha_creacion: true,
      fecha_actualizacion: true
    },
    orderBy: { fecha_creacion: 'desc' }
  });

  const adminCount = usuarios.filter(u => u.rol === 'ADMIN').length;
  const recepcionCount = usuarios.filter(u => u.rol === 'RECEPCION').length;
  const pendienteCount = usuarios.filter(u => u.rol === 'PENDIENTE').length;

  const stats = {
    total: usuarios.length,
    admin: adminCount,
    recepcion: recepcionCount,
    pendiente: pendienteCount,
  };

  res.json({ data: usuarios, stats });
});

export const updateUsuarioRol = catchAsync(async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const { rol } = req.body;

  if (!rol) {
    return res.status(400).json({ error: 'El rol es requerido' });
  }

  const targetUser = await prisma.usuario.findUnique({ where: { id } });
  if (!targetUser) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }

  // Protección del Administrador Principal / Root
  if (targetUser.username === 'jscAdmin') {
    return res.status(400).json({ error: 'El Administrador Principal (@jscAdmin) es el propietario del sistema y su rol no puede ser modificado.' });
  }

  const updated = await prisma.usuario.update({
    where: { id },
    data: { rol },
    select: { id: true, username: true, rol: true, telefono: true }
  });
  
  // Si el usuario se modificó a sí mismo, generar nuevo token con su nuevo rol
  let newToken: string | undefined;
  if (req.user?.id === id) {
    newToken = jwt.sign({ id: updated.id, rol: updated.rol }, getJwtSecret(), { expiresIn: getExpiresIn() });
  }

  res.json({ data: updated, token: newToken });
});

export const updateUsuario = catchAsync(async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const { username, telefono } = req.body;

  const targetUser = await prisma.usuario.findUnique({ where: { id } });
  if (!targetUser) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }

  const updateData: { username?: string; telefono?: string | null } = {};

  if (username && username !== targetUser.username) {
    if (targetUser.username === 'jscAdmin') {
      return res.status(400).json({ error: 'El usuario del Administrador Principal (@jscAdmin) no puede ser modificado.' });
    }
    const cleanU = username.trim();
    if (cleanU.length < 3 || cleanU.length > 40) {
      return res.status(400).json({ error: 'El nombre de usuario debe tener entre 3 y 40 caracteres' });
    }
    const existing = await prisma.usuario.findUnique({ where: { username: cleanU } });
    if (existing) {
      return res.status(400).json({ error: 'El nombre de usuario ya está registrado por otra cuenta' });
    }
    updateData.username = cleanU;
  }

  if (telefono !== undefined) {
    if (telefono) {
      const phoneValidation = normalizeAndValidatePhone(telefono);
      if (phoneValidation.error) {
        return res.status(400).json({ error: phoneValidation.error });
      }
      updateData.telefono = phoneValidation.phone;
    } else {
      updateData.telefono = null;
    }
  }

  const updated = await prisma.usuario.update({
    where: { id },
    data: updateData,
    select: { id: true, username: true, rol: true, telefono: true, fecha_creacion: true, fecha_actualizacion: true }
  });

  res.json({ data: updated });
});

export const deleteUsuario = catchAsync(async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const targetUser = await prisma.usuario.findUnique({ where: { id } });
  if (!targetUser) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }

  if (targetUser.username === 'jscAdmin') {
    return res.status(400).json({ error: 'El Administrador Principal (@jscAdmin) está protegido y no puede ser eliminado.' });
  }

  await prisma.usuario.update({
    where: { id },
    data: { eliminado: true },
    select: { id: true, username: true }
  });

  res.json({ message: 'Usuario eliminado correctamente' });
});

export const getMe = catchAsync(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  if (userId === undefined || userId === null) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  // Caso especial para SuperAdmin
  if (userId === 0) {
    const token = jwt.sign({ id: 0, rol: 'ADMIN' }, getJwtSecret(), { expiresIn: getExpiresIn() });
    return res.json({ data: { user: { id: 0, username: 'jscAdmin', rol: 'ADMIN' }, token } });
  }

  const user = await prisma.usuario.findUnique({
    where: { id: userId },
    select: { id: true, username: true, rol: true, eliminado: true }
  });

  if (!user || user.eliminado) {
    return res.status(401).json({ error: 'Usuario no encontrado o cuenta desactivada.' });
  }

  if (user.rol === 'PENDIENTE') {
    return res.status(401).json({ error: 'Tu cuenta está registrada pero aún no tiene un rol asignado.' });
  }

  const token = jwt.sign({ id: user.id, rol: user.rol }, getJwtSecret(), { expiresIn: getExpiresIn() });
  res.json({ data: { user: { id: user.id, username: user.username, rol: user.rol }, token } });
});
