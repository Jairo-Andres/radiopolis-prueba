import { useState } from 'react'
import { AREAS, diasHasta, dias, estadoArea, fecha, iniciales, opsDeArea } from './data.js'
import { Anillo, Cuenta, ESTADOS, Icono } from './ui.jsx'

const enRiesgo = ev => diasHasta(ev.inicio) <= 3 && AREAS.some(a => ['pendiente', 'cambio'].includes(estadoArea(ev, a).estado))
const lista = ev => AREAS.every(a => ['lista', 'na'].includes(estadoArea(ev, a).estado))

function Kpi({ icono, valor, label, nota, tono = '', activo, onClick }) {
  return (
    <button className={`kpi ${tono} ${activo ? 'activo' : ''}`} onClick={onClick}>
      <div className="kpi-icono"><Icono n={icono} s={18} /></div>
      <div><b>{valor}</b><span>{label}</span><small>{nota}</small></div>
    </button>
  )
}

export default function Panel({ eventos, abrir, puedeCrear, crear }) {
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [area, setArea] = useState('')

  const pendientes = eventos.flatMap(ev => AREAS.map(a => ({ ev, a, e: estadoArea(ev, a) })))
    .filter(x => ['pendiente', 'cambio'].includes(x.e.estado))
    .sort((x, y) => diasHasta(x.ev.inicio) - diasHasta(y.ev.inicio))
  const actividad = eventos.flatMap(ev => ev.ops.flatMap(op => op.versiones.map(v => ({ ev, op, v }))))
    .sort((a, b) => b.v.fecha.localeCompare(a.v.fecha)).slice(0, 5)

  const texto = q.trim().toLowerCase()
  const visibles = [...eventos].sort((a, b) => a.inicio.localeCompare(b.inicio)).filter(ev =>
    (!texto || [ev.nombre, ev.lugar, ...ev.ops.flatMap(o => [o.numero, o.cliente, o.agencia])].some(t => t.toLowerCase().includes(texto))) &&
    (filtro === 'todos' || (filtro === 'riesgo' && enRiesgo(ev)) || (filtro === 'pendientes' && !lista(ev)) || (filtro === 'listos' && lista(ev))) &&
    (!area || opsDeArea(ev, area).length > 0))

  const toggle = f => setFiltro(filtro === f ? 'todos' : f)

  return (
    <>
      <div className="kpis">
        <Kpi icono="calendario" valor={eventos.length} label="Eventos próximos" nota="Clic para ver todos" activo={filtro === 'todos'} onClick={() => setFiltro('todos')} />
        <Kpi icono="alerta" valor={eventos.filter(enRiesgo).length} label="Eventos en riesgo" nota="≤ 3 días y áreas sin confirmar" tono="rojo" activo={filtro === 'riesgo'} onClick={() => toggle('riesgo')} />
        <Kpi icono="usuario" valor={eventos.filter(e => !lista(e)).length} label="Con trabajo pendiente" nota={`${pendientes.length} confirmaciones por hacer`} tono="ambar" activo={filtro === 'pendientes'} onClick={() => toggle('pendientes')} />
        <Kpi icono="check" valor={eventos.filter(lista).length} label="Eventos listos" nota="Todas las áreas listas" tono="verde" activo={filtro === 'listos'} onClick={() => toggle('listos')} />
      </div>

      <div className="columnas">
        <div>
          <div className="barra-filtros">
            <label className="buscador"><Icono n="buscar" s={15} />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar evento, cliente, agencia u OP…" /></label>
            <select value={area} onChange={e => setArea(e.target.value)}>
              <option value="">Todas las áreas</option>
              {AREAS.map(a => <option key={a} value={a}>Donde participa {a}</option>)}
            </select>
            {puedeCrear && <button className="btn primario" onClick={crear}><Icono n="mas" s={14} />Nuevo evento</button>}
          </div>
          {(filtro !== 'todos' || texto || area) && (
            <p className="sub filtros-activos">{visibles.length} de {eventos.length} eventos ·{' '}
              <a onClick={() => { setFiltro('todos'); setQ(''); setArea('') }}>Quitar filtros</a></p>)}
          <div className="lista-eventos">
            {visibles.map(ev => {
              const est = AREAS.map(a => ({ a, e: estadoArea(ev, a) })).filter(x => x.e.estado !== 'na')
              const listas = est.filter(x => x.e.estado === 'lista').length
              return (
                <button key={ev.id} className="fila-evento" onClick={() => abrir(ev.id)}>
                  <Cuenta d={diasHasta(ev.inicio)} />
                  <div className="fila-info">
                    <b>{ev.nombre}</b>
                    <p className="resumen">{ev.descripcion}</p>
                    <span className="meta"><Icono n="calendario" s={13} />{fecha(ev.inicio)}{ev.fin !== ev.inicio && ` – ${fecha(ev.fin)}`}<Icono n="lugar" s={13} />{ev.lugar}<Icono n="doc" s={13} />{ev.ops.length} OP · {ev.documentos.length} docs</span>
                    <div className="puntos">
                      {est.length ? est.map(x => <span key={x.a} className={`punto ${x.e.estado}`} title={`${x.a}: ${ESTADOS[x.e.estado].label}`}>{iniciales(x.a)}</span>)
                        : <span className="sub">Sin OP cargadas todavía</span>}
                    </div>
                  </div>
                  <div className="fila-avance"><Anillo valor={listas} total={est.length} /><span className="sub">áreas listas</span></div>
                  <Icono n="flecha" />
                </button>
              )
            })}
            {!visibles.length && <div className="vacio-doc"><Icono n="buscar" s={24} /><b>No hay eventos con esos filtros</b></div>}
          </div>
          <p className="leyenda">
            {['lista', 'proceso', 'pendiente', 'cambio'].map(k => <span key={k}><span className={`punto mini ${k}`} />{ESTADOS[k].label}</span>)}
          </p>
        </div>

        <aside>
          <div className="caja">
            <h3><Icono n="alerta" /> Requiere atención</h3>
            {pendientes.length === 0 && <p className="sub">Todo al día.</p>}
            <ul className="atencion">
              {pendientes.slice(0, 6).map((x, i) => (
                <li key={i} onClick={() => abrir(x.ev.id)}>
                  <span className={`avatar ${x.e.estado}`}>{iniciales(x.a)}</span>
                  <div><b>{x.a}</b> · {x.e.texto}<span className="sub">{x.ev.nombre} · faltan {dias(diasHasta(x.ev.inicio))}</span></div>
                </li>))}
            </ul>
          </div>
          <div className="caja">
            <h3><Icono n="reloj" /> Últimas OP recibidas</h3>
            <ul className="timeline">
              {actividad.map((x, i) => (
                <li key={i}><span className="sub">{fecha(x.v.fecha)}</span>
                  <div><b>{x.op.numero} v{x.v.v}</b> {x.v.v > 1 ? 'ajustada' : 'emitida'}<span className="sub">{x.ev.nombre}</span></div></li>))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  )
}
