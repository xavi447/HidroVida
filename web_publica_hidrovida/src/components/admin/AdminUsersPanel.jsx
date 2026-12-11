import { useState, useEffect, useCallback } from 'react';
import './AdminUsersPanel.css';

const AdminUsersPanel = () => {
  const [users, setUsers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [mode, setMode] = useState('user'); // 'user' | 'account'

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [numeroCuenta, setNumeroCuenta] = useState('');
  const [sectorZona, setSectorZona] = useState('');
  const [password, setPassword] = useState('');
  const [accountOnly, setAccountOnly] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const loadData = useCallback(async () => {
    setLoadingUsers(true);
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      const [usersRes, accountsRes] = await Promise.all([
        fetch('/api/receipts/users', { headers }),
        fetch('/api/admin/accounts', { headers })
      ]);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        if (Array.isArray(usersData)) setUsers(usersData);
      }

      if (accountsRes.ok) {
        const accountsData = await accountsRes.json();
        if (Array.isArray(accountsData)) setAccounts(accountsData);
      }
    } catch {
      // Ignorar errores de red transitorios
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          nombreCompleto,
          numeroCuenta,
          sectorZona,
          password
        })
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'No se pudo crear el usuario.' });
        return;
      }

      setFeedback({
        type: 'success',
        text: `Usuario "${data.user?.nombre}" (${data.user?.cuenta}) creado con rol Usuario. Ya puede iniciar sesión.`
      });
      setNombreCompleto('');
      setNumeroCuenta('');
      setSectorZona('');
      setPassword('');
      await loadData();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al crear el usuario.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAuthorizeAccount = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ numeroCuenta: accountOnly })
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'No se pudo autorizar el número de cuenta.' });
        return;
      }

      setFeedback({
        type: 'success',
        text: `Cuenta ${data.account?.numero_cuenta} autorizada. El cliente ya puede registrarse en "Regístrate".`
      });
      setAccountOnly('');
      await loadData();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al autorizar la cuenta.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleUserStatus = async (user) => {
    if (!user?.id || togglingId === user.id) return;
    const isCurrentlyActive = user.activo !== false;
    const nextActive = !isCurrentlyActive;

    setTogglingId(user.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/users/${user.id}/status`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ activo: nextActive })
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'No se pudo cambiar el estado de la cuenta.' });
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, activo: data.user?.activo ?? nextActive } : u))
      );
      setFeedback({
        type: 'success',
        text: data.message || (nextActive ? 'Cuenta activada.' : 'Cuenta inactivada.')
      });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al cambiar el estado de la cuenta.' });
    } finally {
      setTogglingId(null);
    }
  };

  const availableAccounts = accounts.filter((a) => !a.utilizada);
  const filteredUsers = users.filter((u) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      String(u.nombre || '').toLowerCase().includes(q) ||
      String(u.cuenta || '').toLowerCase().includes(q) ||
      String(u.zona || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="gestion-usuarios-layout">
      <div className="admin-users-card">
        <div className="admin-users-card-header">
          <div>
            <h3 className="admin-users-title">Alta de Cuentas y Usuarios (Rol Usuario)</h3>
            <p className="admin-users-subtitle">
              Crea un usuario completo listo para iniciar sesión o autoriza un número de cuenta para que el cliente se registre.
            </p>
          </div>
          <div className="admin-users-mode-switch">
            <button
              type="button"
              className={`mode-btn ${mode === 'user' ? 'active' : ''}`}
              onClick={() => { setMode('user'); setFeedback(null); }}
            >
              Crear Usuario
            </button>
            <button
              type="button"
              className={`mode-btn ${mode === 'account' ? 'active' : ''}`}
              onClick={() => { setMode('account'); setFeedback(null); }}
            >
              Autorizar Cuenta
            </button>
          </div>
        </div>

        {feedback && (
          <div className={`admin-users-feedback ${feedback.type}`}>
            {feedback.text}
          </div>
        )}

        {mode === 'user' ? (
          <form className="admin-users-form" onSubmit={handleCreateUser}>
            <div className="admin-users-grid">
              <div className="admin-users-field">
                <label htmlFor="admin-user-fullname">Nombre Completo *</label>
                <input
                  id="admin-user-fullname"
                  type="text"
                  placeholder="Ej. María López"
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  required
                />
              </div>
              <div className="admin-users-field">
                <label htmlFor="admin-user-account">Número de Cuenta *</label>
                <input
                  id="admin-user-account"
                  type="text"
                  placeholder="Ej. 1001-200300-400-5 o 12345678"
                  value={numeroCuenta}
                  onChange={(e) => setNumeroCuenta(e.target.value)}
                  maxLength={20}
                  required
                />
              </div>
              <div className="admin-users-field">
                <label htmlFor="admin-user-zone">Zona / Sector *</label>
                <input
                  id="admin-user-zone"
                  type="text"
                  placeholder="Ej. Sector Norte"
                  value={sectorZona}
                  onChange={(e) => setSectorZona(e.target.value)}
                  required
                />
              </div>
              <div className="admin-users-field">
                <label htmlFor="admin-user-password">Contraseña *</label>
                <input
                  id="admin-user-password"
                  type="password"
                  placeholder="Mín. 8 caracteres, Mayús, mín, núm y símbolo"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="admin-users-actions">
              <button type="submit" className="btn-create-user" disabled={submitting}>
                {submitting ? 'Guardando...' : 'Crear Usuario'}
              </button>
            </div>
          </form>
        ) : (
          <form className="admin-users-form" onSubmit={handleAuthorizeAccount}>
            <div className="admin-users-grid single-row">
              <div className="admin-users-field">
                <label htmlFor="admin-authorize-account">Número de Cuenta a Autorizar *</label>
                <input
                  id="admin-authorize-account"
                  type="text"
                  placeholder="14 dígitos (0000-000000-000-0) o 6 a 10 dígitos (12345678)"
                  value={accountOnly}
                  onChange={(e) => setAccountOnly(e.target.value)}
                  maxLength={20}
                  required
                />
              </div>
              <div className="admin-users-actions inline">
                <button type="submit" className="btn-create-user" disabled={submitting}>
                  {submitting ? 'Autorizando...' : 'Autorizar Número de Cuenta'}
                </button>
              </div>
            </div>
          </form>
        )}

        {availableAccounts.length > 0 && (
          <div className="available-accounts-box">
            <span className="available-accounts-label">
              Cuentas autorizadas disponibles para registro ({availableAccounts.length}):
            </span>
            <div className="available-accounts-chips">
              {availableAccounts.map((acc) => (
                <span key={acc.id_cuenta} className="account-chip">
                  {acc.numero_cuenta}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="users-table-toolbar">
        <h4 style={{ margin: 0, color: '#1e293b' }}>
          Usuarios Registrados ({filteredUsers.length})
        </h4>
        <input
          type="text"
          className="users-search-input"
          placeholder="Buscar por nombre, cuenta o zona..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="users-table-container">
        {loadingUsers ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
            Cargando usuarios...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
            No se encontraron usuarios registrados.
          </div>
        ) : (
          <table className="users-table">
            <thead>
              <tr>
                <th>Nombre Completo</th>
                <th>Número de Cuenta</th>
                <th>Zona Asignada</th>
                <th>Rol</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id || user.cuenta}>
                  <td className="user-name-cell">{user.nombre}</td>
                  <td className="user-account-cell">{user.cuenta}</td>
                  <td>{user.zona || 'Sin zona'}</td>
                  <td>
                    <span className={`user-role-badge ${(user.rol || '').toLowerCase().includes('admin') ? 'badge-admin' : 'badge-user'}`}>
                      {user.rol || 'Usuario'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`user-status-btn ${user.activo !== false ? 'active' : 'inactive'}`}
                      onClick={() => handleToggleUserStatus(user)}
                      disabled={togglingId === user.id}
                      title={user.activo !== false ? 'Clic para inactivar cuenta' : 'Clic para activar cuenta'}
                    >
                      <span className="status-dot"></span>
                      {togglingId === user.id
                        ? 'Actualizando...'
                        : user.activo !== false
                          ? 'Activo'
                          : 'Inactivo'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AdminUsersPanel;
