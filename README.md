# 🥋 KAPAP (POS & ACADEMY) — Documentación Técnica del Proyecto

> **Estado del Proyecto:** 🟢 En Producción / Desarrollo Activo  
> **Organización:** JSC JavicSoftCode  
> **Versión Actual:** v1.8.0-enterprise

Sistema de gestión empresarial integral diseñado para academias de artes marciales, centros de combate táctico y clubes de fitness. Integra punto de venta en tiempo real (POS) con generación de tickets térmicos oficiales de 80mm y PDF digital, gestión completa de devoluciones y reembolsos con protección de idempotencia y consolidación de auditoría contable, módulo dedicado de Reportes e Historial de Facturación, control de clientes y membresías con canal de venta exclusivo en POS y aforo dinámico por concurrencia real (`COUNT(DISTINCT cliente_id)`), inventario sincronizado con Kardex inmutable y control de mermas, gestión comercial de compras, marcas y proveedores, catálogos de categorías y presentaciones dinámicas con unicidad case-insensitive, validaciones empresariales de productos con reglas de margen financiero (P1-P4), configurador de horarios de clase interactivo multidía con validación de días vacíos, visualización de calendario readOnly en POS con filtrado inteligente de días activos, arqueos y turnos de caja con auditoría bancaria dual, fichas de personal con calendario interactivo de horarios semanales y control de asistencia laboral por franjas con validación de jornadas culminadas y horas extras dinámicas, liquidación automatizada de nóminas con abonos parciales, auditoría de eventos con telemetría de navegación, suite de testing automatizado de 7 capas (L1-L7 con 100% de éxito), y catálogo unificado de métodos de pago (POS & Nómina).

---

## 🛠️ 1. Stack Tecnológico

| Capa | Tecnología | Descripción / Rol |
|---|---|---|
| **Backend Runtime** | **Node.js (LTS v20+)** | Entorno de ejecución en servidor de alto rendimiento |
| **Backend Framework** | **Express 5 + TypeScript** | Servidor HTTP RESTful estructurado con tipado estático estricto |
| **ORM / Base de Datos** | **Prisma v7 + PostgreSQL (`@prisma/adapter-pg` + `pg`)** | Modelado relacional sobre PostgreSQL con pool de conexiones nativo `pg` |
| **Idempotencia & Concurrencia** | **Custom Idempotency Store (`requireIdempotency`)** | Control estricto anti doble-registro para cobros y reembolsos concurrentes |
| **Seguridad HTTP** | **Helmet + Rate Limiting** | Cabeceras HTTP seguras, política CORS restringida y limitación de 20k peticiones/min |
| **Validación de Esquemas** | **Zod / Custom Validators** | Validación estricta, sanitización de payloads y algoritmo módulo 10 de cédulas ecuatorianas |
| **Seguridad & Tokens** | **JWT (`jsonwebtoken`) + Bcrypt** | Autenticación criptográfica con expiración controlada y hash salteado de contraseñas |
| **Anti-Inyección SQL** | **Custom Middleware (`antiSqlInjection`)** | Inspección en tiempo real de payloads contra vectores de inyección SQL |
| **Frontend Framework** | **React 19 + TypeScript + Vite 8** | SPA reactiva con arquitectura orientada a características (`features/`) y code-splitting vía `React.lazy` |
| **Gestión de Estado** | **Zustand + TanStack React Query** | Estado global atómico para autenticación/sesiones y gestión de caché asíncrona |
| **Enrutamiento** | **React Router DOM v7** | Enrutamiento protegido y ofuscado con hashes criptográficos (`SEC_ROUTES`) |
| **Estilos & UI** | **Vanilla CSS + Design Tokens** | Sistema de diseño dark enterprise personalizado con tokens CSS, resplandores glow y cero dependencias de Tailwind |
| **Iconografía** | **Lucide React** | Iconografía SVG estandarizada y coherente en todos los módulos |
| **Generación PDF & Térmica** | **jsPDF** | Motor de renderizado vectorial de alta precisión para tickets térmicos de 80mm y comprobantes oficiales |
| **Testing Automatizado** | **Node.js Test Runner + tsx** | Suite de 7 capas de ingeniería con 117+ pruebas unitarias, modulares, de integración y E2E |

---

## 🏗️ 2. Arquitectura de Software Implementada

### Diagrama de Arquitectura Multicapa (N-Tier Enterprise)

```mermaid
flowchart TB
    subgraph CLIENT["🖥️ Capa de Presentación (Frontend SPA — React 18 + TS)"]
        UI["🎨 Vistas & Formularios\n(POS, Inventario, Nómina, Clientes)"]
        ROUTER["🛡️ React Router DOM v6\n(Hashes SEC_ROUTES + Route Guards)"]
        STORE["⚡ Estado Global Zustand\n(authStore + Sesión en Memoria)"]
        VALIDATORS["📐 Formatters & Validadores en Tiempo Real\n(Algoritmo Módulo 10, Precios P1-P4)"]
    end

    subgraph GATEWAY["🔐 Capa de Seguridad & Transporte HTTP"]
        CORS["🌐 CORS Restringido + Helmet Security"]
        RATELIMIT["⏱️ Rate Limiting (20k req/min)"]
        IDEMP["🔑 Idempotency Store (x-idempotency-key)"]
        SQLI["🛡️ Middleware Anti-SQL Injection"]
        AUTH_MID["🎫 Middleware JWT (Bearer Verification)"]
    end

    subgraph BACKEND["⚙️ Capa de Negocio & Controladores (Express + TS)"]
        ROUTES["🔀 22 Enrutadores RESTful"]
        CTRLS["🧠 22 Controladores Transaccionales\n(Ventas, Nómina, Kardex, Servicios)"]
        BIZ_RULES["⚖️ Motor de Reglas de Negocio\n• Cupos por Alumno Único (Set<cliente_id>)\n• Jornadas Culminadas en Asistencia\n• Márgenes P1-P4 (15%-125%)"]
    end

    subgraph DATA["💾 Capa de Persistencia & Almacenamiento"]
        PRISMA["💎 Prisma ORM v7\n(Transacciones Atómicas $transaction)"]
        DB[("🗄️ Base de Datos Relacional\nSQLite (Dev) / PostgreSQL (Prod)\n26 Modelos Normalizados")]
        KARDEX[("📦 Kardex Inmutable\n(Entradas, Ventas, Mermas, Devoluciones)")]
    end

    UI --> ROUTER
    ROUTER --> STORE
    UI --> VALIDATORS
    STORE -->|HTTP / JSON + Bearer| CORS
    CORS --> RATELIMIT
    RATELIMIT --> IDEMP
    IDEMP --> SQLI
    SQLI --> AUTH_MID
    AUTH_MID --> ROUTES
    ROUTES --> CTRLS
    CTRLS --> BIZ_RULES
    BIZ_RULES --> PRISMA
    PRISMA --> DB
    PRISMA --> KARDEX
```

### Diagrama de Casos de Uso del Sistema (UML Use Case Diagram)

Representación formal de actores del sistema (muñequitos de rol) y casos de uso estructurados dentro del límite del software KAPAP, con relaciones de asociación, inclusión (`<<include>>`) y extensión (`<<extend>>`):

