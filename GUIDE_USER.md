# 🥋 KAPAP — Guía Maestra y Manual de Uso del Sistema (GUIDE_USER.md)

Bienvenido a la **Guía Maestra de Usuario** de **KAPAP (POS & ACADEMY)**. Este documento detalla paso a paso el funcionamiento operativo del sistema, desde la autenticación inicial hasta la administración avanzada de nómina, inventario, ventas, clientes, proveedores y catálogos de recursos humanos.

> **Última Actualización:** Arquitectura Estandarizada Enterprise (v1.2.0-dev)  
> **Organización:** JSC JavicSoftCode

---

## 📋 Índice del Manual

1. [Flujo de Autenticación y Seguridad](#1-flujo-de-autenticación-y-seguridad)
   - [Paso 1: Registro de un Nuevo Usuario](#paso-1-registro-de-un-nuevo-usuario)
   - [Paso 2: Aprobación y Asignación de Roles por el Administrador](#paso-2-aprobación-y-asignación-de-roles-por-el-administrador)
   - [Paso 3: Inicio de Sesión Seguro](#paso-3-inicio-de-sesión-seguro)
   - [Paso 4: Cierre de Sesión Seguro](#paso-4-cierre-de-sesión-seguro)
2. [Estructura de Roles y Matriz de Permisos](#2-estructura-de-roles-y-matriz-de-permisos)
3. [Guía de Módulos del Sistema](#3-guía-de-módulos-del-sistema)
   - [Dashboard Gerencial (Métricas & KPIs)](#dashboard-gerencial)
   - [Punto de Venta (POS) & Facturación](#punto-de-venta-pos)
   - [Clientes & Membresías](#clientes--membresías)
   - [Servicios, Clases & Horarios](#servicios-clases--horarios)
   - [Inventario & Kardex de Productos](#inventario--kardex)
   - [Proveedores & Marcas](#proveedores--marcas)
   - [Gestión de Empleados, Asistencias y Nómina](#gestión-de-empleados-y-nómina)
   - [Parámetros de RR.HH. & Catálogos Operativos](#parámetros-de-rrhh--catálogos)
   - [Auditoría del Sistema & Arqueos de Caja](#auditoría-del-sistema--cajas)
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
    actor A as Superadministrador / Admin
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

### Paso 3: Inicio de Sesión Seguro
1. El usuario aprobado va a la pestaña **"Iniciar Sesión"**.
2. Ingresa su nombre de usuario y contraseña (con protección de enmascaramiento nativo contra popups de navegador).
3. Si el usuario aún no ha sido aprobado, el sistema le informará que su cuenta sigue pendiente de asignación de rol.
4. Al autenticarse correctamente, el sistema emite un token de sesión seguro (JWT) y lo redirige automáticamente al **Dashboard**.

---

### Paso 4: Cierre de Sesión Seguro
1. Para salir, pulsa el botón **"Cerrar sesión"** ubicado al final del menú lateral (sidebar) o en el menú de usuario de la barra superior.
2. El sistema elimina de forma instantánea el token de seguridad y las credenciales en memoria.
3. El usuario es redirigido inmediatamente a la pantalla de Login con reemplazo de historial para evitar retrocesos accidentales.
4. Se muestra un Toast de confirmación personalizado.

---

## 2. Estructura de Roles y Matriz de Permisos

| Rol | Dashboard & KPIs | POS & Caja | Clientes & Planes | Inventario & Kardex | Proveedores & Marcas | RR.HH. & Nómina | Catálogos RR.HH. | Auditoría |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Superadmin (`jscAdmin`)** | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Total |
| **Administrador (`ADMIN`)** | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Total | ✅ Total |
| **Instructor (`INSTRUCTOR`)** | 👁️ Parcial | ❌ | 👁️ Consulta | 👁️ Stock | ❌ | ⏱️ Asistencias | 👁️ Consulta | ❌ |
| **Cajero (`CAJERO`)** | 👁️ Turno | ✅ Facturación | 👁️ Consulta | 👁️ Stock | ❌ | ❌ | ❌ | ❌ |
| **Recepción (`RECEPCION`)** | 👁️ Aforo | 👁️ Cobro | ✅ Registro | 👁️ Stock | 👁️ Consulta | ❌ | 👁️ Consulta | ❌ |
| **Pendiente (`PENDIENTE`)** | 🚫 Sin acceso | 🚫 | 🚫 | 🚫 | 🚫 | 🚫 | 🚫 | 🚫 |

---

## 3. Guía de Módulos del Sistema

### Dashboard Gerencial
- **Métricas en Tiempo Real**: Ingresos totales del mes y del día sincronizados al instante.
- **Membresías Activas**: Conteo de alumnos activos y alertas tempranas de vencimiento de planes.
- **Stock Crítico**: Alerta visual automática de productos con 5 unidades o menos para reposición inmediata.
- **Nómina Pendiente**: Total estimado acumulado a pagar a instructores fijos o por horas registradas.

---

### Punto de Venta (POS)
- **Cobro Rápido**: Búsqueda inmediata de productos e inscripciones a planes por código o nombre.
- **Múltiples Formas de Pago**: División flexible de pagos (Efectivo, Transferencia, Tarjeta).
- **Cálculo Automático de Vuelto**: Minimiza errores humanos al recibir efectivo en caja.
- **Descarga de Inventario Atómica**: Cada venta descuenta de forma síncrona el stock físico en inventario.

---

### Clientes & Membresías
- **Registro de Alumnos**: Validación de Cédula Ecuatoriana (10 dígitos), nombres completos y teléfono.
- **Suscripción a Planes**: Vinculación con servicios deportivos o de acondicionamiento físico.
- **Control de Estado**: Alumnos activos, inactivos y con pagos pendientes.

---

### Servicios, Clases & Horarios
- **Planes de Entrenamiento**: Creación de paquetes mensuales, trimestrales, semestrales o anuales.
- **Control de Aforo & Horarios**: Definición de cupos máximos por disciplina de combate o fitness.

---

### Inventario & Kardex
- **Control de Productos**: Registro por código de barras, marca, categoría, costo y precio de venta al público.
- **Trazabilidad Inmutable (Kardex)**: Registro auditado de cada entrada, salida o ajuste, con fecha, hora y usuario responsable.

---

### Proveedores & Marcas
- **Directorio de Proveedores**: Registro con Cédula/RUC ecuatoriano, teléfono de contacto y dirección comercial.
- **Catálogo de Marcas**: Organización de productos por fabricante para compras y categorización.

---

### Gestión de Empleados y Nómina
- **Ficha del Empleado**: Datos personales, cédula ecuatoriana validada, cargo asignado y modalidad de pago (`FIJO` o `POR_HORA`).
- **Cálculo Automatizado de Nómina**:
  - Empleados fijos: Salario base mensual pactado.
  - Empleados por hora: Multiplicación automática de horas registradas en asistencias por su tarifa horaria.
- **Gestión de Accesos de Usuario**: Vinculación directa entre cuentas de usuario del sistema y el personal de la academia.

---

### Parámetros de RR.HH. & Catálogos

Este módulo centraliza la configuración de perfiles profesionales y esquemas de retribución:

```mermaid
graph TD
    A[Parámetros de RR.HH.] --> B[Catálogo de Disciplinas & Cargos]
    A --> C[Catálogo de Modalidades de Pago]
    
    B --> B1[Tarjetas KPI Superiores Dinámicas]
    B --> B2[Filtros Segmentados: Total, Activos, Inactivos, Asignados, No Asignados]
    B --> B3[Píldora de Personal Asignado con Modal y Buscador en Vivo]
    B --> B4[Toggle Switch con Protección de Desactivación]
    
    C --> C1[Tarjetas KPI de Frecuencia: Por Hora, Diario, Semanal, Quincenal, Mensual]
    C --> C2[Tarifa Base Estándar con Icono Banknote]
    C --> C3[Personal Asignado y Modal de Vinculados]
```

#### A. Catálogo de Disciplinas & Cargos
1. **Tarjetas KPI Dinámicas con Contenedor Asistido (`StatsScrollContainer`)**:
   - Agrupación automática por prefijo/categoría (`INSTRUCTOR`, `MAESTRO`, `RECEPCIONISTA`, `CARDIO`, `BOXEO`, etc.).
   - Al pulsar una tarjeta, la tabla y los contadores se filtran instantáneamente por dicha categoría.
   - **Indicadores Dinámicos de Borde & Navegación (`Fade Gradients & Chevrons`)**: Cuando hay más tarjetas de las que entran en la pantalla, el contenedor activa automáticamente un degradado en el borde correspondiente con botones circulares (`‹` `›`) para avanzar o retroceder suavemente, desapareciendo de forma inteligente cuando se alcanza el inicio o fin del scroll.
   - Contenedor con scroll horizontal suave sin barras visibles, manteniendo el botón `+ Nuevo Registro` fijo a la derecha.
2. **Filtros Segmentados (`TableSegmentedFilters`)**:
   - Botones con contadores en tiempo real: `No Asignados`, `Asignados`, `Inactivos`, `Activos`, `Total`.
   - Se recalculan de forma dinámica en base a la tarjeta KPI o término de búsqueda seleccionado.
3. **Píldora de Personal Asignado (`PersonalAsignadoBadge`)**:
   - **`0 asignado(s)` (Neutro)**: Al pulsar, emite un Toast informativo indicando: *"La disciplina o cargo '[Nombre]' no cuenta con personal asignado actualmente"*.
   - **`> 0 asignados` (Cyan Activo)**: Al pulsar, abre de forma segura el modal de colaboradores sin activar el clic de la fila.
4. **Modal de Detalle de Personal Asignado (`PersonalAsignadoModal`)**:
   - Presenta un Hero header con el total de colaboradores.
   - Buscador predictivo en tiempo real cuando hay más de 3 colaboradores.
   - Fichas individuales con C.I., teléfono con formato oficial Ecuador (`+593 91 002 5987`), fecha de asignación y última actualización.
5. **Interruptor de Estado (`Toggle`)**:
   - Indicador verde esmeralda (`#10B981`) con hover verde vivo (`#059669`) y resplandor.
   - Bloqueo asistido si la disciplina tiene colaboradores activos asignados.
6. **Protección de Eliminación**:
   - Si un cargo tiene personal vinculado, el botón de eliminar se deshabilita automáticamente.

#### B. Catálogo de Modalidades de Pago
1. **Esquemas y Frecuencias**:
   - Creación de modalidades (ej. *Por Hora, Diario, Semanal, Quincenal, Mensual*).
   - Asignación de una **Tarifa Base Estándar ($)** por defecto.
2. **Estandarización Visual**:
   - Utiliza la misma paleta unificada naranja de marca corporativa (`var(--color-primary)` y `var(--color-primary-subtle)`) para los avatares, títulos e iconos.
3. **Píldora de Tarifa Base**:
   - Renderizado monetario verde esmeralda con icono de billete (`Banknote`).

---

### Auditoría del Sistema & Cajas
- **Logs de Auditoría**: Registro de accesos, creación de registros, modificaciones, ventas y cancelaciones.
- **Arqueos de Caja**: Apertura y cierre de turnos con balance esperado vs. real.

---

## 4. Estándares de Interfaz y Usabilidad (UX)

* **Zero Page Scroll**:
  - La aplicación está diseñada para encajar en el alto del viewport.
  - Topbar, Buscador, Pestañas, Paginador y Footer siempre están fijos y visibles.
  - Solo el contenido de la tabla se desplaza internamente si excede las 10 filas.
* **Paginación Estándar de 10 Filas**:
  - Todas las listas se presentan en bloques de **10 registros por página** para máxima legibilidad y rapidez de navegación.
* **Búsqueda Predictiva Instantánea**:
  - El buscador filtra estrictamente por la **columna principal (Nombre)**, evitando falsos positivos por palabras coincidentes en las descripciones.
* **Reordenamiento Cronológico Reactivo**:
  - Al crear o editar un registro, el sistema actualiza su fecha (`fecha_actualizacion`), te redirige a la **Página 1** y posiciona el registro editado en la **Fila 1**.
* **Persistencia de Pestaña Activa**:
  - Al recargar la página (`F5`), el sistema recuerda en qué pestaña estabas (`localStorage`).
* **Modales Protegidos contra Cierres Accidentales**:
  - Hacer clic fuera de un formulario o modal de eliminación **no cerrará la ventana**, evitando pérdida de datos.
* **Formato Telefónico Ecuador Estandarizado**:
  - Todos los teléfonos se muestran con prefijo y espaciado de bloque legible: `+593 91 002 5987`.
* **Micro-interacciones sin Cortes**:
  - Animaciones de hover con elevación suave `translateY(-2px)` y resplandores contenidos dentro de los márgenes de respiro.

---

## 5. Buenas Prácticas y Reglas de Operación

1. **Evitar Duplicados**: El sistema no permite registrar nombres idénticos (la validación es insensible a mayúsculas/minúsculas y espacios).
2. **Uso de Descripciones Claras**: Redactar descripciones concisas (menores a 100 caracteres) para mantener la limpieza visual de las tablas.
3. **Desactivar en lugar de Eliminar**: Si una disciplina o modalidad entra en receso, desactívala con el switch de **Estado** en lugar de eliminarla.
4. **Reasignación Previa**: Si requieres eliminar un cargo o modalidad, reasigna primero a los colaboradores asociados a otro registro activo.

---

*Desarrollado con excelencia por **JSC JavicSoftCode** © {new Date().getFullYear()} · Todos los derechos reservados.*
