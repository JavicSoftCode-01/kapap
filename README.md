# 🥋 KAPAP (POS & ACADEMY) — Documentación Técnica del Proyecto

> **Estado del Proyecto:** 🟡 En Desarrollo Activo  
> **Organización:** JSC JavicSoftCode  
> **Versión Actual:** v1.3.0-dev

Sistema de gestión empresarial integral diseñado para academias de artes marciales, centros de combate y clubes de fitness. Integra punto de venta en tiempo real (POS) con generación de tickets PDF, control de clientes y membresías con aforo dinámico, inventario sincronizado con Kardex inmutable, compras y proveedores, marcas, arqueos y turnos de caja, fichas de personal con calendario dinámico de horarios semanales y control interactivo de asistencia laboral por franjas, liquidación automatizada de nóminas con abonos parciales para instructores, auditoría de eventos con navegación rastreada, catálogo maestro unificado de métodos de pago (POS & Nómina) y parámetros operativos de RR.HH.

---

## 🛠️ 1. Stack Tecnológico

| Capa | Tecnología | Descripción / Rol |
|---|---|---|
| **Backend Runtime** | **Node.js (LTS)** | Entorno de ejecución en servidor |
| **Backend Framework** | **Express + TypeScript** | Servidor HTTP RESTful con tipado estático estricto |
| **ORM / Base de Datos** | **Prisma v7 + SQLite / PostgreSQL** | Modelado de datos con SQLite en desarrollo y compatibilidad para PostgreSQL |
| **Seguridad HTTP** | **Helmet + Rate Limiting** | Cabeceras HTTP seguras y limitación de tasa de solicitudes por IP |
| **Validación de Esquemas** | **Zod / Custom Validators** | Validación estricta, sanitización de payloads y comprobación de cédulas ecuatorianas |
| **Seguridad & Tokens** | **JWT (`jsonwebtoken`) + Bcrypt** | Autenticación basada en tokens y hash criptográfico de contraseñas |
| **Anti-Inyección SQL** | **Custom Middleware (`antiSqlInjection`)** | Detección en tiempo real de vectores de inyección SQL en payloads de entrada |
| **Frontend Framework** | **React 18 + TypeScript + Vite** | SPA reactiva con compilación de alto rendimiento modularizada |
| **Gestión de Estado** | **Zustand** | Estado global atómico y ligero para autenticación y sesiones |
| **Enrutamiento** | **React Router DOM v6** | Enrutamiento protegido con hashes de seguridad (`SEC_ROUTES`) |
| **Estilos & UI** | **Vanilla CSS + Design Tokens** | Sistema de diseño dark enterprise personalizado con tokens CSS, sin Tailwind |
| **Iconografía** | **Lucide React** | Vectores SVG limpios y consistentes (estandarizados a `size={16}` en badges y botones) |
| **Generación PDF** | **jsPDF** | Generación de tickets de venta en formato PDF térmico |

---

## 🏗️ 2. Arquitectura de Software Implementada

### Backend N-Tier & Normalización de Datos
1. **Capa de Rutas (`routes/`)**: Define endpoints RESTful, middlewares de autenticación (`auth.middleware.ts`), logging (`logger.middleware.ts`) y validación de parámetros.
2. **Capa de Controladores (`controllers/`)**: Centraliza la lógica de negocio, validaciones de unicidad case-insensitive (`.trim().toLowerCase()`), ordenamiento cronológico reactivo (`orderBy: { fecha_actualizacion: 'desc' }`) y actualizaciones en cascada.
3. **Capa de Persistencia (Prisma ORM)**: Esquema fuertemente tipado con índices únicos `@unique` en campos clave (`nombre`, `cedula`, `username`), integridad referencial, soft-delete (`eliminado: Boolean`) y eliminación en cascada (`onDelete: Cascade`) en modelos de detalle.
4. **Capa de Utilidades (`utils/`)**: Módulos especializados para manejo de fechas con zona horaria (`dateUtils.ts`), seguridad SQL (`security.ts`), errores detallados con trazabilidad IP (`errorHandler.ts`), colores de consola (`consoleColors.ts`) e inicialización de datos por defecto (`dbInit.ts`).
5. **Capa de Middlewares**: Logger HTTP con IP y timestamps, anti-inyección SQL global y autenticación JWT por ruta.

### Frontend Modular con Componentes Globales Reutilizables
* **`<Table />` (`src/components/Table.tsx`)**: Tabla enterprise con cabeceras fijas (`sticky headers`), contención de altura (`max-height`), anchos porcentuales estrictos (`Column.width`), alineación configurable y hover luminoso cyan (`rgba(56, 189, 248, 0.075)`).
* **`<Pagination />` (`src/components/Pagination.tsx`)**: Paginador estándar de 10 filas por página con selector numérico dinámico y resumen adaptativo (`itemLabel`).
* **`<ActionButtons />` (`src/components/ActionButtons.tsx`)**: Botones estandarizados de Editar y Eliminar con tooltips, iconos proporcionales (tamaño 13) y estados deshabilitados con protección de clic de fila.
* **`<Button />` (`src/components/Button.tsx`)**: Botón interactivo con variantes (`primary`, `secondary`, `danger`), spinners de carga y soporte para iconos automáticos sin deformación.
* **`<Textarea />` (`src/components/Textarea.tsx`)**: Input multilínea con contador de caracteres (`showCount={true}`), iconos laterales y límite de longitud.
* **`<Toggle />` (`src/components/Toggle.tsx`)**: Interruptor de estado animado con verde esmeralda (`#10B981`), hover verde activo (`#059669`) con resplandor (*glow*) y bloqueo asistido si el registro tiene dependencias activas vinculadas.
* **`<TableSegmentedFilters />` (`src/components/TableSegmentedFilters.tsx`)**: Barra de control segmentado con contadores dinámicos sincronizados (`Total`, `Activos`, `Inactivos`, `Asignados`, `No Asignados`).
* **`<StatsScrollContainer />` (`src/components/StatsScrollContainer.tsx`)**: Contenedor con scroll horizontal de tarjetas KPI asistido, detección de límites en tiempo real, máscaras de desvanecimiento dinámico (*fade gradients*) y flechas de navegación táctil/clic.
* **`<PersonalAsignadoBadge />` (`src/components/PersonalAsignadoBadge.tsx`)**: Píldora interactiva que muestra el número de colaboradores asignados. Si tiene `0`, emite un Toast informativo con el nombre del registro; si tiene `> 0`, activa el modal de colaboradores sin disparar el clic de la fila.
* **`<PersonalAsignadoModal />` (`src/components/PersonalAsignadoModal.tsx`)**: Modal con Hero header, buscador predictivo instantáneo y tarjetas de personal con C.I., teléfono con formato Ecuador (`+593 9X XXX XXXX`), fecha de asignación y fecha de actualización.
* **`<HorarioConfigurator />` (`src/components/HorarioConfigurator.tsx`)**: Configurador dinámico de horario semanal integrado en la ficha del empleado. Permite activar/descansar días (Lunes a Domingo), marcar de forma granular franjas de 1 hora (con soporte para jornadas partidas o pausas de comida), checkboxes unificados (`#38bdf8` con icono grueso) y cálculo reactivo de horas diarias y semanales con persistencia bidireccional al editar.
* **`<AsistenciaGrid />` (`src/components/AsistenciaGrid.tsx`)**: Calendario interactivo semanal para control de asistencia laboral. Cuenta con navegación entre semanas, validación de inicio de relación laboral (bloquea y alerta días previos al inicio de labores), resaltado del día de hoy (`.today`), marcaje por franjas horarias, adición de horas extras y sincronización con el cálculo de nómina.
* **`<FieldHint />` (`src/components/FieldHint.tsx`)**: Guías visuales y ayudas contextuales para formularios administrativos.
* **`<EmptyState />` (`src/components/EmptyState.tsx`)**: Estados vacíos elegantes cuando no hay resultados de búsqueda o filtros.
* **`<ConfirmDialog />` (`src/components/ConfirmDialog.tsx`)**: Cuadro de diálogo de confirmación para eliminaciones seguras.
* **`<AuditoriaModal />` (`src/components/AuditoriaModal.tsx`)**: Visor en tiempo real de logs de auditoría por módulo, nivel y usuario.
* **`<TableSpinnerLoader />` (`src/components/TableSpinnerLoader.tsx`)**: Indicador de carga orbital animado para estados de espera en tablas con anillos concéntricos y efecto glow.
* **`<EnterpriseDatePicker />` (`src/components/EnterpriseDatePicker.tsx`)**: Calendario desplegable enterprise en español con navegación por mes/año, restricciones de rango (`minDate`, `maxDate`), selección visual destacada y posicionamiento automático vía portal.
* **`<MetodoDesembolsoSelector />` (`src/components/MetodoDesembolsoSelector.tsx`)**: Selector avanzado de método de desembolso para nómina con búsqueda predictiva, indicadores de requisitos (comprobante, imagen, referencia) e integración con el catálogo unificado de métodos de pago.
* **`<TopbarSearch />` (`src/components/TopbarSearch.tsx`)**: Buscador inteligente global en la barra superior con navegación rápida a módulos y acciones frecuentes, filtro predictivo y cierre automático con `useClickOutside`.
* **`<TopbarUserMenu />` (`src/components/TopbarUserMenu.tsx`)**: Menú desplegable del usuario autenticado con avatar, rol, acceso a auditoría (solo ADMIN) y cierre de sesión seguro.
* **`<AuthSessionSync />` (`src/components/AuthSessionSync.tsx`)**: Componente invisible que sincroniza en segundo plano el estado del rol del usuario con el servidor, detectando cambios de permisos y sesiones expiradas sin intervención manual.
* **`<NavigationTracker />` (`src/components/NavigationTracker.tsx`)**: Rastreador silencioso de navegación que registra en auditoría cada cambio de módulo del usuario autenticado.
* **`<CargoSelector />` (`src/components/CargoSelector.tsx`)**: Selector desplegable enterprise de cargos/disciplinas con búsqueda y filtro en vivo.
* **`<ClientSelector />` (`src/components/ClientSelector.tsx`)**: Selector enterprise de clientes con búsqueda por nombre o cédula.
* **`<RoleSelector />` (`src/components/RoleSelector.tsx`)**: Selector de roles de usuario con iconos distintivos y descripciones contextuales.
* **`<TipoPagoSelector />` (`src/components/TipoPagoSelector.tsx`)**: Selector de tipo de pago (FIJO / POR_HORA) con información contextual y configuración de tarifa.
* **`<CajaStatusBadge />` (`src/components/CajaStatusBadge.tsx`)**: Insignia de estado de caja (abierta/cerrada) con indicadores de color y animación pulsante.
* **`<Modal />` (`src/components/Modal.tsx`)**: Modal enterprise con cabecera con ícono, contenido scrollable y acciones de pie, protegido contra cierres accidentales por clic exterior.

