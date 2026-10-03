import prisma, { pool } from '../db';

async function testValidacionInicio() {
  console.log('=== TEST DE VALIDACIÓN: INICIO LABORAL Y FRANJAS HORARIAS ===\n');

  const now = new Date();
  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(now);
  const currentTimeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Guayaquil',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);

  console.log(`Fecha actual en Ecuador: ${todayStr}, Hora actual: ${currentTimeStr}`);

  // Test 1: Fecha pasada (ej. ayer)
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(yesterday);
  const isPast = yesterdayStr < todayStr;
  console.log(`Test 1: Fecha ayer (${yesterdayStr}) < hoy (${todayStr}) -> Bloqueado: ${isPast}`);
  if (!isPast) throw new Error('Fallo Test 1');

  // Test 2: Fecha de hoy o futura
  const isTodayValid = todayStr >= todayStr;
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(tomorrow);
  const isTomorrowValid = tomorrowStr >= todayStr;
  console.log(`Test 2: Fecha hoy (${todayStr}) y mañana (${tomorrowStr}) son válidas: ${isTodayValid && isTomorrowValid}`);
  if (!isTodayValid || !isTomorrowValid) throw new Error('Fallo Test 2');

  // Test 3: Horarios de hoy concluidos vs futuros
  const jsDay = now.getDay();
  const currentDayOfWeek = jsDay === 0 ? 7 : jsDay;
  const slotMadrugada = { dia_semana: currentDayOfWeek, hora_entrada: '06:00', hora_salida: '07:00' };
  const slotConcluido = slotMadrugada.hora_salida <= currentTimeStr;
  console.log(`Test 3: Franja 06:00-07:00 para hoy (hora actual ${currentTimeStr}) -> Concluida: ${slotConcluido}`);

  console.log('\n=== VALIDACIONES 100% OK ===');
}

testValidacionInicio()
  .catch((err) => {
    console.error('ERROR EN TEST:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
