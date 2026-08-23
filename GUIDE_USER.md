# 🥋 KAPAP — Guía Maestra y Manual de Uso del Sistema (GUIDE_USER.md)

Bienvenido a la **Guía Maestra de Usuario** de **KAPAP (POS & ACADEMY)**. Este documento detalla paso a paso el funcionamiento operativo del sistema, desde la autenticación inicial hasta la administración avanzada de nómina, inventario y catálogos de recursos humanos.

> **Última Actualización:** Arquitectura Estandarizada Enterprise (v1.1.0-dev)  
> **Organización:** JSC JavicSoftCode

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
   - [Parámetros de RR.HH. & Catálogos Operativos](#parámetros-de-rrhh--catálogos)
4. [Estándares de Interfaz y Usabilidad (UX)](#4-estándares-de-interfaz-y-usabilidad-ux)
5. [Buenas Prácticas y Reglas de Operación](#5-buenas-prácticas-y-reglas-de-operación)

---

## 1. Flujo de Autenticación y Seguridad

El sistema KAPAP implementa un flujo de **Aprobación Administrativa Obligatoria** para evitar accesos no autorizados a la información financiera y operativa.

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
1. En la pantalla principal de acceso, selecciona la pestaña **"Registrarse"**.
2. **Nombre de Usuario**:
   - Longitud de **3 a 20 caracteres**.
   - Solo se permiten letras (`a-z`, `A-Z`), números (`0-9`), puntos (`.`) y guiones bajos (`_`).
   - El sistema sanitiza en tiempo real y muestra un contador dinámico (`ej: 7/20`).
3. **Contraseña y Confirmación**:
   - Longitud de **8 a 20 caracteres**.
   - Debe contener al menos **una letra mayúscula**, **una minúscula** y **un número**.
   - El sistema incluye una barra interactiva de fortaleza y valida dinámicamente el cumplimiento de requisitos.
4. Al hacer clic en **"Crear Cuenta & Acceder"**:
   - El usuario se registra en la base de datos con el rol especial **`PENDIENTE`**.
   - Se muestra un Toast informativo indicando que la cuenta está en espera de aprobación por un Administrador.

---

### Paso 2: Aprobación y Asignación de Roles por el Administrador
1. El Administrador en sesión activa recibe una alerta visual en la campanita superior (**Centro de Notificaciones**).
2. Al abrir las notificaciones, verá los usuarios registrados recientemente con la etiqueta `Sin Rol Asignado`.
3. Al pulsar sobre la notificación, el sistema lo dirige directamente a la pestaña **Usuarios** dentro del módulo de **Empleados**.
4. El Administrador selecciona el rol correspondiente para la persona:
   - `ADMIN` (Acceso total administrativo y configuración)
   - `INSTRUCTOR` (Gestión de clases, asistencias y miembros)
   - `CAJERO` (Operaciones del Punto de Venta y cobros)
   - `RECEPCION` (Atención, membresías y registro de clientes)
5. Una vez asignado el rol, el estado del usuario pasa a **"✓ Activo"**.

---

### Paso 3: Inicio de Sesión
1. El usuario aprobado va a la pestaña **"Iniciar Sesión"**.
2. Ingresa su nombre de usuario y contraseña (con protección de enmascaramiento nativo contra popups de navegador).
3. Si el usuario aún no ha sido aprobado, el sistema le informará que su cuenta sigue pendiente de asignación de rol.
4. Al autenticarse correctamente, el sistema emite un token de sesión seguro y lo redirige automáticamente al **Dashboard**.

---

### Paso 4: Cierre de Sesión Seguro
1. Para salir, pulsa el botón **"Cerrar sesión"** ubicado al final del menú lateral (sidebar).
2. El sistema elimina de forma instantánea el token de seguridad y las credenciales en memoria.
3. El usuario es redirigido inmediatamente a la pantalla de Login con reemplazo de historial para evitar retrocesos accidentales.
4. Se muestra un Toast de confirmación personalizado.

---

## 2. Estructura de Roles y Permisos

| Rol | Acceso a POS | Inventario / Kardex | Empleados / Nómina | Catálogos RR.HH. | Configuración / Roles |
|---|:---:|:---:|:---:|:---:|:---:|
| **Superadmin (`jscAdmin`)** | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Total |
| **Administrador (`ADMIN`)** | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Asignación |
| **Instructor (`INSTRUCTOR`)** | ❌ | 👁️ Solo consulta | ⏱️ Asistencias | 👁️ Consulta | ❌ |
| **Cajero (`CAJERO`)** | ✅ Facturación | 👁️ Consulta stock | ❌ | ❌ | ❌ |
| **Recepción (`RECEPCION`)** | 👁️ Consulta | 👁️ Consulta stock | ❌ | 👁️ Consulta | ❌ |
| **Pendiente (`PENDIENTE`)** | 🚫 Sin acceso | 🚫 Sin acceso | 🚫 Sin acceso | 🚫 Sin acceso | 🚫 Sin acceso |

---

## 3. Guía de Módulos del Sistema

### Dashboard Gerencial
- **Métricas en Tiempo Real**: Ingresos totales del mes y del día.
- **Membresías**: Conteo de alumnos activos y alertas de vencimiento de planes.
- **Stock Crítico**: Alerta visual automática de productos con 5 unidades o menos para reposición inmediata.
- **Nómina Pendiente**: Total estimado a pagar a instructores fijos o por horas.

---

### Punto de Venta (POS)
- **Cobro Rápido**: Búsqueda inmediata de productos y membresías.
- **Múltiples Formas de Pago**: División flexible de pagos (Efectivo, Transferencia o Tarjeta).
- **Cálculo Automático de Vuelto**: Minimiza errores al recibir efectivo.
- **Descarga de Inventario Atómica**: Cada venta descuenta automáticamente el stock en inventario.

---

### Inventario & Kardex
- **Control de Productos**: Registro por código de barras, marca, categoría, costo y precio de venta.
- **Trazabilidad Inmutable (Kardex)**: Registro de cada entrada, salida o ajuste, con fecha, hora y usuario responsable.

---

### Servicios, Clases & Membresías
- **Planes de Entrenamiento**: Creación de paquetes mensuales, trimestrales o anuales.
- **Control de Aforo & Horarios**: Horarios asignados por disciplina de combate o fitness.

---

### Gestión de Empleados y Nómina
- **Ficha del Empleado**: Datos personales, cédula ecuatoriana validada, cargo asignado y modalidad de pago (`FIJO` o `POR_HORA`).
- **Cálculo Automatizado de Nómina**:
  - Empleados fijos: Salario base mensual pactado.
  - Empleados por hora: Multiplicación automática de horas registradas en asistencia por su tarifa horaria.
- **Gestión de Accesos de Usuario**: Vinculación de usuarios del sistema con roles y empleados.

---

### Parámetros de RR.HH. & Catálogos

Este módulo es el corazón de la estandarización de cargos y formas de retribución del personal:

#### A. Catálogo de Disciplinas & Cargos
1. **Creación / Edición**:
   - Permite dar de alta disciplinas (ej. *Krav Maga, Jiu-Jitsu, Boxeo, Muay Thai*) o cargos administrativos (*Recepción, Mantenimiento, Administrador de Sede*).
   - Nombre con sanitización estricta (máximo 40 caracteres, guardado en minúsculas y renderizado en mayúsculas).
   - Descripción opcional de hasta 100 caracteres con contador en tiempo real.
2. **Conteo de Personal Asignado**:
   - Muestra una píldora indicadora con el número de colaboradores activos que tienen asignado dicho cargo (`0 asignado(s)`).
3. **Interruptor de Estado (Toggle Switch)**:
   - Permite activar o desactivar una disciplina al instante con feedback por Toast, sin eliminar el registro.
4. **Protección de Eliminación**:
   - Si una disciplina o cargo tiene personal asignado (`> 0`), el botón de eliminar se **deshabilita automáticamente** para proteger la integridad histórica de la nómina y empleados.

#### B. Catálogo de Modalidades de Pago
1. **Creación / Edición**:
   - Define las frecuencias y esquemas de retribución (ej. *Mensual Instructores Senior, Pago por Hora de Clase, Quincenal Administrativo, Semanal*).
   - Asignación de una **Tarifa Base Estándar ($)** por defecto.
   - Descripción opcional de hasta 100 caracteres.
2. **Píldora de Tarifa Base**:
   - Muestra el valor monetario en verde esmeralda con el icono de billete (`Banknote`), alineada simétricamente con el resto de tablas.
3. **Interruptor de Estado**:
   - Activación o desactivación rápida de modalidades disponibles para contratación.

---

## 4. Estándares de Interfaz y Usabilidad (UX)

Todos los módulos del sistema siguen las siguientes reglas globales de diseño y comportamiento:

* **Zero Page Scroll**:
  - La aplicación está diseñada para encajar en el alto del viewport.
  - El Topbar, Buscador, Pestañas, Paginador y Footer siempre están fijos y visibles.
  - Solo el contenido de la tabla se desplaza internamente si excede las 10 filas.
* **Paginación Estándar de 10 Filas**:
  - Todas las listas se presentan en bloques de **10 registros por página** para máxima legibilidad y rapidez de navegación.
* **Búsqueda Predictiva Instantánea**:
  - El buscador filtra estrictamente por la **columna principal (Nombre)**, evitando falsos positivos por palabras coincidentes en las descripciones.
* **Reordenamiento Cronológico Reactivo**:
  - Al crear o editar un registro (incluso si estás en la página 5 o 10), el sistema actualiza su fecha (`fecha_actualizacion`), te redirige a la **Página 1** y posiciona el registro editado en la **Fila 1**.
* **Persistencia de Pestaña Activa**:
  - Al recargar la página (`F5` o `Ctrl + F5`), el sistema recuerda en qué catálogo estabas (`localStorage`) y no te devuelve forzosamente a la pestaña inicial.
* **Modales Protegidos contra Cierres Accidentales**:
  - Hacer clic fuera de un formulario o modal de eliminación **no cerrará la ventana**, evitando pérdida accidental de datos.
  - El cierre se realiza exclusivamente mediante el botón **Cancelar** o la **X** superior.
* **Animaciones Centrales Suaves**:
  - La apertura y cierre de modales realiza una contracción y desvanecimiento simétrico hacia el centro en **250ms**.

---

## 5. Buenas Prácticas y Reglas de Operación

1. **Evitar Duplicados**: El sistema no permite registrar disciplinas o modalidades con el mismo nombre (la validación es insensible a mayúsculas/minúsculas y espacios).
2. **Uso de Descripciones Claras**: Redactar descripciones concisas (menores a 100 caracteres) para mantener la limpieza visual de las tablas.
3. **Desactivar en lugar de Eliminar**: Si una disciplina deja de impartirse temporalmente, desactívala con el switch de **Estado** en lugar de eliminarla.

---

*Desarrollado con excelencia por **JSC JavicSoftCode** © {new Date().getFullYear()} · Todos los derechos reservados.*
