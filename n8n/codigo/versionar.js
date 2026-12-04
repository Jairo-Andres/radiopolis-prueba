// Calcula la versión, lo que cambió frente a la anterior y las tareas de cada área.
// Devuelve un ítem por área con el correo para su jefe (sin valores en pesos), más uno para Comercial,
// que vendió la OP: confirma la versión y ve el reparto por área aunque no tenga tareas operativas.
// usa: _correo.js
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
const nombre = l => [l.formato || l.programa, l.medio].filter(Boolean).join(' · ');
const cambios = [];
for (const l of op.lineas) {
  const p = previas.find(x => clave(x) === clave(l));
  if (!p) { if (version > 1) cambios.push(`Nueva: ${nombre(l)} × ${l.cantidad}`); }
  else if (Number(p.cantidad) !== Number(l.cantidad)) cambios.push(`${nombre(l)}: ${p.cantidad} → ${l.cantidad}`);
}
for (const p of previas) if (!op.lineas.some(l => clave(l) === clave(p))) cambios.push(`Eliminada: ${nombre(p)}`);

const si = v => String(v).trim().toUpperCase() === 'SI';
// La IA a veces deja el formato vacío y lo pone en el programa ("TRANSMISIONES EN VIVO..."):
// las reglas y el catálogo de formato miran también el programa para no perder la línea.
const valor = (l, campo) => campo === 'formato' ? `${l.formato || ''} ${l.programa || ''}` : String(l[campo] || '');
const areasDe = l => {
  const r = reglas.find(x => valor(l, x.campo).toUpperCase().includes(String(x.contiene).toUpperCase()));
  return r ? String(r.areas).split(',').map(a => a.trim()).filter(Boolean) : [];
};
const productoDe = l => catalogo.find(p => valor(l, 'formato').toUpperCase().includes(String(p.contiene).toUpperCase()));
const firmar = txt => crypto.createHmac('sha256', cfg.secreto).update(txt).digest('hex').slice(0, 32);

const porArea = {};
op.lineas.forEach((l, i) => {
  const p = productoDe(l);
  for (const area of areasDe(l)) (porArea[area] ||= []).push({
    id: `${op.numero}-v${version}-L${i}-${area}`, linea: i, tarea: `${[l.formato, l.medio, l.programa].filter(Boolean).join(' · ')} × ${l.cantidad}${l.duracion ? ` (${l.duracion} s)` : ''}`,
    entrega: p?.entrega || 'Sin producto en el catálogo', prueba: p?.prueba || '',
  });
});

const sinArea = op.lineas.filter(l => !areasDe(l).length).length;
const diaAntes = f => { if (!/^\d{4}-\d{2}-\d{2}$/.test(f || '')) return ''; const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10) };
const limite = diaAntes(op.fecha_evento);
const cambio = version > 1;
const asunto = cambio ? `Cambió ${op.numero} (v${version}) · ${op.evento}` : `Nueva OP ${op.numero} · ${op.evento}`;
const resumenOp = `<b>${esc(op.evento)}</b>${op.fecha_evento ? ` &middot; ${esc(op.fecha_evento)}` : ''} &middot; Cliente: ${esc(op.cliente)}`;
const seccionCambios = cambios.length ? seccion(`Qué cambió frente a la v${version - 1}`,
  cambios.map(c => tarjeta(esc(c), '', /^Eliminada/.test(c) ? 'rojo' : /^Nueva/.test(c) ? 'verde' : 'ambar')).join(''), 'ambar') : '';
