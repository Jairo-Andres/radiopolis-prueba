// Avance de ejemplo para la demo: después de que el flujo 1 vuelve a cargar las OP de muestra,
// deja confirmaciones, responsables, fechas límite, tareas hechas con evidencia y notas,
// para que se vean todos los casos (lista, en curso, vencida, por vencer, sin confirmar, versión vieja).
// Las fechas se calculan desde hoy, así el Tablero y el resumen diario siempre muestran vencidas y próximas.
// Si una tarea no existe (la IA leyó distinto una línea), simplemente se omite.
const cfg = $('Configuración').first().json.cfg;
const tareas = $('Leer tareas').all().map(i => i.json).filter(t => t.id);
const usuarios = $('Leer usuarios').all().map(i => i.json);
const ids = new Set(tareas.map(t => t.id));
const hoyBog = new Date(Date.now() - 5 * 3600e3);
const dia = n => new Date(hoyBog.getTime() + n * 86400e3).toISOString().slice(0, 10);
const ahora = new Date().toISOString();
const evidencia = cfg.evidenciaDemo && !cfg.evidenciaDemo.includes('REEMPLAZAR') ? cfg.evidenciaDemo : '';
const jefe = area => usuarios.find(u => u.area === area && String(u.jefe).toUpperCase() === 'SI') || {};

// [id, estado, responsable, fecha límite (días desde hoy o null), tipo de nota, nota]
const avance = [
  // OP90002: todas las áreas confirmaron y casi todo está hecho (evento casi listo)
  ['OP90002-v1-L0-Pauta', 'Hecha', 'Analista de Pauta', null, 'Lo que se hizo', 'Promos programadas en la parrilla de Emisora A.'],
  ['OP90002-v1-L1-Pauta', 'Hecha', 'Analista de Pauta', null, 'Lo que se hizo', 'Menciones programadas en el programa de la tarde.'],
  ['OP90002-v1-L0-Radio', 'Hecha', 'Programador de Radio', null, 'Lo que se hizo', '30 promos emitidas; certificado adjunto.'],
  ['OP90002-v1-L1-Radio', 'Hecha', 'Programador de Radio', null, 'Lo que se hizo', '15 menciones leídas al aire; audio de muestra adjunto.'],
  ['OP90002-v1-L2-Digital', 'Hecha', 'Community Manager', null, 'Lo que se hizo', 'Video publicado en TikTok; captura de métricas a 48 h.'],
  ['OP90002-v1-L3-Digital', 'En curso', 'Community Manager', 1, 'Lo que se hizo', 'Mensaje aprobado por el cliente; el envío sale mañana.'],
  ['OP90002-v1-L4-BTL', 'Hecha', 'Productor BTL', null, 'Lo que se hizo', 'Stand montado según el plano; fotos con público.'],
  ['OP90002-v1-L4-Técnica', 'Hecha', 'Auxiliar de Técnica', null, 'Lo que se hizo', 'Punto eléctrico del stand instalado y probado.'],
  // OP90001 v2: cambio de versión; Digital solo confirmó la v1 y Técnica y BTL no han confirmado
  ['OP90001-v2-L0-Pauta', 'Hecha', 'Analista de Pauta', null, 'Lo que se hizo', 'Promos de Emisora A programadas del 1 al 14.'],
  ['OP90001-v2-L0-Radio', 'Hecha', 'Programador de Radio', null, 'Lo que se hizo', 'Promo grabada y programada en la parrilla.'],
  ['OP90001-v2-L1-Radio', 'Pendiente', 'Programador de Radio', -2, '', ''],
  ['OP90001-v2-L4-Digital', 'En curso', 'Community Manager', 2, 'Lo que se hizo', 'Primer reel publicado; el segundo sale el sábado.'],
  ['OP90001-v2-L5-Técnica', 'En curso', 'Auxiliar de Técnica', 1, 'Cambio solicitado', 'Digital pide punto de red cableado para la transmisión; se reserva el kit de streaming.'],
  // OP90003: recién llegada; Comercial y Pauta ya confirmaron; Pauta tiene una tarea vencida, Radio una por vencer
  ['OP90003-v1-L0-Pauta', 'Pendiente', 'Analista de Pauta', -1, '', ''],
  ['OP90003-v1-L0-Radio', 'Pendiente', 'Programador de Radio', 1, '', ''],
];
const filasTareas = [], filasNotas = [];
for (const [id, estado, responsable, plazo, tipo, nota] of avance) {
  if (!ids.has(id)) continue;
  const t = tareas.find(x => x.id === id);
  const fila = { id, estado, responsable, actualizada: ahora };
  if (plazo !== null) fila.fecha_limite = dia(plazo);
  if (nota) fila.nota = `${tipo}: ${nota} (${responsable})`;
  if (estado === 'Hecha' && evidencia) fila.evidencia = evidencia;
  filasTareas.push(fila);
  if (nota) filasNotas.push({ tarea: id, op: t.op, version: t.version, area: t.area, por: responsable, tipo, nota,
    evidencia: estado === 'Hecha' ? evidencia : '', marco_hecha: estado === 'Hecha' ? 'SI' : 'NO', fecha: ahora });
}

// [área, OP, versión confirmada]
const confirmaciones = [
  ...['Comercial', 'Pauta', 'Radio', 'Digital', 'BTL', 'Técnica'].map(a => [a, 'OP90002', 1]),
  ['Comercial', 'OP90001', 2], ['Pauta', 'OP90001', 2], ['Radio', 'OP90001', 2], ['Digital', 'OP90001', 1],
  ['Comercial', 'OP90003', 1], ['Pauta', 'OP90003', 1],
];
const existe = (op, v) => tareas.some(t => t.op === op && Number(t.version) >= v) || op === 'OP90001';
const filasConf = confirmaciones.filter(([, op, v]) => existe(op, v)).map(([area, op, version]) => ({
  area, op, version, confirmo: jefe(area).nombre || area, correo: jefe(area).correo || '', fecha: ahora }));

return [{ json: { tareas: filasTareas, notas: filasNotas, confirmaciones: filasConf } }];
