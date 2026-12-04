import { useState } from 'react'
import { FichaLinea, ExtrasTarea } from './Ficha.jsx'
import { esJefe, RESPONSABLE_DOC, puedeMarcar, AREAS, AREAS_CON_VALORES, PERMISOS, plantillaDe, tareaDesbloqueada, cumplimiento, QUE_HACE, areasDeLinea, diasHasta, diffLineas, estadoArea, docsFaltantes, fecha, iniciales, opsDeArea, pendientesDeArea, pesos, tareasDeEvento } from './data.js'
import { Anillo, CambiosVersion, Cuenta, Estado, Icono, Lineas, Modal, descargarCSV, filasConfirmaciones } from './ui.jsx'
import { Hilo, noLeidos } from './Conversaciones.jsx'
import { MetaTarea, ReabrirTarea } from './Plazos.jsx'
import Ejecucion from './Cierre.jsx'

function Adjuntar({ ev, cerrar, dispatch, tipoInicial = 'Cotización BTL' }) {
  const [tipo, setTipo] = useState(tipoInicial)
  const [archivo, setArchivo] = useState(null)
  const [resumen, setResumen] = useState('')
  const guardar = () => {
    const nombre = archivo.name.replace(/\.pdf$/i, '')
    dispatch({ type: 'adjuntar', eventoId: ev.id, doc: {
      id: `u${Date.now()}`, tipo, nombre, fecha: new Date().toISOString().slice(0, 10), autor: 'Cargado en la demo',
      pdf: URL.createObjectURL(archivo), conValores: tipo === 'Cotización BTL', resumen: resumen || 'Documento adjuntado manualmente.', items: [] } })
    cerrar()
  }
  return (
    <Modal titulo={<><Icono n="subir" />Adjuntar documento a {ev.nombre}</>} sub="Junta en el evento lo que antes llegaba por correo." cerrar={cerrar} ancho={560}>
      <div className="form">
        <label>Tipo de documento
          <select value={tipo} onChange={e => setTipo(e.target.value)}>
            <option>Cotización BTL</option><option>Orden del cliente</option><option>Rider técnico</option><option>Otro</option>
          </select></label>
        <label>Archivo PDF
          <input type="file" accept="application/pdf" onChange={e => setArchivo(e.target.files[0] || null)} />
          <span className="sub">Prueba con cualquier PDF: se podrá abrir en el visor. En la demo no se guarda en ningún servidor.</span></label>
        <label>¿Qué contiene? (opcional)
          <input value={resumen} onChange={e => setResumen(e.target.value)} placeholder="Ej.: rider de sonido de la tarima" /></label>
        {tipo === 'Cotización BTL' && <p className="aviso-mini"><Icono n="candado" s={12} /> Las cotizaciones tienen valores: solo Comercial, Pauta y BTL podrán abrir el PDF.</p>}
        <div className="acciones"><button className="btn primario" disabled={!archivo} onClick={guardar}>Adjuntar</button><button className="btn" onClick={cerrar}>Cancelar</button></div>
      </div>
    </Modal>
  )
}

