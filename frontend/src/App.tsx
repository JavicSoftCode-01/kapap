import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { ToastProvider } from './components/ToastContext';
import { useAuthStore } from './store/authStore';
import { Sidebar } from './components/Sidebar';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Proveedores } from './pages/Proveedores';
import { Productos } from './pages/Productos';
import { Servicios } from './pages/Servicios';
import { POS } from './pages/POS';
import { Empleados } from './pages/Empleados';

/* Stub pages for catalogs that share the same pattern */
const ClientesPage = () => <div style={{ padding: '2rem' }}><h2>Clientes</h2><p>Vista de clientes (usa el mismo patrón de Proveedores)</p></div>;
const MarcasPage   = () => <div style={{ padding: '2rem' }}><h2>Marcas</h2><p>Vista de marcas</p></div>;

// Layout protegido con sidebar
const ProtectedLayout = () => {
  const token = useAuthStore((state) => state.token);
  if (!token) return <Navigate to="/login" replace />;

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, overflow: 'auto' }}>
        <Outlet />
      </main>
    </div>
  );
};

const App = () => {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          {/* Ruta pública */}
          <Route path="/login" element={<Login />} />

          {/* Rutas protegidas bajo layout con sidebar */}
          <Route element={<ProtectedLayout />}>
            <Route path="/"            element={<Dashboard />} />
            <Route path="/clientes"    element={<ClientesPage />} />
            <Route path="/servicios"   element={<Servicios />} />
            <Route path="/productos"   element={<Productos />} />
            <Route path="/proveedores" element={<Proveedores />} />
            <Route path="/marcas"      element={<MarcasPage />} />
            <Route path="/pos"         element={<POS />} />
            <Route path="/empleados"   element={<Empleados />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
};

export default App;
