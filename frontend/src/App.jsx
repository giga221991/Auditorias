import { Routes, Route, Link, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import NuevaAuditoria from './pages/NuevaAuditoria'
import DetalleAuditoria from './pages/DetalleAuditoria'

const navStyle = {
  background: '#1a237e',
  color: '#fff',
  padding: '0 2rem',
  display: 'flex',
  alignItems: 'center',
  gap: '2rem',
  height: '56px',
  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
}

const linkStyle = { color: '#fff', fontWeight: 500, opacity: 0.85, fontSize: '0.95rem' }
const activeStyle = { ...linkStyle, opacity: 1, borderBottom: '2px solid #90caf9', paddingBottom: '2px' }

export default function App() {
  const { pathname } = useLocation()
  return (
    <>
      <nav style={navStyle}>
        <span style={{ fontWeight: 700, fontSize: '1rem', marginRight: '1rem' }}>
          ⚖️ Sistema de Auditorías
        </span>
        <Link to="/" style={pathname === '/' ? activeStyle : linkStyle}>Inicio</Link>
        <Link to="/nueva" style={pathname === '/nueva' ? activeStyle : linkStyle}>Nueva Auditoría</Link>
      </nav>
      <main style={{ maxWidth: 900, margin: '2rem auto', padding: '0 1rem' }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/nueva" element={<NuevaAuditoria />} />
          <Route path="/auditoria/:id" element={<DetalleAuditoria />} />
        </Routes>
      </main>
    </>
  )
}
