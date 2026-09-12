# 🥋 KAPAP (POS & ACADEMY) — Documentación Técnica del Proyecto

> **Estado del Proyecto:** 🟢 En Producción / Desarrollo Activo  
> **Organización:** JSC JavicSoftCode  
> **Versión Actual:** v1.5.0-enterprise

Sistema de gestión empresarial integral diseñado para academias de artes marciales, centros de combate táctico y clubes de fitness. Integra punto de venta en tiempo real (POS) con generación de tickets térmicos oficiales de 80mm y PDF digital, gestión completa de devoluciones y reembolsos con protección de idempotencia y consolidación de auditoría contable, módulo dedicado de Reportes e Historial de Facturación, control de clientes y membresías con aforo dinámico, inventario sincronizado con Kardex inmutable y control de mermas, gestión comercial de compras, marcas y proveedores, arqueos y turnos de caja, fichas de personal con calendario interactivo de horarios semanales y control de asistencia laboral por franjas, liquidación automatizada de nóminas con abonos parciales, auditoría de eventos con telemetría de navegación, y catálogo unificado de métodos de pago (POS & Nómina).

---

## 🛠️ 1. Stack Tecnológico

| Capa | Tecnología | Descripción / Rol |
|---|---|---|
| **Backend Runtime** | **Node.js (LTS v20+)** | Entorno de ejecución en servidor de alto rendimiento |
| **Backend Framework** | **Express + TypeScript** | Servidor HTTP RESTful estructurado con tipado estático estricto |
| **ORM / Base de Datos** | **Prisma v7 + Better-SQLite3 / PostgreSQL** | Modelado relacional con adaptador nativo SQLite en desarrollo y compatibilidad productiva con PostgreSQL |
| **Idempotencia & Concurrencia** | **Custom Idempotency Store (`requireIdempotency`)** | Control estricto anti doble-registro para cobros y reembolsos concurrentes |
| **Seguridad HTTP** | **Helmet + Rate Limiting** | Cabeceras HTTP seguras, política CORS restringida y limitación de 20k peticiones/min |
| **Validación de Esquemas** | **Zod / Custom Validators** | Validación estricta, sanitización de payloads y algoritmo módulo 10 de cédulas ecuatorianas |
| **Seguridad & Tokens** | **JWT (`jsonwebtoken`) + Bcrypt** | Autenticación criptográfica con expiración controlada y hash salteado de contraseñas |
| **Anti-Inyección SQL** | **Custom Middleware (`antiSqlInjection`)** | Inspección en tiempo real de payloads contra vectores de inyección SQL |
| **Frontend Framework** | **React 18 + TypeScript + Vite** | SPA reactiva con arquitectura orientada a características (`features/`) y code-splitting vía `React.lazy` |
| **Gestión de Estado** | **Zustand** | Estado global atómico y reactivo para autenticación y sesiones |
| **Enrutamiento** | **React Router DOM v6** | Enrutamiento protegido y ofuscado con hashes criptográficos (`SEC_ROUTES`) |
| **Estilos & UI** | **Vanilla CSS + Design Tokens** | Sistema de diseño dark enterprise personalizado con tokens CSS, resplandores glow y cero dependencias de Tailwind |
| **Iconografía** | **Lucide React** | Iconografía SVG estandarizada y coherente en todos los módulos |
| **Generación PDF & Térmica** | **jsPDF** | Motor de renderizado vectorial de alta precisión para tickets térmicos de 80mm y comprobantes oficiales |

---

## 🏗️ 2. Arquitectura de Software Implementada

