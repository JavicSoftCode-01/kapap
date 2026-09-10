# 🥋 KAPAP — Guía Maestra y Manual de Uso del Sistema (GUIDE_USER.md)

Bienvenido a la **Guía Maestra de Usuario** de **KAPAP (POS & ACADEMY)**. Este documento detalla paso a paso el funcionamiento operativo del sistema, desde la autenticación inicial hasta la administración avanzada de nómina con abonos parciales, inventario, ventas con tickets PDF, clientes, proveedores, métodos de pago unificados y catálogos de recursos humanos.

> **Última Actualización:** Arquitectura Estandarizada Enterprise (v1.3.0-dev)  
> **Organización:** JSC JavicSoftCode

---

## 📋 Índice del Manual

1. [Flujo de Autenticación y Seguridad](#1-flujo-de-autenticación-y-seguridad)
   - [Paso 1: Registro de un Nuevo Usuario](#paso-1-registro-de-un-nuevo-usuario)
   - [Paso 2: Aprobación y Asignación de Roles por el Administrador](#paso-2-aprobación-y-asignación-de-roles-por-el-administrador)
   - [Paso 3: Inicio de Sesión Seguro](#paso-3-inicio-de-sesión-seguro)
   - [Paso 4: Cierre de Sesión Seguro](#paso-4-cierre-de-sesión-seguro)
   - [Sincronización de Sesión en Tiempo Real](#sincronización-de-sesión-en-tiempo-real)
2. [Estructura de Roles y Matriz de Permisos](#2-estructura-de-roles-y-matriz-de-permisos)
3. [Guía de Módulos del Sistema](#3-guía-de-módulos-del-sistema)
   - [Dashboard Gerencial (Métricas & KPIs)](#dashboard-gerencial)
   - [Punto de Venta (POS) & Facturación](#punto-de-venta-pos--facturación)
   - [Clientes & Membresías](#clientes--membresías)
   - [Servicios, Clases & Horarios](#servicios-clases--horarios)
   - [Inventario & Kardex de Productos](#inventario--kardex)
   - [Gestión de Empleados, Usuarios & Nómina](#gestión-de-empleados-usuarios--nómina)
     - [Ficha de Personal & Formulario Ergonómico](#a-pestaña-personal)
     - [Calendario Dinámico de Horarios Semanales (HorarioConfigurator)](#3-calendario-dinámico-de-horario-semanal-horarioconfigurator)
     - [Control de Asistencia Semanal (AsistenciaGrid)](#b-control-de-asistencia-semanal-asistenciagrid)
     - [Usuarios & Roles](#c-pestaña-usuarios--roles)
     - [Nómina & Liquidaciones con Abonos](#d-pestaña-nómina--liquidaciones)
   - [Parámetros de RR.HH. & Catálogos Operativos](#parámetros-de-rrhh--catálogos)
   - [Auditoría del Sistema & Arqueos de Caja](#auditoría-del-sistema--cajas)
4. [Buscador Global Inteligente](#4-buscador-global-inteligente)
5. [Centro de Notificaciones](#5-centro-de-notificaciones)
6. [Estándares de Interfaz y Usabilidad (UX)](#6-estándares-de-interfaz-y-usabilidad-ux)
7. [Buenas Prácticas y Reglas de Operación](#7-buenas-prácticas-y-reglas-de-operación)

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
    participant S as AuthSessionSync

    U->>R: Completa Usuario y Contraseña
    R->>R: Validación estricta en tiempo real
    R-->>A: Registro exitoso (Estado: PENDIENTE)
    A->>N: Recibe alerta visual en la campanita
    A->>E: Selecciona usuario y asigna Rol (ADMIN, INSTRUCTOR, etc.)
    U->>L: Ingresa credenciales aprobadas
    L-->>U: Acceso concedido al Dashboard
    S->>S: Sincronización continua de rol y sesión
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
4. El Administrador selecciona el rol correspondiente para la persona mediante el **`RoleSelector`** (selector de roles con iconos y descripciones contextuales):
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
1. Para salir, pulsa el botón **"Cerrar sesión"** ubicado al final del menú lateral (sidebar) o en el **menú de usuario** de la barra superior (`TopbarUserMenu`).
2. El sistema elimina de forma instantánea el token de seguridad y las credenciales en memoria.
3. El usuario es redirigido inmediatamente a la pantalla de Login con reemplazo de historial para evitar retrocesos accidentales.
4. Se muestra un Toast de confirmación personalizado.

---

### Sincronización de Sesión en Tiempo Real
El componente **`AuthSessionSync`** se ejecuta de forma invisible en segundo plano y realiza las siguientes operaciones automáticas:
- **Verificación de rol activo**: Si un Administrador modifica el rol de un usuario mientras está en sesión, el sistema detecta el cambio y actualiza el token y los permisos sin intervención manual.
- **Detección de sesión expirada**: Si el token JWT expira o el usuario ha sido desactivado, la sesión se cierra automáticamente redirigiendo al Login.
- **Navegación rastreada**: El componente **`NavigationTracker`** registra cada cambio de módulo en el log de auditoría para trazabilidad completa de la actividad del usuario.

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
- **Spinner de Carga (`TableSpinnerLoader`)**: Indicador orbital animado mientras se consultan las métricas del servidor.

---

### Punto de Venta (POS) & Facturación
- **Cobro Rápido**: Búsqueda inmediata de productos e inscripciones a planes por código o nombre.
- **Selección de Cliente (`ClientSelector`)**: Selector enterprise con búsqueda por nombre o cédula ecuatoriana para asociar ventas a clientes registrados.
- **Múltiples Formas de Pago**: División flexible de pagos mediante el catálogo unificado de **Métodos de Pago** (Efectivo, Transferencia Bancaria, Tarjeta, etc.) con indicadores de requisitos (comprobante, referencia, imagen).
- **Cálculo Automático de Vuelto**: Minimiza errores humanos al recibir efectivo en caja. Solo activo en métodos marcados con `calcula_vuelto: true`.
- **Descarga de Inventario Atómica**: Cada venta descuenta de forma síncrona el stock físico en inventario.
- **Generación de Ticket PDF**: Al completar la venta, el sistema genera automáticamente un ticket en formato PDF térmico (`generatePdfTicket`) con los datos del cliente, detalle de ítems, totales, método de pago y vuelto.
- **Estado de Caja (`CajaStatusBadge`)**: Insignia visual con animación pulsante que indica si la caja está abierta (verde) o cerrada (rojo).

---

### Clientes & Membresías
- **Registro de Alumnos**: Validación de Cédula Ecuatoriana (10 dígitos con algoritmo de módulo 10), nombres completos y teléfono.
- **Suscripción a Planes**: Vinculación con servicios deportivos o de acondicionamiento físico.
- **Control de Estado**: Alumnos activos, inactivos y con pagos pendientes.
- **Formato Telefónico**: Presentación estandarizada con prefijo Ecuador `+593 9X XXX XXXX`.

---

### Servicios, Clases & Horarios
- **Planes de Entrenamiento**: Creación de paquetes mensuales, trimestrales, semestrales o anuales con precio y matrícula opcional.
- **Control de Aforo & Horarios**: Definición de cupos máximos por disciplina de combate o fitness, con días de la semana y rango horario.

---

### Inventario, Kardex Híbrido & Control de Mermas
- **Catálogos Base del Inventario**: Organización estructurada por **Categorías** (Suplementos, Equipamiento, Indumentaria), **Presentaciones** (Unidad, Frasco 500g, Caja 12u), **Marcas** y **Proveedores**.
- **Esquema de Precios Multinivel**:
  - Almacenamiento íntegro en centavos (Int) para cero pérdida de precisión decimal.
  - **Precio Costo** de adquisición.
  - **4 Precios de Venta**: `P1: PVP Mostrador (Estándar)`, `P2: Mayorista / Promoción`, `P3: Alumnos / Afiliados`, `P4: Instructores / Especial`.
  - **Cálculo Reactivo de Utilidad y Margen**: En el formulario de producto, cada precio calcula en vivo y muestra con `<FieldHint/>` la ganancia neta en dólares `$(P_X - Costo)` y el margen porcentual `%`.
- **Productos Perecederos vs No Perecederos**:
  - Interruptor `¿Es un producto perecedero?` que activa el control de fecha de caducidad y lote.
  - Formulario de nueva entrada en Kardex exige fecha de caducidad para artículos perecederos.
- **Trazabilidad Inmutable del Kardex**:
  - `+ ENTRADA`: Ingreso por compras a proveedor o creación de stock inicial atómico.
  - `- SALIDA_VENTA`: Facturación automática desde el Punto de Venta (POS).
  - `- AJUSTE_MERMA`: Salidas justificadas por caducidad, roturas o deterioro, descontando el stock físico sin generar ingresos ni utilidades financieras (pérdida contable asumida).
- **Alertas Dinámicas en Barra Superior**:
  - **Stock Crítico**: Alerta cuando `stock <= stock_minimo` (default 5).
  - **Caducidad Próxima**: Alerta cuando la fecha de vencimiento expira en **≤ 5 días**.

---

### Proveedores & Marcas
- **Directorio de Proveedores**: Registro con nombre de contacto, nombre de empresa (unique), Cédula/RUC ecuatoriano (unique), teléfono (unique), correo (unique) y ubicación (unique). El sistema impide duplicados en todos los campos clave.
- **Catálogo de Marcas**: Organización de productos por fabricante para compras y categorización.

---

### Gestión de Empleados, Usuarios & Nómina

Este módulo centraliza la administración del personal y se organiza en **tres pestañas** con persistencia de pestaña activa (`localStorage`):

```mermaid
graph TD
    A["Módulo de RR.HH. & Nómina"] --> B["Pestaña: Personal"]
    A --> C["Pestaña: Usuarios & Roles"]
    A --> D["Pestaña: Nómina & Liquidaciones"]

    B --> B1["Fichas de Empleados con KPI Cards"]
    B --> B2["Filtros Segmentados: Total, Activos, Inactivos"]
    B --> B3["Selector Horizontal: [Por Hora] [Semanal] [Quincenal] [Mensual]"]
    B --> B4["Sueldo Base Reactivo: Tarifa x Hora o Fracción (/4, /2, /1)"]
    B --> B5["EnterpriseDatePicker para Fecha de Inicio de Labores"]
    B --> B6["HorarioConfigurator: Calendario Dinámico Semanal por Franjas"]
    B --> B7["AsistenciaGrid: Control Semanal de Asistencia y Horas"]

    C --> C1["Listado de Usuarios del Sistema"]
    C --> C2["RoleSelector con iconos descriptivos"]
    C --> C3["Vinculación Usuario ↔ Empleado"]

    D --> D1["Generación de Liquidaciones por Periodo"]
    D --> D2["Detalles: Bonos y Deducciones"]
    D --> D3["Abonos Parciales con MetodoDesembolsoSelector"]
    D --> D4["Estados: PENDIENTE → PARCIAL → PAGADO"]
```

#### A. Pestaña: Personal
1. **Tarjetas KPI Superiores** con contenedor asistido (`StatsScrollContainer`):
   - Agrupación automática por cargo/disciplina con conteo de empleados por categoría.
   - Al pulsar una tarjeta, la tabla se filtra instantáneamente por dicha categoría.
2. **Formulario Ergonómico de Registro y Edición**:
   - **Distribución de Alto Rendimiento**: El modal aprovecha el ancho completo con una cuadrícula simétrica sin espacios vacíos.
   - **Fila 1 (Identificación y Contacto)**:
     - **Nombre Completo**: Sanitizado en vivo con `formatNombreInput`.
     - **Cédula Ecuatoriana**: Validada mediante algoritmo oficial módulo 10.
     - **Teléfono**: Ubicado al lado derecho de la cédula, con prefijo `+593` y formato automático `99 999 9999`.
   - **Fila 2 (Configuración Contractual y Salarial)**:
     - **Disciplina / Cargo**: Selector enterprise desplegable (`CargoSelector`) con botón rápido `+ Gestionar` directo a catálogos.
     - **Selector Horizontal de Frecuencia de Pago**:
       `[ Por Hora ]  [ Semanal ]  [ Quincenal ]  [ Mensual ]`
       Diseño ergonómico directo de 4 botones integrados sin necesidad de catálogos CRUD intermedios.
     - **Sueldo Base Reactivo ($)**:
       - Si elige **Mensual**: Sueldo del cargo dividido para 1 (`sueldo_base / 1`). Label visual: *"Sueldo Base Mensual ($):"*.
       - Si elige **Quincenal**: Sueldo del cargo dividido para 2 (`sueldo_base / 2`). Label visual: *"Sueldo Base Quincenal ($):"*.
       - Si elige **Semanal**: Sueldo del cargo dividido para 4 (`sueldo_base / 4`). Label visual: *"Sueldo Base Semanal ($):"*.
       - Si elige **Por Hora**: Sueldo del cargo interpretado como tarifa unitaria directa. Label visual: *"Tarifa por Hora ($):"*.
   - **Fila 3 (Fecha de Inicio & Primer Ciclo)**:
     - **Fecha de Inicio de Labores**: Selector enterprise (`EnterpriseDatePicker`) con navegación en español. Define el punto de partida laboral formal del empleado.
     - **Insignia de Primer Ciclo**: A la derecha, muestra el cálculo automático del rango del primer ciclo de nómina según la periodicidad.
3. **Calendario Dinámico de Horario Semanal (`HorarioConfigurator`)**:
   - **Configuración Visual Día a Día**: 7 columnas de Lunes a Domingo con acento temático naranja de marca en cabecera.
   - **Activación Instantánea por Cabecera**: Clic directo en el nombre del día (ej. Martes) para alternar entre día **Laboral** o día de **Descanso**, sin necesidad de botones auxiliares.
   - **Selección Granular de Franjas Horarias**: Lista de bloques de 1 hora (06:00 a 22:00) con checkboxes estilo unificado (`#38bdf8` con icono de tilde grueso `strokeWidth={3}`).
   - **Jornadas Partidas y Pausas**: Permite marcar horarios continuos o jornadas partidas (desmarcando franjas intermedias, por ejemplo para hora de almuerzo).
   - **Métricas Reactivas en Vivo**: Totaliza automáticamente las horas por día y el contador consolidado de **Total horas / semana**.
   - **Persistencia Bidireccional Total**: Al abrir el modal en modo "Editar", el sistema carga y reconstruye las franjas horarias previamente guardadas en BD (`HorarioEmpleado`), preservando fielmente la configuración del trabajador.
4. **Filtros Segmentados**: `Total`, `Activos`, `Inactivos` con contadores dinámicos sincronizados.
5. **Toggle de Estado**: Activación/desactivación con protección visual y bloqueo si el empleado tiene dependencias activas.

#### B. Control de Asistencia Semanal (`AsistenciaGrid`)
El sistema cuenta con un visor y registro de asistencia semanal accesible directamente desde la acción de asistencia de cada colaborador:
1. **Navegación por Semanas**: Selector interactivo de semana (Semana actual, previa y siguiente) con rango de fechas en español.
2. **Validación de Inicio de Relación Laboral**:
   - Si la fecha mostrada en el calendario es anterior a la `Fecha de Inicio de Labores` configurada en el empleado, la columna se bloquea visualmente mostrando el mensaje informativo: *"Sin relación laboral (Previo al inicio laboral)"*.
   - Previene registros de horas accidentales antes de la contratación formal.
3. **Día Actual Destacado ("Hoy")**:
   - La columna correspondiente a la fecha actual se resalta con el borde naranja temático y una insignia distintiva de **"Hoy"**.
4. **Marcaje por Franjas y Horas Extras**:
   - Casillas de verificación interactivas para marcar franjas cumplidas en el turno.
   - Botón interactivo para registrar **Horas Extras** trabajadas en la jornada.
5. **Impacto Directo en Nómina**:
   - En colaboradores con modalidad **Por Hora**, las horas marcadas en el calendario se totalizan de forma síncrona para alimentar la liquidación de nómina proporcional sin cálculos manuales.

#### C. Pestaña: Usuarios & Roles
1. **Listado de Cuentas de Usuario** del sistema con username, rol actual y estado.
2. **Asignación de Rol** mediante el componente `RoleSelector` con iconos descriptivos (`Shield`, `UserCheck`, `KeyRound`, `Clock`).
3. **Vinculación directa** entre cuentas de usuario del sistema y fichas de personal de la academia.
4. **Protección del Superadmin**: El usuario administrador principal (`jscAdmin`) tiene su rol bloqueado e inmutable.

#### D. Pestaña: Nómina & Liquidaciones
1. **Generación de Liquidaciones por Periodo**:
   - El sistema calcula automáticamente el monto base según la modalidad de pago del empleado.
   - **Empleados fijos**: Salario base pactado en su modalidad.
   - **Empleados por hora**: Multiplicación automática de horas registradas en `AsistenciaGrid` por su tarifa horaria.
   - **Tipo de Periodo**: `POR_HORA`, `DIARIO`, `SEMANAL`, `QUINCENAL`, `MENSUAL`.
2. **Detalles de Liquidación**:
   - Conceptos de tipo `INGRESO` (bonos, comisiones).
   - Conceptos de tipo `DEDUCCION` (anticipos, multas, aportes).
   - Cada concepto con descripción y monto.
3. **Sistema de Abonos Parciales**:
   - Si el empleado no recibe el pago completo, se puede registrar un **abono parcial** con:
     - Monto del abono.
     - **Método de desembolso** seleccionado mediante `MetodoDesembolsoSelector` (Efectivo, Transferencia, Cheque, etc. desde el catálogo unificado de métodos de pago que apliquen a nómina).
     - Referencia de pago (para transferencias y cheques).
     - Observación descriptiva.
     - Comprobante de pago (imagen adjunta opcional vía upload).
   - El estado de la liquidación evoluciona automáticamente:
     - **`PENDIENTE`**: Sin pagos registrados.
     - **`PARCIAL`**: Al menos un abono registrado, pero saldo pendiente > 0.
     - **`PAGADO`**: Saldo pendiente = 0 (suma de abonos ≥ total).
4. **Historial de Abonos**: Vista detallada de todos los abonos realizados a una liquidación con fecha, monto, método y referencia.

---

### Parámetros de RR.HH. & Catálogos Operativos

Este módulo centraliza la configuración de perfiles profesionales y métodos de pago:

```mermaid
graph TD
    A["Parámetros de RR.HH."] --> B["Catálogo de Disciplinas & Cargos"]
    A --> C["Catálogo de Métodos de Pago"]

    B --> B1["Tarjetas KPI Superiores Dinámicas"]
    B --> B2["Filtros Segmentados: Total, Activos, Inactivos, Asignados, No Asignados"]
    B --> B3["Píldora de Personal Asignado con Modal y Buscador en Vivo"]
    B --> B4["Toggle Switch con Protección de Desactivación"]

    C --> C1["Ámbitos: POS y/o Nómina"]
    C --> C2["Requisitos: Comprobante, Imagen, Referencia"]
    C --> C3["Indicador de Cálculo de Vuelto"]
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

#### B. Catálogo de Métodos de Pago (Unificado POS & Nómina)
1. **Gestión Centralizada**: Un único catálogo de métodos de pago compartido entre el Punto de Venta (POS) y el módulo de Nómina.
2. **Ámbitos de Aplicación**:
   - `aplica_pos`: El método estará disponible en la pantalla de cobro del POS.
   - `aplica_nomina`: El método estará disponible en el selector de desembolso de liquidaciones y abonos.
3. **Requisitos Operativos Configurables**:
   - `requiere_comprobante`: Exige adjuntar un comprobante al usar este método.
   - `requiere_imagen`: Exige subir una imagen del comprobante.
   - `requiere_referencia`: Exige ingresar un número de referencia bancaria.
   - `calcula_vuelto`: Habilita el cálculo automático de vuelto (solo para Efectivo).
4. **Inicialización Automática**: Al iniciar el sistema por primera vez, se crean automáticamente los métodos por defecto: *Efectivo*, *Transferencia Bancaria*, *Cheque Corporativo* y *Tarjeta de Débito/Crédito*.

---

### Auditoría del Sistema & Cajas
- **Logs de Auditoría**: Registro de accesos, navegación entre módulos, creación de registros, modificaciones, ventas y cancelaciones. El visor de auditoría (`AuditoriaModal`) permite filtrar por módulo, nivel y usuario.
- **Rastreo Automático de Navegación**: El componente `NavigationTracker` registra silenciosamente cada vez que un usuario cambia de módulo, generando un log de auditoría con la ruta y el nombre del módulo visitado.
- **Arqueos de Caja**: Apertura y cierre de turnos con balance esperado vs. real.

---

## 4. Buscador Global Inteligente

La barra superior incluye un **buscador global** (`TopbarSearch`) que permite:
- **Navegación Rápida a Módulos**: Escribe el nombre de cualquier módulo (Dashboard, POS, Clientes, etc.) y pulsa Enter para ir directamente.
- **Acciones Rápidas**: Accesos directos a acciones frecuentes como "Nuevo Cliente", "Nueva Venta", "Registrar Empleado", etc.
- **Filtro Predictivo**: El buscador filtra las opciones en tiempo real mientras se escribe.
- **Cierre Automático**: Se cierra al hacer clic fuera del área de búsqueda (`useClickOutside`).
- **Categorización Visual**: Las opciones se agrupan en categorías `MÓDULO` y `ACCIÓN RÁPIDA` con iconos descriptivos.

---

## 5. Centro de Notificaciones

El componente **`NotificationCenter`** en la barra superior proporciona:
- **Alertas de Usuarios Pendientes**: Notificación visual cuando un nuevo usuario se registra y necesita aprobación de rol.
- **Navegación Directa**: Al pulsar una notificación, redirige al módulo y pestaña correspondiente (ej. pestaña Usuarios del módulo Empleados).
- **Indicador Visual**: Campanita con contador numérico de notificaciones pendientes.

---

## 6. Estándares de Interfaz y Usabilidad (UX)

* **Zero Page Scroll**:
  - La aplicación está diseñada para encajar en el alto del viewport.
  - Topbar, Buscador, Pestañas, Paginador y Footer siempre están fijos y visibles.
  - Solo el contenido de la tabla se desplaza internamente si excede las 10 filas.
* **Paginación Estándar de 10 Filas**:
  - Todas las listas se presentan en bloques de **10 registros por página** para máxima legibilidad y rapidez de navegación.
* **Búsqueda Predictiva Instantánea**:
  - El buscador de cada módulo filtra estrictamente por la **columna principal (Nombre)**, evitando falsos positivos por palabras coincidentes en las descripciones.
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
* **Spinner Orbital de Carga (`TableSpinnerLoader`)**:
  - Indicador animado con anillos concéntricos y efecto glow que reemplaza el contenido de las tablas mientras se cargan los datos del servidor.
* **Calendario Enterprise en Español (`EnterpriseDatePicker`)**:
  - Selector de fecha con calendario desplegable en español, navegación por mes/año, restricciones de rango (`minDate`, `maxDate`) y posicionamiento automático vía portal React.
* **Selector de Desembolso (`MetodoDesembolsoSelector`)**:
  - Selector avanzado con búsqueda predictiva, indicadores visuales de requisitos (comprobante, imagen, referencia) y filtro automático de métodos que aplican a nómina.
* **Caché en Memoria para Transiciones Instantáneas**:
  - Los datos consultados se almacenan temporalmente en memoria para evitar parpadeos de carga en navegaciones consecutivas entre pestañas y filtros.
* **Calendario Dinámico Semanal (`HorarioConfigurator`)**:
  - Matriz interactiva de 7 días (Lunes a Domingo) con cabeceras de activación instantánea, franjas horarias granulares de 1 hora y recálculo reactivo de horas por día y semana, con sincronización de estado y persistencia integral al editar.
* **Control de Asistencia Semanal (`AsistenciaGrid`)**:
  - Cuadrícula de control semanal con navegación fluida, resalte de columna actual (`.today`), bloqueo inteligente para días previos a la fecha de inicio de labores del personal y marcaje de franjas y horas extras vinculado a liquidación.
* **Menú de Usuario Enterprise (`TopbarUserMenu`)**:
  - Avatar con inicial del usuario, rol activo, acceso directo a auditoría (solo ADMIN/Superadmin) y cierre de sesión con confirmación.

---

## 7. Buenas Prácticas y Reglas de Operación

1. **Evitar Duplicados**: El sistema no permite registrar nombres idénticos (la validación es insensible a mayúsculas/minúsculas y espacios). Aplica también para cédulas, RUC, teléfonos de empresa, correos y direcciones.
2. **Uso de Descripciones Claras**: Redactar descripciones concisas (menores a 100 caracteres) para mantener la limpieza visual de las tablas.
3. **Desactivar en lugar de Eliminar**: Si una disciplina, modalidad o método de pago entra en receso, desactívalo con el switch de **Estado** en lugar de eliminarlo.
4. **Reasignación Previa**: Si requieres eliminar un cargo o modalidad, reasigna primero a los colaboradores asociados a otro registro activo.
5. **Abonos antes de Marcar como Pagado**: Para liquidaciones de nómina, registra los abonos parciales con su método y referencia antes de marcar como pagado completo. El sistema calcula el saldo pendiente automáticamente.
6. **Comprobantes de Pago**: Cuando un método de pago requiere comprobante o imagen, adjúntalo al momento de registrar el abono para mantener la trazabilidad financiera completa.
7. **Revisión de Auditoría**: Consulta periódicamente el módulo de Auditoría para verificar accesos, navegación y operaciones realizadas por cada usuario del sistema.
8. **Apertura y Cierre de Caja**: Siempre abre la caja antes de realizar ventas y ciérrala al finalizar el turno con el arqueo correspondiente.

---

*Desarrollado con excelencia por **JSC JavicSoftCode** © 2026 · Todos los derechos reservados.*
