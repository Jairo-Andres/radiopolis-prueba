import { useState } from 'react'
import { PUEDEN_FICHA, fecha, productoDe } from './data.js'
import { Icono } from './ui.jsx'

// Ficha de ejecución de una línea de OP: qué implica el producto (catálogo),
// el detalle propio de este cliente (lo escribe Comercial o Pauta) y la prueba que se espera.
export function FichaLinea({ ev, k, l, yo, dispatch, compacta = false }) {
  const p = productoDe(l), f = ev.fichas?.[k]
  const puede = yo.rol === 'admin' || PUEDEN_FICHA.includes(yo.area)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(f?.texto || '')
  const guardar = () => { dispatch({ type: 'ficha', eventoId: ev.id, key: k, texto: texto.trim() }); setEditando(false) }

  if (compacta) return (
    <details className="ficha compacta">
      <summary><Icono n="doc" s={11} />Qué entregar{p ? ` · prueba: ${p.prueba.toLowerCase()}` : ''}</summary>
      <Cuerpo p={p} f={f} />
    </details>)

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
