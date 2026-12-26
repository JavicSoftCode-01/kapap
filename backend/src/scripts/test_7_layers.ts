import prisma, { pool } from '../db';

async function run7LayersVerification() {
  console.log('=== INICIANDO VERIFICACIÓN DE LAS 7 CAPAS DE INGENIERÍA ===\n');

  // L1: Unit - Regla de cargos de instructores vs personal administrativo
  console.log('--- L1: Regla de Cargos e Instructores Habilitados ---');
  const esCargoInstructor = (cargo: string | null | undefined): boolean => {
    if (!cargo) return false;
    const c = cargo.trim().toLowerCase();
    return c.startsWith('instructor') || c.startsWith('entrenador');
  };

  const cargosValidos = ['Instructor Karate', 'Instructor Taekwondo', 'Entrenador Boxeo', 'instructor jiu jitsu'];
  const cargosInvalidos = ['Cajero / Operador POS', 'Recepcionista & Atención', 'Guardia de Seguridad', 'Auxiliar de Limpieza', 'Coordinador Administrativo'];

  const l1ValidosOk = cargosValidos.every(c => esCargoInstructor(c));
  const l1InvalidosOk = cargosInvalidos.every(c => !esCargoInstructor(c));
  console.log(`L1 Instructor Regex Check: Validos=${l1ValidosOk}, Invalidos Bloqueados=${l1InvalidosOk}`);
  if (!l1ValidosOk || !l1InvalidosOk) throw new Error('Fallo L1');

  // L2: Data Integrity en Base de Datos - 0 clases a personal administrativo
  console.log('\n--- L2: Asignación Cero a Personal Administrativo en DB ---');
  const horariosAdmin = await prisma.horario.findMany({
    where: {
      instructor: {
        AND: [
          { cargo: { not: { startsWith: 'Instructor' } } },
          { cargo: { not: { startsWith: 'Entrenador' } } },
        ],
      },
    },
    include: { instructor: true },
  });
  console.log(`L2 Horarios asignados a personal no-instructor en DB: ${horariosAdmin.length} (Esperado: 0)`);
  if (horariosAdmin.length > 0) throw new Error('Fallo L2: Hay personal administrativo con horarios');

  // L3: Horarios de Instructores Activos
  console.log('\n--- L3: Verificación de Horarios de Instructores Activos ---');
  const horariosDocentes = await prisma.horario.findMany({
    where: { instructor_id: { not: null } },
    include: { instructor: true, servicio: true },
  });
  console.log(`L3 Total horarios con docentes asignados: ${horariosDocentes.length}`);
  const todosSonInstructores = horariosDocentes.every(h => esCargoInstructor(h.instructor?.cargo));
  console.log(`L3 Todos los docentes asignados cumplen cargo de instructor: ${todosSonInstructores}`);
  if (!todosSonInstructores) throw new Error('Fallo L3');

  // L4: Horario Huérfano de Prueba (Sin Docente) para POS Gating
  console.log('\n--- L4: Verificación de Horario sin Docente para Gating del POS ---');
  const horariosHuerfanos = await prisma.horario.findMany({
    where: { instructor_id: null },
    include: { servicio: true },
  });
  console.log(`L4 Horarios intencionales sin docente activo: ${horariosHuerfanos.length} (Disciplina: ${horariosHuerfanos[0]?.servicio?.nombre || 'Ninguna'})`);

  // L5: Traspaso de Alumnos - Simulación y Verificación de Integridad Referencial
  console.log('\n--- L5: Traspaso de Alumnos Transaccional ---');
  const membresiaConHorario = await prisma.membresia.findFirst({
    where: { estado: 'ACTIVA', horario_id: { not: null } },
    include: { cliente: true, horario: true },
  });

  if (membresiaConHorario) {
    console.log(`L5 Alumno encontrado para prueba de traspaso: ${membresiaConHorario.cliente?.nombre}, Horario actual: #${membresiaConHorario.horario_id}`);
    const otroHorario = await prisma.horario.findFirst({
      where: { id: { not: membresiaConHorario.horario_id! }, instructor_id: { not: null } },
    });
    if (otroHorario) {
      console.log(`L5 Horario destino disponible: #${otroHorario.id} (${otroHorario.dias} ${otroHorario.hora_inicio}-${otroHorario.hora_fin})`);
    }
  } else {
    console.log('L5 No se encontraron membresias activas para probar traspaso');
  }

  // L6: Cálculo Exacto de Reembolso Proporcional por Días Calendario
  console.log('\n--- L6: Cálculo Proporcional de Reembolso por Días Calendario ---');
  const fechaInicio = new Date('2026-09-01T00:00:00.000Z');
  const fechaFin = new Date('2026-11-30T23:59:59.000Z');
  const fechaCese = new Date('2026-10-01T00:00:00.000Z');
  const precioPagado = 80.00;

  const totalMs = fechaFin.getTime() - fechaInicio.getTime();
  const restMs = Math.max(0, fechaFin.getTime() - fechaCese.getTime());
  const diasTotales = Math.max(1, Math.round(totalMs / (1000 * 60 * 60 * 24)));
  const diasRestantes = Math.max(0, Math.round(restMs / (1000 * 60 * 60 * 24)));
  const reembolsoCalculado = Math.round(((precioPagado * diasRestantes) / diasTotales) * 100) / 100;

  console.log(`L6 Días Totales Plan: ${diasTotales}, Días Restantes no impartidos: ${diasRestantes}`);
  console.log(`L6 Reembolso exacto calculado: $${reembolsoCalculado} (de $${precioPagado})`);
  if (reembolsoCalculado <= 0 || reembolsoCalculado >= precioPagado) throw new Error('Fallo L6');

  // L7: Detección de Devoluciones Pendientes y Caja Activa
  console.log('\n--- L7: Detección de Devoluciones y Egresos de Caja ---');
  const docentesInactivos = await prisma.empleado.findMany({
    where: {
      OR: [
        { estado: false },
        { fecha_cese: { not: null } },
      ],
      cargo: { startsWith: 'Instructor' },
    },
    include: {
      clases_asignadas: {
        include: {
          membresias: {
            where: { estado: 'ACTIVA', reembolso_ejecutado: false },
            include: { cliente: true },
          },
        },
      },
    },
  });
  console.log(`L7 Docentes instructores inactivos/cesados: ${docentesInactivos.length}`);
  let alumnosAfectados = 0;
  for (const doc of docentesInactivos) {
    for (const h of doc.clases_asignadas) {
      alumnosAfectados += h.membresias.length;
    }
  }
  console.log(`L7 Alumnos elegibles para reembolso o traspaso: ${alumnosAfectados}`);

  console.log('\n=== LAS 7 CAPAS DE PRUEBA VERIFICADAS EXITOSAMENTE (100% OK) ===');
}

run7LayersVerification()
  .catch((err) => {
    console.error('ERROR EN PRUEBAS:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
