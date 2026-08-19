# PROMPT MAESTRO — Sistema POS/ERP "KAPACK"

---

## 0. Rol y forma de trabajo del agente

Actúa como **arquitecto de software senior full-stack**, responsable de diseñar y construir un sistema **POS → ERP modular** para KAPACK, una academia de artes marciales y fitness en Milagro, Ecuador.

Reglas de trabajo obligatorias:

1. **No implementes todo de una vez.** Primero genera un plan de trabajo por fases (usa la skill `agent-writing-plans`), preséntalo, y ejecútalo fase por fase (`agent-executing-plans`), verificando cada entrega antes de continuar (`agent-verify-before-completion`).
2. **Nada de datos quemados (hardcoded).** Todo precio, descuento, horario o catálogo se ingresa y persiste vía base de datos y APIs, nunca como constantes en el código.
3. **Arquitectura en capas**, responsabilidades separadas, sin lógica de negocio en los controladores.
4. **Reutilización estricta**: componentes UI, hooks, validadores, repositorios genéricos, tablas con búsqueda/paginación, íconos y helpers de formato deben construirse una vez y reutilizarse en todos los módulos.
5. Documenta decisiones importantes en `docs/DECISIONS.md` (usa `docs-living-project-documentation`).

---

## 1. Contexto de negocio (KAPACK)

- Ubicación: Milagro, Ecuador.
- Vende **servicios** (clases con plan mensual u hora suelta) y **productos** (uniformes, bebidas, accesorios).
- Ejemplos reales de servicios (deben cargarse como datos semilla editables, no como catálogo fijo en código):

| Servicio | Edad/Perfil | Horario | Precio mensual | Inscripción |
|---|---|---|---|---|
| KAPAP Kids (defensa personal infantil) | 3–6 años | 17:00–18:00 | $30 | $30 (incluye uniforme) |
| KAPAP Kids (clase privada) | 3–6 años | a convenir | $10/hora | — |
| KAPAP Kids | 7–13 años | Lun–Jue 18:00–19:00 | $40 | $30 |
| Cardio Dance Fitness | General | Lun–Jue 09:15–10:15 | $25 | $15 (camiseta) |
| Boxeo | General | Lun–Jue 06:00–07:00 | $30 | $15 |
| Kick Boxing | 13+ | Lun–Jue 19:00–20:00 | $30 | $15 |
| Taekwondo | 6+ | Lun–Jue 19:00–20:00 | $30 | $15 |
| Calistenia Militar | General | Lun–Jue 07:10–08:00 y 20:00–20:40 | $25 | $15 |
| KAPAP (defensa personal militar israelí) | General | Lun–Jue 20:00–21:00 | $30 | $15 |

- Productos de ejemplo: uniforme completo $30, camisa $15, pantalón $15, dividi $10, guantes $10, agua $0.50, Sporade $1.00, avena $3.00.
- Este catálogo es **de ejemplo/semilla**, editable 100% desde el sistema (CRUD real).

---

## 2. Alcance funcional por módulos

### 2.1 Identidad y accesos
- Multiusuario **del personal del local** (quien opera el sistema: admin, cajero, instructor, etc.), con permisos por módulo y roles configurables (no cerrado a una lista fija).
- Autenticación segura (hash de contraseñas, JWT, expiración/refresh).
- Cada usuario del sistema opera **su propia caja**: apertura, movimientos, cierre y cuadre independientes.
- **Importante:** esto es distinto de los *clientes*. El cliente no tiene login de "rol" en el sistema; simplemente puede tener tres formas de relación con el negocio, no excluyentes entre sí:
  1. Inscrito en un **plan mensual** (servicio con horario fijo asignado).
  2. Cliente de **clases sueltas por hora**.
  3. **Comprador de producto** (uniformes, bebidas, etc.) sin necesidad de estar inscrito en ningún servicio.
  El modelo de cliente debe permitir estas combinaciones simultáneamente (ej. un cliente con plan mensual que además compra una botella de agua en el mismo POS).

