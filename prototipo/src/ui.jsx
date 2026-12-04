import { useEffect, useState } from 'react'
import { AREAS, areasDeLinea, diffLineas, fecha, opsDeArea, pesos } from './data.js'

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
  mas: 'M12 5v14M5 12h14',
  buscar: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  engranaje: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  basura: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6',
  arriba: 'M18 15l-6-6-6 6',
  abajo: 'M6 9l6 6 6-6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  grafico: 'M3 3v18h18M8 17V11M13 17V7M18 17v-4',
  cerrar: 'M18 6L6 18M6 6l12 12',
  externo: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3',
  enviar: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  campana: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  descargar: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  luna: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  sol: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  salir: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  ojo: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
}
export const Icono = ({ n, s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[n]} /></svg>
)

export const ESTADOS = {
  lista: { label: 'Lista', icono: 'check' },
  proceso: { label: 'En proceso', icono: 'reloj' },
  pendiente: { label: 'Falta confirmar', icono: 'alerta' },
  cambio: { label: 'Cambios sin ver', icono: 'cambio' },
  na: { label: 'No participa', icono: null },
}

export function Estado({ e }) {
  const s = ESTADOS[e.estado]
  return <span className={`badge ${e.estado}`}>{s.icono && <Icono n={s.icono} s={12} />}{s.label}</span>
}

export function Cuenta({ d }) {
  return <div className={`cuenta ${d <= 3 ? 'riesgo' : d <= 10 ? 'pronto' : ''}`}><b>{d}</b><span>{d === 1 ? 'día' : 'días'}</span></div>
}

export function Anillo({ valor, total }) {
  const p = total ? valor / total : 0, r = 22, c = 2 * Math.PI * r
  return (
    <svg width="56" height="56" className="anillo">
      <circle cx="28" cy="28" r={r} className="fondo" />
      <circle cx="28" cy="28" r={r} className="valor" strokeDasharray={c} strokeDashoffset={c * (1 - p)} />
      <text x="28" y="32" textAnchor="middle">{valor}/{total}</text>
    </svg>
  )
}

export function Modal({ titulo, sub, cerrar, children, ancho = 1000, alto, clase = '' }) {
  useEffect(() => {
    const tecla = e => e.key === 'Escape' && cerrar()
    document.addEventListener('keydown', tecla)
    document.body.style.overflow = 'hidden' // evita que el fondo se desplace en el celular
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = '' }
  }, [])
  return (
    <div className="modal-fondo" onClick={cerrar}>
      <div className={`modal ${clase}`} role="dialog" aria-modal="true" style={{ width: `min(${ancho}px, 100%)`, height: alto }} onClick={e => e.stopPropagation()}>
        <div className="modal-cab">
          <div><h3>{titulo}</h3>{sub && <span className="sub">{sub}</span>}</div>
          <button className="btn" onClick={cerrar}><Icono n="cerrar" s={14} /><span className="txt-cerrar">Cerrar</span></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Lineas({ lineas, verValores }) {
  return (
    <div className="tabla"><table>
      <thead><tr><th>Producto vendido</th><th>Medio</th><th className="num">Cant.</th><th>Responsable</th>{verValores && <th className="num">Valor neto</th>}</tr></thead>
      <tbody>{lineas.map((l, i) => {
        const areas = areasDeLinea(l)
        return (
          <tr key={i} className={l.dudosa ? 'dudosa' : ''}>
            <td><b className="cap">{l.formato.toLowerCase()}</b>{l.dur ? <span className="sub"> · {l.dur} s</span> : ''}</td>
            <td>{l.medio}<span className="sub cap">{l.programa.toLowerCase()}</span></td>
            <td className="num">{l.dudosa && <span className="chip-duda" title="La IA no está segura de este valor">?</span>}{l.cant.toLocaleString('es-CO')}</td>
            <td>{areas.length ? areas.map(a => <span key={a} className="tag">{a}</span>) : <span className="tag falta">Sin regla</span>}</td>
            {verValores && <td className="num">{pesos(l.neto)}</td>}
          </tr>)
      })}</tbody>
    </table></div>
  )
}

/* ---------- Visor de documentos ---------- */
export function HojaOP({ op, version, verValores, subtotalPDF }) {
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
      {verValores && <p className="num"><b>Subtotal neto {pesos(neto)}</b>{subtotalPDF != null && subtotalPDF !== neto && <span className="error-campo"><br />El PDF dice {pesos(subtotalPDF)}: no cuadra</span>}</p>}
      <p className="hoja-obs"><b>Observaciones:</b> {version.nota || '—'}</p>
    </div>
  )
}

