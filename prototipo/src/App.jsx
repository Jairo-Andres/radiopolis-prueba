import { useState } from 'react'
import { AREAS, AREAS_CON_VALORES, EVENTOS, HOY, areasDeLinea, diasHasta, diffLineas, estadoArea, pesos, tareasDeEvento } from './data.js'

/* ---------- Iconos (SVG inline, sin dependencias) ---------- */
const PATHS = {
  panel: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  tareas: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  subir: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  calendario: 'M3 4h18v18H3zM16 2v4M8 2v4M3 10h18',
  lugar: 'M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  alerta: 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
  check: 'M20 6L9 17l-5-5',
  reloj: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  doc: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
  candado: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  flecha: 'M9 18l6-6-6-6',
  atras: 'M15 18l-6-6 6-6',
  rayo: 'M13 2L3 14h9l-1 8 10-12h-9z',
  usuario: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  cambio: 'M1 4v6h6M23 20v-6h-6M20.5 9A9 9 0 0 0 5.6 5.6L1 10m22 4l-4.6 4.4A9 9 0 0 1 3.5 15',
}
const Icono = ({ n, s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[n]} /></svg>
)

/* ---------- Vocabulario único ---------- */
const ESTADOS = {
  lista: { label: 'Lista', icono: 'check' },
  proceso: { label: 'En proceso', icono: 'reloj' },
  pendiente: { label: 'Falta confirmar', icono: 'alerta' },
  cambio: { label: 'Cambios sin ver', icono: 'cambio' },
  na: { label: 'No participa', icono: null },
}
const QUE_HACE = {
  Comercial: 'Vende el evento', Pauta: 'Carga OP y programa emisiones', BTL: 'Produce el evento',
  Técnica: 'Monta los equipos', Radio: 'Emite al aire', Digital: 'Redes y contenidos',
}
const fecha = f => new Date(f + 'T12:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
const dias = n => `${n} ${n === 1 ? 'día' : 'días'}`
const iniciales = a => a.slice(0, 2).toUpperCase()

function Estado({ e }) {
  const s = ESTADOS[e.estado]
  return <span className={`badge ${e.estado}`}>{s.icono && <Icono n={s.icono} s={12} />}{s.label}</span>
}

function Cuenta({ d }) {
  return <div className={`cuenta ${d <= 3 ? 'riesgo' : d <= 10 ? 'pronto' : ''}`}><b>{d}</b><span>{d === 1 ? 'día' : 'días'}</span></div>
}

function Anillo({ valor, total }) {
  const p = total ? valor / total : 0, r = 22, c = 2 * Math.PI * r
  return (
    <svg width="56" height="56" className="anillo">
      <circle cx="28" cy="28" r={r} className="fondo" />
      <circle cx="28" cy="28" r={r} className="valor" strokeDasharray={c} strokeDashoffset={c * (1 - p)} />
      <text x="28" y="32" textAnchor="middle">{valor}/{total}</text>
    </svg>
  )
}

/* ---------- Panel ---------- */
function Panel({ eventos, abrir }) {
  const ordenados = [...eventos].sort((a, b) => a.inicio.localeCompare(b.inicio))
  const pendientes = eventos.flatMap(ev => AREAS.map(a => ({ ev, a, e: estadoArea(ev, a) })))
    .filter(x => ['pendiente', 'cambio'].includes(x.e.estado))
    .sort((x, y) => diasHasta(x.ev.inicio) - diasHasta(y.ev.inicio))
  const riesgo = eventos.filter(ev => diasHasta(ev.inicio) <= 3 && AREAS.some(a => ['pendiente', 'cambio'].includes(estadoArea(ev, a).estado)))
  const conCambios = pendientes.filter(x => x.e.estado === 'cambio').length
  const actividad = eventos.flatMap(ev => ev.ops.flatMap(op => op.versiones.map(v => ({ ev, op, v }))))
    .sort((a, b) => b.v.fecha.localeCompare(a.v.fecha)).slice(0, 5)

  return (
    <>
      <div className="kpis">
        <Kpi icono="calendario" valor={eventos.length} label="Eventos próximos" nota="En los próximos 30 días" />
        <Kpi icono="alerta" valor={riesgo.length} label="Eventos en riesgo" nota="≤ 3 días y con áreas sin confirmar" tono={riesgo.length ? 'rojo' : ''} />
        <Kpi icono="usuario" valor={pendientes.length} label="Confirmaciones pendientes" nota="Áreas que no han recibido la OP vigente" tono={pendientes.length ? 'ambar' : ''} />
        <Kpi icono="cambio" valor={conCambios} label="Cambios sin ver" nota="Áreas con una versión vieja de la OP" tono={conCambios ? 'ambar' : ''} />
      </div>

      <div className="columnas">
        <div>
          <div className="seccion-cab"><h2>Eventos</h2><span className="sub">Ordenados por fecha</span></div>
          <div className="lista-eventos">
            {ordenados.map(ev => {
              const est = AREAS.map(a => ({ a, e: estadoArea(ev, a) })).filter(x => x.e.estado !== 'na')
              const listas = est.filter(x => x.e.estado === 'lista').length
              return (
                <button key={ev.id} className="fila-evento" onClick={() => abrir(ev.id)}>
                  <Cuenta d={diasHasta(ev.inicio)} />
                  <div className="fila-info">
                    <b>{ev.nombre}</b>
                    <p className="resumen">{ev.descripcion}</p>
                    <span className="meta"><Icono n="calendario" s={13} />{fecha(ev.inicio)}{ev.fin !== ev.inicio && ` – ${fecha(ev.fin)}`}<Icono n="lugar" s={13} />{ev.lugar}</span>
                    <div className="puntos">
                      {est.map(x => <span key={x.a} className={`punto ${x.e.estado}`} title={`${x.a}: ${ESTADOS[x.e.estado].label}`}>{iniciales(x.a)}</span>)}
                    </div>
                  </div>
                  <div className="fila-avance">
                    <Anillo valor={listas} total={est.length} />
                    <span className="sub">áreas listas</span>
                  </div>
                  <Icono n="flecha" />
                </button>
              )
            })}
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
            <h3><Icono n="reloj" /> Actividad reciente</h3>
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

function Kpi({ icono, valor, label, nota, tono = '' }) {
  return (
    <div className={`kpi ${tono}`}>
      <div className="kpi-icono"><Icono n={icono} s={18} /></div>
      <div><b>{valor}</b><span>{label}</span><small>{nota}</small></div>
    </div>
  )
}

/* ---------- Visor de documentos ---------- */
function HojaOP({ op, version, verValores }) {
  const neto = version.lineas.reduce((s, l) => s + l.neto, 0)
  return (
    <div className="hoja">
      <div className="hoja-cab"><b>RADIOPOLIS</b><span>ORDEN No. {op.numero} · versión {version.v}</span></div>
      <dl className="hoja-datos">
        <dt>Anunciante</dt><dd>{op.cliente}</dd><dt>Fecha</dt><dd>{version.fecha}</dd>
        <dt>Agencia</dt><dd>{op.agencia}</dd><dt>Orden cliente</dt><dd>{op.ordenCliente}</dd>
        <dt>Asignado a</dt><dd>{op.ejecutivo}</dd><dt>Periodo</dt><dd>{op.periodo}</dd>
      </dl>
      <Lineas lineas={version.lineas} verValores={verValores} />
      {verValores && <p className="num"><b>Subtotal neto {pesos(neto)}</b></p>}
      <p className="hoja-obs"><b>Observaciones:</b> {version.nota || '—'}</p>
    </div>
  )
}

function HojaDoc({ doc }) {
  return (
    <div className="hoja">
      <div className="hoja-cab"><b>{doc.tipo.toUpperCase()}</b><span>{doc.nombre} · {doc.fecha}</span></div>
      <p className="sub">Elaborado por {doc.autor}. {doc.resumen}</p>
      <table>
        <thead><tr><th>#</th><th>Requerimiento</th><th>Áreas involucradas</th></tr></thead>
        <tbody>{doc.items.map(([t, a], i) => <tr key={i}><td>{i + 1}</td><td>{t}</td><td>{a.split(' · ').map(x => <span key={x} className="tag">{x}</span>)}</td></tr>)}</tbody>
      </table>
      <p className="sub">Documento ficticio creado para el prototipo.</p>
    </div>
  )
}

function Visor({ doc, cerrar, verValores }) {
  const tienePdf = doc.kind === 'op' && doc.version.pdf
  const [modo, setModo] = useState(tienePdf && verValores ? 'pdf' : 'sistema')
  const titulo = doc.kind === 'op' ? `${doc.op.numero} · versión ${doc.version.v}` : `${doc.doc.tipo} · ${doc.doc.nombre}`
  return (
    <div className="modal-fondo" onClick={cerrar}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-cab">
          <div><h3><Icono n="doc" />{titulo}</h3>
            <span className="sub">{doc.kind === 'op' ? doc.op.descripcion : doc.doc.resumen}</span></div>
          <button className="btn" onClick={cerrar}>Cerrar</button>
        </div>
        {doc.kind === 'op' && (
          <div className="segmento">
            <button className={modo === 'sistema' ? 'on' : ''} onClick={() => setModo('sistema')}>Datos leídos por el sistema</button>
            <button className={modo === 'pdf' ? 'on' : ''} onClick={() => setModo('pdf')}>PDF original del CRM</button>
          </div>)}
        <div className="modal-cuerpo">
          {doc.kind === 'doc' && <HojaDoc doc={doc.doc} />}
          {doc.kind === 'op' && modo === 'sistema' && <HojaOP op={doc.op} version={doc.version} verValores={verValores} />}
          {doc.kind === 'op' && modo === 'pdf' && (
            !verValores ? <div className="vacio-doc"><Icono n="candado" s={28} /><b>El PDF original incluye valores en pesos</b><span className="sub">Tu área ve la versión leída por el sistema, sin valores.</span></div>
              : tienePdf ? <iframe title={titulo} src={`${import.meta.env.BASE_URL}${doc.version.pdf}`} />
              : <div className="vacio-doc"><Icono n="doc" s={28} /><b>Esta versión no tiene PDF en la demo</b><span className="sub">Solo OP90001 v2 y OP90002 v1 tienen el PDF de ejemplo de la prueba.</span></div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- Detalle ---------- */
function Lineas({ lineas, verValores }) {
  return (
    <table>
      <thead><tr><th>Producto vendido</th><th>Medio</th><th className="num">Cant.</th><th>Responsable</th>{verValores && <th className="num">Valor neto</th>}</tr></thead>
      <tbody>{lineas.map((l, i) => (
        <tr key={i}>
          <td><b className="cap">{l.formato.toLowerCase()}</b>{l.dur ? <span className="sub"> · {l.dur} s</span> : ''}</td>
          <td>{l.medio}<span className="sub cap">{l.programa.toLowerCase()}</span></td>
          <td className="num">{l.cant.toLocaleString('es-CO')}</td>
          <td>{areasDeLinea(l).map(a => <span key={a} className="tag">{a}</span>)}</td>
          {verValores && <td className="num">{pesos(l.neto)}</td>}
        </tr>
      ))}</tbody>
    </table>
  )
}

function Detalle({ ev, verValores, verDoc }) {
  const [tab, setTab] = useState('resumen')
  const estados = AREAS.map(a => ({ a, e: estadoArea(ev, a) }))
  const activas = estados.filter(x => x.e.estado !== 'na')
  const listas = activas.filter(x => x.e.estado === 'lista').length
  const faltan = activas.filter(x => x.e.estado !== 'lista')
  const total = ev.ops.reduce((s, op) => s + op.versiones.at(-1).lineas.reduce((t, l) => t + l.neto, 0), 0)

  return (
    <>
      <div className="hero">
        <Cuenta d={diasHasta(ev.inicio)} />
        <div className="hero-info">
          <h1>{ev.nombre}</h1>
          <span className="meta"><Icono n="calendario" s={14} />{fecha(ev.inicio)} – {fecha(ev.fin)}<Icono n="lugar" s={14} />{ev.lugar}<Icono n="usuario" s={14} />{ev.responsable}</span>
          <div className="chips">
            {ev.ops.map(op => <span key={op.numero} className="chip">{op.cliente}</span>)}
          </div>
        </div>
        <div className="hero-dato"><Anillo valor={listas} total={activas.length} /><span className="sub">áreas listas</span></div>
        <div className="hero-dato">
          {verValores ? <><b>{pesos(total)}</b><span className="sub">valor neto vendido</span></>
            : <><Icono n="candado" s={20} /><span className="sub">Valores ocultos<br />para tu área</span></>}
        </div>
      </div>

      <div className="tabs">
        {[['resumen', 'Resumen'], ['ops', `Órdenes de pauta · ${ev.ops.length}`], ['acuses', 'Registro de confirmaciones']].map(([k, t]) =>
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>)}
      </div>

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
                    <div><b>{op.cliente}</b><span className="sub">{op.numero} · {op.periodo}</span></div>
                    <p>{op.descripcion}</p>
                    <button className="btn chico" onClick={() => verDoc({ kind: 'op', op, version: op.versiones.at(-1) })}><Icono n="doc" s={13} />Ver OP</button>
                  </div>))}
              </div>
            </div>
            <div className="seccion-cab"><h2>Preparación por área</h2></div>
            <div className="grid-areas">
              {estados.map(({ a, e }) => (
                <div key={a} className={`area-card ${e.estado}`}>
                  <div className="area-cab"><span className={`avatar ${e.estado}`}>{iniciales(a)}</span><div><b>{a}</b><span className="sub">{QUE_HACE[a]}</span></div></div>
                  <Estado e={e} />
                  {!['lista', 'na'].includes(e.estado) && <p className="sub">{e.texto}</p>}
                </div>))}
            </div>
          </div>
          <aside>
            <div className={`caja ${faltan.length ? 'caja-alerta' : 'caja-ok'}`}>
              <h3><Icono n={faltan.length ? 'alerta' : 'check'} /> {faltan.length ? `Faltan ${faltan.length} áreas` : 'Evento listo'}</h3>
              <ul className="simple">{faltan.map(x => <li key={x.a}><b>{x.a}</b>: {x.e.texto.charAt(0).toLowerCase() + x.e.texto.slice(1)}</li>)}</ul>
            </div>
            <div className="caja">
              <h3><Icono n="doc" /> Documentos</h3>
              <ul className="docs">
                {ev.ops.map(op => <li key={op.numero} className="abrible" onClick={() => verDoc({ kind: 'op', op, version: op.versiones.at(-1) })}>
                  <Icono n="doc" s={14} /><div>{op.numero} · v{op.versiones.at(-1).v}<span className="sub">Orden de pauta · {op.cliente.split(' ')[0]}</span></div><span className="ver">Ver</span></li>)}
                {ev.documentos.map(d => <li key={d.nombre} className="abrible" onClick={() => verDoc({ kind: 'doc', doc: d })}>
                  <Icono n="doc" s={14} /><div>{d.nombre}<span className="sub">{d.tipo} · {fecha(d.fecha)}</span></div><span className="ver">Ver</span></li>)}
                {!ev.documentos.length && <li className="falta"><Icono n="alerta" s={14} /><div>Falta cotización BTL y orden del cliente</div></li>}
              </ul>
            </div>
          </aside>
        </div>
      )}

      {tab === 'ops' && ev.ops.map(op => {
        const vs = op.versiones, ult = vs.at(-1)
        const cambios = vs.length > 1 ? diffLineas(vs.at(-2).lineas, ult.lineas) : []
        return (
          <div key={op.numero} className="caja op">
            <div className="op-cab">
              <div><h3>{op.numero} <span className="tag">v{ult.v}</span></h3><span className="sub">{op.cliente} · {op.agencia} · {op.ejecutivo}</span></div>
              <button className="btn chico" onClick={() => verDoc({ kind: 'op', op, version: ult })}><Icono n="doc" s={13} />Ver documento</button>
            </div>
            <p className="descripcion">{op.descripcion}</p>
            <div className="versiones">
              {vs.map(v => (
                <button key={v.v} className={v === ult ? 'on' : ''} onClick={() => verDoc({ kind: 'op', op, version: v })}>
                  <b>v{v.v}</b> · {fecha(v.fecha)}{v === ult ? ' · vigente' : ''}
                </button>))}
            </div>
            {cambios.length > 0 && (
              <div className="aviso">
                <Icono n="cambio" />
                <div><b>Cambios frente a la versión {vs.at(-2).v}</b>
                  <ul className="simple">{cambios.map((c, i) => <li key={i}>
                    {c.tipo === 'nueva' && <>Se agregó <b>{c.l.formato.toLowerCase()}</b> → notificar a {areasDeLinea(c.l).join(' y ')}</>}
                    {c.tipo === 'cambio' && <><b>{c.l.formato.toLowerCase()}</b> ({c.l.programa.toLowerCase()}): de {c.antes} a {c.l.cant}</>}
                    {c.tipo === 'eliminada' && <>Se quitó <b>{c.l.formato.toLowerCase()}</b></>}
                  </li>)}</ul></div>
              </div>)}
            <Lineas lineas={ult.lineas} verValores={verValores} />
            <div className="op-pie">
              {ult.nota && <span className="sub">Observaciones: {ult.nota}</span>}
              {verValores ? <b>Total neto {pesos(ult.lineas.reduce((s, l) => s + l.neto, 0))}</b>
                : <span className="sub"><Icono n="candado" s={12} /> Valores visibles solo para Comercial, Pauta y BTL</span>}
            </div>
          </div>
        )
      })}

      {tab === 'acuses' && (
        <div className="caja">
          <p className="sub">Cada área confirma la versión que recibió. Una versión vieja significa que aún no conoce el último cambio.</p>
          <table>
            <thead><tr><th>Área</th>{ev.ops.map(o => <th key={o.numero}>{o.numero} <span className="sub">vigente v{o.versiones.at(-1).v}</span></th>)}</tr></thead>
            <tbody>{AREAS.map(a => <tr key={a}><td><span className="celda-area"><span className="avatar">{iniciales(a)}</span>{a}</span></td>{ev.ops.map(o => {
              const v = ev.acuses[a]?.[o.numero], ult = o.versiones.at(-1)
              const toca = a === 'Comercial' || ult.lineas.some(l => areasDeLinea(l).includes(a))
              if (!toca) return <td key={o.numero} className="sub">—</td>
              return <td key={o.numero}>{!v ? <Estado e={{ estado: 'pendiente' }} />
                : v < ult.v ? <span className="badge cambio"><Icono n="cambio" s={12} />Vio v{v}</span>
                : <span className="badge lista"><Icono n="check" s={12} />Confirmó v{v}</span>}</td>
            })}</tr>)}</tbody>
          </table>
        </div>
      )}
    </>
  )
}

/* ---------- Mis tareas ---------- */
function MisTareas({ area, eventos, acusar, verDoc }) {
  const visibles = eventos.filter(ev => estadoArea(ev, area).estado !== 'na').sort((a, b) => a.inicio.localeCompare(b.inicio))
  const porConfirmar = visibles.flatMap(ev => ev.ops.filter(op => {
    const toca = area === 'Comercial' || op.versiones.at(-1).lineas.some(l => areasDeLinea(l).includes(area))
    return toca && ev.acuses[area]?.[op.numero] !== op.versiones.at(-1).v
  })).length

  return (
    <>
      <div className="intro">
        <div><b>{porConfirmar ? `Tienes ${porConfirmar} ${porConfirmar === 1 ? 'OP' : 'OP'} por confirmar` : 'Estás al día'}</b>
          <span className="sub">Revisa lo que le toca a {area} en cada evento y confirma. Queda registro de quién recibió qué versión y cuándo.</span></div>
      </div>
      {visibles.map(ev => (
        <div key={ev.id} className="caja">
          <div className="op-cab">
            <div className="evento-mini"><Cuenta d={diasHasta(ev.inicio)} /><div><h3>{ev.nombre}</h3><span className="sub">{fecha(ev.inicio)} · {ev.lugar}</span></div></div>
            <Estado e={estadoArea(ev, area)} />
          </div>
          {ev.ops.map(op => {
            const ult = op.versiones.at(-1).v, vista = ev.acuses[area]?.[op.numero]
            const mias = tareasDeEvento(ev).filter(t => t.area === area && t.op === op.numero)
            if (!mias.length && area !== 'Comercial') return null
            const estado = vista === ult ? 'lista' : vista ? 'cambio' : 'pendiente'
            return (
              <div key={op.numero} className={`tarea ${estado}`}>
                <div className="tarea-info">
                  <b>{op.numero} · {op.cliente}</b>
                  <span className="sub">{op.descripcion}</span>
                  {mias.length > 0 && <><span className="etiqueta">Te toca:</span><ul className="simple puntos-lista">{mias.map(t => <li key={t.id} className="cap">{t.desc.toLowerCase()}</li>)}</ul></>}
                </div>
                <div className="tarea-acciones">
                <button className="btn" onClick={() => verDoc({ kind: 'op', op, version: op.versiones.at(-1) })}><Icono n="doc" s={13} />Ver OP</button>
                {estado === 'lista'
                  ? <span className="badge lista"><Icono n="check" s={12} />Confirmado v{ult}</span>
                  : <button className={`btn ${estado === 'cambio' ? 'ambar' : 'primario'}`} onClick={() => acusar(ev.id, area, op.numero, ult)}>
                      {estado === 'cambio' ? `Ver cambio y confirmar v${ult}` : 'Confirmar recibido'}</button>}
                </div>
              </div>
            )
          })}
        </div>
      ))}
    </>
  )
}

/* ---------- Cargar OP ---------- */
const EXTRAIDO = {
  numero: 'OP90002', fecha: '2027-03-11', cliente: 'ELECTRODOMÉSTICOS IMAGINARIOS SAS', agencia: 'CENTRAL DE MEDIOS INVENTADA LTDA',
  evento_sugerido: { id: 1, confianza: 0.93, motivo: 'Producto y observaciones coinciden en nombre, fechas y lugar' },
  lineas: EVENTOS[0].ops[1].versiones[0].lineas,
  validaciones: [['ok', 'La suma de las líneas coincide con el subtotal'], ['ok', 'Número de OP nuevo: se crea la versión 1'], ['warn', 'Emitida 1 día antes del evento']],
}

function CargarOP() {
  const [paso, setPaso] = useState(1)
  const PASOS = ['Subir PDF', 'Revisar extracción', 'Publicar']
  return (
    <>
      <ol className="stepper">
        {PASOS.map((t, i) => <li key={t} className={paso === i + 1 ? 'on' : paso > i + 1 ? 'hecho' : ''}>
          <span>{paso > i + 1 ? <Icono n="check" s={14} /> : i + 1}</span>{t}</li>)}
      </ol>
      {paso === 1 && (
        <button className="drop" onClick={() => setPaso(2)}>
          <Icono n="subir" s={32} />
          <b>Arrastra el PDF de la OP o haz clic para elegirlo</b>
          <span className="sub">En el prototipo, el clic simula la carga de una OP de ejemplo</span>
        </button>)}
      {paso === 2 && <>
        <div className="aviso info"><Icono n="rayo" /><div><b>Borrador generado por IA.</b> A la izquierda está el PDF que subiste; a la derecha, lo que la IA leyó de él. Compáralos y confirma. Nada se publica sin tu confirmación.</div></div>
        <div className="comparar">
          <div className="caja"><h3><Icono n="doc" />PDF subido · OP de ejemplo 2</h3>
            <iframe title="PDF subido" src={`${import.meta.env.BASE_URL}docs/OP90002-v1.pdf`} /></div>
          <div className="caja"><h3><Icono n="rayo" />Lo que leyó la IA</h3>
            <HojaOP op={{ numero: 'OP90002', cliente: 'ELECTRODOMÉSTICOS IMAGINARIOS SAS', agencia: 'CENTRAL DE MEDIOS INVENTADA LTDA', ordenCliente: '7720-3', ejecutivo: 'Ejecutivo Comercial 2', periodo: '8 al 14 de marzo' }}
              version={EVENTOS[0].ops[1].versiones[0]} verValores /></div>
        </div>
        <div className="columnas">
          <div className="caja">
            <div className="op-cab"><div><h3>{EXTRAIDO.numero}</h3><span className="sub">{EXTRAIDO.cliente} · {EXTRAIDO.agencia}</span></div><span className="sub">Emitida {fecha(EXTRAIDO.fecha)}</span></div>
            <label className="campo">Evento
              <select defaultValue="1">{EVENTOS.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}<option>+ Crear evento nuevo</option></select>
              <span className="sub"><Icono n="rayo" s={12} /> Sugerido con {Math.round(EXTRAIDO.evento_sugerido.confianza * 100)} % de confianza: {EXTRAIDO.evento_sugerido.motivo.toLowerCase()}.</span>
            </label>
            <details><summary>Ver JSON extraído</summary><pre>{JSON.stringify(EXTRAIDO, null, 2)}</pre></details>
          </div>
          <aside>
            <div className="caja">
              <h3>Validaciones automáticas</h3>
              <ul className="checks">{EXTRAIDO.validaciones.map(([t, v]) => <li key={v} className={t}><Icono n={t === 'ok' ? 'check' : 'alerta'} s={14} />{v}</li>)}</ul>
            </div>
            <div className="caja">
              <h3>Se notificará a</h3>
              <div className="chips">{[...new Set(EXTRAIDO.lineas.flatMap(areasDeLinea))].map(a => <span key={a} className="chip">{a}</span>)}</div>
              <span className="sub">Sin valores en pesos para áreas operativas.</span>
            </div>
            <div className="acciones">
              <button className="btn primario" onClick={() => setPaso(3)}>Confirmar y publicar</button>
              <button className="btn" onClick={() => setPaso(1)}>Descartar</button>
            </div>
          </aside>
        </div>
      </>}
      {paso === 3 && (
        <div className="exito">
          <span className="exito-icono"><Icono n="check" s={28} /></span>
          <h2>OP90002 publicada</h2>
          <p className="sub">Se agregó al Festival Gastronómico de Ejemplo y se notificó a Pauta, Radio, Digital, BTL y Técnica por Google Chat (sin valores en pesos para las áreas operativas).<br />Cada área quedará en “Falta confirmar” hasta que confirme el recibido.</p>
          <button className="btn" onClick={() => setPaso(1)}>Cargar otra OP</button>
        </div>)}
    </>
  )
}

/* ---------- App ---------- */
const NAV = [
  { k: 'panel', label: 'Panel de eventos', icono: 'panel', titulo: 'Panel de eventos', sub: 'Qué eventos vienen y qué área ya está lista' },
  { k: 'tareas', label: 'Mis tareas', icono: 'tareas', titulo: 'Mis tareas', sub: 'Lo que le toca a tu área' },
  { k: 'cargar', label: 'Cargar OP', icono: 'subir', titulo: 'Cargar orden de pauta', sub: 'La IA lee el PDF; tú confirmas', solo: ['Pauta', 'Comercial'] },
]

export default function App() {
  const [eventos, setEventos] = useState(EVENTOS)
  const [vista, setVista] = useState('panel')
  const [eventoId, setEventoId] = useState(null)
  const [area, setArea] = useState('Pauta')
  const [doc, setDoc] = useState(null)
  const verValores = AREAS_CON_VALORES.includes(area)

  const acusar = (evId, a, op, v) => setEventos(es => es.map(ev => ev.id !== evId ? ev
    : { ...ev, acuses: { ...ev.acuses, [a]: { ...ev.acuses[a], [op]: v } } }))
  const ir = v => { setVista(v); setEventoId(null) }
  const ev = eventos.find(e => e.id === eventoId)
  const actual = NAV.find(n => n.k === vista)
  const pendientesMias = eventos.reduce((s, e) => s + (['pendiente', 'cambio'].includes(estadoArea(e, area).estado) ? 1 : 0), 0)

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo"><span>R</span><div><b>Radiopolis</b><small>Gestión de eventos</small></div></div>
        <nav>
          {NAV.filter(n => !n.solo || n.solo.includes(area)).map(n => (
            <button key={n.k} className={vista === n.k ? 'on' : ''} onClick={() => ir(n.k)}>
              <Icono n={n.icono} />{n.label}
              {n.k === 'tareas' && pendientesMias > 0 && <span className="contador">{pendientesMias}</span>}
            </button>))}
        </nav>
        <div className="como">
          <b>¿Cómo funciona?</b>
          <ol><li>Pauta carga la OP y la IA la lee.</li><li>Cada área recibe sus tareas y confirma.</li><li>Si la OP cambia, se vuelve a confirmar.</li></ol>
        </div>
        <div className="perfil">
          <span className="avatar grande">{iniciales(area)}</span>
          <label>Viendo como<select value={area} onChange={e => { setArea(e.target.value); if (vista === 'cargar') ir('panel') }}>
            {AREAS.map(a => <option key={a}>{a}</option>)}</select></label>
        </div>
        {!verValores && <p className="permiso"><Icono n="candado" s={12} /> Tu área no ve valores en pesos</p>}
      </aside>

      <div className="contenido">
        <header className="topbar">
          <div>
            {ev
              ? <button className="volver" onClick={() => setEventoId(null)}><Icono n="atras" s={14} />Panel de eventos</button>
              : <><h1>{actual.titulo}</h1><span className="sub">{actual.sub}</span></>}
          </div>
          <span className="hoy"><Icono n="calendario" s={14} />Hoy · {fecha(HOY)} 2027 <em>demo</em></span>
        </header>
        <main>
          {vista === 'panel' && !ev && <Panel eventos={eventos} abrir={setEventoId} />}
          {vista === 'panel' && ev && <Detalle key={ev.id} ev={ev} verValores={verValores} verDoc={setDoc} />}
          {vista === 'tareas' && <MisTareas area={area} eventos={eventos} acusar={acusar} verDoc={setDoc} />}
          {vista === 'cargar' && <CargarOP />}
        </main>
        {doc && <Visor key={doc.kind + (doc.op?.numero || doc.doc?.nombre) + (doc.version?.v || '')} doc={doc} cerrar={() => setDoc(null)} verValores={verValores} />}
      </div>
    </div>
  )
}
