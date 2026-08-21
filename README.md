# 🥋 KAPAP (POS & ACADEMY) — Documentación Técnica del Proyecto

> **Estado del Proyecto:** 🟡 En Desarrollo Activo  
> **Organización:** JSC JavicSoftCode  
> **Versión Actual:** v1.0.0-dev

Sistema de gestión empresarial integral diseñado para academias de artes marciales, centros de combate y clubes de fitness. Integra punto de venta en tiempo real (POS), control de membresías con aforo dinámico, inventario sincronizado con Kardex inmutable y liquidación automatizada de nóminas para instructores.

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

### Backend N-Tier (Clean Architecture)
El backend utiliza un patrón de diseño en 3 capas que separa las responsabilidades y mejora la mantenibilidad:
1. **Capa de Rutas (`routes/`)**: Define los endpoints de la API y mapea los verbos HTTP hacia el controlador correspondiente. No contiene lógica.
2. **Capa de Controladores (`controllers/`)**: Procesa la petición (`req`), valida los datos de entrada con Zod y llama al servicio adecuado. Formatea la respuesta (`res`).
3. **Capa de Servicios (`services/`)**: Centraliza todas las reglas y la **lógica de negocio**, interactuando directamente con la base de datos (Prisma). Esto permite reutilizar lógica sin depender de HTTP.

### Frontend con Single Responsibility Principle (SRP)
Los componentes complejos (como el Punto de Venta `POS.tsx`) están separados en subcomponentes funcionales más pequeños (ej. `ClientSelector.tsx`) para aislar la lógica de estado y mejorar la mantenibilidad del árbol de renderizado de React.

---

## 🔒 2. Arquitectura de Seguridad Implementada

### A. Ofuscación de Rutas (`SEC_ROUTES`)
Para evitar ataques de enumeración y que datos sensibles o identificadores viajen expuestos en la URL, las rutas internas están ofuscadas mediante identificadores seguros:
- `LOGIN`: `/auth/sec_8f92ab01c4d7e/iniciar-sesion`
- `REGISTER`: `/auth/sec_8f92ab01c4d7e/crear-cuenta`
- `DASHBOARD`: `/app/portal_e4b19c8f03a27/metricas_kpi`
- `POS`: `/app/portal_e4b19c8f03a27/punto-de-venta`
- `PRODUCTOS`: `/app/portal_e4b19c8f03a27/catalogo-inventario`
- `EMPLEADOS`: `/app/portal_e4b19c8f03a27/gestion-personal`

### B. Route Guards & Control de Historial
- **`PublicOnlyRouteGuard`**: Impide que un usuario autenticado vuelva al login o register mediante el botón "Atrás" del navegador.
- **`ProtectedRouteGuard`**: Impide que un usuario sin sesión acceda a vistas privadas, redirigiendo de inmediato al login con reemplazo de historial (`replace: true`).

### C. Input Masking sin Sugerencias del Navegador
- En el formulario de registro se aplica la técnica de enmascaramiento nativo CSS (`-webkit-text-security: disc` sobre `type="text"` con `autoComplete="off"`).
- Esto evita que los gestores de contraseñas de Chromium/Brave/Edge muestren popups molestos de credenciales de administrador en la pantalla de nuevo registro.

### D. Notificaciones Toast Inteligentes
- **Deduplicación activa**: Evita que clics repetitivos saturen la pantalla con mensajes idénticos.
- **Temporizador fijo**: Duración exacta de 5000 ms por alerta.
- **Sobrevivencia a rutas**: El proveedor `ToastProvider` envuelve a toda la aplicación en la raíz (`App.tsx`), permitiendo que mensajes de logout se muestren fluidamente al llegar al login.

---

## 📁 3. Estructura del Código

