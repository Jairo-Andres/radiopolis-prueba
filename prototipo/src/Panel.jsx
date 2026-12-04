import { useState } from 'react'
import { AREAS, HOY, areasDeLinea, cuando, diasHasta, docsFaltantes, RESPONSABLE_DOC, esJefe, pendientesDe, responsableDe, estadoArea, fecha, iniciales, opsDeArea, pendientesDeArea, pesos, tareasDeEvento } from './data.js'
import { Anillo, Cuenta, ESTADOS, Estado, Icono } from './ui.jsx'

const enRiesgo = ev => diasHasta(ev.inicio) <= 3 && AREAS.some(a => ['pendiente', 'cambio'].includes(estadoArea(ev, a).estado))
const lista = ev => ev.ops.length > 0 && AREAS.every(a => ['lista', 'na'].includes(estadoArea(ev, a).estado))

// Perfil de panel según quién entra: operativo (BTL, Técnica, Radio, Digital), coordinador (Pauta), comercial o admin
export const perfilDe = yo => yo.rol === 'admin' ? 'admin' : yo.area === 'Pauta' ? 'coordinador' : yo.area === 'Comercial' ? 'comercial' : 'operativo'

function Kpi({ icono, valor, label, nota, tono = '', activo, onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag className={`kpi ${tono} ${activo ? 'activo' : ''} ${onClick ? 'clic' : ''}`} onClick={onClick}>
      <div className="kpi-icono"><Icono n={icono} s={18} /></div>
      <div><b>{valor}</b><span>{label}</span><small>{nota}</small></div>
    </Tag>
  )
}

function FilaEvento({ ev, yo, perfil, abrir, verValores }) {
  const est = AREAS.map(a => ({ a, e: estadoArea(ev, a) })).filter(x => x.e.estado !== 'na')
  const listas = est.filter(x => x.e.estado === 'lista').length
  const mio = yo.area && estadoArea(ev, yo.area)
  const valor = ev.ops.reduce((s, op) => s + op.versiones.at(-1).lineas.reduce((t, l) => t + l.neto, 0), 0)
  return (
    <button className="fila-evento" onClick={() => abrir(ev.id)}>
      <Cuenta d={diasHasta(ev.inicio)} />
      <div className="fila-info">
        <div className="fila-titulo"><b>{ev.nombre}</b>{ev.cerrado && <span className="badge lista">Cerrado</span>}{perfil === 'operativo' && mio && <span className="tu-estado">Tu área: <Estado e={mio} /></span>}</div>
        <p className="resumen">{ev.descripcion}</p>
        <span className="meta"><Icono n="calendario" s={13} />{fecha(ev.inicio)}{ev.fin !== ev.inicio && ` – ${fecha(ev.fin)}`} ({cuando(diasHasta(ev.inicio))})<Icono n="lugar" s={13} />{ev.lugar}
          {perfil === 'comercial' && verValores ? <><Icono n="rayo" s={13} />{pesos(valor)}</> : <><Icono n="doc" s={13} />{ev.ops.length} OP · {ev.documentos.length} docs</>}</span>
        <div className="puntos">
          {est.length ? est.map(x => <span key={x.a} className={`punto ${x.e.estado} ${x.a === yo.area ? 'yo' : ''}`} title={`${x.a}: ${ESTADOS[x.e.estado].label}`}>{iniciales(x.a)}</span>)
            : <span className="sub">Sin OP cargadas todavía</span>}
        </div>
      </div>
      <div className="fila-avance"><Anillo valor={listas} total={est.length} /><span className="sub">áreas listas</span></div>
      <Icono n="flecha" />
    </button>
  )
}