### Backend N-Tier & Normalización de Datos
1. **Capa de Rutas (`routes/`)**: Endpoints RESTful protegidos por middlewares de autenticación (`auth.middleware.ts`), idempotencia (`idempotency.middleware.ts`), logging (`logger.middleware.ts`) y validación de parámetros.
2. **Capa de Controladores (`controllers/`)**: Lógica de negocio transaccional con `prisma.$transaction`, validaciones de unicidad case-insensitive (`.trim().toLowerCase()`), ordenamiento cronológico reactivo (`orderBy: { fecha_actualizacion: 'desc' }`) y consolidación analítica.
3. **Capa de Persistencia (Prisma ORM — 26 Modelos)**: Modelado fuertemente tipado con índices únicos `@unique` en campos clave (`nombre`, `cedula`, `username`), integridad referencial, soft-delete (`eliminado: Boolean`) y cascada en modelos dependientes (`onDelete: Cascade`).
4. **Capa de Middlewares & Seguridad**:
   - `requireIdempotency`: Previene el doble cobro o doble reembolso generado por rebotes de red o doble clic mediante tokens en cabeceras `x-idempotency-key`.
   - `antiSqlInjection`: Filtrado sintáctico de patrones maliciosos en cuerpo, parámetros y consultas.
   - `requestLogger`: Trazabilidad completa con IP de cliente, timestamp, verbo HTTP, ruta y latencia en milisegundos.
5. **Capa de Utilidades (`utils/`)**: Módulos especializados para zonas horarias (`dateUtils.ts`), manejo global de excepciones (`errorHandler.ts`), formateo telefónico (`phoneValidator.ts`) y normalización bancaria.

### Frontend Modular y Feature-First
La interfaz de usuario implementa una separación limpia entre componentes transversales (`src/components/`) y módulos funcionales desacoplados (`src/features/`):

* **Arquitectura por Características (`src/features/`)**:
  - `features/reportes/`: Componentes aislados para `VentasTab`, `DevolucionesTab`, `ReportesHeaderBar` y `ReporteModals`.
  - `features/rrhh-nomina/`: Módulos de `StaffTab`, `RolesTab`, `NominaTab`, `AsistenciaModal`, `EmpleadoModals`, `PagoModals` y `UsuarioModals`.
  - `features/catalogos-rrhh/`: Pestañas y modales para `DisciplinasTab`, `MetodosPagoTab`, `CargoModals` y `MetodoModals`.
  - `features/auth/`: Formularios desacoplados de `LoginForm`, `RegisterForm` y envoltorio `AuthCard`.

* **Componentes Globales Reutilizables (`src/components/`)**:
  - **`<ReceiptInvoice />`**: Comprobante unificado de alta fidelidad que visualiza ventas, facturas actualizadas por devolución parcial y auditorías de reembolso con desglose de ítems, cantidades, motivos y totales.
  - **`<DevolucionModal />`**: Modal de alta precisión para reembolsos parciales o totales en el POS, con selección individual/masiva, ajuste numérico de cantidades, motivos dinámicos para membresías y productos, e idempotencia estricta.
  - **`<Table />`**: Tabla enterprise con cabeceras fijas (`sticky headers`), anchos proporcionales estrictos (`Column.width`), alineación configurable y hover luminoso cyan.
  - **`<Pagination />`**: Paginador estándar de 10 filas por página con selector numérico dinámico y etiquetas adaptativas.
  - **`<ActionButtons />`**: Botones estandarizados de Editar y Eliminar con tooltips, iconos proporcionales (tamaño 13) y protección de eventos de fila.
  - **`<Button />`**: Botón con variantes primarias, secundarias y de peligro, spinners de carga automáticos y prevención de deformación SVG.
  - **`<Toggle />`**: Interruptor de estado animado en verde esmeralda (`#10B981`) con glow activo y bloqueo por dependencias activas vinculadas.
  - **`<StatsScrollContainer />`**: Contenedor horizontal de tarjetas KPI con máscaras dinámicas de degradado (*fade gradients*) y controles de navegación asistida.
  - **`<EnterpriseDatePicker />`**: Calendario desplegable en español montado en portal con restricciones de rango y navegación ágil por mes/año.
  - **`<HorarioConfigurator />`**: Configurador dinámico semanal de 7 días con franjas horarias granulares de 1 hora, soporte para jornadas partidas y cálculo reactivo de horas.
  - **`<AsistenciaGrid />`**: Matriz semanal interactiva de asistencia laboral con control de horas trabajadas, horas extras y bloqueo previo al inicio de labores.
  - **`<TableSpinnerLoader />`**: Indicador orbital animado con anillos concéntricos y resplandor para estados de consulta asíncrona.

