import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function NuevaAuditoria() {
  const navigate = useNavigate()
  const [pedido, setPedido] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!pedido.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await axios.post('/auditorias/', { pedido_raw: pedido })
      navigate(`/auditoria/${res.data.id}`)
    } catch {
      setError('Error al crear la auditoría. Verificá que el servidor esté corriendo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>Nueva auditoría</h1>
      <div style={cardStyle}>
        <p style={{ color: '#555', marginBottom: '1rem', fontSize: '0.95rem' }}>
          Pegá el texto completo del oficio o pedido recibido. El sistema va a extraer automáticamente el expediente, carátula y solicitante.
        </p>
        <form onSubmit={handleSubmit}>
          <label style={labelStyle}>Texto del pedido (oficio recibido)</label>
          <textarea
            value={pedido}
            onChange={e => setPedido(e.target.value)}
            rows={14}
            style={textareaStyle}
            placeholder="Tengo el agrado de dirigirme a usted, en virtud del expediente administrativo nro. ..."
            required
          />
          {error && <p style={{ color: '#c62828', margin: '0.5rem 0', fontSize: '0.9rem' }}>{error}</p>}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button type="submit" disabled={loading} style={btnStyle}>
              {loading ? 'Creando...' : 'Crear auditoría →'}
            </button>
            <button type="button" onClick={() => navigate('/')} style={btnSecondary}>
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const cardStyle = { background: '#fff', borderRadius: 8, padding: '1.5rem', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }
const labelStyle = { display: 'block', fontWeight: 600, marginBottom: '0.5rem', color: '#1a237e', fontSize: '0.9rem' }
const textareaStyle = { width: '100%', padding: '10px', border: '1px solid #c5cae9', borderRadius: 6, fontFamily: 'inherit', fontSize: '0.9rem', resize: 'vertical', lineHeight: 1.6 }
const btnStyle = { background: '#1a237e', color: '#fff', border: 'none', borderRadius: 6, padding: '10px 24px', cursor: 'pointer', fontWeight: 600, fontSize: '0.95rem' }
const btnSecondary = { ...btnStyle, background: '#fff', color: '#1a237e', border: '1px solid #1a237e' }