### Hooks Personalizados (`src/hooks/`)
* **`useApi`**: Hook genérico para llamadas a la API con estados de carga, error y datos tipados.
* **`useClickOutside`**: Detecta clics fuera de un elemento referenciado para cerrar menús/popovers.
* **`useDebounce`**: Retarda la ejecución de búsquedas para optimizar rendimiento en inputs predictivos.
* **`useDisclosure`**: Controlador de estado abierto/cerrado para modales y drawers.
* **`useKeyPress`**: Escucha teclas específicas para atajos de teclado globales.
* **`useLocalStorage`**: Persistencia reactiva en `localStorage` con serialización automática.
* **`useMediaQuery`**: Detecta breakpoints responsivos para adaptación dinámica de UI.

### Capa de Servicios (`src/services/`)
* **`api.ts`**: Cliente HTTP centralizado con interceptores de autenticación JWT, manejo de errores tipado y base URL configurable.

---

## 🔒 3. Arquitectura de Seguridad Implementada

### A. Ofuscación de Rutas (`SEC_ROUTES`)
Para evitar ataques de enumeración y que identificadores viajen expuestos en la URL, las rutas internas están ofuscadas mediante hashes criptográficos (`routeSecurity.ts`):
* `LOGIN`: `/auth/sec_8f92ab01c4d7e/iniciar-sesion`
* `REGISTER`: `/auth/sec_8f92ab01c4d7e/registrarse`
* `DASHBOARD`: `/app/portal_e4b19c8f03a27/dashboard`
* `POS`: `/app/portal_e4b19c8f03a27/punto-venta-pos`
* `CLIENTES`: `/app/portal_e4b19c8f03a27/clientes-membresias`
* `SERVICIOS`: `/app/portal_e4b19c8f03a27/servicios-planes`
* `PRODUCTOS`: `/app/portal_e4b19c8f03a27/inventario-kardex`
* `PROVEEDORES`: `/app/portal_e4b19c8f03a27/proveedores`
* `MARCAS`: `/app/portal_e4b19c8f03a27/marcas`
* `EMPLEADOS`: `/app/portal_e4b19c8f03a27/rrhh-nomina`
* `PARAMETROS_RRHH`: `/app/portal_e4b19c8f03a27/parametros-rrhh`

### B. Route Guards & Control de Historial
* **`PublicOnlyRouteGuard`**: Impide que un usuario autenticado vuelva al login mediante el botón "Atrás".
* **`ProtectedRouteGuard`**: Impide que un usuario sin sesión acceda a vistas privadas, redirigiendo de inmediato al login con reemplazo de historial (`replace: true`).

### C. Middlewares de Seguridad Backend
* **`helmet`**: Establece cabeceras HTTP seguras (CSP, X-Frame-Options, etc.).
* **`express-rate-limit`**: Limita la tasa de solicitudes por IP para prevenir ataques de fuerza bruta y DDoS.
* **`antiSqlInjection.middleware.ts`**: Middleware global que inspecciona los payloads de entrada contra patrones de inyección SQL (`UNION SELECT`, `OR 1=1`, `xp_cmdshell`, etc.) antes de que alcancen los controladores.
* **`logger.middleware.ts`**: Logger HTTP colorido con timestamp, IP del cliente, método, ruta y código de respuesta para trazabilidad completa.

