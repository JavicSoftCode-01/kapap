import React from 'react';
import {
  Users,
  CreditCard,
  Award,
  Calendar,
  Clock,
  Phone,
  Search,
} from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { formatDateTime, formatPhone } from '../utils/formatters';
import '../styles/components/PersonalAsignadoBadge.css';

export interface EmpleadoAsignado {
  id: number;
  nombre: string;
  cedula: string;
  telefono?: string | null;
  cargo: string;
  tipo_pago: string;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
}

export interface PersonalAsignadoModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  categoriaNombre: string;
  tipo: 'cargo' | 'modalidad';
  empleados: EmpleadoAsignado[];
}

export const PersonalAsignadoModal: React.FC<PersonalAsignadoModalProps> = ({
  isOpen,
  onClose,
  title,
  categoriaNombre,
  tipo,
  empleados,
}) => {
  const [searchTerm, setSearchTerm] = React.useState('');

  React.useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
    }
  }, [isOpen]);

  const filteredEmpleados = React.useMemo(() => {
    if (!searchTerm.trim()) return empleados;
    const term = searchTerm.toLowerCase().trim();
    return empleados.filter(
      (emp) =>
        emp.nombre.toLowerCase().includes(term) ||
        emp.cedula.toLowerCase().includes(term) ||
        (emp.telefono && emp.telefono.toLowerCase().includes(term))
    );
  }, [empleados, searchTerm]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      icon={tipo === 'cargo' ? <Award size={20} /> : <CreditCard size={20} />}
      maxWidth="620px"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
      }
    >
      <div className="asignados-modal-container">
        {/* Hero Header */}
        <div className="asignados-modal-hero">
          <div className="asignados-hero-left">
            <div className="asignados-hero-icon">
              {tipo === 'cargo' ? <Award size={22} /> : <CreditCard size={22} />}
            </div>
            <div>
              <h4 className="asignados-hero-title">{categoriaNombre.toUpperCase()}</h4>
              <span className="asignados-hero-subtitle">
                {tipo === 'cargo'
                  ? 'Personal asignado a esta disciplina o cargo'
                  : 'Personal asignado a esta modalidad de pago'}
              </span>
            </div>
          </div>
          <div className="asignados-count-badge">
            <Users size={16} />
            <span>{empleados.length} Registrado(s)</span>
          </div>
        </div>

        {/* Búsqueda dentro del modal si hay más de 3 empleados */}
        {empleados.length > 3 && (
          <div className="input-icon-wrapper">
            <div className="input-icon">
              <Search size={16} />
            </div>
            <input
              type="text"
              className="enterprise-input input-with-icon"
              placeholder="Buscar por nombre, cédula o teléfono..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        )}

        {/* Lista de Empleados */}
        <div className="asignados-list-wrapper">
          {filteredEmpleados.length > 0 ? (
            filteredEmpleados.map((emp) => (
              <div key={emp.id} className="asignado-card">
                <div className="asignado-card-left">
                  <div className="asignado-avatar">
                    {emp.nombre.trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="asignado-info-main">
                    <h5 className="asignado-nombre">{emp.nombre.toUpperCase()}</h5>
                    <div className="asignado-meta-tags">
                      <span className="asignado-meta-item">
                        <CreditCard size={14} />
                        <span>C.I: <strong>{emp.cedula}</strong></span>
                      </span>
                      {emp.telefono && (
                        <span className="asignado-meta-item">
                          <Phone size={14} />
                          <span>Telf: <strong>{formatPhone(emp.telefono)}</strong></span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="asignado-card-right">
                  <span className="asignado-date-label">
                    <Calendar size={13} />
                    <span>Asignado el:</span>
                  </span>
                  <span className="asignado-date-value">
                    {formatDateTime(emp.fecha_creacion)}
                  </span>
                  {emp.fecha_actualizacion && emp.fecha_actualizacion !== emp.fecha_creacion && (
                    <span className="asignado-date-label mt-xs" title="Última actualización de datos">
                      <Clock size={12} />
                      <span>Act: {formatDateTime(emp.fecha_actualizacion)}</span>
                    </span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="asignados-empty-state">
              <span>No se encontraron empleados asignados con ese criterio de búsqueda.</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
