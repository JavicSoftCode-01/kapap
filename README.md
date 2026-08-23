# 🥋 KAPAP (POS & ACADEMY) — Documentación Técnica del Proyecto

> **Estado del Proyecto:** 🟡 En Desarrollo Activo  
> **Organización:** JSC JavicSoftCode  
> **Versión Actual:** v1.1.0-dev

Sistema de gestión empresarial integral diseñado para academias de artes marciales, centros de combate y clubes de fitness. Integra punto de venta en tiempo real (POS), control de membresías con aforo dinámico, inventario sincronizado con Kardex inmutable, liquidación automatizada de nóminas para instructores y catálogo maestro de parámetros de RR.HH.

---

## 🛠️ 1. Stack Tecnológico

| Capa | Tecnología | Descripción / Rol |
|---|---|---|
| **Backend Runtime** | **Node.js (LTS)** | Entorno de ejecución en servidor |
| **Backend Framework** | **Express + TypeScript** | Servidor HTTP RESTful con tipado estático estricto |
| **ORM / Base de Datos** | **Prisma v7 + SQLite / PostgreSQL** | Modelado de datos con SQLite en desarrollo y compatibilidad para PostgreSQL |
| **Validación de Esquemas** | **Zod** | Validación estricta y sanitización de payloads en backend |
| **Seguridad & Tokens** | **JWT (`jsonwebtoken`) + Bcrypt** | Autenticación basada en tokens y hash criptográfico de contraseñas |
| **Frontend Framework** | **React 18 + TypeScript + Vite** | SPA reactiva con compilación de alto rendimiento modularizada |
| **Gestión de Estado** | **Zustand** | Estado global atómico y ligero para autenticación y sesiones |
| **Enrutamiento** | **React Router DOM v6** | Enrutamiento protegido con hashes de seguridad (`SEC_ROUTES`) |
| **Estilos & UI** | **Vanilla CSS + Design Tokens** | Sistema de diseño dark enterprise personalizado, sin Tailwind |
| **Iconografía** | **Lucide React** | Vectores SVG limpios y consistentes |

---

## 🏗️ 2. Arquitectura de Software Implementada

### Backend N-Tier & Normalización de Datos
1. **Capa de Rutas (`routes/`)**: Define los endpoints de la API, middleware de autenticación y validación de parámetros.
2. **Capa de Controladores / Servicios (`services/` & `routes/`)**: Centraliza la lógica de negocio, validaciones de unicidad case-insensitive (`.trim().toLowerCase()`) y ordenamiento cronológico reactivo (`orderBy: { fecha_actualizacion: 'desc' }`).
3. **Capa de Persistencia (Prisma ORM)**: Esquema fuertemente tipado con índices únicos `@unique` en campos clave (`nombre`, `cedula`, `username`) para consultas de alta velocidad en sub-milisegundos.

### Frontend Modular con Componentes Globales Reutilizables
* **`<Table />` (`src/components/Table.tsx`)**: Tabla enterprise con cabeceras fijas (`sticky headers`), contención de altura sin scroll global (`max-height: calc(100vh - 433px)`), anchos porcentuales estrictos (`Column.width`), alineación configurable y hover luminoso cyan (`rgba(56, 189, 248, 0.075)`).
* **`<Pagination />` (`src/components/Pagination.tsx`)**: Paginador estándar de 10 filas por página con selector numérico dinámico y resumen adaptativo (`itemLabel`).
* **`<ActionButtons />` (`src/components/ActionButtons.tsx`)**: Botones estandarizados de Editar y Eliminar con tooltips, iconos proporcionales (tamaño 13) y estados deshabilitados.
* **`<Button />` (`src/components/Button.tsx`)**: Botón interactivo con variantes (`primary`, `secondary`, `danger`), spinners de carga y soporte para iconos automáticos.
* **`<Textarea />` (`src/components/Textarea.tsx`)**: Input multilínea con contador de caracteres (`showCount={true}`), iconos laterales y límite de longitud.
* **Sistema de Modales & Animaciones (`src/styles/animations.css`)**: Modales con apertura y cierre por contracción central simétrica (`modalPopIn` / `modalPopOut` en 250ms), desenfoque de fondo y **bloqueo de cierre accidental** al hacer clic fuera del modal.

