import { useEffect, useRef, useState } from 'react'
import { AREAS, PUEDEN_AVISAR, cuando, diasHasta, estadoArea, fecha, iniciales, opsDeArea } from './data.js'
import { Estado, Icono } from './ui.jsx'

// ---------- Utilidades de hilos ----------
export const mensajesDe = (s, hilo) => hilo === 'general' ? s.general : (s.eventos.find(e => e.id === hilo)?.comentarios || [])
export function noLeidos(s, yo, hilo) {
  const msgs = mensajesDe(s, hilo)
  const leidos = s.lecturas[yo.id]?.[hilo] || 0
  return msgs.slice(leidos).filter(m => m.autor !== yo.nombre).length
}
export const totalNoLeidos = (s, yo) => ['general', ...s.eventos.map(e => e.id)].reduce((n, h) => n + noLeidos(s, yo, h), 0)
export const puedeAvisar = yo => yo.rol === 'admin' || PUEDEN_AVISAR.includes(yo.area)
const puedeMarcarAcuerdo = yo => yo.rol === 'admin' || yo.area === 'Pauta'

// Resalta las menciones @Área dentro del texto
function Texto({ t, yo }) {
  const partes = t.split(new RegExp(`(@(?:${AREAS.join('|')}))`, 'g'))
  return <p>{partes.map((p, i) => p.startsWith('@') && AREAS.includes(p.slice(1))
    ? <span key={i} className={`mencion ${p.slice(1) === yo.area ? 'a-mi' : ''}`}>{p}</span> : p)}</p>
}