### D. Input Masking & Sanitización
* Sanitización global en tiempo real (`formatNombreInput`, `formatCedulaInput`, `formatRucCedulaInput`, `formatUsernameInput`) para impedir inyección de caracteres especiales o espacios indebidos.
* Formateador ecuatoriano oficial de teléfonos (`formatPhone`) para presentar números celulares y fijos en bloques legibles: `+593 91 002 5987`.
* Normalización automática a minúsculas en base de datos y renderizado en mayúsculas para presentación ejecutiva.

### E. Notificaciones Toast Inteligentes
* Deduplicación activa, duración de 5000 ms por alerta y persistencia global montada en la raíz (`App.tsx`).

### F. Sincronización de Sesión en Tiempo Real
* **`AuthSessionSync`**: Verifica periódicamente con el servidor que el rol del usuario no haya cambiado y que el token siga vigente. Si el administrador revoca o modifica un rol, la sesión se actualiza o cierra automáticamente.

---

## 📁 4. Estructura del Código

```
kapap/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma            # Esquema, modelos y relaciones de BD (19 modelos)
│   │   └── test/                    # Scripts de pruebas y carga masiva
│   │       ├── seed_cargos.ts       # Generador de 1,000 cargos y disciplinas
│   │       ├── seed_modalidades.ts  # Generador de 1,000 modalidades de pago
│   │       └── cleanup_duplicates.ts# Limpieza y deduplicación
│   ├── prisma.config.ts             # Configuración de Prisma v7
│   ├── src/
│   │   ├── index.ts                 # Punto de entrada del servidor Express
│   │   ├── db.ts                    # Instancia única de PrismaClient
│   │   ├── controllers/             # Controladores de lógica de negocio (19 archivos)
│   │   │   ├── auth.controller.ts
│   │   │   ├── auditoria.controller.ts
│   │   │   ├── cajas.controller.ts
│   │   │   ├── cargos.controller.ts
│   │   │   ├── categorias.controller.ts     # [NUEVO] Catálogo de categorías de productos
│   │   │   ├── clientes.controller.ts
│   │   │   ├── empleados.controller.ts
│   │   │   ├── kardex.controller.ts         # [REFACTOR] Kardex híbrido, lotes, caducidad y AJUSTE_MERMA
│   │   │   ├── marcas.controller.ts
│   │   │   ├── metodospago.controller.ts    # Catálogo unificado de métodos de pago
│   │   │   ├── nomina.controller.ts         # Motor de nómina: horas vs ciclos (divisores 1, 2, 4)
│   │   │   ├── presentaciones.controller.ts # [NUEVO] Catálogo de presentaciones de productos
│   │   │   ├── productos.controller.ts      # [REFACTOR] Precios en centavos (P1-P4), alertas y stock inicial atómico
│   │   │   ├── proveedores.controller.ts
│   │   │   ├── reportes.controller.ts
│   │   │   ├── servicios.controller.ts
│   │   │   ├── telemetry.controller.ts      # Telemetría de navegación
│   │   │   ├── upload.controller.ts         # Subida de archivos/comprobantes
│   │   │   └── ventas.controller.ts         # Transacción de facturación con SALIDA_VENTA en Kardex
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.ts            # Validación de JWT y control de roles
│   │   │   ├── antiSqlInjection.middleware.ts # Anti-inyección SQL global
│   │   │   └── logger.middleware.ts          # Logger HTTP con IP y timestamps
│   │   ├── routes/                  # Definición de endpoints RESTful (19 archivos)
│   │   │   ├── auth.routes.ts
│   │   │   ├── auditoria.routes.ts
│   │   │   ├── cajas.routes.ts
│   │   │   ├── cargos.routes.ts
│   │   │   ├── categorias.routes.ts         # [NUEVO] Rutas de categorías
│   │   │   ├── clientes.routes.ts
│   │   │   ├── empleados.routes.ts
│   │   │   ├── kardex.routes.ts             # Rutas de Kardex y movimientos
│   │   │   ├── marcas.routes.ts
│   │   │   ├── metodospago.routes.ts
│   │   │   ├── nomina.routes.ts
│   │   │   ├── presentaciones.routes.ts     # [NUEVO] Rutas de presentaciones
│   │   │   ├── productos.routes.ts          # Rutas de inventario
│   │   │   ├── proveedores.routes.ts
│   │   │   ├── reportes.routes.ts
│   │   │   ├── servicios.routes.ts
│   │   │   ├── telemetry.routes.ts
│   │   │   ├── upload.routes.ts
│   │   │   └── ventas.routes.ts
│   │   └── utils/
│   │       ├── catchAsync.ts        # Envoltorio para manejo asíncrono seguro
│   │       ├── consoleColors.ts     # [NUEVO] Utilidades de colores ANSI para consola
│   │       ├── crudFactory.ts       # Fábrica genérica para operaciones CRUD
│   │       ├── dateUtils.ts         # [NUEVO] Manejo robusto de fechas y zonas horarias
│   │       ├── dbInit.ts            # [NUEVO] Inicializador de datos por defecto en BD
│   │       ├── errorHandler.ts      # [NUEVO] Manejador de errores con trazabilidad IP
│   │       ├── patchExpressRouter.ts# [NUEVO] Parche de protección para Express Router
│   │       ├── phoneValidator.ts    # Validador y normalizador de teléfonos
│   │       ├── requestUtils.ts      # [NUEVO] Utilidades de extracción de IP del request
│   │       ├── security.ts          # [NUEVO] Patrones regex anti-SQL injection
│   │       └── validators.ts        # Validadores de cédula y nombres
│   └── tsconfig.json
│
├── frontend/
│   ├── index.html                   # HTML base
│   ├── src/
│   │   ├── main.tsx                 # Entrada React
│   │   ├── App.tsx                  # Enrutador principal y Route Guards
│   │   ├── index.css                # Design tokens y variables CSS globales
│   │   ├── assets/
│   │   │   └── fondo_kapap.png      # Fondo translúcido temático
│   │   ├── components/              # Sistema de componentes reutilizables (31 archivos)
│   │   │   ├── ActionButtons.tsx/.css
│   │   │   ├── AsistenciaGrid.tsx/.css       # [NUEVO] Control dinámico semanal de asistencias
│   │   │   ├── AuditoriaModal.tsx/.css
│   │   │   ├── AuthSessionSync.tsx          # Sincronización de sesión en vivo
│   │   │   ├── Button.tsx/.css
│   │   │   ├── CajaStatusBadge.tsx/.css
│   │   │   ├── CargoSelector.tsx/.css
│   │   │   ├── ClientSelector.tsx/.css
│   │   │   ├── ConfirmDialog.tsx/.css
│   │   │   ├── EmptyState.tsx/.css
│   │   │   ├── EnterpriseDatePicker.tsx/.css # Calendario enterprise en español
│   │   │   ├── FieldHint.tsx/.css
│   │   │   ├── HorarioConfigurator.tsx/.css # [NUEVO] Configurador semanal de horarios por franja
│   │   │   ├── MetodoDesembolsoSelector.tsx/.css # Selector de método de desembolso
│   │   │   ├── Modal.tsx/.css
│   │   │   ├── NavigationTracker.tsx        # Rastreador de navegación
│   │   │   ├── Pagination.tsx/.css
│   │   │   ├── PersonalAsignadoBadge.tsx/.css
│   │   │   ├── PersonalAsignadoModal.tsx
│   │   │   ├── RoleSelector.tsx/.css
│   │   │   ├── StatsScrollContainer.tsx/.css
│   │   │   ├── Table.tsx/.css
│   │   │   ├── TableSegmentedFilters.tsx/.css
│   │   │   ├── TableSpinnerLoader.tsx/.css   # Spinner orbital de carga
│   │   │   ├── Textarea.tsx/.css
│   │   │   ├── TipoPagoSelector.tsx/.css
│   │   │   ├── ToastContext.tsx / Toast.tsx/.css
│   │   │   ├── Toggle.tsx/.css
│   │   │   ├── TopbarSearch.tsx/.css         # Buscador global inteligente
│   │   │   └── TopbarUserMenu.tsx/.css
│   │   ├── hooks/                   # [NUEVO] Hooks personalizados reutilizables
│   │   │   ├── index.ts             # Barrel export
│   │   │   ├── useApi.ts            # Hook genérico de API
│   │   │   ├── useClickOutside.ts   # Detección de clic exterior
│   │   │   ├── useDebounce.ts       # Debounce para búsquedas
│   │   │   ├── useDisclosure.ts     # Estado abierto/cerrado
│   │   │   ├── useKeyPress.ts       # Atajos de teclado
│   │   │   ├── useLocalStorage.ts   # Persistencia localStorage
│   │   │   └── useMediaQuery.ts     # Breakpoints responsivos
│   │   ├── services/                # [NUEVO] Capa de servicios HTTP
│   │   │   └── api.ts               # Cliente HTTP centralizado con JWT
│   │   ├── layouts/
│   │   │   ├── AuthLayout.tsx/.css   # Layout de autenticación
│   │   │   ├── MainLayout.tsx/.css   # Layout con sidebar colapsable, topbar y footer fijo
│   │   │   └── NotificationCenter.tsx/.css # Centro de notificaciones en tiempo real
│   │   ├── pages/
│   │   │   ├── Login.tsx             # Autenticación y registro
│   │   │   ├── Dashboard.tsx         # Panel gerencial con KPIs
│   │   │   ├── POS.tsx               # Facturación, venta rápida y tickets PDF
│   │   │   ├── Clientes.tsx          # Gestión de miembros y alumnos
│   │   │   ├── Servicios.tsx         # Membresías y horarios
│   │   │   ├── Productos.tsx         # Catálogo de inventario y stock
│   │   │   ├── Proveedores.tsx       # Directorio de proveedores
│   │   │   ├── Marcas.tsx            # Catálogo de marcas de productos
│   │   │   ├── Empleados.tsx         # Control de personal, usuarios, nómina y abonos
│   │   │   └── CatalogosRRHH.tsx     # Parámetros de RR.HH. (Cargos, Modalidades y Métodos de Pago)
│   │   ├── styles/
│   │   │   ├── animations.css        # Animaciones de modales, skeleton y transiciones
│   │   │   ├── components.css        # [NUEVO] Estilos base de componentes globales
│   │   │   ├── tokens.css            # [NUEVO] Design tokens centralizados
│   │   │   └── utilities.css         # [NUEVO] Clases utility (flex, gap, typography)
│   │   ├── utils/
│   │   │   ├── constants.ts          # [NUEVO] Constantes globales de la aplicación
│   │   │   ├── formatters.ts         # Sanitizadores, formateador de teléfono y moneda
│   │   │   ├── generatePdfTicket.ts  # [NUEVO] Generador de tickets PDF (jsPDF)
│   │   │   ├── index.ts              # Barrel export
│   │   │   ├── navigationConfig.ts   # [NUEVO] Configuración de navegación del sidebar
│   │   │   ├── routeSecurity.ts      # Hashes de rutas seguras
│   │   │   └── validators.ts         # Validadores de cédula, contraseñas y teléfonos
│   │   └── store/
│   │       └── authStore.ts          # Almacén Zustand para sesión activa
│   └── vite.config.ts
│
├── GUIDE_USER.md                     # Manual de usuario y flujos operativos
└── README.md                         # Documentación técnica general
```

