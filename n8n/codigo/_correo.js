// Plantilla común de los correos (el generador la antepone a los nodos que la usan).
// HTML con tablas y estilos en línea: Gmail y Outlook ignoran casi todo el CSS en <style>.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const COLOR = {
  azul: ['#4338ca', '#eef2ff'], rojo: ['#b91c1c', '#fef2f2'], ambar: ['#b45309', '#fffbeb'],
  verde: ['#15803d', '#f0fdf4'], gris: ['#475569', '#f1f5f9'],
};
const chip = (texto, c = 'gris') =>
  `<span style="display:inline-block;background:${COLOR[c][1]};color:${COLOR[c][0]};border:1px solid ${COLOR[c][0]}33;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700">${texto}</span>`;
const boton = (texto, url, c = 'azul') =>
  `<a href="${url}" style="display:inline-block;background:${COLOR[c][0]};color:#ffffff;padding:11px 18px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px">${texto}</a>`;
const enlace = (texto, url) => `<a href="${url}" style="color:#4338ca;font-weight:700;text-decoration:none">${texto} &rarr;</a>`;
const dato = (k, v) => v ? `<div style="font-size:13px;color:#334155;margin-top:5px;line-height:1.45"><span style="color:#64748b">${k}:</span> ${v}</div>` : '';
const tarjeta = (titulo, cuerpo, c = 'gris') =>
  `<div style="background:#ffffff;border:1px solid #e2e8f0;border-left:4px solid ${COLOR[c][0]};border-radius:8px;padding:12px 14px;margin-bottom:10px">` +
  `<div style="font-size:14px;font-weight:700;color:#0f172a">${titulo}</div>${cuerpo}</div>`;
const seccion = (titulo, contenido, c = 'gris') =>
  `<tr><td style="padding:20px 28px 6px"><div style="font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:${COLOR[c][0]};margin-bottom:10px">${titulo}</div>${contenido}</td></tr>`;
const pasos = lista => `<ol style="margin:0;padding-left:20px;font-size:14px;color:#334155;line-height:1.6">${lista.map(p => `<li style="margin-bottom:6px">${p}</li>`).join('')}</ol>`;
const tabla = (cab, filas) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:13px;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px">` +
  `<tr>${cab.map((h, i) => `<th align="${i ? 'center' : 'left'}" style="background:#1e293b;color:#ffffff;padding:8px 10px;font-weight:700">${h}</th>`).join('')}</tr>` +
  filas.map((f, j) => `<tr style="background:${j % 2 ? '#f8fafc' : '#ffffff'}">${f.map((v, i) => `<td align="${i ? 'center' : 'left'}" style="padding:8px 10px;border-top:1px solid #e2e8f0;color:#0f172a">${v}</td>`).join('')}</tr>`).join('') +
  '</table>';
// Enlace a una pestaña de la hoja (cfg.hoja = URL de la hoja, cfg.gid = id de cada pestaña).
const pestaña = (cfg, nombre) => cfg.hoja && !cfg.hoja.includes('REEMPLAZAR') ? `${cfg.hoja}#gid=${cfg.gid?.[nombre] ?? 0}` : '';
const correoHtml = ({ etiqueta, color = 'azul', titulo, subtitulo = '', accion = '', secciones = [], pie = '', aviso = 'Correo automático del sistema de eventos de Radiopolis. No respondas a este mensaje.' }) =>
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(etiqueta)}</title></head><body style="margin:0;padding:0;background:#f1f5f9">` +
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 10px;font-family:'Segoe UI',Arial,sans-serif">` +
  `<tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">` +
  `<tr><td style="background:#1e293b;padding:14px 28px;color:#ffffff;font-size:15px;font-weight:800">Radiopolis <span style="font-weight:400;color:#cbd5e1">&middot; De la OP al evento listo</span></td></tr>` +
  `<tr><td style="background:#ffffff;padding:22px 28px 18px;border-bottom:1px solid #e2e8f0">${chip(etiqueta, color)}` +
  `<div style="font-size:21px;font-weight:800;color:#0f172a;margin-top:10px;line-height:1.3">${titulo}</div>` +
  (subtitulo ? `<div style="font-size:14px;color:#475569;margin-top:8px;line-height:1.55">${subtitulo}</div>` : '') +
  (accion ? `<div style="margin-top:18px">${accion}</div>` : '') + `</td></tr>` +
  secciones.filter(Boolean).join('') +
  `<tr><td style="padding:18px 28px 24px;font-size:12px;color:#64748b;line-height:1.55">${pie}${pie && aviso ? '<br><br>' : ''}${aviso}</td></tr>` +
  `</table></td></tr></table></body></html>`;
// ---- fin de la plantilla ----