```mermaid
flowchart LR
    %% Actores del Sistema (Representación UML)
    subgraph ACTORES ["👥 Actores del Sistema"]
        direction TB
        ADMIN["👨‍💼<br/><b>Administrador</b><br/>(Superadmin)"]
        CAJERO["🧑‍💼<br/><b>Cajero</b><br/>(Operador POS)"]
        INSTRUCTOR["🥋<br/><b>Instructor</b><br/>(Coach / Docente)"]
        ALUMNO["🥋<br/><b>Alumno / Socio</b><br/>(Cliente)"]
    end

    %% Límite del Sistema Software
    subgraph SISTEMA ["🏢 Límite del Sistema: KAPAP (POS & ACADEMY)"]
        direction TB

        subgraph SEC_AUTH ["🔐 Autenticación & Control de Acceso"]
            UC01(("UC-01: Registrar Cuenta"))
            UC02(("UC-02: Iniciar Sesión"))
            UC03(("UC-03: Asignar Roles & Permisos"))
        end

        subgraph SEC_POS ["🛒 Punto de Venta & Caja"]
            UC04(("UC-04: Aperturar / Cerrar Turno"))
            UC05(("UC-05: Realizar Arqueo Dual"))
            UC06(("UC-06: Cobrar Productos en POS"))
            UC07(("UC-07: Comprar / Renovar Membresía"))
            UC08(("UC-08: Reembolsar Factura"))
            UC09(("UC-09: Emitir Ticket 80mm / PDF"))
        end

        subgraph SEC_INV ["📦 Catálogos & Inventario"]
            UC10(("UC-10: Configurar Marcas, Cat. y Pres."))
            UC11(("UC-11: Gestionar Productos P1-P4"))
            UC12(("UC-12: Auditar Kardex & Mermas"))
        end

        subgraph SEC_ACAD ["🥋 Academia & Horarios"]
            UC13(("UC-13: Configurar Disciplinas & Cupos"))
            UC14(("UC-14: Programar Calendario de Clases"))
            UC15(("UC-15: Consultar Horario ReadOnly"))
        end

        subgraph SEC_RRHH ["💼 Personal & Nómina"]
            UC16(("UC-16: Registrar Asistencia & Extras"))
            UC17(("UC-17: Liquidar Nómina con Abonos"))
            UC18(("UC-18: Consultar Historial y Auditoría"))
        end
    end

    %% Relaciones de Asociación (Actores -> Casos de Uso)
    ADMIN --- UC03
    ADMIN --- UC05
    ADMIN --- UC10
    ADMIN --- UC11
    ADMIN --- UC12
    ADMIN --- UC13
    ADMIN --- UC14
    ADMIN --- UC17
    ADMIN --- UC18

    CAJERO --- UC04
    CAJERO --- UC05
    CAJERO --- UC06
    CAJERO --- UC07
    CAJERO --- UC08
    CAJERO --- UC09
    CAJERO --- UC15

    INSTRUCTOR --- UC15
    INSTRUCTOR --- UC16

    ALUMNO --- UC01
    ALUMNO --- UC02
    ALUMNO --- UC06
    ALUMNO --- UC07

    %% Relaciones de Inclusión y Extensión
    UC06 -.->|<<include>>| UC09
    UC07 -.->|<<include>>| UC09
    UC06 -.->|<<extend>>| UC08
    UC07 -.->|<<extend>>| UC08
```

### Backend N-Tier & Normalización de Datos
1. **Capa de Rutas (`routes/`)**: 22 enrutadores RESTful protegidos por middlewares de autenticación (`auth.middleware.ts`), idempotencia (`idempotency.middleware.ts`), logging (`logger.middleware.ts`) y validación de parámetros.
2. **Capa de Controladores (`controllers/`)**: 22 controladores de lógica de negocio transaccional con `prisma.$transaction`, validaciones de unicidad case-insensitive (`.trim().toLowerCase()`), ordenamiento cronológico reactivo (`orderBy: { fecha_actualizacion: 'desc' }`) y consolidación analítica. Incluye `validateProductoData()` centralizado para validaciones de negocio del catálogo de productos.
3. **Capa de Persistencia (Prisma ORM — 26 Modelos)**: Modelado fuertemente tipado con índices únicos `@unique` en campos clave (`nombre`, `cedula`, `username`), constraint compuesto `@@unique([nombre, presentacion_id])` en Producto y `@@unique([servicio_id, tipo_plan])` en Plan, integridad referencial, soft-delete (`eliminado: Boolean`) y cascada en modelos dependientes (`onDelete: Cascade`).
4. **Capa de Middlewares & Seguridad**:
   - `requireIdempotency`: Previene el doble cobro o doble reembolso generado por rebotes de red o doble clic mediante tokens en cabeceras `x-idempotency-key`.
   - `antiSqlInjection`: Filtrado sintáctico de patrones maliciosos en cuerpo, parámetros y consultas.
   - `requestLogger`: Trazabilidad completa con IP de cliente, timestamp, verbo HTTP, ruta y latencia en milisegundos.
5. **Capa de Utilidades (`utils/`)**: Módulos especializados para zonas horarias (`dateUtils.ts`), manejo global de excepciones (`errorHandler.ts`), formateo telefónico (`phoneValidator.ts`), normalización bancaria y factory CRUD genérico (`crudFactory.ts`).

### Frontend Modular y Feature-First
La interfaz de usuario implementa una separación limpia entre componentes transversales (`src/components/`) y módulos funcionales desacoplados (`src/features/`):

* **Arquitectura por Características (`src/features/`)**:
  - `features/reportes/`: Componentes aislados para `VentasTab`, `DevolucionesTab`, `ReportesHeaderBar` y `ReporteModals`.
  - `features/rrhh-nomina/`: Módulos de `StaffTab`, `RolesTab`, `NominaTab`, `AsistenciaModal`, `EmpleadoModals`, `PagoModals` y `UsuarioModals`.
  - `features/catalogos-rrhh/`: Pestañas y modales para `DisciplinasTab`, `MetodosPagoTab`, `CargoModals` y `MetodoModals`.
  - `features/auth/`: Formularios desacoplados de `LoginForm`, `RegisterForm` y envoltorio `AuthCard`.

* **Sistema de Validación & Formateo (`src/utils/`)**:
  - **`validators.ts`**: Suite completa de validaciones reutilizables incluyendo: `validateUsername`, `validatePassword` (con score de fortaleza), `validateCedulaEcuador` (algoritmo módulo 10), `validateRucCedulaEcuador` (polimorfismo 10/13 dígitos), `validateNombreCompleto`, `validateRazonSocial`, `validateEmailStrict`, `validateDescripcionTextarea`, `validateProductoNombre` (3-40 chars), `validateCodigoBarrasSku` (numérico 8-13 dígitos o alfanumérico 3-30 chars con `-` y `_`), `validateLoteEstructurado` (formato LOTE-2026-A), `validateFechaNoPasada` (>= hoy), `validatePreciosYMargen` (reglas P1-P4 con márgenes 15%-125%) y `containsSqlInjection` (10 patrones regex avanzados).
  - **`formatters.ts`**: Formateo en tiempo real de inputs incluyendo: `formatCurrency` (Intl USD), `formatDate`/`formatDateTime` (locale es-EC), `formatPhone`/`formatPhoneInput` (+593 9X XXX XXXX), `formatNombreInput` (normalización de acentos y caracteres), `formatCedulaInput` (10 dígitos), `formatRucCedulaInput` (13 dígitos), `formatUsernameInput`, `formatRazonSocialInput`, `formatProductoNombreInput`, `formatCodigoBarrasSkuInput` (mayúsculas forzadas + alfanumérico), `formatLoteInput` (mayúsculas forzadas), `formatDescripcionInput` (sanitización de descripciones).

