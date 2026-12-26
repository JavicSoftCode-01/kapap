/**
 * ============================================================================
 * PROYECTO: KAPAP (POS & ACADEMY) - BACKEND
 * AUTOR: JSC JavicSoftCode
 * SCRIPT: Seeder Masivo Realista Enterprise (26 Tablas Relacionales)
 * DESCRIPCIÓN: Limpia de forma atómica y puebla todas las tablas con ~100 registros
 *              en tablas operativas, simulando una academia activa en pleno
 *              funcionamiento, con auditoría por roles, trazabilidad en Kardex,
 *              cálculos exactos en centavos y validaciones de cédula Módulo 10.
 * ============================================================================
 */

import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import prisma from '../src/db';

// ============================================================================
// HELPERS Y GENERADORES MATEMÁTICOS & REALISTAS
// ============================================================================

/**
 * Generador determinista de cédulas ecuatorianas válidas (Algoritmo Módulo 10)
 */
function generarCedulaValida(index: number): string {
  // Provincias 01 a 24
  const provNum = (index % 24) + 1;
  const provStr = provNum < 10 ? `0${provNum}` : `${provNum}`;
  // Tercer dígito de persona natural < 6 (0 a 5)
  const tercerDigito = index % 6;
  // Siguientes 6 dígitos
  const centro = String(100000 + ((index * 3571) % 899999));
  const base9 = `${provStr}${tercerDigito}${centro}`;

  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let valor = parseInt(base9.charAt(i), 10) * coeficientes[i];
    if (valor >= 10) valor -= 9;
    suma += valor;
  }
  const residuo = suma % 10;
  const digitoVerificador = residuo === 0 ? 0 : 10 - residuo;

  return `${base9}${digitoVerificador}`;
}

/**
 * RUC ecuatoriano válido de persona natural
 */
function generarRucValido(index: number): string {
  return `${generarCedulaValida(index + 500)}001`;
}

// Nombres y apellidos comunes de Ecuador para componer nombres completos válidos
const NOMBRES = [
  'Carlos', 'Luis', 'Juan', 'David', 'Andres', 'Jorge', 'Pedro', 'Mateo', 'Diego', 'Gabriel',
  'Maria', 'Ana', 'Elena', 'Carmen', 'Paola', 'Sofia', 'Valeria', 'Diana', 'Andrea', 'Lucia',
  'Fernando', 'Santiago', 'Javier', 'Patricio', 'Christian', 'Monica', 'Patricia', 'Lorena', 'Fernanda', 'Camila'
];

const APELLIDOS = [
  'Mendoza', 'Zambrano', 'Castillo', 'Guerrero', 'Morales', 'Paredes', 'Herrera', 'Castro', 'Vargas', 'Reyes',
  'Gaibor', 'Salazar', 'Chavez', 'Perez', 'Lopez', 'Ortega', 'Cardenas', 'Andrade', 'Silva', 'Espinoza',
  'Navarrete', 'Bravo', 'Solis', 'Cordero', 'Alvarado', 'Villavicencio', 'Barros', 'Rios', 'Cevallos', 'Romero'
];

function generarNombreCompleto(index: number): string {
  const n = NOMBRES[index % NOMBRES.length];
  const a1 = APELLIDOS[(index * 3) % APELLIDOS.length];
  const a2 = APELLIDOS[(index * 7 + 1) % APELLIDOS.length];
  return `${n} ${a1} ${a2}`;
}

function generarTelefono(index: number): string {
  const num = 1000000 + ((index * 4729) % 8999999);
  return `09${num}`;
}

// ============================================================================
// FUNCIÓN PRINCIPAL DE SEEDING
// ============================================================================

