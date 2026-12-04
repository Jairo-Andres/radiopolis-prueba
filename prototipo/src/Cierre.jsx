import { useState } from 'react'
import { AREAS, cumplimiento, diasHasta, estadoArea, fecha, lineasEjecucion, opsDeArea, productoDe, esJefe, responsableDe } from './data.js'
import { Confirmar, Estado, Icono, Modal } from './ui.jsx'

const urlDe = u => !u ? null : u.startsWith('blob:') ? u : `${import.meta.env.BASE_URL}${u}`
const ESTADO_LINEA = { cumplido: ['lista', 'Cumplido'], parcial: ['proceso', 'Parcial'], sin: ['pendiente', 'Sin evidencia'] }

function Barra({ pct }) {
  return <span className="barra"><span style={{ width: `${pct}%` }} className={pct >= 100 ? 'llena' : ''} /></span>
}

export function VerEvidencia({ x, cerrar }) {
  const url = urlDe(x.url), esPdf = x.tipo === 'pdf'
  return (
    <Modal titulo={<><Icono n="doc" />{x.nombre}</>} sub={`${x.autor} · ${x.area} · ${fecha(x.fecha)} ${x.fecha.slice(11)}${x.nota ? ` · ${x.nota}` : ''}`} cerrar={cerrar} ancho={900}>
      <div className="modal-cuerpo evidencia-cuerpo">
        {!url ? <div className="vacio-doc"><Icono n="doc" s={28} /><b>El archivo ya no está disponible</b><span className="sub">Los archivos subidos en la demo solo viven mientras la pestaña esté abierta.</span></div>
          : esPdf ? <iframe title={x.nombre} src={url} /> : <img src={url} alt={x.nombre} />}
      </div>
    </Modal>
  )
}

export function SubirEvidencia({ linea, archivo, cerrar, guardar }) {
  const [nombre, setNombre] = useState(archivo.name.replace(/\.[^.]+$/, ''))
  const [nota, setNota] = useState('')
  const vista = archivo.type.startsWith('image/') ? URL.createObjectURL(archivo) : null
  return (
    <Modal titulo={<><Icono n="subir" />Subir evidencia</>} sub={`${linea.l.formato.toLowerCase()} · ${linea.l.medio} · ${linea.op.numero}`} cerrar={cerrar} ancho={560}>
      <div className="form">
        {vista && <img className="vista-previa" src={vista} alt="" />}
        <label>Qué muestra<input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Ej.: Foto del stand montado" /></label>
        <label>Nota (opcional)<input value={nota} onChange={e => setNota(e.target.value)} placeholder="Ej.: 3 de 3 días cumplidos" /></label>
        <p className="sub">En la demo el archivo no sale de tu navegador. En producción se guarda en Supabase Storage junto al evento.</p>
        <div className="acciones">
          <button className="btn primario" disabled={!nombre.trim()} onClick={() => { guardar({ nombre: nombre.trim(), nota, url: URL.createObjectURL(archivo), tipo: archivo.type === 'application/pdf' ? 'pdf' : 'imagen' }); cerrar() }}>Guardar evidencia</button>
          <button className="btn" onClick={cerrar}>Cancelar</button>
        </div>
      </div>
    </Modal>
  )
}