---

## 🔒 3. Arquitectura de Seguridad Implementada

### A. Ofuscación de Rutas (`SEC_ROUTES`)
Para evitar ataques de enumeración y que identificadores viajen expuestos en la URL, las rutas internas están ofuscadas:
* `LOGIN`: `/auth/sec_8f92ab01c4d7e/iniciar-sesion`
* `REGISTER`: `/auth/sec_8f92ab01c4d7e/crear-cuenta`
* `DASHBOARD`: `/app/portal_e4b19c8f03a27/metricas_kpi`
* `POS`: `/app/portal_e4b19c8f03a27/punto-de-venta`
* `PRODUCTOS`: `/app/portal_e4b19c8f03a27/catalogo-inventario`
* `EMPLEADOS`: `/app/portal_e4b19c8f03a27/gestion-personal`
* `CATALOGOS_RRHH`: `/app/portal_e4b19c8f03a27/parametros-rrhh`

### B. Route Guards & Control de Historial
* **`PublicOnlyRouteGuard`**: Impide que un usuario autenticado vuelva al login mediante el botón "Atrás".
* **`ProtectedRouteGuard`**: Impide que un usuario sin sesión acceda a vistas privadas, redirigiendo de inmediato al login con reemplazo de historial (`replace: true`).

### C. Input Masking & Sanitización
* Sanitización global en tiempo real (`formatNombreInput`) para impedir inyección de caracteres especiales o dobles espacios.
* Normalización automática a minúsculas en base de datos y renderizado en mayúsculas para presentación ejecutiva.

### D. Notificaciones Toast Inteligentes
* Deduplicación activa, duración de 5000 ms por alerta y persistencia global montada en la raíz (`App.tsx`).

---

## 📁 4. Estructura del Código

