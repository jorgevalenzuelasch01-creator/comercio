import { useState, useEffect } from "react";

const fmt = (n) => "$" + Number(n || 0).toLocaleString("es-AR", { maximumFractionDigits: 0 });

const MESES_ES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function mesHoy() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function labelMes(clave) {
  if (!clave) return "";
  const [y, m] = clave.split("-");
  return `${MESES_ES[parseInt(m) - 1]} ${y}`;
}

function leer(clave, defecto) {
  try {
    const v = localStorage.getItem(clave);
    return v !== null ? JSON.parse(v) : defecto;
  } catch { return defecto; }
}

function guardar(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch {}
}

// Migración de claves viejas (sin mes) a claves nuevas (con mes)
(function migrar() {
  const hoy = mesHoy();
  ["ventas", "gastosFijos", "gastosVariables"].forEach(key => {
    const viejo = localStorage.getItem(`comercio_${key}`);
    if (viejo !== null) {
      if (!localStorage.getItem(`comercio_${hoy}_${key}`)) {
        localStorage.setItem(`comercio_${hoy}_${key}`, viejo);
      }
      localStorage.removeItem(`comercio_${key}`);
    }
  });
  // Si había datos viejos, registrar el mes actual en la lista
  if (localStorage.getItem(`comercio_${hoy}_ventas`)) {
    const meses = leer("comercio_meses", []);
    if (!meses.includes(hoy)) {
      guardar("comercio_meses", [...meses, hoy]);
    }
  }
})();

const inp = {
  width: "100%", boxSizing: "border-box",
  background: "#f7f3ee", border: "1px solid #d8d0c0",
  borderRadius: 10, padding: "11px 14px",
  fontSize: 14, outline: "none",
  fontFamily: "Georgia, serif", color: "#1a1410",
};

const btnGold = {
  width: "100%", marginTop: 12,
  background: "#c8a96e", border: "none",
  borderRadius: 10, color: "#1a1410",
  fontWeight: 800, fontSize: 14,
  padding: 13, cursor: "pointer",
  fontFamily: "Georgia, serif",
};

const card = {
  background: "#fff", borderRadius: 14,
  border: "1px solid #e8e0d0", padding: 16,
};

const TABS = [
  { id: "inicio", icon: "🏠", label: "Inicio" },
  { id: "ventas", icon: "💰", label: "Ventas" },
  { id: "gastos", icon: "📋", label: "Gastos" },
  { id: "meses", icon: "📅", label: "Meses" },
  { id: "config", icon: "⚙️", label: "Config" },
];

