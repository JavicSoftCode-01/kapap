import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Package,
  Plus,
  ArrowUpDown,
  History,
  Tag,
  DollarSign,
  AlertTriangle,
  Search,
  Edit2,
  Trash2,
  Boxes,
  Barcode,
  LayoutGrid,
  ListOrdered,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import './styles/Productos.css';

interface Marca {
  id: number;
  nombre: string;
}

interface Proveedor {
  id: number;
  nombre_empresa: string;
}

interface Producto {
  id: number;
  nombre: string;
  codigo_barras?: string | null;
  marca_id: number;
  proveedor_id: number;
  precio_compra: number | string;
  pvp: number | string;
  stock: number;
  stock_minimo: number;
  marca?: Marca;
  proveedor?: Proveedor;
}

interface MovimientoKardex {
  id: number;
  producto_id: number;
  tipo: 'ENTRADA' | 'SALIDA';
  cantidad: number;
  motivo: string;
  fecha_creacion: string;
  producto?: { id: number; nombre: string };
  usuario?: { id: number; username: string };
}

export const Productos: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [productos, setProductos] = useState<Producto[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [movimientosGlobales, setMovimientosGlobales] = useState<MovimientoKardex[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Views
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_STOCK'>('ALL');
  const [activeView, setActiveView] = useState<'CARDS' | 'KARDEX_TABLE'>('CARDS');

  // Modals state
  const [showProductoModal, setShowProductoModal] = useState(false);
  const [editingProducto, setEditingProducto] = useState<Producto | null>(null);

  // Form states for Producto
  const [prodNombre, setProdNombre] = useState('');
  const [prodCodigo, setProdCodigo] = useState('');
  const [prodMarcaId, setProdMarcaId] = useState<string>('');
  const [prodProveedorId, setProdProveedorId] = useState<string>('');
  const [prodPrecioCompra, setProdPrecioCompra] = useState('20.00');
  const [prodPvp, setProdPvp] = useState('35.00');
  const [prodStockInicial, setProdStockInicial] = useState('10');
  const [prodStockMinimo, setProdStockMinimo] = useState('5');

  // Form states for Kardex Movement
  const [showKardexModal, setShowKardexModal] = useState(false);
  const [kardexProductoId, setKardexProductoId] = useState<number | null>(null);
  const [kardexTipo, setKardexTipo] = useState<'ENTRADA' | 'SALIDA'>('ENTRADA');
  const [kardexCantidad, setKardexCantidad] = useState('5');
  const [kardexMotivo, setKardexMotivo] = useState('');

  // History modal for specific product
  const [showProductHistoryModal, setShowProductHistoryModal] = useState(false);
  const [productHistory, setProductHistory] = useState<MovimientoKardex[]>([]);
  const [historyTargetProduct, setHistoryTargetProduct] = useState<Producto | null>(null);

  // 1. Cargar datos iniciales
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [prodRes, marcasRes, provRes] = await Promise.all([
        fetchApi('/productos'),
        fetchApi('/marcas').catch(() => ({ data: [] })),
        fetchApi('/proveedores').catch(() => ({ data: [] })),
      ]);

      setProductos(prodRes.data || []);
      setMarcas(marcasRes.data || []);
      setProveedores(provRes.data || []);

      // Preseleccionar si están disponibles
      if (marcasRes.data && marcasRes.data.length > 0 && !prodMarcaId) {
        setProdMarcaId(String(marcasRes.data[0].id));
      }
      if (provRes.data && provRes.data.length > 0 && !prodProveedorId) {
        setProdProveedorId(String(provRes.data[0].id));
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

  // 2. Métricas Resumen
  const totalArticulos = productos.length;
  const totalUnidades = useMemo(() => productos.reduce((acc, p) => acc + (p.stock || 0), 0), [productos]);
  const valorizacionPVP = useMemo(
    () => productos.reduce((acc, p) => acc + Number(p.pvp || 0) * (p.stock || 0), 0),
    [productos]
  );
  const stockCriticoCount = useMemo(
    () => productos.filter((p) => p.stock <= (p.stock_minimo || 5)).length,
    [productos]
  );

  // 3. Filtrar catálogo
  const filteredProductos = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return productos.filter((p) => {
      // Filtro texto
      const matchesText =
        !term ||
        p.nombre.toLowerCase().includes(term) ||
        (p.codigo_barras && p.codigo_barras.toLowerCase().includes(term)) ||
        (p.marca?.nombre && p.marca.nombre.toLowerCase().includes(term)) ||
        (p.proveedor?.nombre_empresa && p.proveedor.nombre_empresa.toLowerCase().includes(term));

      // Filtro stock
      let matchesStock = true;
      if (stockFilter === 'IN_STOCK') matchesStock = p.stock > (p.stock_minimo || 5);
      else if (stockFilter === 'LOW_STOCK') matchesStock = p.stock > 0 && p.stock <= (p.stock_minimo || 5);
      else if (stockFilter === 'OUT_STOCK') matchesStock = p.stock <= 0;

      return matchesText && matchesStock;
    });
  }, [productos, searchTerm, stockFilter]);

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

      // Si no existen marcas o proveedores aún, crearlos automáticamente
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

      if (editingProducto) {
        await fetchApi(`/productos/${editingProducto.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            nombre: prodNombre.trim(),
            codigo_barras: prodCodigo.trim() || null,
            marca_id: finalMarcaId,
            proveedor_id: finalProvId,
            precio_compra: Number(prodPrecioCompra),
            pvp: Number(prodPvp),
            stock_minimo: Number(prodStockMinimo),
          }),
        });
        showToast('Producto actualizado correctamente', 'success');
      } else {
        await fetchApi('/productos', {
          method: 'POST',
          body: JSON.stringify({
            nombre: prodNombre.trim(),
            codigo_barras: prodCodigo.trim() || null,
            marca_id: finalMarcaId,
            proveedor_id: finalProvId,
            precio_compra: Number(prodPrecioCompra),
            pvp: Number(prodPvp),
            stock: Number(prodStockInicial),
            stock_minimo: Number(prodStockMinimo),
          }),
        });
        showToast('Producto registrado en inventario', 'success');
      }

      setShowProductoModal(false);
      setEditingProducto(null);
      resetProductoForm();
      loadData();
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
    setProdPrecioCompra('20.00');
    setProdPvp('35.00');
    setProdStockInicial('10');
    setProdStockMinimo('5');
  };

  // 5. Registrar Movimiento Kardex
  const handleSaveKardex = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kardexProductoId) return;

    try {
      await fetchApi('/kardex', {
        method: 'POST',
        body: JSON.stringify({
          producto_id: kardexProductoId,
          tipo: kardexTipo,
          cantidad: Number(kardexCantidad),
          motivo: kardexMotivo.trim() || undefined,
        }),
      });

      showToast(`Movimiento de Kardex (${kardexTipo}) registrado exitosamente`, 'success');
      setShowKardexModal(false);
      setKardexCantidad('5');
      setKardexMotivo('');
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
            <div className="stat-pill stat-pill--warning">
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
        </StatsScrollContainer>

        <div className="productos-actions">
          <button
            className="btn-secondary-action"
            onClick={() => {
              if (productos.length > 0) {
                setKardexProductoId(productos[0].id);
              }
              setShowKardexModal(true);
            }}
          >
            <ArrowUpDown size={16} />
            <span>Ajuste Kardex (Entrada/Salida)</span>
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
            placeholder="Buscar por nombre, código de barras, marca o proveedor..."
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
        </div>

        <div className="page-filter-pills">
          <button
            className={`filter-pill-btn ${activeView === 'CARDS' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveView('CARDS')}
            title="Vista Cuadrícula"
          >
            <LayoutGrid size={15} />
            <span>Artículos</span>
          </button>
          <button
            className={`filter-pill-btn ${activeView === 'KARDEX_TABLE' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveView('KARDEX_TABLE')}
            title="Movimientos Kardex"
          >
            <ListOrdered size={15} />
            <span>Historial Kardex</span>
          </button>
        </div>
      </div>

      {/* 3. Vista Principal: Catálogo de Productos */}
      {activeView === 'CARDS' ? (
        filteredProductos.length > 0 ? (
          <div className="grid-cards-sm">
            {filteredProductos.map((p) => {
              const stockStatus =
                p.stock <= 0
                  ? 'empty'
                  : p.stock <= (p.stock_minimo || 5)
                  ? 'low'
                  : 'good';

              return (
                <div key={p.id} className="producto-card">
                  <div className="producto-card-header">
                    <span className="producto-brand-tag">
                      <Tag size={12} />
                      <span>{p.marca?.nombre || 'Marca General'}</span>
                    </span>

                    <span
                      className={`producto-stock-badge ${
                        stockStatus === 'good'
                          ? 'producto-stock-badge--good'
                          : stockStatus === 'low'
                          ? 'producto-stock-badge--low'
                          : 'producto-stock-badge--empty'
                      }`}
                    >
                      {p.stock > 0 ? `${p.stock} unidades` : 'Agotado'}
                    </span>
                  </div>

                  <div className="producto-info-block">
                    <h3 className="producto-name">{p.nombre}</h3>
                    {p.codigo_barras && (
                      <span className="producto-code">
                        <Barcode size={13} className="producto-barcode-icon" />
                        {p.codigo_barras}
                      </span>
                    )}
                  </div>

                  <div className="producto-pricing-row">
                    <div className="price-item">
                      <span className="price-item-label">Costo Compra</span>
                      <span className="price-item-value">${Number(p.precio_compra).toFixed(2)}</span>
                    </div>
                    <div className="price-item">
                      <span className="price-item-label">PVP (Venta)</span>
                      <span className="price-item-value price-item-value--pvp">
                        ${Number(p.pvp).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="producto-card-footer">
                    <button
                      className="btn-kardex-adjust"
                      onClick={() => {
                        setKardexProductoId(p.id);
                        setShowKardexModal(true);
                      }}
                      title="Registrar entrada o salida en Kardex"
                    >
                      <ArrowUpDown size={13} />
                      <span>Kardex</span>
                    </button>

                    <div className="producto-footer-actions">
                      <button
                        className="btn-card-action"
                        onClick={() => handleOpenProductHistory(p)}
                        title="Ver historial de movimientos"
                      >
                        <History size={14} />
                      </button>

                      <button
                        className="btn-card-action"
                        onClick={() => {
                          setEditingProducto(p);
                          setProdNombre(p.nombre);
                          setProdCodigo(p.codigo_barras || '');
                          setProdMarcaId(String(p.marca_id));
                          setProdProveedorId(String(p.proveedor_id));
                          setProdPrecioCompra(String(p.precio_compra));
                          setProdPvp(String(p.pvp));
                          setProdStockMinimo(String(p.stock_minimo || 5));
                          setShowProductoModal(true);
                        }}
                        title="Editar producto"
                      >
                        <Edit2 size={14} />
                      </button>

                      <button
                        className="btn-card-action btn-card-action--delete"
                        onClick={() => handleDeleteProducto(p.id, p.nombre)}
                        title="Eliminar producto"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : isLoading ? (
          <div className="kardex-loading-box">
            <span className="loader" />
          </div>
        ) : (
          <EmptyState
            icon={<Package size={32} />}
            title={
              productos.length === 0
                ? 'No hay productos registrados'
                : 'No se encontraron resultados'
            }
            description={
              productos.length === 0
                ? 'Empieza creando el primer artículo de tu inventario.'
                : 'Prueba con otros términos de búsqueda o filtros.'
            }
            action={
              productos.length === 0 ? (
                <Button onClick={() => setShowProductoModal(true)}>
                  <Plus size={16} />
                  <span>Registrar Primer Producto</span>
                </Button>
              ) : undefined
            }
          />
        )
      ) : (
        /* Vista de Movimientos de Kardex Globales */
        <div className="kardex-table-card">
          <div className="kardex-header-row">
            <h3 className="kardex-header-title">Historial de Movimientos de Kardex</h3>
            <span className="kardex-header-meta">
              Últimos {movimientosGlobales.length} registros
            </span>
          </div>

          {movimientosGlobales.length > 0 ? (
            <div className="kardex-table-wrapper">
              <table className="kardex-table">
                <thead>
                  <tr>
                    <th className="kardex-table-th">Fecha / Hora</th>
                    <th className="kardex-table-th">Producto</th>
                    <th className="kardex-table-th">Tipo</th>
                    <th className="kardex-table-th">Cantidad</th>
                    <th className="kardex-table-th">Motivo</th>
                    <th className="kardex-table-th">Usuario</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientosGlobales.map((m) => (
                    <tr key={m.id}>
                      <td className="kardex-table-td--date">
                        {new Date(m.fecha_creacion).toLocaleString('es-EC')}
                      </td>
                      <td className="kardex-table-td--bold">
                        {m.producto?.nombre || `Producto #${m.producto_id}`}
                      </td>
                      <td className="kardex-table-td">
                        <span
                          className={`kardex-badge-tipo ${
                            m.tipo === 'ENTRADA' ? 'kardex-badge-tipo--entrada' : 'kardex-badge-tipo--salida'
                          }`}
                        >
                          {m.tipo === 'ENTRADA' ? '+ ENTRADA' : '- SALIDA'}
                        </span>
                      </td>
                      <td className="kardex-table-td--qty">
                        {m.cantidad}
                      </td>
                      <td className="kardex-table-td--muted">
                        {m.motivo}
                      </td>
                      <td className="kardex-table-td--user">
                        @{m.usuario?.username || 'Sistema'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="kardex-empty-msg">
              No hay movimientos de inventario registrados todavía.
            </p>
          )}
        </div>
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
          <div className="input-group">
            <label className="input-label">Nombre del Producto *</label>
            <input
              type="text"
              placeholder="Ej: Guantes de Boxeo 14oz, Kimono BJJ A2..."
              value={prodNombre}
              onChange={(e) => setProdNombre(e.target.value)}
              className="enterprise-input"
              required
              autoFocus
            />
          </div>

          <div className="input-group">
            <label className="input-label">Código de Barras (Opcional)</label>
            <input
              type="text"
              placeholder="Ej: 7861234567890 (o escanear con lector)"
              value={prodCodigo}
              onChange={(e) => setProdCodigo(e.target.value)}
              className="enterprise-input"
            />
          </div>

          <div className="grid-2 gap-md">
            <div className="input-group">
              <label className="input-label">Marca Comercial *</label>
              <select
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
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Proveedor:</label>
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
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Precio Costo ($):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input"
                value={prodPrecioCompra}
                onChange={(e) => setProdPrecioCompra(e.target.value)}
                required
              />
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">PVP / Venta ($):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input"
                value={prodPvp}
                onChange={(e) => setProdPvp(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="grid-2-cols gap-xl">
            {!editingProducto && (
              <div className="flex-col gap-sm">
                <label className="fs-xl fw-700">Stock Inicial:</label>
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
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Stock Mínimo (Alerta):</label>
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
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Código de Barras / SKU (Opcional):</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. KAP-EQ-001"
              value={prodCodigo}
              onChange={(e) => setProdCodigo(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* 5. Modal: Registrar Movimiento Kardex */}
      <Modal
        isOpen={showKardexModal}
        onClose={() => setShowKardexModal(false)}
        title="Registrar Movimiento en Kardex"
        icon={<ArrowUpDown size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowKardexModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="kardexForm">
              <ArrowUpDown size={16} />
              <span>Aplicar Movimiento</span>
            </Button>
          </>
        }
      >
        <form id="kardexForm" onSubmit={handleSaveKardex} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Seleccionar Producto:</label>
            <select
              className="enterprise-input"
              value={kardexProductoId || ''}
              onChange={(e) => setKardexProductoId(Number(e.target.value))}
              required
            >
              {productos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} (Stock actual: {p.stock})
                </option>
              ))}
            </select>
          </div>
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Tipo de Movimiento:</label>
              <select
                className="enterprise-input"
                value={kardexTipo}
                onChange={(e) => setKardexTipo(e.target.value as any)}
              >
                <option value="ENTRADA">+ ENTRADA (Reabastecimiento)</option>
                <option value="SALIDA">- SALIDA (Ajuste / Merma)</option>
              </select>
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Cantidad:</label>
              <input
                type="number"
                min="1"
                className="enterprise-input"
                value={kardexCantidad}
                onChange={(e) => setKardexCantidad(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Motivo / Justificación:</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. Factura de compra #1234, ajuste de inventario..."
              value={kardexMotivo}
              onChange={(e) => setKardexMotivo(e.target.value)}
            />
          </div>
        </form>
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
            <span className="fs-sm text-primary">
              {historyTargetProduct.nombre} (Stock actual: {historyTargetProduct.stock})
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
                      <span className="fw-700 fs-md">{h.motivo}</span>
                      <span className="fs-sm text-dim">
                        {new Date(h.fecha_creacion).toLocaleString('es-EC')} · @{h.usuario?.username || 'Admin'}
                      </span>
                    </div>
                    <span
                      className={`kardex-badge-tipo ${
                        h.tipo === 'ENTRADA' ? 'kardex-badge-tipo--entrada' : 'kardex-badge-tipo--salida'
                      }`}
                    >
                      {h.tipo === 'ENTRADA' ? `+${h.cantidad}` : `-${h.cantidad}`}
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
