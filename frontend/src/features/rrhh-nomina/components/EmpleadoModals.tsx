import React from 'react';
import { UserPlus, UserCheck, User, CreditCard, Phone, Lock, DollarSign, Calendar } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { DetailModal } from '../../../components/DetailModal';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { Button } from '../../../components/Button';
import { FieldHint } from '../../../components/FieldHint';
import { CargoSelector, type CargoItem } from '../../../components/CargoSelector';
import { EnterpriseDatePicker } from '../../../components/EnterpriseDatePicker';
import { HorarioConfigurator, type HorarioDia } from '../../../components/HorarioConfigurator';
import { formatNombreInput, formatCedulaInput, formatPhoneInput } from '../../../utils/formatters';
import type { Empleado } from './StaffTab';
import { getPagoBadgeLabel } from './StaffTab';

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
  previewPrimerCiclo,
  onNavigateParametros,
  onSaveEmpleado,
  showDeleteModal,
  setShowDeleteModal,
  empToDelete,
  onConfirmDelete,
  selectedDetail,
  setSelectedDetail,
}) => {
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

  const modalMaxWidth = React.useMemo(() => {
    if (diasHorarioCount <= 4) return 'min(1080px, 96vw)';
    if (diasHorarioCount === 5) return 'min(1220px, 96vw)';
    if (diasHorarioCount === 6) return 'min(1380px, 96vw)';
    return 'min(1540px, 96vw)';
  }, [diasHorarioCount]);

  React.useEffect(() => {
    if (showEmpleadoModal && empCargo && cargos.length > 0) {
      if (!empSalarioBase || Number(empSalarioBase) === 0) {
        computeSalario(empCargo, empTipoPago);
      }
    }
  }, [showEmpleadoModal, empCargo, empTipoPago, cargos]);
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
        <form id="empleadoForm" onSubmit={onSaveEmpleado} className="flex-col gap-xl">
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
                  <Phone size={14} />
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

          <div className="grid-3-cols gap-xl" style={{ alignItems: 'start' }}>
            <div className="form-field-z-high flex-col gap-sm">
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
                  computeSalario(val, empTipoPago);
                }}
              />
            </div>

            <div className="form-field-z-mid flex-col gap-sm">
              <label className="fs-xl fw-700">
                Modalidad de Pago: <span className="text-error">*</span>
              </label>
              <div className="frecuencia-pago-selector-group" role="group">
                {[
                  { id: 'POR_HORA', label: 'Por Hora' },
                  { id: 'SEMANAL', label: 'Semanal' },
                  { id: 'QUINCENAL', label: 'Quincenal' },
                  { id: 'MENSUAL', label: 'Mensual' },
                ].map((frec) => (
                  <button
                    key={frec.id}
                    type="button"
                    className={`frecuencia-pago-btn ${empTipoPago === frec.id ? 'frecuencia-pago-btn--active' : ''}`}
                    onClick={() => {
                      setEmpTipoPago(frec.id);
                      computeSalario(empCargo, frec.id);
                    }}
                  >
                    {frec.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-col gap-sm">
              <div className="flex-justify-between flex-align-center">
                <label className="fs-xl fw-700">
                  Sueldo Base ($): <span className="text-error">*</span>
                </label>
                <span className="badge-locked-info">
                  <Lock size={12} /> Auto-calculado
                </span>
              </div>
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
            </div>
          </div>

          <div className="grid-2-cols gap-xl" style={{ alignItems: 'start' }}>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Fecha de Inicio de Labores: <span className="text-error">*</span>
              </label>
              <EnterpriseDatePicker value={empFechaInicioLabores} onChange={(d) => setEmpFechaInicioLabores(d)} />
            </div>
            {previewPrimerCiclo && (
              <div className="flex-col gap-sm" style={{ justifyContent: 'flex-end', paddingTop: '2rem' }}>
                <div className="ciclo-preview-badge">
                  <Calendar size={14} />
                  <span>Primer ciclo de nómina: <strong>{previewPrimerCiclo}</strong></span>
                </div>
              </div>
            )}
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

      {selectedDetail && (
        <DetailModal
          isOpen={Boolean(selectedDetail)}
          onClose={() => setSelectedDetail(null)}
          title="Detalle del Personal"
          icon={<UserCheck size={20} />}
          avatarText={selectedDetail.nombre}
          heroTitle={selectedDetail.nombre.toUpperCase()}
          heroSubtitle={selectedDetail.cargo.toUpperCase()}
          statusBadge={
            <span className={`detail-status-pill ${selectedDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
              <span>{selectedDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
            </span>
          }
          fields={[
            {
              label: 'Cédula de Identidad',
              value: selectedDetail.cedula,
              icon: <User size={16} />,
              isMono: true,
            },
            {
              label: 'Modalidad de Pago',
              value: getPagoBadgeLabel(selectedDetail.frecuencia_pago || selectedDetail.tipo_pago),
              icon: <CreditCard size={16} />,
            },
            {
              label: 'Teléfono / Celular',
              value: selectedDetail.telefono || 'No registrado',
              icon: <Phone size={16} />,
            },
            {
              label: 'Sueldo Base',
              value: `$${Number(selectedDetail.salario_base || 0).toFixed(2)}`,
              icon: <DollarSign size={16} />,
              highlight: 'price',
            },
          ]}
        />
      )}
    </>
  );
};