export default function App() {
  const HOY = mesHoy();

  const [tab, setTab] = useState("inicio");
  const [margen, setMargen] = useState(() => leer("comercio_margen", 40));
  const [margenTemp, setMargenTemp] = useState(() => String(leer("comercio_margen", 40)));
  const [nombreNegocio, setNombreNegocio] = useState(() => leer("comercio_nombre", "Mi Tienda"));
  const [configurado, setConfigurado] = useState(() => leer("comercio_configurado", false));
  const [meses, setMeses] = useState(() => leer("comercio_meses", []));
  const [mostrarNuevoMes, setMostrarNuevoMes] = useState(false);

  const [ventas, setVentas] = useState(() => leer(`comercio_${HOY}_ventas`, []));
  const [gastosFijos, setGastosFijos] = useState(() => leer(`comercio_${HOY}_gastosFijos`, []));
  const [gastosVariables, setGastosVariables] = useState(() => leer(`comercio_${HOY}_gastosVariables`, []));

  const [ventaHoy, setVentaHoy] = useState("");
  const [nuevoFijo, setNuevoFijo] = useState({ nombre: "", monto: "" });
  const [nuevoVariable, setNuevoVariable] = useState({ nombre: "", monto: "" });
  const [editFijoId, setEditFijoId] = useState(null);
  const [mesDetalle, setMesDetalle] = useState(null);

  // Detectar mes nuevo al configurar por primera vez o al abrir la app
  useEffect(() => {
    if (!configurado) return;
    const mesesGuardados = leer("comercio_meses", []);
    if (!mesesGuardados.includes(HOY)) {
      if (mesesGuardados.length > 0) {
        setMostrarNuevoMes(true);
      } else {
        const nuevos = [HOY];
        setMeses(nuevos);
        guardar("comercio_meses", nuevos);
      }
    }
  }, [configurado]);

  useEffect(() => { guardar(`comercio_${HOY}_ventas`, ventas); }, [ventas]);
  useEffect(() => { guardar(`comercio_${HOY}_gastosFijos`, gastosFijos); }, [gastosFijos]);
  useEffect(() => { guardar(`comercio_${HOY}_gastosVariables`, gastosVariables); }, [gastosVariables]);
  useEffect(() => { guardar("comercio_margen", margen); }, [margen]);
  useEffect(() => { guardar("comercio_nombre", nombreNegocio); }, [nombreNegocio]);
  useEffect(() => { guardar("comercio_configurado", configurado); }, [configurado]);
  useEffect(() => { guardar("comercio_meses", meses); }, [meses]);

  useEffect(() => {
    const save = () => {
      guardar(`comercio_${HOY}_ventas`, ventas);
      guardar(`comercio_${HOY}_gastosFijos`, gastosFijos);
      guardar(`comercio_${HOY}_gastosVariables`, gastosVariables);
      guardar("comercio_margen", margen);
      guardar("comercio_nombre", nombreNegocio);
      guardar("comercio_configurado", configurado);
      guardar("comercio_meses", meses);
    };
    window.addEventListener("beforeunload", save);
    return () => window.removeEventListener("beforeunload", save);
  }, [ventas, gastosFijos, gastosVariables, margen, nombreNegocio, configurado, meses]);

  const calcQuedaste = (venta) => Math.round(venta - venta / (1 + margen / 100));
  const calcCosto = (venta) => Math.round(venta / (1 + margen / 100));
  const pctMercaderia = Math.round((1 / (1 + margen / 100)) * 100);
  const pctQuedaste = 100 - pctMercaderia;

  const totalVentas = ventas.reduce((a, v) => a + v.monto, 0);
  const totalQuedaste = calcQuedaste(totalVentas);
  const totalCostos = calcCosto(totalVentas);
  const totalFijos = gastosFijos.reduce((a, g) => a + g.monto, 0);
  const totalVariables = gastosVariables.reduce((a, g) => a + g.monto, 0);
  const totalGastos = totalFijos + totalVariables;
  const comoVasAQuedar = totalQuedaste - totalGastos;
  const pct = Math.min(100, Math.round((totalQuedaste / Math.max(totalGastos, 1)) * 100));

  const fechaHoy = () => {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  };

  const agregarVenta = () => {
    if (!ventaHoy || isNaN(ventaHoy)) return;
    setVentas([...ventas, { id: Date.now(), fecha: fechaHoy(), monto: Number(ventaHoy) }]);
    setVentaHoy("");
  };

  const agregarFijo = () => {
    if (!nuevoFijo.nombre || !nuevoFijo.monto) return;
    if (editFijoId) {
      setGastosFijos(gastosFijos.map(f => f.id === editFijoId ? { ...f, ...nuevoFijo, monto: Number(nuevoFijo.monto) } : f));
      setEditFijoId(null);
    } else {
      setGastosFijos([...gastosFijos, { id: Date.now(), nombre: nuevoFijo.nombre, monto: Number(nuevoFijo.monto) }]);
    }
    setNuevoFijo({ nombre: "", monto: "" });
  };

  const agregarVariable = () => {
    if (!nuevoVariable.nombre || !nuevoVariable.monto) return;
    setGastosVariables([...gastosVariables, { id: Date.now(), nombre: nuevoVariable.nombre, monto: Number(nuevoVariable.monto) }]);
    setNuevoVariable({ nombre: "", monto: "" });
  };

  const iniciarNuevoMes = () => {
    const ultimoMes = [...meses].sort().pop();
    const fijosCopia = leer(`comercio_${ultimoMes}_gastosFijos`, []);
    const nuevosMeses = meses.includes(HOY) ? meses : [...meses, HOY];
    setMeses(nuevosMeses);
    guardar("comercio_meses", nuevosMeses);
    setVentas([]);
    setGastosFijos(fijosCopia);
    setGastosVariables([]);
    setMostrarNuevoMes(false);
  };

  // Datos de meses anteriores para historial
  const historial = [...meses]
    .filter(m => m !== HOY)
    .sort()
    .reverse()
    .map(m => {
      const v = leer(`comercio_${m}_ventas`, []);
      const gf = leer(`comercio_${m}_gastosFijos`, []);
      const gv = leer(`comercio_${m}_gastosVariables`, []);
      const tv = v.reduce((a, x) => a + x.monto, 0);
      const tq = Math.round(tv - tv / (1 + margen / 100));
      const tg = gf.reduce((a, x) => a + x.monto, 0) + gv.reduce((a, x) => a + x.monto, 0);
      return { clave: m, label: labelMes(m), tv, tq, tg, resultado: tq - tg, dias: v.length, gf, gv, v };
    });

  // ── BIENVENIDA ──
  if (!configurado) {
    return (
      <div style={{ minHeight: "100vh", background: "#f7f3ee", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "Georgia, serif" }}>
        <div style={{ width: "100%", maxWidth: 400 }}>
          <div style={{ fontSize: 48, textAlign: "center", marginBottom: 8 }}>🏪</div>
          <div style={{ fontSize: 28, fontWeight: 900, textAlign: "center", color: "#1a1410", marginBottom: 6, letterSpacing: 1 }}>Comercio</div>
          <div style={{ fontSize: 13, color: "#8a7f6f", textAlign: "center", marginBottom: 6, lineHeight: 1.6 }}>
            Tu herramienta para saber cómo va tu negocio mes a mes.
          </div>
          <div style={{ fontSize: 12, color: "#b0a89a", textAlign: "center", marginBottom: 32 }}>
            Configurá tu negocio una sola vez y listo.
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12, color: "#6a5f4f", fontWeight: 700, marginBottom: 6 }}>Nombre de tu negocio</div>
            <input value={nombreNegocio} onChange={e => setNombreNegocio(e.target.value)}
              placeholder="Ej: Tienda La Moda" style={inp} />
          </div>

          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 12, color: "#6a5f4f", fontWeight: 700, marginBottom: 6 }}>
              ¿Con qué porcentaje marcás tu mercadería?
            </div>
            <div style={{ background: "#fffbf0", border: "1px solid #c8a96e44", borderRadius: 10, padding: "12px 14px", marginBottom: 12, fontSize: 12, color: "#8a6a2a", lineHeight: 1.6 }}>
              Ingresá el porcentaje con el que marcás lo que comprás. Con ese dato vamos a calcular tus números cada vez que cargues una venta.
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <input type="number" value={margenTemp}
                onChange={e => setMargenTemp(e.target.value)}
                style={{ ...inp, width: 90, textAlign: "center", fontSize: 26, fontWeight: 800, padding: 8 }} />
              <span style={{ fontSize: 26, fontWeight: 800, color: "#1a1410" }}>%</span>
            </div>
          </div>

          <button onClick={() => {
            const m = Number(margenTemp) || 40;
            setMargen(m);
            setConfigurado(true);
            // Registrar primer mes
            const mesesGuardados = leer("comercio_meses", []);
            if (!mesesGuardados.includes(HOY)) {
              const nuevos = [...mesesGuardados, HOY];
              setMeses(nuevos);
              guardar("comercio_meses", nuevos);
            }
          }} style={btnGold}>
            Empezar →
          </button>
        </div>
      </div>
    );
  }

  // ── DIALOGO NUEVO MES ──
  if (mostrarNuevoMes) {
    const ultimoMes = [...meses].sort().pop();
    return (
      <div style={{ minHeight: "100vh", background: "#f7f3ee", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "Georgia, serif" }}>
        <div style={{ width: "100%", maxWidth: 400 }}>
          <div style={{ fontSize: 48, textAlign: "center", marginBottom: 8 }}>📅</div>
          <div style={{ fontSize: 24, fontWeight: 900, textAlign: "center", color: "#1a1410", marginBottom: 6 }}>
            ¡Arrancó {labelMes(HOY)}!
          </div>
          <div style={{ fontSize: 13, color: "#8a7f6f", textAlign: "center", marginBottom: 24, lineHeight: 1.7 }}>
            Es un mes nuevo. Tus <b style={{ color: "#1a1410" }}>gastos fijos</b> se copian automáticamente porque no cambian. Las ventas y los gastos del mes arrancan de cero.
          </div>

          <div style={{ background: "#fff", border: "1px solid #e8e0d0", borderRadius: 14, padding: 16, marginBottom: 24 }}>
            <div style={{ fontSize: 11, color: "#8a7f6f", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>
              Se copian de {labelMes(ultimoMes)}
            </div>
            {leer(`comercio_${ultimoMes}_gastosFijos`, []).map(f => (
              <div key={f.id} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 13, color: "#6a5f4f" }}>📌 {f.nombre}</span>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{fmt(f.monto)}</span>
              </div>
            ))}
            {leer(`comercio_${ultimoMes}_gastosFijos`, []).length === 0 && (
              <div style={{ fontSize: 12, color: "#b0a89a" }}>No había gastos fijos cargados.</div>
            )}
          </div>

          <button onClick={iniciarNuevoMes} style={btnGold}>
            Arrancar {labelMes(HOY)} →
          </button>
        </div>
      </div>
    );
  }

  // ── APP PRINCIPAL ──
  return (
    <div style={{ minHeight: "100vh", background: "#f7f3ee", fontFamily: "Georgia, serif", color: "#1a1410" }}>

      {/* HEADER */}
      <div style={{ background: "#1a1410", padding: "14px 16px 0" }}>
        <div style={{ maxWidth: 480, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 10, color: "#c8a96e", letterSpacing: 2, textTransform: "uppercase" }}>Comercio</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: "#f5f0e8" }}>{nombreNegocio}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 10, color: "#6a5f4f" }}>{labelMes(HOY)}</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#c8a96e" }}>Marcás {margen}%</div>
            </div>
          </div>
          <div style={{ display: "flex" }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                flex: 1, padding: "9px 2px", border: "none", cursor: "pointer",
                background: "transparent",
                borderBottom: `2px solid ${tab === t.id ? "#c8a96e" : "transparent"}`,
                color: tab === t.id ? "#c8a96e" : "#6a5f4f",
                fontSize: 10, fontWeight: 700, fontFamily: "Georgia, serif",
              }}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto", padding: "16px 14px 40px" }}>

        {/* ── INICIO ── */}
        {tab === "inicio" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

            <div style={{
              borderRadius: 16,
              background: comoVasAQuedar >= 0 ? "linear-gradient(135deg,#0d2b1f,#0a3d2b)" : "linear-gradient(135deg,#2b0d0d,#3d1515)",
              border: `1px solid ${comoVasAQuedar >= 0 ? "#00c89633" : "#ff5e5e33"}`,
              padding: "24px 20px", textAlign: "center",
            }}>
              <div style={{ fontSize: 10, color: "#6b8a7a", letterSpacing: 2, textTransform: "uppercase", marginBottom: 6 }}>
                ¿Cómo vas a cerrar el mes? (estimado)
              </div>
              <div style={{ fontSize: 40, fontWeight: 900, color: comoVasAQuedar >= 0 ? "#00c896" : "#ff5e5e", lineHeight: 1 }}>
                {comoVasAQuedar >= 0 ? "+" : ""}{fmt(comoVasAQuedar)}
              </div>
              <div style={{ fontSize: 12, color: comoVasAQuedar >= 0 ? "#00c89677" : "#ff5e5e77", marginTop: 8 }}>
                {comoVasAQuedar >= 0 ? "✅ Cubrís los gastos y te queda algo" : "⚠️ Todavía no cubrís todos los gastos del mes"}
              </div>
            </div>

            <div style={{ background: "#fffbf0", border: "1px solid #c8a96e55", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: 11, color: "#8a6a2a", lineHeight: 1.7 }}>
                ⚠️ <b>Esto es una orientación, no un número exacto.</b> Te ayuda a saber si vas bien o mal, pero no es la cifra real hasta que conozcas el costo exacto de cada cosa que vendiste.
              </div>
            </div>

            <div style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>¿Cuánto de tus gastos cubrís?</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: pct >= 100 ? "#00c896" : "#1a1410" }}>{pct}%</span>
              </div>
              <div style={{ height: 10, background: "#f0ece4", borderRadius: 5, overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: 5, width: `${pct}%`,
                  background: pct >= 100 ? "#00c896" : pct >= 70 ? "#ffb347" : "#ff5e5e",
                  transition: "width 0.4s",
                }} />
              </div>
              <div style={{ fontSize: 11, color: "#8a7f6f", marginTop: 8 }}>
                {pct >= 100
                  ? "✅ Lo que te quedó de las ventas cubre todos tus gastos"
                  : `⏳ Te faltan aprox ${fmt(totalGastos - totalQuedaste)} para cubrir todos los gastos`}
              </div>
            </div>

            <div style={card}>
              <div style={{ fontSize: 11, color: "#8a7f6f", textTransform: "uppercase", letterSpacing: 1, fontWeight: 700, marginBottom: 14 }}>
                Cómo se arma el número
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, alignItems: "center" }}>
                <span style={{ fontSize: 12, color: "#6a5f4f" }}>💰 Total que vendiste</span>
                <span style={{ fontSize: 14, fontWeight: 800 }}>{fmt(totalVentas)}</span>
              </div>

              <div style={{ background: "#fff8f0", borderRadius: 10, padding: "10px 12px", marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: "#8a6a2a", marginBottom: 6 }}>
                  🛒 Costo estimado de tu mercadería ({pctMercaderia}%)
                </div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#ff5e5e" }}>- {fmt(totalCostos)}</div>
              </div>

              <div style={{ background: "#f0faf6", borderRadius: 10, padding: "10px 12px", marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: "#2a6a4f", marginBottom: 6 }}>
                  ✅ Lo que te quedó a vos de las ventas ({pctQuedaste}% estimado)
                </div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#00c896" }}>{fmt(totalQuedaste)}</div>
              </div>

              <div style={{ background: "#fff8f0", borderRadius: 10, padding: "10px 12px", marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: "#8a6a2a", marginBottom: 6 }}>
                  📋 Tus gastos del mes (alquiler, sueldos, impuestos, etc.)
                </div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#ff5e5e" }}>- {fmt(totalGastos)}</div>
              </div>

              <div style={{ height: 1, background: "#e8e0d0", margin: "8px 0 12px" }} />

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, fontWeight: 800 }}>¿Cómo cerrás el mes?</span>
                <span style={{ fontSize: 18, fontWeight: 900, color: comoVasAQuedar >= 0 ? "#00c896" : "#ff5e5e" }}>
                  {comoVasAQuedar >= 0 ? "+" : ""}{fmt(comoVasAQuedar)}
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div style={card}>
                <div style={{ fontSize: 10, color: "#8a7f6f" }}>📅 Días cargados</div>
                <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{ventas.length}</div>
              </div>
              <div style={card}>
                <div style={{ fontSize: 10, color: "#8a7f6f" }}>📊 Promedio por día</div>
                <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4, color: "#c8a96e" }}>
                  {ventas.length > 0 ? fmt(Math.round(totalVentas / ventas.length)) : "$0"}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── VENTAS ── */}
        {tab === "ventas" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ background: "#1a1410", borderRadius: 14, padding: 16 }}>
              <div style={{ fontSize: 11, color: "#c8a96e", textTransform: "uppercase", letterSpacing: 2, fontWeight: 700, marginBottom: 12 }}>
                ¿Cuánto vendiste hoy?
              </div>
              <input type="number" placeholder="$ Total del día"
                value={ventaHoy} onChange={e => setVentaHoy(e.target.value)}
                style={{ ...inp, background: "#2a2018", color: "#f5f0e8", border: "1px solid #3a3020" }} />

              {ventaHoy && Number(ventaHoy) > 0 && (
                <div style={{ marginTop: 12, background: "#2a2018", borderRadius: 10, padding: "12px 14px" }}>
                  <div style={{ fontSize: 11, color: "#6a5f4f", marginBottom: 8, fontWeight: 700 }}>De esos {fmt(Number(ventaHoy))}:</div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: "#8a7f6f" }}>🛒 Le pagaste a proveedores</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#f87171" }}>- {fmt(calcCosto(Number(ventaHoy)))}</span>
                  </div>
                  <div style={{ height: 1, background: "#3a3020", margin: "6px 0" }} />
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 12, color: "#c8a96e", fontWeight: 700 }}>✅ Te quedó a vos</span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: "#c8a96e" }}>{fmt(calcQuedaste(Number(ventaHoy)))}</span>
                  </div>
                </div>
              )}

              <button onClick={agregarVenta} style={btnGold}>+ Cargar</button>
            </div>

            {[...ventas].reverse().map((v) => (
              <div key={v.id} style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{v.fecha}</div>
                  <div style={{ fontSize: 11, color: "#8a7f6f", marginTop: 2 }}>
                    Te quedó: <b style={{ color: "#c8a96e" }}>{fmt(calcQuedaste(v.monto))}</b>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 800 }}>{fmt(v.monto)}</span>
                  <button onClick={() => setVentas(ventas.filter(x => x.id !== v.id))}
                    style={{ background: "#fff0f0", border: "none", borderRadius: 8, color: "#ff5e5e", cursor: "pointer", padding: "4px 8px", fontSize: 12 }}>✕</button>
                </div>
              </div>
            ))}

            <div style={{ ...card, display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Total vendido</span>
              <span style={{ fontSize: 16, fontWeight: 800 }}>{fmt(totalVentas)}</span>
            </div>
          </div>
        )}

        {/* ── GASTOS ── */}
        {tab === "gastos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

            <div style={{ background: "#1a1410", borderRadius: 14, padding: 16 }}>
              <div style={{ fontSize: 11, color: "#c8a96e", textTransform: "uppercase", letterSpacing: 2, fontWeight: 700, marginBottom: 6 }}>
                📌 {editFijoId ? "Editar gasto fijo" : "Gastos que pagás todos los meses"}
              </div>
              <div style={{ fontSize: 11, color: "#6a5f4f", marginBottom: 12 }}>Alquiler, sueldos, luz... Se cargan una vez y se copian al mes siguiente.</div>
              <input placeholder="Nombre (ej: Alquiler, Empleada...)" value={nuevoFijo.nombre}
                onChange={e => setNuevoFijo({ ...nuevoFijo, nombre: e.target.value })}
                style={{ ...inp, background: "#2a2018", color: "#f5f0e8", border: "1px solid #3a3020" }} />
              <input type="number" placeholder="Monto $" value={nuevoFijo.monto}
                onChange={e => setNuevoFijo({ ...nuevoFijo, monto: e.target.value })}
                style={{ ...inp, background: "#2a2018", color: "#f5f0e8", border: "1px solid #3a3020", marginTop: 8 }} />
              <button onClick={agregarFijo} style={btnGold}>{editFijoId ? "✓ Guardar" : "+ Agregar"}</button>
              {editFijoId && <button onClick={() => { setEditFijoId(null); setNuevoFijo({ nombre: "", monto: "" }); }}
                style={{ ...btnGold, background: "transparent", color: "#8a7f6f", marginTop: 6 }}>Cancelar</button>}
            </div>

            {gastosFijos.map(f => (
              <div key={f.id} style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>📌 {f.nombre}</div>
                  <div style={{ fontSize: 11, color: "#8a7f6f" }}>Se copia al mes siguiente</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 800 }}>{fmt(f.monto)}</span>
                  <button onClick={() => { setEditFijoId(f.id); setNuevoFijo({ nombre: f.nombre, monto: String(f.monto) }); }}
                    style={{ background: "#f5f0e8", border: "none", borderRadius: 8, cursor: "pointer", padding: "4px 8px", fontSize: 12 }}>✏️</button>
                  <button onClick={() => setGastosFijos(gastosFijos.filter(x => x.id !== f.id))}
                    style={{ background: "#fff0f0", border: "none", borderRadius: 8, color: "#ff5e5e", cursor: "pointer", padding: "4px 8px", fontSize: 12 }}>✕</button>
                </div>
              </div>
            ))}

            <div style={{ ...card, background: "#fff8f0", border: "1px solid #ff5e5e22", display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Total gastos fijos</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: "#ff5e5e" }}>{fmt(totalFijos)}</span>
            </div>

            <div style={{ background: "#1a1410", borderRadius: 14, padding: 16, marginTop: 4 }}>
              <div style={{ fontSize: 11, color: "#c8a96e", textTransform: "uppercase", letterSpacing: 2, fontWeight: 700, marginBottom: 6 }}>
                ⚡ Gastos que aparecieron este mes
              </div>
              <div style={{ fontSize: 11, color: "#6a5f4f", marginBottom: 12 }}>
                Impuestos, banco, publicidad, una rotura, gastos de bolsas... lo que sea que salió este mes.
              </div>
              <input placeholder="¿Qué fue? (ej: Ingresos Brutos)" value={nuevoVariable.nombre}
                onChange={e => setNuevoVariable({ ...nuevoVariable, nombre: e.target.value })}
                style={{ ...inp, background: "#2a2018", color: "#f5f0e8", border: "1px solid #3a3020" }} />
              <input type="number" placeholder="¿Cuánto? $" value={nuevoVariable.monto}
                onChange={e => setNuevoVariable({ ...nuevoVariable, monto: e.target.value })}
                style={{ ...inp, background: "#2a2018", color: "#f5f0e8", border: "1px solid #3a3020", marginTop: 8 }} />
              <button onClick={agregarVariable} style={btnGold}>+ Agregar</button>
            </div>

            {gastosVariables.map(v => (
              <div key={v.id} style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>⚡ {v.nombre}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color: "#ff5e5e" }}>{fmt(v.monto)}</span>
                  <button onClick={() => setGastosVariables(gastosVariables.filter(x => x.id !== v.id))}
                    style={{ background: "#fff0f0", border: "none", borderRadius: 8, color: "#ff5e5e", cursor: "pointer", padding: "4px 8px", fontSize: 12 }}>✕</button>
                </div>
              </div>
            ))}

            <div style={{ ...card, background: "#fff8f0", border: "1px solid #ff5e5e22", display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Total gastos del mes</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: "#ff5e5e" }}>{fmt(totalVariables)}</span>
            </div>

            <div style={{ ...card, background: "#1a1410", display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: "#c8a96e" }}>TODO LO QUE SALIÓ</span>
              <span style={{ fontSize: 18, fontWeight: 900, color: "#ff5e5e" }}>{fmt(totalGastos)}</span>
            </div>
          </div>
        )}

        {/* ── MESES / HISTORIAL ── */}
        {tab === "meses" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

            {/* Mes actual */}
            <div style={{
              borderRadius: 14,
              background: comoVasAQuedar >= 0 ? "linear-gradient(135deg,#0d2b1f,#0a3d2b)" : "linear-gradient(135deg,#2b0d0d,#3d1515)",
              border: `1px solid ${comoVasAQuedar >= 0 ? "#00c89633" : "#ff5e5e33"}`,
              padding: 16,
            }}>
              <div style={{ fontSize: 10, color: "#6b8a7a", letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>Mes en curso</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#f5f0e8", marginBottom: 12 }}>{labelMes(HOY)}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 10, color: "#6b8a7a" }}>Ventas</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#f5f0e8" }}>{fmt(totalVentas)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: "#6b8a7a" }}>Gastos</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#ff5e5e" }}>{fmt(totalGastos)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: "#6b8a7a" }}>Resultado</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: comoVasAQuedar >= 0 ? "#00c896" : "#ff5e5e" }}>
                    {comoVasAQuedar >= 0 ? "+" : ""}{fmt(comoVasAQuedar)}
                  </div>
                </div>
              </div>
            </div>

            {historial.length > 0 && (
              <div style={{ fontSize: 11, color: "#8a7f6f", textTransform: "uppercase", letterSpacing: 1, fontWeight: 700, marginTop: 4 }}>
                Meses anteriores
              </div>
            )}

            {historial.length === 0 && (
              <div style={{ ...card, textAlign: "center", color: "#b0a89a", fontSize: 13, padding: 24 }}>
                Acá vas a ver el historial de meses anteriores cuando completes tu primer mes.
              </div>
            )}

            {historial.map(h => {
              const abierto = mesDetalle === h.clave;
              return (
                <div key={h.clave} style={{ borderRadius: 14, border: "1px solid #e8e0d0", overflow: "hidden" }}>
                  {/* Cabecera del mes */}
                  <button
                    onClick={() => setMesDetalle(abierto ? null : h.clave)}
                    style={{
                      width: "100%", background: "#fff", border: "none", cursor: "pointer",
                      padding: 16, fontFamily: "Georgia, serif", textAlign: "left",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <div style={{ fontSize: 15, fontWeight: 800, color: "#1a1410" }}>{h.label}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{
                          background: h.resultado >= 0 ? "#f0faf6" : "#fff0f0",
                          border: `1px solid ${h.resultado >= 0 ? "#00c89633" : "#ff5e5e33"}`,
                          borderRadius: 8, padding: "4px 10px",
                          fontSize: 14, fontWeight: 900,
                          color: h.resultado >= 0 ? "#00c896" : "#ff5e5e",
                        }}>
                          {h.resultado >= 0 ? "+" : ""}{fmt(h.resultado)}
                        </div>
                        <span style={{ color: "#b0a89a", fontSize: 12 }}>{abierto ? "▲" : "▼"}</span>
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
                      <div>
                        <div style={{ fontSize: 10, color: "#8a7f6f" }}>Ventas</div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{fmt(h.tv)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10, color: "#8a7f6f" }}>Gastos</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#ff5e5e" }}>{fmt(h.tg)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10, color: "#8a7f6f" }}>Días</div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{h.dias}</div>
                      </div>
                    </div>
                  </button>

                  {/* Detalle expandible */}
                  {abierto && (
                    <div style={{ borderTop: "1px solid #e8e0d0", background: "#f7f3ee", padding: 16 }}>

                      {/* Ventas del mes */}
                      {h.v.length > 0 && (
                        <div style={{ marginBottom: 16 }}>
                          <div style={{ fontSize: 11, color: "#8a7f6f", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                            Ventas
                          </div>
                          {[...h.v].reverse().map(v => (
                            <div key={v.id} style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                              <span style={{ fontSize: 12, color: "#6a5f4f" }}>{v.fecha}</span>
                              <span style={{ fontSize: 12, fontWeight: 700 }}>{fmt(v.monto)}</span>
                            </div>
                          ))}
                          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, paddingTop: 6, borderTop: "1px solid #e8e0d0" }}>
                            <span style={{ fontSize: 12, fontWeight: 700 }}>Total vendido</span>
                            <span style={{ fontSize: 13, fontWeight: 800 }}>{fmt(h.tv)}</span>
                          </div>
                        </div>
                      )}

                      {/* Gastos fijos */}
                      {h.gf.length > 0 && (
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ fontSize: 11, color: "#8a7f6f", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                            Gastos fijos
                          </div>
                          {h.gf.map(g => (
                            <div key={g.id} style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                              <span style={{ fontSize: 12, color: "#6a5f4f" }}>📌 {g.nombre}</span>
                              <span style={{ fontSize: 12, fontWeight: 700, color: "#ff5e5e" }}>{fmt(g.monto)}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Gastos variables */}
                      {h.gv.length > 0 && (
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ fontSize: 11, color: "#8a7f6f", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                            Gastos del mes
                          </div>
                          {h.gv.map(g => (
                            <div key={g.id} style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                              <span style={{ fontSize: 12, color: "#6a5f4f" }}>⚡ {g.nombre}</span>
                              <span style={{ fontSize: 12, fontWeight: 700, color: "#ff5e5e" }}>{fmt(g.monto)}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Resultado final del mes */}
                      <div style={{
                        background: h.resultado >= 0 ? "#f0faf6" : "#fff0f0",
                        border: `1px solid ${h.resultado >= 0 ? "#00c89633" : "#ff5e5e33"}`,
                        borderRadius: 10, padding: "12px 14px",
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                      }}>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>Cerró el mes</span>
                        <span style={{ fontSize: 18, fontWeight: 900, color: h.resultado >= 0 ? "#00c896" : "#ff5e5e" }}>
                          {h.resultado >= 0 ? "+" : ""}{fmt(h.resultado)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── CONFIG ── */}
        {tab === "config" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={card}>
              <div style={{ fontSize: 12, color: "#8a7f6f", textTransform: "uppercase", letterSpacing: 1, fontWeight: 700, marginBottom: 14 }}>⚙️ Tu negocio</div>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: "#6a5f4f", fontWeight: 700, marginBottom: 6 }}>Nombre</div>
                <input value={nombreNegocio} onChange={e => setNombreNegocio(e.target.value)} style={inp} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: "#6a5f4f", fontWeight: 700, marginBottom: 6 }}>¿Cuánto le marcás a lo que comprás?</div>
                <div style={{ background: "#fffbf0", border: "1px solid #c8a96e44", borderRadius: 10, padding: "10px 12px", marginBottom: 10, fontSize: 11, color: "#8a6a2a", lineHeight: 1.6 }}>
                  Comprás a $50.000 y vendés a $90.000 → le marcaste el <b>80%</b>.<br />
                  Poné un número un poco menor para tener margen de seguridad.
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <input type="number" value={margenTemp} onChange={e => setMargenTemp(e.target.value)}
                    style={{ ...inp, width: 90, textAlign: "center", fontSize: 24, fontWeight: 800, padding: 8 }} />
                  <span style={{ fontSize: 24, fontWeight: 800 }}>%</span>
                </div>
                <button onClick={() => setMargen(Number(margenTemp) || 40)} style={btnGold}>Guardar</button>
              </div>
            </div>

            <div style={{ background: "#fffbf0", border: "1px solid #c8a96e44", borderRadius: 14, padding: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#8a6a2a", marginBottom: 10 }}>💡 ¿Cómo funciona el cálculo?</div>
              <div style={{ fontSize: 12, color: "#8a6a2a", lineHeight: 1.8 }}>
                Vendiste <b>{fmt(totalVentas || 90000)}</b><br />
                ÷ 1.{margen} = lo que te costó la mercadería <b>{fmt(calcCosto(totalVentas || 90000))}</b><br />
                = lo que te quedó a vos <b>{fmt(calcQuedaste(totalVentas || 90000))}</b><br />
                − tus gastos del mes<br />
                = <b>¿cómo cerrás el mes?</b><br /><br />
                ⚠️ Siempre es una orientación, no el número exacto.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
