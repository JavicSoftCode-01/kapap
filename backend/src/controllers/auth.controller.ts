import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middlewares/auth.middleware';
import { handleApiError } from '../utils/errorHandler';
import { AuthService } from '../services/auth.service';

const authService = new AuthService();

const registerSchema = z.object({
  username: z.string()
    .min(3, 'El usuario debe tener al menos 3 caracteres')
    .max(40, 'El usuario no puede superar los 40 caracteres')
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
    .max(40, 'El usuario no puede superar los 40 caracteres')
    .regex(/^[a-zA-Z0-9._]+$/, 'El usuario contiene caracteres no permitidos'),
  password: z.string()
    .min(1, 'La contraseña es requerida')
    .max(50, 'Longitud de contraseña no permitida')
});

export const register = async (req: Request, res: Response) => {
  try {
    const data = registerSchema.parse(req.body);
    const user = await authService.register(data);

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
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data);
    res.json({ data: result });
  } catch (err: any) {
    if (err.message?.includes('Credenciales incorrectas') || err.message?.includes('Tu cuenta está registrada')) {
      return res.status(401).json({ error: err.message });
    }
    handleApiError(err, req, res, 400);
  }
};

// Gestión de roles de usuarios internos (Admin)
export const getUsuarios = async (req: AuthRequest, res: Response) => {
  try {
    const usuarios = await authService.getUsuarios();
    res.json({ data: usuarios });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
};

export const updateUsuarioRol = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { rol } = req.body;

    const updated = await authService.updateUsuarioRol(Number(id), rol);
    
    // Si el usuario se modificó a sí mismo, generar nuevo token con su nuevo rol
    let newToken: string | undefined;
    if (req.user?.id === Number(id)) {
      newToken = authService.generateToken(updated);
    }

    res.json({ data: updated, token: newToken });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const updateUsuario = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { username, telefono } = req.body;

    const updated = await authService.updateUsuario(Number(id), { username, telefono });
    res.json({ data: updated });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const deleteUsuario = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await authService.deleteUsuario(Number(id));
    res.json({ message: 'Usuario eliminado correctamente' });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.id && req.user?.id !== 0) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    const result = await authService.getMe(req.user.id);
    res.json({ data: result });
  } catch (err: any) {
    handleApiError(err, req, res, 401);
  }
};