* **Componentes Globales Reutilizables (`src/components/` — 37 componentes)**:
  - **`<ReceiptInvoice />`**: Comprobante unificado de alta fidelidad que visualiza ventas, facturas actualizadas por devolución parcial y auditorías de reembolso con desglose de ítems, cantidades, motivos y totales.
  - **`<DevolucionModal />`**: Modal de alta precisión para reembolsos parciales o totales en el POS, con selección individual/masiva, ajuste numérico de cantidades, motivos dinámicos para membresías y productos, e idempotencia estricta.
  - **`<ClaseHorarioConfigurator />`**: Configurador interactivo de horarios de clase semanal con cuadrícula multidía (4 a 7 días), horas visibles configurables (AM/PM), separador dinámico AM/PM, formato 24h con sufijo, modo `readOnly` para POS (sin controles de configuración), filtrado inteligente de días y horas activos, y validación de días sin horas asignadas.
  - **`<EnterpriseSelect />`**: Selector enterprise con filtro de búsqueda integrado, soporte para opciones deshabilitadas, manejo de placeholder "-- Seleccionar --" y estilos dark theme coherentes.
  - **`<FieldHint />`**: Componente de microguía que muestra mensajes contextuales debajo de cada campo del formulario con iconos de información y estados de error/éxito.
  - **`<EnterpriseDatePicker />`**: Calendario desplegable en español montado en portal con restricciones de rango y navegación ágil por mes/año.
  - **`<HorarioConfigurator />`**: Configurador dinámico semanal de 7 días para horarios laborales de empleados con franjas horarias granulares de 1 hora, soporte para jornadas partidas y cálculo reactivo de horas.
  - **`<AsistenciaGrid />`**: Matriz semanal interactiva de asistencia laboral con control de horas trabajadas, horas extras y bloqueo previo al inicio de labores.
  - **`<ControlCajaModal />`**: Modal de arqueo de caja con auditoría bancaria dual (medios digitales y conteo físico por denominaciones) y consolidación global de descuadres.
  - **`<Table />`**: Tabla enterprise con cabeceras fijas (`sticky headers`), anchos proporcionales estrictos (`Column.width`), alineación configurable y hover luminoso cyan.
  - **`<Pagination />`**: Paginador estándar de 10 filas por página con selector numérico dinámico y etiquetas adaptativas.
  - **`<ActionButtons />`**: Botones estandarizados de Editar y Eliminar con tooltips, iconos proporcionales (tamaño 13) y protección de eventos de fila.
  - **`<Button />`**: Botón con variantes primarias, secundarias y de peligro, spinners de carga automáticos y prevención de deformación SVG.
  - **`<Toggle />`**: Interruptor de estado animado en verde esmeralda (`#10B981`) con glow activo y bloqueo por dependencias activas vinculadas.
  - **`<Modal />`**: Modal enterprise con overlay oscuro que bloquea cierre accidental por clic en fondo, scroll interno y portal mounting.
  - **`<ConfirmDialog />`**: Diálogo de confirmación destructiva con iconos de advertencia y botones de acción/cancelar. Usado extensivamente en: eliminación de horas por día, limpieza de selección, retroceso de días extendidos, y validación de días sin horas.
  - **`<DetailModal />`**: Modal de detalle expandido para visualizar información completa de un registro sin edición.
  - **`<StatsScrollContainer />`**: Contenedor horizontal de tarjetas KPI con máscaras dinámicas de degradado (*fade gradients*) y controles de navegación asistida.
  - **`<ClientSelector />`**: Selector de clientes registrados para asociar a transacciones de membresía en el POS.
  - **`<CajaStatusBadge />`**: Insignia visual de estado de caja (abierta/cerrada) con indicadores de color.
  - **`<Textarea />`**: Campo de texto multilínea enterprise con contador de caracteres dinámico y límite configurable.
  - **`<TableSegmentedFilters />`**: Filtros segmentados tipo "tabs" para alternar vistas dentro de una tabla (ej. TODOS / PRODUCTOS / PLANES).
  - **`<TableSpinnerLoader />`**: Indicador orbital animado con anillos concéntricos y resplandor para estados de consulta asíncrona.
  - **`<EmptyState />`**: Componente de estado vacío con mensaje descriptivo cuando no hay datos disponibles.
  - **`<TopbarSearch />`**: Barra de búsqueda global con comando rápido y resultados filtrados por módulo.
  - **`<TopbarUserMenu />`**: Menú desplegable del usuario con info de sesión, rol y opción de cierre seguro.
  - **`<AuthSessionSync />`**: Supervisión en segundo plano de validez de sesión y sincronización de permisos.
  - **`<NavigationTracker />`**: Registro silencioso de módulos visitados para auditoría.
  - **`<AuditoriaModal />`**: Modal para visualización de logs de auditoría del sistema.
  - **`<Toast />` / `<ToastContext />`**: Sistema de notificaciones flotantes con tipos: success, error, warning, info.

---

## 🔒 3. Arquitectura de Seguridad Implementada

### A. Ofuscación Criptográfica de Rutas (`SEC_ROUTES`)
Para neutralizar la enumeración maliciosa y evitar que identificadores planos viajen en la URL, las rutas internas se encriptan bajo prefijos ofuscados (`src/utils/routeSecurity.ts`):
* `LOGIN`: `/auth/sec_8f92ab01c4d7e/iniciar-sesion`
* `REGISTER`: `/auth/sec_8f92ab01c4d7e/registrarse`
* `DASHBOARD`: `/app/portal_e4b19c8f03a27/dashboard`
* `POS`: `/app/portal_e4b19c8f03a27/punto-venta-pos`
* `REPORTES`: `/app/portal_e4b19c8f03a27/reportes`
* `CLIENTES`: `/app/portal_e4b19c8f03a27/clientes-membresias`
* `SERVICIOS`: `/app/portal_e4b19c8f03a27/servicios-planes`
* `PRODUCTOS`: `/app/portal_e4b19c8f03a27/inventario-kardex`
* `CATEGORIAS`: `/app/portal_e4b19c8f03a27/categorias`
* `PRESENTACIONES`: `/app/portal_e4b19c8f03a27/presentaciones`
* `PROVEEDORES`: `/app/portal_e4b19c8f03a27/proveedores`
* `MARCAS`: `/app/portal_e4b19c8f03a27/marcas`
* `EMPLEADOS`: `/app/portal_e4b19c8f03a27/rrhh-nomina`
* `PARAMETROS_RRHH`: `/app/portal_e4b19c8f03a27/parametros-rrhh`

### B. Control de Concurrencia e Idempotencia
* **Protección Frontend**: Desactivación inmediata del botón de confirmación (`disabled={isSubmitting}`) y aborto de ejecución síncrona si hay una solicitud en vuelo.
* **Cabecera Criptográfica**: Cada cobro o reembolso despacha un token irrepetible `x-idempotency-key: refund_batch_<id>_<timestamp>_<random>`.
* **Detección Backend**: El middleware `requireIdempotency` almacena las claves en memoria durante la ejecución. Si un paquete duplicado llega por latencia o reintento de navegador, el backend responde de inmediato con `409 Conflict (is_duplicate: true)` sin tocar la base de datos ni alterar inventarios ni cajas.

### C. Route Guards & Control de Sesión
* **`ProtectedRouteGuard`**: Redirige al inicio de sesión con reemplazo de historial si no existe token válido.
* **`PublicOnlyRouteGuard`**: Impide que usuarios ya autenticados regresen a las pantallas de login o registro con el botón "Atrás".

### D. Sanitización e Inyección SQL en Frontend
* **`containsSqlInjection()`**: 10 patrones regex avanzados que detectan vectores como UNION SELECT, OR 1=1, benchmark/sleep, xp_cmdshell e information_schema en todos los campos de entrada de texto sensibles (username, contraseña).
* **Formateo Restrictivo**: Cada campo de entrada filtra caracteres no permitidos en tiempo real mediante formatters especializados (`formatProductoNombreInput`, `formatCodigoBarrasSkuInput`, `formatLoteInput`, etc.).

### E. Motor de Validación de Membresías, Renovaciones Anticipadas & Aforo Concurrente
* **Canal Exclusivo de Compra en POS**: Se eliminó cualquier mecanismo de asignación o renovación manual desde el directorio de Clientes. Todas las suscripciones se procesan a través de `POST /api/v1/ventas` en el POS, garantizando arqueo en caja, ticket contable e idempotencia.
* **Aforo por Alumnos Únicos Concurrentes (`COUNT(DISTINCT cliente_id)`)**:
  - Un mismo estudiante que renueva de forma anticipada múltiples meses (ej. Enero, Febrero y Marzo) se desplaza a lo largo del tiempo ocupando **1 solo cupo físico** concurrente en la academia.
  - El backend agrupa las membresías activas mediante `Set<number>` de `cliente_id` únicos:
    $$\text{Cupos Ocupados} = |\text{Set}(\text{cliente\_id})|$$
    $$\text{Cupos Disponibles} = \max(0, \text{Cupo Máximo} - \text{Cupos Ocupados})$$
  - Ejemplo: Con cupo máximo de 50 y un único alumno que compró 3 meses consecutivos, el sistema computa exactamente `1 ocupado` y `49 disponibles` (eliminando falsos cupos ocupados por meses futuros).

