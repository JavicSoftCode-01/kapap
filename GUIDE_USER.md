# 🥋 KAPAP — Guía Maestra y Manual Operativo del Sistema (GUIDE_USER.md)

Bienvenido a la **Guía Maestra de Usuario** de **KAPAP (POS & ACADEMY)**. Este manual describe a detalle todos los flujos operativos, desde la autenticación inicial y el control de turnos de caja, hasta la facturación rápida en el POS, la gestión automatizada de reembolsos parciales o totales, el historial analítico de facturación en Reportes, la administración de inventario con Kardex, la gestión de personal con asistencias semanales y la liquidación de nóminas.

> **Última Actualización:** Versión Enterprise v1.5.0-enterprise  
> **Organización:** JSC JavicSoftCode

---

## 📋 Índice del Manual

1. [Flujo de Autenticación y Seguridad](#1-flujo-de-autenticación-y-seguridad)
   - [Paso 1: Registro de un Nuevo Usuario](#paso-1-registro-de-un-nuevo-usuario)
   - [Paso 2: Aprobación y Asignación de Roles](#paso-2-aprobación-y-asignación-de-roles)
   - [Paso 3: Inicio de Sesión Seguro](#paso-3-inicio-de-sesión-seguro)
   - [Paso 4: Cierre de Sesión Seguro](#paso-4-cierre-de-sesión-seguro)
   - [Sincronización de Sesión en Tiempo Real](#sincronización-de-sesión-en-tiempo-real)
2. [Estructura de Roles y Matriz de Permisos](#2-estructura-de-roles-y-matriz-de-permisos)
3. [Punto de Venta (POS), Facturación & Devoluciones](#3-punto-de-venta-pos-facturación--devoluciones)
   - [Apertura y Control de Turnos de Caja](#apertura-y-control-de-turnos-de-caja)
   - [Cobro Rápido y Reglas de Venta](#cobro-rápido-y-reglas-de-venta)
   - [Impresión de Comprobantes Térmicos (80mm) y Digitales](#impresión-de-comprobantes-térmicos-80mm-y-digitales)
   - [Gestión de Devoluciones y Reembolsos en el POS](#gestión-de-devoluciones-y-reembolsos-en-el-pos)
   - [Automatización del Ticket Actualizado](#automatización-del-ticket-actualizado)
4. [Módulo de Reportes & Auditoría Contable](#4-módulo-de-reportes--auditoría-contable)
   - [Pestaña: Historial de Facturación](#pestaña-historial-de-facturación)
   - [Pestaña: Auditoría de Reembolsos y Devoluciones](#pestaña-auditoría-de-reembolsos-y-devoluciones)
   - [Consolidación Contable de Reembolsos por Lote](#consolidación-contable-de-reembolsos-por-lote)
5. [Gestión de Clientes, Membresías & Servicios](#5-gestión-de-clientes-membresías--servicios)
   - [Clientes & Validación de Identidad](#clientes--validación-de-identidad)
   - [Servicios, Planes & Control de Aforo](#servicios-planes--control-de-aforo)
6. [Inventario, Kardex Híbrido & Mermas](#6-inventario-kardex-híbrido--mermas)
   - [Catálogos de Categorías y Presentaciones](#catálogos-de-categorías-y-presentaciones)
   - [Precios Multinivel (P1 - P4) en Centavos](#precios-multinivel-p1---p4-en-centavos)
   - [Movimientos de Kardex y Control de Pérdidas](#movimientos-de-kardex-y-control-de-pérdidas)
7. [RR.HH., Personal, Asistencias & Nómina](#7-rrhh-personal-asistencias--nómina)
   - [Ficha de Empleado y Configuración de Horario](#ficha-de-empleado-y-configuración-de-horario)
   - [Control de Asistencia Semanal por Franjas](#control-de-asistencia-semanal-por-franjas)
   - [Liquidaciones de Nómina con Abonos Parciales](#liquidaciones-de-nómina-con-abonos-parciales)
8. [Parámetros de RR.HH. & Métodos de Pago](#8-parámetros-de-rrhh--métodos-de-pago)
9. [Estándares de Interfaz y Buenas Prácticas](#9-estándares-de-interfaz-y-buenas-prácticas)

---

## 1. Flujo de Autenticación y Seguridad

El sistema KAPAP opera bajo un protocolo estricto de **Aprobación Administrativa Obligatoria**, garantizando que ninguna cuenta recién registrada pueda operar el punto de venta, consultar nóminas o alterar registros sin autorización previa del Administrador.

```mermaid
sequenceDiagram
    autonumber
    actor U as Nuevo Usuario
    participant R as Pantalla Registro
    actor A as Superadministrador / Admin
    participant N as Centro de Notificaciones
    participant E as Panel RR.HH. / Roles
    participant L as Pantalla Login
    participant S as AuthSessionSync

    U->>R: Completa Usuario y Contraseña
    R->>R: Validación estricta y enmascaramiento nativo
    R-->>A: Registro guardado (Rol: PENDIENTE)
    A->>N: Alerta en vivo en la campanita
    A->>E: Selecciona usuario y asigna Rol operativo
    U->>L: Inicia sesión con credenciales aprobadas
    L-->>U: Redirección instantánea al Dashboard
    S->>S: Sincronización periódica de rol y token
```

### Paso 1: Registro de un Nuevo Usuario
1. En la pantalla de bienvenida, selecciona la pestaña **"Registrarse"**.
2. **Nombre de Usuario**: Debe tener entre **3 y 20 caracteres** alfanuméricos (`a-z`, `A-Z`, `0-9`, `.`, `_`). El sistema filtra espacios y caracteres extraños en tiempo real.
3. **Contraseña**: Longitud de **8 a 20 caracteres**, requiriendo al menos una letra mayúscula, una minúscula y un número. La barra interactiva indica la fortaleza de la clave.
4. Al pulsar **"Crear Cuenta & Acceder"**, el usuario queda registrado con el rol inicial **`PENDIENTE`** y una notificación toast le informa que su solicitud requiere aprobación del Administrador.

### Paso 2: Aprobación y Asignación de Roles
1. El Administrador en sesión activa recibe una notificación en el **Centro de Notificaciones** superior.
2. Al pulsar la alerta, el sistema lo conduce directamente a la pestaña **Usuarios & Roles** del módulo de Personal.
3. Mediante el componente **`RoleSelector`**, el Administrador asigna uno de los roles autorizados:
   - `ADMIN`: Control total administrativo, financiero, auditoría y catálogos.
   - `INSTRUCTOR`: Consulta de clases, miembros y registro de asistencia.
   - `CAJERO`: Apertura de turnos, facturación en POS y reembolsos.
   - `RECEPCION`: Registro de clientes, membresías y venta de mostrador.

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

## 2. Estructura de Roles y Matriz de Permisos

| Módulo / Función | ADMIN / Superadmin | INSTRUCTOR | CAJERO | RECEPCION | PENDIENTE |
|---|:---:|:---:|:---:|:---:|:---:|
| **Dashboard & Métricas** | ✅ Total | 👁️ Parcial | 👁️ Turno | 👁️ Aforo | 🚫 Bloqueado |
| **Punto de Venta (POS)** | ✅ Total | ❌ | ✅ Total | 👁️ Cobro básico | 🚫 Bloqueado |
| **Devoluciones & Reembolsos** | ✅ Total | ❌ | ✅ Autorizado | ❌ | 🚫 Bloqueado |
| **Reportes & Facturación** | ✅ Total | ❌ | 👁️ Turno | ❌ | 🚫 Bloqueado |
| **Clientes & Membresías** | ✅ Total | 👁️ Consulta | 👁️ Consulta | ✅ Total | 🚫 Bloqueado |
| **Servicios, Planes & Aforos** | ✅ Total | 👁️ Consulta | 👁️ Consulta | 👁️ Consulta | 🚫 Bloqueado |
| **Inventario & Kardex** | ✅ Total | 👁️ Stock | 👁️ Stock | 👁️ Stock | 🚫 Bloqueado |
| **Proveedores & Marcas** | ✅ Total | ❌ | ❌ | 👁️ Consulta | 🚫 Bloqueado |
| **Personal & Asistencias** | ✅ Total | ⏱️ Asistencias | ❌ | ❌ | 🚫 Bloqueado |
| **Nómina & Liquidaciones** | ✅ Total | ❌ | ❌ | ❌ | 🚫 Bloqueado |
| **Parámetros & Métodos de Pago** | ✅ Total | ❌ | ❌ | 👁️ Consulta | 🚫 Bloqueado |
| **Auditoría del Sistema** | ✅ Total | ❌ | ❌ | ❌ | 🚫 Bloqueado |

---

## 3. Punto de Venta (POS), Facturación & Devoluciones

El Punto de Venta (POS) centraliza la venta de mostrador de equipamiento, suplementos, indumentaria deportiva e inscripciones a planes de combate.

### Apertura y Control de Turnos de Caja
* **Apertura de Caja**: Antes de efectuar transacciones, el cajero debe aperturar el turno ingresando el fondo de caja inicial (ej. `$100.00`). La insignia `CajaStatusBadge` indicará visualmente el estado abierto.
* **Cierre de Caja**: Al culminar el turno, se registra el arqueo comparando el saldo registrado por ventas versus el dinero físico en gaveta.

### Cobro Rápido y Reglas de Venta
1. **Catálogo Unificado de Artículos**: Barra de búsqueda predictiva y filtros de categoría (`TODOS`, `PRODUCTOS`, `PLANES`).
2. **Regla de Negocio de Membresías**:
   - Para productos físicos se permite la venta a **Consumidor Final**.
   - Para membresías y planes de entrenamiento es **estrictamente obligatorio** asociar a un cliente registrado (seleccionable con `ClientSelector`). El sistema bloquea automáticamente la venta de membresías a Consumidor Final.
3. **Múltiples Métodos de Pago**: Efectivo, Transferencias, Tarjetas o Cheques.
   - En pagos en efectivo, el sistema calcula en tiempo real el **vuelto exacto**.
   - En transferencias bancarias, permite subir el archivo de comprobante digital y digitar el número de referencia.
4. **Protección de Idempotencia**: El botón de cobro está blindado contra doble clic mediante una clave irrepetible (`x-idempotency-key`). Si el cajero presiona dos veces rápidamente o la red fluctúa, el backend descarta la segunda petición evitando duplicar la venta o distorsionar el stock.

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

## 4. Módulo de Reportes & Auditoría Contable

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

## 5. Gestión de Clientes, Membresías & Servicios

### Clientes & Validación de Identidad
* Formulario de registro con validación obligatoria de cédula ecuatoriana (algoritmo módulo 10).
* Teléfono formateado automáticamente con estándar nacional `+593 9X XXX XXXX`.
* Historial de membresías activas, vencidas o en mora.

### Servicios, Planes & Control de Aforo
* Creación de disciplinas de combate (Kapap, Krav Maga, Boxeo, BJJ, Kickboxing) o fitness.
* Configuración de planes por ciclo de suscripción (Mensual, Trimestral, Semestral, Anual) con matrícula opcional.
* Definición de aforos y cupos máximos por clase y horario.

---

## 6. Inventario, Kardex Híbrido & Mermas

### Catálogos de Categorías y Presentaciones
* Clasificación de inventario mediante catálogos independientes de **Categorías** (Equipamiento, Suplementación, Indumentaria) y **Presentaciones** (Unidad, Frasco 500g, Par de Guantes).

### Precios Multinivel (P1 - P4) en Centavos
* Los precios se almacenan en centavos enteros para eliminar errores de redondeo financiero.
* Soporte para 4 escalas de precio:
  - `P1: Mostrador / PVP Estándar`
  - `P2: Mayorista / Promoción`
  - `P3: Alumnos y Afiliados`
  - `P4: Instructores y Personal`
* En el formulario de producto, el sistema calcula de forma reactiva el margen de ganancia en dólares y el porcentaje de rentabilidad sobre el costo de adquisición.

### Movimientos de Kardex y Control de Pérdidas
Trazabilidad inmutable de inventario:
* `+ ENTRADA`: Compras a proveedores o ingreso inicial.
* `- SALIDA_VENTA`: Descuento automático generado por facturación en POS.
* `+ ENTRADA_DEVOLUCION`: Reintegro de existencias tras una devolución en estado bueno.
* `- AJUSTE_MERMA`: Salida justificada por productos rotos, vencidos o devueltos dañados. Descuenta el stock físico reflejando la pérdida contable sin generar ingresos.

---

## 7. RR.HH., Personal, Asistencias & Nómina

### Ficha de Empleado y Configuración de Horario
* Ficha de colaborador con cédula, cargo/disciplina, fecha de inicio de labores y modalidad de pago (`POR_HORA`, `SEMANAL`, `QUINCENAL`, `MENSUAL`).
* **`HorarioConfigurator`**: Calendario interactivo de 7 días (Lunes a Domingo) para programar las franjas horarias laborales con soporte para jornadas continuas o partidas.

### Control de Asistencia Semanal por Franjas
* **`AsistenciaGrid`**: Cuadrícula de asistencia semanal interactiva.
* Bloqueo inteligente que impide marcar asistencias en fechas anteriores al ingreso formal del trabajador.
* Marcaje por bloques horarios y adición justificada de horas suplementarias / extras.

### Liquidaciones de Nómina con Abonos Parciales
* Generación automatizada de liquidaciones salariales en base al periodo y modalidad contractual.
* Registro de bonificaciones extraordinarias y deducciones.
* **Abonos Parciales**: Permite cancelar la liquidación mediante pagos parciales sucesivos (`PENDIENTE` → `PARCIAL` → `PAGADO`), registrando el método de desembolso, referencia bancaria y comprobante digital.

---

## 8. Parámetros de RR.HH. & Métodos de Pago

* **Catálogo de Disciplinas y Cargos**: Registro de roles operativos con sueldo base de referencia y conteo dinámico de personal asignado (`PersonalAsignadoBadge`).
* **Catálogo Unificado de Métodos de Pago**:
  - Define qué métodos están autorizados para ventas en POS (`aplica_pos`) y cuáles para pagos de nómina y desembolsos (`aplica_nomina` / `permite_desembolso`).
  - Configuración de requisitos obligatorios: comprobante, imagen de depósito, número de referencia o cálculo de vuelto.

---

## 9. Estándares de Interfaz y Buenas Prácticas

1. **Zero Page Scroll**: Todas las pantallas administrativas y tablas se encuentran autocontenidas dentro del viewport vertical sin barras de desplazamiento de página completa.
2. **Paginación Uniforme**: Listados organizados en bloques exactos de 10 filas por página con selector numérico dinámico.
3. **Búsqueda Predictiva**: Búsqueda instantánea en servidor sin distorsión por campos secundarios.
4. **Protección Anti Cierre Accidental**: Los modales de formulario y confirmación no se cierran al hacer clic en el fondo oscuro, salvaguardando la información que el usuario está digitando.
5. **Formateo Telefónico Oficial**: Presentación homogénea de números de teléfono celular y fijos: `+593 9X XXX XXXX`.
6. **No Duplicidad de Pagos ni Devoluciones**: Siempre esperar la confirmación de la pantalla. Gracias al protocolo de idempotencia, el sistema protege las operaciones financieras contra doble cobro o desajuste de caja.

---

*Manual operativo desarrollado con excelencia técnica por **JSC JavicSoftCode** © 2026 · Todos los derechos reservados.*
