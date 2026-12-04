// Fila que actualiza la tarea en la hoja (por id), con el enlace de la evidencia si se subió.
const a = $('Tarea').first().json;
const subida = $json.id && $json.id !== a.id ? `https://drive.google.com/file/d/${$json.id}/view` : '';
const fila = { id: a.id, estado: a.estado, actualizada: a.ahora };
if (subida) fila.evidencia = subida;
if (a.nota) fila.nota = `${a.tipo}: ${a.nota} (${a.nombre})`;
return [{ json: fila }];