```mermaid
flowchart LR
    subgraph COMPRA["🛒 Compra en POS (Mismo Alumno — 3 Meses Pagados)"]
        T1["Pago 1: Mes Enero\n(Plan Mensual + Matrícula)"]
        T2["Pago 2: Mes Febrero\n(Renovación Anticipada)"]
        T3["Pago 3: Mes Marzo\n(Renovación Anticipada)"]
    end

    subgraph TIEMPO["⏳ Línea Temporal Continua (Cronómetro UTC-5)"]
        direction TB
        M1["Enero: 01/01 al 31/01 (En Curso)"]
        M2["Febrero: 01/02 al 28/02 (Encolado)"]
        M3["Marzo: 01/03 al 31/03 (Encolado)"]
        M1 --> M2 --> M3
    end

    subgraph AFORO["👥 Control Físico de Cupo en Cuadrícula"]
        CUPOMAX["Disciplina: Karate\nCupo Máximo: 50 Alumnos"]
        COUNT["Cálculo: COUNT(DISTINCT cliente_id)\nSet de IDs únicos = { #10 } (Tamaño: 1)"]
        RESULT["✅ Ocupados: 1 Alumno\n🟢 Disponibles: 49 Cupos"]
        CUPOMAX --> COUNT --> RESULT
    end

    COMPRA --> TIEMPO
    TIEMPO --> AFORO
```

* **Venta de Múltiples Meses & Renovaciones Anticipadas**:
  - Si un cliente tiene una membresía activa vigente, la nueva suscripción arranca automáticamente en `fecha_inicio = membresia_activa.fecha_fin`.
  - El selector de cantidad (`+` / `-`) en el POS multiplica la duración y persiste un registro integral en `Membresia`.
* **Prevención Inteligente de Choque de Horas**:
  - La verificación de colisiones evalúa únicamente las membresías que operan en el **mismo periodo cronológico**. Las renovaciones encoladas para meses posteriores no colisionan con el periodo actual.
* **Evaluación Perezosa (Lazy Evaluation)**:
  - En cada consulta, `dateUtils.ts` compara `fecha_fin` con el timestamp de Ecuador (`UTC-5`). Si expiró, se transiciona de forma silenciosa e instantánea a `estado: 'VENCIDA'`.
* **Alertas Proactivas de Vencimiento**:
  - Notificaciones automáticas a través de `GET /api/v1/notificaciones/alertas-membresias` para membresías que vencen en $\le 48$ horas.

### F. Módulo Avanzado de Arqueo de Caja con Auditoría Bancaria Dual
* **Endpoint de Estado de Caja (`GET /api/v1/cajas/estado-actual`)**: Agrupa en tiempo real todas las transacciones vinculadas a la caja por cada `MetodoPago`, calculando volumen (número de transacciones) y monto monetario esperado.
* **Auditoría Dual (Física y Bancaria)**:
  - **Medios Digitales**: Conciliación contra extractos bancarios móviles activando un toggle por entidad con cálculo reactivo de discrepancias.
  - **Efectivo Físico**: Cuadrícula de conteo por denominación (1¢ a $1 en monedas, $1 a $100 en billetes) con cálculo instantáneo de valor facial y descuadre de gaveta.
* **Consolidación y Respaldo Inmutable**: Panel de control global que totaliza faltantes/sobrantes y registra la auditoría detallada en `MovimientoCaja` al emitir el cierre de turno.

### G. Control de Aforo por Disciplina
* **Cupo Máximo en Entidad Servicio**: El aforo se define a nivel de disciplina (`Servicio.cupo_maximo`, rango 0-200 alumnos) y se propaga automáticamente a cada franja horaria al guardar el calendario.
* **Validación en Tiempo Real en POS**: Al seleccionar una franja horaria para inscripción, el sistema consulta membresías activas no vencidas y calcula cupos ocupados vs. disponibles.
* **Blindaje Backend (HTTP 409)**: El servidor rechaza inscripciones que exceden el aforo con código `409 Conflict`.

### H. Control de Asistencia Laboral & Validación de Jornadas Culminadas en Nómina
* **Regla Antierror de Jornadas Futuras**:
  - Días futuros (`dateIso > nowIso`) dentro del ciclo laboral de pago **NO se computan como falta ni descuentan sueldo**.
  - Turnos asignados para el día de hoy cuya hora de salida no ha llegado (`horaActual < horaSalida`) permanecen en estado pendiente y no aplican penalizaciones.
  - Únicamente las jornadas que han culminado efectivamente (`horaActual >= horaSalida`) sin registro de marcaje se procesan como ausencias injustificadas o retrasos.
* **Horas Extras Dinámicas**:
  - Registro flexible de horas suplementarias desde el modal de asistencia semanal (`AsistenciaGrid`), reflejándose automáticamente en el modal de liquidación de nómina con su recargo legal (factor 1.5x).

---

## 📁 4. Estructura del Código

