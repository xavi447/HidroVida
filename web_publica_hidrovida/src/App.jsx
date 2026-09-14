import React, { useState, useEffect, createContext } from 'react';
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
import AdminDashboard from './pages/AdminDashboard';
import './App.css';

export const DataContext = createContext();

function App() {
  const [phData, setPhData] = useState(null);
  const [tankLevel, setTankLevel] = useState(0);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    //Control del coso de calidad de agua y tanque
    const timer = setTimeout(() => {
      setPhData(7.5);
      setTankLevel(100);
      setLastUpdate(new Date());
      setLoading(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <DataContext.Provider value={{ phData, tankLevel, lastUpdate, loading }}>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Redirigir la raíz a /Inicio */}
          <Route index element={<Navigate to="/Inicio" replace />} />
          <Route path="Inicio" element={<Home />} />
          <Route path="Monitoreo" element={<Monitoreo />} />
          <Route path="Reportes" element={<Reportes />} />
          <Route path="Alertas" element={<Alertas />} />
        </Route>
        <Route element={<AuthLayout />}>
          <Route path="Login" element={<Login />} />
          <Route path="Register" element={<Register />} />
        </Route>
        {/* Alias: /home → /usuario/inicio para compatibilidad */}
        <Route path="/home" element={<Navigate to="/usuario/inicio" replace />} />
        {/* Rutas para usuario autenticado */}
        <Route path="/usuario" element={<LayoutUsuarioAU />}>
          <Route index element={<Navigate to="/usuario/inicio" replace />} />
          <Route path="inicio" element={<HomeUsuarioAU />} />
          <Route path="calidad" element={<Monitoreo />} />
          <Route path="reportes" element={<Reportes />} />
          <Route path="alertas" element={<Alertas />} />
          <Route path="recibos" element={<Recibos />} />
          <Route path="perfil" element={<Perfil />} />
        </Route>
        {/* Ruta para el administrador */}
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </DataContext.Provider>
  );
}

export default App;
