import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  UserPlus,
  Shield,
  ChevronRight,
  CheckCheck,
  Sparkles,
  DollarSign,
  Clock,
  AlertTriangle,
  Calendar,
  Award,
  RotateCcw,
} from 'lucide-react';
import { fetchApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useClickOutside, useLocalStorage } from '../hooks';
import { SEC_ROUTES } from '../utils/routeSecurity';
import '../styles/layouts/NotificationCenter.css';

interface UsuarioNotif {
  id: number;
  username: string;
  rol: string;
  fecha_creacion: string;
}

interface AlertaNominaNotif {
  id: string;
  empleado_id: number;
  empleado_nombre: string;
  cedula: string;
  cargo: string;
  tipo_pago: string;
  periodo: string;
  monto_pendiente: number;
  dias_atraso: number;
  fecha_limite: string;
  motivo: string;
  descripcion: string;
  fecha_referencia: string;
}

interface ProductoNotif {
  id: number;
  nombre: string;
  stock: number;
  stock_minimo: number;
  es_perecedero: boolean;
  alerta_stock?: boolean;
  alerta_caducidad?: boolean;
  dias_para_caducar?: number | null;
  fecha_proxima_caducidad?: string | null;
}

interface AlertaMembresiaNotif {
  id: number;
  membresia_id: number;
  cliente_id: number;
  cliente_nombre: string;
  tipo_plan: string;
  servicio_nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
  horas_restantes: number;
  dias_restantes: number;
  mensaje: string;
}

interface AlertaDevolucionDocenteNotif {
  id: string;
  membresia_id: number;
  cliente_id: number;
  cliente_nombre: string;
  cliente_cedula: string;
  cliente_telefono: string;
  servicio_nombre: string;
  tipo_plan: string;
  docente_nombre: string;
  fecha_cese: string;
  motivo_cese: string;
  semanas_no_impartidas: number;
  total_semanas: number;
  precio_plan: number;
  monto_reembolso: number;
  mensaje: string;
}

interface UnifiedNotification {
  id: string;
  type: 'USUARIO' | 'NOMINA' | 'STOCK' | 'CADUCIDAD' | 'MEMBRESIA' | 'DEVOLUCION_DOCENTE';
  title: string;
  subtitle: string;
  badgeText?: string;
  badgeClass?: string;
  amount?: string;
  timestamp: string;
  rawDate: Date;
  ctaText: string;
  ctaClass?: string;
  onClick: () => void;
}

const DEFAULT_READ_NOTIFS: string[] = [];