// ---------- Hilo (se usa aquí y en la pestaña del evento) ----------
export function Hilo({ s, yo, hilo, dispatch, verDoc, compacto }) {
  const ev = hilo !== 'general' && s.eventos.find(e => e.id === hilo)
  const msgs = mensajesDe(s, hilo)
  const [texto, setTexto] = useState('')
  const [ref, setRef] = useState('')
  const fin = useRef(null)
  const soloLectura = hilo === 'general' && !puedeAvisar(yo)

  useEffect(() => { dispatch({ type: 'leerHilo', hilo, n: msgs.length }) }, [hilo, msgs.length, yo.id])
  useEffect(() => { fin.current?.scrollIntoView({ block: 'nearest' }) }, [hilo, msgs.length])

  const refs = ev ? [...ev.ops.map(o => ({ v: `op:${o.numero}`, l: `${o.numero} · ${o.cliente}` })), ...ev.documentos.map(d => ({ v: `doc:${d.id}`, l: `${d.nombre} · ${d.tipo}` }))] : []
  const abrirRef = r => {
    if (r.tipo === 'op') { const op = ev.ops.find(o => o.numero === r.id); op && verDoc({ kind: 'op', op, version: op.versiones.at(-1) }) }
    else { const d = ev.documentos.find(d => d.id === r.id); d && verDoc({ kind: 'doc', doc: d }) }
  }
  const nombreRef = r => r.tipo === 'op' ? r.id : ev?.documentos.find(d => d.id === r.id)?.nombre || 'documento'
  const enviar = e => {
    e.preventDefault()
    if (!texto.trim()) return
    const [tipo, id] = ref ? ref.split(':') : []
    dispatch({ type: 'comentar', eventoId: ev ? ev.id : null, texto: texto.trim(), ref: ref ? { tipo, id } : undefined })
    setTexto(''); setRef('')
  }
  const participantes = ev ? AREAS.filter(a => a === 'Pauta' || opsDeArea(ev, a).length) : AREAS

  return (
    <div className={`hilo ${compacto ? 'compacto' : ''}`}>
      <ul className="mensajes">
        {msgs.map(c => (
          <li key={c.id} className={`${c.autor === yo.nombre ? 'mio' : ''} ${c.acuerdo ? 'es-acuerdo' : ''}`}>
            <span className="avatar">{iniciales(c.area)}</span>
            <div className="burbuja">
              <div className="msg-cab"><b>{c.autor}</b><span className="sub">{c.area} · {fecha(c.fecha)} {c.fecha.slice(11)}</span>
                {c.acuerdo && <span className="badge lista"><Icono n="check" s={11} />Acuerdo</span>}</div>
              <Texto t={c.texto} yo={yo} />
              {c.ref && ev && <button className="ref" onClick={() => abrirRef(c.ref)}><Icono n="doc" s={12} />{nombreRef(c.ref)}</button>}
              {ev && puedeMarcarAcuerdo(yo) && <button className="marcar" onClick={() => dispatch({ type: 'acuerdo', eventoId: ev.id, id: c.id })}>{c.acuerdo ? 'Quitar acuerdo' : 'Marcar como acuerdo'}</button>}
            </div>
          </li>))}
        {!msgs.length && <li className="vacio-hilo"><Icono n="chat" s={22} /><span>Aún no hay mensajes. Usa este hilo para dudas y acuerdos del evento.</span></li>}
        <li ref={fin} />
      </ul>

      {soloLectura
        ? <p className="solo-lectura-nota"><Icono n="candado" s={12} /> En el canal General publican Pauta y el administrador. Para dudas de un evento, usa su conversación.</p>
        : <form className="compositor" onSubmit={enviar}>
          <div className="menciones-rapidas"><span className="sub">Mencionar:</span>
            {participantes.filter(a => a !== yo.area).map(a => <button type="button" key={a} onClick={() => setTexto(t => `${t}${t && !t.endsWith(' ') ? ' ' : ''}@${a} `)}>@{a}</button>)}
          </div>
          <div className="nuevo-msg">
            <input value={texto} onChange={e => setTexto(e.target.value)} placeholder={hilo === 'general' ? 'Escribe un aviso para todas las áreas…' : `Escribe como ${yo.nombre}… (usa @Área para avisar solo a esa área)`} />
            {ev && refs.length > 0 && <select value={ref} onChange={e => setRef(e.target.value)} title="Adjuntar referencia">
              <option value="">Sin adjunto</option>{refs.map(r => <option key={r.v} value={r.v}>{r.l}</option>)}</select>}
            <button className="btn primario" disabled={!texto.trim()}><Icono n="enviar" s={14} />Enviar</button>
          </div>
        </form>}
    </div>
  )
}

