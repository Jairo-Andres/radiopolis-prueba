import { useMemo, useState } from 'react'
import { OP_NUEVA, areasDeLinea, diasHasta, fecha, pesos } from './data.js'
import { HojaOP, Icono } from './ui.jsx'

export default function CargarOP({ eventos, dispatch, abrirEvento }) {
  const [paso, setPaso] = useState(1)
  const [archivo, setArchivo] = useState(null)
  const [eventoId, setEventoId] = useState(OP_NUEVA.sugerencia.eventoId)
  // Campo en el que la IA tiene baja confianza: una persona lo revisa contra el PDF
  const duda = OP_NUEVA.dudoso
  const [valor, setValor] = useState(duda.leido)
  const [revisado, setRevisado] = useState(false)
  const original = OP_NUEVA.version.lineas
  const lineaDuda = original[duda.linea]
  const lineas = original.map((l, i) => i === duda.linea ? { ...l, cant: valor, neto: Math.round(l.neto / l.cant * valor), dudosa: !revisado } : l)
  const subtotalPDF = original.reduce((s, l) => s + l.neto, 0)
  const suma = lineas.reduce((s, l) => s + l.neto, 0)
  const version = { ...OP_NUEVA.version, lineas }
  const reiniciar = () => { setPaso(1); setValor(duda.leido); setRevisado(false) }
  const ev = eventos.find(e => e.id === Number(eventoId))
  const existente = ev?.ops.find(o => o.numero === OP_NUEVA.numero)
  const areas = [...new Set(OP_NUEVA.version.lineas.flatMap(l => areasDeLinea(l)))]
  const pdf = useMemo(() => archivo ? URL.createObjectURL(archivo) : `${import.meta.env.BASE_URL}${OP_NUEVA.version.pdf}`, [archivo])
  const validaciones = [
    suma === subtotalPDF ? ['ok', `Se leyeron ${lineas.length} líneas y la suma coincide con el subtotal del PDF`] : ['warn', `La suma de las líneas (${pesos(suma)}) no coincide con el subtotal del PDF (${pesos(subtotalPDF)})`],
    revisado ? ['ok', 'Revisaste el campo dudoso'] : ['warn', '1 campo con baja confianza sin revisar'],
    existente ? ['warn', `${OP_NUEVA.numero} ya existe en este evento: se publicará como versión ${existente.versiones.length + 1}`] : ['ok', 'Número de OP nuevo: se crea la versión 1'],
    ev && diasHasta(ev.inicio) <= 3 ? ['warn', `El evento es en ${diasHasta(ev.inicio)} días`] : ['ok', `El evento es en ${ev ? diasHasta(ev.inicio) : '—'} días: hay margen`],
    ev && ev.id !== OP_NUEVA.sugerencia.eventoId ? ['warn', 'Elegiste un evento distinto al sugerido por la IA'] : ['ok', 'Evento confirmado igual al sugerido'],
  ]

  const nombreCampo = `cantidad de ${lineaDuda.formato.toLowerCase()} (${lineaDuda.medio})`
  const publicar = () => {
    dispatch({ type: 'publicarOP', eventoId: ev.id, op: { ...OP_NUEVA, sugerencia: undefined, dudoso: undefined, version: { ...version, lineas: lineas.map(({ dudosa, ...l }) => l) } },
      correccion: valor !== duda.leido ? `${nombreCampo}: la IA leyó ${duda.leido}, se corrigió a ${valor}` : `${nombreCampo}: se confirmó ${valor}` })
    setPaso(3)
  }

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
            <button className="btn primario ancho" onClick={() => { setArchivo(null); reiniciar(); setPaso(2) }}><Icono n="doc" s={14} />Usar la OP de ejemplo {OP_NUEVA.numero} (nueva, ficticia)</button>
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
        <div className={`caja revisar-campo ${revisado ? 'caja-ok' : 'caja-alerta'}`}>
          <h3><Icono n={revisado ? 'check' : 'alerta'} />{revisado ? 'Campo revisado' : '1 campo por revisar: la IA no está segura'}</h3>
          <div className="revisar-fila">
            <div className="revisar-info">
              <b className="cap">{nombreCampo}</b>
              <span className="sub">{duda.motivo}</span>
              <span className="confianza"><span style={{ width: `${duda.confianza * 100}%` }} />Confianza de la IA: {Math.round(duda.confianza * 100)} %</span>
            </div>
            {revisado
              ? <div className="revisar-ok"><span>{valor === duda.leido ? `Confirmaste ${valor}` : `Corregiste ${duda.leido} → ${valor}`}</span><button className="btn chico" onClick={() => setRevisado(false)}>Cambiar</button></div>
              : <div className="revisar-accion">
                  <label>Valor según el PDF<input type="number" min="1" value={valor} onChange={e => setValor(Math.max(1, Number(e.target.value) || 1))} /></label>
                  <button className="btn primario" onClick={() => setRevisado(true)}><Icono n="check" s={14} />Confirmar valor</button>
                </div>}
          </div>
          {!revisado && <p className="sub">Busca la línea en el PDF de la izquierda. Si el valor coincide con la suma del subtotal, la validación se pone en verde. Nada se publica hasta que una persona lo confirme.</p>}
        </div>
        <div className="comparar">
          <div className="caja"><h3><Icono n="doc" />PDF {archivo ? 'subido' : `${OP_NUEVA.numero} (ejemplo)`}</h3><iframe title="PDF subido" src={pdf} /></div>
          <div className="caja"><h3><Icono n="rayo" />Lo que leyó la IA</h3><HojaOP op={OP_NUEVA} version={version} verValores subtotalPDF={subtotalPDF} /></div>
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
            {!revisado && <p className="error-campo">Revisa el campo dudoso para poder publicar.</p>}
            <p className="sub">Cada área recibe un aviso por Google Chat, sin valores en pesos para Técnica, Radio y Digital, y queda en “Falta confirmar”.</p>
            <div className="acciones">
              <button className="btn primario" onClick={publicar} disabled={!revisado}>Confirmar y publicar</button>
              <button className="btn" onClick={reiniciar}>Descartar</button>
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
            <button className="btn" onClick={reiniciar}>Cargar otra OP</button>
          </div>
        </div>)}
    </>
  )
}
