// Enlace "Reportar avance" de una tarea. GET: muestra el formulario. POST: valida y prepara lo que se guarda.
// El enlace va firmado con el id de la tarea: no se puede usar para otra tarea.
const crypto = require('crypto');
const ent = $('Configuración').first().json;
const cfg = ent.cfg, q = ent.query || {}, b = ent.body || {};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pagina = (titulo, cuerpo) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${titulo}</title>` +
  `<body style="font-family:system-ui;max-width:560px;margin:40px auto;padding:0 16px;color:#222"><h2>${titulo}</h2>${cuerpo}</body>`;
const firma = crypto.createHmac('sha256', cfg.secreto).update(`tarea|${q.id}`).digest('hex').slice(0, 32);
const t = $('Leer tareas').all().map(i => i.json).find(r => r.id === q.id);
if (!q.t || q.t !== firma || !t) return [{ json: { accion: 'error', codigo: 403, html: pagina('Enlace no válido', '<p>El enlace no es válido o la tarea ya no existe.</p>') } }];

const vigente = Math.max(...$('Leer tareas').all().map(i => i.json).filter(r => r.op === t.op).map(r => Number(r.version)));
const aviso = Number(t.version) < vigente ? `<p style="background:#fff4d6;padding:8px">Esta tarea es de la versión ${t.version}; la OP ya va en la v${vigente}. Revisa el correo más reciente.</p>` : '';

if (!b.nombre) {
  const accion = `${cfg.urlTarea}?id=${encodeURIComponent(q.id)}&t=${q.t}`;
  const form = `${aviso}<p><b>${esc(t.tarea)}</b><br>${esc(t.area)} · ${esc(t.op)} v${esc(t.version)} · ${esc(t.evento)}</p>` +
    `<p>Qué se entrega: ${esc(t.entrega)}<br>Prueba al cierre: ${esc(t.prueba)}<br>Estado: <b>${esc(t.estado)}</b>` +
    `${t.responsable ? ` · Responsable: ${esc(t.responsable)}` : ''}${t.fecha_limite ? ` · Fecha límite: ${esc(t.fecha_limite)}` : ''}</p>` +
    (t.evidencia ? `<p>Evidencia actual: <a href="${esc(t.evidencia)}">ver</a></p>` : '') +
    `<form method="post" action="${accion}" enctype="multipart/form-data" style="display:grid;gap:12px">` +
    `<label>Tu nombre<br><input name="nombre" required style="width:100%;padding:8px"></label>` +
    `<label>Tipo de nota<br><select name="tipo" style="width:100%;padding:8px"><option>Lo que se hizo</option><option>Cambio solicitado</option><option>Aclaración</option></select></label>` +
    `<label>Nota<br><textarea name="nota" rows="5" style="width:100%;padding:8px" placeholder="Qué se hizo, quién lo pidió, cantidades, novedades…"></textarea></label>` +
    `<label>Evidencia (foto o PDF, opcional)<br><input type="file" name="evidencia" accept="image/*,application/pdf"></label>` +
    `<label><input type="checkbox" name="hecha" value="si"${t.estado === 'Hecha' ? ' checked' : ''}> Marcar la tarea como hecha</label>` +
    `<button style="padding:10px;background:#4f46e5;color:#fff;border:0;border-radius:8px">Guardar</button></form>`;
  return [{ json: { accion: 'form', codigo: 200, html: pagina('Reportar avance', form) } }];
}

const hecha = b.hecha === 'si';
// El archivo llega como binario del webhook (multipart); se toma el primero que tenga contenido.
const bin = Object.values($('Configuración').first().binary || {}).find(x => x && x.fileSize !== '0 B' && x.fileName);
if (hecha && !t.evidencia && !bin)
  return [{ json: { accion: 'error', codigo: 400, html: pagina('Falta la evidencia', `<p>Para marcar la tarea como hecha sube la prueba: ${esc(t.prueba)}.</p><p><a href="javascript:history.back()">Volver</a></p>`) } }];
const ahora = new Date().toISOString();
const nota = String(b.nota || '').trim();
return [{
  json: { accion: 'guardar', codigo: 200, id: t.id, nombre: String(b.nombre).trim(), tipo: b.tipo || 'Lo que se hizo', nota, hecha, ahora,
    estado: hecha ? 'Hecha' : (t.estado === 'Hecha' ? 'Hecha' : 'En curso'),
    conArchivo: !!bin,
    archivo: `${t.op}-v${t.version}-L${t.linea}-${t.area}-${ahora.slice(0, 10)}${bin?.fileExtension ? '.' + bin.fileExtension : ''}`,
    html: pagina('Avance guardado', `${aviso}<p>${esc(t.tarea)} (${esc(t.area)}): ${hecha ? '<b>marcada como hecha</b>' : 'avance registrado'}.</p><p>Puedes cerrar esta página.</p>`) },
  ...(bin ? { binary: { evidencia: bin } } : {}),
}];
