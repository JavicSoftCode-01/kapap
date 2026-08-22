import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './components/ToastContext';
import { useAuthStore } from './store/authStore';
import { MainLayout } from './layouts/MainLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Proveedores } from './pages/Proveedores';
import { Productos } from './pages/Productos';
import { Servicios } from './pages/Servicios';
import { POS } from './pages/POS';
import { Clientes } from './pages/Clientes';
import { Marcas } from './pages/Marcas';
import { Empleados } from './pages/Empleados';
import { CatalogosRRHH } from './pages/CatalogosRRHH';
import { SEC_ROUTES } from './utils/routeSecurity';

// Capa de Seguridad 1: Guard para Rutas Privadas (Requiere Autenticación)
const ProtectedRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, token } = useAuthStore();
  if (!isAuthenticated || !token) {
    return <Navigate to={SEC_ROUTES.LOGIN} replace />;
  }
  return <>{children}</>;
};

// Capa de Seguridad 2: Guard para Rutas Públicas (Solo Usuarios NO Autenticados)
// Si ya inició sesión y presiona "Atrás", no lo devuelve al login, sino que lo mantiene seguro en el panel
const PublicOnlyRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, token } = useAuthStore();
  if (isAuthenticated && token) {
    return <Navigate to={SEC_ROUTES.DASHBOARD} replace />;
  }
  return <>{children}</>;
};

// Capa de Seguridad 3: Guard para Rutas por Rol
const RoleRouteGuard: React.FC<{ allowedRoles: string[], children: React.ReactNode }> = ({ allowedRoles, children }) => {
  const { user } = useAuthStore();
  if (!user || !allowedRoles.includes(user.rol)) {
    return <Navigate to={SEC_ROUTES.DASHBOARD} replace />;
  }
  return <>{children}</>;
};

import { NavigationTracker } from './components/NavigationTracker';
import { AuthSessionSync } from './components/AuthSessionSync';

const App: React.FC = () => {
  return (
    <ToastProvider>
      <BrowserRouter>
        <NavigationTracker />
        <AuthSessionSync />
        <Routes>
          {/* Rutas Públicas con Hashing de Seguridad y Guard Público */}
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

          {/* Redirecciones automáticas de compatibilidad hacia URLs con Hash de Seguridad */}
          <Route path="/login" element={<Navigate to={SEC_ROUTES.LOGIN} replace />} />
          <Route path="/register" element={<Navigate to={SEC_ROUTES.REGISTER} replace />} />

          {/* Rutas Protegidas de Alta Seguridad */}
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
            <Route path={SEC_ROUTES.PROVEEDORES} element={<Proveedores />} />
            <Route path={SEC_ROUTES.MARCAS} element={<Marcas />} />
            <Route 
              path={SEC_ROUTES.EMPLEADOS} 
              element={
                <RoleRouteGuard allowedRoles={['ADMIN']}>
                  <Empleados />
                </RoleRouteGuard>
              } 
            />
            <Route 
              path={SEC_ROUTES.PARAMETROS_RRHH} 
              element={
                <RoleRouteGuard allowedRoles={['ADMIN']}>
                  <CatalogosRRHH />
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
          <Route path="/proveedores" element={<Navigate to={SEC_ROUTES.PROVEEDORES} replace />} />
          <Route path="/marcas" element={<Navigate to={SEC_ROUTES.MARCAS} replace />} />
          <Route path="/empleados" element={<Navigate to={SEC_ROUTES.EMPLEADOS} replace />} />
          <Route path="/parametros-rrhh" element={<Navigate to={SEC_ROUTES.PARAMETROS_RRHH} replace />} />

          {/* Ruta de contingencia con reemplazo de historial */}
          <Route path="*" element={<Navigate to={SEC_ROUTES.DASHBOARD} replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
};

export default App;