---

## ⚡ 5. Puesta en Marcha (Instalación & Desarrollo)

### Requisitos Previos
* **Node.js**: Versión 18 o superior (LTS recomendado).
* **NPM**: Versión 9 o superior.

### Paso 1: Configurar y Arrancar el Backend

```bash
# Entrar a la carpeta del backend
cd backend

# Instalar dependencias
npm install

# Generar el cliente Prisma y sincronizar la base de datos
npx prisma db push

# (Opcional) Poblar catálogos de prueba con 1,000 registros
npx tsx prisma/test/seed_cargos.ts
npx tsx prisma/test/seed_modalidades.ts

# Iniciar el servidor en modo desarrollo
npm run dev
```
> Servidor backend activo en: `http://localhost:3000`

### Paso 2: Configurar y Arrancar el Frontend

```bash
# En una nueva terminal, entrar al frontend
cd frontend

# Instalar dependencias
npm install

# Iniciar el servidor de desarrollo de Vite
npm run dev
```
> Aplicación frontend disponible en: `http://localhost:5173`

---

## 📡 6. Endpoints Principales de la API

### Autenticación
| Método | Endpoint | Body | Descripción |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | `{ username, password }` | Registra usuario en estado `PENDIENTE` |
| `POST` | `/api/v1/auth/login` | `{ username, password }` | Valida credenciales y emite token JWT |
| `GET` | `/api/v1/auth/me` | — | Verifica sesión activa y retorna datos actualizados del usuario |