// ---------- Informe para el cliente (imprimible) ----------
export function Informe({ ev, cerrar }) {
  const lineas = lineasEjecucion(ev)
  const acuerdos = ev.comentarios.filter(c => c.acuerdo)
  return (
    <Modal titulo={<><Icono n="doc" />Informe de ejecución</>} sub="Lo vendido frente a lo ejecutado, con evidencias. Sin valores en pesos: se puede enviar al cliente." cerrar={cerrar}>
      <div className="segmento"><button className="on" onClick={() => window.print()}><Icono n="doc" s={13} /> Imprimir o guardar como PDF</button></div>
      <div className="modal-cuerpo">
        <article className="informe hoja">
          <div className="hoja-cab"><b>RADIOPOLIS · INFORME DE EJECUCIÓN</b><span>Documento ficticio de la prueba técnica</span></div>
          <h2>{ev.nombre}</h2>
          <p className="sub">{fecha(ev.inicio)}{ev.fin !== ev.inicio && ` – ${fecha(ev.fin)}`} 2027 · {ev.lugar}<br />
            {ev.cerrado ? `Cerrado por ${ev.cerrado.por} el ${fecha(ev.cerrado.en)}.` : 'Informe preliminar: el evento aún no se ha cerrado.'} Cumplimiento general: <b>{cumplimiento(ev)} %</b></p>
          {ev.ops.map(op => {
            const ls = lineas.filter(x => x.op === op)
            return (
              <section key={op.numero}>
                <h3>{op.cliente} <span className="tag">{op.numero} v{op.versiones.at(-1).v}</span></h3>
                <div className="tabla"><table>
                  <thead><tr><th>Producto vendido</th><th>Medio</th><th className="num">Vendido</th><th className="num">Ejecutado</th><th className="num">%</th><th>Evidencias</th></tr></thead>
                  <tbody>{ls.map(x => <tr key={x.key}><td className="cap">{x.l.formato.toLowerCase()}</td><td>{x.l.medio}</td>
                    <td className="num">{x.l.cant.toLocaleString('es-CO')}</td><td className="num">{x.hecho.toLocaleString('es-CO')}</td><td className="num"><b>{x.pct} %</b></td>
                    <td>{x.evidencias.length ? x.evidencias.map(e => e.nombre).join('; ') : <span className="sub">—</span>}</td></tr>)}</tbody>
                </table></div>
                <div className="galeria">{ls.flatMap(x => x.evidencias).filter(e => e.url && e.tipo !== 'pdf').map(e =>
                  <figure key={e.id}><img src={urlDe(e.url)} alt={e.nombre} /><figcaption>{e.nombre}</figcaption></figure>)}</div>
              </section>)
          })}
          {acuerdos.length > 0 && <section><h3>Acuerdos registrados</h3><ul className="simple">{acuerdos.map(c => <li key={c.id}><b>{c.area}:</b> {c.texto}</li>)}</ul></section>}
        </article>
      </div>
    </Modal>
  )
}

