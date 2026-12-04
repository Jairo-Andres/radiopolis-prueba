import { aTiempo, fecha, limiteDe, responsableDe, vencimiento } from './data.js'
import { Icono } from './ui.jsx'

// Fecha límite y responsable de una tarea. Editable por su área y por Pauta.
export function MetaTarea({ ev, t, usuarios, editable, dispatch }) {
  const lim = limiteDe(ev, t), v = vencimiento(ev, t), h = ev.hechas[t.id]
  const resp = responsableDe(ev, t, usuarios)
  const deArea = usuarios.filter(u => u.area === t.area && u.activo)
  const aTiempoOk = aTiempo(ev, t)
  return (
    <span className="meta-tarea">
      {h ? <span className={`plazo ${aTiempoOk === false ? 'tarde' : 'ok'}`}><Icono n="check" s={11} />
          {h.en ? `Hecha ${fecha(h.en)}` : 'Hecha'}{aTiempoOk === false ? ' · fuera de plazo' : ''}{h.por ? ` · ${h.por}` : ''}</span>
        : editable
          ? <label className={`plazo ${v || ''}`} title="Fecha límite">{v === 'vencida' ? 'Vencida' : 'Vence'}
              <input type="date" value={lim} onChange={e => e.target.value && dispatch({ type: 'plazo', eventoId: ev.id, tarea: t, limite: e.target.value })} /></label>
          : <span className={`plazo ${v || ''}`}>{v === 'vencida' ? 'Venció' : 'Vence'} {fecha(lim)}</span>}
      {!h && (editable && deArea.length > 1
        ? <select className="resp" value={resp?.id || ''} title="Responsable" onChange={e => dispatch({ type: 'asignar', eventoId: ev.id, tarea: t, usuarioId: Number(e.target.value) })}>
            {deArea.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select>
        : resp && <span className="resp"><Icono n="usuario" s={11} />{resp.nombre}</span>)}
    </span>
  )
}

// Tareas de un área con plazo vencido o que vence hoy/mañana (alimenta la campana y el panel)
export function alertasDePlazo(eventos, area, tareasDeEvento) {
  return eventos.flatMap(ev => tareasDeEvento(ev).filter(t => t.area === area).map(t => ({ ev, t, v: vencimiento(ev, t), lim: limiteDe(ev, t) })))
    .filter(x => x.v).sort((a, b) => a.lim.localeCompare(b.lim))
}
