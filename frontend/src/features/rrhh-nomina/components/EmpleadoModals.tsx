import React from 'react';
import { UserPlus, UserCheck, User, CreditCard, Phone, DollarSign, Calendar, FileText, Clock, Copy, Briefcase, Award } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { DetailModal } from '../../../components/DetailModal';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { Button } from '../../../components/Button';
import { FieldHint } from '../../../components/FieldHint';
import { CargoSelector, type CargoItem } from '../../../components/CargoSelector';
import { EnterpriseDatePicker } from '../../../components/EnterpriseDatePicker';
import { HorarioConfigurator, type HorarioDia } from '../../../components/HorarioConfigurator';
import { WhatsAppIcon } from '../../../components/WhatsAppIcon';
import { useToast } from '../../../components/ToastContext';
import { formatNombreInput, formatCedulaInput, formatPhoneInput, formatPhone, formatDate, formatDateTime, getTodayEcuadorString } from '../../../utils/formatters';
import { fetchApi } from '../../../services/api';
import { getPagoBadgeLabel, type Empleado } from './StaffTab';

interface EmpleadoModalsProps {
  showEmpleadoModal: boolean;
  setShowEmpleadoModal: (val: boolean) => void;
  editingEmpleado: Empleado | null;
  empNombre: string;
  setEmpNombre: (val: string) => void;
  empCedula: string;
  setEmpCedula: (val: string) => void;
  empTelefono: string;
  setEmpTelefono: (val: string) => void;
  empCargo: string;
  setEmpCargo: (val: string) => void;
  empTipoPago: string;
  setEmpTipoPago: (val: string) => void;
  empSalarioBase: string;
  setEmpSalarioBase: (val: string) => void;
  empFechaInicioLabores: string;
  setEmpFechaInicioLabores: (val: string) => void;
  empHorarios: HorarioDia[];
  setEmpHorarios: (val: HorarioDia[]) => void;
  cargos: CargoItem[];
  previewPrimerCiclo: string;
  onNavigateParametros: () => void;
  onSaveEmpleado: (e: React.FormEvent) => void;
  showDeleteModal: boolean;
  setShowDeleteModal: (val: boolean) => void;
  empToDelete: Empleado | null;
  onConfirmDelete: () => void;
  selectedDetail: Empleado | null;
  setSelectedDetail: (val: Empleado | null) => void;
  empTipoContrato?: string;
  setEmpTipoContrato?: (val: string) => void;
  empDuracionMeses?: number;
  setEmpDuracionMeses?: (val: number) => void;
  empDisciplinasIds?: number[];
  setEmpDisciplinasIds?: (val: number[]) => void;
}