### Parámetros de RR.HH. & Catálogos
| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/v1/cargos` | Lista disciplinas y cargos con conteo de personal asignado |
| `POST` | `/api/v1/cargos` | Crea nueva disciplina o cargo con validación de unicidad |
| `PUT` | `/api/v1/cargos/:id` | Actualiza nombre, descripción o estado (actualiza cascada en empleados) |
| `DELETE` | `/api/v1/cargos/:id` | Eliminación lógica (bloqueada si tiene personal asignado activo) |
| `GET` | `/api/v1/categorias` | Lista categorías de productos con contador de artículos |
| `POST` | `/api/v1/categorias` | Crea categoría de inventario |
| `PUT` | `/api/v1/categorias/:id`| Actualiza nombre o descripción de la categoría |
| `DELETE` | `/api/v1/categorias/:id`| Eliminación lógica de categoría |
| `GET` | `/api/v1/presentaciones`| Lista presentaciones comerciales (unidades, frascos, cajas) |
| `POST` | `/api/v1/presentaciones`| Crea presentación de producto |
| `PUT` | `/api/v1/presentaciones/:id`| Actualiza presentación |
| `DELETE` | `/api/v1/presentaciones/:id`| Eliminación lógica de presentación |

### Métodos de Pago Unificados (POS & Nómina)
| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/v1/metodos-pago` | Lista métodos de pago con ámbitos (POS / Nómina) y requisitos operativos |
| `POST` | `/api/v1/metodos-pago` | Crea método con configuración de ámbito, comprobante, imagen y referencia |
| `PUT` | `/api/v1/metodos-pago/:id` | Actualiza nombre, descripción, ámbitos o requisitos |
| `DELETE` | `/api/v1/metodos-pago/:id` | Eliminación lógica de método de pago |

