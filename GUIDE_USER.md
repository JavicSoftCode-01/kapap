# 🥋 KAPAP — Guía Maestra y Manual Operativo del Sistema (GUIDE_USER.md)

Bienvenido a la **Guía Maestra de Usuario** de **KAPAP (POS & ACADEMY)**. Este manual describe a detalle todos los flujos operativos, desde la autenticación inicial y el control de turnos de caja, hasta la facturación rápida en el POS, la gestión automatizada de reembolsos parciales o totales, el historial analítico de facturación en Reportes, la administración de inventario con Kardex, validaciones empresariales de productos con reglas de margen financiero, catálogos estandarizados con unicidad inteligente, aforo y cupos de membresía por alumno único en el tiempo, gestión de personal con asistencias semanales y liquidación de nóminas con cálculo exacto de horas extras y jornadas culminadas.

> **Última Actualización:** Versión Enterprise v1.8.0-enterprise  
> **Organización:** JSC JavicSoftCode

---

## 📋 Índice del Manual

1. [Modelo de Negocio y Visión General](#1-modelo-de-negocio-y-visión-general)
2. [Flujo de Autenticación y Seguridad](#2-flujo-de-autenticación-y-seguridad)
   - [Paso 1: Registro de un Nuevo Usuario](#paso-1-registro-de-un-nuevo-usuario)
   - [Paso 2: Aprobación y Asignación de Roles](#paso-2-aprobación-y-asignación-de-roles)
   - [Paso 3: Inicio de Sesión Seguro](#paso-3-inicio-de-sesión-seguro)
   - [Paso 4: Cierre de Sesión Seguro](#paso-4-cierre-de-sesión-seguro)
   - [Sincronización de Sesión en Tiempo Real](#sincronización-de-sesión-en-tiempo-real)
3. [Estructura de Roles y Matriz de Permisos](#3-estructura-de-roles-y-matriz-de-permisos)
4. [Orden Obligatorio de Registros (Prerrequisitos del Sistema)](#4-orden-obligatorio-de-registros-prerrequisitos-del-sistema)
5. [Catálogos Base: Marcas, Categorías y Presentaciones](#5-catálogos-base-marcas-categorías-y-presentaciones)
   - [Gestión de Marcas Comerciales](#gestión-de-marcas-comerciales)
   - [Gestión de Categorías de Inventario](#gestión-de-categorías-de-inventario)
   - [Gestión de Presentaciones (Dinámicas)](#gestión-de-presentaciones-dinámicas)
   - [Gestión de Proveedores](#gestión-de-proveedores)
6. [Registro y Gestión de Productos (Inventario)](#6-registro-y-gestión-de-productos-inventario)
   - [Formulario de Nuevo Producto — Estructura Paso a Paso](#formulario-de-nuevo-producto--estructura-paso-a-paso)
   - [Reglas de Validación Detalladas por Campo](#reglas-de-validación-detalladas-por-campo)
   - [Precios Multinivel (P1 - P4) y Reglas de Margen](#precios-multinivel-p1---p4-y-reglas-de-margen)
   - [Alertas Automáticas (Stock y Caducidad)](#alertas-automáticas-stock-y-caducidad)
   - [Movimientos de Kardex y Control de Pérdidas](#movimientos-de-kardex-y-control-de-pérdidas)
7. [Punto de Venta (POS), Facturación & Devoluciones](#7-punto-de-venta-pos-facturación--devoluciones)
   - [Apertura y Control de Turnos de Caja](#apertura-y-control-de-turnos-de-caja)
   - [Cobro Rápido y Reglas de Venta](#cobro-rápido-y-reglas-de-venta)
   - [Visualización de Horarios en el POS (Calendario ReadOnly)](#visualización-de-horarios-en-el-pos-calendario-readonly)
   - [Impresión de Comprobantes Térmicos (80mm) y Digitales](#impresión-de-comprobantes-térmicos-80mm-y-digitales)
   - [Gestión de Devoluciones y Reembolsos en el POS](#gestión-de-devoluciones-y-reembolsos-en-el-pos)
   - [Automatización del Ticket Actualizado](#automatización-del-ticket-actualizado)
8. [Módulo de Reportes & Auditoría Contable](#8-módulo-de-reportes--auditoría-contable)
   - [Pestaña: Historial de Facturación](#pestaña-historial-de-facturación)
   - [Pestaña: Auditoría de Reembolsos y Devoluciones](#pestaña-auditoría-de-reembolsos-y-devoluciones)
   - [Consolidación Contable de Reembolsos por Lote](#consolidación-contable-de-reembolsos-por-lote)
9. [Gestión de Clientes, Membresías & Servicios](#9-gestión-de-clientes-membresías--servicios)
   - [Clientes & Validación de Identidad](#clientes--validación-de-identidad)
   - [Servicios, Disciplinas & Control de Aforo](#servicios-disciplinas--control-de-aforo)
   - [Configurador de Horarios de Clase (Calendario Interactivo)](#configurador-de-horarios-de-clase-calendario-interactivo)
   - [Planes de Membresía & Regla de Unicidad](#planes-de-membresía--regla-de-unicidad)
10. [RR.HH., Personal, Asistencias & Nómina](#10-rrhh-personal-asistencias--nómina)
    - [Ficha de Empleado y Configuración de Horario](#ficha-de-empleado-y-configuración-de-horario)
    - [Control de Asistencia Semanal por Franjas](#control-de-asistencia-semanal-por-franjas)
    - [Liquidaciones de Nómina con Horas Extras y Faltas Reales](#liquidaciones-de-nómina-con-horas-extras-y-faltas-reales)
11. [Parámetros de RR.HH. & Métodos de Pago](#11-parámetros-de-rrhh--métodos-de-pago)
12. [Suite de Verificación y Testing de 7 Capas](#12-suite-de-verificación-y-testing-de-7-capas)
13. [Estándares de Interfaz y Buenas Prácticas](#13-estándares-de-interfaz-y-buenas-prácticas)

---

## 1. Modelo de Negocio y Visión General

**KAPAP (POS & ACADEMY)** es un sistema empresarial integral diseñado para academias de artes marciales, centros de combate táctico y clubes de fitness. El sistema gestiona dos ejes principales de negocio:

### Eje 1: Venta de Productos Físicos (Tienda / Mostrador)
- Equipamiento deportivo (guantes, protectores, sacos, cuerdas).
- Suplementos nutricionales (proteínas, creatina, aminoácidos).
- Indumentaria deportiva (uniformes, camisetas, shorts).
- Hidratación y snacks (agua, bebidas energéticas, barras proteicas).

### Eje 2: Venta de Servicios (Membresías y Planes de Entrenamiento)
- Disciplinas de combate: Kapap, Krav Maga, Boxeo, BJJ, Kickboxing, MMA.
- Disciplinas de fitness: Crossfit, Funcional, Calistenia.
- Planes de suscripción: Mensual, Bimestral, Trimestral, Semestral, Anual, Clase Suelta / Por Hora.
- Matrículas opcionales por inscripción.

### Flujo Operativo Integral de la Academia

```mermaid
flowchart TD
    subgraph S1["🏗️ 1. INFRAESTRUCTURA & CATÁLOGOS BASE"]
        M["🏷️ Marcas"]
        C["📂 Categorías"]
        PR["📦 Presentaciones"]
        PV["🚚 Proveedores"]
        MP["💳 Métodos Pago"]
        CR["🎯 Cargos RRHH"]
    end

    subgraph S2["📦 2. INVENTARIO & PLANES DE COMBATE"]
        PROD["📋 Productos con Precios P1-P4\n(Validación de Margen 15%-125%)"]
        SERV["🥋 Servicios, Planes & Horarios\n(Aforo Máximo de Alumnos)"]
        EMP["👤 Empleados & Horarios Laborales"]
    end

    subgraph S3["🏪 3. OPERACIÓN DIARIA & POS"]
        CAJA["💰 Apertura de Caja / Turno"]
        CLIENTE["👥 Alumnos & Clientes (Cédula Módulo 10)"]
        POS["🛒 Facturación en Tiempo Real (POS)\n• Venta de Productos & Kardex\n• Membresías con Stacking Temporal\n• Cupos por Alumnos Únicos"]
    end

    subgraph S4["🧾 4. COMPROBANTES & POST-VENTA"]
        TICKET["🖨️ Ticket Térmico 80mm / PDF Digital"]
        DEV["🔄 Devolución Atómica (Idempotente)\n(Reintegro Kardex + Factura Actualizada)"]
    end

    subgraph S5["📊 5. GESTIÓN CONTABLE & PERSONAL"]
        ARQUEO["⚖️ Arqueo Dual de Caja\n(Monedas/Billetes + App Bancaria)"]
        REP["📈 Reportes & Auditoría Financiera"]
        NOM["💵 Asistencia & Liquidación de Nómina\n(Jornadas Culminadas + Horas Extras)"]
    end

    M & C & PR & PV --> PROD
    CR --> EMP
    SERV --> POS
    PROD --> POS
    EMP --> NOM
    CAJA --> POS
    CLIENTE --> POS
    MP --> POS & ARQUEO & NOM
    POS --> TICKET
    TICKET -.->|Garantía / Cancelación| DEV
    POS --> ARQUEO
    ARQUEO --> REP
    DEV --> REP
```

**Regla fundamental**: Antes de vender cualquier producto en el POS, **todos los catálogos base** (Marcas, Categorías, Presentaciones, Proveedores) deben estar configurados y el producto registrado con stock disponible. Las membresías se adquieren **exclusivamente a través del POS**.

---

## 2. Flujo de Autenticación y Seguridad

El sistema KAPAP opera bajo un protocolo estricto de **Aprobación Administrativa Obligatoria**, garantizando que ninguna cuenta recién registrada pueda operar el punto de venta, consultar nóminas o alterar registros sin autorización previa del Administrador.

```mermaid
sequenceDiagram
    autonumber
    actor U as 👤 Nuevo Usuario
    participant R as 🖥️ Pantalla Registro
    actor A as 👑 Superadministrador / Admin
    participant N as 🔔 Centro de Notificaciones
    participant E as 👥 Panel RR.HH. / Roles
    participant L as 🔑 Pantalla Login
    participant S as ⚡ AuthSessionSync (Guard)

    note over U,R: Fase 1: Creación de Cuenta
    U->>R: Ingresa Usuario (3-20 chars) y Clave segura (8-20 chars)
    R->>R: Validación estricta anti-SQLi y medidor de fortaleza
    R-->>U: Notificación Toast: Registro exitoso (Estado PENDIENTE)

    note over A,E: Fase 2: Autorización Administrativa
    R-->>A: Alerta en vivo en campana superior (Nuevo usuario detectado)
    A->>N: Clic en notificación de usuario pendiente
    N->>E: Redirección directa a Usuarios & Roles
    A->>E: Asigna rol operativo (ADMIN / INSTRUCTOR / CAJERO / RECEPCION)
    E-->>A: Rol persistido y activado en base de datos

    note over U,S: Fase 3: Acceso Criptográfico & Sesión Activa
    U->>L: Inicia sesión con credenciales aprobadas
    L->>L: Verificación Bcrypt + Emisión de JWT
    L-->>U: Redirección al Dashboard según perfil autorizado
    loop Monitoreo Silencioso
        S->>S: Supervisa revocación de tokens y cambios de rol en tiempo real
    end
```

### Paso 1: Registro de un Nuevo Usuario
1. En la pantalla de bienvenida, selecciona la pestaña **"Registrarse"**.
2. **Nombre de Usuario**: Debe tener entre **3 y 20 caracteres** alfanuméricos (`a-z`, `A-Z`, `0-9`, `.`, `_`). El sistema filtra espacios y caracteres extraños en tiempo real. No puede iniciar ni terminar con `.` o `_`, ni tenerlos consecutivos.
3. **Contraseña**: Longitud de **8 a 20 caracteres**, requiriendo al menos una letra mayúscula, una minúscula y un número. La barra interactiva indica la fortaleza de la clave con 4 niveles: Muy débil → Aceptable → Buena → Excelente.
4. Al pulsar **"Crear Cuenta & Acceder"**, el usuario queda registrado con el rol inicial **`PENDIENTE`** y una notificación toast le informa que su solicitud requiere aprobación del Administrador.

**Validaciones de seguridad aplicadas:**
| Campo | Regla | Ejemplo Válido |
|---|---|---|
| Usuario | 3-20 chars, alfanumérico + `.` + `_` | `carlos.admin`, `juan_01` |
| Contraseña | 8-20 chars, ≥1 mayúscula, ≥1 minúscula, ≥1 número | `MiClave123` |
| Anti-inyección | 10 patrones regex avanzados bloquean SQL injection | Rechaza: `' OR 1=1--` |

### Paso 2: Aprobación y Asignación de Roles
1. El Administrador en sesión activa recibe una notificación en el **Centro de Notificaciones** superior.
2. Al pulsar la alerta, el sistema lo conduce directamente a la pestaña **Usuarios & Roles** del módulo de Personal.
3. Mediante el componente **`RoleSelector`**, el Administrador asigna uno de los roles autorizados:
   - `ADMIN`: Control total administrativo, financiero, auditoría y catálogos.
   - `INSTRUCTOR`: Consulta de clases, miembros y registro de asistencia.
   - `CAJERO`: Apertura de turnos, facturación en POS y reembolsos.
   - `RECEPCION`: Registro de clientes y venta de mostrador.

### Paso 3: Inicio de Sesión Seguro
1. Con el rol asignado, el usuario ingresa sus credenciales en la pestaña **"Iniciar Sesión"**.
2. Al validar correctamente, el sistema emite un token criptográfico JWT y redirige automáticamente al **Dashboard**.

### Paso 4: Cierre de Sesión Seguro
* Disponible en el botón inferior de la barra lateral o mediante el menú desplegable del perfil en la barra superior (`TopbarUserMenu`). Al cerrar sesión, se purgan los tokens en memoria y se reemplaza el historial de navegación para evitar retrocesos accidentales.

### Sincronización de Sesión en Tiempo Real
El componente **`AuthSessionSync`** supervisa en segundo plano la validez de la sesión:
* Si el Administrador modifica el rol o suspende la cuenta mientras el usuario navega, el sistema actualiza sus permisos inmediatamente o cierra la sesión si fue revocada.
* **`NavigationTracker`**: Registra de forma silenciosa cada módulo visitado por el usuario en el log de auditoría.

---

## 3. Estructura de Roles y Matriz de Permisos

| Módulo / Función | ADMIN / Superadmin | INSTRUCTOR | CAJERO | RECEPCION | PENDIENTE |
|---|:---:|:---:|:---:|:---:|:---:|
| **Dashboard & Métricas** | ✅ Total | 👁️ Parcial | 👁️ Turno | 👁️ Aforo | 🚫 Bloqueado |
| **Punto de Venta (POS)** | ✅ Total | ❌ | ✅ Total | 👁️ Cobro básico | 🚫 Bloqueado |
| **Devoluciones & Reembolsos** | ✅ Total | ❌ | ✅ Autorizado | ❌ | 🚫 Bloqueado |
| **Reportes & Facturación** | ✅ Total | ❌ | 👁️ Turno | ❌ | 🚫 Bloqueado |
| **Clientes (Directorio Maestro)** | ✅ Total | 👁️ Consulta | 👁️ Consulta | ✅ Total | 🚫 Bloqueado |
| **Servicios, Planes & Aforos** | ✅ Total | 👁️ Consulta | 👁️ Consulta | 👁️ Consulta | 🚫 Bloqueado |
| **Inventario & Kardex** | ✅ Total | 👁️ Stock | 👁️ Stock | 👁️ Stock | 🚫 Bloqueado |
| **Catálogos (Marcas, Categorías, Presentaciones)** | ✅ Total | ❌ | ❌ | 👁️ Consulta | 🚫 Bloqueado |
| **Proveedores** | ✅ Total | ❌ | ❌ | 👁️ Consulta | 🚫 Bloqueado |
| **Personal & Asistencias** | ✅ Total | ⏱️ Asistencias | ❌ | ❌ | 🚫 Bloqueado |
| **Nómina & Liquidaciones** | ✅ Total | ❌ | ❌ | ❌ | 🚫 Bloqueado |
| **Parámetros & Métodos de Pago** | ✅ Total | ❌ | ❌ | 👁️ Consulta | 🚫 Bloqueado |
| **Auditoría del Sistema** | ✅ Total | ❌ | ❌ | ❌ | 🚫 Bloqueado |

### Diagrama de Casos de Uso por Rol (UML Use Case Diagram)

El siguiente diagrama formal de Casos de Uso modela las interacciones de los distintos actores del negocio (Administración, Cajero/Recepción, Personal/Instructores y Alumnos/Clientes) con los módulos funcionales dentro de la frontera del sistema:

```mermaid
flowchart LR
    %% ACTORES DEL SISTEMA (Stick Figures / Roles)
    ADMIN["👨‍💼<br/><b>Superadministrador</b><br/>(Control Global)"]
    CAJERO["🧑‍💼<br/><b>Cajero / Recepción</b><br/>(Operación POS)"]
    INSTRUCTOR["🥋<br/><b>Instructor / Personal</b><br/>(Clases y Asistencia)"]
    ALUMNO["👥<br/><b>Alumno / Cliente</b><br/>(Beneficiario)"]

    %% LÍMITE DEL SISTEMA
    subgraph SISTEMA ["🏢 Límite del Sistema: KAPAP (POS & ACADEMY)"]
        direction TB

        %% CASOS DE USO (ELIPSES)
        UC01(("UC-01: Iniciar Sesión Criptográfica"))
        UC02(("UC-02: Gestionar Catálogos Base"))
        UC03(("UC-03: Administrar Inventario & Precios P1-P4"))
        UC04(("UC-04: Aperturar Turno de Caja"))
        UC05(("UC-05: Realizar Cobro en POS"))
        UC06(("UC-06: Vender Membresía & Stacking"))
        UC07(("UC-07: Emitir Comprobante Térmico / PDF"))
        UC08(("UC-08: Procesar Devolución Atómica"))
        UC09(("UC-09: Efectuar Arqueo & Cierre Dual"))
        UC10(("UC-10: Registrar Asistencia & Horas"))
        UC11(("UC-11: Liquidar Nómina & Horas Extras"))
        UC12(("UC-12: Auditar Reportes & Kardex"))

        %% RELACIONES INTERNAS <<include>> y <<extend>>
        UC05 -.->|<<include>>| UC07
        UC06 -.->|<<include>>| UC05
        UC08 -.->|<<extend>>| UC05
        UC09 -.->|<<include>>| UC04
        UC11 -.->|<<include>>| UC10
    end

    %% ASOCIACIONES ACTOR -> CASO DE USO
    ADMIN --- UC01
    ADMIN --- UC02
    ADMIN --- UC03
    ADMIN --- UC08
    ADMIN --- UC09
    ADMIN --- UC11
    ADMIN --- UC12

    CAJERO --- UC01
    CAJERO --- UC04
    CAJERO --- UC05
    CAJERO --- UC06
    CAJERO --- UC07
    CAJERO --- UC09

    INSTRUCTOR --- UC01
    INSTRUCTOR --- UC10

    ALUMNO --- UC05
    ALUMNO --- UC06
    ALUMNO --- UC07
```

---

## 4. Orden Obligatorio de Registros (Prerrequisitos del Sistema)

> ⚠️ **IMPORTANTE**: El sistema tiene dependencias entre módulos. Los registros deben realizarse en el siguiente orden estricto para evitar que los selectores aparezcan vacíos o que falten datos obligatorios.

```mermaid
flowchart TD
    subgraph F1["FASE 1: CATÁLOGOS BASE (Cero dependencias)"]
        direction TB
        M["🏷️ Marcas Comerciales\n(Everlast, Venum)"]
        C["📂 Categorías de Inventario\n(Equipamiento, Suplementos)"]
        PR["📦 Presentaciones Dinámicas\n(500 ml, 2 kg, Unidad)"]
        PV["🚚 Proveedores\n(RUC, Razón Social)"]
        MP["💳 Métodos de Pago\n(Efectivo, Transferencia)"]
        DC["🎯 Disciplinas & Cargos RRHH\n(Instructor, Cajera, Guardia)"]
    end

    subgraph F2["FASE 2: ENTIDADES INTERMEDIAS CON RELACIONES"]
        direction TB
        P["📋 Catálogo de Productos\n(Requiere: Marca + Proveedor)"]
        S["🥋 Servicios, Planes & Horarios\n(Definición de Cupo Máximo)"]
        E["👤 Fichas de Empleados\n(Requiere: Cargo de RRHH)"]
    end

    subgraph F3["FASE 3: OPERACIÓN COMERCIAL & PUNTO DE VENTA"]
        direction TB
        CL["👥 Clientes & Alumnos\n(Validación Cédula Módulo 10)"]
        CA["💰 Apertura de Caja / Turno\n(Fondo Inicial de Gaveta)"]
        POS["🛒 Venta en POS & Membresías\n(Cobro atómico y ticket 80mm)"]
    end

    M & C & PR & PV --> P
    DC --> E
    S & P & CL & CA & MP --> POS

### Detalle del Orden de Registro

| Fase | Módulo | Prerrequisitos | ¿Cuándo registrar? |
|---|---|---|---|
| **1** | Marcas Comerciales | Ninguno | Primer paso al configurar el sistema |
| **1** | Categorías de Inventario | Ninguno | Primer paso al configurar el sistema |
| **1** | Presentaciones | Ninguno | Primer paso al configurar el sistema |
| **1** | Proveedores | Ninguno | Primer paso al configurar el sistema |
| **1** | Métodos de Pago | Ninguno | Antes de cualquier venta o nómina |
| **1** | Disciplinas / Cargos (RR.HH.) | Ninguno | Antes de contratar empleados |
| **2** | Productos | Requiere: Marca ✅, Proveedor ✅, (Categoría y Presentación opcionales) | Después de tener al menos 1 marca y 1 proveedor |
| **2** | Servicios y Planes | Ninguno (pero necesita Clientes para membresías) | En cualquier momento |
| **2** | Empleados | Requiere: Disciplina/Cargo ✅ | Después de crear cargos en RR.HH. |
| **3** | Clientes | Ninguno | Antes de vender membresías |
| **3** | Apertura de Caja | Requiere: Usuario con rol Cajero/Admin ✅ | Al inicio de cada turno laboral |
| **3** | Punto de Venta (POS) | Requiere: Caja abierta ✅, Productos con stock ✅ | Cuando el turno esté activo |

---

## 5. Catálogos Base: Marcas, Categorías y Presentaciones

Los catálogos base son registros fundamentales que alimentan los selectores del formulario de productos. Cada uno implementa un patrón consistente de **unicidad case-insensitive** y **validaciones comunes**.

### Gestión de Marcas Comerciales

**Ruta**: Sidebar → Catálogo & Logística → Marcas

Las marcas representan las firmas o fabricantes de los productos del inventario.

**Validaciones del formulario**:
| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| Nombre | Texto | ✅ Sí | 3-40 caracteres. Unicidad case-insensitive (ej. "Everlast" = "everlast" = "EVERLAST") |
| Descripción | Textarea | ❌ No | Máximo 150 caracteres |
| Estado | Toggle | Auto | Activo por defecto. Si se desactiva, sus productos no aparecen en el POS |

**Flujo de operación**:
1. Pulsar el botón **"+ Nueva Marca"** en la cabecera.
2. Completar el **Nombre** de la marca (mínimo 3 caracteres).
3. Opcionalmente agregar una **Descripción**.
4. Pulsar **"Guardar"**. Si el nombre ya existe (ignorando mayúsculas), el sistema muestra un error `409 Conflict`.

**Tabla de listado**: Muestra el nombre, descripción, cantidad de productos asociados, estado (toggle) y acciones (editar/eliminar). Eliminar una marca con productos vinculados lanza una advertencia de integridad.

---

### Gestión de Categorías de Inventario

**Ruta**: Sidebar → Catálogo & Logística → Categorías

Las categorías clasifican el inventario por tipo de artículo.

**Ejemplos comunes**: Equipamiento, Suplementación, Indumentaria, Hidratación, Accesorios.

**Validaciones del formulario**:
| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| Nombre | Texto | ✅ Sí | 3-40 caracteres. Unicidad case-insensitive |
| Descripción | Textarea | ❌ No | Máximo 150 caracteres |
| Estado | Toggle | Auto | Activo por defecto |

**Comportamiento idéntico a Marcas**: El mismo patrón de modal, unicidad, toggle y tabla con contador de productos asociados.

---

### Gestión de Presentaciones (Dinámicas)

**Ruta**: Sidebar → Catálogo & Logística → Presentaciones

Las presentaciones definen el formato comercial o empaque de un producto. El sistema utiliza un formulario dinámico que **concatena automáticamente** un valor numérico con una unidad de medida para generar el nombre de la presentación.

**Mecanismo de creación**: El formulario NO usa un campo de texto libre. En su lugar, presenta:

1. **Select de Unidad** (componente `EnterpriseSelect` con búsqueda):
   - `-- Seleccionar --` (valor por defecto)
   - **Medibles**: Mililitro (ml), Litro (L), Gramo (g), Kilogramo (kg), Onza (oz), Libra (lb)
   - **Fijos/Empaques**: Unidad, Par, Caja, Pack

2. **Input de Valor** (Number): Solo se habilita para unidades medibles. Se oculta para unidades fijas (Unidad, Par, etc.).
   - Ejemplo: si selecciona "ml" y escribe "500", el nombre generado será `"500 ml"`.
   - Si selecciona "Unidad", el nombre generado será `"Unidad"` directamente.

3. **Textarea de Descripción**: Opcional, máximo 150 caracteres.

**Validaciones del formulario**:
| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| Unidad | Select Enterprise | ✅ Sí | Debe seleccionar una unidad del catálogo |
| Valor | Number | Condicional | Obligatorio para medibles (ml, L, g, kg, oz, lb). No aplica para Unidad/Par/Caja/Pack |
| Descripción | Textarea | ❌ No | Máximo 150 caracteres |
| Nombre (auto) | Concatenado | Auto | `"{valor} {unidad}"` para medibles o `"{unidad}"` para fijos. Unicidad case-insensitive |

**Ejemplos de nombres generados**:
| Unidad seleccionada | Valor ingresado | Nombre generado |
|---|---|---|
| Mililitro (ml) | 500 | `500 ml` |
| Litro (L) | 1.5 | `1.5 L` |
| Kilogramo (kg) | 2 | `2 kg` |
| Unidad | — | `Unidad` |
| Par | — | `Par` |
| Caja | — | `Caja` |

---

### Gestión de Proveedores

**Ruta**: Sidebar → Catálogo & Logística → Proveedores

Los proveedores representan las empresas o distribuidores de mercadería.

**Validaciones del formulario**:
| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| Nombre del Contacto | Texto | ✅ Sí | 3-40 caracteres, solo letras y espacios |
| Razón Social / Empresa | Texto | ✅ Sí | 3-80 caracteres. Unicidad (unique en BD) |
| RUC / Cédula | Numérico | ❌ No | 10 dígitos (cédula con módulo 10) o 13 dígitos (RUC con terminación `001`) |
| Teléfono Empresa | Teléfono | ✅ Sí | Formato ecuatoriano +593. Único en BD |
| Correo Empresa | Email | ❌ No | Validación estricta de email. Único en BD |
| Ubicación / Dirección | Texto | ✅ Sí | Única en BD |
| Estado | Toggle | Auto | Activo por defecto |

---

## 6. Registro y Gestión de Productos (Inventario)

**Ruta**: Sidebar → Catálogo & Logística → Inventario (Kardex)

El módulo de productos es el núcleo del inventario. Cada producto se registra con información comercial, logística y financiera completa. **Requiere tener al menos 1 marca y 1 proveedor registrados previamente**.

### Formulario de Nuevo Producto — Estructura y Arquitectura Visual

El formulario de creación y edición de productos implementa una arquitectura modal enterprise organizada en **secciones modulares** con diseño de doble columna adaptativa:

```mermaid
flowchart TD
    subgraph FORM["📋 MODAL ENTERPRISE: GESTIÓN DE PRODUCTO"]
        subgraph SEC1["1. IDENTIFICACIÓN BÁSICA"]
            F_NOM["🔤 Nombre del Producto *\n(3-40 caracteres, sanitizado)"]
            F_SKU["🏷️ Código de Barras / SKU\n(Numérico 8-13 o SKU-A-01)"]
        end

        subgraph SEC2["2. CLASIFICACIÓN COMERCIAL"]
            F_MARCA["🏢 Marca Comercial *\n(Selector Enterprise)"]
            F_CAT["📂 Categoría\n(Selector Enterprise)"]
            F_PROV["🚚 Proveedor Oficial *\n(Selector Enterprise)"]
            F_PRES["📦 Presentación Comercial\n(ml, L, kg, oz, Unidad)"]
        end

        subgraph SEC3["3. CONTROL DE EXISTENCIAS"]
            F_STOCK["📥 Stock Inicial *\n(Entero ≥ 0, sin decimales)"]
            F_MIN["⚠️ Stock Mínimo *\n(Entero ≥ 1, umbral de alerta)"]
        end

        subgraph SEC4["4. TRAZABILIDAD & PERECIBILIDAD"]
            F_PEREC["🔘 Toggle: ¿Es perecedero?\n(Habilita o inhabilita lote)"]
            F_CAD["📅 Fecha de Caducidad\n(>= Hoy, EnterpriseDatePicker)"]
            F_LOTE["🔖 Lote / Percha\n(Formato: LOTE-2026-A)"]
        end

        subgraph SEC5["5. ESTRUCTURA FINANCIERA & PRECIOS P1-P4"]
            F_COSTO["💵 Precio Costo Compra *\n(Base de cálculo financiero)"]
            F_P1["🎯 P1: PVP Mostrador *\n(Margen: 15% a 125% s/costo)"]
            F_P2["📦 P2: Mayorista\n(5% a 125% s/costo, ≤ P1)"]
            F_P3["🥋 P3: Alumnos\n(5% a 125% s/costo, ≤ P1)"]
            F_P4["🥋 P4: Instructores\n(5% a 125% s/costo, ≤ P1)"]
        end

        SEC1 --> SEC2 --> SEC3 --> SEC4 --> SEC5
    end
```

### Reglas de Validación Detalladas por Campo

| # | Campo | Tipo Input | Obligatorio | Validación Frontend | Validación Backend | Ejemplo Válido |
|---|---|---|---|---|---|---|
| 1 | **Nombre del Producto** | Texto (formateado) | ✅ Sí | 3-40 chars. Regex: letras, números, acentos, espacios, `.,-;_+/\"'&`. Formatter: `formatProductoNombreInput()` | Mismo regex en `validateProductoData()` | `Guantes de Boxeo Pro` |
| 2 | **Código de Barras / SKU** | Texto (mayúsculas) | ❌ No | **Numérico puro**: 8-13 dígitos. **Alfanumérico (SKU)**: 3-30 chars, `A-Z`, `0-9`, `-`, `_`. Formatter: `formatCodigoBarrasSkuInput()` fuerza mayúsculas | Misma validación dual | `7861234567890`, `SKU-001-EC` |
| 3 | **Marca Comercial** | `EnterpriseSelect` | ✅ Sí | Debe seleccionar una marca activa del catálogo. Texto "-- Seleccionar --" por defecto | Valida que `marca_id` exista | `Everlast` |
| 4 | **Categoría** | `EnterpriseSelect` | ❌ No | Seleccionar de catálogo activo. Placeholder "-- Seleccionar --" | Valida `categoria_id` si presente | `Equipamiento` |
| 5 | **Proveedor** | `EnterpriseSelect` | ✅ Sí | Debe seleccionar un proveedor activo | Valida que `proveedor_id` exista | `Distribuidora MMA` |
| 6 | **Presentación** | `EnterpriseSelect` | ❌ No | Seleccionar de catálogo activo | Valida `presentacion_id` si presente | `500 ml` |
| 7 | **Stock Inicial** | Numérico (entero) | ✅ Sí | Número entero ≥ 0, máximo 100,000. Sin decimales. **No viene precargado** | `Number.isInteger()`, rango 0-100,000 | `50` |
| 8 | **Stock Mínimo** | Numérico (entero) | ✅ Sí | Número entero ≥ 1, máximo 50,000. **No viene precargado** | `Number.isInteger()`, rango 1-50,000 | `5` |
| 9 | **¿Perecedero?** | Toggle | Auto | Activa la sección de Fecha de Caducidad y Lote | — | `true` / `false` |
| 10 | **Fecha de Caducidad** | `EnterpriseDatePicker` | Condicional | Obligatoria si `es_perecedero = true`. **No puede ser anterior a hoy**. `validateFechaNoPasada()` | Compara con `new Date().toISOString().split('T')[0]` | `2027-03-15` |
| 11 | **Lote / Ubicación** | Texto (mayúsculas) | ❌ No | 3-30 chars. Formato estructurado con guiones: `[PREFIJO]-[SEGMENTO]-[SUFIJO]`. Formatter: `formatLoteInput()`. `validateLoteEstructurado()` | Regex: `/^[A-Z0-9]{2,15}(?:[-_][A-Z0-9]{1,15}){1,4}$/` | `LOTE-2026-A`, `PERCHA-1-FILA-2` |

### Precios Multinivel (P1 - P4) y Reglas de Margen

Los precios se **almacenan en centavos enteros** en la base de datos para eliminar errores de redondeo financiero. El formulario muestra los valores en dólares y el sistema convierte automáticamente.

```mermaid
flowchart LR
    COSTO["💵 Costo Compra > $0.00"] --> P1_CHECK{"¿PVP (P1) ingresado?"}
    P1_CHECK -->|No o Vacío| ERR1["❌ Error: P1 es Obligatorio"]
    P1_CHECK -->|Sí| MARGEN_P1{"¿Margen P1 entre 15% y 125%?"}
    MARGEN_P1 -->|Menor a 15%| ERR2["❌ Rechazo: Margen insuficiente (<15%)"]
    MARGEN_P1 -->|Mayor a 125%| ERR3["❌ Rechazo: Margen excesivo (>125%)"]
    MARGEN_P1 -->|15% ≤ Margen ≤ 125%| P1_OK["✅ P1 Válido"]

    P1_OK --> P_EXT_CHECK{"¿P2, P3 o P4 especificados?"}
    P_EXT_CHECK -->|No| SAVE["💾 Producto Aprobado para Guardar"]
    P_EXT_CHECK -->|Sí| CHECK_PN{"¿Pn > Costo Y Pn ≤ P1?"}
    CHECK_PN -->|Pn > P1| ERR4["❌ Rechazo: Precios P2-P4 no pueden superar a P1"]
    CHECK_PN -->|Pn ≤ Costo| ERR5["❌ Rechazo: Precios P2-P4 no pueden ser inferiores al costo"]
    CHECK_PN -->|Costo < Pn ≤ P1| SAVE
```

| Campo | Obligatorio | Regla Principal | Margen Mínimo | Margen Máximo |
|---|---|---|---|---|
| **Precio Costo de Compra** | ✅ Sí | Debe ser > $0.00 | — | — |
| **Precio 1 (PVP Mostrador)** | ✅ Sí | Debe ser estrictamente > Costo | **15%** sobre costo | **125%** sobre costo |
| **Precio 2 (Mayorista)** | ❌ No | Debe ser > Costo **Y** ≤ Precio 1 | **5%** sobre costo | **125%** sobre costo |
| **Precio 3 (Alumnos)** | ❌ No | Debe ser > Costo **Y** ≤ Precio 1 | **5%** sobre costo | **125%** sobre costo |
| **Precio 4 (Instructores)** | ❌ No | Debe ser > Costo **Y** ≤ Precio 1 | **5%** sobre costo | **125%** sobre costo |

**Cálculo reactivo de ganancia**: Al ingresar un precio, el sistema calcula en tiempo real:
- **Ganancia en dólares**: `Precio - Costo`
- **Porcentaje de margen**: `((Precio - Costo) / Costo) * 100`

**Ejemplo práctico**:
| Campo | Valor | Ganancia | Margen | ¿Válido? |
|---|---|---|---|---|
| Costo | $10.00 | — | — | ✅ |
| Precio 1 (PVP) | $18.00 | $8.00 | 80.0% | ✅ (15% ≤ 80% ≤ 125%) |
| Precio 2 (Mayorista) | $16.00 | $6.00 | 60.0% | ✅ (5% ≤ 60% ≤ 125%, ≤ P1) |
| Precio 3 (Alumnos) | $15.00 | $5.00 | 50.0% | ✅ |
| Precio 4 (Instructores) | $14.00 | $4.00 | 40.0% | ✅ |

**Errores comunes que el sistema rechaza**:
- ❌ Precio 1 = $10.50 con Costo = $10.00 → Margen 5% < mínimo 15%.
- ❌ Precio 2 = $19.00 con Precio 1 = $18.00 → P2 > P1 no permitido.
- ❌ Precio 3 = $10.00 con Costo = $10.00 → P3 ≤ Costo no permitido.

### Unicidad de Productos

El sistema implementa un **constraint compuesto** `@@unique([nombre, presentacion_id])` en la base de datos. Esto significa:
- **Sí permite**: "Proteína Whey" con presentación "500 g" **Y** "Proteína Whey" con presentación "1 kg" (productos distintos por presentación).
- **No permite**: Dos productos con el mismo nombre y la misma presentación.

### Alertas Automáticas (Stock y Caducidad)

El sistema genera alertas automáticas en la tabla de productos:

| Tipo de Alerta | Condición | Indicador Visual |
|---|---|---|
| **Stock Bajo** | `stock_actual ≤ stock_minimo` | 🟡 Badge amarillo con ícono de advertencia |
| **Próximo a Caducar** | Producto perecedero con ≤ 5 días para vencer | 🔴 Badge rojo con contador de días |
| **Caducado** | Producto perecedero con fecha pasada | 🔴 Badge rojo "Caducado" |

### Movimientos de Kardex y Control de Pérdidas
Trazabilidad inmutable de inventario:
* `+ ENTRADA`: Compras a proveedores o ingreso inicial. Genera un movimiento en el Kardex con el lote y fecha de caducidad asociados.
* `- SALIDA_VENTA`: Descuento automático generado por facturación en POS. El cajero no interviene; el stock se actualiza en la transacción atómica de venta.
* `+ ENTRADA_DEVOLUCION`: Reintegro de existencias tras una devolución en estado bueno (`BUENO`). El Kardex registra el motivo del reingreso.
* `- AJUSTE_MERMA`: Salida justificada por productos rotos, vencidos o devueltos dañados (`DANADO`). Descuenta el stock físico reflejando la pérdida contable sin generar ingresos.

---

## 7. Punto de Venta (POS), Facturación & Devoluciones

El Punto de Venta (POS) centraliza la venta de mostrador de equipamiento, suplementos, indumentaria deportiva e inscripciones a planes de combate.

### Apertura y Control de Turnos de Caja (Arqueo Avanzado con Auditoría Bancaria Dual)
* **Apertura de Caja**: Antes de efectuar transacciones, el cajero debe aperturar el turno ingresando el fondo de caja inicial (ej. `$100.00`). La insignia `CajaStatusBadge` indicará visualmente el estado abierto.
* **Cierre de Caja y Arqueo Dual (`ControlCajaModal`)**: Al culminar el turno, se despliega el modal de arqueo integral que realiza un cuadre dual:
  1. **Auditoría de Medios Digitales (Bancos)**:
     - El sistema agrupa los pagos no-efectivo por entidad/método (ej. Transferencia Pichincha, Depósito Guayaquil), mostrando el volumen de transacciones y el monto esperado.
     - Cada método digital incluye un selector `Toggle` *"¿Ajustar saldo real según app bancaria?"*. Al encenderlo, permite ingresar el saldo real verificado en la app y calcula reactivamente el descuadre (sobrante o faltante).
  2. **Conteo Físico por Denominaciones (Gaveta)**:
     - Muestra el total de efectivo esperado (Fondo inicial + Ventas en efectivo).
     - Desglose manual por cuadrícula en tiempo real:
       - **Monedas**: 1¢, 5¢, 10¢, 25¢, 50¢, $1.
       - **Billetes**: $1, $2, $5, $10, $20, $50, $100.
     - Multiplica instantáneamente las cantidades por su valor facial y calcula el descuadre de gaveta.
  3. **Panel de Consolidación Global**:
     - Consolida el Gran Total Esperado vs. Recontado, desglosando faltantes o sobrantes tanto en efectivo como en cuentas bancarias.
     - Al presionar **"Guardar Arqueo & Cerrar Turno"**, la auditoría completa se persiste de forma inmutable como respaldo para control administrativo.

### Cobro Rápido y Reglas de Venta

```mermaid
flowchart TD
    START["🛒 Selección en POS"] --> TIPO{"¿Qué tipo de artículo es?"}
    TIPO -->|Producto Físico| PROD_FLOW["📦 Venta a Consumidor Final o Cliente\n(Kardex: SALIDA_VENTA)"]
    TIPO -->|Membresía / Servicio| MEM_CHECK{"¿Es Clase Suelta / Por Hora?"}

    MEM_CHECK -->|Sí| SUELTA_CLIENT{"¿Tiene Cliente Registrado?"}
    SUELTA_CLIENT -->|No (Consumidor Final)| SUELTA_ANON["🎟️ Pase Anónimo / Ticket Suelto\n(Solo cobro, sin registro Membresia)"]
    SUELTA_CLIENT -->|Sí| SUELTA_REG["🥋 Clase Individual Registrada\n(Vence 23:59:59 del día de compra)"]

    MEM_CHECK -->|No (Plan Recurrente)| RECURR_CHECK{"¿Cliente Registrado?"}
    RECURR_CHECK -->|No| BLOQ["🚫 Bloqueado: Exige Cliente Registrado"]
    RECURR_CHECK -->|Sí| ACTIVA_CHECK{"¿Posee Membresía Activa previa?"}

    ACTIVA_CHECK -->|No| NEW_MEM["📅 Inicio: Timestamp Actual UTC-5\nFin: fecha_inicio + (duración * cantidad)"]
    ACTIVA_CHECK -->|Sí| STACK_MEM["⏳ RENOVACIÓN ANTICIPADA\nInicio = membresia_activa.fecha_fin\nFin = fecha_inicio + (duración * cantidad)"]

    NEW_MEM & STACK_MEM --> AFORO_EVAL["👥 Evaluación Concurrente de Aforo\nSet de IDs únicos: COUNT(DISTINCT cliente_id)\n• 1 Alumno con 3 meses apilados = 1 cupo físico ocupado\n• 49 cupos disponibles sobre 50"]
    AFORO_EVAL --> CUP_CHECK{"¿Cupos Ocupados < Cupo Máximo?"}
    CUP_CHECK -->|Agotado| ERR_CUPO["❌ 409 Conflict: Sin Cupo en Disciplina"]
    CUP_CHECK -->|Disponible| PAGO["💳 Procesamiento Atómico de Pago & Ticket 80mm"]
```

1. **Catálogo Unificado de Artículos**: Barra de búsqueda predictiva y filtros segmentados (`TODOS`, `PRODUCTOS`, `PLANES`).
2. **Indicador de Cupos en Tarjetas de Plan**: Cada tarjeta de plan de membresía en el catálogo POS muestra el cupo máximo del servicio asociado y los cupos disponibles: `{ocupados}/{cupo_maximo} inscritos ({disponibles} disp.)`. Si el cupo está agotado, se marca con un badge rojo **`SIN CUPO`**.
3. **Botón de Calendario en Tarjetas de Plan**: A la derecha de cada tarjeta de plan, se incluye un botón de calendario (📅) que despliega un modal con el horario semanal de clases del servicio en **modo solo lectura**. Este modal muestra únicamente los días y horas que tienen franjas activas configuradas (sin días vacíos ni horas sin clase).
4. **Regla de Negocio de Membresías y Validación de Cliente Registrado**:
   - Para productos físicos se permite la venta a **Consumidor Final**.
   - Para membresías y planes de entrenamiento es **estrictamente obligatorio** asociar a un cliente registrado (seleccionable con `ClientSelector`). El sistema bloquea automáticamente la venta de membresías a Consumidor Final.
   - **Canal Exclusivo de Compra en POS**: No existe botón para asignar membresías en el directorio de Clientes. Todas las ventas y renovaciones se procesan en el POS para asegurar emisión de ticket, control de caja e inventario.
   - **Regla 1 — Aforo por Alumnos Únicos y Stacking de Renovaciones**:
     - Si un alumno adquiere 3 meses consecutivos (ej. Enero, Febrero y Marzo), el sistema genera el encadenamiento cronológico de vigencias.
     - En el cálculo de cupos físicos, el alumno ocupa **1 solo cupo simultáneo** en el espacio/tiempo:
       $$\text{Cupos Ocupados} = |\text{Set}(\text{cliente\_id})| = 1$$
       $$\text{Cupos Disponibles} = 50 - 1 = 49 \text{ plazas disponibles}$$
     - Se previene la distorsión donde compras a futuro bloqueaban falsamente cupos en el mes en curso.
   - **Regla 2 — Selector de Horario y Prevención de Choques en el Mismo Periodo**:
     - Al elegir un plan cuyo servicio tiene horarios asignados, el POS despliega una ventana interactiva para escoger la franja de entrenamiento.
     - La validación solo compara contra los horarios de membresías que van a estar activas **en el mismo periodo de tiempo**. Si la nueva membresía se encola para un mes posterior tras vencer la actual, no se considera un choque con el mes en curso ya que se trata de una renovación natural de cupo.
     - Si dos membresías coinciden en el mismo rango de fechas y comparten día/franja horaria:
       $$\text{Choque} \iff \text{Mismo periodo} \land \text{Mismo día} \land (\text{HoraInicioNueva} < \text{HoraFinActiva} \land \text{HoraFinNueva} > \text{HoraInicioActiva})$$
       El sistema bloquea la selección y notifica:  
       `"Choque de horarios: El cliente ya tiene otra clase activa en esta misma franja horaria."`
   - **Regla 3 — Motor de Tiempo de Membresías (Cronómetro UTC-5 Ecuador)**:
     - Al concretar la venta de un plan, el backend calcula la `fecha_inicio` con el timestamp exacto actual de Ecuador (`UTC-5`) y proyecta la `fecha_fin` sumando matemáticamente el lapso según el tipo de plan (Mensual, Bimestral, Trimestral, Semestral, Anual o Clase suelta).
     - Persiste ambos timestamps en la tabla `Membresia` con estado inicial `ACTIVA`.
   - **Regla 4 — Evaluación Dinámica Perezosa (Lazy Evaluation en Consultas)**:
     - En cada consulta de clientes o membresías (`GET /clientes`, `GET /clientes/:id`), el backend compara `fecha_fin` contra la hora actual de Ecuador (`UTC-5`).
     - Si `fecha_actual > fecha_fin`, actualiza silenciosamente el registro en base de datos a `estado: 'VENCIDA'` sin necesidad de Cron Jobs en segundo plano.
   - **Regla 5 — Notificaciones y Alertas Proactivas de Vencimiento**:
     - El endpoint `GET /api/v1/notificaciones/alertas-membresias` identifica membresías activas cuya vigencia vence en $\le 2$ días ($\le 48$ horas).
     - Se inyecta automáticamente en el Centro de Notificaciones superior (`NotificationCenter`) con insignias visuales de advertencia y mensaje:  
       `"La membresía [Tipo] de [Nombre Cliente] caduca el [Fecha]"`.
   - **Blindaje Backend (HTTP 409)**: `POST /api/v1/ventas` re-verifica todas las reglas antes de la transacción. Si una petición evade el frontend, el servidor responde con código `409 Conflict`.
5. **Múltiples Métodos de Pago**: Efectivo, Transferencias, Tarjetas o Cheques.
   - En pagos en efectivo, el sistema calcula en tiempo real el **vuelto exacto**.
   - En transferencias bancarias, permite subir el archivo de comprobante digital y digitar el número de referencia.
6. **Protección de Idempotencia**: El botón de cobro está blindado contra doble clic mediante una clave irrepetible (`x-idempotency-key`). Si el cajero presiona dos veces rápidamente o la red fluctúa, el backend descarta la segunda petición evitando duplicar la venta o distorsionar el stock.

### Visualización de Horarios en el POS (Calendario ReadOnly)

El POS incluye un sistema de visualización de horarios de clase en **modo solo lectura** integrado en cada tarjeta de plan:

- **Botón de Calendario**: Cada tarjeta de plan en el catálogo POS muestra un botón de calendario (📅) alineado a la derecha del nombre del plan. Al hacer clic, se abre un modal con el horario semanal de clases de la disciplina asociada.
- **Filtrado Inteligente de Datos**: El modal muestra **exclusivamente** los días y horas que tienen franjas de clase activas realmente configuradas. No se muestran días sin clases ni horas vacías, evitando confusión.
- **Sin Controles de Configuración**: El modal del POS **no muestra** la sección de "Horas visibles" (inputs de rango AM/PM) ni el banner informativo "Consulta las franjas...". Solo muestra la cuadrícula pura del calendario con las horas de clase.
- **Ancho Dinámico Basado en Días Activos**: El ancho del modal se calcula dinámicamente en función del número de días que **efectivamente tienen horas de clase asignadas** (mediante `new Set()` de días únicos activos), no del total de días configurados. Esto evita espacios en blanco y modales innecesariamente anchos.

### Impresión de Comprobantes Térmicos (80mm) y Digitales
Al procesar una venta o consulta:
* **Ticket Térmico Oficial (80mm)**: Generado mediante motor `jsPDF` con tipografía Courier monocromática de alta nitidez. Muestra:
  - Logotipo institucional y datos fiscales de KAPAP ECUADOR (RUC: 0923074199001).
  - Número de transacción, fecha, hora exacta, terminal y nombre del cajero.
  - Datos del cliente o Consumidor Final.
  - Detalle limpio de ítems con formato profesional: `Entrenamiento • P.Unit: $45.00 c/u` (completamente libre de textos placeholder o términos redundantes).
  - Total cobrado, método de pago y desglose de vuelto.
* **Comprobante Digital / WhatsApp**: Permite descargar el comprobante en PDF de alta resolución o abrir un enlace de WhatsApp con el mensaje preformateado y listo para adjuntar al alumno.

### Gestión de Devoluciones y Reembolsos en el POS

```mermaid
sequenceDiagram
    autonumber
    actor C as 👨‍💼 Cajero
    participant D as 🔄 DevolucionModal
    participant API as ⚙️ Backend (ventas/:id/devolucion)
    participant K as 📦 Kardex / Inventario
    participant R as 🖨️ ReceiptInvoice (Actualizado)

    C->>D: Ingresa Número de Ticket (ej: #3)
    D->>D: Carga detalle granular de productos y membresías
    C->>D: Marca ítem y ajusta cantidad a devolver
    C->>D: Selecciona motivo y estado (BUENO / DAÑADO)
    C->>D: Presiona "Confirmar Reembolso"
    D->>API: POST /ventas/:id/devolucion (Header x-idempotency-key)
    API->>API: Verifica token de idempotencia en memoria
    alt Producto BUENO
        API->>K: Entrada por Devolución (+stock)
    else Producto DAÑADO
        API->>K: Ajuste por Merma (-stock / pérdida)
    end
    API->>API: Registra MovimientoCaja de desembolso
    API-->>D: HTTP 200 Reembolso consolidado OK
    D-->>C: Toast de confirmación y cierre de modal
    D->>R: Apertura AUTOMÁTICA de Factura Actualizada
    R-->>C: Ticket listo para reimprimir con saldo e ítems netos
```

El modal interactivo de devoluciones (`DevolucionModal`) permite reembolsar de forma total o parcial cualquier factura emitida:
1. **Búsqueda por Ticket**: Digita el número de comprobante (ej: `3`, `#3`) para cargar instantáneamente todos los artículos vendidos, cliente y método de pago original.
2. **Selección Granular de Ítems**:
   - Casilla superior **"Seleccionar Todos"** para marcar o desmarcar la totalidad de la factura.
   - Casilla individual por artículo: al activarla, se habilita un control numérico para definir la cantidad exacta a devolver (hasta el máximo disponible no devuelto previamente).
3. **Motivos de Devolución Inteligentes**:
   - Para productos físicos: Permite seleccionar el estado del producto (`BUENO` reingresando stock al inventario, o `DAÑADO` catalogado como merma) y justificar el desistimiento.
   - Para membresías: Despliega motivos predeterminados de un solo clic (*"No entrenará / Cancelación voluntaria"*, *"Cambio de horario no compatible"*, etc.) con campo editable para el cajero.
4. **Método de Desembolso**: El cajero selecciona el método autorizado con el que se entrega el dinero al cliente.
5. **Idempotencia en Desembolsos**: La confirmación de reembolso está asegurada por clave de idempotencia única. El botón se bloquea de inmediato impidiendo registrar doble reembolso.

### Automatización del Ticket Actualizado
* Al presionar **"Confirmar Reembolso"**, el modal de devolución se cierra automáticamente tras el toast de confirmación.
* De forma 100% automatizada, el POS consulta la venta actualizada en el servidor y levanta el modal de comprobante (`ReceiptInvoice`) con la etiqueta **`FACTURA ACTUALIZADA`**.
* El cajero puede entregarle inmediatamente al cliente el comprobante con los saldos e ítems netos remanentes sin tener que ir a buscar la factura a Reportes.

---

## 8. Módulo de Reportes & Auditoría Contable

Ubicado en la ruta segura `/app/portal_e4b19c8f03a27/reportes`, este módulo proporciona transparencia contable y trazabilidad absoluta sobre todas las ventas y desembolsos del negocio.

### Métricas Superiores en Tiempo Real
El encabezado analítico muestra 4 tarjetas KPI sincronizadas:
* **Ventas Totales Brutas**: Suma de ingresos de todas las facturas emitidas.
* **Total Desembolsado / Reembolsado**: Monto neto devuelto a clientes por cancelaciones o garantías.
* **Ingresos Netos Reales**: Balance consolidado (`Total Bruto - Total Reembolsado`).
* **Volumen de Facturas Activas**: Total de transacciones comerciales vigentes.

### Pestaña: Historial de Facturación
* Presenta la lista paginada de todas las ventas emitidas en el POS.
* **Exclusión Inteligente**: Las ventas que han sido reembolsadas al 100% (devolución total) se excluyen automáticamente de las ventas activas para no inflar las ganancias contables.
* **Insignias de Estado**:
  - `EMITIDA`: Venta regular sin alteraciones.
  - `DEV. PARCIAL`: Venta con artículos devueltos pero con saldo e ítems vigentes.
* Al hacer clic en cualquier fila, se abre el modal interactivo con la factura completa, permitiendo reimprimir en térmica (80mm), descargar PDF o compartir por WhatsApp.

### Pestaña: Auditoría de Reembolsos y Devoluciones
* Registro formal de todos los desembolsos de dinero efectuados en caja por concepto de devoluciones.
* Presenta columnas de: **Ticket Origen**, **Cliente**, **Método de Desembolso**, **Monto Reembolsado**, **Cajero** y **Fecha y Hora**.

### Consolidación Contable de Reembolsos por Lote
* Si un cajero reembolsa múltiples ítems de una misma factura en una sola operación (por ejemplo: 1 membresía de boxeo + 1 agua + 1 coca), el sistema registra los detalles individuales en la base de datos para Kardex pero **consolida la auditoría en 1 única fila** por transacción (ej. Ticket #3 con total de `-$81.00`).
* Al pulsar sobre la fila, el modal de detalle abre el desglose completo con cada artículo devuelto, su motivo específico, cantidad original, cantidad devuelta y saldo remanente.

---

## 9. Gestión de Clientes, Membresías & Servicios

### Clientes (Directorio Maestro de Alumnos)
* **Gestión de Fichas de Alumnos**: Formulario de alta y edición con validación estricta de **cédula ecuatoriana** (algoritmo módulo 10, 10 dígitos, con validación de provincia y dígito verificador).
* **Sanitización y Formateo en Tiempo Real**: El input de cédula solo acepta dígitos truncando a 10 caracteres. El input de nombre filtra caracteres especiales y normaliza acentos. Teléfono formateado automáticamente al estándar nacional `+593 9X XXX XXXX`.
* **Historial de Membresías**: Visualización completa del historial de suscripciones activas, encoladas y vencidas del alumno.
* **Canal Exclusivo de Venta en POS**: Se ha retirado definitivamente cualquier botón de asignación o renovación manual de membresías de la columna "Opciones" en `Clientes.tsx`. La columna de opciones conserva exclusivamente los controles de **Editar** ficha y **Eliminar**. Todas las adquisiciones de planes o clases individuales se realizan exclusivamente desde el Punto de Venta (POS) para asegurar la integridad de la caja, el registro de inventario y la emisión del ticket fiscal oficial.

### Servicios, Disciplinas & Control de Aforo

**Ruta**: Sidebar → Servicios & Planes

La gestión de servicios se organiza en torno a **disciplinas deportivas** (Boxeo, Krav Maga, BJJ, etc.) que contienen planes de suscripción y horarios de clase.

#### Formulario Nueva Disciplina / Servicio (3 Campos)

El modal de creación y edición de disciplinas contiene **tres campos** obligatorios:

| # | Campo | Tipo | Obligatorio | Validación | Descripción |
|---|---|---|---|---|---|
| 1 | **Nombre de la Disciplina** | Texto | ✅ Sí | 3-40 caracteres, solo letras y espacios. Unicidad case-insensitive. Sanitización en tiempo real (`formatNombreInput`) | Nombre identificador de la disciplina |
| 2 | **Descripción** | Textarea | ❌ No | Máximo 150 caracteres. Formateo en tiempo real (`formatDescripcionInput`) | Descripción textual complementaria |
| 3 | **Cupo Máximo de Alumnos** | Numérico (entero) | ✅ Sí | Dígitos numéricos exclusivamente, rango 0-200. Inicia en **0** (sin datos precargados). Icono temático naranja (`Users`) | Define el aforo general de la disciplina para todas sus franjas horarias |

> ⚠️ **IMPORTANTE**: El campo de cupo máximo reside en el formulario de disciplina, **no** en el modal de configuración de horarios. Al guardar o editar una disciplina, el cupo se persiste en la entidad `Servicio.cupo_maximo` y se propaga automáticamente a todas las franjas horarias al momento de guardarlas en el backend.

#### Tabla de Disciplinas — Columnas

La tabla principal de disciplinas muestra **6 columnas** independientes:

| Columna | Contenido |
|---|---|
| **ID** | Identificador numérico (`#1`, `#2`, ...) |
| **Disciplina** | Nombre + descripción con ícono temático |
| **Planes de Membresía** | Chips con tipo, precio y matrícula. Botón "Añadir" para crear nuevos planes |
| **Cupos** | Indicador visual independiente con ícono `Users`, cantidad numérica y etiqueta "alumnos / clase" |
| **Horarios de Clase** | Resumen compacto con conteo de franjas programadas y botón **[🗓️ Ver / Editar Horario]** |
| **Estado** | Toggle activo/inactivo |
| **Acciones** | Botones de editar y eliminar |

### Configurador de Horarios de Clase (Calendario Interactivo)

El componente **`ClaseHorarioConfigurator`** es el motor central de programación de clases. Funciona como un calendario semanal interactivo con las siguientes características:

#### Calendario Interactivo Multidía Adaptativo
- **Jornada Base por Defecto (4 Días)**: Carga inicialmente las columnas de lunes a jueves sin columnas vacías ni espacios sobrantes.
- **Flujo Secuencial de Inclusión**: Botón dinámico contextual que avanza progresivamente (`+ Incluir Viernes` → `+ Incluir Sábado` → `+ Incluir Domingo`).
- **Control de Retroceso en Círculo (`RotateCcw`)**: Al añadir viernes, sábado o domingo, se despliega un botón circular a la izquierda que revierte el último día agregado y purga las franjas horarias seleccionadas de dicho día.
- **Ancho Adaptativo del Modal**: El contenedor modal ajusta su dimensión horizontal en tiempo real con animación fluida (`1020px` para 4 días hasta `1540px` para 7 días), evitando scrolls horizontales y espacios en blanco.
- **Identificador Dinámico en Cabecera**: El modal concatena automáticamente el nombre de la disciplina activa en su título (ej. `Configurar Horarios de Clase — Boxeo`), asegurando que el operador reconozca siempre qué servicio está configurando.

#### Selector Dinámico de Horas Visibles (AM y PM)
En la barra superior, la sección "Horas visibles" presenta 4 inputs de tiempo configurables en dos grupos:
- **Jornada Matutina (AM)**: Horario de inicio y fin (ej. 06:00 a 08:00 AM). Con validación automática que ajusta a 11:59 AM si el usuario selecciona horas del mediodía o tarde.
- **Jornada Vespertina / Nocturna (PM)**: Horario de inicio y fin (ej. 16:00 a 22:00 PM). Con ajuste automático a 12:00 PM o 23:59 PM para evitar cruces indebidos de madrugada.

> **Nota**: Los controles de "Horas visibles" **solo se muestran en el modo de configuración** (página de Servicios). En el POS, el calendario se muestra en modo `readOnly` sin estos controles.

#### Formato Militar 24 Horas con Sufijo
Las franjas de la cuadrícula muestran las horas en formato 24h estricto acompañado de su correspondiente sufijo de periodo (`10:00 AM - 11:00 AM`, `12:00 PM - 13:00 PM`, `13:00 PM - 14:00 PM`), eliminando la repetición confusa en formato 12h.

#### Celda Separadora Dinámica AM / PM
Cuando coinciden franjas de mañana y de tarde en la misma columna, se inserta una celda inteligente no clickeable con etiqueta `AM / PM` en texto regular con tono tenue `#64748b`, demarcando visualmente el salto entre jornadas.

#### Validación de Días Sin Horas (Feedback al Usuario)
Al guardar horarios, el sistema detecta si existen días visibles en la cuadrícula que **no tienen ninguna hora seleccionada**. Si se encuentra esta condición:
- Se despliega un **`ConfirmDialog`** informando al usuario exactamente qué días están sin horas asignadas (ej. "Viernes, Sábado y Domingo no tienen horas de clase seleccionadas").
- El usuario puede confirmar para guardar solo los días con horas, o cancelar para regresar y configurar las horas faltantes.
- Esta validación previene la confusión de activar días en el calendario pero olvidar seleccionar las horas correspondientes.

#### Protección Antierror y Modales de Confirmación
- **Eliminación por Cabecera de Día**: Al hacer clic en la cabecera de cualquier columna que contenga horas seleccionadas, se despliega el diálogo de confirmación reutilizable (`ConfirmDialog`) con el mensaje: *"¿Está seguro de eliminar todas las horas seleccionadas del día [Nombre del Día] ({N} hora clase)?"*, purgando únicamente las horas de ese día sin alterar el resto. Si el día no tiene horas, el clic marca todas las horas visibles de dicha columna.
- **Protección en "Limpiar Selección"**: Al presionar el botón general de limpiar, se solicita confirmación con detalle del número total de clases programadas a desmarcar, evitando la pérdida accidental de datos.
- **Protección al Retroceder Días (`RotateCcw`)**: Si el usuario intenta quitar un día extendido (ej. Viernes o Sábado) que contiene horas seleccionadas, el sistema intercepta la acción solicitando confirmación explícita para evitar que las horas programadas se eliminen por descuido.

#### Edición Masiva y Precarga Transaccional
Al abrir el modal de horarios, el configurador se enfoca al 100% en la cuadrícula del calendario dinámico interactivo. Al guardar, el backend reemplaza atómicamente las franjas horarias en una sola transacción (`prisma.$transaction` con `deleteMany` + `createMany`), asignándoles automáticamente el aforo (`cupo_maximo`) definido en la disciplina.

### Planes de Membresía & Regla de Unicidad
- **Unicidad Compuesta (`servicio_id` + `tipo_plan`)**: Cada disciplina puede tener como máximo un solo plan de cada tipo (ej. un solo "Plan Mensual"). La base de datos y el controlador garantizan esta restricción arrojando un error `409 Conflict`: *"Esta disciplina ya cuenta con un plan de este tipo configurado."*
- **Tipo de Plan**: Selector corporativo `<EnterpriseSelect />` con búsqueda reactiva (`MENSUAL`, `BIMESTRAL`, `TRIMESTRAL`, `SEMESTRAL`, `ANUAL`, `CLASE_SUELTA`).
- **Precio y Matrícula**: Inputs con icono monetario naranja (`DollarSign`), validación decimal estricta (`inputMode="decimal"`) que restringe caracteres a números y dos decimales, con guía contextual de matrícula opcional (0 si no aplica).

---

## 10. RR.HH., Personal, Asistencias & Nómina

### Ficha de Empleado y Configuración de Horario
* Ficha de colaborador con cédula (validación módulo 10), cargo/disciplina (seleccionable del catálogo), fecha de inicio de labores y modalidad de pago (`POR_HORA`, `SEMANAL`, `QUINCENAL`, `MENSUAL`).
* **`HorarioConfigurator`**: Calendario interactivo de 7 días (Lunes a Domingo) para programar las franjas horarias laborales con soporte para jornadas continuas o partidas.

### Control de Asistencia Semanal por Franjas
* **`AsistenciaGrid`**: Cuadrícula de asistencia semanal interactiva.
* Bloqueo inteligente que impide marcar asistencias en fechas anteriores al ingreso formal del trabajador.
* Marcaje por bloques horarios y adición justificada de horas suplementarias / extras de forma dinámica.

### Reglas de Evaluación de Asistencia & Liquidación de Nómina

```mermaid
flowchart TD
    DAY_CHECK["🗓️ Evaluación de Día en Ciclo Laboral"] --> ES_FUTURO{"¿La fecha es posterior a hoy?\n(dateIso > nowIso)"}
    ES_FUTURO -->|Sí (Día Futuro)| PEND1["🟢 ESTADO PENDIENTE\n• No cuenta como falta\n• Cero deducciones salariales"]
    ES_FUTURO -->|No| ES_HOY{"¿La fecha es hoy?\n(dateIso === nowIso)"}

    ES_HOY -->|Sí (Día en curso)| TURNO_END{"¿Hora actual >= Hora salida de turno?"}
    TURNO_END -->|No (Turno en desarrollo)| PEND2["🟡 EN JORNADA\n• Trabajador en turno\n• No computa falta ni retraso"]
    TURNO_END -->|Sí| CULMINADO["🔴 JORNADA CULMINADA"]

    ES_HOY -->|No (Día Pasado)| CULMINADO

    CULMINADO --> ASIST_CHECK{"¿Registró Asistencia en AsistenciaGrid?"}
    ASIST_CHECK -->|Sí| HORAS_EVAL["⏱️ Cálculo de Horas Trabajadas\n• Horas Ordinarias al 100%\n• Horas Extras con recargo 1.5x"]
    ASIST_CHECK -->|No| FALTA["⚠️ FALTA INJUSTIFICADA\n• Descuento automático en Nómina\n• Notificación en modal de pago"]

    HORAS_EVAL & FALTA --> MODAL_NOMINA["💵 Modal Pagar Nómina\n(Total Neto = Base + Extras 1.5x - Faltas Efectivas)"]
```

* **Validación Rigurosa de Jornadas Culminadas**:
  - **Días Futuros**: Si el ciclo de nómina incluye días posteriores a la fecha actual (ej. Miércoles 07/10 cuando estamos en Jueves 01/10), el sistema los clasifica como `dias_pendientes`. **Bajo ninguna circunstancia se penalizan como faltas**.
  - **Día en Curso**: Si el empleado tiene turno hoy de 16:00 a 20:00 y son las 15:00 o 18:00, el turno se encuentra en progreso y no se calcula como falta. Únicamente si la hora del reloj supera las 20:00 y no hay asistencia registrada, se computa como jornada incumplida.
* **Horas Extras Dinámicas**:
  - Si el instructor o empleado labora horas adicionales configuradas en el `AsistenciaGrid`, estas se acumulan en el cálculo con un factor legal de recargo del `150% (1.5x)`.
* **Abonos Parciales**: Permite cancelar la liquidación mediante pagos parciales sucesivos (`PENDIENTE` → `PARCIAL` → `PAGADO`), registrando el método de desembolso, referencia bancaria y comprobante digital.

---

## 11. Parámetros de RR.HH., Disciplinas & Métodos de Pago

* **Gestión de Disciplinas y Cargos**:
  - Administración del catálogo de cargos laborales y disciplinas deportivas desde el módulo de Parámetros de RR.HH.
  - Cada cargo incluye nombre (unicidad case-insensitive), descripción opcional y sueldo base en centavos enteros.

* **Catálogo Unificado de Métodos de Pago**:
  - Define qué métodos están autorizados para ventas en POS (`aplica_pos`) y cuáles para pagos de nómina y desembolsos (`aplica_nomina` / `permite_desembolso`).
  - Configuración granular de requisitos obligatorios por método: `requiere_comprobante`, `requiere_imagen`, `requiere_referencia`, `calcula_vuelto`.

---

## 12. Suite de Verificación y Testing de 7 Capas

Para garantizar que ninguna modificación introduzca regresiones en la base de datos, las transacciones del POS, el inventario o la liquidación de nóminas, el proyecto cuenta con una suite integral automatizada de 7 capas:

```mermaid
flowchart TB
    subgraph PYRAMID["🧪 Pirámide de Pruebas de Calidad (117+ Tests Pasando al 100%)"]
        L7["🚀 L7: Acceptance & E2E API Smoke (Dev Server, Healthcheck, POS Workflows)"]
        L6["⚡ L6: Performance & Anti-N+1 Benchmarks (PostgreSQL Latency RTT < 50ms)"]
        L5["🔄 L5: System Tests (Ciclo Venta POS -> Stock -> Kardex -> Factura Atómica)"]
        L4["📜 L4: Contract / Schema Parity (Frontend Types vs Backend Responses)"]
        L3["🔌 L3: Integration Tests (API Client, Sanitización, Auth Bearer Injection)"]
        L2["🧩 L2: Module / React 19 Validators (React.isValidElement, act(), Query Keys)"]
        L1["🔬 L1: Unit Tests (Cédula Módulo 10, Precios P1-P4, Cupos Set, Días Nómina)"]

        L7 --- L6
        L6 --- L5
        L5 --- L4
        L4 --- L3
        L3 --- L2
        L2 --- L1
    end
```

### Comandos de Ejecución de Pruebas
```bash
# 1. Ejecutar las 7 capas principales del backend (82 tests):
npm --prefix backend test

# 2. Ejecutar la suite de integración frontend y React 19 (35 tests):
npm --prefix backend run test:front

# 3. Validar tipado y compilación TypeScript estricta (0 errores):
npm --prefix backend run build
npm --prefix frontend run build
```

---

## 13. Estándares de Interfaz y Buenas Prácticas

| # | Estándar | Descripción |
|---|---|---|
| 1 | **Zero Page Scroll** | Todas las pantallas administrativas y tablas se encuentran autocontenidas dentro del viewport vertical sin barras de desplazamiento de página completa |
| 2 | **Paginación Uniforme** | Listados organizados en bloques exactos de 10 filas por página con selector numérico dinámico |
| 3 | **Búsqueda Predictiva** | Búsqueda instantánea en servidor sin distorsión por campos secundarios |
| 4 | **Protección Anti Cierre Accidental** | Los modales de formulario y confirmación no se cierran al hacer clic en el fondo oscuro, salvaguardando la información que el usuario está digitando |
| 5 | **Formateo Telefónico Oficial** | Presentación homogénea de números: `+593 9X XXX XXXX` |
| 6 | **Idempotencia Financiera** | Siempre esperar la confirmación de la pantalla. El protocolo de idempotencia protege contra doble cobro o desajuste de caja |
| 7 | **Selectores Enterprise** | Todos los selectores de catálogo utilizan `EnterpriseSelect` con filtro de búsqueda integrado y placeholder "-- Seleccionar --" |
| 8 | **Validación Dual** | Cada campo validado en frontend (UX inmediata con `FieldHint`) y en backend (seguridad e integridad) |
| 9 | **Formateo en Tiempo Real** | Los inputs aplican formatters mientras el usuario escribe: nombres normalizan acentos, códigos fuerzan mayúsculas, cédulas solo aceptan dígitos |
| 10 | **Campos No Precargados** | Los formularios de creación NO vienen con valores precargados. Stock, precios, cupos y cantidades inician vacíos o en cero para forzar entrada consciente del operador |
| 11 | **Asteriscos Obligatorios** | Los campos marcados con `*` son obligatorios. El sistema impide el submit si alguno está vacío o no cumple las validaciones |
| 12 | **Dark Theme Enterprise** | Interfaz oscura premium con tokens CSS personalizados, resplandores glow cyan y verde esmeralda, sin dependencias externas de frameworks CSS |
| 13 | **Confirmación de Acciones Destructivas** | Toda acción destructiva (eliminar horas, limpiar selección, retroceder días, eliminar registros) requiere confirmación explícita mediante `ConfirmDialog` |

---

*Manual operativo desarrollado con excelencia técnica por **JSC JavicSoftCode** © 2026 · Todos los derechos reservados.*
