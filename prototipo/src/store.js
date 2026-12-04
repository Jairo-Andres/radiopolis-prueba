// Estado de la demo en memoria. Cada acción deja registro en la auditoría,
// como lo harían los triggers de PostgreSQL en la propuesta de largo plazo.
import { CATALOGO_INICIAL, PUEDEN_FICHA, PLANTILLAS_INICIALES, AUDITORIA_INICIAL, EVENTOS_INICIALES, HOY, NOTIFICACIONES_INICIALES, REGLAS_INICIALES, USUARIOS_INICIALES, AREAS, GENERAL_INICIAL, areasDeLinea, menciones, opsDeArea , esJefe, puedeMarcar } from './data.js'

export const estadoInicial = {
  eventos: EVENTOS_INICIALES,
  usuarios: USUARIOS_INICIALES,
  reglas: REGLAS_INICIALES,
  plantillas: PLANTILLAS_INICIALES,
  catalogo: CATALOGO_INICIAL,
  auditoria: AUDITORIA_INICIAL,
  notificaciones: NOTIFICACIONES_INICIALES,
  general: GENERAL_INICIAL,
  lecturas: {}, // { usuarioId: { hilo: mensajes leídos } }; hilo = id del evento o 'general'
  usuarioId: 3, // empieza como Analista de Pauta
}

// La demo se guarda en el navegador para que un recargo no borre lo hecho
const CLAVE = 'radiopolis-demo-v3'
export function cargarEstado() {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE))
    if (!g?.eventos) return estadoInicial
    // Los PDF adjuntados (blob:) no sobreviven a un recargo
    return { ...estadoInicial, ...g, ultimoEvento: undefined,
      eventos: g.eventos.map(e => ({ ...e, fichas: e.fichas || EVENTOS_INICIALES.find(x => x.id === e.id)?.fichas || {}, documentos: e.documentos.map(d => d.pdf?.startsWith('blob:') ? { ...d, pdf: null } : d),
        evidencias: Object.fromEntries(Object.entries(e.evidencias || {}).map(([k, xs]) => [k, xs.map(x => x.url?.startsWith('blob:') ? { ...x, url: null } : x)])) })) }
  } catch { return estadoInicial }
}
export function guardarEstado(s) { try { localStorage.setItem(CLAVE, JSON.stringify(s)) } catch { /* sin espacio o modo privado */ } }

const ahora = () => `${HOY} ${new Date().toTimeString().slice(0, 5)}`
const conAuditoria = (s, usuario, accion, detalle) => ({ ...s, auditoria: [{ fecha: ahora(), usuario, accion, detalle }, ...s.auditoria] })
// En producción estas notificaciones salen por Google Chat vía n8n; aquí se ven en la campana
const notificar = (s, areas, eventoId, texto, tipo = 'info', hilo) => ({ ...s, notificaciones: [
  ...areas.map(area => ({ id: `${Date.now()}-${area}-${Math.random()}`, area, eventoId, hilo, texto, tipo, fecha: ahora(), leida: false })),
  ...s.notificaciones] })
const editarEvento = (s, id, fn) => ({ ...s, eventos: s.eventos.map(e => e.id === id ? fn(e) : e) })