### Módulos Operativos (Header `Authorization: Bearer <token>`)
| Módulo | Ruta Base | Operaciones Disponibles |
|---|---|---|
| **Clientes** | `/api/v1/clientes` | `GET`, `POST`, `PUT`, `DELETE` (Validación de cédula y plan) |
| **Productos** | `/api/v1/productos` | `GET`, `POST`, `PUT`, `DELETE` (Precios en centavos P1-P4, alertas stock $\le$ mín y caducidad $\le$ 5d) |
| **Proveedores** | `/api/v1/proveedores`| `GET`, `POST`, `PUT`, `DELETE` (Directorio con RUC/Cédula y contacto) |
| **Marcas** | `/api/v1/marcas` | `GET`, `POST`, `PUT`, `DELETE` (Catálogo de marcas comerciales) |
| **Kardex** | `/api/v1/kardex` | `GET`, `POST` (Movimientos: ENTRADA [lote/vence], SALIDA_VENTA, AJUSTE_MERMA [pérdida sin ingreso]) |
| **Servicios / Planes** | `/api/v1/servicios` | `GET`, `POST`, `PUT`, `DELETE` (Membresías, aforos y disciplinas) |
| **Cajas & Turnos** | `/api/v1/cajas` | `GET`, `POST /abrir`, `POST /cerrar`, `GET /estado` (Arqueos) |
| **Ventas / POS** | `/api/v1/ventas` | `POST` (Transacción atómica con múltiples pagos, descuento de stock y SALIDA_VENTA en Kardex) |
| **Empleados** | `/api/v1/empleados` | `GET`, `POST`, `PUT`, `DELETE` (Frecuencia estática de pago: POR_HORA, SEMANAL, QUINCENAL, MENSUAL) |
| **Asistencias** | `/api/v1/empleados/:id/asistencia` | `GET` (historial), `POST` (registro por franjas y extras), `DELETE` |
| **Cálculo Nómina**| `/api/v1/empleados/:id/calcular-nomina` | `GET` (Liquidación: Horas $\times$ tarifa o salario dividido para 4, 2 o 1) |
| **Nómina** | `/api/v1/nomina` | `GET`, `PATCH /:id/pagar`, Abonos parciales (Cálculo por periodo y frecuencia) |
| **Auditoría** | `/api/v1/auditoria` | `GET` (Registro de eventos críticos, accesos y transacciones) |
| **Reportes / KPIs** | `/api/v1/reportes/resumen`| `GET` (Métricas consolidadas para Dashboard en tiempo real) |
| **Telemetría** | `/api/v1/telemetry` | `POST` (Registro de navegación por módulo del usuario) |
| **Upload** | `/api/v1/upload` | `POST` (Subida de comprobantes e imágenes para pagos) |

---

## 📊 7. Modelos de Base de Datos (Prisma Schema — 25 Modelos)

