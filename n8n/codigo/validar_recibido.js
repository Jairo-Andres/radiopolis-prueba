// usa: _correo.js
// Valida el clic en "Recibido": la firma del enlace y que el correo siga siendo el jefe activo del área.
// Si es válido, arma una página con la OP, las tareas del área y quién más ya confirmó (sin valores en pesos).
const crypto = require('crypto');
const cfg = $('Configuración').first().json.cfg;
const q = $('Clic en Recibido').first().json.query || {};
const filas = n => $(n).all().map(i => i.json).filter(r => Object.keys(r).length);
const usuarios = filas('Leer usuarios'), ops = filas('Leer OP'), tareas = filas('Leer tareas'), acuses = filas('Leer confirmaciones');
const si = v => String(v).trim().toUpperCase() === 'SI';
const firma = txt => crypto.createHmac('sha256', cfg.secreto).update(txt).digest('hex').slice(0, 32);
const fechaHora = iso => {
  const d = new Date(iso); if (isNaN(d)) return esc(iso);
  return d.toLocaleString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const fecha = f => { const d = new Date(`${f}T12:00:00`); return isNaN(d) ? esc(f) : d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }); };
const enlaces = () => [['Ver Tablero', 'Tablero'], ['Ver mis tareas en la hoja', 'Tareas']]
  .map(([t, n]) => pestaña(cfg, n) && enlace(t, pestaña(cfg, n))).filter(Boolean).join('&nbsp;&nbsp;&nbsp;');

const v = Number(q.v);
const jefe = usuarios.find(u => String(u.correo).toLowerCase() === String(q.correo || '').toLowerCase() && u.area === q.area);
let error = '';
if (!q.t || q.t !== firma(`${q.op}|${q.v}|${q.area}|${q.correo}`)) error = 'El enlace no es válido o fue modificado. Usa el botón del correo más reciente.';
else if (!jefe || !si(jefe.activo)) error = `Tu usuario no está activo en ${esc(q.area)}. Si cambiaste de área, pide al administrador que actualice la hoja Usuarios.`;
else if (!si(jefe.jefe)) error = `Ya no eres jefe de ${esc(q.area)}: el recibido lo confirma el jefe actual del área.`;

if (error) return [{ json: { valido: false, html: correoHtml({
  etiqueta: 'No se registró', color: 'rojo', titulo: 'No se pudo confirmar el recibido', subtitulo: error,
  secciones: [seccion('Qué hacer', pasos(['Abre el correo más reciente de esta OP y vuelve a pulsar <b>Confirmar recibido</b>.',
    'Si el problema sigue, escribe a Pauta indicando la OP y tu área.']), 'rojo')],
  pie: enlaces(), aviso: 'Página del sistema de eventos de Radiopolis.' }) } }];

// Datos de la OP (la fila de la versión confirmada y la versión vigente).
const delOp = ops.filter(o => o.numero === q.op);
const fila = delOp.find(o => Number(o.version) === v) || delOp[delOp.length - 1] || {};
const vigente = Math.max(v, ...delOp.map(o => Number(o.version) || 0), ...tareas.filter(t => t.op === q.op).map(t => Number(t.version) || 0));
const previo = acuses.find(a => a.area === q.area && a.op === q.op && Number(a.version) === v);
const ahora = new Date().toISOString();

// Tareas del área en esta versión, con su enlace firmado para reportar avance.
const color = e => e === 'Hecha' ? 'verde' : e === 'En curso' ? 'azul' : 'ambar';
const hoy = ahora.slice(0, 10);
const mias = tareas.filter(t => t.op === q.op && Number(t.version) === v && t.area === q.area);
const tarjetas = mias.map(t => {
  const vencida = t.estado !== 'Hecha' && t.fecha_limite && String(t.fecha_limite) < hoy;
  const url = cfg.urlTarea && !String(cfg.urlTarea).includes('REEMPLAZAR') ? `${cfg.urlTarea}?id=${encodeURIComponent(t.id)}&t=${firma(`tarea|${t.id}`)}` : '';
  return tarjeta(`${esc(t.tarea)} &nbsp;${chip(esc(t.estado || 'Pendiente'), color(t.estado))}`,
    dato('Qué se entrega', esc(t.entrega)) + dato('Prueba al cierre', esc(t.prueba)) +
    dato('Fecha límite', t.fecha_limite ? `${fecha(t.fecha_limite)}${vencida ? ` ${chip('Vencida', 'rojo')}` : ''}` : '') +
    dato('Responsable', esc(t.responsable) || '<i>Sin asignar</i>') +
    (url ? `<div style="margin-top:10px">${boton('Reportar avance', url)}</div>` : ''), vencida ? 'rojo' : color(t.estado));
}).join('');

