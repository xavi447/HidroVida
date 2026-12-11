import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import {
  normalizeRole,
  getDefaultRouteForRole,
  decodeJwtPayload,
  resolveRouteAccess
} from '../src/utils/authSession.js';
import { authenticateJWT } from '../src/middlewares/auth.js';

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_temporal_hidrovida';

const userToken = jwt.sign(
  { id: 10, numeroCuenta: '1234-567890-123-4', rol: 'Usuario' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const adminToken = jwt.sign(
  { id: 1, numeroCuenta: '0000-000001-000-0', rol: 'Administrador' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const expiredToken = jwt.sign(
  { id: 10, numeroCuenta: '1234-567890-123-4', rol: 'Usuario' },
  JWT_SECRET,
  { expiresIn: -10 }
);

const forgedAdminToken = jwt.sign(
  { id: 99, numeroCuenta: '9999-999999-999-9', rol: 'Administrador' },
  crypto.randomBytes(32).toString('hex'),
  { expiresIn: '1h' }
);

const createMockRes = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(data) {
    this.body = data;
    return this;
  }
});

console.log('🧪 ========================================================');
console.log('🧪 PRUEBAS: PROTECCIÓN DE RUTAS POR SESIÓN Y ROL');
console.log('🧪 ========================================================\n');

// 1. Usuario sin sesión intenta entrar a /usuario/* o /admin/*
{
  const resUsuario = resolveRouteAccess({ token: null, allowedRoles: ['Usuario'] });
  assert.equal(resUsuario.allowed, false);
  assert.equal(resUsuario.reason, 'UNAUTHENTICATED');
  assert.equal(resUsuario.redirectTo, '/Login');

  const resAdmin = resolveRouteAccess({ token: '', allowedRoles: ['Administrador'] });
  assert.equal(resAdmin.allowed, false);
  assert.equal(resAdmin.reason, 'UNAUTHENTICATED');
  assert.equal(resAdmin.redirectTo, '/Login');

  const resGarbage = resolveRouteAccess({ token: 'token.invalido', allowedRoles: ['Usuario'] });
  assert.equal(resGarbage.allowed, false);
  assert.equal(resGarbage.redirectTo, '/Login');
  console.log('✅ [PASS] Visitante sin sesión o con token malformado es redirigido a /Login.');
}

// 2. Token expirado es rechazado en frontend y backend
{
  const resExpired = resolveRouteAccess({ token: expiredToken, allowedRoles: ['Usuario'] });
  assert.equal(resExpired.allowed, false);
  assert.equal(resExpired.reason, 'UNAUTHENTICATED');
  assert.equal(resExpired.redirectTo, '/Login');

  const req = { headers: { authorization: `Bearer ${expiredToken}` } };
  const res = createMockRes();
  let nextCalled = false;
  authenticateJWT(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  console.log('✅ [PASS] Token expirado es bloqueado en frontend y backend (401).');
}

// 3. Usuario regular intenta entrar a /admin cambiando la URL
{
  const access = resolveRouteAccess({ token: userToken, allowedRoles: ['Administrador'] });
  assert.equal(access.allowed, false);
  assert.equal(access.reason, 'FORBIDDEN_ROLE');
  assert.equal(access.redirectTo, '/usuario/inicio');
  console.log('✅ [PASS] Usuario regular bloqueado en /admin y redirigido a /usuario/inicio.');
}

// 4. Administrador intenta entrar a /usuario cambiando la URL
{
  const access = resolveRouteAccess({ token: adminToken, allowedRoles: ['Usuario'] });
  assert.equal(access.allowed, false);
  assert.equal(access.reason, 'FORBIDDEN_ROLE');
  assert.equal(access.redirectTo, '/admin/panel');
  console.log('✅ [PASS] Administrador bloqueado en /usuario y redirigido a /admin/panel.');
}

// 5. Accesos válidos según rol
{
  const userAccess = resolveRouteAccess({ token: userToken, allowedRoles: ['Usuario'] });
  assert.equal(userAccess.allowed, true);
  assert.equal(userAccess.role, 'usuario');

  const adminAccess = resolveRouteAccess({ token: adminToken, allowedRoles: ['Administrador'] });
  assert.equal(adminAccess.allowed, true);
  assert.equal(adminAccess.role, 'administrador');
  assert.equal(normalizeRole('admin'), 'administrador');
  assert.equal(getDefaultRouteForRole('Administrador'), '/admin/panel');
  assert.equal(getDefaultRouteForRole('Usuario'), '/usuario/inicio');
  assert.ok(decodeJwtPayload(adminToken)?.rol === 'Administrador');
  console.log('✅ [PASS] Accesos legítimos por rol permitidos correctamente.');
}

// 6. Token forjado con firma inválida es rechazado por authenticateJWT (/api/auth/me)
{
  const req = { headers: { authorization: `Bearer ${forgedAdminToken}` } };
  const res = createMockRes();
  let nextCalled = false;
  authenticateJWT(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, 'INVALID_TOKEN');
  console.log('✅ [PASS] JWT forjado con firma falsa rechazado por el backend (401 INVALID_TOKEN).');
}

console.log('\n🎉 TODAS LAS PRUEBAS DE PROTECCIÓN DE RUTAS PASARON (6/6)');
