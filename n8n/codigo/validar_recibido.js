// Valida el clic en "Recibido": la firma del enlace y que el correo siga siendo el jefe activo del área.
const crypto = require('crypto');
const cfg = $('Configuración').first().json.cfg;
const q = $('Clic en Recibido').first().json.query || {};
const usuarios = $input.all().map(i => i.json);
const si = v => String(v).trim().toUpperCase() === 'SI';
const esperada = crypto.createHmac('sha256', cfg.secreto)
  .update(`${q.op}|${q.v}|${q.area}|${q.correo}`).digest('hex').slice(0, 32);
const jefe = usuarios.find(u => String(u.correo).toLowerCase() === String(q.correo || '').toLowerCase() && u.area === q.area);
const pagina = (titulo, texto) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">` +
  `<body style="font-family:system-ui;max-width:480px;margin:60px auto;padding:0 16px"><h2>${titulo}</h2><p>${texto}</p></body>`;

let error = '';
if (!q.t || q.t !== esperada) error = 'El enlace no es válido o fue modificado.';
else if (!jefe || !si(jefe.activo)) error = 'Tu usuario no está activo en esa área.';
else if (!si(jefe.jefe)) error = `Ya no eres jefe de ${q.area}: el recibido lo confirma el jefe actual.`;

if (error) return [{ json: { valido: false, html: pagina('No se registró el recibido', error) } }];
const ahora = new Date().toISOString();
return [{ json: {
  valido: true, area: q.area, op: q.op, version: Number(q.v), confirmo: jefe.nombre, correo: jefe.correo, fecha: ahora,
  html: pagina('Recibido registrado', `${q.area} confirmó la versión ${q.v} de ${q.op}. Queda a nombre de ${jefe.nombre}.`),
} }];
