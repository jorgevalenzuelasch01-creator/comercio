import { useMemo } from 'react'

function fmt(n) {
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
}

function pct(num, den) {
  if (!den || den === 0) return 0
  return (num / den) * 100
}

export default function Inicio({ ventas, gastosF, gastosV }) {
  const stats = useMemo(() => {
    // ── Ventas ──
    const totalIngresos     = ventas.reduce((s, v) => s + v.ingreso, 0)
    const totalCostoVentas  = ventas.reduce((s, v) => s + v.costo, 0)
    const margenBruto       = totalIngresos - totalCostoVentas
    const margenBrutoPct    = pct(margenBruto, totalIngresos)

    // ── Gastos ──
    const totalGastosF = gastosF.reduce((s, g) => s + g.monto, 0)
    const totalGastosV = gastosV.reduce((s, g) => s + g.monto, 0)
    const totalGastos  = totalGastosF + totalGastosV

    // ── Resultado ──
    const resultado = margenBruto - totalGastos

    // ── Punto de equilibrio ──
    // PE = Gastos Fijos / Margen Bruto % → ingresos mínimos para cubrir los gastos fijos
    const puntoEquilibrio = margenBrutoPct > 0 ? totalGastosF / (margenBrutoPct / 100) : null
    // Cobertura actual respecto al PE
    const coberturaPct = puntoEquilibrio && puntoEquilibrio > 0
      ? Math.min((totalIngresos / puntoEquilibrio) * 100, 100)
      : 0

    // ── Proyección mensual ──
    const hoy         = new Date()
    const diasMes     = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate()
    const diaActual   = hoy.getDate()
    const diasConVentas = new Set(ventas.map(v => v.fecha)).size

    let ingresosProyectados = 0
    let resultadoProyectado = 0
    let proyeccionDisponible = false

    if (diasConVentas > 0 && totalIngresos > 0) {
      proyeccionDisponible = true
      const promedioDiario = totalIngresos / diasConVentas
      ingresosProyectados  = promedioDiario * diasMes
      const margenProyectado = ingresosProyectados * (margenBrutoPct / 100)
      resultadoProyectado  = margenProyectado - totalGastos
    }

    return {
      totalIngresos, totalCostoVentas, margenBruto, margenBrutoPct,
      totalGastosF, totalGastosV, totalGastos,
      resultado, puntoEquilibrio, coberturaPct,
      ingresosProyectados, resultadoProyectado,
      proyeccionDisponible, diasMes, diaActual, diasConVentas,
    }
  }, [ventas, gastosF, gastosV])

  const {
    totalIngresos, totalCostoVentas, margenBruto, margenBrutoPct,
    totalGastosF, totalGastosV, totalGastos,
    resultado, puntoEquilibrio, coberturaPct,
    ingresosProyectados, resultadoProyectado,
    proyeccionDisponible, diasMes, diaActual, diasConVentas,
  } = stats

  const resultadoClass = resultado > 0 ? 'positive' : resultado < 0 ? 'negative' : 'neutral'

  // Break-even bar state
  const beState = !puntoEquilibrio ? 'exact'
    : totalIngresos >= puntoEquilibrio ? 'above' : 'below'

  const mesNombre = new Date().toLocaleString('es-AR', { month: 'long', year: 'numeric' })

  return (
    <div>
      <div className="page-header">
        <h1>Resumen del mes</h1>
        <p style={{ textTransform: 'capitalize' }}>{mesNombre} · {diaActual} de {diasMes} días</p>
      </div>

      {/* KPIs principales */}
      <div className="kpi-grid">
        <div className="kpi-card indigo">
          <div className="label">Ingresos</div>
          <div className="value">{fmt(totalIngresos)}</div>
          <div className="sub">{ventas.length} ventas registradas</div>
        </div>
        <div className="kpi-card">
          <div className="label">Costo de ventas</div>
          <div className="value">{fmt(totalCostoVentas)}</div>
          <div className="sub">&nbsp;</div>
        </div>
        <div className={`kpi-card ${margenBruto >= 0 ? 'green' : 'red'}`}>
          <div className="label">Margen bruto</div>
          <div className="value">{fmt(margenBruto)}</div>
          <div className="sub">{margenBrutoPct.toFixed(1)}% sobre ventas</div>
        </div>
        <div className="kpi-card red">
          <div className="label">Total gastos</div>
          <div className="value">{fmt(totalGastos)}</div>
          <div className="sub">Fijos {fmt(totalGastosF)} · Var. {fmt(totalGastosV)}</div>
        </div>
      </div>

      {/* Resultado */}
      <div className={`result-card ${resultadoClass}`}>
        <div className="rc-label">Resultado estimado del mes</div>
        <div className="rc-value">
          {resultado > 0 ? '+' : ''}{fmt(resultado)}
        </div>
        <div className="rc-sub">
          {resultado > 0
            ? `Ganancia neta después de cubrir todos los gastos`
            : resultado < 0
            ? `Pérdida — necesitás ${fmt(Math.abs(resultado))} más de margen para equilibrar`
            : `En punto de equilibrio exacto`}
        </div>
      </div>

      {/* Punto de equilibrio */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="be-section" style={{ marginBottom: 0 }}>
          <div className="be-header">
            <h3>Punto de equilibrio</h3>
            <span>
              {puntoEquilibrio
                ? `Necesitás vender ${fmt(puntoEquilibrio)} para cubrir gastos fijos`
                : 'Sin datos suficientes'}
            </span>
          </div>

          {puntoEquilibrio ? (
            <>
              <div className="be-bar-track">
                <div
                  className={`be-bar-fill ${beState}`}
                  style={{ width: `${coberturaPct}%` }}
                />
              </div>
              <div className="be-labels">
                <span>$0</span>
                <span style={{ fontWeight: 600, color: beState === 'above' ? '#059669' : '#ef4444' }}>
                  {beState === 'above'
                    ? `✓ Superás el PE por ${fmt(totalIngresos - puntoEquilibrio)}`
                    : `Faltan ${fmt(puntoEquilibrio - totalIngresos)} para el PE`}
                </span>
                <span>{fmt(puntoEquilibrio)}</span>
              </div>
            </>
          ) : (
            <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 8 }}>
              Registrá ventas y gastos fijos para ver el punto de equilibrio
            </p>
          )}
        </div>
      </div>

      {/* Proyección */}
      {proyeccionDisponible && (
        <div className={`proj-card ${resultadoProyectado > 0 ? 'pos' : resultadoProyectado < 0 ? 'neg' : 'neu'}`} style={{ marginBottom: 20 }}>
          <div>
            <div className="pj-label">Proyección al cierre del mes</div>
            <div className="pj-sub">
              Basada en {diasConVentas} día{diasConVentas !== 1 ? 's' : ''} con ventas ·
              Promedio {fmt(totalIngresos / diasConVentas)}/día ·
              Ingresos estimados {fmt(ingresosProyectados)}
            </div>
          </div>
          <div className="pj-value">
            {resultadoProyectado > 0 ? '+' : ''}{fmt(resultadoProyectado)}
          </div>
        </div>
      )}

      {/* Desglose */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 14 }}>Desglose</div>
        <table className="summary-table">
          <tbody>
            <tr>
              <td>Ingresos totales</td>
              <td>{fmt(totalIngresos)}</td>
            </tr>
            <tr>
              <td style={{ paddingLeft: 12, color: '#94a3b8' }}>− Costo de ventas</td>
              <td style={{ color: '#94a3b8' }}>{fmt(totalCostoVentas)}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600 }}>= Margen bruto ({margenBrutoPct.toFixed(1)}%)</td>
              <td style={{ color: margenBruto >= 0 ? '#059669' : '#dc2626', fontWeight: 600 }}>{fmt(margenBruto)}</td>
            </tr>
            <tr style={{ height: 8 }}><td colSpan={2}></td></tr>
            <tr>
              <td style={{ paddingLeft: 12, color: '#94a3b8' }}>− Gastos fijos</td>
              <td style={{ color: '#94a3b8' }}>{fmt(totalGastosF)}</td>
            </tr>
            <tr>
              <td style={{ paddingLeft: 12, color: '#94a3b8' }}>− Gastos variables</td>
              <td style={{ color: '#94a3b8' }}>{fmt(totalGastosV)}</td>
            </tr>
            <tr className={`divider ${resultado >= 0 ? 'positive' : 'negative'}`}>
              <td>= Resultado neto</td>
              <td>{resultado > 0 ? '+' : ''}{fmt(resultado)}</td>
            </tr>
          </tbody>
        </table>

        {ventas.length === 0 && gastosF.length === 0 && gastosV.length === 0 && (
          <div className="empty" style={{ paddingTop: 32 }}>
            <div className="empty-icon">📊</div>
            <p>Empezá cargando tus ventas y gastos para ver el resumen aquí</p>
          </div>
        )}
      </div>
    </div>
  )
}