```
kapap/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma              # 26 Modelos relacionales normalizados (PostgreSQL)
│   │   ├── migrations/                # Historial de migraciones Prisma
│   │   ├── seed.ts                    # Seed mínimo (solo usuario admin jscAdmin)
│   │   └── seed_realistic_production.ts # Seeder demo realista completo (26 tablas)
│   ├── prisma.config.ts               # Configuración de Prisma v7
│   ├── src/
│   │   ├── index.ts                   # Servidor Express, CORS, Helmet y Rate Limiting
│   │   ├── db.ts                      # Instancia PrismaClient con @prisma/adapter-pg y pool pg
│   │   ├── controllers/               # 22 Controladores de lógica de negocio
│   │   │   ├── auditoria.controller.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── cajas.controller.ts
│   │   │   ├── cargos.controller.ts
│   │   │   ├── categorias.controller.ts   # Unicidad case-insensitive
│   │   │   ├── clientes.controller.ts
│   │   │   ├── devoluciones.controller.ts # Reembolsos atómicos y consolidación contable
│   │   │   ├── empleados.controller.ts
│   │   │   ├── kardex.controller.ts
│   │   │   ├── marcas.controller.ts       # Unicidad case-insensitive
│   │   │   ├── metodospago.controller.ts
│   │   │   ├── modalidadesPago.controller.ts
│   │   │   ├── nomina.controller.ts       # Horas extras dinámicas y validación de turnos
│   │   │   ├── notificaciones.controller.ts # Alertas de vencimiento de membresías
│   │   │   ├── presentaciones.controller.ts # Unicidad case-insensitive
│   │   │   ├── productos.controller.ts    # validateProductoData() + Kardex atómico
│   │   │   ├── proveedores.controller.ts
│   │   │   ├── reportes.controller.ts     # Métricas y resúmenes analíticos
│   │   │   ├── servicios.controller.ts    # Disciplinas, planes, horarios y cupos por alumno único
│   │   │   ├── telemetry.controller.ts
│   │   │   ├── upload.controller.ts
│   │   │   └── ventas.controller.ts       # POS, facturación atómica y stock
│   │   ├── middlewares/
│   │   │   ├── antiSqlInjection.middleware.ts
│   │   │   ├── auth.middleware.ts
│   │   │   ├── idempotency.middleware.ts  # Control de idempotencia anti-duplicados
│   │   │   └── logger.middleware.ts
│   │   ├── routes/                    # 22 Enrutadores de la API REST
│   │   ├── test/                      # Suite de 7 Capas de Testing Automatizado
│   │   │   ├── l1-unit/               # L1: Pruebas unitarias de algoritmos y reglas de negocio
│   │   │   ├── l2-module/             # L2: Pruebas modulares y subsistemas aislados
│   │   │   ├── l3-integration/        # L3: Pruebas de integración transaccional y Prisma
│   │   │   ├── l4-contract/           # L4: Pruebas de contratos de esquemas y DTOs
│   │   │   ├── l5-system/             # L5: Pruebas de sistema E2E (Ventas POS a Kardex)
│   │   │   ├── l6-performance/        # L6: Benchmarks de latencia y protección Anti-N+1
│   │   │   ├── l7-smoke/              # L7: Pruebas de aceptación y smoke test de API
│   │   │   └── test_front/            # Suite L1-L7 dedicada a integración Frontend
│   │   └── utils/                     # Manejo de errores, fechas, validadores y seguridad
│   │       ├── catchAsync.ts          # Wrapper de excepciones asíncronas
│   │       ├── crudFactory.ts         # Factory genérico para operaciones CRUD
│   │       ├── dateUtils.ts           # Utilidades de zona horaria y calendario UTC-5
│   │       ├── errorHandler.ts        # Manejo global de errores Express
│   │       └── phoneValidator.ts      # Formateo y validación telefónica
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx                   # Punto de entrada React
│   │   ├── App.tsx                    # Enrutador central con lazy loading y Route Guards
│   │   ├── index.css                  # Design tokens, variables dark y resets
│   │   ├── components/                # 37 Componentes transversales reutilizables
│   │   │   ├── ActionButtons.tsx
│   │   │   ├── AsistenciaGrid.tsx     # Matriz semanal de asistencia laboral
│   │   │   ├── AuditoriaModal.tsx     # Modal de logs de auditoría
│   │   │   ├── AuthSessionSync.tsx    # Sincronización de sesión en tiempo real
│   │   │   ├── Button.tsx
│   │   │   ├── CajaStatusBadge.tsx    # Insignia de estado de caja
│   │   │   ├── CargoSelector.tsx      # Selector de cargos laborales
│   │   │   ├── ClaseHorarioConfigurator.tsx  # Calendario interactivo de clases (config + readOnly)
│   │   │   ├── ClientSelector.tsx     # Selector de clientes para POS
│   │   │   ├── ConfirmDialog.tsx      # Confirmación de acciones destructivas
│   │   │   ├── ControlCajaModal.tsx   # Arqueo de caja con auditoría dual
│   │   │   ├── DetailModal.tsx        # Modal de detalle expandido
│   │   │   ├── DevolucionModal.tsx    # Modal interactivo de devoluciones POS
│   │   │   ├── EmptyState.tsx         # Estado vacío de tablas/listas
│   │   │   ├── EnterpriseDatePicker.tsx
│   │   │   ├── EnterpriseSelect.tsx   # Selector con filtro de búsqueda enterprise
│   │   │   ├── FieldHint.tsx          # Microguías contextuales por campo
│   │   │   ├── FrecuenciaCicloSelector.tsx  # Selector de frecuencia de pago
│   │   │   ├── HorarioConfigurator.tsx     # Configurador de horarios laborales
│   │   │   ├── MetodoDesembolsoSelector.tsx # Selector de métodos de desembolso
│   │   │   ├── Modal.tsx
│   │   │   ├── NavigationTracker.tsx  # Telemetría de navegación
│   │   │   ├── Pagination.tsx
│   │   │   ├── PersonalAsignadoBadge.tsx   # Badge de personal asignado
│   │   │   ├── PersonalAsignadoModal.tsx   # Modal de asignación de personal
│   │   │   ├── ReceiptInvoice.tsx     # Comprobante unificado de venta y reembolso
│   │   │   ├── RoleSelector.tsx       # Selector de roles de usuario
│   │   │   ├── StatsScrollContainer.tsx
│   │   │   ├── Table.tsx
│   │   │   ├── TableSegmentedFilters.tsx
│   │   │   ├── TableSpinnerLoader.tsx
│   │   │   ├── Textarea.tsx
│   │   │   ├── Toast.tsx / ToastContext.tsx # Sistema de notificaciones
│   │   │   ├── Toggle.tsx
│   │   │   ├── TopbarSearch.tsx
│   │   │   ├── TopbarUserMenu.tsx
│   │   │   └── styles/               # CSS específico de componentes
│   │   ├── features/                  # Módulos desacoplados Feature-First
│   │   │   ├── auth/                  # Formularios y tarjetas de autenticación
│   │   │   ├── catalogos-rrhh/        # Disciplinas y Métodos de Pago
│   │   │   ├── reportes/              # Pestañas de Facturación y Devoluciones
│   │   │   └── rrhh-nomina/           # Personal, Roles, Asistencia, Nómina y RolDePagosModal.tsx
│   │   ├── pages/                     # 13 Páginas de vistas protegidas
│   │   │   ├── Dashboard.tsx
│   │   │   ├── POS.tsx                # Punto de venta con calendario readOnly y compras
│   │   │   ├── Reportes.tsx           # Historial de ventas y auditoría de reembolsos
│   │   │   ├── Clientes.tsx           # Directorio maestro (compras centralizadas en POS)
│   │   │   ├── Servicios.tsx          # Disciplinas, cupos, planes y calendario interactivo
│   │   │   ├── Productos.tsx          # Formulario enterprise con validaciones avanzadas
│   │   │   ├── Categorias.tsx         # Catálogo con unicidad y descripción
│   │   │   ├── Presentaciones.tsx     # Presentaciones dinámicas (valor + unidad)
│   │   │   ├── Proveedores.tsx
│   │   │   ├── Marcas.tsx             # Catálogo con unicidad y productos asociados
│   │   │   ├── Empleados.tsx
│   │   │   ├── CatalogosRRHH.tsx
│   │   │   ├── Login.tsx
│   │   │   └── styles/               # CSS específico por página
│   │   ├── utils/
│   │   │   ├── validators.ts          # Suite completa de validaciones (producto, auth, docs)
│   │   │   ├── formatters.ts          # Formateo en tiempo real de inputs
│   │   │   ├── generatePdfTicket.ts   # Generación de tickets térmicos 80mm y PDF
│   │   │   ├── routeSecurity.ts       # Definición de hashes criptográficos SEC_ROUTES
│   │   │   ├── navigationConfig.ts    # Configuración de sidebar y títulos de ruta
│   │   │   ├── constants.ts           # Constantes globales del sistema
│   │   │   └── index.ts              # Barrel exports
│   │   ├── services/
│   │   │   └── api.ts                 # Cliente HTTP centralizado (fetchApi, uploadFileApi)
│   │   └── store/
│   │       └── authStore.ts           # Gestión de estado de sesión Zustand
│   └── package.json
│
├── GUIDE_USER.md                      # Manual completo de usuario y flujos operativos
└── README.md                          # Documentación técnica general
```

---

## ⚡ 5. Puesta en Marcha (Instalación & Desarrollo)

Guía paso a paso para clonar y ejecutar el proyecto desde cero en un equipo recién formateado.

### Requisitos Previos
* **Node.js v20+ LTS** y **npm v10+**.
* **PostgreSQL 16+** (probado en v18) instalado con el servicio activo en el puerto `5432`.
* **Git** instalado.

### Paso 1: Clonar el Repositorio y Seleccionar Rama
```bash
git clone https://github.com/JavicSoftCode-01/kapap.git
cd kapap
git checkout JavicSoftCode
```
> La rama `JavicSoftCode` contiene los últimos avances activos del proyecto.

### Paso 2: Crear la Base de Datos en PostgreSQL
Asegúrate de que el servicio de PostgreSQL esté corriendo y crea la base de datos `kapap`:

```bash
psql -U postgres -c "CREATE DATABASE kapap;"
```
> Alternativa visual: abre **pgAdmin**, conéctate a tu servidor local y crea una base de datos llamada `kapap`.

### Paso 3: Configurar Variables de Entorno (`.env`)

#### Backend (`backend/.env`)
**PowerShell (Windows):**
```powershell
Copy-Item backend\.env.example backend\.env
```
**Bash (Linux/macOS/Git Bash):**
```bash
cp backend/.env.example backend/.env
```

Edita `backend/.env` con tus credenciales reales de PostgreSQL y una clave JWT segura:

| Variable | Descripción | Ejemplo |
|---|---|---|
| `DATABASE_URL` | Cadena de conexión PostgreSQL | `postgresql://postgres:TU_PASSWORD@localhost:5432/kapap?schema=public` |
| `PORT` | Puerto HTTP del backend | `3000` |
| `FRONTEND_PORT` | Puerto del frontend (referencia) | `5173` |
| `JWT_SECRET` | Clave secreta para firmar tokens JWT | Cadena aleatoria larga |
| `JWT_EXPIRES_IN` | Tiempo de expiración del token | `1d` |
| `FRONTEND_URL` | Origen permitido por CORS | `http://localhost:5173` |
| `BACKEND_URL` | URL base del backend | `http://localhost:3000` |

#### Frontend (`frontend/.env`)
**PowerShell (Windows):**
```powershell
Copy-Item frontend\.env.example frontend\.env
```
**Bash (Linux/macOS/Git Bash):**
```bash
cp frontend/.env.example frontend/.env
```

Valores por defecto:
```env
VITE_API_URL="http://localhost:3000/api/v1"
VITE_PORT=5173
```

