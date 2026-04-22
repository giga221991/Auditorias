import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'

const TITULOS = ['Dr.', 'Dra.', 'Lic.', 'Sr.', 'Sra.']

export default function DetalleAuditoria() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [auditoria, setAuditoria] = useState(null)
  const [informe, setInforme] = useState(null)
  const [editando, setEditando] = useState(false)
  const [camposEdit, setCamposEdit] = useState({})
  const [sql, setSql] = useState('')
  const [resultados, setResultados] = useState('')
  const [paso, setPaso] = useState('query') // query | generar | informe
  const [loading, setLoading] = useState(true)
  const [generando, setGenerando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [copiado, setCopiado] = useState('')

  useEffect(() => {
    Promise.all([
      axios.get(`/auditorias/${id}`),
      axios.get(`/auditorias/${id}/informe`).catch(() => null),
    ]).then(([a, i]) => {
      setAuditoria(a.data)
      setCamposEdit({
        numero_expediente: a.data.numero_expediente || '',
        caratula: a.data.caratula || '',
        titulo_solicitante: a.data.titulo_solicitante || 'Dr.',
        solicitante: a.data.solicitante || '',
        cargo_solicitante: a.data.cargo_solicitante || '',
        organismo_solicitante: a.data.organismo_solicitante || '',
      })
      if (i) {
        setInforme(i.data)
        setPaso('informe')
      }
    }).catch(() => setError('No se encontró la auditoría'))
      .finally(() => setLoading(false))
  }, [id])

  const handleGuardarDatos = async () => {
    setGuardando(true)
    setError(null)
    try {
      const res = await axios.patch(`/auditorias/${id}`, camposEdit)
      setAuditoria(res.data)
      setEditando(false)
    } catch {
      setError('No se pudieron guardar los cambios')
    } finally {
      setGuardando(false)
    }
  }

  const handleCargarQuery = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      await axios.post(`/auditorias/${id}/query`, { sql_code: sql, resultados_raw: resultados })
      setPaso('generar')
    } catch {
      setError('Error al guardar el SQL y los resultados')
    }
  }

  const handleGenerar = async () => {
    setGenerando(true)
    setError(null)
    try {
      const res = await axios.post(`/auditorias/${id}/generar`)
      setInforme(res.data)
      setPaso('informe')
    } catch (e) {
      setError(e.response?.data?.detail || 'Error al generar el informe')
    } finally {
      setGenerando(false)
    }
  }

  const copiar = (texto, key) => {
    navigator.clipboard.writeText(texto)
    setCopiado(key)
    setTimeout(() => setCopiado(''), 2000)
  }

  if (loading) return <p style={{ marginTop: '2rem', color: '#666' }}>Cargando...</p>
  if (error && !auditoria) return <p style={{ color: '#c62828', marginTop: '2rem' }}>{error}</p>

  return (
    <div>
      {/* Encabezado */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <button onClick={() => navigate('/')} style={btnBack}>← Volver</button>
        <h1 style={{ fontSize: '1.3rem', fontWeight: 700 }}>
          {auditoria?.numero_expediente || `Auditoría #${id}`}
        </h1>
        <span style={{ ...estadoBadge, ...(auditoria?.estado === 'finalizada' ? badgeFin : badgeProc) }}>
          {auditoria?.estado === 'finalizada' ? 'Finalizada' : 'En proceso'}
        </span>
      </div>

      {/* Datos del pedido */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={sectionTitle}>Datos del pedido</h2>
          {!editando
            ? <button onClick={() => setEditando(true)} style={btnSecundario}>Editar datos</button>
            : <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button onClick={handleGuardarDatos} disabled={guardando} style={btnPrimary}>
                  {guardando ? 'Guardando...' : 'Guardar'}
                </button>
                <button onClick={() => setEditando(false)} style={btnSecundario}>Cancelar</button>
              </div>
          }
        </div>

        {!editando ? (
          <div style={gridDatos}>
            <Dato label="Expediente" valor={auditoria?.numero_expediente} />
            <Dato label="Carátula" valor={auditoria?.caratula} />
            <Dato label="Título" valor={auditoria?.titulo_solicitante} />
            <Dato label="Solicitante" valor={auditoria?.solicitante} />
            <Dato label="Cargo" valor={auditoria?.cargo_solicitante} />
            <Dato label="Organismo" valor={auditoria?.organismo_solicitante} />
          </div>
        ) : (
          <div style={gridDatos}>
            <Campo label="Expediente" value={camposEdit.numero_expediente}
              onChange={v => setCamposEdit(p => ({ ...p, numero_expediente: v }))} />
            <Campo label="Carátula" value={camposEdit.caratula}
              onChange={v => setCamposEdit(p => ({ ...p, caratula: v }))} />
            <div>
              <label style={labelStyle}>Título</label>
              <select value={camposEdit.titulo_solicitante}
                onChange={e => setCamposEdit(p => ({ ...p, titulo_solicitante: e.target.value }))}
                style={{ ...inputStyle, width: '100%' }}>
                {TITULOS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <Campo label="Nombre del solicitante" value={camposEdit.solicitante}
              onChange={v => setCamposEdit(p => ({ ...p, solicitante: v }))} />
            <Campo label="Cargo" value={camposEdit.cargo_solicitante}
              onChange={v => setCamposEdit(p => ({ ...p, cargo_solicitante: v }))} />
            <Campo label="Organismo" value={camposEdit.organismo_solicitante}
              onChange={v => setCamposEdit(p => ({ ...p, organismo_solicitante: v }))} />
          </div>
        )}

        {error && editando && <p style={errStyle}>{error}</p>}

        <details style={{ marginTop: '1rem' }}>
          <summary style={{ cursor: 'pointer', color: '#3949ab', fontSize: '0.85rem', fontWeight: 600 }}>
            Ver pedido original
          </summary>
          <pre style={preStyle}>{auditoria?.pedido_raw}</pre>
        </details>
      </div>

      {/* Paso: cargar SQL */}
      {(paso === 'query' || paso === 'generar') && (
        <div style={cardStyle}>
          <h2 style={sectionTitle}>SQL y resultados</h2>
          <form onSubmit={handleCargarQuery}>
            <label style={labelStyle}>Código SQL ejecutado</label>
            <textarea value={sql} onChange={e => setSql(e.target.value)} rows={8} style={textareaStyle}
              placeholder="SELECT * FROM Causas WHERE Caratula LIKE '%rivas miriam%'&#10;SELECT * FROM Tramites WHERE IdCausa = 1833208..." required />

            <label style={{ ...labelStyle, marginTop: '1rem' }}>
              Resultados (pegá el grid de MySQL — separados por tab)
            </label>
            <textarea value={resultados} onChange={e => setResultados(e.target.value)} rows={8} style={textareaStyle}
              placeholder={'IdTramitesAudit\tIdTramite\tFechaAlta\tEstado\tUsuario NT\n64991980\t28048607\t2025-09-04\tFirmado\tDO\\CCASTANO\n...'} required />

            {error && paso === 'query' && <p style={errStyle}>{error}</p>}

            {paso === 'query' && (
              <button type="submit" style={{ ...btnPrimary, marginTop: '1rem' }}>
                Guardar SQL y resultados →
              </button>
            )}
          </form>

          {paso === 'generar' && (
            <div style={{ marginTop: '1.5rem', borderTop: '1px solid #e8eaf6', paddingTop: '1.5rem' }}>
              <p style={{ color: '#388e3c', marginBottom: '1rem', fontSize: '0.9rem', fontWeight: 500 }}>
                ✓ SQL y resultados guardados.
              </p>
              {error && <p style={errStyle}>{error}</p>}
              <button onClick={handleGenerar} disabled={generando} style={btnGenerar}>
                {generando ? 'Generando informe...' : '✨ Generar informe'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Informe generado */}
      {paso === 'informe' && informe && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={sectionTitle}>Informe generado</h2>
            <button onClick={() => copiar(informe.cuerpo_texto, 'cuerpo')} style={btnCopiar}>
              {copiado === 'cuerpo' ? '✓ Copiado' : '📋 Copiar texto'}
            </button>
          </div>
          <pre style={preInformeStyle}>{informe.cuerpo_texto}</pre>

          {informe.anexo_data?.tablas?.length > 0 && (
            <div style={{ marginTop: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h3 style={{ fontWeight: 700, color: '#1a237e', fontSize: '1rem' }}>ANEXO</h3>
              </div>
              {informe.anexo_data.tablas.map((tabla, i) => (
                <div key={i} style={{ marginBottom: '2rem' }}>
                  <p style={{ fontWeight: 600, marginBottom: '0.75rem', fontSize: '0.88rem', color: '#333', lineHeight: 1.5 }}>
                    {tabla.titulo}
                  </p>
                  <AnexoTable headers={tabla.headers} rows={tabla.rows} />
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: '1.5rem', borderTop: '1px solid #e8eaf6', paddingTop: '1rem', display: 'flex', gap: '1rem' }}>
            <button onClick={() => { setPaso('query'); setSql(''); setResultados('') }} style={btnSecundario}>
              Regenerar con nuevo SQL
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Dato({ label, valor }) {
  return (
    <div>
      <span style={{ fontSize: '0.75rem', color: '#7986cb', fontWeight: 600, display: 'block', marginBottom: 2 }}>{label}</span>
      <span style={{ fontSize: '0.9rem' }}>{valor || '—'}</span>
    </div>
  )
}

function Campo({ label, value, onChange }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input value={value} onChange={e => onChange(e.target.value)} style={{ ...inputStyle, width: '100%' }} />
    </div>
  )
}

function AnexoTable({ headers, rows }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', border: '1px solid #c5cae9' }}>
        <thead>
          <tr style={{ background: '#e8eaf6' }}>
            {headers.map(h => (
              <th key={h} style={{ padding: '7px 10px', textAlign: 'left', fontWeight: 600, color: '#3949ab', borderBottom: '2px solid #c5cae9' }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ background: i % 2 ? '#fafafa' : '#fff' }}>
              {headers.map(h => (
                <td key={h} style={{ padding: '6px 10px', borderBottom: '1px solid #eee' }}>{row[h] ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Estilos
const cardStyle = { background: '#fff', borderRadius: 8, padding: '1.5rem', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', marginBottom: '1.5rem' }
const sectionTitle = { fontSize: '1rem', fontWeight: 700, color: '#1a237e', margin: 0 }
const gridDatos = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem 2rem' }
const labelStyle = { display: 'block', fontWeight: 600, marginBottom: '0.3rem', color: '#1a237e', fontSize: '0.82rem' }
const inputStyle = { padding: '6px 9px', border: '1px solid #c5cae9', borderRadius: 5, fontFamily: 'inherit', fontSize: '0.88rem' }
const textareaStyle = { width: '100%', padding: '8px', border: '1px solid #c5cae9', borderRadius: 6, fontFamily: 'monospace', fontSize: '0.82rem', resize: 'vertical', lineHeight: 1.5 }
const preStyle = { background: '#f5f5f5', padding: '1rem', borderRadius: 6, fontSize: '0.8rem', whiteSpace: 'pre-wrap', marginTop: '0.75rem' }
const preInformeStyle = { ...preStyle, fontSize: '0.88rem', lineHeight: 1.8, background: '#fafafa', border: '1px solid #e8eaf6' }
const btnPrimary = { background: '#1a237e', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 18px', cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem' }
const btnSecundario = { background: '#fff', color: '#1a237e', border: '1px solid #c5cae9', borderRadius: 6, padding: '7px 16px', cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem' }
const btnGenerar = { ...btnPrimary, background: '#2e7d32', padding: '10px 28px', fontSize: '0.95rem' }
const btnCopiar = { background: '#e8eaf6', color: '#1a237e', border: 'none', borderRadius: 6, padding: '6px 14px', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem' }
const btnBack = { background: 'transparent', border: '1px solid #c5cae9', borderRadius: 6, padding: '5px 12px', cursor: 'pointer', fontSize: '0.85rem', color: '#555' }
const errStyle = { color: '#c62828', fontSize: '0.88rem', margin: '0.5rem 0' }
const estadoBadge = { padding: '3px 12px', borderRadius: 12, fontSize: '0.8rem', fontWeight: 600 }
const badgeProc = { background: '#fff3e0', color: '#e65100' }
const badgeFin = { background: '#e8f5e9', color: '#2e7d32' }