// ---------- Ventana para cerrar (o reabrir) el evento ----------
function ConfirmarCierre({ ev, lineas, pct, termino, cerrar, aceptar }) {
  if (ev.cerrado) return (
    <Confirmar titulo="Reabrir evento" sub={ev.nombre} icono="cambio" tono="pri" textoAceptar="Reabrir evento" aceptar={aceptar} cerrar={cerrar}>
      <p>Lo cerró <b>{ev.cerrado.por}</b> el {fecha(ev.cerrado.en)}. Al reabrirlo, las áreas pueden volver a editar lo ejecutado y subir evidencias, y el informe vuelve a quedar como preliminar.</p>
    </Confirmar>)

  const sinEv = lineas.filter(x => !x.evidencias.length)
  const areas = AREAS.filter(a => opsDeArea(ev, a).length).map(a => ({ a, e: estadoArea(ev, a) }))
  const noListas = areas.filter(x => x.e.estado !== 'lista')
  const faltan = diasHasta(ev.fin)
  const checks = [
    { ok: termino, titulo: termino ? 'El evento ya terminó' : 'El evento todavía no termina',
      det: termino ? `Terminó el ${fecha(ev.fin)}.` : `Termina el ${fecha(ev.fin)} (${faltan === 0 ? 'hoy' : `faltan ${faltan} ${faltan === 1 ? 'día' : 'días'}`}).` },
    { ok: !sinEv.length, titulo: `Evidencias: ${lineas.length - sinEv.length} de ${lineas.length} líneas`,
      det: sinEv.length ? `Faltan: ${sinEv.map(x => x.l.formato.toLowerCase()).join(', ')}.` : 'Todas las líneas tienen soporte.' },
    { ok: pct >= 100, titulo: `Ejecutado: ${pct} % de lo vendido`, det: pct >= 100 ? 'Se cumplió todo lo vendido.' : 'El informe mostrará la diferencia frente a lo vendido.' },
    { ok: !noListas.length, titulo: `Áreas listas: ${areas.length - noListas.length} de ${areas.length}`,
      det: noListas.length ? `Pendientes: ${noListas.map(x => x.a).join(', ')}.` : 'Todas confirmaron y completaron sus tareas.' },
  ]
  const avisos = checks.filter(c => !c.ok).length
  return (
    <Confirmar titulo="Cerrar evento" sub={ev.nombre} icono={avisos ? 'alerta' : 'check'} tono={avisos ? 'ambar' : 'verde'}
      textoAceptar={avisos ? 'Cerrar de todas formas' : 'Cerrar evento'} tonoAceptar={avisos ? 'ambar' : 'primario'} aceptar={aceptar} cerrar={cerrar}>
      <div className="cierre-resumen">
        <b>{pct} %</b>
        <div><span>ejecutado de lo vendido</span><Barra pct={pct} /></div>
      </div>
      <ul className="checklist">{checks.map(c => (
        <li key={c.titulo} className={c.ok ? 'ok' : 'warn'}>
          <span className="checklist-icono"><Icono n={c.ok ? 'check' : 'alerta'} s={13} /></span>
          <div><b>{c.titulo}</b><span className="sub">{c.det}</span></div>
        </li>))}</ul>
      <p className={`confirmar-nota ${avisos ? 'ambar' : ''}`}>
        {avisos ? `Hay ${avisos} ${avisos === 1 ? 'punto pendiente' : 'puntos pendientes'}. Puedes cerrar igual: quedará registrado en la auditoría.` : 'Todo está en orden.'}
        {' '}Al cerrar se avisa a las áreas, se bloquea la edición y el informe queda como definitivo. Se puede reabrir.</p>
    </Confirmar>)
}