### Paso 4: Instalar Dependencias, Sincronizar Prisma y Poblar Datos (Backend)
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
```
> Este proyecto sincroniza el esquema `prisma/schema.prisma` directamente con PostgreSQL mediante `npx prisma db push`.

**Poblado inicial de datos (elige una opción):**
* **Opción A — Solo administrador limpio:**
  ```bash
  npx tsx prisma/seed.ts
  ```
  Crea el usuario `jscAdmin` con contraseña `admin123` (rol `ADMIN`).
* **Opción B — Entorno demo realista completo (26 tablas):**
  ```bash
  npm run seed:realistic
  ```
  Limpia y puebla datos completos de prueba. Credenciales creadas:
  * Superusuario: `jscAdmin` / `KAPAP_Admin2026!` (`ADMIN`)
  * Usuarios de prueba por rol (`carlos_admin`, `andrea_cajera`, `sensei_david`, etc.) / `Clave_Segura123!`

**Iniciar el servidor backend:**
```bash
npm run dev
```
> Servidor Backend activo en: `http://localhost:3000`

### Paso 5: Instalar Dependencias e Iniciar el Frontend
En otra terminal, desde la raíz del proyecto:
```bash
cd frontend
npm install
npm run dev
```
> Aplicación Frontend disponible en: `http://localhost:5173`
>
> Vite incluye proxy automático para `/api` y `/uploads` hacia `http://localhost:3000`, y usa `strictPort: true` (falla si el puerto `5173` ya está ocupado).

### Paso 6: Compilación, Lint y Pruebas
```bash
# Compilación TypeScript y bundle de producción:
npm --prefix backend run build
npm --prefix frontend run build

# Lint del frontend (oxlint):
npm --prefix frontend run lint

# Suite principal de Backend (L1 a L7):
npm --prefix backend test

# Suite de integración Frontend:
npm --prefix backend run test:front

# Túnel opcional con ngrok (expone el frontend en puerto 5173):
npm --prefix frontend run tunnel
```

### Solución Rápida de Problemas (Troubleshooting)
* **Error `P1001` / no conecta a PostgreSQL:** Verifica que el servicio de PostgreSQL esté activo, que la base `kapap` exista y que el usuario/contraseña en `DATABASE_URL` sean correctos.
* **Puerto `3000` o `5173` ocupado:** Cierra el proceso previo o cambia el puerto en `backend/.env` (`PORT`) y `frontend/.env` (`VITE_PORT`, recordando actualizar `FRONTEND_URL` en el backend y el proxy en `frontend/vite.config.ts`). Vite usa `strictPort: true`.
* **Error de tipos o cliente Prisma desactualizado:** Ejecuta `npx prisma generate` dentro de `backend/`.
* **Archivos que NO se suben al repositorio:** `.env`, `backend/uploads/` y bases locales están en `.gitignore`. Si necesitas conservar comprobantes subidos o datos reales antes de formatear, respalda `backend/.env`, `backend/uploads/` y genera un `pg_dump` de la base `kapap`.

---

## 📡 6. Endpoints Principales de la API

### Autenticación & Usuarios
| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Registro inicial con asignación del rol `PENDIENTE` |
| `POST` | `/api/v1/auth/login` | Autenticación criptográfica y emisión de token JWT |
| `GET` | `/api/v1/auth/me` | Consulta de la identidad activa y permisos del usuario |

### Ventas, POS & Devoluciones
| Método | Endpoint | Cabecera Clave | Descripción |
|---|---|---|---|
| `POST` | `/api/v1/ventas` | `x-idempotency-key` | Facturación atómica en POS, membresías, descuento de stock y ticket |
| `GET` | `/api/v1/ventas` | — | Listado paginado con filtros de exclusión de devueltas |
| `GET` | `/api/v1/ventas/:id` | — | Detalle enriquecido de venta con saldos netos e historial de devoluciones |
| `POST` | `/api/v1/ventas/:id/devolucion` | `x-idempotency-key` | Proceso atómico de reembolso (parcial/total), reintegro a stock y Kardex |
| `GET` | `/api/v1/devoluciones` | — | Auditoría consolidada de reembolsos (1 registro por transacción contable) |