async function main() {
  console.log('🚀 Iniciando Poblado Masivo Realista Enterprise en KAPAP DB...');
  const startTime = Date.now();

  // --------------------------------------------------------------------------
  // PASO 0: LIMPIEZA TOTAL ATÓMICA (PRESERVANDO @jscAdmin)
  // --------------------------------------------------------------------------
  console.log('\n🧹 Limpiando tablas previas...');

  await prisma.devolucion.deleteMany({});
  await prisma.pago.deleteMany({});
  await prisma.detalleVenta.deleteMany({});
  await prisma.venta.deleteMany({});
  await prisma.movimientoCaja.deleteMany({});
  await prisma.caja.deleteMany({});
  await prisma.movimientoInventario.deleteMany({});
  await prisma.producto.deleteMany({});
  await prisma.presentacion.deleteMany({});
  await prisma.categoria.deleteMany({});
  await prisma.marca.deleteMany({});
  await prisma.proveedor.deleteMany({});
  await prisma.membresia.deleteMany({});
  await prisma.cliente.deleteMany({});
  await prisma.horario.deleteMany({});
  await prisma.plan.deleteMany({});
  await prisma.servicio.deleteMany({});
  await prisma.abonoPagoEmpleado.deleteMany({});
  await prisma.detallePagoEmpleado.deleteMany({});
  await prisma.pagoEmpleado.deleteMany({});
  await prisma.asistencia.deleteMany({});
  await prisma.horarioEmpleado.deleteMany({});
  await prisma.empleado.deleteMany({});
  await prisma.cargo.deleteMany({});
  await prisma.metodoPago.deleteMany({});

  // Eliminar usuarios excepto jscAdmin
  await prisma.usuario.deleteMany({
    where: { username: { not: 'jscAdmin' } }
  });

  // Reinicio de secuencias en PostgreSQL
  const secuencias = [
    'Devolucion_id_seq', 'Pago_id_seq', 'DetalleVenta_id_seq', 'Venta_id_seq',
    'MovimientoCaja_id_seq', 'Caja_id_seq', 'MovimientoInventario_id_seq',
    'Producto_id_seq', 'Presentacion_id_seq', 'Categoria_id_seq', 'Marca_id_seq',
    'Proveedor_id_seq', 'Membresia_id_seq', 'Cliente_id_seq', 'Horario_id_seq',
    'Plan_id_seq', 'Servicio_id_seq', 'AbonoPagoEmpleado_id_seq',
    'DetallePagoEmpleado_id_seq', 'PagoEmpleado_id_seq', 'Asistencia_id_seq',
    'HorarioEmpleado_id_seq', 'Empleado_id_seq', 'Cargo_id_seq',
    'MetodoPago_id_seq'
  ];
  for (const seq of secuencias) {
    await prisma.$executeRawUnsafe(`ALTER SEQUENCE IF EXISTS "${seq}" RESTART WITH 1;`).catch(() => {});
  }
  console.log('✅ Tablas limpias y secuencias reiniciadas a 1.');

  // --------------------------------------------------------------------------
  // PASO 1: USUARIOS Y ROLES (ADMIN, CAJERO, INSTRUCTOR, RECEPCION, PENDIENTE)
  // --------------------------------------------------------------------------
  console.log('\n👤 Poblando Usuarios del Sistema...');
  const passHash = await bcrypt.hash('KAPAP_Admin2026!', 10);
  const passHashStandard = await bcrypt.hash('Clave_Segura123!', 10);

  // jscAdmin Superuser
  const adminSuper = await prisma.usuario.upsert({
    where: { username: 'jscAdmin' },
    update: { rol: 'ADMIN', telefono: '0991122334', eliminado: false },
    create: { username: 'jscAdmin', password_hash: passHash, rol: 'ADMIN', telefono: '0991122334' }
  });

  const usuariosData = [
    { username: 'carlos_admin', rol: 'ADMIN', telefono: '0984455667' },
    { username: 'patricia_admin', rol: 'ADMIN', telefono: '0975566778' },
    { username: 'andrea_cajera', rol: 'CAJERO', telefono: '0966677889' },
    { username: 'marcos_pos', rol: 'CAJERO', telefono: '0957788990' },
    { username: 'valeria_caja', rol: 'CAJERO', telefono: '0948899001' },
    { username: 'sensei_david', rol: 'INSTRUCTOR', telefono: '0939900112' },
    { username: 'coach_roberto', rol: 'INSTRUCTOR', telefono: '0920011223' },
    { username: 'profe_elena', rol: 'INSTRUCTOR', telefono: '0911122334' },
    { username: 'entrenador_luis', rol: 'INSTRUCTOR', telefono: '0992233445' },
    { username: 'recepcion_sofia', rol: 'RECEPCION', telefono: '0983344556' },
    { username: 'recepcion_mateo', rol: 'RECEPCION', telefono: '0974455667' },
    // Usuarios pendientes por aprobación (para notificaciones de admin)
    { username: 'diego_solicitante', rol: 'PENDIENTE', telefono: '0965566778' },
    { username: 'lucia_aspirante', rol: 'PENDIENTE', telefono: '0956677889' },
    { username: 'fernando_nuevo', rol: 'PENDIENTE', telefono: '0947788990' },
  ];

  const usuariosMap: Record<string, any> = { jscAdmin: adminSuper };
  for (const u of usuariosData) {
    const userCreated = await prisma.usuario.create({
      data: {
        username: u.username,
        password_hash: passHashStandard,
        rol: u.rol,
        telefono: u.telefono,
      }
    });
    usuariosMap[u.username] = userCreated;
  }
  console.log(`✅ ${Object.keys(usuariosMap).length} Usuarios creados (incluyendo 3 PENDIENTES de aprobación).`);

  // --------------------------------------------------------------------------
  // PASO 2: CARGOS Y DISCIPLINAS LABORALES (RR.HH.)
  // --------------------------------------------------------------------------
  console.log('\n💼 Poblando Cargos de RR.HH....');
  const cargosData = [
    { nombre: 'Instructor Cinturón Negro', descripcion: 'Instructor principal de combate táctico y artes marciales avanzadas', sueldo_base: 80000 },
    { nombre: 'Instructor Táctico', descripcion: 'Instructor de Kapap y Krav Maga operativo', sueldo_base: 75000 },
    { nombre: 'Entrenador de Fuerza & Acondicionamiento', descripcion: 'Especialista en Crossfit y preparación funcional', sueldo_base: 60000 },
    { nombre: 'Instructor Asistente', descripcion: 'Apoyo en clases grupales e iniciación técnica', sueldo_base: 50000 },
    { nombre: 'Cajero / Operador POS', descripcion: 'Atención en mostrador, facturación y arqueo de caja', sueldo_base: 46000 },
    { nombre: 'Recepcionista & Atención al Cliente', descripcion: 'Registro de alumnos, matrículas e informes', sueldo_base: 46000 },
    { nombre: 'Guardia de Seguridad & Control', descripcion: 'Control de accesos y resguardo de instalaciones', sueldo_base: 50000 },
    { nombre: 'Coordinador Administrativo', descripcion: 'Supervisión de compras, nómina e inventarios', sueldo_base: 70000 },
    { nombre: 'Fisioterapeuta Deportivo', descripcion: 'Rehabilitación y prevención de lesiones deportivas', sueldo_base: 85000 },
    { nombre: 'Auxiliar de Mantenimiento & Limpieza', descripcion: 'Mantenimiento preventivo e higiene del dojo', sueldo_base: 46000 },
  ];

  const cargosCreados: any[] = [];
  for (const c of cargosData) {
    const cargo = await prisma.cargo.create({ data: c });
    cargosCreados.push(cargo);
  }
  console.log(`✅ ${cargosCreados.length} Cargos creados.`);

  // --------------------------------------------------------------------------
  // PASO 3: CATÁLOGO DE MÉTODOS DE PAGO (ACTIVOS, INACTIVOS Y CONDICIONALES)
  // --------------------------------------------------------------------------
  console.log('\n💳 Poblando Métodos de Pago...');
  const metodosPagoData = [
    {
      nombre: 'Efectivo Dólar',
      descripcion: 'Cobro físico en mostrador y pagos de nómina en efectivo',
      aplica_pos: true,
      aplica_nomina: true,
      permite_desembolso: true,
      requiere_comprobante: false,
      requiere_imagen: false,
      requiere_referencia: false,
      calcula_vuelto: true,
      estado: true,
      activo: true
    },
    {
      nombre: 'Transferencia Banco Pichincha',
      descripcion: 'Cuenta corriente empresarial Banco Pichincha',
      aplica_pos: true,
      aplica_nomina: true,
      permite_desembolso: true,
      requiere_comprobante: true,
      requiere_imagen: false,
      requiere_referencia: true,
      calcula_vuelto: false,
      estado: true,
      activo: true
    },
    {
      nombre: 'Transferencia Banco Guayaquil',
      descripcion: 'Cuenta corriente Banco Guayaquil con validación fotográfica',
      aplica_pos: true,
      aplica_nomina: true,
      permite_desembolso: true,
      requiere_comprobante: true,
      requiere_imagen: true,
      requiere_referencia: true,
      calcula_vuelto: false,
      estado: true,
      activo: true
    },
    {
      nombre: 'DeUna! Banco Pichincha (QR)',
      descripcion: 'Cobro rápido mediante escaneo de código QR',
      aplica_pos: true,
      aplica_nomina: false,
      permite_desembolso: false,
      requiere_comprobante: false,
      requiere_imagen: true,
      requiere_referencia: true,
      calcula_vuelto: false,
      estado: true,
      activo: true
    },
    {
      nombre: 'Tarjeta de Débito Datafast',
      descripcion: 'Terminal POS físico para tarjetas de débito',
      aplica_pos: true,
      aplica_nomina: false,
      permite_desembolso: false,
      requiere_comprobante: true,
      requiere_imagen: false,
      requiere_referencia: true,
      calcula_vuelto: false,
      estado: true,
      activo: true
    },
    {
      nombre: 'Tarjeta de Crédito Medianet',
      descripcion: 'Terminal POS para pagos con tarjeta de crédito corriente o diferido',
      aplica_pos: true,
      aplica_nomina: false,
      permite_desembolso: false,
      requiere_comprobante: true,
      requiere_imagen: false,
      requiere_referencia: true,
      calcula_vuelto: false,
      estado: true,
      activo: true
    },
    {
      nombre: 'PayPhone (Link de Pago)',
      descripcion: 'Pasarela digital PayPhone para pagos con tarjeta de crédito',
      aplica_pos: true,
      aplica_nomina: false,
      permite_desembolso: false,
      requiere_comprobante: false,
      requiere_imagen: false,
      requiere_referencia: true,
      calcula_vuelto: false,
      estado: true,
      activo: true
    },
    {
      nombre: 'Cheque Corporativo',
      descripcion: 'Cheque bancario para liquidaciones mayores de nómina',
      aplica_pos: false,
      aplica_nomina: true,
      permite_desembolso: true,
      requiere_comprobante: true,
      requiere_imagen: true,
      requiere_referencia: true,
      calcula_vuelto: false,
      estado: true,
      activo: true
    },
    {
      nombre: 'Transferencia Banco Bolivariano',
      descripcion: 'Método desactivado por mantenimiento de cuentas corporativas',
      aplica_pos: true,
      aplica_nomina: true,
      permite_desembolso: false,
      requiere_comprobante: true,
      requiere_imagen: false,
      requiere_referencia: true,
      calcula_vuelto: false,
      estado: false, // INACTIVO
      activo: false
    },
    {
      nombre: 'Criptomoneda USDT',
      descripcion: 'Método en desuso por políticas de cumplimiento financiero',
      aplica_pos: false,
      aplica_nomina: false,
      permite_desembolso: false,
      requiere_comprobante: true,
      requiere_imagen: true,
      requiere_referencia: true,
      calcula_vuelto: false,
      estado: false, // INACTIVO
      activo: false
    }
  ];

  const metodosPagoCreados: any[] = [];
  for (const mp of metodosPagoData) {
    const item = await prisma.metodoPago.create({ data: mp });
    metodosPagoCreados.push(item);
  }
  console.log(`✅ ${metodosPagoCreados.length} Métodos de Pago creados (8 activos y 2 inactivos).`);

  // --------------------------------------------------------------------------
  // PASO 4: PROVEEDORES (CON RUC ECUATORIANO VÁLIDO)
  // --------------------------------------------------------------------------
  console.log('\n🚚 Poblando Proveedores Oficiales...');
  const proveedoresData = [
    { nombre_proveedor: 'Roberto Andrade', nombre_empresa: 'NutriFitness Ecuador Cía. Ltda.', ciudad: 'Guayaquil Av. 9 de Octubre 410' },
    { nombre_proveedor: 'Marcelo Cárdenas', nombre_empresa: 'Venum & Fight Gear Ecuador S.A.S.', ciudad: 'Quito Av. Amazonas y República' },
    { nombre_proveedor: 'Esteban Paredes', nombre_empresa: 'Distribuidora ProSupps Guayas', ciudad: 'Guayaquil Vía a Samborondón km 3.5' },
    { nombre_proveedor: 'Carlos Zambrano', nombre_empresa: 'Equipamiento Táctico & Marcial S.A.', ciudad: 'Quito Av. 10 de Agosto 2200' },
    { nombre_proveedor: 'Javier Herrera', nombre_empresa: 'Optimum Nutrition Importaciones Ec', ciudad: 'Cuenca Calle Larga y Huayna Cápac' },
    { nombre_proveedor: 'Fernando Castro', nombre_empresa: 'Gatorade Ecuador & Tesalia CBC', ciudad: 'Guayaquil km 12.5 Vía a la Costa' },
    { nombre_proveedor: 'Diego Morales', nombre_empresa: 'Artes Marciales Pro Cuenca Cía. Ltda.', ciudad: 'Cuenca Av. Solano 512' },
    { nombre_proveedor: 'Patricio Silva', nombre_empresa: 'Indumentaria Deportiva del Austro', ciudad: 'Ambato Av. Cevallos 840' },
    { nombre_proveedor: 'Jorge Gaibor', nombre_empresa: 'Tatami & Suelos Amortiguantes S.A.', ciudad: 'Riobamba Av. Daniel León Borja 110' },
    { nombre_proveedor: 'Santiago Rios', nombre_empresa: 'Protectores & Vendas Everlast Ec', ciudad: 'Manta Malecón Jaime Chávez 300' },
    { nombre_proveedor: 'Gonzalo Solis', nombre_empresa: 'Snacks & Barras Proteicas del Valle', ciudad: 'Quito Valle de los Chillos' },
    { nombre_proveedor: 'Gabriel Romero', nombre_empresa: 'Botiquín Táctico & Vendajes Quito', ciudad: 'Quito Av. De la Prensa 1450' },
    { nombre_proveedor: 'Mauricio Bravo', nombre_empresa: 'Importadora Deportiva del Pacífico', ciudad: 'Machala Av. 25 de Junio 720' },
    { nombre_proveedor: 'Alvaro Espinoza', nombre_empresa: 'Kimonos & BJJ Brasil Ecuador', ciudad: 'Guayaquil Urdesa Central Calle 2da' },
    { nombre_proveedor: 'Raul Cevallos', nombre_empresa: 'Cuerdas & Crossfit Hardware S.A.S.', ciudad: 'Santo Domingo Av. Quevedo km 1' },
  ];

  const proveedoresCreados: any[] = [];
  for (let i = 0; i < proveedoresData.length; i++) {
    const prov = proveedoresData[i];
    const item = await prisma.proveedor.create({
      data: {
        nombre_proveedor: prov.nombre_proveedor,
        nombre_empresa: prov.nombre_empresa,
        ruc_cedula: generarRucValido(i + 1),
        telefono_empresa: generarTelefono(i + 50),
        correo_empresa: `contacto@${prov.nombre_empresa.toLowerCase().replace(/[^a-z0-9]/g, '')}.com.ec`,
        ubicacion_empresa: prov.ciudad,
        estado: true,
      }
    });
    proveedoresCreados.push(item);
  }
  console.log(`✅ ${proveedoresCreados.length} Proveedores creados con RUC oficial válido.`);

  // --------------------------------------------------------------------------
  // PASO 5: MARCAS, CATEGORÍAS Y PRESENTACIONES
  // --------------------------------------------------------------------------
  console.log('\n🏷️ Poblando Marcas, Categorías y Presentaciones...');

  const marcasNombres = [
    'Venum Fight', 'Everlast Official', 'Fairtex Muay Thai', 'Hayabusa Combat',
    'Bad Boy Pro', 'Optimum Nutrition', 'Muscletech Pro', 'Dymatize Nutrition',
    'Under Armour Combat', 'Adidas Combat Sports', 'Nike Boxing Pro', 'Shock Doctor Táctico',
    'RDX Sports Equipment', 'Kapap Pro Official', 'Reebok Combat Fitness'
  ];
  const marcasCreadas: any[] = [];
  for (const m of marcasNombres) {
    const item = await prisma.marca.create({ data: { nombre: m, descripcion: `Marca certificada ${m} para entrenamiento de alto rendimiento` } });
    marcasCreadas.push(item);
  }

  const categoriasNombres = [
    'Guantes de Combate', 'Espinilleras & Protectores', 'Sacos & Manoplas', 'Kimonos & Gi',
    'Ropa Dry-Fit & Lycras', 'Proteínas & Whey', 'Creatinas & Aminoácidos', 'Pre-Entreno & Energía',
    'Bebidas Isotónicas & Hidratación', 'Barras & Snacks Proteicos', 'Accesorios & Cuerdas', 'Botiquín & Taping Táctico'
  ];
  const categoriasCreadas: any[] = [];
  for (const c of categoriasNombres) {
    const item = await prisma.categoria.create({ data: { nombre: c, descripcion: `Categoría oficial para ${c}` } });
    categoriasCreadas.push(item);
  }

  const presentacionesNombres = [
    'Unidad', 'Par', 'Frasco 2 lb (908 g)', 'Frasco 5 lb (2.27 kg)', 'Botella 500 ml',
    'Botella 750 ml', 'Barra 60 g', 'Caja 12 Unidades', 'Paquete 3 Unidades', 'Rollo 5 Metros',
    'Talla S', 'Talla M', 'Talla L', 'Talla XL', 'Kit Táctico Completo'
  ];
  const presentacionesCreadas: any[] = [];
  for (const p of presentacionesNombres) {
    const item = await prisma.presentacion.create({ data: { nombre: p, descripcion: `Presentación comercial ${p}` } });
    presentacionesCreadas.push(item);
  }
  console.log(`✅ ${marcasCreadas.length} Marcas, ${categoriasCreadas.length} Categorías y ${presentacionesCreadas.length} Presentaciones creadas.`);

  // --------------------------------------------------------------------------
  // PASO 6: 100 PRODUCTOS (PERECEDEROS Y NO PERECEDEROS, MÁRGENES P1-P4 Y ALERTAS)
  // --------------------------------------------------------------------------
  console.log('\n📦 Poblando 100 Productos con Reglas Financieras P1-P4...');
  const hoy = new Date();
  const productosCreados: any[] = [];

  for (let i = 1; i <= 100; i++) {
    const esPerecedero = i > 60; // 40 perecederos (del 61 al 100)
    let nombreProd = '';
    let categoriaIndex = 0;
    let presentacionIndex = 0;

    if (!esPerecedero) {
      const equipTipos = [
        'Guantes de Boxeo Pro', 'Vendas de Mano Semielásticas', 'Espinilleras Rígidas Muay Thai',
        'Protector Bucal Doble Densidad', 'Kimono BJJ Ripstop', 'Saco de Boxeo Pesado 120cm',
        'Manoplas de Impacto Curvas', 'Pao de Golpeo Profesional', 'Casco de Protección con Barra',
        'Licra Rashguard Manga Larga', 'Short de Combate MMA Dry-Fit', 'Cuerda de Salto Speed Rope',
        'Rodilleras Tácticas de Neopreno', 'Coderas Acolchadas de Compresión', 'Bolsa de Deporte Táctica'
      ];
      const tipo = equipTipos[(i - 1) % equipTipos.length];
      nombreProd = `${tipo} Modelo K-${100 + i}`;
      categoriaIndex = (i - 1) % 5;
      presentacionIndex = (i - 1) % 5;
    } else {
      const suplemTipos = [
        'Proteína Whey Gold Standard', 'Proteína Isolate 100 Hidrolizada', 'Creatina Monohidratada Creapure',
        'BCAA Aminoácidos 2:1:1 Polvo', 'Pre-Entreno C4 Explosive Energy', 'Bebida Energética Sin Azúcar',
        'Electrolitos en Polvo Frutos Rojos', 'Barra de Proteína Chocolate Crispy', 'Gel Isotónico Energy Endurance',
        'Quemador Térmico L-Carnitina 3000'
      ];
      const tipo = suplemTipos[(i - 61) % suplemTipos.length];
      nombreProd = `${tipo} Lote Especial ${i}`;
      categoriaIndex = 5 + ((i - 61) % 7);
      presentacionIndex = 2 + ((i - 61) % 7);
    }

    // Costo de compra en centavos ($4.00 a $65.00)
    const costoCentavos = (400 + ((i * 123) % 6100));
    // P1 (PVP Mostrador): Margen entre 35% y 64% sobre el costo (requisito: entre 15% y 125%)
    const margenP1 = 0.35 + ((i % 30) / 100);
    const p1Centavos = Math.round(costoCentavos * (1 + margenP1));

    // P2 (Mayorista / Promo): Margen moderado menor que P1
    const p2Centavos = Math.round(costoCentavos * (1 + (margenP1 * 0.75)));
    // P3 (Alumnos Academia): Descuento exclusivo para socios
    const p3Centavos = Math.round(costoCentavos * (1 + (margenP1 * 0.85)));
    // P4 (Instructores / Staff): Margen mínimo solidario
    const p4Centavos = Math.round(costoCentavos * (1 + (margenP1 * 0.50)));

    let stockActual = 15 + ((i * 7) % 65);
    const stockMinimo = 5;

    // Productos 1 al 10: Stock crítico (<= 5) para activar alertas de stock bajo
    if (i <= 10) {
      stockActual = i % 3; // 0, 1 o 2 unidades (agotado o crítico)
    }

    // Fechas de vencimiento para perecederos
    let fechaVenc: Date | null = null;
    if (esPerecedero) {
      if (i >= 61 && i <= 65) {
        // 5 Productos caducados recientemente
        fechaVenc = new Date(hoy.getTime() - ((i - 60) * 4 * 24 * 60 * 60 * 1000));
      } else if (i >= 66 && i <= 75) {
        // 10 Productos por caducar en 1 a 5 días (activa alerta en campanita!)
        const diasRestantes = ((i - 65) % 5) + 1;
        fechaVenc = new Date(hoy.getTime() + (diasRestantes * 24 * 60 * 60 * 1000));
      } else {
        // Perecederos con fecha lejana
        fechaVenc = new Date(hoy.getTime() + ((200 + i) * 24 * 60 * 60 * 1000));
      }
    }

    const prod = await prisma.producto.create({
      data: {
        nombre: nombreProd,
        codigo_barras: `786${String(1000000000 + i * 4921).substring(1, 10)}`,
        marca_id: marcasCreadas[i % marcasCreadas.length].id,
        proveedor_id: proveedoresCreados[i % proveedoresCreados.length].id,
        categoria_id: categoriasCreadas[categoriaIndex].id,
        presentacion_id: presentacionesCreadas[presentacionIndex].id,
        precio_costo: costoCentavos,
        precio_1: p1Centavos,
        precio_2: p2Centavos,
        precio_3: p3Centavos,
        precio_4: p4Centavos,
        stock: stockActual,
        stock_minimo: stockMinimo,
        es_perecedero: esPerecedero,
        fecha_vencimiento: fechaVenc,
        estado: true,
      }
    });
    productosCreados.push(prod);
  }
  console.log(`✅ 100 Productos creados exitosamente (con alertas de stock y caducidad configuradas).`);

  // --------------------------------------------------------------------------
  // PASO 7: SERVICIOS, PLANES Y HORARIOS DE CLASE
  // --------------------------------------------------------------------------
  console.log('\n🥋 Poblando Servicios, Planes y Horarios...');
  const serviciosData = [
    { nombre: 'KAPAP & Combate Táctico', descripcion: 'Sistema militar israelí de combate cuerpo a cuerpo y desarme', cupo_maximo: 35 },
    { nombre: 'Krav Maga Operativo', descripcion: 'Defensa personal reactiva para situaciones de alto riesgo', cupo_maximo: 30 },
    { nombre: 'Boxeo Tradicional & Olímpico', descripcion: 'Técnica de golpeo, esquiva y acondicionamiento cardiovascular', cupo_maximo: 40 },
    { nombre: 'Brazilian Jiu-Jitsu (BJJ)', descripcion: 'Lucha en el suelo, palancas articulares y sumisiones', cupo_maximo: 25 },
    { nombre: 'Kickboxing & K-1 Rules', descripcion: 'Combinación de boxeo occidental con patadas de karate y muay thai', cupo_maximo: 30 },
    { nombre: 'MMA (Artes Marciales Mixtas)', descripcion: 'Integración completa de striking, derribos y lucha de piso', cupo_maximo: 25 },
    { nombre: 'Crossfit Operativo & Fuerza', descripcion: 'Entrenamiento de alta intensidad funcional y levantamiento', cupo_maximo: 20 },
    { nombre: 'Defensa Personal Femenina', descripcion: 'Protocolos de escape, prevención y neutralización de agresiones', cupo_maximo: 30 },
  ];

  const serviciosCreados: any[] = [];
  for (const s of serviciosData) {
    const item = await prisma.servicio.create({ data: s });
    serviciosCreados.push(item);
  }

  const planesCreados: any[] = [];
  for (const serv of serviciosCreados) {
    const planesDelServicio = [
      { tipo_plan: 'Clase Suelta / Por Hora', precio: new Prisma.Decimal('10.00'), matricula: null, kit_incluido: null },
      { tipo_plan: 'Plan Mensual Estándar', precio: new Prisma.Decimal('30.00'), matricula: new Prisma.Decimal('0.00'), kit_incluido: 'Camiseta Oficial KAPAP' },
      { tipo_plan: 'Plan Trimestral (3 Meses)', precio: new Prisma.Decimal('160.00'), matricula: new Prisma.Decimal('15.00'), kit_incluido: 'Camiseta + Vendas Elásticas' },
      { tipo_plan: 'Plan Semestral (6 Meses)', precio: new Prisma.Decimal('300.00'), matricula: new Prisma.Decimal('10.00'), kit_incluido: 'Kit Camiseta + Guantes de Sparring' },
      { tipo_plan: 'Plan Anual Black Belt', precio: new Prisma.Decimal('550.00'), matricula: new Prisma.Decimal('0.00'), kit_incluido: 'Kit Táctico Completo Oficial' },
    ];
    for (const p of planesDelServicio) {
      const plan = await prisma.plan.create({
        data: {
          servicio_id: serv.id,
          tipo_plan: p.tipo_plan,
          precio: p.precio,
          matricula: p.matricula,
          kit_incluido: p.kit_incluido,
          estado: true,
        }
      });
      planesCreados.push(plan);
    }
  }

  // --------------------------------------------------------------------------
  // PASO 8: EMPLEADOS, HORARIOS LABORALES Y ASIGNACIÓN DE CLASES
  // --------------------------------------------------------------------------
  console.log('\n👥 Poblando Personal y Horarios Laborales (con casos de cese laboral y horarios 06-08 / 16-22)...');
  const empleadosCreados: any[] = [];
  const cargoRecepcion = cargosCreados.find(c => c.nombre.includes('Recepcionista')) || cargosCreados[5];
  const cargoInstructor = cargosCreados.find(c => c.nombre.includes('Cinturón Negro')) || cargosCreados[0];

  // 1. Lorena Bravo Gaibor: Cese voluntario 20 Septiembre (3 semanas laboradas, 4 días a la semana)
  const lorena = await prisma.empleado.create({
    data: {
      nombre: 'Lorena Bravo Gaibor',
      cedula: '2012962987',
      telefono: '0983344556',
      cargo: cargoRecepcion.nombre,
      cargo_id: cargoRecepcion.id,
      frecuencia_pago: 'MENSUAL',
      salario_base: new Prisma.Decimal('460.00'),
      estado: false,
      fecha_inicio_labores: new Date('2026-09-01T08:00:00Z'),
      fecha_cese: new Date('2026-09-20T23:59:59Z'),
      motivo_cese: 'RENUNCIA_VOLUNTARIA',
      horario_laboral: 'Lunes a Jueves 06:00 - 08:00, 16:00 - 22:00',
    }
  });
  empleadosCreados.push(lorena);

  for (let dia = 1; dia <= 4; dia++) {
    await prisma.horarioEmpleado.create({
      data: {
        empleado_id: lorena.id,
        dia_semana: dia,
        hora_entrada: '06:00',
        hora_salida: '08:00',
      }
    });
    await prisma.horarioEmpleado.create({
      data: {
        empleado_id: lorena.id,
        dia_semana: dia,
        hora_entrada: '16:00',
        hora_salida: '22:00',
      }
    });
  }

  // 2. Sensei David Morales: Instructor con salida de viaje y membresías activas asignadas
  const davidSensei = await prisma.empleado.create({
    data: {
      nombre: 'David Morales Paredes',
      cedula: generarCedulaValida(250),
      telefono: '0939900112',
      cargo: cargoInstructor.nombre,
      cargo_id: cargoInstructor.id,
      frecuencia_pago: 'MENSUAL',
      salario_base: new Prisma.Decimal('800.00'),
      estado: false,
      fecha_inicio_labores: new Date('2026-01-15T08:00:00Z'),
      fecha_cese: new Date('2026-09-23T23:59:59Z'),
      motivo_cese: 'SALIDA_POR_VIAJE',
      horario_laboral: 'Lunes a Viernes 06:00 - 08:00, 16:00 - 22:00',
    }
  });
  empleadosCreados.push(davidSensei);

  for (let dia = 1; dia <= 5; dia++) {
    await prisma.horarioEmpleado.create({
      data: {
        empleado_id: davidSensei.id,
        dia_semana: dia,
        hora_entrada: '06:00',
        hora_salida: '08:00',
      }
    });
    await prisma.horarioEmpleado.create({
      data: {
        empleado_id: davidSensei.id,
        dia_semana: dia,
        hora_entrada: '16:00',
        hora_salida: '22:00',
      }
    });
  }

  // 3 a 15: 13 Empleados activos adicionales
  const frecuencias = ['MENSUAL', 'QUINCENAL', 'SEMANAL', 'MENSUAL'];
  for (let i = 3; i <= 15; i++) {
    const cargo = cargosCreados[(i - 1) % cargosCreados.length];
    const horarioEspecial = (i % 2 === 0);
    const emp = await prisma.empleado.create({
      data: {
        nombre: generarNombreCompleto(i + 220),
        cedula: generarCedulaValida(i + 400),
        telefono: generarTelefono(i + 400),
        cargo: cargo.nombre,
        cargo_id: cargo.id,
        frecuencia_pago: frecuencias[(i - 1) % frecuencias.length],
        salario_base: new Prisma.Decimal((cargo.sueldo_base / 100).toFixed(2)),
        estado: true,
        fecha_inicio_labores: new Date('2026-01-15T08:00:00Z'),
        horario_laboral: horarioEspecial ? 'Lunes a Jueves 06:00 - 08:00, 16:00 - 22:00' : 'Lunes a Viernes 07:00 - 16:00',
      }
    });
    empleadosCreados.push(emp);

    const maxDia = horarioEspecial ? 4 : 5;
    for (let dia = 1; dia <= maxDia; dia++) {
      if (horarioEspecial) {
        await prisma.horarioEmpleado.create({
          data: {
            empleado_id: emp.id,
            dia_semana: dia,
            hora_entrada: '06:00',
            hora_salida: '08:00',
          }
        });
        await prisma.horarioEmpleado.create({
          data: {
            empleado_id: emp.id,
            dia_semana: dia,
            hora_entrada: '16:00',
            hora_salida: '22:00',
          }
        });
      } else {
        await prisma.horarioEmpleado.create({
          data: {
            empleado_id: emp.id,
            dia_semana: dia,
            hora_entrada: '07:00',
            hora_salida: '16:00',
          }
        });
      }
    }
  }
  console.log(`✅ ${empleadosCreados.length} Empleados con sus horarios laborales semanales asignados.`);

  const esCargoInstructor = (nombreCargo: string) => {
    const c = (nombreCargo || '').trim().toLowerCase();
    return c.startsWith('instructor') || c.startsWith('entrenador');
  };

  const instructoresActivos = empleadosCreados.filter(e => 
    e.estado === true && esCargoInstructor(e.cargo)
  );
  console.log(`👨‍🏫 Instructores activos identificados: ${instructoresActivos.length} (excluye personal administrativo y de soporte)`);

  const horariosClaseCreados: any[] = [];
  const franjas = [
    { dias: 'Lunes, Miercoles, Viernes', ini: '06:00', fin: '07:30' },
    { dias: 'Lunes, Miercoles, Viernes', ini: '08:00', fin: '09:30' },
    { dias: 'Lunes, Miercoles, Viernes', ini: '18:00', fin: '19:30' },
    { dias: 'Lunes, Miercoles, Viernes', ini: '19:30', fin: '21:00' },
    { dias: 'Martes, Jueves, Sabado', ini: '07:00', fin: '08:30' },
    { dias: 'Martes, Jueves, Sabado', ini: '17:30', fin: '19:00' },
    { dias: 'Martes, Jueves, Sabado', ini: '19:00', fin: '20:30' },
    { dias: 'Sabado y Domingo', ini: '09:00', fin: '11:00' },
  ];

  let horarioCounter = 0;
  for (let sIdx = 0; sIdx < serviciosCreados.length; sIdx++) {
    const serv = serviciosCreados[sIdx];
    for (let f = 0; f < 3; f++) {
      const franja = franjas[(horarioCounter++) % franjas.length];

      let instructorId: number | null = null;
      if (sIdx === 0 && f === 0) {
        // Asignar Sensei David en la primera clase de KAPAP para disparar caso de cese laboral con alumnos
        instructorId = davidSensei.id;
      } else if (sIdx === serviciosCreados.length - 1 && f === 2) {
        // Una clase deliberadamente sin docente para probar el bloqueo en POS
        instructorId = null;
      } else {
        // Exclusivamente instructores/entrenadores activos
        const inst = instructoresActivos[horarioCounter % instructoresActivos.length];
        instructorId = inst.id;
      }

      const h = await prisma.horario.create({
        data: {
          servicio_id: serv.id,
          instructor_id: instructorId,
          dias: franja.dias,
          hora_inicio: franja.ini,
          hora_fin: franja.fin,
          cupo_maximo: serv.cupo_maximo,
          estado: true,
        }
      });
      horariosClaseCreados.push(h);
    }
  }
  console.log(`✅ ${horariosClaseCreados.length} Horarios de Clases asignados a los dojos (exclusivo a instructores).`);

  // --------------------------------------------------------------------------
  // PASO 9: 100 CLIENTES (ALUMNOS CON CÉDULA MÓDULO 10 REAL)
  // --------------------------------------------------------------------------
  console.log('\n🥋 Poblando 100 Clientes / Alumnos...');
  const clientesCreados: any[] = [];
  for (let i = 1; i <= 100; i++) {
    const cli = await prisma.cliente.create({
      data: {
        nombre: generarNombreCompleto(i + 50),
        cedula: generarCedulaValida(i + 40),
        telefono: generarTelefono(i + 40),
        contador_membresias: 0,
        estado: true,
      }
    });
    clientesCreados.push(cli);
  }
  console.log(`✅ 100 Clientes creados con cédulas ecuatorianas válidas.`);

  // --------------------------------------------------------------------------
  // PASO 10: CAJAS Y TURNOS HISTÓRICOS Y ACTUALES
  // --------------------------------------------------------------------------
  console.log('\n💰 Poblando Turnos de Caja (Aperturas y Arqueos Duales)...');
  const cajasCreadas: any[] = [];
  const cajeros = [usuariosMap['andrea_cajera'], usuariosMap['marcos_pos'], usuariosMap['valeria_caja']];

  for (let i = 1; i <= 12; i++) {
    const cajero = cajeros[(i - 1) % cajeros.length];
    const fechaApertura = new Date(hoy.getTime() - ((14 - i) * 2 * 24 * 60 * 60 * 1000));
    const fechaCierre = new Date(fechaApertura.getTime() + (9 * 60 * 60 * 1000));

    const c = await prisma.caja.create({
      data: {
        usuario_id: cajero.id,
        fecha_apertura: fechaApertura,
        fecha_cierre: fechaCierre,
        monto_inicial: new Prisma.Decimal('100.00'),
      }
    });
    cajasCreadas.push(c);

    await prisma.movimientoCaja.create({
      data: {
        caja_id: c.id,
        tipo: 'INGRESO',
        monto: new Prisma.Decimal('20.00'),
        motivo: 'Fondo de cambio adicional en monedas',
        fecha_creacion: new Date(fechaApertura.getTime() + (60 * 60 * 1000)),
      }
    });

    if (i % 3 === 0) {
      await prisma.movimientoCaja.create({
        data: {
          caja_id: c.id,
          tipo: 'EGRESO',
          monto: new Prisma.Decimal('15.00'),
          motivo: 'Compra menor de botellones de agua e insumos de limpieza',
          fecha_creacion: new Date(fechaApertura.getTime() + (4 * 60 * 60 * 1000)),
        }
      });
    }
  }

  const cajaAbiertaHoy = await prisma.caja.create({
    data: {
      usuario_id: cajeros[0].id,
      fecha_apertura: new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 7, 30, 0),
      fecha_cierre: null,
      monto_inicial: new Prisma.Decimal('150.00'),
    }
  });
  cajasCreadas.push(cajaAbiertaHoy);
  console.log(`✅ ${cajasCreadas.length} Cajas creadas (12 cerradas con arqueo y 1 abierta para hoy).`);

  // --------------------------------------------------------------------------
  // PASO 11: 100 MEMBRESÍAS CON VARIACIONES REALISTAS (STACKING, ACTIVAS, VENCIDAS, CANCELADAS)
  // --------------------------------------------------------------------------
  console.log('\n🎟️ Poblando 100 Membresías con Stacking Temporal y Cancelaciones...');
  const membresiasCreadas: any[] = [];
  const horarioSenseiDavid = horariosClaseCreados.find(h => h.instructor_id === davidSensei.id) || horariosClaseCreados[0];
  const horariosValidosConDocente = horariosClaseCreados.filter(h => h.instructor_id !== null && h.instructor_id !== davidSensei.id);
  const planMensual30 = planesCreados.find(p => p.tipo_plan === 'Plan Mensual Estándar') || planesCreados[1];

  for (let i = 1; i <= 100; i++) {
    const cliente = clientesCreados[(i - 1) % clientesCreados.length];
    const plan = planesCreados[(i - 1) % planesCreados.length];
    const horario = horariosValidosConDocente[(i - 1) % horariosValidosConDocente.length];

    // Primeros 4 alumnos asignados a clase de Sensei David con plan mensual de $30 (activa reembolso docente de $7.50)
    if (i <= 4) {
      const mem = await prisma.membresia.create({
        data: {
          cliente_id: cliente.id,
          plan_id: planMensual30.id,
          horario_id: horarioSenseiDavid.id,
          fecha_inicio: new Date('2026-09-01T08:00:00Z'),
          fecha_fin: new Date('2026-09-30T23:59:59Z'),
          estado: 'ACTIVA',
        }
      });
      membresiasCreadas.push(mem);
      continue;
    }

    let estadoMembresia = 'ACTIVA';
    let fechaInicio = new Date('2026-09-01T08:00:00Z');
    let fechaFin: Date | null = new Date('2026-10-01T23:59:59Z');

    if (plan.tipo_plan.includes('Clase Suelta')) {
      fechaInicio = new Date(hoy.getTime() - ((i % 15) * 24 * 60 * 60 * 1000));
      fechaFin = new Date(fechaInicio.getFullYear(), fechaInicio.getMonth(), fechaInicio.getDate(), 23, 59, 59);
      estadoMembresia = fechaFin < hoy ? 'VENCIDA' : 'ACTIVA';
    } else if (i >= 20 && i <= 30) {
      fechaInicio = new Date(hoy.getTime() - (28 * 24 * 60 * 60 * 1000));
      const diasHastaVencer = (i % 2) + 1;
      fechaFin = new Date(hoy.getTime() + (diasHastaVencer * 24 * 60 * 60 * 1000));
      estadoMembresia = 'ACTIVA';
    } else if (i >= 31 && i <= 60) {
      fechaInicio = new Date('2026-06-01T08:00:00Z');
      fechaFin = new Date('2026-07-01T23:59:59Z');
      estadoMembresia = 'VENCIDA';
    } else if (i >= 61 && i <= 70) {
      fechaInicio = new Date('2026-08-01T08:00:00Z');
      fechaFin = new Date('2026-09-01T23:59:59Z');
      estadoMembresia = 'CANCELADA';
    } else if (i >= 71 && i <= 73) {
      if (i === 71) {
        fechaInicio = new Date('2026-09-01T08:00:00Z');
        fechaFin = new Date('2026-09-30T23:59:59Z');
        estadoMembresia = 'ACTIVA';
      } else if (i === 72) {
        fechaInicio = new Date('2026-10-01T00:00:00Z');
        fechaFin = new Date('2026-10-31T23:59:59Z');
        estadoMembresia = 'ACTIVA';
      } else {
        fechaInicio = new Date('2026-11-01T00:00:00Z');
        fechaFin = new Date('2026-11-30T23:59:59Z');
        estadoMembresia = 'ACTIVA';
      }
    } else {
      fechaInicio = new Date('2026-09-10T08:00:00Z');
      fechaFin = new Date('2026-10-10T23:59:59Z');
      estadoMembresia = 'ACTIVA';
    }

    const mem = await prisma.membresia.create({
      data: {
        cliente_id: cliente.id,
        plan_id: plan.id,
        horario_id: horario.id,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
        estado: estadoMembresia,
      }
    });
    membresiasCreadas.push(mem);
  }
  console.log(`✅ 100 Membresías creadas (incluyendo Stacking temporal y alertas por caducar).`);

  // --------------------------------------------------------------------------
  // PASO 12: 100 VENTAS EN EL POS, DETALLES Y PAGOS
  // --------------------------------------------------------------------------
  console.log('\n🛒 Poblando 100 Ventas en el POS con Pagos y Kardex Integrado...');
  const ventasCreadas: any[] = [];
  const kardexMovimientos: any[] = [];

  console.log('📥 Generando compras iniciales y reabastecimiento en Kardex (ENTRADA)...');
  for (let i = 0; i < productosCreados.length; i++) {
    const prod = productosCreados[i];
    const prov = proveedoresCreados[i % proveedoresCreados.length];
    const cantEntrada = 50 + (i % 50);

    const movKardex = await prisma.movimientoInventario.create({
      data: {
        producto_id: prod.id,
        tipo: 'ENTRADA',
        cantidad: cantEntrada,
        motivo: `Compra inicial y abastecimiento factura prov #${prov.id}`,
        lote: `LOTE-2026-${100 + i}`,
        fecha_caducidad: prod.fecha_vencimiento,
        usuario_id: adminSuper.id,
        fecha_creacion: new Date('2026-06-15T10:00:00Z'),
      }
    });
    kardexMovimientos.push(movKardex);
  }

  for (let i = 1; i <= 100; i++) {
    const caja = cajasCreadas[(i - 1) % cajasCreadas.length];
    const cliente = (i % 5 === 0) ? null : clientesCreados[(i - 1) % clientesCreados.length];
    const fechaVenta = new Date(caja.fecha_apertura.getTime() + ((i % 8) * 45 * 60 * 1000));

    let tipoVenta = 'PRODUCTO';
    let totalVentaNum = 0;
    const detallesData: any[] = [];

    if (i <= 50) {
      tipoVenta = 'PRODUCTO';
      const prod1 = productosCreados[(i * 3) % productosCreados.length];
      const cant1 = (i % 3) + 1;
      const sub1 = Number((cant1 * (prod1.precio_1 / 100)).toFixed(2));
      totalVentaNum += sub1;
      detallesData.push({ producto_id: prod1.id, cantidad: cant1, precio_unitario: new Prisma.Decimal((prod1.precio_1 / 100).toFixed(2)), subtotal: new Prisma.Decimal(sub1.toFixed(2)) });

      if (i % 2 === 0) {
        const prod2 = productosCreados[(i * 7) % productosCreados.length];
        const cant2 = 1;
        const sub2 = Number((prod2.precio_1 / 100).toFixed(2));
        totalVentaNum += sub2;
        detallesData.push({ producto_id: prod2.id, cantidad: cant2, precio_unitario: new Prisma.Decimal((prod2.precio_1 / 100).toFixed(2)), subtotal: new Prisma.Decimal(sub2.toFixed(2)) });
      }
    } else if (i <= 85) {
      tipoVenta = 'MEMBRESIA';
      const mem = membresiasCreadas[i - 51];
      const plan = planesCreados.find(p => p.id === mem.plan_id)!;
      const totalMem = Number(plan.precio) + Number(plan.matricula || 0);
      totalVentaNum = totalMem;
      detallesData.push({ producto_id: null, cantidad: 1, precio_unitario: new Prisma.Decimal(totalMem.toFixed(2)), subtotal: new Prisma.Decimal(totalMem.toFixed(2)) });
    } else {
      tipoVenta = 'MIXTA';
      const mem = membresiasCreadas[i - 51];
      const plan = planesCreados.find(p => p.id === mem.plan_id)!;
      const totalMem = Number(plan.precio) + Number(plan.matricula || 0);
      totalVentaNum += totalMem;
      detallesData.push({ producto_id: null, cantidad: 1, precio_unitario: new Prisma.Decimal(totalMem.toFixed(2)), subtotal: new Prisma.Decimal(totalMem.toFixed(2)) });

      const prod = productosCreados[i % productosCreados.length];
      const subProd = Number((prod.precio_1 / 100).toFixed(2));
      totalVentaNum += subProd;
      detallesData.push({ producto_id: prod.id, cantidad: 1, precio_unitario: new Prisma.Decimal(subProd.toFixed(2)), subtotal: new Prisma.Decimal(subProd.toFixed(2)) });
    }

    const venta = await prisma.venta.create({
      data: {
        cliente_id: cliente ? cliente.id : null,
        caja_id: caja.id,
        membresia_id: (tipoVenta !== 'PRODUCTO') ? membresiasCreadas[(i - 51) % membresiasCreadas.length]?.id : null,
        total: new Prisma.Decimal(totalVentaNum.toFixed(2)),
        tipo_venta: tipoVenta,
        fecha_creacion: fechaVenta,
      }
    });
    ventasCreadas.push(venta);

    for (const d of detallesData) {
      await prisma.detalleVenta.create({
        data: {
          venta_id: venta.id,
          producto_id: d.producto_id,
          cantidad: d.cantidad,
          precio_unitario: d.precio_unitario,
          subtotal: d.subtotal,
        }
      });

      if (d.producto_id) {
        const kSalida = await prisma.movimientoInventario.create({
          data: {
            producto_id: d.producto_id,
            tipo: 'SALIDA_VENTA',
            cantidad: d.cantidad,
            motivo: `Venta POS Factura #${venta.id}`,
            usuario_id: caja.usuario_id,
            fecha_creacion: fechaVenta,
          }
        });
        kardexMovimientos.push(kSalida);
      }
    }

    const metodosActivos = metodosPagoCreados.filter(m => m.activo);
    if (i % 6 === 0) {
      const mitad = Number((totalVentaNum / 2).toFixed(2));
      const restante = Number((totalVentaNum - mitad).toFixed(2));

      await prisma.pago.create({
        data: {
          venta_id: venta.id,
          metodo_pago_id: metodosActivos[0].id,
          monto: new Prisma.Decimal(mitad.toFixed(2)),
          vuelto: new Prisma.Decimal('0.00'),
          fecha_creacion: fechaVenta,
        }
      });

      await prisma.pago.create({
        data: {
          venta_id: venta.id,
          metodo_pago_id: metodosActivos[1].id,
          monto: new Prisma.Decimal(restante.toFixed(2)),
          vuelto: new Prisma.Decimal('0.00'),
          referencia: `DEP-SPLIT-${100000 + i}`,
          comprobante_url: `/comprobantes/pago_split_${venta.id}.pdf`,
          fecha_creacion: fechaVenta,
        }
      });
    } else if (i % 2 === 0) {
      const montoRecibido = Math.ceil(totalVentaNum / 10) * 10 + 10;
      const vuelto = Number((montoRecibido - totalVentaNum).toFixed(2));

      await prisma.pago.create({
        data: {
          venta_id: venta.id,
          metodo_pago_id: metodosActivos[0].id,
          monto: new Prisma.Decimal(montoRecibido.toFixed(2)),
          vuelto: new Prisma.Decimal(vuelto.toFixed(2)),
          fecha_creacion: fechaVenta,
        }
      });
    } else {
      const metodoSel = metodosActivos[i % metodosActivos.length];
      await prisma.pago.create({
        data: {
          venta_id: venta.id,
          metodo_pago_id: metodoSel.id,
          monto: new Prisma.Decimal(totalVentaNum.toFixed(2)),
          vuelto: new Prisma.Decimal('0.00'),
          referencia: `TRX-${202600 + i}`,
          comprobante_url: metodoSel.requiere_comprobante ? `/comprobantes/fact_${venta.id}.jpg` : null,
          fecha_creacion: fechaVenta,
        }
      });
    }
  }
  console.log(`✅ 100 Ventas y Pagos registrados en el POS con trazabilidad completa.`);

  // --------------------------------------------------------------------------
  // PASO 13: 20 DEVOLUCIONES REALISTAS (BUENO -> KARDEX REINGRESO, DANADO -> MERMA)
  // --------------------------------------------------------------------------
  console.log('\n🔄 Poblando Devoluciones y Auditoría Post-Venta...');
  const devolucionesCreadas: any[] = [];
  const motivosDev = [
    'Talla de guantes no ajustó correctamente al alumno',
    'Frasco de proteína venía con sello roto de fábrica',
    'Cliente presentó certificado médico y no puede continuar',
    'Defecto de costura en lycra de compresión',
    'Alumno solicitó cambio de color de kimono',
    'Error en selección de producto en mostrador',
  ];

  const detallesFisicos = await prisma.detalleVenta.findMany({
    where: { producto_id: { not: null } },
    include: { venta: true, producto: true },
    take: 20,
  });

  for (let i = 0; i < detallesFisicos.length; i++) {
    const det = detallesFisicos[i];
    const estadoProd = (i % 2 === 0) ? 'BUENO' : 'DANADO';
    const cantDev = 1;
    const montoReembolsoCentavos = Math.round(Number(det.precio_unitario) * 100);

    const dev = await prisma.devolucion.create({
      data: {
        venta_id: det.venta_id,
        detalle_venta_id: det.id,
        cantidad_devuelta: cantDev,
        monto_reembolsado: montoReembolsoCentavos,
        metodo_pago_id: metodosPagoCreados[0].id,
        motivo: motivosDev[i % motivosDev.length],
        estado_producto: estadoProd,
        usuario_id: usuariosMap['andrea_cajera'].id,
        fecha_creacion: new Date(det.venta.fecha_creacion.getTime() + (24 * 60 * 60 * 1000)),
      }
    });
    devolucionesCreadas.push(dev);

    if (estadoProd === 'BUENO') {
      const kDev = await prisma.movimientoInventario.create({
        data: {
          producto_id: det.producto_id!,
          tipo: 'ENTRADA',
          cantidad: cantDev,
          motivo: `Devolución Aprobada Factura #${det.venta_id} (Estado BUENO)`,
          usuario_id: usuariosMap['andrea_cajera'].id,
          fecha_creacion: dev.fecha_creacion,
        }
      });
      kardexMovimientos.push(kDev);
    } else {
      const kDano = await prisma.movimientoInventario.create({
        data: {
          producto_id: det.producto_id!,
          tipo: 'AJUSTE_MERMA',
          cantidad: cantDev,
          motivo: `Baja por Producto Dañado Factura #${det.venta_id} - ${dev.motivo}`,
          usuario_id: adminSuper.id,
          fecha_creacion: dev.fecha_creacion,
        }
      });
      kardexMovimientos.push(kDano);
    }
  }
  console.log(`✅ ${devolucionesCreadas.length} Devoluciones registradas (BUENO y DANADO con Kardex correspondiente).`);

  // --------------------------------------------------------------------------
  // PASO 14: ASISTENCIAS LABORALES (EXTRAS 1.5X, FALTAS Y JORNADAS ORDINARIAS)
  // --------------------------------------------------------------------------
  console.log('\n⏱️ Poblando 120+ Registros de Asistencia con Horas Extras y Faltas...');
  const asistenciasCreadas: any[] = [];

  for (let empIdx = 0; empIdx < empleadosCreados.length; empIdx++) {
    const emp = empleadosCreados[empIdx];

    // Caso especial 1: Lorena Bravo Gaibor (Laboró completo del 1 al 20 de Septiembre, Mon-Thu)
    if (emp.nombre.includes('Lorena Bravo')) {
      const fechasLorena = [
        '2026-09-01', '2026-09-02', '2026-09-03',
        '2026-09-07', '2026-09-08', '2026-09-09', '2026-09-10',
        '2026-09-14', '2026-09-15', '2026-09-16', '2026-09-17'
      ];
      for (const dStr of fechasLorena) {
        const asist = await prisma.asistencia.create({
          data: {
            empleado_id: emp.id,
            fecha: new Date(`${dStr}T10:00:00Z`),
            hora_entrada: '06:00',
            hora_salida: '22:00',
            horas_trabajadas: new Prisma.Decimal('8.00'),
            detalles_horas: JSON.stringify(['06:00-08:00', '16:00-22:00']),
            observacion: 'Jornada matutina y vespertina completada con normalidad',
          }
        });
        asistenciasCreadas.push(asist);
      }
      continue;
    }

    // Caso especial 2: Sensei David Morales (Laboró completo del 1 al 23 de Septiembre, Mon-Fri)
    if (emp.nombre.includes('David Morales')) {
      const fechasDavid = [
        '2026-09-01', '2026-09-02', '2026-09-03', '2026-09-04',
        '2026-09-07', '2026-09-08', '2026-09-09', '2026-09-10', '2026-09-11',
        '2026-09-14', '2026-09-15', '2026-09-16', '2026-09-17', '2026-09-18',
        '2026-09-21', '2026-09-22', '2026-09-23'
      ];
      for (const dStr of fechasDavid) {
        const asist = await prisma.asistencia.create({
          data: {
            empleado_id: emp.id,
            fecha: new Date(`${dStr}T10:00:00Z`),
            hora_entrada: '06:00',
            hora_salida: '22:00',
            horas_trabajadas: new Prisma.Decimal('8.00'),
            detalles_horas: JSON.stringify(['06:00-08:00', '16:00-22:00']),
            observacion: 'Jornadas de clases e instrucción completadas',
          }
        });
        asistenciasCreadas.push(asist);
      }
      continue;
    }

    // Empleados activos restantes
    for (let d = 1; d <= 12; d++) {
      const fechaAsist = new Date(hoy.getTime() - ((14 - d) * 24 * 60 * 60 * 1000));
      if (fechaAsist.getDay() === 0) continue;

      let horasTrabajadas = 8.0;
      let detalleHorasJson: string | null = JSON.stringify(['06:00-08:00', '16:00-22:00']);
      let obs: string | null = 'Jornada completada con normalidad';

      if ((empIdx + d) % 5 === 0) {
        horasTrabajadas = 10.5;
        detalleHorasJson = JSON.stringify(['06:00-08:00', '16:00-22:00', '22:00-23:30 (Extra 1.5x)']);
        obs = 'Horas extras autorizadas por torneo y guardia vespertina';
      } else if ((empIdx + d) % 9 === 0) {
        horasTrabajadas = 0;
        detalleHorasJson = null;
        obs = 'Falta Injustificada - No se presentó al turno asignado';
      }

      const asist = await prisma.asistencia.create({
        data: {
          empleado_id: emp.id,
          fecha: fechaAsist,
          hora_entrada: horasTrabajadas > 0 ? '06:00' : null,
          hora_salida: horasTrabajadas > 0 ? (horasTrabajadas > 8 ? '23:30' : '22:00') : null,
          horas_trabajadas: new Prisma.Decimal(horasTrabajadas.toFixed(2)),
          detalles_horas: detalleHorasJson,
          observacion: obs,
        }
      });
      asistenciasCreadas.push(asist);
    }
  }
  console.log(`✅ ${asistenciasCreadas.length} Registros de Asistencia creados.`);

  // --------------------------------------------------------------------------
  // PASO 15: NÓMINA (PAGADO, PARCIAL CON ABONOS Y PENDIENTE)
  // --------------------------------------------------------------------------
  console.log('\n💵 Poblando Liquidaciones de Nómina y Abonos Bancarios...');
  const nominasCreadas: any[] = [];
  const periodos = ['2026-07 (Julio)', '2026-08 (Agosto)', '2026-09 (Septiembre en Curso)'];

  for (let empIdx = 0; empIdx < empleadosCreados.length; empIdx++) {
    const emp = empleadosCreados[empIdx];
    const sueldoBaseNum = Number(emp.salario_base);

    for (let pIdx = 0; pIdx < periodos.length; pIdx++) {
      const periodo = periodos[pIdx];

      // Caso especial: Lorena Bravo Gaibor en Septiembre (retiro voluntario al 20/09, 3 semanas laboradas = $300)
      if (emp.nombre.includes('Lorena Bravo') && pIdx === 2) {
        const pagoLorena = await prisma.pagoEmpleado.create({
          data: {
            empleado_id: emp.id,
            periodo: periodo,
            tipo_periodo: emp.frecuencia_pago,
            fecha_inicio: new Date('2026-09-01T08:00:00Z'),
            fecha_fin: new Date('2026-09-30T23:59:59Z'),
            horas: new Prisma.Decimal('96.00'),
            monto_base: new Prisma.Decimal('300.00'),
            bonos: new Prisma.Decimal('0.00'),
            deducciones: new Prisma.Decimal('0.00'),
            total: new Prisma.Decimal('300.00'),
            monto_pagado: new Prisma.Decimal('0.00'),
            saldo_pendiente: new Prisma.Decimal('300.00'),
            estado: 'PENDIENTE',
            metodo_pago: 'TRANSFERENCIA',
            referencia_pago: null,
            fecha_pago: null,
            notas: 'Liquidación proporcional por retiro voluntario al 20/09/2026 (3 semanas laboradas, semana 4 cese sin penalizaciones)',
          }
        });
        nominasCreadas.push(pagoLorena);

        await prisma.detallePagoEmpleado.create({
          data: {
            pago_empleado_id: pagoLorena.id,
            tipo: 'INGRESO',
            concepto: 'Liquidación Proporcional (3 Semanas Efectivas)',
            monto: new Prisma.Decimal('300.00'),
          }
        });
        continue;
      }

      let estadoNomina = 'PAGADO';
      let bonos = 0;
      let deducciones = 0;

      if (pIdx === 2) {
        if (empIdx % 3 === 0) {
          estadoNomina = 'PENDIENTE';
        } else if (empIdx % 3 === 1) {
          estadoNomina = 'PARCIAL';
        } else {
          estadoNomina = 'PAGADO';
        }
      }

      if (empIdx % 2 === 0) {
        bonos = 65.50;
      }
      if (empIdx % 4 === 0) {
        deducciones = 30.00;
      }

      const totalNominaNum = Number((sueldoBaseNum + bonos - deducciones).toFixed(2));
      let montoPagadoNum = 0;
      let saldoPendienteNum = totalNominaNum;

      if (estadoNomina === 'PAGADO') {
        montoPagadoNum = totalNominaNum;
        saldoPendienteNum = 0;
      } else if (estadoNomina === 'PARCIAL') {
        montoPagadoNum = Number((totalNominaNum / 2).toFixed(2));
        saldoPendienteNum = Number((totalNominaNum - montoPagadoNum).toFixed(2));
      } else {
        montoPagadoNum = 0;
        saldoPendienteNum = totalNominaNum;
      }

      const pagoEmp = await prisma.pagoEmpleado.create({
        data: {
          empleado_id: emp.id,
          periodo: periodo,
          tipo_periodo: emp.frecuencia_pago,
          fecha_inicio: new Date(2026, 6 + pIdx, 1),
          fecha_fin: new Date(2026, 6 + pIdx + 1, 0),
          horas: new Prisma.Decimal('160.00'),
          monto_base: new Prisma.Decimal(sueldoBaseNum.toFixed(2)),
          bonos: new Prisma.Decimal(bonos.toFixed(2)),
          deducciones: new Prisma.Decimal(deducciones.toFixed(2)),
          total: new Prisma.Decimal(totalNominaNum.toFixed(2)),
          monto_pagado: new Prisma.Decimal(montoPagadoNum.toFixed(2)),
          saldo_pendiente: new Prisma.Decimal(saldoPendienteNum.toFixed(2)),
          estado: estadoNomina,
          metodo_pago: 'TRANSFERENCIA',
          referencia_pago: estadoNomina !== 'PENDIENTE' ? `NOM-PICHINCHA-${202600 + emp.id * 10 + pIdx}` : null,
          fecha_pago: estadoNomina !== 'PENDIENTE' ? new Date(2026, 6 + pIdx + 1, 2) : null,
          notas: `Liquidación mensual de haberes periodo ${periodo}`,
        }
      });
      nominasCreadas.push(pagoEmp);

      await prisma.detallePagoEmpleado.create({
        data: {
          pago_empleado_id: pagoEmp.id,
          tipo: 'INGRESO',
          concepto: 'Sueldo Base Mensual',
          monto: new Prisma.Decimal(sueldoBaseNum.toFixed(2)),
        }
      });

      if (bonos > 0) {
        await prisma.detallePagoEmpleado.create({
          data: {
            pago_empleado_id: pagoEmp.id,
            tipo: 'INGRESO',
            concepto: 'Horas Extras y Suplementarias (Factor 1.5x)',
            monto: new Prisma.Decimal(bonos.toFixed(2)),
          }
        });
      }

      if (deducciones > 0) {
        await prisma.detallePagoEmpleado.create({
          data: {
            pago_empleado_id: pagoEmp.id,
            tipo: 'DEDUCCION',
            concepto: 'Deducción por inasistencia injustificada',
            monto: new Prisma.Decimal(deducciones.toFixed(2)),
          }
        });
      }

      if (montoPagadoNum > 0) {
        await prisma.abonoPagoEmpleado.create({
          data: {
            pago_empleado_id: pagoEmp.id,
            monto: new Prisma.Decimal(montoPagadoNum.toFixed(2)),
            metodo_pago: 'TRANSFERENCIA',
            referencia: `TRANS-BANCO-PICHINCHA-${9000 + pagoEmp.id}`,
            observacion: estadoNomina === 'PARCIAL' ? 'Primer abono de quincena' : 'Pago total completado',
            comprobante_url: `/comprobantes/nomina_${pagoEmp.id}.pdf`,
            fecha_pago: new Date(2026, 6 + pIdx + 1, 2),
          }
        });
      }
    }
  }
  console.log(`✅ ${nominasCreadas.length} Liquidaciones de Nómina con sus detalles y abonos creadas.`);

  // --------------------------------------------------------------------------
  // RESUMEN FINAL DE LA AUDITORÍA DE POBLADO
  // --------------------------------------------------------------------------
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log('\n============================================================');
  console.log(`🎉 POBLADO MASIVO REALISTA COMPLETADO EN ${elapsed} SEGUNDOS`);
  console.log('============================================================');
  console.log(`• Usuarios:             ${Object.keys(usuariosMap).length}`);
  console.log(`• Cargos:               ${cargosCreados.length}`);
  console.log(`• Métodos de Pago:      ${metodosPagoCreados.length} (8 activos, 2 inactivos)`);
  console.log(`• Proveedores:          ${proveedoresCreados.length} (RUC oficial válido)`);
  console.log(`• Marcas:               ${marcasCreadas.length}`);
  console.log(`• Categorías:           ${categoriasCreadas.length}`);
  console.log(`• Presentaciones:       ${presentacionesCreadas.length}`);
  console.log(`• Productos:            ${productosCreados.length} (40 perecederos, alertas configuradas)`);
  console.log(`• Servicios & Planes:   ${serviciosCreados.length} servicios, ${planesCreados.length} planes`);
  console.log(`• Horarios de Dojo:     ${horariosClaseCreados.length}`);
  console.log(`• Empleados:            ${empleadosCreados.length}`);
  console.log(`• Clientes:             ${clientesCreados.length} (Cédulas Módulo 10 válidas)`);
  console.log(`• Cajas Registradoras:  ${cajasCreadas.length} (12 cerradas, 1 abierta hoy)`);
  console.log(`• Membresías:           ${membresiasCreadas.length} (Stacking, por vencer, canceladas)`);
  console.log(`• Ventas POS:           ${ventasCreadas.length}`);
  console.log(`• Devoluciones:         ${devolucionesCreadas.length} (BUENO -> Kardex, DANADO -> Merma)`);
  console.log(`• Movimientos Kardex:   ${kardexMovimientos.length}`);
  console.log(`• Asistencias:          ${asistenciasCreadas.length}`);
  console.log(`• Nóminas & Abonos:     ${nominasCreadas.length}`);
  console.log('============================================================\n');
}

main()
  .catch((e) => {
    console.error('❌ Error fatal en el poblado masivo:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