// Confirmaciones de todas las áreas que tienen tareas en esta versión.
const areas = [...new Set(tareas.filter(t => t.op === q.op && Number(t.version) === v).map(t => t.area).concat('Comercial', q.area))];
const conf = areas.map(a => {
  const x = a === q.area ? (previo || { confirmo: jefe.nombre, fecha: ahora }) : acuses.find(r => r.area === a && r.op === q.op && Number(r.version) === v);
  const vieja = !x && acuses.find(r => r.area === a && r.op === q.op);
  return [a === q.area ? `<b>${esc(a)}</b>` : esc(a),
    x ? chip('Confirmado', 'verde') : vieja ? chip(`Solo v${esc(vieja.version)}`, 'ambar') : chip('Pendiente', 'gris'),
    x ? `${esc(x.confirmo)}<br><span style="color:#64748b;font-size:12px">${fechaHora(x.fecha)}</span>` : '—'];
});
const faltan = conf.filter(c => !c[1].includes('Confirmado')).length;

const vieja = v < vigente;
const html = correoHtml({
  etiqueta: previo ? 'Ya estaba confirmado' : 'Recibido registrado', color: vieja ? 'ambar' : 'verde',
  titulo: `${esc(q.area)} confirmó ${esc(q.op)} · versión ${v}`,
  subtitulo: previo
    ? `Esta versión ya la había confirmado ${esc(previo.confirmo)} (${fechaHora(previo.fecha)}); no se registró de nuevo.`
    : `Queda a nombre de <b>${esc(jefe.nombre)}</b> (${fechaHora(ahora)}). Comercial y Pauta ya pueden ver que tu área conoce esta versión.`,
  accion: vieja ? tarjeta(`Ojo: la OP ya va en la versión ${vigente}`, dato('Qué hacer', 'Confirmaste una versión anterior. Busca el correo de la versión más reciente, revisa qué cambió y confírmala.'), 'ambar') : '',
  secciones: [
    seccion('La OP', tarjeta(`${esc(q.op)} · v${v}${fila.estado ? ` &nbsp;${chip(esc(fila.estado), fila.estado === 'Publicada' ? 'verde' : 'ambar')}` : ''}`,
      dato('Evento', esc(fila.evento) || '<i>Sin evento asignado</i>') + dato('Cliente', esc(fila.cliente)) +
      dato('Publicada', fila.fecha ? fechaHora(fila.fecha) : '') + dato('Archivo original', esc(fila.archivo)) +
      dato('Valores', 'Los montos en pesos solo los ven Comercial, Pauta y BTL; aquí se muestra lo que tu área debe ejecutar.'), 'azul'), 'azul'),
    seccion(`Tus tareas en esta OP (${mias.length})`, tarjetas || '<div style="font-size:14px;color:#475569">Tu área no tiene tareas asignadas en esta versión.</div>', 'ambar'),
    seccion(`Confirmaciones de la versión ${v}${faltan ? ` · faltan ${faltan}` : ' · completas'}`, tabla(['Área', 'Estado', 'Quién y cuándo'], conf)),
    seccion('Siguientes pasos', pasos([
      'Revisa qué se entrega y qué prueba se pide en cada tarea.',
      'Si alguien de tu equipo la ejecuta, reenvíale su enlace <b>Reportar avance</b>: con él deja notas y sube la evidencia.',
      'Si la OP cambia, te llegará un correo con lo que cambió y tendrás que confirmar la nueva versión.'])),
  ],
  pie: enlaces(), aviso: 'Página del sistema de eventos de Radiopolis. Puedes cerrarla.',
});

return [{ json: { valido: true, nuevo: !previo, area: q.area, op: q.op, version: v, confirmo: jefe.nombre, correo: jefe.correo, fecha: ahora, html } }];
