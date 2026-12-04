// Historial en la pestaña Notas (una fila por envío). Si no hubo nota ni evidencia, no se guarda nada.
const a = $('Tarea').first().json, f = $('Fila de avance').first().json;
if (!a.nota && !f.evidencia && !a.hecha) return [];
const t = $('Leer tareas').all().map(i => i.json).find(r => r.id === a.id) || {};
return [{ json: { tarea: a.id, op: t.op, version: t.version, area: t.area, por: a.nombre, tipo: a.tipo,
  nota: a.nota, evidencia: f.evidencia || '', marco_hecha: a.hecha ? 'SI' : 'NO', fecha: a.ahora } }];
