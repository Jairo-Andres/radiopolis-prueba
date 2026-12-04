// Filas para la hoja Tareas: una por tarea y área. Responsable y fecha límite los fija el jefe en la hoja.
const ahora = new Date().toISOString();
return $input.all().flatMap(({ json: a }) => a.tareas.map(t => ({ json: {
  evento: a.evento, op: a.numero, version: a.version, linea: t.linea, area: a.area,
  tarea: t.tarea, entrega: t.entrega, prueba: t.prueba,
  responsable: '', fecha_limite: '', estado: 'Pendiente', creada: ahora,
} })));
