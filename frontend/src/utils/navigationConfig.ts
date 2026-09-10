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
      {
        path: SEC_ROUTES.SERVICIOS,
        label: 'Servicios & Planes',
        desc: 'Disciplinas, cupos y horarios',
        icon: Dumbbell,
      },
    ],
  },
  {
    category: 'CATÁLOGO & LOGÍSTICA',
    items: [
      {
        path: SEC_ROUTES.PRODUCTOS,
        label: 'Inventario (Kardex)',
        desc: 'Stock, costos y movimientos',
        icon: Package,
      },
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
    ],
  },
];

export const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  [SEC_ROUTES.DASHBOARD]: { title: 'Dashboard General', subtitle: 'Métricas, KPIs y estado operativo en tiempo real' },
  [SEC_ROUTES.POS]: { title: 'Punto de Venta (POS)', subtitle: 'Cobro de ventas, membresías y gestión de caja' },
  [SEC_ROUTES.CLIENTES]: { title: 'Clientes & Membresías', subtitle: 'Directorio de alumnos, estados de membresía y asistencia' },
  [SEC_ROUTES.SERVICIOS]: { title: 'Servicios & Planes', subtitle: 'Configuración de disciplinas, planes y cupos por clase' },
  [SEC_ROUTES.PRODUCTOS]: { title: 'Inventario (Kardex)', subtitle: 'Control de existencias, costos, precios y movimientos' },
  [SEC_ROUTES.PROVEEDORES]: { title: 'Proveedores', subtitle: 'Registro de empresas y contactos de abastecimiento' },
  [SEC_ROUTES.MARCAS]: { title: 'Gestión de Marcas', subtitle: 'Catálogo de firmas comerciales y categorías' },
  [SEC_ROUTES.EMPLEADOS]: { title: 'RR.HH. & Nómina', subtitle: 'Registro del personal, tarifas base, asistencias y liquidaciones' },
  [SEC_ROUTES.PARAMETROS_RRHH]: { title: 'Parámetros de RR.HH.', subtitle: 'Gestión de disciplinas, cargos y métodos de pago' },
};
