// Revisión diaria: por área, tareas vencidas o por vencer y OP sin confirmar (solo la versión vigente).
// Un correo a cada jefe con algo pendiente y un resumen a Pauta.
const crypto = require('crypto');
const cfg = $('Configuración').first().json.cfg;
const filas = n => $(n).all().map(i => i.json).filter(r => Object.keys(r).length > 1);
// Fecha límite: se espera AAAA-MM-DD; también acepta DD/MM/AAAA si alguien la escribe así.
const fecha = v => { const s = String(v ?? '').trim(); const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s };
const tareas = filas('Leer tareas').map(t => ({ ...t, fecha_limite: fecha(t.fecha_limite) })), acuses = filas('Leer acuses'), usuarios = filas('Leer usuarios'), ops = filas('Leer OP');
const si = v => String(v).trim().toUpperCase() === 'SI';
const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
const en = (f, d) => { const x = new Date(f + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10) };
const firmar = s => crypto.createHmac('sha256', cfg.secreto).update(s).digest('hex').slice(0, 32);

const vigente = {};
for (const t of tareas) vigente[t.op] = Math.max(vigente[t.op] || 0, Number(t.version));
const actuales = tareas.filter(t => Number(t.version) === vigente[t.op]);
const areas = [...new Set(actuales.map(t => t.area))];
const salida = [], resumen = [];
for (const area of areas) {
  const mias = actuales.filter(t => t.area === area && t.estado !== 'Hecha');
  const vencidas = mias.filter(t => t.fecha_limite && t.fecha_limite < hoy);
  const proximas = mias.filter(t => t.fecha_limite && t.fecha_limite >= hoy && t.fecha_limite <= en(hoy, 2));
  const opsArea = [...new Set(actuales.filter(t => t.area === area).map(t => t.op))];
  const sinAcuse = opsArea.filter(op => !acuses.some(a => a.area === area && a.op === op && Number(a.version) === vigente[op]));
  resumen.push({ area, pendientes: mias.length, vencidas: vencidas.length, sinAcuse: sinAcuse.length });
  if (!vencidas.length && !proximas.length && !sinAcuse.length) continue;
  const jefe = usuarios.find(u => u.area === area && si(u.jefe) && si(u.activo));
  if (!jefe) continue; // el resumen a Pauta lo muestra igual
  const enlace = t => `${cfg.urlTarea}?id=${encodeURIComponent(t.id)}&t=${firmar(`tarea|${t.id}`)}`;
  const li = t => `<li>${t.tarea} · ${t.op} · límite ${t.fecha_limite}${t.responsable ? ` · ${t.responsable}` : ''} · <a href="${enlace(t)}">reportar</a></li>`;
  const recibido = op => `${cfg.urlRecibido}?op=${encodeURIComponent(op)}&v=${vigente[op]}&area=${encodeURIComponent(area)}&correo=${encodeURIComponent(jefe.correo)}&t=${firmar(`${op}|${vigente[op]}|${area}|${jefe.correo}`)}`;
  salida.push({ json: { correo: jefe.correo,
    asunto: `${area}: ${vencidas.length ? `${vencidas.length} tarea(s) vencida(s)` : sinAcuse.length ? `${sinAcuse.length} OP sin confirmar` : 'tareas por vencer'} · ${hoy}`,
    mensaje: `<p>Hola, ${jefe.nombre}. Esto es lo pendiente de ${area} hoy (${hoy}):</p>` +
      (vencidas.length ? `<p><b>Vencidas</b></p><ul>${vencidas.map(li).join('')}</ul>` : '') +
      (proximas.length ? `<p><b>Vencen en los próximos 2 días</b></p><ul>${proximas.map(li).join('')}</ul>` : '') +
      (sinAcuse.length ? `<p><b>OP sin confirmar</b></p><ul>${sinAcuse.map(op => `<li>${op} v${vigente[op]} · <a href="${recibido(op)}">Confirmar recibido</a></li>`).join('')}</ul>` : '') } });
}
const porRevisar = ops.filter(o => ['por revisar', 'aprobada'].includes(String(o.estado).trim().toLowerCase()));
const sinJefe = areas.filter(a => !usuarios.some(u => u.area === a && si(u.jefe) && si(u.activo)));
if (resumen.some(r => r.vencidas || r.sinAcuse) || porRevisar.length || sinJefe.length) salida.push({ json: { correo: cfg.correoPauta,
  asunto: `Resumen diario Radiopolis · ${hoy}`,
  mensaje: `<p>Estado por área (versión vigente de cada OP):</p><table border="1" cellpadding="6" style="border-collapse:collapse">` +
    `<tr><th>Área</th><th>Pendientes</th><th>Vencidas</th><th>OP sin confirmar</th></tr>` +
    resumen.map(r => `<tr><td>${r.area}</td><td>${r.pendientes}</td><td>${r.vencidas}</td><td>${r.sinAcuse}</td></tr>`).join('') + '</table>' +
    (porRevisar.length ? `<p><b>OP esperando a Pauta:</b> ${porRevisar.map(o => `${o.numero || o.archivo} (${o.estado})`).join(', ')}</p>` : '') +
    (sinJefe.length ? `<p><b>Áreas sin jefe activo:</b> ${sinJefe.join(', ')}. Nadie recibe sus avisos.</p>` : '') } });
return salida;
