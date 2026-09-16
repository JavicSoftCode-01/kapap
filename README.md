# 🥋 KAPAP (POS & ACADEMY) — Documentación Técnica del Proyecto

> **Estado del Proyecto:** 🟢 En Producción / Desarrollo Activo  
> **Organización:** JSC JavicSoftCode  
> **Versión Actual:** v1.7.0-enterprise

Sistema de gestión empresarial integral diseñado para academias de artes marciales, centros de combate táctico y clubes de fitness. Integra punto de venta en tiempo real (POS) con generación de tickets térmicos oficiales de 80mm y PDF digital, gestión completa de devoluciones y reembolsos con protección de idempotencia y consolidación de auditoría contable, módulo dedicado de Reportes e Historial de Facturación, control de clientes y membresías con aforo dinámico por disciplina, inventario sincronizado con Kardex inmutable y control de mermas, gestión comercial de compras, marcas y proveedores, catálogos de categorías y presentaciones dinámicas con unicidad case-insensitive, validaciones empresariales de productos con reglas de margen financiero, configurador de horarios de clase interactivo multidía con validación de días vacíos, visualización de calendario readOnly en POS con filtrado inteligente de días activos, arqueos y turnos de caja, fichas de personal con calendario interactivo de horarios semanales y control de asistencia laboral por franjas, liquidación automatizada de nóminas con abonos parciales, auditoría de eventos con telemetría de navegación, y catálogo unificado de métodos de pago (POS & Nómina).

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
1. **Capa de Rutas (`routes/`)**: 22 enrutadores RESTful protegidos por middlewares de autenticación (`auth.middleware.ts`), idempotencia (`idempotency.middleware.ts`), logging (`logger.middleware.ts`) y validación de parámetros.
2. **Capa de Controladores (`controllers/`)**: 22 controladores de lógica de negocio transaccional con `prisma.$transaction`, validaciones de unicidad case-insensitive (`.trim().toLowerCase()`), ordenamiento cronológico reactivo (`orderBy: { fecha_actualizacion: 'desc' }`) y consolidación analítica. Incluye `validateProductoData()` centralizado para validaciones de negocio del catálogo de productos.
3. **Capa de Persistencia (Prisma ORM — 26 Modelos)**: Modelado fuertemente tipado con índices únicos `@unique` en campos clave (`nombre`, `cedula`, `username`), constraint compuesto `@@unique([nombre, presentacion_id])` en Producto y `@@unique([servicio_id, tipo_plan])` en Plan, integridad referencial, soft-delete (`eliminado: Boolean`) y cascada en modelos dependientes (`onDelete: Cascade`).
4. **Capa de Middlewares & Seguridad**:
   - `requireIdempotency`: Previene el doble cobro o doble reembolso generado por rebotes de red o doble clic mediante tokens en cabeceras `x-idempotency-key`.
   - `antiSqlInjection`: Filtrado sintáctico de patrones maliciosos en cuerpo, parámetros y consultas.
   - `requestLogger`: Trazabilidad completa con IP de cliente, timestamp, verbo HTTP, ruta y latencia en milisegundos.
5. **Capa de Utilidades (`utils/`)**: Módulos especializados para zonas horarias (`dateUtils.ts`), manejo global de excepciones (`errorHandler.ts`), formateo telefónico (`phoneValidator.ts`), normalización bancaria y factory CRUD genérico (`crudFactory.ts`).

### Frontend Modular y Feature-First
La interfaz de usuario implementa una separación limpia entre componentes transversales (`src/components/`) y módulos funcionales desacoplados (`src/features/`):

* **Arquitectura por Características (`src/features/`)**:
  - `features/reportes/`: Componentes aislados para `VentasTab`, `DevolucionesTab`, `ReportesHeaderBar` y `ReporteModals`.
  - `features/rrhh-nomina/`: Módulos de `StaffTab`, `RolesTab`, `NominaTab`, `AsistenciaModal`, `EmpleadoModals`, `PagoModals` y `UsuarioModals`.
  - `features/catalogos-rrhh/`: Pestañas y modales para `DisciplinasTab`, `MetodosPagoTab`, `CargoModals` y `MetodoModals`.
  - `features/auth/`: Formularios desacoplados de `LoginForm`, `RegisterForm` y envoltorio `AuthCard`.