```
kapap/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma            # Esquema y relaciones de BD
│   │   ├── dev.db                   # Base de datos SQLite
│   │   └── test/                    # Scripts de pruebas y carga masiva
│   │       ├── seed_cargos.ts       # Generador de 1,000 cargos y disciplinas
│   │       ├── seed_modalidades.ts  # Generador de 1,000 modalidades de pago
│   │       └── cleanup_duplicates.ts# Limpieza y deduplicación
│   ├── prisma.config.ts             # Configuración de Prisma v7
│   ├── src/
│   │   ├── index.ts                 # Punto de entrada del servidor Express
│   │   ├── db.ts                    # Instancia única de PrismaClient
│   │   ├── middlewares/
│   │   │   └── auth.middleware.ts   # Validación de JWT y control de roles
│   │   ├── routes/
│   │   │   ├── auth.routes.ts       # Autenticación y registro
│   │   │   ├── clientes.routes.ts   # Gestión de miembros y alumnos
│   │   │   ├── productos.routes.ts  # Catálogo e inventario
│   │   │   ├── kardex.routes.ts     # Movimientos inmutables de stock
│   │   │   ├── servicios.routes.ts  # Membresías y horarios
│   │   │   ├── cajas.routes.ts      # Arqueos y turnos de caja
│   │   │   ├── ventas.routes.ts     # Facturación POS
│   │   │   ├── empleados.routes.ts  # Ficha de personal y asistencias
│   │   │   ├── cargos.routes.ts     # Catálogo de disciplinas y cargos
│   │   │   ├── modalidadesPago.routes.ts # Catálogo de modalidades de pago
│   │   │   └── nomina.routes.ts     # Liquidación de nómina
│   │   └── utils/
│   │       ├── crudFactory.ts       # Fábrica genérica para operaciones CRUD
│   │       └── errorHandler.ts      # Manejo estandarizado de errores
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
│   │   ├── components/
│   │   │   ├── Table.tsx/.css       # Tabla enterprise con sticky headers y scroll interno
│   │   │   ├── Pagination.tsx/.css  # Paginador dinámico estándar de 10 filas
│   │   │   ├── ActionButtons.tsx/.css # Botones globales de acción (Editar/Eliminar)
│   │   │   ├── Button.tsx/.css      # Botón con loader sin deformación
│   │   │   ├── Textarea.tsx/.css    # Textarea con contador de caracteres
│   │   │   └── ToastContext.tsx     # Contexto de alertas toast
│   │   ├── layouts/
│   │   │   ├── AuthLayout.tsx/.css  # Layout de autenticación
│   │   │   └── MainLayout.tsx/.css  # Layout con sidebar colapsable, topbar y footer fijo
│   │   ├── pages/
│   │   │   ├── Login.tsx            # Autenticación
│   │   │   ├── Dashboard.tsx        # Panel con KPIs en tiempo real
│   │   │   ├── POS.tsx              # Facturación y venta rápida
│   │   │   ├── Productos.tsx        # Gestión de inventario
│   │   │   ├── Servicios.tsx        # Membresías y horarios
│   │   │   ├── Empleados.tsx        # Control de personal, usuarios y nómina
│   │   │   └── CatalogosRRHH.tsx    # Parámetros de RR.HH. (Cargos y Modalidades)
│   │   ├── styles/
│   │   │   └── animations.css       # Animaciones de modales, páginas y skeleton
│   │   ├── utils/
│   │   │   ├── formatters.ts        # Sanitizadores de entrada y formato de moneda
│   │   │   ├── routeSecurity.ts     # Hashes de rutas seguras
│   │   │   └── validators.ts        # Validadores de cédula y contraseñas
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
* **Node.js**: Versión 18 o superior.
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
| `PUT` | `/api/v1/cargos/:id` | Actualiza nombre, descripción o estado de un cargo |
| `DELETE` | `/api/v1/cargos/:id` | Eliminación lógica (protegida si tiene personal asignado) |
| `GET` | `/api/v1/modalidades-pago` | Lista modalidades de pago ordenadas por actualización |
| `POST` | `/api/v1/modalidades-pago` | Crea modalidad de pago con tarifa base por defecto |
| `PUT` | `/api/v1/modalidades-pago/:id` | Actualiza nombre, descripción, tarifa o estado |
| `DELETE` | `/api/v1/modalidades-pago/:id` | Eliminación lógica de modalidad |

### Módulos Operativos (Requieren Header `Authorization: Bearer <token>`)
| Módulo | Ruta Base | Operaciones Disponibles |
|---|---|---|
| **Clientes** | `/api/v1/clientes` | `GET`, `POST`, `PUT`, `DELETE` |
| **Productos** | `/api/v1/productos` | `GET`, `POST`, `PUT`, `DELETE`, Alerta Stock ≤ 5 |
| **Kardex** | `/api/v1/kardex` | `GET`, `POST` (Movimientos inmutables de inventario) |
| **Membresías** | `/api/v1/servicios` | `GET`, `POST`, `PUT`, `DELETE` |
| **Ventas / POS** | `/api/v1/ventas` | `POST` (Transacción atómica con múltiples pagos y descuento de stock) |
| **Empleados** | `/api/v1/empleados` | `GET`, `POST`, `PUT`, Asistencias y Roles |
| **Nómina** | `/api/v1/nomina` | `GET`, `PATCH /:id/pagar` (Cálculo mensual o por horas) |
| **Métricas** | `/api/v1/reportes/resumen`| `GET` (KPIs consolidados para Dashboard) |

---

## 📝 7. Convenciones de Código y Diseño
* **Tipado Estricto**: Cero uso de `any` no justificado; interfaces TypeScript compartidas en componentes.
* **Componentes Globales**: Reutilización obligatoria de `<Table />`, `<Pagination />`, `<ActionButtons />`, `<Button />` y `<Textarea />`.
* **Zero Page Scroll**: Las páginas de gestión se mantienen 100% contenidas en el viewport vertical sin barras de desplazamiento de página completa.
* **Normalización de Datos**: Entradas sanitizadas con `formatNombreInput`, guardado en minúsculas en backend y visualización ejecutiva en mayúsculas en tablas.

---

*Desarrollado y mantenido por **JSC JavicSoftCode** © {new Date().getFullYear()} · Todos los derechos reservados.*
