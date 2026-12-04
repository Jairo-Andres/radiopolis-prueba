// Calcula la versión, lo que cambió frente a la anterior y las tareas de cada área.
// Devuelve un ítem por área con el correo para su jefe (sin valores en pesos).
const crypto = require('crypto');
const cfg = $('Configuración').first().json.cfg;
const op = $('Validar extracción').first().json;
const filas = n => $(n).all().map(i => i.json).filter(r => Object.keys(r).length);
const anteriores = filas('Leer líneas anteriores').filter(r => r.op === op.numero);
const reglas = filas('Leer reglas');      // campo | contiene | areas ("BTL, Técnica") — en orden
const catalogo = filas('Leer catálogo');  // contiene | nombre | entrega | prueba
const usuarios = filas('Leer usuarios');  // nombre | correo | area | jefe (SI/NO) | activo (SI/NO)

const version = anteriores.length ? Math.max(...anteriores.map(r => Number(r.version))) + 1 : 1;
const previas = anteriores.filter(r => Number(r.version) === version - 1);
const clave = l => `${l.medio}|${l.programa}|${l.formato}`;
const cambios = [];
for (const l of op.lineas) {
  const p = previas.find(x => clave(x) === clave(l));
  if (!p) { if (version > 1) cambios.push(`Nueva: ${l.formato} · ${l.medio} × ${l.cantidad}`); }
  else if (Number(p.cantidad) !== Number(l.cantidad)) cambios.push(`${l.formato} · ${l.medio}: ${p.cantidad} → ${l.cantidad}`);
}
for (const p of previas) if (!op.lineas.some(l => clave(l) === clave(p))) cambios.push(`Eliminada: ${p.formato} · ${p.medio}`);

const si = v => String(v).trim().toUpperCase() === 'SI';
const areasDe = l => {
  const r = reglas.find(x => String(l[x.campo] || '').toUpperCase().includes(String(x.contiene).toUpperCase()));
  return r ? String(r.areas).split(',').map(a => a.trim()).filter(Boolean) : [];
};
const productoDe = l => catalogo.find(p => l.formato.toUpperCase().includes(String(p.contiene).toUpperCase()));
const firmar = txt => crypto.createHmac('sha256', cfg.secreto).update(txt).digest('hex').slice(0, 32);

const porArea = {};
op.lineas.forEach((l, i) => {
  const p = productoDe(l);
  for (const area of areasDe(l)) (porArea[area] ||= []).push({
    id: `${op.numero}-v${version}-L${i}-${area}`, linea: i, tarea: `${l.formato} · ${l.medio} · ${l.programa} × ${l.cantidad}${l.duracion ? ` (${l.duracion} s)` : ''}`,
    entrega: p?.entrega || 'Sin producto en el catálogo', prueba: p?.prueba || '',
  });
});

const sinArea = op.lineas.filter(l => !areasDe(l).length).length;
const salida = []; // un ítem por área; si no tiene jefe, sale sin correo y se avisa a Pauta
for (const [area, tareas] of Object.entries(porArea)) {
  const jefe = usuarios.find(u => u.area === area && si(u.jefe) && si(u.activo));
  if (!jefe) { salida.push({ json: { area, correo: '', numero: op.numero, version, evento: op.evento, fecha_evento: op.fecha_evento || '', cambios, tareas } }); continue }
  const firma = firmar(`${op.numero}|${version}|${area}|${jefe.correo}`);
  const enlace = `${cfg.urlRecibido}?op=${encodeURIComponent(op.numero)}&v=${version}` +
    `&area=${encodeURIComponent(area)}&correo=${encodeURIComponent(jefe.correo)}&t=${firma}`;
  const enlaceTarea = t => `${cfg.urlTarea}?id=${encodeURIComponent(t.id)}&t=${firmar(`tarea|${t.id}`)}`;
  const lista = tareas.map(t => `<li style="margin-bottom:8px"><b>${t.tarea}</b><br>Qué se entrega: ${t.entrega}${t.prueba ? `<br>Prueba al cierre: ${t.prueba}` : ''}` +
    `<br><a href="${enlaceTarea(t)}">Reportar avance o subir evidencia</a></li>`).join('');
  salida.push({ json: {
    area, correo: jefe.correo, numero: op.numero, version, evento: op.evento, fecha_evento: op.fecha_evento || '', cambios, tareas, sinArea,
    asunto: version > 1 ? `Cambió ${op.numero} (v${version}) · ${op.evento}` : `Nueva OP ${op.numero} · ${op.evento}`,
    mensaje: `<p>Hola, ${jefe.nombre}. ${version > 1 ? `La OP <b>${op.numero}</b> cambió a la versión ${version}.` : `Llegó la OP <b>${op.numero}</b>.`} ` +
      `Evento: <b>${op.evento}</b> · Cliente: ${op.cliente}.</p>` +
      (cambios.length ? `<p><b>Qué cambió:</b></p><ul>${cambios.map(c => `<li>${c}</li>`).join('')}</ul>` : '') +
      `<p><b>Lo que le toca a ${area}:</b></p><ul>${lista}</ul>` +
      `<p><a href="${enlace}" style="background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Confirmar recibido de la v${version}</a></p>` +
      `<p style="color:#666;font-size:12px">El botón es personal: confirma a tu nombre que ${area} recibió esta versión. Los enlaces de cada tarea puedes reenviarlos a quien la haga. Responsable y fecha límite se ajustan en la hoja Tareas.</p>`,
  } });
}
return salida;