export default function Panel({ s, yo, verValores, dispatch, abrir, puedeCrear, crear, irTareas }) {
  const perfil = perfilDe(yo)
  const { eventos } = s
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [soloMios, setSoloMios] = useState(true)
  const area = yo.area

  // ---------- KPIs por perfil ----------
  const misEventos = area ? eventos.filter(ev => opsDeArea(ev, area).length) : eventos
  const porConfirmar = area ? misEventos.flatMap(ev => pendientesDeArea(ev, area).filter(p => p.tipo !== 'tareas')).length : 0
  const jefe = esJefe(yo)
  const tareasPend = area ? misEventos.reduce((n, ev) => n + tareasDeEvento(ev).filter(t => t.area === area && !ev.hechas[t.id] && (jefe || responsableDe(ev, t, s.usuarios)?.id === yo.id)).length, 0) : 0
  const proximo = [...misEventos].sort((a, b) => a.inicio.localeCompare(b.inicio))[0]
  const confirmacionesOtras = eventos.flatMap(ev => AREAS.map(a => estadoArea(ev, a))).filter(e => ['pendiente', 'cambio'].includes(e.estado)).length
  const lineas = eventos.flatMap(ev => ev.ops.flatMap(op => op.versiones.at(-1).lineas))
  const sinRegla = lineas.filter(l => !areasDeLinea(l).length).length
  const valorTotal = lineas.reduce((t, l) => t + l.neto, 0)
  const clientes = new Set(eventos.flatMap(ev => ev.ops.map(o => o.cliente)))
  const conFaltantes = eventos.filter(ev => docsFaltantes(ev).length)
  const accionesHoy = s.auditoria.filter(a => a.fecha.startsWith(HOY)).length
  const toggle = f => setFiltro(filtro === f ? 'todos' : f)

  const KPIS = {
    operativo: [
      <Kpi key="1" icono="alerta" valor={porConfirmar} label="OP por confirmar" nota={jefe ? 'Nuevas o que cambiaron' : `Las confirma el jefe de ${area}`} tono={porConfirmar ? (jefe ? 'rojo' : 'ambar') : 'verde'} activo={filtro === 'mias'} onClick={() => toggle('mias')} />,
      <Kpi key="2" icono="tareas" valor={tareasPend} label={jefe ? 'Tareas pendientes' : 'Tareas asignadas a ti'} nota={jefe ? `De ${area} en todos los eventos` : 'Pendientes en todos los eventos'} tono={tareasPend ? 'ambar' : 'verde'} onClick={irTareas} />,
      <Kpi key="3" icono="calendario" valor={misEventos.length} label="Eventos donde participas" nota={`De ${eventos.length} eventos próximos`} />,
      <Kpi key="4" icono="reloj" valor={proximo ? diasHasta(proximo.inicio) : '—'} label="Días para tu próximo evento" nota={proximo?.nombre || 'Sin eventos'} tono={proximo && diasHasta(proximo.inicio) <= 3 ? 'rojo' : ''} onClick={proximo && (() => abrir(proximo.id))} />,
    ],
    coordinador: [
      <Kpi key="1" icono="alerta" valor={eventos.filter(enRiesgo).length} label="Eventos en riesgo" nota="≤ 3 días y áreas sin confirmar" tono="rojo" activo={filtro === 'riesgo'} onClick={() => toggle('riesgo')} />,
      <Kpi key="2" icono="usuario" valor={confirmacionesOtras} label="Áreas por confirmar" nota="Envíales un recordatorio" tono="ambar" activo={filtro === 'pendientes'} onClick={() => toggle('pendientes')} />,
      <Kpi key="3" icono="doc" valor={conFaltantes.length} label="Eventos con documentos faltantes" nota="Sin cotización BTL u orden del cliente" tono={conFaltantes.length ? 'ambar' : 'verde'} activo={filtro === 'docs'} onClick={() => toggle('docs')} />,
      <Kpi key="4" icono="check" valor={eventos.filter(lista).length} label="Eventos listos" nota="Todas las áreas listas" tono="verde" activo={filtro === 'listos'} onClick={() => toggle('listos')} />,
    ],
    comercial: [
      <Kpi key="1" icono="rayo" valor={verValores ? pesos(valorTotal).replace('$ ', '$') : '•••'} label="Valor neto vendido" nota={verValores ? 'Eventos próximos' : 'Valores ocultos'} />,
      <Kpi key="2" icono="usuario" valor={clientes.size} label="Clientes patrocinando" nota={`En ${eventos.filter(e => e.ops.length).length} eventos`} />,
      <Kpi key="3" icono="alerta" valor={eventos.filter(enRiesgo).length} label="Eventos en riesgo" nota="Lo que se vendió podría no ejecutarse" tono="rojo" activo={filtro === 'riesgo'} onClick={() => toggle('riesgo')} />,
      <Kpi key="4" icono="doc" valor={eventos.filter(ev => ev.ops.length && !ev.documentos.some(d => d.tipo === 'Orden del cliente')).length} label="Sin orden del cliente" nota="Comercial debe adjuntarla" tono="ambar" activo={filtro === 'docs'} onClick={() => toggle('docs')} />,
    ],
    admin: [
      <Kpi key="1" icono="usuario" valor={s.usuarios.filter(u => u.activo).length} label="Usuarios activos" nota={`${s.usuarios.filter(u => !u.activo).length} inactivos`} />,
      <Kpi key="2" icono="reloj" valor={accionesHoy} label="Acciones registradas hoy" nota="En la auditoría" />,
      <Kpi key="3" icono="engranaje" valor={sinRegla} label="Líneas de OP sin regla" nota={sinRegla ? 'Nadie recibe esas tareas' : 'Todas las líneas tienen área'} tono={sinRegla ? 'rojo' : 'verde'} />,
      <Kpi key="4" icono="doc" valor={conFaltantes.length} label="Eventos con documentos faltantes" nota="Calidad de la información" tono={conFaltantes.length ? 'ambar' : 'verde'} activo={filtro === 'docs'} onClick={() => toggle('docs')} />,
    ],
  }

  // ---------- Lista ----------
  const texto = q.trim().toLowerCase()
  const visibles = [...eventos].sort((a, b) => a.inicio.localeCompare(b.inicio)).filter(ev =>
    (!texto || [ev.nombre, ev.lugar, ...ev.ops.flatMap(o => [o.numero, o.cliente, o.agencia])].some(t => t.toLowerCase().includes(texto))) &&
    (perfil !== 'operativo' || !soloMios || opsDeArea(ev, area).length) &&
    (filtro === 'todos' || (filtro === 'riesgo' && enRiesgo(ev)) || (filtro === 'pendientes' && !lista(ev) && ev.ops.length) ||
      (filtro === 'listos' && lista(ev)) || (filtro === 'docs' && docsFaltantes(ev).length) ||
      (filtro === 'mias' && pendientesDeArea(ev, area).some(p => p.tipo !== 'tareas'))))
  const hayFiltros = filtro !== 'todos' || texto

  // ---------- Columna lateral ----------
  const yaRecordado = (a, evId) => s.notificaciones.some(n => n.tipo === 'recordatorio' && n.area === a && n.eventoId === evId && n.fecha.startsWith(HOY))
  const porPerseguir = eventos.flatMap(ev => AREAS.map(a => ({ ev, a, e: estadoArea(ev, a) })))
    .filter(x => ['pendiente', 'cambio'].includes(x.e.estado)).sort((x, y) => diasHasta(x.ev.inicio) - diasHasta(y.ev.inicio))
  const misAcciones = area ? [...misEventos].sort((a, b) => a.inicio.localeCompare(b.inicio))
    .flatMap(ev => pendientesDe(ev, yo, s.usuarios).map(p => ({ ...p, ev }))) : []

  return (
    <>
      <div className="kpis">{KPIS[perfil]}</div>

      <div className="columnas">
        <div>
          <div className="barra-filtros">
            <label className="buscador"><Icono n="buscar" s={15} />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar evento, cliente, agencia u OP…" /></label>
            {perfil === 'operativo' && <label className="interruptor"><input type="checkbox" checked={soloMios} onChange={e => setSoloMios(e.target.checked)} />Solo donde participa {area}</label>}
            {puedeCrear && <button className="btn primario" onClick={crear}><Icono n="mas" s={14} />Nuevo evento</button>}
          </div>
          {hayFiltros && <p className="sub filtros-activos">Mostrando {visibles.length} de {eventos.length} eventos · <a onClick={() => { setFiltro('todos'); setQ('') }}>Quitar filtros</a></p>}
          <div className="lista-eventos">
            {visibles.map(ev => <FilaEvento key={ev.id} ev={ev} yo={yo} perfil={perfil} abrir={abrir} verValores={verValores} />)}
            {!visibles.length && <div className="caja vacio-doc"><Icono n={hayFiltros ? 'buscar' : 'check'} s={24} /><b>{hayFiltros ? 'No hay eventos con esos filtros' : 'No hay eventos para mostrar'}</b></div>}
          </div>
          <p className="leyenda">{['lista', 'proceso', 'pendiente', 'cambio'].map(k => <span key={k}><span className={`punto mini ${k}`} />{ESTADOS[k].label}</span>)}
            {perfil === 'operativo' && <span><span className="punto mini yo" />Tu área</span>}</p>
        </div>

        <aside>
          {perfil === 'operativo' && (
            <div className="caja">
              <h3><Icono n="tareas" /> Lo que te toca hacer</h3>
              {!misAcciones.length && <p className="ok-texto"><Icono n="check" s={14} /> {jefe ? `${area} está al día en todos sus eventos.` : 'No tienes tareas pendientes asignadas.'}</p>}
              <ul className="acciones-lista">
                {misAcciones.map((p, i) => (
                  <li key={i} className={`${p.tipo} ${p.vencidas ? 'vencida' : ''}`}>
                    <div><b>{p.texto}</b><span className="sub">{p.ev.nombre} · {cuando(diasHasta(p.ev.inicio))}</span></div>
                    {p.tipo === 'tareas' ? <button className="btn chico" onClick={irTareas}>Ir</button>
                      : <button className={`btn chico ${p.tipo === 'cambio' ? 'ambar' : 'primario'}`} onClick={irTareas}>{p.tipo === 'cambio' ? 'Revisar' : 'Confirmar'}</button>}
                  </li>))}
              </ul>
            </div>)}

          {(perfil === 'coordinador' || perfil === 'comercial') && (
            <div className="caja">
              <h3><Icono n="alerta" /> {perfil === 'coordinador' ? 'Recordatorio por áreas' : 'Riesgos de ejecución'}</h3>
              <p className="sub">{perfil === 'coordinador' ? 'Áreas que no han confirmado la OP vigente. El recordatorio les llega como notificación.' : 'Áreas que aún no confirman lo que vendiste.'}</p>
              {!porPerseguir.length && <p className="ok-texto"><Icono n="check" s={14} /> Todas las áreas confirmaron.</p>}
              <ul className="atencion">
                {porPerseguir.slice(0, 7).map((x, i) => (
                  <li key={i}>
                    <span className={`avatar ${x.e.estado}`}>{iniciales(x.a)}</span>
                    <div onClick={() => abrir(x.ev.id)}><b>{x.a}</b> · {x.e.texto}<span className="sub">{x.ev.nombre} · {cuando(diasHasta(x.ev.inicio))}</span></div>
                    {perfil === 'coordinador' && (yaRecordado(x.a, x.ev.id)
                      ? <span className="badge lista">Recordado</span>
                      : <button className="btn chico" onClick={() => dispatch({ type: 'recordar', area: x.a, eventoId: x.ev.id, texto: x.e.texto })}>Recordar</button>)}
                  </li>))}
              </ul>
            </div>)}

          {perfil === 'comercial' && (
            <div className="caja">
              <h3><Icono n="usuario" /> Patrocinios vendidos</h3>
              <ul className="docs">{eventos.flatMap(ev => ev.ops.map(op => ({ ev, op }))).map(({ ev, op }) => (
                <li key={op.numero} className="abrible" onClick={() => abrir(ev.id)}>
                  <Icono n="doc" s={14} /><div>{op.cliente}<span className="sub">{op.numero} · {ev.nombre}</span></div>
                  {verValores && <span className="sub nowrap">{pesos(op.versiones.at(-1).lineas.reduce((t, l) => t + l.neto, 0))}</span>}</li>))}</ul>
            </div>)}

          {perfil === 'admin' && <>
            <div className="caja">
              <h3><Icono n="engranaje" /> Calidad de la información</h3>
              <ul className="simple calidad">
                {sinRegla > 0 && <li className="mal"><Icono n="alerta" s={13} />{sinRegla} líneas de OP no tienen regla de asignación</li>}
                {conFaltantes.map(ev => <li key={ev.id} className="medio con-acciones"><Icono n="doc" s={13} />
                  <div><a onClick={() => abrir(ev.id)}>{ev.nombre}</a>: falta {docsFaltantes(ev).join(' y ').toLowerCase()}
                    <div className="fila-btns">{docsFaltantes(ev).map(t => <button key={t} className="btn chico" onClick={() => dispatch({ type: 'pedirDoc', eventoId: ev.id, tipo: t })}>Pedir a {RESPONSABLE_DOC[t]}</button>)}</div></div></li>)}
                {eventos.filter(ev => !ev.ops.length).map(ev => <li key={ev.id} className="medio"><Icono n="calendario" s={13} />{ev.nombre}: sin OP cargadas</li>)}
                {!sinRegla && !conFaltantes.length && <li className="bien"><Icono n="check" s={13} />Sin problemas detectados</li>}
              </ul>
            </div>
            <div className="caja">
              <h3><Icono n="reloj" /> Actividad reciente</h3>
              <ul className="timeline">{s.auditoria.slice(0, 6).map((a, i) => (
                <li key={i}><span className="sub">{fecha(a.fecha)}</span><div><b>{a.usuario}</b> · {a.accion.toLowerCase()}<span className="sub">{a.detalle}</span></div></li>))}</ul>
            </div>
          </>}
        </aside>
      </div>
    </>
  )
}
