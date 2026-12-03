import { useState } from 'react'
import { AREAS, AREAS_CON_VALORES, PERMISOS, QUE_HACE, areasDeLinea, iniciales } from './data.js'
import { Icono, Modal } from './ui.jsx'

const VACIO_U = { nombre: '', email: '', area: 'Pauta', rol: 'usuario', activo: true }

function FormUsuario({ inicial, cerrar, guardar }) {
  const [u, setU] = useState(inicial)
  const set = (k, v) => setU({ ...u, [k]: v })
  const valido = u.nombre.trim() && /.+@.+\..+/.test(u.email)
  return (
    <Modal titulo={<><Icono n="usuario" />{inicial.id ? 'Editar usuario' : 'Nuevo usuario'}</>} sub="El acceso es con la cuenta corporativa de Google; aquí solo se asigna el área y el rol." cerrar={cerrar} ancho={520}>
      <div className="form">
        <label>Nombre<input value={u.nombre} onChange={e => set('nombre', e.target.value)} placeholder="Ej.: Productor BTL 2" /></label>
        <label>Correo corporativo<input value={u.email} onChange={e => set('email', e.target.value)} placeholder="usuario@radiopolis.example" /></label>
        <div className="form-fila">
          <label>Rol<select value={u.rol} onChange={e => set('rol', e.target.value)}><option value="usuario">Usuario de área</option><option value="admin">Administrador</option></select></label>
          <label>Área<select value={u.area || ''} onChange={e => set('area', e.target.value || null)}>
            {u.rol === 'admin' && <option value="">Sin área</option>}{AREAS.map(a => <option key={a}>{a}</option>)}</select></label>
        </div>
        <label className="check"><input type="checkbox" checked={u.activo} onChange={e => set('activo', e.target.checked)} />Usuario activo (puede ingresar)</label>
        <p className="sub">{u.area ? `Con el área ${u.area} ${AREAS_CON_VALORES.includes(u.area) ? 'verá' : 'no verá'} valores en pesos.` : 'Sin área: administra la plataforma pero no ve valores ni tiene tareas.'}</p>
        <div className="acciones"><button className="btn primario" disabled={!valido} onClick={() => { guardar(u); cerrar() }}>Guardar</button><button className="btn" onClick={cerrar}>Cancelar</button></div>
      </div>
    </Modal>
  )
}

function FormRegla({ inicial, cerrar, guardar }) {
  const [r, setR] = useState(inicial)
  const toggle = a => setR({ ...r, areas: r.areas.includes(a) ? r.areas.filter(x => x !== a) : [...r.areas, a] })
  return (
    <Modal titulo={<><Icono n="engranaje" />{inicial.id ? 'Editar regla' : 'Nueva regla'}</>} sub="Define qué áreas reciben tareas por cada línea de la OP que cumpla la condición." cerrar={cerrar} ancho={560}>
      <div className="form">
        <div className="form-fila">
          <label>Si la columna<select value={r.campo} onChange={e => setR({ ...r, campo: e.target.value })}>
            <option value="medio">Emisora / producto</option><option value="programa">Programa / sección</option><option value="formato">Formato</option></select></label>
          <label>contiene el texto<input value={r.contiene} onChange={e => setR({ ...r, contiene: e.target.value.toUpperCase() })} placeholder="Ej.: PODCAST" /></label>
        </div>
        <label>Entonces asignar a</label>
        <div className="chips-sel">{AREAS.map(a => <button key={a} className={r.areas.includes(a) ? 'on' : ''} onClick={() => toggle(a)}>{a}</button>)}</div>
        <label>Por qué (nota para el equipo)<input value={r.nota} onChange={e => setR({ ...r, nota: e.target.value })} /></label>
        <div className="acciones"><button className="btn primario" disabled={!r.contiene.trim() || !r.areas.length} onClick={() => { guardar(r); cerrar() }}>Guardar regla</button><button className="btn" onClick={cerrar}>Cancelar</button></div>
      </div>
    </Modal>
  )
}