export const EmpleadoModals: React.FC<EmpleadoModalsProps> = ({
  showEmpleadoModal,
  setShowEmpleadoModal,
  editingEmpleado,
  empNombre,
  setEmpNombre,
  empCedula,
  setEmpCedula,
  empTelefono,
  setEmpTelefono,
  empCargo,
  setEmpCargo,
  empTipoPago,
  setEmpTipoPago,
  empSalarioBase,
  setEmpSalarioBase,
  empFechaInicioLabores,
  setEmpFechaInicioLabores,
  empHorarios,
  setEmpHorarios,
  cargos,
  previewPrimerCiclo: _previewPrimerCiclo,
  onNavigateParametros,
  onSaveEmpleado,
  showDeleteModal,
  setShowDeleteModal,
  empToDelete,
  onConfirmDelete,
  selectedDetail,
  setSelectedDetail,
  empTipoContrato,
  setEmpTipoContrato,
  empDuracionMeses,
  setEmpDuracionMeses,
  empDisciplinasIds,
  setEmpDisciplinasIds,
}) => {
  const toast = useToast();

  const [availableServicios, setAvailableServicios] = React.useState<Array<{ id: number; nombre: string }>>([]);
  const [localDisciplinasIds, setLocalDisciplinasIds] = React.useState<number[]>([]);
  const disciplinasIds = empDisciplinasIds ?? localDisciplinasIds;
  const setDisciplinasIds = setEmpDisciplinasIds ?? setLocalDisciplinasIds;

  React.useEffect(() => {
    let isMounted = true;
    fetchApi('/servicios')
      .then((res: any) => {
        if (isMounted && res?.data) {
          setAvailableServicios(res.data.map((s: any) => ({ id: s.id, nombre: s.nombre })));
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const [localTipoContrato, setLocalTipoContrato] = React.useState('INDEFINIDO');
  const [localDuracionMeses, setLocalDuracionMeses] = React.useState(3);

  const tipoContrato = empTipoContrato ?? localTipoContrato;
  const setTipoContrato = setEmpTipoContrato ?? setLocalTipoContrato;
  const duracionMeses = empDuracionMeses ?? localDuracionMeses;
  const setDuracionMeses = setEmpDuracionMeses ?? setLocalDuracionMeses;

  const previewVencimientoContrato = React.useMemo(() => {
    if (tipoContrato !== 'PLAZO_FIJO' || !empFechaInicioLabores) return null;
    const parts = empFechaInicioLabores.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1 + duracionMeses, Number(parts[2]));
      return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }
    return null;
  }, [tipoContrato, empFechaInicioLabores, duracionMeses]);

  const computeSalario = (cargoNombre: string, frecuencia: string) => {
    if (!cargoNombre) return;
    const matched = cargos.find(
      (c) => c.nombre.trim().toLowerCase() === cargoNombre.trim().toLowerCase()
    );
    if (!matched || matched.sueldo_base === undefined) return;
    const monthlyBase = Number(matched.sueldo_base) / 100;
    const freq = frecuencia.toUpperCase().trim();
    let calculated = monthlyBase;
    if (freq === 'QUINCENAL') calculated = monthlyBase / 2;
    else if (freq === 'SEMANAL') calculated = monthlyBase / 4;
    else if (freq === 'POR_HORA') calculated = monthlyBase / 160;
    else calculated = monthlyBase;
    setEmpSalarioBase(calculated.toFixed(2));
  };

  const [diasHorarioCount, setDiasHorarioCount] = React.useState(4);
  const [confirmSinHorasState, setConfirmSinHorasState] = React.useState<{
    isOpen: boolean;
    diasSinHoras: string[];
    onConfirm: () => void;
  } | null>(null);

  const DIAS_LABORALES_NOMBRES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  const todayStr = React.useMemo(() => {
    return getTodayEcuadorString();
  }, []);

  const isFechaPasada = !editingEmpleado && Boolean(empFechaInicioLabores) && empFechaInicioLabores < todayStr;

  const freqLetter = React.useMemo(() => {
    if (!empCargo || !empCargo.trim()) return '';
    switch (empTipoPago) {
      case 'QUINCENAL':
        return ' (Q)';
      case 'SEMANAL':
        return ' (S)';
      case 'POR_HORA':
        return ' (H)';
      case 'MENSUAL':
      default:
        return ' (M)';
    }
  }, [empCargo, empTipoPago]);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();

    // Bloqueo estricto de fecha retroactiva para nuevos registros
    if (!editingEmpleado && empFechaInicioLabores && empFechaInicioLabores < todayStr) {
      return;
    }

    // Obtener días actualmente visibles en la cuadrícula (mínimo 4: Lun-Jue, o hasta 7)
    const diasVisibles = DIAS_LABORALES_NOMBRES.slice(0, diasHorarioCount);

    // Días que tienen horas activas válidas configuradas
    const diasConHoras = new Set<number>();
    (empHorarios || []).forEach((h) => {
      if (h.activo !== false && h.hora_entrada && h.hora_salida) {
        diasConHoras.add(Number(h.dia_semana));
      }
    });

    // Detectar cuáles días en cuadrícula no tienen ninguna hora seleccionada
    const diasSinHoras: string[] = [];
    diasVisibles.forEach((nombre, index) => {
      const diaId = index + 1;
      if (!diasConHoras.has(diaId)) {
        diasSinHoras.push(nombre);
      }
    });

    if (diasSinHoras.length > 0) {
      setConfirmSinHorasState({
        isOpen: true,
        diasSinHoras,
        onConfirm: () => {
          setConfirmSinHorasState(null);
          onSaveEmpleado(e);
        },
      });
      return;
    }

    onSaveEmpleado(e);
  };

  const modalMaxWidth = React.useMemo(() => {
    if (diasHorarioCount <= 4) return 'min(1080px, 96vw)';
    if (diasHorarioCount === 5) return 'min(1220px, 96vw)';
    if (diasHorarioCount === 6) return 'min(1380px, 96vw)';
    return 'min(1540px, 96vw)';
  }, [diasHorarioCount]);

  React.useEffect(() => {
    if (showEmpleadoModal) {
      if (!editingEmpleado) {
        setDiasHorarioCount(4);
      }
      if (empCargo && cargos.length > 0) {
        if (!empSalarioBase || Number(empSalarioBase) === 0) {
          computeSalario(empCargo, empTipoPago);
        }
      }
    }
  }, [showEmpleadoModal, editingEmpleado, empCargo, empTipoPago, cargos]);
  return (
    <>
      <Modal
        isOpen={showEmpleadoModal}
        onClose={() => setShowEmpleadoModal(false)}
        title={editingEmpleado ? 'Editar Personal' : 'Nuevo Personal'}
        icon={editingEmpleado ? <UserCheck size={20} /> : <UserPlus size={20} />}
        maxWidth={modalMaxWidth}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowEmpleadoModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="empleadoForm">
              {editingEmpleado ? 'Guardar Cambios' : 'Guardar en Catálogo'}
            </Button>
          </>
        }
      >
        <form id="empleadoForm" onSubmit={handleSubmitForm} className="flex-col gap-xl">
          <div className="grid-3-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Nombres y Apellidos: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><User size={18} /></div>
                <input
                  type="text"
                  placeholder="Ej. Juan Pérez"
                  className="enterprise-input input-with-icon"
                  value={empNombre}
                  onChange={(e) => setEmpNombre(formatNombreInput(e.target.value))}
                  required
                  autoFocus
                />
              </div>
              <FieldHint variant="inline">De 3 a 40 caracteres (letras).</FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Cédula: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><CreditCard size={18} /></div>
                <input
                  type="text"
                  placeholder="1234567890"
                  className="enterprise-input input-with-icon"
                  value={empCedula}
                  onChange={(e) => setEmpCedula(formatCedulaInput(e.target.value))}
                  required
                />
              </div>
              <FieldHint variant="inline">10 dígitos numéricos.</FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Teléfono: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-prefix-block">
                  <Phone size={16} />
                  <span>+593</span>
                </div>
                <input
                  type="text"
                  className="enterprise-input input-with-prefix input-mono"
                  placeholder="## ### ####"
                  maxLength={11}
                  value={empTelefono}
                  onChange={(e) => setEmpTelefono(formatPhoneInput(e.target.value))}
                />
              </div>
              <FieldHint variant="inline">Número celular (ej: 99 999 9999). Prefijo +593 automático.</FieldHint>
            </div>
          </div>

          <div className="staff-compensation-row">
            <div className="staff-cargo-col form-field-z-high flex-col gap-sm">
              <div className="flex-justify-between">
                <label className="fs-xl fw-700">
                  Disciplina / Cargo: <span className="text-error">*</span>
                </label>
                <button type="button" onClick={onNavigateParametros} className="btn-modal-action-link">
                  <strong>+ Gestionar</strong>
                </button>
              </div>
              <CargoSelector
                cargos={cargos}
                selectedCargo={empCargo}
                onSelectCargo={(val) => {
                  setEmpCargo(val);
                  setEmpTipoPago('MENSUAL');
                  computeSalario(val, 'MENSUAL');
                }}
              />
              <FieldHint variant="inline">
                Cargos que inicien con <strong>&quot;Instructor&quot;</strong> son los únicos habilitados para dictar clases en dojo.
              </FieldHint>

              {/* Selector interactivo de Disciplinas habilitadas si el cargo es docente/instructor */}
              {(() => {
                const isInstructor = ['instructor', 'entrenador', 'coach', 'profesor', 'sensei'].some((p) =>
                  (empCargo || '').toLowerCase().trim().startsWith(p)
                );
                if (!isInstructor) return null;
                return (
                  <div className="flex-col gap-xs" style={{ marginTop: '4px' }}>
                    <div className="flex-justify-between items-center">
                      <label className="fs-sm fw-700 text-secondary">
                        Disciplinas que puede impartir:
                      </label>
                      <span className="fs-xs text-dim">
                        {disciplinasIds.length} seleccionada(s)
                      </span>
                    </div>
                    {availableServicios.length === 0 ? (
                      <div className="fs-xs text-dim italic" style={{ padding: '6px 0' }}>
                        No hay disciplinas registradas en Servicios y Planes.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {availableServicios.map((s) => {
                          const isSelected = disciplinasIds.includes(s.id);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setDisciplinasIds(disciplinasIds.filter((id) => id !== s.id));
                                } else {
                                  setDisciplinasIds([...disciplinasIds, s.id]);
                                }
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '4px 10px',
                                borderRadius: '16px',
                                fontSize: '0.8rem',
                                fontWeight: isSelected ? 700 : 500,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                background: isSelected ? 'rgba(255, 107, 0, 0.18)' : 'rgba(255, 255, 255, 0.05)',
                                color: isSelected ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                                border: isSelected ? '1px solid var(--color-primary)' : '1px solid rgba(255, 255, 255, 0.12)',
                              }}
                            >
                              <span>{isSelected ? '✓' : '+'}</span>
                              <span>{s.nombre}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <FieldHint variant="inline">
                      Selecciona una o más disciplinas deportivas que este instructor está calificado para dictar.
                    </FieldHint>
                  </div>
                );
              })()}
            </div>

            <div className="staff-frecuencia-col form-field-z-mid flex-col gap-sm">
              <label className="fs-xl fw-700">
                Modalidad de Pago: <span className="text-error">*</span>
              </label>
              <div className="frecuencia-pago-selector-group" role="group">
                {[
                  { id: 'POR_HORA', full: 'Por Hora', short: 'Hor' },
                  { id: 'SEMANAL', full: 'Semanal', short: 'Sem' },
                  { id: 'QUINCENAL', full: 'Quincenal', short: 'Quin' },
                  { id: 'MENSUAL', full: 'Mensual', short: 'Men' },
                ].map((frec) => (
                  <button
                    key={frec.id}
                    type="button"
                    title={`Modalidad: ${frec.full}`}
                    className={`frecuencia-pago-btn ${empTipoPago === frec.id ? 'frecuencia-pago-btn--active' : ''}`}
                    onClick={() => {
                      setEmpTipoPago(frec.id);
                      computeSalario(empCargo, frec.id);
                    }}
                  >
                    <span className="frecuencia-pago-label-full">{frec.full}</span>
                    <span className="frecuencia-pago-label-short">{frec.short}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="staff-sueldo-col flex-col gap-sm">
              <label className="fs-xl fw-700">
                Sueldo{freqLetter}: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper input-icon-wrapper--locked">
                <div className="input-icon"><DollarSign size={18} /></div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="enterprise-input input-with-icon input-mono input-readonly-locked"
                  value={empSalarioBase}
                  readOnly
                  tabIndex={-1}
                />
              </div>
              <FieldHint variant="inline">
                Cálculo automático, según la modalidad de pago.
              </FieldHint>
            </div>
          </div>

          <div className="grid-2-cols gap-xl" style={{ alignItems: 'start' }}>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Fecha de Inicio de Labores: <span className="text-error">*</span>
              </label>
              <EnterpriseDatePicker
                value={empFechaInicioLabores}
                minDate={editingEmpleado ? undefined : todayStr}
                onChange={(d) => setEmpFechaInicioLabores(d)}
              />
              <FieldHint variant="inline" className={isFechaPasada ? 'text-error' : undefined}>
                {isFechaPasada
                  ? 'Fecha retroactiva no permitida. Seleccione hoy o una fecha posterior.'
                  : 'Fecha a partir de hoy (no se permiten fechas retroactivas en nuevos registros).'}
              </FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Tipo de Contrato: <span className="text-error">*</span>
              </label>
              <div className="frecuencia-pago-selector-group" role="group">
                <button
                  type="button"
                  className={`frecuencia-pago-btn ${tipoContrato === 'INDEFINIDO' ? 'frecuencia-pago-btn--active' : ''}`}
                  onClick={() => setTipoContrato('INDEFINIDO')}
                >
                  Indefinido
                </button>
                <button
                  type="button"
                  className={`frecuencia-pago-btn ${tipoContrato === 'PLAZO_FIJO' ? 'frecuencia-pago-btn--active' : ''}`}
                  onClick={() => setTipoContrato('PLAZO_FIJO')}
                >
                  Plazo Fijo
                </button>
              </div>

              {tipoContrato === 'PLAZO_FIJO' ? (
                <div className="flex-col gap-xs mt-xs">
                  <span className="fs-xs text-dim fw-600">Duración del contrato:</span>
                  <div className="flex-row items-center gap-xs">
                    {[1, 3, 6, 12].map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`btn-modal-action-link ${duracionMeses === m ? 'fw-700 text-primary' : 'text-secondary'}`}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '8px',
                          background: duracionMeses === m ? 'rgba(255, 107, 0, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                          border: duracionMeses === m ? '1px solid var(--color-primary)' : '1px solid rgba(255, 255, 255, 0.08)'
                        }}
                        onClick={() => setDuracionMeses(m)}
                      >
                        {m} {m === 1 ? 'mes' : 'meses'}
                      </button>
                    ))}
                  </div>
                  {previewVencimientoContrato && (
                    <span className="fs-xs text-warning fw-600">
                      Culmina el: {previewVencimientoContrato} ({duracionMeses} meses)
                    </span>
                  )}
                </div>
              ) : (
                <FieldHint variant="inline">
                  Contrato por tiempo indefinido sin fecha de término fijada.
                </FieldHint>
              )}
            </div>
          </div>

          <div className="flex-col gap-sm" style={{ width: '100%' }}>
            <HorarioConfigurator
              horarios={empHorarios}
              onChange={setEmpHorarios}
              tipoPago={empTipoPago}
              onDiasCountChange={setDiasHorarioCount}
            />
          </div>
        </form>
      </Modal>

      {empToDelete && (
        <ConfirmDialog
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={onConfirmDelete}
          title="Eliminar Personal"
          message={<>¿Está seguro de eliminar al empleado <strong className="text-main">{empToDelete.nombre}</strong>?</>}
          confirmText="Eliminar Personal"
        />
      )}

      {/* Modal Reutilizable de Confirmación: Días sin horas seleccionadas */}
      <ConfirmDialog
        isOpen={Boolean(confirmSinHorasState?.isOpen)}
        onClose={() => setConfirmSinHorasState(null)}
        onConfirm={async () => {
          if (confirmSinHorasState?.onConfirm) {
            confirmSinHorasState.onConfirm();
          }
        }}
        title="Días sin horas seleccionadas"
        variant="primary"
        confirmText="Guardar"
        cancelText="Seleccionar"
        message={
          confirmSinHorasState ? (() => {
            const diasEstablecidosNombres = ['Lunes', 'Martes', 'Miércoles', 'Jueves'];
            const estSinHoras = confirmSinHorasState.diasSinHoras.filter((d) => diasEstablecidosNombres.includes(d));
            const extraSinHoras = confirmSinHorasState.diasSinHoras.filter((d) => !diasEstablecidosNombres.includes(d));

            return (
              <div style={{ textAlign: 'left', lineHeight: 1.6, fontSize: '0.92rem' }}>
                {estSinHoras.length > 0 && (
                  <p style={{ margin: '0 0 0.75rem 0', color: 'var(--color-text-main)' }}>
                    Los días establecidos de trabajo:{' '}
                    <strong style={{ color: 'var(--color-primary)' }}>
                      {estSinHoras.join(' - ')}
                    </strong>
                    , no se visualizarán en el horario de asistencia, por el motivo de no haber seleccionado horas de Trabajo.
                  </p>
                )}

                {extraSinHoras.length > 0 && (
                  <p style={{ margin: '0 0 0.75rem 0', color: 'var(--color-text-muted)' }}>
                    {extraSinHoras.length === 1 ? 'El día añadido' : 'Los días añadidos'}:{' '}
                    <strong style={{ color: 'var(--color-warning)' }}>
                      {extraSinHoras.join(' - ')}
                    </strong>
                    , no se {extraSinHoras.length === 1 ? 'mostrará' : 'mostrarán'} en el horario laboral al no registrar horas.
                  </p>
                )}

                <p style={{ margin: 0, fontWeight: 600, color: 'var(--color-text-main)' }}>
                  ¿Desea guardar sin esos días, o prefiere seleccionar horas?
                </p>
              </div>
            );
          })() : null
        }
      />

      {selectedDetail && (() => {
        const isDocente = Boolean(
          selectedDetail.es_instructor ||
          (selectedDetail.clases_activas_count && selectedDetail.clases_activas_count > 0)
        );

        const matchedCargo = cargos.find(
          (c) =>
            (selectedDetail.cargo_id && c.id === selectedDetail.cargo_id) ||
            (c.nombre &&
              selectedDetail.cargo &&
              c.nombre.trim().toLowerCase() === selectedDetail.cargo.trim().toLowerCase())
        );

        const cargoDescripcion =
          selectedDetail.cargo_descripcion ||
          matchedCargo?.descripcion ||
          'Sin descripción registrada';

        const handleCopyField = (text: string, label: string) => {
          if (!text) return;
          navigator.clipboard.writeText(text);
          toast.showToast(`${label} copiado al portapapeles`, 'info');
        };

        return (
          <DetailModal
            isOpen={Boolean(selectedDetail)}
            onClose={() => setSelectedDetail(null)}
            title="Detalle del Personal"
            icon={<UserCheck size={20} />}
            avatarText={selectedDetail.nombre}
            heroTitle={selectedDetail.nombre.toUpperCase()}
            heroSubtitle={selectedDetail.cargo.toUpperCase()}
            statusBadge={
              <span
                className={`detail-status-pill ${
                  selectedDetail.estado !== false
                    ? 'detail-status-pill--active'
                    : 'detail-status-pill--inactive'
                }`}
              >
                <span>{selectedDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
              </span>
            }
            fields={[
              {
                label: 'Cédula de Identidad',
                value: (
                  <button
                    type="button"
                    className="detail-copy-value-btn"
                    onClick={() => handleCopyField(selectedDetail.cedula, 'Cédula de identidad')}
                    title="Copiar cédula al portapapeles"
                  >
                    <span>{selectedDetail.cedula}</span>
                    <Copy size={16} className="detail-copy-value-icon" />
                  </button>
                ),
                icon: <User size={16} />,
                isMono: true,
              },
              {
                label: 'Teléfono / WhatsApp',
                headerAction: selectedDetail.telefono ? (
                  <a
                    href={`https://wa.me/${selectedDetail.telefono.replace('+', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="detail-header-whatsapp-btn"
                    title={`Abrir chat directo de WhatsApp (${formatPhone(selectedDetail.telefono)})`}
                  >
                    <WhatsAppIcon size={16} />
                  </a>
                ) : undefined,
                value: selectedDetail.telefono ? (
                  <button
                    type="button"
                    className="detail-copy-value-btn"
                    onClick={() => handleCopyField(formatPhone(selectedDetail.telefono!), 'Número de teléfono')}
                    title="Copiar número de teléfono al portapapeles"
                  >
                    <span>{formatPhone(selectedDetail.telefono)}</span>
                    <Copy size={16} className="detail-copy-value-icon" />
                  </button>
                ) : (
                  'No registrado'
                ),
                icon: <Phone size={16} />,
              },
              {
                label: 'Modalidad de Pago',
                value: getPagoBadgeLabel(selectedDetail.frecuencia_pago || selectedDetail.tipo_pago),
                icon: <CreditCard size={16} />,
              },
              {
                label: 'Sueldo Base',
                value: `$${Number(selectedDetail.salario_base || 0).toFixed(2)}`,
                icon: <DollarSign size={16} />,
                highlight: 'price',
              },
              {
                label: 'Tipo de Contrato',
                value: selectedDetail.tipo_contrato === 'PLAZO_FIJO'
                  ? `Plazo Fijo (${selectedDetail.duracion_meses || 1}m · Vence: ${selectedDetail.fecha_vencimiento_contrato ? formatDate(selectedDetail.fecha_vencimiento_contrato) : 'N/A'})`
                  : 'Indefinido',
                icon: <Briefcase size={16} />,
              },
              {
                label: 'Descripción del Cargo',
                value: cargoDescripcion,
                icon: <FileText size={16} />,
                fullWidth: !isDocente,
                colSpan: isDocente ? 7 : 10,
              },
              ...(isDocente
                ? [
                    {
                      label: 'Disciplinas que Imparte',
                      value: selectedDetail.disciplinas && selectedDetail.disciplinas.length > 0
                        ? selectedDetail.disciplinas.map((d) => d.nombre).join(', ')
                        : 'Sin disciplinas asignadas',
                      icon: <Award size={16} />,
                      colSpan: 7 as const,
                    },
                    {
                      label: 'Clases Dictadas',
                      value: `${selectedDetail.clases_activas_count || 0} clase(s)`,
                      icon: <Clock size={16} />,
                      colSpan: 3 as const,
                      isMono: true,
                    },
                  ]
                : []),
              {
                label: 'Fecha de Registro',
                value: formatDateTime(selectedDetail.fecha_creacion),
                icon: <Calendar size={16} />,
                colSpan: 5 as const,
              },
              {
                label: 'Actualización',
                value: formatDateTime(selectedDetail.fecha_actualizacion || selectedDetail.fecha_creacion),
                icon: <Clock size={16} />,
                colSpan: 5 as const,
              },
            ]}
          />
        );
      })()}
    </>
  );
};
