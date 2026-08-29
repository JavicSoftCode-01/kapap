# 🥋 KAPAP (POS & ACADEMY) — Documentación Técnica del Proyecto

> **Estado del Proyecto:** 🟡 En Desarrollo Activo  
> **Organización:** JSC JavicSoftCode  
> **Versión Actual:** v1.2.0-dev

Sistema de gestión empresarial integral diseñado para academias de artes marciales, centros de combate y clubes de fitness. Integra punto de venta en tiempo real (POS), control de clientes y membresías con aforo dinámico, inventario sincronizado con Kardex inmutable, compras y proveedores, marcas, arqueos y turnos de caja, liquidación automatizada de nóminas para instructores, auditoría de eventos y catálogo maestro de parámetros de RR.HH.

---

## 🛠️ 1. Stack Tecnológico

| Capa | Tecnología | Descripción / Rol |
|---|---|---|
| **Backend Runtime** | **Node.js (LTS)** | Entorno de ejecución en servidor |
| **Backend Framework** | **Express + TypeScript** | Servidor HTTP RESTful con tipado estático estricto |
| **ORM / Base de Datos** | **Prisma v7 + SQLite / PostgreSQL** | Modelado de datos con SQLite en desarrollo y compatibilidad para PostgreSQL |
| **Validación de Esquemas** | **Zod / Custom Validators** | Validación estricta, sanitización de payloads y comprobación de cédulas ecuatorianas |
| **Seguridad & Tokens** | **JWT (`jsonwebtoken`) + Bcrypt** | Autenticación basada en tokens y hash criptográfico de contraseñas |
| **Frontend Framework** | **React 18 + TypeScript + Vite** | SPA reactiva con compilación de alto rendimiento modularizada |
| **Gestión de Estado** | **Zustand** | Estado global atómico y ligero para autenticación y sesiones |
| **Enrutamiento** | **React Router DOM v6** | Enrutamiento protegido con hashes de seguridad (`SEC_ROUTES`) |
| **Estilos & UI** | **Vanilla CSS + Design Tokens** | Sistema de diseño dark enterprise personalizado con tokens CSS, sin Tailwind |
| **Iconografía** | **Lucide React** | Vectores SVG limpios y consistentes (estandarizados a `size={16}` en badges y botones) |

---

## 🏗️ 2. Arquitectura de Software Implementada

### Backend N-Tier & Normalización de Datos
1. **Capa de Rutas (`routes/`)**: Define endpoints RESTful, middlewares de autenticación (`auth.middleware.ts`) y validación de parámetros.
2. **Capa de Controladores (`controllers/`)**: Centraliza la lógica de negocio, validaciones de unicidad case-insensitive (`.trim().toLowerCase()`), ordenamiento cronológico reactivo (`orderBy: { fecha_actualizacion: 'desc' }`) y actualizaciones en cascada.
3. **Capa de Persistencia (Prisma ORM)**: Esquema fuertemente tipado con índices únicos `@unique` en campos clave (`nombre`, `cedula`, `username`), integridad referencial y soft-delete (`eliminado: Boolean`).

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
* **`<FieldHint />` (`src/components/FieldHint.tsx`)**: Guías visuales y ayudas contextuales para formularios administrativos.
* **`<EmptyState />` (`src/components/EmptyState.tsx`)**: Estados vacíos elegantes cuando no hay resultados de búsqueda o filtros.
* **`<ConfirmDialog />` (`src/components/ConfirmDialog.tsx`)**: Cuadro de diálogo de confirmación para eliminaciones seguras.
* **`<AuditoriaModal />` (`src/components/AuditoriaModal.tsx`)**: Visor en tiempo real de logs de auditoría por módulo, nivel y usuario.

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

### C. Input Masking & Sanitización
* Sanitización global en tiempo real (`formatNombreInput`, `formatCedulaInput`, `formatRucCedulaInput`, `formatUsernameInput`) para impedir inyección de caracteres especiales o espacios indebidos.
* Formateador ecuatoriano oficial de teléfonos (`formatPhone`) para presentar números celulares y fijos en bloques legibles: `+593 91 002 5987`.
* Normalización automática a minúsculas en base de datos y renderizado en mayúsculas para presentación ejecutiva.

### D. Notificaciones Toast Inteligentes
* Deduplicación activa, duración de 5000 ms por alerta y persistencia global montada en la raíz (`App.tsx`).

---

## 📁 4. Estructura del Código