export default function Admin({ estado, dispatch }) {
  const [tab, setTab] = useState('usuarios')
  const [editU, setEditU] = useState(null)
  const [editR, setEditR] = useState(null)
  const [filtroAud, setFiltroAud] = useState('')
  const { usuarios, reglas, auditoria } = estado
  const lineasPrueba = [...new Map(estado.eventos.flatMap(e => e.ops.flatMap(o => o.versiones.at(-1).lineas))
    .map(l => [`${l.medio}|${l.programa}|${l.formato}`, l])).values()]
  const aud = auditoria.filter(a => !filtroAud || `${a.usuario} ${a.accion} ${a.detalle}`.toLowerCase().includes(filtroAud.toLowerCase()))

  return (
    <>
      <div className="tabs">
        {[['usuarios', `Usuarios · ${usuarios.length}`], ['areas', 'Áreas y permisos'], ['reglas', `Reglas de asignación · ${reglas.length}`], ['auditoria', `Auditoría · ${auditoria.length}`]].map(([k, t]) =>
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>)}
      </div>

      {tab === 'usuarios' && (
        <div className="caja">
          <div className="caja-cab"><p className="sub">Quién entra a la plataforma, de qué área es y con qué rol. Desactivar no borra su historial.</p>
            <button className="btn primario" onClick={() => setEditU(VACIO_U)}><Icono n="mas" s={14} />Nuevo usuario</button></div>
          <div className="tabla"><table>
            <thead><tr><th>Usuario</th><th>Área</th><th>Rol</th><th>Ve valores $</th><th>Estado</th><th></th></tr></thead>
            <tbody>{usuarios.map(u => (
              <tr key={u.id} className={u.activo ? '' : 'inactivo'}>
                <td><span className="celda-area"><span className="avatar">{iniciales(u.area || 'AD')}</span><div>{u.nombre}<span className="sub">{u.email}</span></div></span></td>
                <td>{u.area || <span className="sub">—</span>}</td>
                <td>{u.rol === 'admin' ? <span className="badge proceso">Administrador</span> : 'Usuario'}</td>
                <td>{AREAS_CON_VALORES.includes(u.area) ? <span className="badge lista">Sí</span> : <span className="badge na">No</span>}</td>
                <td>{u.activo ? <span className="badge lista">Activo</span> : <span className="badge na">Inactivo</span>}</td>
                <td className="num"><button className="btn chico" onClick={() => setEditU(u)}>Editar</button></td>
              </tr>))}</tbody>
          </table></div>
        </div>)}

      {tab === 'areas' && (
        <div className="caja">
          <p className="sub">Permisos fijados por la regla de negocio. En la propuesta de largo plazo se aplican en la base de datos con Row Level Security, no solo en la pantalla.</p>
          <div className="tabla"><table>
            <thead><tr><th>Área</th><th>Qué hace</th><th>Ve valores $</th><th>Carga OP</th><th>Crea eventos</th><th>Adjunta documentos</th><th>Usuarios</th></tr></thead>
            <tbody>{AREAS.map(a => (
              <tr key={a}>
                <td><span className="celda-area"><span className="avatar">{iniciales(a)}</span>{a}</span></td>
                <td>{QUE_HACE[a]}</td>
                {[AREAS_CON_VALORES, PERMISOS.cargarOP, PERMISOS.crearEvento, PERMISOS.adjuntar].map((p, i) =>
                  <td key={i}>{p.includes(a) ? <Icono n="check" s={15} /> : <span className="sub">—</span>}</td>)}
                <td>{usuarios.filter(u => u.area === a && u.activo).length}</td>
              </tr>))}</tbody>
          </table></div>
        </div>)}

      {tab === 'reglas' && (
        <div className="columnas">
          <div className="caja">
            <div className="caja-cab"><p className="sub">Cada línea de una OP se compara con las reglas en orden; la primera que coincide define qué áreas reciben la tarea. Cambiar una regla actualiza las tareas de todos los eventos.</p>
              <button className="btn primario" onClick={() => setEditR({ campo: 'formato', contiene: '', areas: [], nota: '' })}><Icono n="mas" s={14} />Nueva regla</button></div>
            <div className="tabla"><table>
              <thead><tr><th>#</th><th>Condición</th><th>Asigna a</th><th></th></tr></thead>
              <tbody>{reglas.map((r, i) => (
                <tr key={r.id}>
                  <td>{i + 1}</td>
                  <td><b>{{ medio: 'Emisora / producto', programa: 'Programa', formato: 'Formato' }[r.campo]}</b> contiene “{r.contiene}”<span className="sub">{r.nota}</span></td>
                  <td>{r.areas.map(a => <span key={a} className="tag">{a}</span>)}</td>
                  <td className="num acciones-fila">
                    <button className="icono-btn" title="Subir prioridad" onClick={() => dispatch({ type: 'moverRegla', id: r.id, dir: -1 })}><Icono n="arriba" s={14} /></button>
                    <button className="icono-btn" title="Bajar prioridad" onClick={() => dispatch({ type: 'moverRegla', id: r.id, dir: 1 })}><Icono n="abajo" s={14} /></button>
                    <button className="btn chico" onClick={() => setEditR(r)}>Editar</button>
                    <button className="icono-btn rojo" title="Eliminar" onClick={() => dispatch({ type: 'borrarRegla', id: r.id })}><Icono n="basura" s={14} /></button>
                  </td>
                </tr>))}</tbody>
            </table></div>
          </div>
          <aside className="caja">
            <h3>Vista previa con las OP reales</h3>
            <p className="sub">Cómo quedan asignadas las líneas de las OP cargadas con las reglas actuales.</p>
            <ul className="preview">{lineasPrueba.map((l, i) => {
              const areas = areasDeLinea(l, reglas)
              return <li key={i}><span className="cap">{l.formato.toLowerCase()}</span><span className="sub">{l.medio} · {l.programa.toLowerCase()}</span>
                <div>{areas.length ? areas.map(a => <span key={a} className="tag">{a}</span>) : <span className="tag falta">Sin regla: nadie la recibe</span>}</div></li>
            })}</ul>
          </aside>
        </div>)}

      {tab === 'auditoria' && (
        <div className="caja">
          <div className="caja-cab"><p className="sub">Registro inmutable de quién hizo qué y cuándo. Responde a “nadie puede confirmar quién recibió qué información ni cuándo”.</p>
            <label className="buscador chico"><Icono n="buscar" s={14} /><input value={filtroAud} onChange={e => setFiltroAud(e.target.value)} placeholder="Filtrar por usuario, acción u OP…" /></label></div>
          <div className="tabla"><table>
            <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead>
            <tbody>{aud.map((a, i) => <tr key={i}><td className="nowrap">{a.fecha.slice(5).replace('-', '/')}</td><td>{a.usuario}</td><td><span className="tag">{a.accion}</span></td><td>{a.detalle}</td></tr>)}</tbody>
          </table></div>
        </div>)}

      {editU && <FormUsuario inicial={editU} cerrar={() => setEditU(null)} guardar={u => dispatch({ type: 'guardarUsuario', usuario: u })} />}
      {editR && <FormRegla inicial={editR} cerrar={() => setEditR(null)} guardar={r => dispatch({ type: 'guardarRegla', regla: r })} />}
    </>
  )
}
