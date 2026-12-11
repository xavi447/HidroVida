/**
 * Utilidades de sesión y control de acceso por rol para rutas protegidas en el frontend.
 */

export const normalizeRole = (role) => {
  const clean = String(role || '').trim().toLowerCase();
  if (clean === 'admin' || clean === 'administrador') return 'administrador';
  if (clean === 'usuario' || clean === 'user') return 'usuario';
  return clean;
};

export const getDefaultRouteForRole = (role) => {
  const normalized = normalizeRole(role);
  if (normalized === 'administrador') return '/admin/panel';
  if (normalized === 'usuario') return '/usuario/inicio';
  return '/Login';
};

export const decodeJwtPayload = (token, now = Date.now()) => {
  if (!token || typeof token !== 'string') return null;

  const parts = token.trim().split('.');
  if (parts.length !== 3 || !parts[1]) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const jsonStr = new TextDecoder().decode(bytes);
    const payload = JSON.parse(jsonStr);

    if (!payload || typeof payload !== 'object') return null;
    if (typeof payload.exp === 'number' && payload.exp * 1000 <= now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
};

export const clearAuthSession = () => {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  } catch {
    // Ignorar errores de almacenamiento en entornos restringidos
  }
};

export const resolveRouteAccess = ({ token, allowedRoles = [], now = Date.now() } = {}) => {
  const payload = decodeJwtPayload(token, now);
  if (!payload || !payload.rol) {
    return {
      allowed: false,
      reason: 'UNAUTHENTICATED',
      redirectTo: '/Login',
      role: ''
    };
  }

  const userRole = normalizeRole(payload.rol);
  const normalizedAllowed = allowedRoles.map(normalizeRole).filter(Boolean);

  if (normalizedAllowed.length > 0 && !normalizedAllowed.includes(userRole)) {
    return {
      allowed: false,
      reason: 'FORBIDDEN_ROLE',
      redirectTo: getDefaultRouteForRole(userRole),
      role: userRole
    };
  }

  return {
    allowed: true,
    reason: 'OK',
    redirectTo: null,
    role: userRole,
    payload
  };
};