```
kapap/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma            # Esquema, modelos y relaciones de BD
│   │   ├── dev.db                   # Base de datos SQLite local
│   │   └── test/                    # Scripts de pruebas y carga masiva
│   │       ├── seed_cargos.ts       # Generador de 1,000 cargos y disciplinas
│   │       ├── seed_modalidades.ts  # Generador de 1,000 modalidades de pago
│   │       └── cleanup_duplicates.ts# Limpieza y deduplicación
│   ├── prisma.config.ts             # Configuración de Prisma v7
│   ├── src/
│   │   ├── index.ts                 # Punto de entrada del servidor Express
│   │   ├── db.ts                    # Instancia única de PrismaClient
│   │   ├── controllers/             # Controladores de lógica de negocio
│   │   │   ├── auth.controller.ts
│   │   │   ├── cargos.controller.ts
│   │   │   ├── clientes.controller.ts
│   │   │   ├── empleados.controller.ts
│   │   │   ├── marcas.controller.ts
│   │   │   ├── modalidadesPago.controller.ts
│   │   │   ├── productos.controller.ts
│   │   │   ├── proveedores.controller.ts
│   │   │   └── servicios.controller.ts
│   │   ├── middlewares/
│   │   │   └── auth.middleware.ts   # Validación de JWT y control de roles
│   │   ├── routes/                  # Definición de endpoints RESTful
│   │   │   ├── auth.routes.ts
│   │   │   ├── auditoria.routes.ts
│   │   │   ├── cajas.routes.ts
│   │   │   ├── cargos.routes.ts
│   │   │   ├── clientes.routes.ts
│   │   │   ├── empleados.routes.ts
│   │   │   ├── kardex.routes.ts
│   │   │   ├── marcas.routes.ts
│   │   │   ├── metodospago.routes.ts
│   │   │   ├── modalidadesPago.routes.ts
│   │   │   ├── nomina.routes.ts
│   │   │   ├── productos.routes.ts
│   │   │   ├── proveedores.routes.ts
│   │   │   ├── reportes.routes.ts
│   │   │   ├── servicios.routes.ts
│   │   │   └── ventas.routes.ts
│   │   └── utils/
│   │       ├── catchAsync.ts        # Envoltorio para manejo asíncrono seguro
│   │       ├── crudFactory.ts       # Fábrica genérica para operaciones CRUD
│   │       ├── phoneValidator.ts    # Validador y normalizador de teléfonos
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
│   │   ├── components/              # Sistema de componentes reutilizables
│   │   │   ├── ActionButtons.tsx/.css
│   │   │   ├── AuditoriaModal.tsx/.css
│   │   │   ├── Button.tsx/.css
│   │   │   ├── CajaStatusBadge.tsx/.css
│   │   │   ├── CargoSelector.tsx/.css
│   │   │   ├── ClientSelector.tsx/.css
│   │   │   ├── ConfirmDialog.tsx/.css
│   │   │   ├── EmptyState.tsx
│   │   │   ├── FieldHint.tsx/.css
│   │   │   ├── Modal.tsx/.css
│   │   │   ├── Pagination.tsx/.css
│   │   │   ├── PersonalAsignadoBadge.tsx/.css
│   │   │   ├── PersonalAsignadoModal.tsx
│   │   │   ├── RoleSelector.tsx/.css
│   │   │   ├── StatsScrollContainer.tsx/.css
│   │   │   ├── Table.tsx/.css
│   │   │   ├── TableSegmentedFilters.tsx/.css
│   │   │   ├── Textarea.tsx/.css
│   │   │   ├── TipoPagoSelector.tsx/.css
│   │   │   ├── ToastContext.tsx / Toast.tsx
│   │   │   ├── Toggle.tsx/.css
│   │   │   └── TopbarUserMenu.tsx/.css
│   │   ├── layouts/
│   │   │   ├── AuthLayout.tsx/.css  # Layout de autenticación
│   │   │   └── MainLayout.tsx/.css  # Layout con sidebar colapsable, topbar y footer fijo
│   │   ├── pages/
│   │   │   ├── Login.tsx            # Autenticación y registro
│   │   │   ├── Dashboard.tsx        # Panel gerencial con KPIs
│   │   │   ├── POS.tsx              # Facturación y venta rápida
│   │   │   ├── Clientes.tsx         # Gestión de miembros y alumnos
│   │   │   ├── Servicios.tsx        # Membresías y horarios
│   │   │   ├── Productos.tsx        # Catálogo de inventario y stock
│   │   │   ├── Proveedores.tsx      # Directorio de proveedores
│   │   │   ├── Marcas.tsx           # Catálogo de marcas de productos
│   │   │   ├── Empleados.tsx        # Control de personal, usuarios y nómina
│   │   │   └── CatalogosRRHH.tsx    # Parámetros de RR.HH. (Cargos y Modalidades)
│   │   ├── styles/
│   │   │   └── animations.css       # Animaciones de modales, skeleton y transiciones
│   │   ├── utils/
│   │   │   ├── formatters.ts        # Sanitizadores, formateador de teléfono y moneda
│   │   │   ├── routeSecurity.ts     # Hashes de rutas seguras
│   │   │   └── validators.ts        # Validadores de cédula, contraseñas y teléfonos
│   │   └── store/
│   │       └── authStore.ts         # Almacén Zustand para sesión activa
│   └── vite.config.ts
│
├── GUIDE_USER.md                    # Manual de usuario y flujos operativos
└── README.md                        # Documentación técnica general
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

### Parámetros de RR.HH. & Catálogos
| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/v1/cargos` | Lista disciplinas y cargos con conteo de personal asignado |
| `POST` | `/api/v1/cargos` | Crea nueva disciplina o cargo con validación de unicidad |
| `PUT` | `/api/v1/cargos/:id` | Actualiza nombre, descripción o estado (actualiza cascada en empleados) |
| `DELETE` | `/api/v1/cargos/:id` | Eliminación lógica (bloqueada si tiene personal asignado activo) |
| `GET` | `/api/v1/modalidades-pago` | Lista modalidades de pago ordenadas cronológicamente |
| `POST` | `/api/v1/modalidades-pago` | Crea modalidad de pago con tarifa base estándar |
| `PUT` | `/api/v1/modalidades-pago/:id` | Actualiza nombre, descripción, tarifa o estado |
| `DELETE` | `/api/v1/modalidades-pago/:id` | Eliminación lógica de modalidad |

