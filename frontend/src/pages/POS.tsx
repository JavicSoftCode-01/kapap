import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { fetchApi, uploadFileApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Search,
  ShoppingCart,
  ReceiptText,
  Plus,
  Minus,
  Trash2,
  Lock,
  Unlock,
  DollarSign,
  CreditCard,
  Building2,
  CheckCircle2,
  Package,
  Printer,
  X,
  MessageCircle,
  Upload,
  Camera,
  FileText,
  RotateCcw,
  Calendar,
  Clock,
  Users,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { ReceiptInvoice, type ReceiptData } from '../components/ReceiptInvoice';
import { generateTicketPdf } from '../utils/generatePdfTicket';
import { ClientSelector } from '../components/ClientSelector';
import { DevolucionModal } from '../components/DevolucionModal';
import { ControlCajaModal } from '../components/ControlCajaModal';
import { ClaseHorarioConfigurator, type BloqueHorarioClase } from '../components/ClaseHorarioConfigurator';
import '../styles/features/POS.css';
import {
  doDaysOverlap,
  doHoursOverlap,
  isClaseSueltaPlan,
} from '../utils/scheduleUtils';

interface Producto {
  id: number;
  nombre: string;
  codigo_barras?: string;
  precio_1?: number;
  precio_2?: number;
  precio_3?: number;
  precio_4?: number;
  pvp?: number | string;
  stock: number;
  marca?: { nombre: string };
  presentacion?: { id: number; nombre: string } | null;
}

interface HorarioServicio {
  id: number;
  dias: string;
  hora_inicio: string;
  hora_fin: string;
  cupo_maximo?: number;
  cupos_ocupados?: number;
  cupos_disponibles?: number;
  sin_cupo?: boolean;
  instructor_id?: number | null;
  instructor?: {
    id: number;
    nombre: string;
    cargo?: string | null;
    telefono?: string | null;
    estado?: boolean;
    fecha_cese?: string | null;
  } | null;
}

interface PlanServicio {
  id: number;
  servicio_id: number;
  nombre: string;
  tipo_plan: string;
  precio: number | string;
  matricula: number;
  servicio_nombre: string;
  cupo_maximo?: number;
  cupos_ocupados?: number;
  cupos_disponibles?: number;
  sin_cupo?: boolean;
  horarios?: HorarioServicio[];
}

interface MembresiaActivaCliente {
  id: number;
  estado: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  plan?: {
    id: number;
    servicio_id: number;
    tipo_plan: string;
    servicio?: {
      id: number;
      nombre: string;
    };
  };
  horario?: {
    id: number;
    dias: string;
    hora_inicio: string;
    hora_fin: string;
  } | null;
}

interface Cliente {
  id: number;
  nombre: string;
  cedula: string;
  telefono: string;
  contador_membresias?: number;
  membresias?: MembresiaActivaCliente[];
}

interface MetodoPago {
  id: number;
  nombre: string;
  calcula_vuelto: boolean;
  requiere_comprobante?: boolean;
  requiere_imagen?: boolean;
  requiere_referencia?: boolean;
}

interface CartItem {
  id: string; // unique cart key (prod-1, plan-2-with-mat, plan-2-no-mat)
  tipo: 'PRODUCTO' | 'MEMBRESIA';
  producto_id?: number;
  plan_id?: number;
  tipo_plan?: string;
  horario_id?: number;
  horario_info?: string;
  nombre: string;
  precio: number;
  precioBase?: number;
  montoMatricula?: number;
  incluyeMatricula?: boolean;
  cantidad: number;
  maxStock?: number;
}

interface CajaActiva {
  id: number;
  monto_inicial: number | string;
  fecha_apertura: string;
  usuario?: { username: string };
}

export const POS: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [productos, setProductos] = useState<Producto[]>([]);
  const [serviciosPlanes, setServiciosPlanes] = useState<PlanServicio[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [metodosPago, setMetodosPago] = useState<MetodoPago[]>([]);
  const [cajaActiva, setCajaActiva] = useState<CajaActiva | null>(null);

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'PRODUCTOS' | 'PLANES'>('ALL');

  // Cart & Checkout states
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCliente, setSelectedCliente] = useState<Cliente | null>(null);
  const [selectedMetodoPagoId, setSelectedMetodoPagoId] = useState<number | null>(null);
  const [montoRecibido, setMontoRecibido] = useState<string>('');
  const [isSubmittingVenta, setIsSubmittingVenta] = useState(false);

  // Transfer Receipt Upload State
  const [comprobanteFile, setComprobanteFile] = useState<File | null>(null);
  const [comprobantePreview, setComprobantePreview] = useState<string | null>(null);
  const [referenciaTexto, setReferenciaTexto] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modals
  const [showAbrirCajaModal, setShowAbrirCajaModal] = useState(false);
  const [showCerrarCajaModal, setShowCerrarCajaModal] = useState(false);
  const [showDevolucionModal, setShowDevolucionModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [lastVentaTicket, setLastVentaTicket] = useState<any>(null);
  const [montoAperturaInput, setMontoAperturaInput] = useState('100.00');

  // Schedule Selector Modal State (Para compra)
  const [showHorarioModal, setShowHorarioModal] = useState(false);
  const [pendingPlanItem, setPendingPlanItem] = useState<{
    key: string;
    id: number;
    servicio_id?: number;
    tipo_plan?: string;
    nombre: string;
    precio: number;
    matricula?: number;
    horarios?: HorarioServicio[];
  } | null>(null);

  // Schedule Preview Modal State (Para consultar calendario interactivo del plan)
  const [viewHorarioPlan, setViewHorarioPlan] = useState<{
    nombre: string;
    servicio_nombre: string;
    cupo_maximo?: number;
    cupos_ocupados?: number;
    cupos_disponibles?: number;
    horarios: HorarioServicio[];
  } | null>(null);
  const [previewDiasCount, setPreviewDiasCount] = useState<number>(4);

  // Manejo de archivo de comprobante de transferencia
  const handleComprobanteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        showToast('Solo se permiten imágenes (JPG, PNG, WEBP)', 'warning');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast('La imagen no debe superar los 10MB', 'warning');
        return;
      }
      setComprobanteFile(file);
      setComprobantePreview(URL.createObjectURL(file));
      showToast('Comprobante seleccionado correctamente', 'info');
    }
  };

  const handleRemoveComprobante = () => {
    setComprobanteFile(null);
    setReferenciaTexto('');
    if (comprobantePreview) {
      URL.revokeObjectURL(comprobantePreview);
      setComprobantePreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 1. Cargar datos iniciales
  const loadPosData = useCallback(async () => {
    try {
      // Caja Activa
      try {
        const cajaRes = await fetchApi('/cajas/activa');
        setCajaActiva(cajaRes.data || null);
      } catch {
        setCajaActiva(null);
      }

      // Productos
      const prodRes = await fetchApi('/productos');
      setProductos(prodRes.data || []);

      // Servicios con planes (Solo visibles si tienen al menos un horario de entrenamiento configurado)
      const servRes = await fetchApi('/servicios');
      const planesList: PlanServicio[] = [];
      if (servRes.data && Array.isArray(servRes.data)) {
        servRes.data.forEach((s: any) => {
          if (s.estado === false || s.eliminado === true) return;

          // REGLA ESTRICTA: La disciplina debe tener al menos un día con horas de entrenamiento configurado
          const horariosValidos = (s.horarios || []).filter(
            (h: any) =>
              !h.eliminado &&
              h.estado !== false &&
              Boolean(h.dias && h.dias.trim()) &&
              Boolean(h.hora_inicio && h.hora_inicio.trim()) &&
              Boolean(h.hora_fin && h.hora_fin.trim())
          );

          // Si no tiene horarios de entrenamiento activos, NO se hace visible en el Punto de Venta
          if (horariosValidos.length === 0) return;

          if (s.planes && Array.isArray(s.planes)) {
            s.planes.forEach((p: any) => {
              if (p.estado === false || p.eliminado === true) return;
              planesList.push({
                id: p.id,
                servicio_id: s.id,
                nombre: `${s.nombre} - ${p.tipo_plan}`,
                tipo_plan: p.tipo_plan,
                precio: p.precio,
                matricula: Number(p.matricula || 0),
                servicio_nombre: s.nombre,
                cupo_maximo: s.cupo_maximo ?? 0,
                cupos_ocupados: s.cupos_ocupados ?? 0,
                cupos_disponibles: s.cupos_disponibles ?? Math.max(0, (s.cupo_maximo ?? 0) - (s.cupos_ocupados ?? 0)),
                sin_cupo: Boolean(s.sin_cupo),
                horarios: horariosValidos,
              });
            });
          }
        });
      }
      setServiciosPlanes(planesList);

      // Clientes
      const cliRes = await fetchApi('/clientes');
      setClientes(cliRes.data || []);

      // Métodos de Pago Habilitados para POS
      try {
        const metRes = await fetchApi('/metodos-pago?all=true&scope=pos');
        if (metRes.data && Array.isArray(metRes.data) && metRes.data.length > 0) {
          const mapped = metRes.data
            .filter(
              (m: any) =>
                m.aplica_pos !== false &&
                m.estado !== false &&
                m.activo !== false &&
                m.eliminado !== true
            )
            .map((m: any) => ({
              id: m.id,
              nombre: m.nombre,
              calcula_vuelto: Boolean(m.calcula_vuelto || m.nombre.toLowerCase().includes('efectivo')),
              requiere_comprobante: Boolean(m.requiere_imagen ?? m.requiere_comprobante),
              requiere_imagen: Boolean(m.requiere_imagen ?? m.requiere_comprobante),
              requiere_referencia: Boolean(m.requiere_referencia),
            }));
          setMetodosPago(mapped);
          setSelectedMetodoPagoId((prevId) => {
            if (!prevId || !mapped.some((m: any) => m.id === prevId)) {
              return mapped[0]?.id || 1;
            }
            return prevId;
          });
        }
      } catch (err) {
        console.error('Error cargando métodos de pago:', err);
      }
    } catch (err) {
      console.error('Error al cargar la información del punto de venta:', err);
      showToast('Error al cargar la información del punto de venta', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadPosData();
  }, [loadPosData]);

  // 2. Catálogo Filtrado
  const filteredCatalog = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    const items: Array<{
      key: string;
      tipo: 'PRODUCTO' | 'MEMBRESIA';
      id: number;
      servicio_id?: number;
      tipo_plan?: string;
      nombre: string;
      precio: number;
      matricula?: number;
      stock?: number;
      sub: string;
      cupo_maximo?: number;
      cupos_ocupados?: number;
      cupos_disponibles?: number;
      sin_cupo?: boolean;
      horarios?: HorarioServicio[];
    }> = [];

    if (selectedCategory === 'ALL' || selectedCategory === 'PRODUCTOS') {
      productos.forEach((p) => {
        if (!term || p.nombre.toLowerCase().includes(term) || (p.codigo_barras && p.codigo_barras.toLowerCase().includes(term))) {
          const precioFinal = p.precio_1 !== undefined 
            ? Number(p.precio_1) / 100 
            : Number(p.pvp || 0);
          const displayName = p.presentacion?.nombre
            ? `${p.nombre} - ${p.presentacion.nombre}`
            : p.nombre;
          items.push({
            key: `prod-${p.id}`,
            tipo: 'PRODUCTO',
            id: p.id,
            nombre: displayName,
            precio: precioFinal,
            stock: p.stock,
            sub: p.marca?.nombre ? `Marca: ${p.marca.nombre}` : 'Equipamiento',
          });
        }
      });
    }

    if (selectedCategory === 'ALL' || selectedCategory === 'PLANES') {
      serviciosPlanes.forEach((s) => {
        // Doble guarda: asegurar que el servicio tenga horarios válidos
        if (!s.horarios || s.horarios.length === 0) return;

        if (!term || s.nombre.toLowerCase().includes(term) || s.servicio_nombre.toLowerCase().includes(term)) {
            items.push({
              key: `plan-${s.id}`,
              tipo: 'MEMBRESIA',
              id: s.id,
              servicio_id: s.servicio_id,
              tipo_plan: s.tipo_plan,
              nombre: s.nombre,
              precio: Number(s.precio || 0),
              matricula: s.matricula,
              sub: 'Disciplina / Membresía',
              cupo_maximo: s.cupo_maximo ?? 0,
              cupos_ocupados: s.cupos_ocupados ?? 0,
              cupos_disponibles: s.cupos_disponibles ?? 0,
              sin_cupo: Boolean(s.sin_cupo),
              horarios: s.horarios || [],
            });
        }
      });
    }

    return items;
  }, [productos, serviciosPlanes, searchTerm, selectedCategory]);

  // 3. Carrito: Agregar / Modificar
  const addItemToCart = (item: {
    key: string;
    tipo: 'PRODUCTO' | 'MEMBRESIA';
    id: number;
    plan_id?: number;
    tipo_plan?: string;
    horario_id?: number;
    horario_info?: string;
    nombre: string;
    precio: number;
    precioBase?: number;
    montoMatricula?: number;
    incluyeMatricula?: boolean;
    stock?: number;
  }) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.key);
      if (existing) {
        if (item.tipo === 'PRODUCTO' && item.stock !== undefined && existing.cantidad >= item.stock) {
          showToast(`Stock máximo alcanzado para "${item.nombre}" (${item.stock} disp.)`, 'warning');
          return prev;
        }
        return prev.map((i) => (i.id === item.key ? { ...i, cantidad: i.cantidad + 1 } : i));
      }

      return [
        ...prev,
        {
          id: item.key,
          tipo: item.tipo,
          producto_id: item.tipo === 'PRODUCTO' ? item.id : undefined,
          plan_id: item.tipo === 'MEMBRESIA' ? item.id : undefined,
          tipo_plan: item.tipo_plan,
          horario_id: item.horario_id,
          horario_info: item.horario_info,
          nombre: item.nombre,
          precio: item.precio,
          precioBase: item.precioBase ?? item.precio,
          montoMatricula: item.montoMatricula ?? 0,
          incluyeMatricula: Boolean(item.incluyeMatricula),
          cantidad: 1,
          maxStock: item.stock,
        },
      ];
    });
  };

  // Función interna para materializar la membresía en el carrito tras validar horario
  const processAddPlanToCart = (
    planItem: {
      key: string;
      id: number;
      servicio_id?: number;
      tipo_plan?: string;
      nombre: string;
      precio: number;
      matricula?: number;
    },
    horarioSeleccionado?: HorarioServicio | null
  ) => {
    const isClaseSuelta = isClaseSueltaPlan(planItem.tipo_plan);
    const contador = selectedCliente ? Number(selectedCliente.contador_membresias || 0) : 0;
    const matriculaVal = Number(planItem.matricula || 0);
    const horarioId = horarioSeleccionado?.id;
    const horarioInfo = horarioSeleccionado
      ? `${horarioSeleccionado.dias} (${horarioSeleccionado.hora_inicio} - ${horarioSeleccionado.hora_fin})`
      : undefined;

    const baseKey = horarioId ? `${planItem.key}-h${horarioId}` : planItem.key;

    // Caso 1: Clase Suelta / Individual (Pase por sesión)
    // No aplica matrícula y se permite tanto para Consumidor Final como para Cliente Registrado
    if (isClaseSuelta) {
      addItemToCart({
        key: `${baseKey}-clase-suelta`,
        tipo: 'MEMBRESIA',
        id: planItem.id,
        plan_id: planItem.id,
        tipo_plan: planItem.tipo_plan,
        horario_id: horarioId,
        horario_info: horarioInfo,
        nombre: planItem.nombre,
        precio: planItem.precio,
        precioBase: planItem.precio,
        montoMatricula: 0,
        incluyeMatricula: false,
      });

      if (!selectedCliente || !selectedCliente.id) {
        showToast('Pase individual (Clase Suelta) agregado para Consumidor Final.', 'info');
      } else {
        showToast('Pase individual (Clase Suelta) asignado al cliente.', 'info');
      }
      return;
    }

    // Matrícula Única por Alumno:
    // Solo se cobra si es alumno nuevo Y todavía no hay ningún otro ítem en el carrito que ya incluya matrícula
    const yaCobroMatriculaEnCarrito = cart.some((i) => i.incluyeMatricula);
    const esAlumnoNuevo = contador === 0 && (selectedCliente?.membresias || []).length === 0;
    const debeCobrarMatricula = esAlumnoNuevo && !yaCobroMatriculaEnCarrito && matriculaVal > 0 && !isClaseSuelta;

    if (debeCobrarMatricula) {
      addItemToCart({
        key: `${baseKey}-nuevo-con-mat`,
        tipo: 'MEMBRESIA',
        id: planItem.id,
        plan_id: planItem.id,
        tipo_plan: planItem.tipo_plan,
        horario_id: horarioId,
        horario_info: horarioInfo,
        nombre: `${planItem.nombre} (+ Matrícula)`,
        precio: planItem.precio + matriculaVal,
        precioBase: planItem.precio,
        montoMatricula: matriculaVal,
        incluyeMatricula: true,
      });
      showToast(
        `El usuario se registrará como miembro activo. Se incluye matrícula única de inscripción ($${matriculaVal.toFixed(2)}).`,
        'info'
      );
      return;
    }

    // Sin matrícula (o ya pagada en otro ítem del carrito o es renovación)
    addItemToCart({
      key: `${baseKey}-sin-mat`,
      tipo: 'MEMBRESIA',
      id: planItem.id,
      plan_id: planItem.id,
      tipo_plan: planItem.tipo_plan,
      horario_id: horarioId,
      horario_info: horarioInfo,
      nombre: planItem.nombre,
      precio: planItem.precio,
      precioBase: planItem.precio,
      montoMatricula: 0,
      incluyeMatricula: false,
    });
  };

  const handleCardClick = (item: {
    key: string;
    tipo: 'PRODUCTO' | 'MEMBRESIA';
    id: number;
    servicio_id?: number;
    tipo_plan?: string;
    nombre: string;
    precio: number;
    matricula?: number;
    stock?: number;
    horarios?: HorarioServicio[];
  }) => {
    if (item.tipo === 'PRODUCTO') {
      if (item.stock !== undefined && item.stock <= 0) {
        showToast(`El producto "${item.nombre}" no tiene stock disponible`, 'warning');
        return;
      }
      addItemToCart(item);
      return;
    }

    // Es membresía / plan: Evaluar si es Clase Suelta / Por Hora o Plan Recurrente
    const isClaseSuelta =
      isClaseSueltaPlan(item.tipo_plan) ||
      item.tipo_plan === 'CLASE_POR_HORA' ||
      item.tipo_plan === 'CLASE_INDIVIDUAL';

    // Fase 1: Excepción de Consumidor Final para Clases Sueltas y Clases por Hora
    if (!selectedCliente || !selectedCliente.id) {
      if (!isClaseSuelta) {
        showToast(
          `Para adquirir el plan recurrente ${item.nombre}, debe tener un cliente registrado seleccionado.`,
          'error'
        );
        return;
      }
    }

    // Fase 2: Regla de Renovación Anticipada / Apilamiento de Fechas (Stacking)
    if (selectedCliente && selectedCliente.id && !isClaseSuelta) {
      const targetServicioId = item.servicio_id;
      const membresiasActivas = (selectedCliente.membresias || []).filter(
        (m) => m.estado === 'ACTIVO' || m.estado === 'ACTIVA'
      );

      if (targetServicioId) {
        const membresiaMismoServicio = membresiasActivas.find(
          (m) => m.plan && m.plan.servicio_id === targetServicioId
        );

        if (membresiaMismoServicio) {
          let fechaFinStr = 'la fecha de vencimiento actual';
          if (membresiaMismoServicio.fecha_fin) {
            const dFin = new Date(membresiaMismoServicio.fecha_fin);
            if (!isNaN(dFin.getTime())) {
              fechaFinStr = dFin.toLocaleDateString('es-EC', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              });
            }
          }
          showToast(
            `El cliente posee una membresía activa hasta el ${fechaFinStr}. Esta compra se acumulará automáticamente extendiendo su fecha de vencimiento.`,
            'info'
          );
        }
      }
    }

    // Fase 2.5: Validar que la disciplina cuente con al menos un docente activo asignado
    const tieneDocenteActivo = (item.horarios || []).some(
      (h) => Boolean(h.instructor && h.instructor.estado !== false && !h.instructor.fecha_cese)
    );

    if (!tieneDocenteActivo) {
      showToast(
        `No es posible vender "${item.nombre}": La disciplina no cuenta con docentes activos disponibles. Asigne un instructor en Servicios antes de vender este plan.`,
        'error'
      );
      return;
    }

    // Fase 3: Solo abrir modal de selección de horario específico si es clase por hora / individual
    if (isClaseSuelta) {
      if (!item.horarios || item.horarios.length === 0) {
        showToast(
          `La disciplina "${item.nombre}" no cuenta con horarios de entrenamiento configurados. No está disponible para la venta en el POS.`,
          'warning'
        );
        return;
      }

      setPendingPlanItem(item);
      setShowHorarioModal(true);
      return;
    }

    // Para membresías periódicas (Mensual, Bimestral, Trimestral, Semestral, Anual):
    // Acceso integral a la disciplina sin forzar selección de horas individuales en caja
    const defaultHorario = item.horarios && item.horarios.length > 0 ? item.horarios[0] : null;
    processAddPlanToCart(item, defaultHorario);
  };

  // Confirmar selección de horario con validación estricta de solapamiento
  const handleConfirmHorarioSeleccionado = (horario: HorarioServicio) => {
    if (!pendingPlanItem) return;

    // Si hay un cliente registrado, verificar que no colisionen sus horarios activos vigentes
    if (selectedCliente && selectedCliente.id) {
      const membresiasActivas = (selectedCliente.membresias || []).filter(
        (m) => m.estado === 'ACTIVO' || m.estado === 'ACTIVA'
      );

      const targetServicioId = pendingPlanItem.servicio_id;
      const membresiaMismoServicio = targetServicioId
        ? membresiasActivas.find((m) => m.plan && m.plan.servicio_id === targetServicioId)
        : null;

      // Si el cliente ya tiene una membresía activa vigente en el futuro para este mismo servicio,
      // la nueva se encolará a partir de fecha_fin, por lo que no colisiona con el horario de su periodo actual.
      const esRenovacionEncolada = Boolean(
        membresiaMismoServicio &&
          membresiaMismoServicio.fecha_fin &&
          new Date(membresiaMismoServicio.fecha_fin) > new Date()
      );

      for (const mActiva of membresiasActivas) {
        if (!mActiva.horario) continue;

        // Si es la membresía activa del mismo servicio y la nueva se encola para el futuro, no es choque
        if (
          esRenovacionEncolada &&
          mActiva.plan &&
          targetServicioId &&
          mActiva.plan.servicio_id === targetServicioId
        ) {
          continue;
        }

        const hActivo = mActiva.horario;

        // Dos horarios chocan si comparten al menos un día de entrenamiento Y si las horas se solapan
        const compartenDia = doDaysOverlap(horario.dias, hActivo.dias);
        if (compartenDia) {
          const horasChocan = doHoursOverlap(
            horario.hora_inicio,
            horario.hora_fin,
            hActivo.hora_inicio,
            hActivo.hora_fin
          );

          if (horasChocan) {
            showToast(
              'Choque de horarios: El cliente ya tiene otra clase activa en esta misma franja horaria.',
              'error'
            );
            return;
          }
        }
      }
    }

    // Sin choque: agregar al carrito y cerrar modal
    processAddPlanToCart(pendingPlanItem, horario);
    setShowHorarioModal(false);
    setPendingPlanItem(null);
  };

  const updateQuantity = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === key) {
            const nextQty = item.cantidad + delta;
            if (item.maxStock !== undefined && nextQty > item.maxStock) {
              showToast(`Stock máximo alcanzado (${item.maxStock} disp.)`, 'warning');
              return item;
            }
            return nextQty > 0 ? { ...item, cantidad: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((i) => i.id !== key));
  };

  const clearCart = () => {
    setCart([]);
    setMontoRecibido('');
  };

  // 4. Cálculos Totales
  const totalPagar = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
  }, [cart]);

  const numRecibido = Number(montoRecibido) || 0;
  const vueltoCalculado = Math.max(0, numRecibido - totalPagar);

  // 5. Apertura & Cierre de Caja
  const handleAbrirCaja = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetchApi('/cajas/apertura', {
        method: 'POST',
        body: JSON.stringify({ monto_inicial: Number(montoAperturaInput) }),
      });
      setCajaActiva(res.data);
      setShowAbrirCajaModal(false);
      showToast('Caja abierta exitosamente. ¡Buenas ventas!', 'success');
      window.dispatchEvent(new Event('caja-status-changed'));
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleCerrarCaja = async (payloadAuditoria?: any) => {
    if (!cajaActiva) return;
    try {
      await fetchApi(`/cajas/${cajaActiva.id}/cierre`, {
        method: 'POST',
        body: JSON.stringify({
          auditoria_arqueo: payloadAuditoria || null,
        }),
      });
      setCajaActiva(null);
      setShowCerrarCajaModal(false);
      showToast('Caja cerrada y arqueo consolidado finalizado correctamente', 'success');
      window.dispatchEvent(new Event('caja-status-changed'));
    } catch (err: any) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  // 6. Procesar Cobro / Venta
  const handleCompletarVenta = async () => {
    if (!cajaActiva) {
      showToast('Debes abrir una sesión de caja antes de registrar ventas', 'warning');
      setShowAbrirCajaModal(true);
      return;
    }

    if (cart.length === 0) {
      showToast('El carrito está vacío. Agrega productos o membresías.', 'warning');
      return;
    }

    if (!selectedMetodoPagoId) {
      showToast('Selecciona un método de pago', 'warning');
      return;
    }

    const currentMetodo = metodosPago.find((m) => m.id === selectedMetodoPagoId);
    const requiresImage = Boolean(currentMetodo?.requiere_imagen ?? currentMetodo?.requiere_comprobante);
    const requiresRef = Boolean(currentMetodo?.requiere_referencia);

    if (currentMetodo?.calcula_vuelto && numRecibido < totalPagar) {
      showToast(`El monto recibido ($${numRecibido.toFixed(2)}) es menor al total ($${totalPagar.toFixed(2)})`, 'warning');
      return;
    }

    // Regla de Negocio: Planes recurrentes requieren cliente registrado (No Consumidor Final)
    // Excepción: Clases Sueltas / Individuales sí se permiten a Consumidor Final
    const tienePlanRecurrente = cart.some(
      (c) => c.tipo === 'MEMBRESIA' && !isClaseSueltaPlan(c.tipo_plan)
    );
    if (tienePlanRecurrente && (!selectedCliente || !selectedCliente.id)) {
      showToast(
        '⚠️ Los planes recurrentes (Mensuales, Trimestrales, Semestrales o Anuales) solo pueden venderse a personas registradas. Por favor, selecciona o registra al alumno/cliente antes de cobrar.',
        'warning'
      );
      return;
    }

    // Regla de Seguridad Obligatoria: Validación de comprobante fotográfico
    if (requiresImage && !comprobanteFile) {
      showToast(`⚠️ Debes adjuntar la imagen/comprobante para "${currentMetodo?.nombre || 'el método seleccionado'}" antes de cobrar.`, 'warning');
      return;
    }

    // Regla de Seguridad Obligatoria: Validación de referencia / descripción escrita
    if (requiresRef && !referenciaTexto.trim()) {
      showToast(`⚠️ Debes ingresar la descripción o referencia para "${currentMetodo?.nombre || 'el método seleccionado'}" antes de cobrar.`, 'warning');
      return;
    }

    setIsSubmittingVenta(true);
    try {
      let comprobanteUrl: string | null = null;

      // 1. Subir la imagen si aplica, con nombrado y subdirectorio POS
      if (requiresImage && comprobanteFile) {
        try {
          const clienteNombre = selectedCliente?.nombre || 'consumidor_final';
          const uploadRes = await uploadFileApi('/uploads/comprobante', comprobanteFile, 'comprobante', {
            modulo: 'pos',
            persona: clienteNombre,
            metodo: currentMetodo?.nombre || 'efectivo',
          });
          comprobanteUrl = uploadRes.data?.url || null;
        } catch (uploadErr: any) {
          throw new Error(`Error al guardar comprobante: ${uploadErr.message}`);
        }
      }

      // 2. Crear la venta con el pago asociado
      const payload = {
        caja_id: cajaActiva.id,
        cliente_id: selectedCliente?.id || null,
        tipo_venta: cart.some((c) => c.tipo === 'MEMBRESIA') ? 'MEMBRESIA' : 'PRODUCTO',
        detalles: cart.map((c) => ({
          producto_id: c.producto_id || null,
          plan_id: c.plan_id || null,
          horario_id: c.horario_id || null,
          cantidad: c.cantidad,
          precio_unitario: c.precio,
        })),
        pagos: [
          {
            metodo_pago_id: selectedMetodoPagoId,
            monto: totalPagar,
            vuelto: currentMetodo?.calcula_vuelto ? vueltoCalculado : 0,
            comprobante_url: comprobanteUrl,
            referencia: referenciaTexto.trim() || null,
          },
        ],
      };

      const idempotencyKey = `pos_sale_${cajaActiva.id}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const res = await fetchApi('/ventas', {
        method: 'POST',
        headers: {
          'x-idempotency-key': idempotencyKey,
        },
        body: JSON.stringify(payload),
      });

      const now = new Date();
      // Guardar ticket y mostrar recibo
      setLastVentaTicket({
        venta: res.data,
        cliente: selectedCliente?.nombre || 'Consumidor Final',
        clienteObj: selectedCliente ? { ...selectedCliente } : null,
        items: [...cart],
        total: totalPagar,
        pagado: currentMetodo?.calcula_vuelto ? (numRecibido > totalPagar ? numRecibido : totalPagar) : totalPagar,
        vuelto: currentMetodo?.calcula_vuelto ? vueltoCalculado : 0,
        metodo: currentMetodo?.nombre || 'TRANSFERENCIA BANCARIA',
        fecha: now.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        hora: now.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
        terminal: cajaActiva?.id ? `POS-CAJA #0${cajaActiva.id}` : 'POS-CAJA #01',
        cajero: cajaActiva?.usuario?.username || 'ADMIN',
      });

      showToast(`¡Cobro exitoso! Total: $${totalPagar.toFixed(2)}`, 'success');
      clearCart();
      handleRemoveComprobante();
      setShowTicketModal(true);
      // Recargar catálogo para actualizar existencias de stock
      loadPosData();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsSubmittingVenta(false);
    }
  };

  // 7. Acciones de Ticket / Recibo
  const handleImprimirTicket = () => {
    if (!lastVentaTicket) return;
    try {
      const doc = generateTicketPdf(lastVentaTicket);
      const filename = `Comprobante_Venta_${lastVentaTicket.venta?.id || 'ticket'}.pdf`;
      doc.save(filename);
      showToast('Comprobante descargado en PDF', 'success');
    } catch (err) {
      console.error('Error generando PDF de venta:', err);
      showToast('Error al generar comprobante en PDF', 'error');
    }
  };

  const handleImprimirTermica = () => {
    if (!lastVentaTicket) return;
    try {
      const doc = generateTicketPdf(lastVentaTicket);
      const blobUrl = doc.output('bloburl');
      const printWindow = window.open(blobUrl, '_blank');
      if (printWindow) {
        printWindow.focus();
      }
      showToast('Ticket térmico 80mm listo para imprimir', 'success');
    } catch (err) {
      console.error('Error generando ticket térmico:', err);
      showToast('Error al generar ticket térmico', 'error');
    }
  };

  const handleEnviarWhatsApp = () => {
    if (!lastVentaTicket) return;

    // 1. Descargar automáticamente el PDF oficial
    try {
      const doc = generateTicketPdf(lastVentaTicket);
      const filename = `Comprobante_Venta_${lastVentaTicket.venta?.id || 'ticket'}.pdf`;
      doc.save(filename);
      showToast('Comprobante PDF descargado listo para adjuntar', 'success');
    } catch (err) {
      console.error('Error generando PDF para WhatsApp:', err);
    }

    // 2. Si tiene teléfono, abrir WhatsApp con mensaje
    if (lastVentaTicket.clienteObj?.telefono) {
      const rawPhone = String(lastVentaTicket.clienteObj.telefono).trim();
      let cleanPhone = rawPhone.replace(/\D/g, '');

      if (cleanPhone.startsWith('0')) {
        cleanPhone = '593' + cleanPhone.slice(1);
      } else if (!cleanPhone.startsWith('593')) {
        cleanPhone = '593' + cleanPhone;
      }

      const message =
        `*KAPAP POS & ACADEMY*\n` +
        `*Comprobante Digital de Venta #${lastVentaTicket.venta?.id || ''}*\n` +
        `Fecha: ${lastVentaTicket.fecha}\n\n` +
        `Cliente: ${lastVentaTicket.cliente}\n` +
        `Total Pagado: $${lastVentaTicket.total.toFixed(2)} (${lastVentaTicket.metodo})\n\n` +
        `*Te comparto tu comprobante oficial en formato PDF adjunto.*\n` +
        `_¡Gracias por tu preferencia y por entrenar en KAPAP Academy!_`;

      const encoded = encodeURIComponent(message);
      const waUrl = `https://wa.me/${cleanPhone}?text=${encoded}`;
      window.open(waUrl, '_blank');
    }
  };

  return (
    <div className="pos-container">
      {/* 1. Header de Estado de Caja & Control */}
      <div className="pos-header-bar">
        <div className="pos-caja-status">
          {cajaActiva ? (
            <>
              <span className="caja-status-pill caja-status-pill--open">
                <Unlock size={15} />
                <span>Caja Abierta (ID #{cajaActiva.id})</span>
              </span>
              <span className="caja-balance-text">
                Fondo Inicial: <strong>${Number(cajaActiva.monto_inicial).toFixed(2)}</strong>
              </span>
            </>
          ) : (
            <span className="caja-status-pill caja-status-pill--closed">
              <Lock size={15} />
              <span>Caja Cerrada</span>
            </span>
          )}
        </div>

        <div className="pos-caja-actions">
          <button
            type="button"
            className="btn-devoluciones"
            onClick={() => setShowDevolucionModal(true)}
            title="Gestionar devoluciones de productos y reembolsos por ticket"
          >
            <RotateCcw size={15} />
            <span>Devoluciones / Historial</span>
          </button>

          {cajaActiva ? (
            <button className="btn-caja-close" onClick={() => setShowCerrarCajaModal(true)}>
              <Lock size={15} />
              <span>Cerrar Caja / Arqueo</span>
            </button>
          ) : (
            <button className="btn-caja-open" onClick={() => setShowAbrirCajaModal(true)}>
              <Unlock size={15} />
              <span>Abrir Sesión de Caja</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Workspace Grid: Catálogo + Terminal de Cobro */}
      <div className="pos-workspace-grid">
        {/* Panel Izquierdo: Catálogo Interactivo */}
        <div className="pos-catalog-panel">
          {/* Barra de Búsqueda & Pestañas */}
          <div className="pos-search-filter-row">
            <div className="pos-search-box">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Escanear código de barras o buscar producto/plan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pos-search-input"
              />
            </div>

            <div className="pos-filter-tabs">
              <button
                className={`pos-filter-tab ${selectedCategory === 'ALL' ? 'pos-filter-tab--active' : ''}`}
                onClick={() => setSelectedCategory('ALL')}
              >
                Todos
              </button>
              <button
                className={`pos-filter-tab ${selectedCategory === 'PRODUCTOS' ? 'pos-filter-tab--active' : ''}`}
                onClick={() => setSelectedCategory('PRODUCTOS')}
              >
                Equipamiento
              </button>
              <button
                className={`pos-filter-tab ${selectedCategory === 'PLANES' ? 'pos-filter-tab--active' : ''}`}
                onClick={() => setSelectedCategory('PLANES')}
              >
                Membresías
              </button>
            </div>
          </div>

          {/* Grid de Productos & Planes */}
          {filteredCatalog.length > 0 ? (
            <div className="pos-products-grid">
              {filteredCatalog.map((item) => {
                const isOut = item.tipo === 'PRODUCTO' && item.stock !== undefined && item.stock <= 0;
                const isSinDocente =
                  item.tipo === 'MEMBRESIA' &&
                  (!item.horarios ||
                    item.horarios.length === 0 ||
                    !item.horarios.some(
                      (h) => Boolean(h.instructor && h.instructor.estado !== false && !h.instructor.fecha_cese)
                    ));
                const isDisabled = isOut || isSinDocente;
                const tieneMatricula = item.tipo === 'MEMBRESIA' && item.matricula !== undefined && item.matricula > 0;
                return (
                  <div
                    key={item.key}
                    className={`pos-item-card ${isOut ? 'pos-item-card--out-stock' : ''} ${
                      isSinDocente ? 'pos-item-card--no-docente' : ''
                    }`}
                    onClick={() => !isDisabled && handleCardClick(item)}
                    title={
                      isOut
                        ? 'Sin stock'
                        : isSinDocente
                        ? 'No disponible: sin docente activo asignado'
                        : 'Clic para agregar al carrito'
                    }
                  >
                    <div className="pos-item-badge-row">
                      <div className="pos-item-badge-left">
                        <span
                          className={`pos-item-type-badge ${
                            item.tipo === 'PRODUCTO' ? 'pos-item-type-badge--product' : 'pos-item-type-badge--service'
                          }`}
                        >
                          {item.tipo === 'PRODUCTO' ? 'Producto' : 'Plan'}
                        </span>
                        {item.tipo === 'MEMBRESIA' && (
                          <button
                            type="button"
                            className="pos-plan-calendar-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewHorarioPlan({
                                nombre: item.nombre,
                                servicio_nombre: item.sub || 'Membresía',
                                cupo_maximo: item.cupo_maximo,
                                cupos_ocupados: item.cupos_ocupados,
                                cupos_disponibles: item.cupos_disponibles,
                                horarios: item.horarios || [],
                              });
                            }}
                            title="Ver horarios y calendario de clases de este plan"
                            aria-label="Ver calendario de clases"
                          >
                            <Calendar size={13} />
                          </button>
                        )}
                      </div>

                      {item.tipo === 'PRODUCTO' && item.stock !== undefined && (
                        <span
                          className={`pos-item-stock-pill ${item.stock <= 5 ? 'pos-item-stock-pill--low' : ''}`}
                        >
                          {item.stock > 0 ? `${item.stock} disp.` : 'Agotado'}
                        </span>
                      )}

                      {isSinDocente && (
                        <span className="pos-item-no-docente-pill" title="Disciplina sin instructor activo disponible">
                          ⚠️ Sin Docente
                        </span>
                      )}

                      {item.tipo === 'MEMBRESIA' && !isSinDocente && (
                        <div
                          className={`pos-item-cupo-pill ${item.sin_cupo ? 'pos-item-cupo-pill--full' : ''}`}
                          title={`Cupo: ${item.cupos_ocupados ?? 0} ocupados / ${item.cupo_maximo ?? 0} total (${item.cupos_disponibles ?? 0} disponibles)`}
                        >
                          <Users size={12} />
                          <span>
                            {item.cupo_maximo && item.cupo_maximo > 0
                              ? `${item.cupos_ocupados ?? 0}/${item.cupo_maximo}`
                              : `${item.cupos_ocupados ?? 0} alum.`}
                          </span>
                        </div>
                      )}
                    </div>

                    <h4 className="pos-item-name">{item.nombre}</h4>

                    <div className="pos-item-bottom-row">
                      <div className="pos-item-price-col">
                        <span className="pos-item-price">${item.precio.toFixed(2)}</span>
                        {tieneMatricula && (
                          <span className="pos-item-matricula-subtle">
                            Matrícula: +${Number(item.matricula).toFixed(2)}
                          </span>
                        )}
                      </div>
                      <button
                        className="pos-item-add-btn"
                        aria-label="Agregar"
                        disabled={isDisabled}
                        style={isDisabled ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="pos-empty-catalog">
              <Package size={42} />
              <h4>No se encontraron artículos</h4>
              <p>No hay coincidencias para tu búsqueda en el catálogo actual.</p>
            </div>
          )}
        </div>

        {/* Panel Derecho: Terminal de Cobro & Carrito */}
        <div className="pos-checkout-panel">
          <div className="checkout-header">
            <div className="checkout-title-row">
              <ShoppingCart size={20} className="text-primary" />
              <h3>Terminal de Venta</h3>
              {cart.length > 0 && <span className="cart-items-count-badge">{cart.length} items</span>}
            </div>
            {cart.length > 0 && (
              <button className="btn-clear-cart" onClick={clearCart} title="Vaciar carrito">
                Vaciar
              </button>
            )}
          </div>

          {/* Selector de Cliente Personalizado */}
          <ClientSelector 
            clientes={clientes} 
            selectedCliente={selectedCliente} 
            onSelectCliente={setSelectedCliente} 
          />

          {/* Lista de Artículos en Carrito */}
          {cart.length > 0 ? (
            <div className="cart-items-list">
              {cart.map((item) => (
                <div key={item.id} className="cart-item-row">
                  <div className="cart-item-info">
                    <span className="cart-item-name">{item.nombre}</span>
                    {item.horario_info && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '0.72rem',
                          color: 'var(--primary, #3b82f6)',
                          background: 'rgba(59, 130, 246, 0.08)',
                          padding: '0.1rem 0.4rem',
                          borderRadius: '4px',
                          width: 'fit-content',
                          marginTop: '0.1rem',
                        }}
                      >
                        <Clock size={11} />
                        {item.horario_info}
                      </span>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                      <span className="cart-item-unit-price">
                        ${item.precio.toFixed(2)} c/u
                      </span>
                      {item.incluyeMatricula && Boolean(item.montoMatricula && item.montoMatricula > 0) && (
                        <span className="cart-matricula-tag">
                          Mensualidad: ${Number(item.precioBase || 0).toFixed(2)} + Matrícula: ${Number(item.montoMatricula || 0).toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="cart-item-controls">
                    <button
                      className="qty-btn"
                      onClick={() => updateQuantity(item.id, -1)}
                      title="Disminuir"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="qty-display">{item.cantidad}</span>
                    <button
                      className="qty-btn"
                      onClick={() => updateQuantity(item.id, 1)}
                      title="Aumentar"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <span className="cart-item-subtotal">
                    ${(item.precio * item.cantidad).toFixed(2)}
                  </span>

                  <button
                    className="btn-remove-item"
                    onClick={() => removeFromCart(item.id)}
                    title="Eliminar artículo"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-cart-state">
              <ShoppingCart size={36} />
              <p>Carrito de Cobro Vacío</p>
              <span>Haz clic en un producto o membresía del catálogo para comenzar.</span>
            </div>
          )}

          {/* Método de Pago Selector */}
          <div className="payment-methods-section">
            <span className="payment-section-title">Método de Pago</span>
            <div className="payment-methods-pills">
              {metodosPago.map((m) => {
                const isSelected = selectedMetodoPagoId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`payment-pill-btn ${isSelected ? 'payment-pill-btn--active' : ''}`}
                    onClick={() => setSelectedMetodoPagoId(m.id)}
                  >
                    {m.nombre.toLowerCase().includes('tarjeta') ? (
                      <CreditCard size={17} />
                    ) : m.nombre.toLowerCase().includes('transferencia') ? (
                      <Building2 size={17} />
                    ) : (
                      <DollarSign size={17} />
                    )}
                    <span>{m.nombre}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calculadora de Efectivo y Vuelto */}
          {metodosPago.find((m) => m.id === selectedMetodoPagoId)?.calcula_vuelto && (
            <div className="cash-calc-box">
              <div className="cash-calc-row">
                <span>Efectivo Recibido:</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="$0.00"
                  value={montoRecibido}
                  onChange={(e) => setMontoRecibido(e.target.value)}
                  className="cash-input-field"
                />
              </div>

              <div className="cash-calc-row">
                <span>Cambio / Vuelto:</span>
                <span className="vuelto-amount">${vueltoCalculado.toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Subida de Comprobante / Foto de Pago */}
          {Boolean(metodosPago.find((m) => m.id === selectedMetodoPagoId)?.requiere_imagen ?? metodosPago.find((m) => m.id === selectedMetodoPagoId)?.requiere_comprobante) && (
            <div className="transfer-comprobante-box">
              <div className="transfer-box-header">
                <span className="transfer-box-title">
                  <Camera size={16} className="transfer-icon" />
                  Foto / Comprobante de Pago
                </span>
                <span className="transfer-box-badge">* Obligatorio</span>
              </div>

              {/* Input oculto de archivo */}
              <input
                type="file"
                ref={fileInputRef}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                onChange={handleComprobanteChange}
                className="transfer-hidden-input"
              />

              {!comprobanteFile ? (
                <div
                  className="transfer-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                  title="Seleccionar imagen de comprobante"
                >
                  <Upload size={24} className="transfer-dropzone-icon" />
                  <span className="transfer-dropzone-text">Adjuntar foto o captura de comprobante</span>
                  <span className="transfer-dropzone-hint">PNG, JPG o WEBP (Máx 10MB)</span>
                </div>
              ) : (
                <div className="transfer-preview-card">
                  {comprobantePreview && (
                    <img
                      src={comprobantePreview}
                      alt="Comprobante"
                      className="transfer-thumbnail"
                    />
                  )}
                  <div className="transfer-preview-info">
                    <span className="transfer-preview-name">{comprobanteFile.name}</span>
                    <span className="transfer-preview-status">
                      <CheckCircle2 size={13} />
                      {(comprobanteFile.size / (1024 * 1024)).toFixed(2)} MB · Listo para validar
                    </span>
                  </div>
                  <button
                    type="button"
                    className="transfer-remove-btn"
                    onClick={handleRemoveComprobante}
                    title="Quitar comprobante"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Campo de Descripción / Referencia Obligatoria */}
          {Boolean(metodosPago.find((m) => m.id === selectedMetodoPagoId)?.requiere_referencia) && (
            <div className="transfer-comprobante-box" style={{ marginTop: '0.75rem' }}>
              <div className="transfer-box-header">
                <span className="transfer-box-title">
                  <FileText size={16} className="transfer-icon" />
                  Descripción / Referencia
                </span>
                <span className="transfer-box-badge">* Obligatorio</span>
              </div>
              <input
                type="text"
                placeholder="Ej. Código de transferencia, Nro. de cheque, justificación..."
                value={referenciaTexto}
                onChange={(e) => setReferenciaTexto(e.target.value)}
                className="cash-input-field"
                style={{ width: '100%', marginTop: '8px', padding: '10px 12px', fontSize: '0.92rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-color)' }}
              />
            </div>
          )}

          {/* Bloque de Total y Botón de Cobro */}
          <div className="checkout-totals-block">
            <div className="totals-line-row">
              <span>Subtotal:</span>
              <span>${totalPagar.toFixed(2)}</span>
            </div>
            <div className="totals-grand-total">
              <span className="grand-total-label">Total a Pagar</span>
              <span className="grand-total-amount">${totalPagar.toFixed(2)}</span>
            </div>
          </div>

          <button
            className="btn-complete-sale"
            onClick={handleCompletarVenta}
            disabled={cart.length === 0 || isSubmittingVenta}
          >
            <ReceiptText size={20} />
            <span>
              {isSubmittingVenta
                ? 'Procesando Venta...'
                : `Cobrar $${totalPagar.toFixed(2)}`}
            </span>
          </button>
        </div>
      </div>

      {/* 3. Modal Apertura de Caja */}
      {showAbrirCajaModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>Apertura de Sesión de Caja</h3>
              <button
                className="pos-modal-close-btn"
                onClick={() => setShowAbrirCajaModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAbrirCaja}>
              <div className="pos-modal-body">
                <p className="pos-modal-hint-text">
                  Ingresa el monto de fondo inicial en efectivo con el que arrancará el turno en caja:
                </p>
                <div className="pos-modal-input-group">
                  <label className="pos-modal-input-label">Monto Inicial ($ USD):</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="enterprise-input enterprise-input--lg"
                    value={montoAperturaInput}
                    onChange={(e) => setMontoAperturaInput(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="pos-modal-footer pos-modal-footer--gap">
                <Button variant="secondary" type="button" onClick={() => setShowAbrirCajaModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <Unlock size={16} />
                  <span>Abrir Caja</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Interactivo de Selección y Validación de Horario de Clase */}
      {showHorarioModal && pendingPlanItem && (
        <Modal
          isOpen={showHorarioModal}
          onClose={() => {
            setShowHorarioModal(false);
            setPendingPlanItem(null);
          }}
          title={`Seleccionar Horario de Clase · ${pendingPlanItem.nombre}`}
          icon={<Calendar size={20} className="text-primary" />}
          maxWidth="560px"
          footer={
            <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', gap: '0.75rem' }}>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowHorarioModal(false);
                  setPendingPlanItem(null);
                }}
              >
                Cancelar
              </Button>
            </div>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary, #64748b)' }}>
              Selecciona la franja horaria en la que entrenará el cliente{' '}
              <strong style={{ color: 'var(--text-primary, #1e293b)' }}>{selectedCliente?.nombre}</strong>.
              El sistema verificará automáticamente que no exista colisión de horarios con sus otras membresías activas.
            </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {pendingPlanItem.horarios && pendingPlanItem.horarios.length > 0 ? (
                  pendingPlanItem.horarios.map((h) => {
                    const isFull = Boolean(h.sin_cupo);
                    const cupoTotal = h.cupo_maximo ?? 0;
                    const ocupados = h.cupos_ocupados ?? 0;
                    const disponibles = h.cupos_disponibles ?? Math.max(0, cupoTotal - ocupados);

                    return (
                      <div
                        key={h.id}
                        onClick={() => {
                          if (isFull) {
                            showToast(`El cupo para esta clase está agotado (${ocupados}/${cupoTotal} alumnos).`, 'warning');
                            return;
                          }
                          handleConfirmHorarioSeleccionado(h);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.85rem 1rem',
                          borderRadius: '8px',
                          border: isFull ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--border-color, #e2e8f0)',
                          background: isFull ? 'rgba(239, 68, 68, 0.04)' : 'var(--bg-card, #ffffff)',
                          cursor: isFull ? 'not-allowed' : 'pointer',
                          opacity: isFull ? 0.75 : 1,
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          if (!isFull) {
                            e.currentTarget.style.borderColor = 'var(--primary, #3b82f6)';
                            e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.04)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isFull) {
                            e.currentTarget.style.borderColor = 'var(--border-color, #e2e8f0)';
                            e.currentTarget.style.backgroundColor = 'var(--bg-card, #ffffff)';
                          }
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Calendar size={15} style={{ color: isFull ? 'var(--color-error, #ef4444)' : 'var(--primary, #3b82f6)' }} />
                            <span style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary, #0f172a)' }}>
                              {h.dias}
                            </span>
                            {isFull && (
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  background: 'rgba(239, 68, 68, 0.15)',
                                  color: '#ef4444',
                                  border: '1px solid rgba(239, 68, 68, 0.35)',
                                  borderRadius: '4px',
                                  padding: '0.1rem 0.4rem',
                                  textTransform: 'uppercase',
                                }}
                              >
                                Sin Cupo
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--text-secondary, #64748b)' }}>
                            <Clock size={13} />
                            <span>
                              {h.hora_inicio} - {h.hora_fin}
                            </span>
                            {cupoTotal > 0 && (
                              <span
                                style={{
                                  marginLeft: '0.5rem',
                                  fontSize: '0.75rem',
                                  color: isFull ? 'var(--color-error, #ef4444)' : 'var(--text-muted, #94a3b8)',
                                  fontWeight: isFull ? 600 : 400,
                                }}
                              >
                                · {ocupados}/{cupoTotal} inscritos ({disponibles} disp.)
                              </span>
                            )}
                          </div>
                          {h.instructor && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--color-primary-light, #3b82f6)', marginTop: '0.15rem' }}>
                              <Users size={12} />
                              <span>Instructor: <strong>{h.instructor.nombre}</strong>{h.instructor.cargo ? ` (${h.instructor.cargo})` : ''}</span>
                            </div>
                          )}
                        </div>

                        {isFull ? (
                          <Button variant="secondary" style={{ pointerEvents: 'none', opacity: 0.6, borderColor: '#ef4444', color: '#ef4444' }}>
                            Agotado
                          </Button>
                        ) : (
                          <Button variant="primary" style={{ pointerEvents: 'none' }}>
                            Seleccionar
                          </Button>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted, #94a3b8)' }}>
                    No hay horarios registrados para este servicio.
                  </div>
                )}
              </div>
          </div>
        </Modal>
      )}

      {/* Modal Interactivo de Consulta de Calendario de Clases Semanales (Feedback para el cliente) */}
      {viewHorarioPlan && (() => {
        const franjasPlan: BloqueHorarioClase[] = (viewHorarioPlan.horarios || []).map((h) => ({
          dia: h.dias,
          hora_inicio: h.hora_inicio,
          hora_fin: h.hora_fin,
        }));

        // Contar los días únicos que realmente tienen franjas de clase configuradas
        const distinctActiveDays = new Set(
          franjasPlan.map((f) => (f.dia || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim())
        ).size;

        const effectiveDiasCount = Math.max(previewDiasCount, distinctActiveDays > 0 ? distinctActiveDays : 4);

        const modalMaxWidth =
          effectiveDiasCount <= 4
            ? '1020px'
            : effectiveDiasCount === 5
            ? '1190px'
            : effectiveDiasCount === 6
            ? '1370px'
            : '1540px';

        return (
          <Modal
            isOpen={Boolean(viewHorarioPlan)}
            onClose={() => setViewHorarioPlan(null)}
            title={`Horarios y Calendario de Clases — ${viewHorarioPlan.nombre}`}
            icon={<Calendar size={20} className="text-primary" />}
            maxWidth={modalMaxWidth}
            footer={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <div className="pos-item-cupo-pill" style={{ fontSize: '0.82rem', padding: '0.35rem 0.75rem' }}>
                    <Users size={14} />
                    <span>
                      Cupo General: <strong>{viewHorarioPlan.cupos_ocupados ?? 0}/{viewHorarioPlan.cupo_maximo ?? 0}</strong> alumnos ({viewHorarioPlan.cupos_disponibles ?? 0} disp.)
                    </span>
                  </div>
                </div>
                <Button variant="secondary" onClick={() => setViewHorarioPlan(null)}>
                  Cerrar
                </Button>
              </div>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
              {franjasPlan.length > 0 ? (
                <ClaseHorarioConfigurator
                  value={franjasPlan}
                  onChange={() => {}}
                  onDiasCountChange={setPreviewDiasCount}
                  readOnly={true}
                  showVisibleHoursControls={false}
                />
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem 1.5rem', background: 'rgba(15, 23, 42, 0.4)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--color-border)' }}>
                  <Calendar size={40} style={{ color: 'var(--color-text-dim)', marginBottom: '0.75rem' }} />
                  <h4 style={{ margin: '0 0 0.4rem 0', color: 'var(--color-text-main)' }}>Sin horarios asignados</h4>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                    Esta disciplina aún no tiene horarios de clase registrados en el catálogo. Configúralos desde el módulo de Disciplinas y Servicios.
                  </p>
                </div>
              )}
            </div>
          </Modal>
        );
      })()}

      {/* 4. Modal Avanzado de Arqueo & Control de Caja */}
      {showCerrarCajaModal && cajaActiva && (
        <ControlCajaModal
          isOpen={showCerrarCajaModal}
          onClose={() => setShowCerrarCajaModal(false)}
          cajaId={cajaActiva.id}
          onConfirmCierre={handleCerrarCaja}
          showToast={showToast}
        />
      )}

      {/* 5. Modal Ticket / Recibo de Venta Exitosa Reutilizable */}
      {showTicketModal && lastVentaTicket && (() => {
        const now = new Date();
        const h = String(now.getHours()).padStart(2, '0');
        const m = String(now.getMinutes()).padStart(2, '0');
        const s = String(now.getSeconds()).padStart(2, '0');
        const period = now.getHours() >= 12 ? 'p. m.' : 'a. m.';
        const horaFormatted = `${h}:${m}:${s} ${period}`;

        const itemsConsolidados = (lastVentaTicket.items || []).map((it: any) => ({
          id: it.id,
          cantidad: it.cantidadOriginal !== undefined ? it.cantidadOriginal : it.cantidad,
          cantidadOriginal: it.cantidadOriginal !== undefined ? it.cantidadOriginal : it.cantidad,
          cantidadDevuelta: it.cantidadDevuelta || 0,
          cantidadRestante: it.cantidadRestante !== undefined ? it.cantidadRestante : it.cantidad,
          montoDevuelto: it.montoDevuelto || 0,
          nombre: it.nombre,
          categoria: it.tipo === 'MEMBRESIA' || it.esMembresia ? 'Entrenamiento' : 'Equipamiento',
          esMembresia: it.tipo === 'MEMBRESIA' || it.esMembresia,
          precioUnitario: it.precio,
          subtotal: it.precio * (it.cantidadOriginal !== undefined ? it.cantidadOriginal : it.cantidad),
        }));

        const receiptData: ReceiptData = {
          id: lastVentaTicket.venta?.id || '---',
          fecha: now.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' }),
          hora: horaFormatted,
          cajaTerminal: cajaActiva?.id ? `POS-CAJA #0${cajaActiva.id}` : 'POS-CAJA #01',
          cajero: cajaActiva?.usuario?.username || 'Cajero POS',
          cliente: {
            nombre: lastVentaTicket.cliente || 'Consumidor Final',
            cedula: lastVentaTicket.clienteObj?.cedula || null,
            telefono: lastVentaTicket.clienteObj?.telefono || null,
            esMiembro: Boolean(lastVentaTicket.clienteObj?.id),
          },
          metodoPago: lastVentaTicket.metodo || 'Efectivo / Caja',
          desembolsoMetodo: lastVentaTicket.desembolsoMetodo,
          items: itemsConsolidados,
          subtotal: lastVentaTicket.totalOriginal !== undefined ? lastVentaTicket.totalOriginal : lastVentaTicket.total,
          iva: 0,
          total: lastVentaTicket.totalNeto !== undefined ? lastVentaTicket.totalNeto : lastVentaTicket.total,
          totalOriginal: lastVentaTicket.totalOriginal !== undefined ? lastVentaTicket.totalOriginal : lastVentaTicket.total,
          totalReembolsado: lastVentaTicket.totalReembolsado || 0,
          totalNeto: lastVentaTicket.totalNeto !== undefined ? lastVentaTicket.totalNeto : lastVentaTicket.total,
          esActualizada: Boolean(lastVentaTicket.esActualizada),
        };

        return (
          <Modal
            isOpen={showTicketModal}
            onClose={() => setShowTicketModal(false)}
            title={receiptData.totalReembolsado && receiptData.totalReembolsado > 0 ? "Comprobante de Devolución" : "Comprobante de Venta"}
            icon={<CheckCircle2 size={20} className="text-success" />}
            maxWidth="640px"
            footer={
              <div className="receipt-actions-bar">
                <button
                  type="button"
                  className="btn-receipt-action btn-receipt-print"
                  onClick={handleImprimirTicket}
                  title="Descargar comprobante oficial en PDF"
                >
                  <Printer size={16} />
                  <span>Imprimir Ticket</span>
                </button>

                <button
                  type="button"
                  className="btn-receipt-action btn-receipt-thermal"
                  onClick={handleImprimirTermica}
                  title="Imprimir ticket para impresora térmica de 80mm"
                >
                  <FileText size={16} />
                  <span>Térmica (80mm)</span>
                </button>

                <button
                  type="button"
                  className="btn-receipt-action btn-receipt-share"
                  onClick={handleEnviarWhatsApp}
                  title="Compartir comprobante vía WhatsApp"
                >
                  <MessageCircle size={16} />
                  <span>Compartir</span>
                </button>
              </div>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
              <ReceiptInvoice data={receiptData} />
            </div>
          </Modal>
        );
      })()}

      {/* Modal de Devoluciones y Reembolsos */}
      <DevolucionModal
        isOpen={showDevolucionModal}
        onClose={() => setShowDevolucionModal(false)}
        onDevolucionExitosa={async (ventaId: number) => {
          loadPosData();
          setShowDevolucionModal(false);
          try {
            const res = await fetchApi<any>(`/ventas/${ventaId}`);
            if (res && res.data) {
              const v = res.data;
              const sumReembolsos = Number(v.total_reembolsado || 0);
              const totalOrig = v.total_original !== undefined ? Number(v.total_original) : Number(v.total);
              const totalNeto = v.total_neto !== undefined ? Number(v.total_neto) : Math.max(0, totalOrig - sumReembolsos);
              const esParcial = sumReembolsos > 0;

              // Mapear ítems completos con desglose de cantidades originales y devueltas
              const mappedItems = (v.detalles || []).map((det: any) => {
                const isMemb = !det.producto_id || !det.producto;
                let nombre = det.producto?.nombre;
                if (det.producto) {
                  const presNombre = det.producto.presentacion?.nombre;
                  nombre = presNombre ? `${det.producto.nombre} - ${presNombre}` : det.producto.nombre;
                } else if (!nombre) {
                  const plan = v.membresia?.plan;
                  if (plan?.servicio?.nombre) {
                    nombre = `${plan.servicio.nombre} - ${plan.tipo_plan}`;
                  } else if (plan?.tipo_plan) {
                    nombre = `Plan ${plan.tipo_plan}`;
                  } else if (v.tipo_venta === 'MEMBRESIA') {
                    nombre = 'Plan mensual de boxeo - MENSUAL';
                  } else {
                    nombre = 'Servicio / Membresía';
                  }
                }
                const cantDevuelta = (det.devoluciones || []).reduce((acc: number, d: any) => acc + d.cantidad_devuelta, 0);
                const cantRestante = Math.max(0, det.cantidad - cantDevuelta);
                const unitPrice = Number(det.precio_unitario || 0);
                const montoDevuelto = (det.devoluciones || []).reduce((acc: number, d: any) => acc + (Number(d.monto_reembolsado || 0) / 100), 0);

                return {
                  id: String(det.id),
                  tipo: isMemb ? 'MEMBRESIA' : 'PRODUCTO',
                  producto_id: det.producto_id || undefined,
                  nombre,
                  precio: unitPrice,
                  cantidad: det.cantidad,
                  cantidadOriginal: det.cantidad,
                  cantidadDevuelta: cantDevuelta,
                  cantidadRestante: cantRestante,
                  montoDevuelto: montoDevuelto > 0 ? montoDevuelto : cantDevuelta * unitPrice,
                  esMembresia: isMemb,
                };
              });

              const now = new Date();
              const paymentMethodName = v.pagos?.[0]?.metodo_pago?.nombre || 'EFECTIVO / CAJA';
              const metodoDesembolso = (v.devoluciones || [])[0]?.metodo_pago?.nombre;

              setLastVentaTicket({
                venta: v,
                cliente: v.cliente?.nombre || 'Consumidor Final',
                clienteObj: v.cliente ? { ...v.cliente } : null,
                items: mappedItems,
                total: totalNeto,
                totalOriginal: totalOrig,
                totalReembolsado: sumReembolsos,
                totalNeto: totalNeto,
                desembolsoMetodo: metodoDesembolso,
                pagado: totalNeto,
                vuelto: 0,
                metodo: paymentMethodName,
                fecha: now.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' }),
                hora: now.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
                terminal: v.caja?.id ? `POS-CAJA #0${v.caja.id}` : (cajaActiva?.id ? `POS-CAJA #0${cajaActiva.id}` : 'POS-CAJA #01'),
                cajero: v.caja?.usuario?.username || cajaActiva?.usuario?.username || 'ADMIN',
                esActualizada: esParcial,
              });

              setShowTicketModal(true);
            }
          } catch (err: any) {
            console.error('Error al cargar venta actualizada para comprobante POS:', err);
          }
        }}
      />
    </div>
  );
};
