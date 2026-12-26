import type { HorarioDia } from '../components/HorarioConfigurator';

export interface Empleado {
  id: number;
  nombre: string;
  cedula: string;
  telefono?: string | null;
  cargo: string;
  tipo_pago?: string;
  frecuencia_pago?: string;
  salario_base: number | string;
  estado?: boolean;
  fecha_inicio_labores?: string;
  fecha_cese?: string | null;
  motivo_cese?: string | null;
  horario_laboral?: string | null;
  horarios?: HorarioDia[];
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  _count?: {
    asistencias: number;
    pagos: number;
  };
}

export interface UsuarioSistema {
  id: number;
  username: string;
  telefono?: string | null;
  role: 'SUPERADMIN' | 'ADMIN' | 'RECEPCION';
  estado?: boolean;
  empleado_id?: number | null;
  empleado?: { id: number; nombre: string; cargo: string } | null;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
}

export interface DetallePago {
  id: number;
  tipo: 'INGRESO' | 'DEDUCCION';
  concepto: string;
  monto: string | number;
}

export interface PagoEmpleado {
  id: number;
  empleado_id: number;
  periodo: string;
  monto_base: number | string;
  monto_desembolsado?: number | string;
  monto_pendiente?: number | string;
  estado_pago: 'PENDIENTE' | 'PARCIAL' | 'PAGADO';
  metodo_desembolso?: string;
  referencia?: string;
  comprobante_url?: string;
  fecha_pago?: string;
  detalles?: DetallePago[];
  empleado?: {
    id: number;
    nombre: string;
    cedula: string;
    cargo: string;
  };
}

export interface AsistenciaRegistro {
  id: number;
  empleado_id: number;
  fecha: string;
  hora_entrada?: string | null;
  hora_salida?: string | null;
  estado: 'PRESENTE' | 'ATRASO' | 'FALTA' | 'PERMISO';
  observaciones?: string | null;
}