### Módulos Operativos (Header `Authorization: Bearer <token>`)
| Módulo | Ruta Base | Operaciones Disponibles |
|---|---|---|
| **Clientes** | `/api/v1/clientes` | `GET`, `POST`, `PUT`, `DELETE` (Validación de cédula y plan) |
| **Productos** | `/api/v1/productos` | `GET`, `POST`, `PUT`, `DELETE` (Alerta Stock Crítico ≤ 5) |
| **Proveedores** | `/api/v1/proveedores`| `GET`, `POST`, `PUT`, `DELETE` (Directorio con RUC/Cédula y contacto) |
| **Marcas** | `/api/v1/marcas` | `GET`, `POST`, `PUT`, `DELETE` (Catálogo de marcas comerciales) |
| **Kardex** | `/api/v1/kardex` | `GET`, `POST` (Movimientos inmutables de inventario: ENTRADA / SALIDA / AJUSTE) |
| **Servicios / Planes** | `/api/v1/servicios` | `GET`, `POST`, `PUT`, `DELETE` (Membresías, aforos y disciplinas) |
| **Cajas & Turnos** | `/api/v1/cajas` | `GET`, `POST /abrir`, `POST /cerrar`, `GET /estado` (Arqueos) |
| **Ventas / POS** | `/api/v1/ventas` | `POST` (Transacción atómica con múltiples pagos y descuento de stock) |
| **Empleados** | `/api/v1/empleados` | `GET`, `POST`, `PUT`, Asistencias, Vinculación de usuarios y Roles |
| **Nómina** | `/api/v1/nomina` | `GET`, `PATCH /:id/pagar` (Cálculo mensual o por horas trabajadas) |
| **Auditoría** | `/api/v1/auditoria` | `GET` (Registro de eventos críticos, accesos y transacciones) |
| **Reportes / KPIs** | `/api/v1/reportes/resumen`| `GET` (Métricas consolidadas para Dashboard en tiempo real) |

---

## 📝 7. Convenciones de Código y Diseño

* **Tipado Estricto**: Cero uso de `any` no justificado; interfaces TypeScript compartidas en componentes.
* **Componentes Globales**: Reutilización obligatoria de `<Table />`, `<Pagination />`, `<ActionButtons />`, `<Button />`, `<Toggle />`, `<PersonalAsignadoBadge />` y `<TableSegmentedFilters />`.
* **Zero Page Scroll**: Las páginas de gestión se mantienen 100% contenidas en el viewport vertical sin barras de desplazamiento de página completa.
* **Scroll Horizontal Oculto**: Contenedores de tarjetas métricas con scroll suave invisible (`scrollbar-width: none`), manteniendo los botones de acción fijos a la derecha.
* **Normalización de Datos**: Entradas sanitizadas con `formatNombreInput`, guardado en minúsculas en backend y visualización ejecutiva en mayúsculas en tablas.
* **Formato Telefónico Ecuador**: Formateo estandarizado `+593 9X XXX XXXX` para presentación en modales y tablas.

---

*Desarrollado y mantenido por **JSC JavicSoftCode** © {new Date().getFullYear()} · Todos los derechos reservados.*
 /:id/pagar` (Cálculo mensual o por horas) |
| **Métricas** | `/api/v1/reportes/resumen`| `GET` (KPIs consolidados para Dashboard) |

---

## 📝 7. Convenciones de Código y Diseño
* **Tipado Estricto**: Cero uso de `any` no justificado; interfaces TypeScript compartidas en componentes.
* **Componentes Globales**: Reutilización obligatoria de `<Table />`, `<Pagination />`, `<ActionButtons />`, `<Button />` y `<Textarea />`.
* **Zero Page Scroll**: Las páginas de gestión se mantienen 100% contenidas en el viewport vertical sin barras de desplazamiento de página completa.
* **Normalización de Datos**: Entradas sanitizadas con `formatNombreInput`, guardado en minúsculas en backend y visualización ejecutiva en mayúsculas en tablas.

---

*Desarrollado y mantenido por **JSC JavicSoftCode** © {new Date().getFullYear()} · Todos los derechos reservados.*
