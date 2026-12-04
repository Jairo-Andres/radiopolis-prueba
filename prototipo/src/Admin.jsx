import { useState } from 'react'
import { AREAS, AREAS_CON_VALORES, PERMISOS, PLANTILLAS, PLAZOS, QUE_HACE, areasDeLinea, iniciales } from './data.js'
import { Confirmar, Icono, Modal, descargarCSV, filasConfirmaciones } from './ui.jsx'

const VACIO_U = { nombre: '', email: '', area: 'Pauta', rol: 'usuario', activo: true }

function FormUsuario({ inicial, usuarios, yoId, cerrar, guardar }) {
  const [u, setU] = useState(inicial)
  const set = (k, v) => setU({ ...u, [k]: v })
  // Al pasar a usuario de área, debe quedar con un área asignada
  const setRol = rol => setU({ ...u, rol, area: rol === 'usuario' && !u.area ? AREAS[0] : u.area })
  const otrosAdmins = usuarios.filter(x => x.id !== u.id && x.rol === 'admin' && x.activo).length
  const ultimoAdmin = inicial.rol === 'admin' && inicial.activo && !otrosAdmins
  const soyYo = u.id === yoId
  const correoRepetido = usuarios.some(x => x.id !== u.id && x.email.trim().toLowerCase() === u.email.trim().toLowerCase())
  const correoOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(u.email.trim())
  const problema = correoRepetido ? 'Ya existe un usuario con ese correo.'
    : ultimoAdmin && (u.rol !== 'admin' || !u.activo) ? 'Es el único administrador activo: crea otro antes de quitarle el rol o desactivarlo.'
    : soyYo && !u.activo ? 'No puedes desactivar tu propio usuario.' : ''
  const valido = u.nombre.trim() && correoOk && !problema
  return (
    <Modal titulo={<><Icono n="usuario" />{inicial.id ? 'Editar usuario' : 'Nuevo usuario'}</>} sub="El acceso es con la cuenta corporativa de Google; aquí solo se asigna el área y el rol." cerrar={cerrar} ancho={520}>
      <div className="form">
        <label>Nombre<input value={u.nombre} onChange={e => set('nombre', e.target.value)} placeholder="Ej.: Productor BTL 2" /></label>
        <label>Correo corporativo<input type="email" value={u.email} onChange={e => set('email', e.target.value)} placeholder="usuario@radiopolis.example" />{u.email && !correoOk && <span className="error-campo">Escribe un correo válido.</span>}</label>
        <div className="form-fila">
          <label>Rol<select value={u.rol} onChange={e => setRol(e.target.value)}><option value="usuario">Usuario de área</option><option value="admin">Administrador</option></select></label>
          <label>Área<select value={u.area || ''} onChange={e => set('area', e.target.value || null)}>
            {u.rol === 'admin' && <option value="">Sin área</option>}{AREAS.map(a => <option key={a}>{a}</option>)}</select></label>
        </div>
        <label className="check"><input type="checkbox" checked={u.activo} onChange={e => set('activo', e.target.checked)} />Usuario activo (puede ingresar)</label>
        {problema && <p className="error-campo bloque"><Icono n="alerta" s={13} />{problema}</p>}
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
  const [eventoAud, setEventoAud] = useState('')
  const [borrar, setBorrar] = useState(null)
  const { usuarios, reglas, auditoria } = estado
  const lineasPrueba = [...new Map(estado.eventos.flatMap(e => e.ops.flatMap(o => o.versiones.at(-1).lineas))
    .map(l => [`${l.medio}|${l.programa}|${l.formato}`, l])).values()]
  const evAud = estado.eventos.find(e => e.id === Number(eventoAud))
  // Una entrada es del evento si menciona su nombre o el número de una de sus OP
  const delEvento = a => !evAud || a.detalle.includes(evAud.nombre) || evAud.ops.some(o => a.detalle.includes(o.numero))
  const aud = auditoria.filter(a => delEvento(a) && (!filtroAud || `${a.usuario} ${a.accion} ${a.detalle}`.toLowerCase().includes(filtroAud.toLowerCase())))
  const exportarAud = () => descargarCSV(`auditoria${evAud ? '-' + evAud.nombre.toLowerCase().replace(/\s+/g, '-') : ''}.csv`,
    [['Fecha', 'Usuario', 'Acción', 'Detalle'], ...aud.map(a => [a.fecha, a.usuario, a.accion, a.detalle])])

  return (
    <>
      <div className="tabs">
        {[['usuarios', `Usuarios · ${usuarios.length}`], ['areas', 'Áreas y permisos'], ['reglas', `Reglas de asignación · ${reglas.length}`], ['plantillas', 'Plantillas por tipo'], ['auditoria', `Auditoría · ${auditoria.length}`]].map(([k, t]) =>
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
                    <button className="icono-btn rojo" title="Eliminar" onClick={() => setBorrar(r)}><Icono n="basura" s={14} /></button>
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

      {tab === 'plantillas' && (
        <div className="caja">
          <p className="sub">Tareas que se suman a cada evento según su tipo, además de las que salen de las líneas de la OP. Solo aplican a las áreas que participan en el evento y usan su fecha límite normal. En producción el administrador las edita aquí.</p>
          <div className="plantillas">{Object.entries(PLANTILLAS).map(([k, p]) => (
            <div key={k} className="plantilla">
              <h3><Icono n="tareas" />{p.nombre}<span className="sub">{estado.eventos.filter(e => e.tipo === k).length} eventos</span></h3>
              <ul>{p.tareas.map(x => <li key={x.desc}><span className="tag">{x.area}</span><div>{x.desc}<span className="sub">Vence {PLAZOS[x.area].texto}</span></div></li>)}</ul>
            </div>))}</div>
        </div>)}

      {tab === 'auditoria' && (
        <div className="caja">
          <div className="caja-cab"><p className="sub">Registro inmutable de quién hizo qué y cuándo. Responde a “nadie puede confirmar quién recibió qué información ni cuándo”. Puedes filtrar por evento y exportar a CSV como evidencia.</p></div>
          <div className="barra-filtros">
            <label className="buscador chico"><Icono n="buscar" s={14} /><input value={filtroAud} onChange={e => setFiltroAud(e.target.value)} placeholder="Filtrar por usuario, acción u OP…" /></label>
            <select value={eventoAud} onChange={e => setEventoAud(e.target.value)} aria-label="Filtrar por evento">
              <option value="">Todos los eventos</option>{estado.eventos.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
            <button className="btn" onClick={exportarAud} disabled={!aud.length}><Icono n="descargar" s={14} />Exportar CSV ({aud.length})</button>
            <button className="btn" onClick={() => descargarCSV('confirmaciones.csv', filasConfirmaciones(evAud ? [evAud] : estado.eventos))}><Icono n="descargar" s={14} />Confirmaciones CSV</button>
          </div>
          <div className="tabla"><table>
            <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead>
            <tbody>{aud.map((a, i) => <tr key={i}><td className="nowrap">{a.fecha.slice(5).replace('-', '/')}</td><td>{a.usuario}</td><td><span className="tag">{a.accion}</span></td><td>{a.detalle}</td></tr>)}</tbody>
          </table></div>
          {!aud.length && <p className="sub">No hay registros con ese filtro.</p>}
        </div>)}

      {editU && <FormUsuario inicial={editU} usuarios={usuarios} yoId={estado.usuarioId} cerrar={() => setEditU(null)} guardar={u => dispatch({ type: 'guardarUsuario', usuario: u })} />}
      {borrar && (() => {
        const sinRegla = lineasPrueba.filter(l => areasDeLinea(l, reglas).length && !areasDeLinea(l, reglas.filter(x => x.id !== borrar.id)).length)
        return <Confirmar titulo="Eliminar regla" sub={`${{ medio: 'Emisora / producto', programa: 'Programa', formato: 'Formato' }[borrar.campo]} contiene “${borrar.contiene}” → ${borrar.areas.join(', ')}`}
          icono="basura" tono={sinRegla.length ? 'ambar' : 'pri'} textoAceptar="Eliminar regla" tonoAceptar={sinRegla.length ? 'ambar' : 'primario'}
          aceptar={() => dispatch({ type: 'borrarRegla', id: borrar.id })} cerrar={() => setBorrar(null)}>
          <p>Las tareas de todos los eventos se recalculan con las reglas que queden. Queda registrado en la auditoría.</p>
          {sinRegla.length > 0 ? <p className="confirmar-nota ambar"><b>{sinRegla.length} {sinRegla.length === 1 ? 'línea quedará' : 'líneas quedarán'} sin área:</b> {sinRegla.map(l => `${l.formato.toLowerCase()} (${l.medio})`).join(', ')}. Nadie recibiría esas tareas.</p>
            : <p className="confirmar-nota">Ninguna línea de las OP cargadas se queda sin área.</p>}
        </Confirmar>
      })()}
      {editR && <FormRegla inicial={editR} cerrar={() => setEditR(null)} guardar={r => dispatch({ type: 'guardarRegla', regla: r })} />}
    </>
  )
}