export default function Detalle({ s, ev, yo, verValores, verDoc, dispatch, irConversacion, tabInicial = 'resumen' }) {
  const [tab, setTab] = useState(tabInicial)
  const textoOculto = AREAS_CON_VALORES.includes(yo.area) ? 'Ocultaste los valores (actívalos en el menú lateral)' : 'Valores visibles solo para Comercial, Pauta y BTL'
  const [adjuntar, setAdjuntar] = useState(false)
  const [reabrir, setReabrir] = useState(null)
  const [recordados, setRecordados] = useState([])
  const estados = AREAS.map(a => ({ a, e: estadoArea(ev, a) }))
  const activas = estados.filter(x => x.e.estado !== 'na')
  const listas = activas.filter(x => x.e.estado === 'lista').length
  const faltan = activas.filter(x => x.e.estado !== 'lista')
  const total = ev.ops.reduce((s, op) => s + op.versiones.at(-1).lineas.reduce((t, l) => t + l.neto, 0), 0)
  const tareas = tareasDeEvento(ev)
  const puedeAdjuntar = PERMISOS.adjuntar.includes(yo.area)

  const TABS = [['resumen', 'Resumen'], ['ops', `Órdenes de pauta · ${ev.ops.length}`], ['tareas', `Tareas · ${tareas.filter(t => ev.hechas[t.id]).length}/${tareas.length}`],
    ['ejecucion', `Ejecución · ${cumplimiento(ev)} %`], ['chat', `Conversación · ${ev.comentarios.length}${noLeidos(s, yo, ev.id) ? ` (${noLeidos(s, yo, ev.id)} nuevos)` : ''}`], ['acuses', 'Confirmaciones']]

  return (
    <>
      <div className="hero">
        <Cuenta d={diasHasta(ev.inicio)} />
        <div className="hero-info">
          <h1>{ev.nombre}</h1>
          <span className="meta"><Icono n="calendario" s={14} />{fecha(ev.inicio)} – {fecha(ev.fin)}<Icono n="lugar" s={14} />{ev.lugar}<Icono n="usuario" s={14} />Responsable: {ev.responsable}</span>
          <div className="chips">{plantillaDe(ev.tipo) && <span className="chip tipo"><Icono n="tareas" s={12} />{plantillaDe(ev.tipo).nombre}</span>}{ev.ops.map(op => <span key={op.numero} className="chip">{op.cliente}</span>)}
            {!ev.ops.length && <span className="chip gris">Sin patrocinadores todavía</span>}</div>
        </div>
        <div className="hero-dato"><Anillo valor={listas} total={activas.length} /><span className="sub">áreas listas</span></div>
        <div className="hero-dato">
          {verValores ? <><b>{pesos(total)}</b><span className="sub">valor neto vendido</span></>
            : <><Icono n="candado" s={20} /><span className="sub">{AREAS_CON_VALORES.includes(yo.area) ? <>Valores<br />ocultos</> : <>Valores ocultos<br />para tu área</>}</span></>}
        </div>
      </div>

      <div className="tabs">{TABS.map(([k, t]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>

      {tab === 'resumen' && (
        <div className="columnas">
          <div>
            <div className="caja">
              <h3>Sobre el evento</h3>
              <p className="descripcion">{ev.descripcion}</p>
              <span className="meta"><Icono n="reloj" s={13} />{ev.horario}</span>
              <div className="patrocinios">
                {ev.ops.map(op => (
                  <div key={op.numero} className="patrocinio">
                    <div><b>{op.cliente}</b><span className="sub">{op.numero} · v{op.versiones.at(-1).v} · {op.periodo}</span></div>
                    <p>{op.descripcion}</p>
                    <button className="btn chico" onClick={() => verDoc({ kind: 'op', op, version: op.versiones.at(-1) })}><Icono n="doc" s={13} />Ver OP</button>
                  </div>))}
                {!ev.ops.length && <p className="sub">Aún no hay OP. Pauta las carga desde “Cargar OP” y la IA sugiere este evento.</p>}
              </div>
            </div>
            <div className="seccion-cab"><h2>Preparación por área</h2><a onClick={() => setTab('tareas')}>Ver tareas →</a></div>
            <div className="grid-areas">
              {estados.map(({ a, e }) => (
                <div key={a} className={`area-card ${e.estado}`}>
                  <div className="area-cab"><span className={`avatar ${e.estado}`}>{iniciales(a)}</span><div><b>{a}</b><span className="sub">{QUE_HACE[a]}</span></div></div>
                  <Estado e={e} />
                  {!['lista', 'na'].includes(e.estado) && <p className="sub">{e.texto}</p>}
                  {yo.area === 'Pauta' && ['pendiente', 'cambio'].includes(e.estado) && a !== 'Pauta' && (
                    recordados.includes(a) ? <span className="sub"><Icono n="check" s={12} /> Recordatorio enviado</span>
                      : <button className="btn chico" onClick={() => { dispatch({ type: 'recordar', area: a, eventoId: ev.id, texto: e.texto }); setRecordados([...recordados, a]) }}><Icono n="campana" s={12} />Recordar</button>)}
                  {a === yo.area && e.estado !== 'lista' && e.estado !== 'na' && <button className="btn chico primario" onClick={() => setTab('tareas')}>{e.estado === 'proceso' ? 'Ver mis tareas' : 'Confirmar mi parte'}</button>}
                </div>))}
            </div>
          </div>
          <aside>
            {yo.area && opsDeArea(ev, yo.area).length > 0 && (() => {
              const mias = pendientesDeArea(ev, yo.area)
              return (
                <div className={`caja tu-parte ${mias.length ? '' : 'caja-ok'}`}>
                  <h3><Icono n="usuario" /> Tu parte · {yo.area}</h3>
                  {mias.length ? <ul className="acciones-lista">{mias.map((p, i) => (
                    <li key={i} className={p.tipo}><div><b>{p.texto}</b></div>
                      {p.op ? <div className="fila-btns">
                        <button className="btn chico" onClick={() => verDoc({ kind: 'op', op: p.op, version: p.op.versiones.at(-1) })}>Ver</button>
                        {esJefe(yo) ? <button className={`btn chico ${p.tipo === 'cambio' ? 'ambar' : 'primario'}`} onClick={() => dispatch({ type: 'acusar', eventoId: ev.id, op: p.op.numero, v: p.op.versiones.at(-1).v })}>Confirmar</button> : <span className="sub solo-jefe"><Icono n="candado" s={11} /> Lo confirma el jefe de {yo.area}</span>}</div>
                        : <button className="btn chico" onClick={() => setTab('tareas')}>Ir</button>}
                    </li>))}</ul>
                    : <p className="ok-texto"><Icono n="check" s={14} /> Confirmaste todo y terminaste tus tareas.</p>}
                </div>)
            })()}
            {activas.length > 0 && <div className={`caja ${faltan.length ? 'caja-alerta' : 'caja-ok'}`}>
              <h3><Icono n={faltan.length ? 'alerta' : 'check'} /> {faltan.length ? `Faltan ${faltan.length} ${faltan.length === 1 ? 'área' : 'áreas'}` : 'Evento listo'}</h3>
              <ul className="simple">{faltan.map(x => <li key={x.a}><b>{x.a}</b>: {x.e.texto.charAt(0).toLowerCase() + x.e.texto.slice(1)}</li>)}</ul>
            </div>}
            {ev.comentarios.some(c => c.acuerdo) && <div className="caja">
              <div className="caja-cab"><h3><Icono n="check" /> Acuerdos</h3><a onClick={() => setTab('chat')}>Ver conversación →</a></div>
              <ul className="simple acuerdos">{ev.comentarios.filter(c => c.acuerdo).map(c => <li key={c.id}><b>{c.area}:</b> {c.texto}</li>)}</ul>
            </div>}
            <div className="caja">
              <div className="caja-cab"><h3><Icono n="doc" /> Documentos</h3>
                {puedeAdjuntar && <button className="btn chico" onClick={() => setAdjuntar(true)}><Icono n="mas" s={12} />Adjuntar</button>}</div>
              <ul className="docs">
                {ev.ops.map(op => <li key={op.numero} className="abrible" onClick={() => verDoc({ kind: 'op', op, version: op.versiones.at(-1) })}>
                  <Icono n="doc" s={14} /><div>{op.numero} · v{op.versiones.at(-1).v}<span className="sub">Orden de pauta · {op.cliente.split(' ')[0]}</span></div><span className="ver">Ver</span></li>)}
                {ev.documentos.map(d => <li key={d.id} className="abrible" onClick={() => verDoc({ kind: 'doc', doc: d })}>
                  <Icono n="doc" s={14} /><div>{d.nombre}<span className="sub">{d.tipo} · {fecha(d.fecha)}</span></div><span className="ver">Ver</span></li>)}
                {docsFaltantes(ev).map(tipo => {
                  const resp = RESPONSABLE_DOC[tipo], mio = yo.area === resp
                  return <li key={tipo} className="falta"><Icono n="alerta" s={14} /><div>Falta: {tipo.toLowerCase()}<span className="sub">{mio ? 'Te toca adjuntarlo' : `Lo adjunta ${resp}`}</span></div>
                    {mio ? <button className="btn chico primario" onClick={() => setAdjuntar(tipo)}>Adjuntar</button>
                      : (yo.rol === 'admin' || ['Pauta', 'Comercial'].includes(yo.area)) && <button className="btn chico" onClick={() => dispatch({ type: 'pedirDoc', eventoId: ev.id, tipo })}>Pedir a {resp}</button>}</li>
                })}
              </ul>
            </div>
          </aside>
        </div>
      )}

      {tab === 'ops' && (ev.ops.length ? ev.ops.map(op => {
        const vs = op.versiones, ult = vs.at(-1)
        return (
          <div key={op.numero} className="caja op">
            <div className="op-cab">
              <div><h3>{op.numero} <span className="tag">v{ult.v}</span></h3><span className="sub">{op.cliente} · {op.agencia} · {op.ejecutivo}</span></div>
              <button className="btn chico" onClick={() => verDoc({ kind: 'op', op, version: ult })}><Icono n="doc" s={13} />Ver documento</button>
            </div>
            <p className="descripcion">{op.descripcion}</p>
            <div className="versiones"><span className="sub">Versiones:</span>
              {vs.map(v => <button key={v.v} className={v === ult ? 'on' : ''} onClick={() => verDoc({ kind: 'op', op, version: v })}><b>v{v.v}</b> · {fecha(v.fecha)}{v === ult ? ' · vigente' : ''}</button>)}
            </div>
            {vs.length > 1 && <CambiosVersion de={vs.at(-2)} a={ult} miArea={yo.area} />}
            <Lineas lineas={ult.lineas} verValores={verValores} />
            <div className="fichas"><h4><Icono n="tareas" s={14} />Qué hay que hacer en cada línea</h4>
              <p className="sub">La OP dice qué se vendió; la ficha dice qué se entrega, lo específico de este cliente y qué prueba hay que dejar al cierre.</p>
              {ult.lineas.map((l, i) => <FichaLinea key={i} ev={ev} k={`${op.numero}-${i}`} l={l} yo={yo} dispatch={dispatch} />)}</div>
            <div className="op-pie">
              <span className="sub">Observaciones: {ult.nota}</span>
              {verValores ? <b>Total neto {pesos(ult.lineas.reduce((s, l) => s + l.neto, 0))}</b>
                : <span className="sub"><Icono n="candado" s={12} /> {textoOculto}</span>}
            </div>
          </div>)
      }) : <div className="caja vacio-doc"><Icono n="doc" s={24} /><b>Este evento aún no tiene órdenes de pauta</b></div>)}

      {tab === 'tareas' && (() => {
        const participa = yo.area && opsDeArea(ev, yo.area).length > 0
        const misTareas = tareas.filter(t => t.area === yo.area)
        const porConfirmar = participa ? pendientesDeArea(ev, yo.area).filter(p => p.op) : []
        const orden = participa ? [yo.area, ...AREAS.filter(a => a !== yo.area)] : AREAS
        const confirmada = t => tareaDesbloqueada(ev, t)
        return <>
          {participa && (
            <div className={`caja tu-parte ${!porConfirmar.length && misTareas.every(t => ev.hechas[t.id]) ? 'caja-ok' : ''}`}>
              <h3><Icono n="usuario" /> Lo que le toca a {yo.area}</h3>
              {porConfirmar.length > 0 && <ul className="acciones-lista">{porConfirmar.map(p => (
                <li key={p.op.numero} className={p.tipo}><div><b>{p.texto}</b><span className="sub">{p.op.cliente}</span></div>
                  <div className="fila-btns">
                    <button className="btn chico" onClick={() => verDoc({ kind: 'op', op: p.op, version: p.op.versiones.at(-1) })}>Ver OP</button>
                    {esJefe(yo) ? <button className={`btn chico ${p.tipo === 'cambio' ? 'ambar' : 'primario'}`} onClick={() => dispatch({ type: 'acusar', eventoId: ev.id, op: p.op.numero, v: p.op.versiones.at(-1).v })}>Confirmar</button> : <span className="sub solo-jefe"><Icono n="candado" s={11} /> Lo confirma el jefe de {yo.area}</span>}
                  </div></li>))}</ul>}
              {misTareas.length > 0
                ? <p className="sub">{misTareas.filter(t => ev.hechas[t.id]).length} de {misTareas.length} tareas hechas. Las marcas abajo, en el grupo de tu área{porConfirmar.length ? ', después de confirmar el recibido de su OP' : ''}.</p>
                : <p className="sub">{yo.area} no tiene tareas de producción en este evento: ninguna línea de la OP se le asigna. Su parte es {porConfirmar.length ? 'confirmar el recibido de las OP (arriba)' : 'solo estar al tanto; ya confirmó todo'}{yo.area === 'Comercial' ? ' y adjuntar la orden del cliente en Resumen → Documentos' : ''}.</p>}
              {!porConfirmar.length && misTareas.length > 0 && misTareas.every(t => ev.hechas[t.id]) && <p className="ok-texto"><Icono n="check" s={14} /> Terminaste tu parte.</p>}
            </div>)}

          <div className="caja">
            <p className="sub">Las tareas salen de cada línea de la OP vigente según las reglas de asignación{plantillaDe(ev.tipo) ? <>, más las de la plantilla <b>{plantillaDe(ev.tipo).nombre}</b> (marcadas “Plantilla”)</> : ''}. <b>Cada área marca solo las suyas</b>; las de otras áreas aparecen para que veas cómo van. El jefe de cada área asigna responsables y ajusta fechas; Pauta también puede mover fechas.</p>
            {orden.map(a => {
              const ts = tareas.filter(t => t.area === a)
              if (!ts.length) return null
              const mia = yo.area === a
              return (
                <div key={a} className={`grupo-tareas ${mia ? 'mia' : 'ajena'}`}>
                  <div className="grupo-cab"><span className="celda-area"><span className="avatar">{iniciales(a)}</span>{a}
                    {mia ? <span className="badge proceso">{esJefe(yo) ? 'Tu área · puedes marcar' : 'Tu área · marcas las asignadas a ti'}</span> : <span className="sub solo-ver"><Icono n="candado" s={11} /> Solo {a} las marca</span>}</span>
                    <span className="sub">{ts.filter(t => ev.hechas[t.id]).length} de {ts.length} hechas</span></div>
                  {ts.map(t => {
                    const hecha = !!ev.hechas[t.id], bloqueada = mia && !confirmada(t)
                    return (
                      <div key={t.id} className="fila-tarea">
                        {mia
                          ? <label className={`check ${hecha ? 'hecha' : ''}`}>
                              <input type="checkbox" checked={hecha} disabled={bloqueada || !puedeMarcar(ev, t, yo, s.usuarios)} title={puedeMarcar(ev, t, yo, s.usuarios) ? '' : 'Solo la persona asignada o el jefe del área la marcan'} onChange={() => ev.hechas[t.id] ? setReabrir({ ev, t }) : dispatch({ type: 'tarea', eventoId: ev.id, tarea: t })} />
                              <span className="cap">{t.desc.toLowerCase()}</span><span className={`tag ${t.op ? '' : 'tag-plantilla'}`}>{t.op || 'Plantilla'}</span>
                            </label>
                          : <div className={`check solo-lectura ${hecha ? 'hecha' : ''}`}>
                              <span className={`estado-icono ${hecha ? 'ok' : ''}`}>{hecha && <Icono n="check" s={11} />}</span>
                              <span className="cap">{t.desc.toLowerCase()}</span><span className={`tag ${t.op ? '' : 'tag-plantilla'}`}>{t.op || 'Plantilla'}</span>
                            </div>}
                        <span className="meta-tarea">
                          {bloqueada && <span className="plazo vencida"><Icono n="candado" s={11} />{esJefe(yo) ? `Confirma primero ${t.op || 'tus OP'}` : `Espera el recibido de ${t.op || 'las OP'}`}</span>}
                          <MetaTarea ev={ev} t={t} usuarios={s.usuarios} yo={yo} dispatch={dispatch} />
                        </span>
                        <ExtrasTarea ev={ev} t={t} yo={yo} usuarios={s.usuarios} dispatch={dispatch} />
                      </div>)
                  })}
                </div>)
            })}
            {!tareas.length && <p className="sub">Sin tareas: el evento no tiene OP.</p>}
          </div>
        </>
      })()}

      {tab === 'ejecucion' && <Ejecucion ev={ev} yo={yo} usuarios={s.usuarios} verDoc={verDoc} dispatch={dispatch} />}

      {tab === 'chat' && (
        <div className="caja chat">
          <div className="caja-cab"><p className="sub">Dudas y acuerdos del evento en un solo hilo. Usa @Área para avisar solo a esa área.</p>
            <a onClick={irConversacion}>Abrir en Conversaciones →</a></div>
          <Hilo s={s} yo={yo} hilo={ev.id} dispatch={dispatch} verDoc={verDoc} compacto />
        </div>
      )}

      {tab === 'acuses' && (
        <div className="caja">
          <div className="caja-cab"><p className="sub">Cada área confirma la versión que recibió. Una versión vieja significa que todavía no conoce el último cambio. Debajo de cada estado va la fecha y hora en que confirmó.</p>
            {ev.ops.length > 0 && <button className="btn" onClick={() => descargarCSV(`confirmaciones-${ev.nombre.toLowerCase().replace(/\s+/g, '-')}.csv`, filasConfirmaciones([ev]))}><Icono n="descargar" s={14} />Exportar CSV</button>}</div>
          {ev.ops.length ? <div className="tabla"><table>
            <thead><tr><th>Área</th>{ev.ops.map(o => <th key={o.numero}>{o.numero} <span className="sub">vigente v{o.versiones.at(-1).v}</span></th>)}</tr></thead>
            <tbody>{AREAS.map(a => <tr key={a}><td><span className="celda-area"><span className="avatar">{iniciales(a)}</span>{a}</span></td>{ev.ops.map(o => {
              const v = ev.acuses[a]?.[o.numero], ult = o.versiones.at(-1)
              if (!opsDeArea(ev, a).includes(o)) return <td key={o.numero} className="sub">No le aplica</td>
              return <td key={o.numero}>{!v ? <Estado e={{ estado: 'pendiente' }} />
                : <>{v < ult.v ? <span className="badge cambio"><Icono n="cambio" s={12} />Vio v{v}</span>
                : <span className="badge lista"><Icono n="check" s={12} />Confirmó v{v}</span>}
                  {ev.acuseFechas?.[a]?.[o.numero] && <span className="sub">{fecha(ev.acuseFechas[a][o.numero])} · {ev.acuseFechas[a][o.numero].slice(11)}</span>}</>}</td>
            })}</tr>)}</tbody>
          </table></div> : <p className="sub">Sin OP todavía.</p>}
        </div>
      )}

      {reabrir && <ReabrirTarea {...reabrir} dispatch={dispatch} cerrar={() => setReabrir(null)} />}
      {adjuntar && <Adjuntar ev={ev} tipoInicial={typeof adjuntar === 'string' ? adjuntar : undefined} cerrar={() => setAdjuntar(false)} dispatch={dispatch} />}
    </>
  )
}
