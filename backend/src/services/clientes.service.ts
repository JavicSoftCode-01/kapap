import prisma from '../db';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';

export class ClienteService {
  async getAll() {
    return await prisma.cliente.findMany({
      where: { eliminado: false },
      include: {
        membresias: {
          where: { eliminado: false },
          include: {
            plan: {
              include: { servicio: true }
            },
            horario: true
          },
          orderBy: { fecha_creacion: 'desc' }
        },
        _count: {
          select: { ventas: { where: { eliminado: false } } }
        }
      },
      orderBy: { fecha_creacion: 'desc' }
    });
  }

  async create(data: { nombre: string; cedula: string; telefono: string }) {
    if (!data.nombre || !data.cedula || !data.telefono) {
      throw new Error('Nombre, cédula y teléfono son campos obligatorios.');
    }
    if (!validateNombreCompleto(data.nombre)) {
      throw new Error('El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).');
    }
    if (!validateCedulaEcuador(data.cedula)) {
      throw new Error('La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.');
    }
    return await prisma.cliente.create({
      data: {
        nombre: data.nombre.trim(),
        cedula: data.cedula.trim(),
        telefono: data.telefono.trim(),
      },
      include: {
        membresias: {
          include: { plan: { include: { servicio: true } }, horario: true }
        }
      }
    });
  }

  async update(id: number, data: { nombre?: string; cedula?: string; telefono?: string }) {
    if (data.nombre && !validateNombreCompleto(data.nombre)) {
      throw new Error('El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).');
    }
    if (data.cedula && !validateCedulaEcuador(data.cedula)) {
      throw new Error('La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.');
    }
    return await prisma.cliente.update({
      where: { id },
      data: {
        ...(data.nombre ? { nombre: data.nombre.trim() } : {}),
        ...(data.cedula ? { cedula: data.cedula.trim() } : {}),
        ...(data.telefono ? { telefono: data.telefono.trim() } : {}),
      },
      include: {
        membresias: {
          include: { plan: { include: { servicio: true } }, horario: true }
        }
      }
    });
  }

  async assignMembresia(
    cliente_id: number,
    plan_id: number,
    horario_id?: number,
    fecha_inicio?: string,
    meses_duracion?: number
  ) {
    if (!plan_id) {
      throw new Error('Debes seleccionar un plan de membresía.');
    }

    const start = fecha_inicio ? new Date(fecha_inicio) : new Date();
    const end = new Date(start);
    const duracionMeses = Number(meses_duracion) || 1;
    end.setMonth(end.getMonth() + duracionMeses);

    return await prisma.membresia.create({
      data: {
        cliente_id,
        plan_id: Number(plan_id),
        horario_id: horario_id ? Number(horario_id) : null,
        fecha_inicio: start,
        fecha_fin: end,
        estado: 'ACTIVA',
      },
      include: {
        plan: { include: { servicio: true } },
        horario: true,
      }
    });
  }

  async updateMembresiaStatus(membresiaId: number, estado: string) {
    return await prisma.membresia.update({
      where: { id: membresiaId },
      data: { estado },
      include: { plan: { include: { servicio: true } }, horario: true }
    });
  }
}
