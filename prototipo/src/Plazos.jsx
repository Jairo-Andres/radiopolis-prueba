import { aTiempo, esJefe, fecha, limiteDe, responsableDe, vencimiento } from './data.js'
import { useState } from 'react'
import { Confirmar, Icono } from './ui.jsx'

// Fecha límite y responsable de una tarea.
// La fecha la cambian el jefe del área y el jefe de Pauta; el responsable, solo el jefe del área.
export function MetaTarea({ ev, t, usuarios, yo, dispatch }) {
  const jefe = esJefe(yo)
  const editable = jefe && (yo.area === t.area || yo.area === 'Pauta')
  const puedeAsignar = jefe && yo.area === t.area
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
      {!h && (puedeAsignar && deArea.length > 1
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

// Desmarcar una tarea hecha pide confirmación y motivo, para que quede en la auditoría
const MOTIVOS = ['La marqué por error', 'Hay que rehacerla', 'Cambió lo que se pidió']
export function ReabrirTarea({ ev, t, cerrar, dispatch }) {
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const h = ev.hechas[t.id]
  return (
    <Confirmar titulo="Desmarcar tarea" sub={ev.nombre} icono="cambio" tono="ambar" textoAceptar="Desmarcar" tonoAceptar="ambar"
      aceptar={() => dispatch({ type: 'tarea', eventoId: ev.id, tarea: t, motivo })} cerrar={cerrar}>
      <p><b className="cap">{t.desc.toLowerCase()}</b><br /><span className="sub">Marcada como hecha{h?.por ? ` por ${h.por}` : ''}{h?.en ? ` el ${fecha(h.en)} ${h.en.slice(11)}` : ''}.</span></p>
      <div className="motivos">{MOTIVOS.map(m => <label key={m} className="check"><input type="radio" name="motivo" checked={motivo === m} onChange={() => setMotivo(m)} />{m}</label>)}</div>
      <p className="confirmar-nota ambar">La tarea vuelve a pendiente y el área deja de estar lista si era la última. Queda en la auditoría quién la desmarcó y por qué.</p>
    </Confirmar>)
}
