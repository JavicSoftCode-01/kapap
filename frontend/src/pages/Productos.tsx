import React, { useEffect, useState, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Package,
  Plus,
  ArrowUpDown,
  History,
  DollarSign,
  AlertTriangle,
  Search,
  Edit2,
  Trash2,
  Boxes,
  Barcode,
  Calendar,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { DetailModal } from '../components/DetailModal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { Toggle } from '../components/Toggle';
import { FieldHint } from '../components/FieldHint';
import { EnterpriseDatePicker } from '../components/EnterpriseDatePicker';
import { Table, type Column } from '../components/Table';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import './styles/Productos.css';

interface Marca {
  id: number;
  nombre: string;
}

interface Proveedor {
  id: number;
  nombre_empresa: string;
}

interface Categoria {
  id: number;
  nombre: string;
}

interface Presentacion {
  id: number;
  nombre: string;
}

interface Producto {
  id: number;
  nombre: string;
  codigo_barras?: string | null;
  marca_id: number;
  proveedor_id: number;
  categoria_id?: number | null;
  presentacion_id?: number | null;
  precio_costo: number; // En centavos
  precio_1: number;     // En centavos
  precio_2: number;     // En centavos
  precio_3: number;     // En centavos
  precio_4: number;     // En centavos
  stock: number;
  stock_minimo: number;
  es_perecedero: boolean;
  fecha_vencimiento?: string | null;
  estado?: boolean;
  alerta_stock?: boolean;
  alerta_caducidad?: boolean;
  dias_para_caducar?: number | null;
  marca?: Marca;
  proveedor?: Proveedor;
  categoria?: Categoria;
  presentacion?: Presentacion;
}

interface MovimientoKardex {
  id: number;
  producto_id: number;
  tipo: 'ENTRADA' | 'SALIDA_VENTA' | 'AJUSTE_MERMA' | 'SALIDA' | 'ENTRADA_DEVOLUCION';
  cantidad: number;
  motivo: string;
  lote?: string | null;
  fecha_caducidad?: string | null;
  fecha_creacion: string;
  producto?: { id: number; nombre: string; es_perecedero?: boolean };
  usuario?: { id: number; username: string };
}

export const Productos: React.FC = () => {
  const { showToast } = useToast();
  const location = useLocation();

  // Data states
  const [productos, setProductos] = useState<Producto[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [presentaciones, setPresentaciones] = useState<Presentacion[]>([]);
  const [movimientosGlobales, setMovimientosGlobales] = useState<MovimientoKardex[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_STOCK' | 'PERECEDEROS'>('ALL');

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Modals state
  const [showProductoModal, setShowProductoModal] = useState(false);
  const [editingProducto, setEditingProducto] = useState<Producto | null>(null);

  // Form states for Producto (los inputs manejan dólares con decimales tipo "10.50")
  const [prodNombre, setProdNombre] = useState('');
  const [prodCodigo, setProdCodigo] = useState('');
  const [prodMarcaId, setProdMarcaId] = useState<string>('');
  const [prodProveedorId, setProdProveedorId] = useState<string>('');
  const [prodCategoriaId, setProdCategoriaId] = useState<string>('');
  const [prodPresentacionId, setProdPresentacionId] = useState<string>('');
  const [prodPrecioCosto, setProdPrecioCosto] = useState('10.00');
  const [prodPrecio1, setProdPrecio1] = useState('18.00');
  const [prodPrecio2, setProdPrecio2] = useState('16.00');
  const [prodPrecio3, setProdPrecio3] = useState('15.00');
  const [prodPrecio4, setProdPrecio4] = useState('14.00');
  const [prodStockInicial, setProdStockInicial] = useState('10');
  const [prodStockMinimo, setProdStockMinimo] = useState('5');
  const [prodEsPerecedero, setProdEsPerecedero] = useState(false);
  const [prodFechaVencimiento, setProdFechaVencimiento] = useState('');
  const [prodLoteInicial, setProdLoteInicial] = useState('');

  // Form states for Kardex Movement / Merma Modal
  const [showKardexModal, setShowKardexModal] = useState(false);
  const [kardexProductoId, setKardexProductoId] = useState<number | null>(null);
  const [kardexSubTab, setKardexSubTab] = useState<'ENTRADA' | 'AJUSTE_MERMA' | 'HISTORIAL'>('ENTRADA');
  const [kardexCantidad, setKardexCantidad] = useState('5');
  const [kardexMotivo, setKardexMotivo] = useState('');
  const [kardexLote, setKardexLote] = useState('');
  const [kardexFechaCaducidad, setKardexFechaCaducidad] = useState('');

  // History modal for specific product
  const [showProductHistoryModal, setShowProductHistoryModal] = useState(false);
  const [productHistory, setProductHistory] = useState<MovimientoKardex[]>([]);
  const [historyTargetProduct, setHistoryTargetProduct] = useState<Producto | null>(null);

  // Detail modal for read-only row click
  const [selectedProductoForDetail, setSelectedProductoForDetail] = useState<Producto | null>(null);

  // 1. Cargar datos iniciales
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [prodRes, marcasRes, provRes, catRes, presRes] = await Promise.all([
        fetchApi('/productos'),
        fetchApi('/marcas').catch(() => ({ data: [] })),
        fetchApi('/proveedores').catch(() => ({ data: [] })),
        fetchApi('/categorias').catch(() => ({ data: [] })),
        fetchApi('/presentaciones').catch(() => ({ data: [] })),
      ]);

      setProductos(prodRes.data || []);
      setMarcas(marcasRes.data || []);
      setProveedores(provRes.data || []);
      setCategorias(catRes.data || []);
      setPresentaciones(presRes.data || []);

      // Preseleccionar catálogos por defecto si están disponibles
      if (marcasRes.data && marcasRes.data.length > 0 && !prodMarcaId) {
        setProdMarcaId(String(marcasRes.data[0].id));
      }
      if (provRes.data && provRes.data.length > 0 && !prodProveedorId) {
        setProdProveedorId(String(provRes.data[0].id));
      }
      if (catRes.data && catRes.data.length > 0 && !prodCategoriaId) {
        setProdCategoriaId(String(catRes.data[0].id));
      }
      if (presRes.data && presRes.data.length > 0 && !prodPresentacionId) {
        setProdPresentacionId(String(presRes.data[0].id));
      }
    } catch (err: any) {
      showToast('Error al cargar inventario', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const loadKardexGlobal = async () => {
    try {
      const res = await fetchApi('/kardex');
      setMovimientosGlobales(res.data || []);
    } catch {}
  };

  useEffect(() => {
    loadData();
    loadKardexGlobal();
  }, []);

  // Navegación contextual desde NotificationCenter
  useEffect(() => {
    const state = location.state as any;
    if (state?.filterStock) {
      setStockFilter(state.filterStock);
    }
    if (state?.tab === 'kardex') {
      if (productos.length > 0) {
        setKardexProductoId(productos[0].id);
      }
      setKardexSubTab('ENTRADA');
      setShowKardexModal(true);
    }
  }, [location.state, productos]);

  // 2. Métricas Resumen
  const totalArticulos = productos.length;
  const totalUnidades = useMemo(() => productos.reduce((acc, p) => acc + (p.stock || 0), 0), [productos]);
  const valorizacionPVP = useMemo(
    () => productos.reduce((acc, p) => acc + (Number(p.precio_1 || 0) / 100) * (p.stock || 0), 0),
    [productos]
  );
  const stockCriticoCount = useMemo(
    () => productos.filter((p) => p.alerta_stock || p.stock <= (p.stock_minimo || 5)).length,
    [productos]
  );
  const porVencerCount = useMemo(
    () => productos.filter((p) => p.alerta_caducidad).length,
    [productos]
  );

  // 3. Filtrar catálogo
  const filteredProductos = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    return productos.filter((p) => {
      const matchesText =
        !term ||
        p.nombre.toLowerCase().includes(term) ||
        (p.codigo_barras && p.codigo_barras.toLowerCase().includes(term)) ||
        (p.marca?.nombre && p.marca.nombre.toLowerCase().includes(term)) ||
        (p.proveedor?.nombre_empresa && p.proveedor.nombre_empresa.toLowerCase().includes(term)) ||
        (p.categoria?.nombre && p.categoria.nombre.toLowerCase().includes(term));

      let matchesStock = true;
      if (stockFilter === 'IN_STOCK') matchesStock = p.stock > (p.stock_minimo || 5);
      else if (stockFilter === 'LOW_STOCK') matchesStock = p.stock > 0 && p.stock <= (p.stock_minimo || 5);
      else if (stockFilter === 'OUT_STOCK') matchesStock = p.stock <= 0;
      else if (stockFilter === 'PERECEDEROS') matchesStock = Boolean(p.es_perecedero);

      return matchesText && matchesStock;
    });
  }, [productos, debouncedSearchTerm, stockFilter]);

  // Helper para cálculo reactivo de utilidad y margen
  const calculateMargin = (priceStr: string, costStr: string) => {
    const price = parseFloat(priceStr) || 0;
    const cost = parseFloat(costStr) || 0;
    const profit = price - cost;
    const marginPct = cost > 0 ? (profit / cost) * 100 : 0;
    return {
      profit: profit.toFixed(2),
      marginPct: marginPct.toFixed(1),
      isLoss: profit < 0,
      isGood: marginPct >= 25,
      isWarn: marginPct >= 0 && marginPct < 25,
    };
  };

  const margin1 = useMemo(() => calculateMargin(prodPrecio1, prodPrecioCosto), [prodPrecio1, prodPrecioCosto]);
  const margin2 = useMemo(() => calculateMargin(prodPrecio2, prodPrecioCosto), [prodPrecio2, prodPrecioCosto]);
  const margin3 = useMemo(() => calculateMargin(prodPrecio3, prodPrecioCosto), [prodPrecio3, prodPrecioCosto]);
  const margin4 = useMemo(() => calculateMargin(prodPrecio4, prodPrecioCosto), [prodPrecio4, prodPrecioCosto]);

  // 4. Guardar / Editar Producto
  const handleSaveProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodNombre.trim()) {
      showToast('Ingresa el nombre del producto', 'warning');
      return;
    }

    try {
      let finalMarcaId = Number(prodMarcaId);
      let finalProvId = Number(prodProveedorId);

      // Auto-fallback en caso de que no existan catálogos
      if (!finalMarcaId || isNaN(finalMarcaId)) {
        const m = await fetchApi('/marcas', { method: 'POST', body: JSON.stringify({ nombre: 'KAPAP Oficial' }) });
        finalMarcaId = m.data.id;
      }
      if (!finalProvId || isNaN(finalProvId)) {
        const prov = await fetchApi('/proveedores', {
          method: 'POST',
          body: JSON.stringify({
            nombre_proveedor: 'Distribuidora Central',
            nombre_empresa: 'KAPAP Logistics',
            telefono_empresa: '0990001122',
            ubicacion_empresa: 'Principal',
          }),
        });
        finalProvId = prov.data.id;
      }

      // Precios convertidos de dólares float a centavos enteros (Int)
      const payload: any = {
        nombre: prodNombre.trim(),
        codigo_barras: prodCodigo.trim() || null,
        marca_id: finalMarcaId,
        proveedor_id: finalProvId,
        categoria_id: prodCategoriaId ? Number(prodCategoriaId) : null,
        presentacion_id: prodPresentacionId ? Number(prodPresentacionId) : null,
        precio_costo: Math.round((parseFloat(prodPrecioCosto) || 0) * 100),
        precio_1: Math.round((parseFloat(prodPrecio1) || 0) * 100),
        precio_2: Math.round((parseFloat(prodPrecio2) || 0) * 100),
        precio_3: Math.round((parseFloat(prodPrecio3) || 0) * 100),
        precio_4: Math.round((parseFloat(prodPrecio4) || 0) * 100),
        stock_minimo: Number(prodStockMinimo) || 5,
        es_perecedero: prodEsPerecedero,
        fecha_vencimiento: prodEsPerecedero && prodFechaVencimiento ? prodFechaVencimiento : null,
      };

      if (editingProducto) {
        await fetchApi(`/productos/${editingProducto.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Producto actualizado correctamente', 'success');
      } else {
        payload.stock = Number(prodStockInicial) || 0;
        payload.lote = prodLoteInicial.trim() || undefined;

        await fetchApi('/productos', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Producto registrado e ingresado al Kardex', 'success');
      }

      setShowProductoModal(false);
      setEditingProducto(null);
      resetProductoForm();
      loadData();
      loadKardexGlobal();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProducto = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar el producto "${nombre}" del catálogo?`)) return;
    try {
      await fetchApi(`/productos/${id}`, { method: 'DELETE' });
      showToast(`Producto "${nombre}" eliminado`, 'info');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const resetProductoForm = () => {
    setProdNombre('');
    setProdCodigo('');
    setProdPrecioCosto('10.00');
    setProdPrecio1('18.00');
    setProdPrecio2('16.00');
    setProdPrecio3('15.00');
    setProdPrecio4('14.00');
    setProdStockInicial('10');
    setProdStockMinimo('5');
    setProdEsPerecedero(false);
    setProdFechaVencimiento('');
    setProdLoteInicial('');
  };

  // 5. Registrar Movimiento Kardex / Ajuste de Merma
  const handleSaveKardex = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kardexProductoId) return;

    const targetProd = productos.find((p) => p.id === kardexProductoId);

    if (targetProd?.es_perecedero && kardexSubTab === 'ENTRADA' && !kardexFechaCaducidad) {
      showToast('Este producto es perecedero: Debes ingresar la fecha de caducidad.', 'warning');
      return;
    }

    try {
      await fetchApi('/kardex', {
        method: 'POST',
        body: JSON.stringify({
          producto_id: kardexProductoId,
          tipo: kardexSubTab,
          cantidad: Number(kardexCantidad),
          motivo: kardexMotivo.trim() || undefined,
          lote: kardexLote.trim() || undefined,
          fecha_caducidad: kardexFechaCaducidad || undefined,
        }),
      });

      const msg =
        kardexSubTab === 'AJUSTE_MERMA'
          ? 'Salida por merma registrada exitosamente (pérdida contable asumida)'
          : 'Entrada de inventario registrada exitosamente';

      showToast(msg, 'success');
      setShowKardexModal(false);
      setKardexCantidad('5');
      setKardexMotivo('');
      setKardexLote('');
      setKardexFechaCaducidad('');
      loadData();
      loadKardexGlobal();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenProductHistory = async (prod: Producto) => {
    setHistoryTargetProduct(prod);
    try {
      const res = await fetchApi(`/kardex/${prod.id}`);
      setProductHistory(res.data || []);
      setShowProductHistoryModal(true);
    } catch (err: any) {
      showToast('Error al consultar historial del producto', 'error');
    }
  };

  const handleOpenEdit = (p: Producto) => {
    setEditingProducto(p);
    setProdNombre(p.nombre);
    setProdCodigo(p.codigo_barras || '');
    setProdMarcaId(String(p.marca_id));
    setProdProveedorId(String(p.proveedor_id));
    setProdCategoriaId(p.categoria_id ? String(p.categoria_id) : '');
    setProdPresentacionId(p.presentacion_id ? String(p.presentacion_id) : '');
    setProdPrecioCosto((p.precio_costo / 100).toFixed(2));
    setProdPrecio1((p.precio_1 / 100).toFixed(2));
    setProdPrecio2((p.precio_2 / 100).toFixed(2));
    setProdPrecio3((p.precio_3 / 100).toFixed(2));
    setProdPrecio4((p.precio_4 / 100).toFixed(2));
    setProdStockMinimo(String(p.stock_minimo || 5));
    setProdEsPerecedero(Boolean(p.es_perecedero));
    setProdFechaVencimiento(p.fecha_vencimiento ? p.fecha_vencimiento.split('T')[0] : '');
    setShowProductoModal(true);
  };

  const handleToggleEstado = async (p: Producto) => {
    const nuevoEstado = p.estado === false ? true : false;
    try {
      await fetchApi(`/productos/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      showToast(`Producto ${nuevoEstado ? 'activado' : 'inactivado'} con éxito`, 'success');
      setProductos((prev) => prev.map((item) => (item.id === p.id ? { ...item, estado: nuevoEstado } : item)));
    } catch (err: any) {
      showToast(err.message || 'Error al cambiar estado del producto', 'error');
    }
  };

  const columns: Column<Producto>[] = [
    {
      key: 'id',
      header: 'ID',
      width: '70px',
      render: (p) => (
        <span style={{ fontFamily: 'monospace', color: 'var(--color-text-dim)' }}>
          #{p.id}
        </span>
      ),
    },
    {
      key: 'nombre',
      header: 'Producto',
      render: (p) => (
        <div className="producto-table-name-wrap">
          <strong className="producto-table-title">{p.nombre}</strong>
          <div className="producto-table-badges">
            {p.codigo_barras && (
              <span className="producto-code">
                <Barcode size={13} className="producto-barcode-icon" />
                {p.codigo_barras}
              </span>
            )}
            {p.alerta_stock && (
              <span className="producto-alert-pill producto-alert-pill--stock">
                <AlertTriangle size={11} />
                Stock Bajo
              </span>
            )}
            {p.alerta_caducidad && (
              <span className="producto-alert-pill producto-alert-pill--caducidad">
                <Calendar size={11} />
                Vence {p.dias_para_caducar ?? 0}d
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'marca',
      header: 'Marca / Cat.',
      width: '180px',
      render: (p) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
          <span style={{ fontWeight: 600, color: '#38BDF8', fontSize: '0.8rem' }}>
            {p.marca?.nombre || 'General'}
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)' }}>
            {[p.categoria?.nombre, p.presentacion?.nombre].filter(Boolean).join(' • ') || 'Sin clasificar'}
          </span>
        </div>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      width: '120px',
      render: (p) => {
        const stockStatus =
          p.stock <= 0
            ? 'empty'
            : p.stock <= (p.stock_minimo || 5)
            ? 'low'
            : 'good';

        return (
          <span
            className={`producto-stock-badge ${
              stockStatus === 'good'
                ? 'producto-stock-badge--good'
                : stockStatus === 'low'
                ? 'producto-stock-badge--low'
                : 'producto-stock-badge--empty'
            }`}
          >
            {p.stock > 0 ? `${p.stock} un.` : 'Agotado'}
          </span>
        );
      },
    },
    {
      key: 'precios',
      header: 'Precios (PVP / Costo)',
      width: '180px',
      render: (p) => {
        const precio1Dolares = (Number(p.precio_1 || 0) / 100).toFixed(2);
        const costoDolares = (Number(p.precio_costo || 0) / 100).toFixed(2);

        return (
          <div className="producto-prices-cell">
            <span className="producto-price-pvp">${precio1Dolares} PVP</span>
            <span className="producto-price-cost">Costo: ${costoDolares}</span>
            {(p.precio_2 > 0 || p.precio_3 > 0) && (
              <span className="producto-prices-tiers">
                P2: ${(p.precio_2 / 100).toFixed(2)} | P3: ${(p.precio_3 / 100).toFixed(2)}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '90px',
      render: (p) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle
            checked={p.estado !== false}
            onChange={() => handleToggleEstado(p)}
            title={p.estado !== false ? 'Producto Activo / Disponible' : 'Producto Inactivo'}
          />
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'right',
      width: '180px',
      render: (p) => (
        <div className="productos-actions-wrapper" style={{ justifyContent: 'flex-end' }}>
          <button
            className="btn-kardex-adjust"
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
            onClick={(e) => {
              e.stopPropagation();
              setKardexProductoId(p.id);
              setKardexSubTab('ENTRADA');
              setShowKardexModal(true);
            }}
            title="Registrar entrada o merma en Kardex"
          >
            <ArrowUpDown size={13} />
            <span>Kardex</span>
          </button>

          <button
            className="btn-action-table"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenProductHistory(p);
            }}
            title="Ver historial de movimientos"
          >
            <History size={14} />
          </button>

          <button
            className="btn-action-table"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEdit(p);
            }}
            title="Editar producto"
          >
            <Edit2 size={14} />
          </button>

          <button
            className="btn-action-table btn-action-table--delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteProducto(p.id, p.nombre);
            }}
            title="Eliminar producto"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="productos-page">
      {/* 1. Header Bar & KPIs */}
      <div className="productos-header-bar">
        <StatsScrollContainer>
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary">
              <Package size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Productos</span>
              <span className="stat-pill-value">{totalArticulos}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--cyan">
              <Boxes size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Unidades en Stock</span>
              <span className="stat-pill-value">{totalUnidades}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--amber">
              <DollarSign size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Valorización PVP</span>
              <span className="stat-pill-value">${valorizacionPVP.toFixed(2)}</span>
            </div>
          </div>

          {stockCriticoCount > 0 && (
            <div 
              className="stat-pill stat-pill--warning stat-pill-clickable"
              onClick={() => setStockFilter(prev => prev === 'LOW_STOCK' ? 'ALL' : 'LOW_STOCK')}
              title="Filtrar productos con stock crítico"
            >
              <div className="stat-pill-icon stat-pill-icon--warning">
                <AlertTriangle size={18} />
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">Stock Crítico</span>
                <span className="stat-pill-value stat-pill-value--warning">
                  {stockCriticoCount} {stockCriticoCount === 1 ? 'producto' : 'productos'}
                </span>
              </div>
            </div>
          )}

          {porVencerCount > 0 && (
            <div 
              className="stat-pill stat-pill--danger stat-pill-clickable"
              onClick={() => setStockFilter(prev => prev === 'PERECEDEROS' ? 'ALL' : 'PERECEDEROS')}
              title="Filtrar productos próximos a vencer"
            >
              <div className="stat-pill-icon stat-pill-icon--danger">
                <Calendar size={18} />
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">Por Vencer (≤5d)</span>
                <span className="stat-pill-value text-danger">
                  {porVencerCount} {porVencerCount === 1 ? 'artículo' : 'artículos'}
                </span>
              </div>
            </div>
          )}
        </StatsScrollContainer>

        <div className="productos-actions">
          <button
            className="btn-secondary-action"
            onClick={() => {
              if (productos.length > 0) {
                setKardexProductoId(productos[0].id);
              }
              setKardexSubTab('ENTRADA');
              setShowKardexModal(true);
            }}
          >
            <ArrowUpDown size={16} />
            <span>Kardex / Movimientos</span>
          </button>

          <button
            className="btn-primary-action"
            onClick={() => {
              setEditingProducto(null);
              resetProductoForm();
              setShowProductoModal(true);
            }}
          >
            <Plus size={18} />
            <span>Nuevo Producto</span>
          </button>
        </div>
      </div>

      {/* 2. Toolbar: Búsqueda, Filtros y Switcher de Vista */}
      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por nombre, código de barras, categoría, marca o proveedor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="page-search-input"
          />
        </div>

        <div className="page-filter-pills">
          <button
            className={`filter-pill-btn ${stockFilter === 'ALL' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStockFilter('ALL')}
          >
            Todos
          </button>
          <button
            className={`filter-pill-btn ${stockFilter === 'IN_STOCK' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStockFilter('IN_STOCK')}
          >
            En Stock
          </button>
          <button
            className={`filter-pill-btn ${stockFilter === 'LOW_STOCK' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStockFilter('LOW_STOCK')}
          >
            Stock Bajo
          </button>
          <button
            className={`filter-pill-btn ${stockFilter === 'OUT_STOCK' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStockFilter('OUT_STOCK')}
          >
            Agotados
          </button>
          <button
            className={`filter-pill-btn ${stockFilter === 'PERECEDEROS' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStockFilter('PERECEDEROS')}
          >
            Perecederos
          </button>
        </div>
      </div>

      {/* 3. Vista Principal: Tabla Directa de Inventario */}
      <div className="kardex-table-card animate-fade-in">
        <div className="catalogos-card-header mb-sm">
          <div className="catalogos-card-title-group">
            <div className="cargo-title-icon-box">
              <Package size={18} />
            </div>
            <h2 className="catalogos-card-title">Inventario y Kardex de Productos</h2>
          </div>
          {(totalArticulos > 0 || Boolean(debouncedSearchTerm) || stockFilter !== 'ALL') && (
            <div className="table-filter-btn table-filter-btn--active" style={{ cursor: 'default' }}>
              <Boxes size={14} />
              <span>Total</span>
              <span className="table-filter-badge">{filteredProductos.length}</span>
            </div>
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando catálogo e inventario..." />
        ) : filteredProductos.length === 0 ? (
          <EmptyState
            icon={<Package size={32} />}
            title={
              productos.length === 0
                ? 'No hay productos registrados'
                : 'No se encontraron resultados'
            }
            description={
              productos.length === 0
                ? 'Empieza registrando el primer artículo con Kardex híbrido y precios múltiples.'
                : 'Prueba con otros términos de búsqueda o filtros.'
            }
            action={
              productos.length === 0 ? (
                <Button onClick={() => setShowProductoModal(true)}>
                  <Plus size={16} />
                  <span>Registrar Primer Producto</span>
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearchTerm('');
                    setStockFilter('ALL');
                  }}
                >
                  Restablecer Filtros
                </Button>
              )
            }
          />
        ) : (
          <Table<Producto>
            columns={columns}
            data={filteredProductos}
            onRowClick={(p) => setSelectedProductoForDetail(p)}
            className="empleados-table"
          />
        )}
      </div>

      {/* Modal Detalle de Producto (Lectura) */}
      {selectedProductoForDetail && (
        <DetailModal
          isOpen={Boolean(selectedProductoForDetail)}
          onClose={() => setSelectedProductoForDetail(null)}
          title="Detalle del Producto"
          icon={<Package size={20} />}
          avatarText={selectedProductoForDetail.nombre}
          heroTitle={selectedProductoForDetail.nombre.toUpperCase()}
          heroSubtitle={`Categoría: ${selectedProductoForDetail.categoria?.nombre || 'General'} • Marca: ${selectedProductoForDetail.marca?.nombre || 'Genérica'}`}
          statusBadge={
            selectedProductoForDetail.stock <= 0 ? (
              <span className="detail-status-pill detail-status-pill--inactive">Agotado</span>
            ) : selectedProductoForDetail.alerta_stock ? (
              <span className="detail-status-pill detail-status-pill--warning">Stock Bajo</span>
            ) : (
              <span className="detail-status-pill detail-status-pill--active">En Stock</span>
            )
          }
          fields={[
            {
              label: 'Código de Barras / SKU',
              value: selectedProductoForDetail.codigo_barras || <em className="text-dim">Sin código</em>,
              icon: <Barcode size={16} />,
              isMono: true,
            },
            {
              label: 'Proveedor Aliado',
              value: selectedProductoForDetail.proveedor?.nombre_empresa || 'Proveedor General',
              icon: <Package size={16} />,
            },
            {
              label: 'Stock Actual',
              value: `${selectedProductoForDetail.stock} unidades (Mínimo: ${selectedProductoForDetail.stock_minimo})`,
              icon: <Boxes size={16} />,
              highlight: selectedProductoForDetail.stock <= selectedProductoForDetail.stock_minimo ? 'warning' : 'success',
            },
            {
              label: 'Precio PVP (P1)',
              value: `$${(selectedProductoForDetail.precio_1 / 100).toFixed(2)}`,
              icon: <DollarSign size={16} />,
              highlight: 'price',
            },
            {
              label: 'Costo Unitario',
              value: `$${(selectedProductoForDetail.precio_costo / 100).toFixed(2)}`,
              icon: <DollarSign size={16} />,
              isMono: true,
            },
            {
              label: 'Presentación / Formato',
              value: selectedProductoForDetail.presentacion?.nombre || 'Unidad estándar',
              icon: <Boxes size={16} />,
            },
            {
              label: 'Caducidad & Perecibilidad',
              value: selectedProductoForDetail.es_perecedero ? (
                selectedProductoForDetail.fecha_vencimiento ? (
                  `Vence: ${new Date(selectedProductoForDetail.fecha_vencimiento).toLocaleDateString('es-EC', { dateStyle: 'long' })}`
                ) : (
                  'Perecedero (Sin fecha fijada)'
                )
              ) : (
                'No perecedero'
              ),
              icon: <Calendar size={16} />,
              fullWidth: true,
            },
          ]}
          extraContent={
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
              <span className="detail-card-label">
                <DollarSign size={16} />
                <span>Niveles de Precios Mayoristas / Afiliados</span>
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                <div style={{ padding: '0.5rem 0.75rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)' }}>P2 (Intermedio)</div>
                  <div style={{ fontWeight: 700, color: 'var(--color-text-main)', fontSize: '0.95rem' }}>
                    ${(selectedProductoForDetail.precio_2 / 100).toFixed(2)}
                  </div>
                </div>
                <div style={{ padding: '0.5rem 0.75rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)' }}>P3 (Mayorista)</div>
                  <div style={{ fontWeight: 700, color: 'var(--color-text-main)', fontSize: '0.95rem' }}>
                    ${(selectedProductoForDetail.precio_3 / 100).toFixed(2)}
                  </div>
                </div>
                <div style={{ padding: '0.5rem 0.75rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)' }}>P4 (Especial)</div>
                  <div style={{ fontWeight: 700, color: 'var(--color-text-main)', fontSize: '0.95rem' }}>
                    ${(selectedProductoForDetail.precio_4 / 100).toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          }
          footerActions={
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
              <Button
                variant="secondary"
                icon={<History size={15} />}
                onClick={() => {
                  const p = selectedProductoForDetail;
                  setSelectedProductoForDetail(null);
                  if (p) handleOpenProductHistory(p);
                }}
              >
                Ver Historial Kardex
              </Button>
              <Button variant="secondary" onClick={() => setSelectedProductoForDetail(null)}>
                Cerrar
              </Button>
            </div>
          }
        />
      )}

      {/* 4. Modal: Crear / Editar Producto */}
      <Modal
        isOpen={showProductoModal}
        onClose={() => {
          setShowProductoModal(false);
          setEditingProducto(null);
          resetProductoForm();
        }}
        title={editingProducto ? 'Editar Producto de Inventario' : 'Registrar Nuevo Producto'}
        icon={editingProducto ? <Edit2 size={20} /> : <Plus size={20} />}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setShowProductoModal(false);
                setEditingProducto(null);
                resetProductoForm();
              }}
            >
              Cancelar
            </Button>
            <Button type="submit" form="productoForm">
              {editingProducto ? 'Guardar Cambios' : 'Registrar Producto'}
            </Button>
          </>
        }
      >
        <form id="productoForm" onSubmit={handleSaveProducto} className="form-layout flex-col gap-lg">
          {/* Bloque 1: Información Básica y Catálogos */}
          <div className="input-group">
            <label className="input-label">Nombre del Producto *</label>
            <input
              type="text"
              placeholder="Ej: Proteína Whey 2lb, Guantes de Boxeo 14oz..."
              value={prodNombre}
              onChange={(e) => setProdNombre(e.target.value)}
              className="enterprise-input"
              required
              autoFocus
            />
          </div>

          <div className="grid-2 gap-md">
            <div className="input-group">
              <label className="input-label">Código de Barras / SKU (Opcional)</label>
              <input
                type="text"
                placeholder="Ej: 7861234567890"
                value={prodCodigo}
                onChange={(e) => setProdCodigo(e.target.value)}
                className="enterprise-input"
              />
            </div>
            <div className="input-group">
              <label className="input-label">Marca Comercial *</label>
              <select
                className="enterprise-input"
                value={prodMarcaId}
                onChange={(e) => setProdMarcaId(e.target.value)}
              >
                {marcas.length > 0 ? (
                  marcas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))
                ) : (
                  <option value="1">KAPAP Oficial (Auto)</option>
                )}
              </select>
            </div>
          </div>

          <div className="grid-3 gap-md">
            <div className="input-group">
              <label className="input-label">Categoría</label>
              <select
                className="enterprise-input"
                value={prodCategoriaId}
                onChange={(e) => setProdCategoriaId(e.target.value)}
              >
                <option value="">-- Sin categoría --</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label className="input-label">Presentación</label>
              <select
                className="enterprise-input"
                value={prodPresentacionId}
                onChange={(e) => setProdPresentacionId(e.target.value)}
              >
                <option value="">-- Sin presentación --</option>
                {presentaciones.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label className="input-label">Proveedor *</label>
              <select
                className="enterprise-input"
                value={prodProveedorId}
                onChange={(e) => setProdProveedorId(e.target.value)}
              >
                {proveedores.length > 0 ? (
                  proveedores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre_empresa}
                    </option>
                  ))
                ) : (
                  <option value="1">KAPAP Logistics (Auto)</option>
                )}
              </select>
            </div>
          </div>

          {/* Bloque 2: Configuración de Inventario y Caducidad */}
          <div style={{ background: 'rgba(15, 23, 42, 0.4)', padding: '1rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>¿Es un producto perecedero?</span>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>
                  Activa el control de fecha de caducidad, lote y alertas automáticas
                </p>
              </div>
              <Toggle checked={prodEsPerecedero} onChange={setProdEsPerecedero} />
            </div>

            {prodEsPerecedero && (
              <div className="grid-2 gap-md" style={{ marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--color-border)' }}>
                <div className="input-group">
                  <label className="input-label">Fecha de Caducidad *</label>
                  <EnterpriseDatePicker
                    value={prodFechaVencimiento}
                    onChange={setProdFechaVencimiento}
                    placeholder="Seleccionar fecha de vencimiento..."
                    minDate={new Date().toISOString().split('T')[0]}
                  />
                </div>
                {!editingProducto && (
                  <div className="input-group">
                    <label className="input-label">Lote Inicial (Opcional)</label>
                    <input
                      type="text"
                      className="enterprise-input"
                      placeholder="Ej: LOTE-2026-A"
                      value={prodLoteInicial}
                      onChange={(e) => setProdLoteInicial(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid-2 gap-md">
            {!editingProducto && (
              <div className="input-group">
                <label className="input-label">Stock Inicial (Kardex) *</label>
                <input
                  type="number"
                  min="0"
                  className="enterprise-input"
                  value={prodStockInicial}
                  onChange={(e) => setProdStockInicial(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="input-group">
              <label className="input-label">Stock Mínimo (Disparador de Alerta) *</label>
              <input
                type="number"
                min="1"
                className="enterprise-input"
                value={prodStockMinimo}
                onChange={(e) => setProdStockMinimo(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Bloque 3: Esquema de Precios Múltiples y Cálculo Reactivo de Utilidad */}
          <div>
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', fontWeight: 800, color: '#38BDF8' }}>
              Estructura Financiera (Precios de Venta y Margen)
            </h4>
            
            <div className="input-group" style={{ marginBottom: '1rem' }}>
              <label className="input-label">Precio Costo de Compra ($) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input"
                value={prodPrecioCosto}
                onChange={(e) => setProdPrecioCosto(e.target.value)}
                required
              />
            </div>

            <div className="prices-multi-grid">
              {/* Precio 1 */}
              <div className="price-box-card">
                <div className="price-box-label">
                  <span>Precio 1: PVP Mostrador (Estándar) *</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="enterprise-input"
                  value={prodPrecio1}
                  onChange={(e) => setProdPrecio1(e.target.value)}
                  required
                />
                <FieldHint variant="inline">
                  Ganancia: <strong>${margin1.profit}</strong> ({margin1.marginPct}%)
                </FieldHint>
              </div>

              {/* Precio 2 */}
              <div className="price-box-card">
                <div className="price-box-label">
                  <span>Precio 2: Mayorista / Promoción</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="enterprise-input"
                  value={prodPrecio2}
                  onChange={(e) => setProdPrecio2(e.target.value)}
                />
                <FieldHint variant="inline">
                  Ganancia: <strong>${margin2.profit}</strong> ({margin2.marginPct}%)
                </FieldHint>
              </div>

              {/* Precio 3 */}
              <div className="price-box-card">
                <div className="price-box-label">
                  <span>Precio 3: Alumnos / Afiliados</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="enterprise-input"
                  value={prodPrecio3}
                  onChange={(e) => setProdPrecio3(e.target.value)}
                />
                <FieldHint variant="inline">
                  Ganancia: <strong>${margin3.profit}</strong> ({margin3.marginPct}%)
                </FieldHint>
              </div>

              {/* Precio 4 */}
              <div className="price-box-card">
                <div className="price-box-label">
                  <span>Precio 4: Instructores / Especial</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="enterprise-input"
                  value={prodPrecio4}
                  onChange={(e) => setProdPrecio4(e.target.value)}
                />
                <FieldHint variant="inline">
                  Ganancia: <strong>${margin4.profit}</strong> ({margin4.marginPct}%)
                </FieldHint>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* 5. Modal: Kardex Integrado & Control de Mermas */}
      <Modal
        isOpen={showKardexModal}
        onClose={() => setShowKardexModal(false)}
        title="Gestión de Kardex y Control de Mermas"
        icon={<ArrowUpDown size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowKardexModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="kardexForm">
              {kardexSubTab === 'AJUSTE_MERMA' ? (
                <>
                  <AlertTriangle size={16} />
                  <span>Confirmar Merma (Pérdida)</span>
                </>
              ) : (
                <>
                  <ArrowUpDown size={16} />
                  <span>Aplicar Entrada</span>
                </>
              )}
            </Button>
          </>
        }
      >
        <div className="kardex-modal-action-tabs">
          <button
            type="button"
            className={`kardex-tab-btn ${kardexSubTab === 'ENTRADA' ? 'kardex-tab-btn--active-entrada' : ''}`}
            onClick={() => setKardexSubTab('ENTRADA')}
          >
            <Plus size={14} />
            <span>Nueva Entrada (Compra/Ingreso)</span>
          </button>
          <button
            type="button"
            className={`kardex-tab-btn ${kardexSubTab === 'AJUSTE_MERMA' ? 'kardex-tab-btn--active-merma' : ''}`}
            onClick={() => setKardexSubTab('AJUSTE_MERMA')}
          >
            <AlertTriangle size={14} />
            <span>Registrar Merma / Pérdida</span>
          </button>
          <button
            type="button"
            className={`kardex-tab-btn ${kardexSubTab === 'HISTORIAL' ? 'kardex-tab-btn--active-historial' : ''}`}
            onClick={() => setKardexSubTab('HISTORIAL')}
          >
            <History size={14} />
            <span>Historial Global ({movimientosGlobales.length})</span>
          </button>
        </div>

        {kardexSubTab === 'HISTORIAL' ? (
          <div className="kardex-modal-list">
            {movimientosGlobales.length > 0 ? (
              <div className="flex-col gap-sm">
                {movimientosGlobales.map((h) => (
                  <div
                    key={h.id}
                    className="flex-between p-md border-radius-lg border-1 kardex-modal-card"
                  >
                    <div className="flex-col gap-xs">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <strong className="fs-md">{h.producto?.nombre || `Producto #${h.producto_id}`}</strong>
                        <span className="badge badge-default" style={{ fontSize: '0.7rem' }}>{h.motivo}</span>
                        {h.lote && <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>Lote: {h.lote}</span>}
                      </div>
                      <span className="fs-sm text-dim">
                        {new Date(h.fecha_creacion).toLocaleString('es-EC')} · @{h.usuario?.username || 'Sistema'}
                        {h.fecha_caducidad && (
                          <span style={{ color: '#EF4444', marginLeft: '0.5rem' }}>
                            • Vence: {new Date(h.fecha_caducidad).toLocaleDateString('es-EC')}
                          </span>
                        )}
                      </span>
                    </div>
                    <span
                      className={`kardex-badge-tipo ${
                        h.tipo === 'ENTRADA'
                          ? 'kardex-badge-tipo--entrada'
                          : h.tipo === 'ENTRADA_DEVOLUCION'
                          ? 'kardex-badge-tipo--devolucion'
                          : h.tipo === 'AJUSTE_MERMA'
                          ? 'kardex-badge-tipo--merma'
                          : 'kardex-badge-tipo--salida-venta'
                      }`}
                    >
                      {h.tipo === 'ENTRADA' || h.tipo === 'ENTRADA_DEVOLUCION' ? `+${h.cantidad}` : `-${h.cantidad}`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-dim my-2xl">
                No hay movimientos de inventario registrados todavía.
              </p>
            )}
          </div>
        ) : (
          <form id="kardexForm" onSubmit={handleSaveKardex} className="flex-col gap-xl">
            <div className="flex-col gap-sm">
              <label className="input-label">Seleccionar Producto *</label>
              <select
                className="enterprise-input"
                value={kardexProductoId || ''}
                onChange={(e) => setKardexProductoId(Number(e.target.value))}
                required
              >
                {productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} (Stock actual: {p.stock} un. {p.es_perecedero ? '• Perecedero' : ''})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid-2-cols gap-xl">
              <div className="flex-col gap-sm">
                <label className="input-label">Cantidad a Afectar *</label>
                <input
                  type="number"
                  min="1"
                  className="enterprise-input"
                  value={kardexCantidad}
                  onChange={(e) => setKardexCantidad(e.target.value)}
                  required
                />
              </div>

              <div className="flex-col gap-sm">
                <label className="input-label">Número de Lote (Opcional)</label>
                <input
                  type="text"
                  className="enterprise-input"
                  placeholder="Ej: L-2026-001"
                  value={kardexLote}
                  onChange={(e) => setKardexLote(e.target.value)}
                />
              </div>
            </div>

            {productos.find((p) => p.id === kardexProductoId)?.es_perecedero && kardexSubTab === 'ENTRADA' && (
              <div className="flex-col gap-sm">
                <label className="input-label">
                  Fecha de Caducidad {productos.find((p) => p.id === kardexProductoId)?.es_perecedero ? '*' : '(Opcional)'}
                </label>
                <EnterpriseDatePicker
                  value={kardexFechaCaducidad}
                  onChange={setKardexFechaCaducidad}
                  placeholder="Seleccionar fecha de caducidad del lote..."
                  minDate={new Date().toISOString().split('T')[0]}
                />
              </div>
            )}

            <div className="flex-col gap-sm">
              <label className="input-label">
                {kardexSubTab === 'AJUSTE_MERMA' ? 'Motivo de la Merma (Obligatorio) *' : 'Motivo / Justificación'}
              </label>
              <input
                type="text"
                className="enterprise-input"
                placeholder={
                  kardexSubTab === 'AJUSTE_MERMA'
                    ? 'Ej: Caducado, rotura en transporte, empaque abierto...'
                    : 'Ej: Factura de proveedor #123, reabastecimiento...'
                }
                value={kardexMotivo}
                onChange={(e) => setKardexMotivo(e.target.value)}
                required={kardexSubTab === 'AJUSTE_MERMA'}
              />
            </div>

            {kardexSubTab === 'AJUSTE_MERMA' && (
              <FieldHint variant="card">
                <strong>Control de Mermas:</strong> Este ajuste descuenta las unidades físicas del inventario y no genera ingresos financieros ni utilidades en Caja, asumiendo el costo como pérdida contable.
              </FieldHint>
            )}
          </form>
        )}
      </Modal>

      {/* 6. Modal: Historial de Kardex de Producto Específico */}
      {historyTargetProduct && (
        <Modal
          isOpen={showProductHistoryModal}
          onClose={() => setShowProductHistoryModal(false)}
          title="Historial de Kardex"
          icon={<History size={20} />}
          footer={
            <Button onClick={() => setShowProductHistoryModal(false)}>
              <span>Cerrar</span>
            </Button>
          }
        >
          <div className="mb-md">
            <span className="fs-sm text-primary" style={{ fontWeight: 700 }}>
              {historyTargetProduct.nombre} (Stock actual: {historyTargetProduct.stock} unidades)
            </span>
          </div>
          <div className="kardex-modal-list">
            {productHistory.length > 0 ? (
              <div className="flex-col gap-sm">
                {productHistory.map((h) => (
                  <div
                    key={h.id}
                    className="flex-between p-md border-radius-lg border-1 kardex-modal-card"
                  >
                    <div className="flex-col gap-xs">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span className="fw-700 fs-md">{h.motivo}</span>
                        {h.lote && <span className="badge badge-default" style={{ fontSize: '0.7rem' }}>Lote: {h.lote}</span>}
                      </div>
                      <span className="fs-sm text-dim">
                        {new Date(h.fecha_creacion).toLocaleString('es-EC')} · @{h.usuario?.username || 'Admin'}
                        {h.fecha_caducidad && (
                          <span style={{ color: '#EF4444', marginLeft: '0.5rem' }}>
                            • Caducidad: {new Date(h.fecha_caducidad).toLocaleDateString('es-EC')}
                          </span>
                        )}
                      </span>
                    </div>
                    <span
                      className={`kardex-badge-tipo ${
                        h.tipo === 'ENTRADA'
                          ? 'kardex-badge-tipo--entrada'
                          : h.tipo === 'ENTRADA_DEVOLUCION'
                          ? 'kardex-badge-tipo--devolucion'
                          : h.tipo === 'AJUSTE_MERMA'
                          ? 'kardex-badge-tipo--merma'
                          : 'kardex-badge-tipo--salida-venta'
                      }`}
                    >
                      {h.tipo === 'ENTRADA' || h.tipo === 'ENTRADA_DEVOLUCION' ? `+${h.cantidad}` : `-${h.cantidad}`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-dim my-2xl">
                No hay movimientos registrados para este artículo aún.
              </p>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