* **Sistema de Validación & Formateo (`src/utils/`)**:
  - **`validators.ts`**: Suite completa de validaciones reutilizables incluyendo: `validateUsername`, `validatePassword` (con score de fortaleza), `validateCedulaEcuador` (algoritmo módulo 10), `validateRucCedulaEcuador` (polimorfismo 10/13 dígitos), `validateNombreCompleto`, `validateRazonSocial`, `validateEmailStrict`, `validateDescripcionTextarea`, `validateProductoNombre` (3-40 chars), `validateCodigoBarrasSku` (numérico 8-13 dígitos o alfanumérico 3-30 chars con `-` y `_`), `validateLoteEstructurado` (formato LOTE-2026-A), `validateFechaNoPasada` (>= hoy), `validatePreciosYMargen` (reglas P1-P4 con márgenes 15%-125%) y `containsSqlInjection` (10 patrones regex avanzados).
  - **`formatters.ts`**: Formateo en tiempo real de inputs incluyendo: `formatCurrency` (Intl USD), `formatDate`/`formatDateTime` (locale es-EC), `formatPhone`/`formatPhoneInput` (+593 9X XXX XXXX), `formatNombreInput` (normalización de acentos y caracteres), `formatCedulaInput` (10 dígitos), `formatRucCedulaInput` (13 dígitos), `formatUsernameInput`, `formatRazonSocialInput`, `formatProductoNombreInput`, `formatCodigoBarrasSkuInput` (mayúsculas forzadas + alfanumérico), `formatLoteInput` (mayúsculas forzadas), `formatDescripcionInput` (sanitización de descripciones).

