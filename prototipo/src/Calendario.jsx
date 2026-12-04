import { useState } from 'react'
import { AREAS, HOY, desmontajeDe, fecha, limiteDe, montajeDe, opsDeArea, sumarDias, tareasDeEvento } from './data.js'
import { Icono } from './ui.jsx'

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const COLORES = ['#4f46e5', '#0891b2', '#c026d3', '#ea580c', '#16a34a', '#be123c']
const ETIQUETA = { montaje: 'Montaje', evento: 'Evento', desmontaje: 'Desmontaje' }

// Qué pasa con un evento en un día: montaje, evento o desmontaje
function fase(ev, d) {
  if (d >= ev.inicio && d <= ev.fin) return 'evento'
  if (d >= montajeDe(ev) && d < ev.inicio) return 'montaje'
  if (d > ev.fin && d <= desmontajeDe(ev)) return 'desmontaje'
  return null
}
// Áreas que ponen gente o equipos en sitio
const EN_SITIO = ['BTL', 'Técnica']

export default function Calendario({ s, yo, abrirEvento }) {
  const [mes, setMes] = useState(HOY.slice(0, 7))
  const operativo = yo.area && !['Pauta', 'Comercial'].includes(yo.area)
  const [soloMia, setSoloMia] = useState(operativo)
  const eventos = s.eventos.filter(ev => !soloMia || opsDeArea(ev, yo.area).length)
  const color = ev => COLORES[(ev.id - 1) % COLORES.length]
  const areasPlazo = soloMia || operativo ? [yo.area] : AREAS

  const [a, m] = mes.split('-').map(Number)
  const primero = `${mes}-01`
  const offset = (new Date(primero + 'T12:00').getDay() + 6) % 7
  const diasMes = new Date(a, m, 0).getDate()
  const celdas = Array.from({ length: Math.ceil((offset + diasMes) / 7) * 7 }, (_, i) => sumarDias(primero, i - offset))
  const mover = n => { const d = new Date(a, m - 1 + n, 1); setMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`) }

  const delDia = d => eventos.map(ev => ({ ev, f: fase(ev, d) })).filter(x => x.f)
  const plazosDia = d => s.eventos.flatMap(ev => tareasDeEvento(ev).filter(t => areasPlazo.includes(t.area) && !ev.hechas[t.id] && limiteDe(ev, t) === d).map(t => ({ ev, t })))
  // Choque: dos eventos el mismo día que necesitan a la misma área en sitio
  const choque = d => {
    const xs = s.eventos.filter(ev => fase(ev, d))
    return xs.length > 1 ? EN_SITIO.filter(ar => xs.filter(ev => opsDeArea(ev, ar).length).length > 1) : []
  }
  const diasDelMes = celdas.filter(d => d.startsWith(mes))
  const choques = diasDelMes.map(d => ({ d, areas: choque(d) })).filter(x => x.areas.length)

  return (
    <>
      <div className="cal-barra">
        <div className="cal-nav">
          <button className="icono-btn" onClick={() => mover(-1)} aria-label="Mes anterior"><Icono n="atras" s={16} /></button>
          <h2>{MESES[m - 1]} {a}</h2>
          <button className="icono-btn" onClick={() => mover(1)} aria-label="Mes siguiente"><Icono n="flecha" s={16} /></button>
          {mes !== HOY.slice(0, 7) && <button className="btn chico" onClick={() => setMes(HOY.slice(0, 7))}>Hoy</button>}
        </div>
        {yo.area && <label className="interruptor"><input type="checkbox" checked={soloMia} onChange={e => setSoloMia(e.target.checked)} />Solo eventos de {yo.area}</label>}
      </div>
      <p className="leyenda cal-leyenda">
        <span><span className="fase-muestra montaje" />Montaje</span><span><span className="fase-muestra evento" />Evento</span>
        <span><span className="fase-muestra desmontaje" />Desmontaje</span><span><span className="punto-plazo" />Vencen tareas{areasPlazo.length === 1 ? ` de ${areasPlazo[0]}` : ''}</span>
        <span><Icono n="alerta" s={12} /> Choque de agenda</span>
      </p>

      <div className="calendario">
        {DIAS.map(d => <div key={d} className="cal-dia-nombre">{d}</div>)}
        {celdas.map(d => {
          const xs = delDia(d), pl = plazosDia(d), ch = choque(d)
          return (
            <div key={d} className={`cal-celda ${d.startsWith(mes) ? '' : 'fuera'} ${d === HOY ? 'hoy' : ''} ${ch.length ? 'choque' : ''}`}>
              <span className="cal-num">{Number(d.slice(8))}{ch.length > 0 && <Icono n="alerta" s={12} />}</span>
              {xs.map(({ ev, f }) => (
                <button key={ev.id} className={`cal-ev ${f}`} style={{ '--c': color(ev) }} onClick={() => abrirEvento(ev.id)} title={`${ETIQUETA[f]} · ${ev.nombre}`}>
                  {f !== 'evento' && <small>{ETIQUETA[f]}</small>}{ev.nombre}</button>))}
              {pl.length > 0 && <span className="cal-plazo" title={pl.map(x => `${x.t.area}: ${x.t.desc}`).join('\n')}><span className="punto-plazo" />{pl.length} {d < HOY ? (pl.length === 1 ? 'tarea vencida' : 'tareas vencidas') : pl.length === 1 ? 'tarea vence' : 'tareas vencen'}</span>}
            </div>)
        })}
      </div>

      {/* En celular se ve como agenda */}
      <ul className="agenda">
        {diasDelMes.filter(d => delDia(d).length || plazosDia(d).length).map(d => (
          <li key={d} className={d === HOY ? 'hoy' : d < HOY ? 'pasado' : ''}>
            <div className="agenda-fecha"><b>{Number(d.slice(8))}</b><span>{DIAS[(new Date(d + 'T12:00').getDay() + 6) % 7]}</span></div>
            <div className="agenda-items">
              {delDia(d).map(({ ev, f }) => <button key={ev.id} className={`cal-ev ${f}`} style={{ '--c': color(ev) }} onClick={() => abrirEvento(ev.id)}><small>{ETIQUETA[f]}</small>{ev.nombre}</button>)}
              {plazosDia(d).length > 0 && <span className="cal-plazo"><span className="punto-plazo" />{plazosDia(d).length} {d < HOY ? 'tareas vencidas' : 'tareas vencen'} ({[...new Set(plazosDia(d).map(x => x.t.area))].join(', ')})</span>}
              {choque(d).length > 0 && <span className="cal-plazo alerta"><Icono n="alerta" s={12} />Choque: {choque(d).join(' y ')} en dos eventos</span>}
            </div>
          </li>))}
        {!diasDelMes.some(d => delDia(d).length) && <li className="sub">Sin eventos este mes.</li>}
      </ul>

      <div className="caja mt">
        <h3><Icono n="alerta" />Choques de agenda en {MESES[m - 1]}</h3>
        {choques.length ? <ul className="simple">{choques.map(x => <li key={x.d}><b>{fecha(x.d)}:</b> {x.areas.join(' y ')} {x.areas.length === 1 ? 'tiene' : 'tienen'} dos eventos ese día. Revisen personal y equipos.</li>)}</ul>
          : <p className="ok-texto"><Icono n="check" s={14} />Ningún día tiene dos eventos que necesiten a BTL o Técnica en sitio.</p>}
        <p className="sub">Montaje y desmontaje se toman del evento (por defecto, el día antes y el día después). Crea un evento que se cruce con otro para ver la alerta.</p>
      </div>
    </>
  )
}
