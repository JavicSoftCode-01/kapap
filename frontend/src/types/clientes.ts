export interface HorarioCliente {
  id: number;
  dias: string;
  hora_inicio: string;
  hora_fin: string;
}

export interface PlanCliente {
  id: number;
  tipo_plan: string;
  precio: number | string;
  servicio?: { id: number; nombre: string };
}

export interface Membresia {
  id: number;
  cliente_id: number;
  plan_id: number;
  horario_id?: number | null;
  fecha_inicio: string;
  fecha_fin?: string | null;
  estado: string;
  plan?: PlanCliente;
  horario?: HorarioCliente | null;
}

export interface Cliente {
  id: number;
  nombre: string;
  cedula: string;
  telefono: string;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  contador_membresias?: number;
  membresias?: Membresia[];
}
