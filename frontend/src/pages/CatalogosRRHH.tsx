import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Award, CreditCard, Search } from 'lucide-react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { PersonalAsignadoModal, type EmpleadoAsignado } from '../components/PersonalAsignadoModal';
import { CatalogosHeaderBar } from '../features/catalogos-rrhh/components/CatalogosHeaderBar';
import { DisciplinasTab } from '../features/catalogos-rrhh/components/DisciplinasTab';
import { MetodosPagoTab } from '../features/catalogos-rrhh/components/MetodosPagoTab';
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
  permite_desembolso?: boolean;
  requiere_comprobante: boolean;
  requiere_imagen?: boolean;
  requiere_referencia?: boolean;
  calcula_vuelto: boolean;
  estado: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
}

const ITEMS_PER_PAGE = 10;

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
  const [metodoPermiteDesembolso, setMetodoPermiteDesembolso] = useState(false);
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

  const tabDataCache = React.useRef<{
    disciplinas?: { data: CargoItem[]; total: number; dynamicStats: any[]; tabStats: any };
    metodos?: { data: MetodoPagoItem[]; total: number; dynamicStats: any[]; tabStats: any };
  }>({});

  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 280);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const loadData = async (targetTab = activeTab, silent = false) => {
    const page = targetTab === 'disciplinas' ? cargoPage : metodoPage;
    const endpoint = targetTab === 'disciplinas' ? '/cargos' : '/metodos-pago';
    
    // Si ya tenemos datos de la pestaña y no hay búsqueda ni filtro activo, usarlos al instante sin parpadear
    const isDefaultQuery = !debouncedSearchTerm && statusFilter === 'all' && !selectedCard && page === 1;
    if (!silent && isDefaultQuery && tabDataCache.current[targetTab]) {
      const cached = tabDataCache.current[targetTab]!;
      if (targetTab === 'disciplinas') {
        setCargos(cached.data as CargoItem[]);
        setCargoTotalItems(cached.total);
      } else {
        setMetodos(cached.data as MetodoPagoItem[]);
        setMetodoTotalItems(cached.total);
      }
      setDynamicStats(cached.dynamicStats);
      setTabStats(cached.tabStats);
      setIsLoading(false);
      // Actualizar silenciosamente en segundo plano para tener siempre datos frescos
      silent = true;
    }

    // Si ya hay datos cargados, no mostrar el skeleton completo (evita parpadeos bruscos al filtrar o escribir)
    const hasExistingData = targetTab === 'disciplinas' ? cargos.length > 0 : metodos.length > 0;
    const shouldShowSkeleton = !silent && !hasExistingData;

    if (shouldShowSkeleton) setIsLoading(true);
    try {
      const q = new URLSearchParams({ page: String(page), limit: String(ITEMS_PER_PAGE), search: debouncedSearchTerm, status: statusFilter, categoria: selectedCard || '' });
      const res: any = await fetchApi(`${endpoint}?${q.toString()}`);
      applyResponse(targetTab, res);
      if (isDefaultQuery) {
        const stats = Object.entries(res.stats || {}).map(([label, count]) => ({ label, count: count as number, rawKey: label }));
        tabDataCache.current[targetTab] = {
          data: res.data || [],
          total: res.meta?.total || 0,
          dynamicStats: stats,
          tabStats: res.meta?.tabStats || { total: 0, active: 0, inactive: 0, assigned: 0, unassigned: 0 }
        };
      }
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

  useEffect(() => { loadData(activeTab); }, [activeTab, debouncedSearchTerm, selectedCard, statusFilter, cargoPage, metodoPage]);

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
    const nombreRegistro = cargoNombre.trim();
    try {
      const payload = { nombre: nombreRegistro, descripcion: cargoDescripcion, sueldo_base: Math.round(parseFloat(cargoSueldoBase) * 100) };
      if (editingCargo) {
        await fetchApi(`/cargos/${editingCargo.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast(`Disciplina "${nombreRegistro}" actualizada exitosamente`, 'success');
      } else {
        await fetchApi('/cargos', { method: 'POST', body: JSON.stringify(payload) });
        showToast(`Disciplina "${nombreRegistro}" creada exitosamente`, 'success');
      }
      setShowCargoModal(false);
      delete tabDataCache.current.disciplinas;
      loadData(activeTab);
    } catch (err: any) {
      showToast(err.message || 'Error al guardar', 'error');
    }
  };

  const handleDeleteCargo = async () => {
    if (!cargoToDelete) return;
    const nombreEliminado = cargoToDelete.nombre;
    try {
      await fetchApi(`/cargos/${cargoToDelete.id}`, { method: 'DELETE' });
      showToast(`Disciplina "${nombreEliminado}" eliminada correctamente`, 'success');
      setShowDeleteCargoModal(false);
      setCargoToDelete(null);
      delete tabDataCache.current.disciplinas;
      loadData(activeTab);
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar', 'error');
    }
  };

  const handleSaveMetodo = async (e: React.FormEvent) => {
    e.preventDefault();
    const nombreRegistro = metodoNombre.trim();
    try {
      const payload = {
        nombre: nombreRegistro,
        descripcion: metodoDescripcion,
        aplica_pos: metodoAplicaPos,
        aplica_nomina: metodoAplicaNomina,
        permite_desembolso: metodoAplicaPos ? metodoPermiteDesembolso : false,
        requiere_imagen: metodoRequiereImagen,
        requiere_comprobante: metodoRequiereImagen,
        requiere_referencia: metodoRequiereReferencia,
        calcula_vuelto: true,
      };
      if (editingMetodo) {
        await fetchApi(`/metodos-pago/${editingMetodo.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast(`Método de pago "${nombreRegistro}" actualizado exitosamente`, 'success');
      } else {
        await fetchApi('/metodos-pago', { method: 'POST', body: JSON.stringify(payload) });
        showToast(`Método de pago "${nombreRegistro}" creado exitosamente`, 'success');
      }
      setShowMetodoModal(false);
      delete tabDataCache.current.metodos;
      loadData(activeTab);
    } catch (err: any) {
      showToast(err.message || 'Error al guardar', 'error');
    }
  };

  const handleDeleteMetodo = async () => {
    if (!metodoToDelete) return;
    const nombreEliminado = metodoToDelete.nombre;
    try {
      await fetchApi(`/metodos-pago/${metodoToDelete.id}`, { method: 'DELETE' });
      showToast(`Método de pago "${nombreEliminado}" eliminado correctamente`, 'success');
      setShowDeleteMetodoModal(false);
      setMetodoToDelete(null);
      delete tabDataCache.current.metodos;
      loadData(activeTab);
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar', 'error');
    }
  };

  return (
    <div className="empleados-page">
      <CatalogosHeaderBar
        activeTab={activeTab}
        dynamicStats={dynamicStats}
        selectedCard={selectedCard}
        onSelectCard={(lbl) => setSelectedCard(prev => prev === lbl ? null : lbl)}
        onNewRecord={() => {
          if (activeTab === 'disciplinas') {
            setEditingCargo(null);
            setCargoNombre('');
            setCargoDescripcion('');
            setCargoSueldoBase('0.00');
            setShowCargoModal(true);
          } else {
            setEditingMetodo(null);
            setMetodoNombre('');
            setMetodoDescripcion('');
            setMetodoAplicaPos(true);
            setMetodoAplicaNomina(true);
            setMetodoPermiteDesembolso(false);
            setMetodoRequiereImagen(false);
            setMetodoRequiereReferencia(false);
            setShowMetodoModal(true);
          }
        }}
      />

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
            try {
              await fetchApi(`/cargos/${c.id}`, {
                method: 'PUT',
                body: JSON.stringify({
                  nombre: c.nombre,
                  descripcion: c.descripcion,
                  sueldo_base: c.sueldo_base,
                  estado: nuevoEstado,
                }),
              });
              showToast(`Disciplina "${c.nombre}" ${nuevoEstado ? 'activada' : 'desactivada'} exitosamente`, 'success');
              loadData('disciplinas', true);
            } catch (err: any) {
              setCargos(prev => prev.map(x => x.id === c.id ? { ...x, estado: c.estado } : x));
              showToast(err.message || 'Error al cambiar estado', 'error');
              loadData('disciplinas', true);
            }
          }}
          onOpenAsignados={handleOpenAsignadosModal}
          onDisabledToggleClick={(n) => showToast(`No se puede desactivar "${n}" porque tiene personal asignado.`, 'error')}
          renderEmptyState={() => {
            let title = 'No hay disciplinas o cargos registrados';
            let description = 'Define las disciplinas marciales, roles técnicos y cargos del personal con sus sueldos base configurados.';
            let buttonText = 'Registrar Primera Disciplina';
            const isFiltered = Boolean(debouncedSearchTerm) || statusFilter !== 'all' || Boolean(selectedCard);

            if (isFiltered) {
              if (debouncedSearchTerm) {
                title = `No se encontraron resultados para "${debouncedSearchTerm}"`;
                description = 'Intenta ajustar los términos de búsqueda o limpiar los filtros.';
                buttonText = 'Restablecer Búsqueda';
              } else if (statusFilter === 'active') {
                title = 'No hay disciplinas o cargos activos';
                description = 'Actualmente no existen registros habilitados en el sistema.';
                buttonText = 'Ver Todos los Registros';
              } else if (statusFilter === 'inactive') {
                title = 'No hay disciplinas o cargos inactivos';
                description = 'Todos los registros se encuentran actualmente activos.';
                buttonText = 'Ver Todos los Registros';
              } else if (statusFilter === 'assigned') {
                title = 'No hay disciplinas con personal asignado';
                description = 'Ningún empleado tiene asignada esta disciplina actualmente.';
                buttonText = 'Ver Todos los Registros';
              } else if (statusFilter === 'unassigned') {
                title = 'Todas las disciplinas tienen personal asignado';
                description = 'No se encontraron disciplinas o cargos disponibles sin asignar.';
                buttonText = 'Ver Todos los Registros';
              } else if (selectedCard) {
                title = `Sin registros para "${selectedCard}"`;
                description = 'No se encontraron disciplinas que coincidan con la categoría seleccionada.';
                buttonText = 'Ver Todos los Registros';
              } else {
                title = 'No se encontraron disciplinas o cargos';
                description = 'No hay coincidencias para el filtro seleccionado.';
                buttonText = 'Restablecer Filtros';
              }
            }

            return (
              <EmptyState
                icon={<Award size={40} />}
                title={title}
                description={description}
                action={
                  isFiltered ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSearchTerm('');
                        setStatusFilter('all');
                        setSelectedCard(null);
                      }}
                    >
                      {buttonText}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={() => {
                        setEditingCargo(null);
                        setCargoNombre('');
                        setCargoDescripcion('');
                        setCargoSueldoBase('0.00');
                        setShowCargoModal(true);
                      }}
                    >
                      {buttonText}
                    </Button>
                  )
                }
              />
            );
          }}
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
          onEdit={(m) => {
            setEditingMetodo(m);
            setMetodoNombre(m.nombre);
            setMetodoDescripcion(m.descripcion || '');
            setMetodoAplicaPos(m.aplica_pos);
            setMetodoAplicaNomina(m.aplica_nomina);
            setMetodoPermiteDesembolso(Boolean(m.permite_desembolso));
            setMetodoRequiereImagen(Boolean(m.requiere_imagen));
            setMetodoRequiereReferencia(Boolean(m.requiere_referencia));
            setShowMetodoModal(true);
          }}
          onDelete={(m) => { setMetodoToDelete(m); setShowDeleteMetodoModal(true); }}
          onToggleEstado={async (m) => {
            const nuevo = !m.estado;
            setMetodos(prev => prev.map(x => x.id === m.id ? { ...x, estado: nuevo } : x));
            try {
              await fetchApi(`/metodos-pago/${m.id}`, { method: 'PUT', body: JSON.stringify({ estado: nuevo }) });
              showToast(`Método de pago "${m.nombre}" ${nuevo ? 'activado' : 'desactivado'} exitosamente`, 'success');
              loadData('metodos', true);
            } catch (err: any) {
              setMetodos(prev => prev.map(x => x.id === m.id ? { ...x, estado: m.estado } : x));
              showToast(err.message || 'Error al cambiar estado', 'error');
              loadData('metodos', true);
            }
          }}
          renderEmptyState={() => {
            let title = 'No hay métodos de pago registrados';
            let description = 'Configura las formas de cobro para el Punto de Venta (POS) y los métodos de desembolso para el pago de Nómina.';
            let buttonText = 'Registrar Primer Método';
            const isFiltered = Boolean(debouncedSearchTerm) || statusFilter !== 'all' || Boolean(selectedCard);

            if (isFiltered) {
              if (debouncedSearchTerm) {
                title = `No se encontraron resultados para "${debouncedSearchTerm}"`;
                description = 'Intenta ajustar los términos de búsqueda o limpiar los filtros.';
                buttonText = 'Restablecer Búsqueda';
              } else if (statusFilter === 'active') {
                title = 'No hay métodos de pago activos';
                description = 'Actualmente no existen métodos de pago en estado activo.';
                buttonText = 'Ver Todos los Registros';
              } else if (statusFilter === 'inactive') {
                title = 'No hay métodos de pago inactivos';
                description = 'Todos los métodos de pago se encuentran actualmente activos.';
                buttonText = 'Ver Todos los Registros';
              } else if (selectedCard) {
                title = `Sin métodos de pago para "${selectedCard}"`;
                description = 'No se encontraron métodos que coincidan con la categoría seleccionada.';
                buttonText = 'Ver Todos los Registros';
              } else {
                title = 'No se encontraron métodos de pago';
                description = 'No hay coincidencias para el filtro seleccionado.';
                buttonText = 'Restablecer Filtros';
              }
            }

            return (
              <EmptyState
                icon={<CreditCard size={40} />}
                title={title}
                description={description}
                action={
                  isFiltered ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSearchTerm('');
                        setStatusFilter('all');
                        setSelectedCard(null);
                      }}
                    >
                      {buttonText}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={() => {
                        setEditingMetodo(null);
                        setMetodoNombre('');
                        setMetodoDescripcion('');
                        setMetodoAplicaPos(true);
                        setMetodoAplicaNomina(true);
                        setShowMetodoModal(true);
                      }}
                    >
                      {buttonText}
                    </Button>
                  )
                }
              />
            );
          }}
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
        metodoPermiteDesembolso={metodoPermiteDesembolso}
        setMetodoPermiteDesembolso={setMetodoPermiteDesembolso}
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