* **Componentes Globales Reutilizables (`src/components/` — 37 componentes)**:
  - **`<ReceiptInvoice />`**: Comprobante unificado de alta fidelidad que visualiza ventas, facturas actualizadas por devolución parcial y auditorías de reembolso con desglose de ítems, cantidades, motivos y totales.
  - **`<DevolucionModal />`**: Modal de alta precisión para reembolsos parciales o totales en el POS, con selección individual/masiva, ajuste numérico de cantidades, motivos dinámicos para membresías y productos, e idempotencia estricta.
  - **`<ClaseHorarioConfigurator />`**: Configurador interactivo de horarios de clase semanal con cuadrícula multidía (4 a 7 días), horas visibles configurables (AM/PM), separador dinámico AM/PM, formato 24h con sufijo, modo `readOnly` para POS (sin controles de configuración), filtrado inteligente de días y horas activos, y validación de días sin horas asignadas.
  - **`<EnterpriseSelect />`**: Selector enterprise con filtro de búsqueda integrado, soporte para opciones deshabilitadas, manejo de placeholder "-- Seleccionar --" y estilos dark theme coherentes.
  - **`<FieldHint />`**: Componente de microguía que muestra mensajes contextuales debajo de cada campo del formulario con iconos de información y estados de error/éxito.
  - **`<EnterpriseDatePicker />`**: Calendario desplegable en español montado en portal con restricciones de rango y navegación ágil por mes/año.
  - **`<HorarioConfigurator />`**: Configurador dinámico semanal de 7 días para horarios laborales de empleados con franjas horarias granulares de 1 hora, soporte para jornadas partidas y cálculo reactivo de horas.
  - **`<AsistenciaGrid />`**: Matriz semanal interactiva de asistencia laboral con control de horas trabajadas, horas extras y bloqueo previo al inicio de labores.
  - **`<ControlCajaModal />`**: Modal de arqueo de caja con auditoría bancaria dual (medios digitales y conteo físico por denominaciones) y consolidación global de descuadres.
  - **`<Table />`**: Tabla enterprise con cabeceras fijas (`sticky headers`), anchos proporcionales estrictos (`Column.width`), alineación configurable y hover luminoso cyan.
  - **`<Pagination />`**: Paginador estándar de 10 filas por página con selector numérico dinámico y etiquetas adaptativas.
  - **`<ActionButtons />`**: Botones estandarizados de Editar y Eliminar con tooltips, iconos proporcionales (tamaño 13) y protección de eventos de fila.
  - **`<Button />`**: Botón con variantes primarias, secundarias y de peligro, spinners de carga automáticos y prevención de deformación SVG.
  - **`<Toggle />`**: Interruptor de estado animado en verde esmeralda (`#10B981`) con glow activo y bloqueo por dependencias activas vinculadas.
  - **`<Modal />`**: Modal enterprise con overlay oscuro que bloquea cierre accidental por clic en fondo, scroll interno y portal mounting.
  - **`<ConfirmDialog />`**: Diálogo de confirmación destructiva con iconos de advertencia y botones de acción/cancelar. Usado extensivamente en: eliminación de horas por día, limpieza de selección, retroceso de días extendidos, y validación de días sin horas.
  - **`<DetailModal />`**: Modal de detalle expandido para visualizar información completa de un registro sin edición.
  - **`<StatsScrollContainer />`**: Contenedor horizontal de tarjetas KPI con máscaras dinámicas de degradado (*fade gradients*) y controles de navegación asistida.
  - **`<ClientSelector />`**: Selector de clientes registrados para asociar a transacciones de membresía en el POS.
  - **`<CajaStatusBadge />`**: Insignia visual de estado de caja (abierta/cerrada) con indicadores de color.
  - **`<Textarea />`**: Campo de texto multilínea enterprise con contador de caracteres dinámico y límite configurable.
  - **`<TableSegmentedFilters />`**: Filtros segmentados tipo "tabs" para alternar vistas dentro de una tabla (ej. TODOS / PRODUCTOS / PLANES).
  - **`<TableSpinnerLoader />`**: Indicador orbital animado con anillos concéntricos y resplandor para estados de consulta asíncrona.
  - **`<EmptyState />`**: Componente de estado vacío con mensaje descriptivo cuando no hay datos disponibles.
  - **`<TopbarSearch />`**: Barra de búsqueda global con comando rápido y resultados filtrados por módulo.
  - **`<TopbarUserMenu />`**: Menú desplegable del usuario con info de sesión, rol y opción de cierre seguro.
  - **`<AuthSessionSync />`**: Supervisión en segundo plano de validez de sesión y sincronización de permisos.
  - **`<NavigationTracker />`**: Registro silencioso de módulos visitados para auditoría.
  - **`<AuditoriaModal />`**: Modal para visualización de logs de auditoría del sistema.
  - **`<Toast />` / `<ToastContext />`**: Sistema de notificaciones flotantes con tipos: success, error, warning, info.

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

### D. Sanitización e Inyección SQL en Frontend
* **`containsSqlInjection()`**: 10 patrones regex avanzados que detectan vectores como UNION SELECT, OR 1=1, benchmark/sleep, xp_cmdshell e information_schema en todos los campos de entrada de texto sensibles (username, contraseña).
* **Formateo Restrictivo**: Cada campo de entrada filtra caracteres no permitidos en tiempo real mediante formatters especializados (`formatProductoNombreInput`, `formatCodigoBarrasSkuInput`, `formatLoteInput`, etc.).