---

## 🔒 3. Arquitectura de Seguridad Implementada

### A. Ofuscación Criptográfica de Rutas (`SEC_ROUTES`)
Para neutralizar la enumeración maliciosa y evitar que identificadores planos viajen en la URL, las rutas internas se encriptan bajo prefijos ofuscados (`src/utils/routeSecurity.ts`):
* `LOGIN`: `/auth/sec_8f92ab01c4d7e/iniciar-sesion`
* `REGISTER`: `/auth/sec_8f92ab01c4d7e/registrarse`
* `DASHBOARD`: `/app/portal_e4b19c8f03a27/dashboard`
* `POS`: `/app/portal_e4b19c8f03a27/punto-venta-pos`
* `REPORTES`: `/app/portal_e4b19c8f03a27/reportes`
* `CLIENTES`: `/app/portal_e4b19c8f03a27/clientes-membresias`
* `SERVICIOS`: `/app/portal_e4b19c8f03a27/servicios-planes`
* `PRODUCTOS`: `/app/portal_e4b19c8f03a27/inventario-kardex`
* `CATEGORIAS`: `/app/portal_e4b19c8f03a27/categorias`
* `PRESENTACIONES`: `/app/portal_e4b19c8f03a27/presentaciones`
* `PROVEEDORES`: `/app/portal_e4b19c8f03a27/proveedores`
* `MARCAS`: `/app/portal_e4b19c8f03a27/marcas`
* `EMPLEADOS`: `/app/portal_e4b19c8f03a27/rrhh-nomina`
* `PARAMETROS_RRHH`: `/app/portal_e4b19c8f03a27/parametros-rrhh`

### B. Control de Concurrencia e Idempotencia
* **Protección Frontend**: Desactivación inmediata del botón de confirmación (`disabled={isSubmitting}`) y aborto de ejecución síncrona si hay una solicitud en vuelo.
* **Cabecera Criptográfica**: Cada cobro o reembolso despacha un token irrepetible `x-idempotency-key: refund_batch_<id>_<timestamp>_<random>`.
* **Detección Backend**: El middleware `requireIdempotency` almacena las claves en memoria durante la ejecución. Si un paquete duplicado llega por latencia o reintento de navegador, el backend responde de inmediato con `409 Conflict (is_duplicate: true)` sin tocar la base de datos ni alterar inventarios ni cajas.

### C. Route Guards & Control de Sesión
* **`ProtectedRouteGuard`**: Redirige al inicio de sesión con reemplazo de historial si no existe token válido.
* **`PublicOnlyRouteGuard`**: Impide que usuarios ya autenticados regresen a las pantallas de login o registro con el botón "Atrás".
* **`RoleRouteGuard`**: Bloquea el acceso a módulos protegidos según el rol del usuario (`ADMIN`, `INSTRUCTOR`, `CAJERO`, `RECEPCION`).
* **`AuthSessionSync`**: Demonio en segundo plano que valida la expiración del token y sincroniza en vivo los cambios de roles administrativos sin requerir recargar la página.

---

## 📁 4. Estructura del Código

