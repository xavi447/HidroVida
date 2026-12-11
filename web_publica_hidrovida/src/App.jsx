import React, { useState, useEffect, useCallback, createContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import AuthLayout from './components/AuthLayout';
import Home from './pages/Home';
import Monitoreo from './pages/Monitoreo';
import Reportes from './pages/Reportes';
import Alertas from './pages/Alertas';
import Login from './pages/Login';
import Register from './pages/Register';
import LayoutUsuarioAU from './components/LayoutUsuarioAU';
import HomeUsuarioAU from './pages/HomeUsuarioAU';
import Recibos from './pages/Recibos';
import Perfil from './pages/Perfil';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/AdminDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import { alertas as initialAlertas, getAlertIcon, getAlertColor } from './pages/Alertas';
import './App.css';

export const DataContext = createContext();

function App() {
  const [phData, setPhData] = useState(null);
  const [tankLevel, setTankLevel] = useState(0);
  const [alertsData, setAlertsData] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [loading, setLoading] = useState(true);

  const currentAlerts = alertsData !== null ? alertsData : initialAlertas;

  // Cargar alertas desde la API manejando tokens vencidos o no válidos (401)
  const fetchAlerts = useCallback(async () => {
    const token = localStorage.getItem('token');
    const endpoint = token ? '/api/alerts/active' : '/api/public/alerts';
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

    try {
      let res = await fetch(endpoint, { headers });

      // Si el token expiró o no es válido (401), limpiamos y usamos la ruta pública
      if (res.status === 401 && token) {
        localStorage.removeItem('token');
        res = await fetch('/api/public/alerts');
      }

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const mapped = data.map((item) => ({
            ...item,
            id: item.id || item.id_alerta,
            id_alerta: item.id || item.id_alerta,
            tipo: getAlertColor(item),
            zona: item.zona || item.zona_afectada || 'General',
            zona_afectada: item.zona || item.zona_afectada || 'General',
            icono: getAlertIcon(item)
          }));
          setAlertsData(mapped);
        }
      }
    } catch (err) {
      console.warn('Uso de alertas locales por contingencia de red:', err.message);
    }
  }, []);

  useEffect(() => {
    // Control de monitoreo de agua y tanque
    const timer = setTimeout(() => {
      setPhData(7.5);
      setTankLevel(100);
      setLastUpdate(new Date());
      setLoading(false);
    }, 1500);

    fetchAlerts();

    return () => clearTimeout(timer);
  }, [fetchAlerts]);

  return (
    <DataContext.Provider value={{
      phData,
      setPhData,
      tankLevel,
      setTankLevel,
      alertsData: currentAlerts,
      setAlertsData,
      refreshAlerts: fetchAlerts,
      lastUpdate,
      setLastUpdate,
      loading
    }}>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Redirigir la raíz a /Inicio */}
          <Route index element={<Navigate to="/Inicio" replace />} />
          <Route path="Inicio" element={<Home />} />
          <Route path="Monitoreo" element={<Monitoreo />} />
          <Route path="Reportes" element={<Reportes />} />
          <Route path="Alertas" element={<Alertas />} />
          <Route path="Recibos" element={<Navigate to="/usuario/recibos" replace />} />
          <Route path="recibos" element={<Navigate to="/usuario/recibos" replace />} />
        </Route>
        <Route element={<AuthLayout />}>
          <Route path="Login" element={<Login />} />
          <Route path="login" element={<Login />} />
          <Route path="Register" element={<Register />} />
          <Route path="register" element={<Register />} />
        </Route>
        {/* Alias: /home → /usuario/inicio para compatibilidad */}
        <Route path="/home" element={<Navigate to="/usuario/inicio" replace />} />
        {/* Rutas protegidas para usuario regular autenticado */}
        <Route element={<ProtectedRoute allowedRoles={['Usuario']} />}>
          <Route path="/usuario" element={<LayoutUsuarioAU />}>
            <Route index element={<Navigate to="/usuario/inicio" replace />} />
            <Route path="inicio" element={<HomeUsuarioAU />} />
            <Route path="calidad" element={<Monitoreo />} />
            <Route path="reportes" element={<Reportes />} />
            <Route path="alertas" element={<Alertas />} />
            <Route path="recibos" element={<Recibos />} />
            <Route path="perfil" element={<Perfil />} />
            <Route path="*" element={<Navigate to="/usuario/inicio" replace />} />
          </Route>
        </Route>
        {/* Rutas protegidas para administrador autenticado */}
        <Route element={<ProtectedRoute allowedRoles={['Administrador']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/panel" replace />} />
            <Route path="panel" element={<AdminDashboard />} />
            <Route path="inicio" element={<Navigate to="/admin/panel" replace />} />
            <Route path="consola" element={<Navigate to="/admin/panel" replace />} />
            <Route path="alertas" element={<Navigate to="/admin/panel?tab=alertas" replace />} />
            <Route path="reportes" element={<Navigate to="/admin/panel?tab=reportes" replace />} />
            <Route path="recibos" element={<Navigate to="/admin/panel?tab=facturacion" replace />} />
            <Route path="facturacion" element={<Navigate to="/admin/panel?tab=facturacion" replace />} />
            <Route path="*" element={<Navigate to="/admin/panel" replace />} />
          </Route>
        </Route>
        {/* Cualquier URL desconocida redirige al inicio público */}
        <Route path="*" element={<Navigate to="/Inicio" replace />} />
      </Routes>
    </DataContext.Provider>
  );
}

export default App;