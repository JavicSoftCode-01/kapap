export interface ProductoMini {
  id: number;
  nombre: string;
  stock: number;
  precio_1?: number;
}

export interface Marca {
  id: number;
  nombre: string;
  descripcion?: string | null;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  _count?: {
    productos: number;
  };
  productos?: ProductoMini[];
}

export interface Categoria {
  id: number;
  nombre: string;
  descripcion?: string | null;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  _count?: {
    productos: number;
  };
  productos?: ProductoMini[];
}

export interface Presentacion {
  id: number;
  nombre: string;
  descripcion?: string | null;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  _count?: {
    productos: number;
  };
  productos?: ProductoMini[];
}

export interface Proveedor {
  id: number;
  nombre_empresa: string;
  nombre_proveedor: string;
  ruc_cedula?: string | null;
  telefono_empresa: string;
  correo_empresa?: string | null;
  ubicacion_empresa?: string | null;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  _count?: {
    productos: number;
  };
}

export interface Producto {
  id: number;
  nombre: string;
  codigo_barras?: string | null;
  marca_id: number;
  proveedor_id: number;
  categoria_id?: number | null;
  presentacion_id?: number | null;
  precio_costo: number; // En centavos
  precio_1: number;     // En centavos
  precio_2: number;     // En centavos
  precio_3: number;     // En centavos
  precio_4: number;     // En centavos
  stock: number;
  stock_minimo: number;
  es_perecedero: boolean;
  fecha_vencimiento?: string | null;
  estado?: boolean;
  alerta_stock?: boolean;
  alerta_caducidad?: boolean;
  dias_para_caducar?: number | null;
  marca?: Marca;
  proveedor?: Proveedor;
  categoria?: Categoria;
  presentacion?: Presentacion;
}

export interface MovimientoKardex {
  id: number;
  producto_id: number;
  tipo: 'ENTRADA' | 'SALIDA_VENTA' | 'AJUSTE_MERMA' | 'SALIDA' | 'ENTRADA_DEVOLUCION';
  cantidad: number;
  motivo: string;
  lote?: string | null;
  fecha_caducidad?: string | null;
  fecha_creacion: string;
  producto?: {
    id: number;
    nombre: string;
    es_perecedero?: boolean;
    presentacion?: { id: number; nombre: string } | null;
  };
  usuario?: { id: number; username: string };
}