```
kapap/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma              # 26 Modelos relacionales normalizados
│   │   └── dev.db                     # Base de datos SQLite local
│   ├── prisma.config.ts               # Configuración de Prisma v7
│   ├── src/
│   │   ├── index.ts                   # Servidor Express, CORS, Helmet y Rate Limiting
│   │   ├── db.ts                      # Instancia PrismaClient con driver Better-SQLite3
│   │   ├── controllers/               # 21 Controladores de lógica de negocio
│   │   │   ├── auditoria.controller.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── cajas.controller.ts
│   │   │   ├── cargos.controller.ts
│   │   │   ├── categorias.controller.ts
│   │   │   ├── clientes.controller.ts
│   │   │   ├── devoluciones.controller.ts # Reembolsos atómicos y consolidación contable
│   │   │   ├── empleados.controller.ts
│   │   │   ├── kardex.controller.ts
│   │   │   ├── marcas.controller.ts
│   │   │   ├── metodospago.controller.ts
│   │   │   ├── modalidadesPago.controller.ts
│   │   │   ├── nomina.controller.ts
│   │   │   ├── presentaciones.controller.ts
│   │   │   ├── productos.controller.ts
│   │   │   ├── proveedores.controller.ts
│   │   │   ├── reportes.controller.ts     # Métricas y resúmenes analíticos
│   │   │   ├── servicios.controller.ts
│   │   │   ├── telemetry.controller.ts
│   │   │   ├── upload.controller.ts
│   │   │   └── ventas.controller.ts       # POS, facturación atómica y stock
│   │   ├── middlewares/
│   │   │   ├── antiSqlInjection.middleware.ts
│   │   │   ├── auth.middleware.ts
│   │   │   ├── idempotency.middleware.ts  # Control de idempotencia anti-duplicados
│   │   │   └── logger.middleware.ts
│   │   ├── routes/                    # 21 Enrutadores de la API REST
│   │   └── utils/                     # Manejo de errores, fechas, validadores y seguridad
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx                   # Punto de entrada React
│   │   ├── App.tsx                    # Enrutador central con lazy loading y Route Guards
│   │   ├── index.css                  # Design tokens, variables dark y resets
│   │   ├── components/                # 35 Componentes transversales reutilizables
│   │   │   ├── DevolucionModal.tsx    # Modal interactivo de devoluciones POS
│   │   │   ├── ReceiptInvoice.tsx     # Comprobante unificado de venta y reembolso
│   │   │   ├── EnterpriseDatePicker.tsx
│   │   │   ├── HorarioConfigurator.tsx
│   │   │   ├── AsistenciaGrid.tsx
│   │   │   ├── Table.tsx
│   │   │   ├── Pagination.tsx
│   │   │   └── ActionButtons.tsx
│   │   ├── features/                  # Módulos desacoplados Feature-First
│   │   │   ├── auth/                  # Formularios y tarjetas de autenticación
│   │   │   ├── catalogos-rrhh/        # Disciplinas y Métodos de Pago
│   │   │   ├── reportes/              # Pestañas de Facturación y Devoluciones
│   │   │   └── rrhh-nomina/           # Personal, Roles, Asistencia y Nómina
│   │   ├── pages/                     # Páginas de vistas protegidas
│   │   │   ├── Dashboard.tsx
│   │   │   ├── POS.tsx                # Punto de venta en tiempo real
│   │   │   ├── Reportes.tsx           # Historial de ventas y auditoría de reembolsos
│   │   │   ├── Clientes.tsx
│   │   │   ├── Servicios.tsx
│   │   │   ├── Productos.tsx
│   │   │   ├── Categorias.tsx
│   │   │   ├── Presentaciones.tsx
│   │   │   ├── Proveedores.tsx
│   │   │   ├── Marcas.tsx
│   │   │   ├── Empleados.tsx
│   │   │   └── CatalogosRRHH.tsx
│   │   ├── utils/
│   │   │   ├── generatePdfTicket.ts   # Generación de tickets térmicos 80mm y PDF
│   │   │   ├── routeSecurity.ts       # Definición de hashes criptográficos
│   │   │   └── formatters.ts
│   │   └── store/
│   │       └── authStore.ts           # Gestión de estado de sesión Zustand
│   └── package.json
│
├── GUIDE_USER.md                      # Manual completo de usuario y flujos operativos
└── README.md                          # Documentación técnica general
```

---

## ⚡ 5. Puesta en Marcha (Instalación & Desarrollo)

### Requisitos Previos
* Node.js v20+ LTS instalado.
* Gestor de paquetes `npm` v10+.

### Paso 1: Configurar e Iniciar el Backend
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run dev
```
> Servidor Backend activo en: `http://localhost:3000`

### Paso 2: Configurar e Iniciar el Frontend
```bash
cd frontend
npm install
npm run dev
```
> Aplicación Frontend disponible en: `http://localhost:5173`

---

## 📡 6. Endpoints Principales de la API

