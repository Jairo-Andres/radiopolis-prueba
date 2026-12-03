import { useEffect, useReducer, useState } from 'react'
import { AREAS_CON_VALORES, HOY, PERMISOS, configurarReglas, estadoArea, fecha, iniciales } from './data.js'
import { estadoInicial, reducer } from './store.js'
import { Icono, Modal, Visor } from './ui.jsx'
import Panel from './Panel.jsx'
import Detalle from './Detalle.jsx'
import MisTareas from './MisTareas.jsx'
import CargarOP from './CargarOP.jsx'
import Admin from './Admin.jsx'

function NuevoEvento({ cerrar, crear }) {
  const [d, setD] = useState({ nombre: '', inicio: '2027-04-10', fin: '2027-04-10', lugar: '', horario: '', descripcion: '' })
  const set = (k, v) => setD({ ...d, [k]: v })
  const valido = d.nombre.trim() && d.lugar.trim() && d.inicio && d.fin >= d.inicio
  return (
    <Modal titulo={<><Icono n="calendario" />Nuevo evento</>} sub="Crea el evento antes de que lleguen las OP; luego la IA las vinculará aquí." cerrar={cerrar} ancho={600}>
      <div className="form">
        <label>Nombre del evento<input value={d.nombre} onChange={e => set('nombre', e.target.value)} placeholder="Ej.: Carrera Atlética de Ejemplo" /></label>
        <div className="form-fila">
          <label>Inicia<input type="date" value={d.inicio} min={HOY} onChange={e => setD({ ...d, inicio: e.target.value, fin: e.target.value > d.fin ? e.target.value : d.fin })} /></label>
          <label>Termina<input type="date" value={d.fin} min={d.inicio} onChange={e => set('fin', e.target.value)} /></label>
        </div>
        <label>Lugar<input value={d.lugar} onChange={e => set('lugar', e.target.value)} placeholder="Ej.: Estadio de Ejemplo, Bogotá" /></label>
        <label>Horario<input value={d.horario} onChange={e => set('horario', e.target.value)} placeholder="Ej.: Montaje 9 abr 14:00 · Evento 7:00 a 13:00" /></label>
        <label>Descripción<textarea rows="3" value={d.descripcion} onChange={e => set('descripcion', e.target.value)} placeholder="Qué es el evento y qué se espera de cada área" /></label>
        <div className="acciones"><button className="btn primario" disabled={!valido} onClick={() => crear({ ...d, horario: d.horario || 'Por confirmar', descripcion: d.descripcion || 'Sin descripción.' })}>Crear evento</button><button className="btn" onClick={cerrar}>Cancelar</button></div>
      </div>
    </Modal>
  )
}

