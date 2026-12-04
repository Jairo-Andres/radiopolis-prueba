// Revisión diaria: por área, tareas vencidas o por vencer y OP sin confirmar (solo la versión vigente).
// Un correo a cada jefe con algo pendiente y un resumen a Pauta y a Comercial.
// usa: _correo.js
const crypto = require('crypto');
const cfg = $('Configuración').first().json.cfg;
const filas = n => $(n).all().map(i => i.json).filter(r => Object.keys(r).length > 1);
// Fecha límite: se espera AAAA-MM-DD; también acepta DD/MM/AAAA si alguien la escribe así.
const fecha = v => { const s = String(v ?? '').trim(); const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s };
const tareas = filas('Leer tareas').map(t => ({ ...t, fecha_limite: fecha(t.fecha_limite) })), acuses = filas('Leer confirmaciones'), usuarios = filas('Leer usuarios'), ops = filas('Leer OP');
const si = v => String(v).trim().toUpperCase() === 'SI';
const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
const en = (f, d) => { const x = new Date(f + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10) };
const dias = f => Math.round((new Date(f + 'T12:00:00Z') - new Date(hoy + 'T12:00:00Z')) / 864e5);
const legible = f => { const d = new Date(`${f}T12:00:00`); return isNaN(d) ? esc(f) : d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }); };
const firmar = s => crypto.createHmac('sha256', cfg.secreto).update(s).digest('hex').slice(0, 32);
const enlaceT = t => `${cfg.urlTarea}?id=${encodeURIComponent(t.id)}&t=${firmar(`tarea|${t.id}`)}`;
const pct = (a, b) => b ? Math.round(100 * a / b) : 100;
const barra = p => `<div style="background:#e2e8f0;border-radius:999px;height:8px;width:100%;min-width:70px"><div style="background:${p === 100 ? '#15803d' : p >= 50 ? '#4338ca' : '#b45309'};height:8px;border-radius:999px;width:${p}%"></div></div><div style="font-size:11px;color:#475569;margin-top:3px">${p} %</div>`;
const kpi = (n, txt, c) => `<td align="center" style="padding:10px 6px;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px"><div style="font-size:22px;font-weight:800;color:${COLOR[c][0]}">${n}</div><div style="font-size:11px;color:#64748b;margin-top:2px">${txt}</div></td>`;
const kpis = lista => `<table role="presentation" width="100%" cellpadding="0" cellspacing="6" style="border-collapse:separate"><tr>${lista.map(k => kpi(...k)).join('')}</tr></table>`;

