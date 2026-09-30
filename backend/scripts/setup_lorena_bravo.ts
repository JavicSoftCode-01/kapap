import prisma from '../src/db';
import { Prisma } from '@prisma/client';

async function main() {
  console.log('🔄 Configurando caso de prueba oficial para Lorena Bravo Gaibor...');

  // 1. Buscar a Lorena Bravo Gaibor por cédula
  let lorena = await prisma.empleado.findUnique({
    where: { cedula: '2012962987' },
  });

  if (!lorena) {
    lorena = await prisma.empleado.findFirst({
      where: { nombre: { contains: 'LORENA BRAVO', mode: 'insensitive' } },
    });
  }

  if (!lorena) {
    console.error('❌ No se encontró a Lorena Bravo Gaibor en la base de datos.');
    process.exit(1);
  }

  console.log(`👤 Empleado encontrado: ID ${lorena.id} - ${lorena.nombre}`);

  // 2. Actualizar datos base del contrato
  const fechaInicio = new Date('2026-09-01T08:00:00Z');
  lorena = await prisma.empleado.update({
    where: { id: lorena.id },
    data: {
      salario_base: new Prisma.Decimal('400.00'), // $400 mensual ($100 semanal)
      frecuencia_pago: 'SEMANAL',
      fecha_inicio_labores: fechaInicio,
      estado: true,
      eliminado: false,
    },
  });
  console.log(`✅ Contrato actualizado: Sueldo $400.00, Frecuencia SEMANAL, Inicio 2026-09-01`);

  // 3. Limpiar asistencias y nóminas previas de Lorena
  await prisma.pagoEmpleado.deleteMany({
    where: { empleado_id: lorena.id },
  });
  await prisma.asistencia.deleteMany({
    where: { empleado_id: lorena.id },
  });
  console.log(`🧹 Historial previo de pagos y asistencia limpiado para ID ${lorena.id}.`);

  // 4. Crear Asistencia para las primeras 3 semanas (01 Sep al 21 Sep)
  // De Lunes a Viernes, 9 horas diarias (07:00 a 16:00)
  const slotsRegular = [
    '07:00 - 08:00', '08:00 - 09:00', '09:00 - 10:00', '10:00 - 11:00',
    '11:00 - 12:00', '12:00 - 13:00', '13:00 - 14:00', '14:00 - 15:00', '15:00 - 16:00'
  ];

  let asisCount = 0;
  // Del 1 al 21 de Septiembre 2026
  for (let day = 1; day <= 21; day++) {
    const d = new Date(Date.UTC(2026, 8, day, 12, 0, 0)); // Septiembre es mes 8 (0-indexed)
    const dow = d.getUTCDay(); // 0=Domingo, 6=Sábado

    if (dow >= 1 && dow <= 5) { // Lunes a Viernes
      const dateStr = `2026-09-${String(day).padStart(2, '0')}`;
      await prisma.asistencia.create({
        data: {
          empleado_id: lorena.id,
          fecha: new Date(`${dateStr}T12:00:00Z`),
          hora_entrada: '07:00',
          hora_salida: '16:00',
          horas_trabajadas: new Prisma.Decimal('9.00'),
          detalles_horas: JSON.stringify(slotsRegular),
          observacion: `Jornada regular 9h ${dateStr}`,
        },
      });
      asisCount++;
    }
  }
  console.log(`✅ ${asisCount} registros de asistencia creados para Semanas 1 a 3.`);

  // 5. Crear 3 Pagos Semanales de $100.00 cada uno, todos PAGADOS (Saldo $0.00)
  const semanasData = [
    {
      periodo: 'Semana 36 (01/09 - 07/09/2026)',
      fecha_inicio: new Date('2026-09-01T00:00:00Z'),
      fecha_fin: new Date('2026-09-07T23:59:59Z'),
      fecha_pago: new Date('2026-09-07T18:00:00Z'),
      ref: 'NOM-SEM-202636-LORENA',
    },
    {
      periodo: 'Semana 37 (08/09 - 14/09/2026)',
      fecha_inicio: new Date('2026-09-08T00:00:00Z'),
      fecha_fin: new Date('2026-09-14T23:59:59Z'),
      fecha_pago: new Date('2026-09-14T18:00:00Z'),
      ref: 'NOM-SEM-202637-LORENA',
    },
    {
      periodo: 'Semana 38 (15/09 - 21/09/2026)',
      fecha_inicio: new Date('2026-09-15T00:00:00Z'),
      fecha_fin: new Date('2026-09-21T23:59:59Z'),
      fecha_pago: new Date('2026-09-21T18:00:00Z'),
      ref: 'NOM-SEM-202638-LORENA',
    },
  ];

  for (const sem of semanasData) {
    const pago = await prisma.pagoEmpleado.create({
      data: {
        empleado_id: lorena.id,
        periodo: sem.periodo,
        tipo_periodo: 'SEMANAL',
        fecha_inicio: sem.fecha_inicio,
        fecha_fin: sem.fecha_fin,
        horas: new Prisma.Decimal('45.00'),
        monto_base: new Prisma.Decimal('100.00'),
        bonos: new Prisma.Decimal('0.00'),
        deducciones: new Prisma.Decimal('0.00'),
        total: new Prisma.Decimal('100.00'),
        monto_pagado: new Prisma.Decimal('100.00'),
        saldo_pendiente: new Prisma.Decimal('0.00'),
        estado: 'PAGADO',
        metodo_pago: 'TRANSFERENCIA',
        referencia_pago: sem.ref,
        fecha_pago: sem.fecha_pago,
        notas: `Pago semanal liquidado 100% sin saldo pendiente`,
      },
    });

    await prisma.detallePagoEmpleado.create({
      data: {
        pago_empleado_id: pago.id,
        tipo: 'INGRESO',
        concepto: 'Sueldo Semanal Ordinario (1/4 sueldo mensual $400)',
        monto: new Prisma.Decimal('100.00'),
      },
    });

    await prisma.abonoPagoEmpleado.create({
      data: {
        pago_empleado_id: pago.id,
        monto: new Prisma.Decimal('100.00'),
        metodo_pago: 'TRANSFERENCIA',
        referencia: `TRANS-${sem.ref}`,
        observacion: 'Pago total semanal completado por transferencia',
        fecha_pago: sem.fecha_pago,
      },
    });
  }

  console.log(`✅ 3 Liquidaciones semanales creadas ($100 c/u, Total $300 pagado, $0 saldo pendiente).`);
  console.log(`ℹ️ Semana 4 (22/09 en adelante): Sin horas trabajadas y sin pagos generados (saldo $0.00).`);
  console.log('🎉 Caso de prueba para Lorena Bravo Gaibor configurado exitosamente.');
}

main()
  .catch((err) => {
    console.error('Error en setup:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