// ---------- Pestaña "Ejecución" del evento ----------
export default function Ejecucion({ ev, yo, usuarios, dispatch }) {
  const [subir, setSubir] = useState(null) // { linea, archivo }
  const [ver, setVer] = useState(null)
  const [informe, setInforme] = useState(false)
  const lineas = lineasEjecucion(ev)
  const pct = cumplimiento(ev)
  const sinEvidencia = lineas.filter(x => !x.evidencias.length).length
  // Registra lo ejecutado y sube evidencia: Pauta, el jefe de un área de la línea o quien tiene asignada su tarea
  const puedeEditar = x => !ev.cerrado && (yo.area === 'Pauta' || (x.areas.includes(yo.area) && (esJefe(yo) || responsableDe(ev, { id: `${x.key}-${yo.area}`, area: yo.area }, usuarios)?.id === yo.id)))
  const puedeInforme = ['Comercial', 'Pauta'].includes(yo.area) || yo.rol === 'admin'
  const termino = diasHasta(ev.fin) < 0

  const [confirmar, setConfirmar] = useState(false)

  if (!ev.ops.length) return <div className="caja vacio-doc"><Icono n="doc" s={24} /><b>Sin OP: no hay nada vendido que ejecutar todavía</b></div>

  return (
    <>
      <div className={`caja resumen-ejecucion ${ev.cerrado ? 'caja-ok' : ''}`}>
        <div className="re-num"><b>{pct} %</b><span className="sub">ejecutado</span><Barra pct={pct} /></div>
        <div className="re-txt">
          <b>{ev.cerrado ? `Evento cerrado por ${ev.cerrado.por} el ${fecha(ev.cerrado.en)}` : 'Lo vendido frente a lo ejecutado'}</b>
          <span className="sub">Cada área registra cuánto ejecutó de su línea y sube la evidencia (certificado de emisión, captura, foto del montaje). Con esto Comercial le muestra al cliente que se cumplió lo vendido.
            {sinEvidencia > 0 && ` Faltan evidencias en ${sinEvidencia} de ${lineas.length} líneas.`}</span>
        </div>
        <div className="re-acciones">
          {puedeInforme && <button className="btn primario" onClick={() => setInforme(true)}><Icono n="doc" s={14} />Informe para el cliente</button>}
          {yo.area === 'Pauta' && <button className="btn" onClick={() => setConfirmar(true)}><Icono n={ev.cerrado ? 'cambio' : 'check'} s={14} />{ev.cerrado ? 'Reabrir evento' : 'Cerrar evento'}</button>}
        </div>
      </div>

      {ev.ops.map(op => (
        <div key={op.numero} className="caja">
          <h3>{op.numero} · {op.cliente}</h3>
          <ul className="lineas-ejecucion">
            {lineas.filter(x => x.op === op).map(x => {
              const [cls, txt] = ESTADO_LINEA[x.estado], editable = puedeEditar(x)
              return (
                <li key={x.key}>
                  <div className="le-info">
                    <b className="cap">{x.l.formato.toLowerCase()}</b><span className="sub">{x.l.medio} · {x.l.programa.toLowerCase()}</span>
                    <div>{x.areas.map(a => <span key={a} className="tag">{a}</span>)}<span className={`badge ${cls}`}>{txt}</span></div>
                    {productoDe(x.l) && <span className="sub prueba-esperada"><Icono n="check" s={11} /> Prueba esperada: {productoDe(x.l).prueba.toLowerCase()}</span>}
                  </div>
                  <div className="le-avance">
                    <span className="sub">Ejecutado</span>
                    <span className="le-cant">
                      {editable ? <input type="number" min="0" max={x.l.cant} value={x.hecho} onChange={e => dispatch({ type: 'ejecutado', eventoId: ev.id, key: x.key, total: x.l.cant, cant: Math.max(0, Math.min(x.l.cant, Number(e.target.value) || 0)) })} />
                        : <b>{x.hecho.toLocaleString('es-CO')}</b>} de {x.l.cant.toLocaleString('es-CO')}</span>
                    <Barra pct={x.pct} />
                  </div>
                  <div className="le-evidencias">
                    {x.evidencias.map(e => (
                      <button key={e.id} className="miniatura" onClick={() => setVer(e)} title={e.nombre}>
                        {e.url && e.tipo !== 'pdf' ? <img src={urlDe(e.url)} alt="" /> : <Icono n="doc" s={18} />}
                        <span>{e.nombre}</span></button>))}
                    {editable && <label className="miniatura subir"><Icono n="mas" s={18} /><span>Subir evidencia</span>
                      <input type="file" accept="image/*,application/pdf" hidden onChange={e => { const f = e.target.files[0]; if (f) setSubir({ linea: x, archivo: f }); e.target.value = '' }} /></label>}
                    {!x.evidencias.length && !editable && <span className="sub">Sin evidencias todavía</span>}
                  </div>
                </li>)
            })}
          </ul>
        </div>))}

      <div className="caja">
        <h3><Icono n="usuario" />Áreas del evento</h3>
        <div className="estado-areas">{AREAS.filter(a => opsDeArea(ev, a).length).map(a => <span key={a}><b>{a}</b><Estado e={estadoArea(ev, a)} /></span>)}</div>
      </div>

      {subir && <SubirEvidencia {...subir} cerrar={() => setSubir(null)} guardar={evidencia => dispatch({ type: 'evidencia', eventoId: ev.id, key: subir.linea.key, evidencia })} />}
      {ver && <VerEvidencia x={ver} cerrar={() => setVer(null)} />}
      {informe && <Informe ev={ev} cerrar={() => setInforme(false)} />}
      {confirmar && <ConfirmarCierre ev={ev} lineas={lineas} pct={pct} termino={termino} cerrar={() => setConfirmar(false)} aceptar={() => dispatch({ type: 'cerrarEvento', eventoId: ev.id })} />}
    </>
  )
}