export function HojaDoc({ doc, verValores }) {
  const valores = doc.conValores && verValores
  const total = doc.items.reduce((s, i) => s + (i.cant || 0) * (i.vu || 0), 0)
  return (
    <div className="hoja">
      <div className="hoja-cab"><b>{doc.tipo.toUpperCase()}</b><span>{doc.nombre} · {doc.fecha}</span></div>
      <p className="sub">Elaborado por {doc.autor}. {doc.resumen}</p>
      {doc.items.length > 0 ? (
        <div className="tabla"><table>
          <thead><tr><th>#</th><th>Requerimiento</th>{doc.conValores && <th className="num">Cant.</th>}<th>Áreas involucradas</th>{valores && <th className="num">Valor</th>}</tr></thead>
          <tbody>{doc.items.map((it, i) => <tr key={i}><td>{i + 1}</td><td>{it.desc}</td>
            {doc.conValores && <td className="num">{it.cant?.toLocaleString('es-CO')} {it.unidad}</td>}
            <td>{it.areas.map(x => <span key={x} className="tag">{x}</span>)}</td>
            {valores && <td className="num">{pesos(it.cant * it.vu)}</td>}</tr>)}</tbody>
        </table></div>) : <p className="sub">Documento adjuntado manualmente: el detalle está en el PDF.</p>}
      {valores && total > 0 && <p className="num"><b>Costo de producción {pesos(total)}</b></p>}
    </div>
  )
}

export function Visor({ doc, cerrar, verValores, puedeVerValores }) {
  const esOP = doc.kind === 'op'
  const conValores = esOP || doc.doc.conValores
  const pdf = esOP ? doc.version.pdf : doc.doc.pdf
  const bloqueado = conValores && !verValores
  const [modo, setModo] = useState(pdf && !bloqueado ? 'pdf' : 'sistema')
  const titulo = esOP ? `${doc.op.numero} · versión ${doc.version.v}` : `${doc.doc.tipo} · ${doc.doc.nombre}`
  const src = pdf && (pdf.startsWith('blob:') ? pdf : `${import.meta.env.BASE_URL}${pdf}`)
  return (
    <Modal titulo={<><Icono n="doc" />{titulo}</>} sub={esOP ? doc.op.descripcion : doc.doc.resumen} cerrar={cerrar} alto="min(88vh, 900px)">
      <div className="segmento">
        <button className={modo === 'pdf' ? 'on' : ''} onClick={() => setModo('pdf')}>Documento original (PDF)</button>
        <button className={modo === 'sistema' ? 'on' : ''} onClick={() => setModo('sistema')}>Datos que leyó el sistema</button>
        {esOP && <span className="sub">Emitida el {fecha(doc.version.fecha)}</span>}
        {modo === 'pdf' && src && !bloqueado && <a className="abrir-pdf" href={src} target="_blank" rel="noreferrer"><Icono n="externo" s={13} />Abrir PDF aparte</a>}
      </div>
      <div className="modal-cuerpo">
        {modo === 'sistema' && (esOP ? <HojaOP op={doc.op} version={doc.version} verValores={verValores} /> : <HojaDoc doc={doc.doc} verValores={verValores} />)}
        {modo === 'pdf' && (
          bloqueado ? <div className="vacio-doc"><Icono n="candado" s={28} /><b>El PDF original incluye valores en pesos</b><span className="sub">{puedeVerValores ? 'Tienes los valores ocultos. Actívalos en “Mostrar valores en pesos” del menú lateral para abrirlo.' : 'Solo Comercial, Pauta y BTL lo pueden abrir. Tu área ve los datos leídos por el sistema, sin valores.'}</span><button className="btn" onClick={() => setModo('sistema')}>Ver datos sin valores</button></div>
            : src ? <iframe title={titulo} src={src} />
            : <div className="vacio-doc"><Icono n="doc" s={28} /><b>Este documento no tiene PDF</b><span className="sub">Los PDF que adjuntas en la demo solo viven mientras la pestaña esté abierta.</span></div>
        )}
      </div>
    </Modal>
  )
}

/* ---------- Ventana de confirmación con estilo (reemplaza confirm()) ---------- */
export function Confirmar({ titulo, sub, icono = 'alerta', tono = 'pri', children, textoAceptar, tonoAceptar = 'primario', aceptar, cerrar }) {
  return (
    <Modal titulo={<><span className={`confirmar-icono ${tono}`}><Icono n={icono} s={18} /></span>{titulo}</>} sub={sub} cerrar={cerrar} ancho={560} alto="auto" clase="confirmar">
      <div className="confirmar-cuerpo">{children}</div>
      <div className="confirmar-pie">
        <button className="btn" onClick={cerrar}>Cancelar</button>
        <button className={`btn ${tonoAceptar}`} onClick={() => { aceptar(); cerrar() }}>{textoAceptar}</button>
      </div>
    </Modal>
  )
}

