import prisma from '../db';

export class CajasService {
  async getCajaActiva(usuario_id: number) {
    return await prisma.caja.findFirst({
      where: {
        usuario_id,
        fecha_cierre: null,
        eliminado: false,
      },
      include: {
        usuario: { select: { username: true } },
        ventas: {
          where: { eliminado: false },
          include: { pagos: true, detalles: true },
        },
      },
    });
  }

  async getAll() {
    return await prisma.caja.findMany({
      orderBy: { fecha_creacion: 'desc' },
      include: { usuario: { select: { username: true } } }
    });
  }

  async abrirCaja(usuario_id: number, monto_inicial: number) {
    if (monto_inicial === undefined || monto_inicial < 0) {
      throw new Error('El monto inicial debe ser un número mayor o igual a 0.');
    }

    const cajaAbierta = await prisma.caja.findFirst({
      where: { usuario_id, fecha_cierre: null, eliminado: false }
    });
    
    if (cajaAbierta) {
      throw new Error('Ya tienes una sesión de caja abierta activa.');
    }

    return await prisma.caja.create({
      data: {
        usuario_id,
        monto_inicial
      }
    });
  }

  async cerrarCaja(caja_id: number) {
    return await prisma.caja.update({
      where: { id: caja_id },
      data: { fecha_cierre: new Date() }
    });
  }
}
