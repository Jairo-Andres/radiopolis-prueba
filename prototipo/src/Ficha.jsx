import { useState } from 'react'
import { PUEDEN_FICHA, fecha, productoDe, puedeMarcar } from './data.js'
import { Icono } from './ui.jsx'
import { SubirEvidencia, VerEvidencia } from './Cierre.jsx'

// Ficha de ejecución de una línea de OP: qué implica el producto (catálogo),
// el detalle propio de este cliente (lo escribe Comercial o Pauta) y la prueba que se espera.
export function FichaLinea({ ev, k, l, yo, dispatch }) {
  const p = productoDe(l), f = ev.fichas?.[k]
  const puede = yo.rol === 'admin' || PUEDEN_FICHA.includes(yo.area)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(f?.texto || '')
  const guardar = () => { dispatch({ type: 'ficha', eventoId: ev.id, key: k, texto: texto.trim() }); setEditando(false) }

  return (
    <div className="ficha">
      <div className="ficha-cab">
        <b className="cap">{l.formato.toLowerCase()}</b><span className="sub">{l.medio} · {l.programa.toLowerCase()} × {l.cant.toLocaleString('es-CO')}</span>
        {p ? <span className="tag">{p.nombre}</span> : <span className="tag falta">Sin producto en el catálogo</span>}
      </div>
      {editando
        ? <div className="ficha-editar">
            <textarea rows="3" autoFocus value={texto} onChange={e => setTexto(e.target.value)} placeholder="Lo específico de este cliente: copy, horarios, artista, medidas, quién aprueba… (sale de la cotización BTL y la orden del cliente)" />
            <div className="acciones"><button className="btn chico" onClick={() => setEditando(false)}>Cancelar</button><button className="btn chico primario" onClick={guardar}>Guardar ficha</button></div>
          </div>
        : <Cuerpo p={p} f={f} editar={puede ? () => { setTexto(f?.texto || ''); setEditando(true) } : null} />}
    </div>)
}

function Cuerpo({ p, f, editar }) {
  return (
    <dl className="ficha-cuerpo">
      <dt>Qué se entrega</dt><dd>{p ? p.entrega : <span className="sub">Este formato no está en el catálogo. El administrador puede agregarlo.</span>}</dd>
      <dt>Detalle de este cliente</dt>
      <dd>{f?.texto ? <>{f.texto}<span className="sub"> · {f.por}, {fecha(f.en.slice(0, 10))}</span></> : <span className="sub falta-texto">Sin detalle todavía{editar ? '' : '. Lo completa Comercial o Pauta.'}</span>}
        {editar && <button className="enlace" onClick={editar}>{f?.texto ? 'Editar' : 'Completar'}</button>}</dd>
      <dt>Prueba al cierre</dt><dd>{p ? p.prueba : <span className="sub">—</span>}</dd>
    </dl>)
}

// Debajo de cada tarea: una sola línea con qué entregar, evidencias y aclaraciones; se despliega al hacer clic.
export function ExtrasTarea({ ev, t, yo, usuarios, dispatch }) {
  const [abierto, setAbierto] = useState(false)
  const [nota, setNota] = useState('')
  const [subir, setSubir] = useState(null)
  const [ver, setVer] = useState(null)
  const p = t.l ? productoDe(t.l) : null
  const evid = t.linea ? ev.evidencias?.[t.linea] || [] : []
  const notas = ev.notasTarea?.[t.id] || []
  const f = t.linea ? ev.fichas?.[t.linea] : null
  const puedeSubir = !!t.linea && !ev.cerrado && puedeMarcar(ev, t, yo, usuarios)
  const puedeNota = yo.rol === 'admin' || yo.area === t.area || PUEDEN_FICHA.includes(yo.area)
  const enviar = () => { if (!nota.trim()) return; dispatch({ type: 'notaTarea', eventoId: ev.id, tarea: t, texto: nota.trim() }); setNota('') }

  return (
    <div className={`extras-tarea ${abierto ? 'abierto' : ''}`}>
      <button className="extras-resumen" onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>
        <Icono n={abierto ? 'arriba' : 'abajo'} s={11} />
        {p ? <span className="extras-entrega"><b>Entregar:</b> {p.nombre.toLowerCase()}{f ? ' · con detalle del cliente' : ''}</span> : <span className="extras-entrega"><b>Detalle</b></span>}
        {t.linea && <span className={`chip-mini ${evid.length ? 'ok' : ''}`}><Icono n="subir" s={11} />{evid.length ? `${evid.length} evidencia${evid.length > 1 ? 's' : ''}` : 'Sin evidencia'}</span>}
        <span className={`chip-mini ${notas.length ? 'info' : ''}`}><Icono n="chat" s={11} />{notas.length ? `${notas.length} aclaraci${notas.length > 1 ? 'ones' : 'ón'}` : 'Aclaraciones'}</span>
      </button>
      {abierto && <div className="extras-panel">
        {t.linea && <>
          <dl className="ficha-cuerpo">
            <dt>Qué se entrega</dt><dd>{p ? p.entrega : <span className="sub">Formato sin producto en el catálogo.</span>}</dd>
            <dt>Detalle del cliente</dt><dd>{f?.texto || <span className="sub falta-texto">Sin detalle todavía. Lo completa Comercial o Pauta en Órdenes de pauta.</span>}</dd>
            <dt>Prueba al cierre</dt><dd>{p ? p.prueba : '—'}</dd>
          </dl>
          <div className="extras-bloque">
            <span className="extras-titulo">Evidencias de esta línea</span>
            <div className="extras-evid">
              {evid.map(x => <button key={x.id} className="chip-evid" onClick={() => setVer(x)} title={`${x.autor} · ${x.area}`}><Icono n="doc" s={11} />{x.nombre}</button>)}
              {!evid.length && <span className="sub">Nadie ha subido la prueba todavía.</span>}
              {puedeSubir && <label className="btn chico"><Icono n="subir" s={12} />Subir evidencia
                <input type="file" accept="image/*,application/pdf" hidden onChange={e => { const a = e.target.files[0]; if (a) setSubir(a); e.target.value = '' }} /></label>}
            </div>
            {!puedeSubir && !ev.cerrado && <span className="sub">La sube quien tiene asignada la tarea o el jefe del área.</span>}
          </div>
        </>}
        <div className="extras-bloque">
          <span className="extras-titulo">Aclaraciones</span>
          {notas.length ? <ul className="extras-notas">{notas.map(n => <li key={n.id}><p>{n.texto}</p><span className="sub">{n.por} · {n.area} · {fecha(n.en.slice(0, 10))} {n.en.slice(11)}</span></li>)}</ul>
            : <span className="sub">Sin aclaraciones. Úsalas para dejar por escrito un cambio o una duda sobre esta tarea.</span>}
          {puedeNota && <div className="extras-nueva">
            <input value={nota} onChange={e => setNota(e.target.value)} onKeyDown={e => e.key === 'Enter' && enviar()} placeholder="Ej.: el cliente pidió cambiar el copy; el stand va al lado izquierdo…" />
            <button className="btn chico primario" disabled={!nota.trim()} onClick={enviar}>Agregar</button></div>}
        </div>
      </div>}
      {subir && <SubirEvidencia linea={{ l: t.l, op: { numero: t.op } }} archivo={subir} cerrar={() => setSubir(null)}
        guardar={evidencia => dispatch({ type: 'evidencia', eventoId: ev.id, key: t.linea, evidencia })} />}
      {ver && <VerEvidencia x={ver} cerrar={() => setVer(null)} />}
    </div>)
}
