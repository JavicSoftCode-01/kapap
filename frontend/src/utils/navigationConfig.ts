import React from 'react';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  Package,
  Truck,
  Tag,
  ReceiptText,
  UserCheck,
  Settings,
  Layers,
  Boxes,
  BarChart3,
} from 'lucide-react';
import { SEC_ROUTES } from './routeSecurity';

export interface NavItem {
  path: string;
  label: string;
  desc: string;
  icon: React.ElementType;
  roles?: string[];
}

export interface NavGroup {
  category?: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      {
        path: SEC_ROUTES.DASHBOARD,
        label: 'Dashboard',
        desc: 'Métricas, KPIs y estado operativo',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    category: 'VENTAS & ALUMNOS',
    items: [
      {
        path: SEC_ROUTES.POS,
        label: 'Punto de Venta (POS)',
        desc: 'Cobro de ventas y caja activa',
        icon: ReceiptText,
      },
      {
        path: SEC_ROUTES.CLIENTES,
        label: 'Clientes & Membresías',
        desc: 'Directorio, planes y asistencias',
        icon: Users,
      },
    ],
  },
  {
    category: 'CATÁLOGO & LOGÍSTICA',
    items: [
      {
        path: SEC_ROUTES.PROVEEDORES,
        label: 'Proveedores',
        desc: 'Contactos y abastecimiento',
        icon: Truck,
      },
      {
        path: SEC_ROUTES.MARCAS,
        label: 'Marcas',
        desc: 'Líneas y firmas comerciales',
        icon: Tag,
      },
      {
        path: SEC_ROUTES.CATEGORIAS,
        label: 'Categorías',
        desc: 'Clasificación de productos',
        icon: Layers,
      },
      {
        path: SEC_ROUTES.PRESENTACIONES,
        label: 'Presentaciones',
        desc: 'Formatos, empaques y medidas',
        icon: Boxes,
      },
      {
        path: SEC_ROUTES.PRODUCTOS,
        label: 'Inventario (Kardex)',
        desc: 'Stock, costos y movimientos',
        icon: Package,
      },
      {
        path: SEC_ROUTES.SERVICIOS,
        label: 'Servicios & Planes',
        desc: 'Disciplinas, cupos y horarios',
        icon: Dumbbell,
      },
    ],
  },
  {
    category: 'ADMINISTRACIÓN',
    items: [
      {
        path: SEC_ROUTES.EMPLEADOS,
        label: 'RR.HH. & Nómina',
        desc: 'Staff, horas trabajadas y pagos',
        icon: UserCheck,
        roles: ['ADMIN'],
      },
      {
        path: SEC_ROUTES.PARAMETROS_RRHH,
        label: 'Parámetros RR.HH.',
        desc: 'Disciplinas, cargos y métodos de pago',
        icon: Settings,
        roles: ['ADMIN'],
      },
      {
        path: SEC_ROUTES.REPORTES,
        label: 'Reportes',
        desc: 'Historial de facturación, ventas y devoluciones',
        icon: BarChart3,
        roles: ['ADMIN'],
      },
    ],
  },
];

export const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  [SEC_ROUTES.DASHBOARD]: { title: 'Dashboard General', subtitle: 'Métricas, KPIs y estado operativo en tiempo real' },
  [SEC_ROUTES.POS]: { title: 'Punto de Venta (POS)', subtitle: 'Cobro de ventas, membresías y gestión de caja' },
  [SEC_ROUTES.CLIENTES]: { title: 'Clientes & Membresías', subtitle: 'Directorio de alumnos, estados de membresía y asistencia' },
  [SEC_ROUTES.SERVICIOS]: { title: 'Servicios & Planes', subtitle: 'Configuración de disciplinas, planes y cupos por clase' },
  [SEC_ROUTES.PRODUCTOS]: { title: 'Inventario (Kardex)', subtitle: 'Control de existencias, costos, precios y movimientos' },
  [SEC_ROUTES.CATEGORIAS]: { title: 'Categorías de Inventario', subtitle: 'Clasificación y organización de productos' },
  [SEC_ROUTES.PRESENTACIONES]: { title: 'Presentaciones de Productos', subtitle: 'Formatos comerciales, empaques y unidades de medida' },
  [SEC_ROUTES.PROVEEDORES]: { title: 'Proveedores', subtitle: 'Registro de empresas y contactos de abastecimiento' },
  [SEC_ROUTES.MARCAS]: { title: 'Gestión de Marcas', subtitle: 'Catálogo de firmas comerciales y categorías' },
  [SEC_ROUTES.EMPLEADOS]: { title: 'RR.HH. & Nómina', subtitle: 'Registro del personal, tarifas base, asistencias y liquidaciones' },
  [SEC_ROUTES.PARAMETROS_RRHH]: { title: 'Parámetros de RR.HH.', subtitle: 'Gestión de disciplinas, cargos y métodos de pago' },
  [SEC_ROUTES.REPORTES]: { title: 'Reportes & Facturación', subtitle: 'Auditoría de ventas realizadas, comprobantes y reembolsos POS' },
};