### 2.2 Proveedores
Campos y reglas de validación:
- `nombre_proveedor` (obligatorio, solo letras y espacios, para nombre + apellidos).
- `nombre_empresa` (obligatorio, alfanumérico + símbolos permitidos, **único**).
- `ruc_cedula` (opcional, numérico, **único**, validado con algoritmo Ecuador módulo 10).
- `telefono_empresa` (obligatorio, numérico, **único**).
- `correo_empresa` (opcional, **único**, formato email válido).
- `ubicacion_empresa` (obligatorio, **único**).

### 2.3 Clientes
- `nombre`, `telefono`, `cedula` (validada con algoritmo Ecuador), historial de compras y membresías asociadas.

### 2.4 Productos, marcas y categorías
- Producto: nombre, marca (FK), proveedor (FK), precio de compra, PVP, fecha de vencimiento, stock.
- Marca: nombre.
- Control de inventario (entradas/salidas, kardex simple) y alertas de vencimiento próximo.

### 2.5 Servicios y planes
- Servicio (ej. Boxeo, Taekwondo) con uno o varios **planes**: mensual (precio fijo) o por hora (precio unitario).
- Cada servicio mensual tiene **horarios de clase** asociados (día(s) + hora inicio/fin), editables por el admin, no fijos en código.

### 2.6 Calendario interactivo
- Vista de calendario donde el staff elige día y hora disponible al inscribir a un cliente.
- **Horarios 100% dinámicos**: el admin define qué días (no limitado a Lun–Jue, eso es solo el ejemplo actual del negocio) y qué franjas horarias atiende cada servicio. Rango operativo sugerido por defecto configurable: **06:00 a 22:00**, pero el sistema no debe asumir ese rango como fijo — debe leerse de configuración.
- **Cupo dinámico por horario/clase**: cada horario de clase tiene un cupo máximo configurable (no un número fijo en código), definido por el admin al crear/editar el horario.
- **Capacidad del local**: el negocio opera en un local físico con capacidad estimada de **80 a 100 personas entrenando simultáneamente** como tope. Modelar esto como una configuración general del local (capacidad máxima simultánea), de forma que el sistema pueda advertir si, sumando los cupos de todos los horarios que se solapan en una misma franja, se supera la capacidad física — sin bloquear necesariamente, pero sí alertando al admin.
- **Plan mensual**: al inscribirlo, el cliente queda vinculado al horario de clase ya definido para ese servicio (el staff lo asigna según cupo disponible, no el cliente directamente ya que no accede al sistema).
- **Plan por hora**: el staff selecciona la hora específica dentro de los slots disponibles para ese cliente, respetando cupo e instructor.
- El calendario debe consultar disponibilidad real (instructor, cupo del horario, capacidad del local) antes de confirmar una inscripción o reserva.

### 2.7 Membresías y pagos inteligentes (regla de negocio clave)
- Si el plan mensual cuesta $30 y el cliente paga $30 → **pagado completo**.
- Si paga menos de $30 → se registra como **abono**, con saldo pendiente visible.
- **Nunca se permite registrar un pago mayor al valor pendiente del plan** (el sistema debe validarlo).
- Descuentos: se ingresan manualmente por el usuario autorizado, quedan registrados con motivo y usuario que lo aplicó (auditable).
- Historial de abonos por cliente/mes con saldo actualizado.

### 2.8 Métodos de pago (catálogo dinámico)
- Los métodos de pago (efectivo, transferencia, tarjeta, etc.) **no van fijos en código**: son un catálogo editable (`metodo_pago`: nombre, si requiere comprobante adjunto, si aplica cálculo de vuelto, activo/inactivo).
- Este catálogo se reutiliza en **toda la app** donde exista un cobro: POS de ventas, cobro de membresías/abonos, y en el cuadre de caja (el cierre de caja debe desglosar el total esperado **por cada método de pago**, no solo un total global).
- **Transferencia (o cualquier método marcado como "requiere comprobante")**: el POS debe permitir adjuntar la foto/imagen del comprobante de transferencia al momento de registrar el pago, y esa imagen queda ligada de forma permanente a esa transacción.
- **Efectivo con vuelto**: cuando el método es efectivo, el POS debe registrar:
  - Monto total a cobrar.
  - Monto que entregó el cliente.
  - Vuelto calculado (entregado − total) y quién lo entregó/confirmó.
  Estos tres valores quedan guardados como parte inmutable de la transacción, no solo el total neto.

