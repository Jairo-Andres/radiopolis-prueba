// usa: _correo.js
// Enlace "Reportar avance" de una tarea. GET: muestra el formulario. POST: valida y prepara lo que se guarda.
// El enlace va firmado con el id de la tarea: no se puede usar para otra tarea.
const crypto = require('crypto');
const ent = $('Configuración').first().json;
const cfg = ent.cfg, q = ent.query || {}, b = ent.body || {};
const aviso = 'Página del sistema de eventos de Radiopolis.';
const firma = crypto.createHmac('sha256', cfg.secreto).update(`tarea|${q.id}`).digest('hex').slice(0, 32);
const todas = $('Leer tareas').all().map(i => i.json);
const t = todas.find(r => r.id === q.id);
const hoja = () => [['Ver Tablero', 'Tablero'], ['Ver todas las tareas', 'Tareas']]
  .map(([x, n]) => pestaña(cfg, n) && enlace(x, pestaña(cfg, n))).filter(Boolean).join('&nbsp;&nbsp;&nbsp;');
if (!q.t || q.t !== firma || !t) return [{ json: { accion: 'error', codigo: 403, html: correoHtml({
  etiqueta: 'Enlace no válido', color: 'rojo', titulo: 'No se pudo abrir la tarea',
  subtitulo: 'El enlace no es válido, fue modificado o la tarea ya no existe.',
  secciones: [seccion('Qué hacer', pasos(['Abre el enlace desde el correo más reciente de la OP.', 'Si sigue fallando, pide al jefe de tu área que te reenvíe el enlace.']), 'rojo')],
  pie: hoja(), aviso }) } }];

const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
const fecha = f => { const d = new Date(`${f}T12:00:00`); return isNaN(d) ? esc(f) : d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }); };
const dias = f => Math.round((new Date(`${f}T12:00:00Z`) - new Date(`${hoy}T12:00:00Z`)) / 864e5);
const colorEstado = e => e === 'Hecha' ? 'verde' : e === 'En curso' ? 'azul' : 'ambar';
const vigente = Math.max(...todas.filter(r => r.op === t.op).map(r => Number(r.version)));
const vieja = Number(t.version) < vigente;
const plazo = !t.fecha_limite ? '' : t.estado === 'Hecha' ? fecha(t.fecha_limite)
  : dias(t.fecha_limite) < 0 ? `${fecha(t.fecha_limite)} ${chip(`Vencida hace ${-dias(t.fecha_limite)} día(s)`, 'rojo')}`
  : dias(t.fecha_limite) <= 2 ? `${fecha(t.fecha_limite)} ${chip(dias(t.fecha_limite) ? `Vence en ${dias(t.fecha_limite)} día(s)` : 'Vence hoy', 'ambar')}` : fecha(t.fecha_limite);
const ficha = tarjeta(`${esc(t.tarea)} &nbsp;${chip(esc(t.estado || 'Pendiente'), colorEstado(t.estado))}`,
  dato('Área', esc(t.area)) + dato('OP', `${esc(t.op)} &middot; versión ${esc(t.version)}`) + dato('Evento', esc(t.evento)) +
  dato('Fecha límite', plazo) + dato('Responsable', esc(t.responsable) || '<i>Sin asignar</i>') +
  dato('Evidencia actual', t.evidencia ? `<a href="${esc(t.evidencia)}" style="color:#4338ca;font-weight:700">Ver archivo</a>` : ''), colorEstado(t.estado));
const avisoVersion = vieja ? tarjeta(`Esta tarea es de la versión ${esc(t.version)}; la OP ya va en la v${vigente}`,
  dato('Qué hacer', 'Revisa el correo más reciente de la OP: puede que esta tarea haya cambiado o ya no aplique.'), 'ambar') : '';