| Modelo | Descripción | Campos Clave |
|---|---|---|
| **Usuario** | Cuentas de acceso al sistema | `username` (unique), `rol`, `password_hash` |
| **Proveedor** | Directorio de proveedores comerciales | `nombre_empresa` (unique), `ruc_cedula` (unique) |
| **Cliente** | Alumnos y miembros de la academia | `cedula` (unique), `nombre`, `telefono` |
| **Marca** | Catálogo de marcas de productos | `nombre` (unique) |
| **Categoria** | Categorías de productos del inventario | `nombre` (unique), `descripcion` |
| **Presentacion** | Presentaciones físicas/comerciales | `nombre` (unique), `descripcion` |
| **MetodoPago** | Catálogo unificado de métodos de pago (POS & Nómina) | `nombre` (unique), `aplica_pos`, `aplica_nomina`, `requiere_comprobante`, `requiere_imagen`, `requiere_referencia`, `calcula_vuelto` |
| **Producto** | Inventario con precios multinivel y centavos | `marca_id`, `proveedor_id`, `categoria_id`, `presentacion_id`, `precio_costo`, `precio_1` (PVP), `precio_2`, `precio_3`, `precio_4`, `stock`, `stock_minimo`, `es_perecedero`, `fecha_vencimiento` |
| **MovimientoInventario** | Kardex inmutable y trazabilidad de mermas | `producto_id`, `tipo` (`ENTRADA`, `SALIDA_VENTA`, `AJUSTE_MERMA`), `cantidad`, `motivo`, `lote`, `fecha_caducidad` |
| **Servicio** | Disciplinas y actividades deportivas | `nombre`, `descripcion` |
| **Plan** | Paquetes de membresía | `servicio_id`, `tipo_plan`, `precio`, `matricula` |
| **Horario** | Horarios de clases con cupo | `servicio_id`, `dias`, `hora_inicio`, `hora_fin`, `cupo_maximo` |
| **Caja** | Turnos de caja (apertura/cierre) | `usuario_id`, `monto_inicial`, `fecha_apertura`, `fecha_cierre` |
| **MovimientoCaja** | Movimientos de efectivo en caja | `caja_id`, `tipo`, `monto`, `motivo` |
| **Membresia** | Suscripción de cliente a plan | `cliente_id`, `plan_id`, `horario_id`, `estado` |
| **Venta** | Transacciones comerciales | `cliente_id`, `caja_id`, `total`, `tipo_venta` |
| **DetalleVenta** | Líneas de productos vendidos | `venta_id`, `producto_id`, `cantidad`, `subtotal` |
| **Pago** | Pagos asociados a ventas | `venta_id`, `metodo_pago_id`, `monto`, `vuelto`, `comprobante_url`, `referencia` |
| **Empleado** | Ficha de personal laboral | `cedula` (unique), `cargo`, `frecuencia_pago` / `tipo_pago`, `salario_base`, `fecha_inicio_labores`, `horario_laboral` |
| **HorarioEmpleado** | Franjas y días laborales asignados al empleado | `empleado_id`, `dia_semana`, `hora_entrada`, `hora_salida` (cascade delete) |
| **Asistencia** | Registro de asistencias laborales por franjas y horas | `empleado_id`, `fecha`, `hora_entrada`, `hora_salida`, `horas_trabajadas`, `detalles_horas`, `observacion` |
| **PagoEmpleado** | Liquidación de nómina con abonos | `empleado_id`, `periodo`, `tipo_periodo`, `monto_base`, `bonos`, `deducciones`, `saldo_pendiente`, `estado` |
| **DetallePagoEmpleado** | Conceptos de ingreso/deducción | `pago_empleado_id`, `tipo`, `concepto`, `monto` (cascade delete) |
| **AbonoPagoEmpleado** | Abonos parciales a liquidaciones | `pago_empleado_id`, `monto`, `metodo_pago`, `referencia`, `comprobante_url` (cascade delete) |
| **Cargo** | Catálogo de disciplinas y cargos | `nombre` (unique), `descripcion`, `sueldo_base`, `estado` |

---

## 📝 8. Convenciones de Código y Diseño

* **Tipado Estricto**: Cero uso de `any` no justificado; interfaces TypeScript compartidas en componentes.
* **Componentes Globales**: Reutilización obligatoria de `<Table />`, `<Pagination />`, `<ActionButtons />`, `<Button />`, `<Toggle />`, `<PersonalAsignadoBadge />`, `<TableSegmentedFilters />`, `<EnterpriseDatePicker />`, `<MetodoDesembolsoSelector />` y `<TableSpinnerLoader />`.
* **Zero Page Scroll**: Las páginas de gestión se mantienen 100% contenidas en el viewport vertical sin barras de desplazamiento de página completa.
* **Scroll Horizontal Oculto**: Contenedores de tarjetas métricas con scroll suave invisible (`scrollbar-width: none`), manteniendo los botones de acción fijos a la derecha.
* **Normalización de Datos**: Entradas sanitizadas con `formatNombreInput`, guardado en minúsculas en backend y visualización ejecutiva en mayúsculas en tablas.
* **Formato Telefónico Ecuador**: Formateo estandarizado `+593 9X XXX XXXX` para presentación en modales y tablas.
* **Manejo de Fechas Robusto**: Anclaje a mediodía UTC (`T12:00:00Z`) para evitar desfases de día en zonas horarias negativas (América).
* **Design Tokens Centralizados**: Variables CSS en `tokens.css` y `utilities.css` para colores, bordes, radios, sombras y tipografía consistentes.
* **Hooks Reutilizables**: Lógica compartida encapsulada en hooks personalizados (`useClickOutside`, `useDebounce`, `useDisclosure`, `useKeyPress`, `useLocalStorage`, `useMediaQuery`).

---

*Desarrollado y mantenido por **JSC JavicSoftCode** © 2026 · Todos los derechos reservados.*
