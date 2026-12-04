import { diasHasta, diffLineas, estadoArea, fecha, opsDeArea, tareasDeEvento } from './data.js'
import { Cuenta, Estado, Icono } from './ui.jsx'
import { MetaTarea } from './Plazos.jsx'

export default function MisTareas({ yo, eventos, usuarios, dispatch, verDoc, abrirEvento }) {
  const area = yo.area
  const visibles = eventos.filter(ev => estadoArea(ev, area).estado !== 'na').sort((a, b) => a.inicio.localeCompare(b.inicio))
  const porConfirmar = visibles.flatMap(ev => opsDeArea(ev, area).filter(op => ev.acuses[area]?.[op.numero] !== op.versiones.at(-1).v)).length
  const pendientes = visibles.flatMap(ev => tareasDeEvento(ev).filter(t => t.area === area && !ev.hechas[t.id])).length

  return (
    <>
      <div className="intro">
        <div className="intro-num"><b>{porConfirmar}</b><span>OP por confirmar</span></div>
        <div className="intro-num"><b>{pendientes}</b><span>tareas pendientes</span></div>
        <div><b>Cómo usar esta vista</b>
          <span className="sub">1) Abre la OP y revisa qué le toca a {area}. 2) Pulsa “Confirmar recibido”: queda registro de qué versión viste y cuándo. 3) Marca cada tarea antes de su fecha límite y asigna quién la hace; el evento pasa a “Lista” para tu área.</span></div>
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
            const cambios = estado === 'cambio' ? diffLineas(vs.find(v => v.v === vista).lineas, vs.at(-1).lineas) : []
            return (
              <div key={op.numero} className={`tarea ${estado}`}>
                <div className="tarea-info">
                  <b>{op.numero} · {op.cliente}</b>
                  <span className="sub">{op.descripcion}</span>
                  {cambios.length > 0 && <div className="aviso compacto"><Icono n="cambio" s={14} /><div><b>Cambió desde la v{vista} que confirmaste:</b>
                    <ul className="simple">{cambios.map((c, i) => <li key={i}>{c.tipo === 'nueva' ? `Se agregó ${c.l.formato.toLowerCase()}` : c.tipo === 'cambio' ? `${c.l.formato.toLowerCase()}: de ${c.antes} a ${c.l.cant}` : `Se quitó ${c.l.formato.toLowerCase()}`}</li>)}</ul></div></div>}
                  {mias.length > 0 && <>
                    <span className="etiqueta">Te toca {estado !== 'lista' && '(confirma primero el recibido)'}</span>
                    {mias.map(t => (
                      <div key={t.id} className="fila-tarea">
                        <label className={`check ${ev.hechas[t.id] ? 'hecha' : ''}`}>
                          <input type="checkbox" checked={!!ev.hechas[t.id]} disabled={estado !== 'lista'} onChange={() => dispatch({ type: 'tarea', eventoId: ev.id, tarea: t })} />
                          <span className="cap">{t.desc.toLowerCase()}</span>
                        </label>
                        <MetaTarea ev={ev} t={t} usuarios={usuarios} editable dispatch={dispatch} />
                      </div>))}
                  </>}
                </div>
                <div className="tarea-acciones">
                  <button className="btn" onClick={() => verDoc({ kind: 'op', op, version: vs.at(-1) })}><Icono n="doc" s={13} />Ver OP</button>
                  {estado === 'lista'
                    ? <span className="badge lista"><Icono n="check" s={12} />Recibido v{ult}</span>
                    : <button className={`btn ${estado === 'cambio' ? 'ambar' : 'primario'}`} onClick={() => dispatch({ type: 'acusar', eventoId: ev.id, op: op.numero, v: ult })}>
                        {estado === 'cambio' ? `Confirmar v${ult}` : 'Confirmar recibido'}</button>}
                </div>
              </div>
            )
          })}
        </div>
      ))}
      {!visibles.length && <div className="caja vacio-doc"><Icono n="check" s={24} /><b>Tu área no participa en ningún evento próximo</b></div>}
    </>
  )
}
