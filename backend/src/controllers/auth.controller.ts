import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../db';
import { AuthRequest } from '../middlewares/auth.middleware';
import { handleApiError } from '../utils/errorHandler';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

// Regex de usuario: solo letras, números, punto y guion bajo. Sin iniciar/terminar con ellos ni repetirlos.
const usernameRegex = /^[a-zA-Z0-9][a-zA-Z0-9._]{1,18}[a-zA-Z0-9]$/;

const registerSchema = z.object({
  username: z.string()
    .min(3, 'El usuario debe tener al menos 3 caracteres')
    .max(20, 'El usuario no puede superar los 20 caracteres')
    .regex(/^[a-zA-Z0-9._]+$/, 'El usuario solo puede contener letras, números, punto (.) y guion bajo (_)')
    .refine((u) => !/^[._]|[._]$/.test(u), 'No puede iniciar ni terminar con punto o guion bajo')
    .refine((u) => !/[._]{2,}/.test(u), 'No puede tener puntos o guiones bajos consecutivos'),
  password: z.string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(20, 'La contraseña no puede superar los 20 caracteres')
    .regex(/[A-Z]/, 'La contraseña debe tener al menos una letra mayúscula')
    .regex(/[a-z]/, 'La contraseña debe tener al menos una letra minúscula')
    .regex(/[0-9]/, 'La contraseña debe tener al menos un número'),
});

const loginSchema = z.object({
  username: z.string()
    .min(3, 'El usuario debe tener al menos 3 caracteres')
    .max(20, 'El usuario no puede superar los 20 caracteres')
    .regex(/^[a-zA-Z0-9._]+$/, 'El usuario contiene caracteres no permitidos'),
  password: z.string()
    .min(1, 'La contraseña es requerida')
    .max(50, 'Longitud de contraseña no permitida')
});

export const register = async (req: Request, res: Response) => {
  try {
    const { username, password } = registerSchema.parse(req.body);

    const existing = await prisma.usuario.findUnique({ where: { username } });
    if (existing) {
      return res.status(400).json({ error: 'El nombre de usuario ya está registrado' });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const user = await prisma.usuario.create({
      data: {
        username,
        password_hash,
        rol: 'PENDIENTE' // Rol inicial por defecto, requiere aprobación del administrador
      }
    });

    res.status(201).json({
      message: 'Usuario registrado con éxito. Tu cuenta está a la espera de que el administrador le asigne un rol de acceso.',
      data: { id: user.id, username: user.username, rol: user.rol }
    });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { username, password } = loginSchema.parse(req.body);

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

      const token = jwt.sign({ id: superUser.id, rol: 'ADMIN' }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({
        data: {
          token,
          user: { id: superUser.id, username: superUser.username, rol: 'ADMIN' }
        }
      });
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
      return res.status(403).json({
        error: 'Tu cuenta está registrada pero aún no tiene un rol asignado. Por favor, solicita al Administrador que active tu acceso.'
      });
    }

    const token = jwt.sign({ id: user.id, rol: user.rol }, JWT_SECRET, { expiresIn: '1d' });

    res.json({ data: { token, user: { id: user.id, username: user.username, rol: user.rol } } });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

// Gestión de roles de usuarios internos (Admin)
export const getUsuarios = async (req: AuthRequest, res: Response) => {
  try {
    const usuarios = await prisma.usuario.findMany({
      where: { eliminado: false },
      select: {
        id: true,
        username: true,
        rol: true,
        fecha_creacion: true
      },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data: usuarios });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
};

export const updateUsuarioRol = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { rol } = req.body;

    if (!rol) return res.status(400).json({ error: 'El rol es requerido' });

    const updated = await prisma.usuario.update({
      where: { id: Number(id) },
      data: { rol },
      select: { id: true, username: true, rol: true }
    });

    res.json({ data: updated });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};