const vigente = {};
for (const t of tareas) vigente[t.op] = Math.max(vigente[t.op] || 0, Number(t.version));
const actuales = tareas.filter(t => Number(t.version) === vigente[t.op]);
const opsVig = Object.keys(vigente);
// Comercial vendió todas las OP: también confirma cada versión aunque no tenga tareas operativas.
const areas = [...new Set(actuales.map(t => t.area))].concat(opsVig.length ? ['Comercial'] : []).filter((a, i, x) => x.indexOf(a) === i);
const confirmo = (area, op) => acuses.some(a => a.area === area && a.op === op && Number(a.version) === vigente[op]);
const salida = [], resumen = [];
for (const area of areas) {
  const todas = actuales.filter(t => t.area === area);
  const mias = todas.filter(t => t.estado !== 'Hecha');
  const vencidas = mias.filter(t => t.fecha_limite && t.fecha_limite < hoy);
  const proximas = mias.filter(t => t.fecha_limite && t.fecha_limite >= hoy && t.fecha_limite <= en(hoy, 2));
  const resto = mias.filter(t => !vencidas.includes(t) && !proximas.includes(t));
  const opsArea = area === 'Comercial' ? opsVig : [...new Set(todas.map(t => t.op))];
  const sinAcuse = opsArea.filter(op => !confirmo(area, op));
  const sinResp = mias.filter(t => !String(t.responsable || '').trim()).length;
  const jefe = usuarios.find(u => u.area === area && si(u.jefe) && si(u.activo));
  resumen.push({ area, total: todas.length, hechas: todas.length - mias.length, pendientes: mias.length, vencidas: vencidas.length, proximas: proximas.length, sinAcuse, sinResp, jefe });
  if (!vencidas.length && !proximas.length && !sinAcuse.length) continue;
  if (!jefe) continue; // el resumen a Pauta lo muestra igual
  const card = c => t => tarjeta(esc(t.tarea), dato('OP', `${esc(t.op)} &middot; ${esc(t.evento)}`) +
    dato('Fecha límite', t.fecha_limite ? `${legible(t.fecha_limite)}${t.fecha_limite < hoy ? ` ${chip(`hace ${-dias(t.fecha_limite)} día(s)`, 'rojo')}` : ''}` : '') +
    dato('Estado', esc(t.estado || 'Pendiente')) + dato('Responsable', esc(t.responsable) || '<i>Sin asignar</i>') +
    `<div style="margin-top:10px">${boton(t.fecha_limite < hoy ? 'Reportar avance o subir evidencia' : 'Reportar avance', enlaceT(t), c === 'rojo' ? 'rojo' : 'azul')}</div>`, c);
  const recibido = op => `${cfg.urlRecibido}?op=${encodeURIComponent(op)}&v=${vigente[op]}&area=${encodeURIComponent(area)}&correo=${encodeURIComponent(jefe.correo)}&t=${firmar(`${op}|${vigente[op]}|${area}|${jefe.correo}`)}`;
  const evento = op => (actuales.find(t => t.op === op) || {}).evento || '';
  const partes = [vencidas.length && `${vencidas.length} vencida(s)`, proximas.length && `${proximas.length} por vencer`, sinAcuse.length && `${sinAcuse.length} OP sin confirmar`].filter(Boolean);
  const avance = pct(todas.length - mias.length, todas.length);
  salida.push({ json: { correo: jefe.correo,
    asunto: `${area}: ${vencidas.length ? `${vencidas.length} tarea(s) vencida(s)` : sinAcuse.length ? `${sinAcuse.length} OP sin confirmar` : 'tareas por vencer'} · ${hoy}`,
    mensaje: correoHtml({
      etiqueta: vencidas.length ? 'Atención' : 'Recordatorio', color: vencidas.length ? 'rojo' : 'ambar',
      titulo: `Pendientes de ${esc(area)} hoy`,
      subtitulo: `Hola, ${esc(jefe.nombre)}. ${partes.join(' &middot; ')} (${hoy}).`,
      accion: (todas.length ? kpis([[`${avance} %`, 'avance', avance === 100 ? 'verde' : 'azul'], [mias.length, 'pendientes', 'ambar'], [vencidas.length, 'vencidas', vencidas.length ? 'rojo' : 'gris'], [sinResp, 'sin responsable', sinResp ? 'ambar' : 'gris']]) : '') +
        (pestaña(cfg, 'Tareas') ? `<div style="margin-top:12px">${boton('Abrir pestaña Tareas', pestaña(cfg, 'Tareas'), vencidas.length ? 'rojo' : 'ambar')}</div>` : ''),
      secciones: [
        sinAcuse.length && seccion(`OP sin confirmar (${sinAcuse.length})`, sinAcuse.map(op =>
          tarjeta(`${esc(op)} &middot; v${vigente[op]}`, dato('Evento', esc(evento(op))) + `<div style="margin-top:10px">${boton('Confirmar recibido', recibido(op))}</div>`, 'azul')).join(''), 'azul'),
        vencidas.length && seccion(`Vencidas (${vencidas.length})`, vencidas.map(card('rojo')).join(''), 'rojo'),
        proximas.length && seccion(`Vencen en los próximos 2 días (${proximas.length})`, proximas.map(card('ambar')).join(''), 'ambar'),
        resto.length && seccion(`Otras pendientes (${resto.length})`, resto.map(card('gris')).join('')),
      ],
      pie: 'Cada botón <b>Reportar avance</b> abre el formulario de esa tarea: ahí se deja la nota, se sube la evidencia y se marca como hecha. Si una fecha límite no aplica, cámbiala en la pestaña Tareas (formato AAAA-MM-DD).',
    }) } });
}