export function reducer(s, a) {
  const yo = s.usuarios.find(u => u.id === s.usuarioId)
  const ev = a.eventoId && s.eventos.find(e => e.id === a.eventoId)
  switch (a.type) {
    case 'reiniciar':
      return { ...estadoInicial, usuarioId: s.usuarioId, sesion: s.sesion }

    // Ingreso simulado con Google: en producción, Supabase Auth con Google OAuth restringido al dominio corporativo
    case 'iniciarSesion': {
      const u = s.usuarios.find(x => x.id === a.id)
      return conAuditoria({ ...s, usuarioId: a.id, sesion: true }, u.nombre, 'Inició sesión', `Google · ${u.email}`)
    }
    case 'cerrarSesion':
      return conAuditoria({ ...s, sesion: false }, yo.nombre, 'Cerró sesión', yo.email)

    case 'valoresOcultos':
      return { ...s, valoresOcultos: { ...s.valoresOcultos, [yo.id]: a.ocultos } }

    case 'cambiarUsuario':
      return { ...s, usuarioId: a.id }

    case 'acusar': {
      // El recibido es del área: lo da su jefe (queda a su nombre en la auditoría)
      if (!yo.area || !esJefe(yo)) return s
      const n = editarEvento(s, a.eventoId, e => ({ ...e, acuses: { ...e.acuses, [yo.area]: { ...e.acuses[yo.area], [a.op]: a.v } },
        acuseFechas: { ...e.acuseFechas, [yo.area]: { ...e.acuseFechas?.[yo.area], [a.op]: ahora() } } }))
      return conAuditoria(n, yo.nombre, 'Confirmó recibido', `${a.op} v${a.v} · ${ev.nombre}`)
    }

    case 'notaTarea': {
      const x = { id: `n${Date.now()}`, tipo: a.tipo || 'aclaracion', texto: a.texto, por: yo.nombre, area: yo.area || 'Administración', en: ahora() }
      const n = editarEvento(s, a.eventoId, e => ({ ...e, notasTarea: { ...e.notasTarea, [a.tarea.id]: [...(e.notasTarea?.[a.tarea.id] || []), x] } }))
      const n2 = a.tarea.area !== yo.area ? notificar(n, [a.tarea.area], ev.id, `${yo.nombre} dejó una nota en “${a.tarea.desc.toLowerCase()}” (${ev.nombre}).`, 'info') : n
      return conAuditoria(n2, yo.nombre, `Nota en tarea (${{ hecho: 'lo que se hizo', cambio: 'cambio solicitado' }[a.tipo] || 'aclaración'})`, `${a.tarea.desc.toLowerCase()} · ${ev.nombre}: ${a.texto}`)
    }

    case 'pedirDoc': {
      const area = { 'Cotización BTL': 'BTL', 'Orden del cliente': 'Comercial' }[a.tipo]
      const n = notificar(s, [area], ev.id, `${yo.nombre} pide adjuntar la ${a.tipo.toLowerCase()} de ${ev.nombre}.`, 'recordatorio')
      return conAuditoria(n, yo.nombre, 'Pidió documento', `${a.tipo} a ${area} · ${ev.nombre}`)
    }

    case 'ficha': {
      if (!(yo.rol === 'admin' || PUEDEN_FICHA.includes(yo.area))) return s
      const n = editarEvento(s, a.eventoId, e => ({ ...e, fichas: { ...e.fichas, [a.key]: { texto: a.texto, por: yo.nombre, en: ahora() } } }))
      return conAuditoria(n, yo.nombre, 'Editó ficha de ejecución', `${a.key} · ${ev.nombre}`)
    }

    case 'guardarProducto': {
      if (yo.rol !== 'admin') return s // solo el administrador configura la plataforma
      const existe = s.catalogo.some(p => p.id === a.producto.id)
      const catalogo = existe ? s.catalogo.map(p => p.id === a.producto.id ? a.producto : p) : [...s.catalogo, { ...a.producto, id: `p${Date.now()}` }]
      return conAuditoria({ ...s, catalogo }, yo.nombre, existe ? 'Editó producto del catálogo' : 'Creó producto del catálogo', a.producto.nombre)
    }

    case 'borrarProducto': {
      if (yo.rol !== 'admin') return s // solo el administrador configura la plataforma
      const p = s.catalogo.find(x => x.id === a.id)
      return conAuditoria({ ...s, catalogo: s.catalogo.filter(x => x.id !== a.id) }, yo.nombre, 'Eliminó producto del catálogo', p?.nombre || '')
    }

    case 'tarea': {
      if (!puedeMarcar(ev, a.tarea, yo, s.usuarios)) return s
      const n = editarEvento(s, a.eventoId, e => {
        const hechas = { ...e.hechas }
        if (hechas[a.tarea.id]) delete hechas[a.tarea.id]; else hechas[a.tarea.id] = { por: yo.nombre, en: ahora() }
        return { ...e, hechas }
      })
      return conAuditoria(n, yo.nombre, ev.hechas[a.tarea.id] ? 'Desmarcó tarea' : 'Completó tarea', `${a.tarea.desc.toLowerCase()} · ${ev.nombre}${a.motivo ? ` · Motivo: ${a.motivo}` : ''}`)
    }

    case 'crearEvento': {
      const id = Math.max(...s.eventos.map(e => e.id)) + 1
      const nuevo = { id, ...a.datos, responsable: yo.nombre, ops: [], documentos: [], hechas: {}, comentarios: [],
        acuseFechas: {}, limites: {}, responsables: {}, ejecutado: {}, evidencias: {},
        acuses: Object.fromEntries(['Comercial', 'Pauta', 'BTL', 'Técnica', 'Radio', 'Digital'].map(x => [x, {}])) }
      return { ...conAuditoria({ ...s, eventos: [...s.eventos, nuevo] }, yo.nombre, 'Creó evento', a.datos.nombre), ultimoEvento: id }
    }

    case 'adjuntar': {
      const n = editarEvento(s, a.eventoId, e => ({ ...e, documentos: [...e.documentos, a.doc] }))
      return conAuditoria(n, yo.nombre, 'Adjuntó documento', `${a.doc.nombre} · ${ev.nombre}`)
    }

    case 'publicarOP': {
      const existente = ev.ops.find(o => o.numero === a.op.numero)
      const n = editarEvento(s, a.eventoId, e => existente
        ? { ...e, ops: e.ops.map(o => o === existente ? { ...o, versiones: [...o.versiones, { ...a.op.version, v: o.versiones.length + 1 }] } : o) }
        : { ...e, ops: [...e.ops, { ...a.op, versiones: [a.op.version] }], acuses: { ...e.acuses, Pauta: { ...e.acuses.Pauta, [a.op.numero]: 1 } } })
      const areas = [...new Set(['Comercial', ...a.op.version.lineas.flatMap(l => areasDeLinea(l))])].filter(x => x !== yo.area)
      const n2 = notificar(n, areas, ev.id, existente
        ? `${a.op.numero} cambió a una nueva versión en ${ev.nombre}. Revisa qué cambió y confirma.`
        : `Nueva ${a.op.numero} (${a.op.cliente}) en ${ev.nombre}. Confirma el recibido y revisa tus tareas.`, existente ? 'cambio' : 'nueva')
      const n3 = a.correccion ? conAuditoria(n2, yo.nombre, 'Corrigió lectura de la IA', `${a.op.numero} · ${a.correccion} · ${ev.nombre}`) : n2
      return conAuditoria(n3, yo.nombre, existente ? 'Publicó versión' : 'Publicó OP', `${a.op.numero} → ${ev.nombre}`)
    }

    case 'recordar': {
      const accion = a.texto.replace('Confirmó una versión vieja de', 'revisar el cambio de').replace('No ha confirmado', 'confirmar el recibido de')
      const n = notificar(s, [a.area], a.eventoId, `${yo.nombre} te recuerda ${accion} en ${ev.nombre}.`, 'recordatorio')
      return conAuditoria(n, yo.nombre, 'Envió recordatorio', `${a.area} · ${ev.nombre}`)
    }

    case 'plazo': {
      if (!(esJefe(yo) && (yo.area === a.tarea.area || yo.area === 'Pauta'))) return s
      const n = editarEvento(s, a.eventoId, e => ({ ...e, limites: { ...e.limites, [a.tarea.id]: a.limite } }))
      return conAuditoria(n, yo.nombre, 'Cambió fecha límite', `${a.tarea.desc.toLowerCase().slice(0, 50)} → ${a.limite} · ${ev.nombre}`)
    }

    case 'asignar': {
      if (!(yo.area === a.tarea.area && esJefe(yo))) return s // solo el jefe del área asigna
      const u = s.usuarios.find(x => x.id === a.usuarioId)
      const n = editarEvento(s, a.eventoId, e => ({ ...e, responsables: { ...e.responsables, [a.tarea.id]: a.usuarioId } }))
      return conAuditoria(n, yo.nombre, 'Asignó responsable', `${u.nombre}: ${a.tarea.desc.toLowerCase().slice(0, 50)} · ${ev.nombre}`)
    }

    case 'ejecutado': {
      const n = editarEvento(s, a.eventoId, e => ({ ...e, ejecutado: { ...e.ejecutado, [a.key]: a.cant } }))
      return conAuditoria(n, yo.nombre, 'Registró ejecución', `${a.key}: ${a.cant} de ${a.total} · ${ev.nombre}`)
    }

    case 'evidencia': {
      const x = { id: `x${Date.now()}`, autor: yo.nombre, area: yo.area || 'Administración', fecha: ahora(), ...a.evidencia }
      const n = editarEvento(s, a.eventoId, e => ({ ...e, evidencias: { ...e.evidencias, [a.key]: [...(e.evidencias?.[a.key] || []), x] } }))
      const n2 = notificar(n, ['Comercial', 'Pauta'].filter(z => z !== yo.area), ev.id, `${yo.nombre} subió una evidencia en ${ev.nombre}: “${x.nombre}”.`, 'info')
      return conAuditoria(n2, yo.nombre, 'Subió evidencia', `${x.nombre} · ${ev.nombre}`)
    }

    case 'cerrarEvento': {
      const n = editarEvento(s, a.eventoId, e => ({ ...e, cerrado: e.cerrado ? null : { por: yo.nombre, en: ahora() } }))
      const n2 = ev.cerrado ? n : notificar(n, AREAS.filter(x => x !== yo.area && (x === 'Comercial' || opsDeArea(ev, x).length)), ev.id,
        `${yo.nombre} cerró ${ev.nombre}. El informe de ejecución está listo.`, 'info')
      return conAuditoria(n2, yo.nombre, ev.cerrado ? 'Reabrió evento' : 'Cerró evento', ev.nombre)
    }

    case 'leer':
      return { ...s, notificaciones: s.notificaciones.map(x => (a.id ? x.id === a.id : x.area === yo.area) ? { ...x, leida: true } : x) }

    case 'comentar': {
      const c = { id: `m${Date.now()}`, autor: yo.nombre, area: yo.area || 'Administración', fecha: ahora(), texto: a.texto, ref: a.ref }
      const mencionadas = menciones(a.texto).filter(x => x !== yo.area)
      if (!a.eventoId) { // canal General
        const n = notificar({ ...s, general: [...s.general, c] }, mencionadas.length ? mencionadas : AREAS.filter(x => x !== yo.area), null,
          `Aviso general de ${yo.nombre}: “${a.texto.slice(0, 80)}”`, mencionadas.length ? 'mencion' : 'aviso', 'general')
        return conAuditoria(n, yo.nombre, 'Publicó aviso general', `“${a.texto.slice(0, 60)}”`)
      }
      const n = editarEvento(s, a.eventoId, e => ({ ...e, comentarios: [...e.comentarios, c] }))
      const participantes = AREAS.filter(x => x !== yo.area && (x === 'Pauta' || opsDeArea(ev, x).length) && !mencionadas.includes(x))
      let n2 = notificar(n, mencionadas, ev.id, `${yo.nombre} mencionó a tu área en ${ev.nombre}: “${a.texto.slice(0, 70)}”`, 'mencion', ev.id)
      n2 = notificar(n2, participantes, ev.id, `${yo.nombre} comentó en ${ev.nombre}: “${a.texto.slice(0, 70)}”`, 'info', ev.id)
      return conAuditoria(n2, yo.nombre, 'Comentó', `${ev.nombre}: “${a.texto.slice(0, 50)}”${mencionadas.length ? ` · mencionó a ${mencionadas.join(', ')}` : ''}`)
    }

    case 'acuerdo': {
      const n = editarEvento(s, a.eventoId, e => ({ ...e, comentarios: e.comentarios.map(c => c.id === a.id ? { ...c, acuerdo: !c.acuerdo } : c) }))
      const c = ev.comentarios.find(c => c.id === a.id)
      return conAuditoria(n, yo.nombre, c.acuerdo ? 'Quitó acuerdo' : 'Marcó acuerdo', `${ev.nombre}: “${c.texto.slice(0, 60)}”`)
    }

    case 'leerHilo': {
      const mias = s.lecturas[yo.id] || {}
      if (mias[a.hilo] === a.n) return s
      return { ...s, lecturas: { ...s.lecturas, [yo.id]: { ...mias, [a.hilo]: a.n } },
        notificaciones: s.notificaciones.map(x => x.area === yo.area && x.hilo === a.hilo ? { ...x, leida: true } : x) }
    }

    case 'guardarUsuario': {
      if (yo.rol !== 'admin') return s // solo el administrador configura la plataforma
      // Nunca dejar la plataforma sin administrador activo
      const quedanAdmins = s.usuarios.map(u => u.id === a.usuario.id ? a.usuario : u).some(u => u.rol === 'admin' && u.activo)
      if (!quedanAdmins) return s
      const existe = s.usuarios.some(u => u.id === a.usuario.id)
      let usuarios = existe ? s.usuarios.map(u => u.id === a.usuario.id ? a.usuario : u)
        : [...s.usuarios, { ...a.usuario, id: Math.max(...s.usuarios.map(u => u.id)) + 1 }]
      // Un solo jefe por área: el anterior pasa a miembro
      const nuevoJefe = a.usuario.rol !== 'admin' && esJefe(a.usuario) && a.usuario.area
      const relevados = nuevoJefe ? usuarios.filter(u => u.id !== a.usuario.id && u.rol !== 'admin' && u.area === a.usuario.area && esJefe(u)) : []
      if (relevados.length) usuarios = usuarios.map(u => relevados.includes(u) ? { ...u, jefe: false } : u)
      const extra = relevados.length ? ` · ${relevados.map(u => u.nombre).join(', ')} pasa a miembro` : ''
      return conAuditoria({ ...s, usuarios }, yo.nombre, existe ? 'Editó usuario' : 'Creó usuario',
        `${a.usuario.nombre} · ${a.usuario.area || 'sin área'} · ${a.usuario.rol}${a.usuario.activo ? '' : ' · inactivo'}${extra}`)
    }

    case 'guardarRegla': {
      if (yo.rol !== 'admin') return s // solo el administrador configura la plataforma
      const existe = s.reglas.some(r => r.id === a.regla.id)
      const reglas = existe ? s.reglas.map(r => r.id === a.regla.id ? a.regla : r)
        : [...s.reglas, { ...a.regla, id: Math.max(0, ...s.reglas.map(r => r.id)) + 1 }]
      return conAuditoria({ ...s, reglas }, yo.nombre, existe ? 'Editó regla' : 'Creó regla', `${a.regla.campo} contiene “${a.regla.contiene}” → ${a.regla.areas.join(', ')}`)
    }

    case 'moverRegla': {
      if (yo.rol !== 'admin') return s // solo el administrador configura la plataforma
      const r = [...s.reglas], i = r.findIndex(x => x.id === a.id), j = i + a.dir
      if (j < 0 || j >= r.length) return s;
      [r[i], r[j]] = [r[j], r[i]]
      return conAuditoria({ ...s, reglas: r }, yo.nombre, 'Cambió prioridad de regla', `“${r[j].contiene}” a la posición ${j + 1}`)
    }

    case 'guardarPlantilla': {
      if (yo.rol !== 'admin') return s // solo el administrador configura la plataforma
      const existe = !!s.plantillas[a.clave]
      return conAuditoria({ ...s, plantillas: { ...s.plantillas, [a.clave]: a.plantilla } }, yo.nombre, existe ? 'Editó plantilla' : 'Creó tipo de evento',
        `${a.plantilla.nombre} · ${a.plantilla.tareas.length} tareas`)
    }
    case 'borrarPlantilla': {
      if (yo.rol !== 'admin') return s // solo el administrador configura la plataforma
      const { [a.clave]: borrada, ...resto } = s.plantillas
      const eventos = s.eventos.map(e => e.tipo === a.clave ? { ...e, tipo: 'otro' } : e)
      return conAuditoria({ ...s, plantillas: resto, eventos }, yo.nombre, 'Eliminó tipo de evento', borrada.nombre)
    }

    case 'borrarRegla': {
      if (yo.rol !== 'admin') return s // solo el administrador configura la plataforma
      const r = s.reglas.find(x => x.id === a.id)
      return conAuditoria({ ...s, reglas: s.reglas.filter(x => x.id !== a.id) }, yo.nombre, 'Eliminó regla', `${r.campo} contiene “${r.contiene}”`)
    }

    default:
      return s
  }
}
