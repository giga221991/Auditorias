import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

const badge = {
  en_proceso: { bg: '#fff3e0', color: '#e65100', label: 'En proceso' },
  finalizada: { bg: '#e8f5e9', color: '#2e7d32', label: 'Finalizada' },
}

export default function Home() {
  const [auditorias, setAuditorias] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    axios.get('/auditorias/')
      .then(r => setAuditorias(r.data))
      .catch(() => setError('No se pudo conectar con el servidor'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p style={{ marginTop: '2rem', color: '#666' }}>Cargando auditorías...</p>
  if (error) return <p style={{ marginTop: '2rem', color: '#c62828' }}>{error}</p>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Auditorías</h1>
        <Link to="/nueva">
          <button style={btnStyle}>+ Nueva auditoría</button>
        </Link>
      </div>

      {auditorias.length === 0 ? (
        <div style={emptyStyle}>
          <p>No hay auditorías todavía.</p>
          <Link to="/nueva"><button style={btnStyle}>Crear primera auditoría</button></Link>
        </div>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr style={{ background: '#e8eaf6' }}>
              <th style={th}>Expediente</th>
              <th style={th}>Carátula</th>
              <th style={th}>Solicitante</th>
              <th style={th}>Fecha</th>
              <th style={th}>Estado</th>
              <th style={th}></th>
            </tr>
          </thead>
          <tbody>
            {auditorias.map(a => {
              const b = badge[a.estado] || badge.en_proceso
              return (
                <tr key={a.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={td}>{a.numero_expediente || '—'}</td>
                  <td style={{ ...td, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {a.caratula || '—'}
                  </td>
                  <td style={td}>{a.solicitante || '—'}</td>
                  <td style={td}>{new Date(a.created_at).toLocaleDateString('es-AR')}</td>
                  <td style={td}>
                    <span style={{ background: b.bg, color: b.color, padding: '2px 10px', borderRadius: 12, fontSize: '0.8rem', fontWeight: 600 }}>
                      {b.label}
                    </span>
                  </td>
                  <td style={td}>
                    <Link to={`/auditoria/${a.id}`}>
                      <button style={btnSmall}>Ver</button>
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}

const btnStyle = { background: '#1a237e', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 18px', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem' }
const btnSmall = { ...btnStyle, padding: '4px 12px', fontSize: '0.82rem' }
const tableStyle = { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 8, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }
const th = { padding: '10px 14px', textAlign: 'left', fontWeight: 600, fontSize: '0.85rem', color: '#3949ab' }
const td = { padding: '10px 14px', fontSize: '0.9rem' }
const emptyStyle = { background: '#fff', borderRadius: 8, padding: '3rem', textAlign: 'center', color: '#666', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }
