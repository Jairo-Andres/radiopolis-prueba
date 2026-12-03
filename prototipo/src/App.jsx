import { useState } from 'react'
import { AREAS, AREAS_CON_VALORES, EVENTOS, HOY, areasDeLinea, diasHasta, diffLineas, estadoArea, pesos, tareasDeEvento } from './data.js'

// Lenguaje único para los estados en toda la app
const ESTADOS = {
  lista: { label: 'Lista', icono: '✓' },
  proceso: { label: 'En proceso', icono: '…' },
  pendiente: { label: 'Falta confirmar', icono: '!' },
  cambio: { label: 'Hay cambios sin ver', icono: '⚠' },
  na: { label: 'No participa', icono: '–' },
}

const QUE_HACE = {
  Comercial: 'Vende el evento y ve los valores.',
  Pauta: 'Carga las OP y programa las emisiones.',
  BTL: 'Produce el evento en sitio.',
  Técnica: 'Monta los equipos.',
  Radio: 'Emite cuñas, promos y menciones.',
  Digital: 'Publica en redes y comunidades.',
}

function Estado({ e, detalle = false }) {
  const s = ESTADOS[e.estado]
  return (
    <span className={`estado ${e.estado}`}>
      <i>{s.icono}</i> {s.label}
      {detalle && e.estado !== 'lista' && e.estado !== 'na' && <small>{e.texto}</small>}
    </span>
  )
}

function Ayuda({ children }) {
  return <p className="ayuda">{children}</p>
}

function ComoFunciona() {
  return (
    <ol className="pasos">
      <li><b>1. Pauta carga la OP</b><span>La IA lee el PDF y arma el borrador. Pauta lo revisa y lo confirma.</span></li>
      <li><b>2. Cada área recibe sus tareas</b><span>Solo ve lo que le toca y confirma que lo recibió.</span></li>
      <li><b>3. Todos ven quién está listo</b><span>Si una OP cambia, las áreas afectadas vuelven a confirmar.</span></li>
    </ol>
  )
}

function Tablero({ eventos, abrir }) {
  const alertas = eventos.flatMap(ev => AREAS.map(a => ({ ev, a, e: estadoArea(ev, a) }))
    .filter(x => ['pendiente', 'cambio'].includes(x.e.estado)))
    .sort((x, y) => diasHasta(x.ev.inicio) - diasHasta(y.ev.inicio))

  return (
    <section>
      <h1>Próximos eventos</h1>
      <ComoFunciona />

      {alertas.length > 0 && (
        <div className="panel alerta">
          <h3>Requiere atención ({alertas.length})</h3>
          <ul>{alertas.slice(0, 5).map((x, i) => (
            <li key={i}>
              <b>{x.a}</b> en <a onClick={() => abrir(x.ev.id)}>{x.ev.nombre}</a>
              {' '}(faltan {dias(diasHasta(x.ev.inicio))}): {x.e.texto.charAt(0).toLowerCase() + x.e.texto.slice(1)}
            </li>))}
          </ul>
        </div>
      )}

      <div className="eventos">
        {eventos.map(ev => {
          const d = diasHasta(ev.inicio)
          const estados = AREAS.map(a => ({ a, e: estadoArea(ev, a) })).filter(x => x.e.estado !== 'na')
          const listas = estados.filter(x => x.e.estado === 'lista').length
          return (
            <article key={ev.id} className="evento" onClick={() => abrir(ev.id)}>
              <div className="evento-cab">
                <div>
                  <h2>{ev.nombre}</h2>
                  <p className="sub">{fecha(ev.inicio)}{ev.fin !== ev.inicio && ` al ${fecha(ev.fin)}`} · {ev.lugar}</p>
                </div>
                <div className={`faltan ${d <= 3 ? 'urgente' : ''}`}><b>{d}</b><span>{diasHasta(ev.inicio) === 1 ? "día" : "días"}</span></div>
              </div>
              <div className="progreso">
                <div className="barra"><div style={{ width: `${(listas / estados.length) * 100}%` }} /></div>
                <span>{listas} de {estados.length} áreas listas · {ev.ops.length} OP</span>
              </div>
              <div className="areas">
                {estados.map(x => <div key={x.a} className="area-mini"><span>{x.a}</span><Estado e={x.e} /></div>)}
              </div>
              <button className="link">Ver detalle →</button>
            </article>
          )
        })}
      </div>
    </section>
  )
}

