import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';

// Limpiar cualquier ruta escrita manualmente en la barra de direcciones para iniciar siempre en la raíz
if (
  window.location.pathname !== '/' ||
  window.location.search !== '' ||
  window.location.hash !== ''
) {
  window.history.replaceState(null, '', '/');
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MemoryRouter initialEntries={['/Inicio']}>
      <App />
    </MemoryRouter>
  </StrictMode>
);
