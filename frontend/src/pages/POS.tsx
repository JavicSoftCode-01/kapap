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
  Users,
  Printer,
  X,
  ArrowRight,
  MessageCircle,
  Upload,
  ChevronDown,
} from 'lucide-react';
import { Button } from '../components/Button';
import { generateTicketPdf } from '../utils/generatePdfTicket';
import './POS.css';

interface Producto {
  id: number;
  nombre: string;
  codigo_barras?: string;
  pvp: number | string;
  stock: number;
  marca?: { nombre: string };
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Custom Client Dropdown State
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [clientSearchTerm, setClientSearchTerm] = useState('');
  const clientDropdownRef = useRef<HTMLDivElement>(null);

  // Click outside para cerrar el dropdown de clientes
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        clientDropdownRef.current &&
        !clientDropdownRef.current.contains(event.target as Node)
      ) {
        setShowClientDropdown(false);
      }
    };
    if (showClientDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showClientDropdown]);

  // Modals
  const [showAbrirCajaModal, setShowAbrirCajaModal] = useState(false);
  const [showCerrarCajaModal, setShowCerrarCajaModal] = useState(false);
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

      // Métodos de Pago (Solo Efectivo y Transferencia)
      try {
        const metRes = await fetchApi('/metodos-pago');
        if (metRes.data && Array.isArray(metRes.data) && metRes.data.length > 0) {
          const mapped = metRes.data
            .filter(
              (m: any) =>
                !m.nombre.toLowerCase().includes('tarjeta') &&
                m.activo !== false &&
                m.eliminado !== true
            )
            .map((m: any) => ({
              id: m.id,
              nombre: m.nombre,
              calcula_vuelto: m.nombre.toLowerCase().includes('efectivo'),
              requiere_comprobante: m.nombre.toLowerCase().includes('transferencia'),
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
          items.push({
            key: `prod-${p.id}`,
            tipo: 'PRODUCTO',
            id: p.id,
            nombre: p.nombre,
            precio: Number(p.pvp || 0),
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

  // Catálogo de Clientes Filtrados para el Dropdown
  const filteredDropdownClientes = useMemo(() => {
    if (!clientSearchTerm.trim()) return clientes;
    const term = clientSearchTerm.toLowerCase().trim();
    return clientes.filter(
      (c) =>
        c.nombre.toLowerCase().includes(term) ||
        (c.cedula && c.cedula.includes(term)) ||
        (c.telefono && c.telefono.includes(term))
    );
  }, [clientes, clientSearchTerm]);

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
    const isTransferencia = currentMetodo?.nombre.toLowerCase().includes('transferencia');

    if (currentMetodo?.calcula_vuelto && numRecibido < totalPagar) {
      showToast(`El monto recibido ($${numRecibido.toFixed(2)}) es menor al total ($${totalPagar.toFixed(2)})`, 'warning');
      return;
    }

    // Regla de Seguridad Obligatoria: Transferencia requiere comprobante
    if (isTransferencia && !comprobanteFile) {
      showToast('⚠️ Debes adjuntar la imagen del comprobante de transferencia antes de cobrar.', 'warning');
      return;
    }

    setIsSubmittingVenta(true);
    try {
      let comprobanteUrl: string | null = null;

      // 1. Subir la imagen de la transferencia si aplica
      if (isTransferencia && comprobanteFile) {
        try {
          const uploadRes = await uploadFileApi('/uploads/comprobante', comprobanteFile, 'comprobante');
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
            vuelto: isTransferencia ? 0 : vueltoCalculado,
            comprobante_url: comprobanteUrl,
          },
        ],
      };

      const res = await fetchApi('/ventas', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      // Guardar ticket y mostrar recibo
      setLastVentaTicket({
        venta: res.data,
        cliente: selectedCliente?.nombre || 'Consumidor Final',
        clienteObj: selectedCliente ? { ...selectedCliente } : null,
        items: [...cart],
        total: totalPagar,
        pagado: isTransferencia ? totalPagar : (numRecibido > totalPagar ? numRecibido : totalPagar),
        vuelto: isTransferencia ? 0 : vueltoCalculado,
        metodo: currentMetodo?.nombre || 'Efectivo',
        fecha: new Date().toLocaleString('es-EC'),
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

  // 7. Enviar Comprobante a WhatsApp y Descargar PDF
  const handleEnviarWhatsApp = () => {
    if (!lastVentaTicket || !lastVentaTicket.clienteObj?.telefono) return;

    // 1. Descargar automáticamente el PDF oficial
    try {
      const doc = generateTicketPdf(lastVentaTicket);
      const filename = `Comprobante_Venta_${lastVentaTicket.venta?.id || 'ticket'}.pdf`;
      doc.save(filename);
      showToast('Comprobante PDF descargado listo para adjuntar', 'success');
    } catch (err) {
      console.error('Error generando PDF para WhatsApp:', err);
    }

    // 2. Normalizar número de teléfono (Ecuador +593)
    const rawPhone = String(lastVentaTicket.clienteObj.telefono).trim();
    let cleanPhone = rawPhone.replace(/\D/g, '');

    if (cleanPhone.startsWith('0')) {
      cleanPhone = '593' + cleanPhone.slice(1);
    } else if (!cleanPhone.startsWith('593')) {
      cleanPhone = '593' + cleanPhone;
    }

    // 3. Mensaje limpio sin emojis con símbolos rotos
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
          <div className="custom-client-dropdown-container" ref={clientDropdownRef}>
            <button
              type="button"
              className={`custom-client-trigger ${showClientDropdown ? 'custom-client-trigger--open' : ''}`}
              onClick={() => setShowClientDropdown(!showClientDropdown)}
              title="Seleccionar cliente o alumno"
            >
              <div className="custom-client-trigger-left">
                <Users size={18} className="custom-client-trigger-icon" />
                <div className="custom-client-trigger-details">
                  <span className="custom-client-trigger-name">
                    {selectedCliente ? selectedCliente.nombre : 'Consumidor Final'}
                  </span>
                  <span className="custom-client-trigger-sub">
                    {selectedCliente
                      ? `CI: ${selectedCliente.cedula} ${selectedCliente.telefono ? `· Tel: ${selectedCliente.telefono}` : ''}`
                      : 'Venta Mostrador (General)'}
                  </span>
                </div>
              </div>
              <ChevronDown
                size={16}
                className={`custom-client-chevron ${showClientDropdown ? 'custom-client-chevron--rotated' : ''}`}
              />
            </button>

            {/* Menú Desplegable Personalizado */}
            {showClientDropdown && (
              <div className="custom-client-menu">
                <div className="custom-client-search-wrapper">
                  <Search size={14} className="custom-client-search-icon" />
                  <input
                    type="text"
                    placeholder="Buscar por nombre - cédula - teléfono..."
                    value={clientSearchTerm}
                    onChange={(e) => setClientSearchTerm(e.target.value)}
                    className="custom-client-search-input"
                    autoFocus
                  />
                  {clientSearchTerm && (
                    <button
                      type="button"
                      className="custom-client-search-clear"
                      onClick={() => setClientSearchTerm('')}
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                <div className="custom-client-options-list">
                  {/* Opción Consumidor Final */}
                  <div
                    className={`custom-client-option ${!selectedCliente ? 'custom-client-option--selected' : ''}`}
                    onClick={() => {
                      setSelectedCliente(null);
                      setShowClientDropdown(false);
                      setClientSearchTerm('');
                    }}
                  >
                    <div className="custom-client-avatar custom-client-avatar--cf">
                      CF
                    </div>
                    <div className="custom-client-option-info">
                      <span className="custom-client-option-name">Consumidor Final</span>
                      <span className="custom-client-option-meta">Venta mostrador sin registro</span>
                    </div>
                    {!selectedCliente && (
                      <CheckCircle2 size={16} className="custom-client-check-icon" />
                    )}
                  </div>

                  {/* Lista de Alumnos / Clientes */}
                  {filteredDropdownClientes.map((c) => {
                    const isSelected = selectedCliente?.id === c.id;
                    const initial = c.nombre.trim().charAt(0).toUpperCase();
                    return (
                      <div
                        key={c.id}
                        className={`custom-client-option ${isSelected ? 'custom-client-option--selected' : ''}`}
                        onClick={() => {
                          setSelectedCliente(c);
                          setShowClientDropdown(false);
                          setClientSearchTerm('');
                        }}
                      >
                        <div className="custom-client-avatar">
                          {initial}
                        </div>
                        <div className="custom-client-option-info">
                          <span className="custom-client-option-name">{c.nombre}</span>
                          <span className="custom-client-option-meta">
                            CI: {c.cedula} {c.telefono ? `· Tel: ${c.telefono}` : ''}
                          </span>
                        </div>
                        {isSelected && (
                          <CheckCircle2 size={16} className="custom-client-check-icon" />
                        )}
                      </div>
                    );
                  })}

                  {filteredDropdownClientes.length === 0 && (
                    <div className="custom-client-empty">
                      <span>No se encontró ningún alumno con "{clientSearchTerm}"</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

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

          {/* Subida de Comprobante de Transferencia */}
          {metodosPago.find((m) => m.id === selectedMetodoPagoId)?.requiere_comprobante && (
            <div className="transfer-comprobante-box">
              <div className="transfer-box-header">
                <span className="transfer-box-title">
                  <Building2 size={16} style={{ color: 'var(--color-primary)' }} />
                  Comprobante de Transferencia
                </span>
                <span className="transfer-box-badge">* Obligatorio</span>
              </div>

              {/* Input oculto de archivo */}
              <input
                type="file"
                ref={fileInputRef}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                onChange={handleComprobanteChange}
                style={{ display: 'none' }}
              />

              {!comprobanteFile ? (
                <div
                  className="transfer-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                  title="Seleccionar imagen de la transferencia"
                >
                  <Upload size={24} className="transfer-dropzone-icon" />
                  <span className="transfer-dropzone-text">Adjuntar captura de transferencia</span>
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
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: 0 }}>
                  Ingresa el monto de fondo inicial en efectivo con el que arrancará el turno en caja:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Monto Inicial ($ USD):</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="enterprise-input"
                    value={montoAperturaInput}
                    onChange={(e) => setMontoAperturaInput(e.target.value)}
                    required
                    style={{ fontSize: '1.2rem', fontWeight: 800 }}
                  />
                </div>
              </div>
              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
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
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: 0 }}>
                ¿Estás seguro de que deseas cerrar el turno de la <strong>Caja #{cajaActiva.id}</strong>?
              </p>
              <div
                style={{
                  background: 'var(--color-bg-main)',
                  padding: '1rem',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span>Fondo Inicial:</span>
                  <strong>${Number(cajaActiva.monto_inicial).toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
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

      {/* 5. Modal Ticket / Recibo de Venta Exitosa */}
      {showTicketModal && lastVentaTicket && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={22} className="text-success" />
                <h3>Comprobante de Venta</h3>
              </div>
              <button
                className="pos-modal-close-btn"
                onClick={() => setShowTicketModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ticket-receipt-card">
              <div className="ticket-brand">
                <h4>KAPAP POS & ACADEMY</h4>
                <span>Sistema de Gestión de Artes Marciales</span>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', marginTop: '0.25rem' }}>
                  Venta #{lastVentaTicket.venta?.id || '---'} · {lastVentaTicket.fecha}
                </div>
              </div>

              <div className="ticket-lines">
                <div className="ticket-line">
                  <span>Cliente:</span>
                  <strong style={{ textAlign: 'right', maxWidth: '65%', wordBreak: 'break-word' }}>
                    {lastVentaTicket.cliente}
                  </strong>
                </div>
                {lastVentaTicket.clienteObj?.cedula && (
                  <div className="ticket-line">
                    <span>Cédula:</span>
                    <strong>{lastVentaTicket.clienteObj.cedula}</strong>
                  </div>
                )}
                {lastVentaTicket.clienteObj?.telefono && (
                  <div className="ticket-line">
                    <span>Teléfono:</span>
                    <strong>{lastVentaTicket.clienteObj.telefono}</strong>
                  </div>
                )}
                <div className="ticket-line">
                  <span>Método Pago:</span>
                  <strong>{lastVentaTicket.metodo}</strong>
                </div>
              </div>

              <div style={{ borderTop: '1px dashed var(--color-border)', margin: '0.25rem 0' }}></div>

              <div className="ticket-lines">
                {lastVentaTicket.items.map((it: CartItem) => (
                  <div key={it.id} className="ticket-line">
                    <span>
                      {it.cantidad}x {it.nombre}
                    </span>
                    <span>${(it.precio * it.cantidad).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px dashed var(--color-border)', margin: '0.25rem 0' }}></div>

              <div className="ticket-lines" style={{ fontSize: '1rem', fontWeight: 800 }}>
                <div className="ticket-line" style={{ color: 'var(--color-primary)' }}>
                  <span>TOTAL:</span>
                  <span>${lastVentaTicket.total.toFixed(2)}</span>
                </div>
                {lastVentaTicket.vuelto > 0 && (
                  <div className="ticket-line" style={{ color: 'var(--color-success)', fontSize: '0.9rem' }}>
                    <span>VUELTO:</span>
                    <span>${lastVentaTicket.vuelto.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pos-modal-footer">
              {/* Botón Dinámico de WhatsApp (Solo si la venta fue a un cliente registrado con teléfono) */}
              {lastVentaTicket.clienteObj && lastVentaTicket.clienteObj.telefono && (
                <button
                  type="button"
                  className="btn-pos-whatsapp"
                  onClick={handleEnviarWhatsApp}
                  title={`Enviar comprobante a WhatsApp (+593 ${lastVentaTicket.clienteObj.telefono})`}
                >
                  <MessageCircle size={16} />
                  <span>Enviar a WhatsApp</span>
                </button>
              )}

              <Button
                variant="secondary"
                onClick={() => {
                  window.print();
                }}
                title="Imprimir ticket físico"
              >
                <Printer size={16} />
                <span>Imprimir Ticket</span>
              </Button>

              <Button onClick={() => setShowTicketModal(false)}>
                <span>Nueva Venta</span>
                <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
