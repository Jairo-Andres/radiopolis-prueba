// Guarda lo que leyó la IA en la pestaña Borradores para que Pauta lo corrija antes de aprobar.
const op = $('Validar extracción').first().json;
const lineas = op.lineas || [];
const base = { archivo: op.archivo, op: op.numero || '', evento: op.evento || '', cliente: op.cliente || '', fecha_evento: op.fecha_evento || '' };
if (!lineas.length) return [{ json: { ...base, linea: 0, medio: '', programa: '', formato: '', duracion: '', cantidad: '', tarifa: '', valor_neto: '' } }];
return lineas.map((l, i) => ({ json: { ...base, linea: i, medio: l.medio, programa: l.programa, formato: l.formato,
  duracion: l.duracion ?? '', cantidad: l.cantidad, tarifa: l.tarifa ?? '', valor_neto: l.valor_neto } }));
