# 🥋 KAPAP — Guía Maestra y Manual de Uso del Sistema (MASTER.md)

Bienvenido a la **Guía Maestra de Usuario** de **KAPAP (POS & ACADEMY)**. Este documento explica paso a paso cómo funciona el sistema, desde el registro inicial de una persona hasta la administración completa de los módulos diarios.

> **Última Actualización:** Arquitectura Escalable N-Tier (v1.0.0-dev)

---

## 📋 Índice del Manual
1. [Flujo de Autenticación y Seguridad](#1-flujo-de-autenticación-y-seguridad)
   - [Paso 1: Registro de un Nuevo Usuario](#paso-1-registro-de-un-nuevo-usuario)
   - [Paso 2: Aprobación y Asignación de Roles por el Administrador](#paso-2-aprobación-y-asignación-de-roles-por-el-administrador)
   - [Paso 3: Inicio de Sesión](#paso-3-inicio-de-sesión)
   - [Paso 4: Cierre de Sesión Seguro](#paso-4-cierre-de-sesión-seguro)
2. [Estructura de Roles y Permisos](#2-estructura-de-roles-y-permisos)
3. [Guía de Módulos del Sistema](#3-guía-de-módulos-del-sistema)
   - [Dashboard Gerencial (Métricas & KPIs)](#dashboard-gerencial)
   - [Punto de Venta (POS) & Facturación](#punto-de-venta-pos)
   - [Inventario & Kardex de Productos](#inventario--kardex)
   - [Servicios, Clases & Membresías](#servicios--membresías)
   - [Gestión de Empleados, Nómina y Accesos](#gestión-de-empleados-y-nómina)
4. [Buenas Prácticas y Reglas de Seguridad](#4-buenas-prácticas-y-reglas-de-seguridad)

---

## 1. Flujo de Autenticación y Seguridad

El sistema KAPAP implementa un flujo de **Aprobación Administrativa Obligatoria** para evitar accesos no autorizados a los datos financieros y operativos de la academia.

```mermaid
sequenceDiagram
    autonumber
    actor U as Nuevo Usuario
    participant R as Pantalla Registro
    actor A as Superadministrador
    participant N as Centro de Notificaciones
    participant E as Panel de Empleados / Usuarios
    participant L as Pantalla Login

    U->>R: Completa Usuario y Contraseña
    R->>R: Validación estricta en tiempo real
    R-->>A: Registro exitoso (Estado: PENDIENTE)
    A->>N: Recibe alerta visual en la campanita
    A->>E: Selecciona usuario y asigna Rol (ADMIN, INSTRUCTOR, etc.)
    U->>L: Ingresa credenciales aprobadas
    L-->>U: Acceso concedido al Dashboard
```

### Paso 1: Registro de un Nuevo Usuario
1. En la pantalla principal, selecciona la pestaña **"Registrarse"**.
2. **Nombre de Usuario**:
   - Longitud de **3 a 20 caracteres**.
   - Solo se permiten letras (`a-z`, `A-Z`), números (`0-9`), puntos (`.`) y guiones bajos (`_`).
   - El sistema sanitiza en tiempo real y cuenta los caracteres (`ej: 7/20`).
3. **Contraseña y Confirmación**:
   - Longitud de **8 a 20 caracteres**.
   - Debe contener al menos **una letra mayúscula**, **una minúscula** y **un número**.
   - El sistema muestra una barra interactiva de seguridad y valida dinámicamente si faltan requisitos.
4. Al hacer clic en **"Crear Cuenta & Acceder"**:
   - El usuario se registra en la base de datos con el rol especial **`PENDIENTE`**.
   - Se muestra un Toast informativo indicando que la cuenta está en espera de aprobación por un Administrador.

---

### Paso 2: Aprobación y Asignación de Roles por el Administrador
1. El Administrador en sesión activa observa una alerta visual en la campanita superior (**Centro de Notificaciones**).
2. Al abrir las notificaciones, verá los usuarios registrados recientemente con la etiqueta `Sin Rol Asignado`.
3. Al pulsar sobre la notificación, el sistema lo dirige directamente a la pestaña **Usuarios** dentro del módulo de **Empleados**.
4. El Administrador selecciona el rol correspondiente para la persona:
   - `ADMIN` (Acceso total administrativo)
   - `INSTRUCTOR` (Gestión de clases, asistencias y miembros)
   - `CAJERO` (Operaciones del Punto de Venta y cobros)
   - `RECEPCION` (Atención, membresías y registro de clientes)
5. Una vez asignado el rol, el estado del usuario cambia de **"⏳ Pendiente de Aprobación"** a **"✓ Activo"**.

---

### Paso 3: Inicio de Sesión
1. El usuario aprobado va a la pestaña **"Iniciar Sesión"**.
2. Ingresa su nombre de usuario y contraseña (máximo 20 caracteres en ambos campos).
3. Si el usuario aún no ha sido aprobado, el sistema le informará que su cuenta sigue pendiente de asignación de rol.
4. Al autenticarse correctamente, el sistema emite un token de sesión seguro y lo redirige automáticamente al **Dashboard**.

---

### Paso 4: Cierre de Sesión Seguro
1. Para salir, pulsa el botón **"Cerrar sesión"** ubicado al final del menú lateral (sidebar).
2. El sistema elimina de forma instantánea el token de seguridad y las credenciales en memoria.
3. El usuario es redirigido inmediatamente a la pantalla de Login con reemplazo de historial para evitar retrocesos accidentales.
4. Se muestra un Toast de confirmación: *"Sesión cerrada correctamente. ¡Gracias por tu trabajo, @usuario!"*.

---

## 2. Estructura de Roles y Permisos

| Rol | Acceso a POS | Inventario / Kardex | Empleados / Nómina | Configuración / Roles |
|---|:---:|:---:|:---:|:---:|
| **Superadmin (`jscAdmin`)** | ✅ Total | ✅ Total | ✅ Total | ✅ Total |
| **Administrador (`ADMIN`)** | ✅ Total | ✅ Total | ✅ Total | ✅ Asignación |
| **Instructor (`INSTRUCTOR`)** | ❌ | 👁️ Solo consulta | ⏱️ Asistencias | ❌ |
| **Cajero (`CAJERO`)** | ✅ Facturación | 👁️ Consulta stock | ❌ | ❌ |
| **Pendiente (`PENDIENTE`)** | 🚫 Sin acceso | 🚫 Sin acceso | 🚫 Sin acceso | 🚫 Sin acceso |

---

## 3. Guía de Módulos del Sistema

### Dashboard Gerencial
- **Métricas en Tiempo Real**: Visualización de ingresos totales del mes y del día.
- **Membresías**: Conteo de alumnos activos y alertas de vencimiento de planes.
- **Stock Crítico**: Alerta visual automática de productos con 5 unidades o menos para reposición inmediata.
- **Nómina Pendiente**: Total estimado a pagar a instructores fijos o por horas.

### Punto de Venta (POS)
- **Cobro Rápido**: Búsqueda inmediata de productos y servicios/membresías.
- **Múltiples Formas de Pago**: Permite dividir un pago entre Efectivo, Transferencia o Tarjeta.
- **Cálculo Automático de Vuelto**: Minimiza errores humanos al momento de recibir efectivo.
- **Descarga de Inventario Atómica**: Cada venta descuenta automáticamente las unidades del producto en inventario.

### Inventario & Kardex
- **Control de Productos**: Registro por código de barras, marca, categoría, precio de compra y precio de venta.
- **Trazabilidad (Kardex)**: Registro inmutable de cada entrada, salida o ajuste, con fecha, hora y usuario responsable.

### Servicios, Clases & Membresías
- **Planes de Entrenamiento**: Creación de paquetes mensuales, trimestrales o anuales.
- **Control de Aforo & Horarios**: Horarios asignados por disciplina de combate o fitness.

### Gestión de Empleados y Nómina
- **Ficha del Empleado**: Datos personales, cédula ecuatoriana validada, cargo y tipo de contrato (`FIJO` o `POR_HORA`).
- **Cálculo Automatizado de Nómina**: 
  - Empleados fijos: Salario base mensual.
  - Empleados por hora: Multiplicación automática de horas registradas en asistencia por su tarifa por hora.
- **Gestión de Accesos de Usuario**: Pestaña dedicada a vincular usuarios del sistema con roles y empleados.

---

*Desarrollado con excelencia por **JSC JavicSoftCode** © {new Date().getFullYear()} · Todos los derechos reservados.*
