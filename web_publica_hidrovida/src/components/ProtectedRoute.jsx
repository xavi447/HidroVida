import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  clearAuthSession,
  getDefaultRouteForRole,
  normalizeRole,
  resolveRouteAccess
} from '../utils/authSession';

const ProtectedRoute = ({ allowedRoles = [] }) => {
  const location = useLocation();
  const [storageVersion, setStorageVersion] = useState(0);
  const [verifiedState, setVerifiedState] = useState({
    token: null,
    role: null,
    status: 'idle' // 'idle' | 'valid' | 'invalid'
  });

  const token = (() => {
    try {
      return localStorage.getItem('token');
    } catch {
      return null;
    }
  })();

  // Evaluación síncrona inmediata del JWT antes de renderizar cualquier contenido protegido
  const localAccess = resolveRouteAccess({ token, allowedRoles });
  const isVerifiedForCurrentToken =
    verifiedState.token === token && verifiedState.status === 'valid';
  const isInvalidForCurrentToken =
    verifiedState.token === token && verifiedState.status === 'invalid';

  useEffect(() => {
    const handleStorageChange = () => {
      setStorageVersion((v) => v + 1);
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    if (!localAccess.allowed || !token) {
      if (localAccess.reason === 'UNAUTHENTICATED') {
        clearAuthSession();
      }
      return;
    }

    if (isVerifiedForCurrentToken || isInvalidForCurrentToken) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    fetch('/api/auth/me', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`
      },
      signal: controller.signal
    })
      .then(async (res) => {
        if (cancelled) return;

        if (!res.ok) {
          clearAuthSession();
          setVerifiedState({ token, role: null, status: 'invalid' });
          return;
        }

        const data = await res.json();
        const serverUser = data?.user;
        if (!serverUser || !serverUser.rol) {
          clearAuthSession();
          setVerifiedState({ token, role: null, status: 'invalid' });
          return;
        }

        const verifiedRole = normalizeRole(serverUser.rol);
        const sanitizedUser = {
          id: Number.parseInt(serverUser.id, 10) || 0,
          nombre: String(serverUser.nombre || '').replace(/[\r\n<>]/g, '').slice(0, 150),
          cuenta: String(serverUser.cuenta || '').replace(/[^\d-]/g, '').slice(0, 30),
          rol: verifiedRole === 'administrador' ? 'Administrador' : 'Usuario'
        };

        try {
          localStorage.setItem('user', JSON.stringify(sanitizedUser));
        } catch {
          // Ignorar errores de almacenamiento
        }

        setVerifiedState({
          token,
          role: verifiedRole,
          status: 'valid'
        });
      })
      .catch((err) => {
        if (cancelled || err?.name === 'AbortError') return;
        clearAuthSession();
        setVerifiedState({ token, role: null, status: 'invalid' });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    token,
    localAccess.allowed,
    localAccess.reason,
    isVerifiedForCurrentToken,
    isInvalidForCurrentToken,
    storageVersion
  ]);

  // 1. Si no tiene sesión válida o el token expiró / es inválido -> redirigir a Login
  if (!localAccess.allowed) {
    return (
      <Navigate
        to={localAccess.redirectTo}
        replace
        state={{ from: location }}
      />
    );
  }

  // 2. Si el servidor rechazó el token (forjado, manipulado o revocado) -> redirigir a Login
  if (isInvalidForCurrentToken) {
    return <Navigate to="/Login" replace state={{ from: location }} />;
  }

  // 3. No renderizar componentes privados hasta que el servidor verifique la firma y rol real del JWT
  if (!isVerifiedForCurrentToken) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f8fafc',
          color: '#1e293b',
          fontWeight: 600,
          fontSize: '1rem'
        }}
      >
        Verificando permisos de acceso...
      </div>
    );
  }

  // 4. Comprobar rol devuelto por el servidor contra los roles permitidos en la ruta
  const normalizedAllowed = allowedRoles.map(normalizeRole).filter(Boolean);
  if (normalizedAllowed.length > 0 && !normalizedAllowed.includes(verifiedState.role)) {
    return <Navigate to={getDefaultRouteForRole(verifiedState.role)} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