const salida = []; // un ítem por área; si no tiene jefe, el correo va a Pauta
for (const [area, tareas] of Object.entries(porArea)) {
  const base = { area, numero: op.numero, version, evento: op.evento, fecha_evento: op.fecha_evento || '', cambios, tareas, sinArea };
  const jefe = usuarios.find(u => u.area === area && si(u.jefe) && si(u.activo));
  if (!jefe) {
    salida.push({ json: { ...base, correo: '', asunto: `${area} no tiene jefe activo · ${op.numero}`,
      mensaje: correoHtml({ etiqueta: 'Área sin jefe', color: 'rojo', titulo: `${esc(area)} no recibió el aviso de ${esc(op.numero)}`,
        subtitulo: `La OP le asigna ${tareas.length} tarea(s) a ${esc(area)}, pero el área no tiene un jefe activo en la pestaña Usuarios.`,
        accion: pestaña(cfg, 'Tablero') ? boton('Abrir la hoja', pestaña(cfg, 'Tablero'), 'rojo') : '',
        secciones: [seccion('Qué hacer', pasos(['En la pestaña <b>Usuarios</b>, marca a una persona de ' + esc(area) + ' con jefe = SI y activo = SI.',
          'Reenvíale este aviso o espera la revisión diaria de las 7:00, que ya la incluirá.']), 'rojo')] }) } });
    continue;
  }
  const firma = firmar(`${op.numero}|${version}|${area}|${jefe.correo}`);
  const enlaceRecibido = `${cfg.urlRecibido}?op=${encodeURIComponent(op.numero)}&v=${version}` +
    `&area=${encodeURIComponent(area)}&correo=${encodeURIComponent(jefe.correo)}&t=${firma}`;
  const enlaceTarea = t => `${cfg.urlTarea}?id=${encodeURIComponent(t.id)}&t=${firmar(`tarea|${t.id}`)}`;
  const listaTareas = tareas.map(t => tarjeta(esc(t.tarea),
    dato('Qué se entrega', esc(t.entrega)) + dato('Prueba al cierre', esc(t.prueba)) + dato('Fecha límite', limite ? `${limite} (día antes del evento)` : '') +
    `<div style="margin-top:10px">${boton('Reportar avance o subir evidencia', enlaceTarea(t))}</div>`, 'azul')).join('');
  const hojaTareas = pestaña(cfg, 'Tareas');
  salida.push({ json: { ...base, correo: jefe.correo, asunto,
    mensaje: correoHtml({
      etiqueta: cambio ? `OP actualizada · v${version}` : 'Nueva OP', color: cambio ? 'ambar' : 'azul',
      titulo: `${esc(op.numero)} &middot; ${esc(area)}`,
      subtitulo: `Hola, ${esc(jefe.nombre)}. ${cambio ? `La OP cambió a la <b>versión ${version}</b>.` : 'Llegó una OP con trabajo para tu área.'}<br>${resumenOp}`,
      accion: boton(`Confirmar recibido de la v${version}`, enlaceRecibido, cambio ? 'ambar' : 'azul'),
      secciones: [seccionCambios, seccion(`Lo que le toca a ${esc(area)} (${tareas.length})`, listaTareas, 'azul'),
        hojaTareas ? seccion('Organizar el trabajo', `<div style="font-size:14px;color:#334155;line-height:1.55;margin-bottom:8px">Asigna responsable y ajusta fechas límite en la pestaña Tareas. El Tablero muestra cómo va cada área.</div>` +
          `${enlace('Abrir pestaña Tareas', hojaTareas)} &nbsp;&nbsp; ${enlace('Ver Tablero', pestaña(cfg, 'Tablero'))}`) : ''],
      pie: `El botón de recibido es personal: confirma a tu nombre que ${esc(area)} recibió esta versión. Los enlaces de cada tarea sí puedes reenviarlos a quien la haga. Este correo no incluye valores en pesos.`,
    }) } });
}

// Comercial: seguimiento de la OP que vendió (sin tareas; tareas vacías para no crear filas en Tareas).
const comercial = usuarios.find(u => u.area === 'Comercial' && si(u.jefe) && si(u.activo));
if (comercial && !porArea.Comercial) {
  const enlaceRecibido = `${cfg.urlRecibido}?op=${encodeURIComponent(op.numero)}&v=${version}&area=Comercial` +
    `&correo=${encodeURIComponent(comercial.correo)}&t=${firmar(`${op.numero}|${version}|Comercial|${comercial.correo}`)}`;
  const jefeDe = a => usuarios.find(u => u.area === a && si(u.jefe) && si(u.activo));
  const reparto = Object.entries(porArea).map(([a, ts]) => [esc(a), ts.length, jefeDe(a) ? esc(jefeDe(a).nombre) : chip('Sin jefe', 'rojo')]);
  salida.push({ json: { area: 'Comercial', numero: op.numero, version, evento: op.evento, fecha_evento: op.fecha_evento || '', cambios, tareas: [], sinArea,
    correo: comercial.correo, asunto: cambio ? `Publicada v${version} de ${op.numero} · ${op.evento}` : `OP ${op.numero} publicada · ${op.evento}`,
    mensaje: correoHtml({
      etiqueta: cambio ? `OP actualizada · v${version}` : 'OP publicada', color: cambio ? 'ambar' : 'verde',
      titulo: `${esc(op.numero)} ya está en manos de las áreas`,
      subtitulo: `Hola, ${esc(comercial.nombre)}. ${cambio ? `Se publicó la <b>versión ${version}</b> y se avisó a las áreas afectadas.` : 'La OP que vendiste ya se convirtió en tareas por área.'}<br>${resumenOp}`,
      accion: boton(`Confirmar recibido de la v${version}`, enlaceRecibido, cambio ? 'ambar' : 'azul'),
      secciones: [seccionCambios,
        seccion(`Reparto por área (${Object.values(porArea).flat().length} tareas)`, tabla(['Área', 'Tareas', 'Jefe avisado'], reparto) +
          (sinArea ? `<div style="font-size:12px;color:#b91c1c;margin-top:6px">${sinArea} línea(s) no coinciden con ninguna regla: revisa la pestaña Reglas.</div>` : ''), 'azul'),
        seccion('Seguimiento', pasos(['Al confirmar, la página muestra qué áreas ya confirmaron esta versión.',
          'Cada mañana recibes el resumen diario con el avance por evento y por área.',
          'Si el cliente pide un cambio, sube la OP corregida a <b>OP entrantes</b>: se crea una versión nueva y se avisa solo a las áreas afectadas.']) +
          (pestaña(cfg, 'Tablero') ? `<div style="margin-top:10px">${enlace('Ver Tablero', pestaña(cfg, 'Tablero'))}</div>` : ''))],
      pie: 'Este correo no incluye valores en pesos; el detalle con valores está en la pestaña Lineas.',
    }) } });
}
return salida;
