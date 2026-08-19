import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../db';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

const registerSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
  rol: z.string().min(2)
});

const loginSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6)
});

export const register = async (req: Request, res: Response) => {
  try {
    const { username, password, rol } = registerSchema.parse(req.body);

    const existing = await prisma.usuario.findUnique({ where: { username } });
    if (existing) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const user = await prisma.usuario.create({
      data: {
        username,
        password_hash,
        rol
      }
    });

    const token = jwt.sign({ id: user.id, rol: user.rol }, JWT_SECRET, { expiresIn: '1d' });

    res.json({ data: { token, user: { id: user.id, username: user.username, rol: user.rol } } });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Error registering user' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { username, password } = loginSchema.parse(req.body);

    const user = await prisma.usuario.findUnique({ where: { username } });
    if (!user || user.eliminado) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, rol: user.rol }, JWT_SECRET, { expiresIn: '1d' });

    res.json({ data: { token, user: { id: user.id, username: user.username, rol: user.rol } } });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Error logging in' });
  }
};
