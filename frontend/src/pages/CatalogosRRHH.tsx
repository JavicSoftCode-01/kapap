import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Award, CreditCard, Plus, Search } from 'lucide-react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { PersonalAsignadoModal, type EmpleadoAsignado } from '../components/PersonalAsignadoModal';
import { DisciplinasTab } from '../features/catalogos-rrhh/components/DisciplinasTab';
import { MetodosPagoTab, getMetodoIcon } from '../features/catalogos-rrhh/components/MetodosPagoTab';
import { CargoModals } from '../features/catalogos-rrhh/components/CargoModals';
import { MetodoModals } from '../features/catalogos-rrhh/components/MetodoModals';
import type { CargoItem } from '../components/CargoSelector';
import './styles/CatalogosRRHH.css';

export interface MetodoPagoItem {
  id: number;
  nombre: string;
  descripcion?: string | null;
  aplica_pos: boolean;
  aplica_nomina: boolean;
  requiere_comprobante: boolean;
  requiere_imagen?: boolean;
  requiere_referencia?: boolean;
  calcula_vuelto: boolean;
  estado: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
}

const ITEMS_PER_PAGE = 10;
const memoryCache = new Map<string, any>();

export const CatalogosRRHH: React.FC = () => {
  const location = useLocation();
  const stateTab = (location.state as any)?.tab;
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'disciplinas' | 'metodos'>(() => {
    if (stateTab === 'disciplinas' || stateTab === 'metodos') return stateTab;
    const saved = localStorage.getItem('catalogos_active_tab');
    return saved === 'disciplinas' || saved === 'metodos' ? saved : 'disciplinas';
  });

  const [cargos, setCargos] = useState<CargoItem[]>([]);
  const [metodos, setMetodos] = useState<MetodoPagoItem[]>([]);
  const [dynamicStats, setDynamicStats] = useState<{ label: string; count: number; rawKey: string }[]>([]);
  const [tabStats, setTabStats] = useState({ total: 0, active: 0, inactive: 0, assigned: 0, unassigned: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'assigned' | 'unassigned'>('all');
  const [cargoPage, setCargoPage] = useState(1);
  const [cargoTotalItems, setCargoTotalItems] = useState(0);
  const [metodoPage, setMetodoPage] = useState(1);
  const [metodoTotalItems, setMetodoTotalItems] = useState(0);

  // Modales Disciplinas
  const [showCargoModal, setShowCargoModal] = useState(false);
  const [editingCargo, setEditingCargo] = useState<CargoItem | null>(null);
  const [cargoNombre, setCargoNombre] = useState('');
  const [cargoDescripcion, setCargoDescripcion] = useState('');
  const [cargoSueldoBase, setCargoSueldoBase] = useState('0.00');
  const [showDeleteCargoModal, setShowDeleteCargoModal] = useState(false);
  const [cargoToDelete, setCargoToDelete] = useState<CargoItem | null>(null);
  const [selectedCargoForDetail, setSelectedCargoForDetail] = useState<CargoItem | null>(null);

  // Modales Métodos
  const [showMetodoModal, setShowMetodoModal] = useState(false);
  const [editingMetodo, setEditingMetodo] = useState<MetodoPagoItem | null>(null);
  const [metodoNombre, setMetodoNombre] = useState('');
  const [metodoDescripcion, setMetodoDescripcion] = useState('');
  const [metodoAplicaPos, setMetodoAplicaPos] = useState(true);
  const [metodoAplicaNomina, setMetodoAplicaNomina] = useState(true);
  const [metodoRequiereImagen, setMetodoRequiereImagen] = useState(false);
  const [metodoRequiereReferencia, setMetodoRequiereReferencia] = useState(false);
  const [showDeleteMetodoModal, setShowDeleteMetodoModal] = useState(false);
  const [metodoToDelete, setMetodoToDelete] = useState<MetodoPagoItem | null>(null);
  const [selectedMetodoForDetail, setSelectedMetodoForDetail] = useState<MetodoPagoItem | null>(null);

  // Modal Personal Asignado
  const [activeAsignadosModal, setActiveAsignadosModal] = useState<{
    isOpen: boolean;
    title: string;
    categoriaNombre: string;
    tipo: 'cargo';
    empleados: EmpleadoAsignado[];
  }>({ isOpen: false, title: '', categoriaNombre: '', tipo: 'cargo', empleados: [] });

  const loadData = async (targetTab = activeTab) => {
    const page = targetTab === 'disciplinas' ? cargoPage : metodoPage;
    const endpoint = targetTab === 'disciplinas' ? '/cargos' : '/metodos-pago';
    const cacheKey = `${endpoint}?p=${page}&s=${searchTerm}&f=${statusFilter}&c=${selectedCard || ''}`;
    if (memoryCache.has(cacheKey)) {
      applyResponse(targetTab, memoryCache.get(cacheKey));
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const q = new URLSearchParams({ page: String(page), limit: String(ITEMS_PER_PAGE), search: searchTerm, status: statusFilter, categoria: selectedCard || '' });
      const res: any = await fetchApi(`${endpoint}?${q.toString()}`);
      memoryCache.set(cacheKey, res);
      applyResponse(targetTab, res);
    } catch {
      showToast('Error al conectar con el servidor', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const applyResponse = (targetTab: string, res: any) => {
    if (targetTab === 'disciplinas') {
      setCargos(res.data || []);
      setCargoTotalItems(res.meta?.total || 0);
    } else {
      setMetodos(res.data || []);
      setMetodoTotalItems(res.meta?.total || 0);
    }
    const stats = Object.entries(res.stats || {}).map(([label, count]) => ({ label, count: count as number, rawKey: label }));
    setDynamicStats(stats);
    if (res.meta?.tabStats) setTabStats(res.meta.tabStats);
  };

  useEffect(() => { loadData(activeTab); }, [activeTab, searchTerm, selectedCard, statusFilter, cargoPage, metodoPage]);

  const handleOpenAsignadosModal = async (nombre: string, count: number) => {
    if (count === 0) return showToast(`"${nombre}" no tiene personal asignado actualmente.`, 'info');
    try {
      const res = await fetchApi('/empleados');
      const filtered = (res.data || []).filter((e: any) => e.cargo?.trim().toLowerCase() === nombre.trim().toLowerCase());
      setActiveAsignadosModal({ isOpen: true, title: 'Personal Asignado por Disciplina / Cargo', categoriaNombre: nombre, tipo: 'cargo', empleados: filtered });
    } catch {
      showToast('Error al obtener la lista de personal asignado.', 'error');
    }
  };

  const handleSaveCargo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { nombre: cargoNombre.trim(), descripcion: cargoDescripcion, sueldo_base: Math.round(parseFloat(cargoSueldoBase) * 100) };
      if (editingCargo) await fetchApi(`/cargos/${editingCargo.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await fetchApi('/cargos', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Disciplina/Cargo guardado exitosamente', 'success');
      setShowCargoModal(false);
      memoryCache.clear();
      loadData(activeTab);
    } catch (err: any) {
      showToast(err.message || 'Error al guardar', 'error');
    }
  };

  const handleDeleteCargo = async () => {
    if (!cargoToDelete) return;
    try {
      await fetchApi(`/cargos/${cargoToDelete.id}`, { method: 'DELETE' });
      showToast('Disciplina/Cargo eliminado correctamente', 'success');
      setShowDeleteCargoModal(false);
      setCargoToDelete(null);
      memoryCache.clear();
      loadData(activeTab);
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar', 'error');
    }
  };

  const handleSaveMetodo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { nombre: metodoNombre.trim(), descripcion: metodoDescripcion, aplica_pos: metodoAplicaPos, aplica_nomina: metodoAplicaNomina, requiere_imagen: metodoRequiereImagen, requiere_comprobante: metodoRequiereImagen, requiere_referencia: metodoRequiereReferencia, calcula_vuelto: true };
      if (editingMetodo) await fetchApi(`/metodos-pago/${editingMetodo.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await fetchApi('/metodos-pago', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Método de pago guardado exitosamente', 'success');
      setShowMetodoModal(false);
      memoryCache.clear();
      loadData(activeTab);
    } catch (err: any) {
      showToast(err.message || 'Error al guardar', 'error');
    }
  };

  const handleDeleteMetodo = async () => {
    if (!metodoToDelete) return;
    try {
      await fetchApi(`/metodos-pago/${metodoToDelete.id}`, { method: 'DELETE' });
      showToast('Método de pago eliminado correctamente', 'success');
      setShowDeleteMetodoModal(false);
      setMetodoToDelete(null);
      memoryCache.clear();
      loadData(activeTab);
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar', 'error');
    }
  };

  return (
    <div className="empleados-page">
      <div className="empleados-header-bar">
        <StatsScrollContainer>
          {dynamicStats.length === 0 ? (
            <div className="stat-pill">
              <div className="stat-pill-icon stat-pill-icon--primary">
                {activeTab === 'disciplinas' ? <Award size={18} /> : <CreditCard size={18} />}
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">
                  {activeTab === 'disciplinas' ? 'Disciplinas y Cargos' : 'Métodos de Pago (POS & Nómina)'}
                </span>
                <span className="stat-pill-value">0</span>
              </div>
            </div>
          ) : (
            dynamicStats.map((stat, idx) => (
              <div
                key={idx}
                className={`stat-pill stat-pill-clickable ${selectedCard === stat.label ? 'stat-pill--selected' : ''}`}
                onClick={() => setSelectedCard(prev => prev === stat.label ? null : stat.label)}
              >
                <div className="stat-pill-icon stat-pill-icon--primary">
                  {activeTab === 'disciplinas' ? <Award size={18} /> : getMetodoIcon(stat.label, 18)}
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">{stat.label}</span>
                  <span className="stat-pill-value">{stat.count}</span>
                </div>
              </div>
            ))
          )}
        </StatsScrollContainer>
        <button className="btn-primary-action" onClick={() => { if (activeTab === 'disciplinas') { setEditingCargo(null); setCargoNombre(''); setCargoDescripcion(''); setCargoSueldoBase('0.00'); setShowCargoModal(true); } else { setEditingMetodo(null); setMetodoNombre(''); setMetodoDescripcion(''); setMetodoAplicaPos(true); setMetodoAplicaNomina(true); setShowMetodoModal(true); } }}>
          <Plus size={18} /><span>{activeTab === 'disciplinas' ? 'Nuevo Registro' : 'Nuevo Método'}</span>
        </button>
      </div>

      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input type="text" placeholder={activeTab === 'disciplinas' ? 'Buscar disciplina o cargo...' : 'Buscar método de pago...'} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="page-search-input" />
        </div>
        <div className="page-filter-pills">
          <button className={`filter-pill-btn ${activeTab === 'disciplinas' ? 'filter-pill-btn--active' : ''}`} onClick={() => { setActiveTab('disciplinas'); localStorage.setItem('catalogos_active_tab', 'disciplinas'); setSearchTerm(''); }}>
            <Award size={16} /><span>Disciplinas & Cargos</span>
          </button>
          <button className={`filter-pill-btn ${activeTab === 'metodos' ? 'filter-pill-btn--active' : ''}`} onClick={() => { setActiveTab('metodos'); localStorage.setItem('catalogos_active_tab', 'metodos'); setSearchTerm(''); }}>
            <CreditCard size={20} /><span>Métodos de Pago</span>
          </button>
        </div>
      </div>

      {activeTab === 'disciplinas' ? (
        <DisciplinasTab
          cargos={cargos}
          cargoTotalItems={cargoTotalItems}
          cargoPage={cargoPage}
          setCargoPage={setCargoPage}
          isLoading={isLoading}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          tabStats={tabStats}
          itemsPerPage={ITEMS_PER_PAGE}
          onRowClick={(c) => setSelectedCargoForDetail(c)}
          onEdit={(c) => { setEditingCargo(c); setCargoNombre(c.nombre); setCargoDescripcion(c.descripcion || ''); setCargoSueldoBase(((c.sueldo_base || 0) / 100).toFixed(2)); setShowCargoModal(true); }}
          onDelete={(c) => { setCargoToDelete(c); setShowDeleteCargoModal(true); }}
          onToggleEstado={async (c) => {
            const nuevoEstado = !c.estado;
            setCargos(prev => prev.map(x => x.id === c.id ? { ...x, estado: nuevoEstado } : x));
            await fetchApi(`/cargos/${c.id}`, { method: 'PUT', body: JSON.stringify({ nombre: c.nombre, descripcion: c.descripcion, estado: nuevoEstado }) });
            loadData('disciplinas');
          }}
          onOpenAsignados={handleOpenAsignadosModal}
          onDisabledToggleClick={(n) => showToast(`No se puede desactivar "${n}" porque tiene personal asignado.`, 'error')}
          renderEmptyState={() => <div className="text-center py-xl text-dim">No se encontraron registros.</div>}
        />
      ) : (
        <MetodosPagoTab
          metodos={metodos}
          metodoTotalItems={metodoTotalItems}
          metodoPage={metodoPage}
          setMetodoPage={setMetodoPage}
          isLoading={isLoading}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          tabStats={tabStats}
          itemsPerPage={ITEMS_PER_PAGE}
          onRowClick={(m) => setSelectedMetodoForDetail(m)}
          onEdit={(m) => { setEditingMetodo(m); setMetodoNombre(m.nombre); setMetodoDescripcion(m.descripcion || ''); setMetodoAplicaPos(m.aplica_pos); setMetodoAplicaNomina(m.aplica_nomina); setMetodoRequiereImagen(Boolean(m.requiere_imagen)); setMetodoRequiereReferencia(Boolean(m.requiere_referencia)); setShowMetodoModal(true); }}
          onDelete={(m) => { setMetodoToDelete(m); setShowDeleteMetodoModal(true); }}
          onToggleEstado={async (m) => {
            const nuevo = !m.estado;
            setMetodos(prev => prev.map(x => x.id === m.id ? { ...x, estado: nuevo } : x));
            await fetchApi(`/metodos-pago/${m.id}`, { method: 'PUT', body: JSON.stringify({ estado: nuevo }) });
            loadData('metodos');
          }}
          renderEmptyState={() => <div className="text-center py-xl text-dim">No se encontraron métodos de pago.</div>}
        />
      )}

      <CargoModals
        showCargoModal={showCargoModal}
        setShowCargoModal={setShowCargoModal}
        editingCargo={editingCargo}
        cargoNombre={cargoNombre}
        setCargoNombre={setCargoNombre}
        cargoDescripcion={cargoDescripcion}
        setCargoDescripcion={setCargoDescripcion}
        cargoSueldoBase={cargoSueldoBase}
        setCargoSueldoBase={setCargoSueldoBase}
        onSubmitCargo={handleSaveCargo}
        showDeleteModal={showDeleteCargoModal}
        setShowDeleteModal={setShowDeleteCargoModal}
        cargoToDelete={cargoToDelete}
        onConfirmDelete={handleDeleteCargo}
        selectedCargoForDetail={selectedCargoForDetail}
        setSelectedCargoForDetail={setSelectedCargoForDetail}
      />

      <MetodoModals
        showMetodoModal={showMetodoModal}
        setShowMetodoModal={setShowMetodoModal}
        editingMetodo={editingMetodo}
        metodoNombre={metodoNombre}
        setMetodoNombre={setMetodoNombre}
        metodoDescripcion={metodoDescripcion}
        setMetodoDescripcion={setMetodoDescripcion}
        metodoAplicaPos={metodoAplicaPos}
        setMetodoAplicaPos={setMetodoAplicaPos}
        metodoAplicaNomina={metodoAplicaNomina}
        setMetodoAplicaNomina={setMetodoAplicaNomina}
        metodoRequiereImagen={metodoRequiereImagen}
        setMetodoRequiereImagen={setMetodoRequiereImagen}
        metodoRequiereReferencia={metodoRequiereReferencia}
        setMetodoRequiereReferencia={setMetodoRequiereReferencia}
        onSubmitMetodo={handleSaveMetodo}
        showDeleteModal={showDeleteMetodoModal}
        setShowDeleteModal={setShowDeleteMetodoModal}
        metodoToDelete={metodoToDelete}
        onConfirmDelete={handleDeleteMetodo}
        selectedMetodoForDetail={selectedMetodoForDetail}
        setSelectedMetodoForDetail={setSelectedMetodoForDetail}
      />

      <PersonalAsignadoModal
        isOpen={activeAsignadosModal.isOpen}
        onClose={() => setActiveAsignadosModal(prev => ({ ...prev, isOpen: false }))}
        title={activeAsignadosModal.title}
        categoriaNombre={activeAsignadosModal.categoriaNombre}
        tipo={activeAsignadosModal.tipo}
        empleados={activeAsignadosModal.empleados}
      />
    </div>
  );
};
