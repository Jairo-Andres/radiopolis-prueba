import { useEffect, useReducer, useState } from 'react'
import { AREAS_CON_VALORES, HOY, PERMISOS, configurarPlantillas, configurarCatalogo, configurarReglas, plantillaDe, tiposEvento, fecha, iniciales, pendientesDeArea, responsableDe, esJefe, sumarDias, tareasDeEvento } from './data.js'
import { cargarEstado, guardarEstado, reducer } from './store.js'
import { Confirmar, Icono, Modal, Visor } from './ui.jsx'
import Panel, { perfilDe } from './Panel.jsx'
import Detalle from './Detalle.jsx'
import MisTareas from './MisTareas.jsx'
import CargarOP from './CargarOP.jsx'
import Admin from './Admin.jsx'
import Conversaciones, { totalNoLeidos } from './Conversaciones.jsx'
import Calendario from './Calendario.jsx'
import Metricas from './Metricas.jsx'
import { alertasDePlazo } from './Plazos.jsx'
import Buscar from './Buscar.jsx'
import Login from './Login.jsx'

function NuevoEvento({ cerrar, crear }) {
  const [d, setD] = useState({ tipo: 'concierto', nombre: '', inicio: '2027-04-10', fin: '2027-04-10', montaje: '2027-04-09', desmontaje: '2027-04-11', lugar: '', horario: '', descripcion: '' })
  const set = (k, v) => setD({ ...d, [k]: v })
  const valido = d.nombre.trim() && d.lugar.trim() && d.inicio && d.fin >= d.inicio && d.montaje <= d.inicio && d.desmontaje >= d.fin
  return (
    <Modal titulo={<><Icono n="calendario" />Nuevo evento</>} sub="Crea el evento antes de que lleguen las OP; luego la IA las vinculará aquí." cerrar={cerrar} ancho={600}>
      <div className="form">
        <label>Nombre del evento<input value={d.nombre} onChange={e => set('nombre', e.target.value)} placeholder="Ej.: Carrera Atlética de Ejemplo" /></label>
        <div className="form-fila">
          <label>Inicia<input type="date" value={d.inicio} min={HOY} onChange={e => { const i = e.target.value; if (!i) return; const f = i > d.fin ? i : d.fin; setD({ ...d, inicio: i, fin: f, montaje: sumarDias(i, -1), desmontaje: sumarDias(f, 1) }) }} /></label>
          <label>Termina<input type="date" value={d.fin} min={d.inicio} onChange={e => e.target.value && setD({ ...d, fin: e.target.value, desmontaje: sumarDias(e.target.value, 1) })} /></label>
        </div>
        <div className="form-fila">
          <label>Montaje<input type="date" value={d.montaje} max={d.inicio} onChange={e => set('montaje', e.target.value)} /><span className="sub">Fecha límite de BTL y Técnica</span></label>
          <label>Desmontaje<input type="date" value={d.desmontaje} min={d.fin} onChange={e => set('desmontaje', e.target.value)} /></label>
        </div>
        <label>Tipo de evento<select value={d.tipo} onChange={e => set('tipo', e.target.value)}>{tiposEvento().map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
          {plantillaDe(d.tipo) ? <span className="sub">Suma {plantillaDe(d.tipo).tareas.length} tareas de plantilla ({plantillaDe(d.tipo).tareas.map(t => t.area).join(', ')}) cuando lleguen las OP.</span>
            : <span className="sub">Solo tendrá las tareas que salen de las OP.</span>}</label>
        <label>Lugar<input value={d.lugar} onChange={e => set('lugar', e.target.value)} placeholder="Ej.: Estadio de Ejemplo, Bogotá" /></label>
        <label>Horario<input value={d.horario} onChange={e => set('horario', e.target.value)} placeholder="Ej.: Montaje 9 abr 14:00 · Evento 7:00 a 13:00" /></label>
        <label>Descripción<textarea rows="3" value={d.descripcion} onChange={e => set('descripcion', e.target.value)} placeholder="Qué es el evento y qué se espera de cada área" /></label>
        <div className="acciones"><button className="btn primario" disabled={!valido} onClick={() => crear({ ...d, horario: d.horario || 'Por confirmar', descripcion: d.descripcion || 'Sin descripción.' })}>Crear evento</button><button className="btn" onClick={cerrar}>Cancelar</button></div>
      </div>
    </Modal>
  )
}

export default function App() {
  const [s, dispatch] = useReducer(reducer, null, cargarEstado)
  useEffect(() => { guardarEstado(s) }, [s])
  configurarReglas(s.reglas)
  configurarPlantillas(s.plantillas)
  configurarCatalogo(s.catalogo)
  const yo = s.usuarios.find(u => u.id === s.usuarioId && u.activo) || s.usuarios.find(u => u.activo)
  const esAdmin = yo.rol === 'admin'
  // Comercial, Pauta y BTL pueden ver valores; BTL los tiene ocultos por defecto porque no los necesita para producir
  const puedeVerValores = AREAS_CON_VALORES.includes(yo.area)
  const valoresOcultos = s.valoresOcultos?.[yo.id] ?? yo.area === 'BTL'
  const verValores = puedeVerValores && !valoresOcultos
  const [tema, setTema] = useState(() => localStorage.getItem('radiopolis-tema') || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'))
  useEffect(() => { document.documentElement.dataset.tema = tema; localStorage.setItem('radiopolis-tema', tema) }, [tema])
  const [buscar, setBuscar] = useState(false)
  const [tabEvento, setTabEvento] = useState('resumen')
  const [vista, setVista] = useState('panel')
  const [eventoId, setEventoId] = useState(null)
  const [doc, setDoc] = useState(null)
  const [hiloInicial, setHiloInicial] = useState(null)
  const [nuevo, setNuevo] = useState(false)
  const [menu, setMenu] = useState(false)
  const [reiniciar, setReiniciar] = useState(false)

  const NAV = [
    { k: 'panel', corto: 'Panel', label: 'Panel de eventos', icono: 'panel', titulo: 'Panel de eventos', sub: 'Qué eventos vienen y qué área ya está lista', ver: true },
    { k: 'tareas', corto: 'Tareas', label: 'Mis tareas', icono: 'tareas', titulo: `Mis tareas · ${yo.area}`, sub: 'Lo que le toca a tu área en cada evento', ver: !!yo.area },
    { k: 'conversaciones', corto: 'Chat', label: 'Conversaciones', icono: 'chat', titulo: 'Conversaciones', sub: 'Canal general y un hilo por evento. Usa @Área para avisar a un área.', ver: true },
    { k: 'calendario', corto: 'Calendario', label: 'Calendario', icono: 'calendario', titulo: 'Calendario', sub: 'Montajes, eventos, desmontajes y fechas límite de tareas', ver: true },
    { k: 'cargar', corto: 'Cargar OP', label: 'Cargar OP', icono: 'subir', titulo: 'Cargar orden de pauta', sub: 'La IA lee el PDF; tú confirmas', ver: PERMISOS.cargarOP.includes(yo.area) },
    { k: 'metricas', corto: 'Métricas', label: 'Métricas', icono: 'grafico', titulo: 'Métricas de cumplimiento', sub: 'Quién confirma a tiempo, qué OP llegan tarde y cuánto se ejecutó de lo vendido', ver: esAdmin || ['Pauta', 'Comercial'].includes(yo.area) },
    { k: 'admin', corto: 'Admin', label: 'Administración', icono: 'engranaje', titulo: 'Administración', sub: 'Usuarios, permisos, reglas de asignación y auditoría', ver: esAdmin },
  ].filter(n => n.ver)

  const actual = NAV.find(n => n.k === vista) || NAV[0]
  useEffect(() => { if (!NAV.some(n => n.k === vista)) { setVista('panel'); setEventoId(null) } }, [s.usuarioId])
  useEffect(() => { if (s.ultimoEvento) { setVista('panel'); setEventoId(s.ultimoEvento) } }, [s.ultimoEvento])

  const arriba = () => window.scrollTo({ top: 0 })
  const ir = v => { setVista(v); setEventoId(null); setMenu(false); arriba() }
  const abrirEvento = (id, tab = 'resumen') => { setVista('panel'); setEventoId(id); setTabEvento(tab); arriba() }
  const abrirHilo = h => { setVista('conversaciones'); setEventoId(null); setHiloInicial({ h, t: Date.now() }); arriba() }
  const sinLeer = totalNoLeidos(s, yo)
  const ev = vista === 'panel' && s.eventos.find(e => e.id === eventoId)
  const jefeYo = esJefe(yo)
  const pendientesMias = yo.area && jefeYo ? s.eventos.reduce((n, e) => n + pendientesDeArea(e, yo.area).filter(p => p.tipo !== 'tareas').length, 0) : 0
  const asignadasMias = yo.area && !jefeYo ? s.eventos.reduce((n, e) => n + tareasDeEvento(e).filter(t => t.area === yo.area && !e.hechas[t.id] && responsableDe(e, t, s.usuarios)?.id === yo.id).length, 0) : 0
  const perfil = perfilDe(yo)
  const misNotis = s.notificaciones.filter(n => n.area === yo.area)
  const noLeidas = misNotis.filter(n => !n.leida).length
  const plazos = yo.area ? alertasDePlazo(s.eventos, yo.area, tareasDeEvento) : []
  const [campana, setCampana] = useState(false)
  useEffect(() => {
    const tecla = e => {
      if (e.key === 'Escape') { setMenu(false); setCampana(false) }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setBuscar(true) }
    }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [])
  const SALUDO = {
    operativo: !jefeYo ? (asignadasMias ? `Tienes ${asignadasMias} ${asignadasMias === 1 ? 'tarea asignada' : 'tareas asignadas'}. El recibido de las OP lo confirma el jefe de ${yo.area}.` : `No tienes tareas pendientes asignadas. El jefe de ${yo.area} reparte las tareas.`) : pendientesMias ? `Tienes ${pendientesMias} ${pendientesMias === 1 ? 'OP' : 'OP'} por confirmar. Empieza por “Lo que te toca hacer”.` : `${yo.area} está al día. Aquí ves los eventos donde participas.`,
    coordinador: 'Sigue que cada área reciba y confirme la OP vigente. Recuerda a las que estén atrasadas.',
    comercial: 'Lo vendido y si se está preparando a tiempo.',
    admin: `Calidad de la información y uso de la plataforma.${verValores ? '' : ' Ves los eventos sin valores en pesos.'}`,
  }
  const AYUDA = {
    operativo: ['Revisa “Lo que te toca hacer”.', 'Confirma el recibido de cada OP.', 'Marca tus tareas al terminarlas.', 'Si una OP cambia, te llega un aviso.'],
    coordinador: ['Carga la OP: la IA la lee.', 'Revisa y publica: se avisa a las áreas.', 'Recuerda a las áreas atrasadas.', 'Adjunta cotización y orden del cliente.'],
    comercial: ['Revisa lo vendido por evento.', 'Adjunta la orden del cliente.', 'Vigila los eventos en riesgo.', 'Usa Conversaciones para dudas.'],
    admin: ['Gestiona usuarios y su área.', 'Ajusta las reglas de asignación.', 'Revisa la auditoría.', 'Corrige la información faltante.'],
  }

  if (!s.sesion) return <Login usuarios={s.usuarios} entrar={id => dispatch({ type: 'iniciarSesion', id })} />

  return (
    <div className={`shell ${menu ? 'menu-abierto' : ''}`}>
      {menu && <div className="velo" onClick={() => setMenu(false)} />}
      <aside className="sidebar">
        <div className="logo"><span>R</span><div><b>Radiopolis</b><small>Gestión de eventos</small></div>
          <button className="cerrar-menu" onClick={() => setMenu(false)} aria-label="Cerrar menú"><Icono n="cerrar" s={18} /></button></div>
        <nav>
          {NAV.map(n => (
            <button key={n.k} className={actual.k === n.k ? 'on' : ''} onClick={() => ir(n.k)}>
              <Icono n={n.icono} />{n.label}
              {n.k === 'tareas' && (pendientesMias || asignadasMias) > 0 && <span className="contador">{pendientesMias || asignadasMias}</span>}
              {n.k === 'conversaciones' && sinLeer > 0 && <span className="contador">{sinLeer}</span>}
            </button>))}
        </nav>
        <div className="como">
          <b>Tu trabajo aquí · {yo.area || 'Administración'}</b>
          <ol>{AYUDA[perfil].map(t => <li key={t}>{t}</li>)}</ol>
        </div>
        <div className="perfil">
          <span className="avatar grande">{iniciales(yo.area || 'AD')}</span>
          <label>Viendo como (demo)
            <select value={s.usuarioId} onChange={e => { dispatch({ type: 'cambiarUsuario', id: Number(e.target.value) }); setMenu(false) }}>
              {s.usuarios.filter(u => u.activo).map(u => <option key={u.id} value={u.id}>{u.nombre}{u.area ? ` · ${u.area}` : ' · Admin'}</option>)}
            </select></label>
        </div>
        {puedeVerValores
          ? <label className="interruptor valores"><input type="checkbox" checked={!valoresOcultos} onChange={e => dispatch({ type: 'valoresOcultos', ocultos: !e.target.checked })} />Mostrar valores en pesos</label>
          : <p className="permiso"><Icono n="candado" s={12} /> Este usuario no ve valores en pesos</p>}
        <div className="sidebar-pie">
          <button className="pie-btn" onClick={() => setTema(tema === 'oscuro' ? 'claro' : 'oscuro')}><Icono n={tema === 'oscuro' ? 'sol' : 'luna'} s={13} />{tema === 'oscuro' ? 'Modo claro' : 'Modo oscuro'}</button>
          <button className="pie-btn" onClick={() => { dispatch({ type: 'cerrarSesion' }); setMenu(false) }}><Icono n="salir" s={13} />Cerrar sesión</button>
        </div>
        <button className="reiniciar" onClick={() => { setReiniciar(true); setMenu(false) }}>
          <Icono n="cambio" s={12} />Reiniciar datos de la demo</button>
      </aside>

      <nav className="nav-movil">
        {NAV.slice(0, 4).map(n => (
          <button key={n.k} className={actual.k === n.k ? 'on' : ''} onClick={() => ir(n.k)}>
            <span className="nav-icono"><Icono n={n.icono} s={20} />
              {n.k === 'tareas' && (pendientesMias || asignadasMias) > 0 && <span className="contador">{pendientesMias || asignadasMias}</span>}
              {n.k === 'conversaciones' && sinLeer > 0 && <span className="contador">{sinLeer}</span>}</span>
            {n.corto}
          </button>))}
        {NAV.length > 4 && <button className={NAV.slice(4).some(n => n.k === actual.k) ? 'on' : ''} onClick={() => setMenu(true)}>
          <span className="nav-icono"><Icono n="menu" s={20} /></span>Más</button>}
      </nav>

      <div className="contenido">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setMenu(true)} aria-label="Abrir menú"><Icono n="menu" s={20} /></button>
          <div className="topbar-titulo">
            {ev ? <button className="volver" onClick={() => setEventoId(null)}><Icono n="atras" s={14} />Panel de eventos</button>
              : <><h1>{actual.k === 'panel' ? `Hola, ${yo.nombre}` : actual.titulo}</h1><span className="sub">{actual.k === 'panel' ? SALUDO[perfil] : actual.sub}</span></>}
          </div>
          <div className="topbar-der">
            <button className="buscar-btn" onClick={() => setBuscar(true)} aria-label="Buscar OP, cliente o evento"><Icono n="buscar" s={16} /><span className="buscar-txt-btn">Buscar OP o cliente</span><kbd>Ctrl K</kbd></button>
            <span className="hoy"><Icono n="calendario" s={14} /><span className="hoy-txt">Hoy · </span>{fecha(HOY)}<span className="hoy-txt"> 2027</span> <em>demo</em></span>
            {yo.area && <div className="campana-wrap">
              <button className={`campana ${noLeidas ? 'con' : ''}`} onClick={() => setCampana(!campana)} title="Notificaciones">
                <Icono n="campana" s={18} />{noLeidas > 0 ? <span className="contador">{noLeidas}</span> : plazos.some(x => x.v === 'vencida') && <span className="contador punto-rojo" />}</button>
              {campana && <div className="velo transparente" onClick={() => setCampana(false)} />}
              {campana && <div className="notis">
                <div className="notis-cab"><b>Notificaciones de {yo.area}</b>{noLeidas > 0 && <a onClick={() => dispatch({ type: 'leer' })}>Marcar todo leído</a>}</div>
                <p className="sub notis-nota">En producción llegan también por Google Chat.</p>
                {plazos.length > 0 && <div className="notis-plazos" onClick={() => { ir('tareas'); setCampana(false) }}>
                  <Icono n="reloj" s={14} /><div><b>{plazos.filter(x => x.v === 'vencida').length} vencidas · {plazos.filter(x => x.v === 'pronto').length} vencen hoy o mañana</b>
                    <span className="sub">{plazos.slice(0, 2).map(x => `${x.t.desc.split(' · ')[0].toLowerCase()} (${x.ev.nombre.split(' ')[0]}, ${fecha(x.lim)})`).join(' · ')}</span></div></div>}
                <ul>{misNotis.slice(0, 8).map(n => (
                  <li key={n.id} className={`${n.leida ? '' : 'nueva'} ${n.tipo}`} onClick={() => { dispatch({ type: 'leer', id: n.id }); n.hilo ? abrirHilo(n.hilo) : abrirEvento(n.eventoId); setCampana(false) }}>
                    <span className="noti-punto" /><div>{n.texto}<span className="sub">{fecha(n.fecha)} · {n.fecha.slice(11)}</span></div></li>))}
                  {!misNotis.length && <li className="sub">Sin notificaciones.</li>}</ul>
              </div>}
            </div>}
          </div>
        </header>
        <main>
          {actual.k === 'panel' && !ev && <Panel key={yo.id} s={s} yo={yo} verValores={verValores} dispatch={dispatch} abrir={id => abrirEvento(id)} irTareas={() => ir('tareas')} puedeCrear={PERMISOS.crearEvento.includes(yo.area) || esAdmin} crear={() => setNuevo(true)} />}
          {actual.k === 'panel' && ev && <Detalle key={`${ev.id}-${tabEvento}`} tabInicial={tabEvento} s={s} ev={ev} yo={yo} verValores={verValores} verDoc={setDoc} dispatch={dispatch} irConversacion={() => abrirHilo(ev.id)} />}
          {actual.k === 'tareas' && <MisTareas yo={yo} eventos={s.eventos} usuarios={s.usuarios} dispatch={dispatch} verDoc={setDoc} abrirEvento={abrirEvento} />}
          {actual.k === 'conversaciones' && <Conversaciones key={yo.id} s={s} yo={yo} dispatch={dispatch} verDoc={setDoc} abrirEvento={abrirEvento} hiloInicial={hiloInicial} />}
          {actual.k === 'calendario' && <Calendario s={s} yo={yo} abrirEvento={abrirEvento} />}
          {actual.k === 'metricas' && <Metricas s={s} abrirEvento={abrirEvento} />}
          {actual.k === 'cargar' && <CargarOP eventos={s.eventos} dispatch={dispatch} abrirEvento={abrirEvento} />}
          {actual.k === 'admin' && <Admin estado={s} dispatch={dispatch} />}
        </main>
      </div>

      {doc && <Visor key={doc.kind + (doc.op?.numero || doc.doc?.id) + (doc.version?.v || '')} doc={doc} cerrar={() => setDoc(null)} verValores={verValores} puedeVerValores={puedeVerValores} />}
      {buscar && <Buscar eventos={s.eventos} yo={yo} abrir={abrirEvento} cerrar={() => setBuscar(false)} />}
      {reiniciar && <Confirmar titulo="Reiniciar datos de la demo" sub="Vuelve al estado con el que empieza la prueba" icono="cambio" tono="ambar" textoAceptar="Reiniciar" tonoAceptar="ambar"
        aceptar={() => { dispatch({ type: 'reiniciar' }); ir('panel') }} cerrar={() => setReiniciar(false)}>
        <p>Se borran los cambios hechos en este navegador: confirmaciones, tareas, evidencias, mensajes, usuarios y reglas. Los datos solo viven en este navegador, así que no afecta a nadie más.</p>
      </Confirmar>}
      {nuevo && <NuevoEvento cerrar={() => setNuevo(false)} crear={d => { dispatch({ type: 'crearEvento', datos: d }); setNuevo(false) }} />}
    </div>
  )
}