// Resumen general para Pauta y Comercial.
const porRevisar = ops.filter(o => ['por revisar', 'aprobada'].includes(String(o.estado).trim().toLowerCase()));
const sinJefe = resumen.filter(r => !r.jefe).map(r => r.area);
const num = (n, c) => n ? `<b style="color:${COLOR[c][0]}">${n}</b>` : '0';
const estadoArea = r => r.vencidas || r.sinAcuse.length ? chip('Atención', 'rojo') : r.pendientes ? chip('En curso', 'ambar') : chip('Lista', 'verde');
const total = actuales.length, hechas = actuales.filter(t => t.estado === 'Hecha').length;
const vencidasAll = actuales.filter(t => t.estado !== 'Hecha' && t.fecha_limite && t.fecha_limite < hoy).sort((a, b) => a.fecha_limite.localeCompare(b.fecha_limite));
const proximasAll = actuales.filter(t => t.estado !== 'Hecha' && t.fecha_limite && t.fecha_limite >= hoy && t.fecha_limite <= en(hoy, 2));
const faltanConf = resumen.flatMap(r => r.sinAcuse.map(op => ({ area: r.area, op })));
const eventos = [...new Set(actuales.map(t => t.evento).filter(Boolean))].map(ev => {
  const ts = actuales.filter(t => t.evento === ev);
  const opsEv = [...new Set(ts.map(t => t.op))];
  const limite = ts.map(t => t.fecha_limite).filter(Boolean).sort()[0] || '';
  const areasEv = [...new Set(ts.map(t => t.area))].concat('Comercial');
  const conf = opsEv.reduce((n, op) => n + areasEv.filter(a => (a === 'Comercial' || ts.some(t => t.op === op && t.area === a)) && confirmo(a, op)).length, 0);
  const esperadas = opsEv.reduce((n, op) => n + areasEv.filter(a => a === 'Comercial' || ts.some(t => t.op === op && t.area === a)).length, 0);
  return { ev, opsEv, limite, avance: pct(ts.filter(t => t.estado === 'Hecha').length, ts.length), conf, esperadas,
    vencidas: ts.filter(t => t.estado !== 'Hecha' && t.fecha_limite && t.fecha_limite < hoy).length };
}).sort((a, b) => (a.limite || '9').localeCompare(b.limite || '9'));
const cuando = f => !f ? '—' : dias(f) < 0 ? `${legible(f)} ${chip('pasó', 'rojo')}` : dias(f) === 0 ? `${legible(f)} ${chip('hoy', 'ambar')}` : `${legible(f)} <span style="color:#64748b">(${dias(f)} d)</span>`;
const lista = (ts, c, max = 8) => ts.slice(0, max).map(t => [`${esc(t.tarea)}<br><span style="color:#64748b;font-size:12px">${esc(t.op)} &middot; ${esc(t.evento)}</span>`,
  esc(t.area), legible(t.fecha_limite), esc(t.responsable) || '<i>Sin asignar</i>']);
const destinos = [cfg.correoPauta, ...['Comercial'].map(a => usuarios.find(u => u.area === a && si(u.jefe) && si(u.activo))?.correo)].filter(Boolean)
  .filter((c, i, x) => x.findIndex(y => String(y).toLowerCase() === String(c).toLowerCase()) === i);
