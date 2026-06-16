import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import AuthLayout from './components/AuthLayout';
import Home from './pages/Home';
import Monitoreo from './pages/Monitoreo';
import Reportes from './pages/Reportes';
import Alertas from './pages/Alertas';
import Login from './pages/Login';
import Register from './pages/Register';
import './App.css';

function App() {
  return (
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
    </Routes>
  );
}

export default App;
