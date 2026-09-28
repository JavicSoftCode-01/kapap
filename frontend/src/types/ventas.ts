export interface HorarioServicio {
  id: number;
  dias: string;
  hora_inicio: string;
  hora_fin: string;
  cupo_maximo?: number;
  cupos_ocupados?: number;
  cupos_disponibles?: number;
  sin_cupo?: boolean;
  instructor_id?: number | null;
  instructor?: {
    id: number;
    nombre: string;
    cargo?: string | null;
    telefono?: string | null;
  } | null;
}

export interface PlanServicio {
  id: number;
  servicio_id: number;
  nombre: string;
  tipo_plan: string;
  precio: number | string;
  matricula: number;
  servicio_nombre: string;
  cupo_maximo?: number;
  cupos_ocupados?: number;
  cupos_disponibles?: number;
  sin_cupo?: boolean;
  horarios?: HorarioServicio[];
}

export interface MembresiaActivaCliente {
  id: number;
  estado: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  plan?: {
    id: number;
    servicio_id: number;
    tipo_plan: string;
    servicio?: {
      id: number;
      nombre: string;
    };
  };
  horario?: {
    id: number;
    dias: string;
    hora_inicio: string;
    hora_fin: string;
  } | null;
}

export interface MetodoPago {
  id: number;
  nombre: string;
  calcula_vuelto: boolean;
  requiere_comprobante?: boolean;
  requiere_imagen?: boolean;
  requiere_referencia?: boolean;
}

export interface CartItem {
  id: string; // unique cart key
  tipo: 'PRODUCTO' | 'MEMBRESIA';
  producto_id?: number;
  plan_id?: number;
  tipo_plan?: string;
  horario_id?: number;
  horario_info?: string;
  nombre: string;
  precio: number;
  precioBase?: number;
  montoMatricula?: number;
  incluyeMatricula?: boolean;
  cantidad: number;
  maxStock?: number;
}

export interface CajaActiva {
  id: number;
  monto_inicial: number | string;
  fecha_apertura: string;
  usuario?: { username: string };
}
