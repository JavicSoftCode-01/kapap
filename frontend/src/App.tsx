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
import { Empleados } from './pages/Empleados';

// Protected Route Guard
const ProtectedRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = useAuthStore((state) => state.token);
  return token ? <>{children}</> : <Navigate to="/login" replace />;
};

const ClientesPage = () => (
  <div className="glass-panel" style={{ padding: '2rem' }}>
    <h2>Directorio de Clientes & Alumnos</h2>
    <p style={{ color: 'var(--color-text-muted)' }}>
      Gestión de clientes, historial de asistencia, registro de huella/cédula y suscripciones activas.
    </p>
  </div>
);

const MarcasPage = () => (
  <div className="glass-panel" style={{ padding: '2rem' }}>
    <h2>Catálogo de Marcas</h2>
    <p style={{ color: 'var(--color-text-muted)' }}>
      Marcas comerciales registradas para productos de venta en tienda y artes marciales.
    </p>
  </div>
);

const App: React.FC = () => {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected Enterprise Routes */}
          <Route
            element={
              <ProtectedRouteGuard>
                <MainLayout />
              </ProtectedRouteGuard>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/pos" element={<POS />} />
            <Route path="/clientes" element={<ClientesPage />} />
            <Route path="/servicios" element={<Servicios />} />
            <Route path="/productos" element={<Productos />} />
            <Route path="/proveedores" element={<Proveedores />} />
            <Route path="/marcas" element={<MarcasPage />} />
            <Route path="/empleados" element={<Empleados />} />
          </Route>

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
};

export default App;