### 2.9 POS / Ventas / Cajas
- Venta de productos y cobro de servicios/abonos desde el mismo punto de venta, soportando **un solo pago con múltiples métodos combinados** si el negocio lo requiere en el futuro (ej. parte efectivo + parte transferencia) — diseñar el modelo de datos pensando en esto aunque el MVP solo permita un método por transacción.
- Apertura de caja (monto inicial), movimientos (ventas, retiros, ingresos), cierre con **cuadre desglosado por método de pago** (esperado vs. contado, diferencia, por cada método).
- **Inmutabilidad y auditoría del dinero:** ninguna transacción de pago (monto, vuelto, comprobante) se edita ni se borra físicamente una vez creada. Si hay que corregir un error, se crea un movimiento de ajuste/reverso vinculado a la transacción original, y ambos quedan visibles en el historial — nunca se sobrescribe el registro original.
- **Precisión monetaria:** todos los valores de dinero se manejan con tipo de dato exacto (ej. enteros en centavos o `DECIMAL`, nunca `float`/`double`) tanto en base de datos como en cálculos de backend, para evitar errores de redondeo.

### 2.10 Recursos Humanos
- Registro de personal (limpieza, instructores) con **esquema de pago configurable por empleado**, no un único modelo global. Cada empleado define su propio `tipo_pago`:
  - `fijo_mensual` (monto fijo).
  - `por_clase` (tarifa × clases dictadas en el periodo).
  - `por_hora` (tarifa × horas trabajadas/dictadas).
  - `variable_por_alumno` (tarifa × alumnos inscritos/asistentes en sus clases).
  - Debe quedar abierto a combinar reglas (ej. fijo + bono por alumno) sin tener que tocar código: el cálculo de nómina se resuelve leyendo la configuración del empleado, no si/else fijos en el servicio.
- Registro de pagos a personal, historial y reportes, generados a partir de esa configuración y de las clases/horas realmente registradas en el calendario.

### 2.11 Contabilidad y reportes
- Balance diario (ingresos, egresos, saldo de cada caja).
- Estado financiero mensual (ingresos por servicios, productos, egresos de nómina, utilidad).
- Auditoría: todo cambio sensible (pagos, descuentos, ediciones, eliminaciones lógicas) queda con usuario, fecha/hora y detalle del cambio.
- Dashboard estadístico (ventas por período, servicios más vendidos, clientes activos/morosos, ocupación de horarios).

### 2.12 Notificaciones
- Notificaciones tipo *toast* reutilizables para éxito/error/advertencia en toda la app.

---

## 3. Reglas transversales de datos

- Todas las tablas incluyen: `fecha_creacion`, `fecha_actualizacion`, `eliminado` (borrado lógico) — nunca DELETE físico, para trazabilidad de auditoría.
- Toda entidad con identificadores "únicos" debe validarse a nivel de base de datos (constraint) **y** a nivel de aplicación (servicio de validación).
- Validación de cédula/RUC de Ecuador: implementar el algoritmo módulo 10 oficial (dígito verificador, provincia válida 01–24, tercer dígito según tipo de contribuyente) como una función pura y testeada, reutilizable en backend y frontend.

---

## 4. Arquitectura técnica

**Stack:** Node.js + TypeScript (100% tipado, sin `any` salvo justificado) + Express + SQLite3 (con posibilidad de migrar a Postgres/MySQL sin reescribir lógica de negocio) + sistema de notificaciones toast en frontend.

