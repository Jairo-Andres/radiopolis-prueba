// Actualiza la fila de la OP aprobada: publicada, o de vuelta a "Por revisar" si faltan datos.
const op = $('Validar extracción').first().json;
const v = op.ok ? $('Versionar y asignar').first().json.version : '';
return [{ json: { row_number: op.row_number, numero: op.numero, version: v,
  estado: op.ok ? 'Publicada' : 'Por revisar', motivos: op.ok ? 'Aprobada por Pauta' : op.problemas.join(' | '),
  fecha: new Date().toISOString(),
  mensaje: op.ok ? '' : `La OP del archivo ${op.archivo} no se pudo publicar: ${op.problemas.join('; ')}. Corrige la pestaña Borradores y vuelve a marcarla "Aprobada".` } }];
