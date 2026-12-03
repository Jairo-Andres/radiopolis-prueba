import { useMemo, useState } from 'react'
import { OP_NUEVA, areasDeLinea, diasHasta, fecha } from './data.js'
import { HojaOP, Icono } from './ui.jsx'

export default function CargarOP({ eventos, dispatch, abrirEvento }) {
  const [paso, setPaso] = useState(1)
  const [archivo, setArchivo] = useState(null)
  const [eventoId, setEventoId] = useState(OP_NUEVA.sugerencia.eventoId)
  const ev = eventos.find(e => e.id === Number(eventoId))
  const existente = ev?.ops.find(o => o.numero === OP_NUEVA.numero)
  const areas = [...new Set(OP_NUEVA.version.lineas.flatMap(l => areasDeLinea(l)))]
  const pdf = useMemo(() => archivo ? URL.createObjectURL(archivo) : `${import.meta.env.BASE_URL}${OP_NUEVA.version.pdf}`, [archivo])
  const validaciones = [
    ['ok', 'Se leyeron 3 líneas y la suma coincide con el subtotal del PDF'],
    existente ? ['warn', `${OP_NUEVA.numero} ya existe en este evento: se publicará como versión ${existente.versiones.length + 1}`] : ['ok', 'Número de OP nuevo: se crea la versión 1'],
    ev && diasHasta(ev.inicio) <= 3 ? ['warn', `El evento es en ${diasHasta(ev.inicio)} días`] : ['ok', `El evento es en ${ev ? diasHasta(ev.inicio) : '—'} días: hay margen`],
    ev && ev.id !== OP_NUEVA.sugerencia.eventoId ? ['warn', 'Elegiste un evento distinto al sugerido por la IA'] : ['ok', 'Evento confirmado igual al sugerido'],
  ]

  const publicar = () => { dispatch({ type: 'publicarOP', eventoId: ev.id, op: { ...OP_NUEVA, sugerencia: undefined } }); setPaso(3) }

  return (
    <>
      <ol className="stepper">
        {['Subir PDF', 'Revisar lo que leyó la IA', 'Publicar y avisar'].map((t, i) => <li key={t} className={paso === i + 1 ? 'on' : paso > i + 1 ? 'hecho' : ''}>
          <span>{paso > i + 1 ? <Icono n="check" s={14} /> : i + 1}</span>{t}</li>)}
      </ol>

      {paso === 1 && (
        <div className="columnas">
          <div className="caja carga">
            <label className="drop">
              <Icono n="subir" s={32} />
              <b>Arrastra el PDF de la OP o haz clic para elegirlo</b>
              <span className="sub">Llega del CRM como PDF; no hay integración todavía.</span>
              <input type="file" accept="application/pdf" hidden onChange={e => { setArchivo(e.target.files[0] || null); if (e.target.files[0]) setPaso(2) }} />
            </label>
            <div className="o-bien"><span>o</span></div>
            <button className="btn primario ancho" onClick={() => { setArchivo(null); setPaso(2) }}><Icono n="doc" s={14} />Usar la OP de ejemplo {OP_NUEVA.numero} (nueva, ficticia)</button>
          </div>
          <aside className="caja">
            <h3><Icono n="rayo" /> Qué pasa al subirla</h3>
            <ol className="pasos-lista">
              <li>La IA lee el PDF y lo convierte en datos: cliente, líneas, fechas.</li>
              <li>Valida que las sumas cuadren y busca a qué evento pertenece.</li>
              <li>Tú revisas y confirmas. Nada se publica sin tu confirmación.</li>
              <li>Se crean las tareas por área y se avisa a cada una por Google Chat.</li>
            </ol>
          </aside>
        </div>)}

      {paso === 2 && <>
        <div className="aviso info"><Icono n="rayo" /><div><b>Borrador generado por IA.</b> A la izquierda el PDF, a la derecha lo que la IA leyó. Compáralos, revisa el evento y publica.
          {archivo && <> Subiste <b>{archivo.name}</b>: en esta demo la lectura mostrada es siempre la de {OP_NUEVA.numero}.</>}</div></div>
        <div className="comparar">
          <div className="caja"><h3><Icono n="doc" />PDF {archivo ? 'subido' : `${OP_NUEVA.numero} (ejemplo)`}</h3><iframe title="PDF subido" src={pdf} /></div>
          <div className="caja"><h3><Icono n="rayo" />Lo que leyó la IA</h3><HojaOP op={OP_NUEVA} version={OP_NUEVA.version} verValores /></div>
        </div>
        <div className="columnas mt">
          <div className="caja">
            <h3>¿A qué evento pertenece?</h3>
            <select className="select-grande" value={eventoId} onChange={e => setEventoId(e.target.value)}>
              {eventos.map(e => <option key={e.id} value={e.id}>{e.nombre} · {fecha(e.inicio)}</option>)}
            </select>
            <p className="sub"><Icono n="rayo" s={12} /> La IA sugiere <b>{eventos.find(e => e.id === OP_NUEVA.sugerencia.eventoId)?.nombre}</b> con {Math.round(OP_NUEVA.sugerencia.confianza * 100)} % de confianza: {OP_NUEVA.sugerencia.motivo}.</p>
            <h3 className="mt">Validaciones automáticas</h3>
            <ul className="checks">{validaciones.map(([t, v]) => <li key={v} className={t}><Icono n={t === 'ok' ? 'check' : 'alerta'} s={14} />{v}</li>)}</ul>
          </div>
          <aside className="caja">
            <h3>Al publicar</h3>
            <ul className="simple">
              <li>Se agrega a <b>{ev?.nombre}</b>.</li>
              <li>Se crean tareas para:</li>
            </ul>
            <div className="chips">{areas.map(a => <span key={a} className="chip">{a}</span>)}</div>
            <p className="sub">Cada área recibe un aviso por Google Chat, sin valores en pesos para Técnica, Radio y Digital, y queda en “Falta confirmar”.</p>
            <div className="acciones">
              <button className="btn primario" onClick={publicar}>Confirmar y publicar</button>
              <button className="btn" onClick={() => setPaso(1)}>Descartar</button>
            </div>
          </aside>
        </div>
      </>}

      {paso === 3 && (
        <div className="exito">
          <span className="exito-icono"><Icono n="check" s={28} /></span>
          <h2>{OP_NUEVA.numero} publicada en {ev.nombre}</h2>
          <p className="sub">Se crearon las tareas y se avisó a {areas.join(', ')}. El evento ahora muestra estas áreas en “Falta confirmar”.<br />Cámbiate a otra área en “Viendo como” para confirmar el recibido.</p>
          <div className="acciones centro">
            <button className="btn primario" onClick={() => abrirEvento(ev.id)}>Ver el evento</button>
            <button className="btn" onClick={() => setPaso(1)}>Cargar otra OP</button>
          </div>
        </div>)}
    </>
  )
}
