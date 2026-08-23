import process from 'process';
import prisma from '../../src/db';

const disciplinesAndRoles = [
  { nombre: 'JIU-JITSU BRASILERO', descripcion: 'Arte marcial y deporte de combate basado en la lucha cuerpo a cuerpo en el suelo.' },
  { nombre: 'MUAY THAI', descripcion: 'Boxeo tailandés con técnicas combinadas de piernas, brazos, pies, rodillas y codos.' },
  { nombre: 'JUDO', descripcion: 'Arte marcial tradicional japonés enfocado en proyecciones, barridos y sumisiones.' },
  { nombre: 'KARATE DO', descripcion: 'Disciplina de golpeo directo con puños, patadas, bloqueos y control mental.' },
  { nombre: 'KUNG FU TRADICIONAL', descripcion: 'Arte marcial chino milenario con desarrollo de formas, agilidad y autodefensa.' },
  { nombre: 'MMA - ARTES MARCIALES MIXTAS', descripcion: 'Combinación de técnicas de striking y grappling para combate profesional.' },
  { nombre: 'AIKIDO', descripcion: 'Arte marcial enfocado en neutralizar ataques usando la fuerza del oponente.' },
  { nombre: 'WING CHUN', descripcion: 'Sistema de defensa personal enfocado en ataques rápidos y líneas centrales.' },
  { nombre: 'ESGRIMA HISTÓRICA', descripcion: 'Práctica de técnicas europeas de combate con espada y florete.' },
  { nombre: 'CAPOEIRA', descripcion: 'Expresión cultural brasileña que une danza, acrobacia, música y arte marcial.' },
  { nombre: 'LUCHA GRECORROMANA', descripcion: 'Estilo de lucha olímpica centrado en agarres por encima de la cintura.' },
  { nombre: 'SAMBO RUSO', descripcion: 'Sistema de combate y autodefensa desarrollado en la antigua Unión Soviética.' },
  { nombre: 'BOXEO OLÍMPICO', descripcion: 'Técnicas avanzadas de boxeo clásico y preparación para competencia federada.' },
  { nombre: 'KRAV MAGA CIVIL', descripcion: 'Defensa personal pragmática enfocada en situaciones de riesgo urbano.' },
  { nombre: 'KRAV MAGA POLICIAL', descripcion: 'Tácticas de arresto, reducción y control de atacantes armados.' },
  { nombre: 'KENPO AMERICANO', descripcion: 'Sistema de artes marciales enfocado en transiciones veloces y combinaciones.' },
  { nombre: 'TAI CHI CHUAN', descripcion: 'Movimientos fluidos para balance interno, respiración consciente y salud.' },
  { nombre: 'DEFENSA PERSONAL FEMENINA', descripcion: 'Programa táctico enfocado en prevención, evasión y defensa situacional.' },
  { nombre: 'TIRO TÁCTICO & SEGURIDAD', descripcion: 'Entrenamiento teórico-práctico de manejo responsable y tácticas de tiro.' },
  { nombre: 'ENTRENADOR PERSONAL FITNESS', descripcion: 'Planificación personalizada de acondicionamiento físico y rendimiento.' },
  { nombre: 'CROSS TRAINING MILITAR', descripcion: 'Acondicionamiento físico de alta exigencia con elementos tácticos.' },
  { nombre: 'PREPARADOR FÍSICO DE ALTO RENDIMIENTO', descripcion: 'Optimización de capacidad aeróbica, fuerza y resistencia de atletas.' },
  { nombre: 'INSTRUCTOR DE PILATES REFORMER', descripcion: 'Fortalecimiento de core, flexibilidad y reeducación postural.' },
  { nombre: 'YOGA PARA COMBATIENTES', descripcion: 'Flexibilidad dinámica, movilidad articular y control del estrés.' },
  { nombre: 'INSTRUCTOR DE SPINNING INDOOR', descripcion: 'Sesiones de ciclismo de alta cadencia con intervalos de potencia.' },
  { nombre: 'KETTLEBELL TRAINING SPECIALIST', descripcion: 'Entrenamiento balístico con pesas rusas para potencia funcional.' },
  { nombre: 'INSTRUCTOR DE SUSPENSIÓN TRX', descripcion: 'Entrenamiento en suspensión para desarrollo de fuerza estabilizadora.' },
  { nombre: 'BOOTCAMP MILITAR', descripcion: 'Circuitos al aire libre de resistencia física y trabajo en equipo.' },
  { nombre: 'INSTRUCTOR DE NATACIÓN TÁCTICA', descripcion: 'Supervivencia acuática, resistencia y nado de rescate.' },
  { nombre: 'PARAMÉDICO DE PRIMEROS AUXILIOS', descripcion: 'Atención prehospitalaria inmediata y gestión de emergencias en el dojo.' },
  { nombre: 'FISIOTERAPEUTA DEPORTIVO', descripcion: 'Rehabilitación de lesiones deportivas, masoterapia y readaptación física.' },
  { nombre: 'NUTRICIONISTA DEPORTIVO', descripcion: 'Diseño de planes nutricionales orientados a recomposición corporal.' },
  { nombre: 'PSICÓLOGO DEPORTIVO', descripcion: 'Entrenamiento de fortaleza mental, enfoque y resiliencia en competencia.' },
  { nombre: 'COORDINADOR DE SEGURIDAD', descripcion: 'Supervisión de protocolos de seguridad y resguardo de las instalaciones.' },
  { nombre: 'OFICIAL DE CONTROL DE ACCESOS', descripcion: 'Verificación de credenciales, control biométrico y registro de visitas.' },
  { nombre: 'ADMINISTRADOR DE SEDE', descripcion: 'Gestión operativa, administrativa y logística general del centro deportivo.' },
  { nombre: 'SUPERVISOR DE OPERACIONES', descripcion: 'Monitoreo de cumplimiento de horarios, inventario y calidad de servicio.' },
  { nombre: 'ANALISTA DE NÓMINA Y RRHH', descripcion: 'Gestión de contratos, asistencias, comisiones y pagos del personal.' },
  { nombre: 'JEFE DE CONTABILIDAD Y FINANZAS', descripcion: 'Control de flujos de caja, balances fiscales y presupuestos operativos.' },
  { nombre: 'AUDITOR DE CALIDAD Y SERVICIO', descripcion: 'Evaluación periódica de la experiencia del cliente y estándares del dojo.' },
  { nombre: 'COORDINADOR DE MEMBRESÍAS', descripcion: 'Fidelización de socios, seguimiento de renovaciones y planes corporativos.' },
  { nombre: 'ASESOR COMERCIAL SENIOR', descripcion: 'Atención personalizada y cierre de planes de membresía premium.' },
  { nombre: 'GESTOR DE MARKETING DIGITAL', descripcion: 'Campañas de adquisición digital, gestión de redes sociales y branding.' },
  { nombre: 'COMMUNITY MANAGER & CONTENIDO', descripcion: 'Creación de contenido audiovisual, coberturas en vivo y comunidad.' },
  { nombre: 'FOTÓGRAFO Y VIDEÓGRAFO DEPORTIVO', descripcion: 'Producción multimedia de torneos, seminarios y clases magistrales.' },
  { nombre: 'DISEÑADOR GRÁFICO & UI', descripcion: 'Diseño de material publicitario, señalética y plataformas digitales.' },
  { nombre: 'SOPORTE TÉCNICO & SISTEMAS', descripcion: 'Mantenimiento de software, infraestructura de red y cámaras de seguridad.' },
  { nombre: 'ENCARGADO DE INVENTARIO Y BODEGA', descripcion: 'Recepción, custodia y despacho de indumentaria, suplementos y equipo.' },
  { nombre: 'ASISTENTE DE PROVEEEDURÍA', descripcion: 'Gestión de compras, cotizaciones y relaciones con marcas asociadas.' },
  { nombre: 'SUPERVISOR DE LIMPIEZA Y MANTENIMIENTO', descripcion: 'Garantía de estándares óptimos de higiene y sanitización de tatamis.' },
  { nombre: 'OPERARIO DE MANTENIMIENTO EDILICIO', descripcion: 'Reparaciones preventivas y correctivas de equipamiento e instalaciones.' },
  { nombre: 'CONSERJE Y SERVICIOS GENERALES', descripcion: 'Mantenimiento diario de áreas comunes, vestidores y duchas.' },
  { nombre: 'BARISTA DE NUTRITION BAR', descripcion: 'Preparación de batidos proteicos, snacks saludables y bebidas isotónicas.' },
  { nombre: 'SUPERVISOR DE TIENDA Y MERCHANDISING', descripcion: 'Venta de uniformes, guantillas, vendas y equipo táctico de la marca.' },
  { nombre: 'COORDINADOR DE EVENTOS Y TORNEOS', descripcion: 'Planificación y montaje logístico de competencias y seminarios.' },
  { nombre: 'ÁRBITRO FEDERADO DE COMBATE', descripcion: 'Juez oficial y fiscalizador de normas reglamentarias en torneos.' },
  { nombre: 'CRONOMETRISTA DEPORTIVO', descripcion: 'Control de tiempos reglamentarios de rounds y puntajes en combate.' },
  { nombre: 'INSTRUCTOR JUNIOR DE TATAMI', descripcion: 'Apoyo a instructores principales en corrección postural y drills.' },
  { nombre: 'MONITOR DE TALLERES INFANTILES', descripcion: 'Dinámicas recreativas y formación marcial temprana para niños.' },
  { nombre: 'ESPECIALISTA EN DEFENSA INFANTIL', descripcion: 'Enseñanza de prevención de bullying, disciplina y autoconfianza.' },
  { nombre: 'DIRECTOR TÉCNICO NACIONAL', descripcion: 'Definición de lineamientos metodológicos de enseñanza en la academia.' },
  { nombre: 'MAESTRO DE ARMAS TRADICIONALES', descripcion: 'Instrucción en manejo de bastón corto, nunchaku, bo y cuchillo táctico.' },
  { nombre: 'INSTRUCTOR DE COMBATE CERCANO CQB', descripcion: 'Técnicas de combate en espacios confinados y desalojo seguro.' },
  { nombre: 'INSTRUCTOR DE TIRO DEFENSIVO', descripcion: 'Manejo defensivo seguro y toma de decisiones bajo presión extrema.' },
  { nombre: 'COACH DE CONDICIONAMIENTO METABÓLICO', descripcion: 'Entrenamiento HIIT enfocado en resistencia para deportes de combate.' },
  { nombre: 'INSTRUCTOR DE STRETCHING GLOBAL', descripcion: 'Elongación de cadenas musculares y recuperación post-entrenamiento.' },
  { nombre: 'TERAPEUTA MIOFASCIAL', descripcion: 'Liberación de puntos gatillo y recuperación de la movilidad miofascial.' },
  { nombre: 'INSTRUCTOR DE CALISTENIA URBANA', descripcion: 'Acrobacias en barra fija, muscle-ups y control estático de fuerza.' },
  { nombre: 'COACH DE POWERLIFTING', descripcion: 'Técnica avanzada de sentadilla, press banca y peso muerto.' },
  { nombre: 'INSTRUCTOR DE HALTEROFILIA', descripcion: 'Enseñanza de arrancada y dos tiempos (Snatch and Clean & Jerk).' },
  { nombre: 'COACH DE RESISTENCIA Y RUNNING', descripcion: 'Planificación de sesiones de carrera y resistencia cardiovascular.' },
  { nombre: 'INSTRUCTOR DE CARDIO BOX', descripcion: 'Clases grupales rítmicas combinando música y golpes de boxeo.' },
  { nombre: 'ASESOR DE RETENCIÓN DE SOCIOS', descripcion: 'Entrevistas de satisfacción y acompañamiento al progreso del alumno.' },
  { nombre: 'EJECUTIVO DE VENTAS B2B', descripcion: 'Convenios corporativos de bienestar físico para empresas e instituciones.' },
  { nombre: 'ANALISTA DE DATOS DEPORTIVOS', descripcion: 'Métricas de rendimiento físico y evolución técnica de alumnos.' },
  { nombre: 'DIRECTOR DE RELACIONES PÚBLICAS', descripcion: 'Vínculo con medios de comunicación, federaciones y patrocinadores.' },
  { nombre: 'ABOGADO ASESOR LEGAL DEPORTIVO', descripcion: 'Protección legal, contratos de atletas y estatutos deportivos.' },
  { nombre: 'OFICIAL DE CUMPLIMIENTO Y PROTOCOLOS', descripcion: 'Garantía del cumplimiento de normativas de salud y seguridad laboral.' },
  { nombre: 'JEFE DE RECEPCIÓN Y ATENCIÓN AL CLIENTE', descripcion: 'Liderazgo del equipo de front desk y resolución de incidencias.' },
  { nombre: 'ANFITRIÓN DE BIENVENIDA (HOST)', descripcion: 'Orientación en el primer día del alumno y tours guiados por la sede.' },
  { nombre: 'CAJERO PRINCIPAL DE COBRANZAS', descripcion: 'Recepción de pagos en efectivo, transferencias y tarjetas.' },
  { nombre: 'ESPECIALISTA EN ATENCIÓN TELEFÓNICA', descripcion: 'Gestión de consultas por WhatsApp, llamadas y agendamiento de pruebas.' },
  { nombre: 'COORDINADOR DE PLANES Y PROMOCIONES', descripcion: 'Estructuración de paquetes por temporada y descuentos familiares.' },
  { nombre: 'INSTRUCTOR DE ARTE MARCIAL COREANO', descripcion: 'Hapkido y técnicas de control articular con patadas circulares.' },
  { nombre: 'INSTRUCTOR DE SAVATE FRANCÉS', descripcion: 'Boxeo francés clásico con patadas precisas con calzado deportivo.' },
  { nombre: 'INSTRUCTOR DE LETHWEI BIRMANO', descripcion: 'Combate tradicional con cabezazos, puños desnudos y codazos.' },
  { nombre: 'INSTRUCTOR DE PRADAL SEREY', descripcion: 'Boxeo tradicional jemer enfocado en golpes devastadores de codo.' },
  { nombre: 'COACH DE MOVILIDAD ANIMAL FLOW', descripcion: 'Entrenamiento en suelo imitando patrones locomotores de animales.' },
  { nombre: 'INSTRUCTOR DE ENTRENAMIENTO RESPIRATORIO', descripcion: 'Técnicas de respiración Wim Hof y control diafragmático en estrés.' },
  { nombre: 'ESPECIALISTA EN READAPTACIÓN LESIONAL', descripcion: 'Plan de retorno al tatami post-quirúrgico o tras distensión ligamentosa.' },
  { nombre: 'COORDINADOR DE ALIMENTACIÓN Y SUPLEMENTOS', descripcion: 'Recomendación responsable de suplementación deportiva avalada.' },
  { nombre: 'SUPERVISOR DE PROTOCOLOS ANTI-DOPAJE', descripcion: 'Control y educación sobre sustancias prohibidas en el deporte.' },
  { nombre: 'ENCARGADO DE VESTUARIOS Y LOCKERS', descripcion: 'Custodia, asignación de llaves y mantenimiento de orden en casilleros.' },
  { nombre: 'OPERADOR DE EQUIPOS DE LAVANDERÍA', descripcion: 'Lavado, desinfección y planchado de kimonos y toallas institucionales.' },
  { nombre: 'COORDINADOR DE TRANSPORTE Y LOGÍSTICA', descripcion: 'Traslado seguro de delegaciones deportivas a torneos y eventos.' },
  { nombre: 'CHOFER DE DELEGACIONES DEPORTIVAS', descripcion: 'Conducción segura de unidades móviles de la academia.' },
  { nombre: 'ENCARGADO DE AUDIO Y AMBIENTACIÓN', descripcion: 'Control acústico, playlists de motivación y sonido en vivo para eventos.' },
  { nombre: 'COACH DE MEDITACIÓN Y MINDFULNESS', descripcion: 'Sesiones de enfoque mental y visualización antes de competencias.' },
  { nombre: 'DIRECTOR EJECUTIVO DE OPERACIONES (COO)', descripcion: 'Estrategia general, expansión de franquicias y supervisión directiva.' }
];

async function main() {
  console.log('Insertando 100 registros en Catálogo de Disciplinas & Cargos...');
  let inserted = 0;
  let skipped = 0;

  for (const item of disciplinesAndRoles) {
    const cleanNombre = item.nombre.trim().toLowerCase();
    try {
      const existing = await prisma.cargo.findFirst({
        where: { nombre: cleanNombre }
      });

      if (existing) {
        skipped++;
        continue;
      }

      await prisma.cargo.create({
        data: {
          nombre: cleanNombre,
          descripcion: item.descripcion.substring(0, 100),
          estado: true,
          eliminado: false
        }
      });
      inserted++;
    } catch (err: any) {
      console.error(`Error al insertar ${item.nombre}:`, err.message);
    }
  }

  console.log(`Proceso finalizado. Insertados: ${inserted}, Omitidos por existir: ${skipped}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