/* ---------- Qué cambió entre dos versiones de una OP ---------- */
const TIPO_CAMBIO = {
  nueva: { label: 'Nuevo', cls: 'nuevo', icono: 'mas' },
  sube: { label: 'Aumentó', cls: 'sube', icono: 'arriba' },
  baja: { label: 'Disminuyó', cls: 'baja', icono: 'abajo' },
  eliminada: { label: 'Se quitó', cls: 'quitado', icono: 'basura' },
}
export function CambiosVersion({ de, a, titulo, miArea }) {
  const cambios = diffLineas(de.lineas, a.lineas).map(c => ({ ...c, k: c.tipo === 'cambio' ? (c.l.cant > c.antes ? 'sube' : 'baja') : c.tipo }))
  if (!cambios.length) return null
  const areas = [...new Set(cambios.flatMap(c => areasDeLinea(c.l)))]
  return (
    <div className="cambios">
      <div className="cambios-cab">
        <span className="cambios-icono"><Icono n="cambio" s={16} /></span>
        <div><b>{titulo || `Qué cambió de la versión ${de.v} a la ${a.v}`}</b>
          <span className="sub">v{de.v} del {fecha(de.fecha)} → v{a.v} del {fecha(a.fecha)} · {cambios.length} {cambios.length === 1 ? 'cambio' : 'cambios'} · se avisó a {areas.join(', ')}</span></div>
      </div>
      <div className="tabla"><table className="tabla-cambios">
        <thead><tr><th>Producto</th><th className="num">v{de.v}</th><th></th><th className="num">v{a.v}</th><th>Cambio</th><th>Áreas que deben revisar</th></tr></thead>
        <tbody>{cambios.map((c, i) => {
          const t = TIPO_CAMBIO[c.k]
          const antes = c.k === 'nueva' ? null : c.k === 'eliminada' ? c.l.cant : c.antes
          const despues = c.k === 'eliminada' ? null : c.l.cant
          return (
            <tr key={i} className={t.cls}>
              <td><b className="cap">{c.l.formato.toLowerCase()}</b><span className="sub">{c.l.medio} · <span className="cap">{c.l.programa.toLowerCase()}</span></span></td>
              <td className="num antes">{antes ?? '—'}</td>
              <td className="flecha-cambio">→</td>
              <td className="num despues">{despues ?? '—'}</td>
              <td><span className={`chip-cambio ${t.cls}`}><Icono n={t.icono} s={11} />{t.label}{c.k === 'sube' || c.k === 'baja' ? ` ${c.k === 'sube' ? '+' : '−'}${Math.abs(c.l.cant - c.antes)}` : ''}</span></td>
              <td>{areasDeLinea(c.l).map(x => <span key={x} className={`tag ${x === miArea ? 'tag-mia' : ''}`}>{x === miArea ? `${x} (tú)` : x}</span>)}</td>
            </tr>)
        })}</tbody>
      </table></div>
      {a.nota && <p className="cambios-nota"><b>Observación de la OP:</b> {a.nota}</p>}
    </div>
  )
}

/* ---------- Exportar a CSV (se abre en Excel o Google Sheets) ---------- */
export function descargarCSV(nombre, filas) {
  const celda = v => { const x = String(v ?? ''); return /[;"\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x }
  const csv = '\ufeff' + filas.map(f => f.map(celda).join(';')).join('\r\n') // BOM y ; para que Excel en español lo abra bien
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = nombre
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// Filas de "quién recibió qué y cuándo" para uno o varios eventos
export function filasConfirmaciones(eventos) {
  const filas = [['Evento', 'Fecha del evento', 'OP', 'Cliente', 'Versión vigente', 'Publicada', 'Área', 'Versión confirmada', 'Confirmó el', 'Estado']]
  for (const ev of eventos) for (const op of ev.ops) {
    const ult = op.versiones.at(-1)
    for (const area of AREAS) {
      if (!opsDeArea(ev, area).includes(op)) continue
      const v = ev.acuses[area]?.[op.numero], cuando = ev.acuseFechas?.[area]?.[op.numero]
      filas.push([ev.nombre, ev.inicio, op.numero, op.cliente, `v${ult.v}`, `${ult.fecha}${ult.publicada ? ` ${ult.publicada}` : ''}`, area,
        v ? `v${v}` : '', cuando || '', !v ? 'Sin confirmar' : v < ult.v ? 'Confirmó una versión vieja' : 'Confirmó la vigente'])
    }
  }
  return filas
}