export default function App() {
  const [s, dispatch] = useReducer(reducer, estadoInicial)
  configurarReglas(s.reglas)
  const yo = s.usuarios.find(u => u.id === s.usuarioId)
  const esAdmin = yo.rol === 'admin'
  const verValores = AREAS_CON_VALORES.includes(yo.area)
  const [vista, setVista] = useState('panel')
  const [eventoId, setEventoId] = useState(null)
  const [doc, setDoc] = useState(null)
  const [nuevo, setNuevo] = useState(false)

  const NAV = [
    { k: 'panel', label: 'Panel de eventos', icono: 'panel', titulo: 'Panel de eventos', sub: 'Qué eventos vienen y qué área ya está lista', ver: true },
    { k: 'tareas', label: 'Mis tareas', icono: 'tareas', titulo: `Mis tareas · ${yo.area}`, sub: 'Lo que le toca a tu área en cada evento', ver: !!yo.area },
    { k: 'cargar', label: 'Cargar OP', icono: 'subir', titulo: 'Cargar orden de pauta', sub: 'La IA lee el PDF; tú confirmas', ver: PERMISOS.cargarOP.includes(yo.area) },
    { k: 'admin', label: 'Administración', icono: 'engranaje', titulo: 'Administración', sub: 'Usuarios, permisos, reglas de asignación y auditoría', ver: esAdmin },
  ].filter(n => n.ver)

  const actual = NAV.find(n => n.k === vista) || NAV[0]
  useEffect(() => { if (!NAV.some(n => n.k === vista)) { setVista('panel'); setEventoId(null) } }, [s.usuarioId])
  useEffect(() => { if (s.ultimoEvento) { setVista('panel'); setEventoId(s.ultimoEvento) } }, [s.ultimoEvento])

  const ir = v => { setVista(v); setEventoId(null) }
  const abrirEvento = id => { setVista('panel'); setEventoId(id) }
  const ev = vista === 'panel' && s.eventos.find(e => e.id === eventoId)
  const pendientesMias = yo.area ? s.eventos.filter(e => ['pendiente', 'cambio'].includes(estadoArea(e, yo.area).estado)).length : 0

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo"><span>R</span><div><b>Radiopolis</b><small>Gestión de eventos</small></div></div>
        <nav>
          {NAV.map(n => (
            <button key={n.k} className={actual.k === n.k ? 'on' : ''} onClick={() => ir(n.k)}>
              <Icono n={n.icono} />{n.label}
              {n.k === 'tareas' && pendientesMias > 0 && <span className="contador">{pendientesMias}</span>}
            </button>))}
        </nav>
        <div className="como">
          <b>¿Cómo funciona?</b>
          <ol><li>Pauta carga la OP y la IA la lee.</li><li>Cada área confirma y marca sus tareas.</li><li>Si la OP cambia, se vuelve a confirmar.</li><li>El administrador gestiona usuarios y reglas.</li></ol>
        </div>
        <div className="perfil">
          <span className="avatar grande">{iniciales(yo.area || 'AD')}</span>
          <label>Viendo como (demo)
            <select value={s.usuarioId} onChange={e => dispatch({ type: 'cambiarUsuario', id: Number(e.target.value) })}>
              {s.usuarios.filter(u => u.activo).map(u => <option key={u.id} value={u.id}>{u.nombre}{u.area ? ` · ${u.area}` : ' · Admin'}</option>)}
            </select></label>
        </div>
        {!verValores && <p className="permiso"><Icono n="candado" s={12} /> Este usuario no ve valores en pesos</p>}
      </aside>

      <div className="contenido">
        <header className="topbar">
          <div>
            {ev ? <button className="volver" onClick={() => setEventoId(null)}><Icono n="atras" s={14} />Panel de eventos</button>
              : <><h1>{actual.titulo}</h1><span className="sub">{actual.sub}</span></>}
          </div>
          <span className="hoy"><Icono n="calendario" s={14} />Hoy · {fecha(HOY)} 2027 <em>demo</em></span>
        </header>
        <main>
          {actual.k === 'panel' && !ev && <Panel eventos={s.eventos} abrir={setEventoId} puedeCrear={PERMISOS.crearEvento.includes(yo.area) || esAdmin} crear={() => setNuevo(true)} />}
          {actual.k === 'panel' && ev && <Detalle key={ev.id} ev={ev} yo={yo} verValores={verValores} verDoc={setDoc} dispatch={dispatch} />}
          {actual.k === 'tareas' && <MisTareas yo={yo} eventos={s.eventos} dispatch={dispatch} verDoc={setDoc} abrirEvento={abrirEvento} />}
          {actual.k === 'cargar' && <CargarOP eventos={s.eventos} dispatch={dispatch} abrirEvento={abrirEvento} />}
          {actual.k === 'admin' && <Admin estado={s} dispatch={dispatch} />}
        </main>
      </div>

      {doc && <Visor key={doc.kind + (doc.op?.numero || doc.doc?.id) + (doc.version?.v || '')} doc={doc} cerrar={() => setDoc(null)} verValores={verValores} />}
      {nuevo && <NuevoEvento cerrar={() => setNuevo(false)} crear={d => { dispatch({ type: 'crearEvento', datos: d }); setNuevo(false) }} />}
    </div>
  )
}
