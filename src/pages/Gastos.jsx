import { useState } from 'react'

const hoy = () => new Date().toISOString().slice(0, 10)

function fmt(n) {
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
}

function FormFijo({ onAdd }) {
  const [form, setForm] = useState({ nombre: '', monto: '' })

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const monto = parseFloat(form.monto)
    if (!form.nombre.trim() || !monto || monto <= 0) return
    onAdd({ id: Date.now(), nombre: form.nombre.trim(), monto })
    setForm({ nombre: '', monto: '' })
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <h2>Agregar gasto fijo</h2>
      <div className="form-row">
        <div className="field" style={{ gridColumn: 'span 2' }}>
          <label>Nombre</label>
          <input
            type="text"
            name="nombre"
            placeholder="Ej: Alquiler, Sueldos, Servicios..."
            value={form.nombre}
            onChange={handleChange}
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label>Monto mensual ($)</label>
          <input
            type="number"
            name="monto"
            placeholder="0"
            min="0"
            step="any"
            value={form.monto}
            onChange={handleChange}
          />
        </div>
      </div>
      <div className="form-actions">
        <button type="submit" className="btn btn-primary">+ Agregar</button>
      </div>
    </form>
  )
}

function FormVariable({ onAdd }) {
  const [form, setForm] = useState({ nombre: '', monto: '', fecha: hoy() })

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const monto = parseFloat(form.monto)
    if (!form.nombre.trim() || !monto || monto <= 0) return
    onAdd({ id: Date.now(), nombre: form.nombre.trim(), monto, fecha: form.fecha })
    setForm(f => ({ nombre: '', monto: '', fecha: f.fecha }))
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <h2>Agregar gasto variable</h2>
      <div className="form-row">
        <div className="field">
          <label>Fecha</label>
          <input type="date" name="fecha" value={form.fecha} onChange={handleChange} />
        </div>
        <div className="field" style={{ gridColumn: 'span 2' }}>
          <label>Nombre</label>
          <input
            type="text"
            name="nombre"
            placeholder="Ej: Publicidad, Embalaje, Flete..."
            value={form.nombre}
            onChange={handleChange}
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label>Monto ($)</label>
          <input
            type="number"
            name="monto"
            placeholder="0"
            min="0"
            step="any"
            value={form.monto}
            onChange={handleChange}
          />
        </div>
      </div>
      <div className="form-actions">
        <button type="submit" className="btn btn-primary">+ Agregar</button>
      </div>
    </form>
  )
}

export default function Gastos({ gastosF, setGastosF, gastosV, setGastosV }) {
  const [tab, setTab] = useState('fijos')

  const totalF = gastosF.reduce((s, g) => s + g.monto, 0)
  const totalV = gastosV.reduce((s, g) => s + g.monto, 0)

  function addFijo(g)     { setGastosF([...gastosF, g]) }
  function delFijo(id)    { setGastosF(gastosF.filter(g => g.id !== id)) }
  function addVariable(g) { setGastosV([...gastosV, g].sort((a, b) => b.fecha.localeCompare(a.fecha))) }
  function delVariable(id){ setGastosV(gastosV.filter(g => g.id !== id)) }

  return (
    <div>
      <div className="page-header">
        <h1>Gastos</h1>
        <p>Registrá tus gastos fijos mensuales y los gastos variables del período</p>
      </div>

      <div className="tabs">
        <button className={`tab-btn${tab === 'fijos' ? ' active' : ''}`} onClick={() => setTab('fijos')}>
          Fijos {totalF > 0 && <span style={{ fontSize: 11, color: tab === 'fijos' ? '#4f46e5' : '#94a3b8' }}>({fmt(totalF)})</span>}
        </button>
        <button className={`tab-btn${tab === 'variables' ? ' active' : ''}`} onClick={() => setTab('variables')}>
          Variables {totalV > 0 && <span style={{ fontSize: 11, color: tab === 'variables' ? '#4f46e5' : '#94a3b8' }}>({fmt(totalV)})</span>}
        </button>
      </div>

      {tab === 'fijos' && (
        <>
          <FormFijo onAdd={addFijo} />
          <div className="data-card">
            <div className="data-card-header">
              <h2>Gastos fijos</h2>
              <span>{gastosF.length} {gastosF.length === 1 ? 'ítem' : 'ítems'}</span>
            </div>
            {gastosF.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">🏢</div>
                <p>Sin gastos fijos registrados</p>
              </div>
            ) : (
              <>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th className="right">Monto mensual</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {gastosF.map(g => (
                      <tr key={g.id}>
                        <td className="desc">{g.nombre}</td>
                        <td className="right" style={{ fontWeight: 600, color: '#dc2626' }}>{fmt(g.monto)}</td>
                        <td className="right">
                          <button className="btn btn-danger" onClick={() => delFijo(g.id)}>✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="totals-footer">
                  <div className="tf-item">
                    <span className="tf-label">Total fijos</span>
                    <span className="tf-value red">{fmt(totalF)}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}

      {tab === 'variables' && (
        <>
          <FormVariable onAdd={addVariable} />
          <div className="data-card">
            <div className="data-card-header">
              <h2>Gastos variables</h2>
              <span>{gastosV.length} {gastosV.length === 1 ? 'ítem' : 'ítems'}</span>
            </div>
            {gastosV.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">📦</div>
                <p>Sin gastos variables registrados</p>
              </div>
            ) : (
              <>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Nombre</th>
                      <th className="right">Monto</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {gastosV.map(g => (
                      <tr key={g.id}>
                        <td style={{ color: '#94a3b8', fontSize: 13 }}>{g.fecha}</td>
                        <td className="desc">{g.nombre}</td>
                        <td className="right" style={{ fontWeight: 600, color: '#dc2626' }}>{fmt(g.monto)}</td>
                        <td className="right">
                          <button className="btn btn-danger" onClick={() => delVariable(g.id)}>✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="totals-footer">
                  <div className="tf-item">
                    <span className="tf-label">Total variables</span>
                    <span className="tf-value red">{fmt(totalV)}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
