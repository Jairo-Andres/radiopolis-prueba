import { AREAS, aTiempo, cumplimiento, diasHasta, estadoArea, fecha, horasEntre, opsDeArea, publicadaEn, tareasDeEvento, vencimiento } from './data.js'
import { Icono } from './ui.jsx'

const fmtHoras = h => h == null ? '—' : h < 1 ? '< 1 h' : h < 48 ? `${Math.round(h)} h` : `${(h / 24).toFixed(1).replace('.', ',')} días`
const prom = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null

// Indicadores calculados sobre confirmaciones de recibido, tareas y ejecución.
// En producción serían vistas SQL sobre ACUSES, TAREAS y AUDITORIA.
export default function Metricas({ s, abrirEvento }) {
  const { eventos } = s

  const porArea = AREAS.map(area => {
    const horas = [], tareas = [], requeridas = []
    for (const ev of eventos) {
      for (const op of opsDeArea(ev, area)) {
        requeridas.push(ev.acuses[area]?.[op.numero] === op.versiones.at(-1).v)
        const v = ev.acuses[area]?.[op.numero], cuando = ev.acuseFechas?.[area]?.[op.numero]
        if (v && cuando && area !== 'Pauta') horas.push(horasEntre(publicadaEn(op.versiones.find(x => x.v === v)), cuando))
      }
      tareas.push(...tareasDeEvento(ev).filter(t => t.area === area).map(t => ({ ev, t })))
    }
    const hechas = tareas.filter(x => x.ev.hechas[x.t.id])
    const conFecha = hechas.map(x => aTiempo(x.ev, x.t)).filter(x => x !== null)
    return {
      area, horas: area === 'Pauta' ? null : prom(horas), confirmadas: requeridas.filter(Boolean).length, requeridas: requeridas.length,
      hechas: hechas.length, total: tareas.length, vencidas: tareas.filter(x => vencimiento(x.ev, x.t) === 'vencida').length,
      aTiempo: conFecha.length ? Math.round(conFecha.filter(Boolean).length / conFecha.length * 100) : null,
    }
  })

  const versiones = eventos.flatMap(ev => ev.ops.flatMap(op => op.versiones.map(v => ({ ev, op, v, margen: diasHasta(ev.inicio) - diasHasta(v.fecha) }))))
  const tardias = versiones.filter(x => x.margen < 3)
  const horasTodas = prom(porArea.map(x => x.horas).filter(x => x != null))
  const vencidas = porArea.reduce((n, x) => n + x.vencidas, 0)
  const conOps = eventos.filter(ev => ev.ops.length)
  const cumpl = Math.round(prom(conOps.map(cumplimiento)) || 0)
  const maxH = Math.max(1, ...porArea.map(x => x.horas || 0))

  return (
    <>
      <div className="kpis">
        <div className="kpi"><div className="kpi-icono"><Icono n="reloj" s={18} /></div><div><b>{fmtHoras(horasTodas)}</b><span>Tiempo medio de confirmación</span><small>Desde que se publica la OP</small></div></div>
        <div className={`kpi ${tardias.length ? 'ambar' : 'verde'}`}><div className="kpi-icono"><Icono n="alerta" s={18} /></div><div><b>{tardias.length} de {versiones.length}</b><span>OP o versiones tardías</span><small>Llegaron a menos de 3 días del evento</small></div></div>
        <div className={`kpi ${vencidas ? 'rojo' : 'verde'}`}><div className="kpi-icono"><Icono n="tareas" s={18} /></div><div><b>{vencidas}</b><span>Tareas vencidas</span><small>Sin hacer después de su fecha límite</small></div></div>
        <div className="kpi verde"><div className="kpi-icono"><Icono n="check" s={18} /></div><div><b>{cumpl} %</b><span>Ejecución promedio</span><small>Vendido frente a ejecutado</small></div></div>
      </div>

      <div className="columnas">
        <div>
          <div className="caja">
            <h3><Icono n="usuario" />Cumplimiento por área</h3>
            <div className="tabla"><table>
              <thead><tr><th>Área</th><th className="num">OP confirmadas</th><th className="num">Tiempo de confirmación</th><th className="num">Tareas hechas</th><th className="num">A tiempo</th><th className="num">Vencidas</th></tr></thead>
              <tbody>{porArea.map(x => (
                <tr key={x.area}>
                  <td><b>{x.area}</b></td>
                  <td className="num">{x.confirmadas}/{x.requeridas}</td>
                  <td className="num">{x.area === 'Pauta' ? <span className="sub">publica</span> : fmtHoras(x.horas)}</td>
                  <td className="num">{x.hechas}/{x.total}</td>
                  <td className="num">{x.aTiempo == null ? '—' : `${x.aTiempo} %`}</td>
                  <td className="num">{x.vencidas ? <span className="badge pendiente">{x.vencidas}</span> : <span className="sub">0</span>}</td>
                </tr>))}</tbody>
            </table></div>
          </div>

          <div className="caja">
            <h3><Icono n="calendario" />Por evento</h3>
            <div className="tabla"><table>
              <thead><tr><th>Evento</th><th className="num">Faltan</th><th className="num">Áreas listas</th><th className="num">OP tardías</th><th className="num">Ejecución</th><th>Estado</th></tr></thead>
              <tbody>{eventos.map(ev => {
                const act = AREAS.map(a => estadoArea(ev, a)).filter(e => e.estado !== 'na')
                return (
                  <tr key={ev.id} className="clic" onClick={() => abrirEvento(ev.id)}>
                    <td><a>{ev.nombre}</a><span className="sub">{fecha(ev.inicio)}</span></td>
                    <td className="num">{diasHasta(ev.inicio)} d</td>
                    <td className="num">{act.filter(e => e.estado === 'lista').length}/{act.length}</td>
                    <td className="num">{tardias.filter(x => x.ev === ev).length}</td>
                    <td className="num">{ev.ops.length ? `${cumplimiento(ev)} %` : '—'}</td>
                    <td>{ev.cerrado ? <span className="badge lista">Cerrado</span> : <span className="badge na">Abierto</span>}</td>
                  </tr>)
              })}</tbody>
            </table></div>
          </div>
        </div>

        <aside>
          <div className="caja">
            <h3><Icono n="reloj" />¿Quién tarda en confirmar?</h3>
            <p className="sub">Horas promedio entre la publicación de una OP o versión y el “recibido” del área.</p>
            <ul className="barras">{porArea.filter(x => x.area !== 'Pauta').map(x => (
              <li key={x.area}><span>{x.area}</span>
                <span className="barra-h"><span style={{ width: `${(x.horas || 0) / maxH * 100}%` }} className={x.horas > 24 ? 'lenta' : ''} /></span>
                <b>{fmtHoras(x.horas)}</b></li>))}</ul>
          </div>
          <div className="caja">
            <h3><Icono n="alerta" />OP que llegaron tarde</h3>
            {tardias.length ? <ul className="simple">{tardias.map((x, i) => <li key={i}><b>{x.op.numero} v{x.v.v}</b> · {x.ev.nombre}: {x.margen <= 0 ? 'publicada el mismo día o después del inicio' : `${x.margen} ${x.margen === 1 ? 'día' : 'días'} antes`}</li>)}</ul>
              : <p className="ok-texto"><Icono n="check" s={14} />Todas llegaron con 3 días o más.</p>}
            <p className="sub">Sirve para hablar con Comercial y la agencia con datos, no con percepciones.</p>
          </div>
        </aside>
      </div>
    </>
  )
}