### Reportes & Métricas
| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/v1/reportes/metricas` | Resumen global: ventas totales, total devuelto, conteo neto y transacciones |
| `GET` | `/api/v1/reportes/resumen` | KPIs consolidados para el panel del Dashboard |

### Módulos Operativos
| Módulo | Ruta Base | Operaciones Disponibles |
|---|---|---|
| **Clientes** | `/api/v1/clientes` | `GET`, `POST`, `PUT`, `DELETE` (Algoritmo módulo 10 de cédula. Compras 100% vía POS) |
| **Productos** | `/api/v1/productos` | `GET`, `POST`, `PUT`, `DELETE` (Precios multinivel P1-P4 en centavos, validación de márgenes 15%-125%) |
| **Kardex** | `/api/v1/kardex` | `GET`, `POST` (`ENTRADA`, `SALIDA_VENTA`, `AJUSTE_MERMA`, `ENTRADA_DEVOLUCION`) |
| **Categorías** | `/api/v1/categorias` | `GET`, `POST`, `PUT`, `DELETE` (Unicidad case-insensitive, nombre 3-40 chars) |
| **Presentaciones**| `/api/v1/presentaciones`| `GET`, `POST`, `PUT`, `DELETE` (Unidades dinámicas: valor + unidad concatenada, unicidad case-insensitive) |
| **Proveedores** | `/api/v1/proveedores` | `GET`, `POST`, `PUT`, `DELETE` (Validación única de RUC/Cédula) |
| **Marcas** | `/api/v1/marcas` | `GET`, `POST`, `PUT`, `DELETE` (Unicidad case-insensitive, nombre 3-40 chars) |
| **Servicios** | `/api/v1/servicios` | `GET`, `POST`, `PUT`, `DELETE` (Disciplinas con `cupo_maximo`, aforo concurrentes y horarios) |
| **Planes** | `/api/v1/servicios/:id/planes` | `POST`, `DELETE` (Unicidad compuesta `servicio_id` + `tipo_plan`) |
| **Horarios** | `/api/v1/servicios/:id/horarios` | `PUT` (Reemplazo atómico masivo con `deleteMany` + `createMany`) |
| **Cajas** | `/api/v1/cajas` | `GET`, `POST /abrir`, `POST /cerrar`, `GET /estado` (Arqueos) |
| **Empleados** | `/api/v1/empleados` | `GET`, `POST`, `PUT`, `DELETE` (Fichas, horarios y asistencia) |
| **Nómina** | `/api/v1/nomina` | `GET`, `PATCH /:id/pagar`, `POST /abonos` (Liquidación por ciclos, horas extras dinámicas) |
| **Notificaciones** | `/api/v1/notificaciones` | `GET /alertas-membresias` (Alertas de vencimiento ≤48h) |
| **Auditoría** | `/api/v1/auditoria` | `GET` (Trazabilidad de eventos críticos y accesos) |

---

## 📊 7. Modelos de Base de Datos (Prisma Schema — 26 Modelos)

### Diagrama Entidad-Relación Global (ERD — 26 Modelos Normalizados)

El siguiente diagrama modela fielmente la arquitectura relacional definida en `backend/prisma/schema.prisma`, detallando llaves primarias (`PK`), llaves foráneas (`FK`), restricciones de unicidad (`UK`) y cardinalidades estrictas:

```mermaid
erDiagram
    %% ==========================================
    %% 1. NÚCLEO DE USUARIOS & AUDITORÍA
    %% ==========================================
    USUARIO {
        int id PK
        string username UK
        string password_hash
        string rol
        string telefono
        boolean eliminado
    }

    %% ==========================================
    %% 2. NÚCLEO DE CATÁLOGOS & LOGÍSTICA
    %% ==========================================
    PROVEEDOR {
        int id PK
        string nombre_empresa UK
        string ruc_cedula UK
        string telefono_empresa UK
        string correo_empresa UK
        string ubicacion_empresa UK
        boolean estado
        boolean eliminado
    }

    MARCA {
        int id PK
        string nombre UK
        string descripcion
        boolean estado
        boolean eliminado
    }

    CATEGORIA {
        int id PK
        string nombre UK
        string descripcion
        boolean estado
        boolean eliminado
    }

    PRESENTACION {
        int id PK
        string nombre UK
        string descripcion
        boolean estado
        boolean eliminado
    }

    %% ==========================================
    %% 3. NÚCLEO DE PRODUCTOS & KARDEX
    %% ==========================================
    PRODUCTO {
        int id PK
        string nombre
        string codigo_barras
        int marca_id FK
        int proveedor_id FK
        int categoria_id FK
        int presentacion_id FK
        int precio_costo
        int precio_1
        int precio_2
        int precio_3
        int precio_4
        int stock
        int stock_minimo
        boolean es_perecedero
        datetime fecha_vencimiento
        boolean estado
        boolean eliminado
    }

    MOVIMIENTO_INVENTARIO {
        int id PK
        int producto_id FK
        string tipo
        int cantidad
        string motivo
        string lote
        datetime fecha_caducidad
        int usuario_id FK
        datetime fecha_creacion
    }

    %% ==========================================
    %% 4. NÚCLEO DE ACADEMIA, SERVICIOS & CUPOS
    %% ==========================================
    CLIENTE {
        int id PK
        string nombre
        string telefono
        string cedula UK
        int contador_membresias
        boolean estado
        boolean eliminado
    }

    SERVICIO {
        int id PK
        string nombre
        string descripcion
        int cupo_maximo
        boolean estado
        boolean eliminado
    }

    PLAN {
        int id PK
        int servicio_id FK
        string tipo_plan
        decimal precio
        decimal matricula
        string kit_incluido
        boolean estado
        boolean eliminado
    }

    HORARIO {
        int id PK
        int servicio_id FK
        int instructor_id FK
        string dias
        string hora_inicio
        string hora_fin
        int cupo_maximo
        boolean estado
        boolean eliminado
    }

    MEMBRESIA {
        int id PK
        int cliente_id FK
        int plan_id FK
        int horario_id FK
        datetime fecha_inicio
        datetime fecha_fin
        string estado
        boolean eliminado
    }

    %% ==========================================
    %% 5. NÚCLEO DE CAJA, POS, PAGOS & REEMBOLSOS
    %% ==========================================
    CAJA {
        int id PK
        int usuario_id FK
        datetime fecha_apertura
        datetime fecha_cierre
        decimal monto_inicial
        boolean eliminado
    }

    MOVIMIENTO_CAJA {
        int id PK
        int caja_id FK
        string tipo
        decimal monto
        string motivo
        boolean eliminado
    }

    METODO_PAGO {
        int id PK
        string nombre UK
        string descripcion
        boolean aplica_pos
        boolean aplica_nomina
        boolean permite_desembolso
        boolean requiere_comprobante
        boolean requiere_imagen
        boolean requiere_referencia
        boolean calcula_vuelto
        boolean estado
        boolean eliminado
    }

    VENTA {
        int id PK
        int cliente_id FK
        int caja_id FK
        int membresia_id FK
        decimal total
        string tipo_venta
        boolean eliminado
        datetime fecha_creacion
    }

    DETALLE_VENTA {
        int id PK
        int venta_id FK
        int producto_id FK
        int cantidad
        decimal precio_unitario
        decimal subtotal
    }

    DEVOLUCION {
        int id PK
        int venta_id FK
        int detalle_venta_id FK
        int cantidad_devuelta
        int monto_reembolsado
        int metodo_pago_id FK
        string motivo
        string estado_producto
        int usuario_id
        boolean eliminado
    }

    PAGO {
        int id PK
        int venta_id FK
        int metodo_pago_id FK
        decimal monto
        decimal vuelto
        string comprobante_url
        string referencia
        datetime fecha_creacion
    }

    %% ==========================================
    %% 6. NÚCLEO DE RR.HH., ASISTENCIA & NÓMINA
    %% ==========================================
    CARGO {
        int id PK
        string nombre UK
        string descripcion
        int sueldo_base
        boolean estado
        boolean eliminado
    }

    EMPLEADO {
        int id PK
        string nombre
        string cedula UK
        string telefono
        string cargo
        string frecuencia_pago
        decimal salario_base
        int cargo_id FK
        boolean estado
        boolean eliminado
        datetime fecha_inicio_labores
    }

    HORARIO_EMPLEADO {
        int id PK
        int empleado_id FK
        int dia_semana
        string hora_entrada
        string hora_salida
    }

    ASISTENCIA {
        int id PK
        int empleado_id FK
        datetime fecha
        string hora_entrada
        string hora_salida
        decimal horas_trabajadas
        string detalles_horas
        string observacion
    }

    PAGO_EMPLEADO {
        int id PK
        int empleado_id FK
        string periodo
        string tipo_periodo
        decimal monto_base
        decimal bonos
        decimal deducciones
        decimal saldo_anterior
        decimal total
        decimal monto_pagado
        decimal saldo_pendiente
        string estado
        string metodo_pago
        string referencia_pago
    }

    DETALLE_PAGO_EMPLEADO {
        int id PK
        int pago_empleado_id FK
        string tipo
        string concepto
        decimal monto
    }

    ABONO_PAGO_EMPLEADO {
        int id PK
        int pago_empleado_id FK
        decimal monto
        string metodo_pago
        string referencia
        string comprobante_url
    }

    %% ==========================================
    %% RELACIONES ENTIDAD - RELACIÓN (CARDINALIDAD)
    %% ==========================================

    %% Catálogos hacia Producto
    PROVEEDOR ||--o{ PRODUCTO : "abastece"
    MARCA ||--o{ PRODUCTO : "clasifica"
    CATEGORIA ||--o{ PRODUCTO : "organiza"
    PRESENTACION ||--o{ PRODUCTO : "empaqueta"

    %% Inventario & Kardex
    PRODUCTO ||--o{ MOVIMIENTO_INVENTARIO : "registra kardex"
    USUARIO ||--o{ MOVIMIENTO_INVENTARIO : "ejecuta movimiento"

    %% Clientes & Suscripciones
    CLIENTE ||--o{ MEMBRESIA : "adquiere suscripcion"
    SERVICIO ||--o{ PLAN : "define tarifas"
    SERVICIO ||--o{ HORARIO : "establece franjas"
    PLAN ||--o{ MEMBRESIA : "estructura periodo"
    HORARIO ||--o{ MEMBRESIA : "asigna cupo"
    EMPLEADO ||--o{ HORARIO : "dicta clase como instructor"

    %% Caja, Ventas & Facturación
    USUARIO ||--o{ CAJA : "apertura y cierra turno"
    CAJA ||--o{ MOVIMIENTO_CAJA : "registra efectivo manual"
    CAJA ||--o{ VENTA : "procesa transaccion"
    CLIENTE ||--o{ VENTA : "compra en mostrador"
    MEMBRESIA ||--o{ VENTA : "origina factura"

    %% Detalle de Venta & Pagos
    VENTA ||--|{ DETALLE_VENTA : "contiene renglones"
    PRODUCTO ||--o{ DETALLE_VENTA : "descuenta stock"
    VENTA ||--|{ PAGO : "cancela total"
    METODO_PAGO ||--o{ PAGO : "medio financiero"

    %% Devoluciones & Reembolsos
    VENTA ||--o{ DEVOLUCION : "genera reembolso"
    DETALLE_VENTA ||--o{ DEVOLUCION : "devuelve item"
    METODO_PAGO ||--o{ DEVOLUCION : "desembolsa dinero"

    %% Recursos Humanos, Asistencia & Nómina
    CARGO ||--o{ EMPLEADO : "clasifica puesto"
    EMPLEADO ||--o{ HORARIO_EMPLEADO : "dispone jornada semanal"
    EMPLEADO ||--o{ ASISTENCIA : "registra marcajes y extras"
    EMPLEADO ||--o{ PAGO_EMPLEADO : "genera liquidacion"
    PAGO_EMPLEADO ||--o{ DETALLE_PAGO_EMPLEADO : "desglosa bonos y faltas"
    PAGO_EMPLEADO ||--o{ ABONO_PAGO_EMPLEADO : "recibe pagos parciales"
```

### Tabla Resumen de Modelos de Base de Datos

| Modelo | Descripción | Campos Clave |
|---|---|---|
| **Usuario** | Cuentas de acceso y credenciales | `username` (unique), `rol`, `password_hash` |
| **Proveedor** | Proveedores de mercadería y equipamiento | `nombre_empresa` (unique), `ruc_cedula` (unique), `telefono_empresa` (unique), `correo_empresa` (unique) |
| **Cliente** | Alumnos y miembros de la academia | `cedula` (unique), `nombre`, `telefono`, `contador_membresias` |
| **Marca** | Marcas de productos de inventario | `nombre` (unique), `descripcion` |
| **Categoria** | Categorías de clasificación de inventario | `nombre` (unique), `descripcion` |
| **Presentacion**| Presentaciones comerciales dinámicas | `nombre` (unique), `descripcion` |
| **MetodoPago** | Catálogo unificado de cobros y desembolsos | `nombre` (unique), `aplica_pos`, `aplica_nomina`, `permite_desembolso`, `requiere_comprobante`, `requiere_imagen`, `requiere_referencia`, `calcula_vuelto` |
| **Producto** | Catálogo de inventario con precios P1-P4 | `precio_costo`, `precio_1`-`precio_4` (centavos), `stock`, `stock_minimo`, `es_perecedero`, `fecha_vencimiento`, `@@unique([nombre, presentacion_id])` |
| **MovimientoInventario** | Kardex inmutable | `tipo` (`ENTRADA`, `SALIDA_VENTA`, `AJUSTE_MERMA`, `ENTRADA_DEVOLUCION`), `lote`, `fecha_caducidad` |
| **Servicio** | Disciplinas deportivas y tácticas | `nombre`, `descripcion`, `cupo_maximo` (Int, default 0) |
| **Plan** | Planes y modalidades de suscripción | `servicio_id`, `tipo_plan`, `precio`, `matricula`, `@@unique([servicio_id, tipo_plan])` |
| **Horario** | Franjas horarias y cupos de clase | `servicio_id`, `dias`, `hora_inicio`, `hora_fin`, `cupo_maximo` |
| **Caja** | Sesiones de caja y arqueos de turno | `usuario_id`, `monto_inicial`, `fecha_apertura`, `fecha_cierre` |
| **MovimientoCaja**| Movimientos de efectivo en caja | `caja_id`, `tipo`, `monto`, `motivo` |
| **Membresia** | Suscripciones de clientes a planes | `cliente_id`, `plan_id`, `horario_id`, `estado`, `fecha_inicio`, `fecha_fin` |
| **Venta** | Transacciones comerciales de POS | `cliente_id`, `caja_id`, `membresia_id`, `total`, `tipo_venta`, `eliminado` |
| **DetalleVenta**| Renglones de venta | `venta_id`, `producto_id`, `cantidad`, `precio_unitario`, `subtotal` |
| **Devolucion** | Auditoría granular de reembolsos | `venta_id`, `detalle_venta_id`, `cantidad_devuelta`, `monto_reembolsado`, `motivo`, `estado_producto` (`BUENO`/`DANADO`), `metodo_pago_id` |
| **Pago** | Pagos asociados a comprobantes de venta | `venta_id`, `metodo_pago_id`, `monto`, `vuelto`, `referencia`, `comprobante_url` |
| **Empleado** | Ficha de personal laboral | `cedula` (unique), `frecuencia_pago`, `salario_base`, `horario_laboral`, `cargo_id` |
| **HorarioEmpleado**| Días y horas laborales del colaborador | `empleado_id`, `dia_semana`, `hora_entrada`, `hora_salida` |
| **Asistencia** | Registros de asistencia y horas extras | `empleado_id`, `fecha`, `horas_trabajadas`, `detalles_horas` |
| **PagoEmpleado**| Liquidaciones salariales con abonos | `empleado_id`, `periodo`, `tipo_periodo`, `monto_base`, `saldo_pendiente`, `saldo_anterior`, `estado` (`PENDIENTE`/`PARCIAL`/`PAGADO`) |
| **DetallePagoEmpleado**| Bonos y deducciones salariales | `pago_empleado_id`, `tipo` (`INGRESO`/`DEDUCCION`), `concepto`, `monto` |
| **AbonoPagoEmpleado** | Abonos parciales a liquidaciones | `pago_empleado_id`, `monto`, `metodo_pago`, `comprobante_url` |
| **Cargo** | Disciplinas y cargos de RR.HH. | `nombre` (unique), `descripcion`, `sueldo_base` (centavos), `@@index([nombre])` |

---

## 🧪 8. Pirámide de Verificación y Testing de 7 Capas

El sistema implementa una arquitectura rigurosa de control de calidad modular y multinivel en `backend/src/test/`:

```mermaid
flowchart TB
    subgraph PYRAMID["🧪 Pirámide de Verificación Automatizada (100% OK — Zero Regressions)"]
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

| Capa | Nombre de la Capa | Archivos / Alcance | Cobertura Clave |
|---|---|---|---|
| **L1** | **Unit Tests** | `businessRules.test.ts`, `formatters.test.ts` | Algoritmo módulo 10 de cédula, reglas de margen P1-P4, cupos concurrentes (`COUNT(DISTINCT cliente_id)`), omisión de ausencias en días futuros. |
| **L2** | **Module Tests** | `reactNativeValidators.test.ts` | Validadores nativos de React 19 (`isValidElement`, `Children.only`, `act()` transitions, query keys deterministas). |
| **L3** | **Integration Tests** | `frontendApiClient.test.ts` | Sanitización de errores Prisma, simulación de desconexión de red, inyección de tokens Bearer en rutas protegidas. |
| **L4** | **Contract Tests** | `ventasContract.test.ts`, `schemaParity.test.ts` | Paridad de interfaces TypeScript frontend vs respuestas JSON backend (Categorías, Marcas, Productos, Usuarios). |
| **L5** | **System Tests** | `salesKardexWorkflow.test.ts`, `fullstackSystemWorkflow.test.ts` | Workflow integral: Consulta POS → Envíos de orden → Decremento atómico de inventario → Kardex inmutable. |
| **L6** | **Performance Tests** | `performanceBenchmarks.test.ts`, `fullstackBenchmark.test.ts` | Latencia RTT < 50ms, ráfagas concurrentes de 5 peticiones y prevención de N+1 mediante batching `in: ids`. |
| **L7** | **Acceptance & E2E** | `apiSmokeWorkflow.test.ts`, `webAcceptance.test.ts` | Healthcheck del sistema, disponibilidad HTTP 200 de Vite frontend y coherencia de variables de entorno. |

---

## 📝 9. Convenciones de Código y Calidad

* **Cero Bloques de Código en Respuestas**: Todo el código se gestiona directamente en archivos y artefactos de repositorio.
* **Idempotencia Transaccional**: Toda operación financiera crítica (cobro, desembolso o reembolso) debe requerir un identificador único para bloquear duplicaciones accidentales.
* **Validación Dual (Frontend + Backend)**: Todas las validaciones de negocio se implementan tanto en el frontend (UX inmediata) como en el backend (seguridad e integridad), con lógica equivalente pero independiente.
* **Componentes Desacoplados**: Componentes complejos estructurados mediante la convención Feature-First (`features/<modulo>/components/`).
* **Consistencia Tipográfica y de Impresión**: Formatos de tickets térmicos sin términos ambiguos ni textos placeholder; estandarización fiel de descripciones (`Entrenamiento • P.Unit: $XX.XX c/u`).
* **Zero Page Scroll**: Pantallas administrativas autocontenidas dentro del viewport vertical sin barras de desplazamiento de ventana completa.
* **Estandarización Numérica y Monetaria**: Cálculos internos procesados con precisión centesimal o entera para evitar distorsiones de punto flotante. Precios almacenados en centavos enteros (`Int`) en base de datos.
* **Unicidad Case-Insensitive**: Los catálogos (Marcas, Categorías, Presentaciones) comparan nombres con `.trim().toLowerCase()` antes de crear o editar registros, evitando duplicados por diferencia de capitalización.
* **Formateo en Tiempo Real**: Cada campo de entrada aplica formatters especializados que sanitizan y restringen caracteres mientras el usuario escribe, sin esperar al submit.
* **Confirmación de Acciones Destructivas**: Toda acción destructiva (eliminar registros, limpiar selecciones, retroceder días con horas asignadas) requiere confirmación explícita mediante `ConfirmDialog` para prevenir pérdida accidental de datos.
* **Modo Dual de Componentes**: Componentes complejos como `ClaseHorarioConfigurator` soportan modo de configuración completo y modo `readOnly` para visualización pura, controlados por props (`readOnly`, `showVisibleHoursControls`).

---

*Desarrollado y mantenido con estándares de ingeniería enterprise por **JSC JavicSoftCode** © 2026 · Todos los derechos reservados.*
