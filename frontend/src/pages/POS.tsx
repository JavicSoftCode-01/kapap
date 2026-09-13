import React, { useState, useEffect, useMemo, useRef } from 'react';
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
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { ReceiptInvoice, type ReceiptData } from '../components/ReceiptInvoice';
import { generateTicketPdf } from '../utils/generatePdfTicket';
import { ClientSelector } from '../components/ClientSelector';
import { DevolucionModal } from '../components/DevolucionModal';
import './styles/POS.css';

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

interface PlanServicio {
  id: number;
  nombre: string;
  tipo_plan: string;
  precio: number | string;
  servicio_nombre: string;
}

interface Cliente {
  id: number;
  nombre: string;
  cedula: string;
  telefono: string;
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
  id: string; // unique cart key (prod-1, plan-2)
  tipo: 'PRODUCTO' | 'MEMBRESIA';
  producto_id?: number;
  plan_id?: number;
  nombre: string;
  precio: number;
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
  const loadPosData = async () => {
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

      // Servicios con planes
      const servRes = await fetchApi('/servicios');
      const planesList: PlanServicio[] = [];
      if (servRes.data && Array.isArray(servRes.data)) {
        servRes.data.forEach((s: any) => {
          if (s.planes && Array.isArray(s.planes)) {
            s.planes.forEach((p: any) => {
              planesList.push({
                id: p.id,
                nombre: `${s.nombre} - ${p.tipo_plan}`,
                tipo_plan: p.tipo_plan,
                precio: p.precio,
                servicio_nombre: s.nombre,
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
          if (!selectedMetodoPagoId || !mapped.some((m: any) => m.id === selectedMetodoPagoId)) {
            setSelectedMetodoPagoId(mapped[0]?.id || 1);
          }
        }
      } catch (err) {
        console.error('Error cargando métodos de pago:', err);
      }
    } catch (err: any) {
      showToast('Error al cargar la información del punto de venta', 'error');
    }
  };

  useEffect(() => {
    loadPosData();
  }, []);

  // 2. Catálogo Filtrado
  const filteredCatalog = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    const items: Array<{
      key: string;
      tipo: 'PRODUCTO' | 'MEMBRESIA';
      id: number;
      nombre: string;
      precio: number;
      stock?: number;
      sub: string;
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
        if (!term || s.nombre.toLowerCase().includes(term) || s.servicio_nombre.toLowerCase().includes(term)) {
          items.push({
            key: `plan-${s.id}`,
            tipo: 'MEMBRESIA',
            id: s.id,
            nombre: s.nombre,
            precio: Number(s.precio || 0),
            sub: 'Disciplina / Membresía',
          });
        }
      });
    }

    return items;
  }, [productos, serviciosPlanes, searchTerm, selectedCategory]);

  // 3. Carrito: Agregar / Modificar
  const addToCart = (item: {
    key: string;
    tipo: 'PRODUCTO' | 'MEMBRESIA';
    id: number;
    nombre: string;
    precio: number;
    stock?: number;
  }) => {
    if (item.tipo === 'PRODUCTO' && item.stock !== undefined && item.stock <= 0) {
      showToast(`El producto "${item.nombre}" no tiene stock disponible`, 'warning');
      return;
    }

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
          nombre: item.nombre,
          precio: item.precio,
          cantidad: 1,
          maxStock: item.stock,
        },
      ];
    });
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

  const handleCerrarCaja = async () => {
    if (!cajaActiva) return;
    try {
      await fetchApi(`/cajas/${cajaActiva.id}/cierre`, {
        method: 'POST',
      });
      setCajaActiva(null);
      setShowCerrarCajaModal(false);
      showToast('Caja cerrada y arqueo finalizado correctamente', 'info');
      window.dispatchEvent(new Event('caja-status-changed'));
    } catch (err: any) {
      showToast(err.message, 'error');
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

    // Regla de Negocio: Membresías requieren cliente registrado (No Consumidor Final)
    const tieneMembresia = cart.some((c) => c.tipo === 'MEMBRESIA');
    if (tieneMembresia && (!selectedCliente || !selectedCliente.id)) {
      showToast('⚠️ Las membresías y planes de entrenamiento solo pueden venderse a personas registradas. Por favor, selecciona o registra al alumno/cliente antes de cobrar.', 'warning');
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
                return (
                  <div
                    key={item.key}
                    className={`pos-item-card ${isOut ? 'pos-item-card--out-stock' : ''}`}
                    onClick={() => !isOut && addToCart(item)}
                    title={isOut ? 'Sin stock' : 'Clic para agregar al carrito'}
                  >
                    <div className="pos-item-badge-row">
                      <span
                        className={`pos-item-type-badge ${
                          item.tipo === 'PRODUCTO' ? 'pos-item-type-badge--product' : 'pos-item-type-badge--service'
                        }`}
                      >
                        {item.tipo === 'PRODUCTO' ? 'Producto' : 'Plan'}
                      </span>
                      {item.stock !== undefined && (
                        <span
                          className={`pos-item-stock-pill ${item.stock <= 5 ? 'pos-item-stock-pill--low' : ''}`}
                        >
                          {item.stock > 0 ? `${item.stock} disp.` : 'Agotado'}
                        </span>
                      )}
                    </div>

                    <h4 className="pos-item-name">{item.nombre}</h4>

                    <div className="pos-item-bottom-row">
                      <span className="pos-item-price">${item.precio.toFixed(2)}</span>
                      <button className="pos-item-add-btn" aria-label="Agregar">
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
                    <span className="cart-item-unit-price">${item.precio.toFixed(2)} c/u</span>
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

      {/* 4. Modal Cierre de Caja / Arqueo */}
      {showCerrarCajaModal && cajaActiva && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>Arqueo & Cierre de Caja</h3>
              <button
                className="pos-modal-close-btn"
                onClick={() => setShowCerrarCajaModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="pos-modal-body">
              <p className="pos-modal-hint-text">
                ¿Estás seguro de que deseas cerrar el turno de la <strong>Caja #{cajaActiva.id}</strong>?
              </p>
              <div className="caja-close-details">
                <div className="flex-justify-between mb-xs">
                  <span>Fondo Inicial:</span>
                  <strong>${Number(cajaActiva.monto_inicial).toFixed(2)}</strong>
                </div>
                <div className="flex-justify-between">
                  <span>Cajero Responsable:</span>
                  <strong>@{cajaActiva.usuario?.username || 'Usuario'}</strong>
                </div>
              </div>
            </div>
            <div className="pos-modal-footer">
              <Button variant="secondary" onClick={() => setShowCerrarCajaModal(false)}>
                Cancelar
              </Button>
              <Button variant="danger" onClick={handleCerrarCaja}>
                <Lock size={16} />
                <span>Confirmar Cierre de Caja</span>
              </Button>
            </div>
          </div>
        </div>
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
