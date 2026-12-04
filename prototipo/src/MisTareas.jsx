import { puedeMarcar, esJefe, plantillaDe, diasHasta, estadoArea, fecha, opsDeArea, tareaDesbloqueada, tareasDeEvento } from './data.js'
import { CambiosVersion, Cuenta, Estado, Icono } from './ui.jsx'
import { useState } from 'react'
import { MetaTarea, ReabrirTarea } from './Plazos.jsx'
import { ExtrasTarea } from './Ficha.jsx'

export default function MisTareas({ yo, eventos, usuarios, dispatch, verDoc, abrirEvento }) {
  const area = yo.area
  const [reabrir, setReabrir] = useState(null)
  const visibles = eventos.filter(ev => estadoArea(ev, area).estado !== 'na').sort((a, b) => a.inicio.localeCompare(b.inicio))
  const porConfirmar = visibles.flatMap(ev => opsDeArea(ev, area).filter(op => ev.acuses[area]?.[op.numero] !== op.versiones.at(-1).v)).length
  const pendientes = visibles.flatMap(ev => tareasDeEvento(ev).filter(t => t.area === area && !ev.hechas[t.id])).length

  return (
    <>
      <div className="intro">
        <div className="intro-num"><b>{porConfirmar}</b><span>OP por confirmar</span></div>
        <div className="intro-num"><b>{pendientes}</b><span>tareas pendientes</span></div>
        <div><b>Cómo usar esta vista</b>
          <span className="sub">1) Abre la OP y revisa qué le toca a {area}. 2) {esJefe(yo) ? 'Pulsa “Confirmar recibido”' : 'Tu jefe confirma el recibido'}: queda registro de qué versión vio {area} y cuándo. 3) Marca cada tarea antes de su fecha límite{esJefe(yo) ? ' y asigna quién la hace' : ''}; el evento pasa a “Lista” para tu área.</span>
          {!esJefe(yo) && <span className="sub"><Icono n="candado" s={11} /> Quién hace cada tarea y su fecha límite los define el jefe de {area}. Solo puedes marcar las que te asignó.</span>}</div>
      </div>
      {visibles.map(ev => (
        <div key={ev.id} className="caja">
          <div className="op-cab">
            <div className="evento-mini"><Cuenta d={diasHasta(ev.inicio)} />
              <div><h3><a onClick={() => abrirEvento(ev.id)}>{ev.nombre}</a></h3><span className="sub">{fecha(ev.inicio)} · {ev.lugar} · {ev.horario}</span></div></div>
            <Estado e={estadoArea(ev, area)} />
          </div>
          {opsDeArea(ev, area).map(op => {
            const vs = op.versiones, ult = vs.at(-1).v, vista = ev.acuses[area]?.[op.numero]
            const mias = tareasDeEvento(ev).filter(t => t.area === area && t.op === op.numero)
            const estado = vista === ult ? 'lista' : vista ? 'cambio' : 'pendiente'
            return (
              <div key={op.numero} className={`tarea ${estado}`}>
                <div className="tarea-info">
                  <b>{op.numero} · {op.cliente}</b>
                  <span className="sub">{op.descripcion}</span>
                  {estado === 'cambio' && <CambiosVersion de={vs.find(v => v.v === vista)} a={vs.at(-1)} titulo={`Cambió desde la v${vista} que confirmaste`} miArea={area} />}
                  {mias.length > 0 && <>
                    <span className="etiqueta">Te toca {estado !== 'lista' && (esJefe(yo) ? '(confirma primero el recibido)' : '(se habilita cuando el jefe confirme el recibido)')}</span>
                    {mias.map(t => (
                      <div key={t.id} className="fila-tarea">
                        <label className={`check ${ev.hechas[t.id] ? 'hecha' : ''}`}>
                          <input type="checkbox" checked={!!ev.hechas[t.id]} disabled={estado !== 'lista' || !puedeMarcar(ev, t, yo, usuarios)} title={puedeMarcar(ev, t, yo, usuarios) ? '' : 'Asignada a otra persona: solo ella o el jefe la marcan'} onChange={() => ev.hechas[t.id] ? setReabrir({ ev, t }) : dispatch({ type: 'tarea', eventoId: ev.id, tarea: t })} />
                          <span className="cap">{t.desc.toLowerCase()}</span>
                        </label>
                        <MetaTarea ev={ev} t={t} usuarios={usuarios} yo={yo} dispatch={dispatch} />
                        <ExtrasTarea ev={ev} t={t} yo={yo} usuarios={usuarios} dispatch={dispatch} />
                      </div>))}
                  </>}
                </div>
                <div className="tarea-acciones">
                  <button className="btn" onClick={() => verDoc({ kind: 'op', op, version: vs.at(-1) })}><Icono n="doc" s={13} />Ver OP</button>
                  {estado === 'lista'
                    ? <span className="badge lista"><Icono n="check" s={12} />Recibido v{ult}</span>
                    : !esJefe(yo) ? <span className="sub solo-jefe"><Icono n="candado" s={11} /> {estado === 'cambio' ? `Hay v${ult}: ` : ''}lo confirma el jefe de {area}</span>
                    : <button className={`btn ${estado === 'cambio' ? 'ambar' : 'primario'}`} onClick={() => dispatch({ type: 'acusar', eventoId: ev.id, op: op.numero, v: ult })}>
                        {estado === 'cambio' ? `Confirmar v${ult}` : 'Confirmar recibido'}</button>}
                </div>
              </div>
            )
          })}
          {(() => {
            const pl = tareasDeEvento(ev).filter(t => t.area === area && !t.op)
            if (!pl.length) return null
            const libre = tareaDesbloqueada(ev, pl[0])
            return (
              <div className={`tarea plantilla ${pl.every(t => ev.hechas[t.id]) ? 'lista' : ''}`}>
                <div className="tarea-info">
                  <b><Icono n="tareas" s={14} /> Tareas de {plantillaDe(ev.tipo).nombre.toLowerCase()}</b>
                  <span className="sub">No salen de la OP sino del tipo de evento. {libre ? '' : esJefe(yo) ? 'Confirma primero el recibido de tus OP.' : 'Se habilitan cuando el jefe confirme el recibido de las OP.'}</span>
                  {pl.map(t => (
                    <div key={t.id} className="fila-tarea">
                      <label className={`check ${ev.hechas[t.id] ? 'hecha' : ''}`}>
                        <input type="checkbox" checked={!!ev.hechas[t.id]} disabled={!libre || !puedeMarcar(ev, t, yo, usuarios)} title={puedeMarcar(ev, t, yo, usuarios) ? '' : 'Asignada a otra persona: solo ella o el jefe la marcan'} onChange={() => ev.hechas[t.id] ? setReabrir({ ev, t }) : dispatch({ type: 'tarea', eventoId: ev.id, tarea: t })} />
                        <span className="cap">{t.desc.toLowerCase()}</span><span className="tag tag-plantilla">Plantilla</span>
                      </label>
                      <MetaTarea ev={ev} t={t} usuarios={usuarios} yo={yo} dispatch={dispatch} />
                      <ExtrasTarea ev={ev} t={t} yo={yo} usuarios={usuarios} dispatch={dispatch} />
                    </div>))}
                </div>
              </div>)
          })()}
        </div>
      ))}
      {reabrir && <ReabrirTarea {...reabrir} dispatch={dispatch} cerrar={() => setReabrir(null)} />}
      {!visibles.length && <div className="caja vacio-doc"><Icono n="check" s={24} /><b>Tu área no participa en ningún evento próximo</b></div>}
    </>
  )
}