### Autenticación & Usuarios
| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Registro inicial con asignación del rol `PENDIENTE` |
| `POST` | `/api/v1/auth/login` | Autenticación criptográfica y emisión de token JWT |
| `GET` | `/api/v1/auth/me` | Consulta de la identidad activa y permisos del usuario |

### Ventas, POS & Devoluciones
| Método | Endpoint | Cabecera Clave | Descripción |
|---|---|---|---|
| `POST` | `/api/v1/ventas` | `x-idempotency-key` | Facturación atómica en POS, descuento de stock y apertura de ticket |
| `GET` | `/api/v1/ventas` | — | Listado paginado con filtros de exclusión de devueltas |
| `GET` | `/api/v1/ventas/:id` | — | Detalle enriquecido de venta con saldos netos e historial de devoluciones |
| `POST` | `/api/v1/ventas/:id/devolucion` | `x-idempotency-key` | Proceso atómico de reembolso (parcial/total), reintegro a stock y Kardex |
| `GET` | `/api/v1/devoluciones` | — | Auditoría consolidada de reembolsos (1 registro por transacción contable) |

### Reportes & Métricas
| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/v1/reportes/metricas` | Resumen global: ventas totales, total devuelto, conteo neto y transacciones |
| `GET` | `/api/v1/reportes/resumen` | KPIs consolidados para el panel del Dashboard |

### Módulos Operativos
| Módulo | Ruta Base | Operaciones Disponibles |
|---|---|---|
| **Clientes** | `/api/v1/clientes` | `GET`, `POST`, `PUT`, `DELETE` (Algoritmo módulo 10 de cédula) |
| **Productos** | `/api/v1/productos` | `GET`, `POST`, `PUT`, `DELETE` (Precios multinivel P1-P4 en centavos) |
| **Kardex** | `/api/v1/kardex` | `GET`, `POST` (`ENTRADA`, `SALIDA_VENTA`, `AJUSTE_MERMA`) |
| **Categorías** | `/api/v1/categorias` | `GET`, `POST`, `PUT`, `DELETE` (Organización de inventario) |
| **Presentaciones**| `/api/v1/presentaciones`| `GET`, `POST`, `PUT`, `DELETE` (Unidades, frascos, empaques) |
| **Proveedores** | `/api/v1/proveedores` | `GET`, `POST`, `PUT`, `DELETE` (Validación única de RUC/Cédula) |
| **Marcas** | `/api/v1/marcas` | `GET`, `POST`, `PUT`, `DELETE` (Catálogo de marcas) |
| **Servicios** | `/api/v1/servicios` | `GET`, `POST`, `PUT`, `DELETE` (Membresías, aforos y horarios) |
| **Cajas** | `/api/v1/cajas` | `GET`, `POST /abrir`, `POST /cerrar`, `GET /estado` (Arqueos) |
| **Empleados** | `/api/v1/empleados` | `GET`, `POST`, `PUT`, `DELETE` (Fichas, horarios y asistencia) |
| **Nómina** | `/api/v1/nomina` | `GET`, `PATCH /:id/pagar`, `POST /abonos` (Liquidación por ciclos) |
| **Auditoría** | `/api/v1/auditoria` | `GET` (Trazabilidad de eventos críticos y accesos) |

---

## 📊 7. Modelos de Base de Datos (Prisma Schema — 26 Modelos)

| Modelo | Descripción | Campos Clave |
|---|---|---|
| **Usuario** | Cuentas de acceso y credenciales | `username` (unique), `rol`, `password_hash` |
| **Proveedor** | Proveedores de mercadería y equipamiento | `nombre_empresa` (unique), `ruc_cedula` (unique) |
| **Cliente** | Alumnos y miembros de la academia | `cedula` (unique), `nombre`, `telefono` |
| **Marca** | Marcas de productos de inventario | `nombre` (unique) |
| **Categoria** | Categorías de clasificación de inventario | `nombre` (unique), `descripcion` |
| **Presentacion**| Presentaciones comerciales | `nombre` (unique), `descripcion` |
| **MetodoPago** | Catálogo unificado de cobros y desembolsos | `nombre` (unique), `aplica_pos`, `aplica_nomina`, `permite_desembolso` |
| **Producto** | Catálogo de inventario con precios P1-P4 | `precio_costo`, `precio_1`, `stock`, `stock_minimo`, `fecha_vencimiento` |
| **MovimientoInventario** | Kardex inmutable | `tipo` (`ENTRADA`, `SALIDA_VENTA`, `AJUSTE_MERMA`, `ENTRADA_DEVOLUCION`), `lote` |
| **Servicio** | Disciplinas deportivas y tácticas | `nombre`, `descripcion` |
| **Plan** | Planes y modalidades de suscripción | `servicio_id`, `tipo_plan`, `precio`, `matricula` |
| **Horario** | Franjas horarias y cupos de clase | `dias`, `hora_inicio`, `hora_fin`, `cupo_maximo` |
| **Caja** | Sesiones de caja y arqueos de turno | `usuario_id`, `monto_inicial`, `fecha_apertura`, `fecha_cierre` |
| **MovimientoCaja**| Movimientos de efectivo en caja | `caja_id`, `tipo`, `monto`, `motivo` |
| **Membresia** | Suscripciones de clientes a planes | `cliente_id`, `plan_id`, `horario_id`, `estado` |
| **Venta** | Transacciones comerciales de POS | `cliente_id`, `caja_id`, `total`, `tipo_venta`, `eliminado` |
| **DetalleVenta**| Renglones de venta | `venta_id`, `producto_id`, `cantidad`, `precio_unitario`, `subtotal` |
| **Devolucion** | Auditoría granular de reembolsos | `venta_id`, `detalle_venta_id`, `cantidad_devuelta`, `monto_reembolsado`, `motivo` |
| **Pago** | Pagos asociados a comprobantes de venta | `venta_id`, `metodo_pago_id`, `monto`, `vuelto`, `referencia`, `comprobante_url` |
| **Empleado** | Ficha de personal laboral | `cedula` (unique), `frecuencia_pago`, `salario_base`, `horario_laboral` |
| **HorarioEmpleado**| Días y horas laborales del colaborador | `empleado_id`, `dia_semana`, `hora_entrada`, `hora_salida` |
| **Asistencia** | Registros de asistencia y horas extras | `empleado_id`, `fecha`, `horas_trabajadas`, `detalles_horas` |
| **PagoEmpleado**| Liquidaciones salariales con abonos | `empleado_id`, `periodo`, `monto_base`, `saldo_pendiente`, `estado` |
| **DetallePagoEmpleado**| Bonos y deducciones salariales | `pago_empleado_id`, `tipo`, `concepto`, `monto` |
| **AbonoPagoEmpleado** | Abonos parciales a liquidaciones | `pago_empleado_id`, `monto`, `metodo_pago`, `comprobante_url` |
| **Cargo** | Disciplinas y cargos de RR.HH. | `nombre` (unique), `descripcion`, `sueldo_base`, `estado` |

---

## 📝 8. Convenciones de Código y Calidad

* **Cero Bloques de Código en Respuestas**: Todo el código se gestiona directamente en archivos y artefactos de repositorio.
* **Idempotencia Transaccional**: Toda operación financiera crítica (cobro, desembolso o reembolso) debe requerir un identificador único para bloquear duplicaciones accidentales.
* **Componentes Desacoplados**: Componentes complejos estructurados mediante la convención Feature-First (`features/<modulo>/components/`).
* **Consistencia Tipográfica y de Impresión**: Formatos de tickets térmicos sin términos ambiguos ni textos placeholder; estandarización fiel de descripciones (`Entrenamiento • P.Unit: $XX.XX c/u`).
* **Zero Page Scroll**: Pantallas administrativas autocontenidas dentro del viewport vertical sin barras de desplazamiento de ventana completa.
* **Estandarización Numérica y Monetaria**: Cálculos internos procesados con precisión centesimal o entera para evitar distorsiones de punto flotante.

---

*Desarrollado y mantenido con estándares de ingeniería enterprise por **JSC JavicSoftCode** © 2026 · Todos los derechos reservados.*