export const NotificationCenter: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [usuarios, setUsuarios] = useState<UsuarioNotif[]>([]);
  const [alertasNomina, setAlertasNomina] = useState<AlertaNominaNotif[]>([]);
  const [productosAlerta, setProductosAlerta] = useState<ProductoNotif[]>([]);
  const [alertasMembresias, setAlertasMembresias] = useState<AlertaMembresiaNotif[]>([]);
  const [alertasDevoluciones, setAlertasDevoluciones] = useState<AlertaDevolucionDocenteNotif[]>([]);
  const [readIds, setReadIds] = useLocalStorage<string[]>('kapack_read_notifs', DEFAULT_READ_NOTIFS);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);

  const [totalProductosAlerta, setTotalProductosAlerta] = useState(0);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const [resUsers, resNomina, resProd, resMemb, resDev] = await Promise.allSettled([
        fetchApi('/auth/usuarios'),
        fetchApi('/nomina/alertas-pendientes'),
        fetchApi('/notificaciones/alertas-stock'),
        fetchApi('/notificaciones/alertas-membresias'),
        fetchApi('/notificaciones/alertas-devoluciones-docentes'),
      ]);

      if (resUsers.status === 'fulfilled' && resUsers.value?.data) {
        setUsuarios(resUsers.value.data);
      }
      if (resNomina.status === 'fulfilled' && resNomina.value?.data) {
        setAlertasNomina(resNomina.value.data);
      }
      if (resProd.status === 'fulfilled' && resProd.value?.data) {
        setProductosAlerta(resProd.value.data);
        setTotalProductosAlerta(resProd.value.total || resProd.value.data.length);
      }
      if (resMemb.status === 'fulfilled' && resMemb.value?.data) {
        setAlertasMembresias(resMemb.value.data);
      }
      if (resDev.status === 'fulfilled' && resDev.value?.data) {
        setAlertasDevoluciones(resDev.value.data);
      }
    } catch (err) {
      console.error('Error cargando notificaciones:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadNotifications();
    }
  }, [currentUser]);

  useClickOutside(dropdownRef, () => setIsOpen(false), isOpen);

  // Unificar notificaciones para presentación coherente
  const unifiedNotifications: UnifiedNotification[] = [
    // Fase 4: Alertas Proactivas de Membresías por Vencer (caducan en <= 2 días)
    ...alertasMembresias.map((m) => {
      const notifId = `membresia-${m.id}`;
      const badgeTxt = m.horas_restantes <= 24 ? 'VENCE HOY' : `${m.dias_restantes} DÍAS`;
      return {
        id: notifId,
        type: 'MEMBRESIA' as const,
        title: `Membresía por vencer: ${m.cliente_nombre}`,
        subtitle: m.mensaje,
        badgeText: badgeTxt,
        badgeClass: m.horas_restantes <= 24 ? 'badge-danger' : 'badge-warning',
        timestamp: m.horas_restantes <= 24 ? 'Renovación inmediata (<24h)' : `Caduca en ~${m.horas_restantes}h`,
        rawDate: new Date(m.fecha_fin || Date.now()),
        ctaText: 'Gestionar en Clientes',
        ctaClass: 'notification-cta--warning',
        onClick: () => {
          if (!readIds.includes(notifId)) {
            setReadIds((prev) => [...prev, notifId]);
          }
          setIsOpen(false);
          navigate(SEC_ROUTES.CLIENTES, {
            state: {
              clienteId: m.cliente_id,
              focusMembresiaId: m.id
            }
          });
        },
      };
    }),
    // Alertas de Caducidad de Inventario
    ...productosAlerta
      .filter((p) => p.alerta_caducidad)
      .map((p) => {
        const notifId = `caducidad-${p.id}`;
        const dias = p.dias_para_caducar ?? 0;
        const tiempoTexto = dias <= 0 ? '¡Caduca hoy o ya venció!' : `Vence en ${dias} día${dias === 1 ? '' : 's'}`;
        return {
          id: notifId,
          type: 'CADUCIDAD' as const,
          title: `Por vencer: ${p.nombre}`,
          subtitle: `${tiempoTexto} • Stock actual: ${p.stock} unidades`,
          badgeText: dias <= 0 ? 'VENCIDO' : `${dias} DÍAS`,
          badgeClass: 'badge-danger',
          timestamp: 'Atención prioritaria',
          rawDate: new Date(),
          ctaText: 'Ver en Kardex',
          ctaClass: 'notification-cta--danger',
          onClick: () => {
            if (!readIds.includes(notifId)) {
              setReadIds((prev) => [...prev, notifId]);
            }
            setIsOpen(false);
            navigate(SEC_ROUTES.PRODUCTOS, { state: { filterProdId: p.id, tab: 'kardex' } });
          },
        };
      }),
    // Alertas de Stock Crítico
    ...productosAlerta
      .filter((p) => p.alerta_stock)
      .map((p) => {
        const notifId = `stock-${p.id}`;
        return {
          id: notifId,
          type: 'STOCK' as const,
          title: `Stock bajo: ${p.nombre}`,
          subtitle: `Disponibles: ${p.stock} (Mínimo requerido: ${p.stock_minimo})`,
          badgeText: p.stock <= 0 ? 'AGOTADO' : 'STOCK BAJO',
          badgeClass: p.stock <= 0 ? 'badge-danger' : 'badge-warning',
          timestamp: 'Reorden urgente',
          rawDate: new Date(),
          ctaText: 'Reabastecer',
          ctaClass: 'notification-cta--warning',
          onClick: () => {
            if (!readIds.includes(notifId)) {
              setReadIds((prev) => [...prev, notifId]);
            }
            setIsOpen(false);
            navigate(SEC_ROUTES.PRODUCTOS, { state: { filterProdId: p.id, filterStock: 'LOW_STOCK' } });
          },
        };
      }),
    // Alertas de Nómina
    ...alertasNomina.map((a) => {
      const notifId = `nomina-${a.id}`;
      return {
        id: notifId,
        type: 'NOMINA' as const,
        title: `Pendiente de pago: ${a.empleado_nombre}`,
        subtitle: `${a.periodo} • ${a.descripcion}`,
        badgeText: a.tipo_pago,
        badgeClass: 'notification-badge-payroll',
        amount: `$${Number(a.monto_pendiente).toFixed(2)}`,
        timestamp: a.dias_atraso > 0 ? `Vencido hace ${a.dias_atraso}d` : 'Fecha de corte cumplida',
        rawDate: new Date(a.fecha_referencia || Date.now()),
        ctaText: 'Pagar Nómina',
        ctaClass: 'notification-cta--payroll',
        onClick: () => {
          if (!readIds.includes(notifId)) {
            setReadIds((prev) => [...prev, notifId]);
          }
          setIsOpen(false);
          navigate(SEC_ROUTES.EMPLEADOS, {
            state: {
              tab: 'nomina',
              empleadoId: a.empleado_id,
              autoOpenPago: true,
            },
          });
        },
      };
    }),
    ...usuarios.map((u) => {
      const notifId = `user-${u.id}`;
      return {
        id: notifId,
        type: 'USUARIO' as const,
        title: `Nuevo usuario: @${u.username}`,
        subtitle:
          u.rol === 'PENDIENTE'
            ? 'Sin rol asignado. Requiere asignación de permisos.'
            : `Rol activo: ${u.rol}. Clic para modificar permisos.`,
        badgeText: u.rol === 'PENDIENTE' ? 'Sin Rol' : u.rol,
        badgeClass: u.rol === 'PENDIENTE' ? 'badge-warning' : 'badge-info',
        timestamp: new Date(u.fecha_creacion).toLocaleDateString('es-EC', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        rawDate: new Date(u.fecha_creacion),
        ctaText: 'Asignar Rol',
        onClick: () => {
          if (!readIds.includes(notifId)) {
            setReadIds((prev) => [...prev, notifId]);
          }
          setIsOpen(false);
          navigate(SEC_ROUTES.EMPLEADOS, { state: { tab: 'roles' } });
        },
      };
    }),
    ...alertasDevoluciones.map((d) => {
      const notifId = `devolucion-${d.id}`;
      return {
        id: notifId,
        type: 'DEVOLUCION_DOCENTE' as const,
        title: `Reembolso por Retiro: ${d.cliente_nombre}`,
        subtitle: d.mensaje,
        badgeText: `-$${Number(d.monto_reembolso).toFixed(2)}`,
        badgeClass: 'badge-danger',
        timestamp: `${d.semanas_no_impartidas} sem. sin clases`,
        rawDate: new Date(d.fecha_cese || Date.now()),
        ctaText: 'Ver en Clientes',
        ctaClass: 'notification-cta--danger',
        onClick: () => {
          if (!readIds.includes(notifId)) {
            setReadIds((prev) => [...prev, notifId]);
          }
          setIsOpen(false);
          navigate('/clientes');
        },
      };
    }),
  ];

  // Ordenar por fecha descendente
  unifiedNotifications.sort((a, b) => b.rawDate.getTime() - a.rawDate.getTime());

  // Alertas activas pendientes (las leídas/atendidas se remueven inmediatamente)
  const pendingNotifications = unifiedNotifications.filter((n) => !readIds.includes(n.id));

  // Conteo total estimado incluyendo productos críticos de inventario
  const totalCriticosInventarioPendientes = Math.max(
    0,
    totalProductosAlerta - readIds.filter((id) => id.startsWith('stock-') || id.startsWith('caducidad-')).length
  );
  
  // Conteo efectivo total para escala real
  const totalAlertasReales =
    pendingNotifications.filter((n) => n.type !== 'STOCK' && n.type !== 'CADUCIDAD').length +
    totalCriticosInventarioPendientes;

  // Formato de escala real pedido por el usuario (+100, +1000, etc.)
  const formatBadgeCount = (count: number) => {
    if (count >= 1000) {
      const miles = Math.floor(count / 1000);
      return `+${miles}000`;
    }
    if (count >= 100) {
      const centenas = Math.floor(count / 100);
      return `+${centenas}00`;
    }
    return `${count}`;
  };

  const markAllAsRead = () => {
    const allIds = unifiedNotifications.map((n) => n.id);
    setReadIds((prev) => Array.from(new Set([...prev, ...allIds])));
  };

  return (
    <div className="notification-center-container" ref={dropdownRef}>
      <button
        type="button"
        className={`topbar-icon-btn ${isOpen ? 'topbar-icon-btn--active' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Centro de Notificaciones"
        aria-label="Abrir notificaciones"
      >
        <Bell size={18} />
        {totalAlertasReales > 0 && (
          <span className="notification-badge-count">{formatBadgeCount(totalAlertasReales)}</span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown animate-scale-in">
          {/* Header */}
          <div className="notification-header">
            <div className="notification-header-title">
              <h4>Notificaciones</h4>
              {totalAlertasReales > 0 ? (
                <span className="badge badge-primary">{formatBadgeCount(totalAlertasReales)} activas</span>
              ) : (
                <span className="badge badge-success">Al día</span>
              )}
            </div>
            {pendingNotifications.length > 0 && currentUser?.rol === 'ADMIN' && (
              <button
                type="button"
                className="notification-mark-all-btn"
                onClick={markAllAsRead}
                title="Descartar y marcar todas como leídas"
              >
                <CheckCheck size={14} />
                <span>Limpiar</span>
              </button>
            )}
          </div>

          {/* List */}
          <div className="notification-list">
            {isLoading ? (
              <div className="notification-loading">
                <p>Cargando avisos...</p>
              </div>
            ) : pendingNotifications.length === 0 ? (
              <div className="notification-empty">
                <Sparkles size={24} className="empty-icon" />
                <p>No hay alertas pendientes</p>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>
                  Todo el sistema y la nómina están al día
                </span>
              </div>
            ) : (
              pendingNotifications.map((item) => {
                const isPayroll = item.type === 'NOMINA';

                return (
                  <div
                    key={item.id}
                    className="notification-item notification-item--unread"
                    onClick={item.onClick}
                  >
                    <div
                      className={`notification-item-icon ${
                        isPayroll ? 'notification-item-icon--payroll' : ''
                      }`}
                    >
                      {item.type === 'NOMINA' ? (
                        <DollarSign size={16} />
                      ) : item.type === 'DEVOLUCION_DOCENTE' ? (
                        <RotateCcw size={16} color="#EF4444" />
                      ) : item.type === 'MEMBRESIA' ? (
                        <Award size={16} color="#F59E0B" />
                      ) : item.type === 'STOCK' ? (
                        <AlertTriangle size={16} color="#F59E0B" />
                      ) : item.type === 'CADUCIDAD' ? (
                        <Calendar size={16} color="#EF4444" />
                      ) : (
                        <UserPlus size={16} />
                      )}
                    </div>

                    <div className="notification-item-content">
                      <div className="notification-item-top">
                        <span className="notification-item-heading">{item.title}</span>
                        <span className="notification-unread-dot" />
                      </div>

                      <p className="notification-item-desc">
                        {item.badgeText && (
                          <span className={`badge ${item.badgeClass || ''} notification-badge-gap`}>
                            {item.badgeText}
                          </span>
                        )}
                        {item.subtitle}
                        {item.amount && (
                          <>
                            {' '}
                            • Pendiente:{' '}
                            <span className="notification-item-amount">{item.amount}</span>
                          </>
                        )}
                      </p>

                      <div className="notification-item-meta">
                        <span className="notification-time">
                          <Clock size={11} style={{ display: 'inline', marginRight: 4 }} />
                          {item.timestamp}
                        </span>
                        {currentUser?.rol === 'ADMIN' && (
                          <span className={`notification-cta ${item.ctaClass || ''}`}>
                            {item.ctaText} <ChevronRight size={12} />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer con acceso completo para administrar todas las alertas */}
          <div className="notification-footer" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {totalProductosAlerta > 20 && (
              <button
                type="button"
                className="notification-footer-btn"
                style={{ background: 'rgba(245, 158, 11, 0.12)', color: '#F59E0B', borderColor: 'rgba(245, 158, 11, 0.25)' }}
                onClick={() => {
                  setIsOpen(false);
                  navigate(SEC_ROUTES.PRODUCTOS, { state: { filterStock: 'LOW_STOCK' } });
                }}
              >
                <AlertTriangle size={14} />
                <span>Administrar todo el inventario ({totalProductosAlerta.toLocaleString()})</span>
              </button>
            )}
            {currentUser?.rol === 'ADMIN' && (
              <button
                type="button"
                className="notification-footer-btn"
                onClick={() => {
                  setIsOpen(false);
                  navigate(SEC_ROUTES.EMPLEADOS, { state: { tab: 'roles' } });
                }}
              >
                <Shield size={14} />
                <span>Ver todos los roles y accesos</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
