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
  X,
  Sparkles,
  ArrowRight,
  Boxes,
  Barcode,
  LayoutGrid,
  ListOrdered,
} from 'lucide-react';
import { Button } from '../components/Button';
import './Productos.css';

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

  // 6. Cargar datos de demostración
  const handleSeedDemoData = async () => {
    setIsLoading(true);
    try {
      // 1. Obtener o crear Marca
      let mId: number;
      const existingMarcas = await fetchApi('/marcas');
      const foundMarca = (existingMarcas.data || []).find(
        (m: any) => m.nombre.toLowerCase() === 'kapap pro gear'
      );
      if (foundMarca) {
        mId = foundMarca.id;
      } else {
        const marca = await fetchApi('/marcas', {
          method: 'POST',
          body: JSON.stringify({ nombre: 'KAPAP Pro Gear' }),
        });
        mId = marca.data.id;
      }

      // 2. Obtener o crear Proveedor
      let pId: number;
      const existingProvs = await fetchApi('/proveedores');
      const foundProv = (existingProvs.data || []).find(
        (p: any) =>
          p.nombre_empresa?.toLowerCase().includes('marcial') ||
          p.nombre_proveedor?.toLowerCase().includes('carlos')
      );
      if (foundProv) {
        pId = foundProv.id;
      } else {
        const prov = await fetchApi('/proveedores', {
          method: 'POST',
          body: JSON.stringify({
            nombre_proveedor: 'Carlos Mendoza',
            nombre_empresa: 'Marcial Supplies Ecuador',
            telefono_empresa: '0987654321',
            correo_empresa: 'contacto@marcialsupplies.com',
            ubicacion_empresa: 'Quito, Ecuador',
          }),
        });
        pId = prov.data.id;
      }

      // 3. Obtener productos existentes para no duplicar
      const existingProds = await fetchApi('/productos');
      const existingCodigos = new Set(
        (existingProds.data || []).map((p: any) => p.codigo_barras?.toUpperCase())
      );

      const items = [
        {
          nombre: 'Guantes de Boxeo Pro 14oz (Negro/Naranja)',
          codigo_barras: 'KAP-BOX-14OZ',
          precio_compra: 28.0,
          pvp: 55.0,
          stock: 15,
          stock_minimo: 4,
        },
        {
          nombre: 'Vendas de Mano Elásticas 4.5m',
          codigo_barras: 'KAP-WRAP-45',
          precio_compra: 4.5,
          pvp: 12.0,
          stock: 35,
          stock_minimo: 8,
        },
        {
          nombre: 'Espinilleras Muay Thai Alta Densidad',
          codigo_barras: 'KAP-SHIN-PRO',
          precio_compra: 32.0,
          pvp: 65.0,
          stock: 8,
          stock_minimo: 3,
        },
        {
          nombre: 'Kimono Gi BJJ Ripstop 450 GSM',
          codigo_barras: 'KAP-GI-BJJ-01',
          precio_compra: 60.0,
          pvp: 110.0,
          stock: 6,
          stock_minimo: 2,
        },
        {
          nombre: 'Bucal Protector Termomoldeable con Estuche',
          codigo_barras: 'KAP-MOUTH-01',
          precio_compra: 3.0,
          pvp: 9.5,
          stock: 2, // Low stock on purpose
          stock_minimo: 5,
        },
      ];

      let createdCount = 0;
      for (const item of items) {
        if (!existingCodigos.has(item.codigo_barras.toUpperCase())) {
          const res = await fetchApi('/productos', {
            method: 'POST',
            body: JSON.stringify({ ...item, marca_id: mId, proveedor_id: pId }),
          });
          createdCount++;

          // Registrar movimiento inicial de Kardex (ENTRADA)
          if (res.data?.id && item.stock > 0) {
            try {
              await fetchApi('/kardex', {
                method: 'POST',
                body: JSON.stringify({
                  producto_id: res.data.id,
                  tipo: 'ENTRADA',
                  cantidad: item.stock,
                  motivo: 'Inventario inicial de apertura / Simulación',
                }),
              });
            } catch (kardexErr) {
              console.warn('No se pudo registrar kardex inicial:', kardexErr);
            }
          }
        }
      }

      if (createdCount > 0) {
        showToast(`¡Se crearon ${createdCount} artículos y movimientos de Kardex con éxito!`, 'success');
      } else {
        showToast('Los artículos de demostración ya se encontraban registrados.', 'info');
      }

      loadData();
      loadKardexGlobal();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="productos-page">
      {/* 1. Header Bar & KPIs */}
      <div className="productos-header-bar">
        <div className="productos-stats-row">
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
            <div className="stat-pill" style={{ borderColor: 'rgba(245, 158, 11, 0.35)' }}>
              <div className="stat-pill-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B' }}>
                <AlertTriangle size={18} />
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">Stock Crítico</span>
                <span className="stat-pill-value" style={{ color: '#F59E0B' }}>
                  {stockCriticoCount} {stockCriticoCount === 1 ? 'producto' : 'productos'}
                </span>
              </div>
            </div>
          )}
        </div>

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
      <div className="productos-toolbar">
        <div className="productos-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por nombre, código de barras, marca o proveedor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="productos-search-input"
          />
        </div>

        <div className="productos-filter-pills">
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

        <div className="productos-filter-pills">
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
          <div className="productos-cards-grid">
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
                        <Barcode size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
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
          <div className="productos-cards-grid" style={{ minHeight: '340px' }} />
        ) : (
          <div className="servicios-empty-state">
            <div className="empty-icon-orb">
              <Package size={32} />
            </div>
            <div className="empty-state-text">
              <h3>No hay productos registrados en el inventario</h3>
              <p>
                Lleva el control de existencias, costos, precios al público y movimientos de Kardex para uniformes,
                guantes, vendas y equipamiento marcial.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button onClick={() => setShowProductoModal(true)}>
                <Plus size={16} />
                <span>Registrar Primer Producto</span>
              </Button>
              <Button variant="secondary" onClick={handleSeedDemoData}>
                <Sparkles size={16} />
                <span>Cargar Inventario de Demostración</span>
              </Button>
            </div>
          </div>
        )
      ) : (
        /* Vista de Movimientos de Kardex Globales */
        <div className="kardex-table-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Historial de Movimientos de Kardex</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>
              Últimos {movimientosGlobales.length} registros
            </span>
          </div>

          {movimientosGlobales.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left', color: 'var(--color-text-muted)' }}>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Fecha / Hora</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Producto</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Tipo</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Cantidad</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Motivo</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Usuario</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientosGlobales.map((m) => (
                    <tr key={m.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-text-dim)', fontSize: '0.8rem' }}>
                        {new Date(m.fecha_creacion).toLocaleString('es-EC')}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', fontWeight: 700 }}>
                        {m.producto?.nombre || `Producto #${m.producto_id}`}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem' }}>
                        <span
                          className={`kardex-badge-tipo ${
                            m.tipo === 'ENTRADA' ? 'kardex-badge-tipo--entrada' : 'kardex-badge-tipo--salida'
                          }`}
                        >
                          {m.tipo === 'ENTRADA' ? '+ ENTRADA' : '- SALIDA'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', fontWeight: 800, fontSize: '0.95rem' }}>
                        {m.cantidad}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-text-muted)' }}>
                        {m.motivo}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-primary)' }}>
                        @{m.usuario?.username || 'Sistema'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: 'var(--color-text-dim)', textAlign: 'center', margin: '2rem 0' }}>
              No hay movimientos de inventario registrados todavía.
            </p>
          )}
        </div>
      )}

      {/* 4. Modal: Crear / Editar Producto */}
      {showProductoModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>{editingProducto ? 'Editar Producto' : 'Nuevo Producto en Inventario'}</h3>
              <button className="pos-modal-close-btn" onClick={() => setShowProductoModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveProducto}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Nombre del Producto:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Guantes de Boxeo Pro 14oz, Vendas, Gi..."
                    value={prodNombre}
                    onChange={(e) => setProdNombre(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Marca:</label>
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

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Proveedor:</label>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Precio Costo ($):</label>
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

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>PVP / Venta ($):</label>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  {!editingProducto && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Stock Inicial:</label>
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

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Stock Mínimo (Alerta):</label>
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

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Código de Barras / SKU (Opcional):</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. KAP-EQ-001"
                    value={prodCodigo}
                    onChange={(e) => setProdCodigo(e.target.value)}
                  />
                </div>
              </div>

              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowProductoModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <span>{editingProducto ? 'Actualizar Producto' : 'Guardar en Inventario'}</span>
                  <ArrowRight size={16} />
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal: Registrar Movimiento Kardex */}
      {showKardexModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>Registrar Movimiento en Kardex</h3>
              <button className="pos-modal-close-btn" onClick={() => setShowKardexModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveKardex}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Seleccionar Producto:</label>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Tipo de Movimiento:</label>
                    <select
                      className="enterprise-input"
                      value={kardexTipo}
                      onChange={(e) => setKardexTipo(e.target.value as any)}
                    >
                      <option value="ENTRADA">+ ENTRADA (Reabastecimiento)</option>
                      <option value="SALIDA">- SALIDA (Ajuste / Merma)</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Cantidad:</label>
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

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Motivo / Justificación:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Factura de compra #1234, ajuste de inventario..."
                    value={kardexMotivo}
                    onChange={(e) => setKardexMotivo(e.target.value)}
                  />
                </div>
              </div>

              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowKardexModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <ArrowUpDown size={16} />
                  <span>Aplicar Movimiento</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal: Historial de Kardex de Producto Específico */}
      {showProductHistoryModal && historyTargetProduct && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card" style={{ maxWidth: '600px' }}>
            <div className="pos-modal-header">
              <div>
                <h3 style={{ margin: 0 }}>Historial de Kardex</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-primary)' }}>
                  {historyTargetProduct.nombre} (Stock actual: {historyTargetProduct.stock})
                </span>
              </div>
              <button className="pos-modal-close-btn" onClick={() => setShowProductHistoryModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="pos-modal-body" style={{ maxHeight: '350px', overflowY: 'auto' }}>
              {productHistory.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {productHistory.map((h) => (
                    <div
                      key={h.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.65rem 0.85rem',
                        background: 'var(--color-bg-main)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-lg)',
                        fontSize: '0.85rem',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <span style={{ fontWeight: 700 }}>{h.motivo}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>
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
                <p style={{ color: 'var(--color-text-dim)', textAlign: 'center', margin: '2rem 0' }}>
                  No hay movimientos registrados para este artículo aún.
                </p>
              )}
            </div>

            <div className="pos-modal-footer">
              <Button onClick={() => setShowProductHistoryModal(false)}>
                <span>Cerrar</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