**Capas sugeridas (backend):**
```
src/
  domain/         # entidades, tipos, reglas de negocio puras (ej. cálculo de abono)
  repositories/    # acceso a datos (SQLite), interfaces + implementación
  services/        # casos de uso (orquestan reglas de negocio + repos)
  controllers/     # HTTP, validación de entrada, mapeo a services
  middlewares/      # auth, roles, manejo de errores, logging, rate limit
  validators/       # esquemas de validación (ej. Zod) incl. cédula/RUC Ecuador
  utils/            # helpers reutilizables
  routes/
  config/
```
- API **REST full**, versionada (`/api/v1/...`), respuestas consistentes (`{ data, error, meta }`).
- Autenticación JWT + control de acceso por rol (RBAC) a nivel de middleware.
- Encriptación de contraseñas (bcrypt/argon2) y de datos sensibles en reposo donde aplique.
- Manejo de errores centralizado y logging estructurado.
- Pruebas unitarias para reglas de negocio críticas (cálculo de abonos, validación de cédula, cuadre de caja).

**Frontend:**
- Componentes reutilizables: tabla genérica (búsqueda + paginación + orden), formularios con validación, modal de confirmación, sistema de toasts, íconos, calendario reutilizable para reservas.
- Paleta de colores y sistema de diseño coherente (definir tokens: color primario/secundario, tipografía, espaciados) antes de construir pantallas.
- Diseño responsive y accesible.

---

## 5. Mapeo sugerido de skills disponibles (carpeta `.gemini/config/skills`)

> Revisa el contenido real de cada skill antes de asumir su alcance; esta es una propuesta de uso según nombres.

| Etapa | Skills sugeridas |
|---|---|
| Planificación y ejecución | `agent-writing-plans`, `agent-executing-plans`, `agent-verify-before-completion`, `agent-brainstorming` |
| Arquitectura backend | `backend-software-architecture-pro`, `backend-api-design-principles`, `backend-error-handling-patterns`, `backend-security-threat-guard` |
| Base de datos | `backend-sql-database-pro` |
| Node/Express | `framework-nodejs-express-pro` |
| Seguridad | `backend-security-threat-guard`, `qa-git-security-gitignore` |
| UI/UX y diseño | `frontend-ui-ux-pro-max`, `frontend-color-expert`, `frontend-theme-factory`, `frontend-responsive-craft`, `frontend-inclusive-accessible-design`, `frontend-ux-flow-designer`, `frontend-ux-psychology-principles`, `frontend-composition-patterns`, `frontend-brand-guidelines`, `frontend-icon-generator` |
| Documentación | `docs-living-project-documentation`, `docs-writing-guidelines` |
| Reportes exportables (balances, estados financieros) | `docs-xlsx`, `docs-pdf`, `docs-docx` |
| Calidad | `qa-testing-suite`, `qa-code-review-and-refactor`, `qa-migration` |
| Trabajo en paralelo/ramas | `agent-dispatching-parallel-agents`, `agent-using-git-worktrees`, `agent-finishing-a-development-branch`, `agent-subagent-driven-development` |

---

## 6. Entregables esperados del agente (en orden)

1. Plan de fases del proyecto (módulos, orden de construcción, dependencias entre ellos).
2. Modelo entidad-relación completo (proveedores, clientes, productos, marcas, servicios, planes, horarios, membresías, pagos/abonos, métodos de pago, comprobantes adjuntos, vueltos, cajas, movimientos de caja, usuarios, roles, empleados, nómina, descuentos, auditoría).
3. Definición de paleta de colores y sistema de diseño básico.
4. Estructura del repositorio (backend y frontend) siguiendo la arquitectura en capas.
5. Implementación incremental por módulo, con pruebas y verificación antes de pasar al siguiente.
6. README completo del proyecto (instalación, arquitectura, decisiones, cómo correr pruebas).

---

**Instrucción final para el agente:** antes de escribir código, confirma el plan de fases y el modelo de datos conmigo. No generes datos de ejemplo como si fueran definitivos: todo debe quedar editable desde el sistema.