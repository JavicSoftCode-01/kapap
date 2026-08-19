# KAPACK — Sistema de Gestión para Academias

Sistema de gestión integral para la empresa **KAPACK**, especializada en la impartición de artes marciales y actividades físicas. Cubre desde el control de membresías y asistencia hasta el POS, inventario y nómina de entrenadores.

---

## 🚀 Stack Tecnológico

| Capa       | Tecnología                                     |
|------------|------------------------------------------------|
| Backend    | Node.js · Express · TypeScript                 |
| Base Datos | SQLite (dev) — migrar a PostgreSQL en prod      |
| ORM        | Prisma v7                                      |
| Auth       | JWT (`jsonwebtoken`) + bcrypt                  |
| Frontend   | Vite · React 18 · TypeScript · Vanilla CSS     |
| Estado     | Zustand                                        |
| Routing    | react-router-dom v6                            |

---

## 📁 Estructura del proyecto

```
kapap/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Modelos de BD
│   │   └── dev.db              # SQLite (git-ignorado)
│   ├── prisma.config.ts        # Config Prisma v7
│   ├── src/
│   │   ├── index.ts            # Entrada Express
│   │   ├── db.ts               # Instancia PrismaClient
│   │   ├── controllers/
│   │   │   └── auth.controller.ts
│   │   ├── middlewares/
│   │   │   └── auth.middleware.ts
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   ├── proveedores.routes.ts
│   │   │   ├── clientes.routes.ts
│   │   │   ├── marcas.routes.ts
│   │   │   ├── metodospago.routes.ts
│   │   │   ├── productos.routes.ts
│   │   │   ├── kardex.routes.ts
│   │   │   ├── servicios.routes.ts
│   │   │   ├── cajas.routes.ts
│   │   │   ├── ventas.routes.ts
│   │   │   ├── empleados.routes.ts
│   │   │   ├── nomina.routes.ts
│   │   │   └── reportes.routes.ts
│   │   └── utils/
│   │       └── crudFactory.ts  # Generador genérico de CRUDs
│   └── tsconfig.json
│
└── frontend/
    ├── src/
    │   ├── App.tsx             # Router + Layout protegido
    │   ├── index.css           # Design tokens globales
    │   ├── components/
    │   │   ├── Button.tsx/css
    │   │   ├── Input.tsx/css
    │   │   ├── Table.tsx/css   # Tabla genérica reutilizable
    │   │   ├── Toast.tsx/css
    │   │   ├── ToastContext.tsx
    │   │   └── Sidebar.tsx/css # Navegación lateral colapsable
    │   ├── pages/
    │   │   ├── Login.tsx/css
    │   │   ├── Dashboard.tsx/css  # KPIs en tiempo real
    │   │   ├── Proveedores.tsx
    │   │   ├── Productos.tsx
    │   │   ├── Servicios.tsx
    │   │   ├── POS.tsx
    │   │   └── Empleados.tsx
    │   ├── services/
    │   │   └── api.ts          # fetchApi con JWT automático
    │   └── store/
    │       └── authStore.ts    # Zustand auth state
    └── vite.config.ts
```

---

## ⚙️ Instalación y arranque

### Backend

```bash
cd backend
npm install
# Sincroniza el schema con la BD
npx prisma db push
# Inicia en modo desarrollo
npm run dev
```

El backend corre en: `http://localhost:3000`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

El frontend corre en: `http://localhost:5173`

---

## 🔐 API Endpoints

### Autenticación
| Método | Ruta                     | Descripción              |
|--------|--------------------------|--------------------------|
| POST   | `/api/v1/auth/register`  | Registrar usuario        |
| POST   | `/api/v1/auth/login`     | Login → devuelve JWT     |

### Catálogos (todos requieren JWT)
| Módulo        | Base                          |
|---------------|-------------------------------|
| Proveedores   | `/api/v1/proveedores`         |
| Clientes      | `/api/v1/clientes`            |
| Marcas        | `/api/v1/marcas`              |
| Métodos Pago  | `/api/v1/metodos-pago`        |
| Productos     | `/api/v1/productos`           |
| Kardex        | `/api/v1/kardex`              |
| Servicios     | `/api/v1/servicios`           |
| Cajas         | `/api/v1/cajas`               |
| Ventas        | `/api/v1/ventas`              |
| Empleados     | `/api/v1/empleados`           |
| Nómina        | `/api/v1/nomina`              |
| Reportes      | `/api/v1/reportes/resumen`    |

---

## 🧠 Lógica de Negocio Clave

### Control de Inventario (Kardex)
- Cada entrada/salida registra un `MovimientoInventario` vinculado al usuario que lo hizo.
- El stock del producto se actualiza **en la misma transacción** → garantía de consistencia.
- Si el stock es ≤ 5, el Dashboard y la vista de Productos lo destacan visualmente.

### POS / Ventas
- Una venta es atómica: crea la cabecera, los detalles y los pagos en **una sola transacción**.
- Soporta **múltiples métodos de pago** por venta (ej. 50% efectivo + 50% transferencia).
- Al vender un producto, descuenta el stock automáticamente. Si no hay stock suficiente, la transacción falla completa.

### Nómina Inteligente
- Empleados `FIJO`: el monto es el salario base directo.
- Empleados `POR_HORA`: suma todas las `horas_trabajadas` del mes desde `Asistencia` y multiplica por la tarifa.
- Endpoint `PATCH /nomina/:id/pagar` marca el pago y registra la `fecha_pago`.

---

## 📊 Dashboard Gerencial
Ejecuta 7 consultas en paralelo (`Promise.all`) y devuelve en un solo request:
- Ingresos del mes y de hoy
- N° de ventas del día
- Membresías activas
- Total de clientes y empleados
- Nómina pendiente de pago
- Lista de productos con stock crítico (≤ 5 unidades)

---

## 🗄️ Modelos de Base de Datos

```
Usuario → Caja → Venta → DetalleVenta → Producto
                       → Pago → MetodoPago
                       → Membresia → Plan → Servicio
                                   → Horario
       → MovimientoInventario → Producto

Empleado → Asistencia
         → PagoEmpleado
```