// ---------- Bandeja de conversaciones ----------
export default function Conversaciones({ s, yo, dispatch, verDoc, abrirEvento, hiloInicial }) {
  const [hilo, setHilo] = useState(hiloInicial?.h || 'general')
  const [movil, setMovil] = useState(hiloInicial ? 'hilo' : 'lista') // en pantallas chicas se ve la lista o el hilo
  const [soloMios, setSoloMios] = useState(!!yo.area && yo.area !== 'Pauta')
  useEffect(() => { if (hiloInicial) { setHilo(hiloInicial.h); setMovil('hilo') } }, [hiloInicial])

  const ultimo = h => mensajesDe(s, h).at(-1)
  const eventos = s.eventos
    .filter(ev => !soloMios || opsDeArea(ev, yo.area).length)
    .sort((a, b) => (ultimo(b.id)?.fecha || '').localeCompare(ultimo(a.id)?.fecha || '') || a.inicio.localeCompare(b.inicio))
  const ev = hilo !== 'general' && s.eventos.find(e => e.id === hilo)
  const acuerdos = ev ? ev.comentarios.filter(c => c.acuerdo) : []

  const Item = ({ h, titulo, sub, icono }) => {
    const n = noLeidos(s, yo, h), u = ultimo(h)
    return (
      <button className={`hilo-item ${hilo === h ? 'on' : ''} ${n ? 'con' : ''}`} onClick={() => { setHilo(h); setMovil('hilo') }}>
        <span className="hilo-icono">{icono}</span>
        <div className="hilo-txt">
          <div className="hilo-fila"><b>{titulo}</b>{u && <span className="sub">{fecha(u.fecha)}</span>}</div>
          <span className="sub">{sub}</span>
          <span className="hilo-ultimo">{u ? `${u.autor.split(' ')[0]}: ${u.texto}` : 'Sin mensajes'}</span>
        </div>
        {n > 0 && <span className="contador">{n}</span>}
      </button>
    )
  }

  return (
    <div className={`conversaciones ver-${movil}`}>
      <aside className="bandeja">
        <div className="bandeja-cab">
          <b>Conversaciones</b>
          {yo.area && yo.area !== 'Pauta' && <label className="interruptor"><input type="checkbox" checked={soloMios} onChange={e => setSoloMios(e.target.checked)} />Solo mis eventos</label>}
        </div>
        <span className="bandeja-sec">Canal</span>
        <Item h="general" titulo="General" sub="Avisos para todas las áreas" icono={<Icono n="campana" s={15} />} />
        <span className="bandeja-sec">Por evento</span>
        {eventos.map(e => <Item key={e.id} h={e.id} titulo={e.nombre} sub={`${fecha(e.inicio)} · ${cuando(diasHasta(e.inicio))}`} icono={<Icono n="calendario" s={15} />} />)}
      </aside>

      <section className="hilo-panel">
        <div className="hilo-cab">
          <button className="icono-btn solo-movil" onClick={() => setMovil('lista')} aria-label="Volver a conversaciones"><Icono n="atras" s={16} /></button>
          <div className="hilo-titulo"><h3>{ev ? ev.nombre : 'General'}</h3>
            <span className="sub">{ev ? `Participan: ${AREAS.filter(a => a === 'Pauta' || opsDeArea(ev, a).length).join(', ')}` : 'Avisos que no son de un evento: cambios de proceso, proveedores, reglas.'}</span></div>
          {ev && <button className="btn chico" onClick={() => abrirEvento(ev.id)}><span className="txt-largo">Ver evento</span> <Icono n="flecha" s={12} /></button>}
        </div>
        <Hilo s={s} yo={yo} hilo={hilo} dispatch={dispatch} verDoc={verDoc} />
      </section>

      {ev && (
        <aside className="contexto">
          <div className="caja">
            <h3><Icono n="calendario" />El evento</h3>
            <p className="sub">{fecha(ev.inicio)}{ev.fin !== ev.inicio && ` – ${fecha(ev.fin)}`} · {cuando(diasHasta(ev.inicio))}<br />{ev.lugar}<br />{ev.horario}</p>
            {yo.area && <div className="ctx-fila"><span className="sub">Tu área</span><Estado e={estadoArea(ev, yo.area)} /></div>}
          </div>
          <div className="caja">
            <h3><Icono n="check" />Acuerdos ({acuerdos.length})</h3>
            {acuerdos.length ? <ul className="simple acuerdos">{acuerdos.map(c => <li key={c.id}><b>{c.area}:</b> {c.texto}</li>)}</ul>
              : <p className="sub">Pauta marca como acuerdo los mensajes con decisiones. Quedan en el resumen del evento.</p>}
          </div>
          <div className="caja">
            <h3><Icono n="doc" />Documentos</h3>
            <ul className="docs">
              {ev.ops.map(op => <li key={op.numero} className="abrible" onClick={() => verDoc({ kind: 'op', op, version: op.versiones.at(-1) })}><Icono n="doc" s={14} /><div>{op.numero}<span className="sub">{op.cliente}</span></div></li>)}
              {ev.documentos.map(d => <li key={d.id} className="abrible" onClick={() => verDoc({ kind: 'doc', doc: d })}><Icono n="doc" s={14} /><div>{d.nombre}<span className="sub">{d.tipo}</span></div></li>)}
            </ul>
          </div>
        </aside>)}
    </div>
  )
}