### E. Motor de Validación de Membresías, Renovaciones Anticipadas y Tiempo Real
* **Renovaciones Anticipadas y Apilamiento de Fechas**: Permite que alumnos renueven su suscripción de forma anticipada. Si ya tienen una membresía activa para el servicio, la nueva membresía encola su inicio automáticamente en `membresia_activa.fecha_fin`.
* **Venta de Múltiples Meses**: Control de cantidades numérico (`+` / `-`) habilitado para planes en el POS. El backend multiplica matemáticamente el tiempo del plan por la cantidad y genera un único registro integral en `Membresia`.
* **Prevención Inteligente de Choque de Horas en Mismo Periodo**: La validación de solapamiento de horarios evalúa concurrencia temporal efectiva. Las renovaciones encoladas para meses posteriores no colisionan con el cupo del periodo actual.
* **Cronómetro UTC-5 Ecuador**: Cálculo exacto de `fecha_inicio` y proyección matemática de `fecha_fin` según la duración del plan adquirido (mensual, bimestral, trimestral, semestral, anual).
* **Evaluación Perezosa (Lazy Evaluation)**: Detección y vencimiento silencioso de membresías caducadas bajo demanda al consultar datos, eliminando la necesidad de Cron Jobs pesados.
* **Alertas Proactivas de Vencimiento**: Endpoint ligero `GET /api/v1/notificaciones/alertas-membresias` y visualización integrada en el Centro de Notificaciones (campanita) 48 horas antes de caducar.

### F. Módulo Avanzado de Arqueo de Caja con Auditoría Bancaria Dual
* **Endpoint de Estado de Caja (`GET /api/v1/cajas/estado-actual`)**: Agrupa en tiempo real todas las transacciones vinculadas a la caja por cada `MetodoPago`, calculando volumen (número de transacciones) y monto monetario esperado.
* **Auditoría Dual (Física y Bancaria)**:
  - **Medios Digitales**: Conciliación contra extractos bancarios móviles activando un toggle por entidad con cálculo reactivo de discrepancias.
  - **Efectivo Físico**: Cuadrícula de conteo por denominación (1¢ a $1 en monedas, $1 a $100 en billetes) con cálculo instantáneo de valor facial y descuadre de gaveta.
* **Consolidación y Respaldo Inmutable**: Panel de control global que totaliza faltantes/sobrantes y registra la auditoría detallada en `MovimientoCaja` al emitir el cierre de turno.

### G. Control de Aforo por Disciplina
* **Cupo Máximo en Entidad Servicio**: El aforo se define a nivel de disciplina (`Servicio.cupo_maximo`, rango 0-200 alumnos) y se propaga automáticamente a cada franja horaria al guardar el calendario.
* **Validación en Tiempo Real en POS**: Al seleccionar una franja horaria para inscripción, el sistema consulta membresías activas no vencidas y calcula cupos ocupados vs. disponibles.
* **Blindaje Backend (HTTP 409)**: El servidor rechaza inscripciones que exceden el aforo con código `409 Conflict`.

---

## 📁 4. Estructura del Código

