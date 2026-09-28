import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Context & State
import { ToastProvider } from './components/ToastContext';
import { useAuthStore } from './store/authStore';

// Layout & Global Components
import { MainLayout } from './layouts/MainLayout';
import { NavigationTracker } from './components/NavigationTracker';
import { AuthSessionSync } from './components/AuthSessionSync';

// Pages (Code Splitting con React.lazy para carga ultrarrápida bajo demanda)
const Login = React.lazy(() => import('./pages/Login').then(m => ({ default: m.Login })));
const Dashboard = React.lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Proveedores = React.lazy(() => import('./pages/Proveedores').then(m => ({ default: m.Proveedores })));
const Productos = React.lazy(() => import('./pages/Productos').then(m => ({ default: m.Productos })));
const Servicios = React.lazy(() => import('./pages/Servicios').then(m => ({ default: m.Servicios })));
const POS = React.lazy(() => import('./pages/POS').then(m => ({ default: m.POS })));
const Clientes = React.lazy(() => import('./pages/Clientes').then(m => ({ default: m.Clientes })));
const Marcas = React.lazy(() => import('./pages/Marcas').then(m => ({ default: m.Marcas })));
const Categorias = React.lazy(() => import('./pages/Categorias').then(m => ({ default: m.Categorias })));
const Presentaciones = React.lazy(() => import('./pages/Presentaciones').then(m => ({ default: m.Presentaciones })));
const Empleados = React.lazy(() => import('./pages/Empleados').then(m => ({ default: m.Empleados })));
const CatalogosRRHH = React.lazy(() => import('./pages/CatalogosRRHH').then(m => ({ default: m.CatalogosRRHH })));
const Reportes = React.lazy(() => import('./pages/Reportes').then(m => ({ default: m.Reportes })));

// Security & Constants
import { SEC_ROUTES } from './utils/routeSecurity';
import { USER_ROLES } from './utils/constants';

// ─── Route Security Guards ───────────────────────────────────────────────────

/** Capa 1: Requiere sesión activa; redirige a Login si no está autenticado */
const ProtectedRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, token } = useAuthStore();
  if (!isAuthenticated || !token) {
    return <Navigate to={SEC_ROUTES.LOGIN} replace />;
  }
  return <>{children}</>;
};

/** Capa 2: Solo para visitantes; redirige a Dashboard si ya tiene sesión */
const PublicOnlyRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, token } = useAuthStore();
  if (isAuthenticated && token) {
    return <Navigate to={SEC_ROUTES.DASHBOARD} replace />;
  }
  return <>{children}</>;
};

/** Capa 3: Control de acceso basado en rol; redirige a Dashboard si no tiene permiso */
const RoleRouteGuard: React.FC<{ allowedRoles: string[]; children: React.ReactNode }> = ({
  allowedRoles,
  children,
}) => {
  const { user } = useAuthStore();
  if (!user || !allowedRoles.includes(user.rol)) {
    return <Navigate to={SEC_ROUTES.DASHBOARD} replace />;
  }
  return <>{children}</>;
};

// ─── Application Root ─────────────────────────────────────────────────────────

const App: React.FC = () => {
  return (
    <ToastProvider>
      <BrowserRouter>
        <NavigationTracker />
        <AuthSessionSync />
        <React.Suspense fallback={<div style={{ minHeight: '100vh', background: '#0B1120' }} />}>
          <Routes>
            {/* Rutas Públicas de Acceso */}
            <Route
              path={SEC_ROUTES.LOGIN}
              element={
                <PublicOnlyRouteGuard>
                  <Login />
                </PublicOnlyRouteGuard>
              }
            />
            <Route
              path={SEC_ROUTES.REGISTER}
              element={
                <PublicOnlyRouteGuard>
                  <Login />
                </PublicOnlyRouteGuard>
              }
            />

            {/* Redirecciones de compatibilidad */}
            <Route path="/login" element={<Navigate to={SEC_ROUTES.LOGIN} replace />} />
            <Route path="/register" element={<Navigate to={SEC_ROUTES.REGISTER} replace />} />

            {/* Rutas Protegidas dentro de MainLayout */}
            <Route
              element={
                <ProtectedRouteGuard>
                  <MainLayout />
                </ProtectedRouteGuard>
              }
            >
              <Route path={SEC_ROUTES.DASHBOARD} element={<Dashboard />} />
              <Route path={SEC_ROUTES.POS} element={<POS />} />
              <Route path={SEC_ROUTES.CLIENTES} element={<Clientes />} />
              <Route path={SEC_ROUTES.SERVICIOS} element={<Servicios />} />
              <Route path={SEC_ROUTES.PRODUCTOS} element={<Productos />} />
              <Route path={SEC_ROUTES.CATEGORIAS} element={<Categorias />} />
              <Route path={SEC_ROUTES.PRESENTACIONES} element={<Presentaciones />} />
              <Route path={SEC_ROUTES.PROVEEDORES} element={<Proveedores />} />
              <Route path={SEC_ROUTES.MARCAS} element={<Marcas />} />
              <Route
                path={SEC_ROUTES.EMPLEADOS}
                element={
                  <RoleRouteGuard allowedRoles={[USER_ROLES.ADMIN]}>
                    <Empleados />
                  </RoleRouteGuard>
                }
              />
              <Route
                path={SEC_ROUTES.PARAMETROS_RRHH}
                element={
                  <RoleRouteGuard allowedRoles={[USER_ROLES.ADMIN]}>
                    <CatalogosRRHH />
                  </RoleRouteGuard>
                }
              />
              <Route
                path={SEC_ROUTES.REPORTES}
                element={
                  <RoleRouteGuard allowedRoles={[USER_ROLES.ADMIN]}>
                    <Reportes />
                  </RoleRouteGuard>
                }
              />
            </Route>

            {/* Aliases de redirección a rutas seguras */}
            <Route path="/" element={<Navigate to={SEC_ROUTES.DASHBOARD} replace />} />
            <Route path="/pos" element={<Navigate to={SEC_ROUTES.POS} replace />} />
            <Route path="/clientes" element={<Navigate to={SEC_ROUTES.CLIENTES} replace />} />
            <Route path="/servicios" element={<Navigate to={SEC_ROUTES.SERVICIOS} replace />} />
            <Route path="/productos" element={<Navigate to={SEC_ROUTES.PRODUCTOS} replace />} />
            <Route path="/categorias" element={<Navigate to={SEC_ROUTES.CATEGORIAS} replace />} />
            <Route path="/presentaciones" element={<Navigate to={SEC_ROUTES.PRESENTACIONES} replace />} />
            <Route path="/proveedores" element={<Navigate to={SEC_ROUTES.PROVEEDORES} replace />} />
            <Route path="/marcas" element={<Navigate to={SEC_ROUTES.MARCAS} replace />} />
            <Route path="/empleados" element={<Navigate to={SEC_ROUTES.EMPLEADOS} replace />} />
            <Route path="/parametros-rrhh" element={<Navigate to={SEC_ROUTES.PARAMETROS_RRHH} replace />} />
            <Route path="/reportes" element={<Navigate to={SEC_ROUTES.REPORTES} replace />} />

            {/* Ruta fallback 404 / comodín */}
            <Route path="*" element={<Navigate to={SEC_ROUTES.DASHBOARD} replace />} />
          </Routes>
        </React.Suspense>
      </BrowserRouter>
    </ToastProvider>
  );
};

export default App;