```
kapap/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma            # Esquema y relaciones de BD
│   │   └── dev.db                   # Base de datos local SQLite
│   ├── prisma.config.ts             # Configuración de Prisma v7
│   ├── src/
│   │   ├── index.ts                 # Punto de entrada del servidor Express
│   │   ├── db.ts                    # Instancia única de PrismaClient
│   │   ├── controllers/
│   │   │   ├── auth.controller.ts   # Validaciones Zod y parseo de peticiones
│   │   │   ├── clientes.controller.ts
│   │   │   ├── productos.controller.ts
│   │   │   ├── ventas.controller.ts
│   │   │   └── cajas.controller.ts
│   │   ├── services/
│   │   │   ├── auth.service.ts      # Lógica de negocio, hashing y JWT
│   │   │   ├── clientes.service.ts  # Reglas de membresías y clientes
│   │   │   ├── productos.service.ts # Lógica de inventario
│   │   │   ├── ventas.service.ts    # Transacciones y control de stock
│   │   │   └── cajas.service.ts     # Arqueos y validación de turnos
│   │   ├── middlewares/
│   │   │   └── auth.middleware.ts   # Validación de JWT y control de roles
│   │   ├── routes/
│   │   │   ├── auth.routes.ts       # Enrutamiento hacia controllers
│   │   │   ├── clientes.routes.ts
│   │   │   ├── productos.routes.ts
│   │   │   ├── kardex.routes.ts
│   │   │   ├── servicios.routes.ts
│   │   │   ├── cajas.routes.ts
│   │   │   ├── ventas.routes.ts
│   │   │   ├── empleados.routes.ts
│   │   │   └── nomina.routes.ts
│   │   └── utils/
│   │       └── crudFactory.ts       # Fábrica genérica para operaciones CRUD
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
│   │   │   ├── Button.tsx/.css      # Botón con loader sin deformación de layout
│   │   │   ├── Toast.tsx/.css       # Componente de alerta tipo Toast
│   │   │   └── ToastContext.tsx     # Contexto de alertas con deduplicación
│   │   ├── features/
│   │   │   └── auth/
│   │   │       ├── AuthCard.tsx     # Contenedor con animación de altura por ResizeObserver
│   │   │       ├── AuthCard.css     # Estilos de tarjeta y transiciones
│   │   │       ├── LoginForm.tsx    # Formulario de login con límites de longitud
│   │   │       └── RegisterForm.tsx # Registro con validación en tiempo real y sanitización
│   │   ├── layouts/
│   │   │   ├── AuthLayout.tsx/.css  # Layout 50/50 con panel visual y fondo oscuro
│   │   │   ├── MainLayout.tsx/.css  # Layout con sidebar colapsable y topbar
│   │   │   └── NotificationCenter.tsx/.css # Centro de notificaciones con viewport de 3 items
│   │   ├── pages/
│   │   │   ├── Login.tsx            # Página de autenticación
│   │   │   ├── Dashboard.tsx        # Panel con KPIs en tiempo real
│   │   │   ├── POS.tsx              # Facturación y venta rápida (Refactorizado con SRP)
│   │   │   ├── Productos.tsx        # Gestión de inventario
│   │   │   ├── Servicios.tsx        # Membresías y horarios
│   │   │   └── Empleados.tsx        # Control de personal, usuarios y nómina
│   │   ├── services/
│   │   │   └── api.ts               # Cliente fetch con inyección automática de Bearer Token
│   │   ├── store/
│   │   │   └── authStore.ts         # Almacén de Zustand para sesión de usuario
│   │   └── utils/
│   │       ├── constants.ts         # Roles y constantes de negocio
│   │       ├── routeSecurity.ts     # Hashes de rutas seguras
│   │       └── validators.ts        # Validadores de contraseña, usuario y cédula ecuatoriana
│   └── vite.config.ts
│
├── MASTER.md                        # Manual de usuario y flujos de negocio
└── README.md                        # Documentación técnica general
```

---

## ⚡ 4. Puesta en Marcha (Instalación & Desarrollo)

### Requisitos Previos
- **Node.js**: Versión 18 o superior.
- **NPM**: Versión 9 o superior.

### Paso 1: Configurar y Arrancar el Backend

```bash
# Entrar a la carpeta del backend
cd backend

# Instalar dependencias
npm install

# Generar el cliente Prisma y sincronizar la base de datos
npx prisma db push

# Iniciar el servidor en modo desarrollo
npm run dev
```
> El servidor backend iniciará en: `http://localhost:3000`

### Paso 2: Configurar y Arrancar el Frontend

```bash
# En una nueva terminal, entrar al frontend
cd frontend

# Instalar dependencias
npm install

# Iniciar el servidor de desarrollo de Vite
npm run dev
```
> La aplicación frontend estará disponible en: `http://localhost:5173`

---

## 📡 5. Endpoints Principales de la API

### Autenticación
| Método | Endpoint | Parámetros Body | Descripción |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | `{ username, password }` | Registra usuario en estado `PENDIENTE` |
| `POST` | `/api/v1/auth/login` | `{ username, password }` | Valida credenciales y emite token JWT |

### Módulos Principales (Requieren Header `Authorization: Bearer <token>`)
| Módulo | Ruta Base | Operaciones Disponibles |
|---|---|---|
| **Clientes** | `/api/v1/clientes` | `GET`, `POST`, `PUT`, `DELETE` |
| **Productos** | `/api/v1/productos` | `GET`, `POST`, `PUT`, `DELETE`, Alerta Stock ≤ 5 |
| **Kardex** | `/api/v1/kardex` | `GET`, `POST` (Registro inmutable de movimientos) |
| **Membresías** | `/api/v1/servicios` | `GET`, `POST`, `PUT`, `DELETE` |
| **Ventas / POS** | `/api/v1/ventas` | `POST` (Transacción atómica con múltiples pagos y descuento de stock) |
| **Empleados** | `/api/v1/empleados` | `GET`, `POST`, `PUT`, Asignación de Roles |
| **Nómina** | `/api/v1/nomina` | `GET`, `PATCH /:id/pagar` (Cálculo mensual o por horas) |
| **Métricas** | `/api/v1/reportes/resumen`| `GET` (KPIs consolidados para Dashboard) |

---

## 📝 6. Convenciones de Código
- **Tipado estricto**: No usar `any` salvo excepciones justificadas.
- **Control de errores asíncronos**: Envolver siempre llamadas API en bloques `try/catch` con feedback por Toast.
- **Micro-interacciones**: Seguir la escala de tokens definida en `index.css` y las curvas de animación optimizadas en `AuthCard.css`.

---

*Desarrollado y mantenido por **JSC JavicSoftCode** © {new Date().getFullYear()} · Todos los derechos reservados.*