if (opsVig.length || porRevisar.length) for (const correo of destinos) salida.push({ json: { correo,
  asunto: `Resumen diario Radiopolis · ${hoy}${vencidasAll.length ? ` · ${vencidasAll.length} vencida(s)` : ''}`,
  mensaje: correoHtml({
    etiqueta: 'Resumen diario', color: vencidasAll.length ? 'rojo' : 'azul', titulo: `Cómo van los eventos &middot; ${hoy}`,
    subtitulo: 'Solo cuenta la versión vigente de cada OP. <b>Atención</b> = tareas vencidas u OP sin confirmar.',
    accion: kpis([[`${pct(hechas, total)} %`, 'avance general', 'azul'], [opsVig.length, 'OP vigentes', 'gris'], [total - hechas, 'tareas pendientes', 'ambar'],
      [vencidasAll.length, 'vencidas', vencidasAll.length ? 'rojo' : 'gris'], [faltanConf.length, 'confirmaciones faltantes', faltanConf.length ? 'ambar' : 'gris']]) +
      (pestaña(cfg, 'Tablero') ? `<div style="margin-top:12px">${boton('Abrir Tablero', pestaña(cfg, 'Tablero'))}</div>` : ''),
    secciones: [
      eventos.length && seccion(`Eventos (${eventos.length})`, tabla(['Evento', 'Fecha límite más próxima', 'Avance', 'Confirmaciones', 'Vencidas'],
        eventos.map(e => [`<b>${esc(e.ev)}</b><br><span style="color:#64748b;font-size:12px">${e.opsEv.map(esc).join(', ')}</span>`, cuando(e.limite), barra(e.avance),
          `${e.conf}/${e.esperadas}`, num(e.vencidas, 'rojo')])), 'azul'),
      seccion('Por área', tabla(['Área', 'Avance', 'Pendientes', 'Vencidas', 'Sin responsable', 'OP sin confirmar', 'Estado'],
        resumen.map(r => [`${esc(r.area)}${r.jefe ? `<br><span style="color:#64748b;font-size:11px">${esc(r.jefe.nombre)}</span>` : ''}`,
          r.total ? barra(pct(r.hechas, r.total)) : '<span style="color:#64748b;font-size:12px">Sin tareas</span>',
          r.pendientes, num(r.vencidas, 'rojo'), num(r.sinResp, 'ambar'), num(r.sinAcuse.length, 'ambar'), estadoArea(r)]))),
      vencidasAll.length && seccion(`Tareas vencidas (${vencidasAll.length})`, tabla(['Tarea', 'Área', 'Límite', 'Responsable'], lista(vencidasAll)) +
        (vencidasAll.length > 8 ? `<div style="font-size:12px;color:#64748b;margin-top:6px">Y ${vencidasAll.length - 8} más en la pestaña Tareas.</div>` : ''), 'rojo'),
      proximasAll.length && seccion(`Vencen en los próximos 2 días (${proximasAll.length})`, tabla(['Tarea', 'Área', 'Límite', 'Responsable'], lista(proximasAll)), 'ambar'),
      faltanConf.length && seccion(`Confirmaciones de recibido pendientes (${faltanConf.length})`, tabla(['OP', 'Área', 'Versión'],
        faltanConf.map(f => [esc(f.op), esc(f.area), `v${vigente[f.op]}`])) +
        '<div style="font-size:12px;color:#64748b;margin-top:6px">Cada jefe ya recibió su recordatorio con el botón para confirmar.</div>', 'ambar'),
      porRevisar.length && seccion(`OP que esperan a Pauta (${porRevisar.length})`, porRevisar.map(o =>
        tarjeta(esc(o.numero || o.archivo), dato('Estado', esc(o.estado)) + dato('Motivos', esc(o.motivos)), 'rojo')).join('') +
        (pestaña(cfg, 'Borradores') ? enlace('Corregir en Borradores', pestaña(cfg, 'Borradores')) : ''), 'rojo'),
      sinJefe.length && seccion('Áreas sin jefe activo', tarjeta(esc(sinJefe.join(', ')), dato('Qué pasa', 'Nadie recibe sus avisos. Asigna un jefe en la pestaña Usuarios.'), 'rojo'), 'rojo'),
    ],
    pie: 'Este resumen llega a Pauta y a Comercial todos los días a las 7:00 mientras haya OP vigentes. No incluye valores en pesos.',
  }) } });
return salida;
