import React, { useEffect, useState, useMemo, useCallback } from 'react';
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
  Boxes,
  Barcode,
  Calendar,
  Building2,
  Layers,
  FolderTree,
  Tag,
  Hash,
  AlignLeft,
} from 'lucide-react';
import { ActionButtons } from '../components/ActionButtons';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { DetailModal } from '../components/DetailModal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { Toggle } from '../components/Toggle';
import { FieldHint } from '../components/FieldHint';
import { Textarea } from '../components/Textarea';
import { EnterpriseDatePicker } from '../components/EnterpriseDatePicker';
import { Table, type Column } from '../components/Table';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { Pagination } from '../components/Pagination';
import { TableSegmentedFilters, type FilterStatus, type TabStats } from '../components/TableSegmentedFilters';
import { EnterpriseSelect, type SelectOption } from '../components/EnterpriseSelect';
import {
  formatProductoNombreInput,
  formatCodigoBarrasSkuInput,
  formatLoteInput,
} from '../utils/formatters';
import {
  validateProductoNombre,
  validateCodigoBarrasSku,
  validateLoteEstructurado,
  validateFechaNoPasada,
  validatePreciosYMargen,
} from '../utils/validators';
import '../styles/features/Productos.css';

const ITEMS_PER_PAGE = 10;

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
  producto?: { id: number; nombre: string; es_perecedero?: boolean; presentacion?: { id: number; nombre: string } | null };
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
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_STOCK' | 'PERECEDEROS'>(
    () => (location.state as any)?.filterStock || 'ALL'
  );
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const handleStatusFilterChange = (status: FilterStatus) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const handleStockFilterChange = (val: 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_STOCK' | 'PERECEDEROS') => {
    setStockFilter(val);
    setCurrentPage(1);
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setCurrentPage(1);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Modals state
  const [showProductoModal, setShowProductoModal] = useState(false);
  const [editingProducto, setEditingProducto] = useState<Producto | null>(null);

  // Form states for Producto (inputs inician limpios para ingreso guiado)
  const [prodNombre, setProdNombre] = useState('');
  const [prodCodigo, setProdCodigo] = useState('');
  const [prodMarcaId, setProdMarcaId] = useState<string>('');
  const [prodProveedorId, setProdProveedorId] = useState<string>('');
  const [prodCategoriaId, setProdCategoriaId] = useState<string>('');
  const [prodPresentacionId, setProdPresentacionId] = useState<string>('');
  const [prodPrecioCosto, setProdPrecioCosto] = useState('');
  const [prodPrecio1, setProdPrecio1] = useState('');
  const [prodPrecio2, setProdPrecio2] = useState('');
  const [prodPrecio3, setProdPrecio3] = useState('');
  const [prodPrecio4, setProdPrecio4] = useState('');
  const [prodStockInicial, setProdStockInicial] = useState('');
  const [prodStockMinimo, setProdStockMinimo] = useState('');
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

  // Opciones estructuradas para EnterpriseSelect con selector inicial
  const marcaOptions: SelectOption[] = useMemo(
    () => [
      { label: '-- Seleccionar marca comercial --', value: '' },
      ...marcas.map((m) => ({
        label: m.nombre,
        value: String(m.id),
        subtitle: 'Marca oficial registrada',
      })),
    ],
    [marcas]
  );

  const categoriaOptions: SelectOption[] = useMemo(
    () => [
      { label: '-- Seleccionar categoría (Opcional) --', value: '' },
      ...categorias.map((c) => ({
        label: c.nombre,
        value: String(c.id),
        subtitle: 'Categoría de clasificación',
      })),
    ],
    [categorias]
  );

  const presentacionOptions: SelectOption[] = useMemo(
    () => [
      { label: '-- Seleccionar presentación (Opcional) --', value: '' },
      ...presentaciones.map((pr) => ({
        label: pr.nombre,
        value: String(pr.id),
        subtitle: 'Empaque o formato de venta',
      })),
    ],
    [presentaciones]
  );

  const proveedorOptions: SelectOption[] = useMemo(
    () => [
      { label: '-- Seleccionar proveedor aliado --', value: '' },
      ...proveedores.map((p) => ({
        label: p.nombre_empresa,
        value: String(p.id),
        subtitle: 'Distribuidor / Proveedor comercial',
      })),
    ],
    [proveedores]
  );

  // 1. Cargar datos iniciales
  const loadData = useCallback(async () => {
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
    } catch (err) {
      console.error('Error al cargar inventario:', err);
      showToast('Error al cargar inventario', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  const loadKardexGlobal = useCallback(async () => {
    try {
      const res = await fetchApi('/kardex');
      setMovimientosGlobales(res.data || []);
    } catch (err) {
      console.error('Error al cargar kardex:', err);
    }
  }, []);

  useEffect(() => {
    loadData();
    loadKardexGlobal();
  }, [loadData, loadKardexGlobal]);

  // Navegación contextual desde NotificationCenter
  useEffect(() => {
    const state = location.state as any;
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

  const tabStats: TabStats = useMemo(() => {
    const active = productos.filter((p) => p.estado !== false).length;
    const inactive = productos.filter((p) => p.estado === false).length;
    return {
      total: productos.length,
      active,
      inactive,
      assigned: 0,
      unassigned: 0,
    };
  }, [productos]);

  // 3. Filtrar catálogo
  const filteredProductos = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    return productos.filter((p) => {
      if (statusFilter === 'active' && p.estado === false) return false;
      if (statusFilter === 'inactive' && p.estado !== false) return false;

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
  }, [productos, debouncedSearchTerm, stockFilter, statusFilter]);

  const paginatedProductos = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProductos.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProductos, currentPage]);

  // Helper para cálculo reactivo de utilidad y margen
  const calculateMargin = (priceStr: string, costStr: string) => {
    const price = parseFloat(priceStr);
    const cost = parseFloat(costStr);
    if (isNaN(price) || isNaN(cost) || price <= 0 || cost <= 0) {
      return {
        profit: '0.00',
        marginPct: '0.0',
        isLoss: false,
        isGood: false,
        isWarn: false,
        hasData: false,
      };
    }
    const profit = price - cost;
    const marginPct = (profit / cost) * 100;
    return {
      profit: profit.toFixed(2),
      marginPct: marginPct.toFixed(1),
      isLoss: profit < 0,
      isGood: marginPct >= 25,
      isWarn: marginPct >= 0 && marginPct < 25,
      hasData: true,
    };
  };

  const margin1 = useMemo(() => calculateMargin(prodPrecio1, prodPrecioCosto), [prodPrecio1, prodPrecioCosto]);
  const margin2 = useMemo(() => calculateMargin(prodPrecio2, prodPrecioCosto), [prodPrecio2, prodPrecioCosto]);
  const margin3 = useMemo(() => calculateMargin(prodPrecio3, prodPrecioCosto), [prodPrecio3, prodPrecioCosto]);
  const margin4 = useMemo(() => calculateMargin(prodPrecio4, prodPrecioCosto), [prodPrecio4, prodPrecioCosto]);

  // 4. Guardar / Editar Producto
  const handleSaveProducto = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Validación de Nombre (3 a 40 caracteres, sanitizado)
    const validNombre = validateProductoNombre(prodNombre);
    if (!validNombre.isValid) {
      showToast(validNombre.error || 'Nombre de producto no válido', 'warning');
      return;
    }

    // 2. Validación de Código de Barras / SKU (Opcional, 8-13 dígitos o alfanumérico 3-30 con - y _)
    const validCodigo = validateCodigoBarrasSku(prodCodigo);
    if (!validCodigo.isValid) {
      showToast(validCodigo.error || 'Código de barras / SKU no válido', 'warning');
      return;
    }

    // 3. Marca comercial obligatoria
    const finalMarcaId = Number(prodMarcaId);
    if (!finalMarcaId || isNaN(finalMarcaId)) {
      showToast('Por favor selecciona una marca comercial', 'warning');
      return;
    }

    // 4. Proveedor obligatorio
    const finalProvId = Number(prodProveedorId);
    if (!finalProvId || isNaN(finalProvId)) {
      showToast('Por favor selecciona un proveedor aliado', 'warning');
      return;
    }

    // 5. Perecedero y Fecha de caducidad (no anterior a hoy)
    if (prodEsPerecedero) {
      const validFecha = validateFechaNoPasada(prodFechaVencimiento);
      if (!validFecha.isValid) {
        showToast(validFecha.error || 'Fecha de vencimiento no válida', 'warning');
        return;
      }
    }

    // 6. Lote inicial (Opcional, formato estructurado con guiones)
    if (!editingProducto && prodLoteInicial && prodLoteInicial.trim() !== '') {
      const validLote = validateLoteEstructurado(prodLoteInicial);
      if (!validLote.isValid) {
        showToast(validLote.error || 'Formato de lote no válido', 'warning');
        return;
      }
    }

    // 7. Stock inicial (nuevo producto)
    if (!editingProducto) {
      const stockNum = Number(prodStockInicial);
      if (prodStockInicial.trim() === '' || isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
        showToast('Ingresa un stock inicial entero válido (0 o superior)', 'warning');
        return;
      }
      if (stockNum > 100000) {
        showToast('El stock inicial no puede exceder las 100,000 unidades', 'warning');
        return;
      }
    }

    // 8. Stock mínimo de alerta (entero >= 1)
    const minStockNum = Number(prodStockMinimo);
    if (prodStockMinimo.trim() === '' || isNaN(minStockNum) || minStockNum < 1 || !Number.isInteger(minStockNum)) {
      showToast('El stock mínimo de alerta debe ser un número entero mayor o igual a 1', 'warning');
      return;
    }
    if (minStockNum > 50000) {
      showToast('El stock mínimo no puede exceder las 50,000 unidades', 'warning');
      return;
    }

    // 9. Precios y márgenes de ganancia (Mín 15% para P1, máx 125%, complementarios > costo y <= P1)
    const validPrecios = validatePreciosYMargen(
      prodPrecioCosto,
      prodPrecio1,
      prodPrecio2,
      prodPrecio3,
      prodPrecio4
    );
    if (!validPrecios.isValid) {
      showToast(validPrecios.error || 'Error en la estructura de precios y margen', 'warning');
      return;
    }

    const costNum = parseFloat(prodPrecioCosto);
    const pvpNum = parseFloat(prodPrecio1);

    try {
      // Precios convertidos de dólares float a centavos enteros (Int)
      const payload: any = {
        nombre: prodNombre.trim(),
        codigo_barras: prodCodigo.trim() ? prodCodigo.trim().toUpperCase() : null,
        marca_id: finalMarcaId,
        proveedor_id: finalProvId,
        categoria_id: prodCategoriaId ? Number(prodCategoriaId) : null,
        presentacion_id: prodPresentacionId ? Number(prodPresentacionId) : null,
        precio_costo: Math.round(costNum * 100),
        precio_1: Math.round(pvpNum * 100),
        precio_2: prodPrecio2 && prodPrecio2.trim() !== '' ? Math.round((parseFloat(prodPrecio2) || 0) * 100) : 0,
        precio_3: prodPrecio3 && prodPrecio3.trim() !== '' ? Math.round((parseFloat(prodPrecio3) || 0) * 100) : 0,
        precio_4: prodPrecio4 && prodPrecio4.trim() !== '' ? Math.round((parseFloat(prodPrecio4) || 0) * 100) : 0,
        stock_minimo: minStockNum,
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
    setProdMarcaId('');
    setProdProveedorId('');
    setProdCategoriaId('');
    setProdPresentacionId('');
    setProdPrecioCosto('');
    setProdPrecio1('');
    setProdPrecio2('');
    setProdPrecio3('');
    setProdPrecio4('');
    setProdStockInicial('');
    setProdStockMinimo('');
    setProdEsPerecedero(false);
    setProdFechaVencimiento('');
    setProdLoteInicial('');
  };

  // 5. Registrar Movimiento Kardex / Ajuste de Merma
  const handleSaveKardex = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kardexProductoId) {
      showToast('Por favor, selecciona un producto primero.', 'warning');
      return;
    }

    if (!kardexMotivo.trim()) {
      showToast(
        kardexSubTab === 'AJUSTE_MERMA'
          ? 'El motivo de la merma es obligatorio'
          : 'El motivo o justificación del movimiento es obligatorio',
        'warning'
      );
      return;
    }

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
    } catch (err) {
      console.error('Error al consultar historial del producto:', err);
      showToast('Error al consultar historial del producto', 'error');
    }
  };

  const handleOpenEdit = (p: Producto) => {
    setEditingProducto(p);
    setProdNombre(p.nombre);
    setProdCodigo(p.codigo_barras || '');
    setProdMarcaId(p.marca_id ? String(p.marca_id) : '');
    setProdProveedorId(p.proveedor_id ? String(p.proveedor_id) : '');
    setProdCategoriaId(p.categoria_id ? String(p.categoria_id) : '');
    setProdPresentacionId(p.presentacion_id ? String(p.presentacion_id) : '');
    setProdPrecioCosto(p.precio_costo !== undefined && p.precio_costo !== null ? (p.precio_costo / 100).toFixed(2) : '');
    setProdPrecio1(p.precio_1 !== undefined && p.precio_1 !== null ? (p.precio_1 / 100).toFixed(2) : '');
    setProdPrecio2(p.precio_2 ? (p.precio_2 / 100).toFixed(2) : '');
    setProdPrecio3(p.precio_3 ? (p.precio_3 / 100).toFixed(2) : '');
    setProdPrecio4(p.precio_4 ? (p.precio_4 / 100).toFixed(2) : '');
    setProdStockMinimo(p.stock_minimo !== undefined && p.stock_minimo !== null ? String(p.stock_minimo) : '');
    setProdStockInicial(String(p.stock || 0));
    setProdEsPerecedero(Boolean(p.es_perecedero));
    setProdFechaVencimiento(p.fecha_vencimiento ? p.fecha_vencimiento.split('T')[0] : '');
    setProdLoteInicial('');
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
        <div className="productos-actions-wrapper" style={{ justifyContent: 'flex-end', gap: '0.4rem' }}>
          <button
            className="btn-kardex-adjust"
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
            className="global-action-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenProductHistory(p);
            }}
            title="Ver historial de movimientos"
            type="button"
          >
            <History size={16} />
          </button>

          <ActionButtons
            onEdit={() => handleOpenEdit(p)}
            onDelete={() => handleDeleteProducto(p.id, p.nombre)}
            editTitle="Editar producto"
            deleteTitle="Eliminar producto"
            iconSize={16}
          />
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
              onClick={() => handleStockFilterChange(stockFilter === 'LOW_STOCK' ? 'ALL' : 'LOW_STOCK')}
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
              onClick={() => handleStockFilterChange(stockFilter === 'PERECEDEROS' ? 'ALL' : 'PERECEDEROS')}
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
            className="btn-secondary"
            onClick={() => {
              setKardexProductoId(null);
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
            onClick={() => handleStockFilterChange('ALL')}
          >
            Todos
          </button>
          <button
            className={`filter-pill-btn ${stockFilter === 'IN_STOCK' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleStockFilterChange('IN_STOCK')}
          >
            En Stock
          </button>
          <button
            className={`filter-pill-btn ${stockFilter === 'LOW_STOCK' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleStockFilterChange('LOW_STOCK')}
          >
            Stock Bajo
          </button>
          <button
            className={`filter-pill-btn ${stockFilter === 'OUT_STOCK' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleStockFilterChange('OUT_STOCK')}
          >
            Agotados
          </button>
          <button
            className={`filter-pill-btn ${stockFilter === 'PERECEDEROS' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleStockFilterChange('PERECEDEROS')}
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
          {(totalArticulos > 0 || statusFilter !== 'all') && (
            <TableSegmentedFilters
              statusFilter={statusFilter}
              setStatusFilter={handleStatusFilterChange}
              tabStats={tabStats}
              hideAssigned
            />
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
                    setStatusFilter('all');
                  }}
                >
                  Restablecer Filtros
                </Button>
              )
            }
          />
        ) : (
          <>
            <Table<Producto>
              columns={columns}
              data={paginatedProductos}
              onRowClick={(p) => setSelectedProductoForDetail(p)}
              className="empleados-table"
            />
            <Pagination
              currentPage={currentPage}
              totalItems={filteredProductos.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
              itemLabel="productos"
            />
          </>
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
        maxWidth="760px"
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
        <form id="productoForm" onSubmit={handleSaveProducto} className="form-layout flex-col gap-xl">
          {/* Fila 1: Nombre del Producto (Izq) y Código de Barras / SKU (Der) */}
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Nombre del Producto: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><Package size={18} /></div>
                <input
                  type="text"
                  placeholder="Ej: Proteína Whey 2lb, Guantes de Boxeo 14oz..."
                  value={prodNombre}
                  onChange={(e) => setProdNombre(formatProductoNombreInput(e.target.value))}
                  className="enterprise-input input-with-icon"
                  minLength={3}
                  maxLength={40}
                  required
                  autoFocus
                />
              </div>
              <FieldHint variant="inline">
                Nombre comercial con el que se identificará el producto (de 3 a 40 caracteres).
              </FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Código de Barras / SKU: <span className="text-dim" style={{ fontSize: '0.8rem', fontWeight: 500 }}>(Opcional)</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><Barcode size={18} /></div>
                <input
                  type="text"
                  placeholder="Ej: 7861234567890 o PROT-WHEY-2LB"
                  value={prodCodigo}
                  onChange={(e) => setProdCodigo(formatCodigoBarrasSkuInput(e.target.value))}
                  className="enterprise-input input-with-icon"
                  maxLength={30}
                />
              </div>
              <FieldHint variant="inline">
                Código numérico (8-13 dígitos) o SKU alfanumérico con letras, números y guiones (- _).
              </FieldHint>
            </div>
          </div>

          {/* Fila 2: Marca Comercial (Izq) y Categoría (Der) */}
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Marca Comercial: <span className="text-error">*</span>
              </label>
              <EnterpriseSelect
                options={marcaOptions}
                value={prodMarcaId}
                onChange={(val) => setProdMarcaId(String(val))}
                placeholder="-- Seleccionar marca comercial --"
                searchPlaceholder="Buscar marca comercial..."
                defaultIcon={<Tag size={18} />}
                minDropdownWidth={320}
              />
              <FieldHint variant="inline">
                Marca, fabricante o línea comercial de este artículo.
              </FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Categoría: <span className="text-dim" style={{ fontSize: '0.8rem', fontWeight: 500 }}>(Opcional)</span>
              </label>
              <EnterpriseSelect
                options={categoriaOptions}
                value={prodCategoriaId}
                onChange={(val) => setProdCategoriaId(String(val))}
                placeholder="-- Seleccionar categoría --"
                searchPlaceholder="Buscar categoría..."
                defaultIcon={<FolderTree size={18} />}
                minDropdownWidth={320}
                clearable={true}
                onClear={() => setProdCategoriaId('')}
              />
              <FieldHint variant="inline">
                Clasificación general para agrupar el producto en reportes e inventario.
              </FieldHint>
            </div>
          </div>

          {/* Fila 3: Presentación (Izq) y Proveedor Aliado (Der) */}
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Presentación / Formato: <span className="text-dim" style={{ fontSize: '0.8rem', fontWeight: 500 }}>(Opcional)</span>
              </label>
              <EnterpriseSelect
                options={presentacionOptions}
                value={prodPresentacionId}
                onChange={(val) => setProdPresentacionId(String(val))}
                placeholder="-- Seleccionar presentación --"
                searchPlaceholder="Buscar presentación (ej: 500 ml, Caja)..."
                defaultIcon={<Layers size={18} />}
                minDropdownWidth={320}
                clearable={true}
                onClear={() => setProdPresentacionId('')}
              />
              <FieldHint variant="inline">
                Empaque o formato unitario (ej. 500 ml, Par, Unidad, Caja).
              </FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Proveedor Aliado: <span className="text-error">*</span>
              </label>
              <EnterpriseSelect
                options={proveedorOptions}
                value={prodProveedorId}
                onChange={(val) => setProdProveedorId(String(val))}
                placeholder="-- Seleccionar proveedor aliado --"
                searchPlaceholder="Buscar empresa o proveedor..."
                defaultIcon={<Building2 size={18} />}
                minDropdownWidth={320}
              />
              <FieldHint variant="inline">
                Distribuidor o contacto principal a quien se adquiere el producto.
              </FieldHint>
            </div>
          </div>

          {/* Fila 4: Control de Caducidad y Perecibilidad */}
          <div className="perecedero-config-card">
            <div className="flex-justify-between">
              <div>
                <span className="fs-xl fw-700" style={{ display: 'block', marginBottom: '0.2rem' }}>
                  ¿Es un producto perecedero con fecha de caducidad?
                </span>
                <p style={{ margin: 0, fontSize: '0.825rem', color: 'var(--color-text-dim)' }}>
                  Activa esta opción si el producto vence con el tiempo para habilitar alertas y trazabilidad.
                </p>
              </div>
              <Toggle checked={prodEsPerecedero} onChange={setProdEsPerecedero} />
            </div>

            {prodEsPerecedero && (
              <div className="grid-2-cols gap-xl mt-lg pt-md" style={{ borderTop: '1px dashed var(--color-border)' }}>
                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">
                    Fecha de Caducidad: <span className="text-error">*</span>
                  </label>
                  <EnterpriseDatePicker
                    value={prodFechaVencimiento}
                    onChange={setProdFechaVencimiento}
                    placeholder="Seleccionar fecha de vencimiento..."
                    minDate={new Date().toISOString().split('T')[0]}
                  />
                  <FieldHint variant="inline">
                    Fecha límite válida (no puede ser anterior a la fecha actual).
                  </FieldHint>
                </div>

                {!editingProducto && (
                  <div className="flex-col gap-sm">
                    <label className="fs-xl fw-700">
                      Lote Inicial: <span className="text-dim" style={{ fontSize: '0.8rem', fontWeight: 500 }}>(Opcional)</span>
                    </label>
                    <div className="input-icon-wrapper">
                      <div className="input-icon"><Hash size={18} /></div>
                      <input
                        type="text"
                        className="enterprise-input input-with-icon"
                        placeholder="Ej: LOTE-2026-A o PERCHA-1-A"
                        value={prodLoteInicial}
                        onChange={(e) => setProdLoteInicial(formatLoteInput(e.target.value))}
                        maxLength={30}
                      />
                    </div>
                    <FieldHint variant="inline">
                      Estructura separada por guiones (ej. LOTE-2026-A, PERCHA-1-FILA-2).
                    </FieldHint>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Fila 5: Stock Inicial (Izq) y Stock Mínimo (Der) */}
          <div className="grid-2-cols gap-xl">
            {!editingProducto ? (
              <div className="flex-col gap-sm">
                <label className="fs-xl fw-700">
                  Stock Inicial (Kardex): <span className="text-error">*</span>
                </label>
                <div className="input-icon-wrapper">
                  <div className="input-icon"><Boxes size={18} /></div>
                  <input
                    type="number"
                    min="0"
                    max="100000"
                    className="enterprise-input input-with-icon"
                    placeholder="Ej: 10"
                    value={prodStockInicial}
                    onChange={(e) => setProdStockInicial(e.target.value.replace(/\D/g, ''))}
                    required
                  />
                </div>
                <FieldHint variant="inline">
                  Cantidad física disponible (número entero entre 0 y 100,000 unidades).
                </FieldHint>
              </div>
            ) : (
              <div className="flex-col gap-sm">
                <label className="fs-xl fw-700">
                  Stock Físico en Kardex:
                </label>
                <div className="input-icon-wrapper">
                  <div className="input-icon"><Boxes size={18} /></div>
                  <input
                    type="text"
                    className="enterprise-input input-with-icon"
                    value={`${editingProducto.stock || 0} unidades`}
                    disabled
                    style={{ opacity: 0.75, cursor: 'not-allowed', background: 'rgba(255,255,255,0.02)' }}
                  />
                </div>
                <FieldHint variant="inline">
                  El stock físico se administra mediante movimientos registrados en Kardex.
                </FieldHint>
              </div>
            )}

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Stock Mínimo (Disparador de Alerta): <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><AlertTriangle size={18} /></div>
                <input
                  type="number"
                  min="1"
                  max="50000"
                  className="enterprise-input input-with-icon"
                  placeholder="Ej: 5"
                  value={prodStockMinimo}
                  onChange={(e) => setProdStockMinimo(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>
              <FieldHint variant="inline">
                Umbral de advertencia (número entero mayor o igual a 1).
              </FieldHint>
            </div>
          </div>

          {/* Fila 6: Estructura Financiera (Precios de Venta y Margen) */}
          <div className="financiera-section-card">
            <div className="flex-col gap-xs">
              <div className="flex-align-center gap-sm">
                <div className="title-icon-pill title-icon-pill--cyan">
                  <DollarSign size={18} />
                </div>
                <h4 className="fs-xl fw-800 m-0" style={{ color: '#38BDF8' }}>
                  Estructura Financiera (Precios de Venta y Margen)
                </h4>
              </div>
              <p style={{ margin: 0, fontSize: '0.825rem', color: 'var(--color-text-dim)' }}>
                Define el costo y los precios de venta. Ganancia reglamentada: mínimo 15% y máximo 125% para PVP Mostrador.
              </p>
            </div>

            {/* Precio Costo de Compra */}
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Precio Costo de Compra ($): <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><DollarSign size={18} /></div>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="enterprise-input input-with-icon"
                  placeholder="0.00"
                  value={prodPrecioCosto}
                  onChange={(e) => setProdPrecioCosto(e.target.value)}
                  required
                />
              </div>
              <FieldHint variant="inline">
                Precio neto unitario mayor a $0.00 que pagas a tu proveedor por el artículo.
              </FieldHint>
            </div>

            {/* Grid 2x2 para los 4 precios de venta */}
            <div className="prices-multi-grid">
              {/* Precio 1 */}
              <div className="price-box-card">
                <label className="price-box-label">
                  <span>Precio 1: PVP Mostrador (Estándar)</span>
                  <span className="text-error">*</span>
                </label>
                <div className="input-icon-wrapper">
                  <div className="input-icon"><DollarSign size={18} /></div>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="enterprise-input input-with-icon"
                    placeholder="0.00"
                    value={prodPrecio1}
                    onChange={(e) => setProdPrecio1(e.target.value)}
                    required
                  />
                </div>
                <FieldHint variant="inline">
                  {margin1.hasData ? (
                    <span style={{ color: margin1.isLoss || parseFloat(margin1.marginPct) < 15 || parseFloat(margin1.marginPct) > 125 ? '#EF4444' : '#10B981', fontWeight: 600 }}>
                      Ganancia: <strong>${margin1.profit}</strong> ({margin1.marginPct}%) {parseFloat(margin1.marginPct) < 15 ? '• Mínimo 15%' : parseFloat(margin1.marginPct) > 125 ? '• Máx 125%' : '• Válido'}
                    </span>
                  ) : (
                    <span>PVP estándar al público (margen obligatorio: 15% a 125%).</span>
                  )}
                </FieldHint>
              </div>

              {/* Precio 2 */}
              <div className="price-box-card">
                <label className="price-box-label">
                  <span>Precio 2: Mayorista / Promoción</span>
                </label>
                <div className="input-icon-wrapper">
                  <div className="input-icon"><DollarSign size={18} /></div>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="enterprise-input input-with-icon"
                    placeholder="0.00"
                    value={prodPrecio2}
                    onChange={(e) => setProdPrecio2(e.target.value)}
                  />
                </div>
                <FieldHint variant="inline">
                  {margin2.hasData ? (
                    <span style={{ color: margin2.isLoss || parseFloat(margin2.marginPct) < 5 || parseFloat(margin2.marginPct) > 125 ? '#EF4444' : '#10B981', fontWeight: 600 }}>
                      Ganancia: <strong>${margin2.profit}</strong> ({margin2.marginPct}%) {parseFloat(margin2.marginPct) < 5 ? '• Mín 5%' : parseFloat(margin2.marginPct) > 125 ? '• Máx 125%' : '• Válido'}
                    </span>
                  ) : (
                    <span>Precio para compras por volumen (debe ser mayor al costo y menor o igual a P1).</span>
                  )}
                </FieldHint>
              </div>

              {/* Precio 3 */}
              <div className="price-box-card">
                <label className="price-box-label">
                  <span>Precio 3: Alumnos / Afiliados</span>
                </label>
                <div className="input-icon-wrapper">
                  <div className="input-icon"><DollarSign size={18} /></div>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="enterprise-input input-with-icon"
                    placeholder="0.00"
                    value={prodPrecio3}
                    onChange={(e) => setProdPrecio3(e.target.value)}
                  />
                </div>
                <FieldHint variant="inline">
                  {margin3.hasData ? (
                    <span style={{ color: margin3.isLoss || parseFloat(margin3.marginPct) < 5 || parseFloat(margin3.marginPct) > 125 ? '#EF4444' : '#10B981', fontWeight: 600 }}>
                      Ganancia: <strong>${margin3.profit}</strong> ({margin3.marginPct}%) {parseFloat(margin3.marginPct) < 5 ? '• Mín 5%' : parseFloat(margin3.marginPct) > 125 ? '• Máx 125%' : '• Válido'}
                    </span>
                  ) : (
                    <span>Tarifa preferencial para miembros o alumnos (mayor al costo y menor o igual a P1).</span>
                  )}
                </FieldHint>
              </div>

              {/* Precio 4 */}
              <div className="price-box-card">
                <label className="price-box-label">
                  <span>Precio 4: Instructores / Especial</span>
                </label>
                <div className="input-icon-wrapper">
                  <div className="input-icon"><DollarSign size={18} /></div>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="enterprise-input input-with-icon"
                    placeholder="0.00"
                    value={prodPrecio4}
                    onChange={(e) => setProdPrecio4(e.target.value)}
                  />
                </div>
                <FieldHint variant="inline">
                  {margin4.hasData ? (
                    <span style={{ color: margin4.isLoss || parseFloat(margin4.marginPct) < 5 || parseFloat(margin4.marginPct) > 125 ? '#EF4444' : '#10B981', fontWeight: 600 }}>
                      Ganancia: <strong>${margin4.profit}</strong> ({margin4.marginPct}%) {parseFloat(margin4.marginPct) < 5 ? '• Mín 5%' : parseFloat(margin4.marginPct) > 125 ? '• Máx 125%' : '• Válido'}
                    </span>
                  ) : (
                    <span>Tarifa docente o colaborativa (mayor al costo y menor o igual a P1).</span>
                  )}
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
        maxWidth="624px"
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
            <Plus size={32} />
            <span>Nueva Entrada (Compra/Ingreso)</span>
          </button>
          <button
            type="button"
            className={`kardex-tab-btn ${kardexSubTab === 'AJUSTE_MERMA' ? 'kardex-tab-btn--active-merma' : ''}`}
            onClick={() => setKardexSubTab('AJUSTE_MERMA')}
          >
            <AlertTriangle size={32} />
            <span>Registrar Merma / Pérdida</span>
          </button>
          <button
            type="button"
            className={`kardex-tab-btn ${kardexSubTab === 'HISTORIAL' ? 'kardex-tab-btn--active-historial' : ''}`}
            onClick={() => setKardexSubTab('HISTORIAL')}
          >
            <History size={32} />
            <span>Historial Global ({movimientosGlobales.length})</span>
          </button>
        </div>

        {kardexSubTab === 'HISTORIAL' ? (
          <div className="flex-col gap-md">
            <div className="kardex-modal-list">
              {movimientosGlobales.length > 0 ? (
                <div className="flex-col gap-sm">
                  {movimientosGlobales.map((h) => (
                    <div
                      key={h.id}
                      className="kardex-history-item-card"
                    >
                      <div className="kardex-history-item-main">
                        <div className="kardex-history-title-row">
                          <span className="kardex-history-item-name">
                            {h.producto?.presentacion?.nombre
                              ? `${h.producto.nombre} - ${h.producto.presentacion.nombre}`
                              : (h.producto?.nombre || `Producto #${h.producto_id}`)}
                          </span>
                          <span className="kardex-history-motivo-badge">{h.motivo}</span>
                          {h.lote && <span className="kardex-history-lote-badge">Lote: {h.lote}</span>}
                        </div>
                        <div className="kardex-history-item-meta">
                          <span>{new Date(h.fecha_creacion).toLocaleString('es-EC')}</span>
                          <span>•</span>
                          <span className="kardex-history-user">@{h.usuario?.username || 'Sistema'}</span>
                          {h.fecha_caducidad && (
                            <>
                              <span>•</span>
                              <span className="kardex-history-caducidad">
                                Vence: {new Date(h.fecha_caducidad).toLocaleDateString('es-EC')}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="kardex-history-qty-wrap">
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
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-dim my-2xl">
                  No hay movimientos de inventario registrados todavía.
                </p>
              )}
            </div>

            <FieldHint variant="card" intent="info" prefix="NOTA:">
              Registro cronológico inmutable de entradas por compras, salidas automáticas por ventas POS y ajustes por mermas o devoluciones.
            </FieldHint>
          </div>
        ) : (
          <form id="kardexForm" onSubmit={handleSaveKardex} className="flex-col gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Seleccionar Producto: <span className="text-error">*</span>
              </label>
              <EnterpriseSelect
                options={productos.map((p) => {
                  const labelNombre = p.presentacion?.nombre
                    ? `${p.nombre} - ${p.presentacion.nombre}`
                    : p.nombre;
                  return {
                    value: p.id,
                    label: labelNombre,
                    subtitle: `Stock actual: ${p.stock} unidades ${p.es_perecedero ? '• Perecedero' : ''}`,
                    badge: p.stock <= 0 ? 'Agotado' : `${p.stock} un.`,
                    icon: <Boxes size={16} />,
                  };
                })}
                value={kardexProductoId}
                onChange={(val) => setKardexProductoId(Number(val))}
                placeholder="-- Seleccionar producto --"
                searchPlaceholder="Escribe para filtrar producto o presentación..."
                defaultIcon={<Boxes size={18} />}
              />
              <FieldHint variant="inline">
                Producto o formato unitario al que se afectará el stock en almacén.
              </FieldHint>
            </div>

            <div className="grid-2-cols gap-xl">
              <div className="flex-col gap-sm">
                <label className="fs-xl fw-700">
                  Cantidad a Afectar: <span className="text-error">*</span>
                </label>
                <div className="input-icon-wrapper">
                  <div className="input-icon"><Hash size={18} /></div>
                  <input
                    type="number"
                    min="1"
                    className="enterprise-input input-with-icon"
                    value={kardexCantidad}
                    onChange={(e) => setKardexCantidad(e.target.value)}
                    required
                  />
                </div>
                <FieldHint variant="inline">
                  Unidades físicas a ingresar o dar de baja.
                </FieldHint>
              </div>

              <div className="flex-col gap-sm">
                <label className="fs-xl fw-700">
                  Número de Lote: <span className="text-error">*</span>
                </label>
                <div className="input-icon-wrapper">
                  <div className="input-icon"><Tag size={18} /></div>
                  <input
                    type="text"
                    className="enterprise-input input-with-icon"
                    placeholder="Ej: L-2026-001"
                    value={kardexLote}
                    onChange={(e) => setKardexLote(formatLoteInput(e.target.value))}
                    required
                  />
                </div>
                <FieldHint variant="inline">
                  Código identificador de lote o remesa de origen.
                </FieldHint>
              </div>
            </div>

            {productos.find((p) => p.id === kardexProductoId)?.es_perecedero && kardexSubTab === 'ENTRADA' && (
              <div className="flex-col gap-sm">
                <label className="fs-xl fw-700">
                  Fecha de Caducidad: <span className="text-error">*</span>
                </label>
                <EnterpriseDatePicker
                  value={kardexFechaCaducidad}
                  onChange={setKardexFechaCaducidad}
                  placeholder="Seleccionar fecha de caducidad del lote..."
                  minDate={new Date().toISOString().split('T')[0]}
                />
                <FieldHint variant="inline">
                  Fecha límite de consumo para productos perecederos.
                </FieldHint>
              </div>
            )}

            <div className="flex-col gap-sm">
              <Textarea
                label={kardexSubTab === 'AJUSTE_MERMA' ? 'Motivo de la Merma' : 'Motivo / Justificación'}
                requiredAsterisk={true}
                required={true}
                icon={<AlignLeft size={18} />}
                value={kardexMotivo}
                onChange={(e) => setKardexMotivo(e.target.value)}
                placeholder={
                  kardexSubTab === 'AJUSTE_MERMA'
                    ? 'Ej: Caducado, rotura en transporte, empaque abierto...'
                    : 'Ej: Factura de proveedor #123, reabastecimiento programado...'
                }
                rows={3}
                maxLength={150}
                showCount={true}
              />
              <FieldHint variant="inline">
                {kardexSubTab === 'AJUSTE_MERMA'
                  ? 'Explicación detallada del motivo por el cual se da de baja este inventario.'
                  : 'Referencia de factura, orden de compra o justificación del ingreso.'}
              </FieldHint>
            </div>

            {kardexSubTab === 'AJUSTE_MERMA' ? (
              <FieldHint variant="card" intent="error" prefix="NOTA:">
                Este ajuste descuenta las unidades físicas del inventario y no genera ingresos financieros ni utilidades en Caja, asumiendo el costo como pérdida contable.
              </FieldHint>
            ) : (
              <FieldHint variant="card" intent="entrada" prefix="NOTA:">
                Este movimiento suma de inmediato existencias físicas al stock del producto, reflejándose en el inventario activo y en el historial de Kardex.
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
          maxWidth="624px"
          footer={
            <Button onClick={() => setShowProductHistoryModal(false)}>
              <span>Cerrar</span>
            </Button>
          }
        >
          <div className="product-history-info-card">
            <div className="product-history-info-grid">
              <div className="flex-col gap-xs">
                <div className="product-history-info-row">
                  <span className="product-history-label">Producto:</span>
                  <span className="product-history-value">{historyTargetProduct.nombre}</span>
                </div>
                <div className="product-history-info-row">
                  <span className="product-history-label">Capacidad del Contenido:</span>
                  <span className="product-history-value">
                    {historyTargetProduct.presentacion?.nombre || 'Unidad estándar'}
                  </span>
                </div>
              </div>

              <div className="flex-col gap-xs">
                <div className="product-history-info-row">
                  <span className="product-history-label">Stock actual:</span>
                  <span className="product-history-value">{historyTargetProduct.stock} unidades</span>
                </div>
                <div className="product-history-info-row">
                  <span className="product-history-label">Stock mínimo:</span>
                  <span className="product-history-value">{historyTargetProduct.stock_minimo} unidades</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex-col gap-md">
            <div className="kardex-modal-list">
              {productHistory.length > 0 ? (
                <div className="flex-col gap-sm">
                  {productHistory.map((h) => (
                    <div
                      key={h.id}
                      className="kardex-history-item-card"
                    >
                      <div className="kardex-history-item-main">
                        <div className="kardex-history-title-row">
                          <span className="kardex-history-item-name">{h.motivo}</span>
                          {h.lote && <span className="kardex-history-lote-badge">Lote: {h.lote}</span>}
                        </div>
                        <div className="kardex-history-item-meta">
                          <span>{new Date(h.fecha_creacion).toLocaleString('es-EC')}</span>
                          <span>•</span>
                          <span className="kardex-history-user">@{h.usuario?.username || 'Admin'}</span>
                          {h.fecha_caducidad && (
                            <>
                              <span>•</span>
                              <span className="kardex-history-caducidad">
                                Caducidad: {new Date(h.fecha_caducidad).toLocaleDateString('es-EC')}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="kardex-history-qty-wrap">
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
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-dim my-2xl">
                  No hay movimientos registrados para este artículo aún.
                </p>
              )}
            </div>

            <FieldHint variant="card" intent="info" prefix="NOTA:">
              Detalle exclusivo de entradas, salidas y mermas imputadas a este producto.
            </FieldHint>
          </div>
        </Modal>
      )}
    </div>
  );
};