if (!b.nombre) {
  const accion = `${cfg.urlTarea}?id=${encodeURIComponent(q.id)}&t=${q.t}`;
  const campo = 'width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;font-family:inherit;background:#ffffff';
  const etiqueta = txt => `<div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:6px">${txt}</div>`;
  const form = `<form method="post" action="${accion}" enctype="multipart/form-data" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:16px">` +
    `<label style="display:block;margin-bottom:14px">${etiqueta('Tu nombre')}<input name="nombre" required placeholder="Quién reporta" style="${campo}"></label>` +
    `<label style="display:block;margin-bottom:14px">${etiqueta('Tipo de nota')}<select name="tipo" style="${campo}"><option>Lo que se hizo</option><option>Cambio solicitado</option><option>Aclaración</option></select></label>` +
    `<label style="display:block;margin-bottom:14px">${etiqueta('Nota')}<textarea name="nota" rows="4" style="${campo};resize:vertical" placeholder="Qué se hizo, quién lo pidió, cantidades, novedades…"></textarea></label>` +
    `<label style="display:block;margin-bottom:14px">${etiqueta('Evidencia (foto o PDF)')}` +
    `<div style="font-size:12px;color:#64748b;margin-bottom:6px">Se pide: ${esc(t.prueba) || 'la prueba de lo ejecutado'}.</div>` +
    `<input type="file" name="evidencia" accept="image/*,application/pdf" style="${campo};padding:8px"></label>` +
    `<label style="display:flex;gap:10px;align-items:flex-start;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:10px 12px;margin-bottom:16px;font-size:14px;color:#14532d;cursor:pointer">` +
    `<input type="checkbox" name="hecha" value="si"${t.estado === 'Hecha' ? ' checked' : ''} style="margin-top:3px"><span><b>Marcar la tarea como hecha</b><br><span style="font-size:12px">Requiere evidencia (la que subas ahora o una anterior).</span></span></label>` +
    `<button style="width:100%;padding:12px;background:#4338ca;color:#ffffff;border:0;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit">Guardar avance</button></form>`;
  return [{ json: { accion: 'form', codigo: 200, html: correoHtml({
    etiqueta: 'Reportar avance', color: 'azul', titulo: esc(t.tarea),
    subtitulo: `${esc(t.area)} &middot; ${esc(t.op)} v${esc(t.version)} &middot; ${esc(t.evento)}`, accion: avisoVersion,
    secciones: [
      seccion('La tarea', ficha + tarjeta('Qué se entrega', `<div style="font-size:13px;color:#334155;margin-top:5px;line-height:1.45">${esc(t.entrega)}</div>`, 'azul') +
        tarjeta('Prueba al cierre', `<div style="font-size:13px;color:#334155;margin-top:5px;line-height:1.45">${esc(t.prueba) || '—'}</div>`, 'azul'), 'azul'),
      seccion('Registrar avance', form),
      seccion('Cómo funciona', pasos(['Escribe tu nombre y una nota corta de lo que hiciste o de lo que cambió.',
        'Sube la foto, el certificado o el PDF que pide la tarea.', 'Marca <b>hecha</b> solo cuando esté terminada: queda en la hoja y en el historial de notas.'])),
    ],
    pie: hoja(), aviso: `${aviso} Puedes reenviar este enlace a quien ejecuta la tarea.` }) } }];
}

const hecha = b.hecha === 'si';
// El archivo llega como binario del webhook (multipart); se toma el primero que tenga contenido.
const bin = Object.values($('Configuración').first().binary || {}).find(x => x && x.fileSize !== '0 B' && x.fileName);
if (hecha && !t.evidencia && !bin)
  return [{ json: { accion: 'error', codigo: 400, html: correoHtml({
    etiqueta: 'Falta la evidencia', color: 'ambar', titulo: 'No se guardó: falta la evidencia',
    subtitulo: `Para marcar <b>${esc(t.tarea)}</b> como hecha hay que subir la prueba: ${esc(t.prueba)}.`,
    accion: boton('Volver al formulario', 'javascript:history.back()', 'ambar'),
    secciones: [seccion('La tarea', ficha)], pie: hoja(), aviso }) } }];
const ahora = new Date().toISOString();
const nota = String(b.nota || '').trim();
const estado = hecha ? 'Hecha' : (t.estado === 'Hecha' ? 'Hecha' : 'En curso');
const pendientes = todas.filter(r => r.op === t.op && Number(r.version) === vigente && r.area === t.area && r.id !== t.id && r.estado !== 'Hecha').length;
return [{
  json: { accion: 'guardar', codigo: 200, id: t.id, nombre: String(b.nombre).trim(), tipo: b.tipo || 'Lo que se hizo', nota, hecha, ahora, estado,
    conArchivo: !!bin,
    archivo: `${t.op}-v${t.version}-L${t.linea}-${t.area}-${ahora.slice(0, 10)}${bin?.fileExtension ? '.' + bin.fileExtension : ''}`,
    html: correoHtml({
      etiqueta: hecha ? 'Tarea hecha' : 'Avance guardado', color: hecha ? 'verde' : 'azul',
      titulo: hecha ? 'Tarea marcada como hecha' : 'Avance registrado',
      subtitulo: `${esc(t.tarea)} (${esc(t.area)}) &middot; por ${esc(String(b.nombre).trim())}.`, accion: avisoVersion,
      secciones: [seccion('Lo que quedó guardado', tarjeta(`${esc(t.tarea)} &nbsp;${chip(estado, colorEstado(estado))}`,
        dato('Tipo de nota', esc(b.tipo || 'Lo que se hizo')) + dato('Nota', esc(nota)) +
        dato('Evidencia', bin ? `${esc(bin.fileName)} (se guardó en la carpeta Evidencias de Drive)` : t.evidencia ? 'Se mantiene la anterior' : 'Sin evidencia'), colorEstado(estado))),
        seccion(`${esc(t.area)} en esta OP`, `<div style="font-size:14px;color:#334155">${pendientes ? `Quedan <b>${pendientes}</b> tarea(s) pendiente(s) del área en ${esc(t.op)}.` : `No quedan tareas pendientes del área en ${esc(t.op)}.`}</div>`)],
      pie: hoja(), aviso: `${aviso} Puedes cerrar esta página.` }) },
  ...(bin ? { binary: { evidencia: bin } } : {}),
}];
