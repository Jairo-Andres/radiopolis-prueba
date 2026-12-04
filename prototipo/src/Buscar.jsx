import { useEffect, useRef, useState } from 'react'
import { estadoArea, fecha, opsDeArea } from './data.js'
import { Icono } from './ui.jsx'

const norma = x => String(x || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

// Búsqueda global por número de OP, cliente, agencia, orden del cliente o evento.
// Cada área solo encuentra los eventos y OP en los que participa.
export default function Buscar({ eventos, yo, abrir, cerrar }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const input = useRef(null)
  useEffect(() => {
    input.current?.focus()
    const tecla = e => e.key === 'Escape' && cerrar()
    document.addEventListener('keydown', tecla)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = '' }
  }, [])

  const todoVisible = !yo.area || ['Pauta', 'Comercial'].includes(yo.area)
  const visibles = eventos.filter(ev => todoVisible || estadoArea(ev, yo.area).estado !== 'na')
  const t = norma(q.trim())
  const resultados = !t ? [] : [
    ...visibles.flatMap(ev => (todoVisible ? ev.ops : opsDeArea(ev, yo.area))
      .filter(op => [op.numero, op.cliente, op.agencia, op.ordenCliente, op.ejecutivo].some(x => norma(x).includes(t)))
      .map(op => ({ k: `op-${op.numero}`, tipo: 'OP', icono: 'doc', titulo: `${op.numero} · ${op.cliente}`, sub: `${op.agencia} · v${op.versiones.at(-1).v} · ${ev.nombre}`, ev, tab: 'ops' }))),
    ...visibles.filter(ev => [ev.nombre, ev.lugar].some(x => norma(x).includes(t)))
      .map(ev => ({ k: `ev-${ev.id}`, tipo: 'Evento', icono: 'calendario', titulo: ev.nombre, sub: `${fecha(ev.inicio)} · ${ev.lugar}`, ev, tab: 'resumen' })),
  ].slice(0, 12)
  const ir = r => { abrir(r.ev.id, r.tab); cerrar() }
  const teclas = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(i => Math.min(i + 1, resultados.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel(i => Math.max(i - 1, 0)) }
    if (e.key === 'Enter' && resultados[sel]) ir(resultados[sel])
  }
  const resaltar = txt => {
    const i = norma(txt).indexOf(t)
    return i < 0 || !t ? txt : <>{txt.slice(0, i)}<mark>{txt.slice(i, i + t.length)}</mark>{txt.slice(i + t.length)}</>
  }

  return (
    <div className="buscar-fondo" onClick={cerrar}>
      <div className="buscar" role="dialog" aria-modal="true" aria-label="Buscar" onClick={e => e.stopPropagation()}>
        <label className="buscar-input"><Icono n="buscar" s={18} />
          <input ref={input} value={q} onChange={e => { setQ(e.target.value); setSel(0) }} onKeyDown={teclas} placeholder="Número de OP, cliente, agencia o evento…" />
          <button className="btn chico" onClick={cerrar}>Esc</button></label>
        {t && <ul className="buscar-lista">
          {resultados.map((r, i) => (
            <li key={r.k}><button className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={() => ir(r)}>
              <span className="buscar-icono"><Icono n={r.icono} s={15} /></span>
              <span className="buscar-txt"><b>{resaltar(r.titulo)}</b><span className="sub">{r.sub}</span></span>
              <span className="tag">{r.tipo}</span></button></li>))}
          {!resultados.length && <li className="buscar-vacio">Nada coincide con “{q}”{todoVisible ? '' : ` en los eventos de ${yo.area}`}.</li>}
        </ul>}
        {!t && <p className="buscar-ayuda sub">Prueba con <b>OP90002</b>, <b>bebidas</b> o <b>feria</b>. {todoVisible ? '' : `Solo ves los eventos en los que participa ${yo.area}.`} Usa ↑ ↓ y Enter.</p>}
      </div>
    </div>
  )
}