```
kapap/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma              # 26 Modelos relacionales normalizados
│   │   ├── prisma.config.ts           # Configuración de Prisma v7
│   │   └── dev.db                     # Base de datos SQLite local
│   ├── src/
│   │   ├── index.ts                   # Servidor Express, CORS, Helmet y Rate Limiting
│   │   ├── db.ts                      # Instancia PrismaClient con driver Better-SQLite3
│   │   ├── controllers/               # 22 Controladores de lógica de negocio
│   │   │   ├── auditoria.controller.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── cajas.controller.ts
│   │   │   ├── cargos.controller.ts
│   │   │   ├── categorias.controller.ts   # Unicidad case-insensitive
│   │   │   ├── clientes.controller.ts
│   │   │   ├── devoluciones.controller.ts # Reembolsos atómicos y consolidación contable
│   │   │   ├── empleados.controller.ts
│   │   │   ├── kardex.controller.ts
│   │   │   ├── marcas.controller.ts       # Unicidad case-insensitive
│   │   │   ├── metodospago.controller.ts
│   │   │   ├── modalidadesPago.controller.ts
│   │   │   ├── nomina.controller.ts
│   │   │   ├── notificaciones.controller.ts # Alertas de vencimiento de membresías
│   │   │   ├── presentaciones.controller.ts # Unicidad case-insensitive
│   │   │   ├── productos.controller.ts    # validateProductoData() + Kardex atómico
│   │   │   ├── proveedores.controller.ts
│   │   │   ├── reportes.controller.ts     # Métricas y resúmenes analíticos
│   │   │   ├── servicios.controller.ts    # Disciplinas, planes, horarios y cupos
│   │   │   ├── telemetry.controller.ts
│   │   │   ├── upload.controller.ts
│   │   │   └── ventas.controller.ts       # POS, facturación atómica y stock
│   │   ├── middlewares/
│   │   │   ├── antiSqlInjection.middleware.ts
│   │   │   ├── auth.middleware.ts
│   │   │   ├── idempotency.middleware.ts  # Control de idempotencia anti-duplicados
│   │   │   └── logger.middleware.ts
│   │   ├── routes/                    # 22 Enrutadores de la API REST
│   │   └── utils/                     # Manejo de errores, fechas, validadores y seguridad
│   │       ├── catchAsync.ts          # Wrapper de excepciones asíncronas
│   │       ├── crudFactory.ts         # Factory genérico para operaciones CRUD
│   │       ├── dateUtils.ts           # Utilidades de zona horaria y calendario
│   │       ├── errorHandler.ts        # Manejo global de errores Express
│   │       └── phoneValidator.ts      # Formateo y validación telefónica
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx                   # Punto de entrada React
│   │   ├── App.tsx                    # Enrutador central con lazy loading y Route Guards
│   │   ├── index.css                  # Design tokens, variables dark y resets
│   │   ├── components/                # 37 Componentes transversales reutilizables
│   │   │   ├── ActionButtons.tsx
│   │   │   ├── AsistenciaGrid.tsx     # Matriz semanal de asistencia laboral
│   │   │   ├── AuditoriaModal.tsx     # Modal de logs de auditoría
│   │   │   ├── AuthSessionSync.tsx    # Sincronización de sesión en tiempo real
│   │   │   ├── Button.tsx
│   │   │   ├── CajaStatusBadge.tsx    # Insignia de estado de caja
│   │   │   ├── CargoSelector.tsx      # Selector de cargos laborales
│   │   │   ├── ClaseHorarioConfigurator.tsx  # Calendario interactivo de clases (config + readOnly)
│   │   │   ├── ClientSelector.tsx     # Selector de clientes para POS
│   │   │   ├── ConfirmDialog.tsx      # Confirmación de acciones destructivas
│   │   │   ├── ControlCajaModal.tsx   # Arqueo de caja con auditoría dual
│   │   │   ├── DetailModal.tsx        # Modal de detalle expandido
│   │   │   ├── DevolucionModal.tsx    # Modal interactivo de devoluciones POS
│   │   │   ├── EmptyState.tsx         # Estado vacío de tablas/listas
│   │   │   ├── EnterpriseDatePicker.tsx
│   │   │   ├── EnterpriseSelect.tsx   # Selector con filtro de búsqueda enterprise
│   │   │   ├── FieldHint.tsx          # Microguías contextuales por campo
│   │   │   ├── FrecuenciaCicloSelector.tsx  # Selector de frecuencia de pago
│   │   │   ├── HorarioConfigurator.tsx     # Configurador de horarios laborales
│   │   │   ├── MetodoDesembolsoSelector.tsx # Selector de métodos de desembolso
│   │   │   ├── Modal.tsx
│   │   │   ├── NavigationTracker.tsx  # Telemetría de navegación
│   │   │   ├── Pagination.tsx
│   │   │   ├── PersonalAsignadoBadge.tsx   # Badge de personal asignado
│   │   │   ├── PersonalAsignadoModal.tsx   # Modal de asignación de personal
│   │   │   ├── ReceiptInvoice.tsx     # Comprobante unificado de venta y reembolso
│   │   │   ├── RoleSelector.tsx       # Selector de roles de usuario
│   │   │   ├── StatsScrollContainer.tsx
│   │   │   ├── Table.tsx
│   │   │   ├── TableSegmentedFilters.tsx
│   │   │   ├── TableSpinnerLoader.tsx
│   │   │   ├── Textarea.tsx
│   │   │   ├── Toast.tsx / ToastContext.tsx # Sistema de notificaciones
│   │   │   ├── Toggle.tsx
│   │   │   ├── TopbarSearch.tsx
│   │   │   ├── TopbarUserMenu.tsx
│   │   │   └── styles/               # CSS específico de componentes
│   │   ├── features/                  # Módulos desacoplados Feature-First
│   │   │   ├── auth/                  # Formularios y tarjetas de autenticación
│   │   │   ├── catalogos-rrhh/        # Disciplinas y Métodos de Pago
│   │   │   ├── reportes/              # Pestañas de Facturación y Devoluciones
│   │   │   └── rrhh-nomina/           # Personal, Roles, Asistencia y Nómina
│   │   ├── pages/                     # 13 Páginas de vistas protegidas
│   │   │   ├── Dashboard.tsx
│   │   │   ├── POS.tsx                # Punto de venta con calendario readOnly
│   │   │   ├── Reportes.tsx           # Historial de ventas y auditoría de reembolsos
│   │   │   ├── Clientes.tsx
│   │   │   ├── Servicios.tsx          # Disciplinas, cupos, planes y calendario interactivo
│   │   │   ├── Productos.tsx          # Formulario enterprise con validaciones avanzadas
│   │   │   ├── Categorias.tsx         # Catálogo con unicidad y descripción
│   │   │   ├── Presentaciones.tsx     # Presentaciones dinámicas (valor + unidad)
│   │   │   ├── Proveedores.tsx
│   │   │   ├── Marcas.tsx             # Catálogo con unicidad y productos asociados
│   │   │   ├── Empleados.tsx
│   │   │   ├── CatalogosRRHH.tsx
│   │   │   ├── Login.tsx
│   │   │   └── styles/               # CSS específico por página
│   │   ├── utils/
│   │   │   ├── validators.ts          # Suite completa de validaciones (producto, auth, docs)
│   │   │   ├── formatters.ts          # Formateo en tiempo real de inputs
│   │   │   ├── generatePdfTicket.ts   # Generación de tickets térmicos 80mm y PDF
│   │   │   ├── routeSecurity.ts       # Definición de hashes criptográficos SEC_ROUTES
│   │   │   ├── navigationConfig.ts    # Configuración de sidebar y títulos de ruta
│   │   │   ├── constants.ts           # Constantes globales del sistema
│   │   │   └── index.ts              # Barrel exports
│   │   ├── services/
│   │   │   └── api.ts                 # Cliente HTTP centralizado (fetchApi, uploadFileApi)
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
| **Productos** | `/api/v1/productos` | `GET`, `POST`, `PUT`, `DELETE` (Precios multinivel P1-P4 en centavos, validación de márgenes 15%-125%) |
| **Kardex** | `/api/v1/kardex` | `GET`, `POST` (`ENTRADA`, `SALIDA_VENTA`, `AJUSTE_MERMA`, `ENTRADA_DEVOLUCION`) |
| **Categorías** | `/api/v1/categorias` | `GET`, `POST`, `PUT`, `DELETE` (Unicidad case-insensitive, nombre 3-40 chars) |
| **Presentaciones**| `/api/v1/presentaciones`| `GET`, `POST`, `PUT`, `DELETE` (Unidades dinámicas: valor + unidad concatenada, unicidad case-insensitive) |
| **Proveedores** | `/api/v1/proveedores` | `GET`, `POST`, `PUT`, `DELETE` (Validación única de RUC/Cédula) |
| **Marcas** | `/api/v1/marcas` | `GET`, `POST`, `PUT`, `DELETE` (Unicidad case-insensitive, nombre 3-40 chars) |
| **Servicios** | `/api/v1/servicios` | `GET`, `POST`, `PUT`, `DELETE` (Disciplinas con `cupo_maximo`, planes y horarios) |
| **Planes** | `/api/v1/servicios/:id/planes` | `POST`, `DELETE` (Unicidad compuesta `servicio_id` + `tipo_plan`) |
| **Horarios** | `/api/v1/servicios/:id/horarios` | `PUT` (Reemplazo atómico masivo con `deleteMany` + `createMany`) |
| **Cajas** | `/api/v1/cajas` | `GET`, `POST /abrir`, `POST /cerrar`, `GET /estado` (Arqueos) |
| **Empleados** | `/api/v1/empleados` | `GET`, `POST`, `PUT`, `DELETE` (Fichas, horarios y asistencia) |
| **Nómina** | `/api/v1/nomina` | `GET`, `PATCH /:id/pagar`, `POST /abonos` (Liquidación por ciclos) |
| **Notificaciones** | `/api/v1/notificaciones` | `GET /alertas-membresias` (Alertas de vencimiento ≤48h) |
| **Auditoría** | `/api/v1/auditoria` | `GET` (Trazabilidad de eventos críticos y accesos) |

---

## 📊 7. Modelos de Base de Datos (Prisma Schema — 26 Modelos)

| Modelo | Descripción | Campos Clave |
|---|---|---|
| **Usuario** | Cuentas de acceso y credenciales | `username` (unique), `rol`, `password_hash` |
| **Proveedor** | Proveedores de mercadería y equipamiento | `nombre_empresa` (unique), `ruc_cedula` (unique), `telefono_empresa` (unique), `correo_empresa` (unique) |
| **Cliente** | Alumnos y miembros de la academia | `cedula` (unique), `nombre`, `telefono`, `contador_membresias` |
| **Marca** | Marcas de productos de inventario | `nombre` (unique), `descripcion` |
| **Categoria** | Categorías de clasificación de inventario | `nombre` (unique), `descripcion` |
| **Presentacion**| Presentaciones comerciales dinámicas | `nombre` (unique), `descripcion` |
| **MetodoPago** | Catálogo unificado de cobros y desembolsos | `nombre` (unique), `aplica_pos`, `aplica_nomina`, `permite_desembolso`, `requiere_comprobante`, `requiere_imagen`, `requiere_referencia`, `calcula_vuelto` |
| **Producto** | Catálogo de inventario con precios P1-P4 | `precio_costo`, `precio_1`-`precio_4` (centavos), `stock`, `stock_minimo`, `es_perecedero`, `fecha_vencimiento`, `@@unique([nombre, presentacion_id])` |
| **MovimientoInventario** | Kardex inmutable | `tipo` (`ENTRADA`, `SALIDA_VENTA`, `AJUSTE_MERMA`, `ENTRADA_DEVOLUCION`), `lote`, `fecha_caducidad` |
| **Servicio** | Disciplinas deportivas y tácticas | `nombre`, `descripcion`, `cupo_maximo` (Int, default 0) |
| **Plan** | Planes y modalidades de suscripción | `servicio_id`, `tipo_plan`, `precio`, `matricula`, `@@unique([servicio_id, tipo_plan])` |
| **Horario** | Franjas horarias y cupos de clase | `servicio_id`, `dias`, `hora_inicio`, `hora_fin`, `cupo_maximo` |
| **Caja** | Sesiones de caja y arqueos de turno | `usuario_id`, `monto_inicial`, `fecha_apertura`, `fecha_cierre` |
| **MovimientoCaja**| Movimientos de efectivo en caja | `caja_id`, `tipo`, `monto`, `motivo` |
| **Membresia** | Suscripciones de clientes a planes | `cliente_id`, `plan_id`, `horario_id`, `estado`, `fecha_inicio`, `fecha_fin` |
| **Venta** | Transacciones comerciales de POS | `cliente_id`, `caja_id`, `membresia_id`, `total`, `tipo_venta`, `eliminado` |
| **DetalleVenta**| Renglones de venta | `venta_id`, `producto_id`, `cantidad`, `precio_unitario`, `subtotal` |
| **Devolucion** | Auditoría granular de reembolsos | `venta_id`, `detalle_venta_id`, `cantidad_devuelta`, `monto_reembolsado`, `motivo`, `estado_producto` (`BUENO`/`DANADO`), `metodo_pago_id` |
| **Pago** | Pagos asociados a comprobantes de venta | `venta_id`, `metodo_pago_id`, `monto`, `vuelto`, `referencia`, `comprobante_url` |
| **Empleado** | Ficha de personal laboral | `cedula` (unique), `frecuencia_pago`, `salario_base`, `horario_laboral`, `cargo_id` |
| **HorarioEmpleado**| Días y horas laborales del colaborador | `empleado_id`, `dia_semana`, `hora_entrada`, `hora_salida` |
| **Asistencia** | Registros de asistencia y horas extras | `empleado_id`, `fecha`, `horas_trabajadas`, `detalles_horas` |
| **PagoEmpleado**| Liquidaciones salariales con abonos | `empleado_id`, `periodo`, `tipo_periodo`, `monto_base`, `saldo_pendiente`, `saldo_anterior`, `estado` (`PENDIENTE`/`PARCIAL`/`PAGADO`) |
| **DetallePagoEmpleado**| Bonos y deducciones salariales | `pago_empleado_id`, `tipo` (`INGRESO`/`DEDUCCION`), `concepto`, `monto` |
| **AbonoPagoEmpleado** | Abonos parciales a liquidaciones | `pago_empleado_id`, `monto`, `metodo_pago`, `comprobante_url` |
| **Cargo** | Disciplinas y cargos de RR.HH. | `nombre` (unique), `descripcion`, `sueldo_base` (centavos), `@@index([nombre])` |

---

## 📝 8. Convenciones de Código y Calidad

* **Cero Bloques de Código en Respuestas**: Todo el código se gestiona directamente en archivos y artefactos de repositorio.
* **Idempotencia Transaccional**: Toda operación financiera crítica (cobro, desembolso o reembolso) debe requerir un identificador único para bloquear duplicaciones accidentales.
* **Validación Dual (Frontend + Backend)**: Todas las validaciones de negocio se implementan tanto en el frontend (UX inmediata) como en el backend (seguridad e integridad), con lógica equivalente pero independiente.
* **Componentes Desacoplados**: Componentes complejos estructurados mediante la convención Feature-First (`features/<modulo>/components/`).
* **Consistencia Tipográfica y de Impresión**: Formatos de tickets térmicos sin términos ambiguos ni textos placeholder; estandarización fiel de descripciones (`Entrenamiento • P.Unit: $XX.XX c/u`).
* **Zero Page Scroll**: Pantallas administrativas autocontenidas dentro del viewport vertical sin barras de desplazamiento de ventana completa.
* **Estandarización Numérica y Monetaria**: Cálculos internos procesados con precisión centesimal o entera para evitar distorsiones de punto flotante. Precios almacenados en centavos enteros (`Int`) en base de datos.
* **Unicidad Case-Insensitive**: Los catálogos (Marcas, Categorías, Presentaciones) comparan nombres con `.trim().toLowerCase()` antes de crear o editar registros, evitando duplicados por diferencia de capitalización.
* **Formateo en Tiempo Real**: Cada campo de entrada aplica formatters especializados que sanitizan y restringen caracteres mientras el usuario escribe, sin esperar al submit.
* **Confirmación de Acciones Destructivas**: Toda acción destructiva (eliminar registros, limpiar selecciones, retroceder días con horas asignadas) requiere confirmación explícita mediante `ConfirmDialog` para prevenir pérdida accidental de datos.
* **Modo Dual de Componentes**: Componentes complejos como `ClaseHorarioConfigurator` soportan modo de configuración completo y modo `readOnly` para visualización pura, controlados por props (`readOnly`, `showVisibleHoursControls`).

---

*Desarrollado y mantenido con estándares de ingeniería enterprise por **JSC JavicSoftCode** © 2026 · Todos los derechos reservados.*
