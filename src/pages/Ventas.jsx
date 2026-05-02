import { useState } from 'react'

const hoy = () => new Date().toISOString().slice(0, 10)

const empty = { fecha: hoy(), descripcion: '', ingreso: '', costo: '' }

function fmt(n) {
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
}

function pct(ingreso, costo) {
  if (!ingreso || ingreso === 0) return null
  return (((ingreso - costo) / ingreso) * 100).toFixed(1)
}

export default function Ventas({ ventas, setVentas }) {
  const [form, setForm] = useState(empty)

  const ingreso = parseFloat(form.ingreso) || 0
  const costo   = parseFloat(form.costo)   || 0
  const margen  = ingreso - costo
  const margenPct = pct(ingreso, costo)

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  function handleAdd(e) {
    e.preventDefault()
    if (!form.descripcion.trim() || ingreso <= 0) return
    const nueva = {
      id: Date.now(),
      fecha: form.fecha,
      descripcion: form.descripcion.trim(),
      ingreso,
      costo,
    }
    setVentas([...ventas, nueva].sort((a, b) => b.fecha.localeCompare(a.fecha)))
    setForm({ ...empty, fecha: form.fecha })
  }

  function handleDelete(id) {
    setVentas(ventas.filter(v => v.id !== id))
  }

  const totalIngreso = ventas.reduce((s, v) => s + v.ingreso, 0)
  const totalCosto   = ventas.reduce((s, v) => s + v.costo, 0)
  const totalMargen  = totalIngreso - totalCosto
  const totalPct     = pct(totalIngreso, totalCosto)

  const margenColor = margenPct !== null
    ? parseFloat(margenPct) >= 30 ? 'green' : parseFloat(margenPct) >= 10 ? 'amber' : 'red'
    : ''

  return (
    <div>
      <div className="page-header">
        <h1>Ventas diarias</h1>
        <p>Registrá cada venta con su costo para calcular el margen</p>
      </div>

      <form className="form-card" onSubmit={handleAdd}>
        <h2>Nueva venta</h2>
        <div className="form-row">
          <div className="field">
            <label>Fecha</label>
            <input type="date" name="fecha" value={form.fecha} onChange={handleChange} />
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>Descripción</label>
            <input
              type="text"
              name="descripcion"
              placeholder="Ej: Venta mostrador, Pedido online..."
              value={form.descripcion}
              onChange={handleChange}
              autoComplete="off"
            />
          </div>
        </div>
        <div className="form-row">
          <div className="field">
            <label>Ingreso ($)</label>
            <input
              type="number"
              name="ingreso"
              placeholder="0"
              min="0"
              step="any"
              value={form.ingreso}
              onChange={handleChange}
            />
          </div>
          <div className="field">
            <label>Costo ($)</label>
            <input
              type="number"
              name="costo"
              placeholder="0"
              min="0"
              step="any"
              value={form.costo}
              onChange={handleChange}
            />
          </div>
          <div className="field">
            <label>Margen</label>
            <input type="text" readOnly value={ingreso > 0 ? fmt(margen) : '—'} style={{ background: '#f8fafc', color: '#64748b' }} />
            {margenPct !== null && (
              <span className={`hint ${parseFloat(margenPct) >= 0 ? 'green' : 'red'}`}>
                {margenPct}% sobre precio
              </span>
            )}
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">+ Agregar venta</button>
        </div>
      </form>

      <div className="data-card">
        <div className="data-card-header">
          <h2>Historial</h2>
          <span>{ventas.length} {ventas.length === 1 ? 'venta' : 'ventas'}</span>
        </div>

        {ventas.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">💸</div>
            <p>Aún no hay ventas registradas</p>
          </div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Descripción</th>
                  <th className="right">Ingreso</th>
                  <th className="right">Costo</th>
                  <th className="right">Margen $</th>
                  <th className="right">Margen %</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {ventas.map(v => {
                  const mg  = v.ingreso - v.costo
                  const mgp = pct(v.ingreso, v.costo)
                  const col = mgp !== null
                    ? parseFloat(mgp) >= 30 ? 'badge-green' : parseFloat(mgp) >= 10 ? 'badge-amber' : 'badge-red'
                    : 'badge-amber'
                  return (
                    <tr key={v.id}>
                      <td style={{ color: '#94a3b8', fontSize: 13 }}>{v.fecha}</td>
                      <td className="desc">{v.descripcion}</td>
                      <td className="right" style={{ fontWeight: 600 }}>{fmt(v.ingreso)}</td>
                      <td className="right" style={{ color: '#94a3b8' }}>{fmt(v.costo)}</td>
                      <td className="right" style={{ color: mg >= 0 ? '#059669' : '#dc2626', fontWeight: 600 }}>{fmt(mg)}</td>
                      <td className="right">
                        {mgp !== null && <span className={`badge ${col}`}>{mgp}%</span>}
                      </td>
                      <td className="right">
                        <button className="btn btn-danger" onClick={() => handleDelete(v.id)}>✕</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="totals-footer">
              <div className="tf-item">
                <span className="tf-label">Total ingresos</span>
                <span className="tf-value">{fmt(totalIngreso)}</span>
              </div>
              <div className="tf-item">
                <span className="tf-label">Total costos</span>
                <span className="tf-value">{fmt(totalCosto)}</span>
              </div>
              <div className="tf-item">
                <span className="tf-label">Margen bruto</span>
                <span className={`tf-value ${totalMargen >= 0 ? 'green' : 'red'}`}>
                  {fmt(totalMargen)} {totalPct !== null ? `(${totalPct}%)` : ''}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