const dias = n => `${n} ${n === 1 ? "día" : "días"}`
const fecha = f => new Date(f + 'T12:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })

function Lineas({ lineas, verValores }) {
  return (
    <table>
      <thead><tr><th>Qué se vendió</th><th>Dónde</th><th>Cantidad</th><th>Lo ejecuta</th>{verValores && <th className="num">Valor neto</th>}</tr></thead>
      <tbody>{lineas.map((l, i) => (
        <tr key={i}>
          <td><b>{l.formato.toLowerCase()}</b>{l.dur ? ` de ${l.dur} s` : ''}</td>
          <td>{l.medio} · {l.programa.toLowerCase()}</td>
          <td>{l.cant.toLocaleString('es-CO')}</td>
          <td>{areasDeLinea(l).map(a => <span key={a} className="tag">{a}</span>)}</td>
          {verValores && <td className="num">{pesos(l.neto)}</td>}
        </tr>
      ))}</tbody>
    </table>
  )
}

function Detalle({ ev, verValores, volver }) {
  const [tab, setTab] = useState('resumen')
  const estados = AREAS.map(a => ({ a, e: estadoArea(ev, a) }))
  const faltan = estados.filter(x => ['pendiente', 'cambio', 'proceso'].includes(x.e.estado))

  return (
    <section>
      <button className="link" onClick={volver}>← Volver a eventos</button>
      <div className="evento-cab grande">
        <div>
          <h1>{ev.nombre}</h1>
          <p className="sub">{fecha(ev.inicio)} al {fecha(ev.fin)} · {ev.lugar} · Responsable: {ev.responsable}</p>
        </div>
        <div className={`faltan ${diasHasta(ev.inicio) <= 3 ? 'urgente' : ''}`}><b>{diasHasta(ev.inicio)}</b><span>{diasHasta(ev.inicio) === 1 ? "día" : "días"}</span></div>
      </div>

      <div className="tabs">
        {[['resumen', 'Resumen'], ['ops', `Órdenes de pauta (${ev.ops.length})`], ['acuses', 'Quién recibió qué']].map(([k, t]) =>
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>)}
      </div>

      {tab === 'resumen' && <>
        <div className={`panel ${faltan.length ? 'alerta' : 'ok'}`}>
          {faltan.length
            ? <><h3>Falta para que el evento esté listo</h3><ul>{faltan.map(x => <li key={x.a}><b>{x.a}:</b> {x.e.texto}</li>)}</ul></>
            : <h3>✓ Todas las áreas están listas</h3>}
        </div>
        <h3>Estado por área</h3>
        <div className="grid">{estados.map(({ a, e }) => (
          <div key={a} className={`card borde-${e.estado}`}>
            <b>{a}</b><small className="sub">{QUE_HACE[a]}</small>
            <Estado e={e} detalle />
          </div>))}
        </div>
        <h3>Documentos del evento</h3>
        <Ayuda>Lo que antes estaba repartido en correos: cotización de BTL, orden del cliente y OP, en un solo lugar.</Ayuda>
        <ul className="docs">
          {ev.ops.map(op => <li key={op.numero}>📄 {op.numero} v{op.versiones.at(-1).v} · {op.cliente}</li>)}
          {ev.documentos.map(d => <li key={d.nombre}>📄 {d.tipo} · {d.nombre} <small>({d.fecha})</small></li>)}
          {!ev.documentos.length && <li className="vacio">Falta adjuntar la cotización de BTL y la orden del cliente</li>}
        </ul>
      </>}

      {tab === 'ops' && ev.ops.map(op => {
        const vs = op.versiones, ult = vs.at(-1)
        const cambios = vs.length > 1 ? diffLineas(vs.at(-2).lineas, ult.lineas) : []
        return (
          <div key={op.numero} className="card op">
            <div className="op-cab">
              <h3>{op.numero} <span className="tag">versión {ult.v}</span></h3>
              <span className="sub">Emitida el {fecha(ult.fecha)}</span>
            </div>
            <p><b>{op.cliente}</b> · agencia {op.agencia} · {op.ejecutivo}</p>
            {cambios.length > 0 && (
              <div className="panel alerta">
                <h4>⚠ Cambió respecto a la versión {vs.at(-2).v}</h4>
                <ul>{cambios.map((c, i) => <li key={i}>
                  {c.tipo === 'nueva' && <>Se agregó <b>{c.l.formato.toLowerCase()}</b> ({c.l.programa.toLowerCase()}) → avisar a {areasDeLinea(c.l).join(' y ')}</>}
                  {c.tipo === 'cambio' && <><b>{c.l.formato.toLowerCase()}</b> ({c.l.programa.toLowerCase()}): pasó de {c.antes} a {c.l.cant}</>}
                  {c.tipo === 'eliminada' && <>Se quitó <b>{c.l.formato.toLowerCase()}</b> ({c.l.programa.toLowerCase()})</>}
                </li>)}</ul>
              </div>)}
            <Lineas lineas={ult.lineas} verValores={verValores} />
            {verValores
              ? <p className="num"><b>Total neto: {pesos(ult.lineas.reduce((s, l) => s + l.neto, 0))}</b></p>
              : <Ayuda>🔒 Los valores en pesos solo los ven Comercial, Pauta y BTL.</Ayuda>}
            {ult.nota && <Ayuda>Observaciones de la OP: {ult.nota}</Ayuda>}
          </div>
        )
      })}

      {tab === 'acuses' && <>
        <Ayuda>Cada área confirma la versión que recibió. Si confirmó una versión vieja, todavía no conoce el último cambio.</Ayuda>
        <table>
          <thead><tr><th>Área</th>{ev.ops.map(o => <th key={o.numero}>{o.numero} (vigente: v{o.versiones.at(-1).v})</th>)}</tr></thead>
          <tbody>{AREAS.map(a => <tr key={a}><td><b>{a}</b></td>{ev.ops.map(o => {
            const v = ev.acuses[a]?.[o.numero], ult = o.versiones.at(-1).v
            const toca = a === 'Comercial' || ult && o.versiones.at(-1).lineas.some(l => areasDeLinea(l).includes(a))
            if (!toca) return <td key={o.numero} className="sub">No le aplica</td>
            return <td key={o.numero}>{!v ? <span className="estado pendiente"><i>!</i> No ha confirmado</span>
              : v < ult ? <span className="estado cambio"><i>⚠</i> Confirmó v{v} (vieja)</span>
              : <span className="estado lista"><i>✓</i> Confirmó v{v}</span>}</td>
          })}</tr>)}</tbody>
        </table>
      </>}
    </section>
  )
}

function MiArea({ area, eventos, acusar }) {
  const visibles = eventos.filter(ev => estadoArea(ev, area).estado !== 'na')
  return (
    <section>
      <h1>Tareas de {area}</h1>
      <Ayuda>{QUE_HACE[area]} Revisa lo que te toca en cada evento y pulsa <b>“Confirmar que lo recibí”</b>. Así queda registro de quién recibió qué y cuándo.</Ayuda>
      {visibles.map(ev => (
        <div key={ev.id} className="card op">
          <div className="op-cab">
            <h3>{ev.nombre}</h3>
            <span className={diasHasta(ev.inicio) <= 3 ? 'urgente' : 'sub'}>faltan {dias(diasHasta(ev.inicio))} · {fecha(ev.inicio)}</span>
          </div>
          {ev.ops.map(op => {
            const ult = op.versiones.at(-1).v, vista = ev.acuses[area]?.[op.numero]
            const mias = tareasDeEvento(ev).filter(t => t.area === area && t.op === op.numero)
            if (!mias.length && area !== 'Comercial') return null
            const estado = vista === ult ? 'lista' : vista ? 'cambio' : 'pendiente'
            return (
              <div key={op.numero} className={`bloque borde-${estado}`}>
                <div className="op-cab">
                  <b>{op.numero} · {op.cliente}</b>
                  {estado === 'lista'
                    ? <span className="estado lista"><i>✓</i> Recibido (v{ult})</span>
                    : <button className="primario" onClick={() => acusar(ev.id, area, op.numero, ult)}>
                        {estado === 'cambio' ? `⚠ La OP cambió: confirmar versión ${ult}` : 'Confirmar que lo recibí'}</button>}
                </div>
                {mias.length > 0 && <ul className="tareas">{mias.map(t => <li key={t.id}>{t.desc}</li>)}</ul>}
              </div>
            )
          })}
        </div>
      ))}
    </section>
  )
}

const EXTRAIDO = {
  numero: 'OP90003', fecha: '2027-03-11', cliente: 'BEBIDAS FICTICIAS DEL VALLE SAS', agencia: 'AGENCIA EJEMPLO DE MEDIOS SAS',
  evento_sugerido: { id: 1, nombre: 'Festival Gastronómico de Ejemplo', confianza: 0.93, motivo: 'El producto y las observaciones coinciden en nombre, fechas y lugar' },
  lineas: [{ medio: 'MARCA DIGITAL', programa: 'REDES SOCIALES', formato: 'REEL', dur: null, cant: 1, tarifa: 3000000, neto: 1530000 }],
  validaciones: [['ok', 'La suma de las líneas coincide con el subtotal'], ['ok', 'OP nueva: no existía en el sistema'], ['warn', 'Se emitió 1 día antes del evento']],
}

function CargarOP() {
  const [paso, setPaso] = useState(1)
  return (
    <section>
      <h1>Cargar una OP</h1>
      <ol className="stepper">
        {['Subir el PDF', 'Revisar lo que leyó la IA', 'Publicar y avisar'].map((t, i) =>
          <li key={t} className={paso === i + 1 ? 'on' : paso > i + 1 ? 'hecho' : ''}>{i + 1}. {t}</li>)}
      </ol>
      {paso === 1 && <div className="drop" onClick={() => setPaso(2)}>
        <b>📄 Arrastra aquí el PDF de la OP</b><br />o haz clic para elegirlo<br /><small>(en el prototipo, el clic simula la carga)</small></div>}
      {paso === 2 && <>
        <Ayuda>La IA propone; tú decides. Revisa los datos y el evento sugerido antes de publicar.</Ayuda>
        <div className="grid2">
          <div className="card">
            <h3>{EXTRAIDO.numero} · {EXTRAIDO.cliente}</h3>
            <p className="sub">Agencia: {EXTRAIDO.agencia} · emitida {fecha(EXTRAIDO.fecha)}</p>
            <label className="campo">¿A qué evento pertenece?
              <select defaultValue="1">{EVENTOS.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}<option>+ Crear evento nuevo</option></select>
            </label>
            <small className="sub">Sugerido por la IA con {Math.round(EXTRAIDO.evento_sugerido.confianza * 100)} % de confianza: {EXTRAIDO.evento_sugerido.motivo}.</small>
          </div>
          <div className="card">
            <h3>Revisiones automáticas</h3>
            <ul className="checks">{EXTRAIDO.validaciones.map(([t, v]) => <li key={v} className={t}>{t === 'ok' ? '✓' : '⚠'} {v}</li>)}</ul>
          </div>
        </div>
        <h3>Líneas extraídas</h3>
        <Lineas lineas={EXTRAIDO.lineas} verValores />
        <details><summary>Ver datos técnicos (JSON)</summary><pre>{JSON.stringify(EXTRAIDO, null, 2)}</pre></details>
        <div className="acciones">
          <button className="primario" onClick={() => setPaso(3)}>Publicar y avisar a las áreas</button>
          <button onClick={() => setPaso(1)}>Descartar</button>
        </div>
      </>}
      {paso === 3 && <div className="panel ok">
        <h3>✓ OP90003 publicada</h3>
        <p>Se avisó a <b>Digital</b> por Google Chat, sin valores en pesos. Su estado queda en “Falta confirmar” hasta que confirme.</p>
        <button onClick={() => setPaso(1)}>Cargar otra OP</button>
      </div>}
    </section>
  )
}

export default function App() {
  const [eventos, setEventos] = useState(EVENTOS)
  const [vista, setVista] = useState('tablero')
  const [eventoId, setEventoId] = useState(null)
  const [area, setArea] = useState('Pauta')
  const verValores = AREAS_CON_VALORES.includes(area)
  const puedeCargar = ['Pauta', 'Comercial'].includes(area)

  const acusar = (evId, a, op, v) => setEventos(es => es.map(ev => ev.id !== evId ? ev
    : { ...ev, acuses: { ...ev.acuses, [a]: { ...ev.acuses[a], [op]: v } } }))

  const ir = v => { setVista(v); setEventoId(null) }
  const ev = eventos.find(e => e.id === eventoId)

  return (
    <div className="app">
      <header>
        <div className="marca">RADIOPOLIS <span>Eventos</span></div>
        <nav>
          <button className={vista === 'tablero' ? 'on' : ''} onClick={() => ir('tablero')}>Eventos</button>
          <button className={vista === 'area' ? 'on' : ''} onClick={() => ir('area')}>Mis tareas</button>
          {puedeCargar && <button className={vista === 'cargar' ? 'on' : ''} onClick={() => ir('cargar')}>+ Cargar OP</button>}
        </nav>
        <label className="rol">Soy del área
          <select value={area} onChange={e => { setArea(e.target.value); if (vista === 'cargar') ir('tablero') }}>
            {AREAS.map(a => <option key={a}>{a}</option>)}</select>
        </label>
      </header>
      <div className="demo">
        Demo con datos ficticios · hoy es {fecha(HOY)} de 2027 · Cambia “Soy del área” para ver la app como cada equipo
        {!verValores && ' · 🔒 esta área no ve valores en pesos'}
      </div>
      <main>
        {vista === 'tablero' && !ev && <Tablero eventos={eventos} abrir={setEventoId} />}
        {vista === 'tablero' && ev && <Detalle key={ev.id} ev={ev} verValores={verValores} volver={() => setEventoId(null)} />}
        {vista === 'area' && <MiArea area={area} eventos={eventos} acusar={acusar} />}
        {vista === 'cargar' && <CargarOP />}
      </main>
    </div>
  )
}
