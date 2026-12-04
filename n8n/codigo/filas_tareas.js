// Filas para la hoja Tareas: una por tarea y área. La fecha límite por defecto es el día anterior al evento;
// el jefe puede cambiarla, y asignar responsable, en la hoja.
const ahora = new Date().toISOString();
const diaAntes = f => { if (!/^\d{4}-\d{2}-\d{2}$/.test(f || '')) return ''; const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10) };
return $input.all().flatMap(({ json: a }) => a.tareas.map(t => ({ json: {
  id: t.id, evento: a.evento, op: a.numero, version: a.version, linea: t.linea, area: a.area,
  tarea: t.tarea, entrega: t.entrega, prueba: t.prueba,
  responsable: '', fecha_limite: diaAntes(a.fecha_evento), estado: 'Pendiente', creada: ahora,
  evidencia: '', nota: '', actualizada: '',
} })));
